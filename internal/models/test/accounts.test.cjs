'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { googleProfiles } = require('../runtime/google-profiles.cjs');
const { createChatGPTAccounts } = require('../runtime/vendor/siwc-accounts.cjs');

function temp(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'regravity-account-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}
test('switching Google accounts selects a different native credential profile', t => {
  const dir = temp(t);
  const load = () => googleProfiles(dir);
  const desktop = load();
  assert.equal(desktop.running, 'desktop');
  desktop.add('First');
  const first = load();
  first.add('Second');
  const second = load();
  assert.notEqual(first.running,second.running);
  second.select(first.running);
  assert.equal(load().running, first.running);
  second.select('desktop');
  assert.equal(load().running, 'desktop');
});

test('Google identities survive restarts, transient reads and switches; sign-out clears only the running profile', t => {
  const dir = temp(t), load = () => googleProfiles(dir);
  const desktop = load(), first = {name:'First', email:'first@example.test'}, second = {name:'Second', email:'second@example.test'};
  desktop.rememberIdentity(first);
  desktop.add('Work');
  const work = load();
  desktop.rememberIdentity(null);
  work.rememberIdentity(second);
  work.rememberIdentity(undefined);
  assert.deepEqual(load().list().map(p => p.identity), [first, second]);
  work.select('desktop');
  const back = load();
  assert.deepEqual(back.list().map(p => p.identity), [first, second]);
  back.rememberIdentity(null);
  assert.deepEqual(load().list().map(p => p.identity), [null, second]);
});

test('upgrading a legacy private workspace retains its selected account and leaves existing files alone', t => {
  const dir = temp(t), id = '1234abcd';
  const index = path.join(dir, 'google-profiles.json');
  fs.writeFileSync(index, JSON.stringify({active:id, entries:[{id,label:'Work'}], themeFrom:'desktop'}));
  const settings = path.join(dir, 'google-profiles', id, 'gemini', 'config', 'config.json');
  fs.mkdirSync(path.dirname(settings), {recursive:true});
  fs.writeFileSync(settings, '{"userSettings":{"themeMode":"THEME_MODE_DARK"}}');
  const profiles = googleProfiles(dir);
  assert.equal(profiles.running, id);
  profiles.rememberIdentity({email:'work@example.test',name:'Work'});
  assert.equal(JSON.parse(fs.readFileSync(index)).themeFrom, undefined);
  assert.equal(fs.readFileSync(settings, 'utf8'), '{"userSettings":{"themeMode":"THEME_MODE_DARK"}}');
});

test('existing single ChatGPT login survives adding and switching a second account', async t => {
  const directory = temp(t);
  const legacy = path.join(directory, 'chatgpt-account.json');
  fs.writeFileSync(legacy, 'first');
  const accounts = createChatGPTAccounts({ directory, createAuth: ({ storageFile }) => ({
    getStatus: () => ({ status: 'connected', sharing: true }),
    getSubject: () => fs.readFileSync(storageFile, 'utf8'),
    signIn: async ({ onConnected }) => { fs.writeFileSync(storageFile, 'second'); await onConnected(); },
    getAccessToken: async () => fs.readFileSync(storageFile, 'utf8'),
    signOut: async () => ({}),
  }) });
  assert.equal(accounts.current().getSubject(), 'first');
  const rows = await accounts.add();
  const next = rows.find(row => !row.active).id;
  assert.equal(await accounts.getAccessToken(), 'first');
  accounts.setActive(next);
  assert.equal(await accounts.getAccessToken(), 'second');
  assert.equal(await accounts.forSubject('first').getAccessToken(), 'first');
  await accounts.remove(next);
  assert.equal(await accounts.getAccessToken(), 'first');
  assert.throws(() => accounts.forSubject('second'), {code:'tool_account'});
});

test('sign-out revokes a late rotation before reporting success', async t => {
  const {createChatGPTAuth} = require('../runtime/vendor/siwc.cjs');
  const storageFile = path.join(temp(t), 'login.json'), issuer = 'https://accounts.example';
  const saved = {status:'connected', clientId:'client', subject:'first', scopes:['chatgpt.tokens.use.direct'],
    credentials:{accessToken:'old-access', refreshToken:'old-refresh', expiresAt:0}};
  fs.writeFileSync(storageFile, JSON.stringify({version:1, encrypted:Buffer.from(JSON.stringify(saved)).toString('base64')}));
  const sent = Promise.withResolvers(), response = Promise.withResolvers(), revoked = [];
  const auth = createChatGPTAuth({storageFile, issuer,
    encryption:{isAvailable:() => true, encrypt:s => Buffer.from(s), decrypt:b => b.toString()},
    fetch:async (url, options) => {
      if (url.endsWith('/openid-configuration')) return Response.json({issuer, authorization_endpoint:issuer+'/auth',
        jwks_uri:issuer+'/keys', token_endpoint:issuer+'/tokens', revocation_endpoint:issuer+'/revoke'});
      if (url.endsWith('/tokens')) { sent.resolve(); return response.promise; }
      assert.equal(url, issuer+'/revoke');
      revoked.push(options.body.get('token'));
      return new Response();
    }});
  const access = assert.rejects(auth.getAccessToken(), {code:'auth_changed'});
  await sent.promise;
  const logout = auth.signOut();
  assert.equal(auth.getStatus().status, 'disconnected');
  response.resolve(Response.json({refresh_token:'new-refresh', token_type:'Bearer', expires_in:3600, access_token:'new-access'}));
  await access;
  assert.equal((await logout).remoteRevoked, true);
  assert.deepEqual(revoked, ['new-refresh']);
});
