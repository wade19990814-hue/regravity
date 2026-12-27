'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {customServices} = require('../runtime/custom-services.cjs');
const {groupId, injectCatalogue, resolveVariant, SlotTable} = require('../runtime/vendor/native-models.cjs');

test('same model ID on two services retains separate routes, selections and credentials after restart', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'regravity-custom-'));
  t.after(() => fs.rmSync(dir,{recursive:true,force:true}));
  const encryption = {encryptString:s => Buffer.from(s),decryptString:b => b.toString()};
  const urls = [], submittedEfforts = [];
  const send = async (url,options) => {
    urls.push(url);
    assert.equal(options.redirect,'error');
    assert.equal(options.headers['user-agent'],'Regravity');
    assert.equal(options.headers.authorization,url.startsWith('https://one.test/') ? 'Bearer one-key' : 'Bearer two-key');
    if (url.endsWith('/models')) return Response.json({data:[{id:'sample', default_reasoning_level:'max', capabilities:{reasoning:{effort:['low','max']}}}]});
    const payload = JSON.parse(options.body);
    assert.equal(payload.model,'sample');
    submittedEfforts.push(url.endsWith('/responses') ? payload.reasoning?.effort : payload.reasoning_effort);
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
  store.addModel(one.id,'sample',undefined,{alias:'Friendly name',showProvider:true});
  store.addModel(two.id,'sample');
  const services = store.list(), ids = services.map(s => s.models[0].id);
  assert.notEqual(ids[0],ids[1]);
  assert.doesNotMatch(JSON.stringify(services),/one-key|two-key|secret/);
  const reopened = customServices(dir,encryption,send);
  const rows = reopened.resolve(ids);
  assert.equal(rows[0].displayName,'Friendly name · One');
  const slots = new SlotTable();
  const legacy = injectCatalogue({}, rows.map(row => ({...row, reasoningEfforts:[]})), slots).catalogue;
  const catalogue = injectCatalogue({}, rows, slots).catalogue;
  const [first, second] = rows.map(groupId);
  assert.deepEqual(catalogue.groupedModels[first].supportedThinkingLevels.map(level => level.thinkingSuffix), ['low','max']);
  assert.deepEqual(catalogue.groupedModels[second].supportedThinkingLevels.map(level => level.thinkingSuffix), ['low','medium','high']);
  for (const [id,level] of [[first,'max'],[second,'medium']]) {
    assert.equal(catalogue.groupedModels[id].defaultThinkingSuffix,level);
    assert.equal(catalogue.models[id+'-'+level].model,legacy.models[id].model);
    assert.equal(resolveVariant(id+'-default',rows).effort,level);
  }
  const chatURL = 'https://one.test/v1/chat/completions', responsesURL = 'https://two.test/v1/responses';
  for (const model of [first,first+'-low',second,second+'-high']) {
    const variant = resolveVariant(model, rows);
    const row = rows.find(candidate => candidate.id === variant.connectionId);
    await reopened.generate(row,{contents:[{role:'user',parts:[{text:'hello'}]}]},undefined,() => {},variant.effort);
  }
  assert.deepEqual(urls,['https://one.test/v1/models',chatURL,chatURL,responsesURL,responsesURL]);
  assert.deepEqual(submittedEfforts,['max','low','medium','high']);
  reopened.remove(one.id);
  assert.deepEqual(reopened.list(),[services[1]]);
  assert.throws(() => reopened.resolve(ids),{code:"model_selection"});
});

