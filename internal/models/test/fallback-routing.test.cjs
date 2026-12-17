'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');

const {
  normalizeRoutingConfig,
  isRoutingActive,
  isRetryableStatus,
  isRetryableError,
  isCompatibleWithExternal,
  isToolContinuationTurn,
  executeWithFallback,
  parseTargetKey,
  formatTargetLabel,
  createCooldownTracker,
  parseRetryAfterMs,
} = require('../runtime/fallback.cjs');

const {
  classifySubtask,
  resolveSmartRoute,
  diagnoseSmartRouteSkip,
  READ_ONLY_TOOLS,
  RESEARCH_CORE_TOOLS,
  WRITE_OR_EXEC_TOOLS,
} = require('../runtime/smart-routing.cjs');

test('parseTargetKey and formatTargetLabel handle valid and invalid targets', () => {
  assert.deepEqual(parseTargetKey('chatgpt:gpt-5.4'), {
    key: 'chatgpt:gpt-5.4', provider: 'chatgpt', id: 'gpt-5.4', isExternal: true,
  });
  assert.deepEqual(parseTargetKey('custom:row-123'), {
    key: 'custom:row-123', provider: 'custom', id: 'row-123', isExternal: true,
  });
  assert.deepEqual(parseTargetKey('native:gemini-3-flash'), {
    key: 'native:gemini-3-flash', provider: 'native', id: 'gemini-3-flash', isExternal: false,
  });

  for (const invalid of ['', null, undefined, 42, 'gpt-5.4', 'chatgpt:', 'custom:', 'native:', 'openai:gpt-5', 'native:bad/id', 'chatgpt:has space', 'custom:bad\nid']) {
    assert.equal(parseTargetKey(invalid), null, `expected invalid key: ${String(invalid)}`);
  }

  assert.equal(formatTargetLabel('chatgpt:gpt-5.4'), 'ChatGPT: gpt-5.4');
  assert.equal(formatTargetLabel('native:gemini-3-flash'), 'Native: gemini-3-flash');
  assert.equal(formatTargetLabel('custom:' + 'a'.repeat(64)), 'Custom: aaaaaaaaaaaa');
  assert.equal(formatTargetLabel('custom:claude-relay', { 'custom:claude-relay': 'Claude Sonnet 4.6' }), 'Claude Sonnet 4.6');
  assert.equal(formatTargetLabel({ key: 'chatgpt:gpt-5.4', label: 'GPT-5.4 (Account 2)' }), 'GPT-5.4 (Account 2)');
});

