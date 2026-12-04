'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const messages = require('../../../frontend/dist/provider-diagnostics.js');
let appLocale = 'en';

function setAppLocale(locale) { appLocale = locale; }

// Keep the rendered message for chat, native dialogs and older setup windows.
// The setup window renders the same diagnostic in its independently chosen language.
function providerError(key, {params, detail, code = key} = {}) {
  const diagnostic = {key, params, detail};
  return Object.assign(new Error(messages.format(appLocale, diagnostic)), {code, diagnostic});
}

function atomicWrite(file, data, { mode, mkdir } = {}) {
  if (mkdir) fs.mkdirSync(path.dirname(file), { recursive: true, mode: mkdir });
  const tmp = `${file}.${randomUUID()}.tmp`;
  const opts = mode ? { flag: 'wx', mode } : { flag: 'wx' };
  try {
    fs.writeFileSync(tmp, data, opts);
    fs.renameSync(tmp, file);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

async function readBody(req, maxBytes, overflowMessage) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) throw new Error(overflowMessage);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

module.exports = { setAppLocale, providerError, atomicWrite, readBody };
