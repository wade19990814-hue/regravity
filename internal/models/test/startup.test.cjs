'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {createRequire} = require('node:module');
const official = 'https://daily-cloudcode-pa.googleapis.com';

// Load the shipped entry point with isolated files and the host's startup APIs.
function setup(t, {primary = true, controlError = false, consent = false, startBridge, fetch, prepareServer, languageServer, quit = () => {}} = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rg-startup-'));
  t.after(() => fs.rmSync(root, {recursive:true, force:true}));
  const resourcesPath = path.join(root,'resources');
  fs.mkdirSync(resourcesPath);
  const key = createHash('sha256').update(fs.realpathSync.native(root).toLowerCase()).digest('hex').slice(0,24);
  const directory = path.join(root,'Regravity','models',key);
  fs.mkdirSync(directory,{recursive:true});
  const copied = [], opened = [], prompts = [];
  const ready = Promise.withResolvers();
  const electron = {
    net:{fetch},
    safeStorage:{isEncryptionAvailable:() => true,encryptString:s => Buffer.from(s),decryptString:bytes => bytes.toString()},
    app:{whenReady:() => ready.promise, hasSingleInstanceLock:() => primary, on() {}, relaunch() {}, quit},
    ipcMain:{handle() {}}, BrowserWindow:{getAllWindows:() => []},
    clipboard:{writeText:url => copied.push(url)}, shell:{openExternal:async url => opened.push(url)},
    dialog:{showMessageBoxSync:options => { prompts.push(options); return consent ? 1 : 0; }}
  };
  let manage;
  const entry = require.resolve('../runtime/desktop.cjs');
  const fromEntry = createRequire(entry);
  const deps = id => {
    if (id === 'electron') return electron;
    if (id === './bridge.cjs' && startBridge) return {startBridge};
    if (id === './server.cjs' && prepareServer) return {prepareServer};
    if (id === './languageServer') return languageServer || {getLsPort:() => 0};
    if (id === './control.cjs') return {startControl:async (_, cb) => {
      if (controlError) throw Error('fixture');
      manage = cb;
    }};
    return fromEntry(id);
  };
  const mod = {exports:{}};
  new Function('module','require','process',fs.readFileSync(entry,'utf8'))(mod, deps,
    {env:{LOCALAPPDATA:root}, resourcesPath});
  return {directory, copied, opened, prompts, host:mod.exports, start:ready.resolve, action:(...args) => manage(...args)};
}
test('malformed model selection and an unavailable controller leave native startup usable', async t => {
  const env = setup(t,{controlError:true}), file = path.join(env.directory,'model.json');
  fs.writeFileSync(file,'unfinished');
  env.start();
  assert.equal(await env.host.endpoint(official,false), official);
  assert.equal(env.host.launch('original.exe',false), 'original.exe');
  assert.equal(fs.readFileSync(file,'utf8'),'unfinished');
});
test('damaged service configuration leaves the account panel and stored selection available', async t => {
  const env = setup(t), file = path.join(env.directory,'custom-services.json');
  fs.writeFileSync(file,'unfinished');
  fs.writeFileSync(path.join(env.directory,'model.json'),JSON.stringify({models:[],custom:['saved']}));
  env.start();
  assert.equal(await env.host.endpoint(official,false),official);
  const status = await env.action('status','delivery');
  assert.match(status.customError,/自定义服务/);
  assert.deepEqual(status.selectedCustom,['saved']);
  assert.equal(status.google[0].id,'desktop');
  assert.deepEqual(status.accounts,[]);
  await assert.rejects(env.action('service-save',JSON.stringify({name:'New',baseUrl:'https://example.test'})));
  assert.equal(fs.readFileSync(file,'utf8'),'unfinished');
});
test('canceling a batch test aborts the matching active model request', async t => {
  const started = Promise.withResolvers();
  const env = setup(t,{fetch: async (url, {signal}) => {
    const request = Promise.withResolvers();
    signal.addEventListener('abort', () => request.reject(signal.reason), {once:true});
    started.resolve(signal);
    return request.promise;
  }});
  const services = require('../runtime/custom-services.cjs').customServices(env.directory);
  services.configure({name:'Local',baseUrl:'http://localhost/v1'});
  services.addModel(services.list()[0].id,'working');
  const id = services.list()[0].models[0].id;
  env.start();
  await env.host.endpoint(official,false);
  const running = env.action('service-test',JSON.stringify({id,requestId:'batch'}));
  const signal = await started.promise;
  await env.action('service-cancel-test','another-batch');
  assert.equal(signal.aborted,false);
  await env.action('service-cancel-test','batch');
  assert.equal(signal.aborted,true);
  await assert.rejects(running, {name:'AbortError'});
  assert.equal((await env.action('status','delivery')).canCancelServiceTest,true);
});
test('a damaged ChatGPT model selection does not disable valid custom models', async t => {
  const env = setup(t,{startBridge:async ({connections,onCatalogue}) => {
    onCatalogue(connections(),'');
    return {endpoint:'http://fixture.test'};
  }});
  const services = require('../runtime/custom-services.cjs').customServices(env.directory);
  services.configure({name:'Local',baseUrl:'http://localhost/v1'});
  services.addModel(services.list()[0].id,'working');
  const working = services.list()[0].models[0].id;
  const file = path.join(env.directory,'model.json');
  const selection = JSON.stringify({models:[{model:'broken'}],custom:[working]});
  fs.writeFileSync(file,selection);
  env.start();
  assert.equal(await env.host.endpoint(official,false),'http://fixture.test');
  const status = await env.action('status','delivery');
  assert.deepEqual(status.runningModels,['custom:' + working]);
  assert.deepEqual(status.selectedModels,[]);
  assert.equal(fs.readFileSync(file,'utf8'),selection);
});
test('unreadable Fast preferences and partial model metadata leave subscription discovery available', async t => {
  const env = setup(t,{fetch:async url => {
    assert.equal(url,'https://api.openai.com/v1/models');
    return Response.json({models:[
      {visibility:'list',slug:'partial',display_name:2,supported_reasoning_levels:[null,{effort:'high'}],
        default_reasoning_level:{},context_window:-5,service_tiers:[{id:'priority',description:2}]},
      {visibility:'list',slug:'working'}
    ]});
  }});
  const subject = 'fixture', owner = createHash('sha256').update(subject).digest('hex');
  const login = {status:'connected',subject,scopes:['chatgpt.tokens.use.direct'],
    credentials:{accessToken:'fixture',expiresAt:Date.now() + 3600000}};
  fs.writeFileSync(path.join(env.directory,'chatgpt-account.json'),JSON.stringify({version:1,
    encrypted:Buffer.from(JSON.stringify(login)).toString('base64')}));
  const speed = path.join(env.directory,`speed-${owner}.json`);
  fs.writeFileSync(speed,'broken');
  env.start(); await env.host.endpoint(official,false);
  const state = await env.action('list');
  assert.deepEqual(state.available,['partial','working']);
  assert.equal(state.modelNames.partial,'partial');
  await env.action('select','partial');
  const {models} = JSON.parse(fs.readFileSync(path.join(env.directory,'model.json')));
  assert.deepEqual(models[0].reasoningEfforts,['high']);
  assert.equal(models[0].supportsFast,true);
  assert.equal(models[0].contextTokens,undefined);
  assert.equal(fs.readFileSync(speed,'utf8'),'broken');
});
test('refreshing a selected model only replaces saved reasoning levels with a complete list', async t => {
  const entry = {visibility:'list',slug:'gpt-6.2-sol',default_reasoning_level:'high',
    supported_reasoning_levels:[{effort:'low'},{effort:'high'},{effort:'max'}]};
  const env = setup(t,{fetch:async () => Response.json({models:[entry]})});
  const login = {status:'connected',subject:'fixture',scopes:['chatgpt.tokens.use.direct'],
    credentials:{accessToken:'fixture',expiresAt:Date.now() + 3600000}};
  fs.writeFileSync(path.join(env.directory,'chatgpt-account.json'),JSON.stringify({version:1,
    encrypted:Buffer.from(JSON.stringify(login)).toString('base64')}));
  const saved = () => JSON.parse(fs.readFileSync(path.join(env.directory,'model.json'))).models[0];
  env.start(); await env.host.endpoint(official,false);
  await env.action('list');
  await env.action('select',entry.slug);
  delete entry.default_reasoning_level;
  entry.display_name = 'Updated';
  for (const incomplete of [undefined, 'invalid', [null], [{effort:'low'},null]]) {
    entry.supported_reasoning_levels = incomplete;
    await env.action('list');
    assert.deepEqual(saved().reasoningEfforts,['low','high','max']);
    await env.action('select',entry.slug);
    assert.deepEqual(saved().reasoningEfforts,['low','high','max']);
    assert.equal(saved().defaultEffort,'high');
    assert.equal(saved().displayName,'Updated');
  }
  for (const levels of [['low'], []]) {
    entry.supported_reasoning_levels = levels.map(effort => ({effort}));
    await env.action('list');
    assert.deepEqual(saved().reasoningEfforts, levels);
    assert.equal(saved().defaultEffort, undefined);
  }
});
test('a damaged ChatGPT login can be removed while custom services and Google remain available', async t => {
  const env = setup(t);
  const credentials = path.join(env.directory,'chatgpt-account.json');
  fs.writeFileSync(credentials,'unreadable');
  env.start(); await env.host.endpoint(official,false);
  const state = await env.action('service-save',JSON.stringify({name:'Local',baseUrl:'http://localhost/v1'}));
  assert.equal(state.google[0].id,'desktop');
  assert.equal(state.customServices[0].name,'Local');
  assert.deepEqual(state.accounts,[{id:'default',active:true,sharing:false,status:'unreadable'}]);
  assert.equal(fs.readFileSync(credentials,'utf8'),'unreadable');
  const after = await env.action('logout','default');
  assert.deepEqual(after.accounts,[]);
  assert.equal(fs.existsSync(credentials),false);
  fs.writeFileSync(path.join(env.directory,'chatgpt-accounts.json'),'broken index');
  const updated = await env.action('service-model',JSON.stringify({id:state.customServices[0].id,model:'example'}));
  assert.equal(updated.chatAccountsUnavailable,true);
  assert.equal(updated.customServices[0].models[0].model,'example');
});
test('an unavailable saved custom model does not displace working models or prevent cleanup', async t => {
  const env = setup(t, {startBridge:async ({connections,onCatalogue}) => {
    onCatalogue(connections(),'');
    return {endpoint:'http://fixture.test'};
  }});
  const services = require('../runtime/custom-services.cjs').customServices(env.directory);
  services.configure({name:'Fixture',baseUrl:'http://localhost:3425/v1'});
  services.addModel(services.list()[0].id,'working');
  const working = services.list()[0].models[0].id;
  const file = path.join(env.directory,'model.json');
  fs.writeFileSync(file, JSON.stringify({models:[],custom:['gone',working]}));
  env.start();
  assert.equal(await env.host.endpoint(official,false),'http://fixture.test');
  const status = await env.action('status','delivery');
  assert.deepEqual(status.runningModels,['custom:' + working]);
  assert.deepEqual(status.selectedCustom,['gone',working]);
  const apply = custom => env.action('select-models',JSON.stringify({models:[],custom}));
  await assert.rejects(apply(['unknown',working]),{code:"model_selection"});
  assert.deepEqual((await apply(['gone',working])).target.models,['custom:' + working]);
  assert.deepEqual(JSON.parse(fs.readFileSync(file)).custom,['gone',working]);
  await apply([working]);
  assert.deepEqual(JSON.parse(fs.readFileSync(file)).custom,[working]);
  fs.unlinkSync(path.join(env.directory,'custom-services.json'));
  await apply([]);
  assert.deepEqual(JSON.parse(fs.readFileSync(file)).custom,[]);
});
test('subscription and custom provider toggles survive restart and retain selected models', async t => {
  const startBridge = async ({connections,onCatalogue}) => {
    onCatalogue(connections(),'');
    return {endpoint:'http://fixture.test'};
  };
  const env = setup(t,{startBridge});
  const services = require('../runtime/custom-services.cjs').customServices(env.directory);
  for (const name of ['First','Second']) {
    services.configure({name,baseUrl:'http://localhost/v1'});
    services.addModel(services.list().find(service => service.name === name).id,'local');
  }
  const [first,second] = services.list();
  const custom = [first,second].map(service => service.models[0].id);
  const localKeys = custom.map(id => 'custom:' + id);
  const model = require('../runtime/model-selection.cjs').subscriptionModel({slug:'subscription'});
  const selection = {models:[model.model],custom,executor:true};
  fs.writeFileSync(path.join(env.directory,'model.json'),JSON.stringify({...selection,models:[model]}));
  env.start();
  await env.host.endpoint(official,false);
  const apply = (instance,providerChanges) => instance.action('select-models',JSON.stringify({...selection,providerChanges}));
  const before = await env.action('status','delivery');
  assert.deepEqual(before.disabledProviders,[]);
  assert.deepEqual(before.runningModels,[model.model,...localKeys]);
  const paused = await apply(env,{chatgpt:false,[first.id]:false});
  assert.deepEqual(paused.target.models,[localKeys[1]]);
  assert.equal(paused.target.executor,false);
  const next = setup(t,{startBridge});
  for (const file of ['model.json','custom-services.json']) fs.copyFileSync(path.join(env.directory,file),path.join(next.directory,file));
  next.start();
  await next.host.endpoint(official,false);
  const after = await next.action('status','delivery');
  assert.deepEqual(after.runningModels,[localKeys[1]]);
  assert.deepEqual(after.selectedCustom,custom);
  assert.deepEqual(after.selectedModels,[model.model]);
  assert.equal(after.executor,true);
  assert.deepEqual((await apply(next,{[second.id]:false})).target.models,[]);
  assert.equal(await next.host.endpoint(official,false),official);
  const resumed = await apply(next,{chatgpt:true,[first.id]:true});
  assert.deepEqual(resumed.target.models,[model.model,localKeys[0]]);
  assert.equal(resumed.target.executor,true);
});

