// Zero-dependency cross-platform network diagnostics for Regravity Plugin.
// Mirrors internal/netcheck probes, proxy resolution, region checks, and redacted reporting.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import tls from 'node:tls';
import net from 'node:net';
import { once } from 'node:events';
import { canonicalIP, publicIP, observeSystem, finishDiagnostics } from './network-diagnostics.mjs';

const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36';
const PROBE_TIMEOUT_MS = 9000;
const MAX_BODY_BYTES = 256 * 1024;
const GEMINI_MAX_BODY_BYTES = 2 * 1024 * 1024;
const MAX_CONCURRENCY = 4;

const RESTRICTED_COUNTRIES = new Set(['CN', 'HK', 'MO', 'RU', 'BY', 'IR', 'KP', 'SY', 'CU']);
const ISO3_TO_ISO2 = {
  USA: 'US', JPN: 'JP', SGP: 'SG', TWN: 'TW', KOR: 'KR', GBR: 'GB', DEU: 'DE', FRA: 'FR',
  NLD: 'NL', CAN: 'CA', AUS: 'AU', IND: 'IN', HKG: 'HK', CHN: 'CN', MAC: 'MO', RUS: 'RU',
  MYS: 'MY', THA: 'TH', VNM: 'VN', PHL: 'PH', IDN: 'ID', BRA: 'BR', MEX: 'MX', ITA: 'IT',
  ESP: 'ES', SWE: 'SE', CHE: 'CH', POL: 'PL', TUR: 'TR', ARE: 'AE', ZAF: 'ZA', NZL: 'NZ',
  IRL: 'IE', FIN: 'FI', NOR: 'NO', DNK: 'DK', AUT: 'AT', BEL: 'BE', PRT: 'PT', CZE: 'CZ',
  ISR: 'IL', SAU: 'SA', ARG: 'AR', CHL: 'CL', COL: 'CO', UKR: 'UA', ROU: 'RO', HUN: 'HU', GRC: 'GR',
};

const RE_GEMINI_REGION = /,2,1,200,"([A-Z]{3})"/;

const TUN_KEYWORDS = [
  'wintun', 'sing-box', 'singbox', 'clash', 'mihomo', 'flclash', 'verge',
  'nekoray', 'v2ray', 'xray', 'meow', 'tailscale', 'wireguard', 'tunnel', 'tun', 'utun', 'tap',
];

function detectTunAdapters() {
  try {
    const ifaces = os.networkInterfaces() || {};
    const found = [];
    for (const [name, addrs] of Object.entries(ifaces)) {
      if (!Array.isArray(addrs) || !addrs.length) continue;
      if (addrs.every(a => a.internal)) continue;
      const lower = name.toLowerCase();
      let matched = TUN_KEYWORDS.some(kw => lower.includes(kw));
      if (!matched) {
        matched = addrs.some(a => {
          if (a.family !== 'IPv4' && a.family !== 4) return false;
          const p = String(a.address || '').split('.').map(Number);
          if (p.length !== 4) return false;
          return (p[0] === 198 && (p[1] === 18 || p[1] === 19)) ||
                 (p[0] === 172 && (p[1] === 18 || p[1] === 19) && p[2] === 0);
        });
      }
      if (matched) found.push(name);
    }
    return found;
  } catch {
    return [];
  }
}

export function discoverEnabledCustomServices() {
  const localAppData = process.env.LOCALAPPDATA || (process.platform === 'win32' ? path.join(os.homedir(), 'AppData', 'Local') : '');
  if (!localAppData) return [];
  const modelsRoot = path.join(localAppData, 'Regravity', 'models');
  try {
    if (!fs.existsSync(modelsRoot)) return [];
    const seen = new Set();
    const out = [];
    for (const ent of fs.readdirSync(modelsRoot, { withFileTypes: true })) {
      if (!ent.isDirectory()) continue;
      const file = path.join(modelsRoot, ent.name, 'custom-services.json');
      if (!fs.existsSync(file)) continue;
      try {
        const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (!Array.isArray(rows)) continue;
        for (const r of rows) {
          const baseUrl = String(r?.baseUrl || '').trim();
          const id = String(r?.id || '').trim();
          if (!r?.enabled || !baseUrl || !id) continue;
          const key = `${id}|${baseUrl.toLowerCase()}`;
          if (seen.has(key)) continue;
          seen.add(key);
          out.push({ id, name: String(r?.name || id).trim(), baseUrl });
        }
      } catch {}
    }
    return out;
  } catch {
    return [];
  }
}

function readWindowsSystemProxy() {
  if (process.platform !== 'win32') return '';
  try {
    const out = execFileSync(
      'reg',
      ['query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings'],
      { encoding: 'utf8', timeout: 1500, windowsHide: true },
    );
    const enabledMatch = /ProxyEnable\s+REG_DWORD\s+0x([0-9a-f]+)/i.exec(out);
    if (!enabledMatch || parseInt(enabledMatch[1], 16) === 0) return '';
    const srvMatch = /ProxyServer\s+REG_SZ\s+([^\r\n]+)/i.exec(out);
    // null means Windows enabled proxying without a usable server.
    let raw = srvMatch?.[1].trim();
    if (!raw) return null;
    // Handle per-protocol entries like "http=127.0.0.1:7890;https=127.0.0.1:7890"
    if (/^(?:https?|socks|ftp)=/i.test(raw)) {
      const map = {};
      for (const part of raw.split(';')) {
        const eq = part.indexOf('=');
        if (eq > 0) map[part.slice(0, eq).trim().toLowerCase()] = part.slice(eq + 1).trim();
      }
      raw = map.https || map.http || (map.socks ? 'socks5://' + map.socks : '');
      if (!raw) return null;
    }
    return /^[a-z0-9]+:\/\//i.test(raw) ? raw : 'http://' + raw;
  } catch {
    return '';
  }
}

function readMacSystemProxy() {
  if (process.platform !== 'darwin') return '';
  try {
    const out = execFileSync('scutil', ['--proxy'], { encoding: 'utf8', timeout: 1500 });
    const val = (key) => {
      const m = new RegExp(`^\\s*${key}\\s*:\\s*([^\\r\\n]+)`, 'm').exec(out);
      return m ? m[1].trim() : '';
    };
    if (val('HTTPSEnable') === '1' && val('HTTPSProxy')) {
      const port = val('HTTPSPort') || '80';
      return `http://${val('HTTPSProxy')}:${port}`;
    }
    if (val('HTTPEnable') === '1' && val('HTTPProxy')) {
      const port = val('HTTPPort') || '80';
      return `http://${val('HTTPProxy')}:${port}`;
    }
    if (val('SOCKSEnable') === '1' && val('SOCKSProxy')) {
      return 'socks5://' + formatProxyHost(val('SOCKSProxy')) + ':' + (val('SOCKSPort') || '1080');
    }
    return '';
  } catch {
    return '';
  }
}

function stripGsettingsValue(raw) {
  return String(raw || '').trim().replace(/^'+|'+$/g, '').trim();
}

function parseGsettingsPort(raw) {
  const m = /(\d+)\s*$/.exec(String(raw || '').trim());
  const port = m ? Number(m[1]) : 0;
  return Number.isInteger(port) && port > 0 && port <= 65535 ? port : 0;
}

function formatProxyHost(raw) {
  const h = stripGsettingsValue(raw);
  if (!h) return '';
  if (h.includes(':') && !h.startsWith('[')) return `[${h}]`;
  return h;
}

export function parseGsettingsProxy(getValue) {
  try {
    const mode = stripGsettingsValue(getValue('org.gnome.system.proxy', 'mode')).toLowerCase();
    if (mode !== 'manual') return '';
    for (const [schema, scheme] of [
      ['org.gnome.system.proxy.https', 'http'],
      ['org.gnome.system.proxy.http', 'http'],
      ['org.gnome.system.proxy.socks', 'socks5'],
    ]) {
      const host = formatProxyHost(getValue(schema, 'host'));
      const port = parseGsettingsPort(getValue(schema, 'port'));
      if (host && port > 0) return `${scheme}://${host}:${port}`;
    }
    return '';
  } catch {
    return '';
  }
}

function readLinuxSystemProxy() {
  if (process.platform !== 'linux') return '';
  const getValue = (schema, key) => execFileSync(
    'gsettings',
    ['get', schema, key],
    { encoding: 'utf8', timeout: 1500, stdio: ['ignore', 'pipe', 'ignore'] },
  );
  return parseGsettingsProxy(getValue);
}

const RAW_EFFECTIVE_PROXY = Symbol('rawEffectiveProxy');

