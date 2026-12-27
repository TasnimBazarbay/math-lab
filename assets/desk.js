// The live lesson of the teacher: the plan of the lesson, the big screen for the class and the results after it.
import { $, $$, askBin, esc, icon, plain } from './ui.js';
import { now } from './store.js';
import { groupName, groups, groupsClosed } from './groups.js';
import { endLesson, goTo, newVote, patchStep, startLesson, votes, watchLesson, watchPresent, watchReplies } from './lesson-data.js';
import { MADE, mathOf, mountResults, NAMES, winnerOf } from './lesson-show.js';
import { tasksFor } from './vibe-examples.js';
import { bankOf, gameQuestions, newStep, planFor } from './plans.js';
import { classOf } from './students.js';
import { makeLesson, minutesOf } from './maker.js';
import { back, face, heading } from './topic.js';
import { rich } from './maths.js';
import { plotStage } from './plot.js';
import { mountAny } from './runner.js';
import { download } from './xlsx.js';
import { mountShorts } from '../solids/shorts.js';
import { solidStage } from '../solids/scenes.js';
import { tex } from '../solids/text.js';
import { BACKGROUNDS } from '../solids/board.js';
import { answerText, isFind, makeQuestion, optionsOf, questionText } from '../solids/questions.js';
import { topicOf } from '../solids/topics.js';

const textOf = (s) => (s.kind === 'question' ? questionText(s.question) : s.text);
const planKey = (topic, group) => `mathlab-plan:${group}:${topic.id}`; // every group has its own plan
const keep = (topic, group, plan) => { try { sessionStorage.setItem(planKey(topic, group), JSON.stringify(plan)); } catch { /* the plan lives until the page is closed */ } };
const kept = (topic, group) => { try { return JSON.parse(sessionStorage.getItem(planKey(topic, group))); } catch { return null; } };

const chips = (all) => (all.length ? `<ul class="chips">${all.map((p) => `<li>${face(p.name)}${esc(p.name)}</li>`).join('')}</ul>` : '<p class="muted">Nobody.</p>');
const HOW = [['play', 'sky', '1. You press Start', 'This page becomes the big screen for the class.'], ['phone', 'teal', '2. Students press Join', 'The button appears on their phones. No code is needed.'], ['next', 'lilac', '3. You press Next', 'Everybody gets the next step. The answers appear on your screen.']];

const IDEAS = [['curve', 'sky', '40 minutes, new topic'], ['repeat', 'teal', 'Revision of our mistakes'], ['ask', 'lilac', 'Short check, 15 minutes'], ['flag', 'pink', 'Fun lesson with a game']];
/** Questions of the topic that students of the group have wrong now, the most frequent first. */
const wrongOf = (topic, group) => { const n = {}; classOf(group).forEach((s) => Object.entries(s.q || {}).forEach(([id, e]) => { if (e && !e.r && topicOf(e.i).id === topic.id) n[id] = (n[id] || 0) + 1; })); return Object.keys(n).sort((a, b) => n[b] - n[a]); };

