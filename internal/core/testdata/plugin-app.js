// Simulate the MCP host without reading local sessions or touching Trash.
const sessions = [{ id: 'a', title: 'Alpha' }, { id: 'b', title: 'Beta', archived: true }];
window.addEventListener('message', ({ data }) => {
  if (!data?.method || !data.id) return;
  const { name, arguments: args } = data.params;
  let result = {};
  if (data.method === 'ui/initialize') {
    result = { hostCapabilities: { updateModelContext: {}, message: {} }, hostContext: { locale: 'zh-CN' } };
  } else if (name === 'app_list_sessions') {
    result = { archivedCount: 1, sessions: args.archiveFilter === 'archived' ? sessions.slice(1) : sessions };
  } else if (name === 'app_list_notes') {
    result = { notes: [{id: 'n', title: 'Example', content: 'draft'}] };
  } else if (name === 'app_save_note') {
    check('oversized notes never reach the server', true, false);
  } else if (name === 'app_get_usage_dashboard') {
    result = args.range === 'today' ? { isError: true, content: [{text: 'Range failed'}] } :
      {summary: {}, workspaces: [{workspace: 'Example', total: 12}],
        models: [{model: 'Selected', turns: 3, total: 12, responseModels: [{id: 'vendor/full', turns: 2}]}]};
  } else if (name === 'app_get_network_env') {
    result = { env: { effectiveMode: 'tun', tunActive: true, tunAdapters: ['Mihomo'] } };
  } else if (name === 'app_run_network_check') {
    const explicit = !!args.customProxy;
    result = {
      mode: args.mode, proxyMode: explicit ? 'custom' : 'auto', proxyUsed: args.customProxy,
      ipv4: { available: true, ip: '203.0.113.42', countryCode: 'JP' },
      ipv6: { available: false, error: 'Timeout' },
      probes: [{ id: 'cloud_prod', name: 'Cloud Code', category: 'core', status: 'ok', latencyMs: 123 }],
      diagnostics: {
        explicit, route4: 'tun', route6: 'tun',
        exits: ['ChatGPT', 'Claude', 'Cloudflare'].map(name => ({ name, label: 'A', family: 'IPv4', sameAsMain: true })),
        leak: explicit ? { state: 'skipped' } : args.mode === 'privacy' ?
          { state: 'checked', udpState: 'unknown', dnsIp: '1.1.1.1', ecsState: 'none' } : { state: 'idle' },
      },
    };
  } else if (name === 'app_run_speed_stage') {
    result = { stage: args.stage, proxyUsed: args.customProxy, ...({
      latency: { latencyMs: 42, jitterMs: 5 }, download: { downloadMbps: 32 }, upload: { uploadMbps: 10 }
    })[args.stage] };
  } else if (name === 'app_get_settings') {
    result = { externalSessionsEnabled: true };
  } else if (name === 'app_list_external_sessions') {
    result = { sessions: [{ ...sessions[0], source: 'codex' }], sourceCounts: { codex: 1 }, totalCount: 1 };
  } else if (name === 'app_get_session_detail') {
    result = { ...sessions[0], messages: [{ role: 'user', content: 'Hello', stepIndex: 1 }] };
  } else if (name === 'app_recycle_sessions') {
    check('filtering must not recycle sessions', true, false);
  }
  window.postMessage({ jsonrpc: '2.0', id: data.id, result }, '*');
});

