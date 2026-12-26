// Turns section.json of a pair into topics of the same shape as the topics of Solids.
// Then questions, videos, the live lesson, the teacher page and the AI chat work with them in the same way.
import { calc, compile, fill } from './expr.js';
import { SECTIONS } from './config.js';
import { plain } from './ui.js';
import { register } from '../solids/topics.js';

const ROOT = new URL('../', import.meta.url);
/** Folders of the finished sections: 'integrals', 'probability', … */
export const FOLDERS = SECTIONS.map((s) => /^sections\/([\w-]+)\/$/.exec(s.url)?.[1]).filter(Boolean);
const folderOf = (topicId) => (String(topicId).includes('/') ? String(topicId).split('/')[0] : '');

const reading = {};
/** → { title, team, topics }. The topics are also added to the common list. */
export const loadSection = (folder) => (reading[folder] ||= (async () => {
  const base = new URL(`sections/${folder}/`, ROOT), data = await (await fetch(new URL('section.json', base), { cache: 'no-cache' })).json();
  if (!data.sheet?.length) data.sheet = data.topics.flatMap((t) => (t.formulas || []).map((f) => ({ name: f.name, tex: f.tex, tip: f.why || '' })));
  data.topics = data.topics.map((t) => topicFrom(t, folder, data.title, base));
  register(data.title, data.topics.filter((t) => t.data.ready));
  return data;
})().catch((err) => { delete reading[folder]; throw err; }));
export const loadSections = () => Promise.all(FOLDERS.map((f) => loadSection(f).catch((err) => console.error(f, err))));
/** Makes sure that the topic of a question or of a live task is known. */
export const loadTopic = async (topicId) => { const f = folderOf(topicId); if (f && FOLDERS.includes(f)) await loadSection(f); };

const words = (say) => plain(say).length;
/** Reading time sets the length of a step. The number of the step goes to the picture as `s`. */
export const timed = (steps, first = 0) => steps.map((s, i) => ({ ...s, to: { s: i + first, ...s.to }, ms: s.ms || Math.max(2800, 1300 + words(s.say) * 55) }));
/** A dot has the coordinates of the graph, or of the sheet 400 × 300. A photo has percents. */
function placeOf(scene, [x, y]) {
  if (!scene) return [x, y];
  if (!scene.x) return [x / 4, y / 3];
  const [a, b] = scene.x.map((v) => calc(v)), [c, d] = scene.y.map((v) => calc(v));
  return [((16 + ((x - a) / (b - a)) * 868) / 900) * 100, ((504 - ((y - c) / (d - c)) * 488) / 520) * 100];
}

function topicFrom(t, folder, section, base) {
  const id = `${folder}/${t.id}`, key = `${folder}_${t.id}`; // "/" cannot be in a name of a database record
  const list = (x) => x || [];
  const topic = {
    section: true, id, key, name: t.title, part: section, data: t, base,
    intro: plain(t.intro), formulas: list(t.formulas).map((f) => [plain(f.name), plain(`$${f.tex.replace(/\\begin\{aligned\}|\\end\{aligned\}|\\\\\[\d+pt\]|&/g, ' ')}$`), '']), terms: list(t.terms).map((x) => [plain(x.word), plain(x.text)]),
    shorts: list(t.stories).map((s) => ({ ...s, steps: timed(s.steps) })),
    videos: list(t.videos).map((v, i) => { const [, title, by] = /^(.*?)\s*\(([^()]+)\)$/.exec(v.title) || [0, v.title, '']; return { id: `ready-${i}`, url: v.file ? new URL(v.file, base).href : v.url, title, ...(by && { by }), ...(v.cover && { cover: new URL(v.cover, base).href }) }; }),
    board: list(t.board).length ? t.board : [`Draw a picture for the topic "${t.title}" and explain it.`, 'blank'],
    kinds: { ready: ready(list(t.questions)) }
  };
  topic.pictures = list(t.dots).map((p) => ({ id: `${key}-${p.title}`, title: p.title, scene: p.scene, ...(p.file && { file: new URL(p.file, base).href }), dots: p.dots.map((d) => [...placeOf(p.scene, d.at), d.name, d.text, d.link || '']) }));
  list(t.make).forEach((m, i) => { topic.kinds[`make-${i + 1}`] = made(m); });
  topic.canMake = Boolean(t.make?.length);
  topic.first = list(t.questions).map((_, n) => ({ id: `${key}-${n + 1}`, topic: id, kind: 'ready', n, on: true, at: n }));
  return topic;
}

const asWrong = (all, count) => Object.fromEntries((all || []).map((m, i) => [`m${i}`, [count(m.answer), m.name, m.say && [{ say: m.say }]]]));
/** The questions that the pair wrote in section.json. */
function ready(all) {
  const at = (q) => all[q.n] || { text: 'This question was removed.', answer: 0 };
  return {
    section: true, name: 'Question of the topic', unit: '', text: (v, q) => at(q).text, answer: (v, q) => at(q).answer, unitOf: (q) => at(q).unit || '', options: (q) => at(q).options || null,
    work: (v, q) => at(q).explain?.at(-1)?.say || '', wrong: (v, q) => asWrong(at(q).mistakes, (a) => a), look: (v, q) => at(q).explain || [], see: (q) => at(q)
  };
}

/** Questions with new numbers: { name, vars, text, answer (or formula: "[[a*n]]x^{[[n-1]]}"), explain, mistakes, scene } with [[a*b]] inside the texts. */
function made(m) {
  const show = (v) => (s) => ({ ...s, say: fill(s.say, v) });
  return {
    section: true, name: m.name, unit: '', vars: m.vars, rule: m.if, text: (v) => fill(m.text, v), answer: (v) => (m.formula ? fill(m.formula, v) : +calc(m.answer, v).toFixed(4)), unitOf: () => m.unit || '', options: () => null,
    work: (v) => fill(m.explain.at(-1).say, v), wrong: (v) => asWrong((m.mistakes || []).map((x) => ({ ...x, name: fill(x.name, v), say: x.say && fill(x.say, v) })), (a) => (m.formula ? fill(a, v) : calc(a, v))), look: (v) => m.explain.map(show(v)), see: (q) => (m.scene ? { scene: { ...m.scene, start: { ...m.scene.start, ...q.v } } } : {})
  };
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];
/** Numbers for a new question. `if` says which numbers fit together. */
export function numbersFor(kind) {
  for (let i = 0; i < 200; i++) { const v = Object.fromEntries(Object.entries(kind.vars).map(([k, all]) => [k, pick(all)])); if (!kind.rule || compile(kind.rule)(v)) return v; }
  return Object.fromEntries(Object.entries(kind.vars).map(([k, all]) => [k, all[0]]));
}
