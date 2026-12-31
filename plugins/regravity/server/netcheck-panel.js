// On-demand network diagnostics.
'use strict';
function createNetcheckPanel({ backend, label, copyText, isPrivacyOn, errorText, onSpeedProgress }) {
  const panelRoot = document.getElementById('netcheckPanel');
  const headerActions = document.getElementById('netcheckHeaderActions');
  const heroTop = document.getElementById('netcheckHeroTop');
  const envLine = document.getElementById('netcheckEnvLine');
  const idleActions = document.getElementById('netcheckIdleActions');
  const idleCaps = document.getElementById('netcheckIdleCaps');
  const btnRun = document.getElementById('netcheckRun');
  const btnCopyReport = document.getElementById('netcheckCopyReport');
  const verdictDot = document.getElementById('netcheckVerdictDot');
  const verdictText = document.getElementById('netcheckVerdictText');
  const verdictTip = document.getElementById('netcheckVerdictTip');
  const metaItems = document.getElementById('netcheckMetaItems');
  const identityGrid = document.getElementById('netcheckIdentityGrid');
  const btnProxyToggle = document.getElementById('netcheckProxyToggle');
  const proxyDrawer = document.getElementById('netcheckProxyDrawer');
  const proxyModeGroup = document.getElementById('netcheckProxyMode');
  const proxyInput = document.getElementById('netcheckProxyInput');
  const gauge = document.getElementById('netcheckGauge');
  const countText = document.getElementById('netcheckCount');
  const arc = document.getElementById('netcheckArc');

  const servicesCard = document.getElementById('netcheckServicesCard');
  const groupsBox = document.getElementById('netcheckGroups');
  const references = document.getElementById('netcheckReferences');

  const details = document.getElementById('netcheckDiagnostics');
  const diagBadge = document.getElementById('netcheckDiagBadge');
  const exitCol = document.getElementById('netcheckExitCol');
  const scopeTip = document.getElementById('netcheckScopeTip');
  const privacyRun = document.getElementById('netcheckPrivacyRun');
  const leakFacts = document.getElementById('netcheckLeakFacts');
  const notesBox = document.getElementById('netcheckNotes');
  const diffBox = document.getElementById('netcheckDiff');

  const footerMeta = document.getElementById('netcheckFooterMeta');
  const footerText = document.getElementById('netcheckFooterText');
  const statusLine = document.getElementById('netcheckStatus');

  const speedCard = document.getElementById('netcheckSpeedCard');
  const speedBadge = document.getElementById('netcheckSpeedBadge');
  const btnSpeedStart = document.getElementById('netcheckSpeedStart');
  const btnSpeedStop = document.getElementById('netcheckSpeedStop');
  const speedProgress = document.getElementById('netcheckSpeedProgress');
  const speedFill = document.getElementById('netcheckSpeedFill');
  const speedStage = document.getElementById('netcheckSpeedStage');
  const speedMsg = document.getElementById('netcheckSpeedMsg');
  const speedDown = document.getElementById('netcheckSpeedDown');
  const speedUp = document.getElementById('netcheckSpeedUp');
  const speedDownBar = document.getElementById('netcheckSpeedDownBar');
  const speedUpBar = document.getElementById('netcheckSpeedUpBar');
  const speedLatency = document.getElementById('netcheckSpeedLatency');
  const speedJitter = document.getElementById('netcheckSpeedJitter');

  let previous = null;
  let diagnosticLines = [];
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

  const hintMessages = {
    hint_high_latency: ['当前延迟或抖动偏高，流式响应可能出现卡顿。', 'High latency or jitter detected; streaming responses may stutter.'],
    hint_google_auth: ['无法连接 Google OAuth，账号登录或令牌刷新可能失败。', 'Google OAuth could not be reached. Account sign-in or token refresh may fail.'],
    hint_antigravity_api: ['检查 Gemini API 的网络路径。', 'Check the route to the Gemini API.'],
    hint_region_blocked: ['当前出口地区受服务商限制，请切换至受支持的地区节点。', 'This exit region is restricted by the provider. Switch to a supported region.'],
    hint_gemini_unverified: ['Gemini 页面可打开，但未确认地区支持标记，建议结合出口地区判断。', 'Gemini page loaded, but region flag was not verified.'],
    hint_github_api: ['无法访问 GitHub API，Regravity 检查更新可能会失败。', 'GitHub API is unreachable. Regravity update checks may fail.'],
    hint_custom_service: ['无法连接该自定义服务，请检查 Base URL 及代理分流规则。', 'Custom service endpoint could not be reached. Verify Base URL and network routing.'],
  };

  const detailMessages = {
    'Authentication required': ['需要认证', 'Authentication required'],
    'HTTPS reachable': ['HTTPS 可达', 'HTTPS reachable'],
    'TLS handshake failed': ['TLS 握手失败', 'TLS handshake failed'],
    'Connection failed': ['连接失败', 'Connection failed'],
    'Rate limited': ['请求频率受限', 'Rate limited'],
    'HTTP 204': ['连通正常', 'Connected'],
    'Reachable': ['连通正常', 'Connected'],
    'API reachable': ['接口可达', 'API reachable'],
    'Supported': ['当前地区支持', 'Region supported'],
    'Page loaded (region unverified)': ['地区未确认', 'Region unverified'],
    'Region restricted': ['地区受限', 'Region not supported'],
    'Region not supported': ['地区不支持', 'Region not supported'],
    'Region unsupported': ['地区不支持', 'Region not supported'],
    'Location not supported': ['地区不支持', 'Region not supported'],
    'CAPTCHA / risk challenge': ['触发人机验证', 'CAPTCHA triggered'],
    'DNS lookup failed': ['无法解析', 'DNS failed'],
    'TLS handshake timeout': ['TLS 握手超时', 'TLS handshake timeout'],
    'No route': ['网络不可达', 'Network unreachable'],
    'Address family unsupported': ['本机不支持该协议', 'Address family unsupported'],
    'no IPv6 exit': ['仅返回 IPv4 地址', 'IPv4 response only'],
    'empty IP response': ['未验证', 'Unverified'],
    'Timeout': ['连接超时', 'Timed out'],
    'Connection refused': ['连接被拒绝', 'Connection refused'],
    'Connection reset': ['连接被重置', 'Connection reset'],
    'Rate limited (HTTP 403)': ['频率受限 (403)', 'Rate limited (403)'],
  };

  const webSites = ['ChatGPT', 'Claude', 'Cloudflare'];
  const apiNames = { chatgpt: 'OpenAI API', claude: 'Claude API' };

  function localizeDetail(raw) {
    if (!raw) return '';
    if (Object.hasOwn(detailMessages, raw)) {
      const pair = detailMessages[raw];
      return label(pair[0], pair[1]);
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

  function maskPrefix(prefix) {
    if (!prefix) return '';
    const idx = prefix.indexOf('/');
    if (idx < 0) return maskIP(prefix);
    return maskIP(prefix.slice(0, idx)) + prefix.slice(idx);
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
    proxyInput.type = privacyEnabled() || proxyInput.value.includes('@') ? 'password' : 'text';
    proxyInput.disabled = runningCheck || runningSpeed || retestingIds.size > 0;
  }

  function setTip(badge, text) {
    badge.classList.toggle('hidden', !text);
    badge.dataset.tip = text;
    badge.setAttribute('aria-label', text);
  }

  function cloneTip(text) {
    const badge = verdictTip.cloneNode(true);
    badge.removeAttribute('id');
    setTip(badge, text);
    return badge;
  }

  function probeTip(probe) {
    if (probe.hintKey && hintMessages[probe.hintKey]) return label(...hintMessages[probe.hintKey]);
    if (probe.detail === 'HTTP 403') {
      return label('服务拒绝了匿名请求。仅凭 403 无法判断登录后能否使用。', 'The service refused an anonymous request. A 403 alone cannot tell whether signed-in access works.');
    }
    return '';
  }

  function summarize(r) {
    const d = r.diagnostics || {};
    const dns = d.dns || [];
    const exits = d.exits || [];
    const leak = d.leak || {};
    const webExits = exits.filter(x => webSites.includes(x.name));
    const observedWeb = webExits.filter(x => x.label);
    // A missing exit of the same address family provides no baseline.
    const comparable = x => x.family === 'IPv4' ? r.ipv4?.available : x.family === 'IPv6' && r.ipv6?.available;
    const baselined = observedWeb.filter(comparable);
    const offMain = baselined.some(x => !x.sameAsMain);
    const split = observedWeb.some(x => observedWeb.some(y => x.family === y.family && x.label !== y.label));
    const complete = webSites.every(name => baselined.some(x => x.name === name));
    const leakUnknown = leak.state === 'checked' && (leak.udpState !== 'match' || !leak.dnsIp || !['match', 'none'].includes(leak.ecsState));

    const dual = dns.filter(x => x.family === 'ip');
    const timings = dual.filter(x => x.state === 'ok').map(x => x.ms);
    const slow = dual.filter(x => x.ms >= 1500 || x.state === 'timeout').sort((a, b) => b.ms - a.ms)[0];
    const fastV4 = slow && dns.some(x => x.host === slow.host && x.family === 'ip4' && x.state === 'ok' && x.ms < slow.ms / 3);
    const overseasDns = dns.filter(x => x.host !== 'www.baidu.com' && x.state === 'ok');
    const outside = x => x.route === 'other' || x.route === 'mixed';
    const route6Gap = !d.explicit && r.env?.tunActive && d.route6 === 'other';
    const tunnelGap = !d.explicit && r.env?.tunActive && (overseasDns.some(outside) || d.route4 === 'other' || route6Gap);

    const services = (r.probes || []).filter(p => p.category !== 'reference');
    const ai = services.filter(p => p.category === 'ai' || p.category === 'core');
    const failed = ai.filter(p => p.status === 'error' || p.status === 'blocked');
    const coreFail = failed.find(p => p.category === 'core');
    const google = (r.probes || []).find(p => p.id === 'google_204');

    const findings = [];
    function add(level, title, tip) { findings.push({ level, title, tip }); }

    if (d.localMatch || leak.udpState === 'local_leak') {
      add('blocked', label('出口与本机公网地址相同', 'Exit matches a local public address'), label('检查代理分流和 UDP 接管。', 'Check proxy rules and UDP routing.'));
    }
    if (tunnelGap) {
      add('warn', label('部分路由未经过检测到的 TUN', 'Some routes bypass the detected TUN'), label('先核对目标分流和双栈路由。', 'Check target rules and dual-stack routes first.'));
    }
    if (slow) {
      add('warn', (fastV4 ? label('双栈解析慢于 IPv4', 'Dual-stack DNS slower than IPv4') : label('系统解析缓慢', 'Slow system DNS')) + ' · ' + slow.ms + ' ms', label('先检查系统和代理的 DNS 规则。', 'Check system and proxy DNS rules first.'));
    } else if (dual.some(x => x.state === 'failed' || x.state === 'empty')) {
      add('warn', label('无法解析', 'DNS failed'), label('先检查系统和代理的 DNS 规则。', 'Check system and proxy DNS rules first.'));
    }
    if (coreFail) {
      add('blocked', coreFail.name + ' · ' + localizeDetail(coreFail.detail), label('检查登录和模型服务的代理规则。', 'Check proxy rules for sign-in and model services.'));
    }
    const restricted = ai.find(p => p.hintKey === 'hint_region_blocked');
    if (restricted) {
      add('blocked', restricted.name + ' · ' + label('地区受限', 'Region not supported'), label('核对该服务的出口地区。', 'Check the exit region for this service.'));
    }
    if (!coreFail && !restricted && failed.length) {
      add('warn', failed[0].name + ' · ' + localizeDetail(failed[0].detail), label('查看失败阶段后重测。', 'Review the failed stage and retest.'));
    }
    if (leak.state === 'checked' && leak.udpState === 'different') {
      add('warn', 'UDP · ' + label('与主出口不同', 'Differs from main'), label('检查代理分流和 UDP 接管。', 'Check proxy rules and UDP routing.'));
    }
    if (leak.state === 'checked' && leak.ecsState === 'different') {
      add('warn', label('DNS 前缀与网页出口不同', 'DNS prefix differs from web exit'), label('核对上游解析器，差异本身不能证明泄漏。', 'Check upstream DNS. A difference alone does not prove a leak.'));
    }
    if (split || offMain || r.dualStackMismatch) {
      const title = split ? label('不同网站使用了不同出口', 'Websites use different exits') :
        offMain ? 'HTTPS · ' + label('与主出口不同', 'Differs from main') : label('双栈出口地区不同', 'IPv4 and IPv6 exit regions differ');
      add('warn', title, label('若需要统一出口，核对分流后换节点复测。', 'If one exit is required, check rules and retest another node.'));
    }
    if (d.referenceMs && d.referenceMs < 800 && ai.filter(p => p.latencyMs > 2000).length >= 3) {
      add('warn', label('多个境外服务响应慢', 'Several overseas services are slow'), label('对照站点正常，建议换节点复测。', 'The reference site responded quickly. Retest another node.'));
    } else if (google && (google.latencyMs > 800 || google.jitterMs > 150)) {
      add('warn', label('延迟或抖动偏高', 'High latency or jitter'), label(...hintMessages.hint_high_latency));
    }
    if (r.restrictedRegion) {
      add('warn', label('出口地区可能受限', 'Exit region may be restricted'), label('以具体服务的响应为准。', 'Check each service response.'));
    }
    if (!r.ipv4?.available) {
      add('warn', label('IPv4 未连通', 'IPv4 unavailable'), label('未检测到可用的 IPv4 出口，请检查代理连接或 TUN 路由。', 'No IPv4 exit detected. Check proxy connection or TUN routing.'));
    }
    if (services.some(p => p.category === 'custom' && p.status !== 'ok')) {
      add('warn', label('自定义服务', 'Custom services'), label(...hintMessages.hint_custom_service));
    }
    const warn = ai.find(p => p.status === 'warn');
    if (warn && !findings.length) {
      add('warn', warn.name + ' · ' + localizeDetail(warn.detail), probeTip(warn));
    }

    findings.sort((a, b) => Number(b.level === 'blocked') - Number(a.level === 'blocked'));
    if (!findings.length) {
      add('ok', label('核心服务网络可达', 'Core endpoints reachable'), '');
    }

    const passed = services.filter(p => p.status === 'ok').length;
    return {
      findings, d, dns, exits, webExits, leak, split, offMain, complete, comparable, leakUnknown, route6Gap, slow, fastV4,
      count: passed + '/' + services.length,
      percent: services.length ? 100 * passed / services.length : 0,
      dnsMax: timings.length ? Math.max(...timings) : null,
      googleMs: google?.latencyMs,
    };
  }

  function formatEnvSummary() {
    const masked = privacyEnabled();
    const hiddenText = label('已打码', 'Hidden');
    if (proxyMode === 'custom') {
      const used = reportData?.proxyUsed;
      return {
        primary: label('指定代理', 'Custom proxy'),
        sub: used ? (masked ? hiddenText : used) : '',
      };
    }
    const env = reportData?.env || envData;
    if (!env) return { primary: label('直连', 'Direct'), sub: '' };
    const parts = [];
    const subs = [];
    if (env.systemProxyEnabled && env.systemProxyServer) {
      parts.push(label('系统代理', 'System proxy'));
      subs.push(masked ? hiddenText : env.systemProxyServer);
    }
    const envP = env.envHttpsProxy || env.envHttpProxy || env.envAllProxy;
    if (envP) {
      parts.push(label('环境变量代理', 'Env proxy'));
      subs.push(masked ? hiddenText : envP);
    }
    if (env.tunActive) {
      const names = (env.tunAdapters || []).join(', ');
      parts.push('TUN' + (names && !masked ? ' (' + names + ')' : ''));
    }
    if (!parts.length) {
      return { primary: label('直连（未检测到代理）', 'Direct'), sub: '' };
    }
    return { primary: parts.join(' + '), sub: subs.join(' · ') };
  }

  function renderVerdict(summary, isIdle) {
    verdictDot.className = 'netcheck-verdict-dot';
    gauge.classList.toggle('hidden', !summary);
    gauge.classList.toggle('incomplete', !!summary && summary.percent < 100);
    if (summary) {
      countText.textContent = summary.count;
      arc.setAttribute('stroke-dasharray', summary.percent + ' 100');
      arc.style.opacity = summary.percent ? '1' : '0';
    }
    setTip(verdictTip, '');

    if (runningCheck) {
      verdictDot.classList.add('busy');
      verdictText.textContent = label('正在检测当前节点与服务连通性…', 'Checking your node and service availability…');
      return;
    }
    if (!reportData?.probes?.length) {
      verdictText.textContent = isIdle
        ? label('检测当前节点与 AI 服务连通性', 'Check your node and AI service connectivity')
        : label('尚未检测', 'Not checked yet');
      return;
    }
    const first = summary.findings[0];
    verdictDot.classList.add(first.level);
    verdictText.textContent = first.title;
    setTip(verdictTip, first.tip);
  }

  function appendMetaPill(text, cls) {
    const span = document.createElement('span');
    span.className = 'netcheck-meta-pill' + (cls ? ' ' + cls : '');
    span.textContent = text;
    metaItems.appendChild(span);
  }

  function renderMetaRow() {
    metaItems.replaceChildren();
    if (reportData) return; // After check, the structured identity grid replaces the pre-check meta line.
    const envSummary = formatEnvSummary();
    appendMetaPill(envSummary.sub ? envSummary.primary + ' ' + envSummary.sub : envSummary.primary);
  }

  function buildIdentityTile({ title, value, sub, tone, tip, valueDir }) {
    const tile = document.createElement('div');
    tile.className = 'netcheck-id-tile' + (tone ? ' is-' + tone : '');

    const head = document.createElement('div');
    head.className = 'netcheck-id-label';
    const titleSpan = document.createElement('span');
    titleSpan.textContent = title;
    head.appendChild(titleSpan);
    if (tip) head.appendChild(cloneTip(tip));

    const val = document.createElement('div');
    val.className = 'netcheck-id-value' + (tone ? ' is-' + tone : '');
    if (valueDir) val.dir = valueDir;
    val.textContent = value;
    val.title = value;

    tile.append(head, val);

    if (sub) {
      const subEl = document.createElement('div');
      subEl.className = 'netcheck-id-sub' + (tone === 'warn' || tone === 'danger' ? ' is-' + tone : '');
      subEl.textContent = sub;
      subEl.title = sub;
      tile.appendChild(subEl);
    }
    return tile;
  }

  function formatDnsBreakdown(dns) {
    const dual = dns.filter(x => x.family === 'ip');
    const lines = [label('显示各域名首次解析的最大耗时。分项耗时见脱敏报告。', 'Longest first lookup. See the redacted report for the full breakdown.')];
    const fmt = x => x.state === 'ok' ? x.ms + ' ms' : x.state === 'timeout' ? '≥' + x.ms + ' ms' :
      x.state === 'empty' ? label('无记录', 'No record') : label('无法解析', 'DNS failed');
    for (const x of dual) lines.push(x.host + ' · ' + fmt(x));
    return lines.join('\n');
  }

  function renderIdentityGrid(analysis) {
    identityGrid.replaceChildren();
    identityGrid.classList.toggle('hidden', !reportData);
    if (!reportData || !analysis) return;

    const masked = privacyEnabled();
    const { d, dns, dnsMax, route6Gap, slow, fastV4 } = analysis;

    // 1. IPv4 Exit
    const v4 = reportData.ipv4 || {};
    if (v4.available) {
      const ipText = masked ? maskIP(v4.ip) : v4.ip;
      const primary = [v4.countryCode, ipText].filter(Boolean).join(' · ');
      const orgParts = [];
      if (!masked && v4.city) orgParts.push(v4.city);
      if (v4.asn) orgParts.push(v4.asn);
      if (!masked && v4.isp) orgParts.push(v4.isp);
      identityGrid.appendChild(buildIdentityTile({
        title: label('IPv4 出口', 'IPv4 exit'),
        value: primary,
        sub: orgParts.join(' · ') || label('已连通', 'Connected'),
        tone: reportData.restrictedRegion && v4.countryCode && ['CN', 'HK', 'MO', 'RU', 'BY', 'IR', 'KP', 'SY', 'CU'].includes(v4.countryCode) ? 'warn' : '',
        valueDir: 'ltr',
      }));
    } else {
      identityGrid.appendChild(buildIdentityTile({
        title: label('IPv4 出口', 'IPv4 exit'),
        value: label('未连通', 'Unavailable'),
        sub: localizeDetail(v4.error) || label('检查代理或 TUN 路由', 'Check proxy or TUN route'),
        tone: 'danger',
      }));
    }

    // 2. IPv6 Exit
    const v6 = reportData.ipv6 || {};
    if (v6.available) {
      const v6Primary = [v6.countryCode, masked ? maskIP(v6.ip) : v6.ip].filter(Boolean).join(' · ');
      const v6Sub = [(!masked && v6.city) || '', (!masked && v6.isp) || '', v6.asn || ''].filter(Boolean).join(' · ');
      identityGrid.appendChild(buildIdentityTile({
        title: label('IPv6 出口', 'IPv6 exit'),
        value: v6Primary,
        sub: v6Sub || label('已连通', 'Connected'),
        tone: route6Gap || reportData.dualStackMismatch ? 'warn' : '',
        valueDir: 'ltr',
      }));
    } else {
      identityGrid.appendChild(buildIdentityTile({
        title: label('IPv6 出口', 'IPv6 exit'),
        value: label('未验证', 'Unverified'),
        sub: localizeDetail(v6.error) || label('未采样', 'Not sampled'),
        tone: 'muted',
      }));
    }

    // 3. Routing Mode
    const envSummary = formatEnvSummary();
    const routeTags = [];
    if (d.fakeIp) routeTags.push('Fake-IP?');
    if (d.explicit) routeTags.push(label('显式代理', 'Explicit proxy'));
    else if (d.route4 === 'tun' && d.route6 === 'tun') routeTags.push('IPv4 + IPv6 · TUN');
    else if (d.route4 === 'tun') routeTags.push('IPv4 · TUN');
    if (envSummary.sub) routeTags.push(envSummary.sub);
    identityGrid.appendChild(buildIdentityTile({
      title: label('代理路由', 'Proxy route'),
      value: envSummary.primary,
      sub: routeTags.join(' · ') || label('系统默认路由', 'OS default route'),
    }));

    // 4. System DNS
    const dual = dns.filter(x => x.family === 'ip');
    const failedDns = dual.find(x => x.state === 'timeout') || dual.find(x => x.state !== 'ok');
    const dnsVal = failedDns
      ? (failedDns.state === 'timeout' ? '≥' + failedDns.ms + ' ms' : label('解析异常', 'DNS failed'))
      : (dnsMax != null ? dnsMax + ' ms' : label('未验证', 'Unverified'));
    const dnsSub = slow
      ? (fastV4 ? label('双栈慢于 IPv4', 'Dual-stack slower than IPv4') : label('系统解析缓慢', 'Slow system DNS'))
      : (failedDns ? '' : label('系统解析正常', 'System DNS healthy'));
    identityGrid.appendChild(buildIdentityTile({
      title: label('系统 DNS', 'System DNS'),
      value: d.explicit ? label('已跳过', 'Skipped') : dnsVal,
      sub: d.explicit ? label('显式代理', 'Explicit proxy') : dns.length ? dnsSub : label('未采样', 'Not sampled'),
      tone: (slow || failedDns) ? 'warn' : (!dns.length ? 'muted' : ''),
      tip: d.explicit ? proxySkipTip() : dns.length ? formatDnsBreakdown(dns) : '',
    }));
  }

  function proxySkipTip() {
    return label('为避免绕过显式代理，已跳过系统 DNS 和 UDP 探测。', 'System DNS and UDP probes skipped to avoid bypassing the proxy.');
  }

  function renderDiagnostics(analysis) {
    details.classList.toggle('hidden', !reportData);
    diagnosticLines = [];
    exitCol.replaceChildren();
    leakFacts.replaceChildren();
    notesBox.replaceChildren();
    notesBox.classList.add('hidden');
    diffBox.replaceChildren();
    diffBox.classList.add('hidden');
    diagBadge.className = 'netcheck-diag-badge hidden';
    if (!reportData || !analysis) return;

    const { d, dns, webExits, leak, findings, split, offMain, complete, comparable, leakUnknown, route6Gap, count } = analysis;
    const masked = privacyEnabled();
    const unknown = label('未验证', 'Unverified');
    const routes = { tun: 'TUN', other: label('其他接口', 'Other interface'), mixed: label('多条路径', 'Mixed routes'), unknown };
    diagnosticLines.push(label('服务', 'Services') + ' ' + count);

    // Summary badge on <details> header
    if (d.localMatch || leak.udpState === 'local_leak') {
      diagBadge.textContent = label('发现泄漏风险', 'Leak risk');
      diagBadge.className = 'netcheck-diag-badge danger';
    } else if (split || offMain || reportData.dualStackMismatch || leak.udpState === 'different' || leak.ecsState === 'different') {
      diagBadge.textContent = label('存在出口差异', 'Split exits');
      diagBadge.className = 'netcheck-diag-badge warn';
    } else if (!complete || leakUnknown || route6Gap) {
      diagBadge.textContent = unknown;
      diagBadge.className = 'netcheck-diag-badge';
    } else {
      diagBadge.textContent = label('出口一致', 'Unified exit');
      diagBadge.className = 'netcheck-diag-badge ok';
    }

    // Record DNS samples for redacted report
    if (dns.length) {
      const fmtDns = x => x.state === 'ok' ? x.ms + (x.repeat >= 0 ? '/' + x.repeat : '') :
        x.state === 'empty' ? label('无记录', 'No record') : x.state === 'timeout' ? '≥' + x.ms : label('无法解析', 'DNS failed');
      diagnosticLines.push(label('系统解析 · 首次 / 重复', 'System DNS · First / Repeat') + ' (ms)');
      for (const host of new Set(dns.map(x => x.host))) {
        const parts = dns.filter(x => x.host === host);
        const timing = parts.map(x => ({ ip: 'IPv4+6', ip4: 'IPv4', ip6: 'IPv6' }[x.family] + ' ' + fmtDns(x)));
        const paths = [...new Set(parts.map(x => routes[x.route]).filter(Boolean))];
        diagnosticLines.push([host, ...paths, parts.some(x => x.virtual) ? 'Fake-IP' : ''].filter(Boolean).join(' · ') + ': ' + timing.join(' · '));
      }
    }

    // Left column: Website exit routing (ChatGPT / Claude / Cloudflare)
    const exitHead = document.createElement('div');
    exitHead.className = 'netcheck-col-head';
    const exitTitleWrap = document.createElement('span');
    exitTitleWrap.className = 'title-with-tip';
    exitTitleWrap.textContent = label('站点出口分流', 'Website exit routing');
    exitTitleWrap.appendChild(cloneTip(label('通过各站点 trace 接口采样实际 HTTPS 出口，对比是否与顶部主出口一致。复制报告时会自动脱敏为字母分组。', 'Samples real HTTPS exits via site trace endpoints and compares them with the main exit. Redacted to letter groups when copying the report.')));
    exitHead.appendChild(exitTitleWrap);
    exitCol.appendChild(exitHead);

    for (const x of webExits) {
      const redactedAddr = x.label ? [x.label, x.family, x.region].filter(Boolean).join(' · ') : unknown;
      const status = x.error ? localizeDetail(x.error) : x.statusCode ? 'HTTP ' + x.statusCode : '';
      const duration = x.statusCode ? (x.latencyMs ? x.latencyMs + ' ms' : '<1 ms') : '';
      diagnosticLines.push([x.name, redactedAddr, status, duration].filter(Boolean).join(' · '));

      const row = document.createElement('div');
      row.className = 'netcheck-site';

      const nameEl = document.createElement('span');
      nameEl.className = 'netcheck-site-name';
      nameEl.textContent = x.name;

      const exitEl = document.createElement('div');
      exitEl.className = 'netcheck-site-exit';

      const pill = document.createElement('span');
      const meta = document.createElement('span');
      meta.className = 'netcheck-site-meta';

      if (x.label) {
        if (!comparable(x)) {
          pill.className = 'netcheck-exit-pill';
          pill.textContent = unknown;
        } else if (x.sameAsMain) {
          pill.className = 'netcheck-exit-pill ok';
          pill.textContent = label('同主出口', 'Main exit');
        } else {
          pill.className = 'netcheck-exit-pill warn';
          pill.textContent = label('独立分流', 'Split exit');
        }
        const ipDisplay = x.ip ? (masked ? maskIP(x.ip) : x.ip) : x.label;
        meta.textContent = [x.family, x.region, ipDisplay].filter(Boolean).join(' · ');
        meta.title = meta.textContent;
      } else {
        pill.className = 'netcheck-exit-pill';
        pill.textContent = x.error || (x.statusCode && x.statusCode !== 200) ? status : unknown;
      }
      exitEl.append(pill, meta);

      const timeEl = document.createElement('span');
      timeEl.className = 'netcheck-site-time';
      timeEl.textContent = (x.error || (x.statusCode && x.statusCode !== 200)) && x.label ? status : duration;

      row.append(nameEl, exitEl, timeEl);
      exitCol.appendChild(row);
    }

    // Right column: Leak check & link facts
    const leakExplain = d.explicit ? proxySkipTip() : label(
      '通过系统网络发送 IPv4 STUN 和 DNS TXT 请求，可能暴露公网地址。未测试浏览器 WebRTC。未收到响应时无法判断是否泄漏。',
      'IPv4 STUN and DNS TXT use the system network and may expose your public IP. Browser WebRTC is not tested. No response is inconclusive.'
    );
    setTip(scopeTip, leakExplain);
    privacyRun.classList.toggle('hidden', !!d.explicit);
    privacyRun.setAttribute('aria-description', leakExplain);

    function addFact(key, value, tone = '', redactedValue = value) {
      const row = document.createElement('div');
      row.className = 'netcheck-fact-row';
      const k = document.createElement('span');
      k.textContent = key;
      const v = document.createElement('span');
      v.className = 'netcheck-fact-val' + (tone ? ' ' + tone : '');
      v.textContent = value;
      row.append(k, v);
      leakFacts.appendChild(row);
      diagnosticLines.push(key + ': ' + redactedValue);
    }

    const v4r = routes[d.route4] || unknown;
    const v6r = routes[d.route6] || unknown;
    addFact(
      label('系统路由', 'Reference routes'),
      v4r === v6r ? v4r : 'IPv4 ' + v4r + ' · IPv6 ' + v6r,
      route6Gap || (!d.explicit && d.route4 === 'other' && reportData.env?.tunActive) ? 'warn' : ''
    );
    if (d.referenceMs) {
      addFact(label('国内对照 (Baidu)', 'Domestic ref (Baidu)'), d.referenceMs + ' ms');
    }

    if (d.explicit) {
      addFact('UDP / DNS', label('已跳过', 'Skipped'), 'muted');
    } else if (leak.state === 'checked') {
      const udpDisplayIP = leak.udpIp ? (masked ? maskIP(leak.udpIp) : leak.udpIp) : '';
      let udpText = unknown;
      let udpTone = 'muted';
      let udpRedacted = unknown;
      switch (leak.udpState) {
        case 'match':
          udpText = label('与主出口一致', 'Matches main exit') + (udpDisplayIP ? ' · ' + udpDisplayIP : '');
          udpTone = 'ok';
          udpRedacted = label('与主出口一致', 'Matches main exit');
          break;
        case 'different':
          udpText = label('与主出口不同', 'Differs from main') + (leak.udpRegion || udpDisplayIP ? ' · ' + [leak.udpRegion, udpDisplayIP].filter(Boolean).join(' ') : '');
          udpTone = 'warn';
          udpRedacted = label('与主出口不同', 'Differs from main') + (leak.udpRegion ? ' (' + leak.udpRegion + ')' : '');
          break;
        case 'local_leak':
          udpText = label('疑似本机公网泄漏', 'Local public IP leak') + (udpDisplayIP ? ' · ' + udpDisplayIP : '');
          udpTone = 'danger';
          udpRedacted = label('疑似本机公网泄漏', 'Local public IP leak');
          break;
      }
      addFact('UDP · STUN (IPv4)', udpText, udpTone, udpRedacted);

      const dnsText = leak.dnsResolver
        ? [leak.dnsResolver, leak.dnsRegion].filter(Boolean).join(' · ')
        : (leak.dnsIp ? (masked ? maskIP(leak.dnsIp) : leak.dnsIp) : unknown);
      const dnsRedacted = leak.dnsResolver
        ? [leak.dnsResolver, leak.dnsRegion].filter(Boolean).join(' · ')
        : (leak.dnsIp ? '[REDACTED]' : unknown);
      addFact(label('上游 DNS', 'Upstream DNS'), dnsText, leak.dnsResolver || leak.dnsIp ? '' : 'muted', dnsRedacted);

      const ecsPrefixText = leak.ecsPrefix ? (masked ? maskPrefix(leak.ecsPrefix) : leak.ecsPrefix) : '';
      let ecsText = unknown;
      let ecsTone = 'muted';
      let ecsRedacted = unknown;
      switch (leak.ecsState) {
        case 'match':
          ecsText = label('匹配主出口', 'Matches exit') + (ecsPrefixText ? ' · ' + ecsPrefixText : '');
          ecsTone = 'ok';
          ecsRedacted = label('匹配主出口', 'Matches exit');
          break;
        case 'different':
          ecsText = label('与主出口不同', 'Differs from exit') + (ecsPrefixText ? ' · ' + ecsPrefixText : '');
          ecsTone = 'warn';
          ecsRedacted = label('与主出口不同', 'Differs from exit');
          break;
        case 'none':
          ecsText = label('未观察到 ECS', 'ECS not observed');
          ecsRedacted = ecsText;
          break;
      }
      addFact('ECS', ecsText, ecsTone, ecsRedacted);
    }

    // Secondary findings (beyond the #1 hero verdict)
    const extraFindings = findings.slice(1);
    if (extraFindings.length) {
      notesBox.classList.remove('hidden');
      for (const f of extraFindings) {
        const item = document.createElement('div');
        item.className = 'netcheck-note-item' + (f.level === 'blocked' ? ' danger' : '');
        const t = document.createElement('strong');
        t.textContent = f.title;
        item.appendChild(t);
        if (f.tip) item.appendChild(cloneTip(f.tip));
        notesBox.appendChild(item);
      }
    }

    // Meaningful run-to-run diff only (suppress minor latency jitter)
    if (previous) {
      const now = snapshot(analysis);
      const changes = [];
      const meaningfulMs = (a, b) => a != null && b != null && Math.abs(b - a) >= 80 && Math.abs(b - a) / Math.max(a, 1) >= 0.3;

      if (previous.count !== now.count) {
        changes.push([label('服务', 'Services'), previous.count + ' → ' + now.count]);
      }
      if (previous.v4 !== now.v4 && (previous.v4 || now.v4)) {
        changes.push(['IPv4', (previous.v4 || '—') + ' → ' + (now.v4 || '—')]);
      }
      if (meaningfulMs(previous.dnsMax, now.dnsMax)) {
        changes.push(['DNS', previous.dnsMax + ' ms → ' + now.dnsMax + ' ms']);
      }
      if (meaningfulMs(previous.googleMs, now.googleMs)) {
        changes.push(['Google', previous.googleMs + ' ms → ' + now.googleMs + ' ms']);
      }
      if (previous.udp && now.udp && previous.udp !== now.udp) {
        const state = { match: label('与主出口一致', 'Matches main exit'), different: label('与主出口不同', 'Differs from main'), local_leak: label('疑似本机公网泄漏', 'Local public IP leak') };
        changes.push(['UDP', (state[previous.udp] || unknown) + ' → ' + (state[now.udp] || unknown)]);
      }
      for (const name of webSites) {
        const b = previous.web[name], a = now.web[name];
        if (b && a && (b.family !== a.family || b.region !== a.region)) {
          changes.push([name, [b.family, b.region].filter(Boolean).join(' ') + ' → ' + [a.family, a.region].filter(Boolean).join(' ')]);
        }
      }

      if (changes.length) {
        diffBox.classList.remove('hidden');
        const title = document.createElement('span');
        title.className = 'netcheck-diff-title';
        title.textContent = label('上次 → 本次', 'Previous → Current');
        diffBox.appendChild(title);
        for (const [k, v] of changes) {
          const chip = document.createElement('span');
          chip.className = 'netcheck-diff-chip';
          const lbl = document.createElement('span');
          lbl.textContent = k;
          const val = document.createElement('strong');
          val.textContent = v;
          chip.append(lbl, val);
          diffBox.appendChild(chip);
          diagnosticLines.push(k + ': ' + v);
        }
      }
    }
  }

  function snapshot({ count, dnsMax, googleMs, webExits, leak }) {
    const web = {};
    for (const x of webExits) {
      if (x.label) web[x.name] = { family: x.family, region: x.region };
    }
    const v4 = reportData?.ipv4?.available ? (reportData.ipv4.countryCode || 'OK') : '';
    return { count, dnsMax, googleMs, web, v4, udp: leak?.state === 'checked' ? leak.udpState : null };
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

  function buildProbeRow(probe, longest) {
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
    name.title = [name.textContent, probe.region].filter(Boolean).join(' · ');
    left.appendChild(name);

    if (probe.region && probe.region !== reportData.ipv4?.countryCode) {
      const reg = document.createElement('span');
      reg.className = 'netcheck-region-tag';
      reg.textContent = probe.region;
      left.appendChild(reg);
    }
    main.appendChild(left);

    const right = document.createElement('div');
    right.className = 'netcheck-row-right';

    const showDetail = probe.status !== 'ok' && probe.detail && probe.hintKey !== 'hint_high_latency';
    if (showDetail) {
      const detail = document.createElement('span');
      detail.className = 'netcheck-row-detail ' + (probe.status || 'error');
      detail.textContent = localizeDetail(probe.detail);
      right.appendChild(detail);
    }

    const timingText = [
      probe.region,
      probe.statusCode && !probe.detail?.includes(String(probe.statusCode)) && 'HTTP ' + probe.statusCode,
      localizeDetail(probe.detail),
      showDetail && probe.latencyMs > 0 && probe.latencyMs + ' ms',
      formatTiming(probe.timing),
    ].filter(Boolean).join(' · ');
    main.title = timingText;

    if (!showDetail && probe.latencyMs > 0) {
      if (longest && probe.status === 'ok') {
        const bar = document.createElement('span');
        bar.className = 'netcheck-time-bar';
        bar.style.setProperty('--length', (100 * probe.latencyMs / longest) + '%');
        bar.setAttribute('aria-hidden', 'true');
        right.appendChild(bar);
      }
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
    btnRetest.setAttribute('aria-label', btnRetest.title + ' ' + name.textContent);
    btnRetest.disabled = runningCheck || runningSpeed || retestingIds.has(probe.id);
    btnRetest.addEventListener('click', () => retestSingle(probe.id));
    right.appendChild(btnRetest);

    main.appendChild(right);
    row.appendChild(main);

    const tip = probeTip(probe);
    if (tip) {
      const tipBadge = cloneTip(tip);
      tipBadge.title = '';
      left.appendChild(tipBadge);
    }

    return row;
  }

  function renderProbes() {
    groupsBox.replaceChildren();
    references.replaceChildren();
    const hasProbes = reportData && Array.isArray(reportData.probes) && reportData.probes.length > 0;
    servicesCard.classList.toggle('hidden', !hasProbes);
    btnCopyReport.classList.toggle('hidden', !hasProbes);
    btnCopyReport.disabled = runningCheck;
    if (!hasProbes) return;

    const probes = reportData.probes;
    const longest = Math.max(0, ...probes.filter(p => p.category !== 'reference' && p.status === 'ok').map(p => p.latencyMs || 0));

    const refs = probes.filter(p => p.category === 'reference');
    references.classList.toggle('hidden', refs.length === 0);
    for (const probe of refs) {
      references.appendChild(buildProbeRow(probe));
    }

    for (const [category, title] of [
      ['core', 'Antigravity'],
      ['ai', label('模型服务', 'Model services')],
      ['custom', label('自定义服务', 'Custom services')],
    ]) {
      const items = probes.filter(p => p.category === category);
      if (!items.length) continue;
      const group = document.createElement('section');
      group.className = 'card netcheck-group';
      const heading = document.createElement('h3');
      heading.className = 'netcheck-group-title';
      const symbol = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      symbol.setAttribute('viewBox', '0 0 24 24');
      symbol.setAttribute('class', 'netcheck-icon');
      symbol.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(symbol.namespaceURI, 'path');
      path.setAttribute('d', category === 'core' ? 'M3 18C9 18 8 5 12 5s3 13 9 13M6 15h12' :
        category === 'ai' ? 'M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5' : 'M4 5h16v5H4z M4 14h16v5H4z');
      symbol.appendChild(path);
      const tally = document.createElement('span');
      tally.className = 'netcheck-tally';
      tally.textContent = items.filter(p => p.status === 'ok').length + '/' + items.length;
      heading.append(symbol, title, tally);
      group.appendChild(heading);

      const list = document.createElement('div');
      if (category === 'custom') {
        group.classList.add('netcheck-custom');
        list.className = 'netcheck-list-grid';
      }
      items.forEach(probe => list.appendChild(buildProbeRow(probe, longest)));
      group.appendChild(list);
      groupsBox.appendChild(group);
    }
  }

  function setSpeedVal(el, num, unit) {
    el.replaceChildren();
    if (!num) {
      el.textContent = '—';
      return;
    }
    const n = document.createElement('span');
    n.textContent = num;
    const u = document.createElement('span');
    u.className = 'netcheck-speed-unit';
    u.textContent = ' ' + unit;
    el.append(n, u);
  }

  function speedBarPct(mbps) {
    if (!mbps || mbps <= 0) return 0;
    return Math.min(100, Math.max(6, Math.round(Math.log10(1 + mbps) / Math.log10(501) * 100)));
  }

  function renderSpeedMetrics(data) {
    const down = data && data.downloadMbps > 0 ? data.downloadMbps : 0;
    const up = data && data.uploadMbps > 0 ? data.uploadMbps : 0;
    setSpeedVal(speedDown, down > 0 ? down.toFixed(2) : '', 'Mbps');
    setSpeedVal(speedUp, up > 0 ? up.toFixed(2) : '', 'Mbps');
    setSpeedVal(speedLatency, data && data.latencyMs > 0 ? String(data.latencyMs) : '', 'ms');
    setSpeedVal(speedJitter, data && data.jitterMs > 0 ? String(data.jitterMs) : '', 'ms');
    if (speedDownBar) speedDownBar.style.width = speedBarPct(down) + '%';
    if (speedUpBar) speedUpBar.style.width = speedBarPct(up) + '%';

    if (speedBadge) {
      if (!runningSpeed && data && !data.error && down > 0) {
        const lat = data.latencyMs || 0;
        const jit = data.jitterMs || 0;
        if (down >= 30 && lat <= 200 && jit <= 30) {
          speedBadge.textContent = label('流畅', 'Fast');
          speedBadge.className = 'netcheck-diag-badge ok';
        } else if (down >= 8 && lat <= 350) {
          speedBadge.textContent = label('良好', 'Good');
          speedBadge.className = 'netcheck-diag-badge ok';
        } else if (down >= 2) {
          speedBadge.textContent = label('一般', 'Fair');
          speedBadge.className = 'netcheck-diag-badge warn';
        } else {
          speedBadge.textContent = label('偏慢', 'Slow');
          speedBadge.className = 'netcheck-diag-badge danger';
        }
      } else {
        speedBadge.className = 'netcheck-diag-badge hidden';
      }
    }
  }

  function setSpeedMsg(text) {
    if (!speedMsg) return;
    speedMsg.textContent = text || '';
    speedMsg.classList.toggle('hidden', !text);
  }

  function clearSpeed() {
    speedData = null;
    speedAtMs = 0;
    setSpeedMsg('');
  }

  // An automatic proxy can change outside the app. Compare the actual route,
  // using unmasked observations only in memory, never the display labels.
  function speedRoute(report) {
    if (!report) return null;
    const v4 = report.ipv4?.ip;
    const v6 = report.ipv6?.ip;
    const cloudflare = report.diagnostics?.exits?.find(x => x.name === 'Cloudflare')?.ip;
    if (!v4 && !v6 && !cloudflare) return null;
    return JSON.stringify([
      report.proxyMode, report.proxyUsed, report.env?.effectiveMode,
      [...(report.env?.tunAdapters || [])].sort(), v4, v6, cloudflare,
    ]);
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

  function renderSpeedCard() {
    const hasSpeedMsg = Boolean(speedMsg && speedMsg.textContent.trim());
    const visible = runningSpeed || Boolean(speedData) || hasSpeedMsg;
    if (speedCard) speedCard.classList.toggle('hidden', !visible);
    btnSpeedStart.classList.toggle('hidden', runningSpeed);
    btnSpeedStop.classList.toggle('hidden', !runningSpeed);
    speedProgress.classList.toggle('hidden', !runningSpeed);
  }

  let lastIdleLayout = null;
  function syncIdleLayout(isIdle) {
    if (panelRoot) panelRoot.classList.toggle('is-idle', isIdle);
    if (idleActions) idleActions.classList.toggle('hidden', !isIdle);
    if (idleCaps) idleCaps.classList.toggle('hidden', !isIdle);
    // Re-inserting a button into its current parent can clear keyboard focus.
    if (lastIdleLayout === isIdle) return;
    if (isIdle) {
      if (idleActions) idleActions.append(btnRun, btnSpeedStart);
      if (envLine) envLine.append(btnProxyToggle);
    } else {
      if (headerActions) headerActions.append(btnCopyReport, btnSpeedStart, btnSpeedStop, btnRun);
      if (heroTop) heroTop.append(btnProxyToggle);
    }
    lastIdleLayout = isIdle;
  }

  function renderAll() {
    syncProxyUI();
    const hasSpeedMsg = Boolean(speedMsg && speedMsg.textContent.trim());
    const isIdle = !reportData && !runningCheck && !runningSpeed && !speedData && !hasSpeedMsg;
    syncIdleLayout(isIdle);
    const analysis = reportData && summarize(reportData);
    renderVerdict(analysis, isIdle);
    renderMetaRow();
    renderIdentityGrid(analysis);
    renderProbes();
    renderDiagnostics(analysis);
    renderSpeedMetrics(speedData);
    renderSpeedCard();
    renderTimestamps();
    btnRun.querySelector('span').textContent = runningCheck ? label('检测中…', 'Checking…') : label('连通检测', 'Connectivity check');
    btnRun.disabled = privacyRun.disabled = runningCheck || runningSpeed || retestingIds.size > 0;
    btnSpeedStart.disabled = runningCheck || runningSpeed || retestingIds.size > 0;
  }

  async function refreshEnv() {
    const app = backend();
    if (!app || typeof app.GetNetworkEnv !== 'function') return;
    try {
      envData = await app.GetNetworkEnv();
      envLoaded = true;
      renderMetaRow();
    } catch (err) {
      statusLine.textContent = networkError(err);
    }
  }

  function networkError(err) {
    return String(err).includes('invalid proxy configuration')
      ? label('代理地址无效，请检查自定义代理或系统代理设置。', 'Invalid proxy configuration. Check your custom or system proxy.')
      : errorText(err);
  }

  function ready() {
    if (proxyMode !== 'custom' || activeProxyURL()) return true;
    statusLine.textContent = networkError('invalid proxy configuration');
    proxyDrawerOpen = true;
    syncProxyUI();
    proxyInput.focus();
    return false;
  }

  function classifyResponse(p) {
    if (Object.hasOwn(apiNames, p.id)) p.name = apiNames[p.id];
    if (p.statusCode === 429 && p.detail !== 'CAPTCHA / risk challenge') {
      p.status = 'warn';
      p.detail = 'Rate limited';
      p.hintKey = '';
    }
  }

  async function runCheck(mode = 'full') {
    const app = backend();
    if (mode === 'privacy' && (!reportData || reportData.diagnostics?.explicit)) return;
    if (!app || typeof app.RunNetworkCheck !== 'function' || runningCheck || runningSpeed || retestingIds.size || !ready()) return;
    runningCheck = true;
    statusLine.textContent = '';
    renderAll();
    try {
      const report = await app.RunNetworkCheck(mode, activeProxyURL());
      if (reportData) previous = snapshot(summarize(reportData));
      report.probes.forEach(classifyResponse);
      const route = speedData && !speedData.error && speedRoute(report);
      if (!route || route !== speedRoute(reportData)) clearSpeed();
      reportData = report;
      details.open = true;
      checkedAtMs = (report && report.checkedAt) || Date.now();
      if (report && report.env) {
        envData = report.env;
        envLoaded = true;
      }
    } catch (err) {
      statusLine.textContent = networkError(err);
    } finally {
      runningCheck = false;
      renderAll();
    }
  }

  async function retestSingle(probeID) {
    const app = backend();
    if (!app || typeof app.RunSingleNetworkProbe !== 'function' || runningCheck || runningSpeed || retestingIds.has(probeID) || !ready()) return;
    retestingIds.add(probeID);
    renderAll();
    try {
      const updated = await app.RunSingleNetworkProbe(probeID, activeProxyURL());
      if (updated && reportData && Array.isArray(reportData.probes)) {
        const idx = reportData.probes.findIndex(p => p.id === probeID);
        classifyResponse(updated);
        if (idx >= 0) reportData.probes[idx] = updated;
        updated.retested = true;
      }
    } catch (err) {
      statusLine.textContent = networkError(err);
    } finally {
      retestingIds.delete(probeID);
      renderAll();
    }
  }

  function wireSpeedEvents() {
    if (eventsWired) return;
    const subscribe = onSpeedProgress || window.runtime?.EventsOn?.bind(window.runtime, 'netcheck:speed');
    if (subscribe) {
      eventsWired = true;
      subscribe(function (p) {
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
    if (!app || typeof app.StartSpeedTest !== 'function' || runningSpeed || runningCheck || retestingIds.size || !ready()) return;
    wireSpeedEvents();
    runningSpeed = true;
    clearSpeed();
    statusLine.textContent = '';
    speedFill.style.width = '5%';
    speedStage.textContent = label('正在测量延迟与抖动…', 'Testing latency…');
    renderAll();
    try {
      const res = await app.StartSpeedTest(activeProxyURL());
      if (res?.canceled) {
        statusLine.textContent = label('测速已取消', 'Speed test canceled');
      } else if (res) {
        if (reportData && res.proxyUsed !== reportData.proxyUsed) {
          clearReport();
          refreshEnv();
        }
        speedData = res;
        speedAtMs = Date.now();
        if (res.error) setSpeedMsg(localizeDetail(res.error));
      }
    } catch (err) {
      setSpeedMsg(networkError(err));
    } finally {
      runningSpeed = false;
      renderAll();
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
      'Regravity Network check (Redacted)',
      'Mode: ' + reportData.mode,
      'Proxy mode: ' + reportData.proxyMode + (reportData.env ? ' (' + reportData.env.effectiveMode + ')' : ''),
      'IPv4 exit: ' + (reportData.ipv4 && reportData.ipv4.available ? (reportData.ipv4.countryCode || 'OK') + ' [REDACTED]' + (reportData.ipv4.asn ? ' · ' + reportData.ipv4.asn : '') : 'Unavailable'),
      'IPv6 exit: ' + (reportData.ipv6 && reportData.ipv6.available ? (reportData.ipv6.countryCode || 'OK') + ' [REDACTED]' : (reportData.ipv6?.error || 'Unverified')),
    ];
    const summary = summarize(reportData);
    for (const f of summary.findings) lines.push('[' + f.level + '] ' + f.title + (f.tip ? ' ' + f.tip : ''));
    lines.push('--- Diagnostics ---');
    lines.push(...diagnosticLines);
    lines.push('Leak check: ' + (summary.leak.state || 'idle'));
    lines.push('--- Probes ---');
    (reportData.probes || []).forEach(p => {
      const name = p.category === 'custom' ? 'Custom service [REDACTED]' : p.name;
      const reg = p.region ? ' [' + p.region + ']' : '';
      const lat = p.latencyMs ? ' ' + p.latencyMs + 'ms' : '';
      lines.push(name + reg + ': ' + p.status + (p.detail ? ' (' + p.detail + ')' : '') + lat + (p.timing ? ' · ' + formatTiming(p.timing) : '') + (p.retested ? ' [retest]' : ''));
    });
    if (speedData && !speedData.error) {
      lines.push('--- Speed ---');
      lines.push('Down: ' + (speedData.downloadMbps || 0) + ' Mbps | Up: ' + (speedData.uploadMbps || 0) + ' Mbps | RTT: ' + (speedData.latencyMs || 0) + ' ms (jitter ' + (speedData.jitterMs || 0) + ' ms)');
    }
    return lines.join('\n');
  }

  function clearReport() {
    if (reportData) previous = snapshot(summarize(reportData));
    reportData = null;
    checkedAtMs = 0;
  }

  function invalidateResults() {
    clearReport();
    statusLine.textContent = '';
    clearSpeed();
    renderAll();
  }

  proxyInput.addEventListener('input', invalidateResults);
  btnProxyToggle.addEventListener('click', () => {
    proxyDrawerOpen = !proxyDrawerOpen;
    syncProxyUI();
  });

  proxyModeGroup.addEventListener('click', e => {
    const btn = e.target.closest('[data-proxy-mode]');
    if (!btn || runningCheck || runningSpeed || retestingIds.size) return;
    if (proxyMode !== btn.dataset.proxyMode) invalidateResults();
    proxyMode = btn.dataset.proxyMode === 'custom' ? 'custom' : 'auto';
    syncProxyUI();
    renderMetaRow();
    if (proxyMode === 'custom') proxyInput.focus();
  });

  btnRun.addEventListener('click', () => runCheck());
  privacyRun.addEventListener('click', () => runCheck('privacy'));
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

  renderAll();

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
