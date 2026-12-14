<div align="center">
  <h1><img src="./docs/images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><strong>Use ChatGPT alongside Gemini in Google Antigravity and check your remaining quota right in the chat.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="Download latest Regravity for Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub Releases"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.40.0_tested-26344D?style=for-the-badge" alt="Tested with Antigravity App 2.40.0">
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT License"></a>
  </p>
  <p>
    <sub>
      <a href="./docs/i18n/README.zh-CN.md">简体中文</a> · <strong>English</strong> · <a href="./docs/i18n/README.zh-Hant.md">繁體中文</a> · <a href="./docs/i18n/README.ja.md">日本語</a> · <a href="./docs/i18n/README.ko.md">한국어</a> · <a href="./docs/i18n/README.de.md">Deutsch</a> · <a href="./docs/i18n/README.es.md">Español</a> · <a href="./docs/i18n/README.fr.md">Français</a> · <a href="./docs/i18n/README.pt-BR.md">Português (Brasil)</a> · <a href="./docs/i18n/README.ru.md">Русский</a> · <a href="./docs/i18n/README.tr.md">Türkçe</a> · <a href="./docs/i18n/README.vi.md">Tiếng Việt</a> · <a href="./docs/i18n/README.it.md">Italiano</a> · <a href="./docs/i18n/README.ar.md">العربية</a> · <a href="./docs/i18n/README.id.md">Bahasa Indonesia</a> · <a href="./docs/i18n/README.pl.md">Polski</a> · <a href="./docs/i18n/README.cs.md">Čeština</a> · <a href="./docs/i18n/README.hu.md">Magyar</a> · <a href="./docs/i18n/README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Quick start](#quick-start) · [Chat controls](#chat-controls) · [Models](#accounts-and-models) · [Sessions](#sessions-and-network) · [Restore](#update-and-restore) · [CLI](#powershell)

<p align="center">
  <a href="./docs/images/chat-model-menu.webp"><img src="./docs/images/chat-model-menu.webp" width="34%" alt="Chat model picker and thinking-effort slider"></a>
  <a href="./docs/images/session-quota-before-first-call.webp"><img src="./docs/images/session-quota-before-first-call.webp" width="36%" alt="Session metrics and model quota remaining panel above the ring beside the model selector"></a>
</p>

<p align="center"><sub>Chat model picker and thinking-effort slider · Session metrics and model quotas</sub></p>

## Quick start

[Download regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) for **Windows x64**. Run it directly. Setup supports 19 languages.

1. **Check the folder.** Use **Change location** to select the folder containing `Antigravity.exe` if needed.
2. **Choose your setup.** Pick one of 18 translations under **Language**, or keep English. Under **Features**, enable only the controls you want. Translation leaves prompts and chat history untouched.
3. **Save your work** and quit Antigravity. Click **Apply changes**. Once Antigravity reopens, you can close Regravity.

> [!WARNING]
> If Antigravity stays in the system tray, quit it there. **Force quit and retry** can interrupt sessions and lose unsaved edits.

<p align="center">
  <a href="./docs/images/language-settings.webp"><img src="./docs/images/language-settings.webp" width="63%" alt="Regravity setup window showing Antigravity v2.40.0, sidebar navigation, and Simplified Chinese selected"></a>
</p>

<p align="center"><sub>Setup on Antigravity 2.40.0</sub></p>

## Chat controls

| Enable in Features | Where to use it |
| --- | --- |
| **Session metrics** | Hover the ring beside the model picker for 5-hour and weekly quotas and reset times. After a call, check context usage, speed, cache hits and time to first token. |
| **Thinking effort slider** | Open the model picker, drag to a supported level and release to apply. |
| **Floating status bar** | Follow background chats, spot approval requests and click a row to return. Collapse the bar or adjust opacity and sound in its drawer. |
| **Post-compact memory aid** | After a long chat is compressed, the next invocation gets a one-time recap of requests, active steps, recent errors, files and available Git status. |

