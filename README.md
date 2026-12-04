<div align="center">
  <img src="./frontend/dist/appicon.png" width="68" height="68" alt="Regravity icon">
  <h1>Regravity</h1>
  <p><em>Antigravity takes off; Regravity brings it back to your language and control.</em></p>
  <p>The portable Regravity app enhances <strong>Google Antigravity</strong> on Windows with 18 translation packs, session metrics &amp; model quotas, a thinking-effort slider, a floating status bar, local session usage &amp; archive management, Google account switching, and ChatGPT or OpenAI-compatible models. The setup window supports 19 languages.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-0F9D58?style=flat&logo=windows&logoColor=white" alt="Download latest Regravity for Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-18181B?style=flat&logo=github" alt="GitHub Releases"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.37.0_tested-18181B?style=flat" alt="Tested with Antigravity App 2.37.0">
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-18181B?style=flat" alt="MIT License"></a>
  </p>
  <p>
    <sub>
      <a href="./docs/i18n/README.zh-CN.md">简体中文</a> · <strong>English</strong> · <a href="./docs/i18n/README.zh-Hant.md">繁體中文</a> · <a href="./docs/i18n/README.ja.md">日本語</a> · <a href="./docs/i18n/README.ko.md">한국어</a> · <a href="./docs/i18n/README.de.md">Deutsch</a> · <a href="./docs/i18n/README.es.md">Español</a> · <a href="./docs/i18n/README.fr.md">Français</a> · <a href="./docs/i18n/README.pt-BR.md">Português (Brasil)</a> · <a href="./docs/i18n/README.ru.md">Русский</a> · <a href="./docs/i18n/README.tr.md">Türkçe</a> · <a href="./docs/i18n/README.vi.md">Tiếng Việt</a> · <a href="./docs/i18n/README.it.md">Italiano</a> · <a href="./docs/i18n/README.ar.md">العربية</a> · <a href="./docs/i18n/README.id.md">Bahasa Indonesia</a> · <a href="./docs/i18n/README.pl.md">Polski</a> · <a href="./docs/i18n/README.cs.md">Čeština</a> · <a href="./docs/i18n/README.hu.md">Magyar</a> · <a href="./docs/i18n/README.bg.md">Български</a>
    </sub>
  </p>
</div>

<br>

<p align="center">
  <a href="./docs/images/language-settings.webp">
    <img src="./docs/images/language-settings.webp" width="580" alt="Regravity setup window showing Antigravity v2.37.0, sidebar navigation, and Simplified Chinese selected">
  </a>
  <br>
  <sub>Regravity setup window with Antigravity 2.37.0.</sub>
</p>

## What's inside

- **18 translation packs, zero chat interference** — Translates settings, chat controls, model menus, native menus, and quit prompts into `zh-CN`, `zh-Hant`, `ja`, `ko`, `de`, `es`, `fr`, `pt-BR`, `ru`, `tr`, `vi`, `it`, `ar`, `id`, `pl`, `cs`, `hu`, `bg` while leaving your prompts and conversations untouched.
- **Session metrics & model quotas** *(optional)* — Adds an adaptive pill beside the model selector (expanding to show active model quotas and streaming speed on wide layouts, or staying ring-only via a one-click toggle) plus a detail popover for context usage, streaming & overall speed, cache hit rate, time to first token, and local reset times.
- **Thinking effort slider** *(optional)* — Embeds a capsule slider inside the model picker for models with selectable thinking effort.
- **Floating status bar** *(optional)* — Displays a compact always-on-top bar while Antigravity is in the background for running, waiting-for-approval, finished, and errored conversations. Click any row to jump straight back to that chat, collapse into a mini-pill, or tune opacity, pin, foreground visibility, and sound alerts inline.
- **Context recovery after compaction** *(optional)* — Registers a native Antigravity `PreInvocation` hook to restore key goals and active file context after long-chat compaction (takes effect immediately without patching the client).
- **Session usage & local sessions archive** *(built-in, read-only)* — Inspect token totals, cache hit rates, an activity heatmap, and daily trends under **Session usage**, or search, group by project, read (with collapsible thinking blocks and one-click tool hiding), bookmark with notes, export Markdown, and clean up old chats to the Recycle Bin under **Sessions**.
- **Providers & models** *(optional)* — Switch Google accounts with shared local history and view per-account subscription tiers (`FREE` / `PRO` / `ULTRA`) and remaining quotas directly in Regravity; use ChatGPT subscription models (including Fast mode) or connect custom OpenAI-compatible services directly in chat and as Orchestrator executors.
- **Modular & byte-for-byte reversible** — Every enhancement works independently and with the built-in English UI. Close the tool once applied, and restore the official build from a matching clean backup whenever you want.

