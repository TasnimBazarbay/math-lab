// The Practice tab of every topic. `mount` draws one question: solids/quiz.js in 3D, assets/question.js with a graph.
import { $, $$, esc, reveal } from './ui.js';
import { mine, watch } from './store.js';
import { isFind, makeQuestion, questions } from '../solids/questions.js';
import { run } from './runner.js';
import { onward, ring } from './topic.js';
import { doneOf, visit } from './progress.js';

/** Every question the teacher has switched on, one at a time, and the result at the end. `after`: { href, name } of the next topic. `start`: the question where the student stopped. */
export function mountPractice(host, { user, topic, mount, after, start = '' }) {
  let card = null, i = -1, ids = '';
  const open = () => questions(topic.id).filter((q) => q.on);
  const mark = (q) => mine().q?.[q.id]?.r; // 1: the last answer was right, 0: it was wrong
  const word = (q) => ({ 1: ', right', 0: ', not yet' })[mark(q)] || '';
  function marks() {
    const qs = open();
    $$('.q-nav button[data-k]', host).forEach((b, k) => {
      const r = mark(qs[k]), name = `Question ${k + 1}${isFind(qs[k]) ? ': find the mistake' : ''}`;
      b.className = `q-dot num${r === 1 ? ' ok' : r === 0 ? ' no' : ''}`;
      b.setAttribute('aria-label', name + word(qs[k])); b.title = name;
    });
  }
  function show() {
    card?.destroy(); card = null;
    const qs = open();
    ids = JSON.stringify(qs);
    if (!qs.length) { host.innerHTML = '<div class="card"><p>No questions yet. Your teacher has not switched any on.</p></div>'; return; }
    if (i < 0 && start) { i = qs.findIndex((q) => q.id === start); if (i >= 0 && mark(qs[i]) === 1) i = qs.findIndex((q, k) => k > i && mark(q) === undefined); } // Continue: the same question, or the one after it
    if (i < 0) { i = qs.findIndex((q) => mark(q) === undefined); if (i < 0) i = qs.findIndex((q) => mark(q) !== 1); if (i < 0) i = qs.length; } // the first question without an answer, then the first wrong one, then the result
    host.innerHTML = `<div class="flow"><div class="q-nav" role="group" aria-label="Questions">${qs.map((q, k) => `<button type="button" data-k="${k}" aria-pressed="${k === i}">${k + 1}</button>`).join('')}</div><div class="q-host"></div></div>`;
    marks();
    visit(topic, 'practice', qs[i]?.id);
    $$('.q-nav button', host).forEach((b, k) => { b.onclick = () => { i = k; show(); }; });
    if (i >= qs.length) result(qs);
    else card = mount($('.q-host', host), qs[i], { user, next: () => { i++; show(); }, nextName: i === qs.length - 1 ? 'See the result' : 'Next question' });
  }
  function result(qs) {
    const right = qs.filter((q) => mark(q) === 1).length, open1 = qs.findIndex((q) => mark(q) === undefined), left = qs.filter((q) => mark(q) === undefined).length, again = open1 >= 0 ? open1 : qs.findIndex((q) => mark(q) !== 1), d = doneOf(topic.id), learned = d.n && d.r >= d.n;
    $('.q-host', host).innerHTML = `<div class="card result">${ring(d)}<h2>${right} of ${qs.length} right</h2><p>${learned ? `You have learned ${esc(topic.name)}. The site will bring some questions back in a few days.` : `The goal is ${d.n} right. ${left ? `${left} ${left === 1 ? 'question has' : 'questions have'} no answer yet.` : 'Go back to the questions that did not work. The animation shows what went wrong.'}`}</p>
      <p class="row">${again >= 0 ? `<button type="button" class="btn main" data-a="again">${left ? 'Continue' : 'Fix my mistakes'}</button>` : ''}${topic.section && !topic.canMake ? '' : `<button type="button" class="btn${again < 0 ? ' main' : ''}" data-a="more">Solve 5 new questions</button>`}<a class="btn" href="#learn">Look at the topic again</a></p></div>
      ${after ? onward(after.href, 'Next topic', after.name) : ''}`;
    $('[data-a=again]', host)?.addEventListener('click', () => { i = again; show(); });
    $('[data-a=more]', host)?.addEventListener('click', more);
  }
  /** The same kinds of questions with new numbers. They change nothing in the progress. */
  function more() {
    const all = [];
    for (let k = 0; k < 30 && all.length < 5; k++) { const q = makeQuestion(topic.id); if (!all.some((x) => JSON.stringify([x.kind, x.v]) === JSON.stringify([q.kind, q.v]))) all.push(q); }
    const box = $('.q-host', host);
    $('.q-nav', host).hidden = true; // one row of numbers is enough
    box.innerHTML = '<p class="muted run-about">New numbers every time. These questions are only for training.</p><div></div>';
    card = run(box.lastElementChild, all, { user, each: () => ({ free: true }), done(r) { card = null; box.innerHTML = `<div class="card result"><h2>${r.filter((x) => x?.ok).length} of ${all.length} right</h2><p class="row"><button type="button" class="btn main" data-a="more">Solve 5 more</button><button type="button" class="btn" data-a="back">Back to the result</button></p></div>`; $('[data-a=more]', box).onclick = more; $('[data-a=back]', box).onclick = show; } });
    reveal(box, 'start');
  }
  const off = watch('questions', () => { if (JSON.stringify(open()) !== ids) show(); });
  addEventListener('mathlab:progress', marks);
  show();
  return { destroy() { off(); removeEventListener('mathlab:progress', marks); card?.destroy(); } };
}