/** `move(id)` opens the same page with another topic. */
export function deskPage(host, topic, group, user, move) {
  let room = null, part = null, last = null;
  const off = watchLesson(group, (l) => {
    if (l && !l.over) {
      if (room?.id === l.id) room.update(l); else { room?.destroy(); part?.destroy?.(); part = null; host.innerHTML = ''; room = mountRoom(l, user); }
      return;
    }
    const ended = room;
    room?.destroy(); room = null; last = l;
    if (ended && l) results(l); else if (!part) builder();
  });

  // ---------- the plan ----------
  function builder() {
    part?.destroy?.();
    let plan = kept(topic, group) || planFor(topic), problem = tasksFor(topic.id)[0], told = null, undo = null, gone = null;
    try { told = JSON.parse(sessionStorage.getItem('mathlab-maker')); sessionStorage.removeItem('mathlab-maker'); } catch { /* nothing was asked */ }
    part = {};
    const ask = (text) => {
      const x = makeLesson(text, topic, { old: plan, weak: wrongOf(topic, group) });
      told = { text, say: x.say, notes: x.notes, ok: x.ok, unused: x.unused }; gone = null;
      if (x.topic.id !== topic.id) { told.from = [topic.id, topic.name]; keep(x.topic, group, x.plan); sessionStorage.setItem('mathlab-maker', JSON.stringify(told)); move(x.topic.id); return; }
      if (x.ok) { undo = plan; plan = x.plan; }
      draw(); $('.maker input', host).focus({ preventScroll: true });
    };
    const draw = () => {
      keep(topic, group, plan);
      const others = groups().filter((g) => { const x = g.id !== group && kept(topic, g.id); return x && JSON.stringify(x) !== JSON.stringify(plan); });
      host.innerHTML = `${last ? `<div class="card row last-lesson"><p class="grow"><b>Last lesson:</b> ${esc(last.title)}</p><button type="button" class="btn" data-a="last">See the results</button></div>` : ''}
        <section class="card maker"><h2>What lesson do you want?</h2>
          <form novalidate><input type="text" maxlength="200" autocomplete="off" aria-label="What lesson do you want?" placeholder="For example: 40 minutes, more practice, no drawing" value="${esc(told?.text || '')}"><button class="btn main">Make the lesson</button></form>
          ${told ? `<div class="made" role="status"><p class="${told.ok ? '' : 'error'}">${esc(told.say)}</p>${told.notes.length ? `<ul class="row">${told.notes.map((x) => `<li class="tag">${esc(x)}</li>`).join('')}</ul>` : ''}${told.unused?.length ? `<p class="small muted">I do not know what to do with: ${esc(told.unused.join(', '))}. Change the steps by hand if you need it.</p>` : ''}${told.from ? `<button type="button" class="btn soft" data-a="from">${icon('left')} Back to ${esc(told.from[1])}</button>` : ''}${undo ? `<button type="button" class="btn soft" data-a="undo">${icon('undo')} Take my old steps back</button>` : ''}</div>`
            : `<div class="ideas">${IDEAS.map(([ic, tone, text]) => `<button type="button" class="idea"><span class="sec-ic ${tone}">${icon(ic)}</span><span>${text}</span></button>`).join('')}</div>`}
          <p class="small muted">It follows simple rules and is always free. You can change every step below${told ? ', or write here, for example: add a game' : ''}.</p></section>
        <section class="card stack vibe-now">${heading('spark', 'lilac', 'Vibe coding now')}<p class="muted">Give one problem. The students find out by themselves what to build, make it in 3D with any AI and send it to you. They see no examples and no hints.</p>
          <label class="field"><span>Problem for the class</span><textarea maxlength="300" rows="2">${esc(problem)}</textarea></label>
          <div class="row"><button type="button" class="btn main" data-a="vibe" ${group ? '' : 'disabled'}>${group ? `Start Vibe coding with ${esc(groupName(group))}` : 'Choose a group first'}</button><button type="button" class="btn" data-a="idea">${icon('repeat')} Another idea</button></div><p class="error" data-e="vibe" role="alert"></p></section>
        <section class="card desk-plan"><div class="hero-strip" aria-hidden="true"></div><div class="desk-top"><div class="grow"><h2>${esc(topic.name)}</h2><p class="muted">${plan.length} ${plan.length === 1 ? 'step' : 'steps'}, about ${minutesOf(plan)} minutes. Change them or start right away.</p></div><button type="button" class="btn main" data-a="start" ${plan.length && group ? '' : 'disabled'}>${group ? `Start with ${esc(groupName(group))}` : 'Choose a group first'}</button></div>
          <ol class="how">${HOW.map(([ic, tone, name, text]) => `<li><span class="sec-ic ${tone}">${icon(ic)}</span><span><b>${name}</b><span class="small muted">${text}</span></span></li>`).join('')}</ol>
          <p class="error" role="alert"></p>
          <h3 class="plan-name">Steps of the lesson</h3>
          <ol class="plan">${plan.map((s, i) => { const [name, ic, tone] = NAMES[s.kind]; return `<li data-i="${i}"><span class="num muted">${i + 1}</span><span class="sec-ic ${tone}">${icon(ic)}</span><span class="grow"><b>${name}</b><span class="muted">${s.kind === 'game' ? `${s.count} questions, ${s.teams} teams, ${s.minutes} minutes` : esc(plain(textOf(s)))}</span></span><span class="row tools"><button type="button" class="btn only" data-a="up" aria-label="Move step ${i + 1} up" title="Move up" ${i ? '' : 'disabled'}>${icon('up')}</button><button type="button" class="btn only" data-a="down" aria-label="Move step ${i + 1} down" title="Move down" ${i < plan.length - 1 ? '' : 'disabled'}>${icon('low')}</button><button type="button" class="btn" data-a="edit">Edit</button><button type="button" class="btn only danger" data-a="cut" aria-label="Remove step ${i + 1}" title="Remove">${icon('bin')}</button></span></li>`; }).join('')}</ol></section>
        <section class="card stack">${heading('plus', 'lilac', 'Add a step')}<div class="kinds">${Object.entries(NAMES).map(([k, [name, ic, tone]]) => `<button type="button" class="btn" data-k="${k}"><span class="sec-ic ${tone}">${icon(ic)}</span>${name}</button>`).join('')}</div><p class="row"><button type="button" class="btn soft" data-a="reset">${icon('repeat')} Take the ready lesson again</button>${others.map((g) => `<button type="button" class="btn soft" data-from="${esc(g.id)}">${icon('list')} Copy the plan of ${esc(g.name)}</button>`).join('')}</p></section><dialog class="edit"></dialog>`;
      $('.maker form', host).onsubmit = (e) => { e.preventDefault(); const text = $('.maker input', host).value.trim(); if (text) ask(text); };
      const words = $('.vibe-now textarea', host), refused = () => (groupsClosed() ? 'The database does not allow lessons yet. Publish the new access rules in Firebase.' : 'The lesson did not start. Check the internet and try again.');
      words.oninput = () => { problem = words.value; };
      $('[data-a=idea]', host).onclick = () => { const all = tasksFor(topic.id); problem = words.value = all[(all.indexOf(problem) + 1) % all.length]; };
      $('[data-a=vibe]', host).onclick = async (e) => {
        const text = problem.trim(), bad = $('[data-e=vibe]', host);
        bad.textContent = text ? '' : 'Write a problem for the class.';
        if (!text) { words.focus(); return; }
        e.currentTarget.disabled = true;
        if (!await startLesson(group, { topic: topic.id, title: topic.name, steps: [{ kind: 'vibe', text }] })) { $('[data-a=vibe]', host).disabled = false; bad.textContent = refused(); }
      };
      $$('.idea', host).forEach((b) => { b.onclick = () => ask(b.textContent.trim()); });
      if ($('[data-a=from]', host)) $('[data-a=from]', host).onclick = () => move(told.from[0]);
      if ($('[data-a=undo]', host)) $('[data-a=undo]', host).onclick = () => { plan = undo; undo = told = gone = null; draw(); };
      if (gone) { const li = document.createElement('li'); li.className = 'gone'; li.innerHTML = `<span class="grow">${NAMES[gone.step.kind][0]} is removed.</span><button type="button" class="btn soft" data-a="return">${icon('undo')} Bring it back</button>`; $('button', li).onclick = () => { plan.splice(gone.i, 0, gone.step); gone = null; draw(); }; const at = $$('.plan li', host)[gone.i]; if (at) at.before(li); else $('.plan', host).append(li); }
      $$('.plan li[data-i]', host).forEach((li) => {
        const i = +li.dataset.i, swap = (j) => { gone = null; [plan[i], plan[j]] = [plan[j], plan[i]]; draw(); };
        $('[data-a=up]', li).onclick = () => swap(i - 1); $('[data-a=down]', li).onclick = () => swap(i + 1);
        $('[data-a=cut]', li).onclick = (e) => { askBin(e.currentTarget, () => { gone = { i, step: plan[i] }; plan.splice(i, 1); draw(); $('[data-a=return]', host).focus({ preventScroll: true }); }); };
        $('[data-a=edit]', li).onclick = () => editStep($('dialog.edit', host), topic, plan[i], (s) => { plan[i] = s; draw(); });
      });
      $$('[data-k]', host).forEach((b) => { b.onclick = () => editStep($('dialog.edit', host), topic, newStep(topic, b.dataset.k), (s) => { gone = null; plan.push(s); draw(); }); });
      if ($('[data-a=reset]', host)) $('[data-a=reset]', host).onclick = () => { plan = planFor(topic); undo = told = gone = null; draw(); };
      $$('[data-from]', host).forEach((x) => { x.onclick = () => { undo = plan; plan = kept(topic, x.dataset.from); told = { text: '', say: 'The plan is copied. It is now the plan of this group too.', notes: [], ok: true }; gone = null; draw(); }; });
      if ($('[data-a=last]', host)) $('[data-a=last]', host).onclick = () => results(last);
      $('[data-a=start]', host).onclick = async (e) => {
        e.target.disabled = true;
        const steps = plan.map((s) => (s.kind === 'game' ? { ...s, questions: gameQuestions(topic, s.count) } : s)).filter((s) => s.kind !== 'game' || s.questions.length);
        if (!await startLesson(group, { topic: topic.id, title: topic.name, steps })) { e.target.disabled = false; $('.desk-plan .error', host).textContent = refused(); }
      };
    };
    draw();
  }

  // ---------- after the lesson ----------
  async function results(l) {
    part?.destroy?.();
    let on = true;
    part = { destroy() { on = false; } };
    host.innerHTML = '<p class="muted">Counting the answers…</p>';
    const once = (f) => new Promise((ok) => { let stop = null, done = false; const end = (x) => { if (done) return; done = true; ok(x); setTimeout(() => stop?.()); }; stop = f(end); setTimeout(() => end(null), 10000); }); // null: the internet is slow, that is not the same as "nobody"
    const here = await once((cb) => watchPresent(l, cb)), all = [];
    for (let i = 0; i < l.count && on && here && !all.includes(null); i++) all.push(await once((cb) => watchReplies(l, i, (r) => cb(Object.assign(r, { votes: votes(l, i).counts })))));
    if (!on) return;
    if (!here || all.includes(null)) {
      host.innerHTML = `${back('Back to the plan')}<section class="card stack">${heading('clock', 'pink', 'The results did not load yet')}<p>The internet is slow. The answers are safe in the database.</p><p><button type="button" class="btn main" data-a="retry">Try again</button></p></section>`;
      $('[data-a=back]', host).onclick = builder; $('[data-a=retry]', host).onclick = () => results(l);
      return;
    }
    const people = new Map([...classOf(l.group), ...here].map((p) => [p.id, p.name])), missing = classOf(l.group).filter((s) => !here.some((p) => p.id === s.id));
    const line = (s, r) => { if (s.kind === 'explain') return ''; if (!r.length) return 'No answers'; if (s.kind === 'question') { const ok = r.filter((x) => x.value?.ok).length; return `${ok} of ${r.length} right`; } if (s.kind === 'game') return winnerOf(s, r); if (s.kind === 'poll') { const n = s.options.map((_, k) => r.filter((x) => x.value === k).length), top = n.indexOf(Math.max(...n)); return `${plain(s.options[top])}: ${n[top]} of ${r.length}`; } return `${r.length} ${r.length === 1 ? 'answer' : 'answers'}`; };
    const best = (s, r) => { const top = Math.max(0, ...Object.values(r.votes || {})); return ['text', 'vibe'].includes(s.kind) && top ? r.filter((x) => r.votes[x.id] === top).map((x) => x.value.text ?? x.value)[0] : ''; };
    host.innerHTML = `${back('Back to the plan')}<div class="two"><section class="card stack">${heading('people', 'teal', `In the lesson: ${here.length}`)}${chips(here)}</section><section class="card stack">${heading('clock', 'pink', `Not in the lesson: ${missing.length}`)}${chips(missing)}</section></div>
      <section class="card stack gap"><div class="row">${heading('chart', 'sky', `Results: ${l.title}`)}<button type="button" class="btn" data-a="excel">Download for Excel</button></div><ol class="plan">${l.steps.map((s, i) => { const [name, ic, tone] = NAMES[s.kind]; return `<li><span class="num muted">${i + 1}</span><span class="sec-ic ${tone}">${icon(ic)}</span><span class="grow"><b>${name}</b><span class="muted">${s.kind === 'game' ? `${s.questions?.length || s.count} questions, ${s.teams} teams` : esc(plain(textOf(s) || ''))}</span>${best(s, all[i]) ? `<span>The best answer: ${esc(best(s, all[i]))}</span>` : ''}${s.kind === 'vibe' && all[i].length ? '<span><a class="btn" href="#students=works">Open the works</a></span>' : ''}</span><b class="num">${esc(line(s, all[i]))}</b></li>`; }).join('')}</ol></section>`;
    $('[data-a=back]', host).onclick = builder;
    $('[data-a=excel]', host).onclick = () => {
      const cell = (s, v) => (v === undefined || v === null ? '' : s.kind === 'question' ? `${v.ok ? 'right' : 'wrong'}: ${plain(v.given)}` : s.kind === 'poll' ? plain(s.options[v]) : s.kind === 'cloud' ? Object.values(v).join(', ') : s.kind === 'game' ? `${v.ok} of ${s.questions.length}` : s.kind === 'draw' ? 'drawing' : s.kind === 'vibe' ? v.text : v), asked = l.steps.map((s, i) => [s, all[i], i]).filter(([s]) => s.kind !== 'explain');
      download(`Math Lab lesson ${l.title}`, [['Lesson', [['Student', 'In the lesson', ...asked.map(([s, , i]) => `${i + 1}. ${NAMES[s.kind][0]}: ${plain(textOf(s) || '').slice(0, 60)}`)], ...[...people].sort((a, b) => a[1].localeCompare(b[1])).map(([id, name]) => [name, here.some((p) => p.id === id) ? 'yes' : 'no', ...asked.map(([s, r]) => cell(s, r.find((x) => x.student === id)?.value))])]]]);
    };
  }
  return { destroy() { off(); room?.destroy(); part?.destroy?.(); } };
}

