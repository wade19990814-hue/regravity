<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><em>反重力起飛，Regravity 讓它落地——回歸你的語言與掌控。</em></p>
  <p><strong>在 Google Antigravity 切換多源模型、接續 Codex / Claude Code / Cursor / OpenCode 任務，並把關鍵決定帶到每一輪與新對話。</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="下載最新版 Windows x64 Regravity"></a>
    <a href="#獨立外掛"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="跨平台免補丁 Antigravity 外掛"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub 版本記錄"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.43.0_tested-26344D?style=for-the-badge" alt="已驗證適用 Antigravity App 2.43.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT 授權條款"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <strong>繁體中文</strong> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[快速上手](#快速上手) · [對話增強](#對話增強) · [帳號與模型](#帳號與模型) · [工作階段與筆記](#工作階段與網路) · [獨立外掛](#獨立外掛) · [更新與還原](#更新與還原)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#帳號與模型">在同一選單切換 Gemini、ChatGPT 和 Claude</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="對話模型選擇選單與思考強度滑塊"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#獨立外掛">把 Codex 工作階段無縫交接到 Antigravity</a></strong><br>
      <sub>獨立外掛 · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-zh.webp"><img src="../images/handoff-zh.webp" width="100%" alt="把 Codex 工作階段交接到 Antigravity 繼續"></a><br>
      <strong><a href="#對話增強">只帶著選取的圖釘開啟新對話</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="對話內訊息圖釘彈窗：左側跳轉欄入口、常駐與下輪 1x 注入膠囊、自訂圖釘與帶圖釘開新對話"></a>
    </td>
  </tr>
</table>

## 快速上手

依你的平台選擇合適的使用方式——兩者共用同一份本機圖釘與筆記，在 Windows 上也能無縫搭配：

| 使用方式 | 支援平台 | 適合情境 |
| --- | --- | --- |
| **[免補丁獨立外掛](#獨立外掛)** | Windows / macOS / Linux（`Antigravity 2.39+`） | 接續 Codex / Claude Code / Cursor / OpenCode 工作階段、檢索本機工作階段與筆記、用量統計、網路檢測、壓縮防遺忘／安全護欄與對話工具；不修改用戶端，升級自動保留。 |
| **[Windows 桌面工具（`regravity.exe`）](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)** | Windows x64（`Antigravity 2.43.0`） | 18 種介面語言、額度圓環、思考強度滑塊、對話訊息圖釘、懸浮狀態列、Google 多帳號切換、ChatGPT／自訂模型服務與即時模型調度。 |
| **桌面工具 + 配套外掛** *（Windows 推薦）* | Windows x64 | 兼具完整的用戶端增強與模型能力，並讓 Antigravity 直接在對話中檢索／儲存圖釘與本機筆記，背景掛鉤自動去重。 |

**Windows 桌面工具（`regravity.exe`）**：[下載 regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) 並直接執行：

1. **確認安裝資料夾。** 若 Antigravity 安裝在自訂路徑，點選 **更改位置** 選擇含有 `Antigravity.exe` 的資料夾。
2. 開啟 **功能增強**。 **全部開啟** 只套用至 **模型與工作階段**。在 **介面偏好** 中選擇滑鼠指標，或保留系統預設值。在 **增強翻譯** 中選取語言即可啟用。針對內建的 15 種語言，只有在 Antigravity 顯示語言相符時，才會補齊原生選單、系統匣、對話方塊及其他漏譯內容，並潤飾譯文。使用 `ar`、`bg`、`hu` 時，請將 Antigravity 保持為 **English**。即使關閉翻譯，浮動元件仍會跟隨目前的顯示語言。輸入內容與對話紀錄維持不變。
3. 完全結束 Antigravity（包含系統匣），再按一下 **套用並重新啟動**。重新開啟後即可關閉 Regravity。 **開關即時生效** 區域的設定無須重新啟動。

**跨工具接續外部工作階段（全平台）**：安裝[免補丁外掛](#獨立外掛)，在 **功能增強** 中開啟 **外部工作階段**，接著開啟 **外部工作階段** 頁面即可唯讀瀏覽本機 Codex、Claude Code、Cursor 或 OpenCode 紀錄。點選 **附加到目前對話**（或開啟 **`•••`** 選單選擇 **複製以繼續** / **開啟新對話** / **匯出**；不支援附加的宿主會直接顯示 **複製以繼續**），將精簡的交接摘要帶入 Antigravity 繼續工作。

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity · Antigravity 2.43.0 · 依是否需要重新啟動分組的功能、增強翻譯與滑鼠指標設定"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="模型選擇器右側圓環上方展開的會話指標與模型剩餘額度面板"></a>
</p>

<p align="center"><sub>設定視窗（Antigravity 2.43.0） · 對話指標與模型剩餘額度</sub></p>

## 對話增強

把模型額度、思考檔位、關鍵約束與背景任務進度放在觸手可及的位置。在 `regravity.exe` 的 **功能增強** 中按需開啟：

| 功能 | 使用方式 |
| --- | --- |
| **會話指標** | 游標停留在模型選單旁的圓環，查看 5 小時／每週額度、重設時間、上下文占比、速度與快取命中。 |
| **思考強度滑塊** | 開啟模型選單，直接拖曳滑塊切換支援的思考檔位。 |
| **對話訊息圖釘** | 點選任意訊息的圖釘圖示（或劃詞片段）固定到左側跳轉欄；展開圖釘面板可精準跳轉至段落、點 `+` 新增自訂圖釘、點 **注入** 一次設為 **下輪 1×**、再點一次設為 **常駐**（每輪生效），或點 **帶圖釘開新對話** 只攜帶圖釘開啟乾淨的新工作階段。 |
| **懸浮狀態列** | 切到其他視窗時保持精簡的置頂狀態列，點選任一任務或待確認請求即可直接回到對應對話。 |
| **壓縮防遺忘** | 無需重啟即時生效：長對話壓縮後的下一輪自動補充近期目標、進行中步驟與常駐規則。 |
| **安全護欄** | 無需重啟即時生效：執行高危終端機指令或存取 `.env`、私鑰前要求二次確認。 |

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="背景懸浮狀態列：淺色展開卡片與收合迷你膠囊，以及深色模式內建設定抽屜"></a>

## 帳號與模型

在同一工作區管理多個 Google 帳號、接入 ChatGPT 訂閱或 OpenAI / Anthropic 相容 API，並設定自動故障接力與省額分流路由。

> [!IMPORTANT]
> 需要修改用戶端的功能（介面語言、對話控制項、帳號切換與外部模型）依賴已驗證的 Windows 版本（目前為 **Antigravity 2.43.0**）。唯讀工具與獨立外掛不受用戶端更新影響。

- **Google 帳號**：在 Antigravity 登入後，於 **Google 帳號** 點選 **儲存目前帳號**。可儲存多個帳號並排比較即時額度，點選 **切換並重新啟動** 無縫切換，本機專案與對話紀錄保持不變。
- **ChatGPT 與自訂服務**：在 **供應商與模型** 登入 ChatGPT、掃描本機模型閘道，或新增相容 OpenAI / Anthropic 協定的端點；支援內嵌選取模型、連通性測試、切換 **快速模式**，以及按需開啟 Orchestrator 執行。
- **模型調度**：在 **模型調度** 開啟 **主對話自動接力**（遇到限流或錯誤時自動切換備用模型）與 **子任務省額分流**（將唯讀探索或標題／摘要分流至更輕量的模型），儲存即生效，無需重啟 Antigravity。
- **隱私遮罩**：截圖前開啟左下角 **隱私遮罩**，統一隱藏路徑、帳號、服務位址與日誌。

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="已儲存的 Google 帳號卡片，顯示 ULTRA、PRO 與 FREE 等級徽章及各模型群組環形剩餘額度"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="開啟隱私遮罩後的供應商開關與內嵌模型選取"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="模型調度頁面：主對話自動接力備選鏈、子任務省額分流與即時調度動態"></a>
</p>

<p align="center"><sub>模型調度：主對話自動接力與子任務省額分流（儲存即生效，無需重啟）</sub></p>

<details>
<summary>快速模式與 Orchestrator 模型設定截圖</summary>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="GPT-6.2 Sol 快速模式提示：2 倍速度與更高用量"></a><br>
        <sub>GPT-6.2 Sol 快速模式提示</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator 設定：Gemini 4 Neon 負責規劃、GPT-6.2 Sol 負責執行"></a><br>
        <sub>Orchestrator：Gemini 4 Neon 規劃、GPT-6.2 Sol 執行</sub>
      </p>
    </td>
  </tr>
</table>

</details>

## 工作階段與網路

以下工具無需為 Antigravity 打補丁——可直接在 `regravity.exe` 中開啟，也可透過下方獨立外掛直接在 Antigravity 內使用。

- **工作階段管理**：全文檢索本機對話、折疊思考與工具呼叫區塊、複製交接摘要、匯出 Markdown，或將舊工作階段安全移至系統資源回收筒。
- **本機筆記**：切換至獨立的 **筆記** 子頁新建、搜尋、編輯與複製可重複使用的 Markdown 筆記（自動記錄時間、來源工作階段與專案），一鍵將任意圖釘轉為筆記（**存為筆記**），並透過 Regravity Skill 讓 Antigravity 在對話中直接讀取或儲存筆記。
- **對話用量**：檢視 token 總量、快取命中率、預估 API 費用、每日活躍熱力圖、依模型／工作區統計與快取健康提醒。
- **網路檢測**：檢視代理伺服器／TUN 路由與 **IPv4 / IPv6** 出口資訊（地區、電信業者及 ASN），測試 Antigravity 和 AI 服務的連線狀態，比較 ChatGPT、Claude 與 Cloudflare 的出口。可視需要執行 **UDP/STUN 與上游 DNS/ECS** 洩漏檢測或頻寬測速，並複製已隱去敏感資訊的報告。指定代理伺服器時會略過系統 DNS 和 UDP 檢測。選用的 IPv4 STUN 檢測可能會暴露公開 IP，不涵蓋瀏覽器 WebRTC。未收到回應時無法判定結果。

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="深色模式下的工作階段管理：書籤、筆記分頁、思考區塊與工具呼叫開關"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="深色模式下的本機筆記頁面：搜尋、所屬專案與來源工作階段標籤、Markdown 內文及複製/跳轉操作"></a>
</p>

<p align="center"><sub>工作階段管理與獨立本機筆記（支援圖釘一鍵轉筆記與 Skill 呼叫）</sub></p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="對話用量儀表板，包含 token 彙總、每日趨勢與各模型用量"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="網路檢測：遮罩後的代理與 IPv4/IPv6 出口地區、頻寬測速及 AI 服務連通性"></a>
</p>

<p align="center"><sub>對話用量統計 · 網路檢測與頻寬測速</sub></p>

## 獨立外掛

- **Windows 搭配 `regravity.exe`**：這是 **Skill + MCP 橋接層**，讓 Antigravity 能在對話中直接搜尋、讀取與更新你的 **對話圖釘**（包含未設為注入的圖釘）與 **本機筆記**。在 **功能增強** 中開啟 **Regravity 配套外掛（Skill + MCP）**（或在 **工作階段 → 筆記** 中點選 **安裝 Skill 與 MCP**）。未改動的外掛檔案會隨 Regravity 更新自動保持同步；你在本機的修改會被保留，直到你主動選擇覆寫（覆寫前會先備份至資源回收筒）。
- **macOS / Linux / 免補丁獨立使用**（需 **Antigravity 2.39+** 與 **Node.js 22.5+**）：[`plugins/regravity`](../../plugins/regravity/README.md) 可作為完整免補丁版獨立運作（側欄 5 分頁 + 背景掛鉤 + Skill/MCP）。從 [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) 下載 `regravity-plugin-v<version>.zip` 並解壓縮至 Antigravity 外掛資料夾，或將下方提示詞貼到任意 Antigravity 對話即可自動安裝或更新：

```text
請幫我安裝（或更新）Regravity 外掛：先檢查本機 Node.js 版本（建議 22.5+），接著從 https://github.com/wadewu-ml/regravity 僅拉取 plugins/regravity 目錄，安裝至本機 Antigravity 全域外掛目錄（macOS/Linux 為 ~/.gemini/config/plugins/regravity，Windows 為 %USERPROFILE%\.gemini\config\plugins\regravity），清理暫存檔且不要手動修改 ~/.gemini/config/config.json。完成後確認外掛與 regravity_studio 服務已就緒，並提供 [Regravity](customization://regravity) 管理連結。
```

啟用後即可直接在對話裡請 Antigravity 幫忙：*「搜尋我的本機筆記裡的驗證設計」*、*「把這個決定存成本機筆記」*、*「把這條規則釘到目前工作階段」* 或 *「檢查我的 AI 網路連線」*。手動安裝步驟與功能比較請見 **[Regravity 外掛指南](../../plugins/regravity/README.md)**（或 [簡體中文指南](../../plugins/regravity/README.zh-CN.md)）。

## 更新與還原

- **更新**：看到 **設定** 旁出現藍點時可直接更新，或手動取代 `regravity.exe`。Antigravity 更新後，重新開啟 Regravity 即可一鍵恢復先前的語言與功能設定。
- **還原**：結束 Antigravity 後選擇 **設定 → 還原官方版本**（請保留 `resources/app.asar.clean-backup`）。即時掛鉤與配套外掛可在 **功能增強** 中獨立關閉。

<details>
<summary>PowerShell 命令列、從原始碼建置與常見問題</summary>

省略 `--locale` 會保留目前的翻譯設定。使用 `--locale en` 跟隨 Antigravity 的語言，或從 `.\regravity.exe locales` 列出的語言套件中選擇。

| 操作 | 指令 |
| --- | --- |
| 列出語言代碼 | `.\regravity.exe locales` |
| 套用繁體中文 | `.\regravity.exe apply --locale zh-Hant` |
| 啟用對話內控制項 | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| 啟用 / 停用外部模型 | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| 壓縮防遺忘掛鉤 | `.\regravity.exe rehydrate --enable` / `--disable` |
| 配套外掛管理 | `.\regravity.exe plugin --install` / `--update` / `--remove` |
| 狀態 / 診斷 / 還原 | `.\regravity.exe status` / `doctor` / `restore` |

- **從原始碼建置**（Windows、PowerShell 7、Go 1.26.3+、Wails v2 CLI）：`.\build.ps1 -Target gui` → `build/bin/regravity.exe`。
- **啟動時提示缺少 WebView2**：請安裝 [Microsoft Edge WebView2 執行階段](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) 後重新開啟 `regravity.exe`。

</details>

---

## 免責聲明

1. 本專案為非官方社群維護工具，與 Google 或 Antigravity 無任何隸屬、背書或授權關係。
2. Google Antigravity 及相關商標歸其各自權利人所有。
3. 本工具僅供個人學習與教育研究使用，請自行遵守相關軟體的使用條款。

[MIT 授權條款](../../LICENSE) · [翻譯來源與授權說明](../../assets/patches/TRANSLATION-NOTICES.txt)
