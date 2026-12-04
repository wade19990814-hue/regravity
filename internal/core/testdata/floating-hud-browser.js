const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { readFileSync } = require('node:fs');
const http = require('node:http');
const { join } = require('node:path');

const [browserPath, profileDir] = process.argv.slice(2);
assert.ok(browserPath, 'expected browser executable path');
assert.ok(profileDir, 'expected temporary profile directory');

const frag = readFileSync('../../assets/patches/floating-hud.jsfrag', 'utf8');
const allLabels = JSON.parse(readFileSync('../../assets/patches/hud-labels.json', 'utf8'));
const labels = { ...allLabels['zh-CN'], language: 'zh-CN', dir: 'ltr' };

const buildStart = frag.indexOf('function buildHtml()');
const buildEnd = frag.indexOf('function getFocusedAppWindow()');
assert.ok(buildStart > 0 && buildEnd > buildStart, 'expected buildHtml() in floating-hud.jsfrag');
const buildFnSrc = frag.slice(buildStart, buildEnd).replace('HUD_LABELS_PLACEHOLDER', JSON.stringify(labels));
const html = (new Function('labels', 'alertSeq', 'lastAlertAt', 'RECENT_ALERT_WINDOW_MS', buildFnSrc + '; return buildHtml();'))(
    labels,
    0,
    0,
    10_000,
);

