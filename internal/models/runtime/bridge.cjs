'use strict';
const {providerError, readBody} = require('./diagnostics.cjs');

const http = require('node:http');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const path = require('node:path');
const { once } = require('node:events');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { injectCatalogue, resolveVariant, externalModel } = require('./vendor/native-models.cjs');

const toolState = require('./tool-state.cjs');
const {
  normalizeRoutingConfig,
  isRetryableStatus,
  executeWithFallback,
  parseTargetKey,
  formatTargetLabel,
  formatFallbackReason,
} = require('./fallback.cjs');
const { classifySubtask, resolveSmartRouteDetail, diagnoseSmartRouteSkip } = require('./smart-routing.cjs');

const NATIVE_STREAM_PASSTHROUGH = Symbol('native-stream-passthrough');

const catalog = '/v1internal:fetchAvailableModels';
const generation = '/v1internal:streamGenerateContent';
const nonStreamGeneration = '/v1internal:generateContent';
// Read-only Cloud Code routes also serve the native project and plugin menus.
const nativeGet = /^\/v1internal(?:\/(?:agentPlugins(?:\/[\w-]+)?|buildWithGooglePlugins|cascadeNuxes|webDocsOptions|health)|:(?:getCodeAssistGlobalUserSetting|listAgents|listCloudAICompanionProjects|listInstances|listRemoteRepositories|marketplaces))$/;
const drop = new Set(['host', 'connection', 'transfer-encoding', 'content-length',
  'accept-encoding', 'proxy-authorization', 'proxy-connection', 'keep-alive', 'upgrade', 'te', 'trailer']);

const timeoutCodes = new Set([
  'ERR_TIMED_OUT', 'ERR_CONNECTION_TIMED_OUT', 'ETIMEDOUT',
  'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_BODY_TIMEOUT',
]);
const networkCodes = new Set([
  'ERR_SSL_PROTOCOL_ERROR', 'ERR_CONNECTION_CLOSED', 'ERR_CONNECTION_RESET',
  'ERR_CONNECTION_ABORTED', 'ERR_CONNECTION_REFUSED', 'ERR_CONNECTION_FAILED',
  'ERR_NETWORK_CHANGED', 'ERR_NAME_NOT_RESOLVED', 'ERR_INTERNET_DISCONNECTED',
  'ERR_HTTP2_PROTOCOL_ERROR', 'ERR_INCOMPLETE_CHUNKED_ENCODING', 'ERR_CONTENT_LENGTH_MISMATCH',
  'ERR_STREAM_PREMATURE_CLOSE', 'ECONNRESET', 'ECONNREFUSED', 'EPIPE', 'EHOSTUNREACH',
  'ENETUNREACH', 'ENOTFOUND', 'EAI_AGAIN', 'UND_ERR_SOCKET',
]);

// Allow only known codes. The raw message can include a URL or request data.
function transportCode(error) {
  for (const err of [error, error?.cause]) {
    if (err?.name === 'TimeoutError') return 'ETIMEDOUT';
    const code = /\bnet::(ERR_[A-Z0-9_]+)\b/.exec(err?.message)?.[1] || err?.code;
    if (timeoutCodes.has(code) || networkCodes.has(code)) return code;
  }
  return 'UPSTREAM_IO_ERROR';
}

