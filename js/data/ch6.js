// 第6章 最適化手法
window.COURSE = window.COURSE || [];
window.COURSE.push({
  id: 'c6',
  title: '最適化手法',
  summary: 'SGD・Momentum・AdaGrad・RMSProp・Adam・荷重減衰（L2正則化）の更新式とコード。',
  items: [
    {
      id: 'c6-l1', kind: 'lesson', title: 'SGD（確率的勾配降下法）',
      body: `
<p>最適化手法は、<code>update(params, grads)</code> メソッドを持つクラスとして書くのが定番です。params と grads は同じキー（'W1', 'b1' …）を持つ辞書です。</p>
<ul>
<li>SGD：W ← W − η ∂L/∂W</li>
<li>コード：<code>params[key] -= self.lr * grads[key]</code>（lr は学習率 η）</li>
<li>勾配の<b>逆方向</b>（坂を下る方向）に進むので <b>マイナス</b></li>
</ul>`,
      code: `class SGD:
    def __init__(self, lr=0.01):
        self.lr = lr

    def update(self, params, grads):
        for key in params.keys():
            params[key] -= self.lr * grads[key]

params = {'W': np.array([1.0, 2.0])}
grads = {'W': np.array([10.0, -10.0])}
SGD(lr=0.1).update(params, grads)
print(params['W'])   # [0. 3.]`
    },
    {
      id: 'c6-q1', kind: 'q', type: 'blank',
      prompt: 'SGD の更新。空欄は？',
      code: `class SGD:
    def __init__(self, lr=0.01):
        self.lr = lr

    def update(self, params, grads):
        for key in params.keys():
            params[key] {{?}} self.lr * grads[key]

params = {'W': np.array([2.0])}
SGD(lr=0.5).update(params, {'W': np.array([1.0])})
print(params['W'])`,
      choices: ['-=', '+=', '=', '*='],
      answer: 0,
      expect: '[1.5]',
      explain: `勾配は「損失が増える方向」なので、その逆に進むため引き算 <code>-=</code>。<code>=</code> にするとパラメータが学習率×勾配で上書きされてしまいます。`
    },
    {
      id: 'c6-l2', kind: 'lesson', title: 'Momentum',
      body: `
<p>Momentum は「速度」v を持たせ、ボールが坂を転がるように勾配を<b>慣性</b>つきで蓄積します。</p>
<ul>
<li>v ← αv − η ∂L/∂W 、 W ← W + v（α は 0.9 など）</li>
<li>v は最初の update で <code>np.zeros_like(val)</code> で初期化（<code>if self.v is None:</code>）</li>
<li>v にすでにマイナスが含まれているので、パラメータ更新は <b><code>+=</code></b> になる点に注意</li>
</ul>`,
      code: `class Momentum:
    def __init__(self, lr=0.01, momentum=0.9):
        self.lr = lr
        self.momentum = momentum
        self.v = None

    def update(self, params, grads):
        if self.v is None:
            self.v = {}
            for key, val in params.items():
                self.v[key] = np.zeros_like(val)
        for key in params.keys():
            self.v[key] = self.momentum * self.v[key] - self.lr * grads[key]
            params[key] += self.v[key]

params = {'W': np.array([0.0])}
opt = Momentum(lr=0.1, momentum=0.9)
for _ in range(2):
    opt.update(params, {'W': np.array([1.0])})
print(np.round(params['W'], 3))   # [-0.29]`
    },
    {
      id: 'c6-q2', kind: 'q', type: 'blank',
      prompt: 'Momentum の速度の更新。空欄は？',
      code: `class Momentum:
    def __init__(self, lr=0.01, momentum=0.9):
        self.lr, self.momentum, self.v = lr, momentum, None

    def update(self, params, grads):
        if self.v is None:
            self.v = {k: np.zeros_like(v) for k, v in params.items()}
        for key in params.keys():
            self.v[key] = self.momentum * self.v[key] {{?}}
            params[key] += self.v[key]

params = {'W': np.array([0.0])}
opt = Momentum(lr=0.1, momentum=0.9)
for _ in range(2):
    opt.update(params, {'W': np.array([1.0])})
print(np.round(params['W'], 3))`,
      choices: ['- self.lr * grads[key]', '+ self.lr * grads[key]', '- grads[key]', '* self.lr'],
      answer: 0,
      expect: '[-0.29]',
      explain: `v ← αv − η·grad。1回目 v = −0.1 → W = −0.1、2回目 v = 0.9×(−0.1) − 0.1 = −0.19 → W = −0.29。同じ向きの勾配が続くと加速していくのが Momentum の特徴です。<code>{k: ... for k, v in ...}</code> は辞書内包表記で、for文で辞書を作るのと同じ意味です。`
    },
    {
      id: 'c6-q3', kind: 'q', type: 'choice',
      prompt: 'Momentum の実装で、パラメータの更新が <code>params[key] -= ...</code> ではなく <code>params[key] += self.v[key]</code> になっている理由は？',
      choices: [
        'v の更新式ですでに「− 学習率×勾配」を加えており、v 自体が下る方向を向いているから',
        '勾配を上る方向に進めたいから',
        'v は常に正の値になるから',
        '学習率が負の値で与えられるから'
      ],
      answer: 0,
      explain: `<code>v = αv − η·grad</code> の時点で符号が反映されているので、W には v を<b>そのまま足す</b>だけです。SGD の <code>-=</code> と混同しやすいポイントです。`
    },
    {
      id: 'c6-l3', kind: 'lesson', title: 'AdaGrad と RMSProp',
      body: `
<p><b>AdaGrad</b> はパラメータごとに学習率を調整します。よく動いた（勾配が大きかった）パラメータほど学習率を小さくします。</p>
<ul>
<li>h ← h + (∂L/∂W)²（要素ごとの二乗。<code>grads[key] * grads[key]</code>）</li>
<li>W ← W − η · grad / (√h + ε)。ε（1e-7）は<b>0除算を防ぐ</b>ため</li>
<li>欠点：h は増える一方なので、学習が進むと更新量がほぼ0になり学習が止まる</li>
</ul>
<p><b>RMSProp</b> は h を「指数移動平均」にして、古い勾配を徐々に忘れます。</p>
<ul>
<li>h ← ρh + (1 − ρ)(∂L/∂W)²（ρ は decay_rate、0.99 など）</li>
<li>W の更新は AdaGrad と同じ形</li>
</ul>`,
      code: `class AdaGrad:
    def __init__(self, lr=0.01):
        self.lr = lr
        self.h = None

    def update(self, params, grads):
        if self.h is None:
            self.h = {k: np.zeros_like(v) for k, v in params.items()}
        for key in params.keys():
            self.h[key] += grads[key] * grads[key]
            params[key] -= self.lr * grads[key] / (np.sqrt(self.h[key]) + 1e-7)

class RMSprop:
    def __init__(self, lr=0.01, decay_rate=0.99):
        self.lr = lr
        self.decay_rate = decay_rate
        self.h = None

    def update(self, params, grads):
        if self.h is None:
            self.h = {k: np.zeros_like(v) for k, v in params.items()}
        for key in params.keys():
            self.h[key] = self.decay_rate * self.h[key] + (1 - self.decay_rate) * grads[key] * grads[key]
            params[key] -= self.lr * grads[key] / (np.sqrt(self.h[key]) + 1e-7)

p = {'W': np.array([1.0, 1.0])}
AdaGrad(lr=0.1).update(p, {'W': np.array([100.0, 0.01])})
print(np.round(p['W'], 4))   # 勾配の大きさに関係なく 0.1 ずつ動く: [0.9 0.9]`
    },
    {
      id: 'c6-q4', kind: 'q', type: 'blank',
      prompt: 'AdaGrad の更新。空欄は？',
      code: `class AdaGrad:
    def __init__(self, lr=0.01):
        self.lr, self.h = lr, None

    def update(self, params, grads):
        if self.h is None:
            self.h = {k: np.zeros_like(v) for k, v in params.items()}
        for key in params.keys():
            self.h[key] += grads[key] * grads[key]
            params[key] -= self.lr * grads[key] / ({{?}} + 1e-7)

p = {'W': np.array([1.0])}
opt = AdaGrad(lr=0.1)
opt.update(p, {'W': np.array([2.0])})
opt.update(p, {'W': np.array([2.0])})
print(np.round(p['W'], 4))`,
      choices: ['np.sqrt(self.h[key])', 'self.h[key]', 'self.h[key] ** 2', 'np.log(self.h[key])'],
      answer: 0,
      expect: '[0.8293]',
      explain: `学習率を √h で割ります。1回目 h=4 → 0.1×2/2 = 0.1、2回目 h=8 → 0.1×2/√8 ≈ 0.0707。同じ勾配でも更新量がだんだん小さくなっていくのが AdaGrad の性質です（ε は0除算防止）。`
    },
    {
      id: 'c6-q5', kind: 'q', type: 'blank',
      prompt: 'RMSProp の h の更新（decay_rate = ρ）。空欄は？',
      code: `decay_rate = 0.9
h = np.array([1.0])
grad = np.array([2.0])
h = decay_rate * h + {{?}} * grad * grad
print(np.round(h, 2))`,
      choices: ['(1 - decay_rate)', 'decay_rate', '1', '(1 + decay_rate)'],
      answer: 0,
      expect: '[1.3]',
      explain: `指数移動平均なので、古い値に ρ、新しい値に (1 − ρ) の重みをつけます。0.9×1 + 0.1×4 = 1.3。係数1にすると AdaGrad のように蓄積が続いてしまいます。`
    },
    {
      id: 'c6-q6', kind: 'q', type: 'choice',
      prompt: 'AdaGrad の欠点と、それを改善した RMSProp の工夫の組み合わせとして正しいものは？',
      choices: [
        '勾配の二乗和 h が増え続け学習率が0に近づく → h を指数移動平均にして過去の勾配を徐々に忘れる',
        '学習率が大きくなりすぎて発散する → 学習率に上限を設ける',
        '速度 v が蓄積して振動する → v を0にリセットする',
        '勾配が負になると更新できない → 勾配の絶対値を使う'
      ],
      answer: 0,
      explain: `AdaGrad の h は加算のみなので単調増加し、学習が進むと更新量 η/√h がほぼ0になって学習が止まります。RMSProp は ρh + (1−ρ)g² で最近の勾配を重視し、この問題を和らげます。`
    },
    {
      id: 'c6-l4', kind: 'lesson', title: 'Adam',
      body: `
<p>Adam は Momentum（1次モーメント m）と RMSProp（2次モーメント v）を組み合わせた手法です。</p>
<ul>
<li>m ← β₁m + (1 − β₁)g（勾配の移動平均）</li>
<li>v ← β₂v + (1 − β₂)g²（勾配の二乗の移動平均）</li>
<li><b>バイアス補正</b>：m̂ = m / (1 − β₁<sup>t</sup>)、v̂ = v / (1 − β₂<sup>t</sup>)（t は更新回数）</li>
<li>W ← W − η m̂ / (√v̂ + ε)</li>
</ul>
<p>m, v は0で初期化するため、学習初期は値が0に偏ります。それを補正するのがバイアス補正です。t が大きくなると β<sup>t</sup> → 0 で補正はほぼ効かなくなります。</p>`,
      code: `class Adam:
    def __init__(self, lr=0.001, beta1=0.9, beta2=0.999):
        self.lr, self.beta1, self.beta2 = lr, beta1, beta2
        self.iter = 0
        self.m = None
        self.v = None

    def update(self, params, grads):
        if self.m is None:
            self.m = {k: np.zeros_like(v) for k, v in params.items()}
            self.v = {k: np.zeros_like(v) for k, v in params.items()}
        self.iter += 1
        for key in params.keys():
            g = grads[key]
            self.m[key] = self.beta1 * self.m[key] + (1 - self.beta1) * g
            self.v[key] = self.beta2 * self.v[key] + (1 - self.beta2) * g * g
            m_hat = self.m[key] / (1 - self.beta1 ** self.iter)
            v_hat = self.v[key] / (1 - self.beta2 ** self.iter)
            params[key] -= self.lr * m_hat / (np.sqrt(v_hat) + 1e-7)

p = {'W': np.array([1.0])}
Adam(lr=0.1).update(p, {'W': np.array([5.0])})
print(np.round(p['W'], 4))   # [0.9]  初回はほぼ lr だけ動く`
    },
    {
      id: 'c6-q7', kind: 'q', type: 'blank',
      prompt: 'Adam の1次モーメントのバイアス補正。空欄は？（<code>it</code> は更新回数。クラス版では <code>self.iter</code>）',
      code: `beta1 = 0.9
m = 0.0
g = 4.0
for it in range(1, 3):
    m = beta1 * m + (1 - beta1) * g
m_hat = m / (1 - {{?}})
print(round(m_hat, 6))`,
      choices: ['beta1 ** it', 'beta1 * it', 'beta1', '(1 - beta1) ** it'],
      answer: 0,
      expect: '4.0',
      explain: `2回更新後の m = 0.1×4 + 0.9×0.4 = 0.76 で、本来の勾配 4 より小さく偏っています。1 − β₁² = 0.19 で割ると 0.76/0.19 = 4.0 となり、偏りが補正されます。<b>べき乗 <code>**</code></b> である点がポイントです。`
    },
    {
      id: 'c6-q8', kind: 'q', type: 'choice',
      prompt: 'Adam の更新で、v（勾配の二乗の移動平均）が果たす役割は？',
      choices: [
        'パラメータごとに勾配の大きさで更新量を正規化し、学習率を適応的に調整する（RMSProp と同じ役割）',
        '勾配の向きを平滑化して慣性を与える（Momentum と同じ役割）',
        '重みが大きくなりすぎないよう罰則を加える',
        '学習率を更新回数に比例して大きくする'
      ],
      answer: 0,
      explain: `Adam では m が Momentum（慣性・向きの平滑化）、v が RMSProp（大きさによる適応的な学習率）の役割を担います。更新式 m̂/√v̂ はその組み合わせです。`
    },
    {
      id: 'c6-l5', kind: 'lesson', title: '荷重減衰（Weight Decay / L2正則化）',
      body: `
<p>過学習を抑えるため、損失に重みの大きさの罰則を加えます：L' = L + ½λ Σ W²</p>
<ul>
<li>損失に加える項：<code>0.5 * weight_decay_lambda * np.sum(W ** 2)</code></li>
<li>微分すると λW なので、勾配に <code>weight_decay_lambda * W</code> を足す</li>
<li>結果として更新のたびに W が少し0に引き寄せられる（「減衰」）</li>
<li>L1正則化（λΣ|W|）の勾配は λ·sign(W)：<code>np.sign(W)</code></li>
</ul>`,
      code: `W = np.array([2.0, -1.0])
dW = np.array([0.0, 0.0])      # 損失そのものの勾配（例として0）
lam = 0.1

loss_reg = 0.5 * lam * np.sum(W ** 2)
dW_total = dW + lam * W
print(loss_reg)       # 0.25
print(dW_total)       # [ 0.2 -0.1]`
    },
    {
      id: 'c6-q9', kind: 'q', type: 'blank',
      prompt: 'L2正則化（荷重減衰）を加えたときの重みの勾配。空欄は？',
      code: `W = np.array([1.0, -2.0])
dW = np.array([0.5, 0.5])
weight_decay_lambda = 0.1
grad_W = dW + {{?}}
print(grad_W)`,
      choices: ['weight_decay_lambda * W', '0.5 * weight_decay_lambda * W ** 2', 'weight_decay_lambda * np.sign(W)', 'weight_decay_lambda'],
      answer: 0,
      expect: '[0.6 0.3]',
      explain: `½λW² を W で微分すると λW。<code>0.5 * λ * W ** 2</code> は損失に足す項そのもので、勾配ではありません。<code>λ * np.sign(W)</code> は L1正則化の勾配です。`
    }
  ]
});