async function main() {
    const actions = [];
    const server = http.createServer((req, res) => {
        if (req.method === 'GET' && req.url === '/') {
            res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
            res.end(html);
            return;
        }
        if (req.method === 'POST' && req.headers['x-regravity-hud-action'] === '1') {
            actions.push(req.url);
            res.writeHead(204);
            res.end();
            return;
        }
        res.writeHead(403);
        res.end();
    });

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = server.address().port;
    const proc = spawn(browserPath, [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--no-first-run',
        '--no-default-browser-check',
        '--force-device-scale-factor=1',
        '--window-size=360,260',
        '--remote-debugging-port=0',
        '--user-data-dir=' + join(profileDir, 'cdp-profile'),
        `http://127.0.0.1:${port}/`,
    ]);

    let ws = null;
    try {
        const wsEndpoint = await new Promise((resolve, reject) => {
            let stderr = '';
            const timer = setTimeout(() => reject(new Error('timed out waiting for DevTools endpoint:\n' + stderr)), 15_000);
            proc.stderr.on('data', (chunk) => {
                stderr += String(chunk);
                const match = stderr.match(/DevTools listening on (ws:\/\/[^\r\n]+)/);
                if (match) {
                    clearTimeout(timer);
                    resolve(match[1]);
                }
            });
            proc.once('exit', (code) => {
                clearTimeout(timer);
                reject(new Error(`browser exited early (${code}):\n${stderr}`));
            });
        });

        const listUrl = wsEndpoint.replace(/^ws:/, 'http:').replace(/\/devtools\/.*$/, '/json');
        let pageTarget = null;
        for (let i = 0; i < 40 && !pageTarget; i++) {
            const targets = await fetch(listUrl).then((r) => r.json()).catch(() => []);
            pageTarget = Array.isArray(targets) ? targets.find((t) => t.type === 'page' && String(t.url).includes(`:${port}/`)) : null;
            if (!pageTarget) await new Promise((r) => setTimeout(r, 50));
        }
        assert.ok(pageTarget?.webSocketDebuggerUrl, 'expected page CDP target');

        ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
        await new Promise((resolve, reject) => {
            ws.addEventListener('open', resolve, { once: true });
            ws.addEventListener('error', reject, { once: true });
        });

        let nextId = 0;
        const sendCdp = (method, params = {}) => new Promise((resolve, reject) => {
            const id = ++nextId;
            const onMessage = (event) => {
                const msg = JSON.parse(String(event.data));
                if (msg.id !== id) return;
                ws.removeEventListener('message', onMessage);
                if (msg.error) reject(new Error(`${method}: ${msg.error.message}`));
                else resolve(msg.result);
            };
            ws.addEventListener('message', onMessage);
            ws.send(JSON.stringify({ id, method, params }));
        });

        const evalJs = async (expression) => {
            const res = await sendCdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
            if (res.exceptionDetails) {
                throw new Error('Renderer exception: ' + JSON.stringify(res.exceptionDetails));
            }
            return res.result?.value;
        };

        const mouseClick = async (x, y) => {
            const rx = Math.round(x);
            const ry = Math.round(y);
            await sendCdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rx, y: ry, button: 'none', buttons: 0 });
            await sendCdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: rx, y: ry, button: 'left', buttons: 1, clickCount: 1 });
            await sendCdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: rx, y: ry, button: 'left', buttons: 0, clickCount: 1 });
        };

        const waitForActions = async (expectedCount) => {
            for (let i = 0; i < 30 && actions.length < expectedCount; i++) {
                await new Promise((r) => setTimeout(r, 25));
            }
        };

        await sendCdp('Page.enable');
        await sendCdp('Runtime.enable');
        for (let i = 0; i < 40; i++) {
            const ready = await evalJs('typeof window.agHudRender === "function"');
            if (ready) break;
            await new Promise((r) => setTimeout(r, 25));
        }

        const convoId = '11111111-1111-1111-1111-111111111111';

        // 1. Collapsed pill: real mouse click at center AND near outer edge must dispatch /collapse/0.
        const pillRect = await evalJs(`(() => {
            window.agHudRender({
                dark: true,
                totalCount: 1,
                counts: { running: 1 },
                prefs: { opacity: 1, alwaysOnTop: true, collapsed: true },
                rows: [{ id: '${convoId}', state: 'running', title: 'Build check', workspace: 'regravity', since: Date.now() }],
            });
            const r = document.getElementById('panel').getBoundingClientRect();
            return { left: r.left, top: r.top, width: r.width, height: r.height };
        })()`);
        actions.length = 0;
        await mouseClick(pillRect.left + pillRect.width / 2, pillRect.top + pillRect.height / 2);
        await waitForActions(1);
        assert.deepEqual(actions, ['/collapse/0'], 'clicking center of collapsed pill must expand HUD');

        actions.length = 0;
        await mouseClick(pillRect.left + 4, pillRect.top + pillRect.height / 2);
        await waitForActions(1);
        assert.deepEqual(actions, ['/collapse/0'], 'clicking outer rim of collapsed pill must also expand HUD');

        // 2. Single-row card: center click, hovered gradient fade click-through, and action button click.
        const singleRects = await evalJs(`(() => {
            window.agHudRender({
                dark: true,
                totalCount: 1,
                counts: { running: 1 },
                prefs: { opacity: 1, alwaysOnTop: true, collapsed: false },
                rows: [{ id: '${convoId}', state: 'running', title: 'Long conversation title under fade', workspace: 'regravity', since: Date.now() }],
            });
            const row = document.querySelector('.row').getBoundingClientRect();
            const fade = document.querySelector('.single-actions').getBoundingClientRect();
            const collapse = document.getElementById('singleCollapseBtn').getBoundingClientRect();
            return {
                rowCenter: { x: row.left + 60, y: row.top + row.height / 2 },
                fadeZone: { x: fade.left + 8, y: fade.top + fade.height / 2 },
                collapseBtn: { x: collapse.left + collapse.width / 2, y: collapse.top + collapse.height / 2 },
            };
        })()`);

        actions.length = 0;
        await mouseClick(singleRects.rowCenter.x, singleRects.rowCenter.y);
        await waitForActions(1);
        assert.deepEqual(actions, ['/open/' + convoId], 'clicking single conversation row must open conversation');

        // Hover card so .single-actions fades in; gradient area must still click through to .row.
        actions.length = 0;
        await mouseClick(singleRects.fadeZone.x, singleRects.fadeZone.y);
        await waitForActions(1);
        assert.deepEqual(actions, ['/open/' + convoId], 'hovered .single-actions gradient zone must pass clicks to .row');

        actions.length = 0;
        await mouseClick(singleRects.collapseBtn.x, singleRects.collapseBtn.y);
        await waitForActions(1);
        assert.deepEqual(actions, ['/collapse/1'], 'hovered .single-actions collapse button must remain clickable');

        // 3. Mid-click agHudRender must be deferred so button replacement never drops click.
        actions.length = 0;
        const pressPt = singleRects.rowCenter;
        await sendCdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(pressPt.x), y: Math.round(pressPt.y), button: 'none', buttons: 0 });
        await sendCdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: Math.round(pressPt.x), y: Math.round(pressPt.y), button: 'left', buttons: 1, clickCount: 1 });
        await evalJs(`window.agHudRender({
            dark: false,
            totalCount: 1,
            counts: { done: 1 },
            prefs: { opacity: 1, alwaysOnTop: true, collapsed: false },
            rows: [{ id: '${convoId}', state: 'done', title: 'Updated mid-click', workspace: 'regravity', durationMs: 5000 }],
        })`);
        await sendCdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: Math.round(pressPt.x), y: Math.round(pressPt.y), button: 'left', buttons: 0, clickCount: 1 });
        await waitForActions(1);
        assert.deepEqual(actions, ['/open/' + convoId], 'poll render between mousePressed and mouseReleased must not drop row click');
        await new Promise((r) => setTimeout(r, 30));
        const updatedLight = await evalJs('document.getElementById("panel").classList.contains("light")');
        assert.equal(updatedLight, true, 'deferred render applies right after click finishes');

        // 4. Dragging >= 5px starts drag and suppresses trailing row click.
        actions.length = 0;
        const dx = Math.round(pressPt.x);
        const dy = Math.round(pressPt.y);
        await sendCdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: dx, y: dy, button: 'left', buttons: 1, clickCount: 1 });
        await sendCdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: dx + 20, y: dy, button: 'left', buttons: 1 });
        await sendCdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: dx + 20, y: dy, button: 'left', buttons: 0, clickCount: 1 });
        await waitForActions(2);
        assert.deepEqual(actions.filter((a) => !a.startsWith('/hover/')), ['/drag/start', '/drag/end'], 'dragging row must emit drag start/end without opening conversation');
    } finally {
        try { ws?.close(); } catch {}
        try { proc.kill(); } catch {}
        await new Promise((resolve) => server.close(resolve));
    }
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
