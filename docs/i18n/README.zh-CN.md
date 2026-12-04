<div align="center">
  <img src="../../frontend/dist/appicon.png" width="68" height="68" alt="Regravity 图标">
  <h1>Regravity</h1>
  <p><em>反重力起飞，Regravity 让它落地——回归你的语言与掌控。</em></p>
  <p>便携工具 Regravity 为 Windows 版 <strong>Google Antigravity</strong> 提供 18 个翻译包、会话指标与模型额度、思考强度滑块、后台悬浮状态条、本地会话用量与会话管理，以及 Google 多账号切换、ChatGPT 订阅模型与自定义 OpenAI 兼容服务。设置窗口支持 19 种语言。</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-0F9D58?style=flat&logo=windows&logoColor=white" alt="下载最新版 Windows x64 Regravity"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-18181B?style=flat&logo=github" alt="GitHub 发布记录"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.38.0_tested-18181B?style=flat" alt="已验证适配 Antigravity App 2.38.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-18181B?style=flat" alt="MIT 许可证"></a>
  </p>
  <p>
    <sub>
      <strong>简体中文</strong> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

<br>

<p align="center">
  <a href="../images/language-settings.webp">
    <img src="../images/language-settings.webp" width="580" alt="Regravity 设置窗口，显示 Antigravity v2.37.0、左侧导航栏以及已选简体中文">
  </a>
  <br>
  <sub>Regravity 设置窗口，图中客户端为 Antigravity 2.37.0。</sub>
</p>

## 核心能力

- **18 个翻译包，不碰对话内容** — 翻译设置、对话区控件、模型菜单、原生菜单与退出提示，完全不改动用户输入与聊天记录。
- **会话指标与模型额度** *（可选）* — 在模型选择器右侧增加自适应胶囊（宽栏自动展开显示当前模型额度与流式输出速度，也可在弹窗右上角一键切换为极简圆环），悬停即看上下文已用、流式输出速度、含思考总速度、缓存命中率、首 token 延迟与本地重置时间。
- **思考强度滑块** *（可选）* — 在模型选择菜单中为支持调节的模型嵌入胶囊滑块，拖动即切档位。
- **后台悬浮状态条** *（可选）* — Antigravity 切到后台时，用置顶小浮条展示运行中、待确认、已完成与出错会话；点击直达对应对话，支持折叠为紧凑迷你丸，并可在内置设置抽屉调节透明度、置顶、前台常驻与声音提醒。
- **上下文压缩后自动恢复** *（可选）* — 通过 Antigravity 原生 `PreInvocation` 钩子，在长对话发生上下文压缩后自动回注关键目标与活跃文件上下文（无需修改客户端，开启即生效）。
- **会话用量与本地会话管理** *（内置只读）* — 在 **会话用量** 中查看总 token、缓存命中率、活跃热力图与每日趋势；在 **会话管理** 中全文搜索、按项目分组、阅读对话（支持折叠思考过程与一键隐藏工具调用）、收藏并添加备注、导出干净 Markdown，以及批量移入回收站清理。
- **供应商和模型** *（可选）* — 支持 Google 多账号切换（共用本地项目与历史，并直接在工具内查看各账号订阅等级 `FREE` / `PRO` / `ULTRA` 与剩余额度）、ChatGPT 订阅模型（含快速模式）以及自定义 OpenAI 兼容服务，两者均支持独立启用为 Orchestrator 执行模型。
- **独立组合，逐字节还原** — 各项增强功能均可单独启用并兼容官方英文界面；应用后无需常驻后台，保留与当前 Antigravity 版本匹配的干净备份即可逐字节还原。

## 快速上手

在左侧栏底部可以选择设置窗口的语言；其上方的 **隐私打码** 开关可跨页面隐藏路径、账号、服务地址、会话用量、会话记录与日志，方便截图分享；左侧 **设置** 中还可将 **外观主题** 切换为 **跟随系统**、**浅色** 或 **深色**。

### 应用设置

1. 双击运行 `regravity.exe`。若未自动识别正确目录，点 **更改位置** 选择包含 `Antigravity.exe` 的文件夹。
2. 在 **界面语言** 中选择目标语言（只想保留英文界面并开启可选功能时，选 **English** 即可）。
3. 切换到左侧 **功能增强**，按需开启 **会话指标**、**思考强度滑块**、**悬浮状态条** 或 **上下文压缩后自动恢复**。
4. 保存工作并退出 Antigravity，点击右下角 **应用更改**。Antigravity 会按新设置重新打开（也可点 **打开 Antigravity** 启动），之后即可关闭本工具。

> [!WARNING]
> 若提示 Antigravity 仍在运行，请先保存工作并正常退出。使用 **强制退出并重试** 会中断进行中的会话，可能导致未保存的编辑丢失。

### 重新应用与还原

