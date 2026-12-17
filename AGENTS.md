# Regravity

Regravity is a portable Windows tool and cross-platform Antigravity plugin that makes Google Antigravity better to use and under user control: session metrics and quotas, thinking-effort slider, floating HUD, in-chat message pins, session/usage views, Google/ChatGPT account switching, external models with model routing, and 18 UI languages. Users can close `regravity.exe` after applying settings.

> **Design & workflow canon**: Read [`docs/design-principles.md`](docs/design-principles.md) before any product or UI change, and follow `.agents/skills/design-injected-ui/SKILL.md` (which also holds overlay-specific Windows/DOM non-negotiables).

## Code map

- `main.go` → `internal/app`: no args opens the Wails setup window; `--help` lists CLI commands; `doctor` prints redacted diagnostics as JSON; `-tags cli` drops the window. Both entry points call `internal/core`.
- `internal/core`: detects installations, reads `resources/app.asar`, builds patch fragments from `assets/locales` and `assets/patches`, and writes patched archives via staged atomic replacement. `status` inspects the archive directly.
- `internal/models/bundle.go`: packs `internal/models/runtime` into `dist/lsDefaults.js` (entry `desktop.cjs`) and edits `dist/languageServer.js` (`dist/utils.js` untouched). Every edit anchor must match once so changed clients fail loudly. Provider state lives in `%LOCALAPPDATA%\Regravity\models\<install hash>` (`control.json` holds the loopback port/key).
- `internal/sessions`, `internal/usage`, `internal/agdata`: read Antigravity's local conversation/SQLite data (read-only) for Sessions and Session usage views. `internal/netcheck` runs connectivity probes. `internal/selfupdate` handles verified release updates.
- `plugins/regravity`: cross-platform (Windows/macOS/Linux) Antigravity 2.39+ zero-patch plugin bundling the 4-tab MCP App, lazy `regravity` skill/tools, and `PreInvocation`/`PreToolUse` hooks.

## Where to make changes

- **Setup window**: static files in `frontend/dist` (`index.html`, `app.js`, `accounts.js`, `sessions.js`, `usage.js`, `netcheck.js`, `style.css`); no bundler. Commit regenerated `frontend/wailsjs` bindings when exported `App` methods change.
- **Setup & diagnostic labels**: Simplified Chinese in markup/code with English in `data-en`; add every new label to `frontend/dist/setup-locales.js` keyed by English text. Provider errors/prompts go in `frontend/dist/provider-diagnostics.js` (all 19 languages, checked by `diagnostics.test.cjs`).
- **Antigravity translations & patch labels**: `assets/locales/<code>.json` (validated by `locale.schema.json`), `assets/patches/*-labels.json`, slider fragment, and `internal/models/fast-mode.js`. Plain `go build`/`go test` embed JSON directly; `build.ps1` packs `build/generated/locales.zip` with `-tags packedlocales`.
- **Plugin parity invariants**: keep `plugins/regravity/scripts/{rehydrate,safety_guard}.cjs` byte-identical to `internal/core/{rehydrate,safety_guard}_hook.cjs`, `plugins/regravity/server/shared-ui.js` byte-identical to `frontend/dist/shared-ui.js`, and `plugins/regravity/assets/logo.svg` byte-identical to `build/appicon.svg` (`TestStandaloneRegravityPluginBundle`). `PreToolUse` allow paths must emit `{"decision":"allow"}`, never `{}`. Preserve `internal/models/runtime/vendor/LICENSE`.
- **No-bundler JS safety**: `node --check` misses undefined identifiers. For every new frontend branch (non-null, error, local-edit), add `window.go.app.App` stubs and assertions in `internal/core/testdata/setup-layout.js` or `setup-language.js`, and wrap `setOperatingState(true, ...)` in `try { ... } finally { setOperatingState(false); }`.

## Invariants

