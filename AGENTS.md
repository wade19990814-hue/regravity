# Regravity

Regravity is a portable Windows tool and cross-platform Antigravity plugin for session metrics/quotas, thinking-effort slider, floating HUD, in-chat pins, session/usage views, Google/ChatGPT account switching, external models/routing, and 18 UI languages. Users can close `regravity.exe` after applying settings.

> **Design & workflow canon**: Read [`docs/design-principles.md`](docs/design-principles.md) before any product or UI change, and follow `.agents/skills/design-injected-ui/SKILL.md` (which holds overlay Windows/DOM rules).

## Code map

- `main.go` → `internal/app`: GUI (Wails setup window), CLI (`--help`, `doctor` JSON), and `-tags cli`; both call `internal/core`.
- `internal/core`: detects installs, reads `resources/app.asar`, builds fragments from `assets/locales` + `assets/patches`, and swaps archives atomically. `status` inspects the archive directly.
- `internal/models/bundle.go`: packs `internal/models/runtime` into `dist/lsDefaults.js` (`desktop.cjs`) and edits `dist/languageServer.js` (`dist/utils.js` untouched); single-match anchors fail loudly on client drift. Provider state lives in `%LOCALAPPDATA%\Regravity\models\<install hash>` (`control.json` holds loopback port/key).
- `internal/sessions`, `internal/usage`, `internal/agdata`: read Antigravity local conversation/SQLite data (read-only). `internal/netcheck` probes connectivity; `internal/selfupdate` verifies updates.
- `plugins/regravity`: cross-platform Antigravity 2.39+ zero-patch plugin (4-tab MCP App, lazy `regravity` skill/tools, `PreInvocation`/`PreToolUse` hooks).

## Where to make changes

- **Setup window**: static files in `frontend/dist` (`index.html`, `app.js`, `accounts.js`, `sessions.js`, `usage.js`, `netcheck.js`, `style.css`); no bundler. Commit regenerated `frontend/wailsjs` bindings when exported `App` methods change.
- **Setup & diagnostic labels**: Simplified Chinese in markup/code with English in `data-en`; add every new label to `frontend/dist/setup-locales.js` keyed by English text. Provider errors/prompts go in `frontend/dist/provider-diagnostics.js` (all 19 languages, checked by `diagnostics.test.cjs`).
- **Antigravity translations & patch labels**: `assets/locales/<code>.json` (validated by `locale.schema.json`), `assets/patches/*-labels.json`, slider fragment, and `internal/models/fast-mode.js`. Plain `go build`/`go test` embed JSON directly; `build.ps1` packs `build/generated/locales.zip` with `-tags packedlocales`.
- **Plugin parity invariants**: keep `plugins/regravity/scripts/{rehydrate,safety_guard}.cjs` byte-identical to `internal/core/{rehydrate,safety_guard}_hook.cjs`, `plugins/regravity/server/shared-ui.js` byte-identical to `frontend/dist/shared-ui.js`, and `plugins/regravity/assets/logo.svg` byte-identical to `build/appicon.svg` (`TestStandaloneRegravityPluginBundle`). `PreToolUse` allow paths must emit `{"decision":"allow"}`, never `{}`. Preserve `internal/models/runtime/vendor/LICENSE`.
- **No-bundler JS safety**: execute every new frontend branch (non-null, error, local-edit) in `internal/core/testdata/setup-layout.js` or `setup-language.js` with `window.go.app.App` stubs, and wrap `setOperatingState(true, ...)` in `try { ... } finally { setOperatingState(false); }`.

## Invariants

