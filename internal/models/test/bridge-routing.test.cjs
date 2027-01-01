'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const { createRequire } = require('node:module');

const { startBridge } = require('../runtime/bridge.cjs');
const { SlotTable, groupId } = require('../runtime/vendor/native-models.cjs');
const { customServices } = require('../runtime/custom-services.cjs');
const { subscriptionModel } = require('../runtime/model-selection.cjs');
const { protect } = require('../runtime/tool-state.cjs');

const OFFICIAL = 'https://daily-cloudcode-pa.googleapis.com';

function parseSseEvents(text) {
  return text
    .trim()
    .split(/\r?\n\r?\n/)
    .filter(Boolean)
    .map(block => {
      const dataLines = block
        .split(/\r?\n/)
        .filter(line => line.startsWith('data:'))
        .map(line => line.slice(5).replace(/^ /, ''));
      return JSON.parse(dataLines.join('\n')).response;
    });
}

function anthropicSseResponse(text) {
  const events = [
    ['message_start', { type: 'message_start', message: { usage: { input_tokens: 12, output_tokens: 0 } } }],
    ['content_block_start', { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }],
    ['content_block_delta', { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } }],
    ['content_block_stop', { type: 'content_block_stop', index: 0 }],
    ['message_delta', { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 7 } }],
    ['message_stop', { type: 'message_stop' }],
  ];
  const body = events.map(([event, data]) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`).join('');
  return new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } });
}

function setupDesktop(t, { fetch, startBridge: customStartBridge, prepareServer, languageServer } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rg-bridge-routing-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const resourcesPath = path.join(root, 'resources');
  fs.mkdirSync(resourcesPath);
  const key = createHash('sha256').update(fs.realpathSync.native(root).toLowerCase()).digest('hex').slice(0, 24);
  const directory = path.join(root, 'Regravity', 'models', key);
  fs.mkdirSync(directory, { recursive: true });
  const ready = Promise.withResolvers();
  const electron = {
    net: { fetch },
    safeStorage: {
      isEncryptionAvailable: () => true,
      encryptString: str => Buffer.from(str, 'utf8'),
      decryptString: bytes => bytes.toString('utf8'),
    },
    app: { whenReady: () => ready.promise, hasSingleInstanceLock: () => true, on() {}, relaunch() {}, quit() {} },
    ipcMain: { handle() {} },
    BrowserWindow: { getAllWindows: () => [] },
    clipboard: { writeText() {} },
    shell: { openExternal: async () => {} },
    dialog: { showMessageBoxSync: () => 0 },
  };
  let manage;
  const entry = require.resolve('../runtime/desktop.cjs');
  const fromEntry = createRequire(entry);
  const deps = id => {
    if (id === 'electron') return electron;
    if (id === './bridge.cjs' && customStartBridge) return { startBridge: customStartBridge };
    if (id === './server.cjs' && prepareServer) return { prepareServer };
    if (id === './languageServer') return languageServer || { getLsPort: () => 0 };
    if (id === './control.cjs') return { startControl: async (_, cb) => { manage = cb; } };
    return fromEntry(id);
  };
  const mod = { exports: {} };
  new Function('module', 'require', 'process', fs.readFileSync(entry, 'utf8'))(mod, deps, {
    env: { LOCALAPPDATA: root },
    resourcesPath,
  });
  return {
    directory,
    host: mod.exports,
    start: ready.resolve,
    action: (...args) => manage(...args),
  };
}

test('native Gemini HTTP 429 fails over seamlessly to an external Anthropic custom model through startBridge', async t => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rg-fallback-anth-'));
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

  const encryption = {
    encryptString: s => Buffer.from(s, 'utf8'),
    decryptString: b => b.toString('utf8'),
  };
  const anthropicCalls = [];
  const nativeCalls = [];
  const recorded = [];

  const send = async (url, init) => {
    if (url.startsWith(OFFICIAL + '/')) {
      nativeCalls.push(JSON.parse(init.body));
      return new Response(JSON.stringify({ error: { code: 429, message: 'Quota exceeded', status: 'RESOURCE_EXHAUSTED' } }), {
        status: 429,
        headers: { 'content-type': 'application/json', 'retry-after': '12' },
      });
    }
    if (url === 'https://api.anthropic.example/v1/messages') {
      anthropicCalls.push({ headers: init.headers, body: JSON.parse(init.body) });
      return anthropicSseResponse('Recovered via Claude Sonnet!');
    }
    throw new Error('Unexpected URL: ' + url);
  };

  const services = customServices(tmpDir, encryption, send);
  services.configure({ name: 'Anthropic', baseUrl: 'https://api.anthropic.example/v1', protocol: 'anthropic', key: 'sk-ant-test' });
  const [{ id: serviceId }] = services.list();
  services.addModel(serviceId, 'claude-sonnet-4-5', 200000);
  const customRow = services.resolve([services.list()[0].models[0].id])[0];

  const routing = {
    fallbackEnabled: true,
    fallbackChain: [`custom:${customRow.id}`],
  };

  const bridge = await startBridge({
    official: OFFICIAL,
    authorize: async () => true,
    connections: () => [customRow],
    slots: new SlotTable(),
    send,
    getRouting: () => routing,
    record: (event, count, model, extra) => recorded.push({ event, count, model, extra }),
    generate: (row, request, effort, signal, onChunk) => services.generate(row, request, signal, onChunk, effort),
  });
  t.after(() => bridge.close());

  const res = await fetch(bridge.endpoint + '/v1internal:streamGenerateContent?alt=sse', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer google-tok' },
    body: JSON.stringify({
      model: 'gemini-2.5-pro',
      request: {
        contents: [{ role: 'user', parts: [{ text: 'Explain failover.' }] }],
      },
    }),
  });

  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') || '', /text\/event-stream/);
  const chunks = parseSseEvents(await res.text());
  assert.ok(chunks.length >= 2);
  const noticePart = chunks[0].candidates[0].content.parts[0];
  assert.equal(noticePart.thought, true);
  assert.match(noticePart.text, /^\[Regravity Fallback\] HTTP 429 → claude-sonnet-4-5\n\n$/);
  const combinedText = chunks
    .flatMap(c => c.candidates?.[0]?.content?.parts || [])
    .filter(p => !p.thought && typeof p.text === 'string')
    .map(p => p.text)
    .join('');
  assert.equal(combinedText, 'Recovered via Claude Sonnet!');
  assert.equal(nativeCalls.length, 1);
  assert.equal(anthropicCalls.length, 1);
  assert.equal(anthropicCalls[0].headers['x-api-key'], 'sk-ant-test');
  assert.equal(anthropicCalls[0].headers['anthropic-version'], '2023-06-01');
  const fbRec = recorded.find(r => r.event === 'fallback');
  assert.ok(fbRec);
  assert.equal(fbRec.model, 'claude-sonnet-4-5');
  assert.deepEqual(fbRec.extra, { from: 'Native: gemini-2.5-pro', reason: 'HTTP 429' });
  assert.ok(recorded.some(e => e.event === 'fallback' && e.model === 'claude-sonnet-4-5'));
});

test('native Gemini HTTP 429 with responseMimeType application/json skips external fallback and returns original 429', async t => {
  const customRow = { id: 'aabbccddeeff', authType: 'custom', model: 'backup-model', displayName: 'Backup Model' };
  let externalCalled = false;
  const recorded = [];
  const originalErrorBody = JSON.stringify({ error: { code: 429, message: 'Rate limit hit', status: 'RESOURCE_EXHAUSTED' } });

  const bridge = await startBridge({
    official: OFFICIAL,
    authorize: async () => true,
    connections: () => [customRow],
    slots: new SlotTable(),
    getRouting: () => ({ fallbackEnabled: true, fallbackChain: [`custom:${customRow.id}`] }),
    record: (event, count, model, extra) => recorded.push({ event, count, model, extra }),
    send: async () => new Response(originalErrorBody, {
      status: 429,
      headers: { 'content-type': 'application/json', 'retry-after': '42' },
    }),
    generate: async () => {
      externalCalled = true;
    },
  });
  t.after(() => bridge.close());

  const res = await fetch(bridge.endpoint + '/v1internal:streamGenerateContent?alt=sse', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model: 'gemini-2.5-pro',
      request: {
        generationConfig: { responseMimeType: 'application/json' },
        contents: [{ role: 'user', parts: [{ text: 'Return JSON.' }] }],
      },
    }),
  });

  assert.equal(res.status, 429);
  assert.equal(res.headers.get('retry-after'), '42');
  assert.equal(await res.text(), originalErrorBody);
  assert.equal(externalCalled, false);
  assert.equal(recorded.some(e => e.event === 'fallback'), false);
});

test('native transport errors return safe gateway statuses and preserve real HTTP errors', async t => {
  const failures = [];
  const replies = [
    new Error('net::ERR_SSL_PROTOCOL_ERROR secret-url'),
    new TypeError('fetch failed', { cause: { code: 'UND_ERR_HEADERS_TIMEOUT' } }),
    new Response('invalid request', { status: 400 }),
  ];
  const bridge = await startBridge({
    official: OFFICIAL, authorize: async () => true, connections: () => [],
    record(event, count, _model, extra) {
      if (event === 'request-failed') failures.push({ count, ...extra });
    },
    async send() {
      const reply = replies.shift();
      if (reply instanceof Error) throw reply;
      return reply;
    },
  });
  t.after(() => bridge.close());
  const request = () => fetch(bridge.endpoint + '/v1internal:generateContent', {
    method: 'POST', body: JSON.stringify({ model: 'primary', request: {} }),
  });
  for (const [status, name, code] of [
    [502, 'UNAVAILABLE', 'ERR_SSL_PROTOCOL_ERROR'],
    [504, 'DEADLINE_EXCEEDED', 'UND_ERR_HEADERS_TIMEOUT'],
  ]) {
    const response = await request();
    assert.equal(response.status, status);
    assert.deepEqual(await response.json(), { error: { code: status, status: name, message: code } });
    const failure = failures.shift();
    assert.equal(failure.code, code);
    assert.equal(failure.phase, 'headers');
    assert.equal(failure.count, status);
    assert.doesNotMatch(JSON.stringify(failure), /secret-url/);
  }
  const response = await request();
  assert.equal(response.status, 400);
  assert.equal(await response.text(), 'invalid request');
  assert.deepEqual(failures, []);
});

test('native stream fails over only before output and distinguishes upstream reset from client cancellation', { timeout: 20000 }, async t => {
  const calls = [];
  const failures = [];
  const cancelled = Promise.withResolvers();
  const partial = Buffer.from('data: {"response":{"modelVersion":"primary"}}\n\n');
  let source;
  let beforeOutput = true;
  const bridge = await startBridge({
    official: OFFICIAL, authorize: async () => true, connections: () => [],
    getRouting: () => ({ fallbackEnabled: true, fallbackChain: ['native:backup'] }),
    record(event, count, _model, extra) {
      if (event !== 'request-failed') return;
      failures.push(extra);
      if (extra?.direction === 'downstream') cancelled.resolve();
    },
    async send(_url, init) {
      const { model } = JSON.parse(init.body);
      calls.push(model);
      const headers = { 'content-type': 'text/event-stream' };
      if (model === 'backup') return new Response('data: recovered\n\n', { headers });
      return new Response(new ReadableStream({
        start(controller) {
          source = controller;
          if (beforeOutput) controller.error(new Error('net::ERR_CONNECTION_RESET'));
          else controller.enqueue(partial);
        },
      }), { headers });
    },
  });
  t.after(() => bridge.close());
  const request = () => fetch(bridge.endpoint + '/v1internal:streamGenerateContent?alt=sse', {
    method: 'POST', body: JSON.stringify({ model: 'primary', request: {} }),
  });
  assert.match(await (await request()).text(), /data: recovered/);
  assert.deepEqual(calls.splice(0), ['primary', 'backup']);
  assert.equal(failures.shift().forwardedBytes, 0);

  beforeOutput = false;
  const reader = (await request()).body.getReader();
  assert.deepEqual(Buffer.from((await reader.read()).value), partial);
  source.error(new Error('net::ERR_CONNECTION_RESET private-message'));
  await assert.rejects(reader.read());
  const failure = failures.shift();
  assert.equal(failure.direction, 'upstream');
  assert.equal(failure.code, 'ERR_CONNECTION_RESET');
  assert.equal(failure.forwardedBytes, partial.length);
  assert.ok(failure.durationMs >= 0);
  assert.doesNotMatch(JSON.stringify(failure), /private-message|modelVersion/);

  const response = await request();
  await response.body.cancel();
  await cancelled.promise;
  assert.equal(failures.shift().forwardedBytes, partial.length);
  assert.deepEqual(calls, ['primary', 'primary']);
});

test('external model 503 fails over to second custom model, while mid-stream error after chunk never fails over', async t => {
  const primaryRow = { id: '111111111111', authType: 'custom', model: 'primary-custom', displayName: 'Primary Custom', reasoningEfforts: [] };
  const backupRow = { id: '222222222222', authType: 'custom', model: 'backup-custom', displayName: 'Backup Custom', reasoningEfforts: [] };
  const calls = [];
  const recorded = [];
  let mode = 'pre-stream-503';

  const bridge = await startBridge({
    official: OFFICIAL,
    authorize: async () => true,
    connections: () => [primaryRow, backupRow],
    slots: new SlotTable(),
    getRouting: () => ({ fallbackEnabled: true, fallbackChain: [`custom:${backupRow.id}`] }),
    record: (event, count, model, extra) => recorded.push({ event, count, model, extra }),
    send: async () => { throw new Error('Should not hit official'); },
    generate: async (row, _request, _effort, _signal, onChunk) => {
      calls.push(row.id);
      if (row.id === primaryRow.id) {
        if (mode === 'pre-stream-503') {
          throw Object.assign(new Error('Model provider returned HTTP 503: overloaded'), { status: 503 });
        }
        await onChunk({ candidates: [{ index: 0, content: { role: 'model', parts: [{ text: 'partial ' }] } }] });
        throw Object.assign(new Error('Model provider returned HTTP 503: mid-stream drop'), { status: 503 });
      }
      await onChunk({
        candidates: [{ index: 0, content: { role: 'model', parts: [{ text: 'Served by backup!' }] }, finishReason: 'STOP' }],
      });
    },
  });
  t.after(() => bridge.close());

  const primaryModelId = groupId(primaryRow);

  // Case 1: Pre-stream 503 -> clean failover to backupRow.
  const res1 = await fetch(bridge.endpoint + '/v1internal:streamGenerateContent?alt=sse', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model: primaryModelId,
      request: { contents: [{ role: 'user', parts: [{ text: 'Hello' }] }] },
    }),
  });
  assert.equal(res1.status, 200);
  const chunks1 = parseSseEvents(await res1.text());
  assert.equal(chunks1.length, 2);
  assert.equal(chunks1[0].candidates[0].content.parts[0].thought, true);
  assert.match(chunks1[0].candidates[0].content.parts[0].text, /^\[Regravity Fallback\] HTTP 503 → Backup Custom\n\n$/);
  assert.equal(chunks1[1].candidates[0].content.parts[0].text, 'Served by backup!');
  assert.deepEqual(calls, [primaryRow.id, backupRow.id]);
  assert.ok(recorded.some(e => e.event === 'fallback' && e.model === 'Backup Custom'));

  // Case 2: Mid-stream 503 after first chunk -> NEVER fail over or splice backup output.
  calls.length = 0;
  recorded.length = 0;
  mode = 'mid-stream-503';
  let sawStreamError = false;
  let partialText = '';
  try {
    const res2 = await fetch(bridge.endpoint + '/v1internal:streamGenerateContent?alt=sse', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model: primaryModelId,
        request: { contents: [{ role: 'user', parts: [{ text: 'Stream me' }] }] },
      }),
    });
    partialText = await res2.text();
  } catch {
    sawStreamError = true;
  }
  assert.deepEqual(calls, [primaryRow.id]);
  assert.equal(recorded.some(e => e.event === 'fallback'), false);
  assert.ok(sawStreamError || !partialText.includes('Served by backup!'));
});

test('smart routing routes read-only research subagents to native or external target while leaving write agents untouched', async t => {
  const customResearch = { id: '333333333333', authType: 'custom', model: 'qwen3-8b', displayName: 'Local Qwen3', reasoningEfforts: [] };
  let routing = {
    smartRoutingEnabled: true,
    researchRoute: 'native:gemini-3-flash',
    auxiliaryRoute: '',
    researchEffort: '',
    auxiliaryEffort: '',
  };
  const nativeEnvelopes = [];
  const externalCalls = [];
  const recorded = [];

  const bridge = await startBridge({
    official: OFFICIAL,
    authorize: async () => true,
    connections: () => [customResearch],
    slots: new SlotTable(),
    getRouting: () => routing,
    record: (event, count, model, extra) => recorded.push({ event, count, model, extra }),
    send: async (_url, init) => {
      const parsed = JSON.parse(init.body);
      nativeEnvelopes.push(parsed);
      const chunk = { candidates: [{ index: 0, content: { role: 'model', parts: [{ text: `native:${parsed.model}` }] }, finishReason: 'STOP' }] };
      return new Response('data: ' + JSON.stringify({ response: chunk }) + '\r\n\r\n', {
        status: 200,
        headers: { 'content-type': 'text/event-stream' },
      });
    },
    generate: async (row, request, _effort, _signal, onChunk) => {
      externalCalls.push({ rowId: row.id, request });
      await onChunk({
        candidates: [{ index: 0, content: { role: 'model', parts: [{ text: `external:${row.model}` }] }, finishReason: 'STOP' }],
      });
    },
  });
  t.after(() => bridge.close());

  const researchEnvelope = {
    model: 'gemini-2.5-pro',
    request: {
      contents: [{ role: 'user', parts: [{ text: 'Find all references to startBridge.' }] }],
      tools: [{
        functionDeclarations: [
          { name: 'read_file', parameters: { type: 'OBJECT' } },
          { name: 'grep_search', parameters: { type: 'OBJECT' } },
        ],
      }],
    },
  };

  // 1. Read-only research subagent routed to native:gemini-3-flash (envelope.model rewritten).
  const resNative = await fetch(bridge.endpoint + '/v1internal:streamGenerateContent?alt=sse', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(researchEnvelope),
  });
  assert.equal(resNative.status, 200);
  const chunksNative = parseSseEvents(await resNative.text());
  assert.equal(chunksNative[0].candidates[0].content.parts[0].text, 'native:gemini-3-flash');
  assert.equal(nativeEnvelopes.at(-1).model, 'gemini-3-flash');
  assert.ok(recorded.some(e => e.event === 'smart-route' && e.model === 'Native: gemini-3-flash'));

  // 2. Switch researchRoute dynamically to external custom model (no bridge restart needed).
  recorded.length = 0;
  routing = {
    smartRoutingEnabled: true,
    researchRoute: `custom:${customResearch.id}`,
    auxiliaryRoute: '',
  };
  const nativeCountBefore = nativeEnvelopes.length;
  const resExternal = await fetch(bridge.endpoint + '/v1internal:streamGenerateContent?alt=sse', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(researchEnvelope),
  });
  assert.equal(resExternal.status, 200);
  const chunksExternal = parseSseEvents(await resExternal.text());
  assert.equal(chunksExternal[0].candidates[0].content.parts[0].text, 'external:qwen3-8b');
  assert.equal(nativeEnvelopes.length, nativeCountBefore);
  assert.equal(externalCalls.length, 1);
  assert.equal(externalCalls[0].rowId, customResearch.id);
  assert.ok(recorded.some(e => e.event === 'smart-route' && e.model === 'Local Qwen3'));

  // 3. Normal main request with edit_file stays on primary model untouched.
  recorded.length = 0;
  const mainEnvelope = {
    model: 'gemini-2.5-pro',
    request: {
      contents: [{ role: 'user', parts: [{ text: 'Edit bridge.cjs.' }] }],
      tools: [{
        functionDeclarations: [
          { name: 'read_file', parameters: { type: 'OBJECT' } },
          { name: 'edit_file', parameters: { type: 'OBJECT' } },
        ],
      }],
    },
  };
  const resMain = await fetch(bridge.endpoint + '/v1internal:streamGenerateContent?alt=sse', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(mainEnvelope),
  });
  assert.equal(resMain.status, 200);
  const chunksMain = parseSseEvents(await resMain.text());
  assert.equal(chunksMain[0].candidates[0].content.parts[0].text, 'native:gemini-2.5-pro');
  assert.equal(nativeEnvelopes.at(-1).model, 'gemini-2.5-pro');
  assert.equal(externalCalls.length, 1);
  assert.equal(recorded.some(e => e.event === 'smart-route'), false);
});

test('desktop.cjs manages service-detect-local, routing-save persistence across reload, and native-only bridge startup', async t => {
  const probedUrls = [];
  let bridgeOptions;
  const mockStartBridge = async opts => {
    bridgeOptions = opts;
    return { endpoint: 'http://127.0.0.1:43210/regravity', close() {} };
  };

  const fetchMock = async url => {
    probedUrls.push(url);
    if (url === 'http://127.0.0.1:11434/v1/models') {
      return Response.json({ data: [{ id: 'qwen3:8b' }, { id: 'deepseek-r1:14b' }] });
    }
    throw new Error('ECONNREFUSED');
  };

  const env = setupDesktop(t, { fetch: fetchMock, startBridge: mockStartBridge });
  env.start();

  // With no external models and routing inactive, endpoint stays official.
  assert.equal(await env.host.endpoint(OFFICIAL, false), OFFICIAL);
  assert.equal(bridgeOptions, undefined);

  // service-detect-local probes loopback services and returns view + detectedLocalServices.
  const detected = await env.action('service-detect-local', '');
  assert.equal(detected.detectedLocalServices.length, 1);
  assert.deepEqual(detected.detectedLocalServices[0], {
    id: 'ollama',
    name: 'Ollama',
    baseUrl: 'http://127.0.0.1:11434/v1',
    protocol: 'chat',
    models: ['qwen3:8b', 'deepseek-r1:14b'],
  });
  assert.ok(probedUrls.includes('http://127.0.0.1:11434/v1/models'));
  assert.deepEqual(detected.routing, {
    fallbackEnabled: false,
    rotateChatGPTAccounts: false,
    fallbackChain: [],
    fallbackRules: [],
    smartRoutingEnabled: false,
    researchRoute: '',
    auxiliaryRoute: '',
    researchEffort: '',
    auxiliaryEffort: '',
  });

  // routing-save normalizes, persists to model.json, and exposes live routing in view().
  const savedView = await env.action('routing-save', JSON.stringify({
    fallbackEnabled: true,
    rotateChatGPTAccounts: true,
    fallbackChain: ['native:gemini-2.5-flash', 'invalid-key', 'native:gemini-2.5-flash'],
    smartRoutingEnabled: true,
    researchRoute: 'native:gemini-3-flash',
    auxiliaryRoute: 'bad:key',
  }));
  const expectedRouting = {
    fallbackEnabled: true,
    rotateChatGPTAccounts: true,
    fallbackChain: ['native:gemini-2.5-flash'],
    fallbackRules: [],
    smartRoutingEnabled: true,
    researchRoute: 'native:gemini-3-flash',
    auxiliaryRoute: '',
    researchEffort: '',
    auxiliaryEffort: '',
  };
  assert.deepEqual(savedView.routing, expectedRouting);
  const persisted = JSON.parse(fs.readFileSync(path.join(env.directory, 'model.json'), 'utf8'));
  assert.deepEqual(persisted.routing, expectedRouting);

  // Reloading in a fresh desktop instance restores routing and starts bridge even with zero external connections.
  let reloadedBridgeOpts;
  const reloaded = setupDesktop(t, {
    fetch: fetchMock,
    startBridge: async opts => {
      reloadedBridgeOpts = opts;
      return { endpoint: 'http://127.0.0.1:43211/regravity', close() {} };
    },
  });
  fs.copyFileSync(path.join(env.directory, 'model.json'), path.join(reloaded.directory, 'model.json'));
  reloaded.start();

  // WSL still stays official even when routing is active.
  assert.equal(await reloaded.host.endpoint(OFFICIAL, true), OFFICIAL);
  assert.equal(reloadedBridgeOpts, undefined);

  // Desktop mode starts local bridge because isRoutingActive(routing) is true.
  assert.equal(await reloaded.host.endpoint(OFFICIAL, false), 'http://127.0.0.1:43211/regravity');
  assert.ok(reloadedBridgeOpts);
  assert.deepEqual(reloadedBridgeOpts.getRouting(), expectedRouting);
  assert.deepEqual((await reloaded.action('status', 'delivery')).routing, expectedRouting);

  // Live routing-save updates getRouting() immediately with no restart.
  await reloaded.action('routing-save', JSON.stringify({
    fallbackEnabled: false,
    smartRoutingEnabled: true,
    researchRoute: 'native:gemini-2.5-flash',
  }));
  assert.deepEqual(reloadedBridgeOpts.getRouting(), {
    fallbackEnabled: false,
    rotateChatGPTAccounts: false,
    fallbackChain: [],
    fallbackRules: [],
    smartRoutingEnabled: true,
    researchRoute: 'native:gemini-2.5-flash',
    auxiliaryRoute: '',
    researchEffort: '',
    auxiliaryEffort: '',
  });
});

test('desktop.cjs + startBridge rotates across connected ChatGPT accounts on 429 and strips foreign tool signatures on fallback', async t => {
  const acct1Id = randomUUID();
  const acct2Id = randomUUID();
  const seenTokens = [];
  const seenInputs = [];
  let bridgeInstance;

  const fetchMock = async (url, init) => {
    if (url === 'https://api.openai.com/v1/models') {
      return Response.json({ models: [{ visibility: 'list', slug: 'gpt-5.4', display_name: 'GPT-5.4' }] });
    }
    assert.equal(url, 'https://api.openai.com/v1/responses');
    const auth = init.headers.authorization;
    seenTokens.push(auth);
    seenInputs.push(JSON.parse(init.body));
    if (auth === 'Bearer token-acct-1') {
      return new Response(JSON.stringify({
        error: { code: 'subscription_sharing_usage_limit_exceeded', message: 'Quota exceeded' },
      }), { status: 429, headers: { 'content-type': 'application/json' } });
    }
    const events = [
      { type: 'response.output_text.delta', delta: 'Rotated to account 2!' },
      { type: 'response.completed', response: { status: 'completed', output: [] } },
    ];
    return new Response(events.map(e => 'data: ' + JSON.stringify(e) + '\n\n').join(''), {
      status: 200,
      headers: { 'content-type': 'text/event-stream' },
    });
  };

  const env = setupDesktop(t, {
    fetch: fetchMock,
    startBridge: async opts => {
      bridgeInstance = await startBridge({ ...opts, authorize: async () => true });
      t.after(() => bridgeInstance.close());
      return bridgeInstance;
    },
  });

  const writeAccount = (id, subject, email, accessToken) => {
    const login = {
      status: 'connected',
      subject,
      identity: { email },
      scopes: ['chatgpt.tokens.use.direct'],
      credentials: { accessToken, expiresAt: Date.now() + 3600000 },
    };
    const file = path.join(env.directory, `chatgpt-siwc-${id}.json`);
    fs.writeFileSync(file, JSON.stringify({
      version: 1,
      encrypted: Buffer.from(JSON.stringify(login), 'utf8').toString('base64'),
    }));
  };

  writeAccount(acct1Id, 'sub-acct-1', 'first@example.test', 'token-acct-1');
  writeAccount(acct2Id, 'sub-acct-2', 'second@example.test', 'token-acct-2');
  fs.writeFileSync(path.join(env.directory, 'chatgpt-accounts.json'), JSON.stringify({
    version: 1,
    active: acct1Id,
    ids: [acct1Id, acct2Id],
  }));

  const subRow = subscriptionModel({ slug: 'gpt-5.4', display_name: 'GPT-5.4' });
  fs.writeFileSync(path.join(env.directory, 'model.json'), JSON.stringify({
    models: [subRow],
    executor: false,
    customExecutor: false,
    custom: [],
    disabledProviders: [],
    routing: {
      fallbackEnabled: true,
      rotateChatGPTAccounts: true,
      fallbackChain: [],
      smartRoutingEnabled: false,
      researchRoute: '',
      auxiliaryRoute: '',
    },
  }));

  env.start();
  const endpointUrl = await env.host.endpoint(OFFICIAL, false);
  assert.ok(endpointUrl.startsWith('http://127.0.0.1:'));

  // Build a tool-result continuation carrying an Account 1 protected OpenAI reasoning signature.
  const encryption = { encryptString: s => Buffer.from(s, 'utf8'), decryptString: b => b.toString('utf8') };
  const rawSignature = Buffer.from('agy-openai-reasoning-v1:' + JSON.stringify({
    call: { type: 'function_call', call_id: 'call_1', name: 'read_file', arguments: '{"path":"a.txt"}' },
    prefix: [{ type: 'reasoning', encrypted_content: 'enc_acct_1' }],
  })).toString('base64');
  const callPart = {
    functionCall: { id: 'call_1', name: 'read_file', args: { path: 'a.txt' } },
    thoughtSignature: rawSignature,
  };
  protect([callPart], JSON.stringify(['sub-acct-1', 'gpt-5.4']), encryption);

  const res = await fetch(endpointUrl + '/v1internal:streamGenerateContent?alt=sse', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model: groupId(subRow),
      request: {
        contents: [
          { role: 'user', parts: [{ text: 'Read a.txt' }] },
          { role: 'model', parts: [callPart] },
          { role: 'user', parts: [{ functionResponse: { id: 'call_1', name: 'read_file', response: { content: 'hello' } } }] },
        ],
      },
    }),
  });

  assert.equal(res.status, 200);
  const chunks = parseSseEvents(await res.text());
  assert.ok(chunks.length >= 2);
  const noticeText = chunks[0].candidates[0].content.parts[0].text;
  assert.equal(chunks[0].candidates[0].content.parts[0].thought, true);
  assert.match(noticeText, new RegExp(`\\[Regravity Fallback\\].*GPT-5\\.4 \\(#${acct2Id.slice(0, 8)}\\)`));
  assert.equal(noticeText.includes('second@example.test'), false);
  const visible = chunks
    .flatMap(c => c.candidates?.[0]?.content?.parts || [])
    .filter(p => !p.thought && typeof p.text === 'string')
    .map(p => p.text)
    .join('');
  assert.equal(visible, 'Rotated to account 2!');
  assert.deepEqual(seenTokens, ['Bearer token-acct-1', 'Bearer token-acct-2']);
  // Account 1 saw its own restored reasoning signature, whereas Account 2 did NOT receive Account 1's encrypted reasoning!
  assert.equal(seenInputs[0].input.some(item => item.encrypted_content === 'enc_acct_1'), true);
  assert.equal(seenInputs[1].input.some(item => item.encrypted_content === 'enc_acct_1'), false);

  // Verify events.jsonl contains the fallback event with NO PII (email).
  const eventsLog = fs.readFileSync(path.join(env.directory, 'events.jsonl'), 'utf8');
  assert.equal(eventsLog.includes('second@example.test'), false);
  assert.equal(eventsLog.includes('first@example.test'), false);
  assert.ok(eventsLog.includes('"event":"fallback"'));

  // Turning off fallbackEnabled master switch disables ChatGPT account rotation even if rotateChatGPTAccounts remains true.
  await env.action('routing-save', JSON.stringify({
    fallbackEnabled: false,
    rotateChatGPTAccounts: true,
    fallbackChain: [],
    smartRoutingEnabled: false,
    researchRoute: '',
    auxiliaryRoute: '',
  }));
  seenTokens.length = 0;
  const resDisabled = await fetch(endpointUrl + '/v1internal:streamGenerateContent?alt=sse', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model: groupId(subRow),
      request: { contents: [{ role: 'user', parts: [{ text: 'Try again' }] }] },
    }),
  });
  assert.equal(resDisabled.status, 400);
  assert.deepEqual(seenTokens, ['Bearer token-acct-1']);
});

