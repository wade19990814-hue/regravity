<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><strong>在 Google Antigravity 切換模型，接續其他工具的工作，將重要決定帶到新對話。</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="下載最新版 Windows x64 Regravity"></a>
    <a href="#獨立外掛"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Cross-platform zero-patch Antigravity plugin"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub 版本記錄"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.42.0_tested-26344D?style=for-the-badge" alt="已驗證適用 Antigravity App 2.42.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT 授權條款"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <strong>繁體中文</strong> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[快速上手](#快速上手) · [對話增強](#對話增強) · [帳號與模型](#帳號與模型) · [工作階段與網路](#工作階段與網路) · [獨立外掛](#獨立外掛) · [更新與還原](#更新與還原)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#帳號與模型">在同一選單切換 Gemini、ChatGPT 和 Claude</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="對話模型選擇選單與思考強度滑塊"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#獨立外掛">複製 Codex 工作階段摘要，貼到新對話繼續</a></strong><br>
      <sub>獨立外掛 · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-zh.webp"><img src="../images/handoff-zh.webp" width="100%" alt="複製 Codex 工作階段摘要，貼到新對話繼續"></a><br>
      <strong><a href="#對話增強">只帶著選取的圖釘開啟新對話</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="對話內訊息圖釘彈窗：左側跳轉欄入口、常駐與下輪 1x 注入膠囊、自訂圖釘與帶圖釘開新對話"></a>
    </td>
  </tr>
</table>

## 快速上手

