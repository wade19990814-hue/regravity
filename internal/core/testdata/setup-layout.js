localStorage.setItem('autoCheckUpdates', 'off');
localStorage.setItem('setupLanguage', 'zh-CN');
localStorage.removeItem('setupTheme');
let onProgress, cancelInstall;
let pluginState = {
  available: true,
  installed: true,
  autoUpdate: true,
  hasLocalEdits: true,
  updateAvailable: false,
  updateConflict: true,
  modifiedFiles: ['guide.txt'],
  outdatedFiles: [],
};
let pluginAutoUpdateCalls = [];
let pluginUpdateCalls = [];
const themeCalls = [];
const bgCalls = [];
window.runtime = {
  EventsOn(event, handler) { if (event === 'progress') onProgress = handler; },
  WindowSetSystemDefaultTheme() { themeCalls.push('system'); },
  WindowSetLightTheme() { themeCalls.push('light'); },
  WindowSetDarkTheme() { themeCalls.push('dark'); },
  WindowSetBackgroundColour(r, g, b, a) { bgCalls.push([r, g, b, a].join(',')); },
};
window.go = {app: {App: {
  GetVersion: async () => 'test',
  UpdateWindowReady: () => {},
  GetStatus: async () => ({
    AppDir: 'C:/Users/wade/AppData/Local/Programs/antigravity',
    AppVersion: '2.36.0', CurrentLanguage: 'en', CleanBackupStatus: 'missing',
  }),
  GetLocales: async () => Array.from(document.querySelectorAll('#setupLanguage option'),
    option => ({code: option.value, name: option.textContent, coverage: 100})),
  GetCompanionPlugin: async () => ({...pluginState}),
  InstallCompanionPlugin: async () => ({...pluginState, installed: true}),
  UpdateCompanionPlugin: async (overwrite) => {
    pluginUpdateCalls.push(Boolean(overwrite));
    if (overwrite) {
      pluginState = {...pluginState, hasLocalEdits: false, modifiedFiles: [], updateAvailable: false, updateConflict: false, outdatedFiles: []};
    } else {
      pluginState = {...pluginState, updateAvailable: false, outdatedFiles: []};
    }
    return {...pluginState};
  },
  RemoveCompanionPlugin: async () => ({...pluginState, installed: false}),
  SetCompanionPluginAutoUpdate: async (enabled) => {
    pluginAutoUpdateCalls.push(enabled);
    pluginState = {...pluginState, autoUpdate: Boolean(enabled), updateAvailable: false, outdatedFiles: []};
    return {...pluginState};
  },
  CheckForUpdate: async () => ({release: {available: true, version: 'v99.0.0', notes: 'Test release'}}),
  InstallUpdate: () => new Promise((_, reject) => { cancelInstall = () => reject('已取消更新。'); }),
  CancelUpdate: () => cancelInstall(),
}}};

