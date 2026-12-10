// 第1章 Pythonの基本
// 問題データの書き方は README.md の「問題データの形式」を参照
window.COURSE = window.COURSE || [];
window.COURSE.push({
  id: 'c1',
  title: 'Pythonの基本',
  summary: '演算子・リスト・for文・辞書・関数・クラス。E資格のコードを読むための最低限の文法。',
  items: [
    {
      id: 'c1-l1', kind: 'lesson', title: '変数と演算子',
      body: `
<p>Pythonでは型を宣言せずに <code>x = 3</code> のように代入するだけで変数が作れます。</p>
<p>E資格のコードでよく出る演算子は次の通りです。</p>
<ul>
<li><code>/</code> … 普通の割り算。結果は必ず小数（float）になる（<code>7 / 2</code> → <code>3.5</code>）</li>
<li><code>//</code> … 切り捨て割り算（<code>7 // 2</code> → <code>3</code>）。<b>CNNの出力サイズ計算</b>で必ず出てくる</li>
<li><code>%</code> … 割り算の余り（<code>7 % 2</code> → <code>1</code>）</li>
<li><code>**</code> … べき乗（<code>2 ** 3</code> → <code>8</code>）。二乗誤差の <code>(y - t) ** 2</code> など</li>
<li><code>+=</code>, <code>-=</code> … 「自分自身に足す/引く」。パラメータ更新 <code>W -= lr * dW</code> で頻出</li>
</ul>`,
      code: `x = 7
print(x / 2)    # 3.5
print(x // 2)   # 3
print(x % 2)    # 1
print(2 ** 3)   # 8

W = 1.0
lr = 0.1
dW = 2.0
W -= lr * dW    # W = W - lr * dW と同じ
print(W)        # 0.8`
    },
    {
      id: 'c1-q1', kind: 'q', type: 'read',
      prompt: '次のコードを実行したときの出力はどれ？',
      code: `a = 17 // 5
b = 17 % 5
print(a, b)`,
      choices: ['3 2', '3.4 2', '3 0.4', '2 3'],
      answer: 0,
      explain: `<code>//</code> は切り捨て割り算なので 17÷5=3.4 → <code>3</code>。<code>%</code> は余りなので <code>2</code>。<code>print</code> にカンマ区切りで複数渡すと、スペース区切りで表示されます。`
    },
    {
      id: 'c1-q2', kind: 'q', type: 'read',
      prompt: '出力はどれ？',
      code: `print(2 ** 3, 10 / 4)`,
      choices: ['8 2.5', '6 2', '8 2', '9 2.5'],
      answer: 0,
      explain: `<code>**</code> はべき乗で 2³=8。<code>/</code> は割り切れなくても小数を返すので <code>2.5</code>（切り捨てたい場合は <code>//</code>）。`
    },
    {
      id: 'c1-l2', kind: 'lesson', title: 'リストとスライス',
      body: `
<p>リストは <code>[ ]</code> で作る「順番つきの入れ物」です。番号（インデックス）は <b>0から</b> 始まります。</p>
<ul>
<li><code>a[0]</code> … 先頭、<code>a[-1]</code> … 最後（マイナスは後ろから数える）</li>
<li><code>a[1:4]</code> … 1番目から <b>4番目の手前まで</b>（1,2,3）。終わりは含まない</li>
<li><code>a[:3]</code> … 先頭から3個、<code>a[-2:]</code> … 最後の2個</li>
<li><code>a[::-1]</code> … 逆順</li>
<li><code>len(a)</code> … 要素数</li>
</ul>
<p>このスライスの書き方は、NumPy配列でもそのまま使えます（畳み込みの窓の切り出し <code>x[i:i+fh, j:j+fw]</code> など）。</p>`,
      code: `a = [0, 1, 2, 3, 4, 5]
print(a[0], a[-1])   # 0 5
print(a[1:4])        # [1, 2, 3]
print(a[:3])         # [0, 1, 2]
print(a[::-1])       # [5, 4, 3, 2, 1, 0]
print(len(a))        # 6`
    },
    {
      id: 'c1-q3', kind: 'q', type: 'read',
      prompt: '出力はどれ？',
      code: `a = [10, 20, 30, 40, 50, 60]
print(a[1:4], a[-2:])`,
      choices: ['[20, 30, 40] [50, 60]', '[10, 20, 30, 40] [60]', '[20, 30, 40, 50] [50, 60]', '[20, 30] [60]'],
      answer: 0,
      explain: `<code>a[1:4]</code> はインデックス1,2,3（終わりの4は含まない）→ <code>[20, 30, 40]</code>。<code>a[-2:]</code> は後ろから2番目から最後まで → <code>[50, 60]</code>。`
    },
    {
      id: 'c1-q4', kind: 'q', type: 'blank',
      prompt: 'リスト <code>layers</code> を<b>逆順</b>に取り出したい（逆伝播では層を後ろから処理する）。空欄に入るのは？',
      code: `layers = ['Affine1', 'Relu1', 'Affine2']
for name in layers{{?}}:
    print(name)`,
      choices: ['[::-1]', '[-1]', '[1:]', '[:-1]'],
      answer: 0,
      expect: 'Affine2\nRelu1\nAffine1',
      explain: `<code>[::-1]</code> は「ステップ -1」で全体をなめる＝逆順のリストを作ります。<code>[-1]</code> は最後の1要素（文字列）だけなので、文字を1文字ずつ回してしまいます。逆伝播のコードでは <code>layers.reverse()</code> と書くこともあります。`
    },
    {
      id: 'c1-l3', kind: 'lesson', title: 'for文・range・enumerate・zip',
      body: `
<p>for文は「入れ物から1個ずつ取り出して繰り返す」構文です。<b>インデント（字下げ）</b>された部分が繰り返されます。</p>
<ul>
<li><code>range(3)</code> … 0, 1, 2（3は含まない）。<code>range(1, 4)</code> → 1, 2, 3</li>
<li><code>enumerate(a)</code> … (番号, 要素) の組で取り出す</li>
<li><code>zip(a, b)</code> … 2つの入れ物から同時に1個ずつ取り出す</li>
</ul>
<p>RNNの「時刻 t ごとのループ」<code>for t in range(T):</code> や、CNNの「出力の各位置のループ」で頻出です。</p>`,
      code: `for i in range(3):
    print(i)            # 0, 1, 2 と順に表示

names = ['W1', 'W2']
for i, name in enumerate(names):
    print(i, name)      # 0 W1 / 1 W2

for a, b in zip([1, 2], [10, 20]):
    print(a * b)        # 10 / 40`
    },
    {
      id: 'c1-q5', kind: 'q', type: 'read',
      prompt: '出力はどれ？',
      code: `total = 0
for i in range(1, 5):
    total += i
print(total)`,
      choices: ['10', '15', '6', '4'],
      answer: 0,
      explain: `<code>range(1, 5)</code> は 1, 2, 3, 4（5は含まない）。合計は 1+2+3+4 = <code>10</code>。終わりの値を含まないのは、スライスと同じルールです。`
    },
    {
      id: 'c1-q6', kind: 'q', type: 'read',
      prompt: '出力はどれ？',
      code: `for i, (a, b) in enumerate(zip([1, 2], [10, 20])):
    print(i, a * b)`,
      choices: ['0 10\n1 40', '1 10\n2 40', '0 11\n1 22', '0 10\n1 20'],
      answer: 0,
      explain: `<code>zip</code> で (1,10), (2,20) の組が作られ、<code>enumerate</code> で 0, 1 の番号がつきます。1回目 0 と 1×10=10、2回目 1 と 2×20=40。`
    },
    {
      id: 'c1-l4', kind: 'lesson', title: '辞書（dict）',
      body: `
<p>辞書は「キー → 値」の対応表です。E資格のコードではパラメータや勾配を辞書で管理するのが定番です。</p>
<ul>
<li><code>params['W1']</code> … キー <code>'W1'</code> の値を取り出す／代入する</li>
<li><code>params.keys()</code> … キーの一覧、<code>params.values()</code> … 値の一覧</li>
<li><code>params.items()</code> … (キー, 値) の組の一覧</li>
<li><code>for key in params:</code> と書くとキーが1つずつ取り出される</li>
</ul>
<p>最適化手法（SGD, Adamなど）の <code>update(params, grads)</code> は「同じキーで params と grads を対応させて更新する」形になっています。</p>`,
      code: `params = {'W1': 1.0, 'b1': 0.5}
grads  = {'W1': 0.2, 'b1': 0.1}
lr = 0.1
for key in params.keys():
    params[key] -= lr * grads[key]
print(params)   # {'W1': 0.98, 'b1': 0.49}`
    },
    {
      id: 'c1-q7', kind: 'q', type: 'blank',
      prompt: 'SGDの更新。空欄に入るのは？（<code>key</code> には <code>\'W\'</code>, <code>\'b\'</code> が入ってほしい）',
      code: `params = {'W': 2.0, 'b': 1.0}
grads = {'W': 1.0, 'b': 1.0}
lr = 0.5
for key in params.{{?}}:
    params[key] -= lr * grads[key]
print(params)`,
      choices: ['keys()', 'values()', 'shape', 'len()'],
      answer: 0,
      expect: `{'W': 1.5, 'b': 0.5}`,
      explain: `<code>keys()</code> でキー名 <code>'W'</code>, <code>'b'</code> を取り出し、それで <code>params</code> と <code>grads</code> の両方を引きます。<code>values()</code> だと値（2.0など）が出てきてしまい、<code>grads[2.0]</code> はエラーになります。`
    },
    {
      id: 'c1-l5', kind: 'lesson', title: '関数（def）と複数の戻り値',
      body: `
<p><code>def 関数名(引数):</code> で関数を定義し、<code>return</code> で値を返します。</p>
<ul>
<li><code>return a, b</code> のようにカンマで並べると<b>複数の値</b>（タプル）を返せる</li>
<li>受け取る側は <code>x, y = f()</code> のように並べて受け取る（アンパック）</li>
<li><code>def f(x, lr=0.01):</code> のように書くと、省略時の値（デフォルト引数）を決められる</li>
</ul>
<p>乗算レイヤの逆伝播 <code>dx, dy = layer.backward(dout)</code> のように、勾配を2つ返す場面でよく使います。</p>`,
      code: `def mul_backward(x, y, dout):
    dx = dout * y
    dy = dout * x
    return dx, dy

dx, dy = mul_backward(3.0, 4.0, 1.0)
print(dx, dy)   # 4.0 3.0`
    },
    {
      id: 'c1-q8', kind: 'q', type: 'read',
      prompt: '出力はどれ？',
      code: `def stats(x):
    return min(x), max(x)

lo, hi = stats([3, 1, 4, 1, 5])
print(hi - lo)`,
      choices: ['4', '5', '1', '(1, 5)'],
      answer: 0,
      explain: `<code>return min(x), max(x)</code> は (1, 5) というタプルを返し、<code>lo = 1</code>, <code>hi = 5</code> に分けて代入されます。5 - 1 = <code>4</code>。`
    },
    {
      id: 'c1-l6', kind: 'lesson', title: 'クラス（class）と self',
      body: `
<p>E資格のコードは、レイヤや最適化手法を<b>クラス</b>で書くのが基本です。クラスは「データ（変数）と処理（メソッド）をひとまとめにした設計図」です。</p>
<ul>
<li><code>__init__(self, ...)</code> … インスタンスを作ったときに最初に1回呼ばれる（初期化）</li>
<li><code>self</code> … 「そのインスタンス自身」。メソッドの第1引数に必ず書く</li>
<li><code>self.x = x</code> … インスタンスに値を<b>保存</b>する。forward で保存して backward で使う、が定番</li>
<li><code>layer = Affine(W, b)</code> でインスタンスを作り、<code>layer.forward(x)</code> で呼ぶ（呼ぶときは self を渡さない）</li>
</ul>`,
      code: `class Scale:
    def __init__(self, a):
        self.a = a          # 係数を保存
        self.x = None       # forward の入力を後で保存する

    def forward(self, x):
        self.x = x
        return self.a * x

    def backward(self, dout):
        return dout * self.a

layer = Scale(3.0)
print(layer.forward(2.0))   # 6.0
print(layer.backward(1.0))  # 3.0`
    },
    {
      id: 'c1-q9', kind: 'q', type: 'blank',
      prompt: 'クラスの初期化メソッド。空欄に入るのは？',
      code: `class Affine:
    def __init__({{?}}, W, b):
        self.W = W
        self.b = b

layer = Affine(2.0, 1.0)
print(layer.W, layer.b)`,
      choices: ['self', 'this', 'cls', 'init'],
      answer: 0,
      expect: '2.0 1.0',
      explain: `Pythonのメソッドは第1引数で「自分自身」を受け取り、慣例として <code>self</code> と書きます。呼び出すときの <code>Affine(2.0, 1.0)</code> では self は自動で渡されるので、W=2.0, b=1.0 になります。（<code>this</code> はJava等の書き方）`
    },
    {
      id: 'c1-q10', kind: 'q', type: 'read',
      prompt: '出力はどれ？',
      code: `class Counter:
    def __init__(self):
        self.n = 0

    def add(self, k=1):
        self.n += k
        return self.n

c = Counter()
c.add()
c.add(3)
print(c.n)`,
      choices: ['4', '3', '1', '0'],
      answer: 0,
      explain: `<code>c.add()</code> は k を省略したのでデフォルトの 1 が足され n=1。次に <code>c.add(3)</code> で n=4。<code>self.n</code> はインスタンスに保存されているので、呼び出しをまたいで値が残ります。`
    },
    {
      id: 'c1-q11', kind: 'q', type: 'read',
      prompt: '<code>*</code> を使った引数の展開。出力はどれ？',
      code: `def area(h, w):
    return h * w

shape = (3, 4)
print(area(*shape))`,
      choices: ['12', '(3, 4)', '7', 'エラーになる'],
      answer: 0,
      explain: `関数呼び出しで <code>*shape</code> と書くと、タプル (3, 4) が展開されて <code>area(3, 4)</code> と同じになります。Dropoutの <code>np.random.rand(*x.shape)</code> はこの書き方です（rand は形状をタプルではなくバラバラの引数で受け取るため）。`
    }
  ]
});
