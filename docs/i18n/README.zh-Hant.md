<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><em>反重力起飛，Regravity 讓它落地——回歸你的語言與掌控。</em></p>
  <p>面向 <strong>Google Antigravity</strong> 的增強套件：Windows 桌面工具提供 18 種介面翻譯、額度指標、思考強度滑桿、懸浮狀態條、多帳號切換與外部模型調度；另附跨平台免補丁外掛，內建工作階段管理、用量體檢、網路檢測與安全護欄。</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="下載最新版 Windows x64 Regravity"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub 版本記錄"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.41.1_tested-26344D?style=for-the-badge" alt="已驗證適用 Antigravity App 2.41.1">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT 授權條款"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <strong>繁體中文</strong> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[快速上手](#快速上手) · [對話增強](#對話增強) · [帳號與模型](#帳號與模型) · [工作階段與網路](#工作階段與網路) · [獨立外掛](#獨立外掛) · [更新與還原](#更新與還原) · [命令列](#powershell)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="對話模型選擇選單與思考強度滑塊"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="模型選擇器右側圓環上方展開的會話指標與模型剩餘額度面板"></a>
</p>

<p align="center"><sub>對話模型選擇選單與思考強度滑塊 · 對話指標與模型剩餘額度</sub></p>

## 快速上手

