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
            id: 'google_204', name: 'Google 204', category: 'core', status: 'ok',
            detail: 'HTTP 204', latencyMs: 120, jitterMs: 8,
            timing: { dnsMs: 10, tcpMs: 30, tlsMs: 40, ttfbMs: 40, totalMs: 120 }
          },
          {
            id: 'gemini', name: 'Gemini', category: 'ai', status: 'ok', region: 'US',
            detail: 'Supported', latencyMs: 210,
            timing: { dnsMs: 12, tcpMs: 45, tlsMs: 60, ttfbMs: 93, totalMs: 210 }
          },
          {
            id: 'custom:svc1', name: 'My Secret Proxy', category: 'custom', status: 'ok',
            detail: 'Reachable (HTTP 401)', latencyMs: 95,
            timing: { dnsMs: 5, tcpMs: 20, tlsMs: 30, ttfbMs: 40, totalMs: 95 }
          }
        ];
        if (mode === 'full') {
          probes.push({
            id: 'netflix', name: 'Netflix', category: 'streaming', status: 'warn', region: 'US',
            detail: 'Originals only', latencyMs: 310,
            timing: { dnsMs: 15, tcpMs: 60, tlsMs: 80, ttfbMs: 155, totalMs: 310 }
          });
        }
        return {
          mode,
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
          id: probeID, name: 'Gemini', category: 'ai', status: 'blocked', region: 'HK',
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

  // Custom proxy drawer is collapsed by default and opens on click
  check('proxy drawer collapsed', document.getElementById('netcheckProxyDrawer').classList.contains('hidden'), true);
  document.getElementById('netcheckProxyToggle').click();
  check('proxy drawer expanded', document.getElementById('netcheckProxyDrawer').classList.contains('hidden'), false);

  // Switch mode to Full and verify persistence + active pill highlight
  const fullBtn = document.querySelector('#netcheckModeGroup [data-mode="full"]');
  fullBtn.click();
  check('mode saved to localStorage', localStorage.getItem('netcheckMode'), 'full');
  void getComputedStyle(fullBtn).backgroundColor;
  await settle(20);
  for (const animation of fullBtn.getAnimations()) animation.finish();
  check('active segmented button highlighted', getComputedStyle(fullBtn).backgroundColor !== 'rgba(0, 0, 0, 0)', true);

  // Run full check
  document.getElementById('netcheckRun').click();
  await settle(40);
  check('run check called once', checkCalls.length, 1);
  check('run check used full mode', checkCalls[0].mode, 'full');
  check('v4 ip rendered in summary', document.getElementById('netcheckMetaItems').textContent.includes('203.0.113.42'), true);
  check('v6 region rendered in summary', document.getElementById('netcheckMetaItems').textContent.includes('IPv6: HK'), true);
  check('warnings visible', document.getElementById('netcheckWarnings').classList.contains('hidden'), false);
  check('services card visible', document.getElementById('netcheckServicesCard').classList.contains('hidden'), false);
  check('probe rows count', document.querySelectorAll('.netcheck-row').length, 4);
  check('timing tooltip attached on latency', document.querySelector('[data-probe-id="gemini"] .netcheck-row-latency').title.includes('DNS 12ms'), true);
  check('check timestamp shown to second', /\d{2}:\d{2}:\d{2}/.test(document.getElementById('netcheckFooterText').textContent), true);

  // Retest single probe
  document.querySelector('[data-probe-id="gemini"] .netcheck-row-retest').click();
  await settle(40);
  check('single probe called', singleCalls.length, 1);
  check('single probe updated status', document.querySelector('[data-probe-id="gemini"]').classList.contains('status-blocked'), true);
  check('single probe hint rendered', document.querySelector('[data-probe-id="gemini"] .netcheck-row-hint').textContent.length > 0, true);

  // On-demand speed test
  document.getElementById('netcheckSpeedStart').click();
  await settle(40);
  check('speed test called', speedCalls, 1);
  check('speed download shown', document.getElementById('netcheckSpeedDown').textContent, '148.25 Mbps');
  check('speed upload shown', document.getElementById('netcheckSpeedUp').textContent, '42.80 Mbps');
  check('speed timestamp shown to second', document.getElementById('netcheckFooterText').textContent.includes('上次测速'), true);

  // Privacy mask redacts IP, proxy, and custom service name
  const privacy = document.getElementById('accountPrivacy');
  privacy.checked = true;
  privacy.dispatchEvent(new Event('change'));
  await settle(20);
  check('v4 ip masked', document.getElementById('netcheckMetaItems').textContent.includes('203.*.*.42'), true);
  check('system proxy masked', document.getElementById('netcheckMetaItems').textContent.includes('127.0.0.1:7892'), false);
  check('custom service name masked', document.querySelector('[data-probe-id="custom:svc1"] .netcheck-row-name').textContent, '已打码');

  // Copy redacted report never leaks raw IP or custom service name
  document.getElementById('netcheckCopyReport').click();
  await settle(30);
  check('copied report non-empty', copiedText.includes('Regravity Network Check (Redacted)'), true);
  check('copied report hides raw v4 ip', copiedText.includes('203.0.113.42'), false);
  check('copied report hides custom service name', copiedText.includes('My Secret Proxy'), false);

  // Switch to English UI
  const langSelect = document.getElementById('setupLanguage');
  langSelect.value = 'en';
  langSelect.dispatchEvent(new Event('change'));
  await settle(20);
  check('title translated to English', document.getElementById('netcheckTitle').textContent, 'Network check');
  check('run button translated to English', document.getElementById('netcheckRun').textContent, 'Start check');
});
