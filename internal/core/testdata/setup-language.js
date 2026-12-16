localStorage.setItem('autoCheckUpdates', 'off');
window.go = {app: {App: {
  GetVersion: async () => 'test',
  UpdateWindowReady: () => {},
  GetStatus: async () => ({
    AppDir: 'D:/Antigravity',
    AppVersion: 'test',
    CurrentLanguage: 'en',
    CompactRehydrate: false,
    HookExtras: {notifyOnComplete: false, notifyMinSeconds: 30, notifySound: true, guardDangerousCommands: false, guardSensitiveFiles: false},
  }),
  SetCompactRehydrate: async (enabled) => ({enabled, runtime: enabled ? 'node' : ''}),
  SetHookExtras: async (cfg) => ({...cfg, hooksPath: 'D:/hooks.json'}),
  GetLocales: async () => [
    {code: 'en', name: 'English', coverage: 100},
    {code: 'vi', name: 'Tiếng Việt', coverage: 100},
    {code: 'cs', name: 'Čeština', coverage: 100},
    {code: 'hu', name: 'Magyar', coverage: 100},
    {code: 'bg', name: 'Български', coverage: 100},
  ],
}}};

verify(async () => {
  function selectLanguage(code) {
    const control = document.getElementById('setupLanguage');
    control.value = code;
    control.dispatchEvent(new Event('change'));
  }
  await settle(220);
  const byId = id => document.getElementById(id);
  const allUiKeys = new Set();
  const extractLabels = src => {
    for (const match of src.matchAll(/\blabel\(\s*'(?:\\'|[^'])*',\s*'((?:\\'|[^'])+)'\s*\)/g)) {
      allUiKeys.add(match[1].replace(/\\'/g, "'"));
    }
  };
  extractLabels(createAccountsPanel.toString());
  extractLabels(createSessionsPanel.toString());
  extractLabels(createUsagePanel.toString());
  extractLabels(createNetcheckPanel.toString());
  for (const node of document.querySelectorAll('[data-en],[data-en-title]')) {
    if (node.dataset.en) allUiKeys.add(node.dataset.en);
    if (node.dataset.enTitle) allUiKeys.add(node.dataset.enTitle);
  }
  const appScript = [...document.scripts].map(s => s.textContent || '').find(s => s.includes('var englishMessages'));
  check('app.js script found for translation audit', Boolean(appScript), true);
  if (appScript) {
    const emMatch = appScript.match(/var englishMessages\s*=\s*(\{[\s\S]*?\n  \});/);
    if (emMatch) Object.values(new Function('return ' + emMatch[1])()).forEach(v => allUiKeys.add(v));
    const dpMatch = appScript.match(/var diagnosticPatterns\s*=\s*(\[[\s\S]*?\n  \]);/);
    if (dpMatch) new Function('return ' + dpMatch[1])().forEach(([, repl]) => allUiKeys.add(repl));
    for (const match of appScript.matchAll(/\bfromEnglish\(\s*'((?:\\'|[^'])+)'\s*\)/g)) {
      allUiKeys.add(match[1].replace(/\\'/g, "'"));
    }
  }
  const placeholdersOf = text => [...new Set(String(text || '').match(/\$\d+/g) || [])].sort().join(',');
  byId('localeChips').querySelectorAll('button')[1].click();
  byId('sessionMetrics').click();
  byId('effortSlider').click();
  byId('floatingHud').click();
  byId('messagePins').click();
  byId('compactRehydrate').click();
  await settle(20);
  check('compact rehydrate toggles immediately', byId('compactRehydrate').checked, true);
  check('compact rehydrate shows enabled state', byId('compactRehydrateDetail').textContent, '已开启');
  byId('taskNotify').click();
  await settle(20);
  check('task notify toggles immediately', byId('taskNotify').checked, true);
  check('task notify options reveal when enabled', byId('taskNotifyOpts').classList.contains('hidden'), false);
  byId('guardDangerousCmd').click();
  await settle(20);
  byId('guardSensitiveFiles').click();
  await settle(20);
  check('safety guardrails show enabled state', byId('guardSensitiveFilesDetail').textContent, '已开启');
  selectLanguage('en');
  check('English document', document.documentElement.lang, 'en');
  check('English action', byId('btnPrimaryAction').textContent, 'Apply changes');
  check('independent pending language', byId('pendingLanguage').textContent, 'English → Tiếng Việt');
  check('feature selection survives', byId('sessionMetrics').checked, true);
  check('English saved', localStorage.getItem('setupLanguage'), 'en');
  check('updates unaffected', localStorage.getItem('autoCheckUpdates'), 'off');
  byId('navSettings').click();
  check('Settings panel translated', byId('btnOpenLogs').textContent, 'View activity log');
  byId('navGeneral').click();
  for (const option of byId('setupLanguage').options) {
    selectLanguage(option.value);
    check('window direction', document.documentElement.dir, option.value === 'ar' ? 'rtl' : 'ltr');
    if (option.value === 'ar') check('installation path direction', byId('appPathDisplay').dir, 'ltr');
    check('sidebar keeps the tool version', byId('sidebarVersion').textContent, 'vtest');
    check('document language', document.documentElement.lang, option.value);
    check('saved language', localStorage.getItem('setupLanguage'), option.value);
    check('pending selection survives', byId('pendingLanguage').textContent.includes('Tiếng Việt'), true);
    if (option.value !== 'zh-CN' && option.value !== 'en') {
      const dictionary = setupMessages[option.value];
      check('setup strings missing in ' + option.value, [...allUiKeys].filter(key => !dictionary[key]?.trim()).join(', '), '');
      check('placeholder mismatches in ' + option.value,
        Object.entries(dictionary).filter(([key, val]) => placeholdersOf(key) !== placeholdersOf(val)).map(([key]) => key).join(', '), '');
      check('localized service form',byId('serviceForm').querySelector('[data-en="API key"]').textContent,dictionary['API key']);
      for (const [id, key] of [
        ['sessionMetrics', 'Session metrics'],
        ['effortSlider', 'Thinking effort slider'],
        ['floatingHud', 'Floating status bar'],
        ['messagePins', 'In-chat message pins'],
        ['compactRehydrate', 'Post-compact memory aid'],
        ['taskNotify', 'Long-task completion reminder'],
        ['guardDangerousCmd', 'Confirm destructive shell commands'],
        ['guardSensitiveFiles', 'Protect sensitive files'],
      ]) {
        const control = byId(id);
        check('localized switch ' + key, control.labels[0].querySelector('[data-en]').textContent, setupMessages[option.value][key]);
        check('switch stays on ' + key, control.checked, true);
      }
      check('translated action', byId('btnPrimaryAction').textContent, setupMessages[option.value]['Apply changes']);
    }
  }
  for (const [code, name] of [['cs', 'Čeština'], ['hu', 'Magyar'], ['bg', 'Български']]) {
    selectLanguage(code);
    const chip = [...byId('localeChips').querySelectorAll('button')].find(el => el.textContent === name);
    chip.click();
    check('pending Antigravity language ' + code, byId('pendingLanguage').textContent.includes(name), true);
  }
  [...byId('localeChips').querySelectorAll('button')].find(el => el.textContent === 'Tiếng Việt').click();
  check('all setup languages', byId('setupLanguage').options.length, 19);
  selectLanguage('zh-CN');
  check('Chinese document', document.documentElement.lang, 'zh-CN');
  check('Chinese action', byId('btnPrimaryAction').textContent, '应用更改');
  check('pending language retained', byId('pendingLanguage').textContent, 'English → Tiếng Việt');
});
