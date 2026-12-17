'use strict';

const MAX_FALLBACK_CHAIN = 8;
const MAX_FALLBACK_RULES = 16;
const MIN_COOLDOWN_MS = 15_000;
const DEFAULT_COOLDOWN_MS = 120_000;
const MAX_COOLDOWN_MS = 1_800_000;
const RETRYABLE_STATUSES = new Set([402, 429, 500, 502, 503, 504, 529]);
const VALID_SUBTASK_EFFORTS = new Set(['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max', 'ultra']);
const ALLOWED_TOOL_MODES = new Set(['AUTO', 'ANY', 'NONE']);
const RETRYABLE_DIAGNOSTIC_KEYS = new Set(['quota', 'rate_limit', 'unavailable']);
const RETRYABLE_ERROR_CODES = new Set([
  'quota',
  'rate_limit',
  'unavailable',
  'rate_limit_exceeded',
  'insufficient_quota',
  'overloaded_error',
  'api_error',
  'server_error',
  'RESOURCE_EXHAUSTED',
  'subscription_sharing_usage_limit_exceeded',
  'subscription_sharing_usage_unavailable',
  'subscription_sharing_user_unavailable',
  'ECONNRESET',
  'ETIMEDOUT',
  'ECONNREFUSED',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'EPIPE',
  'EAI_AGAIN',
  'UND_ERR_CONNECT_TIMEOUT',
  'UND_ERR_HEADERS_TIMEOUT',
  'UND_ERR_SOCKET',
  'UND_ERR_BODY_TIMEOUT',
]);
const RETRYABLE_MESSAGE_RE = /HTTP\s+(?:402|429|500|502|503|504|529)\b|\bstatus[:\s]+(?:402|429|500|502|503|504|529)\b|\b(?:402|429|502|503|504|529)\b|RESOURCE_EXHAUSTED|rate_limit_exceeded|rate[- ]?limit|too many requests|overloaded_error|\boverloaded\b|insufficient_quota|insufficient[_ ]?balance|payment required|credits? exhausted|quota(?: exceeded| exhausted| limit)|usage[_ ]limit[_ ]exceeded|temporarily unavailable|service unavailable|bad gateway|gateway timeout|\b(?:ECONNRESET|ETIMEDOUT|ECONNREFUSED|EPIPE|EAI_AGAIN)\b|socket hang up/i;

function parseTargetKey(key) {
  if (typeof key !== 'string' || !key) return null;
  const separator = key.indexOf(':');
  if (separator <= 0) return null;
  const provider = key.slice(0, separator);
  const id = key.slice(separator + 1);
  if (provider === 'chatgpt') {
    if (!id || id.length > 200 || /[\s\x00-\x1f\x7f]/u.test(id)) return null;
    return { key, provider, id, isExternal: true };
  }
  if (provider === 'custom') {
    if (!id || id.length > 256 || /[\s\x00-\x1f\x7f]/u.test(id)) return null;
    return { key, provider, id, isExternal: true };
  }
  if (provider === 'native') {
    if (!/^[a-zA-Z0-9._-]{1,120}$/.test(id)) return null;
    return { key, provider, id, isExternal: false };
  }
  return null;
}

function normalizeChain(rawChain, excludeKey = '') {
  const chain = [];
  const seen = new Set();
  if (excludeKey) seen.add(excludeKey);
  if (Array.isArray(rawChain)) {
    for (const item of rawChain) {
      if (chain.length >= MAX_FALLBACK_CHAIN) break;
      if (typeof item !== 'string' || seen.has(item)) continue;
      if (!parseTargetKey(item)) continue;
      seen.add(item);
      chain.push(item);
    }
  }
  return chain;
}

function normalizeSubtaskEffort(raw) {
  if (typeof raw !== 'string') return '';
  const clean = raw.trim().toLowerCase();
  return VALID_SUBTASK_EFFORTS.has(clean) ? clean : '';
}

