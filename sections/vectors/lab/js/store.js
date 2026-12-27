// Learning progress, XP, levels, achievements, streak, history and time — saved in localStorage.

const KEY = 'stereolab-progress-v1';
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const blank = () => ({
  xp: 0, done: {}, tests: {}, practice: {}, opened: {}, recent: [], badges: {}, seconds: 0, streak: 0, lastDay: null, days: [], daily: {}, final: null,
  labUsed: {}, tools: {}, last: null, answered: 0, correct: 0,
  history: [], xpLog: {}, arena: { played: 0, correct: 0, best: {}, byType: {} }, escape: { done: 0, best: null }, built: 0, proofs: {}, missions: {}, vecEx: {}, sections: 0, modRewards: {},
});

let S = blank();
try { const raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw) S = Object.assign(blank(), raw, { arena: Object.assign(blank().arena, raw.arena || {}), escape: Object.assign(blank().escape, raw.escape || {}) }); } catch {}
const listeners = new Set();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} listeners.forEach((f) => f(S)); };
export const onChange = (f) => listeners.add(f);
export const get = () => S;

/* ---------- levels & ranks ---------- */
export const RANKS = [[0, 'Beginner'], [150, 'Explorer'], [400, 'Analyst'], [800, 'Expert'], [1300, 'Master of stereometry']];
export function rank(xp = S.xp) {
  let i = 0; while (i + 1 < RANKS.length && xp >= RANKS[i + 1][0]) i++;
  const next = RANKS[i + 1];
  return { name: RANKS[i][1], next: next?.[1], need: next ? next[0] : null, from: RANKS[i][0] };
}
/** Level L starts at 50·L·(L−1) XP: 0, 100, 300, 600, 1000, 1500… */
export function level(xp = S.xp) {
  let L = 1; while (50 * (L + 1) * L <= xp) L++;
  const from = 50 * L * (L - 1), to = 50 * (L + 1) * L;
  return { L, from, to, pct: ((xp - from) / (to - from)) * 100 };
}

/* ---------- achievements ---------- */
export const BADGES = [
  { id: 'first', name: 'First Discovery', en: 'First Discovery', desc: 'Complete the first lesson or solve the first problem in the Arena', icon: 'sparkles' },
  { id: 'parallel', name: 'Parallelism Expert', en: 'Parallelism Expert', desc: 'Complete module 01 or solve 8 problems about parallelism', icon: 'equal' },
  { id: 'perp', name: 'Perpendicularity Master', en: 'Perpendicularity Master', desc: 'Complete module 02 or build the proof of the theorem of three perpendiculars', icon: 'square-dashed-bottom' },
  { id: 'vector', name: 'Vector Explorer', en: 'Vector Explorer', desc: 'Complete module 04 or do 5 tasks in the Vector lab', icon: 'move-3d' },
  { id: 'architect', name: '3D Architect', en: '3D Architect', desc: 'Build 10 objects in the Builder', icon: 'drafting-compass' },
  { id: 'champion', name: 'Geometry Champion', en: 'Geometry Champion', desc: '80% in the final test or escape from the Escape Room', icon: 'trophy' },
  { id: 'escape', name: 'Lab Escaper', en: 'Lab Escaper', desc: 'Complete the Escape Room', icon: 'door-open' },
  { id: 'mission', name: 'Mission Agent', en: 'Mission Agent', desc: 'Complete 3 daily missions', icon: 'crosshair' },
  { id: 'cutter', name: 'Section Master', en: 'Section Master', desc: 'Predict 5 sections correctly', icon: 'scissors' },
  { id: 'streak3', name: '3-Day Streak', en: '3-Day Streak', desc: 'Study 3 days in a row', icon: 'flame' },
  { id: 'sharp', name: 'Sharpshooter', en: 'Sharpshooter', desc: '25 correct answers', icon: 'target' },
  { id: 'tools', name: 'Technologist', en: 'Technologist', desc: 'Open GeoGebra, Desmos, AR and the classroom', icon: 'cpu' },
];

let lessonIds = [], moduleOf = {};
export function setCatalog(modules) {
  lessonIds = modules.flatMap((m) => m.lessons.map((l) => l.id));
  modules.forEach((m) => m.lessons.forEach((l) => (moduleOf[l.id] = m.id)));
}
export const moduleDone = (m) => lessonIds.length > 0 && lessonIds.filter((id) => moduleOf[id] === m).every((id) => S.done[id]);