function redactProxyString(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  try {
    const withScheme = /^[a-z0-9]+:\/\//i.test(s) ? s : `http://${s}`;
    const u = new URL(withScheme);
    return /^[a-z0-9]+:\/\//i.test(s)
      ? redactProxyUrl(u)
      : `${u.hostname}${u.port ? ':' + u.port : ''}`;
  } catch {
    return '[invalid]';
  }
}

function redactTargetUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  try {
    const u = new URL(s);
    return `${u.origin}${u.pathname}`;
  } catch {
    const cut = s.search(/[?#]/);
    return redactProxyString(cut >= 0 ? s.slice(0, cut) : s);
  }
}

export function detectProxyEnv() {
  const envHttp = process.env.HTTP_PROXY || process.env.http_proxy || '';
  const envHttps = process.env.HTTPS_PROXY || process.env.https_proxy || '';
  const envAll = process.env.ALL_PROXY || process.env.all_proxy || '';
  const envProxy = envHttps || envHttp || envAll;
  const sysProxy = process.platform === 'win32'
    ? readWindowsSystemProxy()
    : process.platform === 'darwin'
      ? readMacSystemProxy()
      : process.platform === 'linux'
        ? readLinuxSystemProxy()
        : '';
  const tunAdapters = detectTunAdapters();
  const tunActive = tunAdapters.length > 0;
  const systemProxyEnabled = sysProxy !== '';
  const effective = envProxy || sysProxy;
  return {
    envHttpProxy: redactProxyString(envHttp),
    envHttpsProxy: redactProxyString(envHttps),
    envAllProxy: redactProxyString(envAll),
    systemProxyEnabled,
    systemProxyServer: redactProxyString(sysProxy),
    tunActive, tunAdapters,
    effectiveMode: envProxy ? 'env' : systemProxyEnabled ? 'system' : tunActive ? 'tun' : 'direct',
    effectiveProxy: redactProxyString(effective),
    [RAW_EFFECTIVE_PROXY]: effective,
  };
}

function resolveProxy(customProxy, env) {
  const raw = String(customProxy || '').trim();
  const proxyMode = raw ? 'custom' : 'auto';
  const effective = raw || env[RAW_EFFECTIVE_PROXY] || env.effectiveProxy;
  if (!effective) {
    if (env.effectiveMode === 'system' || env.effectiveMode === 'env') throw new Error('invalid proxy configuration');
    return { proxyUrl: null, proxyMode, proxyUsed: '' };
  }
  try {
    const u = new URL(/^[a-z0-9]+:\/\//i.test(effective) ? effective : 'http://' + effective);
    if (!['http:', 'https:', 'socks5:', 'socks5h:'].includes(u.protocol) || !u.hostname || /[;=]/.test(u.hostname) ||
        (u.pathname && u.pathname !== '/') || u.search || u.hash || u.port === '0') throw new Error();
    decodeURIComponent(u.username);
    decodeURIComponent(u.password);
    return { proxyUrl: u, proxyMode, proxyUsed: redactProxyUrl(u) };
  } catch {
    // Invalid system/environment settings must never fall back to direct access.
    throw new Error('invalid proxy configuration');
  }
}

function redactProxyUrl(u) {
  if (!u) return '';
  return `${u.protocol}//${u.hostname}${u.port ? ':' + u.port : ''}`;
}

function createTimingState() {
  return {
    t0: performance.now(),
    dnsStart: null,
    tcpStart: null,
    tlsStart: null,
    reqStart: null,
    dnsMs: null,
    tcpMs: null,
    tlsMs: null,
    ttfbMs: null,
    snapshot() {
      return {
        dnsMs: this.dnsMs,
        tcpMs: this.tcpMs,
        tlsMs: this.tlsMs,
        ttfbMs: this.ttfbMs,
      };
    },
  };
}

function msSince(start) {
  if (start === null || start === undefined) return null;
  return Math.max(0, Math.round(performance.now() - start));
}

function attachSocketTiming(sock, timing, { expectTls = false } = {}) {
  if (!sock || !sock.connecting) return;
  timing.dnsStart = performance.now();
  sock.once('lookup', () => {
    if (timing.dnsMs === null) {
      timing.dnsMs = msSince(timing.dnsStart ?? timing.t0);
    }
    if (timing.tcpStart === null) {
      timing.tcpStart = performance.now();
    }
  });
  sock.once('connect', () => {
    if (timing.tcpMs === null) {
      timing.tcpMs = msSince(timing.tcpStart ?? timing.dnsStart ?? timing.t0);
    }
    if (expectTls && timing.tlsStart === null) {
      timing.tlsStart = performance.now();
    }
  });
  if (expectTls) {
    sock.once('secureConnect', () => {
      if (timing.tlsMs === null) {
        timing.tlsMs = msSince(timing.tlsStart ?? timing.tcpStart ?? timing.t0);
      }
    });
  }
}

function isSocks(proxy) {
  return proxy?.protocol === 'socks5:' || proxy?.protocol === 'socks5h:';
}

// Send the hostname to the proxy, never to the local resolver. The same
// handshake serves HTTP probes and the reusable HTTPS speed-test agent.
async function socksTunnel(proxy, host, port, onSocket) {
  const socket = net.connect({ host: proxy.hostname.replace(/^\[|\]$/g, ''), port: Number(proxy.port) || 1080 });
  onSocket?.(socket);
  const timer = setTimeout(() => socket.destroy(new Error('Proxy timeout')), 8000);
  const read = async size => {
    let bytes;
    while (!(bytes = socket.read(size))) {
      if (socket.destroyed || socket.readableEnded) throw new Error('Proxy closed connection');
      await once(socket, 'readable');
    }
    return bytes;
  };
  try {
    await once(socket, 'connect');
    const user = Buffer.from(decodeURIComponent(proxy.username));
    const pass = Buffer.from(decodeURIComponent(proxy.password));
    const name = Buffer.from(host.replace(/^\[|\]$/g, ''));
    if ([user, pass, name].some(b => b.length > 255)) throw new Error('Invalid proxy configuration');
    const auth = user.length || pass.length;
    socket.write(Buffer.from(auth ? [5, 2, 0, 2] : [5, 1, 0]));
    const [version, method] = await read(2);
    if (version !== 5 || (method !== 0 && !(auth && method === 2))) throw new Error('Proxy authentication failed');
    if (method === 2) {
      socket.write(Buffer.from([1, user.length, ...user, pass.length, ...pass]));
      const response = await read(2);
      if (response[0] !== 1 || response[1] !== 0) throw new Error('Proxy authentication failed');
    }
    socket.write(Buffer.from([5, 1, 0, 3, name.length, ...name, port >> 8, port & 255]));
    const [v, code, , type] = await read(4);
    if (v !== 5 || code !== 0) throw new Error('Proxy connection failed');
    const len = type === 1 ? 4 : type === 4 ? 16 : type === 3 ? (await read(1))[0] : 0;
    if (!len) throw new Error('Invalid proxy reply');
    await read(len + 2);
    return socket;
  } catch (err) {
    socket.destroy();
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// Mirror the desktop dial policy for direct/TUN probes. Keep proxy DNS on
// the proxy and do not change families on explicit IPv4/IPv6 exit checks.
export async function probeHttp(targetUrl, options = {}) {
  const start = Date.now();
  const remaining = () => (options.timeoutMs ?? PROBE_TIMEOUT_MS) - (Date.now() - start);
  let url;
  try { url = new URL(targetUrl); } catch { return requestOnce(targetUrl, options); }
  const initialHost = url.hostname;
  for (let redirects = 0; ; redirects++) {
    const host = url.hostname.replace(/^\[|\]$/g, '');
    const local = host === 'localhost' || host === '::1' || (net.isIPv4(host) && host.startsWith('127.'));
    if (local && url.hostname !== initialHost) {
      return { ok: false, error: 'Invalid redirect', latencyMs: Date.now() - start, timing: createTimingState().snapshot() };
    }
    const proxyUrl = local ? null : options.proxyUrl;
    const prefer4 = !proxyUrl && !options.family && !local && !net.isIP(host);
    const opts = { ...options, proxyUrl, timeoutMs: Math.max(1, remaining()) };
    let r = await requestOnce(url, { ...opts, family: prefer4 ? 4 : options.family });
    if (prefer4 && !r.ok && remaining() > 0 && /ENOTFOUND|EAI_AGAIN|ECONNREFUSED|EHOSTUNREACH|ENETUNREACH|EAFNOSUPPORT/i.test(r.error)) {
      const noIPv4 = /ENOTFOUND/i.test(r.error);
      const fallback = await requestOnce(url, { ...opts, family: 6, timeoutMs: Math.min(remaining(), noIPv4 ? Infinity : 2500) });
      if (fallback.ok || noIPv4) r = fallback;
    }
    r.latencyMs = Date.now() - start;
    if (!options.followRedirects || !r.ok || ![301, 302, 303, 307, 308].includes(r.statusCode) || !r.headers.location) return r;
    if (redirects >= 9 || remaining() <= 0) return { ...r, ok: false, error: 'Redirect limit' };
    let next;
    try { next = new URL(r.headers.location, url); } catch { return r; }
    if (!['http:', 'https:'].includes(next.protocol) || next.username || next.password) return { ...r, ok: false, error: 'Invalid redirect' };
    url = next;
  }
}

function requestOnce(targetUrl, { proxyUrl = null, timeoutMs = PROBE_TIMEOUT_MS, headers = {}, method = 'GET', family = 0, maxBodyBytes = MAX_BODY_BYTES } = {}) {
  return new Promise((resolve) => {
    const startMs = Date.now();
    const timing = createTimingState();
    let settled = false;
    const finish = (res) => {
      if (settled) return;
      settled = true;
      resolve({ ...res, latencyMs: Date.now() - startMs, timing: res.timing || timing.snapshot() });
    };

    let target;
    try {
      target = new URL(targetUrl);
    } catch (err) {
      return finish({ ok: false, statusCode: 0, body: '', headers: {}, error: err.message });
    }

    const reqHeaders = {
      'User-Agent': BROWSER_UA,
      Accept: '*/*',
      'Accept-Encoding': 'identity',
      ...headers,
    };

    let activeConnectReq = null;
    let activeTlsSock = null;
    let activeReq = null;
    let activeRes = null;

    const cleanupSockets = () => {
      for (const h of [activeRes, activeReq, activeTlsSock, activeConnectReq]) {
        if (h) {
          try { h.destroy(); } catch {}
        }
      }
    };

    const timer = setTimeout(() => {
      cleanupSockets();
      finish({ ok: false, statusCode: 0, body: '', headers: {}, error: 'timeout' });
    }, timeoutMs);

    const handleResponse = (res) => {
      activeRes = res;
      if (timing.ttfbMs === null) {
        timing.ttfbMs = msSince(timing.reqStart ?? timing.t0);
      }
      const chunks = [];
      let total = 0;
      const succeed = () => {
        clearTimeout(timer);
        finish({
          ok: true,
          statusCode: res.statusCode || 0,
          body: Buffer.concat(chunks).toString('utf8'),
          headers: res.headers || {},
          error: '',
        });
      };
      res.on('data', (chunk) => {
        if (settled) return;
        if (total < maxBodyBytes) {
          const take = chunk.subarray(0, maxBodyBytes - total);
          chunks.push(take);
          total += take.length;
        }
        if (total >= maxBodyBytes) {
          succeed();
          try { res.destroy(); } catch {}
        }
      });
      res.on('end', () => {
        if (!settled) succeed();
      });
      res.on('error', (err) => {
        if (settled) return;
        clearTimeout(timer);
        finish({ ok: false, statusCode: res.statusCode || 0, body: '', headers: {}, error: err.message });
      });
    };

    if (isSocks(proxyUrl)) {
      const secure = target.protocol === 'https:';
      const port = Number(target.port) || (secure ? 443 : 80);
      socksTunnel(proxyUrl, target.hostname, port, socket => {
        activeConnectReq = socket;
        attachSocketTiming(socket, timing);
      }).then(socket => {
        if (settled) return socket.destroy();
        timing.tlsStart = performance.now();
        const host = target.hostname.replace(/^\[|\]$/g, '');
        const stream = secure ? tls.connect({ socket, servername: host }) : socket;
        activeTlsSock = stream;
        if (secure) stream.once('secureConnect', () => { timing.tlsMs = msSince(timing.tlsStart); });
        activeReq = (secure ? https : http).request(target, {
          method, headers: reqHeaders, createConnection: () => stream, maxHeaderSize: 65536,
        }, handleResponse);
        activeReq.on('error', fail);
        activeReq.end();
      }).catch(fail);
      function fail(err) {
        clearTimeout(timer);
        cleanupSockets();
        finish({ ok: false, statusCode: 0, body: '', headers: {}, error: err.message });
      }
      return;
    }

    if (proxyUrl && target.protocol === 'https:') {
      const proxyPort = Number(proxyUrl.port) || (proxyUrl.protocol === 'https:' ? 443 : 80);
      const targetPort = Number(target.port) || 443;
      const connectHeaders = { Host: `${target.hostname}:${targetPort}` };
      if (proxyUrl.username || proxyUrl.password) {
        const auth = Buffer.from(`${decodeURIComponent(proxyUrl.username)}:${decodeURIComponent(proxyUrl.password)}`).toString('base64');
        connectHeaders['Proxy-Authorization'] = `Basic ${auth}`;
      }
      const proxyMod = proxyUrl.protocol === 'https:' ? https : http;
      const connectReq = proxyMod.request({
        host: proxyUrl.hostname.replace(/^\[|\]$/g, ''),
        port: proxyPort,
        method: 'CONNECT',
        path: `${target.hostname}:${targetPort}`,
        headers: connectHeaders,
      });
      activeConnectReq = connectReq;
      connectReq.on('socket', (sock) => {
        attachSocketTiming(sock, timing, { expectTls: proxyUrl.protocol === 'https:' });
      });
      connectReq.on('connect', (res, socket) => {
        if (settled) {
          socket.destroy();
          return;
        }
        if (res.statusCode !== 200) {
          socket.destroy();
          clearTimeout(timer);
          return finish({ ok: false, statusCode: res.statusCode || 0, body: '', headers: {}, error: `Proxy CONNECT ${res.statusCode}` });
        }
        const targetTlsStart = performance.now();
        const tlsSock = tls.connect({ socket, servername: target.hostname });
        activeTlsSock = tlsSock;
        tlsSock.once('secureConnect', () => {
          if (timing.tlsMs === null) {
            timing.tlsMs = msSince(targetTlsStart);
          }
        });
        tlsSock.on('error', (err) => {
          clearTimeout(timer);
          finish({ ok: false, statusCode: 0, body: '', headers: {}, error: err.message });
        });
        const req = https.request({
          host: target.hostname,
          port: targetPort,
          path: target.pathname + target.search,
          method,
          headers: { ...reqHeaders, Host: target.host },
          maxHeaderSize: 65536,
          createConnection: () => tlsSock,
        }, handleResponse);
        activeReq = req;
        req.once('finish', () => {
          if (timing.reqStart === null) timing.reqStart = performance.now();
        });
        req.on('error', (err) => {
          clearTimeout(timer);
          finish({ ok: false, statusCode: 0, body: '', headers: {}, error: err.message });
        });
        req.end();
      });
      connectReq.on('error', (err) => {
        clearTimeout(timer);
        finish({ ok: false, statusCode: 0, body: '', headers: {}, error: `Proxy error: ${err.message}` });
      });
      connectReq.end();
      return;
    }

    const useHttpForwardProxy = Boolean(proxyUrl && target.protocol === 'http:');
    const mod = useHttpForwardProxy
      ? (proxyUrl.protocol === 'https:' ? https : http)
      : (target.protocol === 'https:' ? https : http);
    const forwardHeaders = { ...reqHeaders, Host: target.host };
    if (useHttpForwardProxy && (proxyUrl.username || proxyUrl.password)) {
      const auth = Buffer.from(`${decodeURIComponent(proxyUrl.username)}:${decodeURIComponent(proxyUrl.password)}`).toString('base64');
      forwardHeaders['Proxy-Authorization'] = `Basic ${auth}`;
    }
    const reqOpts = useHttpForwardProxy
      ? {
          host: proxyUrl.hostname.replace(/^\[|\]$/g, ''),
          port: Number(proxyUrl.port) || (proxyUrl.protocol === 'https:' ? 443 : 80),
          path: target.href,
          method,
          headers: forwardHeaders,
          maxHeaderSize: 65536,
        }
      : {
          host: target.hostname.replace(/^\[|\]$/g, ''),
          port: Number(target.port) || (target.protocol === 'https:' ? 443 : 80),
          path: target.pathname + target.search,
          method,
          headers: reqHeaders,
          maxHeaderSize: 65536,
          ...(family ? { family } : {}),
        };
    const expectTls = useHttpForwardProxy ? proxyUrl.protocol === 'https:' : target.protocol === 'https:';
    const req = mod.request(reqOpts, handleResponse);
    activeReq = req;
    req.on('socket', (sock) => {
      attachSocketTiming(sock, timing, { expectTls });
    });
    req.once('finish', () => {
      if (timing.reqStart === null) timing.reqStart = performance.now();
    });
    req.on('error', (err) => {
      clearTimeout(timer);
      finish({ ok: false, statusCode: 0, body: '', headers: {}, error: err.message });
    });
    req.end();
  });
}

function shortErr(err) {
  const s = String(err || '').trim();
  if (!s) return 'Connection failed';
  if (/timeout|ETIMEDOUT/i.test(s)) return 'Timeout';
  if (/EAFNOSUPPORT/.test(s)) return 'Address family unsupported';
  if (/ENETUNREACH|EHOSTUNREACH/.test(s)) return 'No route';
  if (/ENOTFOUND|EAI_AGAIN/i.test(s)) return 'DNS lookup failed';
  if (/ECONNREFUSED/i.test(s)) return 'Connection refused';
  if (/ECONNRESET|socket hang up/i.test(s)) return 'Connection reset';
  if (/CERT|TLS|SSL/i.test(s)) return 'TLS handshake failed';
  return /^HTTP \d{3}$/.test(s) ? s : 'Connection failed';
}

function isRegionBlocked(cc) {
  return Boolean(cc && RESTRICTED_COUNTRIES.has(cc.toUpperCase()));
}

function httpsEndpoint(name, targetUrl, category = 'core') {
  return {
    name, targetUrl, category,
    async run(proxyUrl) {
      const { ok, statusCode, error, latencyMs, timing } = await probeHttp(targetUrl, { proxyUrl, method: 'HEAD' });
      if (!ok) return { status: 'error', detail: shortErr(error), latencyMs, timing };
      const warn = [403, 429, 451].includes(statusCode) || statusCode >= 500 || (category === 'reference' && statusCode >= 400);
      return { statusCode, status: warn ? 'warn' : 'ok', detail: warn ? 'HTTP ' + statusCode : 'HTTPS reachable', latencyMs, timing };
    },
  };
}

function modelAPI(name, targetUrl, headers = {}) {
  return {
    name, targetUrl, category: 'ai',
    async run(proxyUrl) {
      const r = await probeHttp(targetUrl, { proxyUrl, headers });
      const { statusCode, latencyMs, timing } = r;
      const result = (status, detail, hintKey = '') => ({ status, detail, hintKey, statusCode, latencyMs, timing });
      if (!r.ok) return result('error', shortErr(r.error));
      if (/unsupported_country_region_territory|not available in your (region|country)/i.test(r.body)) {
        return result('blocked', 'Region unsupported', 'hint_region_blocked');
      }
      if (statusCode === 200 || statusCode === 401) return result('ok', statusCode === 401 ? 'Authentication required' : 'API reachable');
      if (statusCode === 429) return result('warn', 'Rate limited');
      if (statusCode === 403 && (r.headers['cf-mitigated'] === 'challenge' || /<title>just a moment/i.test(r.body))) {
        return result('warn', 'CAPTCHA / risk challenge');
      }
      return result('warn', 'HTTP ' + statusCode);
    },
  };
}

async function webExit(name, host, proxyUrl) {
  const r = await probeHttp('https://' + host + '/cdn-cgi/trace', { proxyUrl, timeoutMs: 6000, maxBodyBytes: 8192 });
  const body = r.ok && r.statusCode === 200 ? r.body : '';
  return {
    name, statusCode: r.statusCode, latencyMs: r.latencyMs, error: r.ok ? '' : shortErr(r.error),
    ip: publicIP(/^ip=(\S+)/m.exec(body)?.[1]), region: /^loc=([A-Z]{2})\s*$/m.exec(body)?.[1] || '',
  };
}

const PROBE_DEFS = {
  cloud_prod: httpsEndpoint('Cloud Code', 'https://cloudcode-pa.googleapis.com/'),
  cloud_daily: httpsEndpoint('Cloud Code · Daily', 'https://daily-cloudcode-pa.googleapis.com/'),
  ai_code: httpsEndpoint('AI Code', 'https://aicode.googleapis.com/'),
  releases: httpsEndpoint('Regravity · Releases', 'https://github.com/wadewu-ml/regravity/releases/latest', 'reference'),
  chatgpt: modelAPI('ChatGPT / OpenAI', 'https://api.openai.com/v1/models'),
  claude: modelAPI('Claude', 'https://api.anthropic.com/v1/models', { 'anthropic-version': '2023-06-01' }),
  google_204: {
    name: 'Google 204', category: 'reference', targetUrl: 'https://www.google.com/generate_204',
    async run(proxyUrl) {
      const agent = createKeepAliveHttpsAgent(proxyUrl);
      const samples = [];
      let firstStatus = 0;
      let firstErr = '';
      let firstTiming = null;
      try {
        for (let i = 0; i < 3; i++) {
          const r = await transferWithAgent(this.targetUrl, { agent, timeoutMs: 5000 });
          if (!firstTiming && r.timing) firstTiming = r.timing;
          if (!r.ok) {
            if (i === 0) return { status: 'error', detail: shortErr(r.error), hintKey: 'hint_proxy_unreachable', latencyMs: r.elapsedMs, timing: r.timing };
            break;
          }
          if (i === 0) firstStatus = r.statusCode;
          if (r.statusCode === 204 || r.statusCode === 200) samples.push(r.elapsedMs);
        }
      } finally {
        agent.destroy();
      }
      if (!samples.length) {
        return { status: 'blocked', statusCode: firstStatus, detail: firstErr || `HTTP ${firstStatus}`, hintKey: 'hint_proxy_unreachable', timing: firstTiming };
      }
      const warm = samples.length > 2 ? samples.slice(1) : samples;
      const { latencyMs, jitterMs } = calcLatencyStats(warm);
      const highLat = latencyMs > 800 || jitterMs > 150;
      return {
        status: highLat ? 'warn' : 'ok',
        statusCode: firstStatus || 204,
        detail: 'HTTP 204',
        hintKey: highLat ? 'hint_high_latency' : '',
        latencyMs,
        jitterMs,
        timing: firstTiming,
      };
    },
  },
  google_oauth: {
    name: 'Google OAuth', category: 'core', targetUrl: 'https://oauth2.googleapis.com/tokeninfo',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { followRedirects: true, proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), hintKey: 'hint_google_auth', latencyMs: r.latencyMs, timing: r.timing };
      if (r.statusCode === 200 || r.statusCode === 400 || r.statusCode === 405) {
        return { status: 'ok', statusCode: r.statusCode, detail: 'Reachable', latencyMs: r.latencyMs, timing: r.timing };
      }
      return { status: 'blocked', statusCode: r.statusCode, detail: `HTTP ${r.statusCode}`, hintKey: 'hint_google_auth', latencyMs: r.latencyMs, timing: r.timing };
    },
  },
  antigravity_api: {
    name: 'Gemini API', category: 'ai', targetUrl: 'https://generativelanguage.googleapis.com/v1beta/models',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { followRedirects: true, proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), hintKey: 'hint_antigravity_api', latencyMs: r.latencyMs, timing: r.timing };
      const lower = String(r.body || '').toLowerCase();
      if (lower.includes('location is not supported')) {
        return { status: 'blocked', statusCode: r.statusCode, detail: 'Location not supported', hintKey: 'hint_region_blocked', latencyMs: r.latencyMs, timing: r.timing };
      }
      if (r.statusCode === 200 || r.statusCode === 400 || r.statusCode === 401 ||
          (r.statusCode === 403 && /api key|unregistered callers|api_key_invalid|permission_denied|permission denied on the service|access_denied/.test(lower))) {
        return { status: 'ok', statusCode: r.statusCode, detail: 'API reachable', latencyMs: r.latencyMs, timing: r.timing };
      }
      return { status: 'warn', statusCode: r.statusCode, detail: `HTTP ${r.statusCode}`, hintKey: 'hint_antigravity_api', latencyMs: r.latencyMs, timing: r.timing };
    },
  },
  github_api: {
    name: 'GitHub API', category: 'reference', targetUrl: 'https://api.github.com/zen',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { followRedirects: true, proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), hintKey: 'hint_github_api', latencyMs: r.latencyMs, timing: r.timing };
      if (r.statusCode === 200) {
        return { status: 'ok', statusCode: r.statusCode, detail: 'Reachable', latencyMs: r.latencyMs, timing: r.timing };
      }
      if (r.statusCode === 403 && r.headers['x-ratelimit-remaining'] === '0') {
        return { status: 'warn', statusCode: 403, detail: 'Rate limited (HTTP 403)', hintKey: 'hint_github_ratelimit', latencyMs: r.latencyMs, timing: r.timing };
      }
      return { status: 'error', statusCode: r.statusCode, detail: `HTTP ${r.statusCode}`, hintKey: 'hint_github_api', latencyMs: r.latencyMs, timing: r.timing };
    },
  },
  gemini: {
    name: 'Gemini Web', category: 'ai', targetUrl: 'https://gemini.google.com',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { followRedirects: true, proxyUrl, maxBodyBytes: GEMINI_MAX_BODY_BYTES });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), latencyMs: r.latencyMs, timing: r.timing };
      const body = String(r.body || '');
      const m = RE_GEMINI_REGION.exec(body);
      const region = m ? (ISO3_TO_ISO2[m[1]] || m[1]) : '';
      const hasOkFlag = body.includes('45631641,null,true') || body.includes('45617354,null,true');
      if (r.statusCode === 200 && hasOkFlag) {
        return { status: 'ok', statusCode: r.statusCode, region, detail: 'Supported', latencyMs: r.latencyMs, timing: r.timing };
      }
      const lower = body.toLowerCase();
      if (lower.includes('not available in your country') || lower.includes('location is not supported')) {
        return { status: 'blocked', statusCode: r.statusCode, region, detail: 'Region not supported', hintKey: 'hint_region_blocked', latencyMs: r.latencyMs, timing: r.timing };
      }
      if (r.statusCode === 200 && (lower.includes('gemini') || lower.includes('bard'))) {
        if (region) return { status: 'ok', statusCode: r.statusCode, region, detail: 'Reachable', latencyMs: r.latencyMs, timing: r.timing };
        return { status: 'warn', statusCode: r.statusCode, region, detail: 'Page loaded (region unverified)', hintKey: 'hint_gemini_unverified', latencyMs: r.latencyMs, timing: r.timing };
      }
      return { status: 'warn', statusCode: r.statusCode, region, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs, timing: r.timing };
    },
  },
};

