# Regravity Memory Aid

Works silently in the background once enabled — no extra commands needed, no client patching required. Extracted from [Regravity](https://github.com/wadewu-ml/regravity) for **Windows, macOS, and Linux**.

## What it does

After Antigravity compacts a long conversation, the next turn automatically receives a one-time recap so the agent stays grounded on:

- **Your requests in order** — preserves mid-conversation pivots and corrections, prevents short replies like `"ok"` or `"继续"` from crowding out real instructions, and reminds the agent that later instructions supersede earlier ones
- **Active plan & steps** — unfinished checklist items from the current task
- **Recent failures** — recent tool errors and non-zero command exits
- **Modified files & reference docs** — files edited so far plus pinned project docs (`AGENTS.md`, `SKILL.md`, plans/specs)
- **Workspace Git status** — current branch, latest commit, and modified files when inside a Git repository

Common tokens, API keys, passwords, and private keys are automatically redacted before injection. On regular turns without a compaction event, the hook exits immediately without adding anything to the conversation.

## Requirements

- Google Antigravity 2.39+
- Node.js (`node` available on `PATH`)

## Install

Copy the `regravity-memory-aid` folder into your Antigravity plugins directory:

- **macOS / Linux**: `~/.gemini/config/plugins/regravity-memory-aid/`
- **Windows**: `%USERPROFILE%\.gemini\config\plugins\regravity-memory-aid\`

Antigravity detects it automatically. You can turn it on or off anytime from the **Plugins** page.

## Using alongside Regravity Desktop

If you already enabled **Post-compact memory aid** inside Regravity on Windows, you do not need this plugin — both run the same script. If both happen to be enabled at once, they share the same per-conversation state file and will not inject twice.

## Optional setting

- `REGRAVITY_REHYDRATE_MAX_BYTES`: Maximum UTF-8 byte budget for the recap (default `16384`, range `4096`–`32768`).
