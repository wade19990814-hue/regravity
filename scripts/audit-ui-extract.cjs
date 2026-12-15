#!/usr/bin/env node
'use strict';

// Offline structural UI string extractor for Antigravity desktop bundles.
// Uses only Node.js built-in modules (no npm dependencies) and never executes
// any extracted JavaScript or reads user profiles.
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const MAX_ASSET_BYTES = 64 * 1024 * 1024;
const MAX_STRING_LENGTH = 1600;
const UI_PROPERTY_NAMES = new Set([
    'actionLabel', 'alt', 'aria-description', 'aria-label', 'buttonLabel',
    'cancelLabel', 'caption', 'children', 'confirmLabel', 'confirmText',
    'confirmationText', 'content', 'data-tooltip', 'data-tooltip-content',
    'description', 'detail', 'displayName', 'emptyMessage', 'emptyTitle',
    'errorMessage', 'heading', 'helpText', 'label', 'message', 'noArchived',
    'noConversations', 'noMatches', 'placeholder', 'subtitle', 'tagDescription',
    'tagTitle', 'text', 'title', 'tooltip', 'tooltipText',
]);
const DIALOG_CALLS = new Set(['alert', 'confirm', 'showErrorBox', 'showMessageBox', 'showMessageBoxSync']);
const ELEMENT_CALLS = new Set(['createElement', 'jsx', 'jsxs', 'jsxDEV']);
const TAILWIND_RE = /\b(?:flex|grid|block|inline|hidden|relative|absolute|fixed|sticky|bg|text|border|rounded|shadow|gap|space|items|justify|overflow|cursor|select|pointer-events|transition|duration|opacity|z|w|h|min-w|max-w|min-h|max-h|p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr)-[a-z0-9[\]/.:-]+/i;

function extractRendererFromBinary(binaryPath) {
    const buffer = fs.readFileSync(binaryPath);
    const sig = Buffer.from([0x50, 0x4b, 0x03, 0x04]);
    let offset = 0;
    while ((offset = buffer.indexOf(sig, offset)) !== -1) {
        const header = offset;
        offset += 4;
        if (header + 30 > buffer.length) break;
        const nameLen = buffer.readUInt16LE(header + 26);
        const extraLen = buffer.readUInt16LE(header + 28);
        if (nameLen !== 7 || header + 30 + nameLen + extraLen > buffer.length) continue;
        if (buffer.toString('ascii', header + 30, header + 37) !== 'main.js') continue;
        const method = buffer.readUInt16LE(header + 8);
        if (method !== 0 && method !== 8) continue;
        const compressedSize = buffer.readUInt32LE(header + 18);
        const uncompressedSize = buffer.readUInt32LE(header + 22);
        const dataStart = header + 30 + nameLen + extraLen;
        if (!compressedSize || !uncompressedSize || uncompressedSize > MAX_ASSET_BYTES) continue;
        if (dataStart + compressedSize > buffer.length) continue;
        const raw = buffer.subarray(dataStart, dataStart + compressedSize);
        let decoded;
        try {
            decoded = method === 8
                ? zlib.inflateRawSync(raw, { maxOutputLength: MAX_ASSET_BYTES })
                : raw;
        } catch {
            continue;
        }
        if (decoded.length !== uncompressedSize) continue;
        const text = decoded.toString('utf8');
        if (text.includes('settings-sidebar') || text.includes('model-selector-trigger')) {
            return text;
        }
    }
    throw new Error('Could not locate embedded renderer main.js inside ' + binaryPath);
}

