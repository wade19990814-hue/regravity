# 在 Antigravity 本地任务中混用原生模型与外部模型

2026-11-28 · Regravity 4.5.3（`f815090`）· Windows x64 · Antigravity App 2.36.0

## 建议

在 Regravity 测试副本中复用 AGY Lab 已实现的「Sign in with ChatGPT」验证原始场景：Antigravity 用 Google 账号提供的 Neon 做 Planner，用用户授权的一个 ChatGPT 模型做 Executor，同一任务内完成文件读取和复核。首个目标是 Windows 2.36.0 的普通聊天工具调用，再接 Orchestrator。原版 AGY Lab 可用于定位移植差异。Magpie 留到第二阶段。这样第一次排查集中在订阅接口和桌面端适配。

### ChatGPT 登录这条路已经具备什么

1. 用户在浏览器完成授权，自行选择是否允许使用 ChatGPT 订阅额度。AGY Lab 有自己的应用注册、本机回调和加密存储，负责刷新凭据和退出。移植时使用 Regravity 的应用名称和独立注册，沿用上游 MIT 声明。已有的 Codex 桌面登录并非依赖。授权成功后要单独检查订阅使用权限。[AGY Lab 登录实现](https://github.com/Fanch-hui/agy-lab/blob/5aa7c3b7f59b0dbe6c6787e6791459ea8ab19b48/lab/siwc.cjs) · [OpenAI 注册与登录文档](https://developers.openai.com/siwc/token-sharing-open-source/sign-in)
2. AGY Lab 用订阅授权发现账号可用模型，选中后通过 Responses 接口获得流式回答和函数调用。首轮选实际返回且能调用工具的一个模型，无需写死 GPT 型号。上游有订阅专用的错误处理，授权缺少额度使用权限、额度耗尽或模型不可用都应显示实际状态。[模型发现](https://github.com/Fanch-hui/agy-lab/blob/5aa7c3b7f59b0dbe6c6787e6791459ea8ab19b48/lab/model-discovery.cjs) · [Responses 适配](https://github.com/Fanch-hui/agy-lab/blob/5aa7c3b7f59b0dbe6c6787e6791459ea8ab19b48/lab/responses.cjs) · [OpenAI 错误与恢复](https://developers.openai.com/siwc/token-sharing-open-source/errors-and-recovery)
3. 登录、模型发现和工具流都有现成实现。首个原型可以固定一个账号、一个模型，省去网关地址、API Key 和跨供应商协议差异。Antigravity 侧仍需验证目录合并、角色选择和工具结果回到 Neon；这些是两条供应商路线共有的工作。

## 哪些事实决定了方案

| 核对对象 | 查到的结果 | 对本项目的影响 |
| --- | --- | --- |
| Google 官方网关 | 桌面端使用企业网关和登录 Google 账号互斥。Magpie 的 Antigravity 接入会启用这个网关并设置模型目录。 | 第二阶段接入 Magpie 时，可将它作为外部模型的 API 服务。已经开启整端接入时，应提示用户先恢复 Google 登录，不代改其网关或组织设置。[Google 文档](https://docs.cloud.google.com/gemini/enterprise/docs/ai-developer-tools/connect-enterprise-gateway) · [Magpie 接入设计](https://github.com/yetone/magpie/blob/71bb9c6fda3a680b3421424f08ce6c03363cd868/docs/subsystems/agent-wiring.md#L135) |
| Orchestrator 的使用条件 | Google 将 App 自选规划与执行模型用于本地会话，并规定了相应账号资格。Gemini Enterprise 的角色组合固定。 | 第一次验收先用目标账号和两个官方模型完成一轮，确认有角色设置、能实际委派，再替换 Executor。面向已有此能力的账号。[Google 模型说明](https://antigravity.google/docs/models?app=antigravity) |
| 本机安装 | Antigravity.exe 为 2.36.0。资源目录已有 Regravity 的干净备份。该备份 SHA-256 为 `d2bc25eab00f2ff6f14395e45f13347eef605af5a63f28db7edbfd2ab42a7571`，语言服务 SHA-256 为 `a8895eeba5c358b02ef369ce239e334aa4627b2a4e95763497b5242e098ebdee`，均与 AGY Lab 的 Windows 2.36.0 清单一致。 | 有可复现的 Windows 首个目标。上游明确记录此版本已核对文件、Windows 实机交接尚待验收。[上游版本清单](https://github.com/Fanch-hui/agy-lab/blob/5aa7c3b7f59b0dbe6c6787e6791459ea8ab19b48/scripts/platform_windows.py#L32-L51) · [上游验证范围](https://github.com/Fanch-hui/agy-lab/blob/5aa7c3b7f59b0dbe6c6787e6791459ea8ab19b48/README.md) |
| 桌面端的请求入口 | 只读检查干净 ASAR。`dist/lsDefaults.js` 的 `baseLsArgs` 分别设置 API server 和 Cloud Code 地址；`dist/languageServer.js` 组装参数并启动本机或 WSL 语言服务。 | 能在 ASAR 中仅为选定安装的本地语言服务设置 Cloud Code 地址。这个入口适合按模型分流，现有额度面板只负责查询，思考强度滑块只负责选择。无需改变系统代理。[上游对应启动逻辑](https://github.com/Fanch-hui/agy-lab/blob/5aa7c3b7f59b0dbe6c6787e6791459ea8ab19b48/scripts/bundle_base.py#L167-L198) |
| 角色选择器 | 只读检查本机原版 `language_server.exe`。其内嵌前端 `main.js` 中找到了上游识别的唯一角色过滤表达式。前端读取 `orchestrator-model-roles` 的两份名单，筛选未禁用且符合条件的模型。 | 外部模型进普通目录后，还需取得 Executor 选择资格；随后还要验证后端接受保存的选择。AGY Lab 修改的是语言服务副本内的前端资源，现有 Regravity 的 preload 尚无这项能力。[上游角色适配](https://github.com/Fanch-hui/agy-lab/blob/5aa7c3b7f59b0dbe6c6787e6791459ea8ab19b48/scripts/renderer_patch.py) |

## 一次任务如何运行

1. **启动。** 用户启用功能并重新打开 Antigravity 后，由 Electron 主进程管理仅供本机语言服务使用的适配器。关闭 Regravity 设置窗口后可以继续工作。关闭功能时，桌面端按原地址启动。本阶段直接使用用户授权的 ChatGPT 连接。
2. **取得模型目录。** 保留 Google 返回的模型、排序和默认选择。为用户选中的外部连接保存稳定的本地 ID 和不与官方条目冲突的编号，将其加入可见分组。按这个 ID 找回真实供应商模型，重启、显示名变化或同名模型均不应改变指向。外部额度未知时显示未知；上游示例给外部条目填了满额，Regravity 的额度面板需要区分这个值。[目录与编号实现](https://github.com/Fanch-hui/agy-lab/blob/5aa7c3b7f59b0dbe6c6787e6791459ea8ab19b48/lab/native-models.cjs)
3. **按模型发送。** 原生模型相关的 Cloud Code 请求经本机适配器转回官方地址，使用原账号。只有已配置外部 ID 的生成请求使用 ChatGPT 订阅连接。为它重建 Responses 请求，只带该连接的订阅授权与完成任务所需的消息、工具定义和工具结果；Google 登录头、项目标识与供应商密钥分开。移除连接后，恢复旧会话若遇到失效的外部 ID，应提示重新选择。外部服务故障时不自动改用其他计费账号。[上游分流](https://github.com/Fanch-hui/agy-lab/blob/5aa7c3b7f59b0dbe6c6787e6791459ea8ab19b48/lab/cloud-proxy.cjs) · [外部请求构造](https://github.com/Fanch-hui/agy-lab/blob/5aa7c3b7f59b0dbe6c6787e6791459ea8ab19b48/lab/native-route.cjs)
4. **回到原任务。** 将外部文本流和工具调用返回给 Antigravity。工具参数可能分多块到达，同一轮还可能有多个调用；按调用标识与序号重组后，由 Antigravity 继续审批、执行并记录结果。下一轮要能对应回原调用。取消要传到外部请求，中途断流不能记录为成功。跨供应商回放还要区分可共享的对话、工具结果和仅原供应商能消费的推理状态。这一步直接决定 Neon 能否复核外部模型的工作。[流式转换](https://github.com/Fanch-hui/agy-lab/blob/5aa7c3b7f59b0dbe6c6787e6791459ea8ab19b48/lab/responses.cjs) · [上游历史状态处理](https://github.com/Fanch-hui/agy-lab/blob/5aa7c3b7f59b0dbe6c6787e6791459ea8ab19b48/lab/native-signatures.cjs)

### 第二阶段的 Magpie 选择

若后续需要接 Magpie，可在已验证的宿主分流上增加 OpenAI 兼容的 Chat Completions 连接。上游也实现了这个方向的流式文本、工具参数、结束原因和用量转换。届时固定一个 Magpie 模型 ID，沿用同一交接场景作对照。[上游协议转换](https://github.com/Fanch-hui/agy-lab/blob/5aa7c3b7f59b0dbe6c6787e6791459ea8ab19b48/lab/provider-wire.cjs) · [上游许可](https://github.com/Fanch-hui/agy-lab/blob/5aa7c3b7f59b0dbe6c6787e6791459ea8ab19b48/LICENSE)

Magpie 源码还提供 Gemini 格式的流式生成入口，解析函数调用、工具结果和工具选择。理论上可以从 Cloud Code 请求取出生成内容，交 Magpie 做供应商转换，再把返回的 Gemini 事件包装成宿主需要的事件。这条路能减少 Regravity 维护的协议转换，但不能解决目录合并、角色筛选或跨模型历史兼容。本机运行的 Magpie 程序版本为 0.1.5034；对照的是独立源码检出 `71bb9c6fd`。两者的一致性以及实际模型对工具回放的支持尚待验证。建议只在优先服务 Magpie、或 Chat 适配遇到实际转换问题时比较，两条路径无需一起交付。[Magpie 路由](https://github.com/yetone/magpie/blob/71bb9c6fda3a680b3421424f08ce6c03363cd868/internal/gateway/gateway.go#L2792-L2840) · [消息与工具结构](https://github.com/yetone/magpie/blob/71bb9c6fda3a680b3421424f08ce6c03363cd868/internal/gateway/gemini.go#L13-L85)

## 如何落到 Regravity

- **先在临时副本上证明两层能力。** 先做 ASAR 内的目录与生成分流，验证普通聊天可用。再在同一环境核对外部 Executor 的设置、保存与真实调度。如果能通过宿主已有的角色数据入口向已有权限的本地任务补充所选 ID，优先保持单归档交付。现在只有角色数据的读取证据，尚未确认有合适的写入入口。单纯增加下拉选项不足以通过这一关。
- **若需要语言服务适配，优先派生同版本副本。** 上游给出了修改内嵌前端的参考。可验证让已打补丁的 ASAR 在本地模式选择按版本派生的语言服务副本，保留官方文件，初期只让已选外部模型担任 Executor。这比移植 AGY Lab 的整套独立桌面应用更接近 Regravity 现有使用方式。副本启动、资源相对路径、空间开销、更新后失效和退出清理都要实测。如果必须覆盖官方 EXE，或必须独立登录才能工作，应重新评估安装形态，再决定产品化方向。
- **沿用现有安装事务。** 在 `internal/core` 增加独立可选项及状态识别。沿用安装目录锁、干净备份、暂存验证和原子替换。现有 ASAR 写入器替换已存在的条目；运行时模块可打入现有启动脚本，或作为已验证的独立文件随选定安装管理。若增加语言服务副本，先暂存验证，最后切换 ASAR 引用它；恢复时先切回官方入口再清理本功能持有的文件。旧版来源或适配点不匹配时，只禁用外部模型功能。英语模式和已开汉化、额度面板、思考滑块三种选项的既有状态都要能保留。[应用与恢复](../internal/core/apply.go) · [状态识别](../internal/core/installer.go) · [归档写入](../internal/core/asar.go)
- **最后接设置界面和 CLI。** 两者共享 Go 服务和安装选择。配置界面区分“发现模型”和“验证工具调用”；前者只说明服务列出了这个 ID。订阅凭据由运行时借助 Windows 当前用户的加密存储保存，设置界面只需显示账号状态、退出入口和模型选择。连接应绑定到选定安装，随宿主退出释放本机适配器。首版只支持本机 Windows 工作区；后续根据实际需求评估 WSL、SSH 和云任务。
- **限定本机适配器的调用方。** Google 原生请求也会经过它。只为当前客户端实例提供转发，限定官方目标与用户登记的外部连接，验证本机调用方的可实现方式。外部请求重新构造身份信息，日志只记录模型、路径类型、状态和耗时。用户选外部模型意味着任务中的相关代码、消息和工具结果会到所选服务，这一点应在连接设置处说明。

## 原型验收与决策

| 顺序 | 实验 | 可据此作出的决定 |
| --- | --- | --- |
| 1 | 在 Regravity 分支生成 Windows 2.36.0 的测试副本，登录 ChatGPT、授权订阅并读取实际账号可用的模型。 | 验证本机回调、凭据保存和模型发现。 |
| 2 | 选取一个模型，在 Antigravity 普通聊天中令其读取临时文件的随机值；核对调用、工具结果与下一轮回答。 | 只有真实订阅和宿主文件读取均成功，才开始角色适配。 |
| 3 | 在同一副本将 Neon 设为 Planner、ChatGPT 模型设为 Executor，验证原生调度和结果复核。需要定位移植差异时再用原版 AGY Lab 对照。 | 决定完整角色适配的安装形态。 |
| 4 | 重启后重开该任务，复核模型映射；关闭功能并恢复，核对官方文件哈希和已有功能。用不支持的版本样本验证兼容性提示。 | 决定能否从临时副本进入正式安装流程，以及哪部分需要随 Antigravity 更新维护。 |

## 在正式安装中使用供应商和模型

使用本分支构建的 Regravity，选择本机 Windows x64 Antigravity 2.36.0 安装目录。在主窗口的思考强度滑块下方点 **供应商和模型**，首次使用时点 **为此安装启用**。启用后，打开同一安装的 Antigravity 即可在 Regravity 内管理账号。关闭 Regravity 后，Antigravity 仍可正常聊天。

- **Google 账号**默认沿用正式版当前登录。所有账号共用 Antigravity 原有的本地项目、对话记录和外观设置。切换并重启后，可以从侧栏继续原来的对话。当前账号显示 Antigravity 提供的邮箱和显示名。切走后，该行保留最近确认的身份及配置备注。点 **添加 Google 账号** 并填写备注，然后选择 **在默认浏览器登录** 或 **复制登录链接**。选择复制后，待 Regravity 显示已复制，再把链接粘贴到本机想用的浏览器。
- **ChatGPT 订阅**点 **添加 ChatGPT 账号**，选择在默认浏览器登录或复制链接，再在浏览器里完成授权。账号保存成功后，浏览器会显示登录结果，Regravity 在账号下方显示 **已登录 ChatGPT · 订阅已授权**，并自动获取可用模型。在当前账号行点 **重新授权**，在其他账号行点 **切换**。每行都可以直接点 **移除** 并确认账号。
- **普通聊天**打开 **模型** 标签页，勾选希望出现在聊天菜单中的所有型号。可用搜索筛选列表，或点 **获取模型** 刷新目录。点一次 **应用所选模型并重启**，之后可在 Antigravity 会话底部的模型菜单直接切换。取消所有勾选并应用可移除聊天菜单中的订阅模型。使用订阅模型时，任务消息、代码和工具结果会发送到 OpenAI。
- **思考强度**使用订阅目录为各个型号提供的档位与默认值。打开聊天模型菜单，选择例如 **GPT-6.2 Sol** 后即可用菜单底部的思考强度滑块切换档位。滑块开关位于 Regravity 主窗口。
- **Orchestrator** 需要当前 Google 账号具有对应权限。在 Regravity 的 **模型** 中勾选 **允许 Orchestrator 使用 ChatGPT 订阅模型执行任务**，随订阅模型一起应用。在 Antigravity 的 **Settings → Models → Orchestrator Settings** 中，将 Orchestrator Model 设为 Neon，Executor Model 设为所选订阅模型，再在会话模型菜单选择 Orchestrator。
- **撤销更改**可在此页右上角的 **⋯** 菜单中点 **关闭供应商和模型**，保留当前语言、会话指标和思考强度设置。主窗口菜单中的 **还原官方版本** 会从干净备份恢复整个官方归档。

命令行通过现有的 apply 操作启用或关闭该功能。例如，在简体中文安装上运行：

```powershell
.\regravity.exe apply --locale zh-CN --account-models
.\regravity.exe apply --locale zh-CN --account-models=false
```

实际归档的安装和还原测试使用 `ANTIGRAVITY_ASAR` 指向官方干净归档，`ANTIGRAVITY_TEST_SERVER` 指向同版本语言服务，再运行 `go test -count=1 ./...`。账号切换、工具调用和历史回传的测试位于 `internal/models/test`，可运行 `node --test internal/models/test/*.test.cjs`。

订阅与多账号适配基于 AGY Lab 提交 `5aa7c3b7f59b0dbe6c6787e6791459ea8ab19b48`。随附模块保留其 [MIT 许可](../internal/models/runtime/vendor/LICENSE)。

### 正式安装实测

共享工作区在本机 Antigravity 2.36.0 上完成了账号往返切换验证。重新选择附加 Google 账号后，原有项目仍在侧栏，同一会话编号能打开原来的历史消息，输入框可以编辑草稿。

在本机 Windows x64 正式安装的 Antigravity 2.36.0 上，从 Regravity 主窗口完成订阅登录，获取到 10 个模型。选择 `gpt-6.2-sol` 并重启后，账号授权仍然有效。在两个无项目会话中分别测试了普通聊天和 Orchestrator。普通聊天通过工具读出临时文件里的随机值。Google AI Pro 账号下，Gemini 4 Neon High 将第二个文件交给 GPT 执行，收回工具结果后作答。两次最终回答均与各自文件中的 32 位随机值逐字一致。

在正式版勾选 `gpt-6.2-sol` 和 `gpt-6.2-astra` 并一次应用后，两者同时出现在原生聊天菜单。在同一个窗口从 Sol 切到 Astra 再切回 Sol，输入框显示的当前模型随即更新，进程保持运行。ChatGPT 添加账号时选择复制链接，Regravity 显示已复制；取消后原账号继续显示订阅已授权。Google 使用独立测试配置验证，原生登录页生成的链接已写入剪贴板，授权步骤留给账号持有人完成。

### 测试副本的 Windows 2.36.0 实机结果（2026-11-28）

通过浏览器授权后，测试副本读取到 10 个订阅模型。选择 GPT-6.2 Sol 并重启，普通聊天保留了选择。在原生会话 Reading Probe Text File 中，模型发起文件读取，Antigravity 执行并返回工具结果。模型随后给出的 32 位随机值与测试文件逐字一致。第一次调用暴露了宿主对 protobuf bytes 的要求，修复后整个 thoughtSignature 字段使用标准 Base64，回归测试覆盖宿主解码与状态回放。

初次测试使用 Starter 账号。正式版换到 Google AI Pro 后，重启副本即出现 Orchestrator 设置。规划者选 Gemini 4 Neon High，执行者选 GPT-6.2 Sol。首轮在 GPT 执行后遇到 Google HTTP 400，原因为外部工具调用缺少 Gemini 可识别的历史标记。按 [Google 的跨模型工具历史说明](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/thinking/thought-signatures) 处理后，在同一任务用新生成的文件复测，Neon 委派、GPT 工具调用及结果、Neon 最终复核均成功。最终回答的 32 位随机值与测试文件逐字一致。

多账号界面已识别旧版预览的真实 ChatGPT 授权。实机从 Pro 切到「备用账号」后，主窗口出现独立的 Google 登录页；切回「跟随正式版」，Pro 会话及其 Orchestrator 任务均恢复。第二个真实 Google 或 ChatGPT 账号仍需其持有人完成首次授权。