## Quick start

> [!TIP]
> Chinese button labels in parentheses match the screenshot above.

Choose the setup language at the bottom left of the sidebar; the **Hide account details** (`隐私打码`) switch right above it masks sensitive info across every view for screenshots, and **Settings** (`设置`) lets you switch **Appearance** (`外观主题`) between **System**, **Light**, and **Dark**.

### Apply settings

1. Run `regravity.exe`. If the detected folder is wrong, click **Change location** (`更改位置`) and select the folder containing `Antigravity.exe`.
2. Choose a language under **Language** (`界面语言`), or keep **English** if you only want the optional controls.
3. Open **Features** (`功能增强`) in the left sidebar to enable **Session metrics** (`会话指标`), **Thinking effort slider** (`思考强度滑块`), **Floating status bar** (`悬浮状态条`), or **Context recovery after compaction** (`上下文压缩后自动恢复`).
4. Save your work, quit Antigravity, and click **Apply changes** (`应用更改`) at the bottom right. Antigravity reopens with your settings (or launch it via **Open Antigravity** / `打开 Antigravity`), and you can close the tool.

> [!WARNING]
> If prompted that Antigravity is still running, save your work and quit normally. **Force quit and retry** (`强制退出并重试`) interrupts active sessions and can discard unsaved edits.

### Reapply or restore

- **Reapply** — If a Regravity update changes translations or enhancements, click **Reapply** (`重新应用`) to use them.
- **Restore original** — Quit Antigravity, open **Settings** (`设置`) in the left sidebar, click **Restore original** (`还原官方版本`), and confirm. Restoring removes the translation and optional enhancements from that installation.

> [!IMPORTANT]
> On first apply, the tool saves an unmodified copy at `resources/app.asar.clean-backup` inside the Antigravity folder. Keep that file if you want to restore later.

## Optional controls

### Session metrics & model quotas

- **Before the first message** — Hover over the ring or expanded pill beside the model selector to view the remaining Google quota by model group. The active group is highlighted and 5-hour and weekly quotas appear side by side. Hover over a percentage for the local reset time.
- **After a model call** — The control tracks estimated context usage and shows **Context used** (tokens, total capacity, and share), **Streaming speed**, **Overall speed** (including thinking), **Cache hit rate**, and **Time to first token**. Click the control to pin or dismiss, and use the **Auto expand / Ring only** toggle in the popover header to switch between the adaptive pill and a minimal ring. Regravity remembers your choice.
- **Per-panel accuracy** — Split views, side chats, and subagent panels each read the latest model call with data from their own local session record. A dash (`—`) means unavailable.

<p align="center">
  <a href="./docs/images/session-quota-before-first-call.webp">
    <img src="./docs/images/session-quota-before-first-call.webp" width="420" alt="Session metrics and model quota remaining panel above the ring beside the model selector">
  </a>
  <br>
  <sub>Live quota breakdown is available immediately; session metrics populate after the first model call.</sub>
</p>

### Thinking-effort slider

Enable **Thinking effort slider** (`思考强度滑块`) and apply your changes. In Antigravity's model picker, supported models show an inline slider above **View Usage** — drag across detents to preview and release to apply.

