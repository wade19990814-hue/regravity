<div align="center">
  <img src="../../frontend/dist/appicon.png" width="68" height="68" alt="Regravity 图标">
  <h1>Regravity</h1>
  <p><em>反重力起飞，Regravity 让它落地——回归你的语言与掌控。</em></p>
  <p>面向 Windows 版 <strong>Google Antigravity</strong> 的便携增强工具：提供 18 个翻译包、会话指标与模型额度、思考强度滑块、后台悬浮状态条、会话用量与会话管理、按需网络检测、Google 多账号切换，以及 ChatGPT 订阅与自定义 OpenAI 兼容模型。设置窗口支持 19 种语言。</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-0F9D58?style=flat&logo=windows&logoColor=white" alt="下载最新版 Windows x64 Regravity"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-18181B?style=flat&logo=github" alt="GitHub 发布记录"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.39.0_tested-18181B?style=flat" alt="已验证适配 Antigravity App 2.39.0">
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

- **18 个翻译包** — 翻译菜单、设置、对话控件与弹窗，完全不改动用户输入和聊天记录。
- **会话指标与模型额度** *（可选）* — 模型选择器右侧自适应胶囊/圆环，展示 5 小时与每周剩余额度、上下文已用、流式/总速度、缓存命中率、首 token 延迟与本地重置时间。
- **思考强度滑块** *（可选）* — 在模型菜单内直接嵌入档位滑块，拖动即切。
- **后台悬浮状态条** *（可选）* — Antigravity 切到后台时置顶展示运行中、待确认、已完成与出错会话，点击直达对话，支持迷你丸折叠与透明度/置顶/提示音调节。
- **上下文压缩后自动恢复** *（可选）* — 注册原生 `PreInvocation` 钩子，长对话压缩后自动回注关键目标与活跃文件上下文（无需修改客户端或重启）。
- **供应商和模型** *（可选）* — 支持 Google 多账号切换（共用本地历史，工具内直接查 `FREE`/`PRO`/`ULTRA` 等级与剩余额度）、ChatGPT 订阅模型（含快速模式）及自定义 OpenAI 兼容服务，均支持作为 Orchestrator 执行模型。
- **会话用量与会话管理** *（内置只读）* — 查看 token 汇总、活跃热力图、每日趋势与可筛选近期会话；全文搜索、Markdown 渲染阅读（可折叠思考与工具调用）、收藏备注、导出 `.md` 与移入回收站清理。
- **网络检测** *（内置按需）* — 自动识别系统/环境变量代理与 TUN 虚拟网卡，检测 IPv4/IPv6 双栈出口与受限/冲突预警，提供「仅测 AI」（Google、Antigravity API、Gemini、ChatGPT、Claude、Grok、Meta AI、Perplexity、GitHub 及已启用自定义服务）与「完整检测」（含主流流媒体），内置独立按需带宽测速与脱敏报告复制。
- **独立组合，逐字节还原** — 各项增强均可单独开关并兼容官方英文界面；应用后可直接关闭本工具，随时通过干净备份逐字节还原。

## 快速上手

左侧栏底部可切换设置窗口语言与 **隐私打码**（跨页面隐藏路径、账号、服务地址、IP 与日志）；左侧 **设置** 中可切换 **外观主题**（跟随系统 / 浅色 / 深色）。

1. 双击运行 `regravity.exe`。若未自动识别目录，点 **更改位置** 选择包含 `Antigravity.exe` 的文件夹。
2. 在 **界面语言** 选择目标语言（或保留 **English**）。
3. 在 **功能增强** 按需开启 **会话指标**、**思考强度滑块**、**悬浮状态条** 或 **上下文压缩后自动恢复**。
4. 保存工作并退出 Antigravity，点右下角 **应用更改**。Antigravity 会按新设置重新打开，之后可关闭本工具。

- **重新应用** — Regravity 更新后若涉及翻译或增强改动，点 **重新应用** 即可生效。
- **还原官方版本** — 退出 Antigravity，在左侧 **设置** 点击 **还原官方版本**。请保留安装目录下的 `resources/app.asar.clean-backup` 以便还原。

> [!WARNING]
> 应用或还原前请先保存工作并正常退出 Antigravity。**强制退出并重试** 会中断进行中的会话，可能导致未保存编辑丢失。

## 功能详解

### 会话指标、思考滑块与悬浮状态条

- **会话指标与额度**：悬停模型选择器右侧胶囊/圆环即可查看各模型组剩余额度；产生首次调用后自动显示上下文占比、速度、缓存命中率与首 token 延迟，可在弹窗右上角切换 **自动展开 / 极简圆环**。
- **思考强度滑块**：在模型菜单的 **查看用量** 上方拖动档位预览，松手即生效。
- **悬浮状态条**：后台展示对话状态与耗时，点击跳转回对应会话，支持折叠迷你丸与内置设置抽屉。
- **压缩后自动恢复**：直接写入 `~/.gemini/config/hooks.json`（自动选择 `Node.js → Python 3 → PowerShell`），回注前自动脱敏常见凭据。

<p align="center">
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="380" alt="模型选择器右侧圆环上方展开的会话指标与模型剩余额度面板"></a>
  &nbsp;&nbsp;
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" height="290" alt="模型菜单中的思考强度滑块，当前为高"></a>
  &nbsp;&nbsp;
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" height="290" alt="模型菜单中的思考强度滑块，当前为极高"></a>
</p>