The memory aid takes effect immediately. It installs a `PreInvocation` hook in `~/.gemini/config/hooks.json`, using Node.js, Python 3 or PowerShell. The recap filters common secrets and defaults to a 16 KiB limit. Leave it off if you prefer to keep workspace details out of model context. On macOS, Linux, or if you prefer a zero-patch install on Windows, use the standalone Antigravity 2.39+ plugin in [Regravity Memory Aid](./plugins/regravity-memory-aid/README.md).

<a href="./docs/images/floating-hud.webp"><img src="./docs/images/floating-hud.webp" width="100%" alt="Floating status bar in light mode with collapsed mini-pill and dark mode with inline settings drawer"></a>

<p align="center">
  <a href="./docs/images/thinking-effort-high.webp"><img src="./docs/images/thinking-effort-high.webp" width="45%" alt="Model picker with thinking effort set to High"></a>
  <a href="./docs/images/thinking-effort-max.webp"><img src="./docs/images/thinking-effort-max.webp" width="45%" alt="Model picker with thinking effort set to Max"></a>
</p>

<p align="center"><sub>Compare High and Max thinking effort</sub></p>

## Accounts and models

> [!IMPORTANT]
> Google account switching and external models require a verified Antigravity build (currently **2.40.0** on Windows x64). Hold off updating Antigravity if you rely on them until a matching Regravity release arrives.

- **Google accounts**: Sign in inside Antigravity, then click **Save current account** in **Google accounts** (`Google 账号`). Use **Add Google account** to add more accounts with shared local projects and history, inspect `FREE`/`PRO`/`ULTRA` tiers and quotas, and switch via **Switch and restart**.
- **ChatGPT & custom services**: In **Providers and models** (`供应商和模型`), sign in to ChatGPT or add custom OpenAI-compatible services (**Chat Completions** or **Responses**, including local loopback gateways). Pick models, batch-test with **Test selected**, toggle **Fast mode** on supported ChatGPT models, and optionally enable Orchestrator execution per provider type.
- **Privacy & cleanup**: Each provider has an independent switch; disabling keeps saved keys and selections. **Hide account details** (`隐私打码`) masks paths, accounts, URLs, IP addresses, and logs across the app.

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

These tools work in Regravity without patching Antigravity.

- **Session usage** shows token totals, cache hits, activity by day and usage by model. Filter recent chats by workspace or keyword.
- **Sessions** searches local history. Read Markdown, collapse thoughts and tool calls, bookmark with notes, export to Markdown or move old sessions to the Recycle Bin.
- **Network check** compares proxy settings and IPv4/IPv6 regions. Run AI service checks or include streaming sites, measure speed and jitter, and copy a redacted report.

<p align="center">
  <a href="./docs/images/session-usage.webp"><img src="./docs/images/session-usage.webp" width="49%" alt="Session usage dashboard with token summary, activity heatmap, and daily trend"></a>
  <a href="./docs/images/sessions-archive.webp"><img src="./docs/images/sessions-archive.webp" width="49%" alt="Local sessions archive in dark mode with bookmarks, thinking block, and tool-call toggle"></a>
</p>

<p align="center">
  <a href="./docs/images/network-check.webp"><img src="./docs/images/network-check.webp" width="58%" alt="Network check showing masked proxy and IPv4/IPv6 exit regions, speed test, and AI service availability"></a>
</p>

## Update and restore

- **Update** from **Settings** when the blue dot appears, or replace the executable. Reopen Regravity and click **Reapply** after a client or tool update. Opening setup also refreshes an enabled memory aid.
- **Restore** by saving your work, quitting Antigravity and selecting **Settings → Restore original**. Keep `resources/app.asar.clean-backup` in place. To remove the memory aid, switch it off separately in **Features**.

## PowerShell

Use any language code from `.\regravity.exe locales` in place of `en`.

| Task | Command |
| --- | --- |
| List language codes | `.\regravity.exe locales` |
| Apply Simplified Chinese | `.\regravity.exe apply --locale zh-CN` |
| Apply metrics / slider / HUD | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| Enable / disable providers | `.\regravity.exe apply --locale en --account-models` / `.\regravity.exe apply --locale en --account-models=false` |
| Post-compact memory aid | `.\regravity.exe rehydrate --enable` / `.\regravity.exe rehydrate --disable` |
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
