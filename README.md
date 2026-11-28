<div align="center">
  <img src="./frontend/dist/appicon.png" width="68" height="68" alt="Regravity icon">
  <h1>Regravity</h1>
  <p><em>Antigravity takes off; Regravity brings it back to your language and control.</em></p>
  <p>The portable Regravity app provides 18 translation packs for <strong>Google Antigravity</strong> on Windows, plus session metrics, model quotas, and a thinking-effort slider. The Regravity settings window supports 19 languages.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-0F9D58?style=flat&logo=windows&logoColor=white" alt="Download latest Regravity for Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-18181B?style=flat&logo=github" alt="GitHub Releases"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.36.0_tested-18181B?style=flat" alt="Tested with Antigravity App 2.36.0">
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-18181B?style=flat" alt="MIT License"></a>
  </p>
  <p>
    <sub>
      <a href="./docs/i18n/README.zh-CN.md">简体中文</a> · <strong>English</strong> · <a href="./docs/i18n/README.zh-Hant.md">繁體中文</a> · <a href="./docs/i18n/README.ja.md">日本語</a> · <a href="./docs/i18n/README.ko.md">한국어</a> · <a href="./docs/i18n/README.de.md">Deutsch</a> · <a href="./docs/i18n/README.es.md">Español</a> · <a href="./docs/i18n/README.fr.md">Français</a> · <a href="./docs/i18n/README.pt-BR.md">Português (Brasil)</a> · <a href="./docs/i18n/README.ru.md">Русский</a> · <a href="./docs/i18n/README.tr.md">Türkçe</a> · <a href="./docs/i18n/README.vi.md">Tiếng Việt</a> · <a href="./docs/i18n/README.it.md">Italiano</a> · <a href="./docs/i18n/README.ar.md">العربية</a> · <a href="./docs/i18n/README.id.md">Bahasa Indonesia</a> · <a href="./docs/i18n/README.pl.md">Polski</a> · <a href="./docs/i18n/README.cs.md">Čeština</a> · <a href="./docs/i18n/README.hu.md">Magyar</a> · <a href="./docs/i18n/README.bg.md">Български</a>
    </sub>
  </p>
</div>

<br>

<p align="center">
  <a href="./docs/images/language-settings.webp">
    <img src="./docs/images/language-settings.webp" width="580" alt="Regravity setup window showing Antigravity v2.35.2, Simplified Chinese selected, and both Session metrics and Thinking-effort slider enabled">
  </a>
  <br>
  <sub>Regravity setup window with Antigravity 2.35.2.</sub>
</p>

## What's inside

- **18 translation packs, zero chat interference** — Translates settings, chat controls, model menus, native menus, and quit prompts into `zh-CN`, `zh-Hant`, `ja`, `ko`, `de`, `es`, `fr`, `pt-BR`, `ru`, `tr`, `vi`, `it`, `ar`, `id`, `pl`, `cs`, `hu`, `bg` while leaving your prompts and conversations untouched.
- **Session metrics & model quotas** *(optional)* — Adds an unobtrusive ring beside the model selector for remaining quotas, local reset times, context usage, output speed, cache hit rate, and time to first token.
- **Thinking effort slider** *(optional)* — Embeds a capsule slider inside the model picker for models with selectable thinking effort.
- **Modular & byte-for-byte reversible** — Both optional switches work independently and with the built-in English UI. Close the tool once applied, and restore the official build from a matching clean backup whenever you want.

## Quick start

> [!TIP]
> Chinese button labels in parentheses match the screenshot above.

Choose the setup language at the top right.

### Apply settings

1. Run `regravity.exe`. If the detected folder is wrong, click **Change location** (`更改位置`) and select the folder containing `Antigravity.exe`.
2. Choose a language under **Antigravity language** (`界面语言`), or keep **English** if you only want the optional controls.
3. Enable **Session metrics** (`会话指标`) and/or **Thinking effort slider** (`思考强度滑块`) below the language list.
4. Save your work, quit Antigravity, and click **Apply changes** (`应用更改`) at the bottom right. Antigravity reopens with your settings (or launch it via **Open Antigravity** / `打开 Antigravity`), and you can close the tool.

> [!WARNING]
> If prompted that Antigravity is still running, save your work and quit normally. **Force quit and retry** (`强制退出并重试`) interrupts active sessions and can discard unsaved edits.

### Reapply or restore

- **Reapply** — After updating the tool, click **Reapply** (`重新应用`) to use the latest translations.
- **Restore original** — Quit Antigravity, open the top-right menu (`···`), click **Restore original** (`还原官方版本`), and confirm to return to the original English build without the ring or slider.

> [!IMPORTANT]
> On first apply, the tool saves an unmodified copy at `resources/app.asar.clean-backup` inside the Antigravity folder. Keep that file if you want to restore later.

## Optional controls

### Session metrics & model quotas

- **Before the first message** — Hover over the ring beside the model selector to view remaining quota per model group and window (such as weekly and 5-hour limits); hover over a percentage for the local reset time.
- **After a model call** — The ring tracks estimated context usage, and the upper panel fills in **Context used** (tokens, total capacity, and share), **Average output speed** (including reported thinking tokens), **Cache hit rate**, and **Time to first token**. Click the ring to pin or dismiss.
- **Per-panel accuracy** — Split views, side chats, and subagent panels each read the latest model call with data from their own local session record. A dash (`—`) means unavailable.

