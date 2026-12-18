'use strict';
const {providerError, atomicWrite} = require('./diagnostics.cjs');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const zlib = require('node:zlib');

const PATCH_VERSION = 1;
const executorPrefix = {
  chatgpt: 'regravity-chatgpt-',
  custom: 'regravity-custom-',
  all: 'regravity-',
};
const legacyDirs = [
  'profiles-2.36.0-v1',
  'runtime-2.36.0-v1',
  'runtime-2.36.0-custom-v1',
  'runtime-2.36.0-all-v1',
];
const eocdSignature = Buffer.from([0x50, 0x4b, 0x05, 0x06]);
const executorPattern = /new Set\(([A-Za-z_$][\w$]*)\s*===\s*"orchestrator"\?[^)]+\.executors\)[\s\S]{0,200}?([A-Za-z_$][\w$]*\.has\(([A-Za-z_$][\w$]*)\.modelId\.replace\([A-Za-z_$][\w$]*,""\)\))/g;
const spdxCommentPattern = /(?<=^|[;}\n])\/\*\n[^*'"`]{0,1200}SPDX-License-Identifier:[^*'"`]{0,200}\n\*\//g;
const licenseBannerPattern = /(?<=^|[;}\n])\/\*\n\n(?:(?!\*\/)[^`]){0,2400}(?:Permission is hereby granted, free of charge|Redistribution and use in source and binary forms)(?:(?!\*\/)[^`]){0,2400}\n\*\//g;

function compressToFit(source, maxSize) {
  const tryCompress = (text, levels) => {
    const payload = Buffer.from(text);
    for (const memLevel of levels) {
      const candidate = zlib.deflateRawSync(payload, { level: 9, memLevel });
      if (candidate.length <= maxSize) return { payload, compressed: candidate };
    }
    return null;
  };
  let fit = tryCompress(source, [6, 7]);
  if (fit) return fit;
  const withoutSpdx = source.replace(spdxCommentPattern, '');
  if (withoutSpdx.length < source.length) {
    fit = tryCompress(withoutSpdx, [6, 7]);
    if (fit) return fit;
  }
  const withoutLicenses = withoutSpdx.replace(licenseBannerPattern, '');
  if (withoutLicenses.length < withoutSpdx.length) {
    fit = tryCompress(withoutLicenses, [6, 7, 8, 5, 9]);
    if (fit) return fit;
  }
  fit = tryCompress(source, [5, 8, 9]);
  if (fit) return fit;
  throw providerError('runtime_start', {detail:'Orchestrator: ZIP entry size'});
}

function normalizeMode(executor) {
  if (executor === true) return 'chatgpt';
  if (!executor) return '';
  if (Object.hasOwn(executorPrefix, executor)) return executor;
  throw providerError('runtime_start', {detail:'Orchestrator: mode'});
}

const digest = data => createHash('sha256').update(data).digest('hex');

function findExecutorEntry(image) {
  let pos = 0;
  const matches = [];
  while ((pos = image.indexOf(eocdSignature, pos)) !== -1) {
    if (pos + 22 <= image.length) {
      const disk = image.readUInt16LE(pos + 4);
      const cdDisk = image.readUInt16LE(pos + 6);
      const cdCount = image.readUInt16LE(pos + 10);
      const cdSize = image.readUInt32LE(pos + 12);
      const cdOffset = image.readUInt32LE(pos + 16);
      const zipStart = pos - cdSize - cdOffset;
      if (disk === 0 && cdDisk === 0 && cdCount > 0 && zipStart >= 0 && zipStart + cdOffset + 4 <= image.length &&
        image.readUInt32LE(zipStart + cdOffset) === 0x02014b50) {
        let cpos = zipStart + cdOffset;
        for (let i = 0; i < cdCount; i++) {
          if (cpos + 46 > image.length || image.readUInt32LE(cpos) !== 0x02014b50) break;
          const compMethod = image.readUInt16LE(cpos + 10);
          const compSize = image.readUInt32LE(cpos + 20);
          const nameLen = image.readUInt16LE(cpos + 28);
          const extraLen = image.readUInt16LE(cpos + 30);
          const cmtLen = image.readUInt16LE(cpos + 32);
          const localRel = image.readUInt32LE(cpos + 42);
          const name = image.subarray(cpos + 46, cpos + 46 + nameLen).toString('utf8');
          if (compMethod === 8 && (name.endsWith('.js') || name.endsWith('.cjs') || name.endsWith('.mjs'))) {
            const local = zipStart + localRel;
            if (local + 30 <= image.length && image.readUInt32LE(local) === 0x04034b50) {
              const lNameLen = image.readUInt16LE(local + 26);
              const lExtraLen = image.readUInt16LE(local + 28);
              const start = local + 30 + lNameLen + lExtraLen;
              if (start + compSize <= image.length) {
                try {
                  const source = zlib.inflateRawSync(image.subarray(start, start + compSize)).toString('utf8');
                  if (source.includes('.modelId.replace(')) {
                    for (const m of source.matchAll(executorPattern)) {
                      matches.push({ local, central: cpos, start, size: compSize, source, role: m[1], filter: m[2], item: m[3] });
                    }
                  }
                } catch { /* Ignore non-deflate or corrupt entries. */ }
              }
            }
          }
          cpos += 46 + nameLen + extraLen + cmtLen;
        }
      }
    }
    pos += 4;
  }
  if (matches.length !== 1) throw providerError('runtime_start', {detail:'Orchestrator: model picker'});
  return matches[0];
}

