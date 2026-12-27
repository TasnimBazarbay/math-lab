// What one student has learned: the level of every topic, the questions to repeat, homework and the starting test.
// The record of a student: { q: { <question>: { r, t, d, day, k, i, c } }, lv: { <topic>: { i, l, r, n, t } }, hw, start, last }
import { list, mine, now, patchMine, put, uid } from './store.js';
import { myGroup } from './groups.js';
import { answerText, questions, questionText } from '../solids/questions.js';
import { keyOf, topicOf } from '../solids/topics.js';

export const LEVELS = ['Not started', 'Started', 'Halfway', 'Learned', 'Learned for good'];
const DAY = 864e5;
const dayOf = (t) => Math.floor((t - new Date(t).getTimezoneOffset() * 6e4) / DAY);

// ---------- when to repeat ----------
// FSRS decides it: the open algorithm of Anki, https://github.com/open-spaced-repetition/ts-fsrs (MIT).
let scheduler = null;
const loadScheduler = () => (scheduler ||= import('https://cdn.jsdelivr.net/npm/ts-fsrs@5.4.2/+esm').then((m) => ({ plan: m.fsrs({ enable_short_term: false, enable_fuzz: false, maximum_interval: 120 }), empty: m.createEmptyCard })).catch((err) => { console.error(err); scheduler = null; return null; }));
const pack = (c) => ({ due: +new Date(c.due), s: +c.stability.toFixed(3), f: +c.difficulty.toFixed(3), n: c.reps, x: c.lapses, was: +new Date(c.last_review) });
async function nextCard(old, ok, t) {
  const m = await Promise.race([loadScheduler(), new Promise((ok) => setTimeout(ok, 3000, null))]); // a slow network does not hold the answer
  if (!m) return { ...old, due: t + (ok ? Math.min(60, old ? (old.due - (old.was || t)) / DAY * 2.5 : 3) : 1) * DAY, was: t }; // without the internet: longer and longer steps
  const card = old?.s ? { due: new Date(old.due), stability: old.s, difficulty: old.f, elapsed_days: 0, scheduled_days: Math.round((old.due - old.was) / DAY), reps: old.n, lapses: old.x, learning_steps: 0, state: 2, last_review: new Date(old.was) } : m.empty(new Date(t));
  return pack(m.plan.next(card, new Date(t), ok ? 3 : 1).card);
}
/** Questions whose time has come: [{ id, i: topic }], the oldest first. */
export const dueNow = (rec = mine()) => Object.entries(rec.q || {}).filter(([, e]) => e.c && dayOf(e.c.due) <= dayOf(now())).sort((a, b) => a[1].c.due - b[1].c.due).map(([id, e]) => ({ id, i: e.i }));

// ---------- levels ----------
/** The goal of a topic: so many right answers and it is learned. 4 of 5 questions, but never more than 7. */
export const goalOf = (count) => Math.ceil(Math.min(8, count) * 0.8);
/** Halfway: half of the questions are right. Learned: the goal is reached. Learned for good: the student still remembers three of them on another day. */
function levelOf(topicId, q) {
  const all = questions(topicId).filter((x) => x.on), need = Math.min(8, all.length), seen = all.map((x) => q[x.id]).filter(Boolean);
  const r = seen.filter((e) => e.r).length, again = seen.filter((e) => e.r && e.d > 1).length;
  const l = !seen.length ? 0 : r >= goalOf(need) ? (again >= Math.min(3, need) ? 4 : 3) : r >= need / 2 ? 2 : 1;
  return { i: topicId, l, r: Math.min(r, need), n: need, t: now() };
}

/** How far the goal of a topic is: { r: right, n: the goal, all: questions in the topic, l: level }. */
export const doneOf = (topicId) => { const lv = mine().lv?.[keyOf(topicId)], all = questions(topicId).filter((x) => x.on).length, n = goalOf(all); return { r: Math.min(lv?.r || 0, n), n, all, l: lv?.l || 0 }; };

