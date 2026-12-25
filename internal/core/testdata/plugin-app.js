// Simulate the MCP host without reading local sessions or touching Trash.
const sessions = [{ id: 'a', title: 'Alpha' }, { id: 'b', title: 'Beta', archived: true }];
const mockSvgUri = 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#14161B"/></svg>');
let mockSettings = { externalSessionsEnabled: true, themesManagerEnabled: false };
let mockThemes = [
  {
    key: 'regravity/regravity-dark',
    id: 'regravity-dark',
    label: 'Regravity',
    mode: 'dark',
    fileName: 'regravity-dark.json',
    filePath: '/mock/plugins/regravity/themes/regravity-dark.json',
    fileBytes: 1200,
    totalBytes: 8400,
    pluginDirName: 'regravity',
    pluginPath: '/mock/plugins/regravity',
    pluginName: 'regravity',
    pluginDisplayName: 'Regravity',
    pluginVersion: '5.15.3',
    isRegravitySelf: true,
    isThemeOnlyPlugin: false,
    canDeleteTheme: false,
    canDeletePlugin: false,
    seeds: { background: '#14161B', foreground: '#DDE3EE', primary: '#3B6CE2', primaryForeground: '#FFFFFF', sidebar: '#171A21', card: '#1C2029', cardStrong: '#222733', success: '#4ADE9B', warning: '#F0C35E', error: '#F27B77' },
    syntax: { keyword: '#A5B4FC', function: '#7CB0FF', string: '#6EE7B7', comment: '#7D8AA3', number: '#FBBF77' },
    swatches: ['#14161B', '#1C2029', '#3B6CE2', '#DDE3EE', '#4ADE9B'],
    wallpaperSurfaces: ['home', 'chat'],
    wallpapers: {
      home: { surface: 'home', src: 'assets/theme-regravity-home-dark.svg', rendering: 'auto', opacity: 0.94, exists: true, valid: true, bytes: 3200 },
      chat: { surface: 'chat', src: 'assets/theme-regravity-chat-dark.svg', rendering: 'auto', opacity: 0.92, exists: true, valid: true, bytes: 2400 },
    },
    bodyContrast: 14.0,
    primaryContrast: 5.0,
    warnings: [],
  },
  {
    key: 'ocean-pack/ocean-light',
    id: 'ocean-light',
    label: 'Ocean Light',
    mode: 'light',
    fileName: 'ocean-light.json',
    filePath: '/mock/plugins/ocean-pack/themes/ocean-light.json',
    fileBytes: 900,
    totalBytes: 900,
    pluginDirName: 'ocean-pack',
    pluginPath: '/mock/plugins/ocean-pack',
    pluginName: 'ocean-pack',
    pluginDisplayName: 'Ocean Pack',
    pluginVersion: '1.0.0',
    isRegravitySelf: false,
    isThemeOnlyPlugin: true,
    canDeleteTheme: true,
    canDeletePlugin: true,
    seeds: { background: '#F4F6FA', foreground: '#161B26', primary: '#2B58D1', primaryForeground: '#FFFFFF', sidebar: '#ECEFF6', card: '#FFFFFF', success: '#16794B', warning: '#9E5B08', error: '#C42B2B' },
    syntax: { keyword: '#5B3CC4', function: '#2450C8', string: '#157347', comment: '#647087', number: '#B45309' },
    swatches: ['#F4F6FA', '#FFFFFF', '#2B58D1', '#161B26', '#16794B'],
    wallpaperSurfaces: [],
    wallpapers: {},
    bodyContrast: 15.8,
    primaryContrast: 6.4,
    warnings: [],
  },
];
const themeCalls = { revealed: [], deleted: [] };
window.addEventListener('message', ({ data }) => {
  if (!data?.method || !data.id) return;
  const { name, arguments: args } = data.params;
  let result = {};
  if (data.method === 'ui/initialize') {
    result = { hostCapabilities: { updateModelContext: {}, message: {} }, hostContext: { locale: 'zh-CN' } };
  } else if (name === 'app_list_sessions') {
    result = { archivedCount: 1, sessions: args.archiveFilter === 'archived' ? sessions.slice(1) : sessions };
  } else if (name === 'app_get_settings') {
    result = { ...mockSettings };
  } else if (name === 'app_set_settings') {
    mockSettings = { ...mockSettings, ...(args || {}) };
    result = { ...mockSettings };
  } else if (name === 'app_list_external_sessions') {
    result = { sessions: [{ ...sessions[0], source: 'codex' }], sourceCounts: { codex: 1 }, totalCount: 1 };
  } else if (name === 'app_get_session_detail') {
    result = { ...sessions[0], messages: [{ role: 'user', content: 'Hello', stepIndex: 1 }] };
  } else if (name === 'app_recycle_sessions') {
    check('filtering must not recycle sessions', true, false);
  } else if (name === 'app_list_themes') {
    result = { pluginsDir: '/mock/plugins', exists: true, pluginCount: new Set(mockThemes.map(t => t.pluginDirName)).size, themeCount: mockThemes.length, themes: mockThemes };
  } else if (name === 'app_get_theme_preview') {
    const found = mockThemes.find(t => t.pluginDirName === args.pluginDirName && t.id === args.themeId) || mockThemes[0];
    result = {
      theme: found,
      wallpaperDataUris: found?.wallpaperSurfaces?.length
        ? {
            home: { dataUri: mockSvgUri, rendering: 'auto', opacity: 0.94, bytes: 3200, mimeType: 'image/svg+xml' },
            chat: { dataUri: mockSvgUri, rendering: 'auto', opacity: 0.92, bytes: 2400, mimeType: 'image/svg+xml' },
          }
        : {},
    };
  } else if (name === 'app_reveal_theme') {
    themeCalls.revealed.push(args);
    result = { revealedPath: '/mock/plugins', target: args.target };
  } else if (name === 'app_delete_theme') {
    themeCalls.deleted.push(args);
    mockThemes = mockThemes.filter(t => args.scope === 'plugin' ? t.pluginDirName !== args.pluginDirName : !(t.pluginDirName === args.pluginDirName && t.id === args.themeId));
    result = { scope: args.scope, trashed: ['/mock/deleted'], backend: 'mock' };
  }
  window.postMessage({ jsonrpc: '2.0', id: data.id, result }, '*');
});