// Match the client end of this accepted connection against the Windows TCP
// owner table. Keep the decision only for that socket and that child process.
function languagePeer(languageProcess) {
  const verified = new WeakMap();
  const netstat = path.join(process.env.SystemRoot, 'System32', 'netstat.exe');
  return async socket => {
    const child = languageProcess();
    if (!child?.pid || child.exitCode !== null || child.killed) return false;
    if (verified.get(socket) === child) return true;
    const remote = '127.0.0.1:' + socket.remotePort, local = '127.0.0.1:' + socket.localPort;
    const {stdout} = await promisify(execFile)(netstat, ['-ano','-p','tcp'], {windowsHide:true, timeout:4000, maxBuffer:4<<20});
    const matched = stdout.split(/\r?\n/).some(line => {
      const [proto, from, to, , pid] = line.trim().split(/\s+/);
      return proto === 'TCP' && from === remote && to === local && Number(pid) === child.pid;
    });
    if (!matched || socket.destroyed || languageProcess() !== child || child.exitCode !== null || child.killed) return false;
    verified.set(socket, child);
    return true;
  };
}
function mergeExternalChunks(chunks) {
  const parts = [];
  let finishReason;
  let usageMetadata, modelVersion;
  for (const chunk of chunks || []) {
    if (!chunk || typeof chunk !== 'object') continue;
    if (chunk.modelVersion) modelVersion = chunk.modelVersion;
    if (chunk.usageMetadata) usageMetadata = chunk.usageMetadata;
    const cand = chunk.candidates?.[0];
    if (!cand) continue;
    if (cand.finishReason) finishReason = cand.finishReason;
    for (const part of cand.content?.parts || []) {
      if (!part || typeof part !== 'object') continue;
      const last = parts[parts.length - 1];
      if (typeof part.text === 'string' && !part.thought && last && typeof last.text === 'string' && !last.thought &&
          Object.keys(part).length === 1 && Object.keys(last).length === 1) {
        last.text += part.text;
      } else {
        parts.push(part);
      }
    }
  }
  const candidate = { index: 0, content: { role: 'model', parts } };
  if (finishReason) candidate.finishReason = finishReason;
  const response = { candidates: [candidate] };
  if (modelVersion) response.modelVersion = modelVersion;
  if (usageMetadata) response.usageMetadata = usageMetadata;
  return { response };
}