/** Every answer goes through here. → the new level when it went up, otherwise 0 */
export async function saveAnswer(user, q, { given, res, live = '', hw = null }) {
  const topic = topicOf(q.topic), k = keyOf(q.topic), t = now();
  put('answers', { id: uid(), owner: user.id, at: t, email: user.email, name: user.name, qid: q.id, topic: q.topic, ...(topic.section && { topicName: `${topic.part}: ${topic.name}`.slice(0, 200) }), text: questionText(q).slice(0, 800), kind: topic.section ? 'section' : q.kind, given: String(given).slice(0, 100), right: String(answerText(q)).slice(0, 300), ok: res.ok, mistake: res.label || '', live, ...(hw && { hw: hw.id }) });
  const old = mine().q?.[q.id], today = dayOf(t), first = old?.day !== today; // only the first answer of a day moves the date of the next repetition
  const e = { r: res.ok ? 1 : 0, t, day: today, d: res.ok && (first || !old?.right) ? (old?.d || 0) + 1 : old?.d || 0, right: res.ok || (!first && old?.right) ? 1 : 0, i: q.topic, c: first ? await nextCard(old?.c, res.ok, t) : old.c };
  const was = mine().lv?.[k]?.l || 0, lv = levelOf(q.topic, { ...mine().q, [q.id]: e });
  // a question with new numbers from a lesson is not in the list of the topic, so it cannot come back in Repeat
  const patch = { ...(questions(q.topic).some((x) => x.id === q.id) && { [`q/${q.id}`]: e }), [`lv/${k}`]: lv, last: mine().last?.i === q.topic ? { ...mine().last, t } : { i: q.topic, name: topic.name, t, tab: 'practice' } };
  if (hw) { const h = mine().hw?.[hw.id]?.[`q${hw.n}`]; const first = mine().hw?.[hw.id]?.q999, begun = Array.from({ length: hw.of }, (_, i) => mine().hw?.[hw.id]?.[`q${i}`]).some(Boolean);
    if (!h && (first || !begun)) patch[`hw/${hw.id}/q999`] = { r: (first?.r || 0) + (res.ok ? 1 : 0), n: (first?.n || 0) + 1 }; // q999 keeps the first tries: how many were right and how many there were
    Object.assign(patch, { [`hw/${hw.id}/q${hw.n}`]: { r: res.ok ? 1 : 0, n: (h?.n || 0) + 1 }, [`hw/${hw.id}/t`]: t }); if (!mine().hw?.[hw.id]?.end && Array.from({ length: hw.of }, (_, i) => i === hw.n || mine().hw?.[hw.id]?.[`q${i}`]).every(Boolean)) patch[`hw/${hw.id}/end`] = t; }
  patchMine(patch);
  dispatchEvent(new Event('mathlab:progress'));
  return lv.l > was ? lv.l : 0;
}
/** Opening a topic is enough to continue from it later: the same tab and the same question. */
export const visit = (topic, tab = 'learn', question = '') => {
  if (tab === 'practice') loadScheduler(); // ready before the first answer
  patchMine({ last: { i: topic.id, name: topic.name, t: now(), tab, ...(question && { q: question }) } });
};
/** The place where the student stopped, for every button "Continue". → { id, name, tab, url, learned } or null */
export function lastPlace(rec = mine()) {
  const { last } = rec;
  if (!last?.i) return null;
  const level = Object.values(rec.lv || {}).find((x) => x?.i === last.i)?.l || 0, tab = ['learn', 'explore', 'practice', 'vibe'].includes(last.tab) ? last.tab : level ? 'practice' : 'learn';
  return { id: last.i, name: last.name, tab, url: topicUrl(last.i, tab) + (tab === 'practice' && last.q ? `=${encodeURIComponent(last.q)}` : ''), learned: level >= 3 };
}

// ---------- homework ----------
/** Homework of this student: for the own group or for everybody. */
export const myHomework = () => list('homework').filter((h) => h.questions?.length && (!h.group || h.group === myGroup()));
/** → { done, right, of, end, late, first, t } of one student. `first`: right answers at the first try, null when it is not known. */
export function homeworkOf(h, rec = mine()) {
  const mark = rec.hw?.[h.id] || {}, all = h.questions.map((_, i) => mark[`q${i}`]).filter(Boolean);
  return { done: all.length, right: all.filter((x) => x.r).length, of: h.questions.length, end: mark.end || 0, late: Boolean(mark.end && mark.end > h.due), t: mark.t || 0, first: mark.q999 ? mark.q999.r : null };
}
export const dueText = (t) => new Date(t).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

// ---------- links ----------
export const topicUrl = (id, tab = 'learn', root = '') => { const [folder, t] = String(id).split('/'); return t ? `${root}sections/${folder}/index.html?t=${encodeURIComponent(t)}#${tab}` : `${root}solids/?t=${encodeURIComponent(id)}#${tab}`; };

/** Paper for a real success: a mastered topic, a finished homework, the end of a game. */
export async function celebrate() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try { const { default: confetti } = await import('https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.4/+esm'); confetti({ particleCount: 140, spread: 80, origin: { y: 0.7 }, colors: ['#1f61ec', '#92d9e2', '#f3d8e0', '#c9c1f5', '#0a7444'] }); } catch (err) { console.error(err); }
}
