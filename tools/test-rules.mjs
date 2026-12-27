// Checks firebase-rules.json without the internet: node tools/test-rules.mjs
// A small model of the database: it keeps a tree and asks the real rules before every reading and writing.
// It is not Firebase. It does not know limits, queries or the exact syntax that Firebase accepts.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const RULES = JSON.parse(fs.readFileSync(new URL('../firebase-rules.json', import.meta.url), 'utf8')).rules;
Object.defineProperty(String.prototype, 'matches', { value(re) { return re.test(this); } });
const split = (p) => String(p).split('/').filter(Boolean);
const dig = (tree, keys) => keys.reduce((v, k) => (v !== null && typeof v === 'object' ? v[k] ?? null : null), tree);
const clean = (v) => { if (v === null || typeof v !== 'object') return v ?? null; const all = Object.entries(v).map(([k, x]) => [k, clean(x)]).filter((x) => x[1] !== null); return all.length ? Object.fromEntries(all) : null; };
function put(tree, keys, value) {
  if (!keys.length) return clean(value) || {};
  const out = structuredClone(tree); let at = out;
  keys.slice(0, -1).forEach((k) => { at = at[k] && typeof at[k] === 'object' ? at[k] : (at[k] = {}); });
  at[keys.at(-1)] = clean(value);
  return clean(out) || {};
}

/** What the rules call data, newData and root. */
class Snap {
  constructor(tree, keys) { this.tree = tree; this.keys = keys; this.v = dig(tree, keys); }
  val() { return this.v; }
  child(p) { return new Snap(this.tree, [...this.keys, ...split(p)]); }
  parent() { if (!this.keys.length) throw new Error('no parent'); return new Snap(this.tree, this.keys.slice(0, -1)); }
  exists() { return this.v !== null; }
  hasChild(k) { return this.child(k).exists(); }
  hasChildren(all) { return all ? all.every((k) => this.hasChild(k)) : this.v !== null && typeof this.v === 'object'; }
  isString() { return typeof this.v === 'string'; }
  isNumber() { return typeof this.v === 'number'; }
  isBoolean() { return typeof this.v === 'boolean'; }
}
const made = new Map();
/** An error inside a rule means "no", as in Firebase. */
function ask(rule, vars, scope) {
  if (typeof rule === 'boolean') return rule;
  const names = [...Object.keys(vars), 'auth', 'root', 'data', 'newData', 'now'], id = `${names}|${rule}`;
  if (!made.has(id)) made.set(id, new Function(...names, `return (${rule});`));
  try { return made.get(id)(...Object.values(vars), scope.auth, scope.root, scope.data, scope.newData, Date.now()) === true; } catch { return false; }
}
/** The rule nodes from the top down to a path: [{ rule, keys, vars }]. */
function way(keys) {
  const out = [{ rule: RULES, keys: [], vars: {} }];
  for (const k of keys) {
    const { rule, keys: up, vars } = out.at(-1), wild = Object.keys(rule).find((x) => x.startsWith('$')), next = Object.hasOwn(rule, k) && !k.startsWith('.') ? rule[k] : wild && rule[wild];
    if (!next) break;
    out.push({ rule: next, keys: [...up, k], vars: next === rule[k] ? vars : { ...vars, [wild]: k } });
  }
  return out;
}

