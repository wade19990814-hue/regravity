# Regravity Plugin for Google Antigravity

*Antigravity takes off; Regravity brings it back to your language and control.*

**English** · [简体中文](./README.zh-CN.md) · [Main Project README](https://github.com/wadewu-ml/regravity/blob/main/README.md) · [MIT License](./LICENSE)

A standalone, **zero-patch** plugin for **Google Antigravity 2.39+** on **Windows, macOS, and Linux**. It runs natively inside Antigravity without modifying the client and survives client updates automatically.

**Continue work from another coding tool.** After installation, enable **External sessions** in **Features**. Open a local Codex, Claude Code, Cursor, or OpenCode session under **External** and click **Attach to chat** (or use the **`•••`** menu for **Copy to continue**, **New chat**, or **Export**; hosts without attach show **Copy to continue** directly). Review the summary before sending — the original session stays untouched.

![Filtering Codex sessions and copying a handoff with sample data](https://raw.githubusercontent.com/wadewu-ml/regravity/main/docs/images/handoff-en.webp)

---

## Install or Update

### Requirements
- **Google Antigravity 2.39+**
- **Node.js 22.5+** on `PATH`. For usage analytics, check SQLite availability with `node -e "require('node:sqlite')"`. Older Node 20+ builds support sessions, hooks, and network checks without SQLite.

### Option 1: Standalone Release Archive (All Platforms)
Download `regravity-plugin-v<version>.zip` and `SHA256SUMS.txt` from [GitHub Releases](https://github.com/wadewu-ml/regravity/releases/latest), verify the checksum, and extract into your global Antigravity plugins folder (the archive contains a top-level `regravity/` directory so `plugin.json` lands at `.../plugins/regravity/plugin.json`):

Run these commands in the download directory. Enter the version without `v`. Back up local edits before updating. Installation stops if the checksum does not match.

**macOS / Linux (Bash)**

```bash
(
  set -e
  read -r -p "Version (x.y.z): " version
  [[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || exit 1
  zip="regravity-plugin-v$version.zip"
  expected=$(awk -v file="$zip" '$2 == file { print $1 }' SHA256SUMS.txt)
  [[ "$expected" =~ ^[0-9a-f]{64}$ ]] || exit 1
  if command -v sha256sum >/dev/null; then
    printf '%s  %s\n' "$expected" "$zip" | sha256sum -c -
  else
    printf '%s  %s\n' "$expected" "$zip" | shasum -a 256 -c -
  fi
  mkdir -p ~/.gemini/config/plugins
  unzip -o "$zip" -d ~/.gemini/config/plugins
)
```

**Windows (PowerShell)**

```powershell
& {
    $ErrorActionPreference = 'Stop'
    $version = Read-Host 'Version (x.y.z)'
    if ($version -notmatch '^\d+\.\d+\.\d+$') { throw 'Invalid version' }
    $zip = "regravity-plugin-v$version.zip"
    $hash = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash
    if ((Get-Content -LiteralPath SHA256SUMS.txt) -notcontains "$hash  $zip") {
        throw 'SHA256 mismatch'
    }
    $dest = Join-Path $env:USERPROFILE '.gemini\config\plugins'
    New-Item -ItemType Directory -Force -Path $dest | Out-Null
    Expand-Archive -LiteralPath $zip -DestinationPath $dest -Force
}
```

Confirm **Regravity** is enabled under **Customizations → Plugins** in Antigravity.

### Option 2: Install via Antigravity Chat (All Platforms)
Paste the prompt below into any Antigravity chat:

```text
Install (or update) the Regravity plugin for me: verify Node.js 22.5+ is installed, fetch only the plugins/regravity directory from https://github.com/wadewu-ml/regravity into my global Antigravity plugins folder (~/.gemini/config/plugins/regravity on macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity on Windows), clean up any temporary files, and do not hand-edit ~/.gemini/config/config.json. Confirm the plugin and regravity_studio MCP server are ready, then give me the [Regravity](customization://regravity) link.
```

### Option 3: Manual Copy
Copy `plugins/regravity` into your global Antigravity plugins folder:
- **Windows**: `%USERPROFILE%\.gemini\config\plugins\regravity`
- **macOS / Linux**: `~/.gemini/config/plugins/regravity`

### Option 4: Companion Toggle in `regravity.exe` (Windows)
Open **Features → Regravity companion plugin (Skill + MCP)** in `regravity.exe` and switch it on. Unmodified files automatically stay in sync when Regravity updates, while local edits are preserved. If you explicitly choose to overwrite modified files, Regravity backs them up to the Recycle Bin first.

---

## What's Included

### 1. Visual Panel (5 Tabs)
Open **Regravity** from Antigravity's left sidebar, or open it beside a conversation via the right-hand side pane **`+`** menu.

| Tab | What you can do |
| --- | --- |
| **Sessions** | Search local conversations, filter by workspace/archive/subagent, sort by recency or message count, batch move selected sessions to OS Trash (with explicit confirmation), attach a handoff summary to chat or start a new chat with handoff (when supported by the host), export Markdown, and manage **Bookmarks & Notes** (3-state pin `injectMode`: `off` / `once` / `always`, sticky rules vs. excerpts, **Save as note**, and workspace metadata). |
| **External** | Opt-in read-only browsing and handoff for local **Codex**, **Claude Code**, **Cursor**, and **OpenCode** sessions (enable in **Features → External sessions**). |
| **Usage** | Check token totals, cache hit rate, estimated API cost, daily heatmap/trend, model and workspace breakdowns, conversation turn inspection, and cache drop alerts. |
| **Network** | Check AI service reachability with per-probe stage timing (`DNS` / `TCP` / `TLS` / `TTFB`), configure custom probe endpoints, inspect proxy/TUN routing (Windows/macOS/Linux) and IPv4/IPv6 exit regions, run a cancellable on-demand speed test with timestamps, and copy a redacted report. |
| **Features** | Toggle background lifecycle hooks live without restarting, opt into external session sources, inspect runtime/storage status, or clear the usage cache. |

Use **Hide details** in the top bar before taking screenshots to mask titles, workspaces, proxy addresses, and IP addresses.

### 2. Chat Tools & Skill
The plugin ships the `regravity` skill and MCP tools (`regravity_studio`) so the active model can assist directly in chat:

- **Pins & Bookmarks**: `list_session_pins`, `save_pin`, `remove_pin`, `search_bookmarks`
- **Local Notes**: `search_notes`, `get_note`, `save_note`, `delete_note`
- **Sessions & Handoff**: `search_sessions` (`antigravity` / `codex` / `claude-code` / `cursor` / `opencode`), `get_session_handoff`, `get_session_messages`
- **Usage & Network**: `get_usage_summary`, `run_network_check`
- **Panel**: `open_regravity` (`tab`: `sessions` | `import` | `usage` | `network` | `features`)

Each pin uses a 3-state **`injectMode`**:
- **`off`** — Bookmark only (not injected automatically).
- **`once`** — Injected on the next turn, then automatically reset to `off`.
- **`always`** — Injected on every turn and restored first after context compaction.

Example prompts:
- *"Find my previous session on model routing and generate a handoff summary."*
- *"Pin this architectural constraint to the current conversation with `injectMode: always`."*
- *"Search my saved local notes for auth design, or save this conclusion as a local note."*
- *"Continue my latest Codex or Claude Code session for this workspace in Antigravity."*
- *"Summarize my token usage and cache hit rate over the last 7 days."*
- *"Run an AI network connectivity check."*

### 3. Background Hooks
Manage these switches in the **Features** tab (changes take effect immediately):

| Hook | Default | Behavior |
| --- | --- | --- |
| **Post-compact memory aid** | **ON** | Restores recent goals, active steps, pinned rules (`injectMode`), modified files, and recent errors after context compaction. |
| **Confirm destructive shell commands** | OFF | Asks for confirmation before destructive terminal commands. |
| **Protect sensitive files** | OFF | Asks for confirmation before reading or editing `.env` files, private keys, or credentials. |

### 4. Regravity themes

In **Antigravity Desktop 2.42+**, open **Settings → Appearance** and select **Regravity** in the light or dark preset menu. Both presets share the same name. If you follow the system theme, select Regravity for both modes. Choose **Default** in either menu to reset that mode.

You can also open **Plugins → Installed → Regravity → Themes** and click **Apply** on a theme card. Installing the plugin leaves your current theme unchanged.

---

## Plugin vs. `regravity.exe`

You can use either one alone, or run both together on Windows without conflict.

| Capability | Regravity Plugin | `regravity.exe` (Windows) |
| --- | --- | --- |
| **Platforms** | Windows, macOS, Linux (Antigravity 2.39+) | Windows x64 (verified client build) |
| **Client patching** | None — survives updates automatically | Patches client UI/runtime (one-click recovery after updates) |
| **Sessions, Bookmarks & Notes, Usage, Network check** | Inside Antigravity sidebar & side pane + chat tools | Standalone window (read-only, no patch needed) |
| **External Sessions (Codex, Claude Code, Cursor, OpenCode)** | Built-in opt-in tab + chat tools | — |
| **Memory aid & safety guardrails** | Built-in toggles (auto-deduplicates with desktop app) | Global hook toggles (no patch needed) |
| **18 UI translations, quota ring, effort slider, floating HUD, message pins** | — | Supported |
| **Google account switching, ChatGPT / custom models & model routing** | — | Supported |

---

## Privacy & Uninstall

- **Read-only by default**: Antigravity and external session transcripts/databases are opened read-only and never modified. Only explicit, user-confirmed batch cleanup in the Sessions tab moves selected session files to the OS Trash (never permanent deletion).
- **Automatic redaction**: Handoff summaries, compaction recaps, search snippets, and network reports scrub common secrets, custom probe names, proxy credentials, and full IP addresses.
- **Uninstall**: Disable or remove **Regravity** from **Customizations → Plugins** inside Antigravity (or switch it off in `regravity.exe` on Windows).
