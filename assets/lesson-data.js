// The live lesson of one group. Every group has its own, so groups never disturb each other.
//   lessons/<group>/now                          { id, topic, title, at, on, step: 's0', kinds: 'draw,poll' }
//   lessons/<group>/steps/<lesson>/s0            { kind, open, shown, names, voting, result, data: the rest of the step as JSON }
//   lessons/<group>/who/<lesson>/s0/<student>    the key of the reply. It is random, so a reply has no owner that the class can see
//   lessons/<group>/replies/<lesson>/s0/<key>    { v, at } or { items, at } for a drawing. `off`: hidden by the teacher
//                                                { v: explanation, img: small picture, at } for Vibe coding
//   lessons/<group>/codes/<lesson>/s0/<key>      { code, prompt } of Vibe coding, downloaded only when somebody opens the work
//   lessons/<group>/names/<lesson>/s0/<key>      the name for this reply
//   lessons/<group>/votes/<lesson>/s0/<student>  the key of the chosen reply
//   lessons/<group>/present/<lesson>/<student>   { name, at, on }
// The next lesson of the group takes the place of the old one, so old drawings do not fill the database.
import { currentUser, follow, now, read, stay, uid, write } from './store.js';
import { fit } from './patch.js';

export const KINDS = ['explain', 'draw', 'vibe', 'question', 'poll', 'cloud', 'text', 'game'];
const FLAGS = { open: true, shown: false, names: false, voting: false, result: false };
const LONG = 6 * 36e5; // a lesson that nobody ended is over after 6 hours
const user = currentUser(), teacher = user?.role === 'teacher';
const good = (id) => /^[a-z0-9-]{1,40}$/.test(id || '');
const root = (l) => `lessons/${l.group}`, spot = (l, i) => `${l.id}/s${i}`;
/** Many changes at once become one call, and then at most three calls a second: thirty students draw at the same time. */
const calmly = (f) => { let on = false, last = 0; return () => { if (on) return; on = true; const wait = last + 300 - Date.now(), go = () => { on = false; last = Date.now(); f(); }; if (wait > 0) setTimeout(go, wait); else Promise.resolve().then(go); }; };
const later = (f) => { let on = false; return () => { if (!on) { on = true; Promise.resolve().then(() => { on = false; f(); }); } }; };

// ---------- the lesson ----------
const open = new Map(); // group → { head, steps, lesson, ready, cbs, stop }
const stepOf = ({ data, ...flags }) => { let rest = {}; try { rest = JSON.parse(data || '{}'); } catch { /* a broken step stays empty */ } return { ...rest, ...flags }; };
/** One lesson as the pages see it. `raw` is a step for a student and { s0, s1 } for the teacher. */
function lessonFrom(group, head, raw) {
  if (!head?.id || !raw) return null;
  const over = !head.on || now() - head.at > LONG, step = +head.step.slice(1), kinds = head.kinds.split(','), l = { id: head.id, group, topic: head.topic || '', title: head.title || '', at: head.at, step, count: kinds.length, kinds, over };
  if (!teacher) return over ? null : { ...l, now: stepOf(raw) };
  const steps = kinds.map((kind, i) => stepOf(raw[`s${i}`] || { kind }));
  return { ...l, steps, now: steps[step] };
}
const stepsAt = (group, head) => `lessons/${group}/steps/${head.id}${teacher ? '' : `/${head.step}`}`;

/** The lesson of a group while somebody watches it, otherwise null. The teacher also gets the last lesson after its end, with over: true. */
export const lessonOf = (groupId) => open.get(groupId)?.lesson || null;

/** Calls cb(lesson or null) now and after every change of the lesson or its current step. → a function that stops it */
export function watchLesson(groupId, cb) {
  if (!good(groupId)) { cb(null); return () => {}; }
  let w = open.get(groupId);
  const call = (l) => cb(l);
  if (w) { w.cbs.add(call); if (w.ready) cb(w.lesson); }
  else {
    open.set(groupId, w = { cbs: new Set([call]), lesson: null, ready: false, stop: null });
    let head = null, steps = null, at = '', offSteps = null;
    const tell = (lesson) => { w.lesson = lesson; w.ready = true; [...w.cbs].forEach((f) => f(lesson)); };
    const offHead = follow(`lessons/${groupId}/now`, (value) => {
      head = value;
      const next = head?.on || (teacher && head) ? stepsAt(groupId, head) : '';
      if (next === at) { if (steps) tell(lessonFrom(groupId, head, steps)); else if (!next) tell(null); return; }
      offSteps?.(); offSteps = steps = null; at = next;
      if (!next) { tell(null); return; }
      // a student hears about a new step only together with its text
      const off = follow(next, (raw) => { if (at !== next) return; steps = raw; if (raw) tell(lessonFrom(groupId, head, raw)); });
      if (at === next) offSteps = off; else off();
    });
    w.stop = () => { offHead(); offSteps?.(); };
  }
  return () => { w.cbs.delete(call); if (!w.cbs.size && open.get(groupId) === w) { open.delete(groupId); w.stop(); } };
}
/** The lesson as it is now, also when nobody watches it. */
async function current(groupId) {
  if (!good(groupId)) return null;
  if (open.get(groupId)?.ready) return lessonOf(groupId);
  try { const head = await read(`lessons/${groupId}/now`); return head?.on || (teacher && head) ? lessonFrom(groupId, head, await read(stepsAt(groupId, head))) : null; } catch { return null; }
}

