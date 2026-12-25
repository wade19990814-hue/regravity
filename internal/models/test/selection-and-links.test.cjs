'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const {selectModels, subscriptionModel} = require('../runtime/model-selection.cjs');
const {deliverChatGPT, isGoogleLogin} = require('../runtime/login-links.cjs');
const {SlotTable, injectCatalogue, resolveVariant, subscriptionPickerLabels} = require('../runtime/vendor/native-models.cjs');
const {MODEL_ICONS} = require('../runtime/model-icons.cjs');

test('label-only pickers identify subscription variants only when the served catalogue is unambiguous', () => {
  const group = 'regravity-chatgpt-123456abcdef';
  const catalogue = {groupedModels:{[group]:{displayName:'GPT-6.2 Sol',supportedThinkingLevels:[{thinkingSuffix:'high',thinkingDisplayName:'High'}]}},
    models:{[group+'-high']:{displayName:'GPT-6.2 Sol (High)'}}};
  assert.ok(subscriptionPickerLabels(catalogue).get(group).includes('GPT-6.2 Sol High'));
  catalogue.models['regravity-custom-123456abcdef'] = {displayName:'GPT-6.2 Sol High'};
  assert.ok(!subscriptionPickerLabels(catalogue).get(group).includes('GPT-6.2 Sol High'));
});
const {requestFor} = require('../runtime/vendor/responses.cjs');

test('persisted selection accepts legacy subscription rows and rejects alternate destinations', () => {
  const {readSelection} = require('../runtime/model-selection.cjs');
  const row = subscriptionModel({slug:'test'});
  assert.deepEqual(readSelection([row]), [row]);
  for (const changes of [{authType:'custom'}, {baseUrl:'https://example.org'}, {id:'other'}, {reasoningEfforts:[{}]}])
    assert.throws(() => readSelection([{...row,...changes}]));
});

test('subscription speed and reasoning effort are independent', () => {
  const entry = {slug:'gpt-6.2-sol', supported_reasoning_levels:[{effort:'low'}]};
  assert.equal(subscriptionModel(entry).supportsFast, false);
  assert.equal(subscriptionModel({...entry, service_tiers:[{id:'ultrafast'}]}).supportsFast, false);
  assert.equal(subscriptionModel({...entry, additional_speed_tiers:['fast']}).supportsFast, true);
  const row = subscriptionModel({...entry, service_tiers:[{id:'priority', description:'1.5x speed, increased usage'}]});
  assert.equal(row.speedMultiplier, '1.5');
  assert.equal(subscriptionModel({...entry, additional_speed_tiers:['fast']}).speedMultiplier, undefined);
  assert.equal(row.supportsFast, true);
  const request = {contents:[{role:'user', parts:[{text:'Hello'}]}]};
  const standard = requestFor(row, request, 'low');
  assert.equal(Object.hasOwn(standard, 'service_tier'), false);
  assert.deepEqual(requestFor({...row, fastMode:true}, request, 'low'), {...standard, service_tier:'priority'});
});

test('Ultra uses max on the subscription wire without changing custom Responses requests', () => {
  const request = {contents:[{role:'user', parts:[{text:'hi'}]}]};
  const row = {model:'gpt-6.2-sol', authType:'siwc'};
  for (const fastMode of [false, true]) {
    const payload = requestFor({...row, fastMode}, request, 'ultra');
    assert.deepEqual(payload.reasoning, {effort:'max'});
    assert.equal(payload.service_tier, fastMode ? 'priority' : undefined);
  }
  assert.deepEqual(requestFor({...row, authType:'custom'}, request, 'ultra').reasoning, {effort:'ultra'});
});

test('each checked model has a stable chat menu entry and resolves to its own route', () => {
  const a = {id: 'a', model: 'first', authType: 'siwc', reasoningEfforts: []};
  const b = {...a, id: 'b', model: 'second'};
  const selected = selectModels(['first','second'], [b], [a]);
  const catalogue = {models: {}, agentModelSorts: [{groups: [{modelIds: []}]}]};
  const slots = new SlotTable();
  const original = injectCatalogue(catalogue, selected, slots);
  const ids = original.catalogue.agentModelSorts[0].groups[0].modelIds;
  assert.deepEqual(ids.map(id => resolveVariant(id, selected).connectionId), ['a','b']);
  assert.deepEqual([...injectCatalogue(catalogue, [b,a], slots).variants.keys()].sort(), [...ids].sort());
  assert.deepEqual(selectModels([], [b], selected), []);
  assert.throws(() => selectModels(['unknown'], [a], []));
  assert.throws(() => selectModels(['first','first'], [a], []));
});

