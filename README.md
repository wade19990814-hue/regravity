<div align="center">
  <img src="./frontend/dist/appicon.png" width="68" height="68" alt="Regravity icon">
  <h1>Regravity</h1>
  <p><em>Antigravity takes off; Regravity brings it back to your language and control.</em></p>
  <p>Portable Windows enhancement tool for <strong>Google Antigravity</strong>: 18 translation packs, session metrics &amp; quotas, thinking-effort slider, floating status bar, session usage &amp; archive manager, on-demand network diagnostics, Google account switching, and ChatGPT or custom OpenAI-compatible models. The setup window supports 19 languages.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-0F9D58?style=flat&logo=windows&logoColor=white" alt="Download latest Regravity for Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-18181B?style=flat&logo=github" alt="GitHub Releases"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.39.0_tested-18181B?style=flat" alt="Tested with Antigravity App 2.39.0">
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

- **18 translation packs** — Translates Antigravity menus, settings, chat controls, and dialogs (`zh-CN`, `zh-Hant`, `ja`, `ko`, `de`, `es`, `fr`, `pt-BR`, `ru`, `tr`, `vi`, `it`, `ar`, `id`, `pl`, `cs`, `hu`, `bg`) without touching user prompts or conversations.
- **Session metrics & model quotas** *(optional)* — Adaptive pill beside the model selector with live 5-hour/weekly quotas, context usage, streaming & overall speed, cache hit rate, TTFT, and local reset times.
- **Thinking-effort slider** *(optional)* — Inline capsule slider inside the model picker for models with selectable thinking effort.
- **Floating status bar** *(optional)* — Compact always-on-top bar while Antigravity is in the background for running, approval-waiting, finished, and errored chats; click any row to jump back, collapse to a mini-pill, or tune opacity, pin, foreground visibility, and sound alerts.
- **Context recovery after compaction** *(optional)* — Registers a native `PreInvocation` hook to restore key goals and recent file context once after long-chat compaction (no client patching or restart required).
- **Providers & models** *(optional)* — Switch Google accounts with shared local history and view per-account tiers (`FREE` / `PRO` / `ULTRA`) & quotas; add ChatGPT subscriptions (with Fast mode) and custom OpenAI-compatible services in chat and as Orchestrator executors.
- **Session usage & local sessions archive** *(built-in, read-only)* — Inspect token totals, cache hit rates, heatmap, daily trends, and filterable recent conversations under **Session usage**; full-text search, Markdown-rendered reader (collapsible thinking & tool toggles), bookmarks with notes, Markdown export, and Recycle Bin cleanup under **Sessions**.
- **Network check** *(built-in, on-demand)* — Detects system/env proxies and active TUN adapters, checks IPv4/IPv6 exits and region conflicts, tests AI services (Google, Antigravity API, Gemini, ChatGPT, Claude, Grok, Meta AI, Perplexity, GitHub, plus enabled custom services) or full AI + streaming checks, and runs an independent on-demand bandwidth & jitter test with one-click redacted report copy.
- **Modular & reversible** — Every feature works independently (including over English UI). Close Regravity after applying, and restore the official archive anytime from the clean backup.

## Quick start

> [!TIP]
> Chinese labels in parentheses match the screenshot above. Switch setup language or **Hide account details** (`隐私打码`) at the bottom left; change **Appearance** (`外观主题`: System / Light / Dark) in **Settings** (`设置`).

1. Run `regravity.exe`. If the detected folder is wrong, click **Change location** (`更改位置`) and select the folder containing `Antigravity.exe`.
2. Pick a language under **Language** (`界面语言`), or keep **English**.
3. Open **Features** (`功能增强`) to enable **Session metrics** (`会话指标`), **Thinking effort slider** (`思考强度滑块`), **Floating status bar** (`悬浮状态条`), or **Context recovery after compaction** (`上下文压缩后自动恢复`).
4. Save your work, quit Antigravity, and click **Apply changes** (`应用更改`). Antigravity reopens with your settings, and you can close Regravity.

- **Reapply** — Click **Reapply** (`重新应用`) after a Regravity update to refresh translations or controls.
- **Restore original** — Quit Antigravity, open **Settings** (`设置`), and click **Restore original** (`还原官方版本`). Keep `resources/app.asar.clean-backup` inside the Antigravity folder for restoration.

> [!WARNING]
> Save your work and quit Antigravity normally before applying or restoring. **Force quit and retry** (`强制退出并重试`) interrupts active sessions and can lose unsaved edits.

## Highlights

### Session metrics, thinking slider & floating status bar

- **Metrics & quotas**: Hover the pill/ring beside the model selector to see grouped Google quotas immediately; context usage, streaming/overall speed, cache hit rate, and TTFT populate after the first model call. Switch **Auto expand / Ring only** in the popover header.
- **Thinking-effort slider**: Drag detents directly inside the model picker above **View Usage** and release to apply.
- **Floating status bar**: Shows background conversation status in two-line rows with jump-to-chat, mini-pill collapse, and an inline settings drawer.
- **Context recovery**: Toggles immediately via `~/.gemini/config/hooks.json` (`Node.js → Python 3 → PowerShell`), redacting common secrets before injecting a concise post-compaction summary.

