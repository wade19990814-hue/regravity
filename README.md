<div align="center">
  <h1><img src="./docs/images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><em>Antigravity takes off; Regravity brings it back to your language and control.</em></p>
  <p><strong>Switch models in Google Antigravity, continue work from Codex / Claude Code / Cursor / OpenCode, and keep key decisions across chats.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Download latest Regravity for Windows x64"></a>
    <a href="#antigravity-plugin"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Cross-platform zero-patch Antigravity plugin"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub Releases"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.43.0_tested-26344D?style=for-the-badge" alt="Tested with Antigravity App 2.43.0">
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT License"></a>
  </p>
  <p>
    <sub>
      <a href="./docs/i18n/README.zh-CN.md">简体中文</a> · <strong>English</strong> · <a href="./docs/i18n/README.zh-Hant.md">繁體中文</a> · <a href="./docs/i18n/README.ja.md">日本語</a> · <a href="./docs/i18n/README.ko.md">한국어</a> · <a href="./docs/i18n/README.de.md">Deutsch</a> · <a href="./docs/i18n/README.es.md">Español</a> · <a href="./docs/i18n/README.fr.md">Français</a> · <a href="./docs/i18n/README.pt-BR.md">Português (Brasil)</a> · <a href="./docs/i18n/README.ru.md">Русский</a> · <a href="./docs/i18n/README.tr.md">Türkçe</a> · <a href="./docs/i18n/README.vi.md">Tiếng Việt</a> · <a href="./docs/i18n/README.it.md">Italiano</a> · <a href="./docs/i18n/README.ar.md">العربية</a> · <a href="./docs/i18n/README.id.md">Bahasa Indonesia</a> · <a href="./docs/i18n/README.pl.md">Polski</a> · <a href="./docs/i18n/README.cs.md">Čeština</a> · <a href="./docs/i18n/README.hu.md">Magyar</a> · <a href="./docs/i18n/README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Quick start](#quick-start) · [Chat controls](#chat-controls) · [Accounts & models](#accounts-models-and-routing) · [Sessions & notes](#sessions-notes-and-network) · [Plugin](#antigravity-plugin) · [Restore](#update-and-restore)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#accounts-models-and-routing">Choose Gemini, ChatGPT or Claude</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="./docs/images/chat-model-menu.webp"><img src="./docs/images/chat-model-menu.webp" width="100%" alt="Chat model picker and thinking-effort slider"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#antigravity-plugin">Continue a Codex session in Antigravity</a></strong><br>
      <sub>Plugin · Windows / macOS / Linux</sub><br>
      <a href="./docs/images/handoff-en.webp"><img src="./docs/images/handoff-en.webp" width="100%" alt="Continue a Codex session in Antigravity with a handoff summary"></a><br>
      <strong><a href="#chat-controls">Carry only your pins into a fresh chat</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="./docs/images/message-pins.webp"><img src="./docs/images/message-pins.webp" width="100%" alt="In-chat message pins popover on the jump rail showing Always, Next 1x, custom pin, and New chat with pins"></a>
    </td>
  </tr>
</table>

## Quick start

Pick the setup that fits your platform — both share the same local pins and notes, and work cleanly together on Windows:

