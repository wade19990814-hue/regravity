---
name: render-doc-screenshots
description: >-
  End-to-end workflow to render, visually inspect, WebP-encode, and lay out
  Regravity documentation screenshots directly from real frontend and overlay
  code in headless Chrome, then sync all 19 READMEs. Use whenever updating
  docs/images/*.webp, refreshing README screenshots after UI/overlay changes,
  or before a release with visible UI changes. Never ask the user to manually
  capture or crop Regravity screenshots.
---

# Render & Sync Documentation Screenshots

Render every Regravity documentation screenshot directly from the live codebase (`frontend/dist/`, `assets/patches/`, `internal/models/`) in headless Chrome. Never ask the user to take, crop, or mask UI screenshots manually.

## 1. Identify affected screenshots

Inspect affected images and their paired views. Review the full set for shared navigation, theme changes or a requested gallery audit.
- Compare against current `VERSION`, verified Antigravity version badge in `README.md`, `frontend/dist/` navigation/layout, `assets/patches/` overlays, and `internal/models/runtime/model-icons.cjs`.
- Flag stale version numbers, retired models, missing vendor icons, mismatched aspect ratios between paired images, or obsolete tabs/screens.
- Check whether any screenshot is unnecessarily hidden inside `<details>` once refreshed and aligned.

## 2. Render From Real Production Code in Headless Chrome

Write a scratch render script under `<Artifact Directory Path>/scratch/` (never leave temporary scripts or PNGs in the repo). Use Chrome/Edge via Playwright (`playwright-core` if present in `build/generated/ui/node_modules`) or raw CDP (`--headless=new --remote-debugging-port=0`, matching `internal/core/testdata/floating-hud-browser.js`).

### Setup Window Views (`frontend/dist/index.html`)
- **Viewport**: `1120×750` (`1120×780` for Providers / Network check; `1120×830` for Model routing with collapsed `fallbackRules` and 2 recent activity rows so the bottom activity card fits unclipped) at `deviceScaleFactor: 1.5` so multi-column grids fit without clipping.
- **Pre-paint state in `addInitScript`**: Set only `localStorage` (`setupLanguage`, `setupTheme`, `hideAccountDetails`, `autoCheckUpdates`) and mock `window.runtime` / `window.go.app.App`. **Never** access `document.documentElement.dataset` inside `addInitScript` (DOM is not created yet; `index.html`'s inline script handles it).
- **Privacy mask**: Always set `hideAccountDetails = 'on'` (`隐私打码`) on Google accounts, Providers & models, Model routing, and Network check screenshots. Use generic placeholders (`%LOCALAPPDATA%\Programs\antigravity`, `203.0.113.42`).
- **Exact backend mock contracts**:
  - **Setup status (`GetStatus`)**: Set `AccountModels: true` and `AccountModelsSupported: true` for an enabled installation. Use `CleanBackupStatus: 'valid'` for a healthy backup.
  - **Google accounts, Providers & Routing**: In `ModelAccountAction`, supply a nonempty `instanceId`, `catalogueError: ''`, `canRemoveSelectedService: true` and `disabledProviders: []` to satisfy the online compatibility check in `needsUpdate()`. For a connected setup, include `available`, `sharing: true`, `bridgeReady: true`, `googleAccountManagement: true` and `serviceReady: true`. Set `sharing: true` and `status: 'connected'` on authorized ChatGPT accounts. To avoid pending changes, match `runningModels` to the enabled selections in `selectedModels` and `selectedCustom`, prefixing custom model IDs with `custom:`. Match the running executor flags to the active configuration.
  - **Google quotas (`GetGoogleAccountQuotas`)**: Use Unix seconds for `updatedAt` and an ISO 8601 string for each window's `resetTime`. Calculate future resets relative to `Date.now()` so the countdown remains visible.
  - **Session usage**: Implement `GetUsageDashboard` returning deterministic `summary`, `activity` (Sunday-aligned weekly heatmap), `trend`, `models`, `conversations`, and `meta`.
  - **Sessions archive & Notes**: Implement `ListSessions` returning `{ sessions, totalCount, archivedCount, subagentCount, subagentArchivedCount, subagentSizeBytes, totalSizeBytes, bookmarkCount, workspaces }` (use `totalSizeBytes`, not `totalBytes`, or the header pill renders `0 B`), `GetSessionDetail` returning `sessionBookmarked`, `sessionNote`, `pinnedItems`, and per-message `bookmarked`/`pinnedToMemory`, plus `ListSessionBookmarks` and `ListNotes`. Keep the selected session's workspace/title compact so the metadata row beside `★ 已收藏` + `复制交接摘要` + `•••` stays on one line. Render in dark mode with `Show thinking` and `Show tools` enabled.
  - **Network check**: Implement `GetNetworkEnv`, `RunNetworkCheck` (with `checkedAt: Date.now() - 8000` so local footer timestamps match), and `StartSpeedTest`.

### Client-Injected Overlays & Chat UI
Serve overlay pages from a local `http://127.0.0.1:<port>` server (required by `fast-mode.js`'s loopback origin guard and same-origin HUD iframes):
- **Session metrics popover (`assets/patches/metrics-preload.jsfrag` + `metrics-labels.json`)**: Replace `COMPOSER_MODEL_READER_PLACEHOLDER` and `METRICS_LOCALE_PLACEHOLDER`, mock `window.require('electron')` (`contextBridge.executeInMainWorld` + `ipcRenderer.invoke`), dispatch `pointerenter` on `.ai18n-usage-control`, and size the viewport (e.g. `460×550 @ 2x`) so both popover and composer pill fit unclipped.
- **Floating HUD (`assets/patches/floating-hud.jsfrag` + `hud-labels.json`)**: Extract `buildHtml()` with localized `labels` (`{ language, dir, ...hudLabels[locale] }`) plus `alertSeq`/`deliveredAlertSeq`/`lastAlertAt`/`RECENT_ALERT_WINDOW_MS`, and serve both the light/dark split composite page and `/hud` from the same loopback origin. Pass the exact `buildRenderPayload()` shape (`prefs: { collapsed, opacity, alwaysVisible, soundEnabled }`) and size iframes to `computeHudDimensions` including the `20px` shadow gutter (`352×204`, `188×54`, `352×268` for the 3-row settings drawer).
- **Model picker & Thinking effort slider (`assets/patches/effort-slider.jsfrag` + `metrics-preload.jsfrag` + `model-icons.cjs`)**: Wire the committed React Fiber tree (`__reactFiber$*` → `layout` → `group` → `provider` → `owner` → `root`) with `effortIndex`, `selectedModel`, and `model-selector-effort-option`. Use identical viewport dimensions (`400×416 @ 2x`) for paired High/Max comparison shots, and wait `>= 1050ms` on Max (`xhigh`) so the `960ms` aurora reveal transition completes.
- **Fast mode (`internal/models/fast-mode.js` + `model-icons.cjs`)**: Replace `__REGRAVITY_LOCALE__` and `COMPOSER_MODEL_READER_PLACEHOLDER`, then dispatch `pointerenter` on `[data-regravity-fast]` to show the native `popover="manual"` tooltip.
- **Orchestrator settings**: Pull exact localized copy from `assets/locales/zh-CN.json` and embed real vendor icons from `model-icons.cjs`.

## 3. Visually Inspect Every Rendered PNG Before Encoding

Visually inspect each rendered PNG before encoding to WebP. Check the following items.
- Zero text clipping, overflow, missing icons, or un-interpolated placeholders (`${...}`).
- Privacy mask is active wherever accounts, endpoints, or IPs appear.
- Paired screenshots share matching heights/alignment and consistent version numbers (`VERSION` & verified Antigravity build).

## 4. Encode WebP, Clean Obsolete Assets & Sync All 19 READMEs

1. Encode each verified PNG with `ffmpeg`:
   ```powershell
   ffmpeg -y -loglevel error -i <in.png> -c:v libwebp -quality 90 -compression_level 6 docs/images/<name>.webp
   ```
2. Check references across all guides before retiring an image. Use the Recycle Bin for obsolete files.
3. If paths, captions or alt text change, update `README.md` and all 18 `docs/i18n/README.*.md` together using LF line endings.
   - Keep `width` percentages balanced for side-by-side pairs.
   - Update localized `alt` text and `<sub>` captions to match the new visuals and Antigravity version.
   - Prefer inline presentation over `<details>` for primary, well-aligned screenshots.
4. Open the encoded WebP files and inspect the changed images at their guide display size.

## 5. Verify Before Committing

```powershell
node scripts/check-guides.cjs
git diff --check
```

Check the intended image and caption changes in `git status`. For accompanying UI code changes, also follow the [UI verification steps](../design-injected-ui/SKILL.md).
