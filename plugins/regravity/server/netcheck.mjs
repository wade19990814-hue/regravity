// Zero-dependency cross-platform network diagnostics for Regravity Plugin.
// Mirrors internal/netcheck probes, proxy resolution, region checks, and redacted reporting.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import tls from 'node:tls';

const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36';
const PROBE_TIMEOUT_MS = 9000;
const MAX_BODY_BYTES = 256 * 1024;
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
const RE_YT_COUNTRY = /"INNERTUBE_CONTEXT_GL"\s*:\s*"([A-Z]{2})"/;
const RE_YT_CDN = /=>\s*([a-z0-9-]+)/i;
const RE_YT_AIRPORT = /([a-z]{3})\d/i;
const RE_NETFLIX_REQ_CTRY = /"requestCountry"\s*:\s*\{\s*"id"\s*:\s*"([A-Z]{2})"/;
const RE_NETFLIX_CTRY = /"(?:country|countryCode)"\s*:\s*"([A-Z]{2})"/;
const RE_TIKTOK_REGION = /"region"\s*:\s*"([A-Z]{2})"/;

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
    if (!srvMatch) return '';
    let raw = srvMatch[1].trim();
    if (!raw) return '';
    // Handle per-protocol entries like "http=127.0.0.1:7890;https=127.0.0.1:7890"
    if (raw.includes('=')) {
      const map = {};
      for (const part of raw.split(';')) {
        const eq = part.indexOf('=');
        if (eq > 0) map[part.slice(0, eq).trim().toLowerCase()] = part.slice(eq + 1).trim();
      }
      raw = map.https || map.http || '';
    }
    if (!raw || raw.startsWith('socks')) return '';
    return /^[a-z]+:\/\//i.test(raw) ? raw : `http://${raw}`;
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
    return '';
  } catch {
    return '';
  }
}

const RAW_EFFECTIVE_PROXY = Symbol('rawEffectiveProxy');

function redactProxyString(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.includes('=') && !s.includes('://')) {
    return s.split(';').map((part) => {
      const trimmed = part.trim();
      if (!trimmed) return '';
      const idx = trimmed.indexOf('=');
      if (idx < 0) return redactProxyString(trimmed);
      return `${trimmed.slice(0, idx).trim()}=${redactProxyString(trimmed.slice(idx + 1).trim())}`;
    }).filter(Boolean).join(';');
  }
  try {
    const withScheme = /^[a-z]+:\/\//i.test(s) ? s : `http://${s}`;
    const u = new URL(withScheme);
    return /^[a-z]+:\/\//i.test(s)
      ? redactProxyUrl(u)
      : `${u.hostname}${u.port ? ':' + u.port : ''}`;
  } catch {
    const at = s.lastIndexOf('@');
    if (at >= 0) {
      const sep = s.indexOf('://');
      return sep >= 0 && sep < at ? `${s.slice(0, sep + 3)}${s.slice(at + 1)}` : s.slice(at + 1);
    }
    return s;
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
  const sysProxy = process.platform === 'win32' ? readWindowsSystemProxy() : readMacSystemProxy();
  const tunAdapters = detectTunAdapters();
  const tunActive = tunAdapters.length > 0;
  if (envProxy) {
    return {
      envHttpProxy: redactProxyString(envHttp),
      envHttpsProxy: redactProxyString(envHttps),
      envAllProxy: redactProxyString(envAll),
      systemProxyEnabled: Boolean(sysProxy),
      systemProxyServer: redactProxyString(sysProxy),
      tunActive,
      tunAdapters,
      effectiveMode: 'env',
      effectiveProxy: redactProxyString(envProxy),
      [RAW_EFFECTIVE_PROXY]: envProxy,
    };
  }
  return {
    envHttpProxy: '',
    envHttpsProxy: '',
    envAllProxy: '',
    systemProxyEnabled: Boolean(sysProxy),
    systemProxyServer: redactProxyString(sysProxy),
    tunActive,
    tunAdapters,
    effectiveMode: sysProxy ? 'system' : (tunActive ? 'tun' : 'direct'),
    effectiveProxy: redactProxyString(sysProxy),
    [RAW_EFFECTIVE_PROXY]: sysProxy,
  };
}

function normalizeProxyUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  const withScheme = /^[a-z]+:\/\//i.test(s) ? s : `http://${s}`;
  const u = new URL(withScheme);
  if (u.protocol !== 'http:' && u.protocol !== 'https:') {
    throw new Error(`Unsupported proxy scheme "${u.protocol}" (use http:// or https://)`);
  }
  return u;
}

function resolveProxy(customProxy, env) {
  const raw = String(customProxy || '').trim();
  if (raw) {
    const u = normalizeProxyUrl(raw);
    return { proxyUrl: u, proxyMode: 'custom', proxyUsed: redactProxyUrl(u) };
  }
  const effective = env?.[RAW_EFFECTIVE_PROXY] || env?.effectiveProxy || '';
  if (effective) {
    try {
      const u = normalizeProxyUrl(effective);
      return { proxyUrl: u, proxyMode: env.effectiveMode || 'env', proxyUsed: redactProxyUrl(u) };
    } catch {
      return { proxyUrl: null, proxyMode: 'direct', proxyUsed: '' };
    }
  }
  return { proxyUrl: null, proxyMode: 'direct', proxyUsed: '' };
}

