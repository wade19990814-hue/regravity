// On-demand network diagnostics panel — first-principles 2-card layout.
'use strict';
function createNetcheckPanel({ backend, label, copyText, isPrivacyOn, errorText }) {
  const modeGroup = document.getElementById('netcheckModeGroup');
  const btnRun = document.getElementById('netcheckRun');
  const btnCopyReport = document.getElementById('netcheckCopyReport');
  const verdictDot = document.getElementById('netcheckVerdictDot');
  const verdictText = document.getElementById('netcheckVerdictText');
  const metaItems = document.getElementById('netcheckMetaItems');
  const btnProxyToggle = document.getElementById('netcheckProxyToggle');
  const proxyDrawer = document.getElementById('netcheckProxyDrawer');
  const proxyModeGroup = document.getElementById('netcheckProxyMode');
  const proxyInput = document.getElementById('netcheckProxyInput');
  const btnRefreshEnv = document.getElementById('netcheckRefreshEnv');
  const warningsBox = document.getElementById('netcheckWarnings');
  const servicesCard = document.getElementById('netcheckServicesCard');
  const groupsBox = document.getElementById('netcheckGroups');
  const footerMeta = document.getElementById('netcheckFooterMeta');
  const footerText = document.getElementById('netcheckFooterText');
  const statusLine = document.getElementById('netcheckStatus');

  const btnSpeedStart = document.getElementById('netcheckSpeedStart');
  const btnSpeedStop = document.getElementById('netcheckSpeedStop');
  const speedProgress = document.getElementById('netcheckSpeedProgress');
  const speedFill = document.getElementById('netcheckSpeedFill');
  const speedStage = document.getElementById('netcheckSpeedStage');
  const speedMsg = document.getElementById('netcheckSpeedMsg');
  const speedDown = document.getElementById('netcheckSpeedDown');
  const speedUp = document.getElementById('netcheckSpeedUp');
  const speedLatency = document.getElementById('netcheckSpeedLatency');
  const speedJitter = document.getElementById('netcheckSpeedJitter');

  let mode = 'minimal';
  try {
    const saved = localStorage.getItem('netcheckMode');
    if (saved === 'minimal' || saved === 'full') mode = saved;
  } catch { /* ignore storage errors */ }

  let proxyMode = 'auto';
  let proxyDrawerOpen = false;
  let envLoaded = false;
  let envData = null;
  let reportData = null;
  let speedData = null;
  let checkedAtMs = 0;
  let speedAtMs = 0;
  let runningCheck = false;
  let runningSpeed = false;
  let eventsWired = false;
  const retestingIds = new Set();

  const restrictedCodes = ['CN', 'HK', 'MO', 'RU', 'BY', 'IR', 'KP', 'SY', 'CU'];

  const hintMessages = {
    hint_proxy_unreachable: ['请检查代理客户端是否正在运行以及本地端口是否可达。', 'Check that your proxy is running and the local port is reachable.'],
    hint_high_latency: ['当前延迟或抖动偏高，流式响应可能出现卡顿。', 'High latency or jitter detected; streaming responses may stutter.'],
    hint_google_auth: ['无法连接 Google OAuth，账号登录或令牌刷新可能失败。', 'Google OAuth could not be reached. Account sign-in or token refresh may fail.'],
    hint_antigravity_api: ['当前节点无法正常访问 Antigravity / Gemini API，请尝试切换节点。', 'Antigravity / Gemini API endpoint is unreachable or blocked on this node.'],
    hint_region_blocked: ['当前出口地区受服务商限制，请切换至受支持的地区节点。', 'This exit region is restricted by the provider. Switch to a supported region.'],
    hint_gemini_unverified: ['Gemini 页面可打开，但未确认地区支持标记，建议结合出口地区判断。', 'Gemini page loaded, but region flag was not verified.'],
    hint_openai_blocked: ['当前出口 IP 或地区被 OpenAI / ChatGPT 拦截，建议更换更纯净的节点。', 'OpenAI / ChatGPT blocked this exit IP or region. Try a cleaner node.'],
    hint_github_api: ['无法访问 GitHub API，Regravity 检查更新可能会失败。', 'GitHub API is unreachable. Regravity update checks may fail.'],
    hint_github_ratelimit: ['当前共享节点暂时用完 GitHub 匿名额度（仅影响检查更新，不影响 AI 使用）。', 'Shared exit IP hit GitHub anonymous rate limit (affects update checks only, not AI services).'],
    hint_custom_service: ['无法连接该自定义服务，请检查 Base URL 及代理分流规则。', 'Custom service endpoint could not be reached. Verify Base URL and network routing.'],
    hint_google_captcha: ['Google 搜索触发人机验证，说明当前节点 IP 风险评分偏高。', 'Google Search triggered CAPTCHA on this IP (lower IP cleanliness).'],
    hint_exit_restricted_unlock: ['主出口在受限地区，即使部分网页经中转解锁，Antigravity 仍可能报地区不支持。', 'Primary exit is in a restricted region; even if web apps are DNS-unlocked, Antigravity may still fail region checks.'],
  };

  const warningMessages = {
    dual_stack_mismatch: [
      'IPv4 与 IPv6 出口地区不一致，可能导致 Gemini / Antigravity 报地区不支持，建议统一出口或在代理中禁用 IPv6。',
      'IPv4 and IPv6 exit regions differ. Gemini and Antigravity may fail with region errors — align both stacks or disable IPv6 on the proxy.'
    ],
    restricted_region_v4: [
      '当前出口位于受限地区，建议切换至受支持节点（如 US、JP、SG、TW）。',
      'Exit IP is in a restricted region. Switch to a supported node (e.g. US, JP, SG, TW).'
    ],
    restricted_region_v6: [
      '当前出口位于受限地区，建议切换至受支持节点（如 US、JP、SG、TW）。',
      'Exit IP is in a restricted region. Switch to a supported node (e.g. US, JP, SG, TW).'
    ],
    no_ipv4_exit: [
      '未检测到可用的 IPv4 出口，请检查代理连接或 TUN 路由。',
      'No IPv4 exit detected. Check proxy connection or TUN routing.'
    ],
  };

  const detailMessages = {
    'HTTP 204': ['连通正常', 'Connected'],
    'Reachable': ['连通正常', 'Connected'],
    'API reachable': ['接口可达', 'API reachable'],
    'API reachable (exit restricted)': ['主出口受限', 'Restricted exit'],
    'API & Web reachable': ['网页与接口均可用', 'Web & API available'],
    'Supported': ['当前地区支持', 'Region supported'],
    'Page loaded (region unverified)': ['地区未确认', 'Region unverified'],
    'Region restricted': ['地区受限', 'Region not supported'],
    'Region not supported': ['地区不支持', 'Region not supported'],
    'Region unsupported': ['地区不支持', 'Region not supported'],
    'Location not supported': ['地区不支持', 'Region not supported'],
    'Region unavailable': ['地区不可用', 'Region unavailable'],
    'Available': ['可正常访问', 'Available'],
    'Full unlock': ['完整解锁', 'Full unlock'],
    'Originals only': ['仅自制剧', 'Originals only'],
    'Premium available': ['支持 Premium', 'Premium available'],
    'Premium unavailable': ['不支持 Premium', 'Premium unavailable'],
    'Clean (no CAPTCHA)': ['无验证码', 'No CAPTCHA'],
    'CAPTCHA / risk challenge': ['触发人机验证', 'CAPTCHA triggered'],
    'Redirected to CN': ['重定向至 CN', 'Redirected to CN'],
    'DNS lookup failed': ['无法解析', 'DNS failed'],
    'TLS handshake timeout': ['TLS 握手超时', 'TLS handshake timeout'],
    'Timeout': ['连接超时', 'Timed out'],
    'Connection refused': ['连接被拒绝', 'Connection refused'],
    'Connection reset': ['连接被重置', 'Connection reset'],
    'Blocked (HTTP 403)': ['已拦截 (403)', 'Blocked (403)'],
    'Rate limited (HTTP 403)': ['频率受限 (403)', 'Rate limited (403)'],
    'IP banned (HTTP 403)': ['IP 封禁 (403)', 'IP banned (403)'],
  };

  // Generic "it works" details are redundant when the green dot already communicates OK.
  const redundantOKDetails = new Set(['HTTP 204', 'Reachable', 'API reachable', 'API & Web reachable', 'Supported', 'Available']);

  function localizeDetail(raw) {
    if (!raw) return '';
    if (Object.hasOwn(detailMessages, raw)) {
      const pair = detailMessages[raw];
      return label(pair[0], pair[1]);
    }
    if (raw.startsWith('Premium available · CDN ')) {
      return label('支持 Premium', 'Premium available') + raw.slice('Premium available'.length);
    }
    if (raw.startsWith('Premium unavailable · CDN ')) {
      return label('不支持 Premium', 'Premium unavailable') + raw.slice('Premium unavailable'.length);
    }
    if (raw.startsWith('Reachable (HTTP ')) {
      return raw.slice('Reachable '.length);
    }
    return raw;
  }

  function privacyEnabled() {
    return typeof isPrivacyOn === 'function' && Boolean(isPrivacyOn());
  }

  function activeProxyURL() {
    return proxyMode === 'custom' ? proxyInput.value.trim() : '';
  }

  function maskIP(ip) {
    if (!ip) return '—';
    if (ip.includes(':')) return '****:****::****';
    const segs = ip.split('.');
    if (segs.length === 4) return segs[0] + '.*.*.' + segs[3];
    return '***';
  }

  function syncModeButtons() {
    modeGroup.querySelectorAll('.usage-seg-btn').forEach(btn => {
      const active = btn.dataset.mode === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', String(active));
    });
  }

  function syncProxyUI() {
    proxyDrawer.classList.toggle('hidden', !proxyDrawerOpen);
    btnProxyToggle.setAttribute('aria-expanded', String(proxyDrawerOpen));
    proxyModeGroup.querySelectorAll('.usage-seg-btn').forEach(btn => {
      const active = btn.dataset.proxyMode === proxyMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', String(active));
    });
    proxyInput.classList.toggle('hidden', proxyMode !== 'custom');
    proxyInput.type = privacyEnabled() ? 'password' : 'text';
  }

  function renderVerdict() {
    const probes = reportData && Array.isArray(reportData.probes) ? reportData.probes : [];
    verdictDot.className = 'netcheck-verdict-dot';
    if (runningCheck) {
      verdictDot.classList.add('busy');
      verdictText.textContent = label('正在检测当前节点与服务连通性…', 'Checking your node and service availability…');
      return;
    }
    if (!probes.length) {
      verdictText.textContent = label(
        '点击「开始检测」诊断当前节点与 AI 服务连通性',
        'Click "Start check" to test your node and AI service availability.'
      );
      return;
    }

    const coreAI = probes.filter(p => p.category === 'core' || p.category === 'ai');
    const blockedCount = coreAI.filter(p => p.status === 'blocked' || p.status === 'error').length;
    const warnCount = coreAI.filter(p => p.status === 'warn').length;
    const g204 = coreAI.find(p => p.id === 'google_204');
    const highLat = g204 && (g204.latencyMs > 800 || g204.jitterMs > 150);

    if (reportData.restrictedRegion && blockedCount === 0) {
      verdictDot.classList.add('blocked');
      verdictText.textContent = label(
        '主出口位于受限地区 · 即使部分 AI 经中转解锁，Antigravity 仍可能报错，建议换 US、JP、SG、TW 节点',
        'Primary exit is in a restricted region — even if some AI sites are DNS-unlocked, Antigravity may still fail. Switch to a US, JP, SG, or TW node.'
      );
    } else if (reportData.restrictedRegion || reportData.dualStackMismatch || blockedCount > 0) {
      verdictDot.classList.add('blocked');
      verdictText.textContent = label(
        '部分服务受限或无法连接 · 建议切换至受支持的稳定节点（如 US、JP、SG、TW）',
        'Some services are restricted or unreachable — try switching to a supported node (e.g. US, JP, SG, TW).'
      );
    } else if (highLat || warnCount > 0) {
      verdictDot.classList.add('warn');
      verdictText.textContent = label(
        '核心 AI 服务可用，但当前节点延迟偏高 · 可尝试更换更快节点',
        'Core AI services are reachable, with high latency or minor warnings — a faster node may feel smoother.'
      );
    } else {
      verdictDot.classList.add('ok');
      verdictText.textContent = label(
        '网络状态良好 · 可顺畅使用 Antigravity 和主流 AI 服务',
        'Network looks great — ready for Antigravity and major AI services.'
      );
    }
  }

  function appendMetaPill(text, cls, ltr, title) {
    const span = document.createElement('span');
    span.className = 'netcheck-meta-pill' + (cls ? ' ' + cls : '');
    if (ltr) span.dir = 'ltr';
    if (title) span.title = title;
    span.textContent = text;
    metaItems.appendChild(span);
  }

  function formatIspTooltip(v4) {
    const isp = (v4.isp || '').trim();
    const asn = (v4.asn || '').trim();
    if (!isp && !asn) return '';
    const detail = isp && asn ? `${isp} (${asn})` : (isp || asn);
    return label('运营商', 'ISP') + ': ' + detail;
  }

  function renderMetaRow() {
    metaItems.innerHTML = '';
    const masked = privacyEnabled();
    const hiddenText = label('已打码', 'Hidden');

    // Exit IPv4 (shown after check; ISP/ASN details live in hover tooltip to keep header clean)
    if (reportData && reportData.ipv4) {
      const v4 = reportData.ipv4;
      if (v4.available) {
        const cc = v4.countryCode || '';
        const parts = [];
        if (cc) parts.push(cc);
        parts.push(masked ? maskIP(v4.ip) : v4.ip);
        if (!masked && v4.city) parts.push(v4.city);
        const cls = restrictedCodes.includes(cc) ? 'blocked' : 'ok';
        const tip = masked ? '' : formatIspTooltip(v4);
        appendMetaPill('IPv4: ' + parts.join(' · '), cls, false, tip);
      } else {
        appendMetaPill(label('IPv4 未连通', 'IPv4 unavailable'), 'blocked', false);
      }
    }

    // Show explicit IPv6 stack status after check so users can tell IPv4-only vs dual-stack at a glance.
    if (reportData && reportData.ipv6) {
      const v6 = reportData.ipv6;
      if (v6.available) {
        const cc = v6.countryCode || '';
        const cls = (reportData.dualStackMismatch || restrictedCodes.includes(cc)) ? 'blocked' : 'ok';
        appendMetaPill('IPv6: ' + (cc || (masked ? maskIP(v6.ip) : v6.ip)), cls, false);
      } else {
        appendMetaPill(label('IPv6: 未连通', 'IPv6: unavailable'), 'muted', false);
      }
    }

    // Active proxy summary
    if (proxyMode === 'custom' && activeProxyURL()) {
      appendMetaPill(label('指定代理', 'Custom proxy') + ': ' + (masked ? hiddenText : activeProxyURL()), 'ok', false);
    } else if (envData) {
      const envParts = [];
      if (envData.systemProxyEnabled && envData.systemProxyServer) {
        envParts.push(label('系统代理', 'System proxy') + (masked ? '' : ' ' + envData.systemProxyServer));
      }
      const envP = envData.envHttpsProxy || envData.envHttpProxy || envData.envAllProxy;
      if (envP) {
        envParts.push(label('环境变量代理', 'Env proxy') + (masked ? '' : ' ' + envP));
      }
      if (envData.tunActive) {
        const names = (envData.tunAdapters || []).join(', ');
        envParts.push('TUN' + (names && !masked ? ' (' + names + ')' : ''));
      }
      if (envParts.length) {
        appendMetaPill(envParts.join(' + '), '', false);
      } else {
        appendMetaPill(label('直连（未检测到代理）', 'Direct'), 'muted', false);
      }
    }
  }

  function renderWarnings() {
    warningsBox.innerHTML = '';
    const list = reportData && Array.isArray(reportData.warnings) ? reportData.warnings : [];
    const uniqueTexts = [];
    list.forEach(key => {
      const pair = warningMessages[key];
      if (!pair) return;
      const text = label(pair[0], pair[1]);
      if (!uniqueTexts.includes(text)) uniqueTexts.push(text);
    });
    warningsBox.classList.toggle('hidden', uniqueTexts.length === 0);
    uniqueTexts.forEach(text => {
      const p = document.createElement('p');
      p.className = 'netcheck-warning-line';
      p.textContent = text;
      warningsBox.appendChild(p);
    });
  }

  function formatTiming(t) {
    if (!t) return '';
    const parts = [];
    if (t.dnsMs > 0) parts.push('DNS ' + t.dnsMs + 'ms');
    if (t.tcpMs > 0) parts.push('TCP ' + t.tcpMs + 'ms');
    if (t.tlsMs > 0) parts.push('TLS ' + t.tlsMs + 'ms');
    if (t.ttfbMs > 0) parts.push('TTFB ' + t.ttfbMs + 'ms');
    return parts.join(' · ');
  }

  function buildProbeRow(probe) {
    const row = document.createElement('div');
    row.className = 'netcheck-row status-' + (probe.status || 'error');
    row.dataset.probeId = probe.id;

    const main = document.createElement('div');
    main.className = 'netcheck-row-main';

    const left = document.createElement('div');
    left.className = 'netcheck-row-left';

    const dot = document.createElement('span');
    dot.className = 'netcheck-status-dot ' + (probe.status || 'error');
    dot.setAttribute('aria-hidden', 'true');
    left.appendChild(dot);

    const name = document.createElement('span');
    name.className = 'netcheck-row-name';
    if (probe.category === 'custom' && privacyEnabled()) {
      name.textContent = label('已打码', 'Hidden');
    } else if (probe.id === 'google_204') {
      name.textContent = label('Google 连通性', 'Google connectivity');
    } else {
      name.textContent = probe.name;
    }
    left.appendChild(name);

    if (probe.region) {
      const reg = document.createElement('span');
      reg.className = 'netcheck-region-tag';
      reg.textContent = probe.region;
      left.appendChild(reg);
    }
    main.appendChild(left);

    const right = document.createElement('div');
    right.className = 'netcheck-row-right';

    const isRedundantOK = probe.status === 'ok' && redundantOKDetails.has(probe.detail);
    if (probe.detail && !isRedundantOK) {
      const detail = document.createElement('span');
      detail.className = 'netcheck-row-detail ' + (probe.status || 'error');
      detail.textContent = localizeDetail(probe.detail);
      right.appendChild(detail);
    }

    const timingText = formatTiming(probe.timing);
    if (probe.latencyMs > 0) {
      const lat = document.createElement('span');
      lat.className = 'netcheck-row-latency';
      lat.textContent = probe.latencyMs + ' ms';
      if (timingText) lat.title = timingText;
      right.appendChild(lat);
    }

    const btnRetest = document.createElement('button');
    btnRetest.type = 'button';
    btnRetest.className = 'netcheck-row-retest';
    btnRetest.textContent = retestingIds.has(probe.id) ? '…' : '↻';
    btnRetest.title = label('重测', 'Retest');
    btnRetest.setAttribute('aria-label', label('重测', 'Retest'));
    btnRetest.disabled = runningCheck || retestingIds.has(probe.id);
    btnRetest.addEventListener('click', () => retestSingle(probe.id));
    right.appendChild(btnRetest);

    main.appendChild(right);
    row.appendChild(main);

    if (probe.hintKey && hintMessages[probe.hintKey]) {
      const pair = hintMessages[probe.hintKey];
      const hint = document.createElement('div');
      hint.className = 'netcheck-row-hint';
      hint.textContent = label(pair[0], pair[1]);
      row.appendChild(hint);
    }

    return row;
  }

  function renderProbes() {
    groupsBox.innerHTML = '';
    const hasProbes = reportData && Array.isArray(reportData.probes) && reportData.probes.length > 0;
    servicesCard.classList.toggle('hidden', !hasProbes);
    btnCopyReport.classList.toggle('hidden', !hasProbes);
    if (!hasProbes) return;

    const coreAI = reportData.probes.filter(p => p.category === 'core' || p.category === 'ai');
    const custom = reportData.probes.filter(p => p.category === 'custom');
    const streaming = reportData.probes.filter(p => p.category === 'streaming');

    const sections = [
      { title: label('核心与 AI 服务', 'Core & AI services'), items: coreAI },
      { title: label('已启用的自定义服务', 'Custom services'), items: custom },
      { title: label('常用流媒体与搜索', 'Streaming & Search'), items: streaming },
    ];

    sections.forEach(sec => {
      if (!sec.items.length) return;
      const wrap = document.createElement('div');
      wrap.className = 'netcheck-group';

      const heading = document.createElement('h3');
      heading.className = 'netcheck-group-title';
      heading.textContent = sec.title;
      wrap.appendChild(heading);

      const grid = document.createElement('div');
      grid.className = 'netcheck-list-grid';
      sec.items.forEach(probe => grid.appendChild(buildProbeRow(probe)));
      wrap.appendChild(grid);
      groupsBox.appendChild(wrap);
    });
  }

  function renderSpeedMetrics(data) {
    speedDown.textContent = data && data.downloadMbps > 0 ? data.downloadMbps.toFixed(2) + ' Mbps' : '—';
    speedUp.textContent = data && data.uploadMbps > 0 ? data.uploadMbps.toFixed(2) + ' Mbps' : '—';
    speedLatency.textContent = data && data.latencyMs > 0 ? data.latencyMs + ' ms' : '—';
    speedJitter.textContent = data && data.jitterMs > 0 ? data.jitterMs + ' ms' : '—';
  }

  function setSpeedMsg(text) {
    if (!speedMsg) return;
    speedMsg.textContent = text || '';
    speedMsg.classList.toggle('hidden', !text);
  }

  function formatTimeToSecond(ms) {
    if (!ms) return '';
    const d = new Date(ms);
    const pad = n => String(n).padStart(2, '0');
    return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  function renderTimestamps() {
    if (!footerMeta || !footerText) return;
    const parts = [];
    if (checkedAtMs) {
      parts.push(label('上次检测', 'Last check') + ' ' + formatTimeToSecond(checkedAtMs));
    }
    if (speedAtMs) {
      parts.push(label('上次测速', 'Last speed test') + ' ' + formatTimeToSecond(speedAtMs));
    }
    footerText.textContent = parts.join('  ·  ');
    footerMeta.classList.toggle('hidden', parts.length === 0);
  }

  function renderAll() {
    syncModeButtons();
    syncProxyUI();
    renderVerdict();
    renderMetaRow();
    renderWarnings();
    renderProbes();
    renderSpeedMetrics(speedData);
    renderTimestamps();
    btnRun.textContent = runningCheck ? label('检测中…', 'Checking…') : label('开始检测', 'Start check');
    btnRun.disabled = runningCheck;
  }

  async function refreshEnv() {
    const app = backend();
    if (!app || typeof app.GetNetworkEnv !== 'function') return;
    try {
      envData = await app.GetNetworkEnv();
      envLoaded = true;
      renderMetaRow();
    } catch (err) {
      statusLine.textContent = errorText(err);
    }
  }

  async function runCheck() {
    const app = backend();
    if (!app || typeof app.RunNetworkCheck !== 'function' || runningCheck) return;
    runningCheck = true;
    reportData = null;
    checkedAtMs = 0;
    statusLine.textContent = '';
    renderAll();
    try {
      const report = await app.RunNetworkCheck(mode, activeProxyURL());
      reportData = report;
      checkedAtMs = (report && report.checkedAt) || Date.now();
      if (report && report.env) {
        envData = report.env;
        envLoaded = true;
      }
    } catch (err) {
      statusLine.textContent = errorText(err);
    } finally {
      runningCheck = false;
      renderAll();
    }
  }

  async function retestSingle(probeID) {
    const app = backend();
    if (!app || typeof app.RunSingleNetworkProbe !== 'function' || runningCheck || retestingIds.has(probeID)) return;
    retestingIds.add(probeID);
    renderProbes();
    try {
      const updated = await app.RunSingleNetworkProbe(probeID, activeProxyURL());
      if (updated && reportData && Array.isArray(reportData.probes)) {
        if (updated.id === 'antigravity_api' && updated.status === 'ok' && reportData.restrictedRegion) {
          updated.status = 'warn';
          updated.detail = 'API reachable (exit restricted)';
          updated.hintKey = 'hint_exit_restricted_unlock';
        }
        const idx = reportData.probes.findIndex(p => p.id === probeID);
        if (idx >= 0) reportData.probes[idx] = updated;
        checkedAtMs = Date.now();
      }
    } catch (err) {
      statusLine.textContent = errorText(err);
    } finally {
      retestingIds.delete(probeID);
      renderVerdict();
      renderProbes();
      renderTimestamps();
    }
  }

  function wireSpeedEvents() {
    if (eventsWired) return;
    if (window.runtime && typeof window.runtime.EventsOn === 'function') {
      eventsWired = true;
      window.runtime.EventsOn('netcheck:speed', function (p) {
        if (!p || !runningSpeed) return;
        speedProgress.classList.remove('hidden');
        speedFill.style.width = Math.max(0, Math.min(100, p.percent || 0)) + '%';
        if (p.stage === 'latency') speedStage.textContent = label('正在测量延迟与抖动…', 'Testing latency…');
        else if (p.stage === 'download') speedStage.textContent = label('正在测试下行带宽…', 'Testing download…');
        else if (p.stage === 'upload') speedStage.textContent = label('正在测试上行带宽…', 'Testing upload…');
        renderSpeedMetrics(p);
      });
    }
  }

  async function startSpeedTest() {
    const app = backend();
    if (!app || typeof app.StartSpeedTest !== 'function' || runningSpeed) return;
    wireSpeedEvents();
    runningSpeed = true;
    speedData = null;
    speedAtMs = 0;
    renderSpeedMetrics(null);
    renderTimestamps();
    statusLine.textContent = '';
    setSpeedMsg('');
    btnSpeedStart.classList.add('hidden');
    btnSpeedStop.classList.remove('hidden');
    speedProgress.classList.remove('hidden');
    speedFill.style.width = '5%';
    speedStage.textContent = label('正在测量延迟与抖动…', 'Testing latency…');
    try {
      const res = await app.StartSpeedTest(activeProxyURL());
      speedData = res;
      if (res && !res.canceled) speedAtMs = Date.now();
      renderSpeedMetrics(res);
      renderTimestamps();
      if (res && res.canceled) {
        setSpeedMsg(label('测速已取消', 'Speed test canceled'));
      } else if (res && res.error) {
        setSpeedMsg(localizeDetail(res.error));
      }
    } catch (err) {
      setSpeedMsg(errorText(err));
    } finally {
      runningSpeed = false;
      btnSpeedStart.classList.remove('hidden');
      btnSpeedStop.classList.add('hidden');
      speedProgress.classList.add('hidden');
    }
  }

  function stopSpeedTest() {
    const app = backend();
    if (app && typeof app.CancelSpeedTest === 'function') {
      app.CancelSpeedTest();
    }
  }

  function buildRedactedReport() {
    if (!reportData) return '';
    const lines = [
      'Regravity Network Check (Redacted)',
      'Mode: ' + reportData.mode,
      'Proxy mode: ' + reportData.proxyMode + (reportData.env ? ' (' + reportData.env.effectiveMode + ')' : ''),
      'IPv4 exit: ' + (reportData.ipv4 && reportData.ipv4.available ? (reportData.ipv4.countryCode || 'OK') + ' [REDACTED]' + (reportData.ipv4.asn ? ' · ' + reportData.ipv4.asn : '') : 'Unavailable'),
      'IPv6 exit: ' + (reportData.ipv6 && reportData.ipv6.available ? (reportData.ipv6.countryCode || 'OK') + ' [REDACTED]' : 'Unavailable'),
    ];
    if (reportData.dualStackMismatch) lines.push('Warning: IPv4/IPv6 exit region mismatch');
    if (reportData.restrictedRegion) lines.push('Warning: Restricted exit region');
    lines.push('--- Probes ---');
    (reportData.probes || []).forEach(p => {
      const name = p.category === 'custom' ? 'Custom service [REDACTED]' : p.name;
      const reg = p.region ? ' [' + p.region + ']' : '';
      const lat = p.latencyMs ? ' ' + p.latencyMs + 'ms' : '';
      lines.push(name + reg + ': ' + p.status + (p.detail ? ' (' + p.detail + ')' : '') + lat);
    });
    if (speedData && !speedData.canceled && !speedData.error) {
      lines.push('--- Speed ---');
      lines.push('Down: ' + (speedData.downloadMbps || 0) + ' Mbps | Up: ' + (speedData.uploadMbps || 0) + ' Mbps | RTT: ' + (speedData.latencyMs || 0) + ' ms (jitter ' + (speedData.jitterMs || 0) + ' ms)');
    }
    return lines.join('\n');
  }

  modeGroup.addEventListener('click', e => {
    const btn = e.target.closest('[data-mode]');
    if (!btn || runningCheck) return;
    mode = btn.dataset.mode === 'full' ? 'full' : 'minimal';
    try { localStorage.setItem('netcheckMode', mode); } catch { /* ignore */ }
    syncModeButtons();
  });

  btnProxyToggle.addEventListener('click', () => {
    proxyDrawerOpen = !proxyDrawerOpen;
    syncProxyUI();
  });

  proxyModeGroup.addEventListener('click', e => {
    const btn = e.target.closest('[data-proxy-mode]');
    if (!btn || runningCheck) return;
    proxyMode = btn.dataset.proxyMode === 'custom' ? 'custom' : 'auto';
    syncProxyUI();
    renderMetaRow();
    if (proxyMode === 'custom') proxyInput.focus();
  });

  btnRefreshEnv.addEventListener('click', refreshEnv);
  btnRun.addEventListener('click', runCheck);
  btnSpeedStart.addEventListener('click', startSpeedTest);
  btnSpeedStop.addEventListener('click', stopSpeedTest);
  btnCopyReport.addEventListener('click', async () => {
    const text = buildRedactedReport();
    if (!text) return;
    const ok = await copyText(text);
    if (ok) {
      statusLine.textContent = label('脱敏报告已复制', 'Report copied');
    }
  });

  syncModeButtons();
  syncProxyUI();

  return {
    toggle(open) {
      if (open && !envLoaded) {
        refreshEnv();
      }
      if (open) {
        wireSpeedEvents();
      }
    },
    privacyChanged() {
      renderAll();
    },
    languageChanged() {
      renderAll();
    }
  };
}