test('reported and manual context windows survive refresh and legacy models use a small default', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'regravity-window-'));
  t.after(() => fs.rmSync(dir,{recursive:true,force:true}));
  let record = {id:'small',context_length:4096,supported_reasoning_levels:[]};
  const store = customServices(dir,{},async () => Response.json({data:[record]}));
  store.configure({name:'Local',baseUrl:'http://localhost/v1'});
  const [{id}] = store.list();
  store.addModel(id,'legacy');
  await store.fetchModels(id,[]);
  const models = () => new Map(store.list()[0].models.map(m => [m.model,m]));
  assert.equal(models().get('legacy').contextTokens,8192);
  assert.equal(models().get('small').contextTokens,4096);
  assert.deepEqual(models().get('small').reasoningEfforts,[]);
  store.addModel(id,'small',3072);
  record = {id:'small'};
  await store.fetchModels(id,[]);
  assert.equal(models().get('small').contextTokens,3072);
  assert.deepEqual(models().get('small').reasoningEfforts,[]);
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

test('report usage with the terminal chunk and count reasoning once across all external routes', async () => {
  const {generateChat} = require('../runtime/vendor/chat-completions.cjs');
  const {generateResponses} = require('../runtime/vendor/responses.cjs');
  const usage = {input_tokens:80,output_tokens:20,total_tokens:100,input_tokens_details:{cached_tokens:24},
    output_tokens_details:{reasoning_tokens:8}};
  for (const route of ['chat','responses','siwc']) {
    const chunks = [];
    const send = async (_, {body}) => {
      const events = route === 'chat' ? [
        {model:'vendor/reported',choices:[{delta:{content:'OK'},finish_reason:'stop'}]},
        {choices:[],usage:{prompt_tokens:80,completion_tokens:20,total_tokens:100,
          prompt_tokens_details:{cached_tokens:24},completion_tokens_details:{reasoning_tokens:8}}}
      ] : [{type:'response.completed',response:{model:'vendor/reported',output:[],status:'completed',usage}}];
      if (route === 'chat') assert.equal(JSON.parse(body).stream_options.include_usage,true);
      return new Response(events.map(e => 'data: '+JSON.stringify(e)+'\n\n').join('')+'data: [DONE]\n\n');
    };
    await (route === 'chat' ? generateChat : generateResponses)({connection:{model:'fixture',authType:route,baseUrl:'http://localhost/v1'},
      request:{},send,onChunk:chunk => chunks.push(chunk)});
    assert.equal(chunks.at(-1).candidates[0].finishReason,'STOP');
    assert.equal(chunks.at(-1).modelVersion,'vendor/reported');
    assert.deepEqual(chunks.at(-1).usageMetadata,{promptTokenCount:80,candidatesTokenCount:12,
      totalTokenCount:100,cachedContentTokenCount:24,thoughtsTokenCount:8});
  }
});

test('only an explicit stream_options rejection replays a chat request', async () => {
  const {generateChat} = require('../runtime/vendor/chat-completions.cjs');
  const unsupported = param => ({error:{param,code:'unsupported_parameter'}});
  const forbidden = (...path) => ({type:'extra_forbidden',loc:['body',...path]});
  for (const [status,errorBody,retry] of [
    [400,unsupported('stream_options'),true], [422,unsupported('stream_options.include_usage'),true],
    [400,unsupported('model'),false], [429,unsupported('stream_options'),false],
    [422,{detail:[forbidden('stream_options')]},true],
    [422,{detail:[forbidden('stream_options','include_usage')]},true],
    [422,{detail:[forbidden('stream_options'),forbidden('model')]},false],
    [422,{detail:[forbidden('messages',0,'stream_options')]},false],
    [422,{detail:[{type:'missing',loc:['body','stream_options']}]},false],
  ]) {
    let requests = 0;
    const send = async (_, {body}) => {
      if (++requests === 1) return Response.json(errorBody,{status});
      assert.equal(JSON.parse(body).stream_options,undefined);
      return new Response('data: {"choices":[{"delta":{},"finish_reason":"stop"}]}\n\n');
    };
    const generated = generateChat({connection:{model:'fixture',baseUrl:'http://localhost/v1'},request:{},send,
      onChunk:chunk => assert.equal(chunk.usageMetadata,undefined)});
    if (retry) await generated;
    else await assert.rejects(generated,/HTTP/);
    assert.equal(requests,retry ? 2 : 1);
  }
});
