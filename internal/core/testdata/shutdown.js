const calls = [];
const installed = {CurrentLanguage: 'en', SessionMetrics: false, EffortSlider: false, FloatingHud: false, MessagePins: false, AccountModels: false, AccountModelsSupported: true};
const running = new Error('antigravity_running: Antigravity is running. Exit it and retry');
let nextError;

function failIfRequested() {
  const err = nextError;
  nextError = null;
  if (err) throw err;
}

window.go = {app: {App: {
  GetVersion: async () => 'test',
  GetStatus: async () => ({
    AppDir: 'C:/Antigravity', AppVersion: '2.33.0', ...installed,
    LocaleName: installed.CurrentLanguage === 'zh-CN' ? '简体中文' : 'English',
    HasCleanBackup: true, CleanBackupStatus: 'valid',
  }),
  GetLocales: async () => [
    {code: 'en', name: 'English', coverage: 100},
    {code: 'zh-CN', name: '简体中文', coverage: 100},
  ],
  ApplyCustomization: async (locale, metrics, slider, hud, pins, accountModels, confirmed, force) => {
    calls.push(['apply', locale, metrics, slider, hud, pins, accountModels, confirmed, force]);
    failIfRequested();
    Object.assign(installed, {CurrentLanguage: locale, SessionMetrics: metrics, EffortSlider: slider, FloatingHud: hud, MessagePins: pins, AccountModels: accountModels});
    return {LocaleName: 'English', Relaunched: true};
  },
  RestoreLocale: async (confirmed, force) => {
    calls.push(['restore', confirmed, force]);
    failIfRequested();
    Object.assign(installed, {CurrentLanguage: 'en', SessionMetrics: false, EffortSlider: false, FloatingHud: false, MessagePins: false, AccountModels: false});
    return {Relaunched: true};
  },
}}};

verify(async () => {
  const byId = id => document.getElementById(id);
  const metrics = byId('sessionMetrics');
  const apply = byId('btnPrimaryAction');
  const message = byId('msgModal');
  const retry = byId('btnForceRetry');
  const restoreConfirm = byId('restoreConfirmModal');
  await settle(200);
  check('the installed language is the default selection',
    byId('translationLocale').value, 'en');
  metrics.click();
  check('English can be combined with metrics', metrics.checked && !metrics.disabled, true);
  check('unapplied preference is visible', byId('sessionMetricsDetail').textContent, '应用后开启');
  apply.click();
  check('one click starts a normal apply', calls.length === 1 && calls[0][8] === false, true);
  await settle();
  check('successful apply needs no dialog', message.open || restoreConfirm.open, false);

  nextError = running;
  apply.click();
  await settle();
  check('a running installation offers force retry', message.open && !retry.classList.contains('hidden'), true);
  check('the prompt tells users to exit Antigravity first',
    byId('msgTitle').textContent === 'Antigravity 正在运行' && byId('msgBody').textContent.includes('手动退出'), true);
  check('the log keeps the readable running-app notice',
    byId('logContent').textContent.includes('[提示] Antigravity is running'), true);
  check('retry dialog has no checkbox', message.querySelector('input') === null, true);
  check('cancel is focused by default', document.activeElement === byId('btnMsgOk'), true);
  check('failed apply preserves the preference', metrics.checked, true);
  byId('btnMsgOk').click();
  check('cancel does not retry', !message.open && calls.length === 2, true);

  nextError = running;
  apply.click();
  await settle();
  retry.click();
  await settle();
  check('force retry finishes in a single click', message.open, false);

  nextError = new Error('closing Antigravity: simulated process query failure');
  apply.click();
  await settle();
  check('other failures only show diagnostics', message.open && retry.classList.contains('hidden'), true);
  byId('btnMsgLogs').click();
  check('failure opens the exact error log', byId('logModal').open &&
    byId('logContent').textContent.includes('[错误] closing Antigravity: simulated process query failure'), true);
  byId('btnCloseLogs').click();

  byId('navSettings').click();
  byId('btnRestore').click();
  check('explicit restore has a simple confirmation', restoreConfirm.open && restoreConfirm.querySelector('input') === null, true);
  byId('btnCancelRestore').click();
  byId('navFeatures').click();
  metrics.click();
  nextError = running;
  apply.click();
  check('turning off metrics starts a normal restore directly', !restoreConfirm.open && calls[5][0] === 'restore' && calls[5][2] === false, true);
  await settle();
  retry.click();
  await settle();
  check('backend receives force only after a retry click', JSON.stringify(calls), JSON.stringify([
    ['apply', 'en', true, false, false, false, false, true, false],
    ['apply', 'en', true, false, false, false, false, true, false],
    ['apply', 'en', true, false, false, false, false, true, false],
    ['apply', 'en', true, false, false, false, false, true, true],
    ['apply', 'en', true, false, false, false, false, true, false],
    ['restore', true, false],
    ['restore', true, true],
  ]));

  const slider = byId('effortSlider');
  check('slider starts off', slider.checked, false);
  slider.click();
  check('pending slider change', byId('effortSliderDetail').textContent, '应用后开启');
  apply.click();
  await settle();
  check('English with only the slider', installed.EffortSlider && !installed.SessionMetrics, true);
  check('applied slider stays enabled with no pending change',
    slider.checked && byId('effortSliderDetail').textContent === '' && apply.textContent === '重新应用', true);
  metrics.click();
  apply.click();
  await settle();
  slider.click();
  apply.click();
  await settle();
  check('disabling the slider keeps metrics', !installed.EffortSlider && installed.SessionMetrics, true);
  check('status pill shows applied state cleanly', byId('statusLabel').textContent, '已应用');
  byId('navSettings').click();
  const picker = byId('translationLocale');
  const pending = byId('changeSummary');
  function choose(code) {
    picker.value = code;
    picker.dispatchEvent(new Event('change'));
  }
  choose('zh-CN');
  check('selection previews both languages', pending.textContent, '跟随 Antigravity → 简体中文');
  choose('en');
  check('reselecting the installed language clears the preview', pending.textContent, '');
  choose('zh-CN');
  apply.click();
  await settle();
  check('successful apply keeps the new language checked', picker.value, 'zh-CN');
  check('applied changes no longer show a preview', pending.textContent, '');
  choose('en');
  apply.click();
  await settle();
  check('following Antigravity preserves session metrics', installed.CurrentLanguage === 'en' && installed.SessionMetrics, true);
  check('no translation hint after returning to native', byId('translationHint').classList.contains('hidden'), true);
});
