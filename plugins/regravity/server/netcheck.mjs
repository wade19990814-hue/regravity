// Zero-dependency cross-platform network diagnostics for Regravity Plugin.
// Mirrors internal/netcheck probes, proxy resolution, region checks, and redacted reporting.

import { execFileSync } from 'node:child_process';
import http from 'node:http';
import https from 'node:https';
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

export function detectProxyEnv() {
  const envHttp = process.env.HTTP_PROXY || process.env.http_proxy || '';
  const envHttps = process.env.HTTPS_PROXY || process.env.https_proxy || '';
  const envAll = process.env.ALL_PROXY || process.env.all_proxy || '';
  const envProxy = envHttps || envHttp || envAll;
  if (envProxy) {
    return {
      envHttpProxy: envHttp,
      envHttpsProxy: envHttps,
      envAllProxy: envAll,
      systemProxyServer: '',
      effectiveMode: 'env',
      effectiveProxy: envProxy,
    };
  }
  const sysProxy = readWindowsSystemProxy();
  return {
    envHttpProxy: '',
    envHttpsProxy: '',
    envAllProxy: '',
    systemProxyServer: sysProxy,
    effectiveMode: sysProxy ? 'system' : 'direct',
    effectiveProxy: sysProxy,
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
  if (env.effectiveProxy) {
    try {
      const u = normalizeProxyUrl(env.effectiveProxy);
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

    const timer = setTimeout(() => {
      finish({ ok: false, statusCode: 0, body: '', headers: {}, error: 'timeout' });
    }, timeoutMs);

    const handleResponse = (res) => {
      const chunks = [];
      let total = 0;
      res.on('data', (chunk) => {
        if (total < MAX_BODY_BYTES) {
          const take = chunk.subarray(0, MAX_BODY_BYTES - total);
          chunks.push(take);
          total += take.length;
        }
      });
      res.on('end', () => {
        clearTimeout(timer);
        finish({
          ok: true,
          statusCode: res.statusCode || 0,
          body: Buffer.concat(chunks).toString('utf8'),
          headers: res.headers || {},
          error: '',
        });
      });
      res.on('error', (err) => {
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
      connectReq.on('connect', (res, socket) => {
        if (res.statusCode !== 200) {
          socket.destroy();
          clearTimeout(timer);
          return finish({ ok: false, statusCode: res.statusCode || 0, body: '', headers: {}, error: `Proxy CONNECT ${res.statusCode}` });
        }
        const tlsSock = tls.connect({ socket, servername: target.hostname });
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
          createConnection: () => tlsSock,
        }, handleResponse);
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

    const mod = target.protocol === 'https:' ? https : http;
    const reqOpts = proxyUrl && target.protocol === 'http:'
      ? {
          host: proxyUrl.hostname,
          port: Number(proxyUrl.port) || 80,
          path: target.href,
          method,
          headers: { ...reqHeaders, Host: target.host },
        }
      : {
          host: target.hostname,
          port: Number(target.port) || (target.protocol === 'https:' ? 443 : 80),
          path: target.pathname + target.search,
          method,
          headers: reqHeaders,
          ...(family ? { family } : {}),
        };
    const req = mod.request(reqOpts, handleResponse);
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
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), latencyMs: r.latencyMs };
      if (r.statusCode === 204 || r.statusCode === 200) return { status: 'ok', statusCode: r.statusCode, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
      return { status: 'warn', statusCode: r.statusCode, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
    },
  },
  google_oauth: {
    name: 'Google OAuth', category: 'core', targetUrl: 'https://oauth2.googleapis.com/tokeninfo',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), latencyMs: r.latencyMs };
      // 400 Invalid Value confirms OAuth endpoint is reachable.
      if (r.statusCode === 200 || r.statusCode === 400 || r.statusCode === 401) {
        return { status: 'ok', statusCode: r.statusCode, detail: `Reachable (${r.statusCode})`, latencyMs: r.latencyMs };
      }
      return { status: 'warn', statusCode: r.statusCode, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
    },
  },
  antigravity_api: {
    name: 'Gemini / Antigravity API', category: 'core', targetUrl: 'https://generativelanguage.googleapis.com/v1beta/models',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), latencyMs: r.latencyMs };
      if (r.statusCode === 403 && /location is not supported/i.test(r.body)) {
        return { status: 'blocked', statusCode: 403, detail: 'Region not supported', latencyMs: r.latencyMs };
      }
      if (r.statusCode === 200 || r.statusCode === 400 || r.statusCode === 401 || r.statusCode === 403) {
        return { status: 'ok', statusCode: r.statusCode, detail: `Reachable (${r.statusCode})`, latencyMs: r.latencyMs };
      }
      return { status: 'warn', statusCode: r.statusCode, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
    },
  },
  github_api: {
    name: 'GitHub API', category: 'core', targetUrl: 'https://api.github.com/zen',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), latencyMs: r.latencyMs };
      if (r.statusCode === 200 || r.statusCode === 403) {
        return { status: 'ok', statusCode: r.statusCode, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
      }
      return { status: 'warn', statusCode: r.statusCode, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
    },
  },
  gemini: {
    name: 'Gemini Web', category: 'ai', targetUrl: 'https://gemini.google.com',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), latencyMs: r.latencyMs };
      const m = RE_GEMINI_REGION.exec(r.body);
      const iso2 = m ? (ISO3_TO_ISO2[m[1]] || m[1]) : '';
      if (isRegionBlocked(iso2)) {
        return { status: 'blocked', statusCode: r.statusCode, region: iso2, detail: 'Restricted region', latencyMs: r.latencyMs };
      }
      if (r.statusCode >= 200 && r.statusCode < 400) {
        return { status: 'ok', statusCode: r.statusCode, region: iso2, detail: iso2 ? 'Available' : `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
      }
      return { status: 'warn', statusCode: r.statusCode, region: iso2, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
    },
  },
  chatgpt: {
    name: 'ChatGPT / OpenAI', category: 'ai', targetUrl: 'https://chatgpt.com/cdn-cgi/trace',
    async run(proxyUrl) {
      const [trace, api] = await Promise.all([
        probeHttp(this.targetUrl, { proxyUrl }),
        probeHttp('https://api.openai.com/v1/models', { proxyUrl }),
      ]);
      const region = parseTraceLoc(trace.body);
      const latencyMs = api.ok ? api.latencyMs : trace.latencyMs;
      if (!trace.ok && !api.ok) return { status: 'error', detail: shortErr(api.error || trace.error), latencyMs };
      if (isRegionBlocked(region) || /unsupported_country_region_territory/i.test(api.body)) {
        return { status: 'blocked', statusCode: api.statusCode || trace.statusCode, region, detail: 'Region unsupported', latencyMs };
      }
      if (api.statusCode === 401 || api.statusCode === 200) {
        return { status: 'ok', statusCode: api.statusCode, region, detail: 'API reachable', latencyMs };
      }
      return { status: 'warn', statusCode: api.statusCode || trace.statusCode, region, detail: `HTTP ${api.statusCode || trace.statusCode}`, latencyMs };
    },
  },
  claude: {
    name: 'Claude / Anthropic', category: 'ai', targetUrl: 'https://claude.ai/cdn-cgi/trace',
    async run(proxyUrl) {
      const [trace, api] = await Promise.all([
        probeHttp(this.targetUrl, { proxyUrl }),
        probeHttp('https://api.anthropic.com/v1/models', { proxyUrl }),
      ]);
      const region = parseTraceLoc(trace.body);
      const latencyMs = api.ok ? api.latencyMs : trace.latencyMs;
      if (!trace.ok && !api.ok) return { status: 'error', detail: shortErr(api.error || trace.error), latencyMs };
      if (isRegionBlocked(region)) {
        return { status: 'blocked', statusCode: api.statusCode || trace.statusCode, region, detail: 'Region unsupported', latencyMs };
      }
      if (api.statusCode === 401 || api.statusCode === 400 || api.statusCode === 200) {
        return { status: 'ok', statusCode: api.statusCode, region, detail: 'API reachable', latencyMs };
      }
      return { status: 'warn', statusCode: api.statusCode || trace.statusCode, region, detail: `HTTP ${api.statusCode || trace.statusCode}`, latencyMs };
    },
  },
  grok: {
    name: 'Grok / xAI', category: 'ai', targetUrl: 'https://grok.com/cdn-cgi/trace',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), latencyMs: r.latencyMs };
      const region = parseTraceLoc(r.body);
      if (isRegionBlocked(region)) return { status: 'blocked', statusCode: r.statusCode, region, detail: 'Region unsupported', latencyMs: r.latencyMs };
      return { status: r.statusCode === 200 ? 'ok' : 'warn', statusCode: r.statusCode, region, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
    },
  },
  perplexity: {
    name: 'Perplexity', category: 'ai', targetUrl: 'https://www.perplexity.ai/cdn-cgi/trace',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), latencyMs: r.latencyMs };
      const region = parseTraceLoc(r.body);
      if (isRegionBlocked(region)) return { status: 'blocked', statusCode: r.statusCode, region, detail: 'Region unsupported', latencyMs: r.latencyMs };
      return { status: r.statusCode === 200 ? 'ok' : 'warn', statusCode: r.statusCode, region, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
    },
  },
  youtube: {
    name: 'YouTube', category: 'streaming', targetUrl: 'https://www.youtube.com/premium',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), latencyMs: r.latencyMs };
      const m = RE_YT_COUNTRY.exec(r.body);
      const region = m ? m[1] : '';
      if (r.statusCode >= 200 && r.statusCode < 400) {
        return { status: 'ok', statusCode: r.statusCode, region, detail: 'Available', latencyMs: r.latencyMs };
      }
      return { status: 'warn', statusCode: r.statusCode, region, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
    },
  },
  netflix: {
    name: 'Netflix', category: 'streaming', targetUrl: 'https://www.netflix.com/title/81280792',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), latencyMs: r.latencyMs };
      if (r.statusCode === 200 || r.statusCode === 301 || r.statusCode === 302) {
        return { status: 'ok', statusCode: r.statusCode, detail: 'Full / Reachable', latencyMs: r.latencyMs };
      }
      if (r.statusCode === 404) return { status: 'warn', statusCode: 404, detail: 'Originals only', latencyMs: r.latencyMs };
      return { status: 'blocked', statusCode: r.statusCode, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
    },
  },
  disney: {
    name: 'Disney+', category: 'streaming', targetUrl: 'https://www.disneyplus.com',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), latencyMs: r.latencyMs };
      if (r.statusCode >= 200 && r.statusCode < 400) return { status: 'ok', statusCode: r.statusCode, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
      return { status: 'blocked', statusCode: r.statusCode, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
    },
  },
  spotify: {
    name: 'Spotify', category: 'streaming', targetUrl: 'https://open.spotify.com',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), latencyMs: r.latencyMs };
      return { status: r.statusCode >= 200 && r.statusCode < 400 ? 'ok' : 'warn', statusCode: r.statusCode, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
    },
  },
  google_search: {
    name: 'Google Search', category: 'streaming', targetUrl: 'https://www.google.com/search?q=regravity&hl=en',
    async run(proxyUrl) {
      const r = await probeHttp(this.targetUrl, { proxyUrl });
      if (!r.ok) return { status: 'error', detail: shortErr(r.error), latencyMs: r.latencyMs };
      if (r.statusCode === 429 || /sorry\/index/i.test(String(r.headers?.location || ''))) {
        return { status: 'warn', statusCode: r.statusCode, detail: 'CAPTCHA / Rate-limited', latencyMs: r.latencyMs };
      }
      return { status: r.statusCode >= 200 && r.statusCode < 400 ? 'ok' : 'warn', statusCode: r.statusCode, detail: `HTTP ${r.statusCode}`, latencyMs: r.latencyMs };
    },
  },
};

const MINIMAL_IDS = ['google_204', 'google_oauth', 'antigravity_api', 'github_api', 'gemini', 'chatgpt', 'claude', 'grok', 'perplexity'];
const FULL_EXTRA_IDS = ['youtube', 'netflix', 'disney', 'spotify', 'google_search'];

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

  const geo = await probeHttp(`https://ipwho.is/${encodeURIComponent(ip)}`, { proxyUrl, timeoutMs: geoTimeoutMs });
  let countryCode = '', country = '', city = '', isp = '', asn = '';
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
  const def = PROBE_DEFS[probeId];
  if (!def) throw new Error(`Unknown probe ID: ${probeId}`);
  const env = detectProxyEnv();
  const { proxyUrl } = resolveProxy(customProxy, env);
  const res = await def.run(proxyUrl);
  return { id: probeId, name: def.name, category: def.category, targetUrl: def.targetUrl, ...res };
}

export async function runNetworkCheck({ mode = 'minimal', customProxy = '' } = {}) {
  const started = Date.now();
  const effMode = mode === 'full' ? 'full' : 'minimal';
  const env = detectProxyEnv();
  const { proxyUrl, proxyMode, proxyUsed } = resolveProxy(customProxy, env);
  const ids = effMode === 'full' ? [...MINIMAL_IDS, ...FULL_EXTRA_IDS] : MINIMAL_IDS;

  const [ipv4, ipv6, probes] = await Promise.all([
    probeExitIPv4(proxyUrl),
    probeExitIPv6(proxyUrl),
    runPool(ids, MAX_CONCURRENCY, async (id) => {
      const def = PROBE_DEFS[id];
      const res = await def.run(proxyUrl);
      return { id, name: def.name, category: def.category, targetUrl: def.targetUrl, ...res };
    }),
  ]);

  const warnings = [];
  const cc4 = (ipv4.countryCode || '').toUpperCase();
  const cc6 = (ipv6.countryCode || '').toUpperCase();
  const restrictedRegion = isRegionBlocked(cc4) || isRegionBlocked(cc6);
  const dualStackMismatch = Boolean(ipv4.available && ipv6.available && cc4 && cc6 && cc4 !== cc6);
  if (!ipv4.available) warnings.push('no_ipv4_exit');
  if (dualStackMismatch) warnings.push('dual_stack_mismatch');
  if (restrictedRegion) warnings.push('restricted_region');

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
    lines.push(`- [${p.status}] ${p.name}${p.region ? ` (${p.region})` : ''}: ${p.detail || ''}${p.latencyMs ? ` (${p.latencyMs}ms)` : ''}`);
  }
  return lines.join('\n') + '\n';
}

