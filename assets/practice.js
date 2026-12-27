// The Practice tab of every topic. `mount` draws one question: solids/quiz.js in 3D, assets/question.js with a graph.
import { $, $$, esc, icon } from './ui.js';
import { mine, watch } from './store.js';
import { isFind, questions } from '../solids/questions.js';
import { onward, ring } from './topic.js';
import { doneOf } from './progress.js';

/** Every question the teacher has switched on, one at a time, and the result at the end. `after`: { href, name } of the next topic. */
export function mountPractice(host, { user, topic, mount, after }) {
  let card = null, i = -1, ids = '';
  const open = () => questions(topic.id).filter((q) => q.on);
  const mark = (q) => mine().q?.[q.id]?.r; // 1: the last answer was right, 0: it was wrong
  const word = (q) => ({ 1: ', right', 0: ', not yet' })[mark(q)] || '';
  function marks() {
    const qs = open();
    $$('.q-nav button[data-k]', host).forEach((b, k) => {
      const r = mark(qs[k]), name = isFind(qs[k]) ? 'Find the mistake' : `Question ${k + 1}`;
      b.className = `q-dot num${r === 1 ? ' ok' : r === 0 ? ' no' : ''}`;
      b.setAttribute('aria-label', name + word(qs[k])); b.title = name;
    });
  }
  function show() {
    card?.destroy(); card = null;
    const qs = open();
    ids = JSON.stringify(qs);
    if (!qs.length) { host.innerHTML = '<div class="card"><p>No questions yet. Your teacher has not switched any on.</p></div>'; return; }
    if (i < 0) i = Math.max(0, qs.findIndex((q) => mark(q) === undefined)); // go on from the first question without an answer
    host.innerHTML = `<div class="flow"><div class="q-nav" role="group" aria-label="Questions">${qs.map((q, k) => `<button type="button" data-k="${k}" aria-pressed="${k === i}">${isFind(q) ? icon('find') : k + 1}</button>`).join('')}</div><div class="q-host"></div></div>`;
    marks();
    $$('.q-nav button', host).forEach((b, k) => { b.onclick = () => { i = k; show(); }; });
    if (i >= qs.length) result(qs);
    else card = mount($('.q-host', host), qs[i], { user, next: () => { i++; show(); }, nextName: i === qs.length - 1 ? 'See the result' : 'Next question' });
  }
  function result(qs) {
    const right = qs.filter((q) => mark(q) === 1).length, again = qs.findIndex((q) => mark(q) !== 1), d = doneOf(topic.id), learned = d.n && d.r / d.n >= 0.8;
    $('.q-host', host).innerHTML = `<div class="card result">${ring({ r: right, n: qs.length })}<h2>${right} of ${qs.length} right</h2><p>${learned ? `You have learned ${esc(topic.name)}. The site will bring some questions back in a few days.` : 'Go back to the questions that did not work. The animation shows what went wrong.'}</p>
      <p class="row">${again >= 0 ? '<button type="button" class="btn main" data-a="again">Try the others again</button>' : ''}<a class="btn" href="#learn">Look at the topic again</a></p></div>
      ${after ? onward(after.href, 'Next topic', after.name) : ''}`;
    $('[data-a=again]', host)?.addEventListener('click', () => { i = again; show(); });
  }
  const off = watch('questions', () => { if (JSON.stringify(open()) !== ids) show(); });
  addEventListener('mathlab:progress', marks);
  show();
  return { destroy() { off(); removeEventListener('mathlab:progress', marks); card?.destroy(); } };
}