test('tool-result continuation after switching active account cools down the originating account and rotates to the new active account', async t => {
  const acct1Id = randomUUID();
  const acct2Id = randomUUID();
  const seenTokens = [];
  const seenInputs = [];
  let bridgeInstance;

  const fetchMock = async (url, init) => {
    assert.equal(url, 'https://api.openai.com/v1/responses');
    const auth = init.headers.authorization;
    seenTokens.push(auth);
    seenInputs.push(JSON.parse(init.body));
    if (auth === 'Bearer token-acct-1') {
      return new Response(JSON.stringify({
        error: { code: 'subscription_sharing_usage_limit_exceeded', message: 'Quota exceeded' },
      }), { status: 429, headers: { 'content-type': 'application/json' } });
    }
    const events = [
      { type: 'response.output_text.delta', delta: 'Continued on active account 2!' },
      { type: 'response.completed', response: { status: 'completed', output: [] } },
    ];
    return new Response(events.map(e => 'data: ' + JSON.stringify(e) + '\n\n').join(''), {
      status: 200,
      headers: { 'content-type': 'text/event-stream' },
    });
  };

  const env = setupDesktop(t, {
    fetch: fetchMock,
    startBridge: async opts => {
      bridgeInstance = await startBridge({ ...opts, authorize: async () => true });
      t.after(() => bridgeInstance.close());
      return bridgeInstance;
    },
  });

  const writeAccount = (id, subject, email, accessToken) => {
    const login = {
      status: 'connected',
      subject,
      identity: { email },
      scopes: ['chatgpt.tokens.use.direct'],
      credentials: { accessToken, expiresAt: Date.now() + 3600000 },
    };
    const file = path.join(env.directory, `chatgpt-siwc-${id}.json`);
    fs.writeFileSync(file, JSON.stringify({
      version: 1,
      encrypted: Buffer.from(JSON.stringify(login), 'utf8').toString('base64'),
    }));
  };

  writeAccount(acct1Id, 'sub-acct-1', 'first@example.test', 'token-acct-1');
  writeAccount(acct2Id, 'sub-acct-2', 'second@example.test', 'token-acct-2');
  // Active account switched to acct2 while a tool call from acct1 is still awaiting its result.
  fs.writeFileSync(path.join(env.directory, 'chatgpt-accounts.json'), JSON.stringify({
    version: 1,
    active: acct2Id,
    ids: [acct1Id, acct2Id],
  }));

  const subRow = subscriptionModel({ slug: 'gpt-5.4', display_name: 'GPT-5.4' });
  fs.writeFileSync(path.join(env.directory, 'model.json'), JSON.stringify({
    models: [subRow],
    executor: false,
    customExecutor: false,
    custom: [],
    disabledProviders: [],
    routing: {
      fallbackEnabled: true,
      rotateChatGPTAccounts: true,
      fallbackChain: [],
      smartRoutingEnabled: false,
      researchRoute: '',
      auxiliaryRoute: '',
    },
  }));

  env.start();
  const endpointUrl = await env.host.endpoint(OFFICIAL, false);
  const encryption = { encryptString: s => Buffer.from(s, 'utf8'), decryptString: b => b.toString('utf8') };
  const rawSignature = Buffer.from('agy-openai-reasoning-v1:' + JSON.stringify({
    call: { type: 'function_call', call_id: 'call_1', name: 'read_file', arguments: '{"path":"a.txt"}' },
    prefix: [{ type: 'reasoning', encrypted_content: 'enc_acct_1' }],
  })).toString('base64');
  const callPart = {
    functionCall: { id: 'call_1', name: 'read_file', args: { path: 'a.txt' } },
    thoughtSignature: rawSignature,
  };
  protect([callPart], JSON.stringify(['sub-acct-1', 'gpt-5.4']), encryption);

  const res = await fetch(endpointUrl + '/v1internal:streamGenerateContent?alt=sse', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model: groupId(subRow),
      request: {
        contents: [
          { role: 'user', parts: [{ text: 'Read a.txt' }] },
          { role: 'model', parts: [callPart] },
          { role: 'user', parts: [{ functionResponse: { id: 'call_1', name: 'read_file', response: { content: 'hello' } } }] },
        ],
      },
    }),
  });

  assert.equal(res.status, 200);
  const chunks = parseSseEvents(await res.text());
  const visible = chunks
    .flatMap(c => c.candidates?.[0]?.content?.parts || [])
    .filter(p => !p.thought && typeof p.text === 'string')
    .map(p => p.text)
    .join('');
  assert.equal(visible, 'Continued on active account 2!');
  assert.deepEqual(seenTokens, ['Bearer token-acct-1', 'Bearer token-acct-2']);
  assert.equal(seenInputs[0].input.some(item => item.encrypted_content === 'enc_acct_1'), true);
  assert.equal(seenInputs[1].input.some(item => item.encrypted_content === 'enc_acct_1'), false);

  const st = await env.action('status', 'delivery');
  assert.equal(st.routingStats.cooldowns.length, 1);
  assert.equal(st.routingStats.cooldowns[0].id, `chatgpt:gpt-5.4#${acct1Id}`);
});