- **Apply & restore**: scope shutdown and archive writes to the selected installation; preserve clean backup, install lock, archive validation, atomic swap, and Recycle Bin pruning of `app.asar.bak-*` beyond the newest 3. Forced shutdown stays explicit.
- **Detection & independence**: detection fills only an unset path and never overrides user selection; late Wails attach must finish init via **Detect again** and reach `UpdateWindowReady`. Translation, overlays, and providers apply independently (including over stock English). Never mutate user input or conversation content; read SQLite read-only.
- **Companion plugin manager (`internal/core/companion_plugin.go`)**: strictly opt-in under `~/.gemini/config/plugins/regravity`; status reads are read-only unless `autoUpdate` is enabled; track hashes in `.regravity-managed.json` (ignoring `hooks.json` `enabled` toggles); never silently overwrite user-edited/unmanaged files; Recycle Bin first.
- **Host & runtime**: exact anchors in `internal/models/bundle.go` + dynamic Orchestrator matching in `server.cjs` (`findExecutorEntry`). Keep language-server edits on the runtime copy.
- **Accounts, models & routing**: Google add/switch saves active account, uses user-scoped DPAPI, and confirms success only after the new process verifies native auth + identity. ChatGPT switches apply without restart; route pending tool results to the originating account. Keep pending switches/selections separate from applied state. Model routing (`fallback.cjs`, `smart-routing.cjs`, `bridge.cjs`) decouples main-chat pre-output `402/429/5xx` failover from subtask (`research`/`auxiliary`) routing: `auxiliary` never enters the main fallback chain; `research` falls back to original main model first; never splice after output starts streaming; collapse consecutive identical activity rows into `×N`. Injected thought notices (`fallbackNoticeChunk`) must end with `\n\n` (host renders thoughts as Markdown) and suppress repeats on `cooldown-skip` pure `functionResponse` continuations while keeping notices on initial failover, fresh user turns, and cascades. Local `events.jsonl` distinguishes `fallback` vs `cooldown-skip` with redacted `from`/`reason`; whenever adding a runtime event type, update `safeEvent` in `internal/app/diagnostics.go` without projecting model names or credentials into external reports. Keep credentials out of logs and use **Hide account details** for screenshots. Model icons use `iconDetails: { uri, darkUri }` in `model-icons.cjs` with explicit hex colors.
- **Self-update**: verify against `SHA256SUMS.txt`, require `--version` to output `regravity <version>`, swap with backup, and roll back if `UpdateWindowReady` does not fire within 30s.
- **Measurable optimization bar**: When optimizing size, speed, or UI, profile real asset/runtime bottlenecks first (keep production `frontend/dist`, `assets/patches`, and `plugins/regravity` packed under `-tags packedlocales` with `-trimpath`; cache per-session filesystem stats in `internal/sessions` instead of uncached recursive `WalkDir`) and report concrete before/after metrics—never substitute "explaining why it's hard" for delivery.
- **Pins & speedtest parity**: Keep `injectMode` (`off`/`once`/`always`) synchronized across Go (`internal/sessions`), Electron (`pins-main`/`pins-preload`), plugin (`mcp.mjs`), and `PreInvocation` hooks (`rehydrate_hook.cjs` / `rehydrate.cjs`, which atomically reset `once` to `off`). In `internal/netcheck/speedtest.go` and `plugins/regravity/server/netcheck.mjs`, reset idle transports/agents on failed cold TLS pings over TUN/Fake-IP, never bail after only 2 cold fails, and never let latency stage errors block download/upload in `app.html`.

## Development loop

- `.\scripts\check.ps1` (~15s): guides, setup-locales + repo-wide LF, `gofmt`, `go vet`, `node --check`, provider tests, Go tests. Add `-Browser` (~30s, CI mode) before every commit.
- Focused runs: `go test ./internal/<pkg>`; `go test -tags browser ./internal/core -run '<TestName>'`; `node --test internal/models/test/*.test.cjs`. HUD changes need both `TestFloatingHudNode` and `TestFloatingHudInBrowser`.
- Official round trips: set `ANTIGRAVITY_ASAR` and `ANTIGRAVITY_TEST_SERVER`; run `TestAccountModelsRoundTrip` and `TestApplySwitchAndRestore/official` first when adapting to a new build (see `.agents/skills/adapt-antigravity-version/SKILL.md`).
- LF line endings everywhere (`.gitattributes`); never commit CRLF.
- Real Windows behavior (DPI, window focus, pointer): when user authorizes restart, run `.\scripts\live-smoke.ps1`. Spawn headless Chrome asynchronously with an isolated `--user-data-dir`.

## Release & documentation

- Release only after `check.ps1 -Browser` and `live-smoke.ps1` pass; fold same-day fixes into one release. Update `VERSION`, write bilingual notes, run `pwsh -File scripts/release.ps1 -NotesPath <path>`, then commit `VERSION` + `wails.json` as `Release v<VERSION>` and run `pwsh -File scripts/publish.ps1` when publishing is requested.
- `README.md` is the English default; keep `docs/i18n/` in sync. Bump verified client version with `pwsh -File scripts/bump-verified-version.ps1 -To <x.y.z>`. Always preserve the three disclaimer clauses (affiliation, trademarks, scope of use).
- **Documentation screenshots**: Render, visually inspect, and encode all setup-window and client-overlay screenshots yourself in headless Chrome (see `.agents/skills/render-doc-screenshots/SKILL.md`); never ask the user to manually capture or crop UI screenshots.
- Review & delivery: when asked to review and deliver, fix scoped findings and verify in the same task; bring product decisions to the user.
