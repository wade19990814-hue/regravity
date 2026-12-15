#!/usr/bin/env node
'use strict';

// Regravity Long-Task Completion Reminder Hook (Stop).
// Opt-in via PLUGIN_DATA/settings.json; exits with {} in <1ms when disabled.
// Filters short turns below notifyMinSeconds and fires a non-blocking OS chime/notification.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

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

function readLastUserTurnMs(transcriptPath) {
  if (!transcriptPath) return 0;
  let fd = -1;
  try {
    const st = fs.statSync(transcriptPath);
    if (!st.isFile() || st.size <= 0) return 0;
    fd = fs.openSync(transcriptPath, 'r');
    const chunkSize = 65536;
    const maxBytes = 2 * 1024 * 1024;
    let pos = st.size;
    let scanned = 0;
    let carry = Buffer.alloc(0);
    const buf = Buffer.allocUnsafe(chunkSize);
    while (pos > 0 && scanned < maxBytes) {
      const readLen = Math.min(chunkSize, pos, maxBytes - scanned);
      pos -= readLen;
      scanned += readLen;
      const n = fs.readSync(fd, buf, 0, readLen, pos);
      const combined = carry.length ? Buffer.concat([buf.subarray(0, n), carry]) : buf.subarray(0, n);
      let text;
      if (pos > 0) {
        const nl = combined.indexOf(0x0a);
        if (nl < 0) {
          carry = Buffer.from(combined);
          continue;
        }
        carry = Buffer.from(combined.subarray(0, nl));
        text = combined.subarray(nl + 1).toString('utf8');
      } else {
        carry = Buffer.alloc(0);
        text = combined.toString('utf8');
      }
      const lines = text.split(/\r?\n/);
      for (let i = lines.length - 1; i >= 0; i--) {
        const line = lines[i];
        if (!line || !line.includes('"USER_INPUT"')) continue;
        try {
          const obj = JSON.parse(line);
          if (obj?.type === 'USER_INPUT' && obj.created_at) {
            const ts = Date.parse(obj.created_at);
            if (Number.isFinite(ts) && ts > 0) return ts;
          }
        } catch {}
      }
    }
  } catch {} finally {
    if (fd !== -1) {
      try { fs.closeSync(fd); } catch {}
    }
  }
  return 0;
}

function formatDuration(sec) {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s ? `${m}m ${s}s` : `${m}m`;
}

function sanitizeText(s) {
  return String(s || '').replace(/[\r\n\t"'`$\\]+/g, ' ').trim().slice(0, 120);
}

function triggerNotification(title, body, playSound) {
  const safeTitle = sanitizeText(title) || 'Regravity';
  const safeBody = sanitizeText(body) || 'Task finished.';
  try {
    if (process.platform === 'win32') {
      const soundCmd = playSound ? '[System.Media.SystemSounds]::Asterisk.Play();' : '';
      const ps = [
        'Add-Type -AssemblyName System.Windows.Forms;',
        soundCmd,
        '$n = New-Object System.Windows.Forms.NotifyIcon;',
        '$n.Icon = [System.Drawing.SystemIcons]::Information;',
        `$n.BalloonTipTitle = '${safeTitle.replace(/'/g, "''")}';`,
        `$n.BalloonTipText = '${safeBody.replace(/'/g, "''")}';`,
        '$n.Visible = $true; $n.ShowBalloonTip(4000); Start-Sleep -Milliseconds 4200; $n.Dispose()',
      ].join(' ');
      const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', ps], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      });
      child.on('error', () => {});
      child.unref();
    } else if (process.platform === 'darwin') {
      const soundPart = playSound ? ' sound name "Glass"' : '';
      const script = `display notification "${safeBody}" with title "${safeTitle}"${soundPart}`;
      const child = spawn('osascript', ['-e', script], { detached: true, stdio: 'ignore' });
      child.on('error', () => {});
      child.unref();
    } else {
      const child = spawn('notify-send', [safeTitle, safeBody], { detached: true, stdio: 'ignore' });
      child.on('error', () => {});
      child.unref();
    }
  } catch {
    // Never fail the Stop hook on notification errors.
  }
}

function main() {
  const cfg = loadSettings();
  if (!cfg || cfg.notifyOnComplete !== true) {
    emit({});
    return;
  }

  let raw = '';
  try { raw = fs.readFileSync(0, 'utf8'); } catch { emit({}); return; }
  if (raw.charCodeAt(0) === 0xfeff) raw = raw.slice(1);
  if (!raw.trim()) { emit({}); return; }

  let payload;
  try { payload = JSON.parse(raw); } catch { emit({}); return; }

  const reason = String(payload?.terminationReason || '');
  if (reason === 'USER_CANCELED' || payload?.fullyIdle === false) {
    emit({});
    return;
  }

  const isError = reason === 'ERROR' || Boolean(payload?.error);
  const minSeconds = Number.isFinite(Number(cfg.notifyMinSeconds))
    ? Math.max(0, Math.min(600, Number(cfg.notifyMinSeconds)))
    : 30;
  const startMs = readLastUserTurnMs(payload?.transcriptPath);
  const elapsedSec = startMs > 0 ? Math.max(0, Math.round((Date.now() - startMs) / 1000)) : 0;

  if (!isError && minSeconds > 0 && elapsedSec < minSeconds) {
    emit({});
    return;
  }

  // Deduplicate if both desktop global hook and standalone plugin hook are active simultaneously.
  if (payload?.transcriptPath && startMs > 0) {
    const statePath = path.join(path.dirname(payload.transcriptPath), 'regravity_notify_state.json');
    try {
      const prev = JSON.parse(fs.readFileSync(statePath, 'utf8'));
      if (prev && prev.lastTurnMs === startMs && prev.reason === reason) {
        emit({});
        return;
      }
    } catch {}
    try {
      const tmp = `${statePath}.tmp.${process.pid}`;
      fs.writeFileSync(tmp, JSON.stringify({ lastTurnMs: startMs, reason, updatedAt: Date.now() }) + '\n', { mode: 0o600 });
      fs.renameSync(tmp, statePath);
    } catch {}
  }

  const playSound = cfg.notifySound !== false;
  const msg = isError
    ? `Antigravity stopped with an error${elapsedSec > 0 ? ` (${formatDuration(elapsedSec)})` : ''}.`
    : `Antigravity finished your task${elapsedSec > 0 ? ` in ${formatDuration(elapsedSec)}` : ''}.`;

  // Skip real OS popup when running under automated tests.
  if (process.env.REGRAVITY_NOTIFY_DRY_RUN === '1') {
    process.stderr.write(`[dry-run] ${msg}\n`);
    emit({});
    return;
  }

  triggerNotification('Regravity', msg, playSound);
  emit({});
}

try {
  main();
} catch {
  emit({});
}