test('desktop.cjs service-remove prunes deleted custom model targets from saved routing config', async t => {
  const env = setupDesktop(t);
  env.start();
  await env.host.endpoint(OFFICIAL, false);

  const afterSave = await env.action('service-save', JSON.stringify({
    name: 'LocalOllama',
    baseUrl: 'http://127.0.0.1:11434/v1',
    protocol: 'chat',
  }));
  const serviceId = afterSave.customServices[0].id;
  const afterModel = await env.action('service-model', JSON.stringify({ id: serviceId, model: 'qwen3:8b' }));
  const modelId = afterModel.customServices[0].models[0].id;

  await env.action('routing-save', JSON.stringify({
    fallbackEnabled: true,
    fallbackChain: [`custom:${modelId}`, 'native:gemini-2.5-flash'],
    fallbackRules: [{ match: 'native:gemini-2.5-pro', chain: [`custom:${modelId}`, 'native:gemini-2.5-flash'] }],
    smartRoutingEnabled: true,
    researchRoute: `custom:${modelId}`,
    auxiliaryRoute: 'native:gemini-2.5-flash',
  }));

  const afterRemove = await env.action('service-remove', JSON.stringify({ id: serviceId }));
  assert.deepEqual(afterRemove.routing, {
    fallbackEnabled: true,
    rotateChatGPTAccounts: false,
    fallbackChain: ['native:gemini-2.5-flash'],
    fallbackRules: [{ match: 'native:gemini-2.5-pro', chain: ['native:gemini-2.5-flash'] }],
    smartRoutingEnabled: true,
    researchRoute: '',
    auxiliaryRoute: 'native:gemini-2.5-flash',
    researchEffort: '',
    auxiliaryEffort: '',
  });
  const persisted = JSON.parse(fs.readFileSync(path.join(env.directory, 'model.json'), 'utf8'));
  assert.deepEqual(persisted.routing, afterRemove.routing);
});

