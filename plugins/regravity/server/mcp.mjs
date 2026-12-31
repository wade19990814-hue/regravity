#!/usr/bin/env node
// Regravity — zero-dependency cross-platform MCP Server + MCP App.
// Pins and notes share desktop storage when available. Incremental usage
// caches stay inside --data-dir (PLUGIN_DATA).

import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { detectProxyEnv, getNetworkEnvSummary, runNetworkCheck, runSingleProbe, runSpeedStage, sanitizeReportForModel } from './netcheck.mjs';
import {
  formatSourceLabel,
  getExternalSessionDetail,
  isExternalSessionId,
  listExternalSessions,
} from './external-sessions.mjs';
import { movePathsToTrash } from './trash.mjs';

let DatabaseSync = null;
try {
  ({ DatabaseSync } = await import('node:sqlite'));
} catch {
  // Degrades gracefully on Node builds without node:sqlite (transcripts still work).
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_URI = 'ui://regravity/app.html';
const APP_HTML_PATH = path.join(__dirname, 'app.html');
function readPluginVersion() {
  try {
    const pj = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'plugin.json'), 'utf8'));
    const v = String(pj?.version || '').trim();
    if (v) return v;
  } catch {}
  return '1.0.0';
}

const SERVER_INFO = { name: 'regravity', version: readPluginVersion() };
const PROTOCOL_VERSION = '2025-03-26';

// Parse CLI flags (--data-dir, --antigravity-dir, --hooks-path, --export-dir, --codex-dir, --claude-dir).
function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--data-dir=')) out.dataDir = a.slice('--data-dir='.length);
    else if (a === '--data-dir' && argv[i + 1]) out.dataDir = argv[++i];
    else if (a.startsWith('--antigravity-dir=')) out.agDir = a.slice('--antigravity-dir='.length);
    else if (a === '--antigravity-dir' && argv[i + 1]) out.agDir = argv[++i];
    else if (a.startsWith('--hooks-path=')) out.hooksPath = a.slice('--hooks-path='.length);
    else if (a === '--hooks-path' && argv[i + 1]) out.hooksPath = argv[++i];
    else if (a.startsWith('--export-dir=')) out.exportDir = a.slice('--export-dir='.length);
    else if (a === '--export-dir' && argv[i + 1]) out.exportDir = argv[++i];
    else if (a.startsWith('--codex-dir=')) out.codexDir = a.slice('--codex-dir='.length);
    else if (a === '--codex-dir' && argv[i + 1]) out.codexDir = argv[++i];
    else if (a.startsWith('--claude-dir=')) out.claudeDir = a.slice('--claude-dir='.length);
    else if (a === '--claude-dir' && argv[i + 1]) out.claudeDir = argv[++i];
    else if (a.startsWith('--cursor-db=')) out.cursorDb = a.slice('--cursor-db='.length);
    else if (a === '--cursor-db' && argv[i + 1]) out.cursorDb = argv[++i];
    else if (a.startsWith('--opencode-db=')) out.opencodeDb = a.slice('--opencode-db='.length);
    else if (a === '--opencode-db' && argv[i + 1]) out.opencodeDb = argv[++i];
  }
  return out;
}

const cliArgs = parseArgs(process.argv.slice(2));
const AG_DIR = path.resolve(
  cliArgs.agDir || process.env.ANTIGRAVITY_DATA_DIR || path.join(os.homedir(), '.gemini', 'antigravity'),
);
const PLUGIN_DATA_DIR = path.resolve(
  cliArgs.dataDir || process.env.PLUGIN_DATA || path.join(__dirname, '..', '.data'),
);
const HOOKS_JSON_PATH = cliArgs.hooksPath
  ? path.resolve(cliArgs.hooksPath)
  : path.resolve(process.env.PLUGIN_ROOT || path.join(__dirname, '..'), 'hooks.json');

function preferredBookmarksPath() {
  if (typeof process.env.REGRAVITY_BOOKMARKS_PATH === 'string' && process.env.REGRAVITY_BOOKMARKS_PATH.trim()) {
    return path.resolve(process.env.REGRAVITY_BOOKMARKS_PATH.trim());
  }
  // When running outside isolated test harnesses (--antigravity-dir), share Regravity desktop's
  // session-bookmarks.json (and sibling notes.json) if the desktop Regravity data folder exists
  // so in-chat pins, desktop Sessions/Notes, and MCP tools stay in real-time sync.
  // Note: Antigravity always passes --data-dir=${PLUGIN_DATA} in production via mcp_config.json.
  if (!cliArgs.agDir) {
    let desktopDir = '';
    if (process.platform === 'win32' && process.env.LOCALAPPDATA) {
      desktopDir = path.join(process.env.LOCALAPPDATA, 'Regravity');
    } else if (process.platform === 'darwin') {
      desktopDir = path.join(os.homedir(), 'Library', 'Caches', 'Regravity');
    } else {
      desktopDir = path.join(process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache'), 'Regravity');
    }
    try {
      if (desktopDir && fs.existsSync(desktopDir) && fs.lstatSync(desktopDir).isDirectory()) {
        return path.join(desktopDir, 'session-bookmarks.json');
      }
    } catch {}
  }
  return path.join(PLUGIN_DATA_DIR, 'bookmarks.json');
}

const standalonePins = path.join(PLUGIN_DATA_DIR, 'bookmarks.json');
let bookmarksPath = standalonePins;
let migration;

function readStore(file, key) {
  const stat = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!stat) return null;
  if (!stat.isFile()) throw new Error(`Expected a regular ${key} file`);
  const raw = fs.readFileSync(file, 'utf8');
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error(`Invalid ${key} JSON. Migration stopped.`);
  }
  if (!Array.isArray(data?.[key]) || data[key].some(item => typeof item?.id !== 'string' || !item.id)) {
    throw new Error(`Invalid ${key} data`);
  }
  return data;
}

async function migrateStore(source, target, key) {
  if (!path.relative(source, target) || !fs.existsSync(source)) return;
  await withFileLock(source, () => withFileLock(target, () => {
    const old = readStore(source, key);
    if (!old) return; // Another MCP server already finished.
    const current = readStore(target, key) || { version: 1, [key]: [] };
    const ids = new Set(current[key].map(item => item.id));
    for (const item of old[key]) {
      // Desktop edits and consumed once-pins win, including on interrupted retries.
      if (ids.has(item.id)) continue;
      ids.add(item.id);
      current[key].push(item);
    }
    writeJsonAtomic(target, current);
    // Keep the original recoverable, outside the hook's active file names.
    fs.renameSync(source, source + '.migrated-' + crypto.randomUUID());
  }));
}

// Recheck at request boundaries so installing the desktop app while MCP is
// running cannot change the file between taking a lock and saving a record.
function prepareSharedStores() {
  if (migration) return migration;
  const target = preferredBookmarksPath();
  if (bookmarksPath === target) return;
  if (target === standalonePins || process.env.REGRAVITY_BOOKMARKS_PATH?.trim()) {
    bookmarksPath = target;
    return;
  }
  const standaloneNotes = path.join(PLUGIN_DATA_DIR, 'notes.json');
  if (!fs.existsSync(standalonePins) && !fs.existsSync(standaloneNotes)) {
    bookmarksPath = target;
    return;
  }
  migration = (async () => {
    await migrateStore(standalonePins, target, 'bookmarks');
    await migrateStore(standaloneNotes, path.join(path.dirname(target), 'notes.json'), 'notes');
    bookmarksPath = target;
  })().finally(() => { migration = null; });
  return migration;
}

const USAGE_CACHE_PATH = path.join(PLUGIN_DATA_DIR, 'usage-cache-v1.json');
const SETTINGS_PATH = path.join(PLUGIN_DATA_DIR, 'settings.json');

function defaultCursorDbPath() {
  if (process.platform === 'win32') {
    return process.env.APPDATA ? path.join(process.env.APPDATA, 'Cursor', 'User', 'globalStorage', 'state.vscdb') : '';
  }
  if (process.platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', 'Cursor', 'User', 'globalStorage', 'state.vscdb');
  }
  return path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'Cursor', 'User', 'globalStorage', 'state.vscdb');
}

function defaultOpenCodeDbPath() {
  return path.join(process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share'), 'opencode', 'opencode.db');
}

function rawExternalSessionPaths() {
  const isolated = Boolean(cliArgs.agDir);
  const codexRaw = cliArgs.codexDir || process.env.REGRAVITY_CODEX_DIR || (isolated ? '' : path.join(os.homedir(), '.codex', 'sessions'));
  const claudeRaw = cliArgs.claudeDir || process.env.REGRAVITY_CLAUDE_DIR || (isolated ? '' : path.join(os.homedir(), '.claude', 'projects'));
  const cursorRaw = cliArgs.cursorDb || process.env.REGRAVITY_CURSOR_DB || (isolated ? '' : defaultCursorDbPath());
  const opencodeRaw = cliArgs.opencodeDb || process.env.REGRAVITY_OPENCODE_DB || (isolated ? '' : defaultOpenCodeDbPath());
  return {
    codexDir: codexRaw ? path.resolve(codexRaw) : '',
    claudeDir: claudeRaw ? path.resolve(claudeRaw) : '',
    cursorDb: cursorRaw ? path.resolve(cursorRaw) : '',
    opencodeDb: opencodeRaw ? path.resolve(opencodeRaw) : '',
  };
}

function resolveExternalSessionConfig() {
  const settings = loadSettings();
  if (!settings.externalSessionsEnabled) {
    return { codexDir: '', claudeDir: '', cursorDb: '', opencodeDb: '' };
  }
  const raw = rawExternalSessionPaths();
  const srcs = settings.externalSources || DEFAULT_EXTERNAL_SOURCES;
  return {
    codexDir: srcs.codex ? raw.codexDir : '',
    claudeDir: srcs.claudeCode ? raw.claudeDir : '',
    cursorDb: srcs.cursor ? raw.cursorDb : '',
    opencodeDb: srcs.opencode ? raw.opencodeDb : '',
  };
}

function detectInstalledExternalTools() {
  const raw = rawExternalSessionPaths();
  const codexRoot = raw.codexDir ? path.dirname(raw.codexDir) : '';
  return {
    codex: Boolean((raw.codexDir && fs.existsSync(raw.codexDir)) || (codexRoot && fs.existsSync(path.join(codexRoot, 'state_5.sqlite')))),
    claudeCode: Boolean(raw.claudeDir && fs.existsSync(raw.claudeDir)),
    cursor: Boolean(raw.cursorDb && fs.existsSync(raw.cursorDb)),
    opencode: Boolean(raw.opencodeDb && fs.existsSync(raw.opencodeDb)),
  };
}

const SESSION_ID_RE = /^[A-Za-z0-9_-]{8,128}$/;
const CONV_ID_RE = /^[A-Za-z0-9_-]{1,128}$/;

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

const SLEEP_BUF = new Int32Array(new SharedArrayBuffer(4));

function sleepSync(ms) {
  if (ms > 0) Atomics.wait(SLEEP_BUF, 0, 0, ms);
}

function writeJsonAtomic(filePath, obj) {
  ensureDir(path.dirname(filePath));
  const tmp = `${filePath}.tmp.${process.pid}.${crypto.randomBytes(4).toString('hex')}`;
  try {
    fs.writeFileSync(tmp, JSON.stringify(obj, null, 2) + '\n', { mode: 0o600 });
    let lastErr;
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        fs.renameSync(tmp, filePath);
        return;
      } catch (err) {
        lastErr = err;
        if (err?.code !== 'EPERM' && err?.code !== 'EBUSY' && err?.code !== 'EACCES') throw err;
        sleepSync((attempt + 1) * 15);
      }
    }
    throw lastErr;
  } catch (err) {
    try { fs.unlinkSync(tmp); } catch {}
    throw err;
  }
}

// ---------------------------------------------------------------------------
// Secret redaction & prompt retention (mirrors Regravity core)
// ---------------------------------------------------------------------------