- **Apply & restore**: scope shutdown and archive writes to the selected installation; preserve clean backup, install lock, archive validation, atomic swap, and Recycle Bin pruning of `app.asar.bak-*` beyond the newest 3. Forced shutdown stays explicit.
- **Detection & independence**: detection fills only an unset path and never overrides user selection; late Wails attach must finish init via **Detect again** and reach `UpdateWindowReady`. Translation, overlays, and providers apply independently (including over stock English). Never mutate user input or conversation content; read SQLite read-only.
- **Companion plugin (`internal/core/companion_plugin.go`)**: opt-in under `~/.gemini/config/plugins/regravity`; status reads are read-only unless `autoUpdate` is enabled; track hashes in `.regravity-managed.json` (ignoring `hooks.json` `enabled` toggles); never silently overwrite user-edited/unmanaged files; Recycle Bin first.
- **Host & runtime**: exact anchors in `internal/models/bundle.go` + dynamic Orchestrator matching in `server.cjs` (`findExecutorEntry`). Edit only the runtime copy of `languageServer.js`.
- **Accounts, models & routing**: Google add/switch saves active account via user-scoped DPAPI and confirms only after the new process verifies native auth + identity. ChatGPT switches apply live; route pending tool results to the originating account; keep pending state separate from applied. Routing (`fallback.cjs`, `smart-routing.cjs`, `bridge.cjs`) decouples pre-output `402/429/5xx` failover from subtask (`research`/`auxiliary`) routing: `auxiliary` skips the main chain, `research` falls back to original main model first, never splice after streaming starts, and collapse identical consecutive activity rows to `×N`. Thought notices (`fallbackNoticeChunk`) end with `\n\n` and suppress repeats on `cooldown-skip` pure `functionResponse` continuations while keeping initial failover, fresh turns, and cascades. Update `safeEvent` in `internal/app/diagnostics.go` for new `events.jsonl` types without exposing models or credentials; omit credentials from logs and use **Hide account details** for screenshots. Model icons use `iconDetails: { uri, darkUri }` in `model-icons.cjs` with explicit hex.
- **Self-update**: verify against `SHA256SUMS.txt`, require `--version` to output `regravity <version>`, swap with backup, and roll back if `UpdateWindowReady` misses 30s.
- **Optimization bar**: profile real bottlenecks first (pack release assets with `-tags packedlocales -trimpath`; use `statCache` in `internal/sessions`) and report before/after metrics.
- **Pins & speedtest parity**: keep `injectMode` (`off`/`once`/`always`) and sibling `.lock` serialization for `session-bookmarks.json`/`notes.json` synced across Go (`internal/sessions`), Electron (`pins-main`/`pins-preload`), plugin (`mcp.mjs`), and hooks (`rehydrate_hook.cjs` / `rehydrate.cjs`). In `speedtest.go` & `netcheck.mjs`, reset idle transports/agents on failed cold TLS pings over TUN/Fake-IP, never bail after 2 cold fails, and keep download/upload unblocked on latency errors.

## Development loop

- `.\scripts\check.ps1` (~15s): guides, setup-locales, LF, `gofmt`, `go vet`, `node --check`, provider + Go tests; add `-Browser` (~30s) before committing.
- Focused runs: `go test ./internal/<pkg>`; `go test -tags browser ./internal/core -run '<Name>'`; `node --test internal/models/test/*.test.cjs`. HUD changes need `TestFloatingHudNode` + `TestFloatingHudInBrowser`.
- Official round trips: set `ANTIGRAVITY_ASAR` + `ANTIGRAVITY_TEST_SERVER`; run `TestAccountModelsRoundTrip` + `TestApplySwitchAndRestore/official` first (`.agents/skills/adapt-antigravity-version/SKILL.md`).
- LF line endings everywhere (`.gitattributes`); never commit CRLF.
- Real Windows behavior (DPI, focus, pointer): with user authorization to restart, run `.\scripts\live-smoke.ps1`. Spawn headless Chrome asynchronously with an isolated `--user-data-dir`.

## Release & documentation

- Release after `check.ps1 -Browser` + `live-smoke.ps1` pass; fold same-day fixes into one release. Update `VERSION`, write bilingual notes, run `pwsh -File scripts/release.ps1 -NotesPath <path>`, commit `VERSION` + `wails.json` as `Release v<VERSION>`, and run `pwsh -File scripts/publish.ps1` when requested.
- `README.md` is English default; sync `docs/i18n/` and preserve all three disclaimers (affiliation, trademarks, scope of use). Bump verified version via `pwsh -File scripts/bump-verified-version.ps1 -To <x.y.z>`.
- **Doc screenshots**: render and inspect setup/overlay screenshots in headless Chrome (`.agents/skills/render-doc-screenshots/SKILL.md`); never ask users to capture UI.
- **Review & delivery**: fix scoped findings and verify in the same task; bring product decisions to the user.
