---
name: adapt-antigravity-version
description: >-
  Step-by-step runbook to adapt Regravity to a new Google Antigravity desktop release:
  verify host-module and binary compatibility, audit new UI strings and built-in skills,
  safely prune obsolete dictionary entries across all 18 locales, add DOM regression tests,
  sync README version references, and run release verification. Use when the user asks to
  adapt Regravity to a new Antigravity version, refresh translation packs, or clean up
  obsolete locale entries.
---

# Adapt Regravity to a New Antigravity Version

For full client adaptation, follow all sections. For translation-only maintenance, use the relevant parts of sections 2–5 and leave the verified version unchanged.

## 1. Verify Host & Binary Compatibility First

Run the official copy-based round-trip tests against the clean backup and language server before auditing strings:

```powershell
$env:ANTIGRAVITY_ASAR = "$env:LOCALAPPDATA\Programs\Antigravity\resources\app.asar.clean-backup"
$env:ANTIGRAVITY_TEST_SERVER = "$env:LOCALAPPDATA\Programs\Antigravity\resources\bin\language_server.exe"
go test -count=1 -v ./internal/core -run '^TestAccountModelsRoundTrip$'
go test -count=1 -v ./internal/core -run '^TestApplySwitchAndRestore$/^official$'
```

Confirm both tests ran, including the `official` subtest. A skip leaves compatibility unverified.

Check every integration point against `app.asar.clean-backup` and `language_server.exe`:
- **Providers & Models anchors (`internal/models/bundle.go`)**: Verify `SupportsHostModule` on `dist/lsDefaults.js` and `dist/languageServer.js`. If Antigravity refactored `startLanguageServer`, add the new exact single-match anchor while keeping prior-version anchor compatibility where clean, and add a unit test in `internal/models/bundle_test.go`. Also confirm `utils.GetCheckpointConfig` in `language_server.exe` still leaves `API_PROVIDER_INTERNAL` uncapped (skipping the 256k cap on `API_PROVIDER_GOOGLE_GEMINI`).
- **Orchestrator executor patch (`internal/models/runtime/server.cjs`)**: Run `node --test internal/models/test/startup.test.cjs` with `ANTIGRAVITY_TEST_SERVER` set (not just `findExecutorEntry`) to verify both unique anchor matching and in-place ZIP recompression fit (`prepareServer` / `addExecutor`).
  - If `prepareServer` fails with `Orchestrator: ZIP entry size`, inspect `compressToFit` in `internal/models/runtime/server.cjs` (which trims SPDX headers and top-level MIT/BSD license banners) and always syntax-check any newly trimmed `main.js` output with `new vm.Script(trimmed)` before relying on it.
  - **Testing a pending update offline (before restarting Antigravity)**: If `%LOCALAPPDATA%\antigravity-updater\pending\Antigravity-x64.exe` is staged, carve from the first 7z header (`37 7A BC AF 27 1C 00`) into scratch and extract `resources/app.asar` and `resources/bin/language_server.exe` directly via `C:\Windows\System32\tar.exe` (single-stage; do not assume `$PLUGINSDIR/app-64.7z`). Point `ANTIGRAVITY_ASAR` and `ANTIGRAVITY_TEST_SERVER` at the extracted files, and delete the ~250 MB scratch copy after verification.
- **Injected overlay hooks**: Confirm `dist/utils.js`, `dist/languageServer.js`, `dist/constants.js` (`WINDOW_ORIGIN` protocol `http:` vs `https:` used by `getLsBaseUrl()`), and `dist/hubWindows.js` still match every assumption in `assets/patches/metrics-main.jsfrag`, `assets/patches/floating-hud.jsfrag`, `internal/models/fast-mode.js`, and `internal/models/runtime/desktop.cjs`, and confirm renderer `data-testid` / React context hooks (`effortIndex`, `selectedModel`, `data-model-label`, `model-selector-*`, `agy-composer-footer`, `conversation-view`) still exist in `main.js`. (Note: on a freshly updated Antigravity install before Regravity has been applied, `resources/app.asar` is the clean official archive and `app.asar.clean-backup` does not exist yet—verify `app.asar` is unpatched and point `ANTIGRAVITY_ASAR` at it.)
- **Native menus & dialogs**: Check `dist/menu.js`, `dist/updater.js`, and `showMessageBox` / `showErrorBox` calls across `dist/*.js` against `menu.jsfrag` and `dialog.jsfrag`.
- **Native auth credentials & client version strings**: Scan `language_server.exe` for credential storage keys (`gemini:antigravity`, `antigravity-unified`, `slottedTokenStorage`, `credential-user-scope`) and compare against `internal/app/google_account_credentials_windows.go` so host auth migrations do not slip past archive tests. Sync `cloudCodeClientVersion` in `internal/app/google_account_quota_windows.go` if needed, and run `git grep "@compat("` to retire expired transitional shims.