test('desktop.cjs exposes real non-external nativeModels from live Antigravity catalogue', async t => {
  let captured;
  const env = setupDesktop(t, {
    startBridge: async opts => {
      captured = opts;
      return { endpoint: 'http://127.0.0.1:41999', close() {} };
    },
  });
  env.start();
  await env.host.endpoint(OFFICIAL, false);
  await env.action('routing-save', JSON.stringify({
    fallbackEnabled: true,
    fallbackChain: ['native:gemini-2.5-flash'],
    smartRoutingEnabled: false,
    researchRoute: '',
    auxiliaryRoute: '',
  }));
  await env.host.endpoint(OFFICIAL, false);

  const subRow = subscriptionModel({ slug: 'gpt-5.4', display_name: 'GPT-5.4' });
  const extId = groupId(subRow);
  captured.onCatalogue([subRow], null, {
    models: {
      'gemini-2.5-pro': { displayName: 'Gemini 2.5 Pro' },
      'gemini-2.5-flash': { displayName: 'Gemini 2.5 Flash' },
      [extId]: { displayName: 'GPT-5.4' },
      'hidden-no-name': {},
    },
    agentModelSorts: [
      { groups: [{ modelIds: ['gemini-2.5-flash', extId, 'gemini-2.5-pro'] }] },
    ],
  });

  const snap = await env.action('status', '');
  assert.deepEqual(snap.nativeModels, [
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
    { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
  ]);
  const resolved = captured.resolveTarget('native:gemini-2.5-flash');
  assert.equal(resolved.kind, 'native');
  assert.equal(resolved.model, 'gemini-2.5-flash');
  assert.equal(resolved.label, 'Gemini 2.5 Flash');

  // Custom models from a chat-disabled custom service remain routable when explicitly configured.
  const afterSvc = await env.action('service-save', JSON.stringify({
    name: 'CheapRoute',
    baseUrl: 'http://127.0.0.1:11434/v1',
    protocol: 'chat',
  }));
  const svcId = afterSvc.customServices[0].id;
  const afterMod = await env.action('service-model', JSON.stringify({ id: svcId, model: 'glm-5.3-flash' }));
  const customId = afterMod.customServices[0].models[0].id;
  const afterDisable = await env.action('select-models', JSON.stringify({
    models: [],
    custom: [customId],
    providerChanges: { [svcId]: false },
  }));
  assert.equal(afterDisable.disabledProviders.includes(svcId), true);
  const resolvedCustom = captured.resolveTarget('custom:' + customId);
  assert.equal(resolvedCustom.kind, 'external');
  assert.equal(resolvedCustom.row.id, customId);
  assert.equal(resolvedCustom.row.model, 'glm-5.3-flash');
});

test('non-streaming generateContent supports smart routing, per-model fallbackRules, cooldown skipping, and routingStats', async t => {
  const seenModels = [];
  let failPro = true;
  const officialFetch = async (url, init) => {
    const body = JSON.parse(Buffer.from(init.body).toString('utf8'));
    seenModels.push({ path: new URL(url).pathname, model: body.model });
    if (body.model === 'gemini-2.5-pro' && failPro) {
      return new Response(JSON.stringify({ error: { code: 429, message: 'quota' } }), {
        status: 429,
        headers: { 'content-type': 'application/json', 'retry-after': '120' },
      });
    }
    return new Response(JSON.stringify({
      response: {
        candidates: [{ index: 0, content: { role: 'model', parts: [{ text: `reply-from-${body.model}` }] }, finishReason: 'STOP' }],
      },
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  };

  let capturedBridge;
  const env = setupDesktop(t, {
    fetch: officialFetch,
    startBridge: async opts => {
      capturedBridge = await startBridge({ ...opts, authorize: async () => true });
      return capturedBridge;
    },
  });
  t.after(() => capturedBridge?.close?.());
  env.start();
  await env.host.endpoint(OFFICIAL, false);

  await env.action('routing-save', JSON.stringify({
    fallbackEnabled: true,
    fallbackChain: ['native:gemini-2.5-flash'],
    fallbackRules: [{ match: 'native:gemini-2.5-pro', chain: ['native:claude-opus-4-6'] }],
    smartRoutingEnabled: true,
    researchRoute: '',
    auxiliaryRoute: 'native:gemini-2.5-flash',
  }));
  const endpointUrl = await env.host.endpoint(OFFICIAL, false);

  // 1. Non-streaming auxiliary title request routes to gemini-2.5-flash.
  const auxRes = await fetch(endpointUrl + '/v1internal:generateContent', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model: 'gemini-2.5-pro',
      requestType: 'title_generation',
      request: { contents: [{ role: 'user', parts: [{ text: 'User asked about caching' }] }] },
    }),
  });
  assert.equal(auxRes.status, 200);
  const auxJson = await auxRes.json();
  assert.equal(auxJson.response.candidates[0].content.parts[0].text, 'reply-from-gemini-2.5-flash');

  // 2. Main non-streaming gemini-2.5-pro 429 uses per-model rule (claude-opus-4-6), NOT default chain (gemini-2.5-flash).
  seenModels.length = 0;
  const fbRes1 = await fetch(endpointUrl + '/v1internal:generateContent', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model: 'gemini-2.5-pro',
      request: { contents: [{ role: 'user', parts: [{ text: 'Design a parser' }] }] },
    }),
  });
  assert.equal(fbRes1.status, 200);
  const fbJson1 = await fbRes1.json();
  assert.equal(fbJson1.response.candidates[0].content.parts[0].text, 'reply-from-claude-opus-4-6');
  assert.deepEqual(seenModels.map(x => x.model), ['gemini-2.5-pro', 'claude-opus-4-6']);

  // 3. Second call immediately skips gemini-2.5-pro via cooldown and goes straight to claude-opus-4-6.
  seenModels.length = 0;
  const fbRes2 = await fetch(endpointUrl + '/v1internal:generateContent', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model: 'gemini-2.5-pro',
      request: { contents: [{ role: 'user', parts: [{ text: 'Next step' }] }] },
    }),
  });
  assert.equal(fbRes2.status, 200);
  assert.deepEqual(seenModels.map(x => x.model), ['claude-opus-4-6']);

  // 4. Desktop status exposes routingStats counts, cooldown entry, and recent log; clearing cooldowns restores primary.
  const snap = await env.action('status', '');
  assert.equal(snap.routingStats.smartRouteCount, 1);
  assert.equal(snap.routingStats.fallbackCount, 1);
  assert.equal(snap.routingStats.cooldownSkipCount, 1);
  assert.equal(snap.routingStats.cooldowns.length, 1);
  assert.equal(snap.routingStats.cooldowns[0].key, 'native:gemini-2.5-pro');
  assert.ok(snap.routingStats.recent.length >= 3);

  const cleared = await env.action('routing-clear-cooldowns', '');
  assert.equal(cleared.routingStats.cooldowns.length, 0);
});