/** Teacher. A step is { kind, ...anything the page needs }. The flags open, shown, names, voting, result may be in it too. → promise of the id, or '' */
export async function startLesson(groupId, { topic = '', title = '', steps = [] }) {
  if (!teacher || !good(groupId) || !steps.length || steps.length > 60 || steps.some((s) => !KINDS.includes(s.kind))) return '';
  const id = uid(), all = {};
  steps.forEach(({ kind, ...rest }, i) => {
    const flags = { ...FLAGS, open: kind !== 'explain', shown: kind === 'game' }; // the race of the teams is for everybody
    for (const k of Object.keys(FLAGS)) if (k in rest) { flags[k] = Boolean(rest[k]); delete rest[k]; }
    all[`s${i}`] = { kind, ...flags, data: JSON.stringify(rest) };
  });
  return await write({ [`lessons/${groupId}`]: { steps: { [id]: all }, now: { id, topic, title: String(title).slice(0, 200), at: now(), on: true, step: 's0', kinds: steps.map((s) => s.kind).join(',') } } }) ? id : '';
}
/** Teacher. → promise of true or false, as the next two */
export async function goTo(groupId, stepIndex) {
  const l = teacher && await current(groupId);
  return Boolean(l && !l.over && Number.isInteger(stepIndex) && stepIndex >= 0 && stepIndex < l.count) && write({ [`${root(l)}/now/step`]: `s${stepIndex}` });
}
/** Changes the current step: { open: false } stops the answers, { shown: true } shows them to the class, { names: true } with names, { voting: true } lets the class vote, { result: true } shows the votes. Other fields are a text, a number, true or false. */
export async function patchStep(groupId, fields) {
  const l = teacher && await current(groupId), all = Object.entries(fields);
  if (!l || l.over || !all.length || all.some(([k, v]) => !/^\w{1,30}$/.test(k) || ['kind', 'data'].includes(k) || (v !== null && typeof v === 'object'))) return false;
  return write(Object.fromEntries(all.map(([k, v]) => [`${root(l)}/steps/${spot(l, l.step)}/${k}`, v])));
}
/** Teacher: a new vote for the replies of the current step, without the votes from before. → promise of true or false */
export async function newVote(groupId) {
  const l = teacher && await current(groupId);
  if (!l || l.over) return false;
  const at = spot(l, l.step), step = `${root(l)}/steps/${at}`;
  return write({ [`${root(l)}/votes/${at}`]: null, [`${step}/result`]: false, [`${step}/voting`]: true, [`${step}/open`]: false });
}
/** Students go out at once. The teacher can look at the replies until the next lesson of this group starts. */
export async function endLesson(groupId) {
  const l = teacher && await current(groupId);
  return Boolean(l) && write({ [`${root(l)}/now/on`]: false });
}

// ---------- replies of a student ----------
const mine = new Map(); // place → promise of { key, sent }: the own reply that the database has
const list = (items) => Object.entries(items || {}).sort((a, b) => a[0] - b[0]).map((x) => x[1]).filter(Boolean);
const PICTURE = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/;
const valueOf = (r, kind) => (kind === 'draw' ? list(r?.items) : kind === 'vibe' ? { text: String(r?.v ?? ''), img: PICTURE.test(r?.img || '') ? r.img : '' } : r?.v ?? null);
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(14)), (b) => (b % 36).toString(36)).join('');
/** The value as the database accepts it, or null. */
function flat(v) {
  if (typeof v === 'string') return v.trim().slice(0, 600) || null;
  if (typeof v === 'boolean' || Number.isFinite(v)) return v;
  const all = v && typeof v === 'object' ? Object.entries(v).filter(([, x]) => x !== null && x !== undefined) : [];
  if (!all.length || all.length > 20 || all.some(([k, x]) => !/^\w{1,20}$/.test(k) || (typeof x !== 'string' && typeof x !== 'boolean' && !Number.isFinite(x)))) return null;
  const short = all.map(([k, x]) => [k, typeof x === 'string' ? x.slice(0, 200) : x]);
  return Array.isArray(v) ? short.map((x) => x[1]) : Object.fromEntries(short);
}
function own(l, i) {
  const at = spot(l, i);
  if (!mine.has(at)) mine.set(at, (async () => {
    const key = await read(`${root(l)}/who/${at}/${user.id}`);
    return { key, r: key ? await read(`${root(l)}/replies/${at}/${key}`) : null };
  })().then((x) => ({ key: x.key, sent: list(x.r?.items).map((s) => JSON.stringify(s)), r: x.r }), (err) => { mine.delete(at); throw err; }));
  return mine.get(at);
}
/** The own saved reply, or null. Wait for it before a board opens, so a reload never wipes the drawing. */
export async function myReply(lesson, stepIndex) {
  mine.delete(spot(lesson, stepIndex)); // another device may have changed it
  const { key, r } = await own(lesson, stepIndex).catch(() => ({}));
  return key && r ? valueOf(r, lesson.kinds[stepIndex]) : null;
}
/** The student may answer this step now. */
async function answering(l, i) { const c = user && !teacher && l && await current(l.group); return c && c.id === l.id && c.step === i && c.now.open ? c : null; }

