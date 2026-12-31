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
    return { v: 1, done: {}, ans: {}, last: null, font: 13, wrap: false, queue: null };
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
        r += '<h3>解説</h3><div class="body">' + it.explain + '</div></div>';
        var slot = app.querySelector('.result-slot');
        slot.innerHTML = r;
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
      if (e.url) h += '<div class="links">' + docLink('問題と解説', e.url) + (e.more || []).map(function (m) { return docLink(m[0], m[1]); }).join('') + '</div>';
      h += '</div>';
    });
    [['まだ解いていない問題', NOTES.todo], ['計画・問題集', NOTES.refs]].forEach(function (g) {
      h += '<h2 class="group">' + g[0] + '</h2><div class="card links">' +
        g[1].map(function (t) { return '<div>' + docLink(t.title, t.url) + '</div>'; }).join('') + '</div>';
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
    var tab = parts[0] === 'history' || parts[0] === 'review' ? parts[0] : 'drill';
    document.querySelectorAll('[data-tab]').forEach(function (a) {
      var on = a.dataset.tab === tab;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (parts[0] === 'history') {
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
