'use strict';

const { app, net, safeStorage, shell, clipboard, ipcMain, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { startControl } = require('./control.cjs');
const { prepareServer } = require('./server.cjs');
const { createHash } = require('node:crypto');
const { createSiwcAuth, SIWC_ISSUER, SIWC_RESOURCE_URL, formatSiwcError } = require('./vendor/siwc.cjs');
const { createSiwcAccounts } = require('./vendor/siwc-accounts.cjs');
const { googleProfiles } = require('./google-profiles.cjs');
const { SlotTable, groupId } = require('./vendor/native-models.cjs');
const { generateResponses } = require('./vendor/responses.cjs');
const toolState = require('./tool-state.cjs');
const { requestOpenAI } = require('./openai-network.cjs');
const { startBridge } = require('./bridge.cjs');
const { selectModels, subscriptionModel } = require('./model-selection.cjs');
const { deliverChatGPT, isGoogleLogin } = require('./login-links.cjs');

const installKey = createHash('sha256').update(path.dirname(process.resourcesPath).toLowerCase()).digest('hex').slice(0, 24);
const directory = path.join(process.env.LOCALAPPDATA, 'Regravity', 'models', installKey);
const modelsFile = path.join(directory, 'model.json');
const google = googleProfiles(directory);
const googleMode = google.takeLogin();
let onboarding = !!googleMode, googleDelivery = googleMode ? 'pending' : '';
let chatLogin, chatDelivery = '';
let accounts, bridge, available = [], active = [], busy = false;
let speedAccount, speedFile, fastModels = new Set();

function chatFrame(frame) {
  if (!frame || frame.parent || !/^https:\/\/127\.0\.0\.1:\d+\//.test(frame.url)) return false;
  const base = require('./languageServer').getLsBaseUrl();
  return !!base && new URL(frame.url).origin === new URL(base).origin;
}
function speedOptions() {
  const selected = new Set(active.map(r => r.id));
  return Object.fromEntries(available.filter(r => r.supportsFast && selected.has(r.id)).map(r =>
    [groupId(r), {enabled: fastModels.has(r.model), multiplier: r.speedMultiplier}]));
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
  const log = path.join(directory, 'events.jsonl');
  if (fs.existsSync(log) && fs.statSync(log).size > 128 * 1024) fs.renameSync(log, log + '.1');
  fs.appendFileSync(log,
    JSON.stringify({ time: new Date().toISOString(), event, count, model }) + '\n');
}
function send(url, options) {
  return net.fetch(url, { ...options, credentials: 'omit' });
}
const ready = app.whenReady().then(async () => {
  fs.mkdirSync(directory, { recursive: true });
  accounts = createSiwcAccounts({ directory,
    encryption: { isAvailable: () => safeStorage.isEncryptionAvailable(),
      encrypt: s => safeStorage.encryptString(s), decrypt: b => safeStorage.decryptString(b) },
    createAuth: options => createSiwcAuth({ ...options,
    fetch: (url, options) => {
      const stage = new URL(url).pathname === '/.well-known/openid-configuration' ? '读取 OpenAI 登录配置'
        : options.method === 'POST' ? '提交 ChatGPT 授权请求' : '读取 OpenAI 身份验证密钥';
      return requestOpenAI(send, url, options, stage, record);
    } }) });
  if (fs.existsSync(modelsFile)) active = JSON.parse(fs.readFileSync(modelsFile, 'utf8'));
  if (active.length && accounts.list().some(row => row.active && row.sharing)) {
    await refreshCatalogue();
  }
  await startControl(directory, manage);
});
ready.catch(error => console.error('Regravity account management:', error.message));
app.on('will-quit', () => bridge?.then(b => b.close()).catch(() => {}));
async function manage(action, value) {
  if (action === 'status') return view(value !== 'delivery');
  if (action === 'cancel-login') { chatLogin?.abort(); return view(false); }
  if (busy) throw new Error('请先完成当前操作');
  busy = true;
  try {
    if (['google-add','google-add-copy','google-switch'].includes(action)) {
      google.rememberIdentity(await readGoogleIdentity());
      if (action === 'google-switch') google.select(value);
      else google.add(value, action === 'google-add-copy' ? 'copy' : 'browser');
      return restart();
    } else if (action === 'login' || action === 'add') {
      const previous = accounts.list();
      const current = previous.find(row => row.active);
      const before = new Set(previous.map(row => row.id));
      const adding = action === 'add' || !current;
      const mode = !value || value === current?.id ? 'browser' : value;
      if (!['copy','browser'].includes(mode)) throw Error('未知的登录方式。');
      chatLogin = new AbortController();
      chatDelivery = 'pending';
      const options = { signal: chatLogin.signal, openBrowser: async url => {
        await deliverChatGPT(url, mode, { issuer: SIWC_ISSUER, clipboard, shell });
        chatDelivery = mode === 'copy' ? 'copied' : 'opened';
        record(mode === 'copy' ? 'authorization-link-copied' : 'authorization-browser-opened');
      }};
      let rows;
      try { rows = adding ? await accounts.add(options) : await accounts.signIn(current.id, { ...options, reconsent: true }); }
      finally { chatLogin = undefined; chatDelivery = ''; }
      const authorized = rows.find(row => adding ? !before.has(row.id) : row.id === current.id);
      clearCatalogue();
      if (rows.some(row => row.active && row.sharing)) await refreshCatalogue();
      return { ...await view(), authorized };
    } else if (action === 'switch') {
      accounts.setActive(value);
      clearCatalogue();
      if (accounts.current().getStatus().sharing) await discover();
    } else if (action === 'list') await discover();
    else if (action === 'select-models') {
      const chosen = selectModels(JSON.parse(value), available, active);
      saveModels(chosen);
      return restart();
    } else if (action === 'select') {
      const model = available.find(row => row.model === value);
      if (!model) throw new Error('请先刷新模型列表');
      saveModels([model]);
    } else if (action === 'logout') {
      const result = await accounts.remove(value);
      clearCatalogue();
      if (!result.accounts.length) saveModels([]);
      else if (accounts.current().getStatus().sharing) await refreshCatalogue();
      if (result.warning) throw new Error(result.warning);
    } else if (action === 'restart' && active.length) {
      return restart();
    } else throw new Error('Unknown action');
    return view();
  } finally { busy = false; }
}
function restart() {
  setTimeout(() => { app.relaunch(); app.quit(); }, 250);
  return view(false);
}
async function readGoogleIdentity() {
  // Use the same local user status that supplies the Hub's account settings.
  // Only the two display fields leave the Antigravity process.
  try {
    const host = require('./languageServer');
    const origin = new URL(host.getLsBaseUrl()).origin;
    if (!/^https:\/\/127\.0\.0\.1:\d+$/.test(origin)) return;
    const response = await net.fetch(origin + '/exa.language_server_pb.LanguageServerService/GetUserStatus', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(4000),
      headers: { 'content-type': 'application/json', 'connect-protocol-version': '1',
        'x-codeium-csrf-token': host.getLsCsrfToken() }, body: '{}'
    });
    if (!response.ok) return;
    const {userStatus} = await response.json();
    if (!userStatus) return;
    const email = userStatus?.email?.trim(), name = userStatus?.name?.trim();
    return email || name ? {email, name} : null;
  } catch { return undefined; }
}
async function view(withGoogle = true) {
  const saved = accounts.list();
  const status = saved.find(row => row.active) || {};
  const observed = withGoogle ? await readGoogleIdentity() : undefined;
  google.rememberIdentity(observed);
  const profiles = google.list();
  // Inactive rows use their last confirmed identity. The active row describes
  // the live session, even if the host cannot confirm it during startup.
  const current = profiles.find(p => p.id === google.running && p.active);
  if (withGoogle && current) current.identity = observed ?? null;
  return { sharedWorkspace: true, accounts: saved, google: profiles, connected: status.status === 'connected', sharing: status.sharing, available: available.map(r => r.model),
    modelNames: Object.fromEntries([...active, ...available].map(row => [row.model, row.displayName || row.model])),
    selected: active[0]?.model, selectedModels: active.map(row => row.model), chatDelivery, googleDelivery };
}
function saveModels(rows) {
  fs.writeFileSync(modelsFile + '.tmp', JSON.stringify(rows));
  fs.renameSync(modelsFile + '.tmp', modelsFile);
  active = rows;
  record('selection', rows.length);
}
async function discover(timeout = 30000) {
  const signal = AbortSignal.timeout(timeout);
  const auth = accounts.current();
  const key = await auth.getAccessToken(signal);
  const response = await requestOpenAI(send, SIWC_RESOURCE_URL + '/models', {
    headers: { authorization: 'Bearer ' + key }, redirect: 'error', signal
  }, '获取 ChatGPT 模型列表', record);
  const body = await response.json().catch(() => null);
  if (!response.ok) throw formatSiwcError(body, response.status);
  if (!Array.isArray(body?.models)) throw new Error('订阅服务返回了未知的模型目录格式');
  if (auth !== accounts.current()) return;
  if (auth !== speedAccount) {
    const owner = createHash('sha256').update(auth.getSubject()).digest('hex');
    speedFile = path.join(directory, 'speed-' + owner + '.json');
    fastModels = new Set(fs.existsSync(speedFile) ? JSON.parse(fs.readFileSync(speedFile, 'utf8')) : []);
    speedAccount = auth;
  }
  available = body.models.filter(m => m?.visibility === 'list' && typeof m.slug === 'string' && m.slug.length > 0 && m.slug.length <= 200)
    .map(subscriptionModel);
  const refreshed = selectModels(active.map(row => row.model), available, active);
  if (JSON.stringify(refreshed) !== JSON.stringify(active)) saveModels(refreshed);
  record('models', available.length);
  notifySpeed();
}
async function refreshCatalogue() {
  try { await discover(10000); } catch { record('catalogue-upgrade-deferred'); }
}
async function generate(row, request, effort, signal, onChunk) {
  const auth = accounts.current();
  const fastMode = auth === speedAccount && fastModels.has(row.model) && available.some(r => r.id === row.id && r.supportsFast);
  const apiKey = await auth.getAccessToken(signal);
  const owner = JSON.stringify([auth.getSubject(), row.model]);
  toolState.restore(request.contents, owner, safeStorage);
  const results = (request.contents || []).flatMap(c => c.parts || []).filter(p => p.functionResponse).length;
  if (results) record('tool-results', results);
  await generateResponses({ connection: { ...row, apiKey, fastMode }, request, signal, reasoningEffort: effort, send,
    onChunk: async chunk => {
      for (const candidate of chunk.candidates || []) {
        const calls = candidate.content?.parts?.filter(p => p.functionCall);
        if (calls?.length) {
          toolState.protect(calls, owner, safeStorage);
          record('tool-calls', calls.length);
        }
      }
      await onChunk(chunk);
    } });
  record('generation-completed', undefined, row.model);
}
async function endpoint(official) {
  if (official !== 'https://daily-cloudcode-pa.googleapis.com') throw new Error('Unexpected Cloud Code endpoint');
  await ready;
  if (!active.length) return official;
  bridge ??= startBridge({ official, connections: () => active,
    slots: new SlotTable(path.join(directory, 'slots.json')), send, generate, record }).catch(error => {bridge = undefined; throw error;});
  return (await bridge).endpoint;
}
function launch(original, wsl) {
  if (wsl && google.running !== 'desktop') throw Error('独立 Google 账号当前仅支持 Windows 本地工作区。');
  if (wsl || (google.running === 'desktop' && !active.length)) return original;
  return prepareServer(original, directory, google.running);
}
function googleWindowArgs(url) {
  if (!onboarding || !/^https:\/\/127\.0\.0\.1:\d+\/$/.test(url)) return [];
  onboarding = false;
  return ['--regravity-google-onboarding=' + new URL(url).origin];
}
function copyGoogleLaunch(raw) {
  if (googleMode !== 'copy' || googleDelivery !== 'pending' || !isGoogleLogin(raw)) return false;
  try { clipboard.writeText(raw); googleDelivery = 'copied'; }
  catch { googleDelivery = 'failed'; }
  record('google-login-link-' + googleDelivery);
  return true;
}
module.exports = { endpoint, launch, googleWindowArgs, copyGoogleLaunch, googleCopyMode: googleMode === 'copy' };