test('desktop.cjs persists native-models.json across restarts and activates bridge via routing-restart', async t => {
  let capturedOpts;
  const env = setupDesktop(t, {
    startBridge: async opts => {
      capturedOpts = opts;
      return { endpoint: 'http://127.0.0.1:42999/regravity', close() {} };
    },
  });
  env.start();
  // Pure native setup with no external connections and no saved routing starts on official endpoint.
  assert.equal(await env.host.endpoint(OFFICIAL, false), OFFICIAL);
  assert.equal((await env.action('status', '')).bridgeReady, false);

  // Clicking Activate Bridge (routing-restart) sets routingBridge: true in model.json and triggers relaunch.
  const restarted = await env.action('routing-restart', '');
  assert.deepEqual(restarted.target.models, []);
  const savedModelJson = JSON.parse(fs.readFileSync(path.join(env.directory, 'model.json'), 'utf8'));
  assert.equal(savedModelJson.routingBridge, true);

  // Next instance starts local bridge immediately even before any routing rule or external model is configured!
  const next = setupDesktop(t, {
    startBridge: async opts => {
      capturedOpts = opts;
      return { endpoint: 'http://127.0.0.1:42999/regravity', close() {} };
    },
  });
  fs.copyFileSync(path.join(env.directory, 'model.json'), path.join(next.directory, 'model.json'));
  next.start();
  assert.equal(await next.host.endpoint(OFFICIAL, false), 'http://127.0.0.1:42999/regravity');
  assert.equal((await next.action('status', '')).bridgeReady, true);

  // Catalogue populates nativeModels and persists native-models.json.
  capturedOpts.onCatalogue([], null, {
    models: {
      'gemini-4-neon': { displayName: 'Gemini 4 Neon' },
      'claude-sonnet-4-6': { displayName: 'Claude Sonnet 4.6' },
    },
    agentModelSorts: [{ groups: [{ modelIds: ['gemini-4-neon', 'claude-sonnet-4-6'] }] }],
  });
  assert.equal(fs.existsSync(path.join(next.directory, 'native-models.json')), true);

  // A third cold boot loads cached nativeModels immediately before fetchAvailableModels runs.
  const third = setupDesktop(t);
  fs.copyFileSync(path.join(next.directory, 'native-models.json'), path.join(third.directory, 'native-models.json'));
  third.start();
  await third.host.endpoint(OFFICIAL, false);
  const thirdSnap = await third.action('status', '');
  assert.deepEqual(thirdSnap.nativeModels, [
    { id: 'gemini-4-neon', label: 'Gemini 4 Neon' },
    { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6' },
  ]);
});

test('startBridge routes Antigravity 2.40+ sandboxed research subagent to custom Chat Completions model across tool turns', async t => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rg-research-chat-'));
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));
  const encryption = {
    encryptString: s => Buffer.from(s, 'utf8'),
    decryptString: b => b.toString('utf8'),
  };
  let nativeCalls = 0;
  const chatCalls = [];
  const routingEvents = [];
  const send = async (url, init) => {
    if (url.startsWith(OFFICIAL + '/')) {
      nativeCalls++;
      return new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (url === 'https://tokenrhythm.example/v1/chat/completions') {
      const body = JSON.parse(init.body);
      chatCalls.push(body);
      const turn = chatCalls.length;
      const sse = turn === 1
        ? [
          { choices: [{ index: 0, delta: { role: 'assistant', tool_calls: [{ index: 0, id: 'call_1', type: 'function', function: { name: 'read_file', arguments: '{"Path":"VERSION"}' } }] } }] },
          { choices: [{ index: 0, delta: {}, finish_reason: 'tool_calls' }], usage: { prompt_tokens: 100, completion_tokens: 15 } },
        ]
        : [
          { choices: [{ index: 0, delta: { role: 'assistant', content: '5.10.0' } }] },
          { choices: [{ index: 0, delta: {}, finish_reason: 'stop' }], usage: { prompt_tokens: 120, completion_tokens: 5 } },
        ];
      const streamBody = sse.map(e => `data: ${JSON.stringify(e)}\n\n`).join('') + 'data: [DONE]\n\n';
      return new Response(streamBody, { status: 200, headers: { 'content-type': 'text/event-stream' } });
    }
    throw new Error('Unexpected URL: ' + url);
  };

  const services = customServices(tmpDir, encryption, send);
  services.configure({ name: 'TokenRhythm', baseUrl: 'https://tokenrhythm.example/v1', protocol: 'chat', key: 'sk-test' });
  const [{ id: svcId }] = services.list();
  services.addModel(svcId, 'deepseek-flash', 128000);
  const row = services.resolve([services.list()[0].models[0].id])[0];

  const routing = {
    fallbackEnabled: true,
    fallbackChain: [`custom:${row.id}`],
    smartRoutingEnabled: true,
    researchRoute: `custom:${row.id}`,
    auxiliaryRoute: `custom:${row.id}`,
  };

  const bridge = await startBridge({
    official: OFFICIAL,
    authorize: async () => true,
    connections: () => [row],
    slots: new SlotTable(),
    send,
    getRouting: () => routing,
    record: () => {},
    onRoutingEvent: ev => routingEvents.push(ev),
    generate: (targetRow, request, effort, signal, onChunk) => services.generate(targetRow, request, signal, onChunk, effort),
  });
  t.after(() => bridge.close());

  const agy240ResearchTools = [{
    functionDeclarations: [
      { name: 'read_file', parameters: { type: 'OBJECT', properties: { Path: { type: 'STRING' } } } },
      { name: 'run_command', parameters: { type: 'OBJECT', properties: { CommandLine: { type: 'STRING' } } } },
      { name: 'manage_task', parameters: { type: 'OBJECT', properties: { Action: { type: 'STRING' } } } },
      { name: 'search_web', parameters: { type: 'OBJECT', properties: { query: { type: 'STRING' } } } },
      { name: 'schedule', parameters: { type: 'OBJECT', properties: { Prompt: { type: 'STRING' } } } },
      { name: 'call_mcp_tool', parameters: { type: 'OBJECT', properties: { ToolName: { type: 'STRING' } } } },
      { name: 'list_resources', parameters: { type: 'OBJECT', properties: { ServerName: { type: 'STRING' } } } },
      { name: 'read_resource', parameters: { type: 'OBJECT', properties: { Uri: { type: 'STRING' } } } },
      { name: 'send_message', parameters: { type: 'OBJECT', properties: { Message: { type: 'STRING' } } } },
      { name: 'mcp_gemini-api_gemini-api-docs_gemini_search_docs', parameters: { type: 'OBJECT', properties: { query: { type: 'STRING' } } } },
    ],
  }];

  // Turn 1: research subagent initial call
  const res1 = await fetch(bridge.endpoint + '/v1internal:streamGenerateContent?alt=sse', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer google-tok' },
    body: JSON.stringify({
      model: 'gemini-4-neon-medium',
      request: {
        tools: agy240ResearchTools,
        contents: [{ role: 'user', parts: [{ text: 'Read VERSION' }] }],
      },
    }),
  });
  assert.equal(res1.status, 200);
  const chunks1 = parseSseEvents(await res1.text());
  const fc1 = chunks1.flatMap(c => c.candidates?.[0]?.content?.parts || []).find(p => p.functionCall);
  assert.equal(fc1?.functionCall?.name, 'read_file');

  // Turn 2: after tool result returns, subagent continues on the same smart-routed target
  const res2 = await fetch(bridge.endpoint + '/v1internal:streamGenerateContent?alt=sse', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer google-tok' },
    body: JSON.stringify({
      model: 'gemini-4-neon-medium',
      request: {
        tools: agy240ResearchTools,
        contents: [
          { role: 'user', parts: [{ text: 'Read VERSION' }] },
          { role: 'model', parts: [{ functionCall: fc1.functionCall }] },
          { role: 'user', parts: [{ functionResponse: { id: fc1.functionCall.id, name: 'read_file', response: { output: '5.10.0' } } }] },
        ],
      },
    }),
  });
  assert.equal(res2.status, 200);
  const chunks2 = parseSseEvents(await res2.text());
  const text2 = chunks2.flatMap(c => c.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
  assert.equal(text2, '5.10.0');
  assert.equal(nativeCalls, 0);
  assert.equal(chatCalls.length, 2);
  assert.equal(routingEvents.filter(e => e.type === 'smart-route' && e.subtask === 'research').length, 2);
});

