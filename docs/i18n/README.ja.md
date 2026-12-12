<div align="center">
  <img src="../../frontend/dist/appicon.png" width="68" height="68" alt="Regravity アイコン">
  <h1>Regravity</h1>
  <p><em>Antigravity が飛び立つ先で、Regravity があなたの言語とコントロールを取り戻します。</em></p>
  <p>ポータブルツールの Regravity は Windows 版 <strong>Google Antigravity</strong> 向けに 18 種類の翻訳パック、セッション指標・利用枠パネル、推論強度スライダー、フローティングステータスバー、ローカルのセッション使用量・セッション管理、Google アカウント切替、ChatGPT サブスクリプションおよび OpenAI 互換モデルを提供します。設定画面は 19 言語に対応しています。</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-0F9D58?style=flat&logo=windows&logoColor=white" alt="最新の Windows x64 版 Regravity をダウンロード"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-18181B?style=flat&logo=github" alt="GitHub リリース一覧"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.40.0_tested-18181B?style=flat" alt="Antigravity App 2.40.0 動作確認済み">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-18181B?style=flat" alt="MIT ライセンス"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <strong>日本語</strong> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

<br>

<p align="center">
  <a href="../images/language-settings.webp">
    <img src="../images/language-settings.webp" width="580" alt="Antigravity v2.37.0、左サイドバーのナビゲーション、および簡体字中国語が選択された Regravity 設定画面">
  </a>
  <br>
  <sub>Regravity の設定画面。使用しているクライアントは Antigravity 2.37.0 です。</sub>
</p>

## 主な機能

- **18種類の翻訳パック・会話内容には干渉なし** — 設定、チャット操作、モデルメニュー、ネイティブメニュー、終了確認を `zh-CN` / `zh-Hant` / `ja` / `ko` / `de` / `es` / `fr` / `pt-BR` / `ru` / `tr` / `vi` / `it` / `ar` / `id` / `pl` / `cs` / `hu` / `bg` に翻訳。入力内容や会話履歴は書き換えません。
- **会話メトリクスとモデル利用枠** *（任意）* — モデル選択メニューの横に自動伸縮ピルを追加（幅に余裕があれば残り利用枠とストリーミング速度を表示し、ポップオーバー右上からリングのみへ切替可能）。ホバーでコンテキスト使用量、ストリーミング速度・総合速度、キャッシュヒット率、最初のトークンまでの時間、リセット時刻を確認できます。
- **推論強度スライダー** *（任意）* — 推論強度を選べるモデルの選択メニュー内にカプセル型スライダーを組み込みます。
- **フローティングステータスバー** *（任意）* — Antigravity がバックグラウンドにある間、実行中・承認待ち・完了・エラーの会話をコンパクトな最前面バーに表示します。各行をクリックして該当チャットへ直接移動でき、ミニピルへの折りたたみ、不透明度・最前面固定・アクティブ時表示・通知音の調整にも対応します。
- **コンテキスト圧縮後の自動復元** *（任意）* — Antigravity ネイティブの `PreInvocation` フックを登録し、長い会話の圧縮後に主要な目標と作業中ファイル情報を自動復元します（クライアント改変不要で即時有効）。
- **セッション使用量とローカルセッション管理** *（内蔵・読み取り専用）* — **セッション使用量** でトークン合計、キャッシュヒット率、アクティビティヒートマップ、日別推移を確認できます。**セッション管理** では全文検索、プロジェクト別グループ化、会話の閲覧（思考ブロックの折りたたみ・ワンクリックでのツール非表示に対応）、メモ付きブックマーク、Markdown エクスポート、古い会話のごみ箱への整理が行えます。
- **プロバイダーとモデル** *（任意）* — ローカル履歴を共有する Google アカウント切替に加え、アカウントごとのサブスクリプションプラン（`FREE` / `PRO` / `ULTRA`）と残り利用枠を Regravity 内で直接確認可能。ChatGPT サブスクリプションモデル（高速モード対応）やカスタム OpenAI 互換サービスをチャットおよび Orchestrator 実行モデルとして利用できます。
- **ネットワーク診断** *（内蔵・手動実行）* — システム/環境変数プロキシや TUN アダプターを自動検出し、IPv4/IPv6 出口や地域不一致を確認。AI のみ（Google、Antigravity API、Gemini、ChatGPT、Claude、Grok、Meta AI、Perplexity、GitHub、カスタムサービス）または動画配信を含むフル診断、独立した帯域幅テスト、マスク済みレポートのコピーに対応します。
- **個別切替・バイト単位で復元** — 各拡張機能は個別に切り替えでき、標準の英語表示とも併用可能。インストール済みの Antigravity と同じバージョンの未変更バックアップからいつでも復元できます。

