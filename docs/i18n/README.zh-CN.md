<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><em>反重力起飞，Regravity 让它落地——回归你的语言与掌控。</em></p>
  <p>面向 <strong>Google Antigravity</strong> 的轻量增强工具：在 Windows 上提供 18 种界面语言、对话控件、多账号切换与外部模型调度；另附跨平台免补丁插件，可直接在客户端内使用会话管理、用量统计、网络检测与安全护栏。</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="下载最新版 Windows x64 Regravity"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub 发布记录"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.41.1_tested-26344D?style=for-the-badge" alt="已验证适配 Antigravity App 2.41.1">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT 许可证"></a>
  </p>
  <p>
    <sub>
      <strong>简体中文</strong> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[快速上手](#快速上手) · [对话增强](#对话增强) · [账号与模型](#账号与模型) · [会话与网络](#会话与网络) · [独立插件](#独立插件) · [更新与还原](#更新与还原) · [命令行](#powershell)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="对话模型选择菜单与思考强度滑块"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="模型选择器右侧圆环上方展开的会话指标与模型剩余额度面板"></a>
</p>

<p align="center"><sub>对话模型选择菜单与思考强度滑块 · 会话指标与模型剩余额度</sub></p>

## 快速上手

Regravity 提供两种形态，可单独使用，也可以同时使用：
- **`regravity.exe`（Windows x64）**：单文件桌面设置工具，负责客户端界面语言、对话内控件、多账号切换、外部模型与调度，并自带会话和网络工具。应用完成后即可关闭。
- **[Antigravity 独立插件](#独立插件)（Windows / macOS / Linux，Antigravity 2.39+）**：免修改客户端，直接运行在 Antigravity 内部，客户端升级后无需重新配置。

[下载 regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) 双击运行（左下角支持切换 19 种设置窗口语言）：

1. **确认安装目录。** 若客户端装在自定义路径，点 **更改位置** 选择包含 `Antigravity.exe` 的文件夹。
2. **选择语言与功能。** 在 **界面语言** 选择需要的语言（或保持英文），在 **功能增强** 打开需要的开关。翻译仅覆盖界面文本，不改动输入内容与聊天记录。
3. **退出 Antigravity 并应用。** 保存工作、完全退出 Antigravity 后点击 **应用更改**。待客户端重新打开，即可关闭 Regravity。

> [!WARNING]
> 若关闭窗口后 Antigravity 仍留在系统托盘，请先从托盘彻底退出。**强制退出并重试** 可能中断正在进行的会话并丢失未保存的修改。

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity 设置窗口，显示 Antigravity v2.40.0、左侧导航栏以及已选简体中文"></a>
</p>

<p align="center"><sub>设置窗口（Antigravity 2.40.0）</sub></p>

## 对话增强

| 功能开关 | 作用 |
| --- | --- |
| **会话指标** | 悬停模型菜单旁的圆环，查看 5 小时和每周额度、重置时间、上下文占比、速度与缓存命中。 |
| **思考强度滑块** | 在模型菜单内直接拖动切换支持的思考档位。 |
| **悬浮状态条** | 切到其他窗口时仍能看到后台任务进度与待确认请求，点击任意一行直接回到对应会话。 |
| **对话消息图钉** | 在聊天中钉住重要消息或划词片段，在左侧跳转栏标亮定位、压缩后保留关键约束，或带图钉一键开启新对话。 |
| **压缩防遗忘** | 长对话压缩后的下一轮自动补充近期目标、未完成步骤、已钉约束与工作区上下文。 |
| **长任务完成提醒** | 较长的任务完成或异常中断时发送桌面通知与可选提示音。 |
| **安全护栏** | 执行高危终端命令或读写 `.env`、私钥等敏感文件前弹出二次确认。 |

前 4 项在点击 **应用更改** 时一并生效；后 3 项开关即时生效、无需重启，若同时启用了独立插件会自动去重，不会重复触发。

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="后台悬浮状态条：浅色展开卡片与折叠迷你丸，以及深色模式内置设置抽屉"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="模型菜单中的思考强度滑块，当前为高"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="模型菜单中的思考强度滑块，当前为极高"></a>
</p>

<p align="center"><sub>对比高与极高两个思考档位</sub></p>

## 账号与模型

> [!IMPORTANT]
> 需要修改客户端的功能（界面语言、对话控件、账号切换与外部模型）依赖已验证的 Windows 版本（当前为 **Antigravity 2.41.1**）。若日常依赖这些能力，建议等 Regravity 适配后再升级客户端；只读工具与独立插件不受客户端更新影响。

- **Google 账号**：在 Antigravity 登录后，于 **Google 账号** 点击 **保存当前账号**。可保存多个账号并排查看额度，点击 **切换并重启** 即可切换，本地项目与对话历史保持不变。
- **ChatGPT 与自定义服务**：在 **供应商和模型** 登录 ChatGPT、扫描本机模型网关，或添加兼容 OpenAI / Anthropic 协议的自定义服务；支持内联选模型、批量连通性测试、ChatGPT **快速模式** 以及按供应商开启 Orchestrator 执行。
- **模型调度**：在 **模型调度** 中分别配置 **主对话自动接力**（遇到限流、额度耗尽或服务端异常时按序切换备用模型）与 **子任务省额分流**（将只读探索与后台标题/摘要分流到更轻量的模型，不影响主对话上下文）。
- **独立开关与隐私**：关闭任意供应商都不会清空已保存的密钥和模型选择；左下角 **隐私打码** 会统一隐藏路径、账号、服务地址与日志，方便截图分享。

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="已保存的 Google 账号卡片，显示 ULTRA、PRO 与 FREE 等级标签及各模型组环形剩余额度"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="开启隐私打码后的供应商开关与内联模型选择"></a>
</p>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="GPT-6.2 Sol 快速模式悬停提示：2 倍速度和更高用量"></a><br>
        <sub>GPT-6.2 Sol 快速模式悬停提示：2 倍速度和更高用量</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator 模型配置：Gemini 4 Neon 负责规划、GPT-6.2 Sol 负责执行"></a><br>
        <sub>Orchestrator 模型配置：Gemini 4 Neon 负责规划、GPT-6.2 Sol 负责执行</sub>
      </p>
    </td>
  </tr>
</table>

## 会话与网络

以下工具全程只读，可直接在 `regravity.exe` 中打开（无需给客户端打补丁），也可以通过下方独立插件直接在 Antigravity 内使用。

- **会话用量**：查看 token 总量、缓存命中率、参考 API 费用、每日活跃趋势、按模型/工作区统计以及缓存健康提醒。
- **会话管理**：全文检索本地对话、定位命中内容、折叠思考与工具调用、管理收藏备注、导出 Markdown，或将旧会话移入回收站。
- **网络检测**：查看代理/TUN 与 IPv4/IPv6 出口地区、检测常用 AI 服务连通性、按需测速，并复制脱敏诊断报告。

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="会话用量看板：总 token、活跃热力图与每日趋势"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="深色模式下的会话管理：收藏、思考过程与工具调用开关"></a>
</p>

<p align="center">
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="58%" alt="网络检测：脱敏代理与 IPv4/IPv6 出口地区、带宽测速及 AI 服务连通性"></a>
</p>

## 独立插件

面向 **Windows、macOS 和 Linux**（需 **Antigravity 2.39+** 与 **Node.js 22.5+**），[`plugins/regravity`](../../plugins/regravity/README.zh-CN.md) 将 **会话管理**、**会话用量**、**网络检测**、**功能增强** 以及可供当前对话模型直接调用的工具（包含读写会话图钉）直接嵌入 Antigravity 侧栏与辅助栏，无需修改客户端。

- **Windows 用户使用 `regravity.exe`**：可直接在 **功能增强 → 配套插件与 Skill** 中按需开启（默认不自动安装，始终保留你本地修改过的文件，并可选随 Regravity 自动更新未改动文件）。
- **独立安装 / macOS / Linux**：复制下方提示词发送到任意 Antigravity 对话即可自动安装或更新：

```text
请帮我安装（或更新）Regravity 插件：先检查本机 Node.js 版本（建议 22.5+），然后从 https://github.com/wadewu-ml/regravity 仅拉取 plugins/regravity 目录，安装到本机 Antigravity 全局插件目录（macOS/Linux 为 ~/.gemini/config/plugins/regravity，Windows 为 %USERPROFILE%\.gemini\config\plugins\regravity），清理临时文件且不要手动修改 ~/.gemini/config/config.json。完成后确认插件与 regravity_studio 服务已就绪，并给我 [Regravity](customization://regravity) 管理链接。
```

手动安装步骤及与 `regravity.exe` 的差异对照见 **[Regravity 独立插件中文指南](../../plugins/regravity/README.zh-CN.md)**。

## 更新与还原

- **更新**：看到 **设置** 旁出现蓝点时可直接在线更新，或手动替换 `regravity.exe`。Antigravity 客户端更新后，打开 Regravity 即可一键载入或恢复上次的语言与功能设置。
- **还原**：保存工作、退出 Antigravity，进入 **设置 → 还原官方版本**。请勿删除安装目录下的 `resources/app.asar.clean-backup`。即时生效的钩子与配套插件均可在 **功能增强** 中单独关闭。

## PowerShell

可将 `en` 替换为 `.\regravity.exe locales` 列出的任意语言代码。

| 操作 | 命令 |
| --- | --- |
| 查看语言代码 | `.\regravity.exe locales` |
| 应用简体中文 | `.\regravity.exe apply --locale zh-CN` |
| 启用对话内控件 | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| 启用 / 停用外部模型 | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| 压缩防遗忘钩子 | `.\regravity.exe rehydrate --enable` / `--disable` |
| 配套插件管理 | `.\regravity.exe plugin --install` / `--update` / `--remove` |
| 状态 / 诊断 / 还原 | `.\regravity.exe status` / `doctor` / `restore` |

- **从源码构建**（Windows、PowerShell 7、Go 1.26.3+、Wails v2 CLI）：运行 `.\build.ps1 -Target gui`，产物生成在 `build/bin/regravity.exe`。

## 常见问题

- **启动时提示缺少 WebView2**：安装 [Microsoft Edge WebView2 运行时](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) 后重新打开 `regravity.exe`。

---

## 免责声明

1. 本项目为非官方社区维护工具，与 Google 或 Antigravity 无任何隶属、背书或授权关系。
2. Google Antigravity 及相关商标归其各自权利人所有。
3. 本工具仅供个人学习与研究使用，请自行遵守相关软件的使用条款。

[MIT 许可证](../../LICENSE) · [翻译来源与许可说明](../../assets/patches/TRANSLATION-NOTICES.txt)
