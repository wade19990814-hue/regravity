<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><em>反重力起飞，Regravity 让它落地——回归你的语言与掌控。</em></p>
  <p>面向 <strong>Google Antigravity</strong> 的轻量增强工具：在 Windows 上提供 18 种界面语言、对话控件、多账号切换、外部模型调度，以及本地会话、笔记、用量统计与网络检测；另附跨平台免补丁插件。</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="下载最新版 Windows x64 Regravity"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub 发布记录"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.41.3_tested-26344D?style=for-the-badge" alt="已验证适配 Antigravity App 2.41.3">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT 许可证"></a>
  </p>
  <p>
    <sub>
      <strong>简体中文</strong> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[快速上手](#快速上手) · [对话增强](#对话增强) · [账号与模型](#账号与模型) · [会话、笔记与网络](#会话笔记与网络) · [独立插件](#独立插件) · [更新与还原](#更新与还原)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="对话模型选择菜单与思考强度滑块"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="模型选择器右侧圆环上方展开的会话指标与模型剩余额度面板"></a>
</p>

<p align="center"><sub>对话模型选择菜单与思考强度滑块 · 会话指标与模型剩余额度</sub></p>

## 快速上手

Regravity 提供两种形态，可单独使用，也可以同时使用：
- **`regravity.exe`（Windows x64）**：单文件桌面工具，负责 18 种界面语言、对话控件、多账号切换、外部模型与调度，并内置会话、笔记与网络工具。应用后即可关闭。
- **[Antigravity 独立插件](#独立插件)（Windows / macOS / Linux，Antigravity 2.39+）**：免修改客户端，直接运行在 Antigravity 内部，客户端升级后自动保留。

[下载 regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) 双击运行：

1. **选择语言与功能。** 在 **界面语言** 选择需要的语言（或保持英文），在 **功能增强** 打开需要的开关。翻译仅覆盖界面文本，不改动输入内容与聊天记录。
2. **退出 Antigravity 并应用。** 彻底退出 Antigravity（包含系统托盘），点击 **应用更改**。重新打开客户端后即可关闭 Regravity。

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity 设置窗口，显示 Antigravity v2.41.3、左侧导航栏以及已选简体中文"></a>
</p>

<p align="center"><sub>设置窗口（Antigravity 2.41.3）</sub></p>

## 对话增强

| 功能开关 | 作用 |
| --- | --- |
| **会话指标** | 悬停模型菜单旁的圆环，查看 5 小时和每周额度、重置时间、上下文占比、速度与缓存命中。 |
| **思考强度滑块** | 在模型菜单内直接拖动切换支持的思考档位。 |
| **悬浮状态条** | 切到其他窗口时仍能看到后台任务进度与待确认请求，点击任意一行直接回到对应会话。 |
| **对话消息图钉** | 将重要消息、划词片段或自定义图钉固定到侧边跳转栏并精准定位段落；单击注入下一轮（`下轮 1×`），双击常驻每轮生效（`每轮生效`），或只携带图钉一键开启新对话。 |
| **压缩防遗忘** | 长对话压缩后的下一轮自动补充近期目标、未完成步骤、已钉约束与工作区上下文。 |
| **安全护栏** | 执行高危终端命令或读写 `.env`、私钥等敏感文件前弹出二次确认。 |

前 4 项在应用并重启后生效；**压缩防遗忘** 与 **安全护栏** 即时生效，且与独立插件自动去重。

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="后台悬浮状态条：浅色展开卡片与折叠迷你丸，以及深色模式内置设置抽屉"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="模型菜单中的思考强度滑块，当前为高"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="模型菜单中的思考强度滑块，当前为极高"></a>
</p>

<p align="center"><sub>对比高与极高两个思考档位</sub></p>

## 账号与模型

> [!IMPORTANT]
> 需要修改客户端的功能（界面语言、对话控件、账号切换与外部模型）依赖已验证的 Windows 版本（当前为 **Antigravity 2.41.3**）。只读工具与独立插件不受客户端更新影响。

- **Google 账号**：保存多个已登录账号，并排查看实时配额（自动识别订阅降级与配额错误），点击 **切换并重启** 即可无缝切换，本地项目与对话历史保持不变。
- **ChatGPT 与自定义服务**：登录 ChatGPT、扫描本机模型网关，或添加兼容 OpenAI / Anthropic 协议的自定义服务；支持内联选模型、连通性测试、ChatGPT **快速模式** 与 Orchestrator 执行。
- **模型调度**：分别配置 **主对话自动接力**（限流、额度耗尽或服务端异常时自动切换备用模型）与 **子任务省额分流**（将只读探索与后台标题/摘要分流到更轻量模型）。
- **隐私打码**：左下角 **隐私打码** 统一隐藏路径、账号、服务地址与日志，方便截图分享。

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

## 会话、笔记与网络

以下工具无需给客户端打补丁，可直接在 `regravity.exe` 中打开，也可以通过下方独立插件直接在 Antigravity 内使用。

- **会话管理与本地笔记**：全文检索本地对话、定位命中内容、折叠思考与工具调用、导出 Markdown 或回收旧会话。内置独立的 **笔记** 子页，支持本地新建、搜索、编辑、复制带元数据的 Markdown（自动记录时间、来源会话 ID/标题与所属项目），支持将图钉一键转为笔记，并可通过 Regravity Skill 与 MCP 工具直接被 Antigravity 读取和保存。
- **会话用量**：查看 token 总量、缓存命中率、参考 API 费用、每日活跃趋势、按模型/工作区统计以及缓存健康提醒。
- **网络检测**：查看代理/TUN 与 **IPv4 / IPv6** 出口地区（悬停显示运营商）、检测常用 AI 服务连通性、按需测速并复制脱敏报告。

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="会话用量看板：总 token、活跃热力图与每日趋势"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="深色模式下的会话管理：收藏、思考过程与工具调用开关"></a>
</p>

<p align="center">
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="深色模式下的本地笔记页面：搜索、所属项目与来源会话标签、Markdown 正文及复制/跳转操作"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="网络检测：脱敏代理与 IPv4/IPv6 出口地区、带宽测速及 AI 服务连通性"></a>
</p>

## 独立插件

面向 **Windows、macOS 和 Linux**（需 **Antigravity 2.39+** 与 **Node.js 22.5+**），[`plugins/regravity`](../../plugins/regravity/README.zh-CN.md) 将 **会话管理**、**会话用量**、**网络检测**、**功能增强** 以及可供当前模型直接调用的 Skill / MCP 工具（读写 **会话图钉** 与 **本地笔记**）直接嵌入 Antigravity，无需修改客户端。

- **Windows 用户使用 `regravity.exe`**：在 **功能增强 → Regravity 配套插件** 中按需开启（始终保留本地修改，覆盖前先弹窗确认并移入回收站备份）。
- **独立安装 / macOS / Linux**：复制下方提示词发送到任意 Antigravity 对话即可自动安装或更新：

```text
请帮我安装（或更新）Regravity 插件：先检查本机 Node.js 版本（建议 22.5+），然后从 https://github.com/wadewu-ml/regravity 仅拉取 plugins/regravity 目录，安装到本机 Antigravity 全局插件目录（macOS/Linux 为 ~/.gemini/config/plugins/regravity，Windows 为 %USERPROFILE%\.gemini\config\plugins\regravity），清理临时文件且不要手动修改 ~/.gemini/config/config.json。完成后确认插件与 regravity_studio 服务已就绪，并给我 [Regravity](customization://regravity) 管理链接。
```

手动安装步骤及与 `regravity.exe` 的差异对照见 **[Regravity 独立插件中文指南](../../plugins/regravity/README.zh-CN.md)**。

## 更新与还原

- **更新**：看到 **设置** 旁出现蓝点时可直接在线更新，或手动替换 `regravity.exe`。客户端更新后，重新打开 Regravity 即可一键恢复上次的语言与功能设置。
- **还原**：退出 Antigravity 后进入 **设置 → 还原官方版本**（请保留 `resources/app.asar.clean-backup`）。即时钩子与配套插件可在 **功能增强** 中单独关闭。

<details>
<summary>PowerShell 命令行、源码构建与常见问题</summary>

可将 `en` 替换为 `.\regravity.exe locales` 列出的任意语言代码：

| 操作 | 命令 |
| --- | --- |
| 查看语言代码 | `.\regravity.exe locales` |
| 应用简体中文 | `.\regravity.exe apply --locale zh-CN` |
| 启用对话内控件 | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| 启用 / 停用外部模型 | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| 压缩防遗忘钩子 | `.\regravity.exe rehydrate --enable` / `--disable` |
| 配套插件管理 | `.\regravity.exe plugin --install` / `--update` / `--remove` |
| 状态 / 诊断 / 还原 | `.\regravity.exe status` / `doctor` / `restore` |

- **从源码构建**（Windows、PowerShell 7、Go 1.26.3+、Wails v2 CLI）：运行 `.\build.ps1 -Target gui` → `build/bin/regravity.exe`。
- **启动时提示缺少 WebView2**：安装 [Microsoft Edge WebView2 运行时](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) 后重新打开 `regravity.exe`。

</details>

---

## 免责声明

1. 本项目为非官方社区维护工具，与 Google 或 Antigravity 无任何隶属、背书或授权关系。
2. Google Antigravity 及相关商标归其各自权利人所有。
3. 本工具仅供个人学习与研究使用，请自行遵守相关软件的使用条款。

[MIT 许可证](../../LICENSE) · [翻译来源与许可说明](../../assets/patches/TRANSLATION-NOTICES.txt)
