#!/usr/bin/env node
'use strict';

// Regravity Post-Compact Context Rehydration Hook (PreInvocation).
// Read-only on Antigravity transcripts; exits with {} in <1ms on unchanged turns
// via byte-size fast path, scans backward from compaction, redacts inline secrets,
// and enforces a strict time and section-prioritized byte budget.
const childProcess = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const SOFT_DEADLINE_MS = Date.now() + 5500;
const RAW_MAX_BYTES = Number.parseInt(process.env.REGRAVITY_REHYDRATE_MAX_BYTES || '16384', 10);
const MAX_BYTES = Number.isFinite(RAW_MAX_BYTES) ? Math.max(4096, Math.min(32768, RAW_MAX_BYTES)) : 16384;
const COLD_START_STEP_GAP = 12;
const TAIL_OVERLAP_BYTES = 128;

const WRITE_TOOLS = new Set([
    'write_file', 'edit_file', 'replace_file_content', 'multi_replace_file_content', 'write_to_file',
]);
const READ_TOOLS = new Set(['read_file', 'view_file', 'view_file_outline', 'view_code_item']);
const PATH_KEYS = ['Path', 'TargetFile', 'AbsolutePath', 'path', 'file_path', 'filepath'];
const PINNED_BASENAMES = new Set([
    'agents.md', 'claude.md', 'gemini.md', 'skill.md', 'readme.md',
    'protocol.md', 'active.md', 'memory.md',
]);
const ACTIVE_STEP_STATUSES = new Set(['in_progress', 'pending', 'failed']);
const MAX_PROMPT_CHARS = 2400;
const PROMPT_ITEM_LIMIT = 240;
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

function selectUserPromptLines(prompts) {
    const n = prompts.length;
    if (!n) return [];
    const trimmed = prompts.map(item => truncateText(item, PROMPT_ITEM_LIMIT));
    // Budget for numbering and separators so short corrections fit alongside recent turns.
    const costs = trimmed.map(text => Array.from(text).length + 16);
    const totalChars = costs.reduce((sum, cost) => sum + cost, 0);

    let keptIndices;
    if (totalChars <= MAX_PROMPT_CHARS) {
        keptIndices = Array.from({ length: n }, (_, i) => i);
    } else {
        const kept = new Set([0, n - 1]);
        let usedChars = costs[0] + costs[n - 1];
        for (let i = n - 2; i >= 1; i--) {
            if (isTrivialAck(prompts[i])) continue;
            if (usedChars + costs[i] > MAX_PROMPT_CHARS) continue;
            kept.add(i);
            usedChars += costs[i];
        }
        for (let i = n - 2; i >= 1; i--) {
            if (kept.has(i)) continue;
            if (usedChars + costs[i] > MAX_PROMPT_CHARS) continue;
            kept.add(i);
            usedChars += costs[i];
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
            if (idx === prev + 2) {
                lines.push(`- (… #${prev + 2} omitted …)`);
            } else {
                lines.push(`- (… #${prev + 2}–#${idx} omitted …)`);
            }
        }
        const label = idx === 0 && n > 1 ? '#1, Initial' : '#' + (idx + 1);
        lines.push(`- (${label}) ${trimmed[idx]}`);
        prev = idx;
    }
    return lines;
}

