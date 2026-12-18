# Regravity 独立插件指南（Google Antigravity）

[English](./README.md) · **简体中文** · [返回项目主文档](../../docs/i18n/README.zh-CN.md)

面向 **Google Antigravity 2.39+** 的跨平台免补丁插件，支持 **Windows、macOS 和 Linux**。不修改客户端文件，直接运行在 Antigravity 内部，客户端升级后可继续正常使用。

---

## 安装与更新

### 环境要求
- **Google Antigravity 2.39+**
- **Node.js 22.5+**（`node` 在系统 `PATH` 中；Node 20+ 可使用会话、钩子与网络检测，不含 SQLite 用量统计）

### 方式一：通过 `regravity.exe` 开启（Windows）
打开 `regravity.exe`，进入 **功能增强 → 配套插件与 Skill** 打开开关即可。本地修改过的文件始终会被保留，也可以按需勾选随 Regravity 自动更新未改动文件。

### 方式二：在 Antigravity 对话中一键安装 / 更新（全平台）
复制下方提示词发送到任意 Antigravity 对话：

```text
请帮我安装（或更新）Regravity 插件：先检查本机 Node.js 版本（建议 22.5+），然后从 https://github.com/wadewu-ml/regravity 仅拉取 plugins/regravity 目录，安装到本机 Antigravity 全局插件目录（macOS/Linux 为 ~/.gemini/config/plugins/regravity，Windows 为 %USERPROFILE%\.gemini\config\plugins\regravity），清理临时文件且不要手动修改 ~/.gemini/config/config.json。完成后确认插件与 regravity_studio 服务已就绪，并给我 [Regravity](customization://regravity) 管理链接。
```

### 方式三：手动复制目录
将仓库中的 `plugins/regravity` 文件夹复制到全局插件目录（无需重启客户端）：
- **Windows**：`%USERPROFILE%\.gemini\config\plugins\regravity`
- **macOS / Linux**：`~/.gemini/config/plugins/regravity`

随后在 Antigravity 的 **自定义（Customizations）→ 插件（Plugins）** 中确认 **Regravity** 已开启。

---

## 主要功能

### 1. 可视化工作台（4 个标签页）
点击 Antigravity 左侧边栏的 **Regravity** 即可打开，或在聊天右侧辅助栏点 **`+`** 并排查看。

| 标签页 | 功能说明 |
| --- | --- |
| **会话管理** | 全文检索本地会话，按工作区、归档状态或子代理筛选；管理收藏、3 态图钉注入（仅收藏 / 下轮 1× / 常驻）与本地笔记，将交接摘要直接附加到当前对话或导出 Markdown。 |
| **会话用量** | 查看 token 总量、缓存命中率、参考 API 费用、每日趋势、按模型/工作区统计以及缓存健康提醒。 |
| **网络检测** | 检测常用 AI 服务连通性、查看代理/TUN 与 IPv4/IPv6 出口地区、按需测速并复制脱敏报告。 |
| **功能增强** | 即时开关后台守护钩子（无需重启客户端），查看存储状态或清理用量缓存。 |

截图前可点击顶部 **隐私打码** 隐藏标题、工作区、代理地址与 IP。

### 2. 对话工具与配套 Skill
插件自带 `regravity` Skill 与配套工具，可以直接在聊天中让当前模型调用：
- *「帮我搜一下之前做模型调度的会话，整理一份交接摘要接着做」*
- *「把这条架构约束钉到当前会话里，后面压缩上下文也不要丢」*
- *「看看当前会话有哪些已钉住的图钉」*
- *「帮我搜索本地笔记里关于认证设计的记录，或者把这条结论保存为本地笔记」*
- *「统计一下最近 7 天的 token 用量和缓存命中率」*
- *「帮我跑一次 AI 网络连通性检测」*

### 3. 后台守护钩子
在 **功能增强** 页随时切换，即时生效：

| 开关 | 默认状态 | 说明 |
| --- | --- | --- |
| **压缩防遗忘** | **默认开启** | 上下文压缩后的下一轮自动补充近期目标、未完成步骤、已钉约束、近期修改文件与报错。 |
| **高危终端命令确认** | 默认关闭 | 执行破坏性终端命令前弹出二次确认。 |
| **敏感文件访问保护** | 默认关闭 | 读写 `.env`、私钥或凭据文件前弹出二次确认。 |

---

## 独立插件 vs. `regravity.exe`

两者可单独使用，也可以在 Windows 上同时使用，互不冲突。

| 能力范围 | Regravity 独立插件 | `regravity.exe`（Windows） |
| --- | --- | --- |
| **支持平台** | Windows / macOS / Linux（Antigravity 2.39+） | Windows x64（需匹配已验证客户端版本） |
| **是否修改客户端** | 不修改，客户端升级后自动保留 | 界面与模型功能需要打补丁（升级后支持一键恢复设置） |
| **会话管理 / 用量统计 / 网络检测** | 嵌入侧栏与辅助栏 + 对话工具 | 独立窗口内使用（同样免补丁） |
| **压缩防遗忘 / 安全护栏** | 内置开关（与桌面端自动去重） | 全局钩子开关（同样免补丁） |
| **18 种界面语言、额度圆环、思考滑块、悬浮条、消息图钉** | — | 支持 |
| **Google 多账号、ChatGPT / 自定义模型与模型调度** | — | 支持 |

---

## 隐私与卸载

- **会话数据全程只读**：绝不修改或删除 `~/.gemini/antigravity` 下的原始对话与本地数据库。
- **自动脱敏**：交接摘要、压缩恢复内容、搜索片段与网络报告会自动抹除常见密钥与完整 IP。
- **停用或卸载**：在 Antigravity 的 **自定义 → 插件 → Regravity** 中随时关闭或卸载（Windows 上也可在 `regravity.exe` 中直接关闭）。
