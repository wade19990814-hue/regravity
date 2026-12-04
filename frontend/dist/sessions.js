'use strict';

function createSessionsPanel({ backend, label, getLanguage, errorText }) {
  const el = id => document.getElementById(id);
  const panel = el('sessionsPanel');
  const recycleModal = el('sessionsRecycleModal');
  const privacy = el('accountPrivacy');
  const isMasked = () => Boolean(privacy?.checked);

  const maskedWorkspaceIndex = new Map();
  const maskedSessionIndex = new Map();

  function maskedWorkspace(ws) {
    if (!ws || !isMasked()) return ws;
    const key = String(ws).toLowerCase();
    if (!maskedWorkspaceIndex.has(key)) {
      const all = listData?.workspaces || [];
      for (const item of all) {
        const k = String(item).toLowerCase();
        if (!maskedWorkspaceIndex.has(k)) maskedWorkspaceIndex.set(k, maskedWorkspaceIndex.size + 1);
      }
      if (!maskedWorkspaceIndex.has(key)) {
        maskedWorkspaceIndex.set(key, maskedWorkspaceIndex.size + 1);
      }
    }
    return label('工作区', 'Workspace') + ' ' + maskedWorkspaceIndex.get(key);
  }

  function maskedSessionTitle(id, title) {
    if (!isMasked()) return title || id;
    const key = String(id || title || '');
    if (!maskedSessionIndex.has(key)) {
      const items = listData?.sessions || [];
      for (const s of items) {
        if (s?.id && !maskedSessionIndex.has(s.id)) {
          maskedSessionIndex.set(s.id, maskedSessionIndex.size + 1);
        }
      }
      if (!maskedSessionIndex.has(key)) {
        maskedSessionIndex.set(key, maskedSessionIndex.size + 1);
      }
    }
    return label('会话', 'Session') + ' ' + maskedSessionIndex.get(key);
  }

  let active = false;
  let subView = 'all'; // 'all' | 'bookmarks'
  let listData = null;
  let bookmarks = [];
  let selectedId = '';
  let detailData = null;
  let query = '';
  let workspace = '';
  let archiveFilter = 'all'; // 'all' | 'active' | 'archived'
  let sortBy = 'recent';
  let bookmarkQuery = '';
  let cleanMode = false;
  const checkedIds = new Set();
  let editingStep = null;
  let editingSessionNote = false;
  let editingBookmarkId = null;
  let pendingRecycleIds = [];
  let pendingJumpStep = null;
  let pendingOpenId = '';
  let pendingScrollSelected = false;
  let loadingList = false;
  let loadingDetail = false;
  let listReqSeq = 0;
  let detailReqSeq = 0;
  let searchTimer = null;
  let bmSearchTimer = null;
  let copyTimer = null;

  function formatBytes(bytes) {
    const n = Number(bytes || 0);
    if (!Number.isFinite(n) || n <= 0) return '0 B';
    if (n >= 1024 * 1024 * 1024) return (n / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
    if (n >= 1024) return (n / 1024).toFixed(1) + ' KB';
    return Math.round(n) + ' B';
  }

  function formatTime(ms) {
    if (!ms) return '—';
    const d = new Date(ms);
    return new Intl.DateTimeFormat(getLanguage(), {
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    }).format(d);
  }

  function formatShortTime(ms) {
    if (!ms) return '—';
    const d = new Date(ms);
    return new Intl.DateTimeFormat(getLanguage(), {
      month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    }).format(d);
  }

  let lastStatusText = '';
  let lastStatusSafeText = '';
  let lastStatusError = false;

  function renderStatus() {
    const node = el('sessionsStatus');
    if (!node) return;
    node.textContent = (isMasked() ? lastStatusSafeText : lastStatusText) || '';
    node.classList.toggle('is-error', lastStatusError);
  }

  function setStatus(text, isError, safeText) {
    lastStatusText = text || '';
    lastStatusSafeText = safeText !== undefined ? (safeText || '') : lastStatusText;
    lastStatusError = Boolean(isError);
    renderStatus();
  }

  function appendHighlighted(parent, text, term) {
    const src = String(text || '');
    const needle = String(term || '').trim();
    if (!needle) {
      parent.append(document.createTextNode(src));
      return;
    }
    const lowerSrc = src.toLowerCase();
    const lowerNeedle = needle.toLowerCase();
    let pos = 0;
    while (pos < src.length) {
      const idx = lowerSrc.indexOf(lowerNeedle, pos);
      if (idx < 0) {
        parent.append(document.createTextNode(src.slice(pos)));
        break;
      }
      if (idx > pos) {
        parent.append(document.createTextNode(src.slice(pos, idx)));
      }
      const mark = document.createElement('mark');
      mark.className = 'session-hit';
      mark.textContent = src.slice(idx, idx + needle.length);
      parent.append(mark);
      pos = idx + needle.length;
    }
  }

  function renderRichContent(container, text, term) {
    container.replaceChildren();
    const src = String(text || '');
    if (!src) return;
    const fenceRe = /```([^\n`]*)\n([\s\S]*?)```/g;
    let lastIndex = 0;
    let match;
    while ((match = fenceRe.exec(src)) !== null) {
      if (match.index > lastIndex) {
        const before = src.slice(lastIndex, match.index).trim();
        if (before) {
          const p = document.createElement('div');
          p.className = 'session-msg-text';
          appendHighlighted(p, before, term);
          container.append(p);
        }
      }
      const block = document.createElement('pre');
      block.className = 'session-code-block';
      const code = document.createElement('code');
      appendHighlighted(code, match[2].replace(/\n$/, ''), term);
      block.append(code);
      container.append(block);
      lastIndex = fenceRe.lastIndex;
    }
    if (lastIndex < src.length) {
      const rest = src.slice(lastIndex).trim();
      if (rest) {
        const p = document.createElement('div');
        p.className = 'session-msg-text';
        appendHighlighted(p, rest, term);
        container.append(p);
      }
    }
  }

  function getVisibleSessions() {
    const items = listData?.sessions || [];
    if (archiveFilter === 'active') return items.filter(s => !s.archived);
    if (archiveFilter === 'archived') return items.filter(s => Boolean(s.archived));
    return items;
  }

  function renderHeaderStats() {
    const summary = el('sessionsSummary');
    if (summary) {
      if (!listData) {
        summary.textContent = '';
      } else {
        const count = listData.totalCount || 0;
        const archivedCount = listData.archivedCount || 0;
        summary.textContent = archivedCount > 0
          ? label('$1 个会话（含 $2 已归档）· $3', '$1 sessions ($2 archived) · $3')
            .replace('$1', String(count))
            .replace('$2', String(archivedCount))
            .replace('$3', formatBytes(listData.totalSizeBytes || 0))
          : label('$1 个会话 · $2', '$1 sessions · $2')
            .replace('$1', String(count))
            .replace('$2', formatBytes(listData.totalSizeBytes || 0));
      }
    }
    const bmCount = el('sessionsBookmarkBadge');
    if (bmCount) {
      const n = listData ? (listData.bookmarkCount || 0) : bookmarks.length;
      bmCount.textContent = n > 0 ? String(n) : '';
    }
  }

  function renderWorkspaceOptions() {
    const sel = el('sessionsWorkspace');
    if (!sel) return;
    const workspaces = listData?.workspaces || [];
    const current = workspace;
    sel.replaceChildren();
    const allOpt = document.createElement('option');
    allOpt.value = '';
    allOpt.textContent = label('全部工作区', 'All workspaces');
    sel.append(allOpt);
    for (const ws of workspaces) {
      const opt = document.createElement('option');
      opt.value = ws;
      opt.textContent = maskedWorkspace(ws);
      sel.append(opt);
    }
    sel.value = workspaces.includes(current) ? current : '';
    workspace = sel.value;
  }

  function renderCleanBar() {
    const bar = el('sessionsCleanBar');
    const toggleBtn = el('sessionsCleanToggle');
    if (toggleBtn) {
      toggleBtn.classList.toggle('is-active', cleanMode);
      toggleBtn.setAttribute('aria-pressed', String(cleanMode));
    }
    if (!bar) return;
    bar.classList.toggle('hidden', !cleanMode);
    if (!cleanMode) return;

    const visible = getVisibleSessions();
    const sizeById = new Map(visible.map(s => [s.id, s.sizeBytes || 0]));
    let selectedBytes = 0;
    for (const id of checkedIds) {
      if (sizeById.has(id)) selectedBytes += sizeById.get(id);
    }
    const info = el('sessionsCleanInfo');
    if (info) {
      info.textContent = checkedIds.size > 0
        ? label('已选 $1 个会话（预计释放 $2）', '$1 selected ($2 to free)')
          .replace('$1', String(checkedIds.size))
          .replace('$2', formatBytes(selectedBytes))
        : label('勾选要清理的会话，将安全移入系统回收站', 'Select sessions to move safely to the Recycle Bin');
    }
    const runBtn = el('sessionsRecycleSelected');
    if (runBtn) runBtn.disabled = checkedIds.size === 0;
    const selectAllBtn = el('sessionsSelectAll');
    if (selectAllBtn) {
      const allSelected = visible.length > 0 && visible.every(s => checkedIds.has(s.id));
      selectAllBtn.textContent = allSelected
        ? label('取消全选', 'Clear selection')
        : label('全选当前列表', 'Select all visible');
      selectAllBtn.disabled = visible.length === 0;
    }
  }

  function renderList() {
    const container = el('sessionsList');
    if (!container) return;
    renderHeaderStats();
    renderWorkspaceOptions();
    renderCleanBar();

    const items = getVisibleSessions();
    if (loadingList && !listData) {
      container.replaceChildren();
      const empty = document.createElement('div');
      empty.className = 'sessions-empty';
      empty.textContent = label('正在扫描本地会话…', 'Scanning local sessions…');
      container.append(empty);
      return;
    }

    if (!items.length) {
      container.replaceChildren();
      const empty = document.createElement('div');
      empty.className = 'sessions-empty';
      empty.textContent = query || workspace || archiveFilter !== 'all'
        ? label('没有匹配的会话记录', 'No matching sessions found')
        : label('未找到本地 Antigravity 会话记录', 'No local Antigravity sessions found');
      container.append(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    const groupCounts = new Map();
    if (sortBy === 'workspace') {
      for (const it of items) {
        const key = (it.workspace || '').toLowerCase();
        groupCounts.set(key, (groupCounts.get(key) || 0) + 1);
      }
    }
    let lastGroupKey = null;
    for (let idx = 0; idx < items.length; idx++) {
      const item = items[idx];
      if (sortBy === 'workspace') {
        const gKey = (item.workspace || '').toLowerCase();
        if (gKey !== lastGroupKey) {
          lastGroupKey = gKey;
          const header = document.createElement('div');
          header.className = 'session-group-header';
          const nameSpan = document.createElement('span');
          nameSpan.textContent = item.workspace ? maskedWorkspace(item.workspace) : label('未归类', 'Unassigned');
          const countSpan = document.createElement('span');
          countSpan.className = 'session-group-count';
          countSpan.textContent = String(groupCounts.get(gKey) || 0);
          header.append(nameSpan, countSpan);
          frag.append(header);
        }
      }
      const displayTitle = maskedSessionTitle(item.id, item.title);
      const row = document.createElement('div');
      row.className = 'session-item' + (item.id === selectedId ? ' is-selected' : '') + (item.archived ? ' is-archived' : '');
      row.dataset.sessionId = item.id;
      row.tabIndex = 0;
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', String(item.id === selectedId));

      if (cleanMode) {
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.className = 'session-check';
        cb.checked = checkedIds.has(item.id);
        cb.setAttribute('aria-label', displayTitle);
        cb.addEventListener('click', e => e.stopPropagation());
        cb.addEventListener('change', () => {
          if (cb.checked) checkedIds.add(item.id);
          else checkedIds.delete(item.id);
          renderCleanBar();
        });
        row.append(cb);
      }

      const body = document.createElement('div');
      body.className = 'session-item-body';

      const titleRow = document.createElement('div');
      titleRow.className = 'session-item-title';
      appendHighlighted(titleRow, displayTitle, isMasked() ? '' : query);
      body.append(titleRow);

      const meta = document.createElement('div');
      meta.className = 'session-item-meta';
      if (item.workspace) {
        const ws = document.createElement('span');
        ws.className = 'session-ws-pill';
        ws.textContent = maskedWorkspace(item.workspace);
        meta.append(ws);
      }
      if (item.archived) {
        const arch = document.createElement('span');
        arch.className = 'session-archived-pill';
        arch.textContent = label('已归档', 'Archived');
        meta.append(arch);
      }
      const timeSpan = document.createElement('span');
      timeSpan.textContent = formatShortTime(item.lastActiveMs);
      meta.append(timeSpan);

      const sizeSpan = document.createElement('span');
      sizeSpan.className = 'session-size-tag';
      sizeSpan.textContent = formatBytes(item.sizeBytes);
      meta.append(sizeSpan);

      if (item.bookmarkCount > 0) {
        const star = document.createElement('span');
        star.className = 'session-star-tag';
        star.textContent = '★ ' + item.bookmarkCount;
        meta.append(star);
      }
      body.append(meta);

      if (item.snippet && !isMasked()) {
        const snip = document.createElement('div');
        snip.className = 'session-item-snippet';
        appendHighlighted(snip, item.snippet, query);
        body.append(snip);
      }

      row.append(body);
      row.addEventListener('click', () => {
        if (item.id !== selectedId) {
          selectedId = item.id;
          editingStep = null;
          editingSessionNote = false;
          renderList();
          loadDetail(item.id);
        }
      });
      row.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          row.click();
        }
      });
      frag.append(row);
    }
    container.replaceChildren(frag);
  }

  function renderDetail() {
    const emptyNode = el('sessionsDetailEmpty');
    const contentNode = el('sessionsDetailContent');
    if (!emptyNode || !contentNode) return;

    if (!selectedId) {
      emptyNode.classList.remove('hidden');
      emptyNode.textContent = label('在左侧选择一个会话查看内容、收藏或导出 Markdown', 'Select a session on the left to inspect, bookmark, or export Markdown');
      contentNode.classList.add('hidden');
      return;
    }

    if (loadingDetail && (!detailData || detailData.id !== selectedId)) {
      emptyNode.classList.remove('hidden');
      emptyNode.textContent = label('正在读取会话内容…', 'Loading conversation…');
      contentNode.classList.add('hidden');
      return;
    }

    if (!detailData) {
      emptyNode.classList.remove('hidden');
      emptyNode.textContent = label('无法加载该会话内容', 'Unable to load this session');
      contentNode.classList.add('hidden');
      return;
    }

    emptyNode.classList.add('hidden');
    contentNode.classList.remove('hidden');

    el('sessionDetailTitle').textContent = maskedSessionTitle(detailData.id, detailData.title);
    const metaEl = el('sessionDetailMeta');
    if (metaEl) {
      metaEl.replaceChildren();
      if (detailData.archived) {
        const arch = document.createElement('span');
        arch.className = 'session-archived-pill';
        arch.textContent = label('已归档', 'Archived');
        metaEl.append(arch);
      }
      const parts = [];
      if (detailData.workspace) parts.push(maskedWorkspace(detailData.workspace));
      if (detailData.lastActiveMs) parts.push(formatTime(detailData.lastActiveMs));
      parts.push(formatBytes(detailData.sizeBytes));
      parts.push(label('$1 条消息', '$1 messages').replace('$1', String(detailData.messageCount || 0)));
      metaEl.append(document.createTextNode(parts.join(' · ')));
    }

    const bmSessionBtn = el('sessionBookmarkBtn');
    if (bmSessionBtn) {
      const saved = Boolean(detailData.sessionBookmarked);
      bmSessionBtn.disabled = isMasked();
      bmSessionBtn.classList.toggle('is-saved', saved);
      bmSessionBtn.textContent = saved
        ? label('★ 已收藏', '★ Bookmarked')
        : label('☆ 收藏会话', '☆ Bookmark session');
    }

    const bmBar = el('sessionBookmarkBar');
    if (bmBar) {
      if (editingSessionNote && !isMasked()) {
        bmBar.classList.remove('hidden');
        const editor = document.createElement('div');
        editor.className = 'session-note-editor';
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'session-note-input';
        input.value = detailData.sessionNote || '';
        input.placeholder = label('为这个会话添加备注（可选）…', 'Add an optional note for this session…');

        const saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'btn-xs btn-primary';
        saveBtn.textContent = label('保存收藏', 'Save');
        saveBtn.addEventListener('click', () => saveWholeSessionBookmark(input.value));

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'btn-xs btn-ghost';
        cancelBtn.textContent = label('取消', 'Cancel');
        cancelBtn.addEventListener('click', () => {
          editingSessionNote = false;
          renderDetail();
        });
        editor.append(input, saveBtn, cancelBtn);
        if (detailData.sessionBookmarked && detailData.sessionBookmarkId) {
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'btn-xs btn-danger-ghost';
          delBtn.textContent = label('取消收藏', 'Remove');
          delBtn.addEventListener('click', () => removeBookmark(detailData.sessionBookmarkId));
          editor.append(delBtn);
        }
        input.addEventListener('keydown', e => {
          if (e.key === 'Enter') {
            e.preventDefault();
            saveBtn.click();
          } else if (e.key === 'Escape') {
            cancelBtn.click();
          }
        });
        bmBar.replaceChildren(editor);
      } else if (detailData.sessionBookmarked && detailData.sessionNote && !isMasked()) {
        bmBar.classList.remove('hidden');
        const noteView = document.createElement('div');
        noteView.className = 'session-note-banner';
        const noteTag = document.createElement('strong');
        noteTag.textContent = label('会话备注：', 'Session note: ');
        noteView.append(noteTag, document.createTextNode(detailData.sessionNote));
        bmBar.replaceChildren(noteView);
      } else {
        bmBar.classList.add('hidden');
        bmBar.replaceChildren();
      }
    }

    const stream = el('sessionMessages');
    if (!stream) return;
    if (isMasked()) {
      const masked = document.createElement('div');
      masked.className = 'sessions-empty';
      masked.textContent = label('详情已打码', 'Details hidden');
      stream.replaceChildren(masked);
      return;
    }
    const msgs = detailData.messages || [];
    if (!msgs.length) {
      const noMsg = document.createElement('div');
      noMsg.className = 'sessions-empty';
      noMsg.textContent = label('该会话暂无可显示的对话记录（可能仅包含本地索引）', 'No readable messages in this session');
      stream.replaceChildren(noMsg);
      return;
    }

    const showTools = Boolean(el('sessionShowTools')?.checked);
    const showThinking = Boolean(el('sessionShowThinking')?.checked);
    const hasVisibleThinking = m => showThinking && Boolean(m.thinking);
    const isToolOnly = m => m.role === 'assistant' && !m.content && !hasVisibleThinking(m) && (m.toolNames && m.toolNames.length > 0) && !m.bookmarked && editingStep !== m.stepIndex;

    const frag = document.createDocumentFragment();
    for (let i = 0; i < msgs.length; i++) {
      if (isToolOnly(msgs[i])) {
        const group = [];
        while (i < msgs.length && isToolOnly(msgs[i])) {
          group.push(msgs[i]);
          i++;
        }
        i--;
        if (!showTools) continue;
        const counts = new Map();
        for (const gm of group) {
          for (const tName of (gm.toolNames || [])) {
            counts.set(tName, (counts.get(tName) || 0) + 1);
          }
        }
        const details = document.createElement('details');
        details.className = 'session-tool-group';
        const summary = document.createElement('summary');
        summary.className = 'session-tool-group-summary';
        const summaryText = document.createElement('span');
        summaryText.textContent = label('执行了 $1 步工具调用', 'Ran $1 tool step(s)').replace('$1', String(group.length));
        summary.append(summaryText);
        const chipsWrap = document.createElement('span');
        chipsWrap.className = 'session-tool-group-chips';
        for (const [tName, cnt] of counts.entries()) {
          const chip = document.createElement('code');
          chip.className = 'session-tool-chip';
          chip.textContent = cnt > 1 ? `${tName} ×${cnt}` : tName;
          chipsWrap.append(chip);
        }
        summary.append(chipsWrap);
        details.append(summary);

        const inner = document.createElement('div');
        inner.className = 'session-tool-group-list';
        for (const gm of group) {
          const row = document.createElement('div');
          row.className = 'session-tool-group-item';
          row.dataset.stepIndex = String(gm.stepIndex);
          const left = document.createElement('span');
          left.textContent = (gm.toolNames || []).join(', ');
          const ts = document.createElement('span');
          ts.className = 'session-msg-time';
          ts.textContent = formatShortTime(gm.timestampMs);
          row.append(left, ts);
          inner.append(row);
        }
        details.append(inner);
        frag.append(details);
        continue;
      }

      const msg = msgs[i];
      if (msg.role === 'assistant' && !msg.content && !hasVisibleThinking(msg) && !(showTools && msg.toolNames && msg.toolNames.length) && !msg.bookmarked && editingStep !== msg.stepIndex) {
        continue;
      }
      const card = document.createElement('article');
      card.className = 'session-msg is-' + msg.role + (msg.bookmarked ? ' is-bookmarked' : '');
      card.dataset.stepIndex = String(msg.stepIndex);

      const head = document.createElement('div');
      head.className = 'session-msg-head';

      const roleWrap = document.createElement('div');
      roleWrap.className = 'session-msg-role-wrap';
      const roleBadge = document.createElement('span');
      roleBadge.className = 'session-role-badge is-' + msg.role;
      roleBadge.textContent = msg.role === 'user' ? label('用户', 'User') : label('助手', 'Assistant');
      roleWrap.append(roleBadge);

      if (msg.model) {
        const modelBadge = document.createElement('span');
        modelBadge.className = 'session-model-badge';
        modelBadge.textContent = msg.model;
        roleWrap.append(modelBadge);
      }
      if (msg.timestampMs) {
        const ts = document.createElement('span');
        ts.className = 'session-msg-time';
        ts.textContent = formatShortTime(msg.timestampMs);
        roleWrap.append(ts);
      }
      head.append(roleWrap);

      const bmBtn = document.createElement('button');
      bmBtn.type = 'button';
      bmBtn.className = 'session-bm-btn' + (msg.bookmarked ? ' is-saved' : '');
      bmBtn.textContent = msg.bookmarked
        ? label('★ 已收藏', '★ Bookmarked')
        : label('☆ 收藏', '☆ Bookmark');
      bmBtn.addEventListener('click', () => {
        editingStep = editingStep === msg.stepIndex ? null : msg.stepIndex;
        renderDetail();
        if (editingStep === msg.stepIndex) {
          const input = stream.querySelector(`article[data-step-index="${msg.stepIndex}"] .session-note-input`);
          if (input) input.focus();
        }
      });
      head.append(bmBtn);
      card.append(head);

      if (hasVisibleThinking(msg)) {
        const thinkBox = document.createElement('details');
        thinkBox.className = 'session-thinking';
        const thinkSum = document.createElement('summary');
        thinkSum.className = 'session-thinking-summary';
        thinkSum.textContent = label('思考过程', 'Thinking');
        const thinkBody = document.createElement('div');
        thinkBody.className = 'session-thinking-body';
        appendHighlighted(thinkBody, msg.thinking, query);
        thinkBox.append(thinkSum, thinkBody);
        card.append(thinkBox);
      }

      if (msg.content) {
        const body = document.createElement('div');
        body.className = 'session-msg-body';
        renderRichContent(body, msg.content, query);
        card.append(body);
      }

      if (showTools && msg.toolNames && msg.toolNames.length) {
        const tools = document.createElement('div');
        tools.className = 'session-tools-row';
        const lbl = document.createElement('span');
        lbl.className = 'session-tools-label';
        lbl.textContent = label('调用工具', 'Tools');
        tools.append(lbl);
        for (const tName of msg.toolNames) {
          const chip = document.createElement('code');
          chip.className = 'session-tool-chip';
          chip.textContent = tName;
          tools.append(chip);
        }
        card.append(tools);
      }

      if (msg.bookmarked && msg.note && editingStep !== msg.stepIndex) {
        const noteView = document.createElement('div');
        noteView.className = 'session-note-banner';
        const noteTag = document.createElement('strong');
        noteTag.textContent = label('备注：', 'Note: ');
        noteView.append(noteTag, document.createTextNode(msg.note));
        card.append(noteView);
      }

      if (editingStep === msg.stepIndex) {
        const editor = document.createElement('div');
        editor.className = 'session-note-editor';
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'session-note-input';
        input.value = msg.note || '';
        input.placeholder = label('添加收藏备注（可选），方便以后搜索…', 'Add an optional note for quick search later…');

        const saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'btn-xs btn-primary';
        saveBtn.textContent = label('保存收藏', 'Save');
        saveBtn.addEventListener('click', () => saveMessageBookmark(msg, input.value));

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'btn-xs btn-ghost';
        cancelBtn.textContent = label('取消', 'Cancel');
        cancelBtn.addEventListener('click', () => {
          editingStep = null;
          renderDetail();
        });

        editor.append(input, saveBtn, cancelBtn);
        if (msg.bookmarked && msg.bookmarkId) {
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'btn-xs btn-danger-ghost';
          delBtn.textContent = label('取消收藏', 'Remove');
          delBtn.addEventListener('click', () => removeBookmark(msg.bookmarkId));
          editor.append(delBtn);
        }
        input.addEventListener('keydown', e => {
          if (e.key === 'Enter') {
            e.preventDefault();
            saveBtn.click();
          } else if (e.key === 'Escape') {
            cancelBtn.click();
          }
        });
        card.append(editor);
      }

      frag.append(card);
    }

    stream.replaceChildren(frag);

    if (pendingJumpStep !== null) {
      const targetStep = pendingJumpStep;
      pendingJumpStep = null;
      if (targetStep < 0) {
        stream.scrollTop = 0;
      } else {
        const targetEl = stream.querySelector(`article[data-step-index="${targetStep}"]`);
        if (targetEl) {
          targetEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
          targetEl.classList.add('is-jump-highlight');
          setTimeout(() => targetEl.classList.remove('is-jump-highlight'), 1800);
        }
      }
    }
  }

  function renderBookmarks() {
    const list = el('sessionsBookmarkList');
    if (!list) return;
    if (!bookmarks.length) {
      const empty = document.createElement('div');
      empty.className = 'sessions-empty';
      empty.textContent = bookmarkQuery
        ? label('没有匹配的收藏', 'No matching bookmarks')
        : label('还没有收藏消息。在会话阅读区点击任意消息右上角的「收藏」即可保存重点与备注。', 'No bookmarks yet. Click Bookmark on any message while reading a session to save key insights and notes.');
      list.replaceChildren(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    for (let bmIdx = 0; bmIdx < bookmarks.length; bmIdx++) {
      const bm = bookmarks[bmIdx];
      const card = document.createElement('article');
      card.className = 'card bookmark-card';

      const head = document.createElement('div');
      head.className = 'bookmark-head';
      const titleWrap = document.createElement('div');
      titleWrap.className = 'bookmark-meta-wrap';
      const title = document.createElement('div');
      title.className = 'bookmark-session-title';
      appendHighlighted(title, isMasked() ? maskedSessionTitle(bm.sessionId, bm.sessionTitle) : (bm.sessionTitle || bm.sessionId), isMasked() ? '' : bookmarkQuery);
      titleWrap.append(title);

      const sub = document.createElement('div');
      sub.className = 'bookmark-sub';
      const subParts = [];
      if (bm.workspace) subParts.push(maskedWorkspace(bm.workspace));
      subParts.push(
        bm.role === 'session' || bm.stepIndex < 0
          ? label('整个会话', 'Whole session')
          : (bm.role === 'user' ? label('用户', 'User') : label('助手', 'Assistant'))
      );
      subParts.push(formatTime(bm.updatedAtMs || bm.createdAtMs));
      sub.textContent = subParts.join(' · ');
      titleWrap.append(sub);
      head.append(titleWrap);

      const actions = document.createElement('div');
      actions.className = 'bookmark-actions';
      const jumpBtn = document.createElement('button');
      jumpBtn.type = 'button';
      jumpBtn.className = 'btn-xs btn-outline';
      jumpBtn.textContent = label('查看原会话', 'Open session');
      jumpBtn.addEventListener('click', () => {
        pendingJumpStep = bm.stepIndex;
        selectedId = bm.sessionId;
        switchSubView('all');
        renderList();
        loadDetail(bm.sessionId);
      });

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn-xs btn-ghost';
      editBtn.disabled = isMasked();
      editBtn.textContent = label('编辑备注', 'Edit note');
      editBtn.addEventListener('click', () => {
        if (isMasked()) return;
        editingBookmarkId = editingBookmarkId === bm.id ? null : bm.id;
        renderBookmarks();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-xs btn-danger-ghost';
      delBtn.textContent = label('删除', 'Delete');
      delBtn.addEventListener('click', () => removeBookmark(bm.id));

      actions.append(jumpBtn, editBtn, delBtn);
      head.append(actions);
      card.append(head);

      if (bm.note && editingBookmarkId !== bm.id) {
        const noteEl = document.createElement('div');
        noteEl.className = 'bookmark-note';
        if (isMasked()) noteEl.textContent = label('详情已打码', 'Details hidden');
        else appendHighlighted(noteEl, bm.note, bookmarkQuery);
        card.append(noteEl);
      }

      if (editingBookmarkId === bm.id && !isMasked()) {
        const editor = document.createElement('div');
        editor.className = 'session-note-editor';
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'session-note-input';
        input.value = bm.note || '';
        const saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'btn-xs btn-primary';
        saveBtn.textContent = label('保存', 'Save');
        saveBtn.addEventListener('click', async () => {
          const app = backend();
          if (!app?.SaveSessionBookmark) return;
          try {
            await app.SaveSessionBookmark({
              id: bm.id,
              sessionId: bm.sessionId,
              sessionTitle: bm.sessionTitle,
              workspace: bm.workspace,
              stepIndex: bm.stepIndex,
              role: bm.role,
              excerpt: bm.excerpt,
              note: input.value,
            });
            editingBookmarkId = null;
            await loadBookmarks();
            if (selectedId === bm.sessionId && detailData && detailData.id === bm.sessionId) {
              loadDetail(bm.sessionId);
            }
          } catch (err) {
            setStatus(errorText(err), true);
          }
        });
        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'btn-xs btn-ghost';
        cancelBtn.textContent = label('取消', 'Cancel');
        cancelBtn.addEventListener('click', () => {
          editingBookmarkId = null;
          renderBookmarks();
        });
        editor.append(input, saveBtn, cancelBtn);
        card.append(editor);
      }

      if (bm.excerpt) {
        const quote = document.createElement('blockquote');
        quote.className = 'bookmark-excerpt';
        if (isMasked()) quote.textContent = label('详情已打码', 'Details hidden');
        else appendHighlighted(quote, bm.excerpt, bookmarkQuery);
        card.append(quote);
      }

      frag.append(card);
    }
    list.replaceChildren(frag);
  }

  function switchSubView(next) {
    subView = next === 'bookmarks' ? 'bookmarks' : 'all';
    const tabAll = el('sessionsTabAll');
    const tabBm = el('sessionsTabBookmarks');
    if (tabAll) {
      tabAll.classList.toggle('is-active', subView === 'all');
      tabAll.setAttribute('aria-selected', String(subView === 'all'));
    }
    if (tabBm) {
      tabBm.classList.toggle('is-active', subView === 'bookmarks');
      tabBm.setAttribute('aria-selected', String(subView === 'bookmarks'));
    }
    el('sessionsAllView')?.classList.toggle('hidden', subView !== 'all');
    el('sessionsBookmarksView')?.classList.toggle('hidden', subView !== 'bookmarks');
    if (subView === 'bookmarks') {
      loadBookmarks();
    }
  }

  async function loadList(forceRefresh, requestedId = '') {
    const app = backend();
    if (!app?.ListSessions) return;
    const seq = ++listReqSeq;
    loadingList = true;
    const refreshBtn = el('sessionsRefresh');
    if (refreshBtn) refreshBtn.disabled = true;
    setStatus('');
    if (!listData) renderList();

    try {
      const res = await app.ListSessions(query, workspace, sortBy, Boolean(forceRefresh));
      if (seq !== listReqSeq) return;
      listData = res;
      const visible = getVisibleSessions();
      const visibleIds = new Set(visible.map(s => s.id));
      for (const id of [...checkedIds]) {
        if (!visibleIds.has(id)) checkedIds.delete(id);
      }
      if (requestedId && selectedId === requestedId) {
        if (visibleIds.has(requestedId)) {
          loadDetail(requestedId);
        } else {
          selectedId = '';
          pendingScrollSelected = false;
          loadingDetail = false;
          renderDetail();
          setStatus(label('无法加载该会话内容', 'Unable to load this session'), true);
        }
      } else if (!selectedId && visible.length > 0) {
        selectedId = visible[0].id;
        loadDetail(selectedId);
      } else if (selectedId && !visibleIds.has(selectedId) && !query && !workspace && archiveFilter === 'all') {
        selectedId = visible[0]?.id || '';
        detailData = null;
        if (selectedId) loadDetail(selectedId);
        else renderDetail();
      }
      renderList();
      if (pendingScrollSelected && selectedId) {
        pendingScrollSelected = false;
        const selEl = el('sessionsList')?.querySelector('.session-item.is-selected');
        if (selEl && typeof selEl.scrollIntoView === 'function') {
          selEl.scrollIntoView({ block: 'nearest' });
        }
      }
    } catch (err) {
      if (seq !== listReqSeq) return;
      if (requestedId && selectedId === requestedId) {
        loadingDetail = false;
        pendingScrollSelected = false;
        renderDetail();
      }
      setStatus(errorText(err), true);
    } finally {
      if (seq === listReqSeq) {
        loadingList = false;
        if (refreshBtn) refreshBtn.disabled = false;
      }
    }
  }

  async function loadDetail(id) {
    const app = backend();
    if (!app?.GetSessionDetail || !id) return;
    const seq = ++detailReqSeq;
    loadingDetail = true;
    renderDetail();
    try {
      const res = await app.GetSessionDetail(id);
      if (seq !== detailReqSeq || selectedId !== id) return;
      detailData = res;
    } catch (err) {
      if (seq !== detailReqSeq || selectedId !== id) return;
      detailData = null;
      setStatus(errorText(err), true);
    } finally {
      if (seq === detailReqSeq) {
        loadingDetail = false;
        if (selectedId === id) renderDetail();
      }
    }
  }

  async function loadBookmarks() {
    const app = backend();
    if (!app?.ListSessionBookmarks) return;
    try {
      bookmarks = (await app.ListSessionBookmarks(bookmarkQuery)) || [];
      renderBookmarks();
      renderHeaderStats();
    } catch (err) {
      setStatus(errorText(err), true);
    }
  }

  async function saveWholeSessionBookmark(note) {
    const app = backend();
    if (!app?.SaveSessionBookmark || !detailData) return;
    const targetId = detailData.id;
    try {
      const firstUser = (detailData.messages || []).find(m => m.role === 'user' && m.content);
      const excerpt = firstUser ? firstUser.content.trim() : (detailData.title || '');
      await app.SaveSessionBookmark({
        id: detailData.sessionBookmarkId || '',
        sessionId: targetId,
        sessionTitle: detailData.title,
        workspace: detailData.workspace,
        stepIndex: -1,
        role: 'session',
        excerpt,
        note: note || '',
      });
      if (selectedId === targetId) editingSessionNote = false;
      setStatus(label('已保存收藏', 'Bookmark saved'), false);
      const tasks = [loadList(false)];
      if (selectedId === targetId) tasks.push(loadDetail(targetId));
      await Promise.all(tasks);
    } catch (err) {
      setStatus(errorText(err), true);
    }
  }

  async function saveMessageBookmark(msg, note) {
    const app = backend();
    if (!app?.SaveSessionBookmark || !detailData) return;
    const targetId = detailData.id;
    try {
      const excerpt = (msg.content || '').trim() || (msg.toolNames || []).join(', ');
      await app.SaveSessionBookmark({
        id: msg.bookmarkId || '',
        sessionId: targetId,
        sessionTitle: detailData.title,
        workspace: detailData.workspace,
        stepIndex: msg.stepIndex,
        role: msg.role,
        excerpt,
        note: note || '',
      });
      if (selectedId === targetId) editingStep = null;
      setStatus(label('已保存收藏', 'Bookmark saved'), false);
      const tasks = [loadList(false)];
      if (selectedId === targetId) tasks.push(loadDetail(targetId));
      await Promise.all(tasks);
    } catch (err) {
      setStatus(errorText(err), true);
    }
  }

  async function removeBookmark(bookmarkId) {
    const app = backend();
    if (!app?.DeleteSessionBookmark || !bookmarkId) return;
    const originSelectedId = selectedId;
    try {
      await app.DeleteSessionBookmark(bookmarkId);
      if (selectedId === originSelectedId) {
        editingStep = null;
        editingSessionNote = false;
      }
      editingBookmarkId = null;
      setStatus(label('已移除收藏', 'Bookmark removed'), false);
      if (subView === 'bookmarks') await loadBookmarks();
      await loadList(false);
      if (selectedId && detailData && detailData.id === selectedId) {
        await loadDetail(selectedId);
      }
    } catch (err) {
      setStatus(errorText(err), true);
    }
  }

  async function copyMarkdown() {
    const app = backend();
    if (!app?.GetSessionMarkdown || !selectedId) return;
    const includeTools = Boolean(el('sessionShowTools')?.checked);
    try {
      const md = await app.GetSessionMarkdown(selectedId, includeTools);
      await navigator.clipboard.writeText(md);
      const btn = el('sessionCopyMd');
      if (btn) {
        const orig = label('复制 Markdown', 'Copy Markdown');
        btn.textContent = label('已复制', 'Copied');
        clearTimeout(copyTimer);
        copyTimer = setTimeout(() => { btn.textContent = orig; }, 1600);
      }
      setStatus(label('已复制 Markdown 到剪贴板', 'Markdown copied to clipboard'), false);
    } catch (err) {
      setStatus(errorText(err), true);
    }
  }

  async function exportMarkdown() {
    const app = backend();
    if (!app?.ExportSessionMarkdown || !selectedId) return;
    const includeTools = Boolean(el('sessionShowTools')?.checked);
    try {
      const savedPath = await app.ExportSessionMarkdown(
        selectedId,
        includeTools,
        label('导出会话为 Markdown', 'Export session as Markdown')
      );
      if (savedPath) {
        const exportedTpl = label('已导出到 $1', 'Exported to $1');
        setStatus(
          exportedTpl.replace('$1', savedPath),
          false,
          exportedTpl.replace('$1', label('详情已打码', 'Details hidden'))
        );
      }
    } catch (err) {
      setStatus(errorText(err), true);
    }
  }

  function promptRecycle(ids) {
    if (!ids.length || !recycleModal) return;
    pendingRecycleIds = [...ids];
    const items = listData?.sessions || [];
    const byId = new Map(items.map(s => [s.id, s]));
    let totalBytes = 0;
    for (const id of pendingRecycleIds) {
      totalBytes += byId.get(id)?.sizeBytes || (detailData?.id === id ? detailData.sizeBytes : 0) || 0;
    }
    const body = el('sessionsRecycleBody');
    if (body) {
      body.textContent = pendingRecycleIds.length === 1
        ? label('将选中的会话及其本地记录移入系统回收站（约 $1），随时可在回收站还原。你的收藏摘要会保留。',
          'Move the selected session and its local files to the Recycle Bin (~$1). You can restore it from the Recycle Bin anytime; saved bookmarks are kept.')
          .replace('$1', formatBytes(totalBytes))
        : label('将选中的 $1 个会话移入系统回收站（共约 $2），随时可在回收站还原。你的收藏摘要会保留。',
          'Move $1 selected sessions to the Recycle Bin (~$2 total). You can restore them anytime; saved bookmarks are kept.')
          .replace('$1', String(pendingRecycleIds.length))
          .replace('$2', formatBytes(totalBytes));
    }
    recycleModal.showModal();
    el('btnSessionsRecycleCancel')?.focus();
  }

  async function confirmRecycle() {
    const app = backend();
    if (!app?.RecycleSessions || !pendingRecycleIds.length) return;
    const ids = pendingRecycleIds;
    pendingRecycleIds = [];
    recycleModal?.close();
    try {
      const res = await app.RecycleSessions(ids);
      const okCount = res?.recycledIds?.length || 0;
      const failCount = res?.failed?.length || 0;
      for (const id of (res?.recycledIds || [])) {
        checkedIds.delete(id);
        if (selectedId === id) {
          selectedId = '';
          detailData = null;
        }
      }
      if (failCount > 0) {
        const firstErr = res.failed[0]?.error || '';
        const failTpl = label('已移入回收站 $1 个（释放 $2），$3 个失败：$4', 'Moved $1 to Recycle Bin (freed $2), $3 failed: $4')
          .replace('$1', String(okCount))
          .replace('$2', formatBytes(res.freedBytes || 0))
          .replace('$3', String(failCount));
        setStatus(
          failTpl.replace('$4', firstErr),
          true,
          failTpl.replace('$4', label('详情已打码', 'Details hidden'))
        );
      } else {
        setStatus(
          label('已移入回收站 $1 个会话，释放 $2', 'Moved $1 session(s) to Recycle Bin, freed $2')
            .replace('$1', String(okCount))
            .replace('$2', formatBytes(res.freedBytes || 0)),
          false
        );
      }
      await loadList(true);
      if (!selectedId) renderDetail();
    } catch (err) {
      setStatus(errorText(err), true);
    }
  }

  function syncStaticPlaceholders() {
    const search = el('sessionsSearch');
    if (search) search.placeholder = label('搜索标题、对话内容或代码…', 'Search titles, messages, or code…');
    const bmSearch = el('bookmarksSearch');
    if (bmSearch) bmSearch.placeholder = label('搜索收藏内容、备注或会话…', 'Search bookmarks, notes, or sessions…');
  }

  // Event bindings
  el('sessionsTabAll')?.addEventListener('click', () => switchSubView('all'));
  el('sessionsTabBookmarks')?.addEventListener('click', () => switchSubView('bookmarks'));
  el('sessionsRefresh')?.addEventListener('click', () => {
    if (subView === 'bookmarks') loadBookmarks();
    loadList(true);
  });

  el('sessionsSearch')?.addEventListener('input', e => {
    query = e.target.value || '';
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      loadList(false);
      if (detailData) renderDetail();
    }, 180);
  });

  el('sessionsWorkspace')?.addEventListener('change', e => {
    workspace = e.target.value || '';
    loadList(false);
  });

  el('sessionsArchiveFilter')?.addEventListener('change', e => {
    archiveFilter = e.target.value || 'all';
    const visibleIds = new Set(getVisibleSessions().map(s => s.id));
    for (const id of [...checkedIds]) {
      if (!visibleIds.has(id)) checkedIds.delete(id);
    }
    renderList();
  });

  el('sessionsSort')?.addEventListener('change', e => {
    sortBy = e.target.value || 'recent';
    loadList(false);
  });

  el('sessionsCleanToggle')?.addEventListener('click', () => {
    cleanMode = !cleanMode;
    if (!cleanMode) checkedIds.clear();
    renderList();
  });

  el('sessionsSelectAll')?.addEventListener('click', () => {
    const visible = getVisibleSessions();
    const allSelected = visible.length > 0 && visible.every(s => checkedIds.has(s.id));
    if (allSelected) checkedIds.clear();
    else visible.forEach(s => checkedIds.add(s.id));
    renderList();
  });

  el('sessionsRecycleSelected')?.addEventListener('click', () => {
    promptRecycle([...checkedIds]);
  });

  el('sessionBookmarkBtn')?.addEventListener('click', () => {
    if (!detailData || detailData.id !== selectedId || isMasked()) return;
    editingSessionNote = !editingSessionNote;
    renderDetail();
    if (editingSessionNote) {
      el('sessionBookmarkBar')?.querySelector('.session-note-input')?.focus();
    }
  });
  el('sessionShowTools')?.addEventListener('change', () => renderDetail());
  el('sessionShowThinking')?.addEventListener('change', () => renderDetail());
  el('sessionCopyMd')?.addEventListener('click', copyMarkdown);
  el('sessionExportMd')?.addEventListener('click', exportMarkdown);
  el('sessionRecycleOne')?.addEventListener('click', () => {
    if (selectedId) promptRecycle([selectedId]);
  });

  el('btnSessionsRecycleCancel')?.addEventListener('click', () => {
    pendingRecycleIds = [];
    recycleModal?.close();
  });
  el('btnSessionsRecycleConfirm')?.addEventListener('click', confirmRecycle);

  el('bookmarksSearch')?.addEventListener('input', e => {
    bookmarkQuery = e.target.value || '';
    clearTimeout(bmSearchTimer);
    bmSearchTimer = setTimeout(() => loadBookmarks(), 160);
  });

  privacy?.addEventListener('change', () => {
    if (isMasked()) {
      editingStep = null;
      editingSessionNote = false;
      editingBookmarkId = null;
    }
    renderStatus();
    renderList();
    renderDetail();
    if (subView === 'bookmarks') renderBookmarks();
  });

  syncStaticPlaceholders();

  return {
    toggle(open) {
      active = Boolean(open);
      if (active) {
        syncStaticPlaceholders();
        if (pendingOpenId) {
          const target = pendingOpenId;
          pendingOpenId = '';
          loadList(false, target);
        } else {
          if (subView === 'bookmarks') loadBookmarks();
          loadList(!listData);
        }
      }
    },
    openSession(id) {
      if (!id) return;
      selectedId = id;
      editingStep = null;
      editingSessionNote = false;
      detailReqSeq++;
      detailData = null;
      loadingDetail = true;
      pendingScrollSelected = true;
      renderDetail();
      if (query) {
        query = '';
        const search = el('sessionsSearch');
        if (search) search.value = '';
      }
      if (workspace) {
        workspace = '';
        const wsSel = el('sessionsWorkspace');
        if (wsSel) wsSel.value = '';
      }
      if (archiveFilter !== 'all') {
        archiveFilter = 'all';
        const archSel = el('sessionsArchiveFilter');
        if (archSel) archSel.value = 'all';
      }
      switchSubView('all');
      if (active) {
        pendingOpenId = '';
        loadList(false, id);
      } else {
        pendingOpenId = id;
      }
    },
    languageChanged() {
      syncStaticPlaceholders();
      renderList();
      renderDetail();
      if (subView === 'bookmarks') renderBookmarks();
    },
  };
}