function normalizeRoutingConfig(raw) {
  const input = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const fallbackChain = normalizeChain(input.fallbackChain);
  const fallbackRules = [];
  const seenMatches = new Set();
  if (Array.isArray(input.fallbackRules)) {
    for (const rule of input.fallbackRules) {
      if (fallbackRules.length >= MAX_FALLBACK_RULES) break;
      if (!rule || typeof rule !== 'object') continue;
      const match = typeof rule.match === 'string' ? rule.match.trim() : '';
      if (!match || seenMatches.has(match) || !parseTargetKey(match)) continue;
      const chain = normalizeChain(rule.chain, match);
      if (!chain.length) continue;
      seenMatches.add(match);
      fallbackRules.push({ match, chain });
    }
  }
  const researchRoute = typeof input.researchRoute === 'string' && parseTargetKey(input.researchRoute)
    ? input.researchRoute : '';
  const auxiliaryRoute = typeof input.auxiliaryRoute === 'string' && parseTargetKey(input.auxiliaryRoute)
    ? input.auxiliaryRoute : '';
  const researchEffort = researchRoute ? normalizeSubtaskEffort(input.researchEffort) : '';
  const auxiliaryEffort = auxiliaryRoute ? normalizeSubtaskEffort(input.auxiliaryEffort) : '';
  return {
    fallbackEnabled: input.fallbackEnabled === true,
    rotateChatGPTAccounts: input.rotateChatGPTAccounts === true,
    fallbackChain,
    fallbackRules,
    smartRoutingEnabled: input.smartRoutingEnabled === true,
    researchRoute,
    auxiliaryRoute,
    researchEffort,
    auxiliaryEffort,
  };
}

function isRoutingActive(cfg) {
  const normalized = normalizeRoutingConfig(cfg);
  return Boolean(
    (normalized.fallbackEnabled && (normalized.rotateChatGPTAccounts || normalized.fallbackChain.length > 0 || normalized.fallbackRules.length > 0)) ||
    (normalized.smartRoutingEnabled && (normalized.researchRoute || normalized.auxiliaryRoute))
  );
}

function isRetryableStatus(status) {
  return Number.isInteger(status) && RETRYABLE_STATUSES.has(status);
}

function isAbortError(err) {
  if (!err || typeof err !== 'object') return false;
  if (err.name === 'AbortError' || err.code === 'ABORT_ERR') return true;
  if (err.cause && err.cause !== err) return isAbortError(err.cause);
  return false;
}

function isRetryableError(err, signal) {
  if (signal?.aborted) return false;
  if (!err) return false;
  if (typeof err === 'string') return RETRYABLE_MESSAGE_RE.test(err);
  if (typeof err !== 'object') return false;
  if (isAbortError(err)) return false;

  const status = Number.isInteger(err.status) ? err.status
    : Number.isInteger(err.statusCode) ? err.statusCode
    : undefined;
  const diagnosticKey = err.diagnostic?.key;
  if (status !== undefined) {
    if (isRetryableStatus(status)) return true;
    if (diagnosticKey === 'quota' || diagnosticKey === 'rate_limit') return true;
    return false;
  }

  if (diagnosticKey && RETRYABLE_DIAGNOSTIC_KEYS.has(diagnosticKey)) return true;
  if (typeof err.code === 'string' && RETRYABLE_ERROR_CODES.has(err.code)) return true;
  if (typeof err.cause?.code === 'string' && RETRYABLE_ERROR_CODES.has(err.cause.code)) return true;

  const text = [err.message, err.diagnostic?.detail, err.cause?.message]
    .filter(part => typeof part === 'string' && part)
    .join(' ');
  return Boolean(text && RETRYABLE_MESSAGE_RE.test(text));
}

function checkPartsCompatible(parts) {
  for (const part of parts || []) {
    if (!part || typeof part !== 'object') continue;
    if (part.inlineData) {
      const mimeType = part.inlineData.mimeType;
      if (typeof mimeType !== 'string' || !mimeType.startsWith('image/')) {
        return { ok: false, reason: `unsupported inlineData mimeType: ${mimeType || 'unknown'}` };
      }
    }
    if (part.fileData) {
      return { ok: false, reason: 'unsupported fileData attachment' };
    }
    if (Array.isArray(part.functionResponse?.parts)) {
      const nested = checkPartsCompatible(part.functionResponse.parts);
      if (!nested.ok) return nested;
    }
  }
  return { ok: true };
}

function isCompatibleWithExternal(request) {
  if (!request || typeof request !== 'object') return { ok: true };
  const responseMimeType = request.generationConfig?.responseMimeType ?? request.responseMimeType;
  if (responseMimeType && responseMimeType !== 'text/plain') {
    return { ok: false, reason: `unsupported responseMimeType: ${responseMimeType}` };
  }
  const mode = request.toolConfig?.functionCallingConfig?.mode;
  if (mode && !ALLOWED_TOOL_MODES.has(mode)) {
    return { ok: false, reason: `unsupported tool calling mode: ${mode}` };
  }
  for (const group of request.tools || []) {
    if (!group || typeof group !== 'object' || !Array.isArray(group.functionDeclarations) ||
        group.googleSearch || group.googleSearchRetrieval || group.codeExecution || group.urlContext) {
      return { ok: false, reason: 'unsupported Gemini-only tool' };
    }
  }
  if (Array.isArray(request.systemInstruction?.parts)) {
    const sysCheck = checkPartsCompatible(request.systemInstruction.parts);
    if (!sysCheck.ok) return sysCheck;
  }
  for (const content of request.contents || []) {
    const check = checkPartsCompatible(content?.parts);
    if (!check.ok) return check;
  }
  return { ok: true };
}

