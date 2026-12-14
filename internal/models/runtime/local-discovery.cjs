'use strict';

const DEFAULT_TIMEOUT_MS = 600;
const validModel = id => typeof id === 'string' && id.length > 0 && id.length <= 256 && !/[\s\x00-\x1f]/u.test(id);

const LOCAL_TARGETS = Object.freeze([
  Object.freeze({ id: 'ollama', name: 'Ollama', baseUrl: 'http://127.0.0.1:11434/v1' }),
  Object.freeze({ id: 'lm-studio', name: 'LM Studio', baseUrl: 'http://127.0.0.1:1234/v1' }),
  Object.freeze({ id: 'llama-cpp', name: 'llama.cpp', baseUrl: 'http://127.0.0.1:8080/v1' }),
]);

function isLoopbackUrl(baseUrl) {
  try {
    const url = new URL(baseUrl);
    return url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  } catch {
    return false;
  }
}

async function probeTarget(target, send, signal, timeoutMs) {
  if (signal?.aborted || !isLoopbackUrl(target?.baseUrl)) return null;
  const timeout = AbortSignal.timeout(timeoutMs);
  const probeSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
  try {
    const response = await send(target.baseUrl + '/models', {
      method: 'GET',
      headers: { accept: 'application/json', 'user-agent': 'Regravity' },
      redirect: 'error',
      signal: probeSignal,
    });
    if (!response?.ok) {
      await response?.body?.cancel?.().catch(() => {});
      return null;
    }
    const body = await response.json();
    if (!Array.isArray(body?.data)) return null;
    const models = [...new Set(body.data.map(entry => entry?.id).filter(validModel))];
    if (!models.length) return null;
    return {
      id: target.id,
      name: target.name,
      baseUrl: target.baseUrl,
      protocol: 'chat',
      models,
    };
  } catch {
    return null;
  }
}

async function detectLocalServices(send = fetch, signal, options = {}) {
  if (signal?.aborted) return [];
  const targets = Array.isArray(options.targets) ? options.targets : LOCAL_TARGETS;
  const timeoutMs = Number.isInteger(options.timeoutMs) && options.timeoutMs > 0
    ? options.timeoutMs
    : DEFAULT_TIMEOUT_MS;
  const results = await Promise.all(targets.map(target => probeTarget(target, send, signal, timeoutMs)));
  return results.filter(Boolean);
}

module.exports = { detectLocalServices, LOCAL_TARGETS };
