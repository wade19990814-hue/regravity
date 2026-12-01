# Regravity

Regravity is a portable Windows tool for Google Antigravity. It provides interface translations, session metrics and quotas, a thinking-effort slider, Google account switching, and chat models from ChatGPT subscriptions and custom OpenAI-compatible services. Users can close Regravity after applying their settings.

## How the parts fit together

- `main.go` hands control to `internal/app`. With no arguments the executable opens the Wails setup window. See `regravity --help` for the CLI command list. `doctor` prints redacted diagnostics as JSON. Builds with the `cli` tag drop the window. Both entry points call `internal/core`.
- `internal/core` finds installations and reads `resources/app.asar`. It builds patch fragments from `assets/locales` and `assets/patches` and writes the patched archive through a staged file transaction. `status` reports the language and features found in the archive, not the values recorded at apply time.
- `internal/models/bundle.go` packs `internal/models/runtime` into `dist/lsDefaults.js`, with `desktop.cjs` as the entry point. It also edits `dist/languageServer.js` and `dist/utils.js`. Each edit anchor must match exactly once, so a changed client fails loudly. The local bridge serves the selected ChatGPT and custom models and forwards other supported requests to Google. On Windows the Orchestrator executor uses a prepared language server copy when enabled. Otherwise the original language server is used. WSL uses the original language server.
- Provider state for each installation lives in `%LOCALAPPDATA%\Regravity\models\<install hash>`. The setup window reaches the running runtime through the loopback port and key in that folder's `control.json`. When Antigravity is closed or the file is missing, provider actions report the runtime as offline.
- `internal/selfupdate` finds Regravity releases, verifies downloads, and replaces the executable. The Wails bindings in `internal/app/app_update.go` and the setup UI drive this flow.

## Where to make changes

- The setup window uses the static `index.html`, `app.js`, `accounts.js` (provider controls) and `style.css` in `frontend/dist`. No npm step is needed. `wails build` regenerates `frontend/wailsjs`. Commit those bindings when exported `App` methods change.
- Setup-window labels are written in Simplified Chinese in markup and code, with English in `data-en` or the English key. Add each new label to every other setup language in `frontend/dist/setup-locales.js`, keyed by the English text. `TestSetupLanguageInBrowser` checks the provider controls.
- Add provider errors and prompts to `frontend/dist/provider-diagnostics.js` under a stable message key. The setup window renders the message in its selected language, chat and native dialogs use the applied Antigravity language, and the sign-in callback page uses the browser language. Supply all 19 translations with matching named parameters. `internal/models/test/diagnostics.test.cjs` checks coverage and parameters.
- Antigravity translations live in `assets/locales/<code>.json`, validated by `locale.schema.json`. Use `text` for exact strings, `patterns` for strings with runtime values, `inlineMessages` around preserved DOM nodes, and `menu` and `dialogs` for native UI. Labels for injected features live in `assets/patches/metrics-labels.json`, the slider fragment and `internal/models/fast-mode.js`. Update the strings for the interface being changed. Add languages when requested.
- Plain `go build` and `go test` embed the JSON dictionaries directly. `build.ps1` packs them into `build/generated/locales.zip` and builds with the `packedlocales` tag.
- Preserve `internal/models/runtime/vendor/LICENSE` when changing vendored adapters.

## Applying and restoring settings

- Scope shutdown and archive writes to the selected installation. Preserve the clean backup, installation lock, archive checks, and atomic replacement used by apply and restore. Keep forced shutdown an explicit choice.
- Let automatic detection fill an unset installation path. If detection finishes after the user selects another installation, preserve that selection in Go and in the GUI. If the Wails backend attaches late, **Detect again** must finish window initialization, including the updater readiness signal.
- Translation, metrics, the slider, and providers can be applied independently, including with the original English UI. Translate only UI text reached by the patch. Preserve user input and conversation content. Read session metrics from the local database in read-only mode inside Antigravity.
- Providers and models are pinned to a verified Windows x64 Antigravity archive and language server. When adapting this feature to a new client, verify both binaries against the hashes in `internal/models/bundle.go` and exercise apply and restore on copies. Keep language-server modifications on the runtime copy.

## Providers and models

- Adding a Google account saves the active signed-in account, clears the native shared credential store and fallback file, and restarts the selected Antigravity App into its native sign-in screen; after Antigravity confirms the new sign-in, Regravity automatically saves the account.
- Windows Google account switching updates the native shared login and restarts the selected Antigravity App. Preserve projects, conversations, and workspace settings. Store saved authorizations and switch recovery data with user-scoped DPAPI. Confirm the account through the new process’s native authorization and identity before reporting success. Switching ChatGPT accounts takes effect after confirmation without a restart. Route pending tool results back to the account that initiated the call.
- ChatGPT and each custom service have independent switches. A new custom service starts disabled. Keep pending switch and model selections separate from the applied state so users can cancel or apply them together. Disabling a service retains its configuration and selections. Once applied, users can switch among selected models in chat.
- Custom services default to Chat Completions and can use Responses. Preserve model discovery and manual model IDs. For subscription models, an incomplete catalogue must preserve saved reasoning levels. An explicitly empty list clears them. Fast mode is separate from reasoning effort and is saved per account and model. Orchestrator execution has separate opt-ins for ChatGPT subscription models and custom service models.
- Keep credentials in encrypted storage and out of logs. Use **Hide account details** for provider screenshots and check the visible content for personal paths, account names, and service URLs before publishing.

