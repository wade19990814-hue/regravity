// Read-only adapters for external AI coding tool sessions (Codex CLI/App,
// Claude Code, Cursor, and OpenCode). Never mutates source directories.

import fs from 'node:fs';
import path from 'node:path';

let DatabaseSync = null;
try {
  ({ DatabaseSync } = await import('node:sqlite'));
} catch {
  // Gracefully falls back to JSONL-only scanning when node:sqlite is unavailable.
}

export const EXTERNAL_SOURCES = new Set(['codex', 'claude-code', 'cursor', 'opencode']);
const EXTERNAL_ID_RE = /^(codex|claude|cursor|opencode):([A-Za-z0-9._-]{4,160})$/;
const HEADER_SCAN_BYTES = 128 * 1024;
const TAIL_SCAN_BYTES = 32 * 1024;
const MAX_MESSAGE_CHARS = 16000;

const WRITE_TOOL_NAMES = new Set([
  'write_file', 'edit_file', 'replace_file_content', 'multi_replace_file_content', 'write_to_file',
  'Write', 'Edit', 'MultiEdit', 'NotebookEdit', 'apply_patch', 'write', 'edit', 'edit_file_v2',
]);
const PATH_ARG_KEYS = ['file_path', 'filepath', 'filePath', 'path', 'Path', 'TargetFile', 'target_file', 'AbsolutePath', 'notebook_path'];

const MAX_HEADER_CACHE_ENTRIES = 500;
const headerCache = new Map(); // filePath -> { size, mtimeMs, entry }

function setHeaderCache(filePath, value) {
  if (headerCache.has(filePath)) headerCache.delete(filePath);
  else if (headerCache.size >= MAX_HEADER_CACHE_ENTRIES) {
    const oldest = headerCache.keys().next().value;
    if (oldest !== undefined) headerCache.delete(oldest);
  }
  headerCache.set(filePath, value);
}

function isSafeContainedJsonl(rootDir, candidatePath) {
  if (!rootDir || !candidatePath) return null;
  if (!candidatePath.toLowerCase().endsWith('.jsonl')) return null;
  try {
    const st = fs.lstatSync(candidatePath);
    if (st.isSymbolicLink() || !st.isFile()) return null;
    const realRoot = fs.realpathSync(rootDir);
    const realCand = fs.realpathSync(candidatePath);
    const rel = path.relative(realRoot, realCand);
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return null;
    return st;
  } catch {
    return null;
  }
}

export function parseExternalSessionId(id) {
  const m = EXTERNAL_ID_RE.exec(String(id || '').trim());
  if (!m) return null;
  const source = m[1] === 'claude' ? 'claude-code' : m[1];
  return { prefix: m[1], source, originalId: m[2], canonicalId: `${m[1]}:${m[2]}` };
}

export function isExternalSessionId(id) {
  return Boolean(parseExternalSessionId(id));
}

export function formatSourceLabel(source) {
  if (source === 'codex') return 'Codex';
  if (source === 'claude-code') return 'Claude Code';
  if (source === 'cursor') return 'Cursor';
  if (source === 'opencode') return 'OpenCode';
  return 'Antigravity';
}

function sanitizeIdPart(raw) {
  return String(raw || '').trim().replace(/[^A-Za-z0-9._-]+/g, '_').slice(0, 140);
}

function parseTimestampMs(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw > 1e12 ? Math.trunc(raw) : Math.trunc(raw * 1000);
  }
  if (typeof raw === 'string' && raw.trim()) {
    const ms = Date.parse(raw.trim());
    if (Number.isFinite(ms) && ms > 0) return ms;
  }
  return 0;
}

function cleanDisplayPath(p) {
  let s = String(p || '').trim();
  if (!s) return '';
  if (/^\\\\\?\\UNC\\/i.test(s)) return '\\\\' + s.slice(8);
  if (/^\\\\\?\\[A-Za-z]:[\\/]/.test(s)) return s.slice(4);
  return s;
}

function workspaceNameFromPath(cwd) {
  const clean = cleanDisplayPath(cwd).replace(/[\\/]+$/, '');
  if (!clean) return '';
  const base = path.basename(clean);
  if (!base || base === '.' || base === '/' || /^[A-Za-z]:$/.test(base)) return clean;
  return base;
}

function stripInjectedUserBoilerplate(text) {
  let s = String(text || '').trim();
  if (!s) return '';
  // Codex sometimes injects <environment_context>, <permissions instructions>, <collaboration_mode>, etc.
  s = s.replace(/^<(?:environment_context|permissions instructions|collaboration_mode|turn_aborted|INSTRUCTIONS)>[\s\S]*?<\/(?:environment_context|permissions instructions|collaboration_mode|turn_aborted|INSTRUCTIONS)>\s*/gi, '').trim();
  // Strip "# AGENTS.md instructions ..." preamble if it wraps the user message
  if (/^#\s*AGENTS\.md instructions/i.test(s)) {
    const endTag = s.indexOf('</INSTRUCTIONS>');
    if (endTag >= 0) s = s.slice(endTag + '</INSTRUCTIONS>'.length).trim();
    else return '';
  }
  // Strip "# Files mentioned by the user:" preamble lines
  if (/^#\s*Files mentioned by the user:/i.test(s)) {
    const idx = s.indexOf('\n\n');
    if (idx >= 0) s = s.slice(idx + 2).trim();
    else return '';
  }
  if (/^<environment_context>/i.test(s) && !s.includes('</environment_context>')) return '';
  return s;
}

function cleanCandidateTitle(raw) {
  const s = stripInjectedUserBoilerplate(raw);
  if (!s) return '';
  const firstLine = s.split(/\r?\n/).map(l => l.trim()).find(Boolean) || '';
  const clean = firstLine.replace(/\s+/g, ' ').trim();
  if (!clean || /^#\s*(?:AGENTS\.md|Files mentioned by the user)/i.test(clean)) return '';
  return clean.length > 72 ? clean.slice(0, 71).trimEnd() + '…' : clean;
}

function resolveCodexRootDir(codexDir) {
  if (!codexDir) return '';
  const base = path.basename(codexDir).toLowerCase();
  if (base === 'sessions' || base === 'archived_sessions') {
    return path.dirname(codexDir);
  }
  return codexDir;
}

function findHighestNumberedFile(dir, prefix, suffix) {
  if (!dir) return '';
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return '';
  }
  let best = '';
  let bestNum = -1;
  for (const ent of entries) {
    if (!ent.isFile()) continue;
    if (!ent.name.startsWith(prefix) || !ent.name.endsWith(suffix)) continue;
    const mid = ent.name.slice(prefix.length, ent.name.length - suffix.length);
    const num = /^\d+$/.test(mid) ? Number(mid) : 0;
    if (num > bestNum) {
      bestNum = num;
      best = path.join(dir, ent.name);
    }
  }
  return best;
}

let sessionIndexCache = { path: '', size: 0, mtimeMs: 0, map: new Map() };

function readCodexSessionIndexNames(codexRoot) {
  if (!codexRoot) return new Map();
  const idxPath = path.join(codexRoot, 'session_index.jsonl');
  let st;
  try {
    st = fs.statSync(idxPath);
  } catch {
    return new Map();
  }
  if (sessionIndexCache.path === idxPath && sessionIndexCache.size === st.size && sessionIndexCache.mtimeMs === st.mtimeMs) {
    return sessionIndexCache.map;
  }
  const map = new Map();
  try {
    const raw = fs.readFileSync(idxPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      if (!line || line[0] !== '{') continue;
      try {
        const obj = JSON.parse(line);
        const id = sanitizeIdPart(obj.id);
        const name = cleanCandidateTitle(obj.thread_name);
        if (id && name) map.set(id, name);
      } catch {}
    }
  } catch {}
  sessionIndexCache = { path: idxPath, size: st.size, mtimeMs: st.mtimeMs, map };
  return map;
}

function normalizePathForMatch(p) {
  let s = String(p || '').trim();
  if (!s) return '';
  if (process.platform === 'win32') {
    s = s.replace(/^\\\\\?\\/, '').replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase();
  } else {
    s = s.replace(/\/+$/, '');
  }
  return s;
}

