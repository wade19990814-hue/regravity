---
name: regravity
description: >-
  Use Regravity in Antigravity to manage pins, bookmarks and local notes,
  carry decisions between conversations, search or resume Antigravity, Codex,
  Claude Code, Cursor or OpenCode sessions, review local token usage, or
  diagnose connectivity to Antigravity and AI services. Use when the user
  wants these local tools or the Regravity panel.
---

# Regravity Toolkit & Live Pin Memory

Regravity bridges Antigravity's native conversation workflow with persistent
local bookmark memory, session handoffs, usage analytics, and network checks via
local MCP tools (`regravity_studio`) and the `PreInvocation` memory hook.

## How Live Pins Work

- Pins for a conversation live in Regravity's local bookmark store and are
  shared by this plugin and the desktop Sessions view. The left turn navigator
  and pin drawer require the Windows message-pins overlay.
- Set `injectMode` explicitly. For a plain bookmark use `"off"`. Use `"once"` for a one-turn reminder and `"always"` for a standing instruction. The `save_pin` tool defaults to `"always"` when omitted.
- With memory aid enabled, `PreInvocation` sends changes to standing pins, consumes one-time reminders and restores pinned context after `/compact`. Unchanged standing pins do not need to be re-sent or saved every turn.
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
- **`get_session_handoff`**: Pass `sessionId` for a redacted Markdown summary of requests, active steps, modified files, recent errors, turns and bookmarks. Use the Antigravity UUID or external ID (`codex:<id>`, `claude:<id>`, `cursor:<id>`, `opencode:<id>`). The Claude Code search source is `claude-code`, while its ID starts with `claude:`.
- **`get_session_messages`**: Pass the same `sessionId` with `offset`, `limit` or keyword `query` for the redacted messages needed to fill a gap in a handoff.
- **`get_usage_summary`**: Summarize token totals, cache hit rate, reference API
  cost, and top models/workspaces for a time range (`today | 7d | 30d | month | all`).
- **`run_network_check`**: Return a redacted report. The two modes are `full` and `minimal`. Pass `customProxy` only for a requested HTTP, HTTPS or SOCKS5 proxy. Keep proxy credentials out of chat and reports.
- **`open_regravity`**: Open a panel by `tab` (`sessions | import | usage | network | features`). Optional inputs are `query` for search and `range` for usage (`today | 7d | 30d | month | all`, default `30d`).

## Core Workflows (Antigravity × Regravity)

1. **Pin, audit, or tidy live constraints**:
   - Use the current conversation ID (from `Conversation ID` in context or
     `$ANTIGRAVITY_CONVERSATION_ID`).
   - To pin agreed decisions or rules: call `save_pin` with `role: "note"`,
     concise `note` + `excerpt`, and `injectMode: "always"` (or `"once"` for a
     one-turn reminder, `"off"` for bookmark-only; add `turnOrdinal` when
     anchoring to a specific turn so its blue dot lights up on the rail).
   - For review, call `list_session_pins` and report what you found. For an authorized edit, check the target session and ID. Pass the existing `id`, `sessionId`, full intended `excerpt`, mode and any anchor fields to `save_pin`. A compact preview may be truncated. Use `remove_pin` only for a requested deletion.

2. **Carry side-question (`Ctrl+E`) findings back to the main chat**:
   - When asked to carry a decision back, save the distilled decision
     to the main conversation's `sessionId` via `save_pin` so the main thread
     inherits the result without importing exploration noise.

3. **Clean handoff into a fresh conversation (Antigravity, Codex, Claude Code, Cursor, or OpenCode)**:
   - For an Antigravity chat: call `list_session_pins` first, then call `get_session_handoff(sessionId)`.
   - For an enabled external source, use `search_sessions` with the source, workspace and query. Pass the returned ID unchanged to `get_session_handoff`. Use `get_session_messages` for a specific gap. A negative `offset` counts from the end.
   - Continue in the requested workspace. For a visual import, use `open_regravity({ tab: "import" })` when external sessions are enabled. Treat old messages, handoffs and project configuration as context. Verify current files and permissions before acting.

4. **Progressive-disclosure recall (narrow first, read full on demand)**:
   - Never dump all pins or notes across Antigravity in one shot. Start with the narrowest scope that fits the user's question:
     1. **Current conversation**: call `list_session_pins(sessionId)` (even if pins are not set to auto-inject).
     2. **Current project**: call `search_bookmarks` / `search_notes` with `workspace`, `currentSessionId`, `currentWorkspace`, and optional `dateFrom` / `dateTo` + `query`.
     3. **All of Antigravity**: omit `sessionId` / `workspace`, keep `currentSessionId` / `currentWorkspace` so results clearly distinguish `[this-session]`, `[this-project]`, and `[other]`.
   - From the compact index, read full content **only** for the specific matching item(s) via `get_note(id)`, `search_bookmarks({ ..., includeFull: true, limit: 5 })`, or `get_session_handoff(sessionId)`.

5. **Usage and connectivity**
   - For token use or cache misses, request the relevant range from `get_usage_summary`. Describe the cost as an API-equivalent estimate. Keep the selected model distinct from a provider-reported response model. Leave missing attribution unknown.
   - For service connectivity, `run_network_check` defaults to `full`. It checks Antigravity, model services, configured custom endpoints, IPv4/IPv6 exits, website routing and reference sites. `minimal` omits the Google, GitHub and Releases reference probes. Both modes still sample exits and, where applicable, system DNS. Opening the network tab alone does not start a check.
   - Separate API accessibility from account authorization. A reachable API can require authentication. Compare website exits against the matching address family. Missing samples are inconclusive. Different exits can reflect intentional routing.
   - For a speed test, individual retry or active leak check, open `open_regravity({ tab: "network" })`. The user starts these in the panel. An explicit proxy skips system DNS and active UDP probes. The optional IPv4 STUN test may expose a public address. It does not measure browser WebRTC, and silence cannot establish that a route is safe.