<p align="center">
  <a href="./docs/images/thinking-effort-high.webp">
    <img src="./docs/images/thinking-effort-high.webp" height="340" alt="Model picker with thinking effort set to High">
  </a>
  &nbsp;&nbsp;
  <a href="./docs/images/thinking-effort-max.webp">
    <img src="./docs/images/thinking-effort-max.webp" height="340" alt="Model picker with thinking effort set to Max">
  </a>
  <br>
  <sub>Standard detent (High) and highlighted maximum level (Max) directly inside the model menu.</sub>
</p>

### Floating status bar

Enable **Floating status bar** (`悬浮状态条`) under **Features** (`功能增强`) and apply your changes:

- **Background activity at a glance** — While Antigravity is not focused, a compact floating window lists running, waiting-for-approval, finished, and errored conversations in two-line rows with status icons, elapsed timers, and workspace tags. Click a row to restore Antigravity and jump straight to that conversation.
- **Compact pill, clear & smart hide** — Collapse the bar into a slim mini-pill with per-state counts, drag it to reposition (resizing stays anchored to the nearest screen edge), and dismiss finished rows individually or clear them all at once. Closing the bar keeps it hidden until another conversation needs approval, finishes, or fails.
- **Inline settings drawer** — Click the gear icon on the bar to adjust **Opacity** (55%–100%, restoring to 100% on hover when closed), **Always on top**, **Show while focused**, and **Sound alert**.

<p align="center">
  <a href="./docs/images/floating-hud.webp">
    <img src="./docs/images/floating-hud.webp" width="600" alt="Floating status bar in light mode with collapsed mini-pill and dark mode with inline settings drawer">
  </a>
  <br>
  <sub>Floating status bar in light mode (expanded card &amp; mini-pill) and dark mode with the inline settings drawer open.</sub>
</p>

### Context recovery after compaction

Toggle **Context recovery after compaction** (`上下文压缩后自动恢复`) in Regravity to take effect immediately — no **Apply changes** step or Antigravity restart is required:

- **Non-invasive hook & automatic runtime** — Picks an available local runtime in `Node.js → Python 3 → PowerShell` order, writes the helper script, and merges a `regravity-compact-rehydrate` (`PreInvocation`) entry into `~/.gemini/config/hooks.json` while keeping any existing custom hooks intact. Turning the switch off removes both the entry and script (**Restore original** only restores the client archive and leaves `hooks.json` untouched).
- **Triggers once per new compaction** — Normal turns return `{}` immediately with minimal overhead. Only when a new compaction event appears in the conversation transcript does it inject a concise recovery summary once (the initial request plus recent user requests, recently modified and inspected files, and recent key actions), skipping older historical compactions from before the switch was enabled.
- **Redacted & optional** — Common secrets and credentials (such as Bearer tokens, API keys, and private keys) are redacted before injection and output size is capped (16 KB default). Leave it off if native compaction already keeps enough context for your workflow; enable it if long chats tend to drop early constraints or re-search recently edited files.

### Providers and models

> [!IMPORTANT]
> Google account switching and external model integration require a verified Antigravity build (currently **2.37.0** on Windows x64). After a new Antigravity update, these two features may be temporarily unavailable until a matching Regravity release arrives (translations and other enhancements are usually unaffected). If you rely on them, hold off updating Antigravity until Regravity supports the new version.

Open **Google accounts** (`Google 账号`) or **Providers and models** (`供应商和模型`) in the left sidebar to enable them for Antigravity 2.37.0 on Windows x64:

