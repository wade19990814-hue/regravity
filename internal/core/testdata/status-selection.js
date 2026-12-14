const detected = 'C:/Detected/Antigravity';
const selected = 'D:/Portable/Antigravity';
const updatedDir = 'E:/Updated/Antigravity';
const status = (dir, version, extra = {}) => ({
  AppDir: dir, AppVersion: version, CurrentLanguage: 'en',
  SessionMetrics: false, EffortSlider: false, FloatingHud: false,
  AccountModels: false, AccountModelsSupported: false, CleanBackupStatus: 'valid',
  ...extra,
});
let finishDetection;
let chooseDirectory;
window.go = {app: {App: {
  GetVersion: async () => 'test',
  UpdateWindowReady: () => {},
  GetStatus: () => new Promise(resolve => { finishDetection = resolve; }),
  GetLocales: async () => [
    {code:'en', name:'English', coverage:100},
    {code:'zh-CN', name:'简体中文', coverage:100},
  ],
  SelectAppDir: () => new Promise(resolve => { chooseDirectory = resolve; }),
  SetAppDir: async path => path === updatedDir
    ? status(path, '2.41.0', {
        CleanBackupStatus: 'version-mismatch',
        StateIsStale: true,
        AccountModelsSupported: false,
        PreviousSetup: {
          Language: 'zh-CN',
          AppVersion: '2.40.0',
          SessionMetrics: true,
          EffortSlider: false,
          FloatingHud: true,
          AccountModels: true,
          HasFeatures: true,
        },
      })
    : status(path, '2.35.1'),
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
  check('loading previous setup selects saved language', document.getElementById('pendingLanguage').textContent, 'English → 简体中文');
  check('loading previous setup turns on saved metrics', document.getElementById('sessionMetrics').checked, true);
  check('loading previous setup turns on saved HUD', document.getElementById('floatingHud').checked, true);
  check('loading previous setup keeps unsaved slider off', document.getElementById('effortSlider').checked, false);
  check('load button marks loaded state once applied to pending selection', loadBtn.disabled, true);
});