test('custom model names are saved in one batch and applied without changing model identities', async t => {
  const {customServices} = require('../runtime/custom-services.cjs');
  const {injectCatalogue, SlotTable, groupId, resolveVariant} = require('../runtime/vendor/native-models.cjs');
  const catalogues = [], requests = [];
  let sendFromPicker;
  const startBridge = async ({connections,onCatalogue,generate}) => {
    const rows = connections();
    const {catalogue} = injectCatalogue({models:{}},rows,new SlotTable());
    catalogues.push(Object.fromEntries(rows.map(row => [row.model,catalogue.groupedModels[groupId(row)].displayName])));
    sendFromPicker = (row, effort) => {
      const variant = resolveVariant(groupId(row) + '-' + effort, rows);
      return generate(row,{contents:[{role:'user',parts:[{text:'hello'}]}]},variant.effort,undefined,() => {});
    };
    onCatalogue(rows,'',catalogue);
    return {endpoint:'http://fixture.test'};
  };
  const env = setup(t,{startBridge,fetch:async (url,options) => {
    if (url.endsWith('/models')) return Response.json({data:[{id:'openai/gpt-6.2-sol',supported_reasoning_levels:[{effort:'high'}]}]});
    requests.push(JSON.parse(options.body));
    return new Response('data: '+JSON.stringify({choices:[{index:0,delta:{content:'OK'},finish_reason:'stop'}]})+'\n\n');
  }});
  const store = customServices(env.directory);
  store.configure({name:'Gateway',baseUrl:'http://localhost/v1'});
  const [{id}] = store.list();
  for (const model of ['openai/gpt-6.2-sol','codex/sol','local']) store.addModel(id,model);
  const ids = store.list()[0].models.map(row => row.id);
  fs.writeFileSync(path.join(env.directory,'model.json'),JSON.stringify({models:[],custom:ids}));
  env.start();
  await env.host.endpoint(official,false);
  assert.deepEqual(catalogues[0],{'openai/gpt-6.2-sol':'openai/gpt-6.2-sol','codex/sol':'codex/sol',local:'local'});
  const [openai] = store.resolve(ids);
  await sendFromPicker(openai,'xhigh');
  assert.equal(requests[0].model,'openai/gpt-6.2-sol');
  assert.equal(requests[0].reasoning_effort,'xhigh');
  assert.equal((await env.action('service-list',JSON.stringify({id}))).reasoningChanged,true);

  const configure = changes => env.action('service-model-settings',JSON.stringify({id,changes}));
  await assert.rejects(configure([{model:'openai/gpt-6.2-sol',alias:'Discarded'},{model:'missing',alias:'Invalid'}]),{code:'model_selection'});
  assert.equal(store.list()[0].models[0].alias,'');
  const pending = await configure([
    {model:'openai/gpt-6.2-sol',alias:'Sol',showProvider:false},
    {model:'codex/sol',alias:'Sol',showProvider:false},
    {model:'local',alias:'Local model',showProvider:true}
  ]);
  assert.equal(pending.canEditModelSettingsInBulk,true);
  assert.equal(pending.modelNamesChanged,true);
  assert.equal(pending.customServices[0].models.find(row => row.model === 'openai/gpt-6.2-sol').displayName,'Sol');
  assert.deepEqual((await env.action('select-models',JSON.stringify({models:[],custom:ids}))).target.models,ids.map(id => 'custom:' + id));

  const next = setup(t,{startBridge});
  for (const file of ['model.json','custom-services.json']) fs.copyFileSync(path.join(env.directory,file),path.join(next.directory,file));
  next.start();
  await next.host.endpoint(official,false);
  assert.deepEqual(catalogues[1],{'openai/gpt-6.2-sol':'Sol','codex/sol':'Sol · 2',local:'Local model · Gateway'});
  assert.equal((await next.action('status','delivery')).modelNamesChanged,false);
  const reset = await next.action('service-model',JSON.stringify({id,model:'openai/gpt-6.2-sol',alias:'',showProvider:null}));
  assert.equal(reset.customServices[0].models.find(row => row.model === 'openai/gpt-6.2-sol').displayName,'openai/gpt-6.2-sol');
});

