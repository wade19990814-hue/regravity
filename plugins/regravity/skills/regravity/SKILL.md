---
name: regravity
description: >-
  Manage live Regravity conversation pins/bookmarks and local Notes, search
  prior Antigravity/Codex/Claude Code/Cursor/OpenCode sessions, generate clean
  handoffs to continue in Antigravity, inspect token usage, or run AI network
  checks. Activate whenever the user asks to pin/unpin/review constraints or
  decisions, read/search/save Regravity notes, carry conclusions across chats or
  side-questions, continue Codex, Claude Code, Cursor, or OpenCode sessions in
  Antigravity, recall past bookmarks, select a bundled Regravity theme, or
  diagnose usage/network issues.
---

# Regravity Toolkit & Live Pin Memory

Regravity bridges Antigravity's native conversation workflow with persistent
local bookmark memory, session handoffs, usage analytics, and network checks via
local MCP tools (`regravity_studio`) and the `PreInvocation` memory hook.

## How Live Pins Work

- Pins for a conversation live in Regravity's local bookmark store and are
  shared by this plugin and the desktop Sessions view. The left turn navigator
  and pin drawer require the Windows message-pins overlay.
- Each pin carries a 3-state `injectMode`: `"off"` (bookmark only), `"once"` (inject on the next turn, then auto-reset to `"off"`), or `"always"` (inject on every turn and restore at highest priority after `/compact`). Whenever a pin with `injectMode` `"once"` or `"always"` is added/updated/removed, the `PreInvocation` hook syncs the delta to the active conversation on the next turn.
- Use `save_pin` and `remove_pin` for requested changes. Keep searches and
  handoffs read-only unless the user also asks to save or update decisions.
  Never store secrets, API keys, or tokens in pins.

## Available MCP Tools

- **`list_session_pins`**: List all pins/rules for a `sessionId` (including non-injected pins when `memoryOnly: false`), returning a compact index with date, `injectMode` (`off`/`once`/`always`), role, `#turn`, and short preview; pass `includeFull: true` only when full excerpts are needed.
- **`save_pin`**: Save or update a pin/constraint (`sessionId`, `excerpt`, optional `note`, `role: "note" | "assistant" | "user"`, `injectMode: "off" | "once" | "always"`, `turnOrdinal`, `stepIndex`, `id`).
- **`remove_pin`**: Delete an obsolete or superseded pin by `id`.
- **`search_bookmarks`**: Progressive-disclosure index search over pins across this session, this project, or all of Antigravity. Supports `query`, `sessionId`, `workspace`, `dateFrom` / `dateTo` (`YYYY-MM-DD`), and `currentSessionId` / `currentWorkspace` (to label `[this-session]` / `[this-project]` / `[other]`). Returns compact previews by default; pass `includeFull: true` only for narrowed follow-up reads.
- **`search_notes`**: Progressive-disclosure index search over standalone local Regravity notes by `query`, `workspace`, `sessionId`, and `dateFrom` / `dateTo` (`YYYY-MM-DD`). Returns compact metadata + short preview only; never dumps full note bodies in bulk.
- **`get_note`**: Fetch the full redacted Markdown body and metadata for a single local note by `id` (from `search_notes`).
- **`save_note`**: Create or update a persistent local Regravity note (`content`, optional `title`, `workspace`, `sessionId`, `sessionTitle`, `id`).
- **`delete_note`**: Delete a saved local Regravity note by `id`.
- **`search_sessions`**: Find prior local conversations across Antigravity (and any opted-in external tools: Codex, Claude Code, Cursor, OpenCode) read-only by keyword, workspace, or `source` (`"all" | "antigravity" | "codex" | "claude-code" | "cursor" | "opencode"`).
- **`get_session_handoff`**: Build a secret-redacted Markdown handoff snapshot
  (pinned constraints, chronological user requests, active plan steps, modified
  files, recent errors, recent turns, bookmarks) for any Antigravity UUID or
  external session ID (`codex:<id>`, `claude:<id>`, `cursor:<id>`, `opencode:<id>`).
