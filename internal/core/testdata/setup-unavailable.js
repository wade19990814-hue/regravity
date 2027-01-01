localStorage.setItem('autoCheckUpdates', 'off');
let chooseDirectory;
let rejectRefresh;
const selected = 'D:/Portable/Antigravity';
let readyCalls = 0, progressSubscriptions = 0;
const bridge = {app: {App: {
  GetDiagnostics: async () => JSON.stringify({runtime:"offline"}),
  GetVersion: async () => 'test',
  UpdateWindowReady: () => { readyCalls++; },
  GetStatus: async () => { throw new Error('antigravity_not_found'); },
  GetLocales: async () => [{code:'en', name:'English', coverage:100},{code:'zh-CN', name:'简体中文', coverage:100}],
  SelectAppDir: () => new Promise(resolve => { chooseDirectory = resolve; }),
  SetAppDir: async path => ({
    AppDir: path, AppVersion: '2.36.0', CurrentLanguage: 'zh-CN', SessionMetrics: true,
    CleanBackupStatus: 'invalid',
  }),
  ApplyCustomization: async () => ({LocaleName: '简体中文', Relaunched: true}),
}}};

verify(async () => {
  const byId = id => document.getElementById(id);
  const primary = byId('btnPrimaryAction');
  const visible = element => element.getClientRects().length > 0;
  await settle(200);
  check('a disconnected window offers detection', primary.textContent, '重新检测');
  check('retry is usable without a bridge', primary.disabled, false);
  primary.click();
  window.go = bridge;
  window.runtime = {EventsOn(event) { if (event === 'progress') progressSubscriptions++; }};
  primary.click();
  primary.click();
  await settle();
  check('reconnecting loads the tool version', byId('appVersionBadge').textContent, 'vtest');
  check('reconnecting acknowledges the update window once', readyCalls, 1);
  check('reconnecting subscribes to progress once', progressSubscriptions, 1);
  check('missing installation is reported in the setup language', byId('appPathDisplay').textContent, '未检测到 Antigravity 安装位置');
  check('enhanced translation cannot be toggled before selecting an installation', byId('translationLocale').disabled, true);
  check('primary action offers a directory picker', primary.textContent, '选择目录');
  primary.click();
  chooseDirectory(selected);
  await settle();
  check('valid selection unlocks enhanced translation and launch controls', !byId('translationLocale').disabled && visible(byId('btnSecondaryAction')), true);
  check('backup verification failure is translated', byId('statusDesc').textContent.includes('校验失败'), true);

  window.go.app.App.GetStatus = () => new Promise((_, reject) => { rejectRefresh = reject; });
  byId('navFeatures').click();
  check('an existing customized installation offers reapply immediately', visible(byId('btnReapply')), true);
  byId('btnReapply').click();
  await settle();
  check('apply remains busy until the new status is loaded', primary.disabled && byId('btnChangePath').disabled, true);
  const privateError = 'could not read D:/Users/fixture/private-project';
  rejectRefresh(new Error(privateError));
  await settle();
  check('invalid archive offers another detection', primary.textContent, '重新检测');
  check('the status error is visible', byId('statusDesc').textContent, privateError);
  byId('accountPrivacy').checked = false;
  let copied;
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value => { copied = value; }}});
  byId('btnOpenLogs').click();
  byId('btnDiagnostics').click();
  await settle();
  const report = JSON.parse(copied);
  check('copy report includes safe local activity', report.activity.includes('status-error'), true);
  check('raw private error is excluded even with masking off', copied.includes('private-project'), false);
  check('copy report works with an offline provider runtime', report.runtime, 'offline');
  check('invalid archive hides outdated launch and restore actions',
    !visible(byId('btnSecondaryAction')) && byId('btnRestore').classList.contains('hidden'), true);
});
