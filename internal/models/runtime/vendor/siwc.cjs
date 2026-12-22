'use strict';
const {providerError, atomicWrite} = require('../diagnostics.cjs');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const { once } = require('node:events');
const { beginAuthFeedback } = require('../auth-feedback.cjs');
const CHATGPT_AUTH_ISSUER = 'https://auth.openai.com';
const OPENAI_API_BASE_URL = 'https://api.openai.com/v1';
const subscriptionScope = 'chatgpt.tokens.use.direct';
const CLOCK_SKEW_SECONDS = 60;
const grantErrors = new Set('invalid_grant invalid_refresh_token token_expired refresh_token_expired refresh_token_invalidated refresh_token_reused'.split(' '));
const subscriptionErrors = {
  subscription_sharing_usage_limit_exceeded: 'quota',
  subscription_sharing_user_not_eligible: 'ineligible',
  subscription_sharing_unsupported_capability: 'unsupported',
  subscription_sharing_route_not_supported: 'unsupported',
  subscription_sharing_invalid_user: 'identity',
  subscription_sharing_usage_unavailable: 'unavailable',
  subscription_sharing_user_unavailable: 'unavailable',
  chatpass_v2_scope_not_authorized: 'reauthorize',
  chatpass_v2_invalid_authorization_context: 'reauthorize',
  access_denied: 'auth_denied',
  model_not_found: 'model_unavailable',
};
function chatGPTRequestError(body, status) {
  let value = body;
  for (let i = 0; i < 4; i++) {
    const next = value?.error ?? value?.detail;
    if (!next) break;
    value = next;
  }
  const raw = typeof value === 'string' ? value : value?.code;
  const code = typeof raw === 'string' ? raw.replace(/^subscription_sharing_v2_/, 'subscription_sharing_') : '';
  if (grantErrors.has(code)) return providerError('expired', {code});
  if (Object.hasOwn(subscriptionErrors, code)) return providerError(subscriptionErrors[code], {code, detail:code});
  const fallback = {401:'sign_in', 403:'auth_denied', 429:'rate_limit'};
  const identifiers = [typeof value === 'string' ? code : value?.code, value?.param, Array.isArray(value?.[0]?.loc) ? value[0].loc.join('.') : undefined]
    .filter(item => typeof item === 'string' && /^[a-zA-Z0-9_.:[\]-]{1,100}$/.test(item));
  const diagnostics = [Number.isInteger(status) && status >= 100 && status <= 599 ? `HTTP ${status}` : '', ...identifiers].filter(Boolean);
  const key = fallback[status] || (status >= 500 ? 'unavailable' : 'request_failed');
  return providerError(key, {code:'siwc_request_failed', detail:diagnostics.join(', ')});
}
function wait(promise, signal) {
  if (!signal) return promise;
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    if (signal.aborted) abort();
    else signal.addEventListener('abort', abort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}
function createChatGPTAuth({ storageFile, encryption, issuer = CHATGPT_AUTH_ISSUER, resourceUrl = OPENAI_API_BASE_URL,
  redirectPort = 0, openBrowser, fetch: remote = (...args) => fetch(...args), now = Date.now, sendHostId = false }) {
  let epoch = 0, login, rotation, metadata, keys;
  const empty = { status: 'disconnected', scopes: [] };
  function storageReady() {
    if (!encryption.isAvailable()) throw providerError('key_store');
  }
  function read() {
    storageReady();
    let contents;
    try { contents = fs.readFileSync(storageFile, 'utf8'); }
    catch (error) { if (error.code === 'ENOENT') return { ...empty }; throw error; }
    try {
      const value = JSON.parse(contents);
      if (value.version !== 1 || typeof value.encrypted !== 'string') throw new Error();
      const data = JSON.parse(encryption.decrypt(Buffer.from(value.encrypted, 'base64')));
      if (!['connected', 'disconnected', 'reauth_required'].includes(data.status) || !Array.isArray(data.scopes)) throw new Error();
      return data;
    } catch {
      throw providerError('login_store', {code:'unreadable_login'});
    }
  }
  function write(value) {
    storageReady();
    atomicWrite(storageFile, JSON.stringify({ version: 1, encrypted: Buffer.from(encryption.encrypt(JSON.stringify(value))).toString('base64') }), { mode: 0o600, mkdir: 0o700 });
  }
  function getStatus() {
    const value = read();
    return { status: value.status, sharing: value.status === 'connected' && Boolean(value.credentials) && value.scopes.includes(subscriptionScope),
      ...(value.identity ? { account: value.identity } : {}) };
  }
  async function json(url, init = {}, timeout = 15000) {
    const deadline = AbortSignal.timeout(timeout);
    const signal = init.signal ? AbortSignal.any([init.signal, deadline]) : deadline;
    const response = await remote(url, { ...init, signal, redirect: 'error' });
    const result = await response.json().catch(() => null);
    signal.throwIfAborted();
    if (!response.ok) throw chatGPTRequestError(result, response.status);
    return result;
  }
  function discover() {
    metadata ??= json(`${issuer}/.well-known/openid-configuration`).then(data => {
      if (data?.issuer !== issuer) throw providerError('login_retry', {detail:'openid-configuration'});
      for (const key of ['authorization_endpoint', 'token_endpoint', 'jwks_uri', 'revocation_endpoint']) {
        if (key === 'revocation_endpoint' && data[key] === undefined) continue;
        const url = new URL(data[key]);
        if (url.origin !== issuer || url.username || url.password || url.hash) throw providerError('login_retry', {detail:'openid-configuration'});
      }
      return data;
    }).catch(error => { metadata = undefined; throw error; });
    return metadata;
  }
  async function verify(token, clientId, nonce, at = now()) {
    const invalid = () => providerError('identity', {code:'invalid_id_token'});
    if (typeof token !== 'string' || token.length > 65536) throw invalid();
    const pieces = token.split('.');
    if (pieces.length !== 3 || pieces.some(p => !/^[\w-]+$/.test(p))) throw invalid();
    let header, claims;
    try {
      [header, claims] = pieces.slice(0, 2).map(p => JSON.parse(Buffer.from(p, 'base64url')));
    } catch { throw invalid(); }
    if (header?.alg !== 'RS256' || (header.kid !== undefined && typeof header.kid !== 'string') || header.crit !== undefined || !claims) throw invalid();
    let key;
    try {
      const { jwks_uri } = await discover();
      const find = set => {
        const eligible = set?.keys?.filter(k => k?.kty === 'RSA' && (!k.alg || k.alg === 'RS256') && (!k.use || k.use === 'sig') && (!k.key_ops || k.key_ops.includes('verify'))) || [];
        return header.kid === undefined ? (eligible.length === 1 ? eligible[0] : undefined) : eligible.find(k => k.kid === header.kid);
      };
      key = find(keys);
      if (!key) key = find(keys = await json(jwks_uri));
      key = crypto.createPublicKey({ key, format: 'jwk' });
      if (key.asymmetricKeyDetails.modulusLength < 2048) throw new Error();
    } catch { throw providerError('signing_keys', {code:'identity_verification_unavailable'}); }
    if (!crypto.verify('RSA-SHA256', Buffer.from(pieces.slice(0, 2).join('.')), key, Buffer.from(pieces[2], 'base64url'))) throw invalid();
    const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (claims.iss !== issuer || !aud.includes(clientId) || aud.some(a => typeof a !== 'string') ||
        ((aud.length > 1 || claims.azp !== undefined) && claims.azp !== clientId) ||
        typeof claims.sub !== 'string' || !claims.sub || !Number.isFinite(claims.iat) || !Number.isFinite(claims.exp) ||
        claims.exp <= at / 1000 - CLOCK_SKEW_SECONDS || claims.iat > at / 1000 + CLOCK_SKEW_SECONDS ||
        (claims.nbf !== undefined && (!Number.isFinite(claims.nbf) || claims.nbf > at / 1000 + CLOCK_SKEW_SECONDS)) ||
        (nonce !== undefined && claims.nonce !== nonce)) throw invalid();
    return { subject: claims.sub, identity: Object.fromEntries(['name', 'email'].filter(k => typeof claims[k] === 'string').map(k => [k, claims[k]])) };
  }
  function fields(data, priorScopes, refresh = false, priorRefreshToken) {
    const bad = () => providerError('incomplete_auth', {code:'invalid_token_response'});
    const scope = data?.scope ?? priorScopes?.join(' ');
    if (typeof scope !== 'string') throw bad();
    const scopes = scope.split(/\s+/).filter(Boolean);
    if (!data.access_token && !refresh && !scopes.includes(subscriptionScope) && !scopes.includes('offline_access')) return { scopes };
    const refreshToken = refresh && data.refresh_token === undefined ? priorRefreshToken : data.refresh_token;
    if (typeof data.access_token !== 'string' || !data.access_token || !/^bearer$/i.test(data.token_type) ||
        !Number.isFinite(data.expires_in) || data.expires_in <= 0 || !Number.isFinite(now() + data.expires_in * 1000) ||
        ((refresh || scopes.includes('offline_access')) && (typeof refreshToken !== 'string' || !refreshToken))) throw bad();
    return { scopes, credentials: { accessToken: data.access_token, refreshToken,
      expiresAt: now() + data.expires_in * 1000, earliestRefreshAt: data.earliest_refresh_at } };
  }
  async function tokens(params, signal) {
    const config = await wait(discover(), signal);
    return json(config.token_endpoint, { method: 'POST', body: new URLSearchParams({ ...params, resource: resourceUrl }), signal }, 30000);
  }
  const random = () => crypto.randomBytes(32).toString('base64url');
  const hash = (value, encoding) => crypto.createHash('sha256').update(value).digest(encoding);
  const mismatch = () => providerError('account_mismatch');
  function current(id, signal) {
    signal?.throwIfAborted();
    if (epoch !== id) throw providerError('auth_changed');
  }
  async function signIn(options = {}) {
    if (login || rotation) throw providerError('busy');
    const saved = read();
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(600000), ...(options.signal ? [options.signal] : [])]);
    const id = ++epoch;
    login = controller;
    let server, finishPage;
    try {
      const state = random(), nonce = random(), verifier = random();
      const previous = saved.clientId;
      const config = await wait(discover(), signal);
      current(id, signal);
      let resolve, reject, settled = false;
      const callback = new Promise((ok, bad) => { resolve = ok; reject = bad; });
      callback.catch(() => {});
      server = http.createServer({ requestTimeout: 15000, headersTimeout: 10000 }, (req, res) => {
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Referrer-Policy', 'no-referrer');
        res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
        const host = `127.0.0.1:${server.address()?.port}`;
        let url;
        try { url = new URL(req.url, `http://${host}`); } catch { return res.writeHead(400).end(); }
        if (settled || req.method !== 'GET' || req.headers.host !== host || url.origin !== `http://${host}` || url.pathname !== '/auth/callback') return res.writeHead(404).end();
        const query = url.searchParams;
        const states = query.getAll('state');
        const received = Buffer.from(states[0] || '');
        if (states.length !== 1 || received.length !== state.length || !crypto.timingSafeEqual(received, Buffer.from(state))) return res.writeHead(400).end('Invalid state');
        settled = true;
        finishPage = beginAuthFeedback(res, req.headers['accept-language']);
        if (query.has('error')) return reject(chatGPTRequestError({ error: query.get('error') }));
        const code = query.get('code'), clientId = query.get('client_id') ?? previous;
        if (!code || query.getAll('code').length !== 1 || query.getAll('client_id').length > 1 ||
            !/^[\w-]{1,200}$/.test(clientId || '') || clientId === 'dynamic_agent_client' || (previous && previous !== clientId)) {
          return reject(providerError('login_retry', {detail:'client_id'}));
        }
        resolve({ code, clientId });
      });
      server.on('error', () => reject(providerError('callback')));
      server.listen(redirectPort, '127.0.0.1');
      try { await once(server, 'listening'); }
      catch { throw providerError('callback'); }
      current(id, signal);
      const redirect_uri = `http://127.0.0.1:${server.address().port}/auth/callback`;
      const url = new URL(config.authorization_endpoint);
      const hostId = saved.hostId ?? `urn:uuid:${crypto.randomUUID()}`;
      if (sendHostId && !saved.hostId) write({ ...saved, hostId });
      url.search = new URLSearchParams({ client_id: previous || 'dynamic_agent_client', response_type: 'code', redirect_uri,
        scope: `openid profile email offline_access resource.invoke ${subscriptionScope}`, resource: resourceUrl, state, nonce,
        code_challenge_method: 'S256', code_challenge: hash(verifier, 'base64url'),
        ...(!previous ? { agent_name_hint: 'Regravity' } : {}),
        ...(saved.identity?.email ? { login_hint: saved.identity.email } : {}),
        ...(options.reconsent ? { prompt: 'consent' } : {}), ...(sendHostId ? { ext_agent_host_id: hostId } : {}) });
      await wait(Promise.resolve((options.openBrowser || openBrowser)(url.href)), signal);
      const { code, clientId } = await wait(callback, signal);
      current(id, signal);
      write({ ...saved, clientId, hostId });
      const data = await tokens({ grant_type: 'authorization_code', code, client_id: clientId, code_verifier: verifier, redirect_uri }, signal);
      const identity = await wait(verify(data?.id_token, clientId, nonce), signal);
      if (saved.subject && saved.subject !== identity.subject) throw mismatch();
      current(id, signal);
      write({ status: 'connected', clientId, hostId, ...identity, ...fields(data) });
      const status = getStatus();
      if (options.onConnected) await options.onConnected();
      finishPage(status.sharing ? 'success' : 'limited');
      return status;
    } catch (error) {
      finishPage?.(error.code === 'access_denied' || error.code === 'auth_denied' ? 'denied' : error.code === 'account_exists' ? 'duplicate' : 'failed');
      if (error?.name === 'TimeoutError' && !options.signal?.aborted) {
        throw providerError('login_retry', { code: 'login_timeout', detail: 'timeout' });
      }
      throw error;
    } finally {
      server?.close();
      if (login === controller) login = undefined;
    }
  }
  async function refresh(saved, task) {
    const {id} = task;
    try {
      let pending = saved.pendingRefresh;
      let next;
      if (pending) {
        next = pending.fields;
        task.revocationToken = next.credentials.refreshToken;
      }
      else {
        if (!saved.credentials.refreshToken) throw chatGPTRequestError({ error: 'invalid_grant' });
        const data = await tokens({ grant_type: 'refresh_token', client_id: saved.clientId, refresh_token: saved.credentials.refreshToken }, AbortSignal.timeout(60000));
        if (typeof data.refresh_token === 'string') task.revocationToken = data.refresh_token;
        else if (data.refresh_token === undefined) {
          // Distinguish a valid non-rotating refresh from an unknown outcome at sign-out.
          next = fields(data, saved.scopes, true, saved.credentials.refreshToken);
          if (data.id_token === undefined) task.refreshTokenUnchanged = true;
        }
        if (data.id_token !== undefined) {
          if (task.revocationToken || data.refresh_token !== undefined) current(id);
          next ??= fields(data, saved.scopes, true, saved.credentials.refreshToken);
          pending = { fields: next, token: data.id_token, receivedAt: now() };
          if (epoch === id) write({ ...saved, pendingRefresh: pending });
        } else {
          current(id);
          next ??= fields(data, saved.scopes, true, saved.credentials.refreshToken);
        }
      }
      let identity;
      if (pending) {
        identity = await verify(pending.token, saved.clientId, undefined, pending.receivedAt);
        if (saved.subject !== identity.subject) throw mismatch();
        if (!task.revocationToken) task.refreshTokenUnchanged = true;
      }
      current(id);
      const result = { ...saved, ...next, ...identity };
      delete result.pendingRefresh;
      write(result);
      return result;
    } catch (error) {
      current(id);
      if (grantErrors.has(error.code) || ['invalid_id_token', 'invalid_token_response', 'account_mismatch'].includes(error.code)) {
        const { credentials, pendingRefresh, ...rest } = saved;
        write({ ...rest, status: 'reauth_required', scopes: [] });
      }
      throw error;
    }
  }
  async function getAccessToken(signal) {
    if (login) throw providerError('busy');
    const id = epoch;
    current(id, signal);
    let saved = read();
    if (saved.status !== 'connected') throw providerError('sign_in');
    if (!saved.scopes.includes(subscriptionScope) || !saved.credentials) throw providerError('reauthorize');
    const earliest = saved.credentials.earliestRefreshAt;
    const after = typeof earliest === 'number' ? earliest * 1000 : Date.parse(earliest);
    if (saved.pendingRefresh || (saved.credentials.expiresAt <= now() + 60000 && !(after > now()))) {
      if (rotation?.id !== id) {
        const task = { id };
        rotation = task;
        task.promise = refresh(saved, task).finally(() => { if (rotation === task) rotation = undefined; });
      }
      saved = await wait(rotation.promise, signal);
    }
    current(id, signal);
    if (!saved.scopes.includes(subscriptionScope)) throw providerError('reauthorize');
    if (saved.credentials.expiresAt <= now()) throw providerError('refresh_unavailable');
    return saved.credentials.accessToken;
  }
  async function signOut() {
    ++epoch;
    login?.abort();
    const saved = read();
    const inFlight = rotation;
    write({ ...empty, hostId: saved.hostId });
    if (inFlight) await inFlight.promise.catch(() => {});
    const token = inFlight?.revocationToken || saved.pendingRefresh?.fields.credentials.refreshToken || saved.credentials?.refreshToken;
    let remoteRevoked = false;
    if (token) {
      const config = await discover().catch(() => ({}));
      if (config.revocation_endpoint) for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const response = await remote(config.revocation_endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
            body: new URLSearchParams({ token, token_type_hint: 'refresh_token', client_id: saved.clientId }) });
          await response.body?.cancel();
          if (response.status === 200) {
            remoteRevoked = !inFlight || !!inFlight.revocationToken || inFlight.refreshTokenUnchanged === true;
          }
          if (response.status < 500) break;
        } catch { /* Retry once without exposing the credential. */ }
      }
    }
    const warningError = !remoteRevoked && (token || saved.credentials) ? providerError('remote_revoke_unconfirmed') : undefined;
    return { ...getStatus(), remoteRevoked, warning: warningError?.message, warningDiagnostic: warningError?.diagnostic };
  }
  return { signIn, signOut, getStatus, getSubject: () => read().subject, getAccessToken };
}
module.exports = { createChatGPTAuth, OPENAI_API_BASE_URL, CHATGPT_AUTH_ISSUER, chatGPTRequestError };
