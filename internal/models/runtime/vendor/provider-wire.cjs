'use strict';

function normalizeBaseUrl(baseUrl) {
  const url = new URL(baseUrl);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) {
    throw new Error('The model endpoint must use HTTPS or loopback HTTP');
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error('The model endpoint must not contain credentials, a query, or a fragment');
  }
  return url.href.replace(/\/+$/, '');
}

// Gemini schemas encode 64-bit integer keywords as strings, which JSON Schema rejects.
const INTEGER_KEYWORDS = new Set([
  'minItems', 'maxItems', 'minLength', 'maxLength', 'minProperties', 'maxProperties',
]);

function schemaForOpenAI(schema) {
  if (Array.isArray(schema)) return schema.map(schemaForOpenAI);
  if (!schema || typeof schema !== 'object') return schema;
  return Object.fromEntries(Object.entries(schema).map(([key, value]) => {
    if (key === 'type' && typeof value === 'string') return [key, value.toLowerCase()];
    if (INTEGER_KEYWORDS.has(key) && typeof value === 'string' && /^\d+$/.test(value)) return [key, Number(value)];
    return [key, schemaForOpenAI(value)];
  }));
}

function contentParts(parts) {
  return parts.map((part) => {
    if (typeof part.text === 'string') return { type: 'text', text: part.text };
    if (part.inlineData?.mimeType?.startsWith('image/') && typeof part.inlineData.data === 'string') {
      return {
        type: 'image_url',
        image_url: { url: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}` },
      };
    }
    throw new Error('The selected provider does not support this message attachment');
  });
}

function compactContent(parts) {
  if (parts.some((part) => part.type === 'image_url')) return parts;
  return parts.map((part) => part.text).join('');
}

function messagesFor(request) {
  const messages = [];
  const pendingCalls = [];
  const pendingUserParts = [];
  let callNumber = 0;
  if (request.systemInstruction?.parts?.length) {
    const parts = contentParts(request.systemInstruction.parts);
    if (parts.some((part) => part.type !== 'text')) {
      throw new Error('System instructions must contain text');
    }
    messages.push({ role: 'system', content: compactContent(parts) });
  }

  function addToolResult(result) {
    const position = pendingCalls.findIndex((call) =>
      result.id ? call.id === result.id : call.name === result.name);
    if (position < 0) throw new Error('A tool result has no matching call in the conversation');
    const [call] = pendingCalls.splice(position, 1);
    const value = result.response;
    const content = typeof value === 'string' ? value : JSON.stringify(value ?? {});
    messages.push({ role: 'tool', tool_call_id: call.id, content });
    if (result.parts?.length) pendingUserParts.push(...contentParts(result.parts));
  }

  function flushUserParts() {
    if (!pendingCalls.length && pendingUserParts.length) {
      messages.push({ role: 'user', content: compactContent(pendingUserParts.splice(0)) });
    }
  }

  for (const item of request.contents || []) {
    if (item.role && item.role !== 'user' && item.role !== 'model') {
      throw new Error(`Unsupported message role: ${item.role}`);
    }
    // The Antigravity language server sends tool results in model-role contents; Gemini pairs them by
    // call, not by role, so results are matched wherever they appear.
    const parts = [];
    for (const part of item.parts || []) {
      if (part.functionResponse) addToolResult(part.functionResponse);
      else parts.push(part);
    }
    if (item.role === 'model') {
      flushUserParts();
      if (!parts.length) continue;
      if (pendingCalls.length) throw new Error('The conversation has unfinished tool results');
      const calls = [];
      const text = [];
      const thought = [];
      for (const part of parts) {
        if (part.functionCall) {
          const { name, args, id } = part.functionCall;
          if (!name) throw new Error('A tool call in the conversation has no name');
          const callId = id || `call_history_${++callNumber}`;
          calls.push({ id: callId, type: 'function', function: { name, arguments: JSON.stringify(args ?? {}) } });
          pendingCalls.push({ id: callId, name });
        } else if (part.thought && typeof part.text === 'string') {
          thought.push(part.text);
        } else {
          text.push(...contentParts([part]));
        }
      }
      const content = compactContent(text);
      const message = { role: 'assistant', content: content || null };
      if (thought.length) message.reasoning_content = thought.join('');
      if (calls.length) message.tool_calls = calls;
      messages.push(message);
      continue;
    }
    for (const part of parts) pendingUserParts.push(...contentParts([part]));
    flushUserParts();
  }
  if (pendingCalls.length) throw new Error('The conversation has unfinished tool results');
  return messages;
}

function toolsFor(request) {
  const declarations = [];
  for (const group of request.tools || []) {
    if (!Array.isArray(group.functionDeclarations)) {
      throw new Error('The selected provider does not support a requested tool');
    }
    for (const declaration of group.functionDeclarations) {
      if (!declaration.name) throw new Error('A requested tool has no name');
      declarations.push({
        type: 'function',
        function: {
          name: declaration.name,
          ...(declaration.description ? { description: declaration.description } : {}),
          parameters: schemaForOpenAI(
            declaration.parametersJsonSchema ?? declaration.parameters ?? { type: 'object', properties: {} },
          ),
        },
      });
    }
  }
  return declarations;
}

async function* sseData(body) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let ended = false;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      let boundary;
      while ((boundary = /\r\n\r\n|\r\n\n|\n\r\n|\n\n|\r\r/.exec(buffer))) {
        const event = buffer.slice(0, boundary.index);
        buffer = buffer.slice(boundary.index + boundary[0].length);
        const lines = event.split(/\r\n|\r|\n/).filter((line) => line.startsWith('data:'));
        if (lines.length) yield lines.map((line) => line.slice(5).replace(/^ /, '')).join('\n');
      }
      if (done) {
        ended = true;
        if (buffer.trim()) throw new Error('The model stream ended with an incomplete event');
        return;
      }
    }
  } finally {
    if (!ended) await reader.cancel();
    reader.releaseLock();
  }
}

// Builds an error that keeps the provider's own explanation, which is needed to act on it.
async function httpError(response) {
  let detail = '';
  try {
    const body = await response.text();
    const parsed = JSON.parse(body);
    detail = parsed.error?.message || parsed.message || '';
  } catch {
    // A body that is not JSON carries no usable explanation.
  }
  const retryAfter = response.headers?.get?.('retry-after') || undefined;
  return Object.assign(
    new Error(`Model provider returned HTTP ${response.status}${detail ? `: ${detail.slice(0, 500)}` : ''}`),
    retryAfter ? { status: response.status, retryAfter } : { status: response.status },
  );
}

// OpenAI includes reasoning in output tokens. Gemini reports candidate and thought tokens separately.
function usageMetadata(input, output, total, cached, reasoning) {
  const count = n => Number.isSafeInteger(n) && n >= 0 ? n : undefined;
  const generated = count(output);
  const thoughts = count(reasoning);
  return {
    promptTokenCount: count(input), totalTokenCount: count(total),
    candidatesTokenCount: generated !== undefined && thoughts !== undefined && thoughts <= generated
      ? generated - thoughts : generated,
    thoughtsTokenCount: generated === undefined || thoughts <= generated ? thoughts : undefined,
    cachedContentTokenCount: count(cached),
  };
}

function responseChunk(parts, finishReason, model) {
  const candidate = { index: 0, content: { role: 'model', parts } };
  if (finishReason) candidate.finishReason = finishReason;
  const chunk = { candidates: [candidate] };
  // Only report the provider's own ID. The requested model may be a routing alias.
  if (typeof model === 'string' && model.trim()) chunk.modelVersion = model.trim();
  return chunk;
}

function validateRequest(connection, request) {
  if (!connection?.model || typeof connection.model !== 'string') throw new Error('A model name is required');
  if (request.generationConfig?.responseMimeType && request.generationConfig.responseMimeType !== 'text/plain') {
    throw new Error('The selected provider does not support this response format');
  }
  const mode = request.toolConfig?.functionCallingConfig?.mode;
  if (mode && !['AUTO', 'ANY', 'NONE'].includes(mode)) {
    throw new Error(`Unsupported tool calling mode: ${mode}`);
  }
}

function sseHeaders(apiKey, extra) {
  const headers = { 'content-type': 'application/json', accept: 'text/event-stream', ...extra };
  if (apiKey) headers.authorization = `Bearer ${apiKey}`;
  return headers;
}

function parseToolArgs(name, raw, prefix = 'The model') {
  let args;
  try {
    args = JSON.parse(raw || '{}');
  } catch {
    throw new Error(`${prefix} returned invalid arguments for tool ${name}`);
  }
  if (!args || Array.isArray(args) || typeof args !== 'object') {
    throw new Error(`${prefix} returned non-object arguments for tool ${name}`);
  }
  return args;
}

module.exports = { normalizeBaseUrl, messagesFor, toolsFor, sseData, responseChunk, usageMetadata, httpError, validateRequest, sseHeaders, parseToolArgs };
