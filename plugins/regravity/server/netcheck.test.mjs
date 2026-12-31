import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import http from 'node:http';
import net from 'node:net';
import { finishDiagnostics, parseEcho, parseStun, publicIP } from './network-diagnostics.mjs';
import https from 'node:https';
import test from 'node:test';

import {
  formatRedactedReport,
  mergeCustomServices,
  parseGsettingsProxy,
  probeCustomService,
  probeHttp,
  runNetworkCheck,
  runSingleProbe,
  runSpeedStage,
  sanitizeReportForModel,
} from './netcheck.mjs';

function makeGsettingsReader(entries) {
  return (schema, key) => {
    const full = `${schema}.${key}`;
    if (!(full in entries)) return "''\n";
    return entries[full];
  };
}

function assertTimingShape(timing) {
  assert.ok(timing && typeof timing === 'object', 'timing must be an object');
  assert.deepEqual(Object.keys(timing).sort(), ['dnsMs', 'tcpMs', 'tlsMs', 'ttfbMs']);
  for (const key of ['dnsMs', 'tcpMs', 'tlsMs', 'ttfbMs']) {
    const v = timing[key];
    assert.ok(
      v === null || (typeof v === 'number' && Number.isInteger(v) && v >= 0),
      `timing.${key} must be a non-negative integer or null, got ${v}`,
    );
  }
}

test('parseGsettingsProxy handles none, auto, manual priorities, IPv6, and missing binary', () => {
  assert.equal(
    parseGsettingsProxy(makeGsettingsReader({ 'org.gnome.system.proxy.mode': "'none'\n" })),
    '',
  );
  assert.equal(
    parseGsettingsProxy(makeGsettingsReader({ 'org.gnome.system.proxy.mode': "'auto'\n" })),
    '',
  );
  assert.equal(
    parseGsettingsProxy(makeGsettingsReader({
      'org.gnome.system.proxy.mode': "'manual'\n",
      'org.gnome.system.proxy.https.host': "'127.0.0.1'\n",
      'org.gnome.system.proxy.https.port': 'uint32 7890\n',
      'org.gnome.system.proxy.http.host': "'127.0.0.1'\n",
      'org.gnome.system.proxy.http.port': '8080\n',
    })),
    'http://127.0.0.1:7890',
  );
  assert.equal(
    parseGsettingsProxy(makeGsettingsReader({
      'org.gnome.system.proxy.mode': "'manual'",
      'org.gnome.system.proxy.https.host': "'127.0.0.1'",
      'org.gnome.system.proxy.https.port': '0',
      'org.gnome.system.proxy.http.host': "'::1'",
      'org.gnome.system.proxy.http.port': '3128',
    })),
    'http://[::1]:3128',
  );
  assert.equal(
    parseGsettingsProxy(makeGsettingsReader({
      'org.gnome.system.proxy.mode': "'manual'",
      'org.gnome.system.proxy.socks.host': "'127.0.0.1'",
      'org.gnome.system.proxy.socks.port': '1080',
    })),
    'socks5://127.0.0.1:1080',
  );
  assert.equal(
    parseGsettingsProxy(makeGsettingsReader({
      'org.gnome.system.proxy.mode': "'manual'",
      'org.gnome.system.proxy.http.host': "'127.0.0.1'",
      'org.gnome.system.proxy.http.port': '99999',
    })),
    '',
  );
  assert.equal(
    parseGsettingsProxy(() => {
      const err = new Error('spawn gsettings ENOENT');
      err.code = 'ENOENT';
      throw err;
    }),
    '',
  );
});

test('mergeCustomServices merges, deduplicates by normalized URL, and filters invalid entries', () => {
  const discovered = [
    { id: 'win-relay', name: 'Windows Relay', baseUrl: 'https://relay.example.com/v1/' },
  ];
  const extra = [
    { name: 'Duplicate Relay', url: 'https://RELAY.EXAMPLE.COM/v1/models#frag' },
    { name: 'Health Endpoint', url: 'https://status.example.org/health/' },
    { name: 'Duplicate Health', url: 'https://status.example.org/health' },
    { name: 'Bad Scheme', url: 'file:///etc/passwd' },
    { name: 'Empty URL', url: '' },
  ];
  const merged = mergeCustomServices(extra, discovered);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, 'win-relay');
  assert.equal(merged[0].url, 'https://relay.example.com/v1/models');
  assert.equal(merged[1].name, 'Health Endpoint');
  assert.equal(merged[1].url, 'https://status.example.org/health');
  assert.match(merged[1].id, /^svc-[0-9a-f]{8}$/);
  assert.ok(!merged[1].id.includes('status'), 'auto-generated id must not leak hostname');
});

