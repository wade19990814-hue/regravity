'use strict';
const {providerError, atomicWrite} = require('./diagnostics.cjs');

const { app, net, safeStorage, shell, clipboard, ipcMain, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { startControl } = require('./control.cjs');
const { prepareServer } = require('./server.cjs');
const { createHash, randomUUID } = require('node:crypto');
const { createChatGPTAuth, CHATGPT_AUTH_ISSUER, OPENAI_API_BASE_URL, chatGPTRequestError } = require('./vendor/siwc.cjs');
const { createChatGPTAccounts } = require('./vendor/siwc-accounts.cjs');
const { googleProfiles } = require('./google-profiles.cjs');
const { SlotTable, groupId, subscriptionPickerLabels, externalModel } = require('./vendor/native-models.cjs');
const { generateResponses } = require('./vendor/responses.cjs');
const toolState = require('./tool-state.cjs');
const { requestOpenAI } = require('./openai-network.cjs');
const { startBridge } = require('./bridge.cjs');
const {customServices, testModel} = require('./custom-services.cjs');
const { selectModels, subscriptionModel, readSelection } = require('./model-selection.cjs');
const { deliverChatGPT } = require('./login-links.cjs');
const { detectLocalServices } = require('./local-discovery.cjs');
const { normalizeRoutingConfig, isRoutingActive, parseTargetKey, createCooldownTracker } = require('./fallback.cjs');

const installKey = createHash('sha256').update(fs.realpathSync.native(path.dirname(process.resourcesPath)).toLowerCase()).digest('hex').slice(0, 24);
const directory = path.join(process.env.LOCALAPPDATA, 'Regravity', 'models', installKey);
const modelsFile = path.join(directory, 'model.json');
const nativeModelsFile = path.join(directory, 'native-models.json');
const services = customServices(directory, safeStorage, send);
let custom = [];
let savedCustomIds = [];
let disabledProviders = new Set();
let routing = normalizeRoutingConfig();
let hasSavedRouting = false;
let routingBridge = false;
const routingCooldowns = createCooldownTracker();
const MAX_ROUTING_RECENT = 15;
const routingActivity = {
  fallbackCount: 0,
  smartRouteCount: 0,
  cooldownSkipCount: 0,
  recent: [],
};
const ROUTING_MERGE_WINDOW_MS = 2 * 60 * 1000;
function recordRoutingEvent(ev) {
  if (!ev || typeof ev !== 'object') return;
  if (ev.type === 'fallback') routingActivity.fallbackCount++;
  else if (ev.type === 'smart-route') routingActivity.smartRouteCount++;
  else if (ev.type === 'cooldown-skip') routingActivity.cooldownSkipCount++;
  const now = Date.now();
  const next = {
    time: now,
    firstTime: now,
    count: 1,
    type: ev.type,
    subtask: ev.subtask || '',
    fromKey: ev.fromKey || '',
    fromLabel: ev.fromLabel || '',
    toKey: ev.toKey || '',
    toLabel: ev.toLabel || '',
    reason: ev.reason || '',
  };
  const prev = routingActivity.recent[0];
  if (prev &&
      prev.type === next.type &&
      prev.subtask === next.subtask &&
      prev.fromKey === next.fromKey &&
      prev.toKey === next.toKey &&
      prev.reason === next.reason &&
      (now - prev.time) <= ROUTING_MERGE_WINDOW_MS) {
    prev.count = (prev.count || 1) + 1;
    prev.firstTime = prev.firstTime || prev.time;
    prev.time = now;
    return;
  }
  routingActivity.recent.unshift(next);
  if (routingActivity.recent.length > MAX_ROUTING_RECENT) {
    routingActivity.recent.length = MAX_ROUTING_RECENT;
  }
}
const chatAuthInstances = new Map();
const accountFileFor = id => path.join(directory, id === 'default' ? 'chatgpt-account.json' : `chatgpt-siwc-${id}.json`);
const subscriptionEnabled = () => !disabledProviders.has('chatgpt');
const activeCustom = () => custom.filter(row => !disabledProviders.has(row.serviceId));
const selectionKey = row => row.authType === 'custom' ? 'custom:' + row.id : row.model;
const selectionKeys = () => connections().map(selectionKey);
function connections() {
  const rows = [...(subscriptionEnabled() ? active : []), ...activeCustom()];
  const used = new Set(rows.filter(row => row.authType !== 'custom').map(row => row.displayName || row.model));
  return rows.map(row => {
    if (row.authType !== 'custom') return row;
    const duplicate = rows.some(other => other !== row && (other.displayName || other.model) === row.displayName);
    const base = duplicate && row.showProvider === null && !row.alias ? row.displayName + ' · ' + row.serviceName : row.displayName;
    let displayName = base;
    for (let number = 2; used.has(displayName); number++) displayName = base + ' · ' + number;
    used.add(displayName);
    return {...row, displayName};
  });
}
const instanceId = randomUUID();
let google;
let executor = false, runningExecutor = false, customExecutor = false, runningCustomExecutor = false;
let runningModels = [], runningGoogle, isWsl, warning = '';
const subscriptionExecutorActive = () => executor && subscriptionEnabled() && active.length > 0;
const customExecutorActive = () => customExecutor && activeCustom().length > 0;
const executorMode = (sub, cust) => sub && cust ? 'all' : sub ? 'chatgpt' : cust ? 'custom' : '';
let catalogueError = '', catalogueDiagnostic, bridgeReady = false;
let warningDiagnostic;
function warn(error) {
  warning = error.message || error;
  warningDiagnostic = error.diagnostic;
  console.warn('Regravity:', warning);
}
let chatLogin, chatDelivery = '';
let serviceTest;
let accounts, bridge, available = [], active = [], busy = false;
let speedAccount, speedFile, fastModels = new Set();
let pickerLabels = new Map();
let nativeModels = [];

function sanitizeNativeModels(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  const seen = new Set();
  for (const item of list) {
    const id = typeof item?.id === 'string' ? item.id.trim() : '';
    const label = typeof item?.label === 'string' ? item.label.trim() : '';
    if (!id || !label || seen.has(id) || externalModel(id) || !/^[a-zA-Z0-9._-]{1,120}$/.test(id)) continue;
    seen.add(id);
    out.push({ id, label });
  }
  return out;
}

function extractNativeModels(catalogue) {
  const models = catalogue?.models;
  if (!models || typeof models !== 'object') return [];
  const orderedIds = [];
  const seen = new Set();
  for (const sort of catalogue.agentModelSorts || []) {
    for (const group of sort?.groups || []) {
      for (const id of group?.modelIds || []) {
        if (typeof id === 'string' && !seen.has(id)) {
          seen.add(id);
          orderedIds.push(id);
        }
      }
    }
  }
  for (const id of Object.keys(models)) {
    if (!seen.has(id)) {
      seen.add(id);
      orderedIds.push(id);
    }
  }
  const out = [];
  for (const id of orderedIds) {
    if (externalModel(id)) continue;
    const entry = models[id];
    const label = typeof entry?.displayName === 'string' ? entry.displayName.trim() : '';
    if (!label) continue;
    out.push({ id, label });
  }
  return out;
}

function chatFrame(frame) {
  if (!frame || frame.parent || !/^https?:\/\/127\.0\.0\.1:\d+\//.test(frame.url)) return false;
  const base = require('./languageServer').getLsBaseUrl();
  return !!base && new URL(frame.url).origin === new URL(base).origin;
}
function speedOptions() {
  if (!subscriptionEnabled()) return {};
  const selected = new Set(active.map(r => r.id));
  return Object.fromEntries(available.filter(r => r.supportsFast && selected.has(r.id)).map(r =>
    [groupId(r), {enabled: fastModels.has(r.model), multiplier: r.speedMultiplier, labels:pickerLabels.get(groupId(r)) || []}]));
}
function notifySpeed() {
  for (const win of BrowserWindow.getAllWindows()) {
    if (chatFrame(win.webContents.mainFrame)) win.webContents.send('regravity:speed-changed');
  }
}
function clearCatalogue() {
  speedAccount = undefined;
  available = [];
  fastModels = new Set();
  notifySpeed();
}
ipcMain.handle('regravity:speed', (event, group, enabled) => {
  if (!chatFrame(event.senderFrame)) throw Error('Unavailable outside local chat');
  const options = speedOptions();
  if (group === undefined) return options;
  if (!Object.hasOwn(options, group) || typeof enabled !== 'boolean' || accounts.current() !== speedAccount)
    throw Error('Fast mode unavailable');
  const model = active.find(r => groupId(r) === group).model;
  const next = new Set(fastModels);
  if (enabled) next.add(model); else next.delete(model);
  atomicWrite(speedFile, JSON.stringify([...next]));
  fastModels = next;
  notifySpeed();
  return speedOptions();
});
function record(event, count, model, extra) {
  try {
    const log = path.join(directory, 'events.jsonl');
    if (fs.existsSync(log) && fs.statSync(log).size > 128 * 1024) fs.renameSync(log, log + '.1');
    const entry = { time: new Date().toISOString(), event, count, model };
    if (extra && typeof extra === 'object') {
      for (const [k, v] of Object.entries(extra)) {
        if (v !== undefined && v !== '') entry[k] = v;
      }
    }
    fs.appendFileSync(log, JSON.stringify(entry) + '\n');
  } catch { /* Diagnostics must not interrupt chat or sign-in. */ }
}
function send(url, options) {
  return net.fetch(url, { ...options, credentials: 'omit' });
}
const ready = app.whenReady().then(async () => {
  if (!app.hasSingleInstanceLock()) return;
  try {
    google = googleProfiles(directory);
  } catch { warn(providerError('google_config', {params:{path:directory}})); }
  accounts = createChatGPTAccounts({ directory,
    encryption: { isAvailable: () => safeStorage.isEncryptionAvailable(),
      encrypt: s => safeStorage.encryptString(s), decrypt: b => safeStorage.decryptString(b) },
    createAuth: options => {
      const instance = createChatGPTAuth({ ...options,
      fetch: (url, options) => {
        const stage = new URL(url).pathname === '/.well-known/openid-configuration' ? 'openid-configuration'
          : options.method === 'POST' ? 'OAuth' : 'JWKS';
        return requestOpenAI(send, url, options, stage, record);
      } });
      chatAuthInstances.set(options.storageFile, instance);
      return instance;
    } });
  try {
    if (fs.existsSync(modelsFile)) {
      const config = JSON.parse(fs.readFileSync(modelsFile, 'utf8'));
      disabledProviders = new Set(config.disabledProviders ?? []);
      if (Array.isArray(config.custom) && config.custom.every(id => typeof id === 'string') && config.custom.length) {
        savedCustomIds = config.custom;
        try { custom = services.resolve(savedCustomIds, savedCustomIds); }
        catch { record('custom-selection-unavailable'); }
      }
      if (!Array.isArray(config) && config && typeof config === 'object' && Object.hasOwn(config, 'routing')) {
          routing = normalizeRoutingConfig(config.routing);
          hasSavedRouting = true;
        }
        routingBridge = !Array.isArray(config) && config?.routingBridge === true;
        active = readSelection(Array.isArray(config) ? config : config.models);
        executor = config.executor === true;
        customExecutor = config.customExecutor === true;
      }
    } catch { active = []; warn(providerError('selection_config')); }
    try {
      if (fs.existsSync(nativeModelsFile)) {
        nativeModels = sanitizeNativeModels(JSON.parse(fs.readFileSync(nativeModelsFile, 'utf8')));
      }
    } catch { /* Cached native model labels refresh automatically on next catalogue fetch. */ }
  if (subscriptionEnabled() && active.length) {
    try { if (accounts.current().getStatus().sharing) void refreshCatalogue(); }
    catch { /* The account panel reports unavailable logins independently. */ }
  }
  try {
    fs.mkdirSync(directory, {recursive:true});
    await startControl(directory, manage);
  } catch { warn(providerError('control_permissions', {params:{path:directory}})); }
});
ready.catch(error => console.error('Regravity account management:', error.message));
app.on('will-quit', () => bridge?.then(b => b.close()).catch(() => {}));
async function manage(action, value, signal) {
  if (action === 'google-quit') {
    if (isWsl !== false) throw providerError('google_unavailable');
    setTimeout(() => app.quit(), 250);
    return {accepted: true};
  }
  if (action === 'status' && value === 'google-identity') {
    const observed = isWsl === false ? await readGoogleIdentity(true) : undefined;
    return {instanceId, googleAccountManagement: isWsl === false, googleGracefulQuit: isWsl === false,
      googleIdentityState: googleIdentityState(observed), googleIdentity: observed?.email ? observed : null};
  }
  if (action === 'status') return view(value !== 'delivery');
  if (action === 'cancel-login') { chatLogin?.abort(); return view(false); }
  if (action === 'service-cancel-test') {
    if (serviceTest && serviceTest.id === value) serviceTest.controller.abort();
    return {};
  }
  if (busy) throw providerError('busy');
  busy = true;
  try {
    if (action === 'service-detect-local') {
      const deadline = AbortSignal.timeout(15000);
      const requestSignal = signal ? AbortSignal.any([signal, deadline]) : deadline;
      const detectedLocalServices = await detectLocalServices(send, requestSignal);
      return { ...await view(false), detectedLocalServices };
    } else if (action.startsWith('service-')) {
      const input = JSON.parse(value);
      const deadline = AbortSignal.timeout(120000);
      const requestSignal = signal ? AbortSignal.any([signal,deadline]) : deadline;
      if (action === 'service-save') services.configure(input);
      else if (action === 'service-remove') removeService(input.id);
      else if (action === 'service-list') await services.fetchModels(input.id,savedCustomIds,requestSignal);
      else if (action === 'service-model') services.addModel(input.id,input.model,input.contextTokens,input);
      else if (action === 'service-model-settings') services.configureModels(input.id,input.changes);
      else if (action === 'service-test') {
        const controller = new AbortController();
        serviceTest = {id: input.requestId, controller};
        try {
          const tested = await testModel(services,input.id,AbortSignal.any([requestSignal,controller.signal]));
          return {...await view(false),tested};
        } finally { serviceTest = undefined; }
      } else throw Error('Unknown service action');
    } else if (['google-remove','google-add','google-add-copy','google-switch'].includes(action)) {
      throw providerError('google_disabled');
    } else if (action === 'login' || action === 'add') {
      const previous = accounts.list();
      const current = previous.find(row => row.active);
      const before = new Set(previous.map(row => row.id));
      const adding = action === 'add' || !current;
      const mode = !value || value === current?.id ? 'browser' : value;
      if (!['copy','browser'].includes(mode)) throw providerError('login_retry', {detail:'login_mode'});
      chatLogin = new AbortController();
      chatDelivery = 'pending';
      const options = { signal: signal ? AbortSignal.any([signal, chatLogin.signal]) : chatLogin.signal, openBrowser: async url => {
        await deliverChatGPT(url, mode, { issuer: CHATGPT_AUTH_ISSUER, clipboard, shell });
        chatDelivery = mode === 'copy' ? 'copied' : 'opened';
        record(mode === 'copy' ? 'authorization-link-copied' : 'authorization-browser-opened');
      }};
      let rows;
      try { rows = adding ? await accounts.add(options) : await accounts.signIn(current.id, { ...options, reconsent: true }); }
      finally { chatLogin = undefined; chatDelivery = ''; }
      const authorized = rows.find(row => adding ? !before.has(row.id) : row.id === current.id);
      clearCatalogue();
      if (subscriptionEnabled() && rows.some(row => row.active && row.sharing)) await refreshCatalogue();
      return { ...await view(), authorized };
    } else if (action === 'switch') {
      accounts.setActive(value);
      clearCatalogue();
      if (subscriptionEnabled() && accounts.current().getStatus().sharing) await discover();
    } else if (action === 'list') await discover();
    else if (action === 'select-models') {
      const selection = JSON.parse(value);
      const chosen = selectModels(Array.isArray(selection) ? selection : selection.models, available, active);
      const enableExecutor = chosen.length > 0 && (Array.isArray(selection) ? executor : selection.executor === true);
      const enableCustomExecutor = Array.isArray(selection) || selection.customExecutor === undefined
        ? customExecutor : selection.customExecutor === true;
      saveModels(chosen, enableExecutor, selection.custom, selection.providerChanges, enableCustomExecutor);
      return restart();
    } else if (action === 'select') {
      const model = available.find(row => row.model === value);
      if (!model) throw providerError('model_unavailable');
      saveModels([model]);
    } else if (action === 'logout') {
      const result = await accounts.remove(value);
      clearCatalogue();
      if (!result.accounts.length) saveModels([]);
      else if (subscriptionEnabled() && result.accounts.some(row => row.active && row.sharing)) await refreshCatalogue();
      if (result.warning) throw new Error(result.warning);
    } else if (action === 'routing-save') {
      const input = JSON.parse(value);
      if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid routing configuration');
      const nextRouting = normalizeRoutingConfig(input);
      writeSelection(active, executor, savedCustomIds, disabledProviders, customExecutor, nextRouting, true);
      routing = nextRouting;
      hasSavedRouting = true;
      record('routing-saved');
    } else if (action === 'routing-clear-cooldowns') {
      const target = typeof value === 'string' ? value.trim() : '';
      routingCooldowns.clear(target);
      record('routing-cooldowns-cleared');
    } else if (action === 'routing-restart') {
      routingBridge = true;
      writeSelection(active, executor, savedCustomIds, disabledProviders, customExecutor, routing, hasSavedRouting);
      record('routing-bridge-activated');
      return restart();
    } else if (action === 'restart' && (active.length || isRoutingActive(routing) || routingBridge)) {
      return restart();
    } else throw new Error('Unknown action');
    return view();
  } finally { busy = false; }
}
async function restart() {
  const target = {
    google: 'desktop',
    models: selectionKeys(),
    executor: subscriptionExecutorActive(),
    customExecutor: customExecutorActive(),
  };
  const status = await view(false);
  setTimeout(() => { app.relaunch(); app.quit(); }, 250);
  return {...status, target};
}
const googleAuthRejected = Symbol('Google authorization rejected');
async function readGoogleIdentity(verifyAuth = false) {
  // Use the same local user status that supplies the Hub's account settings.
  // Only the two display fields leave the Antigravity process.
  try {
    const host = require('./languageServer');
    const origin = new URL(host.getLsBaseUrl()).origin;
    if (!/^https?:\/\/127\.0\.0\.1:\d+$/.test(origin)) return;
    const options = {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(4000),
      headers: { 'content-type': 'application/json', 'connect-protocol-version': '1',
        'x-codeium-csrf-token': host.getLsCsrfToken() }, body: '{}'
    };
    const rpc = method => net.fetch(origin + '/exa.language_server_pb.LanguageServerService/' + method, options);
    if (verifyAuth) {
      const auth = await rpc('GetAuthStatus');
      if (!auth.ok) return;
      const {authResult} = await auth.json();
      if (!authResult || typeof authResult !== 'object') return;
      if (authResult.hasValidAuth !== true) {
        // The native protobuf oneof is flattened in its JSON representation.
        const failure = authResult.failureDetails ?? authResult;
        if (failure.verificationRequired || failure.ineligible || failure.tosViolation || failure.licenseRequired ||
            /\binvalid_grant\b|\btoken has been expired or revoked\b/i.test(failure.generalError?.reason ?? '')) {
          return googleAuthRejected;
        }
        return authResult.failureDetails || failure.generalError || failure.projectRequired || failure.headlessAuthRequired
          ? undefined : null;
      }
    }
    const response = await rpc('GetUserStatus');
    if (!response.ok) return;
    const status = await response.json();
    if (!Object.hasOwn(status, 'userStatus')) return;
    const {userStatus} = status;
    if (userStatus === null) return null;
    if (!userStatus || typeof userStatus !== 'object') return;
    const email = userStatus?.email?.trim(), name = userStatus?.name?.trim();
    return email ? {email, name} : null;
  } catch { return undefined; }
}
function googleIdentityState(observed) {
  if (observed === googleAuthRejected) return 'authorization-rejected';
  return observed === null ? 'signed-out' : observed?.email ? 'signed-in' : 'unavailable';
}
async function view(withGoogle = true) {
  let saved = [], chatAccountsUnavailable = false;
  try { saved = accounts.list(); }
  catch { chatAccountsUnavailable = true; }
  const status = saved.find(row => row.active) || {};
  const observed = withGoogle ? await readGoogleIdentity() : undefined;
  if (runningGoogle === 'desktop') google?.rememberIdentity(observed);
  const desktopProfile = (google?.list() || []).find(p => p.id === 'desktop') || { id: 'desktop', label: 'Antigravity', active: true };
  const profiles = [{ ...desktopProfile, active: true }];
  // The active row describes the live session, even if the host cannot confirm it during startup.
  if (withGoogle) profiles[0].identity = observed ?? null;
  let customServices = [], customError = '';
  try { customServices = services.list(); }
  catch (error) { customError = error.message; }
  const loaded = new Map(custom.map(row => [row.id,row]));
  const contextChanged = customServices.some(service => service.models.some(model =>
    loaded.has(model.id) && loaded.get(model.id).contextTokens !== model.contextTokens));
  const modelNamesChanged = customServices.some(service => !disabledProviders.has(service.id) && service.models.some(model =>
    loaded.has(model.id) && ['alias','showProvider','displayName'].some(key => loaded.get(model.id)[key] !== model[key])));
  const reasoningChanged = customServices.some(service => !disabledProviders.has(service.id) && service.models.some(model =>
    loaded.has(model.id) && (loaded.get(model.id).defaultEffort !== model.defaultEffort ||
      JSON.stringify(loaded.get(model.id).reasoningEfforts) !== JSON.stringify(model.reasoningEfforts))));
  return { instanceId, bridgeReady, runningGoogle, runningModels, runningExecutor, executor, runningCustomExecutor, customExecutor, warning, warningDiagnostic, catalogueError, catalogueDiagnostic, chatAccountsUnavailable,
    customServices, customError, contextChanged, modelNamesChanged, selectedCustom:savedCustomIds, disabledProviders:[...disabledProviders], canRemoveSelectedService:true, canCancelServiceTest:true,
    canEditModelSettingsInBulk:true, reasoningChanged, googleAccountManagement: isWsl === false, googleGracefulQuit: isWsl === false, googleIdentityState: googleIdentityState(observed),
    serviceReady: !!require('./languageServer').getLsPort(), sharedWorkspace: true, accounts: saved, google: profiles, connected: status.status === 'connected', sharing: status.sharing, available: available.map(r => r.model),
    modelNames: Object.fromEntries([...active, ...available].map(row => [row.model, row.displayName || row.model])),
    modelEfforts: Object.fromEntries([...active, ...available].filter(row => Array.isArray(row.reasoningEfforts) && row.reasoningEfforts.length).map(row => [row.model, row.reasoningEfforts])),
    selected: active[0]?.model, selectedModels: active.map(row => row.model), nativeModels,
    routing: normalizeRoutingConfig(routing),
    routingStats: {
      fallbackCount: routingActivity.fallbackCount,
      smartRouteCount: routingActivity.smartRouteCount,
      cooldownSkipCount: routingActivity.cooldownSkipCount,
      cooldowns: routingCooldowns.list(),
      recent: routingActivity.recent.slice(0, MAX_ROUTING_RECENT),
    },
    chatDelivery, googleDelivery: '' };
}
function writeSelection(rows, enableExecutor, ids, disabled, enableCustomExecutor = customExecutor, nextRouting = routing, persistRouting = hasSavedRouting) {
  const payload = {models: rows, executor: enableExecutor, customExecutor: enableCustomExecutor, custom:ids, disabledProviders:[...disabled]};
  if (persistRouting) payload.routing = normalizeRoutingConfig(nextRouting);
  if (routingBridge) payload.routingBridge = true;
  atomicWrite(modelsFile, JSON.stringify(payload));
}
function removeService(id) {
  const service = services.list().find(service => service.id === id);
  if (!service) return;
  const modelIds = new Set(service.models.map(model => model.id));
  for (const row of custom) if (row.serviceId === id) modelIds.add(row.id);
  const retainedIds = savedCustomIds.filter(modelId => !modelIds.has(modelId));
  const retainedCustom = custom.filter(row => row.serviceId !== id);
  const nextCustomExecutor = customExecutor && retainedCustom.length > 0;
  const disabled = new Set(disabledProviders);
  const wasDisabled = disabled.delete(id);
  const removedTargets = new Set([...modelIds].map(modelId => 'custom:' + modelId));
  const nextRouting = hasSavedRouting ? normalizeRoutingConfig({
    ...routing,
    fallbackChain: routing.fallbackChain.filter(key => !removedTargets.has(key)),
    fallbackRules: (routing.fallbackRules || [])
      .filter(rule => !removedTargets.has(rule.match))
      .map(rule => ({ ...rule, chain: rule.chain.filter(key => !removedTargets.has(key)) }))
      .filter(rule => rule.chain.length > 0),
    researchRoute: removedTargets.has(routing.researchRoute) ? '' : routing.researchRoute,
    auxiliaryRoute: removedTargets.has(routing.auxiliaryRoute) ? '' : routing.auxiliaryRoute,
  }) : routing;
  const routingChanged = hasSavedRouting && JSON.stringify(nextRouting) !== JSON.stringify(routing);
  if (wasDisabled || retainedIds.length !== savedCustomIds.length || nextCustomExecutor !== customExecutor || routingChanged) {
    // Drop references before deleting the registry entry that identifies their owner.
    writeSelection(active, executor, retainedIds, disabled, nextCustomExecutor, nextRouting, hasSavedRouting);
    try { services.remove(id); }
    catch (error) {
      writeSelection(active, executor, savedCustomIds, disabledProviders, customExecutor, routing, hasSavedRouting);
      throw error;
    }
  } else services.remove(id);
  savedCustomIds = retainedIds;
  disabledProviders = disabled;
  custom = retainedCustom;
  customExecutor = nextCustomExecutor;
  routing = nextRouting;
}
function saveModels(rows, enableExecutor = executor && rows.length > 0, selectedCustom, providerChanges = {}, enableCustomExecutor = customExecutor) {
  const chosenCustom = selectedCustom === undefined ? custom : services.resolve(selectedCustom, savedCustomIds);
  const ids = selectedCustom === undefined ? savedCustomIds : selectedCustom;
  const nextCustomExecutor = selectedCustom === undefined ? enableCustomExecutor : chosenCustom.length > 0 && enableCustomExecutor;
  const disabled = new Set(disabledProviders);
  const changes = Object.entries(providerChanges);
  const serviceIds = changes.some(([id]) => id !== 'chatgpt') ? new Set(services.list().map(service => service.id)) : new Set();
  for (const [id, enabled] of changes) {
    if (typeof enabled !== 'boolean' || (id !== 'chatgpt' && !serviceIds.has(id))) throw providerError('service_changed');
    if (enabled) disabled.delete(id); else disabled.add(id);
  }
  writeSelection(rows, enableExecutor, ids, disabled, nextCustomExecutor);
  executor = enableExecutor;
  customExecutor = nextCustomExecutor;
  active = rows;
  custom = chosenCustom;
  savedCustomIds = ids;
  disabledProviders = disabled;
  record('selection', rows.length);
}
function loadFastModels(file) {
  try {
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (Array.isArray(saved)) return new Set(saved.filter(model => typeof model === 'string'));
  } catch (error) {
    if (error.code === 'ENOENT') return new Set();
  }
  record('fast-preferences-unavailable');
  return new Set();
}
async function discover(timeout = 30000) {
  const signal = AbortSignal.timeout(timeout);
  const auth = accounts.current();
  const key = await auth.getAccessToken(signal);
  const response = await requestOpenAI(send, OPENAI_API_BASE_URL + '/models', {
    headers: { authorization: 'Bearer ' + key }, redirect: 'error', signal
  }, '/v1/models', record);
  const body = await response.json().catch(() => null);
  if (!response.ok) throw chatGPTRequestError(body, response.status);
  if (!Array.isArray(body?.models)) throw providerError('catalogue_failed', {detail:'/v1/models'});
  if (auth !== accounts.current()) return;
  if (auth !== speedAccount) {
    const owner = createHash('sha256').update(auth.getSubject()).digest('hex');
    speedFile = path.join(directory, 'speed-' + owner + '.json');
    fastModels = loadFastModels(speedFile);
    speedAccount = auth;
  }
  const selectedByModel = new Map(active.map(row => [row.model, row]));
  available = body.models.filter(m => m?.visibility === 'list' && typeof m.slug === 'string' && m.slug.length > 0 && m.slug.length <= 200)
    .map(entry => subscriptionModel(entry, selectedByModel.get(entry.slug)));
  const refreshed = selectModels(active.map(row => row.model), available, active);
  if (JSON.stringify(refreshed) !== JSON.stringify(active)) saveModels(refreshed);
  record('models', available.length);
  notifySpeed();
}
async function refreshCatalogue() {
  try { await discover(10000); } catch { record('catalogue-upgrade-deferred'); }
}
function chatAccountAuth(accountId) {
  let rows;
  try { rows = accounts.list(); }
  catch { return null; }
  const row = rows.find(item => item.id === accountId && item.status === 'connected' && item.sharing);
  if (!row) return null;
  const instance = chatAuthInstances.get(accountFileFor(accountId));
  if (!instance) return null;
  try { return accounts.forSubject(instance.getSubject()); }
  catch { return null; }
}
function eligibleChatAccounts(skipAccountIds) {
  const skipped = skipAccountIds ? new Set(skipAccountIds) : null;
  let rows;
  try { rows = accounts.list(); }
  catch { return []; }
  const eligible = rows.filter(item => item.status === 'connected' && item.sharing && (!skipped || !skipped.has(item.id)));
  eligible.sort((a, b) => (b.active ? 1 : 0) - (a.active ? 1 : 0));
  return eligible;
}
function resolveTarget(target) {
  const key = typeof target === 'string' ? target : target?.key || '';
  const accountId = typeof target === 'object' && target ? target.accountId : undefined;
  const parsed = parseTargetKey(key);
  if (!parsed) return null;
  if (parsed.provider === 'native') {
    const known = nativeModels.find(item => item.id === parsed.id);
    return { kind: 'native', key, model: parsed.id, label: (typeof target === 'object' && target?.label) || known?.label || parsed.id };
  }
  if (parsed.provider === 'custom') {
    let row = activeCustom().find(item => item.id === parsed.id);
    if (!row) {
      try {
        const [resolved] = services.resolve([parsed.id]);
        if (resolved) row = resolved;
      } catch { /* Unknown or unavailable custom model. */ }
    }
    if (!row) return null;
    return { kind: 'external', key, row, label: (typeof target === 'object' && target?.label) || row.displayName || row.model };
  }
  if (parsed.provider === 'chatgpt') {
    if (!subscriptionEnabled()) return null;
    if (accountId) {
      if (!chatAccountAuth(accountId)) return null;
    } else if (!eligibleChatAccounts().length) {
      return null;
    }
    const row = active.find(item => item.model === parsed.id)
      || available.find(item => item.model === parsed.id)
      || subscriptionModel({ slug: parsed.id });
    return { kind: 'external', key, row, accountId, label: (typeof target === 'object' && target?.label) || row.displayName || row.model };
  }
  return null;
}
async function generate(row, request, effort, signal, onChunk, options = {}) {
  const isFallback = options.isFallback === true;
  const allowForeign = isFallback || options.allowForeignToolState === true;
  const subject = toolState.toolAccount(request.contents, safeStorage);
  const isCustom = row.authType === 'custom';
  const serviceSubject = 'custom:' + row.id;
  if (!allowForeign && subject && ((isCustom && subject !== serviceSubject) || (!isCustom && subject.startsWith('custom:'))))
    throw providerError('tool_model');
  let auth = null;
  if (!isCustom) {
    if (options.accountId) {
      auth = chatAccountAuth(options.accountId);
      if (!auth) throw providerError('account_removed');
    } else if (options.skipAccountIds?.length) {
      const candidate = eligibleChatAccounts(options.skipAccountIds)[0];
      auth = candidate ? chatAccountAuth(candidate.id) : null;
      if (!auth) throw providerError('sign_in');
    } else if (!allowForeign && subject) {
      auth = accounts.forSubject(subject);
    } else if (subject && !subject.startsWith('custom:')) {
      try { auth = accounts.forSubject(subject); }
      catch {
        const candidate = eligibleChatAccounts()[0];
        auth = (candidate && chatAccountAuth(candidate.id)) || accounts.current();
      }
    } else if (isFallback) {
      const candidate = eligibleChatAccounts()[0];
      auth = (candidate && chatAccountAuth(candidate.id)) || accounts.current();
    } else {
      auth = accounts.current();
    }
  }
  const owner = JSON.stringify([isCustom ? serviceSubject : auth.getSubject(), row.model]);
  toolState.restore(request.contents, owner, safeStorage);
  const results = (request.contents || []).flatMap(c => c.parts || []).filter(p => p.functionResponse).length;
  if (results) record('tool-results', results);
  const emit = async chunk => {
      for (const candidate of chunk.candidates || []) {
        const calls = candidate.content?.parts?.filter(p => p.functionCall);
        if (calls?.length) {
          toolState.protect(calls, owner, safeStorage);
          record('tool-calls', calls.length);
        }
      }
      await onChunk(chunk);
  };
  if (isCustom) await services.generate(row,request,signal,emit,effort);
  else {
    const fastMode = auth === speedAccount && fastModels.has(row.model) && available.some(r => r.id === row.id && r.supportsFast);
    const apiKey = await auth.getAccessToken(signal);
    await generateResponses({connection:{authType:'siwc',model:row.model,apiKey,fastMode},request,signal,reasoningEffort:effort,send,onChunk:emit});
  }
  record('generation-completed', undefined, row.model);
}
async function generateForTarget(target, request, effort, signal, onChunk, options = {}) {
  const resolved = resolveTarget(target);
  if (!resolved || resolved.kind !== 'external') throw providerError('model_unavailable');
  const accountId = options.accountId ?? resolved.accountId;
  return generate(resolved.row, request, effort, signal, onChunk, { ...options, accountId });
}
async function endpoint(official, wsl) {
  isWsl = !!wsl;
  if (official !== 'https://daily-cloudcode-pa.googleapis.com') throw new Error('Unexpected Cloud Code endpoint');
  await ready;
  runningModels = [];
  bridgeReady = false;
  catalogueError = '';
  catalogueDiagnostic = undefined;
  if (wsl || (!connections().length && !isRoutingActive(routing) && !routingBridge)) return official;
  try {
    bridge ??= startBridge({ official, connections, languageProcess: () => require('./languageServer').getLsProcess(),
      slots: new SlotTable(path.join(directory, 'slots.json')), send, generate, generateForTarget, resolveTarget,
      getRouting: () => routing, getChatGPTAccounts: () => accounts, cooldowns: routingCooldowns, onRoutingEvent: recordRoutingEvent, record,
      onCatalogue(rows,error,catalogue) {
        runningModels = rows.map(selectionKey);
        catalogueError = error?.message || error;
        catalogueDiagnostic = error?.diagnostic;
        pickerLabels = subscriptionPickerLabels(catalogue);
        const extracted = extractNativeModels(catalogue);
        if (extracted.length) {
          nativeModels = extracted;
          try { atomicWrite(nativeModelsFile, JSON.stringify(extracted)); } catch {}
        }
        notifySpeed();
      } }).catch(error => {bridge = undefined; throw error;});
    const result = (await bridge).endpoint;
    bridgeReady = true;
    return result;
  } catch { warn(providerError('bridge_failed')); return official; }
}
function launch(original, wsl) {
  try {
    runningGoogle = 'desktop';
    runningExecutor = !wsl && subscriptionExecutorActive() && bridgeReady;
    runningCustomExecutor = !wsl && customExecutorActive() && bridgeReady;
    if (wsl) return original;
    return prepareServer(original, directory, 'desktop', executorMode(runningExecutor, runningCustomExecutor));
  } catch (error) {
    warn(error.diagnostic ? error : providerError('runtime_start', {detail:error.message}));
    runningExecutor = false;
    runningCustomExecutor = false;
    runningGoogle = 'desktop';
    return original;
  }
}
module.exports = { endpoint, launch, googleCopyMode: false };
