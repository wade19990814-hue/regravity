'use strict';

const { randomUUID } = require('node:crypto');
const {
  normalizeBaseUrl,
  toolsFor,
  sseData,
  responseChunk,
  usageMetadata,
  httpError,
  validateRequest,
  parseToolArgs,
} = require('./provider-wire.cjs');

const ANTHROPIC_VERSION = '2023-06-01';
const SIGNATURE_PREFIX = 'agy-anthropic-thinking-v1:';
const DEFAULT_MAX_TOKENS = 16384;
const THINKING_BUDGETS = Object.freeze({
  low: 4096,
  medium: 10240,
  high: 20480,
  xhigh: 32768,
  max: 32768,
});

function positiveInt(value) {
  return Number.isSafeInteger(value) && value > 0 ? value : undefined;
}

function encodeThinkingSignature(blocks) {
  if (!blocks.length) return undefined;
  return Buffer.from(SIGNATURE_PREFIX + JSON.stringify(blocks)).toString('base64');
}

function decodeThinkingSignature(signature) {
  if (typeof signature !== 'string' || !signature) return undefined;
  let decoded;
  try {
    decoded = Buffer.from(signature, 'base64').toString('utf8');
  } catch {
    return undefined;
  }
  if (!decoded.startsWith(SIGNATURE_PREFIX)) return undefined;
  let parsed;
  try {
    parsed = JSON.parse(decoded.slice(SIGNATURE_PREFIX.length));
  } catch {
    throw new Error('The conversation contains invalid Anthropic thinking signature');
  }
  if (!Array.isArray(parsed)) {
    throw new Error('The conversation contains invalid Anthropic thinking signature');
  }
  for (const block of parsed) {
    if (block?.type === 'thinking' && typeof block.thinking === 'string' && typeof block.signature === 'string' && block.signature) {
      continue;
    }
    if (block?.type === 'redacted_thinking' && typeof block.data === 'string' && block.data) {
      continue;
    }
    throw new Error('The conversation contains invalid Anthropic thinking signature');
  }
  return parsed;
}

function isThinkingBlock(block) {
  return block?.type === 'thinking' || block?.type === 'redacted_thinking';
}

function contentBlockFor(part) {
  if (typeof part.text === 'string') {
    return part.text ? { type: 'text', text: part.text } : null;
  }
  if (part.inlineData?.mimeType?.startsWith('image/') && typeof part.inlineData.data === 'string') {
    return {
      type: 'image',
      source: {
        type: 'base64',
        media_type: part.inlineData.mimeType,
        data: part.inlineData.data,
      },
    };
  }
  throw new Error('The selected provider does not support this message attachment');
}

function systemFor(request) {
  if (!request.systemInstruction?.parts?.length) return undefined;
  const blocks = [];
  for (const part of request.systemInstruction.parts) {
    if (typeof part.text !== 'string') {
      throw new Error('System instructions must contain text');
    }
    if (part.text) blocks.push({ type: 'text', text: part.text });
  }
  if (!blocks.length) return undefined;
  blocks[blocks.length - 1].cache_control = { type: 'ephemeral' };
  return blocks;
}

function toolResultBlockFor(callId, result) {
  const value = result.response;
  const text = typeof value === 'string' ? value : JSON.stringify(value ?? {});
  if (result.parts?.length) {
    const content = [];
    if (text) content.push({ type: 'text', text });
    for (const part of result.parts) {
      const block = contentBlockFor(part);
      if (block) content.push(block);
    }
    return { type: 'tool_result', tool_use_id: callId, content: content.length ? content : '' };
  }
  return { type: 'tool_result', tool_use_id: callId, content: text };
}