function touchDay() {
  const t = today();
  if (S.lastDay === t) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const ys = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
  S.streak = S.lastDay === ys ? S.streak + 1 : 1;
  S.lastDay = t;
  if (!S.days.includes(t)) S.days = [...S.days, t].slice(-60);
}
function award(id) {
  if (S.badges[id]) return;
  S.badges[id] = today();
  const b = BADGES.find((x) => x.id === id);
  if (b) setTimeout(() => dispatchEvent(new CustomEvent('achievement', { detail: b })), 500);
}
const typeOk = (types) => types.reduce((s, t) => s + (S.arena.byType[t]?.ok || 0), 0);
function checkBadges() {
  if (S.xp > 0 || Object.keys(S.done).length || S.arena.correct) award('first');
  if (moduleDone('m1') || typeOk(['lines', 'planes']) >= 8) award('parallel');
  if (moduleDone('m2') || S.proofs.threeperp) award('perp');
  if (moduleDone('m4') || Object.keys(S.vecEx).length >= 5) award('vector');
  if (S.built >= 10) award('architect');
  if ((S.final != null && S.final >= 80) || S.escape.done) award('champion');
  if (S.escape.done) award('escape');
  if (Object.keys(S.missions).length >= 3) award('mission');
  if (S.sections >= 5) award('cutter');
  if (S.streak >= 3) award('streak3');
  if (S.correct >= 25) award('sharp');
  if (['geogebra', 'desmos', 'ar', 'class'].every((k) => S.tools[k])) award('tools');
  for (const m of ['m1', 'm2', 'm3', 'm4', 'm5']) if (moduleDone(m) && !S.modRewards[m]) { S.modRewards[m] = today(); S.xp += 100; S.xpLog[today()] = (S.xpLog[today()] || 0) + 100; setTimeout(() => dispatchEvent(new CustomEvent('achievement', { detail: { name: 'Module ' + m.slice(1).padStart(2, '0') + ' completed', en: '+100 XP', desc: 'Reward for completing all lessons of the module', icon: 'medal' } })), 900); }
}
/** Activity history entry (shown on the dashboard and progress page). */
export function log(kind, title, ok = true, xp = 0) {
  S.history = [{ t: Date.now(), kind, title, ok, xp }, ...S.history].slice(0, 60);
}
export function addXP(n, why, kind) {
  S.xp += n; S.xpLog[today()] = (S.xpLog[today()] || 0) + n;
  if (why) log(kind || 'xp', why, true, n);
  touchDay(); checkBadges(); save();
}
export function openLesson(id) {
  touchDay();
  S.opened[id] = (S.opened[id] || 0) + 1;
  S.recent = [id, ...S.recent.filter((x) => x !== id)].slice(0, 6);
  S.last = id;
  checkBadges(); save();
}
export function completeLesson(id) {
  if (S.done[id]) return false;
  S.done[id] = today();
  addXP(50, 'lesson completed', 'lesson');
  return true;
}
export function recordTest(id, score, total) {
  const prev = S.tests[id];
  S.tests[id] = { best: Math.max(prev?.best ?? 0, score), total, last: score };
  log('test', 'Test: ' + score + '/' + total, score / total >= 0.6, 0);
  touchDay(); checkBadges(); save();
}
export function answer(ok, kind = 'practice') {
  S.answered++; if (ok) S.correct++;
  if (ok) { S.xp += kind === 'practice' ? 5 : 10; S.xpLog[today()] = (S.xpLog[today()] || 0) + (kind === 'practice' ? 5 : 10); }
  touchDay(); checkBadges(); save();
}
/** Arena / escape / mission answers. */
export function arenaAnswer(type, ok, pts, title) {
  S.arena.played++; if (ok) S.arena.correct++;
  const t = (S.arena.byType[type] ||= { ok: 0, n: 0 }); t.n++; if (ok) t.ok++;
  S.answered++; if (ok) S.correct++;
  if (ok && pts) { S.xp += pts; S.xpLog[today()] = (S.xpLog[today()] || 0) + pts; }
  log('arena', title, ok, ok ? pts : 0);
  touchDay(); checkBadges(); save();
}
export function arenaSession(levelId, score, total) {
  S.arena.best[levelId] = Math.max(S.arena.best[levelId] || 0, score);
  log('arena', `Arena (${levelId}): ${score} points`, true, 0);
  save();
}
export function escapeDone(seconds) {
  S.escape.done++; S.escape.best = S.escape.best == null ? seconds : Math.min(S.escape.best, seconds);
  addXP(150, 'Escape Room completed', 'escape');
}
export function proofDone(id, name) { if (!S.proofs[id]) { S.proofs[id] = today(); addXP(25, 'proof: ' + name, 'proof'); } }
export function vecDone(id, name) { if (!S.vecEx[id]) { S.vecEx[id] = today(); addXP(15, name, 'vector'); } }
export function built() { S.built++; checkBadges(); save(); }
export function sectionOk(ok) { if (ok) { S.sections++; addXP(15, 'section guessed', 'section'); } else { log('section', 'Section: wrong prediction', false, 0); save(); } }
export function missionDone() { return !!S.missions[today()]; }
export function markMission(title) { if (!S.missions[today()]) { S.missions[today()] = 1; addXP(30, 'daily mission: ' + title, 'mission'); } }
export function useLab(obj) { if (!S.labUsed[obj]) { S.labUsed[obj] = 1; checkBadges(); save(); } }
export function useTool(k) { if (!S.tools[k]) { S.tools[k] = 1; checkBadges(); save(); } }
export function setFinal(p) { S.final = Math.max(S.final ?? 0, p); addXP(Math.round(p), 'final test', 'test'); }
export function dailyDone() { return missionDone(); }
export function markDaily() { markMission('problem of the day'); }
export function reset() { S = blank(); save(); }
export const todayKey = today;

// Time spent: count while the tab is visible
let tick = Date.now();
setInterval(() => {
  const now = Date.now();
  if (document.visibilityState === 'visible') { S.seconds += Math.min(30, Math.round((now - tick) / 1000)); save(); }
  tick = now;
}, 15000);
document.addEventListener('visibilitychange', () => { tick = Date.now(); });
