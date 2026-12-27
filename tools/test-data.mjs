// Checks groups and lessons with several people at once: node tools/test-data.mjs
// Every person is a worker with the real files of the site. The same story runs twice:
//   demo   store-demo.js, all tabs share one localStorage
//   cloud  store-cloud.js with a small copy of the Firebase SDK (below) and the real rules from firebase-rules.json. It is not the real Firebase
import { registerHooks } from 'node:module';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

if (isMainThread) await main(); else await tab(workerData);

// ---------- one browser tab ----------
async function tab({ kind, user, first }) {
  const box = (all = {}) => Object.assign(Object.create({ getItem(k) { return Object.hasOwn(this, k) ? this[k] : null; }, setItem(k, v) { this[k] = String(v); }, removeItem(k) { delete this[k]; }, key(i) { return Object.keys(this)[i] ?? null; }, get length() { return Object.keys(this).length; } }), all);
  const events = new EventTarget(), local = box(first), demo = kind === 'demo';
  const el = () => ({ dataset: {}, setAttribute() {}, append() {} });
  Object.assign(globalThis, {
    location: { hostname: demo ? 'localhost' : 'site.test', search: demo ? '?demo' : '', reload() {} }, document: { getElementById: () => null, createElement: el, body: { append() {} }, addEventListener() {} },
    addEventListener: (n, f) => events.addEventListener(n, f), removeEventListener: (n, f) => events.removeEventListener(n, f), dispatchEvent: (e) => events.dispatchEvent(e),
    sessionStorage: box(demo ? { 'mathlab:user': JSON.stringify(user) } : {}), localStorage: local
  });
  if (demo) { // a change goes to the other tabs, and they hear about it a little later
    const { setItem, removeItem } = Object.getPrototypeOf(local), send = (key, value) => parentPort.postMessage({ storage: { key, value } });
    Object.defineProperty(local, 'setItem', { value(k, v) { setItem.call(local, k, v); send(k, String(v)); } });
    Object.defineProperty(local, 'removeItem', { value(k) { removeItem.call(local, k); send(k, null); } });
  }
  const sdk = demo ? null : fakeSdk(user);
  console.warn = console.error = () => {}; // refused writes are a part of the story
  const m = { keep: {}, tick: () => new Promise((ok) => setTimeout(ok, 30)) };
  parentPort.on('message', async (msg) => {
    if (msg.storage) { const { key, value } = msg.storage; if (value === null) delete local[key]; else local[key] = value; events.dispatchEvent(Object.assign(new Event('storage'), { key, newValue: value })); return; }
    if (msg.db) { sdk.answer(msg.db); return; }
    try { parentPort.postMessage({ id: msg.id, value: await new Function(`return (${msg.code})`)()(m, ...msg.args) }); } catch (err) { parentPort.postMessage({ id: msg.id, error: err.stack }); }
  });
  try { m.S = await import('../assets/store.js'); m.G = await import('../assets/groups.js'); m.L = await import('../assets/lesson-data.js'); parentPort.postMessage({ id: 0 }); } catch (err) { parentPort.postMessage({ id: 0, error: err.stack }); }
}