test('redacted report and model sanitizer hide custom service names, URLs, and IPs', () => {
  const report = {
    mode: 'minimal',
    verdict: 'ok',
    proxyMode: 'custom',
    proxyUsed: 'http://127.0.0.1:7890',
    ipv4: {
      available: true,
      ip: '203.0.113.42',
      ipRedacted: '203.0.*.*',
      countryCode: 'US',
      country: 'United States',
      asn: 'AS13335',
    },
    ipv6: {
      available: true,
      ip: '2001:db8:abcd::1',
      ipRedacted: '2001:db8:abcd::*',
      countryCode: 'US',
      country: 'United States',
    },
    warnings: [],
    env: { systemProxyServer: '127.0.0.1:7890', envHttpsProxy: 'http://secret.local' },
    diagnostics: {
      dns: [], exits: [{ name: 'Claude', label: 'A', ip: '203.0.113.42', family: 'IPv4' }],
      leak: { state: 'checked', udpIp: '192.0.2.10', dnsIp: '198.51.100.1', ecsPrefix: '192.0.2.0/24' },
    },
    probes: [
      {
        id: 'google_204',
        name: 'Google 204',
        category: 'core',
        targetUrl: 'https://www.google.com/generate_204?token=secret',
        status: 'ok',
        detail: 'HTTP 204',
        latencyMs: 42,
        timing: { dnsMs: 5, tcpMs: 12, tlsMs: 20, ttfbMs: 5 },
      },
      {
        id: 'custom:svc-12345678',
        name: 'Secret Internal Corp Gateway',
        category: 'custom',
        targetUrl: 'https://secret-corp.internal/private/health',
        status: 'ok',
        detail: 'Reachable (HTTP 200)',
        latencyMs: 18,
        timing: { dnsMs: 2, tcpMs: 3, tlsMs: 8, ttfbMs: 5 },
      },
    ],
  };

  const md = formatRedactedReport(report);
  assert.ok(md.includes('Custom service [REDACTED]'));
  assert.ok(!md.includes('Secret Internal Corp Gateway'));
  assert.ok(!md.includes('secret-corp.internal'));
  assert.ok(!md.includes('203.0.113.42'));
  assert.ok(!md.includes('2001:db8:abcd::1'));
  assert.ok(md.includes('203.0.*.*'));
  assert.ok(md.includes('2001:db8:abcd::*'));

  const sanitized = sanitizeReportForModel(report);
  assert.doesNotMatch(md + JSON.stringify(sanitized), /127\.0\.0\.1|secret\.local|203\.0\.113\.42|192\.0\.2\.|198\.51\.100\.1/);
  assert.equal(sanitized.ipv4.ip, '203.0.*.*');
  assert.equal(sanitized.ipv6.ip, '2001:db8:abcd::*');
  assert.equal(sanitized.probes[0].targetUrl, 'https://www.google.com/generate_204');
  assert.equal(sanitized.probes[1].name, 'Custom service [REDACTED]');
  assert.equal(sanitized.probes[1].targetUrl, '');
});

