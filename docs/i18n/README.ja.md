<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><em>Antigravity が飛び立つ先で、Regravity があなたの言語とコントロールを取り戻します。</em></p>
  <p><strong>Google Antigravity</strong> 向け拡張スイート：Windows デスクトップツールで 18 言語 UI 翻訳・チャット内クォータ表示・思考強度スライダー・フローティングバー・アカウント切替・外部モデル/ルーティングを提供し、さらにクロスプラットフォームのゼロパッチプラグインでセッション管理・使用量診断・ネットワーク検査・安全ガードレールを利用できます。</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="最新の Windows x64 版 Regravity をダウンロード"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub リリース一覧"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.41.1_tested-26344D?style=for-the-badge" alt="Antigravity App 2.41.1 動作確認済み">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT ライセンス"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <strong>日本語</strong> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[クイックスタート](#クイックスタート) · [チャット拡張](#チャット拡張) · [アカウントとモデル](#アカウントとモデル) · [セッションとネットワーク](#セッションとネットワーク) · [プラグイン](#antigravity-プラグイン) · [アップデートと復元](#アップデートと復元) · [CLI](#powershell)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="チャットのモデル選択メニューと推論レベルのスライダー"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="モデル選択メニュー横のリング上に開いたセッション指標とモデルの残り利用枠パネル"></a>
</p>

<p align="center"><sub>チャットのモデル選択メニューと推論レベルのスライダー · 会話メトリクスとモデル残り利用枠</sub></p>

## クイックスタート