/** Only the calls that store-cloud.js needs. */
function fakeSdk(user) {
  const calls = new Map(), hears = new Map(); let n = 0;
  const ask = (op, more) => new Promise((ok, no) => { calls.set(++n, { ok, no }); parentPort.postMessage({ db: { n, op, ...more } }); });
  const js = (v) => { // the database turns numbers as keys into a list
    if (v === null || typeof v !== 'object') return v;
    const keys = Object.keys(v), top = Math.max(...keys.map(Number));
    if (keys.every((k) => /^\d+$/.test(k)) && keys.length > top / 2) return Array.from({ length: top + 1 }, (_, i) => js(v[i] ?? null));
    return Object.fromEntries(keys.sort().map((k) => [k, js(v[k])]));
  };
  const snap = (v, key) => ({ key, val: () => js(v), exists: () => v !== null, forEach: (f) => { if (v && typeof v === 'object') Object.keys(v).sort().forEach((k) => f(snap(v[k], k))); } });
  const no = () => Object.assign(new Error('Permission denied'), { code: 'PERMISSION_DENIED' });
  const listen = (r, cb, err) => {
    if (r.at === '.info/connected') { queueMicrotask(() => cb(snap(true))); return () => {}; }
    if (r.at === '.info/serverTimeOffset') { queueMicrotask(() => cb(snap(0))); return () => {}; }
    const id = ++n;
    hears.set(id, (v, refused) => { if (refused) { hears.delete(id); err?.(no()); } else cb(snap(r.filter && v ? Object.fromEntries(Object.entries(v).filter(r.filter)) : v)); });
    parentPort.postMessage({ db: { op: 'listen', id, at: r.at } });
    return () => { hears.delete(id); parentPort.postMessage({ db: { op: 'quiet', id } }); };
  };
  const save = (changes) => { for (const p of Object.keys(changes)) if (/[.#$[\]]/.test(p)) throw new Error(`bad path ${p}`); return ask('write', { changes }).then((ok) => { if (!ok) throw no(); }); };
  const parts = {
    app: { initializeApp: () => ({}) },
    auth: { getAuth: () => ({ currentUser: { uid: user.uid, email: user.token.email, emailVerified: true, displayName: user.token.name }, authStateReady: async () => {} }), onAuthStateChanged() {}, signOut: async () => {}, GoogleAuthProvider: class {}, signInWithPopup() {} },
    database: {
      getDatabase: () => ({}), ref: (_, at = '') => ({ at }), child: (r, p) => ({ at: `${r.at}/${p}` }), query: (r, ...more) => ({ ...r, ...Object.assign({}, ...more) }), orderByChild: (by) => ({ by }), limitToLast: () => ({}), equalTo: (x) => ({ filter: ([, v]) => v.topic === x }),
      get: async (r) => { const { v, refused } = await ask('read', { at: r.at }); if (refused) throw no(); return snap(v); },
      set: (r, v) => save({ [r.at]: v }), remove: (r) => save({ [r.at]: null }), update: (r, all) => save(Object.fromEntries(Object.entries(all).map(([k, v]) => [r.at ? `${r.at}/${k}` : k, v]))),
      onValue: listen, onChildAdded: () => () => {}, onChildChanged: () => () => {}, onChildRemoved: () => () => {}, goOffline() {}, goOnline() {},
      onDisconnect: (r) => ({ set: async (v) => { parentPort.postMessage({ db: { op: 'later', at: r.at, v } }); }, cancel: async () => { parentPort.postMessage({ db: { op: 'later', at: r.at } }); } })
    }
  };
  globalThis.fakeFirebase = parts;
  registerHooks({
    resolve: (name, ctx, next) => { const part = /^https:\/\/www\.gstatic\.com\/firebasejs\/.*firebase-(\w+)\.js$/.exec(name)?.[1]; return part ? { url: `fake:${part}`, format: 'module', shortCircuit: true } : next(name, ctx); },
    load: (url, ctx, next) => (url.startsWith('fake:') ? { format: 'module', shortCircuit: true, source: `export const { ${Object.keys(parts[url.slice(5)])} } = globalThis.fakeFirebase.${url.slice(5)};` } : next(url, ctx))
  });
  return { answer(msg) { if (msg.hear) hears.get(msg.hear)?.(msg.v, msg.refused); else { const c = calls.get(msg.n); calls.delete(msg.n); c.ok(msg.value); } } };
}

// ---------- the browser or the server between the tabs ----------
async function main() {
  const { Db, teacherAccount, account } = await import('./test-rules.mjs');
  let bad = 0, n = 0, kind = '';
  const is = (name, got, want = true) => { n++; if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log(`WRONG  ${kind}, ${name}: ${JSON.stringify(got)} instead of ${JSON.stringify(want)}`); } };
  /** Waits until the other tab knows it too. */
  const soon = async (name, look, want = true) => { let got; for (let i = 0; i < 60; i++) { got = await look(); if (JSON.stringify(got) === JSON.stringify(want)) break; await new Promise((ok) => setTimeout(ok, 25)); } is(name, got, want); };

  function world() {
    const tabs = new Set(), shared = {}, db = new Db();
    const spread = () => { for (const t of tabs) for (const [id, l] of t.hears) { const v = db.value(l.at), s = JSON.stringify(v); if (s !== l.old) { l.old = s; t.worker.postMessage({ db: { hear: id, v } }); } } };
    async function openTab(name) {
      const cloud = kind === 'cloud', who = name === 'teacher' ? teacherAccount() : account(name);
      const user = cloud ? who : { id: name, email: who.token.email, name, role: name === 'teacher' ? 'teacher' : 'student' };
      const worker = new Worker(new URL(import.meta.url), { workerData: { kind, user, first: cloud ? {} : { ...shared } } }), calls = new Map(), t = { worker, hears: new Map(), later: new Map() };
      let id = 0;
      const loaded = new Promise((ok, no) => { calls.set(0, { ok, no }); });
      worker.on('error', (err) => calls.forEach((c) => c.no(err)));
      worker.on('message', (msg) => {
        if (msg.storage) { const { key, value } = msg.storage; if (value === null) delete shared[key]; else shared[key] = value; tabs.forEach((x) => { if (x !== t) x.worker.postMessage(msg); }); return; }
        if (msg.db) {
          const q = msg.db, back = (value) => worker.postMessage({ db: { n: q.n, value } });
          if (q.op === 'read') back(db.canRead(who, q.at) ? { v: db.value(q.at) } : { refused: true });
          if (q.op === 'write') { const ok = db.write(who, q.changes); if (ok) spread(); back(ok); }
          if (q.op === 'listen') { if (!db.canRead(who, q.at)) worker.postMessage({ db: { hear: q.id, refused: true } }); else { const v = db.value(q.at); t.hears.set(q.id, { at: q.at, old: JSON.stringify(v) }); worker.postMessage({ db: { hear: q.id, v } }); } }
          if (q.op === 'quiet') t.hears.delete(q.id);
          if (q.op === 'later') { if (q.v === undefined) t.later.delete(q.at); else t.later.set(q.at, q.v); }
          return;
        }
        const c = calls.get(msg.id); calls.delete(msg.id); if (msg.error) c.no(new Error(msg.error)); else c.ok(msg.value);
      });
      tabs.add(t);
      await loaded;
      return {
        do: (f, ...args) => new Promise((ok, no) => { calls.set(++id, { ok, no }); worker.postMessage({ id, code: f.toString(), args }); }),
        async close() { if (!cloud) await this.do(async (m) => { dispatchEvent(new Event('pagehide')); await m.tick(); }); tabs.delete(t); await worker.terminate(); t.later.forEach((v, at) => db.write(who, { [at]: v })); spread(); }
      };
    }
    return { openTab, db, shared, closeAll: () => Promise.all([...tabs].map((t) => t.worker.terminate())) };
  }

  for (kind of ['demo', 'cloud']) {
    const w = world(), P = 'ps-1-26';
    const [T, ann, ben, cat] = await Promise.all(['teacher', 'ann', 'ben', 'cat'].map(w.openTab));

    // ---------- groups ----------
    is('five groups in an empty database', await ann.do((m) => m.G.groups().map((g) => g.id)), ['ps-1-26', 'ps-2-26', 'ps-3-26', 'ac-1-26', 'se-1-26']);
    is('no group yet', await ann.do((m) => m.G.myGroup()), '');
    is('unknown group', await ann.do((m) => m.G.chooseGroup('nothing')), false);
    is('students choose', [await ann.do((m) => m.G.chooseGroup('ps-1-26')), await ben.do((m) => m.G.chooseGroup('ps-1-26')), await cat.do((m) => m.G.chooseGroup('ac-1-26'))], [true, true, true]);
    await soon('own group', () => ann.do((m) => m.G.myGroup()), P);
    is('only once', await ann.do((m) => m.G.chooseGroup('ac-1-26')), false);
    await soon('teacher sees the group', () => T.do((m) => m.G.studentsOf('ps-1-26').map((s) => s.name)), ['ann', 'ben']);
    is('student does not know the group of another one', await ann.do((m) => m.G.groupOf('ben')), '');
    const id = await T.do((m) => m.G.saveGroup({ name: 'Power Supply 4-26' }));
    is('id of a new group', id, 'power-supply-4-26'); is('same name again', await T.do((m) => m.G.saveGroup({ name: 'Power Supply 4-26' })), 'power-supply-4-26-2');
    await soon('student sees the new group', () => ann.do((m, x) => m.G.groupName(x), id), 'Power Supply 4-26');
    await T.do((m) => m.G.saveGroup({ id: 'se-1-26', name: 'Software 1' })); await T.do((m) => m.G.saveGroup({ id: 'se-1-26', off: true }));
    await soon('renamed and archived', () => ann.do((m) => [m.G.groupName('se-1-26'), m.G.groups().some((g) => g.id === 'se-1-26')]), ['Software 1', false]);
    is('student cannot change groups', await ann.do(async (m) => [await m.G.saveGroup({ name: 'Mine' }), await m.G.moveStudent('ben', 'ac-1-26')]), ['', false]);
    is('teacher moves a student', await T.do((m, x) => m.G.moveStudent('cat', x), id)); await soon('cat hears it', () => cat.do((m) => m.G.myGroup()), id); await T.do((m) => m.G.moveStudent('cat', 'ac-1-26')); await soon('cat is back', () => cat.do((m) => m.G.myGroup()), 'ac-1-26');

    // ---------- a lesson ----------
    const watch = (m) => { m.G.watchGroups(() => {}); m.keep.calls = 0; m.keep.off = m.L.watchLesson(m.G.myGroup() || 'ps-1-26', (l) => { m.keep.lesson = l; m.keep.calls++; }); };
    await Promise.all([T, ann, ben, cat].map((t) => t.do(watch)));
    await soon('no lesson', () => ann.do((m) => m.keep.lesson), null);
    is('student cannot start', await ann.do((m) => m.L.startLesson('ps-1-26', { steps: [{ kind: 'text' }] })), '');
    is('wrong kind', await T.do((m) => m.L.startLesson('ps-1-26', { steps: [{ kind: 'dance' }] })), '');
    const steps = [{ kind: 'explain', text: 'Hello' }, { kind: 'poll', text: 'Ready?', options: ['Yes', 'No'], empty: [] }, { kind: 'text', text: 'Why?' }, { kind: 'draw', text: 'Draw', bg: 'grid' }];
    is('lesson starts', Boolean(await T.do((m, s) => m.L.startLesson('ps-1-26', { topic: 'cone', title: 'Cones', steps: s }), steps)));
    await soon('student gets the step', () => ann.do((m) => m.keep.lesson && [m.keep.lesson.title, m.keep.lesson.step, m.keep.lesson.count, m.keep.lesson.now.text, m.keep.lesson.steps === undefined]), ['Cones', 0, 4, 'Hello', true]);
    is('another group has no lesson', await cat.do((m) => m.keep.lesson), null);
    is('teacher has all steps', await T.do((m) => m.L.lessonOf('ps-1-26').steps.map((s) => s.kind)), ['explain', 'poll', 'text', 'draw']);
    is('no answers to an explanation', await ann.do((m) => m.L.reply(m.keep.lesson, 0, 'x')), false);

    const join = (m) => { m.keep.leave = m.L.join(m.keep.lesson); };
    await ann.do(join); await ben.do(join); await T.do((m) => { m.L.watchPresent(m.keep.lesson, () => {}); });
    await soon('who is here', () => T.do((m) => m.L.present(m.keep.lesson).map((p) => [p.name, p.on])), [['ann', true], ['ben', true]]);

    is('student cannot go on', await ann.do((m) => m.L.goTo('ps-1-26', 1)), false); is('no such step', await T.do((m) => m.L.goTo('ps-1-26', 9)), false);
    is('next step', await T.do((m) => m.L.goTo('ps-1-26', 1)));
    const at = (i) => [ann, ben].map((t) => soon(`step ${i}`, () => t.do((m) => m.keep.lesson?.step), i));
    const see = (m) => { m.keep.stop?.(); m.keep.seen = null; const l = m.keep.lesson; m.keep.stop = m.L.watchReplies(l, l.step, (r) => { m.keep.seen = r; }); };
    await Promise.all(at(1)); await Promise.all([T, ann, ben].map((t) => t.do(see)));
    is('lists stay as they were', await ann.do((m) => [m.keep.lesson.now.options, m.keep.lesson.now.empty]), [['Yes', 'No'], []]);
    is('poll', [await ann.do((m) => m.L.reply(m.keep.lesson, 1, 0)), await ben.do((m) => m.L.reply(m.keep.lesson, 1, 1)), await ben.do((m) => m.L.reply(m.keep.lesson, 1, 0))], [true, true, true]);
    await soon('one reply of each student', () => T.do((m) => m.keep.seen?.map((r) => [r.name, r.value]).sort()), [['ann', 0], ['ben', 0]]);
    await soon('student sees only the own reply', () => ann.do((m) => m.keep.seen?.map((r) => [r.own, r.value])), [[true, 0]]);
    is('reply to another step', await ann.do((m) => m.L.reply(m.keep.lesson, 2, 'x')), false);

    // a written answer and the vote
    await T.do((m) => m.L.goTo('ps-1-26', 2)); await Promise.all(at(2)); await Promise.all([T, ann, ben].map((t) => t.do(see)));
    is('nothing is sent', await ann.do(async (m) => [await m.L.reply(m.keep.lesson, 2, '  '), await m.L.reply(m.keep.lesson, 2, { a: { b: 1 } })]), [false, false]);
    await ann.do((m) => m.L.reply(m.keep.lesson, 2, 'Because')); await ben.do((m) => m.L.reply(m.keep.lesson, 2, '<b>No</b>'));
    is('vote is closed', await ann.do((m) => m.L.vote(m.keep.lesson, 2, 'aaaaaaaaaaaaaa')), false);
    is('answers are stopped and shown', await T.do((m) => m.L.patchStep('ps-1-26', { open: false, shown: true, voting: true })));
    await soon('student sees all without names', () => ann.do((m) => m.keep.seen?.map((r) => [r.value, r.own, 'name' in r, 'student' in r]).sort()), [['<b>No</b>', false, false, false], ['Because', true, false, false]]);
    is('too late', await ann.do((m) => m.L.reply(m.keep.lesson, 2, 'Late')), false);
    const vote = (m, own) => m.L.vote(m.keep.lesson, 2, m.keep.seen.find((r) => r.own === own).id);
    await soon('ben sees both', () => ben.do((m) => m.keep.seen?.length), 2);
    is('votes', [await ann.do(vote, true), await ann.do(vote, false), await ann.do(vote, false), await ben.do(vote, false)], [false, true, true, true]);
    await soon('teacher counts', () => T.do((m) => Object.values(m.L.votes(m.keep.lesson, 2).counts)), [1, 1]);
    await soon('student knows only the own vote', () => ann.do((m) => { const v = m.L.votes(m.keep.lesson, 2); return [Object.keys(v.counts).length, v.mine === m.keep.seen.find((r) => !r.own).id]; }), [0, true]);
    await T.do((m) => m.L.patchStep('ps-1-26', { voting: false, result: true, names: true }));
    await soon('results with names', () => ann.do((m) => [Object.values(m.L.votes(m.keep.lesson, 2).counts), m.keep.seen.map((r) => r.name).sort()]), [[1, 1], ['ann', 'ben']]);
    await T.do((m) => m.L.hideReply(m.keep.lesson, 2, m.keep.seen.find((r) => r.name === 'ben').id));
    await soon('a hidden reply', () => ann.do((m) => m.keep.seen.map((r) => r.name)), ['ann']);
    await soon('a vote for a hidden reply is not counted', () => T.do((m) => Object.values(m.L.votes(m.keep.lesson, 2).counts)), [1]);
    is('new vote', await T.do((m) => m.L.newVote('ps-1-26'))); is('a student cannot start it', await ben.do((m) => m.L.newVote('ps-1-26')), false);
    await soon('no votes from before', () => T.do((m) => [Object.values(m.L.votes(m.keep.lesson, 2).counts), m.keep.lesson.now.voting, m.keep.lesson.now.result]), [[], true, false]);

    // a drawing, a reload and a second device
    await T.do((m) => m.L.goTo('ps-1-26', 3)); await Promise.all(at(3)); await Promise.all([T, ann, ben].map((t) => t.do(see)));
    const s = (x) => ({ c: 0, p: `${x},1 ${x},2`, w: 4 }); // the database sorts the keys
    is('drawing', await ann.do(async (m, a) => [await m.L.reply(m.keep.lesson, 3, a.slice(0, 1)), await m.L.reply(m.keep.lesson, 3, a), await m.L.reply(m.keep.lesson, 3, a.slice(0, 2))], [s(1), s(2), s(3)]), [true, true, true]);
    await soon('teacher sees the drawing', () => T.do((m) => m.keep.seen?.map((r) => r.value)), [[s(1), s(2)]]);
    const ann2 = await w.openTab('ann'); await ann2.do(watch); await soon('second device', () => ann2.do((m) => m.keep.lesson?.step), 3);
    is('saved drawing comes back', await ann2.do((m) => m.L.myReply(m.keep.lesson, 3)), [s(1), s(2)]);
    await ann2.do((m, a) => m.L.reply(m.keep.lesson, 3, a), [s(1), s(2), s(5)]);
    await soon('still one drawing', () => T.do((m) => m.keep.seen?.map((r) => r.value)), [[s(1), s(2), s(5)]]);
    is('a very long stroke does not stop the drawing', await ben.do((m) => m.L.reply(m.keep.lesson, 3, [{ c: 0, w: 4, p: '100,100 '.repeat(4000).trim() }])));
    await soon('teacher sees two drawings', () => T.do((m) => m.keep.seen?.length), 2);
    await ben.do((m) => m.keep.leave()); await soon('ben left', () => T.do((m) => m.L.present(m.keep.lesson).map((p) => p.on)), [true, false]);
    await ann.close(); await soon('ann closed the page', () => T.do((m) => m.L.present(m.keep.lesson).map((p) => p.on)), [false, false]);

    // two lessons at once, the end, and old data
    is('lesson of another group', Boolean(await T.do((m) => m.L.startLesson('ac-1-26', { title: 'Other', steps: [{ kind: 'cloud' }] }))));
    await soon('cat gets it', () => cat.do((m) => m.keep.lesson?.title), 'Other'); is('ben keeps his lesson', await ben.do((m) => [m.keep.lesson.title, m.keep.lesson.step]), ['Cones', 3]);
    is('end', await T.do((m) => m.L.endLesson('ps-1-26'))); await soon('students go out', () => ben.do((m) => m.keep.lesson), null);
    await soon('teacher still has the results', () => T.do((m) => [m.keep.lesson.over, m.keep.seen.length]), [true, 2]);
    is('after the end', [await T.do((m) => m.L.goTo('ps-1-26', 0)), await T.do((m) => m.L.patchStep('ps-1-26', { open: true }))], [false, false]);
    await T.do((m) => m.L.startLesson('ps-1-26', { title: 'Second', steps: [{ kind: 'text' }] })); await soon('next lesson', () => ben.do((m) => m.keep.lesson?.title), 'Second');
    const tree = kind === 'cloud' ? Object.keys(w.db.value('lessons/ps-1-26')) : [...new Set(Object.keys(w.shared).filter((k) => k.startsWith('mathlab:lessons/ps-1-26/')).map((k) => k.split('/')[2]))];
    is('old replies are deleted', tree.sort(), ['now', 'steps']);

    // vibe coding: the reply is small, the code is apart, and the work stays with the student
    await T.do((m) => m.L.startLesson('ps-1-26', { title: 'Cone', steps: [{ kind: 'vibe', text: 'Build it' }] })); await soon('vibe coding starts', () => ben.do((m) => m.keep.lesson?.kinds[0]), 'vibe');
    is('a figure is sent', await ben.do((m) => m.L.reply(m.keep.lesson, 0, { text: 'It fits', code: 'cone(2, 5)', prompt: 'my words', img: 'data:image/jpeg;base64,AAAA' })));
    await T.do((m) => { m.keep.vibe = null; m.L.watchReplies(m.keep.lesson, 0, (r) => { m.keep.vibe = r; }); });
    await soon('teacher sees the picture and the sentence', () => T.do((m) => m.keep.vibe?.map((r) => r.value)), [{ text: 'It fits', img: 'data:image/jpeg;base64,AAAA' }]);
    is('teacher opens the code', await T.do(async (m) => { const c = await m.L.codeOf(m.keep.lesson, 0, m.keep.vibe[0].id); return [c.code, c.prompt]; }), ['cone(2, 5)', 'my words']);
    is('student gets the own code back', await ben.do(async (m) => (await m.L.codeOf(m.keep.lesson, 0))?.code), 'cone(2, 5)');
    is('a strange picture is left out', await ben.do(async (m) => [await m.L.reply(m.keep.lesson, 0, { text: 'Again', code: 'cone(3, 5)', prompt: '', img: 'javascript:1' }), await m.L.myReply(m.keep.lesson, 0)]), [true, { text: 'Again', img: '' }]);

    // ---------- the old part of the store ----------
    await T.do((m) => { m.S.put('activity', { id: 'current', key: 't1', open: true, kind: 'board', prompt: 'x' }); });
    await soon('old live task still works', () => ben.do((m) => m.S.get('activity', 'current')?.key), 't1');
    await ben.do((m) => { const t = Date.now(); m.S.patchMine({ 'q/cone-1': { r: 1, t, i: 'cone' }, 'lv/cone': { i: 'cone', l: 1, r: 1, n: 8, t } }); m.S.put('answers', { id: 'a1', owner: m.S.currentUser().id, at: t, email: m.S.currentUser().email, name: 'ben', text: 'x', given: '1', ok: true, live: '' }); });
    await T.do((m) => { m.S.watch('progress', () => {}); m.S.watch('answers', () => {}); });
    await soon('teacher sees progress and answers', () => T.do((m) => [m.S.list('progress').some((p) => p.lv?.cone?.r === 1), m.S.list('answers').map((a) => a.id)]), [true, ['a1']]);
    is('an answer waits only until it is saved', await ben.do((m) => Object.keys(localStorage).some((k) => k.startsWith('mathlab:out:'))), false);
    await w.closeAll();
  }

  // ---------- two copies of the progress ----------
  kind = 'progress';
  const { join } = await import('../assets/patch.js');
  const a = { q: { x: { t: 5, r: 1 }, only: { t: 1, r: 1 } }, hw: { h: { t: 5, q0: { r: 1 }, q1: { r: 1 } } }, last: { t: 1 } }, b = { q: { x: { t: 3, r: 0 }, y: { t: 2, r: 1 } }, hw: { h: { t: 9, q1: { r: 0 }, q2: { r: 1 } } }, last: { t: 2 } };
  const missing = join(a, b);
  is('newer parts win', [a.q.x.r, a.q.y.r, a.last.t], [1, 1, 2]); is('homework from two devices', Object.keys(a.hw.h).sort(), ['q0', 'q1', 'q2', 't']); is('newer answer in homework', a.hw.h.q1.r, 0);
  is('what the other copy needs', Object.keys(missing).sort(), ['hw/h', 'q/only', 'q/x']); is('the second time nothing', Object.keys(join(structuredClone(a), a)), []);

  console.log(bad ? `${bad} of ${n} checks failed.` : `All ${n} checks passed: demo, and cloud with a copy of the Firebase SDK. The real Firebase was not used.`);
  process.exit(bad ? 1 : 0);
}
