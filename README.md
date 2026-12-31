# E資格 Pythonコードドリル

Pythonの文法を、E資格で頻出のNumPyコード（順伝播・逆伝播、活性化関数、損失関数、畳み込み、最適化手法など）に当てはめて学ぶ、スマホ向けの学習Webアプリです。

- ビルド不要の静的サイト（HTML / CSS / JavaScript のみ、外部ライブラリなし）
- 進み具合はブラウザ（localStorage）に自動保存。途中でやめても「続きから」で再開できます
- 一度開けばオフラインでも動きます（サービスワーカー）。電車の圏外でも使えます
- ホーム画面に追加するとアプリのように全画面で起動できます
- 問題・コードはすべてオリジナルです（E資格の過去問の転載ではありません）

## 内容（9章・解説45・問題93）

| 章 | テーマ |
|---|---|
| 1 | Pythonの基本（演算子、リスト・スライス、for、辞書、関数、クラスと self、`*` 展開） |
| 2 | NumPyの基本（shape、行列積、axis / keepdims、ブロードキャスト、reshape / transpose、マスク） |
| 3 | 活性化関数（sigmoid、ReLU、Leaky ReLU、tanh、softmax とオーバーフロー対策） |
| 4 | 損失関数（二乗和誤差、交差エントロピー、バッチ対応、one-hot とラベル番号） |
| 5 | 順伝播と逆伝播（乗算・ReLU・Sigmoid・Affine・Softmax-with-Loss レイヤ、数値微分） |
| 6 | 最適化手法（SGD、Momentum、AdaGrad、RMSProp、Adam、荷重減衰） |
| 7 | 畳み込み（出力サイズ、パディング、im2col、Convolution / Pooling レイヤ） |
| 8 | RNN・正則化・その他（RNN / LSTM、勾配クリッピング、Dropout、BatchNorm、初期値、Attention） |
| 9 | 総合（レイヤを並べたネットワーク、参照と `-=`、ミニバッチ学習ループ、エポック） |

問題の形式は3種類：**穴埋め**（コードの空欄に入るものを選ぶ）、**コード読解**（出力や shape を答える）、**知識**（目的・意味を選ぶ）。選択肢の並びは毎回シャッフルされます。

ホーム画面には「ランダム10問」（未正解の問題を優先）と「間違えた問題」の復習モードがあります。

## タブ

- **ドリル**：上の9章の解説と問題
- **日ごとの問題**：勉強計画の週ごとに、その日の問題と解答（`js/daily/`）。結果はコピーしてClaudeに送れます
- **練習の経緯**：これまでの演習の結果と、つまずいたところ（`js/notes.js` の `history`）
- **復習すべき解説**：苦手な項目を、ことばの意味から説明した解説（`js/notes.js` の `review`）

## 手元で動かす

```bash
cd eshikaku-python-drill
python3 -m http.server 8000
# ブラウザで http://localhost:8000/ を開く
```

`index.html` を直接ダブルクリックしても動きます（その場合オフライン機能だけは無効）。

## 問題の正しさの検証

すべてのコードを実際に Python + NumPy で実行して確認するスクリプトがあります。問題を追加・修正したら実行してください。

```bash
node tools/verify.mjs
```

- レッスンのコードがエラーなく動くか
- 穴埋め問題：正解の選択肢を入れたコードの出力が `expect` と一致するか
- 読解問題：コードの出力が正解の選択肢と一致するか
- 不正解の選択肢を入れても同じ出力になってしまう（区別できない）問題がないか

## 問題データの形式

`js/data/ch*.js` に章ごとに入っています。

```js
{
  id: 'c3-q1',          // 一意のID（進捗の保存に使うので、公開後は変えない）
  kind: 'q',            // 'lesson'（解説）か 'q'（問題）
  type: 'blank',        // 'blank'（穴埋め） / 'read'（読解） / 'choice'（知識）
  prompt: '問題文（HTML可）',
  code: `コード。空欄は {{?}} と書く`,
  choices: ['正解', '誤答1', '誤答2', '誤答3'],
  answer: 0,            // 正解の choices の番号
  expect: '...',        // 穴埋め：正解を入れて実行したときの出力（検証用）
  setup: `...`,         // 任意：画面には出さず、検証時にコードの前に実行する定義
  explain: '解説（HTML可）'
}
```

## 日ごとの問題を足す

1. `js/daily/YYYY-MM-DD.js` を作る（`js/daily/2027-01-01.js` と同じ形。週は `js/daily/plan.js` の `week`）
2. `index.html` の `<script>` と `sw.js` の `ASSETS` に、そのファイルを1行ずつ足す
3. `node tools/verify.mjs` で確認する（登録もれ、週と日付のずれ、計算結果もここで分かる）

1問ごとに、計画の週・分野・`terms`（ことばの意味）・`ask`（何を聞かれているか）・`explain`・`wrong`（ほかの選択肢がちがう理由）・`tip` を書きます。解説は、専門用語と問いの意味からかみくだいて書きます。公開後は `id` を変えないこと（解答の記録に使うため）。

## 公開（GitHub Pages）の手順案

museなど別のアプリからリンクで開けるようにするには、GitHub Pages での公開が手軽です（無料・HTTPS・ビルド不要）。

1. GitHub に新しいリポジトリを作る（例：`eshikaku-python-drill`）
2. このフォルダの中身を push する
3. リポジトリの Settings → Pages → 「Deploy from a branch」で `main` ブランチの `/ (root)` を選ぶ
4. 数分後に `https://<GitHubユーザー名>.github.io/eshikaku-python-drill/` で公開される → この URL を muse に登録

注意点：

- **Public リポジトリにすると、コードも含めて誰でも見られます。** GitHub Pages は無料プランでは Public リポジトリが必要です（Private リポジトリで Pages を使うには有料プラン）
- 進捗は各端末のブラウザに保存されるので、公開しても他の人と記録が混ざることはありません
- URL を変えると（ドメインやパスが変わると）保存済みの進捗は引き継がれません

他の選択肢：Cloudflare Pages / Netlify（フォルダをドラッグ＆ドロップで公開でき、リポジトリを公開しなくてもよい）。

## ファイル構成

```
index.html              画面の骨組み
css/style.css           デザイン（スマホ優先、ダークモード対応）
js/app.js               画面遷移・採点・進捗保存
js/notes.js             練習の経緯と復習すべき解説のデータ
js/daily/               勉強計画（plan.js）と日ごとの問題
js/data/ch1〜ch9.js     解説と問題のデータ
sw.js                   オフライン用サービスワーカー
manifest.webmanifest    ホーム画面に追加したときの設定
icons/                  アイコン
tools/verify.mjs        問題データの検証スクリプト
```