function pathMatchesProjectRoot(normCwd, normRoot) {
  if (!normCwd || !normRoot) return false;
  if (normCwd === normRoot) return true;
  const sep = process.platform === 'win32' ? '\\' : '/';
  return normCwd.startsWith(normRoot + sep);
}

function readCodexThreadsFromSqlite(codexRoot, indexNames) {
  const out = new Map();
  if (!DatabaseSync || !codexRoot) return out;
  const dbPath = findHighestNumberedFile(codexRoot, 'state_', '.sqlite')
    || findHighestNumberedFile(path.join(codexRoot, 'sqlite'), 'state_', '.sqlite');
  if (!dbPath) return out;

  let db;
  try {
    db = new DatabaseSync(dbPath, { open: true, readOnly: true });
    const cols = new Set(db.prepare('PRAGMA table_info(threads)').all().map(c => c.name));
    if (!cols.has('id')) return out;

    // Load official Codex project names + project_roots (longest-prefix match, matching cockpit-tools)
    const projectNameById = new Map();
    const projectRoots = [];
    try {
      const pCols = new Set(db.prepare('PRAGMA table_info(projects)').all().map(c => c.name));
      if (pCols.has('id') && pCols.has('name')) {
        for (const p of db.prepare('SELECT id, name FROM projects').all()) {
          const pid = String(p.id || '').trim();
          const pname = String(p.name || '').trim();
          if (pid && pname) projectNameById.set(pid, pname);
        }
      }
      const rCols = new Set(db.prepare('PRAGMA table_info(project_roots)').all().map(c => c.name));
      if (rCols.has('project_id') && rCols.has('path')) {
        for (const r of db.prepare('SELECT project_id, path FROM project_roots').all()) {
          const pname = projectNameById.get(String(r.project_id || '').trim());
          const normPath = normalizePathForMatch(r.path);
          if (pname && normPath) projectRoots.push({ normPath, name: pname });
        }
        projectRoots.sort((a, b) => (b.normPath.length - a.normPath.length) || a.normPath.localeCompare(b.normPath));
      }
    } catch {}

    const resolveProjectName = (projectId, cwd) => {
      const pid = String(projectId || '').trim();
      if (pid && projectNameById.has(pid)) return projectNameById.get(pid);
      const normCwd = normalizePathForMatch(cwd);
      if (normCwd) {
        const hit = projectRoots.find(r => pathMatchesProjectRoot(normCwd, r.normPath));
        if (hit) return hit.name;
      }
      return workspaceNameFromPath(cwd);
    };

    const pick = name => (cols.has(name) ? name : `'' AS ${name}`);
    const sql = `SELECT id, ${pick('rollout_path')}, ${pick('cwd')}, ${pick('project_id')}, ${pick('title')}, ${pick('name')}, `
      + `${pick('preview')}, ${pick('first_user_message')}, ${pick('git_branch')}, ${pick('source')}, `
      + `${pick('archived')}, ${pick('updated_at')}, ${pick('updated_at_ms')}, ${pick('recency_at_ms')}, `
      + `${pick('attached_thread_parent_id')}, ${pick('model')} FROM threads`;
    const rows = db.prepare(sql).all();
    for (const r of rows) {
      const origId = sanitizeIdPart(r.id);
      if (!origId) continue;
      const srcStr = String(r.source || '').trim();
      // Skip internal subagent / guardian threads so the list matches Codex's user-facing sidebar
      if (srcStr.startsWith('{"subagent"') || String(r.attached_thread_parent_id || '').trim()) continue;

      const cwd = cleanDisplayPath(r.cwd);
      const title = cleanCandidateTitle(r.name)
        || indexNames.get(origId)
        || cleanCandidateTitle(r.title)
        || cleanCandidateTitle(r.preview)
        || cleanCandidateTitle(r.first_user_message)
        || origId.slice(0, 12);
      const lastActiveMs = parseTimestampMs(r.recency_at_ms)
        || parseTimestampMs(r.updated_at_ms)
        || parseTimestampMs(r.updated_at);
      const rolloutPath = String(r.rollout_path || '').trim();
      let sizeBytes = 0;
      let existingFile = '';
      if (rolloutPath) {
        const st = isSafeContainedJsonl(codexRoot, rolloutPath);
        if (st) {
          sizeBytes = st.size;
          existingFile = rolloutPath;
        }
      }
      const canonicalId = `codex:${origId}`;
      out.set(canonicalId, {
        id: canonicalId,
        originalId: origId,
        source: 'codex',
        filePath: existingFile,
        codexRoot,
        title,
        firstUserText: stripInjectedUserBoilerplate(r.first_user_message || r.preview || ''),
        workspace: resolveProjectName(r.project_id, cwd),
        workspacePath: cwd,
        gitBranch: String(r.git_branch || '').trim(),
        model: String(r.model || '').trim(),
        codexArchived: Boolean(r.archived),
        lastActiveMs,
        sizeBytes,
      });
    }
  } catch {
    return out;
  } finally {
    try { db?.close(); } catch {}
  }
  return out;
}

function parseCodexThreadFromSqlite(codexRoot, header) {
  if (!DatabaseSync || !codexRoot || !header?.originalId) return null;
  const thPath = findHighestNumberedFile(codexRoot, 'thread_history_', '.sqlite');
  if (!thPath) return null;

  let db;
  try {
    db = new DatabaseSync(thPath, { open: true, readOnly: true });
    const rows = db.prepare(
      'SELECT item_type, item_json, created_at_ms FROM thread_items WHERE thread_id = ? ORDER BY rollout_ordinal ASC',
    ).all(header.originalId);
    if (!rows.length) return null;

    const messages = [];
    const editedFiles = [];
    const seenEdited = new Set();
    const errors = [];
    const seenErrors = new Set();
    let activeSteps = [];
    let pendingThinking = [];
    let pendingTools = [];
    let lastActiveMs = header.lastActiveMs || 0;

    const pushEdited = (p) => {
      const clean = String(p || '').trim();
      if (!clean) return;
      const key = process.platform === 'win32' ? clean.replace(/\\/g, '/').toLowerCase() : clean.replace(/\\/g, '/');
      if (!seenEdited.has(key)) { seenEdited.add(key); editedFiles.push(clean); }
    };
    const pushError = (e) => {
      const clean = String(e || '').replace(/\s+/g, ' ').trim();
      if (!clean) return;
      const short = clean.length > 180 ? clean.slice(0, 179) + '…' : clean;
      if (!seenErrors.has(short)) { seenErrors.add(short); errors.push(short); }
    };

    for (const row of rows) {
      const ts = parseTimestampMs(row.created_at_ms);
      if (ts > lastActiveMs) lastActiveMs = ts;
      let obj;
      try { obj = JSON.parse(row.item_json); } catch { continue; }
      if (!obj || typeof obj !== 'object') continue;

      if (row.item_type === 'userMessage') {
        let text = '';
        if (typeof obj.content === 'string') text = obj.content.trim();
        else if (Array.isArray(obj.content)) {
          text = obj.content.map(b => (typeof b === 'string' ? b : (b?.text || ''))).filter(Boolean).join('\n').trim();
        }
        text = stripInjectedUserBoilerplate(text);
        if (!text) continue;
        messages.push({
          stepIndex: messages.length,
          role: 'user',
          content: text.length > MAX_MESSAGE_CHARS ? text.slice(0, MAX_MESSAGE_CHARS) + '\n…(truncated)' : text,
          timestampMs: ts,
        });
      } else if (row.item_type === 'reasoning') {
        const sum = Array.isArray(obj.summary)
          ? obj.summary.map(x => (typeof x === 'string' ? x : x?.text || '')).filter(Boolean).join('\n').trim()
          : '';
        if (sum) pendingThinking.push(sum);
      } else if (row.item_type === 'fileChange') {
        pendingTools.push('fileChange');
        if (Array.isArray(obj.changes)) {
          for (const ch of obj.changes) if (ch?.path) pushEdited(ch.path);
        }
      } else if (row.item_type === 'commandExecution') {
        pendingTools.push('shell');
        if (typeof obj.exitCode === 'number' && obj.exitCode !== 0) {
          const cmd = String(obj.command || '').slice(0, 80);
          const outTail = String(obj.aggregatedOutput || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean).slice(0, 2).join(' ');
          pushError(`Exit ${obj.exitCode}${cmd ? ` (${cmd})` : ''}${outTail ? `: ${outTail}` : ''}`);
        }
      } else if (row.item_type === 'mcpToolCall') {
        pendingTools.push(obj.tool ? `${obj.server || 'mcp'}:${obj.tool}` : 'mcp');
        if (obj.error) pushError(typeof obj.error === 'string' ? obj.error : JSON.stringify(obj.error));
      } else if (row.item_type === 'webSearch') {
        pendingTools.push('webSearch');
      } else if (row.item_type === 'plan') {
        const planText = typeof obj.text === 'string' ? obj.text : (typeof obj.content === 'string' ? obj.content : '');
        if (planText.trim()) {
          const lines = planText.split(/\r?\n/).map(l => l.trim()).filter(Boolean).slice(0, 12);
          if (lines.length) activeSteps = lines.map(l => (l.startsWith('-') ? l : `- ${l}`).slice(0, 160));
        }
      } else if (row.item_type === 'agentMessage') {
        const text = String(obj.text || '').trim();
        if (!text && !pendingThinking.length && !pendingTools.length) continue;
        const msg = {
          stepIndex: messages.length,
          role: 'assistant',
          content: text.length > MAX_MESSAGE_CHARS ? text.slice(0, MAX_MESSAGE_CHARS) + '\n…(truncated)' : text,
          timestampMs: ts,
        };
        if (header.model) msg.model = header.model;
        if (pendingThinking.length) msg.thinking = pendingThinking.join('\n\n').slice(0, 4000);
        if (pendingTools.length) msg.toolNames = Array.from(new Set(pendingTools));
        pendingThinking = [];
        pendingTools = [];
        messages.push(msg);
      }
    }

    if (!messages.length) return null;
    return {
      id: header.id,
      originalId: header.originalId,
      source: 'codex',
      title: header.title,
      workspace: header.workspace,
      workspacePath: header.workspacePath,
      gitBranch: header.gitBranch || '',
      lastActiveMs,
      sizeBytes: header.sizeBytes || 0,
      messageCount: messages.length,
      messages,
      editedFiles,
      activeSteps,
      errors,
    };
  } catch {
    return null;
  } finally {
    try { db?.close(); } catch {}
  }
}

