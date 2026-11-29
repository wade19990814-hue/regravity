'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {customServices} = require('../runtime/custom-services.cjs');
const {groupId, resolveVariant} = require('../runtime/vendor/native-models.cjs');

test('same model ID on two services retains separate routes, selections and credentials after restart', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'regravity-custom-'));
  t.after(() => fs.rmSync(dir,{recursive:true,force:true}));
  const encryption = {encryptString:s => Buffer.from(s),decryptString:b => b.toString()};
  const urls = [];
  const send = async (url,options) => {
    urls.push(url);
    assert.equal(options.redirect,'error');
    assert.equal(options.headers['user-agent'],'Regravity');
    assert.equal(options.headers.authorization,url.startsWith('https://one.test/') ? 'Bearer one-key' : 'Bearer two-key');
    if (url.endsWith('/models')) return Response.json({data:[{id:'sample'}]});
    const event = url.endsWith('/responses') ? {type:'response.completed',response:{status:'completed',output:[]}} :
      {choices:[{index:0,delta:{content:'OK'},finish_reason:'stop'}]};
    return new Response('data: '+JSON.stringify(event)+'\n\n');
  };
  const store = customServices(dir,encryption,send);
  store.configure({name:'One',baseUrl:'https://one.test/v1',key:'one-key'});
  store.configure({name:'Two',baseUrl:'https://two.test/v1',protocol:'responses',key:'two-key'});
  const [one,two] = store.list();
  assert.equal(one.protocol,'chat');
  await store.fetchModels(one.id,[]);
  store.addModel(two.id,'sample');
  const services = store.list(), ids = services.map(s => s.models[0].id);
  assert.notEqual(ids[0],ids[1]);
  assert.doesNotMatch(JSON.stringify(services),/one-key|two-key|secret/);
  const reopened = customServices(dir,encryption,send);
  const rows = reopened.resolve(ids);
  for (const row of rows) {
    assert.equal(resolveVariant(groupId(row),rows).connectionId,row.id);
    await reopened.generate(row,{contents:[{role:'user',parts:[{text:'hello'}]}]},undefined,() => {});
  }
  assert.deepEqual(urls,['https://one.test/v1/models','https://one.test/v1/chat/completions','https://two.test/v1/responses']);
  reopened.remove(one.id);
  assert.deepEqual(reopened.list(),[services[1]]);
  assert.throws(() => reopened.resolve(ids),{code:"model_selection"});
});

test('reported and manual context windows survive refresh and legacy models use a small default', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'regravity-window-'));
  t.after(() => fs.rmSync(dir,{recursive:true,force:true}));
  const store = customServices(dir,{},async () => Response.json({data:[{id:'small',context_length:4096}]}));
  store.configure({name:'Local',baseUrl:'http://localhost/v1'});
  const [{id}] = store.list();
  store.addModel(id,'legacy');
  await store.fetchModels(id,[]);
  const models = () => new Map(store.list()[0].models.map(m => [m.model,m]));
  assert.equal(models().get('legacy').contextTokens,8192);
  assert.equal(models().get('small').contextTokens,4096);
  store.addModel(id,'small',3072);
  await store.fetchModels(id,[]);
  assert.equal(models().get('small').contextTokens,3072);
  store.addModel(id,'small',null);
  const [row] = store.resolve([models().get('small').id]);
  const variant = resolveVariant(groupId(row),[row]);
  assert.equal(variant.contextTokens + variant.outputTokens,4096);
  assert.throws(() => store.addModel(id,'small',-1));
});

test('only completed tool calls are emitted by Chat Completions', async () => {
  const {generateChat} = require('../runtime/vendor/chat-completions.cjs');
  for (const [reason,finish] of [['length','MAX_TOKENS'],['content_filter','SAFETY'],['stop','STOP'],['tool_calls','STOP']]) {
    const event = {choices:[{delta:{tool_calls:[{index:0,function:{name:'read_test_value',arguments:reason === 'tool_calls' ? '{}' : '{'}}]},finish_reason:reason}]};
    const chunks = [];
    await generateChat({connection:{baseUrl:'http://localhost/v1',model:'test'},request:{},
      send:async () => new Response('data: '+JSON.stringify(event)+'\n\n'),onChunk:chunk => chunks.push(chunk)});
    const candidate = chunks[0].candidates[0];
    assert.equal(candidate.finishReason,finish);
    assert.equal(candidate.content.parts.length,reason === 'tool_calls' ? 1 : 0);
  }
});

test('both protocols forward image results after all sibling tool results', () => {
  const {messagesFor} = require('../runtime/vendor/provider-wire.cjs');
  const {requestFor} = require('../runtime/vendor/responses.cjs');
  const request = {contents:[{role:'model',parts:['a','b'].map(name => ({functionCall:{name,id:name}}))},
    ...['a','b'].map(name => ({role:'model',parts:[{functionResponse:{id:name,name,response:'ok',
      parts:[{inlineData:{mimeType:'image/png',data:name}}]}}]}))]};
  const chat = messagesFor(request);
  assert.deepEqual(chat.map(m => m.role),['assistant','tool','tool','user']);
  const responses = requestFor({model:'test'},request).input;
  assert.deepEqual(responses.slice(2,4).map(m => m.type),['function_call_output','function_call_output']);
  assert.deepEqual(responses.at(-1).content.map(p => p.image_url),chat.at(-1).content.map(p => p.image_url.url));
  assert.equal(chat.at(-1).content.length,2);
});