Regravity 提供兩種形態，可單獨使用，也可以同時使用：
- **[獨立外掛](#獨立外掛)（Windows / macOS / Linux，Antigravity 2.39+）**：免修改用戶端，直接運作在 Antigravity 內部，用戶端升級後無需重新設定。
- **`regravity.exe`（Windows x64）**：免安裝桌面設定工具，負責用戶端介面語言、對話內控制項、多帳號切換、外部模型與調度，並內建工作階段與網路工具。套用完成後即可關閉。

[下載 regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) 並直接執行（左下角可切換 19 種設定視窗語言）：

1. **確認安裝資料夾。** 若用戶端裝在自訂路徑，點選 **更改位置** 選擇含有 `Antigravity.exe` 的資料夾。
2. **選擇語言與功能。** 在 **介面語言** 挑選需要的語言（或保留英文），在 **功能增強** 開啟需要的開關。翻譯僅涵蓋介面文字，不會更動輸入內容與對話紀錄。
3. **結束 Antigravity 並套用。** 儲存工作、完全結束 Antigravity 後點選 **套用變更**。待用戶端重新開啟，即可關閉 Regravity。

> [!WARNING]
> 若關閉視窗後 Antigravity 仍留在系統匣，請先從系統匣徹底結束。**強制退出並重試** 可能中斷進行中的工作階段並遺失未儲存的變更。

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity 設定視窗，顯示 Antigravity v2.42.0、左側導覽列以及已選取簡體中文"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="模型選擇器右側圓環上方展開的會話指標與模型剩餘額度面板"></a>
</p>

<p align="center"><sub>設定視窗（Antigravity 2.42.0） · 對話指標與模型剩餘額度</sub></p>

## 對話增強

| 功能開關 | 作用 |
| --- | --- |
| **會話指標** | 游標停留在模型選單旁的圓環，查看 5 小時與每週額度、重設時間、上下文占比、速度與快取命中。 |
| **思考強度滑塊** | 在模型選單內直接拖曳切換支援的思考檔位。 |
| **懸浮狀態列** | 切到其他視窗時仍能看到背景任務進度與待確認請求，點選任一列直接回到對應對話。 |
| **對話訊息圖釘** | 將重要訊息、劃詞片段或自訂圖釘固定到側邊跳轉欄並精準定位段落；在圖釘面板中點一次 **注入** 設為 **下輪 1×**，再點一次設為 **常駐**（每輪生效），或只攜帶圖釘一鍵開啟新對話。 |
| **壓縮防遺忘** | 長對話壓縮後的下一輪自動補充近期目標、進行中步驟、已釘約束與工作區上下文。 |
| **安全護欄** | 執行高危終端機指令或存取 `.env`、私鑰等敏感檔案前跳出二次確認。 |

前 4 項在點選 **套用變更** 時一併生效；後 2 項開關即時生效、無需重啟，若同時啟用了獨立外掛會自動去重，不會重複觸發。

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="背景懸浮狀態列：淺色展開卡片與收合迷你膠囊，以及深色模式內建設定抽屜"></a>

## 帳號與模型

> [!IMPORTANT]
> 需要修改用戶端的功能（介面語言、對話控制項、帳號切換與外部模型）依賴已驗證的 Windows 版本（目前為 **Antigravity 2.42.0**）。若日常仰賴這些能力，建議等 Regravity 適配後再升級用戶端；唯讀工具與獨立外掛不受用戶端更新影響。

- **Google 帳號**：在 Antigravity 登入後，於 **Google 帳號**（`Google 账号`）點選 **儲存目前帳號**。可儲存多個帳號並排查看額度，點選 **切換並重新啟動** 即可切換，本機專案與對話紀錄保持不變。
- **ChatGPT 與自訂服務**：在 **供應商與模型**（`供应商和模型`）登入 ChatGPT、掃描本機模型閘道，或新增相容 OpenAI / Anthropic 協定的自訂服務；支援內嵌選取模型、連通性測試、ChatGPT **快速模式**，以及按供應商開啟 Orchestrator 執行。
- **模型調度**：在 **模型調度**（`模型调度`）中分別設定 **主對話自動接力**（遇到限流、額度耗盡或伺服器異常時按序切換備用模型）與 **子任務省額分流**（將唯讀探索與背景標題／摘要分流到更輕量的模型，不打斷主對話）。
- **獨立開關與隱私**：關閉任意供應商都不會清除已儲存的金鑰與模型選擇；左下角 **隱私遮罩**（`隐私打码`）會統一隱藏路徑、帳號、服務位址與日誌，方便截圖分享。

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="已儲存的 Google 帳號卡片，顯示 ULTRA、PRO 與 FREE 等級徽章及各模型群組環形剩餘額度"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="開啟隱私遮罩後的供應商開關與內嵌模型選取"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="模型調度頁面：主對話自動接力備選鏈、子任務省額分流與即時調度動態"></a>
</p>

<p align="center"><sub>模型調度：主對話自動接力與子任務省額分流（儲存即生效，無需重啟）</sub></p>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="GPT-6.2 Sol 快速模式提示：2 倍速度與更高用量"></a><br>
        <sub>GPT-6.2 Sol 快速模式提示：2 倍速度與更高用量</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator 設定：Gemini 4 Neon 負責規劃、GPT-6.2 Sol 負責執行"></a><br>
        <sub>Orchestrator 設定：Gemini 4 Neon 負責規劃、GPT-6.2 Sol 負責執行</sub>
      </p>
    </td>
  </tr>
</table>

## 工作階段與網路

以下工具全程唯讀，可直接在 `regravity.exe` 中開啟（無需為用戶端打補丁），也可透過下方獨立外掛直接在 Antigravity 內使用。

- **對話用量**：檢視 token 總量、快取命中率、預估 API 費用、每日活躍趨勢、依模型／工作區統計以及快取健康提醒。
- **會話管理與本地筆記**：全文檢索本地對話、定位命中內容、折疊思考與工具呼叫、匯出 Markdown 或回收舊會話。內建獨立的 **筆記** 子頁，支援本地新建、搜尋、編輯、複製帶中繼資料的 Markdown（自動記錄時間、來源會話 ID/標題與專案），支援將圖釘一鍵轉為筆記，並可透過 Regravity Skill 與 MCP 工具由 Antigravity 直接讀取與儲存。
- **網路檢測**：檢視代理／TUN 與 IPv4/IPv6 出口地區、測試常用 AI 服務連通性、按需測速，並複製去識別化診斷報告。

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="深色模式下的工作階段管理：書籤、思考區塊與工具呼叫開關"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="深色模式下的本地筆記頁面：搜尋、所屬專案與來源會話標籤、Markdown 內文及複製/跳轉操作"></a>
</p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="對話用量儀表板：token 彙總、活躍熱力圖與每日趨勢"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="網路檢測：遮罩後的代理與 IPv4/IPv6 出口地區、頻寬測速及 AI 服務連通性"></a>
</p>

## 獨立外掛

適用於 **Windows、macOS 與 Linux**（需 **Antigravity 2.39+** 與 **Node.js 22.5+**），[`plugins/regravity`](../../plugins/regravity/README.md) 將 **工作階段與筆記**、**外部工作階段**（Codex、Claude Code、Cursor、OpenCode）、**對話用量**、**網路檢測**、**功能增強** 以及可供對話直接呼叫的工具（包含讀寫對話圖釘與本地筆記）直接整合至 Antigravity 側欄與輔助面板，無需修改用戶端。

- **Windows 使用者透過 `regravity.exe`**：可直接在 **功能增強 → 配套外掛與 Skill** 中按需開啟（預設不自動安裝，始終保留你本機修改過的檔案，並可選隨 Regravity 自動更新未改動檔案）。
- **獨立安裝 / macOS / Linux**：可從 [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) 下載 `regravity-plugin-v<version>.zip` 解壓縮至 Antigravity 外掛目錄，或複製下方提示詞傳送至任意 Antigravity 對話即可自動安裝或更新：

```text
請幫我安裝（或更新）Regravity 外掛：先檢查本機 Node.js 版本（建議 22.5+），接著從 https://github.com/wadewu-ml/regravity 僅拉取 plugins/regravity 目錄，安裝至本機 Antigravity 全域外掛目錄（macOS/Linux 為 ~/.gemini/config/plugins/regravity，Windows 為 %USERPROFILE%\.gemini\config\plugins\regravity），清理暫存檔且不要手動修改 ~/.gemini/config/config.json。完成後確認外掛與 regravity_studio 服務已就緒，並提供 [Regravity](customization://regravity) 管理連結。
```

手動安裝步驟及與 `regravity.exe` 的功能比較請見 **[Regravity Plugin Guide](../../plugins/regravity/README.md)**（或 [簡體中文指南](../../plugins/regravity/README.zh-CN.md)）。

## 更新與還原

- **更新**：看到 **設定** 旁出現藍點時可直接更新，或手動取代 `regravity.exe`。Antigravity 用戶端更新後，重新開啟 Regravity 即可一鍵恢復上次的語言與功能設定。
- **還原**：儲存工作、結束 Antigravity，再進入 **設定 → 還原官方版本**。請勿刪除安裝目錄內的 `resources/app.asar.clean-backup`。即時生效的掛鉤與配套外掛皆可在 **功能增強** 中單獨關閉。

<details>
<summary>PowerShell 命令列、從原始碼建置與常見問題</summary>

可將 `en` 換成 `.\regravity.exe locales` 列出的任一語言代碼。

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