const SECRET_RES = [
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/gi,
  /\b(?:ya29\.[A-Za-z0-9_-]{16,}|AIza[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{16,}|xox[baprs]-[A-Za-z0-9-]{12,}|AKIA[0-9A-Z]{16})\b/g,
  /\b((?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|bot[_-]?token|password|passwd|secret)["']?\s*[:=]\s*)(?:"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|[^\s"',;}{]+)/gi,
  /([?&](?:api[_-]?key|access[_-]?token|token|client[_-]?secret|key|secret)=)[^&\s"'#]+/gi,
];

function redactSecrets(text) {
  if (!text) return '';
  let out = String(text);
  out = out.replace(SECRET_RES[0], '[REDACTED_KEY]');
  out = out.replace(SECRET_RES[1], 'Bearer [REDACTED]');
  out = out.replace(SECRET_RES[2], '[REDACTED]');
  out = out.replace(SECRET_RES[3], '$1[REDACTED]');
  out = out.replace(SECRET_RES[4], '$1[REDACTED]');
  return out;
}

function truncateText(text, limit) {
  const s = String(text || '');
  if (s.length <= limit) return s;
  return s.slice(0, Math.max(0, limit - 1)).trimEnd() + '…';
}

const TRIVIAL_ACKS = new Set([
  'ok', 'okay', 'yes', 'yep', 'yeah', 'yup', 'sure', 'fine', 'go', 'go ahead',
  'continue', 'proceed', 'done', 'thanks', 'thank you', 'thx', 'lgtm',
  'sounds good', 'looks good', 'good', 'great', 'nice', 'next', 'retry', 'try again',
  '好', '好的', '好吧', '行', '可以', '嗯', '嗯嗯', '继续', '继续吧', '按这个来',
  '可以的', '没问题', '确认', '是的', '对', '对的', '谢谢', '感谢', '收到', '明白',
  '知道了', '下一步', '开始吧', '动手吧', '做吧',
]);

function isTrivialAck(text) {
  const norm = String(text || '').trim().toLowerCase().replace(/[.,!?;:。！？…~]+$/g, '').trim();
  return norm.length > 0 && TRIVIAL_ACKS.has(norm);
}

function selectPromptLines(prompts) {
  const n = prompts.length;
  if (!n) return [];
  const trimmed = prompts.map(p => truncateRunes(p, 240));
  // Budget for numbering and separators so short corrections fit alongside recent turns.
  const costs = trimmed.map(text => Array.from(text).length + 16);
  const totalChars = costs.reduce((sum, cost) => sum + cost, 0);
  let keptIndices;
  if (totalChars <= 2400) {
    keptIndices = Array.from({ length: n }, (_, i) => i);
  } else {
    const kept = new Set([0, n - 1]);
    let used = costs[0] + costs[n - 1];
    for (let i = n - 2; i >= 1; i--) {
      if (isTrivialAck(prompts[i]) || used + costs[i] > 2400) continue;
      kept.add(i);
      used += costs[i];
    }
    for (let i = n - 2; i >= 1; i--) {
      if (kept.has(i) || used + costs[i] > 2400) continue;
      kept.add(i);
      used += costs[i];
    }
    keptIndices = Array.from(kept).sort((a, b) => a - b);
  }
  const lines = [];
  if (n > 1) {
    const notice = '> Chronological order — later explicit instructions supersede earlier ones.';
    lines.push(keptIndices.length < n ? notice + ' Verify any missing instructions before acting.' : notice);
  }
  let prev = -1;
  for (const idx of keptIndices) {
    if (prev >= 0 && idx > prev + 1) {
      lines.push(idx === prev + 2 ? `- (… #${prev + 2} omitted …)` : `- (… #${prev + 2}–#${idx} omitted …)`);
    }
    const label = idx === 0 && n > 1 ? '#1, Initial' : `#${idx + 1}`;
    lines.push(`- (${label}) ${trimmed[idx]}`);
    prev = idx;
  }
  return lines;
}

// ---------------------------------------------------------------------------
// Protobuf decoding (mirrors internal/usage/protobuf.go)
// ---------------------------------------------------------------------------

const BUILTIN_MODEL_ENUMS = {
  246: 'Gemini 2.5 Pro', 327: 'Gemini 2.5 Pro', 331: 'Gemini 2.5 Pro',
  281: 'Claude Sonnet 4', 282: 'Claude Sonnet 4',
  290: 'Claude Opus 4', 291: 'Claude Opus 4',
  312: 'Gemini 2.5 Flash', 313: 'Gemini 2.5 Flash', 329: 'Gemini 2.5 Flash', 332: 'Gemini 2.5 Flash',
  330: 'Gemini 2.5 Flash Lite',
  333: 'Claude Sonnet 4.5', 334: 'Claude Sonnet 4.5',
  340: 'Claude Haiku 4.5', 341: 'Claude Haiku 4.5',
  342: 'GPT-OSS 120B',
  1007: 'Gemini 3 Pro', 1008: 'Gemini 3 Pro',
  1012: 'Claude Opus 4.5',
  1018: 'Gemini 3 Flash',
  1026: 'Claude Opus 4.6',
  1035: 'Claude Sonnet 4.6',
  1036: 'Gemini 3.1 Pro', 1037: 'Gemini 3.1 Pro',
  1318: 'Gemini 3.8 Flash', 1319: 'Gemini 3.8 Flash', 1320: 'Gemini 3.8 Flash', 1322: 'Gemini 3.8 Flash',
  1400: 'Claude Opus 5.5', 1401: 'Claude Opus 5.5', 1402: 'Claude Opus 5.5',
  1403: 'Claude Sonnet 5.5', 1404: 'Claude Sonnet 5.5', 1405: 'Claude Sonnet 5.5',
  1417: 'Gemini 4 Argon', 1418: 'Gemini 4 Argon', 1419: 'Gemini 4 Argon',
  1427: 'Gemini 4 Carbon', 1670: 'Gemini 4 Carbon',
  1437: 'Gemini 4 Neon', 1438: 'Gemini 4 Neon',
  1525: 'Gemini 4 Hydrogen', 1526: 'Gemini 4 Hydrogen', 1527: 'Gemini 4 Hydrogen', 1528: 'Gemini 4 Hydrogen',
  1530: 'Gemini 4 Hydrogen', 1531: 'Gemini 4 Hydrogen', 1578: 'Gemini 4 Hydrogen',
  1532: 'Gemini 4 Neon', 1533: 'Gemini 4 Neon', 1534: 'Gemini 4 Neon', 1535: 'Gemini 4 Neon',
  1556: 'Gemini 4 Helium', 1557: 'Gemini 4 Helium', 1558: 'Gemini 4 Helium', 1559: 'Gemini 4 Helium',
  1667: 'Gemini Pro Orchestrator',
  1668: 'Gemini Argon Orchestrator', 1681: 'Gemini Argon Orchestrator',
  1669: 'Gemini Flash Worker',
};

function readVarint(buf, offset) {
  let val = 0n;
  let shift = 0n;
  let i = offset;
  while (i < buf.length && shift < 70n) {
    const b = buf[i++];
    val |= BigInt(b & 0x7f) << shift;
    if ((b & 0x80) === 0) return { val, next: i };
    shift += 7n;
  }
  return null;
}

function safeTokenNum(big) {
  if (big <= 0n || big > 9007199254740991n) return 0;
  return Number(big);
}

function visitProtoFields(buf, fn) {
  if (!buf || !buf.length) return;
  let offset = 0;
  while (offset < buf.length) {
    const tagRes = readVarint(buf, offset);
    if (!tagRes) break;
    offset = tagRes.next;
    const fieldNum = Number(tagRes.val >> 3n);
    const wireType = Number(tagRes.val & 7n);
    if (fieldNum <= 0) break;
    if (wireType === 0) {
      const vRes = readVarint(buf, offset);
      if (!vRes) break;
      offset = vRes.next;
      fn(fieldNum, 0, vRes.val, null);
    } else if (wireType === 1) {
      if (offset + 8 > buf.length) break;
      fn(fieldNum, 1, 0n, buf.subarray(offset, offset + 8));
      offset += 8;
    } else if (wireType === 2) {
      const lenRes = readVarint(buf, offset);
      if (!lenRes) break;
      const len = Number(lenRes.val);
      offset = lenRes.next;
      if (len < 0 || offset + len > buf.length) break;
      fn(fieldNum, 2, 0n, buf.subarray(offset, offset + len));
      offset += len;
    } else if (wireType === 5) {
      if (offset + 4 > buf.length) break;
      fn(fieldNum, 5, 0n, buf.subarray(offset, offset + 4));
      offset += 4;
    } else {
      break;
    }
  }
}

function parsePackedVarints(buf) {
  const out = [];
  let offset = 0;
  while (offset < buf.length) {
    const r = readVarint(buf, offset);
    if (!r) break;
    offset = r.next;
    const n = safeTokenNum(r.val);
    if (n >= 0) out.push(n);
  }
  return out;
}

function parseProtoTimestampMs(buf) {
  let secs = 0;
  let nanos = 0;
  let hasSecs = false;
  visitProtoFields(buf, (f, w, v) => {
    if (w !== 0) return;
    if (f === 1) { secs = safeTokenNum(v); hasSecs = true; }
    else if (f === 2) nanos = safeTokenNum(v);
  });
  if (!hasSecs || secs <= 0) return 0;
  return secs * 1000 + Math.floor(nanos / 1_000_000);
}

function hashMessageID(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  return crypto.createHash('sha256').update(trimmed, 'utf8').digest('hex').slice(0, 24);
}

function parseUsageProto(buf) {
  if (!buf || !buf.length) return null;
  let modelEnum = 0, messageIdHash = '', input = 0, rawCombined = 0, hasRawCombined = false;
  let cacheWrite = 0, cacheRead = 0, thinking = 0, responseOut = 0, hasResponseOut = false, saw = false;
  visitProtoFields(buf, (f, w, v, b) => {
    if (f === 7 && w === 2) {
      saw = true;
      const h = hashMessageID(Buffer.from(b).toString('utf8'));
      if (h) messageIdHash = h;
      return;
    }
    if (w !== 0) return;
    const n = safeTokenNum(v);
    if (f === 1) { saw = true; modelEnum = n; }
    else if (f === 2) { saw = true; input = n; }
    else if (f === 3) { saw = true; rawCombined = n; hasRawCombined = true; }
    else if (f === 4) { saw = true; cacheWrite = n; }
    else if (f === 5) { saw = true; cacheRead = n; }
    else if (f === 6) { saw = true; }
    else if (f === 9) { saw = true; thinking = n; }
    else if (f === 10) { saw = true; responseOut = n; hasResponseOut = true; }
  });
  if (!saw) return null;
  let output = 0;
  if (hasResponseOut) output = responseOut;
  else if (hasRawCombined && rawCombined > thinking) output = rawCombined - thinking;
  const total = input + output + thinking + cacheRead + cacheWrite;
  return { modelEnum, messageIdHash, input, thinking, output, cacheRead, cacheWrite, total, hasUsageData: total > 0 };
}

function parseStepMetadataProto(buf) {
  const out = { timestampMs: 0, usage: null, fallbackModelEnum: 0 };
  visitProtoFields(buf, (f, w, v, b) => {
    if (f === 1 && w === 2) { const ts = parseProtoTimestampMs(b); if (ts > 0) out.timestampMs = ts; }
    else if (f === 9 && w === 2) { const u = parseUsageProto(b); if (u) out.usage = u; }
    else if (f === 11 && w === 0) out.fallbackModelEnum = safeTokenNum(v);
  });
  return out;
}

function parseGenMetadataProto(buf) {
  let full = '';
  const out = { stepIndices: [], modelEnumNumeric: 0, modelEnumPlaceholder: '', responseModel: '', usage: null };
  visitProtoFields(buf, (f, w, v, b) => {
    if (f === 2 && w === 2) out.stepIndices.push(...parsePackedVarints(b));
    else if (f === 2 && w === 0) out.stepIndices.push(safeTokenNum(v));
    else if (f === 1 && w === 2) {
      visitProtoFields(b, (inf, inw, iv, ib) => {
        if (inf === 3 && inw === 0) out.modelEnumNumeric = safeTokenNum(iv);
        else if (inf === 4 && inw === 2) { const u = parseUsageProto(ib); if (u) out.usage = u; }
        else if (inf === 19 && inw === 2) { const s = Buffer.from(ib).toString('utf8').trim(); if (s) out.responseModel = s; }
        else if (inf === 22 && inw === 2) full = formatResponseModel(Buffer.from(ib).toString('utf8'));
        else if (inf === 20 && inw === 2) {
          let key = '', val = '';
          visitProtoFields(ib, (kf, kw, _, kb) => {
            if (kw !== 2) return;
            if (kf === 1) key = Buffer.from(kb).toString('utf8');
            else if (kf === 2) val = Buffer.from(kb).toString('utf8').trim();
          });
          if (key === 'model_enum' && val) out.modelEnumPlaceholder = val;
        }
      });
    }
  });
  if (full) out.responseModel = full;
  return out;
}

function lookupModelEnum(raw) {
  if (!raw) return '';
  if (raw === 'MODEL_OPENAI_GPT_OSS_120B_MEDIUM') return BUILTIN_MODEL_ENUMS[342];
  if (raw.startsWith('MODEL_PLACEHOLDER_M')) {
    const n = Number.parseInt(raw.slice('MODEL_PLACEHOLDER_M'.length), 10);
    if (Number.isFinite(n) && BUILTIN_MODEL_ENUMS[1000 + n]) return BUILTIN_MODEL_ENUMS[1000 + n];
  }
  const n = Number.parseInt(raw, 10);
  if (Number.isFinite(n) && String(n) === raw && BUILTIN_MODEL_ENUMS[n]) return BUILTIN_MODEL_ENUMS[n];
  return '';
}

function formatResponseModel(raw) {
  const s = String(raw || '').trim();
  if (!s || s.startsWith('MODEL_PLACEHOLDER_')) return '';
  return s;
}

function resolveModelName(responseModel, placeholder, numericEnum) {
  const fromPlaceholder = lookupModelEnum(placeholder);
  if (fromPlaceholder) return fromPlaceholder;
  if (numericEnum > 0 && BUILTIN_MODEL_ENUMS[numericEnum]) return BUILTIN_MODEL_ENUMS[numericEnum];
  if (responseModel) {
    const fromResp = lookupModelEnum(responseModel);
    if (fromResp) return fromResp;
    const formatted = formatResponseModel(responseModel);
    if (formatted) return formatted;
  }
  if (placeholder) return placeholder;
  if (numericEnum > 0) return `Model #${numericEnum}`;
  return 'Unknown';
}

// ---------------------------------------------------------------------------
// Read-only SQLite helpers & conversation metadata
// ---------------------------------------------------------------------------

function openReadOnlySqlite(dbPath) {
  if (!DatabaseSync || !fs.existsSync(dbPath)) return null;
  try {
    return new DatabaseSync(dbPath, { readOnly: true });
  } catch {
    return null;
  }
}

function extractWorkspaceName(rawUris) {
  if (!rawUris) return '';
  let list = [];
  if (Array.isArray(rawUris)) list = rawUris;
  else if (typeof rawUris === 'string') {
    try { const parsed = JSON.parse(rawUris); if (Array.isArray(parsed)) list = parsed; } catch { list = [rawUris]; }
  }
  for (const item of list) {
    if (typeof item !== 'string' || !item.trim()) continue;
    let p = item.trim();
    if (p.startsWith('file://')) {
      try { p = decodeURIComponent(new URL(p).pathname); } catch { p = p.replace(/^file:\/+/i, ''); }
    }
    p = p.replace(/\\/g, '/').replace(/\/+$/, '');
    const base = p.split('/').pop();
    if (base) return base;
  }
  return '';
}

function readConversationSummaries() {
  const map = new Map();
  const dbPath = path.join(AG_DIR, 'conversation_summaries.db');
  const db = openReadOnlySqlite(dbPath);
  if (!db) return map;
  try {
    const cols = db.prepare('PRAGMA table_info(conversation_summaries)').all().map(c => c.name);
    const hasParent = cols.includes('parent_conversation_id');
    const hasDepth = cols.includes('nesting_depth');
    const hasAgent = cols.includes('agent_name');
    const sql = `SELECT conversation_id, title, last_modified_time, workspace_uris${hasParent ? ', parent_conversation_id' : ''}${hasDepth ? ', nesting_depth' : ''}${hasAgent ? ', agent_name' : ''} FROM conversation_summaries`;
    for (const row of db.prepare(sql).all()) {
      const id = String(row.conversation_id || '').trim();
      if (!id) continue;
      const ts = row.last_modified_time ? Date.parse(row.last_modified_time) : 0;
      const isSubagent = Boolean((hasParent && row.parent_conversation_id) || (hasDepth && Number(row.nesting_depth) > 0));
      map.set(id, {
        title: String(row.title || '').trim(),
        workspace: extractWorkspaceName(row.workspace_uris),
        lastActiveMs: Number.isFinite(ts) ? ts : 0,
        isSubagent,
        agentName: hasAgent ? String(row.agent_name || '').trim() : '',
      });
    }
  } catch {
    // Ignore schema differences or locked db.
  } finally {
    try { db.close(); } catch {}
  }
  return map;
}

// ---------------------------------------------------------------------------
// Sessions reader, bookmarks, Markdown & Handoff
// ---------------------------------------------------------------------------

function transcriptPathFor(id, preferFull = false) {
  const logsDir = path.join(AG_DIR, 'brain', id, '.system_generated', 'logs');
  const full = path.join(logsDir, 'transcript_full.jsonl');
  const compact = path.join(logsDir, 'transcript.jsonl');
  if (preferFull) {
    if (fs.existsSync(full)) return full;
    if (fs.existsSync(compact)) return compact;
  } else {
    if (fs.existsSync(compact)) return compact;
    if (fs.existsSync(full)) return full;
  }
  return '';
}

function isIdentChar(ch) {
  return Boolean(ch) && /[A-Za-z0-9_]/.test(ch);
}

// Parses top-level protobuf text `archived: true|1|false|0`, ignoring quoted strings,
// comments, and nested message blocks (mirrors internal/sessions/service.go).
function parseAnnotationArchived(raw) {
  let archived = false;
  let depth = 0;
  for (let i = 0; i < raw.length;) {
    const c = raw[i];
    if (c === '"' || c === "'") {
      const quote = c;
      i++;
      while (i < raw.length) {
        if (raw[i] === '\\' && i + 1 < raw.length) { i += 2; continue; }
        if (raw[i] === quote) { i++; break; }
        i++;
      }
    } else if (c === '#') {
      while (i < raw.length && raw[i] !== '\n') i++;
    } else if (c === '{' || c === '<') {
      depth++;
      i++;
    } else if (c === '}' || c === '>') {
      if (depth > 0) depth--;
      i++;
    } else if (depth === 0 && isIdentChar(c)) {
      const start = i;
      while (i < raw.length && isIdentChar(raw[i])) i++;
      if (raw.slice(start, i) !== 'archived') continue;
      let j = i;
      while (j < raw.length && (raw[j] === ' ' || raw[j] === '\t' || raw[j] === '\r' || raw[j] === '\n')) j++;
      if (j >= raw.length || raw[j] !== ':') continue;
      j++;
      while (j < raw.length && (raw[j] === ' ' || raw[j] === '\t' || raw[j] === '\r' || raw[j] === '\n')) j++;
      const valStart = j;
      while (j < raw.length && isIdentChar(raw[j])) j++;
      const val = raw.slice(valStart, j);
      if (val === 'true' || val === '1') archived = true;
      else if (val === 'false' || val === '0') archived = false;
      i = j;
    } else {
      i++;
    }
  }
  return archived;
}

const annotationCache = new Map();

function listAnnotationIds() {
  const set = new Set();
  const dir = path.join(AG_DIR, 'annotations');
  try {
    if (!fs.existsSync(dir)) return set;
    for (const name of fs.readdirSync(dir)) {
      if (name.endsWith('.pbtxt')) set.add(name.slice(0, -6));
    }
  } catch {}
  return set;
}

function isSessionArchived(id) {
  const p = path.join(AG_DIR, 'annotations', `${id}.pbtxt`);
  try {
    const st = fs.statSync(p);
    const cached = annotationCache.get(p);
    if (cached && cached.size === st.size && cached.mtimeMs === st.mtimeMs) return cached.archived;
    const archived = parseAnnotationArchived(fs.readFileSync(p, 'utf8'));
    annotationCache.set(p, { size: st.size, mtimeMs: st.mtimeMs, archived });
    if (annotationCache.size > 600) annotationCache.delete(annotationCache.keys().next().value);
    return archived;
  } catch {
    return false;
  }
}

function cleanUserContent(raw) {
  if (!raw) return '';
  let body = String(raw);
  const m = /<USER_REQUEST>\s*([\s\S]*?)\s*<\/USER_REQUEST>/i.exec(body);
  if (m) body = m[1];
  else body = body.replace(/<CONTEXT_SUMMARY>[\s\S]*?<\/CONTEXT_SUMMARY>/gi, '');
  body = body.replace(/<ADDITIONAL_METADATA>[\s\S]*?<\/ADDITIONAL_METADATA>/gi, '');
  body = body.replace(/<USER_SETTINGS_CHANGE>[\s\S]*?<\/USER_SETTINGS_CHANGE>/gi, '');
  body = body.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n');
  return body.trim();
}

const transcriptCache = new Map();

function parseTranscript(filePath) {
  const st = fs.statSync(filePath);
  const cached = transcriptCache.get(filePath);
  if (cached && cached.size === st.size && cached.mtimeMs === st.mtimeMs) return cached.data;

  const raw = fs.readFileSync(filePath, 'utf8');
  const byStep = new Map();
  const order = [];
  for (const line of raw.split(/\r?\n/)) {
    if (!line || (!line.includes('"USER_INPUT"') && !line.includes('"PLANNER_RESPONSE"'))) continue;
    let e;
    try { e = JSON.parse(line); } catch { continue; }
    if (!e || (e.type !== 'USER_INPUT' && e.type !== 'PLANNER_RESPONSE')) continue;
    const idx = Number.isInteger(e.step_index) ? e.step_index : order.length;
    if (!byStep.has(idx)) order.push(idx);
    byStep.set(idx, e);
  }

  const messages = [];
  let firstUserText = '';
  let lastActivityMs = 0;
  const searchParts = [];

  for (const idx of order) {
    const e = byStep.get(idx);
    const ts = e.created_at ? Date.parse(e.created_at) : 0;
    const tsMs = Number.isFinite(ts) ? ts : 0;
    if (tsMs > lastActivityMs) lastActivityMs = tsMs;
    if (e.type === 'USER_INPUT') {
      const content = cleanUserContent(e.content);
      if (!content) continue;
      if (!firstUserText) firstUserText = content;
      messages.push({ stepIndex: idx, role: 'user', timestampMs: tsMs, content });
      searchParts.push(content);
    } else if (e.type === 'PLANNER_RESPONSE') {
      const content = String(e.content || '').replace(/\r\n/g, '\n').trim();
      const thinking = String(e.thinking || '').replace(/\r\n/g, '\n').trim();
      const toolNames = Array.isArray(e.tool_calls)
        ? [...new Set(e.tool_calls.map(c => String(c?.name || '').trim()).filter(Boolean))]
        : [];
      if (!content && !thinking && !toolNames.length) continue;
      messages.push({
        stepIndex: idx,
        role: 'assistant',
        timestampMs: tsMs,
        model: String(e.model || '').trim(),
        content,
        thinking,
        toolNames,
      });
      if (content) searchParts.push(content);
    }
  }

  const data = {
    messages,
    firstUserText,
    lastActivityMs,
    searchText: searchParts.join('\n').toLowerCase(),
  };
  transcriptCache.set(filePath, { size: st.size, mtimeMs: st.mtimeMs, data });
  if (transcriptCache.size > 200) transcriptCache.delete(transcriptCache.keys().next().value);
  return data;
}

const DEFAULT_EXTERNAL_SOURCES = {
  codex: true,
  claudeCode: true,
  cursor: true,
  opencode: true,
};

const DEFAULT_SETTINGS = {
  memoryAidEnabled: true,
  guardDangerousCommands: false,
  guardSensitiveFiles: false,
  externalSessionsEnabled: false,
  externalSources: { ...DEFAULT_EXTERNAL_SOURCES },
  customServices: [],
};

function normalizeCustomServices(raw, { strict = false } = {}) {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) {
    if (strict) throw new Error('customServices must be an array of { name, url } objects');
    return [];
  }
  const seen = new Set();
  const out = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') {
      if (strict) throw new Error('Each custom service must be an object with a url field');
      continue;
    }
    const rawUrl = String(item.url || '').trim();
    if (!rawUrl) {
      if (strict) throw new Error('Custom service URL is required');
      continue;
    }
    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      if (strict) throw new Error(`Invalid custom service URL: ${rawUrl}`);
      continue;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      if (strict) throw new Error(`Unsupported custom service URL scheme "${parsed.protocol}" (use http:// or https://)`);
      continue;
    }
    const normalizedUrl = parsed.href;
    const dedupKey = normalizedUrl.replace(/\/+$/, '').toLowerCase();
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);
    const name = truncateRunes(String(item.name || '').trim() || parsed.hostname, 64);
    out.push({ name, url: normalizedUrl });
    if (out.length >= 20) break;
  }
  return out;
}

function normalizeExternalSources(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    codex: typeof src.codex === 'boolean' ? src.codex : DEFAULT_EXTERNAL_SOURCES.codex,
    claudeCode: typeof src.claudeCode === 'boolean' ? src.claudeCode : DEFAULT_EXTERNAL_SOURCES.claudeCode,
    cursor: typeof src.cursor === 'boolean' ? src.cursor : DEFAULT_EXTERNAL_SOURCES.cursor,
    opencode: typeof src.opencode === 'boolean' ? src.opencode : DEFAULT_EXTERNAL_SOURCES.opencode,
  };
}

function loadSettings() {
  try {
    const parsed = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8'));
    return {
      memoryAidEnabled: parsed?.memoryAidEnabled !== false,
      guardDangerousCommands: Boolean(parsed?.guardDangerousCommands),
      guardSensitiveFiles: Boolean(parsed?.guardSensitiveFiles),
      externalSessionsEnabled: Boolean(parsed?.externalSessionsEnabled),
      externalSources: normalizeExternalSources(parsed?.externalSources),
      customServices: normalizeCustomServices(parsed?.customServices, { strict: false }),
    };
  } catch {
    return { ...DEFAULT_SETTINGS, externalSources: { ...DEFAULT_EXTERNAL_SOURCES }, customServices: [] };
  }
}

function isGlobalHookEntryEnabled(parsed, key, eventKey) {
  const entry = parsed?.[key];
  if (!entry || entry.enabled === false) return false;
  return Array.isArray(entry[eventKey]) && entry[eventKey].length > 0;
}

function isGlobalMemoryAidHookActive() {
  try {
    const hooksPath = path.join(os.homedir(), '.gemini', 'config', 'hooks.json');
    const parsed = JSON.parse(fs.readFileSync(hooksPath, 'utf8'));
    return isGlobalHookEntryEnabled(parsed, 'regravity-compact-rehydrate', 'PreInvocation');
  } catch {
    return false;
  }
}

function isAnyGlobalDesktopHookActive() {
  try {
    const hooksPath = path.join(os.homedir(), '.gemini', 'config', 'hooks.json');
    const parsed = JSON.parse(fs.readFileSync(hooksPath, 'utf8'));
    return isGlobalHookEntryEnabled(parsed, 'regravity-compact-rehydrate', 'PreInvocation') ||
           isGlobalHookEntryEnabled(parsed, 'regravity-safety-guard', 'PreToolUse');
  } catch {
    return false;
  }
}

function getSettingsPayload() {
  return {
    ...loadSettings(),
    globalHookActive: isGlobalMemoryAidHookActive(),
    detectedExternalTools: detectInstalledExternalTools(),
  };
}

function syncHooksJsonEnabled(settings) {
  // Best-effort sync of per-hook "enabled" flags in plugin hooks.json so disabled hooks
  // incur 0ms subprocess spawn overhead while scripts still check settings.json as a fallback.
  if (!HOOKS_JSON_PATH || !fs.existsSync(HOOKS_JSON_PATH)) return;
  try {
    const parsed = JSON.parse(fs.readFileSync(HOOKS_JSON_PATH, 'utf8'));
    if (!parsed || typeof parsed !== 'object') return;
    let changed = false;
    const want = {
      'regravity-compact-rehydrate': Boolean(settings.memoryAidEnabled),
      'regravity-safety-guard': Boolean(settings.guardDangerousCommands || settings.guardSensitiveFiles),
    };
    if (Object.prototype.hasOwnProperty.call(parsed, 'regravity-task-notify')) {
      delete parsed['regravity-task-notify'];
      changed = true;
    }
    for (const [key, enabled] of Object.entries(want)) {
      if (parsed[key] && typeof parsed[key] === 'object' && parsed[key].enabled !== enabled) {
        parsed[key].enabled = enabled;
        changed = true;
      }
    }
    if (changed) writeJsonAtomic(HOOKS_JSON_PATH, parsed);
  } catch {
    // Read-only plugin install: ignore silently; runtime scripts still honor settings.json.
  }
}

function saveSettings(patch) {
  const cur = loadSettings();
  const nextSources = patch?.externalSources && typeof patch.externalSources === 'object'
    ? normalizeExternalSources({ ...cur.externalSources, ...patch.externalSources })
    : cur.externalSources;
  const nextCustomServices = Object.prototype.hasOwnProperty.call(patch || {}, 'customServices')
    ? normalizeCustomServices(patch.customServices, { strict: true })
    : cur.customServices;
  const next = {
    memoryAidEnabled: typeof patch?.memoryAidEnabled === 'boolean' ? patch.memoryAidEnabled : cur.memoryAidEnabled,
    guardDangerousCommands: typeof patch?.guardDangerousCommands === 'boolean' ? patch.guardDangerousCommands : cur.guardDangerousCommands,
    guardSensitiveFiles: typeof patch?.guardSensitiveFiles === 'boolean' ? patch.guardSensitiveFiles : cur.guardSensitiveFiles,
    externalSessionsEnabled: typeof patch?.externalSessionsEnabled === 'boolean' ? patch.externalSessionsEnabled : cur.externalSessionsEnabled,
    externalSources: nextSources,
    customServices: nextCustomServices,
  };
  writeJsonAtomic(SETTINGS_PATH, { version: 1, ...next });
  if (
    typeof patch?.memoryAidEnabled === 'boolean' ||
    typeof patch?.guardDangerousCommands === 'boolean' ||
    typeof patch?.guardSensitiveFiles === 'boolean'
  ) {
    syncHooksJsonEnabled(next);
  }
  return {
    ...next,
    globalHookActive: isGlobalMemoryAidHookActive(),
    detectedExternalTools: detectInstalledExternalTools(),
  };
}

function fileSizeSafe(p) {
  try { return fs.statSync(p).size; } catch { return 0; }
}