test('normalizeRoutingConfig validates, deduplicates, caps at 8, and applies safe defaults', () => {
  const empty = normalizeRoutingConfig(null);
  assert.deepEqual(empty, {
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
  assert.deepEqual(normalizeRoutingConfig(['bad']), empty);

  const normalized = normalizeRoutingConfig({
    fallbackEnabled: true,
    rotateChatGPTAccounts: 'yes',
    fallbackChain: [
      '',
      'invalid:key',
      'chatgpt:gpt-5.4',
      'chatgpt:gpt-5.4',
      'custom:m1',
      'native:gemini-3-flash',
      'custom:m2',
      'custom:m3',
      'custom:m4',
      'custom:m5',
      'custom:m6',
      'custom:m7',
      'custom:m8',
    ],
    smartRoutingEnabled: true,
    researchRoute: 'native:gemini-3-flash',
    auxiliaryRoute: 'bogus:route',
    researchEffort: 'low',
    auxiliaryEffort: 'high',
  });

  assert.equal(normalized.fallbackEnabled, true);
  assert.equal(normalized.rotateChatGPTAccounts, false);
  assert.equal(normalized.fallbackChain.length, 8);
  assert.deepEqual(normalized.fallbackChain, [
    'chatgpt:gpt-5.4',
    'custom:m1',
    'native:gemini-3-flash',
    'custom:m2',
    'custom:m3',
    'custom:m4',
    'custom:m5',
    'custom:m6',
  ]);
  assert.equal(normalized.smartRoutingEnabled, true);
  assert.equal(normalized.researchRoute, 'native:gemini-3-flash');
  assert.equal(normalized.auxiliaryRoute, '');
  assert.equal(normalized.researchEffort, 'low');
  assert.equal(normalized.auxiliaryEffort, '');
  assert.equal(isRetryableStatus(402), true);
  assert.equal(isRetryableError(new Error('HTTP 402 Payment Required: insufficient balance')), true);
});

test('isRoutingActive reflects enabled fallback or smart routing rules', () => {
  assert.equal(isRoutingActive(null), false);
  assert.equal(isRoutingActive({ fallbackEnabled: true, fallbackChain: [] }), false);
  assert.equal(isRoutingActive({ fallbackEnabled: true, rotateChatGPTAccounts: true }), true);
  assert.equal(isRoutingActive({ fallbackEnabled: true, fallbackChain: ['native:gemini-3-flash'] }), true);
  assert.equal(isRoutingActive({ fallbackEnabled: true, fallbackChain: [], fallbackRules: [{ match: 'native:gemini-2.5-pro', chain: ['chatgpt:gpt-5.4'] }] }), true);
  assert.equal(isRoutingActive({ fallbackEnabled: false, fallbackChain: ['native:gemini-3-flash'] }), false);
  assert.equal(isRoutingActive({ smartRoutingEnabled: true, researchRoute: '', auxiliaryRoute: '' }), false);
  assert.equal(isRoutingActive({ smartRoutingEnabled: true, researchRoute: 'native:gemini-3-flash' }), true);
  assert.equal(isRoutingActive({ smartRoutingEnabled: true, auxiliaryRoute: 'custom:fast-model' }), true);
});

test('isRetryableStatus and isRetryableError classify transient, quota, client, and abort failures', () => {
  for (const status of [429, 500, 502, 503, 504, 529]) {
    assert.equal(isRetryableStatus(status), true, `status ${status} should be retryable`);
  }
  for (const status of [200, 400, 401, 403, 404, 422, null, undefined, '429']) {
    assert.equal(isRetryableStatus(status), false, `status ${status} should not be retryable`);
  }

  assert.equal(isRetryableError(Object.assign(new Error('HTTP 429'), { status: 429 })), true);
  assert.equal(isRetryableError(Object.assign(new Error('HTTP 529'), { status: 529 })), true);
  assert.equal(isRetryableError(Object.assign(new Error('HTTP 400'), { status: 400 })), false);
  assert.equal(isRetryableError(Object.assign(new Error('HTTP 401'), { status: 401 })), false);
  assert.equal(isRetryableError(Object.assign(new Error('HTTP 403'), { status: 403 })), false);
  assert.equal(isRetryableError(Object.assign(new Error('HTTP 404'), { status: 404 })), false);

  assert.equal(isRetryableError(new Error('RESOURCE_EXHAUSTED: quota exceeded')), true);
  assert.equal(isRetryableError(new Error('rate_limit_exceeded')), true);
  assert.equal(isRetryableError(new Error('overloaded_error: try again')), true);
  assert.equal(isRetryableError(new Error('insufficient_quota')), true);
  assert.equal(isRetryableError(Object.assign(new Error('fetch failed'), { cause: { code: 'ECONNRESET' } })), true);
  assert.equal(isRetryableError(Object.assign(new Error('connect failed'), { code: 'ETIMEDOUT' })), true);
  assert.equal(isRetryableError(Object.assign(new Error('Quota'), { diagnostic: { key: 'quota' } })), true);
  assert.equal(isRetryableError(new Error('Invalid prompt parameter: max 500 chars')), false);

  const abortErr = Object.assign(new Error('Aborted'), { name: 'AbortError' });
  assert.equal(isRetryableError(abortErr), false);

  const controller = new AbortController();
  controller.abort();
  assert.equal(isRetryableError(Object.assign(new Error('HTTP 429'), { status: 429 }), controller.signal), false);
});

test('isCompatibleWithExternal rejects Gemini-only features and allows normal text, images, and function tools', () => {
  assert.equal(isCompatibleWithExternal({
    generationConfig: { responseMimeType: 'text/plain' },
    toolConfig: { functionCallingConfig: { mode: 'AUTO' } },
    tools: [{ functionDeclarations: [{ name: 'read_file' }] }],
    contents: [
      { role: 'user', parts: [{ text: 'Look at this' }, { inlineData: { mimeType: 'image/png', data: 'iVBORw0KGgo=' } }] },
    ],
  }).ok, true);

  const jsonResp = isCompatibleWithExternal({
    generationConfig: { responseMimeType: 'application/json' },
    contents: [{ role: 'user', parts: [{ text: 'Return JSON' }] }],
  });
  assert.equal(jsonResp.ok, false);
  assert.match(jsonResp.reason, /responseMimeType/i);

  const searchTool = isCompatibleWithExternal({
    tools: [{ googleSearch: {} }],
    contents: [{ role: 'user', parts: [{ text: 'Search news' }] }],
  });
  assert.equal(searchTool.ok, false);

  const codeExecTool = isCompatibleWithExternal({
    tools: [{ codeExecution: {} }],
    contents: [{ role: 'user', parts: [{ text: 'Run python' }] }],
  });
  assert.equal(codeExecTool.ok, false);

  const pdfAttachment = isCompatibleWithExternal({
    contents: [{ role: 'user', parts: [{ inlineData: { mimeType: 'application/pdf', data: 'JVBERi0=' } }] }],
  });
  assert.equal(pdfAttachment.ok, false);
  assert.match(pdfAttachment.reason, /application\/pdf/i);

  const badMode = isCompatibleWithExternal({
    toolConfig: { functionCallingConfig: { mode: 'VALIDATED' } },
    contents: [{ role: 'user', parts: [{ text: 'Hi' }] }],
  });
  assert.equal(badMode.ok, false);
});

test('executeWithFallback: primary 429 fails over cleanly and prepends a single-line thought notice', async () => {
  const chunks = [];
  const fallbacks = [];
  const tried = [];

  const outcome = await executeWithFallback({
    primaryTarget: 'chatgpt:gpt-5.4',
    candidates: ['custom:claude-sonnet'],
    request: { contents: [{ role: 'user', parts: [{ text: 'Hello' }] }] },
    onChunk: chunk => { chunks.push(chunk); },
    onFallback: info => { fallbacks.push(info); },
    runTarget: async (target, emitChunk) => {
      tried.push(target);
      if (target === 'chatgpt:gpt-5.4') {
        throw Object.assign(new Error('HTTP 429: rate limit'), { status: 429 });
      }
      await emitChunk({ candidates: [{ index: 0, content: { role: 'model', parts: [{ text: 'Hello ' }] } }] });
      await emitChunk({ candidates: [{ index: 0, content: { role: 'model', parts: [{ text: 'world!' }] }, finishReason: 'STOP' }] });
      return { ok: true };
    },
  });

  assert.deepEqual(tried, ['chatgpt:gpt-5.4', 'custom:claude-sonnet']);
  assert.equal(outcome.fallbackUsed, true);
  assert.equal(outcome.target, 'custom:claude-sonnet');
  assert.equal(fallbacks.length, 1);
  assert.equal(fallbacks[0].from, 'chatgpt:gpt-5.4');
  assert.equal(fallbacks[0].to, 'custom:claude-sonnet');

  assert.equal(chunks.length, 3);
  const noticePart = chunks[0].candidates[0].content.parts[0];
  assert.equal(noticePart.thought, true);
  assert.equal(noticePart.text, '[Regravity Fallback] HTTP 429 → Custom: claude-sonnet\n\n');
  assert.equal(chunks[1].candidates[0].content.parts[0].text, 'Hello ');
  assert.equal(chunks[2].candidates[0].content.parts[0].text, 'world!');
});

test('executeWithFallback: multi-hop chain (primary 429 -> fallback1 503 -> fallback2 succeeds)', async () => {
  const chunks = [];
  const tried = [];

  const outcome = await executeWithFallback({
    primaryTarget: 'chatgpt:gpt-5.4',
    candidates: ['chatgpt:gpt-5.4', 'custom:relay-1', 'custom:relay-1', 'native:gemini-3-flash'],
    request: { contents: [{ role: 'user', parts: [{ text: 'Hi' }] }] },
    onChunk: chunk => { chunks.push(chunk); },
    runTarget: async (target, emitChunk) => {
      tried.push(target);
      if (target === 'chatgpt:gpt-5.4') throw Object.assign(new Error('HTTP 429'), { status: 429 });
      if (target === 'custom:relay-1') throw Object.assign(new Error('HTTP 503'), { status: 503 });
      await emitChunk({ candidates: [{ index: 0, content: { role: 'model', parts: [{ text: 'Recovered' }] }, finishReason: 'STOP' }] });
    },
  });

  assert.deepEqual(tried, ['chatgpt:gpt-5.4', 'custom:relay-1', 'native:gemini-3-flash']);
  assert.equal(outcome.fallbackUsed, true);
  assert.equal(outcome.target, 'native:gemini-3-flash');
  // Only one thought notice (for the candidate that actually streamed), never for failed relay-1.
  assert.equal(chunks.length, 2);
  assert.equal(chunks[0].candidates[0].content.parts[0].thought, true);
  assert.match(chunks[0].candidates[0].content.parts[0].text, /^\[Regravity Fallback\] HTTP 429 → Native: gemini-3-flash\n\n$/);
  assert.equal(chunks[1].candidates[0].content.parts[0].text, 'Recovered');
});

test('executeWithFallback: throws primary error with fallback failure details when all candidates fail', async () => {
  const primaryErr = Object.assign(new Error('HTTP 429: primary limited'), { status: 429 });
  let thrown;
  try {
    await executeWithFallback({
      primaryTarget: 'chatgpt:gpt-5.4',
      candidates: ['custom:relay-1', 'native:gemini-3-flash'],
      request: { contents: [{ role: 'user', parts: [{ text: 'Hi' }] }] },
      onChunk: () => {},
      runTarget: async target => {
        if (target === 'chatgpt:gpt-5.4') throw primaryErr;
        if (target === 'custom:relay-1') throw Object.assign(new Error('HTTP 503'), { status: 503 });
        throw Object.assign(new Error('HTTP 529'), { status: 529 });
      },
    });
  } catch (err) {
    thrown = err;
  }
  assert.equal(thrown, primaryErr);
  assert.equal(thrown.fallbackErrors.length, 2);
  assert.equal(thrown.fallbackErrors[0].target, 'custom:relay-1');
  assert.equal(thrown.fallbackErrors[1].target, 'native:gemini-3-flash');
});

test('executeWithFallback: mid-stream failure after chunk emitted NEVER fails over', async () => {
  const chunks = [];
  const tried = [];
  const midStreamErr = Object.assign(new Error('HTTP 503 mid-stream'), { status: 503 });

  await assert.rejects(
    executeWithFallback({
      primaryTarget: 'chatgpt:gpt-5.4',
      candidates: ['native:gemini-3-flash'],
      request: { contents: [{ role: 'user', parts: [{ text: 'Stream me' }] }] },
      onChunk: chunk => { chunks.push(chunk); },
      runTarget: async (target, emitChunk) => {
        tried.push(target);
        await emitChunk({ candidates: [{ index: 0, content: { role: 'model', parts: [{ text: 'Partial' }] } }] });
        throw midStreamErr;
      },
    }),
    err => err === midStreamErr
  );

  assert.deepEqual(tried, ['chatgpt:gpt-5.4']);
  assert.equal(chunks.length, 1);
});

test('executeWithFallback: non-retryable 400 does NOT fail over', async () => {
  const tried = [];
  const badRequest = Object.assign(new Error('HTTP 400: malformed request'), { status: 400 });

  await assert.rejects(
    executeWithFallback({
      primaryTarget: 'chatgpt:gpt-5.4',
      candidates: ['native:gemini-3-flash'],
      request: { contents: [{ role: 'user', parts: [{ text: 'Bad' }] }] },
      onChunk: () => {},
      runTarget: async target => {
        tried.push(target);
        throw badRequest;
      },
    }),
    err => err === badRequest
  );

  assert.deepEqual(tried, ['chatgpt:gpt-5.4']);
});

test('executeWithFallback: abort signal stops immediately without running fallbacks', async () => {
  const controller = new AbortController();
  const tried = [];

  await assert.rejects(
    executeWithFallback({
      primaryTarget: 'chatgpt:gpt-5.4',
      candidates: ['custom:relay-1', 'native:gemini-3-flash'],
      request: { contents: [{ role: 'user', parts: [{ text: 'Cancel me' }] }] },
      signal: controller.signal,
      onChunk: () => {},
      runTarget: async target => {
        tried.push(target);
        controller.abort();
        throw Object.assign(new Error('Aborted'), { name: 'AbortError' });
      },
    }),
    err => err.name === 'AbortError'
  );

  assert.deepEqual(tried, ['chatgpt:gpt-5.4']);
});

test('executeWithFallback: skips incompatible external candidate cleanly and uses compatible native candidate', async () => {
  const tried = [];
  const chunks = [];

  const outcome = await executeWithFallback({
    primaryTarget: 'native:gemini-2.5-pro',
    candidates: ['chatgpt:gpt-5.4', 'custom:relay-1', 'native:gemini-3-flash'],
    request: {
      generationConfig: { responseMimeType: 'application/json' },
      contents: [{ role: 'user', parts: [{ text: 'Return JSON' }] }],
    },
    onChunk: chunk => { chunks.push(chunk); },
    runTarget: async (target, emitChunk) => {
      tried.push(target);
      if (target === 'native:gemini-2.5-pro') throw Object.assign(new Error('HTTP 429'), { status: 429 });
      await emitChunk({ candidates: [{ index: 0, content: { role: 'model', parts: [{ text: '{"ok":true}' }] }, finishReason: 'STOP' }] });
    },
  });

  assert.deepEqual(tried, ['native:gemini-2.5-pro', 'native:gemini-3-flash']);
  assert.equal(outcome.target, 'native:gemini-3-flash');
  assert.equal(chunks.length, 2);
});

test('executeWithFallback: supports object targets for ChatGPT account rotation', async () => {
  const tried = [];
  const chunks = [];
  const primary = { key: 'chatgpt:gpt-5.4', accountId: 'acct-1', label: 'GPT-5.4 (acct-1)' };
  const backup = { key: 'chatgpt:gpt-5.4', accountId: 'acct-2', label: 'GPT-5.4 (acct-2)' };

  const outcome = await executeWithFallback({
    primaryTarget: primary,
    candidates: [primary, backup],
    request: { contents: [{ role: 'user', parts: [{ text: 'Hi' }] }] },
    onChunk: chunk => { chunks.push(chunk); },
    runTarget: async (target, emitChunk) => {
      tried.push(target.accountId);
      if (target.accountId === 'acct-1') throw Object.assign(new Error('HTTP 429'), { status: 429 });
      await emitChunk({ candidates: [{ index: 0, content: { role: 'model', parts: [{ text: 'OK' }] } }] });
    },
  });

  assert.deepEqual(tried, ['acct-1', 'acct-2']);
  assert.equal(outcome.target, backup);
  assert.equal(chunks[0].candidates[0].content.parts[0].text, '[Regravity Fallback] HTTP 429 → GPT-5.4 (acct-2)\n\n');
});

test('classifySubtask and resolveSmartRoute: read-only research subagent vs main agent with write/exec tools', () => {
  assert.ok(READ_ONLY_TOOLS.has('read_file'));
  assert.ok(READ_ONLY_TOOLS.has('grep_search'));
  assert.ok(WRITE_OR_EXEC_TOOLS.has('edit_file'));
  assert.ok(WRITE_OR_EXEC_TOOLS.has('run_command'));

  const researchEnvelope = {
    requestType: 'agent',
    request: {
      tools: [{
        functionDeclarations: [
          { name: 'read_file' },
          { name: 'grep_search' },
          { name: 'find_by_name' },
          { name: 'list_dir' },
        ],
      }],
      contents: [{ role: 'user', parts: [{ text: 'Find where fallback is wired' }] }],
    },
  };
  assert.equal(classifySubtask(researchEnvelope), 'research');

  const cfg = {
    smartRoutingEnabled: true,
    researchRoute: 'native:gemini-3-flash',
    auxiliaryRoute: 'custom:mini-model',
  };
  assert.equal(resolveSmartRoute(researchEnvelope, cfg), 'native:gemini-3-flash');
  assert.equal(resolveSmartRoute(researchEnvelope, { ...cfg, smartRoutingEnabled: false }), '');

  const mainAgentEnvelope = {
    requestType: 'agent',
    request: {
      tools: [{
        functionDeclarations: [
          { name: 'read_file' },
          { name: 'grep_search' },
          { name: 'edit_file' },
          { name: 'run_command' },
        ],
      }],
      contents: [{ role: 'user', parts: [{ text: 'Fix the bug' }] }],
    },
  };
  assert.equal(classifySubtask(mainAgentEnvelope), 'main');
  assert.equal(resolveSmartRoute(mainAgentEnvelope, cfg), '');

  const browserAgentEnvelope = {
    request: {
      tools: [{ functionDeclarations: [{ name: 'read_file' }, { name: 'browser_click' }] }],
      contents: [{ role: 'user', parts: [{ text: 'Click button' }] }],
    },
  };
  assert.equal(classifySubtask(browserAgentEnvelope), 'main');

  const unknownToolFixture = {
    request: {
      tools: [{ functionDeclarations: [{ name: 'get_weather' }] }],
      contents: [{ role: 'user', parts: [{ text: 'Weather?' }] }],
    },
  };
  assert.equal(classifySubtask(unknownToolFixture), 'main');

  const nonCoreReadOnlyFixture = {
    request: {
      tools: [{ functionDeclarations: [{ name: 'list_resources' }] }],
      contents: [{ role: 'user', parts: [{ text: 'List MCP resources' }] }],
    },
  };
  assert.equal(classifySubtask(nonCoreReadOnlyFixture), 'main');

  // Cache-safe guard: history with prior write/exec tool call must stay on main.
  const midTurnAfterEditEnvelope = {
    request: {
      tools: [{ functionDeclarations: [{ name: 'read_file' }, { name: 'grep_search' }] }],
      contents: [
        { role: 'user', parts: [{ text: 'Edit and check' }] },
        { role: 'model', parts: [{ functionCall: { name: 'edit_file', args: {} } }] },
        { role: 'user', parts: [{ functionResponse: { name: 'edit_file', response: { ok: true } } }] },
      ],
    },
  };
  assert.equal(classifySubtask(midTurnAfterEditEnvelope), 'main');
});

test('classifySubtask and resolveSmartRoute: auxiliary helpers vs ordinary text-only chat and JSON compatibility', () => {
  const cfg = {
    smartRoutingEnabled: true,
    researchRoute: 'native:gemini-3-flash',
    auxiliaryRoute: 'custom:fast-helper',
  };

  const titleByType = {
    requestType: 'title_generation',
    request: {
      contents: [{ role: 'user', parts: [{ text: 'User asked about fallback routing' }] }],
    },
  };
  assert.equal(classifySubtask(titleByType), 'auxiliary');
  assert.equal(resolveSmartRoute(titleByType, cfg), 'custom:fast-helper');

  const summaryBySystem = {
    request: {
      systemInstruction: { parts: [{ text: 'You are a helper. Summarize the preceding conversation history concisely.' }] },
      contents: [{ role: 'user', parts: [{ text: 'Transcript...' }] }],
    },
  };
  assert.equal(classifySubtask(summaryBySystem), 'auxiliary');
  assert.equal(resolveSmartRoute(summaryBySystem, cfg), 'custom:fast-helper');

  const commitBySystem = {
    request: {
      systemInstruction: { parts: [{ text: 'Write a concise conventional git commit message for the diff.' }] },
      contents: [{ role: 'user', parts: [{ text: 'diff --git ...' }] }],
    },
  };
  assert.equal(classifySubtask(commitBySystem), 'auxiliary');

  // Ordinary text-only user chat MUST stay 'main', even if user asks to summarize or make a title.
  const ordinaryUserChat = {
    request: {
      systemInstruction: { parts: [{ text: 'You are a helpful coding assistant.' }] },
      contents: [{ role: 'user', parts: [{ text: 'Generate a title and summarize this blog post for me.' }] }],
    },
  };
  assert.equal(classifySubtask(ordinaryUserChat), 'main');
  assert.equal(resolveSmartRoute(ordinaryUserChat, cfg), '');

  const plainUserChat = {
    request: {
      contents: [{ role: 'user', parts: [{ text: 'Explain how TCP congestion control works.' }] }],
    },
  };
  assert.equal(classifySubtask(plainUserChat), 'main');
  assert.equal(resolveSmartRoute(plainUserChat, cfg), '');

  // Multi-turn chat (> 2 contents) never routes as auxiliary.
  const multiTurn = {
    requestType: 'summary',
    request: {
      contents: [
        { role: 'user', parts: [{ text: 'Hi' }] },
        { role: 'model', parts: [{ text: 'Hello' }] },
        { role: 'user', parts: [{ text: 'Continue' }] },
      ],
    },
  };
  assert.equal(classifySubtask(multiTurn), 'main');

  // Incompatible JSON auxiliary request skips external route cleanly, but allows native route.
  const jsonAuxiliary = {
    requestType: 'title_generation',
    request: {
      generationConfig: { responseMimeType: 'application/json' },
      contents: [{ role: 'user', parts: [{ text: 'Conversation snippet' }] }],
    },
  };
  assert.equal(classifySubtask(jsonAuxiliary), 'auxiliary');
  assert.equal(resolveSmartRoute(jsonAuxiliary, cfg), '');
  assert.equal(resolveSmartRoute(jsonAuxiliary, { ...cfg, auxiliaryRoute: 'native:gemini-3-flash' }), 'native:gemini-3-flash');
});

test('classifySubtask matches Antigravity research subagents that include send_message and update_focus', () => {
  const realResearchSubagent = {
    request: {
      tools: [{
        functionDeclarations: [
          { name: 'read_file' },
          { name: 'grep_search' },
          { name: 'find_by_name' },
          { name: 'send_message' },
          { name: 'update_focus' },
        ],
      }],
      contents: [{ role: 'user', parts: [{ text: 'Find all usages of startBridge in the repo.' }] }],
    },
  };
  assert.equal(classifySubtask(realResearchSubagent), 'research');

  // Messaging-only agent without any read/search core tool must stay 'main'.
  const messagingOnly = {
    request: {
      tools: [{ functionDeclarations: [{ name: 'send_message' }, { name: 'update_focus' }] }],
      contents: [{ role: 'user', parts: [{ text: 'Ping the worker.' }] }],
    },
  };
  assert.equal(classifySubtask(messagingOnly), 'main');

  // Antigravity 2.40+ sandboxed `research` subagent declares run_command/manage_task/schedule/MCP tools
  // alongside send_message + read_file, while omitting all file-write and orchestration tools.
  const sandboxedResearch240 = {
    request: {
      tools: [{
        functionDeclarations: [
          { name: 'read_file' },
          { name: 'run_command' },
          { name: 'manage_task' },
          { name: 'search_web' },
          { name: 'schedule' },
          { name: 'call_mcp_tool' },
          { name: 'list_resources' },
          { name: 'read_resource' },
          { name: 'send_message' },
          { name: 'mcp_gemini-api_gemini-api-docs_gemini_search_docs' },
        ],
      }],
      contents: [
        { role: 'user', parts: [{ text: 'Inspect VERSION' }] },
        { role: 'model', parts: [{ functionCall: { name: 'run_command', args: { CommandLine: 'git status' } } }] },
      ],
    },
  };
  assert.equal(classifySubtask(sandboxedResearch240), 'research');

  // A write-enabled subagent (EnableWriteTools: true) declaring edit_file/write_file must stay 'main'.
  const writeSubagent = {
    request: {
      tools: [{
        functionDeclarations: [
          { name: 'read_file' },
          { name: 'edit_file' },
          { name: 'run_command' },
          { name: 'send_message' },
        ],
      }],
    },
  };
  assert.equal(classifySubtask(writeSubagent), 'main');
});

test('normalizeRoutingConfig validates fallbackRules and CooldownTracker skips cooling primary when healthy fallback exists', async () => {
  const cfg = normalizeRoutingConfig({
    fallbackEnabled: true,
    fallbackRules: [
      { match: 'native:gemini-2.5-pro', chain: ['native:gemini-2.5-pro', 'chatgpt:gpt-5.4', 'chatgpt:gpt-5.4', 'custom:claude-1'] },
      { match: 'native:gemini-2.5-pro', chain: ['custom:ignored-dup'] },
      { match: 'native:empty-rule', chain: [] },
      { match: 'bad:key', chain: ['chatgpt:gpt-5.4'] },
    ],
  });
  assert.deepEqual(cfg.fallbackRules, [
    { match: 'native:gemini-2.5-pro', chain: ['chatgpt:gpt-5.4', 'custom:claude-1'] },
  ]);

  let now = 1_000_000;
  const tracker = createCooldownTracker({ now: () => now, baseMs: 60_000, maxMs: 300_000 });
  assert.equal(parseRetryAfterMs({ retryAfter: '45' }, now), 45_000);
  assert.equal(parseRetryAfterMs({ retryAfter: '5' }, now), 15_000);

  const calls = [];
  const skipped = [];
  // 1st call: primary fails with 429 + Retry-After 90s -> enters cooldown, falls back to backup.
  await executeWithFallback({
    primaryTarget: 'native:gemini-2.5-pro',
    candidates: ['chatgpt:gpt-5.4'],
    request: {},
    cooldowns: tracker,
    onChunk: async () => {},
    onCooldownSkip: ev => skipped.push(ev),
    runTarget: async (target, emit) => {
      calls.push(target);
      if (target === 'native:gemini-2.5-pro') throw Object.assign(new Error('HTTP 429'), { status: 429, retryAfter: '90' });
      await emit({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] });
    },
  });
  assert.deepEqual(calls, ['native:gemini-2.5-pro', 'chatgpt:gpt-5.4']);
  assert.equal(tracker.isCoolingDown('native:gemini-2.5-pro'), true);
  assert.equal(tracker.list()[0].remainingMs, 90_000);

  // 2nd call during cooldown: primary is skipped completely!
  calls.length = 0;
  await executeWithFallback({
    primaryTarget: 'native:gemini-2.5-pro',
    candidates: ['chatgpt:gpt-5.4'],
    request: {},
    cooldowns: tracker,
    onChunk: async () => {},
    onCooldownSkip: ev => skipped.push(ev),
    runTarget: async (target, emit) => {
      calls.push(target);
      await emit({ candidates: [{ content: { parts: [{ text: 'fast-skip' }] } }] });
    },
  });
  assert.deepEqual(calls, ['chatgpt:gpt-5.4']);
  assert.equal(skipped.length, 1);

  // Clearing cooldown restores primary probing immediately.
  tracker.clear('native:gemini-2.5-pro');
  calls.length = 0;
  await executeWithFallback({
    primaryTarget: 'native:gemini-2.5-pro',
    candidates: ['chatgpt:gpt-5.4'],
    request: {},
    cooldowns: tracker,
    onChunk: async () => {},
    runTarget: async (target, emit) => {
      calls.push(target);
      await emit({ candidates: [{ content: { parts: [{ text: 'back-to-primary' }] } }] });
    },
  });
  assert.deepEqual(calls, ['native:gemini-2.5-pro']);
});

test('executeWithFallback: non-retryable candidate error (400/401) falls through to later candidates and records telemetry only on actual takeover', async () => {
  const tried = [];
  const fallbacks = [];
  const tracker = createCooldownTracker({ baseMs: 60_000 });

  // Case 1: primary 429 -> candidate 1 fails with HTTP 400 (e.g. cross-family signature) -> candidate 2 fails with 401 -> candidate 3 succeeds.
  const outcome = await executeWithFallback({
    primaryTarget: 'native:claude-sonnet-4-6',
    candidates: ['native:gemini-2.5-pro', 'custom:expired-key', 'chatgpt:gpt-5.4'],
    request: { contents: [{ role: 'user', parts: [{ text: 'Continue' }] }] },
    cooldowns: tracker,
    onChunk: async () => {},
    onFallback: ev => fallbacks.push(ev),
    runTarget: async (target, emit) => {
      tried.push(target);
      if (target === 'native:claude-sonnet-4-6') throw Object.assign(new Error('HTTP 429'), { status: 429 });
      if (target === 'native:gemini-2.5-pro') throw Object.assign(new Error('HTTP 400: invalid signature'), { status: 400 });
      if (target === 'custom:expired-key') throw Object.assign(new Error('HTTP 401: bad key'), { status: 401 });
      await emit({ candidates: [{ content: { parts: [{ text: 'Rescued by GPT!' }] } }] });
    },
  });

  assert.deepEqual(tried, ['native:claude-sonnet-4-6', 'native:gemini-2.5-pro', 'custom:expired-key', 'chatgpt:gpt-5.4']);
  assert.equal(outcome.target, 'chatgpt:gpt-5.4');
  // Non-retryable 400/401 candidates must NOT enter transient cooldowns, while 429 primary MUST.
  assert.equal(tracker.isCoolingDown('native:claude-sonnet-4-6'), true);
  assert.equal(tracker.isCoolingDown('native:gemini-2.5-pro'), false);
  assert.equal(tracker.isCoolingDown('custom:expired-key'), false);
  // Telemetry records ONLY the 1 candidate that actually took over, with primary's HTTP 429 reason!
  assert.equal(fallbacks.length, 1);
  assert.equal(fallbacks[0].from, 'native:claude-sonnet-4-6');
  assert.equal(fallbacks[0].to, 'chatgpt:gpt-5.4');
  assert.equal(fallbacks[0].error.status, 429);

  // Case 2: when ALL fallback candidates fail, zero false-positive onFallback events are emitted.
  fallbacks.length = 0;
  await assert.rejects(
    executeWithFallback({
      primaryTarget: 'chatgpt:gpt-5.4',
      candidates: ['custom:down-1', 'custom:down-2'],
      request: { contents: [{ role: 'user', parts: [{ text: 'All down' }] }] },
      onChunk: async () => {},
      onFallback: ev => fallbacks.push(ev),
      runTarget: async target => {
        if (target === 'chatgpt:gpt-5.4') throw Object.assign(new Error('HTTP 429'), { status: 429 });
        throw Object.assign(new Error('HTTP 503'), { status: 503 });
      },
    }),
    err => err.status === 429 && err.fallbackErrors.length === 2
  );
  assert.equal(fallbacks.length, 0);
});

test('RESEARCH_CORE_TOOLS synonyms and diagnoseSmartRouteSkip near-miss redaction', () => {
  for (const synonym of ['view_file_content', 'list_code_definitions', 'grep_files', 'find_in_files']) {
    assert.ok(RESEARCH_CORE_TOOLS.has(synonym), `missing core synonym: ${synonym}`);
    assert.equal(classifySubtask({
      request: {
        tools: [{ functionDeclarations: [{ name: synonym }, { name: 'send_message' }] }],
        contents: [{ role: 'user', parts: [{ text: 'Search codebase' }] }],
      },
    }), 'research');
  }

  const cfg = {
    smartRoutingEnabled: true,
    researchRoute: 'native:gemini-2.5-flash',
    auxiliaryRoute: 'native:gemini-2.5-flash',
  };

  // Normal coding turn with edit_file/run_command must NOT emit skip diagnostics.
  assert.equal(diagnoseSmartRouteSkip({
    request: {
      tools: [{ functionDeclarations: [{ name: 'read_file' }, { name: 'edit_file' }, { name: 'run_command' }] }],
      contents: [{ role: 'user', parts: [{ text: 'Edit file' }] }],
    },
  }, cfg), null);

  // Read-only research near-miss blocked by an unlisted non-write tool reports sanitized tool name.
  assert.deepEqual(diagnoseSmartRouteSkip({
    request: {
      tools: [{ functionDeclarations: [{ name: 'read_file' }, { name: 'future_readonly_symbol_probe' }] }],
      contents: [{ role: 'user', parts: [{ text: 'Inspect symbols' }] }],
    },
  }, cfg), { count: 2, tag: 'tool:future_readonly_symbol_probe' });

  // MCP tool names are redacted to 'tool:mcp' so server names never leak.
  assert.deepEqual(diagnoseSmartRouteSkip({
    request: {
      tools: [{ functionDeclarations: [{ name: 'read_file' }, { name: 'mcp_private_corp_lookup' }] }],
      contents: [{ role: 'user', parts: [{ text: 'Inspect' }] }],
    },
  }, cfg), { count: 2, tag: 'tool:mcp' });

  // Tool-less short call with an unfamiliar requestType reports sanitized type tag.
  assert.deepEqual(diagnoseSmartRouteSkip({
    requestType: 'topic_label_v2',
    request: { contents: [{ role: 'user', parts: [{ text: 'Hello' }] }] },
  }, cfg), { count: 0, tag: 'type:topic_label_v2' });
});

test('executeWithFallback: fallbackOnAnyPrimaryError does NOT cool down primary on non-retryable 400', async () => {
  const cooldowns = createCooldownTracker();
  const tried = [];
  const outcome = await executeWithFallback({
    primaryTarget: 'custom:cheap-research',
    candidates: ['native:gemini-4-neon'],
    request: { contents: [{ role: 'user', parts: [{ text: 'Inspect' }] }] },
    cooldowns,
    fallbackOnAnyPrimaryError: true,
    onChunk: () => {},
    runTarget: async target => {
      tried.push(target);
      if (target === 'custom:cheap-research') {
        throw Object.assign(new Error('HTTP 400: unsupported tool schema'), { status: 400 });
      }
      return 'ok';
    },
  });
  assert.deepEqual(tried, ['custom:cheap-research', 'native:gemini-4-neon']);
  assert.equal(outcome.fallbackUsed, true);
  assert.equal(cooldowns.isCoolingDown('custom:cheap-research'), false);
});

test('executeWithFallback: suppresses repeated notice during cooldown-skip tool continuations but keeps it on fresh user turns and cascades', async () => {
  const toolTurnReq = {
    contents: [
      { role: 'user', parts: [{ text: 'Audit changes' }] },
      { role: 'model', parts: [{ functionCall: { name: 'run_command', args: {} } }] },
      { role: 'user', parts: [{ functionResponse: { name: 'run_command', response: { output: 'ok' } } }] },
    ],
  };
  const freshUserReq = {
    contents: [
      ...toolTurnReq.contents,
      { role: 'model', parts: [{ text: 'Done.' }] },
      { role: 'user', parts: [{ text: 'Now check tests' }] },
    ],
  };
  const toolTurnWithQueuedUserText = {
    contents: [
      { role: 'user', parts: [{ functionResponse: { name: 'run_command', response: { output: 'ok' } } }, { text: 'Switch plan' }] },
    ],
  };
  assert.equal(isToolContinuationTurn(toolTurnReq), true);
  assert.equal(isToolContinuationTurn(freshUserReq), false);
  assert.equal(isToolContinuationTurn(toolTurnWithQueuedUserText), false);

  const cooldowns = createCooldownTracker();
  const labels = { 'native:claude-opus': 'Claude Opus', 'custom:deepseek': 'DeepSeek Flash', 'custom:backup2': 'Backup 2' };

  // 1) Initial 429 during a tool continuation MUST emit the takeover notice.
  const firstChunks = [];
  await executeWithFallback({
    primaryTarget: 'native:claude-opus',
    candidates: ['custom:deepseek', 'custom:backup2'],
    request: toolTurnReq,
    cooldowns,
    labelLookup: labels,
    onChunk: chunk => firstChunks.push(chunk),
    runTarget: async (target, emit) => {
      if (target === 'native:claude-opus') throw Object.assign(new Error('HTTP 429'), { status: 429 });
      await emit({ candidates: [{ index: 0, content: { role: 'model', parts: [{ text: 'Step 1' }] } }] });
    },
  });
  assert.equal(firstChunks.length, 2);
  assert.equal(firstChunks[0].candidates[0].content.parts[0].text, '[Regravity Fallback] HTTP 429 → DeepSeek Flash\n\n');

  // 2) Subsequent tool continuation while primary is cooling down MUST NOT repeat the notice.
  const contChunks = [];
  let skipCalled = 0;
  await executeWithFallback({
    primaryTarget: 'native:claude-opus',
    candidates: ['custom:deepseek', 'custom:backup2'],
    request: toolTurnReq,
    cooldowns,
    labelLookup: labels,
    onCooldownSkip: () => { skipCalled += 1; },
    onChunk: chunk => contChunks.push(chunk),
    runTarget: async (_target, emit) => {
      await emit({ candidates: [{ index: 0, content: { role: 'model', parts: [{ functionCall: { name: 'read_file', args: {} } }] } }] });
    },
  });
  assert.equal(skipCalled, 1);
  assert.equal(contChunks.length, 1);
  assert.equal(contChunks[0].candidates[0].content.parts[0].thought, undefined);

  // 3) A fresh user turn while primary is still cooling down MUST emit the cooldown notice once.
  const freshChunks = [];
  await executeWithFallback({
    primaryTarget: 'native:claude-opus',
    candidates: ['custom:deepseek', 'custom:backup2'],
    request: freshUserReq,
    cooldowns,
    labelLookup: labels,
    onChunk: chunk => freshChunks.push(chunk),
    runTarget: async (_target, emit) => {
      await emit({ candidates: [{ index: 0, content: { role: 'model', parts: [{ text: 'Step 3' }] } }] });
    },
  });
  assert.equal(freshChunks.length, 2);
  assert.equal(freshChunks[0].candidates[0].content.parts[0].text, '[Regravity Fallback] cooldown (HTTP 429) → DeepSeek Flash\n\n');

  // 4) If the first healthy fallback fails mid-cooldown and cascades to a second candidate, MUST emit notice even on a tool turn.
  const cascadeChunks = [];
  await executeWithFallback({
    primaryTarget: 'native:claude-opus',
    candidates: ['custom:deepseek', 'custom:backup2'],
    request: toolTurnReq,
    cooldowns,
    labelLookup: labels,
    onChunk: chunk => cascadeChunks.push(chunk),
    runTarget: async (target, emit) => {
      if (target === 'custom:deepseek') throw Object.assign(new Error('HTTP 503'), { status: 503 });
      await emit({ candidates: [{ index: 0, content: { role: 'model', parts: [{ text: 'Step 4' }] } }] });
    },
  });
  assert.equal(cascadeChunks.length, 2);
  assert.equal(cascadeChunks[0].candidates[0].content.parts[0].text, '[Regravity Fallback] cooldown (HTTP 429) → Backup 2\n\n');
});

test('SlotTable.assign reclaims stale slots when pool is exhausted while keeping active slots stable', () => {
  const { SlotTable } = require('../runtime/vendor/native-models.cjs');
  const table = new SlotTable();
  const initialIds = Array.from({ length: 451 }, (_, i) => `regravity-custom-old-${i}`);
  const first = table.assign(initialIds, []);
  assert.equal(Object.keys(first).length, 451);

  // Keep 1 active model, replace the rest with new models: stale slots must be reclaimed instead of throwing slots_full.
  const nextIds = ['regravity-custom-old-0', 'regravity-custom-new-1', 'regravity-custom-new-2'];
  const second = table.assign(nextIds, []);
  assert.equal(second['regravity-custom-old-0'], first['regravity-custom-old-0']);
  assert.ok(second['regravity-custom-new-1'] >= 1200 && second['regravity-custom-new-1'] <= 1650);
  assert.ok(second['regravity-custom-new-2'] >= 1200 && second['regravity-custom-new-2'] <= 1650);
  assert.notEqual(second['regravity-custom-new-1'], second['regravity-custom-new-2']);
});

test('httpError preserves Retry-After and Chat Completions SSE error preserves retryable status/code', async () => {
  const { httpError } = require('../runtime/vendor/provider-wire.cjs');
  const { generateChat } = require('../runtime/vendor/chat-completions.cjs');

  const fakeResp = {
    status: 429,
    headers: new Headers({ 'retry-after': '45' }),
    text: async () => JSON.stringify({ error: { message: 'Slow down' } }),
  };
  const err = await httpError(fakeResp);
  assert.equal(err.status, 429);
  assert.equal(err.retryAfter, '45');
  assert.equal(isRetryableError(err), true);

  const sseBody = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode('data: {"error":{"code":429,"type":"rate_limit_exceeded","message":"Upstream overloaded"}}\n\n'));
      controller.close();
    },
  });
  await assert.rejects(
    generateChat({
      connection: { apiKey: 'sk-test', baseUrl: 'https://api.example.com/v1', model: 'gpt-test' },
      request: { contents: [{ role: 'user', parts: [{ text: 'hi' }] }] },
      onChunk: async () => {},
      send: async () => new Response(sseBody, { status: 200, headers: { 'content-type': 'text/event-stream' } }),
    }),
    streamErr => {
      assert.equal(streamErr.status, 429);
      assert.equal(streamErr.code, 'rate_limit_exceeded');
      assert.equal(isRetryableError(streamErr), true);
      return true;
    },
  );

  assert.equal(isRetryableError(Object.assign(new Error('Anthropic error'), { code: 'api_error' })), true);
  assert.equal(isRetryableError(Object.assign(new Error('OpenAI error'), { code: 'server_error' })), true);
});