<p align="center">
  <a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="580" alt="后台悬浮状态条：浅色展开卡片与折叠迷你丸，以及深色模式内置设置抽屉"></a>
</p>

### 供应商和模型

> [!IMPORTANT]
> Google 账号切换与外部模型接入需要与已验证的 Antigravity 版本匹配（当前为 Windows x64 **2.39.0**）。若重度依赖这两项功能，建议等 Regravity 适配新版后再升级 Antigravity。

- **Google 多账号**：在 Antigravity 登录后，于 **Google 账号** 点击 **保存当前账号**；点 **添加 Google 账号** 可继续添加更多账号（共用本地项目与对话历史），支持查看 `FREE`/`PRO`/`ULTRA` 订阅等级与额度并通过 **切换并重启** 切换。
- **ChatGPT 与自定义服务**：在 **供应商和模型** 登录 ChatGPT 或添加自定义 OpenAI 兼容服务（支持 **Chat Completions** 与 **Responses**，以及本地回环网关）；勾选模型后可点 **测试所选模型** 批量验证，支持为 ChatGPT 模型开启 **快速模式**，并可按供应商独立开启 Orchestrator 执行。
- **独立开关与隐私**：每个供应商独立控制，关闭时保留配置与所选模型；侧栏底部的 **隐私打码** 会同步隐藏路径、账号、服务地址、IP 与日志。

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="560" alt="已保存的 Google 账号列表，显示 ULTRA、PRO 与 FREE 等级标签和各模型组剩余额度条"></a>
</p>

<p align="center">
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="开启隐私打码后的供应商开关"></a>
  <a href="../images/model-selection.webp"><img src="../images/model-selection-preview.webp" width="49%" alt="在模型列表中勾选多个对话模型"></a>
</p>

<table>
  <tr>
    <td width="35%" valign="top">
      <p align="center">
        <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="305" alt="对话模型选择菜单与思考强度滑块"></a><br>
        <sub>对话模型选择菜单与思考强度滑块</sub>
      </p>
    </td>
    <td width="65%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="GPT-6.2 Sol 快速模式悬停提示：2 倍速度和更高用量"></a><br>
        <sub>GPT-6.2 Sol 快速模式悬停提示：2 倍速度和更高用量</sub>
      </p>
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator 模型配置：Gemini 4 Neon 负责规划、GPT-6.2 Sol 负责执行"></a><br>
        <sub>Orchestrator 模型配置：Gemini 4 Neon 负责规划、GPT-6.2 Sol 负责执行</sub>
      </p>
    </td>
  </tr>
</table>

### 会话用量、会话管理与网络检测

以下三项直接运行在 Regravity 内，不修改 Antigravity 客户端、无常驻后台开销：

- **会话用量**：只读扫描本地数据库，展示总 token、缓存命中率、活跃热力图、每日趋势、模型分布与可按工作区/模型/关键词筛选的近期会话。
- **会话管理**：支持全文搜索、按项目分组、Markdown 渲染阅读（思考与工具调用可折叠）、收藏备注、导出 `.md` 与批量移入回收站清理。
- **网络检测**：自动识别系统/环境变量代理与 TUN 虚拟网卡（也支持指定本地代理对比），检查 IPv4/IPv6 双栈出口与受限/地区冲突预警；提供 **仅测 AI**（Google、Antigravity API、Gemini、ChatGPT、Claude、Grok、Meta AI、Perplexity、GitHub 及已启用自定义服务）与 **完整检测**（含 YouTube、Netflix、Disney+、Spotify、TikTok、Google Search），内置独立按需带宽测速与一键复制脱敏报告。

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="会话用量看板：总 token、活跃热力图与每日趋势"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="深色模式下的会话管理：收藏、思考过程与工具调用开关"></a>
</p>

## 更新、命令行与源码构建

- **自动更新**：启动时按需检查 GitHub Releases（成功检查后至少间隔 6 小时，可在 **设置** 开关）。侧栏 **设置** 出现蓝点即表示有新版本，弹窗支持按当前语言渲染 Markdown 更新说明并原地更新。Antigravity 更新后重新打开本工具再应用即可。
- **PowerShell 命令行**（可将 `en` 替换为 `.\regravity.exe locales` 列出的任意语言代码）：

| 操作 | 命令 |
| --- | --- |
| 查看语言代码 | `.\regravity.exe locales` |
| 应用简体中文 | `.\regravity.exe apply --locale zh-CN` |
| 保留英文并启用增强项 | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| 启用 / 停用供应商和模型 | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| 开启 / 关闭压缩后恢复钩子 | `.\regravity.exe rehydrate --enable` / `--disable` |
| 查看状态 / 诊断 / 还原 | `.\regravity.exe status` / `doctor` / `restore` |

- **从源码构建**（Windows、PowerShell 7、Go 1.26.3+、Wails v2 CLI）：执行 `.\build.ps1 -Target gui`，产物位于 `build/bin/regravity.exe`。

## 常见问题

- **启动时提示缺少 WebView2** — 安装 [Microsoft Edge WebView2 运行时](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) 后重新运行 `regravity.exe`。

---

## 免责声明

1. 本项目为非官方社区维护工具，与 Google 或 Antigravity 无任何隶属、背书或授权关系。
2. Google Antigravity 及相关商标归其各自权利人所有。
3. 本工具仅供个人学习与研究使用，请自行遵守相关软件的使用条款。

[MIT 许可证](../../LICENSE) · [翻译来源与许可说明](../../assets/patches/TRANSLATION-NOTICES.txt)