- **Google accounts & ChatGPT subscription** — For Google, sign in inside Antigravity, then click **Save current account** in Regravity. To add another Google account, click **Add Google account** to back up the current account and restart Antigravity into its sign-in screen, then sign in there. Regravity saves the new account automatically. Saved accounts display subscription tier badges (`FREE`, `PRO`, `ULTRA`) and per-model-group remaining quotas with reset times so you can check availability before clicking **Switch and restart**. For ChatGPT, sign in via your default browser or copy the sign-in link to another browser on the same PC. All Google accounts share the same local projects and conversation history. Under **Models**, select the ChatGPT models you want and apply once to switch between them in chat. To plan with Neon and execute with GPT, enable **Allow ChatGPT subscription models as Orchestrator executors** before applying (requires Orchestrator access on your Google account).
- **Custom OpenAI-compatible services** — Under **Providers → Custom services**, enter a name and API base URL, plus an API key if the service requires authentication (leave the key blank for unauthenticated endpoints), then choose **Chat Completions** (default) or **Responses** (local gateways such as Magpie can use loopback URLs like `http://127.0.0.1:3425/v1`). Under **Models**, fetch the service's list or add an exact model ID, pick model chips across services, click **Test selected** to batch-test chat and tool calls, and apply once. Open **Model settings** to edit display names, test a single model, or override the context window (blank uses the provider's value, defaulting to 8,192 tokens). To also use custom service models as Orchestrator executors, enable **Allow custom service models as Orchestrator executors** before applying and confirm the context window in **Model settings** (requires Orchestrator access on your Google account).
- **Independent switches, Fast mode & privacy** — ChatGPT and each custom service have separate switches. A newly added service starts off and shows as pending once its first model is selected; click **Apply and restart** to activate the changes, or **Cancel changes** to discard them. Turning a provider off hides its models while keeping accounts, keys, selections, and your prior Orchestrator executor settings. For supported ChatGPT models, click the lightning bolt beside the model name to toggle **Fast mode** (outline = off, solid = on; hover for advertised speed; uses more subscription allowance; saved per account and model, independent of thinking effort). Use **Hide account details** (`隐私打码`) at the bottom of the left sidebar to mask installation paths, accounts, service URLs, session usage, sessions, and logs across the app.
- **Data routing, account switching & cleanup** — Using a subscription model or custom service sends conversation history, relevant code, and tool results to OpenAI or the selected endpoint under its own account/key. Switching a ChatGPT account prompts for confirmation and takes effect without restarting (pending tool results return to the requesting account), whereas switching a Google account uses **Switch and restart**. Disabling the feature or restoring Antigravity preserves local entries and authorizations: remove ChatGPT in Regravity to disconnect it. Removing a saved Google account deletes Regravity’s local copy. Sign out in Antigravity to end the current Google session.

<p align="center">
  <a href="./docs/images/google-accounts.webp"><img src="./docs/images/google-accounts.webp" width="580" alt="Saved Google accounts with ULTRA, PRO, and FREE tier badges and grouped model quota bars"></a>
  <br>
  <sub>Saved Google accounts with subscription tier badges and per-model-group quota overview (privacy mask enabled).</sub>
</p>

<p align="center">
  <a href="./docs/images/providers.webp"><img src="./docs/images/providers.webp" width="49%" alt="Provider switches with account details hidden"></a>
  <a href="./docs/images/model-selection.webp"><img src="./docs/images/model-selection-preview.webp" width="49%" alt="Selecting multiple models for chat"></a>
</p>

<table>
  <tr>
    <td width="35%" valign="top">
      <p align="center">
        <a href="./docs/images/chat-model-menu.webp"><img src="./docs/images/chat-model-menu.webp" width="305" alt="Chat model picker and thinking-effort slider"></a><br>
        <sub>Chat model picker and thinking-effort slider</sub>
      </p>
    </td>
    <td width="65%" valign="middle">
      <p align="center">
        <a href="./docs/images/chat-fast-mode.webp"><img src="./docs/images/chat-fast-mode.webp" width="360" alt="Fast mode tooltip for GPT-6.2 Sol: 2× speed and higher usage"></a><br>
        <sub>Fast mode tooltip for GPT-6.2 Sol: 2× speed and higher usage</sub>
      </p>
      <p align="center">
        <a href="./docs/images/orchestrator-models.webp"><img src="./docs/images/orchestrator-models.webp" width="570" alt="Orchestrator settings: Gemini 4 Neon plans and GPT-6.2 Sol executes"></a><br>
        <sub>Orchestrator settings: Gemini 4 Neon plans and GPT-6.2 Sol executes</sub>
      </p>
    </td>
  </tr>