function fallbackTitleFromText(text, fallbackId) {
  const firstLine = String(text || '')
    .split(/\r?\n/)
    .map(l => l.trim())
    .find(Boolean) || '';
  const clean = firstLine.replace(/\s+/g, ' ').trim();
  if (clean) return clean.length > 64 ? clean.slice(0, 63).trimEnd() + '…' : clean;
  return String(fallbackId || 'session').slice(0, 12);
}

function readHeadAndTail(filePath, size) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const headLen = Math.min(size, HEADER_SCAN_BYTES);
    const headBuf = Buffer.allocUnsafe(headLen);
    const headRead = fs.readSync(fd, headBuf, 0, headLen, 0);
    const headText = headBuf.subarray(0, headRead).toString('utf8');

    let tailText = '';
    if (size > headLen) {
      const tailLen = Math.min(size - headLen, TAIL_SCAN_BYTES);
      const tailBuf = Buffer.allocUnsafe(tailLen);
      const tailRead = fs.readSync(fd, tailBuf, 0, tailLen, size - tailLen);
      tailText = tailBuf.subarray(0, tailRead).toString('utf8');
    }
    return { headText, tailText };
  } finally {
    fs.closeSync(fd);
  }
}

function collectJsonlFiles(rootDir, maxDepth = 4) {
  const out = [];
  if (!rootDir) return out;
  let st;
  try {
    st = fs.statSync(rootDir);
  } catch {
    return out;
  }
  if (!st.isDirectory()) return out;

  const walk = (dir, depth) => {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of entries) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (depth < maxDepth && !ent.name.startsWith('.')) walk(full, depth + 1);
      } else if (ent.isFile() && ent.name.endsWith('.jsonl')) {
        out.push(full);
      }
    }
  };
  walk(rootDir, 0);
  return out;
}

function extractCodexMessageText(content) {
  if (typeof content === 'string') return content.trim();
  if (!Array.isArray(content)) return '';
  const parts = [];
  for (const b of content) {
    if (!b || typeof b !== 'object') continue;
    if ((b.type === 'input_text' || b.type === 'output_text' || b.type === 'text') && typeof b.text === 'string') {
      parts.push(b.text);
    }
  }
  return parts.join('\n').trim();
}

function extractCodexPatchPaths(inputText) {
  const paths = [];
  const re = /^\*\*\*\s+(?:Update|Add|Delete)\s+File:\s*(.+)$/gm;
  let m;
  while ((m = re.exec(String(inputText || ''))) !== null) {
    const p = m[1].trim();
    if (p) paths.push(p);
  }
  return paths;
}

function extractPathFromToolArgs(toolName, rawArgs) {
  const found = [];
  if (toolName === 'apply_patch') {
    if (typeof rawArgs === 'string') return extractCodexPatchPaths(rawArgs);
    if (rawArgs && typeof rawArgs === 'object' && typeof rawArgs.input === 'string') {
      return extractCodexPatchPaths(rawArgs.input);
    }
  }
  let obj = rawArgs;
  if (typeof rawArgs === 'string') {
    try { obj = JSON.parse(rawArgs); } catch { obj = null; }
  }
  if (obj && typeof obj === 'object') {
    for (const k of PATH_ARG_KEYS) {
      if (typeof obj[k] === 'string' && obj[k].trim()) {
        found.push(obj[k].trim());
        break;
      }
    }
  }
  return found;
}

function extractErrorSnippet(rawOutput) {
  const text = String(rawOutput || '');
  if (!text.trim()) return '';
  const exitMatch = /(?:exit(?:ed)?(?:\s+with)?\s+code|Process exited with code)\s*:?\s*(?!0\b)(-?\d+)/i.exec(text);
  if (exitMatch) {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const tail = lines.filter(l => !/^Exit code:/i.test(l) && !/^Wall time:/i.test(l) && !/^Output:/i.test(l)).slice(0, 2).join(' ');
    return tail ? `Exit code ${exitMatch[1]}: ${tail}` : `Exit code ${exitMatch[1]}`;
  }
  return '';
}