/**
 * Student: saves or changes the own reply to the current step. A text, a number, true or false, or a flat record such as { given, ok }. For a drawing it is the list of strokes, for Vibe coding { text, img, code, prompt }.
 * A work of Vibe coding also stays in the works of the student after the lesson.
 * → promise of true when the database has it, false when it is not allowed (the teacher stopped the answers). Without the internet it waits.
 */
export async function reply(lesson, stepIndex, value) {
  if (!await answering(lesson, stepIndex)) return false;
  const draw = lesson.kinds[stepIndex] === 'draw', vibe = lesson.kinds[stepIndex] === 'vibe', v = draw ? value : flat(vibe ? value.text : value), at = spot(lesson, stepIndex), base = root(lesson);
  if (draw ? !Array.isArray(v) : v === null) return false;
  for (let turn = 0; turn < 2; turn++) {
    const me = await own(lesson, stepIndex).catch(() => null);
    if (!me) return false;
    const first = !me.key, changes = {};
    if (first) { me.key = newKey(); changes[`${base}/who/${at}/${user.id}`] = me.key; changes[`${base}/names/${at}/${me.key}`] = user.name.slice(0, 100); }
    const to = `${base}/replies/${at}/${me.key}`;
    if (first || !draw) changes[`${to}/at`] = now();
    if (draw) { // only the strokes that changed go over the network
      const all = fit(v), next = all.map((x) => JSON.stringify(x));
      for (let n = 0; n < Math.max(next.length, me.sent.length); n++) if (next[n] !== me.sent[n]) changes[`${to}/items/${n}`] = all[n] || null;
      me.sent = next;
    } else changes[`${to}/v`] = v;
    if (vibe) {
      const code = { code: value.code, prompt: String(value.prompt || '').slice(0, 3000) }, work = `${user.id}/lesson-${lesson.id}-s${stepIndex}`;
      Object.assign(changes, { [`${to}/img`]: PICTURE.test(value.img || '') && value.img.length <= 40000 ? value.img : null, [`${base}/codes/${at}/${me.key}`]: code });
      Object.assign(changes, { [`codes/${work}`]: code, [`works/${work}`]: { name: user.name.slice(0, 100), title: `Lesson: ${lesson.now.text || 'Vibe coding'}`.slice(0, 80), topicName: lesson.title.slice(0, 200), at: now() } });
    }
    if (!Object.keys(changes).length || await write(changes)) return true;
    mine.delete(at);
    if (!first) return false; // otherwise another device of this student was faster: its key is taken in the second turn
  }
  return false;
}
/** The code of one work of Vibe coding: { code, prompt } or null. Without `replyId` the own one. */
export async function codeOf(lesson, stepIndex, replyId = '') {
  const key = replyId || (await own(lesson, stepIndex).catch(() => ({}))).key;
  return key ? read(`${root(lesson)}/codes/${spot(lesson, stepIndex)}/${key}`).catch(() => null) : null;
}
/** Student: one vote for a reply of somebody else. A second vote takes the place of the first, null takes it back. → promise of true or false */
export async function vote(lesson, stepIndex, replyId) {
  const c = user && !teacher && await current(lesson.group);
  if (!c || c.id !== lesson.id || c.step !== stepIndex || !c.now.shown || !c.now.voting) return false;
  if (replyId !== null && (!/^[a-z0-9-]{8,40}$/.test(replyId) || (await own(lesson, stepIndex).catch(() => ({}))).key === replyId)) return false;
  return write({ [`${root(lesson)}/votes/${spot(lesson, stepIndex)}/${user.id}`]: replyId });
}

