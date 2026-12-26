# Regravity 独立插件指南（Google Antigravity）

*反重力起飞，Regravity 让它落地——回归你的语言与掌控。*

[English](./README.md) · **简体中文** · [返回项目主文档](https://github.com/wadewu-ml/regravity/blob/main/docs/i18n/README.zh-CN.md) · [MIT 许可证](./LICENSE)

面向 **Google Antigravity 2.39+** 的跨平台免补丁插件，支持 **Windows、macOS 和 Linux**。不修改客户端文件，直接运行在 Antigravity 内部，客户端升级后无需重新打补丁。

**把其他编码工具里的工作带进 Antigravity**。安装后在 **功能增强** 中开启 **外部会话**，打开本机的 Codex、Claude Code、Cursor 或 OpenCode 会话，点 **附加到当前对话**（或点击 **`•••`** 菜单选择 **复制以继续** / **新开对话** / **导出**；宿主不支持附加时会直接显示 **复制以继续**）。发送前核对摘要即可，原会话始终只读。

![筛选 Codex 会话并复制交接摘要（示例数据）](https://raw.githubusercontent.com/wadewu-ml/regravity/main/docs/images/handoff-zh.webp)

---

## 安装与更新

### 环境要求
- **Google Antigravity 2.39+**
- **Node.js 22.5+**，确保 `node` 在 `PATH` 中。用量统计需要 SQLite，可运行 `node -e "require('node:sqlite')"` 检查。旧版 Node 20+ 仍可使用会话、钩子和网络检测。

### 方式一：下载独立发行包（全平台）
前往 [GitHub Releases](https://github.com/wadewu-ml/regravity/releases/latest) 下载 `regravity-plugin-v<version>.zip` 与 `SHA256SUMS.txt`，校验 SHA256 后解压到全局插件目录（压缩包内自带顶层 `regravity/` 目录，解压后 `plugin.json` 位于 `.../plugins/regravity/plugin.json`）：

在下载目录运行下面的命令，按提示输入版本号（不含 `v`）。更新前请备份手动修改的文件。校验失败时安装会停止。

**macOS / Linux (Bash)**

```bash
(
  set -e
  read -r -p "Version (x.y.z): " version
  [[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || exit 1
  zip="regravity-plugin-v$version.zip"
  expected=$(awk -v file="$zip" '$2 == file { print $1 }' SHA256SUMS.txt)
  [[ "$expected" =~ ^[0-9a-f]{64}$ ]] || exit 1
  if command -v sha256sum >/dev/null; then
    printf '%s  %s\n' "$expected" "$zip" | sha256sum -c -
  else
    printf '%s  %s\n' "$expected" "$zip" | shasum -a 256 -c -
  fi
  mkdir -p ~/.gemini/config/plugins
  unzip -o "$zip" -d ~/.gemini/config/plugins
)
```

**Windows (PowerShell)**

```powershell
& {
    $ErrorActionPreference = 'Stop'
    $version = Read-Host 'Version (x.y.z)'
    if ($version -notmatch '^\d+\.\d+\.\d+$') { throw 'Invalid version' }
    $zip = "regravity-plugin-v$version.zip"
    $hash = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash
    if ((Get-Content -LiteralPath SHA256SUMS.txt) -notcontains "$hash  $zip") {
        throw 'SHA256 mismatch'
    }
    $dest = Join-Path $env:USERPROFILE '.gemini\config\plugins'
    New-Item -ItemType Directory -Force -Path $dest | Out-Null
    Expand-Archive -LiteralPath $zip -DestinationPath $dest -Force
}
```

打开 Antigravity 的 **自定义 → 插件**，确认 **Regravity** 已启用。

### 方式二：在 Antigravity 对话中一键安装 / 更新（全平台）
复制下方提示词发送到任意 Antigravity 对话：

```text
请帮我安装（或更新）Regravity 插件：先检查本机 Node.js 版本（建议 22.5+），然后从 https://github.com/wadewu-ml/regravity 仅拉取 plugins/regravity 目录，安装到本机 Antigravity 全局插件目录（macOS/Linux 为 ~/.gemini/config/plugins/regravity，Windows 为 %USERPROFILE%\.gemini\config\plugins\regravity），清理临时文件且不要手动修改 ~/.gemini/config/config.json。完成后确认插件与 regravity_studio 服务已就绪，并给我 [Regravity](customization://regravity) 管理链接。
```

### 方式三：手动复制目录
将仓库中的 `plugins/regravity` 文件夹复制到全局插件目录：
- **Windows**：`%USERPROFILE%\.gemini\config\plugins\regravity`
- **macOS / Linux**：`~/.gemini/config/plugins/regravity`

### 方式四：通过 `regravity.exe` 开启（Windows）
打开 `regravity.exe`，进入 **功能增强 → Regravity 配套插件（Skill + MCP）** 打开开关即可。未改动文件会随 Regravity 版本自动同步更新，同时保留本地修改；若你明确选择覆盖已修改的文件，Regravity 会先将它们备份到回收站。

---

## 主要功能

### 1. 可视化工作台（5 个标签页）
点击 Antigravity 左侧边栏的 **Regravity** 即可打开，或在聊天右侧辅助栏点 **`+`** 并排查看。

| 标签页 | 功能说明 |
| --- | --- |
| **会话管理** | 全文检索本地会话，按工作区/归档/子代理筛选、按时间或消息数排序，支持批量移入系统回收站（二次确认），将交接摘要附加到当前对话或新开对话（宿主支持时），导出 Markdown；内含 **收藏与笔记**（3 态图钉注入 `off` / `once` / `always`、便签规则与摘录区分、一键转为笔记、工作区信息）。 |
| **外部会话** | 按需开启后，只读浏览并交接本机 **Codex、Claude Code、Cursor、OpenCode** 会话（在 **功能增强 → 外部会话** 中启用）。 |
| **会话用量** | 查看 token 总量、缓存命中率、参考 API 费用、每日热力图与趋势、按模型/工作区统计、单轮明细及缓存下降提醒。 |
| **网络检测** | 检测常用 AI 服务连通性与分阶段耗时（`DNS` / `TCP` / `TLS` / `TTFB`），支持自定义检测地址、代理/TUN 识别（Windows/macOS/Linux）与 IPv4/IPv6 出口地区、可随时中止的按需测速（显示上次检测时间），以及复制脱敏报告。 |
| **功能增强** | 即时开关后台守护钩子（无需重启客户端）、开关外部会话来源、查看运行环境与存储状态，或清理用量缓存。 |

截图前可点击顶部 **隐私打码** 隐藏标题、工作区、代理地址与 IP。

### 2. 对话工具与配套 Skill
插件自带 `regravity` Skill 与 MCP 工具（`regravity_studio`），可直接在对话中让当前模型调用：

- **图钉与收藏**：`list_session_pins`、`save_pin`、`remove_pin`、`search_bookmarks`
- **本地笔记**：`search_notes`、`get_note`、`save_note`、`delete_note`
- **会话与交接**：`search_sessions`（`antigravity` / `codex` / `claude-code` / `cursor` / `opencode`）、`get_session_handoff`、`get_session_messages`
- **用量与网络**：`get_usage_summary`、`run_network_check`
- **可视化面板**：`open_regravity`（`tab`：`sessions` | `import` | `usage` | `network` | `features`）

每条图钉支持 3 态 **`injectMode`**：
- **`off`（仅收藏）**：仅保留为收藏，不自动注入。
- **`once`（下轮 1×）**：仅在下一轮注入一次，随后自动恢复为 `off`。
- **`always`（常驻）**：每轮持续注入，并在压缩防遗忘恢复时优先置顶。

示例指令：
- *「帮我搜一下之前做模型调度的会话，整理一份交接摘要接着做」*
- *「把这条架构约束钉到当前会话里，设为常驻（`injectMode: always`），压缩上下文也不要丢」*
- *「帮我搜索本地笔记里关于认证设计的记录，或者把这条结论保存为本地笔记」*
- *「把当前项目最近的 Codex 或 Claude Code 会话交接到 Antigravity」*
- *「统计一下最近 7 天的 token 用量和缓存命中率」*
- *「帮我跑一次 AI 网络连通性检测」*

### 3. 后台守护钩子
在 **功能增强** 页随时切换，即时生效：

| 开关 | 默认状态 | 说明 |
| --- | --- | --- |
| **压缩防遗忘** | **默认开启** | 上下文压缩后的下一轮自动补充近期目标、未完成步骤、已钉约束（`injectMode`）、近期修改文件与报错。 |
| **高危终端命令确认** | 默认关闭 | 执行破坏性终端命令前弹出二次确认。 |
| **敏感文件访问保护** | 默认关闭 | 读写 `.env`、私钥或凭据文件前弹出二次确认。 |

### 4. Regravity 主题

在 **Antigravity 桌面版 2.42+** 中，打开 **设置 → 外观**，在浅色或深色预设中选择 **Regravity**。两套预设同名。如果外观跟随系统，可以为两种模式分别选择 Regravity。要恢复某种模式的原始配色，将对应预设切回 **默认（Default）** 即可。

也可以打开 **插件 → 已安装 → Regravity → 主题**，在主题卡片上点击 **应用（Apply）**。安装插件会保留你当前的主题。

---

## 独立插件 vs. `regravity.exe`

两者可单独使用，也可以在 Windows 上同时使用，互不冲突。

| 能力范围 | Regravity 独立插件 | `regravity.exe`（Windows） |
| --- | --- | --- |
| **支持平台** | Windows / macOS / Linux（Antigravity 2.39+） | Windows x64（需匹配已验证客户端版本） |
| **是否修改客户端** | 不修改，客户端升级后自动保留 | 界面与模型功能需要打补丁（升级后支持一键恢复设置） |
| **会话管理 / 收藏与笔记 / 用量统计 / 网络检测** | 嵌入侧栏与辅助栏 + 对话工具 | 独立窗口内使用（同样免补丁） |
| **外部会话（Codex / Claude Code / Cursor / OpenCode）** | 内置按需开启 + 对话工具 | — |
| **压缩防遗忘 / 安全护栏** | 内置开关（与桌面端自动去重） | 全局钩子开关（同样免补丁） |
| **18 种界面语言、额度圆环、思考滑块、悬浮条、消息图钉** | — | 支持 |
| **Google 多账号、ChatGPT / 自定义模型与模型调度** | — | 支持 |

---

## 隐私与卸载

- **默认只读**：绝不修改 Antigravity 或外部工具的原始对话与本地数据库。仅在用户于会话管理页显式勾选并二次确认后，才会将所选会话文件移入系统回收站（绝不永久删除）。
- **自动脱敏**：交接摘要、压缩恢复内容、搜索片段与网络报告会自动抹除常见密钥、自定义检测名称、代理凭据与完整 IP。
- **停用或卸载**：在 Antigravity 的 **自定义 → 插件 → Regravity** 中随时关闭或卸载（Windows 上也可在 `regravity.exe` 中直接关闭）。