function redactProxyUrl(u) {
  if (!u) return '';
  return `${u.protocol}//${u.hostname}${u.port ? ':' + u.port : ''}`;
}

function probeHttp(targetUrl, { proxyUrl = null, timeoutMs = PROBE_TIMEOUT_MS, headers = {}, method = 'GET', family = 0 } = {}) {
  return new Promise((resolve) => {
    const startMs = Date.now();
    let settled = false;
    const finish = (res) => {
      if (settled) return;
      settled = true;
      resolve({ ...res, latencyMs: Date.now() - startMs });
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
        if (total < MAX_BODY_BYTES) {
          const take = chunk.subarray(0, MAX_BODY_BYTES - total);
          chunks.push(take);
          total += take.length;
        }
        if (total >= MAX_BODY_BYTES) {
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
        host: proxyUrl.hostname,
        port: proxyPort,
        method: 'CONNECT',
        path: `${target.hostname}:${targetPort}`,
        headers: connectHeaders,
      });
      activeConnectReq = connectReq;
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
        const tlsSock = tls.connect({ socket, servername: target.hostname });
        activeTlsSock = tlsSock;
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
          host: proxyUrl.hostname,
          port: Number(proxyUrl.port) || (proxyUrl.protocol === 'https:' ? 443 : 80),
          path: target.href,
          method,
          headers: forwardHeaders,
          maxHeaderSize: 65536,
        }
      : {
          host: target.hostname,
          port: Number(target.port) || (target.protocol === 'https:' ? 443 : 80),
          path: target.pathname + target.search,
          method,
          headers: reqHeaders,
          maxHeaderSize: 65536,
          ...(family ? { family } : {}),
        };
    const req = mod.request(reqOpts, handleResponse);
    activeReq = req;
    req.on('error', (err) => {
      clearTimeout(timer);
      finish({ ok: false, statusCode: 0, body: '', headers: {}, error: err.message });
    });
    req.end();
  });
}

function parseTraceLoc(body) {
  const m = /^loc=([A-Z]{2})$/m.exec(String(body || ''));
  return m ? m[1] : '';
}

function shortErr(err) {
  const s = String(err || '').trim();
  if (!s) return 'Connection failed';
  if (/timeout/i.test(s)) return 'Timeout';
  if (/ENOTFOUND|EAI_AGAIN/i.test(s)) return 'DNS lookup failed';
  if (/ECONNREFUSED/i.test(s)) return 'Connection refused';
  if (/ECONNRESET|socket hang up/i.test(s)) return 'Connection reset';
  if (/CERT|TLS|SSL/i.test(s)) return 'TLS handshake failed';
  return s.length > 48 ? s.slice(0, 47) + '…' : s;
}

function isRegionBlocked(cc) {
  return Boolean(cc && RESTRICTED_COUNTRIES.has(cc.toUpperCase()));
}

