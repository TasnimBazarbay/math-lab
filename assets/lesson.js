// The live lesson of a student: only the current task on the whole screen. The teacher moves everybody to the next one.
import { $, $$, esc, icon, plain } from './ui.js';
import { now, requireUser } from './store.js';
import { groupsClosed, myGroup, watchGroups } from './groups.js';
import { codeOf, join, myReply, reply, watchLesson } from './lesson-data.js';
import { askGroup } from './live-bar.js';
import { mathOf, mountResults, NAMES, TEAMS, teamsOf, winnerOf } from './lesson-show.js';
import { mountAny, run } from './runner.js';
import { mountBoard } from '../solids/board.js';
import { answerText } from '../solids/questions.js';
import { loadMaths, rich } from './maths.js';
import { celebrate, saveAnswer, topicUrl } from './progress.js';

const user = requireUser('');
const top = $('.room-bar'), host = $('.room');
let lesson = null, view = null, key = '', group = null, off = null, leave = null, score = { right: 0, of: 0 };

if (user?.role === 'teacher') location.replace('teacher.html#lesson');
else if (user) {
  host.innerHTML = '<p class="muted">Opening the lesson…</p>';
  Promise.all([loadMaths(), document.fonts?.ready]).then(() => { watchGroups(look); look(); });
}

function look() {
  const mine = myGroup();
  if (mine === '') askGroup(); else $('#group-choice')?.remove();
  if (mine === group) return;
  group = mine; off?.(); off = null;
  if (group) off = watchLesson(group, show); else if (mine === undefined) wait(groupsClosed() ? 'Live lessons are not switched on yet' : 'No connection', 'Tell your teacher or reload the page.');
}
const bar = (l) => { top.innerHTML = `<span class="live-dot">${icon('live')}Live</span><b class="grow">${esc(l?.title || 'Live lesson')}</b>${l ? `<span class="num">${l.step + 1} of ${l.count}</span>` : ''}<a class="btn" href="index.html">Leave</a>`; };
function wait(title, text, more = '') { bar(null); host.innerHTML = `<div class="card stack room-card"><h1>${esc(title)}</h1><p class="muted">${esc(text)}</p>${more}</div>`; }

function show(l) {
  const was = lesson;
  lesson = l;
  if (!l || l.id !== was?.id) { leave?.(); leave = null; }
  if (!l) {
    view?.destroy(); view = null; key = '';
    if (was) wait('The lesson is over', score.of ? `You gave ${score.right} right ${score.right === 1 ? 'answer' : 'answers'} of ${score.of}.` : 'Thank you for your work.', `<p class="row">${was.topic ? `<a class="btn main" href="${topicUrl(was.topic)}">Repeat the topic</a>` : ''}<a class="btn" href="index.html">All topics</a></p>`);
    else wait('No live lesson right now', 'It opens here by itself when your teacher starts it.', '<p><a class="btn" href="index.html">All topics</a></p>');
    return;
  }
  if (!leave) { leave = join(l); score = { right: 0, of: 0 }; }
  bar(l);
  if (key === `${l.id}/${l.step}`) { view?.update(l); return; }
  key = `${l.id}/${l.step}`;
  view?.destroy();
  view = mountStep(l);
  host.classList.toggle('wide', l.kinds[l.step] === 'vibe');
  scrollTo(0, 0);
}

