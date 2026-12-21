import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import http from 'node:http';
import https from 'node:https';
import test from 'node:test';

import {
  formatRedactedReport,
  mergeCustomServices,
  parseGsettingsProxy,
  probeCustomService,
  probeHttp,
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