## クイックスタート

> [!TIP]
> 括弧内はスクリーンショットに表示される中国語のラベルです。

左サイドバーの下部から設定画面の言語を選べます。そのすぐ上にある **アカウント情報を隠す**（`隐私打码`）スイッチをオンにすると、スクリーンショット用にすべての画面の機密情報をマスクでき、左サイドバーの **設定**（`设置`）から **外観**（`外观主题`）を **システム**、**ライト**、**ダーク** の間で切り替えられます。

### 設定を適用する

1. `regravity.exe` を開きます。インストール先が正しくない場合は **場所を変更**（`更改位置`）をクリックし、`Antigravity.exe` のあるフォルダーを選びます。
2. **表示言語**（`界面语言`）で言語を選びます（標準英語のまま拡張機能のみ使う場合は **English** を選択）。
3. 左サイドバーの **機能拡張**（`功能增强`）を開き、必要に応じて **セッション指標**（`会话指标`）、**推論強度スライダー**（`思考强度滑块`）、**フローティングステータスバー**（`悬浮状态条`）、または **圧縮後のコンテキスト自動復元**（`上下文压缩后自动恢复`）をオンにします。
4. 作業を保存して Antigravity を終了し、右下の **変更を適用**（`应用更改`）をクリックします。新しい設定で再起動したら（**Antigravity を開く** / `打开 Antigravity` からも起動可）、ツールは閉じてかまいません。

> [!WARNING]
> Antigravity が起動中という案内が出た場合は、作業を保存して通常どおり終了してください。**強制終了して再試行**（`强制退出并重试`）を選ぶと進行中のセッションが中断され、未保存の変更が失われることがあります。

### 再適用と復元

- **再適用** — Regravity の更新で翻訳や拡張機能が変わった場合は、**再適用**（`重新应用`）をクリックして反映します。
- **公式版に戻す** — Antigravity を終了し、左サイドバーの **設定**（`设置`）を開いて **公式版に戻す**（`还原官方版本`）をクリックし、確定します。選択したインストール先から翻訳と拡張機能が取り除かれます。

> [!IMPORTANT]
> 初回適用時に Antigravity インストール先へ元のファイルが `resources/app.asar.clean-backup` としてバックアップされます。復元用にこのファイルを残しておいてください。

## 拡張機能

### セッション指標とモデルの残り利用枠

- **最初のメッセージ前から利用枠を確認** — モデル選択ボタン横のリングまたは展開した表示にポインターを合わせると、Google の残り利用枠をモデルグループと期間ごとに確認できます。割合に合わせると、現地時刻でのリセット日時が表示されます。
- **モデル呼び出し後のリアルタイム指標** — インジケーターには推定コンテキスト使用率が表示されます。パネルでは **ストリーミング速度**、**総合出力速度**（思考トークンを含む）、キャッシュヒット率、最初のトークンまでの時間も確認できます。インジケーターをクリックしてパネルを固定または閉じ、見出しのボタンで **自動展開** と **リングのみ** を切り替えます。
- **パネルごとに正確に集計** — 分割画面、サイドチャット、サブエージェントはそれぞれのセッションのローカル記録から直近のモデル呼び出しを表示。取得できない項目は `—` になります。

<p align="center">
  <a href="../images/session-quota-before-first-call.webp">
    <img src="../images/session-quota-before-first-call.webp" width="420" alt="リングの上に開いたセッション指標とモデルの残り利用枠パネル">
  </a>
  <br>
  <sub>最初の送信前から利用枠を確認可能。モデル呼び出し後に上部の各指標が表示されます。</sub>
</p>

### 推論強度スライダー

**推論強度スライダー**（`思考强度滑块`）をオンにして適用すると、推論強度を選べるモデルのメニュー内（使用量項目の上）にスライダーが表示されます。ドラッグで段階を確認し、離すと適用されます。

<p align="center">
  <a href="../images/thinking-effort-high.webp">
    <img src="../images/thinking-effort-high.webp" height="340" alt="推論強度が「高」のモデル選択メニュー">
  </a>
  &nbsp;&nbsp;
  <a href="../images/thinking-effort-max.webp">
    <img src="../images/thinking-effort-max.webp" height="340" alt="推論強度が最大のモデル選択メニュー">
  </a>
  <br>
  <sub>通常レベル（高）とハイライトされた最大レベル（極高）をモデルメニュー内で直接切替。</sub>