function getDiagnosticsPayload() {
  const bookmarks = loadBookmarks();
  return {
    nodeVersion: process.version,
    platform: process.platform,
    sqliteAvailable: Boolean(DatabaseSync),
    agDirExists: fs.existsSync(AG_DIR),
    pluginDataDir: PLUGIN_DATA_DIR,
    usageCacheBytes: fileSizeSafe(USAGE_CACHE_PATH),
    bookmarksBytes: fileSizeSafe(bookmarksPath),
    settingsBytes: fileSizeSafe(SETTINGS_PATH),
    bookmarkCount: bookmarks.length,
    globalHookActive: isAnyGlobalDesktopHookActive(),
    hooks: ['PreInvocation', 'PreToolUse'],
    proxyEnv: detectProxyEnv(),
  };
}

function clearUsageCache() {
  try {
    if (fs.existsSync(USAGE_CACHE_PATH)) fs.unlinkSync(USAGE_CACHE_PATH);
  } catch {}
  return getDiagnosticsPayload();
}

function loadBookmarksStrict() {
  const filePath = bookmarksPath;
  if (!fs.existsSync(filePath)) return [];
  const st = fs.lstatSync(filePath);
  if (!st.isFile() || st.isSymbolicLink()) {
    throw new Error('Refusing to read or overwrite non-regular bookmarks file');
  }
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (!parsed || !Array.isArray(parsed.bookmarks)) {
    throw new Error('Bookmarks file format is invalid');
  }
  return parsed.bookmarks;
}

function loadBookmarks() {
  try {
    return loadBookmarksStrict();
  } catch {
    return [];
  }
}

function saveBookmarksList(list) {
  writeJsonAtomic(bookmarksPath, { version: 1, bookmarks: list });
}

function resolveNotesPath() {
  return path.join(path.dirname(bookmarksPath), 'notes.json');
}

async function withFileLock(targetPath, fn, { waitMs = 3000, staleMs = 10000, pollMs = 15, busyMessage = 'File is locked by another process' } = {}) {
  ensureDir(path.dirname(targetPath));
  const lockPath = `${targetPath}.lock`;
  const token = `${process.pid}-${crypto.randomBytes(8).toString('hex')}`;
  const deadline = Date.now() + waitMs;
  for (;;) {
    let fd;
    try {
      fd = fs.openSync(lockPath, 'wx', 0o600);
    } catch (err) {
      if (err?.code !== 'EEXIST') throw err;
      let retryNow = false;
      try {
        const st = fs.statSync(lockPath);
        if (Date.now() - st.mtimeMs > staleMs) {
          const stalePath = `${lockPath}.stale.${token}`;
          try {
            fs.renameSync(lockPath, stalePath);
            retryNow = true;
            try { fs.unlinkSync(stalePath); } catch {}
          } catch (renameErr) {
            if (renameErr?.code === 'ENOENT') retryNow = true;
          }
        }
      } catch (statErr) {
        if (statErr?.code === 'ENOENT') retryNow = true;
      }
      if (retryNow) continue;
      if (Date.now() >= deadline) {
        throw new Error(busyMessage);
      }
      await new Promise(resolve => setTimeout(resolve, pollMs));
      continue;
    }
    try {
      fs.writeSync(fd, token);
    } finally {
      try { fs.closeSync(fd); } catch {}
    }
    let result;
    try {
      result = fn();
      if (result && typeof result.then === 'function') {
        result = await result;
      }
    } finally {
      try {
        if (fs.readFileSync(lockPath, 'utf8').trim() === token) {
          fs.unlinkSync(lockPath);
        }
      } catch {}
    }
    return result;
  }
}

function withStoreLock(file, fn) {
  const original = bookmarksPath;
  return withFileLock(file, () => {
    // A queued standalone writer may have waited behind a migration.
    if (preferredBookmarksPath() !== original || bookmarksPath !== original) {
      throw new Error('Storage changed while saving. Please retry.');
    }
    return fn();
  });
}

function loadNotes({ strict = false } = {}) {
  const filePath = resolveNotesPath();
  let raw;
  try {
    raw = fs.readFileSync(filePath, 'utf8');
  } catch (err) {
    if (err?.code === 'ENOENT') return [];
    if (strict) throw err;
    return [];
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.notes)) {
      if (strict && parsed && parsed.notes !== undefined) {
        throw new Error('Invalid notes.json format');
      }
      return [];
    }
    return parsed.notes;
  } catch (err) {
    if (strict) throw err;
    return [];
  }
}

function saveNotesList(list) {
  writeJsonAtomic(resolveNotesPath(), { version: 1, notes: list });
}

