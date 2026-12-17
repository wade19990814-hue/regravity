<div align="center">
  <h1><img src="./docs/images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><em>Antigravity takes off; Regravity brings it back to your language and control.</em></p>
  <p>A lightweight companion for <strong>Google Antigravity</strong>: 18 UI languages, chat controls, multi-account switching, external models &amp; routing, local sessions, notes, usage, and network checks on Windows — plus a cross-platform zero-patch plugin.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="Download latest Regravity for Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub Releases"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.41.3_tested-26344D?style=for-the-badge" alt="Tested with Antigravity App 2.41.3">
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT License"></a>
  </p>
  <p>
    <sub>
      <a href="./docs/i18n/README.zh-CN.md">简体中文</a> · <strong>English</strong> · <a href="./docs/i18n/README.zh-Hant.md">繁體中文</a> · <a href="./docs/i18n/README.ja.md">日本語</a> · <a href="./docs/i18n/README.ko.md">한국어</a> · <a href="./docs/i18n/README.de.md">Deutsch</a> · <a href="./docs/i18n/README.es.md">Español</a> · <a href="./docs/i18n/README.fr.md">Français</a> · <a href="./docs/i18n/README.pt-BR.md">Português (Brasil)</a> · <a href="./docs/i18n/README.ru.md">Русский</a> · <a href="./docs/i18n/README.tr.md">Türkçe</a> · <a href="./docs/i18n/README.vi.md">Tiếng Việt</a> · <a href="./docs/i18n/README.it.md">Italiano</a> · <a href="./docs/i18n/README.ar.md">العربية</a> · <a href="./docs/i18n/README.id.md">Bahasa Indonesia</a> · <a href="./docs/i18n/README.pl.md">Polski</a> · <a href="./docs/i18n/README.cs.md">Čeština</a> · <a href="./docs/i18n/README.hu.md">Magyar</a> · <a href="./docs/i18n/README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Quick start](#quick-start) · [Chat controls](#chat-controls) · [Models](#accounts-and-models) · [Sessions & Notes](#sessions-notes-and-network) · [Plugin](#antigravity-plugin) · [Restore](#update-and-restore)

<p align="center">
  <a href="./docs/images/chat-model-menu.webp"><img src="./docs/images/chat-model-menu.webp" width="34%" alt="Chat model picker and thinking-effort slider"></a>
  <a href="./docs/images/session-quota-before-first-call.webp"><img src="./docs/images/session-quota-before-first-call.webp" width="36%" alt="Session metrics and model quota remaining panel above the ring beside the model selector"></a>
</p>

<p align="center"><sub>Chat model picker and thinking-effort slider · Session metrics and model quotas</sub></p>

## Quick start

