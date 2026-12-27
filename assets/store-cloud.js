// Cloud driver: Google sign-in and Firebase Realtime Database.
// Who may read and write what is decided by firebase-rules.json on the server, not by this file.
import { DOMAIN, FIREBASE, TEACHERS } from './config.js';
import { change, fit, join } from './patch.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const [{ initializeApp }, A, D] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-database.js')]);
const app = initializeApp(FIREBASE);
const auth = A.getAuth(app), db = D.getDatabase(app);

export const SAVE_GAP = 400; // a class of 25 draws at once, so strokes are sent a little less often
let user = null;

// ---------- accounts ----------
const college = (email) => email.endsWith('@' + DOMAIN);
const allowed = (u) => Boolean(u?.emailVerified && u.email && (college(u.email.toLowerCase()) || TEACHERS.includes(u.email.toLowerCase())));
const toUser = (u) => ({ id: u.uid, email: u.email.toLowerCase(), name: u.displayName || u.email.split('@')[0], role: TEACHERS.includes(u.email.toLowerCase()) ? 'teacher' : 'student' });
const SAY = {
  'auth/popup-blocked': 'The browser blocked the Google window. Allow pop-ups for this site and try again.',
  'auth/popup-closed-by-user': '', 'auth/cancelled-popup-request': '',
  'auth/network-request-failed': 'No connection. Check the internet and try again.',
  'auth/unauthorized-domain': 'This web address is not in the list of allowed addresses in Firebase yet.',
  'auth/operation-not-allowed': 'Google sign-in is not switched on in Firebase yet.',
  'auth/configuration-not-found': 'Google sign-in is not switched on in Firebase yet.'
};

export async function signIn() {
  const google = new A.GoogleAuthProvider();
  // Google shows only college accounts, unless a teacher in the list has another one
  google.setCustomParameters({ prompt: 'select_account', ...(TEACHERS.every(college) && { hd: DOMAIN }) });
  try {
    const { user: u } = await A.signInWithPopup(auth, google);
    if (!allowed(u)) { await A.signOut(auth); return { error: `Use your college account. It ends with @${DOMAIN}.` }; }
    return { user: (user = toUser(u)) };
  } catch (err) {
    return { error: SAY[err.code] ?? `Google sign-in did not work (${err.code || err.message}).` };
  }
}
export const currentUser = () => user;
let leaving = false;
export const signOut = () => { leaving = true; return A.signOut(auth); };
/** Proof of the account for our AI server. */
export const token = () => auth.currentUser.getIdToken();

// ---------- data ----------
// Pages read from this copy, and the listeners below keep it fresh.
const cache = { activity: new Map(), questions: new Map(), materials: new Map(), pictures: new Map(), answers: new Map(), boards: new Map(), hidden: new Map(), likes: new Map(), game: new Map(), homework: new Map(), progress: new Map() };
// These live under the key of the current task: boards/<task>/<student>, game/<task>/<student>, likes/<task>/<student>/<who>.
const PER_TASK = ['boards', 'hidden', 'likes', 'game'];
const ON_DEMAND = [...PER_TASK, 'answers', 'progress']; // downloaded only while somebody is looking at them
const listeners = new Set();
const path = (coll, id) => `${coll}/${id.split('~').join('/')}`;
const notify = (coll, id) => [...listeners].forEach((l) => l.coll === coll && l.cb(id));
const plain = (v) => JSON.parse(JSON.stringify(v)); // the database refuses undefined

function tidy(coll, id, v) {
  const r = v && typeof v === 'object' ? { ...v, id } : { id };
  // the database drops empty lists and turns lists with gaps into objects
  if (coll === 'boards') r.items = Object.entries(r.items || {}).sort((a, b) => a[0] - b[0]).map((x) => x[1]).filter(Boolean); // a refused stroke leaves a gap
  if (coll === 'pictures') r.dots = Object.values(r.dots || {});
  if (coll === 'likes') r.board = id.slice(0, id.lastIndexOf('~'));
  return r;
}

