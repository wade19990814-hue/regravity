# Regravity 独立插件指南（Google Antigravity）

[English](./README.md) · **简体中文** · [返回项目主文档](../../docs/i18n/README.zh-CN.md)

面向 **Google Antigravity 2.39+** 的跨平台、**免补丁（Zero-patch）** 独立插件，支持 **Windows、macOS 和 Linux**。不修改 `app.asar`，直接运行在 Antigravity 内部，客户端升级后无需重新打补丁即可继续使用。

---

## 安装与更新

### 环境要求
- **Google Antigravity 2.39+**
- **Node.js 22.5+**（`node` 在系统 `PATH` 中；内置 `node:sqlite` 用于本地 Token 用量统计——会话阅读、钩子与网络检测在 Node 20+ 下也可运行）

### 方式一：让 Antigravity Agent 一键安装 / 更新（推荐）
直接将下面这段话复制到任意 Antigravity 对话中发送：

```text
请帮我安装（或更新）Regravity 插件：先检查本机 Node.js 版本（建议 22.5+），然后从 https://github.com/wadewu-ml/regravity 仅拉取 plugins/regravity 目录，安装到本机 Antigravity 全局插件目录（macOS/Linux 为 ~/.gemini/config/plugins/regravity，Windows 为 %USERPROFILE%\.gemini\config\plugins\regravity），清理临时文件且不要手动修改 ~/.gemini/config/config.json。完成后确认插件与 regravity_studio 服务已就绪，并给我 [Regravity](customization://regravity) 管理链接。
```

### 方式二：手动复制目录
将仓库中的 `plugins/regravity` 文件夹复制到全局插件目录（无需重启客户端，自动识别）：
- **Windows**：`%USERPROFILE%\.gemini\config\plugins\regravity`
- **macOS / Linux**：`~/.gemini/config/plugins/regravity`

随后可在 Antigravity 的 **自定义（Customizations）→ 插件（Plugins）** 中确认 **Regravity** 已处于开启状态。

---

## 使用方法

### 1. 打开可视化工作台（4 个标签页）
- **独立全屏页**：点击 Antigravity **左侧边栏** 的 **Regravity**。
- **对话侧栏并排打开**：在聊天界面右上角打开辅助侧栏（Side Pane），点 **`+`** 选择 **Regravity**，边对话边查记录。

| 标签页 | 功能说明 |
| --- | --- |
| **会话管理** | 全文搜索本地会话（按 `/` 聚焦搜索框，阅读器内支持上下跳转命中处），按工作区、归档状态或子代理筛选；支持为整段会话或单条消息添加**收藏备注**；点 **附加到当前对话** 可在输入框挂上 `Handoff: <标题>` 交接胶囊，点 **复制交接摘要** 可粘贴到新会话，点 **导出 `.md`** 会直接防重名保存到系统 `~/Downloads` 文件夹。 |
| **会话用量** | 查看各时间范围的 Token 消耗、缓存命中率、参考等效 API 费用、全年活跃热力图（每天 / 每周 / 累计）、每日趋势及按模型/工作区分布；出现**缓存健康体检**提醒时，点 **展开排查** 可定位具体哪一轮因切模型或空闲发生了缓存骤降。 |
| **网络检测** | 一键测试核心与 AI 服务连通性（含 Meta AI，可选「仅测 AI」或加测含 TikTok 在内的流媒体/搜索「完整检测」，并支持只读探测本机已启用的自定义模型服务），自动识别 TUN 虚拟网卡、系统/环境变量代理或指定 HTTP 代理，对比 IPv4/IPv6 双栈出口地区，支持单行 `↻` 重测、**Cloudflare 预热中位数带宽与延迟抖动测速**以及一键 **复制脱敏报告**。 |
| **功能增强** | 集中管理下方 4 项内置钩子开关（切换后**即时生效，无需重启**），查看运行环境状态或清理增量用量缓存。 |

截图分享前，可点击面板右上角的 **隐私打码** 一键隐藏会话标题、工作区名称、代理地址与完整出口 IP。