test('removing a selected service clears only its references and can be retried after a write failure', async t => {
  let connections;
  const env = setup(t,{startBridge:async bridge => {
    connections = bridge.connections;
    return {endpoint:'http://fixture.test'};
  }});
  const services = require('../runtime/custom-services.cjs').customServices(env.directory,{encryptString:s => Buffer.from(s)});
  for (const name of ['First','Second']) {
    services.configure({name,baseUrl:'http://localhost/v1',key:name});
    services.addModel(services.list().find(row => row.name === name).id,'same-model');
  }
  const [first,second] = services.list();
  const ids = [first,second].map(row => row.models[0].id);
  const model = require('../runtime/model-selection.cjs').subscriptionModel({slug:'subscription'});
  const config = {models:[model],executor:true,customExecutor:true,custom:ids,disabledProviders:[first.id]};
  const file = path.join(env.directory,'model.json'), registry = path.join(env.directory,'custom-services.json');
  fs.writeFileSync(file,JSON.stringify(config));
  const saved = JSON.parse(fs.readFileSync(file));
  env.start(); await env.host.endpoint(official,false);
  const remove = id => env.action('service-remove',JSON.stringify({id}));
  const rename = fs.renameSync;
  const failure = t.mock.method(fs,'renameSync',(from,to) => {
    if (to === registry) throw Error('registry locked');
    return rename(from,to);
  });
  await assert.rejects(remove(first.id),/registry locked/);
  assert.deepEqual(JSON.parse(fs.readFileSync(file)),saved);
  assert.deepEqual(services.list(),[first,second]);
  failure.mock.restore();
  const removed = await remove(first.id);
  assert.deepEqual(removed.customServices,[second]);
  assert.deepEqual(JSON.parse(fs.readFileSync(file)),{...saved,custom:[ids[1]],disabledProviders:[]});
  assert.deepEqual(connections().map(row => row.id),[model.id,ids[1]]);
  await remove(first.id);
  const lastRemoved = await remove(second.id);
  assert.equal(lastRemoved.customExecutor,false);
  assert.equal(JSON.parse(fs.readFileSync(file)).customExecutor,false);
  assert.deepEqual(connections().map(row => row.id),[model.id]);
  assert.deepEqual(JSON.parse(fs.readFileSync(registry)),[]);
});

