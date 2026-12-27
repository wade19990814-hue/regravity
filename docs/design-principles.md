# Regravity Design Principles & Product Philosophy

This document is the canonical reference for product scope, UX/UI decisions, visual tokens, terminology, and aesthetic alignment across all Regravity surfaces (`regravity.exe` setup window, Antigravity client-injected overlays, and the standalone plugin).

## 1. Product Positioning & Boundaries

**One-line positioning**
> Regravity helps people switch models in Google Antigravity, continue work from other coding tools and carry key decisions into a new chat. Keep quota usage visible and changes reversible.

**Pillars**
- **Model switching & routing**: choose Gemini, ChatGPT, Claude, or custom endpoints from one menu, with failover and subtask routing.
- **Cross-tool continuation**: browse local Codex, Claude Code, Cursor, and OpenCode sessions and hand them off into Antigravity.
- **Decision carryover**: pin key messages, excerpts, or custom notes, inject them when needed (including after context compaction), and start a fresh chat with only the pins.
- **Guardrails (cross-cutting)**: keep quota usage visible and keep changes opt-in and one-click reversible.

Every new feature or significant enhancement must directly serve at least one of those pillars (or clearly strengthen a guardrail) and pass an **official overlap check** against `https://antigravity.google/docs/` and current built-in Antigravity capabilities—avoid building or patching what Antigravity already ships natively unless there is a clear, durable quality gap.

### Feature Tiers
- **Core** (directly delivers the three pillars and guardrails; highest quality bar, adapted first on Antigravity updates):
  - Model bridge, external providers & model routing
  - Local & external session search, bookmarks & handoff
  - In-chat message pins & post-compact memory aid
  - Session metrics & quota awareness
- **Companion / supporting** (kept functional and polished because they round out daily Antigravity use, but evaluate carefully before expanding scope or taking on large host-adaptation cost):
  - Google & ChatGPT account switching (supports model access and quota management)
  - Thinking-effort slider & Fast mode (supports model control)
  - Floating HUD (task status and quick access to conversations)
  - **UI translations (retained advantage item)**: not the sole reason Regravity exists as official i18n matures, but retained where Regravity offers better accuracy, more natural wording, or broader coverage; re-evaluate dynamically as official localization evolves.
- **Peripheral** (keep functional; do not pile on new scope; eligible to downgrade or retire if maintenance cost spikes):
  - Network check
  - Deep usage analytics / extra charting dimensions
  - Extra floating HUD settings
- **Standalone Plugin (`plugins/regravity`)**:
  - Cross-platform (**Windows, macOS, Linux**), zero-patch native entry point for read-only views (Sessions, Session usage, Network check), chat tools, and hooks.
  - `regravity.exe` retains the three views on Windows and works independently of the plugin. External session browsing and handoff are [plugin-only](../plugins/regravity/README.md). Feature tiers describe product priorities across both distributions.
  - The long-term direction is shared frontend and backend logic, with Node for cross-platform support. When a change touches both implementations, look for logic to extract, especially where the two have diverged before.

### Feature Retirement Rule
During each Antigravity version adaptation, review features against three triggers. Any feature hitting one becomes a downgrade or retirement candidate for user sign-off:
1. Adaptation/maintenance cost clearly outweighs user value.
2. Official Antigravity ships an equivalent native capability without a meaningful quality gap.
3. The owner no longer uses it in daily work.

## 2. Design Principles

### Product & Interaction
**Preserve native functionality.** An optional Regravity feature must not reduce the availability or capabilities of an official Antigravity feature. Users who enable additional providers must still be able to use native models with their existing history, attachments and tools. Treat a regression on the native path as a release blocker.

1. **Native first, minimal intrusion**
   Extend native Antigravity affordances (`.agy-selection-pill`, left navigator rail, native popovers) rather than bolting on duplicate buttons or hijacking core controls like the send button. Prefer zero-patch mechanisms (plugin, hooks) over `app.asar` patches whenever feasible.
2. **Subtraction by default**
   Hide by default. Hide sections with no data instead of showing `—` placeholders. Reveal secondary actions on hover or focus. Move explanations and mechanism details into info-tips rather than paragraphs in the main flow.
3. **Reversible and opt-in**
   Anything that mutates user-owned assets (config files, installed plugins, accounts, client archives) must be explicitly opted in. Separate pending changes from applied state so users can cancel or apply together. Move overwritten or removed files to the Recycle Bin first.
4. **Consistent names and behavior**
   Use the Glossary below consistently across all surfaces and all 19 languages. Share code where runtimes allow. When Go and Node must operate independently, verify equivalent behavior with contract tests.