function scanCodexHeader(filePath, st) {
  const cached = headerCache.get(filePath);
  if (cached && cached.size === st.size && cached.mtimeMs === st.mtimeMs) {
    return cached.entry;
  }
  const { headText, tailText } = readHeadAndTail(filePath, st.size);
  let sessionId = '';
  let cwd = '';
  let firstUserText = '';
  let lastActiveMs = Math.trunc(st.mtimeMs || 0);
  let createdAtMs = 0;

  for (const line of headText.split(/\r?\n/)) {
    if (!line || line[0] !== '{') continue;
    let obj;
    try { obj = JSON.parse(line); } catch { continue; }
    const ts = parseTimestampMs(obj.timestamp);
    if (ts > 0) {
      if (!createdAtMs) createdAtMs = ts;
      if (ts > lastActiveMs) lastActiveMs = ts;
    }
    if (obj.type === 'session_meta' && obj.payload && typeof obj.payload === 'object') {
      sessionId = String(obj.payload.session_id || obj.payload.id || sessionId).trim();
      cwd = String(obj.payload.cwd || (Array.isArray(obj.payload.runtime_workspace_roots) ? obj.payload.runtime_workspace_roots[0] : '') || cwd).trim();
    } else if (obj.type === 'turn_context' && obj.payload && typeof obj.payload === 'object') {
      if (!cwd && obj.payload.cwd) cwd = String(obj.payload.cwd).trim();
    } else if (!firstUserText && obj.type === 'response_item' && obj.payload?.type === 'message' && obj.payload.role === 'user') {
      const cleaned = stripInjectedUserBoilerplate(extractCodexMessageText(obj.payload.content));
      if (cleaned) firstUserText = cleaned;
    }
  }
  if (tailText) {
    for (const line of tailText.split(/\r?\n/)) {
      if (!line || line[0] !== '{') continue;
      let obj;
      try { obj = JSON.parse(line); } catch { continue; }
      const ts = parseTimestampMs(obj.timestamp);
      if (ts > lastActiveMs) lastActiveMs = ts;
    }
  }

  if (!sessionId) {
    const base = path.basename(filePath, '.jsonl');
    const uuidMatch = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i.exec(base);
    sessionId = uuidMatch ? uuidMatch[1] : sanitizeIdPart(base);
  }
  const safeOrig = sanitizeIdPart(sessionId);
  const entry = {
    id: `codex:${safeOrig}`,
    originalId: safeOrig,
    source: 'codex',
    filePath,
    title: fallbackTitleFromText(firstUserText, safeOrig),
    firstUserText,
    workspace: workspaceNameFromPath(cwd),
    workspacePath: cleanDisplayPath(cwd),
    gitBranch: '',
    lastActiveMs,
    sizeBytes: st.size,
  };
  setHeaderCache(filePath, { size: st.size, mtimeMs: st.mtimeMs, entry });
  return entry;
}

export function parseCodexSessionFile(filePath) {
  const st = fs.statSync(filePath);
  const header = scanCodexHeader(filePath, st);
  const raw = fs.readFileSync(filePath, 'utf8');
  const messages = [];
  const editedFiles = [];
  const seenEdited = new Set();
  const errors = [];
  const seenErrors = new Set();
  let cwd = header.workspacePath;
  let currentModel = '';
  let lastActiveMs = header.lastActiveMs;
  let pendingThinking = [];
  let pendingTools = [];

  const pushEdited = (p) => {
    const clean = String(p || '').trim();
    if (!clean) return;
    const key = process.platform === 'win32' ? clean.replace(/\\/g, '/').toLowerCase() : clean.replace(/\\/g, '/');
    if (!seenEdited.has(key)) {
      seenEdited.add(key);
      editedFiles.push(clean);
    }
  };
  const pushError = (e) => {
    const clean = String(e || '').replace(/\s+/g, ' ').trim();
    if (!clean) return;
    const short = clean.length > 180 ? clean.slice(0, 179) + '…' : clean;
    if (!seenErrors.has(short)) {
      seenErrors.add(short);
      errors.push(short);
    }
  };

  for (const line of raw.split(/\r?\n/)) {
    if (!line || line[0] !== '{') continue;
    let obj;
    try { obj = JSON.parse(line); } catch { continue; }
    const ts = parseTimestampMs(obj.timestamp);
    if (ts > lastActiveMs) lastActiveMs = ts;

    if (obj.type === 'session_meta' && obj.payload?.cwd) {
      cwd = String(obj.payload.cwd).trim() || cwd;
    } else if (obj.type === 'turn_context' && obj.payload) {
      if (obj.payload.cwd) cwd = String(obj.payload.cwd).trim();
      if (obj.payload.model) currentModel = String(obj.payload.model).trim();
    } else if (obj.type === 'response_item' && obj.payload) {
      const p = obj.payload;
      if (p.type === 'reasoning' && Array.isArray(p.summary)) {
        const sum = p.summary.map(x => (typeof x === 'string' ? x : x?.text || '')).filter(Boolean).join('\n').trim();
        if (sum) pendingThinking.push(sum);
      } else if (p.type === 'function_call' || p.type === 'custom_tool_call') {
        const name = String(p.name || '').trim();
        if (name) {
          pendingTools.push(name);
          if (WRITE_TOOL_NAMES.has(name)) {
            for (const fp of extractPathFromToolArgs(name, p.arguments ?? p.input)) pushEdited(fp);
          }
        }
      } else if (p.type === 'function_call_output' || p.type === 'custom_tool_call_output') {
        const errSnippet = extractErrorSnippet(p.output);
        if (errSnippet) pushError(errSnippet);
      } else if (p.type === 'message' && (p.role === 'user' || p.role === 'assistant')) {
        let text = extractCodexMessageText(p.content);
        if (p.role === 'user') text = stripInjectedUserBoilerplate(text);
        if (!text && p.role === 'user') continue;
        if (!text && p.role === 'assistant' && !pendingTools.length && !pendingThinking.length) continue;
        const stepIndex = messages.length;
        const msg = {
          stepIndex,
          role: p.role,
          content: text.length > MAX_MESSAGE_CHARS ? text.slice(0, MAX_MESSAGE_CHARS) + '\n…(truncated)' : text,
          timestampMs: ts,
        };
        if (p.role === 'assistant') {
          if (currentModel) msg.model = currentModel;
          if (pendingThinking.length) msg.thinking = pendingThinking.join('\n\n').slice(0, 4000);
          if (pendingTools.length) msg.toolNames = Array.from(new Set(pendingTools));
          pendingThinking = [];
          pendingTools = [];
        }
        messages.push(msg);
      }
    }
  }

  const firstUser = messages.find(m => m.role === 'user' && m.content)?.content || header.firstUserText;
  return {
    id: header.id,
    originalId: header.originalId,
    source: 'codex',
    title: fallbackTitleFromText(firstUser, header.originalId),
    workspace: workspaceNameFromPath(cwd) || header.workspace,
    workspacePath: cleanDisplayPath(cwd || header.workspacePath),
    gitBranch: '',
    lastActiveMs,
    sizeBytes: st.size,
    messageCount: messages.length,
    messages,
    editedFiles,
    activeSteps: [],
    errors,
  };
}

function extractClaudeUserText(content) {
  if (typeof content === 'string') return content.trim();
  if (!Array.isArray(content)) return '';
  const parts = [];
  for (const b of content) {
    if (typeof b === 'string') parts.push(b);
    else if (b && typeof b === 'object' && b.type === 'text' && typeof b.text === 'string') parts.push(b.text);
  }
  return parts.join('\n').trim();
}

function scanClaudeHeader(filePath, st) {
  const cached = headerCache.get(filePath);
  if (cached && cached.size === st.size && cached.mtimeMs === st.mtimeMs) {
    return cached.entry;
  }
  const { headText, tailText } = readHeadAndTail(filePath, st.size);
  let sessionId = '';
  let cwd = '';
  let gitBranch = '';
  let firstUserText = '';
  let lastActiveMs = Math.trunc(st.mtimeMs || 0);

  for (const line of headText.split(/\r?\n/)) {
    if (!line || line[0] !== '{') continue;
    let obj;
    try { obj = JSON.parse(line); } catch { continue; }
    if (obj.isSidechain) continue;
    const ts = parseTimestampMs(obj.timestamp);
    if (ts > lastActiveMs) lastActiveMs = ts;
    if (!sessionId && (obj.sessionId || obj.session_id)) sessionId = String(obj.sessionId || obj.session_id).trim();
    if (!cwd && obj.cwd) cwd = String(obj.cwd).trim();
    if (!gitBranch && obj.gitBranch) gitBranch = String(obj.gitBranch).trim();
    if (!firstUserText && obj.type === 'user' && obj.message) {
      const txt = extractClaudeUserText(obj.message.content);
      if (txt && !/^<local-command-|^<command-name>/i.test(txt)) firstUserText = txt;
    }
  }
  if (tailText) {
    for (const line of tailText.split(/\r?\n/)) {
      if (!line || line[0] !== '{') continue;
      let obj;
      try { obj = JSON.parse(line); } catch { continue; }
      const ts = parseTimestampMs(obj.timestamp);
      if (ts > lastActiveMs) lastActiveMs = ts;
    }
  }

  if (!sessionId) sessionId = sanitizeIdPart(path.basename(filePath, '.jsonl'));
  const safeOrig = sanitizeIdPart(sessionId);
  const entry = {
    id: `claude:${safeOrig}`,
    originalId: safeOrig,
    source: 'claude-code',
    filePath,
    title: fallbackTitleFromText(firstUserText, safeOrig),
    firstUserText,
    workspace: workspaceNameFromPath(cwd) || path.basename(path.dirname(filePath)),
    workspacePath: cwd,
    gitBranch,
    lastActiveMs,
    sizeBytes: st.size,
  };
  setHeaderCache(filePath, { size: st.size, mtimeMs: st.mtimeMs, entry });
  return entry;
}

