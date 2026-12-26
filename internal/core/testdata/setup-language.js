localStorage.setItem('autoCheckUpdates', 'off');
window.go = {app: {App: {
  GetVersion: async () => 'test',
  UpdateWindowReady: () => {},
  GetStatus: async () => ({
    AppDir: 'D:/Antigravity',
    AppVersion: 'test',
    CurrentLanguage: 'en',
    CompactRehydrate: false,
    HookExtras: {guardDangerousCommands: false, guardSensitiveFiles: false},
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
  const toggle = byId('enhancedTranslation');
  const picker = byId('translationLocale');
  function choose(code) {
    if (!toggle.checked) toggle.click();
    picker.value = code;
    picker.dispatchEvent(new Event('change'));
  }
  check('features is the home page', byId('navFeatures').getAttribute('aria-selected'), 'true');
  check('translation switch lives on Features home page', byId('featuresPanel').contains(toggle), true);
  check('enhanced translation starts off by default', toggle.checked, false);
  check('locale picker is hidden while enhanced translation is off', picker.classList.contains('hidden'), true);
  check('no English prerequisite for native mode', byId('translationHint').classList.contains('hidden'), true);
  toggle.click();
  check('turning on enhanced translation reveals locale picker', !picker.classList.contains('hidden'), true);
  choose('vi');
  check('no English prerequisite for official-supported locale', byId('translationHint').classList.contains('hidden'), true);
  choose('hu');
  check('English prerequisite is visible for non-native locale', byId('translationHint').getClientRects().length > 0, true);
  choose('vi');
  check('features marks pending translation', byId('navFeaturesDot').classList.contains('hidden'), false);
  byId('sessionMetrics').click();
  byId('effortSlider').click();
  byId('floatingHud').click();
  byId('messagePins').click();
  byId('cursorEnabled').click();
  byId('compactRehydrate').click();
  await settle(20);
  check('compact rehydrate toggles immediately', byId('compactRehydrate').checked, true);
  check('compact rehydrate omits redundant enabled label next to ON switch', byId('compactRehydrateDetail').textContent, '');
  byId('guardDangerousCmd').click();
  await settle(20);
  byId('guardSensitiveFiles').click();
  await settle(20);
  check('safety guardrails toggle immediately without redundant label', byId('guardSensitiveFiles').checked && byId('guardSensitiveFilesDetail').textContent === '', true);
  selectLanguage('en');
  check('English pointer name', byId('cursorPicker').lastElementChild.textContent, 'Orbit');
  check('English document', document.documentElement.lang, 'en');
  check('English action', byId('btnPrimaryAction').textContent, 'Apply changes');
  check('independent pending language', byId('changeSummary').textContent.startsWith('Follow Antigravity → Tiếng Việt'), true);
  check('feature selection survives', byId('sessionMetrics').checked, true);
  check('English saved', localStorage.getItem('setupLanguage'), 'en');
  check('updates unaffected', localStorage.getItem('autoCheckUpdates'), 'off');
  byId('navSettings').click();
  check('Settings panel translated', byId('btnOpenLogs').textContent, 'View activity log');
  check('change summary localizes follow label', byId('changeSummary').textContent.startsWith('Follow Antigravity → Tiếng Việt'), true);
  for (const option of byId('setupLanguage').options) {
    selectLanguage(option.value);
    check('window direction', document.documentElement.dir, option.value === 'ar' ? 'rtl' : 'ltr');
    if (option.value === 'ar') check('installation path direction', byId('appPathDisplay').dir, 'ltr');
    check('sidebar keeps the tool version', byId('sidebarVersion').textContent, 'vtest');
    check('document language', document.documentElement.lang, option.value);
    check('saved language', localStorage.getItem('setupLanguage'), option.value);
    check('pending selection survives', byId('changeSummary').textContent.includes('Tiếng Việt'), true);
    if (option.value !== 'zh-CN' && option.value !== 'en') {
      const dictionary = setupMessages[option.value];
      check('localized native language label in summary', byId('changeSummary').textContent.startsWith(dictionary['Follow Antigravity'] + ' → '), true);
      check('localized translation requirement', byId('translationHint').textContent, dictionary[byId('translationHint').dataset.en]);
      check('setup strings missing in ' + option.value, [...allUiKeys].filter(key => !dictionary[key]?.trim()).join(', '), '');
      check('placeholder mismatches in ' + option.value,
        Object.entries(dictionary).filter(([key, val]) => placeholdersOf(key) !== placeholdersOf(val)).map(([key]) => key).join(', '), '');
      check('localized service form',byId('serviceForm').querySelector('[data-en="API key"]').textContent,dictionary['API key']);
      for (const [id, key] of [
        ['sessionMetrics', 'Session metrics'],
        ['effortSlider', 'Thinking effort slider'],
        ['floatingHud', 'Floating status bar'],
        ['messagePins', 'In-chat message pins'],
        ['cursorEnabled', 'Mouse pointer'],
        ['compactRehydrate', 'Post-compact memory aid'],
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
    choose(code);
    check('language name ' + code, picker.selectedOptions[0].textContent, name);
    check('pending Antigravity language ' + code, byId('changeSummary').textContent.includes(name), true);
  }
  choose('vi');
  check('all setup languages', byId('setupLanguage').options.length, 19);
  selectLanguage('zh-CN');
  check('Chinese document', document.documentElement.lang, 'zh-CN');
  check('Chinese action', byId('btnPrimaryAction').textContent, '应用更改');
  check('pending language retained', byId('changeSummary').textContent.startsWith('跟随 Antigravity → Tiếng Việt'), true);
});