// ---------------------------------------------------------------------------
// On-demand Cloudflare Speed Test (Latency / Jitter / Download / Upload)
// ---------------------------------------------------------------------------
function transferHttp(targetUrl, { proxyUrl = null, timeoutMs = 15000, method = 'GET', bodyBuf = null } = {}) {
  return new Promise((resolve) => {
    const startMs = Date.now();
    let settled = false;
    const finish = (res) => {
      if (settled) return;
      settled = true;
      resolve({ ...res, elapsedMs: Math.max(1, Date.now() - startMs) });
    };

    let target;
    try {
      target = new URL(targetUrl);
    } catch (err) {
      return finish({ ok: false, statusCode: 0, bytesRead: 0, error: err.message });
    }

    const reqHeaders = {
      'User-Agent': BROWSER_UA,
      Accept: '*/*',
      'Accept-Encoding': 'identity',
      Host: target.host,
    };
    if (bodyBuf) {
      reqHeaders['Content-Type'] = 'application/octet-stream';
      reqHeaders['Content-Length'] = String(bodyBuf.length);
    }

    const timer = setTimeout(() => {
      finish({ ok: false, statusCode: 0, bytesRead: 0, error: 'Timeout' });
    }, timeoutMs);

    const handleResponse = (res) => {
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
      connectReq.on('connect', (res, socket) => {
        if (res.statusCode !== 200) {
          socket.destroy();
          clearTimeout(timer);
          return finish({ ok: false, statusCode: res.statusCode || 0, bytesRead: 0, error: `Proxy CONNECT ${res.statusCode}` });
        }
        const tlsSock = tls.connect({ socket, servername: target.hostname });
        tlsSock.on('error', (err) => {
          clearTimeout(timer);
          finish({ ok: false, statusCode: 0, bytesRead: 0, error: shortErr(err.message) });
        });
        const req = https.request({
          host: target.hostname,
          port: targetPort,
          path: target.pathname + target.search,
          method,
          headers: reqHeaders,
          createConnection: () => tlsSock,
        }, handleResponse);
        req.on('error', (err) => {
          clearTimeout(timer);
          finish({ ok: false, statusCode: 0, bytesRead: 0, error: shortErr(err.message) });
        });
        if (bodyBuf) req.write(bodyBuf);
        req.end();
      });
      connectReq.on('error', (err) => {
        clearTimeout(timer);
        finish({ ok: false, statusCode: 0, bytesRead: 0, error: shortErr(err.message) });
      });
      connectReq.end();
      return;
    }

    const mod = target.protocol === 'https:' ? https : http;
    const reqOpts = proxyUrl && target.protocol === 'http:'
      ? { host: proxyUrl.hostname, port: Number(proxyUrl.port) || 80, path: target.href, method, headers: reqHeaders }
      : { host: target.hostname, port: Number(target.port) || (target.protocol === 'https:' ? 443 : 80), path: target.pathname + target.search, method, headers: reqHeaders };
    const req = mod.request(reqOpts, handleResponse);
    req.on('error', (err) => {
      clearTimeout(timer);
      finish({ ok: false, statusCode: 0, bytesRead: 0, error: shortErr(err.message) });
    });
    if (bodyBuf) req.write(bodyBuf);
    req.end();
  });
}