const MINIMAL_IDS = ['google_oauth', 'cloud_prod', 'cloud_daily', 'ai_code', 'antigravity_api', 'gemini', 'chatgpt', 'claude'];
const FULL_EXTRA_IDS = ['google_204', 'github_api', 'releases'];

export function buildCustomProbeUrl(baseUrl) {
  const trimmed = String(baseUrl || '').trim();
  if (!trimmed) return '';
  try {
    const u = new URL(trimmed);
    u.hash = '';
    const pathname = u.pathname.replace(/\/+$/, '');
    u.pathname = pathname.endsWith('/models') ? pathname : `${pathname}/models`;
    return u.href;
  } catch {
    const base = trimmed.replace(/\/+$/, '');
    return base && !base.endsWith('/models') ? `${base}/models` : base;
  }
}

function normalizeCustomServiceUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  try {
    const u = new URL(trimmed);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
    u.hash = '';
    u.pathname = u.pathname.replace(/\/+$/, '') || '/';
    return `${u.protocol}//${u.host.toLowerCase()}${u.pathname === '/' ? '' : u.pathname}${u.search}`;
  } catch {
    return '';
  }
}

function customServiceHashId(normalizedUrl) {
  return `svc-${createHash('sha256').update(normalizedUrl).digest('hex').slice(0, 8)}`;
}

