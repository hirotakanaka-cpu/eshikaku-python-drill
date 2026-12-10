// 第8章 RNN・正則化・その他の頻出コード
window.COURSE = window.COURSE || [];
window.COURSE.push({
  id: 'c8',
  title: 'RNN・正則化・その他',
  summary: 'RNN／LSTM・勾配クリッピング・Dropout・Batch Normalization・重みの初期値・Attention。',
  items: [
    {
      id: 'c8-l1', kind: 'lesson', title: 'RNN の順伝播',
      body: `
<p>RNN は「前の時刻の隠れ状態 h<sub>t−1</sub>」と「今の入力 x<sub>t</sub>」から新しい隠れ状態を作ります。</p>
<p style="text-align:center"><b>h<sub>t</sub> = tanh(h<sub>t−1</sub>W<sub>h</sub> + x<sub>t</sub>W<sub>x</sub> + b)</b></p>
<ul>
<li>x: (N, D)、Wx: (D, H)、h_prev: (N, H)、Wh: (H, H)、b: (H,) → h_next: (N, H)</li>
<li>逆伝播用に x, h_prev, h_next を保存する</li>
<li>系列全体は <code>for t in range(T):</code> で時刻ごとに同じ重みを使って繰り返す</li>
</ul>`,
      code: `class RNN:
    def __init__(self, Wx, Wh, b):
        self.params = [Wx, Wh, b]
        self.cache = None

    def forward(self, x, h_prev):
        Wx, Wh, b = self.params
        t = np.dot(h_prev, Wh) + np.dot(x, Wx) + b
        h_next = np.tanh(t)
        self.cache = (x, h_prev, h_next)
        return h_next

N, D, H = 2, 3, 4
rnn = RNN(np.random.randn(D, H), np.random.randn(H, H), np.zeros(H))
h = np.zeros((N, H))
for t in range(5):                       # 5時刻ぶん繰り返す
    h = rnn.forward(np.random.randn(N, D), h)
print(h.shape)   # (2, 4)`
    },
    {
      id: 'c8-q1', kind: 'q', type: 'blank',
      prompt: 'RNN の順伝播。空欄は？',
      code: `def rnn_forward(x, h_prev, Wx, Wh, b):
    t = np.dot(h_prev, Wh) + np.dot(x, Wx) + b
    return {{?}}

x = np.array([[1.0]])
h_prev = np.array([[0.5]])
h = rnn_forward(x, h_prev, np.array([[2.0]]), np.array([[-2.0]]), np.array([0.0]))
print(np.round(h, 3))`,
      choices: ['np.tanh(t)', 'np.maximum(0, t)', 'np.exp(t)', 't'],
      answer: 0,
      expect: '[[0.762]]',
      explain: `RNN の隠れ状態の活性化は tanh が定番です。t = 0.5×(−2) + 1×2 + 0 = 1、tanh(1) ≈ 0.762。値が −1〜1 に収まるので、時刻をまたいで状態が発散しにくくなります。`
    },
    {
      id: 'c8-q2', kind: 'q', type: 'choice',
      prompt: 'RNN で x の shape が (N, D)=(32, 100)、隠れ状態の次元 H=64 のとき、Wx と Wh の shape の組み合わせは？',
      choices: ['Wx: (100, 64)、Wh: (64, 64)', 'Wx: (64, 100)、Wh: (64, 64)', 'Wx: (100, 64)、Wh: (32, 64)', 'Wx: (32, 64)、Wh: (64, 100)'],
      answer: 0,
      explain: `np.dot(x, Wx) が (32, 64) になるには Wx は (100, 64)。np.dot(h_prev, Wh) で (32, 64)→(32, 64) なので Wh は (64, 64) の正方行列です。バッチサイズ N は重みの形には現れません。`
    },
    {
      id: 'c8-l2', kind: 'lesson', title: 'RNN の逆伝播',
      body: `
<p>tanh の微分は 1 − h² なので、まず tanh の手前の勾配 dt を求め、あとは Affine と同じ形で各勾配を計算します。</p>
<ul>
<li><code>dt = dh_next * (1 - h_next ** 2)</code></li>
<li><code>db = np.sum(dt, axis=0)</code></li>
<li><code>dWh = np.dot(h_prev.T, dt)</code>、<code>dh_prev = np.dot(dt, Wh.T)</code></li>
<li><code>dWx = np.dot(x.T, dt)</code>、<code>dx = np.dot(dt, Wx.T)</code></li>
</ul>
<p>時刻をさかのぼるたびに Wh.T が何度も掛かるため、勾配が爆発・消失しやすいのが RNN の弱点です（→ 勾配クリッピング、LSTM）。</p>`,
      code: `def rnn_backward(dh_next, x, h_prev, h_next, Wx, Wh):
    dt = dh_next * (1 - h_next ** 2)
    db = np.sum(dt, axis=0)
    dWh = np.dot(h_prev.T, dt)
    dh_prev = np.dot(dt, Wh.T)
    dWx = np.dot(x.T, dt)
    dx = np.dot(dt, Wx.T)
    return dx, dh_prev, dWx, dWh, db

N, D, H = 2, 3, 4
x, h_prev = np.random.randn(N, D), np.random.randn(N, H)
Wx, Wh = np.random.randn(D, H), np.random.randn(H, H)
h_next = np.tanh(np.dot(h_prev, Wh) + np.dot(x, Wx))
grads = rnn_backward(np.ones((N, H)), x, h_prev, h_next, Wx, Wh)
print([g.shape for g in grads])   # [(2, 3), (2, 4), (3, 4), (4, 4), (4,)]`
    },
    {
      id: 'c8-q3', kind: 'q', type: 'blank',
      prompt: 'RNN の逆伝播で、tanh を通過した後の勾配。空欄は？',
      code: `h_next = np.array([[0.0, 0.5, -0.5]])
dh_next = np.array([[1.0, 1.0, 2.0]])
dt = dh_next * {{?}}
print(dt)`,
      choices: ['(1 - h_next ** 2)', 'h_next * (1 - h_next)', '(1 - h_next)', 'h_next'],
      answer: 0,
      expect: '[[1.   0.75 1.5 ]]',
      explain: `tanh の微分は 1 − tanh² で、順伝播の出力 h_next を使って書けます。(1−0, 1−0.25, 1−0.25)×(1, 1, 2) = (1, 0.75, 1.5)。<code>h_next * (1 - h_next)</code> はシグモイドの微分です。`
    },
    {
      id: 'c8-l3', kind: 'lesson', title: 'LSTM のゲート',
      body: `
<p>LSTM は記憶セル c と3つのゲート（忘却 f・入力 i・出力 o）、新しい記憶の候補 g を持ちます。</p>
<ul>
<li>4つ分の Affine をまとめて計算：<code>A = np.dot(x, Wx) + np.dot(h_prev, Wh) + b</code> … (N, 4H)</li>
<li>スライスで4つに分ける：<code>f = A[:, :H]</code>、<code>g = A[:, H:2*H]</code>、<code>i = A[:, 2*H:3*H]</code>、<code>o = A[:, 3*H:]</code>（並び順は実装による）</li>
<li>f, i, o は <b>sigmoid</b>（0〜1 の「どれだけ通すか」）、g は <b>tanh</b></li>
<li><b>c_next = f * c_prev + g * i</b>（古い記憶を f で忘れ、新しい記憶 g を i の割合で追加）</li>
<li><b>h_next = o * np.tanh(c_next)</b></li>
</ul>
<p>c の経路は要素ごとの積と和だけなので、勾配が消えにくくなります。</p>`,
      code: `def sigmoid(x):
    return 1 / (1 + np.exp(-x))

def lstm_forward(x, h_prev, c_prev, Wx, Wh, b):
    H = h_prev.shape[1]
    A = np.dot(x, Wx) + np.dot(h_prev, Wh) + b
    f = sigmoid(A[:, :H])
    g = np.tanh(A[:, H:2*H])
    i = sigmoid(A[:, 2*H:3*H])
    o = sigmoid(A[:, 3*H:])
    c_next = f * c_prev + g * i
    h_next = o * np.tanh(c_next)
    return h_next, c_next

N, D, H = 2, 3, 5
h, c = lstm_forward(np.random.randn(N, D), np.zeros((N, H)), np.zeros((N, H)),
                    np.random.randn(D, 4 * H), np.random.randn(H, 4 * H), np.zeros(4 * H))
print(h.shape, c.shape)   # (2, 5) (2, 5)`
    },
    {
      id: 'c8-q4', kind: 'q', type: 'blank',
      prompt: 'LSTM の記憶セルの更新。空欄は？（f: 忘却ゲート、i: 入力ゲート、o: 出力ゲート、g: 新しい記憶）',
      code: `c_prev = np.array([[2.0, 2.0]])
f = np.array([[0.5, 1.0]])
i = np.array([[1.0, 0.0]])
o = np.array([[1.0, 1.0]])
g = np.array([[0.4, 0.9]])
c_next = f * c_prev + {{?}}
print(c_next)`,
      choices: ['g * i', 'g * o', 'g * f', 'i + g'],
      answer: 0,
      expect: '[[1.4 2. ]]',
      explain: `c_next = f⊙c_prev + g⊙i。1列目：古い記憶 2 を半分忘れて 1、新しい記憶 0.4 を入力ゲート1で全部加えて 1.4。2列目：忘却ゲート1で記憶を保持、入力ゲート0で新情報は入らず 2.0。出力ゲート o は h_next の計算で使います。`
    },
    {
      id: 'c8-q5', kind: 'q', type: 'read',
      prompt: 'LSTM で (N, 4H) の配列をゲートごとに分けるスライス。出力はどれ？',
      code: `H = 3
A = np.arange(24).reshape(2, 4 * H)
print(A[:, H:2*H])`,
      choices: ['[[ 3  4  5]\n [15 16 17]]', '[[ 0  1  2]\n [12 13 14]]', '[[3 4 5]]', '[[ 6  7  8]\n [18 19 20]]'],
      answer: 0,
      explain: `A は (2, 12)。<code>A[:, 3:6]</code> は「全ての行の、列3〜5」なので各行から3つずつ取り出されます。行は <code>:</code> で全部残るので shape は (2, 3)。`
    },
    {
      id: 'c8-l4', kind: 'lesson', title: '勾配クリッピング',
      body: `
<p>勾配爆発を防ぐため、全パラメータの勾配の <b>L2ノルム</b>（二乗和の平方根）が閾値を超えたら、全体を縮小します。</p>
<ul>
<li><code>total_norm = np.sqrt(sum(np.sum(g ** 2) for g in grads))</code></li>
<li><code>rate = max_norm / (total_norm + 1e-6)</code></li>
<li><code>if rate < 1:</code> のときだけ（＝ノルムが max_norm を超えたときだけ）全勾配に rate を掛ける</li>
<li>勾配の<b>向きは変えずに大きさだけ</b>を max_norm に抑える</li>
</ul>
<p><code>sum(... for g in grads)</code> はジェネレータ式で、「grads の各 g について計算した値を合計」という意味です。</p>`,
      code: `def clip_grads(grads, max_norm):
    total_norm = np.sqrt(sum(np.sum(g ** 2) for g in grads))
    rate = max_norm / (total_norm + 1e-6)
    if rate < 1:
        for g in grads:
            g *= rate

grads = [np.array([3.0, 4.0])]     # ノルム 5
clip_grads(grads, max_norm=1.0)
print(np.round(grads[0], 3))        # [0.6 0.8]  ノルム 1 に縮小`
    },
    {
      id: 'c8-q6', kind: 'q', type: 'blank',
      prompt: '勾配クリッピング。空欄は？',
      code: `def clip_grads(grads, max_norm):
    total_norm = np.sqrt(sum(np.sum(g ** 2) for g in grads))
    rate = max_norm / (total_norm + 1e-6)
    if rate {{?}} 1:
        for g in grads:
            g *= rate

grads = [np.array([6.0]), np.array([8.0])]   # 全体のノルム 10
clip_grads(grads, max_norm=5.0)
print(np.round(grads[0], 3), np.round(grads[1], 3))`,
      choices: ['<', '>', '==', '>='],
      answer: 0,
      expect: '[3.] [4.]',
      explain: `rate = 5/10 = 0.5 < 1、つまりノルムが閾値を超えているので全勾配を0.5倍します。ノルムは複数パラメータ<b>全体</b>で計算する点もポイント（√(36+64) = 10）。<code>g *= rate</code> は配列をその場で書き換えるので、リスト内の勾配が直接変わります。`
    },
    {
      id: 'c8-l5', kind: 'lesson', title: 'Dropout',
      body: `
<p>Dropout は学習時にニューロンをランダムに消去して過学習を防ぎます。</p>
<ul>
<li>学習時：<code>self.mask = np.random.rand(*x.shape) > self.dropout_ratio</code> で残すニューロンを決め、<code>x * self.mask</code></li>
<li>テスト時：全ニューロンを使うが、出力の期待値を学習時とそろえるため <code>x * (1.0 - self.dropout_ratio)</code></li>
<li>逆伝播：<code>dout * self.mask</code>（消したニューロンには勾配を流さない。ReLU と同じ考え方）</li>
<li><code>np.random.rand(*x.shape)</code> は 0〜1 の一様乱数。<code>*</code> で shape のタプルを展開して渡す</li>
</ul>
<p>実装によっては学習時に <code>/ (1 - ratio)</code> で割っておき、テスト時は何もしない方式（inverted dropout）もあります。</p>`,
      code: `class Dropout:
    def __init__(self, dropout_ratio=0.5):
        self.dropout_ratio = dropout_ratio
        self.mask = None

    def forward(self, x, train_flg=True):
        if train_flg:
            self.mask = np.random.rand(*x.shape) > self.dropout_ratio
            return x * self.mask
        else:
            return x * (1.0 - self.dropout_ratio)

    def backward(self, dout):
        return dout * self.mask

d = Dropout(0.5)
x = np.ones((2, 4))
print(d.forward(x))                   # 半分くらいが0
print(d.forward(x, train_flg=False))  # 全部 0.5`
    },
    {
      id: 'c8-q7', kind: 'q', type: 'blank',
      prompt: 'Dropout（学習時に出力をスケールしない方式）のテスト時の出力。空欄は？',
      code: `class Dropout:
    def __init__(self, dropout_ratio=0.5):
        self.dropout_ratio = dropout_ratio

    def forward(self, x, train_flg=True):
        if train_flg:
            self.mask = np.random.rand(*x.shape) > self.dropout_ratio
            return x * self.mask
        else:
            return x * {{?}}

d = Dropout(dropout_ratio=0.2)
print(d.forward(np.array([10.0, 20.0]), train_flg=False))`,
      choices: ['(1.0 - self.dropout_ratio)', 'self.dropout_ratio', 'self.mask', '1.0'],
      answer: 0,
      expect: '[ 8. 16.]',
      explain: `学習時は平均して (1 − ratio) の割合のニューロンしか残らないので、テスト時は出力を (1 − ratio) 倍して期待値をそろえます。ratio=0.2 なら 0.8 倍。<code>self.mask</code> はテスト時には作られていません。`
    },
    {
      id: 'c8-q8', kind: 'q', type: 'choice',
      prompt: '<code>np.random.rand(*x.shape) > self.dropout_ratio</code> で作られる mask の説明として正しいものは？',
      choices: [
        'x と同じ形の True/False 配列で、各要素が約 (1 − dropout_ratio) の確率で True（残す）になる',
        'x と同じ形の配列で、各要素は dropout_ratio 倍された値になる',
        '消去するニューロンの番号（インデックス）のリスト',
        '長さ dropout_ratio のランダムな配列'
      ],
      answer: 0,
      explain: `rand は 0〜1 の一様乱数なので、ratio を超える確率は 1 − ratio。比較の結果は bool 配列で、<code>x * mask</code> とすると True は1、False は0として掛け算されます。`
    },
    {
      id: 'c8-l6', kind: 'lesson', title: 'Batch Normalization',
      body: `
<p>ミニバッチごとに、各特徴量を平均0・分散1に正規化してから、学習可能なパラメータ γ（スケール）・β（シフト）で調整します。</p>
<ul>
<li><code>mu = x.mean(axis=0)</code> … <b>バッチ方向</b>の平均（特徴量ごと）</li>
<li><code>xc = x - mu</code>、<code>var = np.mean(xc ** 2, axis=0)</code></li>
<li><code>std = np.sqrt(var + 10e-7)</code>（0除算防止の小さな値を<b>ルートの中</b>に足す）</li>
<li><code>xn = xc / std</code>、<code>out = gamma * xn + beta</code></li>
<li>テスト時は学習中に記録した移動平均（running_mean, running_var）を使う</li>
</ul>`,
      code: `def batchnorm_forward(x, gamma, beta, eps=1e-7):
    mu = x.mean(axis=0)
    xc = x - mu
    var = np.mean(xc ** 2, axis=0)
    std = np.sqrt(var + eps)
    xn = xc / std
    return gamma * xn + beta

x = np.array([[1.0, 10.0],
              [3.0, 30.0]])
print(batchnorm_forward(x, gamma=1.0, beta=0.0))
# [[-1. -1.]
#  [ 1.  1.]]`
    },
    {
      id: 'c8-q9', kind: 'q', type: 'blank',
      prompt: 'Batch Normalization の順伝播で分散を求める。空欄は？',
      code: `x = np.array([[1.0, 2.0], [3.0, 6.0], [5.0, 10.0]])
mu = x.mean(axis=0)
xc = x - mu
var = np.mean({{?}}, axis=0)
xn = xc / np.sqrt(var + 1e-7)
print(np.round(xn.mean(axis=0), 6) + 0.0, np.round(xn.std(axis=0), 3))`,
      choices: ['xc ** 2', 'xc', 'x ** 2', 'np.sqrt(xc)'],
      answer: 0,
      expect: '[0. 0.] [1. 1.]',
      explain: `分散は「平均との差の二乗」の平均。<code>xc</code> だけの平均は常に0です。正しく計算すると、正規化後の各特徴量は平均0・標準偏差1になります（<code>+ 0.0</code> は −0. の表示を避けるための小技）。`
    },
    {
      id: 'c8-q10', kind: 'q', type: 'choice',
      prompt: 'x の shape が (N, D) のとき、Batch Normalization の平均 <code>mu</code> と、Layer Normalization の平均の取り方の組み合わせとして正しいものは？',
      choices: [
        'BN: x.mean(axis=0) で shape (D,)、LN: x.mean(axis=1, keepdims=True) で shape (N, 1)',
        'BN: x.mean(axis=1) で shape (N,)、LN: x.mean(axis=0) で shape (D,)',
        'BN も LN も x.mean() で全体の平均',
        'BN: x.mean(axis=0) で shape (N,)、LN: x.mean(axis=1) で shape (D,)'
      ],
      answer: 0,
      explain: `BN は<b>バッチ方向</b>（データをまたいで特徴量ごと）に正規化するので axis=0。LN は<b>データ1件ごと</b>に特徴量をまたいで正規化するので axis=1。LN はバッチサイズに依存しないため、RNN や Transformer でよく使われます。`
    },
    {
      id: 'c8-l7', kind: 'lesson', title: '重みの初期値',
      body: `
<p>重みの初期値は、層を通過しても出力の分布（分散）が偏らないように選びます。前の層のノード数を n とすると：</p>
<ul>
<li><b>Xavier の初期値</b>（sigmoid, tanh 向け）：標準偏差 √(1/n) → <code>np.random.randn(n, m) * np.sqrt(1.0 / n)</code></li>
<li><b>He の初期値</b>（ReLU 向け）：標準偏差 √(2/n) → <code>np.random.randn(n, m) * np.sqrt(2.0 / n)</code></li>
<li>ReLU は負の領域が0になり半分の情報が消えるので、Xavier の2倍の分散にする</li>
<li>全て0（同じ値）で初期化すると、全ニューロンが同じ更新をされて学習が進まない</li>
</ul>`,
      code: `n_in, n_out = 100, 50
W_xavier = np.random.randn(n_in, n_out) * np.sqrt(1.0 / n_in)
W_he     = np.random.randn(n_in, n_out) * np.sqrt(2.0 / n_in)
print(round(float(W_xavier.std()), 2), round(float(W_he.std()), 2))   # 約0.1 と 約0.14`
    },
    {
      id: 'c8-q11', kind: 'q', type: 'blank',
      prompt: '活性化関数に ReLU を使う層の重みを He の初期値で初期化する。空欄は？',
      code: `n_in, n_out = 50, 100
W = np.random.randn(n_in, n_out) * {{?}}
print(round(float(W.std()), 1))`,
      choices: ['np.sqrt(2.0 / n_in)', 'np.sqrt(1.0 / n_in)', '0.01', 'np.sqrt(n_in / 2.0)'],
      answer: 0,
      expect: '0.2',
      explain: `He の初期値は標準偏差 √(2/n)（n は前の層のノード数）。n=50 なら √0.04 = 0.2。<code>np.sqrt(1.0 / n_in)</code> は Xavier の初期値です。`
    },
    {
      id: 'c8-l8', kind: 'lesson', title: 'Attention（Scaled Dot-Product）',
      body: `
<p>Transformer の中心となる計算です：<b>Attention(Q, K, V) = softmax(QKᵀ / √d<sub>k</sub>) V</b></p>
<ul>
<li>Q: (Tq, d<sub>k</sub>)、K: (Tk, d<sub>k</sub>)、V: (Tk, d<sub>v</sub>)</li>
<li><code>scores = np.dot(Q, K.T) / np.sqrt(d_k)</code> … (Tq, Tk)。各クエリと各キーの類似度</li>
<li>√d<sub>k</sub> で割るのは、次元が大きいと内積の値が大きくなり、softmax が極端（勾配がほぼ0）になるのを防ぐため</li>
<li><code>weights = softmax(scores)</code>（キー方向＝最後の軸で正規化） → <code>np.dot(weights, V)</code> … (Tq, d<sub>v</sub>)</li>
</ul>`,
      code: `def softmax(x):
    x = x - np.max(x, axis=-1, keepdims=True)
    e = np.exp(x)
    return e / np.sum(e, axis=-1, keepdims=True)

def attention(Q, K, V):
    d_k = Q.shape[-1]
    scores = np.dot(Q, K.T) / np.sqrt(d_k)
    weights = softmax(scores)
    return np.dot(weights, V), weights

Q = np.random.randn(2, 8)   # クエリ2個
K = np.random.randn(5, 8)   # キー5個
V = np.random.randn(5, 4)
out, w = attention(Q, K, V)
print(out.shape, w.shape)   # (2, 4) (2, 5)
print(w.sum(axis=1))        # [1. 1.]`
    },
    {
      id: 'c8-q12', kind: 'q', type: 'blank',
      prompt: 'Scaled Dot-Product Attention のスコア計算。空欄は？',
      code: `Q = np.ones((3, 16))
K = np.ones((4, 16))
d_k = Q.shape[-1]
scores = np.dot(Q, K.T) / {{?}}
print(scores.shape, scores[0, 0])`,
      choices: ['np.sqrt(d_k)', 'd_k', 'np.sqrt(K.shape[0])', '2'],
      answer: 0,
      expect: '(3, 4) 4.0',
      explain: `内積の値は次元 d<sub>k</sub> に比例して大きくなりやすいので、<b>√d<sub>k</sub></b> で割ってスケールを整えます。ここでは内積 16 を √16 = 4 で割って 4.0。scores は (クエリ数, キー数) = (3, 4) です。`
    },
    {
      id: 'c8-q13', kind: 'q', type: 'read',
      prompt: 'Attention の重み行列 weights の shape が (2, 5)、V の shape が (5, 4) のとき、出力の shape は？',
      code: `weights = np.full((2, 5), 0.2)
V = np.ones((5, 4))
print(np.dot(weights, V).shape)`,
      choices: ['(2, 4)', '(5, 4)', '(2, 5)', '(4, 2)'],
      answer: 0,
      explain: `(2, 5)@(5, 4) → (2, 4)。各クエリについて、5個の値ベクトル V を重み付き平均したものが出力になります。<code>np.full(shape, 値)</code> は指定した値で埋めた配列を作る関数です。`
    }
  ]
});
