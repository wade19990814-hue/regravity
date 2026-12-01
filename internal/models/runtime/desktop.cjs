'use strict';
const {providerError, text} = require('./diagnostics.cjs');

const { app, net, safeStorage, shell, clipboard, ipcMain, BrowserWindow, dialog } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { startControl } = require('./control.cjs');
const { prepareServer } = require('./server.cjs');
const { createHash, randomUUID } = require('node:crypto');
const { createChatGPTAuth, CHATGPT_AUTH_ISSUER, OPENAI_API_BASE_URL, chatGPTRequestError } = require('./vendor/siwc.cjs');
const { createChatGPTAccounts } = require('./vendor/siwc-accounts.cjs');
const { googleProfiles } = require('./google-profiles.cjs');
const { SlotTable, groupId, subscriptionPickerLabels } = require('./vendor/native-models.cjs');
const { generateResponses } = require('./vendor/responses.cjs');
const toolState = require('./tool-state.cjs');
const { requestOpenAI } = require('./openai-network.cjs');
const { startBridge } = require('./bridge.cjs');
const {customServices, testModel} = require('./custom-services.cjs');
const { selectModels, subscriptionModel, readSelection } = require('./model-selection.cjs');
const { deliverChatGPT, isGoogleLogin } = require('./login-links.cjs');

const installKey = createHash('sha256').update(fs.realpathSync.native(path.dirname(process.resourcesPath)).toLowerCase()).digest('hex').slice(0, 24);
const directory = path.join(process.env.LOCALAPPDATA, 'Regravity', 'models', installKey);
const modelsFile = path.join(directory, 'model.json');
const services = customServices(directory, safeStorage, send);
let custom = [];
let savedCustomIds = [];
let disabledProviders = new Set();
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
let google, googleMode, googleDeadline, onboarding = false, googleDelivery = '';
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
let accounts, bridge, available = [], active = [], busy = false;
let speedAccount, speedFile, fastModels = new Set();
let pickerLabels = new Map();

