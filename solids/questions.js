// Question bank: wording, right answers and typical mistakes for every topic.
// The answer is always computed by formula from the sizes. It is never guessed.
import { get, list, put, uid } from '../assets/store.js';
import { fmt, steps } from './text.js';
import { keyOf, topicOf, variantOf, variantsOf, startSizes } from './topics.js';
import { numbersFor } from '../assets/sections.js';
import { compile } from '../assets/expr.js';
import { isFormula, sameFormula } from '../assets/formula.js';

const CUSTOM = {
  name: 'My own question', text: (v, q) => q.text, answer: (v, q) => q.answer, work: (v, q) => `The answer is ${fmt(q.answer)}${q.unit ? ' ' + q.unit : ''}`,
  wrong: () => ({}), look: (v, q) => [...(q.hint ? [[q.hint, q.unfoldOnMistake ? { unfold: 1 } : {}]] : [])]
};
/** The same for the sections of the other pairs. `n` is the question whose picture stays, `options` are the choices, `fn` are functions for a graph. */
const lines = (q) => String(q.hint || '').split('\n').map((s) => s.trim()).filter(Boolean);
const first = (q) => (q.n === undefined ? null : topicOf(q.topic).kinds.ready.see(q)); // the question before the teacher changed it
const OWN = {
  section: true, name: 'My own question', text: (v, q) => q.text, answer: (v, q) => q.answer, unitOf: (q) => q.unit || '', options: (q) => (q.options?.length ? q.options : null),
  wrong: (v, q) => { const r = first(q); return r && r.answer === q.answer && String(r.options || '') === String(q.options || '') ? topicOf(q.topic).kinds.ready.wrong(v, q) : {}; }, // the same answer has the same mistakes
  work: (v, q) => lines(q).at(-1) || '', look: (v, q) => { const old = first(q)?.explain || []; return lines(q).map((say, i) => ({ ...old[i], say })); },
  see: (q) => { const r = first(q); if (r?.find && String(r.options) === String(q.options)) return r; if (q.fn) return { scene: graphOf(q.fn) }; return r && !q.bare ? { graph: r.graph, graph3d: r.graph3d, scene: r.scene, picture: r.picture } : {}; }
};
/** "x^2 - 4x; 2x + 1" → a picture with these graphs. A mistake in a formula throws an error. */
export function graphOf(text) {
  const all = text.split(';').map((s) => s.replace(/^\s*(?:y|f\(x\))\s*=/i, '').replace(/−/g, '-').replace(/(\d|\))\s*(?=[a-z(])/gi, '$1*').trim()).filter(Boolean).slice(0, 3);
  all.forEach((f) => { if (typeof compile(f)({ x: 1 }) !== 'number') throw new Error(f); });
  return { x: [-6, 6], y: [-5, 7], items: all.map((fn, i) => ({ fn, color: ['blue', 'orange', 'green'][i] })) };
}
/** A solution with one wrong step. Solids keep it in `find` of a topic, the other sections write it as a question with "find": true. */
const FIND = {
  name: 'Find the mistake', unit: '', text: (v, q) => topicOf(q.topic).find.task, options: (q) => topicOf(q.topic).find.steps, answer: (v, q) => topicOf(q.topic).find.wrong,
  wrong: () => ({}), work: (v, q) => topicOf(q.topic).find.why, look: (v, q) => [[`The first mistake is in step ${topicOf(q.topic).find.wrong + 1}.`, topicOf(q.topic).find.look || {}]]
};
export const isFind = (q) => q.kind === 'find' || Boolean(kindOf(q).section && kindOf(q).see(q).find);
export const kindOf = (q) => { const t = topicOf(q.topic); return q.kind === 'find' ? (t.find ? FIND : undefined) : q.kind === 'custom' ? (t.section ? OWN : CUSTOM) : t.kinds[q.kind]; };
export const kindsOf = (topic) => ({ ...topic.kinds, custom: topic.section ? OWN : CUSTOM });
/** Which 3D model the question shows, and its sizes. */
export function modelOf(q) {
  const t = topicOf(q.topic), k = kindOf(q), v = k.norm ? k.norm(q.v) : q.v;
  const variant = variantOf(t, q.model || k.type || t.type);
  return { type: variant.type, name: variant.name, dims: { ...startSizes(variant), ...(k.dims ? k.dims(v) : v) }, hide: Boolean(k.hide) };
}

