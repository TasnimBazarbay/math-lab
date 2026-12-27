// Challenge Arena, the shared challenge card, and Mission of the Day.
import { challenge, LEVELS, TYPES, ARENA_TYPES, missionOfDay } from './gen.js';
import { mini3D } from './fx.js';
import { parseNum } from './quiz.js';
import { f2 } from './scenes.js';
import { $, esc, rich, icon, icons } from './ui.js';
import * as store from './store.js';

/** Render one challenge into el. done(ok) fires once. opts: {pts, label, retry} */
export function renderChallenge(el, c, done, opts = {}) {
  const has3D = !!c.draw;
  el.innerHTML = `<div class="chal ${has3D ? '' : 'no3d'}">${has3D ? '<div class="vp chvp"></div>' : ''}
    <div class="chq"><div class="chtop"><span class="pill">${esc(TYPES[c.type] || c.title)}</span>${opts.pts !== false ? `<span class="pill y">${icon('zap')} ${c.pts} points</span>` : ''}</div>
    <h3>${esc(c.title)}</h3><div class="qq">${rich(c.q)}</div>
    <div class="cha">${c.kind === 'mc' ? c.o.map((o, i) => `<button class="opt" data-i="${i}"><span class="l">${String.fromCharCode(65 + i)}</span>${rich(o)}</button>`).join('') : `<form class="numf"><input class="field" inputmode="decimal" placeholder="Your answer" aria-label="Answer"><button class="btn p">${icon('send')} Answer</button></form>`}</div>
    <div class="qfb"></div></div></div>`;
  if (has3D) mini3D(el.querySelector('.chvp'), c.draw, { axes: !!c.axes });
  const fb = el.querySelector('.qfb');
  let fin = false;
  const finish = (ok, given) => {
    if (fin) return; fin = true;
    const right = c.kind === 'mc' ? c.o[c.a] : f2(c.a, 2);
    fb.className = 'qfb on ' + (ok ? 'ok' : 'no');
    fb.innerHTML = `<b>${icon(ok ? 'circle-check' : 'circle-x')} ${ok ? 'Correct!' : 'Not correct.'}</b> ${ok ? '' : `The correct answer: <b>${rich(right)}</b>. `}<div class="why">${rich(c.why)}</div>`;
    icons();
    done?.(ok, given);
  };
  el.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => {
    if (fin) return;
    const i = +b.dataset.i, ok = i === c.a;
    el.querySelectorAll('.opt').forEach((x) => { x.disabled = true; if (+x.dataset.i === c.a) x.classList.add('right'); });
    if (!ok) b.classList.add('wrong');
    finish(ok, i);
  }));
  el.querySelector('form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = e.target.querySelector('input'), x = parseNum(inp.value);
    if (!isFinite(x)) { fb.className = 'qfb on no'; fb.textContent = 'Enter a number (a comma is fine too).'; return; }
    const ok = Math.abs(x - c.a) <= (c.tol ?? 0.01);
    inp.disabled = true; e.target.querySelector('button').disabled = true;
    finish(ok, x);
  });
  icons();
}

/* ---------- Mission of the day ---------- */
export function missionCard(el, compact = false) {
  const day = store.todayKey(), m = missionOfDay(day), done = store.missionDone();
  el.innerHTML = `<div class="mis"><div class="mish"><span class="misi">${icon('crosshair')}</span><div><div class="eyebrow" style="margin:0">Daily mission · ${day.split('-').reverse().join('.')}</div><h3>${esc(m.mission)}</h3></div><span class="pill y" style="margin-left:auto">+30 XP</span></div>
    ${done ? `<div class="note ok">${icon('check')}<span>Mission completed! A new mission appears tomorrow. Until then, <a href="#arena">practise in the Arena</a>.</span></div>` : compact ? `<p class="small muted">One harder problem a day. Solve it to get XP and keep your streak.</p><a class="btn p sm" href="#arena">${icon('crosshair')} Start the mission</a>` : '<div class="misb"></div>'}</div>`;
  icons();
  const b = el.querySelector('.misb');
  if (b) renderChallenge(b, m, (ok) => {
    store.arenaAnswer(m.type, ok, 0, 'Daily mission: ' + m.mission);
    if (ok) store.markMission(m.mission);
    else b.insertAdjacentHTML('beforeend', `<p class="small muted" style="margin-top:8px">You can try a new mission tomorrow. Read the solution and practise in the Arena.</p>`);
  }, { pts: false });
}

