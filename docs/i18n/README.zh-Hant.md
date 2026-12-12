<div align="center">
  <img src="../../frontend/dist/appicon.png" width="68" height="68" alt="Regravity 圖示">
  <h1>Regravity</h1>
  <p><em>反重力起飛，Regravity 讓它落地——回歸你的語言與掌控。</em></p>
  <p>可攜式工具 Regravity 為 Windows 版 <strong>Google Antigravity</strong> 提供 18 個翻譯套件、會話指標與模型額度、思考強度滑桿、背景懸浮狀態列、本機對話用量與工作階段管理，以及 Google 多帳號切換、ChatGPT 訂閱模型與自訂 OpenAI 相容服務。設定視窗支援 19 種語言。</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-0F9D58?style=flat&logo=windows&logoColor=white" alt="下載最新版 Windows x64 Regravity"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-18181B?style=flat&logo=github" alt="GitHub 版本記錄"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.40.0_tested-18181B?style=flat" alt="已驗證適用 Antigravity App 2.40.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-18181B?style=flat" alt="MIT 授權條款"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <strong>繁體中文</strong> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

<br>

<p align="center">
  <a href="../images/language-settings.webp">
    <img src="../images/language-settings.webp" width="580" alt="Regravity 設定視窗，顯示 Antigravity v2.37.0、左側導覽列以及已選取簡體中文">
  </a>
  <br>
  <sub>Regravity 設定視窗，圖中用戶端為 Antigravity 2.37.0。</sub>
</p>

## 核心能力

- **18 個翻譯套件，不碰對話內容** — 翻譯設定、對話區控制項、模型選單、原生選單與結束提示，不改動使用者輸入與聊天紀錄。
- **對話指標與模型額度** *（可選）* — 在模型選擇器右側新增自適應膠囊（寬欄自動展開顯示目前模型額度與串流輸出速度，也可在彈窗右上角一鍵切換為極簡圓環），懸停即可查看上下文已用、串流輸出速度、含思考總速度、快取命中率、首 token 延遲與本地重設時間。
- **思考強度滑桿** *（可選）* — 在模型選單中為支援調節的模型嵌入膠囊滑桿，拖曳即切檔位。
- **背景懸浮狀態列** *（可選）* — 當 Antigravity 切到背景時，以永遠置頂的小型浮動列顯示執行中、等待確認、已完成與發生錯誤的對話；點選任一項目即可直接跳回該對話，支援收合為迷你膠囊，並可在內建設定抽屜調整透明度、永遠置頂、前景顯示與完成提示音。
- **上下文壓縮後自動恢復** *（可選）* — 透過 Antigravity 原生 `PreInvocation` 鉤子，在長對話發生上下文壓縮後自動回注關鍵目標與活躍檔案上下文（無需修改用戶端，開啟即生效）。
- **對話用量與本機工作階段管理** *（內建唯讀）* — 在 **對話用量** 中檢視 token 總量、快取命中率、活躍熱力圖與每日趨勢；在 **工作階段管理** 中全文搜尋、依專案分組、閱讀對話（支援收合思考過程與一鍵隱藏工具呼叫）、加入書籤與備註、匯出 Markdown，以及批次移至資源回收筒清理舊對話。
- **供應商與模型** *（可選）* — 支援 Google 多帳號切換（共用本機專案與歷史，並直接在 Regravity 檢視各帳號訂閱等級 `FREE` / `PRO` / `ULTRA` 與剩餘額度）、ChatGPT 訂閱模型（含快速模式）以及自訂 OpenAI 相容服務，兩者皆可獨立啟用為 Orchestrator 執行模型。
- **網路檢測** *（內建按需）* — 自動識別系統/環境變數代理與 TUN 虛擬網卡，檢查 IPv4/IPv6 雙棧出口與受限/地區衝突預警，支援「僅測 AI」（Google、Antigravity API、Gemini、ChatGPT、Claude、Grok、Meta AI、Perplexity、GitHub 及已啟用自訂服務）與「完整檢測」（含主流串流），內建獨立按需頻寬測速與脫敏報告複製。
- **獨立組合，逐位元組還原** — 各項增強功能皆可分別開啟並相容官方英文介面；套用後無需常駐背景，保留與目前 Antigravity 版本相符的乾淨備份即可逐位元組還原。

