'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { app } = require('electron');

async function startControl(directory, manage) {
  const key = randomBytes(32).toString('hex');
  const descriptor = path.join(directory, 'control.json');
  const server = http.createServer(async (req, res) => {
    if (req.method !== 'POST' || req.url !== '/accounts' || req.headers.origin ||
        req.headers.host !== '127.0.0.1:' + server.address().port ||
        req.headers.authorization !== 'Bearer ' + key || req.headers['content-type'] !== 'application/json') {
      res.writeHead(403).end(); return;
    }
    res.setHeader('content-type', 'application/json');
    res.setHeader('cache-control', 'no-store');
    try {
      let length = 0;
      const chunks = [];
      for await (const chunk of req) {
        chunks.push(chunk); length += chunk.length;
        if (length > 2 * 1024 * 1024) throw Error('Invalid account request.');
      }
      const { action, value } = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      const cancel = new AbortController();
      res.once('close', () => { if (!res.writableFinished) cancel.abort(); });
      if (res.destroyed) cancel.abort();
      res.end(JSON.stringify(await manage(action, value, cancel.signal)));
    } catch (error) {
      res.writeHead(400).end(JSON.stringify({error: error.message, diagnostic: error.diagnostic}));
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const config = JSON.stringify({ port: server.address().port, key });
  const tmp = descriptor + '.' + process.pid;
  try {
    fs.writeFileSync(tmp, config, {mode: 0o600});
    fs.renameSync(tmp, descriptor);
  } catch (error) { server.close(); throw error; }
  app.once('will-quit', () => {
    server.close(); server.closeAllConnections();
    try { if (fs.readFileSync(descriptor, 'utf8') === config) fs.unlinkSync(descriptor); } catch {}
  });
}
module.exports = { startControl };
