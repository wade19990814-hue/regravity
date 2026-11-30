'use strict';
const {providerError} = require('./diagnostics.cjs');
const fs = require('node:fs');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const zlib = require('node:zlib');
const privateLayout = require('./profile-layout.cjs');

const originalHash = 'a8895eeba5c358b02ef369ce239e334aa4627b2a4e95763497b5242e098ebdee';
const executorPrefix = {
  chatgpt: 'regravity-chatgpt-',
  custom: 'regravity-custom-',
  all: 'regravity-',
};
const runtimeDir = {
  '': 'profiles-2.36.0-v1',
  chatgpt: 'runtime-2.36.0-v1',
  custom: 'runtime-2.36.0-custom-v1',
  all: 'runtime-2.36.0-all-v1',
};
const cachedHash = {
  '': {
    private: 'e7ccf47e6876bc1750f02654f2dbab0a5ab1684722b95c56209d185fb6d62c2f',
  },
  chatgpt: {
    desktop: 'a22290ff6122e46ae8e390ca73b881ad3f6e38fd7bcc28d89b64b69e3e199fdb',
    private: '3b295da86866ee4fdce810b53afc9b991b013cc5db1d9aebf5426e45fb011caa',
  },
  custom: {
    desktop: 'd8cd4e938c1d9d3f66d23e7efc483665330ff1deb65791fdef247c1866abd500',
    private: '33fee9760360b21d82f2dd02c3f003eded2ed0bae269a6157167c9a3adb2e489',
  },
  all: {
    desktop: '05e42538777c9ed76c7ded1c2c16ed6c1d4fdde3cbd783a7dca356a9ef35ffad',
    private: 'afee7756be730b16d06073659a9d271e911cabad8426e0b11cbfeb1a9fc4208b',
  },
};
const storageNames = id => Buffer.from('rg-' + id + '\0.rg-' + id + '\0rg-' + id + '.plugins\0', 'ascii');
function normalizeMode(executor) {
  if (executor === true) return 'chatgpt';
  if (!executor) return '';
  if (Object.hasOwn(executorPrefix, executor)) return executor;
  throw providerError('runtime_start', {detail:'Orchestrator: mode'});
}
function validImage(image, profile, mode) {
  if (profile === 'desktop') return digest(image) === cachedHash[mode]?.desktop;
  const names = storageNames(profile);
  if (!image.subarray(0x400,0x400+names.length).equals(names)) return false;
  return createHash('sha256').update(image.subarray(0,0x400)).update(storageNames('00000000'))
    .update(image.subarray(0x400+names.length)).digest('hex') === cachedHash[mode]?.private;
}
const digest = data => createHash('sha256').update(data).digest('hex');

// These ZIP offsets belong only to the exact Windows release checked below.
function addExecutor(image, mode) {
  const local = 188558293, central = 194647306, start = 188558330;
  const size = image.readUInt32LE(local + 18);
  const source = zlib.inflateRawSync(image.subarray(start, start + size)).toString();
  const filter = 'd.has(f.modelId.replace(i9b,""))';
  if (source.split(filter).length !== 2) throw providerError('runtime_start', {detail:'Orchestrator: model picker'});
  const prefix = executorPrefix[mode];
  const updated = Buffer.from(source.replace(filter, '(' + filter + '||(b==="executor"&&f.modelId.startsWith("' + prefix + '")))'));
  const compressed = zlib.deflateRawSync(updated, { level: 9, memLevel: 7 });
  if (compressed.length > size) throw providerError('runtime_start', {detail:'Orchestrator: ZIP entry size'});
  image.fill(0, start + compressed.length, start + size);
  compressed.copy(image, start);
  for (const offset of [local + 14, central + 16]) {
    image.writeUInt32LE(zlib.crc32(updated), offset);
    image.writeUInt32LE(compressed.length, offset + 4);
    image.writeUInt32LE(updated.length, offset + 8);
  }
}

function pruneOtherModes(root, profile, activeMode) {
  for (const [mode, dirName] of Object.entries(runtimeDir)) {
    if (mode === activeMode || (profile === 'desktop' && !mode)) continue;
    try { fs.rmSync(path.join(root, dirName, profile), { recursive: true, force: true }); }
    catch { /* Ignore locked or already-removed copies. */ }
  }
}

function prepareServer(original, root, profile, executor = '') {
  const mode = normalizeMode(executor);
  if (profile === 'desktop' && !mode) {
    pruneOtherModes(root, profile, mode);
    return original;
  }
  if (profile !== 'desktop' && !/^[a-f0-9]{8}$/.test(profile)) throw providerError('google_unavailable', {detail:'profile ID'});
  const dir = path.join(root, runtimeDir[mode], profile);
  const exe = path.join(dir, 'language_server.exe');
  if (fs.existsSync(exe) && validImage(fs.readFileSync(exe), profile, mode)) {
    pruneOtherModes(root, profile, mode);
    return exe;
  }
  const image = fs.readFileSync(original);
  if (digest(image) !== originalHash) throw providerError('runtime_start', {detail:'language_server.exe: SHA-256'});
  if (mode) addExecutor(image, mode);
  if (profile !== 'desktop') {
    for (const [offset, value] of privateLayout) Buffer.from(value, 'hex').copy(image, offset);
    storageNames(profile).copy(image, 0x400);
  }
  if (!validImage(image, profile, mode)) throw providerError('runtime_start', {detail:'runtime copy: SHA-256'});
  fs.mkdirSync(dir, { recursive: true });
  const temp = exe + '.' + randomUUID() + '.tmp';
  try { fs.writeFileSync(temp, image, { flag: 'wx' }); fs.renameSync(temp, exe); }
  finally { fs.rmSync(temp, { force: true }); }
  pruneOtherModes(root, profile, mode);
  return exe;
}
module.exports = { prepareServer };
