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
  const dir = process.env.PLUGIN_DATA;
  if (!dir) return null;
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, 'settings.json'), 'utf8'));
  } catch {
    return null;
  }
}

function readLastUserTurnMs(transcriptPath) {
  if (!transcriptPath) return 0;
  try {
    const st = fs.statSync(transcriptPath);
    if (!st.isFile() || st.size <= 0) return 0;
    const readLen = Math.min(st.size, 65536);
    const fd = fs.openSync(transcriptPath, 'r');
    let chunk = '';
    try {
      const buf = Buffer.alloc(readLen);
      const n = fs.readSync(fd, buf, 0, readLen, st.size - readLen);
      chunk = buf.subarray(0, n).toString('utf8');
    } finally {
      fs.closeSync(fd);
    }
    const lines = chunk.split(/\r?\n/);
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i];
      if (!line.includes('"USER_INPUT"')) continue;
      try {
        const obj = JSON.parse(line);
        if (obj?.type === 'USER_INPUT' && obj.created_at) {
          const ts = Date.parse(obj.created_at);
          if (Number.isFinite(ts) && ts > 0) return ts;
        }
      } catch {}
    }
  } catch {}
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
      child.unref();
    } else if (process.platform === 'darwin') {
      const soundPart = playSound ? ' sound name "Glass"' : '';
      const script = `display notification "${safeBody}" with title "${safeTitle}"${soundPart}`;
      const child = spawn('osascript', ['-e', script], { detached: true, stdio: 'ignore' });
      child.unref();
    } else {
      const child = spawn('notify-send', [safeTitle, safeBody], { detached: true, stdio: 'ignore' });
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

  const playSound = cfg.notifySound !== false;
  const msg = isError
    ? `Antigravity stopped with an error${elapsedSec > 0 ? ` (${formatDuration(elapsedSec)})` : ''}.`
    : `Antigravity finished your task${elapsedSec > 0 ? ` in ${formatDuration(elapsedSec)}` : ''}.`;

  // Skip real OS popup when running under automated tests.
  if (process.env.REGRAVITY_NOTIFY_DRY_RUN === '1') {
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