export function parseClaudeSessionFile(filePath) {
  const st = fs.statSync(filePath);
  const header = scanClaudeHeader(filePath, st);
  const raw = fs.readFileSync(filePath, 'utf8');
  const messages = [];
  const editedFiles = [];
  const seenEdited = new Set();
  const errors = [];
  const seenErrors = new Set();
  let activeSteps = [];
  let cwd = header.workspacePath;
  let gitBranch = header.gitBranch;
  let lastActiveMs = header.lastActiveMs;

  const pushEdited = (p) => {
    const clean = String(p || '').trim();
    if (!clean) return;
    const key = process.platform === 'win32' ? clean.replace(/\\/g, '/').toLowerCase() : clean.replace(/\\/g, '/');
    if (!seenEdited.has(key)) {
      seenEdited.add(key);
      editedFiles.push(clean);
    }
  };
  const pushError = (e) => {
    const clean = String(e || '').replace(/\s+/g, ' ').trim();
    if (!clean) return;
    const short = clean.length > 180 ? clean.slice(0, 179) + '…' : clean;
    if (!seenErrors.has(short)) {
      seenErrors.add(short);
      errors.push(short);
    }
  };

  for (const line of raw.split(/\r?\n/)) {
    if (!line || line[0] !== '{') continue;
    let obj;
    try { obj = JSON.parse(line); } catch { continue; }
    if (obj.isSidechain) continue;
    const ts = parseTimestampMs(obj.timestamp);
    if (ts > lastActiveMs) lastActiveMs = ts;
    if (!cwd && obj.cwd) cwd = String(obj.cwd).trim();
    if (!gitBranch && obj.gitBranch) gitBranch = String(obj.gitBranch).trim();

    if (obj.type === 'user' && obj.message) {
      const content = obj.message.content;
      if (Array.isArray(content)) {
        for (const b of content) {
          if (b && b.type === 'tool_result' && b.is_error) {
            const errText = typeof b.content === 'string'
              ? b.content
              : Array.isArray(b.content)
                ? b.content.map(x => x?.text || '').join(' ')
                : '';
            if (errText.trim()) pushError(errText);
          }
        }
      }
      const text = extractClaudeUserText(content);
      if (!text || /^<local-command-|^<command-name>/i.test(text)) continue;
      messages.push({
        stepIndex: messages.length,
        role: 'user',
        content: text.length > MAX_MESSAGE_CHARS ? text.slice(0, MAX_MESSAGE_CHARS) + '\n…(truncated)' : text,
        timestampMs: ts,
      });
    } else if (obj.type === 'assistant' && obj.message) {
      const content = obj.message.content;
      const texts = [];
      const thinkings = [];
      const toolNames = [];
      if (typeof content === 'string') {
        texts.push(content);
      } else if (Array.isArray(content)) {
        for (const b of content) {
          if (!b || typeof b !== 'object') continue;
          if (b.type === 'text' && typeof b.text === 'string' && b.text.trim()) {
            texts.push(b.text.trim());
          } else if (b.type === 'thinking' && typeof b.thinking === 'string' && b.thinking.trim()) {
            thinkings.push(b.thinking.trim());
          } else if (b.type === 'tool_use' && typeof b.name === 'string') {
            toolNames.push(b.name);
            if (WRITE_TOOL_NAMES.has(b.name)) {
              for (const fp of extractPathFromToolArgs(b.name, b.input)) pushEdited(fp);
            } else if (b.name === 'TodoWrite' && Array.isArray(b.input?.todos)) {
              const todos = b.input.todos;
              const hasActive = todos.some(t => ['in_progress', 'pending'].includes(String(t?.status || '')));
              activeSteps = hasActive
                ? todos
                    .map(t => `- [${String(t?.status || 'pending').trim()}] ${String(t?.content || '').replace(/\s+/g, ' ').trim().slice(0, 140)}`)
                    .filter(s => !s.endsWith('] '))
                : [];
            }
          }
        }
      }
      const joinedText = texts.join('\n\n').trim();
      const joinedThink = thinkings.join('\n\n').trim();
      if (!joinedText && !joinedThink && !toolNames.length) continue;

      // Merge consecutive assistant chunks sharing the same API message id
      const prev = messages[messages.length - 1];
      if (prev && prev.role === 'assistant' && obj.message.id && prev._msgId === obj.message.id) {
        if (joinedText && !prev._contentTruncated) {
          const merged = prev.content ? (prev.content + '\n\n' + joinedText) : joinedText;
          if (merged.length > MAX_MESSAGE_CHARS) {
            prev.content = merged.slice(0, MAX_MESSAGE_CHARS) + '\n…(truncated)';
            prev._contentTruncated = true;
          } else {
            prev.content = merged;
          }
        }
        if (joinedThink && (prev.thinking || '').length < 4000) {
          const mergedThink = prev.thinking ? (prev.thinking + '\n\n' + joinedThink) : joinedThink;
          prev.thinking = mergedThink.slice(0, 4000);
        }
        if (toolNames.length) prev.toolNames = Array.from(new Set([...(prev.toolNames || []), ...toolNames]));
        if (ts > prev.timestampMs) prev.timestampMs = ts;
      } else {
        const truncated = joinedText.length > MAX_MESSAGE_CHARS;
        const msg = {
          stepIndex: messages.length,
          role: 'assistant',
          content: truncated ? joinedText.slice(0, MAX_MESSAGE_CHARS) + '\n…(truncated)' : joinedText,
          timestampMs: ts,
        };
        if (obj.message.id) msg._msgId = obj.message.id;
        if (truncated) msg._contentTruncated = true;
        if (obj.message.model) msg.model = String(obj.message.model);
        if (joinedThink) msg.thinking = joinedThink.slice(0, 4000);
        if (toolNames.length) msg.toolNames = Array.from(new Set(toolNames));
        messages.push(msg);
      }
    }
  }

  for (const m of messages) { delete m._msgId; delete m._contentTruncated; }
  const firstUser = messages.find(m => m.role === 'user' && m.content)?.content || header.firstUserText;
  return {
    id: header.id,
    originalId: header.originalId,
    source: 'claude-code',
    title: fallbackTitleFromText(firstUser, header.originalId),
    workspace: workspaceNameFromPath(cwd) || header.workspace,
    workspacePath: cleanDisplayPath(cwd || header.workspacePath),
    gitBranch,
    lastActiveMs,
    sizeBytes: st.size,
    messageCount: messages.length,
    messages,
    editedFiles,
    activeSteps,
    errors,
  };
}

export function detectProjectConfigs(workspacePath) {
  const found = [];
  if (!workspacePath) return found;
  try {
    if (!fs.statSync(workspacePath).isDirectory()) return found;
  } catch {
    return found;
  }
  const candidates = [
    'AGENTS.md',
    'CLAUDE.md',
    '.mcp.json',
    '.claude/skills',
    '.claude/agents',
    '.codex/skills',
    '.cursor/rules',
  ];
  for (const rel of candidates) {
    try {
      if (fs.existsSync(path.join(workspacePath, rel))) found.push(rel);
    } catch {}
  }
  return found;
}

// ---------------------------------------------------------------------------
// OpenCode SQLite Adapter (~/.local/share/opencode/opencode.db)
// ---------------------------------------------------------------------------

