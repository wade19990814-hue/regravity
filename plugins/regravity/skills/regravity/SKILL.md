---
name: regravity
description: >-
  Search local Antigravity sessions and saved bookmarks, generate redacted
  handoffs, inspect token usage, or run an AI network check via Regravity.
---

# Regravity Local Toolkit

The Regravity plugin provides read-only local MCP tools (`regravity_studio`):

- **`search_bookmarks`**: Search saved session/message bookmarks and notes.
- **`search_sessions`**: Find prior local conversations by keyword or workspace.
- **`get_session_handoff`**: Build a secret-redacted Markdown handoff snapshot
  (chronological user requests, unfinished plan steps, modified files, recent
  errors, bookmarks) for a session ID.
- **`get_usage_summary`**: Summarize token totals, cache hit rate, reference API
  cost, and top models/workspaces for a time range.
- **`run_network_check`**: Check AI service reachability, exit region, and
  dual-stack status; returns a redacted report.
- **`open_regravity`**: Open the interactive 4-tab Regravity UI
  (`tab: "sessions" | "usage" | "network" | "features"`).

## Workflow

1. **Resume prior work**: `search_sessions` (and `search_bookmarks` for saved
   notes) → `get_session_handoff` before editing files.
2. **Recall saved notes or pitfalls**: Call `search_bookmarks` first.
3. **Check AI connectivity**: Call `run_network_check` (`mode: "minimal"` or
   `"full"`) and summarize the redacted report.
4. **Visual view**: Call `open_regravity` when the user wants to browse charts,
   sessions, speed test, or toggle hooks.
