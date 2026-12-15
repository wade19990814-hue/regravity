<div align="center">
  <h1><img src="./docs/images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><em>Antigravity takes off; Regravity brings it back to your language and control.</em></p>
  <p>Enhancement suite for <strong>Google Antigravity</strong>: Windows desktop tool for 18 UI translations, inline quotas, thinking-effort slider, floating HUD, account switching, and external models/routing — plus a cross-platform zero-patch plugin for Sessions, Usage, Network check, and guardrails.</p>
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

> [!TIP]
> **Two ways to use Regravity (use either alone, or both together without conflict):**
> - **`regravity.exe` desktop setup tool (Windows x64, below)** — patches the client once to add 18 UI translations, the inline quota ring, thinking-effort slider, floating HUD, Google multi-account switching, and external models / routing, plus standalone session & network views. Close `regravity.exe` after applying.
> - **[Regravity Plugin](#antigravity-plugin) (Windows / macOS / Linux, Antigravity 2.39+)** — zero-patch plugin running natively inside Antigravity's sidebar and side pane (Sessions, Usage & cache health, Network check & speed test, Agent tools, Post-compact memory aid, and Safety guardrails); survives Antigravity updates automatically.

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
| **Long-task completion reminder** | Sends an OS desktop notification and optional sound when a long run finishes or stops with an error (configurable duration threshold; short replies stay quiet). |
| **Safety guardrails** | Requires confirmation before destructive shell commands (`rm -rf`, `git push --force`, `git reset --hard`, `DROP TABLE`, `curl \| sh`) or reading/editing sensitive files (`.env`, `~/.ssh` keys, `*.pem`/`*.key`, `credentials.json`). |

The first three controls patch `app.asar` when you click **Apply changes**. **Post-compact memory aid**, **Long-task completion reminder**, and **Safety guardrails** take effect immediately without restarting: they register global hooks in `~/.gemini/config/hooks.json` (filtering common secrets and capping recaps at 16 KiB). If you also install the [Regravity Plugin](#antigravity-plugin), both sides share state and deduplicate automatically.

<a href="./docs/images/floating-hud.webp"><img src="./docs/images/floating-hud.webp" width="100%" alt="Floating status bar in light mode with collapsed mini-pill and dark mode with inline settings drawer"></a>

<p align="center">
  <a href="./docs/images/thinking-effort-high.webp"><img src="./docs/images/thinking-effort-high.webp" width="45%" alt="Model picker with thinking effort set to High"></a>
  <a href="./docs/images/thinking-effort-max.webp"><img src="./docs/images/thinking-effort-max.webp" width="45%" alt="Model picker with thinking effort set to Max"></a>
</p>

<p align="center"><sub>Compare High and Max thinking effort</sub></p>

## Accounts and models

> [!IMPORTANT]
> Client-patched features (UI translation, chat overlays, Google account switching, and external models) require a verified Antigravity build (currently **2.41.1** on Windows x64). Hold off updating Antigravity if you rely on external models or account switching until a matching Regravity release arrives; zero-patch tools (Sessions, Usage, Network check, Memory aid, and the [Regravity Plugin](#antigravity-plugin)) keep working across client updates.

- **Google accounts**: Sign in inside Antigravity, then click **Save current account** in **Google accounts** (`Google 账号`). Use **Add Google account** to add more accounts with shared local projects and history, inspect `FREE`/`PRO`/`ULTRA` tiers and quotas, and switch via **Switch and restart**.
- **ChatGPT & custom services**: In **Providers and models** (`供应商和模型`), sign in to ChatGPT, use **Scan local** (`扫描本机`) to detect local loopback servers, or add custom services (**Chat Completions**, **Responses**, or **Anthropic Messages**). Pick models, batch-test with **Test selected**, toggle **Fast mode** on supported ChatGPT models, and optionally enable Orchestrator execution per provider type.
- **Model routing**: In **Model routing** (`模型调度`), **Main-chat auto-fallback** (429/quota/5xx failover with optional ChatGPT rotation, per-model chains, and cooldowns) and **Subtask cost-saving routing** (read-only research subagents and background titles/summaries, with per-subtask thinking effort and automatic fallback to the original model) operate independently.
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

These read-only tools work directly inside the `regravity.exe` window without patching Antigravity — or natively inside Antigravity via the [Regravity Plugin](#antigravity-plugin) below.

- **Session usage** shows token totals, cache hit rate, reference equivalent API cost, activity by day, usage by model and workspace, and a **Cache health check** to spot model switches or cache drops.
- **Sessions** searches local history with in-reader match navigation. Read Markdown, collapse thoughts and tool calls, bookmark with notes, export to Markdown (optionally including thinking blocks) or move old sessions to the Recycle Bin.
- **Network check** compares proxy/TUN settings and IPv4/IPv6 regions (with ASN/ISP), tests AI services or streaming sites, runs a warm-up median speed & jitter test, and copies a redacted report.

<p align="center">
  <a href="./docs/images/session-usage.webp"><img src="./docs/images/session-usage.webp" width="49%" alt="Session usage dashboard with token summary, activity heatmap, and daily trend"></a>
  <a href="./docs/images/sessions-archive.webp"><img src="./docs/images/sessions-archive.webp" width="49%" alt="Local sessions archive in dark mode with bookmarks, thinking block, and tool-call toggle"></a>
</p>

<p align="center">
  <a href="./docs/images/network-check.webp"><img src="./docs/images/network-check.webp" width="58%" alt="Network check showing masked proxy and IPv4/IPv6 exit regions, speed test, and AI service availability"></a>
</p>

## Antigravity plugin

For **Windows, macOS, and Linux** (**Antigravity 2.39+** with **Node.js 22.5+**), the standalone zero-patch plugin in [`plugins/regravity`](./plugins/regravity/README.md) runs right inside Antigravity's left sidebar or chat side pane (`+` menu) without modifying `app.asar`:

- **4-tab workspace & Agent tools**: Browse and search local **Sessions** (bookmark notes, attach handoff pill to chat, export `.md` to `~/Downloads`), inspect **Usage** & cache health, run **Network check** & Cloudflare speed tests, or ask the Agent directly in chat (`~115 tokens` idle context).
- **Instant lifecycle hooks**: Toggle **Post-compact memory aid** (default ON), **Long-task completion reminder**, and **Destructive command / Sensitive file guardrails** live without restarting (disabled hooks incur `0 ms` overhead).

**One-click install or update — paste this prompt into Antigravity chat:**

```text
Install (or update) the Regravity plugin for me: verify Node.js 22.5+ is installed, fetch only the plugins/regravity directory from https://github.com/wadewu-ml/regravity into my global Antigravity plugins folder (~/.gemini/config/plugins/regravity on macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity on Windows), clean up any temporary files, and do not hand-edit ~/.gemini/config/config.json. Confirm the plugin and regravity_studio MCP server are ready, then give me the [Regravity](customization://regravity) link.
```

See the full **[Regravity Plugin Guide](./plugins/regravity/README.md)** for manual installation, chat prompt examples, and a feature comparison with `regravity.exe`.

## Update and restore

- **Update** from **Settings** when the blue dot appears, or replace the executable. Reopen Regravity and click **Reapply** after a client or tool update. Opening setup also refreshes an enabled memory aid.
- **Restore** by saving your work, quitting Antigravity and selecting **Settings → Restore original**. Keep `resources/app.asar.clean-backup` in place. To remove the zero-patch memory aid, reminder, or safety hooks, switch them off separately in **Features**.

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
