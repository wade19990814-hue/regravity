// Frontend controller for Regravity.
//
// Field naming follows what Wails actually puts on the wire: types declared
// with json tags (LocaleInfo) arrive lower camel case, while plain structs
// (Status, ApplyResult, RestoreResult) arrive with their Go field names.
(function () {
  'use strict';

  var englishMessages = {
    "未知错误": "Unknown error",
    "取消": "Cancel",
    "知道了": "OK",
    "正在处理...": "Working…",
    "请稍候...": "Please wait…",
    "无法连接": "Disconnected",
    "读取失败": "Could not read status",
    "[错误] 读取状态失败: ": "[Error] Could not read status: ",
    "未检测到 Antigravity 安装位置": "Antigravity installation not found",
    "版本未知": "Unknown version",
    "跟随 Antigravity": "Follow Antigravity",
    "未修改": "Unmodified",
    "打开 Antigravity": "Open Antigravity",
    " 干净备份状态：": " Backup status: ",
    "尚未创建": "Not created yet",
    "校验失败": "Verification failed",
    "已打过补丁": "Already patched",
    "版本不匹配": "Version mismatch",
    "。": ".",
    " 状态文件与实际内容不一致，以 app.asar 的实际内容为准。": " The saved state differs from the installed archive. Showing the archive’s settings.",
    "检测到 Antigravity 已更新（$1 → $2），上次的设置当前未生效。": "Antigravity updated ($1 → $2). Your previous customization is not active.",
    "检测到 Antigravity 已更新，上次的设置当前未生效。": "Antigravity updated. Your previous customization is not active.",
    "检测到 Antigravity 已恢复为官方原版，上次的设置当前未生效。": "Antigravity is back on the original build. Your previous customization is not active.",
    "上次已开启：$1。": "Previously enabled: $1.",
    "供应商和模型暂未适配当前版本；其他增强及会话管理、用量统计仍可正常使用。": "Providers and models are not yet supported on this build. Other features, Sessions, and Session usage still work.",
    "仅载入": "Load only",
    "一键恢复并应用": "Restore & apply",
    "已载入待应用": "Loaded into pending changes",
    "全部开启": "Enable all",
    "全部关闭": "Disable all",
    "暂未适配此版本": "Not supported on this build",
    "会话指标": "Session metrics",
    "思考强度滑块": "Thinking effort slider",
    "悬浮状态条": "Floating status bar",
    "鼠标指针": "Mouse pointer",
    "对话消息图钉": "In-chat message pins",
    "账号与外部模型": "Accounts & external models",
    "应用后会重启 Antigravity": "Applying changes restarts Antigravity",
    "重新检测": "Detect again",
    "选择目录": "Choose folder",
    "重新应用": "Reapply",
    "应用并重启": "Apply and restart",
    "系统默认": "System default",
    "应用后开启": "Will turn on",
    "应用后关闭": "Will turn off",
    "待应用": "Pending",
    "已开启": "Enabled",
    "正在保存…": "Saving…",
    "没有可用的语言包": "No languages available",
    "正在读取语言包...": "Loading languages…",
    "读取语言列表失败": "Could not load languages",
    "[错误] 读取语言列表失败: ": "[Error] Could not load languages: ",
    "[提示] ": "[Notice] ",
    "Antigravity 正在运行": "Antigravity is running",
    "请先手动退出 Antigravity 再试。强制退出会中断正在进行的会话，未保存的编辑可能丢失。": "Quit Antigravity and try again. Forcing it to quit interrupts active sessions and may discard unsaved edits.",
    "[错误] ": "[Error] ",
    "正在应用更改": "Applying changes",
    "正在准备补丁...": "Preparing the patch…",
    "[操作] 应用 ": "[Action] Apply ",
    " · 会话指标": " · Session metrics: ",
    "开启": "On",
    "关闭": "Off",
    " · 思考强度滑块": " · Thinking effort slider: ",
    " · 悬浮状态条": " · Floating status bar: ",
    " · 对话消息图钉": " · In-chat message pins: ",
    " · 账号与外部模型": " · Accounts & external models: ",
    " · 压缩防遗忘：": " · Post-compact memory aid: ",
    " · 高危终端命令二次确认：": " · Confirm destructive shell commands: ",
    " · 敏感文件访问保护：": " · Protect sensitive files: ",
    " · 配套插件：": " · Companion plugin: ",
    "已安装": "Installed",
    "有可用更新": "Update available",
    "检测到本地修改": "Local edits detected",
    "发现新版配套插件，可一键覆盖更新（不会影响你的其他插件）。": "A newer companion plugin bundle is available to install.",
    "检测到本地修改：$1": "Local edits detected: $1",
    "更新插件": "Update plugin",
    "覆盖更新": "Overwrite",
    "确认覆盖本地插件修改？": "Overwrite local plugin edits?",
    "本地修改过的文件（$1）会先移至回收站备份，再更新为随附版本。": "Locally modified files ($1) will be moved to the Recycle Bin first, then replaced with the bundled version.",
    "确认移除配套插件？": "Remove companion plugin?",
    "插件目录（含你本地修改过的文件：$1）将移至回收站，你的书签与插件数据不会受影响。": "The plugin folder (including your local edits: $1) will be moved to the Recycle Bin. Your bookmarks and plugin data stay intact.",
    "移至回收站": "Move to Recycle Bin",
    "强制结束并重试": "Force quit and retry",
    " · 强制退出": " · Force quit",
    "[完成] 已应用 ": "[Done] Applied ",
    "已应用": "Changes applied",
    "请手动打开 Antigravity。": "Open Antigravity to continue.",
    "应用失败": "Could not apply changes",
    "正在还原官方版本": "Restoring original app",
    "正在恢复干净备份并重算校验...": "Restoring and verifying the backup…",
    "已还原": "Original app restored",
    "还原失败": "Could not restore the original app",
    "[操作] 已启动 Antigravity": "[Action] Opened Antigravity",
    "启动失败": "Could not open Antigravity",
    "正在切换安装位置": "Changing installation",
    "请选择 Antigravity 安装目录": "Choose the Antigravity installation folder",
    "切换位置失败": "Could not change location",
    "已复制": "Copied",
    "运行日志已复制到剪贴板。": "Activity log copied to the clipboard.",
    "复制失败": "Copy failed",
    "无法访问剪贴板，请手动选择日志内容。": "Clipboard unavailable. Select the log text and copy it manually.",
    "发现新版本 ": "Update available: ",
    "检查更新": "Check for updates",
    "更多操作": "More actions",
    "[更新] 无法保存检查时间：": "[Update] Could not save the check time: ",
    "GitHub 暂时限制了更新请求，请在 $1 后重试。": "GitHub has limited update requests. Try again after $1.",
    "[更新] ": "[Update] ",
    "[更新] 无法读取更新设置：": "[Update] Could not read update settings: ",
    "保存失败": "Could not save settings",
    "正在检查更新": "Checking for updates",
    "正在查询 GitHub 发布记录…": "Checking GitHub releases…",
    "已是最新版本": "Up to date",
    "当前版本为 ": "Current version: ",
    "当前工具已是最新版本。": "You have the latest version.",
    "当前版本 ": "Current version: ",
    "。更新后将重新打开本工具。": ". Regravity will restart after the update.",
    "检查更新失败": "Could not check for updates",
    "正在下载更新": "Downloading update",
    "正在准备下载…": "Preparing download…",
    "已取消更新": "Update canceled",
    "更新失败": "Update failed",
    "[进度] ": "[Progress] ",
    "已取消更新。": "Update canceled.",
    "正在重启工具": "Restarting Regravity",
    "正在关闭 Antigravity": "Closing Antigravity",
    "正在校验补丁": "Verifying patch",
    "正在准备干净备份": "Preparing original backup",
    "正在校验补丁内容": "Verifying patch contents",
    "设置已生效，无需写回": "Settings already applied",
    "已创建安全备份": "Safety backup created",
    "正在写回 app.asar": "Writing app.asar",
    "正在定位干净备份": "Finding the original backup",
    "正在校验版本": "Verifying version",
    "正在执行另一项操作。": "Another operation is in progress.",
    "请先检查并确认更新版本。": "Check for updates and confirm the version first.",
    "另一个窗口正在更新这个工具，请稍后重试。": "Another Regravity window is updating. Try again later.",
    "等待新版窗口就绪超时。": "The updated window timed out.",
    "新版程序在窗口就绪前退出。": "The updated app closed before its window was ready.",
    "无效的更新下载重定向": "Invalid update download redirect.",
    "GitHub 暂时限制了更新请求，请稍后重试，或打开发布页手动下载。": "GitHub has limited update requests. Try again later or download the update from Releases.",
    "无法比较当前工具与正式发布的版本号。": "Could not compare versions. Open Releases to download the latest version.",
    "获取的发布信息与正式版本不符。": "The release information does not match the expected version.",
    "该版本缺少 Windows 程序或 SHA-256 校验信息。": "The release is missing its Windows executable or checksum.",
    "发布附件的摘要格式无效。": "Invalid release checksum format.",
    "校验文件中缺少 Windows 程序的 SHA-256。": "The checksum file has no entry for the Windows executable.",
    "无效的 SHA-256 校验值。": "Invalid SHA-256 checksum.",
    "下载的文件与发布版本的大小或 SHA-256 不符，请重新下载。": "The downloaded file does not match the published size or checksum. Download it again.",
    "请先确认是否继续。": "Confirm the operation first.",
    "完整更新说明可在 GitHub 发布页查看。": "See the full notes on GitHub Releases.",
    "无法联系 Antigravity，请检查它是否正在运行。": "Could not connect to Antigravity. Check that it is running.",
    "自定义服务配置无法读取，原文件已保留。": "Could not read the custom service settings. The original file was kept.",
    "服务名称已存在。": "A service with this name already exists.",
    "要使用其他地址或协议，请添加新服务。": "Add a new service to use a different address or protocol.",
    "服务未返回模型列表，可手动添加模型 ID。": "The service did not return a model list. You can add model IDs manually.",
    "请输入有效的模型 ID。": "Enter a valid model ID.",
    "此备注已存在。": "This account label already exists.",
    "本机已退出；无法确认远端撤销，请在 ChatGPT 设置中断开连接。": "Signed out on this device. To revoke access, disconnect in ChatGPT settings."
  };
  var diagnosticPatterns = [
    [/^更新请求失败（HTTP (\d+)）$/, "Update request failed (HTTP $1)."],
    [/^程序版本不符，预期 (.+)。$/, "Unexpected version. Expected $1."],
    [/^无法在工具所在目录创建更新记录：(.+)$/, "Could not create an update record: $1"],
    [/^更新记录无效，请检查 (.+)$/, "Invalid update record: $1"],
    [/^上次更新保留的旧版位于 (.+)$/, "Previous version saved at $1"],
    [/^上次更新（(.+) → (.+)）的记录位于 (.+)$/, "Update record ($1 \u2192 $2): $3"],
    [/^请重新打开当前工具再更新：(.+)$/, "Reopen Regravity before updating: $1"],
    [/^新版启动失败（(.+)），可直接打开旧版 (.+)：(.+)$/, "Updated app could not start ($1). Open the previous version at $2: $3"],
    [/^更新失败（(.+)），可直接打开旧版 (.+)：(.+)$/, "Update failed ($1). Open the previous version at $2: $3"],
    [/^已恢复旧版：(.+)$/, "Previous version restored: $1"]
  ];

  var currentStatus = null;
  var statusFailure = null;
  var statusRequest = 0;
  var setupInitialized = false;
  var locales = [];
  var localeNote = '正在读取语言包...';
  var selectedLocale = '';
  var isOperating = false;
  var operationLogs = [];

  var elAppVersionBadge = document.getElementById('appVersionBadge');
  var elSidebarVersion = document.getElementById('sidebarVersion');
  var elNavHome = document.getElementById('navHome');
  var elNavFeatures = document.getElementById('navFeatures');
  var elNavGoogle = document.getElementById('navGoogle');
  var elOpenModels = document.getElementById('openModels');
  var elNavRouting = document.getElementById('navRouting');
  var elNavUsage = document.getElementById('navUsage');
  var elNavSessions = document.getElementById('navSessions');
  var elNavNetcheck = document.getElementById('navNetcheck');
  var elNavSettings = document.getElementById('navSettings');
  var elHomePanel = document.getElementById('homePanel');
  var elFeaturesPanel = document.getElementById('featuresPanel');
  var elUsagePanel = document.getElementById('usagePanel');
  var elSessionsPanel = document.getElementById('sessionsPanel');
  var elNetcheckPanel = document.getElementById('netcheckPanel');
  var elSettingsPanel = document.getElementById('settingsPanel');
  var elNavFeaturesDot = document.getElementById('navFeaturesDot');
  var elNavUpdateDot = document.getElementById('navUpdateDot');
  var elRestoreRow = document.getElementById('restoreRow');
  var elActionRow = document.getElementById('actionRow');
  const elChangeSummary = document.getElementById('changeSummary');
  var elBtnDiscardMain = document.getElementById('btnDiscardMain');
  var elUnsavedModal = document.getElementById('unsavedModal');
  var elCheckUpdate = document.getElementById('btnCheckUpdate');
  var elUpdateStatus = document.getElementById('updateStatus');
  var elUpdateModal = document.getElementById('updateModal');
  var elCancelDownload = document.getElementById('btnCancelDownload');
  var elReleaseFallback = document.getElementById('btnReleaseFallback');
  var offeredVersion = '';
  var elAutoCheck = document.getElementById('autoCheckUpdates');
  var checkInFlight = null;
  var hour = 60 * 60 * 1000;
  var updateCache = {};
  var toolVersion = '';
  var activeView = 'home';
  var pendingView = null;
  var elAppVersion = document.getElementById('appVersion');
  var elAppPathDisplay = document.getElementById('appPathDisplay');
  var elBtnChangePath = document.getElementById('btnChangePath');
  var elStatusPill = document.getElementById('statusPill');
  var elStatusLabel = document.getElementById('statusLabel');
  var elStatusDesc = document.getElementById('statusDesc');
  var elUpdateRecoveryBox = document.getElementById('updateRecoveryBox');
  var elUpdateRecoveryTitle = document.getElementById('updateRecoveryTitle');
  var elUpdateRecoveryDetail = document.getElementById('updateRecoveryDetail');
  var elBtnLoadPreviousSetup = document.getElementById('btnLoadPreviousSetup');
  var elBtnApplyPreviousSetup = document.getElementById('btnApplyPreviousSetup');
  var elProgressBox = document.getElementById('progressBox');
  var elProgressStage = document.getElementById('progressStage');
  var elProgressDetail = document.getElementById('progressDetail');
  var elBtnPrimaryAction = document.getElementById('btnPrimaryAction');
  const featureActions = document.getElementById('featureActions');
  var elBtnSecondaryAction = document.getElementById('btnSecondaryAction');
  var elBtnRestore = document.getElementById('btnRestore');
  var elTranslationLocale = document.getElementById('translationLocale');
  var elTranslationHint = document.getElementById('translationHint');
  var elSessionMetrics = document.getElementById('sessionMetrics');
  var elEffortSlider = document.getElementById('effortSlider');
  var elFloatingHud = document.getElementById('floatingHud');
  const installationButton = document.getElementById('installationButton');
  const featuresVersionChip = document.getElementById('featuresVersionChip');
  const featuresVersionText = document.getElementById('featuresVersionText');
  const statusCard = document.getElementById('statusCard');
  const btnReapply = document.getElementById('btnReapply');
  const cursorButton = document.getElementById('cursorButton');
  const cursorPicker = document.getElementById('cursorPicker');
  const cursorChoices = document.getElementById('cursorChoices');
  const cursorValue = document.getElementById('cursorValue');
  const cursorSystem = document.getElementById('cursorSystem');
  const cursors = regravityCursors();

  // Use the top layer so opening a picker never increases the panel's scroll height.
  function bindPopover(triggers, panel) {
    const buttons = Array.isArray(triggers) ? triggers.filter(Boolean) : [triggers].filter(Boolean);
    let anchor = buttons[0] || null;
    buttons.forEach(btn => btn.addEventListener('click', () => { anchor = btn; }));
    function position() {
      if (!panel.matches(':popover-open')) return;
      const target = (anchor && anchor.getClientRects().length) ? anchor : buttons.find(b => b.getClientRects().length) || anchor;
      if (!target) return;
      const box = target.getBoundingClientRect();
      const width = panel.offsetWidth, height = panel.offsetHeight;
      const x = document.dir === 'rtl' ? box.left : box.right - width;
      const preferredY = box.bottom + height + 14 <= innerHeight ? box.bottom + 6 : box.top - height - 6;
      const y = Math.min(preferredY, innerHeight - height - 8);
      panel.style.left = Math.max(8, Math.min(x, innerWidth - width - 8)) + 'px';
      panel.style.top = Math.max(8, y) + 'px';
    }
    panel.addEventListener('beforetoggle', event => {
      if (event.newState === 'open') requestAnimationFrame(position);
    });
    panel.addEventListener('toggle', position);
    window.addEventListener('resize', position);
    [elHomePanel, elFeaturesPanel].forEach(p => {
      const scroller = p?.querySelector('.panel-scroll');
      if (scroller) scroller.addEventListener('scroll', position, {passive: true});
    });
  }
  bindPopover([installationButton, featuresVersionChip], statusCard);
  bindPopover(cursorButton, cursorPicker);

  cursors.forEach(item => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'cursor-option';
    button.value = item.id;
    button.style.setProperty('--hotspot', item.x + ' ' + item.y);
    button.style.setProperty('--light-art', 'url("data:image/svg+xml;base64,' + btoa(item.svg(false)) + '")');
    button.style.setProperty('--dark-art', 'url("data:image/svg+xml;base64,' + btoa(item.svg(true)) + '")');
    button.addEventListener('click', () => chooseCursor(item.id));
    cursorChoices.append(button);
  });

  const cursorNamesHant = {leaf: '新葉', sail: '飛帆', wisp: '流雲', orbit: '星軌'};

  function cursorName(id) {
    const item = cursors.find(c => c.id === id);
    if (!item) return '';
    if (setupLanguage === 'zh-Hant' && Object.hasOwn(cursorNamesHant, id)) return cursorNamesHant[id];
    return setupLanguage.startsWith('zh') ? item.zh : item.name;
  }

  function selectedCursor() {
    return cursorButton.value;
  }

  function setCursor(id) {
    const current = Array.from(cursorChoices.children).find(button => button.value === id);
    cursorButton.value = current?.value || '';
    cursorValue.textContent = cursorName(id) || t('系统默认');
    cursorButton.title = cursorValue.textContent;
    for (const button of cursorChoices.children) {
      button.textContent = cursorName(button.value);
      button.setAttribute('aria-pressed', String(current === button));
    }
    cursorSystem.disabled = !current;
    const image = cursorButton.querySelector('.pointer-image');
    image.hidden = !current;
    if (current) image.style.cssText = current.style.cssText;
  }

  function chooseCursor(id) {
    cursorPicker.hidePopover();
    setCursor(id);
    renderPrimaryLabel();
    cursorButton.focus({preventScroll: true});
  }
  cursorSystem.addEventListener('click', () => chooseCursor(''));

  var elMessagePins = document.getElementById('messagePins');
  var elAccountModelsFeature = document.getElementById('accountModelsFeature');
  var elEffortSliderDetail = document.getElementById('effortSliderDetail');
  var elFloatingHudDetail = document.getElementById('floatingHudDetail');
  var elSessionMetricsDetail = document.getElementById('sessionMetricsDetail');
  var elMessagePinsDetail = document.getElementById('messagePinsDetail');
  var elAccountModelsFeatureDetail = document.getElementById('accountModelsFeatureDetail');
  var elBtnToggleAllClientFeatures = document.getElementById('btnToggleAllClientFeatures');
  var elCompactRehydrate = document.getElementById('compactRehydrate');
  var elCompactRehydrateDetail = document.getElementById('compactRehydrateDetail');
  var compactRehydrateBusy = false;
  var elGuardDangerousCmd = document.getElementById('guardDangerousCmd');
  var elGuardDangerousCmdDetail = document.getElementById('guardDangerousCmdDetail');
  var elGuardSensitiveFiles = document.getElementById('guardSensitiveFiles');
  var elGuardSensitiveFilesDetail = document.getElementById('guardSensitiveFilesDetail');
  var hookExtrasBusy = false;
  var hookExtrasSavingKey = '';
  var elCompanionPluginSection = document.getElementById('companionPluginSection');
  var elCompanionPlugin = document.getElementById('companionPlugin');
  var elCompanionPluginDetail = document.getElementById('companionPluginDetail');
  var elCompanionPluginTray = document.getElementById('companionPluginTray');
  var elCompanionPluginSubrow = document.getElementById('companionPluginSubrow');
  var elCompanionPluginDot = document.getElementById('companionPluginDot');
  var elCompanionPluginNote = document.getElementById('companionPluginNote');
  var elBtnCompanionPluginUpdate = document.getElementById('btnCompanionPluginUpdate');
  var companionPluginState = null;
  var companionPluginBusy = false;
  var companionOverwritePromptedSig = '';
  var elLogModal = document.getElementById('logModal');
  var elLogContent = document.getElementById('logContent');
  var elBtnCopyLogs = document.getElementById('btnCopyLogs');
  var elBtnCloseLogs = document.getElementById('btnCloseLogs');
  var elRestoreConfirmModal = document.getElementById('restoreConfirmModal');
  var elMsgModal = document.getElementById('msgModal');
  var elMsgTitle = document.getElementById('msgTitle');
  var elMsgBody = document.getElementById('msgBody');
  var elBtnMsgLogs = document.getElementById('btnMsgLogs');
  var elBtnMsgOk = document.getElementById('btnMsgOk');
  var elBtnForceRetry = document.getElementById('btnForceRetry');

  var languageSelect = document.getElementById('setupLanguage');
  var themeGroup = document.getElementById('themeModeGroup');
  var setupTheme = 'system';
  var darkMediaQuery = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  try {
    var savedTheme = localStorage.getItem('setupTheme');
    if (savedTheme === 'system' || savedTheme === 'light' || savedTheme === 'dark') setupTheme = savedTheme;
  } catch (err) { /* Keep system default when storage is unavailable. */ }

  function syncNativeWindowTheme() {
    var rt = window.runtime;
    if (!rt) return;
    var effectiveDark = setupTheme === 'dark' || (setupTheme === 'system' && Boolean(darkMediaQuery && darkMediaQuery.matches));
    try {
      if (setupTheme === 'dark') {
        if (typeof rt.WindowSetDarkTheme === 'function') rt.WindowSetDarkTheme();
      } else if (setupTheme === 'light') {
        if (typeof rt.WindowSetLightTheme === 'function') rt.WindowSetLightTheme();
      } else {
        if (typeof rt.WindowSetSystemDefaultTheme === 'function') rt.WindowSetSystemDefaultTheme();
      }
      if (typeof rt.WindowSetBackgroundColour === 'function') {
        if (effectiveDark) rt.WindowSetBackgroundColour(20, 22, 26, 255);
        else rt.WindowSetBackgroundColour(245, 246, 249, 255);
      }
    } catch (err) { /* Ignore runtime theme errors in headless/browser tests. */ }
  }

  function syncResolvedTheme() {
    var dark = setupTheme === 'dark' || (setupTheme === 'system' && Boolean(darkMediaQuery && darkMediaQuery.matches));
    document.documentElement.dataset.resolvedTheme = dark ? 'dark' : 'light';
  }

  function applySetupTheme(mode, persist) {
    setupTheme = (mode === 'light' || mode === 'dark') ? mode : 'system';
    if (setupTheme === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = setupTheme;
    syncResolvedTheme();
    if (themeGroup) {
      Array.from(themeGroup.querySelectorAll('button[data-theme-value]')).forEach(function (btn) {
        btn.setAttribute('aria-pressed', btn.dataset.themeValue === setupTheme ? 'true' : 'false');
      });
    }
    if (persist) {
      try { localStorage.setItem('setupTheme', setupTheme); } catch (err) { /* Session only. */ }
    }
    syncNativeWindowTheme();
  }

  if (themeGroup) {
    themeGroup.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('button[data-theme-value]') : null;
      if (!btn || !themeGroup.contains(btn)) return;
      applySetupTheme(btn.dataset.themeValue, true);
    });
  }
  if (darkMediaQuery && typeof darkMediaQuery.addEventListener === 'function') {
    darkMediaQuery.addEventListener('change', function () {
      if (setupTheme === 'system') {
        syncResolvedTheme();
        syncNativeWindowTheme();
      }
    });
  }
  applySetupTheme(setupTheme, false);

  var setupLanguage = 'zh-CN';
  try {
    var savedLanguage = localStorage.getItem('setupLanguage');
    if (Array.from(languageSelect.options).some(option => option.value === savedLanguage)) setupLanguage = savedLanguage;
  } catch (err) { /* Keep the default when storage is unavailable. */ }

  var staticLabels = [];
  document.querySelectorAll('[data-en], [data-en-title]').forEach(function (element) {
    if (element.hasAttribute('data-en')) {
      staticLabels.push({element: element, attribute: 'textContent', chinese: element.textContent, english: element.dataset.en});
    }
    if (element.hasAttribute('data-en-title')) {
      staticLabels.push({element: element, attribute: 'title', chinese: element.title, english: element.dataset.enTitle});
    }
  });

  var setupLocalesPromise = null;
  function ensureSetupLocalesLoaded() {
    if (typeof window.setupMessages !== 'undefined' || typeof setupMessages !== 'undefined') {
      return Promise.resolve();
    }
    if (setupLocalesPromise) return setupLocalesPromise;
    setupLocalesPromise = new Promise(function (resolve) {
      var script = document.createElement('script');
      script.src = 'setup-locales.js';
      script.onload = function () { resolve(); };
      script.onerror = function () { setupLocalesPromise = null; resolve(); };
      document.head.appendChild(script);
    });
    return setupLocalesPromise;
  }

  function fromEnglish(text) {
    if (setupLanguage === 'en') return text;
    var table = typeof setupMessages !== 'undefined' ? setupMessages : window.setupMessages;
    return table?.[setupLanguage]?.[text] ?? text;
  }

  function t(text) {
    return setupLanguage !== 'zh-CN' && Object.hasOwn(englishMessages, text) ? fromEnglish(englishMessages[text]) : text;
  }

  function tf(text) {
    var args = Array.prototype.slice.call(arguments, 1);
    return t(text).replace(/\$(\d+)/g, function (match, idx) {
      var i = Number(idx) - 1;
      return i >= 0 && i < args.length ? String(args[i]) : match;
    });
  }

  function translateDiagnostic(message) {
    if (setupLanguage === 'zh-CN') return message;
    return message.split('\n').map(function (line) {
      if (Object.hasOwn(englishMessages, line)) return t(line);
      for (var [pattern, replacement] of diagnosticPatterns) {
        const match = pattern.exec(line);
        if (match) {
          return fromEnglish(replacement).replace(/\$(\d+)/g, (_, index) => translateDiagnostic(match[index]));
        }
      }
      return line;
    }).join('\n');
  }

  function renderSetupLanguage() {
    if (setupLanguage !== 'zh-CN' && setupLanguage !== 'en' && typeof setupMessages === 'undefined' && typeof window.setupMessages === 'undefined') {
      ensureSetupLocalesLoaded().then(function () {
        if (typeof setupMessages !== 'undefined' || typeof window.setupMessages !== 'undefined') renderSetupLanguage();
      });
      return;
    }
    document.documentElement.lang = setupLanguage;
    document.documentElement.dir = setupLanguage === 'ar' ? 'rtl' : 'ltr';
    if (elUpdateStatus.textContent) elUpdateStatus.textContent = t('已取消更新');
    languageSelect.value = setupLanguage;
    languageSelect.lang = setupLanguage;
    languageSelect.setAttribute('aria-label', setupLanguage === 'zh-CN' ? '设置窗口语言' : fromEnglish('Setup language'));
    if (themeGroup) themeGroup.setAttribute('aria-label', setupLanguage === 'zh-CN' ? '外观主题' : fromEnglish('Appearance'));
    staticLabels.forEach(function (label) {
      label.element[label.attribute] = setupLanguage === 'zh-CN' ? label.chinese : fromEnglish(label.english);
    });
    setCursor(selectedCursor());
    accountsPanel.languageChanged();
    usagePanel.languageChanged();
    sessionsPanel.languageChanged();
    netcheckPanel.languageChanged();
    homePanel.languageChanged();
    renderUpdateNotice();
    renderLogs();
    renderStatus();
    renderTranslationLocale();
  }

  languageSelect.addEventListener('change', function () {
    setupLanguage = languageSelect.value;
    try { localStorage.setItem('setupLanguage', setupLanguage); } catch (err) { /* Session only. */ }
    renderSetupLanguage();
  });

  function backend() {
    return window.go?.app?.App ?? null;
  }

  function syncActionRowVisibility() {
    const showActions = (activeView === 'features' || (activeView === 'home' && statusFailure)) &&
      (statusFailure || !elBtnPrimaryAction.classList.contains('hidden'));
    elActionRow.classList.toggle('hidden', !isOperating && !showActions);
  }

  var navViews = [
    ['home', elNavHome, elHomePanel],
    ['features', elNavFeatures, elFeaturesPanel],
    ['google', elNavGoogle, null],
    ['models', elOpenModels, null],
    ['routing', elNavRouting, null],
    ['usage', elNavUsage, elUsagePanel],
    ['sessions', elNavSessions, elSessionsPanel],
    ['netcheck', elNavNetcheck, elNetcheckPanel],
    ['settings', elNavSettings, elSettingsPanel],
  ];

  function applyNavState(next) {
    activeView = next;
    navViews.forEach(function (entry) {
      entry[1].tabIndex = next === entry[0] ? 0 : -1;
      entry[1].setAttribute('aria-selected', String(next === entry[0]));
      if (entry[2]) entry[2].classList.toggle('hidden', next !== entry[0]);
    });
    syncActionRowVisibility();
  }

  const accountViews = ['models', 'routing', 'google'];
  function switchView(target, forceLeave) {
    if (isOperating || target === activeView) return;
    const leavingAccounts = accountViews.includes(activeView) && !accountViews.includes(target);
    const pending = leavingAccounts && !forceLeave ? accountsPanel.pendingPages() : [];
    if (pending.length) {
      document.getElementById('unsavedPages').textContent = pending.join(' · ');
      pendingView = target;
      elUnsavedModal.showModal();
      document.getElementById('btnUnsavedStay').focus();
      return;
    }
    try { localStorage.setItem('setupView', target); } catch (err) { /* Session only. */ }
    const prev = activeView;
    if (prev === 'home' && target !== 'home') {
      homePanel.toggle(false);
    }
    if (prev === 'usage' && target !== 'usage') {
      usagePanel.toggle(false);
    }
    if (prev === 'sessions' && target !== 'sessions') {
      sessionsPanel.toggle(false);
    }
    if (prev === 'netcheck' && target !== 'netcheck') {
      netcheckPanel.toggle(false);
    }
    if (accountViews.includes(target)) {
      applyNavState(target);
      accountsPanel.toggle(true, target === 'google' ? 'google' : target === 'routing' ? 'routing' : 'providers');
      return;
    }
    if (leavingAccounts) {
      accountsPanel.toggle(false);
    }
    applyNavState(target);
    if (target === 'home') {
      homePanel.toggle(true);
    }
    if (target === 'usage') {
      usagePanel.toggle(true);
    }
    if (target === 'sessions') {
      sessionsPanel.toggle(true);
    }
    if (target === 'netcheck') {
      netcheckPanel.toggle(true);
    }
  }

  function hasPendingNonModelChanges() {
    if (!currentStatus) return false;
    return Boolean(
      (selectedLocale && currentStatus.CurrentLanguage !== selectedLocale) ||
      Boolean(currentStatus.SessionMetrics) !== elSessionMetrics.checked ||
      Boolean(currentStatus.EffortSlider) !== elEffortSlider.checked ||
      Boolean(currentStatus.FloatingHud) !== elFloatingHud.checked ||
      (currentStatus.CursorStyle || '') !== selectedCursor() ||
      (elMessagePins ? Boolean(currentStatus.MessagePins) !== elMessagePins.checked : false)
    );
  }

  async function applyUnifiedWithModels(enabled, force) {
    var app = backend();
    if (!app) return;
    if (isOperating) throw new Error(t('正在执行另一项操作。'));
    var prevChecked = elAccountModelsFeature ? elAccountModelsFeature.checked : Boolean(currentStatus?.AccountModels);
    if (elAccountModelsFeature) elAccountModelsFeature.checked = Boolean(enabled);
    var code = selectedLocale || currentStatus?.CurrentLanguage || 'en';
    var metrics = elSessionMetrics.checked;
    var slider = elEffortSlider.checked;
    var hud = elFloatingHud.checked;
    var pins = elMessagePins ? elMessagePins.checked : Boolean(currentStatus?.MessagePins);
    var cursor = selectedCursor();
    try {
      setOperatingState(true, t('正在应用更改'), t('正在准备补丁...'));
      appendLog('apply-start', t('[操作] 应用 ') + localeLabel(code) + t(' · 会话指标') + (metrics ? t('开启') : t('关闭')) +
        t(' · 思考强度滑块') + (slider ? t('开启') : t('关闭')) +
        t(' · 悬浮状态条') + (hud ? t('开启') : t('关闭')) +
        t(' · 对话消息图钉') + (pins ? t('开启') : t('关闭')) +
        ' · ' + t('鼠标指针') + ' ' + (cursorName(cursor) || t('关闭')) +
        t(' · 账号与外部模型') + (enabled ? t('开启') : t('关闭')) + (force ? t(' · 强制退出') : ''));
      var result = await app.ApplyCustomization(code, metrics, slider, hud, pins, Boolean(enabled), true, Boolean(force), cursor);
      appendLog('apply-complete', t('[完成] 已应用 ') + localeLabel(code));
      return result;
    } catch (err) {
      if (elAccountModelsFeature) elAccountModelsFeature.checked = prevChecked;
      throw err;
    } finally {
      setOperatingState(false);
    }
  }

  const accountsPanel = createAccountsPanel({
    backend, status: () => currentStatus, refresh: refreshStatus,
    label: (zh, en) => setupLanguage === 'zh-CN' ? zh : fromEnglish(en),
    errorText, showOperationError, copyText,
    hasPendingSetup: hasPendingNonModelChanges,
    applyWithModels: applyUnifiedWithModels,
    onToggle(open) {
      if (!open && (activeView === 'models' || activeView === 'google' || activeView === 'routing')) applyNavState('home');
    }
  });
  function formatShortTime(ms) {
    if (!ms) return '—';
    return new Intl.DateTimeFormat(setupLanguage, {
      month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
    }).format(new Date(ms));
  }
  const usagePanel = createUsagePanel({
    backend,
    label: (zh, en) => setupLanguage === 'zh-CN' ? zh : fromEnglish(en),
    getLanguage: () => setupLanguage,
    formatShortTime,
    errorText,
    onOpenSession(sessionId) {
      if (!sessionId) return;
      sessionsPanel.openSession(sessionId);
      switchView('sessions');
    }
  });
  const sessionsPanel = createSessionsPanel({
    backend,
    label: (zh, en) => setupLanguage === 'zh-CN' ? zh : fromEnglish(en),
    getLanguage: () => setupLanguage,
    formatShortTime,
    copyText,
    errorText
  });
  let sharedNetEnvPromise = null;
  function getSharedNetworkEnv() {
    const app = backend();
    if (!app || typeof app.GetNetworkEnv !== 'function') return Promise.resolve(null);
    if (!sharedNetEnvPromise) {
      sharedNetEnvPromise = app.GetNetworkEnv().catch(err => {
        sharedNetEnvPromise = null;
        throw err;
      });
    }
    return sharedNetEnvPromise;
  }
  const netcheckPanel = createNetcheckPanel({
    backend: () => {
      const app = backend();
      return app ? Object.assign(Object.create(app), { GetNetworkEnv: getSharedNetworkEnv }) : null;
    },
    label: (zh, en) => setupLanguage === 'zh-CN' ? zh : fromEnglish(en),
    copyText,
    isPrivacyOn: () => Boolean(document.getElementById('accountPrivacy')?.checked),
    errorText
  });
  const homePanel = createHomePanel({
    backend: () => {
      const app = backend();
      return app ? Object.assign(Object.create(app), { GetNetworkEnv: getSharedNetworkEnv }) : null;
    },
    label: (zh, en) => setupLanguage === 'zh-CN' ? zh : fromEnglish(en),
    isPrivacyOn: () => Boolean(document.getElementById('accountPrivacy')?.checked),
    getStatus: () => currentStatus,
    getExtras: () => ({
      statusFailure,
      compactRehydrate: Boolean(elCompactRehydrate?.checked),
      companionPlugin: companionPluginState,
      guardDangerous: Boolean(elGuardDangerousCmd?.checked),
      guardSensitive: Boolean(elGuardSensitiveFiles?.checked),
    }),
    cursorName,
    localeLabel,
    onNavigate: (target, focusTab) => {
      const previous = activeView;
      switchView(target);
      if (focusTab && activeView === target && activeView !== previous) {
        navViews.find(([name]) => name === target)?.[1].focus();
      }
    },
    onOpenSession(sessionId) {
      if (!sessionId) return;
      sessionsPanel.openSession(sessionId);
      switchView('sessions');
    },
    onOpenSessionsSubView(sub) {
      sessionsPanel.openSubView(sub);
      switchView('sessions');
    },
  });
  function errorText(err) {
    if (!err) return t('未知错误');
    if (err.key) return providerDiagnostics.format(setupLanguage, err) || err.detail || err.key;
    let message = typeof err === 'string' ? err : err.message || String(err);
    const prefix = 'regravity:diagnostic:';
    if (message.startsWith(prefix)) {
      try {
        const payload = JSON.parse(message.slice(prefix.length));
        const localized = providerDiagnostics.format(setupLanguage, payload.diagnostic);
        if (localized) return localized;
        message = payload.message || message;
      } catch { /* Older runtimes can return plain error text. */ }
    }
    return message === 'antigravity_not_found' ? t('未检测到 Antigravity 安装位置') : translateDiagnostic(message);
  }

  const logPrivacy = document.getElementById('accountPrivacy');
  function maskPathForPrivacy(rawPath) {
    if (!rawPath || !logPrivacy.checked) return rawPath || '';
    return String(rawPath)
      .replace(/^[A-Za-z]:([\\/])Users\1[^\\/]+\1AppData\1Local(?=\1|$)/i, '%LOCALAPPDATA%')
      .replace(/^[A-Za-z]:([\\/])Users\1[^\\/]+(?=\1|$)/i, '%USERPROFILE%');
  }
  logPrivacy.addEventListener('change', function () {
    renderLogs();
    renderStatus();
    netcheckPanel.privacyChanged();
    homePanel.privacyChanged();
  });
  function renderLogs() {
    const hidden = setupLanguage === 'zh-CN' ? '详情已打码' : fromEnglish('Details hidden');
    elBtnCopyLogs.disabled = operationLogs.length === 0;
    elLogContent.textContent = operationLogs.length
      ? operationLogs.map(entry => logPrivacy.checked ? entry.summary || hidden : entry.line).join('\n')
      : setupLanguage === 'zh-CN' ? '暂无操作日志。' : fromEnglish('No activity yet.');
  }
  function appendLog(event, line, summary) {
    operationLogs.push({event, line, summary});
    renderLogs();
    elLogContent.scrollTop = elLogContent.scrollHeight;
  }

  function showMessage(title, body, showLogs, retry, confirmLabel) {
    elReleaseFallback.classList.add('hidden');
    elMsgTitle.textContent = title;
    elMsgBody.textContent = body;
    elBtnMsgLogs.classList.toggle('hidden', !showLogs);
    elBtnMsgOk.textContent = retry ? t('取消') : t('知道了');
    elBtnMsgOk.className = retry ? 'btn btn-ghost' : 'btn btn-primary';
    elBtnForceRetry.textContent = confirmLabel || t('强制结束并重试');
    elBtnForceRetry.classList.toggle('hidden', !retry);
    elBtnForceRetry.onclick = retry ? function () {
      elMsgModal.close();
      retry();
    } : null;
    elMsgModal.showModal();
    elBtnMsgOk.focus();
  }

  function setProgressDetail(detail) {
    elProgressDetail.textContent = detail;
    elProgressDetail.title = detail;
  }

  function setOperatingState(operating, stage, detail) {
    isOperating = operating;
    [elNavHome, elNavFeatures, elNavGoogle, elOpenModels, elNavRouting, elNavUsage, elNavSessions, elNavNetcheck, elNavSettings, elBtnDiscardMain].forEach(function (btn) {
      if (btn) btn.disabled = operating;
    });
    if (operating) {
      statusCard.hidePopover();
      cursorPicker.hidePopover();
      elProgressBox.classList.remove('hidden');
      elProgressStage.textContent = stage || t('正在处理...');
      setProgressDetail(detail || t('请稍候...'));
    } else {
      elProgressBox.classList.add('hidden');
    }
    [elBtnPrimaryAction, elBtnSecondaryAction, elBtnRestore, elBtnChangePath, elBtnLoadPreviousSetup, elBtnApplyPreviousSetup, elBtnToggleAllClientFeatures, elCheckUpdate, languageSelect].forEach(function (btn) {
      if (btn) btn.disabled = operating;
    });
    syncActionRowVisibility();
    renderPrimaryLabel();
  }

  function isCustomized(st) {
    return !!(st && (st.AccountModels || st.SessionMetrics || st.EffortSlider || st.FloatingHud || st.MessagePins || st.CursorStyle || st.CurrentLanguage && st.CurrentLanguage !== 'en'));
  }

  function hasSavedCustomization(prev) {
    if (!prev) return false;
    if (prev.Language && prev.Language !== 'en' && prev.Language !== 'unknown') return true;
    return Boolean(prev.HasFeatures && (prev.SessionMetrics || prev.EffortSlider || prev.FloatingHud || prev.MessagePins || prev.CursorStyle || prev.AccountModels));
  }

  function getRestorablePreviousItems(prev, st) {
    if (!prev) return [];
    const items = [];
    if (prev.Language && prev.Language !== 'en' && prev.Language !== 'unknown') {
      const match = locales.find(function (loc) { return loc.code === prev.Language; });
      items.push(match ? match.name : prev.Language);
    }
    if (prev.HasFeatures) {
      if (prev.SessionMetrics) items.push(t('会话指标'));
      if (prev.EffortSlider) items.push(t('思考强度滑块'));
      if (prev.FloatingHud) items.push(t('悬浮状态条'));
      if (prev.MessagePins) items.push(t('对话消息图钉'));
      if (prev.CursorStyle) items.push(t('鼠标指针') + ' · ' + cursorName(prev.CursorStyle));
      if (prev.AccountModels && st?.AccountModelsSupported !== false) items.push(t('账号与外部模型'));
    }
    return items;
  }

  function loadPreviousSetup(prev) {
    if (!prev) return;
    if (prev.Language && prev.Language !== 'unknown') {
      selectedLocale = prev.Language;
    }
    if (prev.HasFeatures) {
      elSessionMetrics.checked = Boolean(prev.SessionMetrics);
      elEffortSlider.checked = Boolean(prev.EffortSlider);
      elFloatingHud.checked = Boolean(prev.FloatingHud);
      if (elMessagePins) elMessagePins.checked = Boolean(prev.MessagePins);
      setCursor(prev.CursorStyle);
      if (elAccountModelsFeature) {
        elAccountModelsFeature.checked = Boolean(prev.AccountModels && currentStatus?.AccountModelsSupported !== false);
      }
    }
  }

  function isPreviousSetupLoaded(prev, st) {
    if (!prev) return false;
    const targetLocale = prev.Language && prev.Language !== 'unknown' ? prev.Language : 'en';
    if (selectedLocale !== targetLocale) return false;
    if (prev.HasFeatures) {
      if (Boolean(prev.SessionMetrics) !== elSessionMetrics.checked) return false;
      if (Boolean(prev.EffortSlider) !== elEffortSlider.checked) return false;
      if (Boolean(prev.FloatingHud) !== elFloatingHud.checked) return false;
      if ((prev.CursorStyle || '') !== selectedCursor()) return false;
      if (elMessagePins && Boolean(prev.MessagePins) !== elMessagePins.checked) return false;
      if (elAccountModelsFeature) {
        const expectedModels = Boolean(prev.AccountModels && st?.AccountModelsSupported !== false);
        if (expectedModels !== elAccountModelsFeature.checked) return false;
      }
    }
    return true;
  }

  function renderUpdateRecovery(st) {
    if (!elUpdateRecoveryBox) return false;
    const prev = st?.PreviousSetup;
    const show = Boolean(st && st.StateIsStale && !isCustomized(st) && hasSavedCustomization(prev));
    elUpdateRecoveryBox.classList.toggle('hidden', !show);
    if (!show) return false;

    if (prev.AppVersion && st.AppVersion && prev.AppVersion !== st.AppVersion) {
      elUpdateRecoveryTitle.textContent = t('检测到 Antigravity 已更新（$1 → $2），上次的设置当前未生效。')
        .replace('$1', 'v' + prev.AppVersion)
        .replace('$2', 'v' + st.AppVersion);
    } else if (st.CleanBackupStatus === 'version-mismatch') {
      elUpdateRecoveryTitle.textContent = t('检测到 Antigravity 已更新，上次的设置当前未生效。');
    } else {
      elUpdateRecoveryTitle.textContent = t('检测到 Antigravity 已恢复为官方原版，上次的设置当前未生效。');
    }

    const restorable = getRestorablePreviousItems(prev, st);
    const sep = (setupLanguage === 'zh-CN' || setupLanguage === 'zh-Hant' || setupLanguage === 'ja') ? '、' : ', ';
    const details = [];
    if (restorable.length) {
      details.push(t('上次已开启：$1。').replace('$1', restorable.join(sep)));
    }
    if (prev.HasFeatures && prev.AccountModels && st.AccountModelsSupported === false) {
      details.push(t('供应商和模型暂未适配当前版本；其他增强及会话管理、用量统计仍可正常使用。'));
    }
    elUpdateRecoveryDetail.textContent = details.join(' ');

    const canLoad = restorable.length > 0;
    const loaded = canLoad && isPreviousSetupLoaded(prev, st);
    elBtnLoadPreviousSetup.classList.toggle('hidden', !canLoad);
    elBtnLoadPreviousSetup.disabled = isOperating || loaded;
    elBtnLoadPreviousSetup.textContent = loaded ? t('已载入待应用') : t('仅载入');
    if (elBtnApplyPreviousSetup) {
      elBtnApplyPreviousSetup.classList.toggle('hidden', !canLoad);
      elBtnApplyPreviousSetup.disabled = isOperating;
      elBtnApplyPreviousSetup.textContent = t('一键恢复并应用');
    }
    return true;
  }

  function setStatus(st, selectInstalled) {
    const prevInstalled = currentStatus;
    currentStatus = st;
    statusFailure = null;
    accountsPanel.statusChanged(st);
    if (selectInstalled || !selectedLocale) {
      selectedLocale = st.CurrentLanguage || 'en';
      elSessionMetrics.checked = Boolean(st.SessionMetrics);
      elEffortSlider.checked = Boolean(st.EffortSlider);
      elFloatingHud.checked = Boolean(st.FloatingHud);
      if (elMessagePins) elMessagePins.checked = Boolean(st.MessagePins);
      setCursor(st.CursorStyle);
      if (elAccountModelsFeature) elAccountModelsFeature.checked = Boolean(st.AccountModels);
    } else if (elAccountModelsFeature && prevInstalled && Boolean(prevInstalled.AccountModels) !== Boolean(st.AccountModels)) {
      elAccountModelsFeature.checked = Boolean(st.AccountModels);
    }
    if (!compactRehydrateBusy) {
      elCompactRehydrate.checked = Boolean(st.CompactRehydrate);
      renderRehydrateDetail(st.CompactRehydrate, st.CompactRehydrateRuntime);
    }
    if (st.HookExtras) {
      applyHookExtrasState(st.HookExtras);
    } else if (backend()?.GetHookExtras && !hookExtrasBusy) {
      backend().GetHookExtras().then(applyHookExtrasState).catch(function () {});
    }
    refreshCompanionPlugin();
    renderStatus();
    renderTranslationLocale();
    homePanel.statusChanged();
  }

  function setStatusFailure(kind, err) {
    currentStatus = null;
    statusFailure = {kind, err};
    accountsPanel.statusChanged(null);
    refreshCompanionPlugin();
    renderStatus();
    renderTranslationLocale();
    homePanel.statusChanged();
  }

  function refreshStatus() {
    var app = backend();
    var request = ++statusRequest;
    if (!app) {
      setStatusFailure('disconnected');
      return Promise.resolve();
    }
    return app.GetStatus().then(function (st) {
      if (request === statusRequest) setStatus(st, false);
    }).catch(function (err) {
      if (request !== statusRequest) return;
      const missing = err === 'antigravity_not_found' || err?.message === 'antigravity_not_found';
      setStatusFailure(missing ? 'not-found' : 'read', err);
      if (!missing) appendLog('status-error', t('[错误] 读取状态失败: ') + errorText(err));
    });
  }

  function renderStatus() {
    const st = currentStatus;
    if (!st && !statusFailure) return;

    const missing = statusFailure?.kind === 'not-found';
    elBtnChangePath.classList.toggle('hidden', missing || statusFailure?.kind === 'disconnected');
    const visiblePath = maskPathForPrivacy(st?.AppDir);
    elAppPathDisplay.textContent = visiblePath || (missing ? t('未检测到 Antigravity 安装位置') : '');
    elAppPathDisplay.classList.toggle('hidden', !elAppPathDisplay.textContent);
    elAppPathDisplay.dir = visiblePath ? 'ltr' : 'auto';
    elAppPathDisplay.title = visiblePath || '';
    elAppVersion.textContent = st?.AppVersion ? 'v' + st.AppVersion : t('版本未知');
    if (featuresVersionText) {
      featuresVersionText.textContent = st?.AppVersion ? 'Antigravity v' + st.AppVersion : 'Antigravity';
    }

    elStatusPill.className = 'status-pill hidden';
    elBtnRestore.classList.add('hidden');
    elRestoreRow.classList.add('hidden');

    elStatusLabel.textContent = '';
    elStatusDesc.textContent = '';
    if (!st) {
      if (missing) elStatusDesc.textContent = t('未检测到 Antigravity 安装位置');
      renderUpdateRecovery(null);
      if (!missing) {
        const disconnected = statusFailure.kind === 'disconnected';
        elStatusPill.className = 'status-pill danger';
        elStatusLabel.textContent = t(disconnected ? '无法连接' : '读取失败');
        elStatusDesc.textContent = disconnected ? t('无法连接') : errorText(statusFailure.err);
      }
      return;
    }

    const customized = isCustomized(st);
    elBtnRestore.classList.toggle('hidden', !customized);
    elRestoreRow.classList.toggle('hidden', !customized);

    const showingRecovery = renderUpdateRecovery(st);
    if (st.CleanBackupStatus && st.CleanBackupStatus !== 'valid') {
      const skipExpectedMismatch = showingRecovery && st.CleanBackupStatus === 'version-mismatch';
      if (!skipExpectedMismatch) {
        const backup = {missing: '尚未创建', invalid: '校验失败', patched: '已打过补丁', 'version-mismatch': '版本不匹配'};
        elStatusDesc.textContent += t(' 干净备份状态：') + t(backup[st.CleanBackupStatus] || st.CleanBackupStatus) + t('。');
      }
    }
    if (st.StateIsStale && !showingRecovery) {
      elStatusDesc.textContent += t(' 状态文件与实际内容不一致，以 app.asar 的实际内容为准。');
    }
  }
  function renderRehydrateDetail() {
    if (compactRehydrateBusy) {
      elCompactRehydrateDetail.textContent = t('正在保存…');
      elCompactRehydrateDetail.dataset.state = 'pending';
      return;
    }
    elCompactRehydrateDetail.textContent = '';
    elCompactRehydrateDetail.dataset.state = '';
  }

  function renderOneHookDetail(node, key) {
    if (!node) return;
    if (hookExtrasBusy && hookExtrasSavingKey === key) {
      node.textContent = t('正在保存…');
      node.dataset.state = 'pending';
      return;
    }
    node.textContent = '';
    node.dataset.state = '';
  }

  function renderHookExtrasDetails() {
    renderOneHookDetail(elGuardDangerousCmdDetail, 'dangerous', Boolean(elGuardDangerousCmd?.checked));
    renderOneHookDetail(elGuardSensitiveFilesDetail, 'sensitive', Boolean(elGuardSensitiveFiles?.checked));
  }

  function applyHookExtrasState(hx) {
    if (!hx || hookExtrasBusy) return;
    if (elGuardDangerousCmd) elGuardDangerousCmd.checked = Boolean(hx.guardDangerousCommands);
    if (elGuardSensitiveFiles) elGuardSensitiveFiles.checked = Boolean(hx.guardSensitiveFiles);
    renderHookExtrasDetails();
    homePanel.extrasChanged();
  }

  function promptCompanionPluginOverwrite(modified, onConfirm) {
    showMessage(
      t('确认覆盖本地插件修改？'),
      tf('本地修改过的文件（$1）会先移至回收站备份，再更新为随附版本。', modified.join(', ')),
      false,
      onConfirm,
      t('覆盖更新')
    );
  }

  function applyCompanionPluginState(st) {
    if (!st || companionPluginBusy) return;
    companionPluginState = st;
    if (elCompanionPluginSection) {
      elCompanionPluginSection.classList.toggle('hidden', st.available === false);
    }
    if (elCompanionPlugin) {
      elCompanionPlugin.checked = Boolean(st.installed);
    }
    renderCompanionPluginDetails();
    homePanel.extrasChanged();
    // If a managed companion plugin has local edits that conflict with a newer bundle,
    // prompt once per session instead of silently overwriting user modifications.
    var modified = Array.isArray(st.modifiedFiles) ? st.modifiedFiles : [];
    if (st.installed && !st.unmanagedInstall && (st.updateAvailable || st.updateConflict) && st.hasLocalEdits && modified.length > 0 && !isOperating && !elMsgModal.open && !elUpdateModal.open) {
      var sig = modified.join('|') + '@' + (st.bundledVersion || '');
      if (companionOverwritePromptedSig !== sig) {
        companionOverwritePromptedSig = sig;
        var app = backend();
        if (app?.UpdateCompanionPlugin) {
          promptCompanionPluginOverwrite(modified, function () {
            runCompanionPluginAction(function () { return app.UpdateCompanionPlugin(true); }, t('覆盖更新'));
          });
        }
      }
    }
  }

  function renderCompanionPluginDetails() {
    if (!elCompanionPluginDetail) return;
    elCompanionPlugin.title = '';
    var st = companionPluginState;
    var available = Boolean(st && st.available !== false);
    var hasBackend = Boolean(backend()?.InstallCompanionPlugin);
    var disabled = isOperating || companionPluginBusy || !hasBackend || !available;
    if (elCompanionPlugin) elCompanionPlugin.disabled = disabled;
    if (elBtnCompanionPluginUpdate) elBtnCompanionPluginUpdate.disabled = disabled;

    if (companionPluginBusy) {
      elCompanionPluginDetail.textContent = t('正在保存…');
      elCompanionPluginDetail.dataset.state = 'pending';
      return;
    }
    if (!st || !st.installed) {
      elCompanionPluginDetail.textContent = '';
      elCompanionPluginDetail.dataset.state = '';
      if (elCompanionPluginTray) elCompanionPluginTray.classList.add('hidden');
      if (elCompanionPluginSubrow) elCompanionPluginSubrow.classList.add('hidden');
      return;
    }
    var modified = Array.isArray(st.modifiedFiles) ? st.modifiedFiles : [];
    if (st.hasLocalEdits) {
      elCompanionPluginDetail.textContent = t('检测到本地修改');
      elCompanionPluginDetail.dataset.state = 'pending';
      if (elCompanionPluginDot) elCompanionPluginDot.dataset.kind = 'warn';
      if (elCompanionPluginNote) {
        elCompanionPluginNote.textContent = tf('检测到本地修改：$1', modified.join(', '));
      }
      if (elBtnCompanionPluginUpdate) elBtnCompanionPluginUpdate.textContent = t('覆盖更新');
      if (elCompanionPluginTray) elCompanionPluginTray.classList.remove('hidden');
      if (elCompanionPluginSubrow) elCompanionPluginSubrow.classList.remove('hidden');
      return;
    }
    if (st.updateAvailable) {
      elCompanionPluginDetail.textContent = t('有可用更新');
      elCompanionPluginDetail.dataset.state = 'pending';
      if (elCompanionPluginDot) elCompanionPluginDot.dataset.kind = 'info';
      if (elCompanionPluginNote) {
        elCompanionPluginNote.textContent = t('发现新版配套插件，可一键覆盖更新（不会影响你的其他插件）。');
      }
      if (elBtnCompanionPluginUpdate) elBtnCompanionPluginUpdate.textContent = t('更新插件');
      if (elCompanionPluginTray) elCompanionPluginTray.classList.remove('hidden');
      if (elCompanionPluginSubrow) elCompanionPluginSubrow.classList.remove('hidden');
      return;
    }
    elCompanionPluginDetail.textContent = '';
    elCompanionPlugin.title = t('已安装');
    elCompanionPluginDetail.dataset.state = 'ok';
    if (elCompanionPluginTray) elCompanionPluginTray.classList.add('hidden');
    if (elCompanionPluginSubrow) elCompanionPluginSubrow.classList.add('hidden');
  }

  function refreshCompanionPlugin() {
    var app = backend();
    if (!app?.GetCompanionPlugin || companionPluginBusy) return;
    app.GetCompanionPlugin().then(applyCompanionPluginState).catch(function (err) {
      appendLog('companion-plugin-error', t('[错误] ') + errorText(err));
    });
  }

  function renderPrimaryLabel() {
    var languageChanged = currentStatus && selectedLocale && currentStatus.CurrentLanguage !== selectedLocale;
    var hasEnhancementPacks = locales.some(function (loc) { return loc.code !== 'en'; });
    var translationOn = Boolean(selectedLocale && selectedLocale !== 'en');
    elTranslationLocale.disabled = isOperating || !currentStatus || !hasEnhancementPacks;
    elTranslationLocale.title = elTranslationLocale.selectedOptions[0]?.textContent || '';
    var requiresEnglishHost = translationOn && (selectedLocale === 'ar' || selectedLocale === 'bg' || selectedLocale === 'hu');
    elTranslationHint.classList.toggle('hidden', !currentStatus || !requiresEnglishHost);
    elEffortSlider.disabled = elFloatingHud.disabled = elSessionMetrics.disabled = isOperating || !currentStatus;
    cursorButton.disabled = isOperating || !currentStatus;
    installationButton.disabled = isOperating;
    if (featuresVersionChip) featuresVersionChip.disabled = isOperating;
    btnReapply.disabled = isOperating;
    if (elMessagePins) elMessagePins.disabled = isOperating || !currentStatus;
    var modelsSupported = currentStatus ? currentStatus.AccountModelsSupported !== false : false;
    if (elAccountModelsFeature) {
      elAccountModelsFeature.disabled = isOperating || !currentStatus || (!currentStatus.AccountModels && !modelsSupported);
    }
    elCompactRehydrate.disabled = isOperating || compactRehydrateBusy || !backend()?.SetCompactRehydrate;
    var hookDisabled = isOperating || hookExtrasBusy || !backend()?.SetHookExtras;
    if (elGuardDangerousCmd) elGuardDangerousCmd.disabled = hookDisabled;
    if (elGuardSensitiveFiles) elGuardSensitiveFiles.disabled = hookDisabled;
    renderHookExtrasDetails();
    renderCompanionPluginDetails();
    homePanel.extrasChanged();
    elBtnPrimaryAction.title = currentStatus ? t('应用后会重启 Antigravity') : '';
    if (!currentStatus) {
      featureActions.classList.add('hidden');
      elEffortSliderDetail.textContent = elFloatingHudDetail.textContent = elSessionMetricsDetail.textContent = '';
      elEffortSliderDetail.dataset.state = elFloatingHudDetail.dataset.state = elSessionMetricsDetail.dataset.state = '';
      if (elMessagePinsDetail) {
        elMessagePinsDetail.textContent = '';
        elMessagePinsDetail.dataset.state = '';
      }
      if (elAccountModelsFeatureDetail) {
        elAccountModelsFeatureDetail.textContent = '';
        elAccountModelsFeatureDetail.dataset.state = '';
      }
      if (elBtnToggleAllClientFeatures) elBtnToggleAllClientFeatures.classList.add('hidden');
      elChangeSummary.textContent = '';
      elNavFeaturesDot.classList.add('hidden');
      elBtnDiscardMain.classList.add('hidden');
      elBtnPrimaryAction.className = 'btn btn-primary';
      elBtnPrimaryAction.textContent = t(statusFailure?.kind === 'not-found' ? '选择目录' : '重新检测');
      elBtnPrimaryAction.disabled = isOperating;
      syncActionRowVisibility();
      return;
    }
    var metricsChanged = Boolean(currentStatus.SessionMetrics) !== elSessionMetrics.checked;
    var sliderChanged = Boolean(currentStatus.EffortSlider) !== elEffortSlider.checked;
    var hudChanged = Boolean(currentStatus.FloatingHud) !== elFloatingHud.checked;
    var cursor = selectedCursor();
    var cursorChanged = (currentStatus.CursorStyle || '') !== cursor;
    var pinsChanged = elMessagePins ? (Boolean(currentStatus.MessagePins) !== elMessagePins.checked) : false;
    var accountModelsChanged = elAccountModelsFeature ? (Boolean(currentStatus.AccountModels) !== elAccountModelsFeature.checked) : false;
    var hasChanges = languageChanged || metricsChanged || sliderChanged || hudChanged || pinsChanged || cursorChanged || accountModelsChanged;
    const customized = isCustomized(currentStatus);
    featureActions.classList.toggle('hidden', Boolean(hasChanges));
    btnReapply.classList.toggle('hidden', !customized || Boolean(hasChanges));

    elNavFeaturesDot.classList.toggle('hidden', !hasChanges);

    if (elBtnToggleAllClientFeatures) {
      var toggleable = [elSessionMetrics, elEffortSlider, elFloatingHud];
      if (elMessagePins) toggleable.push(elMessagePins);
      if (elAccountModelsFeature && (modelsSupported || currentStatus.AccountModels)) toggleable.push(elAccountModelsFeature);
      var allEnabled = toggleable.every(function (sw) { return sw.checked; });
      elBtnToggleAllClientFeatures.classList.remove('hidden');
      elBtnToggleAllClientFeatures.disabled = isOperating;
      elBtnToggleAllClientFeatures.textContent = allEnabled ? t('全部关闭') : t('全部开启');
    }

    if (hasChanges) {
      elStatusPill.className = 'status-pill pending';
      elStatusLabel.textContent = t('待应用');
    } else if (customized) {
      elStatusPill.className = 'status-pill ok';
      elStatusLabel.textContent = t('已应用');
    } else {
      elStatusPill.className = 'status-pill';
      elStatusLabel.textContent = t('未修改');
    }

    elBtnDiscardMain.classList.toggle('hidden', !hasChanges);
    elBtnDiscardMain.disabled = isOperating;
    elBtnPrimaryAction.textContent = t('应用并重启');
    elBtnPrimaryAction.disabled = isOperating || !hasChanges;
    elBtnPrimaryAction.className = hasChanges ? 'btn btn-primary' : 'btn hidden';
    syncActionRowVisibility();

    const changes = languageChanged ? [localeLabel(currentStatus.CurrentLanguage) + ' → ' + localeLabel(selectedLocale)] : [];
    elTranslationLocale.classList.toggle('is-pending', Boolean(languageChanged));
    cursorButton.classList.toggle('is-pending', cursorChanged);
    [
      [elEffortSliderDetail, sliderChanged, elEffortSlider.checked],
      [elFloatingHudDetail, hudChanged, elFloatingHud.checked],
      [elSessionMetricsDetail, metricsChanged, elSessionMetrics.checked],
      [elMessagePinsDetail, pinsChanged, Boolean(elMessagePins && elMessagePins.checked)],
    ].forEach(function ([node, changed, on]) {
      if (!node) return;
      node.textContent = changed ? (on ? t('应用后开启') : t('应用后关闭')) : '';
      node.dataset.state = changed ? 'pending' : '';
      if (changed) {
        const title = node.closest('.feature-setting').querySelector('.feature-title');
        changes.push(title.textContent + ' · ' + node.textContent);
      }
    });
    if (elAccountModelsFeatureDetail && elAccountModelsFeature) {
      if (accountModelsChanged) {
        elAccountModelsFeatureDetail.textContent = elAccountModelsFeature.checked ? t('应用后开启') : t('应用后关闭');
        elAccountModelsFeatureDetail.dataset.state = 'pending';
        const title = elAccountModelsFeatureDetail.closest('.feature-setting').querySelector('.feature-title');
        changes.push(title.textContent + ' · ' + elAccountModelsFeatureDetail.textContent);
      } else if (!modelsSupported && !currentStatus.AccountModels) {
        elAccountModelsFeatureDetail.textContent = t('暂未适配此版本');
        elAccountModelsFeatureDetail.dataset.state = '';
      } else {
        elAccountModelsFeatureDetail.textContent = '';
        elAccountModelsFeatureDetail.dataset.state = '';
      }
    }
    if (cursorChanged) changes.push(t('鼠标指针') + ' · ' + cursorValue.textContent);
    elChangeSummary.textContent = changes.join('  •  ');
    elChangeSummary.title = elChangeSummary.textContent;
    renderRehydrateDetail(elCompactRehydrate.checked);
    renderUpdateRecovery(currentStatus);
    if (accountsPanel.pendingSetupChanged) accountsPanel.pendingSetupChanged();
  }

  // The stored 'en' value means no translation patch. The host owns its display language.
  function localeLabel(code) {
    return code === 'en' ? t('跟随 Antigravity') : locales.find(loc => loc.code === code)?.name || code;
  }

  elTranslationLocale.addEventListener('change', function () {
    selectedLocale = elTranslationLocale.value || 'en';
    renderPrimaryLabel();
  });

  function renderTranslationLocale() {
    elTranslationLocale.replaceChildren();
    var nonEn = locales.filter(function (loc) { return loc.code !== 'en'; });
    elTranslationLocale.add(new Option(nonEn.length ? t('关闭') : t(localeNote), 'en'));
    nonEn.forEach(function (loc) {
      const coverage = loc.coverage < 100 ? ' (' + loc.coverage + '%)' : '';
      const option = new Option(localeLabel(loc.code) + coverage, loc.code);
      option.lang = loc.code;
      option.dir = 'auto';
      elTranslationLocale.add(option);
    });
    if (selectedLocale && nonEn.some(loc => loc.code === selectedLocale)) {
      elTranslationLocale.value = selectedLocale;
    }
    renderPrimaryLabel();
  }

  function loadLocales() {
    var app = backend();
    if (!app) return Promise.resolve();
    return app.GetLocales().then(function (list) {
      locales = list || [];
      localeNote = '没有可用的语言包';
      renderTranslationLocale();
    }).catch(function (err) {
      localeNote = '读取语言列表失败';
      renderTranslationLocale();
      appendLog('locales-error', t('[错误] 读取语言列表失败: ') + errorText(err));
    });
  }

  function doApply() {
    if (isOperating) return;
    var app = backend();
    if (!app) return;
    var code = selectedLocale || 'en';

    var metrics = elSessionMetrics.checked;
    var slider = elEffortSlider.checked;
    var hud = elFloatingHud.checked;
    var pins = elMessagePins ? elMessagePins.checked : Boolean(currentStatus?.MessagePins);
    var accountModels = elAccountModelsFeature ? elAccountModelsFeature.checked : Boolean(currentStatus?.AccountModels);
    var cursor = selectedCursor();
    if (code === 'en' && !metrics && !slider && !hud && !pins && !accountModels && !cursor) {
      doRestore(false);
      return;
    }
    runApply(app, code, metrics, slider, hud, pins, accountModels, cursor, false);
  }

  function showOperationError(title, err, retry, maskedDetail) {
    var msg = errorText(err);
    var runningPrefix = 'antigravity_running: ';
    if (retry && msg.startsWith(runningPrefix)) {
      appendLog('shutdown-pending', t('[提示] ') + msg.slice(runningPrefix.length), t('Antigravity 正在运行'));
      showMessage(t('Antigravity 正在运行'), t('请先手动退出 Antigravity 再试。强制退出会中断正在进行的会话，未保存的编辑可能丢失。'), true, retry);
      return;
    }
    appendLog('operation-error', t('[错误] ') + msg, title);
    showMessage(title, maskedDetail ?? msg, true);
  }

  async function runApply(app, code, metrics, slider, hud, pins, accountModels, cursor, force) {
    let result, failure;
    try {
      setOperatingState(true, t('正在应用更改'), t('正在准备补丁...'));
      appendLog('apply-start', t('[操作] 应用 ') + localeLabel(code) + t(' · 会话指标') + (metrics ? t('开启') : t('关闭')) +
        t(' · 思考强度滑块') + (slider ? t('开启') : t('关闭')) +
        t(' · 悬浮状态条') + (hud ? t('开启') : t('关闭')) +
        t(' · 对话消息图钉') + (pins ? t('开启') : t('关闭')) +
        ' · ' + t('鼠标指针') + ' ' + (cursorName(cursor) || t('关闭')) +
        t(' · 账号与外部模型') + (accountModels ? t('开启') : t('关闭')) + (force ? t(' · 强制退出') : ''));
      result = await app.ApplyCustomization(code, metrics, slider, hud, Boolean(pins), Boolean(accountModels), true, force, cursor);
      appendLog('apply-complete', t('[完成] 已应用 ') + localeLabel(code));
    } catch (err) {
      failure = err;
    } finally {
      await refreshStatus().catch(function () {});
      setOperatingState(false);
    }
    if (failure) showOperationError(t('应用失败'), failure, force ? null : () => runApply(app, code, metrics, slider, hud, pins, accountModels, cursor, true));
    else if (!result?.Relaunched) showMessage(t('已应用'), t('请手动打开 Antigravity。'));
  }

  async function doRestore(force) {
    if (isOperating) return;
    var app = backend();
    if (!app) return;

    let result, failure;
    try {
      setOperatingState(true, t('正在还原官方版本'), t('正在恢复干净备份并重算校验...'));
      appendLog('restore-start', t('正在还原官方版本'));
      result = await app.RestoreLocale(true, force);
      selectedLocale = 'en';
      elSessionMetrics.checked = false;
      elEffortSlider.checked = false;
      elFloatingHud.checked = false;
      setCursor('');
      if (elMessagePins) elMessagePins.checked = false;
      if (elAccountModelsFeature) elAccountModelsFeature.checked = false;
      appendLog('restore-complete', t('已还原'));
    } catch (err) {
      failure = err;
    } finally {
      await refreshStatus().catch(function () {});
      setOperatingState(false);
    }
    if (failure) showOperationError(t('还原失败'), failure, force ? null : () => doRestore(true));
    else if (result && !result.AlreadyEnglish && !result.Relaunched) showMessage(t('已还原'), t('请手动打开 Antigravity。'));
  }

  function launchApp() {
    var app = backend();
    if (!app) return;
    app.LaunchAntigravity().then(function () {
      appendLog('launched', t('[操作] 已启动 Antigravity'));
    }).catch(function (err) {
      showMessage(t('启动失败'), errorText(err));
    });
  }

  function handlePrimaryAction() {
    if (isOperating) return;
    if (!currentStatus) {
      if (statusFailure?.kind === 'not-found') handleChangePath();
      else detectInstallation();
      return;
    }
    doApply();
  }

  async function handleChangePath() {
    var app = backend();
    if (!app || isOperating) return;
    try {
      setOperatingState(true, t('正在切换安装位置'), t('请选择 Antigravity 安装目录'));
      var selected = await app.SelectAppDir(t('请选择 Antigravity 安装目录'));
      if (!selected) return;
      setProgressDetail(selected);
      var st = await app.SetAppDir(selected);
      // Invalidate any status request for the previously selected directory.
      statusRequest++;
      setStatus(st, true);
    } catch (err) {
      var msg = errorText(err);
      appendLog('directory-error', t('[错误] ') + msg);
      showMessage(t('切换位置失败'), msg);
    } finally {
      setOperatingState(false);
    }
  }

  elBtnPrimaryAction.addEventListener('click', handlePrimaryAction);
  elBtnDiscardMain.addEventListener('click', function () {
    if (!currentStatus || isOperating) return;
    selectedLocale = currentStatus.CurrentLanguage;
    elSessionMetrics.checked = Boolean(currentStatus.SessionMetrics);
    elEffortSlider.checked = Boolean(currentStatus.EffortSlider);
    elFloatingHud.checked = Boolean(currentStatus.FloatingHud);
    if (elMessagePins) elMessagePins.checked = Boolean(currentStatus.MessagePins);
    setCursor(currentStatus.CursorStyle);
    if (elAccountModelsFeature) elAccountModelsFeature.checked = Boolean(currentStatus.AccountModels);
    renderTranslationLocale();
  });
  navViews.forEach(function ([name, item], idx) {
    item.tabIndex = name === activeView ? 0 : -1;
    item.addEventListener('click', function () { switchView(name); });
    item.addEventListener('keydown', function (event) {
      var nextIdx = -1;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') nextIdx = (idx + 1) % navViews.length;
      else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') nextIdx = (idx - 1 + navViews.length) % navViews.length;
      else if (event.key === 'Home') nextIdx = 0;
      else if (event.key === 'End') nextIdx = navViews.length - 1;
      if (nextIdx >= 0) {
        event.preventDefault();
        const [target, tab] = navViews[nextIdx];
        switchView(target);
        if (activeView === target) tab.focus();
      }
    });
  });
  document.getElementById('btnUnsavedStay').addEventListener('click', function () {
    pendingView = null;
    elUnsavedModal.close();
  });
  document.getElementById('btnUnsavedLeave').addEventListener('click', function () {
    var target = pendingView;
    pendingView = null;
    elUnsavedModal.close();
    if (target) switchView(target, true);
  });
  elBtnSecondaryAction.addEventListener('click', launchApp);
  elBtnChangePath.addEventListener('click', handleChangePath);
  btnReapply.addEventListener('click', handlePrimaryAction);
  if (elBtnLoadPreviousSetup) {
    elBtnLoadPreviousSetup.addEventListener('click', function () {
      const prev = currentStatus?.PreviousSetup;
      if (!prev || isOperating) return;
      loadPreviousSetup(prev);
      renderTranslationLocale();
      switchView('features');
    });
  }
  if (elBtnApplyPreviousSetup) {
    elBtnApplyPreviousSetup.addEventListener('click', function () {
      const prev = currentStatus?.PreviousSetup;
      if (!prev || isOperating) return;
      loadPreviousSetup(prev);
      renderTranslationLocale();
      doApply();
    });
  }
  if (elBtnToggleAllClientFeatures) {
    elBtnToggleAllClientFeatures.addEventListener('click', function () {
      if (!currentStatus || isOperating) return;
      var modelsSupported = currentStatus.AccountModelsSupported !== false;
      var toggleable = [elSessionMetrics, elEffortSlider, elFloatingHud];
      if (elMessagePins) toggleable.push(elMessagePins);
      if (elAccountModelsFeature && (modelsSupported || currentStatus.AccountModels)) toggleable.push(elAccountModelsFeature);
      var target = !toggleable.every(function (sw) { return sw.checked; });
      toggleable.forEach(function (sw) { sw.checked = target; });
      renderPrimaryLabel();
    });
  }
  elBtnRestore.addEventListener('click', function () {
    elRestoreConfirmModal.showModal();
  });
  elSessionMetrics.addEventListener('change', renderPrimaryLabel);
  elEffortSlider.addEventListener('change', renderPrimaryLabel);
  elFloatingHud.addEventListener('change', renderPrimaryLabel);
  if (elMessagePins) elMessagePins.addEventListener('change', renderPrimaryLabel);
  if (elAccountModelsFeature) elAccountModelsFeature.addEventListener('change', renderPrimaryLabel);
  elCompactRehydrate.addEventListener('change', async function () {
    var app = backend();
    if (!app?.SetCompactRehydrate || compactRehydrateBusy) return;
    var desired = elCompactRehydrate.checked;
    try {
      compactRehydrateBusy = true;
      renderPrimaryLabel();
      var res = await app.SetCompactRehydrate(desired);
      var enabled = Boolean(res?.enabled);
      var runtimeName = res?.runtime || '';
      elCompactRehydrate.checked = enabled;
      if (currentStatus) {
        currentStatus.CompactRehydrate = enabled;
        currentStatus.CompactRehydrateRuntime = runtimeName;
      }
      renderRehydrateDetail(enabled, runtimeName);
      homePanel.extrasChanged();
      appendLog('rehydrate-toggle', t('[操作] 应用 ') + t(' · 压缩防遗忘：') + (enabled ? t('开启') : t('关闭')));
    } catch (err) {
      elCompactRehydrate.checked = !desired;
      appendLog('rehydrate-error', t('[错误] ') + errorText(err));
      showMessage(t('保存失败'), errorText(err), true);
    } finally {
      compactRehydrateBusy = false;
      renderPrimaryLabel();
    }
  });

  async function saveHookExtras(savingKey, logLabel, activeNow, rollback) {
    var app = backend();
    if (!app?.SetHookExtras || hookExtrasBusy) return;
    try {
      hookExtrasBusy = true;
      hookExtrasSavingKey = savingKey;
      renderPrimaryLabel();
      var res = await app.SetHookExtras({
        guardDangerousCommands: Boolean(elGuardDangerousCmd?.checked),
        guardSensitiveFiles: Boolean(elGuardSensitiveFiles?.checked),
      });
      hookExtrasBusy = false;
      hookExtrasSavingKey = '';
      applyHookExtrasState(res);
      if (currentStatus && res) currentStatus.HookExtras = res;
      if (logLabel) {
        appendLog('hook-extras-toggle', t('[操作] 应用 ') + t(logLabel) + (activeNow ? t('开启') : t('关闭')));
      }
    } catch (err) {
      if (typeof rollback === 'function') rollback();
      appendLog('hook-extras-error', t('[错误] ') + errorText(err));
      showMessage(t('保存失败'), errorText(err), true);
    } finally {
      hookExtrasBusy = false;
      hookExtrasSavingKey = '';
      renderPrimaryLabel();
    }
  }
  if (elGuardDangerousCmd) {
    elGuardDangerousCmd.addEventListener('change', function () {
      var desired = elGuardDangerousCmd.checked;
      saveHookExtras('dangerous', ' · 高危终端命令二次确认：', desired, function () { elGuardDangerousCmd.checked = !desired; });
    });
  }
  if (elGuardSensitiveFiles) {
    elGuardSensitiveFiles.addEventListener('change', function () {
      var desired = elGuardSensitiveFiles.checked;
      saveHookExtras('sensitive', ' · 敏感文件访问保护：', desired, function () { elGuardSensitiveFiles.checked = !desired; });
    });
  }

  async function runCompanionPluginAction(fn, logSuffix, rollback) {
    if (companionPluginBusy) return;
    try {
      companionPluginBusy = true;
      renderCompanionPluginDetails();
    homePanel.extrasChanged();
      var res = await fn();
      companionPluginBusy = false;
      applyCompanionPluginState(res);
      if (logSuffix) {
        appendLog('companion-plugin', t('[操作] 应用 ') + t(' · 配套插件：') + logSuffix);
      }
    } catch (err) {
      companionPluginBusy = false;
      if (typeof rollback === 'function') rollback();
      appendLog('companion-plugin-error', t('[错误] ') + errorText(err));
      showMessage(t('保存失败'), errorText(err), true);
    } finally {
      companionPluginBusy = false;
      renderCompanionPluginDetails();
    homePanel.extrasChanged();
    }
  }

  if (elCompanionPlugin) {
    elCompanionPlugin.addEventListener('change', function () {
      var app = backend();
      if (!app?.InstallCompanionPlugin || companionPluginBusy) return;
      var desired = elCompanionPlugin.checked;
      if (desired) {
        runCompanionPluginAction(
          function () { return app.InstallCompanionPlugin(); },
          t('开启'),
          function () { elCompanionPlugin.checked = false; }
        );
        return;
      }
      var modified = Array.isArray(companionPluginState?.modifiedFiles) ? companionPluginState.modifiedFiles : [];
      if (modified.length > 0) {
        // Keep switch checked until the user confirms moving local edits to Recycle Bin.
        elCompanionPlugin.checked = true;
        showMessage(
          t('确认移除配套插件？'),
          tf('插件目录（含你本地修改过的文件：$1）将移至回收站，你的书签与插件数据不会受影响。', modified.join(', ')),
          false,
          function () {
            runCompanionPluginAction(
              function () { return app.RemoveCompanionPlugin(); },
              t('关闭'),
              function () { elCompanionPlugin.checked = true; }
            );
          },
          t('移至回收站')
        );
        return;
      }
      runCompanionPluginAction(
        function () { return app.RemoveCompanionPlugin(); },
        t('关闭'),
        function () { elCompanionPlugin.checked = true; }
      );
    });
  }

  if (elBtnCompanionPluginUpdate) {
    elBtnCompanionPluginUpdate.addEventListener('click', function () {
      var app = backend();
      if (!app?.UpdateCompanionPlugin) return;
      var modified = Array.isArray(companionPluginState?.modifiedFiles) ? companionPluginState.modifiedFiles : [];
      if (companionPluginState?.hasLocalEdits && modified.length > 0) {
        promptCompanionPluginOverwrite(modified, function () {
          runCompanionPluginAction(function () { return app.UpdateCompanionPlugin(true); }, t('覆盖更新'));
        });
        return;
      }
      runCompanionPluginAction(function () { return app.UpdateCompanionPlugin(false); }, t('更新插件'));
    });
  }
  document.getElementById('btnCancelRestore').addEventListener('click', function () {
    elRestoreConfirmModal.close();
  });
  document.getElementById('btnConfirmRestore').addEventListener('click', function () {
    elRestoreConfirmModal.close();
    doRestore(false);
  });

  elBtnMsgOk.addEventListener('click', function () {
    elMsgModal.close();
  });
  function openLogs() {
    elLogModal.showModal();
    elLogContent.scrollTop = elLogContent.scrollHeight;
  }

  elBtnMsgLogs.addEventListener('click', function () {
    elMsgModal.close();
    openLogs();
  });

  document.getElementById('btnOpenLogs').addEventListener('click', openLogs);
  elBtnCloseLogs.addEventListener('click', function () {
    elLogModal.close();
  });
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      try {
        return !!window.runtime?.ClipboardSetText && await window.runtime.ClipboardSetText(text) !== false;
      } catch { return false; }
    }
  }

  elBtnCopyLogs.addEventListener('click', async function () {
    if (await copyText(elLogContent.textContent)) showMessage(t('已复制'), t('运行日志已复制到剪贴板。'));
    else showMessage(t('复制失败'), t('无法访问剪贴板，请手动选择日志内容。'));
  });
  const diagnosticsButton = document.getElementById('btnDiagnostics');
  diagnosticsButton.addEventListener('click', async function () {
    diagnosticsButton.disabled = true;
    try {
      const report = JSON.parse(await backend().GetDiagnostics());
      report.activity = operationLogs.slice(-40).map(entry => entry.event);
      const text = JSON.stringify(report, null, 2);
      const copied = await copyText(text);
      showMessage(copied ? t('已复制') : t('复制失败'), copied ? diagnosticsButton.textContent : text);
    } catch {
      showMessage(diagnosticsButton.textContent, t('无法连接'));
    } finally {
      diagnosticsButton.disabled = false;
    }
  });

  function showUpdateError(title, err) {
    showMessage(title, errorText(err));
    elReleaseFallback.classList.remove('hidden');
  }

  function renderUpdateNotice() {
    var version = elAutoCheck.checked && toolVersion && updateCache.current === toolVersion && updateCache.available;
    var label = version ? t('发现新版本 ') + version : t('检查更新');
    elCheckUpdate.textContent = label;
    elNavUpdateDot.classList.toggle('hidden', !version);
  }

  function saveUpdateCache() {
    try {
      localStorage.setItem('updateCheck', JSON.stringify(updateCache));
    } catch (err) {
      appendLog('update-settings-error', t('[更新] 无法保存检查时间：') + errorText(err));
    }
  }

  function queryUpdate() {
    if (checkInFlight) return checkInFlight;
    if (Date.now() < updateCache.pageRetryAt) {
      const retryTime = new Date(updateCache.pageRetryAt).toLocaleTimeString(setupLanguage);
      return Promise.reject(new Error(t('GitHub 暂时限制了更新请求，请在 $1 后重试。').replace('$1', () => retryTime)));
    }
    // Retain the last known version if the window closes or the network drops.
    updateCache.nextCheck = Date.now() + hour;
    saveUpdateCache();
    checkInFlight = Promise.resolve().then(function () {
      // The old cache used retryAt for both endpoints. Try the public page
      // immediately while continuing to respect the API cooldown.
      return backend().CheckForUpdate(Date.now() < updateCache.retryAt);
    }).then(function (result) {
      if (result.error) {
        updateCache.pageRetryAt = result.retryAt || 0;
        throw new Error(result.error);
      }
      const latestRelease = result.release;
      updateCache = {
        current: toolVersion,
        available: latestRelease.available ? latestRelease.version : '',
        nextCheck: Date.now() + 6 * hour,
        retryAt: latestRelease.retryAt || (Date.now() < updateCache.retryAt ? updateCache.retryAt : 0)
      };
      return latestRelease;
    }).catch(function (err) {
      updateCache.nextCheck = Math.max(updateCache.pageRetryAt || 0, Date.now() + hour);
      throw err;
    }).finally(function () {
      checkInFlight = null;
      saveUpdateCache();
      renderUpdateNotice();
    });
    return checkInFlight;
  }

  function checkOnStartup() {
    renderUpdateNotice();
    if (!toolVersion || !elAutoCheck.checked || Date.now() < updateCache.pageRetryAt ||
        Date.now() < updateCache.nextCheck) return;
    queryUpdate().catch(function (err) {
      appendLog('update-error', t('[更新] ') + errorText(err));
    });
  }

  try {
    elAutoCheck.checked = localStorage.getItem('autoCheckUpdates') !== 'off';
    var saved = JSON.parse(localStorage.getItem('updateCheck'));
    if (saved && typeof saved === 'object') updateCache = saved;
  } catch (err) {
    appendLog('update-settings-error', t('[更新] 无法读取更新设置：') + errorText(err));
  }
  elAutoCheck.addEventListener('change', function () {
    try {
      localStorage.setItem('autoCheckUpdates', elAutoCheck.checked ? 'on' : 'off');
    } catch (err) {
      elAutoCheck.checked = !elAutoCheck.checked;
      showMessage(t('保存失败'), errorText(err));
      return;
    }
    checkOnStartup();
  });

  function selectReleaseNotesForLanguage(raw, lang) {
    var normalized = String(raw || '').replace(/\r\n?/g, '\n').trim();
    if (!normalized) return '';
    var zhMatch = /^##[ \t]+中文(?:更新说明)?[ \t]*$/m.exec(normalized);
    var enMatch = /^##[ \t]+English(?:[ \t]+Release Notes)?[ \t]*$/im.exec(normalized);
    if (!zhMatch || !enMatch) return normalized;
    var isZh = lang === 'zh-CN' || lang === 'zh-Hant';
    var sections = [
      { key: 'zh', start: zhMatch.index, bodyStart: zhMatch.index + zhMatch[0].length },
      { key: 'en', start: enMatch.index, bodyStart: enMatch.index + enMatch[0].length }
    ].sort(function (a, b) { return a.start - b.start; });
    var want = isZh ? 'zh' : 'en';
    var idx = sections[0].key === want ? 0 : 1;
    var bodyEnd = idx + 1 < sections.length ? sections[idx + 1].start : normalized.length;
    var body = normalized.slice(sections[idx].bodyStart, bodyEnd).trim();
    body = body.replace(/(?:\n+^---+\s*)+$/m, '').trim();
    return body || normalized;
  }

  elCheckUpdate.addEventListener('click', async function () {
    var app = backend();
    if (!app || isOperating) return;
    elUpdateStatus.textContent = '';
    try {
      setOperatingState(true, t('正在检查更新'), t('正在查询 GitHub 发布记录…'));
      var release = await queryUpdate();
      if (!release.available) {
        var currentVersion = elAppVersionBadge.textContent.trim();
        showMessage(t('已是最新版本'), currentVersion ? t('当前版本为 ') + currentVersion + t('。') : t('当前工具已是最新版本。'));
        return;
      }
      offeredVersion = release.version;
      document.getElementById('updateTitle').textContent = t('发现新版本 ') + release.version;
      document.getElementById('updateSummary').textContent = t('当前版本 ') + elAppVersionBadge.textContent + t('。更新后将重新打开本工具。');
      var notesText = selectReleaseNotesForLanguage(t(release.notes), setupLanguage);
      sessionsPanel.renderMarkdown(document.getElementById('updateNotes'), notesText);
      elUpdateModal.showModal();
    } catch (err) {
      showUpdateError(t('检查更新失败'), err);
    } finally {
      setOperatingState(false);
    }
  });

  function openReleases() { Promise.resolve(backend()?.OpenReleases?.()).catch(function () {}); }
  elReleaseFallback.addEventListener('click', openReleases);
  document.getElementById('btnReleaseNotes').addEventListener('click', openReleases);
  document.getElementById('btnLater').addEventListener('click', function () { elUpdateModal.close(); });
  document.getElementById('btnInstallUpdate').addEventListener('click', async function () {
    elUpdateModal.close();
    try {
      setOperatingState(true, t('正在下载更新'), t('正在准备下载…'));
      elCancelDownload.disabled = false;
      elCancelDownload.classList.remove('hidden');
      await backend().InstallUpdate(offeredVersion);
    } catch (err) {
      if (errorText(err) === t('已取消更新。')) {
        elUpdateStatus.textContent = t('已取消更新');
        renderUpdateNotice();
      } else showUpdateError(t('更新失败'), err);
    } finally {
      elCancelDownload.classList.add('hidden');
      setOperatingState(false);
    }
  });
  elCancelDownload.addEventListener('click', function () {
    elCancelDownload.disabled = true;
    backend().CancelUpdate();
  });

  function setupWailsEvents() {
    syncNativeWindowTheme();
    if (window.runtime && window.runtime.EventsOn) {
      window.runtime.EventsOn('progress', function (data) {
        if (!data || !isOperating) return;
        if (data.stage === '正在重启工具') elCancelDownload.classList.add('hidden');
        if (data.stage) elProgressStage.textContent = t(data.stage);
        if (data.detail) setProgressDetail(data.detail);
        appendLog('progress', t('[进度] ') + t(data.stage || '') + (data.detail ? ': ' + data.detail : ''));
      });
    }
  }

  function detectInstallation() {
    var app = backend();
    if (app && !setupInitialized) {
      setupInitialized = true;
      setupWailsEvents();
      app.GetVersion().then(function (v) {
        if (!v) return;
        elAppVersionBadge.textContent = 'v' + v;
        elSidebarVersion.textContent = 'v' + v;
        toolVersion = v;
        app.UpdateWindowReady();
        checkOnStartup();
      }).catch(function () {});
      loadLocales();
    }
    refreshStatus().then(function () {
      if (activeView === 'home') homePanel.toggle(true);
    });
  }

  // Shared viewport-clamped floating popover for inline .info-tip badges.
  window.RegravitySharedUI.initInfoTips();
  window.RegravitySharedUI.initSessionMenus();

  window.addEventListener('DOMContentLoaded', function () {
    renderSetupLanguage();
    // Run immediately when Wails IPC is already attached; fall back to a brief wait if late.
    if (backend()) {
      detectInstallation();
    } else {
      setTimeout(detectInstallation, 25);
    }
  });
})();