function extractI18nCatalogFromBinary(binaryPath, locale = 'en') {
    const buffer = fs.readFileSync(binaryPath);
    const targetName = `i18n/${locale}.json`;
    const sig = Buffer.from([0x50, 0x4b, 0x03, 0x04]);
    let offset = 0;
    while ((offset = buffer.indexOf(sig, offset)) !== -1) {
        const header = offset;
        offset += 4;
        if (header + 30 > buffer.length) break;
        const nameLen = buffer.readUInt16LE(header + 26);
        const extraLen = buffer.readUInt16LE(header + 28);
        if (nameLen !== targetName.length || header + 30 + nameLen + extraLen > buffer.length) continue;
        if (buffer.toString('utf8', header + 30, header + 30 + nameLen) !== targetName) continue;
        const method = buffer.readUInt16LE(header + 8);
        if (method !== 0 && method !== 8) continue;
        const compressedSize = buffer.readUInt32LE(header + 18);
        const uncompressedSize = buffer.readUInt32LE(header + 22);
        const dataStart = header + 30 + nameLen + extraLen;
        if (!compressedSize || !uncompressedSize || uncompressedSize > MAX_ASSET_BYTES) continue;
        if (dataStart + compressedSize > buffer.length) continue;
        const raw = buffer.subarray(dataStart, dataStart + compressedSize);
        let decoded;
        try {
            decoded = method === 8
                ? zlib.inflateRawSync(raw, { maxOutputLength: MAX_ASSET_BYTES })
                : raw;
        } catch {
            continue;
        }
        if (decoded.length !== uncompressedSize) continue;
        return JSON.parse(decoded.toString('utf8'));
    }
    return null;
}

function extractDistScriptsFromAsar(asarPath) {
    const archive = fs.readFileSync(asarPath);
    if (archive.length < 16) throw new Error('Invalid ASAR archive: ' + asarPath);
    const headerPickleSize = archive.readUInt32LE(4);
    const headerJsonLength = archive.readUInt32LE(12);
    const dataBase = 8 + headerPickleSize;
    if (16 + headerJsonLength > archive.length) throw new Error('Corrupt ASAR header: ' + asarPath);
    const header = JSON.parse(archive.toString('utf8', 16, 16 + headerJsonLength));
    const files = [];

    function walk(node, prefix) {
        if (!node || typeof node !== 'object') return;
        for (const [name, entry] of Object.entries(node)) {
            const rel = prefix ? prefix + '/' + name : name;
            if (entry.files) {
                walk(entry.files, rel);
                continue;
            }
            if (!rel.endsWith('.js') || typeof entry.offset !== 'string') continue;
            if (typeof entry.size !== 'number' || entry.size <= 0 || entry.size > MAX_ASSET_BYTES) continue;
            const start = dataBase + Number(entry.offset);
            if (!Number.isSafeInteger(start) || start < dataBase || start + entry.size > archive.length) continue;
            files.push([rel, archive.toString('utf8', start, start + entry.size)]);
        }
    }

    if (header?.files?.dist?.files) {
        walk(header.files.dist.files, 'dist');
    }
    return files;
}

function decodeEscape(source, index) {
    const ch = source[index];
    switch (ch) {
        case 'n': return ['\n', index + 1];
        case 'r': return ['\r', index + 1];
        case 't': return ['\t', index + 1];
        case 'b': return ['\b', index + 1];
        case 'f': return ['\f', index + 1];
        case 'v': return ['\v', index + 1];
        case '0': return ['\0', index + 1];
        case '\\': case "'": case '"': case '`': case '$': return [ch, index + 1];
        case '\r': return ['', source[index + 1] === '\n' ? index + 2 : index + 1];
        case '\n': return ['', index + 1];
        case 'x': {
            const hex = source.slice(index + 1, index + 3);
            if (/^[0-9a-fA-F]{2}$/.test(hex)) return [String.fromCharCode(parseInt(hex, 16)), index + 3];
            return [ch, index + 1];
        }
        case 'u': {
            if (source[index + 1] === '{') {
                const close = source.indexOf('}', index + 2);
                if (close > index + 2 && close - index <= 10) {
                    const cp = parseInt(source.slice(index + 2, close), 16);
                    if (Number.isFinite(cp) && cp <= 0x10ffff) return [String.fromCodePoint(cp), close + 1];
                }
            } else {
                const hex = source.slice(index + 1, index + 5);
                if (/^[0-9a-fA-F]{4}$/.test(hex)) return [String.fromCharCode(parseInt(hex, 16)), index + 5];
            }
            return [ch, index + 1];
        }
        default: return [ch, index + 1];
    }
}

