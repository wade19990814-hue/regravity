# Regravity (Antigravity Plugin)

A standalone, zero-patch plugin for **Google Antigravity 2.39+** extracted from [Regravity](https://github.com/wadewu-ml/regravity). Works on **Windows, macOS, and Linux** without modifying `app.asar`.

## What's included

### 1. Post-Compact Memory Aid (`PreInvocation` hook)
When Antigravity compacts a long conversation (`CHECKPOINT` / `CONTEXT_COMPACTION`), the next model call receives a one-time, secret-redacted hard-state recap:
- Workspace Git snapshot (branch, `HEAD`, dirty files)
- Active plan & steps (`update_steps` checklist when unfinished steps remain)
- Recent tool & command failures
- Recently modified files & pinned reference docs (`AGENTS.md`, `SKILL.md`, `plan.md`, etc.)
- Chronological user requests (preserves mid-conversation corrections and avoids short acknowledgements crowding out real instructions)

On normal turns without a new compaction event, a fast byte-size tail check exits immediately with `{}` in `<1 ms`. You can toggle **Post-compact memory aid** on or off at any time under the **Features** tab of the Regravity panel (takes effect immediately without restarting Antigravity).

### 2. Sessions & Usage Studio (Interactive MCP App)
Open **Regravity** from the Antigravity sidebar or side pane (`+` menu) to:
- **Browse & search local sessions** read-only by keyword, workspace, archive status, or project grouping with Markdown rendering, search highlighting, and tool/thinking toggles.
- **Bookmark sessions & messages** with searchable notes (stored strictly inside `${PLUGIN_DATA}`).
- **Generate secret-redacted handoff summaries** (`Copy handoff` or attach directly to chat in the side pane) and export clean `.md` transcripts.
- **Inspect token usage & per-turn cache diagnostics**: KPI summary, full-year activity heatmap (`Daily` / `Weekly` / `Cumulative`), stacked daily token trend, per-model breakdown, and per-turn cache-drop / model-switch detection.
- **Privacy masking** (`Hide details`) masks titles and workspace names for safe screen sharing.

## Requirements

- Google Antigravity 2.39+
- Node.js 22.5+ (`node` available on `PATH`; `node:sqlite` powers local SQLite token analytics — transcript browsing works on older Node builds too)

## Install

Copy this `plugins/regravity` folder into your Antigravity plugins directory:

- **Windows**: `%USERPROFILE%\.gemini\config\plugins\regravity`
- **macOS / Linux**: `~/.gemini/config/plugins/regravity`

Then open **Customizations → Plugins** in Antigravity to verify **Regravity** is enabled. Click **Regravity** in the left sidebar or side pane to open the interactive studio.

## Privacy & storage

- All Antigravity conversation data under `~/.gemini/antigravity` is read strictly in **read-only** mode; no conversations are modified or deleted.
- Bookmarks and incremental usage cache are stored locally in `${PLUGIN_DATA}` (`~/.gemini/antigravity/plugin_data/regravity`).
- All handoff summaries and post-compact recaps scrub common tokens, API keys, passwords, and private keys before output.
- No network requests are made.