5. **Speak the user's language**
   Primary UI copy describes user-visible outcomes ("Post-compact memory aid"), not internal mechanisms (`PreInvocation`, byte budgets, file paths). Keep technical details in info-tips, docs, or code comments.

### Visual System
6. **No value without a token**
   Colors, font sizes, border radii, and transition durations must reference `var(--*)` tokens. Do not introduce ad-hoc hex colors, half-step font sizes (`12.5px`, `13.5px`), or arbitrary radii outside `:root`.
7. **Color communicates state only**
   Default surfaces and controls stay neutral. Reserve saturated color for primary actions and a single shared semantic status palette (`--ok`, `--warn`, `--danger`, `--info` with `-soft` / `-halo` variants).
8. **Overlays feel native to the host**
   Antigravity-injected overlays inherit host CSS variables in fallback order (`--vscode-*` → shadcn tokens → system colors). Only the standalone transparent Floating HUD window may define its own palette, mapped to the same semantic status tokens.

## 3. Terminology Glossary

Use these exact terms across UI copy, plugin tabs, injected overlays, and locale files:

| Concept | English | 简体中文 | Notes |
| --- | --- | --- | --- |
| Pinned message or text selection inside a conversation | Pin / Unpin | 图钉（钉住 / 取消钉住） | Message-level only; keep verb forms consistent (`Unpin`, `取消钉住`). |
| Saved session entry in Sessions view | Bookmark | 收藏 | Shares storage with pins; UI must clarify the relationship when shown together. |
| A whole Antigravity session (lists, usage, metrics) | Session | 会话 | Use for session lists, metrics, and usage summaries. |
| The message stream inside a session | Conversation | 对话 | Use only when referring to message content/flow. |
| Connectivity & proxy check | Network check | 网络检测 | Sentence case (`Network check`, not `Network Check`). |
| Post-compaction context recovery | Post-compact memory aid | 压缩防遗忘 | Avoid `压缩防失忆`; use `压缩防遗忘` consistently. |
| Token & cost analytics view | Session usage | 会话用量 | Use consistently in both setup window and plugin tab. |
| Failover & subtask routing | Model routing | 模型调度 | Code/module identifier: `routing`. |

## 4. Applying these principles

Follow the [UI workflow](../.agents/skills/design-injected-ui/SKILL.md) for host inspection, design choices and browser verification. Compare alternatives when they would change how the user accomplishes a task.

Reuse controls by role. In setup, use `.btn-primary` for the main action, `.btn-ghost` for a quiet secondary action and `.setting-switch` with the `.setting-switch-sm` modifier for dependent toggles. Match the surrounding view’s status badges and empty states. Keep layout adjustments local. Check [shared-ui.js](../frontend/dist/shared-ui.js) for common formatting and info-tip behavior.

[Design token checks](../scripts/check-design-tokens.cjs) cover setup CSS, shared UI and plugin styling. [Setup locale checks](../scripts/check-setup-locales.cjs) cover translations and file formatting. Review wording and visual behavior in context.

Record reusable design decisions below when they change a convention. Keep one-off fixes in the patch.

## 5. Aesthetic Decision Log

Record format: `YYYY-MM-DD — Rule | Rationale | Good vs. Bad`.

