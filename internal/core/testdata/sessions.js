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
    archived: true,
    bookmarkCount: 0,
  },
  {
    id: 'ff07bb9e-fc60-47aa-957d-c4791db32500',
    title: 'ff07bb9e',
    workspace: 'regravity',
    lastActiveMs: Date.UTC(2026, 11, 3, 10, 5),
    sizeBytes: 256 * 1024,
    messageCount: 1,
    hasTranscript: true,
    isSubagent: true,
    archived: true,
    agentName: 'research',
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
        thinking: 'Verify **single-flight** mutex prevents `parallel_token_exchange` races.',
        content: [
          '## Refactor Summary',
          'Use a **single-flight** mutex for `foo_bar_baz` and check [docs](https://example.com/docs) plus [gui.go](file:///D:/regravity/internal/app/gui.go).',
          'Ignore unsafe [xss](javascript:alert(1)) and literal <scr' + 'ipt>alert(1)</scr' + 'ipt> tags.',
          '1. **输出位置与命名**：默认另存为 `output.pdf`',
          '2. ~~old step~~ replaced by *new step*',
          '- [x] Add lock',
          '- [ ] Run tests',
          '> Quoted **note**',
          '| Step | Status |',
          '| --- | :---: |',
          '| Lock | **OK** |',
          '```go',
          'mu.Lock()',
          '```',
          'Done.',
        ].join('\n'),
        toolNames: ['read_file', 'edit_file'],
      },
      {
        stepIndex: 4,
        role: 'assistant',
        timestampMs: Date.UTC(2026, 11, 3, 9, 52),
        model: 'gemini-4-neon-high',
        thinking: 'Double-check edge case without emitting user-facing text.',
        content: '',
        toolNames: [],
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
    archived: true,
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
  'ff07bb9e-fc60-47aa-957d-c4791db32500': {
    id: 'ff07bb9e-fc60-47aa-957d-c4791db32500',
    title: 'ff07bb9e',
    workspace: 'regravity',
    lastActiveMs: Date.UTC(2026, 11, 3, 10, 5),
    sizeBytes: 256 * 1024,
    messageCount: 1,
    isSubagent: true,
    agentName: 'research',
    messages: [
      {
        stepIndex: 0,
        role: 'user',
        timestampMs: Date.UTC(2026, 11, 3, 10, 4),
        content: 'Inspect internal packages for dead code.',
      },
    ],
  },
};

let savedBookmarks = [];
let savedNotes = [];
let companionPluginInstalled = false;
let exportedCalls = [];
let recycledCalls = [];
let saveBookmarkGate = null;
let extraCaseVariantSession = null;
let hideUsageTargetFromSessions = false;

localStorage.setItem('autoCheckUpdates', 'off');

