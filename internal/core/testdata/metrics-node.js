const assert = require('node:assert/strict');
const { mkdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { DatabaseSync } = require('node:sqlite');

function varint(value) {
    const bytes = [];
    while (value >= 128) {
        bytes.push(value % 128 + 128);
        value = Math.floor(value / 128);
    }
    return Buffer.from([...bytes, value]);
}

function scalar(field, value) {
    return Buffer.concat([varint(field * 8), varint(value)]);
}

function message(field, ...values) {
    const body = Buffer.concat(values);
    return Buffer.concat([varint(field * 8 + 2), varint(body.length), body]);
}

function stringField(field, value) {
    const body = Buffer.from(value, 'utf8');
    return Buffer.concat([varint(field * 8 + 2), varint(body.length), body]);
}

function generation(output, { estimatedUsed, includeFirstToken = true, breakdown, responseModel, responseModelFull } = {}) {
    const window = [scalar(4, 10000)];
    if (estimatedUsed !== undefined) window.push(scalar(1, estimatedUsed));
    if (Array.isArray(breakdown) && breakdown.length) {
        const sections = breakdown.map(sec => {
            const parts = [stringField(1, sec.name), scalar(2, sec.category ?? 1), scalar(4, sec.tokens)];
            if (sec.isStatic) parts.push(scalar(3, 1));
            return message(1, ...parts);
        });
        window.push(message(3, ...sections));
    }
    const call = [
        message(4, scalar(2, 200), scalar(3, output), scalar(4, 600), scalar(5, 800)),
        message(9, message(10, ...window)),
        message(12, scalar(1, 5)),
    ];
    if (includeFirstToken) call.push(message(11, scalar(1, 1), scalar(2, 250000000)));
    if (responseModelFull) call.push(stringField(22, responseModelFull));
    if (responseModel) call.push(stringField(19, responseModel));
    return message(1, ...call);
}

async function test() {
    const home = process.argv[2];
    const directory = join(home, '.gemini', 'antigravity', 'conversations');
    mkdirSync(directory, { recursive: true });
    const id = '10000000-0000-0000-0000-000000000000';
    const db = new DatabaseSync(join(directory, id + '.db'));
    try {
        db.exec('PRAGMA journal_mode = WAL; CREATE TABLE gen_metadata (idx INTEGER PRIMARY KEY, data BLOB)');
        const insert = db.prepare('INSERT INTO gen_metadata VALUES (?, ?)');
        insert.run(1, generation(1200, { responseModel: 'previous' }));
        insert.run(2, Buffer.from([10, 5, 1]));
        const handlers = new Map();
        const origin = 'http://127.0.0.1:50000';
        const install = new Function('require', readFileSync('../../assets/patches/metrics-main.jsfrag', 'utf8'));
        install((module) => {
            if (module === './utils') return { isLocalHubTopFrame: (event) => event.local };
            if (module === './languageServer') return { getLsBaseUrl: () => origin, getLsCsrfToken: () => 'fixture' };
            if (module === 'electron') return {
                app: { getPath: () => home },
                ipcMain: { handle: (channel, fn) => handlers.set(channel, fn) },
            };
            return require(module);
        });
        const event = { local: true };
        const handle = handlers.get('regravity:session-metrics');
        const quota = handlers.get('regravity:model-quota');
        const pillMode = handlers.get('regravity:metrics-pill-mode');
        const firstHub = {local: true, senderFrame: {url: origin + '/c/example'}};
        const reloadedHub = {local: true, senderFrame: {url: 'https://127.0.0.1:50001/c/example'}};
        assert.equal(pillMode(firstHub), 'auto');
        assert.equal(pillMode({local: false}, 'compact'), null);
        assert.equal(pillMode(firstHub, 'compact', true), 'compact');
        assert.equal(pillMode(reloadedHub), 'compact');
        assert.equal(pillMode(reloadedHub, 'auto', true), 'compact');
        assert.equal(pillMode(reloadedHub, 'auto'), 'auto');
        assert.equal(pillMode(firstHub, 'invalid'), 'auto');
        assert.equal(readFileSync(join(home, 'regravity-metrics-pill-mode'), 'utf8'), 'auto');

        // 1. Quota security, deduplication, retired Argon filtering, and GetUserStatus enrichment.
        const calls = { summary: 0, status: 0, summaryBodies: [] };
        let replySummary;
        let replyStatus;
        const quotaSession = {
            fetch(url, options) {
                assert.equal(options.method, 'POST');
                assert.equal(options.headers['x-codeium-csrf-token'], 'fixture');
                if (url === origin + '/exa.language_server_pb.LanguageServerService/RetrieveUserQuotaSummary') {
                    calls.summary++;
                    calls.summaryBodies.push(JSON.parse(options.body));
                    return new Promise(resolve => { replySummary = resolve; });
                }
                if (url === origin + '/exa.language_server_pb.LanguageServerService/GetUserStatus') {
                    calls.status++;
                    return new Promise(resolve => { replyStatus = resolve; });
                }
                throw new Error('Unexpected URL: ' + url);
            },
        };
        const hub = { local: true, senderFrame: { url: origin + '/c/example' }, sender: { session: quotaSession } };
        assert.equal(await quota({ ...hub, local: false }), null);
        assert.equal(await quota({ ...hub, senderFrame: { url: 'https://example.org/' } }), null);
        assert.equal(calls.summary, 0);
        assert.equal(calls.status, 0);

        const first = quota(hub);
        const concurrent = quota(hub);
        assert.equal(calls.summary, 1);
        assert.equal(calls.status, 1);
        replySummary({
            ok: true,
            json: async () => ({
                response: {
                    groups: [
                        {
                            displayName: 'Legacy Argon',
                            buckets: [
                                { bucketId: 'argon:5h', window: '5h', remainingFraction: 0.2 },
                                { bucketId: 'argon:weekly', window: 'weekly', remainingFraction: 0.3 },
                            ],
                        },
                        {
                            displayName: 'Gemini',
                            description: 'Models within this group: Gemini 4 Neon, Gemini 4 Argon',
                            buckets: [
                                { bucketId: 'gemini-argon-v1-5h', window: '5h', remainingFraction: 0.1 },
                                { bucketId: 'gemini:5h', window: '5h', remainingFraction: 0, resetTime: '2026-11-25T12:00:00Z' },
                                { bucketId: 'gemini:weekly', window: 'weekly' },
                                { disabled: true, remainingFraction: 1 },
                            ],
                        },
                    ],
                },
            }),
        });
        replyStatus({
            ok: true,
            json: async () => ({
                userStatus: {
                    cascadeModelConfigData: {
                        clientModelConfigs: [
                            {
                                label: 'Gemini 4 Neon',
                                modelOrAlias: { model: 'gemini-4-neon', alias: 'neon' },
                                quotaInfo: { remainingFraction: 0.75, resetTime: '2026-11-25T15:00:00Z' },
                            },
                        ],
                    },
                },
            }),
        });
        const quotaData = await first;
        assert.deepEqual(quotaData, await concurrent);
        assert.equal(quotaData.groups.length, 1);
        assert.equal(quotaData.groups[0].name, 'Gemini');
        assert.deepEqual(quotaData.groups[0].modelIds, ['Gemini 4 Neon', 'Gemini 4 Argon']);
        assert.deepEqual(quotaData.groups[0].buckets.map(bucket => bucket.fraction), [0, null, null]);
        assert.equal(quotaData.groups[0].buckets[0].reset, '2026-11-25T12:00:00Z');
        assert.equal(quotaData.models.length, 1);
        assert.equal(quotaData.models[0].fraction, 0.75);
        assert.deepEqual(calls.summaryBodies[0], { forceRefresh: true }, 'initial quota fetch bypasses stale LS cache');

        const failed = quota(hub);
        replySummary({ ok: false });
        replyStatus({ ok: false });
        assert.equal(await failed, null);
        assert.deepEqual(calls.summaryBodies[1], {}, 'immediate repeat within cooldown reuses fresh LS cache');

        const empty = quota(hub);
        replySummary({ ok: true, json: async () => ({ response: {} }) });
        replyStatus({ ok: false });
        assert.deepEqual(await empty, { groups: [], models: [] });

        // 1b. Conservative quota pacing estimator (sustained burn before reset vs reset/safe pace).
        const realNow = Date.now;
        try {
            let fakeNow = Date.parse('2026-12-15T10:00:00Z');
            Date.now = () => fakeNow;
            const paceSample = async (fraction, resetIso) => {
                const p = quota(hub, true);
                replySummary({
                    ok: true,
                    json: async () => ({
                        response: {
                            groups: [{
                                displayName: 'Gemini',
                                buckets: [{ bucketId: 'gemini:5h', window: '5h', remainingFraction: fraction, resetTime: resetIso }],
                            }],
                        },
                    }),
                });
                replyStatus({ ok: true, json: async () => ({ userStatus: { email: 'pace@example.com' } }) });
                return (await p).groups[0].buckets[0];
            };
            const resetIso = '2026-12-15T15:00:00Z';
            // 1st and 2nd samples (<3 samples) must not guess ETA.
            assert.equal((await paceSample(0.80, resetIso)).etaMs, undefined);
            fakeNow += 60_000;
            assert.equal((await paceSample(0.75, resetIso)).etaMs, undefined);
            // 3rd sample spanning 2m with 10% drop -> 5%/min -> 0.70 / 0.05 = 14m (tooltip-only: >25% & <10m span).
            fakeNow += 60_000;
            const burning = await paceSample(0.70, resetIso);
            assert.ok(burning.etaMs >= 13 * 60_000 && burning.etaMs <= 15 * 60_000, 'expected ~14m ETA, got ' + burning.etaMs);
            assert.equal(burning.etaInline, undefined);
            // Sustained burn >= 10m with remaining <= 25% promotes ETA to inline warning.
            fakeNow += 9 * 60_000;
            const critical = await paceSample(0.20, resetIso);
            assert.ok(critical.etaMs > 0, 'expected critical ETA');
            assert.equal(critical.etaInline, true);
            // If quota jumps back up (refill/reset), earlier samples are cleared.
            fakeNow += 60_000;
            assert.equal((await paceSample(0.95, resetIso)).etaMs, undefined);
        } finally {
            Date.now = realNow;
        }

        // 2. Read-only SQLite fallback path (when no LS session is attached).
        assert.deepEqual(await handle(event, id), {
            used: 1600, limit: 10000, speed: 192, streamingSpeed: 240, overallSpeed: 192, cacheRate: 0.5, firstToken: 1.25,
        });
        assert.equal(await handle({ local: false }, id), null);
        assert.equal(await handle(event, '../unknown'), null);
        assert.equal(await handle(event, '20000000-0000-0000-0000-000000000000'), null);
        insert.run(3, generation(1400, { estimatedUsed: 2500 }));
        const updated = await handle(event, id);
        assert.deepEqual(updated, {
            used: 2500, limit: 10000, speed: 224, streamingSpeed: 280, overallSpeed: 224, cacheRate: 0.5, firstToken: 1.25,
        });
        assert.deepEqual(await handle(event, id), updated);
        insert.run(4, generation(1400, { estimatedUsed: 2500, includeFirstToken: false }));
        assert.deepEqual(await handle(event, id), {
            ...updated, speed: null, streamingSpeed: 280, overallSpeed: null, firstToken: null,
        });

        // 3. Live LS ConnectRPC metrics with speed breakdown, tool/error filtering, and SQLite cache merge.
        const rpcRequests = [];
        const rpcSession = {
            async fetch(url, options) {
                const body = JSON.parse(options.body);
                rpcRequests.push({ url, body });
                if (url.endsWith('/GetCascadeTrajectory')) {
                    return { ok: true, json: async () => ({ numTotalGeneratorMetadata: 20 }) };
                }
                if (url.endsWith('/GetCascadeTrajectoryGeneratorMetadata')) {
                    assert.equal(body.cascadeId, id);
                    assert.equal(body.generatorMetadataOffset, 8);
                    return {
                        ok: true,
                        json: async () => ({
                            generatorMetadata: [
                                // Older text turn with thinking tokens (should win over newer pure tool turn).
                                {
                                    done: true,
                                    chatModel: {
                                        modelDisplayName: 'Gemini 4 Neon',
                                        timeToFirstToken: '1s',
                                        streamingDuration: '4s',
                                        usage: { outputTokens: '500', thinkingOutputTokens: '300', responseOutputTokens: '200' },
                                        chatStartMetadata: { contextWindowMetadata: { estimatedTokensUsed: 4200, maxContextTokens: 128000 } },
                                    },
                                },
                                // Newer pure tool-call turn (0 visible response tokens).
                                {
                                    done: true,
                                    chatModel: {
                                        modelDisplayName: 'Gemini 4 Neon',
                                        responseModel: 'models/gemini-4-neon-s',
                                        timeToFirstToken: '500ms',
                                        streamingDuration: '2s',
                                        usage: { outputTokens: '60', responseOutputTokens: '0' },
                                        chatStartMetadata: { contextWindowMetadata: { estimatedTokensUsed: 4800, maxContextTokens: 128000 } },
                                    },
                                },
                                // Newest row failed with error (must be ignored).
                                {
                                    error: { message: 'rate limited' },
                                    chatModel: {
                                        modelDisplayName: 'Gemini 4 Neon',
                                        timeToFirstToken: '100ms',
                                        streamingDuration: '1s',
                                        usage: { outputTokens: '9999' },
                                    },
                                },
                                // In-flight streaming row (must not distort speed).
                                {
                                    isStreaming: true,
                                    chatModel: {
                                        modelDisplayName: 'Gemini 4 Neon',
                                        streamingDuration: '100ms',
                                        usage: { outputTokens: '10' },
                                    },
                                },
                            ],
                        }),
                    };
                }
                throw new Error('Unexpected RPC URL: ' + url);
            },
        };
        const rpcHub = { local: true, senderFrame: { url: origin + '/c/' + id }, sender: { session: rpcSession } };
        const rpcMetrics = await handle(rpcHub, id, 'Orchestrator (Neon)');
        assert.equal(rpcRequests.length, 2);
        // Context comes from latest valid non-error turn (4800), speed comes from text-producing turn (200 / 5s = 40,
        // streaming 500 / 4s = 125, overall 500 / 5s = 100), cacheRate merges from SQLite (0.5).
        assert.deepEqual(rpcMetrics, {
            used: 4800,
            limit: 128000,
            speed: 40,
            streamingSpeed: 125,
            overallSpeed: 100,
            cacheRate: 0.5,
            firstToken: 1,
        });

        insert.run(5, generation(1400, { estimatedUsed: 2500 }));
        const streamingHub = { ...rpcHub, sender: { session: { async fetch() {
            return {ok: true, json: async () => ({trajectory: {generatorMetadata: [{
                isStreaming: true,
                chatModel: {
                    usage: { inputTokens: '500', cacheReadInputTokens: '500' },
                    chatStartMetadata: { contextWindowMetadata: { estimatedTokensUsed: 4800, maxContextTokens: 128000 } },
                },
            }]}})};
        } } } };
        assert.deepEqual(await handle(streamingHub, id), {...updated, used: 4800, limit: 128000});

        const usageHub = usage => ({ ...rpcHub, sender: { session: { async fetch() {
            return {ok: true, json: async () => ({trajectory: {generatorMetadata: [{ chatModel: {usage} }]}})};
        } } } });
        const writesAndHits = await handle(usageHub({inputTokens: 100, cacheReadTokens: 150, cacheWriteTokens: 250}), id);
        assert.equal(writesAndHits.used, 500);
        assert.equal(writesAndHits.cacheRate, 0.3);
        const writesOnly = await handle(usageHub({inputTokens: 100, cacheWriteTokens: 250}), id);
        assert.equal(writesOnly.used, 350);
        assert.equal(writesOnly.cacheRate, 0);
        const coldInputOnly = await handle(usageHub({inputTokens: 26081}), id);
        assert.equal(coldInputOnly.used, 26081);
        assert.equal(coldInputOnly.cacheRate, 0, 'proto3-omitted zero cacheReadTokens must not fall back to stale SQLite cacheRate');

        // 4. RPC failure falls back cleanly to SQLite.
        const failingHub = {
            local: true,
            senderFrame: { url: origin + '/c/' + id },
            sender: { session: { async fetch() { return { ok: false }; } } },
        };
        const fallbackMetrics = await handle(failingHub, id, 'Gemini 4 Neon');
        assert.deepEqual(fallbackMetrics, updated);

        // 5. SQLite context window breakdown + responseModel decoding.
        insert.run(6, generation(1400, {
            estimatedUsed: 4200,
            responseModel: 'short', responseModelFull: 'vendor/gemini-4-neon-r',
            breakdown: [
                { name: 'System Prompt', category: 1, isStatic: true, tokens: 300 },
                { name: 'Tools', category: 2, isStatic: true, tokens: 900 },
                { name: 'Rules', category: 3, isStatic: true, tokens: 400 },
                { name: 'Chat Messages', category: 7, isStatic: false, tokens: 2600 },
            ],
        }));
        const withBreakdown = await handle(event, id);
        assert.equal(withBreakdown.responseModel, 'vendor/gemini-4-neon-r');
        assert.equal((await handle(streamingHub, id)).responseModel, undefined, 'do not inherit an older SQLite model');
        const reported = { ...rpcHub, sender: { session: { async fetch(url) {
            if (url.endsWith('/GetCascadeTrajectory')) return {ok: true, json: async () => ({trajectory: {}})};
            return {ok: true, json: async () => ({generatorMetadata: [
                {chatModel: {responseModel: 'previous', modelDisplayName: 'Selected'}},
                {chatModel: {responseModel: 'short', responseModelFull: 'vendor/model-v2'}},
            ]})};
        } } } };
        assert.equal((await handle(reported, id, 'Selected')).responseModel, 'vendor/model-v2');
        assert.deepEqual(withBreakdown.contextBreakdown, {
            system: 1600,
            conversation: 2600,
            items: [
                { name: 'Tools', tokens: 900 },
                { name: 'Rules', tokens: 400 },
                { name: 'System Prompt', tokens: 300 },
            ],
        });
    } finally {
        db.close();
    }
}

test().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