test('subscription and custom Orchestrator executor switches operate independently', async t => {
  const startBridge = async ({connections,onCatalogue}) => {
    onCatalogue(connections(),'');
    return {endpoint:'http://fixture.test'};
  };
  const modes = [];
  const prepareServer = (original, _root, profile, mode) => {
    modes.push({profile, mode});
    return original + '#' + mode;
  };
  const launchWith = async (files) => {
    const env = setup(t,{startBridge, prepareServer});
    for (const [name, content] of Object.entries(files)) fs.writeFileSync(path.join(env.directory,name),content);
    env.start();
    await env.host.endpoint(official,false);
    env.host.launch('original.exe',false);
    return {env, status:await env.action('status','delivery')};
  };
  const seed = setup(t);
  const services = require('../runtime/custom-services.cjs').customServices(seed.directory);
  services.configure({name:'Gateway',baseUrl:'http://localhost/v1'});
  const [{id:serviceId}] = services.list();
  services.addModel(serviceId,'exec-model');
  const customId = services.list()[0].models[0].id;
  const subModel = require('../runtime/model-selection.cjs').subscriptionModel({slug:'sub-model'});
  const registry = fs.readFileSync(path.join(seed.directory,'custom-services.json'),'utf8');

  // Custom executor only (no ChatGPT subscription models).
  const customOnly = await launchWith({
    'custom-services.json': registry,
    'model.json': JSON.stringify({models:[], executor:false, customExecutor:true, custom:[customId], disabledProviders:[]}),
  });
  assert.equal(customOnly.status.runningExecutor,false);
  assert.equal(customOnly.status.runningCustomExecutor,true);
  assert.equal(customOnly.status.customExecutor,true);
  assert.deepEqual(modes.at(-1),{profile:'desktop',mode:'custom'});

  // Disabling the custom service keeps the preference while turning off runningCustomExecutor.
  const pausedCustom = await customOnly.env.action('select-models',JSON.stringify({
    models:[], custom:[customId], executor:false, customExecutor:true, providerChanges:{[serviceId]:false}
  }));
  assert.equal(pausedCustom.customExecutor,true);
  assert.equal(pausedCustom.target.customExecutor,false);

  // Both ChatGPT and custom executors active -> mode 'all'.
  const both = await launchWith({
    'custom-services.json': registry,
    'model.json': JSON.stringify({models:[subModel], executor:true, customExecutor:true, custom:[customId], disabledProviders:[]}),
  });
  assert.equal(both.status.runningExecutor,true);
  assert.equal(both.status.runningCustomExecutor,true);
  assert.deepEqual(modes.at(-1),{profile:'desktop',mode:'all'});

  // Turning off only ChatGPT leaves custom executor active ('custom').
  const customWhileSubOff = await launchWith({
    'custom-services.json': registry,
    'model.json': JSON.stringify({models:[subModel], executor:true, customExecutor:true, custom:[customId], disabledProviders:['chatgpt']}),
  });
  assert.equal(customWhileSubOff.status.runningExecutor,false);
  assert.equal(customWhileSubOff.status.runningCustomExecutor,true);
  assert.deepEqual(modes.at(-1),{profile:'desktop',mode:'custom'});

  // Turning off only the custom service leaves ChatGPT executor active ('chatgpt').
  const subWhileCustomOff = await launchWith({
    'custom-services.json': registry,
    'model.json': JSON.stringify({models:[subModel], executor:true, customExecutor:true, custom:[customId], disabledProviders:[serviceId]}),
  });
  assert.equal(subWhileCustomOff.status.runningExecutor,true);
  assert.equal(subWhileCustomOff.status.runningCustomExecutor,false);
  assert.deepEqual(modes.at(-1),{profile:'desktop',mode:'chatgpt'});

  // Unchecking all custom models clears customExecutor.
  const cleared = await both.env.action('select-models',JSON.stringify({
    models:[subModel.model], custom:[], executor:true, customExecutor:true
  }));
  assert.equal(cleared.customExecutor,false);
  assert.equal(cleared.target.customExecutor,false);
  assert.equal(cleared.target.executor,true);

  // Neither executor enabled -> mode ''.
  const neither = await launchWith({
    'custom-services.json': registry,
    'model.json': JSON.stringify({models:[subModel], executor:false, customExecutor:false, custom:[customId], disabledProviders:[]}),
  });
  assert.equal(neither.status.runningExecutor,false);
  assert.equal(neither.status.runningCustomExecutor,false);
  assert.deepEqual(modes.at(-1),{profile:'desktop',mode:''});
});