export const sizesOf = (q) => { const k = kindOf(q); return k.norm ? k.norm(q.v) : q.v; };
export const answerOf = (q) => kindOf(q).answer(sizesOf(q), q);
/** The answer is a formula, for example 3x^2. `constant` means that + C belongs to it. */
export const isFormulaQ = (q) => !optionsOf(q) && typeof answerOf(q) === 'string';
export const optionsOf = (q) => kindOf(q).options?.(q) || null;
export const unitOf = (q) => (kindOf(q).section ? kindOf(q).unitOf(q) : q.kind === 'custom' ? q.unit || '' : `${kindOf(q).pi ? 'π ' : ''}${kindOf(q).unit}`);
export const workOf = (q) => { const k = kindOf(q); return k.section ? k.work(sizesOf(q), q) : `${k.work(sizesOf(q), q)}${q.kind === 'custom' || optionsOf(q) || k.unit === '°' ? '' : ' ' + k.unit}`; };
export function answerText(q, n = answerOf(q)) {
  if (optionsOf(q)) return optionsOf(q)[n] || '';
  if (typeof n === 'string') return `$${n}$`;
  const u = unitOf(q);
  const digits = !kindOf(q).section ? 2 : Math.abs(n * 1e4 - Math.round(n * 1e4)) < 1e-6 ? 4 : 3; // 0.0625 stays, 1/3 is 0.333
  return `${fmt(n, digits)}${u && !/^[π°]/.test(u) ? ' ' : ''}${u}`;
}
const neat = (n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;
/** `story` is the same task in other words, with the same numbers. */
export const questionText = (q) => (q.story || kindOf(q).text(sizesOf(q), q)) + (q.kind === 'custom' || kindOf(q).section || optionsOf(q) || neat(answerOf(q)) ? '' : ' Round to 2 decimal places.');

const bare = (s) => String(s).toLowerCase().replace(/[$\s^·*]+/g, '').replace(/²/g, '2').replace(/³/g, '3').replace(/pi/g, 'π');
/** Reads "30", "4,5", "1/2" and "35%", also with the unit of the question: "30 cm²", "30π". Anything else after the number, as in "15^2" or a wrong unit, gives null: then the site asks to write only the number. */
export function parseNumber(raw, unit = '') {
  const mixed = /^\s*(\d+)\s+(\d+)\s*\/\s*(\d+)\s*$/.exec(raw); // 1 1/2
  if (mixed && +mixed[3]) return +mixed[1] + mixed[2] / mixed[3];
  const s = String(raw).trim().replace(/(\d)\s+(?=\d{3}(?!\d))/g, '$1').replace(/(\d)\s+(?=\d)/g, '$1 ').replace(/\s+(?!\d)|(?<!\d)\s+/g, '').replace(/(\d),(\d)/g, '$1.$2').replace(/−/g, '-'), m = /^([+-]?(?:\d+\.?\d*|\.\d+))(?:\/([+-]?(?:\d+\.?\d*|\.\d+)))?(%)?(.*)$/i.exec(s);
  if (!m) return null;
  const rest = bare(m[4]), u = bare(unit);
  if (rest && rest !== u && !(u[0] === 'π' && (rest === 'π' || rest === u.slice(1)))) return null;
  const n = +m[1] / (m[2] ? +m[2] : 1) / (m[3] && !unit.includes('%') ? 100 : 1);
  return Number.isFinite(n) ? n : null;
}

const places = (n) => (/\.(\d+)$/.exec(String(n))?.[1] || '').length, near = (a, b) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b));
/** A whole answer must be exact: 717 is not 720. Other answers may be rounded: 0.33, 0.333 and 1/3 are the same answer, and so are 37.7 and 37.699. */
function sameNumber(value, right) {
  if (near(value, right)) return true;
  if (Number.isInteger(right) || !value) return false;
  const d = places(value), r = places(right), digits = String(Math.abs(value)).replace('.', '').replace(/^0+/, '').length;
  if ((d >= 2 || (d === 1 && digits >= 2)) && near(+right.toFixed(d), value)) return true;
  if (r >= 2 && d > r && near(+value.toFixed(r), right)) return true; // more digits than the saved answer
  return r >= 4 && d >= 2 && Math.abs(value - right) <= Math.max(Math.abs(right) < 0.1 ? 0 : 0.0011, Math.abs(right) * 0.002); // the steps before were rounded
}
const same = (a, b) => (typeof a === 'string' || typeof b === 'string' ? sameFormula(a, b) : sameNumber(a, b));

