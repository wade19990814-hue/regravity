---
name: adapt-antigravity-version
description: >-
  Adapt Regravity to a new Antigravity desktop build, audit client UI strings
  and built-in skill descriptions, or maintain the 18 client language packs.
  Use for client compatibility and translation work. Setup-window and plugin
  controls use design-injected-ui.
---

# Adapt Regravity to a New Antigravity Version

For full client adaptation, follow all sections. For translation-only maintenance, use the relevant extraction, locale and DOM checks and leave the verified version unchanged.

## 1. Verify Host & Binary Compatibility First

Identify the target build and its installation or extracted root. Pair its original archive with its own language server. Prefer a verified, matching clean backup. On an untouched install, use the original `app.asar` after checking it for patch markers. Stop compatibility claims if the two files come from different builds or their origin is unclear.

Run the copy-based checks in a PowerShell 7 session at the repository root. The example assumes a matching backup in the default installation. Substitute the actual paths when necessary.

```powershell
$appDir = Join-Path $env:LOCALAPPDATA 'Programs\Antigravity'
$env:ANTIGRAVITY_ASAR = Join-Path $appDir 'resources\app.asar.clean-backup'
$env:ANTIGRAVITY_TEST_SERVER = Join-Path $appDir 'resources\bin\language_server.exe'
pwsh -File scripts/check.ps1 -Release
```

Check that the executor copy test, `TestAccountModelsRoundTrip` and `TestApplySwitchAndRestore/official` actually ran. If staging immediately with the same code and fixtures, use the staging run instead. `-Release` checks compatibility only. It does not publish a release.

Check the integration points against the selected archive and language server.
- **Providers & Models anchors (`internal/models/bundle.go`)**: Verify `SupportsHostModule` on `dist/lsDefaults.js` and `dist/languageServer.js`. If Antigravity refactored `startLanguageServer`, add the new exact single-match anchor while keeping prior-version anchor compatibility where clean, and extend `internal/models/bundle_test.go` only if the new anchor lacks coverage. Also confirm `utils.GetCheckpointConfig` in `language_server.exe` still leaves `API_PROVIDER_INTERNAL` uncapped (skipping the 256k cap on `API_PROVIDER_GOOGLE_GEMINI`).
- **Orchestrator executor patch (`internal/models/runtime/server.cjs`)**: The executor check above uses `ANTIGRAVITY_TEST_SERVER` to verify both unique anchor matching and in-place ZIP recompression fit (`prepareServer` / `addExecutor`).
  - If `prepareServer` fails with `Orchestrator: ZIP entry size`, inspect `compressToFit` in `internal/models/runtime/server.cjs` (which trims SPDX headers and top-level MIT/BSD license banners) and always syntax-check any newly trimmed `main.js` output with `new vm.Script(trimmed)` before relying on it.
  - **Pending installer**. Inspect a staged `%LOCALAPPDATA%\antigravity-updater\pending\Antigravity-x64.exe` offline. For a 7z payload, verify the signature (`37 7A BC AF 27 1C 00`) and list the archive with `tar.exe -tf` before extracting. Preserve the `resources/` layout for both fixtures, inspect any nested archive layout and remove only your scratch extraction after verification. Do not run the installer as part of an audit.
- **Injected overlay hooks**. Check `dist/utils.js`, `dist/languageServer.js`, `dist/constants.js` and `dist/hubWindows.js` against the metrics, HUD, Fast mode and desktop runtime consumers. Verify the `WINDOW_ORIGIN` protocol used by `getLsBaseUrl()`. Check renderer selectors and context props in `main.js`, including `effortIndex`, `selectedModel`, `data-model-label`, `model-selector-*`, `agy-composer-footer` and `conversation-view`.
- **Native menus & dialogs**: Check `dist/menu.js`, `dist/updater.js`, and `showMessageBox` / `showErrorBox` calls across `dist/*.js` against `menu.jsfrag` and `dialog.jsfrag`.
- **Native auth credentials & client version strings**: Scan `language_server.exe` for credential storage keys (`gemini:antigravity`, `antigravity-unified`, `slottedTokenStorage`, `credential-user-scope`) and compare against `internal/app/google_account_credentials_windows.go` so host auth migrations do not slip past archive tests. Sync `cloudCodeClientVersion` in `internal/app/google_account_quota_windows.go` if needed, and run `git grep "@compat("` to retire expired transitional shims.

## 2. Extract Clean UI Sources (Offline)

For a standalone translation audit, set `$appDir` to the target installation root. The auditor reads `-AppDir` independently of the two test environment variables. It prefers `resources/app.asar.clean-backup` whenever present and otherwise reads `resources/app.asar`. Verify that choice before scanning. If an old backup would shadow the correct file, use an isolated extraction of the target build. Leave the live installation alone.

```powershell
$auditDir = Join-Path ([IO.Path]::GetTempPath()) 'regravity-ui-audit'
pwsh -File scripts/audit-ui.ps1 -AppDir $appDir -Locale zh-CN -OutputDir $auditDir
```

Check `metadata.json` for the scanned assets and build. Inspect `ui-candidates.json`, `template-candidates.json` and the remaining `other-string` entries in `candidates.json`. These are candidates for review, since the scanner does not account for existing regex coverage. Use the extractors in `scripts/audit-ui-extract.cjs` to inspect the renderer, dist scripts and embedded English catalog. The `-BundlePath` shortcut supplies renderer text and skips binary catalog extraction. Review built-in `description` frontmatter separately under `%USERPROFILE%\.gemini\antigravity\builtin\skills\*\SKILL.md` when it matches the target build.