function readQuotedString(source, start) {
    const quote = source[start];
    let out = '';
    let i = start + 1;
    while (i < source.length) {
        const ch = source[i];
        if (ch === quote) return { value: out, end: i + 1 };
        if (ch === '\n' || ch === '\r') return null;
        if (ch === '\\' && i + 1 < source.length) {
            const [decoded, next] = decodeEscape(source, i + 1);
            out += decoded;
            i = next;
            continue;
        }
        out += ch;
        i++;
    }
    return null;
}

const codeWord = /[A-Za-z0-9_$]+/y;
const expressionKeywords = new Set(['await', 'case', 'delete', 'do', 'else', 'in', 'instanceof', 'new',
    'of', 'return', 'throw', 'typeof', 'void', 'yield']);
const controlKeywords = new Set(['if', 'for', 'while', 'with', 'switch', 'catch']);

function regexLiteralEnd(source, start) {
    let inClass = false;
    for (let i = start + 1; i < source.length; i++) {
        const ch = source[i];
        if (ch === '\r' || ch === '\n') break;
        if (ch === '\\') { i++; continue; }
        if (ch === '[') inClass = true;
        else if (ch === ']') inClass = false;
        else if (ch === '/' && !inClass) {
            while (/[a-z]/i.test(source[i + 1] ?? '')) i++;
            return i + 1;
        }
    }
    return start;
}

function codeContext() {
    return { expression: true, previous: '', parens: [] };
}

// Skip code between string literals, distinguishing regex from division by
// whether the current position can start an expression.
function skipCodeToken(source, i, context) {
    const ch = source[i];
    if (/\s/.test(ch)) return i + 1;
    if (ch === '/') {
        if (source[i + 1] === '/') {
            const end = source.indexOf('\n', i + 2);
            return end < 0 ? source.length : end + 1;
        }
        if (source[i + 1] === '*') {
            const end = source.indexOf('*/', i + 2);
            return end < 0 ? source.length : end + 2;
        }
        if (context.expression) {
            const end = regexLiteralEnd(source, i);
            if (end > i) {
                context.expression = false;
                context.previous = 'literal';
                return end;
            }
        }
    }
    codeWord.lastIndex = i;
    const word = codeWord.exec(source)?.[0];
    if (word) {
        context.expression = context.previous !== '.' && expressionKeywords.has(word);
        context.previous = context.previous !== '.' && controlKeywords.has(word) ? 'control' : 'word';
        return i + word.length;
    }
    if ((ch === '+' || ch === '-') && source[i + 1] === ch) {
        context.previous = ch + ch;
        return i + 2;
    }
    if (ch === '(') context.parens.push(context.previous === 'control');
    context.expression = ch === ')' ? context.parens.pop() === true : ch !== ']' && ch !== '}' && ch !== '.';
    context.previous = ch;
    return i + 1;
}

function skipBalancedExpression(source, start) {
    let depth = 1;
    let i = start;
    const context = codeContext();
    while (i < source.length && depth > 0) {
        const ch = source[i];
        if (ch === '{') depth++;
        if (ch === '}') depth--;
        const literal = ch === '"' || ch === "'" ? readQuotedString(source, i)
            : ch === '`' ? readTemplateLiteral(source, i) : null;
        if (literal) {
            context.expression = false;
            context.previous = 'literal';
            i = literal.end;
        } else {
            i = skipCodeToken(source, i, context);
        }
    }
    return i;
}

function readTemplateLiteral(source, start) {
    let out = '';
    let slots = 0;
    let i = start + 1;
    while (i < source.length) {
        const ch = source[i];
        if (ch === '`') return { value: out, slots, end: i + 1 };
        if (ch === '\\' && i + 1 < source.length) {
            const [decoded, next] = decodeEscape(source, i + 1);
            out += decoded;
            i = next;
            continue;
        }
        if (ch === '$' && source[i + 1] === '{') {
            out += '{' + slots + '}';
            slots++;
            i = skipBalancedExpression(source, i + 2);
            continue;
        }
        out += ch;
        i++;
    }
    return null;
}