test('probeHttp and probeCustomService return per-probe timing shape and keep explicit url path', async () => {
  const seenPaths = [];
  const server = http.createServer((req, res) => {
    seenPaths.push(req.url);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end('{"ok":true}');
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const base = `http://127.0.0.1:${addr.port}`;

  try {
    const raw = await probeHttp(`${base}/ping`, { timeoutMs: 3000 });
    assert.equal(raw.ok, true);
    assert.equal(raw.statusCode, 200);
    assertTimingShape(raw.timing);
    assert.equal(raw.timing.dnsMs, null);
    assert.equal(raw.timing.tlsMs, null);
    assert.equal(typeof raw.timing.tcpMs, 'number');
    assert.equal(typeof raw.timing.ttfbMs, 'number');

    const svcProbe = await probeCustomService(null, {
      id: 'svc-local',
      name: 'Local Health',
      url: `${base}/health`,
    });
    assert.equal(svcProbe.status, 'ok');
    assert.equal(svcProbe.statusCode, 200);
    assertTimingShape(svcProbe.timing);

    const extra = [{ name: 'Plugin Local Health', url: `${base}/plugin-health` }];
    const merged = mergeCustomServices(extra, []);
    const single = await runSingleProbe(`custom:${merged[0].id}`, '', extra);
    assert.equal(single.id, `custom:${merged[0].id}`);
    assert.equal(single.status, 'ok');
    assert.equal(single.statusCode, 200);
    assertTimingShape(single.timing);
    assert.deepEqual(seenPaths, ['/ping', '/health', '/plugin-health']);

    const bad = await probeHttp('not a valid url');
    assert.equal(bad.ok, false);
    assertTimingShape(bad.timing);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('custom /models does not wait for the tail after the default response sample', async (t) => {
  const server = http.createServer((_req, res) => {
    res.writeHead(200, { 'Content-Length': 1024 * 1024 });
    res.write(Buffer.alloc(256 * 1024));
    // Leave the rest pending; the probe should finish without waiting for EOF.
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const result = await probeCustomService(null, {
    id: 'local', name: 'Local', baseUrl: `http://127.0.0.1:${server.address().port}`,
  });
  assert.equal(result.status, 'ok', result.detail);
  assert.equal(result.statusCode, 200);
});

test('runSpeedStage handles pre-aborted signals for both call signatures and validates stage', async () => {
  const ac = new AbortController();
  ac.abort();

  for (const stage of ['latency', 'download', 'upload']) {
    const res1 = await runSpeedStage(stage, { signal: ac.signal });
    assert.equal(res1.stage, stage);
    assert.equal(res1.aborted, true);
    assert.equal(res1.error, '');

    const res2 = await runSpeedStage({ stage, signal: ac.signal });
    assert.equal(res2.stage, stage);
    assert.equal(res2.aborted, true);
    assert.equal(res2.error, '');
  }

  await assert.rejects(
    () => runSpeedStage('bogus', { signal: ac.signal }),
    /Unknown speed test stage/,
  );
});

test('runSpeedStage aborts in-flight latency, download, and upload requests immediately', async (t) => {
  for (const stage of ['latency', 'download', 'upload']) {
    let calls = 0;
    let destroyed = 0;
    const ac = new AbortController();

    const mockReq = t.mock.method(https, 'request', (_opts, _cb) => {
      calls += 1;
      const req = new EventEmitter();
      req.write = () => true;
      req.end = () => {
        setTimeout(() => ac.abort(), 10);
      };
      req.destroy = () => {
        destroyed += 1;
        req.emit('error', new Error('socket hang up'));
      };
      return req;
    });

    const res = await runSpeedStage(stage, { signal: ac.signal });
    mockReq.mock.restore();

    assert.equal(res.stage, stage);
    assert.equal(res.aborted, true);
    assert.equal(res.error, '');
    assert.equal(calls, 1, `${stage} must not retry after abort`);
    assert.ok(destroyed >= 1, `${stage} must destroy in-flight request on abort`);
  }
});

test('runSpeedStage latency retries past 2 cold TLS failures before succeeding', async (t) => {
  let attempt = 0;
  t.mock.method(https, 'request', (_opts, cb) => {
    attempt += 1;
    const req = new EventEmitter();
    req.write = () => true;
    req.destroy = () => {};
    req.end = () => {
      setImmediate(() => {
        if (attempt <= 2) {
          req.emit('error', new Error('TLS handshake timeout'));
          return;
        }
        const res = new EventEmitter();
        res.statusCode = 200;
        cb(res);
        res.emit('end');
      });
    };
    return req;
  });

  const res = await runSpeedStage('latency');
  assert.equal(res.stage, 'latency');
  assert.equal(res.error, '');
  assert.ok(attempt >= 3, `expected retry past 2 failures, got ${attempt}`);
});

test('diagnostic samples require a matching STUN transaction and same-family baselines', () => {
  const transaction = Buffer.from('00112233445566778899aabb', 'hex');
  const packet = Buffer.concat([Buffer.from('0101000c2112a442', 'hex'), transaction,
    Buffer.from('0020000800010000ea12d568', 'hex')]);
  assert.equal(parseStun(packet, transaction), '203.0.113.42');
  assert.equal(parseStun(packet, Buffer.alloc(12)), '');
  assert.equal(parseStun(packet.subarray(0, 30), transaction), '');
  assert.equal(publicIP('198.18.0.1'), '');
  const echo = parseEcho(['ns 1.1.1.1', 'ecs 203.0.113.32/27/24']);
  assert.deepEqual(echo, { dnsIp: '1.1.1.1', ecsPrefix: '203.0.113.32/27' });
  const testResult = (ipv4, udpIp) => finishDiagnostics(
    { leak: { state: 'checked', udpIp, ...echo } },
    [{ name: 'Claude', ip: '203.0.113.42' }, { name: 'ChatGPT', ip: '2001:db8::1' }],
    { ip: ipv4 }, { ip: '2001:db8::1' }, { tunActive: false });
  const matched = testResult('203.0.113.42', '');
  assert.equal(matched.leak.udpState, 'unknown');
  assert.equal(matched.leak.ecsState, 'match');
  assert.deepEqual(matched.exits.map(x => x.sameAsMain), [true, true]);
  const unknown = testResult('', '203.0.113.42');
  assert.equal(unknown.leak.udpState, 'unknown');
  assert.equal(unknown.leak.ecsState, 'unknown');
  const different = testResult('192.0.2.1', '203.0.113.42');
  assert.equal(different.leak.udpState, 'different');
  assert.equal(different.leak.ecsState, 'different');
});

test('explicit proxy confines full diagnostics to HTTPS and skips active probes even in privacy mode', async t => {
  const targets = new Set();
  const proxy = http.createServer();
  proxy.on('connect', (req, socket) => {
    targets.add(req.url);
    socket.end('HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\n\r\n');
  });
  await new Promise(resolve => proxy.listen(0, '127.0.0.1', resolve));
  t.after(() => proxy.close());
  // Keep auto-discovery away from local provider settings.
  const prev = process.env.LOCALAPPDATA;
  process.env.LOCALAPPDATA = import.meta.filename || import.meta.url;
  t.after(() => {
    if (prev == null) delete process.env.LOCALAPPDATA;
    else process.env.LOCALAPPDATA = prev;
  });
  const report = await runNetworkCheck({ mode: 'privacy', customProxy: 'http://127.0.0.1:' + proxy.address().port });
  assert.equal(report.diagnostics.leak.state, 'skipped');
  assert.ok(!report.probes.some(p => p.hintKey === 'hint_region_blocked'), 'transport errors do not prove a region block');
  assert.equal(report.diagnostics.dns.length, 0);
  assert.equal(report.diagnostics.exits.length, 3);
  assert.deepEqual(report.probes.map(p => p.category), [...Array(4).fill('core'), ...Array(4).fill('ai'), ...Array(3).fill('reference')]);
  for (const host of ['api.openai.com', 'api.anthropic.com', 'chatgpt.com', 'claude.ai', 'www.cloudflare.com', 'github.com']) {
    assert.ok(targets.has(host + ':443'), host);
  }
  assert.ok(!targets.has('www.baidu.com:443'));
  await assert.rejects(runNetworkCheck({ customProxy: 'bad://invalid' }), /invalid proxy configuration/);
});

test('SOCKS5 keeps hostname resolution at the proxy', async t => {
  const proxy = net.createServer(socket => {
    socket.once('data', () => {
      socket.write(Buffer.from([5, 0]));
      socket.once('data', req => {
        assert.equal(req[3], 3);
        assert.equal(req.subarray(5, 5 + req[4]).toString(), 'sample.invalid');
        socket.write(Buffer.from([5, 0, 0, 1, 127, 0, 0, 1, 0, 0]));
        socket.once('data', () => socket.end('HTTP/1.1 204 No Content\r\nConnection: close\r\n\r\n'));
      });
    });
  });
  await new Promise(resolve => proxy.listen(0, '127.0.0.1', resolve));
  t.after(() => proxy.close());
  const proxyUrl = new URL('socks5h://127.0.0.1:' + proxy.address().port);
  const r = await probeHttp('http://sample.invalid/', { proxyUrl, timeoutMs: 5000 });
  assert.equal(r.statusCode, 204);
});
