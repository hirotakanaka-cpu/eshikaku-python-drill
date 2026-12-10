// 第3章 活性化関数
window.COURSE = window.COURSE || [];
window.COURSE.push({
  id: 'c3',
  title: '活性化関数',
  summary: 'sigmoid・ReLU・Leaky ReLU・tanh・softmax（オーバーフロー対策）とその微分。',
  items: [
    {
      id: 'c3-l1', kind: 'lesson', title: 'シグモイド関数',
      body: `
<p>シグモイド関数 σ(x) = 1 / (1 + exp(−x)) は、任意の値を 0〜1 に押し込める関数です。</p>
<ul>
<li><code>np.exp(x)</code> は<b>配列の要素ごと</b>に exp を計算するので、for文なしで配列全体に適用できる</li>
<li>σ(0) = 0.5、x が大きいと1に、小さいと0に近づく</li>
<li>微分は <b>σ'(x) = σ(x)(1 − σ(x))</b>。順伝播の出力 y を使って <code>y * (1 - y)</code> と書ける</li>
</ul>`,
      code: `def sigmoid(x):
    return 1 / (1 + np.exp(-x))

x = np.array([-2.0, 0.0, 2.0])
y = sigmoid(x)
print(y)             # [0.11920292 0.5        0.88079708]
print(y * (1 - y))   # 微分の値`
    },
    {
      id: 'c3-q1', kind: 'q', type: 'blank',
      prompt: 'シグモイド関数の実装。空欄は？',
      code: `def sigmoid(x):
    return 1 / (1 + {{?}})

print(sigmoid(np.array([0.0, 100.0])))`,
      choices: ['np.exp(-x)', 'np.exp(x)', 'np.log(x)', '-np.exp(x)'],
      answer: 0,
      expect: '[0.5 1. ]',
      explain: `σ(x) = 1/(1+e<sup>−x</sup>)。符号を間違えて <code>np.exp(x)</code> にすると、x が大きいほど0に近づく逆の関数になってしまいます。σ(0)=0.5、σ(100)≈1 を確認しましょう。`
    },
    {
      id: 'c3-q2', kind: 'q', type: 'read',
      prompt: 'シグモイドの出力 y から微分を計算した。出力はどれ？',
      code: `y = np.array([0.5])
print(y * (1 - y))`,
      choices: ['[0.25]', '[0.5]', '[0.]', '[1.]'],
      answer: 0,
      explain: `σ'(x) = σ(x)(1−σ(x)) に y=0.5 を入れて 0.5×0.5 = 0.25。<b>シグモイドの微分の最大値は 0.25</b>（x=0のとき）で、層を重ねると勾配が小さくなっていく「勾配消失」の原因になります。`
    },
    {
      id: 'c3-l2', kind: 'lesson', title: 'ReLU と Leaky ReLU',
      body: `
<p>ReLU は「0以下なら0、正ならそのまま」の関数です。勾配消失が起きにくく、中間層で最もよく使われます。</p>
<ul>
<li><code>np.maximum(0, x)</code> … 要素ごとに 0 と x の大きい方を取る。<b><code>np.max</code> とは別物</b>（np.max は配列の最大値を1つ返す）</li>
<li>微分は x > 0 で1、x ≤ 0 で0</li>
<li>Leaky ReLU は負の領域にも小さな傾き α を持たせる：<code>np.where(x > 0, x, alpha * x)</code></li>
<li><code>np.where(条件, A, B)</code> … 条件が True の位置は A、False の位置は B を選ぶ</li>
</ul>`,
      code: `def relu(x):
    return np.maximum(0, x)

def leaky_relu(x, alpha=0.01):
    return np.where(x > 0, x, alpha * x)

x = np.array([-2.0, 0.0, 3.0])
print(relu(x))         # [0. 0. 3.]
print(leaky_relu(x))   # [-0.02  0.    3.  ]`
    },
    {
      id: 'c3-q3', kind: 'q', type: 'blank',
      prompt: 'ReLU の実装。空欄は？',
      code: `def relu(x):
    return np.{{?}}(0, x)

print(relu(np.array([-1.0, 0.5, 2.0])))`,
      choices: ['maximum', 'max', 'argmax', 'where'],
      answer: 0,
      expect: '[0.  0.5 2. ]',
      explain: `<code>np.maximum(a, b)</code> は要素ごとに大きい方を選びます。<code>np.max(0, x)</code> は「配列0の、軸xについての最大値」という意味になりエラーです。<b>maximum と max の違い</b>は頻出のひっかけです。`
    },
    {
      id: 'c3-q4', kind: 'q', type: 'blank',
      prompt: 'Leaky ReLU（負の領域の傾き alpha）の実装。空欄は？',
      code: `def leaky_relu(x, alpha=0.1):
    return np.where(x > 0, x, {{?}})

print(leaky_relu(np.array([-2.0, 3.0])))`,
      choices: ['alpha * x', '0', 'x', 'alpha'],
      answer: 0,
      expect: '[-0.2  3. ]',
      explain: `<code>np.where(条件, Trueのとき, Falseのとき)</code>。x ≤ 0 の側に <code>alpha * x</code> を返すことで、負の入力でも小さな勾配（alpha）が流れます。<code>0</code> にすると普通の ReLU です。`
    },
    {
      id: 'c3-q5', kind: 'q', type: 'read',
      prompt: '出力はどれ？',
      code: `x = np.array([[-1.0, 2.0], [3.0, -4.0]])
print(np.maximum(0, x).sum(), np.max(x))`,
      choices: ['5.0 3.0', '5.0 2.0', '0.0 3.0', '[2. 3.] 3.0'],
      answer: 0,
      explain: `<code>np.maximum(0, x)</code> は [[0, 2], [3, 0]] で合計 5.0。<code>np.max(x)</code> は配列全体の最大値 3.0 を1つ返します。名前が似ていても役割は全く違います。`
    },
    {
      id: 'c3-l3', kind: 'lesson', title: 'tanh',
      body: `
<p>tanh（双曲線正接）は出力が −1〜1 の関数で、RNN の隠れ状態の計算で必ず出てきます。</p>
<ul>
<li><code>np.tanh(x)</code> で要素ごとに計算できる</li>
<li>微分は <b>1 − tanh²(x)</b>。出力 y を使って <code>1 - y ** 2</code></li>
<li>シグモイドとの関係：tanh(x) = 2σ(2x) − 1</li>
</ul>
<p>微分の形は「シグモイド → <code>y * (1 - y)</code>」「tanh → <code>1 - y ** 2</code>」とセットで覚えましょう。</p>`,
      code: `x = np.array([-1.0, 0.0, 1.0])
y = np.tanh(x)
print(y)            # [-0.76159416  0.          0.76159416]
print(1 - y ** 2)   # 微分: [0.41997434 1.         0.41997434]`
    },
    {
      id: 'c3-q6', kind: 'q', type: 'blank',
      prompt: 'tanh レイヤの逆伝播（<code>self.out</code> は順伝播の出力 tanh(x)）。空欄は？',
      code: `class Tanh:
    def forward(self, x):
        self.out = np.tanh(x)
        return self.out

    def backward(self, dout):
        return dout * {{?}}

layer = Tanh()
layer.forward(np.array([0.0, 1.0]))
print(np.round(layer.backward(np.array([1.0, 1.0])), 3))`,
      choices: ['(1 - self.out ** 2)', 'self.out * (1 - self.out)', '(1 - self.out)', 'self.out ** 2'],
      answer: 0,
      expect: '[1.   0.42]',
      explain: `tanh の微分は 1 − tanh²(x) なので <code>1 - self.out ** 2</code>。<code>self.out * (1 - self.out)</code> はシグモイドの微分です。上流の勾配 <code>dout</code> に局所的な微分を掛けるのが逆伝播の基本形です。`
    },
    {
      id: 'c3-l4', kind: 'lesson', title: 'softmax とオーバーフロー対策',
      body: `
<p>softmax は出力層で使い、スコアを「合計1の確率」に変換します：y<sub>k</sub> = exp(a<sub>k</sub>) / Σ exp(a<sub>i</sub>)</p>
<ul>
<li><code>np.exp</code> は入力が大きいとすぐ inf（オーバーフロー）になる（exp(1000) は計算不能）</li>
<li>そこで<b>各行の最大値を引いてから</b> exp を取る。分子と分母で同じ定数が約分されるので結果は変わらない</li>
<li>バッチ (N, C) に対応するため、最大値と合計は <code>axis=-1</code>（最後の軸）に対して <code>keepdims=True</code> で計算する</li>
</ul>
<p><code>axis=-1</code> は「最後の軸」。2次元なら axis=1 と同じで、1次元の入力にもそのまま使えるので便利です。</p>`,
      code: `def softmax(x):
    x = x - np.max(x, axis=-1, keepdims=True)  # オーバーフロー対策
    e = np.exp(x)
    return e / np.sum(e, axis=-1, keepdims=True)

a = np.array([[1010.0, 1000.0, 990.0],
              [1.0, 2.0, 3.0]])
y = softmax(a)
print(np.round(y, 3))
print(y.sum(axis=1))   # [1. 1.]`
    },
    {
      id: 'c3-q7', kind: 'q', type: 'blank',
      prompt: 'バッチ対応の softmax。オーバーフロー対策として空欄に入るのは？',
      code: `def softmax(x):
    x = x - {{?}}
    e = np.exp(x)
    return e / np.sum(e, axis=-1, keepdims=True)

y = softmax(np.array([[1000.0, 1000.0], [1.0, 3.0]]))
print(np.round(y, 3))`,
      choices: ['np.max(x, axis=-1, keepdims=True)', 'np.max(x)', 'np.sum(x, axis=-1, keepdims=True)', 'np.maximum(0, x)'],
      answer: 0,
      expect: '[[0.5   0.5  ]\n [0.119 0.881]]',
      sameOutputOk: true,
      explain: `<b>データ（行）ごと</b>の最大値を引くのが正しい形です。<code>np.max(x)</code>（全体の最大値）でも数式上は同じ答えになりますが、行ごとに値の大きさが大きく違うと、小さい行が exp で 0 に潰れて 0/0 になる危険があります。行ごとに引けば各行の最大要素が exp(0)=1 になり、分母が必ず1以上になります。`
    },
    {
      id: 'c3-q8', kind: 'q', type: 'choice',
      prompt: 'softmax の実装で、入力から最大値を引く目的として正しいものは？',
      choices: [
        'np.exp の計算でオーバーフロー（inf）が起きるのを防ぐため',
        '出力の合計を1にするため',
        '負の値を0にして勾配消失を防ぐため',
        '学習を速くするため（計算量を減らすため）'
      ],
      answer: 0,
      explain: `exp は値が大きいと inf になり、inf/inf = nan となって計算が壊れます。最大値を引くと最大でも exp(0)=1 なので安全です。分子・分母に同じ exp(−max) が掛かるだけなので、出力は変わりません。合計を1にするのは「合計で割る」処理の役割です。`
    },
    {
      id: 'c3-q9', kind: 'q', type: 'read',
      prompt: '（softmax は上のレッスンの実装とする）出力はどれ？',
      setup: `def softmax(x):
    x = x - np.max(x, axis=-1, keepdims=True)
    e = np.exp(x)
    return e / np.sum(e, axis=-1, keepdims=True)
`,
      code: `y = softmax(np.array([2.0, 2.0, 2.0, 2.0]))
print(y)`,
      choices: ['[0.25 0.25 0.25 0.25]', '[2. 2. 2. 2.]', '[1. 1. 1. 1.]', '[0. 0. 0. 0.]'],
      answer: 0,
      explain: `全部同じ値なら確率も等しく 1/4 ずつ。softmax の出力は<b>大小関係を保ったまま合計1</b>になります。最大値を引くと全要素0、exp(0)=1、1/4=0.25 です。`
    }
  ]
});
