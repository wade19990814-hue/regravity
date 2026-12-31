const eventHandlers = {};
let envCalls = 0;
let checkCalls = [];
let singleCalls = [];
let speedCalls = 0;
let copiedText = '';

try {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async text => { copiedText = text; } }
  });
} catch { /* fallback to runtime.ClipboardSetText */ }

window.runtime = {
  EventsOn(name, cb) { eventHandlers[name] = cb; },
  ClipboardSetText: async text => { copiedText = text; return true; }
};

window.go = {
  app: {
    App: {
      GetVersion: async () => '5.8.0',
      UpdateWindowReady: async () => {},
      GetLocales: async () => [{ code: 'zh-CN', name: '简体中文', englishName: 'Simplified Chinese', coverage: 100 }],
      GetStatus: async () => ({
        AppDir: 'C:\\Users\\Alice\\AppData\\Local\\Programs\\Antigravity',
        AppVersion: '2.38.0',
        CurrentLanguage: 'zh-CN',
        LocaleName: '简体中文',
        CleanBackupStatus: 'valid',
        SessionMetrics: false,
        EffortSlider: false,
        FloatingHud: false
      }),
      GetCompactRehydrate: async () => ({ enabled: false }),
      GetNetworkEnv: async () => {
        envCalls++;
        return {
          systemProxyEnabled: true,
          systemProxyServer: '127.0.0.1:7892',
          tunActive: true,
          tunAdapters: ['wintun0'],
          effectiveMode: 'system',
          effectiveProxy: 'http://127.0.0.1:7892'
        };
      },
      RunNetworkCheck: async (mode, proxyURL) => {
        checkCalls.push({ mode, proxyURL });
        const probes = [
          {
            id: 'google_204', name: 'Google 204', category: 'reference', status: 'ok',
            detail: 'HTTP 204', latencyMs: 120, jitterMs: 8,
            timing: { dnsMs: 10, tcpMs: 30, tlsMs: 40, ttfbMs: 40, totalMs: 120 }
          },
          {
            id: 'google_oauth', name: 'Google OAuth', category: 'core', status: 'ok',
            detail: 'Reachable', latencyMs: 310
          },
          {
            id: 'antigravity_api', name: 'Gemini API', category: 'ai', status: 'ok',
            detail: 'API reachable', latencyMs: 260
          },
          {
            id: 'gemini', name: 'Gemini Web', category: 'ai', status: 'ok', region: 'US',
            detail: 'Supported', latencyMs: 210,
            timing: { dnsMs: 12, tcpMs: 45, tlsMs: 60, ttfbMs: 93, totalMs: 210 }
          },
          {
            id: 'custom:svc1', name: 'My Secret Proxy', category: 'custom', status: 'ok',
            detail: 'Reachable (HTTP 401)', latencyMs: 95,
            timing: { dnsMs: 5, tcpMs: 20, tlsMs: 30, ttfbMs: 40, totalMs: 95 }
          }
        ];
        return {
          mode,
          diagnostics: {
            route4: 'tun',
            route6: 'tun',
            fakeIp: true,
            referenceMs: 140,
            dns: [
              { host: 'claude.ai', family: 'ip', ms: mode === 'privacy' ? 8 : 11000, repeat: 3, state: 'ok', route: 'tun', virtual: true },
              { host: 'claude.ai', family: 'ip4', ms: 20, repeat: 3, state: 'ok', route: 'tun', virtual: true },
            ],
            exits: [
              { name: 'ChatGPT', ip: '203.0.113.42', label: 'A', sameAsMain: true, family: 'IPv4', region: 'US', statusCode: 200, latencyMs: 215 },
              { name: 'Claude', ip: '2001:db8::99', label: 'B', sameAsMain: false, family: 'IPv6', region: 'HK', statusCode: 200, latencyMs: 321 },
              { name: 'Cloudflare', ip: '203.0.113.42', label: 'A', sameAsMain: true, family: 'IPv4', region: 'US', statusCode: 200, latencyMs: 180 },
            ],
            leak: mode === 'privacy' ? {
              state: 'checked',
              udpState: 'match',
              udpIp: '203.0.113.42',
              udpRegion: 'US',
              dnsResolver: 'Cloudflare Inc (AS13335)',
              dnsRegion: 'US',
              dnsIp: '1.1.1.1',
              ecsState: 'match',
              ecsPrefix: '203.0.113.0/24',
            } : { state: 'idle' }
          },
          proxyMode: proxyURL ? 'custom' : 'auto',
          proxyUsed: proxyURL || 'http://127.0.0.1:7892',
          env: {
            systemProxyEnabled: true,
            systemProxyServer: '127.0.0.1:7892',
            tunActive: true,
            tunAdapters: ['wintun0'],
            effectiveMode: 'system'
          },
          ipv4: { available: true, ip: '203.0.113.42', countryCode: 'US', country: 'United States', city: 'San Jose', asn: 'AS15169', isp: 'ExampleISP', latencyMs: 88 },
          ipv6: { available: true, ip: '2001:db8::99', countryCode: 'HK', country: 'Hong Kong', city: 'Hong Kong', asn: 'AS45102', isp: 'HKISP', latencyMs: 64 },
          dualStackMismatch: true,
          restrictedRegion: true,
          warnings: ['dual_stack_mismatch', 'restricted_region_v6'],
          probes,
          checkedAt: Date.now(),
          durationMs: 420
        };
      },
      RunSingleNetworkProbe: async (probeID, proxyURL) => {
        singleCalls.push({ probeID, proxyURL });
        return {
          id: probeID, name: 'Gemini Web', category: 'ai', status: 'blocked', region: 'HK',
          detail: 'Region restricted', hintKey: 'hint_region_blocked', latencyMs: 180,
          timing: { dnsMs: 8, tcpMs: 32, tlsMs: 50, ttfbMs: 90, totalMs: 180 }
        };
      },
      StartSpeedTest: async () => {
        speedCalls++;
        if (eventHandlers['netcheck:speed']) {
          eventHandlers['netcheck:speed']({ stage: 'download', percent: 50, downloadMbps: 120.5, latencyMs: 42, jitterMs: 4 });
        }
        return {
          proxyUsed: 'http://127.0.0.1:7892',
          downloadMbps: 148.25,
          uploadMbps: 42.8,
          downloadBytes: 16777216,
          uploadBytes: 5242880,
          latencyMs: 39,
          jitterMs: 3,
          durationMs: 2100
        };
      },
      CancelSpeedTest: async () => {}
    }
  }
};

