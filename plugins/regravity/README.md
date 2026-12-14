# Regravity (Antigravity Plugin)

A standalone, zero-patch plugin for **Google Antigravity 2.39+** extracted from [Regravity](https://github.com/wadewu-ml/regravity). Works on **Windows, macOS, and Linux** without modifying `app.asar`.

## What's included

### 1. Interactive Studio (4-tab MCP App)
Open **Regravity** from the Antigravity sidebar or side pane (`+` menu):
- **Sessions**: Browse and search local conversations read-only by keyword, workspace, archive status, or project grouping with Markdown rendering, search hit navigation, bookmark notes, secret-redacted handoff copy/attach, and `.md` export.
- **Usage**: KPI summary with estimated equivalent API cost, full-year activity heatmap (`Daily` / `Weekly` / `Cumulative`), stacked daily trend chart, **cache health diagnostics**, per-model & per-workspace breakdown, and expandable per-turn cache-drop / model-switch inspection.
- **Network check**: Test AI service connectivity (Google/Antigravity, OpenAI, Anthropic, Grok, Perplexity, GitHub, plus optional web/streaming checks), IPv4/IPv6 dual-stack exit region, latency, on-demand Cloudflare speed test (download/upload/RTT/jitter), system/custom proxy support, single-service retest, and redacted report copy.
- **Features**: Instant, zero-restart switches for bundled lifecycle hooks (disabled hooks set `"enabled": false` in `hooks.json` for zero spawn overhead) plus environment & storage self-check.

### 2. Bundled Lifecycle Hooks (all toggleable in Features)
- **Post-compact memory aid (`PreInvocation`, default ON)**: Injects a one-time secret-redacted recap (Git snapshot, unfinished plan steps, modified files, recent errors, chronological user requests with mid-turn corrections) after context compaction; `<1 ms` fast path on normal turns.
- **Long-task completion reminder (`Stop`, opt-in)**: Fires an OS desktop notification and optional sound when a long turn finishes or stops with an error (configurable duration threshold keeps short Q&A quiet).
- **Safety guardrails (`PreToolUse`, opt-in)**: Forces confirmation (`force_ask`) before destructive shell commands (`rm -rf`, `git push --force`, `git reset --hard`, `DROP TABLE`, `curl | sh`) or sensitive file access (`.env`, `~/.ssh` keys, `*.pem`/`*.key`, `credentials.json`).

### 3. Agent Tools & Skill
Bundles the `regravity` skill and lazy-loaded read-only MCP tools (`open_regravity`, `search_bookmarks`, `search_sessions`, `get_session_handoff`, `get_usage_summary`, `run_network_check`) so Antigravity can recall your saved bookmark notes, resume previous sessions, or diagnose AI connectivity on demand with minimal context overhead.

## Requirements

- Google Antigravity 2.39+
- Node.js 22.5+ (`node` available on `PATH`; built-in `node:sqlite` powers local SQLite token analytics — transcript browsing, hooks, and network check also work on older Node builds)

## Install

Copy this `plugins/regravity` folder into your Antigravity plugins directory:

- **Windows**: `%USERPROFILE%\.gemini\config\plugins\regravity`
- **macOS / Linux**: `~/.gemini/config/plugins/regravity`

Then open **Customizations → Plugins** in Antigravity to verify **Regravity** is enabled. Click **Regravity** in the left sidebar or side pane to open the workspace.

## Privacy & storage

- All Antigravity conversation data under `~/.gemini/antigravity` is read strictly in **read-only** mode; no conversations are modified or deleted.
- Settings, bookmarks, and incremental usage cache are stored locally in `${PLUGIN_DATA}` (`~/.gemini/antigravity/plugin_data/regravity`).
- All handoff summaries, post-compact recaps, and network diagnostic reports scrub secrets/IPs before output.
