'use strict';
const {providerError} = require('./diagnostics.cjs');
const fs = require('node:fs');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const zlib = require('node:zlib');
const privateLayout = require('./profile-layout.cjs');

const originalHash = 'a8895eeba5c358b02ef369ce239e334aa4627b2a4e95763497b5242e098ebdee';
const cachedHash = {
  desktop: 'a22290ff6122e46ae8e390ca73b881ad3f6e38fd7bcc28d89b64b69e3e199fdb',
  private: '3b295da86866ee4fdce810b53afc9b991b013cc5db1d9aebf5426e45fb011caa'
};
const storageNames = id => Buffer.from('rg-' + id + '\0.rg-' + id + '\0rg-' + id + '.plugins\0', 'ascii');
function validImage(image, profile, executor) {
  if (profile === 'desktop') return digest(image) === cachedHash.desktop;
  const names = storageNames(profile);
  if (!image.subarray(0x400,0x400+names.length).equals(names)) return false;
  return createHash('sha256').update(image.subarray(0,0x400)).update(storageNames('00000000'))
    .update(image.subarray(0x400+names.length)).digest('hex') === (executor ? cachedHash.private :
      'e7ccf47e6876bc1750f02654f2dbab0a5ab1684722b95c56209d185fb6d62c2f');
}
const digest = data => createHash('sha256').update(data).digest('hex');

// These ZIP offsets belong only to the exact Windows release checked below.
function addExecutor(image) {
  const local = 188558293, central = 194647306, start = 188558330;
  const size = image.readUInt32LE(local + 18);
  const source = zlib.inflateRawSync(image.subarray(start, start + size)).toString();
  const filter = 'd.has(f.modelId.replace(i9b,""))';
  if (source.split(filter).length !== 2) throw providerError('runtime_start', {detail:'Orchestrator: model picker'});
  const updated = Buffer.from(source.replace(filter, '(' + filter + '||(b==="executor"&&f.modelId.startsWith("regravity-chatgpt-")))'));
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

function prepareServer(original, root, profile, executor = false) {
  if (profile === 'desktop' && !executor) return original;
  if (profile !== 'desktop' && !/^[a-f0-9]{8}$/.test(profile)) throw providerError('google_unavailable', {detail:'profile ID'});
  const dir = path.join(root, executor ? 'runtime-2.36.0-v1' : 'profiles-2.36.0-v1', profile);
  const exe = path.join(dir, 'language_server.exe');
  if (fs.existsSync(exe) && validImage(fs.readFileSync(exe), profile, executor)) return exe;
  const image = fs.readFileSync(original);
  if (digest(image) !== originalHash) throw providerError('runtime_start', {detail:'language_server.exe: SHA-256'});
  if (executor) addExecutor(image);
  if (profile !== 'desktop') {
    for (const [offset, value] of privateLayout) Buffer.from(value, 'hex').copy(image, offset);
    storageNames(profile).copy(image, 0x400);
  }
  if (!validImage(image, profile, executor)) throw providerError('runtime_start', {detail:'runtime copy: SHA-256'});
  fs.mkdirSync(dir, { recursive: true });
  const temp = exe + '.' + randomUUID() + '.tmp';
  try { fs.writeFileSync(temp, image, { flag: 'wx' }); fs.renameSync(temp, exe); }
  finally { fs.rmSync(temp, { force: true }); }
  return exe;
}
module.exports = { prepareServer };
