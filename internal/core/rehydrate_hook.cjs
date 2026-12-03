#!/usr/bin/env node
'use strict';

// Regravity Post-Compact Context Rehydration Hook (PreInvocation).
// Read-only on Antigravity transcripts; exits with {} in <2ms on normal turns,
// redacts inline secrets, and enforces a strict time and byte budget.
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const SOFT_DEADLINE_MS = Date.now() + 5500;
const RAW_MAX_BYTES = Number.parseInt(process.env.REGRAVITY_REHYDRATE_MAX_BYTES || '16384', 10);
const MAX_BYTES = Number.isFinite(RAW_MAX_BYTES) ? Math.max(4096, Math.min(32768, RAW_MAX_BYTES)) : 16384;
const COLD_START_STEP_GAP = 12;

const WRITE_TOOLS = new Set([
    'write_file', 'edit_file', 'replace_file_content', 'multi_replace_file_content', 'write_to_file',
]);
const READ_TOOLS = new Set(['read_file', 'view_file', 'view_file_outline', 'view_code_item']);
const PATH_KEYS = ['Path', 'TargetFile', 'AbsolutePath', 'path', 'file_path', 'filepath'];

const SECRET_PATTERNS = [
    /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
    /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/gi,
    /\b(?:ya29\.[A-Za-z0-9_-]{16,}|AIza[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{16,}|xox[baprs]-[A-Za-z0-9-]{12,}|AKIA[0-9A-Z]{16})\b/g,
    /\b((?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|password|passwd|secret)["']?\s*[:=]\s*)(?:"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|[^\s"',;}{]+)/gi,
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
    return out;
}

function isRegularNonSymlinkFile(filePath) {
    try {
        const st = fs.lstatSync(filePath);
        return st.isFile() && !st.isSymbolicLink();
    } catch {
        return false;
    }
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
    body = body.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    if (/^\/compact$/i.test(body)) return '';
    return redactSecrets(body);
}

const EPHEMERAL_PATH_RE = /[\\/]\.gemini[\\/][^\\/]+[\\/]brain[\\/][^\\/]+[\\/](?:scratch|\.system_generated)(?:[\\/]|$)/i;

function isEphemeralPath(filePath) {
    return typeof filePath === 'string' && EPHEMERAL_PATH_RE.test(filePath);
}

function pathKey(filePath) {
    const normalized = String(filePath || '').replace(/\\/g, '/');
    return process.platform === 'win32' ? normalized.toLowerCase() : normalized;
}

function truncateText(text, limit) {
    if (text.length <= limit) return text;
    return text.slice(0, Math.max(0, limit - 1)).trimEnd() + '…';
}

function parseToolArgs(rawArgs) {
    if (!rawArgs || typeof rawArgs !== 'object') return {};
    const out = {};
    for (const [k, v] of Object.entries(rawArgs)) {
        if (typeof v === 'string' && v.length >= 2 && v.startsWith('"') && v.endsWith('"')) {
            try { out[k] = JSON.parse(v); continue; } catch { /* keep raw */ }
        }
        out[k] = v;
    }
    return out;
}

function pushUniqueRecency(list, value, maxItems, keyFn) {
    if (!value) return;
    const targetKey = keyFn ? keyFn(value) : value;
    const idx = list.findIndex(item => (keyFn ? keyFn(item) : item) === targetKey);
    if (idx !== -1) list.splice(idx, 1);
    list.push(value);
    if (list.length > maxItems) list.shift();
}

function writeStateFile(statePath, data) {
    if (fs.existsSync(statePath) && !isRegularNonSymlinkFile(statePath)) return;
    const body = JSON.stringify(data) + '\n';
    const tmpPath = statePath + '.tmp.' + process.pid;
    try {
        fs.writeFileSync(tmpPath, body, 'utf8');
        fs.renameSync(tmpPath, statePath);
    } catch {
        try { fs.unlinkSync(tmpPath); } catch { /* ignore */ }
        try { fs.writeFileSync(statePath, body, 'utf8'); } catch { /* ignore */ }
    }
}

function buildRecoveryMarkdown(prompts, editedFiles, readFiles, actions) {
    const sections = [
        '[Regravity Context Recovery]',
        'Context compaction occurred earlier in this conversation. Here is a redacted summary of prior user goals and active files:',
    ];

    if (prompts.length) {
        const selected = prompts.length <= 8
            ? prompts.map((item, idx) => ({ label: '#' + (idx + 1), text: item }))
            : [
                { label: 'Initial', text: prompts[0] },
                ...prompts.slice(-7).map((item, idx) => ({
                    label: '#' + (prompts.length - 6 + idx),
                    text: item,
                })),
            ];
        const lines = selected.map(({ label, text }) => `- (${label}) ${truncateText(text.replace(/\s+/g, ' '), 360)}`);
        sections.push('', '### User Requests', ...lines);
    }

    if (editedFiles.length) {
        sections.push('', '### Recently Modified Files', ...editedFiles.map(p => '- ' + redactSecrets(p)));
    }

    const editedKeys = new Set(editedFiles.map(pathKey));
    const readOnly = readFiles.filter(p => !editedKeys.has(pathKey(p)));
    if (readOnly.length) {
        sections.push('', '### Recently Inspected Files', ...readOnly.map(p => '- ' + redactSecrets(p)));
    }

    if (actions.length) {
        sections.push('', '### Recent Actions', ...actions.map(a => '- ' + truncateText(redactSecrets(a), 180)));
    }

    let markdown = sections.join('\n');
    while (Buffer.byteLength(markdown, 'utf8') > MAX_BYTES && markdown.length > 256) {
        markdown = markdown.slice(0, Math.floor(markdown.length * 0.85)).trimEnd() + '\n…(truncated)';
    }
    return markdown;
}

function main() {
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
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!line.includes('"CHECKPOINT"') && !line.includes('"CONTEXT_COMPACTION"')) continue;
        try {
            const parsed = JSON.parse(line);
            if (parsed && (parsed.type === 'CHECKPOINT' || parsed.type === 'CONTEXT_COMPACTION')) {
                lastCompactIdx = i;
                lastCompactObj = parsed;
            }
        } catch {
            // Skip malformed line.
        }
    }

    if (!lastCompactObj || lastCompactIdx < 0) {
        emit({});
        return;
    }

    const stepId = lastCompactObj.step_index ?? lastCompactIdx;
    const createdAt = String(lastCompactObj.created_at || '');
    const fingerprint = crypto
        .createHash('sha256')
        .update(`${stepId}|${createdAt}|${lastCompactIdx}`)
        .digest('hex')
        .slice(0, 12);

    const statePath = path.join(path.dirname(transcriptPath), 'regravity_rehydrate_state.json');
    let prevState = null;
    if (isRegularNonSymlinkFile(statePath)) {
        try {
            prevState = JSON.parse(fs.readFileSync(statePath, 'utf8'));
        } catch {
            prevState = null;
        }
    }

    if (prevState && prevState.lastFingerprint === fingerprint) {
        emit({});
        return;
    }

    if (!prevState && (lines.length - 1 - lastCompactIdx) > COLD_START_STEP_GAP) {
        writeStateFile(statePath, {
            lastFingerprint: fingerprint,
            skippedColdStart: true,
            updatedAt: new Date().toISOString(),
        });
        emit({});
        return;
    }

    const prompts = [];
    const editedFiles = [];
    const readFiles = [];
    const actions = [];

    for (let i = 0; i <= lastCompactIdx; i++) {
        if (Date.now() > SOFT_DEADLINE_MS) break;
        const line = lines[i];
        if (!line.includes('"USER_INPUT"') && !line.includes('"tool_calls"')) continue;
        let obj;
        try { obj = JSON.parse(line); } catch { continue; }
        if (!obj || typeof obj !== 'object') continue;

        if (obj.type === 'USER_INPUT' && typeof obj.content === 'string') {
            const cleaned = cleanUserPrompt(obj.content);
            if (cleaned) prompts.push(cleaned);
            continue;
        }

        if (Array.isArray(obj.tool_calls)) {
            for (const call of obj.tool_calls) {
                const name = String(call?.name || '');
                const args = parseToolArgs(call?.args);
                let targetPath = '';
                for (const key of PATH_KEYS) {
                    if (typeof args[key] === 'string' && args[key].trim()) {
                        targetPath = args[key].trim();
                        break;
                    }
                }
                if (targetPath && !isEphemeralPath(targetPath)) {
                    if (WRITE_TOOLS.has(name)) pushUniqueRecency(editedFiles, targetPath, 15, pathKey);
                    else if (READ_TOOLS.has(name)) pushUniqueRecency(readFiles, targetPath, 12, pathKey);
                }
                if (name === 'run_command') {
                    const summary = typeof args.toolSummary === 'string' && args.toolSummary.trim()
                        ? args.toolSummary.trim()
                        : (typeof args.CommandLine === 'string' ? args.CommandLine.trim() : '');
                    if (summary) pushUniqueRecency(actions, `run_command: ${summary}`, 8);
                } else if (WRITE_TOOLS.has(name) && targetPath && !isEphemeralPath(targetPath)) {
                    pushUniqueRecency(actions, `${name}: ${targetPath}`, 8);
                }
            }
        }
    }

    writeStateFile(statePath, {
        lastFingerprint: fingerprint,
        updatedAt: new Date().toISOString(),
    });

    if (!prompts.length && !editedFiles.length && !readFiles.length && !actions.length) {
        emit({});
        return;
    }

    const markdown = buildRecoveryMarkdown(prompts, editedFiles, readFiles, actions);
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
