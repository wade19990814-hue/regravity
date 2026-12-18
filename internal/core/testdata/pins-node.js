const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const Module = require('node:module');
const path = require('node:path');

const tempDir = process.argv[2];
assert.ok(tempDir, 'tempDir required');

const bmPath = path.join(tempDir, 'session-bookmarks.json');
process.env.REGRAVITY_BOOKMARKS_PATH = bmPath;

const fragmentPath = path.resolve(__dirname, '../../../assets/patches/pins-main.jsfrag');
const fragmentSrc = fs.readFileSync(fragmentPath, 'utf8');

async function main() {
  const lsCalls = [];
  let lsOnline = true;
  const newConvId = 'cccccccc-3333-4444-5555-666666666666';

  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      lsCalls.push({ url: req.url, csrf: req.headers['x-codeium-csrf-token'], body: body ? JSON.parse(body) : null });
      if (!lsOnline) {
        res.writeHead(503, { 'Content-Type': 'application/json' });
        res.end('{}');
        return;
      }
      if (req.url === '/product.v1.ConversationService/GetConversation') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          conversation: {
            annotations: { title: 'Refactor Auth' },
            metadata: {
              projectId: 'proj-alpha',
              environmentId: 'env-local',
            },
          },
        }));
        return;
      }
      if (req.url === '/product.v1.ConversationService/CreateConversation') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          conversation: { id: newConvId },
        }));
        return;
      }
      res.writeHead(404);
      res.end();
    });
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const lsBaseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const handlers = new Map();
    const sentEvents = [];
    const loadedUrls = [];
    let clipboardText = '';

    const fakeWebContents = {
      id: 1,
      isDestroyed: () => false,
      getURL: () => 'http://127.0.0.1:43123/c/aaaaaaaa-1111-2222-3333-444444444444',
      send: (channel, payload) => sentEvents.push({ channel, payload }),
    };
    const fakeWin = {
      webContents: fakeWebContents,
      isDestroyed: () => false,
      isMinimized: () => false,
      restore() {},
      show() {},
      focus() {},
    };

    const mocks = {
      electron: {
        ipcMain: {
          handle: (ch, fn) => handlers.set(ch, fn),
        },
        clipboard: {
          writeText: text => { clipboardText = String(text); },
        },
        BrowserWindow: {
          fromWebContents: () => fakeWin,
          getAllWindows: () => [fakeWin],
        },
        net: {
          fetch: (url, init) => fetch(url, init),
        },
      },
      './utils': {
        isLocalHubTopFrame: event => Boolean(event?.trusted),
        getLocalHubWindows: () => [fakeWin],
        getLastFocusedLocalHubWindow: () => fakeWin,
        getHubWebContents: w => w?.webContents,
        loadHubWindowUrl: (_w, url) => loadedUrls.push(url),
      },
      './languageServer': {
        getLsBaseUrl: () => (lsOnline ? lsBaseUrl : ''),
        getLsCsrfToken: () => 'test-csrf-token',
      },
    };

    const origLoad = Module._load;
    Module._load = function (request, parent, isMain) {
      if (Object.prototype.hasOwnProperty.call(mocks, request)) return mocks[request];
      return origLoad.apply(this, arguments);
    };
    try {
      const loader = new Function('require', 'process', fragmentSrc);
      loader(req => Module._load(req, module, false), process);
    } finally {
      Module._load = origLoad;
    }

    const trustedEvent = { trusted: true, sender: fakeWebContents };
    const untrustedEvent = { trusted: false, sender: fakeWebContents };
    const sid = 'aaaaaaaa-1111-2222-3333-444444444444';

    // 1. Untrusted frames are rejected for all IPC handlers.
    assert.equal(await handlers.get('regravity:pins-list')(untrustedEvent, sid), null);
    assert.equal(await handlers.get('regravity:pins-save')(untrustedEvent, {
      sessionId: sid, role: 'user', stepIndex: 0, excerpt: 'bad',
    }), null);
    assert.equal(await handlers.get('regravity:pins-delete')(untrustedEvent, 'x', sid), null);
    assert.equal(await handlers.get('regravity:pins-copy')(untrustedEvent, 'x'), false);
    assert.equal(await handlers.get('regravity:pins-take-draft')(untrustedEvent, sid), '');
    assert.equal(await handlers.get('regravity:pins-handoff')(untrustedEvent, sid), null);
    assert.equal(fs.existsSync(bmPath), false);

    // 2. Trusted saves persist atomically, respect dedupe rules, and broadcast.
    const saveMsg = await handlers.get('regravity:pins-save')(trustedEvent, {
      sessionId: sid,
      sessionTitle: 'Refactor Auth',
      workspace: 'regravity',
      role: 'assistant',
      stepIndex: 3,
      excerpt: 'Use single-flight mutex and bearer sk-secret12345678901234567890',
      note: 'Core decision',
      pinnedToMemory: true,
    });
    assert.ok(saveMsg && saveMsg.saved);
    assert.equal(saveMsg.sessionPins.length, 1);
    assert.equal(saveMsg.saved.pinnedToMemory, true);
    assert.ok(fs.existsSync(bmPath));
    assert.equal(sentEvents.some(e => e.channel === 'regravity:pins-changed'), true);

    // Re-saving same stepIndex updates in place rather than duplicating.
    const updateMsg = await handlers.get('regravity:pins-save')(trustedEvent, {
      sessionId: sid,
      role: 'assistant',
      stepIndex: 3,
      excerpt: 'Use single-flight mutex and bearer sk-secret12345678901234567890',
      note: 'Core decision v2',
      pinnedToMemory: true,
    });
    assert.equal(updateMsg.sessionPins.length, 1);
    assert.equal(updateMsg.saved.note, 'Core decision v2');

    // Multiple selection excerpts on the same step coexist, as do sticky notes.
    const sel1 = await handlers.get('regravity:pins-save')(trustedEvent, {
      sessionId: sid,
      role: 'assistant',
      stepIndex: 3,
      isSelection: true,
      anchorHash: 'aaaa1111',
      excerpt: 'single-flight mutex',
      note: 'Excerpt 1',
    });
    const sel2 = await handlers.get('regravity:pins-save')(trustedEvent, {
      sessionId: sid,
      role: 'assistant',
      stepIndex: 3,
      isSelection: true,
      anchorHash: 'bbbb2222',
      excerpt: 'refresh lock timeout',
      note: 'Excerpt 2',
    });
    const sticky = await handlers.get('regravity:pins-save')(trustedEvent, {
      sessionId: sid,
      role: 'note',
      stepIndex: -1,
      excerpt: 'Always preserve LF line endings',
      note: 'Always preserve LF line endings',
      pinnedToMemory: true,
    });
    assert.ok(sel1?.saved && sel2?.saved && sticky?.saved);
    assert.equal(sticky.sessionPins.length, 4);
    // Sticky rules sort first ahead of turn pins.
    assert.equal(sticky.sessionPins[0].role, 'note');

    // 3. Clean handoff calls ConversationService, redacts secrets, queues one-shot draft, and opens conversation.
    const handoff = await handlers.get('regravity:pins-handoff')(trustedEvent, sid, 'Refactor Auth');
    assert.equal(handoff.ok, true);
    assert.equal(handoff.created, true);
    assert.equal(handoff.newId, newConvId);
    assert.ok(handoff.capsule.includes('Always preserve LF line endings'));
    assert.ok(handoff.capsule.includes('[REDACTED]'));
    assert.ok(!handoff.capsule.includes('sk-secret12345678901234567890'));
    assert.equal(lsCalls.length, 2);
    assert.equal(lsCalls[0].url, '/product.v1.ConversationService/GetConversation');
    assert.equal(lsCalls[0].csrf, 'test-csrf-token');
    assert.equal(lsCalls[1].url, '/product.v1.ConversationService/CreateConversation');
    assert.equal(lsCalls[1].body.projectId, 'proj-alpha');
    assert.equal(lsCalls[1].body.environmentId, 'env-local');
    assert.equal(sentEvents.some(e => e.channel === 'notification:clicked' && e.payload.cascadeId === newConvId), true);

    // One-shot draft consumption.
    const draft1 = await handlers.get('regravity:pins-take-draft')(trustedEvent, newConvId);
    assert.equal(draft1, handoff.capsule);
    const draft2 = await handlers.get('regravity:pins-take-draft')(trustedEvent, newConvId);
    assert.equal(draft2, '');

    // 4. Offline language server falls back cleanly to clipboard copy.
    lsOnline = false;
    const offlineHandoff = await handlers.get('regravity:pins-handoff')(trustedEvent, sid, 'Refactor Auth');
    assert.equal(offlineHandoff.ok, true);
    assert.equal(offlineHandoff.created, false);
    assert.ok(clipboardText.includes('Always preserve LF line endings'));

    // 5. Delete removes entry cleanly.
    const delRes = await handlers.get('regravity:pins-delete')(trustedEvent, sel1.saved.id, sid);
    assert.ok(delRes);
    assert.equal(delRes.sessionPins.length, 3);

    // 6. External write (e.g. from MCP save_pin) triggers live regravity:pins-changed broadcast via fs.watch.
    const beforeCount = sentEvents.filter(e => e.channel === 'regravity:pins-changed').length;
    const extDoc = JSON.parse(fs.readFileSync(bmPath, 'utf8'));
    extDoc.bookmarks.push({
      id: 'ext-mcp-1',
      sessionId: sid,
      stepIndex: -1,
      role: 'note',
      pinnedToMemory: true,
      excerpt: 'Pinned externally by live model via MCP',
      note: 'MCP pin',
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    });
    fs.writeFileSync(bmPath, JSON.stringify(extDoc, null, 2) + '\n');
    await new Promise(r => setTimeout(r, 380));
    const afterCount = sentEvents.filter(e => e.channel === 'regravity:pins-changed').length;
    assert.ok(afterCount > beforeCount, 'expected external bookmark file write to broadcast regravity:pins-changed');

    // 7. Concurrent lock contention: pins-save waits for sibling .lock and preserves external updates.
    const lockPath = `${bmPath}.lock`;
    fs.writeFileSync(lockPath, 'external-writer', { flag: 'wx', mode: 0o600 });
    const concurrentSave = handlers.get('regravity:pins-save')(trustedEvent, {
      sessionId: sid,
      role: 'note',
      stepIndex: -1,
      excerpt: 'Saved after lock release',
      note: 'Lock test',
    });
    await new Promise(r => setTimeout(r, 90));
    const midDoc = JSON.parse(fs.readFileSync(bmPath, 'utf8'));
    midDoc.bookmarks.push({
      id: 'ext-during-lock',
      sessionId: sid,
      stepIndex: -1,
      role: 'note',
      excerpt: 'Added while lock held',
      note: 'Concurrent',
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    });
    fs.writeFileSync(bmPath, JSON.stringify(midDoc, null, 2) + '\n');
    fs.unlinkSync(lockPath);
    const afterLockRes = await concurrentSave;
    assert.ok(afterLockRes && afterLockRes.sessionPins.some(p => p.id === 'ext-during-lock'), 'expected external write during lock to survive');
    assert.ok(afterLockRes.sessionPins.some(p => p.excerpt === 'Saved after lock release'), 'expected queued pins-save to persist');
  } finally {
    server.close();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