function addExecutor(image, mode) {
  const entry = findExecutorEntry(image);
  if (entry.source.split(entry.filter).length !== 2) throw providerError('runtime_start', {detail:'Orchestrator: model picker'});
  const prefix = executorPrefix[mode];
  const updatedSource = entry.source.replace(
    entry.filter,
    '(' + entry.filter + '||(' + entry.role + '==="executor"&&' + entry.item + '.modelId.startsWith("' + prefix + '")))'
  );
  const { payload: updated, compressed } = compressToFit(updatedSource, entry.size);
  image.fill(0, entry.start + compressed.length, entry.start + entry.size);
  compressed.copy(image, entry.start);
  for (const offset of [entry.local + 14, entry.central + 16]) {
    image.writeUInt32LE(zlib.crc32(updated), offset);
    image.writeUInt32LE(compressed.length, offset + 4);
    image.writeUInt32LE(updated.length, offset + 8);
  }
}

function runtimeDir(root, mode) {
  return path.join(root, 'runtime-dynamic', mode, 'desktop');
}

function validCachedCopy(dir, sourceHash, mode) {
  const exe = path.join(dir, 'language_server.exe');
  const metaFile = path.join(dir, 'meta.json');
  if (!fs.existsSync(exe) || !fs.existsSync(metaFile)) return false;
  try {
    const meta = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
    if (meta.patchVersion !== PATCH_VERSION || meta.sourceHash !== sourceHash || meta.mode !== mode) return false;
    return digest(fs.readFileSync(exe)) === meta.patchedHash;
  } catch {
    return false;
  }
}

function pruneOtherModes(root, activeMode) {
  for (const dirName of legacyDirs) {
    try { fs.rmSync(path.join(root, dirName), { recursive: true, force: true }); }
    catch { /* Ignore locked or already-removed copies. */ }
  }
  for (const mode of Object.keys(executorPrefix)) {
    if (mode === activeMode) continue;
    try { fs.rmSync(path.join(root, 'runtime-dynamic', mode), { recursive: true, force: true }); }
    catch { /* Ignore locked or already-removed copies. */ }
  }
}

function prepareServer(original, root, profile, executor = '') {
  const mode = normalizeMode(executor);
  if (profile !== 'desktop') throw providerError('google_unavailable', {detail:'Google account switching is temporarily disabled'});
  if (!mode) {
    pruneOtherModes(root, '');
    return original;
  }
  const image = fs.readFileSync(original);
  const sourceHash = digest(image);
  const dir = runtimeDir(root, mode);
  const exe = path.join(dir, 'language_server.exe');
  if (validCachedCopy(dir, sourceHash, mode)) {
    pruneOtherModes(root, mode);
    return exe;
  }
  addExecutor(image, mode);
  const patchedHash = digest(image);
  fs.mkdirSync(dir, { recursive: true });
  atomicWrite(exe, image);
  atomicWrite(path.join(dir, 'meta.json'), JSON.stringify({ patchVersion: PATCH_VERSION, sourceHash, mode, patchedHash }));
  pruneOtherModes(root, mode);
  return exe;
}

module.exports = { prepareServer, addExecutor, findExecutorEntry };
