// Question bank: wording, right answers and typical mistakes for every topic.
// The answer is always computed by formula from the sizes. It is never guessed.
import { get, list, put, uid } from '../assets/store.js';
import { fmt, steps } from './text.js';
import { topicOf, variantOf, variantsOf, startSizes } from './topics.js';

const CUSTOM = {
  name: 'My own question', text: (v, q) => q.text, answer: (v, q) => q.answer, work: (v, q) => `The answer is ${fmt(q.answer)}${q.unit ? ' ' + q.unit : ''}`,
  wrong: () => ({}), look: (v, q) => [...(q.hint ? [[q.hint, q.unfoldOnMistake ? { unfold: 1 } : {}]] : [])]
};
export const kindOf = (q) => (q.kind === 'custom' ? CUSTOM : topicOf(q.topic).kinds[q.kind]);
export const kindsOf = (topic) => ({ ...topic.kinds, custom: CUSTOM });
/** Which 3D model the question shows, and its sizes. */
export function modelOf(q) {
  const t = topicOf(q.topic), k = kindOf(q), v = k.norm ? k.norm(q.v) : q.v;
  const variant = variantOf(t, q.model || k.type || t.type);
  return { type: variant.type, name: variant.name, dims: { ...startSizes(variant), ...(k.dims ? k.dims(v) : v) }, hide: Boolean(k.hide) };
}

const sizesOf = (q) => { const k = kindOf(q); return k.norm ? k.norm(q.v) : q.v; };
export const answerOf = (q) => kindOf(q).answer(sizesOf(q), q);
export const optionsOf = (q) => kindOf(q).options?.() || null;
export const unitOf = (q) => (q.kind === 'custom' ? q.unit || '' : `${kindOf(q).pi ? 'π ' : ''}${kindOf(q).unit}`);
export const workOf = (q) => { const k = kindOf(q); return `${k.work(sizesOf(q), q)}${q.kind === 'custom' || optionsOf(q) || k.unit === '°' ? '' : ' ' + k.unit}`; };
export function answerText(q, n = answerOf(q)) {
  if (optionsOf(q)) return optionsOf(q)[n] || '';
  const u = unitOf(q);
  return `${fmt(n)}${u && !/^[π°]/.test(u) ? ' ' : ''}${u}`;
}
const neat = (n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;
/** `story` is the same task in other words, with the same numbers. */
export const questionText = (q) => (q.story || kindOf(q).text(sizesOf(q), q)) + (q.kind === 'custom' || optionsOf(q) || neat(answerOf(q)) ? '' : ' Round to 2 decimal places.');

/** Reads "30", "30π", "30 pi", "30 cm" or "4,5". Returns a number or null. */
export function parseAnswer(raw) {
  const s = String(raw).trim().toLowerCase().replace(/\s+/g, '').replace(',', '.').replace('−', '-').replace(/(?:°|times|faces|edges|(?:cm|m)(?:\^?[23]|[²³])?)$/, '').replace(/[·*]?(?:π|pi)$/, '');
  return /^-?\d+(?:\.\d+)?$/.test(s) ? Number(s) : null;
}

const same = (a, b) => Math.abs(a - b) < 0.005 * Math.max(1, Math.abs(b));

/** → { ok } or { ok: false, id, label } or { decimal: true } when π was multiplied out. */
export function check(q, value) {
  const right = answerOf(q), k = kindOf(q);
  if (optionsOf(q)) return value === right ? { ok: true } : { ok: false, id: 'other', label: `Chose: ${optionsOf(q)[value]}` };
  if (same(value, right)) return { ok: true };
  if (k.pi && Math.abs(value - right * Math.PI) < Math.max(0.6, right * 0.005)) return { decimal: true };
  const hit = Object.entries(k.wrong(sizesOf(q))).find(([, w]) => same(value, w[0]));
  return hit ? { ok: false, id: hit[0], label: hit[1][1] } : { ok: false, id: 'other', label: 'Other mistake' };
}

/** Animated explanation: what the student did, then what is right. */
export function explain(q, id) {
  const k = kindOf(q), v = sizesOf(q), own = k.wrong(v)[id]?.[2];
  return steps([...(own || k.look(v, q)), [q.kind === 'custom' ? `${workOf(q)}.` : `So: ${workOf(q)}.`]]);
}

// ---------- question bank ----------
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const LENGTHS = ['a', 'b', 'c', 'h', 'r', 'r2', 'l', 'd', 's', 'S'];

/** True when the right answer and every typical mistake are different numbers. */
function clear(q) {
  const all = [answerOf(q), ...Object.values(kindOf(q).wrong(sizesOf(q))).map((w) => w[0])];
  return all.every((n, i) => all.every((m, j) => i === j || !same(n, m)));
}

/** Makes a question that is not in the bank yet. */
export function makeQuestion(topicId, kind) {
  const topic = topicOf(topicId), known = new Set(list('questions').map(questionText));
  let q;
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
  const base = topic.first.map(([kind, i], n) => ({ id: `${topic.id}-${n + 1}`, topic: topic.id, kind, v: topic.kinds[kind].sizes[i], on: true, at: n }));
  const saved = new Map(list('questions').filter((q) => q.topic === topic.id).map((q) => [q.id, q]));
  const all = [...base.map((q) => saved.get(q.id) || q), ...[...saved.values()].filter((q) => !base.some((b) => b.id === q.id))];
  return all.filter((q) => !q.deleted && kindOf(q)).sort((a, b) => a.at - b.at);
}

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
export { variantsOf };
export const materialsOf = (topicId) => get('materials', topicId) || { id: topicId, shorts: {} };
export const saveQuestion = (q) => put('questions', q);