const PROBE_DEFS = {
  google_204: {
    name: 'Google 204', category: 'core', targetUrl: 'https://www.google.com/generate_204',
    async run(proxyUrl) {
      const agent = createKeepAliveHttpsAgent(proxyUrl);
      const samples = [];
      let firstStatus = 0;
      let firstErr = '';
      try {
        for (let i = 0; i < 3; i++) {
          const r = await transferWithAgent(this.targetUrl, { agent, timeoutMs: 5000 });
          if (!r.ok) {
            if (i === 0) return { status: 'error', detail: shortErr(r.error), hintKey: 'hint_proxy_unreachable', latencyMs: r.elapsedMs };
            break;
          }
          if (i === 0) firstStatus = r.statusCode;
          if (r.statusCode === 204 || r.statusCode === 200) samples.push(r.elapsedMs);
        }
      } finally {
        agent.destroy();
      }
      if (!samples.length) {
        return { status: 'blocked', statusCode: firstStatus, detail: firstErr || `HTTP ${firstStatus}`, hintKey: 'hint_proxy_unreachable' };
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
      };
    },
  },
  google_oauth: {
    name: 'Google OAuth', category: 'core', targetUrl: 'https://oauth2.googleapis.com/tokeninfo',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), hintKey: 'hint_google_auth', latencyMs: r.latencyMs };
      if (r.statusCode === 200 || r.statusCode === 400 || r.statusCode === 401 || r.statusCode === 405) {
        return { status: 'ok', statusCode: r.statusCode, detail: 'Reachable', latencyMs: r.latencyMs };
      }
      return { status: 'blocked', statusCode: r.statusCode, detail: `HTTP ${r.statusCode}`, hintKey: 'hint_google_auth', latencyMs: r.latencyMs };
    },
  },
  antigravity_api: {
    name: 'Antigravity / Gemini API', category: 'core', targetUrl: 'https://generativelanguage.googleapis.com/v1beta/models',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), hintKey: 'hint_antigravity_api', latencyMs: r.latencyMs };
      const lower = String(r.body || '').toLowerCase();
      if (r.statusCode === 451 || lower.includes('user location is not supported') || lower.includes('location is not supported')) {
        return { status: 'blocked', statusCode: r.statusCode, detail: 'Location not supported', hintKey: 'hint_region_blocked', latencyMs: r.latencyMs };
      }
      if (r.statusCode === 200 || r.statusCode === 400 || r.statusCode === 401 ||
          (r.statusCode === 403 && (lower.includes('api key') || lower.includes('unregistered callers') || lower.includes('permission_denied') || lower.includes('googleapis.com')))) {
        return { status: 'ok', statusCode: r.statusCode, detail: 'API reachable', latencyMs: r.latencyMs };
      }
      return { status: 'blocked', statusCode: r.statusCode, detail: `HTTP ${r.statusCode}`, hintKey: 'hint_antigravity_api', latencyMs: r.latencyMs };
    },
  },
  github_api: {
    name: 'GitHub API', category: 'core', targetUrl: 'https://api.github.com/zen',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), hintKey: 'hint_github_api', latencyMs: r.latencyMs };
      if (r.statusCode === 200) {
        return { status: 'ok', statusCode: r.statusCode, detail: 'Reachable', latencyMs: r.latencyMs };
      }
      if (r.statusCode === 403) {
        return { status: 'warn', statusCode: 403, detail: 'Rate limited (HTTP 403)', hintKey: 'hint_github_ratelimit', latencyMs: r.latencyMs };
      }
      return { status: 'error', statusCode: r.statusCode, detail: `HTTP ${r.statusCode}`, hintKey: 'hint_github_api', latencyMs: r.latencyMs };
    },
  },
  gemini: {
    name: 'Gemini', category: 'ai', targetUrl: 'https://gemini.google.com',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), hintKey: 'hint_region_blocked', latencyMs: r.latencyMs };
      const body = String(r.body || '');
      const m = RE_GEMINI_REGION.exec(body);
      const region = m ? (ISO3_TO_ISO2[m[1]] || m[1]) : '';
      const hasOkFlag = body.includes('45631641,null,true') || body.includes('45617354,null,true');
      if (r.statusCode === 200 && hasOkFlag) {
        if (isRegionBlocked(region)) {
          return { status: 'blocked', statusCode: r.statusCode, region, detail: 'Region restricted', hintKey: 'hint_region_blocked', latencyMs: r.latencyMs };
        }
        return { status: 'ok', statusCode: r.statusCode, region, detail: 'Supported', latencyMs: r.latencyMs };
      }
      const lower = body.toLowerCase();
      if (lower.includes('not available in your country') || lower.includes('unsupported') || isRegionBlocked(region)) {
        return { status: 'blocked', statusCode: r.statusCode, region, detail: 'Region not supported', hintKey: 'hint_region_blocked', latencyMs: r.latencyMs };
      }
      if ((r.statusCode >= 200 && r.statusCode < 400) && (lower.includes('gemini') || lower.includes('bard') || region)) {
        if (region) return { status: 'ok', statusCode: r.statusCode, region, detail: 'Reachable', latencyMs: r.latencyMs };
        return { status: 'warn', statusCode: r.statusCode, region, detail: 'Page loaded (region unverified)', hintKey: 'hint_gemini_unverified', latencyMs: r.latencyMs };
      }
      return { status: 'blocked', statusCode: r.statusCode, region, detail: `HTTP ${r.statusCode}`, hintKey: 'hint_region_blocked', latencyMs: r.latencyMs };
    },
  },
  chatgpt: {
    name: 'ChatGPT / OpenAI', category: 'ai', targetUrl: 'https://api.openai.com/v1/models',
    async run(proxyUrl) {
      const [trace, api] = await Promise.all([
        probeHttp('https://chatgpt.com/cdn-cgi/trace', { proxyUrl }),
        probeHttp(this.targetUrl, { proxyUrl }),
      ]);
      const region = parseTraceLoc(trace.body);
      const latencyMs = api.ok ? api.latencyMs : trace.latencyMs;
      if (!trace.ok && !api.ok) return { status: 'error', detail: shortErr(api.error || trace.error), hintKey: 'hint_openai_blocked', latencyMs };
      if (isRegionBlocked(region) || /unsupported_country_region_territory/i.test(api.body)) {
        return { status: 'blocked', statusCode: api.statusCode || trace.statusCode, region, detail: 'Region unsupported', hintKey: 'hint_region_blocked', latencyMs };
      }
      if (api.statusCode === 401 || api.statusCode === 200) {
        return { status: 'ok', statusCode: api.statusCode, region, detail: 'API & Web reachable', latencyMs };
      }
      if (api.statusCode === 403) {
        return { status: 'blocked', statusCode: 403, region, detail: 'Blocked (HTTP 403)', hintKey: 'hint_openai_blocked', latencyMs };
      }
      return { status: 'warn', statusCode: api.statusCode || trace.statusCode, region, detail: `HTTP ${api.statusCode || trace.statusCode}`, hintKey: 'hint_openai_blocked', latencyMs };
    },
  },
  claude: {
    name: 'Claude', category: 'ai', targetUrl: 'https://api.anthropic.com/v1/models',
    async run(proxyUrl) {
      const [trace, api] = await Promise.all([
        probeHttp('https://claude.ai/cdn-cgi/trace', { proxyUrl }),
        probeHttp(this.targetUrl, { proxyUrl, headers: { 'anthropic-version': '2023-06-01' } }),
      ]);
      const region = parseTraceLoc(trace.body);
      const latencyMs = api.ok ? api.latencyMs : trace.latencyMs;
      if (!trace.ok && !api.ok) return { status: 'error', detail: shortErr(api.error || trace.error), hintKey: 'hint_region_blocked', latencyMs };
      if (api.statusCode === 451 || /not available in your region/i.test(api.body) || isRegionBlocked(region)) {
        return { status: 'blocked', statusCode: api.statusCode || trace.statusCode, region, detail: 'Region unsupported', hintKey: 'hint_region_blocked', latencyMs };
      }
      if (api.statusCode === 401 || api.statusCode === 200) {
        return { status: 'ok', statusCode: api.statusCode, region, detail: 'Reachable', latencyMs };
      }
      if (api.statusCode === 403) {
        return { status: 'blocked', statusCode: 403, region, detail: 'Blocked (HTTP 403)', hintKey: 'hint_region_blocked', latencyMs };
      }
      return { status: 'warn', statusCode: api.statusCode || trace.statusCode, region, detail: `HTTP ${api.statusCode || trace.statusCode}`, latencyMs };
    },
  },
  grok: {
    name: 'Grok (xAI)', category: 'ai', targetUrl: 'https://api.x.ai/v1/models',
    async run(proxyUrl) {
      const [trace, api] = await Promise.all([
        probeHttp('https://grok.com/cdn-cgi/trace', { proxyUrl }),
        probeHttp(this.targetUrl, { proxyUrl }),
      ]);
      const region = parseTraceLoc(trace.body);
      const latencyMs = api.ok ? api.latencyMs : trace.latencyMs;
      if (!trace.ok && !api.ok) return { status: 'error', detail: shortErr(api.error || trace.error), hintKey: 'hint_region_blocked', latencyMs };
      if (api.statusCode === 451 || isRegionBlocked(region)) {
        return { status: 'blocked', statusCode: api.statusCode || trace.statusCode, region, detail: 'Region unsupported', hintKey: 'hint_region_blocked', latencyMs };
      }
      if (api.statusCode === 401 || api.statusCode === 200) {
        return { status: 'ok', statusCode: api.statusCode, region, detail: 'API & Web reachable', latencyMs };
      }
      if (api.statusCode === 403) {
        return { status: 'blocked', statusCode: 403, region, detail: 'Blocked (HTTP 403)', hintKey: 'hint_region_blocked', latencyMs };
      }
      return { status: 'warn', statusCode: api.statusCode || trace.statusCode, region, detail: `HTTP ${api.statusCode || trace.statusCode}`, latencyMs };
    },
  },
  meta_ai: {
    name: 'Meta AI', category: 'ai', targetUrl: 'https://www.meta.ai/',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, {
        proxyUrl,
        headers: {
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-Site': 'none',
          'Sec-Fetch-Dest': 'document',
        },
      });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), hintKey: 'hint_region_blocked', latencyMs: r.latencyMs };
      const text = String(r.body || '');
      if (r.statusCode === 451 || text.includes('GeoBlockedErrorRoot')) {
        return { status: 'blocked', statusCode: r.statusCode, detail: 'Region unavailable', hintKey: 'hint_region_blocked', latencyMs: r.latencyMs };
      }
      if (r.statusCode === 429 || text.includes('AbraRateLimitedErrorRoot')) {
        return { status: 'warn', statusCode: r.statusCode, detail: `Rate limited (HTTP ${r.statusCode})`, latencyMs: r.latencyMs };
      }
      if (text.includes('__rd_verify_') && text.includes('executeChallenge')) {
        return { status: 'warn', statusCode: r.statusCode, detail: 'CAPTCHA / risk challenge', latencyMs: r.latencyMs };
      }
      if (r.statusCode === 200 && (text.includes('AbraHomeRoot') || text.includes('KadabraRootContainer') || text.toLowerCase().includes('meta ai'))) {
        return { status: 'ok', statusCode: r.statusCode, detail: 'Available', latencyMs: r.latencyMs };
      }
      if (r.statusCode >= 300 && r.statusCode < 400) {
        return { status: 'ok', statusCode: r.statusCode, detail: 'Reachable', latencyMs: r.latencyMs };
      }
      if (r.statusCode === 403) {
        return { status: 'blocked', statusCode: 403, detail: 'Blocked (HTTP 403)', hintKey: 'hint_region_blocked', latencyMs: r.latencyMs };
      }
      return { status: 'warn', statusCode: r.statusCode, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
    },
  },
  perplexity: {
    name: 'Perplexity', category: 'ai', targetUrl: 'https://api.perplexity.ai/chat/completions',
    async run(proxyUrl) {
      const [trace, api] = await Promise.all([
        probeHttp('https://www.perplexity.ai/cdn-cgi/trace', { proxyUrl }),
        probeHttp(this.targetUrl, { proxyUrl }),
      ]);
      const region = parseTraceLoc(trace.body);
      const latencyMs = api.ok ? api.latencyMs : trace.latencyMs;
      if (!trace.ok && !api.ok) return { status: 'error', detail: shortErr(api.error || trace.error), hintKey: 'hint_region_blocked', latencyMs };
      if (api.statusCode === 451 || isRegionBlocked(region)) {
        return { status: 'blocked', statusCode: api.statusCode || trace.statusCode, region, detail: 'Region unsupported', hintKey: 'hint_region_blocked', latencyMs };
      }
      if (api.statusCode === 401 || api.statusCode === 405 || api.statusCode === 200) {
        return { status: 'ok', statusCode: api.statusCode, region, detail: 'API & Web reachable', latencyMs };
      }
      if (api.statusCode === 403) {
        return { status: 'blocked', statusCode: 403, region, detail: 'Blocked (HTTP 403)', hintKey: 'hint_region_blocked', latencyMs };
      }
      return { status: 'warn', statusCode: api.statusCode || trace.statusCode, region, detail: `HTTP ${api.statusCode || trace.statusCode}`, latencyMs };
    },
  },
  youtube: {
    name: 'YouTube', category: 'streaming', targetUrl: 'https://www.youtube.com/premium',
    async run(proxyUrl) {
      const [r, cdn] = await Promise.all([
        probeHttp(this.targetUrl, { proxyUrl, headers: { Cookie: 'CONSENT=YES+cb.20230531-04-p0.en+FX+908' } }),
        probeHttp('https://redirector.googlevideo.com/report_mapping', { proxyUrl, timeoutMs: 4500 }),
      ]);
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), latencyMs: r.latencyMs };
      const body = String(r.body || '');
      const m = RE_YT_COUNTRY.exec(body);
      const region = m ? m[1] : '';
      let cdnCode = '';
      if (cdn.ok && cdn.statusCode === 200) {
        const cm = RE_YT_CDN.exec(cdn.body);
        const am = cm ? RE_YT_AIRPORT.exec(cm[1]) : null;
        if (am) cdnCode = am[1].toUpperCase();
      }
      const withCdn = d => (cdnCode ? `${d} · CDN ${cdnCode}` : d);
      if (r.statusCode !== 200 && !(r.statusCode >= 300 && r.statusCode < 400)) {
        return { status: 'blocked', statusCode: r.statusCode, region, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
      }
      if (body.includes('Premium is not available in your country')) {
        return { status: 'warn', statusCode: r.statusCode, region, detail: withCdn('Premium unavailable'), latencyMs: r.latencyMs };
      }
      if (body.includes('YouTube Premium') || region) {
        return { status: 'ok', statusCode: r.statusCode, region, detail: withCdn('Premium available'), latencyMs: r.latencyMs };
      }
      return { status: 'ok', statusCode: r.statusCode, region, detail: withCdn('Available'), latencyMs: r.latencyMs };
    },
  },
  netflix: {
    name: 'Netflix', category: 'streaming', targetUrl: 'https://www.netflix.com/title/81280792',
    async run(proxyUrl) {
      const parseRegion = (txt) => {
        const s = String(txt || '');
        return (RE_NETFLIX_REQ_CTRY.exec(s) || RE_NETFLIX_CTRY.exec(s) || [])[1] || '';
      };
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), latencyMs: r.latencyMs };
      let region = parseRegion(r.body);
      if (!region) {
        const locM = /\/([a-z]{2})(?:-[a-z]+)?\/title\//i.exec(String(r.headers?.location || ''));
        if (locM) region = locM[1].toUpperCase();
      }
      if (r.statusCode === 200) {
        return { status: 'ok', statusCode: 200, region, detail: 'Full unlock', latencyMs: r.latencyMs };
      }
      if (r.statusCode === 403) {
        return { status: 'blocked', statusCode: 403, region, detail: 'IP banned (HTTP 403)', latencyMs: r.latencyMs };
      }
      const orig = await probeHttp('https://www.netflix.com/title/80018499', { proxyUrl });
      if (orig.ok && (orig.statusCode === 200 || (orig.statusCode >= 300 && orig.statusCode < 400 && !/unsupported|notavailable/i.test(String(orig.headers?.location || ''))))) {
        if (!region) region = parseRegion(orig.body);
        if (r.statusCode === 404) {
          return { status: 'warn', statusCode: 404, region, detail: 'Originals only', latencyMs: r.latencyMs };
        }
        return { status: 'ok', statusCode: r.statusCode, region, detail: 'Full unlock', latencyMs: r.latencyMs };
      }
      if (r.statusCode === 404) return { status: 'warn', statusCode: 404, region, detail: 'Originals only', latencyMs: r.latencyMs };
      return { status: 'blocked', statusCode: r.statusCode, region, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
    },
  },
  disney: {
    name: 'Disney+', category: 'streaming', targetUrl: 'https://www.disneyplus.com',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), latencyMs: r.latencyMs };
      const loc = String(r.headers?.location || '').toLowerCase();
      const lower = String(r.body || '').toLowerCase();
      if (r.statusCode === 403 || loc.includes('unavailable') || lower.includes('not available in your region')) {
        return { status: 'blocked', statusCode: r.statusCode, detail: 'Region unavailable', latencyMs: r.latencyMs };
      }
      if (r.statusCode >= 200 && r.statusCode < 400) return { status: 'ok', statusCode: r.statusCode, detail: 'Available', latencyMs: r.latencyMs };
      return { status: 'blocked', statusCode: r.statusCode, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
    },
  },
  spotify: {
    name: 'Spotify', category: 'streaming', targetUrl: 'https://open.spotify.com',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), latencyMs: r.latencyMs };
      const lower = String(r.body || '').toLowerCase();
      if (r.statusCode === 403 || lower.includes('not available in your country')) {
        return { status: 'blocked', statusCode: r.statusCode, detail: 'Region unavailable', latencyMs: r.latencyMs };
      }
      return { status: r.statusCode >= 200 && r.statusCode < 400 ? 'ok' : 'warn', statusCode: r.statusCode, detail: r.statusCode >= 200 && r.statusCode < 400 ? 'Available' : `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
    },
  },
  tiktok: {
    name: 'TikTok', category: 'streaming', targetUrl: 'https://www.tiktok.com',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), latencyMs: r.latencyMs };
      if (r.statusCode === 403 || r.statusCode === 451) {
        return { status: 'blocked', statusCode: r.statusCode, detail: `Blocked (HTTP ${r.statusCode})`, latencyMs: r.latencyMs };
      }
      const m = RE_TIKTOK_REGION.exec(String(r.body || ''));
      const region = m ? m[1] : '';
      if (r.statusCode >= 200 && r.statusCode < 400) {
        return { status: 'ok', statusCode: r.statusCode, region, detail: 'Available', latencyMs: r.latencyMs };
      }
      return { status: 'warn', statusCode: r.statusCode, region, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
    },
  },
  google_search: {
    name: 'Google Search', category: 'streaming', targetUrl: 'https://www.google.com/search?q=regravity&hl=en',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), latencyMs: r.latencyMs };
      const loc = String(r.headers?.location || '').toLowerCase();
      if (r.statusCode === 429 || loc.includes('/sorry/')) {
        return { status: 'warn', statusCode: r.statusCode, detail: 'CAPTCHA / risk challenge', hintKey: 'hint_google_captcha', latencyMs: r.latencyMs };
      }
      if (loc.includes('google.cn')) {
        return { status: 'blocked', statusCode: r.statusCode, detail: 'Redirected to CN', hintKey: 'hint_region_blocked', latencyMs: r.latencyMs };
      }
      return { status: r.statusCode >= 200 && r.statusCode < 400 ? 'ok' : 'warn', statusCode: r.statusCode, detail: r.statusCode >= 200 && r.statusCode < 400 ? 'Clean (no CAPTCHA)' : `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
    },
  },
};

