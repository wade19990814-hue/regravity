'use strict';

function createAccountsPanel({backend, status, refresh, label, errorText, showOperationError, copyText, hasPendingSetup, applyWithModels, onToggle}) {
  const el = id => document.getElementById(id);
  const panel = el('modelsPanel');
  let installation, state, busy = false, epoch = 0;
  let mode = 'providers', draft = null, confirmAction, loginAction;
  let customDraft = null, executorDraft = null, customExecutorDraft = null, editingService;
  let routingDraft = null, routingSavedMode = '';
  let subscriptionDetailsTouched = false;
  let localScanSeq = 0, scanningLocal = false, localScanAttempted = false, localScanError = '', detectedLocalList = [], selectedLocalId = '';
  const providerChanges = new Map();
  const serviceTestRuns = new Map();
  const googleQuotas = new Map();
  const googleQuotaLoading = new Set();
  let googleQuotaSeq = 0;
  let googleQuotaInitializedFor = '';
  const visible = () => !panel.classList.contains('hidden');
  const hide = (node, hidden) => node.classList.toggle('hidden', hidden);
  const needsUpdate = () => state && !state.offline && (!state.instanceId || !state.canRemoveSelectedService || !Array.isArray(state.disabledProviders) || typeof state.catalogueError !== 'string');
  const online = () => status()?.AccountModels && state && !state.offline && !needsUpdate();
  const googleManaged = () => state?.googleAccountManagement === true;
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

  const privacy = el('accountPrivacy');
  try { privacy.checked = localStorage.getItem('hideAccountDetails') === 'on'; } catch { /* Session only. */ }
  const hiddenDetails = () => label('详情已打码','Details hidden');
  let lastNotice = '', maskedNotice = '';
  function notice(text = '', kind = '', safeText = text) {
    lastNotice = text;
    maskedNotice = safeText;
    el('modelStatus').textContent = privacy.checked ? safeText : text;
    el('modelStatus').dataset.state = kind;
  }
  privacy.onchange = () => {
    try { localStorage.setItem('hideAccountDetails', privacy.checked ? 'on' : 'off'); } catch { /* Session only. */ }
    if (online()) { drawAccounts(); drawModels(); }
    if (el('serviceDialog').open) renderLocalDetected();
    el('modelStatus').textContent = privacy.checked ? maskedNotice : lastNotice;
  };
  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function actionButton(text, action) {
    const node = element('button', 'row-action', text);
    node.type = 'button';
    node.onclick = action;
    return node;
  }
  function accountName(account) {
    return account.account?.email || account.account?.name || 'ChatGPT';
  }
  function chatName(account) {
    return privacy.checked || account.status === 'unreadable' ? 'ChatGPT · ' + (state.accounts.indexOf(account) + 1) : accountName(account);
  }
  function serviceName(service) {
    return privacy.checked ? label('服务','Service') + ' ' + (state.customServices.indexOf(service) + 1) : service.name;
  }
  function modelName(name, index) {
    return privacy.checked ? label('模型','Model') + ' ' + (index + 1) : name;
  }
  function confirmAccount(action, id, title, message, button) {
    confirmAction = () => run(action, id);
    el('removeTitle').textContent = title;
    el('removeMessage').textContent = message;
    const confirm = el('removeConfirm');
    const switching = action === 'switch' || action === 'google-switch' || action === 'google-add';
    confirm.textContent = button;
    confirm.classList.toggle('btn-primary', switching);
    confirm.classList.toggle('btn-danger', !switching);
    el('removeDialog').showModal();
  }
  function switchNotice(name) {
    return label('继续原对话时，历史消息、代码和工具结果将通过此账号发送至 OpenAI。',
      'Continuing a conversation sends its history, code and tool results to OpenAI using this account.') + ' ' + name;
  }
  function authText(account) {
    if (account.status === 'unreadable') return label('登录记录损坏，请移除后重新添加。','Login record unreadable. Remove and add the account again.');
    if (account.sharing) return label('已登录 ChatGPT · 订阅已授权','Signed in to ChatGPT · Subscription authorized');
    if (account.status === 'connected') return label('已登录 ChatGPT · 请重新授权以使用订阅模型。','Signed in to ChatGPT · Reauthorize to use subscription models.');
    return label('登录已失效，请重新授权。','Sign-in expired. Reauthorize this account.');
  }
  function accountRow(account, google) {
    const profile = account.id === 'desktop' ? label('默认 Google 账号','Default Google account') : account.label;
    const identity = google ? account.identity : null;
    const googleIndex = google ? Math.max(0, state.google.findIndex(row => row.id === account.id)) : 0;
    const name = google ? (privacy.checked ? 'Google · ' + (googleIndex + 1) : identity?.email || identity?.name || profile) : chatName(account);
    const row = element('li', 'account-row');
    const line = element('div', 'account-line');
    const avatar = element('span', 'account-avatar');
    avatar.setAttribute('aria-hidden', 'true');
    const who = element('div', 'account-identity');
    const title = element('bdi', 'account-name', name);
    who.append(title);
    if (google && !privacy.checked && (account.active || identity)) {
      const detail = identity ? [identity.name, profile].filter(part => part && part !== name).join(' · ')
        : label('暂无登录信息','Account information unavailable');
      if (detail) who.append(element('span', 'account-detail', detail));
    } else if (!google) {
      const auth = element('span', 'account-auth', authText(account));
      auth.dataset.state = account.sharing ? 'connected' : 'warning';
      who.append(auth);
    }
    line.append(avatar, who);
    const actions = element('div', 'account-actions');
    if (account.active) actions.append(element('span', 'current-mark', label('当前使用','In use')));
    else if (!google && account.status !== 'unreadable') actions.append(actionButton(label('切换','Switch'),
      () => confirmAccount('switch', account.id,
        label('切换 ChatGPT 账号','Switch ChatGPT account'), switchNotice(name), label('切换','Switch'))));
    if (!google) {
      if (account.active && account.status !== 'unreadable') actions.append(actionButton(label('重新授权','Reauthorize'), () => chooseLogin('login')));
      const remove = actionButton(label('移除','Remove'), () => {
        const next = account.active && state.accounts.find(row => row.id !== account.id);
        confirmAccount('logout', account.id, label('移除 ChatGPT 账号','Remove ChatGPT account'),
          name + ' · ' + (account.status === 'unreadable' ? label('移除本地登录记录？远端授权可在 ChatGPT 设置中撤销。','Remove the local login? You can revoke access in ChatGPT settings.') : label('移除账号并撤销订阅授权？','Remove this account and revoke its authorization?')) +
          (next ? ' ' + switchNotice(chatName(next)) : ''), label('移除','Remove'));
      });
      remove.classList.add('danger-action');
      actions.append(remove);
    }
    line.append(actions);
    row.append(line);
    return row;
  }
  function formatQuotaCountdown(resetTime) {
    if (!resetTime) return '';
    const ms = Date.parse(resetTime) - Date.now();
    if (!Number.isFinite(ms) || ms <= 0) return label('即将重置', 'Resetting soon');
    const totalMin = Math.ceil(ms / 60000);
    const days = Math.floor(totalMin / 1440);
    const hours = Math.floor((totalMin % 1440) / 60);
    const mins = totalMin % 60;
    if (days > 0) return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
    if (hours > 0) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    return `${Math.max(1, mins)}m`;
  }
  function formatQuotaTime(unixSec) {
    if (!unixSec) return '';
    const d = new Date(unixSec * 1000);
    if (Number.isNaN(d.getTime())) return '';
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const now = new Date();
    const sameDay = d.getFullYear() === now.getFullYear()
      && d.getMonth() === now.getMonth()
      && d.getDate() === now.getDate();
    if (sameDay) return `${hh}:${mm}`;
    const mo = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${mo}-${day} ${hh}:${mm}`;
  }
  function quotaLevel(pct) {
    if (pct >= 50) return 'ok';
    if (pct >= 20) return 'warn';
    return 'danger';
  }
  async function loadGoogleQuotas(accountID = '', forceRefresh = false) {
    const fn = backend()?.GetGoogleAccountQuotas;
    const dir = status()?.AppDir;
    if (!fn || !dir || !online() || !googleManaged()) return;
    const savedIds = (state?.google || []).filter(a => a.saved).map(a => a.id);
    const targetIds = accountID ? [accountID] : savedIds;
    if (!targetIds.length) return;
    const seq = ++googleQuotaSeq;
    for (const id of targetIds) googleQuotaLoading.add(id);
    drawGoogleAccounts();
    try {
      const res = await fn(dir, accountID, forceRefresh);
      if (seq !== googleQuotaSeq && !accountID) return;
      const quotas = res?.quotas || {};
      for (const [id, data] of Object.entries(quotas)) {
        if (data && typeof data === 'object') googleQuotas.set(id, data);
      }
    } catch {
      // Per-card errors are reported inside each quota snapshot; avoid clobbering status notice.
    } finally {
      for (const id of targetIds) googleQuotaLoading.delete(id);
      if (visible() && online()) drawGoogleAccounts();
    }
  }
  function buildQuotaRing(pct, level) {
    const r = 6.5;
    const circ = +(2 * Math.PI * r).toFixed(2);
    const offset = +(circ * (1 - pct / 100)).toFixed(2);
    const wrap = element('span', 'quota-ring level-' + level);
    wrap.setAttribute('aria-hidden', 'true');
    const arc = pct > 0
      ? `<circle class="quota-ring-fill" cx="9" cy="9" r="${r}" stroke-dasharray="${circ}" stroke-dashoffset="${offset}" transform="rotate(-90 9 9)"/>`
      : '';
    wrap.innerHTML = `<svg viewBox="0 0 18 18" fill="none"><circle class="quota-ring-track" cx="9" cy="9" r="${r}"/>${arc}</svg>`;
    return wrap;
  }
  function buildQuotaSlot(slotLabel, win, weeklyExhausted) {
    const slot = element('div', 'quota-ring-row');
    slot.append(element('span', 'quota-meter-label', slotLabel));
    if (weeklyExhausted) {
      const blocked = element('span', 'quota-meter-blocked', label('受限', 'Limited'));
      blocked.title = label('周额度已用尽', 'Weekly limit reached');
      slot.append(
        buildQuotaRing(0, 'muted'),
        blocked,
        element('span', 'quota-meter-reset', ''),
      );
      return slot;
    }
    const pct = Math.max(0, Math.min(100, Number(win.percentage ?? 0)));
    const level = quotaLevel(pct);
    slot.append(
      buildQuotaRing(pct, level),
      element('span', 'quota-meter-pct level-' + level, pct + '%'),
      element('span', 'quota-meter-reset', formatQuotaCountdown(win.resetTime)),
    );
    return slot;
  }
  function buildQuotaColumn(modelName, slots, byId) {
    const col = element('div', 'google-quota-col');
    col.append(element('span', 'quota-col-title', modelName));
    const list = element('div', 'quota-ring-stack');
    for (const [id, blocked] of slots) {
      const win = byId.get(id);
      if (!win) continue;
      list.append(buildQuotaSlot(id.endsWith(':5h') ? '5h' : '7d', win, blocked));
    }
    if (!list.children.length) return null;
    col.append(list);
    return col;
  }
  function googleAccountCard(account) {
    const profile = account.id === 'desktop' ? label('默认 Google 账号','Default Google account') : account.label;
    const identity = account.identity;
    const googleIndex = Math.max(0, state.google.findIndex(row => row.id === account.id));
    const name = privacy.checked ? 'Google · ' + (googleIndex + 1) : identity?.email || identity?.name || profile;
    const quota = account.saved ? googleQuotas.get(account.id) : null;
    const loading = account.saved && googleQuotaLoading.has(account.id);

    const row = element('li', 'account-row google-row' + (account.active ? ' is-active' : ''));
    const head = element('div', 'google-card-head');
    const nameEl = element('bdi', 'account-name', name);
    nameEl.title = name;
    head.append(nameEl);

    const subRow = element('div', 'google-card-sub');
    const metaLine = element('div', 'google-meta-line');
    if (quota?.tier) {
      const tag = element('span', 'tier-tag', quota.tier);
      const tierKey = String(quota.tier).trim().toLowerCase();
      if (tierKey.startsWith('ultra')) {
        tag.dataset.tier = 'ultra';
      } else if (tierKey === 'pro' || tierKey === 'free') {
        tag.dataset.tier = tierKey;
      }
      metaLine.append(tag);
    }
    if (account.active && !account.saved) {
      metaLine.append(element('span', 'account-detail', label('未保存','Not saved')));
    } else if (quota?.updatedAt) {
      const ts = formatQuotaTime(quota.updatedAt);
      const fullLabel = (quota.stale ? label('缓存 · ', 'Cached · ') : label('更新于 ', 'Updated ')) + ts;
      const detail = element('span', 'account-detail', quota.stale ? fullLabel : ts);
      detail.title = fullLabel;
      metaLine.append(detail);
    }

    const actions = element('div', 'google-actions');
    if (account.active) actions.append(element('span', 'current-mark', label('当前使用','In use')));
    if (account.saved && !state.googleRecovery) {
      if (!account.active) {
        const sw = actionButton(label('切换并重启','Switch and restart'), () =>
          confirmAccount('google-switch', account.id, label('切换并重启','Switch and restart'),
            name + ' · ' + label('Antigravity 将重启以登录。所有 Google 账号共用本地项目和对话记录。','Antigravity will restart to sign in. All Google accounts use the same local projects and conversation history.'),
            label('切换并重启','Switch and restart')));
        sw.className = 'btn-sm btn-outline';
        actions.append(sw);
      }
      if (backend()?.GetGoogleAccountQuotas) {
        const refBtn = element('button', 'quota-refresh-btn' + (loading ? ' is-spinning' : ''));
        refBtn.type = 'button';
        refBtn.disabled = loading || busy;
        refBtn.title = label('刷新额度', 'Refresh quota');
        refBtn.setAttribute('aria-label', refBtn.title);
        refBtn.innerHTML = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16.2 10a6.2 6.2 0 1 1-1.8-4.4"/><polyline points="14.5 2.8 14.5 5.8 11.5 5.8"/></svg>';
        refBtn.onclick = () => loadGoogleQuotas(account.id, true);
        actions.append(refBtn);
      }
      const remove = element('button', 'account-icon-btn danger-action');
      remove.type = 'button';
      remove.title = label('移除', 'Remove');
      remove.setAttribute('aria-label', remove.title);
      remove.innerHTML = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h12"/><path d="M8 6V4.5h4V6"/><path d="M5.5 6l.7 9.5h7.6l.7-9.5"/></svg>';
      remove.onclick = () =>
        confirmAccount('google-remove', account.id,
          label('移除 Google 账号','Remove Google account'),
          name + ' · ' + label('仅从 Regravity 中移除此账号的本地保存记录，不会退出 Antigravity 当前登录。',
            'Removes this account from Regravity only. Antigravity will stay signed in.'),
          label('移除','Remove'));
      actions.append(remove);
    }
    subRow.append(metaLine, actions);
    head.append(subRow);
    row.append(head);

    if (account.saved && backend()?.GetGoogleAccountQuotas) {
      const windows = Array.isArray(quota?.windows) ? quota.windows : [];
      if (windows.length) {
        const byId = new Map(windows.map(w => [w.id, w]));
        const geminiWeekly = byId.get('gemini:weekly');
        const claudeWeekly = byId.get('claude:weekly');
        const geminiWeeklyOut = !!(geminiWeekly && (geminiWeekly.exhausted || geminiWeekly.percentage === 0));
        const claudeWeeklyOut = !!(claudeWeekly && (claudeWeekly.exhausted || claudeWeekly.percentage === 0));
        const cols = [
          buildQuotaColumn('Gemini', [['gemini:5h', geminiWeeklyOut], ['gemini:weekly', false]], byId),
          buildQuotaColumn('Claude', [['claude:5h', claudeWeeklyOut], ['claude:weekly', false]], byId),
          buildQuotaColumn('Carbon', [['carbon:weekly', false]], byId),
        ].filter(Boolean);
        if (cols.length) {
          const panelCls = 'google-card-quotas'
            + (cols.length === 1 ? ' is-single' : '')
            + (quota?.stale || quota?.needsLogin || quota?.forbidden ? ' is-stale' : '');
          const panel = element('div', panelCls);
          panel.append(...cols);
          row.append(panel);
        }
      } else if (loading) {
        row.append(element('div', 'google-quota-note', label('正在查询额度…', 'Loading quota…')));
      }
      if (!loading) {
        if (quota?.needsLogin) {
          row.append(element('div', 'google-quota-note is-warn', label('登录已过期，请重新登录此账号后保存。', 'Sign-in expired. Re-sign in and save this account.')));
        } else if (quota?.forbidden) {
          const forbiddenMsg = quota.error === 'tos_violation'
            ? label('该账号因服务条款限制已被停用。', 'This account is restricted due to Terms of Service.')
            : quota.error === 'verification_required'
              ? label('该账号需要先完成 Google 账号验证。', 'This account requires Google verification.')
              : quota.error === 'no_license'
                ? label('该账号当前无有效 Antigravity 订阅许可（订阅可能已过期）。', 'No active Antigravity license on this account (subscription may have expired).')
                : label('该账号暂无 Antigravity 访问权限。', 'This account has no Antigravity access.');
          row.append(element('div', 'google-quota-note is-warn', forbiddenMsg));
        } else if (quota?.error) {
          row.append(element('div', 'google-quota-note is-warn', label('暂时无法获取额度，请点击刷新重试。', 'Could not fetch quota. Click refresh to retry.')));
        }
      }
    }
    return row;
  }
  function drawGoogleAccounts() {
    const pending = state.googleRecovery;
    hide(el('googleAdd'), !googleManaged() || state.googleIdentityState !== 'signed-in' || !!pending);
    hide(el('googleCreate'), !googleManaged() || !state.canSaveGoogleAccount || !!pending);
    const listEl = el('googleAccounts');
    if (googleManaged()) {
      const accounts = state.google || [];
      const hasAccounts = accounts.length > 0;
      listEl.classList.toggle('google-account-stack', hasAccounts);
      const rows = accounts.map(account => googleAccountCard(account));
      if (!rows.length) rows.push(element('li', 'empty-row', state.googleIdentityState === 'signed-out'
        ? label('Antigravity 当前未登录 Google 账号。请在 Antigravity 中登录。','Antigravity is signed out. Sign in to a Google account in Antigravity.')
        : label('暂无登录信息','Account information unavailable')));
      else if (state.googleIdentityState === 'signed-out' && !pending) {
        rows.unshift(element('li', 'empty-row',
          label('Antigravity 当前未登录 Google 账号。可切换到下方已保存账号，或在 Antigravity 中登录。',
            'Antigravity is signed out. Switch to a saved account below, or sign in inside Antigravity.')));
      }
      listEl.replaceChildren(...rows);
      const savedKey = (status()?.AppDir || '') + '|' + accounts.filter(a => a.saved).map(a => a.id).join(',');
      if (mode === 'google' && savedKey !== googleQuotaInitializedFor && accounts.some(a => a.saved)) {
        googleQuotaInitializedFor = savedKey;
        loadGoogleQuotas('', false);
      }
      return;
    }
    listEl.classList.remove('google-account-stack');
    const list = (state.google || []).filter(account => account.id === 'desktop' || account.active);
    const shown = list.length ? [list.find(account => account.id === 'desktop') || list[0]] : [];
    listEl.replaceChildren(...shown.map(account => accountRow({ ...account, active: true }, true)));
  }
  function hasSelectedModel(service, selection) {
    return service.models.some(model => selection ? selection.has(model.id) : state.selectedCustom.includes(model.id));
  }
  function providerDefault(id, selection) {
    if (state?.disabledProviders?.includes(id)) return false;
    if (id === 'chatgpt') return true;
    const service = state.customServices.find(s => s.id === id);
    return !!service && hasSelectedModel(service, selection);
  }
  function providerEnabled(id) {
    return providerChanges.get(id) ?? providerDefault(id, customDraft);
  }
  function providerSyncSuspended() {
    return !!state?.googleRecovery?.adding || state?.googleIdentityState === 'signed-out';
  }
  function customExecutorOutOfSync() {
    if (!online() || providerSyncSuspended() || state.customError || typeof state.customExecutor !== 'boolean') return false;
    const expected = state.customExecutor && state.customServices.some(s => !state.disabledProviders.includes(s.id) && hasSelectedModel(s));
    return expected !== !!state.runningCustomExecutor;
  }
  function providerOutOfSync(id) {
    if (!online() || providerSyncSuspended() || !Array.isArray(state.runningModels)) return false;
    const enabled = !state.disabledProviders.includes(id);
    if (id === 'chatgpt') {
      const expected = enabled ? state.selectedModels : [];
      const running = state.runningModels.filter(key => !key.startsWith('custom:'));
      return running.length !== expected.length || expected.some(key => !running.includes(key)) ||
        (enabled && state.selectedModels.length > 0 && !!state.executor) !== !!state.runningExecutor;
    }
    const service = state.customServices.find(row => row.id === id);
    return service.models.some(model => state.runningModels.includes('custom:' + model.id) !==
      (enabled && state.selectedCustom.includes(model.id)));
  }
  function hasProviderOutOfSync() {
    return online() && (providerOutOfSync('chatgpt') || state.customServices.some(service => providerOutOfSync(service.id)) || customExecutorOutOfSync());
  }
  function pendingProviderLabel(id) {
    if (providerEnabled(id) === providerDefault(id)) return providerOutOfSync(id) ? label('尚未生效','Not yet applied') : '';
    return providerEnabled(id) ? label('待启用','Pending enable') : label('待停用','Pending disable');
  }
  function providerSwitch(id, name) {
    const input = element('input','setting-switch');
    input.type = 'checkbox';
    input.setAttribute('role','switch');
    input.title = label('在聊天中启用','Enable in chat') + ' · ' + name;
    input.setAttribute('aria-label',input.title);
    const control = element('span','provider-control');
    const statusText = element('span','account-detail');
    control.sync = () => {
      input.checked = providerEnabled(id);
      input.indeterminate = providerEnabled(id) === providerDefault(id) && providerOutOfSync(id);
      statusText.textContent = pendingProviderLabel(id) || (input.checked ? '' : label('已停用','Off'));
      hide(statusText,!statusText.textContent);
    };
    control.sync();
    input.onchange = () => {
      if (input.checked === providerDefault(id,customDraft)) providerChanges.delete(id);
      else providerChanges.set(id,input.checked);
      control.sync();
      syncChoice();
      if (input.checked) input.closest('.provider-card').querySelector('details.provider-models').open = true;
    };
    control.append(statusText,input);
    return control;
  }
  function drawAccounts() {
    drawGoogleAccounts();
    el('subscriptionSwitch').replaceChildren(providerSwitch('chatgpt',label('ChatGPT 订阅','ChatGPT subscription')));
    el('addService').disabled = !!state.customError;
    el('scanLocalServices').disabled = !!state.customError;
    const rows = state.accounts.map(account => accountRow(account, false));
    el('chatAdd').disabled = !!state.chatAccountsUnavailable;
    const empty = state.chatAccountsUnavailable ? label('无法读取 ChatGPT 账号列表。','Cannot read the ChatGPT account list.') : label('尚未登录 ChatGPT。','Signed out of ChatGPT.');
    el('chatAccounts').replaceChildren(...(rows.length ? rows : [element('li', 'empty-row', empty)]));
  }

  function computeDraftState() {
    const installed = state?.selectedModels || [];
    const chosen = draft || new Set(installed);
    const installedCustom = state?.selectedCustom || [];
    const selected = customDraft || new Set(installedCustom);
    const supportsCustomExecutor = typeof state?.customExecutor === 'boolean';
    const services = state?.customServices || [];
    const hasAnyCustom = services.some(service => hasSelectedModel(service, selected));
    const executorChecked = chosen.size > 0 && (executorDraft ?? !!state?.executor);
    const customExecutorChecked = supportsCustomExecutor && hasAnyCustom && (customExecutorDraft ?? !!state?.customExecutor);
    const draftChanged = providerChanges.size > 0 ||
      chosen.size !== installed.length || installed.some(id => !chosen.has(id)) ||
      selected.size !== installedCustom.length || installedCustom.some(id => !selected.has(id)) ||
      executorChecked !== !!state?.executor ||
      (supportsCustomExecutor && customExecutorChecked !== !!state?.customExecutor);
    return { installed, chosen, installedCustom, selected, supportsCustomExecutor, services, hasAnyCustom, executorChecked, customExecutorChecked, draftChanged };
  }

  function syncChoice() {
    const d = computeDraftState();
    syncPendingDots();
    const executor = el('executor');
    executor.disabled = busy || !d.chosen.size || !providerEnabled('chatgpt');
    executor.checked = d.executorChecked;
    const hasCustomCatalog = d.services.length > 0 || d.installedCustom.length > 0;
    const hasEnabledCustom = d.services.some(service => providerEnabled(service.id) && hasSelectedModel(service, d.selected));
    const customExecutor = el('customExecutor');
    hide(el('customExecutorRow'), !d.supportsCustomExecutor || !hasCustomCatalog);
    hide(el('customExecutorUpdateNote'), d.supportsCustomExecutor || !hasCustomCatalog);
    el('customExecutorReapply').disabled = busy;
    customExecutor.disabled = busy || !d.supportsCustomExecutor || !!state?.customError || !hasEnabledCustom;
    customExecutor.checked = d.customExecutorChecked;
    const customOutOfSync = customExecutorOutOfSync();
    const customStatus = el('customExecutorStatus');
    customStatus.textContent = customOutOfSync ? label('尚未生效','Not yet applied') : '';
    hide(customStatus, !customStatus.textContent);
    const smallContext = d.supportsCustomExecutor && customExecutor.checked && d.services.some(service =>
      providerEnabled(service.id) && service.models.some(model =>
        d.selected.has(model.id) && ((model.overrideContext ?? model.contextTokens ?? model.automaticContext ?? 8192) <= 8192)));
    hide(el('customExecutorContextNote'), !smallContext);
    const retry = online() && (providerOutOfSync('chatgpt') || state.customServices.some(service => providerOutOfSync(service.id)) || customOutOfSync);
    const settingsChanged = state?.contextChanged || state?.modelNamesChanged || state?.reasoningChanged;
    const pending = d.draftChanged || settingsChanged || retry;
    hide(el('modelApply'), !pending);
    const summary = [];
    if (d.draftChanged) {
      summary.push(label('已勾选','Selected') + ' · ' + (d.chosen.size + d.selected.size));
      if (providerChanges.size) summary.push(label('待应用的服务更改','Pending service changes') + ' · ' + providerChanges.size);
    } else if (pending) summary.push(label('尚未生效','Not yet applied'));
    el('pendingModel').textContent = summary.join('   /   ');
    el('modelSave').textContent = retry && !d.draftChanged ? label('重试并重启','Retry and restart') : label('应用并重启','Apply and restart');
    el('modelDiscard').disabled = busy || !d.draftChanged;
    const needsModel = d.services.find(service => providerChanges.get(service.id) === true && !hasSelectedModel(service, customDraft));
    if (needsModel) {
      el('pendingModel').textContent = serviceName(needsModel) + ' · ' + label('请为待启用的服务至少勾选一个模型。','Select at least one model for each provider you want to enable.');
      el('goToModels').onclick = () => {
        const card = serviceCard(needsModel.id);
        card.querySelector('details').open = true;
        card.querySelector('.model-chip input, .service-manual-toggle:not(.hidden), .service-manual input').focus();
      };
    }
    hide(el('goToModels'), !needsModel);
    el('modelSave').disabled = !pending || busy || !!needsModel;
    if (online()) drawRouting();
  }
  function modelChip(id, name, custom, disabled = false, onChange) {
    const chip = element('label','model-chip');
    const box = document.createElement('input');
    box.type = 'checkbox'; box.value = id; box.disabled = disabled;
    const installed = custom ? state.selectedCustom : state.selectedModels;
    box.checked = (custom ? customDraft : draft)?.has(id) ?? installed.includes(id);
    box.onchange = () => {
      const chosen = custom ? (customDraft ??= new Set(installed)) : (draft ??= new Set(installed));
      if (box.checked) chosen.add(id); else chosen.delete(id);
      onChange?.();
      syncChoice();
    };
    const mark = element('span','chip-mark','✓');
    mark.setAttribute('aria-hidden','true');
    chip.append(box,mark,element('bdi','catalog-name',name));
    return chip;
  }
  function bulkButtons(container, list) {
    container.replaceChildren();
    for (const checked of [true,false]) {
      const button = actionButton(checked ? label('全选','Select all') : label('全不选','Deselect all'), () => {
        for (const box of list.querySelectorAll('input:enabled')) {
          if (box.checked !== checked) { box.checked = checked; box.onchange(); }
        }
      });
      container.append(button);
    }
    hide(container, list.children.length < 2);
  }
  function drawModels() {
    drawServiceModels();
    drawSubscriptionModels();
  }
  function drawSubscriptionModels() {
    if (!subscriptionDetailsTouched) el('subscriptionModels').open = providerEnabled('chatgpt');
    const installed = state.selectedModels;
    const ids = [...new Set([...installed, ...state.available])];
    const filter = el('modelFilter');
    const searchable = ids.length > 5;
    if (!searchable) filter.value = '';
    filter.placeholder = label('搜索模型','Search models');
    filter.setAttribute('aria-label', filter.placeholder);
    hide(el('filterBox'), !searchable);
    const terms = filter.value.trim().toLowerCase().split(/\s+/);
    const names = state.modelNames || {};
    const matches = ids.filter(id => terms.every(word => (id + ' ' + (names[id] || '')).toLowerCase().includes(word)));
    const updateCount = () => { el('modelCount').textContent = (draft?.size ?? installed.length) + ' / ' + ids.length; };
    updateCount();
    const rows = matches.map(id => modelChip(id, names[id] || id, false, !installed.includes(id) && !state.sharing, updateCount));
    el('modelChoices').replaceChildren(...rows);
    bulkButtons(el('subscriptionBulk'),el('modelChoices'));
    hide(el('modelEmpty'), !!rows.length);
    if (!rows.length) el('modelEmpty').textContent = ids.length ? label('没有匹配的模型。','No matching models.') :
      state.sharing ? label('暂无模型，请获取模型列表。','Fetch models to load the list.') :
      label('尚未登录 ChatGPT。','Signed out of ChatGPT.');
    syncChoice();
  }

  function selectedServiceModels(service) {
    const chosen = customDraft || new Set(state.selectedCustom);
    return service.models.filter(model => chosen.has(model.id));
  }
  function formatElapsed(ms) {
    return ms >= 100 ? (ms / 1000).toFixed(1) + 's' : '';
  }
  function testSummary(runState) {
    const total = runState.items.length;
    const done = runState.items.filter(item => ['pass','partial','fail','skipped'].includes(item.status)).length;
    if (runState.running) return label('测试中','Testing') + ' ' + Math.min(done + 1, total) + '/' + total;
    const passed = runState.items.filter(item => item.status === 'pass').length;
    const partial = runState.items.filter(item => item.status === 'partial').length;
    const failed = runState.items.filter(item => item.status === 'fail').length;
    const skipped = runState.items.filter(item => item.status === 'skipped').length;
    const parts = [];
    if (passed) parts.push(passed + ' ' + label('通过','Passed'));
    if (partial) parts.push(partial + ' ' + label('仅聊天','Partial'));
    if (failed) parts.push(failed + ' ' + label('失败','Failed'));
    if (skipped) parts.push(skipped + ' ' + label('已跳过','Skipped'));
    const title = runState.cancelled ? label('测试已取消','Test canceled') : label('测试完成','Test complete');
    return parts.length ? title + ' · ' + parts.join(' · ') : title;
  }
  const SERVICE_PRESETS = [
    { id: 'anthropic', label: 'Anthropic', name: 'Anthropic', baseUrl: 'https://api.anthropic.com/v1', protocol: 'anthropic', local: false, modelPlaceholder: 'claude-sonnet-4-6' },
    { id: 'openrouter', label: 'OpenRouter', name: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', protocol: 'chat', local: false },
    { id: 'deepseek', label: 'DeepSeek', name: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', protocol: 'chat', local: false },
    { id: 'siliconflow', label: 'SiliconFlow', name: 'SiliconFlow', baseUrl: 'https://api.siliconflow.cn/v1', protocol: 'chat', local: false },
    { id: 'openai', label: 'OpenAI API', name: 'OpenAI API', baseUrl: 'https://api.openai.com/v1', protocol: 'responses', local: false },
    { id: 'ollama', label: 'Ollama', name: 'Ollama', baseUrl: 'http://127.0.0.1:11434/v1', protocol: 'chat', local: true },
    { id: 'lmstudio', label: 'LM Studio', name: 'LM Studio', baseUrl: 'http://127.0.0.1:1234/v1', protocol: 'chat', local: true },
  ];

  function redactTestText(raw) {
    return String(raw || '')
      .replace(/https?:\/\/[^\s"'<>]+/gi, '[URL]')
      .replace(/\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi, 'Bearer [REDACTED]')
      .replace(/\b(?:sk-|ya29\.|AIza)[A-Za-z0-9._-]{8,}/g, '[REDACTED]')
      .replace(/[A-Za-z]:\\[^\s"'<>]+/g, '[PATH]')
      .trim();
  }

  function formatProtocolLabel(protocol) {
    if (protocol === 'anthropic') return 'Anthropic Messages';
    return protocol === 'responses' ? 'Responses' : 'Chat Completions';
  }

  function buildRedactedTestReport(service, runState) {
    const lines = [
      'Regravity custom service test summary (redacted)',
      'Protocol: ' + formatProtocolLabel(service.protocol),
    ];
    const appVer = status()?.AppVersion;
    if (appVer) lines.push('Antigravity: v' + appVer);
    for (const item of runState.items) {
      if (item.status !== 'fail' && item.status !== 'partial') continue;
      const stage = item.status === 'partial' ? 'chat_ok_tool_failed' : 'chat_failed';
      const elapsed = item.elapsedMs ? ` (${formatElapsed(item.elapsedMs)})` : '';
      const rawDetail = item.diagnostic ? errorText(item.diagnostic) : item.error ? errorText(item.error) : item.detail;
      const cleanDetail = redactTestText(rawDetail);
      lines.push(`- ${item.model} [${stage}]${elapsed}${cleanDetail ? ': ' + cleanDetail : ''}`);
    }
    return lines.join('\n') + '\n';
  }

  function renderServiceTestResults(service) {
    const runState = serviceTestRuns.get(service.id);
    if (!runState || !runState.items.length) return null;
    const box = element('div','service-test-results');
    const head = element('div','service-test-head');
    head.append(element('span','', testSummary(runState) + ' · ' + formatProtocolLabel(service.protocol)));
    if (!runState.running) {
      const actions = element('div','service-test-actions');
      const hasFailures = runState.items.some(i => i.status === 'fail' || i.status === 'partial');
      if (hasFailures) {
        const copyBtn = actionButton(label('复制脱敏摘要','Copy redacted summary'), async () => {
          const report = buildRedactedTestReport(service, runState);
          const ok = copyText ? await copyText(report) : false;
          if (ok) notice(label('已复制脱敏测试摘要','Redacted test summary copied'), 'ok');
          else notice(label('复制失败','Copy failed'), 'error');
        });
        copyBtn.classList.add('service-test-copy');
        actions.append(copyBtn);
      }
      const clearBtn = actionButton(label('清除','Clear'), () => { serviceTestRuns.delete(service.id); drawServiceModels(); });
      clearBtn.classList.add('service-test-clear');
      actions.append(clearBtn);
      head.append(actions);
    }
    const ul = element('ul','service-test-list');
    for (const item of runState.items) {
      const li = element('li','service-test-item');
      const row = element('div','service-test-row');
      row.append(element('bdi','service-test-name',modelName(item.displayName,item.index)));
      const elapsed = formatElapsed(item.elapsedMs);
      let text = '';
      if (item.status === 'pending') text = label('等待中','Pending');
      else if (item.status === 'testing') text = label('测试中','Testing') + '…';
      else if (item.status === 'pass') text = label('聊天通过','Chat passed') + ' · ' + label('工具调用通过','Tool round trip passed');
      else if (item.status === 'partial') text = label('聊天通过','Chat passed') + ' · ' + label('工具调用失败','Tool test failed');
      else if (item.status === 'fail') text = label('失败','Failed');
      else text = label('已跳过','Skipped');
      const statusEl = element('span','service-test-status', elapsed ? text + ' · ' + elapsed : text);
      statusEl.dataset.state = item.status;
      row.append(statusEl);
      li.append(row);
      if (item.status === 'partial' || item.status === 'fail') {
        const rawDetail = item.diagnostic ? errorText(item.diagnostic) : item.error ? errorText(item.error) : item.detail;
        if (rawDetail) li.append(element('div','service-test-detail', privacy.checked ? hiddenDetails() : rawDetail));
      }
      ul.append(li);
    }
    box.append(head,ul);
    return box;
  }
  async function testSelectedModels(service) {
    if (busy || !online()) return;
    const targets = selectedServiceModels(service);
    if (!targets.length) return;
    const ticket = epoch, dir = status().AppDir;
    const valid = () => ticket === epoch && status()?.AppDir === dir;
    const runState = {
      running: true,
      cancelled: false,
      items: targets.map(model => ({
        id: model.id,
        model: model.model,
        displayName: model.displayName || model.model,
        index: Math.max(0, service.models.findIndex(m => m.id === model.id)),
        status: 'pending',
        detail: '',
        diagnostic: null,
        error: null,
        elapsedMs: 0,
      })),
    };
    serviceTestRuns.set(service.id, runState);
    const requestId = crypto.randomUUID();
    const cancelButton = el('cancelLogin');
    busy = true;
    controls();
    hide(cancelButton, state.canCancelServiceTest !== true);
    cancelButton.onclick = async () => {
      runState.cancelled = true;
      cancelButton.disabled = true;
      try { await backend().ModelAccountAction(dir, 'service-cancel-test', requestId); }
      catch (error) { if (valid()) notice(errorText(error), 'error', hiddenDetails()); }
    };
    try {
      for (let i = 0; i < runState.items.length; i++) {
        if (!valid() || runState.cancelled) {
          for (let j = i; j < runState.items.length; j++) runState.items[j].status = 'skipped';
          break;
        }
        const item = runState.items[i];
        item.status = 'testing';
        const progress = label('测试中','Testing') + ' ' + (i + 1) + '/' + runState.items.length;
        notice(progress + ' · ' + item.displayName, '', progress + ' · ' + modelName(item.displayName, item.index));
        drawServiceModels();
        const started = Date.now();
        try {
          const result = await backend().ModelAccountAction(dir, 'service-test', JSON.stringify({id: item.id, requestId}));
          item.elapsedMs = Date.now() - started;
          if (!valid()) return;
          if (runState.cancelled) {
            item.status = 'skipped';
          } else if (result?.offline) {
            item.status = 'fail';
            item.error = Error(label('请打开 Antigravity 后重试。','Open Antigravity and try again.'));
            for (let j = i + 1; j < runState.items.length; j++) runState.items[j].status = 'skipped';
            break;
          }
          if (result?.tested?.tools) {
            item.status = 'pass';
          } else {
            item.status = 'partial';
            item.diagnostic = result?.tested?.diagnostic || null;
            item.detail = result?.tested?.detail || '';
          }
        } catch (error) {
          item.elapsedMs = Date.now() - started;
          item.status = runState.cancelled ? 'skipped' : 'fail';
          item.error = error;
        }
        if (valid()) drawServiceModels();
      }
      if (!valid()) return;
      runState.running = false;
      const summary = testSummary(runState);
      const hasFailures = runState.items.some(item => item.status === 'fail');
      notice(summary, hasFailures ? 'error' : '', summary);
      drawServiceModels();
    } finally {
      runState.running = false;
      if (ticket === epoch) { hide(cancelButton, true); cancelButton.disabled = false; busy = false; controls(); }
    }
  }
  function serviceCard(id) {
    return [...el('serviceCatalogues').children].find(card => card.serviceId === id);
  }
  function drawServiceModels() {
    const previous = new Map([...el('serviceCatalogues').querySelectorAll('.provider-card')].map(card => [card.serviceId, card]));
    const sections = state.customServices.map((s, index) => {
      const section = element('section','card provider-card');
      section.serviceId = s.id;
      const head = element('div','provider-card-head');
      const who = element('div','account-identity');
      const name = serviceName(s), protocol = formatProtocolLabel(s.protocol);
      const titleRow = element('div','service-card-title-row');
      const protocolBadge = element('span','protocol-badge',protocol);
      protocolBadge.dataset.protocol = s.protocol || 'chat';
      titleRow.append(element('h3','account-name',name),protocolBadge);
      who.append(titleRow);
      if (!privacy.checked && s.baseUrl) who.append(element('span','account-detail',s.baseUrl));
      const actions = element('div','account-actions');
      const remove = actionButton(label('移除','Remove'),() => run('service-remove',JSON.stringify({id:s.id})));
      remove.classList.add('danger-action');
      const control = providerSwitch(s.id,name);
      actions.append(actionButton(label('编辑','Edit'),() => editService(s)), remove, control);
      head.append(who,actions);

      const previousCard = previous.get(s.id);
      const details = element('details','provider-models');
      details.open = previousCard?.querySelector('details').open ?? (providerEnabled(s.id) && (state.customServices.length < 3 || index === 0));
      const summary = element('summary','',label('模型','Models'));
      const count = element('span','list-count');
      summary.append(count);
      const headActions = element('div','model-toolbar');
      const fetchBtn = element('button','btn-sm btn-outline',label('获取模型','Fetch models'));
      fetchBtn.type = 'button';
      fetchBtn.onclick = () => run('service-list',JSON.stringify({id:s.id}));
      headActions.append(fetchBtn);
      const body = element('div','catalog-card-body');
      let testSelectedBtn = null;
      const syncSelection = () => {
        const selected = selectedServiceModels(s).length;
        count.textContent = selected + ' / ' + s.models.length;
        if (testSelectedBtn) testSelectedBtn.disabled = !selected;
        control.sync();
      };
      const list = element('div','model-chips');
      list.setAttribute('role','group'); list.setAttribute('aria-label',name);
      list.append(...s.models.map((m,i) => {
        const chip = modelChip(m.id,modelName(m.displayName || m.model,i),true,false,syncSelection);
        if (!privacy.checked && m.displayName && m.displayName !== m.model) chip.title = m.model;
        return chip;
      }));
      const bulk = element('div','model-bulk');
      bulkButtons(bulk,list);
      const form = element('form','service-manual'), input = document.createElement('input');
      const modelPlaceholder = label('模型 ID','Model ID');
      input.placeholder = s.protocol === 'anthropic' ? 'claude-sonnet-4-6' : modelPlaceholder;
      input.setAttribute('aria-label',modelPlaceholder); input.required = true;
      const add = element('button','row-action',label('手动添加','Add manually')); add.type = 'submit';
      const previousInput = previousCard?.querySelector('.service-manual input');
      input.value = previousInput?.value || '';
      const reveal = actionButton(add.textContent, () => {
        hide(reveal, true);
        hide(form, false);
        input.focus();
      });
      reveal.classList.add('service-manual-toggle');
      const expanded = !!previousInput && !previousInput.form.classList.contains('hidden');
      hide(form, !expanded);
      hide(reveal, expanded);
      form.append(input,add);
      input.addEventListener('input', syncPendingDots);
      form.onsubmit = e => {
        e.preventDefault();
        run('service-model', JSON.stringify({id:s.id,model:input.value}));
      };
      if (s.models.length) {
        headActions.prepend(bulk);
        const settingsBtn = actionButton(label('模型设置','Model settings'),() => openModelSettings(s));
        settingsBtn.classList.add('service-model-settings');
        testSelectedBtn = actionButton(label('测试已选模型','Test selected'),() => testSelectedModels(s));
        testSelectedBtn.classList.add('service-test-selected');
        fetchBtn.before(settingsBtn, testSelectedBtn);
      }
      syncSelection();
      body.append(headActions,list,reveal,form);
      const results = renderServiceTestResults(s);
      if (results) body.append(results);
      details.append(summary,body);
      section.append(head,details);
      return section;
    });
    el('serviceCatalogues').replaceChildren(...sections);
    if (state.customError) {
      el('serviceCatalogues').append(element('p','empty-row',privacy.checked ? hiddenDetails() : errorText(state.customError)));
      return;
    }
    if (!sections.length) el('serviceCatalogues').append(element('p','empty-row',label('尚未添加服务。','No services added.')));
    const known = new Set(state.customServices.flatMap(service => service.models.map(model => model.id)));
    const missing = state.selectedCustom.filter(id => !known.has(id));
    if (missing.length) {
      const section = element('section','card catalog-card service-models');
      const body = element('div','catalog-card-body');
      const list = element('div','model-chips');
      for (const [index,id] of missing.entries()) {
        const chip = modelChip(id, modelName(id.length > 12 ? id.slice(0,12) + '…' : id,index), true);
        if (!privacy.checked) chip.title = id;
        list.append(chip);
      }
      body.append(element('h3','',label('找不到的自定义模型','Unavailable custom models')),
        element('p','account-detail',label('原服务或模型已不可用。取消勾选并应用即可移除。','The service or model is unavailable. Uncheck it and apply to remove it.')),list);
      section.append(body);
      el('serviceCatalogues').append(section);
    }
  }
  function openModelSettings(service) {
    const dialog = el('modelSettings'), select = el('settingsModel'), input = el('contextWindow');
    const scopes = el('settingsScope'), resetNames = el('settingsResetNames');
    const providerButtons = [...el('settingsBulkProvider').querySelectorAll('button')];
    const list = el('settingsRows'), advanced = el('settingsAdvanced'), test = el('settingsTest');
    const canBatch = state.canEditModelSettingsInBulk === true;
    const showDisplay = canBatch && !privacy.checked;
    const selected = customDraft || new Set(state.selectedCustom);
    const rows = showDisplay ? service.models.map(model => {
      const name = element('bdi','',model.model), alias = document.createElement('input'), provider = document.createElement('select');
      const separator = model.model.indexOf('/');
      const hasPrefix = separator > 0 && separator < model.model.length - 1;
      const showProvider = model.showProvider ?? hasPrefix;
      alias.type = 'text'; alias.maxLength = 80; alias.value = model.alias ?? '';
      alias.placeholder = hasPrefix ? model.model.slice(separator + 1) : model.model;
      alias.setAttribute('aria-label',label('Antigravity 中的显示名称','Display name in Antigravity') + ' · ' + model.model);
      provider.append(new Option(label('显示','Show'),'true'), new Option(label('隐藏','Hide'),'false'));
      provider.value = String(showProvider);
      provider.setAttribute('aria-label',label('供应商标识','Provider label') + ' · ' + model.model);
      const row = element('div','model-settings-row');
      row.append(name,alias,provider);
      return {model,row,alias,provider,showProvider};
    }) : [];
    hide(el('settingsDisplay'), !showDisplay);
    hide(el('settingsUpdateNote'), canBatch);
    hide(el('settingsReapply'), canBatch);
    scopes.setAttribute('aria-label',label('模型','Model'));
    scopes.value = 'all';
    list.replaceChildren(...rows.map(({row}) => row));
    const inScope = ({model}) => scopes.value === 'all' || selected.has(model.id);
    scopes.onchange = () => {
      for (const row of rows) hide(row.row, !inScope(row));
      const empty = !rows.some(inScope);
      hide(el('settingsNoSelection'), !empty);
      hide(el('settingsColumns'), empty);
      for (const button of [...providerButtons,resetNames]) button.disabled = empty;
      const all = scopes.value === 'all';
      providerButtons[0].textContent = all ? label('全部显示','Show all') : label('显示所选','Show selected');
      providerButtons[1].textContent = all ? label('全部隐藏','Hide all') : label('隐藏所选','Hide selected');
      list.scrollTop = 0;
    };
    scopes.onchange();
    select.replaceChildren(...service.models.map((m,i) => new Option(modelName(m.model,i),m.id)));
    const model = () => service.models[select.selectedIndex];
    function changes() {
      const edits = new Map();
      for (const {model,alias,provider,showProvider} of rows) {
        const change = {model:model.model};
        const name = alias.value.trim(), show = provider.value === 'true';
        if (name !== (model.alias ?? '')) change.alias = name;
        if (show !== showProvider) change.showProvider = show;
        if ('alias' in change || 'showProvider' in change) edits.set(model.model, change);
      }
      const tokens = input.value ? input.valueAsNumber : null;
      const contextModel = model().model;
      if (tokens !== (model().overrideContext ?? null)) {
        edits.set(contextModel,{...edits.get(contextModel),model:contextModel,contextTokens:tokens});
      }
      return [...edits.values()];
    }
    const syncTest = () => {
      const hasEdits = changes().length > 0;
      test.disabled = !input.validity.valid || hasEdits;
      hide(el('settingsTestHint'), !hasEdits);
    };
    for (const button of providerButtons) {
      button.onclick = () => {
        for (const row of rows.filter(inScope)) row.provider.value = button.value;
        syncTest();
      };
    }
    resetNames.onclick = () => {
      for (const row of rows.filter(inScope)) row.alias.value = '';
      syncTest();
    };
    list.oninput = input.oninput = syncTest;
    input.oninvalid = () => { advanced.open = true; };
    select.onchange = () => {
      input.value = model().overrideContext ?? '';
      input.placeholder = label('自动','Automatic') + ' · ' + model().automaticContext;
      syncTest();
    };
    select.onchange();
    advanced.open = !showDisplay;
    test.onclick = () => { dialog.close(); run('service-test',JSON.stringify({id:model().id})); };
    el('modelSettingsForm').onsubmit = event => {
      event.preventDefault(); dialog.close();
      const edits = changes();
      if (!edits.length) return;
      if (canBatch) run('service-model-settings',JSON.stringify({id:service.id,changes:edits}));
      else run('service-model',JSON.stringify({id:service.id,...edits[0]}));
    };
    dialog.showModal(); (showDisplay ? scopes : canBatch ? select : el('settingsReapply')).focus();
  }
  el('settingsReapply').onclick = () => { el('modelSettings').close(); run('enable'); };
  el('customExecutorReapply').onclick = () => run('enable');
  el('settingsCancel').onclick = () => el('modelSettings').close();
  function renderServicePresets(activeId) {
    const wrap = el('servicePresets'), chips = el('servicePresetChips');
    if (!wrap || !chips) return;
    hide(wrap, Boolean(editingService));
    if (editingService) return;
    chips.replaceChildren(...SERVICE_PRESETS.map(preset => {
      const btn = element('button', 'service-preset-chip', preset.label);
      btn.type = 'button';
      btn.dataset.preset = preset.id;
      btn.setAttribute('aria-pressed', String(preset.id === activeId));
      btn.onclick = () => {
        selectedLocalId = '';
        el('serviceName').value = preset.name;
        el('serviceUrl').value = preset.baseUrl;
        el('serviceProtocol').value = preset.protocol;
        if (preset.local) el('serviceKey').value = '';
        renderServicePresets(preset.id);
        renderLocalDetected();
        (preset.local ? el('serviceName') : el('serviceKey')).focus();
      };
      return btn;
    }));
  }

  function renderLocalDetected() {
    const scanBtn = el('serviceDetectLocal');
    const results = el('serviceLocalResults');
    const chips = el('serviceLocalChips');
    const note = el('serviceLocalNote');
    if (!scanBtn || !results || !chips || !note) return;
    scanBtn.disabled = scanningLocal || !online();
    scanBtn.textContent = scanningLocal ? label('正在扫描…','Scanning…') : label('扫描本机模型','Scan local models');
    if (editingService || (!scanningLocal && !localScanAttempted)) {
      hide(results, true);
      chips.replaceChildren();
      note.textContent = '';
      note.dataset.state = '';
      hide(note, true);
      return;
    }
    hide(results, false);
    if (scanningLocal) {
      hide(chips, true);
      chips.replaceChildren();
      note.textContent = label('正在扫描…','Scanning…');
      note.dataset.state = '';
      hide(note, false);
      return;
    }
    if (localScanError) {
      hide(chips, true);
      chips.replaceChildren();
      note.textContent = privacy.checked ? hiddenDetails() : localScanError;
      note.dataset.state = 'error';
      hide(note, false);
      return;
    }
    if (detectedLocalList.length) {
      hide(note, true);
      note.textContent = '';
      note.dataset.state = '';
      hide(chips, false);
      chips.replaceChildren(...detectedLocalList.map(svc => {
        const svcId = svc.id || svc.name;
        const count = Array.isArray(svc.models) ? svc.models.length : 0;
        const text = count > 0 ? `${svc.name} (${count})` : svc.name;
        const chip = element('button', 'service-preset-chip service-local-chip', text);
        chip.type = 'button';
        chip.dataset.localService = svcId;
        chip.setAttribute('aria-pressed', String(svcId === selectedLocalId));
        if (!privacy.checked && svc.baseUrl) chip.title = svc.baseUrl;
        chip.onclick = () => {
          selectedLocalId = svcId;
          el('serviceName').value = svc.name || '';
          el('serviceUrl').value = svc.baseUrl || '';
          el('serviceProtocol').value = svc.protocol || 'chat';
          el('serviceKey').value = '';
          renderServicePresets('');
          renderLocalDetected();
          el('serviceForm').querySelector('[type="submit"]')?.focus();
        };
        return chip;
      }));
      return;
    }
    hide(chips, true);
    chips.replaceChildren();
    note.textContent = label('未检测到运行中的本机模型服务（Ollama / LM Studio / llama.cpp）','No running local model services found (Ollama / LM Studio / llama.cpp).');
    note.dataset.state = '';
    hide(note, false);
  }

  async function detectLocalServices() {
    if (scanningLocal || editingService || !online() || !status()?.AppDir) return;
    const seq = ++localScanSeq;
    const dir = status().AppDir;
    scanningLocal = true;
    localScanAttempted = true;
    localScanError = '';
    detectedLocalList = [];
    selectedLocalId = '';
    renderLocalDetected();
    try {
      const result = await backend().ModelAccountAction(dir, 'service-detect-local', '');
      if (seq !== localScanSeq || editingService || !el('serviceDialog').open) return;
      const list = Array.isArray(result?.detectedLocalServices) ? result.detectedLocalServices : [];
      detectedLocalList = list.filter(item => item && item.name && item.baseUrl);
    } catch (error) {
      if (seq !== localScanSeq || editingService || !el('serviceDialog').open) return;
      localScanError = errorText(error);
    } finally {
      if (seq === localScanSeq) {
        scanningLocal = false;
        renderLocalDetected();
      }
    }
  }

  const ROUTING_MAX_CHAIN = 8;
  const ROUTING_MAX_RULES = 16;
  function normalizeRouting(raw, { keepEmptyRules = false } = {}) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const chain = Array.isArray(src.fallbackChain)
      ? [...new Set(src.fallbackChain.map(v => String(v || '').trim()).filter(Boolean))].slice(0, ROUTING_MAX_CHAIN)
      : [];
    const rules = [];
    const seenMatches = new Set();
    if (Array.isArray(src.fallbackRules)) {
      for (const rule of src.fallbackRules) {
        if (rules.length >= ROUTING_MAX_RULES) break;
        const match = typeof rule?.match === 'string' ? rule.match.trim() : '';
        if (!match || seenMatches.has(match)) continue;
        const ruleChain = Array.isArray(rule.chain)
          ? [...new Set(rule.chain.map(v => String(v || '').trim()).filter(v => v && v !== match))].slice(0, ROUTING_MAX_CHAIN)
          : [];
        if (!keepEmptyRules && !ruleChain.length) continue;
        seenMatches.add(match);
        rules.push({ match, chain: ruleChain });
      }
    }
    const researchRoute = typeof src.researchRoute === 'string' ? src.researchRoute.trim() : '';
    const auxiliaryRoute = typeof src.auxiliaryRoute === 'string' ? src.auxiliaryRoute.trim() : '';
    const cleanEffort = v => (typeof v === 'string' ? v.trim().toLowerCase() : '');
    return {
      fallbackEnabled: !!src.fallbackEnabled,
      rotateChatGPTAccounts: !!src.rotateChatGPTAccounts,
      fallbackChain: chain,
      fallbackRules: rules,
      smartRoutingEnabled: !!src.smartRoutingEnabled,
      researchRoute,
      auxiliaryRoute,
      researchEffort: researchRoute ? cleanEffort(src.researchEffort) : '',
      auxiliaryEffort: auxiliaryRoute ? cleanEffort(src.auxiliaryEffort) : '',
    };
  }
  function appliedRouting() {
    return normalizeRouting(state?.routing);
  }
  function currentRouting() {
    return routingDraft ? normalizeRouting(routingDraft, { keepEmptyRules: true }) : appliedRouting();
  }
  function routingRulesEqual(a, b) {
    if (a.length !== b.length) return false;
    return a.every((rule, idx) =>
      rule.match === b[idx].match &&
      rule.chain.length === b[idx].chain.length &&
      rule.chain.every((item, i) => item === b[idx].chain[i]));
  }
  function routingEqual(a, b) {
    return a.fallbackEnabled === b.fallbackEnabled &&
      a.rotateChatGPTAccounts === b.rotateChatGPTAccounts &&
      a.smartRoutingEnabled === b.smartRoutingEnabled &&
      a.researchRoute === b.researchRoute &&
      a.auxiliaryRoute === b.auxiliaryRoute &&
      a.researchEffort === b.researchEffort &&
      a.auxiliaryEffort === b.auxiliaryEffort &&
      a.fallbackChain.length === b.fallbackChain.length &&
      a.fallbackChain.every((item, idx) => item === b.fallbackChain[idx]) &&
      routingRulesEqual(a.fallbackRules, b.fallbackRules);
  }
  function routingDirty() {
    return !!routingDraft && !routingEqual(normalizeRouting(routingDraft), appliedRouting());
  }
  function updateRoutingDraft(mutator) {
    const next = currentRouting();
    mutator(next);
    const keep = normalizeRouting(next, { keepEmptyRules: true });
    const savedShape = normalizeRouting(keep);
    routingDraft = routingEqual(savedShape, appliedRouting()) && keep.fallbackRules.length === savedShape.fallbackRules.length ? null : keep;
    routingSavedMode = '';
    drawRouting();
  }
  let routingActiveKnown = false, routingBridgePendingKnown = false;
  function hasFallbackTargets(r) {
    return r.fallbackChain.length > 0 || r.rotateChatGPTAccounts || r.fallbackRules.some(rule => rule.chain.length > 0);
  }
  function isRoutingEffective(r) {
    return (r.fallbackEnabled && hasFallbackTargets(r)) ||
      (r.smartRoutingEnabled && Boolean(r.researchRoute || r.auxiliaryRoute));
  }
  function updateRoutingNavBadge() {
    const badge = el('routingNavBadge');
    if (!badge) return;
    if (!status()?.AccountModels) {
      routingActiveKnown = false;
      routingBridgePendingKnown = false;
    } else if (online()) {
      routingActiveKnown = isRoutingEffective(appliedRouting());
      routingBridgePendingKnown = routingActiveKnown && state?.bridgeReady === false;
    }
    if (!routingActiveKnown) {
      badge.textContent = '';
      badge.dataset.state = '';
    } else if (routingBridgePendingKnown) {
      badge.textContent = label('待重启','Restart');
      badge.dataset.state = 'warn';
    } else {
      badge.textContent = label('已开启','On');
      badge.dataset.state = 'on';
    }
  }
  function availableRoutingTargets() {
    const options = [];
    const seen = new Set();
    for (const model of state?.nativeModels || []) {
      const id = typeof model?.id === 'string' ? model.id.trim() : '';
      const name = typeof model?.label === 'string' ? model.label.trim() : '';
      if (!id || !name) continue;
      const key = 'native:' + id;
      if (seen.has(key)) continue;
      seen.add(key);
      options.push({ key, label: name, group: 'native' });
    }
    if (providerEnabled('chatgpt')) {
      const names = state?.modelNames || {};
      const chatModels = [...(draft || state?.selectedModels || [])];
      for (const slug of chatModels) {
        const key = 'chatgpt:' + slug;
        if (seen.has(key)) continue;
        seen.add(key);
        options.push({ key, label: 'ChatGPT · ' + (names[slug] || slug), group: 'chatgpt' });
      }
    }
    const chosenCustom = customDraft || new Set(state?.selectedCustom || []);
    for (const service of state?.customServices || []) {
      const models = service.models || [];
      if (!models.length) continue;
      const selectedInService = models.filter(model => chosenCustom.has(model.id));
      const pool = selectedInService.length ? selectedInService : models;
      const svcLabel = serviceName(service);
      for (const model of pool) {
        const idx = models.indexOf(model);
        const key = 'custom:' + model.id;
        if (seen.has(key)) continue;
        seen.add(key);
        options.push({ key, label: svcLabel + ' · ' + modelName(model.displayName || model.model, idx), group: 'custom' });
      }
    }
    return options;
  }
  function routingGroupTitle(group) {
    if (group === 'native') return label('Antigravity 原生模型', 'Antigravity native models');
    if (group === 'chatgpt') return label('ChatGPT 订阅', 'ChatGPT subscription');
    return label('自定义服务', 'Custom services');
  }
  function buildGroupedOptions(list) {
    const byGroup = new Map();
    for (const item of list) {
      const g = item.group || 'custom';
      if (!byGroup.has(g)) byGroup.set(g, []);
      byGroup.get(g).push(item);
    }
    const nodes = [];
    for (const group of ['native', 'chatgpt', 'custom']) {
      const groupItems = byGroup.get(group);
      if (!groupItems?.length) continue;
      const og = document.createElement('optgroup');
      og.label = routingGroupTitle(group);
      for (const t of groupItems) og.append(new Option(t.label, t.key));
      nodes.push(og);
    }
    return nodes;
  }
  function routingTargetLabel(key, targetMap) {
    if (targetMap.has(key)) return targetMap.get(key);
    if (key.startsWith('native:')) {
      const id = key.slice(7);
      const live = (state?.nativeModels || []).find(m => m?.id === id);
      return live?.label || (id + ' (' + label('原生','Native') + ')');
    }
    if (key.startsWith('chatgpt:')) {
      const slug = key.slice(8);
      return 'ChatGPT · ' + (state?.modelNames?.[slug] || slug);
    }
    if (key.startsWith('custom:')) {
      const id = key.slice(7);
      for (const service of state?.customServices || []) {
        const idx = (service.models || []).findIndex(m => m.id === id);
        if (idx >= 0) {
          const m = service.models[idx];
          return serviceName(service) + ' · ' + modelName(m.displayName || m.model, idx);
        }
      }
      return (privacy.checked ? label('自定义模型','Custom model') : id) + ' · ' + label('不可用','Unavailable');
    }
    return privacy.checked ? label('自定义模型','Custom model') : key;
  }
  function drawRouting() {
    updateRoutingNavBadge();
    if (!online() || !el('routingSection')) return;
    const r = currentRouting();
    const dirty = routingDirty();
    hide(el('routingPendingDot'), !dirty);
    const targets = availableRoutingTargets();
    const targetMap = new Map(targets.map(t => [t.key, t.label]));

    const hasNativeField = Array.isArray(state?.nativeModels);
    const hasNativeModels = hasNativeField && state.nativeModels.length > 0;
    const bridgeInactive = state?.bridgeReady === false;
    const savedRoutingPendingBridge = bridgeInactive && isRoutingEffective(appliedRouting());
    const nativeHint = el('routingNativeHint');
    const activateBtn = el('routingActivateBridge');
    if (!hasNativeField) {
      el('routingNativeHintText').textContent = label(
        '重新应用设置并重启 Antigravity 后，即可在此选择原生 Gemini 与 Claude 模型。',
        'Reapply settings and restart Antigravity to choose native Gemini and Claude models here.');
      hide(el('routingNativeReapply'), false);
      el('routingNativeReapply').disabled = busy;
      hide(activateBtn, true);
      hide(nativeHint, false);
    } else if (savedRoutingPendingBridge) {
      el('routingNativeHintText').textContent = !hasNativeModels
        ? label(
          '已保存调度规则。重启一次 Antigravity 即可启用本地调度桥接并加载原生 Gemini 与 Claude 模型。',
          'Routing rules saved. Restart Antigravity once to activate the local routing bridge and load native Gemini and Claude models.')
        : label(
          '当前尚未启用本地调度桥接，重启一次 Antigravity 后调度规则即可生效。',
          'The local routing bridge is not active yet. Restart Antigravity once for routing rules to take effect.');
      hide(el('routingNativeReapply'), true);
      hide(activateBtn, false);
      activateBtn.disabled = busy;
      hide(nativeHint, false);
    } else if (!hasNativeModels) {
      el('routingNativeHintText').textContent = bridgeInactive
        ? label(
          '启用本地调度桥接并重启一次 Antigravity 后，即可直接选择原生 Gemini 与 Claude 模型，后续修改无需再重启。',
          'Activate the local routing bridge and restart Antigravity once to load native Gemini and Claude models. Future changes apply without restarting.')
        : label(
          '在 Antigravity 中打开任意对话加载模型列表后，点击右上角「刷新状态」即可显示原生 Gemini 与 Claude 模型。',
          'Once Antigravity loads its model list in chat, click Refresh above to see native Gemini and Claude models.');
      hide(el('routingNativeReapply'), true);
      hide(activateBtn, !bridgeInactive);
      activateBtn.disabled = busy;
      hide(nativeHint, false);
    } else {
      hide(activateBtn, true);
      hide(nativeHint, true);
    }

    el('routingFallbackEnabled').checked = r.fallbackEnabled;
    el('routingFallbackControls').classList.toggle('is-paused', !r.fallbackEnabled);
    const showRotate = (state?.accounts?.length || 0) >= 2 || r.rotateChatGPTAccounts;
    hide(el('routingRotateRow'), !showRotate);
    el('routingRotateChatGPT').checked = r.rotateChatGPTAccounts;

    const listEl = el('routingFallbackList');
    const items = r.fallbackChain.map((key, idx) => {
      const li = element('li', 'routing-chain-item');
      li.dataset.target = key;
      li.append(
        element('span', 'routing-chain-index', String(idx + 1)),
        element('bdi', 'routing-chain-name', routingTargetLabel(key, targetMap)),
      );
      const actions = element('div', 'routing-chain-actions');
      const up = element('button', 'routing-chain-btn routing-move-up', '↑');
      up.type = 'button';
      up.disabled = busy || idx === 0;
      up.title = label('上移','Move up');
      up.setAttribute('aria-label', up.title);
      up.onclick = () => updateRoutingDraft(next => {
        if (idx > 0 && idx < next.fallbackChain.length) {
          [next.fallbackChain[idx - 1], next.fallbackChain[idx]] = [next.fallbackChain[idx], next.fallbackChain[idx - 1]];
        }
      });
      const down = element('button', 'routing-chain-btn routing-move-down', '↓');
      down.type = 'button';
      down.disabled = busy || idx === r.fallbackChain.length - 1;
      down.title = label('下移','Move down');
      down.setAttribute('aria-label', down.title);
      down.onclick = () => updateRoutingDraft(next => {
        if (idx >= 0 && idx < next.fallbackChain.length - 1) {
          [next.fallbackChain[idx], next.fallbackChain[idx + 1]] = [next.fallbackChain[idx + 1], next.fallbackChain[idx]];
        }
      });
      const remove = element('button', 'routing-chain-btn routing-remove danger-action', '×');
      remove.type = 'button';
      remove.disabled = busy;
      remove.title = label('移除','Remove');
      remove.setAttribute('aria-label', remove.title);
      remove.onclick = () => updateRoutingDraft(next => {
        next.fallbackChain.splice(idx, 1);
      });
      actions.append(up, down, remove);
      li.append(actions);
      return li;
    });
    listEl.replaceChildren(...items);
    el('routingFallbackCount').textContent = r.fallbackChain.length + ' / ' + ROUTING_MAX_CHAIN;

    const addSelect = el('routingFallbackSelect');
    const remaining = targets.filter(t => !r.fallbackChain.includes(t.key));
    const atLimit = r.fallbackChain.length >= ROUTING_MAX_CHAIN;
    addSelect.setAttribute('aria-label', label('接力目标','Fallback target'));
    const placeholderText = atLimit
      ? label('已达接力上限（8 个）','Maximum 8 fallback targets reached')
      : remaining.length
        ? label('+ 添加备选模型…','+ Add fallback…')
        : targets.length
          ? label('所有可用模型均已加入','All available models added')
          : label('暂无可选模型','No models available');
    const placeholder = new Option(placeholderText, '', true, true);
    placeholder.disabled = true;
    const addNodes = [placeholder];
    if (!atLimit && remaining.length) addNodes.push(...buildGroupedOptions(remaining));
    addSelect.replaceChildren(...addNodes);
    addSelect.value = '';
    addSelect.disabled = busy || atLimit || !remaining.length;

    const rulesListEl = el('routingRulesList');
    const ruleNodes = r.fallbackRules.map((rule, ruleIdx) => {
      const row = element('div', 'routing-rule-row');
      row.dataset.match = rule.match;
      const top = element('div', 'routing-rule-top');
      top.append(element('bdi', 'routing-rule-match', routingTargetLabel(rule.match, targetMap)));
      const rmRule = element('button', 'routing-chain-btn routing-rule-remove danger-action', '×');
      rmRule.type = 'button';
      rmRule.disabled = busy;
      rmRule.title = label('移除规则','Remove rule');
      rmRule.setAttribute('aria-label', rmRule.title);
      rmRule.onclick = () => updateRoutingDraft(next => { next.fallbackRules.splice(ruleIdx, 1); });
      top.append(rmRule);
      row.append(top);

      const targetsWrap = element('div', 'routing-rule-targets');
      rule.chain.forEach((key, idx) => {
        const chip = element('span', 'routing-rule-chip');
        chip.dataset.target = key;
        const rmChip = element('button', 'routing-rule-chip-remove', '×');
        rmChip.type = 'button';
        rmChip.disabled = busy;
        rmChip.title = label('移除','Remove');
        rmChip.setAttribute('aria-label', rmChip.title);
        rmChip.onclick = () => updateRoutingDraft(next => {
          next.fallbackRules[ruleIdx]?.chain.splice(idx, 1);
        });
        chip.append(
          element('span', 'routing-rule-chip-idx', String(idx + 1)),
          element('bdi', '', routingTargetLabel(key, targetMap)),
          rmChip,
        );
        targetsWrap.append(chip);
      });

      const ruleRemaining = targets.filter(t => t.key !== rule.match && !rule.chain.includes(t.key));
      if (rule.chain.length < ROUTING_MAX_CHAIN && ruleRemaining.length > 0) {
        const ruleAdd = element('select', 'routing-select routing-rule-add-select');
        ruleAdd.setAttribute('aria-label', label('添加专属备选模型','Add fallback model for rule'));
        const ph = new Option(label('+ 添加备选…','+ Add fallback…'), '', true, true);
        ph.disabled = true;
        ruleAdd.append(ph, ...buildGroupedOptions(ruleRemaining));
        ruleAdd.value = '';
        ruleAdd.disabled = busy;
        ruleAdd.onchange = () => {
          const picked = ruleAdd.value;
          if (!picked) return;
          ruleAdd.value = '';
          updateRoutingDraft(next => {
            const wasEmpty = !hasFallbackTargets(next);
            const targetRule = next.fallbackRules[ruleIdx];
            if (targetRule && targetRule.chain.length < ROUTING_MAX_CHAIN && !targetRule.chain.includes(picked)) {
              targetRule.chain.push(picked);
              if (!next.fallbackEnabled && wasEmpty) next.fallbackEnabled = true;
            }
          });
        };
        targetsWrap.append(ruleAdd);
      }
      row.append(targetsWrap);
      return row;
    });
    rulesListEl.replaceChildren(...ruleNodes);
    const rulesCountEl = el('routingRulesCount');
    if (rulesCountEl) {
      rulesCountEl.textContent = r.fallbackRules.length > 0 ? String(r.fallbackRules.length) : '';
      hide(rulesCountEl, r.fallbackRules.length === 0);
    }
    const rulesDisclosure = el('routingRulesBlock');
    if (rulesDisclosure && r.fallbackRules.length > 0 && !rulesDisclosure.open) {
      rulesDisclosure.open = true;
    }

    const ruleAddSelect = el('routingRuleAddSelect');
    const usedMatches = new Set(r.fallbackRules.map(rule => rule.match));
    const availableMatches = targets.filter(t => !usedMatches.has(t.key));
    const rulesAtLimit = r.fallbackRules.length >= ROUTING_MAX_RULES;
    ruleAddSelect.setAttribute('aria-label', label('按主模型专属接力','Per-model fallback rules'));
    const rulePhText = rulesAtLimit
      ? label('已达规则上限（16 条）','Maximum 16 per-model rules reached')
      : availableMatches.length
        ? label('+ 选择主模型添加规则…','+ Add rule for a model…')
        : targets.length
          ? label('所有模型均已配置规则','All models already have rules')
          : label('暂无可选模型','No models available');
    const rulePh = new Option(rulePhText, '', true, true);
    rulePh.disabled = true;
    const ruleSelectNodes = [rulePh];
    if (!rulesAtLimit && availableMatches.length) ruleSelectNodes.push(...buildGroupedOptions(availableMatches));
    ruleAddSelect.replaceChildren(...ruleSelectNodes);
    ruleAddSelect.value = '';
    ruleAddSelect.disabled = busy || rulesAtLimit || !availableMatches.length;

    hide(el('routingFallbackWarn'), !(r.fallbackEnabled && !hasFallbackTargets(r)));

    el('routingSmartEnabled').checked = r.smartRoutingEnabled;
    el('routingSmartControls').classList.toggle('is-paused', !r.smartRoutingEnabled);
    const fillRouteSelect = (selectEl, selectedKey) => {
      const nodes = [new Option(label('保持当前模型','Keep current model'), ''), ...buildGroupedOptions(targets)];
      if (selectedKey && !targetMap.has(selectedKey)) {
        nodes.push(new Option(routingTargetLabel(selectedKey, targetMap), selectedKey));
      }
      selectEl.replaceChildren(...nodes);
      selectEl.value = selectedKey || '';
      selectEl.disabled = busy;
    };
    const routingTargetEfforts = key => {
      if (!key || key.startsWith('native:')) return [];
      if (key.startsWith('chatgpt:')) {
        const slug = key.slice(8);
        const reported = state?.modelEfforts?.[slug];
        return Array.isArray(reported) ? reported : ['low', 'medium', 'high'];
      }
      if (key.startsWith('custom:')) {
        const id = key.slice(7);
        for (const service of state?.customServices || []) {
          const found = (service.models || []).find(m => m.id === id);
          if (found) return Array.isArray(found.reasoningEfforts) ? found.reasoningEfforts : [];
        }
      }
      return [];
    };
    const effortOptionLabel = level => {
      switch (level) {
        case 'none': return label('关闭思考', 'No thinking');
        case 'minimal': return label('极低', 'Minimal');
        case 'low': return label('低', 'Low');
        case 'medium': return label('中', 'Medium');
        case 'high': return label('高', 'High');
        case 'xhigh': return label('超高', 'Extra high');
        case 'max': return label('极高', 'Max');
        case 'ultra': return label('极限', 'Ultra');
        default: return level;
      }
    };
    const fillEffortSelect = (selectEl, routeKey, selectedEffort) => {
      if (!selectEl) return;
      const levels = routingTargetEfforts(routeKey);
      if (!levels.length) {
        hide(selectEl, true);
        selectEl.replaceChildren();
        selectEl.value = '';
        return;
      }
      const effortText = lv => lv === 'none'
        ? effortOptionLabel(lv)
        : label('思考', 'Thinking') + (document.documentElement.lang?.startsWith('zh') ? '：' : ': ') + effortOptionLabel(lv);
      const nodes = [new Option(label('思考：默认', 'Effort: Default'), '')];
      for (const lv of levels) nodes.push(new Option(effortText(lv), lv));
      if (selectedEffort && !levels.includes(selectedEffort)) {
        nodes.push(new Option(effortText(selectedEffort), selectedEffort));
      }
      selectEl.replaceChildren(...nodes);
      selectEl.value = selectedEffort || '';
      selectEl.disabled = busy;
      hide(selectEl, false);
    };
    fillRouteSelect(el('routingResearchRoute'), r.researchRoute);
    fillRouteSelect(el('routingAuxiliaryRoute'), r.auxiliaryRoute);
    fillEffortSelect(el('routingResearchEffort'), r.researchRoute, r.researchEffort);
    fillEffortSelect(el('routingAuxiliaryEffort'), r.auxiliaryRoute, r.auxiliaryEffort);
    hide(el('routingSmartWarn'), !(r.smartRoutingEnabled && !r.researchRoute && !r.auxiliaryRoute));

    drawRoutingActivity(targetMap);

    const fb = el('routingFeedback');
    if (dirty) {
      fb.textContent = label('有未保存更改','Unsaved changes');
      fb.dataset.state = 'pending';
    } else if (routingSavedMode === 'immediate') {
      fb.textContent = label('调度设置已保存并即时生效','Routing settings saved and active immediately');
      fb.dataset.state = 'ok';
    } else if (routingSavedMode === 'restart') {
      fb.textContent = label('调度设置已保存。当前尚无运行中的外部模型，重启 Antigravity 后启用代理桥接生效。','Routing settings saved. Restart Antigravity to activate the bridge.');
      fb.dataset.state = 'ok';
    } else {
      fb.textContent = '';
      fb.dataset.state = '';
    }
    const showFooter = dirty || Boolean(routingSavedMode);
    hide(el('routingFooter'), !showFooter);
    hide(el('routingDiscard'), !dirty);
    hide(el('routingSave'), !dirty);
    el('routingDiscard').disabled = busy || !dirty;
    el('routingSave').disabled = busy || !dirty;
  }

  function formatCooldownRemaining(ms) {
    const secs = Math.max(1, Math.ceil(Number(ms || 0) / 1000));
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    if (mins > 0) return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
    return `${secs}s`;
  }
  function formatActivityTime(ms) {
    if (!ms) return '';
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return '';
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function safeEventModelLabel(key, rawLabel, targetMap) {
    if (key) return routingTargetLabel(key, targetMap);
    if (!rawLabel) return '';
    return privacy.checked ? label('自定义模型','Custom model') : rawLabel;
  }
  function drawRoutingActivity(targetMap) {
    const stats = state?.routingStats && typeof state.routingStats === 'object' ? state.routingStats : {};
    const fbCount = Number(stats.fallbackCount || 0);
    const srCount = Number(stats.smartRouteCount || 0);
    const cdSkipCount = Number(stats.cooldownSkipCount || 0);
    const cooldowns = Array.isArray(stats.cooldowns) ? stats.cooldowns : [];
    const recent = Array.isArray(stats.recent) ? stats.recent : [];

    const parts = [
      label('自动接力','Failovers') + ' ' + fbCount,
      label('子任务分流','Smart routes') + ' ' + srCount,
    ];
    if (cdSkipCount > 0) parts.push(label('冷却跳过','Cooldown skips') + ' ' + cdSkipCount);
    el('routingActivitySummary').textContent = parts.join(' · ');

    const clearAllBtn = el('routingClearCooldowns');
    hide(clearAllBtn, cooldowns.length === 0);
    clearAllBtn.disabled = busy;

    const cdWrap = el('routingCooldowns');
    const cdNodes = cooldowns.map(cd => {
      const pill = element('span', 'routing-cooldown-pill');
      pill.dataset.target = cd.key || cd.id || '';
      const modelText = safeEventModelLabel(cd.key, cd.label, targetMap);
      const text = [
        modelText,
        label('冷却中','Cooldown') + ' ' + formatCooldownRemaining(cd.remainingMs),
        cd.reason || '',
      ].filter(Boolean).join(' · ');
      const clearBtn = element('button', 'routing-cooldown-clear', label('解除','Clear'));
      clearBtn.type = 'button';
      clearBtn.disabled = busy;
      clearBtn.onclick = () => run('routing-clear-cooldowns', cd.id || cd.key || '');
      pill.append(element('bdi', '', text), clearBtn);
      return pill;
    });
    cdWrap.replaceChildren(...cdNodes);
    hide(cdWrap, cdNodes.length === 0);

    const recentList = el('routingRecentList');
    const groupedRecent = [];
    for (const ev of recent) {
      if (!ev || typeof ev !== 'object') continue;
      const fromText = safeEventModelLabel(ev.fromKey, ev.fromLabel, targetMap);
      const toText = safeEventModelLabel(ev.toKey, ev.toLabel, targetMap);
      const reasonText = ev.type !== 'smart-route' ? (ev.reason || '') : '';
      const sig = [ev.type || 'smart-route', ev.subtask || '', fromText, toText, reasonText].join('\u0000');
      const evCount = Math.max(1, Number(ev.count || 1));
      const evFirst = Number(ev.firstTime || ev.time || 0);
      const evLast = Number(ev.time || 0);
      const prev = groupedRecent[groupedRecent.length - 1];
      if (prev && prev.sig === sig) {
        prev.count += evCount;
        if (evFirst && (!prev.firstTime || evFirst < prev.firstTime)) prev.firstTime = evFirst;
        if (evLast > prev.lastTime) prev.lastTime = evLast;
      } else {
        groupedRecent.push({
          sig,
          ev,
          fromText,
          toText,
          reasonText,
          count: evCount,
          firstTime: evFirst,
          lastTime: evLast,
        });
      }
    }
    const recentNodes = groupedRecent.slice(0, 8).map(group => {
      const { ev, fromText, toText, reasonText, count, firstTime, lastTime } = group;
      const li = element('li', 'routing-recent-item');
      const tagText = ev.type === 'cooldown-skip'
        ? label('冷却跳过','Cooldown skip')
        : ev.type === 'fallback'
          ? label('自动接力','Failover')
          : ev.subtask === 'research'
            ? label('Research 分流','Research route')
            : ev.subtask === 'auxiliary'
              ? label('后台辅助分流','Helper route')
              : label('智能分流','Smart route');
      const tag = element('span', 'routing-recent-tag', tagText);
      tag.dataset.type = ev.type || 'smart-route';
      const arrow = fromText && toText ? `${fromText} → ${toText}` : toText || fromText;
      const startLabel = formatActivityTime(firstTime);
      const endLabel = formatActivityTime(lastTime);
      const timeText = startLabel && endLabel && startLabel !== endLabel ? `${startLabel}–${endLabel}` : (endLabel || startLabel);
      li.append(
        element('span', 'routing-recent-time', timeText),
        tag,
        element('bdi', 'routing-recent-detail', arrow),
      );
      if (reasonText) {
        li.append(element('span', 'routing-recent-reason', reasonText));
      }
      if (count > 1) {
        li.append(element('span', 'routing-recent-count', '×' + count));
      }
      return li;
    });
    recentList.replaceChildren(...recentNodes);
    const hasActivity = recentNodes.length > 0 || cdNodes.length > 0;
    hide(el('routingRecentEmpty'), hasActivity);
    hide(el('routingActivityBody'), !hasActivity);
    el('routingActivityGroup')?.classList.toggle('is-compact', !hasActivity);
    if (!hasActivity && fbCount === 0 && srCount === 0 && cdSkipCount === 0) {
      el('routingActivitySummary').textContent = label('本次运行尚未触发接力或分流','No failover or smart routing events yet');
    }
  }

  function editService(service) {
    editingService = service;
    localScanSeq++;
    scanningLocal = false;
    localScanAttempted = false;
    localScanError = '';
    detectedLocalList = [];
    selectedLocalId = '';
    el('serviceTitle').textContent = service ? label('编辑服务','Edit service') : label('添加服务','Add service');
    el('serviceName').value = service?.name || '';
    el('serviceUrl').value = service?.baseUrl || ''; el('serviceUrl').disabled = !!service;
    el('serviceProtocol').value = service?.protocol || 'chat'; el('serviceProtocol').disabled = !!service;
    el('serviceKey').value = '';
    el('serviceKey').placeholder = service?.hasKey ? label('留空保留已有密钥','Leave blank to keep the key') : label('免鉴权服务可留空','Optional for services without authentication');
    renderServicePresets('');
    renderLocalDetected();
    el('serviceDialog').showModal(); el('serviceName').focus();
  }
  el('addService').onclick = () => editService();
  el('scanLocalServices').onclick = () => { editService(); detectLocalServices(); };
  el('serviceDetectLocal').onclick = detectLocalServices;
  el('serviceCancel').onclick = () => el('serviceDialog').close();
  el('serviceDialog').onclose = () => { el('serviceKey').value = ''; localScanSeq++; scanningLocal = false; };
  el('serviceForm').onsubmit = e => {
    e.preventDefault();
    const key = el('serviceKey').value, id = editingService?.id;
    const input = {id,name:el('serviceName').value,baseUrl:el('serviceUrl').value,protocol:el('serviceProtocol').value,key:key || (id ? undefined : '')};
    el('serviceDialog').close(); run('service-save',JSON.stringify(input));
  };

  function controls() {
    const st = status(), enabled = !!st?.AccountModels, supported = st?.AccountModelsSupported !== false;
    const fields = el('modelFields');
    hide(fields, !online());
    fields.disabled = busy || !online();
    hide(el('modelGateWrap'), !!online());
    hide(el('modelGate'), !!online());
    const googleRecovery = state?.googleRecovery;
    hide(el('googleRecovery'), !googleRecovery);
    if (googleRecovery) {
      const sameAccount = !!googleRecovery.adding && !!state.canCancelGoogleAdd;
      const showResume = !!googleRecovery.resume;
      const showRollback = googleRecovery.restoring || (!googleRecovery.awaitingExit && !sameAccount);
      const showAbandon = !!googleRecovery.awaitingExit || (googleRecovery.adding ? sameAccount : state.googleIdentityState === 'signed-in');
      hide(el('googleResume'), !showResume);
      hide(el('googleRollback'), !showRollback);
      hide(el('googleAbandon'), !showAbandon);
      el('googleAbandon').textContent = googleRecovery.adding ? label('取消添加','Cancel add') : label('取消','Cancel');
      el('googleRecoveryMessage').textContent = googleRecovery.restoring
        ? errorText({key:'google_identity_pending'})
        : googleRecovery.awaitingExit
        ? label('请先退出 Antigravity，再点击「重试并重启」。','Quit Antigravity, then click Retry and restart.')
        : googleRecovery.adding
          ? (sameAccount
            ? label('Antigravity 当前登录的是原账号。请改用其他 Google 账号登录，或取消本次添加。','Antigravity is signed in to your previous account. Sign in to a different Google account, or cancel adding.')
            : state?.offline
              ? label('Antigravity 未运行。点击「重试并重启」打开后继续登录新账号，或恢复原账号。','Antigravity is not running. Click Retry and restart to open it and sign in to a new account, or restore the previous account.')
              : label('正在添加 Google 账号：请在 Antigravity 中登录新账号，登录完成后将自动保存。','Adding a Google account: sign in to a new account in Antigravity and it will be saved automatically.'))
          : (state?.offline
            ? label('Google 账号切换尚未完成，且 Antigravity 未运行。点击「重试并重启」继续，或恢复原账号。','Google account switch did not finish and Antigravity is not running. Click Retry and restart to continue, or restore the previous account.')
            : label('上次 Google 账号切换尚未完成。点击「重试并重启」继续，或恢复原账号。','The previous Google account switch did not finish. Click Retry and restart to continue, or restore the previous account.'));
    }
    for (const id of ['googleResume','googleRollback','googleAbandon']) el(id).disabled = busy;
    hide(el('managerMenu'), !enabled);
    const refreshBtn = el('modelRefresh');
    const refreshText = mode === 'google' ? label('刷新全部额度','Refresh all quotas') : label('刷新状态','Refresh');
    refreshBtn.querySelector('span').textContent = refreshBtn.title = refreshText;
    hide(refreshBtn, !enabled);
    hide(el('modelEnable'), (enabled && !needsUpdate()) || !supported);
    el('modelEnable').textContent = needsUpdate() ? label('重新应用','Reapply') : label('为此安装启用','Enable on this installation');
    hide(el('modelLaunch'), !enabled || !state?.offline || !!googleRecovery);
    const unsupported = !!st && !enabled && !supported;
    hide(el('gateDetail'), !unsupported);
    el('gateDetail').textContent = unsupported
      ? label('账号切换与第三方模型需等待 Regravity 适配此 Antigravity 版本，界面翻译与其他增强功能不受影响。',
        'Account switching and external models need a Regravity update to support this Antigravity build. Translations and other features still work.')
      : '';
    const gatePending = el('gatePendingNote');
    if (gatePending) {
      const showPending = !!st && !enabled && supported && Boolean(hasPendingSetup?.());
      hide(gatePending, !showPending);
      gatePending.textContent = showPending
        ? label('将与待应用的语言和功能增强一并生效，仅重启一次 Antigravity。',
          'Will apply together with your pending language and feature changes in a single restart.')
        : '';
    }
    hide(el('modelCheckUpdate'), !unsupported);
    el('modelsTitle').textContent = mode === 'google'
      ? label('Google 账号','Google accounts')
      : mode === 'routing'
        ? label('模型调度','Model routing')
        : label('供应商和模型','Providers and models');
    el('gateMessage').textContent = !st ? label('未检测到 Antigravity 安装位置','Antigravity installation not found')
      : !enabled ? (supported
        ? (mode === 'google'
          ? label('启用后即可在这里保存和切换 Google 账号。','Enable to save and switch Google accounts here.')
          : mode === 'routing'
            ? label('启用后即可在这里配置故障接力与子任务路由。','Enable to configure failover and smart routing here.')
            : label('启用后即可在这里管理供应商和模型。','Enable to manage providers and models here.'))
        : label('当前 Antigravity 版本暂不支持此功能。','This Antigravity version is not supported by this feature.'))
      : needsUpdate() ? label('重新应用设置以更新供应商和模型功能。','Reapply settings to update providers and models.')
      : state?.offline ? label('打开所选安装的 Antigravity 后即可管理账号。','Open the selected Antigravity installation to manage accounts.')
      : label('正在连接 Antigravity…','Connecting to Antigravity…');
    for (const id of ['modelEnable','modelDisable','modelRefresh','modelLaunch','modelCheckUpdate','btnChangePath']) el(id).disabled = busy;
    el('modelList').disabled = busy || !state?.sharing;
    syncChoice();
  }
  function render(value) {
    if (!value) { providerChanges.clear(); serviceTestRuns.clear(); customExecutorDraft = null; routingDraft = null; routingSavedMode = ''; el('serviceCatalogues').replaceChildren(); }
    else if (!value.offline && !value.customError && Array.isArray(value.disabledProviders)) {
      const providers = new Set(['chatgpt',...value.customServices.map(service => service.id)]);
      for (const id of serviceTestRuns.keys()) {
        if (!providers.has(id)) serviceTestRuns.delete(id);
      }
      if (customDraft) {
        for (const service of state?.customServices || []) {
          if (!providers.has(service.id)) for (const model of service.models) customDraft.delete(model.id);
        }
      }
      if (!value.customServices.length) customExecutorDraft = null;
      for (const id of providerChanges.keys()) {
        if (!providers.has(id)) providerChanges.delete(id);
      }
    }
    if (!value || state?.accounts?.find(a => a.active)?.id !== value?.accounts?.find(a => a.active)?.id) {
      draft = null; executorDraft = null;
    }
    state = value;
    if (value) watchGoogleAdd(status()?.AppDir, value.googleRecovery);
    if (online()) { drawAccounts(); drawModels(); }
    else updateRoutingNavBadge();
    controls();
  }
  let googleRead = 0, googleAddWatch, providerSyncWatch;
  function watchProviderSync(dir) {
    if (!dir || !hasProviderOutOfSync()) {
      providerSyncWatch = null;
      return;
    }
    if (providerSyncWatch?.dir === dir) return;
    const watch = {dir, remaining: 10};
    providerSyncWatch = watch;
    const poll = async () => {
      if (watch !== providerSyncWatch || watch.remaining <= 0) {
        if (watch === providerSyncWatch) providerSyncWatch = null;
        return;
      }
      watch.remaining--;
      if (busy || !visible() || status()?.AppDir !== dir || el('removeDialog').open) {
        if (watch === providerSyncWatch && watch.remaining > 0) setTimeout(poll, 1000);
        else if (watch === providerSyncWatch) providerSyncWatch = null;
        return;
      }
      const ticket = epoch;
      try {
        const latest = await backend().ModelAccountAction(dir, 'status', '');
        if (watch !== providerSyncWatch || ticket !== epoch || busy || status()?.AppDir !== dir) return;
        if (!latest.offline && visible()) render(latest);
        if (!hasProviderOutOfSync()) {
          providerSyncWatch = null;
          return;
        }
      } catch {}
      if (watch === providerSyncWatch && watch.remaining > 0) setTimeout(poll, 1000);
      else if (watch === providerSyncWatch) providerSyncWatch = null;
    };
    setTimeout(poll, 1000);
  }
  function watchGoogleAdd(dir, recovery) {
    if (!recovery?.adding || !recovery.applied || recovery.awaitingExit || recovery.restoring) {
      if (googleAddWatch?.dir === dir) googleAddWatch = null;
      return;
    }
    if (!dir || googleAddWatch?.dir === dir) return;
    googleAddWatch = {dir};
    const watch = googleAddWatch;
    setTimeout(() => refreshGoogleAccount(watch), 1000);
  }

  async function refreshGoogleAccount(watch) {
    if (watch && watch !== googleAddWatch) return;
    const dir = status()?.AppDir;
    if (watch && watch.dir !== dir) {
      googleAddWatch = null;
      return;
    }
    try {
      if (busy || !dir || el('removeDialog').open || (!watch && (!visible() || !online()))) return;
      const read = ++googleRead, ticket = epoch;
      const valid = () => ticket === epoch && read === googleRead && !busy && status()?.AppDir === dir;
      let latest = await backend().ModelAccountAction(dir, 'status', '');
      if (!valid()) return;

      let savedEmail = '';
      if (watch && latest.googleRecovery?.ready) {
        const candidate = latest.google?.find(account => account.active)?.identity?.email || '';
        const lower = candidate.toLowerCase();
        try {
          latest = await backend().ModelAccountAction(dir, 'google-complete-add', '');
          if (lower && !latest.googleRecovery?.adding && latest.google?.some(account =>
            account.active && account.saved && account.identity?.email?.toLowerCase() === lower)) {
            savedEmail = candidate;
          }
        } catch (error) {
          if (valid() && visible()) notice(errorText(error), 'error', hiddenDetails());
        }
        if (!valid()) return;
      }
      watchGoogleAdd(dir, latest.googleRecovery);
      if (!visible()) return;
      if ((!online() || latest.offline) && watch) render(latest);
      else if (online() && !latest.offline && latest.google) {
        const runtimeChanged = !!savedEmail ||
          latest.instanceId !== state.instanceId ||
          latest.runningExecutor !== state.runningExecutor ||
          latest.runningCustomExecutor !== state.runningCustomExecutor ||
          JSON.stringify(latest.runningModels) !== JSON.stringify(state.runningModels);
        if (runtimeChanged) {
          render(latest);
        } else {
          state.google = latest.google;
          state.googleAccountManagement = latest.googleAccountManagement;
          state.googleIdentityState = latest.googleIdentityState;
          state.canSaveGoogleAccount = latest.canSaveGoogleAccount;
          state.canCancelGoogleAdd = latest.canCancelGoogleAdd;
          state.googleRecovery = latest.googleRecovery;
          drawGoogleAccounts();
          controls();
        }
        if (savedEmail) watchProviderSync(dir);
      }
      if (savedEmail) {
        const savedText = label('已保存 Google 账号','Google account saved');
        notice(savedText + ' · ' + savedEmail, '', savedText);
      }
    } catch { /* A temporary connection failure is retried during the pending add. */ }
    finally {
      if (watch && watch === googleAddWatch) setTimeout(() => refreshGoogleAccount(watch), 1000);
    }
  }
  window.addEventListener('focus', () => refreshGoogleAccount());

  async function run(action, value = '', force = false) {
    if (busy || !status() || !visible()) return;
    const dir = status().AppDir, ticket = ++epoch;
    const valid = () => ticket === epoch && visible() && status()?.AppDir === dir;
    const call = (name, arg = '') => backend().ModelAccountAction(dir, name, arg);
    let stage = action;
    const changingFeature = action === 'enable' || action === 'disable';
    const chatAuth = ['add','login'].includes(action);
    const googleAction = action.startsWith('google-');
    const applying = action === 'select-models';
    const activatingBridge = action === 'routing-restart';
    const copied = label('登录链接已复制。请粘贴到本机要使用的浏览器中完成登录。','Link copied. Paste it into your preferred browser on this computer to sign in.');
    let poll, checking = false, cancelled = false;
    busy = true;
    el('managerMenu').open = false;
    controls();
    const removedGoogleEmail = action === 'google-remove'
      ? (state?.google?.find(account => account.id === value)?.identity?.email || '')
      : '';
    if (action === 'list') notice(label('正在获取订阅模型…','Fetching subscription models…'));
    else if (chatAuth) notice(label('正在准备登录链接…','Preparing sign-in link…'));
    else if (action === 'google-add') notice(label('正在保存当前账号并重启 Antigravity…','Saving current account and restarting Antigravity…'));
    else if (action === 'google-switch') notice(label('正在切换 Google 账号并重启 Antigravity…','Switching Google account and restarting Antigravity…'));
    else if (action === 'google-rollback') notice(label('正在恢复原 Google 账号并重启 Antigravity…','Restoring previous Google account and restarting Antigravity…'));
    else if (action === 'google-resume') notice(label('正在继续并重启 Antigravity…','Retrying and restarting Antigravity…'));
    else if (action === 'google-capture') notice(label('正在保存当前 Google 账号…','Saving current Google account…'));
    else if (action === 'google-remove') notice(label('正在移除 Google 账号…','Removing Google account…'));
    else if (action === 'google-abandon') notice(label('正在取消…','Canceling…'));
    else if (activatingBridge) notice(label('正在重启 Antigravity 以启用调度桥接…','Restarting Antigravity to activate the routing bridge…'));
    else if (action !== 'status') notice(label('正在应用设置…','Applying settings…'));
    else notice();
    try {
      if (changingFeature) {
        if (action === 'enable' && hasPendingSetup?.() && typeof applyWithModels === 'function') {
          await applyWithModels(true, force);
        } else {
          await backend().SetAccountModels(dir, action === 'enable', force);
        }
        await refresh();
      }
      if (!valid()) return;
      if (!status().AccountModels) { render(null); notice(); return; }
      if (action === 'launch') await backend().LaunchAntigravity();
      if (chatAuth) {
        hide(el('cancelLogin'), false);
        el('cancelLogin').onclick = async () => {
          cancelled = true;
          try { await call('cancel-login'); }
          catch (error) { cancelled = false; if (valid()) notice(errorText(error), 'error', hiddenDetails()); }
        };
        poll = setInterval(async () => {
          if (!valid() || checking) return;
          checking = true;
          try {
            const {chatDelivery} = await call('status', 'delivery');
            if (valid() && poll && chatDelivery === 'copied') notice(copied);
            if (valid() && poll && chatDelivery === 'opened') notice(label('请在浏览器完成 ChatGPT 授权。','Complete ChatGPT authorization in your browser.'));
          } catch {} finally { checking = false; }
        }, 700);
      }
      const read = changingFeature || action === 'launch' || action === 'status';
      let result = await call(read ? 'status' : action, value);
      clearInterval(poll); poll = null;
      hide(el('cancelLogin'), true);
      if (!valid()) return;
      if (!read && !googleAction && result.offline) throw Error(label('请打开 Antigravity 后重试。','Open Antigravity and try again.'));
      let message = '', privateDetail = '';
      if (result.tested) {
        message = label('聊天通过','Chat passed') + ' · ' + (result.tested.tools ? label('工具调用通过','Tool round trip passed') : label('工具调用失败','Tool test failed'));
        if (!result.tested.tools) {
          const {diagnostic, detail} = result.tested;
          privateDetail = diagnostic ? errorText(diagnostic) : detail;
        }
      }
      if (result.authorized) {
        render(result);
        const account = result.authorized;
        message = label('登录成功','Signed in successfully');
        privateDetail = accountName(account);
        if (account.active && account.sharing && !result.disabledProviders.includes('chatgpt') && !result.available.length) {
          notice(label('登录成功，正在获取订阅模型…','Signed in. Fetching subscription models…'));
          stage = 'list';
          result = await call('list');
        }
      }
      if (applying || activatingBridge || ['launch','enable'].includes(action)) {
        const restarting = applying || activatingBridge;
        const {instanceId, target} = result;
        let confirmed = false;
        for (let i = 0; i < 20 && valid(); i++) {
          result = await call('status', restarting ? 'delivery' : '');
          const newProfile = target && result.instanceId && result.instanceId !== instanceId;
          if (applying && newProfile && result.catalogueError) throw Error(errorText(result.catalogueDiagnostic || result.catalogueError));
          confirmed = !result.offline && (!restarting || (newProfile && result.serviceReady &&
            (!activatingBridge || result.bridgeReady !== false) &&
            result.runningExecutor === target.executor && result.runningCustomExecutor === target.customExecutor &&
            JSON.stringify(result.runningModels) === JSON.stringify(target.models)));
          if (confirmed && (!activatingBridge || (Array.isArray(result.nativeModels) && result.nativeModels.length > 0) || i >= 8)) break;
          await wait(500);
        }
        if (valid() && restarting && !confirmed) throw Error(label('设置已保存，尚未确认新进程已载入。请重启 Antigravity 后刷新状态。',
          'Settings saved. The new instance has not confirmed them. Restart Antigravity and refresh status.'));

      }
      if (!valid()) return;
      if (['switch','logout','select-models'].includes(action)) {
        draft = null; el('modelFilter').value = '';
        if (applying) { customDraft = null; executorDraft = null; customExecutorDraft = null; providerChanges.clear(); }
      }
      if (applying && result.sharing && !result.disabledProviders.includes('chatgpt') && !result.available.length) {
        render(result);
        stage = 'list';
        result = await call('list');
        if (!valid()) return;
      }
      if (activatingBridge) {
        routingSavedMode = '';
        message = label('调度桥接已启用','Routing bridge active');
      }
      if (action === 'routing-save') {
        routingDraft = null;
        const bridgeActive = typeof result.bridgeReady === 'boolean'
          ? result.bridgeReady
          : (Array.isArray(result.runningModels) && result.runningModels.length > 0);
        routingSavedMode = bridgeActive ? 'immediate' : 'restart';
        message = bridgeActive
          ? label('调度设置已保存并即时生效','Routing settings saved and active immediately')
          : label('调度设置已保存。当前尚无运行中的外部模型，重启 Antigravity 后启用代理桥接生效。','Routing settings saved. Restart Antigravity to activate the bridge.');
      }
      const added = action === 'service-save' && !editingService &&
        result.customServices?.find(service => !state.customServices.some(old => old.id === service.id));
      render(result);
      if (added) {
        const addedCard = serviceCard(added.id);
        if (addedCard) {
          addedCard.querySelector('details').open = true;
          addedCard.scrollIntoView({block:'nearest'});
        }
      }
      if (action === 'service-model') {
        const {id,model} = JSON.parse(value);
        const input = serviceCard(id)?.querySelector('.service-manual input');
        if (input && input.value === model) input.value = '';
      }
      if (['google-switch','google-resume','google-rollback'].includes(action) && !result.googleRecovery) {
        watchProviderSync(dir);
      }
      const activeGoogleEmail = result.google?.find(account => account.active)?.identity?.email || '';
      if ((action === 'google-add' || action === 'google-resume') && result.googleRecovery?.adding) {
        message = label('请在 Antigravity 中登录新账号，登录完成后将自动保存。','Sign in to a new account in Antigravity. It will be saved automatically.');
      } else if (action === 'google-add' || action === 'google-capture') {
        message = label('已保存 Google 账号','Google account saved');
        privateDetail = activeGoogleEmail;
      } else if (action === 'google-switch' || action === 'google-resume') {
        message = label('已切换 Google 账号','Google account switched');
        privateDetail = activeGoogleEmail;
      } else if (action === 'google-rollback') {
        message = label('已恢复原 Google 账号','Restored previous Google account');
        privateDetail = activeGoogleEmail;
      } else if (action === 'google-remove') {
        message = label('已移除 Google 账号','Google account removed');
        privateDetail = removedGoogleEmail;
      } else if (action === 'google-abandon') {
        message = label('已取消操作','Operation canceled');
      } else if (action === 'status' && result.googleRecovery?.adding && !result.googleRecovery?.awaitingExit && !result.offline) {
        message = label('请在 Antigravity 中登录新账号，登录完成后将自动保存。','Sign in to a new account in Antigravity. It will be saved automatically.');
      }
      if (!result.offline && applying) message = label('已应用模型','Models applied') + ' · ' + result.runningModels.length;
      const warning = [result.warningDiagnostic || result.warning, googleAction ? '' : (result.catalogueDiagnostic || result.catalogueError)].filter(Boolean).map(errorText).join(' · ');
      notice([message, privateDetail, warning].filter(Boolean).join(' · '), '',
        [message, warning && hiddenDetails()].filter(Boolean).join(' · '));
    } catch (error) {
      if (!valid()) return;
      if (changingFeature) showOperationError(label('应用失败','Could not apply settings'), error, force ? null : () => run(action, '', true), privacy.checked ? hiddenDetails() : undefined);
      else {
        try { const current = await call('status'); if (valid()) render(current); } catch {}
      }
      if (valid() && cancelled) notice(label('已取消登录。','Sign-in canceled.'));
      else if (valid()) {
        const prefix = stage === 'list' ? label('获取模型失败','Could not fetch models') + ' · ' : '';
        const message = errorText(error);
        const requiresExit = googleAction && state?.googleRecovery?.awaitingExit;
        notice(prefix + message, 'error', requiresExit ? errorText({key:'google_exit_manually'}) : prefix + hiddenDetails());
      }
    } finally {
      clearInterval(poll); poll = null;
      if (ticket === epoch) { hide(el('cancelLogin'), true); busy = false; controls(); }
    }
  }

  function installationDetail() {
    const st = status();
    const badge = el('accountsDetail');
    badge.textContent = st ? (st.AccountModels ? label('已开启','On') : label('未启用','Off')) : '';
    badge.dataset.state = st?.AccountModels ? 'on' : 'off';
    updateRoutingNavBadge();
  }
  function providersDirty() {
    return computeDraftState().draftChanged ||
      [...el('serviceCatalogues').querySelectorAll('.service-manual input')].some(input => input.value.trim());
  }
  function syncPendingDots() {
    hide(el('modelsPendingDot'), !online() || !providersDirty());
    hide(el('routingPendingDot'), !online() || !routingDirty());
  }
  function pendingPages() {
    const pages = [];
    if (providersDirty()) pages.push(el('openModels').querySelector('.nav-label').textContent);
    if (routingDirty()) pages.push(el('navRouting').querySelector('.nav-label').textContent);
    return pages;
  }
  function toggle(open, nextMode = 'providers') {
    const wasVisible = visible();
    if (open && wasVisible) {
      if (mode === nextMode) return;
      mode = nextMode;
      panel.dataset.mode = mode;
      el('openModels').setAttribute('aria-expanded', String(mode === 'providers'));
      el('navGoogle').setAttribute('aria-expanded', String(mode === 'google'));
      el('navRouting').setAttribute('aria-expanded', String(mode === 'routing'));
      if (mode === 'google') {
        refreshGoogleAccount();
        if (online() && googleManaged()) drawGoogleAccounts();
      }
      controls();
      panel.querySelector('.manager-scroll').scrollTop = 0;
      el('modelsTitle').focus();
      return;
    }
    providerChanges.clear();
    customDraft = null; executorDraft = null; customExecutorDraft = null; routingDraft = null; routingSavedMode = '';
    epoch++; busy = false; state = null; draft = null;
    el('serviceCatalogues').replaceChildren();
    subscriptionDetailsTouched = false;
    el('subscriptionModels').open = false;
    panel.querySelector('.manager-scroll').scrollTop = 0;
    mode = open ? nextMode : mode;
    panel.dataset.mode = mode;
    el('cancelLogin').disabled = false;
    hide(el('cancelLogin'), true);
    el('modelFilter').value = '';
    el('managerMenu').open = false;
    hide(panel, !open);
    if (!open) syncPendingDots();
    panel.closest('.window-container').classList.toggle('managing-models', open);
    el('openModels').setAttribute('aria-expanded', String(open && mode === 'providers'));
    el('navGoogle').setAttribute('aria-expanded', String(open && mode === 'google'));
    el('navRouting').setAttribute('aria-expanded', String(open && mode === 'routing'));
    onToggle?.(open);
    if (open) {
      notice(); controls(); el('modelsTitle').focus();
      refresh().then(() => { if (visible() && !busy && status()) run('status'); });
    } else {
      el('btnChangePath').disabled = false;
    }
  }

  for (const [id, action] of [['modelEnable','enable'], ['modelDisable','disable'], ['modelLaunch','launch'],
    ['modelList','list']]) el(id).onclick = () => run(action);
  el('modelCheckUpdate').onclick = () => {
    el('navSettings')?.click();
    el('btnCheckUpdate')?.click();
  };
  el('modelRefresh').onclick = () => {
    run('status').then(() => {
      if (mode === 'google' && visible() && online() && googleManaged()) loadGoogleQuotas('', true);
    });
  };
  function chooseLogin(action) {
    loginAction = action;
    el('loginTitle').textContent = action === 'login' ? label('重新授权','Reauthorize') : label('添加 ChatGPT 账号','Add ChatGPT account');
    el('loginDialog').showModal();
    el('openLoginBrowser').focus();
  }
  el('googleCreate').onclick = () => run('google-capture');
  el('googleAdd').onclick = () => confirmAccount('google-add', '',
    label('添加 Google 账号','Add Google account'),
    label('Antigravity 将重启以登录新账号。当前账号会先自动保存，所有 Google 账号共用本地项目和对话记录。',
      'Antigravity will restart to sign in to a new account. Your current account will be saved first, and all Google accounts use the same local projects and conversation history.'),
    label('添加并重启','Add and restart'));
  el('googleResume').onclick = () => run('google-resume');
  el('googleRollback').onclick = () => run('google-rollback');
  el('googleAbandon').onclick = () => run('google-abandon');
  el('chatAdd').onclick = () => chooseLogin('add');
  el('loginForm').onsubmit = event => {
    event.preventDefault();
    const mode = event.submitter?.value || 'browser';
    el('loginDialog').close();
    run(loginAction, mode);
  };
  el('loginCancel').onclick = () => el('loginDialog').close();
  el('removeConfirm').onclick = () => { el('removeDialog').close(); confirmAction(); };
  el('removeCancel').onclick = () => el('removeDialog').close();
  el('subscriptionModels').querySelector('summary').onclick = () => { subscriptionDetailsTouched = true; };
  el('modelFilter').oninput = drawSubscriptionModels;
  el('modelFilter').onkeydown = event => {
    if (event.key === 'Escape' && el('modelFilter').value) {
      event.preventDefault(); el('modelFilter').value = ''; drawSubscriptionModels();
    }
  };
  el('executor').onchange = () => { executorDraft = el('executor').checked; syncChoice(); };
  el('customExecutor').onchange = () => { customExecutorDraft = el('customExecutor').checked; syncChoice(); };
  el('routingFallbackEnabled').onchange = () => updateRoutingDraft(r => { r.fallbackEnabled = el('routingFallbackEnabled').checked; });
  el('routingRotateChatGPT').onchange = () => updateRoutingDraft(r => {
    const next = el('routingRotateChatGPT').checked;
    const wasEmpty = !hasFallbackTargets(r);
    r.rotateChatGPTAccounts = next;
    if (next && !r.fallbackEnabled && wasEmpty) r.fallbackEnabled = true;
  });
  el('routingFallbackSelect').onchange = () => {
    const key = el('routingFallbackSelect').value;
    if (!key) return;
    el('routingFallbackSelect').value = '';
    updateRoutingDraft(r => {
      const wasEmpty = !hasFallbackTargets(r);
      if (r.fallbackChain.length < ROUTING_MAX_CHAIN && !r.fallbackChain.includes(key)) {
        r.fallbackChain.push(key);
        if (!r.fallbackEnabled && wasEmpty) r.fallbackEnabled = true;
      }
    });
  };
  el('routingRuleAddSelect').onchange = () => {
    const match = el('routingRuleAddSelect').value;
    if (!match) return;
    el('routingRuleAddSelect').value = '';
    updateRoutingDraft(r => {
      if (r.fallbackRules.length < ROUTING_MAX_RULES && !r.fallbackRules.some(rule => rule.match === match)) {
        r.fallbackRules.push({ match, chain: [] });
      }
    });
  };
  el('routingClearCooldowns').onclick = () => run('routing-clear-cooldowns', '');
  el('routingNativeReapply').onclick = () => run('enable');
  el('routingActivateBridge').onclick = () => run('routing-restart');
  el('routingSmartEnabled').onchange = () => updateRoutingDraft(r => { r.smartRoutingEnabled = el('routingSmartEnabled').checked; });
  el('routingResearchRoute').onchange = () => updateRoutingDraft(r => {
    const wasEmpty = !r.researchRoute && !r.auxiliaryRoute;
    const prev = r.researchRoute;
    r.researchRoute = el('routingResearchRoute').value;
    if (r.researchRoute !== prev) r.researchEffort = '';
    if (r.researchRoute && !r.smartRoutingEnabled && wasEmpty) r.smartRoutingEnabled = true;
  });
  el('routingResearchEffort').onchange = () => updateRoutingDraft(r => {
    r.researchEffort = el('routingResearchEffort').value;
  });
  el('routingAuxiliaryRoute').onchange = () => updateRoutingDraft(r => {
    const wasEmpty = !r.researchRoute && !r.auxiliaryRoute;
    const prev = r.auxiliaryRoute;
    r.auxiliaryRoute = el('routingAuxiliaryRoute').value;
    if (r.auxiliaryRoute !== prev) r.auxiliaryEffort = '';
    if (r.auxiliaryRoute && !r.smartRoutingEnabled && wasEmpty) r.smartRoutingEnabled = true;
  });
  el('routingAuxiliaryEffort').onchange = () => updateRoutingDraft(r => {
    r.auxiliaryEffort = el('routingAuxiliaryEffort').value;
  });
  el('routingDiscard').onclick = () => { routingDraft = null; routingSavedMode = ''; drawRouting(); };
  el('routingSave').onclick = () => run('routing-save', JSON.stringify(normalizeRouting(currentRouting())));
  el('modelDiscard').onclick = () => {
    draft = null; customDraft = null; executorDraft = null; customExecutorDraft = null; providerChanges.clear();
    render(state); notice();
  };
  el('modelSave').onclick = () => run('select-models', JSON.stringify({models:[...(draft || state.selectedModels)], custom:state.customError ? undefined : [...(customDraft || state.selectedCustom)], executor:el('executor').checked, customExecutor:state.customError || typeof state.customExecutor !== 'boolean' ? undefined : el('customExecutor').checked, providerChanges:Object.fromEntries(providerChanges)}));
  return {
    toggle,
    pendingPages,
    statusChanged(st) {
      const changed = installation !== st?.AppDir;
      installation = st?.AppDir;
      installationDetail();
      if (visible() && changed) {
        routingActiveKnown = false;
        routingBridgePendingKnown = false;
        providerChanges.clear();
        customDraft = null;
        routingDraft = null;
        routingSavedMode = '';
        epoch++; busy = false; draft = null; el('modelFilter').value = '';
        render(null); run('status');
      }
    },
    pendingSetupChanged() {
      if (visible()) controls();
    },
    languageChanged() {
      installationDetail();
      el('managerMenu').querySelector('summary').setAttribute('aria-label', label('更多操作','More actions'));
      if (visible()) render(state);
      if (el('serviceDialog').open) renderLocalDetected();
    }
  };
}