const denied = (err) => /permission/i.test(err.code || err.message);
function trouble(err) {
  console.error(err);
  toast(denied(err) ? 'This was not saved. The database did not allow it.' : 'This was not saved. Check the internet.');
}
let toastTimer = 0;
function toast(text, stay) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'alert'); document.body.append(el); }
  el.textContent = text; el.hidden = !text;
  clearTimeout(toastTimer);
  if (text && !stay) toastTimer = setTimeout(() => { el.hidden = true; }, 6000);
}

/** Copies a whole collection and reports which records changed. */
function mirror(coll, query, prefix = '', done) {
  return D.onValue(query, (snap) => {
    const next = new Map();
    const walk = (node, id, depth) => node.forEach((child) => { const k = id ? `${id}~${child.key}` : child.key; if (depth) walk(child, k, depth - 1); else next.set(k, tidy(coll, k, child.val())); });
    walk(snap, prefix, coll === 'likes' ? 1 : 0);
    const old = cache[coll];
    cache[coll] = next;
    const ids = [...new Set([...old.keys(), ...next.keys()])].filter((k) => JSON.stringify(old.get(k)) !== JSON.stringify(next.get(k)));
    done?.();
    if (PER_TASK.includes(coll)) ids.forEach((k) => notify(coll, k)); else if (ids.length) notify(coll, ids[0]);
  }, (err) => { console.error(coll, err); refused.add(coll); done?.(err); notify(coll, ''); });
}
const refused = new Set();
/** The database does not allow this collection: its new rules are not published yet. */
export const closed = (coll) => refused.has(coll);

const active = new Map(); // collection → function that stops listening
const taskKey = () => cache.activity.get('current')?.key || '';
function listen(coll, topic) {
  if (active.has(coll)) return;
  if (coll === 'pictures' && topic) { active.set(coll, mirror(coll, D.query(D.ref(db, coll), D.orderByChild('topic'), D.equalTo(topic)))); return; }
  if (coll === 'answers') { active.set(coll, mirror(coll, D.query(D.ref(db, coll), D.orderByChild('at'), D.limitToLast(1500)))); return; }
  if (!PER_TASK.includes(coll)) { active.set(coll, mirror(coll, D.ref(db, coll))); return; }
  const key = taskKey();
  if (!key) return;
  const ref = D.ref(db, `${coll}/${key}`);
  if (coll !== 'boards') { active.set(coll, mirror(coll, ref, key)); return; }
  const change = (snap) => { const id = `${key}~${snap.key}`; if (id === drawing) return; cache.boards.set(id, tidy('boards', id, snap.val())); notify('boards', id); };
  const offs = [D.onChildAdded(ref, change, (err) => console.error(coll, err)), D.onChildChanged(ref, change), D.onChildRemoved(ref, (snap) => { cache.boards.delete(`${key}~${snap.key}`); notify('boards', `${key}~${snap.key}`); })];
  active.set(coll, () => offs.forEach((f) => f()));
}
function quiet(coll) { active.get(coll)?.(); active.delete(coll); }

export const get = (coll, id) => cache[coll]?.get(id) || null;
export const list = (coll) => [...(cache[coll]?.values() || [])];
export async function load(coll, id) {
  try { const v = await read(path(coll, id)); return v === null ? null : tidy(coll, id, v); } catch (err) { console.error(err); return get(coll, id); }
}