function chatFrame(frame) {
  if (!frame || frame.parent || !/^https:\/\/127\.0\.0\.1:\d+\//.test(frame.url)) return false;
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
  fs.writeFileSync(speedFile + '.tmp', JSON.stringify([...next]));
  fs.renameSync(speedFile + '.tmp', speedFile);
  fastModels = next;
  notifySpeed();
  return speedOptions();
});
function record(event, count, model) {
  try {
    const log = path.join(directory, 'events.jsonl');
    if (fs.existsSync(log) && fs.statSync(log).size > 128 * 1024) fs.renameSync(log, log + '.1');
    fs.appendFileSync(log,
      JSON.stringify({ time: new Date().toISOString(), event, count, model }) + '\n');
  } catch { /* Diagnostics must not interrupt chat or sign-in. */ }
}
function send(url, options) {
  return net.fetch(url, { ...options, credentials: 'omit' });
}
const ready = app.whenReady().then(async () => {
  if (!app.hasSingleInstanceLock()) return;
  try {
    google = googleProfiles(directory);
    // Google account switching is temporarily disabled for account security;
    // keep stored profile metadata intact without entering copy/onboarding mode.
    googleMode = undefined;
    googleDeadline = 0;
    onboarding = false;
    googleDelivery = '';
  } catch { warn(providerError('google_config', {params:{path:directory}})); }
  accounts = createChatGPTAccounts({ directory,
    encryption: { isAvailable: () => safeStorage.isEncryptionAvailable(),
      encrypt: s => safeStorage.encryptString(s), decrypt: b => safeStorage.decryptString(b) },
    createAuth: options => createChatGPTAuth({ ...options,
    fetch: (url, options) => {
      const stage = new URL(url).pathname === '/.well-known/openid-configuration' ? 'openid-configuration'
        : options.method === 'POST' ? 'OAuth' : 'JWKS';
      return requestOpenAI(send, url, options, stage, record);
    } }) });
  try {
    if (fs.existsSync(modelsFile)) {
      const config = JSON.parse(fs.readFileSync(modelsFile, 'utf8'));
      disabledProviders = new Set(config.disabledProviders ?? []);
      if (Array.isArray(config.custom) && config.custom.every(id => typeof id === 'string') && config.custom.length) {
        savedCustomIds = config.custom;
        try { custom = services.resolve(savedCustomIds, savedCustomIds); }
        catch { record('custom-selection-unavailable'); }
      }
      active = readSelection(Array.isArray(config) ? config : config.models);
      executor = config.executor === true;
      customExecutor = config.customExecutor === true;
    }
  } catch { active = []; warn(providerError('selection_config')); }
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
  const credentialProof = action === 'status' && /^google-credential:([a-f0-9]{64})$/.exec(value);
  if (action === 'status' && (value === 'google-identity' || credentialProof)) {
    const observed = isWsl === false ? await readGoogleIdentity(true, credentialProof?.[1]) : undefined;
    return {instanceId, googleAccountManagement: isWsl === false, googleGracefulQuit: isWsl === false,
      googleIdentityState: googleIdentityState(observed), googleIdentity: observed?.email ? observed : null};
  }
  if (action === 'status') return view(value !== 'delivery');
  if (action === 'cancel-login') { chatLogin?.abort(); return view(false); }
  if (busy) throw providerError('busy');
  busy = true;
  try {
    if (action.startsWith('service-')) {
      const input = JSON.parse(value);
      const deadline = AbortSignal.timeout(120000);
      const requestSignal = signal ? AbortSignal.any([signal,deadline]) : deadline;
      if (action === 'service-save') services.configure(input);
      else if (action === 'service-remove') removeService(input.id);
      else if (action === 'service-list') await services.fetchModels(input.id,savedCustomIds,requestSignal);
      else if (action === 'service-model') services.addModel(input.id,input.model,input.contextTokens,input);
      else if (action === 'service-model-settings') services.configureModels(input.id,input.changes);
      else if (action === 'service-test') {
        const tested = await testModel(services,input.id,requestSignal);
        return {...await view(false),tested};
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
    } else if (action === 'restart' && active.length) {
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
async function readGoogleIdentity(verifyAuth = false, accessProof) {
  // Use the same local user status that supplies the Hub's account settings.
  // Only the two display fields leave the Antigravity process.
  try {
    const host = require('./languageServer');
    const origin = new URL(host.getLsBaseUrl()).origin;
    if (!/^https:\/\/127\.0\.0\.1:\d+$/.test(origin)) return;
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
    if (!email) return null;
    if (!accessProof) return {email, name};

    // The hub's access token stays inside Antigravity. Regravity only receives
    // whether it matches the credential snapshot it read from Windows.
    const active = await rpc('GetHubOAuthAccessToken');
    if (!active.ok) return {email, name};
    const {accessToken} = await active.json();
    const credentialMatches = typeof accessToken === 'string' && accessToken
      ? createHash('sha256').update(accessToken).digest('hex') === accessProof : undefined;
    return {email, name, credentialMatches};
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
  if (observed && googleMode) { googleMode = undefined; googleDelivery = ''; onboarding = false; }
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
    customServices, customError, contextChanged, modelNamesChanged, selectedCustom:savedCustomIds, disabledProviders:[...disabledProviders], canRemoveSelectedService:true,
    canEditModelSettingsInBulk:true, reasoningChanged, googleAccountManagement: isWsl === false, googleGracefulQuit: isWsl === false, googleIdentityState: googleIdentityState(observed),
    serviceReady: !!require('./languageServer').getLsPort(), sharedWorkspace: true, accounts: saved, google: profiles, connected: status.status === 'connected', sharing: status.sharing, available: available.map(r => r.model),
    modelNames: Object.fromEntries([...active, ...available].map(row => [row.model, row.displayName || row.model])),
    selected: active[0]?.model, selectedModels: active.map(row => row.model), chatDelivery, googleDelivery };
}
function writeSelection(rows, enableExecutor, ids, disabled, enableCustomExecutor = customExecutor) {
  fs.writeFileSync(modelsFile + '.tmp', JSON.stringify({models: rows, executor: enableExecutor, customExecutor: enableCustomExecutor, custom:ids, disabledProviders:[...disabled]}));
  fs.renameSync(modelsFile + '.tmp', modelsFile);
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
  if (wasDisabled || retainedIds.length !== savedCustomIds.length || nextCustomExecutor !== customExecutor) {
    // Drop references before deleting the registry entry that identifies their owner.
    writeSelection(active, executor, retainedIds, disabled, nextCustomExecutor);
    try { services.remove(id); }
    catch (error) {
      writeSelection(active, executor, savedCustomIds, disabledProviders, customExecutor);
      throw error;
    }
  } else services.remove(id);
  savedCustomIds = retainedIds;
  disabledProviders = disabled;
  custom = retainedCustom;
  customExecutor = nextCustomExecutor;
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
async function generate(row, request, effort, signal, onChunk) {
  const subject = toolState.toolAccount(request.contents, safeStorage);
  const isCustom = row.authType === 'custom';
  const serviceSubject = 'custom:' + row.id;
  if (subject && ((isCustom && subject !== serviceSubject) || (!isCustom && subject.startsWith('custom:'))))
    throw providerError('tool_model');
  const auth = isCustom ? null : subject ? accounts.forSubject(subject) : accounts.current();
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
async function endpoint(official, wsl) {
  isWsl = !!wsl;
  if (official !== 'https://daily-cloudcode-pa.googleapis.com') throw new Error('Unexpected Cloud Code endpoint');
  await ready;
  runningModels = [];
  bridgeReady = false;
  catalogueError = '';
  catalogueDiagnostic = undefined;
  if (wsl || !connections().length) return official;
  try {
    bridge ??= startBridge({ official, connections, languageProcess: () => require('./languageServer').getLsProcess(),
      slots: new SlotTable(path.join(directory, 'slots.json')), send, generate, record,
      onCatalogue(rows,error,catalogue) {
        runningModels = rows.map(selectionKey);
        catalogueError = error?.message || error;
        catalogueDiagnostic = error?.diagnostic;
        pickerLabels = subscriptionPickerLabels(catalogue);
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
function googleWindowArgs(url) {
  if (!onboarding || !/^https:\/\/127\.0\.0\.1:\d+\/$/.test(url)) return [];
  onboarding = false;
  return ['--regravity-google-onboarding=' + new URL(url).origin];
}
function copyGoogleLaunch(raw) {
  if (!isGoogleLogin(raw)) return false;
  if (googleMode === 'copy' && Date.now() < googleDeadline) {
    try { clipboard.writeText(raw); googleDelivery = 'copied'; }
    catch { googleDelivery = 'failed'; }
  } else void shell.openExternal(raw).catch(() => { googleDelivery = 'failed'; });
  record('google-login-link-' + googleDelivery);
  return true;
}
module.exports = { endpoint, launch, googleWindowArgs, copyGoogleLaunch, get googleCopyMode() { return googleMode === 'copy'; } };
