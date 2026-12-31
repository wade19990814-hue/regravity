---
name: render-doc-screenshots
description: >-
  End-to-end workflow to render, visually inspect, WebP-encode, and lay out
  Regravity documentation screenshots from real setup, plugin and overlay
  code in headless Chrome. Use whenever updating
  docs/images/*.webp, refreshing README screenshots after UI/overlay changes,
  or before a release with visible UI changes. Never ask the user to manually
  capture or crop Regravity screenshots.
---

# Render & Sync Documentation Screenshots

Use the production view and synthetic data. During UI iteration, inspect the affected views in memory. Refresh published screenshots and localized captions when requested or when preparing the release. Never ask the user to take, crop, or mask screenshots manually.

## 1. Identify affected screenshots

Inspect affected images and their paired views. Review the full set for shared navigation, theme changes or a requested gallery audit.
- Compare against current `VERSION`, verified Antigravity version badge in `README.md`, `frontend/dist/` navigation/layout, `assets/patches/` overlays, and `internal/models/runtime/model-icons.cjs`.
- Flag stale version numbers, retired models, missing vendor icons, mismatched aspect ratios between paired images, or obsolete tabs/screens.
- Check whether any screenshot is unnecessarily hidden inside `<details>` once refreshed and aligned.

## 2. Render From Real Production Code in Headless Chrome

Use Chrome or Edge through Playwright or the CDP pattern in `internal/core/testdata/floating-hud-browser.js`. Use a fresh browser context and block outbound requests. Allow the local origin serving the fixture. Capture to memory or a scoped temporary directory outside the repository. Keep only requested outputs and remove your scratch files when done.

### Setup Window Views (`frontend/dist/index.html`)
- **Viewport**: Start with `1120×750` at `deviceScaleFactor: 1.5`, `1120×780` for Providers or Network check and `1120×830` for Model routing. After layout settles, check the scroll container and last visible control. Adjust the height to the actual content, especially with expanded diagnostics or speed results.
- **Pre-paint state in `addInitScript`**: Set only `localStorage` (`setupLanguage`, `setupTheme`, `hideAccountDetails`, `autoCheckUpdates`) and mock `window.runtime` / `window.go.app.App`. **Never** access `document.documentElement.dataset` inside `addInitScript` (DOM is not created yet; `index.html`'s inline script handles it).
- **Privacy mask**: Always set `hideAccountDetails = 'on'` (`隐私打码`) on Google accounts, Providers & models, Model routing, and Network check screenshots. Use generic placeholders (`%LOCALAPPDATA%\Programs\antigravity`, `203.0.113.42`).
- **Exact backend mock contracts**:
  - **Setup status (`GetStatus`)**: Set `AccountModels: true` and `AccountModelsSupported: true` for an enabled installation. Use `CleanBackupStatus: 'valid'` for a healthy backup.
  - **Google accounts, Providers & Routing**: In `ModelAccountAction`, supply a nonempty `instanceId`, `catalogueError: ''`, `canRemoveSelectedService: true` and `disabledProviders: []` to satisfy the online compatibility check in `needsUpdate()`. For a connected setup, include `available`, `sharing: true`, `bridgeReady: true`, `googleAccountManagement: true` and `serviceReady: true`. Set `sharing: true` and `status: 'connected'` on authorized ChatGPT accounts. To avoid pending changes, match `runningModels` to the enabled selections in `selectedModels` and `selectedCustom`, prefixing custom model IDs with `custom:`. Match the running executor flags to the active configuration.
  - **Google quotas (`GetGoogleAccountQuotas`)**: Use Unix seconds for `updatedAt` and an ISO 8601 string for each window's `resetTime`. Calculate future resets relative to `Date.now()` so the countdown remains visible.
  - **Session usage**: Implement `GetUsageDashboard` returning deterministic `summary`, `activity`, `trend`, `models`, `conversations` and `meta`. For response-model views, use `responseModels` with full synthetic IDs and turn counts. Keep the selected model separate from the reported model.
  - **Sessions archive & Notes**: Implement `ListSessions` returning `{ sessions, totalCount, archivedCount, subagentCount, subagentArchivedCount, subagentSizeBytes, totalSizeBytes, bookmarkCount, workspaces }` (use `totalSizeBytes`, not `totalBytes`, or the header pill renders `0 B`), `GetSessionDetail` returning `sessionBookmarked`, `sessionNote`, `pinnedItems`, and per-message `bookmarked`/`pinnedToMemory`, plus `ListSessionBookmarks` and `ListNotes`. Keep the selected session's workspace/title compact so the metadata row beside `★ 已收藏` + `复制交接摘要` + `•••` stays on one line. Render in dark mode with `Show thinking` and `Show tools` enabled.
  - **Network check**: Start from `internal/core/testdata/netcheck.js`. Supply `GetNetworkEnv` and `RunNetworkCheck` with a consistent proxy, dual-stack exits, diagnostics, service categories and millisecond `checkedAt`. The fixture exercises failures. Choose the intended scenario explicitly. To show speed results, return the same `proxyUsed` from `StartSpeedTest`.

### Standalone plugin

Use the assembled `ui://regravity/app.html` resource from `plugins/regravity/server/mcp.mjs` with isolated data, or mirror `TestPluginAppInBrowser` in `internal/core/engine_browser_test.go`. The raw HTML lacks the injected shared UI, network script and stylesheet. Mock MCP host messages as in `internal/core/testdata/plugin-app.js`. Set the host locale and theme, then enable the plugin's own privacy control before capturing sensitive views. Check a narrow side pane as well as the intended guide width.

For either edition, show a consistent network state. Use three website samples and matching same-family exits for a unified HTTPS result. An explicit proxy skips system DNS and active UDP checks. A silent STUN probe remains unverified. Use synthetic addresses only and avoid contacting live services for screenshots.

### Client-Injected Overlays & Chat UI
Serve overlay pages from a local `http://127.0.0.1:<port>` server (required by `fast-mode.js`'s loopback origin guard and same-origin HUD iframes):
- **Session metrics popover (`assets/patches/metrics-preload.jsfrag` + `metrics-labels.json`)**: Replace `COMPOSER_MODEL_READER_PLACEHOLDER` and `METRICS_LOCALE_PLACEHOLDER`, mock `window.require('electron')` (`contextBridge.executeInMainWorld` + `ipcRenderer.invoke`), dispatch `pointerenter` on `.ai18n-usage-control`, and size the viewport (e.g. `460×550 @ 2x`) so both popover and composer pill fit unclipped.
- **Floating HUD (`assets/patches/floating-hud.jsfrag` + `hud-labels.json`)**: Populate `HUD_LABELS_PLACEHOLDER` and use `buildHtml()` with localized labels and the alert state from the current fragment. Serve the composite page and `/hud` from the same loopback origin. Mirror `buildRenderPayload()` and size each iframe from `computeHudDimensions(visibleCount, extraCount, isCollapsed, isSettingsOpen, groupCount)`. Count distinct states across all current rows for collapsed width. The returned dimensions already include the shadow gutter.
- **Model picker & Thinking effort slider**: Start with `internal/core/testdata/effort-slider.html` and the localized preload assembled by `TestEffortSliderInBrowser`. When rendering the raw fragment, populate `EFFORT_LABELS_PLACEHOLDER`. Mirror the committed React Fiber props for `effortIndex`, `selectedModel` and `model-selector-effort-option`. Use identical viewports for High and Max (for example, `400×416 @ 2x`). Wait for the `xhigh` aurora transition to finish before capture (currently 960 ms).
- **Fast mode (`internal/models/fast-mode.js` + `model-icons.cjs`)**: Replace `__REGRAVITY_LOCALE__` and `COMPOSER_MODEL_READER_PLACEHOLDER`, then dispatch `pointerenter` on `[data-regravity-fast]` to show the native `popover="manual"` tooltip.
- **Orchestrator settings**: Pull exact localized copy from `assets/locales/zh-CN.json` and embed real vendor icons from `model-icons.cjs`.

## 3. Visually Inspect Every Rendered PNG Before Encoding

Visually inspect each rendered PNG before encoding to WebP. Check the following items.
- Zero text clipping, overflow, missing icons, or un-interpolated placeholders (`${...}`).
- Privacy mask is active wherever accounts, endpoints, or IPs appear.
- Paired screenshots share matching heights/alignment and consistent version numbers (`VERSION` & verified Antigravity build).

## 4. Encode WebP, Clean Obsolete Assets & Sync All 19 READMEs

1. Encode each verified PNG with `ffmpeg`. Use the intended paths for the input and output. Inspect the encoded file before replacing the published asset.
   ```powershell
   ffmpeg -n -loglevel error -i $inputPng -c:v libwebp -quality 90 -compression_level 6 $outputWebp
   ```
2. Check references across all guides before retiring an image. Use the Recycle Bin for obsolete files.
3. For a release or requested full sync, update changed paths, captions and alt text in `README.md` and all 18 `docs/i18n/README.*.md` using LF. For unsettled wording, start with the English and Simplified Chinese guides per [project policy](../../../AGENTS.md#documentation-and-release).
   - Keep `width` percentages balanced for side-by-side pairs.
   - Update localized `alt` text and `<sub>` captions to match the new visuals and Antigravity version.
   - Prefer inline presentation over `<details>` for primary, well-aligned screenshots.
4. Open the encoded WebP files and inspect the changed images at their guide display size.

## 5. Verify Before Committing

Inspect `git status -sb` and `git diff --check`. Run `node scripts/check-guides.cjs` once when links or guide structure change. For accompanying UI code changes, follow the [UI verification steps](../design-injected-ui/SKILL.md).