export class Db {
  constructor(tree = {}) { this.tree = clean(tree) || {}; }
  value(path) { return dig(this.tree, split(path)); }
  canRead(auth, path) {
    const root = new Snap(this.tree, []);
    return way(split(path)).some((n) => n.rule['.read'] !== undefined && ask(n.rule['.read'], n.vars, { auth, root, data: new Snap(this.tree, n.keys) }));
  }
  /** Saves all changes or nothing. → true or false */
  write(auth, changes) {
    let next = this.tree;
    for (const [p, v] of Object.entries(changes)) next = put(next, split(p), v);
    const root = new Snap(this.tree, []), scope = (keys) => ({ auth, root, data: new Snap(this.tree, keys), newData: new Snap(next, keys) });
    const valid = (n) => n.rule['.validate'] === undefined || dig(next, n.keys) === null || ask(n.rule['.validate'], n.vars, scope(n.keys));
    const deep = (n) => {
      const v = dig(next, n.keys);
      return valid(n) && (v === null || typeof v !== 'object' || Object.keys(v).every((k) => { const w = way([...n.keys, k]); return w.length <= n.keys.length + 1 || deep(w.at(-1)); }));
    };
    for (const p of Object.keys(changes)) {
      const keys = split(p), nodes = way(keys);
      if (!nodes.some((n) => n.rule['.write'] !== undefined && ask(n.rule['.write'], n.vars, scope(n.keys)))) return false;
      if (!nodes.every(valid) || (nodes.length === keys.length + 1 && !deep(nodes.at(-1)))) return false;
    }
    this.tree = next;
    return true;
  }
}
const TEACHER = /auth\.token\.email === '([^']+)'/.exec(RULES.activity['.write'])[1], DOMAIN = TEACHER.split('@')[1];
export const account = (id, email = `${id}@${DOMAIN}`, more = {}) => ({ uid: id, token: { email, email_verified: true, name: id, ...more } });
export const teacherAccount = () => account('teacher', TEACHER);

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  let bad = 0, n = 0;
  const is = (name, got, want) => { n++; if (got !== want) { bad++; console.log(`WRONG  ${name}: ${got ? 'allowed' : 'not allowed'}`); } };
  const yes = (name, got) => is(name, got, true), no = (name, got) => is(name, got, false);
  const T = teacherAccount(), A = account('ann'), B = account('ben'), C = account('cat'), S = account('eve', 'eve@gmail.com'), at = Date.now();
  const db = new Db();
  const later = (changes, who) => new Db(db.tree).write(who, changes); // tries it on a copy

  // ---------- what the published site does ----------
  const task = { id: 'current', key: 't1', topic: 'cone', open: true, names: true, bg: 'grid', at, kind: 'board', prompt: 'Draw' };
  yes('teacher starts a task', db.write(T, { 'activity/current': task }));
  no('student starts a task', later({ 'activity/current': task }, A));
  yes('student reads the task', db.canRead(A, 'activity')); no('stranger reads the task', db.canRead(S, 'activity')); no('nobody reads the task', db.canRead(null, 'activity'));
  no('email is not verified', db.canRead(account('ann', undefined, { email_verified: false }), 'activity'));
  const answer = { id: 'a1', owner: 'ann', at, email: A.token.email, name: 'ann', qid: 'cone-1', topic: 'cone', text: 'Find l', kind: 'custom', given: '5', right: '5', ok: true, mistake: '', live: '' };
  yes('student sends an answer', db.write(A, { 'answers/a1': answer })); no('student changes an answer', later({ 'answers/a1': answer }, A));
  yes('email with capital letters', later({ 'answers/a2': { ...answer, id: 'a2' } }, account('ann', `Ann@${DOMAIN}`)));
  no('answer for another student', later({ 'answers/a3': answer }, B)); no('huge answer', later({ 'answers/a3': { ...answer, right: 'x'.repeat(3000) } }, A));
  no('answer with an extra field', later({ 'answers/a4': { ...answer, id: 'a4', junk: 'x' } }, A)); no('answer from the future', later({ 'answers/a4': { ...answer, id: 'a4', at: at + 3 * 864e5 } }, A)); no('answer under another name', later({ 'answers/a4': { ...answer, id: 'a4', name: 'ben' } }, A)); yes('answer with a homework and a topic of a section', later({ 'answers/a4': { ...answer, id: 'a4', hw: 'h1', topicName: 'Limits: x' } }, A));
  for (const c of ['boards', 'likes', 'hidden', 'game']) no(`old collection ${c} is closed`, later({ [`${c}/t1/ann`]: { name: 'ann' } }, A));
  no('student reads the answers', db.canRead(A, 'answers')); yes('teacher reads the answers', db.canRead(T, 'answers'));
  yes('teacher gives homework', db.write(T, { 'homework/h1': { id: 'h1', title: 'x', questions: { 0: { id: 'q' } }, due: at } })); no('student gives homework', later({ 'homework/h2': { id: 'h2' } }, A));
  yes('progress is saved', db.write(A, { 'progress/ann/name': 'ann', 'progress/ann/email': A.token.email, 'progress/ann/q/cone-1': { r: 1, t: at, d: 1, day: 5, right: 1, i: 'cone', c: { due: at, s: 1.5, f: 5, n: 1, x: 0, was: at } }, 'progress/ann/lv/cone': { i: 'cone', l: 1, r: 1, n: 8, t: at }, 'progress/ann/hw/h1/q0': { r: 1, n: 1 }, 'progress/ann/hw/h1/t': at, 'progress/ann/hw/h1/end': at, 'progress/ann/last': { i: 'cone', name: 'Cone', t: at }, 'progress/ann/start': { res: { p1: 1 }, t: at } }));
  yes('first tries of a homework and the place to continue', later({ 'progress/ann/hw/h1/q999': { r: 1, n: 1 }, 'progress/ann/last': { i: 'cone', name: 'Cone', t: at, tab: 'practice', q: 'cone-2' } }, A));
  no('progress under another name', later({ 'progress/ann/name': 'ben' }, A));
  for (const [name, part] of Object.entries({ 'a question': { 'q/cone-1': { r: 1, t: at, junk: 'x'.repeat(9999) } }, 'a card': { 'q/cone-1': { r: 1, t: at, c: 'x'.repeat(9999) } }, homework: { 'hw/h1/q5': 'x'.repeat(9999) }, 'the test': { start: { t: at, res: { p1: 'x'.repeat(9999) } } }, 'the last place': { last: { i: 'cone', name: 'Cone', t: at, junk: 'x' } } })) no(`junk in ${name}`, later(Object.fromEntries(Object.entries(part).map(([k, v]) => [`progress/ann/${k}`, v])), A));
  yes('question without a card and with a short card', later({ 'progress/ann/q/cone-2': { r: 0, t: at, day: 5, d: 0, right: 0, i: 'cone', c: { due: at, was: at } } }, A));
  no('HTML instead of a number', later({ 'progress/ann/lv/cone': { l: 1, r: '<img src=x onerror=alert(1)>', n: 8, t: at } }, A)); no('HTML in homework', later({ 'progress/ann/hw/h1/q0': { r: 1, n: '<b>' } }, A));
  yes('student reads the own progress', db.canRead(A, 'progress/ann')); no('student reads the progress of another one', db.canRead(B, 'progress/ann')); no('student reads all progress', db.canRead(B, 'progress')); no('student writes the progress of another one', later({ 'progress/ann/last': { name: 'x', t: at } }, B)); yes('teacher reads all progress', db.canRead(T, 'progress'));
  for (const c of ['questions', 'materials', 'pictures']) { yes(`teacher writes ${c}`, later({ [`${c}/x`]: { id: 'x' } }, T)); no(`student writes ${c}`, later({ [`${c}/x`]: { id: 'x' } }, A)); yes(`student reads ${c}`, db.canRead(A, c)); }

  // ---------- groups ----------
  yes('group with an empty database', db.write(A, { 'members/ann': { group: 'ps-1-26', name: 'ann', at } }));
  no('second choice', later({ 'members/ann': { group: 'ac-1-26', name: 'ann', at } }, A)); no('second choice by its part', later({ 'members/ann/group': 'ac-1-26' }, A)); no('student leaves the group', later({ 'members/ann': null }, A));
  no('group that does not exist', later({ 'members/ben': { group: 'none', name: 'ben', at } }, B)); no('group for another student', later({ 'members/cat': { group: 'ps-1-26', name: 'cat', at } }, B));
  yes('teacher adds a group', db.write(T, { 'groups/new-1': { name: 'New', off: false, at } })); no('student adds a group', later({ 'groups/new-2': { name: 'New', off: false, at } }, A)); yes('teacher archives a group', db.write(T, { 'groups/se-1-26': { name: 'Software', off: true, at: 4 } }));
  no('archived group', later({ 'members/ben': { group: 'se-1-26', name: 'ben', at } }, B)); yes('new group', later({ 'members/ben': { group: 'new-1', name: 'ben', at } }, B));
  yes('ben chooses', db.write(B, { 'members/ben': { group: 'ps-1-26', name: 'ben', at } })); yes('cat chooses', db.write(C, { 'members/cat': { group: 'ac-1-26', name: 'cat', at } }));
  yes('teacher moves a student', later({ 'members/ann/group': 'new-1', 'members/ann/at': at }, T)); yes('teacher lets a student choose again', later({ 'members/ann': null }, T));
  yes('student reads the own group', db.canRead(A, 'members/ann')); no('student reads another student', db.canRead(A, 'members/ben')); no('student reads all students', db.canRead(A, 'members')); yes('teacher reads all students', db.canRead(T, 'members'));

  // ---------- lessons ----------
  const flags = { open: true, shown: false, names: false, voting: false, result: false, data: '{}' }, G = 'lessons/ps-1-26';
  const now = { id: 'L1', topic: 'cone', title: 'x', at, on: true, step: 's0', kinds: 'text,draw' };
  yes('teacher starts a lesson', db.write(T, { [G]: { now, steps: { L1: { s0: { kind: 'text', ...flags }, s1: { kind: 'draw', ...flags } } } } })); no('student starts a lesson', later({ [G]: { now } }, A)); no('student changes the step', later({ [`${G}/now/step`]: 's1' }, A)); no('student opens the answers', later({ [`${G}/steps/L1/s0/shown`]: true }, A));
  yes('student reads the lesson', db.canRead(A, `${G}/now`) && db.canRead(A, `${G}/steps/L1/s0`)); no('next step is closed', db.canRead(A, `${G}/steps/L1/s1`)); no('another group reads the lesson', db.canRead(C, `${G}/now`) || db.canRead(C, `${G}/steps/L1/s0`)); no('student reads the whole lesson', db.canRead(A, G));
  const send = (who, key, s = 's0', l = 'L1', v = 'hello') => ({ [`${G}/who/${l}/${s}/${who}`]: key, [`${G}/names/${l}/${s}/${key}`]: who, [`${G}/replies/${l}/${s}/${key}/v`]: v, [`${G}/replies/${l}/${s}/${key}/at`]: at });
  const ka = 'aaaaaaaaaaaaaa', kb = 'bbbbbbbbbbbbbb', kx = 'xxxxxxxxxxxxxx', R = `${G}/replies/L1/s0`;
  yes('student replies', db.write(A, send('ann', ka))); yes('student changes the reply', db.write(A, { [`${R}/${ka}/v`]: 'better', [`${R}/${ka}/at`]: at })); yes('second student replies', db.write(B, send('ben', kb)));
  no('second reply', later(send('ann', kx), A)); no('reply without a key', later({ [`${R}/${kx}/v`]: 'x', [`${R}/${kx}/at`]: at }, A)); no('student changes the reply of another one', later({ [`${R}/${kb}/v`]: 'bad' }, A)); no('student takes the key of another one', later({ [`${G}/who/L1/s0/cat`]: kb }, C));
  no('reply to the next step', later(send('ann', kx, 's1'), A)); no('reply to an old lesson', later(send('ann', kx, 's0', 'L0'), A)); no('reply from another group', later(send('cat', kx), C)); no('name of another student', later({ [`${G}/names/L1/s0/${ka}`]: 'ben' }, A)); no('long reply', later({ [`${R}/${ka}/v`]: 'x'.repeat(700) }, A)); no('student deletes the reply', later({ [`${R}/${ka}`]: null }, A));
  yes('own reply', db.canRead(A, `${R}/${ka}`)); no('reply of another one before it is shown', db.canRead(A, `${R}/${kb}`) || db.canRead(A, R)); no('who wrote what', db.canRead(A, `${G}/who/L1/s0`) || db.canRead(A, `${G}/who/L1/s0/ben`)); yes('teacher reads all', db.canRead(T, R) && db.canRead(T, `${G}/who/L1/s0`));
  no('vote before it is open', later({ [`${G}/votes/L1/s0/ann`]: kb }, A));
  yes('teacher shows the replies', db.write(T, { [`${G}/steps/L1/s0/open`]: false, [`${G}/steps/L1/s0/shown`]: true })); no('replies are shown, but no vote yet', later({ [`${G}/votes/L1/s0/ann`]: kb }, A));
  yes('teacher opens the vote', db.write(T, { [`${G}/steps/L1/s0/voting`]: true }));
  yes('class reads the replies', db.canRead(A, R)); no('names are still closed', db.canRead(A, `${G}/names/L1/s0`)); no('another group reads the replies', db.canRead(C, R)); no('reply after the end', later({ [`${R}/${ka}/v`]: 'late', [`${R}/${ka}/at`]: at }, A));
  yes('vote', db.write(A, { [`${G}/votes/L1/s0/ann`]: kb })); no('vote for the own reply', later({ [`${G}/votes/L1/s0/ann`]: ka }, A)); no('vote for nothing', later({ [`${G}/votes/L1/s0/ann`]: kx }, A)); no('vote for another student', later({ [`${G}/votes/L1/s0/ben`]: ka }, A)); no('votes are still closed', db.canRead(A, `${G}/votes/L1/s0`)); yes('own vote', db.canRead(A, `${G}/votes/L1/s0/ann`));
  db.write(T, { [`${G}/steps/L1/s0/names`]: true, [`${G}/steps/L1/s0/result`]: true }); yes('names and votes are shown', db.canRead(A, `${G}/names/L1/s0`) && db.canRead(A, `${G}/votes/L1/s0`));
  yes('teacher starts a new vote', later({ [`${G}/votes/L1/s0`]: null, [`${G}/steps/L1/s0/result`]: false, [`${G}/steps/L1/s0/voting`]: true, [`${G}/steps/L1/s0/open`]: false }, T)); no('student deletes the votes', later({ [`${G}/votes/L1/s0`]: null }, A));
  yes('teacher hides a reply', db.write(T, { [`${R}/${ka}/off`]: true })); db.write(T, { [`${G}/steps/L1/s0/open`]: true }); no('student brings a hidden reply back', later({ [`${R}/${ka}/off`]: null, [`${R}/${ka}/v`]: 'x' }, A)); yes('student changes a hidden reply', later({ [`${R}/${ka}/v`]: 'x' }, A));
  yes('teacher goes on', db.write(T, { [`${G}/now/step`]: 's1' })); yes('drawing', db.write(A, { [`${G}/who/L1/s1/ann`]: kx, [`${G}/names/L1/s1/${kx}`]: 'ann', [`${G}/replies/L1/s1/${kx}/at`]: at, [`${G}/replies/L1/s1/${kx}/items/0`]: { c: 0, w: 4, p: '1,2 3,4' } })); no('wrong stroke', later({ [`${G}/replies/L1/s1/${kx}/items/1`]: { html: 'x' } }, A));
  yes('student joins', db.write(A, { [`${G}/present/L1/ann/name`]: 'ann', [`${G}/present/L1/ann/at`]: at, [`${G}/present/L1/ann/on`]: true })); yes('student leaves', db.write(A, { [`${G}/present/L1/ann/on`]: false })); no('student joins another group', later({ [`${G}/present/L1/cat`]: { name: 'cat', at, on: true } }, C)); no('student reads who is here', db.canRead(A, `${G}/present/L1`));
  yes('teacher ends the lesson', db.write(T, { [`${G}/now/on`]: false })); no('lesson is over', db.canRead(A, `${G}/steps/L1/s1`) || later({ [`${G}/replies/L1/s1/${kx}/items/1`]: { c: 0, w: 4, p: '1,2' } }, A));
  // ---------- vibe coding in a live lesson ----------
  const V = 'lessons/ps-1-26', kv = 'vvvvvvvvvvvvvv', kw = 'wwwwwwwwwwwwww', pic = 'data:image/jpeg;base64,AAAA';
  db.write(T, { [V]: { now: { id: 'L2', topic: 'cone', title: 'x', at, on: true, step: 's0', kinds: 'vibe' }, steps: { L2: { s0: { kind: 'vibe', ...flags } } } } });
  const make = (who, key, code = { code: 'cone(2, 5)', prompt: 'p' }, img = pic, first = false) => ({ ...(first ? send(who, key, 's0', 'L2', 'because') : { [`${V}/replies/L2/s0/${key}/v`]: 'better', [`${V}/replies/L2/s0/${key}/at`]: at }), [`${V}/replies/L2/s0/${key}/img`]: img, [`${V}/codes/L2/s0/${key}`]: code, [`codes/${who}/lesson-l2-s0`]: code, [`works/${who}/lesson-l2-s0`]: { name: who, title: 'Lesson: x', topicName: 'Cone', at } });
  yes('student sends a figure in a lesson', db.write(A, make('ann', kv, undefined, pic, true))); yes('student sends it again', db.write(A, make('ann', kv, { code: 'cone(3, 5)', prompt: '' }))); yes('another student sends a figure', db.write(B, make('ben', kw, undefined, pic, true)));
  no('picture from another site', later(make('ann', kv, undefined, 'https://x.y/a.jpg'), A)); no('picture that is not a jpeg', later(make('ann', kv, undefined, 'data:image/svg+xml;base64,AAAA'), A)); no('picture with a quote in it', later(make('ann', kv, undefined, `${pic}" onerror="x`), A)); no('picture that is too big', later(make('ann', kv, undefined, `data:image/jpeg;base64,${'A'.repeat(40000)}`), A));
  no('code of the lesson that is too long', later(make('ann', kv, { code: 'x'.repeat(100001) }), A)); no('something extra in the code of the lesson', later(make('ann', kv, { code: 'x', more: 1 }), A)); no('code for the reply of another one', later({ [`${V}/codes/L2/s0/${kw}/code`]: 'bad' }, A)); no('code without a reply', later({ [`${V}/codes/L2/s0/${kx}/code`]: 'x' }, A));
  yes('own code', db.canRead(A, `${V}/codes/L2/s0/${kv}`)); no('code of another one before it is shown', db.canRead(A, `${V}/codes/L2/s0/${kw}`)); yes('teacher reads the code', db.canRead(T, `${V}/codes/L2/s0/${kw}`)); no('another group reads the code', db.canRead(C, `${V}/codes/L2/s0/${kw}`));
  db.write(T, { [`${V}/steps/L2/s0/shown`]: true, [`${V}/steps/L2/s0/open`]: false }); yes('class opens a work after it is shown', db.canRead(A, `${V}/codes/L2/s0/${kw}`)); no('all codes at once', db.canRead(A, `${V}/codes/L2/s0`)); no('figure after the answers are stopped', later(make('ann', kv, { code: 'late' }), A));
  db.write(T, { [`${V}/replies/L2/s0/${kw}/off`]: true }); no('class opens a hidden work', db.canRead(A, `${V}/codes/L2/s0/${kw}`));
  yes('the next lesson removes the old codes', db.write(T, { [V]: { now: { id: 'L3', topic: 'cone', title: 'x', at, on: true, step: 's0', kinds: 'text' }, steps: { L3: { s0: { kind: 'text', ...flags } } } } }) && !db.canRead(A, `${V}/codes/L2/s0/${kw}`));

  // ---------- works of vibe coding ----------
  const work = (who, more = {}, code = { code: '<p>x</p>', prompt: 'p' }) => ({ [`works/${who}/limits_limit`]: { name: who, title: 'My cone', topicName: 'Cone', at, ...more }, [`codes/${who}/limits_limit`]: code });
  yes('student sends a work', db.write(A, work('ann'))); yes('student sends it again', db.write(A, work('ann', { title: 'Better' }))); no('work for another student', later(work('ben'), A)); no('work with the name of another student', later(work('ann', { name: 'ben' }), A)); no('person from outside sends a work', later(work('ann'), account('ann', 'ann@gmail.com')));
  no('code that is too long', later(work('ann', {}, { code: 'x'.repeat(100001) }), A)); no('something extra in a work', later(work('ann', { html: '<b>' }), A)); no('something extra in the code', later(work('ann', {}, { code: 'x', more: 1 }), A)); no('list without the code', later({ 'works/ann/cone': work('ann')['works/ann/limits_limit'] }, A)); no('code without the list', later({ 'codes/ann/cone': { code: 'x' } }, A));
  yes('student reads the own work', db.canRead(A, 'works/ann/limits_limit') && db.canRead(A, 'codes/ann/limits_limit')); no('student reads the work of another one', db.canRead(B, 'works/ann') || db.canRead(B, 'codes/ann') || db.canRead(B, 'works') || db.canRead(B, 'codes')); yes('teacher reads all works', db.canRead(T, 'works') && db.canRead(T, 'codes/ann/limits_limit'));
  no('student removes the work of another one', later({ 'works/ann/limits_limit': null, 'codes/ann/limits_limit': null }, B)); no('teacher changes the code of a student', later({ 'codes/ann/limits_limit/code': 'y' }, T)); yes('teacher removes a work', later({ 'works/ann/limits_limit': null, 'codes/ann/limits_limit': null }, T));

  no('any other place', later({ 'other/x': 1 }, T) || db.canRead(T, 'other'));

  console.log(bad ? `${bad} of ${n} checks of the rules failed.` : `The rules pass ${n} checks. This is a model on this computer, not the real Firebase.`);
  process.exitCode = bad ? 1 : 0;
}
