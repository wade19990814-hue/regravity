# Engineering reference

Use the sections that apply to your change. Commands and review policy live in [AGENTS.md](../AGENTS.md). Paths below are relative to the repository root.

## Code map

- `main.go` → `internal/app`: GUI (Wails setup window), CLI (`--help`, `doctor` JSON), and `-tags cli`; both call `internal/core`.
- `internal/core`: detects installs, reads `resources/app.asar`, builds fragments from `assets/locales` + `assets/patches`, and swaps archives atomically. `status` inspects the archive directly.
- `internal/models/bundle.go`: packs `internal/models/runtime` into `dist/lsDefaults.js` (`desktop.cjs`) and edits `dist/languageServer.js` (`dist/utils.js` untouched); single-match anchors fail loudly on client drift. Provider state lives in `%LOCALAPPDATA%\Regravity\models\<install hash>` (`control.json` holds loopback port/key).
- `internal/sessions`, `internal/usage`, `internal/agdata`: read Antigravity local conversation/SQLite data (read-only). `internal/netcheck` probes connectivity; `internal/selfupdate` verifies updates.
- `plugins/regravity`: cross-platform Antigravity 2.39+ zero-patch plugin (5-tab MCP App, lazy `regravity` skill/tools, `PreInvocation`/`PreToolUse` hooks).
  - `plugins/regravity/server/external-sessions.mjs` reads local sessions from other coding tools. `plugins/regravity/server/trash.mjs` moves files to the OS Trash for session cleanup.

## Where to make changes