test('smart-routed subtask forwards configured effort and falls back to original native model on HTTP 402 even when global fallback is off', async t => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rg-smart-safety-'));
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));
  const encryption = {
    encryptString: s => Buffer.from(s, 'utf8'),
    decryptString: b => b.toString('utf8'),
  };
  let failCustom = false;
  const customRequests = [];
  const nativeRequests = [];
  const routingEvents = [];
  const { createCooldownTracker } = require('../runtime/fallback.cjs');
  const cooldowns = createCooldownTracker();

  const send = async (url, init) => {
    if (url.startsWith(OFFICIAL + '/')) {
      nativeRequests.push(JSON.parse(init.body));
      const sse = `data: ${JSON.stringify({ response: { candidates: [{ content: { role: 'model', parts: [{ text: 'Native fallback ok' }] }, finishReason: 'STOP' }] } })}\r\n\r\n`;
      return new Response(sse, { status: 200, headers: { 'content-type': 'text/event-stream' } });
    }
    if (url === 'https://magpie.example/v1/chat/completions') {
      customRequests.push(JSON.parse(init.body));
      if (failCustom) {
        return new Response(JSON.stringify({ error: { message: 'insufficient balance' } }), {
          status: 402,
          headers: { 'content-type': 'application/json' },
        });
      }
      const sse = [
        { choices: [{ index: 0, delta: { role: 'assistant', content: 'Custom low effort ok' } }] },
        { choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] },
      ].map(e => `data: ${JSON.stringify(e)}\n\n`).join('') + 'data: [DONE]\n\n';
      return new Response(sse, { status: 200, headers: { 'content-type': 'text/event-stream' } });
    }
    throw new Error('Unexpected URL: ' + url);
  };

  const services = customServices(tmpDir, encryption, send);
  services.configure({ name: 'Magpie', baseUrl: 'https://magpie.example/v1', protocol: 'chat', key: 'sk-test' });
  const [{ id: svcId }] = services.list();
  services.addModel(svcId, 'glm-5.3-flash', 128000);
  const row = services.resolve([services.list()[0].models[0].id])[0];

  const routing = {
    fallbackEnabled: false,
    fallbackChain: [],
    smartRoutingEnabled: true,
    researchRoute: `custom:${row.id}`,
    researchEffort: 'low',
  };

  const bridge = await startBridge({
    official: OFFICIAL,
    authorize: async () => true,
    connections: () => [row],
    slots: new SlotTable(),
    send,
    getRouting: () => routing,
    cooldowns,
    record: () => {},
    onRoutingEvent: ev => routingEvents.push(ev),
    generate: (targetRow, request, effort, signal, onChunk) => services.generate(targetRow, request, signal, onChunk, effort),
  });
  t.after(() => bridge.close());

  const makePayload = () => JSON.stringify({
    model: 'gemini-4-neon-medium',
    request: {
      tools: [{ functionDeclarations: [{ name: 'read_file' }, { name: 'send_message' }] }],
      contents: [{ role: 'user', parts: [{ text: 'Check file' }] }],
    },
  });

  // 1. Healthy smart route sends reasoning_effort: 'low'
  const r1 = await fetch(bridge.endpoint + '/v1internal:streamGenerateContent?alt=sse', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer google-tok' },
    body: makePayload(),
  });
  assert.equal(r1.status, 200);
  assert.match(await r1.text(), /Custom low effort ok/);
  assert.equal(customRequests[0].reasoning_effort, 'low');
  assert.equal(nativeRequests.length, 0);

  // 2. When custom model hits HTTP 402 (balance exhausted), automatically falls back to original native model
  failCustom = true;
  const r2 = await fetch(bridge.endpoint + '/v1internal:streamGenerateContent?alt=sse', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer google-tok' },
    body: makePayload(),
  });
  assert.equal(r2.status, 200);
  assert.match(await r2.text(), /Native fallback ok/);
  assert.equal(nativeRequests.length, 1);
  assert.equal(nativeRequests[0].model, 'gemini-4-neon-medium');
  assert.ok(routingEvents.some(e => e.type === 'fallback' && e.toKey === 'native:gemini-4-neon-medium'));
  assert.equal(cooldowns.list().length, 1);

  // 3. Subsequent turn skips the cooling custom model immediately and goes straight to original native model
  const customBefore = customRequests.length;
  const continuation = JSON.parse(makePayload());
  continuation.request.contents.push(
    { role: 'model', parts: [{ functionCall: { name: 'read_file', args: {} } }] },
    { role: 'user', parts: [{ functionResponse: { name: 'read_file', response: { result: 'ok' } } }] },
  );
  const r3 = await fetch(bridge.endpoint + '/v1internal:streamGenerateContent?alt=sse', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer google-tok' },
    body: JSON.stringify(continuation),
  });
  assert.equal(r3.status, 200);
  assert.equal(r3.headers.get('content-type'), 'text/event-stream');
  assert.match(await r3.text(), /Native fallback ok/);
  assert.equal(customRequests.length, customBefore);
  assert.ok(routingEvents.some(e => e.type === 'cooldown-skip' && e.toKey === 'native:gemini-4-neon-medium'));
});