function targetKeyOf(target) {
  if (typeof target === 'string') return target;
  if (target && typeof target === 'object') return target.key || target.target || '';
  return '';
}

function targetIdentityOf(target) {
  if (typeof target === 'string') return target;
  if (target && typeof target === 'object') {
    if (typeof target.id === 'string' && target.id) return target.id;
    const key = targetKeyOf(target);
    if (target.accountId) return `${key}#${target.accountId}`;
    return key;
  }
  return '';
}

function isExternalTarget(target) {
  const key = targetKeyOf(target);
  const parsed = parseTargetKey(key);
  if (parsed) return parsed.isExternal;
  if (target && typeof target === 'object' && typeof target.isExternal === 'boolean') return target.isExternal;
  return key.startsWith('chatgpt:') || key.startsWith('custom:');
}

function formatTargetLabel(target, lookup) {
  if (target && typeof target === 'object') {
    if (typeof target.label === 'string' && target.label.trim()) return target.label.trim();
    if (typeof target.displayName === 'string' && target.displayName.trim()) return target.displayName.trim();
    const key = targetKeyOf(target);
    if (key) return formatTargetLabel(key, lookup);
    if (typeof target.model === 'string' && target.model.trim()) return target.model.trim();
    return 'unknown';
  }
  if (typeof target !== 'string' || !target) return 'unknown';
  if (typeof lookup === 'function') {
    const found = lookup(target);
    if (typeof found === 'string' && found.trim()) return found.trim();
  } else if (lookup instanceof Map) {
    const found = lookup.get(target);
    if (typeof found === 'string' && found.trim()) return found.trim();
  } else if (lookup && typeof lookup === 'object' && Object.hasOwn(lookup, target)) {
    const found = lookup[target];
    if (typeof found === 'string' && found.trim()) return found.trim();
  }
  const parsed = parseTargetKey(target);
  if (!parsed) return target;
  if (parsed.provider === 'chatgpt') return `ChatGPT: ${parsed.id}`;
  if (parsed.provider === 'native') return `Native: ${parsed.id}`;
  const shortId = /^[a-f0-9]{32,}$/i.test(parsed.id) ? parsed.id.slice(0, 12) : parsed.id;
  return `Custom: ${shortId}`;
}

function singleLine(text) {
  return String(text || '').replace(/[\r\n]+/g, ' ').trim();
}

function formatFallbackReason(error) {
  if (!error) return 'upstream error';
  if (Number.isInteger(error.status)) return `HTTP ${error.status}`;
  if (Number.isInteger(error.statusCode)) return `HTTP ${error.statusCode}`;
  if (error.diagnostic?.key === 'quota') return 'quota exceeded';
  if (error.diagnostic?.key === 'rate_limit') return 'rate limited';
  if (error.diagnostic?.key === 'unavailable') return 'service unavailable';
  if (typeof error.code === 'string' && error.code) return singleLine(error.code);
  if (typeof error.cause?.code === 'string' && error.cause.code) return singleLine(error.cause.code);
  if (typeof error.message === 'string' && error.message) return singleLine(error.message).slice(0, 80);
  return 'upstream error';
}

function isToolContinuationTurn(request) {
  const contents = request?.contents;
  if (!Array.isArray(contents) || contents.length === 0) return false;
  const last = contents[contents.length - 1];
  if (!last || last.role !== 'user') return false;
  const parts = Array.isArray(last.parts) ? last.parts : [];
  if (parts.length === 0) return false;
  let hasFunctionResponse = false;
  for (const part of parts) {
    if (!part || typeof part !== 'object') continue;
    if (part.functionResponse) {
      hasFunctionResponse = true;
      continue;
    }
    if (typeof part.text === 'string' && part.text.trim()) return false;
    if (part.inlineData || part.fileData) return false;
  }
  return hasFunctionResponse;
}

function fallbackNoticeChunk(reason, label) {
  return {
    candidates: [{
      index: 0,
      content: {
        role: 'model',
        parts: [{
          thought: true,
          text: `[Regravity Fallback] ${singleLine(reason)} → ${singleLine(label)}\n\n`,
        }],
      },
    }],
  };
}

