#!/usr/bin/env node
'use strict';

// Regravity Safety Guard Hook (PreToolUse).
// Explicit allow delegates to the remaining hooks and native permission checks.
// Returns {"decision":"force_ask","reason":"..."} for destructive commands or sensitive files.
const fs = require('node:fs');
const path = require('node:path');

const ALLOW = { decision: 'allow' };

function emit(obj) {
  process.stdout.write(JSON.stringify(obj) + '\n');
}

function loadSettings() {
  const file = process.env.PLUGIN_DATA
    ? path.join(process.env.PLUGIN_DATA, 'settings.json')
    : path.join(__dirname, 'regravity_hooks_settings.json');
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

const FILE_TOOLS = new Set([
  'read_file', 'view_file', 'write_file', 'edit_file',
  'replace_file_content', 'multi_replace_file_content', 'write_to_file',
]);
const PATH_KEYS = ['Path', 'TargetFile', 'AbsolutePath', 'path', 'file_path', 'filepath'];

const DANGEROUS_CMD_RULES = [
  { label: 'git force push', re: /\bgit\s+push\b[^\n]*(?:\s-f\b|\s--force\b)(?!-with-lease)/i },
  { label: 'git hard reset', re: /\bgit\s+reset\s+--hard\b/i },
  { label: 'git clean force', re: /\bgit\s+clean\b[^\n]*(?:\s-[a-z]*f[a-z]*d|\s-[a-z]*d[a-z]*f|(?:\s-f\b[^\n]*\s-d\b)|(?:\s-d\b[^\n]*\s-f\b))/i },
  { label: 'destructive SQL', re: /\b(?:DROP\s+(?:DATABASE|SCHEMA|TABLE)|TRUNCATE\s+TABLE)\b/i },
  { label: 'raw disk write/format', re: /\b(?:mkfs(?:\.\w+)?|dd\s+[^\n]*\bof=\/dev\/|format\s+[A-Za-z]:)/i },
  { label: 'remote script pipe to shell', re: /\b(?:curl|wget)\b[^\n|]*\|\s*(?:sh|bash|zsh|pwsh|powershell)\b|\b(?:irm|iwr)\b[^\n|]*\|\s*iex\b/i },
];

const POSIX_RM_TARGET_RE = /(?:^|\s|["'])(?:\/+\*?|\~(?:\/\*?)?|\$\{?HOME\}?(?:\/\*?)?|\*|\.\.?)(?:["']?(?=\s|$))/i;
const WIN_RM_TARGET_RE = /(?:^|\s|["'])(?:[A-Za-z]:[\\/](?:\*)?|\~(?:[\\/]\*?)?|\$env:USERPROFILE(?:[\\/]\*?)?|\$HOME(?:[\\/]\*?)?|\*|\.\.?)(?:["']?(?=\s|$))/i;

function matchRecursiveDeleteLabel(text) {
  for (const seg of text.split(/[;\n]|&&|\|\|/)) {
    if (/\brm\b/.test(seg)) {
      const hasRec = /(?:\s-[a-zA-Z]*r|\s--recursive\b)/.test(seg);
      const hasForce = /(?:\s-[a-zA-Z]*f|\s--force\b|\s--no-preserve-root\b)/.test(seg);
      if (hasRec && hasForce && POSIX_RM_TARGET_RE.test(seg)) {
        return 'recursive delete on root/home';
      }
    }
    if (/\b(?:Remove-Item|ri|del|rd|rmdir)\b/i.test(seg)) {
      const hasRec = /(?:\s-(?:Recurse|r)\b|\s\/s\b)/i.test(seg);
      const hasForce = /(?:\s-(?:Force|fo)\b|\s\/q\b)/i.test(seg);
      if (hasRec && hasForce && WIN_RM_TARGET_RE.test(seg)) {
        return 'PowerShell recursive force delete';
      }
    }
  }
  return '';
}

function checkDangerousCommand(cmd) {
  const text = String(cmd || '').trim();
  if (!text) return null;
  const preview = text.length > 96 ? text.slice(0, 95).trimEnd() + '…' : text;
  const rmLabel = matchRecursiveDeleteLabel(text);
  if (rmLabel) {
    return `[Regravity Safety Guard] Potentially destructive command (${rmLabel}): ${preview}`;
  }
  for (const rule of DANGEROUS_CMD_RULES) {
    if (rule.re.test(text)) {
      return `[Regravity Safety Guard] Potentially destructive command (${rule.label}): ${preview}`;
    }
  }
  return null;
}

function checkSensitivePath(rawPath) {
  const s = String(rawPath || '').trim();
  if (!s) return null;
  const norm = s.replace(/\\/g, '/').replace(/^\.\//, '');
  const base = path.posix.basename(norm).toLowerCase();
  const lower = norm.toLowerCase();

  // Allow safe templates / examples.
  if (/\.(?:example|sample|template|dist|schema)$/i.test(base)) return null;

  if (base === '.env' || (base.startsWith('.env.') && !/(?:example|sample|template|test|mock)/i.test(base))) {
    return `[Regravity Safety Guard] Sensitive environment file (${base}). Please confirm access.`;
  }
  if (/(?:^|\/)\.ssh\/[^/]+$/i.test(lower) && !lower.endsWith('.pub') && !base.startsWith('known_hosts')) {
    return `[Regravity Safety Guard] SSH key/config file (${base}). Please confirm access.`;
  }
  if (/(?:^|\/)(?:\.aws\/credentials|\.kube\/config|\.npmrc|\.pypirc|\.netrc)$/i.test(lower)) {
    return `[Regravity Safety Guard] Local credentials file (${base}). Please confirm access.`;
  }
  if (/\.(?:pem|key|p12|pfx|jks|keystore)$/i.test(base)) {
    return `[Regravity Safety Guard] Private key or certificate file (${base}). Please confirm access.`;
  }
  if (/^(?:credentials|secrets|service[-_]?account[^/]*)\.json$/i.test(base)) {
    return `[Regravity Safety Guard] Credentials JSON file (${base}). Please confirm access.`;
  }
  return null;
}

function requestConfirmation(tool, setting, reason) {
  if (process.env.PLUGIN_DATA) {
    try {
      if (require('./desktop-hooks.cjs').handlesGuard(tool, setting)) {
        emit(ALLOW);
        return;
      }
    } catch {
      // An incomplete plugin update must not suppress a confirmation.
    }
  }
  emit({ decision: 'force_ask', reason });
}

function main() {
  const cfg = loadSettings();
  if (!cfg || (!cfg.guardDangerousCommands && !cfg.guardSensitiveFiles)) {
    emit(ALLOW);
    return;
  }

  let raw = '';
  try { raw = fs.readFileSync(0, 'utf8'); } catch { emit(ALLOW); return; }
  if (raw.charCodeAt(0) === 0xfeff) raw = raw.slice(1);
  if (!raw.trim()) { emit(ALLOW); return; }

  let payload;
  try { payload = JSON.parse(raw); } catch { emit(ALLOW); return; }
  const call = payload?.toolCall;
  const name = String(call?.name || '').trim();
  const args = call?.args || {};

  if (cfg.guardDangerousCommands && name === 'run_command') {
    const cmd = args.CommandLine ?? args.command ?? args.cmd ?? '';
    const reason = checkDangerousCommand(cmd);
    if (reason) {
      requestConfirmation(name, 'guardDangerousCommands', reason);
      return;
    }
  }

  if (cfg.guardSensitiveFiles && FILE_TOOLS.has(name)) {
    for (const key of PATH_KEYS) {
      const val = args[key];
      if (typeof val === 'string' && val.trim()) {
        const reason = checkSensitivePath(val);
        if (reason) {
          requestConfirmation(name, 'guardSensitiveFiles', reason);
          return;
        }
        break;
      }
    }
  }

  emit(ALLOW);
}

try {
  main();
} catch {
  emit(ALLOW);
}
