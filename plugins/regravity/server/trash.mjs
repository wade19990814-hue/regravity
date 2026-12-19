// Cross-platform OS Trash helper for Regravity standalone plugin.
// Moves files/directories to the OS Trash/Recycle Bin without permanent deletion.
// Fails explicitly if the platform Trash utility is unavailable.

import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function execFileAsync(bin, args, { input = '', timeout = 30000, windowsHide = true } = {}) {
  return new Promise((resolve, reject) => {
    const child = execFile(
      bin,
      args,
      { timeout, windowsHide, maxBuffer: 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) {
          err.stdout = stdout;
          err.stderr = stderr;
          reject(err);
          return;
        }
        resolve({ stdout, stderr });
      },
    );
    if (input && child.stdin) {
      child.stdin.on('error', () => {});
      child.stdin.end(input, 'utf8');
    }
  });
}

function existingAbsolutePaths(paths) {
  const out = [];
  const seen = new Set();
  for (const raw of Array.isArray(paths) ? paths : []) {
    const s = String(raw || '').trim();
    if (!s || !path.isAbsolute(s)) {
      throw new Error(`Refusing to trash non-absolute path: ${s || '(empty)'}`);
    }
    const resolved = path.resolve(s);
    if (seen.has(resolved)) continue;
    seen.add(resolved);
    try {
      fs.lstatSync(resolved);
      out.push(resolved);
    } catch (err) {
      if (err?.code === 'ENOENT') continue;
      throw err;
    }
  }
  return out;
}

async function moveToTrashWindows(targets, execFn) {
  // Pass absolute paths as JSON on stdin so filenames with quotes, spaces, or
  // shell metacharacters are never interpolated into PowerShell source code.
  const psScript = [
    '$ErrorActionPreference = "Stop"',
    '$b64 = [Console]::In.ReadToEnd().Trim()',
    'if (-not $b64) { exit 0 }',
    '$raw = [System.Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($b64))',
    '$items = @($raw | ConvertFrom-Json)',
    'if ($items.Count -eq 0) { exit 0 }',
    '$shell = New-Object -ComObject Shell.Application',
    '$bin = $shell.NameSpace(10)',
    'if ($null -eq $bin) { throw "Windows Recycle Bin namespace is unavailable" }',
    'foreach ($p in $items) {',
    '  if (-not (Test-Path -LiteralPath $p)) { continue }',
    '  $bin.MoveHere($p, 0x0414)',
    '}',
    '$deadline = (Get-Date).AddSeconds(4)',
    'do {',
    '  $remaining = @($items | Where-Object { Test-Path -LiteralPath $_ })',
    '  if ($remaining.Count -eq 0) { exit 0 }',
    '  Start-Sleep -Milliseconds 100',
    '} while ((Get-Date) -lt $deadline)',
    'throw ("Failed to move to Recycle Bin: " + ($remaining -join ", "))',
  ].join('\n');

  const input = Buffer.from(JSON.stringify(targets), 'utf8').toString('base64');
  let lastErr = null;
  for (const bin of ['powershell.exe', 'pwsh']) {
    try {
      await execFn(bin, ['-NoProfile', '-NonInteractive', '-Command', psScript], {
        input,
        timeout: 30000,
        windowsHide: true,
      });
      return { trashed: targets, backend: 'windows-recycle-bin' };
    } catch (err) {
      lastErr = err;
      if (err?.code !== 'ENOENT') break;
    }
  }
  const detail = String(lastErr?.stderr || lastErr?.message || lastErr || '').trim();
  throw new Error(`Windows Recycle Bin unavailable: ${detail || 'PowerShell failed'}`);
}

async function moveToTrashMacOS(targets, execFn) {
  const script = [
    'on run argv',
    '  tell application "Finder"',
    '    repeat with p in argv',
    '      delete (POSIX file (p as text) as alias)',
    '    end repeat',
    '  end tell',
    'end run',
  ].join('\n');
  try {
    await execFn('osascript', ['-e', script, ...targets], { timeout: 30000 });
    return { trashed: targets, backend: 'macos-finder-trash' };
  } catch (err) {
    const detail = String(err?.stderr || err?.message || err || '').trim();
    throw new Error(`macOS Trash unavailable: ${detail || 'osascript failed'}`);
  }
}

async function moveToTrashLinux(targets, execFn) {
  const candidates = [
    { bin: 'gio', args: ['trash', '--', ...targets], backend: 'gio-trash' },
    { bin: 'trash-put', args: ['--', ...targets], backend: 'trash-put' },
  ];
  let lastErr = null;
  for (const c of candidates) {
    try {
      await execFn(c.bin, c.args, { timeout: 30000 });
      return { trashed: targets, backend: c.backend };
    } catch (err) {
      lastErr = err;
      if (err?.code !== 'ENOENT') {
        const detail = String(err?.stderr || err?.message || err || '').trim();
        throw new Error(`OS Trash command "${c.bin}" failed: ${detail || 'unknown error'}`);
      }
    }
  }
  const detail = String(lastErr?.message || '').trim();
  throw new Error(
    `OS Trash utility unavailable on ${process.platform} (install glib2/gio or trash-cli)${detail ? `: ${detail}` : ''}`,
  );
}

/**
 * Move existing absolute paths to the OS Trash / Recycle Bin.
 * Never permanently deletes files; throws explicitly if OS Trash is unavailable.
 */
export async function movePathsToTrash(paths, { platform = process.platform, execFn = execFileAsync } = {}) {
  const targets = existingAbsolutePaths(paths);
  if (targets.length === 0) {
    return { trashed: [], backend: 'none' };
  }
  if (platform === 'win32') return moveToTrashWindows(targets, execFn);
  if (platform === 'darwin') return moveToTrashMacOS(targets, execFn);
  return moveToTrashLinux(targets, execFn);
}