function discoverOpenCodeHeaders(opencodeDbPath) {
  const out = new Map();
  if (!DatabaseSync || !opencodeDbPath) return out;
  try {
    if (!fs.existsSync(opencodeDbPath)) return out;
  } catch {
    return out;
  }
  let db;
  try {
    db = new DatabaseSync(opencodeDbPath, { open: true, readOnly: true });
    const projNames = new Map();
    try {
      for (const p of db.prepare('SELECT id, name, worktree FROM project').all()) {
        const pid = String(p.id || '').trim();
        const label = String(p.name || '').trim() || workspaceNameFromPath(p.worktree);
        if (pid && label) projNames.set(pid, { name: label, worktree: cleanDisplayPath(p.worktree) });
      }
    } catch {}

    const rows = db.prepare(
      'SELECT id, project_id, parent_id, directory, title, time_created, time_updated, time_archived FROM session',
    ).all();
    for (const r of rows) {
      if (String(r.parent_id || '').trim()) continue; // skip child subagent sessions
      const origId = sanitizeIdPart(r.id);
      if (!origId) continue;
      const proj = projNames.get(String(r.project_id || '').trim());
      const cwd = cleanDisplayPath(r.directory || proj?.worktree || '');
      const ws = proj?.name || workspaceNameFromPath(cwd);
      const title = cleanCandidateTitle(r.title) || origId.slice(0, 12);
      const lastActiveMs = parseTimestampMs(r.time_updated) || parseTimestampMs(r.time_created);
      const canonicalId = `opencode:${origId}`;
      out.set(canonicalId, {
        id: canonicalId,
        originalId: origId,
        source: 'opencode',
        dbPath: opencodeDbPath,
        title,
        workspace: ws,
        workspacePath: cwd,
        gitBranch: '',
        lastActiveMs,
        sizeBytes: 0,
      });
    }
  } catch {
    return out;
  } finally {
    try { db?.close(); } catch {}
  }
  return out;
}

function parseOpenCodeSession(opencodeDbPath, header) {
  if (!DatabaseSync || !opencodeDbPath || !header?.originalId) return null;
  let db;
  try {
    db = new DatabaseSync(opencodeDbPath, { open: true, readOnly: true });
    const msgRows = db.prepare(
      'SELECT id, time_created, data FROM message WHERE session_id = ? ORDER BY time_created ASC',
    ).all(header.originalId);
    const partRows = db.prepare(
      'SELECT message_id, time_created, data FROM part WHERE session_id = ? ORDER BY time_created ASC',
    ).all(header.originalId);

    const partsByMsg = new Map();
    for (const pr of partRows) {
      let obj;
      try { obj = JSON.parse(pr.data); } catch { continue; }
      if (!partsByMsg.has(pr.message_id)) partsByMsg.set(pr.message_id, []);
      partsByMsg.get(pr.message_id).push(obj);
    }

    const messages = [];
    const editedFiles = [];
    const seenEdited = new Set();
    const errors = [];
    const seenErrors = new Set();
    let lastActiveMs = header.lastActiveMs || 0;

    const pushEdited = (p) => {
      const clean = cleanDisplayPath(p);
      if (!clean) return;
      const key = process.platform === 'win32' ? clean.replace(/\\/g, '/').toLowerCase() : clean.replace(/\\/g, '/');
      if (!seenEdited.has(key)) { seenEdited.add(key); editedFiles.push(clean); }
    };
    const pushError = (e) => {
      const clean = String(e || '').replace(/\s+/g, ' ').trim();
      if (!clean) return;
      const short = clean.length > 180 ? clean.slice(0, 179) + '…' : clean;
      if (!seenErrors.has(short)) { seenErrors.add(short); errors.push(short); }
    };

    for (const mr of msgRows) {
      let mData;
      try { mData = JSON.parse(mr.data); } catch { continue; }
      const role = mData?.role === 'user' ? 'user' : mData?.role === 'assistant' ? 'assistant' : '';
      if (!role) continue;
      const ts = parseTimestampMs(mr.time_created);
      if (ts > lastActiveMs) lastActiveMs = ts;

      const texts = [];
      const thinkings = [];
      const toolNames = [];
      for (const part of partsByMsg.get(mr.id) || []) {
        if (part.type === 'text' && typeof part.text === 'string' && part.text.trim()) {
          texts.push(part.text.trim());
        } else if (part.type === 'reasoning' && typeof part.text === 'string' && part.text.trim()) {
          thinkings.push(part.text.trim());
        } else if (part.type === 'tool' && typeof part.tool === 'string') {
          toolNames.push(part.tool);
          if (WRITE_TOOL_NAMES.has(part.tool)) {
            for (const fp of extractPathFromToolArgs(part.tool, part.state?.input)) pushEdited(fp);
          }
          if (part.state?.status === 'error' && part.state?.error) {
            pushError(String(part.state.error));
          }
        }
      }
      const content = texts.join('\n\n').trim();
      const thinking = thinkings.join('\n\n').trim();
      if (!content && !thinking && !toolNames.length) continue;
      const msg = {
        stepIndex: messages.length,
        role,
        content: content.length > MAX_MESSAGE_CHARS ? content.slice(0, MAX_MESSAGE_CHARS) + '\n…(truncated)' : content,
        timestampMs: ts,
      };
      const model = mData.modelID || mData.model?.modelID || '';
      if (role === 'assistant' && model) msg.model = String(model);
      if (thinking) msg.thinking = thinking.slice(0, 4000);
      if (toolNames.length) msg.toolNames = Array.from(new Set(toolNames));
      messages.push(msg);
    }

    let activeSteps = [];
    try {
      const todos = db.prepare('SELECT content, status FROM todo WHERE session_id = ? ORDER BY position ASC').all(header.originalId);
      const hasActive = todos.some(t => ['in_progress', 'pending'].includes(String(t?.status || '')));
      if (hasActive) {
        activeSteps = todos
          .map(t => `- [${String(t?.status || 'pending').trim()}] ${String(t?.content || '').replace(/\s+/g, ' ').trim().slice(0, 140)}`)
          .filter(s => !s.endsWith('] '));
      }
    } catch {}

    return {
      id: header.id,
      originalId: header.originalId,
      source: 'opencode',
      title: header.title,
      workspace: header.workspace,
      workspacePath: header.workspacePath,
      gitBranch: '',
      lastActiveMs,
      sizeBytes: 0,
      messageCount: messages.length,
      messages,
      editedFiles,
      activeSteps,
      errors,
    };
  } catch {
    return null;
  } finally {
    try { db?.close(); } catch {}
  }
}

// ---------------------------------------------------------------------------
// Cursor SQLite Adapter (globalStorage/state.vscdb -> cursorDiskKV)
// ---------------------------------------------------------------------------

function extractCursorWorkspace(composerObj) {
  const candidates = [
    composerObj?.workspaceFolder,
    composerObj?.workspacePath,
    composerObj?.rootPath,
  ];
  for (const c of candidates) {
    if (typeof c === 'string' && c.trim()) return cleanDisplayPath(c);
  }
  const files = composerObj?.newlyCreatedFiles || composerObj?.context?.fileSelections || [];
  if (Array.isArray(files)) {
    for (const f of files) {
      const p = typeof f === 'string' ? f : (f?.uri?.fsPath || f?.fsPath || f?.path || '');
      if (typeof p === 'string' && p.trim()) {
        return cleanDisplayPath(path.dirname(p));
      }
    }
  }
  return '';
}