<p align="center">
  <a href="./docs/images/session-quota-before-first-call.webp">
    <img src="./docs/images/session-quota-before-first-call.webp" width="420" alt="Session metrics and model quota remaining panel above the ring beside the model selector">
  </a>
  <br>
  <sub>Live quota breakdown is available immediately; session metrics populate after the first model call.</sub>
</p>

### Thinking-effort slider

Enable **Thinking effort slider** (`思考强度滑块`) and apply your changes. In Antigravity's model picker, supported models show an inline slider above **View Usage** — drag across detents to preview and release to apply.

<p align="center">
  <a href="./docs/images/thinking-effort-high.webp">
    <img src="./docs/images/thinking-effort-high.webp" height="340" alt="Model picker with thinking effort set to High">
  </a>
  &nbsp;&nbsp;
  <a href="./docs/images/thinking-effort-max.webp">
    <img src="./docs/images/thinking-effort-max.webp" height="340" alt="Model picker with thinking effort set to Max">
  </a>
  <br>
  <sub>Standard detent (High) and highlighted maximum level (Max) directly inside the model menu.</sub>
</p>

### Providers and models

In a build from this branch, open **Providers and models** in Regravity and enable it for Antigravity 2.36.0 on Windows x64. When adding a Google or ChatGPT account, open the default browser or copy the sign-in link to a browser on this computer. Under **Models**, check the ChatGPT models you want and apply once. After the restart, switch between them in the Antigravity chat menu. To use Neon for planning and GPT for execution, enable **Allow ChatGPT subscription models as Orchestrator executors** before applying. This requires Orchestrator access on your Google account. All Google accounts use the same local projects and conversation history.

When you use a subscription model, OpenAI receives conversation history, relevant code and tool results under the selected ChatGPT account. Switching accounts requires confirmation. A pending tool result returns to the account that requested it. Disabling the integration or restoring the official app keeps local account entries and authorizations. To disconnect ChatGPT, remove the account in Regravity. To clean up a Google profile, sign out in Antigravity, switch to another profile, then remove the entry in Regravity.

Under **Providers → Custom services**, enter a name, API base URL and API key. Choose **Chat Completions** (default) or **Responses** to match the service. A local gateway can use a loopback HTTP URL, for example `http://127.0.0.1:3425/v1` for Magpie. Under **Models**, fetch the service’s list or add an exact model ID manually. Select model chips across services and apply once to use them in ordinary chat. Open **Model settings** under a service to test a model’s text and tool round trip or set its context window. Leave the window blank to use the provider’s value, which defaults to 8,192 tokens when unspecified. Conversation history, code and tool results go to the selected service using its own key.

Under **Providers**, the ChatGPT subscription and each custom service have separate switches. A newly added service is off. Selecting its first model marks it as pending until you apply and restart. Change any combination of switches and model selections, then choose **Apply and restart** or **Cancel changes**. Turning off a provider hides its models from chat and keeps its accounts, keys and model selections. Turning the ChatGPT subscription back on also restores your previous GPT executor setting.

For supported ChatGPT models, click the lightning bolt beside the model name to toggle Fast mode. An outline means off and a solid bolt means on. Hover to see the advertised speed when available. Fast mode uses more subscription allowance. The switch takes effect on the next request and is saved per account and model, independently of thinking effort.

## Updates & CLI

### Updates

- **After an Antigravity update** — If translations or controls disappear, verify the tested client version at the top of this page, reopen the tool, and apply your settings again.
- **Tool auto-updates** — At startup, the tool uses the previous check result to decide whether to contact GitHub and waits at least 24 hours after a successful check. A blue dot on the top-right menu (`···`) indicates a new release; open it to inspect notes and update in place. Automatic checks can be toggled in **About** (`关于`), with **Check for updates** (`检查更新`) always available manually. Click **Reapply** (`重新应用`) after updating to apply new translations.

If you use v4.2.3 or earlier, download and run [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) manually. Your settings carry over.

### PowerShell CLI

Run from PowerShell in the folder containing `regravity.exe`:

| Task | Command |
| --- | --- |
| List language codes | `.\regravity.exe locales` |
| Apply Simplified Chinese | `.\regravity.exe apply --locale zh-CN` |
| Keep English + session metrics | `.\regravity.exe apply --locale en --session-metrics` |
| Keep English + effort slider | `.\regravity.exe apply --locale en --effort-slider` |
| Check current status | `.\regravity.exe status` |
| Restore official version | `.\regravity.exe restore` |
| Show all options | `.\regravity.exe --help` |

### Build from source

Requires Windows, PowerShell 7, Go 1.26.3+, and the Wails v2 CLI:

```powershell
.\build.ps1 -Target gui
```

Outputs `build/bin/regravity.exe`.

## Troubleshooting

- **Missing WebView2 on startup** — Install the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) and relaunch `regravity.exe`.

---

## Disclaimer

1. This is an unofficial, community-maintained project and is not affiliated with, endorsed by, or authorized by Google or Antigravity.
2. Google Antigravity and related trademarks belong to their respective owners.
3. This tool is provided for personal and educational use. Please ensure compliance with relevant software terms of service.

[MIT License](./LICENSE) · [Translation credits and licenses](./assets/patches/TRANSLATION-NOTICES.txt)