## 快速上手

> [!TIP]
> 括號內是上方截圖中的簡體中文按鈕名稱。

在左側欄底部可以選擇設定視窗的語言；其上方的 **隱私遮罩**（`隐私打码`）開關可跨頁面隱藏敏感資訊，方便截圖分享；左側 **設定**（`设置`）中還可將 **外觀主題**（`外观主题`）切換為 **跟隨系統**、**淺色** 或 **深色**。

### 套用設定

1. 按兩下執行 `regravity.exe`。若未自動找到正確安裝位置，點選 **更改位置**（`更改位置`）並選擇含有 `Antigravity.exe` 的資料夾。
2. 在 **介面語言**（`界面语言`）中選擇目標語言（若僅想保留英文介面並開啟可選功能，選 **English** 即可）。
3. 切換到左側 **功能增強**（`功能增强`），依需求開啟 **會話指標**（`会话指标`）、**思考強度滑桿**（`思考强度滑块`）、**懸浮狀態列**（`悬浮状态条`）或 **壓縮後自動恢復上下文**（`上下文压缩后自动恢复`）。
4. 儲存工作並結束 Antigravity，點選右下角 **套用變更**（`应用更改`）。Antigravity 會以新設定重新開啟（也可點選 **開啟 Antigravity** / `打开 Antigravity` 啟動），之後即可關閉本工具。

> [!WARNING]
> 若提示 Antigravity 仍在執行，請先儲存工作後正常結束。使用 **強制結束並重試**（`强制退出并重试`）會中斷進行中的工作階段，尚未儲存的變更可能會遺失。

### 重新套用與還原

- **重新套用** — Regravity 更新了翻譯或擴充功能時，點選 **重新套用**（`重新应用`）即可生效。
- **還原官方版本** — 先結束 Antigravity，開啟左側 **設定**（`设置`），點選 **還原官方版本**（`还原官方版本`）並確認，即可移除所選安裝中的翻譯和各項擴充功能。

> [!IMPORTANT]
> 首次套用時，工具會在 Antigravity 安裝目錄自動備份原檔案至 `resources/app.asar.clean-backup`。如需日後還原，請保留該檔案。

## 可選功能

### 會話指標與模型額度

- **送出第一則訊息前即可查額度** — 游標移至模型選擇器旁的圓環或已展開的膠囊，即可查看 Google 各模型群組在不同週期的剩餘額度。停在百分比上可查看本地重設時間。
- **產生模型呼叫後顯示即時指標** — 指標會顯示估算的上下文使用比例。面板也會顯示 **串流輸出速度**、**含思考總速度**、快取命中率與首個 token 延遲。點一下指標可固定或關閉面板，使用面板上方的按鈕在 **自動展開** 與 **極簡圓環** 之間切換。
- **多面板獨立統計** — 分割畫面、側問和子代理面板各自讀取對應會話最近一次有資料的本機紀錄，無法取得的項目顯示為 `—`。

<p align="center">
  <a href="../images/session-quota-before-first-call.webp">
    <img src="../images/session-quota-before-first-call.webp" width="420" alt="模型選擇器右側圓環上方展開的會話指標與模型剩餘額度面板">
  </a>
  <br>
  <sub>新對話即可直接查看各模型群組剩餘額度；產生首次呼叫後上方指標自動填入。</sub>
</p>

### 思考強度滑桿

開啟 **思考強度滑桿**（`思考强度滑块`）並套用變更後，開啟 Antigravity 模型選單，支援直接選擇思考強度的模型會在用量選項上方顯示滑桿——拖曳檔位預覽，放開即生效。

<p align="center">
  <a href="../images/thinking-effort-high.webp">
    <img src="../images/thinking-effort-high.webp" height="340" alt="模型選單中的思考強度滑桿，目前為高">
  </a>
  &nbsp;&nbsp;
  <a href="../images/thinking-effort-max.webp">
    <img src="../images/thinking-effort-max.webp" height="340" alt="模型選單中的思考強度滑桿，目前為極高">
  </a>
  <br>
  <sub>常規檔位（高）與高亮最高檔位（極高），直接在模型選單中拖曳切換。</sub>
</p>

