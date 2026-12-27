// The page of one student: what to do next, repetition, homework, the starting test and a map of all topics.
import { $, esc, icon, topbar } from './ui.js';
import { closed, list, mine, now, patchMine, requireUser, watch } from './store.js';
import { loadSections } from './sections.js';
import { loadMaths } from './maths.js';
import { watchGroups } from './groups.js';
import { run } from './runner.js';
import { heading, ring } from './topic.js';
import { celebrate, doneOf, dueNow, dueText, homeworkOf, lastPlace, LEVELS, myHomework, topicUrl } from './progress.js';
import { isFind, isFormulaQ, questions } from '../solids/questions.js';
import { allGroups, keyOf, topicOf } from '../solids/topics.js';

const user = requireUser(''), host = $('#my');
let view = null, offs = [];
/** The order in which the sections build on each other. */
const ORDER = ['Functions', 'Roots and powers', 'Exponential function', 'Logarithms', 'Trigonometry', 'Limits and continuity', 'Derivatives', 'Integrals', 'Lines, planes and vectors', 'Solids: Polyhedra', 'Solids: Solids of revolution', 'Solids: Volumes', 'Probability'];
const place = (name) => (ORDER.indexOf(name) + 1 || 99);
const spot = (name) => `p${place(name)}`; // a name for the database, which turns plain numbers into a list
const pools = () => allGroups().filter(([, all]) => all.length).sort((a, b) => place(a[0]) - place(b[0]));
const levelOf = (t) => mine().lv?.[keyOf(t.id)]?.l || 0;
const count = (t) => { const d = doneOf(t.id); return d.n && d.r >= d.n ? '' : d.r ? `${d.r} of ${d.n}` : ''; }; // to the goal

if (user) {
  topbar(user, '', 'My progress');
  host.innerHTML = '<p class="muted">Loading your topics…</p>';
  Promise.all([loadSections(), loadMaths()]).then(() => { addEventListener('hashchange', route); route(); });
}

function route() {
  view?.destroy?.(); view = null; offs.forEach((f) => f()); offs = [];
  const [page, id] = location.hash.slice(1).split('=');
  scrollTo(0, 0);
  if (page === 'repeat') repeat(); else if (page === 'mistakes') mistakes(); else if (page === 'start') startTest(); else if (page === 'homework') homework(decodeURIComponent(id || '')); else overview();
}

// ---------- what to do next ----------
/** The last topic until it is learned, then another one with answers, the topics from the starting test and the first one that is not learned. */
function nextTopic() {
  const rec = mine(), all = pools().flatMap(([, x]) => x), last = rec.last && all.find((t) => t.id === rec.last.i);
  const begun = all.filter((t) => [1, 2].includes(levelOf(t))).sort((a, b) => (rec.lv[keyOf(b.id)].t || 0) - (rec.lv[keyOf(a.id)].t || 0))[0];
  if (last && levelOf(last) < 3) return last;
  if (begun) return begun;
  const weak = pools().filter(([name]) => rec.start?.res?.[spot(name)] === 0).flatMap(([, x]) => x);
  return [...weak, ...all].find((t) => levelOf(t) < 3) || all[0];
}

