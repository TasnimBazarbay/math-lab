// Team game: every student answers alone, the right answers move the whole team. The teacher shows the race on the big screen.
import { $, esc } from './ui.js';
import { closed, get, list, now, put, watch } from './store.js';
import { run } from './runner.js';
import { celebrate } from './progress.js';

const TEAMS = [['Blue', '#1f61ec'], ['Orange', '#c25400'], ['Green', '#0a7444'], ['Purple', '#8a4bc9']];
const playersOf = (act) => list('game').filter((g) => g.id.startsWith(`${act.key}~`));
/** Teams of different size are equal: the result is the right answers of one player on average. */
function table(act) {
  const all = playersOf(act), rows = TEAMS.slice(0, act.teams).map(([name, color], i) => { const own = all.filter((g) => g.team === i), right = own.reduce((s, g) => s + g.ok, 0); return { i, name, color, players: own.length, right, mean: own.length ? right / own.length : 0 }; });
  return rows;
}
const race = (act, mine = -1) => `<div class="teams">${table(act).map((t) => `<div class="team"><b>${t.name}${t.i === mine ? ' (you)' : ''}</b><div class="track"><i style="--c:${t.color};width:${Math.round((t.mean / act.questions.length) * 100)}%"></i></div><span class="num">${t.mean.toFixed(1)} <small>of ${act.questions.length}</small><br><small>${t.players} ${t.players === 1 ? 'player' : 'players'}</small></span></div>`).join('')}</div>`;
function winner(act) {
  const all = table(act), top = Math.max(...all.map((t) => t.mean)), best = all.filter((t) => t.mean === top);
  return !top ? 'No right answers this time' : best.length > 1 ? `A draw: ${best.map((t) => t.name).join(' and ')}` : `${best[0].name} team wins`;
}
const left = (act) => Math.max(0, act.ends - now());
const clock = (ms) => `${Math.floor(ms / 6e4)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
const over = (act) => { const a = get('activity', 'current'); return !left(act) || a?.key !== act.key || !a.open; };

/** Calls `tick` every second and `finish` once. */
function timer(act, tick, finish) {
  let done = false;
  const step = () => { if (done) return; if (over(act)) { done = true; stop(); finish(); } else tick(clock(left(act))); };
  const id = setInterval(step, 500), stop = () => { clearInterval(id); off(); }, off = watch('activity', step);
  step();
  return () => { done = true; stop(); };
}

// ---------- the teacher ----------
export function runGame(host, act, { end, again }) {
  host.innerHTML = '<div class="card stack"><div class="row"><p class="clock num" role="timer"></p><p class="grow muted say"></p></div><div class="race"></div></div>';
  const draw = () => { $('.race', host).innerHTML = closed('game') ? '<p class="error">The game needs the new access rules. Publish firebase-rules.json in Firebase.</p>' : race(act); };
  const off = watch('game', draw);
  draw();
  const stop = timer(act, (t) => { $('.clock', host).textContent = t; $('.say', host).textContent = 'Students open any topic and press Join on the blue line at the top.'; }, () => {
    if (get('activity', 'current')?.key === act.key && get('activity', 'current').open) end();
    $('.clock', host).textContent = winner(act); $('.say', host).textContent = '';
    const head = host.previousElementSibling; $('#end', head)?.remove(); $('.tag', head)?.remove();
    host.insertAdjacentHTML('beforeend', '<p style="margin-top:14px"><button type="button" class="btn main">New task</button></p>');
    $('.btn.main', host).onclick = again;
    celebrate();
  });
  return { destroy() { off(); stop(); } };
}

// ---------- a student ----------
export function playGame(host, act, user) {
  const id = `${act.key}~${user.id}`;
  let part = null, stop = null, offs = [], me = null;
  const save = (more) => { me = { ...me, ...more }; put('game', me); };
  const paint = () => { const el = $('.race', host); if (el) el.innerHTML = race(act, me?.team); };
  function finish() {
    part?.destroy(); part = null;
    host.innerHTML = `<div class="card stack"><p class="winner">${winner(act)}</p>${me ? `<p>You gave ${me.ok} right ${me.ok === 1 ? 'answer' : 'answers'} of ${act.questions.length}.</p>` : ''}<div class="race"></div></div>`;
    paint();
    const all = table(act), top = Math.max(...all.map((t) => t.mean));
    if (me && top && all[me.team].mean === top) celebrate();
  }
  function wait() { host.innerHTML = '<div class="card stack"><div class="row"><h2 class="grow">You answered all questions</h2><p class="clock num"></p></div><p class="muted">Wait for the others.</p><div class="race"></div></div>'; paint(); }
  function play() {
    host.innerHTML = `<div class="row" style="margin-bottom:14px"><p class="grow"><b>${TEAMS[me.team][0]} team</b></p><p class="clock num"></p></div><div class="game-q"></div><div class="card gap"><div class="race"></div></div>`;
    paint();
    // everybody starts from another question, so neighbours do not have the same one
    const n = act.questions.length, from = [...user.id].reduce((s, c) => s + c.charCodeAt(0), 0) % n, order = act.questions.map((_, i) => act.questions[(i + from) % n]);
    if (me.n >= n) { wait(); return; }
    let seen = me.n - 1;
    part = run($('.game-q', host), order, { user, start: me.n, each: () => ({ live: act.key }), onAnswer: (res, i) => { if (i <= seen || over(act)) return; seen = i; save({ n: i + 1, ok: me.ok + (res.ok ? 1 : 0), at: now() }); }, done: wait }); // only the first answer counts
  }
  function join() {
    const all = table(act).sort((a, b) => a.players - b.players || a.i - b.i);
    save({ id, name: user.name, team: all[0].i, n: 0, ok: 0, at: now() });
    play();
  }
  me = get('game', id);
  offs.push(watch('game', () => { if (!me && get('game', id)) { me = get('game', id); play(); } paint(); }));
  const begin = () => {
    if (me) play();
    else {
      host.innerHTML = `<div class="card stack"><div class="row"><h2 class="grow">Team game</h2><p class="clock num"></p></div><p>${act.questions.length} questions. Every right answer moves your team. Only your first answer counts.</p><p><button type="button" class="btn main">Join a team</button></p></div>`;
      $('.btn', host).onclick = join;
    }
  };
  begin();
  stop = timer(act, (t) => { const el = $('.clock', host); if (el) el.textContent = t; }, finish);
  return { destroy() { stop?.(); offs.forEach((f) => f()); part?.destroy(); } };
}
