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

1. Check open items, prior commitments, the actual base/head diff and failed job logs. Link related issues and PRs. Confirm a regression with a focused test when possible.
2. Handle owner-managed PRs (including cloud-agent PRs from `wade19990814-hue/regravity`) as one task. For “处理一下 issue 和 PR”, handle review, scoped fixes, verification and authorized delivery together. If authority for remote actions is unclear, resolve the whole scope once. Do not ask again for individual steps. Verify the current head before pushing or merging. Never force-push or assume permission to edit a contributor's fork.
3. Match checks to the change. Three green platforms are a release requirement. For an ordinary PR, judge optional checks by the code they cover. Respect branch protection, explicit user conditions and any failing tests. Distinguish runner queues and cancellations from test failures. Retry only the affected job when useful. Avoid repeated polling in chat. Report pending checks and any actual background follow-up.
4. When merge is authorized, merge the reviewed head, verify linked issue states and fast-forward a clean local `main`. Keep issues awaiting promised reporter feedback open. A merge does not publish a release.

## Verification

Use PowerShell 7 from the repository root. Select the smallest check that exercises the change. Broaden coverage for shared code and integration risks. Report material skips.

| Change | Check |
| --- | --- |
| Guides, internal docs or links | `node scripts/check-guides.cjs` and inspect changed instructions against their source |
| Go package or provider runtime | `go test ./internal/<pkg>` or `node --test internal/models/test/<file>.test.cjs` |
| Setup, overlays or browser behavior | `go test -tags browser ./internal/core -run '<Name>' -count=1 -v`. For HUD cover both `TestFloatingHudNode` and `TestFloatingHudInBrowser` |
| Plugin | `go test ./internal/core -run TestPlugin -v`, `go test ./internal/core -run TestStandaloneRegravityPluginBundle` and affected `*.test.mjs` files |
| Integrated code check | `pwsh -File scripts/check.ps1` runs static, provider and Go checks. Add `-Browser` for browser changes or cross-component verification. Reuse passing results for unchanged code |
| Windows DPI, focus or pointer behavior | `pwsh -File scripts/live-smoke.ps1` only with authorization to restart Antigravity |

Use isolated browser profiles. Settle CSS transitions before measuring styles. Assert cancellation with `AbortSignal.aborted` and generous timeouts on loopback tests.

## Documentation and release

- English [README](README.md) and 18 [translations](docs/i18n/) share user-facing instructions. Keep the localized brand slogan (`<p><em>...</em></p>` under the banner), localized captions and all three disclaimers. [README.zh-CN.md](README.zh-CN.md) is a shortcut. Keep both [plugin guides](plugins/regravity/README.md) aligned. During active iteration on unsettled features or wording, update `README.md` and `docs/i18n/README.zh-CN.md` first and sync the remaining 17 translations and screenshots once before release.
- Markdown and `docs/images/` changes run the guide workflow. Code changes run [Regravity checks](.github/workflows/checks.yml).
- [Release procedure](docs/release.md) covers official fixtures, three-platform CI, staging and publication. Use it only for release work.