test('subscriptions default to medium when supported and preserve their saved model numbers', () => {
  const raw = {slug: 'gpt-6.2-sol', display_name: 'GPT-6.2-Sol', default_reasoning_level: 'low',
    supported_reasoning_levels: [{effort:'low'}, {effort:'medium'}, {effort:'high'}, {effort:'max'}, {effort:'ultra'}]};
  const upgraded = subscriptionModel(raw);
  assert.equal(upgraded.displayName, 'GPT-6.2 Sol');
  assert.equal(subscriptionModel({...raw, slug:'custom', display_name:'Example 2.0'}).displayName, 'Example 2.0');
  const legacy = {...upgraded, displayName: undefined, reasoningEfforts: []};
  const catalogue = {agentModelSorts:[{groups:[{modelIds:[]}]}]};
  const slots = new SlotTable();
  const before = injectCatalogue(catalogue, [legacy], slots);
  const [oldId] = before.variants.keys();
  const after = injectCatalogue(catalogue, [upgraded], slots);
  const group = after.catalogue.groupedModels[oldId];
  assert.equal(group.displayName, upgraded.displayName);
  assert.equal(group.defaultThinkingSuffix, 'medium');
  assert.deepEqual(group.supportedThinkingLevels.map(level => level.thinkingSuffix), ['low','medium','high','max']);
  assert.equal(after.variants.has(oldId+'-ultra'), false);
  assert.equal(before.catalogue.models[oldId].model, after.catalogue.models[oldId+'-medium'].model);
  assert.equal(resolveVariant(oldId, [upgraded]).effort, 'medium');
  assert.equal(resolveVariant(oldId+'-low', [upgraded]).effort, 'low');
  assert.equal(resolveVariant(oldId, [{...upgraded, reasoningEfforts:['low','high']}]).effort, 'low');
  assert.equal(resolveVariant(oldId+'-ultra', [upgraded]).effort, 'max');
  assert.equal(resolveVariant(oldId+'-ultra', [{...upgraded, reasoningEfforts:['low','ultra']}]).effort, 'low');
  assert.equal(resolveVariant(oldId+'-ultra', [legacy]).id, oldId);
});

test('copy writes only the authorization link and never launches a browser', async () => {
  const issuer = 'https://auth.openai.com', url = issuer + '/authorize?response_type=code&state=fixture';
  const copied = [], opened = [];
  const deps = {issuer, clipboard: {writeText: s => copied.push(s)}, shell: {openExternal: async s => opened.push(s)}};
  await deliverChatGPT(url, 'copy', deps);
  assert.deepEqual(copied, [url]); assert.deepEqual(opened, []);
  await deliverChatGPT(url, 'browser', deps);
  assert.deepEqual(opened, [url]); assert.deepEqual(copied, [url]);
  assert.equal(isGoogleLogin('https://accounts.google.com/o/oauth2/v2/auth?response_type=code&state=example'), true);
  for (const other of ['https://example.org/', 'http://127.0.0.1/callback?code=example', 'https://accounts.google.com/']) {
    assert.equal(isGoogleLogin(other), false);
    await assert.rejects(deliverChatGPT(other, 'copy', deps));
  }
});

