const detected = 'C:/Detected/Antigravity';
const selected = 'D:/Portable/Antigravity';
const updatedDir = 'E:/Updated/Antigravity';
const updatedSupportedDir = 'F:/UpdatedSupported/Antigravity';
const applyCalls = [];
const setModelCalls = [];
let activeDir = '';
let activeStatus = null;
const status = (dir, version, extra = {}) => ({
  AppDir: dir, AppVersion: version, CurrentLanguage: 'en',
  SessionMetrics: false, EffortSlider: false, FloatingHud: false, MessagePins: false,
  AccountModels: false, AccountModelsSupported: false, CleanBackupStatus: 'valid',
  ...extra,
});
let finishDetection;
let chooseDirectory;
window.go = {app: {App: {
  GetVersion: async () => 'test',
  UpdateWindowReady: () => {},
  GetStatus: () => activeStatus ? Promise.resolve({...activeStatus}) : new Promise(resolve => { finishDetection = resolve; }),
  GetLocales: async () => [
    {code:'en', name:'English', coverage:100},
    {code:'zh-CN', name:'简体中文', coverage:100},
  ],
  SelectAppDir: () => new Promise(resolve => { chooseDirectory = resolve; }),
  SetAppDir: async path => {
    activeDir = path;
    if (path === updatedDir) {
      activeStatus = status(path, '2.41.0', {
        CleanBackupStatus: 'version-mismatch',
        StateIsStale: true,
        AccountModelsSupported: false,
        PreviousSetup: {
          Language: 'zh-CN',
          AppVersion: '2.40.0',
          SessionMetrics: true,
          EffortSlider: false,
          FloatingHud: true,
          MessagePins: true,
          CursorStyle: 'prism',
          AccountModels: true,
          HasFeatures: true,
        },
      });
    } else if (path === updatedSupportedDir) {
      activeStatus = status(path, '2.41.1', {
        CleanBackupStatus: 'version-mismatch',
        StateIsStale: true,
        AccountModelsSupported: true,
        PreviousSetup: {
          Language: 'zh-CN',
          AppVersion: '2.40.1',
          SessionMetrics: true,
          EffortSlider: true,
          FloatingHud: true,
          MessagePins: true,
          CursorStyle: 'prism',
          AccountModels: true,
          HasFeatures: true,
        },
      });
    } else {
      activeStatus = status(path, '2.35.1', { AccountModelsSupported: true });
    }
    return {...activeStatus};
  },
  ApplyCustomization: async (locale, metrics, slider, hud, pins, accountModels, confirmed, force, cursor) => {
    applyCalls.push({locale, metrics, slider, hud, pins, accountModels, confirmed, force, cursor});
    activeStatus = {
      ...activeStatus,
      CurrentLanguage: locale,
      LocaleName: locale === 'zh-CN' ? '简体中文' : 'English',
      SessionMetrics: metrics,
      EffortSlider: slider,
      FloatingHud: hud,
      MessagePins: pins,
      CursorStyle: cursor,
      AccountModels: accountModels,
      StateIsStale: false,
    };
    return {LocaleName: activeStatus.LocaleName, Relaunched: true};
  },
  SetAccountModels: async (target, enabled, force) => {
    setModelCalls.push({target, enabled, force});
    activeStatus = { ...activeStatus, AccountModels: enabled };
    return {Relaunched: true};
  },
  ModelAccountAction: async () => ({offline: true}),
}}};