export function mergeCustomServices(extraServices = [], discoveredServices = []) {
  const seen = new Set();
  const out = [];
  const addEntry = (svc) => {
    if (!svc || typeof svc !== 'object') return;
    const explicitUrl = String(svc.url || '').trim();
    const baseUrl = String(svc.baseUrl || '').trim();
    const probeUrl = explicitUrl
      ? normalizeCustomServiceUrl(explicitUrl)
      : normalizeCustomServiceUrl(buildCustomProbeUrl(baseUrl));
    if (!probeUrl) return;
    const dedupKey = probeUrl.toLowerCase();
    if (seen.has(dedupKey)) return;
    seen.add(dedupKey);
    const id = String(svc.id || '').trim() || customServiceHashId(dedupKey);
    const name = String(svc.name || '').trim() || 'Custom service';
    out.push({ id, name, url: probeUrl, ...(baseUrl && !explicitUrl ? { baseUrl } : {}) });
  };
  if (Array.isArray(discoveredServices)) {
    for (const svc of discoveredServices) addEntry(svc);
  }
  if (Array.isArray(extraServices)) {
    for (const svc of extraServices) addEntry(svc);
  }
  return out;
}

export async function probeCustomService(proxyUrl, svc) {
  const explicitUrl = String(svc?.url || '').trim();
  const probeUrl = explicitUrl
    ? normalizeCustomServiceUrl(explicitUrl)
    : buildCustomProbeUrl(svc?.baseUrl);
  const safeTargetUrl = redactTargetUrl(probeUrl);
  if (!probeUrl) {
    return { id: `custom:${svc?.id || 'unknown'}`, name: svc?.name || 'Custom service', category: 'custom', targetUrl: '', status: 'error', detail: 'Missing Base URL', timing: { dnsMs: null, tcpMs: null, tlsMs: null, ttfbMs: null } };
  }
  const r = await probeHttp(probeUrl, { proxyUrl, followRedirects: true });
  if (!r.ok) {
    return { id: `custom:${svc.id}`, name: svc.name, category: 'custom', targetUrl: safeTargetUrl, status: 'error', detail: shortErr(r.error), hintKey: 'hint_custom_service', latencyMs: r.latencyMs, timing: r.timing };
  }
  if (r.statusCode < 500) {
    return { id: `custom:${svc.id}`, name: svc.name, category: 'custom', targetUrl: safeTargetUrl, status: 'ok', statusCode: r.statusCode, detail: `Reachable (HTTP ${r.statusCode})`, latencyMs: r.latencyMs, timing: r.timing };
  }
  return { id: `custom:${svc.id}`, name: svc.name, category: 'custom', targetUrl: safeTargetUrl, status: 'warn', statusCode: r.statusCode, detail: `Server error (HTTP ${r.statusCode})`, hintKey: 'hint_custom_service', latencyMs: r.latencyMs, timing: r.timing };
}