// ---------- one path ----------
const online = () => new Promise((ok) => { const off = D.onValue(D.ref(db, '.info/connected'), (s) => { if (s.val()) { ok(); setTimeout(() => off()); } }); });
/** Without the internet it waits: an answer "nothing" would let a new drawing wipe the saved one. */
export async function read(at) {
  for (;;) {
    try { return (await D.get(D.ref(db, at))).val(); } catch (err) {
      if (denied(err)) throw err;
      await new Promise((ok) => setTimeout(ok, 1500));
      await online();
    }
  }
}
export const follow = (at, cb) => D.onValue(D.ref(db, at), (snap) => cb(snap.val()), (err) => { console.warn(at, err.code || err.message); cb(null, err); });
export const write = (changes) => D.update(D.ref(db), plain(changes)).then(() => true, (err) => { console.warn(Object.keys(changes).join(', '), err.code || err.message); return false; });
export function stay(at, record) {
  const me = D.ref(db, at), sign = D.child(me, 'on'), quiet = () => {}; // refused when the lesson is over, and that is fine
  const off = D.onValue(D.ref(db, '.info/connected'), (s) => { if (!s.val()) return; D.onDisconnect(sign).set(false).catch(quiet); D.update(me, { ...plain(record), on: true }).catch(quiet); });
  return () => { off(); D.onDisconnect(sign).cancel().catch(quiet); D.set(sign, false).catch(quiet); };
}

/** Only the strokes that changed go over the network. */
let drawing = '', sent = [];
function putBoard(b) {
  b.items = fit(b.items);
  const now = b.items.map((x) => JSON.stringify(x)), patch = {};
  if (drawing !== b.id) { drawing = b.id; sent = (cache.boards.get(b.id)?.items || []).map((x) => JSON.stringify(x)); Object.assign(patch, { name: b.name, owner: b.owner, activity: b.activity }); }
  for (let i = 0; i < Math.max(now.length, sent.length); i++) if (now[i] !== sent[i]) patch[`items/${i}`] = now[i] ? b.items[i] : null;
  sent = now;
  if (Object.keys(patch).length) D.update(D.ref(db, path('boards', b.id)), plain(patch)).catch((err) => { drawing = ''; trouble(err); });
}

export function put(coll, record) {
  const r = plain(record);
  if (coll === 'boards') putBoard(r);
  else if (coll === 'answers') send(r).catch(trouble);
  else { const { id, ...rest } = r; D.set(D.ref(db, path(coll, id)), ['hidden', 'likes'].includes(coll) ? true : { ...rest, id }).catch(trouble); }
  if (coll === 'answers' && user.role !== 'teacher') return r;
  cache[coll].set(r.id, r);
  notify(coll, r.id);
  return r;
}
export function remove(coll, id) {
  D.remove(D.ref(db, path(coll, id))).catch(trouble);
  cache[coll].delete(id);
  notify(coll, id);
}

// An answer stays in the browser until the database has it: the student may close the page or lose the internet.
const waiting = (id = '') => `mathlab:out:${user.id}:${id}`;
function send(r) {
  const drop = () => localStorage.removeItem(waiting(r.id));
  try { localStorage.setItem(waiting(r.id), JSON.stringify(r)); } catch { /* the storage is full or closed */ }
  return D.set(D.ref(db, `answers/${r.id}`), r).then(drop, (err) => { if (denied(err)) drop(); throw err; });
}
function sendOld() {
  for (const key of Object.keys(localStorage).filter((k) => k.startsWith(waiting()))) {
    try { send(JSON.parse(localStorage.getItem(key))).catch((err) => console.warn('answer', err.code || err.message)); } catch { localStorage.removeItem(key); }
  }
}

export function watch(coll, cb, topic) {
  const l = { coll, cb };
  listeners.add(l);
  listen(coll, topic);
  return () => { listeners.delete(l); if (ON_DEMAND.includes(coll) && ![...listeners].some((x) => x.coll === coll)) quiet(coll); };
}