function parseRetryAfterMs(error, nowMs = Date.now()) {
  if (!error || typeof error !== 'object') return 0;
  if (Number.isFinite(error.retryAfterMs) && error.retryAfterMs > 0) {
    return Math.max(MIN_COOLDOWN_MS, Math.min(MAX_COOLDOWN_MS, Math.round(error.retryAfterMs)));
  }
  const raw = error.retryAfter ?? error.upstreamResponse?.headers?.['retry-after'] ?? error.headers?.['retry-after'];
  if (raw == null || raw === '') return 0;
  const text = String(raw).trim();
  if (/^\d+(?:\.\d+)?$/.test(text)) {
    const ms = Math.round(Number(text) * 1000);
    return Math.max(MIN_COOLDOWN_MS, Math.min(MAX_COOLDOWN_MS, ms));
  }
  const parsedDate = Date.parse(text);
  if (Number.isFinite(parsedDate) && parsedDate > nowMs) {
    return Math.max(MIN_COOLDOWN_MS, Math.min(MAX_COOLDOWN_MS, parsedDate - nowMs));
  }
  return 0;
}

function createCooldownTracker({ now = Date.now, baseMs = DEFAULT_COOLDOWN_MS, maxMs = 600_000 } = {}) {
  const entries = new Map();
  function prune(current) {
    for (const [id, entry] of entries) {
      if (entry.until <= current) entries.delete(id);
    }
  }
  return {
    get(id) {
      if (!id) return null;
      const current = now();
      const entry = entries.get(id);
      if (!entry) return null;
      if (entry.until <= current) {
        entries.delete(id);
        return null;
      }
      return { ...entry, remainingMs: Math.max(0, entry.until - current) };
    },
    isCoolingDown(id) {
      return Boolean(this.get(id));
    },
    markFailure(id, { key = id, label = '', reason = '', error } = {}) {
      if (!id) return null;
      const current = now();
      prune(current);
      const prev = entries.get(id);
      const failures = (prev ? prev.failures : 0) + 1;
      const retryMs = parseRetryAfterMs(error, current);
      const backoffMs = Math.min(maxMs, baseMs * Math.pow(2, Math.min(failures - 1, 3)));
      const durationMs = retryMs || backoffMs;
      const next = {
        id,
        key: key || id,
        label: label || key || id,
        reason: singleLine(reason || formatFallbackReason(error)),
        failures,
        until: current + durationMs,
        updatedAt: current,
      };
      entries.set(id, next);
      return { ...next, remainingMs: durationMs };
    },
    markSuccess(id) {
      if (id) entries.delete(id);
    },
    clear(idOrKey = '') {
      if (!idOrKey) {
        entries.clear();
        return;
      }
      entries.delete(idOrKey);
      for (const [id, entry] of entries) {
        if (entry.key === idOrKey) entries.delete(id);
      }
    },
    list() {
      const current = now();
      prune(current);
      return [...entries.values()]
        .map(entry => ({
          id: entry.id,
          key: entry.key,
          label: entry.label,
          reason: entry.reason,
          failures: entry.failures,
          until: entry.until,
          remainingMs: Math.max(0, entry.until - current),
        }))
        .sort((a, b) => a.until - b.until);
    },
  };
}

