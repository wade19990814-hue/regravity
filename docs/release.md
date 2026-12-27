# Release procedure

Use this procedure for a stable release. Ordinary PRs follow [AGENTS.md](../AGENTS.md). Fold same-day fixes into one version where possible.

## Prepare

1. Review the intended changes on `main`. Reuse local results for unchanged code and inputs. For any remaining risk, run the [smallest relevant local check](../AGENTS.md#verification). Inspect version-only changes in the diff. Releases require no CI run or wait. Use [manual checks](../.github/workflows/checks.yml) only for specific diagnostics. Investigate failures before treating them as defects.
2. Use PowerShell 7, the Go version in `go.mod`, Node.js 24 and Wails v2. Set `ANTIGRAVITY_ASAR` to a clean official archive and `ANTIGRAVITY_TEST_SERVER` to the matching language server. [check.ps1](../scripts/check.ps1) also looks under the default Windows installation for `resources/app.asar.clean-backup` and `resources/bin/language_server.exe`.
3. For changes requiring live Windows verification, and only with restart authorization, run `pwsh -File scripts/live-smoke.ps1`. Skip it when operating inside Antigravity itself. Record any missing live verification.
4. Set `VERSION` to `x.y.z` and follow the [release notes template](#release-notes). Keep the tested Antigravity version separate. Change its badge only after [client verification](../.agents/skills/adapt-antigravity-version/SKILL.md).

## Release notes

Write one UTF-8 Markdown file with LF endings, for example `build/generated/notes-v5.15.6.md`. The release scripts use the same text for the GitHub release and the downloadable `RELEASE_NOTES.md`. Keep it under 64 KiB so the setup window can load it when the GitHub API is rate-limited.

Use the following structure for every release. Replace the example bullets and keep both headings exactly as shown, English first. The [setup window](../frontend/dist/app.js) uses these headings to show Chinese for `zh-CN` and `zh-Hant` and English for other languages. If either heading is unrecognized, it shows the entire bilingual file. Keep all content inside the two sections.

```markdown
## English Release Notes

- **Gemini** — Fixed an issue that could interrupt large conversations when a request exceeded 64 MiB.
- **Desktop updates** — Clicking the update button now checks for the latest stable release even if an earlier notification is still visible.

---

## 中文更新说明

- **Gemini** — 修复了长对话中单次请求超过 64 MiB 时可能导致会话中断的问题。
- **桌面端更新** — 即使窗口仍显示之前的更新提示，点击更新按钮时也会重新查询最新正式版。
```

- Review the changes since the previous stable tag. Lead with changes that affect users most. Group related fixes and omit internal refactors, test results and commit IDs.
- Give each change a short bold label and one or two sentences explaining when it matters and what users will notice. Name the affected platform, model or distribution when the scope is limited. State any required action, such as reapplying settings or restarting Antigravity.
- Match the order, scope, numbers and required actions in both languages. Use the UI's terminology and avoid claims beyond the verified behavior.

## Stage locally

Pass the actual notes file to `pwsh -File scripts/release.ps1 -NotesPath <path>`. The script syncs `plugins/regravity/plugin.json` **before** running `check.ps1 -Release`. This runs only the server executor check and the two uncached official archive checks. Do not run a separate local full suite or repeat these checks before staging. Running the guide check between editing `VERSION` and syncing the manifest will report a version mismatch.

The build updates `wails.json`. Inspect the diff, then commit `VERSION`, `wails.json` and `plugins/regravity/plugin.json` as `Release v<x.y.z>`. Check `build/generated/release-v<x.y.z>/` for `regravity.exe`, `regravity-plugin-v<x.y.z>.zip`, `SHA256SUMS.txt` and `RELEASE_NOTES.md`. Check the staged notes against the template before publishing. Rebuild if the staged code changes.

## Publish only when requested

Run `pwsh -File scripts/publish.ps1` from a clean `main`. It verifies the staged files, pushes the branch and tag, uploads assets to a draft and makes it the latest release. Check the published tag and assets before reporting success. If interrupted, inspect the remote tag, draft and uploaded files before retrying.
