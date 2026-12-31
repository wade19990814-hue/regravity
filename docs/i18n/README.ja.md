<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><em>Antigravity が飛び立つ先で、Regravity があなたの言語とコントロールを取り戻します。</em></p>
  <p><strong>Google Antigravity でモデルを切り替え、Codex / Claude Code / Cursor / OpenCode の作業を引き継ぎ、重要な決定をチャット間で維持できます。</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="最新の Windows x64 版 Regravity をダウンロード"></a>
    <a href="#antigravity-プラグイン"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="クロスプラットフォーム対応・パッチ不要の Antigravity プラグイン"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub リリース一覧"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.43.0_tested-26344D?style=for-the-badge" alt="Antigravity App 2.43.0 動作確認済み">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT ライセンス"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <strong>日本語</strong> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[クイックスタート](#クイックスタート) · [チャット拡張](#チャット拡張) · [アカウントとモデル](#アカウントとモデル) · [セッションとノート](#セッションとネットワーク) · [プラグイン](#antigravity-プラグイン) · [アップデートと復元](#アップデートと復元)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#アカウントとモデル">Gemini、ChatGPT、Claude を切り替える</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="チャットのモデル選択メニューと推論レベルのスライダー"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#antigravity-プラグイン">Codex セッションを Antigravity で続ける</a></strong><br>
      <sub>プラグイン · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="引き継ぎ要約を使って Codex セッションを Antigravity で続ける"></a><br>
      <strong><a href="#チャット拡張">ピン留めした内容だけで新しいチャットを始める</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="チャット内メッセージピン：ジャンプバー入口、毎ターン／次のみ注入ピル、カスタムピン、ピン付き新規チャット"></a>
    </td>
  </tr>
</table>

## クイックスタート

お使いのプラットフォームに合わせて構成を選べます。どちらも同じローカルのピンとノートを共有し、Windows ではそのまま併用できます。

