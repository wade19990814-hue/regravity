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
  ApplyCustomization: async (locale, metrics, slider, hud, pins, accountModels, confirmed, force, cursor) => {
    calls.push(['apply', locale, metrics, slider, hud, pins, accountModels, confirmed, force]);
    failIfRequested();
    Object.assign(installed, {CurrentLanguage: locale, SessionMetrics: metrics, EffortSlider: slider, FloatingHud: hud, MessagePins: pins, CursorStyle: cursor, AccountModels: accountModels});
    return {LocaleName: 'English', Relaunched: true};
  },
  RestoreLocale: async (confirmed, force) => {
    calls.push(['restore', confirmed, force]);
    failIfRequested();
    Object.assign(installed, {CurrentLanguage: 'en', CursorStyle: '', SessionMetrics: false, EffortSlider: false, FloatingHud: false, MessagePins: false, AccountModels: false});
    return {Relaunched: true};
  },
}}};

verify(async () => {
  const byId = id => document.getElementById(id);
  const metrics = byId('sessionMetrics');
  const apply = byId('btnPrimaryAction');
  const reapply = byId('btnReapply');
  const message = byId('msgModal');
  const retry = byId('btnForceRetry');
  const restoreConfirm = byId('restoreConfirmModal');
  await settle(200);
  byId('navFeatures').click();
  check('enhanced translation starts off when installed language is en',
    byId('translationLocale').value, 'en');
  check('stock installation has nothing to reapply', reapply.getClientRects().length, 0);
  metrics.click();
  check('English can be combined with metrics', metrics.checked && !metrics.disabled, true);
  check('unapplied preference is visible', byId('sessionMetricsDetail').textContent, '应用后开启');
  apply.click();
  check('one click starts a normal apply', calls.length === 1 && calls[0][8] === false, true);
  await settle();
  check('successful apply needs no dialog', message.open || restoreConfirm.open, false);

  nextError = running;
  check('applied settings can be reapplied directly from Features', reapply.getClientRects().length > 0 && !reapply.disabled, true);
  reapply.click();
  check('reapply is locked while applying', reapply.disabled, true);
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
  reapply.click();
  await settle();
  retry.click();
  await settle();
  check('force retry finishes in a single click', message.open, false);

  nextError = new Error('closing Antigravity: simulated process query failure');
  reapply.click();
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
  check('pending edits offer only the normal apply action', reapply.getClientRects().length === 0 && apply.getClientRects().length > 0, true);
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

  const pointer = byId('cursorButton');
  const styles = byId('cursorPicker');
  const choices = byId('cursorChoices').children;
  const panel = byId('featuresPanel').querySelector('.panel-scroll');
  const before = panel.scrollHeight;
  check('cursor gallery collapsed by default', styles.getClientRects().length, 0);
  pointer.click();
  await settle();
  check('popup stays within viewport', styles.getBoundingClientRect().top >= 0 && styles.getBoundingClientRect().bottom <= innerHeight, true);
  check('opening the pointer gallery does not increase page height', panel.scrollHeight, before);
  check('ten preview cursors', choices.length, 10);
  const hotspots = ['6 2','2 2','2 2','2 2','2 2','2 2','2 2','4 2','8 2','11 4'];
  Array.from(choices).forEach((button, i) => {
    check('preview hotspot ' + button.value, getComputedStyle(button).cursor.endsWith(hotspots[i] + ', pointer'), true);
  });
  choices[8].click();
  check('selection closes popup and restores focus', !styles.matches(':popover-open') && document.activeElement === pointer, true);
  apply.click();
  check('picker locked during apply', pointer.disabled, true);
  await settle();
  check('pointer alone applies without reverting to stock', installed.CursorStyle === 'gemini' && reapply.getClientRects().length > 0, true);
  pointer.click();
  choices[1].click();
  check('changing only the style is pending', byId('changeSummary').textContent.includes('新叶'), true);
  byId('btnDiscardMain').click();
  check('discard restores the installed style', pointer.value, 'gemini');
  pointer.click();
  byId('cursorSystem').click();
  apply.click();
  await settle();
  check('last feature off restores stock', calls.at(-1)[0] === 'restore' && installed.CursorStyle === '', true);

  const slider = byId('effortSlider');
  check('slider starts off', slider.checked, false);
  slider.click();
  check('pending slider change', byId('effortSliderDetail').textContent, '应用后开启');
  apply.click();
  await settle();
  check('English with only the slider', installed.EffortSlider && !installed.SessionMetrics, true);
  check('applied slider stays enabled with no pending change',
    slider.checked && byId('effortSliderDetail').textContent === '' && reapply.getClientRects().length > 0, true);
  metrics.click();
  apply.click();
  await settle();
  slider.click();
  apply.click();
  await settle();
  check('disabling the slider keeps metrics', !installed.EffortSlider && installed.SessionMetrics, true);
  check('status pill shows applied state cleanly', byId('statusLabel').textContent, '已应用');
  function toggleTranslation() {
    picker.value = picker.value === 'en' ? 'zh-CN' : 'en';
    picker.dispatchEvent(new Event('change'));
  }
  const picker = byId('translationLocale');
  const pending = byId('changeSummary');
  toggleTranslation();
  check('toggling on previews both languages', pending.textContent, '跟随 Antigravity → 简体中文');
  toggleTranslation();
  check('toggling back off clears the preview', pending.textContent, '');
  toggleTranslation();
  apply.click();
  await settle();
  check('successful apply keeps enhanced translation checked and language selected', picker.value === 'zh-CN', true);
  check('applied changes no longer show a preview', pending.textContent, '');
  toggleTranslation();
  apply.click();
  await settle();
  check('following Antigravity preserves session metrics', installed.CurrentLanguage === 'en' && installed.SessionMetrics, true);
  check('no translation hint after returning to native', byId('translationHint').classList.contains('hidden'), true);
});
