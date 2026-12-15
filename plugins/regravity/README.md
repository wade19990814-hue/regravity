# Regravity Plugin for Google Antigravity

**English** · [简体中文](./README.zh-CN.md) · [Main Project README](../../README.md)

A standalone, **zero-patch** plugin for **Google Antigravity 2.39+** on **Windows, macOS, and Linux**. It runs natively inside Antigravity without modifying `app.asar` and keeps working automatically across Antigravity client updates.

---

## Install or Update

### Requirements
- **Google Antigravity 2.39+**
- **Node.js 22.5+** (`node` on `PATH`; built-in `node:sqlite` powers local SQLite token analytics — session transcripts, hooks, and network checks also work on Node 20+)

### Option 1: One-Click Install via Antigravity Agent (Recommended)
Paste the prompt below into any Antigravity chat:

```text
Install (or update) the Regravity plugin for me: verify Node.js 22.5+ is installed, fetch only the plugins/regravity directory from https://github.com/wadewu-ml/regravity into my global Antigravity plugins folder (~/.gemini/config/plugins/regravity on macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity on Windows), clean up any temporary files, and do not hand-edit ~/.gemini/config/config.json. Confirm the plugin and regravity_studio MCP server are ready, then give me the [Regravity](customization://regravity) link.
```

### Option 2: Manual Copy
Copy the `plugins/regravity` folder into your global Antigravity plugins directory (no restart required):
- **Windows**: `%USERPROFILE%\.gemini\config\plugins\regravity`
- **macOS / Linux**: `~/.gemini/config/plugins/regravity`

Open **Customizations → Plugins** in Antigravity to confirm **Regravity** is enabled.

---

## How to Use

### 1. Open the Visual Panel (4 Tabs)
- **Full-page workspace**: Click **Regravity** in Antigravity's left sidebar.
- **Split side pane alongside chat**: Open the right-hand Side Pane in a conversation, click **`+`**, and select **Regravity**.

| Tab | What you can do |
| --- | --- |
| **Sessions** | Full-text search across local history (`/` to focus search, up/down match navigation), filter by workspace, archive status, or subagents, add **bookmark notes** to sessions or individual turns, click **Attach to chat** (attaches a clean `Handoff: <Title>` pill to your next message) or **Copy handoff**, and **Export `.md`** directly to `~/Downloads`. |
| **Usage** | View token totals, cache hit rate, reference API equivalent cost, full-year activity heatmap (`Daily` / `Weekly` / `Cumulative`), stacked daily trend, model & workspace breakdown, and **Cache health check** (click **Inspect turns** to pinpoint model switches or cache drops). |
| **Network** | Test AI service reachability (Google/Antigravity, OpenAI, Anthropic, Grok, Perplexity, Meta AI, GitHub, plus optional web/streaming checks including TikTok and read-only checks for enabled custom model services), detect TUN/virtual adapters and system/env or custom HTTP proxies, compare IPv4/IPv6 dual-stack exit regions, retest individual services (`↻`), run an on-demand **Cloudflare speed test** (download, upload, warm-up median RTT, jitter), and copy a redacted report. |
| **Features** | Toggle bundled lifecycle hooks with instant effect (no restart needed) and inspect runtime/storage status or clear the incremental usage cache. |

Use **Hide details** (`隐私打码`) in the top bar before taking screenshots to mask titles, workspaces, proxy addresses, and exit IPs.

### 2. Ask the Agent Directly in Chat
The plugin bundles the `regravity` skill and 6 lazy-loaded read-only MCP tools (`~115 tokens` / `0.6%` idle context footprint). Ask naturally in any conversation:
- *"Find my previous session on model routing and generate a handoff summary so we can continue."*
- *"Search my Regravity bookmarks for notes about pre-tool hooks."*
- *"Summarize my Antigravity token usage and cache hit rate over the last 7 days."*
- *"Run an AI network connectivity check and diagnose any region or proxy issues."*
- *"Open Regravity on the Network tab."*

### 3. Background Lifecycle Hooks
Manage all switches in the **Features** tab. Disabled hooks set `"enabled": false` in `hooks.json` so Antigravity does not spawn a subprocess (**0 ms** runtime overhead when off).

| Switch in Features | Default | Behavior |
| --- | --- | --- |
| **Post-compact memory aid** (`PreInvocation`) | **ON** | After `/compact` or automatic context compaction, injects a one-time secret-redacted recap (Git snapshot, unfinished plan steps, modified files, recent errors, and chronological user instructions/corrections). `< 1 ms` fast path on normal turns. |
| **Long-task completion reminder** (`Stop`) | OFF | Sends an OS desktop notification and optional sound when a turn exceeding your duration threshold (`Every turn` / `15s` / `30s` / `60s`) finishes or stops on an error. |
| **Confirm destructive shell commands** (`PreToolUse`) | OFF | Forces confirmation (`force_ask`) before `rm -rf /`, `git push --force`, `git reset --hard`, `DROP TABLE`, `curl \| sh`, etc. |
| **Protect sensitive files** (`PreToolUse`) | OFF | Forces confirmation before reading or editing `.env`, `~/.ssh` private keys, `*.pem`/`*.key`, `.npmrc`, or `credentials.json` (allows `.env.example` templates). |

---

## Plugin vs. `regravity.exe` (Windows Desktop Tool)

You can use the **Regravity Plugin** on its own, or install it alongside **`regravity.exe`** on Windows — they do not conflict.

| Capability | Regravity Plugin (`plugins/regravity`) | `regravity.exe` Desktop Tool |
| --- | --- | --- |
| **Platforms** | **Windows, macOS, Linux** (Antigravity 2.39+) | **Windows x64** (verified Antigravity build) |
| **Modifies `app.asar`?** | **No (zero-patch)** — survives client updates | **Yes** for client UI/runtime patches (click **Reapply** after client updates) |
| **Sessions, Usage, Network Check & Speed Test** | **Inside Antigravity** (sidebar & side pane) + Agent tools | Standalone external `regravity.exe` window (no patch needed) |
| **Post-compact memory aid** | Built-in toggle (auto-deduplicates with `regravity.exe`) | Global `~/.gemini/config/hooks.json` toggle |
| **Long-task notifications & Safety guardrails** | Built-in toggles (auto-deduplicates with `regravity.exe`) | Global `~/.gemini/config/hooks.json` toggles (no patch needed) |
| **18 UI translations, inline quota ring, effort slider, floating HUD** | Not accessible to plugins | **Supported** |
| **Google multi-account switching, ChatGPT / Anthropic / custom models & model routing** | Not accessible to plugins | **Supported** |

---

## Privacy, Storage & Uninstall

- **Strictly read-only on conversation data**: Transcripts and SQLite databases under `~/.gemini/antigravity` are never modified or deleted.
- **Isolated plugin state**: Settings, bookmarks, and the incremental usage cache live only in `${PLUGIN_DATA}` (`~/.gemini/antigravity/plugin_data/regravity`). Markdown exports save non-destructively to `~/Downloads`.
- **Automatic redaction**: Handoff summaries, post-compact recaps, session search snippets, and network reports scrub API keys, tokens, and full IP addresses.
- **Disable or uninstall**: Open **Customizations → Plugins → Regravity** inside Antigravity to toggle it off live or uninstall it.
