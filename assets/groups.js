// The groups of the college and who is in which group.
//   groups/<id>          { name, off, at }    everybody reads, the teacher writes. The first five live here until the teacher changes them
//   members/<student>    { group, name, at }  a student writes it once and reads only the own record, the teacher reads and changes all
import { currentUser, follow, now, uid, write } from './store.js';

const FIRST = [['ps-1-26', 'Power Supply 1-26'], ['ps-2-26', 'Power Supply 2-26'], ['ps-3-26', 'Power Supply 3-26'], ['ac-1-26', 'Automation and Control 1-26'], ['se-1-26', 'Software Engineering 1-26']];
const user = currentUser(), teacher = user?.role === 'teacher', listeners = new Set();
let saved = {}, members, shut = false; // `members` is undefined until the database answers

const tell = () => [...listeners].forEach((cb) => cb());
/** Listens as long as the page is open: these records are small. */
const open = (at, set) => new Promise((ok) => { follow(at, (v, err) => { if (err) shut = true; else set(v); ok(); tell(); }); });
if (user) await Promise.race([
  Promise.all([open('groups', (v) => { saved = v || {}; }), open(teacher ? 'members' : `members/${user.id}`, (v) => { members = teacher ? v || {} : v ? { [user.id]: v } : {}; })]),
  new Promise((ok) => setTimeout(ok, 5000))
]);

/** All groups: [{ id, name, off }]. An archived group has `off: true` and comes only with groups(true). */
export function groups(archived = false) {
  const all = FIRST.map(([id, name], i) => ({ id, name, at: i, ...saved[id] }));
  for (const [id, g] of Object.entries(saved)) if (!all.some((x) => x.id === id)) all.push({ id, ...g });
  return all.map(({ id, name, off, at }) => ({ id, name: name || id, off: Boolean(off), at: at || 0 })).filter((g) => archived || !g.off).sort((a, b) => a.at - b.at).map(({ at, ...g }) => g);
}
export const groupName = (id) => groups(true).find((g) => g.id === id)?.name || '';

/** Teacher. Without `id` it is a new group. What is left out stays as it is. → promise of the id, or '' when it was not saved */
export async function saveGroup({ id, name, off }) {
  const all = groups(true), old = all.find((g) => g.id === id), title = String(name ?? old?.name ?? '').trim().slice(0, 60);
  if (!teacher || !title || (id && !old)) return '';
  if (!id) {
    const base = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || `g-${uid()}`;
    id = base;
    for (let n = 2; all.some((g) => g.id === id); n++) id = `${base}-${n}`;
  }
  const first = FIRST.findIndex(([x]) => x === id), at = first < 0 ? saved[id]?.at || now() : first; // the order in the list
  return await write({ [`groups/${id}`]: { name: title, off: Boolean(off ?? old?.off), at } }) ? id : '';
}

/** The group of this student. '' when it is not chosen yet, undefined when it is not known: no connection, or the new rules are not published. */
export const myGroup = () => (teacher ? '' : members && (members[user?.id]?.group || ''));
/** A student chooses once. → promise of true or false */
export async function chooseGroup(id) {
  if (!user || teacher || myGroup() !== '' || !groups().some((g) => g.id === id)) return false;
  return write({ [`members/${user.id}`]: { group: id, name: user.name.slice(0, 100), at: now() } });
}
/** For a student only the own group is known. */
export const groupOf = (studentId) => members?.[studentId]?.group || '';
/** Teacher: [{ id, name }] of one group, by name. */
export const studentsOf = (groupId) => Object.entries(members || {}).filter(([, m]) => m.group === groupId).map(([id, m]) => ({ id, name: m.name || 'Student' })).sort((a, b) => a.name.localeCompare(b.name));
/** Teacher. With an empty group the student chooses again. `name` is for a student who has no group yet. → promise of true or false */
export async function moveStudent(studentId, groupId, name = '') {
  if (!teacher || !studentId || (groupId && !groupName(groupId))) return false;
  if (!groupId) return write({ [`members/${studentId}`]: null });
  return write({ [`members/${studentId}/group`]: groupId, [`members/${studentId}/at`]: now(), ...(name && { [`members/${studentId}/name`]: name.slice(0, 100) }) });
}

/** Calls cb() after every change of the groups or of the students in them. → a function that stops it */
export function watchGroups(cb) { listeners.add(cb); return () => listeners.delete(cb); }
/** True when the database does not allow groups yet: the new rules are not published. */
export const groupsClosed = () => shut;