verify(async () => {
  const get = id => document.getElementById(id);
  await settle(350);
  check('idle session footer does not repeat totals', document.querySelector('.status-bar').offsetHeight, 0);
  get('btnToggleCleanMode').click();
  document.querySelector('.session-item-check').click();
  check('selected session enables cleanup', get('btnRecycleSelected').disabled, false);
  document.querySelector('[data-archive="archived"]').click();
  await settle(80);
  check('hidden selections cannot be recycled', get('btnRecycleSelected').disabled, true);
  get('btnToggleCleanMode').click();
  check('one button exits cleanup', get('sessionsBatchBar').classList.contains('hidden'), true);
  document.querySelector('[data-archive="all"]').click();
  await settle(80);
  document.querySelector('.session-item').click();
  await settle(80);
  check('plain messages need no tool or thought filters', document.querySelector('.detail-view-bar').offsetHeight, 0);
  check('attach is the direct action', get('btnAttachHandoff').offsetWidth > 0 && !get('btnCopyHandoff').offsetWidth, true);
  document.querySelector('.session-more').click();
  await settle(80);
  check('menu offers copy, new chat and export', ['btnCopyHandoff', 'btnNewChatHandoff', 'btnExportMd'].every(id => get(id).offsetWidth > 0), true);
  get('sessionMenu').hidePopover();
  get('tabImport').click();
  await settle(80);
  check('one external source needs no selector', !get('impSourceGroup').offsetWidth && get('impSummaryPill').textContent.includes('Codex'), true);
  document.querySelector('.imp-row').click();
  await settle(80);
  check('external chat offers direct attach', get('btnImpAttachHandoff').offsetWidth > 0 && !get('btnImpCopyHandoff').offsetWidth, true);
  get('btnLang').click();
  check('single-source summary uses the session count once', get('impSummaryPill').textContent, 'Codex · 1 session');
  get('tabNetwork').click();
  check('one network check entry', !get('btnRefreshTop').offsetWidth && get('btnNetRun').offsetWidth > 0, true);
  get('tabFeatures').click();
  check('refresh returns on other tabs', get('btnRefreshTop').offsetWidth > 0, true);
  document.querySelector('#rowMemoryAid .info-tip').focus();
  check('plugin help appears on focus', document.querySelector('.info-tip-pop').textContent, get('memoryAidDesc').textContent);

  // Themes manager opt-in, preview, locate, and safe Trash flows
  check('themes tab hidden by default', get('tabThemes').classList.contains('hidden'), true);
  get('chkThemesManager').click();
  await settle(80);
  check('enabling local themes reveals tab', get('tabThemes').classList.contains('hidden'), false);
  get('tabThemes').click();
  await settle(120);
  check('themes list renders both local themes', document.querySelectorAll('.theme-list-card').length, 2);
  check('built-in theme hides delete menu', get('btnThemeMore').classList.contains('hidden'), true);
  check('home preview renders wallpaper layer', Boolean(document.querySelector('.theme-wp-home')), true);
  check('preview stage keeps full height without flex collapse', get('themePreviewStage').offsetHeight >= 240, true);
  document.querySelector('#themeSurfaceGroup [data-surface="chat"]').click();
  get('chkThemeStrong').click();
  await settle(60);
  check('chat strong preview renders contrast veil', Boolean(document.querySelector('.theme-wp-veil')), true);
  get('btnThemeRevealFile').click();
  await settle(60);
  check('locate file invokes reveal tool', themeCalls.revealed.length, 1);
  document.querySelectorAll('.theme-list-card')[1].click();
  await settle(100);
  check('user theme shows delete menu', get('btnThemeMore').classList.contains('hidden'), false);
  get('btnThemeMore').click();
  await settle(60);
  check('theme-only plugin offers single and plugin trash', !get('btnThemeTrashPlugin').classList.contains('hidden'), true);
  get('btnThemeTrashPlugin').click();
  await settle(60);
  check('trash confirmation modal opens', get('themeDeleteModal').open, true);
  get('btnThemeDeleteConfirm').click();
  await settle(100);
  check('trash confirmation removes deleted theme from list', document.querySelectorAll('.theme-list-card').length, 1);
});
