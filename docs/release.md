# Release procedure

Use this procedure for a stable release. Ordinary PRs follow [AGENTS.md](../AGENTS.md). Fold same-day fixes into one version where possible.

## Prepare

1. Check the intended changes on `main` and confirm the release candidate passed `windows`, `plugin-linux` and `plugin-macos` in [Regravity checks](../.github/workflows/checks.yml). If version-only changes follow, verify the diff. Recheck changed code before publishing.
2. Use PowerShell 7, the Go version in `go.mod`, Node.js 24 as in CI, Wails v2 and Chrome or Edge. Set `ANTIGRAVITY_ASAR` to a clean official archive and `ANTIGRAVITY_TEST_SERVER` to the matching language server. [check.ps1](../scripts/check.ps1) also looks under the default Windows installation for `resources/app.asar.clean-backup` and `resources/bin/language_server.exe`.
3. When a restart is authorized, run `pwsh -File scripts/live-smoke.ps1`. Skip it when operating inside Antigravity itself. Record any missing live verification.
4. Set `VERSION` to `x.y.z` and write English and Chinese release notes. Keep the tested Antigravity version separate. Change its badge only after [client verification](../.agents/skills/adapt-antigravity-version/SKILL.md).

## Stage locally

Pass the actual notes file to `pwsh -File scripts/release.ps1 -NotesPath <path>`. The script syncs `plugins/regravity/plugin.json` **before** running `check.ps1 -Release`. That check includes browser tests and uncached official round trips. Running the guide check between editing `VERSION` and syncing the manifest will report a version mismatch.

The build updates `wails.json`. Inspect the diff, then commit `VERSION`, `wails.json` and `plugins/regravity/plugin.json` as `Release v<x.y.z>`. Check `build/generated/release-v<x.y.z>/` for `regravity.exe`, `regravity-plugin-v<x.y.z>.zip`, `SHA256SUMS.txt` and `RELEASE_NOTES.md`. Rebuild if the staged code changes.

## Publish only when requested

Run `pwsh -File scripts/publish.ps1` from a clean `main`. It verifies the staged files, pushes the branch and tag, uploads assets to a draft and makes it the latest release. Check the published tag and assets before reporting success. If interrupted, inspect the remote tag, draft and uploaded files before retrying.
