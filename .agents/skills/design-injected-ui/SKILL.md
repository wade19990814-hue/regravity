---
name: design-injected-ui
description: >-
  Workflow for designing, refactoring, or debugging any new Regravity feature or
  visible UI change across the setup window, Antigravity client-injected overlays
  (HUD, metrics popover, slider, message pins), and the standalone plugin UI.
  Use before writing code for a new feature or UI change, when a UI bug repeats,
  or before launching a multi-agent build on user-facing surfaces.
---

# Design & Verify Regravity Features & UI

Always read `docs/design-principles.md` before designing or modifying any user-facing surface. Follow this four-gate workflow so features stay aligned with Regravity's product philosophy and land cleanly in one pass.

## Gate 1: Inspect Real Internals Before Designing
1. For Antigravity client overlays, inspect `resources/app.asar.clean-backup`
   and the real renderer JSX embedded in `resources/bin/language_server.exe`
   (`main.js`) first—never rely on simplified test fixtures or guess wrapper
   divs, selectors, or state ownership. Mirror the real wrapper hierarchy in
   `internal/core/testdata/*.html` and match React Fiber state by prop shape,
   never by minified component names.
2. Identify native affordances to integrate with functionally (e.g., native
   selection pill, native left navigator rail, native theme tokens) instead of
   bolting on duplicate buttons or hijacking core controls like the send button.
3. For setup-window and plugin UI features, check existing panels
   (`frontend/dist/index.html`, `app.js`, `style.css`, `plugins/regravity/server/app.html`)
   for exact helper names (`t`, `tf`, `showMessage`, `setOperatingState`),
   existing tokens, and visual patterns before editing.
4. Before defining or changing scale tokens (font sizes, radii, spacing), measure
   the actual value distribution across all target surfaces first so the scale
   matches real usage instead of guessing. Reuse existing core discovery helpers
   (e.g., `PossibleAppDirs()`) rather than hardcoding default paths.

## Gate 2: Align on Product Fit, Principles & Prototype Before Coding
1. Before writing production code or invoking `/swarm` on a new feature or
   non-trivial UI change, run a self-check against `docs/design-principles.md`
   and present a concise plan covering:
   - **Official overlap check**: verify `https://antigravity.google/docs/`,
     recent Antigravity releases, and built-in skills (`~/.gemini/antigravity/builtin/skills/`)
     to confirm Antigravity does not already ship an equivalent native
     capability. If official coverage exists (e.g., Themes, Remote Control),
     either skip it, narrow scope to a concrete unmet gap, or build on the
     official extension surface instead of patching `app.asar`.
   - **Product fit & maintenance surface**: which positioning pillar it serves
     (less window switching, less lost context, fewer quota walls, or higher-value
     localization) and which surfaces it touches (`exe`, injected patch, plugin,
     19 locales, 19 guides). Touching 3+ surfaces requires explicit justification.
     New data/persistence/query features must have a **single implementation**
     (prefer the Node backend in `plugins/regravity/server/mcp.mjs` with other
     surfaces calling it; never write parallel Go + Node logic).
   - **Exact trigger, placement, and core user flow**: for new UI or noticeable
     visual changes, offer 2–3 lightweight prototype directions (static HTML or
     interactive walkthrough via `generative_ui`) so aesthetic alignment happens
     once before coding. For cross-surface visual refactors (palette, typography,
     radii), proactively deliver a Light/Dark before-vs-after HTML comparison via
     `generative_ui` without waiting to be asked.
   - **Data sources & terminology**: never invent or hardcode model names or
     speculative metrics; verify all labels against the Glossary in
     `docs/design-principles.md`.
   - **Subtraction & opt-in list**: what will NOT be shown by default, and which
     behaviors must be opt-in (especially anything mutating user-owned configs
     or adding unrequested indicators).
2. Wait for user confirmation on consequential UX/placement choices before
   building the binary.
3. **Capture aesthetic corrections**: whenever the user corrects an aesthetic or
   interaction choice, distill it into a durable rule (`YYYY-MM-DD — Rule | Rationale | Good vs. Bad`)
   and append it to Section 5 of `docs/design-principles.md`.

## Gate 3: Bug-Fix Stop-Loss Rule
1. When a freshly built binary misbehaves, audit `git diff` of your own recent
   changes first before chasing network, OS, or framework hypotheses.
2. If a fix fails twice or introduces a new symptom on the same UI surface,
   **stop patching heuristics**. Step back, audit the actual runtime state and
   root cause from scratch, and simplify the design instead of layering guards.

