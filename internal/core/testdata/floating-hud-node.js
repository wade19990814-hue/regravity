const assert = require('node:assert/strict');
const { mkdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

async function flushMicrotasks() {
    for (let i = 0; i < 12; i++) {
        await Promise.resolve();
    }
}

async function checkRendererClicks(html) {
    const listeners = new Map();
    const requests = [];
    const elements = new Map();
    function makeEl(tag = 'div') {
        let textVal = '';
        const el = {
            tag,
            className: '',
            get textContent() { return textVal; },
            set textContent(v) { textVal = String(v); this.children = []; },
            innerHTML: '',
            title: '',
            hidden: false,
            value: '',
            checked: false,
            dataset: {},
            children: [],
            style: { setProperty() {} },
            classList: {
                _set: new Set(),
                toggle(name, force) {
                    if (force === undefined) {
                        if (this._set.has(name)) this._set.delete(name);
                        else this._set.add(name);
                    } else if (force) this._set.add(name);
                    else this._set.delete(name);
                },
                add(name) { this._set.add(name); },
                remove(name) { this._set.delete(name); },
                contains(name) { return this._set.has(name); },
            },
            capturedPointers: new Set(),
            setPointerCapture(id) { this.capturedPointers.add(id); },
            releasePointerCapture(id) { this.capturedPointers.delete(id); },
            addEventListener(type, fn) {
                if (el.id) listeners.set(el.id + ':' + type, fn);
            },
            append(...nodes) {
                for (const n of nodes) el.children.push(n);
            },
        };
        return el;
    }
    const winListeners = new Map();
    const pendingTimeouts = [];
    const win = {
        addEventListener(type, fn) {
            if (!winListeners.has(type)) winListeners.set(type, []);
            winListeners.get(type).push(fn);
        },
    };
    const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
    runInNewContext(script, {
        document: {
            getElementById: (id) => {
                if (!elements.has(id)) {
                    const el = makeEl();
                    el.id = id;
                    elements.set(id, el);
                }
                return elements.get(id);
            },
            createElement: (tag) => makeEl(tag),
            createTextNode: (text) => ({ textContent: String(text) }),
        },
        window: win,
        setInterval() {},
        setTimeout(fn) { pendingTimeouts.push(fn); return pendingTimeouts.length; },
        clearTimeout() {},
        fetch: async (action, init) => {
            requests.push([action, init.method, init.headers['x-regravity-hud-action']]);
        },
    });

    const click = listeners.get('panel:click');
    click({ target: { closest: () => ({ dataset: { action: '/settings/toggle' } }) } });
    click({ target: { closest: () => ({ dataset: { action: '/settings/toggle' } }) } });
    click({ target: { closest: () => ({ dataset: { action: '/collapse/1' } }) } });
    await flushMicrotasks();
    assert.deepEqual(requests, [
        ['/settings/toggle', 'POST', '1'],
        ['/settings/toggle', 'POST', '1'],
        ['/collapse/1', 'POST', '1'],
    ]);

    // Normal click on a row or collapsed pill must NEVER call setPointerCapture on pointerdown,
    // and must defer agHudRender until after pointerup + click complete.
    requests.length = 0;
    const panelEl = elements.get('panel');
    const pDown = listeners.get('panel:pointerdown');
    const pMove = (ev) => { for (const fn of winListeners.get('pointermove') || []) fn(ev); };
    const pUp = (ev) => { for (const fn of winListeners.get('pointerup') || []) fn(ev); };
    const rowTarget = { closest: (sel) => (sel.includes('button[data-action]') ? { dataset: { action: '/open/a' } } : null) };
    pDown({ button: 0, pointerId: 10, screenX: 100, screenY: 100, target: rowTarget });
    assert.equal(panelEl.capturedPointers.size, 0, 'pointerdown must not capture pointer onto #panel before drag threshold');
    win.agHudRender({
        dark: true,
        totalCount: 1,
        counts: { running: 1 },
        prefs: { opacity: 1, alwaysOnTop: true, collapsed: true },
        rows: [{ id: 'a', state: 'running', title: 'Mid-click render', workspace: '', since: 0, durationMs: 0, subagents: 0 }],
    });
    assert.equal(panelEl.classList.contains('collapsed'), false, 'agHudRender is deferred while pointer is pressed');
    pUp({ pointerId: 10 });
    click({ target: rowTarget, preventDefault() {}, stopPropagation() {} });
    await flushMicrotasks();
    assert.deepEqual(requests, [['/open/a', 'POST', '1']]);
    while (pendingTimeouts.length) pendingTimeouts.shift()();
    assert.equal(panelEl.classList.contains('collapsed'), true, 'deferred render flushes cleanly after click completes');

    // Pressing and dragging >= 5px anywhere on the card captures the pointer, starts window drag, and suppresses the trailing click.
    requests.length = 0;
    pDown({ button: 0, pointerId: 1, screenX: 100, screenY: 100, target: rowTarget });
    pMove({ pointerId: 1, buttons: 1, screenX: 102, screenY: 102 });
    assert.equal(requests.length, 0, 'movement below 5px threshold must not start drag');
    assert.equal(panelEl.capturedPointers.size, 0, 'movement below 5px threshold must not capture pointer');
    pMove({ pointerId: 1, buttons: 1, screenX: 120, screenY: 100 });
    await flushMicrotasks();
    assert.equal(panelEl.capturedPointers.has(1), true, 'drag threshold captures pointer');
    assert.deepEqual(requests, [['/drag/start', 'POST', '1']]);
    assert.equal(panelEl.classList.contains('is-dragging'), true);
    pUp({ pointerId: 1 });
    assert.equal(panelEl.capturedPointers.size, 0, 'pointerup releases drag pointer capture');
    click({ target: rowTarget, preventDefault() {}, stopPropagation() {} });
    await flushMicrotasks();
    assert.deepEqual(requests, [['/drag/start', 'POST', '1'], ['/drag/end', 'POST', '1']], 'trailing click after drag must be suppressed');
    assert.equal(panelEl.classList.contains('is-dragging'), false);

    // Pressing on an icon button must not start a window drag.
    requests.length = 0;
    const iconTarget = { closest: (sel) => (sel.includes('.icon-btn') ? {} : null) };
    pDown({ button: 0, pointerId: 2, screenX: 200, screenY: 200, target: iconTarget });
    pMove({ pointerId: 2, buttons: 1, screenX: 240, screenY: 200 });
    pUp({ pointerId: 2 });
    await flushMicrotasks();
    assert.equal(requests.length, 0, 'icon buttons do not initiate window drag');

    win.agHudRender({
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
    const stLabels = [];
    const finishedTimes = [];
    function collectStatus(node) {
        if (!node || typeof node !== 'object') return;
        if (typeof node.className === 'string' && node.className.split(' ').includes('st')) {
            stLabels.push(node.textContent);
        }
        if (typeof node.className === 'string' && node.className.includes('is-finished')) {
            finishedTimes.push(node.textContent);
        }
        for (const child of node.children || []) collectStatus(child);
    }
    collectStatus(elements.get('list'));
    assert.deepEqual(stLabels, ['Running', 'Running (1 subagent)', 'Running (6 subagents)', 'Done']);
    assert.deepEqual(finishedTimes, ['1:48'], 'finished row retains formatted total duration');
}

async function test() {
    const tmpDir = process.argv[2];
    const userDataDir = join(tmpDir, 'userData');
    mkdirSync(userDataDir, { recursive: true });

    let nowMs = 1_000_000;
    const realDateNow = Date.now;
    Date.now = () => nowMs;

    let nextTimerId = 1;
    const timers = new Map();
    function fakeSetTimeout(fn, delay = 0) {
        const id = nextTimerId++;
        timers.set(id, { id, fn, runAt: nowMs + Math.max(0, delay), interval: null });
        return id;
    }
    function fakeSetInterval(fn, delay = 0) {
        const id = nextTimerId++;
        const step = Math.max(1, delay);
        timers.set(id, { id, fn, runAt: nowMs + step, interval: step });
        return id;
    }
    function fakeClear(id) {
        timers.delete(id);
    }
    async function advance(ms) {
        const target = nowMs + ms;
        while (true) {
            let earliest = null;
            for (const entry of timers.values()) {
                if (entry.runAt <= target && (!earliest || entry.runAt < earliest.runAt)) {
                    earliest = entry;
                }
            }
            if (!earliest) break;
            nowMs = earliest.runAt;
            if (earliest.interval !== null) {
                earliest.runAt = nowMs + earliest.interval;
            } else {
                timers.delete(earliest.id);
            }
            earliest.fn();
            await flushMicrotasks();
        }
        nowMs = target;
        await flushMicrotasks();
    }

    const hudInstances = [];
    const auxRegistered = [];
    const appFocusCalls = [];
    const loadHubCalls = [];
    const appListeners = new Map();
    let focusedWindow = null;

    const hudOrigin = 'https://regravity.invalid';
    let hudRequestHandler;
    let unregisteredPreloads = [];
    let permCheckHandler = null;
    let permReqHandler = null;
    let cursorPoint = { x: 0, y: 0 };
    let lightTheme = false;
    let hubFocusCallback = null;
    let hubFocusUnsubscribed = false;
    const hudSession = {
        getPreloadScripts: () => [{ id: 'guest-prompt-preload' }],
        unregisterPreloadScript: (id) => unregisteredPreloads.push(id),
        getPreloads: () => [],
        setPreloads: () => {},
        setPermissionCheckHandler: (fn) => { permCheckHandler = fn; },
        setPermissionRequestHandler: (fn) => { permReqHandler = fn; },
        protocol: {
            handle(scheme, listener) {
                assert.equal(scheme, 'https');
                assert.equal(hudRequestHandler, undefined, 'register the HUD protocol only once');
                hudRequestHandler = listener;
            },
        },
    };
    function sendAction(action) {
        const response = hudRequestHandler(new Request(hudOrigin + action, {
            method: 'POST',
            headers: { 'x-regravity-hud-action': '1' },
        }));
        assert.equal(response.status, 204);
    }

    const hubOrigin = 'https://127.0.0.1:51234';
    const hub1 = {
        minimized: false,
        shown: 0,
        focused: 0,
        restored: 0,
        destroyed: false,
        url: hubOrigin + '/c/00000000-0000-0000-0000-000000000000',
        ipcMessages: [],
        wcFocused: 0,
        isDestroyed() { return this.destroyed; },
        isMinimized() { return this.minimized; },
        restore() { this.minimized = false; this.restored++; },
        show() { this.shown++; },
        focus() { this.focused++; focusedWindow = this; },
        wc: null,
    };
    let lastFetchBody = null;
    hub1.wc = {
        isDestroyed: () => hub1.destroyed,
        getURL: () => hub1.url,
        focus: () => { hub1.wcFocused++; },
        send: (channel, payload) => {
            hub1.ipcMessages.push([channel, payload]);
        },
        session: {
            fetch: async (_url, init) => {
                lastFetchBody = init?.body ?? null;
                return {
                    ok: true,
                    json: async () => ({ trajectorySummaries: currentSummaries }),
                };
            },
        },
    };
    let localHubs = [hub1];

    class FakeBrowserWindow {
        constructor(options) {
            this.options = options;
            this.visible = false;
            this.destroyed = false;
            this.showInactiveCount = 0;
            this.hideCount = 0;
            this.destroyCount = 0;
            this.alwaysOnTopCalls = [];
            this.opacityCalls = [];
            this.resizable = Boolean(options.resizable);
            this.resizableCalls = [];
            this.bounds = { x: options.x ?? 0, y: options.y ?? 0, width: options.width, height: options.height };
            this.boundsHistory = [];
            this.listeners = new Map();
            this.wcListeners = new Map();
            this.execHistory = [];
            this.renders = [];
            this.windowOpenHandler = null;
            this.loadedUrl = null;
            this.webContents = {
                setWindowOpenHandler: (fn) => { this.windowOpenHandler = fn; },
                on: (ev, fn) => {
                    if (!this.wcListeners.has(ev)) this.wcListeners.set(ev, []);
                    this.wcListeners.get(ev).push(fn);
                },
                once: (ev, fn) => {
                    if (!this.wcListeners.has(ev)) this.wcListeners.set(ev, []);
                    this.wcListeners.get(ev).push((...args) => {
                        const list = this.wcListeners.get(ev) || [];
                        this.wcListeners.set(ev, list.filter(x => x !== wrapped));
                        fn(...args);
                    });
                    const list = this.wcListeners.get(ev);
                    const wrapped = list[list.length - 1];
                },
                executeJavaScript: async (code) => {
                    this.execHistory.push(code);
                    const prefix = 'window.agHudRender?.(';
                    if (code.startsWith(prefix) && code.endsWith(')')) {
                        this.renders.push(JSON.parse(code.slice(prefix.length, -1)));
                    }
                },
            };
            hudInstances.push(this);
        }
        on(ev, fn) {
            if (!this.listeners.has(ev)) this.listeners.set(ev, []);
            this.listeners.get(ev).push(fn);
        }
        emit(ev, ...args) {
            for (const fn of [...(this.listeners.get(ev) || [])]) fn(...args);
        }
        emitWc(ev, ...args) {
            for (const fn of [...(this.wcListeners.get(ev) || [])]) fn(...args);
        }
        loadURL(url) {
            this.loadedUrl = url;
            this.pageResponse = hudRequestHandler(new Request(url));
            this.emitWc('did-finish-load');
        }
        setAlwaysOnTop(flag, level) { this.alwaysOnTopCalls.push([flag, level]); }
        setOpacity(v) { this.opacityCalls.push(v); }
        setResizable(flag) { this.resizable = Boolean(flag); this.resizableCalls.push(Boolean(flag)); }
        setMinimumSize() {}
        setPosition(x, y) {
            this.setPositionCalls = (this.setPositionCalls || 0) + 1;
            // Simulate Electron 44 Windows DPI / resize-hit inset inflation on setPosition().
            this.bounds = { x, y, width: this.bounds.width + 16, height: this.bounds.height + 16 };
            this.boundsHistory.push({ ...this.bounds });
        }
        setBounds(b) {
            const sizeChanged = b.width !== this.bounds.width || b.height !== this.bounds.height;
            if (sizeChanged && !this.resizable) {
                this.bounds = { ...this.bounds, x: b.x, y: b.y };
            } else {
                this.bounds = { ...b };
            }
            this.boundsHistory.push({ ...this.bounds });
        }
        getBounds() { return { ...this.bounds }; }
        showInactive() { this.visible = true; this.showInactiveCount++; }
        hide() { this.visible = false; this.hideCount++; }
        isVisible() { return this.visible; }
        isDestroyed() { return this.destroyed; }
        destroy() {
            this.destroyed = true;
            this.visible = false;
            this.destroyCount++;
            this.emit('closed');
        }
    }

    const idIdle = '11111111-1111-1111-1111-111111111111';
    const idRunning = '22222222-2222-2222-2222-222222222222';
    const idWaiting = '33333333-3333-3333-3333-333333333333';
    const idArchived = '44444444-4444-4444-4444-444444444444';
    const idError = '55555555-5555-5555-5555-555555555555';

    let currentSummaries = {
        [idIdle]: {
            summary: 'Already idle at startup',
            status: 'CASCADE_RUN_STATUS_IDLE',
            lastModifiedTime: '2026-12-03T10:00:00Z',
        },
        [idRunning]: {
            annotations: { title: 'Fix build' },
            status: 'CASCADE_RUN_STATUS_RUNNING',
            lastModifiedTime: '2026-12-03T10:01:00Z',
            workspaces: [{ workspaceFolderAbsoluteUri: 'file:///D:/My_projects/regravity' }],
        },
        [idWaiting]: {
            annotations: { title: 'Approve deploy' },
            status: 'CASCADE_RUN_STATUS_IDLE',
            waitingSteps: [{ stepIndex: 1 }],
            lastModifiedTime: '2026-12-03T10:02:00Z',
            workspaces: [{ workspaceFolderAbsoluteUri: 'file:///D:/work/demo%20app' }],
        },
        [idArchived]: {
            annotations: { title: 'Archived active', archived: true },
            status: 'CASCADE_RUN_STATUS_RUNNING',
            lastModifiedTime: '2026-12-03T10:03:00Z',
        },
    };

    try {
        const allLabels = JSON.parse(readFileSync('../../assets/patches/hud-labels.json', 'utf8'));
        const enLabels = { ...allLabels.en, language: 'en', dir: 'ltr' };
        const rawFrag = readFileSync('../../assets/patches/floating-hud.jsfrag', 'utf8');
        const src = rawFrag.replace('HUD_LABELS_PLACEHOLDER', JSON.stringify(enLabels));

        const install = new Function('require', 'setInterval', 'setTimeout', 'clearInterval', 'clearTimeout', src);
        install((mod) => {
            if (mod === './utils') {
                return {
                    getLocalHubWindows: () => localHubs,
                    getLastFocusedLocalHubWindow: () => localHubs[0] ?? null,
                    getHubWebContents: (w) => w.wc,
                    loadHubWindowUrl: (w, url) => loadHubCalls.push([w, url]),
                    isLightTheme: () => lightTheme,
                    onHubWindowFocusChange: (cb) => {
                        hubFocusCallback = cb;
                        return () => { hubFocusUnsubscribed = true; };
                    },
                };
            }
            if (mod === './languageServer') {
                return {
                    getLsBaseUrl: () => hubOrigin,
                    getLsCsrfToken: () => 'csrf-token',
                };
            }
            if (mod === './hubWindows') {
                return {
                    registerAuxWindow: (w) => auxRegistered.push(w),
                };
            }
            if (mod === 'electron') {
                return {
                    app: {
                        whenReady: () => Promise.resolve(),
                        getPath: (name) => name === 'userData' ? userDataDir : tmpDir,
                        focus: (opts) => appFocusCalls.push(opts),
                        on: (event, fn) => {
                            if (!appListeners.has(event)) appListeners.set(event, []);
                            appListeners.get(event).push(fn);
                        },
                    },
                    BrowserWindow: FakeBrowserWindow,
                    session: {
                        fromPartition(name) {
                            assert.equal(name, 'regravity-hud');
                            return hudSession;
                        },
                    },
                    BaseWindow: { getFocusedWindow: () => focusedWindow },
                    screen: {
                        getAllDisplays: () => [{ workArea: { x: 0, y: 0, width: 1920, height: 1080 } }],
                        getPrimaryDisplay: () => ({ workArea: { x: 0, y: 0, width: 1920, height: 1080 } }),
                        getCursorScreenPoint: () => cursorPoint,
                    },
                    nativeTheme: { shouldUseDarkColors: true },
                };
            }
            return require(mod);
        }, fakeSetInterval, fakeSetTimeout, fakeClear, fakeClear);

        // Initial poll fires at t=0, debounce requires >= 600ms with no focused app window.
        await flushMicrotasks();
        assert.equal(hudInstances.length, 0, 'HUD is created lazily after debounce');

        await advance(500);
        assert.equal(hudInstances.length, 0, 'HUD stays hidden before 600ms debounce completes');
        await advance(500);
        assert.equal(hudInstances.length, 1, 'HUD should be created after 600ms debounce');
        const hud = hudInstances[0];

        // (a) Aux window registration, session hardening, and window options.
        assert.deepEqual(unregisteredPreloads, ['guest-prompt-preload'], 'HUD session strips host guest preloads');
        assert.equal(permCheckHandler?.(), false, 'HUD session denies permission checks');
        let permAllowed = true;
        permReqHandler?.(null, 'notifications', (v) => { permAllowed = v; });
        assert.equal(permAllowed, false, 'HUD session denies permission requests');
        assert.equal(auxRegistered.length, 1);
        assert.equal(auxRegistered[0], hud);
        assert.equal(hud.options.focusable, false);
        assert.equal(hud.options.alwaysOnTop, true);
        assert.equal(hud.options.skipTaskbar, true);
        assert.equal(hud.options.webPreferences.session, hudSession);
        assert.equal(hud.loadedUrl, hudOrigin + '/');
        assert.equal(hud.pageResponse.status, 200);
        const page = await hud.pageResponse.text();
        assert.match(page, /id="settingsBtn" data-action="\/settings\/toggle"/);
        assert.match(page, /\.panel\s*\{[^}]*-webkit-app-region:\s*no-drag;/, 'panel uses pointer drag instead of native drag regions');
        assert.equal(page.includes('-webkit-app-region: drag'), false, 'no native drag region that blocks click events');
        assert.equal(page.includes('class="grip"'), false, 'left grip handle is removed');
        await checkRendererClicks(page);
        assert.equal(hud.showInactiveCount, 1);
        assert.equal(hud.isVisible(), true);

        // (b) Classification & ordering: waiting before running, idle-at-start & archived skipped.
        const firstRender = hud.renders.at(-1);
        assert.ok(firstRender, 'expected initial render payload');
        assert.deepEqual(
            firstRender.rows.map(r => [r.id, r.state, r.title, r.workspace]),
            [
                [idWaiting, 'waiting', 'Approve deploy', 'demo app'],
                [idRunning, 'running', 'Fix build', 'regravity'],
            ],
        );

        // (c) Focusing hub hides the HUD; unfocusing shows it after debounce.
        focusedWindow = hub1;
        await advance(500);
        assert.equal(hud.isVisible(), false, 'HUD must hide when hub is focused');

        focusedWindow = null;
        await advance(500);
        assert.equal(hud.isVisible(), false, 'HUD waits for debounce before showing');
        await advance(1000);
        assert.equal(hud.isVisible(), true, 'HUD shows again after debounce');

        // Transition running -> idle (done) and add new running -> error.
        currentSummaries = {
            [idIdle]: currentSummaries[idIdle],
            [idRunning]: {
                annotations: { title: 'Fix build' },
                status: 'CASCADE_RUN_STATUS_IDLE',
                lastModifiedTime: '2026-12-03T10:04:00Z',
                workspaces: [{ workspaceFolderAbsoluteUri: 'file:///D:/My_projects/regravity' }],
            },
            [idError]: {
                annotations: { title: 'Failing task' },
                status: 'CASCADE_RUN_STATUS_RUNNING',
                lastModifiedTime: '2026-12-03T10:05:00Z',
            },
        };
        await advance(3000);
        currentSummaries[idError] = {
            annotations: { title: 'Failing task' },
            status: 'CASCADE_RUN_STATUS_IDLE',
            latestExecutorTerminationReason: 'EXECUTOR_TERMINATION_REASON_ERROR',
            lastModifiedTime: '2026-12-03T10:06:00Z',
        };
        await advance(3000);
        const finishedRender = hud.renders.at(-1);
        assert.deepEqual(
            finishedRender.rows.map(r => [r.id, r.state]),
            [
                [idError, 'error'],
                [idRunning, 'done'],
            ],
        );
        assert.ok(finishedRender.rows[0].durationMs >= 3000, 'error row preserves total elapsed duration');
        assert.ok(finishedRender.rows[1].durationMs >= 3000, 'done row preserves total elapsed duration');

        // Pointer drag moves the HUD window via screen cursor delta and persists the new position
        // without calling setPosition() (which inflates frameless windows on Windows high-DPI).
        assert.equal(hud.options.thickFrame, false, 'HUD disables Windows thickFrame to prevent resize-hit inset inflation');
        const dragStartBounds = { ...hud.getBounds() };
        cursorPoint = { x: dragStartBounds.x + 80, y: dragStartBounds.y + 20 };
        sendAction('/drag/start');
        cursorPoint = { x: dragStartBounds.x - 40, y: dragStartBounds.y + 120 };
        await advance(24);
        sendAction('/drag/end');
        assert.equal(hud.setPositionCalls || 0, 0, 'drag must use setBounds with fixed logical size instead of setPosition');
        assert.equal(hud.getBounds().x, dragStartBounds.x - 120, 'drag updates window x by cursor delta');
        assert.equal(hud.getBounds().y, dragStartBounds.y + 100, 'drag updates window y by cursor delta');
        assert.equal(hud.getBounds().width, dragStartBounds.width, 'drag preserves exact window width');
        assert.equal(hud.getBounds().height, dragStartBounds.height, 'drag preserves exact window height');

        // Only POST actions from the HUD page can open a valid conversation.
        const openPath = '/open/' + idError;
        const openUrl = hudOrigin + openPath;
        let navigationPrevented = false;
        hud.emitWc('will-navigate', { url: openUrl, preventDefault: () => { navigationPrevented = true; } });
        assert.equal(navigationPrevented, true);
        assert.equal(hudRequestHandler(new Request(openUrl)).status, 403);
        assert.equal(hudRequestHandler(new Request(openUrl, { method: 'POST' })).status, 403);
        assert.equal(hudRequestHandler(new Request('https://other.example/')).status, 404);
        sendAction('/open/not-a-uuid');
        assert.equal(hub1.ipcMessages.length, 0);

        hub1.minimized = true;
        sendAction(openPath);
        assert.equal(hub1.restored, 1);
        assert.equal(hub1.focused, 1);
        assert.equal(hub1.wcFocused, 1);
        assert.equal(appFocusCalls.length, 1);
        assert.deepEqual(
            hub1.ipcMessages,
            [['notification:clicked', { cascadeId: idError }]],
            'expected native notification:clicked IPC for target conversation',
        );
        assert.equal(hud.isVisible(), false, 'clicking a row hides HUD when hub focuses');

        // Fallback loadHubWindowUrl fires if router did not update URL within 800ms.
        await advance(800);
        assert.equal(loadHubCalls.length, 1);
        assert.equal(loadHubCalls[0][1], hubOrigin + '/c/' + idError);

        // Unfocus again: idError was cleared by click, idRunning (done) remains.
        focusedWindow = null;
        await advance(1200);
        assert.equal(hud.isVisible(), true);
        assert.deepEqual(hud.renders.at(-1).rows.map(r => r.id), [idRunning]);

        // (f) Preferences, hover opacity restore, settings drawer, collapse, and per-row dismiss.
        sendAction('/pref?opacity=0.80&alwaysOnTop=0&alwaysVisible=1&soundEnabled=1');
        assert.equal(hud.opacityCalls.at(-1), 0.8);
        assert.equal(hud.alwaysOnTopCalls.at(-1)[0], false);
        assert.equal(hud.renders.at(-1).prefs.soundEnabled, true);

        // With alwaysVisible=1, focusing hub keeps HUD visible.
        focusedWindow = hub1;
        await advance(600);
        assert.equal(hud.isVisible(), true, 'alwaysVisible keeps HUD shown while focused');

        // Hover restores opacity to 1.0, leave restores configured opacity.
        cursorPoint = { x: hud.getBounds().x + 10, y: hud.getBounds().y + 10 };
        sendAction('/hover/1');
        assert.equal(hud.opacityCalls.at(-1), 1);
        sendAction('/hover/0');
        assert.equal(hud.opacityCalls.at(-1), 0.8);

        // Windows HTCAPTION drag regions can swallow mouseleave; visibility check resets hover when cursor is outside bounds.
        sendAction('/hover/1');
        assert.equal(hud.opacityCalls.at(-1), 1);
        cursorPoint = { x: 0, y: 0 };
        await advance(500);
        assert.equal(hud.opacityCalls.at(-1), 0.8, 'cursor outside HUD bounds clears stuck hover opacity');

        // Fractional DPI rounding (+1px on getBounds) must not drift position on same-size renders.
        const posBeforeDpi = { x: hud.getBounds().x, y: hud.getBounds().y };
        hud.bounds = { ...hud.bounds, width: hud.bounds.width + 1, height: hud.bounds.height + 1 };
        lightTheme = true;
        await advance(3000);
        assert.equal(hud.renders.at(-1).dark, false, 'HUD theme follows Antigravity isLightTheme()');
        assert.equal(hud.getBounds().x, posBeforeDpi.x, 'fractional DPI rounding must not drift x');
        assert.equal(hud.getBounds().y, posBeforeDpi.y, 'fractional DPI rounding must not drift y');
        lightTheme = false;

        // Settings drawer expands height even when window starts non-resizable, and previews live opacity while open.
        const heightBeforeDrawer = hud.getBounds().height;
        sendAction('/hover/1');
        sendAction('/settings/toggle');
        assert.equal(hud.renders.at(-1).settingsOpen, true);
        assert.ok(hud.getBounds().height > heightBeforeDrawer, 'settings drawer expands HUD height');
        assert.equal(hud.resizable, false, 'HUD restores resizable=false after programmatic resize');
        assert.equal(hud.opacityCalls.at(-1), 0.8, 'settings drawer previews configured opacity live');
        sendAction('/settings/toggle');
        assert.equal(hud.renders.at(-1).settingsOpen, false, 'clicking settings again closes the drawer');
        sendAction('/settings/toggle');
        assert.equal(hud.renders.at(-1).settingsOpen, true, 'the settings button keeps responding');

        sendAction('/collapse/1');
        assert.equal(hud.renders.at(-1).prefs.collapsed, true);
        assert.ok(hud.getBounds().width < 150, 'collapsed mini-pill shrinks width');
        assert.equal(hud.resizable, false);
        sendAction('/collapse/0');
        assert.equal(hud.renders.at(-1).prefs.collapsed, false);
        assert.equal(hud.renders.at(-1).settingsOpen, false, 'collapsing closes the settings drawer');

        // A HUD parked near the bottom-left grows upwards and keeps its left edge.
        const parked = { ...hud.getBounds(), x: 100, y: 900 };
        hud.bounds = parked;
        hud.emit('moved');
        sendAction('/settings/toggle');
        const grown = hud.getBounds();
        assert.ok(grown.height > parked.height);
        assert.equal(grown.x, parked.x, 'left-parked HUD keeps its left edge');
        assert.equal(grown.y + grown.height, parked.y + parked.height, 'bottom-parked HUD keeps its bottom edge');
        sendAction('/settings/toggle');
        assert.equal(hud.getBounds().y, parked.y);
        assert.deepEqual(hud.renders.at(-1).counts, { waiting: 0, running: 0, error: 0, done: 1 });

        // Per-row dismiss clears finished row and hides empty HUD.
        sendAction('/dismiss/' + idRunning);
        assert.equal(hud.renders.at(-1).rows.length, 0);
        assert.equal(hud.isVisible(), false, 'dismissing last finished row hides HUD');

        // Persisted state file stores preferences and logical dimensions.
        const savedPref = JSON.parse(readFileSync(join(userDataDir, 'regravity-floating-hud.json'), 'utf8'));
        assert.equal(savedPref.opacity, 0.8);
        assert.equal(savedPref.alwaysOnTop, false);
        assert.equal(savedPref.alwaysVisible, true);
        assert.equal(savedPref.soundEnabled, true);
        assert.ok(savedPref.width > 0 && savedPref.height > 0, 'persisted state records logical dimensions');

        // (g) Cancelled before-quit (e.g. Confirm Quit -> Cancel) must not kill HUD or its timers.
        const beforeQuitEvent = { defaultPrevented: true, preventDefault() { this.defaultPrevented = true; } };
        for (const fn of (appListeners.get('before-quit') || [])) fn(beforeQuitEvent);
        assert.equal(hud.isDestroyed(), false, 'before-quit must not destroy HUD');
        assert.ok(timers.size > 0, 'before-quit must not clear polling timers');

        // Hide button hides until a session needs attention again.
        focusedWindow = null;
        sendAction('/hide');
        assert.equal(hud.isVisible(), false);
        await advance(1500);
        assert.equal(hud.isVisible(), false, 'dismissed HUD stays hidden');

        const idLater = '66666666-6666-6666-6666-666666666666';
        currentSummaries = {
            ...currentSummaries,
            [idLater]: {
                annotations: { title: 'Approve migration' },
                status: 'CASCADE_RUN_STATUS_IDLE',
                waitingSteps: [{ stepIndex: 2 }],
                lastModifiedTime: '2026-12-03T10:07:00Z',
            },
        };
        await advance(3600);
        assert.equal(hud.isVisible(), true, 'a new approval request brings the hidden HUD back');
        assert.deepEqual(hud.renders.at(-1).rows.map(r => [r.id, r.state]), [[idLater, 'waiting']]);

        // Clear finished removes every finished row at once.
        currentSummaries[idLater] = { ...currentSummaries[idLater], waitingSteps: [] };
        await advance(3000);
        assert.deepEqual(hud.renders.at(-1).rows.map(r => [r.id, r.state]), [[idLater, 'done']]);
        sendAction('/clear-finished');
        assert.equal(hud.renders.at(-1).rows.length, 0);
        assert.equal(hud.isVisible(), false, 'clearing the last finished row hides HUD');

        // Canceled session is not misclassified as done.
        const idCanceled = '77777777-7777-7777-7777-777777777777';
        currentSummaries = {
            ...currentSummaries,
            [idCanceled]: {
                annotations: { title: 'Stopped by user' },
                status: 'CASCADE_RUN_STATUS_RUNNING',
                lastModifiedTime: '2026-12-03T10:08:00Z',
            },
        };
        await advance(3000);
        currentSummaries[idCanceled] = {
            annotations: { title: 'Stopped by user' },
            status: 'CASCADE_RUN_STATUS_CANCELED',
            latestExecutorTerminationReason: 'EXECUTOR_TERMINATION_REASON_USER_CANCELED',
            lastModifiedTime: '2026-12-03T10:09:00Z',
        };
        await advance(3000);
        assert.equal(hud.renders.at(-1).rows.some(r => r.id === idCanceled), false, 'canceled session is not shown as done');

        // Subagents keep an idle parent in running state (with count), roll up waiting, and never appear as separate rows.
        assert.equal(lastFetchBody, '{}', 'HUD requests subtrajectories so running subagents are visible');
        const idParent = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
        const idSub1 = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
        const idSub2 = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
        const idSubKilled = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
        const idSideQuestion = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee';
        focusedWindow = null;
        currentSummaries = {
            [idParent]: {
                annotations: { title: 'Agy 2.38.0 adapt' },
                status: 'CASCADE_RUN_STATUS_RUNNING',
                lastModifiedTime: '2026-12-03T10:10:00Z',
                workspaces: [{ workspaceFolderAbsoluteUri: 'file:///D:/My_projects/regravity' }],
            },
            [idSideQuestion]: {
                annotations: { title: 'Hidden side question' },
                status: 'CASCADE_RUN_STATUS_RUNNING',
                trajectoryType: 'CORTEX_TRAJECTORY_TYPE_SIDE_QUESTION',
                lastModifiedTime: '2026-12-03T10:10:01Z',
            },
        };
        await advance(3000);
        const parentRowStart = hud.renders.at(-1).rows.find(r => r.id === idParent);
        assert.ok(parentRowStart, 'parent starts running');
        assert.equal(parentRowStart.state, 'running');
        assert.equal(parentRowStart.subagents, 0);
        assert.equal(hud.renders.at(-1).rows.some(r => r.id === idSideQuestion), false, 'side question is excluded');
        const parentSince = parentRowStart.since;

        // Main conversation becomes IDLE while 2 subagents (direct + nested) keep running and 1 killed subagent is ignored.
        currentSummaries = {
            [idParent]: {
                annotations: { title: 'Agy 2.38.0 adapt' },
                status: 'CASCADE_RUN_STATUS_IDLE',
                lastModifiedTime: '2026-12-03T10:10:05Z',
                workspaces: [{ workspaceFolderAbsoluteUri: 'file:///D:/My_projects/regravity' }],
            },
            [idSub1]: {
                annotations: { title: 'Translator 1' },
                status: 'CASCADE_RUN_STATUS_RUNNING',
                trajectoryMetadata: { parentConversationId: idParent },
                lastModifiedTime: '2026-12-03T10:10:08Z',
            },
            [idSub2]: {
                annotations: { title: 'Nested Translator 2' },
                status: 'CASCADE_RUN_STATUS_RUNNING',
                trajectoryMetadata: { parentConversationId: idSub1, rootConversationId: idParent },
                lastModifiedTime: '2026-12-03T10:10:09Z',
            },
            [idSubKilled]: {
                annotations: { title: 'Killed Subagent' },
                status: 'CASCADE_RUN_STATUS_RUNNING',
                killed: true,
                trajectoryMetadata: { parentConversationId: idParent },
                lastModifiedTime: '2026-12-03T10:10:07Z',
            },
        };
        await advance(3000);
        const subRunningRender = hud.renders.at(-1);
        assert.deepEqual(
            subRunningRender.rows.map(r => [r.id, r.state, r.subagents]),
            [[idParent, 'running', 2]],
            'idle parent with 2 running subagents stays running with count 2 and hides subagent rows',
        );
        assert.equal(subRunningRender.rows[0].since, parentSince, 'elapsed timer stays continuous when handing off to subagents');
        assert.deepEqual(subRunningRender.counts, { waiting: 0, running: 1, error: 0, done: 0 });

        // Clicking the parent while subagents still run must not dismiss it.
        sendAction('/open/' + idParent);
        assert.equal(hud.renders.at(-1).rows.length, 1);
        assert.equal(hud.renders.at(-1).rows[0].id, idParent);

        // Subagent needing approval escalates parent to waiting and wakes a hidden HUD.
        focusedWindow = null;
        sendAction('/hide');
        currentSummaries[idSub1] = {
            ...currentSummaries[idSub1],
            status: 'CASCADE_RUN_STATUS_IDLE',
            waitingSteps: [{ stepIndex: 3 }],
            lastModifiedTime: '2026-12-03T10:10:15Z',
        };
        await advance(3600);
        assert.equal(hud.isVisible(), true, 'waiting subagent brings back hidden HUD');
        assert.deepEqual(
            hud.renders.at(-1).rows.map(r => [r.id, r.state, r.subagents]),
            [[idParent, 'waiting', 0]],
        );

        // Once subagent 1 resumes and subagent 2 finishes, count drops to 1; when both finish, parent becomes done.
        currentSummaries[idSub1] = {
            ...currentSummaries[idSub1],
            status: 'CASCADE_RUN_STATUS_RUNNING',
            waitingSteps: [],
            lastModifiedTime: '2026-12-03T10:10:20Z',
        };
        currentSummaries[idSub2] = {
            ...currentSummaries[idSub2],
            status: 'CASCADE_RUN_STATUS_IDLE',
            lastModifiedTime: '2026-12-03T10:10:21Z',
        };
        await advance(3000);
        assert.deepEqual(
            hud.renders.at(-1).rows.map(r => [r.id, r.state, r.subagents]),
            [[idParent, 'running', 1]],
        );

        currentSummaries[idSub1] = {
            ...currentSummaries[idSub1],
            status: 'CASCADE_RUN_STATUS_IDLE',
            lastModifiedTime: '2026-12-03T10:10:25Z',
        };
        await advance(3000);
        assert.deepEqual(
            hud.renders.at(-1).rows.map(r => [r.id, r.state, r.subagents]),
            [[idParent, 'done', 0]],
            'parent transitions to done only after all subagents finish',
        );
        assert.ok(hud.renders.at(-1).rows[0].durationMs >= 12000,
            'finished parent retains full run duration across subagent and waiting transitions');
        sendAction('/clear-finished');

        // Rapid openConversation clicks cancel the earlier 800ms fallback, and about:blank falls back to LS origin.
        const idNavA = '88888888-8888-8888-8888-888888888888';
        const idNavB = '99999999-9999-9999-9999-999999999999';
        const prevLoadCount = loadHubCalls.length;
        hub1.url = 'about:blank';
        sendAction('/open/' + idNavA);
        await advance(200);
        sendAction('/open/' + idNavB);
        await advance(900);
        assert.equal(loadHubCalls.length, prevLoadCount + 1, 'earlier fallback timer is cancelled by newer click');
        assert.equal(loadHubCalls.at(-1)[1], hubOrigin + '/c/' + idNavB, 'about:blank falls back to LS origin rather than "null"');
        hub1.url = hubOrigin + '/c/' + idNavB;

        // Clicking the already-open conversation must also cancel a pending fallback.
        const loadsBeforeReclick = loadHubCalls.length;
        sendAction('/open/' + idNavA);
        await advance(200);
        sendAction('/open/' + idNavB);
        await advance(900);
        assert.equal(loadHubCalls.length, loadsBeforeReclick, 'the older fallback must not navigate away from the current conversation');

        // Settings overlay (/c/<id>?settingsOpen=true) must still send notification:clicked to dismiss the overlay.
        hub1.url = hubOrigin + '/c/' + idNavB + '?settingsOpen=true';
        const ipcBeforeOverlay = hub1.ipcMessages.length;
        sendAction('/open/' + idNavB);
        assert.equal(hub1.ipcMessages.length, ipcBeforeOverlay + 1, 'overlay on target conversation still triggers router navigation');
        hub1.url = hubOrigin + '/c/' + idNavB;
        await advance(900);
        assert.equal(loadHubCalls.length, loadsBeforeReclick, 'router clearing settingsOpen satisfies fallback check');

        // Multi-window selection prefers the Hub window already showing the conversation (including split panes),
        // and raises windows blocked by the Windows foreground lock.
        const topToggles = [];
        const hub2 = {
            minimized: false,
            shown: 0,
            focused: 0,
            destroyed: false,
            url: hubOrigin + '/c/' + idNavA + '+' + idNavB + '?focused=%22' + idNavB + '%22',
            ipcMessages: [],
            isDestroyed() { return this.destroyed; },
            isMinimized() { return false; },
            isFocused() { return false; },
            isAlwaysOnTop() { return false; },
            setAlwaysOnTop(v) { topToggles.push(v); },
            show() { this.shown++; },
            focus() { this.focused++; },
            wc: {
                isDestroyed: () => false,
                getURL: () => hub2.url,
                focus() {},
                send: (ch, p) => hub2.ipcMessages.push([ch, p]),
            },
        };
        hub1.url = hubOrigin + '/c/' + idIdle;
        localHubs = [hub1, hub2];
        sendAction('/open/' + idNavA);
        assert.equal(hub2.shown >= 1 && hub2.focused >= 1, true, 'prefers Hub window that already contains target conversation');
        assert.deepEqual(topToggles, [true, false], 'briefly toggles alwaysOnTop when OS blocks focus()');
        assert.deepEqual(hub2.ipcMessages, [['notification:clicked', { cascadeId: idNavA }]], 'switches focused pane in split view');
        hub2.url = hubOrigin + '/c/' + idNavA;
        await advance(900);
        localHubs = [hub1];

        // render-process-gone destroys the dead HUD window so it can be recreated cleanly.
        hud.emitWc('render-process-gone');
        assert.equal(hud.isDestroyed(), true, 'render-process-gone destroys dead HUD');

        // (d) Destroy HUD immediately via onHubWindowFocusChange when no local hub windows remain.
        localHubs = [];
        hubFocusCallback?.();
        assert.equal(hud.destroyCount, 1);
        assert.equal(hud.isDestroyed(), true);

        // (h) will-quit cleans up timers and focus subscription when Electron is actually exiting.
        assert.ok((appListeners.get('will-quit') || []).length > 0, 'expected will-quit cleanup handler');
        for (const fn of (appListeners.get('will-quit') || [])) fn();
        assert.equal(timers.size, 0, 'will-quit must clear all HUD timers');
        assert.equal(hubFocusUnsubscribed, true, 'will-quit unsubscribes from hub focus changes');
    } finally {
        Date.now = realDateNow;
    }
}

test().catch((err) => {
    console.error(err);
    process.exit(1);
});
