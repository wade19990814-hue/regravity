const sessionItems = [
  {
    id: 'aaaaaaaa-1111-2222-3333-444444444444',
    title: 'Auth Refactor Plan',
    workspace: 'regravity',
    lastActiveMs: Date.UTC(2026, 11, 3, 10, 0),
    sizeBytes: 48 * 1024,
    messageCount: 2,
    hasTranscript: true,
    bookmarkCount: 0,
  },
  {
    id: 'bbbbbbbb-1111-2222-3333-444444444444',
    title: 'CSS Grid Debugging',
    workspace: 'web-app',
    lastActiveMs: Date.UTC(2026, 11, 2, 9, 0),
    sizeBytes: 512 * 1024,
    messageCount: 2,
    hasTranscript: true,
    bookmarkCount: 0,
  },
];

const sessionDetails = {
  'aaaaaaaa-1111-2222-3333-444444444444': {
    id: 'aaaaaaaa-1111-2222-3333-444444444444',
    title: 'Auth Refactor Plan',
    workspace: 'regravity',
    lastActiveMs: Date.UTC(2026, 11, 3, 10, 0),
    sizeBytes: 48 * 1024,
    messageCount: 2,
    messages: [
      {
        stepIndex: 0,
        role: 'user',
        timestampMs: Date.UTC(2026, 11, 3, 9, 50),
        content: 'Please refactor the OAuth token refresh flow',
      },
      {
        stepIndex: 1,
        role: 'assistant',
        timestampMs: Date.UTC(2026, 11, 3, 9, 50, 30),
        model: 'gemini-4-neon-high',
        content: '',
        toolNames: ['run_command'],
      },
      {
        stepIndex: 2,
        role: 'assistant',
        timestampMs: Date.UTC(2026, 11, 3, 9, 50, 40),
        model: 'gemini-4-neon-high',
        content: '',
        toolNames: ['run_command'],
      },
      {
        stepIndex: 3,
        role: 'assistant',
        timestampMs: Date.UTC(2026, 11, 3, 9, 51),
        model: 'gemini-4-neon-high',
        thinking: 'Verify single-flight mutex prevents parallel token exchange.',
        content: 'Use a single-flight mutex:\n```go\nmu.Lock()\n```\nDone.',
        toolNames: ['read_file', 'edit_file'],
      },
    ],
  },
  'bbbbbbbb-1111-2222-3333-444444444444': {
    id: 'bbbbbbbb-1111-2222-3333-444444444444',
    title: 'CSS Grid Debugging',
    workspace: 'web-app',
    lastActiveMs: Date.UTC(2026, 11, 2, 9, 0),
    sizeBytes: 512 * 1024,
    messageCount: 2,
    messages: [
      {
        stepIndex: 0,
        role: 'user',
        timestampMs: Date.UTC(2026, 11, 2, 8, 50),
        content: 'Why is sidebar overflow clipping?',
      },
      {
        stepIndex: 1,
        role: 'assistant',
        timestampMs: Date.UTC(2026, 11, 2, 8, 55),
        model: 'claude-sonnet',
        content: 'Set min-height: 0 on the flex child.',
      },
    ],
  },
};

let savedBookmarks = [];
let exportedCalls = [];
let recycledCalls = [];

localStorage.setItem('autoCheckUpdates', 'off');

