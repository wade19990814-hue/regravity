'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');

const { generateAnthropic, ANTHROPIC_VERSION, requestFor } = require('../runtime/vendor/anthropic.cjs');
const { customServices, testModel } = require('../runtime/custom-services.cjs');
const { customEfforts, reasoningVariants } = require('../runtime/vendor/reasoning.cjs');
const { detectLocalServices, LOCAL_TARGETS } = require('../runtime/local-discovery.cjs');
const toolState = require('../runtime/tool-state.cjs');

function sseStream(events) {
  const payload = events
    .map(event => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`)
    .join('');
  return new Response(payload, { headers: { 'content-type': 'text/event-stream' } });
}

test('generateAnthropic streams text, sends Anthropic headers, normalizes URL, and reports cache-inclusive usage', async () => {
  const seen = [];
  const chunks = [];
  const send = async (url, init) => {
    seen.push({ url, init, body: JSON.parse(init.body) });
    return sseStream([
      {
        type: 'message_start',
        message: {
          id: 'msg_01',
          type: 'message',
          role: 'assistant',
          model: 'claude-sonnet-4-6',
          usage: {
            input_tokens: 120,
            cache_creation_input_tokens: 40,
            cache_read_input_tokens: 200,
            output_tokens: 1,
          },
        },
      },
      { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
      { type: 'ping' },
      { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Hello ' } },
      { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Claude!' } },
      { type: 'content_block_stop', index: 0 },
      { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 18 } },
      { type: 'message_stop' },
    ]);
  };

  const result = await generateAnthropic({
    connection: {
      baseUrl: 'https://api.anthropic.com/v1/',
      apiKey: 'sk-ant-test',
      model: 'claude-sonnet-4-6',
    },
    request: {
      systemInstruction: { parts: [{ text: 'Be helpful.' }] },
      contents: [{ role: 'user', parts: [{ text: 'Say hello.' }] }],
      generationConfig: { temperature: 0.4, topP: 0.9, stopSequences: ['END'] },
    },
    onChunk: chunk => chunks.push(chunk),
    send,
  });

  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, 'https://api.anthropic.com/v1/messages');
  assert.equal(seen[0].init.method, 'POST');
  assert.equal(seen[0].init.redirect, 'error');
  assert.equal(seen[0].init.headers['content-type'], 'application/json');
  assert.equal(seen[0].init.headers.accept, 'text/event-stream');
  assert.equal(seen[0].init.headers['anthropic-version'], ANTHROPIC_VERSION);
  assert.equal(seen[0].init.headers['x-api-key'], 'sk-ant-test');
  assert.equal(seen[0].init.headers.authorization, undefined);

  assert.equal(seen[0].body.model, 'claude-sonnet-4-6');
  assert.equal(seen[0].body.max_tokens, 16384);
  assert.equal(seen[0].body.stream, true);
  assert.equal(seen[0].body.temperature, 0.4);
  assert.equal(seen[0].body.top_p, 0.9);
  assert.deepEqual(seen[0].body.stop_sequences, ['END']);
  assert.deepEqual(seen[0].body.system, [
    { type: 'text', text: 'Be helpful.', cache_control: { type: 'ephemeral' } },
  ]);

  assert.equal(chunks.length, 3);
  assert.equal(chunks[0].candidates[0].content.parts[0].text, 'Hello ');
  assert.equal(chunks[1].candidates[0].content.parts[0].text, 'Claude!');
  assert.equal(chunks[2].candidates[0].finishReason, 'STOP');
  assert.equal(chunks[2].modelVersion, 'claude-sonnet-4-6');
  assert.deepEqual(chunks[2].usageMetadata, {
    promptTokenCount: 360,
    totalTokenCount: 378,
    candidatesTokenCount: 18,
    thoughtsTokenCount: undefined,
    cachedContentTokenCount: 200,
  });
  assert.equal(result.cacheWriteTokens, 40);

  // Relay without API key omits x-api-key header.
  let noKeyHeaders;
  await generateAnthropic({
    connection: { baseUrl: 'https://relay.example.test/anthropic/v1', model: 'claude-sonnet-4-6' },
    request: { contents: [{ role: 'user', parts: [{ text: 'ping' }] }] },
    onChunk: () => {},
    send: async (url, init) => {
      assert.equal(url, 'https://relay.example.test/anthropic/v1/messages');
      noKeyHeaders = init.headers;
      return sseStream([
        { type: 'message_start', message: { usage: { input_tokens: 5, output_tokens: 1 } } },
        { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 1 } },
        { type: 'message_stop' },
      ]);
    },
  });
  assert.equal(noKeyHeaders['x-api-key'], undefined);
  assert.equal(noKeyHeaders['anthropic-version'], '2023-06-01');
});

test('requestFor enforces strict alternation, prompt caching breakpoints, and tool_result with inline images', () => {
  const payload = requestFor(
    { model: 'claude-sonnet-4-6', maxOutputTokens: 8192 },
    {
      systemInstruction: { parts: [{ text: 'System A' }, { text: 'System B' }] },
      tools: [{
        functionDeclarations: [
          { name: 'first_tool', description: 'First', parameters: { type: 'OBJECT', properties: { n: { type: 'INTEGER', minLength: '2' } } } },
          { name: 'inspect_image', description: 'Inspect', parameters: { type: 'OBJECT', properties: {} } },
        ],
      }],
      contents: [
        { role: 'user', parts: [{ text: 'First user line' }] },
        { role: 'user', parts: [{ text: 'Second user line' }, { inlineData: { mimeType: 'image/png', data: 'USERIMG' } }] },
        { role: 'model', parts: [{ text: 'Checking now.' }] },
        { role: 'model', parts: [{ functionCall: { id: 'toolu_1', name: 'inspect_image', args: { zoom: 2 } } }] },
        // Antigravity language server sends functionResponse in model-role contents without id.
        {
          role: 'model',
          parts: [{
            functionResponse: {
              name: 'inspect_image',
              response: { ok: true },
              parts: [{ inlineData: { mimeType: 'image/jpeg', data: 'TOOLIMG' } }],
            },
          }],
        },
        { role: 'user', parts: [{ text: 'What did you see?' }] },
      ],
    },
  );

  assert.equal(payload.max_tokens, 8192);
  // System breakpoint on last system block only.
  assert.deepEqual(payload.system, [
    { type: 'text', text: 'System A' },
    { type: 'text', text: 'System B', cache_control: { type: 'ephemeral' } },
  ]);
  // Tool breakpoint on last tool only, schema normalized.
  assert.equal(payload.tools.length, 2);
  assert.equal(payload.tools[0].cache_control, undefined);
  assert.equal(payload.tools[0].input_schema.type, 'object');
  assert.equal(payload.tools[0].input_schema.properties.n.minLength, 2);
  assert.deepEqual(payload.tools[1].cache_control, { type: 'ephemeral' });

  // Strict alternating user -> assistant -> user.
  assert.deepEqual(payload.messages.map(m => m.role), ['user', 'assistant', 'user']);
  assert.deepEqual(payload.messages[0].content, [
    { type: 'text', text: 'First user line' },
    { type: 'text', text: 'Second user line' },
    { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'USERIMG' } },
  ]);
  // Penultimate message (assistant) has cache_control on its last block.
  assert.deepEqual(payload.messages[1].content, [
    { type: 'text', text: 'Checking now.' },
    { type: 'tool_use', id: 'toolu_1', name: 'inspect_image', input: { zoom: 2 }, cache_control: { type: 'ephemeral' } },
  ]);
  // Tool result is placed at the start of the following user turn with inline image preserved.
  assert.deepEqual(payload.messages[2].content, [
    {
      type: 'tool_result',
      tool_use_id: 'toolu_1',
      content: [
        { type: 'text', text: '{"ok":true}' },
        { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'TOOLIMG' } },
      ],
    },
    { type: 'text', text: 'What did you see?' },
  ]);
});

test('extended thinking maps reasoningEffort budgets, adjusts max_tokens, omits temperature, and replays signatures across tool turns', async () => {
  // Budget & max_tokens & temperature verification across all effort levels.
  for (const [effort, expectedBudget, expectedMinMaxTokens] of [
    ['low', 4096, 16384],
    ['medium', 10240, 16384],
    ['high', 20480, 24576],
    ['xhigh', 32768, 36864],
    ['max', 32768, 36864],
  ]) {
    const req = requestFor(
      { model: 'claude-opus-4-6' },
      {
        contents: [{ role: 'user', parts: [{ text: 'Solve this' }] }],
        generationConfig: { temperature: 0.7 },
      },
      effort,
    );
    assert.deepEqual(req.thinking, { type: 'enabled', budget_tokens: expectedBudget });
    assert.equal(req.max_tokens, expectedMinMaxTokens);
    assert.equal(req.temperature, undefined);
  }

  for (const offEffort of ['none', 'minimal', undefined]) {
    const req = requestFor(
      { model: 'claude-opus-4-6', maxOutputTokens: 4096 },
      {
        contents: [{ role: 'user', parts: [{ text: 'Quick answer' }] }],
        generationConfig: { temperature: 0.2 },
      },
      offEffort,
    );
    assert.equal(req.thinking, undefined);
    assert.equal(req.max_tokens, 4096);
    assert.equal(req.temperature, 0.2);
  }

  // Small connection.maxOutputTokens gets bumped to budget + 4096 when thinking is enabled.
  const bumped = requestFor(
    { model: 'claude-sonnet-4-6', maxOutputTokens: 2048 },
    { contents: [{ role: 'user', parts: [{ text: 'Think' }] }] },
    'low',
  );
  assert.equal(bumped.max_tokens, 8192);

  // Full 2-turn tool use round-trip with thinking + signature + redacted_thinking protected via tool-state.
  const encryption = { encryptString: s => Buffer.from(s), decryptString: b => b.toString() };
  const owner = JSON.stringify(['custom:row-1', 'claude-sonnet-4-6']);
  const requests = [];
  const send = async (_url, init) => {
    const body = JSON.parse(init.body);
    requests.push(body);
    if (requests.length === 1) {
      return sseStream([
        { type: 'message_start', message: { usage: { input_tokens: 50, output_tokens: 1 } } },
        { type: 'content_block_start', index: 0, content_block: { type: 'thinking', thinking: '' } },
        { type: 'content_block_delta', index: 0, delta: { type: 'thinking_delta', thinking: 'Need to ' } },
        { type: 'content_block_delta', index: 0, delta: { type: 'thinking_delta', thinking: 'call read_file.' } },
        { type: 'content_block_delta', index: 0, delta: { type: 'signature_delta', signature: 'sig_abc_' } },
        { type: 'content_block_delta', index: 0, delta: { type: 'signature_delta', signature: '123' } },
        { type: 'content_block_stop', index: 0 },
        { type: 'content_block_start', index: 1, content_block: { type: 'redacted_thinking', data: 'redacted_blob' } },
        { type: 'content_block_stop', index: 1 },
        { type: 'content_block_start', index: 2, content_block: { type: 'text', text: '' } },
        { type: 'content_block_delta', index: 2, delta: { type: 'text_delta', text: 'Reading now.' } },
        { type: 'content_block_stop', index: 2 },
        { type: 'content_block_start', index: 3, content_block: { type: 'tool_use', id: 'toolu_read_1', name: 'read_file', input: {} } },
        { type: 'content_block_delta', index: 3, delta: { type: 'input_json_delta', partial_json: '{"path":' } },
        { type: 'content_block_delta', index: 3, delta: { type: 'input_json_delta', partial_json: '"notes.txt"}' } },
        { type: 'content_block_stop', index: 3 },
        { type: 'message_delta', delta: { stop_reason: 'tool_use' }, usage: { output_tokens: 30 } },
        { type: 'message_stop' },
      ]);
    }
    return sseStream([
      { type: 'message_start', message: { usage: { input_tokens: 90, output_tokens: 1 } } },
      { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
      { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'File says OK.' } },
      { type: 'content_block_stop', index: 0 },
      { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 10 } },
      { type: 'message_stop' },
    ]);
  };

  const turn1Parts = [];
  const tools = [{ functionDeclarations: [{ name: 'read_file', parameters: { type: 'OBJECT', properties: { path: { type: 'STRING' } } } }] }];
  await generateAnthropic({
    connection: { baseUrl: 'https://api.anthropic.com/v1', apiKey: 'k', model: 'claude-sonnet-4-6' },
    request: { contents: [{ role: 'user', parts: [{ text: 'Read notes.txt' }] }], tools },
    reasoningEffort: 'medium',
    onChunk: chunk => {
      for (const candidate of chunk.candidates || []) {
        const calls = candidate.content?.parts?.filter(p => p.functionCall);
        if (calls?.length) toolState.protect(calls, owner, encryption);
        turn1Parts.push(...(candidate.content?.parts || []));
      }
    },
    send,
  });

  const thoughtText = turn1Parts.filter(p => p.thought).map(p => p.text).join('');
  assert.equal(thoughtText, 'Need to call read_file.');
  const callPart = turn1Parts.find(p => p.functionCall);
  assert.deepEqual(callPart.functionCall, { id: 'toolu_read_1', name: 'read_file', args: { path: 'notes.txt' } });
  assert.ok(typeof callPart.thoughtSignature === 'string' && callPart.thoughtSignature.length > 0);

  // Turn 2: restore protected signature and replay history (even if host stripped thought parts or sent result in model role).
  const turn2Contents = [
    { role: 'user', parts: [{ text: 'Read notes.txt' }] },
    { role: 'model', parts: turn1Parts.map(p => ({ ...p })) },
    { role: 'model', parts: [{ functionResponse: { name: 'read_file', response: { content: 'OK' } } }] },
  ];
  assert.equal(toolState.restore(turn2Contents, owner, encryption), true);

  const turn2Text = [];
  await generateAnthropic({
    connection: { baseUrl: 'https://api.anthropic.com/v1', apiKey: 'k', model: 'claude-sonnet-4-6' },
    request: { contents: turn2Contents, tools },
    reasoningEffort: 'medium',
    onChunk: chunk => {
      for (const p of chunk.candidates?.[0]?.content?.parts || []) {
        if (!p.thought && p.text) turn2Text.push(p.text);
      }
    },
    send,
  });

  assert.equal(turn2Text.join(''), 'File says OK.');
  assert.equal(requests.length, 2);
  // Thinking + redacted_thinking blocks must be reconstructed BEFORE text and tool_use!
  assert.deepEqual(requests[1].messages[1], {
    role: 'assistant',
    content: [
      { type: 'thinking', thinking: 'Need to call read_file.', signature: 'sig_abc_123' },
      { type: 'redacted_thinking', data: 'redacted_blob' },
      { type: 'text', text: 'Reading now.' },
      { type: 'tool_use', id: 'toolu_read_1', name: 'read_file', input: { path: 'notes.txt' }, cache_control: { type: 'ephemeral' } },
    ],
  });
  assert.deepEqual(requests[1].messages[2], {
    role: 'user',
    content: [{ type: 'tool_result', tool_use_id: 'toolu_read_1', content: '{"content":"OK"}' }],
  });
});

test('generateAnthropic handles HTTP errors, stream errors, stop reasons, and invalid attachments', async () => {
  await assert.rejects(
    generateAnthropic({
      connection: { baseUrl: 'https://api.anthropic.com/v1', apiKey: 'bad', model: 'claude-sonnet-4-6' },
      request: { contents: [{ role: 'user', parts: [{ text: 'hi' }] }] },
      onChunk: () => {},
      send: async () => Response.json(
        { type: 'error', error: { type: 'rate_limit_error', message: 'Too many requests' } },
        { status: 429 },
      ),
    }),
    err => err.status === 429 && /Too many requests/.test(err.message),
  );

  await assert.rejects(
    generateAnthropic({
      connection: { baseUrl: 'https://api.anthropic.com/v1', apiKey: 'k', model: 'claude-sonnet-4-6' },
      request: { contents: [{ role: 'user', parts: [{ text: 'hi' }] }] },
      onChunk: () => {},
      send: async () => sseStream([
        { type: 'message_start', message: { usage: { input_tokens: 10, output_tokens: 0 } } },
        { type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } },
      ]),
    }),
    err => err.code === 'overloaded_error' && /overloaded_error: Overloaded/.test(err.message),
  );

  // Premature stream termination without message_stop rejects.
  await assert.rejects(
    generateAnthropic({
      connection: { baseUrl: 'https://api.anthropic.com/v1', apiKey: 'k', model: 'claude-sonnet-4-6' },
      request: { contents: [{ role: 'user', parts: [{ text: 'hi' }] }] },
      onChunk: () => {},
      send: async () => sseStream([
        { type: 'message_start', message: { usage: { input_tokens: 10, output_tokens: 0 } } },
        { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
      ]),
    }),
    /ended before a finish event/,
  );

  // max_tokens and refusal map to MAX_TOKENS and SAFETY and omit partial tool calls.
  for (const [stopReason, expectedFinish] of [['max_tokens', 'MAX_TOKENS'], ['refusal', 'SAFETY']]) {
    const chunks = [];
    await generateAnthropic({
      connection: { baseUrl: 'https://api.anthropic.com/v1', apiKey: 'k', model: 'claude-sonnet-4-6' },
      request: { contents: [{ role: 'user', parts: [{ text: 'hi' }] }] },
      onChunk: chunk => chunks.push(chunk),
      send: async () => sseStream([
        { type: 'message_start', message: { usage: { input_tokens: 10, output_tokens: 0 } } },
        { type: 'content_block_start', index: 0, content_block: { type: 'tool_use', id: 't1', name: 'fn', input: {} } },
        { type: 'content_block_delta', index: 0, delta: { type: 'input_json_delta', partial_json: '{"a":' } },
        { type: 'message_delta', delta: { stop_reason: stopReason }, usage: { output_tokens: 5 } },
        { type: 'message_stop' },
      ]),
    });
    assert.equal(chunks.length, 1);
    assert.equal(chunks[0].candidates[0].finishReason, expectedFinish);
    assert.equal(chunks[0].candidates[0].content.parts.length, 0);
  }

  // Unsupported PDF attachment is rejected.
  assert.throws(
    () => requestFor(
      { model: 'claude-sonnet-4-6' },
      { contents: [{ role: 'user', parts: [{ inlineData: { mimeType: 'application/pdf', data: 'JVBERi0=' } }] }] },
    ),
    /does not support this message attachment/,
  );
});

test('reasoning.cjs recognizes Claude thinking families with clean effort options', () => {
  const expected = ['none', 'low', 'medium', 'high', 'max'];
  for (const model of [
    'claude-3-7-sonnet-20250219',
    'claude-3-7-sonnet-latest',
    'claude-sonnet-4-20250514',
    'claude-sonnet-4-5-20250929',
    'claude-sonnet-4-6',
    'claude-opus-4-20250514',
    'claude-opus-4-1-20250805',
    'claude-opus-4-6',
    'claude-haiku-4-5-20251001',
    'anthropic/claude-sonnet-4-6',
  ]) {
    assert.deepEqual(customEfforts(model), expected, `customEfforts(${model})`);
  }
  const variants = reasoningVariants({ model: 'claude-sonnet-4-6' });
  assert.deepEqual(variants.slice(1).map(v => v.effort), expected);
  // Older non-thinking Claude 3.5 should not claim thinking variants by default.
  assert.deepEqual(reasoningVariants({ model: 'claude-3-5-sonnet-20241022' }).slice(1), []);
});

test('customServices supports anthropic protocol for configure, fetchModels, generate, and testModel', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'regravity-anthropic-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const encryption = { encryptString: s => Buffer.from(s), decryptString: b => b.toString() };
  const requests = [];

  const send = async (url, options) => {
    requests.push({ url, headers: options.headers, body: options.body ? JSON.parse(options.body) : null });
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers['user-agent'], 'Regravity');
    assert.equal(options.headers['anthropic-version'], ANTHROPIC_VERSION);
    assert.equal(options.headers['x-api-key'], 'ant-secret-key');
    assert.equal(options.headers.authorization, undefined);

    if (url === 'https://api.anthropic.com/v1/models') {
      return Response.json({
        data: [
          { id: 'claude-sonnet-4-6', display_name: 'Claude Sonnet 4.6' },
          { id: 'claude-opus-4-6', display_name: 'Claude Opus 4.6' },
        ],
      });
    }

    assert.equal(url, 'https://api.anthropic.com/v1/messages');
    const body = JSON.parse(options.body);
    // Step 1 of testModel: simple chat check.
    if (!body.tools) {
      return sseStream([
        { type: 'message_start', message: { usage: { input_tokens: 10, output_tokens: 1 } } },
        { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
        { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'READY' } },
        { type: 'content_block_stop', index: 0 },
        { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 2 } },
        { type: 'message_stop' },
      ]);
    }
    // Step 2 of testModel: emit tool_use.
    const hasToolResult = body.messages.some(m => Array.isArray(m.content) && m.content.some(b => b.type === 'tool_result'));
    if (!hasToolResult) {
      return sseStream([
        { type: 'message_start', message: { usage: { input_tokens: 25, output_tokens: 1 } } },
        { type: 'content_block_start', index: 0, content_block: { type: 'tool_use', id: 'toolu_test_1', name: 'read_test_value', input: {} } },
        { type: 'content_block_stop', index: 0 },
        { type: 'message_delta', delta: { stop_reason: 'tool_use' }, usage: { output_tokens: 8 } },
        { type: 'message_stop' },
      ]);
    }
    // Step 3 of testModel: echo the returned value.
    const toolResult = body.messages.at(-1).content.find(b => b.type === 'tool_result');
    const returned = JSON.parse(toolResult.content).value;
    return sseStream([
      { type: 'message_start', message: { usage: { input_tokens: 40, output_tokens: 1 } } },
      { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
      { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: returned } },
      { type: 'content_block_stop', index: 0 },
      { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 6 } },
      { type: 'message_stop' },
    ]);
  };

  const store = customServices(dir, encryption, send);
  store.configure({
    name: 'Anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    protocol: 'anthropic',
    key: 'ant-secret-key',
  });
  const [svc] = store.list();
  assert.equal(svc.protocol, 'anthropic');
  assert.equal(svc.hasKey, true);

  await store.fetchModels(svc.id, []);
  // Reopen from disk to confirm read() accepts 'anthropic'.
  const reopened = customServices(dir, encryption, send);
  const [persisted] = reopened.list();
  assert.equal(persisted.protocol, 'anthropic');
  assert.deepEqual(persisted.models.map(m => m.model), ['claude-sonnet-4-6', 'claude-opus-4-6']);
  assert.deepEqual(persisted.models[0].reasoningEfforts, ['none', 'low', 'medium', 'high', 'max']);

  const tested = await testModel(reopened, persisted.models[0].id);
  assert.deepEqual(tested, { chat: true, tools: true });
  assert.equal(requests.length, 4);
  assert.equal(requests[0].url, 'https://api.anthropic.com/v1/models');
  assert.equal(requests[1].url, 'https://api.anthropic.com/v1/messages');
});

test('detectLocalServices probes loopback targets in parallel, filters invalid servers, and respects timeouts and aborts', async t => {
  assert.deepEqual(
    LOCAL_TARGETS.map(entry => ({ id: entry.id, baseUrl: entry.baseUrl })),
    [
      { id: 'ollama', baseUrl: 'http://127.0.0.1:11434/v1' },
      { id: 'lm-studio', baseUrl: 'http://127.0.0.1:1234/v1' },
      { id: 'llama-cpp', baseUrl: 'http://127.0.0.1:8080/v1' },
    ],
  );

  // Mock loopback server 1 (Ollama): valid models with duplicates and one invalid ID.
  const ollamaServer = http.createServer((req, res) => {
    if (req.url === '/v1/models' && req.method === 'GET') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({
        data: [
          { id: 'qwen2.5-coder:14b' },
          { id: 'qwen2.5-coder:14b' },
          { id: 'llama3.3:70b' },
          { id: 'bad model id' },
          { id: '' },
        ],
      }));
      return;
    }
    res.writeHead(404).end();
  });
  ollamaServer.listen(0, '127.0.0.1');
  await once(ollamaServer, 'listening');
  t.after(() => { ollamaServer.close(); ollamaServer.closeAllConnections(); });

  // Mock loopback server 2 (LM Studio): returns empty list -> must be ignored.
  const emptyServer = http.createServer((_req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ data: [] }));
  });
  emptyServer.listen(0, '127.0.0.1');
  await once(emptyServer, 'listening');
  t.after(() => { emptyServer.close(); emptyServer.closeAllConnections(); });

  // Mock loopback server 3 (llama.cpp): hangs -> must time out without throwing.
  const hangingServer = http.createServer(() => {});
  hangingServer.listen(0, '127.0.0.1');
  await once(hangingServer, 'listening');
  t.after(() => { hangingServer.close(); hangingServer.closeAllConnections(); });

  const portMap = new Map([
    ['11434', String(ollamaServer.address().port)],
    ['1234', String(emptyServer.address().port)],
    ['8080', String(hangingServer.address().port)],
  ]);
  const seenSignals = new Map();
  const redirectedSend = (url, init) => {
    const parsed = new URL(url);
    seenSignals.set(parsed.port, init?.signal);
    const mapped = portMap.get(parsed.port);
    if (mapped) parsed.port = mapped;
    return fetch(parsed.href, init);
  };

  // Use a generous timeout for real loopback fetch under loaded CI runners while still
  // proving the hanging target is aborted promptly without blocking healthy probes.
  const start = Date.now();
  const detected = await detectLocalServices(redirectedSend, undefined, { timeoutMs: 2500 });
  const elapsed = Date.now() - start;

  assert.deepEqual(detected, [{
    id: 'ollama',
    name: 'Ollama',
    baseUrl: 'http://127.0.0.1:11434/v1',
    protocol: 'chat',
    models: ['qwen2.5-coder:14b', 'llama3.3:70b'],
  }]);
  assert.equal(seenSignals.get('8080')?.aborted, true, 'Expected hanging loopback target to be aborted by timeout');
  assert.ok(elapsed < 10000, `Expected parallel timeout to finish promptly, took ${elapsed}ms`);

  // Aborted signal returns empty array immediately without calling send.
  const aborted = new AbortController();
  aborted.abort();
  let called = 0;
  const none = await detectLocalServices(async () => { called++; return Response.json({ data: [{ id: 'm' }] }); }, aborted.signal);
  assert.deepEqual(none, []);
  assert.equal(called, 0);

  // Unreachable/throwing send never rejects.
  const unreachable = await detectLocalServices(async () => { throw new Error('ECONNREFUSED'); });
  assert.deepEqual(unreachable, []);
});

test('requestFor automatically omits extended thinking on unsigned active tool_result continuations and re-enables on next user turn', () => {
  const baseTools = [{
    functionDeclarations: [{ name: 'read_file', description: 'Read', parameters: { type: 'object', properties: {} } }],
  }];

  // Mid-turn failover from Gemini/ChatGPT: active tool_result whose assistant tool_use lacks Anthropic thinking signature.
  const midToolFallback = requestFor(
    { model: 'claude-sonnet-4-6' },
    {
      tools: baseTools,
      generationConfig: { temperature: 0.3 },
      contents: [
        { role: 'user', parts: [{ text: 'Check config' }] },
        { role: 'model', parts: [{ functionCall: { id: 'call_gpt_1', name: 'read_file', args: {} } }] },
        { role: 'user', parts: [{ functionResponse: { id: 'call_gpt_1', name: 'read_file', response: { ok: true } } }] },
      ],
    },
    'high',
  );
  assert.equal(midToolFallback.thinking, undefined);
  assert.equal(midToolFallback.temperature, 0.3);

  // Subsequent fresh user message after that completed tool turn re-enables extended thinking normally.
  const nextUserTurn = requestFor(
    { model: 'claude-sonnet-4-6' },
    {
      tools: baseTools,
      contents: [
        { role: 'user', parts: [{ text: 'Check config' }] },
        { role: 'model', parts: [{ functionCall: { id: 'call_gpt_1', name: 'read_file', args: {} } }] },
        { role: 'user', parts: [{ functionResponse: { id: 'call_gpt_1', name: 'read_file', response: { ok: true } } }] },
        { role: 'model', parts: [{ text: 'Config looks valid.' }] },
        { role: 'user', parts: [{ text: 'Now design the refactor.' }] },
      ],
    },
    'high',
  );
  assert.deepEqual(nextUserTurn.thinking, { type: 'enabled', budget_tokens: 20480 });
});