const MINIMAL_IDS = ['google_204', 'google_oauth', 'antigravity_api', 'github_api', 'gemini', 'chatgpt', 'claude', 'grok', 'meta_ai', 'perplexity'];
const FULL_EXTRA_IDS = ['youtube', 'netflix', 'disney', 'spotify', 'tiktok', 'google_search'];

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

async function probeCustomService(proxyUrl, svc) {
  const probeUrl = buildCustomProbeUrl(svc?.baseUrl);
  const safeTargetUrl = redactTargetUrl(probeUrl);
  if (!probeUrl) {
    return { id: `custom:${svc.id}`, name: svc.name, category: 'custom', targetUrl: '', status: 'error', detail: 'Missing Base URL' };
  }
  const r = await probeHttp(probeUrl, { proxyUrl });
  if (!r.ok) {
    return { id: `custom:${svc.id}`, name: svc.name, category: 'custom', targetUrl: safeTargetUrl, status: 'error', detail: shortErr(r.error), hintKey: 'hint_custom_service', latencyMs: r.latencyMs };
  }
  if (r.statusCode < 500) {
    return { id: `custom:${svc.id}`, name: svc.name, category: 'custom', targetUrl: safeTargetUrl, status: 'ok', statusCode: r.statusCode, detail: `Reachable (HTTP ${r.statusCode})`, latencyMs: r.latencyMs };
  }
  return { id: `custom:${svc.id}`, name: svc.name, category: 'custom', targetUrl: safeTargetUrl, status: 'warn', statusCode: r.statusCode, detail: `Server error (HTTP ${r.statusCode})`, hintKey: 'hint_custom_service', latencyMs: r.latencyMs };
}