### 懸浮狀態列

在左側 **功能增強**（`功能增强`）中開啟 **懸浮狀態列**（`悬浮状态条`）並套用變更即可使用：

- **背景動態一目了然** — 當 Antigravity 處於背景時，精簡的浮動視窗會以雙行列表顯示執行中、等待確認、已完成與發生錯誤的對話，並附帶狀態圖示、經過時間計時與工作區標籤。點選任一列即可還原 Antigravity 並直接跳至該對話。
- **收合迷你膠囊、清理與智慧隱藏** — 可收合為顯示各狀態數量的迷你膠囊，自由拖曳調整位置（縮放時自動貼齊最近的螢幕邊緣），並可單筆忽略或一次清除已完成項目。關閉浮動列後會保持隱藏，直到其他對話需要確認、完成或發生錯誤時再出現。
- **內建設定抽屜** — 點選浮動列上的齒輪圖示，即可調整 **透明度**（55%–100%，關閉抽屜後游標懸停會自動恢復 100%）、**永遠置頂**、**Antigravity 在前景時也顯示** 與 **完成提示音**。

<p align="center">
  <a href="../images/floating-hud.webp">
    <img src="../images/floating-hud.webp" width="600" alt="淺色模式下的懸浮狀態列與收合迷你膠囊，以及深色模式下展開的內建設定抽屜">
  </a>
  <br>
  <sub>淺色懸浮狀態列（展開清單與迷你膠囊）與深色內建設定抽屜。</sub>
</p>

### 壓縮後自動恢復上下文

在設定視窗中切換 **壓縮後自動恢復上下文** 即可立即生效，無需點擊 **套用變更**，也不需要重新啟動 Antigravity：

- **無侵入掛鉤與自動執行環境** — 開啟後會依 `Node.js → Python 3 → PowerShell` 順序自動選用本機執行環境，將 `regravity-compact-rehydrate`（`PreInvocation`）項目無損寫入 `~/.gemini/config/hooks.json` 並建立配套腳本，完整保留其他自訂掛鉤。關閉開關會一併移除該項目與腳本（**還原官方版本** 僅恢復用戶端檔案，不影響掛鉤設定）。
- **僅在發生新壓縮時回注一次** — 一般輪次直接回傳 `{}`，幾乎無額外開銷；僅當對話紀錄出現新的上下文壓縮事件時，才會將精簡後的錨點摘要（首則初始需求加上壓縮前最近數則使用者需求、近期修改與檢視的檔案、近期關鍵動作）注入一次，避免重複灌水，並略過開啟前較早的歷史壓縮。
- **自動去識別與按需開啟** — 回注前會自動遮蔽常見金鑰與憑證（如 Bearer Token、API Key、私鑰等）並限制總長度（預設上限 16 KB）。若原生壓縮在你的對話中銜接已足夠穩定，可保持關閉；長對話經常忘記早期限制或重複搜尋檔案時再開啟。

### 供應商與模型

> [!IMPORTANT]
> **Google 帳號切換** 與 **第三方模型接入** 仰賴已驗證的用戶端版本（目前為 Windows x64 版 **Antigravity 2.40.0**）。Antigravity 推出新版本後、在對應的 Regravity 更新釋出前，這兩項功能可能暫時無法使用（介面翻譯與其他增強通常不受影響）。若日常仰賴帳號切換或第三方模型，建議等 Regravity 支援新版本後再更新 Antigravity。

在左側欄開啟 **Google 帳號**（`Google 账号`）或 **供應商與模型**（`供应商和模型`），即可為 Windows x64 版 Antigravity 2.40.0 啟用此功能：

