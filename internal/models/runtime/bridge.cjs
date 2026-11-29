'use strict';
const {providerError} = require('./diagnostics.cjs');

const http = require('node:http');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const path = require('node:path');
const { once } = require('node:events');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { injectCatalogue, resolveVariant, externalModel } = require('./vendor/native-models.cjs');

const toolState = require('./tool-state.cjs');

const catalog = '/v1internal:fetchAvailableModels';
const generation = '/v1internal:streamGenerateContent';
// Read-only Cloud Code routes also serve the native project and plugin menus.
const nativeGet = /^\/v1internal(?:\/(?:agentPlugins(?:\/[\w-]+)?|buildWithGooglePlugins|cascadeNuxes|webDocsOptions|health)|:(?:getCodeAssistGlobalUserSetting|listAgents|listCloudAICompanionProjects|listInstances|listRemoteRepositories|marketplaces))$/;
const drop = new Set(['host', 'connection', 'transfer-encoding', 'content-length',
  'accept-encoding', 'proxy-authorization', 'proxy-connection', 'keep-alive', 'upgrade', 'te', 'trailer']);

async function bodyBytes(request) {
  let size = 0;
  const chunks = [];
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 64 * 1024 * 1024) throw new Error('Request exceeds 64 MiB');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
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
async function startBridge({ official, connections, slots, generate, send, record, onCatalogue = () => {}, languageProcess, authorize = languagePeer(languageProcess) }) {
  const prefix = '/regravity';
  const server = http.createServer(async (req, res) => {
    const controller = new AbortController();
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
      let nativeModel;
      let body = await bodyBytes(req);
      if (pathname === generation) {
        const envelope = JSON.parse(body);
        const model = envelope.model ?? envelope.request?.model;
        if (externalModel(model)) {
          const rows = connections();
          const variant = resolveVariant(model, rows);
          if (!variant) throw providerError('model_unavailable');
          const connection = rows.find(row => row.id === variant.connectionId);
          await generate(connection, envelope.request, variant.effort, controller.signal, async chunk => {
            if (!res.headersSent) res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
            if (!res.write('data: ' + JSON.stringify({ response: chunk }) + '\r\n\r\n')) {
              await once(res, 'drain', { signal: controller.signal });
            }
          });
          res.end();
          return;
        }
        if (toolState.restore(envelope.request?.contents)) body = Buffer.from(JSON.stringify(envelope));
        if (/^[a-z0-9_.-]{1,100}$/i.test(model)) nativeModel = model;
      }
      const headers = {};
      for (const [key, value] of Object.entries(req.headers)) {
        if (!drop.has(key)) headers[key] = value;
      }
      const url = new URL(official + path);
      if (url.origin !== official) throw new Error('Invalid Cloud Code destination');
      const response = await send(url.href, { method: req.method, headers,
        body: body.length ? body : undefined, signal: controller.signal, redirect: 'manual', credentials: 'omit' });
      if (nativeModel) record('native-generation', response.status, nativeModel);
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
      record('request-failed', Number.isInteger(error.status) ? error.status : undefined);
      if (res.headersSent) res.destroy();
      else res.writeHead(400, { 'content-type': 'application/json' }).end(JSON.stringify({
        error: { code: 400, message: error.message, status: 'FAILED_PRECONDITION' }
      }));
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { endpoint: 'http://127.0.0.1:' + server.address().port + prefix,
    close() { server.close(); server.closeAllConnections(); } };
}

module.exports = { startBridge };