async function probeExitIP(echoUrl, { proxyUrl = null, echoTimeoutMs = 6000, geoTimeoutMs = 5000, family = 0, expectV6 = false } = {}) {
  const r = await probeHttp(echoUrl, { proxyUrl, timeoutMs: echoTimeoutMs, family });
  if (!r.ok || r.statusCode !== 200) {
    return { available: false, latencyMs: r.latencyMs, error: shortErr(r.error || `HTTP ${r.statusCode}`) };
  }
  let ip = '';
  try { ip = canonicalIP(JSON.parse(r.body)?.ip); } catch { ip = canonicalIP(r.body); }
  if (!ip || (!expectV6 && net.isIP(ip) !== 4)) return { available: false, error: 'empty IP response' };
  if (expectV6 && net.isIP(ip) !== 6) return { available: false, error: 'no IPv6 exit' };
  return { available: true, ip, latencyMs: r.latencyMs, ...await lookupGeo(ip, proxyUrl, geoTimeoutMs) };
}

async function lookupGeo(ip, proxyUrl, geoTimeoutMs) {
  let countryCode = '', country = '', city = '', isp = '', asn = '';
  const geo = await probeHttp(`https://ipwho.is/${encodeURIComponent(ip)}`, { proxyUrl, timeoutMs: geoTimeoutMs });
  if (geo.ok && geo.statusCode === 200) {
    try {
      const g = JSON.parse(geo.body);
      if (g?.success !== false) {
        countryCode = String(g.country_code || '').toUpperCase();
        country = String(g.country || '');
        city = String(g.city || '');
        isp = String(g.connection?.isp || g.connection?.org || '');
        asn = g.connection?.asn ? `AS${g.connection.asn}` : '';
      }
    } catch {}
  }
  if (!countryCode) {
    const fb = await probeHttp(`https://ipinfo.io/${encodeURIComponent(ip)}/json`, { proxyUrl, timeoutMs: geoTimeoutMs });
    if (fb.ok && fb.statusCode === 200) {
      try {
        const g = JSON.parse(fb.body);
        countryCode = String(g?.country || '').toUpperCase();
        city = city || String(g?.city || '');
        const org = String(g?.org || '').trim();
        const m = /^(AS\d+)\s*(.*)$/i.exec(org);
        if (m) {
          asn = asn || m[1].toUpperCase();
          isp = isp || m[2].trim();
        } else if (org) {
          isp = isp || org;
        }
      } catch {}
    }
  }
  return { countryCode, country, city, isp, asn };
}

function probeExitIPv4(proxyUrl) {
  return probeExitIP('https://api4.ipify.org?format=json', { proxyUrl, echoTimeoutMs: 6000, geoTimeoutMs: 5000, family: 4 });
}

function probeExitIPv6(proxyUrl) {
  // Hard 2.5s cap so IPv4-only networks/proxies fail fast without slowing down the whole check.
  return probeExitIP('https://api6.ipify.org?format=json', { proxyUrl, echoTimeoutMs: 2500, geoTimeoutMs: 2500, family: 6, expectV6: true });
}

export function getNetworkEnvSummary(customProxy = '') {
  const env = detectProxyEnv();
  const { proxyMode, proxyUsed } = resolveProxy(customProxy, env);
  return { proxyMode, proxyUsed, env };
}

