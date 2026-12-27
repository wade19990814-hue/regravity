'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { startBridge } = require('../runtime/bridge.cjs');
const { SlotTable } = require('../runtime/vendor/native-models.cjs');
const { generateResponses } = require('../runtime/vendor/responses.cjs');

test('merge the catalogue, stream a function call and return its result to the same subscription model', async t => {
  const official = 'https://google.example';
  const row = { id: '6738b0f92f01', authType: 'siwc', model: 'fixture-model', reasoningEfforts: ['low','high'] };
  const requests = [];
  const send = async (url, init) => {
    if (url.startsWith(official + '/')) {
      assert.equal(init.headers.authorization, 'Bearer google-fixture');
      return Response.json({ models: { native: { displayName: 'Native' } },
        agentModelSorts: [{ groups: [{ modelIds: ['native'] }] }] });
    }
    assert.equal(url, 'https://api.openai.com/v1/responses');
    assert.equal(init.headers.authorization, 'Bearer subscription-fixture');
    const input = JSON.parse(init.body);
    assert.equal(input.model, row.model);
    assert.deepEqual(input.reasoning, {effort: 'high'});
    assert.equal(input.tools[0].name, 'read_file');
    assert.equal(input.stream, true);
    assert.equal(input.store, false);
    assert.ok(!init.body.includes('google-private-project'));
    requests.push(input);
    const call = { type: 'function_call', name: 'read_file', call_id: 'call_demo', arguments: '{"file":"test.txt"}' };
    const events = requests.length === 1 ? [
      { type: 'response.completed', response: { status: 'completed', output: [call] } }
    ] : [
      { type: 'response.output_text.delta', delta: 'file contained BLUE-28' },
      { type: 'response.completed', response: { status: 'completed', output: [] } }
    ];
    return new Response(events.map(event => 'data: ' + JSON.stringify(event) + '\n\n').join(''));
  };
  const bridge = await startBridge({ official, authorize: async () => true, connections: () => [row], slots: new SlotTable(), send, record() {},
    generate: (connection, request, reasoningEffort, signal, onChunk) =>
      generateResponses({ connection: { ...connection, apiKey: 'subscription-fixture' }, request, reasoningEffort, signal, onChunk, send }) });
  t.after(() => bridge.close());
  assert.equal((await fetch(new URL(bridge.endpoint).origin + '/v1internal:fetchAvailableModels')).status, 404);
  const headers = { authorization: 'Bearer google-fixture', 'content-type': 'application/json' };
  assert.equal((await fetch(bridge.endpoint + '/v1internal:listCloudAICompanionProjects', {headers})).status, 200);
  assert.equal((await fetch(bridge.endpoint + '/v1internal:streamGenerateContent', {headers})).status, 404);
  const catalogue = await (await fetch(bridge.endpoint + '/v1internal:fetchAvailableModels', { method: 'POST', headers, body: '{}' })).json();
  const [native, , external] = catalogue.agentModelSorts[0].groups[0].modelIds;
  assert.equal(native, 'native'); assert.ok(catalogue.models[external]);
  const request = { contents: [{ role: 'user', parts: [{ text: 'Read test.txt' }] }],
    tools: [{ functionDeclarations: [{ name: 'read_file', parameters: { type: 'OBJECT' } }] }] };
  async function generate() {
    const response = await fetch(bridge.endpoint + '/v1internal:streamGenerateContent?alt=sse',
      { method: 'POST', headers, body: JSON.stringify({ model: external, request, project: 'google-private-project' }) });
    assert.equal(response.status, 200);
    return (await response.text()).trim().split(/\r?\n\r?\n/).map(line => JSON.parse(line.slice(6)).response);
  }
  const parts = (await generate())[0].candidates[0].content.parts;
  assert.deepEqual(parts[0].functionCall, { id: 'call_demo', name: 'read_file', args: { file: 'test.txt' } });
  request.contents.push({ role: 'model', parts }, { role: 'user', parts: [
    { functionResponse: { name: 'read_file', response: { value: 'BLUE-28' } } }
  ] });
  assert.match((await generate())[0].candidates[0].content.parts[0].text, /BLUE-28/);
  assert.ok(requests[1].input.some(item => item.type === 'function_call_output' && item.call_id === 'call_demo' && item.output.includes('BLUE-28')));
});