function messagesForAnthropic(request) {
  const messages = [];
  const pendingCalls = [];
  const pendingToolResults = [];
  const pendingUserBlocks = [];
  let callNumber = 0;

  function pushMessage(role, blocks) {
    if (!blocks.length) return;
    const prev = messages[messages.length - 1];
    if (prev && prev.role === role) {
      if (role === 'assistant') {
        const prevThinking = prev.content.filter(isThinkingBlock);
        const prevRest = prev.content.filter(b => !isThinkingBlock(b));
        const nextThinking = blocks.filter(isThinkingBlock);
        const nextRest = blocks.filter(b => !isThinkingBlock(b));
        prev.content = [...prevThinking, ...nextThinking, ...prevRest, ...nextRest];
      } else {
        const prevResults = prev.content.filter(b => b.type === 'tool_result');
        const prevRest = prev.content.filter(b => b.type !== 'tool_result');
        const nextResults = blocks.filter(b => b.type === 'tool_result');
        const nextRest = blocks.filter(b => b.type !== 'tool_result');
        prev.content = [...prevResults, ...nextResults, ...prevRest, ...nextRest];
      }
      return;
    }
    messages.push({ role, content: blocks });
  }

  function addToolResult(result) {
    const position = pendingCalls.findIndex(call =>
      result.id ? call.id === result.id : call.name === result.name);
    if (position < 0) throw new Error('A tool result has no matching call in the conversation');
    const [call] = pendingCalls.splice(position, 1);
    pendingToolResults.push(toolResultBlockFor(call.id, result));
  }

  function flushUserTurn() {
    if (!pendingCalls.length && (pendingToolResults.length || pendingUserBlocks.length)) {
      pushMessage('user', [...pendingToolResults.splice(0), ...pendingUserBlocks.splice(0)]);
    }
  }

  for (const item of request.contents || []) {
    if (item.role && item.role !== 'user' && item.role !== 'model') {
      throw new Error(`Unsupported message role: ${item.role}`);
    }
    // The Antigravity language server sends tool results in model-role contents;
    // pair them by call id/name regardless of role.
    const parts = [];
    for (const part of item.parts || []) {
      if (part.functionResponse) addToolResult(part.functionResponse);
      else parts.push(part);
    }

    if (item.role === 'model') {
      flushUserTurn();
      if (!parts.length) continue;
      if (pendingCalls.length) throw new Error('The conversation has unfinished tool results');

      const thinkingBlocks = [];
      const bodyBlocks = [];
      for (const part of parts) {
        if (part.functionCall) {
          const { name, args, id } = part.functionCall;
          if (!name) throw new Error('A tool call in the conversation has no name');
          const replayed = decodeThinkingSignature(part.thoughtSignature);
          if (replayed) thinkingBlocks.push(...replayed);
          const callId = id || `call_history_${++callNumber}`;
          bodyBlocks.push({
            type: 'tool_use',
            id: callId,
            name,
            input: args && typeof args === 'object' && !Array.isArray(args) ? args : {},
          });
          pendingCalls.push({ id: callId, name });
        } else if (part.thought) {
          const replayed = decodeThinkingSignature(part.thoughtSignature);
          if (replayed) thinkingBlocks.push(...replayed);
        } else {
          const block = contentBlockFor(part);
          if (block) bodyBlocks.push(block);
        }
      }
      pushMessage('assistant', [...thinkingBlocks, ...bodyBlocks]);
      continue;
    }

    for (const part of parts) {
      const block = contentBlockFor(part);
      if (block) pendingUserBlocks.push(block);
    }
    flushUserTurn();
  }

  if (pendingCalls.length) throw new Error('The conversation has unfinished tool results');
  flushUserTurn();

  // Prompt caching breakpoint on the last cacheable block of the penultimate message.
  if (messages.length >= 2) {
    const penultimate = messages[messages.length - 2];
    for (let i = penultimate.content.length - 1; i >= 0; i--) {
      if (!isThinkingBlock(penultimate.content[i])) {
        penultimate.content[i].cache_control = { type: 'ephemeral' };
        break;
      }
    }
  }

  return messages;
}

function anthropicToolsFor(request) {
  const calling = request.toolConfig?.functionCallingConfig;
  let tools = toolsFor(request).map(({ function: fn }) => {
    const schema = fn.parameters && typeof fn.parameters === 'object' ? fn.parameters : { type: 'object', properties: {} };
    const inputSchema = schema.type === 'object'
      ? schema
      : { type: 'object', ...schema, properties: schema.properties || {} };
    return {
      name: fn.name,
      ...(fn.description ? { description: fn.description } : {}),
      input_schema: inputSchema,
    };
  });
  if (calling?.allowedFunctionNames?.length) {
    tools = tools.filter(tool => calling.allowedFunctionNames.includes(tool.name));
    if (!tools.length) throw new Error('No requested tool is available for this model');
  }
  if (tools.length) {
    tools[tools.length - 1].cache_control = { type: 'ephemeral' };
  }
  return tools;
}

function thinkingFor(reasoningEffort) {
  if (!reasoningEffort || reasoningEffort === 'none' || reasoningEffort === 'minimal') return undefined;
  const budget = THINKING_BUDGETS[reasoningEffort];
  return budget ? { type: 'enabled', budget_tokens: budget } : undefined;
}

function hasUnsignedActiveToolTurn(messages) {
  if (!Array.isArray(messages) || messages.length < 2) return false;
  let i = messages.length - 1;
  while (i >= 1) {
    const userMsg = messages[i];
    if (userMsg?.role !== 'user' || !Array.isArray(userMsg.content) || !userMsg.content.some(b => b?.type === 'tool_result')) {
      break;
    }
    const assistantMsg = messages[i - 1];
    if (assistantMsg?.role !== 'assistant' || !Array.isArray(assistantMsg.content) || !isThinkingBlock(assistantMsg.content[0])) {
      return true;
    }
    i -= 2;
  }
  return false;
}