function redactIP(ip) {
  const s = String(ip || '');
  const v4 = s.split('.');
  if (v4.length === 4) return `${v4[0]}.${v4[1]}.*.*`;
  if (s.includes(':')) return s.split(':').slice(0, 3).join(':') + '::*';
  return s ? '[redacted]' : '';
}

async function runPool(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const idx = next++;
      results[idx] = await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
  return results;
}

export async function runSingleProbe(probeId, customProxy = '', extraCustomServices = []) {
  const env = detectProxyEnv();
  const { proxyUrl } = resolveProxy(customProxy, env);
  if (String(probeId || '').startsWith('custom:')) {
    const id = String(probeId).slice('custom:'.length);
    const svc = mergeCustomServices(extraCustomServices, discoverEnabledCustomServices()).find(s => s.id === id);
    if (!svc) throw new Error(`Custom service "${id}" not found`);
    return probeCustomService(proxyUrl, svc);
  }
  const def = Object.hasOwn(PROBE_DEFS, probeId) && PROBE_DEFS[probeId];
  if (!def) throw new Error(`Unknown probe ID: ${probeId}`);
  const res = await def.run(proxyUrl);
  return { id: probeId, name: def.name, category: def.category, targetUrl: def.targetUrl, ...res };
}

export async function runNetworkCheck({ mode = 'full', customProxy = '', customServices: extraCustomServices = [] } = {}) {
  const started = Date.now();
  const effMode = ['minimal', 'privacy'].includes(mode) ? mode : 'full';
  const env = detectProxyEnv();
  const { proxyUrl, proxyMode, proxyUsed } = resolveProxy(customProxy, env);
  const ids = effMode !== 'minimal' ? [...MINIMAL_IDS, ...FULL_EXTRA_IDS] : MINIMAL_IDS;
  const customServices = mergeCustomServices(extraCustomServices, discoverEnabledCustomServices());
  const tasks = [
    ...ids.map(id => ({ kind: 'builtin', id })),
    ...customServices.map(svc => ({ kind: 'custom', svc })),
  ];

  const [ipv4, ipv6, exits, probes, system] = await Promise.all([
    probeExitIPv4(proxyUrl),
    probeExitIPv6(proxyUrl),
    Promise.all([
      webExit('ChatGPT', 'chatgpt.com', proxyUrl),
      webExit('Claude', 'claude.ai', proxyUrl),
      webExit('Cloudflare', 'www.cloudflare.com', proxyUrl),
    ]),
    runPool(tasks, MAX_CONCURRENCY, async (item) => {
      if (item.kind === 'custom') return probeCustomService(proxyUrl, item.svc);
      const def = PROBE_DEFS[item.id];
      const res = await def.run(proxyUrl);
      return { id: item.id, name: def.name, category: def.category, targetUrl: def.targetUrl, ...res };
    }),
    observeSystem(env, Boolean(proxyUrl), effMode === 'privacy', probeHttp, lookupGeo),
  ]);

  const warnings = [];
  const cc4 = (ipv4.countryCode || '').toUpperCase();
  const cc6 = (ipv6.countryCode || '').toUpperCase();
  const restrictedRegion = isRegionBlocked(cc4) || isRegionBlocked(cc6);
  const dualStackMismatch = Boolean(ipv4.available && ipv6.available && cc4 && cc6 && cc4 !== cc6);
  if (!ipv4.available) warnings.push('no_ipv4_exit');
  if (dualStackMismatch) warnings.push('dual_stack_mismatch');
  if (isRegionBlocked(cc4)) warnings.push('restricted_region_v4');
  if (isRegionBlocked(cc6)) warnings.push('restricted_region_v6');
  const diagnostics = finishDiagnostics(system, exits, ipv4, ipv6, env);
  if (diagnostics.localMatch) warnings.push('local_public_ip');
  if (diagnostics.exits.some(x => x.ip && !x.sameAsMain && (x.family === 'IPv4' ? ipv4 : ipv6).available)) warnings.push('split_exit');
  if (diagnostics.dns.some(x => x.family === 'ip' && (x.state !== 'ok' || x.ms >= 1500))) warnings.push('system_dns');
  const services = probes.filter(p => p.category !== 'reference');
  if (!diagnostics.explicit && env.tunActive && (diagnostics.route4 === 'other' || diagnostics.route6 === 'other' ||
      diagnostics.dns.some(x => x.host !== 'www.baidu.com' && ['other', 'mixed'].includes(x.route)))) warnings.push('tun_route_gap');
  const blocked = diagnostics.localMatch || services.some(p => p.hintKey === 'hint_region_blocked' ||
    (p.category === 'core' && ['blocked', 'error'].includes(p.status)));
  const verdict = blocked ? 'blocked' : warnings.length || services.some(p => p.status !== 'ok') ? 'warn' : 'ok';

  const report = {
    mode: effMode,
    verdict,
    diagnostics,
    proxyMode,
    proxyUsed,
    env,
    ipv4: { ...ipv4, ipRedacted: redactIP(ipv4.ip) },
    ipv6: { ...ipv6, ipRedacted: redactIP(ipv6.ip) },
    dualStackMismatch,
    restrictedRegion,
    warnings,
    probes,
    checkedAt: Date.now(),
    durationMs: Date.now() - started,
  };
  report.redactedReport = formatRedactedReport(report);
  return report;
}

export function formatRedactedReport(report) {
  const lines = [
    '# Regravity Network check (Redacted)',
    `- **Mode**: ${report.mode}`,
    `- **Verdict**: ${report.verdict}`,
    '- **Proxy**: ' + report.proxyMode + (report.env?.effectiveMode ? ' (' + report.env.effectiveMode + ')' : ''),
  ];
  if (report.ipv4?.available) {
    lines.push(`- **IPv4 Exit**: ${report.ipv4.countryCode || '??'}${report.ipv4.country ? ` (${report.ipv4.country})` : ''} · ${report.ipv4.ipRedacted || '[redacted]'}${report.ipv4.asn ? ` · ${report.ipv4.asn}` : ''}`);
  } else {
    lines.push(`- **IPv4 Exit**: unavailable (${report.ipv4?.error || 'unknown'})`);
  }
  if (report.ipv6?.available) {
    lines.push(`- **IPv6 Exit**: ${report.ipv6.countryCode || '??'}${report.ipv6.country ? ` (${report.ipv6.country})` : ''} · ${report.ipv6.ipRedacted || '[redacted]'}`);
  }
  if (report.warnings?.length) lines.push(`- **Warnings**: ${report.warnings.join(', ')}`);
  if (report.diagnostics) {
    const d = report.diagnostics;
    lines.push('- **Route**: IPv4 ' + d.route4 + ', IPv6 ' + d.route6 + ' · UDP/DNS: ' + d.leak.state);
    for (const x of d.exits) lines.push('- ' + x.name + ': ' + (x.label ? [x.label, x.family, x.region].join(' ') : x.error || 'Unverified'));
    for (const x of d.dns) lines.push('- DNS ' + x.host + ' ' + x.family + ': ' + (x.state === 'ok' ? x.ms + 'ms' : x.state));
  }
  lines.push('', '## Services');
  for (const p of report.probes || []) {
    const pName = p.category === 'custom' ? 'Custom service [REDACTED]' : p.name;
    lines.push(`- [${p.status}] ${pName}${p.region ? ` (${p.region})` : ''}: ${p.detail || ''}${p.latencyMs ? ` (${p.latencyMs}ms)` : ''}`);
  }
  return lines.join('\n') + '\n';
}

export function sanitizeReportForModel(report) {
  if (!report || typeof report !== 'object') return report;
  const redactExit = (exit) => {
    if (!exit || typeof exit !== 'object') return exit;
    const redacted = exit.ipRedacted || redactIP(exit.ip);
    return { ...exit, ip: redacted, ipRedacted: redacted };
  };
  const safeProbes = (report.probes || []).map((p) => (
    p.category === 'custom'
      ? { ...p, name: 'Custom service [REDACTED]', targetUrl: '' }
      : { ...p, targetUrl: redactTargetUrl(p.targetUrl) }
  ));
  const d = report.diagnostics;
  return {
    ...report,
    proxyUsed: '',
    env: { effectiveMode: report.env?.effectiveMode, tunActive: report.env?.tunActive },
    diagnostics: d && {
      ...d, exits: d.exits.map(({ ip, ...exit }) => exit),
      leak: { state: d.leak.state, udpState: d.leak.udpState, ecsState: d.leak.ecsState },
    },
    ipv4: redactExit(report.ipv4),
    ipv6: redactExit(report.ipv6),
    probes: safeProbes,
  };
}

// ---------------------------------------------------------------------------
// On-demand Cloudflare Speed Test (Latency / Jitter / Download / Upload)
// ---------------------------------------------------------------------------