test('catalogue entries resolve adaptive vendor iconDetails for subscription and custom models', () => {
  const dataUriRe = /^data:image\/svg\+xml;base64,[A-Za-z0-9+/]+=*$/;
  for (const [key, icon] of Object.entries(MODEL_ICONS)) {
    for (const field of ['uri', 'darkUri']) {
      if (icon[field] === undefined) continue;
      assert.match(icon[field], dataUriRe, `${key}.${field} must be a compact base64 SVG data URI`);
      const svg = Buffer.from(icon[field].slice(icon[field].indexOf(',') + 1), 'base64').toString('utf8');
      assert.ok(svg.startsWith('<svg') && svg.includes('viewBox="0 0 24 24"'), `${key}.${field} must be a 24x24 SVG`);
      assert.equal(svg.includes('currentColor'), false, `${key}.${field} must resolve currentColor for <img> rendering`);
    }
  }
  for (const key of ['openai', 'glm', 'kimi', 'grok']) {
    assert.ok(MODEL_ICONS[key].uri && MODEL_ICONS[key].darkUri && MODEL_ICONS[key].uri !== MODEL_ICONS[key].darkUri,
      `${key} must provide distinct light and dark URIs`);
  }
  const sub = {id: '11111111-1111-1111-1111-111111111111', model: 'gpt-6.2-sol', authType: 'siwc', reasoningEfforts: ['low', 'high']};
  const customDeepSeek = {id: '22222222-2222-2222-2222-222222222222', model: 'deepseek/deepseek-r1', serviceName: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', authType: 'custom', reasoningEfforts: []};
  const customQwen = {id: '33333333-3333-3333-3333-333333333333', model: 'qwen3-coder-plus', authType: 'custom', reasoningEfforts: []};
  const customArkEndpoint = {id: '44444444-4444-4444-4444-444444444444', model: 'ep-20260101-abc123', baseUrl: 'https://ark.cn-beijing.volces.com/api/v3', authType: 'custom', reasoningEfforts: []};
  const customNamedKimi = {id: '55555555-5555-5555-5555-555555555555', model: 'prod-deployment', serviceName: '月之暗面代理', baseUrl: 'https://proxy.example.com/v1', authType: 'custom', reasoningEfforts: []};
  const customHunyuanHy4 = {id: '77777777-7777-7777-7777-777777777777', model: 'hy-4-flash', displayName: 'Hy4 Flash (High)', serviceName: 'TokenRhythm', authType: 'custom', reasoningEfforts: []};
  const customHunyuanName = {id: '88888888-8888-8888-8888-888888888888', model: 'custom-slot-1', displayName: 'Hy4 Flash (High)', authType: 'custom', reasoningEfforts: []};
  const customHydrogen = {id: '99999999-9999-9999-9999-999999999999', model: 'hydrogen-internal', authType: 'custom', reasoningEfforts: []};
  const customUnknown = {id: '66666666-6666-6666-6666-666666666666', model: 'my-internal-model', serviceName: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', authType: 'custom', reasoningEfforts: []};
  const merged = injectCatalogue(
    {models: {}, agentModelSorts: [{groups: [{modelIds: []}]}]},
    [sub, customDeepSeek, customQwen, customArkEndpoint, customNamedKimi, customHunyuanHy4, customHunyuanName, customHydrogen, customUnknown],
    new SlotTable(),
  );
  assert.deepEqual(merged.catalogue.models['regravity-chatgpt-111111111111-high'].iconDetails, MODEL_ICONS.openai);
  assert.deepEqual(merged.catalogue.models['regravity-custom-222222222222'].iconDetails, MODEL_ICONS.deepseek);
  assert.deepEqual(merged.catalogue.models['regravity-custom-333333333333'].iconDetails, MODEL_ICONS.qwen);
  assert.deepEqual(merged.catalogue.models['regravity-custom-444444444444'].iconDetails, MODEL_ICONS.doubao);
  assert.deepEqual(merged.catalogue.models['regravity-custom-555555555555'].iconDetails, MODEL_ICONS.kimi);
  assert.deepEqual(merged.catalogue.models['regravity-custom-777777777777'].iconDetails, MODEL_ICONS.hunyuan);
  assert.deepEqual(merged.catalogue.models['regravity-custom-888888888888'].iconDetails, MODEL_ICONS.hunyuan);
  assert.equal(Object.hasOwn(merged.catalogue.models['regravity-custom-999999999999'], 'iconDetails'), false);
  assert.equal(Object.hasOwn(merged.catalogue.models['regravity-custom-666666666666'], 'iconDetails'), false);
});

test('external catalogue entries avoid the host 256K checkpoint cap and keep missing subscription windows conservative', () => {
  const custom1M = {id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', model: 'deepseek-v4.1-flash', authType: 'custom', contextTokens: 1000000, reasoningEfforts: []};
  const subKnown = {id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', model: 'gpt-6.2-sol', authType: 'siwc', contextTokens: 400000, reasoningEfforts: []};
  const subUnknown = {id: 'cccccccc-cccc-cccc-cccc-cccccccccccc', model: 'gpt-6.2-astra', authType: 'siwc', reasoningEfforts: []};
  const {catalogue} = injectCatalogue(
    {models: {}, agentModelSorts: [{groups: [{modelIds: []}]}]},
    [custom1M, subKnown, subUnknown],
    new SlotTable(),
  );
  const customEntry = catalogue.models['regravity-custom-aaaaaaaaaaaa'];
  const subKnownEntry = catalogue.models['regravity-chatgpt-bbbbbbbbbbbb'];
  const subUnknownEntry = catalogue.models['regravity-chatgpt-cccccccccccc'];
  for (const entry of [customEntry, subKnownEntry, subUnknownEntry]) {
    assert.equal(entry.apiProvider, 'API_PROVIDER_INTERNAL');
    assert.equal(entry.modelProvider, 'MODEL_PROVIDER_GOOGLE');
  }
  // Host compacts at maxTokens - max(maxOutputTokens, 40000).
  assert.equal(customEntry.maxOutputTokens, 32768);
  assert.equal(customEntry.maxTokens - Math.max(customEntry.maxOutputTokens, 40000), 1000000 - 32768);
  assert.equal(subKnownEntry.maxOutputTokens, 128000);
  assert.equal(subKnownEntry.maxTokens - Math.max(subKnownEntry.maxOutputTokens, 40000), 400000);
  assert.equal(subUnknownEntry.maxOutputTokens, 128000);
  assert.equal(subUnknownEntry.maxTokens - Math.max(subUnknownEntry.maxOutputTokens, 40000), 256000);
});
