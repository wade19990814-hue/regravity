# Regravity

Two distributions share this repository. The portable Windows setup tool can close after applying settings. The standalone Antigravity plugin runs on Windows, macOS and Linux without patching the client.

## Start with the task

- Check `git status -sb` and the owning source. Preserve unrelated work. Keep fixes, documentation and process changes scoped to the request. Use LF throughout.
- Review current behavior against documented decisions. Reopen a decision only when new evidence, a regression, a conflicting goal or a changed assumption warrants it. Distinguish long-term plans from current defects.
- For code changes, follow the relevant [component contracts](docs/engineering.md). Preserve user data, credentials, rollback paths and parity between shared copies. Never log secrets or modify conversation content.
- For product or UI work, read [design principles](docs/design-principles.md) and the [UI skill](.agents/skills/design-injected-ui/SKILL.md). Check official Antigravity docs, release notes and built-in skills before planning new capabilities.
- For a new client build use the [adaptation skill](.agents/skills/adapt-antigravity-version/SKILL.md). For screenshot work use the [screenshot skill](.agents/skills/render-doc-screenshots/SKILL.md).
- “提交吧” means local commit only. Push when requested. Respect review-only scope. Reuse authorization within the current task and ask together about any missing consequential decisions.

## Issues and pull requests

1. Check open items, prior commitments, the actual base/head diff and failed job logs. Link related issues and PRs. Use existing failure evidence first. Reproduce only if it would change the diagnosis or fix.
2. Handle owner-managed PRs (including cloud-agent PRs from `wade19990814-hue/regravity`) as one task. For “处理一下 issue 和 PR”, handle review, scoped fixes, verification and authorized delivery together. If authority for remote actions is unclear, resolve the whole scope once. Do not ask again for individual steps. Verify the current head before pushing or merging. Never force-push or assume permission to edit a contributor's fork.
3. Use focused local checks. Do not start or wait for CI by default for reviews, commits, PRs or releases. Respect branch protection and explicit user requirements. If a manual run fails, inspect the logs and separate runner or infrastructure problems from reproducible defects. Address confirmed defects before delivery.
4. When merge is authorized, merge the reviewed head, verify linked issue states and fast-forward a clean local `main`. Keep issues awaiting promised reporter feedback open. A merge does not publish a release.

## Verification

**Do not add or run unnecessary tests.** This applies to reviews, bug fixes, features, refactors and releases. For each check, identify the failure it can catch and the decision the result could change. Omit checks with no such purpose.

- Reviews start with the diff and owning source. Run no tests by default. For a commit, inspect the staged diff and reuse prior results.
- For a fix or feature, use the smallest existing check that covers the changed behavior. Add a case only for a meaningful gap. Extend a nearby fixture where possible. Remove superseded cases. Avoid tests for deleted controls, exact implementation strings and duplicate assertions across layers.
- Stop when the relevant risk is covered. Reuse passing results for unchanged code, inputs and environment. After a failure, rerun the affected check. Broaden only for a concrete integration risk, an explicit user request or a release requirement. Report material gaps.
- Use PowerShell 7 from the repository root. Choose the relevant command below.

| Scope | Smallest useful check |
| --- | --- |
| Documents | Inspect wording. For changed links or guide structure use `node scripts/check-guides.cjs` once. |
| Go or plugin contract | `go test ./internal/<pkg> -run '^TestName$'` |
| Provider or plugin JavaScript | `node --test --test-name-pattern '<name>' <file>` |
| UI | `go test -tags browser ./internal/core -run '^TestName$'` for the affected view. For the HUD use the Node test for window logic and the browser test for rendering. Run both only when both change. |
| Several modules | `pwsh -File scripts/check.ps1 -Plan` previews the scope. Use the script without `-Plan` when that scope is appropriate. |
| Windows DPI, focus or pointer | Use `scripts/live-smoke.ps1` only when a real client is needed and restart is authorized. |

Reserve `-Browser` for the entire browser suite and `-Full` for broad integration risks. Use `-Release` only for official client fixtures. Follow [release procedure](docs/release.md) when publishing. Use isolated profiles and temporary data. Let transitions settle before measuring styles. Check cancellation with `AbortSignal.aborted` and allow generous loopback timeouts.

## Documentation and release

- English [README](README.md) and 18 [translations](docs/i18n/) share user-facing instructions. Keep the localized brand slogan (`<p><em>...</em></p>` under the banner), localized captions and all three disclaimers. [README.zh-CN.md](README.zh-CN.md) is a shortcut. Keep both [plugin guides](plugins/regravity/README.md) aligned. During active iteration on unsettled features or wording, update `README.md` and `docs/i18n/README.zh-CN.md` first and sync the remaining 17 translations and screenshots once before release.
- [Regravity checks](.github/workflows/checks.yml) and [Guide links](.github/workflows/guides.yml) are manual diagnostics. Use them only when requested or when a specific issue needs a hosted runner. Select `plugin` for Linux and macOS, `windows` for the Windows suite or `all` for both.
- [Release procedure](docs/release.md) covers local verification, official fixtures, staging and publication. Use it only for release work.