export function calcLatencyStats(samples) {
  if (!samples.length) return { latencyMs: 0, jitterMs: 0 };
  const sorted = [...samples].sort((a, b) => a - b);
  let latencyMs = Math.round(sorted[Math.floor(sorted.length / 2)]);
  if (samples.length < 2) return { latencyMs, jitterMs: 0 };
  // Filter extreme reconnect spikes (> max(500ms, 4x median)) when at least 2 steady samples remain.
  const cutoff = Math.max(500, latencyMs * 4);
  const filtered = samples.filter((s) => s <= cutoff);
  const active = filtered.length >= 2 && filtered.length < samples.length ? filtered : samples;
  if (active !== samples) {
    const fsorted = [...active].sort((a, b) => a - b);
    latencyMs = Math.round(fsorted[Math.floor(fsorted.length / 2)]);
  }
  let diffSum = 0;
  for (let i = 1; i < active.length; i++) diffSum += Math.abs(active[i] - active[i - 1]);
  return { latencyMs, jitterMs: Math.round(diffSum / (active.length - 1)) };
}

function calcMbps(bytes, elapsedMs) {
  if (bytes <= 0 || elapsedMs <= 0) return 0;
  return Math.round(((bytes * 8) / (elapsedMs / 1000) / 1_000_000) * 100) / 100;
}

function createKeepAliveHttpsAgent(proxyUrl) {
  const agent = new https.Agent({ keepAlive: true, maxSockets: 1, keepAliveMsecs: 15000 });
  if (!proxyUrl) return agent;

  // Keep the proxy tunnel open across the three speed stages.
  agent.createConnection = (opts, cb) => {
    const targetHost = opts.host || opts.hostname;
    const targetPort = Number(opts.port) || 443;
    if (isSocks(proxyUrl)) {
      socksTunnel(proxyUrl, targetHost, targetPort).then(socket => {
        const stream = tls.connect({ socket, servername: targetHost });
        cb(null, stream);
      }, cb);
      return;
    }
    const proxyPort = Number(proxyUrl.port) || (proxyUrl.protocol === 'https:' ? 443 : 80);
    const connectHeaders = { Host: `${targetHost}:${targetPort}` };
    if (proxyUrl.username || proxyUrl.password) {
      const auth = Buffer.from(`${decodeURIComponent(proxyUrl.username)}:${decodeURIComponent(proxyUrl.password)}`).toString('base64');
      connectHeaders['Proxy-Authorization'] = `Basic ${auth}`;
    }
    const proxyMod = proxyUrl.protocol === 'https:' ? https : http;
    const connectReq = proxyMod.request({
      host: proxyUrl.hostname.replace(/^\[|\]$/g, ''),
      port: proxyPort,
      method: 'CONNECT',
      path: `${targetHost}:${targetPort}`,
      headers: connectHeaders,
    });
    let done = false;
    const fail = (err) => { if (!done) { done = true; cb(err); } };
    connectReq.setTimeout(8000, () => {
      try { connectReq.destroy(); } catch {}
      fail(new Error('Proxy CONNECT timeout'));
    });
    connectReq.on('connect', (res, socket) => {
      if (res.statusCode !== 200) {
        socket.destroy();
        return fail(new Error(`Proxy CONNECT ${res.statusCode}`));
      }
      const tlsSock = tls.connect({ socket, servername: targetHost });
      tlsSock.once('secureConnect', () => { if (!done) { done = true; cb(null, tlsSock); } });
      tlsSock.once('error', fail);
    });
    connectReq.once('error', fail);
    connectReq.end();
    return null;
  };
  return agent;
}

let sharedSpeedPool = { key: '', agent: null, timer: null };

function resetSharedSpeedAgent() {
  if (sharedSpeedPool.timer) {
    clearTimeout(sharedSpeedPool.timer);
    sharedSpeedPool.timer = null;
  }
  if (sharedSpeedPool.agent) {
    try { sharedSpeedPool.agent.destroy(); } catch {}
    sharedSpeedPool.agent = null;
  }
  sharedSpeedPool.key = '';
}

function getSharedSpeedAgent(proxyUrl) {
  const key = proxyUrl ? proxyUrl.href : 'direct';
  if (sharedSpeedPool.agent && sharedSpeedPool.key === key) {
    if (sharedSpeedPool.timer) clearTimeout(sharedSpeedPool.timer);
    sharedSpeedPool.timer = setTimeout(resetSharedSpeedAgent, 45000);
    sharedSpeedPool.timer.unref?.();
    return sharedSpeedPool.agent;
  }
  resetSharedSpeedAgent();
  const agent = createKeepAliveHttpsAgent(proxyUrl);
  const timer = setTimeout(resetSharedSpeedAgent, 45000);
  timer.unref?.();
  sharedSpeedPool = { key, agent, timer };
  return agent;
}

function transferWithAgent(targetUrl, { agent, timeoutMs = 15000, method = 'GET', bodyBuf = null, signal = null } = {}) {
  return new Promise((resolve) => {
    const startMs = Date.now();
    const timing = createTimingState();
    let transferStartMs = 0;
    let settled = false;
    let req = null;
    let activeRes = null;
    let timer = null;
    let onAbort = null;
    const finish = (res) => {
      if (settled) return;
      settled = true;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (signal && onAbort) {
        signal.removeEventListener('abort', onAbort);
        onAbort = null;
      }
      const now = Date.now();
      const elapsedMs = Math.max(1, now - startMs);
      const transferMs = transferStartMs > 0 ? Math.max(1, now - transferStartMs) : elapsedMs;
      resolve({ ...res, elapsedMs, transferMs, timing: res.timing || timing.snapshot() });
    };
    if (signal?.aborted) {
      return finish({ ok: false, aborted: true, statusCode: 0, bytesRead: 0, error: 'Aborted' });
    }
    let target;
    try { target = new URL(targetUrl); } catch (err) { return finish({ ok: false, statusCode: 0, bytesRead: 0, error: err.message }); }

    const reqHeaders = {
      'User-Agent': BROWSER_UA,
      Accept: '*/*',
      'Accept-Encoding': 'identity',
      Connection: 'keep-alive',
    };
    if (bodyBuf) {
      reqHeaders['Content-Type'] = 'application/octet-stream';
      reqHeaders['Content-Length'] = String(bodyBuf.length);
    }
    timer = setTimeout(() => {
      try { activeRes?.destroy(); } catch {}
      try { req?.destroy(); } catch {}
      finish({ ok: false, statusCode: 0, bytesRead: 0, error: 'Timeout' });
    }, timeoutMs);
    onAbort = () => {
      try { activeRes?.destroy(); } catch {}
      try { req?.destroy(); } catch {}
      finish({ ok: false, aborted: true, statusCode: 0, bytesRead: 0, error: 'Aborted' });
    };
    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true });
    }

    req = https.request({
      hostname: target.hostname,
      port: Number(target.port) || 443,
      path: target.pathname + target.search,
      method,
      headers: reqHeaders,
      maxHeaderSize: 65536,
      agent,
    }, (res) => {
      activeRes = res;
      if (timing.ttfbMs === null) {
        timing.ttfbMs = msSince(timing.reqStart ?? timing.t0);
      }
      if (!bodyBuf && !transferStartMs) transferStartMs = Date.now();
      let bytesRead = 0;
      res.on('data', (chunk) => { bytesRead += chunk.length; });
      res.on('end', () => {
        if (signal?.aborted) {
          return finish({ ok: false, aborted: true, statusCode: res.statusCode || 0, bytesRead, error: 'Aborted' });
        }
        finish({ ok: true, statusCode: res.statusCode || 0, bytesRead, error: '' });
      });
      res.on('error', (err) => {
        if (signal?.aborted) {
          return finish({ ok: false, aborted: true, statusCode: res.statusCode || 0, bytesRead, error: 'Aborted' });
        }
        finish({ ok: false, statusCode: res.statusCode || 0, bytesRead, error: shortErr(err.message) });
      });
    });
    req.on('socket', (sock) => {
      attachSocketTiming(sock, timing, { expectTls: true });
      if (bodyBuf) {
        if (sock.connecting) {
          sock.once('secureConnect', () => { if (!transferStartMs) transferStartMs = Date.now(); });
        } else if (!transferStartMs) {
          transferStartMs = Date.now();
        }
      }
    });
    req.once('finish', () => {
      if (timing.reqStart === null) timing.reqStart = performance.now();
    });
    req.on('error', (err) => {
      if (signal?.aborted) {
        return finish({ ok: false, aborted: true, statusCode: 0, bytesRead: 0, error: 'Aborted' });
      }
      finish({ ok: false, statusCode: 0, bytesRead: 0, error: shortErr(err.message) });
    });
    if (bodyBuf) req.write(bodyBuf);
    req.end();
  });
}