function discoverCursorHeaders(cursorDbPath) {
  const out = new Map();
  if (!DatabaseSync || !cursorDbPath) return out;
  try {
    if (!fs.existsSync(cursorDbPath)) return out;
  } catch {
    return out;
  }
  let db;
  try {
    db = new DatabaseSync(cursorDbPath, { open: true, readOnly: true });
    const rows = db.prepare("SELECT key, value FROM cursorDiskKV WHERE key LIKE 'composerData:%'").all();
    for (const r of rows) {
      if (!r?.value) continue;
      let obj;
      try { obj = JSON.parse(String(r.value)); } catch { continue; }
      const rawId = obj.composerId || String(r.key).slice('composerData:'.length);
      const origId = sanitizeIdPart(rawId);
      if (!origId) continue;

      const headers = Array.isArray(obj.fullConversationHeadersOnly) ? obj.fullConversationHeadersOnly : [];
      const inlineConv = Array.isArray(obj.conversation) ? obj.conversation : [];
      if (!headers.length && !inlineConv.length) continue;

      const cwd = extractCursorWorkspace(obj);
      const ws = workspaceNameFromPath(cwd) || 'Cursor';
      const firstText = inlineConv.find(b => b?.type === 1 && typeof b?.text === 'string' && b.text.trim())?.text || obj.text || '';
      const title = cleanCandidateTitle(obj.name) || cleanCandidateTitle(firstText) || origId.slice(0, 12);
      const lastActiveMs = parseTimestampMs(obj.lastUpdatedAt) || parseTimestampMs(obj.createdAt);
      const canonicalId = `cursor:${origId}`;
      out.set(canonicalId, {
        id: canonicalId,
        originalId: origId,
        source: 'cursor',
        dbPath: cursorDbPath,
        title,
        workspace: ws,
        workspacePath: cwd,
        gitBranch: '',
        lastActiveMs,
        sizeBytes: Buffer.byteLength(String(r.value), 'utf8'),
      });
    }
  } catch {
    return out;
  } finally {
    try { db?.close(); } catch {}
  }
  return out;
}

function parseCursorSession(cursorDbPath, header) {
  if (!DatabaseSync || !cursorDbPath || !header?.originalId) return null;
  let db;
  try {
    db = new DatabaseSync(cursorDbPath, { open: true, readOnly: true });
    const cRow = db.prepare('SELECT value FROM cursorDiskKV WHERE key = ?').get(`composerData:${header.originalId}`);
    if (!cRow?.value) return null;
    const composer = JSON.parse(String(cRow.value));

    let bubbles = [];
    if (Array.isArray(composer.fullConversationHeadersOnly) && composer.fullConversationHeadersOnly.length) {
      const stmt = db.prepare('SELECT value FROM cursorDiskKV WHERE key = ?');
      for (const h of composer.fullConversationHeadersOnly) {
        if (!h?.bubbleId) continue;
        const bRow = stmt.get(`bubbleId:${header.originalId}:${h.bubbleId}`);
        if (!bRow?.value) continue;
        try { bubbles.push(JSON.parse(String(bRow.value))); } catch {}
      }
    } else if (Array.isArray(composer.conversation)) {
      bubbles = composer.conversation;
    }

    const messages = [];
    const editedFiles = [];
    const seenEdited = new Set();
    const errors = [];
    const seenErrors = new Set();
    let lastActiveMs = header.lastActiveMs || 0;

    const pushEdited = (p) => {
      const clean = cleanDisplayPath(p);
      if (!clean) return;
      const key = process.platform === 'win32' ? clean.replace(/\\/g, '/').toLowerCase() : clean.replace(/\\/g, '/');
      if (!seenEdited.has(key)) { seenEdited.add(key); editedFiles.push(clean); }
    };
    const pushError = (e) => {
      const clean = String(e || '').replace(/\s+/g, ' ').trim();
      if (!clean) return;
      const short = clean.length > 180 ? clean.slice(0, 179) + '…' : clean;
      if (!seenErrors.has(short)) { seenErrors.add(short); errors.push(short); }
    };

    for (const b of bubbles) {
      if (!b || typeof b !== 'object') continue;
      const role = b.type === 1 ? 'user' : b.type === 2 ? 'assistant' : '';
      if (!role) continue;
      const ts = parseTimestampMs(b.createdAt || b.timingInfo?.clientEndTime || b.timingInfo?.clientStartTime);
      if (ts > lastActiveMs) lastActiveMs = ts;

      const text = typeof b.text === 'string' ? b.text.trim() : '';
      const thinking = typeof b.thinking?.text === 'string' ? b.thinking.text.trim() : '';
      const toolNames = [];
      if (b.toolFormerData && typeof b.toolFormerData === 'object') {
        const tName = String(b.toolFormerData.name || '').trim();
        if (tName) {
          toolNames.push(tName);
          if (WRITE_TOOL_NAMES.has(tName)) {
            for (const fp of extractPathFromToolArgs(tName, b.toolFormerData.params)) pushEdited(fp);
          }
        }
        if (b.toolFormerData.status === 'error' && b.toolFormerData.error) {
          pushError(typeof b.toolFormerData.error === 'string' ? b.toolFormerData.error : JSON.stringify(b.toolFormerData.error));
        }
      }

      if (!text && !thinking && !toolNames.length) continue;
      const msg = {
        stepIndex: messages.length,
        role,
        content: text.length > MAX_MESSAGE_CHARS ? text.slice(0, MAX_MESSAGE_CHARS) + '\n…(truncated)' : text,
        timestampMs: ts,
      };
      const model = b.modelInfo?.modelName || '';
      if (role === 'assistant' && model) msg.model = String(model);
      if (thinking) msg.thinking = thinking.slice(0, 4000);
      if (toolNames.length) msg.toolNames = toolNames;
      messages.push(msg);
    }

    const firstUser = messages.find(m => m.role === 'user' && m.content)?.content || '';
    const title = cleanCandidateTitle(composer.name) || cleanCandidateTitle(firstUser) || header.title;
    return {
      id: header.id,
      originalId: header.originalId,
      source: 'cursor',
      title,
      workspace: header.workspace,
      workspacePath: header.workspacePath,
      gitBranch: '',
      lastActiveMs,
      sizeBytes: header.sizeBytes || 0,
      messageCount: messages.length,
      messages,
      editedFiles,
      activeSteps: [],
      errors,
    };
  } catch {
    return null;
  } finally {
    try { db?.close(); } catch {}
  }
}

// ---------------------------------------------------------------------------
// Fast Batch Body Search for Codex SQLite
// ---------------------------------------------------------------------------

function searchCodexSqliteBody(codexRoot, qLower) {
  const hits = new Map(); // originalId -> snippet
  const indexedThreadIds = new Set();
  if (!DatabaseSync || !codexRoot || !qLower) return { hasDb: false, indexedThreadIds, hits };
  const thPath = findHighestNumberedFile(codexRoot, 'thread_history_', '.sqlite');
  if (!thPath) return { hasDb: false, indexedThreadIds, hits };
  let db;
  let hasDb = false;
  try {
    db = new DatabaseSync(thPath, { open: true, readOnly: true });
    for (const r of db.prepare('SELECT DISTINCT thread_id FROM thread_items').all()) {
      const origId = sanitizeIdPart(r.thread_id);
      if (origId) indexedThreadIds.add(origId);
    }
    hasDb = true;
    const rows = db.prepare(
      "SELECT thread_id, item_type, item_json FROM thread_items WHERE item_type IN ('userMessage','agentMessage') AND INSTR(LOWER(item_json), ?) > 0 LIMIT 400",
    ).all(qLower);
    for (const r of rows) {
      const origId = sanitizeIdPart(r.thread_id);
      if (!origId || hits.has(origId)) continue;
      let text = '';
      try {
        const obj = JSON.parse(r.item_json);
        if (r.item_type === 'agentMessage') text = String(obj.text || '');
        else if (typeof obj.content === 'string') text = obj.content;
        else if (Array.isArray(obj.content)) text = obj.content.map(b => (typeof b === 'string' ? b : (b?.text || ''))).join(' ');
      } catch {
        continue;
      }
      const lower = text.toLowerCase();
      const pos = lower.indexOf(qLower);
      if (pos < 0) continue;
      const start = Math.max(0, pos - 36);
      const slice = text.slice(start).replace(/\s+/g, ' ').trim();
      hits.set(origId, (start > 0 ? '…' : '') + (slice.length > 120 ? slice.slice(0, 119) + '…' : slice));
    }
  } catch {
    return { hasDb: false, indexedThreadIds: new Set(), hits };
  } finally {
    try { db?.close(); } catch {}
  }
  return { hasDb, indexedThreadIds, hits };
}

// ---------------------------------------------------------------------------
// Unified Read-Only Discovery, Search & Detail
// ---------------------------------------------------------------------------