function deriveNoteTitle(title, content) {
  let t = String(title || '').trim();
  if (!t) {
    const firstLine = String(content || '').trim().split(/\r?\n/)[0] || '';
    t = firstLine.replace(/^[#\-*•>\s]+/, '').trim();
  }
  t = truncateRunes(t, 100);
  return t || 'Untitled note';
}

async function saveLocalNote(req) {
  const titleRaw = redactSecrets(String(req.title || '').trim());
  const content = String(req.content || '').trim();
  if (Array.from(content).length > 16000) throw new Error('Note content exceeds 16000 characters');
  const contentRaw = redactSecrets(content);
  if (!titleRaw && !contentRaw) throw new Error('Note title or content is required');
  const title = deriveNoteTitle(titleRaw, contentRaw);
  const rawSid = String(req.sessionId || '').trim().toLowerCase();
  const sessionId = SESSION_ID_RE.test(rawSid) ? rawSid : '';
  const sessionTitle = truncateRunes(redactSecrets(String(req.sessionTitle || '').trim()), 160);
  const workspace = truncateRunes(redactSecrets(String(req.workspace || '').trim()), 260);
  const sourcePinId = String(req.sourcePinId || '').trim().slice(0, 64);
  const reqId = String(req.id || '').trim();

  return withStoreLock(resolveNotesPath(), () => {
    const list = loadNotes({ strict: true });
    const nowMs = Date.now();
    let idx = -1;
    for (let i = 0; i < list.length; i++) {
      const cur = list[i];
      if (!cur || typeof cur !== 'object') continue;
      if (reqId && cur.id === reqId) { idx = i; break; }
      if (!reqId && sourcePinId && cur.sourcePinId === sourcePinId) return cur;
    }
    let saved;
    if (idx >= 0) {
      const prev = list[idx];
      saved = {
        ...prev,
        title,
        content: contentRaw,
        sessionId: sessionId || prev.sessionId || '',
        sessionTitle: sessionTitle || prev.sessionTitle || '',
        workspace: workspace || prev.workspace || '',
        sourcePinId: sourcePinId || prev.sourcePinId || '',
        updatedAtMs: nowMs,
      };
      list[idx] = saved;
    } else {
      saved = {
        id: crypto.randomBytes(8).toString('hex'),
        title,
        content: contentRaw,
        ...(sessionId ? { sessionId } : {}),
        ...(sessionTitle ? { sessionTitle } : {}),
        ...(workspace ? { workspace } : {}),
        ...(sourcePinId ? { sourcePinId } : {}),
        createdAtMs: nowMs,
        updatedAtMs: nowMs,
      };
      list.push(saved);
    }
    saveNotesList(list);
    return saved;
  });
}

async function deleteLocalNote(id) {
  const target = String(id || '').trim();
  if (!target) throw new Error('id is required');
  return withStoreLock(resolveNotesPath(), () => {
    const list = loadNotes({ strict: true });
    const next = list.filter(n => n && n.id !== target);
    saveNotesList(next);
    return { deleted: target, remaining: next.length };
  });
}

function redactNoteForModel(n) {
  return {
    ...n,
    title: redactSecrets(n.title || ''),
    content: redactSecrets(n.content || ''),
    sessionTitle: redactSecrets(n.sessionTitle || ''),
    workspace: redactSecrets(n.workspace || ''),
  };
}

function truncateRunes(s, limit) {
  const arr = Array.from(String(s || '').trim());
  if (arr.length <= limit) return arr.join('');
  if (limit <= 1) return '…';
  return arr.slice(0, limit - 1).join('').trimEnd() + '…';
}

function fnv1aHex(str) {
  let h = 0x811c9dc5;
  const norm = String(str || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  for (let i = 0; i < norm.length; i++) {
    h ^= norm.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function sortSessionPins(list) {
  return [...list].sort((a, b) => {
    const aNote = a.role === 'note' ? 0 : 1;
    const bNote = b.role === 'note' ? 0 : 1;
    if (aNote !== bNote) return aNote - bNote;
    const aStep = Number.isInteger(a.stepIndex) && a.stepIndex >= 0 ? a.stepIndex : Number.MAX_SAFE_INTEGER;
    const bStep = Number.isInteger(b.stepIndex) && b.stepIndex >= 0 ? b.stepIndex : Number.MAX_SAFE_INTEGER;
    if (aStep !== bStep) return aStep - bStep;
    const aOrd = Number.isInteger(a.turnOrdinal) && a.turnOrdinal > 0 ? a.turnOrdinal : Number.MAX_SAFE_INTEGER;
    const bOrd = Number.isInteger(b.turnOrdinal) && b.turnOrdinal > 0 ? b.turnOrdinal : Number.MAX_SAFE_INTEGER;
    if (aOrd !== bOrd) return aOrd - bOrd;
    return (Number(a.createdAtMs) || 0) - (Number(b.createdAtMs) || 0);
  });
}

function listSessionPins(sessionId, memoryOnly = false) {
  const sid = String(sessionId || '').trim();
  if (!SESSION_ID_RE.test(sid)) throw new Error('Invalid session ID');
  const target = sid.toLowerCase();
  const filtered = loadBookmarks().filter(b =>
    b && typeof b === 'object'
    && String(b.sessionId || '').trim().toLowerCase() === target
    && b.role !== 'session'
    && (!memoryOnly || resolveInjectModeValue(b) !== 'off'));
  return sortSessionPins(filtered);
}

async function saveBookmark(req) {
  const sessionId = String(req?.sessionId || '').trim();
  if (!SESSION_ID_RE.test(sessionId)) throw new Error('Invalid session ID');
  const stepIndex = Number.isInteger(req.stepIndex) ? req.stepIndex : -1;
  const turnOrdinal = Number.isInteger(req.turnOrdinal) && req.turnOrdinal > 0 ? req.turnOrdinal : 0;
  const isSelection = req.isSelection === true;
  const excerpt = truncateRunes(redactSecrets(String(req.excerpt || '').trim()), 600);
  const note = truncateRunes(redactSecrets(String(req.note || '').trim()), 300);
  const rawRole = String(req.role || '').trim();
  const role = ['user', 'assistant', 'session', 'note'].includes(rawRole)
    ? rawRole
    : (stepIndex < 0 ? 'session' : 'assistant');
  const reqId = typeof req.id === 'string' ? req.id.trim() : '';
  const anchorHash = typeof req.anchorHash === 'string' && req.anchorHash.trim()
    ? req.anchorHash.trim().slice(0, 32)
    : (excerpt ? fnv1aHex(excerpt) : '');
  const targetSid = sessionId.toLowerCase();

  return withStoreLock(bookmarksPath, () => {
    const list = loadBookmarksStrict();
    const nowMs = Date.now();
    let idx = -1;
    for (let i = 0; i < list.length; i++) {
      const cur = list[i];
      if (!cur || typeof cur !== 'object') continue;
      if (reqId && cur.id === reqId) { idx = i; break; }
      if (reqId || String(cur.sessionId || '').toLowerCase() !== targetSid) continue;
      if (role === 'note') {
        if (cur.role === 'note' && anchorHash && cur.anchorHash === anchorHash) { idx = i; break; }
        continue;
      }
      if (isSelection) {
        if (cur.isSelection && cur.stepIndex === stepIndex && anchorHash && cur.anchorHash === anchorHash) { idx = i; break; }
        continue;
      }
      if (cur.role === 'note' || cur.isSelection) continue;
      if (role === 'session') {
        if (cur.role === 'session' || (!cur.role && cur.stepIndex < 0)) { idx = i; break; }
        continue;
      }
      if (stepIndex >= 0 && cur.stepIndex === stepIndex) { idx = i; break; }
      if (stepIndex < 0 && cur.stepIndex < 0 && cur.role === role && anchorHash && cur.anchorHash === anchorHash) { idx = i; break; }
    }

    const normMode = (raw) => (raw === 'off' || raw === 'once' || raw === 'always') ? raw : '';
    const reqMode = normMode(req.injectMode);
    let saved;
    if (idx >= 0) {
      const prev = list[idx];
      const prevMode = normMode(prev.injectMode) || (prev.pinnedToMemory ? 'always' : 'off');
      const nextMode = reqMode || (typeof req.pinnedToMemory === 'boolean' ? (req.pinnedToMemory ? 'always' : 'off') : prevMode);
      saved = {
        ...prev,
        sessionTitle: String(req.sessionTitle || '').trim() || prev.sessionTitle || '',
        workspace: String(req.workspace || '').trim() || prev.workspace || '',
        stepIndex: stepIndex >= 0 ? stepIndex : prev.stepIndex,
        ...(turnOrdinal || prev.turnOrdinal ? { turnOrdinal: turnOrdinal || prev.turnOrdinal } : {}),
        ...(anchorHash || prev.anchorHash ? { anchorHash: anchorHash || prev.anchorHash } : {}),
        injectMode: nextMode,
        pinnedToMemory: nextMode === 'always',
        excerpt: excerpt || prev.excerpt || '',
        note: typeof req.note === 'string' ? note : (prev.note || ''),
        updatedAtMs: nowMs,
      };
      list[idx] = saved;
    } else {
      const nextMode = reqMode || (typeof req.pinnedToMemory === 'boolean' ? (req.pinnedToMemory ? 'always' : 'off') : 'off');
      saved = {
        id: crypto.randomBytes(8).toString('hex'),
        sessionId,
        sessionTitle: String(req.sessionTitle || '').trim(),
        workspace: String(req.workspace || '').trim(),
        stepIndex,
        ...(turnOrdinal ? { turnOrdinal } : {}),
        ...(anchorHash ? { anchorHash } : {}),
        ...(isSelection ? { isSelection: true } : {}),
        injectMode: nextMode,
        pinnedToMemory: nextMode === 'always',
        role,
        excerpt,
        note,
        createdAtMs: nowMs,
        updatedAtMs: nowMs,
      };
      list.push(saved);
    }
    saveBookmarksList(list);
    return saved;
  }, { busyMessage: 'Bookmarks file is locked by another process' });
}

async function deleteBookmark(id) {
  const target = String(id || '').trim();
  if (!target) throw new Error('Bookmark ID is required');
  return withStoreLock(bookmarksPath, () => {
    const list = loadBookmarksStrict();
    const next = list.filter(b => b.id !== target);
    if (next.length !== list.length) {
      saveBookmarksList(next);
    }
    return { deleted: target };
  }, { busyMessage: 'Bookmarks file is locked by another process' });
}

async function convertBookmarkToNote({ id, title, workspace } = {}) {
  const target = String(id || '').trim();
  if (!target) throw new Error('bookmark id is required');
  const found = loadBookmarks().find(b => b && b.id === target);
  if (!found) throw new Error('bookmark not found');
  const nextTitle = String(title || '').trim() || String(found.note || '').trim();
  const content = String(found.excerpt || '').trim() || nextTitle;
  const nextWorkspace = String(workspace || '').trim() || String(found.workspace || '').trim();
  return saveLocalNote({
    title: nextTitle,
    content,
    sessionId: found.sessionId || '',
    sessionTitle: found.sessionTitle || '',
    workspace: nextWorkspace,
    sourcePinId: found.id,
  });
}

const transcriptSummaryCache = new Map();

function countOccurrences(haystack, needle) {
  if (!haystack || !needle) return 0;
  let count = 0;
  let pos = 0;
  while ((pos = haystack.indexOf(needle, pos)) !== -1) {
    count++;
    pos += needle.length;
  }
  return count;
}

function readTranscriptSummaryFast(filePath) {
  let st;
  try {
    st = fs.statSync(filePath);
  } catch {
    return null;
  }
  const fullCached = transcriptCache.get(filePath);
  if (fullCached && fullCached.size === st.size && fullCached.mtimeMs === st.mtimeMs) {
    return {
      messageCount: fullCached.data.messages.length,
      firstUserText: fullCached.data.firstUserText,
      lastActivityMs: fullCached.data.lastActivityMs,
    };
  }
  const cached = transcriptSummaryCache.get(filePath);
  if (cached && cached.size === st.size && cached.mtimeMs === st.mtimeMs) {
    return cached.data;
  }
  let raw;
  try {
    raw = fs.readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }
  const counted = new Map();
  let autoIdx = 0;
  let firstUserText = '';
  let lastActivityMs = 0;
  for (const line of raw.split(/\r?\n/)) {
    if (!line || (!line.includes('"USER_INPUT"') && !line.includes('"PLANNER_RESPONSE"'))) continue;
    let e;
    try { e = JSON.parse(line); } catch { continue; }
    if (!e || (e.type !== 'USER_INPUT' && e.type !== 'PLANNER_RESPONSE')) continue;
    const idx = Number.isInteger(e.step_index) ? e.step_index : autoIdx++;
    const ts = e.created_at ? Date.parse(e.created_at) : 0;
    const tsMs = Number.isFinite(ts) ? ts : 0;
    if (tsMs > lastActivityMs) lastActivityMs = tsMs;
    if (e.type === 'USER_INPUT') {
      const content = cleanUserContent(e.content);
      if (content) {
        if (!firstUserText) firstUserText = content;
        counted.set(idx, true);
      } else {
        counted.set(idx, false);
      }
    } else {
      const hasContent = Boolean(String(e.content || '').trim());
      const hasThinking = Boolean(String(e.thinking || '').trim());
      const hasTools = Array.isArray(e.tool_calls) && e.tool_calls.some(c => Boolean(String(c?.name || '').trim()));
      counted.set(idx, hasContent || hasThinking || hasTools);
    }
  }
  let messageCount = 0;
  for (const keep of counted.values()) {
    if (keep) messageCount++;
  }
  const data = { messageCount, firstUserText, lastActivityMs };
  transcriptSummaryCache.set(filePath, { size: st.size, mtimeMs: st.mtimeMs, data });
  if (transcriptSummaryCache.size > 400) {
    transcriptSummaryCache.delete(transcriptSummaryCache.keys().next().value);
  }
  return data;
}

function sessionArtifactCandidates(id) {
  return [
    path.join(AG_DIR, 'brain', id),
    path.join(AG_DIR, 'conversations', `${id}.db`),
    path.join(AG_DIR, 'conversations', `${id}.db-wal`),
    path.join(AG_DIR, 'conversations', `${id}.db-shm`),
    path.join(AG_DIR, 'annotations', `${id}.pbtxt`),
    path.join(AG_DIR, 'presence', `${id}.lock`),
  ];
}

function isStrictlyContained(baseDir, candidatePath) {
  const absBase = path.resolve(baseDir);
  const absCandidate = path.resolve(candidatePath);
  const rel = path.relative(absBase, absCandidate);
  return Boolean(rel) && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function dirSizeSafe(targetPath) {
  let total = 0;
  try {
    const st = fs.lstatSync(targetPath);
    if (!st.isDirectory()) return st.size;
    for (const ent of fs.readdirSync(targetPath, { withFileTypes: true })) {
      const child = path.join(targetPath, ent.name);
      if (ent.isSymbolicLink()) continue;
      if (ent.isDirectory()) total += dirSizeSafe(child);
      else total += fs.lstatSync(child).size;
    }
  } catch {}
  return total;
}

async function recycleSessions(sessionIds) {
  if (!Array.isArray(sessionIds) || sessionIds.length === 0) {
    throw new Error('sessionIds must be a non-empty array');
  }
  const recycled = [];
  const failed = [];
  const seen = new Set();
  let freedBytes = 0;
  const absAgDir = path.resolve(AG_DIR);
  let realAgDir = absAgDir;
  try {
    realAgDir = fs.realpathSync(absAgDir);
  } catch {}

  for (const rawId of sessionIds) {
    const id = String(rawId || '').trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    if (isExternalSessionId(id) || !SESSION_ID_RE.test(id)) {
      failed.push({ id, error: 'Invalid Antigravity session ID' });
      continue;
    }
    const existing = [];
    let contained = true;
    for (const cand of sessionArtifactCandidates(id)) {
      let st;
      try {
        st = fs.lstatSync(cand);
      } catch (err) {
        if (err?.code === 'ENOENT') continue;
        contained = false;
        break;
      }
      if (st.isSymbolicLink()) {
        contained = false;
        break;
      }
      if (!isStrictlyContained(absAgDir, cand)) {
        contained = false;
        break;
      }
      try {
        const parentReal = fs.realpathSync(path.dirname(cand));
        if (parentReal !== realAgDir && !isStrictlyContained(realAgDir, parentReal)) {
          contained = false;
          break;
        }
      } catch {
        contained = false;
        break;
      }
      existing.push(path.resolve(cand));
    }
    if (!contained) {
      failed.push({ id, error: 'unsafe session path' });
      continue;
    }
    if (existing.length === 0) {
      recycled.push(id);
      continue;
    }
    let sizeBefore = 0;
    for (const p of existing) sizeBefore += dirSizeSafe(p);
    try {
      await movePathsToTrash(existing);
    } catch (err) {
      failed.push({ id, error: String(err?.message || err) });
      continue;
    }
    for (const key of transcriptCache.keys()) {
      if (key.includes(`${path.sep}${id}${path.sep}`)) transcriptCache.delete(key);
    }
    for (const key of transcriptSummaryCache.keys()) {
      if (key.includes(`${path.sep}${id}${path.sep}`)) transcriptSummaryCache.delete(key);
    }
    annotationCache.delete(path.join(AG_DIR, 'annotations', `${id}.pbtxt`));
    recycled.push(id);
    freedBytes += sizeBefore;
  }

  return {
    ok: failed.length === 0,
    recycled,
    failed,
    freedBytes,
  };
}

function fastSessionSizeAndMtime(id, trPath, hasAnnotation = true) {
  let sizeBytes = 0, latestMs = 0;
  const cands = [
    path.join(AG_DIR, 'conversations', `${id}.db`),
    path.join(AG_DIR, 'conversations', `${id}.db-wal`),
  ];
  if (hasAnnotation) cands.push(path.join(AG_DIR, 'annotations', `${id}.pbtxt`));
  if (trPath) cands.push(trPath);
  for (const p of cands) {
    try {
      const st = fs.statSync(p);
      sizeBytes += st.size;
      if (st.mtimeMs > latestMs) latestMs = Math.floor(st.mtimeMs);
    } catch {}
  }
  return { sizeBytes, latestMs };
}

function readFirstUserPromptFast(filePath) {
  try {
    const fd = fs.openSync(filePath, 'r');
    try {
      const buf = Buffer.alloc(16384);
      const n = fs.readSync(fd, buf, 0, buf.length, 0);
      const chunk = buf.subarray(0, n).toString('utf8');
      for (const line of chunk.split(/\r?\n/)) {
        if (!line.includes('"USER_INPUT"')) continue;
        try {
          const e = JSON.parse(line);
          if (e?.type === 'USER_INPUT' && e.content) {
            const cleaned = cleanUserContent(e.content);
            if (cleaned) return cleaned;
          }
        } catch {}
      }
    } finally {
      fs.closeSync(fd);
    }
  } catch {}
  return '';
}

function fallbackTitle(firstUser, id) {
  const firstLine = String(firstUser || '').split(/\r?\n/).map(s => s.trim()).find(Boolean) || '';
  const clean = firstLine.replace(/\s+/g, ' ').trim();
  if (clean) return truncateText(clean, 64);
  return id.slice(0, 8);
}

function listSessions({ query = '', workspace = '', archiveFilter = 'all', sortBy = 'recent', includeSubagents = false, limit = 300 } = {}) {
  const metas = readConversationSummaries();
  const bookmarks = loadBookmarks();
  const bmCountBySession = new Map();
  const sessionBookmarkedSet = new Set();
  for (const b of bookmarks) {
    bmCountBySession.set(b.sessionId, (bmCountBySession.get(b.sessionId) || 0) + 1);
    if (b.role === 'session' || (!b.role && b.stepIndex < 0)) sessionBookmarkedSet.add(b.sessionId);
  }

  const idSet = new Set();
  for (const id of metas.keys()) if (SESSION_ID_RE.test(id)) idSet.add(id);
  for (const sub of ['brain', 'conversations']) {
    const d = path.join(AG_DIR, sub);
    if (!fs.existsSync(d)) continue;
    for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
      const id = sub === 'conversations' ? ent.name.replace(/\.db$/i, '') : ent.name;
      if (sub === 'conversations' && !ent.name.endsWith('.db')) continue;
      if (SESSION_ID_RE.test(id)) idSet.add(id);
    }
  }

  const q = String(query || '').trim().toLowerCase();
  const wsFilter = String(workspace || '').trim().toLowerCase();
  const annIds = listAnnotationIds();
  const workspaceCounts = new Map();
  const sessions = [];
  let totalSizeBytes = 0;
  let allCount = 0;
  let activeCount = 0;
  let archivedCount = 0;
  let subagentCount = 0;

  for (const id of idSet) {
    const meta = metas.get(id) || { title: '', workspace: '', lastActiveMs: 0, isSubagent: false, agentName: '' };
    if (meta.isSubagent) subagentCount++;
    if (!includeSubagents && meta.isSubagent) continue;

    allCount++;
    if (meta.workspace) workspaceCounts.set(meta.workspace, (workspaceCounts.get(meta.workspace) || 0) + 1);

    const hasAnn = annIds.has(id);
    const archived = hasAnn ? isSessionArchived(id) : false;
    if (archived) archivedCount++;
    else activeCount++;

    if (archiveFilter === 'active' && archived) continue;
    if (archiveFilter === 'archived' && !archived) continue;
    if (wsFilter && meta.workspace.toLowerCase() !== wsFilter) continue;

    const trPath = transcriptPathFor(id, false);
    const { sizeBytes, latestMs } = fastSessionSizeAndMtime(id, trPath, hasAnn);
    let parsed = null;
    let summary = null;
    if (q && trPath) {
      try { parsed = parseTranscript(trPath); } catch {}
    } else if (trPath) {
      summary = readTranscriptSummaryFast(trPath);
    }
    const title = meta.title || fallbackTitle(parsed?.firstUserText || summary?.firstUserText || '', id);
    const lastActiveMs = Math.max(meta.lastActiveMs || 0, parsed?.lastActivityMs || 0, summary?.lastActivityMs || 0, latestMs || 0);
    const messageCount = parsed ? parsed.messages.length : (summary?.messageCount || 0);
    let snippet = '';
    let matchCount = 0;
    if (q) {
      const titleHit = title.toLowerCase().includes(q) || meta.workspace.toLowerCase().includes(q);
      const cnt = parsed?.searchText ? countOccurrences(parsed.searchText, q) : 0;
      if (!titleHit && cnt === 0) continue;
      matchCount = cnt > 0 ? cnt : (titleHit ? 1 : 0);
      if (cnt > 0 && parsed) {
        const hitMsg = parsed.messages.find(m => m.content.toLowerCase().includes(q));
        if (hitMsg) {
          const pos = hitMsg.content.toLowerCase().indexOf(q);
          const start = Math.max(0, pos - 36);
          snippet = (start > 0 ? '…' : '') + truncateText(hitMsg.content.slice(start).replace(/\s+/g, ' '), 120);
        }
      }
    }

    totalSizeBytes += sizeBytes;
    sessions.push({
      id,
      title,
      workspace: meta.workspace,
      lastActiveMs,
      sizeBytes,
      messageCount,
      hasTranscript: Boolean(trPath),
      archived,
      isSubagent: meta.isSubagent,
      agentName: meta.agentName,
      bookmarkCount: bmCountBySession.get(id) || 0,
      sessionBookmarked: sessionBookmarkedSet.has(id),
      snippet,
      matchCount,
    });
  }

  sessions.sort((a, b) => {
    if (sortBy === 'size') return (b.sizeBytes - a.sizeBytes) || (b.lastActiveMs - a.lastActiveMs);
    if (sortBy === 'messages') return (b.messageCount - a.messageCount) || (b.lastActiveMs - a.lastActiveMs) || a.id.localeCompare(b.id);
    if (sortBy === 'oldest') {
      const ta = a.lastActiveMs || Number.MAX_SAFE_INTEGER;
      const tb = b.lastActiveMs || Number.MAX_SAFE_INTEGER;
      return (ta - tb) || (b.sizeBytes - a.sizeBytes);
    }
    if (sortBy === 'workspace') {
      const wa = (a.workspace || '\uffff').toLowerCase();
      const wb = (b.workspace || '\uffff').toLowerCase();
      const cmp = wa.localeCompare(wb);
      if (cmp !== 0) return cmp;
      return (b.lastActiveMs - a.lastActiveMs) || (b.sizeBytes - a.sizeBytes);
    }
    return (b.lastActiveMs - a.lastActiveMs) || (b.sizeBytes - a.sizeBytes);
  });

  const cap = Math.max(1, Math.min(500, Number(limit) || 300));
  const workspaces = Array.from(workspaceCounts.keys()).sort((a, b) => (workspaceCounts.get(b) - workspaceCounts.get(a)) || a.localeCompare(b));
  const wsCountsObj = Object.fromEntries(workspaceCounts.entries());
  return {
    allCount,
    totalCount: sessions.length,
    totalSizeBytes,
    activeCount,
    archivedCount,
    subagentCount,
    bookmarkCount: bookmarks.length,
    workspaces,
    workspaceCounts: wsCountsObj,
    sessions: sessions.slice(0, cap),
  };
}

function listAppExternalSessions({ query = '', workspace = '', sortBy = 'workspace', source = 'all', includeCodexArchived = false, limit = 1000 } = {}) {
  const normSource = ['all', 'codex', 'claude-code', 'cursor', 'opencode'].includes(source) ? source : 'all';
  const extCfg = resolveExternalSessionConfig();
  const hasExtDirs = Boolean(extCfg.codexDir || extCfg.claudeDir || extCfg.cursorDb || extCfg.opencodeDb);
  const allExtHeaders = hasExtDirs
    ? listExternalSessions({ ...extCfg, source: 'all', limit: Infinity })
    : [];
  const sourceCounts = {
    all: 0,
    codex: 0,
    'claude-code': 0,
    cursor: 0,
    opencode: 0,
    codexArchived: 0,
  };
  const wsCounts = new Map();
  for (const s of allExtHeaders) {
    if (s.codexArchived) sourceCounts.codexArchived++;
    const visible = includeCodexArchived || !s.codexArchived;
    if (!visible) continue;
    sourceCounts.all++;
    if (s.source === 'codex') sourceCounts.codex++;
    else if (s.source === 'claude-code') sourceCounts['claude-code']++;
    else if (s.source === 'cursor') sourceCounts.cursor++;
    else if (s.source === 'opencode') sourceCounts.opencode++;

    if (normSource !== 'all' && s.source !== normSource) continue;
    if (s.workspace) wsCounts.set(s.workspace, (wsCounts.get(s.workspace) || 0) + 1);
  }

  const cap = Math.max(1, Math.min(1000, Number(limit) || 1000));
  const qTrim = String(query || '').trim();
  const wsFilter = String(workspace || '').trim().toLowerCase();
  let sessions;
  if (allExtHeaders.length === 0) {
    sessions = [];
  } else if (qTrim) {
    sessions = listExternalSessions({
      ...extCfg,
      source: normSource,
      query: qTrim,
      workspace,
      limit: Infinity,
    });
  } else {
    sessions = allExtHeaders.filter((s) => {
      if (normSource !== 'all' && s.source !== normSource) return false;
      if (wsFilter) {
        const wsName = String(s.workspace || '').toLowerCase();
        const wsPath = String(s.workspacePath || '').toLowerCase();
        if (wsName !== wsFilter && !wsName.includes(wsFilter) && !wsPath.includes(wsFilter)) return false;
      }
      return true;
    });
  }
  if (!includeCodexArchived) {
    sessions = sessions.filter(s => !s.codexArchived);
  }

  const wsLatestMs = new Map();
  for (const s of sessions) {
    const key = s.workspace || '';
    const prev = wsLatestMs.get(key) || 0;
    if ((s.lastActiveMs || 0) > prev) wsLatestMs.set(key, s.lastActiveMs || 0);
  }

  sessions.sort((a, b) => {
    if (sortBy === 'size') return (b.sizeBytes - a.sizeBytes) || (b.lastActiveMs - a.lastActiveMs);
    if (sortBy === 'oldest') {
      const ta = a.lastActiveMs || Number.MAX_SAFE_INTEGER;
      const tb = b.lastActiveMs || Number.MAX_SAFE_INTEGER;
      return (ta - tb) || (b.sizeBytes - a.sizeBytes);
    }
    if (sortBy === 'workspace') {
      const wa = a.workspace || '';
      const wb = b.workspace || '';
      if (wa !== wb) {
        if (!wa) return 1;
        if (!wb) return -1;
        const latestDiff = (wsLatestMs.get(wb) || 0) - (wsLatestMs.get(wa) || 0);
        if (latestDiff !== 0) return latestDiff;
        return wa.toLowerCase().localeCompare(wb.toLowerCase());
      }
      return (b.lastActiveMs - a.lastActiveMs) || (b.sizeBytes - a.sizeBytes);
    }
    return (b.lastActiveMs - a.lastActiveMs) || (b.sizeBytes - a.sizeBytes);
  });

  const totalSizeBytes = sessions.reduce((sum, s) => sum + (Number(s.sizeBytes) || 0), 0);
  const workspaces = Array.from(wsCounts.keys()).sort((a, b) => (wsCounts.get(b) - wsCounts.get(a)) || a.localeCompare(b));
  return {
    source: normSource,
    sourceCounts,
    totalCount: sessions.length,
    totalSizeBytes,
    workspaces,
    workspaceCounts: Object.fromEntries(wsCounts.entries()),
    sessions: sessions.slice(0, cap),
  };
}

function getSessionDetail(sessionId) {
  const id = String(sessionId || '').trim();
  if (isExternalSessionId(id)) {
    const detail = getExternalSessionDetail(resolveExternalSessionConfig(), id);
    const targetSid = id.toLowerCase();
    const bookmarks = loadBookmarks().filter(b => b && String(b.sessionId || '').trim().toLowerCase() === targetSid);
    const byStep = new Map();
    const pinnedItems = [];
    let sessionBm = null;
    for (const b of bookmarks) {
      const injectMode = resolveInjectModeValue(b);
      const enriched = { ...b, injectMode, pinnedToMemory: injectMode === 'always' };
      if (b.role === 'session' || (!b.role && b.stepIndex < 0)) {
        sessionBm = enriched;
      } else if (b.isSelection || b.role === 'note') {
        pinnedItems.push(enriched);
      } else if (b.stepIndex >= 0) {
        byStep.set(b.stepIndex, enriched);
      }
    }
    const messages = (detail.messages || []).map(m => {
      const bm = byStep.get(m.stepIndex);
      return bm
        ? { ...m, bookmarked: true, bookmarkId: bm.id, note: bm.note, injectMode: bm.injectMode, pinnedToMemory: bm.pinnedToMemory }
        : m;
    });
    return {
      ...detail,
      archived: false,
      isSubagent: false,
      agentName: '',
      sessionBookmarked: Boolean(sessionBm),
      sessionBookmarkId: sessionBm?.id || '',
      sessionNote: sessionBm?.note || '',
      pinnedItems: sortSessionPins(pinnedItems),
      messages,
    };
  }
  if (!SESSION_ID_RE.test(id)) throw new Error('Invalid session ID');
  const metas = readConversationSummaries();
  const meta = metas.get(id) || { title: '', workspace: '', lastActiveMs: 0, isSubagent: false, agentName: '' };
  const trPath = transcriptPathFor(id, true);
  const parsed = trPath ? parseTranscript(trPath) : { messages: [], firstUserText: '', lastActivityMs: 0 };
  const { sizeBytes, latestMs } = fastSessionSizeAndMtime(id, trPath);
  const targetSid = id.toLowerCase();
  const bookmarks = loadBookmarks().filter(b => b && String(b.sessionId || '').trim().toLowerCase() === targetSid);
  const byStep = new Map();
  const byUserOrdinal = new Map();
  const pinnedItems = [];
  let sessionBm = null;
  for (const b of bookmarks) {
    const injectMode = resolveInjectModeValue(b);
    const enriched = { ...b, injectMode, pinnedToMemory: injectMode === 'always' };
    if (b.role === 'session' || (!b.role && b.stepIndex < 0)) {
      sessionBm = enriched;
      continue;
    }
    if (b.isSelection || b.role === 'note') {
      pinnedItems.push(enriched);
      continue;
    }
    if (b.stepIndex >= 0) {
      byStep.set(b.stepIndex, enriched);
    } else if (b.role === 'user' && b.turnOrdinal > 0) {
      byUserOrdinal.set(b.turnOrdinal, enriched);
    }
  }
  let userOrd = 0;
  const messages = parsed.messages.map(m => {
    if (m.role === 'user') userOrd++;
    const bm = byStep.get(m.stepIndex) || (m.role === 'user' ? byUserOrdinal.get(userOrd) : undefined);
    return bm
      ? { ...m, bookmarked: true, bookmarkId: bm.id, note: bm.note, injectMode: bm.injectMode, pinnedToMemory: bm.pinnedToMemory }
      : m;
  });
  return {
    id,
    title: meta.title || fallbackTitle(parsed.firstUserText, id),
    workspace: meta.workspace,
    lastActiveMs: Math.max(meta.lastActiveMs || 0, parsed.lastActivityMs || 0, latestMs || 0),
    sizeBytes,
    messageCount: messages.length,
    archived: isSessionArchived(id),
    isSubagent: meta.isSubagent,
    agentName: meta.agentName,
    sessionBookmarked: Boolean(sessionBm),
    sessionBookmarkId: sessionBm?.id || '',
    sessionNote: sessionBm?.note || '',
    pinnedItems: sortSessionPins(pinnedItems),
    messages,
  };
}

function formatLocalDateTime(ms, includeSeconds = false) {
  const d = new Date(ms);
  const pad = n => String(n).padStart(2, '0');
  const base = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return includeSeconds ? `${base}:${pad(d.getSeconds())}` : base;
}

function renderSessionMarkdownFromDetail(detail, includeTools = true, includeThinking = false) {
  if (!detail.messages.length) throw new Error('No messages found in this session.');
  const lines = [`# ${detail.title}`, ''];
  if (detail.workspace) lines.push(`- **Workspace**: ${detail.workspace}`);
  if (detail.lastActiveMs > 0) lines.push(`- **Last active**: ${formatLocalDateTime(detail.lastActiveMs, false)}`);
  lines.push(`- **Session ID**: \`${detail.id}\``);
  if (detail.sessionBookmarked && String(detail.sessionNote || '').trim()) {
    lines.push(`- **Session note**: ${String(detail.sessionNote).trim()}`);
  }
  lines.push('', '---', '');
  for (const m of detail.messages) {
    const hasThink = includeThinking && Boolean(m.thinking);
    const hasTools = includeTools && Boolean(m.toolNames?.length);
    if (!m.content && !hasThink && !hasTools) continue;
    let heading = m.role === 'user' ? '## User' : `## Assistant${m.model ? ` (\`${m.model}\`)` : ''}`;
    if (m.timestampMs > 0) heading += ` · ${formatLocalDateTime(m.timestampMs, true)}`;
    lines.push(heading, '');
    if (hasThink) {
      lines.push('<details>', '<summary>Thinking</summary>', '', m.thinking, '', '</details>', '');
    }
    if (m.content) lines.push(m.content, '');
    if (hasTools) lines.push(`> Tools used: \`${m.toolNames.join('`, `')}\``, '');
    if (m.bookmarked && m.note) lines.push(`> **Bookmark note**: ${m.note}`, '');
  }
  return lines.join('\n').trimEnd() + '\n';
}

function resolveExportDir() {
  if (cliArgs.exportDir) {
    const custom = path.resolve(cliArgs.exportDir);
    ensureDir(custom);
    return custom;
  }
  const downloads = path.join(os.homedir(), 'Downloads');
  try {
    if (fs.statSync(downloads).isDirectory()) return downloads;
  } catch {}
  const fallback = path.join(PLUGIN_DATA_DIR, 'exports');
  ensureDir(fallback);
  return fallback;
}

function renderSessionMarkdown(sessionId, includeTools = true, includeThinking = false) {
  return renderSessionMarkdownFromDetail(getSessionDetail(sessionId), includeTools, includeThinking);
}

function exportSessionMarkdown(sessionId, { includeTools = true, includeThinking = false } = {}) {
  const detail = getSessionDetail(sessionId);
  const markdown = renderSessionMarkdownFromDetail(detail, includeTools, includeThinking);
  const targetDir = resolveExportDir();
  const baseName = String(detail.title || detail.id)
    .replace(/[<>:"/\\|?*\x00-\x1f]+/g, '-')
    .replace(/^\.+|\.+$/g, '')
    .replace(/\s+/g, ' ')
    .slice(0, 60)
    .trim() || detail.id;

  for (let n = 1; n <= 999; n++) {
    const fileName = n === 1 ? `${baseName}.md` : `${baseName} (${n}).md`;
    const candidate = path.join(targetDir, fileName);
    try {
      const fd = fs.openSync(candidate, 'wx', 0o600);
      try {
        fs.writeFileSync(fd, markdown, 'utf8');
      } finally {
        fs.closeSync(fd);
      }
      return {
        fileName,
        savedPath: candidate,
        folderName: path.basename(targetDir),
      };
    } catch (err) {
      if (err?.code === 'EEXIST') continue;
      throw err;
    }
  }
  throw new Error('Could not allocate unique export filename.');
}

function writeSystemClipboard(text) {
  const str = String(text ?? '');
  if (process.platform === 'win32') {
    // Prefix UTF-16LE BOM so Windows clip.exe writes CF_UNICODETEXT without codepage mojibake.
    const utf16Bom = Buffer.from('\ufeff' + str, 'utf16le');
    execFileSync('clip.exe', [], { input: utf16Bom, timeout: 4000, windowsHide: true });
    return { copied: true };
  }
  if (process.platform === 'darwin') {
    execFileSync('pbcopy', [], {
      input: Buffer.from(str, 'utf8'),
      env: { ...process.env, LANG: 'en_US.UTF-8' },
      timeout: 4000,
    });
    return { copied: true };
  }
  const cmds = [
    ['wl-copy', []],
    ['xclip', ['-selection', 'clipboard']],
    ['xsel', ['--clipboard', '--input']],
  ];
  let lastErr = null;
  for (const [bin, args] of cmds) {
    try {
      execFileSync(bin, args, { input: Buffer.from(str, 'utf8'), timeout: 4000 });
      return { copied: true };
    } catch (err) {
      lastErr = err;
    }
  }
  throw new Error(lastErr?.message || 'System clipboard utility unavailable.');
}

const WRITE_TOOLS = new Set(['write_file', 'edit_file', 'replace_file_content', 'multi_replace_file_content', 'write_to_file']);
const PATH_KEYS = ['Path', 'TargetFile', 'AbsolutePath', 'path', 'file_path', 'filepath'];
const EPHEMERAL_RE = /[\\/]\.gemini[\\/][^\\/]+[\\/]brain[\\/][^\\/]+[\\/](?:scratch|\.system_generated)(?:[\\/]|$)/i;

function unwrapArg(v) {
  if (typeof v !== 'string' || v.length < 2) return v;
  const f = v[0], l = v[v.length - 1];
  if ((f === '"' && l === '"') || (f === '[' && l === ']') || (f === '{' && l === '}')) {
    try { return JSON.parse(v); } catch {}
  }
  return v;
}

function renderExternalSessionHandoff(sessionId) {
  const cfg = resolveExternalSessionConfig();
  const detail = getExternalSessionDetail(cfg, sessionId);
  if (!detail.messages.length) throw new Error('No messages found in this external session.');

  const readable = [];
  for (const m of detail.messages) {
    const raw = redactSecrets(String(m.content || '')).trim();
    if (!raw) continue;
    if (m.role === 'user' && /^\/compact$/i.test(raw)) continue;
    readable.push({
      role: m.role,
      content: raw,
      compact: raw.replace(/\s+/g, ' ').trim(),
      timestampMs: m.timestampMs || 0,
    });
  }
  if (!readable.length) throw new Error('No readable messages found in this external session.');

  // Keep the trailing 2-3 turns (up to 6 messages) within a ~3600-char budget,
  // prioritizing the latest assistant response so conclusions/next steps aren't cut off.
  const TAIL_MAX_MSGS = 6;
  const TAIL_CHAR_BUDGET = 3600;
  const tailStartMin = Math.max(0, readable.length - TAIL_MAX_MSGS);
  const recentTurns = [];
  let usedChars = 0;
  for (let i = readable.length - 1; i >= tailStartMin; i--) {
    const item = readable[i];
    const isLatest = i === readable.length - 1;
    const perMsgCap = isLatest ? 2000 : (item.role === 'user' ? 600 : 1000);
    const body = truncateText(item.content, perMsgCap);
    if (!isLatest && usedChars + body.length > TAIL_CHAR_BUDGET) break;
    recentTurns.unshift({ role: item.role, body });
    usedChars += body.length;
  }
  const earlierCutoff = readable.length - recentTurns.length;
  const earlierPrompts = [];
  for (let i = 0; i < earlierCutoff; i++) {
    if (readable[i].role === 'user' && readable[i].compact) {
      earlierPrompts.push(readable[i].compact);
    }
  }

  const sourceLabel = formatSourceLabel(detail.source);
  const out = [
    `# Continuation Context: ${redactSecrets(detail.title)}`,
    '',
    `You are taking over a prior ${sourceLabel} session in Antigravity.`,
    'Before editing files, verify the current workspace/Git state (files may have changed since the snapshot). Unless the user gave an explicit immediate command alongside this context, briefly confirm your understanding of the current status and next step first.',
    '',
    `- **Source tool**: ${sourceLabel}`,
  ];
  if (detail.workspace) out.push(`- **Workspace**: ${redactSecrets(detail.workspace)}`);
  if (detail.workspacePath) out.push(`- **Workspace path**: \`${redactSecrets(detail.workspacePath)}\``);
  if (detail.gitBranch) out.push(`- **Git branch**: \`${redactSecrets(detail.gitBranch)}\``);
  out.push(`- **Source session**: \`${detail.id}\` (${readable.length} messages; call Regravity \`get_session_messages\` with this ID if earlier details are needed)`);

  const promptLines = selectPromptLines(earlierPrompts);
  if (promptLines.length) out.push('', '## Earlier Goal & User Requests', ...promptLines);
  if (detail.activeSteps?.length) out.push('', '## Active Plan & Steps', ...detail.activeSteps.map(s => redactSecrets(s)));
  if (detail.editedFiles?.length) out.push('', '## Recently Modified Files', ...detail.editedFiles.slice(-15).map(p => `- ${redactSecrets(p)}`));
  if (detail.errors?.length) out.push('', '## Recent Errors', ...detail.errors.slice(-4).map(e => `- ${redactSecrets(e)}`));
  if (recentTurns.length) {
    out.push('', '## Recent Conversation');
    for (const t of recentTurns) {
      out.push(`**${t.role === 'user' ? 'User' : 'Assistant'}**: ${t.body}`, '');
    }
  }
  if (detail.detectedProjectConfigs?.length) {
    out.push(
      '## Detected Project Configs',
      `Found ${detail.detectedProjectConfigs.map(c => `\`${c}\``).join(', ')} in this workspace. Run \`/migrate-agent-settings\` if you also want to import rules/MCP/skills into Antigravity.`,
    );
  }
  return out.join('\n').trimEnd() + '\n';
}

function renderSessionHandoff(sessionId) {
  if (isExternalSessionId(sessionId)) {
    return renderExternalSessionHandoff(sessionId);
  }
  const detail = getSessionDetail(sessionId);
  if (!detail.messages.length) throw new Error('No messages found in this session.');

  const prompts = [];
  const bookmarkLines = [];
  let latestAssistant = '';
  if (detail.sessionBookmarked && detail.sessionNote) {
    bookmarkLines.push(`- **Session note**: ${truncateRunes(redactSecrets(detail.sessionNote).replace(/\s+/g, ' '), 240)}`);
  }
  const handledPins = listSessionPins(detail.id, false)
    .filter(item => resolveInjectModeValue(item) !== 'off' || item.role === 'note' || item.isSelection);
  const seenPinnedIds = new Set(handledPins.map(item => item.id).filter(Boolean));
  const pinnedLines = [];
  for (const item of handledPins) {
    const active = resolveInjectModeValue(item) !== 'off';
    const n = truncateRunes(redactSecrets(String(item.note || '')).replace(/\s+/g, ' ').trim(), 180);
    const ex = truncateRunes(redactSecrets(String(item.excerpt || '')).replace(/\s+/g, ' ').trim(), active ? 420 : 240);
    let line = '';
    if (n && ex) line = `- **${n}**: ${ex}`;
    else if (n) line = `- ${n}`;
    else if (ex) line = active ? `- ${ex}` : `- "${ex}"`;
    if (!line) continue;
    if (active) pinnedLines.push(line);
    else bookmarkLines.push(line);
  }
  for (const m of detail.messages) {
    const clean = redactSecrets(m.content).replace(/\s+/g, ' ').trim();
    if (m.role === 'user') {
      if (clean && !/^\/compact$/i.test(clean)) prompts.push(clean);
    } else if (clean) {
      latestAssistant = clean;
    }
    if (m.bookmarked && (!m.bookmarkId || !seenPinnedIds.has(m.bookmarkId))) {
      const note = truncateRunes(redactSecrets(m.note || '').replace(/\s+/g, ' ').trim(), 180);
      const ex = truncateRunes(clean, 180);
      if (note && ex) bookmarkLines.push(`- **Note**: ${note} — "${ex}"`);
      else if (note) bookmarkLines.push(`- **Note**: ${note}`);
      else if (ex) bookmarkLines.push(`- "${ex}"`);
    }
  }

  // Extract active steps, edited files, and recent errors from raw transcript.
  let activeSteps = [];
  const edited = [], seenEdited = new Set();
  const errors = [], seenErrors = new Set();
  const trPath = transcriptPathFor(detail.id, true);
  if (trPath) {
    try {
      const raw = fs.readFileSync(trPath, 'utf8');
      for (const line of raw.split(/\r?\n/)) {
        if (!line || (!line.includes('"tool_calls"') && !line.includes('"ERROR"') && !line.includes('Command exited with code '))) continue;
        let obj;
        try { obj = JSON.parse(line); } catch { continue; }
        if (obj.type === 'GENERIC') {
          let errLine = '';
          if (obj.status === 'ERROR') {
            errLine = String(obj.error || obj.content || '').replace(/^Created At:.*$/gm, '').replace(/^Completed At:.*$/gm, '').replace(/^Encountered error in step execution:\s*/i, '').replace(/\s+/g, ' ').trim();
          } else if (obj.status === 'DONE' && typeof obj.content === 'string') {
            const m = /Command exited with code (?!0\b)(-?\d+)\./.exec(obj.content);
            if (m) {
              let detail = '';
              const outIdx = obj.content.indexOf('Command output:');
              if (outIdx >= 0) {
                const kept = obj.content
                  .slice(outIdx + 'Command output:'.length)
                  .split(/\r?\n/)
                  .map(ln => ln.trim())
                  .filter(Boolean)
                  .slice(0, 2);
                detail = kept.join(' ').replace(/\s+/g, ' ').trim();
              }
              errLine = detail ? `Command exited with code ${m[1]}: ${detail}` : `Command exited with code ${m[1]}`;
            }
          }
          if (errLine) {
            const r = truncateRunes(redactSecrets(errLine), 180);
            if (!seenErrors.has(r)) { seenErrors.add(r); errors.push(r); }
          }
        }
        if (Array.isArray(obj.tool_calls)) {
          for (const call of obj.tool_calls) {
            const name = String(call?.name || '');
            const args = call?.args || {};
            if (name === 'update_steps') {
              const steps = unwrapArg(args.steps);
              if (Array.isArray(steps)) {
                const hasActive = steps.some(s => ['in_progress', 'pending', 'failed'].includes(String(s?.status || '')));
                activeSteps = hasActive
                  ? steps.map(s => `- [${String(s?.status || 'pending').trim()}] ${truncateRunes(redactSecrets(String(s?.title || '').replace(/\s+/g, ' ').trim()), 140)}`).filter(s => !s.endsWith('] '))
                  : [];
              }
            } else if (WRITE_TOOLS.has(name)) {
              for (const k of PATH_KEYS) {
                const v = unwrapArg(args[k]);
                if (typeof v === 'string' && v.trim() && !EPHEMERAL_RE.test(v)) {
                  const key = process.platform === 'win32' ? v.replace(/\\/g, '/').toLowerCase() : v.replace(/\\/g, '/');
                  if (!seenEdited.has(key)) { seenEdited.add(key); edited.push(redactSecrets(v.trim())); }
                  break;
                }
              }
            }
          }
        }
      }
    } catch {}
  }

  const out = [
    `# Session Handoff: ${redactSecrets(detail.title)}`,
    '',
    'Continue this task from the previous conversation snapshot below.',
    '',
  ];
  if (detail.workspace) out.push(`- **Workspace**: ${redactSecrets(detail.workspace)}`);
  out.push(`- **Source session**: \`${detail.id}\``);
  if (pinnedLines.length) out.push('', '## Pinned Constraints & Decisions', ...pinnedLines);
  const promptLines = selectPromptLines(prompts);
  if (promptLines.length) out.push('', '## User Requests', ...promptLines);
  if (bookmarkLines.length) out.push('', '## Bookmarked Notes', ...bookmarkLines);
  if (activeSteps.length) out.push('', '## Active Plan & Steps', ...activeSteps);
  if (edited.length) out.push('', '## Recently Modified Files', ...edited.slice(-15).map(p => `- ${p}`));
  if (errors.length) out.push('', '## Recent Errors', ...errors.slice(-4).map(e => `- ${e}`));
  if (latestAssistant) out.push('', '## Latest Assistant Response (Excerpt)', truncateRunes(latestAssistant, 600));
  return out.join('\n') + '\n';
}

// ---------------------------------------------------------------------------
// Read-only Session Usage scanner & per-turn cache analyzer
// ---------------------------------------------------------------------------

function emptyTotals() {
  return { input: 0, thinking: 0, output: 0, cacheRead: 0, cacheWrite: 0, cache: 0, total: 0, turns: 0 };
}

function addTotals(dst, src) {
  dst.input += src.input;
  dst.thinking += src.thinking;
  dst.output += src.output;
  dst.cacheRead += src.cacheRead;
  dst.cacheWrite += src.cacheWrite;
  dst.cache += src.cache;
  dst.total += src.total;
  dst.turns += src.turns;
}

function formatLocalDay(ms) {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isMissingSqliteTableError(err) {
  return /no such table/i.test(String(err?.message || err));
}

function scanConversationDb(dbPath, fp, fallbackMs) {
  const result = { fp, createdAtMs: 0, lastActiveMs: fallbackMs || fp.dbMtimeMs, buckets: [], exactTurns: [] };
  const db = openReadOnlySqlite(dbPath);
  if (!db) return { ok: false, entry: result };
  try {
    let createdAtMs = 0;
    try {
      const r0 = db.prepare('SELECT metadata FROM steps WHERE idx = 0').get();
      if (r0?.metadata) {
        createdAtMs = parseStepMetadataProto(r0.metadata).timestampMs;
        result.createdAtMs = createdAtMs;
      }
    } catch (err) {
      if (!isMissingSqliteTableError(err)) return { ok: false, entry: result };
    }

    const steps = new Map();
    try {
      for (const r of db.prepare('SELECT idx, metadata FROM steps WHERE step_type = 15').all()) {
        if (!r?.metadata) continue;
        const p = parseStepMetadataProto(r.metadata);
        steps.set(r.idx, { tsMs: p.timestampMs, usage: p.usage, fallbackEnum: p.fallbackModelEnum, consumed: false });
      }
    } catch (err) {
      if (!isMissingSqliteTableError(err)) return { ok: false, entry: result };
    }

    const buckets = new Map();
    const seenLocalMsg = new Set();
    const recordTurn = (tsMs, model, responseModel, u) => {
      if (!u || !u.hasUsageData) return;
      if (u.messageIdHash) {
        if (seenLocalMsg.has(u.messageIdHash)) return;
        seenLocalMsg.add(u.messageIdHash);
      }
      const effTs = tsMs > 0 ? tsMs : (createdAtMs || fallbackMs || fp.dbMtimeMs);
      if (result.createdAtMs === 0 || (effTs > 0 && effTs < result.createdAtMs)) result.createdAtMs = effTs;
      if (effTs > result.lastActiveMs) result.lastActiveMs = effTs;
      const day = formatLocalDay(effTs);
      const totals = {
        input: u.input, thinking: u.thinking, output: u.output,
        cacheRead: u.cacheRead, cacheWrite: u.cacheWrite, cache: u.cacheRead + u.cacheWrite,
        total: u.total, turns: 1,
      };
      if (u.messageIdHash) {
        result.exactTurns.push({ day, model, ...(responseModel ? { rm: responseModel } : {}), msgId: u.messageIdHash, ...totals });
        return;
      }
      const key = `${day}\0${model}\0${responseModel}`;
      let agg = buckets.get(key);
      if (!agg) { agg = { day, model, ...(responseModel ? { rm: responseModel } : {}), ...emptyTotals() }; buckets.set(key, agg); }
      addTotals(agg, totals);
    };

    try {
      for (const r of db.prepare('SELECT data FROM gen_metadata').all()) {
        if (!r?.data) continue;
        const gm = parseGenMetadataProto(r.data);
        let tsMs = 0, stepFallback = 0;
        for (const idx of gm.stepIndices) {
          const st = steps.get(idx);
          if (st) {
            if (!tsMs && st.tsMs > 0) tsMs = st.tsMs;
            if (!stepFallback && st.fallbackEnum > 0) stepFallback = st.fallbackEnum;
          }
        }
        const rm = formatResponseModel(gm.responseModel);
        if (gm.usage?.hasUsageData) {
          const model = resolveModelName(gm.responseModel, gm.modelEnumPlaceholder, gm.modelEnumNumeric || gm.usage.modelEnum || stepFallback);
          recordTurn(tsMs, model, rm, gm.usage);
          for (const idx of gm.stepIndices) { const st = steps.get(idx); if (st) st.consumed = true; }
        } else {
          for (const idx of gm.stepIndices) {
            const st = steps.get(idx);
            if (st && !st.consumed && st.usage?.hasUsageData) {
              const model = resolveModelName(gm.responseModel, gm.modelEnumPlaceholder, gm.modelEnumNumeric || st.usage.modelEnum || st.fallbackEnum);
              recordTurn(st.tsMs, model, rm, st.usage);
              st.consumed = true;
            }
          }
        }
      }
    } catch (err) {
      if (!isMissingSqliteTableError(err)) return { ok: false, entry: result };
    }

    const stepIndices = Array.from(steps.keys()).sort((a, b) => a - b);
    for (const idx of stepIndices) {
      const st = steps.get(idx);
      if (!st || st.consumed || !st.usage?.hasUsageData) continue;
      recordTurn(st.tsMs, resolveModelName('', '', st.usage.modelEnum || st.fallbackEnum), '', st.usage);
    }

    result.buckets = Array.from(buckets.values()).sort((a, b) =>
      (a.day !== b.day ? a.day.localeCompare(b.day)
        : (a.model !== b.model ? a.model.localeCompare(b.model) : (a.rm || '').localeCompare(b.rm || ''))));
  } finally {
    try { db.close(); } catch {}
  }
  return { ok: true, entry: result };
}

function getConversationTurns(sessionId, limit = 12) {
  const id = String(sessionId || '').trim();
  if (!CONV_ID_RE.test(id)) throw new Error('Invalid conversation ID');
  const dbPath = path.join(AG_DIR, 'conversations', `${id}.db`);
  const db = openReadOnlySqlite(dbPath);
  if (!db) return [];
  try {
    let createdAtMs = 0;
    try {
      const r0 = db.prepare('SELECT metadata FROM steps WHERE idx = 0').get();
      if (r0?.metadata) createdAtMs = parseStepMetadataProto(r0.metadata).timestampMs;
    } catch {}

    const steps = new Map();
    try {
      for (const r of db.prepare('SELECT idx, metadata FROM steps WHERE step_type = 15 ORDER BY idx ASC').all()) {
        if (!r?.metadata) continue;
        const p = parseStepMetadataProto(r.metadata);
        steps.set(r.idx, { tsMs: p.timestampMs, usage: p.usage, fallbackEnum: p.fallbackModelEnum, consumed: false });
      }
    } catch {}

    const turns = [];
    // Order by source step across both tables before assigning display indices.
    let stepIndex = 0;
    const pushTurn = (tsMs, model, responseModel, u) => {
      if (!u?.hasUsageData) return;
      const totalIn = u.input + u.cacheRead + u.cacheWrite;
      const turn = {
        index: stepIndex,
        timestampMs: tsMs || createdAtMs,
        model,
        input: u.input,
        thinking: u.thinking,
        output: u.output,
        cacheRead: u.cacheRead,
        cacheWrite: u.cacheWrite,
        total: u.total,
        cacheRate: totalIn > 0 ? u.cacheRead / totalIn : -1,
      };
      if (responseModel) turn.responseModel = responseModel;
      turns.push(turn);
    };

    try {
      for (const r of db.prepare('SELECT data FROM gen_metadata ORDER BY rowid ASC').all()) {
        if (!r?.data) continue;
        const gm = parseGenMetadataProto(r.data);
        let tsMs = 0, stepFallback = 0;
        for (const idx of gm.stepIndices) {
          const st = steps.get(idx);
          if (st) {
            if (!tsMs && st.tsMs > 0) tsMs = st.tsMs;
            if (!stepFallback && st.fallbackEnum > 0) stepFallback = st.fallbackEnum;
          }
        }
        const rm = formatResponseModel(gm.responseModel);
        if (gm.usage?.hasUsageData) {
          const model = resolveModelName(gm.responseModel, gm.modelEnumPlaceholder, gm.modelEnumNumeric || gm.usage.modelEnum || stepFallback);
          stepIndex = gm.stepIndices[0] ?? stepIndex;
          pushTurn(tsMs, model, rm, gm.usage);
          for (const idx of gm.stepIndices) { const st = steps.get(idx); if (st) st.consumed = true; }
        } else {
          for (const idx of gm.stepIndices) {
            const st = steps.get(idx);
            if (st && !st.consumed && st.usage?.hasUsageData) {
              const model = resolveModelName(gm.responseModel, gm.modelEnumPlaceholder, gm.modelEnumNumeric || st.usage.modelEnum || st.fallbackEnum);
              stepIndex = idx;
              pushTurn(st.tsMs, model, rm, st.usage);
              st.consumed = true;
            }
          }
        }
      }
    } catch {}

    for (const [idx, st] of steps) {
      stepIndex = idx;
      if (!st || st.consumed || !st.usage?.hasUsageData) continue;
      pushTurn(st.tsMs, resolveModelName('', '', st.usage.modelEnum || st.fallbackEnum), '', st.usage);
    }

    turns.sort((a, b) => a.index - b.index);
    turns.forEach((turn, i) => { turn.index = i + 1; });
    return turns.slice(-Math.max(1, Math.min(50, limit)));
  } finally {
    try { db.close(); } catch {}
  }
}

function loadUsageDiskCache() {
  try {
    const parsed = JSON.parse(fs.readFileSync(USAGE_CACHE_PATH, 'utf8'));
    if (parsed?.version === 4 && parsed.entries && typeof parsed.entries === 'object') return parsed.entries;
  } catch {}
  return {};
}

// Approximate public API pricing ($ per 1M tokens) for equivalent cost estimation.
function modelPricePer1M(modelName) {
  const m = String(modelName || '').toLowerCase();
  if (m.includes('opus')) return { in: 15, out: 75, cacheRead: 1.5, cacheWrite: 18.75 };
  if (m.includes('sonnet')) return { in: 3, out: 15, cacheRead: 0.3, cacheWrite: 3.75 };
  if (m.includes('haiku')) return { in: 0.8, out: 4, cacheRead: 0.08, cacheWrite: 1.0 };
  if (m.includes('flash') && m.includes('lite')) return { in: 0.1, out: 0.4, cacheRead: 0.025, cacheWrite: 0.1 };
  if (m.includes('flash') || m.includes('worker')) return { in: 0.3, out: 2.5, cacheRead: 0.075, cacheWrite: 0.3 };
  if (m.includes('gemini') || m.includes('orchestrator')) return { in: 1.25, out: 10, cacheRead: 0.31, cacheWrite: 1.25 };
  if (m.includes('gpt-5') || m.includes('o3') || m.includes('o4')) return { in: 2.5, out: 10, cacheRead: 0.625, cacheWrite: 2.5 };
  if (m.includes('gpt')) return { in: 2, out: 8, cacheRead: 0.5, cacheWrite: 2 };
  return { in: 1.5, out: 6, cacheRead: 0.3, cacheWrite: 1.5 };
}

function estimateCostUsd(modelName, t) {
  const p = modelPricePer1M(modelName);
  const inputCost = ((t.input || 0) / 1e6) * p.in;
  const outputCost = (((t.output || 0) + (t.thinking || 0)) / 1e6) * p.out;
  const crCost = ((t.cacheRead || 0) / 1e6) * p.cacheRead;
  const cwCost = ((t.cacheWrite || 0) / 1e6) * p.cacheWrite;
  return inputCost + outputCost + crCost + cwCost;
}

function analyzeCacheAlerts(conversations, startDay = '') {
  if (!DatabaseSync || !conversations.length) return [];
  const alerts = [];
  const candidates = conversations.filter(c => !c.isSubagent && c.turns >= 4).slice(0, 14);
  for (const c of candidates) {
    const totalIn = (c.input || 0) + (c.cacheRead || 0) + (c.cacheWrite || 0);
    if (totalIn < 40000) continue;
    const avgCacheRate = c.cacheRead / totalIn;
    const issues = [];
    if (avgCacheRate < 0.42) issues.push('low_cache');

    let switches = 0;
    let drops = 0;
    try {
      const turns = getConversationTurns(c.id, 14);
      let prevModel = '', prevRate = -1, prevIn = 0;
      for (const t of turns) {
        if (startDay && t.timestampMs > 0 && formatLocalDay(t.timestampMs) < startDay) continue;
        const tIn = (t.input || 0) + (t.cacheRead || 0) + (t.cacheWrite || 0);
        const switched = Boolean(prevModel && t.model !== prevModel);
        if (switched) switches++;
        const compacted = prevIn >= 30000 && tIn > 0 && tIn <= prevIn * 0.65;
        if (!compacted && prevRate >= 0.65 && t.cacheRate >= 0 && t.cacheRate < 0.25) drops++;
        prevModel = t.model;
        if (t.cacheRate >= 0) prevRate = t.cacheRate;
        if (tIn > 0) prevIn = tIn;
      }
    } catch {}
    if (drops >= 1) issues.push('cache_drop');
    if (switches >= 2) issues.push('model_switch');
    if (issues.length) {
      alerts.push({
        id: c.id,
        title: c.title,
        workspace: c.workspace,
        turns: c.turns,
        total: c.total,
        avgCacheRate,
        drops,
        switches,
        issues,
      });
    }
    if (alerts.length >= 6) break;
  }
  return alerts;
}

function queryUsageDashboard(rangeKey = '30d', forceRefresh = false) {
  const validRanges = new Set(['today', '7d', '30d', 'month', 'all']);
  const range = validRanges.has(rangeKey) ? rangeKey : '30d';
  const startMs = Date.now();
  const metas = readConversationSummaries();
  const entries = loadUsageDiskCache();
  const convDir = path.join(AG_DIR, 'conversations');

  let scannedCount = 0, cachedCount = 0, dirty = false;
  const present = new Set();

  if (DatabaseSync && fs.existsSync(convDir)) {
    for (const ent of fs.readdirSync(convDir, { withFileTypes: true })) {
      if (!ent.isFile() || !ent.name.endsWith('.db')) continue;
      const id = ent.name.slice(0, -3);
      if (!CONV_ID_RE.test(id)) continue;
      present.add(id);
      const dbPath = path.join(convDir, ent.name);
      const walPath = dbPath + '-wal';
      let dbSt, walSt = null;
      try { dbSt = fs.statSync(dbPath); } catch { continue; }
      try { walSt = fs.statSync(walPath); } catch {}
      const fp = {
        dbSize: dbSt.size,
        dbMtimeMs: Math.floor(dbSt.mtimeMs),
        walSize: walSt ? walSt.size : 0,
        walMtimeMs: walSt ? Math.floor(walSt.mtimeMs) : 0,
      };
      const prev = entries[id];
      if (!forceRefresh && prev?.fp &&
          prev.fp.dbSize === fp.dbSize && prev.fp.dbMtimeMs === fp.dbMtimeMs &&
          prev.fp.walSize === fp.walSize && prev.fp.walMtimeMs === fp.walMtimeMs) {
        cachedCount++;
        continue;
      }
      const scanned = scanConversationDb(dbPath, fp, metas.get(id)?.lastActiveMs || 0);
      if (!scanned.ok) continue;
      entries[id] = scanned.entry;
      scannedCount++;
      dirty = true;
    }
  }

  if (DatabaseSync) {
    for (const id of Object.keys(entries)) {
      if (!present.has(id)) { delete entries[id]; dirty = true; }
    }
    if (dirty) {
      try { writeJsonAtomic(USAGE_CACHE_PATH, { version: 4, entries }); } catch {}
    }
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let trendStartDate = null;
  if (range === 'today') trendStartDate = new Date(today.getTime());
  else if (range === '7d') trendStartDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6);
  else if (range === '30d') trendStartDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29);
  else if (range === 'month') trendStartDate = new Date(today.getFullYear(), today.getMonth(), 1);
  const startDay = trendStartDate ? formatLocalDay(trendStartDate.getTime()) : '';

  const summary = { ...emptyTotals(), conversations: 0, estimatedCostUsd: 0 };
  const activityByDay = new Map();
  const trendMap = new Map();
  const modelMap = new Map();
  const workspaceMap = new Map();
  const conversations = [];
  let earliestTrendDay = '';

  // Process conversations in deterministic chronological order so an original
  // conversation retains ownership of shared message_ids over any later fork.
  const orderedIDs = Object.keys(entries).sort((a, b) => {
    const ea = entries[a];
    const eb = entries[b];
    const ta = (ea?.createdAtMs || ea?.lastActiveMs || 0);
    const tb = (eb?.createdAtMs || eb?.lastActiveMs || 0);
    if (ta !== tb) return ta - tb;
    return a < b ? -1 : a > b ? 1 : 0;
  });

  const addRespModel = (target, rm, b) => {
    if (!rm) return;
    let acc = target.respMap.get(rm);
    if (!acc) { acc = { id: rm, turns: 0, total: 0 }; target.respMap.set(rm, acc); }
    acc.turns += b.turns || 0;
    acc.total += b.total || 0;
  };
  const finalizeModels = (map) => Array.from(map.values()).map(({ respMap, ...m }) => {
    const item = { ...m, estimatedCostUsd: Math.round(m.estimatedCostUsd * 100) / 100 };
    if (respMap && respMap.size > 0) {
      item.responseModels = Array.from(respMap.values()).sort((a, b) =>
        (b.turns - a.turns) || (b.total - a.total) || a.id.localeCompare(b.id));
    }
    return item;
  }).sort((a, b) => b.total - a.total);

  const seenMsgIDs = new Set();
  for (const id of orderedIDs) {
    const entry = entries[id];
    const convTotals = emptyTotals();
    const convModels = new Map();
    let convCostUsd = 0;
    const fold = (b) => {
      let act = activityByDay.get(b.day);
      if (!act) { act = { date: b.day, total: 0, turns: 0 }; activityByDay.set(b.day, act); }
      act.total += b.total || 0;
      act.turns += b.turns || 0;

      if (startDay && b.day < startDay) return;
      if (!earliestTrendDay || b.day < earliestTrendDay) earliestTrendDay = b.day;
      const bucketCost = estimateCostUsd(b.model, b);
      convCostUsd += bucketCost;
      addTotals(convTotals, b);
      let dayAgg = trendMap.get(b.day);
      if (!dayAgg) { dayAgg = { date: b.day, ...emptyTotals() }; trendMap.set(b.day, dayAgg); }
      addTotals(dayAgg, b);
      let mAgg = modelMap.get(b.model);
      if (!mAgg) { mAgg = { model: b.model, ...emptyTotals(), estimatedCostUsd: 0, respMap: new Map() }; modelMap.set(b.model, mAgg); }
      addTotals(mAgg, b);
      mAgg.estimatedCostUsd += bucketCost;
      addRespModel(mAgg, b.rm || '', b);
      let cm = convModels.get(b.model);
      if (!cm) { cm = { model: b.model, ...emptyTotals(), estimatedCostUsd: 0, respMap: new Map() }; convModels.set(b.model, cm); }
      addTotals(cm, b);
      cm.estimatedCostUsd += bucketCost;
      addRespModel(cm, b.rm || '', b);
    };
    for (const b of entry.buckets || []) {
      fold(b);
    }
    for (const t of entry.exactTurns || []) {
      if (t?.msgId) {
        if (seenMsgIDs.has(t.msgId)) continue;
        seenMsgIDs.add(t.msgId);
      }
      fold(t);
    }
    if (convTotals.turns === 0) continue;
    summary.conversations++;
    summary.estimatedCostUsd += convCostUsd;
    addTotals(summary, convTotals);
    const meta = metas.get(id) || { title: '', workspace: '', lastActiveMs: 0, isSubagent: false, agentName: '' };
    const wsKey = meta.workspace || '';
    let wAgg = workspaceMap.get(wsKey);
    if (!wAgg) { wAgg = { workspace: wsKey, conversations: 0, ...emptyTotals(), estimatedCostUsd: 0 }; workspaceMap.set(wsKey, wAgg); }
    wAgg.conversations++;
    wAgg.estimatedCostUsd += convCostUsd;
    addTotals(wAgg, convTotals);

    conversations.push({
      id,
      title: meta.title || id.slice(0, 8),
      workspace: meta.workspace,
      lastActiveMs: Math.max(meta.lastActiveMs || 0, entry.lastActiveMs || 0),
      isSubagent: meta.isSubagent,
      agentName: meta.agentName,
      estimatedCostUsd: Math.round(convCostUsd * 100) / 100,
      ...convTotals,
      models: finalizeModels(convModels),
    });
  }

  summary.estimatedCostUsd = Math.round(summary.estimatedCostUsd * 100) / 100;
  conversations.sort((a, b) => (b.lastActiveMs - a.lastActiveMs) || (b.total - a.total));
  const models = finalizeModels(modelMap);
  const workspaces = Array.from(workspaceMap.values())
    .map(w => ({ ...w, estimatedCostUsd: Math.round(w.estimatedCostUsd * 100) / 100 }))
    .sort((a, b) => b.total - a.total);
  const cacheAlerts = analyzeCacheAlerts(conversations, startDay);

  // Build calendar-year activity grid (Jan 1 to Dec 31 of current year, Sunday-Saturday weeks).
  const yearStart = new Date(today.getFullYear(), 0, 1);
  const yearEnd = new Date(today.getFullYear(), 11, 31);
  const gridStart = new Date(yearStart.getFullYear(), yearStart.getMonth(), yearStart.getDate() - yearStart.getDay());
  const gridEnd = new Date(yearEnd.getFullYear(), yearEnd.getMonth(), yearEnd.getDate() + (6 - yearEnd.getDay()));
  const activity = [];
  for (let d = new Date(gridStart.getTime()); d <= gridEnd; d.setDate(d.getDate() + 1)) {
    if (d.getFullYear() !== today.getFullYear()) {
      activity.push({ date: '', total: 0, turns: 0 });
      continue;
    }
    const key = formatLocalDay(d.getTime());
    activity.push(activityByDay.get(key) || { date: key, total: 0, turns: 0 });
  }

  // Build continuous daily trend series for the selected range.
  let seriesStart = trendStartDate;
  if (!seriesStart) {
    seriesStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29);
    if (earliestTrendDay) {
      const parts = earliestTrendDay.split('-').map(Number);
      if (parts.length === 3 && parts.every(Number.isFinite)) {
        seriesStart = new Date(parts[0], parts[1] - 1, parts[2]);
      }
    }
  }
  const trend = [];
  for (let d = new Date(seriesStart.getTime()); d <= today; d.setDate(d.getDate() + 1)) {
    const key = formatLocalDay(d.getTime());
    trend.push(trendMap.get(key) || { date: key, ...emptyTotals() });
  }

  return {
    range,
    sqliteAvailable: Boolean(DatabaseSync),
    summary,
    activity,
    trend,
    models,
    workspaces,
    cacheAlerts,
    conversations: conversations.slice(0, 200),
    meta: { scannedCount, cachedCount, durationMs: Date.now() - startMs },
  };
}

// ---------------------------------------------------------------------------
// MCP tool & resource definitions
// ---------------------------------------------------------------------------

const TOOLS = [
  {
    name: 'open_regravity',
    title: 'Regravity',
    description: 'Open the interactive Regravity panel (sessions, token usage, network check, and features).',
    inputSchema: {
      type: 'object',
      properties: {
        tab: { type: 'string', enum: ['sessions', 'import', 'usage', 'network', 'features'], description: 'Initial view tab (defaults to sessions).' },
        range: { type: 'string', enum: ['today', '7d', '30d', 'month', 'all'], description: 'Initial usage range (defaults to 30d).' },
        query: { type: 'string', description: 'Optional initial search query.' },
      },
    },
    _meta: {
      ui: { resourceUri: APP_URI },
      'com.google.antigravity/ui': {
        entrypoints: [
          { type: 'global', title: 'Regravity' },
          { type: 'aux_pane', title: 'Regravity', hideFloatingComposer: true },
        ],
      },
    },
  },
  {
    name: 'search_sessions',
    title: 'Search local sessions',
    description: 'Search local Antigravity (and opted-in external Codex, Claude Code, Cursor, OpenCode) conversation history read-only by keyword, workspace, or source.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Substring to match in session title, workspace, or transcript.' },
        workspace: { type: 'string', description: 'Optional workspace name or path filter.' },
        source: {
          type: 'string',
          enum: ['all', 'antigravity', 'codex', 'claude-code', 'cursor', 'opencode'],
          description: 'Filter by source tool (default "all" searches Antigravity plus any enabled external sources).',
        },
        limit: { type: 'integer', description: 'Maximum results (default 15, max 50).' },
      },
    },
  },
  {
    name: 'get_session_handoff',
    title: 'Generate session handoff summary',
    description: 'Generate a concise, secret-redacted Markdown handoff summary (chronological user requests, active steps, modified files, recent errors, recent turns, bookmarks) for any Antigravity UUID or external session ID (codex:<id>, claude:<id>, cursor:<id>, opencode:<id>).',
    inputSchema: {
      type: 'object',
      required: ['sessionId'],
      properties: {
        sessionId: { type: 'string', description: 'Antigravity conversation UUID, or external ID such as codex:<id>, claude:<id>, cursor:<id>, or opencode:<id>.' },
      },
    },
  },
  {
    name: 'get_session_messages',
    title: 'Read specific messages from a local session',
    description: 'Read a secret-redacted slice of messages (by offset/limit or keyword query) from any local Antigravity, Codex (codex:<id>), Claude Code (claude:<id>), Cursor (cursor:<id>), or OpenCode (opencode:<id>) session when a handoff summary does not have enough detail.',
    inputSchema: {
      type: 'object',
      required: ['sessionId'],
      properties: {
        sessionId: { type: 'string', description: 'Antigravity UUID, codex:<id>, claude:<id>, cursor:<id>, or opencode:<id>.' },
        query: { type: 'string', description: 'Optional keyword to filter matching messages.' },
        offset: { type: 'integer', description: '0-based message index to start from (default 0; negative values count from the end, e.g. -6 for last 6 messages).' },
        limit: { type: 'integer', description: 'Maximum messages to return (default 8, max 20).' },
      },
    },
  },
  {
    name: 'search_bookmarks',
    title: 'Search saved pins & bookmarks (index first)',
    description: 'Progressive-disclosure index search over Regravity pins/bookmarks across this session, this project, or all of Antigravity. Filter by sessionId, workspace (project), dateFrom/dateTo (YYYY-MM-DD), and keyword query. Returns compact 1-line previews by default; set includeFull=true only for narrowed follow-up reads.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional keyword to match in pin labels, excerpts, session titles, or projects.' },
        sessionId: { type: 'string', description: 'Optional conversation UUID to restrict results to one session.' },
        workspace: { type: 'string', description: 'Optional project/workspace name filter.' },
        dateFrom: { type: 'string', description: 'Optional inclusive start date (YYYY-MM-DD, local time).' },
        dateTo: { type: 'string', description: 'Optional inclusive end date (YYYY-MM-DD, local time).' },
        currentSessionId: { type: 'string', description: 'Optional active conversation UUID used to tag results as [this-session] / [this-project] / [other].' },
        currentWorkspace: { type: 'string', description: 'Optional active project/workspace name used to tag [this-project] results.' },
        includeFull: { type: 'boolean', description: 'Default false (compact index with <=100-char preview). Set true only when fetching full excerpt(s) for a small narrowed set.' },
        limit: { type: 'integer', description: 'Maximum results (default 15, max 50).' },
      },
    },
  },
  {
    name: 'list_session_pins',
    title: 'List pins for a conversation',
    description: 'List all Regravity message pins, excerpts, and custom pins saved for a specific Antigravity conversation ID (including pins not set to auto-inject). Returns compact index lines with date and injectMode (off/once/always); pass includeFull=true only if full excerpts are needed.',
    inputSchema: {
      type: 'object',
      required: ['sessionId'],
      properties: {
        sessionId: { type: 'string', description: 'Conversation UUID (use the current conversation ID or a target session ID).' },
        memoryOnly: { type: 'boolean', description: 'If true, return only pins locked for live sync / post-compact recovery (default false = all pins including non-injected).' },
        includeFull: { type: 'boolean', description: 'Default false (compact <=120-char preview per pin). Set true to include full redacted excerpts.' },
      },
    },
  },
  {
    name: 'save_pin',
    title: 'Save or update a conversation pin',
    description: 'Pin a key constraint, decision, conclusion, or message excerpt to a conversation\'s Regravity bookmark store so it highlights on Antigravity\'s turn navigator rail and survives /compact. Never store secrets or credentials.',
    inputSchema: {
      type: 'object',
      required: ['sessionId', 'excerpt'],
      properties: {
        sessionId: { type: 'string', description: 'Target conversation UUID (can be the current conversation or a main conversation from a side-question).' },
        excerpt: { type: 'string', description: 'Concise constraint, decision, or message excerpt (max 600 chars, secrets auto-redacted).' },
        note: { type: 'string', description: 'Optional short label/title for the pin (e.g. "Auth lock rule").' },
        role: { type: 'string', enum: ['note', 'assistant', 'user'], description: 'Use "note" for a standalone sticky rule (default), or "user"/"assistant" when anchoring to a specific turn.' },
        injectMode: { type: 'string', enum: ['off', 'once', 'always'], description: 'Context injection mode: "off" (bookmark only), "once" (inject on next turn then auto-reset to off), or "always" (inject every turn and survive /compact; default when pinning constraints via save_pin).' },
        pinnedToMemory: { type: 'boolean', description: 'Legacy alias for injectMode ("always" when true, "off" when false). Prefer injectMode.' },
        turnOrdinal: { type: 'integer', description: 'Optional 1-based conversation turn number to light up on the left turn-navigator rail.' },
        stepIndex: { type: 'integer', description: 'Optional step index if anchoring to a specific transcript step.' },
        id: { type: 'string', description: 'Optional existing pin ID to update in place.' },
        sessionTitle: { type: 'string', description: 'Optional human-readable conversation title.' },
        workspace: { type: 'string', description: 'Optional workspace name or path.' },
      },
    },
  },
  {
    name: 'remove_pin',
    title: 'Remove a saved conversation pin',
    description: 'Delete an obsolete or superseded pin/bookmark by its ID (obtain IDs from list_session_pins or search_bookmarks).',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', description: 'Pin/bookmark ID to remove.' },
      },
    },
  },
  {
    name: 'search_notes',
    title: 'Search local Regravity notes (index first)',
    description: 'Progressive-disclosure index search over standalone local Regravity notes by keyword, project/workspace, source sessionId, or date range (dateFrom/dateTo). Returns compact metadata + short preview only; call get_note(id) to read a specific note in full.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional substring to match in title, content, session title, session ID, or workspace.' },
        workspace: { type: 'string', description: 'Optional project/workspace filter.' },
        sessionId: { type: 'string', description: 'Optional source conversation UUID filter.' },
        dateFrom: { type: 'string', description: 'Optional inclusive start date (YYYY-MM-DD, local time).' },
        dateTo: { type: 'string', description: 'Optional inclusive end date (YYYY-MM-DD, local time).' },
        currentSessionId: { type: 'string', description: 'Optional active conversation UUID used to tag [this-session] / [this-project] / [other].' },
        currentWorkspace: { type: 'string', description: 'Optional active project/workspace used to tag [this-project] results.' },
        limit: { type: 'integer', description: 'Maximum results (default 15, max 50).' },
      },
    },
  },
  {
    name: 'get_note',
    title: 'Read a single local Regravity note in full',
    description: 'Fetch the full secret-redacted Markdown body and metadata for one local Regravity note by ID (obtained from search_notes).',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', description: 'Note ID returned by search_notes.' },
      },
    },
  },
  {
    name: 'save_note',
    title: 'Save or update a local Regravity note',
    description: 'Create or update a persistent local note stored in Regravity (with optional title, project/workspace, source sessionId, and sessionTitle). Secrets are auto-redacted.',
    inputSchema: {
      type: 'object',
      required: ['content'],
      properties: {
        id: { type: 'string', description: 'Optional existing note ID to update in place.' },
        title: { type: 'string', description: 'Optional short note title (auto-derived from first line if omitted).' },
        content: { type: 'string', description: 'Markdown note body (max 16000 chars).' },
        workspace: { type: 'string', description: 'Optional project/workspace name.' },
        sessionId: { type: 'string', description: 'Optional source conversation UUID.' },
        sessionTitle: { type: 'string', description: 'Optional source conversation title.' },
      },
    },
  },
  {
    name: 'delete_note',
    title: 'Delete a local Regravity note',
    description: 'Delete a saved local Regravity note by its ID (obtain IDs from search_notes).',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', description: 'Note ID to delete.' },
      },
    },
  },
  {
    name: 'get_usage_summary',
    title: 'Summarize local token usage',
    description: 'Summarize Antigravity token totals, cache hit rate, estimated API equivalent cost, and model/workspace breakdown for a time range.',
    inputSchema: {
      type: 'object',
      properties: {
        range: { type: 'string', enum: ['today', '7d', '30d', 'month', 'all'], description: 'Time range (default 30d).' },
      },
    },
  },
  {
    name: 'run_network_check',
    title: 'Run AI network connectivity check',
    description: 'Check connectivity, region availability, and latency for Google/Antigravity, OpenAI, Anthropic, GitHub, and web exits. Returns a secret-redacted diagnostic report.',
    inputSchema: {
      type: 'object',
      properties: {
        mode: { type: 'string', enum: ['full', 'minimal'], description: 'full (core, model APIs, web exits, DNS and reference checks) or minimal (AI & core).' },
        customProxy: { type: 'string', description: 'Optional HTTP, HTTPS or SOCKS5 proxy URL.' },
      },
    },
  },
  // App-only tools (invisible to the model; called by app.html via app.callServerTool)
  {
    name: 'app_list_sessions',
    description: 'App-only: list local sessions.',
    inputSchema: { type: 'object', properties: { query: { type: 'string' }, workspace: { type: 'string' }, archiveFilter: { type: 'string' }, sortBy: { type: 'string', enum: ['recent', 'oldest', 'size', 'messages', 'workspace'] }, includeSubagents: { type: 'boolean' } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_recycle_sessions',
    description: 'App-only: move specified Antigravity session artifacts to the OS Trash / Recycle Bin.',
    inputSchema: { type: 'object', required: ['sessionIds'], properties: { sessionIds: { type: 'array', items: { type: 'string' } } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_list_external_sessions',
    description: 'App-only: list local Codex, Claude Code, Cursor, and OpenCode external sessions read-only.',
    inputSchema: { type: 'object', properties: { query: { type: 'string' }, workspace: { type: 'string' }, source: { type: 'string' }, sortBy: { type: 'string' }, includeCodexArchived: { type: 'boolean' } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_get_session_detail',
    description: 'App-only: read session detail.',
    inputSchema: { type: 'object', required: ['sessionId'], properties: { sessionId: { type: 'string' } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_get_session_markdown',
    description: 'App-only: export session Markdown.',
    inputSchema: { type: 'object', required: ['sessionId'], properties: { sessionId: { type: 'string' }, includeTools: { type: 'boolean' }, includeThinking: { type: 'boolean' } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_export_session_markdown',
    description: 'App-only: save session Markdown file to local Downloads folder.',
    inputSchema: { type: 'object', required: ['sessionId'], properties: { sessionId: { type: 'string' }, includeTools: { type: 'boolean' }, includeThinking: { type: 'boolean' } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_write_clipboard',
    description: 'App-only: write plain text to system clipboard when sandboxed iframe clipboard is unavailable.',
    inputSchema: { type: 'object', required: ['text'], properties: { text: { type: 'string' } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_get_session_handoff',
    description: 'App-only: build handoff summary.',
    inputSchema: { type: 'object', required: ['sessionId'], properties: { sessionId: { type: 'string' } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_list_bookmarks',
    description: 'App-only: list bookmarks.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        injectMode: { type: 'string', enum: ['all', 'active', 'off', 'once', 'always'] },
        memoryOnly: { type: 'boolean' },
      },
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_save_bookmark',
    description: 'App-only: save or update bookmark.',
    inputSchema: { type: 'object', required: ['sessionId'], properties: { id: { type: 'string' }, sessionId: { type: 'string' }, sessionTitle: { type: 'string' }, workspace: { type: 'string' }, stepIndex: { type: 'integer' }, role: { type: 'string' }, excerpt: { type: 'string' }, note: { type: 'string' }, injectMode: { type: 'string', enum: ['off', 'once', 'always'] }, pinnedToMemory: { type: 'boolean' } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_delete_bookmark',
    description: 'App-only: delete bookmark.',
    inputSchema: { type: 'object', required: ['id'], properties: { id: { type: 'string' } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_convert_bookmark_to_note',
    description: 'App-only: convert a saved bookmark/pin into a persistent local note.',
    inputSchema: { type: 'object', required: ['id'], properties: { id: { type: 'string' }, title: { type: 'string' }, workspace: { type: 'string' } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_list_notes',
    description: 'App-only: list local notes.',
    inputSchema: { type: 'object', properties: { query: { type: 'string' }, workspace: { type: 'string' }, sessionId: { type: 'string' } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_save_note',
    description: 'App-only: create or update local note.',
    inputSchema: { type: 'object', properties: { id: { type: 'string' }, title: { type: 'string' }, content: { type: 'string' }, workspace: { type: 'string' }, sessionId: { type: 'string' }, sessionTitle: { type: 'string' }, sourcePinId: { type: 'string' } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_delete_note',
    description: 'App-only: delete local note.',
    inputSchema: { type: 'object', required: ['id'], properties: { id: { type: 'string' } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_get_usage_dashboard',
    description: 'App-only: read usage dashboard.',
    inputSchema: { type: 'object', properties: { range: { type: 'string' }, forceRefresh: { type: 'boolean' } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_get_conversation_turns',
    description: 'App-only: read per-turn token & cache breakdown.',
    inputSchema: { type: 'object', required: ['sessionId'], properties: { sessionId: { type: 'string' } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_get_settings',
    description: 'App-only: read Regravity plugin settings.',
    inputSchema: { type: 'object', properties: {} },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_set_settings',
    description: 'App-only: update Regravity plugin settings.',
    inputSchema: {
      type: 'object',
      properties: {
        memoryAidEnabled: { type: 'boolean' },
        guardDangerousCommands: { type: 'boolean' },
        guardSensitiveFiles: { type: 'boolean' },
        externalSessionsEnabled: { type: 'boolean' },
        externalSources: {
          type: 'object',
          properties: {
            codex: { type: 'boolean' },
            claudeCode: { type: 'boolean' },
            cursor: { type: 'boolean' },
            opencode: { type: 'boolean' },
          },
        },
      },
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_get_network_env',
    description: 'App-only: detect local system/env proxy configuration.',
    inputSchema: { type: 'object', properties: { customProxy: { type: 'string' } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_run_network_check',
    description: 'App-only: run network connectivity diagnostics.',
    inputSchema: { type: 'object', properties: { mode: { type: 'string', enum: ['full', 'privacy'] }, customProxy: { type: 'string' } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_retest_network_service',
    description: 'App-only: retest a single network probe.',
    inputSchema: { type: 'object', required: ['probeId'], properties: { probeId: { type: 'string' }, customProxy: { type: 'string' } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_get_custom_services',
    description: 'App-only: list plugin-scoped custom network probe endpoints.',
    inputSchema: { type: 'object', properties: {} },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_save_custom_services',
    description: 'App-only: save plugin-scoped custom network probe endpoints.',
    inputSchema: {
      type: 'object',
      required: ['customServices'],
      properties: {
        customServices: {
          type: 'array',
          items: {
            type: 'object',
            required: ['url'],
            properties: {
              name: { type: 'string' },
              url: { type: 'string' },
            },
          },
        },
      },
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_run_speed_stage',
    description: 'App-only: run a single stage (latency, download, upload) of the on-demand speed test.',
    inputSchema: { type: 'object', required: ['stage'], properties: { stage: { type: 'string', enum: ['latency', 'download', 'upload'] }, customProxy: { type: 'string' }, runId: { type: 'string' } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_cancel_speed_stage',
    description: 'App-only: abort an active speed test stage transfer immediately.',
    inputSchema: { type: 'object', properties: { runId: { type: 'string' } } },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_get_diagnostics',
    description: 'App-only: inspect local environment and plugin storage.',
    inputSchema: { type: 'object', properties: {} },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_clear_usage_cache',
    description: 'App-only: clear incremental usage cache in PLUGIN_DATA.',
    inputSchema: { type: 'object', properties: {} },
    _meta: { ui: { visibility: ['app'] } },
  },
];

function toolResult(text, structured) {
  const res = { content: [{ type: 'text', text }] };
  if (structured !== undefined) res.structuredContent = structured;
  return res;
}

function formatBytesShort(bytes) {
  const n = Number(bytes || 0);
  if (!Number.isFinite(n) || n <= 0) return '0 B';
  if (n >= 1048576) return `${(n / 1048576).toFixed(1)} MB`;
  if (n >= 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${Math.round(n)} B`;
}

function redactSessionForModel(s) {
  return {
    ...s,
    title: redactSecrets(s.title),
    workspace: redactSecrets(s.workspace),
    snippet: s.snippet ? redactSecrets(s.snippet) : '',
  };
}

function redactBookmarkForModel(b) {
  return {
    ...b,
    sessionTitle: b.sessionTitle ? redactSecrets(b.sessionTitle) : '',
    workspace: b.workspace ? redactSecrets(b.workspace) : '',
    note: b.note ? redactSecrets(b.note) : '',
    excerpt: b.excerpt ? redactSecrets(b.excerpt) : '',
  };
}

function parseDateBoundMs(raw, endOfDay = false) {
  const s = String(raw || '').trim();
  if (!s) return null;
  const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (ymd) {
    const d = new Date(
      Number(ymd[1]),
      Number(ymd[2]) - 1,
      Number(ymd[3]),
      endOfDay ? 23 : 0,
      endOfDay ? 59 : 0,
      endOfDay ? 59 : 0,
      endOfDay ? 999 : 0,
    );
    return Number.isNaN(d.getTime()) ? null : d.getTime();
  }
  const parsed = Date.parse(s);
  return Number.isNaN(parsed) ? null : parsed;
}

function formatOptionalDateTime(ms) {
  const n = Number(ms || 0);
  if (!n) return '';
  return formatLocalDateTime(n);
}

function resolveInjectModeValue(bm) {
  if (!bm || typeof bm !== 'object') return 'off';
  const raw = String(bm.injectMode || '').trim().toLowerCase();
  if (raw === 'always' || raw === 'once' || raw === 'off') return raw;
  return bm.pinnedToMemory === true ? 'always' : 'off';
}

function classifyScope(item, curSid, curWs) {
  if (!curSid && !curWs) return '';
  const itemSid = String(item?.sessionId || '').trim().toLowerCase();
  if (curSid && itemSid && itemSid === curSid) return 'this-session';
  const itemWs = String(item?.workspace || '').trim().toLowerCase();
  if (curWs && itemWs && (itemWs === curWs || itemWs.includes(curWs) || curWs.includes(itemWs))) {
    return 'this-project';
  }
  return 'other';
}

const activeSpeedControllers = new Map();

function formatNoteResourceMarkdown(note) {
  const safe = redactNoteForModel(note);
  const dt = formatOptionalDateTime(safe.updatedAtMs || safe.createdAtMs);
  const meta = [
    `id:\`${safe.id}\``,
    dt,
    safe.workspace ? `project:${safe.workspace}` : '',
    safe.sessionTitle ? `session:${safe.sessionTitle}` : '',
    safe.sessionId ? `\`${safe.sessionId}\`` : '',
  ].filter(Boolean).join(' · ');
  return `# ${safe.title || 'Untitled'}\n_${meta}_\n\n${safe.content || ''}\n`;
}

async function handleToolCall(name, args = {}) {
  switch (name) {
    case 'open_regravity': {
      const tab = ['sessions', 'import', 'usage', 'network', 'features'].includes(args.tab) ? args.tab : 'sessions';
      const range = ['today', '7d', '30d', 'month', 'all'].includes(args.range) ? args.range : '30d';
      const query = String(args.query || '');
      const rawInitial = tab === 'sessions' ? listSessions({ query, limit: 150 }) : null;
      const initialSessions = rawInitial
        ? {
            ...rawInitial,
            sessions: rawInitial.sessions.map(redactSessionForModel),
            workspaces: Array.isArray(rawInitial.workspaces) ? rawInitial.workspaces.map(redactSecrets) : rawInitial.workspaces,
          }
        : null;
      const settings = getSettingsPayload();
      return toolResult(
        initialSessions
          ? `Opened Regravity (${initialSessions.totalCount} local sessions available).`
          : `Opened Regravity (${tab}).`,
        { tab, range, query, initialSessions, settings },
      );
    }
    case 'search_sessions': {
      const limit = Math.max(1, Math.min(50, Number(args.limit) || 15));
      const source = ['all', 'antigravity', 'codex', 'claude-code', 'cursor', 'opencode'].includes(args.source) ? args.source : 'all';
      const wantAg = source === 'all' || source === 'antigravity';
      const wantExt = source !== 'antigravity';

      let agRes = { totalCount: 0, sessions: [] };
      if (wantAg) {
        agRes = listSessions({ query: args.query || '', workspace: args.workspace || '', limit });
      }
      const agSessions = agRes.sessions.map(s => ({ ...redactSessionForModel(s), source: 'antigravity' }));

      let extSessions = [];
      if (wantExt) {
        const extCfg = resolveExternalSessionConfig();
        extSessions = listExternalSessions({
          ...extCfg,
          source: source === 'all' ? 'all' : source,
          query: args.query || '',
          workspace: args.workspace || '',
          limit,
        }).map(redactSessionForModel);
      }

      const merged = [...agSessions, ...extSessions]
        .sort((a, b) => (b.lastActiveMs - a.lastActiveMs) || (b.sizeBytes - a.sizeBytes))
        .slice(0, limit);

      const lines = merged.map(s => {
        const metaParts = [];
        if (s.source && s.source !== 'antigravity') {
          metaParts.push(`[${formatSourceLabel(s.source)}]`);
        }
        metaParts.push(s.workspace || 'no workspace');
        if (s.messageCount > 0) metaParts.push(`${s.messageCount} msgs`);
        else if (s.sizeBytes > 0) metaParts.push(formatBytesShort(s.sizeBytes));
        if (s.lastActiveMs > 0) metaParts.push(new Date(s.lastActiveMs).toISOString().slice(0, 10));
        return `- ${s.title} (\`${s.id}\`) · ${metaParts.join(' · ')}${s.snippet ? ` — ${s.snippet}` : ''}`;
      });
      return toolResult(
        lines.length ? lines.join('\n') : 'No matching sessions found.',
        { ...agRes, totalCount: agRes.totalCount + extSessions.length, source, sessions: merged },
      );
    }
    case 'search_bookmarks': {
      const q = String(args.query || '').trim().toLowerCase();
      const filterSid = String(args.sessionId || '').trim().toLowerCase();
      const filterWs = String(args.workspace || '').trim().toLowerCase();
      const fromMs = parseDateBoundMs(args.dateFrom, false);
      const toMs = parseDateBoundMs(args.dateTo, true);
      const curSid = String(args.currentSessionId || filterSid || '').trim().toLowerCase();
      const curWs = String(args.currentWorkspace || filterWs || '').trim().toLowerCase();
      const includeFull = Boolean(args.includeFull);
      const limit = Math.max(1, Math.min(50, Number(args.limit) || 15));

      const allMatched = loadBookmarks()
        .filter(b => {
          if (!b || typeof b !== 'object') return false;
          if (filterSid && String(b.sessionId || '').trim().toLowerCase() !== filterSid) return false;
          if (filterWs && !String(b.workspace || '').toLowerCase().includes(filterWs)) return false;
          const ts = Number(b.updatedAtMs || b.createdAtMs || 0);
          if (fromMs !== null && (!ts || ts < fromMs)) return false;
          if (toMs !== null && (!ts || ts > toMs)) return false;
          if (q) {
            const hay = `${b.note || ''}\n${b.excerpt || ''}\n${b.sessionTitle || ''}\n${b.sessionId || ''}\n${b.workspace || ''}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        })
        .sort((a, b) => (b.updatedAtMs || b.createdAtMs || 0) - (a.updatedAtMs || a.createdAtMs || 0));

      const totalMatched = allMatched.length;
      const sliced = allMatched.slice(0, limit).map(b => {
        const safe = redactBookmarkForModel(b);
        const scope = classifyScope(safe, curSid, curWs);
        const injectMode = resolveInjectModeValue(safe);
        const date = formatOptionalDateTime(safe.updatedAtMs || safe.createdAtMs);
        const preview = truncateText(String(safe.excerpt || '').replace(/\s+/g, ' ').trim(), 100);
        if (includeFull) {
          return { ...safe, scope, injectMode, date, preview };
        }
        return {
          id: safe.id,
          scope,
          date,
          injectMode,
          role: safe.role,
          sessionId: safe.sessionId,
          sessionTitle: safe.sessionTitle,
          workspace: safe.workspace,
          note: safe.note,
          preview,
          updatedAtMs: safe.updatedAtMs,
          createdAtMs: safe.createdAtMs,
        };
      });

      const lines = sliced.map(b => {
        const meta = [
          b.scope ? `[${b.scope}]` : '',
          b.date,
          `id:\`${b.id}\``,
          `inject:${b.injectMode}`,
          b.workspace ? `project:${b.workspace}` : '',
          `session:${b.sessionTitle || b.sessionId.slice(0, 8)} (\`${b.sessionId}\`)`,
        ].filter(Boolean).join(' · ');
        const body = includeFull
          ? [b.note ? `Label: ${b.note}` : '', b.excerpt || ''].filter(Boolean).join(' — ')
          : [b.note ? `**${b.note}**` : '', b.preview || ''].filter(Boolean).join(': ');
        return `- ${meta}\n  ${body}`;
      });
      const header = totalMatched > sliced.length
        ? `Showing ${sliced.length} of ${totalMatched} matching pins (compact index; narrow by sessionId/workspace/dateFrom/dateTo or set includeFull=true for full text):\n`
        : '';
      return toolResult(lines.length ? header + lines.join('\n') : 'No matching bookmarks found.', {
        totalMatched,
        includeFull,
        bookmarks: sliced,
      });
    }
    case 'list_session_pins': {
      const includeFull = Boolean(args.includeFull);
      const pins = listSessionPins(args.sessionId, Boolean(args.memoryOnly)).map(p => {
        const safe = redactBookmarkForModel(p);
        const injectMode = resolveInjectModeValue(safe);
        const date = formatOptionalDateTime(safe.updatedAtMs || safe.createdAtMs);
        const preview = truncateText(String(safe.excerpt || '').replace(/\s+/g, ' ').trim(), 120);
        return { ...safe, scope: 'this-session', injectMode, date, preview };
      });
      const lines = pins.map(p => {
        const meta = [
          '[this-session]',
          p.date,
          `id:\`${p.id}\``,
          p.role || 'note',
          p.turnOrdinal ? `#${p.turnOrdinal}` : '',
          `inject:${p.injectMode}`,
        ].filter(Boolean).join(' · ');
        const note = (p.note || '').replace(/\s+/g, ' ').trim();
        const text = includeFull ? String(p.excerpt || '').replace(/\s+/g, ' ').trim() : p.preview;
        const body = note && text ? `**${note}**: ${text}` : (note || text);
        return `- (${meta}) ${body}`;
      });
      return toolResult(lines.length ? lines.join('\n') : 'No pins saved for this session.', {
        sessionId: args.sessionId,
        total: pins.length,
        includeFull,
        pins,
      });
    }
    case 'save_pin': {
      const excerpt = String(args.excerpt || '').trim();
      if (!excerpt) throw new Error('excerpt is required');
      const role = ['note', 'assistant', 'user'].includes(args.role) ? args.role : 'note';
      const reqInjectMode = ['off', 'once', 'always'].includes(String(args.injectMode || '').trim().toLowerCase())
        ? String(args.injectMode).trim().toLowerCase()
        : '';
      const hasLegacyBool = typeof args.pinnedToMemory === 'boolean';
      const saved = await saveBookmark({
        ...args,
        role,
        injectMode: reqInjectMode || (hasLegacyBool ? (args.pinnedToMemory ? 'always' : 'off') : 'always'),
        stepIndex: Number.isInteger(args.stepIndex) ? args.stepIndex : -1,
      });
      const label = saved.note ? `**${saved.note}**: ${saved.excerpt}` : saved.excerpt;
      return toolResult(`Saved pin \`${saved.id}\` (inject:${saved.injectMode}) to session \`${saved.sessionId}\`: ${truncateText(label, 180)}`, { pin: saved });
    }
    case 'remove_pin': {
      const res = await deleteBookmark(args.id);
      return toolResult(`Removed pin \`${res.deleted}\`.`, res);
    }
    case 'search_notes': {
      const q = String(args.query || '').trim().toLowerCase();
      const ws = String(args.workspace || '').trim().toLowerCase();
      const sid = String(args.sessionId || '').trim().toLowerCase();
      const fromMs = parseDateBoundMs(args.dateFrom, false);
      const toMs = parseDateBoundMs(args.dateTo, true);
      const curSid = String(args.currentSessionId || sid || '').trim().toLowerCase();
      const curWs = String(args.currentWorkspace || ws || '').trim().toLowerCase();
      const limit = Math.max(1, Math.min(50, Number(args.limit) || 15));

      const allMatched = loadNotes()
        .filter(n => {
          if (!n || typeof n !== 'object') return false;
          if (ws && !String(n.workspace || '').toLowerCase().includes(ws)) return false;
          if (sid && String(n.sessionId || '').toLowerCase() !== sid) return false;
          const ts = Number(n.updatedAtMs || n.createdAtMs || 0);
          if (fromMs !== null && (!ts || ts < fromMs)) return false;
          if (toMs !== null && (!ts || ts > toMs)) return false;
          if (q) {
            const hay = `${n.title || ''}\n${n.content || ''}\n${n.sessionTitle || ''}\n${n.sessionId || ''}\n${n.workspace || ''}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        })
        .sort((a, b) => (b.updatedAtMs || b.createdAtMs || 0) - (a.updatedAtMs || a.createdAtMs || 0));

      const totalMatched = allMatched.length;
      const summaries = allMatched.slice(0, limit).map(n => {
        const safe = redactNoteForModel(n);
        const scope = classifyScope(safe, curSid, curWs);
        const date = formatOptionalDateTime(safe.updatedAtMs || safe.createdAtMs);
        const preview = truncateText(String(safe.content || '').replace(/\s+/g, ' ').trim(), 100);
        return {
          id: safe.id,
          scope,
          date,
          title: safe.title,
          preview,
          workspace: safe.workspace || '',
          sessionId: safe.sessionId || '',
          sessionTitle: safe.sessionTitle || '',
          sourcePinId: safe.sourcePinId || '',
          createdAtMs: safe.createdAtMs,
          updatedAtMs: safe.updatedAtMs,
        };
      });

      const lines = summaries.map(n => {
        const meta = [
          n.scope ? `[${n.scope}]` : '',
          `id:\`${n.id}\``,
          n.date,
          n.workspace ? `project:${n.workspace}` : '',
          n.sessionTitle ? `session:${n.sessionTitle}` : '',
        ].filter(Boolean).join(' · ');
        return `- **${n.title || 'Untitled'}** (${meta})${n.preview ? `\n  ${n.preview}` : ''}`;
      });
      const footer = lines.length
        ? `\n\n_(Showing ${summaries.length} of ${totalMatched} notes as compact index. Call \`get_note(id)\` to read full content.)_`
        : '';
      return toolResult(lines.length ? lines.join('\n') + footer : 'No matching notes found.', {
        totalMatched,
        notes: summaries,
      });
    }
    case 'get_note': {
      const id = String(args.id || '').trim();
      if (!id) throw new Error('id is required');
      const found = loadNotes().find(n => n && n.id === id);
      if (!found) throw new Error(`Note not found: ${id}`);
      const safe = redactNoteForModel(found);
      const dt = formatOptionalDateTime(safe.updatedAtMs || safe.createdAtMs);
      const meta = [
        `id:\`${safe.id}\``,
        dt,
        safe.workspace ? `project:${safe.workspace}` : '',
        safe.sessionTitle ? `session:${safe.sessionTitle}` : '',
        safe.sessionId ? `\`${safe.sessionId}\`` : '',
      ].filter(Boolean).join(' · ');
      const text = `# ${safe.title || 'Untitled'}\n_${meta}_\n\n${safe.content || ''}`;
      return toolResult(text, { note: safe });
    }
    case 'save_note': {
      const saved = await saveLocalNote(args);
      const safe = redactNoteForModel(saved);
      return toolResult(`Saved note \`${safe.id}\`: **${safe.title}**`, { note: safe });
    }
    case 'delete_note': {
      const res = await deleteLocalNote(args.id);
      return toolResult(`Deleted note \`${res.deleted}\`.`, res);
    }
    case 'get_session_handoff': {
      const md = renderSessionHandoff(args.sessionId);
      return toolResult(md, { sessionId: args.sessionId, markdown: md });
    }
    case 'get_session_messages': {
      const detail = getSessionDetail(args.sessionId);
      const q = String(args.query || '').trim().toLowerCase();
      const allMsgs = (detail.messages || [])
        .map((m, idx) => ({
          index: idx,
          role: m.role,
          content: redactSecrets(String(m.content || '')).trim(),
          timestampMs: Number(m.timestampMs || 0),
          toolNames: Array.isArray(m.toolNames) ? m.toolNames : [],
        }))
        .filter(m => m.content && (!q || m.content.toLowerCase().includes(q)));
      const total = allMsgs.length;
      const limit = Math.max(1, Math.min(20, Number(args.limit) || 8));
      let start = Number(args.offset) || 0;
      if (start < 0) start = Math.max(0, total + start);
      const slice = allMsgs.slice(start, start + limit).map(m => ({
        ...m,
        content: truncateText(m.content, 1800),
      }));
      const lines = slice.map(m => `### #${m.index + 1} ${m.role === 'user' ? 'User' : 'Assistant'}\n${m.content}`);
      const header = `Session \`${detail.id}\` (${redactSecrets(detail.title)}) — showing ${slice.length} of ${total} matching messages (offset ${start}).`;
      return toolResult(
        slice.length ? `${header}\n\n${lines.join('\n\n')}` : `${header}\n\nNo matching messages.`,
        { sessionId: detail.id, total, offset: start, messages: slice },
      );
    }
    case 'get_usage_summary': {
      const dash = queryUsageDashboard(args.range || '30d', false);
      const s = dash.summary;
      const totalIn = s.input + s.cacheRead + s.cacheWrite;
      const hitPct = totalIn > 0 ? `${Math.round((s.cacheRead / totalIn) * 100)}%` : 'N/A';
      const topModels = dash.models.slice(0, 5).map(m => `${m.model}: ${m.total.toLocaleString()} tokens (${m.turns} turns, ~$${m.estimatedCostUsd.toFixed(2)})`).join('\n');
      const text = `Usage (${dash.range}): ${s.total.toLocaleString()} total tokens (~$${s.estimatedCostUsd.toFixed(2)} est. API equiv.) across ${s.conversations} conversations (${s.turns} turns), cache hit rate ${hitPct}.\n${topModels}`;
      return toolResult(text, { range: dash.range, summary: s, models: dash.models.slice(0, 10), workspaces: dash.workspaces.slice(0, 10), cacheAlerts: dash.cacheAlerts });
    }
    case 'run_network_check': {
      const customServices = loadSettings().customServices;
      const report = await runNetworkCheck({ mode: args.mode === 'minimal' ? 'minimal' : 'full', customProxy: args.customProxy || '', customServices });
      return toolResult(report.redactedReport, sanitizeReportForModel(report));
    }
    case 'app_list_sessions': {
      const res = listSessions(args);
      return toolResult(`${res.totalCount} sessions`, res);
    }
    case 'app_recycle_sessions': {
      const res = await recycleSessions(args.sessionIds);
      return toolResult(`Recycled ${res.recycled.length} session(s)`, res);
    }
    case 'app_list_external_sessions': {
      const res = listAppExternalSessions(args);
      return toolResult(`${res.totalCount} external sessions`, res);
    }
    case 'app_get_session_detail': {
      const detail = getSessionDetail(args.sessionId);
      return toolResult(detail.title, detail);
    }
    case 'app_get_session_markdown': {
      const markdown = renderSessionMarkdown(args.sessionId, args.includeTools !== false, Boolean(args.includeThinking));
      return toolResult(markdown, { markdown });
    }
    case 'app_export_session_markdown': {
      const exported = exportSessionMarkdown(args.sessionId, {
        includeTools: args.includeTools !== false,
        includeThinking: Boolean(args.includeThinking),
      });
      return toolResult(`Exported ${exported.fileName}`, exported);
    }
    case 'app_write_clipboard': {
      const res = writeSystemClipboard(args.text);
      return toolResult('Copied to clipboard', res);
    }
    case 'app_get_session_handoff': {
      const markdown = renderSessionHandoff(args.sessionId);
      return toolResult(markdown, { markdown });
    }
    case 'app_list_bookmarks': {
      const q = String(args.query || '').trim().toLowerCase();
      const rawMode = String(args.injectMode || '').trim().toLowerCase();
      const modeFilter = ['all', 'active', 'off', 'once', 'always'].includes(rawMode) ? rawMode : 'all';
      const memoryOnly = args.memoryOnly === true;
      const all = loadBookmarks()
        .filter(b => b && typeof b === 'object')
        .filter(b => !q || `${b.note || ''}\n${b.excerpt || ''}\n${b.sessionTitle || ''}\n${b.workspace || ''}`.toLowerCase().includes(q))
        .map(b => {
          const injectMode = resolveInjectModeValue(b);
          return { ...b, injectMode, pinnedToMemory: injectMode === 'always' };
        })
        .filter(b => {
          if (memoryOnly && b.injectMode === 'off') return false;
          if (modeFilter === 'active') return b.injectMode !== 'off';
          if (modeFilter === 'off' || modeFilter === 'once' || modeFilter === 'always') return b.injectMode === modeFilter;
          return true;
        })
        .sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
      return toolResult(`${all.length} bookmarks`, { bookmarks: all });
    }
    case 'app_save_bookmark': {
      const saved = await saveBookmark(args);
      return toolResult('Saved bookmark', { bookmark: saved });
    }
    case 'app_delete_bookmark': {
      const res = await deleteBookmark(args.id);
      return toolResult('Deleted bookmark', res);
    }
    case 'app_convert_bookmark_to_note': {
      const saved = await convertBookmarkToNote(args);
      return toolResult('Converted bookmark to note', { note: saved });
    }
    case 'app_list_notes': {
      const q = String(args.query || '').trim().toLowerCase();
      const ws = String(args.workspace || '').trim().toLowerCase();
      const sid = String(args.sessionId || '').trim().toLowerCase();
      const all = loadNotes()
        .filter(n => n && typeof n === 'object')
        .filter(n => !ws || String(n.workspace || '').trim().toLowerCase() === ws)
        .filter(n => !sid || String(n.sessionId || '').trim().toLowerCase() === sid)
        .filter(n => !q || `${n.title || ''}\n${n.content || ''}\n${n.sessionTitle || ''}\n${n.workspace || ''}`.toLowerCase().includes(q))
        .sort((a, b) => (b.updatedAtMs || b.createdAtMs || 0) - (a.updatedAtMs || a.createdAtMs || 0));
      return toolResult(`${all.length} notes`, { notes: all });
    }
    case 'app_save_note': {
      const saved = await saveLocalNote(args);
      return toolResult('Saved note', { note: saved });
    }
    case 'app_delete_note': {
      const res = await deleteLocalNote(args.id);
      return toolResult('Deleted note', res);
    }
    case 'app_get_usage_dashboard': {
      const dash = queryUsageDashboard(args.range || '30d', Boolean(args.forceRefresh));
      return toolResult(`Usage (${dash.range})`, dash);
    }
    case 'app_get_conversation_turns': {
      const turns = getConversationTurns(args.sessionId, 12);
      return toolResult(`${turns.length} turns`, { turns });
    }
    case 'app_get_settings': {
      const settings = getSettingsPayload();
      return toolResult(`Memory Aid ${settings.memoryAidEnabled ? 'enabled' : 'disabled'}`, settings);
    }
    case 'app_set_settings': {
      const settings = saveSettings(args);
      return toolResult('Settings saved', settings);
    }
    case 'app_get_network_env': {
      const res = getNetworkEnvSummary(args.customProxy || '');
      return toolResult(`Proxy: ${res.proxyMode}`, res);
    }
    case 'app_run_network_check': {
      const customServices = loadSettings().customServices;
      const report = await runNetworkCheck({ mode: args.mode || 'full', customProxy: args.customProxy || '', customServices });
      return toolResult(`Network check: ${report.verdict}`, report);
    }
    case 'app_get_custom_services': {
      const customServices = loadSettings().customServices;
      return toolResult(`${customServices.length} custom service(s)`, { customServices });
    }
    case 'app_save_custom_services': {
      const saved = saveSettings({ customServices: args.customServices });
      return toolResult(`Saved ${saved.customServices.length} custom service(s)`, { customServices: saved.customServices });
    }
    case 'app_retest_network_service': {
      const probe = await runSingleProbe(args.probeId, args.customProxy || '', loadSettings().customServices);
      return toolResult(`${probe.name}: ${probe.status}`, { probe });
    }
    case 'app_run_speed_stage': {
      const runId = String(args.runId || 'default').trim() || 'default';
      const prev = activeSpeedControllers.get(runId);
      if (prev) prev.abort();
      const controller = new AbortController();
      activeSpeedControllers.set(runId, controller);
      try {
        const res = await runSpeedStage({
          stage: args.stage,
          customProxy: args.customProxy || '',
          signal: controller.signal,
        });
        if (res?.aborted || controller.signal.aborted) {
          return toolResult(`Speed ${args.stage} cancelled`, { ...res, stage: args.stage, aborted: true, error: res?.error || 'Cancelled', runId });
        }
        return toolResult(`Speed ${res.stage}`, { ...res, runId });
      } catch (err) {
        if (err?.name === 'AbortError' || controller.signal.aborted) {
          return toolResult(`Speed ${args.stage} cancelled`, { stage: args.stage, aborted: true, error: 'Cancelled', runId });
        }
        throw err;
      } finally {
        if (activeSpeedControllers.get(runId) === controller) {
          activeSpeedControllers.delete(runId);
        }
      }
    }
    case 'app_cancel_speed_stage': {
      const runId = String(args.runId || '').trim();
      if (runId) {
        const ctrl = activeSpeedControllers.get(runId);
        if (ctrl) {
          activeSpeedControllers.delete(runId);
          ctrl.abort();
          return toolResult(`Cancelled speed stage ${runId}`, { ok: true, cancelled: true, runId });
        }
        return toolResult(`No active speed stage ${runId}`, { ok: true, cancelled: false, runId });
      }
      const count = activeSpeedControllers.size;
      for (const ctrl of activeSpeedControllers.values()) {
        try { ctrl.abort(); } catch {}
      }
      activeSpeedControllers.clear();
      return toolResult(`Cancelled ${count} speed stage(s)`, { ok: true, cancelled: count > 0, cancelledCount: count });
    }
    case 'app_get_diagnostics': {
      const diag = getDiagnosticsPayload();
      return toolResult('Diagnostics ready', diag);
    }
    case 'app_clear_usage_cache': {
      const diag = clearUsageCache();
      return toolResult('Usage cache cleared', diag);
    }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

// ---------------------------------------------------------------------------
// Stdio JSON-RPC 2.0 server loop
// ---------------------------------------------------------------------------

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

async function handleMessage(msg) {
  if (!msg || typeof msg !== 'object') return;
  const { id, method, params } = msg;
  const hasId = id !== undefined && id !== null;

  try {
    if (method === 'initialize') {
      if (hasId) {
        send({
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: typeof params?.protocolVersion === 'string' ? params.protocolVersion : PROTOCOL_VERSION,
            capabilities: { tools: {}, resources: {} },
            serverInfo: SERVER_INFO,
          },
        });
      }
      return;
    }
    if (method === 'notifications/initialized' || method === 'notifications/cancelled') return;
    if (method === 'ping') {
      if (hasId) send({ jsonrpc: '2.0', id, result: {} });
      return;
    }
    if (method === 'tools/list') {
      if (hasId) send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
      return;
    }
    if (method === 'resources/list' || method === 'resources/read') {
      const pending = prepareSharedStores();
      if (pending) await pending;
    }
    if (method === 'resources/list') {
      if (hasId) {
        const resources = [
          {
            uri: APP_URI,
            name: 'Regravity Studio',
            mimeType: 'text/html;profile=mcp-app',
            _meta: { ui: { prefersBorder: false } },
          },
        ];
        try {
          const recentSessions = listSessions({ limit: 25 }).sessions || [];
          for (const s of recentSessions) {
            resources.push({
              uri: `regravity://session/${encodeURIComponent(s.id)}`,
              name: redactSecrets(s.title || s.id.slice(0, 8)),
              description: [s.workspace, s.messageCount ? `${s.messageCount} msgs` : ''].filter(Boolean).join(' · ') || 'Session handoff summary',
              mimeType: 'text/markdown',
            });
          }
        } catch {}
        try {
          const recentNotes = loadNotes()
            .filter(n => n && typeof n === 'object' && n.id)
            .sort((a, b) => (b.updatedAtMs || b.createdAtMs || 0) - (a.updatedAtMs || a.createdAtMs || 0))
            .slice(0, 25);
          for (const n of recentNotes) {
            resources.push({
              uri: `regravity://note/${encodeURIComponent(n.id)}`,
              name: redactSecrets(n.title || 'Untitled note'),
              description: n.workspace ? `Note · ${redactSecrets(n.workspace)}` : 'Local note',
              mimeType: 'text/markdown',
            });
          }
        } catch {}
        send({
          jsonrpc: '2.0',
          id,
          result: { resources },
        });
      }
      return;
    }
    if (method === 'resources/read') {
      if (!hasId) return;
      const uri = String(params?.uri || '');
      if (uri === APP_URI) {
        let html = fs.readFileSync(APP_HTML_PATH, 'utf8');
        html = html.replace('/* REGRAVITY_NETWORK_CSS */', () => fs.readFileSync(path.join(__dirname, 'netcheck.css'), 'utf8'))
          .replace('<!-- REGRAVITY_NETWORK_PANEL -->', () => '<script>' + fs.readFileSync(path.join(__dirname, 'netcheck-panel.js'), 'utf8') + '</script>');
        const sharedUiPath = path.join(__dirname, 'shared-ui.js');
        if (html.includes('<!-- REGRAVITY_SHARED_UI -->') && fs.existsSync(sharedUiPath)) {
          const sharedUi = fs.readFileSync(sharedUiPath, 'utf8');
          html = html.replace('<!-- REGRAVITY_SHARED_UI -->', () => `<script>\n${sharedUi}\n</script>`);
        }
        html = html.replaceAll('__REGRAVITY_PLUGIN_VERSION__', SERVER_INFO.version);
        send({
          jsonrpc: '2.0',
          id,
          result: {
            contents: [
              {
                uri: APP_URI,
                mimeType: 'text/html;profile=mcp-app',
                text: html,
                _meta: { ui: { prefersBorder: false } },
              },
            ],
          },
        });
        return;
      }
      if (uri.startsWith('regravity://session/')) {
        const rawId = uri.slice('regravity://session/'.length);
        let sessionId = '';
        try { sessionId = decodeURIComponent(rawId); } catch { sessionId = rawId; }
        try {
          const md = renderSessionHandoff(sessionId);
          send({
            jsonrpc: '2.0',
            id,
            result: {
              contents: [{ uri, mimeType: 'text/markdown', text: md }],
            },
          });
        } catch (err) {
          send({ jsonrpc: '2.0', id, error: { code: -32002, message: String(err?.message || err) } });
        }
        return;
      }
      if (uri.startsWith('regravity://note/')) {
        const rawId = uri.slice('regravity://note/'.length);
        let noteId = '';
        try { noteId = decodeURIComponent(rawId); } catch { noteId = rawId; }
        const found = loadNotes().find(n => n && n.id === noteId);
        if (!found) {
          send({ jsonrpc: '2.0', id, error: { code: -32002, message: `Note not found: ${noteId}` } });
          return;
        }
        send({
          jsonrpc: '2.0',
          id,
          result: {
            contents: [{ uri, mimeType: 'text/markdown', text: formatNoteResourceMarkdown(found) }],
          },
        });
        return;
      }
      send({ jsonrpc: '2.0', id, error: { code: -32602, message: `Unknown resource URI: ${uri}` } });
      return;
    }
    if (method === 'tools/call') {
      if (!hasId) return;
      try {
        // Keep back-to-back settings reads and writes in dispatch order. Yield
        // only during a real migration, and share that barrier across calls.
        const usesStores = /bookmark|note|pin|session|diagnostics|clear_usage_cache/.test(params?.name);
        const pending = usesStores ? prepareSharedStores() : migration;
        if (pending) {
          try { await pending; } catch (err) { if (usesStores) throw err; }
        }
        const result = await handleToolCall(params?.name, params?.arguments || {});
        send({ jsonrpc: '2.0', id, result });
      } catch (err) {
        send({
          jsonrpc: '2.0',
          id,
          result: { isError: true, content: [{ type: 'text', text: String(err?.message || err) }] },
        });
      }
      return;
    }
    if (hasId) {
      send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  } catch (err) {
    if (hasId) {
      send({ jsonrpc: '2.0', id, error: { code: -32603, message: String(err?.message || err) } });
    }
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', line => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    process.stderr.write(`[regravity] JSON parse error: ${err.message}\n`);
    return;
  }
  Promise.resolve(handleMessage(parsed)).catch(err => {
    process.stderr.write(`[regravity] Message handler error: ${err?.message || err}\n`);
  });
});
