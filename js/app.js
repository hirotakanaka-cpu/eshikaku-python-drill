/* E資格 Pythonコードドリル
 * 依存ライブラリなし。進捗は localStorage に保存する。
 * 画面は URL の # 以降で切り替える（例: #/c/c3/4 = 第3章の5項目目）。
 */
(function () {
  'use strict';

  var COURSE = window.COURSE || [];
  var STORE_KEY = 'eshikaku-py-drill-v1';
  var BLANK = '{{?}}';
  var app = document.getElementById('app');

  // ---------- データの索引 ----------
  var byId = {};
  var allQuestions = [];
  COURSE.forEach(function (ch, ci) {
    ch.items.forEach(function (it, idx) {
      byId[it.id] = { ch: ch, ci: ci, idx: idx, item: it };
      if (it.kind === 'q') allQuestions.push(it.id);
    });
  });

  // ---------- 保存 ----------
  var storageOk = true;
  var state = load();

  function defaults() {
    return { v: 1, done: {}, ans: {}, last: null, font: 13, wrap: false, queue: null, daily: {}, exam: {} };
  }
  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaults();
      var s = JSON.parse(raw);
      var d = defaults();
      for (var k in d) if (!(k in s)) s[k] = d[k];
      return s;
    } catch (e) {
      storageOk = false;
      return defaults();
    }
  }
  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
      storageOk = true;
    } catch (e) {
      storageOk = false;
    }
  }

  // ---------- ユーティリティ ----------
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pct(a, b) { return b ? Math.round((a / b) * 100) : 0; }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function applyFont() {
    document.documentElement.style.setProperty('--code-size', state.font + 'px');
    document.body.classList.toggle('wrap-code', !!state.wrap);
  }
  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 1800);
  }

  // 画面上の textarea の中身をコピーする（リンクで別画面を開く直前でも間に合うよう、同期の方法を先に試す）
  function copyFrom(ta) {
    ta.focus(); ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { /* 下の方法へ */ }
    if (ok) { toast('コピーしました'); return; }
    var fail = function () { toast('文章を長押ししてコピーしてください'); };
    if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(function () { toast('コピーしました'); }, fail); else fail();
  }

  // ---------- もっと詳しく知りたい（質問文を作って Claude を開く） ----------
  // 公開ページに API キーは置けないので、ここから直接は送らない。送信は本人が Claude の画面で行う
  var ASKS = ['もっとやさしい言葉で説明して', '計算を1つずつ、省略せずに見せて', '身近な例で説明して', '似た問題を1問出して'];
  function plain(html) {
    var d = document.createElement('div');
    d.innerHTML = html;
    return d.textContent;
  }
  // 段落・箇条書き・表の区切りを改行と空白に直してから、文字だけにする
  function plainBlocks(html) {
    return plain(html.replace(/<br\s*\/?>|<\/(p|li|tr|h3|pre)>/g, '\n').replace(/<\/t[hd]>/g, '　')).trim();
  }
  function askHtml() {
    return '<details class="ask"><summary>もっと詳しく知りたい</summary><p class="small">知りたいことを選ぶか、下に書いてください（両方でもかまいません）。</p><div class="jump">' +
      ASKS.map(function (a, i) { return '<button class="btn" data-ask="' + i + '" aria-pressed="false">' + a + '</button>'; }).join('') + '</div>' +
      '<textarea class="ask-free" rows="2" placeholder="例：なぜ x の値を使わないの？" aria-label="自由に書く質問"></textarea>' +
      '<a class="btn primary block" data-act="ask" target="_blank" rel="noopener">質問をコピーしてClaudeを開く ↗</a>' +
      '<p class="small">Claudeの入力欄が空なら、貼り付けて送信してください。</p>' +
      '<details><summary class="small">送る文章を見る</summary><textarea class="copy-text" readonly aria-label="送る文章"></textarea></details></details>';
  }
  // q: { from, text, code, choices（表示順）, pick, answer（表示順での番号）, explain }
  function bindAsk(root, q) {
    var box = root.querySelector('.ask'), free = box.querySelector('.ask-free'), ta = box.querySelector('.copy-text'), link = box.querySelector('[data-act="ask"]');
    function update() {
      var wants = [];
      box.querySelectorAll('[data-ask].on').forEach(function (b) { wants.push(ASKS[+b.dataset.ask]); });
      if (free.value.trim()) wants.push(free.value.trim());
      if (!wants.length) wants.push('この問題をもっと詳しく説明して');
      ta.value = 'E資格の勉強中です。次の問題について教えてください。\n\n【知りたいこと】\n' + wants.map(function (w) { return '・' + w; }).join('\n') +
        '\n\n【問題】' + q.from + '\n' + q.text + (q.code ? '\n\n' + q.code.split(BLANK).join('［空欄］') : '') + '\n\n' +
        q.choices.map(function (c, i) { return 'ABCD'.charAt(i) + '. ' + c; }).join('\n') +
        '\n\n私の答え：' + 'ABCD'.charAt(q.pick) + '　正解：' + 'ABCD'.charAt(q.answer) +
        '\n\n【アプリの解説】\n' + q.explain + '\n\n専門用語の意味と、問題が何を聞いているかから、かみくだいて説明してください。';
      link.href = 'https://claude.ai/new?q=' + encodeURIComponent(ta.value);
    }
    box.querySelectorAll('[data-ask]').forEach(function (b) {
      b.onclick = function () { b.setAttribute('aria-pressed', b.classList.toggle('on')); update(); };
    });
    free.oninput = update;
    link.onclick = function () {
      ta.parentNode.open = true; // 閉じたままだと選択・コピーできない
      copyFrom(ta);
    };
    update();
  }

  // ---------- Python の簡易シンタックスハイライト ----------
  var KW = 'def|class|return|for|in|if|else|elif|import|from|as|None|True|False|and|or|not|lambda|while|pass|is|with|yield|break|continue|del|global|try|except|raise';
  var BUILTIN = 'print|range|len|enumerate|zip|list|dict|tuple|int|float|str|min|max|sum|round|abs|isinstance|sorted|reversed';
  var TOKEN = new RegExp(
    '(#[^\\n]*)' +                                           // 1 コメント
    '|(\'(?:[^\'\\\\\\n]|\\\\.)*\'|"(?:[^"\\\\\\n]|\\\\.)*")' + // 2 文字列
    '|(\\u0000)' +                                            // 3 空欄
    '|(\\b\\d+\\.?\\d*(?:e-?\\d+)?\\b)' +                     // 4 数値
    '|\\b(' + KW + ')\\b' +                                   // 5 キーワード
    '|\\b(self)\\b' +                                         // 6 self
    '|\\b(' + BUILTIN + '|np)\\b',                            // 7 組み込み・np
    'g'
  );
  // fill が null なら空欄を黄色い箱で、文字列なら正解を埋めて緑で表示する
  function highlight(code, fill) {
    var src = code.split(BLANK).join('\u0000');
    var out = '', last = 0, m;
    TOKEN.lastIndex = 0;
    while ((m = TOKEN.exec(src))) {
      out += esc(src.slice(last, m.index));
      if (m[1]) out += '<span class="c">' + esc(m[1]) + '</span>';
      else if (m[2]) out += '<span class="s">' + esc(m[2]) + '</span>';
      else if (m[3]) {
        out += fill == null
          ? '<span class="blank">？</span>'
          : '<span class="fill">' + esc(fill) + '</span>';
      }
      else if (m[4]) out += '<span class="n">' + esc(m[4]) + '</span>';
      else if (m[5]) out += '<span class="k">' + esc(m[5]) + '</span>';
      else if (m[6]) out += '<span class="self">self</span>';
      else if (m[7]) out += '<span class="b">' + esc(m[7]) + '</span>';
      last = TOKEN.lastIndex;
    }
    out += esc(src.slice(last));
    return out;
  }
  function codeBlock(code, fill) {
    return '<pre class="code"><code>' + highlight(code, fill) + '</code></pre>';
  }

  // ---------- 進捗の集計 ----------
  function chapterStats(ch) {
    var l = 0, ld = 0, q = 0, ok = 0, ng = 0;
    ch.items.forEach(function (it) {
      if (it.kind === 'lesson') { l++; if (state.done[it.id]) ld++; }
      else {
        q++;
        var a = state.ans[it.id];
        if (a) { if (a.c) ok++; else ng++; }
      }
    });
    return { l: l, ld: ld, q: q, ok: ok, ng: ng, touched: ld + ok + ng, total: l + q };
  }
  function wrongIds() {
    return allQuestions.filter(function (id) { var a = state.ans[id]; return a && !a.c; });
  }
  function itemLabel(it) {
    if (it.kind === 'lesson') return it.title;
    var t = it.prompt.replace(/<[^>]+>/g, '');
    return t.length > 38 ? t.slice(0, 38) + '…' : t;
  }
  function itemNo(ch, idx) {
    // 「1-3」のような章内番号（レッスン・問題それぞれの通し番号）
    var it = ch.items[idx], n = 0;
    for (var i = 0; i <= idx; i++) if (ch.items[i].kind === it.kind) n++;
    return (it.kind === 'lesson' ? 'L' : 'Q') + n;
  }

  // ---------- 画面: ホーム ----------
  function renderHome() {
    var totalL = 0, doneL = 0, totalQ = allQuestions.length, okQ = 0;
    COURSE.forEach(function (ch) {
      var s = chapterStats(ch);
      totalL += s.l; doneL += s.ld; okQ += s.ok;
    });
    var wrong = wrongIds().length;
    var h = '<div class="wrap">';
    if (!storageOk) {
      h += '<div class="warn-box">この端末（またはプライベートブラウズ）では進捗を保存できません。ページを閉じると記録は消えます。</div>';
    }
    h += '<div class="card"><h1>Pythonを読みながらE資格のコード問題に強くなる</h1>' +
      '<p class="muted">各章は「文法の短い解説 → E資格頻出コードの穴埋め・読解」の順に進みます。答えると解説が出ます。進み具合はこの端末に自動保存されます。</p>' +
      '<div class="stats">' +
      '<div class="stat"><b>' + doneL + '/' + totalL + '</b><span>解説を読んだ</span></div>' +
      '<div class="stat"><b>' + okQ + '/' + totalQ + '</b><span>正解した問題</span></div>' +
      '<div class="stat"><b>' + wrong + '</b><span>要復習</span></div>' +
      '</div>' +
      '<div class="bar ok"><span style="width:' + pct(okQ, totalQ) + '%"></span></div>' +
      '<div class="stack" style="margin-top:14px">';
    var resume = resumeTarget();
    if (resume) {
      h += '<a class="btn primary block" href="' + resume.hash + '">▶ 続きから：' + esc(resume.label) + '</a>';
    } else {
      h += '<a class="btn primary block" href="#/c/' + COURSE[0].id + '/0">▶ はじめる</a>';
    }
    h += '<div class="btn-row">' +
      '<button class="btn" data-act="random">ランダム10問</button>' +
      '<button class="btn" data-act="review"' + (wrong ? '' : ' disabled') + '>間違えた問題（' + wrong + '）</button>' +
      '</div></div></div>';

    COURSE.forEach(function (ch, ci) {
      var s = chapterStats(ch);
      var complete = s.ld === s.l && s.ok === s.q;
      h += '<a class="card chapter" href="#/c/' + ch.id + '">' +
        '<div class="head"><span class="num">第' + (ci + 1) + '章</span><span class="title">' + esc(ch.title) + '</span></div>' +
        '<div class="sum">' + esc(ch.summary) + '</div>' +
        '<div class="bar' + (complete ? ' ok' : '') + '"><span style="width:' + pct(s.ld + s.ok, s.total) + '%"></span></div>' +
        '<div class="meta"><span>解説 ' + s.ld + '/' + s.l + '・正解 ' + s.ok + '/' + s.q + (s.ng ? '・<span style="color:var(--ng)">要復習 ' + s.ng + '</span>' : '') + '</span>' +
        (complete ? '<span class="badge-done">✓ 完了</span>' : '') + '</div></a>';
    });

    h += '<div class="card"><h2>設定</h2>' +
      '<div class="setting-row"><span>コードの文字サイズ</span><span class="seg">' +
      [12, 13, 15].map(function (f, i) {
        return '<button data-font="' + f + '" class="' + (state.font === f ? 'on' : '') + '">' + ['小', '中', '大'][i] + '</button>';
      }).join('') + '</span></div>' +
      '<div class="setting-row"><span>長いコード行を折り返す</span><span class="seg">' +
      '<button data-wrap="0" class="' + (!state.wrap ? 'on' : '') + '">しない</button>' +
      '<button data-wrap="1" class="' + (state.wrap ? 'on' : '') + '">する</button></span></div>' +
      '<div class="setting-row"><span class="muted small">進捗をすべて消して最初からやり直す</span>' +
      '<button class="btn danger" data-act="reset">リセット</button></div>' +
      '</div>' +
      '<p class="muted small center">問題・コードはE資格の出題範囲をもとにしたオリジナルです（過去問の転載ではありません）。<br>コード中の <code>np</code> は <code>import numpy as np</code> 済みとします。</p>' +
      '</div>';
    app.innerHTML = h;

    app.querySelectorAll('[data-font]').forEach(function (b) {
      b.onclick = function () { state.font = +b.dataset.font; save(); applyFont(); renderHome(); };
    });
    app.querySelectorAll('[data-wrap]').forEach(function (b) {
      b.onclick = function () { state.wrap = b.dataset.wrap === '1'; save(); applyFont(); renderHome(); };
    });
    app.querySelector('[data-act="reset"]').onclick = function () {
      if (confirm('解説の既読・解答の記録をすべて消去します。よろしいですか？')) {
        var f = state.font, w = state.wrap;
        state = defaults(); state.font = f; state.wrap = w; save(); renderHome(); toast('リセットしました');
      }
    };
    app.querySelector('[data-act="random"]').onclick = function () { startDrill('random'); };
    var rv = app.querySelector('[data-act="review"]');
    if (rv) rv.onclick = function () { startDrill('review'); };
  }

  function resumeTarget() {
    var h = state.last;
    if (!h) return null;
    var m = h.match(/^#\/c\/([^/]+)\/(\d+)$/);
    if (m) {
      var ch = COURSE.filter(function (c) { return c.id === m[1]; })[0];
      var idx = +m[2];
      if (!ch || !ch.items[idx]) return null;
      return { hash: h, label: '第' + (COURSE.indexOf(ch) + 1) + '章 ' + itemNo(ch, idx) + ' ' + itemLabel(ch.items[idx]) };
    }
    m = h.match(/^#\/drill\/(\d+)$/);
    if (m && state.queue && +m[1] < state.queue.ids.length) {
      return { hash: h, label: state.queue.title + '（' + (+m[1] + 1) + '/' + state.queue.ids.length + '）' };
    }
    return null;
  }

  // ---------- ランダム・復習 ----------
  function startDrill(kind) {
    var ids, title;
    if (kind === 'review') {
      ids = wrongIds();
      title = '間違えた問題の復習';
    } else {
      // まだ正解していない問題を優先して10問
      var notYet = shuffle(allQuestions.filter(function (id) { var a = state.ans[id]; return !a || !a.c; }));
      var okOnes = shuffle(allQuestions.filter(function (id) { var a = state.ans[id]; return a && a.c; }));
      ids = notYet.concat(okOnes).slice(0, 10);
      ids = shuffle(ids);
      title = 'ランダム10問';
    }
    if (!ids.length) { toast('対象の問題がありません'); return; }
    state.queue = { title: title, ids: ids, results: {} };
    save();
    location.hash = '#/drill/0';
  }

  // ---------- 画面: 章の目次 ----------
  function renderChapter(ch) {
    var ci = COURSE.indexOf(ch);
    var s = chapterStats(ch);
    var firstTodo = 0;
    for (var i = 0; i < ch.items.length; i++) {
      var it = ch.items[i];
      var done = it.kind === 'lesson' ? state.done[it.id] : (state.ans[it.id] && state.ans[it.id].c);
      if (!done) { firstTodo = i; break; }
    }
    var h = '<div class="wrap"><div class="crumb"><a href="#/">← ホーム</a><span>第' + (ci + 1) + '章</span></div>' +
      '<div class="card"><h1>' + esc(ch.title) + '</h1><p class="muted">' + esc(ch.summary) + '</p>' +
      '<div class="bar"><span style="width:' + pct(s.ld + s.ok, s.total) + '%"></span></div>' +
      '<p class="muted small" style="margin:6px 0 12px">解説 ' + s.ld + '/' + s.l + '・正解 ' + s.ok + '/' + s.q + '</p>' +
      '<div class="btn-row"><a class="btn primary" href="#/c/' + ch.id + '/' + firstTodo + '">' + (s.touched ? '▶ 未完了から' : '▶ はじめる') + '</a>' +
      '<a class="btn" href="#/c/' + ch.id + '/0">最初から</a></div></div>' +
      '<div class="card"><ul class="toc">';
    ch.items.forEach(function (it, idx) {
      var cls = '', icon;
      if (it.kind === 'lesson') {
        icon = '解';
        if (state.done[it.id]) cls = 'lesson-done';
      } else {
        var a = state.ans[it.id];
        icon = a ? (a.c ? '✓' : '✗') : '問';
        if (a) cls = a.c ? 'ok' : 'ng';
      }
      h += '<li><a href="#/c/' + ch.id + '/' + idx + '"><span class="ico ' + cls + '">' + icon + '</span>' +
        '<span class="label"><span class="kind">' + itemNo(ch, idx) + (it.kind === 'lesson' ? ' 解説' : ' 問題') + '</span><br>' + esc(itemLabel(it)) + '</span></a></li>';
    });
    h += '</ul></div></div>';
    app.innerHTML = h;
  }

  // ---------- 画面: レッスン ----------
  function lessonHtml(it) {
    var h = '<span class="tag lesson">解説</span><h1>' + esc(it.title) + '</h1><div class="body">' + it.body + '</div>';
    if (it.code) h += codeBlock(it.code);
    return h;
  }

  // ---------- 画面: 問題 ----------
  function questionHtml(it, order) {
    var typeName = { blank: '穴埋め', read: 'コード読解', choice: '知識' }[it.type] || '問題';
    var h = '<span class="tag q">' + typeName + '</span><div class="body"><p><b>' + it.prompt + '</b></p></div>';
    if (it.code) h += codeBlock(it.code);
    var mono = it.type !== 'choice';
    h += '<div class="choices">';
    order.forEach(function (ci, k) {
      h += '<button class="choice" data-ci="' + ci + '"><span class="mark">' + 'ABCD'.charAt(k) + '</span>' +
        '<span class="txt' + (mono ? ' mono' : '') + '">' + esc(it.choices[ci]) + '</span></button>';
    });
    h += '</div><div class="result-slot"></div>';
    return h;
  }

  function bindQuestion(it, onAnswered) {
    var box = app.querySelector('.choices');
    box.querySelectorAll('.choice').forEach(function (btn) {
      btn.onclick = function () {
        if (box.classList.contains('answered')) return;
        box.classList.add('answered');
        var ci = +btn.dataset.ci;
        var correct = ci === it.answer;
        box.querySelectorAll('.choice').forEach(function (b) {
          if (+b.dataset.ci === it.answer) b.classList.add('correct');
          else if (b === btn) b.classList.add('wrong');
        });
        var prev = state.ans[it.id];
        state.ans[it.id] = { c: correct, n: (prev ? prev.n : 0) + 1, t: Date.now() };
        save();
        var r = '<div class="result ' + (correct ? 'ok' : 'ng') + '">' +
          '<div class="verdict">' + (correct ? '◯ 正解！' : '✕ 不正解') + '</div>';
        if (!correct) {
          r += '<div class="small">正解：<code>' + esc(it.choices[it.answer]) + '</code></div>';
        }
        if (it.type === 'blank') {
          r += '<h3>完成したコード</h3>' + codeBlock(it.code, it.choices[it.answer]);
        }
        r += '<h3>解説</h3><div class="body">' + it.explain + '</div></div>' + askHtml();
        var slot = app.querySelector('.result-slot');
        slot.innerHTML = r;
        // 選択肢はシャッフルされているので、画面の並び順で質問文を作る
        var shown = [].map.call(box.querySelectorAll('.choice'), function (b) { return +b.dataset.ci; });
        bindAsk(slot, {
          from: '第' + (byId[it.id].ci + 1) + '章 ' + byId[it.id].ch.title, text: plain(it.prompt), code: it.code,
          choices: shown.map(function (i) { return it.choices[i]; }), pick: shown.indexOf(ci), answer: shown.indexOf(it.answer), explain: plainBlocks(it.explain)
        });
        onAnswered(correct);
        setTimeout(function () { slot.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50);
      };
    });
  }

  // ---------- 画面: 章の中の1項目 ----------
  function renderItem(ch, idx) {
    var it = ch.items[idx];
    var ci = COURSE.indexOf(ch);
    state.last = '#/c/' + ch.id + '/' + idx;
    if (it.kind === 'lesson') state.done[it.id] = true;
    save();

    var prevHash = idx > 0 ? '#/c/' + ch.id + '/' + (idx - 1) : null;
    var nextHash = idx < ch.items.length - 1 ? '#/c/' + ch.id + '/' + (idx + 1) : '#/c/' + ch.id + '/done';

    var h = '<div class="wrap"><div class="crumb"><a href="#/c/' + ch.id + '">← 第' + (ci + 1) + '章 ' + esc(ch.title) + '</a>' +
      '<span>' + (idx + 1) + ' / ' + ch.items.length + '</span></div>' +
      '<div class="bar" style="margin-bottom:12px"><span style="width:' + pct(idx + 1, ch.items.length) + '%"></span></div>' +
      '<div class="card">';
    var order = null;
    if (it.kind === 'lesson') h += lessonHtml(it);
    else { order = shuffle(it.choices.map(function (_, i) { return i; })); h += questionHtml(it, order); }
    h += '</div><div class="nav"><div class="btn-row">' +
      '<a class="btn" ' + (prevHash ? 'href="' + prevHash + '"' : 'disabled') + '>← 前へ</a>' +
      '<a class="btn primary" data-next href="' + nextHash + '">' + (it.kind === 'q' ? 'スキップ →' : '次へ →') + '</a>' +
      '</div></div></div>';
    app.innerHTML = h;
    if (it.kind === 'q') {
      bindQuestion(it, function () {
        var n = app.querySelector('[data-next]');
        n.textContent = idx < ch.items.length - 1 ? '次へ →' : '結果を見る →';
      });
    }
  }

  function renderChapterDone(ch) {
    var ci = COURSE.indexOf(ch);
    var s = chapterStats(ch);
    var next = COURSE[ci + 1];
    state.last = next ? '#/c/' + next.id + '/0' : null;
    save();
    var ngIds = ch.items.filter(function (it) { return it.kind === 'q' && state.ans[it.id] && !state.ans[it.id].c; });
    var h = '<div class="wrap"><div class="card center">' +
      '<p class="muted">第' + (ci + 1) + '章 ' + esc(ch.title) + '</p>' +
      '<div class="big-score">' + s.ok + ' / ' + s.q + '</div><p>問正解</p>' +
      '<div class="bar ok" style="margin:10px 0 16px"><span style="width:' + pct(s.ok, s.q) + '%"></span></div>' +
      '<div class="stack">';
    if (next) h += '<a class="btn primary block" href="#/c/' + next.id + '/0">第' + (ci + 2) + '章 ' + esc(next.title) + ' へ →</a>';
    else h += '<p><b>全章おつかれさまでした！</b> 間違えた問題の復習やランダム10問で仕上げましょう。</p>';
    if (ngIds.length) h += '<a class="btn block" href="#/c/' + ch.id + '/' + byId[ngIds[0].id].idx + '">この章の間違いを解き直す（' + ngIds.length + '問）</a>';
    h += '<a class="btn block" href="#/c/' + ch.id + '">章の目次</a><a class="btn block" href="#/">ホーム</a></div></div></div>';
    app.innerHTML = h;
  }

  // ---------- 画面: ランダム／復習ドリル ----------
  function renderDrill(n) {
    var q = state.queue;
    if (!q || n >= q.ids.length) { location.hash = '#/'; return; }
    var ref = byId[q.ids[n]];
    if (!ref) { location.hash = '#/'; return; }
    var it = ref.item;
    state.last = '#/drill/' + n;
    save();
    var order = shuffle(it.choices.map(function (_, i) { return i; }));
    var nextHash = n < q.ids.length - 1 ? '#/drill/' + (n + 1) : '#/drill/done';
    var h = '<div class="wrap"><div class="crumb"><a href="#/">← ホーム</a><span>' + esc(q.title) + '　' + (n + 1) + ' / ' + q.ids.length + '</span></div>' +
      '<div class="bar" style="margin-bottom:12px"><span style="width:' + pct(n + 1, q.ids.length) + '%"></span></div>' +
      '<div class="card"><p class="muted small" style="margin:0 0 4px">第' + (ref.ci + 1) + '章 ' + esc(ref.ch.title) + '</p>' +
      questionHtml(it, order) + '</div>' +
      '<div class="nav"><div class="btn-row"><a class="btn" href="#/c/' + ref.ch.id + '">章の解説を見る</a>' +
      '<a class="btn primary" data-next href="' + nextHash + '">スキップ →</a></div></div></div>';
    app.innerHTML = h;
    bindQuestion(it, function (correct) {
      q.results[it.id] = correct;
      save();
      app.querySelector('[data-next]').textContent = n < q.ids.length - 1 ? '次へ →' : '結果を見る →';
    });
  }

  function renderDrillDone() {
    var q = state.queue;
    if (!q) { location.hash = '#/'; return; }
    var ok = 0, answered = 0;
    q.ids.forEach(function (id) { if (id in q.results) { answered++; if (q.results[id]) ok++; } });
    state.last = null;
    save();
    var wrong = wrongIds().length;
    app.innerHTML = '<div class="wrap"><div class="card center"><p class="muted">' + esc(q.title) + '</p>' +
      '<div class="big-score">' + ok + ' / ' + q.ids.length + '</div><p>問正解' + (answered < q.ids.length ? '（スキップ ' + (q.ids.length - answered) + '問）' : '') + '</p>' +
      '<div class="stack" style="margin-top:14px">' +
      '<button class="btn primary block" data-act="random">もう一度ランダム10問</button>' +
      '<button class="btn block" data-act="review"' + (wrong ? '' : ' disabled') + '>間違えた問題（' + wrong + '）</button>' +
      '<a class="btn block" href="#/">ホーム</a></div></div></div>';
    app.querySelector('[data-act="random"]').onclick = function () { startDrill('random'); };
    var rv = app.querySelector('[data-act="review"]');
    if (rv) rv.onclick = function () { startDrill('review'); };
  }

  // ---------- 画面: 日ごとの問題（勉強計画の週ごと） ----------
  var PLAN = window.PLAN || [];
  var DAILY = (window.DAILY || []).slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  // ---------- 本番形式の5問（1/3から毎日） ----------
  var EXAM = window.EXAM || [], EXAM_FROM = '2027-01-03', EXAM_N = 5;
  function planOf(date) { return PLAN.filter(function (p) { return p.from <= date && date <= p.to; })[0]; }
  // その日の5問を選ぶ。計画でもう学んだ週までの問題から、①まだ出ていない ②前にまちがえた ③正解ずみ の順に優先し、
  // それぞれの中はランダム。同じ分野は2問まで（足りなければ超えてよい）。選んだ結果は保存し、その日は変えない
  function pickExam(date) {
    var known = {};
    EXAM.forEach(function (x) { known[x.id] = true; });
    var saved = state.exam[date];
    if (saved && saved.every(function (id) { return known[id]; })) return saved;
    var w = planOf(date);
    if (!w) return [];
    var last = {};
    Object.keys(state.exam).sort().forEach(function (d) {
      state.exam[d].forEach(function (id) { var a = state.daily[d + ':' + id]; last[id] = a && a.first === answerOf(id) ? 2 : 1; });
    });
    var pool = shuffle(EXAM.filter(function (x) { return x.week <= w.week; }));
    pool.sort(function (a, b) { return (last[a.id] || 0) - (last[b.id] || 0); });
    var ids = [], count = {};
    [2, 99].forEach(function (max) {
      pool.forEach(function (x) {
        if (ids.length < EXAM_N && ids.indexOf(x.id) < 0 && (count[x.field] || 0) < max) { ids.push(x.id); count[x.field] = (count[x.field] || 0) + 1; }
      });
    });
    state.exam[date] = ids;
    save();
    return ids;
  }
  function answerOf(id) { return EXAM.filter(function (x) { return x.id === id; })[0].answer; }
  // 日付の入った問題（ファイルがある日は本体＋5問、ない日は5問だけ）
  var built = {};
  function allSets() {
    var t = today(), dates = DAILY.map(function (d) { return d.date; });
    Object.keys(state.exam).concat(t).forEach(function (d) { if (d >= EXAM_FROM && planOf(d) && dates.indexOf(d) < 0) dates.push(d); });
    return dates.sort().map(function (date) {
      var base = DAILY.filter(function (d) { return d.date === date; })[0];
      if (date < EXAM_FROM) return base;
      var ids = pickExam(date), key = date + ids.join();
      if (built[key]) return built[key];
      var xs = ids.map(function (id) {
        var x = EXAM.filter(function (e) { return e.id === id; })[0], c = {};
        for (var k in x) c[k] = x[k];
        c.id = date + ':' + id; c.exam = id;
        return c;
      });
      var s = {};
      base = base || { date: date, week: planOf(date).week, title: md(date) + 'の本番形式5問', minutes: 0, about: 'E資格の本番に近い形式の問題を、ランダムに5問出します。', items: [] };
      for (var k in base) s[k] = base[k];
      s.items = base.items.concat(xs); s.minutes = base.minutes + 10;
      return (built[key] = s);
    });
  }

  function md(iso) { return +iso.slice(5, 7) + '/' + +iso.slice(8); }
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function weekLabel(set) {
    var w = PLAN.filter(function (p) { return p.week === set.week; })[0];
    return '第' + set.week + '週' + (w ? ' ' + w.title : '');
  }
  function dailyStats(set) {
    var done = 0, ok = 0, next = -1;
    set.items.forEach(function (it, i) {
      var a = state.daily[it.id];
      if (a) { done++; if (a.first === it.answer) ok++; } else if (next < 0) next = i;
    });
    return { done: done, ok: ok, next: next, n: set.items.length };
  }

  function renderDaily() {
    var t = today(), sets = allSets();
    var h = '<div class="wrap"><h1>日ごとの問題</h1><p class="muted">勉強計画の週ごとに、その日の問題と解答が並びます。答えと解説は、選んだあとに出ます。1/3からは、本番に近い形式の問題が毎日5問、ランダムに入ります。</p>';
    // 今の週を一番上に、続いてこれからの週、最後に終わった週
    var past = PLAN.filter(function (w) { return w.to < t; }), rest = PLAN.filter(function (w) { return w.to >= t; });
    rest.concat(past.reverse()).forEach(function (w) {
      var now = w.from <= t && t <= w.to;
      h += '<div class="card week' + (now ? ' now' : '') + '"><div class="log-head"><span class="log-date">第' + w.week + '週</span><span class="log-title">' + esc(w.title) + '</span>' +
        (now ? '<span class="now-tag">今週</span>' : '') + '</div><div class="muted small">' + md(w.from) + '〜' + md(w.to) + '　' + esc(w.topics) + '</div>' +
        (w.pair ? '<div class="small">見分ける手法：' + esc(w.pair) + '</div>' : '');
      sets.filter(function (d) { return d.week === w.week; }).forEach(function (d) {
        var s = dailyStats(d);
        h += '<a class="btn block' + (s.done < s.n ? ' primary' : '') + '" href="#/daily/' + d.date + '"><span>' + esc(d.title) + '（' + s.n + '問）</span><span>' +
          (!s.done ? '未着手' : s.done < s.n ? s.done + '問まで' : s.ok + '/' + s.n + ' 正解') + '</span></a>';
      });
      h += '</div>';
    });
    app.innerHTML = h + '</div>';
  }

  function renderDailySet(set) {
    var s = dailyStats(set);
    var h = '<div class="wrap"><div class="crumb"><a href="#/daily">← 日ごとの問題</a><span>' + md(set.date) + '</span></div>' +
      '<div class="card"><p class="muted small">' + esc(weekLabel(set)) + '</p><h1>' + esc(set.title) + '</h1><p>' + esc(set.about) + '</p>' +
      '<p class="muted small">' + s.n + '問・約' + set.minutes + '分。途中でやめても、続きから再開できます。' + (set.items.some(function (i) { return i.exam; }) ? '<br>「本番形式」の5問は、1問1分10秒くらいが本番のペースです（120分で約100問）。' : '') + '</p>' +
      (s.next >= 0 ? '<a class="btn primary block" href="#/daily/' + set.date + '/' + s.next + '">▶ ' + (s.done ? '続きから（Q' + (s.next + 1) + '）' : 'はじめる') + '</a>'
        : '<a class="btn primary block" href="#/daily/' + set.date + '/done">結果を見る</a>') + '</div>';
    if (set.hints) h += '<div class="card body"><h2>解く前の確認</h2><ul>' + set.hints.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>';
    h += '<div class="card"><ul class="toc">';
    set.items.forEach(function (it, i) {
      var a = state.daily[it.id], ok = a && a.pick === it.answer;
      h += '<li><a href="#/daily/' + set.date + '/' + i + '"><span class="ico ' + (a ? (ok ? 'ok' : 'ng') : '') + '">' + (a ? (ok ? '✓' : '✗') : '問') + '</span>' +
        '<span class="label"><span class="kind">Q' + (i + 1) + ' ' + esc(it.field) + (it.exam ? '・<b>本番形式</b>' : '') + '</span><br>' + esc(it.topic) + '</span></a></li>';
    });
    app.innerHTML = h + '</ul></div></div>';
  }

  function dailyResult(it, pick) {
    var ok = pick === it.answer, L = 'ABCD';
    var h = '<div class="result ' + (ok ? 'ok' : 'ng') + '"><div class="verdict">' + (ok ? '◯ 正解！' : '✕ 不正解') + '</div>' +
      '<div class="small">正解：' + L.charAt(it.answer) + '　<b>' + esc(it.choices[it.answer]) + '</b></div>' +
      (ok ? '' : '<div class="miss"><b>選んだ ' + L.charAt(pick) + '：</b>' + esc(it.wrong[pick]) + '</div>') +
      '<h3>ことばの意味</h3><dl>' + it.terms.map(function (t) { return '<dt>' + esc(t[0]) + '</dt><dd>' + esc(t[1]) + '</dd>'; }).join('') + '</dl>' +
      '<h3>何を聞かれているか</h3><p>' + esc(it.ask) + '</p><h3>考え方</h3><div class="body">' + it.explain + '</div>' +
      '<h3>ほかの選択肢</h3><ul class="weak">';
    it.wrong.forEach(function (w, i) { if (w && i !== pick) h += '<li>' + L.charAt(i) + '：' + esc(w) + '</li>'; });
    return h + '</ul><div class="small"><b>覚え方：</b>' + esc(it.tip) + '</div><div class="links">' +
      (it.review ? '<a href="#/review/' + it.review + '">復習すべき解説を読む →</a>' : '') + '</div></div>' +
      askHtml() + '<button class="btn block" data-act="again" style="margin-top:10px">もう一度解く</button>';
  }

  // 「Q2 の宅配便で…」のように前の問題を受ける問題では、その問題文も付ける
  function withRefs(set, it) {
    var m = it.q.match(/^Q(\d+)/), ref = m && set.items[+m[1] - 1];
    return ref ? '（Q' + m[1] + '：' + ref.q + '）\n' + it.q : it.q;
  }

  function renderDailyItem(set, idx) {
    var it = set.items[idx], last = idx === set.items.length - 1, base = '#/daily/' + set.date + '/';
    app.innerHTML = '<div class="wrap"><div class="crumb"><a href="#/daily/' + set.date + '">← ' + esc(set.title) + '</a><span>' + (idx + 1) + ' / ' + set.items.length + '</span></div>' +
      '<div class="bar" style="margin-bottom:12px"><span style="width:' + pct(idx + 1, set.items.length) + '%"></span></div>' +
      '<div class="card">' + (it.exam ? '<span class="tag exam">本番形式</span> ' : '') + '<span class="tag q">' + esc(it.field) + '</span> <span class="muted small">第' + set.week + '週・' + esc(it.topic) + '</span>' +
      '<div class="body"><p class="qtext"><b>Q' + (idx + 1) + '.</b> ' + esc(it.q) + '</p></div>' + (it.code ? codeBlock(it.code) : '') +
      '<div class="choices">' + it.choices.map(function (c, i) {
        return '<button class="choice" data-ci="' + i + '"><span class="mark">' + 'ABCD'.charAt(i) + '</span><span class="txt' + (it.mono ? ' mono' : '') + '">' + esc(c) + '</span></button>';
      }).join('') + '</div><div class="result-slot"></div></div>' +
      '<div class="nav"><div class="btn-row"><a class="btn" ' + (idx ? 'href="' + base + (idx - 1) + '"' : 'disabled') + '>← 前へ</a>' +
      '<a class="btn primary" data-next href="' + base + (last ? 'done' : idx + 1) + '"></a></div></div></div>';
    var box = app.querySelector('.choices'), slot = app.querySelector('.result-slot'), next = app.querySelector('[data-next]');
    function show(pick) {
      box.classList.toggle('answered', pick != null);
      box.querySelectorAll('.choice').forEach(function (b, i) {
        b.classList.toggle('correct', pick != null && i === it.answer);
        b.classList.toggle('wrong', pick != null && i === pick && i !== it.answer);
      });
      slot.innerHTML = pick == null ? '' : dailyResult(it, pick);
      next.textContent = pick == null ? 'スキップ →' : last ? '結果を見る →' : '次へ →';
      var again = slot.querySelector('[data-act="again"]');
      if (pick != null) bindAsk(slot, {
        from: set.title + ' Q' + (idx + 1) + '（' + it.topic + '）', text: withRefs(set, it), code: it.code,
        choices: it.choices, pick: pick, answer: it.answer, explain: plainBlocks(it.explain)
      });
      if (again) again.onclick = function () { show(null); window.scrollTo(0, 0); };
    }
    box.querySelectorAll('.choice').forEach(function (b, i) {
      b.onclick = function () {
        if (box.classList.contains('answered')) return;
        var prev = state.daily[it.id];
        // first（1回目の答え）を点数に使い、pick（最新の答え）を✓✗の表示に使う
        state.daily[it.id] = { first: prev ? prev.first : i, pick: i, t: Date.now() };
        save();
        show(i);
        setTimeout(function () { slot.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50);
      };
    });
    var a = state.daily[it.id];
    show(a ? a.pick : null);
  }

  function renderDailyDone(set) {
    var s = dailyStats(set), fields = {}, miss = [], left = [];
    var ex = [0, 0];
    set.items.forEach(function (it, i) {
      if (it.exam) { ex[1]++; if (state.daily[it.id] && state.daily[it.id].first === it.answer) ex[0]++; }
      var f = fields[it.field] = fields[it.field] || [0, 0], a = state.daily[it.id];
      f[1]++;
      if (!a) left.push('Q' + (i + 1));
      else if (a.first === it.answer) f[0]++;
      else miss.push({ i: i, it: it, a: a });
    });
    var text = 'E資格アプリの結果：' + set.title + '（' + weekLabel(set) + '）\n' + s.ok + '/' + s.n + ' 正解' + (ex[1] ? '（うち本番形式 ' + ex[0] + '/' + ex[1] + '）' : '') + '\n' +
      (miss.length ? 'まちがい：\n' + miss.map(function (m) { return 'Q' + (m.i + 1) + ' ' + (m.it.exam ? '〔本番形式 ' + m.it.exam + '〕' : '') + m.it.topic + '（' + 'ABCD'.charAt(m.a.first) + 'を選択、正解' + 'ABCD'.charAt(m.it.answer) + '）'; }).join('\n') : 'まちがいなし') +
      (left.length ? '\n未解答：' + left.join('、') : '');
    var h = '<div class="wrap"><div class="crumb"><a href="#/daily/' + set.date + '">← ' + esc(set.title) + '</a></div>' +
      '<div class="card"><p class="muted small center">' + esc(weekLabel(set)) + '</p><div class="big-score center">' + s.ok + ' / ' + s.n + '</div><p class="center">1回目の正解数' + (left.length ? '（未解答 ' + left.length + '問）' : '') + '</p><ul class="weak">' +
      Object.keys(fields).map(function (k) { return '<li>' + esc(k) + '：' + fields[k][0] + '/' + fields[k][1] + '</li>'; }).join('') + (ex[1] ? '<li><b>本番形式の問題：' + ex[0] + '/' + ex[1] + '</b></li>' : '') + '</ul></div>';
    if (miss.length) h += '<div class="card"><h2>まちがえた問題</h2><ul class="toc">' + miss.map(function (m) {
      var fixed = m.a.pick === m.it.answer;
      return '<li><a href="#/daily/' + set.date + '/' + m.i + '"><span class="ico ' + (fixed ? 'ok' : 'ng') + '">' + (fixed ? '✓' : '✗') + '</span><span class="label">Q' + (m.i + 1) + ' ' + esc(m.it.topic) + (fixed ? '（解き直して正解）' : '') + '</span></a></li>';
    }).join('') + '</ul></div>';
    h += '<div class="card"><h2>結果をClaudeに送る</h2><p class="small">記録はこの端末の中だけに保存されます。コピーしてチャットに貼ると、「練習の経緯」への記録や次の日の問題作りに使えます。</p>' +
      '<button class="btn primary block" data-act="copy">結果をコピー</button><textarea class="copy-text" readonly>' + esc(text) + '</textarea></div></div>';
    app.innerHTML = h;
    app.querySelector('[data-act="copy"]').onclick = function () {
      copyFrom(app.querySelector('.copy-text'));
    };
  }

  // ---------- 画面: 練習の経緯・復習すべき解説 ----------
  var NOTES = window.NOTES || { history: [], todo: [], refs: [], review: [] };
  function docLink(label, url) {
    return '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(label) + ' ↗</a>';
  }

  function renderHistory() {
    var h = '<div class="wrap"><h1>練習の経緯</h1>' +
      '<p class="muted">解いた問題の結果と、つまずいたところの記録です。元のドキュメントは、本人のclaude.aiアカウントでログインしていると開けます。</p>';
    NOTES.history.forEach(function (e) {
      h += '<div class="card log"><div class="log-head"><span class="log-date">' + esc(e.date) + '</span><span class="log-title">' + esc(e.title) + '</span>' +
        (e.score ? '<span class="log-score">' + e.score[0] + '/' + e.score[1] + '</span>' : '') + '</div>';
      if (e.score) h += '<div class="bar"><span style="width:' + pct(e.score[0], e.score[1]) + '%"></span></div>';
      if (e.weak) h += '<div class="muted small">つまずいたところ</div><ul class="weak">' + e.weak.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>';
      if (e.note) h += '<p class="small">' + esc(e.note) + '</p>';
      if (e.url || e.app) h += '<div class="links">' + (e.app ? '<a href="' + e.app + '">アプリで見直す →</a>' : '') + (e.url ? docLink('問題と解説', e.url) : '') + (e.more || []).map(function (m) { return docLink(m[0], m[1]); }).join('') + '</div>';
      h += '</div>';
    });
    [['まだ解いていない問題', NOTES.todo], ['計画・問題集', NOTES.refs]].forEach(function (g) {
      h += '<h2 class="group">' + g[0] + '</h2><div class="card links">' +
        g[1].map(function (t) { return '<div>' + (t.app ? '<a href="' + t.app + '">' + esc(t.title) + '：アプリで解く →</a>' + docLink('元のドキュメント', t.url) : docLink(t.title, t.url)) + '</div>'; }).join('') + '</div>';
    });
    app.innerHTML = h + '<a class="btn primary block" href="#/review">復習すべき解説を読む →</a></div>';
  }

  function noteHtml(it) {
    var h = '<details class="card note" id="note-' + it.id + '"><summary>' + esc(it.title) + '</summary><div class="inner body">' +
      '<h3>ことばの意味</h3><dl>' + it.terms.map(function (t) { return '<dt>' + esc(t[0]) + '</dt><dd>' + esc(t[1]) + '</dd>'; }).join('') + '</dl>' +
      '<h3>何を聞かれているか</h3><p>' + esc(it.ask) + '</p><h3>考え方</h3>' + it.body;
    if (it.code) h += '<h3>Pythonで確かめる</h3>' + codeBlock(it.code) + '<div class="muted small">実行結果</div>' + codeBlock(it.out);
    if (it.miss) h += '<div class="miss"><b>前回のつまずき：</b>' + esc(it.miss) + '</div>';
    h += '<div class="tip"><b>覚え方：</b>' + esc(it.tip) + '</div><div class="links">';
    if (it.ch) h += '<a href="#/c/' + it.ch + '">ドリルで練習する →</a>';
    h += it.src.map(function (s, i) { return docLink('元の解説' + (it.src.length > 1 ? i + 1 : ''), 'https://claude.ai/artifact/' + s); }).join('');
    return h + '</div></div></details>';
  }

  // #/review/<id> で、その項目を開いた状態で表示する
  function renderReview(openId) {
    var h = '<div class="wrap"><h1>復習すべき解説</h1><p class="muted">まちがえた問題をもとに、ことばの意味から説明しています。項目を押すと開きます。</p><div class="jump">' +
      NOTES.review.map(function (g, i) { return '<button class="btn" data-jump="' + i + '">' + esc(g.group) + '（' + g.items.length + '）</button>'; }).join('') + '</div>';
    NOTES.review.forEach(function (g, i) {
      h += '<h2 class="group" id="group-' + i + '" style="scroll-margin-top:110px">' + esc(g.group) + '</h2>' + g.items.map(noteHtml).join('');
    });
    app.innerHTML = h + '</div>';
    app.querySelectorAll('[data-jump]').forEach(function (b) {
      b.onclick = function () { document.getElementById('group-' + b.dataset.jump).scrollIntoView({ behavior: 'smooth' }); };
    });
    var target = openId && document.getElementById('note-' + openId);
    if (target) target.open = true;
    return target;
  }

  // ---------- ルーター ----------
  function route() {
    var hash = location.hash || '#/';
    var parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    var ch, target = null;
    var tab = ['daily', 'history', 'review'].indexOf(parts[0]) >= 0 ? parts[0] : 'drill';
    document.querySelectorAll('[data-tab]').forEach(function (a) {
      var on = a.dataset.tab === tab;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (parts[0] === 'daily') {
      var set = allSets().filter(function (d) { return d.date === parts[1]; })[0];
      if (!set) renderDaily();
      else if (parts[2] === 'done') renderDailyDone(set);
      else if (parts[2] !== undefined && set.items[+parts[2]]) renderDailyItem(set, +parts[2]);
      else renderDailySet(set);
    } else if (parts[0] === 'history') {
      renderHistory();
    } else if (parts[0] === 'review') {
      target = renderReview(parts[1]);
    } else if (parts[0] === 'c' && parts[1]) {
      ch = COURSE.filter(function (c) { return c.id === parts[1]; })[0];
      if (!ch) return renderHome();
      if (parts[2] === 'done') renderChapterDone(ch);
      else if (parts[2] !== undefined && ch.items[+parts[2]]) renderItem(ch, +parts[2]);
      else renderChapter(ch);
    } else if (parts[0] === 'drill') {
      if (parts[1] === 'done') renderDrillDone();
      else renderDrill(+parts[1] || 0);
    } else {
      renderHome();
    }
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
    if (target) target.scrollIntoView();
  }

  applyFont();
  window.addEventListener('hashchange', route);
  route();

  // オフラインでも使えるように（https か localhost のときだけ）
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