function calcLatencyStats(samples) {
  if (!samples.length) return { latencyMs: 0, jitterMs: 0 };
  const sorted = [...samples].sort((a, b) => a - b);
  const latencyMs = Math.round(sorted[Math.floor(sorted.length / 2)]);
  if (samples.length < 2) return { latencyMs, jitterMs: 0 };
  let diffSum = 0;
  for (let i = 1; i < samples.length; i++) diffSum += Math.abs(samples[i] - samples[i - 1]);
  return { latencyMs, jitterMs: Math.round(diffSum / (samples.length - 1)) };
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

function transferWithAgent(targetUrl, { agent, timeoutMs = 15000, method = 'GET', bodyBuf = null } = {}) {
  return new Promise((resolve) => {
    const startMs = Date.now();
    let settled = false;
    const finish = (res) => {
      if (settled) return;
      settled = true;
      resolve({ ...res, elapsedMs: Math.max(1, Date.now() - startMs) });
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
      agent,
    }, (res) => {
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
    // Reuse a persistent keep-alive TLS connection so RTT reflects real session latency, not cold handshakes.
    const agent = createKeepAliveHttpsAgent(proxyUrl);
    const samples = [];
    let lastErr = '';
    try {
      for (let i = 0; i < 6; i++) {
        const r = await transferWithAgent('https://speed.cloudflare.com/__down?bytes=0', { agent, timeoutMs: 7000 });
        if (r.ok && r.statusCode >= 200 && r.statusCode < 400) {
          // Sample 0 warms up TCP+TLS; keep it only as fallback if subsequent samples fail.
          samples.push(r.elapsedMs);
        } else {
          lastErr = r.error || `HTTP ${r.statusCode}`;
        }
      }
    } finally {
      agent.destroy();
    }
    const warmSamples = samples.length > 2 ? samples.slice(1) : samples;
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
    const agent = createKeepAliveHttpsAgent(proxyUrl);
    const started = Date.now();
    const budgetMs = 8000;
    let totalBytes = 0;
    let chunkUrl = 'https://speed.cloudflare.com/__down?bytes=1048576';
    let lastErr = '';
    try {
      for (let c = 0; c < 6; c++) {
        if (c > 0 && Date.now() - started >= budgetMs) break;
        let r = await transferWithAgent(chunkUrl, { agent, timeoutMs: 10000 });
        if (r.ok && (r.statusCode === 403 || r.statusCode === 429) && chunkUrl.includes('1048576')) {
          chunkUrl = 'https://speed.cloudflare.com/__down?bytes=524288';
          r = await transferWithAgent(chunkUrl, { agent, timeoutMs: 10000 });
        }
        if (!r.ok || r.statusCode !== 200) {
          lastErr = r.error || `HTTP ${r.statusCode}`;
          if (totalBytes > 0) break;
          return { stage: 'download', downloadMbps: 0, downloadBytes: 0, error: lastErr };
        }
        totalBytes += r.bytesRead;
      }
    } finally {
      agent.destroy();
    }
    const elapsedMs = Math.max(1, Date.now() - started);
    return {
      stage: 'download',
      downloadBytes: totalBytes,
      downloadMbps: calcMbps(totalBytes, elapsedMs),
      durationMs: elapsedMs,
      error: totalBytes > 0 ? '' : (lastErr || 'Download failed'),
    };
  }

  if (stage === 'upload') {
    const agent = createKeepAliveHttpsAgent(proxyUrl);
    const payload = Buffer.alloc(2 * 1024 * 1024);
    const started = Date.now();
    let r;
    try {
      r = await transferWithAgent('https://speed.cloudflare.com/__up', {
        agent,
        timeoutMs: 14000,
        method: 'POST',
        bodyBuf: payload,
      });
    } finally {
      agent.destroy();
    }
    const elapsedMs = Math.max(1, Date.now() - started);
    if (!r.ok || r.statusCode < 200 || r.statusCode >= 300) {
      return { stage: 'upload', uploadMbps: 0, uploadBytes: 0, error: r.error || `Upload failed (HTTP ${r.statusCode})` };
    }
    return {
      stage: 'upload',
      uploadBytes: payload.length,
      uploadMbps: calcMbps(payload.length, elapsedMs),
      durationMs: elapsedMs,
      error: '',
    };
  }

  throw new Error(`Unknown speed test stage: ${stage}`);
}
