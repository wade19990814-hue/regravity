'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createChatGPTAccounts } = require('../runtime/vendor/siwc-accounts.cjs');

function temp(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'regravity-account-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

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

test('sign-out only confirms revocation when the pending refresh outcome is known', async t => {
  const crypto = require('node:crypto');
  const {createChatGPTAuth} = require('../runtime/vendor/siwc.cjs');
  const keys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = keys.publicKey.export({ format: 'jwk' });
  const issuer = 'https://accounts.example';
  const enc = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const makeIdToken = sub => {
    const nowSec = Math.floor(Date.now() / 1000);
    const signed = enc({ alg: 'RS256' }) + '.' + enc({ iss: issuer, aud: 'client', sub, iat: nowSec, exp: nowSec + 600 });
    return signed + '.' + crypto.sign('RSA-SHA256', Buffer.from(signed), keys.privateKey).toString('base64url');
  };
  const refreshed = {token_type:'Bearer', expires_in:3600, access_token:'new-access'};
  const cases = [
    {name:'no pending refresh', pending:false, confirmed:true},
    {name:'replacement issued', body:{...refreshed, refresh_token:'new-refresh'}, token:'new-refresh', confirmed:true},
    {name:'existing token retained', body:refreshed, confirmed:true},
    {name:'existing token retained with verified identity', body:{...refreshed, id_token:makeIdToken('first')}, confirmed:true},
    {name:'existing token retained with mismatched identity', body:{...refreshed, id_token:makeIdToken('other')}, confirmed:false},
    {name:'refresh response lost', body:null, confirmed:false},
    {name:'incomplete refresh response', body:{token_type:'Bearer'}, confirmed:false},
    {name:'unverified identity response', body:{...refreshed, id_token:'unverified'}, confirmed:false},
    {name:'revocation rejected', body:refreshed, status:400, confirmed:false},
  ];
  for (const {name, body, token = 'old-refresh', status = 200, pending = true, confirmed} of cases) {
    await t.test(name, async t => {
      const storageFile = path.join(temp(t), 'login.json');
      const saved = {status:'connected', clientId:'client', subject:'first', scopes:['chatgpt.tokens.use.direct'],
        credentials:{accessToken:'old-access', refreshToken:'old-refresh', expiresAt:0}};
      fs.writeFileSync(storageFile, JSON.stringify({version:1, encrypted:Buffer.from(JSON.stringify(saved)).toString('base64')}));
      const sent = Promise.withResolvers(), response = Promise.withResolvers(), revoked = [];
      const auth = createChatGPTAuth({storageFile, issuer,
        encryption:{isAvailable:() => true, encrypt:s => Buffer.from(s), decrypt:b => b.toString()},
        fetch:async (url, options) => {
          if (url.endsWith('/openid-configuration')) return Response.json({issuer, authorization_endpoint:issuer+'/auth',
            jwks_uri:issuer+'/keys', token_endpoint:issuer+'/tokens', revocation_endpoint:issuer+'/revoke'});
          if (url.endsWith('/keys')) return Response.json({ keys: [jwk] });
          if (url.endsWith('/tokens')) { sent.resolve(); return response.promise; }
          assert.equal(url, issuer+'/revoke');
          revoked.push(options.body.get('token'));
          return new Response(null, {status});
        }});
      const access = pending ? assert.rejects(auth.getAccessToken(), {code:'auth_changed'}) : null;
      if (pending) await sent.promise;
      const logout = auth.signOut();
      assert.equal(auth.getStatus().status, 'disconnected');
      if (pending) {
        if (body) response.resolve(Response.json(body));
        else response.reject(new Error('refresh response lost'));
        await access;
      }
      const result = await logout;
      assert.equal(result.status, 'disconnected');
      assert.equal(result.remoteRevoked, confirmed);
      assert.equal(result.warningDiagnostic?.key, confirmed ? undefined : 'remote_revoke_unconfirmed');
      assert.deepEqual(revoked, [token]);
    });
  }
});

test('siwc handles clock skew, non-rotating refresh tokens, callback error details, and localized revocation warnings', async t => {
  const crypto = require('node:crypto');
  const { createChatGPTAuth, chatGPTRequestError } = require('../runtime/vendor/siwc.cjs');
  const { setAppLocale } = require('../runtime/diagnostics.cjs');
  setAppLocale('en');
  t.after(() => setAppLocale('en'));

  const callbackErr = chatGPTRequestError({ error: 'temporarily_unavailable' });
  assert.equal(callbackErr.code, 'siwc_request_failed');
  assert.equal(callbackErr.diagnostic.detail, 'temporarily_unavailable');

  const keys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = keys.publicKey.export({ format: 'jwk' });
  const enc = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const issuer = 'https://skew.example.test';
  const clientId = 'client-skew';
  const makeIdToken = (iatOffsetSec, nonce) => {
    const nowSec = Math.floor(Date.now() / 1000);
    const body = { iss: issuer, aud: clientId, sub: 'sub-skew', iat: nowSec + iatOffsetSec, exp: nowSec + 600, ...(nonce ? { nonce } : {}) };
    const signed = enc({ alg: 'RS256' }) + '.' + enc(body);
    return signed + '.' + crypto.sign('RSA-SHA256', Buffer.from(signed), keys.privateKey).toString('base64url');
  };

  let tokenMode = 'login';
  let loginNonce, callbackPage;
  const auth = createChatGPTAuth({
    storageFile: path.join(temp(t), 'skew.json'), issuer,
    encryption: { isAvailable: () => true, encrypt: s => Buffer.from(s), decrypt: b => b.toString() },
    openBrowser: target => {
      const params = new URL(target).searchParams;
      loginNonce = params.get('nonce');
      const cb = new URL(params.get('redirect_uri'));
      cb.search = new URLSearchParams({ state: params.get('state'), client_id: clientId, code: 'ok' });
      callbackPage = fetch(cb).then(r => r.text());
    },
    fetch: async url => {
      if (url.endsWith('/openid-configuration')) {
        return Response.json({ issuer, authorization_endpoint: issuer + '/auth', token_endpoint: issuer + '/token', jwks_uri: issuer + '/keys', revocation_endpoint: issuer + '/revoke' });
      }
      if (url.endsWith('/keys')) return Response.json({ keys: [jwk] });
      if (url.endsWith('/revoke')) return new Response(null, { status: 503 });
      assert.equal(url, issuer + '/token');
      if (tokenMode === 'login') {
        return Response.json({ id_token: makeIdToken(30, loginNonce), scope: 'openid offline_access chatgpt.tokens.use.direct',
          access_token: 'access-1', refresh_token: 'refresh-1', expires_in: 30, token_type: 'Bearer' });
      }
      if (tokenMode === 'refresh-no-rotate') {
        return Response.json({ id_token: makeIdToken(30), access_token: 'access-2', expires_in: 30, token_type: 'Bearer' });
      }
      if (tokenMode === 'refresh-empty') {
        return Response.json({ access_token: 'access-3', refresh_token: '', expires_in: 30, token_type: 'Bearer' });
      }
      return Response.json({ id_token: makeIdToken(90), access_token: 'access-4', refresh_token: 'refresh-4', expires_in: 600, token_type: 'Bearer' });
    },
  });

  // +30s clock skew is accepted (within 60s leeway).
  await auth.signIn();
  await callbackPage;
  // Omitted refresh_token on refresh preserves the prior token (RFC 6749 §6).
  tokenMode = 'refresh-no-rotate';
  assert.equal(await auth.getAccessToken(), 'access-2');

  // Empty string refresh_token is still rejected.
  tokenMode = 'refresh-empty';
  await assert.rejects(auth.getAccessToken(), { code: 'invalid_token_response' });
  assert.equal(auth.getStatus().status, 'reauth_required');

  // Re-login then verify >60s skew still fails.
  tokenMode = 'login';
  await auth.signIn();
  await callbackPage;
  tokenMode = 'refresh-bad-skew';
  await assert.rejects(auth.getAccessToken(), { code: 'invalid_id_token' });

  // Failed remote revocation returns a localized diagnostic warning instead of hardcoded Chinese.
  tokenMode = 'login';
  await auth.signIn();
  await callbackPage;
  const signOutResult = await auth.signOut();
  assert.equal(signOutResult.remoteRevoked, false);
  assert.equal(signOutResult.warningDiagnostic.key, 'remote_revoke_unconfirmed');
  assert.match(signOutResult.warning, /remote revocation/i);
});

test('siwc-accounts byId returns the matching account instance and rejects unknown ids', async t => {
  const directory = temp(t);
  const accounts = createChatGPTAccounts({
    directory,
    createAuth: ({ storageFile }) => ({
      getStatus: () => ({ status: 'connected', sharing: true }),
      getSubject: () => path.basename(storageFile),
      signIn: async ({ onConnected }) => { await onConnected(); },
      getAccessToken: async () => 'tok',
      signOut: async () => ({ remoteRevoked: true }),
    }),
  });
  const rows = await accounts.add();
  assert.equal(accounts.byId(rows[0].id).getSubject(), `chatgpt-siwc-${rows[0].id}.json`);
  assert.throws(() => accounts.byId('missing-id'), { code: 'account_removed' });
});