verify(async () => {
  const path = document.getElementById('appPathDisplay');
  const picker = document.getElementById('btnChangePath');
  await settle(200);
  check('initial detection is pending', typeof finishDetection, 'function');
  picker.click();
  check('the picker disables competing path changes', picker.disabled, true);
  chooseDirectory(selected);
  await settle();
  check('the window shows the selected path', path.textContent, selected);
  finishDetection(status(detected, '2.34.0'));
  await settle();
  check('the late detection does not replace the path', path.textContent, selected);
  check('the late detection does not replace the version', document.getElementById('appVersion').textContent, 'v2.35.1');

  // Switch to an installation whose Antigravity build just updated and wiped customizations.
  picker.click();
  chooseDirectory(updatedDir);
  await settle();
  const box = document.getElementById('updateRecoveryBox');
  const loadBtn = document.getElementById('btnLoadPreviousSetup');
  check('post-update recovery box is visible', box.classList.contains('hidden'), false);
  check('recovery title includes version transition',
    document.getElementById('updateRecoveryTitle').textContent.includes('v2.40.0 → v2.41.0'), true);
  check('recovery detail lists restorable features and unsupported providers note',
    document.getElementById('updateRecoveryDetail').textContent.includes('简体中文') &&
    document.getElementById('updateRecoveryDetail').textContent.includes('暂未适配'), true);
  check('expected clean backup version mismatch is not duplicated in raw statusDesc',
    document.getElementById('statusDesc').textContent, '');

  loadBtn.click();
  await settle();
  check('loading previous setup selects saved language', document.getElementById('changeSummary').textContent.startsWith('跟随 Antigravity → 简体中文'), true);
  check('loading previous setup turns on saved metrics', document.getElementById('sessionMetrics').checked, true);
  check('loading previous setup turns on saved HUD', document.getElementById('floatingHud').checked, true);
  check('loading previous setup turns on saved message pins', document.getElementById('messagePins').checked, true);
  check('loading previous setup keeps unsaved slider off', document.getElementById('effortSlider').checked, false);
  check('load button marks loaded state once applied to pending selection', loadBtn.disabled, true);
  check('account models switch is disabled when unsupported on updated build',
    document.getElementById('accountModelsFeature').disabled &&
    document.getElementById('accountModelsFeatureDetail').textContent === '暂未适配此版本', true);

  // Switch to a supported updated install: 1-click Restore & apply includes AccountModels in a single ApplyCustomization call.
  picker.click();
  chooseDirectory(updatedSupportedDir);
  await settle();
  check('supported recovery detail includes Accounts & external models',
    document.getElementById('updateRecoveryDetail').textContent.includes('账号与外部模型'), true);
  document.getElementById('btnApplyPreviousSetup').click();
  await settle();
  check('one-click restore applies language, all features, and account models in a single restart',
    applyCalls.length === 1 &&
    applyCalls[0].locale === 'zh-CN' &&
    applyCalls[0].metrics === true &&
    applyCalls[0].slider === true &&
    applyCalls[0].hud === true &&
    applyCalls[0].pins === true && applyCalls[0].cursor === 'prism' &&
    applyCalls[0].accountModels === true &&
    setModelCalls.length === 0 &&
    box.classList.contains('hidden'), true);

  // Switch back to fresh supported install: Enable all + gate button merges pending changes into one restart.
  picker.click();
  chooseDirectory(selected);
  await settle();
  document.getElementById('navFeatures').click();
  await settle();
  const toggleAllBtn = document.getElementById('btnToggleAllClientFeatures');
  check('toggle-all button starts as Enable all on clean supported install',
    !toggleAllBtn.classList.contains('hidden') && toggleAllBtn.textContent === '全部开启', true);
  toggleAllBtn.click();
  await settle();
  check('Enable all turns on all client enhancement switches and flips label to Disable all',
    document.getElementById('sessionMetrics').checked &&
    document.getElementById('effortSlider').checked &&
    document.getElementById('floatingHud').checked &&
    document.getElementById('messagePins').checked &&
    document.getElementById('cursorButton').value === '' &&
    document.getElementById('translationLocale').value === 'en' &&
    document.getElementById('accountModelsFeature').checked &&
    toggleAllBtn.textContent === '全部关闭', true);
  document.getElementById('cursorButton').click();
  document.getElementById('cursorChoices').lastElementChild.click();
  // Turn accountModels back off so gate button can test unified single-restart apply with pending features.
  document.getElementById('accountModelsFeature').click();
  await settle();
  document.getElementById('navGoogle').click();
  await settle();
  check('gate card notes that enabling merges with pending language/feature changes',
    !document.getElementById('gatePendingNote').classList.contains('hidden'), true);
  document.getElementById('modelEnable').click();
  await settle();
  check('clicking Enable on gate with pending feature changes uses unified ApplyCustomization once instead of SetAccountModels',
    applyCalls.length === 2 &&
    applyCalls[1].metrics === true &&
    applyCalls[1].slider === true &&
    applyCalls[1].hud === true &&
    applyCalls[1].pins === true && applyCalls[1].cursor === 'orbit' &&
    applyCalls[1].accountModels === true &&
    setModelCalls.length === 0, true);
});