/** → { ok } or { ok: false, id, label } or { decimal: true } when π was multiplied out. */
export function check(q, value) {
  const right = answerOf(q), k = kindOf(q);
  if (optionsOf(q)) { const own = value === right ? null : Object.entries(k.wrong(sizesOf(q), q)).find(([, w]) => w[0] === value); return value === right ? { ok: true } : { ok: false, id: own ? own[0] : 'other', label: own?.[1][1] || `Chose: ${optionsOf(q)[value]}` }; }
  if (typeof right === 'string') {
    const hit = Object.entries(k.wrong(sizesOf(q), q)).find(([, w]) => same(value, String(w[0]))), more = /\+\s*C$/.test(right);
    if (more ? /C/.test(value) && sameFormula(value, right, true) : same(value, right)) return { ok: true };
    if (more && sameFormula(value, right, true)) return { ok: false, id: 'other', label: 'Forgot the constant $C$' };
    if (!hit && sameFormula(value, right, more, true)) return { ok: false, id: 'other', label: 'It does not work for every $x$' };
    return hit ? { ok: false, id: hit[0], label: hit[1][1] } : { ok: false, id: 'other', label: 'Other mistake' };
  }
  if (same(value, right)) return { ok: true };
  if (k.pi && Math.abs(value - right * Math.PI) < Math.max(0.6, right * 0.005)) return { decimal: true };
  const hit = Object.entries(k.wrong(sizesOf(q), q)).find(([, w]) => same(value, w[0]) || (k.section && !Number.isInteger(w[0]) && Math.abs(value - w[0]) < 0.006 * Math.max(0.2, Math.abs(w[0]))));
  return hit ? { ok: false, id: hit[0], label: hit[1][1] } : { ok: false, id: 'other', label: 'Other mistake' };
}

/** Animated explanation: what the student did, then what is right. */
export function explain(q, id) {
  const k = kindOf(q), v = sizesOf(q), own = k.wrong(v, q)[id]?.[2];
  if (k.section) return [...(own || []), ...k.look(v, q)]; // first the mistake, then the right way
  return steps([...(own || k.look(v, q)), [q.kind === 'custom' ? `${workOf(q)}.` : `So: ${workOf(q)}.`]]);
}

// ---------- question bank ----------
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const LENGTHS = ['a', 'b', 'c', 'h', 'r', 'r2', 'l', 'd', 's', 'S'];

/** True when the right answer and every typical mistake are different numbers. */
function clear(q) {
  const all = [answerOf(q), ...Object.values(kindOf(q).wrong(sizesOf(q), q)).map((w) => w[0])];
  return all.every((n, i) => all.every((m, j) => i === j || !same(n, m)));
}