## 2. Extract Clean UI Sources (Offline)

Never audit a patched `resources/app.asar`. Extract from:
1. `resources/app.asar.clean-backup` (`extractDistScriptsFromAsar` in `scripts/audit-ui-extract.cjs`, excluding `dist/__mocks__/`).
2. `resources/bin/language_server.exe` (`extractRendererFromBinary` and `extractI18nCatalogFromBinary` in `scripts/audit-ui-extract.cjs` — starting in 2.41+, Antigravity ships an embedded `i18n/en.json` catalog in `language_server.exe` alongside `main.js`).
3. Built-in skills under `%USERPROFILE%\.gemini\antigravity\builtin\skills\*\SKILL.md` (`description` frontmatter).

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
- **Case-renames**: Run a case-insensitive check on remaining candidates to catch Title Case -> Sentence case renames; remove the superseded casing and confirm the new casing is in `newText` or already present.
- **`allowSourceEqual` cleanup**: Whenever removing keys from `text`, remove those same keys from `allowSourceEqual` in every locale or `validateLocale` will fail.

## 4. Update All 18 Language Packs

All 18 locales (`ar`, `bg`, `cs`, `de`, `es`, `fr`, `hu`, `id`, `it`, `ja`, `ko`, `pl`, `pt-BR`, `ru`, `tr`, `vi`, `zh-CN`, `zh-Hant`) must maintain strict parity (`TestLanguagePackParity`):
- Check every candidate new pattern against existing `zh-CN.json` patterns (including case-insensitive `flags: "i"` rules) to avoid duplicates.
- Respect `validateInlineMessages` boundary rules: if `source` ends with `{N}` (no trailing text node, e.g. `Yes, always allow {1}`), every locale's `template` **must** also end with `{N}`. In verb-final languages (`zh-CN`, `zh-Hant`, `ja`, `ko`, `tr`, `hu`), use a colon phrasing so `{N}` stays at the end.
- Respect `agMatchInlineMessage` slot rules in `assets/patches/engine.jsfrag`: any nested slot (`childElementCount > 0`, e.g. `<span><a>...</a></span>`) or slot whose own label must be translated (e.g. `<button>Settings</button>`) **must** set `"text": "<exact English source>"` in `slots[]` (and include that string in `text`). Verify new DOM rules immediately with `go test -tags browser ./internal/core -run TestTranslationInBrowser`.
- Use CLDR plural `templates` (`one`/`other`, Slavic `one`/`few`/`many`/`other`, Arabic 6-form) on counted patterns where the target language inflects.
- Preserve URLs, slash commands, technical tokens, and Markdown destinations `](url)` verbatim; avoid `translation === source` unless explicitly listed in `allowSourceEqual`.
- Validate all 18 locales together with `go test ./internal/core -run TestLanguagePackParity`.

## 5. Add DOM Regression Coverage & Sync Docs

- Add regression elements and assertions for newly adapted features (static strings, dynamic patterns, and `inlineMessages` slot preservation) in `internal/core/testdata/engine.html`. Mirror Antigravity's real flex/block layout—two inline `<span>` siblings inside a non-flex `<div>` trigger `isSentenceFragment` protection.
- Update the verified client version badge, compatibility notice, and Providers & models lines across `README.md` and all 18 `docs/i18n/README.*.md` files with `pwsh -File scripts/bump-verified-version.ps1 -To <x.y.z>`, which leaves screenshot `alt` and `<sub>` captions unchanged; review the diff for any reference it did not cover.

## 6. Run Release-Grade Verification

Run the full release verification suite and require zero failures and zero skipped required tests:

```powershell
pwsh -NoProfile -File scripts/check.ps1 -Release
```

If staging the same revision immediately, [release.ps1](../../../scripts/release.ps1) runs this check. Record the tested client build and any missing coverage.
