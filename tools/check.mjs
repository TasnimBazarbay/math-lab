// Checks the files of all pairs: node tools/check.mjs [folder]
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..', 'sections');
const only = process.argv[2];
let bad = 0;

// The pictures, sliders and new questions are drawn here by the same code as on the site. It needs a few things of a browser.
const store = { getItem: (k) => (k === 'mathlab:demo' ? '1' : null), setItem() {}, removeItem() {}, key: () => null, length: 0 };
Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => ({ measureText: (t) => ({ width: t.length * 8 }) }) }) }, location: { protocol: 'http:', hostname: 'localhost', search: '?demo' }, localStorage: store, sessionStorage: store, addEventListener() {} });
const site = (f) => import(new URL(`../assets/${f}`, import.meta.url));
const { svgOf, scopeOf } = await site('plot.js'), { calc, compile, fill } = await site('expr.js'), { numbersFor } = await site('sections.js'), { isFormula, sameFormula } = await site('formula.js');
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
      list(t.videos, `${w} videos`).forEach((v) => { text(v.title, `${w} video`); if (v.file) { file(v.file, `${w} video`); if (v.cover) file(v.cover, `${w} video`); } else if (!/(?:youtu\.be\/|v=|shorts\/|embed\/)[\w-]{11}/.test(v.url || '')) say(`${w} video`, 'the link must be a YouTube video'); });
      list(t.tools, `${w} tools`).forEach((x) => { text(x.name, `${w} tool`); if (!web(x.url)) say(`${w} tool`, 'the link must start with https://'); });
      list(t.graph, `${w} graph`);
      const draw = (scene, state, where) => { try { const svg = svgOf(scene, { s: 0, ...scene.start, ...state }, 600, 420); if (/NaN|undefined|Infinity/.test(svg)) say(where, 'the picture has a number that cannot be drawn'); } catch (err) { say(where, `the picture is not drawn. ${err.message}`); } };
      const steps = (scene, all, where) => { const now = {}; all.forEach((x, i) => { Object.assign(now, x.set, x.to); draw(scene, { ...now, s: i }, `${where} step ${i + 1}`); }); };
      const stories = list(t.stories, `${w} stories`);
      stories.forEach((x) => { const at = `${w} story "${x.title}"`; text(x.title, at); if (!x.id || !x.scene) say(at, 'needs id and scene'); else { if (!list(x.steps, at).length) say(at, 'needs steps'); x.steps.forEach((y) => text(y.say, at)); steps(x.scene, x.steps, at); } });
      list(t.formulas).forEach((f) => { if (f.why) text(f.why, `${w} formula "${f.name}"`); if (f.story && !stories.some((x) => x.id === f.story)) say(`${w} formula "${f.name}"`, `there is no story "${f.story}"`); });
      list(t.models, `${w} models`).forEach((m) => {
        const at = `${w} model "${m.name}"`;
        text(m.name, at); if (m.about) text(m.about, at);
        if (m.graph) return;
        if (!m.scene || !m.params?.length) return say(at, 'needs scene and params');
        const start = Object.fromEntries(m.params.map((p) => [p.k, p.value]));
        for (const p of [null, ...m.params]) for (const end of p ? (p.options ? p.options.map((_, i) => i) : [p.min, p.max]) : [0]) {
          const v = { s: 0, runs: 0, hits: 0, ...m.scene.start, ...start };
          try { if (p) v[p.k] = calc(end, scopeOf(m.scene, v)); (m.calc || []).forEach(([name, how, res, on]) => { const c = scopeOf(m.scene, v); if (on === undefined || calc(on, c)) [name, how, res].forEach((x) => x && fill(x, c)); }); } catch (err) { say(at, err.message); }
          draw(m.scene, v, p ? `${at}, ${p.label} = ${end}` : at);
        }
      });
      list(t.make, `${w} make`).forEach((m) => {
        const at = `${w} new questions "${m.name}"`;
        text(m.name, at); text(m.text, at); if (!list(m.explain, at).length) return say(at, 'needs explain');
        const found = new Set();
        for (let i = 0; i < 40; i++) {
          const v = numbersFor({ vars: m.vars, rule: m.if });
          if (found.has(JSON.stringify(v))) continue; found.add(JSON.stringify(v));
          try {
            if (m.if && !compile(m.if)(v)) say(at, 'no numbers fit the rule "if"');
            if (m.formula) { const right = fill(m.formula, v); if (!isFormula(right)) say(at, `the formula "${right}" cannot be read`); (m.mistakes || []).forEach((x) => { const w = fill(x.answer, v); if (!isFormula(w) || sameFormula(w, right)) say(at, `the wrong answer "${w}" is right or cannot be read`); }); } else if (!Number.isFinite(calc(m.answer, v))) say(at, `no answer for ${JSON.stringify(v)}`);
            fill(m.text, v); m.explain.forEach((x) => fill(x.say, v)); (m.mistakes || []).forEach((x) => { if (!m.formula) calc(x.answer, v); fill(x.say || '', v); });
            if (m.scene) steps({ ...m.scene, start: { ...m.scene.start, ...v } }, [{}, ...m.explain], at);
          } catch (err) { say(at, err.message); break; }
        }
      });
      list(t.dots, `${w} dots`).forEach((p) => { const at = `${w} picture "${p.title}"`; text(p.title, at); if (p.file) file(p.file, at); else if (p.scene) draw(p.scene, {}, at); else say(at, 'needs scene or file'); if (!list(p.dots, at).length) say(at, 'needs dots'); p.dots.forEach((d) => { text(d.name, at); text(d.text, at); if (d.at?.length !== 2) say(at, 'every dot needs "at": [x, y]'); }); });
      if (t.board) text(t.board[0], `${w} board`);
      list(t.extras, `${w} extras`).forEach((x) => { text(x.name, `${w} extra`); file(String(x.url).split(/[?#]/)[0], `${w} extra "${x.name}"`); if (!['explore', 'practice', 'tools'].includes(x.tab)) say(`${w} extra "${x.name}"`, 'tab is explore, practice or tools'); });
      list(t.questions, `${w} questions`).forEach((q, i) => {
        const at = `${w} question ${i + 1}`;
        text(q.text, at);
        if (q.options) { if (list(q.options, at).length < 2) say(at, 'needs 2 or more options'); q.options.forEach?.((o) => text(o, at)); if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) say(at, 'answer is the number of the right option, counted from 0'); } else if (typeof q.answer === 'string') { if (!isFormula(q.answer)) say(at, `the formula "${q.answer}" cannot be read`); } else if (typeof q.answer !== 'number') say(at, 'answer must be a number without quotes or a formula in quotes');
        if (!q.graph?.length && !q.picture && !q.scene && !q.find) say(at, 'needs a graph, a scene or a picture');
        if (q.picture) file(q.picture, at);
        const ex = list(q.explain, at); if (!ex.length) say(at, 'needs an explanation for a wrong answer (explain)'); ex.forEach((e) => text(e.say, at));
        if (q.scene) steps(q.scene, [{}, ...ex], at);
        list(q.mistakes, at).forEach((m) => { text(m.name, `${at} mistake`); if (typeof m.answer !== typeof q.answer || m.answer === q.answer || (typeof q.answer === 'string' && (!isFormula(m.answer) || sameFormula(m.answer, q.answer)))) say(`${at} mistake "${m.name}"`, 'needs a wrong answer'); });
      });
    }
  }
  if (s?.page) if (!fs.existsSync(path.join(root, dir, s.page))) say('page', `there is no file "${s.page}"`);
  const topics = s?.topics || [];
  console.log(`${problems.length ? 'FIX ' : 'ok  '} ${dir.padEnd(14)} ready ${topics.filter((t) => t.ready).length} of ${topics.length}, questions ${topics.reduce((n, t) => n + (t.questions?.length || 0), 0)}${topics.some((t) => t.draft) ? `, drafts to check ${topics.filter((t) => t.draft).length}` : ''}`);
  problems.forEach((p) => console.log('      ' + p));
  bad += problems.length;
}
console.log(bad ? `\n${bad} problems to fix.` : '\nEverything is fine.');
process.exitCode = bad ? 1 : 0;