function mountStep(l0) {
  const i = l0.step, kind = l0.kinds[i], my = key;
  let l = l0, parts = [], seen = null, sent = null, busy = false, dead = false;
  const [name, ic, tone] = NAMES[kind], s0 = l0.now;
  host.innerHTML = `<div class="room-step"><p class="room-kind"><span class="sec-ic ${tone}">${icon(ic)}</span>${name}</p>${kind === 'question' || (kind === 'game' && s0.text === NAMES.game[0]) ? '' : `<h1>${rich(s0.text || '')}</h1>${s0.math ? `<p class="room-math">${mathOf(s0.math)}</p>` : ''}`}<div class="do"></div><p class="say" role="status"></p><p class="error" role="alert"></p><div class="see"></div></div>`;
  const act = $('.do', host), say = (t) => { $('.room-step > .say', host).textContent = t; }, alive = () => !dead && key === my;
  const send = async (value) => {
    $('.room-step > .error', host).textContent = '';
    const ok = await reply(l, i, value);
    if (!alive()) return ok;
    if (ok) sent = value; else $('.room-step > .error', host).textContent = l.now.open ? 'It was not sent. Check the internet and try again.' : '';
    update(l); return ok;
  };

  function update(next) {
    l = next;
    const s = l.now;
    if (kind === 'explain') return;
    if (kind === 'game') { game.update(s); return; }
    act.hidden = !s.open && kind !== 'question';
    if (kind === 'question') act.inert = !s.open || sent !== null || busy;
    const stopped = s.open ? '' : 'Your teacher stopped the answers.', vote = s.shown && s.voting && !s.result ? 'Vote for the best one.' : '';
    say(vote || (kind === 'question' && s.shown ? `${sent ? (sent.ok ? 'Correct.' : 'Not correct.') : ''} The answer: ${plain(answerText(s.question))}.`.trim() : stopped || (sent === null || kind === 'draw' ? '' : kind === 'vibe' ? 'Sent. You can make it better and send it again.' : 'Sent. Wait for your teacher.')));
    $('.room-step > .say', host).classList.toggle('good', Boolean(kind === 'question' && s.shown && sent?.ok));
    if (s.shown && !seen) { seen = mountResults($('.see', host), l, i); parts.push(seen); } else if (!s.shown && seen) { seen.destroy(); parts = parts.filter((p) => p !== seen); seen = null; $('.see', host).innerHTML = ''; } else seen?.update(l);
  }

  const game = kind === 'game' ? mountGame(act, l0, i, send, parts) : null;
  if (kind === 'explain') act.innerHTML = `${(s0.lines || []).map((x) => `<p>${rich(x)}</p>`).join('')}<p class="muted">Look at the big screen.</p>`;
  if (kind === 'draw') myReply(l0, i).then((old) => { if (alive()) { sent = old; parts.push(mountBoard(act, { items: old || [], bg: s0.bg, onchange: (items) => reply(l, i, items) })); } });
  if (kind === 'vibe') import('./vibe.js').then(({ mountTask }) => {
    if (!alive()) return;
    const old = Promise.all([myReply(l0, i), codeOf(l0, i)]).then(([v, c]) => { if (!v || !c) return null; if (alive()) { sent = v; update(l); } return { ...c, text: v.text }; }).catch(() => null);
    parts.push(mountTask(act, { place: `lesson-${l0.id}-s${i}`, old, send }));
  }).catch((err) => { console.error(err); act.innerHTML = '<p class="error">This step did not load. Check the internet and reload the page.</p>'; });
  if (kind === 'text' || kind === 'cloud') {
    act.innerHTML = `<form class="stack">${kind === 'text' ? '<textarea maxlength="300" rows="4" aria-label="Your answer"></textarea>' : [1, 2, 3].map((n) => `<input type="text" maxlength="24" aria-label="Word ${n}" placeholder="Word ${n}${n > 1 ? ' (if you want)' : ''}">`).join('')}<button class="btn main">Send</button></form>`;
    const f = $('form', act), fields = $$('textarea, input', f), fill = (v) => { if (v === null) return; sent = v; fields.forEach((el, n) => { if (!el.value) el.value = (kind === 'text' ? v : v[`w${n}`]) || ''; }); $('.btn', f).textContent = 'Send again'; update(l); };
    f.onsubmit = async (e) => { e.preventDefault(); const v = kind === 'text' ? fields[0].value.trim() : Object.fromEntries(fields.map((el, n) => [`w${n}`, el.value.trim()]).filter((x) => x[1])); if (!Object.keys(v).length) { $('.room-step > .error', host).textContent = 'Write something first.'; return; } if (await send(v) && alive()) $('.btn', f).textContent = 'Send again'; };
    myReply(l0, i).then((v) => alive() && fill(v));
  }
  if (kind === 'poll') {
    act.innerHTML = `<div class="choices">${s0.options.map((o, n) => `<button type="button" class="btn choice" aria-pressed="false" data-n="${n}">${rich(o)}</button>`).join('')}</div>`;
    const mark = (n) => $$('.choice', act).forEach((b) => b.setAttribute('aria-pressed', +b.dataset.n === n));
    $$('.choice', act).forEach((b) => { b.onclick = async () => { if (await send(+b.dataset.n) && alive()) mark(sent); }; });
    myReply(l0, i).then((v) => { if (alive() && v !== null) { sent = v; mark(v); update(l); } });
  }
  if (kind === 'question') myReply(l0, i).then((old) => {
    if (!alive()) return;
    if (old) { sent = old; act.innerHTML = '<div class="card"><p class="quiz-q"></p></div>'; $('.quiz-q', act).textContent = `Your answer: ${plain(old.given)}`; update(l); return; }
    parts.push(mountAny(act, s0.question, { user, test: true, onAnswer: async (res, given) => {
      if (sent !== null || busy) return;
      busy = true; act.inert = true; say('Sending…');
      const ok = await send({ given: String(given).slice(0, 100), ok: Boolean(res.ok), ...(res.label && { mistake: plain(res.label).slice(0, 100) }) });
      busy = false;
      if (alive()) update(l);
      if (ok) { score.of++; if (res.ok) score.right++; saveAnswer(user, s0.question, { given: plain(String(given)), res, live: l.id }); }
    } }));
  });
  update(l0);
  return { update, destroy() { dead = true; parts.forEach((p) => p.destroy()); } };
}

