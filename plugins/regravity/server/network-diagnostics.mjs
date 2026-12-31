// System observations for the standalone panel. No browser automation or dependencies.
import { randomBytes } from 'node:crypto';
import dgram from 'node:dgram';
import dns from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';
import os from 'node:os';

function subnets(entries) {
  const list = new BlockList();
  for (const [addr, bits] of entries) list.addSubnet(addr, bits, 'ipv' + isIP(addr));
  return addr => list.check(addr, 'ipv' + isIP(addr));
}

const virtual = subnets([
  ['198.18.0.0', 15], ['10.0.0.0', 8], ['172.16.0.0', 12], ['192.168.0.0', 16],
  ['127.0.0.0', 8], ['169.254.0.0', 16], ['2001:2::', 48], ['fc00::', 7], ['fe80::', 10], ['::1', 128],
]);
const nonPublic = subnets([
  ['0.0.0.0', 8], ['100.64.0.0', 10], ['224.0.0.0', 4], ['255.255.255.255', 32],
  ['::', 128], ['ff00::', 8],
]);

export function canonicalIP(raw) {
  const ip = String(raw || '').trim();
  if (!isIP(ip) || ip.includes('%')) return '';
  if (isIP(ip) === 4) return ip;
  const addr = new URL('http://[' + ip + ']').hostname.slice(1, -1);
  if (!addr.startsWith('::ffff:')) return addr;
  const words = addr.slice(7).split(':').map(x => parseInt(x, 16));
  return words.flatMap(x => [x >> 8, x & 255]).join('.');
}

export function publicIP(raw) {
  const ip = canonicalIP(raw);
  return ip && !virtual(ip) && !nonPublic(ip) ? ip : '';
}

// UDP connect with a numeric destination asks the OS to select a local address.
// Never send a datagram here. Only the opt-in STUN test below sends UDP data.
function routeFor(ip, interfaces, env) {
  return new Promise(resolve => {
    const socket = dgram.createSocket(isIP(ip) === 6 ? 'udp6' : 'udp4');
    const done = route => {
      socket.close();
      resolve(route);
    };
    socket.once('error', () => done('unknown'));
    socket.connect(443, ip, () => {
      const local = canonicalIP(socket.address().address);
      const name = interfaces.get(local);
      done(!name ? 'unknown' : env.tunAdapters.includes(name) ? 'tun' : 'other');
    });
  });
}

async function timedLookup(host, family, remaining) {
  const start = Date.now();
  let timer;
  try {
    const addresses = await Promise.race([
      dns.lookup(host, { family, all: true }),
      new Promise(resolve => { timer = setTimeout(resolve, remaining); }),
    ]);
    const state = !addresses ? 'timeout' : addresses.length ? 'ok' : 'empty';
    return { state, ms: Date.now() - start, addresses };
  } catch (err) {
    return { state: err.code === 'ENOTFOUND' ? 'empty' : 'failed', ms: Date.now() - start };
  } finally {
    clearTimeout(timer);
  }
}

async function sampleDNS(route) {
  const jobs = [];
  for (const host of ['www.google.com', 'claude.ai', 'www.baidu.com']) {
    for (const family of [0, 4, 6]) {
      jobs.push({ host, family });
    }
  }
  return Promise.all(jobs.map(async ({ host, family }) => {
    const { state, ms, addresses } = await timedLookup(host, family, 16000);
    const row = { host, family: family ? 'ip' + family : 'ip', state, ms, repeat: -1 };
    if (state !== 'ok') return row;
    const ips = addresses.map(x => canonicalIP(x.address)).filter(Boolean);
    row.virtual = ips.some(virtual);
    const [routes, next] = await Promise.all([
      Promise.all(ips.map(route)), timedLookup(host, family, Math.max(1, 16000 - ms)),
    ]);
    row.route = new Set(routes).size > 1 ? 'mixed' : routes[0] || 'unknown';
    if (next.state === 'ok') row.repeat = next.ms;
    return row;
  }));
}

const MAGIC = 0x2112a442;

export function parseStun(packet, transaction) {
  if (packet.length < 20 || packet.readUInt16BE(0) !== 0x101 ||
      packet.readUInt32BE(4) !== MAGIC || !packet.subarray(8, 20).equals(transaction)) return '';
  const end = 20 + packet.readUInt16BE(2);
  if (end > packet.length || end % 4) return '';
  let mapped = '';
  for (let i = 20; i + 4 <= end;) {
    const type = packet.readUInt16BE(i);
    const len = packet.readUInt16BE(i + 2);
    i += 4;
    if (i + len > end) return '';
    if ((type === 0x20 || type === 1) && len === 8 && packet[i + 1] === 1) {
      const addr = Buffer.from(packet.subarray(i + 4, i + 8));
      if (type === 0x20) for (let j = 0; j < 4; j++) addr[j] ^= packet[4 + j];
      const ip = publicIP(addr.join('.'));
      if (type === 0x20 && ip) return ip;
      mapped = ip;
    }
    i += (len + 3) & ~3;
  }
  return mapped;
}

