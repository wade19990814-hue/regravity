<div align="center">
  <h1><img src="./docs/images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><em>Antigravity takes off; Regravity brings it back to your language and control.</em></p>
  <p>A lightweight tool for <strong>Google Antigravity</strong>: add 18 UI languages, chat controls, account switching, and external models on Windows, or use the cross-platform plugin inside Antigravity for sessions, usage, network checks, and safety hooks.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="Download latest Regravity for Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub Releases"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.41.1_tested-26344D?style=for-the-badge" alt="Tested with Antigravity App 2.41.1">
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT License"></a>
  </p>
  <p>
    <sub>
      <a href="./docs/i18n/README.zh-CN.md">简体中文</a> · <strong>English</strong> · <a href="./docs/i18n/README.zh-Hant.md">繁體中文</a> · <a href="./docs/i18n/README.ja.md">日本語</a> · <a href="./docs/i18n/README.ko.md">한국어</a> · <a href="./docs/i18n/README.de.md">Deutsch</a> · <a href="./docs/i18n/README.es.md">Español</a> · <a href="./docs/i18n/README.fr.md">Français</a> · <a href="./docs/i18n/README.pt-BR.md">Português (Brasil)</a> · <a href="./docs/i18n/README.ru.md">Русский</a> · <a href="./docs/i18n/README.tr.md">Türkçe</a> · <a href="./docs/i18n/README.vi.md">Tiếng Việt</a> · <a href="./docs/i18n/README.it.md">Italiano</a> · <a href="./docs/i18n/README.ar.md">العربية</a> · <a href="./docs/i18n/README.id.md">Bahasa Indonesia</a> · <a href="./docs/i18n/README.pl.md">Polski</a> · <a href="./docs/i18n/README.cs.md">Čeština</a> · <a href="./docs/i18n/README.hu.md">Magyar</a> · <a href="./docs/i18n/README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Quick start](#quick-start) · [Chat controls](#chat-controls) · [Models](#accounts-and-models) · [Sessions](#sessions-and-network) · [Plugin](#antigravity-plugin) · [Restore](#update-and-restore) · [CLI](#powershell)

<p align="center">
  <a href="./docs/images/chat-model-menu.webp"><img src="./docs/images/chat-model-menu.webp" width="34%" alt="Chat model picker and thinking-effort slider"></a>
  <a href="./docs/images/session-quota-before-first-call.webp"><img src="./docs/images/session-quota-before-first-call.webp" width="36%" alt="Session metrics and model quota remaining panel above the ring beside the model selector"></a>
</p>

<p align="center"><sub>Chat model picker and thinking-effort slider · Session metrics and model quotas</sub></p>

## Quick start