const SECRET_PATTERNS = [
    /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
    /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/gi,
    /\b(?:ya29\.[A-Za-z0-9_-]{16,}|AIza[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{16,}|xox[baprs]-[A-Za-z0-9-]{12,}|AKIA[0-9A-Z]{16})\b/g,
    /\b((?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|bot[_-]?token|password|passwd|secret)["']?\s*[:=]\s*)(?:"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|[^\s"',;}{]+)/gi,
    /([?&](?:api[_-]?key|access[_-]?token|token|client[_-]?secret|key|secret)=)[^&\s"'#]+/gi,
];

function emit(obj) {
    process.stdout.write(JSON.stringify(obj) + '\n');
}

function redactSecrets(text) {
    if (!text) return '';
    let out = String(text);
    out = out.replace(SECRET_PATTERNS[0], '[REDACTED_KEY]');
    out = out.replace(SECRET_PATTERNS[1], 'Bearer [REDACTED]');
    out = out.replace(SECRET_PATTERNS[2], '[REDACTED]');
    out = out.replace(SECRET_PATTERNS[3], '$1[REDACTED]');
    out = out.replace(SECRET_PATTERNS[4], '$1[REDACTED]');
    return out;
}

function statRegularNonSymlinkFile(filePath) {
    try {
        const st = fs.lstatSync(filePath);
        return st.isFile() && !st.isSymbolicLink() ? st : null;
    } catch {
        return null;
    }
}

function isRegularNonSymlinkFile(filePath) {
    return statRegularNonSymlinkFile(filePath) !== null;
}

function isRealDirectory(dirPath) {
    try {
        const st = fs.lstatSync(dirPath);
        return st.isDirectory() && !st.isSymbolicLink();
    } catch {
        return false;
    }
}

function resolveTranscriptPath(payload) {
    if (typeof payload.transcriptPath === 'string' && payload.transcriptPath.trim()) {
        const direct = path.resolve(payload.transcriptPath.trim());
        if (path.basename(direct) === 'transcript.jsonl'
            && isRealDirectory(path.dirname(direct))
            && isRegularNonSymlinkFile(direct)) {
            return direct;
        }
    }
    const cid = String(payload.conversationId || payload.cascadeId || '').trim();
    if (!cid || !/^[A-Za-z0-9_-]{8,128}$/.test(cid)) return null;
    const home = os.homedir();
    for (const product of ['antigravity', 'antigravity-cli', 'antigravity-ide']) {
        const logsDir = path.join(home, '.gemini', product, 'brain', cid, '.system_generated', 'logs');
        const candidate = path.join(logsDir, 'transcript.jsonl');
        if (isRealDirectory(logsDir) && isRegularNonSymlinkFile(candidate)) {
            return candidate;
        }
    }
    return null;
}

function cleanUserPrompt(raw) {
    if (typeof raw !== 'string') return '';
    const match = /<USER_REQUEST>\s*([\s\S]*?)\s*<\/USER_REQUEST>/i.exec(raw);
    let body = match ? match[1] : raw;
    body = body.replace(/<ADDITIONAL_METADATA>[\s\S]*?<\/ADDITIONAL_METADATA>/gi, '');
    body = body.replace(/<USER_SETTINGS_CHANGE>[\s\S]*?<\/USER_SETTINGS_CHANGE>/gi, '');
    body = redactSecrets(body).replace(/\s+/g, ' ').trim();
    if (/^\/compact$/i.test(body)) return '';
    return body;
}

const EPHEMERAL_PATH_RE = /[\\/]\.gemini[\\/][^\\/]+[\\/]brain[\\/][^\\/]+[\\/](?:scratch|\.system_generated)(?:[\\/]|$)/i;

function isEphemeralPath(filePath) {
    return typeof filePath === 'string' && EPHEMERAL_PATH_RE.test(filePath);
}

function isPinnedDoc(filePath) {
    if (typeof filePath !== 'string' || !filePath) return false;
    const norm = filePath.replace(/\\/g, '/');
    const base = path.posix.basename(norm).toLowerCase();
    if (PINNED_BASENAMES.has(base)) return true;
    if (/(?:plan|design|spec)\.md$/i.test(base)) return true;
    if (/(?:^|\/)memory\/[^/]+\.md$/i.test(norm)) return true;
    if (/\/\.gemini\/[^/]+\/brain\/[^/]+\/[^/]+\.md$/i.test(norm)) return true;
    return false;
}

function pathKey(filePath) {
    const normalized = String(filePath || '').replace(/\\/g, '/');
    return process.platform === 'win32' ? normalized.toLowerCase() : normalized;
}

function truncateText(text, limit) {
    const arr = Array.from(String(text || '').trim());
    if (arr.length <= limit) return arr.join('');
    if (limit <= 1) return '…';
    return arr.slice(0, limit - 1).join('').trimEnd() + '…';
}

function parseToolArgs(rawArgs) {
    if (!rawArgs || typeof rawArgs !== 'object') return {};
    const out = {};
    for (const [k, v] of Object.entries(rawArgs)) {
        if (typeof v === 'string' && v.length >= 2) {
            const first = v[0], last = v[v.length - 1];
            if ((first === '"' && last === '"') || (first === '[' && last === ']') || (first === '{' && last === '}')) {
                try { out[k] = JSON.parse(v); continue; } catch { /* keep raw */ }
            }
        }
        out[k] = v;
    }
    return out;
}

function readTailUtf8(filePath, offset, totalSize) {
    const start = Math.max(0, offset - TAIL_OVERLAP_BYTES);
    const len = totalSize - start;
    if (len <= 0) return '';
    let fd = -1;
    try {
        fd = fs.openSync(filePath, 'r');
        const buf = Buffer.allocUnsafe(len);
        const bytesRead = fs.readSync(fd, buf, 0, len, start);
        return buf.toString('utf8', 0, bytesRead);
    } finally {
        if (fd !== -1) {
            try { fs.closeSync(fd); } catch { /* ignore */ }
        }
    }
}

function writeStateFile(statePath, data) {
    if (fs.existsSync(statePath) && !isRegularNonSymlinkFile(statePath)) return;
    const body = JSON.stringify(data) + '\n';
    const tmpPath = statePath + '.tmp.' + process.pid + '.' + crypto.randomBytes(4).toString('hex');
    try {
        fs.writeFileSync(tmpPath, body, 'utf8');
        let lastErr = null;
        for (let attempt = 0; attempt < 3; attempt++) {
            try {
                fs.renameSync(tmpPath, statePath);
                lastErr = null;
                break;
            } catch (err) {
                lastErr = err;
                if (err?.code !== 'EPERM' && err?.code !== 'EBUSY') break;
                sleepSync((attempt + 1) * 15);
            }
        }
        if (lastErr) throw lastErr;
    } catch {
        try { fs.unlinkSync(tmpPath); } catch { /* ignore */ }
    }
}

function extractStepFailure(obj) {
    if (!obj || obj.type !== 'GENERIC') return '';
    if (obj.status === 'ERROR') {
        let msg = typeof obj.error === 'string' && obj.error.trim()
            ? obj.error.trim()
            : String(obj.content || '');
        msg = msg
            .replace(/^Created At:.*$/gm, '')
            .replace(/^Completed At:.*$/gm, '')
            .replace(/^Encountered error in step execution:\s*/im, '')
            .replace(/\s+/g, ' ')
            .trim();
        return msg ? truncateText(redactSecrets(msg), 180) : '';
    }
    if (obj.status === 'DONE' && typeof obj.content === 'string') {
        const exitMatch = /Command exited with code (?!0\b)(-?\d+)\./.exec(obj.content);
        if (!exitMatch) return '';
        const code = exitMatch[1];
        const outIdx = obj.content.indexOf('Command output:');
        let detail = '';
        if (outIdx !== -1) {
            const snippetLines = obj.content
                .slice(outIdx + 'Command output:'.length)
                .split(/\r?\n/)
                .map(l => l.trim())
                .filter(Boolean)
                .slice(0, 2);
            detail = snippetLines.join(' ').replace(/\s+/g, ' ').trim();
        }
        const summary = detail
            ? `Command exited with code ${code}: ${detail}`
            : `Command exited with code ${code}`;
        return truncateText(redactSecrets(summary), 180);
    }
    return '';
}

function getWorkspaceGitSnapshot(payload) {
    const candidates = [];
    if (typeof payload.cwd === 'string' && payload.cwd.trim()) candidates.push(payload.cwd.trim());
    if (Array.isArray(payload.workspacePaths)) {
        for (const p of payload.workspacePaths) {
            if (typeof p === 'string' && p.trim()) candidates.push(p.trim());
        }
    }
    const wsDir = candidates.map(p => path.resolve(p)).find(isRealDirectory);
    if (!wsDir) return [];
    const execOpts = {
        windowsHide: true,
        timeout: 800,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
    };
    let porcelain = '';
    try {
        porcelain = childProcess.execFileSync('git', ['-C', wsDir, 'status', '--porcelain=v1', '--branch'], execOpts);
    } catch {
        return [];
    }
    const rawLines = porcelain.split(/\r?\n/).filter(Boolean);
    if (!rawLines.length) return [];
    const out = [];
    if (rawLines[0].startsWith('## ')) {
        out.push('- Branch: ' + truncateText(redactSecrets(rawLines[0].slice(3).trim()), 120));
    }
    try {
        const head = childProcess.execFileSync('git', ['-C', wsDir, 'log', '-1', '--oneline'], execOpts).trim();
        if (head) out.push('- HEAD: ' + truncateText(redactSecrets(head), 140));
    } catch {
        // Unborn HEAD or empty repository.
    }
    const dirty = rawLines[0].startsWith('## ') ? rawLines.slice(1) : rawLines;
    if (!dirty.length) {
        out.push('- Working tree: clean');
    } else {
        out.push(`- Dirty files (${dirty.length}):`);
        for (const item of dirty.slice(0, 10)) {
            out.push('  - ' + truncateText(redactSecrets(item), 140));
        }
        if (dirty.length > 10) {
            out.push(`  - … (+${dirty.length - 10} more)`);
        }
    }
    return out;
}

function resolveConversationId(payload, transcriptPath) {
    const direct = String(payload.conversationId || payload.cascadeId || '').trim();
    if (direct && /^[A-Za-z0-9_-]{8,128}$/.test(direct)) return direct;
    if (typeof transcriptPath === 'string' && transcriptPath) {
        const m = /[\\/]brain[\\/]([A-Za-z0-9_-]{8,128})[\\/]\.system_generated[\\/]logs[\\/]transcript\.jsonl$/i.exec(transcriptPath);
        if (m) return m[1];
    }
    return '';
}

function bookmarkFileCandidates() {
    // Match MCP's active store. Never inject a shadow copy of a disabled or
    // consumed pin while the plugin is migrating its standalone data.
    const override = process.env.REGRAVITY_BOOKMARKS_PATH?.trim();
    if (override) return [path.resolve(override)];
    let cache;
    if (process.platform === 'win32' && process.env.LOCALAPPDATA) {
        cache = process.env.LOCALAPPDATA;
    } else if (process.platform === 'darwin') {
        cache = path.join(os.homedir(), 'Library', 'Caches');
    } else {
        cache = process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache');
    }
    const desktop = path.join(cache, 'Regravity');
    if (!isRealDirectory(desktop) && process.env.PLUGIN_DATA) {
        return [path.join(process.env.PLUGIN_DATA, 'bookmarks.json')];
    }
    return [path.join(desktop, 'session-bookmarks.json')];
}

function bookmarkFilesSignature(candidates) {
    const parts = [];
    for (const filePath of candidates) {
        const st = statRegularNonSymlinkFile(filePath);
        if (st) parts.push(`${filePath}|${Math.floor(st.mtimeMs)}|${st.size}`);
    }
    return parts.join(';');
}

function resolveInjectMode(item) {
    if (!item || typeof item !== 'object') return 'off';
    if (item.injectMode === 'once' || item.injectMode === 'always' || item.injectMode === 'off') {
        return item.injectMode;
    }
    if (item.pinnedToMemory === true) return 'always';
    return 'off';
}

function formatBookmarkLines(items, maxBudget, onIncluded) {
    if (!Array.isArray(items) || !items.length) return [];
    const sorted = [...items].sort((a, b) => (Number(a.createdAtMs) || 0) - (Number(b.createdAtMs) || 0));
    const lines = [];
    let budget = maxBudget || 3600;
    for (const item of sorted) {
        const note = truncateText(redactSecrets(String(item.note || '')).replace(/\s+/g, ' ').trim(), 180);
        const excerpt = truncateText(redactSecrets(String(item.excerpt || '')).replace(/\s+/g, ' ').trim(), 420);
        let line = '';
        if (note && excerpt) line = `- **${note}**: ${excerpt}`;
        else if (note) line = `- ${note}`;
        else if (excerpt) line = `- ${excerpt}`;
        if (!line) continue;
        const cost = Buffer.byteLength(line, 'utf8') + 1;
        if (lines.length > 0 && cost > budget) break;
        budget -= cost;
        lines.push(line);
        onIncluded?.(item);
    }
    return lines;
}

function bookmarkKey(item) {
    return String(item.id || `${item.stepIndex}|${item.anchorHash || ''}|${item.excerpt || ''}|${item.note || ''}`);
}

function loadPinnedInjectionGroups(conversationId, candidatesArg) {
    if (!conversationId) return { alwaysLines: [], onceLines: [], onceHits: new Map() };
    const targetId = conversationId.toLowerCase();
    const candidates = candidatesArg || bookmarkFileCandidates();

    const seenIds = new Set();
    const alwaysItems = [];
    const onceItems = [];
    const onceHits = new Map();
    for (const filePath of candidates) {
        if (!filePath || !isRegularNonSymlinkFile(filePath)) continue;
        try {
            const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
            const list = Array.isArray(parsed?.bookmarks) ? parsed.bookmarks : [];
            for (const item of list) {
                if (!item || typeof item !== 'object') continue;
                if (String(item.sessionId || '').trim().toLowerCase() !== targetId) continue;
                const mode = resolveInjectMode(item);
                if (mode === 'off') continue;
                const dedupeKey = bookmarkKey(item);
                if (seenIds.has(dedupeKey)) continue;
                seenIds.add(dedupeKey);
                if (mode === 'once') {
                    onceItems.push({ ...item, filePath });
                } else {
                    alwaysItems.push(item);
                }
            }
        } catch {
            // Ignore malformed or unreadable bookmark stores.
        }
    }
    return {
        alwaysLines: formatBookmarkLines(alwaysItems, 3600),
        onceLines: formatBookmarkLines(onceItems, 2400, item => {
            if (!onceHits.has(item.filePath)) onceHits.set(item.filePath, new Set());
            onceHits.get(item.filePath).add(bookmarkKey(item));
        }),
        onceHits,
    };
}

const SLEEP_BUF = typeof SharedArrayBuffer === 'function' ? new Int32Array(new SharedArrayBuffer(4)) : null;

function sleepSync(ms) {
    if (ms <= 0) return;
    if (SLEEP_BUF && typeof Atomics?.wait === 'function') {
        Atomics.wait(SLEEP_BUF, 0, 0, ms);
    }
}

function withFileLockSync(filePath, fn, { waitMs = 2000, staleMs = 10000, pollMs = 15 } = {}) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const lockPath = `${filePath}.lock`;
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
                throw new Error('Bookmarks file is locked by another process');
            }
            sleepSync(pollMs);
            continue;
        }
        try {
            fs.writeSync(fd, token);
        } finally {
            try { fs.closeSync(fd); } catch {}
        }
        try {
            return fn();
        } finally {
            try {
                if (fs.readFileSync(lockPath, 'utf8').trim() === token) {
                    fs.unlinkSync(lockPath);
                }
            } catch {}
        }
    }
}

function consumeOnceBookmarks(onceHits, conversationId) {
    const targetId = String(conversationId || '').toLowerCase();
    for (const [filePath, ids] of onceHits) {
        if (!filePath || !isRegularNonSymlinkFile(filePath)) continue;
        try {
            withFileLockSync(filePath, () => {
                if (!isRegularNonSymlinkFile(filePath)) return;
                const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
                if (!parsed || !Array.isArray(parsed.bookmarks)) return;
                let changed = false;
                const nowMs = Date.now();
                for (const item of parsed.bookmarks) {
                    if (!item || typeof item !== 'object') continue;
                    if (String(item.sessionId || '').trim().toLowerCase() !== targetId) continue;
                    if (resolveInjectMode(item) !== 'once') continue;
                    if (!ids.has(bookmarkKey(item))) continue;
                    item.injectMode = 'off';
                    item.pinnedToMemory = false;
                    item.updatedAtMs = nowMs;
                    changed = true;
                }
                if (!changed) return;
                const tmp = `${filePath}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
                try {
                    fs.writeFileSync(tmp, JSON.stringify(parsed, null, 2) + '\n', { mode: 0o600 });
                    let lastErr = null;
                    for (let attempt = 0; attempt < 3; attempt++) {
                        try {
                            fs.renameSync(tmp, filePath);
                            lastErr = null;
                            break;
                        } catch (err) {
                            lastErr = err;
                            if (err?.code !== 'EPERM' && err?.code !== 'EBUSY') break;
                            sleepSync((attempt + 1) * 15);
                        }
                    }
                    if (lastErr) throw lastErr;
                } catch {
                    try { fs.unlinkSync(tmp); } catch { /* ignore */ }
                }
            });
        } catch {
            // Best-effort reset; never fail the hook.
        }
    }
}

function hashPinnedLines(lines) {
    if (!Array.isArray(lines) || !lines.length) return '';
    return crypto.createHash('sha256').update(lines.join('\n')).digest('hex').slice(0, 12);
}

function inspectPinnedDelta(conversationId, prevState) {
    const candidates = bookmarkFileCandidates();
    const fileSig = bookmarkFilesSignature(candidates);
    const prevHash = typeof prevState?.lastPinsHash === 'string' ? prevState.lastPinsHash : '';
    if (prevState && typeof prevState.lastPinsFileSig === 'string' && prevState.lastPinsFileSig === fileSig) {
        return { changed: false, cleared: false, fileSig, hash: prevHash, lines: [], onceLines: [], onceHits: new Map() };
    }
    const groups = loadPinnedInjectionGroups(conversationId, candidates);
    const hash = hashPinnedLines(groups.alwaysLines);
    return {
        changed: hash !== prevHash,
        cleared: hash === '' && prevHash !== '',
        fileSig,
        hash,
        lines: groups.alwaysLines,
        onceLines: groups.onceLines,
        onceHits: groups.onceHits,
    };
}

function buildPinnedDeltaMarkdown(lines, cleared, onceLines) {
    const sections = [];
    if (Array.isArray(onceLines) && onceLines.length) {
        sections.push([
            '[Regravity Context Reference]',
            'The user attached the following pinned reference(s) for this turn only:',
            '',
            ...onceLines,
        ].join('\n'));
    }
    if (cleared) {
        sections.push('[Regravity Pinned Constraints Updated]\nAll previously pinned constraints for this conversation have been removed by the user.');
    } else if (Array.isArray(lines) && lines.length) {
        sections.push([
            '[Regravity Pinned Constraints Updated]',
            'Active pinned constraints and bookmarks for this conversation were updated. Keep them in mind for this and subsequent turns:',
            '',
            ...lines,
        ].join('\n'));
    }
    return sections.join('\n\n');
}

function buildRecoveryMarkdown(data) {
    const headerLines = [
        '[Regravity Context Recovery]',
        'Context compaction occurred earlier in this conversation. Redacted hard-state snapshot:',
    ];
    if (data.hasHistoricalMedia) {
        headerLines.push(
            '> Note: Any images or media attached alongside <CONTEXT_SUMMARY> are historical attachments from before compaction, not new inputs for this turn — do not act on them unless the user explicitly refers to them.'
        );
    }

    const blocks = [];
    if (Array.isArray(data.onceMemoryLines) && data.onceMemoryLines.length) {
        // Reserve the 2400-byte batch ahead of trimmable blocks. Even the
        // minimum recovery budget (4096 bytes) fits it and the fixed header.
        headerLines.push('', '### One-Time Context References (User-Attached)', ...data.onceMemoryLines);
    }
    const includedPins = [...data.pinnedMemoryLines];
    if (includedPins.length) {
        blocks.push({ priority: 0, title: '### Pinned Constraints & Decisions (User-Pinned)', items: includedPins });
    }
    if (data.gitLines.length) {
        blocks.push({ priority: 1, title: '### Workspace Git Snapshot', items: [...data.gitLines] });
    }
    if (data.activeSteps.length) {
        blocks.push({ priority: 2, title: '### Active Plan & Steps', items: [...data.activeSteps] });
    }
    if (data.toolErrors.length) {
        blocks.push({ priority: 3, title: '### Recent Tool & Command Failures', items: data.toolErrors.map(e => '- ' + e) });
    }
    if (data.editedFiles.length) {
        blocks.push({ priority: 4, title: '### Recently Modified Files', items: data.editedFiles.map(p => '- ' + redactSecrets(p)) });
    }
    if (data.pinnedDocs.length) {
        blocks.push({ priority: 5, title: '### Pinned Reference Docs', items: data.pinnedDocs.map(p => '- ' + redactSecrets(p)) });
    }
    if (data.prompts.length) {
        blocks.push({ priority: 6, title: '### User Requests', items: selectUserPromptLines(data.prompts), trimFromFront: true });
    }
    if (data.inspectedFiles.length) {
        blocks.push({ priority: 7, title: '### Recently Inspected Files', items: data.inspectedFiles.map(p => '- ' + redactSecrets(p)) });
    }
    if (data.actions.length) {
        blocks.push({ priority: 8, title: '### Recent Actions', items: data.actions.map(a => '- ' + truncateText(redactSecrets(a), 180)) });
    }

    function render() {
        const lines = [...headerLines];
        for (const blk of blocks) {
            if (blk.items.length) {
                lines.push('', blk.title, ...blk.items);
            }
        }
        return lines.join('\n');
    }

    let markdown = render();
    if (Buffer.byteLength(markdown, 'utf8') > MAX_BYTES) {
        const byLowestPriority = [...blocks].sort((a, b) => b.priority - a.priority);
        for (const blk of byLowestPriority) {
            while (blk.items.length > 0 && Buffer.byteLength(markdown, 'utf8') > MAX_BYTES) {
                if (blk.trimFromFront) {
                    const dropIdx = blk.items.length > 1 && blk.items[0].startsWith('> ') ? 1 : 0;
                    blk.items.splice(dropIdx, 1);
                    if (blk.items.length === 1 && blk.items[0].startsWith('> ')) blk.items.length = 0;
                } else {
                    blk.items.pop();
                }
                markdown = render();
            }
            if (Buffer.byteLength(markdown, 'utf8') <= MAX_BYTES) break;
        }
    }
    while (Buffer.byteLength(markdown, 'utf8') > MAX_BYTES && markdown.length > 256) {
        markdown = markdown.slice(0, Math.floor(markdown.length * 0.85)).trimEnd() + '\n…(truncated)';
    }
    return { markdown, includedPins };
}

function main() {
    const pluginDataDir = process.env.PLUGIN_DATA;
    if (pluginDataDir) {
        try {
            if (require('./desktop-hooks.cjs').handlesMemory()) {
                emit({});
                return;
            }
        } catch {
            // Older or partially updated plugin bundle: keep the local hook available.
        }
        try {
            const cfg = JSON.parse(fs.readFileSync(path.join(pluginDataDir, 'settings.json'), 'utf8'));
            if (cfg && cfg.memoryAidEnabled === false) {
                emit({});
                return;
            }
        } catch {
            // Default enabled when settings.json does not exist or cannot be read.
        }
    }

    let rawInput = '';
    try {
        rawInput = fs.readFileSync(0, 'utf8');
    } catch {
        emit({});
        return;
    }
    if (rawInput.charCodeAt(0) === 0xfeff) rawInput = rawInput.slice(1);
    let payload = {};
    if (rawInput.trim()) {
        try { payload = JSON.parse(rawInput); } catch { emit({}); return; }
    }

    const transcriptPath = resolveTranscriptPath(payload);
    if (!transcriptPath) {
        emit({});
        return;
    }
    const trStat = statRegularNonSymlinkFile(transcriptPath);
    if (!trStat || trStat.size <= 0) {
        emit({});
        return;
    }
    const currentSize = trStat.size;
    const statePath = path.join(path.dirname(transcriptPath), 'regravity_rehydrate_state.json');
    let prevState = null;
    if (isRegularNonSymlinkFile(statePath)) {
        try {
            prevState = JSON.parse(fs.readFileSync(statePath, 'utf8'));
        } catch {
            prevState = null;
        }
    }

    const conversationId = resolveConversationId(payload, transcriptPath);
    const finishNoCompact = (baseState, forceWrite) => {
        const delta = inspectPinnedDelta(conversationId, prevState);
        const hasOnce = Array.isArray(delta.onceLines) && delta.onceLines.length > 0;
        // Re-read after consumption: the remaining file may contain deferred
        // references or edits made while waiting for the bookmark lock.
        const nextFileSig = hasOnce ? null : delta.fileSig;
        const needWrite = forceWrite
            || delta.changed
            || hasOnce
            || !prevState
            || prevState.lastPinsFileSig !== nextFileSig
            || prevState.lastPinsHash !== delta.hash;
        if (needWrite) {
            writeStateFile(statePath, {
                ...baseState,
                lastPinsHash: delta.hash,
                lastPinsFileSig: nextFileSig,
                updatedAt: new Date().toISOString(),
            });
        }
        if (delta.changed || hasOnce) {
            const md = buildPinnedDeltaMarkdown(
                delta.changed ? delta.lines : [],
                delta.changed && delta.cleared,
                hasOnce ? delta.onceLines : []
            );
            if (md) {
                consumeOnceBookmarks(delta.onceHits, conversationId);
                emit({
                    injectSteps: [
                        {
                            systemMessage: {
                                systemMessage: md,
                            },
                        },
                    ],
                });
                return;
            }
        }
        emit({});
    };

    // Fast path: skip reading multi-MB transcripts when unchanged or when appended
    // bytes contain no compaction event.
    if (prevState && Number.isInteger(prevState.lastSize) && prevState.lastSize > 0 && currentSize >= prevState.lastSize) {
        if (currentSize === prevState.lastSize) {
            finishNoCompact(prevState, false);
            return;
        }
        try {
            const tail = readTailUtf8(transcriptPath, prevState.lastSize, currentSize);
            if (!tail.includes('"CHECKPOINT"') && !tail.includes('"CONTEXT_COMPACTION"')) {
                finishNoCompact({ ...prevState, lastSize: currentSize }, true);
                return;
            }
        } catch {
            // Fall through to full read.
        }
    }

    let rawTranscript;
    try {
        rawTranscript = fs.readFileSync(transcriptPath, 'utf8');
    } catch {
        emit({});
        return;
    }
    const lines = rawTranscript.split(/\r?\n/).filter(line => line.trim().length > 0);
    if (!lines.length) {
        emit({});
        return;
    }

    let lastCompactIdx = -1;
    let lastCompactObj = null;
    for (let i = lines.length - 1; i >= 0; i--) {
        const line = lines[i];
        if (!line.includes('"CHECKPOINT"') && !line.includes('"CONTEXT_COMPACTION"')) continue;
        try {
            const parsed = JSON.parse(line);
            if (parsed && (parsed.type === 'CHECKPOINT' || parsed.type === 'CONTEXT_COMPACTION')) {
                lastCompactIdx = i;
                lastCompactObj = parsed;
                break;
            }
        } catch {
            // Skip malformed line.
        }
    }

    const nowIso = new Date().toISOString();
    if (!lastCompactObj || lastCompactIdx < 0) {
        finishNoCompact({ lastSize: currentSize }, true);
        return;
    }

    const stepId = lastCompactObj.step_index ?? lastCompactIdx;
    const createdAt = String(lastCompactObj.created_at || '');
    const fingerprint = crypto
        .createHash('sha256')
        .update(`${stepId}|${createdAt}|${lastCompactIdx}`)
        .digest('hex')
        .slice(0, 12);

    if (prevState && prevState.lastFingerprint === fingerprint) {
        finishNoCompact({ ...prevState, lastSize: currentSize }, true);
        return;
    }

    if (!prevState && (lines.length - 1 - lastCompactIdx) > COLD_START_STEP_GAP) {
        finishNoCompact({ lastFingerprint: fingerprint, lastSize: currentSize, skippedColdStart: true }, true);
        return;
    }

    let hasHistoricalMedia = false;
    let foundUpdateSteps = false;
    const activeSteps = [];
    const promptsRev = [];
    const toolErrorsRev = [];
    const seenErrors = new Set();
    const editedRev = [];
    const seenEdited = new Set();
    const pinnedRev = [];
    const seenPinned = new Set();
    const readRev = [];
    const seenRead = new Set();
    const actionsRev = [];
    const seenActions = new Set();

    let stoppedAt = -1;
    for (let i = lastCompactIdx; i >= 0; i--) {
        if ((lastCompactIdx - i) % 32 === 0 && Date.now() > SOFT_DEADLINE_MS) {
            stoppedAt = i;
            break;
        }
        const line = lines[i];
        if (!line.includes('"USER_INPUT"')
            && !line.includes('"tool_calls"')
            && !line.includes('"ERROR"')
            && !line.includes('Command exited with code ')) {
            continue;
        }
        let obj;
        try { obj = JSON.parse(line); } catch { continue; }
        if (!obj || typeof obj !== 'object') continue;

        if (obj.type === 'USER_INPUT') {
            if ((Array.isArray(obj.media) && obj.media.length > 0)
                || (typeof obj.content === 'string' && obj.content.includes('[Attachment:'))) {
                hasHistoricalMedia = true;
            }
            if (typeof obj.content === 'string') {
                const cleaned = cleanUserPrompt(obj.content);
                if (cleaned) promptsRev.push(cleaned);
            }
            continue;
        }

        if (toolErrorsRev.length < 4 && obj.type === 'GENERIC') {
            const errLine = extractStepFailure(obj);
            if (errLine && !seenErrors.has(errLine)) {
                seenErrors.add(errLine);
                toolErrorsRev.push(errLine);
            }
        }

        if (Array.isArray(obj.tool_calls)) {
            for (let c = obj.tool_calls.length - 1; c >= 0; c--) {
                const call = obj.tool_calls[c];
                const name = String(call?.name || '');
                const args = parseToolArgs(call?.args);

                if (name === 'update_steps' && !foundUpdateSteps) {
                    foundUpdateSteps = true;
                    const stepsList = Array.isArray(args.steps) ? args.steps : [];
                    const hasActive = stepsList.some(s => s && ACTIVE_STEP_STATUSES.has(String(s.status || '')));
                    if (hasActive) {
                        for (const s of stepsList) {
                            const st = String(s?.status || 'pending').trim();
                            const title = String(s?.title || '').replace(/\s+/g, ' ').trim();
                            if (title) {
                                activeSteps.push(`- [${st}] ${truncateText(redactSecrets(title), 140)}`);
                            }
                        }
                    }
                }

                let targetPath = '';
                for (const key of PATH_KEYS) {
                    if (typeof args[key] === 'string' && args[key].trim()) {
                        targetPath = args[key].trim();
                        break;
                    }
                }
                if (targetPath && !isEphemeralPath(targetPath)) {
                    const pk = pathKey(targetPath);
                    if (WRITE_TOOLS.has(name)) {
                        if (editedRev.length < 15 && !seenEdited.has(pk)) {
                            seenEdited.add(pk);
                            editedRev.push(targetPath);
                        }
                        if (isPinnedDoc(targetPath) && pinnedRev.length < 12 && !seenPinned.has(pk)) {
                            seenPinned.add(pk);
                            pinnedRev.push(targetPath);
                        }
                    } else if (READ_TOOLS.has(name)) {
                        if (isPinnedDoc(targetPath)) {
                            if (pinnedRev.length < 12 && !seenPinned.has(pk)) {
                                seenPinned.add(pk);
                                pinnedRev.push(targetPath);
                            }
                        } else if (readRev.length < 16 && !seenRead.has(pk)) {
                            seenRead.add(pk);
                            readRev.push(targetPath);
                        }
                    }
                }

                if (actionsRev.length < 8) {
                    let act = '';
                    if (name === 'run_command') {
                        const summary = typeof args.toolSummary === 'string' && args.toolSummary.trim()
                            ? args.toolSummary.trim()
                            : (typeof args.CommandLine === 'string' ? args.CommandLine.trim() : '');
                        if (summary) act = `run_command: ${summary}`;
                    } else if (WRITE_TOOLS.has(name) && targetPath && !isEphemeralPath(targetPath)) {
                        act = `${name}: ${targetPath}`;
                    } else if (name === 'invoke_subagent') {
                        const role = typeof args.Role === 'string' ? args.Role.trim() : '';
                        const typeName = typeof args.TypeName === 'string' ? args.TypeName.trim() : '';
                        const desc = role && typeName ? `${role} (${typeName})` : (role || typeName);
                        if (desc) act = `invoke_subagent: ${desc}`;
                    } else if (name === 'run_workflow') {
                        const desc = (typeof args.Description === 'string' && args.Description.trim())
                            || (typeof args.ScriptPath === 'string' && args.ScriptPath.trim())
                            || 'workflow';
                        act = `run_workflow: ${desc}`;
                    }
                    if (act) {
                        act = act.replace(/\s+/g, ' ');
                        if (!seenActions.has(act)) {
                            seenActions.add(act);
                            actionsRev.push(act);
                        }
                    }
                }
            }
        }
    }

    // Ensure the initial user goal is captured even if the soft deadline stopped backward scan early.
    if (stoppedAt > 0) {
        const headLimit = Math.min(15, stoppedAt);
        for (let i = headLimit; i >= 0; i--) {
            const line = lines[i];
            if (!line.includes('"USER_INPUT"')) continue;
            try {
                const obj = JSON.parse(line);
                if (obj && obj.type === 'USER_INPUT') {
                    if (Array.isArray(obj.media) && obj.media.length > 0) hasHistoricalMedia = true;
                    if (typeof obj.content === 'string') {
                        const cleaned = cleanUserPrompt(obj.content);
                        if (cleaned) promptsRev.push(cleaned);
                    }
                }
            } catch { /* ignore */ }
        }
    }

    const bmCandidates = bookmarkFileCandidates();
    const bmGroups = loadPinnedInjectionGroups(conversationId, bmCandidates);
    const pinnedMemoryLines = bmGroups.alwaysLines;
    const onceMemoryLines = bmGroups.onceLines;
    const prompts = promptsRev.reverse();
    const toolErrors = toolErrorsRev.reverse();
    const editedFiles = editedRev.reverse();
    const pinnedDocs = pinnedRev.reverse().filter(p => !seenEdited.has(pathKey(p))).slice(-8);
    const pinnedKeys = new Set(pinnedDocs.map(pathKey));
    const inspectedFiles = readRev
        .reverse()
        .filter(p => {
            const pk = pathKey(p);
            return !seenEdited.has(pk) && !pinnedKeys.has(pk);
        })
        .slice(-8);
    const actions = actionsRev.reverse();

    const hasSignal = hasHistoricalMedia
        || onceMemoryLines.length > 0
        || pinnedMemoryLines.length > 0
        || prompts.length > 0
        || activeSteps.length > 0
        || toolErrors.length > 0
        || editedFiles.length > 0
        || pinnedDocs.length > 0
        || inspectedFiles.length > 0
        || actions.length > 0;
    const { markdown, includedPins } = hasSignal ? buildRecoveryMarkdown({
        hasHistoricalMedia,
        onceMemoryLines,
        pinnedMemoryLines,
        gitLines: getWorkspaceGitSnapshot(payload),
        activeSteps,
        toolErrors,
        editedFiles,
        pinnedDocs,
        prompts,
        inspectedFiles,
        actions,
    }) : { markdown: '', includedPins: [] };

    // Hash only what survived trimming so the next delta restores omitted pins.
    const rescan = onceMemoryLines.length || includedPins.length !== pinnedMemoryLines.length;
    writeStateFile(statePath, {
        lastFingerprint: fingerprint,
        lastSize: currentSize,
        lastPinsHash: hashPinnedLines(includedPins),
        lastPinsFileSig: rescan ? null : bookmarkFilesSignature(bmCandidates),
        updatedAt: nowIso,
    });
    if (!markdown) {
        emit({});
        return;
    }
    consumeOnceBookmarks(bmGroups.onceHits, conversationId);

    emit({
        injectSteps: [
            {
                systemMessage: {
                    systemMessage: markdown,
                },
            },
        ],
    });
}

try {
    main();
} catch {
    emit({});
}