function overview() {
  document.title = 'My progress, Math Lab';
  const draw = () => {
    const rec = mine(), next = nextTopic(), place = lastPlace(rec), same = place?.id === next.id && !place.learned, due = dueNow().filter((d) => findQ(d)), wrong = wrongNow().length, all = pools(), topics = all.flatMap(([, x]) => x), strong = topics.filter((t) => levelOf(t) >= 3).length;
    const tasks = myHomework().map((h) => ({ h, m: homeworkOf(h) })).filter(({ h, m }) => !m.end || now() - h.due < 7 * 864e5).sort((a, b) => Boolean(a.m.end) - Boolean(b.m.end) || a.h.due - b.h.due);
    const soon = Object.values(rec.q || {}).map((e) => e.c?.due).filter((t) => t > now()).sort((a, b) => a - b)[0];
    host.innerHTML = `<h1>My progress</h1>
      <div class="today">
        <section class="card next">${heading('book', 'sky', same ? 'Continue' : rec.last ? 'Next topic' : 'Start here')}<h3>${esc(next.name)}</h3><p class="muted">${count(next) ? `${count(next)} right answers to learn it.` : levelOf(next) ? 'You have started the questions of this topic.' : same && place.tab !== 'learn' ? `You stopped in ${{ explore: 'Explore', vibe: 'Vibe coding' }[place.tab] || 'Practice'}.` : 'Watch a short animation, then try the questions.'}</p><p class="row"><a class="btn${rec.last ? ' main' : ''}" href="${same ? place.url : topicUrl(next.id, levelOf(next) ? 'practice' : 'learn')}">${same ? 'Continue' : 'Open the topic'}</a></p></section>
        <section class="card">${heading('clock', 'lilac', 'Repeat')}<h3>${due.length ? `${due.length} ${due.length === 1 ? 'question' : 'questions'} for today` : wrong ? `${wrong} ${wrong === 1 ? 'mistake' : 'mistakes'} to fix` : 'Nothing for today'}</h3><p class="muted">${due.length ? 'You answered them before. Do you still remember?' : soon ? `Next questions: ${new Date(soon).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}.` : 'Answer a few questions in any topic. They come back here after some days.'}</p>${due.length || wrong ? `<p class="row">${due.length ? '<a class="btn main" href="#repeat">Repeat now</a>' : ''}${wrong ? `<a class="btn${due.length ? '' : ' main'}" href="#mistakes">Fix my mistakes (${wrong})</a>` : ''}</p>` : ''}</section>
        <section class="card">${heading('flag', 'pink', 'Starting test')}${rec.start ? `<h3>${Object.values(rec.start.res).filter(Boolean).length} of ${Object.keys(rec.start.res).length} right</h3><p class="muted">Topics marked "Start here" are below.</p><p><a class="btn" href="#start">Take it again</a></p>` : `<h3>Where should you start?</h3><p class="muted">${all.length} short questions, one from each part of the course: ${esc(all.slice(0, 3).map(([name]) => name.split(': ').at(-1)).join(', '))} and others. No marks.</p><p><a class="btn${rec.last ? '' : ' main'}" href="#start">Start the test</a></p>`}</section>
      </div>
      ${tasks.length ? `<h2 class="gap">Homework</h2><div class="card qs">${tasks.map(({ h, m }) => `<div class="qrow"><div class="grow"><p><b>${esc(h.title)}</b></p><p class="small muted">${esc(h.topicName)}. ${m.end ? `Finished ${dueText(m.end)}` : `Finish before ${dueText(h.due)}`}</p>${h.note ? `<p class="small">${esc(h.note)}</p>` : ''}</div><span class="tag ${m.end ? 'good' : now() > h.due ? 'bad' : ''}">${m.end ? `Done, ${m.right} of ${m.of} right` : now() > h.due ? 'Late' : m.done ? `${m.done} of ${m.of}` : 'New'}</span><a class="btn ${m.end ? '' : 'main'}" href="#homework=${encodeURIComponent(h.id)}">${m.end ? 'Try again' : m.done ? 'Continue' : 'Start'}</a></div>`).join('')}</div>` : ''}
      <div class="row map-head"><h2 class="grow">All topics</h2><p class="muted">${strong} of ${topics.length} learned</p></div>
      <p class="small muted map-note">A green tick means that you have reached the goal of the topic. The goal is at the top of every topic, for example 7 right answers. After some days a few of them come back in Repeat.</p>
      <div class="map">${[...new Set(all.map(([name]) => name.split(': ')[0]))].map((part) => `<section class="card"><h3>${esc(part)}</h3>${all.filter(([name]) => name.split(': ')[0] === part).map(([name, x]) => {
        const inner = name.split(': ')[1], here = rec.start?.res?.[spot(name)] === 0 && x.every((t) => levelOf(t) < 3) ? '<span class="tag here">Start here</span>' : '';
        return `${inner || here ? `<p class="row small muted"><span class="grow">${esc(inner || '')}</span>${here}</p>` : ''}${x.map((t) => `<a class="map-row" href="${topicUrl(t.id, levelOf(t) ? 'practice' : 'learn')}"><span class="grow">${esc(t.name)}</span><span class="small muted num">${count(t)}</span>${ring(doneOf(t.id))}<span class="sr">${LEVELS[levelOf(t)]}</span></a>`).join('')}`;
      }).join('')}</section>`).join('')}</div>
      ${closed('mine') ? '<p class="small muted">Your progress is kept only in this browser for now.</p>' : ''}`;
  };
  draw();
  offs.push(watch('homework', draw), watchGroups(draw)); // the teacher may move the student to another group
}

// ---------- pages with questions ----------
const findQ = ({ id, i }) => { const t = topicOf(i); return t.id === i ? questions(i).find((q) => q.id === id && q.on) : null; };
const page = (title, text) => { document.title = `${title}, Math Lab`; host.innerHTML = `<p class="run-back"><a class="btn soft" href="#">${icon('left')} Back to my progress</a></p><h1>${esc(title)}</h1>${text ? `<p class="muted run-about">${text}</p>` : ''}<div class="run"></div>`; return $('.run', host); };
const end = (box, title, text, links = '') => { box.innerHTML = `<div class="card stack run-end"><h2>${title}</h2>${text}<p class="row"><a class="btn main" href="#">My progress</a>${links}</p></div>`; };