window.runtime = { EventsOn() {} };
window.go = {
  app: {
    App: {
      GetVersion: async () => '5.5.0',
      UpdateWindowReady: async () => {},
      GetLocales: async () => [{ Code: 'en', NativeName: 'English' }, { Code: 'zh-CN', NativeName: '简体中文' }],
      GetStatus: async () => ({
        AppDir: 'C:\\Antigravity',
        AppVersion: '2.37.0',
        CurrentLanguage: 'zh-CN',
        SessionMetrics: true,
        EffortSlider: true,
        CompactRehydrate: false,
        HasCleanBackup: true,
      }),
      GetAccountModelsState: async () => ({ enabled: false }),
      ListSessions: async (query, workspace, sortBy) => {
        const q = (query || '').trim().toLowerCase();
        let list = sessionItems.filter(item => !recycledCalls.flat().includes(item.id)).map(item => {
          const bmCount = savedBookmarks.filter(b => b.sessionId === item.id).length;
          let snippet = '';
          let matchCount = 0;
          if (q) {
            const detail = sessionDetails[item.id];
            const hay = (detail?.messages || []).map(m => m.content).join(' ');
            const pos = hay.toLowerCase().indexOf(q);
            if (pos >= 0) {
              snippet = hay.slice(Math.max(0, pos - 16), pos + q.length + 32);
              matchCount = 1;
            }
          }
          return { ...item, bookmarkCount: bmCount, snippet, matchCount };
        });
        if (workspace) list = list.filter(i => i.workspace === workspace);
        if (q) list = list.filter(i => i.title.toLowerCase().includes(q) || i.matchCount > 0);
        if (sortBy === 'size') list.sort((a, b) => b.sizeBytes - a.sizeBytes);
        else if (sortBy === 'oldest') list.sort((a, b) => a.lastActiveMs - b.lastActiveMs);
        else if (sortBy === 'workspace') list.sort((a, b) => (a.workspace || 'zzz').localeCompare(b.workspace || 'zzz'));
        else list.sort((a, b) => b.lastActiveMs - a.lastActiveMs);
        return {
          totalCount: sessionItems.length - recycledCalls.flat().length,
          totalSizeBytes: list.reduce((acc, s) => acc + s.sizeBytes, 0),
          bookmarkCount: savedBookmarks.length,
          workspaces: ['regravity', 'web-app'],
          sessions: list,
        };
      },
      GetSessionDetail: async (id) => {
        const base = sessionDetails[id];
        const sessBm = savedBookmarks.find(b => b.sessionId === id && b.stepIndex < 0);
        return {
          ...base,
          sessionBookmarked: Boolean(sessBm),
          sessionBookmarkId: sessBm ? sessBm.id : '',
          sessionNote: sessBm ? sessBm.note : '',
          messages: base.messages.map(m => {
            const bm = savedBookmarks.find(b => b.sessionId === id && b.stepIndex === m.stepIndex);
            return bm ? { ...m, bookmarked: true, bookmarkId: bm.id, note: bm.note } : { ...m, bookmarked: false };
          }),
        };
      },
      GetSessionMarkdown: async (id, includeTools) => `# ${sessionDetails[id].title}\nTools=${includeTools}`,
      ExportSessionMarkdown: async (id, includeTools) => {
        exportedCalls.push({ id, includeTools });
        return 'C:\\Exports\\auth-refactor.md';
      },
      ListSessionBookmarks: async (query) => {
        const q = (query || '').trim().toLowerCase();
        return savedBookmarks.filter(b => !q || (b.note + b.excerpt + b.sessionTitle).toLowerCase().includes(q));
      },
      SaveSessionBookmark: async (req) => {
        const id = req.id || 'bm-' + (savedBookmarks.length + 1);
        const bm = { ...req, id, createdAtMs: Date.now(), updatedAtMs: Date.now() };
        const idx = savedBookmarks.findIndex(b => b.id === id);
        if (idx >= 0) savedBookmarks[idx] = bm;
        else savedBookmarks.push(bm);
        return bm;
      },
      DeleteSessionBookmark: async (id) => {
        savedBookmarks = savedBookmarks.filter(b => b.id !== id);
      },
      RecycleSessions: async (ids) => {
        recycledCalls.push(ids);
        return { recycledIds: ids, freedBytes: 512 * 1024, failed: [] };
      },
    },
  },
};