Regravity ships in two forms that work independently or side by side:
- **`regravity.exe` (Windows x64)** — portable setup window for UI translations, chat overlays, Google account switching, external models, and built-in session/network tools. Close it once your settings are applied.
- **[Antigravity Plugin](#antigravity-plugin) (Windows / macOS / Linux, Antigravity 2.39+)** — runs natively inside Antigravity without patching the client, so it keeps working across updates.

[Download regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) and run it directly (19 setup languages available in the bottom-left menu):

1. **Confirm the installation folder.** Use **Change location** if Antigravity is installed in a custom directory.
2. **Choose language and features.** Pick a language under **Language** (or keep English) and enable the options you want under **Features**. Translation only covers interface text and never touches your prompts or chat history.
3. **Quit Antigravity and apply.** Save your work, exit Antigravity completely, and click **Apply changes**. Once Antigravity reopens, you can close Regravity.

> [!WARNING]
> If Antigravity minimizes to the system tray when closed, quit it from the tray first. **Force quit and retry** can interrupt active sessions and lose unsaved edits.

<p align="center">
  <a href="./docs/images/language-settings.webp"><img src="./docs/images/language-settings.webp" width="63%" alt="Regravity setup window showing Antigravity v2.40.0, sidebar navigation, and Simplified Chinese selected"></a>
</p>

<p align="center"><sub>Setup on Antigravity 2.40.0</sub></p>

## Chat controls

| Feature | What it does |
| --- | --- |
| **Session metrics** | Hover the ring beside the model picker for 5-hour and weekly quotas, reset times, context usage, speed, and cache hits. |
| **Thinking effort slider** | Adjust supported thinking levels directly inside the model picker. |
| **Floating status bar** | Track background tasks and pending approvals from a compact always-on-top bar; click any row to jump straight back. |
| **In-chat message pins** | Pin messages or highlighted text to mark them on the left jump rail, keep key rules after context compaction, or open a new chat with pins attached. |
| **Post-compact memory aid** | After a long conversation is compressed, automatically restores recent goals, active steps, pinned rules, and workspace context on the next turn. |
| **Long-task completion reminder** | Sends a desktop notification (with optional sound) when a long run finishes or stops with an error. |
| **Safety guardrails** | Asks for confirmation before running destructive terminal commands or accessing sensitive files such as `.env` and private keys. |

The first four features apply together when you click **Apply changes**. **Post-compact memory aid**, **Long-task completion reminder**, and **Safety guardrails** take effect immediately without restarting, and automatically avoid duplicate runs if you also enable the Antigravity plugin.

<a href="./docs/images/floating-hud.webp"><img src="./docs/images/floating-hud.webp" width="100%" alt="Floating status bar in light mode with collapsed mini-pill and dark mode with inline settings drawer"></a>

<p align="center">
  <a href="./docs/images/thinking-effort-high.webp"><img src="./docs/images/thinking-effort-high.webp" width="45%" alt="Model picker with thinking effort set to High"></a>
  <a href="./docs/images/thinking-effort-max.webp"><img src="./docs/images/thinking-effort-max.webp" width="45%" alt="Model picker with thinking effort set to Max"></a>
</p>

<p align="center"><sub>Compare High and Max thinking effort</sub></p>

## Accounts and models

> [!IMPORTANT]
> Client-patched features (translations, chat overlays, account switching, and external models) target a verified Windows build — currently **Antigravity 2.41.1**. If you rely on them, wait for a matching Regravity release before updating Antigravity. Read-only views and the plugin continue working across client updates.

- **Google accounts**: Sign in inside Antigravity, then click **Save current account** under **Google accounts** (`Google 账号`). Add more accounts to view quotas side by side and switch with **Switch and restart** while keeping local projects and history intact.
- **ChatGPT & custom services**: Under **Providers and models** (`供应商和模型`), sign in to ChatGPT, scan local model gateways, or add OpenAI- and Anthropic-compatible endpoints. Select models inline, test connections, toggle **Fast mode** on supported ChatGPT models, and optionally allow Orchestrator execution.
- **Model routing**: Under **Model routing** (`模型调度`), configure **Main-chat auto-fallback** to switch to backup models automatically when a request hits rate limits or errors, and **Subtask cost-saving routing** to send read-only research or background title/summary calls to lighter models without disrupting your main conversation.
- **Switches & privacy**: Every provider can be disabled without losing its keys or model picks. **Hide account details** (`隐私打码`) masks paths, accounts, addresses, and logs before you take screenshots.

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

## Sessions and network

These tools are read-only and work inside `regravity.exe` without patching Antigravity — or inside Antigravity itself via the plugin below.

- **Session usage**: Review token totals, cache hit rate, estimated API cost, daily activity, model/workspace breakdowns, and cache health alerts.
- **Sessions**: Search local conversations, jump between matches, toggle thinking and tool blocks, manage bookmarks and notes, export Markdown, or send old sessions to the Recycle Bin.
- **Network check**: Inspect proxy/TUN routing and IPv4/IPv6 exit regions, check AI service reachability, run an on-demand speed test, and copy a redacted diagnostic report.

<p align="center">
  <a href="./docs/images/session-usage.webp"><img src="./docs/images/session-usage.webp" width="49%" alt="Session usage dashboard with token summary, activity heatmap, and daily trend"></a>
  <a href="./docs/images/sessions-archive.webp"><img src="./docs/images/sessions-archive.webp" width="49%" alt="Local sessions archive in dark mode with bookmarks, thinking block, and tool-call toggle"></a>
</p>

<p align="center">
  <a href="./docs/images/network-check.webp"><img src="./docs/images/network-check.webp" width="58%" alt="Network check showing masked proxy and IPv4/IPv6 exit regions, speed test, and AI service availability"></a>
</p>

## Antigravity plugin

For **Windows, macOS, and Linux** (**Antigravity 2.39+** and **Node.js 22.5+**), [`plugins/regravity`](./plugins/regravity/README.md) brings **Sessions**, **Usage**, **Network check**, **Features**, and chat-accessible tools (including reading and saving conversation pins) directly into Antigravity's sidebar and side pane without modifying the client.

- **On Windows with `regravity.exe`**: You can turn on **Companion plugin & Skill** directly under **Features** (opt-in; local edits are always preserved, and auto-updating unmodified files is optional).
- **Standalone / macOS / Linux**: Paste the prompt below into any Antigravity chat to install or update it automatically:

```text
Install (or update) the Regravity plugin for me: verify Node.js 22.5+ is installed, fetch only the plugins/regravity directory from https://github.com/wadewu-ml/regravity into my global Antigravity plugins folder (~/.gemini/config/plugins/regravity on macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity on Windows), clean up any temporary files, and do not hand-edit ~/.gemini/config/config.json. Confirm the plugin and regravity_studio MCP server are ready, then give me the [Regravity](customization://regravity) link.
```

See the **[Regravity Plugin Guide](./plugins/regravity/README.md)** for manual installation and a comparison with `regravity.exe`.

## Update and restore

- **Update**: Check **Settings** when the blue dot appears, or replace `regravity.exe`. After an Antigravity update, reopen Regravity to restore your previous language and feature setup in one click.
- **Restore**: Save your work, quit Antigravity, and choose **Settings → Restore original**. Keep `resources/app.asar.clean-backup` in place. Instant hooks and the companion plugin can be switched off independently under **Features**.

## PowerShell

Replace `en` with any language code listed by `.\regravity.exe locales`.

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

## Troubleshooting

- **Missing WebView2 on startup**: Install the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) and relaunch `regravity.exe`.

---

## Disclaimer

1. This is an unofficial, community-maintained project and is not affiliated with, endorsed by, or authorized by Google or Antigravity.
2. Google Antigravity and related trademarks belong to their respective owners.
3. This tool is provided for personal and educational use. Please ensure compliance with relevant software terms of service.

[MIT License](./LICENSE) · [Translation credits and licenses](./assets/patches/TRANSLATION-NOTICES.txt)