</p>

### フローティングステータスバー

左サイドバーの **機能拡張**（`功能增强`）で **フローティングステータスバー**（`悬浮状态条`）をオンにして変更を適用します：

- **バックグラウンドの進行状況を一目で把握** — Antigravity が非アクティブの間、コンパクトなフローティングウィンドウに実行中・承認待ち・完了・エラーの会話が 2 行表示で一覧され、状態アイコン・経過タイマー・ワークスペースタグが表示されます。行をクリックすると Antigravity を前面に戻し、該当会話へ直接移動します。
- **ミニピルへの折りたたみ・消去・スマート非表示** — 状態ごとの件数だけを示すスリムなミニピルに折りたたんだり、ドラッグで位置を移動したりでき（リサイズ時は最寄りの画面端を基準に維持されます）、完了済みの行は個別消去または一括クリアが可能です。バーを閉じると、別の会話が承認待ち・完了・エラーになるまで非表示のままになります。
- **内蔵設定ドロワー** — バー上の歯車アイコンをクリックすると、**不透明度**（55%–100%、ドロワーを閉じた状態でホバーすると 100% に復帰）、**常に手前に表示**、**Antigravity の使用中も表示**、**通知音** をその場で調整できます。

<p align="center">
  <a href="../images/floating-hud.webp">
    <img src="../images/floating-hud.webp" width="600" alt="ライトモードのフローティングステータスバーと折りたたみミニピル、および内蔵設定ドロワーを開いたダークモード表示">
  </a>
  <br>
  <sub>ライトモードのフローティングステータスバー（展開カードとミニピル）および内蔵設定ドロワーを開いたダークモード表示。</sub>
</p>

### 圧縮後のコンテキスト自動復元

設定ウィンドウで **圧縮後のコンテキスト自動復元** を切り替えると即座に反映されます。**変更を適用する** や Antigravity の再起動は不要です：

- **非侵襲フックとランタイム自動選択** — 有効化すると `Node.js → Python 3 → PowerShell` の順で利用可能なローカル実行環境を選び、`~/.gemini/config/hooks.json` に `regravity-compact-rehydrate`（`PreInvocation`）エントリと補助スクリプトを既存のカスタムフックを保持したまま追加します。オフにするとエントリとスクリプトの両方を削除します（**オリジナルに戻す** はクライアント本体のみ復元し、`hooks.json` には触れません）。
- **新しい圧縮ごとに 1 回だけ注入** — 通常ターンは即座に `{}` を返すため負荷はほぼゼロです。会話ログに新しいコンテキスト圧縮イベントが記録されたときのみ、要約アンカー（最初の依頼と直近のユーザー依頼、最近編集・閲覧したファイル、直近の主要アクション）を 1 回だけ注入し、有効化前の古い圧縮はスキップします。
- **機密情報の自動マスクと任意利用** — 注入前に Bearer トークン、API キー、秘密鍵などの機密情報を自動マスクし、サイズも上限内に収めます（既定 16 KB）。標準の圧縮で十分な場合はオフのままにし、長い会話で初期条件の忘却やファイルの再探索が起きやすい場合に有効化してください。

### プロバイダーとモデル

> [!IMPORTANT]
> **Google アカウントの切り替え** と **外部モデル連携** は検証済みの Antigravity ビルド（現在は Windows x64 版 **2.40.0**）を必要とします。Antigravity の新バージョンがリリースされた後、対応する Regravity のアップデートが公開されるまで、これら 2 つの機能は一時的に利用できなくなる場合があります（翻訳やその他の拡張機能は通常影響を受けません）。これらの機能に依存している場合は、Regravity が新バージョンに対応するまで Antigravity の更新を控えてください。

左サイドバーから **Google アカウント**（`Google 账号`）または **プロバイダーとモデル**（`供应商和模型`）を開き、Windows x64 版 Antigravity 2.40.0 向けに有効化します：