verify(async () => {
  const get = id => document.getElementById(id);
  await settle(350);
  check('idle session footer does not repeat totals', document.querySelector('.status-bar').offsetHeight, 0);
  get('btnToggleCleanMode').click();
  document.querySelector('.session-item-check').click();
  check('selected session enables cleanup', get('btnRecycleSelected').disabled, false);
  document.querySelector('[data-archive="archived"]').click();
  await settle(80);
  check('hidden selections cannot be recycled', get('btnRecycleSelected').disabled, true);
  get('btnToggleCleanMode').click();
  check('one button exits cleanup', get('sessionsBatchBar').classList.contains('hidden'), true);
  document.querySelector('[data-archive="all"]').click();
  await settle(80);
  document.querySelector('.session-item').click();
  await settle(80);
  check('plain messages need no tool or thought filters', document.querySelector('.detail-view-bar').offsetHeight, 0);
  check('attach is the direct action', get('btnAttachHandoff').offsetWidth > 0 && !get('btnCopyHandoff').offsetWidth, true);
  document.querySelector('.session-more').click();
  await settle(80);
  check('menu offers copy, new chat and export', ['btnCopyHandoff', 'btnNewChatHandoff', 'btnExportMd'].every(id => get(id).offsetWidth > 0), true);
  get('sessionMenu').hidePopover();
  get('subNotes').click();
  await settle(80);
  get('btnNewNote').click();
  const newBody = get('noteCreateContent');
  newBody.value = 'a'.repeat(16001);
  newBody.dispatchEvent(new Event('input'));
  get('btnSaveNewNote').click();
  check('oversized new draft retained', newBody.value.length === 16001 && get('btnSaveNewNote').disabled, true);
  get('btnCancelNewNote').click();
  check('cancel clears the length error', get('btnSaveNewNote').disabled, false);
  document.querySelector('#notesList .bookmark-actions button:nth-child(2)').click();
  const editBody = document.querySelector('#notesList textarea');
  editBody.value = 'x'.repeat(16001);
  editBody.dispatchEvent(new Event('input'));
  check('oversized edit cannot be saved', document.querySelector('#notesList .btn-primary').disabled, true);
  get('btnPrivacy').click();
  check('privacy hides the editor', document.querySelector('#notesList textarea'), null);
  get('btnPrivacy').click();
  check('unmask restores the edit', document.querySelector('#notesList textarea').value, editBody.value);
  get('tabUsage').click();
  await settle(80);
  check('only count turns reporting this model ID', document.querySelector('.usage-fp-chip')?.textContent, 'vendor/full ×2');
  check('workspace usage renders', get('workspacesBody').rows.length, 1);
  document.querySelector('#rangeGroup [data-range="today"]').click();
  await settle(80);
  check('usage failure preserves selected range', get('usageStatus').textContent === 'Range failed' &&
    document.querySelector('#rangeGroup [aria-pressed="true"]').dataset.range === '30d', true);
  get('tabImport').click();
  await settle(80);
  check('one external source needs no selector', !get('impSourceGroup').offsetWidth && get('impSummaryPill').textContent.includes('Codex'), true);
  document.querySelector('.imp-row').click();
  await settle(80);
  check('external chat offers direct attach', get('btnImpAttachHandoff').offsetWidth > 0 && !get('btnImpCopyHandoff').offsetWidth, true);
  get('btnLang').click();
  check('single-source summary uses the session count once', get('impSummaryPill').textContent, 'Codex · 1 session');
  get('tabNetwork').click();
  check('one network check entry', !get('btnRefreshTop').offsetWidth && get('netcheckRun').offsetWidth > 0, true);
  get('netcheckRun').click();
  await settle(80);
  check('network overview and expanded diagnostics', get('netcheckCount').textContent === '1/1' && get('netcheckDiagnostics').open, true);
  get('netcheckPrivacyRun').click();
  await settle(80);
  check('inconclusive UDP cannot confirm matched exits', get('netcheckDiagBadge').textContent, 'Unverified');
  get('netcheckSpeedStart').click();
  await settle(150);
  check('staged speed test preserves both transfers', get('netcheckSpeedDown').textContent + '/' + get('netcheckSpeedUp').textContent, '32.00 Mbps/10.00 Mbps');
  get('netcheckProxyToggle').click();
  document.querySelector('#netcheckProxyMode [data-proxy-mode="custom"]').click();
  get('netcheckProxyInput').value = 'http://127.0.0.1:7890';
  get('netcheckRun').click();
  await settle(80);
  check('explicit proxy hides leak action and old speed', !get('netcheckPrivacyRun').offsetWidth && !get('netcheckSpeedCard').offsetWidth, true);
  get('tabFeatures').click();
  check('refresh returns on other tabs', get('btnRefreshTop').offsetWidth > 0, true);
  document.querySelector('#rowMemoryAid .info-tip').focus();
  check('plugin help appears on focus', document.querySelector('.info-tip-pop').textContent, get('memoryAidDesc').textContent);
});