let openedUrls = [];
let copiedTexts = [];
try {
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async text => { copiedTexts.push(text); } },
    configurable: true,
  });
} catch {}
window.runtime = {
  EventsOn() {},
  BrowserOpenURL(url) { openedUrls.push(url); },
  ClipboardSetText(text) { copiedTexts.push(text); return true; },
};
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
      GetCompanionPlugin: async () => ({ available: true, installed: companionPluginInstalled }),
      InstallCompanionPlugin: async () => {
        companionPluginInstalled = true;
        return { available: true, installed: true, autoUpdate: true };
      },
      GetUsageDashboard: async () => ({
        range: '30d',
        summary: { input: 1000, thinking: 500, output: 300, cacheRead: 200, cacheWrite: 0, cache: 200, total: 2000, estimatedCostUsd: 0.42, turns: 4, conversations: 2 },
        activity: [],
        trend: [],
        models: [
          { model: 'gemini-4-neon-high', input: 800, thinking: 400, output: 200, cacheRead: 100, cacheWrite: 0, cache: 100, total: 1500, estimatedCostUsd: 0.31, turns: 3 },
          { model: 'claude-sonnet', input: 200, thinking: 100, output: 100, cacheRead: 100, cacheWrite: 0, cache: 100, total: 500, estimatedCostUsd: 0.11, turns: 1 },
        ],
        workspaces: [
          { workspace: 'regravity', input: 800, thinking: 400, output: 200, cacheRead: 100, cacheWrite: 0, cache: 100, total: 1500, estimatedCostUsd: 0.31, turns: 3, conversations: 1 },
          { workspace: 'web-app', input: 200, thinking: 100, output: 100, cacheRead: 100, cacheWrite: 0, cache: 100, total: 500, estimatedCostUsd: 0.11, turns: 1, conversations: 1 },
        ],
        cacheAlerts: [
          { id: 'bbbbbbbb-1111-2222-3333-444444444444', title: 'CSS Grid Debugging', workspace: 'web-app', issues: ['cache_drop', 'model_switch'], avgCacheRate: 0.14, drops: 2, switches: 1, turns: 6, total: 1200 },
        ],
        conversations: [
          {
            id: 'bbbbbbbb-1111-2222-3333-444444444444',
            title: 'CSS Grid Debugging',
            workspace: 'web-app',
            lastActiveMs: Date.UTC(2026, 11, 2, 9, 0),
            input: 600, thinking: 300, output: 200, cacheRead: 100, cacheWrite: 0, cache: 100, total: 1200, turns: 2,
            models: [{ model: 'claude-sonnet', input: 600, thinking: 300, output: 200, cacheRead: 100, cacheWrite: 0, cache: 100, total: 1200, turns: 2 }],
          },
          {
            id: 'aaaaaaaa-1111-2222-3333-444444444444',
            title: 'Auth Refactor Plan',
            workspace: 'regravity',
            lastActiveMs: Date.UTC(2026, 11, 1, 8, 0),
            input: 3000, thinking: 1200, output: 800, cacheRead: 500, cacheWrite: 0, cache: 500, total: 5500, turns: 9,
            models: [
              { model: 'gemini-4-neon-high', input: 2800, thinking: 1100, output: 700, cacheRead: 400, cacheWrite: 0, cache: 400, total: 5000, turns: 8 },
              { model: 'claude-sonnet', input: 200, thinking: 100, output: 100, cacheRead: 100, cacheWrite: 0, cache: 100, total: 500, turns: 1 },
            ],
          },
          {
            id: 'ff07bb9e-fc60-47aa-957d-c4791db32500',
            title: 'ff07bb9e',
            workspace: 'regravity',
            lastActiveMs: Date.UTC(2026, 11, 3, 10, 5),
            isSubagent: true,
            agentName: 'research',
            input: 200, thinking: 50, output: 50, cacheRead: 0, cacheWrite: 0, cache: 0, total: 300, turns: 1,
            models: [{ model: 'gemini-4-neon-high', input: 200, thinking: 50, output: 50, cacheRead: 0, cacheWrite: 0, cache: 0, total: 300, turns: 1 }],
          },
        ],
        meta: { scannedCount: 2, cachedCount: 0, durationMs: 5 },
      }),
      GetUsageConversationTurns: async (id) => id === 'bbbbbbbb-1111-2222-3333-444444444444' ? [
        { index: 1, timestampMs: Date.UTC(2026, 11, 2, 8, 50), model: 'gemini-4-neon-high', responseModel: 'vendor/neon', input: 4000, thinking: 100, output: 100, cacheRead: 36000, cacheWrite: 0, total: 40200, cacheRate: 0.9 },
        { index: 2, timestampMs: Date.UTC(2026, 11, 2, 8, 51), model: 'gemini-4-neon-high', input: 10000, thinking: 50, output: 150, cacheRead: 80000, cacheWrite: 0, total: 90200, cacheRate: 0.89 },
        { index: 3, timestampMs: Date.UTC(2026, 11, 2, 8, 52), model: 'claude-sonnet', input: 81000, thinking: 50, output: 150, cacheRead: 9000, cacheWrite: 0, total: 90200, cacheRate: 0.1 },
        { index: 4, timestampMs: Date.UTC(2026, 11, 2, 8, 53), model: 'claude-sonnet', input: 20000, thinking: 50, output: 150, cacheRead: 20000, cacheWrite: 0, total: 40200, cacheRate: 0.5 },
        { index: 5, timestampMs: Date.UTC(2026, 11, 2, 8, 54), model: 'claude-sonnet', input: 4000, thinking: 50, output: 150, cacheRead: 36000, cacheWrite: 0, total: 40200, cacheRate: 0.9 },
        { index: 6, timestampMs: Date.UTC(2026, 11, 2, 9, 6), model: 'claude-sonnet', input: 38000, thinking: 50, output: 150, cacheRead: 2000, cacheWrite: 0, total: 40200, cacheRate: 0.05 },
      ] : [],
      ListSessions: async (query, workspace, sortBy) => {
        const q = (query || '').trim().toLowerCase();
        const available = hideUsageTargetFromSessions ? sessionItems.filter(s => s.id !== 'bbbbbbbb-1111-2222-3333-444444444444') : sessionItems;
        const allItems = extraCaseVariantSession ? [...available, extraCaseVariantSession] : available;
        let list = allItems.filter(item => !recycledCalls.flat().includes(item.id)).map(item => {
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
        else if (sortBy === 'workspace') {
          list.sort((a, b) => {
            const wi = (a.workspace || '').toLowerCase();
            const wj = (b.workspace || '').toLowerCase();
            if ((wi === '') !== (wj === '')) return wi !== '' ? -1 : 1;
            if (wi !== wj) return wi < wj ? -1 : 1;
            return b.lastActiveMs - a.lastActiveMs;
          });
        }
        else list.sort((a, b) => b.lastActiveMs - a.lastActiveMs);
        const remainingAll = allItems.filter(item => !recycledCalls.flat().includes(item.id));
        return {
          totalCount: remainingAll.length,
          archivedCount: remainingAll.filter(item => item.archived).length,
          subagentCount: remainingAll.filter(item => item.isSubagent).length,
          subagentArchivedCount: remainingAll.filter(item => item.isSubagent && item.archived).length,
          subagentSizeBytes: remainingAll.filter(item => item.isSubagent).reduce((acc, s) => acc + s.sizeBytes, 0),
          totalSizeBytes: remainingAll.reduce((acc, s) => acc + s.sizeBytes, 0),
          bookmarkCount: savedBookmarks.length,
          workspaces: ['regravity', 'web-app'],
          workspaceCounts: { regravity: remainingAll.filter(i => i.workspace === 'regravity').length, 'web-app': remainingAll.filter(i => i.workspace === 'web-app').length },
          sessions: list,
        };
      },
      GetSessionDetail: async (id) => {
        const base = sessionDetails[id];
        const sessBm = savedBookmarks.find(b => b.sessionId === id && b.role === 'session');
        const pinnedItems = savedBookmarks.filter(b => b.sessionId === id && b.role !== 'session');
        return {
          ...base,
          sessionBookmarked: Boolean(sessBm),
          sessionBookmarkId: sessBm ? sessBm.id : '',
          sessionNote: sessBm ? sessBm.note : '',
          pinnedItems,
          messages: base.messages.map(m => {
            const bm = savedBookmarks.find(b => b.sessionId === id && b.stepIndex === m.stepIndex && !b.isSelection && b.role !== 'note');
            return bm ? { ...m, bookmarked: true, bookmarkId: bm.id, note: bm.note, pinnedToMemory: Boolean(bm.pinnedToMemory) } : { ...m, bookmarked: false };
          }),
        };
      },
      GetSessionMarkdown: async (id, includeTools, includeThinking) => `# ${sessionDetails[id].title}\nTools=${includeTools} Thinking=${Boolean(includeThinking)}`,
      GetSessionHandoff: async (id) => `# Session Handoff: ${sessionDetails[id].title}\n`,
      ExportSessionMarkdown: async (id, includeTools, includeThinking) => {
        exportedCalls.push({ id, includeTools, includeThinking: Boolean(includeThinking) });
        return 'C:\\Exports\\auth-refactor.md';
      },
      ListSessionBookmarks: async (query) => {
        const q = (query || '').trim().toLowerCase();
        return savedBookmarks.filter(b => !q || (b.note + b.excerpt + b.sessionTitle).toLowerCase().includes(q));
      },
      SaveSessionBookmark: async (req) => {
        if (saveBookmarkGate) {
          const gate = saveBookmarkGate;
          saveBookmarkGate = null;
          await gate;
        }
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
      ListNotes: async (query) => {
        const q = (query || '').trim().toLowerCase();
        return savedNotes.filter(n => !q || (n.title + n.content + (n.sessionTitle || '') + (n.workspace || '') + (n.sessionId || '')).toLowerCase().includes(q));
      },
      SaveNote: async (req) => {
        if (req.content === 'failed draft') throw new Error('Notes unavailable');
        const existingIdx = savedNotes.findIndex(n => (req.id && n.id === req.id) || (!req.id && req.sourcePinId && n.sourcePinId === req.sourcePinId));
        const now = Date.now();
        if (existingIdx >= 0) {
          savedNotes[existingIdx] = { ...savedNotes[existingIdx], ...req, updatedAtMs: now };
          return savedNotes[existingIdx];
        }
        const note = {
          id: req.id || 'note-' + (savedNotes.length + 1),
          title: req.title || (req.content || '').split('\n')[0] || 'Untitled note',
          content: req.content || '',
          sessionId: req.sessionId || '',
          sessionTitle: req.sessionTitle || '',
          workspace: req.workspace || '',
          sourcePinId: req.sourcePinId || '',
          createdAtMs: now,
          updatedAtMs: now,
        };
        savedNotes.unshift(note);
        return note;
      },
      DeleteNote: async (id) => {
        savedNotes = savedNotes.filter(n => n.id !== id);
      },
      ConvertBookmarkToNote: async (bookmarkId) => {
        const bm = savedBookmarks.find(b => b.id === bookmarkId);
        if (!bm) throw new Error('bookmark not found');
        const existing = savedNotes.find(n => n.sourcePinId === bm.id);
        const now = Date.now();
        if (existing) return existing;
        const note = {
          id: 'note-' + (savedNotes.length + 1),
          title: bm.note || bm.excerpt,
          content: bm.excerpt || bm.note,
          sessionId: bm.sessionId || '',
          sessionTitle: bm.sessionTitle || '',
          workspace: bm.workspace || '',
          sourcePinId: bm.id,
          createdAtMs: now,
          updatedAtMs: now,
        };
        savedNotes.unshift(note);
        return note;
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
  check('subagents are hidden by default', byId('sessionsList').querySelectorAll('.session-subagent-pill').length, 0);
  check('summary pill shows archived count', byId('sessionsSummary').textContent.includes('含 1 已归档'), true);

  // Toggle Show subagents on -> reveals subagent row with badge, then toggling off hides it again.
  byId('sessionsShowSubagents').click();
  await settle(40);
  check('enabling Show subagents reveals subagent session', byId('sessionsList').querySelectorAll('.session-item').length, 3);
  check('summary includes both archives when subagents are shown', byId('sessionsSummary').textContent.includes('含 2 已归档'), true);
  check('subagent pill renders role name', byId('sessionsList').querySelector('.session-subagent-pill')?.textContent, '子代理 · research');
  byId('sessionsList').querySelector('[data-session-id="ff07bb9e-fc60-47aa-957d-c4791db32500"]').click();
  await settle(60);
  check('subagent detail shows subagent pill', byId('sessionDetailMeta').querySelector('.session-subagent-pill')?.textContent, '子代理 · research');
  byId('sessionsShowSubagents').click();
  await settle(60);
  check('disabling Show subagents hides subagent session again', byId('sessionsList').querySelectorAll('.session-item').length, 2);
  check('disabling Show subagents moves selection to a visible session', byId('sessionDetailTitle').textContent, 'Auth Refactor Plan');
  check('archived badge renders on archived list item',
    byId('sessionsList').querySelectorAll('.session-item.is-archived .session-archived-pill').length, 1);
  check('first session detail loads automatically', byId('sessionDetailTitle').textContent, 'Auth Refactor Plan');
  check('code block renders safely in detail', byId('sessionMessages').querySelectorAll('.session-code-block').length, 1);
  check('code block renders language badge', byId('sessionMessages').querySelector('.session-code-lang')?.textContent, 'go');
  check('markdown heading renders in detail', byId('sessionMessages').querySelector('.md-h2')?.textContent, 'Refactor Summary');
  check('markdown bold around CJK punctuation renders cleanly',
    [...byId('sessionMessages').querySelectorAll('strong')].some(el => el.textContent === '输出位置与命名'), true);
  check('markdown italic renders cleanly without breaking snake_case',
    [...byId('sessionMessages').querySelectorAll('em')].map(el => el.textContent).join(','), 'new step');
  check('markdown inline code renders cleanly',
    [...byId('sessionMessages').querySelectorAll('.md-inline-code')].some(el => el.textContent === 'foo_bar_baz'), true);
  check('markdown strikethrough renders', byId('sessionMessages').querySelector('.md-del')?.textContent, 'old step');
  check('markdown ordered and unordered lists render',
    byId('sessionMessages').querySelectorAll('.md-ol .md-li').length === 2 &&
    byId('sessionMessages').querySelectorAll('.md-ul .md-task-li').length === 2, true);
  check('markdown checked task item renders', byId('sessionMessages').querySelectorAll('.md-task-box.is-checked').length, 1);
  check('markdown blockquote renders', byId('sessionMessages').querySelectorAll('.md-quote').length, 1);
  check('markdown table renders header and body cells',
    byId('sessionMessages').querySelectorAll('.md-table thead th').length === 2 &&
    byId('sessionMessages').querySelectorAll('.md-table tbody td').length === 2, true);
  check('markdown file link renders as safe file pill',
    byId('sessionMessages').querySelector('.md-file-ref')?.textContent, 'gui.go');
  check('unsafe javascript link and script tag are neutralized',
    byId('sessionMessages').querySelectorAll('a[href^="javascript:"], script, img').length, 0);
  const extLink = byId('sessionMessages').querySelector('a.md-link');
  check('markdown external https link renders', extLink?.getAttribute('href'), 'https://example.com/docs');
  extLink?.click();
  check('clicking external link invokes BrowserOpenURL', openedUrls[0], 'https://example.com/docs');
  const codeCopyBtn = byId('sessionMessages').querySelector('.session-code-copy');
  check('code block renders copy button', Boolean(codeCopyBtn), true);
  codeCopyBtn?.click();
  await settle(20);
  check('clicking code copy button copies code text', copiedTexts.includes('mu.Lock()'), true);
  check('consecutive tool-only steps collapse into 1 compact group', byId('sessionMessages').querySelectorAll('.session-tool-group').length, 1);
  check('thinking block is hidden by default', byId('sessionMessages').querySelectorAll('.session-thinking').length, 0);
  check('thinking-only assistant step does not render blank card when thinking is hidden',
    byId('sessionMessages').querySelectorAll('article[data-step-index="4"]').length, 0);

  // Toggle tools off hides collapsed tool group and tool chips
  byId('sessionShowTools').click();
  await settle(30);
  check('hiding tools removes tool groups', byId('sessionMessages').querySelectorAll('.session-tool-group').length, 0);
  check('hiding tools removes tool chips', byId('sessionMessages').querySelectorAll('.session-tool-chip').length, 0);
  byId('sessionShowTools').click();
  await settle(30);

  // Toggle thinking on reveals collapsible thinking blocks (including thinking-only step)
  byId('sessionShowThinking').click();
  await settle(30);
  check('showing thinking renders both thinking blocks', byId('sessionMessages').querySelectorAll('.session-thinking').length, 2);
  check('thinking block renders markdown bold and inline code',
    Boolean(byId('sessionMessages').querySelector('.session-thinking-body strong')) &&
    byId('sessionMessages').querySelector('.session-thinking-body .md-inline-code')?.textContent === 'parallel_token_exchange', true);
  byId('sessionShowThinking').click();
  await settle(30);

  // Group by project merges case-variant workspaces into one group header
  extraCaseVariantSession = {
    id: 'cccccccc-1111-2222-3333-444444444444',
    title: 'Case Variant Session',
    workspace: 'Regravity',
    lastActiveMs: Date.UTC(2026, 11, 3, 9, 0),
    sizeBytes: 12 * 1024,
    messageCount: 1,
    hasTranscript: true,
    bookmarkCount: 0,
  };
  byId('sessionsSort').value = 'workspace';
  byId('sessionsSort').dispatchEvent(new Event('change'));
  await settle(60);
  check('project grouping merges case-variant workspaces into 2 headers',
    byId('sessionsList').querySelectorAll('.session-group-header').length, 2);
  check('merged project group shows combined count of 2',
    byId('sessionsList').querySelector('.session-group-header .session-group-count').textContent, '2');
  extraCaseVariantSession = null;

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

  // Full-text search filters, highlights, and supports in-reader match navigation
  byId('sessionShowThinking').click();
  await settle(20);
  byId('sessionsSearch').value = 'single-flight';
  byId('sessionsSearch').dispatchEvent(new Event('input'));
  await settle(260);
  check('full-text search narrows to 1 session', byId('sessionsList').querySelectorAll('.session-item').length, 1);
  check('search snippet highlights hit', byId('sessionsList').querySelectorAll('.session-hit').length > 0, true);
  check('search highlights hit inside formatted markdown',
    byId('sessionMessages').querySelectorAll('strong .session-hit').length > 0, true);
  check('in-reader hit navigator reveals match counter',
    !byId('sessionHitNav').classList.contains('hidden') && byId('sessionHitLabel').textContent.includes('1 / 2'), true);
  byId('sessionHitNext').click();
  await settle(20);
  check('next match button advances counter to 2 / 2',
    byId('sessionHitLabel').textContent.includes('2 / 2'), true);
  byId('sessionShowThinking').click();
  await settle(20);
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
  check('bookmark excerpt renders markdown formatting',
    Boolean(byId('sessionsBookmarkList').querySelector('.bookmark-excerpt strong')) &&
    Boolean(byId('sessionsBookmarkList').querySelector('.bookmark-excerpt .session-code-block')), true);

  // Jump back to original session
  byId('sessionsBookmarkList').querySelector('.bookmark-actions .btn-outline').click();
  await settle(80);
  check('jumping from bookmark returns to all-sessions view',
    byId('sessionsAllView').classList.contains('hidden'), false);

  // Export Markdown and verify includeThinking + privacy mask redacts status path, note editors, and keeps stable aliases
  byId('sessionShowTools').checked = true;
  byId('sessionShowThinking').checked = true;
  const more = document.querySelector('.session-more');
  check('secondary actions start collapsed', byId('sessionExportMd').getClientRects().length, 0);
  more.click();
  await settle(60);
  const menu = byId('sessionMenu');
  const rect = menu.getBoundingClientRect();
  check('session actions stay inside the window', menu.matches(':popover-open') &&
    rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight, true);
  byId('sessionExportMd').click();
  check('export closes the action menu', menu.matches(':popover-open'), false);
  await settle(60);
  check('export called with includeTools=true and includeThinking=true',
    exportedCalls.length === 1 && exportedCalls[0].includeTools === true && exportedCalls[0].includeThinking === true, true);
  byId('sessionShowThinking').checked = false;
  check('export status shows path before privacy mask', byId('sessionsStatus').textContent.includes('auth-refactor.md'), true);

  // Open whole-session note editor, then turn on privacy mask
  byId('sessionBookmarkBtn').click();
  await settle(30);
  check('session note editor opens before privacy mask',
    Boolean(byId('sessionBookmarkBar').querySelector('.session-note-input')), true);
  const privacyToggle = byId('accountPrivacy');
  const remark = byId('sessionBookmarkBar').querySelector('.session-note-input');
  remark.value = 'Unfinished remark';
  remark.dispatchEvent(new Event('input'));
  privacyToggle.checked = true;
  privacyToggle.dispatchEvent(new Event('change'));
  await settle(40);
  check('masked conversation hides message filters and cleanup', !document.querySelector('.session-view-bar').getClientRects().length &&
    byId('sessionsCleanToggle').classList.contains('hidden') && byId('sessionRecycleOne').classList.contains('hidden'), true);
  check('privacy mask hides export filename in status bar',
    byId('sessionsStatus').textContent.includes('auth-refactor.md'), false);
  check('privacy mask hides whole-session note editor',
    Boolean(byId('sessionBookmarkBar').querySelector('.session-note-input')), false);
  check('privacy mask disables whole-session bookmark button',
    byId('sessionBookmarkBtn').disabled, true);

  // Both bookmarks from session A must share the same stable masked session label, and note edit stays blocked
  byId('sessionsTabBookmarks').click();
  await settle(60);
  const maskedBmTitles = [...byId('sessionsBookmarkList').querySelectorAll('.bookmark-session-title')].map(n => n.textContent);
  check('bookmarks from same session share stable masked label',
    maskedBmTitles.length === 2 && maskedBmTitles[0] === maskedBmTitles[1], true);
  check('bookmark edit button disabled under privacy mask',
    byId('sessionsBookmarkList').querySelector('.bookmark-actions .btn-ghost').disabled, true);
  check('bookmark delete button disabled under privacy mask',
    byId('sessionsBookmarkList').querySelector('.bookmark-actions .btn-danger-ghost').disabled, true);
  byId('sessionsTabAll').click();
  await settle(40);
  privacyToggle.checked = false;
  privacyToggle.dispatchEvent(new Event('change'));
  await settle(40);

  // Switching session while a bookmark save is in flight must not revert detail back to session A
  let releaseSave;
  saveBookmarkGate = new Promise(resolve => { releaseSave = resolve; });
  check('unmask restores the unsaved remark', byId('sessionBookmarkBar').querySelector('.session-note-input')?.value, 'Unfinished remark');
  byId('sessionBookmarkBar').querySelector('.session-note-input').value = 'Delayed note';
  byId('sessionBookmarkBar').querySelector('.btn-primary').click();
  await settle(20);
  byId('sessionsList').querySelector('.session-item[data-session-id="bbbbbbbb-1111-2222-3333-444444444444"]').click();
  await settle(60);
  check('detail switched to session B before delayed save resolves',
    byId('sessionDetailTitle').textContent, 'CSS Grid Debugging');
  check('archived session detail shows archived badge',
    Boolean(byId('sessionDetailMeta').querySelector('.session-archived-pill')), true);
  releaseSave();
  await settle(80);
  check('delayed bookmark save for session A does not overwrite session B detail',
    byId('sessionDetailTitle').textContent, 'CSS Grid Debugging');
  byId('sessionsList').querySelector('.session-item[data-session-id="aaaaaaaa-1111-2222-3333-444444444444"]').click();
  await settle(60);

  // Jumping from Session Usage opens the target session directly in Sessions (clearing active filters)
  byId('sessionsArchiveFilter').value = 'active';
  byId('sessionsArchiveFilter').dispatchEvent(new Event('change'));
  await settle(20);
  byId('navUsage').click();
  await settle(60);

  // Recent Conversations filters, sorting, model subtotal, subagent toggle, cost & cache check
  check('usage total sub-label renders estimated API cost',
    byId('usageTotalSub').textContent.includes('$0.42'), true);
  check('usage workspaces breakdown renders rows',
    !byId('usageWorkspacesCard').classList.contains('hidden') &&
    byId('usageWorkspacesBody').querySelectorAll('tr').length === 2, true);
  check('usage cache health check card renders alert row',
    !byId('usageCacheAlertsCard').classList.contains('hidden') &&
    byId('usageCacheAlertsList').querySelectorAll('.usage-cache-alert-row').length === 1, true);
  check('usage recent conversations hide subagents by default',
    byId('usageConversations').querySelectorAll('.usage-conv-item').length, 2);
  check('usage recent summary pill stays empty when unfiltered',
    byId('usageConvSummary').textContent, '');
  byId('usageShowSubagents').click();
  await settle(20);
  check('enabling usage Show subagents reveals subagent conversation',
    byId('usageConversations').querySelectorAll('.usage-conv-item').length, 3);
  check('usage subagent row shows subagent badge',
    byId('usageConversations').querySelector('.session-subagent-pill')?.textContent, '子代理 · research');
  byId('usageShowSubagents').click();
  await settle(20);

  byId('usageConvSort').value = 'tokens';
  byId('usageConvSort').dispatchEvent(new Event('change'));
  await settle(20);
  check('sorting usage conversations by tokens puts highest consumer first',
    byId('usageConversations').querySelector('.usage-conv-title')?.textContent, 'Auth Refactor Plan');

  byId('usageConvModel').value = 'claude-sonnet';
  byId('usageConvModel').dispatchEvent(new Event('change'));
  await settle(20);
  check('filtering by model sorts by that model usage and shows subtotal',
    byId('usageConversations').querySelector('.usage-conv-title')?.textContent === 'CSS Grid Debugging' &&
    byId('usageConvSummary').textContent.includes('2 / 2'), true);

  byId('usageConvWorkspace').value = 'regravity';
  byId('usageConvWorkspace').dispatchEvent(new Event('change'));
  await settle(20);
  check('workspace filter narrows recent conversations to 1 match',
    byId('usageConversations').querySelectorAll('.usage-conv-item').length, 1);

  byId('usageConvSearch').value = 'no-such-title';
  byId('usageConvSearch').dispatchEvent(new Event('input'));
  await settle(20);
  check('non-matching title search shows empty filter state',
    byId('usageConversations').querySelectorAll('.usage-conv-item').length, 0);

  privacyToggle.click();
  check('masked search keeps the current filter', !byId('usageConvSearch').value &&
    !byId('usageConversations').querySelector('.usage-conv-item') &&
    !byId('usageConvWorkspace').textContent.includes('regravity'), true);
  privacyToggle.click();
  check('unmask restores search text', byId('usageConvSearch').value, 'no-such-title');

  const dashboard = window.go.app.App.GetUsageDashboard;
  window.go.app.App.GetUsageDashboard = async () => { throw new Error('Range failed'); };
  document.querySelector('#usageRangeGroup [data-range="today"]').click();
  await settle(30);
  check('failed range keeps previous data and reports near controls',
    document.querySelector('#usageRangeGroup [aria-pressed="true"]').dataset.range === '30d' &&
    byId('usageStatus').textContent.includes('Range failed'), true);
  window.go.app.App.GetUsageDashboard = dashboard;

  // Reset usage filters via Reset button before testing Open session jump
  check('usage reset filters button reveals when filters are active',
    byId('usageResetFilters').classList.contains('hidden'), false);
  byId('usageResetFilters').click();
  await settle(20);
  check('usage reset filters button clears active filters',
    byId('usageConvSearch').value === '' && byId('usageConvWorkspace').value === '' && byId('usageConvModel').value === '', true);

  byId('usageConversations').querySelector('.usage-conv-row').click();
  await settle(40);
  check('expanded usage conversation renders recent turns with model switch and cache drop',
    byId('usageConversations').querySelector('.usage-turn-fp')?.textContent === 'vendor/neon' &&
    Boolean(byId('usageConversations').querySelector('.usage-turn-switch')) &&
    Boolean(byId('usageConversations').querySelector('.is-cache-drop')), true);
  check('usage turns attribute input spike, compaction, and idle cache drop',
    Boolean(byId('usageConversations').querySelector('.usage-turn-delta')) &&
    Boolean(byId('usageConversations').querySelector('.usage-turn-tag.is-compact')) &&
    Boolean(byId('usageConversations').querySelector('.usage-turn-tag.is-idle')?.textContent.includes('12m')), true);
  const openFromUsage = byId('usageConversations').querySelector('.usage-open-session-btn');
  check('usage expanded conversation renders Open session button', Boolean(openFromUsage), true);
  openFromUsage.click();
  await settle(80);
  check('clicking Open session from usage switches to Sessions panel',
    byId('sessionsPanel').classList.contains('hidden'), false);
  check('jumping from usage resets archive filter to all', byId('sessionsArchiveFilter').value, 'all');
  check('jumping from usage selects and loads target session B',
    byId('sessionDetailTitle').textContent, 'CSS Grid Debugging');

  // An already-loaded usage row can outlive the local session.
  byId('navUsage').click();
  await settle(60);
  if (!byId('usageConversations').querySelector('.usage-open-session-btn')) {
    byId('usageConversations').querySelector('.usage-conv-row').click();
    await settle(30);
  }
  hideUsageTargetFromSessions = true;
  byId('usageConversations').querySelector('.usage-open-session-btn').click();
  await settle(80);
  check('a missing usage target does not select an unrelated session',
    Boolean(byId('sessionsList').querySelector('.session-item.is-selected')), false);
  check('a missing usage target hides unrelated session detail',
    byId('sessionsDetailContent').classList.contains('hidden'), true);
  check('a missing usage target shows an unavailable message',
    byId('sessionsStatus').textContent.includes('无法加载该会话内容'), true);
  hideUsageTargetFromSessions = false;
  byId('sessionsRefresh').click();
  await settle(60);
  byId('sessionsList').querySelector('.session-item[data-session-id="aaaaaaaa-1111-2222-3333-444444444444"]').click();
  await settle(60);

  // Archive status filter narrows list to active or archived sessions and scopes Select All
  byId('sessionsArchiveFilter').value = 'active';
  byId('sessionsArchiveFilter').dispatchEvent(new Event('change'));
  await settle(30);
  check('active filter shows only active session', byId('sessionsList').querySelectorAll('.session-item').length, 1);
  check('active filter shows session A',
    byId('sessionsList').querySelector('.session-item').dataset.sessionId, 'aaaaaaaa-1111-2222-3333-444444444444');
  byId('sessionsArchiveFilter').value = 'archived';
  byId('sessionsArchiveFilter').dispatchEvent(new Event('change'));
  await settle(30);
  check('archived filter shows only archived session', byId('sessionsList').querySelectorAll('.session-item').length, 1);
  check('archived filter shows session B',
    byId('sessionsList').querySelector('.session-item').dataset.sessionId, 'bbbbbbbb-1111-2222-3333-444444444444');

  // Batch cleanup while filtered to archived selects only visible archived session
  byId('sessionsCleanToggle').click();
  await settle(30);
  check('cleanup toggle becomes cancel', byId('sessionsCleanToggle').textContent, '取消');
  check('cleanup bar becomes visible', byId('sessionsCleanBar').classList.contains('hidden'), false);
  byId('sessionsSelectAll').click();
  await settle(30);
  byId('sessionsRecycleSelected').click();
  await settle(30);
  check('recycle confirm modal opens', byId('sessionsRecycleModal').open, true);
  byId('btnSessionsRecycleConfirm').click();
  await settle(80);
  check('recycle backend invoked once for session B',
    recycledCalls.length === 1 && recycledCalls[0][0] === 'bbbbbbbb-1111-2222-3333-444444444444', true);
  check('archived filter shows empty state after recycling archived session',
    byId('sessionsList').querySelectorAll('.session-item').length, 0);
  check('empty archived filter remains available to clear', byId('sessionsArchiveFilter').classList.contains('hidden'), false);
  byId('sessionsArchiveFilter').value = 'all';
  byId('sessionsArchiveFilter').dispatchEvent(new Event('change'));
  await settle(30);
  check('remaining list drops to 1 session', byId('sessionsList').querySelectorAll('.session-item').length, 1);
  check('archive filter hides when only hidden subagents are archived', byId('sessionsArchiveFilter').classList.contains('hidden'), true);

  // English setup language translates panel labels cleanly
  byId('setupLanguage').value = 'en';
  byId('setupLanguage').dispatchEvent(new Event('change'));
  await settle(40);
  check('sessions title switches to English', byId('sessionsTitle').textContent, 'Sessions');
  check('sessions refresh button switches to English', byId('sessionsRefresh').textContent, 'Refresh');
  check('copy handoff button switches to English', byId('sessionCopyHandoff').textContent, 'Copy handoff');
  check('archive filter option switches to English',
    byId('sessionsArchiveFilter').querySelector('option[value="archived"]').textContent, 'Archived only');

  const copiedBefore = copiedTexts.length;
  byId('sessionCopyHandoff').click();
  await settle(40);
  check('copy handoff invokes clipboard with summary',
    copiedTexts.length === copiedBefore + 1 && copiedTexts[copiedTexts.length - 1].includes('# Session Handoff: Auth Refactor Plan'), true);
  check('copy handoff updates status text', byId('sessionsStatus').textContent, 'Handoff summary copied to clipboard');

  // Verify sticky-rule pinned strip, memory toggle, and Keep-after-/compact filter in Bookmarks.
  savedBookmarks.push({
    id: 'pin-note-1',
    sessionId: 'aaaaaaaa-1111-2222-3333-444444444444',
    sessionTitle: 'Auth Refactor Plan',
    workspace: 'regravity',
    stepIndex: -1,
    role: 'note',
    pinnedToMemory: true,
    excerpt: 'Never drop single-flight mutex',
    note: 'Lock rule',
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  });
  savedBookmarks.push({
    id: 'pin-sel-2',
    sessionId: 'aaaaaaaa-1111-2222-3333-444444444444',
    sessionTitle: 'Auth Refactor Plan',
    workspace: 'regravity',
    stepIndex: 3,
    isSelection: true,
    role: 'assistant',
    pinnedToMemory: false,
    excerpt: 'Use a single-flight mutex',
    note: '',
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  });
  byId('sessionsRefresh').click();
  await settle(60);
  check('detail view renders pinned items strip for sticky rules and selection excerpts',
    byId('sessionBookmarkBar').querySelectorAll('.session-pinned-item').length, 2);
  byId('sessionsTabBookmarks').click();
  await settle(60);
  const allBmCards = byId('sessionsBookmarkList').querySelectorAll('.bookmark-card').length;
  check('bookmarks tab shows sticky rule and excerpt badges',
    Boolean(byId('sessionsBookmarkList').querySelector('.bookmark-tag-pill.is-note')) &&
    Boolean(byId('sessionsBookmarkList').querySelector('.bookmark-tag-pill.is-excerpt')), true);
  byId('bookmarksMemoryOnly').click();
  await settle(30);
  const memOnlyCards = byId('sessionsBookmarkList').querySelectorAll('.bookmark-card').length;
  check('Keep after /compact only filter narrows bookmark list', memOnlyCards > 0 && memOnlyCards < allBmCards, true);
  byId('bookmarksMemoryOnly').click();
  await settle(30);

  // Convert a pin/bookmark to a standalone Note, verify metadata, copy, create, and delete.
  const convertBtn = [...byId('sessionsBookmarkList').querySelectorAll('.bookmark-actions .btn-ghost')]
    .find(btn => btn.textContent === 'Save as note' || btn.textContent === '转为笔记');
  check('bookmark card renders Save as note button', Boolean(convertBtn), true);
  convertBtn.click();
  await settle(80);
  check('notes badge updates to 1 after converting bookmark', byId('sessionsNotesBadge').textContent, '1');
  byId('sessionsTabNotes').click();
  await settle(60);
  check('Notes tab reveals Notes view', byId('sessionsNotesView').classList.contains('hidden'), false);
  check('Notes view shows Skill & MCP install banner when companion plugin is not installed',
    byId('notesPluginBanner').classList.contains('hidden'), false);
  byId('notesInstallPluginBtn').click();
  await settle(60);
  check('installing Skill & MCP hides Notes plugin banner',
    companionPluginInstalled && byId('notesPluginBanner').classList.contains('hidden'), true);
  check('converted note card renders project and session pills',
    byId('sessionsNotesList').querySelectorAll('.note-card').length === 1 &&
    byId('sessionsNotesList').querySelectorAll('.note-card-pill').length >= 2, true);

  const copiedNotesBefore = copiedTexts.length;
  const noteCopyBtn = [...byId('sessionsNotesList').querySelectorAll('.note-card-actions .btn-ghost')]
    .find(btn => btn.textContent === 'Copy' || btn.textContent === '复制');
  noteCopyBtn.click();
  await settle(30);
  check('copying note writes markdown with metadata to clipboard',
    copiedTexts.length === copiedNotesBefore + 1 && copiedTexts[copiedTexts.length - 1].includes('regravity'), true);

  byId('notesCreateBtn').click();
  await settle(30);
  byId('notesEditorHost').querySelector('.note-editor-input').value = 'Standalone Note';
  const noteBody = byId('notesEditorHost').querySelector('.note-editor-textarea');
  const noteSave = byId('notesEditorHost').querySelector('.btn-primary');
  noteBody.value = '🌱'.repeat(16000) + 'x';
  noteBody.dispatchEvent(new Event('input'));
  noteSave.click();
  check('oversized note stays in the editor', noteSave.disabled && noteBody.value.endsWith('x') && savedNotes.length === 1, true);
  noteBody.value = '🌱'.repeat(16000);
  noteBody.dispatchEvent(new Event('input'));
  check('limit counts Unicode characters', !noteSave.disabled && byId('notesEditorHost').querySelector('small').textContent === '16000 / 16000', true);
  noteBody.value = 'failed draft';
  noteSave.click();
  await settle(30);
  check('failed save keeps the draft and reports the error',
    noteBody.isConnected && noteBody.value === 'failed draft' && !noteSave.disabled && byId('sessionsStatus').textContent.includes('Notes unavailable'), true);
  noteBody.dispatchEvent(new Event('input'));
  byId('sessionsRefresh').click();
  await settle(50);
  privacyToggle.click();
  privacyToggle.click();
  const restored = byId('notesEditorHost').querySelector('textarea');
  check('refresh and masking preserve the unsaved note', restored.value, 'failed draft');
  restored.value = 'Local reusable note body';
  byId('notesEditorHost').querySelector('.btn-primary').click();
  await settle(80);
  check('creating standalone note updates list to 2 notes',
    byId('sessionsNotesList').querySelectorAll('.note-card').length, 2);

  byId('sessionsNotesList').querySelector('.note-card .btn-danger-ghost').click();
  await settle(60);
  check('deleting a note reduces list back to 1 note',
    byId('sessionsNotesList').querySelectorAll('.note-card').length, 1);
});