async function stun(host, port) {
  const { addresses } = await timedLookup(host, 4, 2500);
  if (!addresses?.length) return '';
  return new Promise(resolve => {
    const socket = dgram.createSocket('udp4');
    const request = Buffer.alloc(20);
    request.writeUInt16BE(1);
    request.writeUInt32BE(MAGIC, 4);
    randomBytes(12).copy(request, 8);
    let closed = false;
    const done = ip => {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      socket.close();
      resolve(ip);
    };
    const timer = setTimeout(() => done(''), 2500);
    socket.once('error', () => done(''));
    socket.on('message', packet => {
      const ip = parseStun(packet, request.subarray(8));
      if (ip) done(ip);
    });
    socket.connect(port, addresses[0].address, () => socket.send(request));
  });
}

export function parseEcho(records) {
  let dnsIp = '', ecsPrefix = '';
  for (const record of records) {
    const text = record.trim();
    const prefix = /^(?:ecs|edns0-client-subnet)\s*:?\s*(\S+)/i.exec(text);
    if (prefix) {
      const [raw, bits] = prefix[1].split('/');
      const ip = canonicalIP(raw);
      if (ip && /^\d+$/.test(bits) && +bits > 0 && +bits <= (isIP(ip) === 4 ? 32 : 128)) {
        ecsPrefix ||= ip + '/' + Number(bits);
      }
    } else {
      dnsIp ||= publicIP(text.replace(/^ns\s*:?\s*/i, ''));
    }
  }
  return { dnsIp, ecsPrefix };
}

async function echoDNS() {
  for (const host of ['whoami.ds.akahelp.net', 'o-o.myaddr.l.google.com']) {
    const resolver = new dns.Resolver({ timeout: 3500, tries: 1 });
    const timer = setTimeout(() => resolver.cancel(), 3500);
    try {
      const records = await resolver.resolveTxt(host);
      const result = parseEcho(records.map(row => row.join('')));
      if (result.dnsIp || result.ecsPrefix) return result;
    } catch {
      // A resolver can suppress TXT records. Try the other echo service.
    } finally {
      clearTimeout(timer);
    }
  }
  return {};
}

async function leakCheck(lookupGeo) {
  const [udpIp, echo] = await Promise.all([
    stun('stun.cloudflare.com', 3478).then(ip => ip || stun('stun.l.google.com', 19302)),
    echoDNS(),
  ]);
  const leak = { state: 'checked', udpIp, ...echo };
  if (echo.dnsIp) {
    const geo = await lookupGeo(echo.dnsIp, null, 3000);
    leak.dnsRegion = geo.countryCode;
    leak.dnsResolver = geo.isp && geo.asn ? geo.isp + ' (' + geo.asn + ')' : geo.isp || geo.asn;
  }
  return leak;
}

export async function observeSystem(env, explicit, privacy, probeHttp, lookupGeo) {
  const interfaces = new Map();
  for (const [name, rows] of Object.entries(os.networkInterfaces())) {
    for (const row of rows || []) interfaces.set(canonicalIP(row.address), name);
  }
  const route = ip => routeFor(ip, interfaces, env);
  const [route4, route6, dnsRows, reference, leak] = await Promise.all([
    route('1.1.1.1'), route('2606:4700:4700::1111'),
    explicit ? [] : sampleDNS(route),
    explicit ? null : probeHttp('https://www.baidu.com/', { timeoutMs: 6000, maxBodyBytes: 4096 }),
    explicit ? { state: 'skipped' } : privacy ? leakCheck(lookupGeo) : { state: 'idle' },
  ]);
  return {
    explicit, route4, route6, dns: dnsRows, fakeIp: dnsRows.some(row => row.virtual), leak,
    referenceMs: reference?.ok && reference.statusCode < 400 ? Math.max(1, reference.latencyMs) : 0,
  };
}

export function finishDiagnostics(d, exits, ipv4, ipv6, env) {
  const main = [ipv4, ipv6].map(x => publicIP(x.ip)).filter(Boolean);
  const local = new Set(!d.explicit && env.tunActive
    ? Object.values(os.networkInterfaces()).flat().map(x => publicIP(x.address)).filter(Boolean) : []);
  const labels = new Map();
  function label(ip) {
    if (!labels.has(ip)) labels.set(ip, String.fromCharCode(65 + labels.size));
    if (local.has(ip)) d.localMatch = true;
    return labels.get(ip);
  }
  main.forEach(label);
  d.exits = exits.map(sample => {
    const ip = publicIP(sample.ip);
    if (!ip) return { ...sample, ip: '' };
    return { ...sample, ip, label: label(ip), family: 'IPv' + isIP(ip), sameAsMain: main.includes(ip) };
  });
  const leak = d.leak;
  if (leak.state !== 'checked') return d;
  const udp = leak.udpIp;
  if (udp && local.has(udp)) {
    leak.udpState = 'local_leak';
    d.localMatch = true;
  } else if (udp && main.includes(udp)) {
    leak.udpState = 'match';
    leak.udpRegion = ipv4.countryCode;
  } else {
    leak.udpState = udp && main.some(ip => isIP(ip) === 4) ? 'different' : 'unknown';
  }
  if (leak.ecsPrefix) {
    const [addr, bits] = leak.ecsPrefix.split('/');
    const baseline = main.find(ip => isIP(ip) === isIP(addr));
    leak.ecsState = !baseline ? 'unknown' : subnets([[addr, +bits]])(baseline) ? 'match' : 'different';
  } else {
    leak.ecsState = leak.dnsIp ? 'none' : 'unknown';
  }
  return d;
}