verify(async () => {
  await settle(200);
  check('same-file update conflict prompts on startup', document.getElementById('msgModal').open, true);
  check('the notice alone does not update files', pluginUpdateCalls.length, 0);
  document.getElementById('btnMsgOk').click();
  check('native mode and all 18 translation packs are displayed', document.getElementById('translationLocale').options.length, 19);
  check('backup status adds a visible line', document.getElementById('statusDesc').textContent.includes('尚未创建'), true);

  // Measure the rendered app at client-area sizes, excluding the Windows title
  // bar and borders. The other browser checks use a larger outer test window.
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;left:0;top:0;border:0';
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  doc.open();
  doc.write('<!DOCTYPE html><html><head>' + document.head.querySelector('style').outerHTML + '</head><body></body></html>');
  doc.close();
  function snapshot() {
    doc.documentElement.lang = document.documentElement.lang;
    doc.documentElement.dir = document.documentElement.dir;
    doc.body.innerHTML = document.querySelector('.window-container').outerHTML;
  }
  function fits(label, width, height, allowScroll = false, actionID = 'btnSecondaryAction') {
    frame.style.width = width + 'px';
    frame.style.height = height + 'px';
    const root = doc.documentElement;
    if (allowScroll) root.scrollTop = root.scrollHeight;
    else check(label + ' vertical overflow', root.scrollHeight - root.clientHeight, 0);
    check(label + ' horizontal overflow', root.scrollWidth - root.clientWidth, 0);
    const action = doc.getElementById(actionID).getBoundingClientRect();
    check(label + ' action visible', action.height > 0 && action.bottom <= height, true);
    check(label + ' content remains scrollable if needed', ['hidden', 'clip'].includes(frame.contentWindow.getComputedStyle(root).overflowY), false);
  }
  snapshot();
  fits('default window', 1180, 760);
  check('features uses two columns at default size', doc.getElementById('instantFeatures').offsetLeft > doc.getElementById('restartFeatures').offsetLeft, true);
  check('idle stock install has no disabled apply action', doc.getElementById('btnPrimaryAction').getClientRects().length, 0);
  fits('default window with backup status', 824, 580);
  fits('slightly shorter client area', 816, 568);
  fits('minimum window with backup status', 664, 480, true);
  const picker = document.getElementById('translationLocale');
  check('native language is available', picker.value, 'en');
  picker.focus();
  picker.value = 'zh-CN';
  picker.dispatchEvent(new Event('change'));
  check('selecting a translation preserves focus', document.activeElement, picker);
  check('features exposes the apply action', document.getElementById('actionRow').getClientRects().length > 0, true);
  snapshot();
  fits('pending language at default size', 824, 580, false, 'btnPrimaryAction');
  fits('pending language at minimum size', 664, 480, true, 'btnPrimaryAction');
  const metricTip = document.getElementById('sessionMetrics').closest('label').querySelector('.info-tip');
  const pop = document.querySelector('.info-tip-pop');
  const metrics = document.getElementById('sessionMetrics');
  const initialMetrics = metrics.checked;
  metricTip.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
  check('feature explanation appears on hover', pop.classList.contains('is-open') &&
    pop.textContent === metricTip.querySelector('.info-tip-text').textContent, true);
  metricTip.click();
  check('reading feature help does not change the switch', metrics.checked, initialMetrics);
  metricTip.focus();
  check('feature help is keyboard accessible', pop.classList.contains('is-open'), true);
  metricTip.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  check('Escape hides feature help', pop.classList.contains('hidden'), true);
  document.querySelector('[data-pane="instant"]').click();
  check('compact instant controls visible', document.getElementById('instantFeatures').getClientRects().length, 1);
  check('compact switch hides restart controls', document.getElementById('restartFeatures').getClientRects().length, 0);
  const pluginTray = document.getElementById('companionPluginTray');
  check('redundant companion plugin auto-update switch removed', document.getElementById('companionPluginAutoUpdate'), null);
  check('companion plugin tray visible when local edits exist', pluginTray.classList.contains('hidden'), false);
  check('companion plugin local edit note interpolates file list', document.getElementById('companionPluginNote').textContent.includes('guide.txt'), true);
  document.getElementById('btnCompanionPluginUpdate').click();
  await settle(20);
  check('updating plugin with local edits prompts for overwrite confirmation', document.getElementById('msgModal').open, true);
  document.getElementById('btnForceRetry').click();
  await settle(20);
  check('confirming overwrite updates plugin and hides tray when up to date', pluginUpdateCalls.at(-1) === true && pluginTray.classList.contains('hidden'), true);
  document.querySelector('[data-pane="restart"]').click();
  document.getElementById('sessionMetrics').click();
  const summary = document.getElementById('changeSummary');
  const launch = document.getElementById('btnSecondaryAction');
  check('both pages contribute to the preview', summary.textContent.includes('简体中文') &&
    summary.textContent.includes('会话指标') && summary.textContent.includes('应用后开启'), true);
  check('launch hidden while editing', launch.hidden || !launch.getClientRects().length, true);
  document.getElementById('btnDiscardMain').click();
  check('discard clears pending changes', !summary.textContent && !document.getElementById('sessionMetrics').checked &&
    picker.value === 'en' && document.getElementById('translationHint').classList.contains('hidden'), true);
  check('launch returns after discard', launch.getClientRects().length > 0, true);

  // Exercise the actual scroll container, not just the outer window.
  document.getElementById('statusDesc').textContent = '';
  document.getElementById('cursorButton').click();
  await settle();
  document.getElementById('cursorChoices').lastElementChild.click();
  snapshot();
  for (const [w, h] of [[1180, 760], [760, 560], [745, 521]]) {
    fits('pending pointer at ' + w, w, h, false, 'btnPrimaryAction');
    const scroller = doc.querySelector('#featuresPanel .panel-scroll');
    const before = scroller.scrollHeight;
    check('pointer fits at ' + w, before <= scroller.clientHeight, true);
    doc.getElementById('cursorPicker').showPopover();
    check('popover never pushes settings down at ' + w, scroller.scrollHeight, before);
    doc.getElementById('cursorPicker').hidePopover();
  }
  document.getElementById('btnDiscardMain').click();
  document.getElementById('navSettings').click();
  check('last page is remembered', localStorage.getItem('setupView'), 'settings');
  const aboutTip = document.querySelector('.about-hero-title .info-tip');
  check('settings keeps the disclaimer out of the page body', !document.getElementById('settingsPanel').innerText.includes('社区维护'), true);
  aboutTip.focus();
  check('about help covers affiliation and rollback', pop.textContent.includes('官方无关') && pop.textContent.includes('回滚'), true);
  aboutTip.blur();
  // Theme selector switches light/dark/system, updates CSS tokens, and syncs native window theme.
  const btnThemeSystem = document.querySelector('#themeModeGroup button[data-theme-value="system"]');
  const btnThemeLight = document.querySelector('#themeModeGroup button[data-theme-value="light"]');
  const btnThemeDark = document.querySelector('#themeModeGroup button[data-theme-value="dark"]');
  check('theme defaults to system', btnThemeSystem.getAttribute('aria-pressed'), 'true');
  check('system theme leaves data-theme unset', document.documentElement.dataset.theme || '', '');
  btnThemeDark.click();
  await settle();
  check('dark theme sets data-theme', document.documentElement.dataset.theme, 'dark');
  check('dark theme persists', localStorage.getItem('setupTheme'), 'dark');
  check('dark theme applies dark canvas color', getComputedStyle(document.documentElement).backgroundColor, 'rgb(20, 22, 26)');
  check('dark theme calls WindowSetDarkTheme', themeCalls.at(-1), 'dark');
  check('dark theme syncs dark window background', bgCalls.at(-1), '20,22,26,255');
  btnThemeLight.click();
  await settle();
  check('light theme sets data-theme', document.documentElement.dataset.theme, 'light');
  check('light theme persists', localStorage.getItem('setupTheme'), 'light');
  check('light theme applies light canvas color', getComputedStyle(document.documentElement).backgroundColor, 'rgb(245, 246, 249)');
  check('light theme calls WindowSetLightTheme', themeCalls.at(-1), 'light');
  check('light theme syncs light window background', bgCalls.at(-1), '245,246,249,255');
  btnThemeSystem.click();
  await settle();
  check('system theme clears data-theme', document.documentElement.dataset.theme || '', '');
  check('system theme persists', localStorage.getItem('setupTheme'), 'system');
  check('system theme calls WindowSetSystemDefaultTheme', themeCalls.at(-1), 'system');

  document.getElementById('btnCheckUpdate').click();
  await settle();
  check('update check finishes without hanging spinner', document.getElementById('progressBox').classList.contains('hidden'), true);
  check('update modal opens after check', document.getElementById('updateModal').open, true);
  document.getElementById('btnInstallUpdate').click();
  await settle();
  onProgress({stage: '正在下载更新', detail: '2.2 / 14.6 MB (15%)'});
  snapshot();
  fits('update progress with backup status', 824, 580, false, 'btnCancelDownload');
  document.getElementById('btnCancelDownload').click();
  await settle();
  document.getElementById('navFeatures').click();
  snapshot();
  fits('after cancelling update', 824, 580);
});