test('prepareServer produces verified copies for all executor modes', {skip: !process.env.ANTIGRAVITY_TEST_SERVER}, t => {
  const zlib = require('node:zlib');
  const {prepareServer, findExecutorEntry} = require('../runtime/server.cjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rg-server-'));
  t.after(() => fs.rmSync(root, {recursive:true, force:true}));
  const original = process.env.ANTIGRAVITY_TEST_SERVER;
  const origEntry = findExecutorEntry(fs.readFileSync(original));
  const readFilter = exe => {
    const img = fs.readFileSync(exe);
    const size = img.readUInt32LE(origEntry.local + 18);
    return zlib.inflateRawSync(img.subarray(origEntry.start, origEntry.start + size)).toString();
  };
  assert.equal(prepareServer(original, root, 'desktop', ''), original);
  assert.equal(prepareServer(original, root, 'desktop', false), original);
  assert.throws(() => prepareServer(original, root, 'deadbeef', ''), { code: 'google_unavailable' });
  const cases = [
    ['chatgpt', `${origEntry.item}.modelId.startsWith("regravity-chatgpt-")`],
    ['custom', `${origEntry.item}.modelId.startsWith("regravity-custom-")`],
    ['all', `${origEntry.item}.modelId.startsWith("regravity-")`],
  ];
  let previous = '';
  for (const [mode, expected] of cases) {
    const exe = prepareServer(original, root, 'desktop', mode);
    assert.notEqual(exe, original);
    assert.equal(prepareServer(original, root, 'desktop', mode), exe);
    const src = readFilter(exe);
    assert.equal(src.includes(`${origEntry.role}==="executor"&&` + expected), true);
    if (previous) assert.equal(fs.existsSync(previous), false);
    previous = exe;
  }
  const baseExe = prepareServer(original, root, 'desktop', '');
  assert.equal(fs.existsSync(previous), false);
  assert.equal(baseExe, original);
});
test('Google account switching actions are rejected without modifying stored profiles', async t => {
  const env = setup(t);
  env.start();
  await env.host.endpoint(official,false);
  for (const [action, value] of [['google-add','Work'], ['google-add-copy','Work'], ['google-switch','deadbeef'], ['google-remove','deadbeef']]) {
    await assert.rejects(env.action(action, value), { code: 'google_disabled' });
  }
});

