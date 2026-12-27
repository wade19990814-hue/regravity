localStorage.setItem('autoCheckUpdates', 'off');
localStorage.setItem('setupLanguage', 'zh-CN');
const dir = 'C:/Installed/Antigravity';
const installation = {AppDir: dir, AppVersion: '2.37.0', CurrentLanguage: 'zh-CN', AccountModels: false};
const account = {id: 'sample', active: true, status: 'connected', sharing: true, account: {email: 'one@example.test'}};
const second = {...account, active: false, id: 'second', account: {email: 'two@example.test'}};
const googleAccount = {id: 'desktop', active: true, identity: {email: 'personal@example.test', name: 'Personal'}};
const state = {canRemoveSelectedService:true,disabledProviders:[],customServices:[],selectedCustom:['old-model'],catalogueError:'',instanceId:'first', runningGoogle:'desktop', runningExecutor:false, serviceReady:true, runningModels:['test-model-1'],
  accounts: [], google: [googleAccount, {id: 'next', label: 'Work'}], sharing: false, available: [], selectedModels: ['test-model-1'],
  routing: {fallbackEnabled:false, rotateChatGPTAccounts:false, fallbackChain:[], smartRoutingEnabled:false, researchRoute:'', auxiliaryRoute:''}};
const available = Array.from({length: 8}, (_, i) => 'test-model-' + i);
const actions = [];
let firstList = true;
let toolTestDiagnostic = {key:'test_tool'};
let stalledTest;
let detectedLocalServices = [];
let lastRoutingSave = null;
window.go = {app: {App: {
  GetVersion: async () => 'test',
  UpdateWindowReady: () => {},
  GetLocales: async () => [],
  GetStatus: async () => ({...installation}),
  SetAccountModels: async (target, value) => {
    check('enable uses the selected installation', target, dir);
    installation.AccountModels = value;
    if (value && state.customServices.length) {
      state.canEditModelSettingsInBulk = true;
      state.customExecutor ??= false;
      state.runningCustomExecutor ??= false;
      for (const service of state.customServices) {
        for (const model of service.models) model.displayName ??= model.model;
      }
    }
  },
  ModelAccountAction: async (target, action, value) => {
    check('account action uses the selected installation', target, dir);
    actions.push(action);
    if (action === 'google-add') {
      state.googleIdentityState = 'signed-out';
      state.canSaveGoogleAccount = false;
      state.runningModels = [];
      state.google.forEach(row => { row.active = false; row.saved = true; });
      state.googleRecovery = {adding: true, applied: true};
    }
    if (action === 'google-capture') {
      check('manual capture is only used outside an add', !!state.googleRecovery?.adding, false);
      for (const row of state.google) if (row.active) row.saved = true;
    }
    if (action === 'google-complete-add') {
      check('automatic capture waits for the new sign-in', state.googleRecovery?.ready, true);
      const account = state.google.find(row => row.id === 'work');
      account.saved = true;
      state.canSaveGoogleAccount = true;
      state.runningModels = ['test-model-1'];
      delete state.googleRecovery;
    }
    if (action === 'google-switch') {
      check('Google switch reaches the installation backend', value, 'work');
      state.googleRecovery = {resume:true};
      throw Error('regravity:diagnostic:' + JSON.stringify({diagnostic:{key:'google_start_failed'}}));
    }
    if (action === 'google-resume') {
      state.google.forEach(row => { row.active = row.id === 'work'; });
      delete state.googleRecovery;
    }
    if (action === 'service-save') {
      const input = JSON.parse(value);
      if (input.name === 'Local') check('new service defaults to Chat Completions', input.protocol, 'chat');
      const id = input.protocol === 'anthropic' ? 'anthropic-svc' : 'local';
      const existing = state.customServices.find(s => s.id === id);
      if (existing) Object.assign(existing, {name:input.name,baseUrl:input.baseUrl,protocol:input.protocol});
      else state.customServices.push({id,name:input.name,baseUrl:input.baseUrl,protocol:input.protocol,models:[]});
    }
    if (action === 'service-detect-local') {
      return structuredClone({...state, detectedLocalServices});
    }
    if (action === 'routing-save') {
      lastRoutingSave = JSON.parse(value);
      state.routing = structuredClone(lastRoutingSave);
    }
    if (action === 'routing-clear-cooldowns') {
      if (state.routingStats?.cooldowns) {
        state.routingStats.cooldowns = value
          ? state.routingStats.cooldowns.filter(cd => cd.id !== value && cd.key !== value)
          : [];
      }
    }
    if (action === 'routing-restart') {
      const target = {
        google: 'desktop',
        executor: !!state.runningExecutor,
        ...(typeof state.runningCustomExecutor === 'boolean' ? {customExecutor: state.runningCustomExecutor} : {}),
        models: [...state.runningModels],
      };
      setTimeout(() => Object.assign(state, {
        instanceId: 'routing-restart-' + actions.length,
        bridgeReady: true,
        serviceReady: true,
        nativeModels: state.nativeModels?.length ? state.nativeModels : [{id: 'gemini-4-argon', label: 'Gemini 4 Argon'}],
      }), 100);
      return structuredClone({...state, target});
    }
    if (action === 'service-model') {
      const input = JSON.parse(value), models = state.customServices[0].models;
      if (!models.length) models.push({id:'custom-id',model:input.model,automaticContext:8192},
        {id:'other-id',model:'another-model',automaticContext:8192});
    }
    if (action === 'service-model-settings') {
      const input = JSON.parse(value);
      for (const change of input.changes) {
        const model = state.customServices.find(service => service.id === input.id).models.find(row => row.model === change.model);
        if ('contextTokens' in change) model.overrideContext = change.contextTokens;
        if ('alias' in change) model.alias = change.alias;
        if ('showProvider' in change) model.showProvider = change.showProvider;
        model.displayName = model.alias || model.model;
      }
    }
    if (action === 'service-test') {
      if (stalledTest) {
        stalledTest.requestId = JSON.parse(value).requestId;
        return new Promise((_, reject) => { stalledTest.reject = reject; });
      }
      return structuredClone({...state, tested:{chat:true, tools:false, detail:'模型未调用测试工具。', diagnostic:toolTestDiagnostic}});
    }
    if (action === 'service-cancel-test') {
      check('cancel targets the active batch', value, stalledTest.requestId);
      stalledTest.reject(Error('aborted by test'));
      return {};
    }
    if (action === 'service-remove') {
      check('one click removes the requested service',JSON.parse(value).id,'local');
      state.customServices = []; state.selectedCustom = [];
      if (typeof state.customExecutor === 'boolean') state.customExecutor = false;
    }
    if (action === 'add') {
      check('ChatGPT copy choice reaches runtime', value, 'copy');
      state.accounts = [account, second]; state.sharing = true;
      return structuredClone({...state, authorized: account});
    }
    if (action === 'login') {
      state.available = available;
      return structuredClone({...state, authorized: account});
    }
    if (action === 'list') {
      if (firstList) { firstList = false; throw Error('Model list unavailable'); }
      state.available = available;
    }
    if (action === 'select-models' || action === 'google-add-copy') {
      const selection = action === 'select-models' ? JSON.parse(value) : {models:state.selectedModels, executor:false, customExecutor:state.customExecutor};
      const custom = selection.custom || state.selectedCustom;
      const disabled = new Set(state.disabledProviders);
      for (const [id,enabled] of Object.entries(selection.providerChanges || {})) {
        if (enabled) disabled.delete(id); else disabled.add(id);
      }
      const hasCustomExecutor = typeof state.customExecutor === 'boolean';
      const customExecSaved = hasCustomExecutor ? (custom.length > 0 && (selection.customExecutor === undefined ? state.customExecutor : !!selection.customExecutor)) : undefined;
      const customExecRunning = hasCustomExecutor ? (customExecSaved && !disabled.has('local')) : undefined;
      const target = {google:action === 'google-add-copy' ? 'school' : 'desktop', executor:selection.executor && !disabled.has('chatgpt'),
        ...(hasCustomExecutor ? {customExecutor:customExecRunning} : {}),
        models:[...(disabled.has('chatgpt') ? [] : selection.models),...(disabled.has('local') ? [] : custom.map(id => 'custom:'+id))]};
      if (action === 'google-add-copy') check('Google copy choice keeps account label', value, 'School');
      const onboarding = action === 'google-add-copy';
      setTimeout(() => Object.assign(state, {instanceId:action + actions.length, runningGoogle:target.google, runningModels:onboarding ? [] : target.models,
        disabledProviders:[...disabled], runningExecutor:target.executor, executor:selection.executor,
        ...(hasCustomExecutor ? {runningCustomExecutor:customExecRunning, customExecutor:customExecSaved} : {}),
        selectedModels:selection.models, selectedCustom:custom, available:[],
        catalogueError:onboarding ? 'HTTP 401' : '', serviceReady:!onboarding}), 650);
      return structuredClone({...state, target});
    }
    if (action === 'switch') state.accounts.forEach(row => {row.active = row.id === value;});
    return structuredClone(state);
  }
}}};