## Self-update

- The updater checks the download against `SHA256SUMS.txt`. It then runs the staged executable with `--version` and expects exactly `regravity <version>`. Next it swaps the executables, keeping a backup, and waits up to 30 seconds for the new window to signal readiness. Otherwise it restores the previous executable.
- Keep the `--version` output format. Make sure every startup path reaches `UpdateWindowReady`, including a late backend attach.

## Build and verification

- `.\scripts\check.ps1` runs the default Go and provider suites. Add `-Browser` to include and require the browser suite. GitHub Actions uses this mode on Windows for pushes to `main` and pull requests with non-Markdown changes, and for manual runs. A newer run on the same ref cancels the previous one.
- Build the portable GUI on Windows with `.\build.ps1 -Target gui`. The script reads `VERSION`, syncs `productVersion` in `wails.json`, packs the dictionaries, embeds the icon and version resources, and writes `build/bin/regravity.exe`. It fails if the file version differs from `VERSION`. The default `all` target also writes the console build to `bin/regravity.exe`.
- For focused checks, run Go tests in the affected packages. Use `go test -tags browser ./internal/core -run '<test name>'` for a specific browser test. Set `ANTIGRAVITY_TEST_BROWSER` to a Chrome, Edge, or Chromium executable if automatic detection cannot find one. The metrics database test needs Node.js with `node:sqlite`.
- For provider runtime changes, run `node --test internal/models/test/*.test.cjs` from the repository root. These tests cover discovery, account switching, chat, and tool calls with fixtures.
- For an official archive round trip, set `ANTIGRAVITY_ASAR` to a clean official archive. For the provider round trip, also set `ANTIGRAVITY_TEST_SERVER` to the matching `resources/bin/language_server.exe`. Run the Go suite with those variables set. The tests work on temporary copies and skip the corresponding cases when the fixtures are absent.
- Use fixture and copy-based checks before interrupting the user's Antigravity session. When the user authorizes a normal restart for live verification, carry through reapply, relaunch and status checks. Verify the installed archive with `status` and check the recorded tool version in `resources/regravity-state.json` separately from the Regravity EXE version.
- `scripts/audit-ui.ps1` collects candidate UI strings from an installed client when adapting translations to a new version.

## Review and delivery

- When asked to review and deliver changes, fix findings that have a clear, scoped correction and verify the fix in the same task. Bring findings to the user when resolution needs a product decision or expands the scope. For a review-only request, report the findings.
- When a commit, push, or release is authorized, carry the authorized action through final verification. At commit time, check the pending changes as a set and include related code, tests, and documentation within the requested scope. Reuse verification results that still apply to the reviewed tree.

## Project documentation

- `README.md` is the default English guide. Start with what the tool does, where to download it, and how to apply and restore settings. Keep affected language guides in `docs/i18n/` in sync. State the verified client version near the download and put missing-runtime help under troubleshooting.
- Write steps in the guide’s language. When the setup tool uses a different language, describe the control by its action or location and give the original label beside the screenshot if needed. Display compact screenshots and short command or build sections inline.
- When shortening a guide, preserve its three disclaimer clauses on affiliation, trademark ownership, and scope of use.
- The GitHub About description should identify the app, platform, and main uses in one short sentence.
- `docs/external-models-research.zh-CN.md`, `docs/translation-audit-2.32.1.md` and `docs/translation-semantic-review-2.35.2/` are dated records of earlier investigations. Check the current code before relying on them, and do not update them for new releases.
- For a release, review the commits since the previous tag, choose the version, update `VERSION`, and write concise Chinese and English notes covering user-visible changes and upgrade steps. Run `pwsh -File scripts/release.ps1 -NotesPath <path>` once to prepare the three assets under `build/generated/release-v<VERSION>`. It runs `check.ps1 -Release`, which requires the browser and official archive round trips and uses the standard Antigravity installation's clean backup and language server when the fixture environment variables are unset. The build synchronizes `wails.json` with `VERSION`.
- When the user asks to publish a release, commit the version files and push `main` and the annotated release tag together. Create a GitHub draft with the staged `RELEASE_NOTES.md` as both its description and an attachment. Upload `regravity.exe` and `SHA256SUMS.txt`, compare all three uploaded SHA-256 values with the local files, then publish and verify the latest release. Resume an interrupted upload from the staged files for the same release commit. The updater uses the release page and its assets when the GitHub API rate-limits requests.