- **`get_session_messages`**: Read a secret-redacted slice of messages (by
  `offset`/`limit` or keyword `query`) from any local Antigravity or enabled
  external session when a handoff summary needs deeper verbatim context.
- **`get_usage_summary`**: Summarize token totals, cache hit rate, reference API
  cost, and top models/workspaces for a time range (`today | 7d | 30d | month | all`).
- **`run_network_check`**: Check AI service reachability, exit region, and
  latency (runs full check by default; optional `mode: "minimal"` for AI/core only); returns a redacted report.
- **`open_regravity`**: Open the interactive 5-tab Regravity UI in the side pane
  (`tab: "sessions" | "import" | "usage" | "network" | "features"`).

## Regravity themes

On Antigravity Desktop 2.42+, link [Regravity](customization://regravity) in
chat and point to **Themes → Apply**. Under **Settings → Appearance**, both
the light and dark presets are named **Regravity**. Choose **Default** to
reset either mode. Leave preset selection to the user.

## Core Workflows (Antigravity × Regravity)

1. **Pin, audit, or tidy live constraints**:
   - Use the current conversation ID (from `Conversation ID` in context or
     `$ANTIGRAVITY_CONVERSATION_ID`).
   - To pin agreed decisions or rules: call `save_pin` with `role: "note"`,
     concise `note` + `excerpt`, and `injectMode: "always"` (or `"once"` for a
     one-turn reminder, `"off"` for bookmark-only; add `turnOrdinal` when
     anchoring to a specific turn so its blue dot lights up on the rail).
   - To review or prune outdated pins: call `list_session_pins` first, then
     update with `save_pin` (`id`) or delete with `remove_pin`.

2. **Carry side-question (`Ctrl+E`) findings back to the main chat**:
   - When asked to carry a decision back, save the distilled decision
     to the main conversation's `sessionId` via `save_pin` so the main thread
     inherits the result without importing exploration noise.

3. **Clean handoff into a fresh conversation (Antigravity, Codex, Claude Code, Cursor, or OpenCode)**:
   - For an Antigravity chat: call `list_session_pins` first, then call `get_session_handoff(sessionId)`.
   - For an external session (Codex, Claude Code, Cursor, or OpenCode): find it via `search_sessions({ source: "codex" | "claude-code" | "cursor" | "opencode", workspace, query })`, then call `get_session_handoff(sessionId)` to pull the structured, secret-redacted context directly into the current chat (or into a fresh chat via `ConversationService/CreateConversation` when the user wants a separate thread in the matching project). If earlier verbatim details are needed later, call `get_session_messages({ sessionId, query, offset, limit })`.
   - If the handoff reports detected project configs (`CLAUDE.md`, `AGENTS.md`, `.mcp.json`, etc.), offer `/migrate-agent-settings` to bring over rules/MCP/skills as well.

4. **Progressive-disclosure recall (narrow first, read full on demand)**:
   - Never dump all pins or notes across Antigravity in one shot. Start with the narrowest scope that fits the user's question:
     1. **Current conversation**: call `list_session_pins(sessionId)` (even if pins are not set to auto-inject).
     2. **Current project**: call `search_bookmarks` / `search_notes` with `workspace`, `currentSessionId`, `currentWorkspace`, and optional `dateFrom` / `dateTo` + `query`.
     3. **All of Antigravity**: omit `sessionId` / `workspace`, keep `currentSessionId` / `currentWorkspace` so results clearly distinguish `[this-session]`, `[this-project]`, and `[other]`.
   - From the compact index, read full content **only** for the specific matching item(s) via `get_note(id)`, `search_bookmarks({ ..., includeFull: true, limit: 5 })`, or `get_session_handoff(sessionId)`.

5. **Usage & connectivity self-diagnosis**:
   - When diagnosing high token burn, cache misses, slow responses, or proxy
     errors, call `get_usage_summary` and/or `run_network_check`, summarize the
     redacted findings, and call `open_regravity` when visual inspection helps.