- **Google 多帳號與 ChatGPT 訂閱** — 在 Antigravity 內登入 Google 後，到 Regravity 點選 **儲存目前帳號**。若要新增其他 Google 帳號，點選 **新增 Google 帳號** 會先自動備份目前帳號並重新啟動 Antigravity 進入登入畫面，在用戶端內登入後，Regravity 會自動儲存新帳號。已儲存帳號會直接顯示訂閱等級徽章（`FREE`、`PRO`、`ULTRA`）以及各模型群組的剩餘額度與重設時間，方便在點選 **切換並重新啟動** 前先確認可用餘量。登入 ChatGPT 時，可在預設瀏覽器登入，或複製連結至本機其他瀏覽器；所有 Google 帳號共用本機原有的專案與對話紀錄。在 **模型** 中勾選訂閱模型並套用重啟後，即可在聊天選單切換。若 Google 帳號具備 Orchestrator 權限，可在套用前勾選允許 Orchestrator 使用 ChatGPT 訂閱模型，以 Neon 規劃、GPT 執行。
- **自訂 OpenAI 相容服務** — 在 **供應商 → 自訂服務** 填寫名稱與 API 位址，服務需要驗證時再填寫金鑰（免驗證服務可留空），選擇 **Chat Completions**（預設）或 **Responses**（本機閘道如 Magpie 可使用 `http://127.0.0.1:3425/v1`）。在 **模型** 頁取得清單或手動加入模型 ID，跨服務多選並可點選 **測試已選模型** 批次測試對話與工具呼叫，確認後一次套用；在 **模型設定** 可編輯顯示名稱、測試單一模型，或覆寫上下文長度（留空採服務回報值，未回報預設 8,192 tokens）。若需將自訂服務模型也作為 Orchestrator 執行模型，可在套用前獨立勾選 **允許 Orchestrator 使用自訂服務模型執行任務** 並於 **模型設定** 確認上下文長度（需 Google 帳號具備 Orchestrator 權限）。
- **獨立開關、快速模式與隱私遮罩** — ChatGPT 訂閱與各個自訂服務皆有獨立開關；新服務預設關閉，首次勾選模型後標記為待啟用，點選 **套用並重新啟動** 生效，點選 **取消變更** 則捨棄待套用的改動。停用僅隱藏模型並保留帳號、金鑰、勾選與先前 Orchestrator 執行模型設定。支援加速的 ChatGPT 模型可點輸入框模型名旁閃電切換 **快速模式**（空心關、實心開，會消耗更多訂閱額度，按帳號與模型記憶，獨立於思考強度）。左側欄底部的全域 **隱私遮罩**（`隐私打码`）開關可一鍵隱藏安裝路徑、帳號、服務位址、對話用量、工作階段紀錄與日誌。
- **資料路由、切換與帳號清理** — 使用訂閱模型或自訂服務時，對話歷史、相關程式碼與工具結果會透過對應帳號或金鑰傳送至 OpenAI 或指定端點。切換 ChatGPT 帳號會先彈確認且無需重啟（進行中的工具呼叫會回傳給發起帳號）；切換 Google 帳號需點選 **切換並重新啟動**。停用或還原官方版會保留本機項目與授權：中斷 ChatGPT 請在 Regravity 移除。移除已儲存的 Google 帳號會清除 Regravity 中的副本。在 Antigravity 內登出可結束目前的 Google 登入。

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="580" alt="已儲存的 Google 帳號清單，顯示 ULTRA、PRO、FREE 訂閱等級徽章與各模型群組配額進度列"></a>
  <br>
  <sub>已儲存的 Google 帳號訂閱等級徽章與各模型群組配額總覽（已開啟隱私遮罩）。</sub>
</p>

<p align="center">
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="隱藏帳號資訊後的供應商與開關"></a>
  <a href="../images/model-selection.webp"><img src="../images/model-selection-preview.webp" width="49%" alt="多選要在對話中使用的模型"></a>
</p>

<table>
  <tr>
    <td width="35%" valign="top">
      <p align="center">
        <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="305" alt="對話中的模型選單與思考強度滑桿"></a><br>
        <sub>對話中的模型選單與思考強度滑桿</sub>
      </p>
    </td>
    <td width="65%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="GPT-6.2 Sol 快速模式的提示：2 倍速度，用量較高"></a><br>
        <sub>GPT-6.2 Sol 快速模式的提示：2 倍速度，用量較高</sub>
      </p>
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator 設定：Gemini 4 Neon 負責規劃，GPT-6.2 Sol 負責執行"></a><br>
        <sub>Orchestrator 設定：Gemini 4 Neon 負責規劃，GPT-6.2 Sol 負責執行</sub>
      </p>
    </td>
  </tr>
</table>

### 對話用量與本機工作階段管理

