# Regravity Plugin for Google Antigravity

**English** · [简体中文](./README.zh-CN.md) · [Main Project README](../../README.md)

A standalone, **zero-patch** plugin for **Google Antigravity 2.39+** on **Windows, macOS, and Linux**. It runs natively inside Antigravity without modifying the client and keeps working across Antigravity updates.

---

## Install or Update

### Requirements
- **Google Antigravity 2.39+**
- **Node.js 22.5+** (`node` on `PATH`; older Node 20+ supports sessions, hooks, and network checks without SQLite usage analytics)

### Option 1: Install from `regravity.exe` (Windows)
Open **Features → Companion plugin & Skill** in `regravity.exe` and switch it on. Your local edits are always preserved, and auto-updating unmodified files is optional.

### Option 2: Install via Antigravity Chat (All Platforms)
Paste the prompt below into any Antigravity chat:

```text
Install (or update) the Regravity plugin for me: verify Node.js 22.5+ is installed, fetch only the plugins/regravity directory from https://github.com/wadewu-ml/regravity into my global Antigravity plugins folder (~/.gemini/config/plugins/regravity on macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity on Windows), clean up any temporary files, and do not hand-edit ~/.gemini/config/config.json. Confirm the plugin and regravity_studio MCP server are ready, then give me the [Regravity](customization://regravity) link.
```

### Option 3: Manual Copy
Copy `plugins/regravity` into your global Antigravity plugins folder (no restart needed):
- **Windows**: `%USERPROFILE%\.gemini\config\plugins\regravity`
- **macOS / Linux**: `~/.gemini/config/plugins/regravity`

Then confirm **Regravity** is enabled under **Customizations → Plugins**.

---

## What's Included

### 1. Visual Panel (4 Tabs)
Open **Regravity** from Antigravity's left sidebar, or open it beside a conversation via the right-hand side pane **`+`** menu.

| Tab | What you can do |
| --- | --- |
| **Sessions** | Search local conversations, filter by workspace/archive/subagent, manage bookmarks, 3-state pin injection (`off` / `once` / `always`), and local notes, attach a handoff summary directly to chat, or export Markdown. |
| **Session usage** | Check token totals, cache hit rate, estimated API cost, daily activity, model/workspace breakdowns, and cache drop alerts. |
| **Network check** | Check AI service reachability, inspect proxy/TUN routing and IPv4/IPv6 exit regions, run an on-demand speed test, and copy a redacted report. |
| **Features** | Toggle background lifecycle hooks live without restarting, inspect storage status, or clear the usage cache. |

Use **Hide details** in the top bar before taking screenshots to mask titles, workspaces, proxy addresses, and IP addresses.

### 2. Chat Tools & Skill
The plugin includes the `regravity` skill and tools so you can ask the active model directly in chat:
- *"Find my previous session on model routing and generate a handoff summary."*
- *"Pin this architectural constraint to the current conversation so it survives compaction."*
- *"List my pinned items for this session."*
- *"Search my saved local notes for auth design, or save this conclusion as a local note."*
- *"Summarize my token usage and cache hit rate over the last 7 days."*
- *"Run an AI network connectivity check."*

### 3. Background Hooks
Manage these switches in the **Features** tab (changes take effect immediately):

| Hook | Default | Behavior |
| --- | --- | --- |
| **Post-compact memory aid** | **ON** | Restores recent goals, active steps, pinned rules, modified files, and recent errors after context compaction. |
| **Confirm destructive shell commands** | OFF | Asks for confirmation before destructive terminal commands. |
| **Protect sensitive files** | OFF | Asks for confirmation before reading or editing `.env` files, private keys, or credentials. |

---

## Plugin vs. `regravity.exe`

You can use either one alone, or run both together on Windows without conflict.

| Capability | Regravity Plugin | `regravity.exe` (Windows) |
| --- | --- | --- |
| **Platforms** | Windows, macOS, Linux (Antigravity 2.39+) | Windows x64 (verified client build) |
| **Client patching** | None — survives updates automatically | Patches client UI/runtime (one-click recovery after updates) |
| **Sessions, Session usage, Network check** | Inside Antigravity sidebar & side pane + chat tools | Standalone window (read-only, no patch needed) |
| **Memory aid & safety guardrails** | Built-in toggles (auto-deduplicates with desktop app) | Global hook toggles (no patch needed) |
| **18 UI translations, quota ring, effort slider, floating HUD, message pins** | — | Supported |
| **Google account switching, ChatGPT / custom models & model routing** | — | Supported |

---

## Privacy & Uninstall

- **Read-only on Antigravity history**: Conversation transcripts and local databases are never modified or deleted.
- **Automatic redaction**: Handoff summaries, compaction recaps, search snippets, and network reports scrub common secrets and full IP addresses.
- **Uninstall**: Disable or remove **Regravity** from **Customizations → Plugins** inside Antigravity (or switch it off in `regravity.exe` on Windows).