// ---------- progress of this student ----------
// A copy stays in the browser, so the page opens at once and nothing is lost without the internet.
let own = {}, gap = 0;
const box = () => `mathlab:own:${user.id}`;
const keep = () => { try { localStorage.setItem(box(), JSON.stringify(own)); } catch { /* the storage is full or closed */ } };
export const now = () => Date.now() + gap;
export const mine = () => own;
export function patchMine(patch) {
  const all = plain({ name: user.name, email: user.email, ...patch });
  change(own, all); keep(); notify('mine', user.id);
  if (!closed('mine')) save(all).catch((err) => console.error('progress', err)); // it stays in this browser and goes again with the next page
}
const save = (all) => D.update(D.ref(db, `progress/${user.id}`), all);
// Another tab of this browser has the same copy.
addEventListener('storage', (e) => {
  if (!user || e.key !== box() || !e.newValue) return;
  try { if (Object.keys(join(own, JSON.parse(e.newValue))).length) keep(); notify('mine', user.id); } catch (err) { console.error(err); }
});
/** Joins the two copies. Every part has the time `t` of its last change, and the newer one stays. */
async function openMine() {
  try { own = JSON.parse(localStorage.getItem(box())) || {}; } catch { own = {}; }
  own.id = user.id;
  try {
    const there = await read(`progress/${user.id}`) || {}, missing = join(own, there);
    keep();
    if (!Object.keys(missing).length && there.name === user.name) return;
    const who = { name: user.name, email: user.email }; // also puts a new student on the list of the teacher
    save(plain({ ...who, ...missing })).catch(async (err) => {
      if (!denied(err)) return;
      // one wrong record must not hold back the others
      for (const [k, v] of Object.entries(missing)) await save(plain({ ...who, [k]: v })).catch(() => console.warn('progress', k));
    });
  } catch (err) { console.error('progress', err); if (denied(err)) refused.add('mine'); }
}

// ---------- start ----------
export const ready = (async () => {
  await auth.authStateReady();
  const u = auth.currentUser;
  if (!u) return;
  if (!allowed(u)) { await A.signOut(auth); return; }
  user = toUser(u);
  // somebody signed in with another account or signed out in another tab
  A.onAuthStateChanged(auth, (x) => { if (!leaving && x?.uid !== user.id) location.reload(); });
  sendOld();
  let key = '';
  listeners.add({ coll: 'activity', cb: () => {
    if (key === taskKey()) return;
    key = taskKey();
    for (const coll of PER_TASK) { quiet(coll); cache[coll].clear(); if ([...listeners].some((l) => l.coll === coll)) listen(coll); }
  } });
  D.onValue(D.ref(db, '.info/serverTimeOffset'), (s) => { gap = s.val() || 0; });
  const progress = Promise.race([openMine(), new Promise((ok) => setTimeout(ok, 5000))]);
  // pictures are heavy, so students get them only where they are shown
  const first = ['activity', 'questions', 'materials', ...(user.role === 'teacher' ? ['pictures'] : [])].map((coll) => new Promise((ok) => { active.set(coll, mirror(coll, D.ref(db, coll), '', ok)); }));
  const results = await Promise.race([Promise.all(first), new Promise((ok) => setTimeout(ok, 9000, 'slow'))]);
  await progress;
  if (results === 'slow') toast('The connection is slow. Some things may appear later.');
  else if (results.some(Boolean)) toast('The database is closed. Check the access rules in Firebase.', true);
  // The free plan has 100 places. A page of a student that nobody looks at for 5 minutes gives its place back.
  let nap = 0, asleep = false, was = false;
  if (user.role !== 'teacher') document.addEventListener('visibilitychange', () => {
    clearTimeout(nap);
    if (document.hidden) nap = setTimeout(() => { asleep = true; D.goOffline(db); }, 3e5); else if (asleep) { asleep = false; D.goOnline(db); }
  });
  D.onValue(D.ref(db, '.info/connected'), (s) => { if (s.val()) { if (!was) document.getElementById('toast')?.dataset.off && toast(''); was = true; } else if (was) { was = false; if (asleep) return; toast('No connection. Your work is saved when the internet comes back.', true); document.getElementById('toast').dataset.off = 1; } });
})();