function discoverLiveExternalHeaders({ codexDir, claudeDir, cursorDb, opencodeDb, source = 'all' }) {
  const byId = new Map();
  const wantCodex = source === 'all' || source === 'codex';
  const wantClaude = source === 'all' || source === 'claude-code';
  const wantCursor = source === 'all' || source === 'cursor';
  const wantOpenCode = source === 'all' || source === 'opencode';

  if (wantCodex && codexDir) {
    const codexRoot = resolveCodexRootDir(codexDir);
    const indexNames = readCodexSessionIndexNames(codexRoot);

    const sqliteThreads = readCodexThreadsFromSqlite(codexRoot, indexNames);
    for (const [id, entry] of sqliteThreads.entries()) {
      byId.set(id, entry);
    }

    const scanDirs = [codexDir];
    const archivedDir = path.join(codexRoot, 'archived_sessions');
    if (archivedDir !== codexDir && fs.existsSync(archivedDir)) scanDirs.push(archivedDir);
    for (const dir of scanDirs) {
      for (const fp of collectJsonlFiles(dir, 4)) {
        try {
          const st = fs.statSync(fp);
          if (st.size === 0) continue;
          const entry = scanCodexHeader(fp, st);
          const idxTitle = indexNames.get(entry.originalId);
          if (idxTitle) entry.title = idxTitle;
          entry.codexRoot = codexRoot;
          const prev = byId.get(entry.id);
          if (!prev) {
            byId.set(entry.id, entry);
          } else {
            if (!prev.filePath) prev.filePath = entry.filePath;
            if (!prev.sizeBytes && entry.sizeBytes) prev.sizeBytes = entry.sizeBytes;
            if (entry.lastActiveMs > prev.lastActiveMs) prev.lastActiveMs = entry.lastActiveMs;
          }
        } catch {}
      }
    }
  }
  if (wantClaude && claudeDir) {
    for (const fp of collectJsonlFiles(claudeDir, 2)) {
      try {
        const st = fs.statSync(fp);
        if (st.size === 0) continue;
        const entry = scanClaudeHeader(fp, st);
        const prev = byId.get(entry.id);
        if (!prev || entry.lastActiveMs > prev.lastActiveMs) byId.set(entry.id, entry);
      } catch {}
    }
  }
  if (wantCursor && cursorDb) {
    for (const [id, entry] of discoverCursorHeaders(cursorDb).entries()) {
      byId.set(id, entry);
    }
  }
  if (wantOpenCode && opencodeDb) {
    for (const [id, entry] of discoverOpenCodeHeaders(opencodeDb).entries()) {
      byId.set(id, entry);
    }
  }
  return byId;
}

export function listExternalSessions({
  codexDir = '',
  claudeDir = '',
  cursorDb = '',
  opencodeDb = '',
  source = 'all',
  query = '',
  workspace = '',
  limit = 50,
} = {}) {
  const normSource = ['all', 'codex', 'claude-code', 'cursor', 'opencode'].includes(source) ? source : 'all';
  const liveMap = discoverLiveExternalHeaders({ codexDir, claudeDir, cursorDb, opencodeDb, source: normSource });

  const q = String(query || '').trim().toLowerCase();
  const wsFilter = String(workspace || '').trim().toLowerCase();
  const codexRoot = codexDir ? resolveCodexRootDir(codexDir) : '';
  const codexSearch = q && codexRoot && (normSource === 'all' || normSource === 'codex')
    ? searchCodexSqliteBody(codexRoot, q)
    : { hasDb: false, indexedThreadIds: new Set(), hits: new Map() };
  const out = [];

  for (const item of liveMap.values()) {
    if (wsFilter) {
      const wsName = String(item.workspace || '').toLowerCase();
      const wsPath = String(item.workspacePath || '').toLowerCase();
      if (wsName !== wsFilter && !wsName.includes(wsFilter) && !wsPath.includes(wsFilter)) continue;
    }

    let snippet = '';
    let messageCount = 0;
    if (q) {
      const titleHit = String(item.title || '').toLowerCase().includes(q)
        || String(item.workspace || '').toLowerCase().includes(q)
        || String(item.workspacePath || '').toLowerCase().includes(q);
      let bodyHit = false;
      if (!titleHit) {
        if (item.source === 'codex' && codexSearch.hits.has(item.originalId)) {
          bodyHit = true;
          snippet = codexSearch.hits.get(item.originalId);
        } else {
          let detail = null;
          try {
            if (item.source === 'codex' && item.filePath && (!codexSearch.hasDb || !codexSearch.indexedThreadIds.has(item.originalId))) {
              detail = parseCodexSessionFile(item.filePath);
            } else if (item.source === 'claude-code' && item.filePath) {
              detail = parseClaudeSessionFile(item.filePath);
            } else if (item.source === 'cursor' && item.dbPath) {
              detail = parseCursorSession(item.dbPath, item);
            } else if (item.source === 'opencode' && item.dbPath) {
              detail = parseOpenCodeSession(item.dbPath, item);
            }
          } catch {}
          if (detail && Array.isArray(detail.messages)) {
            messageCount = detail.messages.length;
            const hitMsg = detail.messages.find(m => String(m.content || '').toLowerCase().includes(q));
            if (hitMsg) {
              bodyHit = true;
              const lower = hitMsg.content.toLowerCase();
              const pos = lower.indexOf(q);
              const start = Math.max(0, pos - 36);
              const slice = hitMsg.content.slice(start).replace(/\s+/g, ' ');
              snippet = (start > 0 ? '…' : '') + (slice.length > 120 ? slice.slice(0, 119) + '…' : slice);
            }
          }
        }
      }
      if (!titleHit && !bodyHit) continue;
    }

    out.push({
      id: item.id,
      originalId: item.originalId,
      source: item.source,
      title: item.title,
      workspace: item.workspace,
      workspacePath: item.workspacePath,
      gitBranch: item.gitBranch || '',
      lastActiveMs: item.lastActiveMs,
      sizeBytes: item.sizeBytes,
      messageCount,
      hasTranscript: true,
      archived: false,
      codexArchived: Boolean(item.codexArchived),
      snippet,
    });
  }

  out.sort((a, b) => (b.lastActiveMs - a.lastActiveMs) || (b.sizeBytes - a.sizeBytes));
  if (limit === Infinity) return out;
  const cap = Math.max(1, Math.min(1000, Number(limit) || 500));
  return out.slice(0, cap);
}

export function getExternalSessionDetail({ codexDir = '', claudeDir = '', cursorDb = '', opencodeDb = '' }, canonicalId) {
  const parsed = parseExternalSessionId(canonicalId);
  if (!parsed) throw new Error(`Invalid external session ID: ${canonicalId}`);

  const liveMap = discoverLiveExternalHeaders({ codexDir, claudeDir, cursorDb, opencodeDb, source: parsed.source });
  const liveEntry = liveMap.get(parsed.canonicalId);

  if (liveEntry) {
    let detail = null;
    if (parsed.source === 'codex') {
      detail = parseCodexThreadFromSqlite(liveEntry.codexRoot || resolveCodexRootDir(codexDir), liveEntry);
      if (!detail && liveEntry.filePath) {
        detail = parseCodexSessionFile(liveEntry.filePath);
        if (liveEntry.title) detail.title = liveEntry.title;
      }
    } else if (parsed.source === 'claude-code' && liveEntry.filePath) {
      detail = parseClaudeSessionFile(liveEntry.filePath);
    } else if (parsed.source === 'cursor' && liveEntry.dbPath) {
      detail = parseCursorSession(liveEntry.dbPath, liveEntry);
    } else if (parsed.source === 'opencode' && liveEntry.dbPath) {
      detail = parseOpenCodeSession(liveEntry.dbPath, liveEntry);
    }
    if (detail) {
      return {
        ...detail,
        detectedProjectConfigs: detectProjectConfigs(detail.workspacePath),
      };
    }
  }
  throw new Error(`External session not found: ${canonicalId}`);
}