function requestFor(connection, request, reasoningEffort) {
  validateRequest(connection, request);
  const config = request.generationConfig || {};
  const calling = request.toolConfig?.functionCallingConfig;
  const tools = anthropicToolsFor(request);
  const messages = messagesForAnthropic(request);
  const forceAnyTool = tools.length > 0 && calling?.mode === 'ANY';
  // Anthropic forbids extended thinking with forced tool_choice ("any") and rejects
  // active tool-result continuations whose assistant tool_use turn lacks a signed thinking block
  // (e.g., mid-turn failover from Gemini or ChatGPT).
  const thinking = (forceAnyTool || hasUnsignedActiveToolTurn(messages)) ? undefined : thinkingFor(reasoningEffort);

  let maxTokens = positiveInt(config.maxOutputTokens) ?? positiveInt(connection.maxOutputTokens) ?? DEFAULT_MAX_TOKENS;
  if (thinking) {
    maxTokens = Math.max(maxTokens, thinking.budget_tokens + 4096);
  }

  const payload = {
    model: connection.model,
    max_tokens: maxTokens,
    messages,
    stream: true,
  };

  const system = systemFor(request);
  if (system) payload.system = system;

  if (thinking) {
    payload.thinking = thinking;
  } else {
    if (config.temperature != null) payload.temperature = config.temperature;
    if (config.topP != null) payload.top_p = config.topP;
  }
  if (config.stopSequences?.length) payload.stop_sequences = config.stopSequences;

  if (tools.length) {
    payload.tools = tools;
    if (calling?.mode === 'ANY') payload.tool_choice = { type: 'any' };
    else if (calling?.mode === 'NONE') payload.tool_choice = { type: 'none' };
  }

  return payload;
}

function finishReasonFor(reason) {
  if (reason === 'end_turn' || reason === 'tool_use' || reason === 'stop_sequence' || reason === 'pause_turn') return 'STOP';
  if (reason === 'max_tokens') return 'MAX_TOKENS';
  if (reason === 'refusal') return 'SAFETY';
  throw new Error(`Unsupported model finish reason: ${reason}`);
}

function buildUsageMetadata(usage) {
  if (!usage) return undefined;
  const uncachedInput = Number.isSafeInteger(usage.input_tokens) && usage.input_tokens >= 0 ? usage.input_tokens : undefined;
  const cacheCreate = Number.isSafeInteger(usage.cache_creation_input_tokens) && usage.cache_creation_input_tokens >= 0 ? usage.cache_creation_input_tokens : 0;
  const cacheRead = Number.isSafeInteger(usage.cache_read_input_tokens) && usage.cache_read_input_tokens >= 0 ? usage.cache_read_input_tokens : undefined;
  const output = Number.isSafeInteger(usage.output_tokens) && usage.output_tokens >= 0 ? usage.output_tokens : undefined;
  const hasAnyInput = uncachedInput !== undefined || usage.cache_creation_input_tokens !== undefined || cacheRead !== undefined;
  const input = hasAnyInput ? (uncachedInput ?? 0) + cacheCreate + (cacheRead ?? 0) : undefined;
  const total = input !== undefined && output !== undefined ? input + output : undefined;
  return usageMetadata(input, output, total, cacheRead);
}