test('large native requests pass through unchanged with a backup model configured', async t => {
  const path = '/v1internal:streamGenerateContent?alt=sse';
  const body = Buffer.alloc(64 * 1024 * 1024 + 1, 'A');
  body.write('{"model": "gemini-4-neon-medium", "request":{"contents":[{"parts":[{"inlineData":{"data":"');
  const end = '"}}]}]}}';
  body.write(end, body.length - end.length);
  const bridge = await startBridge({
    official: 'https://google.example', authorize: async () => true, connections: () => [], record() {},
    getRouting: () => ({ fallbackEnabled: true, fallbackChain: ['native:another-model'] }),
    send: async (url, init) => {
      assert.equal(url, 'https://google.example' + path);
      assert.ok(body.equals(init.body));
      return new Response('data: ok\n\n', { headers: { 'content-type': 'text/event-stream' } });
    },
  });
  t.after(() => bridge.close());
  const response = await fetch(bridge.endpoint + path, { method: 'POST', body });
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'data: ok\n\n');
});

test('host can decode the entire tool signature as protobuf bytes and replay it', () => {
  const { protect, restore, nativeContents } = require('../runtime/tool-state.cjs');
  const encryption = { encryptString: s => Buffer.from(s), decryptString: b => b.toString() };
  const parts = [{ functionCall: { name: 'read_file' }, thoughtSignature: 'provider replay data' }];
  protect(parts, 'fixture-owner', encryption);
  const encoded = parts[0].thoughtSignature;
  assert.equal(Buffer.from(encoded, 'base64').toString('base64'), encoded);
  const native = nativeContents([{ parts: [parts[0], { functionCall: { name: 'native' }, thoughtSignature: 'native-signature' }] }]);
  assert.equal(parts[0].thoughtSignature, encoded);
  assert.equal(Buffer.from(native[0].parts[0].thoughtSignature, 'base64').toString(), 'skip_thought_signature_validator');
  assert.equal(native[0].parts[1].thoughtSignature, 'native-signature');
  assert.ok(restore([{ parts }], 'fixture-owner', encryption));
  assert.equal(parts[0].thoughtSignature, 'provider replay data');
});

test('a pending tool result keeps its issuing account until a new user turn', () => {
  const {protect, toolAccount} = require('../runtime/tool-state.cjs');
  const encryption = {encryptString:s => Buffer.from(s), decryptString:b => b.toString()};
  const parts = [{functionCall:{name:'read_file'}, thoughtSignature:'fixture'}];
  protect(parts, JSON.stringify(['first','model']), encryption);
  const history = [{role:'model', parts}, {role:'user', parts:[{functionResponse:{name:'read_file'}}]}];
  assert.equal(toolAccount(history, encryption), 'first');
  history.push({role:'user', parts:[{text:'Continue'}]});
  assert.equal(toolAccount(history, encryption), undefined);
});

test('Windows bridge accepts the designated child connection', {skip:process.platform !== 'win32'}, async t => {
  const {spawn} = require('node:child_process');
  const {once} = require('node:events');
  let child;
  const bridge = await startBridge({official:'https://google.example', languageProcess:() => child, connections:() => [],
    send:async () => Response.json({}), record() {}});
  t.after(() => bridge.close());
  const url = bridge.endpoint + '/v1internal:fetchAvailableModels';
  child = spawn(process.execPath, ['-e', 'fetch(process.argv[1],{method:"POST"}).then(r=>process.exit(r.status===200?0:1))', url], {windowsHide:true});
  const [code] = await once(child,'exit');
  assert.equal(code, 0);
  assert.equal((await fetch(url,{method:'POST'})).status, 404);
});

test('catalogue confirmation reflects registration and slot exhaustion can recover on retry', async t => {
  const rows = Array.from({length:452},(_,i) => ({id:i.toString(16).padStart(12,'0'),model:'m'+i,authType:'custom',reasoningEfforts:[]}));
  const original = {models:{},agentModelSorts:[{groups:[{modelIds:[]}]}]};
  let result;
  const bridge = await startBridge({official:'https://example.test',authorize:async () => true,
    connections:() => rows,slots:new SlotTable(),send:async () => Response.json(original),record() {},
    onCatalogue:(registered,error) => { result = {registered,error}; }});
  t.after(() => bridge.close());
  const catalog = async () => (await fetch(bridge.endpoint+'/v1internal:fetchAvailableModels',{method:'POST'})).json();
  assert.equal(result,undefined);
  assert.deepEqual(await catalog(),original);
  assert.deepEqual(result.registered,[]);
  assert.equal(result.error.code,'slots_full');
  rows.splice(0,451);
  const retried = await catalog();
  assert.equal(retried.agentModelSorts[0].groups[0].modelIds.length,1);
  assert.deepEqual(result,{registered:rows,error:''});
});
