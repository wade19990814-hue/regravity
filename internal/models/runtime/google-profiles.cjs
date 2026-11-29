'use strict';
const {providerError} = require('./diagnostics.cjs');

const fs = require('node:fs');
const path = require('node:path');
const { randomBytes, randomUUID } = require('node:crypto');

// Profile IDs select the native Google credential store. Antigravity owns the
// workspace paths for every account.
function googleProfiles(directory) {
  const file = path.join(directory, 'google-profiles.json');
  const shared = { id: 'desktop', label: 'Antigravity' };
  function read() {
    let data;
    try { data = JSON.parse(fs.readFileSync(file, 'utf8')); }
    catch (err) { if (err.code === 'ENOENT') return { active: shared.id, entries: [] }; throw err; }
    if (!Array.isArray(data.entries) || !data.entries.every(p => /^[a-f0-9]{8}$/.test(p.id) && typeof p.label === 'string')
        || ![shared, ...data.entries].some(p => p.id === data.active)) throw providerError('google_unavailable', {detail:'google-profiles.json'});
    return data;
  }
  function save(data) {
    delete data.themeFrom; // An earlier version kept a separate theme per profile.
    const tmp = file + '.' + randomUUID() + '.tmp';
    try { fs.writeFileSync(tmp, JSON.stringify(data), { flag: 'wx' }); fs.renameSync(tmp, file); }
    finally { fs.rmSync(tmp, { force: true }); }
  }
  function list() {
    const { active, entries, identities } = read();
    return [shared, ...entries].map(p => ({ ...p, active: p.id === active, identity: identities?.[p.id] ?? null }));
  }
  function rememberIdentity(identity) {
    if (identity === undefined) return; // The local service is unavailable.
    const data = read();
    if (data.active !== running) return; // An earlier request completed during a switch.
    const previous = data.identities?.[running];
    if (previous?.name === identity?.name && previous?.email === identity?.email) return;
    data.identities ??= {};
    if (identity) data.identities[running] = {name: identity.name, email: identity.email};
    else delete data.identities[running];
    save(data);
  }
  function add(label, loginMode) {
    if (typeof label !== 'string' || !label.trim() || label.trim().length > 64) throw providerError('google_label');
    const data = read();
    if ([shared, ...data.entries].some(p => p.label === label.trim())) throw Error('此备注已存在。');
    let id;
    do { id = randomBytes(4).toString('hex'); } while (data.entries.some(p => p.id === id) || id === '00000000');
    data.entries.push({ id, label: label.trim() });
    data.active = id;
    if (loginMode === 'copy' || loginMode === 'browser') {
      data.nextLogin = { profile: id, mode: loginMode, expires: Date.now() + 600000 };
    }
    save(data);
  }
  function select(id) {
    const data = read();
    if (![shared, ...data.entries].some(p => p.id === id)) throw providerError('google_missing');
    delete data.nextLogin;
    save({ ...data, active: id });
  }
  const running = read().active;
  function takeLogin() {
    const data = read(), request = data.nextLogin;
    if (!request) return;
    delete data.nextLogin;
    save(data);
    if (running !== shared.id && request.profile === running && request.expires > Date.now() &&
        ['copy','browser'].includes(request.mode)) return request.mode;
  }
  function remove(id) {
    const data = read();
    if (id === shared.id || id === running || id === data.active || !data.entries.some(p => p.id === id))
      throw providerError('google_remove');
    data.entries = data.entries.filter(p => p.id !== id);
    if (data.identities) delete data.identities[id];
    save(data);
  }
  return { list, rememberIdentity, add, select, remove, selected: () => read().active, running, takeLogin };
}
module.exports = { googleProfiles };