- `2026-12-17` — **Initial calibration**: Adopted the 8 design principles, terminology glossary, cross-platform plugin positioning, and product focus on making Antigravity better to use (with UI translations retained as a quality/coverage advantage item rather than the sole product pillar).
- `2026-12-17` — **Integer typography & concentric radius scale**: Standardized all setup-window and plugin CSS onto integer `--fs-*` (`11/12/13/14/15/18/22px`, with `13px` as dominant UI body) and concentric `--r-*` (`4/6/9/14/999px`) + `--dur-fast/base` (`120/180ms`), enforced by `scripts/check-design-tokens.cjs` with 0 literal hex/font-size/radius outside `:root`. | Eliminates half-pixel Windows DPI blur (`11.5`/`12.5`/`13.5`) and inconsistent corners across cards/controls/badges. | Good: `font-size: var(--fs-base); border-radius: var(--r-md);` · Bad: `font-size: 13.5px; border-radius: 8px;`.
- `2026-12-17` — **Preserve native muscle-memory anchors**: Never append injected action icons after the rightmost native button (e.g., Rewind on user messages); insert before the first native action button so trailing positions never shift. | Prevents accidental clicks and user frustration when native controls move out of habitual positions. | Good: `22m ago · [Pin] · [Copy] · [Rewind]` · Bad: `22m ago · [Copy] · [Rewind] · [Pin]`.
- `2026-12-17` — **Subordinate tray for dependent options & single-path conflict confirmation**: Dependent options under a master switch must sit inside an indented subordinate tray with a compact control (`.setting-switch-sm`) hidden while the master is off—never as an equal-weight peer row with a matching icon box and full-size switch. For destructive/overwrite flows, default to one direct action and confirm via modal (with Recycle Bin backup) only when local edits exist, rather than exposing partial-update mechanism buttons. | Peer rows visually imply two unrelated features, and split mechanism buttons ("Update unmodified" vs "Overwrite") push internal state onto the user. | Good: indented subordinate tray (shown only when needed, e.g. update/local-edit alerts in `.companion-plugin-tray`) + single update button with overwrite confirm modal · Bad: two equal-weight `.setting-row` peers or dual partial/overwrite buttons.
- `2026-12-18` — **Decouple bookmarking from context injection & keep composer footer clean**: Messages, highlighted excerpts, and custom notes share one unified bookmark model defaulting to bookmark-only (`injectMode: "off"`). Context injection is explicitly opt-in via a 3-state cycle (`off → once (1×, auto-resets after PreInvocation) → always`). Never mount a fallback pin button in `.agy-composer-footer`; the sidebar jump rail is the sole persistent overview trigger (short chats open the panel from the inline pinned chip). | Prevents uninvited icons beside session metrics and stops casual bookmarks from silently polluting AI context across turns. | Good: bookmark defaults to `off`, 1 click = next turn once, 2 clicks = always · Bad: fallback pin button in composer footer or auto-injecting every bookmark.
- `2026-12-18` — **No inverted `--ink`/`--canvas` fill on dark-mode toggle pills**: Active filter/toggle pills inside cards (e.g., `Show tools`, `Show thinking`) must use `--accent-soft` background, `--accent-border` border, and `--accent` text—never inverted `--ink` on `--canvas`. | Inverted `--ink` renders as blinding pure-white blocks inside dark-mode cards. | Good: `background: var(--accent-soft); border-color: var(--accent-border); color: var(--accent);` · Bad: `background: var(--ink); color: var(--canvas);`.
- `2026-12-22` — **Narrow positioning to three explicit pillars**: Focused product positioning and new-feature admission on model switching/routing, cross-tool continuation, and decision carryover, with quota visibility and reversibility as cross-cutting guardrails. Moved account switching, thinking-effort slider/Fast mode, floating HUD, and UI translations to Companion / supporting (still maintained, not standalone growth pillars). | Prevents feature sprawl and clarifies how new ideas and adaptation costs are judged against Regravity's distinct value. | Good: tie proposals to one of the three pillars (plus overlap check) · Bad: justify new scope only via "better Antigravity UX" without a clear pillar.
- `2026-12-22` — **Trim self-contradictory and redundant controls**: Removed low-value controls across surfaces: (1) the companion-plugin `Sync updates with Regravity` sub-switch (unmodified files sync automatically while local edits still trigger confirmation + Recycle Bin backup; `.companion-plugin-tray` stays hidden when up to date), (2) the Floating HUD `Always on top` toggle (a background floating bar must stay on top; 3-row drawer), (3) the Network check `AI only` / `Full check` split and redundant `Refresh env` button (unified into one full check with `Start check` inside the hero card and `Hero → Services → Speed test` card order across both surfaces), and (4) the plugin Bookmarks 5-way filter (trimmed to 3 states: `All / Injecting / Bookmark only`). | Controls that contradict a feature's purpose or force users to pick between safe defaults add noise without meaningful choice. | Good: one-click full network check inside the verdict card, HUD always on top, alert tray shown only on conflict/update · Bad: toggling always-on-top off on a floating HUD or asking users to opt into syncing unmodified files.
- `2026-12-23` — **Show consequences when the user decides** | Review the idle page and the confirmation together. Put background information in one hover- and focus-accessible tip beside the relevant title, including text that used to sit in subtitles and footers. Keep current errors and pending changes visible. | Good: “Switch and restart” names the consequence and the confirmation explains shared history. The Google accounts tip covers the same behavior on demand. · Bad: repeating the warning under the heading or leaving a restart discoverable only on hover.
- `2026-12-23` — **Match controls and batch actions to the visible list** | An empty list or an enabled setting says little about click frequency. Use the available choices to decide which filters to show. Keep a way to clear an active filter even at zero results. | Good: show a lone source as a label. After filtering, use only visible checked sessions for the Trash count, size and action. · Bad: offering “All” beside the only source or moving hidden selections to Trash.