async function probeExitIP(echoUrl, { proxyUrl = null, echoTimeoutMs = 6000, geoTimeoutMs = 5000, family = 0, expectV6 = false } = {}) {
  const r = await probeHttp(echoUrl, { proxyUrl, timeoutMs: echoTimeoutMs, family });
  if (!r.ok || r.statusCode !== 200) {
    return { available: false, latencyMs: r.latencyMs, error: shortErr(r.error || `HTTP ${r.statusCode}`) };
  }
  let ip = '';
  try { ip = String(JSON.parse(r.body)?.ip || '').trim(); } catch {}
  if (!ip || (expectV6 && !ip.includes(':'))) {
    return { available: false, latencyMs: r.latencyMs, error: expectV6 ? 'No IPv6 exit' : 'Invalid IP response' };
  }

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
  return { available: true, ip, countryCode, country, city, isp, asn, latencyMs: r.latencyMs };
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

export async function runSingleProbe(probeId, customProxy = '') {
  const env = detectProxyEnv();
  const { proxyUrl } = resolveProxy(customProxy, env);
  if (String(probeId || '').startsWith('custom:')) {
    const id = String(probeId).slice('custom:'.length);
    const svc = discoverEnabledCustomServices().find(s => s.id === id);
    if (!svc) throw new Error(`Custom service "${id}" not found`);
    return probeCustomService(proxyUrl, svc);
  }
  const def = PROBE_DEFS[probeId];
  if (!def) throw new Error(`Unknown probe ID: ${probeId}`);
  const res = await def.run(proxyUrl);
  return { id: probeId, name: def.name, category: def.category, targetUrl: def.targetUrl, ...res };
}

export async function runNetworkCheck({ mode = 'minimal', customProxy = '' } = {}) {
  const started = Date.now();
  const effMode = mode === 'full' ? 'full' : 'minimal';
  const env = detectProxyEnv();
  const { proxyUrl, proxyMode, proxyUsed } = resolveProxy(customProxy, env);
  const ids = effMode === 'full' ? [...MINIMAL_IDS, ...FULL_EXTRA_IDS] : MINIMAL_IDS;
  const customServices = discoverEnabledCustomServices();
  const tasks = [
    ...ids.map(id => ({ kind: 'builtin', id })),
    ...customServices.map(svc => ({ kind: 'custom', svc })),
  ];

  const [ipv4, ipv6, probes] = await Promise.all([
    probeExitIPv4(proxyUrl),
    probeExitIPv6(proxyUrl),
    runPool(tasks, MAX_CONCURRENCY, async (item) => {
      if (item.kind === 'custom') return probeCustomService(proxyUrl, item.svc);
      const def = PROBE_DEFS[item.id];
      const res = await def.run(proxyUrl);
      return { id: item.id, name: def.name, category: def.category, targetUrl: def.targetUrl, ...res };
    }),
  ]);

  const warnings = [];
  const cc4 = (ipv4.countryCode || '').toUpperCase();
  const cc6 = (ipv6.countryCode || '').toUpperCase();
  const restrictedRegion = isRegionBlocked(cc4) || isRegionBlocked(cc6);
  const dualStackMismatch = Boolean(ipv4.available && ipv6.available && cc4 && cc6 && cc4 !== cc6);
  if (!ipv4.available) warnings.push('no_ipv4_exit');
  if (dualStackMismatch) warnings.push('dual_stack_mismatch');
  if (restrictedRegion) {
    warnings.push('restricted_region');
    for (const p of probes) {
      if (p.id === 'antigravity_api' && p.status === 'ok') {
        p.status = 'warn';
        p.detail = 'API reachable (exit restricted)';
        p.hintKey = 'hint_exit_restricted_unlock';
      }
    }
  }

  const coreFailed = probes.filter(p => p.category === 'core' && (p.status === 'blocked' || p.status === 'error'));
  const aiBlocked = probes.filter(p => p.category === 'ai' && (p.status === 'blocked' || p.status === 'error'));
  const anyWarn = probes.some(p => p.status === 'warn');

  let verdict = 'ok';
  if (restrictedRegion || dualStackMismatch || coreFailed.some(p => p.id === 'antigravity_api' || p.id === 'google_oauth')) {
    verdict = 'blocked';
  } else if (coreFailed.length > 0 || aiBlocked.length > 0 || anyWarn || warnings.length > 0) {
    verdict = 'warn';
  }

  const report = {
    mode: effMode,
    verdict,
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
    '# Regravity Network Check (Redacted)',
    `- **Mode**: ${report.mode}`,
    `- **Verdict**: ${report.verdict}`,
    `- **Proxy**: ${report.proxyMode}${report.proxyUsed ? ` (${report.proxyUsed})` : ''}`,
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
  return {
    ...report,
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

  // Reuse a single HTTP CONNECT + TLS tunnel inside the keep-alive agent pool.
  agent.createConnection = (opts, cb) => {
    const targetHost = opts.host || opts.hostname;
    const targetPort = Number(opts.port) || 443;
    const proxyPort = Number(proxyUrl.port) || (proxyUrl.protocol === 'https:' ? 443 : 80);
    const connectHeaders = { Host: `${targetHost}:${targetPort}` };
    if (proxyUrl.username || proxyUrl.password) {
      const auth = Buffer.from(`${decodeURIComponent(proxyUrl.username)}:${decodeURIComponent(proxyUrl.password)}`).toString('base64');
      connectHeaders['Proxy-Authorization'] = `Basic ${auth}`;
    }
    const proxyMod = proxyUrl.protocol === 'https:' ? https : http;
    const connectReq = proxyMod.request({
      host: proxyUrl.hostname,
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

function transferWithAgent(targetUrl, { agent, timeoutMs = 15000, method = 'GET', bodyBuf = null } = {}) {
  return new Promise((resolve) => {
    const startMs = Date.now();
    let transferStartMs = 0;
    let settled = false;
    const finish = (res) => {
      if (settled) return;
      settled = true;
      const now = Date.now();
      const elapsedMs = Math.max(1, now - startMs);
      const transferMs = transferStartMs > 0 ? Math.max(1, now - transferStartMs) : elapsedMs;
      resolve({ ...res, elapsedMs, transferMs });
    };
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
    const timer = setTimeout(() => {
      try { req.destroy(); } catch {}
      finish({ ok: false, statusCode: 0, bytesRead: 0, error: 'Timeout' });
    }, timeoutMs);

    const req = https.request({
      hostname: target.hostname,
      port: Number(target.port) || 443,
      path: target.pathname + target.search,
      method,
      headers: reqHeaders,
      maxHeaderSize: 65536,
      agent,
    }, (res) => {
      if (!bodyBuf && !transferStartMs) transferStartMs = Date.now();
      let bytesRead = 0;
      res.on('data', (chunk) => { bytesRead += chunk.length; });
      res.on('end', () => {
        clearTimeout(timer);
        finish({ ok: true, statusCode: res.statusCode || 0, bytesRead, error: '' });
      });
      res.on('error', (err) => {
        clearTimeout(timer);
        finish({ ok: false, statusCode: res.statusCode || 0, bytesRead, error: shortErr(err.message) });
      });
    });
    if (bodyBuf) {
      req.on('socket', (sock) => {
        if (sock.connecting) {
          sock.once('secureConnect', () => { if (!transferStartMs) transferStartMs = Date.now(); });
        } else if (!transferStartMs) {
          transferStartMs = Date.now();
        }
      });
    }
    req.on('error', (err) => {
      clearTimeout(timer);
      finish({ ok: false, statusCode: 0, bytesRead: 0, error: shortErr(err.message) });
    });
    if (bodyBuf) req.write(bodyBuf);
    req.end();
  });
}

export async function runSpeedStage({ stage = 'latency', customProxy = '' } = {}) {
  const env = detectProxyEnv();
  const { proxyUrl, proxyMode, proxyUsed } = resolveProxy(customProxy, env);

  if (stage === 'latency') {
    // Reuse a persistent keep-alive TLS connection across latency -> download -> upload
    // so subsequent stages don't pay another cold TCP+TLS handshake over slow TUN nodes.
    let agent = getSharedSpeedAgent(proxyUrl);
    const samples = [];
    let lastErr = '';
    let consecutiveFails = 0;
    const stageStart = Date.now();
    const stageBudgetMs = 12000;
    for (let attempt = 0; attempt < 8 && samples.length < 6; attempt++) {
      const elapsed = Date.now() - stageStart;
      if (attempt > 0 && elapsed >= stageBudgetMs) break;
      const remaining = Math.max(2000, stageBudgetMs - elapsed);
      // Keep per-ping timeout short (2.5s) so a blackholed cold TLS handshake over TUN
      // fails fast and retries on a fresh socket instead of hanging.
      const perReqTimeout = Math.min(2500, remaining);
      const r = await transferWithAgent('https://speed.cloudflare.com/__down?bytes=0', { agent, timeoutMs: perReqTimeout });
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
    let agent = getSharedSpeedAgent(proxyUrl);
    const started = Date.now();
    const budgetMs = 10000;
    let totalBytes = 0;
    let totalTransferMs = 0;
    let chunkUrl = 'https://speed.cloudflare.com/__down?bytes=1048576';
    let lastErr = '';
    for (let c = 0; c < 6; c++) {
      if (c > 0 && Date.now() - started >= budgetMs) break;
      let r = await transferWithAgent(chunkUrl, { agent, timeoutMs: 12000 });
      if (!r.ok && totalBytes === 0 && c === 0 && Date.now() - started < budgetMs) {
        // Retry once on a fresh socket if the cached keep-alive socket went stale or timed out.
        resetSharedSpeedAgent();
        agent = getSharedSpeedAgent(proxyUrl);
        r = await transferWithAgent(chunkUrl, { agent, timeoutMs: 12000 });
      }
      if (r.ok && (r.statusCode === 403 || r.statusCode === 429) && chunkUrl.includes('1048576')) {
        chunkUrl = 'https://speed.cloudflare.com/__down?bytes=524288';
        r = await transferWithAgent(chunkUrl, { agent, timeoutMs: 12000 });
      }
      if (!r.ok || r.statusCode !== 200) {
        lastErr = r.error || `HTTP ${r.statusCode}`;
        if (totalBytes > 0) break;
        resetSharedSpeedAgent();
        return { stage: 'download', downloadMbps: 0, downloadBytes: 0, error: lastErr };
      }
      totalBytes += r.bytesRead;
      totalTransferMs += r.transferMs;
    }
    const elapsedMs = Math.max(1, totalTransferMs || (Date.now() - started));
    return {
      stage: 'download',
      downloadBytes: totalBytes,
      downloadMbps: calcMbps(totalBytes, elapsedMs),
      durationMs: Date.now() - started,
      error: totalBytes > 0 ? '' : (lastErr || 'Download failed'),
    };
  }

  if (stage === 'upload') {
    let agent = getSharedSpeedAgent(proxyUrl);
    const payload = Buffer.alloc(2 * 1024 * 1024);
    const started = Date.now();
    let r;
    try {
      r = await transferWithAgent('https://speed.cloudflare.com/__up', {
        agent,
        timeoutMs: 16000,
        method: 'POST',
        bodyBuf: payload,
      });
      if (!r.ok && Date.now() - started < 12000) {
        resetSharedSpeedAgent();
        agent = getSharedSpeedAgent(proxyUrl);
        r = await transferWithAgent('https://speed.cloudflare.com/__up', {
          agent,
          timeoutMs: 16000,
          method: 'POST',
          bodyBuf: payload,
        });
      }
    } finally {
      resetSharedSpeedAgent();
    }
    const elapsedMs = Math.max(1, r?.transferMs || (Date.now() - started));
    if (!r.ok || r.statusCode < 200 || r.statusCode >= 300) {
      return { stage: 'upload', uploadMbps: 0, uploadBytes: 0, error: r.error || `Upload failed (HTTP ${r.statusCode})` };
    }
    return {
      stage: 'upload',
      uploadBytes: payload.length,
      uploadMbps: calcMbps(payload.length, elapsedMs),
      durationMs: Date.now() - started,
      error: '',
    };
  }

  throw new Error(`Unknown speed test stage: ${stage}`);
}
