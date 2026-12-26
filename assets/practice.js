// The Practice tab of every topic. `mount` draws one question: solids/quiz.js in 3D, assets/question.js with a graph.
import { $, $$ } from './ui.js';
import { watch } from './store.js';
import { isFind, questions } from '../solids/questions.js';

/** The practice tab: every question the teacher has switched on, one at a time. */
export function mountPractice(host, { user, topic, mount }) {
  let card = null, i = 0, ids = '';
  const open = () => questions(topic.id).filter((q) => q.on);
  function show() {
    card?.destroy(); card = null;
    const qs = open();
    ids = JSON.stringify(qs);
    if (!qs.length) { host.innerHTML = '<div class="card"><p>No questions yet. Your teacher has not switched any on.</p></div>'; return; }
    i %= qs.length;
    host.innerHTML = `<div class="q-nav" role="group" aria-label="Questions">${qs.map((q, k) => `<button type="button" class="btn num" aria-pressed="${k === i}" aria-label="${isFind(q) ? 'Find the mistake' : `Question ${k + 1}`}">${isFind(q) ? 'Find the mistake' : k + 1}</button>`).join('')}</div><div class="q-host"></div>`;
    $$('.q-nav button', host).forEach((b, k) => { b.onclick = () => { i = k; show(); }; });
    card = mount($('.q-host', host), qs[i], { user, next: () => { i++; show(); } });
  }
  const off = watch('questions', () => { if (JSON.stringify(open()) !== ids) show(); });
  show();
  return { destroy() { off(); card?.destroy(); } };
}