verify(async () => {
  const el = id => document.getElementById(id);
  const click = async node => { (typeof node === 'string' ? el(node) : node).click(); await settle(); };
  const hidden = id => getComputedStyle(el(id)).display === 'none';
  await settle(200);
  check('entry belongs to the side navigation', el('openModels').parentElement.className, 'side-nav');
  function checkTitleHelp(expected) {
    const tips = [...document.querySelectorAll('.manager-title .info-tip')].filter(tip => tip.offsetWidth);
    check('one title hint for ' + expected, tips.length, 1);
    check('no permanent explanation for ' + expected, el('modelsPanel').innerText.includes(expected), false);
    tips[0].focus();
    check('title help covers ' + expected, document.querySelector('.info-tip-pop').textContent.includes(expected), true);
    tips[0].blur();
  }
  await click('navGoogle');
  checkTitleHelp('切换账号会重启');
  check('Google accounts opens as its own section without provider tabs',
    el('modelsTitle').textContent === 'Google 账号' && el('modelsPanel').dataset.mode === 'google' && hidden('providerNotes') && hidden('chatSection') && hidden('customSection') && hidden('routingSection'), true);
  await click('openModels');
  checkTitleHelp('发送至 OpenAI');
  check('entry and page share the provider name', el('openModels').querySelector('[data-en]').textContent === '供应商和模型' && el('modelsTitle').textContent === '供应商和模型',true);
  check('providers mode hides the Google section', el('modelsPanel').dataset.mode === 'providers' && hidden('googleSection') && !hidden('chatSection') && !hidden('customSection'), true);
  check('account panel opens in the same window', hidden('modelsPanel'), false);
  check('installation overview is out of the way', hidden('featuresPanel') && el('statusCard').getClientRects().length === 0, true);
  check('integration offers enable before any account action', hidden('modelFields'), true);
  await click('modelEnable');
  await click('addService');
  el('serviceName').value = 'Local'; el('serviceUrl').value = 'http://127.0.0.1:3425/v1';
  await click(el('serviceForm').querySelector('[type="submit"]'));
  check('custom service appears on the provider page',el('serviceCatalogues').textContent.includes('Local'),true);
  const subscriptionSwitch = () => el('subscriptionSwitch').querySelector('[role=switch]');
  const localSwitch = () => el('serviceCatalogues').querySelector('[role=switch]');
  check('a newly saved service with no applied models is off',subscriptionSwitch().checked && !localSwitch().checked,true);
  await click(subscriptionSwitch());
  const customModels = el('serviceCatalogues').querySelector('details');
  customModels.open = false;
  await click(localSwitch());
  check('enabling expands that service in place', customModels.open, true);
  await click('goToModels');
  check('missing model action focuses manual entry toggle', document.activeElement === customModels.querySelector('.service-manual-toggle'), true);
  check('activation before selecting a model is visibly pending and cannot be applied',el('serviceCatalogues').textContent.includes('待启用') && el('modelSave').disabled,true);
  check('switches are staged alongside model choices',el('modelSave').getClientRects().length > 0 && !actions.includes('select-models'),true);
  await click('modelRefresh');
  check('refresh retains both switch drafts',!subscriptionSwitch().checked && localSwitch().checked,true);
  await click('modelDiscard');
  check('cancel restores both switches without applying',subscriptionSwitch().checked && !localSwitch().checked && hidden('modelApply'),true);
  check('the subscription and custom models are in their provider cards',
    el('chatSection').contains(el('modelChoices')) && localSwitch().closest('.provider-card').querySelector('.service-manual') !== null, true);
  const googleRow = () => el('googleAccounts').querySelector('.account-row');
  check('Google account switching button is hidden', hidden('googleCreate'), true);
  check('only the default Google account row is shown', el('googleAccounts').children.length, 1);
  check('current Google identity is the native email', googleRow().querySelector('.account-name').textContent, googleAccount.identity.email);
  check('Google name appears with its profile label', googleRow().querySelector('.account-detail').textContent, 'Personal · 默认 Google 账号');
  check('default Google row has no switch button', googleRow().querySelectorAll('button').length, 0);
  await click('accountPrivacy');
  window.dispatchEvent(new Event('focus'));
  await settle();
  check('focus refresh masks Google identity and profile label', /example\.test|Personal|Work/.test(el('googleAccounts').textContent), false);
  check('the active Google row retains its masked alias', el('googleAccounts').querySelector('.current-mark').closest('li').querySelector('.account-name').textContent, 'Google · 1');
  check('custom service address, name and switch tooltip are masked', /127\.0\.0\.1|Local/.test(el('serviceCatalogues').textContent + localSwitch().title), false);
  check('custom service heading and accessible name are masked in the catalogue', el('serviceCatalogues').innerHTML.includes('Local'), false);
  await click(el('serviceCatalogues').querySelector('button'));
  check('service editor masks populated identity fields', ['serviceName','serviceUrl'].every(id => getComputedStyle(el(id)).webkitTextSecurity === 'disc'), true);
  await click('serviceCancel');
  const setFeature = window.go.app.App.SetAccountModels;
  window.go.app.App.SetAccountModels = async () => { throw Error('C:/Users/PrivateIdentity'); };
  await click('modelDisable'); await click('btnMsgLogs');
  const summary = el('logContent').textContent;
  check('error dialog logs only show the safe operation title',summary.includes('应用失败') && !summary.includes('PrivateIdentity'),true);
  let copiedLog;
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text => {copiedLog = text;}}});
  await click('btnCopyLogs');
  check('copy uses exactly the masked log',copiedLog,summary);
  await click('btnMsgOk'); await click('btnCloseLogs');
  delete navigator.clipboard;
  window.go.app.App.SetAccountModels = setFeature;
  await click('navFeatures'); await click('openModels');
  check('reopening keeps the mask', el('accountPrivacy').checked && localStorage.getItem('hideAccountDetails') === 'on', true);
  await click('accountPrivacy');
  check('revealing restores actual addresses', googleRow().textContent.includes(googleAccount.identity.email) && el('serviceCatalogues').textContent.includes('127.0.0.1'), true);
  check('turning off masking restores the original diagnostic',el('logContent').textContent.includes('PrivateIdentity'),true);
  googleAccount.active = true;
  googleAccount.identity = null;
  window.dispatchEvent(new Event('focus'));
  await settle();
  check('signed out account no longer shows the old email', googleRow().querySelector('.account-name').textContent, '默认 Google 账号');
  state.googleAccountManagement = true;
  state.googleIdentityState = 'signed-in';
  state.canSaveGoogleAccount = true;
  state.google = [{...googleAccount, identity:{email:'personal@example.test'}}];
  await click('modelRefresh');
  check('saving the current Google account is available when unsaved', !hidden('googleCreate'), true);
  check('unsaved Google account shows unsaved label', googleRow().querySelector('.account-detail')?.textContent, '未保存');
  check('adding a Google account is available when signed in', !hidden('googleAdd'), true);
  await click('googleCreate');
  check('saving the current account leaves the action available for future reauthorization', actions.includes('google-capture') && !hidden('googleCreate'), true);
  await click('googleCreate');
  check('an existing saved account can be saved again', actions.filter(action => action === 'google-capture').length, 2);
  check('saved Google account clears the unsaved label', googleRow().querySelector('.account-detail'), null);
  await click(googleRow().querySelector('.danger-action'));
  check('removing a Google account explains that Antigravity stays signed in', el('removeDialog').open && el('removeTitle').textContent === '移除 Google 账号' && el('removeMessage').textContent.includes('不会退出 Antigravity'), true);
  await click('removeCancel');
  await click('googleAdd');
  check('adding a Google account confirms restarting Antigravity', el('removeDialog').open && el('removeConfirm').classList.contains('btn-primary'), true);
  await click('removeConfirm');
  check('adding transitions to Antigravity sign-in state and offers rollback with guidance',
    state.googleRecovery?.adding === true && hidden('googleAdd') && !hidden('googleRollback') && el('googleRecoveryMessage').textContent.includes('登录新账号'), true);
  check('adding does not falsely mark providers out of sync while signed out', hidden('modelApply') && !subscriptionSwitch().indeterminate, true);
  check('adding hides the manual save button', hidden('googleCreate'), true);
  await click('navFeatures');
  state.googleIdentityState = 'signed-in';
  state.google.push({id:'work', saved:false, active:true, identity:{email:'work@example.test'}});
  state.googleRecovery.ready = true;
  await settle(1300);
  check('sign-in automatically saves once with the panel closed',
    actions.filter(action => action === 'google-complete-add').length, 1);
  await click('openModels');
  check('automatic capture shows the new account and clears add recovery',
    hidden('googleRecovery') && hidden('modelApply') && !subscriptionSwitch().indeterminate && el('googleAccounts').children.length === 2 && el('googleAccounts').querySelector('.current-mark').closest('li').textContent.includes('work@example.test'), true);
  await click(googleRow().querySelector('button'));
  check('switching back to the original account confirms the restart', el('removeDialog').open, true);
  await click('removeCancel');
  // Switch from personal back to work after capturing.
  state.google.forEach(row => { row.active = row.id === 'desktop'; });
  await click('modelRefresh');
  await click([...el('googleAccounts').querySelectorAll('.account-row')].find(row => row.textContent.includes('work@example.test')).querySelector('button'));
  check('Google switch confirms restart and shared history before proceeding', el('removeDialog').open &&
    el('removeConfirm').textContent === '切换并重启' && el('removeMessage').textContent.includes('共用本地项目和对话记录'), true);
  await click('removeConfirm');
  check('failed launch keeps the active account and offers recovery',
    googleRow().querySelector('.current-mark') !== null && !hidden('googleResume'), true);
  await click('googleResume');
  check('verified restart marks the new account and clears recovery',
    hidden('googleRecovery') && el('googleAccounts').querySelector('.current-mark').closest('li').textContent.includes('work@example.test'), true);
  delete state.googleAccountManagement;
  delete state.googleIdentityState;
  delete state.canSaveGoogleAccount;
  state.google = [googleAccount, {id:'next', label:'Work'}];
  await click('modelRefresh');
  check('subscription models are accessible alongside accounts', hidden('subscriptionModels'), false);
  await click('chatAdd');
  await click('copyLoginLink');
  const chatRows = () => [...el('chatAccounts').querySelectorAll('.account-row')];
  check('both ChatGPT accounts have rows', chatRows().length, 2);
  check('first row names the account', chatRows()[0].querySelector('.account-name').textContent, account.account.email);
  check('failed discovery preserves authorization feedback', chatRows()[0].querySelector('.account-auth').dataset.state, 'connected');
  check('model discovery error is visible', el('modelStatus').textContent.includes('Model list unavailable'), true);
  await click('accountPrivacy');
  check('existing raw diagnostic is masked immediately', el('modelStatus').textContent, '获取模型失败 · 详情已打码');
  check('ChatGPT rows hide addresses and retain authorization status', !el('chatAccounts').textContent.includes('@') && !!chatRows()[0].querySelector('.account-auth'), true);
  await click(chatRows()[0].querySelector('.danger-action'));
  check('confirmation masks both the removed account and its successor', !el('removeMessage').textContent.includes('@') && ['ChatGPT · 1','ChatGPT · 2'].every(name => el('removeMessage').textContent.includes(name)), true);
  await click('removeCancel');
  state.warning = 'Provider warning: one@example.test';
  await click('modelRefresh');
  check('fresh backend warnings stay masked', el('modelStatus').textContent, '详情已打码');
  await click('accountPrivacy');
  check('revealing restores the latest diagnostic', el('modelStatus').textContent, state.warning);
  delete state.warning;
  const reauthorize = chatRows()[0].querySelector('.account-actions button');
  check('reauthorization is directly visible on the current account', reauthorize.textContent === '重新授权' && reauthorize.getClientRects().length > 0, true);
  await click(reauthorize);
  check('reauthorization still opens the sign-in choices', el('loginDialog').open, true);
  const listCalls = actions.filter(action => action === 'list').length;
  await click('openLoginBrowser');
  check('reauthorization does not fetch an already loaded catalogue again', actions.filter(action => action === 'list').length, listCalls);
  check('remove is directly visible on the other account', chatRows()[1].querySelector('.danger-action').getClientRects().length > 0, true);
  await click(chatRows()[1].querySelector('.danger-action'));
  check('removal names the exact account', el('removeMessage').textContent.includes(second.account.email), true);
  await click('removeCancel');
  check('cancel does not revoke the account', actions.includes('logout'), false);
  await click(chatRows()[1].querySelector('.account-line .row-action'));
  check('switch identifies the account receiving history', el('removeMessage').textContent.includes(second.account.email), true);
  await click('removeConfirm');
  check('switch operates on that row', chatRows()[1].querySelector('.current-mark') !== null, true);
  const unavailable = el('serviceCatalogues').querySelector('input[value="old-model"]');
  check('unavailable selection is visible for removal', unavailable.checked, true);
  await click(unavailable);
  const manual = el('serviceCatalogues').querySelector('form');
  manual.querySelector('input').value = 'openai/manual-model';
  await click(manual.querySelector('button'));
  await click(el('serviceCatalogues').querySelector('.service-model-settings'));
  check('old runtime offers to reapply settings', !hidden('settingsUpdateNote') && !hidden('settingsReapply'),true);
  check('old runtime keeps context settings available', el('settingsAdvanced').open && hidden('settingsDisplay'),true);
  check('old runtime hides custom executor checkbox and shows a reapply hint',
    hidden('customExecutorRow') && !hidden('customExecutorUpdateNote'), true);
  await click('settingsReapply');
  check('updated runtime replaces the reapply hint with the custom executor checkbox',
    hidden('customExecutorUpdateNote') && !hidden('customExecutorRow') && el('customExecutor').disabled && !el('customExecutor').checked, true);
  await click(el('serviceCatalogues').querySelector('input[value="custom-id"]'));
  await click(el('serviceCatalogues').querySelector('.service-model-settings'));
  const editRows = () => [...el('settingsRows').children];
  const providerChoice = row => row.querySelector('select').value;
  const bulk = value => el('settingsBulkProvider').querySelector('button[value="' + value + '"]');
  check('reapplying opens the entire catalogue for editing',hidden('settingsUpdateNote') && editRows().length === 2,true);
  const [firstModel, otherModel] = editRows();
  check('legacy defaults appear as Show or Hide',editRows().map(providerChoice).join(','),'true,false');
  check('per-model provider menu has only two choices',firstModel.querySelector('select').options.length,2);
  check('the all-model toolbar names its scope',bulk('true').textContent + '/' + bulk('false').textContent,'全部显示/全部隐藏');
  check('the empty name field previews the default model name',firstModel.querySelector('input').placeholder,'manual-model');
  firstModel.querySelector('input').value = 'My model';
  otherModel.querySelector('input').value = 'Second name';
  bulk('true').click();
  check('a single bulk action updates every model', editRows().map(providerChoice).join(','),'true,true');
  el('settingsScope').value = 'selected';
  el('settingsScope').dispatchEvent(new Event('change'));
  check('the selected-model toolbar names its scope',bulk('true').textContent + '/' + bulk('false').textContent,'显示所选/隐藏所选');
  bulk('false').click();
  check('selected scope changes only the checked model', otherModel.classList.contains('hidden') && editRows().map(providerChoice).join(',') === 'false,true',true);
  el('settingsResetNames').click();
  check('restoring default names respects the same scope',editRows().map(row => row.querySelector('input').value).join(','),',Second name');
  firstModel.querySelector('input').value = 'My model';
  el('settingsAdvanced').open = true;
  check('per-model editor shows automatic window',el('contextWindow').placeholder.includes('8192'),true);
  el('contextWindow').value = '4096';
  const beforeSettings = actions.length;
  await click(el('modelSettingsForm').querySelector('[type=submit]'));
  check('one save sends all edits without restarting',actions.slice(beforeSettings).join(','),'service-model-settings');
  check('manual window saved for the chosen model',state.customServices[0].models[0].overrideContext,4096);
  check('model settings save the alias and provider choice',JSON.stringify([state.customServices[0].models[0].alias,state.customServices[0].models[0].showProvider]),JSON.stringify(['My model',false]));
  check('the other model was saved even after filtering it out',state.customServices[0].models[1].alias + '/' + state.customServices[0].models[1].showProvider,'Second name/true');
  await click(el('serviceCatalogues').querySelector('input[value="custom-id"]'));
  const renamed = el('serviceCatalogues').querySelector('.model-chip');
  check('the setup window shows the friendly name',renamed.textContent.includes('My model'),true);
  check('the original model ID is visible in the tooltip',renamed.title,'openai/manual-model');
  const language = el('setupLanguage');
  language.value = 'en';
  language.dispatchEvent(new Event('change'));
  const runToolTest = async () => {
    el('serviceCatalogues').querySelector('.service-model-settings').click();
    check('the editor loads the saved alias and provider choice',editRows()[0].querySelector('input').value + '/' + providerChoice(editRows()[0]),'My model/false');
    el('settingsAdvanced').open = true;
    el('settingsTest').click();
    await Promise.resolve();
    return el('modelStatus').textContent;
  };
  check('custom tool test details use the setup language',
    await runToolTest(), 'Chat passed · Tool test failed · The model did not call the test tool.');
  toolTestDiagnostic = undefined;
  check('custom tool test details remain visible for an older runtime',
    await runToolTest(), 'Chat passed · Tool test failed · 模型未调用测试工具。');
  language.value = 'zh-CN';
  language.dispatchEvent(new Event('change'));
  check('test selected button is disabled before any custom model is checked', el('serviceCatalogues').querySelector('.service-test-selected').disabled, true);
  await click(el('serviceCatalogues').querySelector('.model-chip input'));
  check('test selected button enables when a custom model is checked', el('serviceCatalogues').querySelector('.service-test-selected').disabled, false);
  await click(el('serviceCatalogues').querySelector('.service-test-selected'));
  check('test selected reports per-model results below the form',
    el('serviceCatalogues').querySelector('.service-test-results').textContent.includes('聊天通过 · 工具调用失败') &&
    el('serviceCatalogues').querySelector('.service-test-detail').textContent.includes('模型未调用测试工具'), true);
  let copiedTestSummary = '';
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => { copiedTestSummary = text; } } });
  await click(el('serviceCatalogues').querySelector('.service-test-copy'));
  delete navigator.clipboard;
  check('copy redacted summary includes protocol and failure stage without exposing URL',
    copiedTestSummary.includes('Protocol: Chat Completions') &&
    copiedTestSummary.includes('chat_ok_tool_failed') &&
    !copiedTestSummary.includes('127.0.0.1'), true);
  await click(el('serviceCatalogues').querySelector('.service-test-clear'));
  check('clearing test results removes the summary panel', el('serviceCatalogues').querySelector('.service-test-results'), null);
  state.canCancelServiceTest = true;
  await click('modelRefresh');
  stalledTest = {};
  const beforeCancel = actions.length;
  await click(el('serviceCatalogues').querySelector('.service-test-selected'));
  check('cancel is available while waiting for a model response', hidden('cancelLogin'), false);
  await click('cancelLogin');
  check('cancel ends the active test and records skipped without a failure',
    actions.slice(beforeCancel).join(',') === 'service-test,service-cancel-test' && hidden('cancelLogin') &&
    el('serviceCatalogues').querySelector('.service-test-status').dataset.state === 'skipped', true);
  stalledTest = null;
  await click(el('serviceCatalogues').querySelector('.service-test-head button'));
  check('subscription catalogue is available inline', el('modelChoices').children.length, 8);
  check('model choices wrap without their own scroll area', getComputedStyle(el('modelChoices')).flexWrap + '/' + getComputedStyle(el('modelChoices')).overflowY,'wrap/visible');
  check('custom model choices share the wrapping layout',getComputedStyle(el('serviceCatalogues').querySelector('.model-chips')).flexWrap,'wrap');
  const filter = el('modelFilter');
  const entry = el('serviceCatalogues').querySelector('.service-manual input');
  check('manual entry starts collapsed', entry.form.classList.contains('hidden'), true);
  await click(el('serviceCatalogues').querySelector('.service-manual-toggle'));
  check('manual entry opens on demand', entry.form.classList.contains('hidden'), false);
  entry.value = 'unfinished-model';
  filter.value = 'MODEL-6'; filter.dispatchEvent(new Event('input'));
  check('subscription search leaves custom input intact', entry.isConnected && entry.value === 'unfinished-model', true);
  check('search filters the individual model rows', el('modelChoices').children.length, 1);
  check('single result hides bulk operations', hidden('subscriptionBulk'), true);
  await click(el('modelChoices').querySelector('input'));
  check('selection keeps earlier model hidden by filter and selected custom model', el('pendingModel').textContent.includes('3'), true);
  check('choosing alone does not apply', actions.includes('select-models'), false);
  await click('executor');
  await click('customExecutor');
  check('enabling custom executor warns when a selected custom model has a small context window',
    !hidden('customExecutorContextNote'), true);
  await click('modelList');
  check('refresh keeps unfinished custom input', el('serviceCatalogues').querySelector('.service-manual input').value, 'unfinished-model');
  el('serviceCatalogues').querySelector('.service-manual input').value = '';
  check('refresh preserves both pending executor choices', el('executor').checked && el('customExecutor').checked, true);
  check('first model selected marks the new provider as pending',localSwitch().checked && el('serviceCatalogues').textContent.includes('待启用'),true);
  await click(localSwitch());
  check('turning off the custom service disables custom executor while preserving its pending check',
    el('customExecutor').disabled && el('customExecutor').checked && hidden('customExecutorContextNote'), true);
  await click('modelSave');
  check('old process cannot confirm applied models', el('modelStatus').textContent.includes('已应用模型'), false);
  await settle(1500);
  check('both models persisted in one operation', state.selectedModels.join(','), 'test-model-1,test-model-6');
  check('manual custom model shares the same apply operation',state.selectedCustom.join(','),'custom-id');
  check('batch apply sends one restart-capable operation', actions.filter(a => a === 'select-models' || a === 'restart').length, 1);
  check('the refreshed executor choices were applied independently',
    state.executor === true && state.runningExecutor === true && state.customExecutor === true && state.runningCustomExecutor === false, true);
  check('turning off a custom service preserves its model selection and keeps subscription models running',
    JSON.stringify([state.disabledProviders,state.runningModels]), JSON.stringify([['local'],['test-model-1','test-model-6']]));
  check('catalog restored after restart', el('modelChoices').children.length, 8);
  check('both applied models stay checked', el('modelChoices').querySelectorAll(':checked').length, 2);
  check('no redundant apply action for the current model', hidden('modelApply'), true);
  filter.value = 'xyz'; filter.dispatchEvent(new Event('input'));
  check('empty search explains itself', hidden('modelEmpty'), false);
  await click(localSwitch());
  await click(subscriptionSwitch());
  await click('modelSave');
  await settle(1200);
  check('disabling the subscription keeps the account, executor preference and models',
    subscriptionSwitch().checked === false && state.accounts.length === 2 && state.executor && !state.runningExecutor && state.selectedModels.length === 2,true);
  check('custom model and its executor preference are restored independently',
    state.runningModels.join(',') === 'custom:custom-id' && state.customExecutor && state.runningCustomExecutor, true);
  check('the active provider no longer has a pending label',localSwitch().checked && !el('serviceCatalogues').textContent.includes('待启用'),true);
  state.runningCustomExecutor = false;
  await click('modelRefresh');
  check('custom executor mismatch does not duplicate not-yet-applied onto the custom service row',
    !el('serviceCatalogues').textContent.includes('尚未生效') && !hidden('modelApply') && el('modelSave').textContent === '重试并重启', true);
  check('custom executor row displays the single not-yet-applied badge',
    el('customExecutorStatus').textContent === '尚未生效', true);
  state.runningCustomExecutor = true;
  state.runningModels = []; state.catalogueError = 'registration failed';
  await click('navFeatures'); await click('openModels');
  check('saved but missing models show an unconfirmed switch',localSwitch().indeterminate && el('serviceCatalogues').textContent.includes('尚未生效'),true);
  check('saved selections can be retried without another edit',!hidden('modelApply') && !el('modelSave').disabled && el('modelSave').textContent === '重试并重启',true);
  await click('modelSave'); await settle(1200);
  check('retry registers the saved model and clears the mismatch',state.runningModels.includes('custom:custom-id') && !localSwitch().indeterminate && hidden('modelApply'),true);
  state.customServices[0].models.push({id:'draft-only',model:'second-model'});
  await click('modelRefresh');
  await click(el('serviceCatalogues').querySelector('input[value="draft-only"]'));
  await click(localSwitch());
  const beforeRemoval = actions.length;
  await click(el('serviceCatalogues').querySelector('.danger-action'));
  check('service removal skips the confirmation dialog',el('removeDialog').open,false);
  check('removal does not submit other settings or restart',actions.slice(beforeRemoval).join(','),'service-remove');
  check('both saved and draft models of the removed service disappear',
    !localSwitch() && !el('serviceCatalogues').querySelector('input'),true);
  check('removing the last running custom executor keeps the retry available',
    !state.customExecutor && state.runningCustomExecutor &&
    !hidden('modelApply') && !el('modelSave').disabled && el('modelSave').textContent === '重试并重启',true);
  await click('modelSave');
  await settle(1200);
  check('retry clears the running custom executor and its model',
    !state.runningCustomExecutor && !state.runningModels.includes('custom:custom-id') && hidden('modelApply'),true);
  await click('addService');
  check('quick presets are visible when adding a custom service', !hidden('servicePresets'), true);
  check('Anthropic Messages protocol option exists', Boolean(el('serviceProtocol').querySelector('option[value="anthropic"]')), true);
  await click(el('servicePresetChips').querySelector('[data-preset="anthropic"]'));
  check('clicking Anthropic preset fills name, base URL and anthropic protocol',
    el('serviceName').value === 'Anthropic' && el('serviceUrl').value === 'https://api.anthropic.com/v1' && el('serviceProtocol').value === 'anthropic', true);
  detectedLocalServices = [];
  await click('serviceDetectLocal');
  check('empty local scan shows concise not-found notice',
    !hidden('serviceLocalNote') && el('serviceLocalNote').textContent.includes('Ollama / LM Studio / llama.cpp'), true);
  detectedLocalServices = [
    {id:'ollama', name:'Ollama', baseUrl:'http://127.0.0.1:11434/v1', protocol:'chat', models:['qwen3:8b', 'llama3.2']},
    {id:'lmstudio', name:'LM Studio', baseUrl:'http://127.0.0.1:1234/v1', protocol:'chat', models:['gemma-3']},
  ];
  await click('serviceDetectLocal');
  const ollamaChip = el('serviceLocalChips').querySelector('[data-local-service="ollama"]');
  check('local scan displays detected services as clickable chips with model counts',
    ollamaChip?.textContent === 'Ollama (2)' && el('serviceLocalChips').textContent.includes('LM Studio (1)'), true);
  el('serviceKey').value = 'sk-should-clear';
  await click(ollamaChip);
  check('clicking detected local chip prefills name, URL, chat protocol and clears API key',
    el('serviceName').value === 'Ollama' && el('serviceUrl').value === 'http://127.0.0.1:11434/v1' && el('serviceProtocol').value === 'chat' && el('serviceKey').value === '', true);
  await click(el('servicePresetChips').querySelector('[data-preset="deepseek"]'));
  check('clicking DeepSeek preset fills name, base URL and protocol',
    el('serviceName').value === 'DeepSeek' && el('serviceUrl').value === 'https://api.deepseek.com/v1' && el('serviceProtocol').value === 'chat', true);
  el('serviceName').value = 'Local'; el('serviceUrl').value = 'http://127.0.0.1:3425/v1';
  await click(el('serviceForm').querySelector('[type="submit"]'));
  check('recreating the same service leaves it off without a restart or a pending change',!localSwitch().checked && hidden('modelApply') && actions.at(-1) === 'service-save',true);
  await click('addService');
  await click(el('servicePresetChips').querySelector('[data-preset="anthropic"]'));
  await click(el('serviceForm').querySelector('[type="submit"]'));
  const anthropicCard = [...el('serviceCatalogues').querySelectorAll('.provider-card')].find(card => card.textContent.includes('Anthropic Messages'));
  check('Anthropic custom service card displays protocol badge and default model placeholder',
    Boolean(anthropicCard) && anthropicCard.querySelector('.protocol-badge')?.textContent === 'Anthropic Messages' &&
    anthropicCard.querySelector('.service-manual input')?.placeholder === 'claude-sonnet-4-6', true);
  await click(el('serviceCatalogues').querySelector('button'));
  check('quick presets stay hidden while editing an existing service', hidden('servicePresets'), true);
  await click('serviceCancel');

  // Dedicated Model Routing tab tests
  await click('scanLocalServices');
  check('scan local button opens service dialog and triggers scan immediately',
    el('serviceDialog').open && actions.at(-1) === 'service-detect-local', true);
  await click('serviceCancel');

  state.disabledProviders = ['anthropic-svc'];
  state.selectedModels = ['test-model-1', 'test-model-6'];
  state.runningModels = ['test-model-1'];
  delete state.nativeModels;
  state.customServices = [{
    id: 'anthropic-svc',
    name: 'Anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    protocol: 'anthropic',
    models: [{id: 'claude-1', model: 'claude-sonnet-4-6', displayName: 'Claude Sonnet 4.6'}],
  }];
  state.selectedCustom = ['claude-1'];
  await click('navRouting');
  checkTitleHelp('保存即生效');
  check('routing tab switches modelsPanel into dedicated routing mode and shows reapply hint before nativeModels arrive',
    el('modelsPanel').dataset.mode === 'routing' && el('modelsTitle').textContent === '模型调度' &&
    !hidden('routingNativeHint') && !hidden('routingNativeReapply') &&
    el('routingNavBadge').textContent === '', true);

  state.nativeModels = [{id: 'gemini-4-argon', label: 'Gemini 4 Argon'}];
  await click('modelRefresh');
  check('routing page shows both cards expanded in paused state by default, collapses empty per-model rules and activity card, hides native hint, and includes chat-disabled custom models',
    hidden('routingNativeHint') && !el('routingFallbackEnabled').checked &&
    !hidden('routingFallbackControls') && el('routingFallbackControls').classList.contains('is-paused') &&
    !el('routingSmartEnabled').checked &&
    !hidden('routingSmartControls') && el('routingSmartControls').classList.contains('is-paused') &&
    !el('routingRulesBlock').open && hidden('routingRulesCount') &&
    el('routingActivityGroup').classList.contains('is-compact') && hidden('routingActivityBody') &&
    hidden('routingFallbackWarn') && hidden('routingSmartWarn') && hidden('routingFooter') &&
    !el('routingFallbackSelect').textContent.includes('Gemini 3 Flash') &&
    el('routingFallbackSelect').textContent.includes('Claude Sonnet 4.6'), true);
  await click('routingFallbackEnabled');
  check('enabling fallback clears paused state and shows empty-target warning and single footer pending indicator',
    !el('routingFallbackControls').classList.contains('is-paused') && !hidden('routingRotateRow') && !hidden('routingFallbackWarn') &&
    !hidden('routingFooter') && !el('routingSave').disabled && el('routingFeedback').textContent === '有未保存更改', true);
  await click('routingRotateChatGPT');
  check('enabling ChatGPT rotation clears the empty-target warning', hidden('routingFallbackWarn'), true);
  const pickFallback = val => {
    el('routingFallbackSelect').value = val;
    el('routingFallbackSelect').dispatchEvent(new Event('change'));
  };
  pickFallback('native:gemini-4-argon');
  pickFallback('chatgpt:test-model-1');
  pickFallback('custom:claude-1');
  const chainTargets = () => [...el('routingFallbackList').querySelectorAll('.routing-chain-item')].map(li => li.dataset.target);
  check('selecting fallback targets adds them immediately in order and resets placeholder',
    chainTargets().join(',') === 'native:gemini-4-argon,chatgpt:test-model-1,custom:claude-1' &&
    el('routingFallbackSelect').value === '', true);
  await click(el('routingFallbackList').children[1].querySelector('.routing-move-up'));
  check('moving a fallback target up reorders the chain', chainTargets().join(','), 'chatgpt:test-model-1,native:gemini-4-argon,custom:claude-1');
  await click(el('routingFallbackList').children[0].querySelector('.routing-move-down'));
  check('moving a fallback target down reorders the chain', chainTargets().join(','), 'native:gemini-4-argon,chatgpt:test-model-1,custom:claude-1');
  await click(el('routingFallbackList').children[1].querySelector('.routing-remove'));
  check('removing a fallback target updates the chain', chainTargets().join(','), 'native:gemini-4-argon,custom:claude-1');
  await click('accountPrivacy');
  check('privacy masking hides custom service and model names in routing chain',
    !/Anthropic|Claude Sonnet/.test(el('routingSection').textContent), true);
  await click('accountPrivacy');
  await click('routingSave');
  check('saving fallback chain calls routing-save with normalized payload, lights nav badge, and shows immediate feedback',
    actions.at(-1) === 'routing-save' &&
    lastRoutingSave.fallbackEnabled === true &&
    lastRoutingSave.rotateChatGPTAccounts === true &&
    lastRoutingSave.fallbackChain.join(',') === 'native:gemini-4-argon,custom:claude-1' &&
    hidden('routingSave') && !hidden('routingFooter') &&
    el('routingNavBadge').textContent === '已开启' &&
    el('routingFeedback').textContent.includes('即时生效'), true);

  // Per-model fallback rule UI + save
  el('routingRuleAddSelect').value = 'native:gemini-4-argon';
  el('routingRuleAddSelect').dispatchEvent(new Event('change'));
  const ruleRow = el('routingRulesList').querySelector('.routing-rule-row[data-match="native:gemini-4-argon"]');
  check('selecting a primary model creates a per-model fallback rule row, opens disclosure, and shows rule count',
    Boolean(ruleRow) && el('routingRulesBlock').open && !hidden('routingRulesCount') && el('routingRulesCount').textContent === '1', true);
  const rulePick = ruleRow.querySelector('.routing-rule-add-select');
  rulePick.value = 'custom:claude-1';
  rulePick.dispatchEvent(new Event('change'));
  await click('routingSave');
  check('per-model fallback rule persists cleanly via routing-save',
    Array.isArray(lastRoutingSave.fallbackRules) &&
    lastRoutingSave.fallbackRules.length === 1 &&
    lastRoutingSave.fallbackRules[0].match === 'native:gemini-4-argon' &&
    lastRoutingSave.fallbackRules[0].chain.join(',') === 'custom:claude-1', true);

  // Live routing activity, cooldown pills, clear action, and privacy masking
  state.routingStats = {
    fallbackCount: 2,
    smartRouteCount: 5,
    cooldownSkipCount: 1,
    cooldowns: [{ id: 'native:gemini-4-argon', key: 'native:gemini-4-argon', label: 'Gemini 4 Argon', reason: 'HTTP 429', remainingMs: 85000 }],
    recent: [
      { time: Date.now(), type: 'fallback', fromKey: 'native:gemini-4-argon', fromLabel: 'Gemini 4 Argon', toKey: 'custom:claude-1', toLabel: 'Claude Sonnet 4.6', reason: 'HTTP 429' },
      { time: Date.now(), type: 'smart-route', subtask: 'research', toKey: 'custom:claude-1', toLabel: 'Claude Sonnet 4.6', reason: 'research' },
    ],
  };
  await click('modelRefresh');
  check('routing activity expands from compact mode and displays counts, cooldown pill, and recent events',
    !el('routingActivityGroup').classList.contains('is-compact') && !hidden('routingActivityBody') &&
    el('routingActivitySummary').textContent.includes('2') &&
    el('routingActivitySummary').textContent.includes('5') &&
    !hidden('routingCooldowns') && !hidden('routingClearCooldowns') &&
    el('routingRecentList').children.length === 2 && hidden('routingRecentEmpty'), true);
  await click('accountPrivacy');
  check('privacy mode masks custom names in routing activity log',
    !/Anthropic|Claude Sonnet/.test(el('routingActivityGroup').textContent), true);
  await click('accountPrivacy');
  await click('routingClearCooldowns');
  check('clear cooldowns calls routing-clear-cooldowns and hides cooldown strip',
    actions.at(-1) === 'routing-clear-cooldowns' && hidden('routingCooldowns') && hidden('routingClearCooldowns'), true);

  // Picking a first smart-routing model while paused auto-enables smart routing cleanly.
  el('routingResearchRoute').value = 'native:gemini-4-argon';
  el('routingResearchRoute').dispatchEvent(new Event('change'));
  check('picking the first smart-routing target auto-enables the switch and clears paused styling',
    el('routingSmartEnabled').checked && !el('routingSmartControls').classList.contains('is-paused') &&
    hidden('routingSmartWarn') && !el('routingSave').disabled && !hidden('routingDiscard'), true);
  await click('openModels');
  await click(subscriptionSwitch());
  await click('navGoogle');
  check('account tabs share drafts and Google names the refresh action',
    !hidden('modelsPendingDot') && !hidden('routingPendingDot') && !el('unsavedModal').open &&
    el('modelRefresh').textContent.trim() === '刷新全部额度', true);
  await click('navFeatures');
  check('leaving Google names both drafts', el('unsavedModal').open &&
    el('unsavedPages').textContent === '供应商和模型 · 模型调度', true);
  await click('btnUnsavedStay');
  await click('openModels');
  await click('modelDiscard');
  await click('navRouting');
  await click('navFeatures');
  check('routing-only prompt names routing', el('unsavedPages').textContent, '模型调度');
  await click('btnUnsavedStay');
  await click('routingDiscard');
  check('discard restores applied smart routing state',
    !el('routingSmartEnabled').checked && el('routingSmartControls').classList.contains('is-paused') && hidden('routingFooter'), true);
  await click('routingSmartEnabled');
  check('enabling smart routing without targets shows empty-target warning', !hidden('routingSmartWarn'), true);
  el('routingResearchRoute').value = 'native:gemini-4-argon';
  el('routingResearchRoute').dispatchEvent(new Event('change'));
  el('routingAuxiliaryRoute').value = 'custom:claude-1';
  el('routingAuxiliaryRoute').dispatchEvent(new Event('change'));
  check('selecting both subtask targets clears warning', hidden('routingSmartWarn'), true);
  state.runningModels = [];
  state.bridgeReady = false;
  await click('routingSave');
  check('saving smart routing persists routes, shows warn restart nav badge, and surfaces bridge activation banner when bridge is not ready',
    lastRoutingSave.smartRoutingEnabled === true &&
    lastRoutingSave.researchRoute === 'native:gemini-4-argon' &&
    lastRoutingSave.auxiliaryRoute === 'custom:claude-1' &&
    hidden('routingSave') &&
    el('routingNavBadge').textContent === '待重启' &&
    el('routingNavBadge').dataset.state === 'warn' &&
    !hidden('routingNativeHint') && !hidden('routingActivateBridge') &&
    el('routingFeedback').textContent.includes('重启 Antigravity'), true);
  await click('routingActivateBridge');
  await settle(650);
  check('clicking activate bridge restarts via routing-restart, switches badge to active, and hides the pending-bridge banner',
    actions.includes('routing-restart') &&
    state.bridgeReady === true &&
    hidden('routingNativeHint') &&
    el('routingNavBadge').textContent === '已开启' &&
    el('routingNavBadge').dataset.state === 'on', true);
  el('routingAuxiliaryRoute').value = '';
  el('routingAuxiliaryRoute').dispatchEvent(new Event('change'));
  await click('routingSave');
  check('native-only routing with bridgeReady true shows immediate activation feedback even with no external runningModels',
    lastRoutingSave.auxiliaryRoute === '' &&
    hidden('routingSave') &&
    el('routingFeedback').textContent.includes('即时生效'), true);
  delete state.bridgeReady;
  await click('openModels');
  check('switching back to providers tab keeps routing nav badge active',
    el('modelsPanel').dataset.mode === 'providers' && el('routingNavBadge').textContent === '已开启', true);
  await click('navFeatures');
  await click('openModels');
  check('reopening providers expands enabled providers and collapses disabled ones by default',
    el('subscriptionModels').open === true &&
    el('serviceCatalogues').querySelector('details').open === false, true);
  installation.CurrentLanguage = 'en';
  language.value = 'ja';
  language.dispatchEvent(new Event('change'));
  const accountAction = window.go.app.App.ModelAccountAction;
  window.go.app.App.ModelAccountAction = async (target, action, value) => {
    if (action === 'list') throw Error('regravity:diagnostic:' + JSON.stringify({
      message:'Your ChatGPT sign-in expired. Sign in again.',
      diagnostic:{key:'expired', detail:'HTTP 401'}
    }));
    return accountAction(target, action, value);
  };
  await click('modelList');
  check('an English runtime error is rendered in the setup language',
    el('modelStatus').textContent.includes('ChatGPT のログイン期限が切れました。再度ログインしてください。 (HTTP 401)'), true);
  window.go.app.App.ModelAccountAction = accountAction;
  await click('modelDisable');
  check('disabling hides management controls', hidden('modelFields'), true);
  await click('navFeatures');
  check('back returns to setup', el('openModels').getAttribute('aria-expanded'), 'false');
});