async function startBridge({
  official,
  connections,
  slots,
  generate,
  generateForTarget,
  resolveTarget,
  getRouting,
  getChatGPTAccounts,
  resolveToolAccountId,
  cooldowns,
  onRoutingEvent,
  send,
  record,
  onCatalogue = () => {},
  languageProcess,
  authorize = languagePeer(languageProcess),
}) {
  const prefix = '/regravity';
  function resolveTargetEntry(target) {
    const key = typeof target === 'string' ? target : target?.key || '';
    const parsed = parseTargetKey(key);
    if (!parsed) return null;
    if (parsed.provider === 'native') {
      return { kind: 'native', key, model: parsed.id, label: (typeof target === 'object' && target?.label) || formatTargetLabel(key) };
    }
    if (resolveTarget) return resolveTarget(target);
    const rows = connections();
    const row = parsed.provider === 'custom'
      ? rows.find(item => item.authType === 'custom' && item.id === parsed.id)
      : rows.find(item => item.authType !== 'custom' && item.model === parsed.id);
    if (!row) return null;
    return {
      kind: 'external',
      key,
      row,
      accountId: typeof target === 'object' && target ? target.accountId : undefined,
      label: (typeof target === 'object' && target?.label) || row.displayName || row.model,
    };
  }
  function labelLookup(key) {
    return resolveTargetEntry(key)?.label;
  }
  function chatAccountLabel(baseLabel, account) {
    const tag = typeof account?.id === 'string' && account.id ? account.id.slice(0, 8) : '';
    return tag ? `${baseLabel} (#${tag})` : baseLabel;
  }
  function eligibleChatGPTAccounts() {
    try {
      const list = getChatGPTAccounts?.()?.list?.() || [];
      const eligible = list.filter(item => item && item.status === 'connected' && item.sharing);
      eligible.sort((a, b) => (b.active ? 1 : 0) - (a.active ? 1 : 0));
      return eligible;
    } catch {
      return [];
    }
  }
  function buildFallbackCandidates({ routing, primaryKey, primaryAccountId, primaryEffort, primaryLabel }) {
    const candidates = [];
    if (!routing.fallbackEnabled) return candidates;
    const parsedPrimary = parseTargetKey(primaryKey);
    if (routing.rotateChatGPTAccounts && parsedPrimary?.provider === 'chatgpt') {
      const baseLabel = primaryLabel || formatTargetLabel(primaryKey, labelLookup);
      for (const acct of eligibleChatGPTAccounts()) {
        if (acct.id === primaryAccountId) continue;
        const candidate = {
          key: primaryKey,
          accountId: acct.id,
          effort: primaryEffort,
          label: chatAccountLabel(baseLabel, acct),
        };
        if (resolveTargetEntry(candidate)) candidates.push(candidate);
      }
    }
    const matchedRule = Array.isArray(routing.fallbackRules)
      ? routing.fallbackRules.find(rule => rule.match === primaryKey)
      : null;
    const chain = matchedRule ? matchedRule.chain : routing.fallbackChain;
    for (const key of chain) {
      if (key === primaryKey) continue;
      const parsed = parseTargetKey(key);
      if (!parsed) continue;
      if (parsed.provider === 'chatgpt' && routing.rotateChatGPTAccounts) {
        const eligible = eligibleChatGPTAccounts();
        if (eligible.length > 1) {
          const baseEntry = resolveTargetEntry(key);
          const baseLabel = baseEntry?.label || formatTargetLabel(key, labelLookup);
          for (const acct of eligible) {
            const candidate = { key, accountId: acct.id, label: chatAccountLabel(baseLabel, acct) };
            if (resolveTargetEntry(candidate)) candidates.push(candidate);
          }
          continue;
        }
      }
      if (resolveTargetEntry(key)) candidates.push(key);
    }
    return candidates;
  }
  const server = http.createServer(async (req, res) => {
    const controller = new AbortController();
    let originalNativeError;
    res.on('close', () => { if (!res.writableFinished) controller.abort(); });
    try {
      const path = req.url.slice(prefix.length);
      const pathname = path.split('?')[0];
      const allowed = req.method === 'POST' ? /^\/v1internal:[A-Za-z][A-Za-z0-9]*$/.test(pathname) :
        req.method === 'GET' && nativeGet.test(pathname);
      if (req.headers.host !== '127.0.0.1:' + server.address().port ||
          req.headers.origin || !req.url.startsWith(prefix + '/') || !allowed ||
          !await authorize(req.socket)) {
        res.writeHead(404).end();
        return;
      }
      // The authenticated language server also sends native multimodal history
      // through this endpoint. Provider and control limits do not apply here.
      const body = await readBody(req, Infinity);
      if (pathname === generation || pathname === nonStreamGeneration) {
        const isStreaming = pathname === generation;
        const envelope = JSON.parse(body);
        const model = envelope.model ?? envelope.request?.model;
        const routing = getRouting ? normalizeRoutingConfig(getRouting()) : null;
        const subtask = classifySubtask(envelope);
        const smartMatch = routing ? resolveSmartRouteDetail(envelope, routing) : null;
        if (routing && !smartMatch) {
          const smartSkip = diagnoseSmartRouteSkip(envelope, routing);
          if (smartSkip) record('smart-route-skip', smartSkip.count, smartSkip.tag);
        }
        const rawSmartTarget = smartMatch?.target || '';
        const smartEntry = rawSmartTarget ? resolveTargetEntry(rawSmartTarget) : null;

        const bufferedChunks = [];
        const writeSseChunk = async chunk => {
          if (chunk === NATIVE_STREAM_PASSTHROUGH) return;
          if (!isStreaming) {
            bufferedChunks.push(chunk);
            return;
          }
          if (!res.headersSent) res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
          if (!res.write('data: ' + JSON.stringify({ response: chunk }) + '\r\n\r\n')) {
            await once(res, 'drain', { signal: controller.signal });
          }
        };
        const finishExternal = () => {
          if (!isStreaming && !res.headersSent) {
            res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
            res.end(JSON.stringify(mergeExternalChunks(bufferedChunks)));
            return;
          }
          if (!res.writableEnded) res.end();
        };

        const forwardNative = async (targetModel, emit, { isFallback, canRetry, fallbackOnAnyError = false }) => {
          if (res.headersSent) throw Object.assign(new Error('Response headers already sent'), { status: 400 });
          const effectiveModel = targetModel || model;
          let nativeBody = body;
          const contents = toolState.nativeContents(envelope.request?.contents);
          if ((targetModel && targetModel !== model) || contents !== envelope.request?.contents) {
            const nativeEnvelope = { ...envelope };
            if (targetModel) nativeEnvelope.model = targetModel;
            if (envelope.request) {
              nativeEnvelope.request = { ...envelope.request, contents };
              if (targetModel && Object.hasOwn(envelope.request, 'model')) nativeEnvelope.request.model = targetModel;
            }
            nativeBody = Buffer.from(JSON.stringify(nativeEnvelope));
          }
          const headers = {};
          for (const [key, value] of Object.entries(req.headers)) {
            if (!drop.has(key)) headers[key] = value;
          }
          const url = new URL(official + path);
          if (url.origin !== official) throw new Error('Invalid Cloud Code destination');
          const started = performance.now();
          let forwardedBytes = 0;
          const transportFailure = (code, phase) => {
            const downstream = controller.signal.aborted || res.destroyed;
            if (downstream) code = 'CLIENT_DISCONNECTED';
            const status = timeoutCodes.has(code) ? 504 : 502;
            record('request-failed', downstream || res.headersSent ? undefined : status, undefined, {
              direction: downstream ? 'downstream' : 'upstream', phase, code, forwardedBytes,
              durationMs: Math.round(performance.now() - started),
            });
            if (downstream) {
              controller.abort();
              return controller.signal.reason;
            }
            return Object.assign(new Error(code), { status, transport: true });
          };
          let response;
          try {
            response = await send(url.href, {
              method: req.method,
              headers,
              body: nativeBody.length ? nativeBody : undefined,
              signal: controller.signal,
              redirect: 'manual',
              credentials: 'omit',
            });
          } catch (error) {
            throw transportFailure(transportCode(error), 'headers');
          }
          if (effectiveModel && /^[a-z0-9_.-]{1,100}$/i.test(effectiveModel)) {
            record('native-generation', response.status, effectiveModel);
          }
          const outgoing = Object.fromEntries([...response.headers].filter(([key]) => !drop.has(key) && key !== 'content-encoding'));
          if (!response.ok) {
            const retryAfter = response.headers.get('retry-after');
            const readErrorBody = async () => {
              try {
                return Buffer.from(await response.arrayBuffer());
              } catch (error) {
                throw transportFailure(transportCode(error), 'body');
              }
            };
            if (isFallback) {
              if (isSmartRouted && effectiveModel === model) {
                // The smart route failed and the original model also rejected
                // the call. Preserve its actual error if no further route works.
                originalNativeError = { status: response.status, headers: outgoing, body: await readErrorBody() };
              } else {
                await response.body?.cancel?.().catch(() => {});
              }
              throw Object.assign(new Error(`HTTP ${response.status}`), { status: response.status, retryAfter });
            }
            if (canRetry && (fallbackOnAnyError || isRetryableStatus(response.status))) {
              const errorBody = await readErrorBody();
              const err = new Error(`HTTP ${response.status}`);
              err.status = response.status;
              if (retryAfter) err.retryAfter = retryAfter;
              err.upstreamResponse = { status: response.status, headers: outgoing, body: errorBody };
              throw err;
            }
          }
          // Commit only on actual output, including a fallback notice. pipeline()
          // would destroy res on an upstream read error before we could recover.
          if (!response.ok) res.writeHead(response.status, outgoing);
          try {
            if (response.body) {
              for await (const chunk of Readable.fromWeb(response.body, { signal: controller.signal })) {
                if (!chunk.length) continue;
                if (!res.headersSent) {
                  res.writeHead(response.status, outgoing);
                  if (!isFallback || !isStreaming || outgoing['content-type']?.includes('text/event-stream')) {
                    await emit?.(NATIVE_STREAM_PASSTHROUGH);
                  }
                }
                const ready = res.write(chunk);
                forwardedBytes += chunk.length;
                if (!ready) await once(res, 'drain', { signal: controller.signal });
              }
            }
          } catch (error) {
            throw transportFailure(transportCode(error), 'body');
          }
          if (!res.headersSent && response.status === 200) throw transportFailure('EMPTY_RESPONSE', 'body');
          if (!res.headersSent) res.writeHead(response.status, outgoing);
          res.end();
        };

        const runExternal = async (target, emit, { isPrimary, isFallback, allowForeignToolState, cloneRequest, primaryConnection, primaryEffort }) => {
          if (res.headersSent) throw Object.assign(new Error('Response headers already sent'), { status: 400 });
          const attemptRequest = cloneRequest && envelope.request ? structuredClone(envelope.request) : envelope.request;
          if (isPrimary && primaryConnection) {
            await generate(primaryConnection, attemptRequest, primaryEffort, controller.signal, emit);
            return;
          }
          const effort = typeof target === 'object' && target ? target.effort : undefined;
          const accountId = typeof target === 'object' && target ? target.accountId : undefined;
          if (generateForTarget) {
            await generateForTarget(target, attemptRequest, effort, controller.signal, emit, {
              isFallback,
              allowForeignToolState,
              accountId,
            });
            return;
          }
          const resolved = resolveTargetEntry(target);
          if (!resolved || resolved.kind !== 'external') throw providerError('model_unavailable');
          await generate(resolved.row, attemptRequest, effort, controller.signal, emit, {
            isFallback,
            allowForeignToolState,
            accountId,
          });
        };

        let primaryTarget;
        let primaryKey;
        let primaryAccountId;
        let primaryConnection;
        let primaryEffort;
        let primaryLabel;
        let primaryIsNative = false;
        let primaryNativeModel;
        let isSmartRouted = false;
        let origTarget = null;
        let origKey = '';
        let origAccountId;
        let origEffort;
        let origLabel = '';

        // Resolve the request's original target up front so smart-routed subtasks
        // can automatically fall back to the default/original model first if the
        // routed target hits quota limits, errors, or becomes unavailable before output.
        if (externalModel(model)) {
          const rows = connections();
          const variant = resolveVariant(model, rows);
          if (variant) {
            const origConn = rows.find(row => row.id === variant.connectionId);
            if (origConn) {
              const baseKey = origConn.authType === 'custom' ? 'custom:' + origConn.id : 'chatgpt:' + origConn.model;
              const baseLabel = origConn.displayName || origConn.model;
              const acctId = origConn.authType === 'custom' ? undefined
                : (resolveToolAccountId?.(envelope.request?.contents) ?? eligibleChatGPTAccounts()[0]?.id);
              origKey = baseKey;
              origAccountId = acctId;
              origEffort = variant.effort;
              origLabel = baseLabel;
              origTarget = (acctId || variant.effort)
                ? { key: baseKey, ...(acctId ? { accountId: acctId } : {}), ...(variant.effort ? { effort: variant.effort } : {}), label: baseLabel }
                : baseKey;
            }
          }
        } else {
          origKey = /^[a-z0-9_.-]{1,100}$/i.test(model || '') ? 'native:' + model : 'native:default';
          origLabel = formatTargetLabel(origKey);
          origTarget = origKey;
        }

        if (smartEntry) {
          isSmartRouted = true;
          primaryKey = rawSmartTarget;
          primaryLabel = smartEntry.label;
          const smartEffort = smartMatch?.subtask === 'research'
            ? routing?.researchEffort || ''
            : smartMatch?.subtask === 'auxiliary'
              ? routing?.auxiliaryEffort || ''
              : '';
          record('smart-route', undefined, formatTargetLabel(rawSmartTarget, labelLookup));
          onRoutingEvent?.({
            type: 'smart-route',
            subtask: smartMatch?.subtask || '',
            fromKey: origKey,
            fromLabel: origKey ? formatTargetLabel(origKey, labelLookup) : '',
            toKey: rawSmartTarget,
            toLabel: formatTargetLabel(rawSmartTarget, labelLookup),
            reason: smartMatch?.subtask || '',
          });
          if (smartEntry.kind === 'native') {
            primaryIsNative = true;
            primaryNativeModel = smartEntry.model === 'default' ? undefined : smartEntry.model;
            primaryTarget = rawSmartTarget;
          } else {
            const parsedSmart = parseTargetKey(rawSmartTarget);
            primaryEffort = smartEffort || undefined;
            if (parsedSmart?.provider === 'chatgpt') {
              primaryAccountId = eligibleChatGPTAccounts()[0]?.id;
            }
            primaryTarget = (primaryAccountId || primaryEffort)
              ? { key: rawSmartTarget, ...(primaryAccountId ? { accountId: primaryAccountId } : {}), ...(primaryEffort ? { effort: primaryEffort } : {}), label: primaryLabel }
              : rawSmartTarget;
          }
        } else if (externalModel(model)) {
          const rows = connections();
          const variant = resolveVariant(model, rows);
          if (!variant) throw providerError('model_unavailable');
          const connection = rows.find(row => row.id === variant.connectionId);
          primaryConnection = connection;
          primaryEffort = variant.effort;
          primaryLabel = connection.displayName || connection.model;
          if (connection.authType === 'custom') {
            primaryKey = 'custom:' + connection.id;
            primaryTarget = primaryKey;
          } else {
            primaryKey = 'chatgpt:' + connection.model;
            primaryAccountId = resolveToolAccountId?.(envelope.request?.contents) ?? eligibleChatGPTAccounts()[0]?.id;
            primaryTarget = primaryAccountId ? { key: primaryKey, accountId: primaryAccountId, label: primaryLabel } : primaryKey;
          }
        } else {
          primaryIsNative = true;
          primaryKey = /^[a-z0-9_.-]{1,100}$/i.test(model) ? 'native:' + model : 'native:default';
          primaryTarget = primaryKey;
          primaryLabel = formatTargetLabel(primaryKey);
        }

        // Decouple main-chat auto-fallback from subtask smart routing (Plan B):
        // - Background auxiliary calls (titles/summaries) NEVER enter the main fallback chain;
        //   if smart-routed, they fall back only to their original lightweight model.
        // - Smart-routed research subagents fall back to the original main model FIRST;
        //   only if that original model itself hits a retryable error (429/5xx) and main
        //   auto-fallback is enabled do they continue along the original model's fallback chain.
        // - Main chat (and unrouted research running on the main model) uses normal fallback.
        const candidates = [];
        if (subtask === 'auxiliary') {
          if (isSmartRouted && origTarget && origKey && origKey !== primaryKey) {
            candidates.push(origTarget);
          }
        } else if (isSmartRouted) {
          const origFallbackCandidate = origTarget && origKey && origKey !== primaryKey
            ? (typeof origTarget === 'object'
              ? { ...origTarget, requireRetryableToContinue: true }
              : { key: origTarget, label: origLabel || formatTargetLabel(origTarget, labelLookup), requireRetryableToContinue: true })
            : null;
          if (origFallbackCandidate) candidates.push(origFallbackCandidate);
          if (routing && origKey) {
            const origChain = buildFallbackCandidates({
              routing,
              primaryKey: origKey,
              primaryAccountId: origAccountId,
              primaryEffort: origEffort,
              primaryLabel: origLabel,
            });
            for (const item of origChain) {
              const itemKey = typeof item === 'string' ? item : item?.key;
              if (!itemKey) continue;
              if (itemKey === primaryKey && (!item?.accountId || item.accountId === primaryAccountId)) continue;
              candidates.push(item);
            }
          }
        } else if (routing) {
          candidates.push(...buildFallbackCandidates({
            routing,
            primaryKey,
            primaryAccountId,
            primaryEffort,
            primaryLabel,
          }));
        }

        if (candidates.length > 0) {
          const targetKey = item => (typeof item === 'string' ? item : item?.key || '');
          await executeWithFallback({
            primaryTarget,
            candidates,
            request: envelope.request,
            signal: controller.signal,
            onChunk: writeSseChunk,
            labelLookup,
            cooldowns,
            emitNotice: isStreaming,
            fallbackOnAnyPrimaryError: isSmartRouted && origKey !== primaryKey,
            onCooldownSkip: ({ from, to, cooldown }) => {
              const fromKey = targetKey(from);
              const toKey = targetKey(to);
              const fromLabel = formatTargetLabel(from, labelLookup);
              const toLabel = formatTargetLabel(toKey || to, labelLookup);
              const reason = cooldown?.reason || 'cooldown';
              record('cooldown-skip', undefined, toLabel, { from: fromLabel, reason });
              onRoutingEvent?.({
                type: 'cooldown-skip',
                fromKey,
                fromLabel,
                toKey,
                toLabel,
                reason,
              });
            },
            onFallback: ({ from, to, error }) => {
              const fromKey = targetKey(from);
              const toKey = targetKey(to);
              const fromLabel = formatTargetLabel(from, labelLookup);
              const toLabel = formatTargetLabel(toKey || to, labelLookup);
              const reason = formatFallbackReason(error);
              record('fallback', undefined, toLabel, { from: fromLabel, reason });
              onRoutingEvent?.({
                type: 'fallback',
                fromKey,
                fromLabel,
                toKey,
                toLabel,
                reason,
              });
            },
            runTarget: async (target, emit) => {
              const isPrimary = target === primaryTarget;
              if (isPrimary) {
                if (primaryIsNative) {
                  await forwardNative(primaryNativeModel, emit, {
                    isFallback: false,
                    canRetry: true,
                    fallbackOnAnyError: isSmartRouted && origKey !== primaryKey,
                  });
                } else {
                  await runExternal(target, emit, {
                    isPrimary: !isSmartRouted,
                    isFallback: false,
                    allowForeignToolState: isSmartRouted,
                    cloneRequest: true,
                    primaryConnection,
                    primaryEffort,
                  });
                }
                return;
              }
              const parsed = parseTargetKey(typeof target === 'string' ? target : target?.key || '');
              if (parsed?.provider === 'native') {
                await forwardNative(parsed.id === 'default' ? undefined : parsed.id, emit, { isFallback: true, canRetry: false });
              } else {
                await runExternal(target, emit, {
                  isPrimary: false,
                  isFallback: true,
                  allowForeignToolState: true,
                  cloneRequest: true,
                });
              }
            },
          });
          finishExternal();
          return;
        }

        if (primaryIsNative) {
          await forwardNative(primaryNativeModel, undefined, { isFallback: false, canRetry: false });
          return;
        }
        await runExternal(primaryTarget, writeSseChunk, {
          isPrimary: !isSmartRouted,
          isFallback: false,
          allowForeignToolState: isSmartRouted,
          cloneRequest: false,
          primaryConnection,
          primaryEffort,
        });
        finishExternal();
        return;
      }
      const headers = {};
      for (const [key, value] of Object.entries(req.headers)) {
        if (!drop.has(key)) headers[key] = value;
      }
      const url = new URL(official + path);
      if (url.origin !== official) throw new Error('Invalid Cloud Code destination');
      const response = await send(url.href, { method: req.method, headers,
        body: body.length ? body : undefined, signal: controller.signal, redirect: 'manual', credentials: 'omit' });
      // fetch delivers decompressed bytes and recalculates body framing.
      const outgoing = Object.fromEntries([...response.headers].filter(([key]) => !drop.has(key) && key !== 'content-encoding'));
      if (pathname === catalog && !response.ok) onCatalogue([], providerError('catalogue_failed', {detail:'HTTP ' + response.status}));
      if (pathname === catalog && response.ok) {
        const raw = await response.text();
        try {
          const rows = connections();
          const merged = injectCatalogue(JSON.parse(raw), rows, slots);
          const visible = new Set(merged.catalogue.agentModelSorts?.flatMap(sort => sort.groups?.[0]?.modelIds || []));
          const registered = new Set([...merged.variants].filter(([id]) => visible.has(id)).map(([, variant]) => variant.connectionId));
          res.writeHead(response.status, outgoing).end(JSON.stringify(merged.catalogue));
          onCatalogue(rows.filter(row => registered.has(row.id)), registered.size < rows.length ? providerError('partial_catalogue') : '', merged.catalogue);
          record('catalogue', merged.variants.size);
        } catch (error) {
          onCatalogue([], error.diagnostic ? error : providerError('catalogue_failed', {detail:error.message}));
          res.writeHead(response.status, outgoing).end(raw);
        }
        return;
      }
      res.writeHead(response.status, outgoing);
      if (response.body) await pipeline(Readable.fromWeb(response.body), res);
      else res.end();
    } catch (error) {
      if (controller.signal.aborted) return;
      const upstream = originalNativeError || error.upstreamResponse;
      if (!res.headersSent && upstream) {
        res.writeHead(upstream.status, upstream.headers).end(upstream.body);
        return;
      }
      if (!error.transport) record('request-failed', Number.isInteger(error.status) ? error.status : undefined);
      if (res.headersSent) res.destroy();
      else {
        const code = error.transport ? error.status : 400;
        const status = code === 504 ? 'DEADLINE_EXCEEDED' : code === 502 ? 'UNAVAILABLE' : 'FAILED_PRECONDITION';
        res.writeHead(code, { 'content-type': 'application/json' }).end(JSON.stringify({
          error: { code, message: error.message, status }
        }));
      }
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { endpoint: 'http://127.0.0.1:' + server.address().port + prefix,
    close() { server.close(); server.closeAllConnections(); } };
}

module.exports = { startBridge };
