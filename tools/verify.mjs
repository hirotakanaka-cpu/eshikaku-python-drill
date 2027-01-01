// 問題データの検証スクリプト
//   node tools/verify.mjs
// - すべてのレッスンのコードを実際に Python + NumPy で実行し、エラーが出ないか確認
// - 問題は「正解の選択肢を空欄に入れたコード」を実行し、出力が expect（読解問題は正解の選択肢）と一致するか確認
// - 不正解の選択肢を入れても同じ出力になってしまう問題（＝区別できない問題）を警告
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { window: {} };
vm.createContext(ctx);
const dataDir = join(root, 'js', 'data');
for (const f of readdirSync(dataDir).filter((f) => f.endsWith('.js')).sort()) {
  vm.runInContext(readFileSync(join(dataDir, f), 'utf8'), ctx, { filename: f });
}
const course = ctx.window.COURSE;

const PRELUDE = 'import numpy as np\nnp.random.seed(0)\n';
const BLANK = '{{?}}';

function run(src) {
  try {
    const out = execFileSync('python3', ['-I', '-c', PRELUDE + src], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 20000,
    });
    return { ok: true, out: out.replace(/\s+$/, '') };
  } catch (e) {
    const msg = (e.stderr || String(e)).trim().split('\n').pop();
    return { ok: false, out: msg };
  }
}

let errors = 0, warnings = 0, nQ = 0, nL = 0;
const ids = new Set();
const err = (id, m) => { errors++; console.log(`ERROR ${id}: ${m}`); };
const warn = (id, m) => { warnings++; console.log(`warn  ${id}: ${m}`); };

for (const ch of course) {
  for (const it of ch.items) {
    if (ids.has(it.id)) err(it.id, 'id が重複');
    ids.add(it.id);
    if (it.kind === 'lesson') {
      nL++;
      if (it.code && it.run !== false) {
        const r = run((it.setup || '') + '\n' + it.code);
        if (!r.ok) err(it.id, `レッスンのコードが失敗: ${r.out}`);
      }
      continue;
    }
    nQ++;
    if (!(it.answer >= 0 && it.answer < it.choices.length)) err(it.id, 'answer が範囲外');
    if (new Set(it.choices).size !== it.choices.length) err(it.id, '選択肢が重複');
    if (!it.explain) err(it.id, '解説がない');
    if (!it.code || it.run === false) continue;
    const hasBlank = it.code.includes(BLANK);
    if (it.type === 'blank' && !hasBlank) err(it.id, '穴埋め問題に {{?}} がない');
    if (it.type === 'read' && hasBlank) err(it.id, '読解問題に {{?}} がある');
    const build = (c) => (it.setup || '') + '\n' + it.code.split(BLANK).join(c) + '\n' + (it.test || '');
    const expect = it.expect !== undefined ? it.expect : (it.type === 'read' ? it.choices[it.answer] : undefined);
    const r = run(build(it.choices[it.answer]));
    if (!r.ok) { err(it.id, `正解コードが失敗: ${r.out}`); continue; }
    if (expect !== undefined && r.out !== expect) {
      err(it.id, `出力が一致しない\n   期待: ${JSON.stringify(expect)}\n   実際: ${JSON.stringify(r.out)}`);
      continue;
    }
    if (it.type === 'blank' && expect !== undefined && !it.sameOutputOk) {
      it.choices.forEach((c, i) => {
        if (i === it.answer) return;
        const w = run(build(c));
        if (w.ok && w.out === r.out) warn(it.id, `不正解の選択肢 ${JSON.stringify(c)} でも同じ出力になる`);
      });
    }
  }
}
// 「復習すべき解説」のコードも実行して、画面に載せる実行結果と一致するか確認する
let nR = 0;
vm.runInContext(readFileSync(join(root, 'js', 'notes.js'), 'utf8'), ctx, { filename: 'notes.js' });
for (const g of ctx.window.NOTES.review) for (const it of g.items) {
  nR++;
  if (ids.has('note-' + it.id)) err(it.id, 'id が重複');
  ids.add('note-' + it.id);
  if (!it.code) continue;
  const r = run(it.code);
  if (!r.ok || r.out !== it.out) err(it.id, `出力が一致しない\n   期待: ${JSON.stringify(it.out)}\n   実際: ${JSON.stringify(r.out)}`);
}
// 日ごとの問題：形式・計算結果・読み込み設定（index.html と sw.js）の確認
let nD = 0;
const dailyDir = join(root, 'js', 'daily');
const dailyFiles = readdirSync(dailyDir).filter((f) => /^\d.*\.js$/.test(f)).sort();
for (const f of ['plan.js', 'exam.js', ...dailyFiles]) {
  vm.runInContext(readFileSync(join(dailyDir, f), 'utf8'), ctx, { filename: f });
  for (const p of ['index.html', 'sw.js']) if (!readFileSync(join(root, p), 'utf8').includes('js/daily/' + f)) err(f, `${p} に登録されていない`);
}
const reviewIds = new Set(ctx.window.NOTES.review.flatMap((g) => g.items.map((i) => i.id)));
const FIELDS = ['数学', '機械学習', '深層学習の基礎', '深層学習の応用', '開発・運用環境'];
for (const d of ctx.window.DAILY) {
  const w = ctx.window.PLAN.find((p) => p.week === d.week);
  if (!w || d.date < w.from || d.date > w.to) err(d.date, `日付が第${d.week}週の範囲にない`);
  if (!dailyFiles.includes(d.date + '.js')) err(d.date, 'ファイル名と date が違う');
  nD += d.items.length;
  checkItems(d.items);
}
for (const x of ctx.window.EXAM) if (!ctx.window.PLAN.some((p) => p.week === x.week)) err(x.id, 'week が計画にない');
checkItems(ctx.window.EXAM);
function checkItems(items) {
  for (const it of items) {
    if (ids.has(it.id)) err(it.id, 'id が重複');
    ids.add(it.id);
    for (const k of ['topic', 'q', 'ask', 'explain', 'tip']) if (!it[k]) err(it.id, `${k} がない`);
    if (!it.terms?.length) err(it.id, 'terms がない');
    if (!FIELDS.includes(it.field)) err(it.id, `分野名が不明: ${it.field}`);
    if (it.review && !reviewIds.has(it.review)) err(it.id, `review の行き先がない: ${it.review}`);
    if (it.choices.length !== 4 || new Set(it.choices).size !== 4) err(it.id, '選択肢は重複なしの4つにする');
    if (it.wrong.length !== 4 || it.wrong.some((x, i) => (i === it.answer) !== (x === null))) err(it.id, 'wrong は正解だけ null、ほかは理由を書く');
    if (it.check) {
      const r = run(it.check);
      if (!r.ok || r.out !== it.expect) err(it.id, `計算が一致しない 期待: ${it.expect} 実際: ${r.out}`);
    }
  }
}
console.log(`\n日ごとの問題 ${ctx.window.DAILY.length}日分・${nD}問、本番形式のプール ${ctx.window.EXAM.length}問`);
console.log(`復習すべき解説${nR}件`);
console.log(`${course.length}章 / レッスン${nL} / 問題${nQ} — エラー${errors} 警告${warnings}`);
process.exit(errors ? 1 : 0);