test('local Google identity requires valid native authorization and a current email', async t => {
  let user = {}, auth = {}, requests = [], baseUrl = 'https://127.0.0.1:12345';
  const env = setup(t, {
    languageServer:{getLsPort:() => 12345, getLsBaseUrl:() => baseUrl, getLsCsrfToken:() => 'test'},
    fetch:async url => {
      const method = url.split('/').at(-1);
      requests.push(method);
      return Response.json(method === 'GetAuthStatus' ? auth : user);
    },
  });
  env.start();
  await env.host.endpoint(official, false);
  env.host.launch('original.exe', false);
  assert.equal((await env.action('status', 'delivery')).googleAccountManagement, true);
  assert.deepEqual(requests, []);
  const identity = () => env.action('status', 'google-identity');
  assert.equal((await identity()).googleIdentityState, 'unavailable');
  auth = {authResult:{generalError:{reason:'network unavailable'}}};
  assert.equal((await identity()).googleIdentityState, 'unavailable');
  auth = {authResult:{generalError:{reason:'oauth2: "invalid_grant"'}}};
  assert.equal((await identity()).googleIdentityState, 'authorization-rejected');
  auth = {authResult:{verificationRequired:{}}};
  assert.equal((await identity()).googleIdentityState, 'authorization-rejected');
  auth = {authResult:{}};
  user = {userStatus:{email:'cached@example.test'}};
  assert.equal((await identity()).googleIdentityState, 'signed-out');
  assert.deepEqual(requests, Array(5).fill('GetAuthStatus'));
  auth = {authResult:{hasValidAuth:true}};
  user = {userStatus:{email:'current@example.test', name:'Current'}};
  const actual = await identity();
  assert.equal(actual.googleIdentityState, 'signed-in');
  assert.deepEqual(actual.googleIdentity, user.userStatus);
  assert.deepEqual(requests.slice(-2), ['GetAuthStatus','GetUserStatus']);
  baseUrl = 'http://127.0.0.1:12345';
  const overHttp = await identity();
  assert.equal(overHttp.googleIdentityState, 'signed-in');
  assert.deepEqual(overHttp.googleIdentity, user.userStatus);
});


