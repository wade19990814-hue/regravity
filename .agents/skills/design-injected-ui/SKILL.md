---
name: design-injected-ui
description: >-
  Design or debug Regravity setup, injected overlays and plugin UI. Use for
  visible behavior, layout, accessibility and UI regressions.
---

# Design and verify Regravity UI

Read [design principles](../../../docs/design-principles.md). Use the sections for the affected surface. A localized fix can follow the existing design and proceed directly to verification.

## Inspect the affected surface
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

## Decide what changes

- For new capabilities, check [official documentation](https://antigravity.google/docs/), release notes and installed built-in skills. Identify the remaining user need and prefer supported extension points.
- Trace the trigger, visible state, data source and opt-in behavior. Reuse existing terminology, components and storage. Preserve standalone operation and cross-runtime contracts.
- Prefer targeted subtraction over sweeping redesigns: remove or fold controls that are genuinely redundant, self-contradictory, or misaligned across surfaces, leave working navigation and layouts intact, and confirm the narrowed change list before editing.
- When a meaningful choice remains about interaction or placement, show a small prototype or comparison and resolve that decision once. For broad visual changes compare light and dark states. Follow a supplied design directly when it settles the choice.
- Keep technical debugging local to the failed behavior. Inspect the recent diff and reproduce against the real host state before adding workarounds.

## Verify changed behavior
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
   never call `.test()` on stateful `/g` regexes inside multi-file loops. When
   removing or folding controls with persisted state, check desktop, plugin
   `app.html` (including `I18N`), `setup-locales.js` orphan keys, and migration
   of existing user state on disk.
6. **Windows live-delivery verification**:
   - Check `Get-Process regravity | Select-Object Path, MainWindowTitle` before
     reporting that the new build is running. Launch GUI binaries detached via
     `explorer.exe "<path>"` rather than plain `Start-Process` (which terminates
     with the tool's Windows Job Object). For
     shell icons, inspect the live HWND and use a fresh filename to distinguish
     Explorer caching from an incorrect resource. Do not clear system caches
     or restart Explorer as a routine check.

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