> [!TIP]
> **兩種使用形態（可單獨使用，也可同時安裝，互不衝突）：**
> - **`regravity.exe` 桌面設定工具（Windows x64，見下文）**：一次套用用戶端級增強（18 種介面中文化、對話內額度圓環、思考強度滑塊、背景懸浮狀態列、Google 多帳號切換、接入外部模型與自動退回排程），同時內建獨立的工作階段與網路工具。套用後即可關閉程式。
> - **[Regravity 獨立外掛](#獨立外掛)（Windows / macOS / Linux，Antigravity 2.39+）**：免補丁直接嵌入 Antigravity 左側邊欄與對話輔助欄（工作階段管理、用量與快取體檢、網路檢測與測速、Agent 對話工具、壓縮防遺忘與安全護欄），用戶端升級後自動保留。

[下載 regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)，在 **Windows x64** 上直接執行，無需安裝。左下角可切換設定視窗的 19 種語言。

1. **確認安裝資料夾。** 若偵測路徑有誤，點選 **更改位置**，選擇含有 `Antigravity.exe` 的資料夾。
2. **選擇語言與功能。** 在 **介面語言** 中挑選繁體中文等 18 種翻譯之一，也可保留英文。翻譯不會改動輸入內容與對話紀錄。在 **功能增強** 中開啟需要的控制項。
3. **儲存工作並結束 Antigravity**，點選 **套用變更**。待 Antigravity 重新開啟後，即可關閉 Regravity。

> [!WARNING]
> 若關閉視窗後 Antigravity 仍常駐於系統匣，請從系統匣結束。使用 **強制退出並重試** 會中斷進行中的工作階段，可能遺失尚未儲存的變更。

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity 設定視窗，顯示 Antigravity v2.40.0、左側導覽列以及已選取簡體中文"></a>
</p>

<p align="center"><sub>設定視窗（Antigravity 2.40.0）</sub></p>

## 對話增強

| 在功能增強中開啟 | 在哪裡使用 |
| --- | --- |
| **會話指標** | 游標停留在模型選單旁的圓環，查看 5 小時與每週額度及重設時間。產生呼叫後還可檢視上下文用量、輸出速度、快取命中率與首 token 延遲。 |
| **思考強度滑塊** | 開啟模型選單，拖曳至支援的檔位後放開即生效。 |
| **懸浮狀態列** | 切換至其他視窗時追蹤背景對話與待確認請求，點選任一列即可跳回該對話。也可收合狀態列，或在內建抽屜調整透明度與提示音。 |
| **壓縮防遺忘** | 長對話壓縮後的下一次呼叫會補充一次摘要，涵蓋使用者要求、進行中的步驟、近期錯誤、相關檔案與可用的 Git 狀態。 |

前 3 項控制項會在點選 **套用變更** 時寫入用戶端補丁；**壓縮防遺忘** 則是開啟即生效、無需重啟，它會在 `~/.gemini/config/hooks.json` 註冊全域 `PreInvocation` 掛鉤（依序選用 Node.js、Python 3 或 PowerShell），自動過濾常見金鑰並預設限制在 16 KiB 內（若不希望將工作區資訊帶入模型上下文，請保持關閉）。若同時安裝了下方的 [Regravity 獨立外掛](#獨立外掛)，兩邊會自動共用狀態去重，不會重複注入。

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="背景懸浮狀態列：淺色展開卡片與收合迷你膠囊，以及深色模式內建設定抽屜"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="模型選單中的思考強度滑塊，目前為高"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="模型選單中的思考強度滑塊，目前為極高"></a>
</p>

<p align="center"><sub>對比高與極高兩個思考檔位</sub></p>

## 帳號與模型

> [!IMPORTANT]
> 需要修改用戶端的功能（介面翻譯、對話懸浮控制項、Google 帳號切換與外部模型接入）需搭配已驗證的 Antigravity 版本（目前為 Windows x64 **2.41.1**）。若高度仰賴外部模型或帳號切換，建議等對應的 Regravity 更新釋出後再升級用戶端；免補丁功能（工作階段管理、對話用量、網路檢測、壓縮防遺忘與 [Regravity 獨立外掛](#獨立外掛)）不受用戶端更新影響。

- **Google 多帳號**：在 Antigravity 內登入後，於 **Google 帳號**（`Google 账号`）點選 **儲存目前帳號**；點選 **新增 Google 帳號** 可繼續加入更多帳號（共用本機專案與對話紀錄），支援檢視 `FREE`/`PRO`/`ULTRA` 訂閱等級與額度，並透過 **切換並重新啟動** 切換。
- **ChatGPT 與自訂服務**：在 **供應商與模型**（`供应商和模型`）登入 ChatGPT、點選 **掃描本機**（`扫描本机`）自動探索本機回送模型閘道，或新增自訂服務（支援 **Chat Completions**、**Responses** 與 **Anthropic Messages**）；勾選模型後可點選 **測試已選模型** 批次驗證，支援為 ChatGPT 模型切換 **快速模式**，並可依供應商類型獨立開啟 Orchestrator 執行。
- **模型排程**：在 **模型排程**（`模型调度`）中，**主對話自動接力**（429 / 額度耗盡 / 5xx 輸出前按序切換，支援 ChatGPT 帳號輪替、單模型專屬鏈與冷卻）與 **子任務省額分流**（唯讀探索子代理與背景標題/摘要獨立分流，支援單獨設定思考強度，不可用或耗盡時自動退回原模型）彼此獨立運作。
- **獨立開關與隱私**：每個供應商皆有獨立開關，停用時仍保留已儲存的金鑰與勾選狀態；側欄底部的 **隱私遮罩**（`隐私打码`）會跨頁面隱藏路徑、帳號、網址、IP 位址與日誌。

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="已儲存的 Google 帳號卡片，顯示 ULTRA、PRO 與 FREE 等級徽章及各模型群組環形剩餘額度"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="開啟隱私遮罩後的供應商開關與內嵌模型選取"></a>
</p>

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

這三項唯讀工具可直接在 `regravity.exe` 視窗內使用（無需修改 Antigravity），也可透過下方的 [Regravity 獨立外掛](#獨立外掛) 直接嵌入 Antigravity 內部使用。

- **對話用量** 彙總 token 總量、快取命中率、活躍熱力圖、每日趨勢與模型用量分布，並可依工作區或關鍵字篩選近期對話。
- **工作階段管理** 支援本機紀錄全文搜尋、閱讀 Markdown、收合思考過程與工具呼叫、加入書籤與備註、匯出 Markdown，以及將舊對話移至資源回收筒。
- **網路檢測** 可比對代理設定與 IPv4/IPv6 出口地區，按需測試 AI 服務或加測串流網站，獨立測量頻寬與抖動，並複製去識別化報告。

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="對話用量儀表板：token 彙總、活躍熱力圖與每日趨勢"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="深色模式下的工作階段管理：書籤、思考區塊與工具呼叫開關"></a>
</p>

<p align="center">
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="58%" alt="網路檢測：遮罩後的代理與 IPv4/IPv6 出口地區、頻寬測速及 AI 服務連通性"></a>
</p>

## 獨立外掛

適用於 **Windows、macOS 與 Linux**（需 **Antigravity 2.39+** 與 **Node.js 22.5+**），[`plugins/regravity`](../../plugins/regravity/README.md) 提供免補丁原生外掛，可從 Antigravity 左側邊欄或對話輔助面板（`+` 選單）開啟：

- **四分頁工作台與 Agent 工具**：內建 **工作階段管理**（書籤備註、附加交接膠囊至對話、匯出 `.md` 至 `~/Downloads`）、**對話用量與快取體檢**、**網路檢測與 Cloudflare 測速**，也可直接在對話中請 Agent 檢索歷史紀錄或診斷網路（閒置僅佔約 `115 tokens`）。
- **即時生效的守護掛鉤**：於外掛 **功能增強** 頁即時切換 **壓縮防遺忘**（預設開啟）、**長任務完成提醒** 與 **高危終端機指令 / 敏感檔案確認**（關閉時零子行程開銷）。

**讓 Antigravity Agent 一鍵安裝 / 更新——複製下方提示詞傳送至任意 Antigravity 對話：**

```text
請幫我安裝（或更新）Regravity 外掛：先檢查本機 Node.js 版本（建議 22.5+），接著從 https://github.com/wadewu-ml/regravity 僅拉取 plugins/regravity 目錄，安裝至本機 Antigravity 全域外掛目錄（macOS/Linux 為 ~/.gemini/config/plugins/regravity，Windows 為 %USERPROFILE%\.gemini\config\plugins\regravity），清理暫存檔且不要手動修改 ~/.gemini/config/config.json。完成後確認外掛與 regravity_studio 服務已就緒，並提供 [Regravity](customization://regravity) 管理連結。
```

完整手冊請見 **[Regravity Plugin Guide](../../plugins/regravity/README.md)**（或 [簡體中文指南](../../plugins/regravity/README.zh-CN.md)）。

## 更新與還原

- **更新**：當 **設定** 出現藍點時點選更新，或直接取代執行檔。用戶端或工具更新後，重新開啟 Regravity 並點選 **重新套用**。開啟設定視窗也會自動重新整理已啟用的壓縮防遺忘腳本。
- **還原**：先儲存工作並結束 Antigravity，再前往 **設定 → 還原官方版本**。請保留安裝目錄內的 `resources/app.asar.clean-backup`。若要移除壓縮防遺忘掛鉤，請在 **功能增強** 中單獨關閉。

## PowerShell

可將 `en` 換成 `.\regravity.exe locales` 列出的任一語言代碼。

| 操作 | 指令 |
| --- | --- |
| 列出語言代碼 | `.\regravity.exe locales` |
| 套用繁體中文 | `.\regravity.exe apply --locale zh-Hant` |
| 保留英文並啟用增強項目 | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| 啟用 / 停用供應商與模型 | `.\regravity.exe apply --locale en --account-models` / `.\regravity.exe apply --locale en --account-models=false` |
| 開啟 / 關閉壓縮防遺忘 | `.\regravity.exe rehydrate --enable` / `.\regravity.exe rehydrate --disable` |
| 查看狀態 / 診斷 / 還原 | `.\regravity.exe status` / `doctor` / `restore` |

- **從原始碼建置**（Windows、PowerShell 7、Go 1.26.3+、Wails v2 CLI）：執行 `.\build.ps1 -Target gui` → `build/bin/regravity.exe`。

## 常見問題

- **啟動時提示缺少 WebView2** — 請安裝 [Microsoft Edge WebView2 執行階段](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) 後重新執行 `regravity.exe`。

---

## 免責聲明

1. 本專案為非官方社群維護工具，與 Google 或 Antigravity 無任何隸屬、背書或授權關係。
2. Google Antigravity 及相關商標歸其各自權利人所有。
3. 本工具僅供個人學習與教育研究使用，請自行遵守相關軟體的使用條款。

[MIT 授權條款](../../LICENSE) · [翻譯來源與授權說明](../../assets/patches/TRANSLATION-NOTICES.txt)
