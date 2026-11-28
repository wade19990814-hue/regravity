'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { createChatGPTAuth } = require('../runtime/vendor/siwc.cjs');
const { createChatGPTAccounts } = require('../runtime/vendor/siwc-accounts.cjs');

test('browser confirms the saved account and distinguishes denial, identity-only and exchange failure', async t => {
  const issuer = 'https://issuer.example.test';
  const keys = crypto.generateKeyPairSync('rsa', {modulusLength: 2048});
  const jwk = keys.publicKey.export({format: 'jwk'});
  const enc = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  for (const [scenario, title] of [
    ['success', 'ChatGPT 登录成功'], ['duplicate', '这个 ChatGPT 账号已经添加'],
    ['limited', 'ChatGPT 已登录，订阅尚未授权'], ['denied', '本次 ChatGPT 授权已取消'], ['failed', 'ChatGPT 登录未完成']
  ]) await t.test(scenario, async t => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'regravity-auth-test-'));
    t.after(() => fs.rmSync(directory, {recursive: true, force: true}));
    let nonce, page;
    const clientId = 'sample';
    const accounts = createChatGPTAccounts({directory, createAuth: options => createChatGPTAuth({
      ...options, issuer, encryption: {isAvailable: () => true, encrypt: Buffer.from, decrypt: data => data.toString()},
      openBrowser(target) {
        const params = new URL(target).searchParams;
        nonce = params.get('nonce');
        const callback = new URL(params.get('redirect_uri'));
        callback.search = new URLSearchParams({state: params.get('state'), client_id: clientId,
          ...(scenario === 'denied' ? {error: 'access_denied'} : {code: 'sample-code'})});
        page = fetch(callback, {headers: {'accept-language': 'zh-CN'}}).then(res => res.text());
      },
      async fetch(url) {
        if (url.endsWith('/openid-configuration')) return Response.json({issuer,
          authorization_endpoint: issuer+'/authorize', token_endpoint: issuer+'/token', jwks_uri: issuer+'/keys'});
        if (url.endsWith('/keys')) return Response.json({keys: [jwk]});
        assert.equal(url, issuer+'/token');
        if (scenario === 'failed') return Response.json({}, {status: 503});
        const now = Math.floor(Date.now()/1000);
        const signed = enc({alg: 'RS256'})+'.'+enc({iss: issuer, aud: clientId, sub: 'sample', iat: now, exp: now+600, nonce});
        const id_token = signed+'.'+crypto.sign('RSA-SHA256', Buffer.from(signed), keys.privateKey).toString('base64url');
        return Response.json({id_token, ...(scenario === 'limited' ? {scope: 'openid'} :
          {scope: 'openid chatgpt.tokens.use.direct', access_token: 'sample', expires_in: 600, token_type: 'bearer'})});
      }
    })});
    if (scenario === 'duplicate') { await accounts.add(); await page; }
    if (['denied','duplicate','failed'].includes(scenario)) await assert.rejects(accounts.add());
    else await accounts.add();
    const html = await page;
    assert.match(html, /正在确认 ChatGPT 登录/);
    assert.ok(html.includes('<h1>'+title+'</h1>'));
    assert.ok(!html.includes('sample-code'));
    const rows = accounts.list();
    assert.equal(rows.length, ['failed','denied'].includes(scenario) ? 0 : 1);
    if (rows.length) assert.equal(rows[0].sharing, scenario !== 'limited');
  });
});
