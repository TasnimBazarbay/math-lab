// Questions from different topics one after another: repetition, homework, the starting test and the team game.
import { $, esc } from './ui.js';
import { loadTopic } from './sections.js';

/** One question of any topic. The 3D or the graph loads only when it is needed. */
export function mountAny(host, q, opts) {
  let card = null, over = false;
  host.innerHTML = '<p class="muted">Loading the question…</p>';
  Promise.all([import(q.topic.includes('/') ? './question.js' : '../solids/quiz.js'), loadTopic(q.topic)])
    .then(([m]) => { if (!over && host.isConnected) { card = m.mountQuestion(host, q, opts); opts.ready?.(); } })
    .catch((err) => { console.error(err); host.innerHTML = '<p class="error">The question did not load. Reload the page.</p>'; });
  return { destroy() { over = true; card?.destroy(); } };
}

/** `all`: questions. `each(i)` gives extra options of a question. `done(results)` opens the last page. */
export function run(host, all, { user, test = false, start = 0, each = () => ({}), onAnswer = null, done }) {
  let i = start, card = null;
  const results = [];
  function show() {
    card?.destroy(); card = null;
    if (i >= all.length) { host.style.minHeight = ''; done(results); return; }
    host.style.minHeight = `${host.offsetHeight}px`; // the page keeps its length while the question loads
    host.innerHTML = `<div class="run-top"><span class="num">Question ${i + 1} of ${all.length}</span><progress max="${all.length}" value="${i}" aria-label="Done ${i} of ${all.length}"></progress>${test ? '<button type="button" class="btn" data-a="skip">I don\'t know</button>' : ''}</div><div class="run-q"></div>`;
    const mine = i, next = () => { if (mine === i) { i++; show(); } };
    const answered = (res) => { if (results[mine] === undefined) results[mine] = { q: all[mine], ok: res.ok }; onAnswer?.(res, mine); if (test) next(); };
    if (test) $('[data-a=skip]', host).onclick = () => answered({ ok: false, skip: true });
    card = mountAny($('.run-q', host), all[i], { user, test, next, nextName: i === all.length - 1 ? 'Finish' : 'Next question', onAnswer: answered, ...each(i), ready() { if (mine > start) host.scrollIntoView({ block: 'start' }); host.style.minHeight = ''; } });
  }
  show();
  return { destroy() { card?.destroy(); i = Infinity; } };
}
export const score = (n, of) => `${esc(n)} of ${esc(of)}`;