- **Setup window**: static files in `frontend/dist` (`index.html`, `app.js`, `accounts.js`, `sessions.js`, `usage.js`, `netcheck.js`, `style.css`); no bundler. Commit regenerated `frontend/wailsjs` bindings when exported `App` methods change.
- **Setup & diagnostic labels**: Simplified Chinese in markup/code with English in `data-en`; add every new label to `frontend/dist/setup-locales.js` keyed by English text. Provider errors/prompts go in `frontend/dist/provider-diagnostics.js` (all 19 languages, checked by `diagnostics.test.cjs`).
- **Antigravity translations & patch labels**: `assets/locales/<code>.json` (validated by `locale.schema.json`), `assets/patches/*-labels.json`, slider fragment, and `internal/models/fast-mode.js`. Plain `go build`/`go test` embed JSON directly; `build.ps1` packs `build/generated/locales.zip` with `-tags packedlocales`.
- **Plugin parity invariants**: keep `plugins/regravity/scripts/{rehydrate,safety_guard}.cjs` byte-identical to `internal/core/{rehydrate,safety_guard}_hook.cjs`, `plugins/regravity/server/shared-ui.js` byte-identical to `frontend/dist/shared-ui.js`, and `plugins/regravity/assets/logo.svg` byte-identical to `build/appicon.svg` (`TestStandaloneRegravityPluginBundle`). For shared changes in `internal/{sessions,usage,netcheck}` or `plugins/regravity/server/{mcp,netcheck}.mjs`, check the counterpart. Keep shared assertions in `plugin_contract_test.go`. `PreToolUse` allow paths must emit `{"decision":"allow"}`, never `{}`. Preserve `internal/models/runtime/vendor/LICENSE`.
- **No-bundler JS safety**: exercise changed interactions in the closest existing browser fixture when static inspection cannot establish behavior. Follow [the verification policy](../AGENTS.md#verification). Wrap `setOperatingState(true, ...)` in `try { ... } finally { setOperatingState(false); }`.

## Installation and recovery

- **Apply & restore**: scope shutdown and archive writes to the selected installation; preserve clean backup, install lock, archive validation, atomic swap, and Recycle Bin pruning of `app.asar.bak-*` beyond the newest 3. Forced shutdown stays explicit.
- **Host caches**: When disabling `AccountModels` or restoring official English, prune only the selected installation's `models/<hash>/runtime-dynamic/` directory and preserve adjacent credentials and configuration. Remove `google-quota-cache-v1.json` only after successfully writing `google-quota-cache-v2.json`.
- **WebView2**: `RunGUI` adds `--disable-component-update` to `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS` if absent. Preserve existing arguments and `WebviewUserDataPath`.
- **Test isolation**: Use temporary directories in `TestMain` to keep tests out of the host profile. In `internal/core`, redirect `userStateMirrorRoot` and `userModelsRoot`. In `internal/app`, redirect `LOCALAPPDATA` and `XDG_CACHE_HOME`.
- **Detection & independence**: detection fills only an unset path and never overrides user selection; late Wails attach must finish init via **Detect again** and reach `UpdateWindowReady`. Translation, overlays, and providers apply independently (including over stock English). Never mutate user input or conversation content; read SQLite read-only.
- **Self-update**: verify against `SHA256SUMS.txt`, require `--version` to output `regravity <version>`, swap with backup, and roll back if `UpdateWindowReady` misses 30s.
- **Companion plugin (`internal/core/companion_plugin.go`)**: opt-in under `~/.gemini/config/plugins/regravity`; status reads are read-only, while startup refresh auto-syncs unmodified files for managed installs (including legacy manifests) and leaves unmanaged installs or local edits untouched; track hashes in `.regravity-managed.json` (ignoring `hooks.json` `enabled` toggles); never silently overwrite user-edited/unmanaged files; Recycle Bin first.
- **Control removals & compatibility shims**: removing a persisted UI toggle must migrate or resolve existing non-default disk state so upgraded users are never stranded without a control. Annotate transitional migration shims with `// @compat(since: vX.Y, retire-after: ...)` for periodic cleanup.

## Accounts and model routing

- **Native compatibility**. Keep the official endpoint when no bridge is needed. After authenticating the language server, preserve original request bytes unless an explicit routing or tool-state change requires rewriting. Never impose a provider's payload, token or timeout limits on native calls. Preserve upstream status, error body and retry headers when routing is exhausted. Keep socket ownership, destination and route checks in place. Use synthetic data for regressions and never log request bodies.

- **Host & runtime**: exact anchors in `internal/models/bundle.go` + dynamic Orchestrator matching in `server.cjs` (`findExecutorEntry`). Edit only the runtime copy of `languageServer.js`. External catalogue entries in `native-models.cjs` use `API_PROVIDER_INTERNAL` (not `API_PROVIDER_GOOGLE_GEMINI`) so `utils.GetCheckpointConfig` does not cap context at 256k; keep `DEFAULT_CONTEXT_TOKENS` conservative (256k) when subscription metadata omits `context_window`, and re-check `ccpa.BuildMediaCapabilities` if `supportsImages` is ever enabled.
- **Google**: Google add/switch saves active account via user-scoped DPAPI and confirms only after the new process verifies native auth + identity.
- **ChatGPT** switches apply live; route pending tool results to the originating account; keep pending state separate from applied.
- **Routing** (`fallback.cjs`, `smart-routing.cjs`, `bridge.cjs`) decouples pre-output `402/429/5xx` failover from subtask (`research`/`auxiliary`) routing: `auxiliary` skips the main chain, `research` falls back to original main model first, never splice after streaming starts, and collapse identical consecutive activity rows to `×N`.
- **Thought notices** (`fallbackNoticeChunk`) end with `\n\n` and suppress repeats on `cooldown-skip` pure `functionResponse` continuations while keeping initial failover, fresh turns, and cascades.
- **Diagnostics**. Update `safeEvent` in `internal/app/diagnostics.go` for new `events.jsonl` types without exposing models or credentials; omit credentials from logs and use **Hide account details** for screenshots.
- **Model icons** use `iconDetails: { uri, darkUri }` in `model-icons.cjs` with explicit hex.

## Shared storage and network behavior

- **Pins and notes**: keep `injectMode` (`off`/`once`/`always`) and sibling `.lock` serialization (`rename`-before-`unlink` stale reclamation; retry immediately only on success or `ENOENT`) for `session-bookmarks.json`/`notes.json` synced across Go (`internal/sessions`), Electron (`pins-main`/`pins-preload`), plugin (`mcp.mjs`), and hooks (`rehydrate_hook.cjs`/`rehydrate.cjs`).
- In `mcp.mjs`, release synchronous `withFileLock` callbacks before yielding to avoid microtask self-contention on back-to-back `readline` RPCs.
- Keep `rehydrate_hook.cjs`/`rehydrate.cjs` state writes atomic (`renameSync` retries, never non-atomic `writeFileSync` fallback).
- **Response model IDs**. Prefer the same generation’s own `responseModelFull` (field 22), then `responseModel` (19). Preserve the full path. A missing ID stays unknown, even if an earlier turn or the selected model has a name. External adapters forward only provider-reported IDs in `modelVersion`. These identifiers cannot verify backend weights or prove routing or degradation from a suffix.
- **Usage**. Keep `mcp.mjs` usage scanning aligned with `internal/usage` (field-7 message ID hashing, `exactTurns` chronological global dedup, cache schema bump on format changes, and never cache 0-token entries on SQLite errors or missing `node:sqlite`).
- **Speed tests & probe limits**. In `speedtest.go` & `netcheck.mjs`, reset idle transports/agents on failed cold TLS pings over TUN/Fake-IP, never bail after 2 cold fails, and keep download/upload unblocked on latency errors. Scope oversized response body/timeout relaxations to the specific target (e.g., Gemini HTML) instead of raising shared probe limits globally.

## Performance changes

Profile real bottlenecks first (pack release assets with `-tags packedlocales -trimpath`; use `statCache` in `internal/sessions`) and report before/after metrics.
