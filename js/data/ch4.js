// 第4章 損失関数
window.COURSE = window.COURSE || [];
window.COURSE.push({
  id: 'c4',
  title: '損失関数',
  summary: '二乗和誤差・交差エントロピー誤差・バッチ対応・ラベル形式（one-hot／インデックス）。',
  items: [
    {
      id: 'c4-l1', kind: 'lesson', title: '二乗和誤差（MSE）',
      body: `
<p>回帰問題でよく使う損失関数です：E = ½ Σ (y<sub>k</sub> − t<sub>k</sub>)²</p>
<ul>
<li><code>y</code> … ネットワークの出力、<code>t</code> … 正解（教師データ）</li>
<li><code>(y - t) ** 2</code> で要素ごとの二乗、<code>np.sum</code> で合計</li>
<li>½ を付けるのは、微分したとき係数2が消えて <b>∂E/∂y = y − t</b> ときれいになるため</li>
<li>「平均二乗誤差」の場合は <code>np.mean((y - t) ** 2)</code></li>
</ul>`,
      code: `def mean_squared_error(y, t):
    return 0.5 * np.sum((y - t) ** 2)

y = np.array([0.1, 0.6, 0.3])
t = np.array([0.0, 1.0, 0.0])
print(round(float(mean_squared_error(y, t)), 3))   # 0.13`
    },
    {
      id: 'c4-q1', kind: 'q', type: 'blank',
      prompt: '二乗和誤差の実装。空欄は？',
      code: `def mean_squared_error(y, t):
    return 0.5 * np.sum({{?}})

y = np.array([1.0, 2.0])
t = np.array([0.0, 4.0])
print(mean_squared_error(y, t))`,
      choices: ['(y - t) ** 2', '(y - t)', 'np.abs(y - t)', 'y ** 2 - t ** 2'],
      answer: 0,
      expect: '2.5',
      explain: `差 (1, −2) を二乗して (1, 4)、合計5、½ を掛けて 2.5。<code>(y - t)</code> のままだと正負が打ち消し合ってしまいます。<code>np.abs</code> を使うのは平均絶対誤差（MAE）です。`
    },
    {
      id: 'c4-l2', kind: 'lesson', title: '交差エントロピー誤差',
      body: `
<p>分類問題で softmax と組み合わせて使う損失関数です：E = −Σ t<sub>k</sub> log y<sub>k</sub></p>
<ul>
<li>t が one-hot（正解だけ1）なら、<b>正解クラスの確率の −log</b> だけが残る</li>
<li>正解の確率が1に近いほど損失は0に近く、0に近いほど損失は大きくなる</li>
<li><code>np.log(0)</code> は −inf になるので、<b>微小な値 delta（1e-7 など）を足して</b>防ぐ</li>
<li><code>1e-7</code> は 1×10⁻⁷ の書き方</li>
</ul>`,
      code: `def cross_entropy_error(y, t):
    delta = 1e-7
    return -np.sum(t * np.log(y + delta))

t = np.array([0, 1, 0])
y = np.array([0.1, 0.7, 0.2])
print(round(float(cross_entropy_error(y, t)), 3))   # 0.357 (= -log 0.7)`
    },
    {
      id: 'c4-q2', kind: 'q', type: 'blank',
      prompt: '交差エントロピー誤差の実装。空欄は？',
      code: `def cross_entropy_error(y, t):
    delta = 1e-7
    return -np.sum(t * {{?}})

t = np.array([0, 0, 1])
y = np.array([0.0, 0.5, 0.5])
print(round(float(cross_entropy_error(y, t)), 4))`,
      choices: ['np.log(y + delta)', 'np.log(y) + delta', 'np.log(t + delta)', 'np.exp(y + delta)'],
      answer: 0,
      expect: '0.6931',
      explain: `delta は <b>log の中</b>に足して log(0) を防ぎます。<code>np.log(y) + delta</code> では y=0 のとき −inf のままです。正解は3番目なので −log(0.5) ≈ 0.6931。この例のように y に 0 が含まれると、<code>np.log(y) + delta</code> 版は 0×(−inf)=nan となり答えが壊れます。`
    },
    {
      id: 'c4-q3', kind: 'q', type: 'read',
      prompt: '（cross_entropy_error は上の実装とする）出力はどれ？',
      setup: `def cross_entropy_error(y, t):
    delta = 1e-7
    return -np.sum(t * np.log(y + delta))
`,
      code: `t = np.array([0, 1, 0])
y = np.array([0.1, 0.7, 0.2])
print(round(float(cross_entropy_error(y, t)), 3))`,
      choices: ['0.357', '0.7', '1.204', '0.155'],
      answer: 0,
      explain: `one-hot の t を掛けると正解クラス（2番目）だけが残り、−log(0.7) ≈ 0.357。<code>np.log</code> は自然対数（底 e）です。1.204 は −log(0.3)、0.155 は常用対数の −log₁₀(0.7)。`
    },
    {
      id: 'c4-q4', kind: 'q', type: 'choice',
      prompt: '交差エントロピー誤差の実装で <code>np.log(y + delta)</code> と微小な delta を足す理由は？',
      choices: [
        'y が 0 のとき log(0) = −inf となり計算できなくなるのを防ぐため',
        '過学習を防ぐ正則化のため',
        '出力の合計を1にするため',
        '勾配を大きくして学習を速めるため'
      ],
      answer: 0,
      explain: `log(0) は −∞ で、その後の計算が inf や nan になって壊れてしまいます。ごく小さい値を足して log(0) を避けるだけで、損失の値自体にはほとんど影響しません。`
    },
    {
      id: 'c4-l3', kind: 'lesson', title: 'バッチ対応とラベル形式',
      body: `
<p>実際は N 個のデータをまとめて（ミニバッチで）処理し、<b>損失はバッチサイズで割って平均</b>します。</p>
<ul>
<li>t が <b>one-hot</b>（shape (N, C)）: <code>-np.sum(t * np.log(y + 1e-7)) / batch_size</code></li>
<li>t が <b>ラベル番号</b>（shape (N,)、例 [2, 0, 1]）: 正解クラスの確率だけを取り出す<br><code>y[np.arange(batch_size), t]</code></li>
<li><code>y[[0, 1, 2], [2, 0, 1]]</code> のように<b>行番号の配列と列番号の配列</b>を渡すと、(0,2), (1,0), (2,1) の要素を取り出せる（ファンシーインデックス）</li>
<li>1件だけのデータ（1次元）が来たら <code>y.reshape(1, y.size)</code> で (1, C) にそろえる</li>
<li>one-hot をラベル番号に直すには <code>t.argmax(axis=1)</code></li>
</ul>`,
      code: `def cross_entropy_error(y, t):
    if y.ndim == 1:                    # 1件だけなら (1, C) に
        t = t.reshape(1, t.size)
        y = y.reshape(1, y.size)
    if t.size == y.size:               # one-hot ならラベル番号に変換
        t = t.argmax(axis=1)
    batch_size = y.shape[0]
    return -np.sum(np.log(y[np.arange(batch_size), t] + 1e-7)) / batch_size

y = np.array([[0.1, 0.6, 0.3],
              [0.8, 0.1, 0.1]])
print(round(float(cross_entropy_error(y, np.array([1, 0]))), 4))
print(round(float(cross_entropy_error(y, np.array([[0, 1, 0], [1, 0, 0]]))), 4))`
    },
    {
      id: 'c4-q5', kind: 'q', type: 'read',
      prompt: '出力はどれ？',
      code: `y = np.array([[0.1, 0.6, 0.3],
              [0.8, 0.1, 0.1],
              [0.2, 0.2, 0.6]])
t = np.array([1, 0, 2])
print(y[np.arange(3), t])`,
      choices: ['[0.6 0.8 0.6]', '[0.1 0.8 0.3]', '[[0.1 0.6 0.3]\n [0.8 0.1 0.1]\n [0.2 0.2 0.6]]', '[0.6 0.1 0.6]'],
      answer: 0,
      explain: `<code>np.arange(3)</code> は [0 1 2]。(0行,1列)=0.6、(1行,0列)=0.8、(2行,2列)=0.6 が取り出されます。<b>各データの正解クラスの確率</b>だけを集める定番テクニックです。`
    },
    {
      id: 'c4-q6', kind: 'q', type: 'blank',
      prompt: 'ラベル番号形式の t に対する、バッチ平均の交差エントロピー誤差。空欄は？',
      code: `def cross_entropy_error(y, t):
    batch_size = y.shape[0]
    return -np.sum(np.log(y[np.arange(batch_size), t] + 1e-7)) / {{?}}

y = np.array([[0.5, 0.5], [0.9, 0.1], [0.2, 0.8]])
t = np.array([0, 0, 1])
print(round(float(cross_entropy_error(y, t)), 4))`,
      choices: ['batch_size', 'y.size', 'y.ndim', '1'],
      answer: 0,
      expect: '0.3406',
      explain: `損失は<b>データ1件あたりの平均</b>にするため、バッチサイズ N で割ります。こうすると N を変えても損失や勾配の大きさがそろい、学習率を調整しやすくなります。<code>y.size</code> は N×C なので割りすぎです。`
    },
    {
      id: 'c4-q7', kind: 'q', type: 'blank',
      prompt: 'one-hot 表現の正解 t をラベル番号に変換したい。空欄は？',
      code: `t = np.array([[0, 0, 1],
              [1, 0, 0],
              [0, 1, 0]])
labels = t.{{?}}
print(labels)`,
      choices: ['argmax(axis=1)', 'argmax(axis=0)', 'max(axis=1)', 'sum(axis=1)'],
      answer: 0,
      expect: '[2 0 1]',
      explain: `各行（各データ）で1が立っている<b>位置</b>がラベル番号なので、<code>argmax(axis=1)</code>。<code>max</code> は位置ではなく値（全部1）を返してしまいます。axis=0 だと列ごとに調べてしまいます。`
    }
  ]
});
