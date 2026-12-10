// 第9章 総合演習：ニューラルネットを組み立てる
window.COURSE = window.COURSE || [];
window.COURSE.push({
  id: 'c9',
  title: '総合：ネットワークと学習ループ',
  summary: 'レイヤを OrderedDict で並べた2層ネット、勾配の収集、ミニバッチ学習ループ、エポック。',
  items: [
    {
      id: 'c9-l1', kind: 'lesson', title: 'レイヤを並べてネットワークにする',
      body: `
<p>これまでのレイヤを組み合わせると、ニューラルネットワーク全体を作れます。</p>
<ul>
<li><code>from collections import OrderedDict</code> … <b>追加した順番を覚える辞書</b>（Python 3.7以降は普通の dict も順番を保つ）</li>
<li>予測：<code>for layer in self.layers.values(): x = layer.forward(x)</code> で前から順に</li>
<li>逆伝播：<code>layers = list(self.layers.values())</code> → <code>layers.reverse()</code> で<b>後ろから</b>順に backward</li>
<li>各 Affine の <code>dW</code>, <code>db</code> を集めて grads 辞書にし、最適化手法の update に渡す</li>
</ul>`,
      setup: `class Relu:
    def forward(self, x):
        self.mask = (x <= 0)
        out = x.copy()
        out[self.mask] = 0
        return out
    def backward(self, dout):
        dout[self.mask] = 0
        return dout

class Affine:
    def __init__(self, W, b):
        self.W, self.b = W, b
    def forward(self, x):
        self.x = x
        return np.dot(x, self.W) + self.b
    def backward(self, dout):
        self.dW = np.dot(self.x.T, dout)
        self.db = np.sum(dout, axis=0)
        return np.dot(dout, self.W.T)

def softmax(x):
    x = x - np.max(x, axis=-1, keepdims=True)
    e = np.exp(x)
    return e / np.sum(e, axis=-1, keepdims=True)

class SoftmaxWithLoss:
    def forward(self, x, t):
        self.t = t
        self.y = softmax(x)
        return -np.sum(t * np.log(self.y + 1e-7)) / x.shape[0]
    def backward(self, dout=1):
        return (self.y - self.t) / self.t.shape[0]
`,
      code: `from collections import OrderedDict

class TwoLayerNet:
    def __init__(self, input_size, hidden_size, output_size):
        self.params = {}
        self.params['W1'] = np.random.randn(input_size, hidden_size) * 0.01
        self.params['b1'] = np.zeros(hidden_size)
        self.params['W2'] = np.random.randn(hidden_size, output_size) * 0.01
        self.params['b2'] = np.zeros(output_size)

        self.layers = OrderedDict()
        self.layers['Affine1'] = Affine(self.params['W1'], self.params['b1'])
        self.layers['Relu1'] = Relu()
        self.layers['Affine2'] = Affine(self.params['W2'], self.params['b2'])
        self.last_layer = SoftmaxWithLoss()

    def predict(self, x):
        for layer in self.layers.values():
            x = layer.forward(x)
        return x

    def loss(self, x, t):
        return self.last_layer.forward(self.predict(x), t)

    def gradient(self, x, t):
        self.loss(x, t)                       # 順伝播
        dout = self.last_layer.backward(1)    # 逆伝播
        layers = list(self.layers.values())
        layers.reverse()
        for layer in layers:
            dout = layer.backward(dout)
        grads = {}
        grads['W1'] = self.layers['Affine1'].dW
        grads['b1'] = self.layers['Affine1'].db
        grads['W2'] = self.layers['Affine2'].dW
        grads['b2'] = self.layers['Affine2'].db
        return grads

net = TwoLayerNet(4, 5, 3)
x = np.random.randn(2, 4)
t = np.array([[1, 0, 0], [0, 0, 1]])
grads = net.gradient(x, t)
print({k: v.shape for k, v in grads.items()})`
    },
    {
      id: 'c9-q1', kind: 'q', type: 'blank',
      prompt: 'ネットワークの予測（順伝播）。空欄は？',
      code: `class Double:
    def forward(self, x):
        return 2 * x

class AddOne:
    def forward(self, x):
        return x + 1

layers = {'double': Double(), 'add': AddOne()}

x = 3
for layer in layers.{{?}}:
    x = layer.forward(x)
print(x)`,
      choices: ['values()', 'keys()', 'items()', 'reverse()'],
      answer: 0,
      expect: '7',
      explain: `必要なのはレイヤのオブジェクト（値）なので <code>values()</code>。<code>keys()</code> だと文字列 'double' が出てきて <code>.forward</code> を呼べません。順番通りに 3×2=6 → 6+1=7 となります。`
    },
    {
      id: 'c9-q2', kind: 'q', type: 'blank',
      prompt: '逆伝播では、レイヤを逆順に処理する。空欄は？',
      code: `class Log:
    def __init__(self, name):
        self.name = name
    def backward(self, dout):
        print(self.name)
        return dout

layer_dict = {'Affine1': Log('A1'), 'Relu1': Log('R1'), 'Affine2': Log('A2')}
layers = list(layer_dict.values())
layers.{{?}}
for layer in layers:
    layer.backward(1)`,
      choices: ['reverse()', 'sort()', 'pop()', 'copy()'],
      answer: 0,
      expect: 'A2\nR1\nA1',
      explain: `<code>list.reverse()</code> はリストをその場で逆順にします（戻り値は None なので <code>layers = layers.reverse()</code> と書くのは誤り）。逆伝播は出力層側から入力層側へ進むので、A2 → R1 → A1 の順になります。`
    },
    {
      id: 'c9-q3', kind: 'q', type: 'read',
      prompt: '<code>list.reverse()</code> の戻り値に関する問題。出力はどれ？',
      code: `a = [1, 2, 3]
b = a.reverse()
print(a, b)`,
      choices: ['[3, 2, 1] None', '[1, 2, 3] [3, 2, 1]', '[3, 2, 1] [3, 2, 1]', 'エラーになる'],
      answer: 0,
      explain: `<code>reverse()</code> はリスト自体を書き換え、戻り値は <code>None</code> です。逆順の<b>新しい</b>リストが欲しいときは <code>a[::-1]</code> や <code>list(reversed(a))</code> を使います。`
    },
    {
      id: 'c9-q4', kind: 'q', type: 'choice',
      prompt: 'TwoLayerNet で <code>Affine(self.params[\'W1\'], ...)</code> のようにレイヤに params の配列を渡している。optimizer.update(net.params, grads) で <code>params[key] -= lr * grads[key]</code> を実行すると、レイヤの W はどうなる？',
      choices: [
        '同じ配列を参照しているので、レイヤ内の W も一緒に更新される',
        'レイヤには配列のコピーが渡されているので、レイヤの W は更新されない',
        'エラーになる',
        'params と W の平均値になる'
      ],
      answer: 0,
      explain: `NumPy 配列を渡すとコピーではなく<b>同じ配列への参照</b>が渡されます。<code>-=</code> は配列をその場で書き換える演算なので、レイヤの W も同時に更新されます。（<code>params[key] = params[key] - ...</code> と書くと新しい配列が作られ、レイヤ側は更新されなくなる点に注意）`
    },
    {
      id: 'c9-q5', kind: 'q', type: 'read',
      prompt: '参照と <code>-=</code> の動きを確認しよう。出力はどれ？',
      code: `params = {'W': np.array([1.0, 1.0])}
layer_W = params['W']
params['W'] -= 0.5
print(layer_W)
params['W'] = params['W'] - 0.5
print(layer_W)`,
      choices: ['[0.5 0.5]\n[0.5 0.5]', '[1. 1.]\n[1. 1.]', '[0.5 0.5]\n[0. 0.]', '[1. 1.]\n[0.5 0.5]'],
      answer: 0,
      explain: `1回目の <code>-=</code> は同じ配列をその場で書き換えるので layer_W も 0.5 になります。2回目の <code>params['W'] = params['W'] - 0.5</code> は<b>新しい配列</b>を作って params['W'] に入れ直すだけなので、layer_W は 0.5 のまま変わりません。`
    },
    {
      id: 'c9-l2', kind: 'lesson', title: 'ミニバッチ学習のループ',
      body: `
<p>学習は「ミニバッチを取り出す → 勾配を求める → パラメータを更新」の繰り返しです。</p>
<ul>
<li><code>batch_mask = np.random.choice(train_size, batch_size)</code> … 0〜train_size−1 からランダムに batch_size 個の番号を選ぶ</li>
<li><code>x_batch = x_train[batch_mask]</code> … 番号の配列で行を取り出す</li>
<li><b>エポック</b>：訓練データを全部使い切る単位。1エポック ＝ train_size / batch_size 回の更新</li>
<li><code>if i % iter_per_epoch == 0:</code> で1エポックごとに精度を記録</li>
</ul>`,
      code: `train_size = 1000
batch_size = 100
iters_num = 500
x_train = np.random.randn(train_size, 4)

iter_per_epoch = max(train_size // batch_size, 1)
print(iter_per_epoch)                         # 10

for i in range(iters_num):
    batch_mask = np.random.choice(train_size, batch_size)
    x_batch = x_train[batch_mask]
    # grads = net.gradient(x_batch, t_batch)
    # optimizer.update(net.params, grads)
    if i % iter_per_epoch == 0:
        pass  # ここで訓練・テスト精度を記録する

print(x_batch.shape)                          # (100, 4)
print(iters_num // iter_per_epoch, 'epochs')  # 50 epochs`
    },
    {
      id: 'c9-q6', kind: 'q', type: 'blank',
      prompt: '訓練データからミニバッチをランダムに取り出す。空欄は？',
      code: `train_size, batch_size = 60000, 100
x_train = np.zeros((train_size, 784))
batch_mask = np.random.choice({{?}})
x_batch = x_train[batch_mask]
print(x_batch.shape)`,
      choices: ['train_size, batch_size', 'batch_size, train_size', 'x_train, batch_size', 'train_size'],
      answer: 0,
      expect: '(100, 784)',
      explain: `<code>np.random.choice(a, size)</code> は 0〜a−1 から size 個の番号を選びます。「全体の数 60000 から 100 個」なので (train_size, batch_size)。逆にすると 0〜99 から 60000 個を選ぶことになり、形が合いません。`
    },
    {
      id: 'c9-q7', kind: 'q', type: 'read',
      prompt: '訓練データ 60000 件、バッチサイズ 200、更新回数 6000 回。出力はどれ？',
      code: `train_size, batch_size, iters_num = 60000, 200, 6000
iter_per_epoch = max(train_size // batch_size, 1)
print(iter_per_epoch, iters_num // iter_per_epoch)`,
      choices: ['300 20', '200 30', '300 30', '30 200'],
      answer: 0,
      explain: `1エポック ＝ 全データを一通り使う回数 ＝ 60000 / 200 = 300 回の更新。6000 回更新すると 6000 / 300 = 20 エポックです。`
    },
    {
      id: 'c9-q8', kind: 'q', type: 'blank',
      prompt: '訓練データ全体での正解率（t は one-hot）。空欄は？',
      code: `y = np.array([[0.1, 0.9], [0.8, 0.2], [0.3, 0.7], [0.6, 0.4]])
t = np.array([[0, 1], [1, 0], [1, 0], [1, 0]])
y_label = np.argmax(y, axis=1)
t_label = np.argmax(t, axis=1)
accuracy = {{?}}
print(accuracy)`,
      choices: ['np.sum(y_label == t_label) / y.shape[0]', 'np.sum(y == t) / y.shape[0]', 'np.sum(y_label == t_label) / y.size', 'np.mean(y - t)'],
      answer: 0,
      expect: '0.75',
      explain: `予測ラベル [1 0 1 0] と正解ラベル [1 0 0 0] を比べて一致は3件、データ数 4 で割って 0.75。<code>y.size</code> は全要素数 8 なので割りすぎ。<code>y == t</code> は確率と0/1を比べているので意味がありません。`
    }
  ]
});
