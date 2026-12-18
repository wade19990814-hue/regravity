'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const diagnostics = require('../../../frontend/dist/provider-diagnostics.js');
const {setAppLocale} = require('../runtime/diagnostics.cjs');
const {testModel} = require('../runtime/custom-services.cjs');
const {chatGPTRequestError} = require('../runtime/vendor/siwc.cjs');
const {startBridge} = require('../runtime/bridge.cjs');
const {beginAuthFeedback} = require('../runtime/auth-feedback.cjs');

test('every provider message has text and the same named parameters in every setup language', () => {
  const html = fs.readFileSync(path.join(__dirname, '../../../frontend/dist/index.html'), 'utf8');
  const select = html.match(/<select[^>]*id="setupLanguage"[^>]*>([\s\S]*?)<\/select>/)[1];
  const languages = [...select.matchAll(/<option value="([^"]+)"/g)].map(match => match[1]).sort();
  const root = path.join(__dirname, '../runtime');
  const sources = fs.readdirSync(root, {recursive:true}).filter(file => file.endsWith('.cjs')).map(file => path.join(root,file));
  sources.push(path.join(__dirname, '../../app/app_models.go'));
  for (const source of sources) {
    const code = fs.readFileSync(source, 'utf8');
    for (const match of code.matchAll(/\b(?:providerError|accountError|text)\(\s*['"]([a-z_]+)['"]/g)) {
      assert.ok(Object.hasOwn(diagnostics.messages, match[1]), path.basename(source) + ': ' + match[1]);
    }
  }
  const parameters = text => (text.match(/\{\w+\}/g) || []).sort();
  for (const [key, translations] of Object.entries(diagnostics.messages)) {
    assert.deepEqual(Object.keys(translations).sort(), languages, key);
    for (const [locale, text] of Object.entries(translations)) {
      assert.ok(text.trim(), key + ' ' + locale);
      assert.deepEqual(parameters(text), parameters(translations.en), key + ' ' + locale);
    }
  }
  const folder = 'C:/User/{path}/$1';
  assert.ok(diagnostics.format('ar', {key:'control_permissions', params:{path:folder}}).includes(folder));
});

test('chat uses the installed language and retains the subscription error code', async t => {
  setAppLocale('de');
  t.after(() => setAppLocale('en'));
  const row = {id:'fixture', model:'demo', authType:'siwc', reasoningEfforts:[]};
  const code = 'subscription_sharing_usage_limit_exceeded';
  const bridge = await startBridge({official:'https://example.test', authorize:async () => true,
    connections:() => [row], record() {}, generate:async () => { throw chatGPTRequestError({error:{code}}, 429); }});
  t.after(() => bridge.close());
  const response = await fetch(bridge.endpoint + '/v1internal:streamGenerateContent', {
    method:'POST', body:JSON.stringify({model:'regravity-chatgpt-fixture', request:{}})
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.message, diagnostics.messages.quota.de + ' (' + code + ')');
});

test('failed custom tool tests preserve their diagnostic in the control response', async t => {
  setAppLocale('zh-CN');
  t.after(() => setAppLocale('en'));
  const result = await testModel({
    resolve: () => [{id:'fixture'}],
    generate: async (_row, _request, _signal, onChunk) => {
      onChunk({candidates:[{content:{parts:[{text:'READY'}]}}]});
    }
  }, 'fixture');
  assert.deepEqual(JSON.parse(JSON.stringify(result)), {
    chat:true, tools:false, detail:diagnostics.messages.test_tool['zh-CN'], diagnostic:{key:'test_tool'},
  });
});

test('authorization feedback follows the browser language, including traditional Chinese and RTL', () => {
  for (const [header, lang] of [['fr;q=0.1, ja-JP;q=0.9','ja'], ['zh-TW','zh-Hant'], ['ar-EG','ar'], ['*','en']]) {
    let page = '';
    const finish = beginAuthFeedback({setHeader() {}, write:s => {page += s;}, end:s => {page += s;}}, header);
    finish('denied');
    assert.ok(page.includes('lang="' + lang + '"'));
    assert.ok(page.includes(diagnostics.messages.auth_canceled[lang]));
    if (lang === 'ar') assert.ok(page.includes('dir="rtl"'));
  }
});
