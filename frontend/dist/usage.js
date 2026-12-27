'use strict';

function createUsagePanel({ backend, label, getLanguage, formatShortTime, errorText, onOpenSession }) {
  const el = id => document.getElementById(id);
  const panel = el('usagePanel');
  const tooltip = el('usageTooltip');
  const privacy = el('accountPrivacy');

  let active = false;
  let rangeKey = '30d';
  let activityMode = 'daily';
  let data = null;
  let loading = false;
  let reqSeq = 0;
  let convQuery = '';
  let convWorkspace = '';
  let convModel = '';
  let convSort = 'recent';
  let convShowSubagents = false;
  const expandedConvs = new Set();
  const turnCache = new Map();
  const maskedWorkspaceIndex = new Map();
  const maskedConvIndex = new Map();

  function maskedConvTitle(id, title) {
    if (!privacy?.checked) return title || id;
    const key = String(id || title || '');
    if (!maskedConvIndex.has(key)) {
      for (const c of (data?.conversations || [])) {
        if (c?.id && !maskedConvIndex.has(c.id)) maskedConvIndex.set(c.id, maskedConvIndex.size + 1);
      }
      if (!maskedConvIndex.has(key)) maskedConvIndex.set(key, maskedConvIndex.size + 1);
    }
    return label('会话', 'Conversation') + ' #' + maskedConvIndex.get(key);
  }

  function formatUsd(val) {
    const n = Number(val || 0);
    if (!Number.isFinite(n) || n <= 0) return '$0.00';
    return n >= 100 ? '$' + n.toFixed(0) : '$' + n.toFixed(2);
  }

  function loadConversationTurns(convId) {
    if (!convId || turnCache.has(convId)) return;
    const app = backend();
    if (!app?.GetUsageConversationTurns) return;
    turnCache.set(convId, { loading: true, items: null });
    app.GetUsageConversationTurns(convId).then(items => {
      turnCache.set(convId, { loading: false, items: Array.isArray(items) ? items : [] });
      if (expandedConvs.has(convId)) renderConversations();
    }).catch(() => {
      turnCache.set(convId, { loading: false, items: [] });
      if (expandedConvs.has(convId)) renderConversations();
    });
  }

  function maskedWorkspace(ws) {
    if (!ws || !privacy?.checked) return ws;
    const key = String(ws).toLowerCase();
    if (!maskedWorkspaceIndex.has(key)) {
      for (const c of (data?.conversations || [])) {
        if (c?.workspace) {
          const k = String(c.workspace).toLowerCase();
          if (!maskedWorkspaceIndex.has(k)) maskedWorkspaceIndex.set(k, maskedWorkspaceIndex.size + 1);
        }
      }
      if (!maskedWorkspaceIndex.has(key)) {
        maskedWorkspaceIndex.set(key, maskedWorkspaceIndex.size + 1);
      }
    }
    return label('工作区', 'Workspace') + ' ' + maskedWorkspaceIndex.get(key);
  }

  function convModelEntry(conv, modelName) {
    if (!modelName) return null;
    return (conv?.models || []).find(m => m.model === modelName) || null;
  }

  function convMetricTotal(conv) {
    if (convModel) return convModelEntry(conv, convModel)?.total || 0;
    return conv?.total || 0;
  }

  function convMetricTurns(conv) {
    if (convModel) return convModelEntry(conv, convModel)?.turns || 0;
    return conv?.turns || 0;
  }

  function syncConvPlaceholders() {
    const search = el('usageConvSearch');
    if (search) search.placeholder = label('搜索会话标题…', 'Search conversation titles…');
  }

  function renderConversationFilters() {
    const items = data?.conversations || [];
    const wsSel = el('usageConvWorkspace');
    if (wsSel) {
      const wsSet = [];
      const seen = new Set();
      for (const c of items) {
        if (c.workspace && !seen.has(c.workspace)) {
          seen.add(c.workspace);
          wsSet.push(c.workspace);
        }
      }
      wsSet.sort((a, b) => a.localeCompare(b));
      const cur = convWorkspace;
      wsSel.replaceChildren();
      const allOpt = document.createElement('option');
      allOpt.value = '';
      allOpt.textContent = label('全部工作区', 'All workspaces');
      wsSel.append(allOpt);
      for (const ws of wsSet) {
        const opt = document.createElement('option');
        opt.value = ws;
        opt.textContent = maskedWorkspace(ws);
        wsSel.append(opt);
      }
      wsSel.value = seen.has(cur) ? cur : '';
      convWorkspace = wsSel.value;
    }

    const modelSel = el('usageConvModel');
    if (modelSel) {
      const totalsByModel = new Map();
      for (const c of items) {
        for (const m of (c.models || [])) {
          if (m.model) totalsByModel.set(m.model, (totalsByModel.get(m.model) || 0) + (m.total || 0));
        }
      }
      const models = [...totalsByModel.keys()].sort((a, b) => (totalsByModel.get(b) - totalsByModel.get(a)) || a.localeCompare(b));
      const cur = convModel;
      modelSel.replaceChildren();
      const allOpt = document.createElement('option');
      allOpt.value = '';
      allOpt.textContent = label('全部模型', 'All models');
      modelSel.append(allOpt);
      for (const name of models) {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        modelSel.append(opt);
      }
      modelSel.value = totalsByModel.has(cur) ? cur : '';
      convModel = modelSel.value;
    }
  }

  const isZh = () => {
    const lang = getLanguage();
    return lang === 'zh-CN' || lang === 'zh-Hant';
  };

  function formatExact(n) {
    return new Intl.NumberFormat(getLanguage()).format(Math.round(n || 0));
  }

  function formatScaled(n, axis) {
    const val = Number(n || 0);
    if (!Number.isFinite(val) || val === 0) return '0';
    if (isZh()) {
      const sp = axis ? '' : ' ';
      const yi = sp + (getLanguage() === 'zh-Hant' ? '億' : '亿');
      const wan = sp + (getLanguage() === 'zh-Hant' ? '萬' : '万');
      if (val >= 1e8) return (val / 1e8).toFixed(axis ? (val >= 1e9 ? 0 : 1) : (val >= 1e9 ? 1 : 2)) + yi;
      if (val >= 1e4) return (val / 1e4).toFixed(axis && val >= 1e5 ? 0 : 1) + wan;
      return axis ? String(Math.round(val)) : formatExact(val);
    }
    if (val >= 1e9) return (val / 1e9).toFixed(axis ? 1 : 2) + 'B';
    if (val >= 1e6) return (val / 1e6).toFixed(axis ? 0 : 1) + 'M';
    if (val >= 1e3) return (val / 1e3).toFixed(axis ? 0 : 1) + 'K';
    return axis ? String(Math.round(val)) : formatExact(val);
  }
  const formatCompact = n => formatScaled(n, false);
  const formatAxisTick = n => formatScaled(n, true);

  function formatDayLabel(isoDate) {
    const parts = (isoDate || '').split('-').map(Number);
    if (parts.length !== 3) return isoDate || '';
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    if (isZh()) return (d.getMonth() + 1) + '月' + d.getDate() + '日';
    return new Intl.DateTimeFormat(getLanguage(), { month: 'short', day: 'numeric' }).format(d);
  }

  function formatShortDate(isoDate) {
    const parts = (isoDate || '').split('-').map(Number);
    if (parts.length !== 3) return isoDate || '';
    return parts[1] + '/' + parts[2];
  }

  function formatMonthLabel(monthIndex) {
    if (isZh()) return (monthIndex + 1) + '月';
    return new Intl.DateTimeFormat(getLanguage(), { month: 'short' }).format(new Date(2026, monthIndex, 1));
  }

  const formatTimestamp = ms => formatShortTime(ms);

  function showTooltip(target, lines) {
    if (!tooltip) return;
    tooltip.replaceChildren(...lines.map((line, i) => {
      const div = document.createElement('div');
      div.className = i === 0 ? 'usage-tip-title' : 'usage-tip-line';
      div.textContent = line;
      return div;
    }));
    tooltip.classList.remove('hidden');
    const rect = target.getBoundingClientRect();
    const tipRect = tooltip.getBoundingClientRect();
    let left = rect.left + rect.width / 2 - tipRect.width / 2;
    left = Math.max(8, Math.min(window.innerWidth - tipRect.width - 8, left));
    let top = rect.top - tipRect.height - 8;
    if (top < 8) top = rect.bottom + 8;
    tooltip.style.left = left + 'px';
    tooltip.style.top = top + 'px';
  }

  function hideTooltip() {
    if (tooltip) tooltip.classList.add('hidden');
  }

  function renderSummary() {
    const s = data?.summary || {};
    const fields = [
      ['usageInput', s.input || 0],
      ['usageThinking', s.thinking || 0],
      ['usageOutput', s.output || 0],
      ['usageCache', s.cache || 0],
      ['usageTotal', s.total || 0],
    ];
    for (const [id, val] of fields) {
      const node = el(id);
      if (!node) continue;
      node.textContent = formatCompact(val);
      node.title = formatExact(val);
    }
    const turns = el('usageTurns');
    if (turns) turns.textContent = formatExact(s.turns || 0);

    const totalIn = (s.input || 0) + (s.cacheRead || 0) + (s.cacheWrite || 0);
    const hitPct = totalIn > 0 ? Math.round(((s.cacheRead || 0) / totalIn) * 100) : null;
    const cacheSub = el('usageCacheSub');
    if (cacheSub) {
      cacheSub.textContent = hitPct !== null ? label('命中 $1%', '$1% hit').replace('$1', String(hitPct)) : '';
    }
    const totalSub = el('usageTotalSub');
    if (totalSub) {
      const cost = Number(s.estimatedCostUsd || 0);
      totalSub.textContent = cost > 0 ? '≈ ' + formatUsd(cost) : '';
      totalSub.title = cost > 0 ? label('按主流公开 API 牌价折算的参考等效费用', 'Approximate equivalent public API cost for reference') : '';
    }
    const turnsSub = el('usageTurnsSub');
    if (turnsSub) {
      turnsSub.textContent = s.conversations > 0
        ? formatExact(s.conversations) + ' ' + label('个会话', 'conversations')
        : '';
    }
  }

  function renderActivity() {
    const host = el('usageActivityBody');
    if (!host) return;
    const days = data?.activity || [];
    if (!days.length) {
      host.replaceChildren(makeEmpty(label('暂无本地 Token 记录。', 'No local token records found.')));
      return;
    }

    if (activityMode === 'daily') {
      renderHeatmap(host, days);
    } else if (activityMode === 'weekly') {
      renderWeeklyBars(host, days);
    } else {
      renderCumulativeLine(host, days);
    }
  }

  function renderHeatmap(host, days) {
    const nonZero = days.map(d => d.total).filter(v => v > 0).sort((a, b) => a - b);
    const q = p => nonZero.length ? nonZero[Math.min(nonZero.length - 1, Math.floor(nonZero.length * p))] : 0;
    const t1 = q(0.25), t2 = q(0.55), t3 = q(0.82);
    const levelFor = v => {
      if (!v) return 0;
      if (v <= t1) return 1;
      if (v <= t2) return 2;
      if (v <= t3) return 3;
      return 4;
    };

    const weeks = [];
    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7));
    }

    const wrap = document.createElement('div');
    wrap.className = 'heatmap-wrap';

    const grid = document.createElement('div');
    grid.className = 'heatmap-grid';
    grid.style.setProperty('--weeks', String(weeks.length));

    const monthRow = document.createElement('div');
    monthRow.className = 'heatmap-months';
    monthRow.style.setProperty('--weeks', String(weeks.length));

    let lastMonth = -1;
    weeks.forEach((week, colIdx) => {
      const col = document.createElement('div');
      col.className = 'heatmap-col';
      for (let row = 0; row < 7; row++) {
        const day = week[row];
        const cell = document.createElement('span');
        if (!day || !day.date) {
          cell.className = 'heatmap-cell heatmap-pad';
        } else {
          cell.className = 'heatmap-cell';
          cell.dataset.level = String(levelFor(day.total));
          cell.addEventListener('pointerenter', () => {
            const unit = label('个 Token', 'tokens');
            const summaryLine = day.total > 0
              ? formatCompact(day.total).replace(/\s+/g, '') + ' ' + unit
              : '0 ' + unit;
            showTooltip(cell, [formatDayLabel(day.date), summaryLine]);
          });
          cell.addEventListener('pointerleave', hideTooltip);
        }
        col.append(cell);
      }
      grid.append(col);

      const mLabel = document.createElement('span');
      mLabel.className = 'heatmap-month';
      const firstOfMonth = week.find(d => d && d.date && d.date.endsWith('-01'));
      if (firstOfMonth) {
        const m = Number(firstOfMonth.date.split('-')[1]) - 1;
        if (m !== lastMonth) {
          mLabel.textContent = formatMonthLabel(m);
          lastMonth = m;
        }
      }
      monthRow.append(mLabel);
    });

    wrap.append(grid, monthRow);
    host.replaceChildren(wrap);
  }

  function renderWeeklyBars(host, days) {
    const validDays = days.filter(d => d && d.date);
    const weeks = [];
    for (let i = 0; i < validDays.length; i += 7) {
      const slice = validDays.slice(i, i + 7);
      const total = slice.reduce((acc, d) => acc + (d.total || 0), 0);
      const turns = slice.reduce((acc, d) => acc + (d.turns || 0), 0);
      weeks.push({ start: slice[0].date, end: slice[slice.length - 1].date, total, turns });
    }
    const maxVal = Math.max(1, ...weeks.map(w => w.total));
    const W = Math.max(460, Math.round(host.clientWidth || 540)), H = 136, padL = 46, padR = 10, padT = 10, padB = 22;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const svg = createSvg(W, H, 'usage-chart-svg');

    drawYAxis(svg, maxVal, padL, padT, plotW, plotH);

    const step = plotW / Math.max(1, weeks.length);
    const barW = Math.max(3, Math.min(11, step * 0.68));
    let lastMonth = -1;
    weeks.forEach((w, idx) => {
      const h = w.total > 0 ? Math.max(2, (w.total / maxVal) * plotH) : 0;
      const x = padL + idx * step + (step - barW) / 2;
      const y = padT + plotH - h;
      const hit = svgEl('rect', { x: padL + idx * step, y: padT, width: step, height: plotH, fill: 'transparent', class: 'chart-hit' });
      const bar = svgEl('rect', { x, y, width: barW, height: h, rx: 2, class: 'chart-bar-primary' });
      hit.addEventListener('pointerenter', () => {
        showTooltip(bar, [
          formatDayLabel(w.start) + ' – ' + formatDayLabel(w.end),
          label('合计', 'Total') + ': ' + formatCompact(w.total) + ' (' + formatExact(w.turns) + ' ' + label('轮', 'turns') + ')'
        ]);
      });
      hit.addEventListener('pointerleave', hideTooltip);
      svg.append(bar, hit);

      const parts = w.start.split('-').map(Number);
      const m = parts[1] - 1;
      if (m !== lastMonth && (idx === 0 || parts[2] <= 7)) {
        lastMonth = m;
        const txt = svgEl('text', { x: padL + idx * step, y: H - 5, class: 'chart-axis-text' });
        txt.textContent = formatMonthLabel(m);
        svg.append(txt);
      }
    });

    host.replaceChildren(svg);
  }

  function renderCumulativeLine(host, days) {
    const validDays = days.filter(d => d && d.date);
    let running = 0;
    const pts = validDays.map(d => {
      running += (d.total || 0);
      return { date: d.date, total: running };
    });
    const maxVal = Math.max(1, running);
    const W = Math.max(460, Math.round(host.clientWidth || 540)), H = 136, padL = 46, padR = 12, padT = 10, padB = 22;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const svg = createSvg(W, H, 'usage-chart-svg');

    const defs = svgEl('defs', {});
    const grad = svgEl('linearGradient', { id: 'usageCumGrad', x1: '0', y1: '0', x2: '0', y2: '1' });
    grad.append(
      svgEl('stop', { offset: '0%', 'stop-color': '#1d7ff2', 'stop-opacity': '0.26' }),
      svgEl('stop', { offset: '100%', 'stop-color': '#1d7ff2', 'stop-opacity': '0.02' })
    );
    defs.append(grad);
    svg.append(defs);

    drawYAxis(svg, maxVal, padL, padT, plotW, plotH);

    const coords = pts.map((p, i) => {
      const x = padL + (pts.length > 1 ? (i / (pts.length - 1)) * plotW : plotW);
      const y = padT + plotH - (p.total / maxVal) * plotH;
      return [x, y];
    });
    const linePath = coords.map(([x, y], i) => (i === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1)).join(' ');
    const areaPath = linePath + ` L${(padL + plotW).toFixed(1)} ${(padT + plotH).toFixed(1)} L${padL.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;
    svg.append(
      svgEl('path', { d: areaPath, fill: 'url(#usageCumGrad)' }),
      svgEl('path', { d: linePath, fill: 'none', stroke: '#1d7ff2', 'stroke-width': '2', 'stroke-linejoin': 'round' })
    );

    // Sample up to ~52 hover bands for smooth interaction without 365 DOM nodes.
    const stride = Math.max(1, Math.floor(pts.length / 52));
    for (let i = 0; i < pts.length; i += stride) {
      const p = pts[Math.min(pts.length - 1, i)];
      const [cx, cy] = coords[Math.min(pts.length - 1, i)];
      const bandW = plotW / Math.ceil(pts.length / stride);
      const hit = svgEl('rect', { x: cx - bandW / 2, y: padT, width: bandW, height: plotH, fill: 'transparent', class: 'chart-hit' });
      const dot = svgEl('circle', { cx, cy, r: 3.5, fill: '#1d7ff2', class: 'chart-hover-dot' });
      dot.style.opacity = '0';
      hit.addEventListener('pointerenter', () => {
        dot.style.opacity = '1';
        showTooltip(dot, [
          formatDayLabel(p.date),
          label('累计总量', 'Cumulative') + ': ' + formatCompact(p.total)
        ]);
      });
      hit.addEventListener('pointerleave', () => {
        dot.style.opacity = '0';
        hideTooltip();
      });
      svg.append(dot, hit);
    }

    let lastMonth = -1;
    for (let i = 0; i < pts.length; i += 7) {
      const parts = pts[i].date.split('-').map(Number);
      const m = parts[1] - 1;
      if (m !== lastMonth && (i === 0 || parts[2] <= 7)) {
        lastMonth = m;
        const txt = svgEl('text', { x: coords[i][0], y: H - 5, class: 'chart-axis-text' });
        txt.textContent = formatMonthLabel(m);
        svg.append(txt);
      }
    }

    host.replaceChildren(svg);
  }

  function renderDailyTrend() {
    const host = el('usageTrendBody');
    if (!host) return;
    const days = data?.trend || [];
    if (!days.length || days.every(d => !d.total)) {
      host.replaceChildren(makeEmpty(label('当前时间范围内暂无用量数据。', 'No usage data in the selected range.')));
      return;
    }

    const maxVal = Math.max(1, ...days.map(d => d.total || 0));
    const W = Math.max(460, Math.round(host.clientWidth || 540)), H = 152, padL = 48, padR = 12, padT = 12, padB = 24;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const svg = createSvg(W, H, 'usage-chart-svg');

    drawYAxis(svg, maxVal, padL, padT, plotW, plotH);

    const step = plotW / days.length;
    const barW = Math.max(4, Math.min(26, step * 0.64));
    const labelEvery = Math.max(1, Math.ceil(days.length / 7));
    const minTailGap = Math.max(2, Math.ceil(labelEvery * 0.65));

    days.forEach((d, idx) => {
      const x = padL + idx * step + (step - barW) / 2;
      let curY = padT + plotH;
      const segments = [
        { val: d.cache || 0, cls: 'trend-seg-cache' },
        { val: d.input || 0, cls: 'trend-seg-input' },
        { val: d.thinking || 0, cls: 'trend-seg-thinking' },
        { val: d.output || 0, cls: 'trend-seg-output' },
      ];
      for (const seg of segments) {
        if (!seg.val) continue;
        const h = Math.max(1, (seg.val / maxVal) * plotH);
        curY -= h;
        svg.append(svgEl('rect', { x, y: curY, width: barW, height: h, rx: 1.5, class: seg.cls }));
      }
      const hit = svgEl('rect', { x: padL + idx * step, y: padT, width: step, height: plotH, fill: 'transparent', class: 'chart-hit' });
      hit.addEventListener('pointerenter', () => {
        showTooltip(hit, [
          formatDayLabel(d.date) + ' · ' + formatExact(d.turns || 0) + ' ' + label('轮', 'turns'),
          label('合计', 'Total') + ': ' + formatCompact(d.total || 0),
          label('输入', 'Input') + ': ' + formatCompact(d.input || 0) + '  ·  ' + label('思考', 'Thinking') + ': ' + formatCompact(d.thinking || 0),
          label('输出', 'Output') + ': ' + formatCompact(d.output || 0) + '  ·  ' + label('缓存', 'Cache') + ': ' + formatCompact(d.cache || 0),
        ]);
      });
      hit.addEventListener('pointerleave', hideTooltip);
      svg.append(hit);

      const isLast = idx === days.length - 1;
      const tooCloseToLast = !isLast && (days.length - 1 - idx) < minTailGap;
      if ((idx % labelEvery === 0 && !tooCloseToLast) || isLast) {
        const txt = svgEl('text', {
          x: padL + idx * step + step / 2,
          y: H - 6,
          'text-anchor': idx === 0 ? 'start' : isLast ? 'end' : 'middle',
          class: 'chart-axis-text'
        });
        txt.textContent = formatShortDate(d.date);
        svg.append(txt);
      }
    });

    host.replaceChildren(svg);
  }

  function renderCacheAlerts() {
    const card = el('usageCacheAlertsCard');
    const badge = el('usageCacheAlertsBadge');
    const list = el('usageCacheAlertsList');
    if (!card || !list) return;
    const alerts = data?.cacheAlerts || [];
    card.classList.toggle('hidden', !alerts.length);
    if (!alerts.length) {
      list.replaceChildren();
      return;
    }
    if (badge) {
      badge.textContent = label('$1 个会话值得关注', '$1 to review').replace('$1', String(alerts.length));
    }
    const masked = !!privacy?.checked;
    list.replaceChildren(...alerts.map(a => {
      const row = document.createElement('div');
      row.className = 'usage-cache-alert-row';
      const main = document.createElement('div');
      main.className = 'usage-cache-alert-main';
      const title = document.createElement('div');
      title.className = 'usage-cache-alert-title';
      title.textContent = maskedConvTitle(a.id, a.title);
      const tags = document.createElement('div');
      tags.className = 'usage-cache-alert-tags';
      if (a.workspace) {
        const ws = document.createElement('span');
        ws.className = 'session-ws-pill';
        ws.textContent = masked ? maskedWorkspace(a.workspace) : a.workspace;
        tags.append(ws);
      }
      const addTag = (cls, text) => {
        const t = document.createElement('span');
        t.className = 'usage-alert-tag ' + cls;
        t.textContent = text;
        tags.append(t);
      };
      const issues = Array.isArray(a.issues) ? a.issues : [];
      if (issues.includes('low_cache')) {
        addTag('is-danger', label('缓存命中偏低 $1%', 'Low cache $1%').replace('$1', String(Math.round((a.avgCacheRate || 0) * 100))));
      }
      if (issues.includes('cache_drop')) {
        addTag('is-warn', label('缓存骤降 ×$1', 'Cache drop ×$1').replace('$1', String(a.drops || 1)));
      }
      if (issues.includes('model_switch')) {
        addTag('is-info', label('切模型 ×$1', 'Model switch ×$1').replace('$1', String(a.switches || 2)));
      }
      main.append(title, tags);

      const actions = document.createElement('div');
      actions.className = 'usage-cache-alert-actions';
      const inspectBtn = document.createElement('button');
      inspectBtn.type = 'button';
      inspectBtn.className = 'btn-xs btn-outline';
      inspectBtn.textContent = label('展开排查', 'Inspect turns');
      inspectBtn.addEventListener('click', () => {
        if (convQuery || convWorkspace || convModel) {
          convQuery = '';
          convWorkspace = '';
          convModel = '';
          if (el('usageConvSearch')) el('usageConvSearch').value = '';
          if (el('usageConvWorkspace')) el('usageConvWorkspace').value = '';
          if (el('usageConvModel')) el('usageConvModel').value = '';
        }
        expandedConvs.add(a.id);
        loadConversationTurns(a.id);
        renderConversations();
        const targetLi = [...(el('usageConversations')?.children || [])].find(n => n.dataset?.convId === a.id);
        (targetLi || el('usageConversations'))?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
      actions.append(inspectBtn);
      if (onOpenSession && a.id) {
        const openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'btn-xs btn-ghost';
        openBtn.textContent = label('查看原会话', 'Open session');
        openBtn.addEventListener('click', () => onOpenSession(a.id));
        actions.append(openBtn);
      }
      row.append(main, actions);
      return row;
    }));
  }

  const isVariantFp = id => typeof id === 'string' && /(?:-[a-z]|-(?:trial|tiered(?:-[a-z]+)?|exp|canary))$/i.test(id);

  function buildFingerprintChips(list, showCount = true) {
    if (!Array.isArray(list) || !list.length) return null;
    const wrap = document.createElement('div');
    wrap.className = 'usage-model-fps';
    const multi = list.length > 1;
    const visible = list.slice(0, 6);
    for (const rm of visible) {
      if (!rm?.id) continue;
      const chip = document.createElement('span');
      chip.className = 'usage-fp-chip' + (isVariantFp(rm.id) ? ' is-variant' : '');
      chip.textContent = (showCount && multi) ? (rm.id + ' ×' + formatExact(rm.turns || 0)) : rm.id;
      chip.title = rm.id + ' · ' + formatExact(rm.turns || 0) + ' ' + label('轮', 'turns') +
        (rm.total ? (' · ' + formatExact(rm.total) + ' tokens') : '');
      wrap.append(chip);
    }
    if (list.length > visible.length) {
      const more = document.createElement('span');
      more.className = 'usage-fp-chip';
      more.textContent = '+' + (list.length - visible.length);
      more.title = list.slice(visible.length).map(rm => rm.id).join(', ');
      wrap.append(more);
    }
    return wrap.childElementCount ? wrap : null;
  }

  function renderModels() {
    const tbody = el('usageModelsBody');
    const empty = el('usageModelsEmpty');
    const tableWrap = el('usageModelsWrap');
    if (!tbody) return;
    const rows = data?.models || [];
    tableWrap.classList.toggle('hidden', !rows.length);
    empty.classList.toggle('hidden', !!rows.length);
    if (!rows.length) {
      empty.textContent = label('当前时间范围内暂无模型记录。', 'No model records in the selected range.');
      tbody.replaceChildren();
      return;
    }

    const maxTotal = Math.max(1, rows[0]?.total || 1);
    const costTip = label('按主流公开 API 牌价折算的参考等效费用', 'Approximate equivalent public API cost for reference');
    tbody.replaceChildren(...rows.map(m => {
      const tr = document.createElement('tr');
      const nameTd = document.createElement('td');
      nameTd.className = 'usage-col-name';
      nameTd.textContent = m.model;
      const bar = document.createElement('div');
      bar.className = 'usage-share-bar';
      const fill = document.createElement('div');
      fill.className = 'usage-share-fill';
      fill.style.width = Math.max(2, Math.round(((m.total || 0) / maxTotal) * 100)) + '%';
      bar.append(fill);
      nameTd.append(bar);
      const fps = buildFingerprintChips(m.responseModels, true);
      if (fps) nameTd.append(fps);
      tr.append(nameTd);

      const cells = [
        { text: formatExact(m.turns), cls: 'usage-col-num' },
        { text: formatCompact(m.input), title: formatExact(m.input), cls: 'usage-col-num' },
        { text: formatCompact(m.thinking), title: formatExact(m.thinking), cls: 'usage-col-num usage-thinking-text' },
        { text: formatCompact(m.output), title: formatExact(m.output), cls: 'usage-col-num' },
        { text: formatCompact(m.cache), title: formatExact(m.cache), cls: 'usage-col-num' },
        { text: formatCompact(m.total), title: formatExact(m.total), cls: 'usage-col-num usage-total-text' },
        { text: formatUsd(m.estimatedCostUsd), title: costTip, cls: 'usage-col-num' },
      ];
      for (const c of cells) {
        const td = document.createElement('td');
        td.className = c.cls;
        td.textContent = c.text;
        if (c.title) td.title = c.title;
        tr.append(td);
      }
      return tr;
    }));
  }

  function renderWorkspaces() {
    const card = el('usageWorkspacesCard');
    const tbody = el('usageWorkspacesBody');
    if (!card || !tbody) return;
    const rows = data?.workspaces || [];
    card.classList.toggle('hidden', !rows.length);
    if (!rows.length) {
      tbody.replaceChildren();
      return;
    }
    const maxTotal = Math.max(1, rows[0]?.total || 1);
    const costTip = label('按主流公开 API 牌价折算的参考等效费用', 'Approximate equivalent public API cost for reference');
    tbody.replaceChildren(...rows.slice(0, 12).map(w => {
      const tr = document.createElement('tr');
      const nameTd = document.createElement('td');
      nameTd.className = 'usage-col-name';
      nameTd.textContent = w.workspace ? maskedWorkspace(w.workspace) : label('未归类', 'Unassigned');
      const bar = document.createElement('div');
      bar.className = 'usage-share-bar';
      const fill = document.createElement('div');
      fill.className = 'usage-share-fill';
      fill.style.width = Math.max(2, Math.round(((w.total || 0) / maxTotal) * 100)) + '%';
      bar.append(fill);
      nameTd.append(bar);
      tr.append(nameTd);

      const cells = [
        { text: formatExact(w.conversations), cls: 'usage-col-num' },
        { text: formatExact(w.turns), cls: 'usage-col-num' },
        { text: formatCompact(w.total), title: formatExact(w.total), cls: 'usage-col-num usage-total-text' },
        { text: formatUsd(w.estimatedCostUsd), title: costTip, cls: 'usage-col-num' },
      ];
      for (const c of cells) {
        const td = document.createElement('td');
        td.className = c.cls;
        td.textContent = c.text;
        if (c.title) td.title = c.title;
        tr.append(td);
      }
      return tr;
    }));
  }

  function renderConversations() {
    const list = el('usageConversations');
    const summaryEl = el('usageConvSummary');
    if (!list) return;
    renderConversationFilters();

    const rawItems = data?.conversations || [];
    const masked = !!privacy?.checked;
    el('usageShowSubagents').closest('label').classList.toggle('hidden', !convShowSubagents && !rawItems.some(c => c.isSubagent));
    const baseItems = convShowSubagents ? rawItems : rawItems.filter(c => !c.isSubagent);
    const needle = convQuery.trim().toLowerCase();
    const isFiltered = Boolean(needle || convWorkspace || convModel);

    let items = baseItems;
    if (convWorkspace) items = items.filter(c => c.workspace === convWorkspace);
    if (convModel) items = items.filter(c => Boolean(convModelEntry(c, convModel)));
    if (needle) {
      items = items.filter(c =>
        String(c.title || '').toLowerCase().includes(needle) ||
        String(c.workspace || '').toLowerCase().includes(needle)
      );
    }

    items = [...items].sort((a, b) => {
      if (convSort === 'tokens') {
        return (convMetricTotal(b) - convMetricTotal(a)) || ((b.lastActiveMs || 0) - (a.lastActiveMs || 0));
      }
      if (convSort === 'turns') {
        return (convMetricTurns(b) - convMetricTurns(a)) || (convMetricTotal(b) - convMetricTotal(a));
      }
      return ((b.lastActiveMs || 0) - (a.lastActiveMs || 0)) || (convMetricTotal(b) - convMetricTotal(a));
    });

    const hasAnyFilter = Boolean(isFiltered || convShowSubagents || convSort !== 'recent');
    el('usageResetFilters')?.classList.toggle('hidden', !hasAnyFilter);

    if (summaryEl) {
      if (isFiltered) {
        const filteredTotal = items.reduce((acc, c) => acc + convMetricTotal(c), 0);
        summaryEl.textContent = label('$1 / $2 条 · 合计 $3', '$1 / $2 shown · $3 total')
          .replace('$1', String(items.length))
          .replace('$2', String(baseItems.length))
          .replace('$3', formatCompact(filteredTotal));
      } else {
        summaryEl.textContent = '';
      }
    }

    if (!rawItems.length) {
      list.replaceChildren(makeEmpty(label('当前时间范围内暂无会话记录。', 'No conversations in the selected range.')));
      return;
    }
    if (!items.length) {
      list.replaceChildren(makeEmpty(label('没有匹配的会话记录。', 'No matching conversations.')));
      return;
    }

    list.replaceChildren(...items.map(conv => {
      const li = document.createElement('li');
      li.className = 'usage-conv-item';
      li.dataset.convId = conv.id;
      const isExpanded = expandedConvs.has(conv.id);
      const displayTotal = convMetricTotal(conv);
      const displayTurns = convMetricTurns(conv);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'usage-conv-row';
      btn.setAttribute('aria-expanded', String(isExpanded));

      const left = document.createElement('div');
      left.className = 'usage-conv-main';
      const title = document.createElement('span');
      title.className = 'usage-conv-title';
      title.textContent = maskedConvTitle(conv.id, conv.title);
      const meta = document.createElement('span');
      meta.className = 'usage-conv-meta';
      if (conv.isSubagent) {
        const sub = document.createElement('span');
        sub.className = 'session-subagent-pill';
        const subBase = label('子代理', 'Subagent');
        sub.textContent = !masked && conv.agentName ? `${subBase} · ${conv.agentName}` : subBase;
        meta.append(sub);
      }
      const parts = [];
      if (conv.workspace) parts.push(masked ? maskedWorkspace(conv.workspace) : conv.workspace);
      parts.push(formatTimestamp(conv.lastActiveMs));
      parts.push(formatExact(displayTurns) + ' ' + label('轮', 'turns'));
      meta.append(document.createTextNode(parts.join(' · ')));
      left.append(title, meta);

      const right = document.createElement('div');
      right.className = 'usage-conv-right';
      const total = document.createElement('span');
      total.className = 'usage-conv-total';
      total.textContent = formatCompact(displayTotal);
      total.title = formatExact(displayTotal);
      const chev = document.createElement('span');
      chev.className = 'usage-conv-chevron' + (isExpanded ? ' expanded' : '');
      chev.setAttribute('aria-hidden', 'true');
      right.append(total, chev);

      btn.append(left, right);
      btn.onclick = () => {
        if (expandedConvs.has(conv.id)) expandedConvs.delete(conv.id);
        else {
          expandedConvs.add(conv.id);
          loadConversationTurns(conv.id);
        }
        renderConversations();
      };
      li.append(btn);

      if (isExpanded && (conv.models?.length || (onOpenSession && conv.id))) {
        const detail = document.createElement('div');
        detail.className = 'usage-conv-detail';
        for (const m of (conv.models || [])) {
          const row = document.createElement('div');
          row.className = 'usage-conv-model-row' + (convModel && m.model === convModel ? ' is-matched' : '');
          const name = document.createElement('span');
          name.className = 'usage-conv-model-name';
          name.textContent = m.model + ' · ' + formatExact(m.turns) + ' ' + label('轮', 'turns');
          if (Array.isArray(m.responseModels) && m.responseModels.length) {
            for (const rm of m.responseModels.slice(0, 4)) {
              if (!rm?.id || rm.id === m.model) continue;
              const chip = document.createElement('span');
              chip.className = 'usage-fp-chip' + (isVariantFp(rm.id) ? ' is-variant' : '');
              chip.textContent = m.responseModels.length > 1 ? (rm.id + ' ×' + formatExact(rm.turns || 0)) : rm.id;
              name.append(' ', chip);
            }
          }
          const stats = document.createElement('span');
          stats.className = 'usage-conv-model-stats';
          stats.textContent =
            label('输入', 'In') + ' ' + formatCompact(m.input) + ' · ' +
            label('思考', 'Think') + ' ' + formatCompact(m.thinking) + ' · ' +
            label('输出', 'Out') + ' ' + formatCompact(m.output) + ' · ' +
            label('缓存', 'Cache') + ' ' + formatCompact(m.cache);
          row.append(name, stats);
          detail.append(row);
        }
        const turnState = conv.id ? turnCache.get(conv.id) : null;
        if (turnState?.items?.length) {
          const turnsBox = document.createElement('div');
          turnsBox.className = 'usage-turns-box';
          const turnsHead = document.createElement('div');
          turnsHead.className = 'usage-turns-head';
          turnsHead.textContent = label('近期轮次（缓存与模型变化）', 'Recent turns (cache & model)');
          turnsBox.append(turnsHead);
          const turnsList = document.createElement('div');
          turnsList.className = 'usage-turns-list';
          let prevModel = '';
          let prevRespModel = '';
          let prevCacheRate = -1;
          let prevTotalIn = 0;
          let prevTsMs = 0;
          const formatIdleGap = ms => {
            const mins = Math.floor(ms / 60000);
            if (mins < 60) return mins + 'm';
            const hrs = Math.floor(mins / 60);
            const rem = mins % 60;
            return rem ? (hrs + 'h ' + rem + 'm') : (hrs + 'h');
          };
          const appendTag = (parent, cls, text) => {
            const badge = document.createElement('span');
            badge.className = cls;
            badge.textContent = text;
            parent.append(' ', badge);
          };
          for (const turn of turnState.items) {
            const tr = document.createElement('div');
            tr.className = 'usage-turn-row';
            const totalIn = (turn.input || 0) + (turn.cacheRead || 0) + (turn.cacheWrite || 0);
            const totalOut = (turn.output || 0) + (turn.thinking || 0);
            const switched = Boolean(
              (prevModel && turn.model !== prevModel) ||
              (prevRespModel && turn.responseModel && turn.responseModel !== prevRespModel)
            );
            const compacted = prevTotalIn >= 30000 && totalIn > 0 && totalIn <= prevTotalIn * 0.65;
            const isDrop = prevCacheRate >= 0.6 && turn.cacheRate >= 0 && turn.cacheRate < 0.3;
            const idleGapMs = (prevTsMs > 0 && turn.timestampMs > prevTsMs) ? (turn.timestampMs - prevTsMs) : 0;
            const isIdleDrop = isDrop && !switched && !compacted && idleGapMs >= 5 * 60 * 1000;

            const idxEl = document.createElement('span');
            idxEl.className = 'usage-turn-idx';
            idxEl.textContent = '#' + turn.index;
            const modelEl = document.createElement('span');
            modelEl.className = 'usage-turn-model';
            modelEl.textContent = turn.model;
            if (turn.responseModel && turn.responseModel !== turn.model) {
              appendTag(modelEl, 'usage-turn-fp' + (isVariantFp(turn.responseModel) ? ' is-variant' : ''), turn.responseModel);
            }
            if (switched) appendTag(modelEl, 'usage-turn-switch', label('切换', 'Switched'));
            if (compacted) appendTag(modelEl, 'usage-turn-tag is-compact', label('压缩', 'Compacted'));
            else if (isIdleDrop) appendTag(modelEl, 'usage-turn-tag is-idle', label('间隔 $1', 'Idle $1').replace('$1', formatIdleGap(idleGapMs)));

            const inEl = document.createElement('span');
            inEl.className = 'usage-turn-metric';
            inEl.textContent = label('输入', 'In') + ' ' + formatCompact(totalIn);
            if (prevTotalIn > 0 && totalIn - prevTotalIn >= 25000) {
              const deltaEl = document.createElement('span');
              deltaEl.className = 'usage-turn-delta';
              deltaEl.textContent = '+' + formatCompact(totalIn - prevTotalIn);
              inEl.append(' ', deltaEl);
            }
            const cacheEl = document.createElement('span');
            cacheEl.className = 'usage-turn-metric' + (isDrop ? ' is-cache-drop' : '');
            cacheEl.textContent = label('缓存', 'Cache') + ' ' + (turn.cacheRate >= 0 ? Math.round(turn.cacheRate * 100) + '%' : '—');
            const outEl = document.createElement('span');
            outEl.className = 'usage-turn-metric';
            outEl.textContent = label('输出', 'Out') + ' ' + formatCompact(totalOut);
            const tipParts = [];
            if (turn.timestampMs) tipParts.push(formatTimestamp(turn.timestampMs));
            if (turn.responseModel) tipParts.push(turn.responseModel);
            tipParts.push(
              label('输入', 'In') + ' ' + formatExact(totalIn) + ' · ' +
              label('缓存', 'Cache') + ' ' + formatExact(turn.cacheRead || 0) + ' · ' +
              label('输出', 'Out') + ' ' + formatExact(totalOut)
            );
            tr.title = tipParts.join(' — ');
            tr.append(idxEl, modelEl, inEl, cacheEl, outEl);
            turnsList.append(tr);
            prevModel = turn.model;
            if (turn.responseModel) prevRespModel = turn.responseModel;
            if (turn.cacheRate >= 0) prevCacheRate = turn.cacheRate;
            if (totalIn > 0) prevTotalIn = totalIn;
            if (turn.timestampMs > 0) prevTsMs = turn.timestampMs;
          }
          turnsBox.append(turnsList);
          detail.append(turnsBox);
        }
        if (onOpenSession && conv.id) {
          const actions = document.createElement('div');
          actions.className = 'usage-conv-actions';
          const openBtn = document.createElement('button');
          openBtn.type = 'button';
          openBtn.className = 'btn-xs btn-outline usage-open-session-btn';
          openBtn.textContent = label('查看原会话', 'Open session');
          openBtn.addEventListener('click', () => onOpenSession(conv.id));
          actions.append(openBtn);
          detail.append(actions);
        }
        li.append(detail);
      }

      return li;
    }));
  }

  function createSvg(w, h, cls) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('class', cls);
    return svg;
  }

  function svgEl(tag, attrs) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    return node;
  }

  function drawYAxis(svg, maxVal, padL, padT, plotW, plotH) {
    const ticks = [0, 0.5, 1];
    for (const ratio of ticks) {
      const y = padT + plotH - ratio * plotH;
      svg.append(svgEl('line', { x1: padL, y1: y, x2: padL + plotW, y2: y, class: 'chart-grid-line' }));
      const txt = svgEl('text', { x: padL - 6, y: y + 3, 'text-anchor': 'end', class: 'chart-axis-text' });
      txt.textContent = formatAxisTick(maxVal * ratio);
      svg.append(txt);
    }
  }

  function makeEmpty(text) {
    const p = document.createElement('p');
    p.className = 'empty-row';
    p.textContent = text;
    return p;
  }

  function renderAll() {
    renderSummary();
    renderDailyTrend();
    renderModels();
    renderCacheAlerts();
    renderConversations();
    renderWorkspaces();
    renderActivity();
  }

  function selectRange(range) {
    rangeKey = range;
    document.querySelectorAll('#usageRangeGroup button[data-range]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.range === range));
    });
  }

  async function load(forceRefresh = false, nextRange = rangeKey) {
    const prevRange = rangeKey;
    const app = backend();
    const statusEl = el('usageStatus');
    const refreshBtn = el('usageRefresh');
    if (!app?.GetUsageDashboard) {
      if (statusEl) {
        statusEl.textContent = label('会话用量后端暂不可用。', 'Usage backend unavailable.');
        statusEl.dataset.state = 'error';
      }
      return;
    }
    if (forceRefresh) turnCache.clear();
    const seq = ++reqSeq;
    loading = true;
    if (refreshBtn) refreshBtn.disabled = true;
    if (statusEl) {
      statusEl.textContent = label('正在扫描本地会话数据…', 'Scanning local conversation databases…');
      statusEl.dataset.state = '';
    }
    try {
      const result = await app.GetUsageDashboard(nextRange, forceRefresh);
      if (seq !== reqSeq) return;
      selectRange(nextRange);
      data = result;
      renderAll();
      if (statusEl) {
        const meta = result?.meta;
        if (meta && (meta.scannedCount > 0 || meta.cachedCount > 0)) {
          statusEl.textContent = label('已读取', 'Loaded') + ' ' + formatExact(result.summary?.conversations || 0) + ' ' +
            label('个会话', 'conversations') + ' · ' + meta.durationMs + 'ms';
        } else {
          statusEl.textContent = '';
        }
        statusEl.dataset.state = '';
      }
    } catch (err) {
      if (seq !== reqSeq) return;
      selectRange(prevRange);
      if (statusEl) {
        statusEl.textContent = errorText(err);
        statusEl.dataset.state = 'error';
      }
    } finally {
      if (seq === reqSeq) {
        loading = false;
        if (refreshBtn) refreshBtn.disabled = false;
      }
    }
  }

  // Range segmented buttons
  document.querySelectorAll('#usageRangeGroup button[data-range]').forEach(btn => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.range;
      if (next === rangeKey && data && !loading) return;
      if (active) load(false, next);
    });
  });

  // Activity mode buttons (daily / weekly / cumulative)
  document.querySelectorAll('#usageActivityModes button[data-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      activityMode = btn.dataset.mode;
      document.querySelectorAll('#usageActivityModes button[data-mode]').forEach(b => {
        b.setAttribute('aria-pressed', String(b.dataset.mode === activityMode));
      });
      hideTooltip();
      if (data) renderActivity();
    });
  });

  el('usageConvSearch')?.addEventListener('input', e => {
    convQuery = e.target.value || '';
    if (data) renderConversations();
  });
  el('usageConvWorkspace')?.addEventListener('change', e => {
    convWorkspace = e.target.value || '';
    if (data) renderConversations();
  });
  el('usageConvModel')?.addEventListener('change', e => {
    convModel = e.target.value || '';
    if (data) renderConversations();
  });
  el('usageConvSort')?.addEventListener('change', e => {
    convSort = e.target.value || 'recent';
    if (data) renderConversations();
  });
  el('usageShowSubagents')?.addEventListener('change', e => {
    convShowSubagents = Boolean(e.target.checked);
    if (data) renderConversations();
  });
  el('usageResetFilters')?.addEventListener('click', () => {
    convQuery = '';
    convWorkspace = '';
    convModel = '';
    convSort = 'recent';
    convShowSubagents = false;
    if (el('usageConvSearch')) el('usageConvSearch').value = '';
    if (el('usageConvWorkspace')) el('usageConvWorkspace').value = '';
    if (el('usageConvModel')) el('usageConvModel').value = '';
    if (el('usageConvSort')) el('usageConvSort').value = 'recent';
    if (el('usageShowSubagents')) el('usageShowSubagents').checked = false;
    if (data) renderConversations();
  });

  el('usageRefresh')?.addEventListener('click', () => {
    if (!loading) load(true);
  });

  function syncPrivacy() {
    const search = el('usageConvSearch');
    search.readOnly = !!privacy?.checked;
    search.value = search.readOnly ? '' : convQuery;
    hideTooltip();
    if (data) {
      renderCacheAlerts();
      renderWorkspaces();
      renderConversations();
    }
  }
  privacy?.addEventListener('change', syncPrivacy);
  syncPrivacy();

  syncConvPlaceholders();

  panel?.addEventListener('scroll', hideTooltip, { passive: true });
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    if (!active || !data) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (active && data) {
        renderActivity();
        renderDailyTrend();
      }
    }, 120);
  });

  return {
    toggle(open) {
      active = Boolean(open);
      hideTooltip();
      if (active) {
        syncConvPlaceholders();
        load(false);
      }
    },
    languageChanged() {
      syncConvPlaceholders();
      if (data) renderAll();
    }
  };
}
