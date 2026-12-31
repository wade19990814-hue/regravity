---
name: design-injected-ui
description: >-
  Design, implement or debug Regravity's Windows setup window, injected
  Antigravity overlays and standalone plugin panel. Use for layout, interaction,
  accessibility, preview delivery and visual parity between the two editions.
---

# Design and verify Regravity UI

Read [design principles](../../../docs/design-principles.md). Use the sections for the affected surface. A localized fix can follow the existing design and proceed directly to verification.

## Inspect the affected surface
1. For Antigravity client overlays, inspect the matching unpatched archive
   and real renderer code embedded in `resources/bin/language_server.exe`
   (`main.js`) first—never rely on simplified test fixtures or guess wrapper
   divs, selectors, or state ownership. Mirror the real wrapper hierarchy in
   `internal/core/testdata/*.html` and match React Fiber state by prop shape,
   never by minified component names.
2. Identify native affordances to integrate with functionally (e.g., native
   selection pill, native left navigator rail, native theme tokens) instead of
   bolting on duplicate buttons or hijacking core controls like the send button.
3. For setup-window work, trace `frontend/dist/index.html` through `app.js`,
   the panel script and its Wails backend. For the plugin, trace
   `plugins/regravity/server/app.html` through `callServerTool` and `mcp.mjs`.
   The host assembles the panel at `resources/read`. Opening the HTML file
   directly omits injected scripts and styles.
   Keep setup labels in Chinese with an English key and translations in
   `setup-locales.js`. Plugin controls use Chinese and English.
4. Before defining or changing scale tokens (font sizes, radii, spacing), measure
   the actual value distribution across all target surfaces first so the scale
   matches real usage instead of guessing. Reuse existing core discovery helpers
   (e.g., `PossibleAppDirs()`) rather than hardcoding default paths.

## Decide what changes

- For new capabilities, check [official documentation](https://antigravity.google/docs/), release notes and installed built-in skills. Identify the remaining user need and prefer supported extension points.
- Trace the trigger, visible state, data source and opt-in behavior. Reuse existing terminology, components and storage. Preserve standalone operation and cross-runtime contracts.
- Keep the primary result and action visible. Hide sections with no measurements. Use the shared keyboard-focusable `.info-tip` for explanations. Preserve working navigation and the latest approved design.
- When a meaningful choice remains about interaction or placement, show a small prototype or comparison and resolve that decision once. For broad visual changes compare light and dark states. Follow a supplied design directly when it settles the choice.
- Keep technical debugging local to the failed behavior. Inspect the recent diff and reproduce against the real host state before adding workarounds.

## Verify changed behavior
1. Never rely on `node --check` alone (`frontend/dist/*.js` has no bundler, so
   undefined identifiers pass syntax check and fail at runtime).
2. Follow [the verification policy](../../../AGENTS.md#verification). Use the nearest existing browser scenario for a changed interaction. Add a case only for a material gap.
3. Verify every `setOperatingState(true, ...)` call sits inside
   `try { ... } finally { setOperatingState(false); }`.
4. Reuse relevant results before a local build. A local build alone does not require the full browser suite.
5. Never declare a token or lint consolidation complete until existing call sites
   are migrated AND the static check (`scripts/check-design-tokens.cjs` /
   `check-setup-locales.cjs`) rejects literals across **all** target surfaces
   (both setup CSS and `plugins/regravity/server/app.html`). In lint scripts,
   never call `.test()` on stateful `/g` regexes inside multi-file loops. When
   removing or folding controls with persisted state, check desktop, plugin
   `app.html` (including `I18N`), `setup-locales.js` orphan keys, and migration
   of existing user state on disk.
6. For a requested preview, reuse the agreed destination and filename. Check
   the running process by full path before replacing the executable.
   `build.ps1` clears `build/bin` for GUI builds. If that directory has unrelated
   files, use a distinct Wails output name without cleaning it. Refresh packed assets with `go run ./internal/cmd/packlocales`
   before a manual `packedlocales` build. Compare the delivered file with the
   build output and remove only temporary copies created for this task.
   Verify the process path before saying a preview is running. An updated
   embedded plugin does not establish that an installed plugin was upgraded.
   For a requested GUI launch on Windows, use `explorer.exe "<path>"` to detach
   it from the shell job. For icon problems, inspect the live HWND before
   attributing a stale icon to the build. Leave Explorer and its caches intact.

## Surface-Specific Non-Negotiables

### Network check

- Preserve the requested edition scope. For paired changes, keep these files byte-identical. `TestStandaloneRegravityPluginBundle` checks them.

  | Setup under `frontend/dist/` | Plugin under `plugins/regravity/server/` |
  | --- | --- |
  | `netcheck.js` | `netcheck-panel.js` |
  | `netcheck.css` | `netcheck.css` |
  | `shared-ui.js` | `shared-ui.js` |

- The two HTML shells own their markup. Preserve the plugin's custom endpoint editor and staged speed calls. Check the MCP resource injection and the browser fixture together when changing an asset or placeholder.
- Compare `internal/netcheck/` with `netcheck.mjs` and `network-diagnostics.mjs` in the plugin server. Keep API reachability, HTTPS exit observations and optional leak checks distinct. Opening the tab reads the environment only. With an explicit proxy, skip system DNS, direct reference and active UDP probes in the backend. An invalid proxy must fail without a direct retry.
- Missing samples or a silent STUN server cannot confirm matching exits. Preserve the same-family comparison, masked display and redacted copy. On a route change, discard stale speed results from both the card and report. Canceling a speed test must close the partial card.
- Use `TestNetcheckPanelInBrowser` for setup interactions and `TestPluginAppInBrowser` for plugin wiring. For changed probes, choose the relevant case in `internal/netcheck/netcheck_test.go` or `plugins/regravity/server/netcheck.test.mjs`. `TestPluginNetcheckContract` compares custom probes. Use local fixtures for network states. For responsive changes, include the narrow plugin pane and long English labels.

### Injected overlays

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