- **重新应用** — Regravity 的更新涉及翻译或增强功能时，点击 **重新应用** 即可生效。
- **还原官方版本** — 先退出 Antigravity，打开左侧 **设置**，点击 **还原官方版本** 并确认，即可移除所选安装中的翻译和各项增强功能。

> [!IMPORTANT]
> 首次应用时，工具会在 Antigravity 安装目录自动备份原文件至 `resources/app.asar.clean-backup`。如需日后还原，请保留该文件。

## 可选功能

### 会话指标与模型额度

- **发送首条消息前即可查额度** — 悬停在模型选择器右侧圆环或展开胶囊上，即可查看 Google 各模型组在 5 小时和每周周期的剩余额度，当前使用的模型组会高亮。停在百分比上可查看本地重置时间。
- **产生模型调用后显示实时指标** — 对话记录到模型调用后，控件反映估算上下文占比，面板上方自动填充 **上下文已用**（已用 token / 总容量与占比）、**流式输出速度**、**含思考总速度**、**缓存命中率** 与 **首 token 延迟**。单击可固定或收起，点击面板右上角 **自动展开 / 极简圆环** 按钮可切换显示方式。Regravity 会记住你的选择。
- **多面板独立统计** — 分屏、侧问和子智能体面板各自读取对应会话最近一次有数据的本地记录，缺失项显示为 `—`。

<p align="center">
  <a href="../images/session-quota-before-first-call.webp">
    <img src="../images/session-quota-before-first-call.webp" width="420" alt="模型选择器右侧圆环上方展开的会话指标与模型剩余额度面板">
  </a>
  <br>
  <sub>新对话即可直接查看各模型组剩余额度；产生首次调用后上方指标自动填充。</sub>
</p>

### 思考强度滑块

开启 **思考强度滑块** 并应用更改后，打开 Antigravity 模型选择菜单，支持直接调节思考强度的模型会在 **查看用量** 上方显示滑块——拖动档位预览，松手即生效。

<p align="center">
  <a href="../images/thinking-effort-high.webp">
    <img src="../images/thinking-effort-high.webp" height="340" alt="模型菜单中的思考强度滑块，当前为高">
  </a>
  &nbsp;&nbsp;
  <a href="../images/thinking-effort-max.webp">
    <img src="../images/thinking-effort-max.webp" height="340" alt="模型菜单中的思考强度滑块，当前为极高">
  </a>
  <br>
  <sub>常规档位（高）与高亮最高档位（极高），直接在模型菜单中拖动切换。</sub>
</p>

### 悬浮状态条

在左侧 **功能增强** 中开启 **悬浮状态条** 并应用更改即可使用：

- **后台状态一览与直达** — 当 Antigravity 处于后台时，悬浮条以紧凑双行列表展示运行中、待确认、已完成和出错会话（带状态图标、耗时计时与工作区标签），点击任意条目即可唤起 Antigravity 并直达该会话。
- **折叠迷你丸、清理与智能隐藏** — 支持收起为仅显示各状态数量的迷你丸、自由拖动定位（尺寸变化时自动贴近所在显示器边缘）、单条忽略或一键清空已完成项；手动隐藏后会保持安静，直到有会话待确认、完成或出错时再次提醒。
- **内置设置抽屉** — 点击浮条上的齿轮图标，可实时调节 **透明度**（55%–100%，收起抽屉后悬停自动恢复 100%）、**总是置顶**、**前台常驻显示** 与 **声音提醒**。

<p align="center">
  <a href="../images/floating-hud.webp">
    <img src="../images/floating-hud.webp" width="600" alt="悬浮状态条浅色卡片与折叠迷你丸，以及深色模式下展开的内置设置抽屉">
  </a>
  <br>
  <sub>浅色悬浮条（展开列表与迷你丸）与深色内置设置抽屉。</sub>
</p>

### 上下文压缩后自动恢复

在设置窗口中切换 **上下文压缩后自动恢复** 即可立即生效，无需点击 **应用更改**，也不需要重启 Antigravity：

- **无侵入钩子与自动运行时** — 开启后按 `Node.js → Python 3 → PowerShell` 顺序自动选用本机运行时，向 `~/.gemini/config/hooks.json` 无损添加 `regravity-compact-rehydrate`（`PreInvocation`）条目并写入配套脚本，保留已有的其他自定义钩子。关闭开关会同步清理该条目与脚本（**还原官方版本** 仅恢复客户端文件，不影响钩子配置）。
- **仅在发生新压缩时回注一次** — 普通轮次直接空返 `{}`，几乎无开销；仅当会话记录出现新的上下文压缩事件时，才将裁剪后的锚点摘要（首条初始需求 + 压缩前最近数条用户需求、近期修改与查看的文件、近期关键动作）注入一次，避免重复灌水，并跳过开启前较早的历史压缩。
- **自动脱敏与按需开启** — 回注前会自动抹除常见密钥与凭据（如 Bearer Token、API Key、私钥等）并限制总长度（默认上限 16 KB）。若原生压缩在你的对话中衔接已足够稳定，可保持关闭；长对话经常忘掉早期约束或重复找文件时再开启。