/** Makes a question that is not in the bank yet. */
export function makeQuestion(topicId, kind) {
  const topic = topicOf(topicId), known = new Set(list('questions').filter((x) => x.topic === topic.id && kindOf(x)).map(questionText));
  let q;
  if (topic.section) {
    const own = Object.keys(topic.kinds).filter((k) => topic.kinds[k].vars);
    if (!own.length || kind === 'ready') return { ...pick(topic.first), id: uid(), at: Date.now() };
    for (let i = 0; i < 80; i++) {
      const k = own.includes(kind) ? kind : pick(own);
      q = { id: uid(), topic: topic.id, kind: k, v: numbersFor(topic.kinds[k]), on: true, at: Date.now() };
      if (clear(q) && !known.has(questionText(q))) break;
    }
    return q;
  }
  for (let i = 0; i < 80; i++) {
    const k = kind && kind !== 'custom' ? kind : pick(Object.keys(topic.kinds)), zoom = pick([1, 1, 2, 3]);
    const v = Object.fromEntries(Object.entries(pick(topic.kinds[k].sizes)).map(([key, n]) => [key, LENGTHS.includes(key) ? n * zoom : n]));
    q = { id: uid(), topic: topic.id, kind: k, v, on: true, at: Date.now() };
    if (clear(q) && !known.has(questionText(q))) break;
  }
  return q;
}

/** The first questions of a topic exist until the teacher changes them. */
export function questions(topicId) {
  const topic = topicOf(topicId);
  const base = topic.section ? topic.first : topic.first.map(([kind, i], n) => ({ id: `${topic.id}-${n + 1}`, topic: topic.id, kind, v: topic.kinds[kind].sizes[i], on: true, at: n }));
  if (topic.find) base.push({ id: `${topic.id}-find`, topic: topic.id, kind: 'find', v: topic.find.v || {}, ...(topic.find.model && { model: topic.find.model }), on: true, at: 90 });
  const saved = new Map(list('questions').filter((q) => q.topic === topic.id).map((q) => [q.id, q]));
  const all = [...base.map((q) => saved.get(q.id) || q), ...[...saved.values()].filter((q) => !base.some((b) => b.id === q.id))];
  return all.filter((q) => !q.deleted && kindOf(q)).sort((a, b) => a.at - b.at);
}

/** A question that comes with the site. When the teacher deletes it, it is only marked. */
export const isBuiltIn = (q) => q.id.startsWith(`${keyOf(q.topic)}-`);

// ---------- fields for the teacher's editor ----------
const LABELS = { l: 'Generatrix', d: 'Distance', S: 'Area of the base', s: 'Area of one face' };
/** Sizes the teacher may change for a kind of question. */
export function fieldsOf(topic, kind, model) {
  const k = kindsOf(topic)[kind], variant = variantOf(topic, model || k.type || topic.type);
  const known = Object.fromEntries(variant.params.map((p) => [p.k, p]));
  if (kind === 'custom') return variant.params;
  const keys = k.edit || Object.keys(k.sizes[0]).filter((key) => key !== 'n' || new Set(k.sizes.map((v) => v.n)).size > 1);
  return keys.map((key) => ({ k: key, label: k.labels?.[key] || known[key]?.label || LABELS[key] || key, options: known[key]?.options }));
}
export function sizeProblem(q) {
  for (const [, n] of Object.entries(q.v)) if (typeof n === 'number' && !(n > 0 && n <= 200)) return 'Sizes must be more than 0 and at most 200.';
  const bad = kindOf(q).valid?.(q.v);
  if (bad) return bad;
  if (q.kind !== 'custom' && !Number.isFinite(answerOf(q))) return 'These sizes do not make a solid.';
  return '';
}
export { isFormula, variantsOf };
export const materialsOf = (topicId) => get('materials', keyOf(topicId)) || { id: keyOf(topicId), shorts: {} };
export const saveQuestion = (q) => put('questions', q);