> [!TIP]
> **2 つの利用形態（単独でも併用でも競合しません）：**
> - **`regravity.exe` デスクトップ設定ツール（Windows x64、下記）**：18 言語の UI 翻訳、チャット内の残り枠リング、推論レベルスライダー、フローティング HUD、Google アカウント切り替え、外部モデルと自動フォールバックを一度の適用で追加します（適用後は閉じて構いません）。
> - **[Regravity プラグイン](#antigravity-プラグイン)（Windows / macOS / Linux、Antigravity 2.39+）**：パッチ不要で Antigravity の左サイドバーや補助ペイン内で直接動作します（セッション管理、使用量とキャッシュ診断、ネットワーク診断・速度テスト、Agent ツール、圧縮後の記憶補助、安全ガードレール）。クライアント更新後もそのまま維持されます。

**Windows x64** 向けの [regravity.exe をダウンロード](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)してそのまま実行します（インストール不要）。設定画面は左下から 19 言語に切り替えられます。

1. **フォルダーを確認します。** 必要に応じて **場所を変更する** をクリックし、`Antigravity.exe` のあるフォルダーを選択します。
2. **言語と機能を選びます。** **表示言語** で日本語など 18 種類の翻訳を選ぶか、英語のままにします。翻訳はプロンプトや会話履歴を書き換えません。**機能拡張** で使いたい機能だけをオンにします。
3. **作業を保存して Antigravity を終了**し、**変更を適用する** をクリックします。Antigravity が再び開いたら Regravity は閉じてかまいません。

> [!WARNING]
> Antigravity がシステムトレイに残っている場合はトレイから終了してください。**強制終了して再試行してください** を使うと進行中のセッションが中断され、未保存の編集が失われるおそれがあります。

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Antigravity v2.40.0、左サイドバーのナビゲーション、および簡体字中国語が選択された Regravity 設定画面"></a>
</p>

<p align="center"><sub>Antigravity 2.40.0 での設定画面</sub></p>

## チャット拡張

| 機能拡張でオンにする項目 | 使い方 |
| --- | --- |
| **セッション指標** | モデル選択メニュー横のリングにホバーすると、5 時間枠・週次枠の残量とリセット時刻を確認できます。呼び出し後はコンテキスト使用率、速度、キャッシュヒット率、最初のトークンまでの時間も表示します。 |
| **推論レベルのスライダー** | モデル選択メニューを開き、対応する段階までドラッグして離すと適用されます。 |
| **フローティングステータスバー** | バックグラウンドの会話や承認待ちを追跡し、行をクリックして該当チャットへ戻れます。バーの折りたたみ、ドロワーでの不透明度や通知音の調整にも対応します。 |
| **圧縮後の記憶補助** | 長い会話が圧縮された直後の呼び出しに、依頼内容、進行中のステップ、直近のエラー、関連ファイル、利用可能な Git 状態の要約を 1 回だけ補います。 |

上の 3 項目は **変更を適用する** でクライアントにパッチを適用します。**圧縮後の記憶補助** は再起動なしで即座に有効になり、Node.js・Python 3・PowerShell のいずれかで `~/.gemini/config/hooks.json` に `PreInvocation` フックを登録します（機密情報を自動除外し上限は既定 16 KiB。ワークスペース情報を含めたくない場合はオフのままにしてください）。下記の [Regravity プラグイン](#antigravity-プラグイン) と併用しても状態が共有され、重複注入は起きません。

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="ライトモードのフローティングステータスバーと折りたたみミニピル、および内蔵設定ドロワーを開いたダークモード表示"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="推論レベルが「高」に設定されたモデル選択メニュー"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="推論レベルが「最大」に設定されたモデル選択メニュー"></a>
</p>

<p align="center"><sub>推論レベル「高」と「最大」の比較を見る</sub></p>

## アカウントとモデル

> [!IMPORTANT]
> クライアントを書き換える機能（UI 翻訳、チャット UI 拡張、Google アカウント切り替え、外部モデル）には、動作確認済みの Antigravity ビルド（現在は Windows x64 版 **2.41.1**）が必要です。外部モデルやアカウント切り替えを利用している場合は対応リリースが出るまで更新を控えてください。パッチ不要の機能（セッション管理、使用量、ネットワーク診断、記憶補助、[Regravity プラグイン](#antigravity-プラグイン)）はクライアント更新後もそのまま動作します。

- **Google アカウント**：Antigravity 内でログインし、**Google アカウント**（`Google 账号`）の **現在のアカウントを保存** をクリックします。**Google アカウントを追加** からローカルのプロジェクトと履歴を共有したまま複数アカウントを追加でき、`FREE`/`PRO`/`ULTRA` プランと利用枠を確認して **切り替えて再起動** で切り替えられます。
- **ChatGPT とカスタムサービス**：**プロバイダーとモデル**（`供应商和模型`）で ChatGPT にログインするか、**ローカルをスキャン**（`扫描本机`）でローカルサーバーを検出し、カスタムサービス（**Chat Completions**、**Responses**、**Anthropic Messages**）を追加します。モデルを選んで **選択済みモデルをテスト** で一括検証し、対応 ChatGPT モデルの **高速モード** や Orchestrator 実行も切り替えられます。
- **モデルルーティング**：**モデルルーティング**（`模型调度`）では、**メイン会話の自動フォールバック**（429・枠切れ・5xx 時の順送り切替、ChatGPT アカウントローテーション、モデル別ルール、クールダウン）と **サブタスク節約ルーティング**（読み取り専用調査サブエージェントや背景のタイトル・要約を独立振り分け、個別思考強度・障害時の元モデル復帰対応）が互いに独立して動作します。
- **個別スイッチとプライバシー**：各プロバイダーは個別にオン／オフでき、オフにしても保存済みのキーとモデル選択は保持されます。サイドバー下部の **アカウント情報を隠す**（`隐私打码`）をオンにすると、パス、アカウント、URL、IP アドレス、ログをアプリ全体でマスクします。

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="ULTRA・PRO・FREE バッジとグループ別リング表示を備えた保存済み Google アカウント一覧"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="アカウント情報を隠したプロバイダー設定とインラインのモデル選択"></a>
</p>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="GPT-6.2 Sol の高速モードのツールチップ：2 倍の速度とより多くの利用枠消費"></a><br>
        <sub>GPT-6.2 Sol の高速モードのツールチップ：2 倍の速度とより多くの利用枠消費</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator の設定：Gemini 4 Neon が計画し、GPT-6.2 Sol が実行"></a><br>
        <sub>Orchestrator の設定：Gemini 4 Neon が計画し、GPT-6.2 Sol が実行</sub>
      </p>
    </td>
  </tr>
</table>

## セッションとネットワーク

これら 3 つの読み取り専用ツールは、パッチなしで `regravity.exe` ウィンドウ内でそのまま使えるほか、下記の [Regravity プラグイン](#antigravity-プラグイン) で Antigravity 内部から直接利用することもできます。

- **セッション使用量** はトークン合計、キャッシュヒット率、日別アクティビティ、モデル別内訳を集計します。最近のチャットをワークスペースやキーワードで絞り込めます。
- **セッション管理** はローカル履歴を全文検索できます。Markdown での閲覧、思考ブロックやツール呼び出しの折りたたみ、メモ付きブックマーク、Markdown エクスポート、古いセッションのごみ箱への移動に対応します。
- **ネットワーク診断** はプロキシ設定と IPv4/IPv6 の出口地域を比較します。AI サービスの接続確認や動画配信サイトを含む診断、速度とジッターの個別測定、マスク済みレポートのコピーが行えます。

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="トークン集計、アクティビティヒートマップ、日別推移を表示するセッション使用量ダッシュボード"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="ブックマーク、思考ブロック、ツール呼び出し切り替えを備えたダークモードのローカルセッション管理"></a>
</p>

<p align="center">
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="58%" alt="マスク済みのプロキシ・IPv4/IPv6 出口地域、速度テスト、AI サービス接続状況を示すネットワーク診断"></a>
</p>

## Antigravity プラグイン

**Windows、macOS、Linux**（**Antigravity 2.39+** および **Node.js 22.5+**）では、`app.asar` を書き換えない単体プラグイン [`plugins/regravity`](../../plugins/regravity/README.md) を左サイドバーまたはチャット横の補助ペイン（`+` メニュー）から開けます。

- **4 タブ画面と Agent ツール**：ローカルの **セッション管理**（メモ付きブックマーク、引き継ぎピルのチャット添付、`~/Downloads` への `.md` 出力）、**使用量とキャッシュ健全性**、**ネットワーク診断と Cloudflare 速度測定** を備え、チャットから直接 Agent に検索や診断を依頼することもできます（待機時のコンテキスト消費は約 `115 tokens`）。
- **即時反映のフック**：**圧縮後の記憶補助**（既定でオン）、**長時間タスク完了通知**、**危険なコマンド／機密ファイル保護** を再起動なしで切り替えられます（オフ時はオーバーヘッド `0 ms`）。

**Agent によるワンクリック導入・更新（以下のプロンプトを Antigravity のチャットに貼り付けて送信）：**

```text
Regravity プラグインをインストール（または更新）してください：Node.js 22.5+ が入っているか確認したうえで、https://github.com/wadewu-ml/regravity から plugins/regravity ディレクトリのみを取得し、Antigravity のグローバルプラグインフォルダ（macOS/Linux は ~/.gemini/config/plugins/regravity、Windows は %USERPROFILE%\.gemini\config\plugins\regravity）に配置してください。一時ファイルは削除し、~/.gemini/config/config.json は手動編集しないでください。最後にプラグインと regravity_studio サーバーの認識を確認し、[Regravity](customization://regravity) のリンクを教えてください。
```

手動インストール手順や `regravity.exe` との機能比較は **[Regravity Plugin Guide](../../plugins/regravity/README.md)** を参照してください。

## アップデートと復元

- **アップデート**：青い点が表示されたら **設定** から更新するか、実行ファイルを置き換えます。クライアントやツールの更新後は Regravity を開き直して **再適用** をクリックしてください。設定画面を開くと、有効な圧縮後の記憶補助スクリプトも自動更新されます。
- **復元**：作業を保存して Antigravity を終了し、**設定 → オリジナルに戻す** を選択します。`resources/app.asar.clean-backup` は削除せず残しておいてください。圧縮後の記憶補助フックを削除する場合は、**機能拡張** で個別にオフにします。

## PowerShell

`en` の部分は `.\regravity.exe locales` で表示される任意の言語コードに置き換えられます。

| 操作 | コマンド |
| --- | --- |
| 言語コードを一覧表示 | `.\regravity.exe locales` |
| 日本語を適用 | `.\regravity.exe apply --locale ja` |
| 英語のまま拡張機能を適用 | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| プロバイダーの有効化 / 無効化 | `.\regravity.exe apply --locale en --account-models` / `.\regravity.exe apply --locale en --account-models=false` |
| 圧縮後の記憶補助の有効化 / 無効化 | `.\regravity.exe rehydrate --enable` / `.\regravity.exe rehydrate --disable` |
| 状態確認 / 診断 / 復元 | `.\regravity.exe status` / `doctor` / `restore` |

- **ソースからビルド**（Windows、PowerShell 7、Go 1.26.3+、Wails v2 CLI）：`.\build.ps1 -Target gui` → `build/bin/regravity.exe`。

## トラブルシューティング

- **起動時に WebView2 が見つからない** — [Microsoft Edge WebView2 ランタイム](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) をインストールしてから `regravity.exe` を再起動してください。

---

## 免責事項

1. 本プロジェクトはコミュニティにより保守される非公式ツールであり、Google または Antigravity とは提携・推奨・認可の関係にありません。
2. Google Antigravity および関連商標はそれぞれの権利者に帰属します。
3. 本ツールは個人利用および学習・教育目的で提供されます。関連ソフトウェアの利用規約を遵守してご使用ください。

[MIT ライセンス](../../LICENSE) · [翻訳の出典とライセンス](../../assets/patches/TRANSLATION-NOTICES.txt)