function repeat() {
  const all = dueNow().map(findQ).filter(Boolean).slice(0, 10), box = page('Repeat', 'Questions from your topics that you answered some days ago.');
  if (!all.length) { end(box, 'Nothing for today', '<p class="muted">Come back when new questions are ready.</p>'); return; }
  view = run(box, all, { user, done: (r) => { const ok = r.filter((x) => x?.ok).length, left = dueNow().filter(findQ).length; end(box, `${ok} of ${all.length} right`, `<p class="muted">The right ones come back later, the others come back tomorrow.</p>`, left ? '<button type="button" class="btn" data-a="more">Repeat more</button>' : ''); $('[data-a=more]', box)?.addEventListener('click', route); if (ok === all.length) celebrate(); } });
}

/** Questions with a wrong last answer, the newest first. */
const wrongNow = () => Object.entries(mine().q || {}).filter(([, e]) => e.r === 0).sort((a, b) => b[1].t - a[1].t).map(([id, e]) => findQ({ id, i: e.i })).filter(Boolean);
function mistakes() {
  const all = wrongNow().slice(0, 10), box = page('Fix my mistakes', 'Your last answer to these questions was wrong. Try them again.');
  if (!all.length) { end(box, 'No mistakes left', '<p class="muted">All your last answers are right.</p>'); return; }
  view = run(box, all, { user, done: () => { const left = wrongNow().length; end(box, left ? `${left} ${left === 1 ? 'question is' : 'questions are'} left` : 'No mistakes left', `<p class="muted">${left ? 'Look at the topic again, then come back.' : 'Well done.'}</p>`, left ? '<button type="button" class="btn" data-a="more">Try again</button>' : ''); $('[data-a=more]', box)?.addEventListener('click', route); if (!left) celebrate(); } });
}

function startTest() {
  const all = pools(), pick = (a) => a[Math.floor(Math.random() * a.length)];
  const box = page('Starting test', `${all.length} questions, one from every part of the course. If you have not learned something yet, press "I don't know". Nobody gives a mark for this test.`);
  // the first topic of a part shows whether the student has its base
  const qs = all.map(([, x]) => pick(questions(x[0].id).filter((q) => q.on && !isFind(q) && !isFormulaQ(q))) || questions(x[0].id)[0]);
  view = run(box, qs.filter(Boolean), { user, test: true, done: (r) => {
    const res = {};
    r.forEach((x, i) => { res[spot(all[i][0])] = x.ok ? 1 : 0; });
    patchMine({ start: { res, t: now() } });
    const weak = all.filter(([name]) => !res[spot(name)]);
    end(box, `${r.filter((x) => x.ok).length} of ${r.length} right`, weak.length ? `<p>Start with these parts, in this order:</p><ol class="advice">${weak.slice(0, 4).map(([name, x]) => `<li><b class="grow">${esc(name)}</b><a class="btn soft" href="${topicUrl(x[0].id)}">${esc(x[0].name)} ${icon('next')}</a></li>`).join('')}</ol>${weak.length > 4 ? `<p class="muted">Later: ${weak.slice(4).map(([name]) => esc(name)).join(', ')}.</p>` : ''}` : '<p>You know the base of every part. Open any topic and collect a green tick.</p>');
    if (!weak.length) celebrate();
  } });
}

function homework(id) {
  const open = () => {
    const h = list('homework').find((x) => x.id === id);
    if (!h) return false;
    const box = page(h.title, `${esc(h.topicName)}. ${now() > h.due ? 'The time is over, but you can still do it.' : `Finish before ${dueText(h.due)}.`}${h.note ? ` ${esc(h.note)}` : ''}`), m = homeworkOf(h), mark = mine().hw?.[h.id] || {};
    const first = m.end ? 0 : Math.max(0, h.questions.findIndex((_, i) => !mark[`q${i}`])); // go on from the first question without an answer
    view = run(box, h.questions, { user, start: first, each: (i) => ({ hw: { id: h.id, n: i, of: h.questions.length } }), done: () => { const r = homeworkOf(h); end(box, r.end ? `Homework is done: ${r.right} of ${r.of} right` : `${r.done} of ${r.of} answered`, `<p class="muted">${r.right < r.of ? 'You can do it again. Your teacher sees the first try and the last answers.' : 'Your teacher can see it now.'}</p>`, r.right < r.of ? '<button type="button" class="btn" data-a="more">Do it again</button>' : ''); $('[data-a=more]', box)?.addEventListener('click', route); if (r.end && r.right === r.of) celebrate(); } });
    return true;
  };
  if (open()) return;
  host.innerHTML = '<p class="muted">Loading the homework…</p>';
  const off = watch('homework', () => { if (!view && open()) off(); });
  offs.push(off);
  setTimeout(() => { if (!view && location.hash.includes(id)) host.innerHTML = `<p><a class="btn soft" href="#">${icon('left')} Back to my progress</a></p><p class="muted run-about">This homework is not here any more.</p>`; }, 6000);
}