// ---------- one step in a window ----------
function editStep(box, topic, step, done) {
  const { kind } = step, qs = bankOf(topic), field = (label, html) => `<label class="field"><span>${label}</span>${html}</label>`, pick = (name, all, on) => `<select name="${name}">${all.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(on) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  let q = step.question;
  const known = q && qs.some((x) => x.id === q.id);
  box.innerHTML = `<form class="stack" novalidate>${heading(NAMES[kind][1], NAMES[kind][2], NAMES[kind][0])}
    ${kind === 'question' ? field('Question', pick('q', [...(known ? [] : [['', plain(questionText(q))]]), ...qs.map((x) => [x.id, plain(questionText(x))])], known ? q.id : '')) + '<div class="preview muted"></div>' + (!topic.section || topic.canMake ? '<p><button type="button" class="btn" data-a="new">New numbers</button></p>' : '') : ''}
    ${kind === 'game' ? `<div class="form2">${field('Teams', pick('teams', [2, 3, 4].map((n) => [n, n]), step.teams))}${field('Questions', pick('count', [5, 8, 10].map((n) => [n, n]), step.count))}${field('Minutes', pick('minutes', [3, 5, 8, 10, 15].map((n) => [n, n]), step.minutes))}</div>` : ''}
    ${kind === 'vibe' ? '<p class="muted">The students find out by themselves what to build. Do not name the figure in the problem.</p>' : ''}${['question', 'game'].includes(kind) ? '' : field(kind === 'explain' ? 'Title' : 'Task for the class', `<textarea name="text" maxlength="300" rows="3">${esc(step.text)}</textarea>`)}
    ${kind === 'explain' ? field('Text for the phones', `<textarea name="lines" maxlength="600" rows="3">${esc((step.lines || []).join('\n'))}</textarea>`) + (topic.shorts.length ? field('Animation', pick('short', [['', 'No animation'], ...topic.shorts.map((s) => [s.id, s.title])], step.short || '')) : '') : ''}
    ${kind === 'vibe' ? `<p><button type="button" class="btn" data-a="idea">${icon('repeat')} Another idea</button></p>` : ''}
    ${kind === 'draw' ? field('Background', pick('bg', Object.entries(BACKGROUNDS), step.bg)) : ''}
    ${kind === 'poll' ? field('Choices, one on each line', `<textarea name="options" maxlength="600" rows="4">${esc(step.options.join('\n'))}</textarea>`) : ''}
    <p class="error" role="alert"></p><div class="row"><button class="btn main">Save step</button><button type="button" class="btn" data-a="close">Cancel</button></div></form>`;
  const f = $('form', box), el = f.elements, look = () => { if (kind === 'question') $('.preview', f).innerHTML = `<p>${rich(questionText(q))}</p><p>Answer: ${rich(answerText(q))}</p>`; };
  if (kind === 'question') el.q.onchange = () => { q = qs.find((x) => x.id === el.q.value) || step.question; look(); };
  if ($('[data-a=new]', f)) $('[data-a=new]', f).onclick = () => { q = makeQuestion(topic.id); if (!el.q.options[0].value) el.q.options[0].remove(); el.q.insertAdjacentHTML('afterbegin', `<option value="" selected>${esc(plain(questionText(q)))}</option>`); el.q.value = ''; step = { ...step, question: q }; look(); };
  if (kind === 'vibe') $('[data-a=idea]', f).onclick = () => { const all = tasksFor(topic.id); el.text.value = all[(all.indexOf(el.text.value) + 1) % all.length]; };
  $('[data-a=close]', f).onclick = () => box.close();
  f.onsubmit = (e) => {
    e.preventDefault();
    const s = { ...step, kind }, lines = (x) => x.value.split('\n').map((t) => t.trim()).filter(Boolean), bad = (t) => { $('.error', f).textContent = t; };
    if (el.text) { s.text = el.text.value.trim(); if (!s.text) return bad('Write a text for the class.'); }
    if (kind === 'question') s.question = q;
    if (kind === 'game') Object.assign(s, { teams: +el.teams.value, count: +el.count.value, minutes: +el.minutes.value });
    if (kind === 'explain') { s.lines = lines(el.lines); delete s.short; if (el.short?.value) s.short = el.short.value; }
    if (kind === 'draw') s.bg = el.bg.value;
    if (kind === 'poll') { s.options = lines(el.options).slice(0, 6); if (s.options.length < 2) return bad('Write at least two choices.'); }
    box.close(); done(s);
  };
  look();
  box.showModal();
}

// ---------- the big screen ----------
const WALLS = [...MADE, 'cloud']; // the students write these themselves, so the teacher decides when the class sees them
function mountRoom(first, user) {
  let peek = false, l = first, at = -1, parts = [], shown = null, replied = [], here = [], clock = 0, sure = 0;
  const topic = topicOf(l.topic), el = document.createElement('div');
  el.className = 'desk-room'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Live lesson');
  el.innerHTML = `<header class="room-bar"><span class="live-dot">${icon('live')}Live</span><b class="grow">${esc(groupName(l.group))}: ${esc(l.title)}</b><button type="button" class="btn" data-a="who"></button><button type="button" class="btn" data-a="full">Full screen</button><button type="button" class="btn" data-a="end">End lesson</button></header>
    <main class="room"></main><footer class="room-foot"><button type="button" class="btn" data-go="back">Back</button><div class="room-tools row"></div><span class="grow room-dots" aria-hidden="true"></span><button type="button" class="btn main" data-go="next"></button></footer><dialog class="edit who-box"></dialog>`;
  document.body.append(el); document.body.classList.add('in-room');
  const main = $('.room', el), error = (t) => { let e = $('.room > .error', el); if (!e) { main.insertAdjacentHTML('afterbegin', '<p class="error" role="alert"></p>'); e = $('.room > .error', el); } e.textContent = t; };
  const set = async (x) => { if (!await patchStep(l.group, x)) error('It did not work. Check the internet and try again.'); };
  const go = async (i) => { $('[data-go=next]', el).disabled = true; if (!await goTo(l.group, i)) error('It did not work. Check the internet and try again.'); $('[data-go=next]', el).disabled = false; };
  $('[data-go=back]', el).onclick = () => go(l.step - 1);
  $('[data-go=next]', el).onclick = () => { if (l.step < l.count - 1) go(l.step + 1); else endLesson(l.group); };
  $('[data-a=full]', el).onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else el.requestFullscreen?.().catch(() => {}); };
  $('[data-a=end]', el).onclick = (e) => { const b = e.target; if (sure) { endLesson(l.group); return; } sure = 1; b.textContent = 'End for everybody?'; b.onblur = () => { sure = 0; b.textContent = 'End lesson'; }; };
  $('[data-a=who]', el).onclick = () => { const box = $('.who-box', el), missing = classOf(l.group).filter((s) => !here.some((p) => p.id === s.id)); box.innerHTML = `<div class="stack"><h2>In the lesson</h2>${chips(here.map((p) => ({ name: p.name + (p.on ? '' : ' (left)') })))}${missing.length ? `<h3>Not here</h3>${chips(missing)}` : ''}<p><button type="button" class="btn">Close</button></p></div>`; $('.btn', box).onclick = () => box.close(); box.showModal(); };
  const keys = (e) => { if (e.target.closest?.('input, textarea, select, dialog, .short')) return; if (e.key === 'ArrowRight' && l.step < l.count - 1) go(l.step + 1); if (e.key === 'ArrowLeft' && l.step) go(l.step - 1); };
  addEventListener('keydown', keys);

  const people = () => { const n = here.filter((p) => p.on).length; $('[data-a=who]', el).textContent = `${n} ${n === 1 ? 'student' : 'students'}`; gauge(); };
  const gauge = () => { const g = $('.gauge', el); if (g && l.now.voting && !l.now.result) { const n = Object.values(votes(l, l.step).counts).reduce((x, y) => x + y, 0); g.innerHTML = `<b class="num">${n}</b> ${n === 1 ? 'vote' : 'votes'}`; return; } if ($('.veil b', el)) $('.veil b', el).textContent = `${replied.length} ${replied.length === 1 ? 'answer' : 'answers'}`; if (g) g.innerHTML = `<b class="num">${replied.length}</b> of <b class="num">${Math.max(here.filter((p) => p.on).length, replied.length)}</b> answered`; };

  function mount() {
    parts.forEach((p) => p.destroy()); parts = []; shown = null; replied = []; peek = false; clearInterval(clock); at = l.step;
    const s = l.now, [name, ic, tone] = NAMES[s.kind], short = s.kind === 'explain' && topic.id === l.topic && topic.shorts.find((x) => x.id === s.short);
    main.innerHTML = `<div class="room-step"><p class="room-kind"><span class="sec-ic ${tone}">${icon(ic)}</span>${name}${s.kind === 'explain' ? '' : '<span class="gauge" role="status"></span>'}</p><h1>${s.kind === 'question' ? rich(questionText(s.question)) : rich(s.text || '')}</h1>${short ? '<div class="room-explain"><div class="stack">' : ''}${s.math ? `<p class="room-math">${mathOf(s.math)}</p>` : ''}${s.kind === 'explain' ? (s.lines || []).map((x) => `<p>${rich(x)}</p>`).join('') : ''}${short ? '</div><div class="shorts one"></div></div>' : ''}${s.kind === 'question' ? `<div class="room-split"><div class="task-picture${isFind(s.question) || optionsOf(s.question) ? '' : ' bare'}" inert></div><div class="see"></div></div>` : s.kind === 'game' ? '<p class="clock num" role="timer"></p><p class="winner"></p>' : ''}${WALLS.includes(s.kind) ? '<div class="veil"><b class="num" role="status"></b><p>The class does not see the answers yet. Show them only on this screen, or to everybody: then the students see them on their phones too.</p></div>' : ''}${['explain', 'question'].includes(s.kind) ? '' : '<div class="see"></div>'}</div>`;
    main.scrollTop = 0;
    if (short) parts.push(mountShorts($('.shorts', main), { ...topic, shorts: [short] }, topic.section ? { onPractice() {}, stage: plotStage, maths: (t) => rich(`$${t}$`), words: rich, last: 'Again' } : { onPractice() {}, stage: solidStage(topic), maths: tex, last: 'Again' }));
    if (s.kind === 'question') parts.push(mountAny($('.task-picture', main), s.question, { user, test: true, onAnswer() {} }));
    if (s.kind === 'game') { clock = setInterval(tick, 500); }
    if (s.kind !== 'explain') { shown = mountResults($('.see', main), l, l.step, { teacher: true, onchange: (all) => { replied = all; gauge(); if (s.kind === 'game') tick(); } }); parts.push(shown); }
  }
  function tick() {
    const s = l.now, left = s.ends ? Math.max(0, s.ends - now()) : 0, t = $('.clock', main);
    if (!t) return;
    t.textContent = !s.ends ? 'Join a team now' : s.open && left ? `${Math.floor(left / 6e4)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}` : '';
    $('.winner', main).textContent = s.ends && (!s.open || !left) ? winnerOf(s, replied) : '';
    if (s.ends && s.open && !left && !tick.sent) { tick.sent = true; set({ open: false }); }
  }
  function tools() {
    const s = l.now, k = s.kind, b = (a, text, on, main = false) => `<button type="button" class="btn${main ? ' go' : ''}" data-s="${a}" ${on === undefined ? '' : `aria-pressed="${Boolean(on)}"`}>${text}</button>`;
    const box = $('.room-tools', el);
    box.innerHTML = k === 'explain' ? '' : k === 'game' ? (!s.ends ? b('go', 'Start the game', undefined, true) : s.open ? b('open', 'Stop the game') : '')
      : `${b('open', s.open ? 'Stop answers' : 'Open answers')}${!s.shown && WALLS.includes(k) ? `<button type="button" class="btn" data-peek>${peek ? 'Hide on this screen' : 'Show on this screen'}</button>` : ''}${b('shown', k === 'question' ? (s.shown ? 'Hide the answer' : 'Show the answer') : s.shown ? 'Hide from everybody' : 'Show to everybody', undefined, !s.shown)}${MADE.includes(k) ? `${b('names', 'Names', s.names)}${s.shown ? (s.voting && !s.result ? b('result', 'Show the winner', undefined, true) : s.result ? `${b('again', 'Continue the vote')}${b('fresh', 'New vote')}` : b('voting', 'Start a vote')) : ''}` : ''}`;
    const does = { go: { ends: now() + s.minutes * 6e4 }, open: { open: !s.open }, shown: s.shown ? { shown: false, voting: false, result: false } : { shown: true, ...(['question', 'draw', 'vibe'].includes(k) && { open: false }) }, names: { names: !s.names }, voting: { voting: true, open: false }, result: { result: true, voting: false }, again: { result: false, voting: true } };
    $$('[data-s]', box).forEach((x) => { x.onclick = () => { tick.sent = false; if (x.dataset.s === 'shown') peek = false; if (x.dataset.s === 'fresh') { newVote(l.group).then((ok) => { if (!ok) error('It did not work. Check the internet and try again.'); }); return; } if (x.dataset.s === 'go') does.go.ends = now() + s.minutes * 6e4; set(does[x.dataset.s]); }; });
    const see = $('.see', main);
    if (see && ['question', 'poll'].includes(k)) see.hidden = !s.shown; // the big screen does not give the answer away
    if (see && WALLS.includes(k)) { see.hidden = !s.shown && !peek; $('.veil', main).hidden = !see.hidden; if ($('[data-peek]', box)) $('[data-peek]', box).onclick = () => { peek = !peek; tools(); gauge(); }; }
    $('.room-dots', el).innerHTML = l.steps.map((_, i) => `<i class="${i === l.step ? 'on' : i < l.step ? 'was' : ''}"></i>`).join('');
    $('[data-go=back]', el).disabled = !l.step;
    $('[data-go=next]', el).textContent = l.step < l.count - 1 ? `Next: ${NAMES[l.kinds[l.step + 1]][0].toLowerCase()}` : 'Finish the lesson';
  }
  const offHere = watchPresent(l, (x) => { here = x; people(); });
  const update = (next) => { l = next; if (at !== l.step) { tick.sent = false; mount(); } else shown?.update(l); tools(); people(); if (l.now.kind === 'game') tick(); };
  update(l);
  return { id: l.id, update, destroy() { parts.forEach((p) => p.destroy()); offHere(); clearInterval(clock); removeEventListener('keydown', keys); if (document.fullscreenElement) document.exitFullscreen(); el.remove(); document.body.classList.remove('in-room'); } };
}