Regravity ships in two forms that work independently or side by side:
- **`regravity.exe` (Windows x64)** — portable setup app for 18 UI languages, chat overlays, Google account switching, external models, and built-in sessions/notes/network tools. Close it after applying.
- **[Antigravity Plugin](#antigravity-plugin) (Windows / macOS / Linux, Antigravity 2.39+)** — zero-patch plugin inside Antigravity that survives client updates automatically.

[Download regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) and run it directly:

1. **Choose language & features.** Pick a UI language (or keep English) and toggle the options you want under **Features**. Translation only covers interface text and never modifies your prompts or chat history.
2. **Quit Antigravity and apply.** Exit Antigravity completely (including the system tray) and click **Apply changes**. Reopen Antigravity and close Regravity.

<p align="center">
  <a href="./docs/images/language-settings.webp"><img src="./docs/images/language-settings.webp" width="63%" alt="Regravity setup window showing Antigravity v2.41.3, sidebar navigation, and Simplified Chinese selected"></a>
</p>

<p align="center"><sub>Setup on Antigravity 2.41.3</sub></p>

## Chat controls

| Feature | What it does |
| --- | --- |
| **Session metrics** | Hover the ring beside the model picker for 5-hour and weekly quotas, reset times, context usage, speed, and cache hits. |
| **Thinking effort slider** | Adjust supported thinking levels directly inside the model picker. |
| **Floating status bar** | Track background tasks and pending approvals from a compact always-on-top bar; click any row to jump straight back. |
| **In-chat message pins** | Pin messages, highlighted excerpts, or custom pins onto the jump rail with exact-paragraph jump; click once to inject for the next turn (`Next 1×`), double-click to inject every turn (`Always`), or start a new chat carrying only your pins. |
| **Post-compact memory aid** | Automatically restores recent goals, active steps, pinned rules, and workspace context on the next turn after compaction. |
| **Safety guardrails** | Asks for confirmation before running destructive terminal commands or accessing sensitive files such as `.env` and private keys. |

The first four features apply on restart; **Post-compact memory aid** and **Safety guardrails** take effect immediately and deduplicate automatically with the plugin.

<a href="./docs/images/floating-hud.webp"><img src="./docs/images/floating-hud.webp" width="100%" alt="Floating status bar in light mode with collapsed mini-pill and dark mode with inline settings drawer"></a>

<p align="center">
  <a href="./docs/images/thinking-effort-high.webp"><img src="./docs/images/thinking-effort-high.webp" width="45%" alt="Model picker with thinking effort set to High"></a>
  <a href="./docs/images/thinking-effort-max.webp"><img src="./docs/images/thinking-effort-max.webp" width="45%" alt="Model picker with thinking effort set to Max"></a>
</p>

<p align="center"><sub>Compare High and Max thinking effort</sub></p>

## Accounts and models

> [!IMPORTANT]
> Client-patched features (translations, chat overlays, account switching, and external models) target a verified Windows build — currently **Antigravity 2.41.3**. Read-only views and the plugin continue working across client updates.

- **Google accounts**: Save multiple signed-in accounts, view live quotas side by side (including tier changes and quota errors), and switch with **Switch and restart** while keeping local projects and history intact.
- **ChatGPT & custom services**: Sign in to ChatGPT, scan local model gateways, or add OpenAI- and Anthropic-compatible endpoints; select models inline, test connections, toggle **Fast mode**, and optionally enable Orchestrator execution.
- **Model routing**: Configure **Main-chat auto-fallback** for rate limits or server errors, and **Subtask cost-saving routing** to send read-only research or background title/summary calls to lighter models.
- **Privacy mask**: **Hide account details** (`隐私打码`) masks paths, accounts, addresses, and logs before taking screenshots.

<p align="center">
  <a href="./docs/images/google-accounts.webp"><img src="./docs/images/google-accounts.webp" width="49%" alt="Saved Google accounts with ULTRA, PRO, and FREE tier badges and grouped model quota rings"></a>
  <a href="./docs/images/providers.webp"><img src="./docs/images/providers.webp" width="49%" alt="Providers and inline model selection with account details hidden"></a>
</p>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="./docs/images/chat-fast-mode.webp"><img src="./docs/images/chat-fast-mode.webp" width="360" alt="Fast mode tooltip for GPT-6.2 Sol: 2× speed and higher usage"></a><br>
        <sub>Fast mode tooltip for GPT-6.2 Sol: 2× speed and higher usage</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="./docs/images/orchestrator-models.webp"><img src="./docs/images/orchestrator-models.webp" width="570" alt="Orchestrator settings: Gemini 4 Neon plans and GPT-6.2 Sol executes"></a><br>
        <sub>Orchestrator settings: Gemini 4 Neon plans and GPT-6.2 Sol executes</sub>
      </p>
    </td>
  </tr>
</table>

## Sessions, notes, and network

These tools work without patching Antigravity — inside `regravity.exe` or inside Antigravity via the plugin below.

- **Sessions & Local Notes**: Search local conversations, jump between matches, toggle thinking and tool blocks, export Markdown, or recycle old sessions. Open the dedicated **Notes** sub-page to create, search, edit, and copy reusable local notes (with timestamp, source session ID/title, and project), convert any pinned item into a note in one click, and let Antigravity read or save your notes directly via the Regravity Skill & MCP tools.
- **Session usage**: Review token totals, cache hit rate, estimated API cost, daily activity, model/workspace breakdowns, and cache health alerts.
- **Network check**: Inspect proxy/TUN routing and **IPv4 / IPv6** exit regions (with ISP tooltip), check AI service reachability, run an on-demand speed test, and copy a redacted report.

<p align="center">
  <a href="./docs/images/session-usage.webp"><img src="./docs/images/session-usage.webp" width="49%" alt="Session usage dashboard with token summary, activity heatmap, and daily trend"></a>
  <a href="./docs/images/sessions-archive.webp"><img src="./docs/images/sessions-archive.webp" width="49%" alt="Local sessions archive in dark mode with bookmarks, thinking block, and tool-call toggle"></a>
</p>

<p align="center">
  <a href="./docs/images/sessions-notes.webp"><img src="./docs/images/sessions-notes.webp" width="49%" alt="Standalone local Notes page in dark mode with search, project/session tags, Markdown body, and copy/jump actions"></a>
  <a href="./docs/images/network-check.webp"><img src="./docs/images/network-check.webp" width="49%" alt="Network check showing masked proxy and IPv4/IPv6 exit regions, speed test, and AI service availability"></a>
</p>

## Antigravity plugin

For **Windows, macOS, and Linux** (**Antigravity 2.39+** and **Node.js 22.5+**), [`plugins/regravity`](./plugins/regravity/README.md) brings **Sessions**, **Usage**, **Network check**, **Features**, and chat-accessible Skill/MCP tools (reading and saving both **conversation pins** and **local notes**) directly into Antigravity without patching the client.

- **On Windows with `regravity.exe`**: Turn on **Regravity companion plugin** under **Features** (opt-in; local edits are preserved and backed up to the Recycle Bin before any confirmed overwrite).
- **Standalone / macOS / Linux**: Paste this prompt into any Antigravity chat to install or update automatically:

```text
Install (or update) the Regravity plugin for me: verify Node.js 22.5+ is installed, fetch only the plugins/regravity directory from https://github.com/wadewu-ml/regravity into my global Antigravity plugins folder (~/.gemini/config/plugins/regravity on macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity on Windows), clean up any temporary files, and do not hand-edit ~/.gemini/config/config.json. Confirm the plugin and regravity_studio MCP server are ready, then give me the [Regravity](customization://regravity) link.
```

See the **[Regravity Plugin Guide](./plugins/regravity/README.md)** for manual setup and a full comparison with `regravity.exe`.

## Update and restore

- **Update**: Check **Settings** when the blue dot appears, or replace `regravity.exe`. After an Antigravity update, reopen Regravity to restore your language and features in one click.
- **Restore**: Quit Antigravity and choose **Settings → Restore original** (keep `resources/app.asar.clean-backup` in place). Instant hooks and the companion plugin can be toggled off independently under **Features**.

<details>
<summary>CLI commands, build from source &amp; troubleshooting</summary>

Replace `en` with any language code from `.\regravity.exe locales`:

| Task | Command |
| --- | --- |
| List languages | `.\regravity.exe locales` |
| Apply Simplified Chinese | `.\regravity.exe apply --locale zh-CN` |
| Apply chat overlays | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| Enable / disable models | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| Memory aid hook | `.\regravity.exe rehydrate --enable` / `--disable` |
| Companion plugin | `.\regravity.exe plugin --install` / `--update` / `--remove` |
| Status / doctor / restore | `.\regravity.exe status` / `doctor` / `restore` |

- **Build from source** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.
- **Missing WebView2 on startup**: Install the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) and relaunch `regravity.exe`.

</details>

---

## Disclaimer

1. This is an unofficial, community-maintained project and is not affiliated with, endorsed by, or authorized by Google or Antigravity.
2. Google Antigravity and related trademarks belong to their respective owners.
3. This tool is provided for personal and educational use. Please ensure compliance with relevant software terms of service.

[MIT License](./LICENSE) · [Translation credits and licenses](./assets/patches/TRANSLATION-NOTICES.txt)
