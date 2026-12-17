---
name: regravity
description: >-
  Manage live Regravity conversation pins/bookmarks and local Notes, search
  prior Antigravity sessions, generate clean handoffs for fresh chats, inspect
  token usage, or run AI network checks. Activate whenever the user asks to
  pin/unpin/review constraints or decisions, read/search/save Regravity notes,
  carry conclusions across chats or side-questions, recall past bookmarks, or
  diagnose usage/network issues.
---

# Regravity Toolkit & Live Pin Memory

Regravity bridges Antigravity's native conversation workflow with persistent
local bookmark memory, session handoffs, usage analytics, and network checks via
local MCP tools (`regravity_studio`) and the `PreInvocation` memory hook.

## How Live Pins Work

- Pins for a conversation live in Regravity's local bookmark store and are
  shared live across Antigravity's left turn-navigator rail (blue dots &
  collapsed blue chapter bars), the Regravity desktop Sessions view, and this
  plugin.
- Whenever the user pins/updates/removes a memory-locked item (`pinnedToMemory`
  or `role: "note"`), the `PreInvocation` hook automatically syncs the delta to
  the active conversation on the next turn (and restores all active pins at
  highest priority after `/compact`).
- Calling `save_pin` or `remove_pin` immediately updates Antigravity's left rail
  and pin drawer in real time. Never store secrets, API keys, or tokens in pins.

## Available MCP Tools

- **`list_session_pins`**: List all pins/rules for a `sessionId` (optionally
  `memoryOnly: true`), returning pin `id`, role, `#turn`, note, and excerpt.
- **`save_pin`**: Save or update a pin/constraint (`sessionId`, `excerpt`,
  optional `note`, `role: "note" | "assistant" | "user"`, `pinnedToMemory`,
  `turnOrdinal`, `stepIndex`, `id`).
- **`remove_pin`**: Delete an obsolete or superseded pin by `id`.
- **`search_notes`**: List or search standalone local Regravity notes by keyword,
  project/workspace, or source `sessionId` (returns title, content, timestamp,
  project, session title, and session ID).
- **`save_note`**: Create or update a persistent local Regravity note (`content`,
  optional `title`, `workspace`, `sessionId`, `sessionTitle`, `id`).
- **`delete_note`**: Delete a saved local Regravity note by `id`.
- **`search_bookmarks`**: Search high-signal user-curated pins and notes across
  all past local conversations.
- **`search_sessions`**: Find prior local conversations by keyword or workspace.
- **`get_session_handoff`**: Build a secret-redacted Markdown handoff snapshot
  (pinned constraints, chronological user requests, active plan steps, modified
  files, recent errors, bookmarks) for a `sessionId`.
- **`get_usage_summary`**: Summarize token totals, cache hit rate, reference API
  cost, and top models/workspaces for a time range (`today | 7d | 30d | month | all`).
- **`run_network_check`**: Check AI service reachability, exit region, and
  latency (`mode: "minimal" | "full"`); returns a redacted report.
- **`open_regravity`**: Open the interactive 4-tab Regravity UI in the side pane
  (`tab: "sessions" | "usage" | "network" | "features"`).

## Core Workflows (Antigravity × Regravity)

1. **Pin, audit, or tidy live constraints**:
   - Use the current conversation ID (from `Conversation ID` in context or
     `$ANTIGRAVITY_CONVERSATION_ID`).
   - To pin agreed decisions or rules: call `save_pin` with `role: "note"`,
     concise `note` + `excerpt`, and `pinnedToMemory: true` (add `turnOrdinal`
     when anchoring to a specific turn so its blue dot lights up on the rail).
   - To review or prune outdated pins: call `list_session_pins` first, then
     update with `save_pin` (`id`) or delete with `remove_pin`.

2. **Carry side-question (`Ctrl+E`) findings back to the main chat**:
   - When concluding a side-question investigation, save the distilled decision
     to the main conversation's `sessionId` via `save_pin` so the main thread
     inherits the result without importing exploration noise.

3. **Clean handoff into a fresh conversation**:
   - First call `list_session_pins` (and `save_pin` for any unpinned critical
     decisions) so the snapshot is complete.
   - Call `get_session_handoff` for the current `sessionId`.
   - When the user wants a new chat created automatically, combine the handoff
     with Antigravity's native `conversations` skill (`ConversationService`
     `CreateConversation` with the same `projectId`/`environmentId`, clear
     `title`, `tags: ["handoff"]`, and the handoff as initial `prompt`).

4. **High-signal cross-session recall & distillation**:
   - When investigating a recurring bug, architecture constraint, or prior design,
     call `search_bookmarks` **before** scanning raw transcripts; follow up with
     `get_session_handoff` on matching session IDs when deeper context is needed.
   - When wrapping up a complex task, offer to distill `list_session_pins` items
     into `AGENTS.md`, a design note, or project documentation.

5. **Usage & connectivity self-diagnosis**:
   - When diagnosing high token burn, cache misses, slow responses, or proxy
     errors, call `get_usage_summary` and/or `run_network_check`, summarize the
     redacted findings, and call `open_regravity` when visual inspection helps.
