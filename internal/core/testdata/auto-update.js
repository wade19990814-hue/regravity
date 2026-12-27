const hour = 3600000;
const start = Date.now();
const cached = { current: '4.2.1', available: 'v4.2.2', nextCheck: start + 6 * hour };
let calls = 0, installs = 0, finish, cancelInstall, onProgress;
let publicOnly, installedVersion;
window.runtime = { EventsOn(event, handler) { if (event === 'progress') onProgress = handler; } };
if (scenario === 'cached') {
  localStorage.setItem('updateCheck', JSON.stringify(cached));
  localStorage.setItem('setupLanguage', 'zh-Hant');
}
if (scenario === 'api-cooldown') localStorage.setItem('updateCheck', JSON.stringify({...cached, retryAt:start + hour}));
window.go = { app: { App: {
  GetVersion: async () => '4.2.1',
  UpdateWindowReady() {},
  GetStatus: async () => scenario === 'installing'
    ? {AppDir:'C:/Antigravity', AppVersion:'2.35.2', CurrentLanguage:'zh-CN', LocaleName:'简体中文', SessionMetrics:true, EffortSlider:true}
    : {AppDir:'C:/Antigravity', AppVersion:'2.35.1', CurrentLanguage:'en'},
  GetLocales: async () => scenario === 'installing'
    ? Array.from(document.querySelectorAll('#setupLanguage option'), option => ({code:option.value, name:option.textContent, coverage:100}))
    : [{code:'en', name:'English', coverage:100}],
  CheckForUpdate: (skipAPI) => { publicOnly = skipAPI; calls++; return new Promise(resolve => { finish = resolve; }); },
  InstallUpdate: async version => {
    installedVersion = version;
    installs++;
    if (scenario === 'installing') await new Promise((_, reject) => { cancelInstall = () => reject('已取消更新。'); });
  },
  CancelUpdate: () => cancelInstall(),
} } };

verify(async () => {
  const byId = id => document.getElementById(id);
  const dot = () => !byId('navUpdateDot').classList.contains('hidden');
  const snapshot = () => JSON.parse(localStorage.getItem('updateCheck'));
  const manual = () => byId('btnCheckUpdate').click();
  const toggle = () => byId('autoCheckUpdates').click();
  await settle(170);

  if (scenario === 'api-cooldown') {
    const notes = [
      '## 中文更新说明',
      '### 新功能',
      '- **滑块修复**：已修复 `effortSlider` 显示并忽略 <scr' + 'ipt>alert(1)</scr' + 'ipt>。',
      '',
      '---',
      '',
      '## English Release Notes',
      '### New Features',
      '- **Slider fix**: Fixed `effortSlider` rendering.',
    ].join('\n');
    manual();
    await settle();
    check('manual check consults the release page during a cached API cooldown', publicOnly, true);
    finish({release:{available:true, version:'v4.2.2', notes}});
    await settle();
    check('update can be installed immediately', byId('updateModal').open, true);
    check('Chinese UI renders Chinese release notes as Markdown',
      byId('updateNotes').querySelector('.md-h3')?.textContent === '新功能' &&
      byId('updateNotes').querySelector('strong')?.textContent === '滑块修复' &&
      byId('updateNotes').querySelector('.md-inline-code')?.textContent === 'effortSlider', true);
    check('Chinese UI excludes English release notes section',
      byId('updateNotes').textContent.includes('Fixed effortSlider rendering'), false);
    check('release notes neutralize raw HTML script tags',
      byId('updateNotes').querySelectorAll('script').length, 0);
    byId('btnLater').click();
    byId('setupLanguage').value = 'en';
    byId('setupLanguage').dispatchEvent(new Event('change'));
    await settle(20);
    manual();
    await settle();
    finish({release:{available:true, version:'v4.2.2', notes}});
    await settle();
    check('English UI renders English release notes section only',
      byId('updateNotes').querySelector('.md-h3')?.textContent === 'New Features' &&
      byId('updateNotes').textContent.includes('滑块修复') === false, true);
    check('API cooldown survives a public check', snapshot().retryAt, start + hour);
    byId('btnInstallUpdate').click();
    await settle();
    check('download started', installs, 1);
    return;
  }
  if (scenario === 'installing') {
    const root = document.documentElement;
    const overflow = () => root.scrollHeight - root.clientHeight;
    const visible = element => element.getClientRects().length > 0 && element.getBoundingClientRect().bottom <= root.clientHeight;
    check('idle footer hidden', visible(byId('actionRow')), false);
    check(`setup fits before updating (${root.clientWidth}×${root.clientHeight})`, overflow(), 0);
    finish({release:{available:true, version:'v4.2.2', notes:'Release notes'}});
    await settle();
    manual();
    await settle();
    finish({release:{available:true, version:'v4.2.3', notes:'Updated release notes'}});
    await settle();
    byId('btnInstallUpdate').click();
    await settle();
    onProgress({stage:'正在下载更新', detail:'2.2 / 14.6 MB (15%)'});
    check('one installation started', installs, 1);
    check('install the refreshed version', installedVersion, 'v4.2.3');
    check('download does not increase page height', overflow(), 0);
    check('progress footer appears while downloading', visible(byId('actionRow')), true);
    check('download detail stays visible', visible(byId('progressDetail')), true);
    check('cancel stays visible', visible(byId('btnCancelDownload')), true);
    const longDetail = 'C:/Antigravity/' + 'long-file-name-'.repeat(20) + '.exe';
    onProgress({stage:'正在下载更新', detail:longDetail});
    check('long details do not enlarge the window content', overflow(), 0);
    check('full progress details remain available', byId('progressDetail').title, longDetail);
    byId('btnCancelDownload').click();
    await settle();
    check('setup fits after cancel', overflow(), 0);
    check('progress footer closes after cancellation', visible(byId('actionRow')), false);
    return;
  }
  if (scenario === 'cached') {
    check('fresh cache skips the network', calls, 0);
    check('cached update badge appears on startup', dot(), true);
    manual();
    await settle();
    check('manual check bypasses the daily interval', calls, 1);
    finish({release:{available:false, version:'v4.2.1'}});
    await settle();
    check('latest check clears stale badge', dot(), false);
    return;
  }
  check('opens with one background check', calls, 1);
  check('directory picker stays usable during background check', byId('btnChangePath').disabled, false);
  finish({release:{available:true, version:'v4.2.2', notes:'Release notes'}});
  await settle();
  check('badge appears', dot(), true);
  check('menu names the version', byId('btnCheckUpdate').textContent, '发现新版本 v4.2.2');
  check('startup stays quiet', document.querySelector('dialog[open]'), null);
  check('next check is 6 hours later', Math.abs(snapshot().nextCheck - Date.now() - 6 * hour) < 1000, true);
  manual();
  await settle();
  finish({release:{available:true, version:'v4.2.3', notes:'Updated release notes'}});
  await settle();
  check('manual opens release notes', byId('updateModal').open, true);
  check('manual check shows the newer release', byId('updateTitle').textContent, '发现新版本 v4.2.3');
  check('no automatic install', installs, 0);
  byId('btnLater').click();
  toggle();
  check('turning off hides the dot', dot(), false);
  check('off is saved', localStorage.getItem('autoCheckUpdates'), 'off');
  toggle();
  check('turning on restores the cached dot', dot(), true);
  check('preferences keep the automatic check interval', calls, 2);
});
