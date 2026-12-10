// 第7章 畳み込みニューラルネットワーク
window.COURSE = window.COURSE || [];
window.COURSE.push({
  id: 'c7',
  title: '畳み込み（CNN）',
  summary: '出力サイズの式・4次元配列・パディング・素朴な畳み込み・im2col・Convolution / Pooling レイヤ。',
  items: [
    {
      id: 'c7-l1', kind: 'lesson', title: '出力サイズの計算',
      body: `
<p>畳み込みやプーリングの出力サイズは次の式で求めます（<b>E資格で最頻出</b>）。</p>
<p style="text-align:center"><b>OH = (H + 2P − FH) / S + 1</b></p>
<ul>
<li>H: 入力の高さ、P: パディング、FH: フィルタの高さ、S: ストライド（幅 OW も同じ式）</li>
<li>Python では整数にするため <code>//</code>（切り捨て割り算）で書く。<code>/</code> だと小数になり <code>range()</code> や <code>np.zeros()</code> の形状に使えない</li>
<li>「サイズを変えない」3×3 畳み込みは P=1, S=1：(H + 2 − 3)/1 + 1 = H</li>
</ul>`,
      code: `def conv_output_size(H, FH, stride=1, pad=0):
    return (H + 2 * pad - FH) // stride + 1

print(conv_output_size(28, 5))                    # 24
print(conv_output_size(32, 3, stride=1, pad=1))   # 32
print(conv_output_size(32, 3, stride=2, pad=1))   # 16`
    },
    {
      id: 'c7-q1', kind: 'q', type: 'read',
      prompt: '入力 28×28、フィルタ 5×5、パディング 2、ストライド 1。出力はどれ？',
      code: `H, FH, P, S = 28, 5, 2, 1
print((H + 2 * P - FH) // S + 1)`,
      choices: ['28', '24', '26', '32'],
      answer: 0,
      explain: `(28 + 4 − 5) / 1 + 1 = 28。フィルタサイズ 5 に対してパディング 2（= (5−1)/2）なら、ストライド1で入力と同じサイズが保たれます。`
    },
    {
      id: 'c7-q2', kind: 'q', type: 'read',
      prompt: '入力 32×32、フィルタ 3×3、パディング 1、ストライド 2。出力はどれ？',
      code: `H, FH, P, S = 32, 3, 1, 2
print((H + 2 * P - FH) // S + 1)`,
      choices: ['16', '15', '32', '17'],
      answer: 0,
      explain: `(32 + 2 − 3) // 2 + 1 = 31 // 2 + 1 = 15 + 1 = 16。割り切れないときは切り捨ててから +1 します。`
    },
    {
      id: 'c7-q3', kind: 'q', type: 'blank',
      prompt: '出力サイズを求めて配列を用意する。空欄は？',
      code: `H, W, filter_h, filter_w, pad, stride = 7, 7, 3, 3, 0, 2
out_h = (H + 2 * pad - filter_h) {{?}} stride + 1
out_w = (W + 2 * pad - filter_w) {{?}} stride + 1
out = np.zeros((out_h, out_w))
print(out.shape)`,
      choices: ['//', '/', '%', '*'],
      answer: 0,
      expect: '(3, 3)',
      explain: `<code>//</code> で整数にしないと、out_h が 3.0 のような float になり、<code>np.zeros((3.0, 3.0))</code> はエラーになります。(7 − 3)//2 + 1 = 3。`
    },
    {
      id: 'c7-l2', kind: 'lesson', title: '4次元配列とパディング',
      body: `
<p>CNN では画像データを <b>(N, C, H, W)</b> = (バッチ数, チャンネル数, 高さ, 幅) の4次元配列で扱います。フィルタ（重み）は <b>(FN, C, FH, FW)</b> = (フィルタ数, チャンネル数, 高さ, 幅)。</p>
<ul>
<li><code>x[0]</code> … 1枚目の画像 (C, H, W)、<code>x[0, 1]</code> … 1枚目の2チャンネル目 (H, W)</li>
<li><code>x[:, :, 0:3, 0:3]</code> … 全画像・全チャンネルの左上3×3</li>
<li><code>np.pad(x, [(0,0), (0,0), (p,p), (p,p)], 'constant')</code> … H と W の方向だけ前後に p 個ずつ0を詰める。<b>N と C の方向は (0,0)</b></li>
</ul>`,
      code: `x = np.random.rand(10, 3, 28, 28)   # 10枚、RGB、28×28
print(x.shape)          # (10, 3, 28, 28)
print(x[0].shape)       # (3, 28, 28)
print(x[0, 1].shape)    # (28, 28)

p = np.pad(x, [(0, 0), (0, 0), (1, 1), (1, 1)], 'constant')
print(p.shape)          # (10, 3, 30, 30)`
    },
    {
      id: 'c7-q4', kind: 'q', type: 'read',
      prompt: '出力はどれ？',
      code: `x = np.ones((2, 3, 5, 5))
p = np.pad(x, [(0, 0), (0, 0), (2, 2), (2, 2)], 'constant')
print(p.shape, p[0, 0, 0, 0])`,
      choices: ['(2, 3, 9, 9) 0.0', '(2, 3, 7, 7) 0.0', '(4, 5, 9, 9) 1.0', '(2, 3, 9, 9) 1.0'],
      answer: 0,
      explain: `H と W の方向に前後2ずつ足すので 5+4 = 9。N, C の方向は (0, 0) なので変わりません。'constant' は既定で0を詰めるので、左上の角は 0.0 です。`
    },
    {
      id: 'c7-l3', kind: 'lesson', title: '素朴な畳み込み（for文版）',
      body: `
<p>畳み込みは「フィルタと同じ大きさの<b>窓</b>を入力から切り出し、フィルタと<b>要素ごとに掛けて全部足す</b>」をずらしながら繰り返す処理です。</p>
<ul>
<li>窓の切り出し：<code>x[i:i+fh, j:j+fw]</code>（ストライド s なら開始位置は <code>i*s</code>）</li>
<li>積和：<code>np.sum(window * w)</code>（行列積 np.dot ではない！）</li>
<li>for文は遅いので、実際は次の im2col で行列積にまとめて高速化する</li>
</ul>`,
      code: `x = np.arange(16.0).reshape(4, 4)
w = np.array([[1.0, 0.0],
              [0.0, -1.0]])
fh, fw = w.shape
out_h = x.shape[0] - fh + 1
out_w = x.shape[1] - fw + 1
out = np.zeros((out_h, out_w))
for i in range(out_h):
    for j in range(out_w):
        window = x[i:i+fh, j:j+fw]
        out[i, j] = np.sum(window * w)
print(out)   # すべて -5（左上 − 右下）`
    },
    {
      id: 'c7-q5', kind: 'q', type: 'blank',
      prompt: '素朴な畳み込み（ストライド1・パディングなし）。空欄は？',
      code: `x = np.arange(9.0).reshape(3, 3)
w = np.array([[1.0, 0.0],
              [0.0, 1.0]])
out = np.zeros((2, 2))
for i in range(2):
    for j in range(2):
        window = x[i:i+2, j:j+2]
        out[i, j] = {{?}}
print(out)`,
      choices: ['np.sum(window * w)', 'np.dot(window, w)', 'np.max(window * w)', 'np.sum(window) * np.sum(w)'],
      answer: 0,
      expect: '[[ 4.  6.]\n [10. 12.]]',
      explain: `畳み込みは要素ごとの積の<b>総和</b>。x = [[0,1,2],[3,4,5],[6,7,8]] の左上窓 [[0,1],[3,4]] に対角フィルタを掛けると 0+4 = 4。<code>np.dot(window, w)</code> は 2×2 の行列を返すので1マスに入りません。`
    },
    {
      id: 'c7-q6', kind: 'q', type: 'read',
      prompt: '2×2、ストライド2 の Max プーリング。出力はどれ？',
      code: `x = np.array([[1, 3, 2, 0],
              [4, 2, 1, 5],
              [0, 1, 7, 2],
              [6, 2, 3, 1]])
out = np.zeros((2, 2), dtype=int)
for i in range(2):
    for j in range(2):
        out[i, j] = x[2*i:2*i+2, 2*j:2*j+2].max()
print(out)`,
      choices: ['[[4 5]\n [6 7]]', '[[3 5]\n [6 7]]', '[[4 2]\n [6 7]]', '[[1 2]\n [0 7]]'],
      answer: 0,
      explain: `ストライド2なので開始位置は 0, 2。左上 [[1,3],[4,2]] → 4、右上 [[2,0],[1,5]] → 5、左下 [[0,1],[6,2]] → 6、右下 [[7,2],[3,1]] → 7。プーリングには学習するパラメータがありません。`
    },
    {
      id: 'c7-l4', kind: 'lesson', title: 'im2col の考え方',
      body: `
<p>im2col は、畳み込みの「窓」を全部切り出して<b>1行ずつ並べた2次元配列</b>にする関数です。こうすると畳み込みを <b>1回の行列積</b>で計算できます。</p>
<ul>
<li>入力 (N, C, H, W)、フィルタ FH×FW のとき、出力 col の形は <b>(N × OH × OW, C × FH × FW)</b></li>
<li>行の数 ＝ 窓の個数（全画像の全出力位置）、列の数 ＝ 1つの窓に含まれる要素数</li>
<li>フィルタ (FN, C, FH, FW) は <code>W.reshape(FN, -1).T</code> で (C×FH×FW, FN) にする</li>
<li><code>np.dot(col, col_W) + b</code> → (N×OH×OW, FN) → reshape・transpose で (N, FN, OH, OW) に戻す</li>
</ul>
<p>下は仕組みが分かりやすいように書いた簡易版の im2col です（for文は出力位置の数だけ）。</p>`,
      code: `def im2col(x, fh, fw, stride=1, pad=0):
    N, C, H, W = x.shape
    out_h = (H + 2 * pad - fh) // stride + 1
    out_w = (W + 2 * pad - fw) // stride + 1
    img = np.pad(x, [(0, 0), (0, 0), (pad, pad), (pad, pad)], 'constant')
    col = np.zeros((N, out_h, out_w, C, fh, fw))
    for i in range(out_h):
        for j in range(out_w):
            hs, ws = i * stride, j * stride        # 窓の左上の位置
            col[:, i, j] = img[:, :, hs:hs+fh, ws:ws+fw]
    return col.reshape(N * out_h * out_w, -1)

x = np.random.rand(1, 3, 7, 7)
print(im2col(x, 5, 5).shape)     # (9, 75)   = (1*3*3, 3*5*5)
x = np.random.rand(10, 3, 7, 7)
print(im2col(x, 5, 5).shape)     # (90, 75)`
    },
    {
      id: 'c7-q7', kind: 'q', type: 'choice',
      prompt: '入力 (N, C, H, W) = (2, 3, 6, 6)、フィルタ 3×3、ストライド1、パディング0 で im2col したときの col の shape は？',
      choices: ['(32, 27)', '(27, 32)', '(2, 3, 16, 9)', '(72, 9)'],
      answer: 0,
      explain: `出力サイズ OH = OW = 6 − 3 + 1 = 4。行数は N×OH×OW = 2×4×4 = 32、列数は C×FH×FW = 3×3×3 = 27。<b>「行＝窓の数、列＝窓1つの要素数」</b>と覚えましょう。`
    },
    {
      id: 'c7-q8', kind: 'q', type: 'blank',
      prompt: '簡易版 im2col（ストライド対応）で、窓を切り出す部分。空欄は？',
      code: `def im2col(x, fh, fw, stride=1):
    N, C, H, W = x.shape
    out_h = (H - fh) // stride + 1
    out_w = (W - fw) // stride + 1
    col = np.zeros((N, out_h, out_w, C, fh, fw))
    for i in range(out_h):
        for j in range(out_w):
            hs, ws = i * stride, j * stride
            col[:, i, j] = x[:, :, {{?}}, ws:ws+fw]
    return col.reshape(N * out_h * out_w, -1)

x = np.arange(16.0).reshape(1, 1, 4, 4)
print(im2col(x, 2, 2, stride=2))`,
      choices: ['hs:hs+fh', 'i:i+fh', 'hs:fh', 'hs+fh'],
      answer: 0,
      expect: '[[ 0.  1.  4.  5.]\n [ 2.  3.  6.  7.]\n [ 8.  9. 12. 13.]\n [10. 11. 14. 15.]]',
      explain: `窓の開始位置は <b>i × stride</b>（= hs）。<code>i:i+fh</code> はストライド1のときしか正しくありません（ここではストライド2なので窓が重なってしまう）。<code>hs+fh</code> は1行しか取り出せず形が合いません。`
    },
    {
      id: 'c7-l5', kind: 'lesson', title: 'Convolution レイヤの forward',
      body: `
<p>im2col を使うと、Convolution レイヤの順伝播は次のように書けます。</p>
<ul>
<li><code>col = im2col(x, FH, FW, stride, pad)</code> … (N×OH×OW, C×FH×FW)</li>
<li><code>col_W = W.reshape(FN, -1).T</code> … (C×FH×FW, FN)</li>
<li><code>out = np.dot(col, col_W) + b</code> … (N×OH×OW, FN)</li>
<li><code>out.reshape(N, OH, OW, -1).transpose(0, 3, 1, 2)</code> … (N, FN, OH, OW)</li>
</ul>
<p>最後の transpose は「(N, OH, OW, FN) の軸を 0, 3, 1, 2 の順に並べ替える」＝チャンネル（FN）を2番目に移動する、という意味です。</p>`,
      setup: `def im2col(x, fh, fw, stride=1, pad=0):
    N, C, H, W = x.shape
    out_h = (H + 2 * pad - fh) // stride + 1
    out_w = (W + 2 * pad - fw) // stride + 1
    img = np.pad(x, [(0, 0), (0, 0), (pad, pad), (pad, pad)], 'constant')
    col = np.zeros((N, out_h, out_w, C, fh, fw))
    for i in range(out_h):
        for j in range(out_w):
            hs, ws = i * stride, j * stride
            col[:, i, j] = img[:, :, hs:hs+fh, ws:ws+fw]
    return col.reshape(N * out_h * out_w, -1)
`,
      code: `class Convolution:
    def __init__(self, W, b, stride=1, pad=0):
        self.W, self.b = W, b
        self.stride, self.pad = stride, pad

    def forward(self, x):
        FN, C, FH, FW = self.W.shape
        N, C, H, W = x.shape
        out_h = (H + 2 * self.pad - FH) // self.stride + 1
        out_w = (W + 2 * self.pad - FW) // self.stride + 1

        col = im2col(x, FH, FW, self.stride, self.pad)
        col_W = self.W.reshape(FN, -1).T
        out = np.dot(col, col_W) + self.b
        out = out.reshape(N, out_h, out_w, -1).transpose(0, 3, 1, 2)
        return out

conv = Convolution(np.random.randn(16, 3, 3, 3), np.zeros(16), pad=1)
print(conv.forward(np.random.rand(4, 3, 8, 8)).shape)   # (4, 16, 8, 8)`
    },
    {
      id: 'c7-q9', kind: 'q', type: 'blank',
      prompt: 'Convolution の forward で、フィルタ W (FN, C, FH, FW) を行列積用に変形する。空欄は？',
      code: `FN, C, FH, FW = 16, 3, 5, 5
W = np.random.randn(FN, C, FH, FW)
col = np.random.randn(100, C * FH * FW)
col_W = W.reshape(FN, -1){{?}}
print(np.dot(col, col_W).shape)`,
      choices: ['.T', '.flatten()', '.copy()', '.reshape(-1)'],
      answer: 0,
      expect: '(100, 16)',
      explain: `<code>W.reshape(FN, -1)</code> は (16, 75)。col (100, 75) と行列積するには (75, 16) が必要なので転置 <code>.T</code>。各列が1つのフィルタになり、出力の各列が1チャンネルになります。`
    },
    {
      id: 'c7-q10', kind: 'q', type: 'read',
      prompt: '行列積の結果を (N, FN, OH, OW) に戻す処理。出力はどれ？',
      code: `N, out_h, out_w, FN = 2, 3, 3, 4
out = np.zeros((N * out_h * out_w, FN))
out = out.reshape(N, out_h, out_w, -1).transpose(0, 3, 1, 2)
print(out.shape)`,
      choices: ['(2, 4, 3, 3)', '(2, 3, 3, 4)', '(4, 2, 3, 3)', '(18, 4)'],
      answer: 0,
      explain: `reshape で (2, 3, 3, 4) = (N, OH, OW, FN)。<code>transpose(0, 3, 1, 2)</code> は元の軸 0(N), 3(FN), 1(OH), 2(OW) の順に並べるので (2, 4, 3, 3) = (N, FN, OH, OW)。`
    },
    {
      id: 'c7-l6', kind: 'lesson', title: 'Pooling レイヤの forward',
      body: `
<p>Max プーリングも im2col で書けます。畳み込みと違い、<b>チャンネルごとに独立</b>して処理する点がポイントです。</p>
<ul>
<li><code>col = im2col(x, PH, PW, stride, pad)</code> … (N×OH×OW, C×PH×PW)</li>
<li><code>col = col.reshape(-1, PH * PW)</code> … 1行＝1チャンネルの1つの窓</li>
<li><code>out = np.max(col, axis=1)</code> … 各窓の最大値</li>
<li><code>out.reshape(N, OH, OW, C).transpose(0, 3, 1, 2)</code> … (N, C, OH, OW) に戻す</li>
<li>逆伝播用に <code>np.argmax(col, axis=1)</code> で最大値の位置を保存し、勾配はその位置にだけ流す</li>
</ul>`,
      setup: `def im2col(x, fh, fw, stride=1, pad=0):
    N, C, H, W = x.shape
    out_h = (H + 2 * pad - fh) // stride + 1
    out_w = (W + 2 * pad - fw) // stride + 1
    img = np.pad(x, [(0, 0), (0, 0), (pad, pad), (pad, pad)], 'constant')
    col = np.zeros((N, out_h, out_w, C, fh, fw))
    for i in range(out_h):
        for j in range(out_w):
            hs, ws = i * stride, j * stride
            col[:, i, j] = img[:, :, hs:hs+fh, ws:ws+fw]
    return col.reshape(N * out_h * out_w, -1)
`,
      code: `class Pooling:
    def __init__(self, pool_h, pool_w, stride=2):
        self.pool_h, self.pool_w, self.stride = pool_h, pool_w, stride

    def forward(self, x):
        N, C, H, W = x.shape
        out_h = (H - self.pool_h) // self.stride + 1
        out_w = (W - self.pool_w) // self.stride + 1
        col = im2col(x, self.pool_h, self.pool_w, self.stride)
        col = col.reshape(-1, self.pool_h * self.pool_w)
        self.arg_max = np.argmax(col, axis=1)
        out = np.max(col, axis=1)
        return out.reshape(N, out_h, out_w, C).transpose(0, 3, 1, 2)

x = np.arange(16.0).reshape(1, 1, 4, 4)
print(Pooling(2, 2).forward(x))   # [[[[ 5.  7.] [13. 15.]]]]`
    },
    {
      id: 'c7-q11', kind: 'q', type: 'blank',
      prompt: 'Max プーリングで、窓ごと（1行＝1窓）に最大値を取る。空欄は？',
      code: `col = np.array([[1.0, 5.0, 2.0, 0.0],
                [3.0, 1.0, 4.0, 2.0],
                [0.0, 0.0, 1.0, 9.0]])   # 1行が 2×2 の窓1つ
out = np.max(col, axis={{?}})
print(out)`,
      choices: ['1', '0', 'None', '-2'],
      answer: 0,
      expect: '[5. 4. 9.]',
      explain: `1行が1つの窓なので、<b>行ごと（横方向）＝ axis=1</b> に最大値を取ります。axis=0 だと列ごと（窓をまたいだ同じ位置）の最大値になってしまいます。`
    },
    {
      id: 'c7-q12', kind: 'q', type: 'choice',
      prompt: 'Max プーリング層の特徴として<b>誤っている</b>ものは？',
      choices: [
        '学習によって更新される重みパラメータを持つ',
        'チャンネル数は入力と出力で変わらない',
        '入力の小さな位置ずれに対して出力が変化しにくい（ロバスト）',
        '逆伝播では、順伝播で最大値だった位置にだけ勾配が流れる'
      ],
      answer: 0,
      explain: `プーリング層は窓の中の最大値（または平均）を取るだけで、<b>学習するパラメータを持ちません</b>。チャンネルごとに独立に処理するのでチャンネル数も変わりません。`
    }
  ]
});
