// Demo driver: data stays in this browser and syncs between its tabs. There is no password check.
import { DOMAIN, TEACHERS } from './config.js';
import { change } from './patch.js';

const P = 'mathlab:';
const listeners = new Set();
export const DEMO_TEACHER = `teacher@${DOMAIN}`;
export const SAVE_GAP = 120;
export const ready = Promise.resolve();

// the account is kept per tab, so a teacher and a student can be open side by side
export async function signIn(raw) {
  const email = String(raw).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) return { error: 'Enter your college email.' };
  if (!email.endsWith('@' + DOMAIN)) return { error: `Use your college account. It ends with @${DOMAIN}.` };
  const name = email.split('@')[0].split(/[._-]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
  const user = { id: email.replace(/[.#$[\]/]/g, '_'), email, name, role: [...TEACHERS, DEMO_TEACHER].includes(email) ? 'teacher' : 'student' };
  sessionStorage.setItem(P + 'user', JSON.stringify(user));
  return { user };
}
export function currentUser() { try { return JSON.parse(sessionStorage.getItem(P + 'user')); } catch { return null; } }
export async function signOut() { sessionStorage.removeItem(P + 'user'); }

// one storage key per record, so two tabs never overwrite each other
export function get(coll, id) { try { return JSON.parse(localStorage.getItem(`${P}${coll}/${id}`)); } catch { return null; } }
export const load = async (coll, id) => get(coll, id);
export function list(coll) {
  const prefix = `${P}${coll}/`, out = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key.startsWith(prefix)) continue;
    try { out.push(JSON.parse(localStorage.getItem(key))); } catch { /* skip a broken record */ }
  }
  return out;
}
export function put(coll, record) { localStorage.setItem(`${P}${coll}/${record.id}`, JSON.stringify(record)); emit(coll, record.id); return record; }
export function remove(coll, id) { localStorage.removeItem(`${P}${coll}/${id}`); emit(coll, id); }

// ---------- progress of one student ----------
export const now = () => Date.now();
export const closed = () => false;
export const mine = () => get('progress', currentUser().id) || { id: currentUser().id };
export function patchMine(patch) { const u = currentUser(); put('progress', change({ ...mine(), name: u.name, email: u.email }, patch)); }

function notify({ coll, id }, other) { [...listeners].forEach((l) => l.coll === coll && l.cb(id, other)); }
const emit = (coll, id) => notify({ coll, id });
// other tabs hear about a change only when the new value is already readable there
addEventListener('storage', (e) => { const m = e.key?.match(/^mathlab:([^/]+)\/(.+)$/); if (m) notify({ coll: m[1], id: m[2] }, true); });
export function watch(coll, cb) { const l = { coll, cb }; listeners.add(l); return () => listeners.delete(l); }

// ---------- one path ----------
// The same as in the database: lessons/ps-1-26/now, groups/ac-1-26. One storage key holds one record, and this is how deep its path is.
const depth = (k) => (k[0] !== 'lessons' ? 2 : { now: 3, steps: 5, present: 5 }[k[2]] || 6);
const parse = (key) => { try { return JSON.parse(localStorage.getItem(P + key)); } catch { return null; } };
const under = (at) => Object.keys(localStorage).filter((k) => k.startsWith(`${P}${at}/`)).map((k) => k.slice(P.length));
const empty = (v) => v === null || v === undefined || (typeof v === 'object' && !Object.values(v).some((x) => !empty(x)));
function value(at) {
  const k = at.split('/'), d = depth(k);
  if (k.length >= d) return k.slice(d).reduce((v, x) => v?.[x] ?? null, parse(k.slice(0, d).join('/')));
  const all = under(at);
  return all.length ? all.reduce((out, key) => change(out, { [key.slice(at.length + 1)]: parse(key) }), {}) : null;
}
function save(at, v, done) {
  const k = at.split('/'), d = depth(k), key = k.slice(0, d).join('/');
  if (k.length < d) { // a whole branch
    under(at).forEach((x) => { localStorage.removeItem(P + x); done.add(x); });
    if (v) Object.entries(v).forEach(([x, part]) => save(`${at}/${x}`, part, done));
    return;
  }
  const next = k.length === d ? v : change(parse(key) || {}, { [k.slice(d).join('/')]: v });
  if (empty(next)) localStorage.removeItem(P + key); else localStorage.setItem(P + key, JSON.stringify(next));
  done.add(key);
}
export const read = async (at) => value(at);
export async function write(changes) {
  const done = new Set();
  try { Object.entries(JSON.parse(JSON.stringify(changes))).forEach(([at, v]) => save(at, v, done)); } catch (err) { console.error(err); return false; }
  done.forEach((key) => { const i = key.indexOf('/'); emit(key.slice(0, i), key.slice(i + 1)); });
  return true;
}
export function follow(at, cb) {
  let old, late = 0;
  const look = () => { late = 0; const v = value(at), s = JSON.stringify(v); if (s !== old) { old = s; cb(v); } };
  // records of another tab come one after another, so this waits until all of them are here
  const l = { coll: at.split('/')[0], cb: (id, other) => { const key = `${l.coll}/${id}/`; if (!key.startsWith(`${at}/`) && !`${at}/`.startsWith(key)) return; if (other) late ||= setTimeout(look); else look(); } };
  listeners.add(l);
  look();
  return () => { listeners.delete(l); clearTimeout(late); };
}
export function stay(at, record) {
  const here = () => write({ [at]: { ...record, on: true } }), gone = () => { if (value(at)) write({ [`${at}/on`]: false }); };
  here();
  addEventListener('pagehide', gone); addEventListener('pageshow', here);
  return () => { removeEventListener('pagehide', gone); removeEventListener('pageshow', here); gone(); };
}