</table>

### Session usage & local sessions archive

Both views live directly inside Regravity and read local Antigravity data in read-only mode — no client patching or restart is needed:

- **Session usage** (`会话用量`) — Scans local conversation databases to summarize total tokens, cache hit rate, an activity heatmap, daily trends, and breakdowns by model and workspace.
- **Sessions** (`会话管理`) — Full-text search across titles, messages, and code; workspace filtering and sorting (most recent, oldest, grouped by project, size, messages); conversation reader with collapsible thinking blocks, collapsed consecutive tool steps, and a **Show tools** toggle (also respected when copying or exporting `.md`); message and whole-session bookmarks with searchable notes; and single or batch cleanup to the Windows Recycle Bin.

<p align="center">
  <a href="./docs/images/session-usage.webp"><img src="./docs/images/session-usage.webp" width="49%" alt="Session usage dashboard with token summary, activity heatmap, and daily trend"></a>
  <a href="./docs/images/sessions-archive.webp"><img src="./docs/images/sessions-archive.webp" width="49%" alt="Local sessions archive in dark mode with bookmarks, thinking block, and tool-call toggle"></a>
  <br>
  <sub>Session usage dashboard (light mode) and local sessions archive reader (dark mode).</sub>
</p>

## Updates & CLI

### Updates

- **After an Antigravity update** — If translations or controls disappear, verify the tested client version at the top of this page, reopen the tool, and apply your settings again. Note that Google account switching and external models may remain unavailable on a newer Antigravity version until a matching Regravity update is released — hold off updating Antigravity if you rely on them.
- **Tool auto-updates** — At startup, the tool uses the previous check result to decide whether to contact GitHub and waits at least 6 hours after a successful check. A blue dot on **Settings** (`设置`) in the left sidebar indicates a new release; open it to inspect notes and update in place. Automatic checks can be toggled in **Settings** (`设置`), with **Check for updates** (`检查更新`) always available manually.

If the in-app update is unavailable, download [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe), close Regravity, and replace the old executable. Your settings carry over.

### PowerShell CLI

Run from PowerShell in the folder containing `regravity.exe`:

The provider examples below also set the Antigravity interface to English. Replace `en` with your preferred language code from `.\regravity.exe locales`.

| Task | Command |
| --- | --- |
| List language codes | `.\regravity.exe locales` |
| Apply Simplified Chinese | `.\regravity.exe apply --locale zh-CN` |
| Keep English + session metrics | `.\regravity.exe apply --locale en --session-metrics` |
| Keep English + effort slider | `.\regravity.exe apply --locale en --effort-slider` |
| Keep English + floating status bar | `.\regravity.exe apply --locale en --floating-hud` |
| Enable providers and models | `.\regravity.exe apply --locale en --account-models` |
| Disable providers and models | `.\regravity.exe apply --locale en --account-models=false` |
| Enable context recovery after compaction | `.\regravity.exe rehydrate --enable` |
| Disable context recovery after compaction | `.\regravity.exe rehydrate --disable` |
| Print redacted diagnostics (JSON) | `.\regravity.exe doctor` |
| Check current status | `.\regravity.exe status` |
| Restore official version | `.\regravity.exe restore` |
| Show all options | `.\regravity.exe --help` |

### Build from source

Requires Windows, PowerShell 7, Go 1.26.3+, and the Wails v2 CLI:

```powershell
.\build.ps1 -Target gui
```

Outputs `build/bin/regravity.exe`.

## Troubleshooting

- **Missing WebView2 on startup** — Install the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) and relaunch `regravity.exe`.

---

## Disclaimer

1. This is an unofficial, community-maintained project and is not affiliated with, endorsed by, or authorized by Google or Antigravity.
2. Google Antigravity and related trademarks belong to their respective owners.
3. This tool is provided for personal and educational use. Please ensure compliance with relevant software terms of service.

[MIT License](./LICENSE) · [Translation credits and licenses](./assets/patches/TRANSLATION-NOTICES.txt)
