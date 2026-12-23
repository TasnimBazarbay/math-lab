// Checks the files of all pairs: node tools/check.mjs [folder]
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..', 'sections');
const only = process.argv[2];
let bad = 0;
const web = (u) => { try { return /^https?:$/.test(new URL(u).protocol); } catch { return false; } };

for (const dir of fs.readdirSync(root).filter((d) => fs.statSync(path.join(root, d)).isDirectory() && (!only || d === only))) {
  const problems = [], say = (where, text) => problems.push(`${where}: ${text}`);
  let s = null;
  try { s = JSON.parse(fs.readFileSync(path.join(root, dir, 'section.json'), 'utf8')); } catch (err) { say('section.json', `cannot be read. ${err.message}`); }
  if (s) {
    const list = (x, where) => { if (x === undefined) return []; if (Array.isArray(x)) return x; say(where, 'must be a list in [ ]'); return []; };
    const file = (f, where) => { if (typeof f !== 'string' || f.includes('..') || !fs.existsSync(path.join(root, dir, f))) say(where, `there is no file "${f}"`); };
    const text = (t, where) => {
      if (typeof t !== 'string' || !t.trim()) return say(where, 'the text is empty');
      if (/[\f\t\v\b\r]/.test(t)) say(where, 'a formula lost its backslash. Write \\\\frac, not \\frac');
      if ((t.match(/\$/g) || []).length % 2) say(where, 'one $ has no pair');
      if (/[а-яёәғқңөұүһі]/i.test(t)) say(where, 'must be in English');
    };
    if (!s.title || !Array.isArray(s.team) || !Array.isArray(s.topics) || !s.topics.length) say('section.json', 'title, team and topics are required');
    const ids = new Set();
    for (const t of list(s.topics, 'topics')) {
      const w = t.id || '?';
      if (!/^[a-z0-9-]+$/.test(w)) say(w, 'id may have only small letters, numbers and "-"');
      if (ids.has(w)) say(w, 'two topics have the same id'); ids.add(w);
      if (t.ready) { text(t.intro, `${w} intro`); if (!list(t.questions, `${w} questions`).length) say(w, 'a ready topic needs questions'); }
      list(t.formulas, `${w} formulas`).forEach((f, i) => { text(f.name, `${w} formula ${i + 1}`); text(f.tex, `${w} formula ${i + 1}`); });
      list(t.terms, `${w} terms`).forEach((f, i) => { text(f.word, `${w} term ${i + 1}`); text(f.text, `${w} term ${i + 1}`); });
      list(t.examples, `${w} examples`).forEach((x, i) => { text(x.task, `${w} example ${i + 1}`); const st = list(x.steps, `${w} example ${i + 1}`); if (!st.length) say(`${w} example ${i + 1}`, 'needs steps'); st.forEach((y) => text(y, `${w} example ${i + 1}`)); });
      list(t.pictures, `${w} pictures`).forEach((p) => { file(p.file, `${w} picture`); text(p.caption, `${w} picture`); });
      list(t.videos, `${w} videos`).forEach((v) => { text(v.title, `${w} video`); if (!/(?:youtu\.be\/|v=|shorts\/|embed\/)[\w-]{11}/.test(v.url || '')) say(`${w} video`, 'the link must be a YouTube video'); });
      list(t.tools, `${w} tools`).forEach((x) => { text(x.name, `${w} tool`); if (!web(x.url)) say(`${w} tool`, 'the link must start with https://'); });
      list(t.graph, `${w} graph`);
      list(t.questions, `${w} questions`).forEach((q, i) => {
        const at = `${w} question ${i + 1}`;
        text(q.text, at);
        if (q.options) { if (list(q.options, at).length < 2) say(at, 'needs 2 or more options'); q.options.forEach?.((o) => text(o, at)); if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) say(at, 'answer is the number of the right option, counted from 0'); } else if (typeof q.answer !== 'number') say(at, 'answer must be a number without quotes');
        if (!q.graph?.length && !q.picture) say(at, 'needs a graph (better) or a picture');
        if (q.picture) file(q.picture, at);
        const ex = list(q.explain, at); if (!ex.length) say(at, 'needs an explanation for a wrong answer (explain)'); ex.forEach((e) => text(e.say, at));
      });
    }
  }
  const topics = s?.topics || [];
  console.log(`${problems.length ? 'FIX ' : 'ok  '} ${dir.padEnd(14)} ready ${topics.filter((t) => t.ready).length} of ${topics.length}, questions ${topics.reduce((n, t) => n + (t.questions?.length || 0), 0)}`);
  problems.forEach((p) => console.log('      ' + p));
  bad += problems.length;
}
console.log(bad ? `\n${bad} problems to fix.` : '\nEverything is fine.');
process.exitCode = bad ? 1 : 0;