When scanning `renderer/main.js` for new UI strings:
- Inspect structured UI properties (`label`, `aria-label`, `title`, `description`, `placeholder`, `tooltip`, `message`, `detail`, `subtitle`, `actionLabel`, etc.).
- Filter `F.createElement` text children by rejecting property assignments (`prop: "..."`), Tailwind utility lists, SVG path data, and third-party vendor offset ranges (Monaco/VS Code theme descriptions, KaTeX, PDF.js, Prism).
- Also inspect high-signal `other-string` literals in Antigravity app ranges (e.g., `PermissionScope` maps, dropdown option arrays, error/toast strings) and non-CSS template literals for new dynamic `patterns` or `inlineMessages`.
- Cross-check sentences split around inline `<a>`/`<button>`/`<span>` nodes even when the flattened sentence already exists in `text` (those require `inlineMessages`), and review server-driven runtime copy families (e.g., quota exhausted/refresh notices) that do not appear in `main.js`.
- **Antigravity 2.41+ `i18n/*.json` catalogs**: Diff `i18n/en.json` against `assets/locales/zh-CN.json` (check `p.pattern`, not `p.match`, when compiling `patterns[]` regexes). Skip ICU `{COUNT, plural, ...}` templates and raw keycap/unit tokens (`Ctrl+Enter`, `0px`, etc.). Entries where official `i18n/zh-CN.json` still equals English are usually brand-new strings; for already-translated entries, official `i18n/<lang>.json` catalogs can serve as prefill baselines while keeping Regravity terminology and technical tokens consistent.

## 3. Prune Obsolete Entries Safely

Before removing any key from `assets/locales/*.json`, prove it is genuinely obsolete by filtering out all of the following false positives:
- **Unicode escapes & quotes**: Decode `\uXXXX` / `\xXX` in `renderer/main.js` and `dist/*.js` and check straight/curly quote equivalence (`'`/`’`, `"`/`“`/`”`, `→`, `…`, `—`).
- **Template-instantiated strings**: Build regex matchers from backtick templates in `renderer/main.js` (e.g., `` `Clone from ${r.surface}` ``, `` `Delete all ${b.agents} data` ``) so valid instantiated keys are preserved.
- **String concatenations**: Check split adjacent string literals (e.g., `"Ask anything, @ to mention" + (c ? ", / for actions" : "")`).
- **Non-renderer sources**: Preserve keys found in `language_server.exe` raw strings, `%USERPROFILE%\.gemini\antigravity\builtin\`, `assets/patches/*` (including `.jsfrag` calls like `translateString('Restore split view')`), and `internal/**/*` test fixtures.
- **Server-driven runtime copy**: Keep known backend-served strings (onboarding personas, Mendel `project-4k-mode-copy`, quota window headings like `Weekly Limit` / `Weekly Limit Remaining`, model descriptions).
- **Case changes**. Check remaining candidates case-insensitively. Remove an old spelling only after the replacement is covered and the previous form is no longer needed.
- **`allowSourceEqual` cleanup**: Whenever removing keys from `text`, remove those same keys from `allowSourceEqual` in every locale or `validateLocale` will fail.

## 4. Update All 18 Language Packs

All 18 locales (`ar`, `bg`, `cs`, `de`, `es`, `fr`, `hu`, `id`, `it`, `ja`, `ko`, `pl`, `pt-BR`, `ru`, `tr`, `vi`, `zh-CN`, `zh-Hant`) must maintain strict parity (`TestLanguagePackParity`):
- Check every candidate new pattern against existing `zh-CN.json` patterns (including case-insensitive `flags: "i"` rules) to avoid duplicates.
- Follow `validateInlineMessages` in `internal/core/locale.go`. Keep every numbered slot exactly once and in order. If the source begins with `{1}` or ends with `{N}`, keep that boundary in the translation. The DOM has no text node outside it.
- Respect `agMatchInlineMessage` slot rules in `assets/patches/engine.jsfrag`: any nested slot (`childElementCount > 0`, e.g. `<span><a>...</a></span>`) or slot whose own label must be translated (e.g. `<button>Settings</button>`) **must** set `"text": "<exact English source>"` in `slots[]` (and include that string in `text`). For changed DOM matching, run `go test -tags browser ./internal/core -run '^TestTranslationInBrowser$'`.
- Use CLDR plural `templates` (`one`/`other`, Slavic `one`/`few`/`many`/`other`, Arabic 6-form) on counted patterns where the target language inflects.
- Preserve URLs, slash commands, technical tokens, and Markdown destinations `](url)` verbatim; avoid `translation === source` unless explicitly listed in `allowSourceEqual`.
- Validate all 18 locales together with `go test ./internal/core -run '^TestLanguagePackParity$'`.

## 5. Review DOM Changes & Sync Docs

- Only for an uncovered behavior change, extend existing cases (static strings, dynamic patterns, and `inlineMessages` slot preservation) in `internal/core/testdata/engine.html`. Mirror Antigravity's real flex/block layout—two inline `<span>` siblings inside a non-flex `<div>` trigger `isSentenceFragment` protection.
- Only after full client verification, update the badge and prose with `pwsh -File scripts/bump-verified-version.ps1 -To <x.y.z>`. It checks the guides and leaves screenshot captions and alt text tied to their captured build. Review the 19 guides' diff and keep the Regravity release number in `VERSION` separate.

## 6. Record compatibility

Record the tested client build and any missing coverage. Follow [the verification policy](../../../AGENTS.md#verification). Reuse the compatibility results above and rerun only checks affected by subsequent edits. Follow [release procedure](../../../docs/release.md) only for a release.