/** The team game: everybody answers alone, right answers move the team. */
function mountGame(box, l, i, send, parts) {
  let me = null, part = null, state = '', s = l.now, all = [], loaded = false, heard = false, partied = false;
  box.innerHTML = '<div class="game-top row"><b class="grow team-name"></b><p class="clock num" role="timer"></p></div><div class="game-q"></div><div class="race"></div>';
  const q = $('.game-q', box), left = () => (s.ends ? Math.max(0, s.ends - now()) : 0);
  const race = mountResults($('.race', box), l, i, { onchange: (x) => { all = x; heard = true; const own = x.find((r) => r.own); if (own?.value && !me) { me = own.value; step(); } if (state === 'over') over(); } });
  // nobody joins before the old result is known: a reload must not start the game again
  myReply(l, i).then((old) => { loaded = true; if (old && !me) me = old; step(); });
  /** The last answers may still be on the way, so the result is drawn again after every change. */
  function over() {
    const text = heard ? winnerOf(s, all) : 'Counting the answers…';
    q.innerHTML = `<div class="card stack"><p class="winner">${text}</p>${me ? `<p>You gave ${me.ok} right ${me.ok === 1 ? 'answer' : 'answers'} of ${s.questions.length}.</p>` : ''}</div>`;
    if (heard && me && !partied && text.startsWith(TEAMS[me.team][0])) { partied = true; celebrate(); }
  }
  const answer = (more) => { me = { ...me, ...more }; send(me); };
  function step() {
    const next = !s.open || (s.ends && !left()) ? 'over' : !me ? (loaded ? 'join' : 'load') : !s.ends ? 'ready' : me.n >= s.questions.length ? 'done' : 'play';
    if (me) $('.team-name', box).textContent = `${TEAMS[me.team][0]} team`;
    if (next === state) return;
    state = next; part?.destroy(); part = null;
    if (next === 'join') { q.innerHTML = `<div class="card stack"><p>${s.questions.length} questions. Every right answer moves your team. Only your first answer counts.</p><p><button type="button" class="btn main">Join a team</button></p></div>`; $('.btn', q).onclick = () => { const t = teamsOf(s, all).sort((a, b) => a.players - b.players || a.i - b.i)[0]; me = { team: t.i, n: 0, ok: 0 }; send(me); step(); }; }
    if (next === 'ready') q.innerHTML = '<div class="card"><p>You are in the team. The game starts when your teacher presses Start.</p></div>';
    if (next === 'done') q.innerHTML = '<div class="card"><p>You answered all questions. Wait for the others.</p></div>';
    if (next === 'load') q.innerHTML = '<div class="card"><p class="muted">Loading the game…</p></div>';
    if (next === 'over') over();
    if (next === 'play') {
      // everybody starts from another question, so neighbours do not have the same one
      const n = s.questions.length, from = [...user.id].reduce((x, c) => x + c.charCodeAt(0), 0) % n, order = s.questions.map((_, k) => s.questions[(k + from) % n]);
      let last = me.n - 1;
      part = run(q, order, { user, start: me.n, each: () => ({ live: l.id }), onAnswer: (res, k) => { if (k <= last || state !== 'play') return; last = k; score.of++; if (res.ok) score.right++; answer({ n: k + 1, ok: me.ok + (res.ok ? 1 : 0) }); }, done: step });
    }
  }
  const tick = () => { const t = left(); $('.clock', box).textContent = s.ends && s.open ? `${Math.floor(t / 6e4)}:${String(Math.floor(t / 1000) % 60).padStart(2, '0')}` : ''; if (state !== 'play' || !t || !s.open) step(); };
  const id = setInterval(tick, 500);
  parts.push(race, { destroy() { clearInterval(id); part?.destroy(); } });
  step();
  return { update(next) { s = next; tick(); } };
}