| 構成 | プラットフォーム | おすすめの用途 |
| --- | --- | --- |
| **[パッチ不要のプラグイン](#antigravity-プラグイン)** | Windows / macOS / Linux（`Antigravity 2.39+`） | Codex / Claude Code / Cursor / OpenCode セッションの引き継ぎ、ローカルセッション・ノートの閲覧、使用量分析、ネットワーク診断、記憶補助・安全フック、チャットツール。クライアントを書き換えずにアップデート後も使い続けられます。 |
| **[Windows アプリ（`regravity.exe`）](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)** | Windows x64（`Antigravity 2.43.0`） | 18 言語の UI 翻訳、クォータリング、推論レベルスライダー、チャット内メッセージピン、フローティングステータスバー、Google 複数アカウント切替、ChatGPT／カスタムプロバイダー、リアルタイムのモデルルーティング。 |
| **アプリ + コンパニオンプラグイン** *（Windows で推奨）* | Windows x64 | Windows デスクトップのフル機能に加え、チャット内から Skill + MCP でピンやノートへ直接アクセス可能。フックの重複実行も自動で防止します。 |

**Windows（`regravity.exe`）の場合**：[regravity.exe をダウンロード](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) してそのまま起動します。

1. **インストール先を確認する。** Antigravity がカスタムフォルダーにある場合は **場所を変更する** をクリックして指定します。
2. **機能拡張** を開きます。**すべて有効化** の対象は **モデルとセッション** のみです。**表示設定** でマウスポインターを選ぶか、システムの既定値を使います。**拡張翻訳** で言語を選ぶと有効になります。内蔵の 15 言語では、Antigravity の表示言語と一致する間だけ、メニュー、通知領域、システムダイアログなどの未翻訳箇所を補い、表現を整えます。`ar`、`bg`、`hu` を使う場合は Antigravity を **English** のままにしてください。翻訳がオフでもオーバーレイは表示言語の変更に追従します。入力内容や会話履歴は変更されません。
3. システムトレイも含めて Antigravity を完全に終了し、**適用して再起動** をクリックします。再起動後は Regravity を閉じて構いません。**即時に反映** の設定に再起動は不要です。

**別のコーディングツールの作業を引き継ぐ（全プラットフォーム対応）**：[パッチ不要のプラグイン](#antigravity-プラグイン) を導入し、**機能拡張** で **外部セッション** をオンにして **外部セッション** タブを開くと、ローカルの Codex、Claude Code、Cursor、OpenCode の履歴を読み取り専用で閲覧できます。**チャットに添付** をクリックする（または **`•••`** メニューから **コピーして続ける** / **新しいチャット** / **エクスポート** を選択。添付未対応のホストでは **コピーして続ける** を直接表示）だけで、整理された引き継ぎ要約を Antigravity へ持ち込めます。

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity · Antigravity 2.43.0 · 再起動の要否で分けた機能、拡張翻訳、マウスポインターの設定"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="モデル選択メニュー横のリング上に開いたセッション指標とモデルの残り利用枠パネル"></a>
</p>

<p align="center"><sub>Antigravity 2.43.0 での設定画面 · 会話メトリクスとモデル残り利用枠</sub></p>

## チャット拡張

会話しながら利用枠、推論レベル、重要な決定事項、バックグラウンドタスクを手元にまとめておけます。`regravity.exe` の **機能拡張** から必要な項目を有効にしてください。

| 機能 | 使い方 |
| --- | --- |
| **セッション指標** | モデル選択メニュー横のリングにホバーすると、5 時間・週次の残り枠、リセット時刻、コンテキスト使用率、速度、キャッシュヒットを確認できます。 |
| **推論レベルのスライダー** | モデル選択メニューを開き、スライダーをドラッグして対応する推論レベルを直接切り替えられます。 |
| **チャット内メッセージピン** | 任意のメッセージのピンアイコンをクリック（または範囲選択）して左のジャンプバーに固定。ピンパネルから該当段落へ正確にジャンプでき、`+` でカスタムピンを追加、**注入** を 1 回クリックで **次の 1 回**、もう一度で **常時** に切り替え、**ピン付きで新規チャット** でピンのみを引き継げます。 |
| **フローティングステータスバー** | 他ウィンドウで作業中も常に最前面にコンパクトなバーを表示。タスクや承認待ちをクリックすると該当チャットへすぐ戻れます。 |
| **圧縮後の記憶補助** | 再起動不要で即座に動作：長い会話が圧縮された次のターンで、直近の目標、進行中の手順、ピン留めしたルールを自動で補います。 |
| **安全ガードレール** | 再起動不要で即座に動作：破壊的な端末コマンドの実行や `.env`・秘密鍵へのアクセス前に確認を求めます。 |

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="ライトモードのフローティングステータスバーと折りたたみミニピル、および内蔵設定ドロワーを開いたダークモード表示"></a>

## アカウントとモデル

複数の Google アカウント管理、ChatGPT サブスクリプションや OpenAI / Anthropic 互換 API の接続、自動フォールバックやコスト節約ルーティングを一か所で設定できます。

> [!IMPORTANT]
> クライアントを書き換える機能（UI 翻訳、チャット拡張、アカウント切替、外部モデル）は動作確認済みの Windows ビルド（現在は **Antigravity 2.43.0**）を対象としています。読み取り専用ビューとプラグインはクライアント更新後もそのまま動作します。

- **Google アカウント**：Antigravity 内でログイン後、**Google アカウント** で **現在のアカウントを保存** をクリックします。複数アカウントを保存して残り枠を並べて比較でき、ローカルのプロジェクトや会話履歴を保ったまま **切り替えて再起動** で切り替えられます。
- **ChatGPT とカスタムサービス**：**プロバイダーとモデル** で ChatGPT にログイン、ローカルのモデルゲートウェイをスキャン、または OpenAI / Anthropic 互換エンドポイントを追加できます。インラインでのモデル選択、接続テスト、**高速モード** の切り替え、任意の Orchestrator 実行に対応します。
- **モデルルーティング**：**モデルルーティング** で、レート制限やエラー時に予備モデルへ自動で切り替える **メイン会話の自動フォールバック** と、読み取り専用の調査やタイトル／要約を軽量モデルへ振り分ける **サブタスク節約ルーティング** を有効にできます。変更は Antigravity を再起動せずに即反映されます。
- **プライバシーマスク**：スクリーンショット前に左下の **アカウント情報を隠す** をオンにすると、パス、アカウント、サービスアドレス、ログをまとめてマスクできます。

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="ULTRA・PRO・FREE バッジとグループ別リング表示を備えた保存済み Google アカウント一覧"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="アカウント情報を隠したプロバイダー設定とインラインのモデル選択"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="モデルルーティング画面：メインチャット自動フォールバック、サブタスク節約ルーティング、稼働ログ"></a>
</p>

<p align="center"><sub>モデルルーティング：メイン会話の自動フォールバックとサブタスク節約ルーティング（再起動不要）</sub></p>

<details>
<summary>高速モードと Orchestrator モデル選択のスクリーンショット</summary>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="GPT-6.2 Sol の高速モードのツールチップ：2 倍の速度とより多くの利用枠消費"></a><br>
        <sub>GPT-6.2 Sol の高速モードツールチップ</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator の設定：Gemini 4 Neon が計画し、GPT-6.2 Sol が実行"></a><br>
        <sub>Orchestrator：Gemini 4 Neon が計画、GPT-6.2 Sol が実行</sub>
      </p>
    </td>
  </tr>
</table>

</details>

## セッションとネットワーク

これらのツールは Antigravity にパッチを当てずに動作します。`regravity.exe` 内でも、下記のプラグイン経由で Antigravity 本体からでも直接利用できます。

- **セッション管理**：ローカル会話を全文検索し、思考・ツールブロックの表示切替、引き継ぎ要約のコピー、Markdown エクスポート、古いセッションの OS ゴミ箱への安全な移動を行えます。
- **ローカルノート**：**ノート** サブページに切り替えて、タイムスタンプ・元セッション・プロジェクト付きの再利用可能な Markdown ノートを作成・検索・編集・コピーできます。ピン留め項目はワンクリック（**ノートとして保存**）でノートへ変換でき、Regravity Skill を通じてチャット内から Antigravity に読み書きさせることも可能です。
- **セッション使用量**：トークン合計、キャッシュヒット率、推定 API コスト、日別アクティビティのヒートマップ、モデル／ワークスペース別の内訳、キャッシュ健全性アラートを確認できます。
- **ネットワーク診断**：プロキシ／TUN の経路、**IPv4 / IPv6** の出口情報（地域、ISP、ASN）、Antigravity と AI サービスへの接続を確認できます。ChatGPT、Claude、Cloudflare の出口を比較し、必要に応じて **UDP/STUN と上流 DNS/ECS** の漏えい検査や速度測定を実行できます。レポートは機密情報を伏せてコピーできます。プロキシを明示的に指定すると、システム DNS と UDP の検査は省略されます。任意の IPv4 STUN 検査では公開 IP アドレスが相手に伝わる可能性があり、ブラウザーの WebRTC は検査対象外です。応答がない場合は判定できません。

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="ブックマーク、ノートタブ、思考ブロック、ツール呼び出し切り替えを備えたダークモードのローカルセッション管理"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="ダークモードのローカルノート画面：検索、プロジェクト・セッションタグ、Markdown 本文、コピー・ジャンプ操作"></a>
</p>

<p align="center"><sub>ローカルセッション管理と独立したローカルノート（ピンのワンクリックノート変換・Skill 連携対応）</sub></p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="トークン集計、日別推移、モデル別の使用量"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="マスク済みのプロキシ・IPv4/IPv6 出口地域、速度テスト、AI サービス接続状況を示すネットワーク診断"></a>
</p>

<p align="center"><sub>セッション使用量分析 · ネットワーク診断と速度テスト</sub></p>

## Antigravity プラグイン

- **Windows で `regravity.exe` と併用する場合**：チャット内から Antigravity が **会話ピン**（未注入のピンを含む）や **ローカルノート** を直接検索・読み取り・更新できるようにする **Skill + MCP ブリッジ** です。**機能拡張** で **Regravity コンパニオンプラグイン（Skill + MCP）** をオンにするか、**セッション → ノート** 内の **Skill と MCP をインストール** をクリックしてください。未変更のプラグインファイルは Regravity の更新時に自動で同期され、ローカルで編集したファイルは上書きを選ぶまで保持されます（上書き時はゴミ箱へバックアップ）。
- **macOS / Linux / パッチ不要の単体導入**（**Antigravity 2.39+** および **Node.js 22.5+**）：[`plugins/regravity`](../../plugins/regravity/README.md) はフル機能のパッチ不要版（5 タブのサイドバー + バックグラウンドフック + Skill/MCP）として単体で動作します。[GitHub Releases](https://github.com/wadewu-ml/regravity/releases) から `regravity-plugin-v<version>.zip` をダウンロードして Antigravity のプラグインフォルダーに展開するか、以下のプロンプトを Antigravity のチャットに貼り付けて自動インストール／更新を行ってください。

```text
Regravity プラグインをインストール（または更新）してください：Node.js 22.5+ が入っているか確認したうえで、https://github.com/wadewu-ml/regravity から plugins/regravity ディレクトリのみを取得し、Antigravity のグローバルプラグインフォルダ（macOS/Linux は ~/.gemini/config/plugins/regravity、Windows は %USERPROFILE%\.gemini\config\plugins\regravity）に配置してください。一時ファイルは削除し、~/.gemini/config/config.json は手動編集しないでください。最後にプラグインと regravity_studio サーバーの認識を確認し、[Regravity](customization://regravity) のリンクを教えてください。
```

有効化すると、チャットでそのまま *「ローカルノートから認証設計を検索して」*、*「この決定をローカルノートに保存して」*、*「このルールを現在のセッションにピン留めして」*、*「AI ネットワークの接続を確認して」* と頼めます。手動インストール手順や機能比較は **[Regravity Plugin Guide](../../plugins/regravity/README.md)** を参照してください。

## アップデートと復元

- **アップデート**：青い点が表示されたら **設定** を確認するか、`regravity.exe` を置き換えます。Antigravity をアップデートしたあとも、Regravity を開き直せば以前の言語・機能設定をワンクリックで復元できます。
- **復元**：Antigravity を終了し、**設定 → オリジナルに戻す** を選択します（`resources/app.asar.clean-backup` はそのまま残してください）。即時反映フックやコンパニオンプラグインは **機能拡張** から個別にオフにできます。

<details>
<summary>CLI コマンド・ソースからのビルド・トラブルシューティング</summary>

`--locale` を省略すると現在の翻訳設定が維持されます。Antigravity の表示言語に合わせるには `--locale en` を指定します。言語パックの一覧は `.\regravity.exe locales` で確認できます。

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