### 供应商和模型

> [!IMPORTANT]
> **Google 账号切换** 与 **第三方模型接入** 依赖已校验的客户端版本（当前为 Windows x64 版 **Antigravity 2.38.0**）。Antigravity 发布新版本后、在 Regravity 适配版推出前，这两项功能可能暂时不受支持（界面翻译与其他增强通常不受影响）。如果日常强依赖账号切换或第三方模型，建议先等 Regravity 适配后再谨慎更新 Antigravity。

在左侧栏打开 **Google 账号** 或 **供应商和模型**，即可为 Windows x64 版 Antigravity 2.38.0 启用对应功能：

- **Google 多账号与 ChatGPT 订阅** — 在 Antigravity 内登录 Google 后，到 Regravity 点 **保存当前账号**。已保存账号会直接显示订阅等级徽章（`FREE`、`PRO`、`ULTRA`）以及各模型组剩余额度与重置时间，无需先切号即可查看可用余量，确认后点 **切换并重启** 即可切换。登录 ChatGPT 时，添加账号时可用默认浏览器登录，或复制链接到本机其他浏览器；所有 Google 账号共用本机原有的项目与对话记录。在 **模型** 中勾选订阅模型并应用重启后，即可在聊天菜单随时切换。如需 Neon 规划、GPT 执行，请在应用前勾选 **允许 Orchestrator 使用 ChatGPT 订阅模型执行任务**（需当前 Google 账号具备 Orchestrator 权限）。如需添加其他 Google 账号，点 **添加 Google 账号** 会先自动保存当前账号并重启 Antigravity 进入登录页，在客户端内登录后，Regravity 会自动保存新账号。
- **自定义 OpenAI 兼容服务** — 在 **供应商 → 自定义服务** 填写名称和 API 地址，服务要求鉴权时再填写密钥（免鉴权服务可留空），协议默认 **Chat Completions**，也可选 **Responses**（本机网关支持回环地址，如 Magpie 的 `http://127.0.0.1:3425/v1`）。在 **模型** 页获取列表或手动添加模型 ID，跨服务多选标签并可点击 **测试已选模型** 批量检测聊天与工具调用，确认后一次应用即可在聊天切换；在 **模型设置** 中可自定义显示名称、测试单个模型或覆盖上下文长度（留空采用服务报告值，未报告时默认 8,192 tokens）。如需将自定义服务模型也用作 Orchestrator 执行模型，可在应用前独立勾选 **允许 Orchestrator 使用自定义服务模型执行任务**，并在 **模型设置** 中确认上下文长度（需当前 Google 账号具备 Orchestrator 权限）。
- **独立开关、快速模式与隐私打码** — ChatGPT 订阅与每个自定义服务各有独立开关；新增服务默认关闭，首次勾选模型后标记为「待启用」，点击 **应用并重启** 生效，点击 **取消更改** 则丢弃待应用的改动。停用仅隐藏聊天中的模型，保留账号、密钥、勾选及先前的 Orchestrator 执行模型设置。支持加速的 ChatGPT 模型可点输入框模型名旁的闪电切换 **快速模式**（空心关、实心开，会消耗更多订阅额度，悬停可看倍率与用量提示，按账号和模型记忆，独立于思考强度）。左侧栏底部还提供全局 **隐私打码** 开关，可一键隐藏安装路径、账号、服务地址、会话用量、会话记录与日志。
- **数据去向、切换与账号清理** — 使用订阅模型或自定义服务时，对话历史、相关代码与工具结果会通过对应账号或密钥发送至 OpenAI 或所选地址。切换 ChatGPT 账号会先弹确认且无需重启（进行中的工具调用仍向发起账号回传）；切换 Google 账号需点击 **切换并重启**。关闭功能或还原官方版会保留本地条目与授权：断开 ChatGPT 请在 Regravity 中移除。移除已保存的 Google 账号会清除 Regravity 中的副本。在 Antigravity 内退出可结束当前 Google 登录。

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="580" alt="已保存的 Google 账号列表，显示 ULTRA、PRO、FREE 订阅等级徽章与分组配额进度条"></a>
  <br>
  <sub>已保存的 Google 账号订阅等级徽章与各模型组配额总览（已开启隐私打码）。</sub>
</p>

<p align="center">
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="隐私打码后的供应商账号与开关"></a>
  <a href="../images/model-selection.webp"><img src="../images/model-selection-preview.webp" width="49%" alt="多选要在聊天中使用的模型"></a>