- **Google アカウントと ChatGPT サブスクリプション** — Antigravity で Google にログインし、Regravity の **現在のアカウントを保存** を選びます。別の Google アカウントを追加するには **Google アカウントを追加** を選んで現在のアカウントを退避し、Antigravity をログイン画面へ再起動してからログインします。新しいアカウントは Regravity が自動で保存します。保存済みアカウントにはサブスクリプションプランのバッジ（`FREE`、`PRO`、`ULTRA`）とモデルグループごとの残り利用枠・リセット時刻が表示されるため、**切り替えて再起動** をクリックする前に残量を確認できます。ChatGPT は既定のブラウザーでログインするか、リンクをコピーして別ブラウザーで認証できます。すべての Google アカウントでローカルのプロジェクトと会話履歴を共有します。**モデル** で ChatGPT モデルを選択して一度適用するとチャット内で切り替え可能。Orchestrator 権限がある Google アカウントでは、適用前に Orchestrator 実行オプションを有効にして Neon で計画・GPT で実行できます。
- **カスタム OpenAI 互換サービス** — **プロバイダー → カスタムサービス** で名前と API ベース URL を入力し、認証が必要なサービスのみ API キーを入力します（認証不要のサービスは空欄で可）。**Chat Completions**（既定）または **Responses** を選択（Magpie などのローカルゲートウェイは `http://127.0.0.1:3425/v1` のようなループバック URL を使用可能）。**モデル** で一覧取得またはモデル ID を手動追加して複数選択し、**選択済みモデルをテスト** でチャットとツール呼び出しを一括テストして適用できます。**モデル設定** で表示名の編集、単体テスト、コンテキスト長の上書き（空欄時はサービス報告値、未指定時は 8,192 トークン）が行えます。カスタムサービスのモデルも Orchestrator の実行役に使う場合は、適用前に **カスタムサービスのモデルを Orchestrator の実行役として使用する** を有効にし、**モデル設定** でコンテキスト長を確認してください（Google アカウントに Orchestrator 権限が必要）。
- **個別スイッチ・高速モード・プライバシーマスク** — ChatGPT と各カスタムサービスは個別にオン／オフでき、新規サービスはデフォルトでオフのまま、最初のモデル選択時に保留状態になります。**適用して再起動** で有効になり、**変更を取り消す** で未適用の変更を破棄します。オフにしてもアカウント・キー・選択状態および Orchestrator 実行設定は保持されます。対応 ChatGPT モデルではモデル名横の稲妻アイコンで **高速モード** を切り替え可能（白抜き＝オフ／塗りつぶし＝オン、サブスクリプション利用枠をより多く消費、アカウントとモデルごとに記憶、推論強度とは独立）。左サイドバー下部の **アカウント情報を隠す**（`隐私打码`）スイッチを使えば、アプリ全体のインストールパス、アカウント、サービス URL、セッション使用量、セッション履歴、ログを一括でマスクできます。
- **データ送信・切替・アカウント削除** — サブスクリプションモデルやカスタムサービス利用時は、会話履歴・関連コード・ツール結果が対応するアカウントまたはキーで OpenAI や指定先へ送信されます。ChatGPT アカウントの切替は確認後に再起動なしで反映され（実行中のツール結果は要求元アカウントへ返送）、Google アカウントの切替は **切り替えて再起動** を使用します。機能無効化や復元時もローカル登録は残ります。ChatGPT の解除は Regravity から削除してください。保存済み Google アカウントを削除すると、Regravity 内のコピーが消去されます。現在の Google セッションを終了するには、Antigravity でログアウトしてください。

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="580" alt="ULTRA・PRO・FREE のプランバッジとモデルグループ別利用枠バーを表示した保存済み Google アカウント一覧"></a>
  <br>
  <sub>保存済み Google アカウントのサブスクリプションプランバッジとモデルグループ別利用枠一覧（プライバシーマスク有効）。</sub>
</p>

<p align="center">
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="アカウント情報を隠した状態のプロバイダー切り替え画面"></a>
  <a href="../images/model-selection.webp"><img src="../images/model-selection-preview.webp" width="49%" alt="チャットで使う複数のモデルを選択する画面"></a>
</p>

<table>
  <tr>
    <td width="35%" valign="top">
      <p align="center">
        <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="305" alt="チャットのモデル選択メニューと推論強度スライダー"></a><br>
        <sub>チャットのモデル選択メニューと推論強度スライダー</sub>
      </p>
    </td>
    <td width="65%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="GPT-6.2 Sol の高速モードのツールチップには、速度が2倍になり利用枠の消費が増えると表示されます"></a><br>
        <sub>GPT-6.2 Sol の高速モードのツールチップには、速度が2倍になり利用枠の消費が増えると表示されます</sub>
      </p>
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator の設定：Gemini 4 Neon が計画し、GPT-6.2 Sol が実行"></a><br>
        <sub>Orchestrator の設定：Gemini 4 Neon が計画し、GPT-6.2 Sol が実行</sub>
      </p>
    </td>
  </tr>
</table>

### セッション使用量とローカルセッション管理