### 2. 在对话中直接使唤 Agent
插件内置 `regravity` 技能与 6 个按需懒加载只读工具（空闲时仅占约 `115 tokens` / `0.6%` 上下文预算），可在任意聊天里直接说：
- *「帮我搜一下之前做模型调度的那个会话，生成一份交接摘要我们接着做」*
- *「查一下我在 Regravity 收藏备注里记过哪些关于 Hook 的坑」*
- *「统计一下我最近 7 天的 Token 用量、等效费用和缓存命中率」*
- *「帮我跑一次 AI 网络检测，看看出口地区有没有受限」*
- *「打开 Regravity 的网络检测页」*

### 3. 后台自动守护钩子
在 **功能增强** 页开启后自动在后台运行；关闭的钩子会自动同步 `hooks.json` 中的 `"enabled": false`，Antigravity 不会拉起子进程（**关闭时 0 毫秒开销**）。

| 功能增强开关 | 默认状态 | 作用说明 |
| --- | --- | --- |
| **压缩防失忆**（`PreInvocation`） | **默认开启** | 长对话触发 `/compact` 或自动压缩后的下一轮，自动补充一次脱敏快照（Git 状态、未完成步骤、近期修改文件、报错与按时间序保留的用户纠偏指令）；普通轮次 `< 1 ms` 快速跳过。 |
| **长任务完成提醒**（`Stop`） | 默认关闭 | 单轮耗时超过设定阈值（每次 / 15 秒 / 30 秒 / 60 秒）完成或异常报错时发送系统桌面通知与可选提示音，短问答不打扰。 |
| **高危终端命令确认**（`PreToolUse`） | 默认关闭 | Agent 执行 `rm -rf /`、`git push --force`、`git reset --hard`、`DROP TABLE`、`curl \| sh` 等高危命令前强制弹窗确认。 |
| **敏感文件访问保护**（`PreToolUse`） | 默认关闭 | Agent 读写 `.env`、`~/.ssh` 私钥、`*.pem`/`*.key`、`.npmrc` 或 `credentials.json` 前强制确认（自动放行 `.env.example` 等模板文件）。 |

---

## 独立插件 vs. `regravity.exe` 桌面工具（如何选择？）

你可以**单独安装插件**，也可以在 Windows 上**与 `regravity.exe` 同时使用**，两者互不冲突：

| 能力范围 | Regravity 独立插件（`plugins/regravity`） | `regravity.exe` 桌面设置工具 |
| --- | --- | --- |
| **支持系统** | **Windows / macOS / Linux**（Antigravity 2.39+） | **Windows x64**（需匹配已验证客户端版本） |
| **是否修改客户端？** | **不修改（免补丁）**，升级 Antigravity 不失效 | 界面与模型补丁会修改 `app.asar`（客户端升级后需点**重新应用**） |
| **会话管理 / 会话用量 / 网络检测与测速** | **直接嵌入 Antigravity 侧栏/辅助栏** + Agent 对话工具 | 在独立的 `regravity.exe` 窗口内使用（同样免补丁） |
| **压缩防失忆** | 内置开关（与桌面端全局 Hook 自动共享状态去重，不重复注入） | 写入 `~/.gemini/config/hooks.json` 全局钩子 |
| **长任务完成提醒 / 高危命令与敏感文件护栏** | 内置开关（与桌面端全局 Hook 自动去重，不重复弹窗） | 写入 `~/.gemini/config/hooks.json` 全局钩子（同样免补丁） |
| **18 种界面汉化、额度圆环指标、思考强度滑块、后台悬浮状态条** | 插件权限无法触达 | **支持** |
| **Google 多账号切换、接入 ChatGPT / Anthropic / 自定义模型与 429 自动回退调度** | 插件权限无法触达 | **支持** |

---

## 隐私、存储与卸载

- **会话数据全程只读**：绝不修改或删除 `~/.gemini/antigravity` 下的任何原始对话与 SQLite 数据库。
- **插件数据隔离存储**：插件设置、收藏备注与增量用量缓存仅保存在 `${PLUGIN_DATA}`（`~/.gemini/antigravity/plugin_data/regravity`）；导出的 Markdown 保存在 `~/Downloads` 且自动防覆盖。
- **自动脱敏**：交接摘要、压缩恢复快照、会话搜索片段与网络报告在输出前均自动擦除常见 API Key / Token 与完整 IP。
- **停用或卸载**：在 Antigravity 的 **自定义（Customizations）→ 插件（Plugins）→ Regravity** 页面即可随时一键关闭或卸载。