</p>

<table>
  <tr>
    <td width="35%" valign="top">
      <p align="center">
        <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="305" alt="聊天中的模型选择菜单与思考强度滑块"></a><br>
        <sub>聊天中的模型选择菜单与思考强度滑块</sub>
      </p>
    </td>
    <td width="65%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="GPT-6.2 Sol 快速模式的悬停提示：2 倍速度，用量更多"></a><br>
        <sub>GPT-6.2 Sol 快速模式的悬停提示：2 倍速度，用量更多</sub>
      </p>
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator 设置：Gemini 4 Neon 负责规划，GPT-6.2 Sol 负责执行"></a><br>
        <sub>Orchestrator 设置：Gemini 4 Neon 负责规划，GPT-6.2 Sol 负责执行</sub>
      </p>
    </td>
  </tr>
</table>

### 会话用量与本地会话管理

这两个视图内置在 Regravity 中，以只读方式读取本地 Antigravity 数据，无需修改客户端或重启：

- **会话用量** — 扫描本地会话数据库，汇总 token 总量、缓存命中率、活跃热力图、每日趋势，以及按模型和工作区的用量分布。
- **会话管理** — 支持标题、对话内容与代码的全文搜索，按工作区筛选与多维排序（最近活跃、最早创建、按项目分组、占用空间、消息数）；阅读器支持展开/折叠思考过程、自动合并连续工具调用，以及与复制/导出 `.md` 联动的 **显示工具** 开关；支持消息级与整会话收藏（含可搜索备注），并支持单条或批量移入 Windows 回收站清理。

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="浅色模式下的会话用量看板，包含 token 汇总、活跃热力图与每日趋势"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="深色模式下的本地会话管理，包含收藏、思考过程与工具显示开关"></a>
  <br>
  <sub>会话用量看板（浅色模式）与本地会话管理阅读器（深色模式）。</sub>
</p>

## 更新与命令行

### 更新说明

- **Antigravity 更新后** — 若翻译或增强组件消失，请先核对顶部已验证的客户端版本，再重新打开工具应用设置即可。注意：**Google 账号切换** 与 **第三方模型接入** 在 Antigravity 新版本发布后、Regravity 适配版推出前可能暂时不受支持；依赖这两项功能时建议谨慎更新 Antigravity。
- **工具自动检查更新** — 启动时根据上次检查结果决定是否查询 GitHub，成功后至少间隔 6 小时再查。左侧 **设置** 出现蓝点表示有新版本，点开可查看更新说明并就地更新重启。可在 **设置** 中关闭自动检查，或随时点击 **检查更新** 手动检查。

如果工具内无法更新，请下载新版 [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)，退出 Regravity 后替换原 EXE。原有设置会保留。

### 命令行用法

在 `regravity.exe` 所在目录打开 PowerShell：

下面的供应商开关命令也会把 Antigravity 界面设为英文。要保留简体中文，请把 `en` 换成 `zh-CN`。

| 操作 | 命令 |
| --- | --- |
| 列出语言代码 | `.\regravity.exe locales` |
| 应用简体中文 | `.\regravity.exe apply --locale zh-CN` |
| 官方英文 + 会话指标 | `.\regravity.exe apply --locale en --session-metrics` |
| 官方英文 + 思考强度滑块 | `.\regravity.exe apply --locale en --effort-slider` |
| 官方英文 + 悬浮状态条 | `.\regravity.exe apply --locale en --floating-hud` |
| 启用供应商和模型 | `.\regravity.exe apply --locale en --account-models` |
| 停用供应商和模型 | `.\regravity.exe apply --locale en --account-models=false` |
| 开启上下文压缩后自动恢复 | `.\regravity.exe rehydrate --enable` |
| 关闭上下文压缩后自动恢复 | `.\regravity.exe rehydrate --disable` |
| 输出脱敏诊断信息（JSON） | `.\regravity.exe doctor` |
| 查看当前设置 | `.\regravity.exe status` |
| 还原官方版本 | `.\regravity.exe restore` |
| 查看全部参数 | `.\regravity.exe --help` |

### 从源码构建

需要 Windows、PowerShell 7、Go 1.26.3+ 及 Wails v2 CLI：

```powershell
.\build.ps1 -Target gui
```

产物输出至 `build/bin/regravity.exe`。

## 常见问题

- **启动时提示缺少 WebView2** — 请安装 [Microsoft Edge WebView2 运行时](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) 后重新运行 `regravity.exe`。

---

## 免责声明

1. 本项目为开源社区维护的非官方本地化工具，与 Google 或 Antigravity 官方无关。
2. Antigravity 及相关商标版权归原权利人所有。
3. 本工具仅供学习交流及个人使用，请在遵循相关软件使用协议的前提下合理使用。

[MIT 许可证](../../LICENSE)
