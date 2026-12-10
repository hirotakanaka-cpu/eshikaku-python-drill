// 第5章 順伝播と逆伝播
window.COURSE = window.COURSE || [];
window.COURSE.push({
  id: 'c5',
  title: '順伝播と逆伝播',
  summary: '連鎖律、乗算・ReLU・Sigmoid・Affine・Softmax-with-Lossレイヤ、数値微分による勾配確認。',
  items: [
    {
      id: 'c5-l1', kind: 'lesson', title: '逆伝播の基本形（連鎖律）',
      body: `
<p>レイヤを<b>クラス</b>で作り、<code>forward</code>（順伝播）と <code>backward</code>（逆伝播）の2つのメソッドを持たせるのが定番の書き方です。</p>
<ul>
<li><code>forward(x)</code> … 出力を計算し、<b>逆伝播で必要な値を self に保存</b>しておく</li>
<li><code>backward(dout)</code> … <code>dout</code> は「出力側（上流）から流れてきた勾配」。<br><b>dout × 局所的な微分</b> を計算して入力側へ返す（連鎖律）</li>
<li>乗算 z = x·y なら、∂z/∂x = y なので <code>dx = dout * y</code>、<code>dy = dout * x</code>（<b>相手の値</b>を掛ける）</li>
<li>加算 z = x + y なら、局所的な微分は1なので <code>dout</code> をそのまま流す</li>
</ul>`,
      code: `class MulLayer:
    def __init__(self):
        self.x = None
        self.y = None

    def forward(self, x, y):
        self.x = x          # 逆伝播のために保存
        self.y = y
        return x * y

    def backward(self, dout):
        dx = dout * self.y  # x の勾配には y を掛ける
        dy = dout * self.x  # y の勾配には x を掛ける
        return dx, dy

mul = MulLayer()
print(mul.forward(100, 2))   # 200
print(mul.backward(1))       # (2, 100)`
    },
    {
      id: 'c5-q1', kind: 'q', type: 'read',
      prompt: '（MulLayer は上のレッスンの実装とする）出力はどれ？',
      setup: `class MulLayer:
    def __init__(self):
        self.x = None
        self.y = None
    def forward(self, x, y):
        self.x = x
        self.y = y
        return x * y
    def backward(self, dout):
        return dout * self.y, dout * self.x
`,
      code: `m = MulLayer()
m.forward(3.0, 4.0)
dx, dy = m.backward(2.0)
print(dx, dy)`,
      choices: ['8.0 6.0', '6.0 8.0', '24.0 24.0', '2.0 2.0'],
      answer: 0,
      explain: `dx = dout × y = 2×4 = 8、dy = dout × x = 2×3 = 6。乗算ノードでは<b>入力をひっくり返して</b>掛けるのがポイントです。`
    },
    {
      id: 'c5-q2', kind: 'q', type: 'read',
      prompt: '「りんご2個（1個100円）に消費税1.1倍」の計算グラフ。上流から 1 を流したとき、りんご1個の値段に関する勾配の出力はどれ？',
      setup: `class MulLayer:
    def forward(self, x, y):
        self.x = x
        self.y = y
        return x * y
    def backward(self, dout):
        return dout * self.y, dout * self.x
`,
      code: `apple, num, tax = 100, 2, 1.1
mul_apple = MulLayer()
mul_tax = MulLayer()

price = mul_apple.forward(apple, num)
total = mul_tax.forward(price, tax)

dprice, dtax = mul_tax.backward(1)
dapple, dnum = mul_apple.backward(dprice)
print(round(dapple, 2))`,
      choices: ['2.2', '1.1', '2', '220'],
      answer: 0,
      explain: `逆伝播は<b>出力側から</b>順に。mul_tax で dprice = 1×1.1 = 1.1。次に mul_apple で dapple = 1.1×2 = 2.2。「りんごが1円上がると合計は2.2円上がる」という意味です。`
    },
    {
      id: 'c5-l2', kind: 'lesson', title: 'ReLU レイヤ',
      body: `
<p>ReLU の微分は「x > 0 なら1、x ≤ 0 なら0」なので、逆伝播では <b>順伝播で0にした場所の勾配を0にする</b>だけです。</p>
<ul>
<li>forward で <code>self.mask = (x <= 0)</code> を保存</li>
<li><code>out = x.copy()</code> でコピーしてから <code>out[self.mask] = 0</code>（元の x を書き換えないため）</li>
<li>backward で <code>dout[self.mask] = 0</code> として返す</li>
</ul>`,
      code: `class Relu:
    def __init__(self):
        self.mask = None

    def forward(self, x):
        self.mask = (x <= 0)
        out = x.copy()
        out[self.mask] = 0
        return out

    def backward(self, dout):
        dout[self.mask] = 0
        dx = dout
        return dx

r = Relu()
print(r.forward(np.array([1.0, -2.0, 3.0])))    # [1. 0. 3.]
print(r.backward(np.array([5.0, 5.0, 5.0])))    # [5. 0. 5.]`
    },
    {
      id: 'c5-q3', kind: 'q', type: 'blank',
      prompt: 'ReLU レイヤの順伝播。空欄は？',
      code: `class Relu:
    def forward(self, x):
        self.mask = {{?}}
        out = x.copy()
        out[self.mask] = 0
        return out

r = Relu()
print(r.forward(np.array([[1.0, -0.5], [-2.0, 3.0]])))`,
      choices: ['(x <= 0)', '(x > 0)', 'x * 0', 'np.maximum(0, x)'],
      answer: 0,
      expect: '[[1. 0.]\n [0. 3.]]',
      explain: `0にしたいのは x ≤ 0 の位置なので <code>(x <= 0)</code>。このマスクを <code>self.mask</code> に保存しておくことで、backward で同じ位置の勾配を0にできます。`
    },
    {
      id: 'c5-q4', kind: 'q', type: 'blank',
      prompt: 'ReLU レイヤの逆伝播。空欄は？',
      code: `class Relu:
    def forward(self, x):
        self.mask = (x <= 0)
        out = x.copy()
        out[self.mask] = 0
        return out

    def backward(self, dout):
        dout[self.mask] = {{?}}
        return dout

r = Relu()
r.forward(np.array([2.0, -1.0, 0.5]))
print(r.backward(np.array([1.0, 1.0, 1.0])))`,
      choices: ['0', '1', 'dout', 'self.mask'],
      answer: 0,
      expect: '[1. 0. 1.]',
      explain: `順伝播で x ≤ 0 だった位置は微分が0なので勾配を流しません（0にする）。x > 0 の位置は微分が1なので <code>dout</code> がそのまま流れます。`
    },
    {
      id: 'c5-l3', kind: 'lesson', title: 'Sigmoid レイヤ',
      body: `
<p>シグモイドの微分は y(1 − y)（y は順伝播の出力）なので、<b>順伝播の出力 out を保存</b>しておけば逆伝播が簡単に書けます。</p>
<ul>
<li>forward で <code>self.out = out</code> を保存</li>
<li>backward は <code>dx = dout * (1.0 - self.out) * self.out</code></li>
</ul>
<p>「何を self に保存するか」はレイヤごとに違います。ReLU → mask、Sigmoid → out、Affine → x、が定番です。</p>`,
      code: `class Sigmoid:
    def __init__(self):
        self.out = None

    def forward(self, x):
        out = 1 / (1 + np.exp(-x))
        self.out = out
        return out

    def backward(self, dout):
        dx = dout * (1.0 - self.out) * self.out
        return dx

s = Sigmoid()
print(s.forward(np.array([0.0])))     # [0.5]
print(s.backward(np.array([1.0])))    # [0.25]`
    },
    {
      id: 'c5-q5', kind: 'q', type: 'blank',
      prompt: 'Sigmoid レイヤの逆伝播。空欄は？',
      code: `class Sigmoid:
    def forward(self, x):
        self.out = 1 / (1 + np.exp(-x))
        return self.out

    def backward(self, dout):
        return dout * {{?}}

s = Sigmoid()
s.forward(np.array([0.0, 2.0]))
print(np.round(s.backward(np.array([1.0, 1.0])), 4))`,
      choices: ['self.out * (1.0 - self.out)', '(1.0 - self.out ** 2)', 'self.out', 'np.exp(-self.out)'],
      answer: 0,
      expect: '[0.25  0.105]',
      explain: `σ'(x) = σ(x)(1 − σ(x))。順伝播の出力 <code>self.out</code> を使えば exp を再計算する必要がありません。<code>1 - self.out ** 2</code> は tanh の微分です。`
    },
    {
      id: 'c5-l4', kind: 'lesson', title: 'Affine レイヤ（全結合層）',
      body: `
<p>順伝播 <code>out = np.dot(x, W) + b</code>（x: (N, D)、W: (D, H)、b: (H,)、out: (N, H)）の逆伝播は次の3つです。</p>
<ul>
<li><code>dx = np.dot(dout, W.T)</code> … (N, H)@(H, D) → (N, D) ＝ x と同じ形</li>
<li><code>dW = np.dot(x.T, dout)</code> … (D, N)@(N, H) → (D, H) ＝ W と同じ形</li>
<li><code>db = np.sum(dout, axis=0)</code> … (N, H) → (H,) ＝ b と同じ形</li>
</ul>
<p><b>暗記より「勾配は元の変数と同じ shape になる」から逆算</b>するのがコツ。dW を (D, H) にするには、(D, ?) と (?, H) を掛けるしかない → x.T と dout、と導けます。</p>`,
      code: `class Affine:
    def __init__(self, W, b):
        self.W = W
        self.b = b
        self.x = None
        self.dW = None
        self.db = None

    def forward(self, x):
        self.x = x
        return np.dot(x, self.W) + self.b

    def backward(self, dout):
        dx = np.dot(dout, self.W.T)
        self.dW = np.dot(self.x.T, dout)
        self.db = np.sum(dout, axis=0)
        return dx

layer = Affine(np.ones((3, 4)), np.zeros(4))
out = layer.forward(np.ones((2, 3)))       # N=2, D=3, H=4
dx = layer.backward(np.ones((2, 4)))
print(out.shape, dx.shape, layer.dW.shape, layer.db.shape)
# (2, 4) (2, 3) (3, 4) (4,)`
    },
    {
      id: 'c5-q6', kind: 'q', type: 'blank',
      prompt: 'Affine レイヤの逆伝播で、重みの勾配 dW を求める。空欄は？',
      code: `class Affine:
    def __init__(self, W, b):
        self.W, self.b = W, b

    def forward(self, x):
        self.x = x
        return np.dot(x, self.W) + self.b

    def backward(self, dout):
        dx = np.dot(dout, self.W.T)
        self.dW = {{?}}
        self.db = np.sum(dout, axis=0)
        return dx

layer = Affine(np.ones((3, 4)), np.zeros(4))
layer.forward(np.ones((2, 3)))
layer.backward(np.ones((2, 4)))
print(layer.dW.shape)`,
      choices: ['np.dot(self.x.T, dout)', 'np.dot(dout, self.W.T)', 'np.dot(self.x, dout)', 'np.dot(dout.T, self.x)'],
      answer: 0,
      expect: '(3, 4)',
      explain: `dW は W と同じ (D, H)=(3, 4) にならなければいけません。x は (N, D)=(2, 3)、dout は (N, H)=(2, 4) なので、(3, 2)@(2, 4) となる <code>np.dot(self.x.T, dout)</code> だけが条件を満たします。<code>np.dot(dout.T, self.x)</code> は (4, 3) で転置した形になってしまいます。`
    },
    {
      id: 'c5-q7', kind: 'q', type: 'blank',
      prompt: 'Affine レイヤの逆伝播で、入力側に返す勾配 dx を求める。空欄は？',
      code: `class Affine:
    def __init__(self, W, b):
        self.W, self.b = W, b

    def forward(self, x):
        self.x = x
        return np.dot(x, self.W) + self.b

    def backward(self, dout):
        dx = {{?}}
        self.dW = np.dot(self.x.T, dout)
        self.db = np.sum(dout, axis=0)
        return dx

layer = Affine(np.arange(12.0).reshape(3, 4), np.zeros(4))
layer.forward(np.ones((2, 3)))
print(layer.backward(np.ones((2, 4))))`,
      choices: ['np.dot(dout, self.W.T)', 'np.dot(self.W, dout)', 'np.dot(self.x.T, dout)', 'dout * self.W'],
      answer: 0,
      expect: '[[ 6. 22. 38.]\n [ 6. 22. 38.]]',
      explain: `dx は x と同じ (N, D)=(2, 3)。dout は (2, 4)、W は (3, 4) なので、(2, 4)@(4, 3) となる <code>np.dot(dout, self.W.T)</code> が正解。W の各行の和（0+1+2+3=6 など）が並ぶ結果になります。`
    },
    {
      id: 'c5-q8', kind: 'q', type: 'choice',
      prompt: 'Affine レイヤで x の shape が (32, 784)、W の shape が (784, 100) のとき、backward に渡される dout と、計算される db の shape の組み合わせは？',
      choices: ['dout: (32, 100)、db: (100,)', 'dout: (32, 784)、db: (784,)', 'dout: (784, 100)、db: (32,)', 'dout: (32, 100)、db: (32,)'],
      answer: 0,
      explain: `dout は順伝播の出力と同じ形 (32, 784)@(784, 100) = (32, 100)。db はバイアス b (100,) と同じ形で、<code>np.sum(dout, axis=0)</code> によりバッチ方向（32）をつぶして (100,) になります。`
    },
    {
      id: 'c5-l5', kind: 'lesson', title: 'Softmax-with-Loss レイヤ',
      body: `
<p>出力層の softmax と交差エントロピー誤差をまとめたレイヤです。まとめると逆伝播が非常にシンプルになります。</p>
<ul>
<li>forward: <code>self.y = softmax(x)</code>, <code>self.t = t</code>、損失を返す</li>
<li>backward: <b><code>dx = (self.y - self.t) / batch_size</code></b>（t が one-hot のとき）</li>
<li>「予測 − 正解」がそのまま誤差として前の層に伝わる。損失をバッチ平均しているので、勾配もバッチサイズで割る</li>
</ul>
<p>恒等関数＋二乗和誤差の組み合わせでも、逆伝播は同じく y − t になります（そうなるように損失関数が選ばれている）。</p>`,
      code: `def softmax(x):
    x = x - np.max(x, axis=-1, keepdims=True)
    e = np.exp(x)
    return e / np.sum(e, axis=-1, keepdims=True)

class SoftmaxWithLoss:
    def forward(self, x, t):
        self.t = t
        self.y = softmax(x)
        batch_size = x.shape[0]
        return -np.sum(t * np.log(self.y + 1e-7)) / batch_size

    def backward(self, dout=1):
        batch_size = self.t.shape[0]
        return (self.y - self.t) / batch_size

layer = SoftmaxWithLoss()
x = np.array([[0.0, 0.0], [0.0, 0.0]])
t = np.array([[1, 0], [0, 1]])
print(round(float(layer.forward(x, t)), 4))   # 0.6931
print(layer.backward())                       # [[-0.25  0.25] [ 0.25 -0.25]]`
    },
    {
      id: 'c5-q9', kind: 'q', type: 'blank',
      prompt: 'Softmax-with-Loss レイヤの逆伝播（t は one-hot）。空欄は？',
      setup: `def softmax(x):
    x = x - np.max(x, axis=-1, keepdims=True)
    e = np.exp(x)
    return e / np.sum(e, axis=-1, keepdims=True)
`,
      code: `class SoftmaxWithLoss:
    def forward(self, x, t):
        self.t = t
        self.y = softmax(x)
        return -np.sum(t * np.log(self.y + 1e-7)) / x.shape[0]

    def backward(self, dout=1):
        batch_size = self.t.shape[0]
        dx = ({{?}}) / batch_size
        return dx

layer = SoftmaxWithLoss()
layer.forward(np.array([[0.0, 0.0]]), np.array([[1, 0]]))
print(layer.backward())`,
      choices: ['self.y - self.t', 'self.t - self.y', 'self.y * (1 - self.y)', 'self.y'],
      answer: 0,
      expect: '[[-0.5  0.5]]',
      explain: `softmax＋交差エントロピーの勾配は <b>y − t</b>（予測 − 正解）。正解クラスでは y<1 なので負の勾配となり、勾配降下（W −= lr·dW）でそのスコアが上がる方向に更新されます。符号を逆にすると学習が逆方向に進みます。`
    },
    {
      id: 'c5-l6', kind: 'lesson', title: '数値微分と勾配確認',
      body: `
<p>逆伝播の実装が正しいかは、<b>数値微分</b>で求めた勾配と比べて確認します（勾配確認）。</p>
<ul>
<li>中心差分：f'(x) ≈ (f(x+h) − f(x−h)) / <b>2h</b>（h = 1e-4 程度）</li>
<li>h を小さくしすぎると（1e-50 など）丸め誤差で0になってしまう</li>
<li>多変数のときは、1要素ずつ値をずらして計算し、<b>元の値に戻す</b>のを忘れない</li>
<li>数値微分は遅いので学習には使わず、逆伝播（誤差逆伝播法）の検証に使う</li>
</ul>`,
      code: `def numerical_gradient(f, x):
    h = 1e-4
    grad = np.zeros_like(x)
    for idx in range(x.size):
        tmp = x[idx]
        x[idx] = tmp + h
        fxh1 = f(x)
        x[idx] = tmp - h
        fxh2 = f(x)
        grad[idx] = (fxh1 - fxh2) / (2 * h)
        x[idx] = tmp          # 値を元に戻す
    return grad

f = lambda x: np.sum(x ** 2)   # f(x) = x0^2 + x1^2
print(np.round(numerical_gradient(f, np.array([3.0, 4.0])), 4))   # [6. 8.]`
    },
    {
      id: 'c5-q10', kind: 'q', type: 'blank',
      prompt: '中心差分による数値微分。空欄は？',
      code: `def numerical_gradient(f, x):
    h = 1e-4
    grad = np.zeros_like(x)
    for idx in range(x.size):
        tmp = x[idx]
        x[idx] = tmp + h
        fxh1 = f(x)
        x[idx] = tmp - h
        fxh2 = f(x)
        grad[idx] = (fxh1 - fxh2) / {{?}}
        x[idx] = tmp
    return grad

f = lambda x: np.sum(x ** 2)
print(np.round(numerical_gradient(f, np.array([3.0, 4.0])), 4))`,
      choices: ['(2 * h)', 'h', '(h ** 2)', '2'],
      answer: 0,
      expect: '[6. 8.]',
      explain: `x+h と x−h の差は <b>2h</b> なので 2h で割ります。f(x)=x₀²+x₁² の勾配は (2x₀, 2x₁) = (6, 8) で一致します。h で割ると2倍の値になってしまいます。`
    },
    {
      id: 'c5-q11', kind: 'q', type: 'choice',
      prompt: '上の numerical_gradient で、最後の <code>x[idx] = tmp</code> を消すとどうなる？',
      choices: [
        'x の値が tmp − h のまま残り、次の要素以降の勾配がずれた点で計算されてしまう',
        '何も変わらない（tmp はもう使わないので不要）',
        'grad が全て0になる',
        'h が累積して大きくなり、オーバーフローする'
      ],
      answer: 0,
      explain: `x は配列なので関数の中で書き換えると元の配列が変わります。戻さないと、idx=0 の値が 3−h のまま次の要素の微分を計算することになり、本来の点 x での勾配ではなくなります（さらに呼び出し元の x も書き換わったまま）。`
    },
    {
      id: 'c5-q12', kind: 'q', type: 'read',
      prompt: 'Python の配列の「参照」に関する問題。出力はどれ？',
      code: `x = np.array([1.0, -2.0])
out = x
out[out < 0] = 0
print(x)`,
      choices: ['[1. 0.]', '[ 1. -2.]', '[0. 0.]', 'エラーになる'],
      answer: 0,
      explain: `<code>out = x</code> はコピーではなく<b>同じ配列に別名をつける</b>だけです。out を書き換えると x も変わります。ReLU の forward で <code>out = x.copy()</code> としているのは、入力 x を壊さないためです。`
    }
  ]
});
