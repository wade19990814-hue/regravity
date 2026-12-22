<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><strong>Google Antigravity でモデルを切り替え、別のツールで始めた作業や重要な決定を新しいチャットに引き継げます。</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="最新の Windows x64 版 Regravity をダウンロード"></a>
    <a href="#antigravity-プラグイン"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Cross-platform zero-patch Antigravity plugin"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub リリース一覧"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.42.0_tested-26344D?style=for-the-badge" alt="Antigravity App 2.42.0 動作確認済み">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT ライセンス"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <strong>日本語</strong> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[クイックスタート](#クイックスタート) · [チャット拡張](#チャット拡張) · [アカウントとモデル](#アカウントとモデル) · [セッションとネットワーク](#セッションとネットワーク) · [プラグイン](#antigravity-プラグイン) · [アップデートと復元](#アップデートと復元)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#アカウントとモデル">Gemini、ChatGPT、Claude を切り替える</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="チャットのモデル選択メニューと推論レベルのスライダー"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#antigravity-プラグイン">Codex の要約を新しいチャットに貼り付ける</a></strong><br>
      <sub>プラグイン · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Codex の要約を新しいチャットに貼り付ける"></a><br>
      <strong><a href="#チャット拡張">ピン留めした内容だけで新しいチャットを始める</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="チャット内メッセージピン：ジャンプバー入口、毎ターン／次のみ注入ピル、カスタムピン、ピン付き新規チャット"></a>
    </td>
  </tr>
</table>

## クイックスタート

Regravity には単独でも併用でも使える 2 つの形態があります。
- **[Antigravity プラグイン](#antigravity-プラグイン)（Windows / macOS / Linux、Antigravity 2.39+）** — クライアントを書き換えずに Antigravity 内で動作し、アップデート後もそのまま使い続けられます。
- **`regravity.exe`（Windows x64）** — UI 翻訳、チャット拡張、Google アカウント切替、外部モデル、セッション／ネットワーク診断をまとめて設定できるポータブルツール。適用後は閉じて構いません。

[regravity.exe をダウンロード](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) してそのまま起動します（左下メニューで設定画面の 19 言語を切り替えられます）：

1. **インストール先を確認する。** カスタムフォルダーにインストールしている場合は **場所を変更する** で指定します。
2. **言語と機能を選ぶ。** **表示言語** で言語を選ぶか英語のままにし、**機能拡張** で使いたい項目をオンにします。翻訳の対象は UI テキストのみで、プロンプトや会話履歴には一切触れません。
3. **Antigravity を終了して適用する。** 作業を保存して Antigravity を完全に終了し、**変更を適用する** をクリックします。Antigravity が再び開いたら Regravity は閉じて構いません。

> [!WARNING]
> ウィンドウを閉じたあとシステムトレイに残る場合は、トレイから完全に終了してください。**強制終了して再試行してください** は進行中のセッションを中断し、未保存の編集を失うおそれがあります。

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Antigravity v2.42.0、左サイドバーのナビゲーション、および簡体字中国語が選択された Regravity 設定画面"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="モデル選択メニュー横のリング上に開いたセッション指標とモデルの残り利用枠パネル"></a>
</p>

<p align="center"><sub>Antigravity 2.42.0 での設定画面 · 会話メトリクスとモデル残り利用枠</sub></p>

## チャット拡張

| 機能 | 内容 |
| --- | --- |
| **セッション指標** | モデル選択メニュー横のリングにホバーすると、5 時間・週次の残り枠、リセット時刻、コンテキスト使用率、速度、キャッシュヒットを確認できます。 |
| **推論レベルのスライダー** | モデル選択メニュー内で対応する推論レベルを直接切り替えられます。 |
| **フローティングステータスバー** | 常に最前面に表示されるコンパクトなバーでバックグラウンドタスクや承認待ちを確認し、行をクリックして該当チャットへ戻れます。 |
| **チャット内メッセージピン** | メッセージ・選択範囲・カスタムピンをジャンプバーに固定して該当段落へ正確にジャンプ。パネル内で注入ボタンを1回クリックすると次のターンのみ、もう一度クリックすると毎ターン維持され、ピンだけを引き継いで新しいチャットを開始できます。 |
| **圧縮後の記憶補助** | 長い会話が圧縮された次のターンで、直近の目標、進行中の手順、ピン留めした制約、ワークスペース状況を自動で補います。 |
| **安全ガードレール** | 破壊的な端末コマンドの実行や `.env`・秘密鍵など機密ファイルへのアクセス前に確認を求めます。 |

上の 4 項目は **変更を適用する** をクリックするとまとめて適用されます。**圧縮後の記憶補助**と**安全ガードレール** は再起動不要で即座に有効になり、Antigravity プラグインを併用している場合も自動で重複実行を避けます。

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="ライトモードのフローティングステータスバーと折りたたみミニピル、および内蔵設定ドロワーを開いたダークモード表示"></a>

## アカウントとモデル

> [!IMPORTANT]
> クライアントを書き換える機能（UI 翻訳、チャット拡張、アカウント切替、外部モデル）は動作確認済みの Windows ビルド（現在は **Antigravity 2.42.0**）を対象としています。これらを常用している場合は、対応する Regravity リリースを待ってから Antigravity を更新してください。読み取り専用ツールとプラグインはクライアント更新後もそのまま動作します。

- **Google アカウント**：Antigravity 内でログイン後、**Google アカウント**（`Google 账号`）で **現在のアカウントを保存** をクリックします。複数アカウントを追加して残り枠を並べて比較でき、ローカルのプロジェクトや会話履歴を保ったまま **切り替えて再起動** で切り替えられます。
- **ChatGPT とカスタムサービス**：**プロバイダーとモデル**（`供应商和模型`）で ChatGPT にログイン、ローカルのモデルゲートウェイをスキャン、または OpenAI / Anthropic 互換エンドポイントを追加できます。インラインでのモデル選択、接続テスト、対応 ChatGPT モデルの **高速モード**、任意の Orchestrator 実行に対応します。
- **モデルルーティング**：**モデルルーティング**（`模型调度`）で、レート制限やエラー時に自動で予備モデルへ切り替える **メイン会話の自動フォールバック** と、読み取り専用の調査やタイトル／要約を軽量モデルへ振り分ける **サブタスク節約ルーティング** を設定できます。
- **個別スイッチとプライバシー**：各プロバイダーはオフにしてもキーやモデル選択が保持されます。**アカウント情報を隠す**（`隐私打码`）を使うと、スクリーンショット前にパス、アカウント、アドレス、ログをまとめてマスクできます。

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="ULTRA・PRO・FREE バッジとグループ別リング表示を備えた保存済み Google アカウント一覧"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="アカウント情報を隠したプロバイダー設定とインラインのモデル選択"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="モデルルーティング画面：メインチャット自動フォールバック、サブタスク節約ルーティング、稼働ログ"></a>
</p>

<p align="center"><sub>モデルルーティング：自動フォールバックとサブタスク省コスト分流（再起動不要）</sub></p>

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

これらのツールは読み取り専用で、Antigravity にパッチを当てずに `regravity.exe` 内で使えるほか、下記のプラグイン経由で Antigravity 本体から直接開くこともできます。

- **セッション使用量**：トークン合計、キャッシュヒット率、推定 API コスト、日別アクティビティ、モデル／ワークスペース別の内訳、キャッシュ健全性アラートを確認できます。
- **セッション管理とローカルノート**：ローカル会話を全文検索、一致箇所へジャンプ、思考・ツールブロックを切り替え、Markdown 出力やゴミ箱移動が可能。専用の **ノート** サブページで時刻・セッション ID/タイトル・プロジェクト付きのローカルノートを作成・検索・コピーでき、ピンをワンクリックでノートへ変換したり Regravity Skill / MCP 経由で Antigravity から直接読み書きできます。
- **ネットワーク診断**：プロキシ／TUN の経路と IPv4/IPv6 出口地域、AI サービスの到達性を確認し、オンデマンドで速度テストを実行してマスク済みの診断レポートをコピーできます。

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="ブックマーク、思考ブロック、ツール呼び出し切り替えを備えたダークモードのローカルセッション管理"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="ダークモードのローカルノート画面：検索、プロジェクト・セッションタグ、Markdown 本文、コピー・ジャンプ操作"></a>
</p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="トークン集計、アクティビティヒートマップ、日別推移を表示するセッション使用量ダッシュボード"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="マスク済みのプロキシ・IPv4/IPv6 出口地域、速度テスト、AI サービス接続状況を示すネットワーク診断"></a>
</p>

## Antigravity プラグイン

**Windows、macOS、Linux**（**Antigravity 2.39+** および **Node.js 22.5+**）向けに、[`plugins/regravity`](../../plugins/regravity/README.md) はクライアントを変更せずに **セッション管理・ノート**、**外部セッション**（Codex / Claude Code / Cursor / OpenCode）、**セッション使用量**、**ネットワーク診断**、**機能拡張**、およびチャットから呼び出せるツール（会話ピンやローカルノートの読み書きを含む）を Antigravity のサイドバーと補助ペインへ追加します。

- **Windows で `regravity.exe` を使う場合**：**機能拡張** から **コンパニオンプラグイン & Skill** を直接オンにできます（オプトイン制でローカル編集は常に保護され、未変更ファイルの自動更新も任意で設定可能）。
- **単体導入 / macOS / Linux**：[GitHub Releases](https://github.com/wadewu-ml/regravity/releases) から `regravity-plugin-v<version>.zip` をダウンロードして Antigravity のプラグインフォルダに展開するか、以下のプロンプトを Antigravity のチャットに貼り付けて送信すると自動でインストールまたは更新できます：

```text
Regravity プラグインをインストール（または更新）してください：Node.js 22.5+ が入っているか確認したうえで、https://github.com/wadewu-ml/regravity から plugins/regravity ディレクトリのみを取得し、Antigravity のグローバルプラグインフォルダ（macOS/Linux は ~/.gemini/config/plugins/regravity、Windows は %USERPROFILE%\.gemini\config\plugins\regravity）に配置してください。一時ファイルは削除し、~/.gemini/config/config.json は手動編集しないでください。最後にプラグインと regravity_studio サーバーの認識を確認し、[Regravity](customization://regravity) のリンクを教えてください。
```

手動インストール手順や `regravity.exe` との比較は **[Regravity Plugin Guide](../../plugins/regravity/README.md)** を参照してください。

## アップデートと復元

- **アップデート**：青い点が表示されたら **設定** から更新するか、`regravity.exe` を置き換えます。Antigravity をアップデートしたあとも、Regravity を開き直せば以前の言語・機能設定をワンクリックで復元できます。
- **復元**：作業を保存して Antigravity を終了し、**設定 → オリジナルに戻す** を選択します。`resources/app.asar.clean-backup` は削除せず残してください。即時反映フックやコンパニオンプラグインは **機能拡張** から個別にオフにできます。

<details>
<summary>PowerShell CLI・ソースからのビルド・トラブルシューティング</summary>

`en` の部分は `.\regravity.exe locales` に表示される任意の言語コードに置き換えられます。

| 操作 | コマンド |
| --- | --- |
| 言語コード一覧 | `.\regravity.exe locales` |
| 日本語を適用 | `.\regravity.exe apply --locale ja` |
| チャット拡張を適用 | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| 外部モデルの有効 / 無効 | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| 圧縮後の記憶補助フック | `.\regravity.exe rehydrate --enable` / `--disable` |
| コンパニオンプラグイン | `.\regravity.exe plugin --install` / `--update` / `--remove` |
| 状態 / 診断 / 復元 | `.\regravity.exe status` / `doctor` / `restore` |

- **ソースからビルド**（Windows、PowerShell 7、Go 1.26.3+、Wails v2 CLI）：`.\build.ps1 -Target gui` → `build/bin/regravity.exe`。

- **起動時に WebView2 が見つからない**：[Microsoft Edge WebView2 ランタイム](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) をインストールして `regravity.exe` を再起動してください。

</details>

---

## 免責事項

1. 本プロジェクトはコミュニティにより保守される非公式ツールであり、Google または Antigravity とは提携・推奨・認可の関係にありません。
2. Google Antigravity および関連商標はそれぞれの権利者に帰属します。
3. 本ツールは個人利用および学習・教育目的で提供されます。関連ソフトウェアの利用規約を遵守してご使用ください。

[MIT ライセンス](../../LICENSE) · [翻訳の出典とライセンス](../../assets/patches/TRANSLATION-NOTICES.txt)