async function generateAnthropic({ connection, request, signal, onChunk, reasoningEffort, send = fetch }) {
  const url = normalizeBaseUrl(connection?.baseUrl) + '/messages';
  const payload = requestFor(connection, request, reasoningEffort);
  const headers = {
    'content-type': 'application/json',
    accept: 'text/event-stream',
    'anthropic-version': ANTHROPIC_VERSION,
  };
  if (connection.apiKey) headers['x-api-key'] = connection.apiKey;

  const response = await send(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    signal,
    redirect: 'error',
  });
  if (!response.ok) throw await httpError(response);
  if (!response.body) throw new Error('The model provider returned an empty response');

  const activeBlocks = new Map();
  let pendingThinking = [];
  const completedToolCalls = [];
  let stopReason, model;
  let usage;
  let finished = false;

  for await (const data of sseData(response.body)) {
    if (data === '[DONE]') break;
    let event;
    try {
      event = JSON.parse(data);
    } catch {
      throw new Error('The model provider returned invalid stream data');
    }

    if (event.type === 'error' || event.error) {
      const err = event.error || event;
      const detail = [err.type, err.message].filter(Boolean).join(': ');
      throw Object.assign(
        new Error(`Anthropic reported a stream error${detail ? `: ${detail.slice(0, 500)}` : ''}`),
        err.type ? { code: err.type } : {},
      );
    }

    if (event.type === 'message_start') {
      model = event.message?.model;
      if (event.message?.usage) usage = { ...event.message.usage };
      continue;
    }

    if (event.type === 'content_block_start') {
      const index = event.index;
      const block = event.content_block;
      if (!Number.isInteger(index) || index < 0 || !block?.type) {
        throw new Error('The model provider returned an invalid content block');
      }
      if (block.type === 'text') {
        activeBlocks.set(index, { type: 'text' });
        if (typeof block.text === 'string' && block.text) {
          await onChunk(responseChunk([{ text: block.text }]));
        }
      } else if (block.type === 'thinking') {
        const state = { type: 'thinking', thinking: typeof block.thinking === 'string' ? block.thinking : '', signature: typeof block.signature === 'string' ? block.signature : '' };
        activeBlocks.set(index, state);
        if (state.thinking) {
          await onChunk(responseChunk([{ text: state.thinking, thought: true }]));
        }
      } else if (block.type === 'redacted_thinking') {
        activeBlocks.set(index, { type: 'redacted_thinking', data: typeof block.data === 'string' ? block.data : '' });
      } else if (block.type === 'tool_use') {
        activeBlocks.set(index, {
          type: 'tool_use',
          id: typeof block.id === 'string' ? block.id : '',
          name: typeof block.name === 'string' ? block.name : '',
          initialInput: block.input && typeof block.input === 'object' && !Array.isArray(block.input) ? block.input : undefined,
          rawInput: '',
        });
      }
      continue;
    }

    if (event.type === 'content_block_delta') {
      const block = activeBlocks.get(event.index);
      const delta = event.delta;
      if (!delta?.type) continue;
      if (delta.type === 'text_delta') {
        if (typeof delta.text === 'string' && delta.text) {
          await onChunk(responseChunk([{ text: delta.text }]));
        }
      } else if (delta.type === 'thinking_delta') {
        if (typeof delta.thinking === 'string' && delta.thinking) {
          if (block?.type === 'thinking') block.thinking += delta.thinking;
          await onChunk(responseChunk([{ text: delta.thinking, thought: true }]));
        }
      } else if (delta.type === 'signature_delta') {
        if (typeof delta.signature === 'string' && block?.type === 'thinking') {
          block.signature += delta.signature;
        }
      } else if (delta.type === 'input_json_delta') {
        if (typeof delta.partial_json === 'string' && block?.type === 'tool_use') {
          block.rawInput += delta.partial_json;
        }
      }
      continue;
    }

    if (event.type === 'content_block_stop') {
      const block = activeBlocks.get(event.index);
      activeBlocks.delete(event.index);
      if (!block) continue;
      if (block.type === 'thinking') {
        if (block.signature) {
          pendingThinking.push({ type: 'thinking', thinking: block.thinking, signature: block.signature });
        }
      } else if (block.type === 'redacted_thinking') {
        if (block.data) {
          pendingThinking.push({ type: 'redacted_thinking', data: block.data });
        }
      } else if (block.type === 'tool_use') {
        if (!block.name) throw new Error('The model returned a tool call without a name');
        const args = block.rawInput
          ? parseToolArgs(block.name, block.rawInput, 'Anthropic')
          : (block.initialInput ?? {});
        completedToolCalls.push({
          id: block.id || `toolu_${randomUUID()}`,
          name: block.name,
          args,
          thinkingBlocks: pendingThinking,
        });
        pendingThinking = [];
      }
      continue;
    }

    if (event.type === 'message_delta') {
      if (event.delta?.stop_reason) stopReason = event.delta.stop_reason;
      if (event.usage) {
        usage = { ...(usage || {}), ...event.usage };
      }
      continue;
    }

    if (event.type === 'message_stop') {
      if (finished) throw new Error('The model returned multiple finish events');
      if (!stopReason) throw new Error('The model stream ended before a finish event');
      if (stopReason === 'tool_use' && !completedToolCalls.length) {
        throw new Error('The model reported tool calls without returning any');
      }
      const parts = stopReason === 'tool_use'
        ? completedToolCalls.map(call => {
            const part = { functionCall: { id: call.id, name: call.name, args: call.args } };
            const sig = encodeThinkingSignature(call.thinkingBlocks);
            if (sig) part.thoughtSignature = sig;
            return part;
          })
        : [];
      const terminal = responseChunk(parts, finishReasonFor(stopReason), model);
      const meta = buildUsageMetadata(usage);
      if (meta) terminal.usageMetadata = meta;
      await onChunk(terminal);
      finished = true;
    }
  }

  if (!finished) throw new Error('The model stream ended before a finish event');
  return { cacheWriteTokens: usage?.cache_creation_input_tokens };
}

module.exports = { generateAnthropic, ANTHROPIC_VERSION, requestFor };