test('the authorized Google shutdown requests a normal Electron quit', async t => {
  const quit = Promise.withResolvers();
  const env = setup(t, {quit: quit.resolve});
  env.start();
  await env.host.endpoint(official, false);
  assert.equal((await env.action('status', 'delivery')).googleGracefulQuit, true);
  assert.deepEqual(await env.action('google-quit', ''), {accepted:true});
  await quit.promise;
  await env.host.endpoint(official, true);
  assert.equal((await env.action('status', 'delivery')).googleGracefulQuit, false);
  await assert.rejects(env.action('google-quit', ''), {code:'google_unavailable'});
});

test('adding an inactive second ChatGPT account preserves the active account catalogue', async t => {
  const crypto = require('node:crypto');
  const keys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = keys.publicKey.export({ format: 'jwk' });
  const enc = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const issuer = 'https://auth.openai.com';
  let nonce, modelCalls = 0;
  const env = setup(t, {
    fetch: async url => {
      if (url === 'https://api.openai.com/v1/models') {
        modelCalls++;
        return Response.json({ models: [{ visibility: 'list', slug: 'gpt-5.4', display_name: 'GPT-5.4' }] });
      }
      if (url.endsWith('/openid-configuration')) {
        return Response.json({ issuer, authorization_endpoint: issuer + '/authorize', token_endpoint: issuer + '/token', jwks_uri: issuer + '/keys' });
      }
      if (url.endsWith('/keys')) return Response.json({ keys: [jwk] });
      assert.equal(url, issuer + '/token');
      const nowSec = Math.floor(Date.now() / 1000);
      const signed = enc({ alg: 'RS256' }) + '.' + enc({ iss: issuer, aud: 'client-second', sub: 'second-subject', email: 'second@example.test', iat: nowSec, exp: nowSec + 600, nonce });
      const id_token = signed + '.' + crypto.sign('RSA-SHA256', Buffer.from(signed), keys.privateKey).toString('base64url');
      return Response.json({ id_token, scope: 'openid offline_access chatgpt.tokens.use.direct',
        access_token: 'second-access', refresh_token: 'second-refresh', expires_in: 600, token_type: 'Bearer' });
    },
  });
  const first = { status: 'connected', subject: 'first-subject', identity: { email: 'first@example.test' },
    scopes: ['chatgpt.tokens.use.direct'], credentials: { accessToken: 'first-access', expiresAt: Date.now() + 3600000 } };
  fs.writeFileSync(path.join(env.directory, 'chatgpt-account.json'), JSON.stringify({
    version: 1, encrypted: Buffer.from(JSON.stringify(first)).toString('base64'),
  }));
  env.start();
  await env.host.endpoint(official, false);
  const before = await env.action('list');
  assert.deepEqual(before.available, ['gpt-5.4']);
  assert.equal(modelCalls, 1);

  const adding = env.action('add', 'copy');
  const deadline = Date.now() + 5000;
  while (!env.copied.length && Date.now() < deadline) await new Promise(r => setTimeout(r, 10));
  assert.equal(env.copied.length, 1);
  const authUrl = new URL(env.copied[0]);
  nonce = authUrl.searchParams.get('nonce');
  const cb = new URL(authUrl.searchParams.get('redirect_uri'));
  cb.search = new URLSearchParams({ state: authUrl.searchParams.get('state'), client_id: 'client-second', code: 'code-second' });
  await fetch(cb).then(r => r.text());

  const after = await adding;
  assert.equal(after.accounts.length, 2);
  assert.equal(after.accounts.find(a => a.active).id, 'default');
  assert.deepEqual(after.available, ['gpt-5.4']);
  assert.equal(modelCalls, 1);
});