function isLikelyUiText(text, isTemplate) {
    if (text.length < 2 || text.length > MAX_STRING_LENGTH) return false;
    if (!/[A-Za-z]{2}/.test(text)) return false;
    if (/^(?:https?:|mailto:|file:|vscode:|data:|\/|\.\/|\.\.\/|#|@|\.[a-z])/i.test(text)) return false;
    if (/[<>]|^\s*function\b|=>/.test(text)) return false;
    if (!isTemplate && /[{}]/.test(text)) return false;
    if (TAILWIND_RE.test(text) && !/[.!?:]/.test(text)) return false;
    // Skip camelCase / snake_case / SCREAMING_SNAKE identifiers without spaces.
    if (!/\s/.test(text) && (/[a-z][A-Z]/.test(text) || /[_/\\:]/.test(text) || /^[A-Z0-9-]+$/.test(text))) {
        return false;
    }
    return true;
}

function classifyLiteralContext(before, isTemplate) {
    const trimmed = before.trimEnd();
    // 1. Property assignment: label:"...", "aria-label":"...", description: cond ? "..." : "..."
    const propMatch = /(?:^|[,{\s])(?:"(?<q>[A-Za-z0-9_-]+)"|'(?<sq>[A-Za-z0-9_-]+)'|(?<id>[A-Za-z_$][A-Za-z0-9_$-]*))\s*:\s*(?:[^,;{}()]{0,60}[?:]\s*)?$/.exec(trimmed);
    if (propMatch) {
        const prop = propMatch.groups.q || propMatch.groups.sq || propMatch.groups.id;
        if (UI_PROPERTY_NAMES.has(prop)) {
            return isTemplate ? 'template:' + prop : prop;
        }
    }
    // 2. Native dialog call: alert("..."), confirm("..."), dialog.showErrorBox("...", "...")
    const dialogMatch = /\b([A-Za-z_$][A-Za-z0-9_$]*)\s*\([^()]{0,120}$/.exec(trimmed);
    if (dialogMatch && DIALOG_CALLS.has(dialogMatch[1])) {
        return isTemplate ? 'template:dialog' : 'dialog';
    }
    // 3. React createElement / jsx children
    const elemMatch = /\b(createElement|jsx|jsxs|jsxDEV)\s*\([^()]{0,180},\s*(?:[^,;{}()]{0,40}[?:]\s*)?$/.exec(trimmed);
    if (elemMatch && ELEMENT_CALLS.has(elemMatch[1])) {
        return isTemplate ? 'template:element' : 'element';
    }
    return null;
}

function scanJavaScript(source, assetName) {
    const results = new Map();
    const len = source.length;
    let i = 0;
    const context = codeContext();

    function record(rawValue, kind, offset, isTemplate) {
        const value = rawValue.replace(/\s+/g, ' ').trim();
        if (!isLikelyUiText(value, isTemplate)) return;
        const existing = results.get(value);
        if (existing) {
            existing.occurrences++;
            if (existing.kind === 'other-string' && kind !== 'other-string') {
                existing.kind = kind;
                existing.asset = assetName;
                existing.offset = offset;
            }
            return;
        }
        const beforeStart = Math.max(0, offset - 140);
        const afterEnd = Math.min(len, offset + rawValue.length + 140);
        results.set(value, {
            text: value,
            kind,
            asset: assetName,
            offset,
            isTemplate,
            before: source.slice(beforeStart, offset),
            after: source.slice(offset + rawValue.length + 2, afterEnd),
            occurrences: 1,
        });
    }

    while (i < len) {
        const ch = source[i];
        if (ch === '"' || ch === "'") {
            const parsed = readQuotedString(source, i);
            if (!parsed) { i++; continue; }
            const before = source.slice(Math.max(0, i - 220), i);
            const structuredKind = classifyLiteralContext(before, false);
            if (structuredKind) {
                record(parsed.value, structuredKind, i, false);
            } else if (/[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(parsed.value)) {
                record(parsed.value, 'other-string', i, false);
            }
            context.expression = false;
            context.previous = 'literal';
            i = parsed.end;
            continue;
        }
        if (ch === '`') {
            const parsed = readTemplateLiteral(source, i);
            if (!parsed) { i++; continue; }
            const before = source.slice(Math.max(0, i - 220), i);
            const structuredKind = classifyLiteralContext(before, parsed.slots > 0);
            if (structuredKind) {
                record(parsed.value, structuredKind, i, parsed.slots > 0);
            } else if (parsed.slots > 0 && /[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(parsed.value.replace(/\{\d+\}/g, ' '))) {
                record(parsed.value, 'template:other', i, true);
            }
            context.expression = false;
            context.previous = 'literal';
            i = parsed.end;
            continue;
        }
        i = skipCodeToken(source, i, context);
    }
    return [...results.values()];
}

function parseCliArgs(argv) {
    const out = { bundle: '', appDir: '', includeAsar: true, outFile: '' };
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--bundle' && i + 1 < argv.length) out.bundle = argv[++i];
        else if (arg === '--app-dir' && i + 1 < argv.length) out.appDir = argv[++i];
        else if (arg === '--no-asar') out.includeAsar = false;
        else if (arg === '--out' && i + 1 < argv.length) out.outFile = argv[++i];
    }
    return out;
}

function main() {
    const opts = parseCliArgs(process.argv.slice(2));
    const assets = [];
    const i18nEntries = [];
    if (opts.bundle) {
        assets.push([path.basename(opts.bundle), fs.readFileSync(opts.bundle, 'utf8')]);
    } else if (opts.appDir) {
        const lsBin = path.join(opts.appDir, 'resources', 'bin', 'language_server.exe');
        if (fs.existsSync(lsBin)) {
            assets.push(['renderer/main.js', extractRendererFromBinary(lsBin)]);
            const catalog = extractI18nCatalogFromBinary(lsBin, 'en');
            if (catalog) {
                for (const [id, entry] of Object.entries(catalog)) {
                    if (!entry || typeof entry.message !== 'string') continue;
                    const text = entry.message.trim();
                    if (!text) continue;
                    const hasSlots = Boolean(entry.placeholders && Object.keys(entry.placeholders).length > 0) ||
                        /\$[A-Z0-9_]+\$/.test(text) || /^\{[A-Z0-9_]+,\s*(?:plural|select),/i.test(text);
                    i18nEntries.push({ text, kind: hasSlots ? 'i18n:dynamic' : 'i18n:static', asset: 'i18n/en.json', offset: 0, id, occurrences: 1, hasSlots });
                }
            }
        }
    } else {
        throw new Error('Pass either --bundle <path> or --app-dir <Antigravity directory>');
    }

    if (opts.includeAsar && opts.appDir) {
        const cleanBackup = path.join(opts.appDir, 'resources', 'app.asar.clean-backup');
        const asarPath = fs.existsSync(cleanBackup) ? cleanBackup : path.join(opts.appDir, 'resources', 'app.asar');
        if (fs.existsSync(asarPath)) {
            for (const item of extractDistScriptsFromAsar(asarPath)) assets.push(item);
        }
    }

    const merged = new Map();
    for (const [assetName, source] of assets) {
        for (const row of scanJavaScript(source, assetName)) {
            const existing = merged.get(row.text);
            if (!existing) {
                merged.set(row.text, row);
            } else {
                existing.occurrences += row.occurrences;
                if (existing.kind === 'other-string' && row.kind !== 'other-string') {
                    existing.kind = row.kind;
                    existing.asset = row.asset;
                    existing.offset = row.offset;
                }
            }
        }
    }

    for (const row of i18nEntries) {
        const existing = merged.get(row.text);
        if (!existing) {
            merged.set(row.text, row);
        } else {
            existing.occurrences += 1;
            if (existing.kind === 'other-string') {
                existing.kind = row.kind;
                existing.asset = row.asset;
            }
        }
    }

    const payload = JSON.stringify({
        assets: [
            ...assets.map(([name]) => name),
            ...(i18nEntries.length > 0 ? ['i18n/en.json'] : []),
        ],
        items: [...merged.values()],
    }, null, 2) + '\n';

    if (opts.outFile) fs.writeFileSync(opts.outFile, payload, 'utf8');
    else process.stdout.write(payload);
}

if (require.main === module) {
    main();
} else {
    module.exports = {
        extractRendererFromBinary,
        extractI18nCatalogFromBinary,
        extractDistScriptsFromAsar,
        scanJavaScript,
    };
}
