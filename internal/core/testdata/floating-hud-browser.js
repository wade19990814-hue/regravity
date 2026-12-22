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
const labels = { ...allLabels.en, language: 'en', dir: 'ltr' };

const buildStart = frag.indexOf('function buildHtml()');
const buildEnd = frag.indexOf('function getFocusedAppWindow()');
assert.ok(buildStart > 0 && buildEnd > buildStart, 'expected buildHtml() in floating-hud.jsfrag');
const buildFnSrc = frag.slice(buildStart, buildEnd).replace('HUD_LABELS_PLACEHOLDER', JSON.stringify(labels));
const html = (new Function('labels', 'alertSeq', 'deliveredAlertSeq', 'lastAlertAt', 'RECENT_ALERT_WINDOW_MS', buildFnSrc + '; return buildHtml();'))(
    labels,
    0,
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
        '--window-size=400,420',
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

        // Drag keep-alives are telemetry, not user actions.
        const nonHoverActions = () => actions.filter((a) => !a.startsWith('/drag/alive'));
        const waitForActions = async (expectedCount) => {
            for (let i = 0; i < 30 && nonHoverActions().length < expectedCount; i++) {
                await new Promise((r) => setTimeout(r, 25));
            }
        };

        await sendCdp('Page.enable');
        await sendCdp('Runtime.enable');
        let hudReady = false;
        for (let i = 0; i < 200; i++) {
            hudReady = await evalJs('typeof window.agHudRender === "function" && document.getElementById("panel") !== null');
            if (hudReady) break;
            await new Promise((r) => setTimeout(r, 25));
        }
        assert.equal(hudReady, true, 'floating HUD page did not finish loading within 5s');

        const convoId = '11111111-1111-1111-1111-111111111111';

        // 0. Live CSS invariants: pointer-driven drag only, never -webkit-app-region: drag.
        const styleInvariants = await evalJs(`(() => ({
            panelRegion: getComputedStyle(document.getElementById('panel')).webkitAppRegion,
            anyNativeDrag: [...document.querySelectorAll('*')].some((el) => getComputedStyle(el).webkitAppRegion === 'drag'),
            hasGrip: document.querySelector('.grip') !== null,
        }))()`);
        assert.equal(styleInvariants.panelRegion, 'no-drag', 'panel must declare -webkit-app-region: no-drag');
        assert.equal(styleInvariants.anyNativeDrag, false, 'no element may use -webkit-app-region: drag');
        assert.equal(styleInvariants.hasGrip, false, 'legacy grip handle must stay absent');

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
        assert.deepEqual(nonHoverActions(), ['/collapse/0'], 'clicking center of collapsed pill must expand HUD');

        actions.length = 0;
        await mouseClick(pillRect.left + 4, pillRect.top + pillRect.height / 2);
        await waitForActions(1);
        assert.deepEqual(nonHoverActions(), ['/collapse/0'], 'clicking outer rim of collapsed pill must also expand HUD');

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
        assert.deepEqual(nonHoverActions(), ['/open/' + convoId], 'clicking single conversation row must open conversation');

        // Hover card so .single-actions fades in; gradient area must still click through to .row.
        actions.length = 0;
        await mouseClick(singleRects.fadeZone.x, singleRects.fadeZone.y);
        await waitForActions(1);
        assert.deepEqual(nonHoverActions(), ['/open/' + convoId], 'hovered .single-actions gradient zone must pass clicks to .row');

        actions.length = 0;
        await mouseClick(singleRects.collapseBtn.x, singleRects.collapseBtn.y);
        await waitForActions(1);
        assert.deepEqual(nonHoverActions(), ['/collapse/1'], 'hovered .single-actions collapse button must remain clickable');

        // 3. Mid-click agHudRender must not capture pointer on pointerdown and must defer DOM replacement.
        actions.length = 0;
        const pressPt = singleRects.rowCenter;
        await sendCdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(pressPt.x), y: Math.round(pressPt.y), button: 'none', buttons: 0 });
        await sendCdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: Math.round(pressPt.x), y: Math.round(pressPt.y), button: 'left', buttons: 1, clickCount: 1 });
        assert.equal(await evalJs('document.getElementById("panel").hasPointerCapture(1)'), false, 'pointerdown must not capture pointer onto #panel');
        await evalJs(`window.agHudRender({
            dark: false,
            totalCount: 1,
            counts: { done: 1 },
            prefs: { opacity: 1, alwaysOnTop: true, collapsed: false },
            rows: [{ id: '${convoId}', state: 'done', title: 'Updated mid-click', workspace: 'regravity', durationMs: 5000 }],
        })`);
        assert.equal(await evalJs('document.getElementById("panel").classList.contains("light")'), false, 'agHudRender stays deferred while pointer is pressed');
        await sendCdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: Math.round(pressPt.x), y: Math.round(pressPt.y), button: 'left', buttons: 0, clickCount: 1 });
        await waitForActions(1);
        assert.deepEqual(nonHoverActions(), ['/open/' + convoId], 'poll render between mousePressed and mouseReleased must not drop row click');
        await new Promise((r) => setTimeout(r, 30));
        assert.equal(await evalJs('document.getElementById("panel").classList.contains("light")'), true, 'deferred render applies right after click finishes');

        // 4. Movement < 5px stays a click; >= 5px captures pointer, starts drag, and suppresses trailing click.
        actions.length = 0;
        const dx = Math.round(pressPt.x);
        const dy = Math.round(pressPt.y);
        await sendCdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: dx, y: dy, button: 'left', buttons: 1, clickCount: 1 });
        await sendCdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: dx + 2, y: dy + 2, button: 'left', buttons: 1 });
        const subThreshold = await evalJs(`(() => {
            const p = document.getElementById('panel');
            return { captured: p.hasPointerCapture(1), dragging: p.classList.contains('is-dragging') };
        })()`);
        assert.deepEqual(subThreshold, { captured: false, dragging: false }, 'movement below 5px must not capture pointer or start drag');
        assert.deepEqual(nonHoverActions(), [], 'movement below 5px must not emit drag start');

        await sendCdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: dx + 20, y: dy, button: 'left', buttons: 1 });
        await waitForActions(1);
        const duringDrag = await evalJs(`(() => {
            const p = document.getElementById('panel');
            return { captured: p.hasPointerCapture(1), dragging: p.classList.contains('is-dragging') };
        })()`);
        assert.deepEqual(duringDrag, { captured: true, dragging: true }, 'crossing 5px captures pointer and marks .is-dragging');
        await sendCdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: dx + 20, y: dy, button: 'left', buttons: 0, clickCount: 1 });
        await waitForActions(2);
        const afterDrag = await evalJs(`(() => {
            const p = document.getElementById('panel');
            return { captured: p.hasPointerCapture(1), dragging: p.classList.contains('is-dragging') };
        })()`);
        assert.deepEqual(afterDrag, { captured: false, dragging: false }, 'pointer release clears drag state and capture');
        assert.deepEqual(nonHoverActions(), [`/drag/start?seq=1&ox=${dx}&oy=${dy}`, '/drag/end?seq=1'], 'dragging row must emit sequenced drag start (with grab offset) and end without opening conversation');

        // Let the 300ms post-drag click suppression window expire before testing header buttons.
        await new Promise((r) => setTimeout(r, 320));

        // 5. Multi-row rendering: singular/plural subagent status, frozen finished duration, header buttons, and no drag from icon buttons.
        const multiState = await evalJs(`(() => {
            window.agHudRender({
                dark: false,
                totalCount: 4,
                counts: { waiting: 0, running: 3, error: 0, done: 1 },
                prefs: { opacity: 1, alwaysOnTop: true, alwaysVisible: false, soundEnabled: false, collapsed: false },
                rows: [
                    { id: 'a', state: 'running', title: 'Main only', workspace: 'regravity', since: 0, durationMs: 0, subagents: 0 },
                    { id: 'b', state: 'running', title: 'One subagent', workspace: 'regravity', since: 0, durationMs: 0, subagents: 1 },
                    { id: 'c', state: 'running', title: 'Six subagents', workspace: 'regravity', since: 0, durationMs: 0, subagents: 6 },
                    { id: 'd', state: 'done', title: 'Finished job', workspace: 'regravity', since: 0, durationMs: 108000, subagents: 0 },
                ],
            });
            const s = document.getElementById('settingsBtn').getBoundingClientRect();
            const c = document.getElementById('collapseBtn').getBoundingClientRect();
            return {
                statuses: [...document.querySelectorAll('#list .st')].map((el) => el.textContent),
                finishedTimes: [...document.querySelectorAll('#list .is-finished')].map((el) => el.textContent),
                prefRows: document.querySelectorAll('#settingsDrawer .pref-row').length,
                hasTopToggle: Boolean(document.getElementById('chkTop')),
                settingsPt: { x: s.left + s.width / 2, y: s.top + s.height / 2 },
                collapsePt: { x: c.left + c.width / 2, y: c.top + c.height / 2 },
            };
        })()`);
        assert.deepEqual(multiState.statuses, ['Running', 'Running (1 subagent)', 'Running (6 subagents)', 'Done']);
        assert.deepEqual(multiState.finishedTimes, ['1:48'], 'finished row retains formatted total duration');
        assert.equal(multiState.prefRows, 3, 'settings drawer keeps 3 focused preferences');
        assert.equal(multiState.hasTopToggle, false, 'always-on-top toggle is removed from HUD drawer');

        actions.length = 0;
        await mouseClick(multiState.settingsPt.x, multiState.settingsPt.y);
        await waitForActions(1);
        await mouseClick(multiState.settingsPt.x, multiState.settingsPt.y);
        await waitForActions(2);
        await mouseClick(multiState.collapsePt.x, multiState.collapsePt.y);
        await waitForActions(3);
        assert.deepEqual(nonHoverActions(), ['/settings/toggle', '/settings/toggle', '/collapse/1'], 'header buttons dispatch sequential actions');

        actions.length = 0;
        const ix = Math.round(multiState.settingsPt.x);
        const iy = Math.round(multiState.settingsPt.y);
        await sendCdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: ix, y: iy, button: 'left', buttons: 1, clickCount: 1 });
        await sendCdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: ix + 30, y: iy, button: 'left', buttons: 1 });
        await sendCdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: ix + 30, y: iy, button: 'left', buttons: 0, clickCount: 1 });
        await new Promise((r) => setTimeout(r, 40));
        assert.equal(nonHoverActions().some((a) => a.startsWith('/drag/')), false, 'dragging from an icon button must not start a window drag');

        // 6. Idle opacity is CSS-only: configured opacity at rest, full opacity on hover.
        const panelCenter = await evalJs(`(() => {
            window.agHudRender({
                dark: true,
                totalCount: 1,
                counts: { running: 1 },
                prefs: { opacity: 0.6, alwaysOnTop: true, collapsed: false },
                rows: [{ id: '${convoId}', state: 'running', title: 'Opacity check', workspace: 'regravity', since: Date.now() }],
            });
            const r = document.getElementById('panel').getBoundingClientRect();
            return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        })()`);
        const panelOpacity = () => evalJs('Number(getComputedStyle(document.getElementById("panel")).opacity)');
        await sendCdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1, button: 'none', buttons: 0 });
        await new Promise((r) => setTimeout(r, 250));
        assert.equal(await panelOpacity(), 0.6, 'idle card uses configured opacity');
        await sendCdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(panelCenter.x), y: Math.round(panelCenter.y), button: 'none', buttons: 0 });
        await new Promise((r) => setTimeout(r, 250));
        assert.equal(await panelOpacity(), 1, 'hovered card is fully opaque');

        // 7. Running rows quiet for >= 3 minutes show subtle quiet duration; active rows stay clean.
        const quietCheck = await evalJs(`(() => {
            const now = Date.now();
            window.agHudRender({
                dark: true,
                totalCount: 2,
                counts: { running: 2 },
                prefs: { opacity: 1, alwaysOnTop: true, collapsed: false },
                rows: [
                    { id: '${convoId}', state: 'running', title: 'Stalled build', workspace: 'regravity', since: now - 300000, lastActivityAt: now - 245000 },
                    { id: '22222222-2222-2222-2222-222222222222', state: 'running', title: 'Active build', workspace: 'regravity', since: now - 300000, lastActivityAt: now - 5000 },
                ],
            });
            const st = [...document.querySelectorAll('#list .st')];
            const btns = [...document.querySelectorAll('#list .row')];
            return {
                texts: st.map((el) => el.textContent),
                quietFlags: st.map((el) => el.classList.contains('is-quiet')),
                titles: btns.map((el) => el.title),
            };
        })()`);
        assert.deepEqual(quietCheck.texts, ['Running · quiet 4m', 'Running'], 'only tasks silent >=3m display quiet age');
        assert.deepEqual(quietCheck.quietFlags, [true, false], 'only silent tasks receive .is-quiet styling');
        assert.equal(quietCheck.titles[0], 'Stalled build — quiet 4m', 'tooltip includes quiet age');
        assert.equal(quietCheck.titles[1], 'Active build', 'active row tooltip stays clean');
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