<p align="center">
  <a href="./docs/images/session-quota-before-first-call.webp"><img src="./docs/images/session-quota-before-first-call.webp" width="380" alt="Session metrics and model quota remaining panel above the ring beside the model selector"></a>
  &nbsp;&nbsp;
  <a href="./docs/images/thinking-effort-high.webp"><img src="./docs/images/thinking-effort-high.webp" height="290" alt="Model picker with thinking effort set to High"></a>
  &nbsp;&nbsp;
  <a href="./docs/images/thinking-effort-max.webp"><img src="./docs/images/thinking-effort-max.webp" height="290" alt="Model picker with thinking effort set to Max"></a>
</p>

<p align="center">
  <a href="./docs/images/floating-hud.webp"><img src="./docs/images/floating-hud.webp" width="580" alt="Floating status bar in light mode with collapsed mini-pill and dark mode with inline settings drawer"></a>
</p>

### Providers and models

> [!IMPORTANT]
> Google account switching and external models require a verified Antigravity build (currently **2.39.0** on Windows x64). Hold off updating Antigravity if you rely on them until a matching Regravity release arrives.

- **Google accounts**: Sign in inside Antigravity, then click **Save current account** in **Google accounts** (`Google 账号`). Use **Add Google account** to add more accounts with shared local projects and history, inspect `FREE`/`PRO`/`ULTRA` tiers and quotas, and switch via **Switch and restart**.
- **ChatGPT & custom services**: In **Providers and models** (`供应商和模型`), sign in to ChatGPT or add custom OpenAI-compatible services (**Chat Completions** or **Responses**, including local loopback gateways). Pick models, batch-test with **Test selected**, toggle **Fast mode** on supported ChatGPT models, and optionally enable Orchestrator execution per provider type.
- **Privacy & cleanup**: Each provider has an independent switch; disabling keeps saved keys and selections. **Hide account details** (`隐私打码`) masks paths, accounts, URLs, IP addresses, and logs across the app.

<p align="center">
  <a href="./docs/images/google-accounts.webp"><img src="./docs/images/google-accounts.webp" width="560" alt="Saved Google accounts with ULTRA, PRO, and FREE tier badges and grouped model quota bars"></a>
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

### Session usage, archive & network check

These three views run directly inside Regravity with zero client patching or background overhead:

- **Session usage** (`会话用量`): Token totals, cache hit rate, activity heatmap, daily trend, model breakdown, and searchable/filterable recent conversations.
- **Sessions** (`会话管理`): Full-text search, project grouping, Markdown-rendered reader with collapsible thinking/tools, bookmarks with notes, `.md` export, and Recycle Bin cleanup.
- **Network check** (`网络检测`): Detects system/env proxies and TUN adapters (or tests a custom proxy), reports IPv4/IPv6 exits and region warnings, probes **AI only** (Google, Antigravity API, Gemini, ChatGPT, Claude, Grok, Meta AI, Perplexity, GitHub, plus enabled custom services) or **Full check** (+ YouTube, Netflix, Disney+, Spotify, TikTok, Google Search), and includes an independent on-demand speed test and redacted report export.

<p align="center">
  <a href="./docs/images/session-usage.webp"><img src="./docs/images/session-usage.webp" width="49%" alt="Session usage dashboard with token summary, activity heatmap, and daily trend"></a>
  <a href="./docs/images/sessions-archive.webp"><img src="./docs/images/sessions-archive.webp" width="49%" alt="Local sessions archive in dark mode with bookmarks, thinking block, and tool-call toggle"></a>
</p>

## Updates, CLI & build

- **Updates**: Regravity checks GitHub Releases automatically (at most every 6 hours, toggleable in **Settings**). A blue dot on **Settings** (`设置`) signals a new release with localized Markdown release notes and in-place update. After an Antigravity update, reopen Regravity and reapply.
- **PowerShell CLI** (replace `en` with any code from `.\regravity.exe locales`):

| Task | Command |
| --- | --- |
| List language codes | `.\regravity.exe locales` |
| Apply Simplified Chinese | `.\regravity.exe apply --locale zh-CN` |
| Apply metrics / slider / HUD | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| Enable / disable providers | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| Toggle context recovery hook | `.\regravity.exe rehydrate --enable` / `--disable` |
| Status / diagnostics / restore | `.\regravity.exe status` / `doctor` / `restore` |

- **Build from source** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

## Troubleshooting

- **Missing WebView2 on startup** — Install the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) and relaunch `regravity.exe`.

---

## Disclaimer

1. This is an unofficial, community-maintained project and is not affiliated with, endorsed by, or authorized by Google or Antigravity.
2. Google Antigravity and related trademarks belong to their respective owners.
3. This tool is provided for personal and educational use. Please ensure compliance with relevant software terms of service.

[MIT License](./LICENSE) · [Translation credits and licenses](./assets/patches/TRANSLATION-NOTICES.txt)
