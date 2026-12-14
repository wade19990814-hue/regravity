# Regravity Post-Compact Memory Aid (Antigravity Plugin)

A standalone, zero-patch Antigravity 2.39+ plugin extracted from [Regravity](https://github.com/wadewu-ml/regravity). Works on **Windows, macOS, and Linux** without modifying `app.asar`.

## What it does

When Antigravity compacts a long conversation (`CHECKPOINT` / `CONTEXT_COMPACTION`), the next model call receives a one-time, secret-redacted hard-state recap containing:

- **Workspace Git snapshot** (branch, `HEAD`, dirty files)
- **Active plan & steps** (`update_steps` checklist when unfinished steps remain)
- **Recent tool & command failures**
- **Recently modified files & pinned reference docs** (`AGENTS.md`, `SKILL.md`, `plan.md`, etc.)
- **Chronological user requests** (preserves mid-conversation corrections, prevents short acknowledgements like `"ok"` / `"继续"` from crowding out real instructions, marks omitted ranges, and notes that later instructions supersede earlier ones)

On normal turns without a new compaction event, a byte-size tail check exits immediately with `{}` in `<1 ms`.

## Requirements

- Google Antigravity 2.39+
- Node.js (`node` available on `PATH`)

## Install

Copy this folder (`regravity-memory-aid`) into your Antigravity plugins directory:

- **macOS / Linux**: `~/.gemini/config/plugins/regravity-memory-aid/`
- **Windows**: `%USERPROFILE%\.gemini\config\plugins\regravity-memory-aid\`

Antigravity automatically discovers and enables plugins placed in `~/.gemini/config/plugins/`. You can toggle or uninstall it anytime from Antigravity's **Customizations / Plugins** page.

## Compatibility with Regravity Desktop

If you already enabled **Post-compact memory aid** inside Regravity on Windows, you do not need this standalone plugin — both run the same script. Even if both are accidentally active at once, they share the same per-conversation `regravity_rehydrate_state.json` fingerprint and will not double-inject.

## Configuration

- `REGRAVITY_REHYDRATE_MAX_BYTES`: Optional maximum UTF-8 byte budget for the injected recap (default `16384`, clamped to `4096..32768`).
