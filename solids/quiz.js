// One question with its own movable 3D model. A wrong answer plays an explanation on that same model.
import { makeScene } from './scenes.js';
import { CALM, REST } from './stage.js';
import { answerText, check, explain, modelOf, optionsOf, parseAnswer, questionText, questions, unitOf, workOf } from './questions.js';
import { sliderOf, topicOf } from './topics.js';
import { $, $$, esc } from '../assets/ui.js';
import { put, uid, watch } from '../assets/store.js';

export function mountQuestion(host, q, { user, live = null, next = null }) {
  const model = modelOf(q), slider = sliderOf(topicOf(q.topic)), options = optionsOf(q);
  host.innerHTML = `<div class="quiz card">
    <div class="quiz-see"><div class="quiz-scene"></div><label class="slide"><span>${slider.label}</span><input type="range" min="${slider.min}" max="${slider.max}" step="0.01" value="0"></label></div>
    <div class="quiz-ask"><p class="quiz-q">${esc(questionText(q))}</p>
      <form class="${options ? 'stack' : 'row'}">${options ? `<fieldset class="pick"><legend class="sr">Choose an answer</legend>${options.map((o, i) => `<label class="opt"><input type="radio" name="o" value="${i}"> ${esc(o)}</label>`).join('')}</fieldset><p><button class="btn main">Check</button></p>`
        : `<input type="text" inputmode="decimal" autocomplete="off" aria-label="Your answer" aria-describedby="fb-${q.id}"><span class="unit">${esc(unitOf(q))}</span><button class="btn main">Check</button>`}</form>
      <div class="fb" id="fb-${q.id}" role="status"></div></div></div>`;
  const scene = makeScene($('.quiz-scene', host), model.type, model.dims, { label: model.hide ? 'A solid' : model.name });
  const range = $('input[type=range]', host), input = $('form input', host), fb = $('.fb', host);
  let token = 0, timer = 0;
  const stop = () => { token++; clearTimeout(timer); };
  range.oninput = () => { stop(); scene.set({ ...CALM, ...(scene.state.unfold && slider.k !== 'unfold' ? { unfold: 0 } : {}), ...slider.on, [slider.k]: +range.value }); };

  $('form', host).onsubmit = (e) => {
    e.preventDefault();
    const value = options ? ($('form input:checked', host) ? +$('form input:checked', host).value : null) : parseAnswer(input.value);
    if (value === null) { fb.innerHTML = `<p class="error">${options ? 'Choose one answer.' : 'Enter a number, for example 24.'}</p>`; input.focus(); return; }
    const res = check(q, value);
    if (res.decimal) { fb.innerHTML = '<p>The value is right, but keep π in the answer. Write only the number before π.</p>'; return; }
    put('answers', { id: uid(), owner: user.id, at: Date.now(), email: user.email, name: user.name, qid: q.id, topic: q.topic, text: questionText(q), kind: q.kind, given: answerText(q, value), right: answerText(q), ok: res.ok, mistake: res.label || '', live: live || '' });
    if (res.ok) right(); else wrong(res.id);
  };
  $('form', host).oninput = () => { if ($('.error', fb)) fb.innerHTML = ''; };

  const buttons = (html) => `<div class="row">${html}${next ? '<button type="button" class="btn main" data-a="next">Next question</button>' : ''}</div>`;
  function wire(id) {
    $('[data-a=next]', fb)?.addEventListener('click', next);
    $('[data-a=again]', fb)?.addEventListener('click', () => { stop(); fb.innerHTML = ''; if (options) $$('form input', host).forEach((i) => { i.checked = false; }); else input.value = ''; range.value = 0; scene.to({ ...REST, ...model.dims }, 600); input.focus(); });
    $('[data-a=replay]', fb)?.addEventListener('click', () => play(id));
  }
  function right() {
    stop();
    fb.innerHTML = `<p><span class="tag good">Correct</span></p><p>${esc(workOf(q))}</p>${buttons('')}`;
    range.value = 0;
    scene.to({ ...REST, az: REST.az + Math.PI * 2 }, 1400).then(() => scene.renderer && scene.set({ az: scene.state.az - Math.PI * 2 }));
    wire();
  }
  function wrong(id) {
    fb.innerHTML = `<p><span class="tag bad">Not yet</span></p><div class="steps"><i></i><p class="step-say"></p></div>${buttons('<button type="button" class="btn" data-a="again">Try again</button><button type="button" class="btn" data-a="replay">Replay</button>')}`;
    wire(id);
    play(id);
  }
  function play(id) {
    stop();
    const my = token, list = explain(q, id);
    scene.set({ ...REST, ...model.dims });
    range.value = 0;
    const run = (i) => {
      if (my !== token) return;
      const s = list[i];
      $('.steps i', fb).textContent = `${i + 1} of ${list.length}`;
      $('.step-say', fb).textContent = s.say;
      if (s.set) scene.set(s.set);
      scene.to(s.to, s.ms * 0.6);
      if (s.to?.[slider.k] !== undefined) range.value = s.to[slider.k];
      if (i < list.length - 1) timer = setTimeout(() => run(i + 1), s.ms);
    };
    run(0);
  }
  return { destroy() { stop(); scene.dispose(); } };
}

/** The practice tab: every question the teacher has switched on, one at a time. */
export function mountPractice(host, { user, topic }) {
  let card = null, i = 0, ids = '';
  const open = () => questions(topic.id).filter((q) => q.on);
  function show() {
    card?.destroy(); card = null;
    const qs = open();
    ids = JSON.stringify(qs);
    if (!qs.length) { host.innerHTML = '<div class="card"><p>No questions yet. Your teacher has not switched any on.</p></div>'; return; }
    i %= qs.length;
    host.innerHTML = `<div class="q-nav" role="group" aria-label="Questions">${qs.map((q, k) => `<button type="button" class="btn num" aria-pressed="${k === i}" aria-label="Question ${k + 1}">${k + 1}</button>`).join('')}</div><div class="q-host"></div>`;
    $$('.q-nav button', host).forEach((b, k) => { b.onclick = () => { i = k; show(); }; });
    card = mountQuestion($('.q-host', host), qs[i], { user, next: () => { i++; show(); } });
  }
  const off = watch('questions', () => { if (JSON.stringify(open()) !== ids) show(); });
  show();
  return { destroy() { off(); card?.destroy(); } };
}