verify(async () => {
  localStorage.clear();
  await settle(180);

  // Switch to Network check tab — should only inspect local env, never auto-run probes
  document.getElementById('navNetcheck').click();
  await settle(40);
  check('netcheck panel visible', document.getElementById('netcheckPanel').classList.contains('hidden'), false);
  check('env fetched on open', envCalls, 1);
  check('no auto probe run', checkCalls.length, 0);
  check('env meta pill rendered', document.getElementById('netcheckMetaItems').textContent.includes('127.0.0.1:7892'), true);
  check('speed card hidden before running', document.getElementById('netcheckSpeedCard').classList.contains('hidden'), true);

  // Custom proxy drawer is collapsed by default and opens on click with visible text input
  check('proxy drawer collapsed', document.getElementById('netcheckProxyDrawer').classList.contains('hidden'), true);
  document.getElementById('netcheckProxyToggle').click();
  check('proxy drawer expanded', document.getElementById('netcheckProxyDrawer').classList.contains('hidden'), false);
  check('proxy input is visible text', document.getElementById('netcheckProxyInput').type, 'text');

  // Run full check directly
  document.getElementById('netcheckRun').click();
  await settle(40);
  check('run check called once', checkCalls.length, 1);
  check('run check used full mode', checkCalls[0].mode, 'full');
  check('identity grid visible after check', document.getElementById('netcheckIdentityGrid').classList.contains('hidden'), false);
  check('v4 ip and ISP rendered in identity card', document.getElementById('netcheckIdentityGrid').textContent.includes('203.0.113.42') && document.getElementById('netcheckIdentityGrid').textContent.includes('ExampleISP'), true);
  check('v6 region rendered in identity card', document.getElementById('netcheckIdentityGrid').textContent.includes('HK'), true);
  const verdictTip = document.getElementById('netcheckVerdictTip');
  verdictTip.focus();
  check('DNS advice on keyboard focus', document.querySelector('.info-tip-pop.is-open')?.textContent.includes('DNS'), true);
  verdictTip.blur();
  check('services card visible', document.getElementById('netcheckServicesCard').classList.contains('hidden'), false);
  check('core, model and custom services visible', document.querySelectorAll('#netcheckGroups .netcheck-row').length, 4);
  check('service count includes custom services and excludes references', document.getElementById('netcheckCount').textContent, '4/4');
  check('reference probe in dedicated reference strip', !!document.querySelector('#netcheckReferences [data-probe-id="google_204"]'), true);
  check('timing tooltip attached on latency', document.querySelector('[data-probe-id="gemini"] .netcheck-row-latency').title.includes('DNS 12ms'), true);
  check('check timestamp shown to second', /\d{2}:\d{2}:\d{2}/.test(document.getElementById('netcheckFooterText').textContent), true);

  check('slow dual-stack resolution takes priority', document.getElementById('netcheckVerdictText').textContent.includes('11000'), true);
  check('diagnostics open after checking', document.getElementById('netcheckDiagnostics').open, true);
  check('exit routing shows same vs split pills and web latency', document.getElementById('netcheckExitCol').textContent.includes('同主出口') && document.getElementById('netcheckExitCol').textContent.includes('独立分流') && document.getElementById('netcheckExitCol').textContent.includes('321 ms'), true);
  check('system probe explains STUN scope', !document.getElementById('netcheckPrivacyRun').classList.contains('hidden') && document.getElementById('netcheckScopeTip').dataset.tip.includes('STUN'), true);

  // Opt-in leak check
  document.getElementById('netcheckPrivacyRun').click();
  await settle(45);
  check('leak check runs privacy mode', checkCalls[1].mode, 'privacy');
  check('comparison shows significant DNS drop', document.getElementById('netcheckDiff').textContent.includes('11000 ms → 8 ms'), true);
  check('leak check renders UDP, upstream DNS, and ECS results', document.getElementById('netcheckLeakFacts').textContent.includes('与主出口一致') && document.getElementById('netcheckLeakFacts').textContent.includes('Cloudflare Inc') && document.getElementById('netcheckLeakFacts').textContent.includes('匹配主出口'), true);
  document.querySelector('#netcheckDiagnostics summary').click();

  // Retest single probe
  document.querySelector('[data-probe-id="gemini"] .netcheck-row-retest').click();
  await settle(40);
  check('single retry keeps manual collapse', document.getElementById('netcheckDiagnostics').open, false);
  check('single probe called', singleCalls.length, 1);
  check('single probe updated status', document.querySelector('[data-probe-id="gemini"]').classList.contains('status-blocked'), true);
  check('single probe hint available', !!document.querySelector('[data-probe-id="gemini"] .info-tip')?.dataset.tip, true);

  // On-demand speed test reveals speed card with 4-tile results
  document.getElementById('netcheckSpeedStart').click();
  await settle(40);
  check('speed test called', speedCalls, 1);
  check('speed card visible after test', document.getElementById('netcheckSpeedCard').classList.contains('hidden'), false);
  check('speed download shown', document.getElementById('netcheckSpeedDown').textContent, '148.25 Mbps');
  check('speed upload shown', document.getElementById('netcheckSpeedUp').textContent, '42.80 Mbps');
  check('speed timestamp shown to second', document.getElementById('netcheckFooterText').textContent.includes('上次测速'), true);

  // Privacy mask redacts IP, proxy, exit IPs, ECS prefix, and custom service name
  const privacy = document.getElementById('accountPrivacy');
  privacy.checked = true;
  privacy.dispatchEvent(new Event('change'));
  await settle(20);
  check('v4 ip masked in identity grid', document.getElementById('netcheckIdentityGrid').textContent.includes('203.*.*.42'), true);
  check('raw v4 ip hidden in exit col', document.getElementById('netcheckExitCol').textContent.includes('203.0.113.42'), false);
  check('raw udp ip hidden in leak facts', document.getElementById('netcheckLeakFacts').textContent.includes('203.0.113.42'), false);
  check('system proxy masked', document.getElementById('netcheckIdentityGrid').textContent.includes('127.0.0.1:7892'), false);
  check('custom service name masked', document.querySelector('[data-probe-id="custom:svc1"] .netcheck-row-name').textContent, '已打码');

  // Copy redacted report never leaks raw IP, ECS prefix, or custom service name
  document.getElementById('netcheckCopyReport').click();
  await settle(30);
  check('copied report non-empty', copiedText.includes('Regravity Network check (Redacted)'), true);
  check('report includes speed for the current route', copiedText.includes('148.25 Mbps'), true);
  check('copied report keeps DNS samples', copiedText.includes('IPv4+6 8/3'), true);
  check('copied report hides raw v4 ip', copiedText.includes('203.0.113.42'), false);
  check('copied report hides custom service name', copiedText.includes('My Secret Proxy'), false);

  // Re-running connectivity check without changing proxy keeps the current speed result
  document.getElementById('netcheckRun').click();
  await settle(40);
  check('speed result preserved across recheck on same proxy', document.getElementById('netcheckSpeedCard').classList.contains('hidden'), false);
  check('speed download still shown', document.getElementById('netcheckSpeedDown').textContent, '148.25 Mbps');

  // Empty custom input must never initiate an automatic request.
  document.querySelector('#netcheckProxyMode [data-proxy-mode="custom"]').click();
  document.getElementById('netcheckRun').click();
  await settle(20);
  check('empty custom proxy blocked', checkCalls.length, 3);
  check('old result dropped on proxy change', document.getElementById('netcheckDiagnostics').classList.contains('hidden'), true);
  check('speed result dropped on proxy change', document.getElementById('netcheckSpeedCard').classList.contains('hidden'), true);

  const app = window.go.app.App;
  const fullCheck = app.RunNetworkCheck;
  app.RunNetworkCheck = async (mode, proxy) => {
    const r = await fullCheck(mode, proxy);
    r.ipv6 = { available: false, error: 'Timeout' };
    r.dualStackMismatch = r.restrictedRegion = false;
    const d = r.diagnostics;
    d.explicit = Boolean(proxy);
    d.dns = [];
    d.exits = d.exits.map(x => x.name === 'ChatGPT' || mode === 'privacy' ?
      { ...x, label: 'A', family: 'IPv4', sameAsMain: true, region: 'US' } : { name: x.name, error: 'Timeout' });
    d.leak = proxy ? {state:'skipped'} : {state:'checked',udpState:'unknown',dnsIp:'1.1.1.1',ecsState:'none'};
    return r;
  };
  document.getElementById('netcheckProxyInput').value = 'http://127.0.0.1:7890';
  document.getElementById('netcheckRun').click();
  await settle(40);
  const leakButton = document.getElementById('netcheckPrivacyRun');
  check('proxy skips DNS and UDP', !leakButton.getClientRects().length && document.getElementById('netcheckLeakFacts').textContent.includes('已跳过'), true);
  check('only one site observed', document.getElementById('netcheckDiagBadge').textContent, '未验证');
  check('IPv6 timeout preserved', document.getElementById('netcheckIdentityGrid').textContent.includes('连接超时'), true);
  document.querySelector('#netcheckProxyMode [data-proxy-mode="auto"]').click();
  document.getElementById('netcheckRun').click();
  await settle(40);
  leakButton.click();
  await settle(40);
  const udp = [...document.querySelectorAll('#netcheckLeakFacts .netcheck-fact-row')].find(el => el.textContent.includes('STUN'));
  check('silent STUN remains unverified despite matching web exits', udp?.textContent.includes('未验证') && document.getElementById('netcheckDiagBadge').textContent === '未验证', true);

  // Changing node outside the app can leave the local proxy and masked IP unchanged.
  const runSpeed = document.getElementById('netcheckSpeedStart');
  const runCheck = document.getElementById('netcheckRun');
  const speedCard = document.getElementById('netcheckSpeedCard');
  const baseline = app.RunNetworkCheck;
  let autoProxy = 'http://127.0.0.1:7892';
  app.RunNetworkCheck = async (...args) => {
    const r = await baseline(...args);
    r.ipv4.ip = '203.0.114.42';
    r.proxyUsed = autoProxy;
    return r;
  };
  runSpeed.click();
  await settle(40);
  runCheck.click();
  await settle(40);
  check('changed exit drops speed with masking on', speedCard.classList.contains('hidden'), true);
  check('previous speed time cleared', document.getElementById('netcheckFooterText').textContent.includes('上次测速'), false);
  document.getElementById('netcheckCopyReport').click();
  await settle(30);
  check('new exit report excludes previous speed', copiedText.includes('--- Speed ---'), false);

  runSpeed.click();
  await settle(40);
  autoProxy = 'http://127.0.0.1:7890';
  runCheck.click();
  await settle(40);
  check('changed automatic proxy drops speed even with same exit', speedCard.classList.contains('hidden'), true);

  app.StartSpeedTest = () => new Promise(resolve => {
    app.CancelSpeedTest = () => resolve({ canceled: true, downloadMbps: 10 });
  });
  runSpeed.click();
  await settle(20);
  document.getElementById('netcheckSpeedStop').click();
  await settle(40);
  check('cancellation closes the partial speed card', speedCard.classList.contains('hidden'), true);
  runCheck.click();
  await settle(40);
  check('recheck after cancellation leaves no empty card or notice', speedCard.classList.contains('hidden') && !document.getElementById('netcheckStatus').textContent, true);

  // Switch to English UI
  const langSelect = document.getElementById('setupLanguage');
  langSelect.value = 'en';
  langSelect.dispatchEvent(new Event('change'));
  await settle(20);
  check('title translated to English', document.getElementById('netcheckTitle').textContent, 'Network check');
  check('run button translated to English', document.getElementById('netcheckRun').textContent, 'Connectivity check');
});
