<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><em>反重力起飞，Regravity 让它落地——回归你的语言与掌控。</em></p>
  <p><strong>在 Google Antigravity 里切换多源模型、接续 Codex / Claude Code / Cursor / OpenCode 任务，并把关键决定带到每一轮与新对话。</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="下载最新版 Windows x64 Regravity"></a>
    <a href="#独立插件"><img src="https://img.shields.io/badge/Plugin-免补丁_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="跨平台免补丁 Antigravity 插件"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub 发布记录"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.43.0_tested-26344D?style=for-the-badge" alt="已验证适配 Antigravity App 2.43.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT 许可证"></a>
  </p>
  <p>
    <sub>
      <strong>简体中文</strong> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[快速上手](#快速上手) · [对话内增强](#对话内增强) · [账号与模型](#账号外部模型与调度) · [会话与笔记](#会话管理本地笔记与网络) · [独立插件](#独立插件) · [更新与还原](#更新与还原)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#账号外部模型与调度">在同一菜单切换 Gemini、ChatGPT 和 Claude</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="对话模型选择菜单与思考强度滑块"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#独立插件">把 Codex 会话无缝交接到 Antigravity</a></strong><br>
      <sub>独立插件 · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-zh.webp"><img src="../images/handoff-zh.webp" width="100%" alt="把 Codex 会话交接到 Antigravity 继续"></a><br>
      <strong><a href="#对话内增强">用图钉把关键要求带入新对话</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="对话内消息图钉弹窗：左侧跳转栏入口、常驻与下轮 1x 注入胶囊、自定义图钉与带图钉开新对话"></a>
    </td>
  </tr>
</table>

## 快速上手

按你的平台选择合适的使用方式——两者共用同一份本地图钉与笔记，在 Windows 上也可无缝配合：

| 使用方式 | 支持平台 | 适合场景 |
| --- | --- | --- |
| **[免补丁独立插件](#独立插件)** | Windows / macOS / Linux（`Antigravity 2.39+`） | 接续 Codex / Claude Code / Cursor / OpenCode 会话、检索本地会话与笔记、用量统计、网络检测、压缩防遗忘/安全护栏与对话工具；不修改客户端，升级自动保留。 |
| **[Windows 桌面工具（`regravity.exe`）](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)** | Windows x64（`Antigravity 2.43.0`） | 18 种界面语言、额度圆环、思考强度滑块、对话消息图钉、悬浮状态条、Google 多账号切换、ChatGPT/自定义模型服务与实时模型调度。 |
| **桌面工具 + 配套插件** *（Windows 推荐）* | Windows x64 | 兼具完整的客户端增强与模型能力，并让 Antigravity 直接在对话中检索/保存图钉与本地笔记，后台钩子自动去重。 |

**Windows 桌面工具**：[下载 regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) 双击运行：

1. **确认安装目录。** 若 Antigravity 安装在自定义路径，点击 **更改位置** 选择包含 `Antigravity.exe` 的文件夹。
2. **选择功能。** 在 **功能增强** 中选择需要的功能。**全部开启** 仅影响 **模型与会话**。在 **界面偏好** 中可选择鼠标指针，也可保留系统默认指针。在 **增强翻译** 中选择语言即可启用。对官方已内置的 15 种语言，将与 Antigravity 同语言界面协作，自动补全原生菜单、托盘、系统弹窗、官方漏翻并润色生硬译文（若在 Antigravity 里切回 English 或其他语言，页面、浮窗、菜单与弹窗会整体自动让位）；对官方暂未内置的 3 种语言（`ar`、`bg`、`hu`），请将 Antigravity 保持为 **English**。即使关闭增强翻译，所有注入浮窗仍会自动跟随 Antigravity 的实时界面语言。输入内容和聊天记录保持不变。
3. **退出 Antigravity 并应用。** 彻底退出 Antigravity（包含系统托盘），点击 **应用并重启**。客户端重新打开后即可关闭 Regravity。**立即生效** 区域的设置无需重启。

**跨工具接续外部会话（全平台）**：安装[免补丁插件](#独立插件)，在插件的 **功能增强** 中开启 **外部会话**，即可在 **外部会话** 页只读浏览本机 Codex、Claude Code、Cursor 或 OpenCode 历史。点击 **附加到当前对话**（或在 **`•••`** 菜单中选择 **复制以继续** / **新开对话** / **导出**；宿主不支持附加时会直接显示 **复制以继续**），将精简交接摘要带入 Antigravity 继续工作。

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity · Antigravity 2.43.0 · 按生效时间分组的功能、增强翻译和鼠标指针设置"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="模型选择器右侧圆环上方展开的会话指标与模型剩余额度面板"></a>
</p>

<p align="center"><sub>设置窗口（Antigravity 2.43.0） · 会话指标与模型剩余额度</sub></p>

## 对话内增强

把模型额度、思考档位、关键约束与后台任务进度放到顺手的位置。在 `regravity.exe` 的 **功能增强** 页按需开启：

| 功能 | 怎么用 |
| --- | --- |
| **会话指标** | 悬停模型菜单旁的圆环，即可查看 5 小时/每周额度、重置时间、上下文占比、速度与缓存命中。 |
| **思考强度滑块** | 打开模型菜单，直接拖动滑块切换支持的思考档位。 |
| **对话消息图钉** | 在任意消息上点图钉（或划词后点添加）固定到左侧跳转栏；展开图钉面板可精准定位到段落、点 `+` 添加自定义图钉、点 **注入** 一次设为 **下轮 1×**、再点一次设为 **常驻**（每轮生效），或点 **带图钉开新对话** 只携带图钉开启干净的新会话。 |
| **悬浮状态条** | 切到其他窗口时仍能置顶查看后台任务进度与待确认请求，点击任意一行直接回到对应会话。 |
| **压缩防遗忘** | 无需重启即时生效：长对话压缩后的下一轮自动补充近期目标、未完成步骤与常驻图钉。 |
| **安全护栏** | 无需重启即时生效：执行高危终端命令或读写 `.env`、私钥前弹出二次确认。 |

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="后台悬浮状态条：浅色展开卡片与折叠迷你丸，以及深色模式内置设置抽屉"></a>

## 账号、外部模型与调度

在同一处管理多个 Google 账号、接入 ChatGPT 订阅或 OpenAI / Anthropic 兼容服务，并配置自动故障接力与子任务省额分流。

> [!IMPORTANT]
> 需要修改客户端的功能（界面语言、对话控件、账号切换与外部模型）依赖已验证的 Windows 版本（当前为 **Antigravity 2.43.0**）。只读工具与独立插件不受客户端更新影响。

- **Google 账号**：在 Antigravity 登录后，到 **Google 账号** 点击 **保存当前账号**。可保存多个账号并排对比实时额度，点 **切换并重启** 无缝切换，本地项目与对话历史不变。
- **ChatGPT 与自定义服务**：在 **供应商和模型** 登录 ChatGPT、扫描本机模型网关，或添加 OpenAI / Anthropic 兼容服务；支持内联勾选模型、批量测速、ChatGPT **快速模式** 与 Orchestrator 执行。
- **模型调度**：在 **模型调度** 开启 **主对话自动接力**（遇到限流、额度耗尽或服务端异常时自动切换备用模型）和 **子任务省额分流**（将只读探索、自动起名与摘要分流到轻量模型），保存即生效、无需重启客户端。
- **隐私打码**：截图前打开左下角 **隐私打码**，统一隐藏路径、账号、服务地址与日志。

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="已保存的 Google 账号卡片，显示 ULTRA、PRO 与 FREE 等级标签及各模型组环形剩余额度"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="开启隐私打码后的供应商开关与内联模型选择"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="模型调度页面：主对话自动接力备选链、子任务省额分流与实时调度动态"></a>
</p>

<p align="center"><sub>模型调度：主对话自动接力与子任务省额分流（保存即生效，无需重启）</sub></p>

<details>
<summary>快速模式与 Orchestrator 模型配置截图</summary>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="GPT-6.2 Sol 快速模式悬停提示：2 倍速度和更高用量"></a><br>
        <sub>GPT-6.2 Sol 快速模式悬停提示</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator 模型配置：Gemini 4 Neon 负责规划、GPT-6.2 Sol 负责执行"></a><br>
        <sub>Orchestrator：Gemini 4 Neon 规划、GPT-6.2 Sol 执行</sub>
      </p>
    </td>
  </tr>
</table>

</details>

## 会话管理、本地笔记与网络

以下工具无需给客户端打补丁，可直接在 `regravity.exe` 中打开，也可以通过下方独立插件在 Antigravity 内使用。

- **会话管理**：全文检索本地历史对话、折叠思考与工具调用、复制交接摘要、导出 Markdown，或将旧会话安全移入系统回收站。
- **本地笔记**：切换到独立的 **笔记** 子页可新建、搜索、编辑和复制可复用的 Markdown 笔记（自动记录时间、来源会话与所属项目），在「我的收藏」中可将任意图钉一键 **转为笔记**，并通过 Regravity Skill 在对话中让 Antigravity 直接读取或保存。
- **会话用量**：查看 token 总量、缓存命中率、参考 API 费用、每日活跃热力图、按模型/工作区统计以及缓存健康提醒。
- **网络检测**：查看代理/TUN 路由与 **IPv4 / IPv6** 出口身份（地区、运营商与 ASN），检测 Antigravity 核心与主流 AI 服务连通性，对比 ChatGPT、Claude、Cloudflare 实际出口分流，按需运行轻量 **UDP/STUN 与上游 DNS/ECS** 防泄漏检测及带宽测速，并一键复制脱敏报告。使用显式代理时跳过系统 DNS 与 UDP 探测。按需运行的 IPv4 STUN 检测可能暴露公网地址，无法验证浏览器 WebRTC。未收到响应时显示未验证。

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="深色模式下的会话管理：收藏、笔记标签页、思考过程与工具调用开关"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="深色模式下的本地笔记页面：搜索、所属项目与来源会话标签、Markdown 正文及复制/跳转操作"></a>
</p>

<p align="center"><sub>会话管理与独立本地笔记（支持图钉一键转笔记及 Skill 调用）</sub></p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="会话用量看板，包含 token 汇总、每日趋势与各模型用量"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="网络检测：脱敏代理与 IPv4/IPv6 出口地区、带宽测速及 AI 服务连通性"></a>
</p>

<p align="center"><sub>会话用量统计 · 网络检测与带宽测速</sub></p>

## 独立插件

- **Windows 搭配 `regravity.exe`**：它是 **Skill + MCP 对话桥接层**，让 Antigravity 能在聊天里按需检索并读写你的 **对话图钉**（含未设为注入的图钉）与 **本地笔记**。在 **功能增强 → Regravity 配套插件（Skill + MCP）**（或 **会话管理 → 笔记** 页顶部引导）一键安装即可；未改动文件会随 Regravity 版本自动同步更新，检测到本地修改时会保留原文件，并仅在你确认覆盖后移至回收站备份再更新。
- **macOS / Linux / 免补丁独立使用**（需 **Antigravity 2.39+** 与 **Node.js 22.5+**）：[`plugins/regravity`](../../plugins/regravity/README.zh-CN.md) 可作为完整免补丁版独立运行（侧栏 5 标签页 + 后台守护钩子 + Skill/MCP）。可直接从 [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) 下载 `regravity-plugin-v<version>.zip` 解压到插件目录，或复制下方提示词发送到任意 Antigravity 对话自动安装/更新：

```text
请帮我安装（或更新）Regravity 插件：先检查本机 Node.js 版本（建议 22.5+），然后从 https://github.com/wadewu-ml/regravity 仅拉取 plugins/regravity 目录，安装到本机 Antigravity 全局插件目录（macOS/Linux 为 ~/.gemini/config/plugins/regravity，Windows 为 %USERPROFILE%\.gemini\config\plugins\regravity），清理临时文件且不要手动修改 ~/.gemini/config/config.json。完成后确认插件与 regravity_studio 服务已就绪，并给我 [Regravity](customization://regravity) 管理链接。
```

启用后即可直接在聊天里说：*「搜一下我的本地笔记」*、*「把这条结论保存为本地笔记」*、*「把这条规则钉到当前会话」* 或 *「跑一次 AI 网络检测」*。手动安装与完整对比见 **[独立插件中文指南](../../plugins/regravity/README.zh-CN.md)**。

## 更新与还原

- **更新 Regravity**。看到 **设置** 旁的蓝点时，可在线更新，也可手动替换 `regravity.exe`。要让已启用的功能用上新版改进，彻底退出 Antigravity，点击 **功能增强 → 重新应用并重启**，无需更改任何开关。
- **Antigravity 更新后**，重新打开 Regravity 即可一键恢复上次的语言与功能设置。
- **还原**：退出 Antigravity 后进入 **设置 → 还原官方版本**（请保留 `resources/app.asar.clean-backup`）。即时钩子与配套插件可在 **功能增强** 中单独关闭。

<details>
<summary>PowerShell 命令行、源码构建与常见问题</summary>

省略 `--locale` 会保留当前翻译设置。使用 `--locale en` 跟随 Antigravity，或从 `.\regravity.exe locales` 列表中选择翻译包。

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
