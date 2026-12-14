<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><strong>汉化 Google Antigravity，在同一个菜单里切换 Gemini 和 ChatGPT，随时查看剩余额度。</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="下载最新版 Windows x64 Regravity"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub 发布记录"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.40.0_tested-26344D?style=for-the-badge" alt="已验证适配 Antigravity App 2.40.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT 许可证"></a>
  </p>
  <p>
    <sub>
      <strong>简体中文</strong> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[快速上手](#快速上手) · [对话增强](#对话增强) · [账号与模型](#账号与模型) · [会话与网络](#会话与网络) · [更新与还原](#更新与还原) · [命令行](#powershell)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="对话模型选择菜单与思考强度滑块"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="模型选择器右侧圆环上方展开的会话指标与模型剩余额度面板"></a>
</p>

<p align="center"><sub>对话模型选择菜单与思考强度滑块 · 会话指标与模型剩余额度</sub></p>

## 快速上手

[下载 regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)，在 **Windows x64** 上双击运行，无需安装。左下角可以切换设置窗口的 19 种语言。

1. **确认安装目录。** 如果识别有误，点 **更改位置**，选择包含 `Antigravity.exe` 的文件夹。
2. **选语言和功能。** 在 **界面语言** 里选择简体中文等 18 种语言之一，也可以保留英文。翻译不改动输入和聊天记录。在 **功能增强** 里打开需要的控件。
3. **保存工作并退出 Antigravity**，点 **应用更改**。Antigravity 重新打开后，就可以关闭 Regravity。

> [!WARNING]
> 如果关窗后 Antigravity 仍驻留在系统托盘，请从托盘退出。**强制退出并重试** 会中断会话，可能丢失未保存的改动。

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity 设置窗口，显示 Antigravity v2.40.0、左侧导航栏以及已选简体中文"></a>
</p>

<p align="center"><sub>设置窗口（Antigravity 2.40.0）</sub></p>

## 对话增强

| 在功能增强中开启 | 在哪里用 |
| --- | --- |
| **会话指标** | 悬停模型菜单旁的圆环，查看 5 小时和每周额度与重置时间。首次调用后还可看上下文占比、速度、缓存命中率和首 token 延迟。 |
| **思考强度滑块** | 在模型菜单里拖到支持的档位，松手生效。 |
| **悬浮状态条** | 切到其他窗口后仍能看到任务进度和待确认请求。点击一行返回对应会话，也可以收起状态条、调透明度或开启提示音。 |
| **压缩防遗忘** | 长对话压缩后的下一次调用会补充一次摘要，包括用户要求、进行中的步骤、近期报错、相关文件和可用的 Git 状态。 |

**压缩防遗忘** 即开即用。它在 `~/.gemini/config/hooks.json` 注册 `PreInvocation` 钩子，依次尝试 Node.js、Python 3 和 PowerShell。摘要会过滤常见密钥，默认上限为 16 KiB。如果不希望将工作区信息补入模型上下文，请保持关闭。在 macOS、Linux 上，或不想修改客户端的 Windows 用户，也可以直接安装免补丁的 Antigravity 2.39+ 独立插件 [Regravity Memory Aid](../../plugins/regravity-memory-aid/README.md)。

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="后台悬浮状态条：浅色展开卡片与折叠迷你丸，以及深色模式内置设置抽屉"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="模型菜单中的思考强度滑块，当前为高"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="模型菜单中的思考强度滑块，当前为极高"></a>
</p>

<p align="center"><sub>对比高与极高两个思考档位</sub></p>

## 账号与模型

> [!IMPORTANT]
> Google 账号切换与外部模型接入需要与已验证的 Antigravity 版本匹配（当前为 Windows x64 **2.40.0**）。若重度依赖这两项功能，建议等 Regravity 适配新版后再升级 Antigravity。

- **Google 多账号**：在 Antigravity 登录后，于 **Google 账号** 点击 **保存当前账号**；点 **添加 Google 账号** 可继续添加更多账号（共用本地项目与对话历史），支持查看 `FREE`/`PRO`/`ULTRA` 订阅等级与额度并通过 **切换并重启** 切换。
- **ChatGPT 与自定义服务**：在 **供应商和模型** 登录 ChatGPT 或添加自定义 OpenAI 兼容服务（支持 **Chat Completions** 与 **Responses**，以及本地回环网关）；勾选模型后可点 **测试所选模型** 批量验证，支持为 ChatGPT 模型开启 **快速模式**，并可按供应商独立开启 Orchestrator 执行。
- **独立开关与隐私**：每个供应商独立控制，关闭时保留配置与所选模型；侧栏底部的 **隐私打码** 会同步隐藏路径、账号、服务地址、IP 与日志。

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

这三项可以直接在 Regravity 中使用，无需修改 Antigravity。

- **会话用量** 汇总 token、缓存命中率、活跃热力图、每日趋势与模型分布。可以按工作区或关键词筛选近期会话。
- **会话管理** 支持全文搜索、折叠思考与工具调用、收藏备注、导出 Markdown，也能将旧会话移入回收站。
- **网络检测** 可对比代理配置与 IPv4/IPv6 出口地区，按需测试 AI 服务或加测流媒体，单独测量带宽与抖动，复制脱敏报告。

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="会话用量看板：总 token、活跃热力图与每日趋势"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="深色模式下的会话管理：收藏、思考过程与工具调用开关"></a>
</p>

<p align="center">
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="58%" alt="网络检测：脱敏代理与 IPv4/IPv6 出口地区、带宽测速及 AI 服务连通性"></a>
</p>

## 更新与还原

- **更新** 时可点击带蓝点的 **设置**，或直接替换可执行文件。客户端或工具升级后，打开 Regravity 点 **重新应用**。打开设置窗口也会刷新已启用的压缩防遗忘脚本。
- **还原** 前先保存工作并退出 Antigravity，进入 **设置 → 还原官方版本**。请保留安装目录里的 `resources/app.asar.clean-backup`。如需移除压缩防遗忘钩子，请在 **功能增强** 单独关闭。

## PowerShell

可将 `en` 换成 `.\regravity.exe locales` 列出的语言代码。

| 操作 | 命令 |
| --- | --- |
| 查看语言代码 | `.\regravity.exe locales` |
| 应用简体中文 | `.\regravity.exe apply --locale zh-CN` |
| 保留英文并启用增强项 | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| 启用 / 停用供应商和模型 | `.\regravity.exe apply --locale en --account-models` / `.\regravity.exe apply --locale en --account-models=false` |
| 开启 / 关闭压缩防遗忘 | `.\regravity.exe rehydrate --enable` / `.\regravity.exe rehydrate --disable` |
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