// ---------- replies of the group ----------
const seen = new Map(); // place → what is known about its replies
/** What this person may read about a step. A student gets the replies of the others only when the teacher shows them. */
function wanted(l, i, key) {
  const at = spot(l, i), path = (x) => `${root(l)}/${x}/${at}`;
  if (teacher) return { replies: path('replies'), names: path('names'), who: path('who'), votes: path('votes') };
  if (l.step !== i) return {};
  const s = l.now;
  return { key: `${path('who')}/${user.id}`, ...(s.shown ? { replies: path('replies') } : key && { one: `${path('replies')}/${key}` }), ...(s.shown && s.names && { names: path('names') }), ...(s.shown && s.result ? { votes: path('votes') } : s.voting && { vote: `${path('votes')}/${user.id}` }) };
}
/** Follows the replies, names and votes of one step: calls cb(replies) now and after every change. → a function that stops it */
export function watchReplies(lesson, stepIndex, cb) {
  const at = spot(lesson, stepIndex), on = new Map(); let data = {}, l = lesson, over = false;
  const tell = calmly(() => { if (over || [...on.keys()].some((k) => !(k in data))) return; seen.set(at, { data, kind: lesson.kinds[stepIndex], on }); cb(replies(lesson, stepIndex)); });
  function plan() {
    const want = wanted(l, stepIndex, data.key);
    for (const [k, x] of on) if (want[k] !== x.path) { x.off?.(); on.delete(k); delete data[k]; }
    for (const [k, path] of Object.entries(want)) if (!on.has(k)) {
      const x = { path, off: null };
      on.set(k, x);
      x.off = follow(path, (v) => { if (over || on.get(k) !== x) return; data = { ...data, [k]: v }; if (k === 'key') plan(); tell(); });
      if (over || on.get(k) !== x) x.off();
    }
    tell();
  }
  const offLesson = watchLesson(lesson.group, (next) => { if (over || (next && next.id !== lesson.id)) return; if (next) { l = next; plan(); } });
  return () => { over = true; offLesson(); on.forEach((x) => x.off?.()); on.clear(); if (seen.get(at)?.on === on) seen.delete(at); };
}
/** → [{ id, value, own, off, at, name?, student? }] while watchReplies() works. A student gets `name` only when the teacher shows names. */
export function replies(lesson, stepIndex) {
  const { data = {}, kind } = seen.get(spot(lesson, stepIndex)) || {};
  const all = data.replies || (data.one && data.key ? { [data.key]: data.one } : {}), student = Object.fromEntries(Object.entries(data.who || {}).map(([id, key]) => [key, id]));
  return Object.entries(all).map(([id, r]) => ({ id, value: valueOf(r, kind), own: id === data.key, off: Boolean(r.off), at: r.at || 0, ...(data.names?.[id] && { name: data.names[id] }), ...(student[id] && { student: student[id] }) }))
    .filter((r) => teacher || r.own || !r.off).sort((a, b) => (a.id < b.id ? -1 : 1)); // keys are random, so the order says nothing about the students
}
/** → { counts: { <reply>: n }, mine: <reply> or '' }. A student gets the counts when the step has result: true. */
export function votes(lesson, stepIndex) {
  const { data = {} } = seen.get(spot(lesson, stepIndex)) || {}, counts = {};
  Object.values(data.votes || {}).forEach((key) => { if (data.replies?.[key] && !data.replies[key].off) counts[key] = (counts[key] || 0) + 1; }); // a hidden reply cannot win
  return { counts, mine: data.vote || data.votes?.[user?.id] || '' };
}
/** Teacher: takes a bad reply away from the screens of the class, or brings it back. */
export const hideReply = async (lesson, stepIndex, replyId, off = true) => teacher && write({ [`${root(lesson)}/replies/${spot(lesson, stepIndex)}/${replyId}/off`]: off || null });

// ---------- who is here ----------
const here = new Map();
/** Student: "I am in the lesson". → a function to call when the page of the lesson closes */
export const join = (lesson) => (!user || teacher ? () => {} : stay(`${root(lesson)}/present/${lesson.id}/${user.id}`, { name: user.name.slice(0, 100), at: now() }));
/** Teacher: [{ id, name, on }] of everybody who joined, while watchPresent() works. `on` is false when the page is closed. */
export const present = (lesson) => here.get(lesson.id) || [];
/** Teacher: calls cb(present) now and after every change. → a function that stops it */
export function watchPresent(lesson, cb) {
  if (!teacher) return () => {};
  const off = follow(`${root(lesson)}/present/${lesson.id}`, (v) => { here.set(lesson.id, Object.entries(v || {}).map(([id, p]) => ({ id, name: p.name || 'Student', on: Boolean(p.on) })).sort((a, b) => a.name.localeCompare(b.name))); cb(present(lesson)); });
  return () => { off(); here.delete(lesson.id); };
}
