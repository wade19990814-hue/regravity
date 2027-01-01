'use strict';

function createSessionsPanel({ backend, label, getLanguage, formatShortTime, copyText, errorText }) {
  const el = id => document.getElementById(id);
  const mk = (tag, cls, text, ...kids) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (kids.length) n.append(...kids);
    return n;
  };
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
  let subView = 'all'; // 'all' | 'bookmarks' | 'notes'
  let listData = null;
  let bookmarks = [];
  let notes = [];
  let noteQuery = '';
  let notesReqSeq = 0;
  let noteSearchTimer = null;
  let editingNoteId = null;
  let creatingNote = false;
  const noteDrafts = new Map();
  const bookmarkDrafts = new Map();
  let selectedId = '';
  let detailData = null;
  let query = '';
  let workspace = '';
  let archiveFilter = 'all'; // 'all' | 'active' | 'archived'
  let showSubagents = false;
  let sortBy = 'recent';
  let bookmarkQuery = '';
  let bookmarkMemoryOnly = false;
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
  let handoffCopyTimer = null;
  let hitNodes = [];
  let hitIdx = -1;

  function updateHitNav(scroll) {
    const nav = el('sessionHitNav');
    const lbl = el('sessionHitLabel');
    if (!nav || !lbl) return;
    const total = hitNodes.length;
    nav.classList.toggle('hidden', total === 0);
    if (!total) return;
    lbl.textContent = label('$1 / $2 处匹配', '$1 / $2 matches')
      .replace('$1', String(hitIdx + 1))
      .replace('$2', String(total));
    hitNodes.forEach((node, idx) => node.classList.toggle('is-current', idx === hitIdx));
    if (scroll && hitNodes[hitIdx]) {
      hitNodes[hitIdx].scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }

  function focusHit(nextIdx) {
    if (!hitNodes.length) return;
    hitIdx = ((nextIdx % hitNodes.length) + hitNodes.length) % hitNodes.length;
    updateHitNav(true);
  }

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

  function createNoteEditor({ key, value, placeholder, saveText, onSave, onCancel, onRemove, showMemoryToggle, pinnedToMemory }) {
    const editor = mk('div', 'session-note-editor');
    const input = mk('input', 'session-note-input');
    input.type = 'text';
    const draft = bookmarkDrafts.get(key);
    input.value = draft?.value ?? value ?? '';
    if (placeholder) input.placeholder = placeholder;
    let memCheck = null;
    if (showMemoryToggle) {
      const memWrap = mk('label', 'session-memory-opt');
      memCheck = document.createElement('input');
      memCheck.type = 'checkbox';
      memCheck.checked = draft?.checked ?? Boolean(pinnedToMemory);
      memWrap.append(memCheck, document.createTextNode(label('压缩必留', 'Keep after /compact')));
      editor.append(input, memWrap);
    } else {
      editor.append(input);
    }
    const mkBtn = (cls, text, fn) => {
      const b = mk('button', cls, text);
      b.type = 'button';
      b.addEventListener('click', fn);
      return b;
    };
    const saveBtn = mkBtn('btn-xs btn-primary', saveText, () => onSave(input.value, memCheck ? memCheck.checked : Boolean(pinnedToMemory)));
    const remember = () => bookmarkDrafts.set(key, { value: input.value, checked: memCheck?.checked });
    input.addEventListener('input', remember);
    memCheck?.addEventListener('change', remember);
    const cancelBtn = mkBtn('btn-xs btn-ghost', label('取消', 'Cancel'), () => {
      bookmarkDrafts.delete(key);
      onCancel();
    });
    editor.append(saveBtn, cancelBtn);
    if (onRemove) editor.append(mkBtn('btn-xs btn-danger-ghost', label('取消收藏', 'Remove'), onRemove));
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); saveBtn.click(); }
      else if (e.key === 'Escape') cancelBtn.click();
    });
    return editor;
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

  function openExternalUrl(url) {
    if (!/^(?:https?:\/\/|mailto:)/i.test(url)) return;
    if (window.runtime?.BrowserOpenURL) {
      window.runtime.BrowserOpenURL(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }

  function isWordChar(ch) {
    return Boolean(ch) && /[A-Za-z0-9_]/.test(ch);
  }

  function parseMarkdownLink(text, openBracket) {
    let depth = 0;
    let closeBracket = -1;
    for (let i = openBracket; i < text.length; i++) {
      const ch = text[i];
      if (ch === '\\' && i + 1 < text.length) { i++; continue; }
      if (ch === '`') {
        let ticks = 1;
        while (i + ticks < text.length && text[i + ticks] === '`') ticks++;
        const end = findClosingTicks(text, i + ticks, ticks);
        if (end >= 0) { i = end + ticks - 1; continue; }
        i += ticks - 1;
        continue;
      }
      if (ch === '[') depth++;
      else if (ch === ']') {
        depth--;
        if (depth === 0) { closeBracket = i; break; }
      }
    }
    if (closeBracket < 0 || text[closeBracket + 1] !== '(') return null;
    const labelText = text.slice(openBracket + 1, closeBracket);
    let pos = closeBracket + 2;
    while (pos < text.length && (text[pos] === ' ' || text[pos] === '\t')) pos++;
    let url = '';
    if (text[pos] === '<') {
      const gt = text.indexOf('>', pos + 1);
      if (gt < 0) return null;
      url = text.slice(pos + 1, gt).trim();
      pos = gt + 1;
      while (pos < text.length && text[pos] !== ')') pos++;
      if (pos >= text.length) return null;
      return { labelText, url, nextIndex: pos + 1 };
    }
    let parenDepth = 0;
    const urlStart = pos;
    let urlEnd = -1;
    let closeParen = -1;
    for (; pos < text.length; pos++) {
      const ch = text[pos];
      if (ch === '\\' && pos + 1 < text.length) { pos++; continue; }
      if (ch === '(') parenDepth++;
      else if (ch === ')') {
        if (parenDepth === 0) {
          if (urlEnd < 0) urlEnd = pos;
          closeParen = pos;
          break;
        }
        parenDepth--;
      } else if ((ch === ' ' || ch === '\t') && parenDepth === 0 && urlEnd < 0) {
        urlEnd = pos;
      }
    }
    if (closeParen < 0 || urlEnd < 0) return null;
    url = text.slice(urlStart, urlEnd).trim();
    if (!url) return null;
    return { labelText, url, nextIndex: closeParen + 1 };
  }

  function findClosingTicks(text, start, count) {
    let i = start;
    while (i < text.length) {
      const idx = text.indexOf('`', i);
      if (idx < 0) return -1;
      let run = 1;
      while (idx + run < text.length && text[idx + run] === '`') run++;
      if (run === count) return idx;
      i = idx + run;
    }
    return -1;
  }

  function findClosingDelim(text, start, delim, requireBoundary) {
    const len = delim.length;
    for (let i = start; i <= text.length - len; i++) {
      const ch = text[i];
      if (ch === '\\' && i + 1 < text.length) { i++; continue; }
      if (ch === '`') {
        let ticks = 1;
        while (i + ticks < text.length && text[i + ticks] === '`') ticks++;
        const end = findClosingTicks(text, i + ticks, ticks);
        if (end >= 0) { i = end + ticks - 1; continue; }
        i += ticks - 1;
        continue;
      }
      if (text.startsWith(delim, i)) {
        if (i === start) continue;
        const prev = text[i - 1];
        const next = text[i + len];
        if (/\s/.test(prev)) continue;
        if (len === 1 && next === delim) {
          while (i + 1 < text.length && text[i + 1] === delim) i++;
          continue;
        }
        if (requireBoundary && isWordChar(next)) continue;
        return i;
      }
    }
    return -1;
  }

  function renderInlineMarkdown(parent, text, term, depth = 0) {
    const src = String(text || '');
    if (!src) return;
    if (depth > 6) {
      appendHighlighted(parent, src, term);
      return;
    }
    let buf = '';
    const flush = () => {
      if (buf) {
        appendHighlighted(parent, buf, term);
        buf = '';
      }
    };

    let i = 0;
    while (i < src.length) {
      const ch = src[i];

      // Backslash escape for ASCII punctuation
      if (ch === '\\' && i + 1 < src.length && /[\\`*_{}[\]()#+\-.!~|<>]/.test(src[i + 1])) {
        buf += src[i + 1];
        i += 2;
        continue;
      }

      // Inline code span
      if (ch === '`') {
        let ticks = 1;
        while (i + ticks < src.length && src[i + ticks] === '`') ticks++;
        const close = findClosingTicks(src, i + ticks, ticks);
        if (close >= 0) {
          flush();
          let codeText = src.slice(i + ticks, close);
          if (codeText.length >= 2 && codeText.startsWith(' ') && codeText.endsWith(' ') && /[^ ]/.test(codeText)) {
            codeText = codeText.slice(1, -1);
          }
          const codeEl = document.createElement('code');
          codeEl.className = 'md-inline-code';
          appendHighlighted(codeEl, codeText, term);
          parent.append(codeEl);
          i = close + ticks;
          continue;
        }
        buf += src.slice(i, i + ticks);
        i += ticks;
        continue;
      }

      // Image ![alt](url) -> rendered as a safe non-fetching label pill
      if (ch === '!' && src[i + 1] === '[') {
        const parsed = parseMarkdownLink(src, i + 1);
        if (parsed) {
          flush();
          const pill = document.createElement('span');
          pill.className = 'md-file-ref';
          pill.title = parsed.url;
          appendHighlighted(pill, parsed.labelText || parsed.url, term);
          parent.append(pill);
          i = parsed.nextIndex;
          continue;
        }
      }

      // Link [label](url)
      if (ch === '[') {
        const parsed = parseMarkdownLink(src, i);
        if (parsed) {
          flush();
          if (/^(?:https?:\/\/|mailto:)/i.test(parsed.url)) {
            const a = document.createElement('a');
            a.className = 'md-link';
            a.href = parsed.url;
            a.title = parsed.url;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.addEventListener('click', e => {
              e.preventDefault();
              openExternalUrl(parsed.url);
            });
            renderInlineMarkdown(a, parsed.labelText || parsed.url, term, depth + 1);
            parent.append(a);
          } else if (/^file:/i.test(parsed.url)) {
            const ref = document.createElement('span');
            ref.className = 'md-file-ref';
            ref.title = parsed.url;
            renderInlineMarkdown(ref, parsed.labelText || parsed.url, term, depth + 1);
            parent.append(ref);
          } else {
            renderInlineMarkdown(parent, parsed.labelText, term, depth + 1);
          }
          i = parsed.nextIndex;
          continue;
        }
      }

      // Bare http(s) auto-link
      if ((ch === 'h' || ch === 'H') && (src.startsWith('https://', i) || src.startsWith('http://', i)) &&
        (i === 0 || !isWordChar(src[i - 1]))) {
        let end = i;
        while (end < src.length && !/[\s<>"'`\u3000-\u303F\uFF00-\uFFEF\u4E00-\u9FFF]/.test(src[end])) end++;
        let url = src.slice(i, end);
        while (url.length > 8 && /[.,;:!?]/.test(url[url.length - 1])) url = url.slice(0, -1);
        while (url.endsWith(')') && (url.split('(').length < url.split(')').length)) url = url.slice(0, -1);
        while (url.endsWith(']') && (url.split('[').length < url.split(']').length)) url = url.slice(0, -1);
        if (url.length > 8) {
          flush();
          const a = document.createElement('a');
          a.className = 'md-link';
          a.href = url;
          a.title = url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.addEventListener('click', e => {
            e.preventDefault();
            openExternalUrl(url);
          });
          appendHighlighted(a, url, term);
          parent.append(a);
          i += url.length;
          continue;
        }
      }

      // Strikethrough ~~text~~
      if (ch === '~' && src[i + 1] === '~' && src[i + 2] && !/\s/.test(src[i + 2])) {
        const close = findClosingDelim(src, i + 2, '~~', false);
        if (close > i + 2) {
          flush();
          const del = document.createElement('del');
          del.className = 'md-del';
          renderInlineMarkdown(del, src.slice(i + 2, close), term, depth + 1);
          parent.append(del);
          i = close + 2;
          continue;
        }
      }

      // Bold + Italic (***), Bold (** / __), Italic (* / _)
      if (ch === '*' || ch === '_') {
        const isUnderscore = ch === '_';
        const prev = i > 0 ? src[i - 1] : '';
        if (!isUnderscore || !isWordChar(prev)) {
          let matched = false;
          const candidates = isUnderscore ? ['__', '_'] : ['***', '**', '*'];
          for (const delim of candidates) {
            if (!src.startsWith(delim, i)) continue;
            const afterOpen = src[i + delim.length];
            if (!afterOpen || /\s/.test(afterOpen) || afterOpen === ch) continue;
            const close = findClosingDelim(src, i + delim.length, delim, isUnderscore);
            if (close > i + delim.length) {
              flush();
              const inner = src.slice(i + delim.length, close);
              if (delim === '***') {
                const strong = document.createElement('strong');
                const em = document.createElement('em');
                renderInlineMarkdown(em, inner, term, depth + 1);
                strong.append(em);
                parent.append(strong);
              } else if (delim.length === 2) {
                const strong = document.createElement('strong');
                renderInlineMarkdown(strong, inner, term, depth + 1);
                parent.append(strong);
              } else {
                const em = document.createElement('em');
                renderInlineMarkdown(em, inner, term, depth + 1);
                parent.append(em);
              }
              i = close + delim.length;
              matched = true;
              break;
            }
          }
          if (matched) continue;
        }
      }

      buf += ch;
      i++;
    }
    flush();
  }

  const fenceOpenRe = /^ {0,3}(`{3,}|~{3,})([^\n]*)$/;
  const headingRe = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?[ \t]*#*$/;
  const hrRe = /^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/;
  const quoteRe = /^ {0,3}> ?/;
  const listItemRe = /^([ \t]*)([-*+]|(\d{1,9})[.)])[ \t]+(.*)$/;
  const tableDelimRe = /^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?\s*$/;
  const tableDelimSinglePipeRe = /^\s*\|(?:\s*:?-{2,}:?\s*\|)+\s*$/;

  function isTableDelimiterLine(line) {
    return tableDelimRe.test(line) || tableDelimSinglePipeRe.test(line);
  }

  function splitTableCells(line) {
    let trimmed = line.trim();
    if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
    if (trimmed.endsWith('|') && !trimmed.endsWith('\\|')) trimmed = trimmed.slice(0, -1);
    const cells = [];
    let cur = '';
    let inCode = 0;
    for (let i = 0; i < trimmed.length; i++) {
      const ch = trimmed[i];
      if (ch === '\\' && i + 1 < trimmed.length && trimmed[i + 1] === '|') {
        cur += '|';
        i++;
        continue;
      }
      if (ch === '`') {
        let ticks = 1;
        while (i + ticks < trimmed.length && trimmed[i + ticks] === '`') ticks++;
        if (inCode === 0) inCode = ticks;
        else if (inCode === ticks) inCode = 0;
        cur += trimmed.slice(i, i + ticks);
        i += ticks - 1;
        continue;
      }
      if (ch === '|' && inCode === 0) {
        cells.push(cur.trim());
        cur = '';
        continue;
      }
      cur += ch;
    }
    cells.push(cur.trim());
    return cells;
  }

  function isFenceOpenLine(line) {
    const m = fenceOpenRe.exec(line);
    if (!m) return null;
    if (m[1][0] === '`' && m[2].includes('`')) return null;
    return { char: m[1][0], len: m[1].length, lang: m[2].trim().split(/\s+/)[0] || '' };
  }

  function isBlockStarter(lines, idx) {
    const line = lines[idx];
    if (isFenceOpenLine(line)) return true;
    if (headingRe.test(line)) return true;
    if (hrRe.test(line)) return true;
    if (quoteRe.test(line)) return true;
    if (listItemRe.test(line)) return true;
    if (idx + 1 < lines.length && line.includes('|') && isTableDelimiterLine(lines[idx + 1])) return true;
    return false;
  }

  function buildCodeBlock(codeText, lang, term) {
    const wrap = document.createElement('div');
    wrap.className = 'session-code-block';

    const head = document.createElement('div');
    head.className = 'session-code-head';
    const langTag = document.createElement('span');
    langTag.className = 'session-code-lang';
    langTag.textContent = lang || '';
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'session-code-copy';
    copyBtn.textContent = label('复制', 'Copy');
    let resetTimer = null;
    copyBtn.addEventListener('click', async () => {
      try {
        const ok = copyText ? await copyText(codeText) : (await navigator.clipboard.writeText(codeText), true);
        if (!ok) return;
        const orig = label('复制', 'Copy');
        copyBtn.textContent = label('已复制', 'Copied');
        copyBtn.classList.add('is-copied');
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          copyBtn.textContent = orig;
          copyBtn.classList.remove('is-copied');
        }, 1500);
      } catch {
        // Ignore clipboard errors on individual code snippets.
      }
    });
    head.append(langTag, copyBtn);

    const pre = document.createElement('pre');
    pre.className = 'session-code-pre';
    const code = document.createElement('code');
    appendHighlighted(code, codeText, term);
    pre.append(code);
    wrap.append(head, pre);
    return wrap;
  }

  function renderMarkdownBlocks(container, text, term, depth = 0) {
    const normalized = String(text || '').replace(/\r\n?/g, '\n');
    if (!normalized.trim()) return;
    if (depth > 4) {
      const p = document.createElement('p');
      p.className = 'md-p';
      appendHighlighted(p, normalized.trim(), term);
      container.append(p);
      return;
    }

    const lines = normalized.split('\n');
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (/^\s*$/.test(line)) {
        i++;
        continue;
      }

      // Fenced code block
      const fence = isFenceOpenLine(line);
      if (fence) {
        const closeRe = new RegExp(`^ {0,3}${fence.char}{${fence.len},}\\s*$`);
        const codeLines = [];
        i++;
        while (i < lines.length && !closeRe.test(lines[i])) {
          codeLines.push(lines[i]);
          i++;
        }
        if (i < lines.length) i++;
        container.append(buildCodeBlock(codeLines.join('\n'), fence.lang, term));
        continue;
      }

      // ATX Heading
      const hMatch = headingRe.exec(line);
      if (hMatch) {
        const level = hMatch[1].length;
        const heading = document.createElement('h' + level);
        heading.className = 'md-h md-h' + level;
        renderInlineMarkdown(heading, (hMatch[2] || '').trim(), term);
        container.append(heading);
        i++;
        continue;
      }

      // Horizontal rule
      if (hrRe.test(line)) {
        const hr = document.createElement('hr');
        hr.className = 'md-hr';
        container.append(hr);
        i++;
        continue;
      }

      // Blockquote
      if (quoteRe.test(line)) {
        const qLines = [];
        while (i < lines.length && quoteRe.test(lines[i])) {
          qLines.push(lines[i].replace(quoteRe, ''));
          i++;
        }
        const bq = document.createElement('blockquote');
        bq.className = 'md-quote';
        renderMarkdownBlocks(bq, qLines.join('\n'), term, depth + 1);
        container.append(bq);
        continue;
      }

      // GFM Table
      if (i + 1 < lines.length && line.includes('|') && isTableDelimiterLine(lines[i + 1])) {
        const headers = splitTableCells(line);
        const delimCells = splitTableCells(lines[i + 1]);
        const aligns = delimCells.map(cell => {
          const left = cell.startsWith(':');
          const right = cell.endsWith(':');
          if (left && right) return 'center';
          if (right) return 'right';
          return 'left';
        });
        i += 2;
        const rows = [];
        while (i < lines.length && !/^\s*$/.test(lines[i]) && lines[i].includes('|') && !isFenceOpenLine(lines[i]) && !hrRe.test(lines[i])) {
          rows.push(splitTableCells(lines[i]));
          i++;
        }
        const wrap = document.createElement('div');
        wrap.className = 'md-table-wrap';
        const table = document.createElement('table');
        table.className = 'md-table';
        const thead = document.createElement('thead');
        const trHead = document.createElement('tr');
        headers.forEach((cell, idx) => {
          const th = document.createElement('th');
          if (aligns[idx] && aligns[idx] !== 'left') th.style.textAlign = aligns[idx];
          renderInlineMarkdown(th, cell, term);
          trHead.append(th);
        });
        thead.append(trHead);
        table.append(thead);
        if (rows.length) {
          const tbody = document.createElement('tbody');
          for (const row of rows) {
            const tr = document.createElement('tr');
            const colCount = Math.max(headers.length, row.length);
            for (let c = 0; c < colCount; c++) {
              const td = document.createElement('td');
              if (aligns[c] && aligns[c] !== 'left') td.style.textAlign = aligns[c];
              renderInlineMarkdown(td, row[c] || '', term);
              tr.append(td);
            }
            tbody.append(tr);
          }
          table.append(tbody);
        }
        wrap.append(table);
        container.append(wrap);
        continue;
      }

      // Ordered / unordered list (supports nested indentation and task checkboxes)
      if (listItemRe.test(line)) {
        const stack = [];
        const createList = (ordered, startNum) => {
          const listEl = document.createElement(ordered ? 'ol' : 'ul');
          listEl.className = ordered ? 'md-list md-ol' : 'md-list md-ul';
          if (ordered && startNum && startNum !== 1) listEl.start = startNum;
          return listEl;
        };

        while (i < lines.length) {
          if (/^\s*$/.test(lines[i])) {
            let look = i + 1;
            while (look < lines.length && /^\s*$/.test(lines[look])) look++;
            if (look < lines.length && listItemRe.test(lines[look])) {
              i = look;
              continue;
            }
            break;
          }
          const lm = listItemRe.exec(lines[i]);
          if (lm) {
            const indent = lm[1].replace(/\t/g, '  ').length;
            const ordered = Boolean(lm[3]);
            const startNum = ordered ? parseInt(lm[3], 10) : 1;
            const itemLines = [lm[4]];
            i++;
            while (i < lines.length && !/^\s*$/.test(lines[i]) && !isBlockStarter(lines, i)) {
              const contIndent = lines[i].match(/^[ \t]*/)[0].replace(/\t/g, '  ').length;
              if (contIndent > indent) {
                itemLines.push(lines[i].trim());
                i++;
              } else {
                break;
              }
            }

            while (stack.length > 1 && indent < stack[stack.length - 1].indent) {
              stack.pop();
            }
            if (stack.length === 0) {
              const listEl = createList(ordered, startNum);
              container.append(listEl);
              stack.push({ indent, ordered, listEl, lastLi: null });
            } else {
              const top = stack[stack.length - 1];
              if (indent > top.indent && top.lastLi) {
                const subList = createList(ordered, startNum);
                top.lastLi.append(subList);
                stack.push({ indent, ordered, listEl: subList, lastLi: null });
              } else if (ordered !== top.ordered && indent <= top.indent) {
                stack.pop();
                const parentContainer = stack.length ? stack[stack.length - 1].lastLi : container;
                const siblingList = createList(ordered, startNum);
                parentContainer.append(siblingList);
                stack.push({ indent, ordered, listEl: siblingList, lastLi: null });
              }
            }

            const current = stack[stack.length - 1];
            const li = document.createElement('li');
            li.className = 'md-li';
            const firstLine = itemLines[0];
            const taskMatch = !ordered && /^\[( |x|X)\][ \t]+(.*)$/.exec(firstLine);
            if (taskMatch) {
              li.classList.add('md-task-li');
              const box = document.createElement('span');
              const checked = taskMatch[1].toLowerCase() === 'x';
              box.className = 'md-task-box' + (checked ? ' is-checked' : '');
              box.setAttribute('aria-hidden', 'true');
              box.textContent = checked ? '✓' : '';
              li.append(box);
              itemLines[0] = taskMatch[2];
            }
            const contentSpan = document.createElement('span');
            contentSpan.className = 'md-li-text';
            itemLines.forEach((txt, idx) => {
              if (idx > 0) contentSpan.append(document.createElement('br'));
              renderInlineMarkdown(contentSpan, txt, term);
            });
            li.append(contentSpan);
            current.listEl.append(li);
            current.lastLi = li;
            continue;
          }
          break;
        }
        continue;
      }

      // Paragraph (preserves single line breaks as <br>)
      const paraLines = [];
      while (i < lines.length && !/^\s*$/.test(lines[i])) {
        if (paraLines.length > 0 && isBlockStarter(lines, i)) break;
        paraLines.push(lines[i]);
        i++;
      }
      const p = document.createElement('p');
      p.className = 'md-p';
      paraLines.forEach((pLine, idx) => {
        if (idx > 0) p.append(document.createElement('br'));
        renderInlineMarkdown(p, pLine, term);
      });
      container.append(p);
    }
  }

  function renderRichContent(container, text, term) {
    container.replaceChildren();
    container.classList.add('md-root');
    const src = String(text || '');
    if (!src) return;
    renderMarkdownBlocks(container, src, term, 0);
  }

  function getVisibleSessions() {
    let items = listData?.sessions || [];
    if (!showSubagents) items = items.filter(s => !s.isSubagent);
    if (archiveFilter === 'active') return items.filter(s => !s.archived);
    if (archiveFilter === 'archived') return items.filter(s => Boolean(s.archived));
    return items;
  }

  function subagentBadgeText(item) {
    const base = label('子代理', 'Subagent');
    const role = !isMasked() && item?.agentName ? item.agentName : '';
    return role ? `${base} · ${role}` : base;
  }

  function renderHeaderStats() {
    const hiddenSubs = showSubagents ? 0 : (listData?.subagentCount || 0);
    const count = Math.max(0, (listData?.totalCount || 0) - hiddenSubs);
    const hiddenArchived = showSubagents ? 0 : (listData?.subagentArchivedCount || 0);
    const archivedCount = Math.max(0, Math.min(count, (listData?.archivedCount || 0) - hiddenArchived));
    el('sessionsArchiveFilter').classList.toggle('hidden', archiveFilter === 'all' && archivedCount === 0);
    el('sessionsShowSubagents').closest('label').classList.toggle('hidden', !showSubagents && !listData?.subagentCount);
    const summary = el('sessionsSummary');
    if (summary) {
      if (!listData) {
        summary.textContent = '';
      } else {
        const hiddenSubBytes = showSubagents ? 0 : (listData.subagentSizeBytes || 0);
        const totalBytes = Math.max(0, (listData.totalSizeBytes || 0) - hiddenSubBytes);
        summary.textContent = archivedCount > 0
          ? label('$1 个会话（含 $2 已归档）· $3', '$1 sessions ($2 archived) · $3')
            .replace('$1', String(count))
            .replace('$2', String(archivedCount))
            .replace('$3', formatBytes(totalBytes))
          : label('$1 个会话 · $2', '$1 sessions · $2')
            .replace('$1', String(count))
            .replace('$2', formatBytes(totalBytes));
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
    sel.classList.toggle('hidden', !workspace && !workspaces.length);
    const counts = listData?.workspaceCounts || {};
    const current = workspace;
    sel.replaceChildren();
    const allOpt = document.createElement('option');
    allOpt.value = '';
    allOpt.textContent = label('全部工作区', 'All workspaces');
    sel.append(allOpt);
    for (const ws of workspaces) {
      const opt = document.createElement('option');
      opt.value = ws;
      const cnt = counts[ws];
      opt.textContent = cnt > 0 ? `${maskedWorkspace(ws)} (${cnt})` : maskedWorkspace(ws);
      sel.append(opt);
    }
    sel.value = workspaces.includes(current) ? current : '';
    workspace = sel.value;
  }

  function renderCleanBar(visible) {
    el('sessionRecycleOne').classList.toggle('hidden', isMasked() || cleanMode);
    const bar = el('sessionsCleanBar');
    const toggleBtn = el('sessionsCleanToggle');
    if (toggleBtn) {
      toggleBtn.textContent = cleanMode ? label('取消', 'Cancel') : label('批量清理', 'Batch cleanup');
      toggleBtn.classList.toggle('hidden', isMasked() || (!cleanMode && !visible.length));
      toggleBtn.classList.toggle('is-active', cleanMode);
      toggleBtn.setAttribute('aria-pressed', String(cleanMode));
    }
    if (!bar) return;
    bar.classList.toggle('hidden', !cleanMode);
    if (!cleanMode) return;

    const sizeById = new Map(visible.map(s => [s.id, s.sizeBytes || 0]));
    let selectedBytes = 0;
    for (const id of [...checkedIds]) {
      if (sizeById.has(id)) selectedBytes += sizeById.get(id);
      else checkedIds.delete(id);
    }
    const info = el('sessionsCleanInfo');
    if (info) {
      info.textContent = checkedIds.size > 0
        ? label('已选 $1 个会话（预计释放 $2）', '$1 selected ($2 to free)')
          .replace('$1', String(checkedIds.size))
          .replace('$2', formatBytes(selectedBytes))
        : '';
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
    const items = getVisibleSessions();
    renderCleanBar(items);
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
          renderCleanBar(items);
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
      if (item.isSubagent) {
        const sub = document.createElement('span');
        sub.className = 'session-subagent-pill';
        sub.textContent = subagentBadgeText(item);
        meta.append(sub);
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

    const emptyText = !selectedId
      ? label('选择会话', 'Select a session')
      : (loadingDetail && (!detailData || detailData.id !== selectedId))
        ? label('正在读取会话内容…', 'Loading conversation…')
        : (!detailData ? label('无法加载该会话内容', 'Unable to load this session') : '');
    if (emptyText) {
      emptyNode.classList.remove('hidden');
      emptyNode.textContent = emptyText;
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
      if (detailData.isSubagent) {
        const sub = document.createElement('span');
        sub.className = 'session-subagent-pill';
        sub.textContent = subagentBadgeText(detailData);
        metaEl.append(sub);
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
      const barNodes = [];
      if (editingSessionNote && !isMasked()) {
        barNodes.push(createNoteEditor({
          key: 'session:' + detailData.id,
          value: detailData.sessionNote,
          placeholder: label('为这个会话添加备注（可选）…', 'Add an optional note for this session…'),
          saveText: label('保存收藏', 'Save'),
          onSave: val => saveWholeSessionBookmark(val),
          onCancel: () => { editingSessionNote = false; renderDetail(); },
          onRemove: detailData.sessionBookmarked && detailData.sessionBookmarkId ? () => removeBookmark(detailData.sessionBookmarkId) : null,
        }));
      } else if (detailData.sessionBookmarked && detailData.sessionNote && !isMasked()) {
        const noteView = document.createElement('div');
        noteView.className = 'session-note-banner';
        const noteTag = document.createElement('strong');
        noteTag.textContent = label('会话备注：', 'Session note: ');
        noteView.append(noteTag, document.createTextNode(detailData.sessionNote));
        barNodes.push(noteView);
      }

      const pinnedExtras = !isMasked()
        ? (detailData.pinnedItems || []).filter(p => p && (p.role === 'note' || p.isSelection))
        : [];
      if (pinnedExtras.length) {
        const strip = mk('div', 'session-pinned-strip');
        const stripHead = mk('div', 'session-pinned-strip-head',
          label('本会话置顶项（$1）', 'Pinned items ($1)').replace('$1', String(pinnedExtras.length)));
        strip.append(stripHead);
        const stripList = mk('div', 'session-pinned-strip-list');
        for (const pin of pinnedExtras) {
          const item = mk('div', 'session-pinned-item');
          const tag = mk('span', 'bookmark-tag-pill' + (pin.role === 'note' ? ' is-note' : ' is-excerpt'),
            pin.role === 'note' ? label('常驻约束', 'Sticky rule') : label('片段', 'Excerpt'));
          const text = mk('span', 'session-pinned-item-text', pin.note || pin.excerpt || '');
          const acts = mk('div', 'session-pinned-item-actions');
          const memBtn = mk('button', 'btn-xs session-memory-btn' + (pin.pinnedToMemory ? ' is-active' : ''),
            pin.pinnedToMemory ? label('已设压缩必留', 'Kept after /compact') : label('压缩必留', 'Keep after /compact'));
          memBtn.type = 'button';
          memBtn.addEventListener('click', () => toggleBookmarkMemory(pin));
          acts.append(memBtn);
          if (typeof pin.stepIndex === 'number' && pin.stepIndex >= 0) {
            const jumpBtn = mk('button', 'btn-xs btn-ghost', label('定位', 'Jump'));
            jumpBtn.type = 'button';
            jumpBtn.addEventListener('click', () => {
              const targetEl = el('sessionMessages')?.querySelector(`article[data-step-index="${pin.stepIndex}"]`);
              if (targetEl) {
                targetEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
                targetEl.classList.add('is-jump-highlight');
                setTimeout(() => targetEl.classList.remove('is-jump-highlight'), 1800);
              }
            });
            acts.append(jumpBtn);
          }
          const delBtn = mk('button', 'btn-xs btn-danger-ghost', label('删除', 'Delete'));
          delBtn.type = 'button';
          delBtn.addEventListener('click', () => removeBookmark(pin.id));
          acts.append(delBtn);
          item.append(tag, text, acts);
          stripList.append(item);
        }
        strip.append(stripList);
        barNodes.push(strip);
      }

      if (barNodes.length) {
        bmBar.classList.remove('hidden');
        bmBar.replaceChildren(...barNodes);
      } else {
        bmBar.classList.add('hidden');
        bmBar.replaceChildren();
      }
    }

    const stream = el('sessionMessages');
    if (!stream) return;
    window.RegravitySharedUI.syncMessageFilters(isMasked() ? [] : detailData.messages || [], el('sessionShowTools'), el('sessionShowThinking'));
    if (isMasked()) {
      hitNodes = [];
      hitIdx = -1;
      updateHitNav(false);
      const masked = document.createElement('div');
      masked.className = 'sessions-empty';
      masked.textContent = label('详情已打码', 'Details hidden');
      stream.replaceChildren(masked);
      return;
    }
    const msgs = detailData.messages || [];
    if (!msgs.length) {
      hitNodes = [];
      hitIdx = -1;
      updateHitNav(false);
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

      const msgActions = document.createElement('div');
      msgActions.className = 'session-msg-actions';
      if (msg.bookmarked) {
        const memToggle = document.createElement('button');
        memToggle.type = 'button';
        memToggle.className = 'session-bm-btn session-memory-btn' + (msg.pinnedToMemory ? ' is-active' : '');
        memToggle.textContent = msg.pinnedToMemory
          ? label('已设压缩必留', 'Kept after /compact')
          : label('压缩必留', 'Keep after /compact');
        memToggle.addEventListener('click', () => {
          saveMessageBookmark(msg, msg.note || '', !msg.pinnedToMemory);
        });
        msgActions.append(memToggle);
      }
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
      msgActions.append(bmBtn);
      head.append(msgActions);
      card.append(head);

      if (hasVisibleThinking(msg)) {
        const thinkBox = document.createElement('details');
        thinkBox.className = 'session-thinking';
        const thinkSum = document.createElement('summary');
        thinkSum.className = 'session-thinking-summary';
        thinkSum.textContent = label('思考过程', 'Thinking');
        const thinkBody = document.createElement('div');
        thinkBody.className = 'session-thinking-body';
        renderRichContent(thinkBody, msg.thinking, query);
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
        card.append(createNoteEditor({
          key: 'step:' + detailData.id + ':' + msg.stepIndex,
          value: msg.note,
          placeholder: label('添加收藏备注（可选），方便以后搜索…', 'Add an optional note for quick search later…'),
          saveText: label('保存收藏', 'Save'),
          showMemoryToggle: true,
          pinnedToMemory: Boolean(msg.pinnedToMemory),
          onSave: (val, pinnedToMemory) => saveMessageBookmark(msg, val, pinnedToMemory),
          onCancel: () => { editingStep = null; renderDetail(); },
          onRemove: msg.bookmarked && msg.bookmarkId ? () => removeBookmark(msg.bookmarkId) : null,
        }));
      }

      frag.append(card);
    }

    stream.replaceChildren(frag);

    hitNodes = (!isMasked() && query.trim()) ? [...stream.querySelectorAll('mark.session-hit')] : [];
    hitIdx = hitNodes.length ? 0 : -1;
    updateHitNav(false);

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
    } else if (hitNodes.length) {
      focusHit(0);
    }
  }

  function renderBookmarks() {
    const list = el('sessionsBookmarkList');
    if (!list) return;
    const visibleBookmarks = bookmarkMemoryOnly
      ? bookmarks.filter(bm => Boolean(bm.pinnedToMemory))
      : bookmarks;
    if (!visibleBookmarks.length) {
      const empty = document.createElement('div');
      empty.className = 'sessions-empty';
      empty.textContent = (bookmarkQuery || bookmarkMemoryOnly)
        ? label('没有匹配的收藏', 'No matching bookmarks')
        : label('还没有收藏消息。在会话阅读区点击任意消息右上角的「收藏」即可保存重点与备注。', 'No bookmarks yet. Click Bookmark on any message while reading a session to save key insights and notes.');
      list.replaceChildren(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    for (let bmIdx = 0; bmIdx < visibleBookmarks.length; bmIdx++) {
      const bm = visibleBookmarks[bmIdx];
      const card = document.createElement('article');
      card.className = 'card bookmark-card';

      const head = document.createElement('div');
      head.className = 'bookmark-head';
      const titleWrap = document.createElement('div');
      titleWrap.className = 'bookmark-meta-wrap';
      const title = document.createElement('div');
      title.className = 'bookmark-session-title';
      appendHighlighted(title, isMasked() ? maskedSessionTitle(bm.sessionId, bm.sessionTitle) : (bm.sessionTitle || bm.sessionId), isMasked() ? '' : bookmarkQuery);
      if (bm.role === 'note') {
        title.append(' ', mk('span', 'bookmark-tag-pill is-note', label('常驻约束', 'Sticky rule')));
      } else if (bm.isSelection) {
        title.append(' ', mk('span', 'bookmark-tag-pill is-excerpt', label('片段', 'Excerpt')));
      }
      titleWrap.append(title);

      const sub = document.createElement('div');
      sub.className = 'bookmark-sub';
      const subParts = [];
      if (bm.workspace) subParts.push(maskedWorkspace(bm.workspace));
      subParts.push(
        bm.role === 'note'
          ? label('常驻约束', 'Sticky rule')
          : (bm.role === 'session' || bm.stepIndex < 0
            ? label('整个会话', 'Whole session')
            : (bm.role === 'user' ? label('用户', 'User') : label('助手', 'Assistant')))
      );
      subParts.push(formatTime(bm.updatedAtMs || bm.createdAtMs));
      sub.textContent = subParts.join(' · ');
      titleWrap.append(sub);
      head.append(titleWrap);

      const actions = document.createElement('div');
      actions.className = 'bookmark-actions';
      const memBtn = document.createElement('button');
      memBtn.type = 'button';
      memBtn.className = 'btn-xs session-memory-btn' + (bm.pinnedToMemory ? ' is-active' : '');
      memBtn.disabled = isMasked();
      memBtn.textContent = bm.pinnedToMemory
        ? label('已设压缩必留', 'Kept after /compact')
        : label('压缩必留', 'Keep after /compact');
      memBtn.addEventListener('click', () => {
        if (!isMasked()) toggleBookmarkMemory(bm);
      });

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

      const toNoteBtn = document.createElement('button');
      toNoteBtn.type = 'button';
      toNoteBtn.className = 'btn-xs btn-ghost';
      toNoteBtn.disabled = isMasked() || !backend()?.ConvertBookmarkToNote;
      toNoteBtn.textContent = label('转为笔记', 'Save as note');
      toNoteBtn.addEventListener('click', () => {
        if (!isMasked()) convertPinToNote(bm.id);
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
      delBtn.disabled = isMasked();
      delBtn.textContent = label('删除', 'Delete');
      delBtn.addEventListener('click', () => {
        if (!isMasked()) removeBookmark(bm.id);
      });

      actions.append(memBtn, toNoteBtn, jumpBtn, editBtn, delBtn);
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
        card.append(createNoteEditor({
          key: bm.id,
          value: bm.note,
          saveText: label('保存', 'Save'),
          showMemoryToggle: true,
          pinnedToMemory: Boolean(bm.pinnedToMemory),
          onSave: async (val, memVal) => {
            const app = backend();
            if (!app?.SaveSessionBookmark) return;
            try {
              await app.SaveSessionBookmark({
                id: bm.id, sessionId: bm.sessionId, sessionTitle: bm.sessionTitle,
                workspace: bm.workspace, stepIndex: bm.stepIndex, turnOrdinal: bm.turnOrdinal || 0,
                anchorHash: bm.anchorHash || '', isSelection: Boolean(bm.isSelection),
                pinnedToMemory: Boolean(memVal), role: bm.role,
                excerpt: bm.excerpt, note: val,
              });
              bookmarkDrafts.delete(bm.id);
              editingBookmarkId = null;
              await loadBookmarks();
              if (selectedId === bm.sessionId && detailData && detailData.id === bm.sessionId) loadDetail(bm.sessionId);
            } catch (err) {
              setStatus(errorText(err), true);
            }
          },
          onCancel: () => { editingBookmarkId = null; renderBookmarks(); },
        }));
      }

      if (bm.excerpt) {
        const quote = document.createElement('blockquote');
        quote.className = 'bookmark-excerpt';
        if (isMasked()) quote.textContent = label('详情已打码', 'Details hidden');
        else renderRichContent(quote, bm.excerpt, bookmarkQuery);
        card.append(quote);
      }

      frag.append(card);
    }
    list.replaceChildren(frag);
  }

  function formatNoteCopyMarkdown(n) {
    const lines = [`# ${n.title || ''}`];
    const meta = [];
    if (n.updatedAtMs || n.createdAtMs) meta.push(`- **时间**: ${formatShortTime(n.updatedAtMs || n.createdAtMs)}`);
    if (n.workspace) meta.push(`- **项目**: ${n.workspace}`);
    if (n.sessionTitle || n.sessionId) {
      meta.push(`- **会话**: ${n.sessionTitle || ''}${n.sessionId ? ` (\`${n.sessionId}\`)` : ''}`.trim());
    }
    if (meta.length) lines.push('', ...meta);
    if (n.content) lines.push('', n.content);
    return lines.join('\n').trimEnd() + '\n';
  }

  function buildNoteEditorForm(initial, onSave, onCancel) {
    const key = initial?.id || '';
    const draft = noteDrafts.get(key) || initial;
    const form = mk('form', 'note-editor-card');
    const titleInp = mk('input', 'note-editor-input');
    titleInp.type = 'text';
    titleInp.value = draft?.title || '';
    titleInp.placeholder = label('笔记标题（可留空自动提取）', 'Note title (optional)');

    const bodyArea = mk('textarea', 'note-editor-textarea');
    bodyArea.value = draft?.content || '';
    bodyArea.placeholder = label('输入笔记内容（支持 Markdown）…', 'Write note content (Markdown supported)…');

    const row = mk('div', 'note-editor-row');
    const metaInputs = mk('div', 'note-editor-meta-inputs');
    const wsInp = mk('input', 'note-editor-input');
    wsInp.type = 'text';
    wsInp.value = draft?.workspace || '';
    wsInp.placeholder = label('关联项目（可选）', 'Project (optional)');
    metaInputs.append(wsInp);

    const acts = mk('div', 'note-editor-actions');
    const cancelBtn = mk('button', 'btn-xs btn-ghost', label('取消', 'Cancel'));
    cancelBtn.type = 'button';
    const remember = () => noteDrafts.set(key, {
      title: titleInp.value, content: bodyArea.value, workspace: wsInp.value,
    });
    for (const field of [titleInp, bodyArea, wsInp]) field.addEventListener('input', remember);
    cancelBtn.addEventListener('click', () => {
      noteDrafts.delete(key);
      onCancel();
    });
    const saveBtn = mk('button', 'btn-xs btn-primary', label('保存', 'Save'));
    saveBtn.type = 'submit';
    acts.append(cancelBtn, saveBtn);
    row.append(metaInputs, acts);
    form.append(titleInp, bodyArea, row);
    const validateBody = window.RegravitySharedUI.bindNoteLimit(bodyArea, saveBtn);

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const titleVal = titleInp.value.trim();
      const contentVal = bodyArea.value.trim();
      if ((!titleVal && !contentVal) || !validateBody()) return;
      saveBtn.disabled = true;
      try {
        await onSave({
          id: initial?.id || '',
          title: titleVal,
          content: contentVal,
          workspace: wsInp.value.trim(),
          sessionId: initial?.sessionId || '',
          sessionTitle: initial?.sessionTitle || '',
          sourcePinId: initial?.sourcePinId || '',
        });
      } catch (err) {
        setStatus(errorText(err), true);
      } finally {
        validateBody();
      }
    });
    return form;
  }

  function renderNotesBadge() {
    const badge = el('sessionsNotesBadge');
    if (badge) badge.textContent = notes.length ? String(notes.length) : '';
  }

  function renderNotes() {
    renderNotesBadge();
    el('notesCreateBtn').disabled = isMasked();
    const editorHost = el('notesEditorHost');
    if (editorHost) {
      editorHost.classList.toggle('hidden', !creatingNote || isMasked());
      if (creatingNote && !isMasked()) {
        editorHost.replaceChildren(buildNoteEditorForm(
          null,
          async payload => {
            const app = backend();
            if (!app?.SaveNote) return;
            const submitted = noteDrafts.get('');
            await app.SaveNote(payload);
            if (submitted === noteDrafts.get('')) {
              noteDrafts.delete('');
              creatingNote = false;
            }
            await loadNotes();
            setStatus(label('已保存笔记', 'Note saved'));
          },
          () => { creatingNote = false; renderNotes(); }
        ));
      } else {
        editorHost.replaceChildren();
      }
    }

    const list = el('sessionsNotesList');
    if (!list) return;
    if (!notes.length) {
      const emptyMsg = noteQuery
        ? label('没有匹配的笔记。', 'No matching notes.')
        : label('暂无笔记。点击「新建笔记」或在「我的收藏」中将图钉转为笔记。', 'No notes yet. Click "New note" or convert a pin from Bookmarks.');
      list.replaceChildren(mk('div', 'sessions-detail-empty', emptyMsg));
      return;
    }

    const frag = document.createDocumentFragment();
    for (const n of notes) {
      if (editingNoteId === n.id && !isMasked()) {
        frag.append(buildNoteEditorForm(
          n,
          async payload => {
            const app = backend();
            if (!app?.SaveNote) return;
            const submitted = noteDrafts.get(n.id);
            await app.SaveNote(payload);
            if (submitted === noteDrafts.get(n.id)) {
              noteDrafts.delete(n.id);
              if (editingNoteId === n.id) editingNoteId = null;
            }
            await loadNotes();
            setStatus(label('已更新笔记', 'Note updated'));
          },
          () => { editingNoteId = null; renderNotes(); }
        ));
        continue;
      }

      const card = mk('article', 'note-card');
      const head = mk('div', 'note-card-head');
      const titleEl = mk('h4', 'note-card-title');
      if (isMasked()) titleEl.textContent = label('详情已打码', 'Details hidden');
      else appendHighlighted(titleEl, n.title || '', noteQuery);

      const acts = mk('div', 'note-card-actions');
      const copyBtn = mk('button', 'btn-xs btn-ghost', label('复制', 'Copy'));
      copyBtn.type = 'button';
      copyBtn.disabled = isMasked();
      copyBtn.addEventListener('click', async () => {
        if (isMasked()) return;
        const ok = await copyText(formatNoteCopyMarkdown(n));
        if (ok) setStatus(label('笔记已复制', 'Note copied'));
      });
      acts.append(copyBtn);

      if (n.sessionId) {
        const jumpBtn = mk('button', 'btn-xs btn-ghost', label('查看会话', 'Open session'));
        jumpBtn.type = 'button';
        jumpBtn.addEventListener('click', () => {
          selectedId = n.sessionId;
          switchSubView('all');
          renderList();
          loadDetail(n.sessionId);
        });
        acts.append(jumpBtn);
      }

      const editBtn = mk('button', 'btn-xs btn-ghost', label('编辑', 'Edit'));
      editBtn.type = 'button';
      editBtn.disabled = isMasked();
      editBtn.addEventListener('click', () => {
        if (isMasked()) return;
        editingNoteId = n.id;
        renderNotes();
      });

      const delBtn = mk('button', 'btn-xs btn-danger-ghost', label('删除', 'Delete'));
      delBtn.type = 'button';
      delBtn.disabled = isMasked();
      delBtn.addEventListener('click', () => {
        if (!isMasked()) deleteNoteById(n.id);
      });

      acts.append(editBtn, delBtn);
      head.append(titleEl, acts);
      card.append(head);

      const meta = mk('div', 'note-card-meta');
      const ts = n.updatedAtMs || n.createdAtMs;
      if (ts) meta.append(mk('span', '', formatShortTime(ts)));
      if (n.workspace) meta.append(mk('span', 'note-card-pill', maskedWorkspace(n.workspace)));
      if (n.sessionTitle) meta.append(mk('span', 'note-card-pill', maskedSessionTitle(n.sessionId, n.sessionTitle)));
      if (n.sessionId && !isMasked()) meta.append(mk('span', 'note-card-id', n.sessionId));
      card.append(meta);

      if (n.content) {
        const body = mk('div', 'note-card-body');
        if (isMasked()) body.textContent = label('详情已打码', 'Details hidden');
        else renderRichContent(body, n.content, noteQuery);
        card.append(body);
      }
      frag.append(card);
    }
    list.replaceChildren(frag);
  }

  async function syncNotesPluginBanner() {
    const banner = el('notesPluginBanner');
    if (!banner) return;
    const app = backend();
    if (!app?.GetCompanionPlugin) {
      banner.classList.add('hidden');
      return;
    }
    try {
      const st = await app.GetCompanionPlugin();
      banner.classList.toggle('hidden', !st?.available || Boolean(st?.installed));
    } catch {
      banner.classList.add('hidden');
    }
  }

  async function loadNotes() {
    const app = backend();
    if (!app?.ListNotes) return;
    const seq = ++notesReqSeq;
    try {
      const next = await app.ListNotes(noteQuery);
      if (seq !== notesReqSeq) return;
      notes = Array.isArray(next) ? next : [];
      renderNotes();
    } catch (err) {
      if (seq !== notesReqSeq) return;
      setStatus(errorText(err), true);
    }
  }

  async function deleteNoteById(id) {
    const app = backend();
    if (!app?.DeleteNote || !id) return;
    try {
      await app.DeleteNote(id);
      if (editingNoteId === id) editingNoteId = null;
      await loadNotes();
      setStatus(label('已删除笔记', 'Note deleted'));
    } catch (err) {
      setStatus(errorText(err), true);
    }
  }

  async function convertPinToNote(bookmarkId) {
    const app = backend();
    if (!app?.ConvertBookmarkToNote || !bookmarkId) return;
    try {
      await app.ConvertBookmarkToNote(bookmarkId);
      await loadNotes();
      setStatus(label('已转为笔记，可在「笔记」页查看', 'Saved as note — view in Notes tab'));
    } catch (err) {
      setStatus(errorText(err), true);
    }
  }

  function switchSubView(next) {
    subView = next === 'bookmarks' ? 'bookmarks' : (next === 'notes' ? 'notes' : 'all');
    const tabAll = el('sessionsTabAll');
    const tabBm = el('sessionsTabBookmarks');
    const tabNotes = el('sessionsTabNotes');
    if (tabAll) {
      tabAll.classList.toggle('is-active', subView === 'all');
      tabAll.setAttribute('aria-selected', String(subView === 'all'));
    }
    if (tabBm) {
      tabBm.classList.toggle('is-active', subView === 'bookmarks');
      tabBm.setAttribute('aria-selected', String(subView === 'bookmarks'));
    }
    if (tabNotes) {
      tabNotes.classList.toggle('is-active', subView === 'notes');
      tabNotes.setAttribute('aria-selected', String(subView === 'notes'));
    }
    el('sessionsAllView')?.classList.toggle('hidden', subView !== 'all');
    el('sessionsBookmarksView')?.classList.toggle('hidden', subView !== 'bookmarks');
    el('sessionsNotesView')?.classList.toggle('hidden', subView !== 'notes');
    if (subView === 'bookmarks') {
      loadBookmarks();
    } else if (subView === 'notes') {
      loadNotes();
      syncNotesPluginBanner();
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
      if (requestedId && selectedId === requestedId && !showSubagents &&
        (res?.sessions || []).some(s => s.id === requestedId && s.isSubagent)) {
        showSubagents = true;
        const subCb = el('sessionsShowSubagents');
        if (subCb) subCb.checked = true;
      }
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

  let bookmarksReqSeq = 0;
  async function loadBookmarks() {
    const app = backend();
    if (!app?.ListSessionBookmarks) return;
    const seq = ++bookmarksReqSeq;
    try {
      const next = (await app.ListSessionBookmarks(bookmarkQuery)) || [];
      if (seq !== bookmarksReqSeq) return;
      bookmarks = next;
      renderBookmarks();
      renderHeaderStats();
    } catch (err) {
      if (seq !== bookmarksReqSeq) return;
      setStatus(errorText(err), true);
    }
  }

  async function saveDetailBookmark(fields, onClear) {
    const app = backend();
    if (!app?.SaveSessionBookmark || !detailData) return;
    const targetId = detailData.id;
    try {
      await app.SaveSessionBookmark({
        sessionId: targetId,
        sessionTitle: detailData.title,
        workspace: detailData.workspace,
        ...fields,
      });
      bookmarkDrafts.delete(fields.role === 'session' ? 'session:' + targetId : 'step:' + targetId + ':' + fields.stepIndex);
      if (selectedId === targetId) onClear();
      setStatus(label('已保存收藏', 'Bookmark saved'), false);
      const tasks = [loadList(false)];
      if (selectedId === targetId) tasks.push(loadDetail(targetId));
      await Promise.all(tasks);
    } catch (err) {
      setStatus(errorText(err), true);
    }
  }

  function saveWholeSessionBookmark(note) {
    const firstUser = (detailData?.messages || []).find(m => m.role === 'user' && m.content);
    return saveDetailBookmark({
      id: detailData?.sessionBookmarkId || '',
      stepIndex: -1,
      role: 'session',
      excerpt: firstUser ? firstUser.content.trim() : (detailData?.title || ''),
      note: note || '',
    }, () => { editingSessionNote = false; });
  }

  function saveMessageBookmark(msg, note, pinnedToMemory) {
    return saveDetailBookmark({
      id: msg.bookmarkId || '',
      stepIndex: msg.stepIndex,
      role: msg.role,
      excerpt: (msg.content || '').trim() || (msg.toolNames || []).join(', '),
      note: note || '',
      pinnedToMemory: pinnedToMemory !== undefined ? Boolean(pinnedToMemory) : Boolean(msg.pinnedToMemory),
    }, () => { editingStep = null; });
  }

  async function toggleBookmarkMemory(bm) {
    const app = backend();
    if (!app?.SaveSessionBookmark || !bm) return;
    try {
      await app.SaveSessionBookmark({
        id: bm.id,
        sessionId: bm.sessionId,
        sessionTitle: bm.sessionTitle,
        workspace: bm.workspace,
        stepIndex: bm.stepIndex,
        turnOrdinal: bm.turnOrdinal || 0,
        anchorHash: bm.anchorHash || '',
        isSelection: Boolean(bm.isSelection),
        pinnedToMemory: !bm.pinnedToMemory,
        role: bm.role,
        excerpt: bm.excerpt,
        note: bm.note || '',
      });
      if (subView === 'bookmarks') await loadBookmarks();
      if (selectedId === bm.sessionId && detailData && detailData.id === bm.sessionId) {
        await loadDetail(bm.sessionId);
      }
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

  async function copyHandoff() {
    const app = backend();
    if (!app?.GetSessionHandoff || !selectedId) return;
    try {
      const md = await app.GetSessionHandoff(selectedId);
      const copied = copyText ? await copyText(md) : (await navigator.clipboard.writeText(md), true);
      if (!copied) throw new Error(label('复制失败', 'Copy failed'));
      const btn = el('sessionCopyHandoff');
      if (btn) {
        const orig = label('复制交接摘要', 'Copy handoff');
        btn.textContent = label('已复制', 'Copied');
        clearTimeout(handoffCopyTimer);
        handoffCopyTimer = setTimeout(() => { btn.textContent = orig; }, 1600);
      }
      setStatus(label('已复制交接摘要到剪贴板', 'Handoff summary copied to clipboard'), false);
    } catch (err) {
      setStatus(errorText(err), true);
    }
  }

  async function copyMarkdown() {
    const app = backend();
    if (!app?.GetSessionMarkdown || !selectedId) return;
    const includeTools = Boolean(el('sessionShowTools')?.checked);
    const includeThinking = Boolean(el('sessionShowThinking')?.checked);
    try {
      const md = await app.GetSessionMarkdown(selectedId, includeTools, includeThinking);
      const copied = copyText ? await copyText(md) : (await navigator.clipboard.writeText(md), true);
      if (!copied) throw new Error(label('复制失败', 'Copy failed'));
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
    const includeThinking = Boolean(el('sessionShowThinking')?.checked);
    try {
      const savedPath = await app.ExportSessionMarkdown(
        selectedId,
        includeTools,
        includeThinking,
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
      if (!failCount && !checkedIds.size) cleanMode = false;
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
  el('sessionsTabNotes')?.addEventListener('click', () => switchSubView('notes'));
  el('notesCreateBtn')?.addEventListener('click', () => {
    if (isMasked()) return;
    creatingNote = !creatingNote;
    renderNotes();
  });
  el('notesInstallPluginBtn')?.addEventListener('click', async () => {
    const btn = el('notesInstallPluginBtn');
    const app = backend();
    if (!app?.InstallCompanionPlugin || !btn) return;
    btn.disabled = true;
    try {
      await app.InstallCompanionPlugin();
      await syncNotesPluginBanner();
      setStatus(label('已安装 Regravity Skill 与 MCP 插件，请在 Antigravity 插件页启用', 'Regravity Skill & MCP plugin installed — enable it in Antigravity Plugins'));
    } catch (err) {
      setStatus(errorText(err), true);
    } finally {
      btn.disabled = false;
    }
  });
  el('notesSearch')?.addEventListener('input', e => {
    noteQuery = e.target.value || '';
    clearTimeout(noteSearchTimer);
    noteSearchTimer = setTimeout(() => loadNotes(), 160);
  });
  el('sessionsRefresh')?.addEventListener('click', () => {
    if (subView === 'bookmarks') loadBookmarks();
    if (subView === 'notes') loadNotes();
    loadList(true);
    if (selectedId) loadDetail(selectedId);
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

  el('sessionsShowSubagents')?.addEventListener('change', e => {
    showSubagents = Boolean(e.target.checked);
    const visible = getVisibleSessions();
    const visibleIds = new Set(visible.map(s => s.id));
    for (const id of [...checkedIds]) {
      if (!visibleIds.has(id)) checkedIds.delete(id);
    }
    if (selectedId && !visibleIds.has(selectedId)) {
      selectedId = visible[0]?.id || '';
      detailData = null;
      if (selectedId) loadDetail(selectedId);
      else renderDetail();
    }
    renderList();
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
  el('sessionHitPrev')?.addEventListener('click', () => focusHit(hitIdx - 1));
  el('sessionHitNext')?.addEventListener('click', () => focusHit(hitIdx + 1));
  el('sessionCopyHandoff')?.addEventListener('click', copyHandoff);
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

  el('bookmarksMemoryOnly')?.addEventListener('change', e => {
    bookmarkMemoryOnly = Boolean(e.target.checked);
    renderBookmarks();
  });

  function syncPrivacy() {
    if (isMasked()) {
      cleanMode = false;
      checkedIds.clear();
    }
    for (const [id, term] of [['sessionsSearch', query], ['bookmarksSearch', bookmarkQuery], ['notesSearch', noteQuery]]) {
      const field = el(id);
      field.readOnly = isMasked();
      field.value = isMasked() ? '' : term;
    }
    renderStatus();
    renderList();
    renderDetail();
    renderBookmarks();
    renderNotes();
  }
  privacy?.addEventListener('change', syncPrivacy);
  if (isMasked()) syncPrivacy();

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
          loadNotes();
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
    openSubView(next) {
      if (next === 'bookmarks' || next === 'notes' || next === 'all') {
        switchSubView(next);
      }
    },
    languageChanged() {
      syncStaticPlaceholders();
      renderList();
      renderDetail();
      if (subView === 'bookmarks') renderBookmarks();
      if (subView === 'notes') renderNotes();
    },
    renderMarkdown(container, text, term) {
      renderRichContent(container, text, term || '');
    },
  };
}
