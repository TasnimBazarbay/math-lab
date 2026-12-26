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

function notify({ coll, id }) { [...listeners].forEach((l) => l.coll === coll && l.cb(id)); }
const emit = (coll, id) => notify({ coll, id });
// other tabs hear about a change only when the new value is already readable there
addEventListener('storage', (e) => { const m = e.key?.match(/^mathlab:([^/]+)\/(.+)$/); if (m) notify({ coll: m[1], id: m[2] }); });
export function watch(coll, cb) { const l = { coll, cb }; listeners.add(l); return () => listeners.delete(l); }