export async function runSpeedStage(stageOrOptions = {}, maybeOptions = {}) {
  const isObjectArg = stageOrOptions !== null && typeof stageOrOptions === 'object';
  const stage = isObjectArg ? (stageOrOptions.stage || 'latency') : (stageOrOptions || 'latency');
  const opts = isObjectArg ? stageOrOptions : (maybeOptions && typeof maybeOptions === 'object' ? maybeOptions : {});
  const customProxy = opts.customProxy || '';
  const signal = opts.signal || null;

  if (stage !== 'latency' && stage !== 'download' && stage !== 'upload') {
    throw new Error(`Unknown speed test stage: ${stage}`);
  }

  const env = detectProxyEnv();
  const { proxyUrl, proxyMode, proxyUsed } = resolveProxy(customProxy, env);

  if (stage === 'latency') {
    if (signal?.aborted) {
      resetSharedSpeedAgent();
      return { stage: 'latency', proxyMode, proxyUsed, latencyMs: 0, jitterMs: 0, aborted: true, error: '' };
    }
    // Reuse a persistent keep-alive TLS connection across latency -> download -> upload
    // so subsequent stages don't pay another cold TCP+TLS handshake over slow TUN nodes.
    let agent = getSharedSpeedAgent(proxyUrl);
    const samples = [];
    let lastErr = '';
    let consecutiveFails = 0;
    const stageStart = Date.now();
    const stageBudgetMs = 12000;
    for (let attempt = 0; attempt < 8 && samples.length < 6; attempt++) {
      if (signal?.aborted) {
        resetSharedSpeedAgent();
        return { stage: 'latency', proxyMode, proxyUsed, latencyMs: 0, jitterMs: 0, aborted: true, error: '' };
      }
      const elapsed = Date.now() - stageStart;
      if (attempt > 0 && elapsed >= stageBudgetMs) break;
      const remaining = Math.max(2000, stageBudgetMs - elapsed);
      // Keep per-ping timeout short (2.5s) so a blackholed cold TLS handshake over TUN
      // fails fast and retries on a fresh socket instead of hanging.
      const perReqTimeout = Math.min(2500, remaining);
      const r = await transferWithAgent('https://speed.cloudflare.com/__down?bytes=0', { agent, timeoutMs: perReqTimeout, signal });
      if (r.aborted || signal?.aborted) {
        resetSharedSpeedAgent();
        return { stage: 'latency', proxyMode, proxyUsed, latencyMs: 0, jitterMs: 0, aborted: true, error: '' };
      }
      if (r.ok && r.statusCode >= 200 && r.statusCode < 400) {
        samples.push(r.elapsedMs);
        consecutiveFails = 0;
      } else {
        lastErr = r.error || `HTTP ${r.statusCode}`;
        consecutiveFails += 1;
        resetSharedSpeedAgent();
        agent = getSharedSpeedAgent(proxyUrl);
        if (consecutiveFails >= 4 && samples.length === 0) break;
      }
    }
    if (samples.length === 0) resetSharedSpeedAgent();
    // Sample 0 warms up TCP+TLS; drop it whenever we have at least 2 samples.
    const warmSamples = samples.length >= 2 ? samples.slice(1) : samples;
    const stats = calcLatencyStats(warmSamples);
    return {
      stage: 'latency',
      proxyMode,
      proxyUsed,
      latencyMs: stats.latencyMs,
      jitterMs: stats.jitterMs,
      error: samples.length ? '' : (lastErr || 'Latency test failed'),
    };
  }

  if (stage === 'download') {
    const started = Date.now();
    if (signal?.aborted) {
      resetSharedSpeedAgent();
      return { stage: 'download', proxyUsed, downloadBytes: 0, downloadMbps: 0, durationMs: Date.now() - started, aborted: true, error: '' };
    }
    let agent = getSharedSpeedAgent(proxyUrl);
    const budgetMs = 10000;
    let totalBytes = 0;
    let totalTransferMs = 0;
    let chunkUrl = 'https://speed.cloudflare.com/__down?bytes=1048576';
    let lastErr = '';
    for (let c = 0; c < 6; c++) {
      if (signal?.aborted) {
        resetSharedSpeedAgent();
        return { stage: 'download', proxyUsed, downloadBytes: 0, downloadMbps: 0, durationMs: Date.now() - started, aborted: true, error: '' };
      }
      if (c > 0 && Date.now() - started >= budgetMs) break;
      let r = await transferWithAgent(chunkUrl, { agent, timeoutMs: 12000, signal });
      if (r.aborted || signal?.aborted) {
        resetSharedSpeedAgent();
        return { stage: 'download', proxyUsed, downloadBytes: 0, downloadMbps: 0, durationMs: Date.now() - started, aborted: true, error: '' };
      }
      if (!r.ok && totalBytes === 0 && c === 0 && Date.now() - started < budgetMs) {
        // Retry once on a fresh socket if the cached keep-alive socket went stale or timed out.
        resetSharedSpeedAgent();
        agent = getSharedSpeedAgent(proxyUrl);
        r = await transferWithAgent(chunkUrl, { agent, timeoutMs: 12000, signal });
        if (r.aborted || signal?.aborted) {
          resetSharedSpeedAgent();
          return { stage: 'download', proxyUsed, downloadBytes: 0, downloadMbps: 0, durationMs: Date.now() - started, aborted: true, error: '' };
        }
      }
      if (r.ok && (r.statusCode === 403 || r.statusCode === 429) && chunkUrl.includes('1048576')) {
        chunkUrl = 'https://speed.cloudflare.com/__down?bytes=524288';
        r = await transferWithAgent(chunkUrl, { agent, timeoutMs: 12000, signal });
        if (r.aborted || signal?.aborted) {
          resetSharedSpeedAgent();
          return { stage: 'download', proxyUsed, downloadBytes: 0, downloadMbps: 0, durationMs: Date.now() - started, aborted: true, error: '' };
        }
      }
      if (!r.ok || r.statusCode !== 200) {
        lastErr = r.error || `HTTP ${r.statusCode}`;
        if (totalBytes > 0) break;
        resetSharedSpeedAgent();
        return { stage: 'download', proxyUsed, downloadMbps: 0, downloadBytes: 0, error: lastErr };
      }
      totalBytes += r.bytesRead;
      totalTransferMs += r.transferMs;
    }
    const elapsedMs = Math.max(1, totalTransferMs || (Date.now() - started));
    return {
      stage: 'download', proxyUsed,
      downloadBytes: totalBytes,
      downloadMbps: calcMbps(totalBytes, elapsedMs),
      durationMs: Date.now() - started,
      error: totalBytes > 0 ? '' : (lastErr || 'Download failed'),
    };
  }

  const started = Date.now();
  if (signal?.aborted) {
    resetSharedSpeedAgent();
    return { stage: 'upload', proxyUsed, uploadMbps: 0, uploadBytes: 0, durationMs: Date.now() - started, aborted: true, error: '' };
  }
  let agent = getSharedSpeedAgent(proxyUrl);
  const payload = Buffer.alloc(2 * 1024 * 1024);
  let r;
  try {
    r = await transferWithAgent('https://speed.cloudflare.com/__up', {
      agent,
      timeoutMs: 16000,
      method: 'POST',
      bodyBuf: payload,
      signal,
    });
    if (r.aborted || signal?.aborted) {
      return { stage: 'upload', proxyUsed, uploadMbps: 0, uploadBytes: 0, durationMs: Date.now() - started, aborted: true, error: '' };
    }
    if (!r.ok && Date.now() - started < 12000) {
      resetSharedSpeedAgent();
      agent = getSharedSpeedAgent(proxyUrl);
      r = await transferWithAgent('https://speed.cloudflare.com/__up', {
        agent,
        timeoutMs: 16000,
        method: 'POST',
        bodyBuf: payload,
        signal,
      });
      if (r.aborted || signal?.aborted) {
        return { stage: 'upload', proxyUsed, uploadMbps: 0, uploadBytes: 0, durationMs: Date.now() - started, aborted: true, error: '' };
      }
    }
  } finally {
    resetSharedSpeedAgent();
  }
  const elapsedMs = Math.max(1, r?.transferMs || (Date.now() - started));
  if (!r.ok || r.statusCode < 200 || r.statusCode >= 300) {
    return { stage: 'upload', proxyUsed, uploadMbps: 0, uploadBytes: 0, error: r.error || `Upload failed (HTTP ${r.statusCode})` };
  }
  return {
    stage: 'upload', proxyUsed,
    uploadBytes: payload.length,
    uploadMbps: calcMbps(payload.length, elapsedMs),
    durationMs: Date.now() - started,
    error: '',
  };
}
