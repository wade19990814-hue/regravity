# Regravity

Regravity is a portable Windows tool for Google Antigravity. It provides interface translations, session metrics and quotas, a thinking-effort slider, Google account switching, and chat models from ChatGPT subscriptions and custom OpenAI-compatible services. Users can close Regravity after applying their settings.

## Where to make changes

- The Wails GUI and the CLI live in `internal/app`. Both call `internal/core` for installation detection, status, apply, and restore. The setup window uses the static HTML, CSS, and JavaScript in `frontend/dist` directly. Edit provider controls in `accounts.js` there. The GUI build needs no npm step.
- Antigravity translation dictionaries live in `assets/locales`, and its UI patch fragments in `assets/patches`. Regravity's own setup-window translations live in `frontend/dist`. Update the strings for the interface being changed. Add languages when requested.
- `internal/models` bundles the provider runtime that executes inside Antigravity. Its CommonJS entry point is `internal/models/runtime/desktop.cjs`. Preserve the bundled license when changing vendored adapters.
- `internal/selfupdate` handles Regravity release discovery, download verification, and executable replacement. The Wails bindings and setup UI drive this flow.

## Applying and restoring settings

- Scope shutdown and archive writes to the selected installation. Preserve the clean backup, installation lock, archive checks, and atomic replacement used by apply and restore. Keep forced shutdown an explicit choice.
- Let automatic detection fill an unset installation path. If detection finishes after the user selects another installation, preserve that selection in Go and in the GUI. If the Wails backend attaches late, **Detect again** must finish window initialization, including the updater readiness signal.
- Translation, metrics, the slider, and providers can be applied independently, including with the original English UI. Translate only UI text reached by the patch. Preserve user input and conversation content. Read session metrics from the local database in read-only mode inside Antigravity.
- Providers and models are pinned to a verified Windows x64 Antigravity archive and language server. When adapting this feature to a new client, verify both binaries against the hashes in `internal/models/bundle.go` and exercise apply and restore on copies. Keep language-server modifications on the runtime copy.

## Providers and models

- Switching Google accounts restarts Antigravity and changes the credential store. Keep projects, conversations, and workspace settings shared. Switching ChatGPT accounts takes effect after confirmation without a restart. Route pending tool results back to the account that initiated the call.
- ChatGPT and each custom service have independent switches. A new custom service starts disabled. Keep pending switch and model selections separate from the applied state so users can cancel or apply them together. Disabling a service retains its configuration and selections. Once applied, users can switch among selected models in chat.
- Custom services default to Chat Completions and can use Responses. Preserve model discovery and manual model IDs. For subscription models, an incomplete catalogue must preserve saved reasoning levels. An explicitly empty list clears them. Fast mode is separate from reasoning effort and is saved per account and model. Orchestrator execution with subscription models has its own opt-in.
- Keep credentials in encrypted storage and out of logs. Use **Hide account details** for provider screenshots and check the visible content for personal paths, account names, and service URLs before publishing.

## Build and verification

- Build the portable GUI on Windows with `.\build.ps1 -Target gui`. The script reads `VERSION`, packs the dictionaries, embeds the icon and version resources, and writes `build/bin/regravity.exe`.
- Run Go tests for the affected packages. Use `go test -count=1 ./...` for the full suite. The setup-window and injected UI regression tests in `internal/core` use Chromium. Set `ANTIGRAVITY_TEST_BROWSER` to its executable if automatic detection cannot find it.
- For provider runtime changes, run `node --test internal/models/test/*.test.cjs` from the repository root. These tests cover discovery, account switching, chat, and tool calls with fixtures.
- For an official archive round trip, set `ANTIGRAVITY_ASAR` to a clean official archive. For the provider round trip, also set `ANTIGRAVITY_TEST_SERVER` to the matching `resources/bin/language_server.exe`. Run the Go suite with those variables set. The tests work on temporary copies and skip the corresponding cases when the fixtures are absent.

## Project documentation

- `README.md` is the default English guide. Start with what the tool does, where to download it, and how to apply and restore settings. Keep affected language guides in `docs/i18n/` in sync. State the verified client version near the download and put missing-runtime help under troubleshooting.
- Write steps in the guide’s language. When the setup tool uses a different language, describe the control by its action or location and give the original label beside the screenshot if needed. Display compact screenshots and short command or build sections inline.
- When shortening a guide, preserve its three disclaimer clauses on affiliation, trademark ownership, and scope of use.
- The GitHub About description should identify the app, platform, and main uses in one short sentence.
- For a release, update `VERSION` before building and review the commits since the previous tag. Write concise Chinese and English notes covering user-visible changes and upgrade steps. Upload `regravity.exe`, its `SHA256SUMS.txt`, and `RELEASE_NOTES.md`. Use the same UTF-8 notes file for the release description and the attachment. The updater uses the release page and its assets when the GitHub API rate-limits requests.
