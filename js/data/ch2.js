// 第2章 NumPyの基本
window.COURSE = window.COURSE || [];
window.COURSE.push({
  id: 'c2',
  title: 'NumPyの基本',
  summary: '配列・shape・行列積・axis・keepdims・ブロードキャスト・reshape・マスク。',
  items: [
    {
      id: 'c2-l1', kind: 'lesson', title: '配列の作り方と shape',
      body: `
<p>NumPyは <code>import numpy as np</code> として <code>np.〇〇</code> の形で使います（以降の問題ではこの import は済んでいるものとします）。</p>
<ul>
<li><code>np.array([[1, 2], [3, 4]])</code> … リストから配列を作る</li>
<li><code>x.shape</code> … 形状（各次元の大きさ）のタプル。<b>E資格では shape を追えるかが最重要</b></li>
<li><code>x.ndim</code> … 次元数、<code>x.size</code> … 全要素数</li>
<li><code>np.zeros((2, 3))</code>, <code>np.ones((2, 3))</code> … 0や1で埋めた配列。<b>形状はタプルで渡す</b></li>
<li><code>np.zeros_like(W)</code> … W と同じ形の0配列（勾配や速度 v の初期化で頻出）</li>
<li><code>np.random.randn(2, 3)</code> … 標準正規分布の乱数。<b>形状をバラバラの引数で渡す</b>点に注意</li>
</ul>
<p>shape が <code>(N, D)</code> のとき、ディープラーニングでは「N個のデータ（バッチ）× 各D次元」を表すのが普通です。</p>`,
      code: `x = np.array([[1, 2, 3], [4, 5, 6]])
print(x.shape)   # (2, 3)
print(x.ndim)    # 2
print(x.size)    # 6

W = np.random.randn(3, 4)
v = np.zeros_like(W)
print(v.shape)   # (3, 4)`
    },
    {
      id: 'c2-q1', kind: 'q', type: 'read',
      prompt: '出力はどれ？',
      code: `x = np.array([[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]])
print(x.shape, x.size)`,
      choices: ['(3, 4) 12', '(4, 3) 12', '(3, 4) 2', '(12,) 12'],
      answer: 0,
      explain: `外側のリストに3個、内側にそれぞれ4個なので <code>(3, 4)</code>（行, 列）。全要素数 <code>size</code> は 3×4 = 12。`
    },
    {
      id: 'c2-l2', kind: 'lesson', title: '要素ごとの演算と行列積',
      body: `
<p>NumPyでは <code>+ - * /</code> や <code>np.exp</code> などは<b>要素ごと</b>に計算されます。一方、行列の掛け算（内積）は <code>np.dot(A, B)</code> または <code>A @ B</code> を使います。</p>
<ul>
<li><code>A * B</code> … 同じ位置の要素同士の積（アダマール積）</li>
<li><code>np.dot(A, B)</code> … 行列積。<b>(N, D) と (D, H) → (N, H)</b>。内側の D がそろっていないとエラー</li>
<li><code>A.T</code> … 転置。(N, D) → (D, N)</li>
</ul>
<p>Affineレイヤの <code>np.dot(x, W) + b</code> は、x が (N, D)、W が (D, H) で、出力が (N, H) になります。<b>「内側がそろう」「外側が残る」</b>と覚えましょう。</p>`,
      code: `A = np.array([[1, 2], [3, 4]])
B = np.array([[10, 20], [30, 40]])
print(A * B)          # 要素ごと: [[10 40] [90 160]]
print(np.dot(A, B))   # 行列積:   [[70 100] [150 220]]

x = np.zeros((5, 3))
W = np.zeros((3, 4))
print(np.dot(x, W).shape)   # (5, 4)
print(W.T.shape)            # (4, 3)`
    },
    {
      id: 'c2-q2', kind: 'q', type: 'read',
      prompt: '出力はどれ？',
      code: `x = np.zeros((2, 3))
W = np.ones((3, 4))
print(np.dot(x, W).shape)`,
      choices: ['(2, 4)', '(3, 3)', '(2, 3)', 'エラーになる'],
      answer: 0,
      explain: `(2, <b>3</b>) と (<b>3</b>, 4) の行列積。内側の3がそろうので計算でき、外側の (2, 4) が残ります。`
    },
    {
      id: 'c2-q3', kind: 'q', type: 'read',
      prompt: '出力はどれ？',
      code: `A = np.array([[1, 2], [3, 4]])
B = np.array([[1, 0], [0, 1]])
print(A * B)`,
      choices: ['[[1 0]\n [0 4]]', '[[1 2]\n [3 4]]', '[[1 1]\n [1 1]]', '5'],
      answer: 0,
      explain: `<code>*</code> は<b>要素ごと</b>の積です。B が単位行列でも行列積ではないので、対角以外は0になります。行列積なら <code>np.dot(A, B)</code> で、結果は A のままです。`
    },
    {
      id: 'c2-q4', kind: 'q', type: 'blank',
      prompt: 'x の shape は (N, D)=(4, 3)、W は (3, 2)。出力 (4, 2) を得るための空欄は？',
      code: `x = np.ones((4, 3))
W = np.ones((3, 2))
out = {{?}}
print(out.shape)`,
      choices: ['np.dot(x, W)', 'np.dot(W, x)', 'x * W', 'np.dot(x.T, W)'],
      answer: 0,
      expect: '(4, 2)',
      explain: `(4, 3) @ (3, 2) → (4, 2)。<code>np.dot(W, x)</code> は (3,2)@(4,3) で内側 2≠4 なのでエラー。<code>x * W</code> は要素ごとの積で形がそろわずエラーです。`
    },
    {
      id: 'c2-l3', kind: 'lesson', title: 'axis と keepdims',
      body: `
<p><code>np.sum</code>, <code>np.mean</code>, <code>np.max</code>, <code>np.argmax</code> などは <code>axis</code> で「どの方向に集計するか」を指定できます。</p>
<ul>
<li><code>axis=0</code> … <b>縦方向</b>につぶす（行がなくなる）。shape (N, D) → (D,)。<b>バッチ方向の合計</b>＝ Affine の <code>db = np.sum(dout, axis=0)</code></li>
<li><code>axis=1</code> … <b>横方向</b>につぶす（列がなくなる）。shape (N, D) → (N,)。<b>データごとの集計</b>＝ softmax の分母など</li>
<li><code>axis</code> 省略 … 全要素を集計してスカラーに</li>
<li><code>keepdims=True</code> … つぶした次元を大きさ1で残す。(N, D) → (N, 1)。後でブロードキャストして割り算するときに必要</li>
</ul>
<p>「指定した axis が消える」と覚えると shape を追いやすくなります。</p>`,
      code: `a = np.array([[1, 2, 3],
              [4, 5, 6]])       # shape (2, 3)
print(a.sum(axis=0))      # [5 7 9]   shape (3,)
print(a.sum(axis=1))      # [ 6 15]   shape (2,)
print(a.sum())            # 21
print(a.sum(axis=1, keepdims=True).shape)   # (2, 1)`
    },
    {
      id: 'c2-q5', kind: 'q', type: 'read',
      prompt: '出力はどれ？',
      code: `a = np.array([[1, 2, 3],
              [4, 5, 6]])
print(a.sum(axis=0))`,
      choices: ['[5 7 9]', '[ 6 15]', '21', '[[5 7 9]]'],
      answer: 0,
      explain: `<code>axis=0</code> は縦方向（行をまたいで）足すので、1+4, 2+5, 3+6 = <code>[5 7 9]</code>。shape は (2, 3) → (3,) と axis 0 が消えます。`
    },
    {
      id: 'c2-q6', kind: 'q', type: 'read',
      prompt: '出力はどれ？',
      code: `x = np.ones((8, 10))
print(np.max(x, axis=1, keepdims=True).shape)`,
      choices: ['(8, 1)', '(8,)', '(1, 10)', '(10,)'],
      answer: 0,
      explain: `axis=1（各行の中で最大）を取ると本来 (8,) ですが、<code>keepdims=True</code> で消える次元が大きさ1で残り <code>(8, 1)</code>。softmax の <code>x - np.max(x, axis=1, keepdims=True)</code> はこの形を使います。`
    },
    {
      id: 'c2-q7', kind: 'q', type: 'blank',
      prompt: 'ミニバッチ (N, H) の勾配 <code>dout</code> から、バイアスの勾配 <code>db</code>（shape (H,)）を求めたい。空欄は？',
      code: `dout = np.array([[1.0, 2.0],
                 [3.0, 4.0],
                 [5.0, 6.0]])   # N=3, H=2
db = np.sum(dout, {{?}})
print(db)`,
      choices: ['axis=0', 'axis=1', 'axis=None', 'keepdims=True'],
      answer: 0,
      expect: '[ 9. 12.]',
      explain: `バイアス b は全データで共有されるので、<b>バッチ方向（axis=0）に合計</b>します。(3, 2) → (2,) で b と同じ形になります。axis=1 だとデータごとの合計 (3,) になってしまいます。`
    },
    {
      id: 'c2-l4', kind: 'lesson', title: 'ブロードキャスト',
      body: `
<p>形の違う配列同士でも、NumPyは<b>足りない次元を自動で引き伸ばして</b>計算してくれます。これをブロードキャストといいます。</p>
<ul>
<li>(N, H) + (H,) → b が各行に足される。Affine の <code>np.dot(x, W) + b</code> はこれ</li>
<li>(N, D) - (N, 1) → 各行から、その行の値を引く。softmax の <code>x - max</code> はこれ</li>
<li>後ろの次元から順に比べ、「同じ大きさ」か「片方が1」ならOK。そうでなければエラー</li>
</ul>`,
      code: `a = np.array([[1, 2, 3],
              [4, 5, 6]])         # (2, 3)
b = np.array([10, 20, 30])         # (3,)
print(a + b)
# [[11 22 33]
#  [14 25 36]]

m = a.max(axis=1, keepdims=True)   # (2, 1) → [[3], [6]]
print(a - m)
# [[-2 -1  0]
#  [-2 -1  0]]`
    },
    {
      id: 'c2-q8', kind: 'q', type: 'read',
      prompt: '出力はどれ？',
      code: `x = np.array([[1, 2],
              [3, 4],
              [5, 6]])
b = np.array([100, 200])
print(x + b)`,
      choices: ['[[101 202]\n [103 204]\n [105 206]]', '[[101 102]\n [203 204]\n [305 306]]', 'エラーになる', '[[101 202]]'],
      answer: 0,
      explain: `x は (3, 2)、b は (2,)。最後の次元が 2 でそろうので、b が各行に足されます（各列に同じ値）。これがバイアス加算の動きです。`
    },
    {
      id: 'c2-q9', kind: 'q', type: 'blank',
      prompt: '各行の合計で割って、各行の和を1にしたい（softmaxの最後の割り算と同じ形）。空欄は？',
      code: `e = np.array([[1.0, 3.0],
              [2.0, 2.0],
              [1.0, 1.0]])
y = e / np.sum(e, axis=1, {{?}})
print(y.sum(axis=1))`,
      choices: ['keepdims=True', 'keepdims=False', 'dtype=int', 'out=None'],
      answer: 0,
      expect: '[1. 1. 1.]',
      explain: `<code>np.sum(e, axis=1)</code> だけだと shape (3,) となり、(3, 2) ÷ (3,) は後ろの次元 2 と 3 が合わずエラーになります。<code>keepdims=True</code> で (3, 1) にすると、各行をその行の合計で割れます。`
    },
    {
      id: 'c2-l5', kind: 'lesson', title: 'reshape・transpose・argmax・マスク',
      body: `
<ul>
<li><code>x.reshape(2, -1)</code> … 形を変える。<code>-1</code> は「残りから自動計算」。要素数は変わらない</li>
<li><code>x.flatten()</code> … 1次元にする</li>
<li><code>x.transpose(0, 3, 1, 2)</code> … 軸の並べ替え。引数は「新しい順番に、元の何番目の軸を置くか」</li>
<li><code>np.argmax(y, axis=1)</code> … 最大値の<b>位置（インデックス）</b>。予測ラベルを求めるのに使う</li>
<li><code>mask = (x <= 0)</code> … True/False の配列（ブール配列）。<code>x[mask] = 0</code> で True の場所だけ書き換えられる（ReLUで使う）</li>
<li><code>np.arange(5)</code> … [0 1 2 3 4]</li>
</ul>`,
      code: `x = np.arange(24).reshape(2, 3, 4)
print(x.reshape(2, -1).shape)         # (2, 12)
print(x.transpose(1, 0, 2).shape)     # (3, 2, 4)

y = np.array([[0.1, 0.7, 0.2],
              [0.5, 0.3, 0.2]])
print(np.argmax(y, axis=1))           # [1 0]

z = np.array([-1.0, 2.0, -3.0])
mask = (z <= 0)
print(mask)                           # [ True False  True]
z[mask] = 0
print(z)                              # [0. 2. 0.]`
    },
    {
      id: 'c2-q10', kind: 'q', type: 'read',
      prompt: '出力はどれ？',
      code: `x = np.arange(24).reshape(2, 3, 4)
print(x.reshape(2, -1).shape, x.transpose(2, 0, 1).shape)`,
      choices: ['(2, 12) (4, 2, 3)', '(2, 12) (3, 4, 2)', '(12, 2) (4, 2, 3)', '(2, 3) (4, 2, 3)'],
      answer: 0,
      explain: `全24要素を (2, -1) にすると -1 は 24÷2=12。<code>transpose(2, 0, 1)</code> は「元の軸2（大きさ4）、軸0（2）、軸1（3）」の順に並べるので (4, 2, 3)。`
    },
    {
      id: 'c2-q11', kind: 'q', type: 'read',
      prompt: '出力はどれ？',
      code: `y = np.array([[0.1, 0.8, 0.1],
              [0.6, 0.3, 0.1],
              [0.2, 0.2, 0.6]])
t = np.array([1, 0, 1])
pred = np.argmax(y, axis=1)
print(np.sum(pred == t) / len(t))`,
      choices: ['0.6666666666666666', '1.0', '0.3333333333333333', '[1 0 2]'],
      answer: 0,
      explain: `予測は各行の最大位置で <code>[1 0 2]</code>。正解 <code>[1 0 1]</code> と比べると <code>pred == t</code> は [True True False]。True は1として数えられるので合計2、2/3 ≈ 0.667 が正解率です。`
    },
    {
      id: 'c2-q12', kind: 'q', type: 'blank',
      prompt: 'ReLUのように、0以下の要素を0にしたい。空欄は？',
      code: `x = np.array([-1.0, 2.0, 0.0, 3.0])
mask = {{?}}
x[mask] = 0
print(x)`,
      choices: ['(x <= 0)', '(x > 0)', 'np.argmax(x)', 'x.shape'],
      answer: 0,
      expect: '[0. 2. 0. 3.]',
      explain: `<code>(x <= 0)</code> は [True False True False] というブール配列。<code>x[mask] = 0</code> で True の位置だけ0になります。このマスクを保存しておき、逆伝播でも同じ位置の勾配を0にするのが ReLU レイヤの実装です。`
    }
  ]
});