test('Plan B decoupling: research falls back to original model before main fallback chain, while auxiliary never touches main fallback chain', async t => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rg-plan-b-'));
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));
  const encryption = {
    encryptString: s => Buffer.from(s, 'utf8'),
    decryptString: b => b.toString('utf8'),
  };

  let nativeStatus = 200;
  let smartStatus = 402;
  const callLog = [];

  const send = async (url, init) => {
    if (url.startsWith(OFFICIAL + '/')) {
      const body = JSON.parse(init.body);
      callLog.push('native:' + body.model);
      if (nativeStatus !== 200) {
        return new Response(JSON.stringify({ error: { code: nativeStatus, message: `Native HTTP ${nativeStatus}` } }), {
          status: nativeStatus,
          headers: { 'content-type': 'application/json' },
        });
      }
      const sse = `data: ${JSON.stringify({ response: { candidates: [{ content: { role: 'model', parts: [{ text: 'from-native:' + body.model }] }, finishReason: 'STOP' }] } })}\r\n\r\n`;
      return new Response(sse, { status: 200, headers: { 'content-type': 'text/event-stream' } });
    }
    if (url === 'https://smart.example/v1/chat/completions') {
      callLog.push('smart');
      if (smartStatus !== 200) {
        return new Response(JSON.stringify({ error: { message: 'quota exhausted' } }), {
          status: smartStatus,
          headers: { 'content-type': 'application/json' },
        });
      }
      const sse = [
        { choices: [{ index: 0, delta: { role: 'assistant', content: 'from-smart' } }] },
        { choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] },
      ].map(e => `data: ${JSON.stringify(e)}\n\n`).join('') + 'data: [DONE]\n\n';
      return new Response(sse, { status: 200, headers: { 'content-type': 'text/event-stream' } });
    }
    if (url === 'https://backup.example/v1/chat/completions') {
      callLog.push('backup');
      const sse = [
        { choices: [{ index: 0, delta: { role: 'assistant', content: 'from-backup' } }] },
        { choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] },
      ].map(e => `data: ${JSON.stringify(e)}\n\n`).join('') + 'data: [DONE]\n\n';
      return new Response(sse, { status: 200, headers: { 'content-type': 'text/event-stream' } });
    }
    throw new Error('Unexpected URL: ' + url);
  };

  const services = customServices(tmpDir, encryption, send);
  services.configure({ name: 'SmartSvc', baseUrl: 'https://smart.example/v1', protocol: 'chat', key: 'sk-smart' });
  services.configure({ name: 'BackupSvc', baseUrl: 'https://backup.example/v1', protocol: 'chat', key: 'sk-backup' });
  const [svcSmart, svcBackup] = services.list();
  services.addModel(svcSmart.id, 'cheap-model', 128000);
  services.addModel(svcBackup.id, 'expensive-backup', 128000);
  const smartRow = services.resolve([services.list()[0].models[0].id])[0];
  const backupRow = services.resolve([services.list()[1].models[0].id])[0];

  let routing = {
    fallbackEnabled: true,
    fallbackChain: [`custom:${backupRow.id}`],
    smartRoutingEnabled: true,
    researchRoute: `custom:${smartRow.id}`,
    auxiliaryRoute: `custom:${smartRow.id}`,
  };

  const bridge = await startBridge({
    official: OFFICIAL,
    authorize: async () => true,
    connections: () => [smartRow, backupRow],
    slots: new SlotTable(),
    send,
    getRouting: () => routing,
    record: () => {},
    generate: (row, request, effort, signal, onChunk) => services.generate(row, request, signal, onChunk, effort),
  });
  t.after(() => bridge.close());

  const researchBody = JSON.stringify({
    model: 'gemini-4-neon-medium',
    request: {
      tools: [{ functionDeclarations: [{ name: 'read_file' }, { name: 'send_message' }] }],
      contents: [{ role: 'user', parts: [{ text: 'Inspect code' }] }],
    },
  });
  const auxiliaryBody = JSON.stringify({
    model: 'gemini-3.5-flash-lite',
    requestType: 'title_generation',
    request: {
      contents: [{ role: 'user', parts: [{ text: 'Summarize title' }] }],
    },
  });

  // 1. Smart-routed research fails (402) -> MUST fall back to original native model FIRST, NOT backupRow.
  callLog.length = 0;
  nativeStatus = 200;
  smartStatus = 402;
  const r1 = await fetch(bridge.endpoint + '/v1internal:streamGenerateContent?alt=sse', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer google-tok' },
    body: researchBody,
  });
  assert.equal(r1.status, 200);
  assert.match(await r1.text(), /from-native:gemini-4-neon-medium/);
  assert.deepEqual(callLog, ['smart', 'native:gemini-4-neon-medium']);

  // 2. Smart-routed research fails (402) AND original native model ALSO hits 429 -> THEN uses original model's fallback chain (backupRow).
  callLog.length = 0;
  nativeStatus = 429;
  const r2 = await fetch(bridge.endpoint + '/v1internal:streamGenerateContent?alt=sse', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer google-tok' },
    body: researchBody,
  });
  assert.equal(r2.status, 200);
  assert.match(await r2.text(), /from-backup/);
  assert.deepEqual(callLog, ['smart', 'native:gemini-4-neon-medium', 'backup']);

  // 3. Smart-routed research fails (402) AND original native returns non-retryable 400 -> stops, does NOT spill into backupRow.
  callLog.length = 0;
  nativeStatus = 400;
  const r3 = await fetch(bridge.endpoint + '/v1internal:streamGenerateContent?alt=sse', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer google-tok' },
    body: researchBody,
  });
  assert.equal(r3.status, 400);
  assert.equal((await r3.json()).error.message, 'Native HTTP 400');
  assert.deepEqual(callLog, ['smart', 'native:gemini-4-neon-medium']);

  // 4. Smart-routed auxiliary fails (402) AND original native fails (429) -> NEVER touches main fallback chain (backupRow).
  callLog.length = 0;
  nativeStatus = 429;
  const r4 = await fetch(bridge.endpoint + '/v1internal:streamGenerateContent?alt=sse', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer google-tok' },
    body: auxiliaryBody,
  });
  assert.equal(r4.status, 429);
  assert.equal((await r4.json()).error.message, 'Native HTTP 429');
  assert.deepEqual(callLog, ['smart', 'native:gemini-3.5-flash-lite']);

  // 5. Unrouted auxiliary (smartRouting disabled) hitting 429 -> NEVER touches main fallback chain (backupRow).
  callLog.length = 0;
  routing = { ...routing, smartRoutingEnabled: false };
  nativeStatus = 429;
  const r5 = await fetch(bridge.endpoint + '/v1internal:streamGenerateContent?alt=sse', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer google-tok' },
    body: auxiliaryBody,
  });
  assert.equal(r5.status, 429);
  assert.deepEqual(callLog, ['native:gemini-3.5-flash-lite']);
});