/* ---------- Arena ---------- */
const ROUNDS = 8;
export function arenaPage(view) {
  const S = store.get();
  view.innerHTML = `<div class="head"><div><div class="eyebrow">${icon('swords')} Challenge Arena</div><h1>Challenge Arena</h1><p>Every round is a new random problem: a 3D picture, a question and an explanation right after you answer. ${ROUNDS} rounds; a streak of correct answers gives a bonus.</p></div>
    <div class="arst"><div><b>${S.arena.played}</b><small>solved</small></div><div><b>${S.arena.played ? Math.round((S.arena.correct / S.arena.played) * 100) : 0}%</b><small>accuracy</small></div><div><b>${Math.max(0, ...Object.values(S.arena.best))}</b><small>record</small></div></div></div>
  <div class="card" id="mission" style="margin-bottom:16px"></div>
  <div id="arena"></div>`;
  missionCard($('mission'));
  setup($('arena'));
  icons();
}
function setup(box) {
  const S = store.get();
  let level = 'beginner', types = new Set();
  const draw = () => {
    box.innerHTML = `<h2 style="margin-bottom:12px">Choose a level</h2>
    <div class="grid g3 lvls">${LEVELS.map(([id, n, pts], i) => `<button class="card lvl ${id === level ? 'on' : ''}" data-l="${id}"><span class="lvli">${'◆'.repeat(i + 1)}</span><b>${n}</b><small>${['Find how lines and planes lie, simple calculations', 'Coordinates, angles and vectors', 'Distances to a plane, coplanarity, cubes with diagonals'][i]}</small><span class="pill y">${pts} points per problem</span>${S.arena.best[id] ? `<span class="small faint">Record: ${S.arena.best[id]}</span>` : ''}</button>`).join('')}</div>
    <h3 style="margin:18px 0 8px">Topics <span class="small faint">(nothing chosen means all topics)</span></h3>
    <div class="chips">${ARENA_TYPES[level].map((t) => `<button class="chip ${types.has(t) ? 'on' : ''}" data-t="${t}">${esc(TYPES[t])}</button>`).join('')}</div>
    <div class="btns" style="margin-top:18px"><button class="btn p" id="go">${icon('play')} Start: ${ROUNDS} rounds</button><button class="btn" id="one">${icon('shuffle')} One random problem</button></div>
    ${history()}`;
    icons();
    box.querySelectorAll('[data-l]').forEach((b) => (b.onclick = () => { level = b.dataset.l; types = new Set([...types].filter((t) => ARENA_TYPES[level].includes(t))); draw(); }));
    box.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { const t = b.dataset.t; types.has(t) ? types.delete(t) : types.add(t); b.classList.toggle('on'); }));
    $('go').onclick = () => run(box, level, [...types], ROUNDS, draw);
    $('one').onclick = () => run(box, level, [...types], 1, draw);
  };
  draw();
}
function history() {
  const H = store.get().history.filter((h) => h.kind === 'arena').slice(0, 8), by = store.get().arena.byType;
  return `<div class="grid g2" style="margin-top:22px"><div class="card"><h3>${icon('history')} Problem history</h3>${H.length ? `<div class="hist">${H.map((h) => `<div class="hrow">${icon(h.ok ? 'circle-check' : 'circle-x', h.ok ? 'okc' : 'noc')}<span>${esc(h.title)}</span>${h.xp ? `<b>+${h.xp}</b>` : ''}</div>`).join('')}</div>` : '<p class="small muted">Solved problems will appear here.</p>'}</div>
  <div class="card"><h3>${icon('chart-column')} Accuracy by topic</h3>${Object.keys(by).length ? Object.entries(by).map(([t, v]) => `<div class="tacc"><span>${esc(TYPES[t] || t)}</span><div class="bar"><i style="width:${(v.ok / v.n) * 100}%"></i></div><b>${v.ok}/${v.n}</b></div>`).join('') : '<p class="small muted">Solve a few problems to see your strong and weak topics.</p>'}</div></div>`;
}
function run(box, level, types, rounds, back) {
  const pool = types.length ? types : ARENA_TYPES[level];
  let r = 0, score = 0, combo = 0, right = 0, last = null;
  const next = () => {
    if (r >= rounds) {
      if (rounds > 1) store.arenaSession(level, score, rounds);
      box.innerHTML = `<div class="card arend"><span class="aric">${icon(right / rounds >= 0.75 ? 'trophy' : right / rounds >= 0.5 ? 'medal' : 'rotate-ccw')}</span><h2>${score} points</h2><p class="muted">True ${right} of ${rounds} · level "${LEVELS.find((l) => l[0] === level)[1]}"</p>
        <p>${right === rounds ? 'Perfect! Try a higher level.' : right / rounds >= 0.6 ? 'Good result. Look at your mistakes and play again.' : 'Read the explanations and review the theory; the problems are new every time.'}</p>
        <div class="btns" style="justify-content:center"><button class="btn p" id="again">${icon('rotate-ccw')} Again</button><button class="btn" id="back">${icon('sliders-horizontal')} Choose a level</button></div></div>`;
      icons();
      $('again').onclick = () => run(box, level, types, rounds, back); $('back').onclick = back;
      return;
    }
    let t; do { t = pool[Math.floor(Math.random() * pool.length)]; } while (pool.length > 1 && t === last);
    last = t;
    const c = challenge(t, level);
    box.innerHTML = `<div class="arh"><span>Round <b>${r + 1}</b> / ${rounds}</span><div class="bar" style="flex:1"><i style="width:${(r / rounds) * 100}%"></i></div><span>${icon('zap')} <b>${score}</b></span><span class="combo ${combo > 1 ? 'on' : ''}">${icon('flame')} ×${combo}</span><button class="btn sm" id="quit">${icon('x')} Exit</button></div><div id="chal"></div>
      <div class="btns" style="justify-content:flex-end;margin-top:12px"><button class="btn p" id="nx" hidden>${r === rounds - 1 ? 'Results' : 'Next problem'} ${icon('arrow-right')}</button></div>`;
    icons();
    $('quit').onclick = back;
    renderChallenge($('chal'), c, (ok) => {
      const bonus = ok && combo >= 2 ? 5 : 0;
      if (ok) { combo++; right++; score += c.pts + bonus; } else combo = 0;
      store.arenaAnswer(t, ok, ok ? c.pts + bonus : 0, `${TYPES[t]} · ${LEVELS.find((l) => l[0] === level)[1]}`);
      if (bonus) $('chal').querySelector('.qfb b').insertAdjacentHTML('afterend', ` <span class="pill y">streak +${bonus}</span>`);
      $('nx').hidden = false; $('nx').focus({ preventScroll: true });
    });
    $('nx').onclick = () => { r++; next(); };
  };
  next();
}