async function executeWithFallback({
  primaryTarget,
  candidates = [],
  request,
  signal,
  runTarget,
  onChunk,
  onFallback,
  onCooldownSkip,
  labelLookup,
  cooldowns,
  emitNotice = true,
  fallbackOnAnyPrimaryError = false,
}) {
  let streamed = false;
  const emitPrimary = async chunk => {
    streamed = true;
    await onChunk(chunk);
  };

  const primaryId = targetIdentityOf(primaryTarget);
  const externalCompat = isCompatibleWithExternal(request);

  // Deduplicate and filter compatible candidates up front.
  const seen = new Set();
  if (primaryId) seen.add(primaryId);
  const usableCandidates = [];
  for (const candidate of candidates || []) {
    if (!candidate) continue;
    const candidateId = targetIdentityOf(candidate);
    if (!candidateId || seen.has(candidateId)) continue;
    seen.add(candidateId);
    if (isExternalTarget(candidate) && !externalCompat.ok) continue;
    usableCandidates.push(candidate);
  }

  const primaryCooldown = cooldowns && primaryId ? cooldowns.get(primaryId) : null;
  const healthyCandidates = cooldowns
    ? usableCandidates.filter(c => !cooldowns.isCoolingDown(targetIdentityOf(c)))
    : usableCandidates;
  const coolingCandidates = cooldowns
    ? usableCandidates.filter(c => cooldowns.isCoolingDown(targetIdentityOf(c)))
    : [];

  let primaryError = null;
  let skippedPrimaryByCooldown = false;

  // Skip the primary immediately when it is actively cooling down AND a healthy fallback exists.
  if (primaryCooldown && healthyCandidates.length > 0) {
    skippedPrimaryByCooldown = true;
    primaryError = Object.assign(
      new Error(`Primary target cooling down (${primaryCooldown.reason || 'rate limited'})`),
      { code: 'cooldown', cooldown: primaryCooldown }
    );
  } else {
    try {
      const result = await runTarget(primaryTarget, emitPrimary);
      if (cooldowns && primaryId) cooldowns.markSuccess(primaryId);
      return { target: primaryTarget, fallbackUsed: false, result };
    } catch (err) {
      // Never splice a different model/provider once any chunk has been streamed.
      if (streamed || signal?.aborted || isAbortError(err) || (!fallbackOnAnyPrimaryError && !isRetryableError(err, signal))) throw err;
      if (cooldowns && primaryId && isRetryableError(err, signal)) {
        cooldowns.markFailure(primaryId, {
          key: targetKeyOf(primaryTarget),
          label: formatTargetLabel(primaryTarget, labelLookup),
          reason: formatFallbackReason(err),
          error: err,
        });
      }
      primaryError = err;
    }
  }

  // Prefer healthy candidates first, then cooling candidates as last resort.
  const orderedCandidates = [...healthyCandidates, ...coolingCandidates];
  const failures = [];
  let lastError = primaryError;

  for (const candidate of orderedCandidates) {
    if (signal?.aborted) throw signal.reason || Object.assign(new Error('The operation was aborted'), { name: 'AbortError' });
    const candidateId = targetIdentityOf(candidate);

    const reason = skippedPrimaryByCooldown
      ? `cooldown (${primaryCooldown.reason || '429'})`
      : formatFallbackReason(primaryError);
    const label = formatTargetLabel(candidate, labelLookup);
    const suppressNotice = skippedPrimaryByCooldown && failures.length === 0 && isToolContinuationTurn(request);
    let noticeSent = false;
    let takeoverRecorded = false;
    const recordTakeover = async () => {
      if (takeoverRecorded) return;
      takeoverRecorded = true;
      if (skippedPrimaryByCooldown && failures.length === 0) {
        await onCooldownSkip?.({ from: primaryTarget, to: candidate, cooldown: primaryCooldown });
      } else {
        await onFallback?.({
          from: primaryTarget,
          to: candidate,
          error: skippedPrimaryByCooldown ? lastError : primaryError,
        });
      }
    };
    const emitFallback = async chunk => {
      streamed = true;
      await recordTakeover();
      if (emitNotice && !noticeSent && !suppressNotice) {
        noticeSent = true;
        await onChunk(fallbackNoticeChunk(reason, label));
      }
      await onChunk(chunk);
    };

    try {
      const result = await runTarget(candidate, emitFallback);
      await recordTakeover();
      if (cooldowns && candidateId) cooldowns.markSuccess(candidateId);
      return { target: candidate, fallbackUsed: true, skippedPrimaryByCooldown, result };
    } catch (err) {
      if (streamed || signal?.aborted || isAbortError(err)) throw err;
      if (candidate && typeof candidate === 'object' && candidate.requireRetryableToContinue && !isRetryableError(err, signal)) {
        throw err;
      }
      if (cooldowns && candidateId && isRetryableError(err, signal)) {
        cooldowns.markFailure(candidateId, {
          key: targetKeyOf(candidate),
          label,
          reason: formatFallbackReason(err),
          error: err,
        });
      }
      failures.push({
        target: candidate,
        error: err,
        message: err?.message || String(err),
      });
      lastError = err;
    }
  }

  if (failures.length && primaryError && typeof primaryError === 'object') {
    primaryError.fallbackErrors = failures;
  }
  throw primaryError;
}

module.exports = {
  normalizeRoutingConfig,
  isRoutingActive,
  isRetryableStatus,
  isRetryableError,
  isCompatibleWithExternal,
  isToolContinuationTurn,
  executeWithFallback,
  parseTargetKey,
  formatTargetLabel,
  formatFallbackReason,
  createCooldownTracker,
  parseRetryAfterMs,
};