| Setup | Platform | Best for |
| --- | --- | --- |
| **[Zero-patch Plugin](#antigravity-plugin)** | Windows / macOS / Linux (`Antigravity 2.39+`) | Continuing Codex / Claude Code / Cursor / OpenCode sessions, browsing local sessions & notes, usage analytics, network checks, memory aid & safety hooks, and chat tools — survives updates with zero client patching. |
| **[Windows App (`regravity.exe`)](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)** | Windows x64 (`Antigravity 2.43.0`) | 18 UI translations, quota ring, thinking-effort slider, in-chat message pins, floating status bar, Google multi-account switching, ChatGPT/custom providers, and live model routing. |
| **App + Companion Plugin** *(Recommended on Windows)* | Windows x64 | Full Windows desktop controls plus direct Skill + MCP access to your pins and notes inside chat, with automatic hook deduplication. |

**On Windows (`regravity.exe`)**: [Download regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) and run it directly:

1. **Check the install folder.** If Antigravity is in a custom path, click **Change location**.
2. **Choose features.** Open **Features**. **Enable all** affects only **Models and sessions**. Under **Interface preferences**, choose a mouse pointer or keep the system default. Select your language under **Enhanced translation** to enable it. For the 15 languages Antigravity already includes, it completes native menus, tray, system dialogs, untranslated text, and phrasing polish alongside Antigravity's matching language (and yields automatically—menus and dialogs included—if you switch Antigravity to English or another language); for the 3 languages Antigravity does not include yet (`ar`, `bg`, `hu`), keep Antigravity set to **English**. All injected overlays follow Antigravity's live UI language even when Enhanced translation is off. Your prompts and chat history stay unchanged.
3. **Quit Antigravity & apply.** Exit Antigravity completely (including the system tray), then click **Apply and restart**. Once Antigravity reopens, you can close Regravity. Settings under **Takes effect immediately** need no restart.

**Continue work from another coding tool (all platforms)**: Install the [zero-patch plugin](#antigravity-plugin), turn on **External sessions** under **Features**, and open **External** to browse local Codex, Claude Code, Cursor, or OpenCode sessions read-only. Click **Attach to chat** (or open **`•••`** for **Copy to continue** / **New chat** / **Export**; hosts without attach show **Copy to continue** directly) to bring a clean handoff summary into Antigravity.

<p align="center">
  <a href="./docs/images/language-settings.webp"><img src="./docs/images/language-settings.webp" width="63%" alt="Regravity · Antigravity 2.43.0 · Features grouped by restart requirements, enhanced translation and mouse pointer settings"></a>
  <a href="./docs/images/session-quota-before-first-call.webp"><img src="./docs/images/session-quota-before-first-call.webp" width="35%" alt="Session metrics and model quota remaining panel above the ring beside the model selector"></a>
</p>

<p align="center"><sub>Setup window on Antigravity 2.43.0 · Session metrics &amp; model quota ring</sub></p>

## Chat controls

Keep quotas, thinking effort, critical decisions, and background tasks within reach while chatting. Enable these under **Features** in `regravity.exe`:

| Feature | How to use it |
| --- | --- |
| **Session metrics** | Hover the ring beside the model picker to check 5-hour/weekly quotas, reset times, context usage, speed, and cache hits. |
| **Thinking effort slider** | Open the model picker and drag the slider to switch supported thinking levels directly. |
| **In-chat message pins** | Click the pin icon on any message (or highlight a snippet) to pin it to the left jump rail; open the pin panel to jump to the exact paragraph, click `+` for a custom pin, click **Inject** once for **Next 1×** or again for **Always**, or click **New chat with pins** to carry only your pins forward. |
| **Floating status bar** | Keep a compact always-on-top bar visible while working in other windows; click any task or pending approval to jump straight back to that chat. |
| **Post-compact memory aid** | Works immediately without restart: after a long chat compresses, automatically restores recent goals, active steps, and pinned rules on the next turn. |
| **Safety guardrails** | Works immediately without restart: asks for confirmation before destructive terminal commands or accessing `.env` / private keys. |

<a href="./docs/images/floating-hud.webp"><img src="./docs/images/floating-hud.webp" width="100%" alt="Floating status bar in light mode with collapsed mini-pill and dark mode with inline settings drawer"></a>

## Accounts, models, and routing

Manage multiple Google accounts, connect ChatGPT subscriptions or OpenAI/Anthropic-compatible APIs, and configure automatic failover or cost-saving routing from one workspace.

> [!IMPORTANT]
> Client-patched features (translations, chat overlays, account switching, and external models) target a verified Windows build — currently **Antigravity 2.43.0**. Read-only views and the plugin continue working across client updates.

- **Google accounts**: Sign in inside Antigravity, then click **Save current account** under **Google accounts**. Save multiple accounts to compare live quotas side by side and switch with **Switch and restart** without losing local projects or history.
- **ChatGPT & custom services**: Under **Providers and models**, sign in to ChatGPT, scan local model gateways, or add OpenAI- / Anthropic-compatible endpoints. Select models inline, test connections, toggle **Fast mode**, and optionally enable Orchestrator execution.
- **Model routing**: Under **Model routing**, turn on **Main-chat auto-fallback** to switch to backup models automatically on rate limits or errors, and **Subtask cost-saving routing** to send read-only research or title/summary calls to lighter models. Changes save live without restarting Antigravity.
- **Privacy mask**: Toggle **Hide account details** in the bottom-left before taking screenshots to mask paths, accounts, service addresses, and logs.

<p align="center">
  <a href="./docs/images/google-accounts.webp"><img src="./docs/images/google-accounts.webp" width="49%" alt="Saved Google accounts with ULTRA, PRO, and FREE tier badges and grouped model quota rings"></a>
  <a href="./docs/images/providers.webp"><img src="./docs/images/providers.webp" width="49%" alt="Providers and inline model selection with account details hidden"></a>
</p>

<p align="center">
  <a href="./docs/images/model-routing.webp"><img src="./docs/images/model-routing.webp" width="64%" alt="Model routing panel with main-chat auto-fallback chain, subtask cost-saving routing, and live activity"></a>
</p>

<p align="center"><sub>Model routing: main-chat auto-fallback &amp; subtask cost-saving routing (live without restart)</sub></p>

<details>
<summary>Fast mode &amp; Orchestrator model picker screenshots</summary>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="./docs/images/chat-fast-mode.webp"><img src="./docs/images/chat-fast-mode.webp" width="360" alt="Fast mode tooltip for GPT-6.2 Sol: 2× speed and higher usage"></a><br>
        <sub>Fast mode tooltip for GPT-6.2 Sol</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="./docs/images/orchestrator-models.webp"><img src="./docs/images/orchestrator-models.webp" width="570" alt="Orchestrator settings: Gemini 4 Neon plans and GPT-6.2 Sol executes"></a><br>
        <sub>Orchestrator: Gemini 4 Neon plans, GPT-6.2 Sol executes</sub>
      </p>
    </td>
  </tr>
</table>

</details>

## Sessions, notes, and network

These tools work without patching Antigravity — inside `regravity.exe` or directly inside Antigravity via the plugin below.

- **Sessions**: Full-text search local conversations, toggle thinking and tool blocks, copy handoff summaries, export Markdown, or safely move old sessions to the OS Recycle Bin.
- **Local Notes**: Switch to the **Notes** sub-page to create, search, edit, and copy reusable Markdown notes (with timestamp, source session, and project), convert any pinned item into a note in one click (**Save as note**), and let Antigravity read or save notes in chat via the Regravity Skill.
- **Session usage**: Inspect token totals, cache hit rate, estimated API cost, daily activity heatmap, model/workspace breakdowns, and cache health alerts.
- **Network check**: Check proxy/TUN routing and **IPv4 / IPv6** exit identity (region, ISP, ASN), test Antigravity and AI service reachability, compare website exit routing across ChatGPT, Claude, and Cloudflare, run lightweight on-demand **UDP/STUN & upstream DNS/ECS** leak checks or bandwidth speed tests, and copy a redacted report. An explicit proxy skips system DNS and UDP probes. The optional IPv4 STUN check may expose your public IP and does not test browser WebRTC. An unanswered probe is inconclusive.

<p align="center">
  <a href="./docs/images/sessions-archive.webp"><img src="./docs/images/sessions-archive.webp" width="49%" alt="Local sessions archive in dark mode with bookmarks, Notes tab, thinking block, and tool-call toggle"></a>
  <a href="./docs/images/sessions-notes.webp"><img src="./docs/images/sessions-notes.webp" width="49%" alt="Standalone local Notes page in dark mode with search, project/session tags, Markdown body, and copy/jump actions"></a>
</p>

<p align="center"><sub>Sessions archive &amp; standalone Local Notes (one-click pin-to-note conversion &amp; Skill-accessible)</sub></p>

<p align="center">
  <a href="./docs/images/session-usage.webp"><img src="./docs/images/session-usage.webp" width="49%" alt="Session usage dashboard with token totals, daily trends and usage by model"></a>
  <a href="./docs/images/network-check.webp"><img src="./docs/images/network-check.webp" width="49%" alt="Network check showing masked proxy and IPv4/IPv6 exit regions, speed test, and AI service availability"></a>
</p>

<p align="center"><sub>Session usage analytics · Network check &amp; speed test</sub></p>

## Antigravity plugin

- **On Windows with `regravity.exe`**: This is the **Skill + MCP bridge** that lets Antigravity search, read, and update your **conversation pins** (including non-injected pins) and **local notes** directly in chat. Turn on **Regravity companion plugin (Skill + MCP)** under **Features** (or click **Install Skill & MCP** inside **Sessions → Notes**). Unmodified plugin files automatically stay in sync when Regravity updates, while any local edits are preserved until you choose to overwrite them (with Recycle Bin backup).
- **On macOS / Linux / zero-patch setups** (**Antigravity 2.39+** and **Node.js 22.5+**): [`plugins/regravity`](./plugins/regravity/README.md) works standalone as the full zero-patch edition (5-tab sidebar + background hooks + Skill/MCP). Download `regravity-plugin-v<version>.zip` from [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) and extract it into your Antigravity plugins folder, or paste this prompt into any Antigravity chat to install or update automatically:

```text
Install (or update) the Regravity plugin for me: verify Node.js 22.5+ is installed, fetch only the plugins/regravity directory from https://github.com/wadewu-ml/regravity into my global Antigravity plugins folder (~/.gemini/config/plugins/regravity on macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity on Windows), clean up any temporary files, and do not hand-edit ~/.gemini/config/config.json. Confirm the plugin and regravity_studio MCP server are ready, then give me the [Regravity](customization://regravity) link.
```

Once enabled, you can ask Antigravity directly in chat: *"Search my local notes for auth design"*, *"Save this decision as a local note"*, *"Pin this rule to the current session"*, or *"Check my AI network connectivity"*. See the **[Plugin Guide](./plugins/regravity/README.md)** for manual install and a feature comparison.

## Update and restore

- **Update Regravity** from **Settings** when the blue dot appears, or replace `regravity.exe`. To refresh the features already applied to Antigravity, quit Antigravity completely and choose **Features → Reapply and restart**. This keeps your current selections.
- **After an Antigravity update**, reopen Regravity to restore your language and features in one click.
- **Restore**: Quit Antigravity and choose **Settings → Restore original** (keep `resources/app.asar.clean-backup` in place). Instant hooks and the companion plugin can be toggled off independently under **Features**.

<details>
<summary>CLI commands, build from source &amp; troubleshooting</summary>

Omit `--locale` to keep the current translation setting. Use `--locale en` to follow Antigravity or choose a pack from `.\regravity.exe locales`.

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