## Gate 4: Real-Branch Browser Verification Before Building
1. Never rely on `node --check` alone (`frontend/dist/*.js` has no bundler, so
   undefined identifiers pass syntax check and fail at runtime).
2. Execute every new JS branch—including non-null, error, and `hasLocalEdits`
   states—in `setup-layout.js`, `setup-language.js`, or a dedicated
   `Test*InBrowser` test with matching `window.go.app.App` stubs.
3. Verify every `setOperatingState(true, ...)` call sits inside
   `try { ... } finally { setOperatingState(false); }`.
4. Run `pwsh -File scripts/check.ps1 -Browser` and confirm 0 failures before
   building `build/bin/regravity.exe` for user testing.
5. Never declare a token or lint consolidation complete until existing call sites
   are migrated AND the static check (`scripts/check-design-tokens.cjs` /
   `check-setup-locales.cjs`) rejects literals across **all** target surfaces
   (both setup CSS and `plugins/regravity/server/app.html`). In lint scripts,
   never call `.test()` on stateful `/g` regexes inside multi-file loops.
6. **Windows live-delivery verification**:
   - Before claiming a local build is active, check `Get-Process regravity` to
     confirm which executable path the user is actually running (e.g.,
     `D:\tools\regravity\regravity.exe` vs `build\bin\regravity.exe`).
   - Launch GUI binaries detached via `explorer.exe "<path>"` (never plain
     `Start-Process`, which dies with the tool's Windows Job Object) and verify
     a live process with `MainWindowTitle`.
   - For Windows icon or shell-cached visual changes: verify 100% opaque pixel
     fill (`alpha >= 128` bbox = `(0,0,size,size)`), verify `WM_SETICON(ICON_BIG)`
     on the live HWND, and bypass or flush Windows 11's path-keyed Explorer icon
     cache (uncached filename probe or clearing `iconcache*.db` + restarting
     `explorer.exe`; `ie4uinit.exe -show` alone is insufficient). Never argue a
     visual fix worked when the rendered output has not visibly changed.
   - When the user asks to apply, verify, or clean up a fix, execute the safe
     reversible path directly instead of asking them to pick between technical
     workarounds.

## Surface-Specific Non-Negotiables

- **Floating HUD (`assets/patches/floating-hud.jsfrag`)**:
  - Keep `TestFloatingHudNode` (`testdata/floating-hud-node.js`) scoped to Electron
    main-process state, bounds, and IPC, and `TestFloatingHudInBrowser`
    (`testdata/floating-hud-browser.js`) scoped to renderer DOM, CSS, and pointer
    interaction—never reintroduce fake DOM stubs in Node.
  - Windows constraints: no `-webkit-app-region: drag`, no `setPointerCapture`
    before a 5px move, no `BrowserWindow.setPosition` (use `setBounds` with cached
    logical size), no `BrowserWindow.setOpacity` (idle opacity is CSS on `.panel`),
    destroy the HUD window on hide instead of `BrowserWindow.hide()` (re-showing a
    hidden `focusable: false` transparent window via `showInactive()` drops clicks
    on Windows until a resize). Drag requests carry a sequence number and grab
    offset and stop without `/drag/alive` pings. Open conversations via
    `notification:clicked` with `loadHubWindowUrl` fallback (never `history.pushState`).
  - Layout: title on line 1, `status · workspace` + right-aligned duration on line 2,
    hover-revealed actions in single-task mode, frozen elapsed time on finished/errored rows.
- **Metrics popover (`assets/patches/metrics-preload.jsfrag`)**:
  - Hairline dividers only between visible sections; neutral meter colors outside
    warnings; localized reset countdowns in all 19 languages (omitted at 100%, exact
    time on hover). Disclosure chevron sits beside **System & tools** and the active
    dot after the active group name so numbers and names stay aligned. Hide sections
    with no measurements instead of showing `—`; pill-mode toggle lives in the
    permanent quota header row.
- **In-chat message pins (`assets/patches/pins-preload.jsfrag`, `pins-main.jsfrag`)**:
  - Bridge Antigravity's committed React navigator state (navigator context
    `turns`/`jumpTo`, chapter intervals, group-card `turnIndex`, user `stepIndex`)
    in main world via `contextBridge.executeInMainWorld` using fiber prop shapes
    rather than brittle DOM heuristics or minified names.
  - Integrate into native `.agy-selection-pill` and the left navigator rail; use
    `popover="manual"` for the pin drawer; watch bookmarks via debounced `fs.watch`
    (`persistent: false`, `.unref()`) so external writes (MCP `save_pin`/`remove_pin`)
    sync live. Keep `TestMessagePinsNode` and `TestMessagePinsInBrowser` passing.
