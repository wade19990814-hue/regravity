// Home / Overview dashboard (purely local data, zero automatic network requests).
'use strict';
function createHomePanel({
  backend,
  label,
  isPrivacyOn,
  getStatus,
  getExtras,
  cursorName,
  localeLabel,
  onNavigate,
  onOpenSession,
  onOpenSessionsSubView,
}) {
  const el = id => document.getElementById(id);

  let active = true;
  let loadedOnce = false;
  let loadingLocal = false;
  let loadSeq = 0;

  let usageData = null;
  let accountState = null;
  let sessionsList = null;
  let bookmarkCount = null;
  let noteCount = null;
  let netEnv = null;

  function masked() {
    return typeof isPrivacyOn === 'function' && Boolean(isPrivacyOn());
  }

  function formatCompact(n) {
    return window.RegravitySharedUI.formatTokensCompact(n);
  }

  function formatUsd(val) {
    const n = Number(val || 0);
    if (!Number.isFinite(n) || n <= 0) return '';
    return n >= 100 ? '$' + n.toFixed(0) : '$' + n.toFixed(2);
  }

  function maskEmail(email) {
    const s = String(email || '').trim();
    if (!s || !masked()) return s;
    const at = s.indexOf('@');
    if (at <= 1) return '***';
    return s[0] + '***' + s.slice(at);
  }

  function formatRelative(ms) {
    if (!ms) return '';
    const now = Date.now();
    const diff = Math.max(0, now - ms);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return label('刚刚', 'Just now');
    if (mins < 60) return label('$1 分钟前', '$1m ago').replace('$1', String(mins));
    const hrs = Math.floor(mins / 60);
    if (hrs >= 24 && hrs < 48) {
      const yesterday = new Date(now);
      yesterday.setHours(0, 0, 0, 0);
      yesterday.setDate(yesterday.getDate() - 1);
      if (new Date(Number(ms)).toDateString() === yesterday.toDateString()) return label('昨天', 'Yesterday');
    }
    if (hrs < 48) return label('$1 小时前', '$1h ago').replace('$1', String(hrs));
    const days = Math.floor(hrs / 24);
    if (days < 30) return label('$1 天前', '$1d ago').replace('$1', String(days));
    const d = new Date(ms);
    return (d.getMonth() + 1) + '/' + d.getDate();
  }

  function renderHeroAndEnhancements() {
    const st = getStatus ? getStatus() : null;
    const ex = getExtras ? getExtras() : {};
    const dot = el('homeLiveDot');
    const pill = el('homeStatePill');
    const pillText = el('homeStateText');
    const sub = el('homeHeroSubText');
    const netText = el('homeNetInlineText');
    const netDot = el('homeNetInlineDot');
    const ringArc = el('homeRingArc');
    const featCount = el('homeFeatCount');
    const clientTags = el('homeClientTags');
    const instantGrid = el('homeInstantGrid');
    const prefVal = el('homePrefSummary');

    const clientItems = [
      { key: 'accountModels', name: label('账号与模型', 'Accounts & models'), on: Boolean(st?.AccountModels) },
      { key: 'effortSlider', name: label('思考滑块', 'Effort slider'), on: Boolean(st?.EffortSlider) },
      { key: 'sessionMetrics', name: label('会话指标', 'Session metrics'), on: Boolean(st?.SessionMetrics) },
      { key: 'messagePins', name: label('消息图钉', 'Message pins'), on: Boolean(st?.MessagePins) },
      { key: 'floatingHud', name: label('悬浮状态条', 'Floating bar'), on: Boolean(st?.FloatingHud) },
    ];
    const pluginAlert = Boolean(ex.companionPlugin?.installed && (ex.companionPlugin.hasLocalEdits || ex.companionPlugin.updateAvailable));
    const instantItems = [
      { name: label('压缩防遗忘', 'Memory aid'), on: Boolean(ex.compactRehydrate) },
      { name: label('配套插件', 'Companion plugin'), on: Boolean(ex.companionPlugin?.installed), warn: pluginAlert },
      { name: label('高危命令确认', 'Confirm commands'), on: Boolean(ex.guardDangerous) },
      { name: label('敏感文件保护', 'Protect files'), on: Boolean(ex.guardSensitive) },
    ];

    const total = clientItems.length + instantItems.length;
    const enabledCount = clientItems.filter(i => i.on).length + instantItems.filter(i => i.on).length;
    const pct = total ? Math.round((enabledCount / total) * 100) : 0;

    if (ringArc) ringArc.setAttribute('stroke-dasharray', pct + ' 100');
    if (featCount) featCount.textContent = label('已启用 $1 / $2', '$1 / $2 enabled').replace('$1', String(enabledCount)).replace('$2', String(total));

    if (dot && pill && pillText && sub) {
      if (!st) {
        dot.className = 'home-live-dot is-muted';
        pill.className = 'home-state-pill is-muted';
        pillText.textContent = ex.statusFailure?.kind === 'not-found'
          ? label('未检测到安装', 'Not found')
          : ex.statusFailure
            ? label('读取失败', 'Read failed')
            : label('检测中…', 'Detecting…');
        sub.textContent = label('点击版本号可手动选择 Antigravity 目录', 'Click the version to pick an Antigravity folder');
      } else if (st.StateIsStale) {
        dot.className = 'home-live-dot is-warn';
        pill.className = 'home-state-pill is-warn';
        pillText.textContent = label('检测到更新 · 待恢复', 'Update detected');
        sub.textContent = label('客户端已更新，可一键恢复上次配置', 'Client updated. Restore your previous setup in one click');
      } else {
        dot.className = 'home-live-dot' + (enabledCount ? '' : ' is-muted');
        pill.className = 'home-state-pill' + (enabledCount ? '' : ' is-muted');
        pillText.textContent = enabledCount ? label('增强运行中', 'Active') : label('官方原版', 'Stock');
        const backupOk = st.CleanBackupStatus === 'valid';
        const parts = [label('已启用 $1/$2 项增强', '$1/$2 enhancements enabled').replace('$1', String(enabledCount)).replace('$2', String(total))];
        if (backupOk) parts.push(label('原始备份完好', 'Clean backup ready'));
        sub.textContent = parts.join(' · ');
      }
    }

    if (netText && netDot) {
      if (!netEnv) {
        netText.textContent = label('网络环境', 'Network');
        netDot.className = 'home-net-dot is-muted';
      } else if (netEnv.tunActive) {
        const names = !masked() && netEnv.tunAdapters?.length ? ' (' + netEnv.tunAdapters.join(', ') + ')' : '';
        netText.textContent = 'TUN' + names;
        netDot.className = 'home-net-dot';
      } else if (netEnv.systemProxyEnabled && netEnv.systemProxyServer) {
        netText.textContent = label('系统代理', 'System proxy') + (masked() ? '' : ' · ' + netEnv.systemProxyServer);
        netDot.className = 'home-net-dot';
      } else if (netEnv.envHttpsProxy || netEnv.envHttpProxy || netEnv.envAllProxy) {
        netText.textContent = label('环境变量代理', 'Env proxy');
        netDot.className = 'home-net-dot';
      } else {
        netText.textContent = label('直连', 'Direct');
        netDot.className = 'home-net-dot is-muted';
      }
    }

    if (clientTags) {
      clientTags.replaceChildren();
      for (const item of clientItems) {
        const span = document.createElement('span');
        span.className = 'home-client-tag' + (item.on ? ' is-on' : '');
        span.textContent = item.name;
        clientTags.appendChild(span);
      }
    }

    if (instantGrid) {
      instantGrid.replaceChildren();
      for (const item of instantItems) {
        const row = document.createElement('div');
        row.className = 'home-instant-item' + (item.warn ? ' is-warn' : item.on ? ' is-on' : '');
        const d = document.createElement('span');
        d.className = 'home-instant-dot';
        const txt = document.createElement('span');
        txt.textContent = item.name;
        row.append(d, txt);
        instantGrid.appendChild(row);
      }
    }

    if (prefVal) {
      const langText = st?.CurrentLanguage && st.CurrentLanguage !== 'en' && localeLabel
        ? localeLabel(st.CurrentLanguage)
        : label('跟随 Antigravity', 'Follow Antigravity');
      const curText = st?.CursorStyle && cursorName ? cursorName(st.CursorStyle) : label('系统默认', 'System default');
      prefVal.textContent = langText + ' · ' + curText;
    }
  }

  function renderUsageCard() {
    const numEl = el('homeUsageNum');
    const unitEl = el('homeUsageUnit');
    const subEl = el('homeUsageSub');
    const metaEl = el('homeUsageMeta');
    const spark = el('homeSpark');
    if (!numEl || !spark) return;

    const s = usageData?.summary;
    const trend = Array.isArray(usageData?.trend) ? usageData.trend.slice(-7) : [];

    if (!s || !s.total) {
      numEl.textContent = '0';
      if (unitEl) unitEl.textContent = 'tokens';
      if (metaEl) metaEl.textContent = label('近 7 天', 'Last 7 days');
      if (subEl) subEl.textContent = label('暂无近期用量记录', 'No recent usage data');
      spark.replaceChildren();
      return;
    }

    const compact = formatCompact(s.total);
    const match = /^([0-9.]+)([KMB]?)$/.exec(compact);
    numEl.textContent = match ? match[1] : compact;
    if (unitEl) unitEl.textContent = (match && match[2] ? match[2] + ' ' : '') + 'tokens';

    const totalIn = (s.input || 0) + (s.cacheRead || 0) + (s.cacheWrite || 0);
    const hitPct = totalIn > 0 ? Math.round(((s.cacheRead || 0) / totalIn) * 100) : null;
    const defaultMeta = hitPct !== null
      ? label('缓存命中 $1%', '$1% cache hit').replace('$1', String(hitPct))
      : label('$1 次对话', '$1 sessions').replace('$1', String(s.conversations || 0));
    if (metaEl) metaEl.textContent = defaultMeta;

    if (subEl) {
      subEl.replaceChildren();
      const costStr = formatUsd(s.estimatedCostUsd);
      if (costStr) {
        subEl.append(document.createTextNode(label('参考费用 ', 'Est. cost ')));
        const strong = document.createElement('strong');
        strong.textContent = costStr;
        subEl.appendChild(strong);
      } else {
        subEl.textContent = label('$1 轮对话', '$1 turns').replace('$1', String(s.turns || 0));
      }
    }

    spark.replaceChildren();
    if (trend.length) {
      const maxVal = Math.max(1, ...trend.map(d => d.total || 0));
      for (const day of trend) {
        const col = document.createElement('div');
        col.className = 'home-spark-col';
        const bar = document.createElement('div');
        const val = day.total || 0;
        bar.className = 'home-spark-bar' + (val > 0 && val === maxVal ? ' is-peak' : '');
        bar.style.height = (val > 0 ? Math.max(16, Math.round((val / maxVal) * 100)) : 8) + '%';
        col.appendChild(bar);
        col.addEventListener('pointerenter', () => {
          if (!metaEl) return;
          const shortDate = String(day.date || '').slice(5).replace('-', '/');
          metaEl.textContent = [shortDate, formatCompact(val)].filter(Boolean).join(' · ');
        });
        col.addEventListener('pointerleave', () => {
          if (metaEl) metaEl.textContent = defaultMeta;
        });
        spark.appendChild(col);
      }
    }
  }

  function renderAccountAndModelsCards() {
    const st = getStatus ? getStatus() : null;
    const enabled = Boolean(st?.AccountModels);

    // Google Account Card
    const avatarEl = el('homeAccountAvatar');
    const nameEl = el('homeAccountName');
    const subEl = el('homeAccountSub');
    const countEl = el('homeAccountFoot');
    if (nameEl && subEl && avatarEl) {
      const googles = Array.isArray(accountState?.google) ? accountState.google : [];
      const activeAcc = googles.find(a => a.active) || googles[0] || null;
      const savedCount = googles.filter(a => a.saved).length;

      if (!enabled) {
        avatarEl.textContent = 'G';
        nameEl.textContent = label('账号切换未开启', 'Account switching off');
        subEl.textContent = label('前往 Google 账号页一键启用', 'Enable in Google accounts');
        if (countEl) countEl.textContent = label('支持多账号快速切换', 'Multi-account switching');
      } else if (activeAcc) {
        const identity = activeAcc.identity;
        const profile = activeAcc.id === 'desktop'
          ? label('默认 Google 账号', 'Default Google account')
          : (activeAcc.label || 'Google');
        const rawEmail = identity?.email || activeAcc.email || '';
        const rawName = identity?.name || activeAcc.name || '';
        const activeIdx = Math.max(0, googles.indexOf(activeAcc));
        const display = masked()
          ? (rawEmail ? maskEmail(rawEmail) : ('Google · ' + (activeIdx + 1)))
          : (rawEmail || rawName || profile);
        avatarEl.textContent = masked()
          ? '•'
          : (String(rawName || rawEmail || profile || 'G').trim()[0] || 'G').toUpperCase();
        nameEl.textContent = display;
        nameEl.title = display;
        subEl.textContent = activeAcc.active
          ? label('当前正在使用', 'Currently signed in')
          : label('已保存的账号', 'Saved account');
        if (countEl) {
          countEl.textContent = savedCount > 0
            ? label('已保存 $1 个账号', '$1 saved accounts').replace('$1', String(savedCount))
            : label('点此保存当前账号', 'Click to save account');
        }
      } else {
        avatarEl.textContent = 'G';
        nameEl.textContent = accountState?.googleIdentityState === 'signed-out'
          ? label('Antigravity 未登录', 'Signed out')
          : label('管理 Google 账号', 'Manage Google accounts');
        subEl.textContent = label('点击查看账号与额度', 'View accounts and quota');
        if (countEl) countEl.textContent = label('共用的本地项目与历史', 'Shared local projects');
      }
    }

    // Models & Routing Card (clean text provider list, no dark boxes)
    const stateEl = el('homeModelsState');
    const mainEl = el('homeModelsMain');
    const listEl = el('homeProviderList');
    const footEl = el('homeModelsFoot');
    if (mainEl && listEl) {
      listEl.replaceChildren();
      if (!enabled) {
        if (stateEl) {
          stateEl.textContent = label('未启用', 'Off');
          stateEl.className = 'home-bento-meta';
        }
        mainEl.textContent = label('外部模型未开启', 'External models off');
        listEl.className = 'home-provider-list is-muted';
        const span = document.createElement('span');
        span.className = 'home-provider-item';
        span.textContent = label('支持 ChatGPT 订阅与自定义 API', 'Supports ChatGPT & custom APIs');
        listEl.appendChild(span);
        if (footEl) footEl.textContent = label('点击前往配置', 'Click to configure');
        return;
      }

      const disabledSet = new Set(Array.isArray(accountState?.disabledProviders) ? accountState.disabledProviders : []);
      const activeNames = [];
      const hasChatGPT = Array.isArray(accountState?.accounts) && accountState.accounts.some(a => a.sharing || a.status === 'connected');
      if (hasChatGPT && !disabledSet.has('chatgpt')) {
        activeNames.push('ChatGPT');
      }
      const customServices = Array.isArray(accountState?.customServices) ? accountState.customServices : [];
      customServices.forEach((svc, idx) => {
        if (!disabledSet.has(svc.id)) {
          activeNames.push(masked() ? label('自定义 $1', 'Custom $1').replace('$1', String(idx + 1)) : (svc.name || 'Custom'));
        }
      });

      if (stateEl) {
        stateEl.textContent = label('运行中', 'Running');
        stateEl.className = 'home-bento-meta is-ok';
      }
      mainEl.textContent = activeNames.length
        ? label('$1 个供应商已接入', '$1 active providers').replace('$1', String(activeNames.length))
        : label('已开启 · 待接入供应商', 'Enabled · add providers');

      listEl.className = 'home-provider-list' + (activeNames.length ? '' : ' is-muted');
      if (activeNames.length) {
        activeNames.slice(0, 4).forEach(name => {
          const item = document.createElement('span');
          item.className = 'home-provider-item';
          item.textContent = name;
          listEl.appendChild(item);
        });
        if (activeNames.length > 4) {
          const more = document.createElement('span');
          more.className = 'home-provider-item';
          more.textContent = '+' + (activeNames.length - 4);
          listEl.appendChild(more);
        }
      } else {
        const empty = document.createElement('span');
        empty.className = 'home-provider-item';
        empty.textContent = label('可添加 ChatGPT 或第三方接口', 'Add ChatGPT or custom endpoints');
        listEl.appendChild(empty);
      }

      if (footEl) {
        const r = accountState?.routing || {};
        const tags = [];
        if (r.fallbackEnabled && ((Array.isArray(r.fallbackChain) && r.fallbackChain.length) || r.rotateChatGPTAccounts)) {
          tags.push(label('主对话兜底', 'Failover'));
        }
        if (r.smartRoutingEnabled && (r.researchRoute || r.auxiliaryRoute)) {
          tags.push(label('子任务分流', 'Subtask routing'));
        }
        footEl.textContent = tags.length ? tags.join(' · ') : label('模型调度未开启', 'Model routing off');
      }
    }
  }

  function renderSessionsCard() {
    const listEl = el('homeSessionList');
    const bmCountEl = el('homeBookmarkCount');
    const noteCountEl = el('homeNoteCount');
    if (bmCountEl) bmCountEl.textContent = bookmarkCount != null ? String(bookmarkCount) : '0';
    if (noteCountEl) noteCountEl.textContent = noteCount != null ? String(noteCount) : '0';
    if (!listEl) return;

    listEl.replaceChildren();
    const rows = Array.isArray(sessionsList?.sessions)
      ? sessionsList.sessions.filter(s => !s.archived && !s.isSubagent).slice(0, 4)
      : [];

    if (!rows.length) {
      const empty = document.createElement('div');
      empty.className = 'home-empty-note';
      empty.textContent = loadingLocal
        ? label('正在读取本地会话…', 'Loading local sessions…')
        : label('暂无本地会话记录', 'No local sessions found');
      listEl.appendChild(empty);
      return;
    }

    rows.forEach((s, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'home-session-row';

      const left = document.createElement('div');
      left.className = 'home-session-left';
      const dot = document.createElement('span');
      dot.className = 'home-session-dot';
      const copy = document.createElement('div');
      copy.className = 'home-session-copy';

      const title = document.createElement('div');
      title.className = 'home-session-title';
      title.textContent = masked()
        ? label('会话 #$1', 'Session #$1').replace('$1', String(idx + 1))
        : (s.title || s.id);

      const meta = document.createElement('div');
      meta.className = 'home-session-meta';
      if (s.workspace) {
        const ws = document.createElement('span');
        ws.className = 'home-ws-chip';
        ws.textContent = masked() ? label('已打码', 'Hidden') : s.workspace;
        meta.appendChild(ws);
      }
      const msgCount = Number(s.messageCount || 0);
      if (msgCount > 0) {
        const msgs = document.createElement('span');
        msgs.textContent = label('$1 条消息', '$1 messages').replace('$1', String(msgCount));
        meta.appendChild(msgs);
      }
      copy.append(title, meta);
      left.append(dot, copy);

      const time = document.createElement('span');
      time.className = 'home-session-time';
      time.textContent = formatRelative(s.lastActiveMs || s.updatedAt || s.modifiedAt || 0);

      btn.append(left, time);
      btn.addEventListener('click', () => {
        if (onOpenSession) onOpenSession(s.id);
      });
      listEl.appendChild(btn);
    });
  }

  function renderAll() {
    renderHeroAndEnhancements();
    renderUsageCard();
    renderAccountAndModelsCards();
    renderSessionsCard();
  }

  async function loadLocalData(force) {
    const app = backend();
    if (!app) return;
    if (loadedOnce && !force) return;
    loadedOnce = true;
    const seq = ++loadSeq;
    loadingLocal = true;

    const st = getStatus ? getStatus() : null;
    const tasks = [];

    if (typeof app.GetNetworkEnv === 'function') {
      tasks.push(app.GetNetworkEnv().then(res => {
        if (seq === loadSeq && res) { netEnv = res; renderHeroAndEnhancements(); }
      }).catch(() => {}));
    }
    if (typeof app.GetUsageDashboard === 'function') {
      tasks.push(app.GetUsageDashboard('7d', false).then(res => {
        if (seq === loadSeq && res) { usageData = res; renderUsageCard(); }
      }).catch(() => {}));
    }
    if (typeof app.ListSessions === 'function') {
      tasks.push(app.ListSessions('', '', 'recent', false).then(res => {
        if (seq === loadSeq && res) { sessionsList = res; renderSessionsCard(); }
      }).catch(() => {}));
    }
    if (typeof app.ListSessionBookmarks === 'function') {
      tasks.push(app.ListSessionBookmarks('').then(res => {
        if (seq === loadSeq && Array.isArray(res)) { bookmarkCount = res.length; renderSessionsCard(); }
      }).catch(() => {}));
    }
    if (typeof app.ListNotes === 'function') {
      tasks.push(app.ListNotes('').then(res => {
        if (seq === loadSeq && Array.isArray(res)) { noteCount = res.length; renderSessionsCard(); }
      }).catch(() => {}));
    }
    if (st?.AppDir && st?.AccountModels && typeof app.ModelAccountAction === 'function') {
      tasks.push(app.ModelAccountAction(st.AppDir, 'status', '').then(res => {
        if (seq === loadSeq && res && !res.offline) { accountState = res; renderAccountAndModelsCards(); }
      }).catch(() => {}));
    }

    await Promise.all(tasks);
    if (seq === loadSeq) {
      loadingLocal = false;
      renderAll();
    }
  }

  // Bind navigation triggers on Home cards & buttons
  document.querySelectorAll('#homePanel [data-home-nav]').forEach(node => {
    const go = () => {
      if (onNavigate) onNavigate(node.dataset.homeNav);
    };
    node.addEventListener('click', go);
    if (node.tagName !== 'BUTTON') {
      node.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
      });
    }
  });

  const btnBm = el('homeQuickBookmarks');
  if (btnBm) btnBm.addEventListener('click', () => { if (onOpenSessionsSubView) onOpenSessionsSubView('bookmarks'); });
  const btnNotes = el('homeQuickNotes');
  if (btnNotes) btnNotes.addEventListener('click', () => { if (onOpenSessionsSubView) onOpenSessionsSubView('notes'); });

  return {
    toggle(open) {
      active = Boolean(open);
      if (active) {
        renderAll();
        loadLocalData(false);
      }
    },
    statusChanged() {
      renderAll();
      if (active) loadLocalData(true);
    },
    extrasChanged() {
      renderHeroAndEnhancements();
    },
    privacyChanged() {
      renderAll();
    },
    languageChanged() {
      renderAll();
    },
  };
}