verify(async () => {
  await settle(60);
  const byId = id => document.getElementById(id);

  // Switch to Sessions tab
  byId('navSessions').click();
  await settle(80);
  check('sessions panel is visible', byId('sessionsPanel').classList.contains('hidden'), false);
  check('action row is hidden on sessions tab', byId('actionRow').classList.contains('hidden'), true);
  check('both sessions render in list', byId('sessionsList').querySelectorAll('.session-item').length, 2);
  check('first session detail loads automatically', byId('sessionDetailTitle').textContent, 'Auth Refactor Plan');
  check('code block renders safely in detail', byId('sessionMessages').querySelectorAll('.session-code-block').length, 1);
  check('consecutive tool-only steps collapse into 1 compact group', byId('sessionMessages').querySelectorAll('.session-tool-group').length, 1);
  check('thinking block is hidden by default', byId('sessionMessages').querySelectorAll('.session-thinking').length, 0);

  // Toggle tools off hides collapsed tool group and tool chips
  byId('sessionShowTools').click();
  await settle(30);
  check('hiding tools removes tool groups', byId('sessionMessages').querySelectorAll('.session-tool-group').length, 0);
  check('hiding tools removes tool chips', byId('sessionMessages').querySelectorAll('.session-tool-chip').length, 0);
  byId('sessionShowTools').click();
  await settle(30);

  // Toggle thinking on reveals collapsible thinking block
  byId('sessionShowThinking').click();
  await settle(30);
  check('showing thinking renders thinking block', byId('sessionMessages').querySelectorAll('.session-thinking').length, 1);
  byId('sessionShowThinking').click();
  await settle(30);

  // Group by project renders group headers
  byId('sessionsSort').value = 'workspace';
  byId('sessionsSort').dispatchEvent(new Event('change'));
  await settle(60);
  check('project grouping renders 2 project headers', byId('sessionsList').querySelectorAll('.session-group-header').length, 2);

  // Bookmark whole session from header button
  byId('sessionBookmarkBtn').click();
  await settle(30);
  byId('sessionBookmarkBar').querySelector('.session-note-input').value = 'Core auth session';
  byId('sessionBookmarkBar').querySelector('.btn-primary').click();
  await settle(80);
  check('whole session bookmark button switches to saved state', byId('sessionBookmarkBtn').classList.contains('is-saved'), true);

  // Sort by size puts larger session first
  byId('sessionsSort').value = 'size';
  byId('sessionsSort').dispatchEvent(new Event('change'));
  await settle(60);
  check('size sort puts 512 KB session first',
    byId('sessionsList').querySelector('.session-item-title').textContent, 'CSS Grid Debugging');

  // Full-text search filters and highlights
  byId('sessionsSearch').value = 'single-flight';
  byId('sessionsSearch').dispatchEvent(new Event('input'));
  await settle(260);
  check('full-text search narrows to 1 session', byId('sessionsList').querySelectorAll('.session-item').length, 1);
  check('search snippet highlights hit', byId('sessionsList').querySelectorAll('.session-hit').length > 0, true);
  byId('sessionsSearch').value = '';
  byId('sessionsSearch').dispatchEvent(new Event('input'));
  await settle(260);

  // Bookmark a message with a note
  const bmBtn = byId('sessionMessages').querySelector('article[data-step-index="3"] .session-bm-btn');
  bmBtn.click();
  await settle(30);
  const noteInput = byId('sessionMessages').querySelector('.session-note-input');
  noteInput.value = 'Remember single-flight lock';
  byId('sessionMessages').querySelector('.session-note-editor .btn-primary').click();
  await settle(80);
  check('bookmark count badge updates to 2', byId('sessionsBookmarkBadge').textContent, '2');
  check('bookmark note banner renders in detail',
    byId('sessionMessages').textContent.includes('Remember single-flight lock'), true);

  // Switch to Bookmarks sub-view and verify saved entries
  byId('sessionsTabBookmarks').click();
  await settle(60);
  check('bookmarks view shows 2 saved cards', byId('sessionsBookmarkList').querySelectorAll('.bookmark-card').length, 2);

  // Jump back to original session
  byId('sessionsBookmarkList').querySelector('.bookmark-actions .btn-outline').click();
  await settle(80);
  check('jumping from bookmark returns to all-sessions view',
    byId('sessionsAllView').classList.contains('hidden'), false);

  // Export Markdown
  byId('sessionShowTools').checked = true;
  byId('sessionExportMd').click();
  await settle(60);
  check('export called with includeTools=true', exportedCalls.length === 1 && exportedCalls[0].includeTools === true, true);

  // Batch cleanup moves selected session to Recycle Bin after confirmation
  byId('sessionsCleanToggle').click();
  await settle(30);
  check('cleanup bar becomes visible', byId('sessionsCleanBar').classList.contains('hidden'), false);
  const secondCheckbox = byId('sessionsList').querySelector('.session-item[data-session-id="bbbbbbbb-1111-2222-3333-444444444444"] .session-check');
  secondCheckbox.click();
  await settle(30);
  byId('sessionsRecycleSelected').click();
  await settle(30);
  check('recycle confirm modal opens', byId('sessionsRecycleModal').open, true);
  byId('btnSessionsRecycleConfirm').click();
  await settle(80);
  check('recycle backend invoked once for session B',
    recycledCalls.length === 1 && recycledCalls[0][0] === 'bbbbbbbb-1111-2222-3333-444444444444', true);
  check('remaining list drops to 1 session', byId('sessionsList').querySelectorAll('.session-item').length, 1);

  // English setup language translates panel labels cleanly
  byId('setupLanguage').value = 'en';
  byId('setupLanguage').dispatchEvent(new Event('change'));
  await settle(40);
  check('sessions title switches to English', byId('sessionsTitle').textContent, 'Sessions');
  check('sessions refresh button switches to English', byId('sessionsRefresh').textContent, 'Refresh');
});