どちらのビューも Regravity 内に組み込まれており、ローカルの Antigravity データを読み取り専用で参照します。クライアントへのパッチ適用や再起動は不要です：

- **セッション使用量**（`会话用量`）— ローカルの会話データベースをスキャンし、トークン合計、キャッシュヒット率、アクティビティヒートマップ、日別推移、モデル別・ワークスペース別の内訳を集計します。
- **セッション管理**（`会话管理`）— タイトル・メッセージ・コードの全文検索、ワークスペースでの絞り込みと並び替え（最新、最古、プロジェクト別グループ化、サイズ、メッセージ数）、思考ブロックの折りたたみ・連続ツールステップの集約・**ツールを表示** トグル（コピーや `.md` エクスポート時にも反映）を備えた会話リーダー、検索可能なメモ付きのメッセージ／セッション全体のブックマーク、および Windows のごみ箱への単一・一括整理に対応します。

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="トークン集計、アクティビティヒートマップ、日別推移を表示するセッション使用量ダッシュボード"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="ブックマーク、思考ブロック、ツール表示トグルを備えたダークモードのローカルセッション管理"></a>
  <br>
  <sub>セッション使用量ダッシュボード（ライトモード）とローカルセッション管理リーダー（ダークモード）。</sub>
</p>

## アップデートと CLI

### アップデート

- **Antigravity の更新後** — 翻訳や拡張機能が消えた場合は、このページ上部の動作確認済みバージョンを確認のうえ、再度ツールから適用してください。なお、Google アカウントの切り替えと外部モデル連携は、対応する Regravity のアップデートが公開されるまで新しい Antigravity バージョンでは一時的に利用できない場合があるため、これらに依存している場合は Antigravity の更新を控えてください。
- **ツールの自動更新** — 起動時に前回の結果をもとに GitHub への確認を判断し、成功後は最低 6 時間間隔を空けます。左サイドバーの **設定**（`设置`）に青い点が表示されたら新バージョンありの合図です。開いて更新内容を確認し、その場でアップデートできます。自動確認は **設定**（`设置`）で切り替えでき、**アップデートをチェックする**（`检查更新`）からいつでも手動確認できます。

ツール内から更新できない場合は、[`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) をダウンロードして Regravity を終了し、古い実行ファイルを置き換えてください。設定は引き継がれます。

### PowerShell CLI

`regravity.exe` のあるフォルダーで PowerShell を開いて実行します：

プロバイダーを有効または無効にするコマンドは、Antigravity の表示言語も英語に設定します。日本語のまま使うには、`en` を `ja` に変更してください。

| 操作 | コマンド |
| --- | --- |
| 言語コードを一覧表示 | `.\regravity.exe locales` |
| 日本語を適用 | `.\regravity.exe apply --locale ja` |
| 標準英語 + セッション指標 | `.\regravity.exe apply --locale en --session-metrics` |
| 標準英語 + 推論強度スライダー | `.\regravity.exe apply --locale en --effort-slider` |
| 標準英語 + フローティングステータスバー | `.\regravity.exe apply --locale en --floating-hud` |
| プロバイダーとモデルを有効化 | `.\regravity.exe apply --locale en --account-models` |
| プロバイダーとモデルを無効化 | `.\regravity.exe apply --locale en --account-models=false` |
| 圧縮後のコンテキスト自動復元を有効化 | `.\regravity.exe rehydrate --enable` |
| 圧縮後のコンテキスト自動復元を無効化 | `.\regravity.exe rehydrate --disable` |
| 個人情報を除いた診断情報を出力（JSON） | `.\regravity.exe doctor` |
| 現在の設定を確認 | `.\regravity.exe status` |
| 公式版に復元 | `.\regravity.exe restore` |
| 全オプションを表示 | `.\regravity.exe --help` |

### ソースからビルドする

Windows、PowerShell 7、Go 1.26.3 以降、Wails v2 CLI が必要です：

```powershell
.\build.ps1 -Target gui
```

成果物は `build/bin/regravity.exe` に出力されます。

## トラブルシューティング

- **起動時に WebView2 が必要と表示される** — [Microsoft Edge WebView2 ランタイム](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) をインストールしてから `regravity.exe` を再起動してください。

---

## 免責事項

1. 本プロジェクトはコミュニティにより保守される非公式ツールであり、Google または Antigravity 公式とは一切関係ありません。
2. Google Antigravity および関連商標の著作権は各権利者に帰属します。
3. 本ツールは学習・個人利用を目的として提供されます。関連する利用規約を遵守してご使用ください。

[MIT ライセンス](../../LICENSE)