這兩個檢視直接內建於 Regravity，以唯讀模式讀取本機 Antigravity 資料，無需修改用戶端或重新啟動：

- **對話用量**（`会话用量`）— 掃描本機對話資料庫，彙總 token 總量、快取命中率、活躍熱力圖、每日趨勢，以及依模型與工作區分類的用量分布。
- **工作階段管理**（`会话管理`）— 支援標題、訊息與程式碼的全文搜尋；工作區篩選與多種排序（最近活躍、最早建立、依專案分組、佔用空間、訊息數）；對話閱讀器支援收合思考過程、自動摺疊連續工具步驟與 **顯示工具** 開關（複製或匯出 `.md` 時亦同步套用）；支援單則訊息與整個工作階段的書籤與可搜尋備註，以及單筆或批次移至 Windows 資源回收筒清理。

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="淺色模式下的對話用量儀表板，包含 token 彙總、活躍熱力圖與每日趨勢"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="深色模式下的本機工作階段管理，包含書籤、思考過程與工具顯示開關"></a>
  <br>
  <sub>對話用量儀表板（淺色模式）與本機工作階段管理閱讀器（深色模式）。</sub>
</p>

## 更新與命令列

### 更新說明

- **Antigravity 更新後** — 若翻譯或增強元件消失，請先對照頂端已驗證的用戶端版本，再重新開啟工具套用設定即可。請注意，**Google 帳號切換** 與 **第三方模型接入** 在 Antigravity 更新至新版後、對應的 Regravity 更新釋出前可能暫時無法使用；若仰賴這兩項功能，建議暫緩更新 Antigravity。
- **工具自動檢查更新** — 啟動時依上次檢查結果決定是否查詢 GitHub，成功後至少間隔 6 小時再查。左側 **設定**（`设置`）出現藍點表示有新版本，點開可查看更新說明並就地下載重啟。可在 **設定**（`设置`）中切換自動檢查，或隨時手動點選 **檢查更新**（`检查更新`）。

如果無法在工具內更新，請下載新版 [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)，關閉 Regravity 後取代原本的執行檔。原有設定會保留。

### 命令列用法

在 `regravity.exe` 所在目錄開啟 PowerShell：

下方啟用或停用供應商的指令也會將 Antigravity 介面設為英文。若要保留繁體中文，請將 `en` 改為 `zh-Hant`。

| 操作 | 指令 |
| --- | --- |
| 列出語言代碼 | `.\regravity.exe locales` |
| 套用繁體中文 | `.\regravity.exe apply --locale zh-Hant` |
| 官方英文 + 會話指標 | `.\regravity.exe apply --locale en --session-metrics` |
| 官方英文 + 思考強度滑桿 | `.\regravity.exe apply --locale en --effort-slider` |
| 官方英文 + 懸浮狀態列 | `.\regravity.exe apply --locale en --floating-hud` |
| 啟用供應商和模型 | `.\regravity.exe apply --locale en --account-models` |
| 停用供應商和模型 | `.\regravity.exe apply --locale en --account-models=false` |
| 開啟壓縮後自動恢復上下文 | `.\regravity.exe rehydrate --enable` |
| 關閉壓縮後自動恢復上下文 | `.\regravity.exe rehydrate --disable` |
| 輸出已遮蔽個資的診斷資訊（JSON） | `.\regravity.exe doctor` |
| 查看目前設定 | `.\regravity.exe status` |
| 還原官方版本 | `.\regravity.exe restore` |
| 查看所有選項 | `.\regravity.exe --help` |

### 從原始碼建置

需要 Windows、PowerShell 7、Go 1.26.3+ 及 Wails v2 CLI：

```powershell
.\build.ps1 -Target gui
```

產物輸出至 `build/bin/regravity.exe`。

## 常見問題

- **啟動時提示缺少 WebView2** — 請安裝 [Microsoft Edge WebView2 執行階段](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) 後重新執行 `regravity.exe`。

---

## 免責聲明

1. 本專案為開源社區維護的非官方本地化工具，與 Google 或 Antigravity 官方無關。
2. Antigravity 及相關商標版權歸原權利人所有。
3. 本工具僅供學習交流及個人使用，請在遵循相關軟體使用協議的前提下合理使用。

[MIT 授權條款](../../LICENSE)
