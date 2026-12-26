// One question of a section with its graph or diagram. A wrong answer plays an explanation on the same picture.
import { geogebra } from './embed.js';
import { loadMaths, rich } from './maths.js';
import { makePlot } from './plot.js';
import { timed } from './sections.js';
import { answerText, check, explain, kindOf, optionsOf, parseNumber, questionText, sizesOf, unitOf, workOf } from '../solids/questions.js';
import { topicOf } from '../solids/topics.js';
import { $, $$, esc } from './ui.js';
import { put, uid } from './store.js';

export function mountQuestion(host, q, { user, live = null, next = null }) {
  const topic = topicOf(q.topic), see = kindOf(q).see(q), options = optionsOf(q), unit = unitOf(q);
  let plot = null, ggb = null, token = 0, timer = 0, over = false;
  const shown = see.scene || see.graph?.length || see.picture;
  const ask = () => { // drawn again when the formulas are loaded
    $('.quiz-q', host).innerHTML = rich(questionText(q));
    $$('.opt span', host).forEach((el, i) => { el.innerHTML = rich(options[i]); });
    if ($('.unit', host)) $('.unit', host).innerHTML = rich(unit);
  };
  host.innerHTML = `<div class="quiz card ${shown ? '' : 'plain'}">${shown ? '<div class="quiz-see"><div class="quiz-pic"></div></div>' : ''}
    <div class="quiz-ask"><p class="quiz-q"></p><form class="${options ? 'stack' : 'row'}">${options ? `<fieldset class="pick"><legend class="sr">Choose an answer</legend>${options.map((_, k) => `<label class="opt"><input type="radio" name="o" value="${k}"> <span></span></label>`).join('')}</fieldset><p><button class="btn main">Check</button></p>`
    : `<input type="text" autocomplete="off" aria-label="Your answer" aria-describedby="fb-${q.id}"><span class="unit"></span><button class="btn main">Check</button>`}</form><div class="fb" id="fb-${q.id}" role="status"></div></div></div>`;
  ask(); loadMaths().then(() => { if (!over) ask(); });
  const box = $('.quiz-pic', host), fb = $('.fb', host), input = $('form input', host);
  if (see.scene) plot = makePlot(box, see.scene, { label: 'Picture for the question' });
  else if (see.graph?.length) { box.classList.add('ggb-card'); ggb = geogebra(box, see.graph, { space: see.graph3d, height: matchMedia('(max-width: 640px)').matches ? 300 : 400 }); }
  else if (see.picture) box.innerHTML = `<img src="${esc(new URL(see.picture, topic.base).href)}" alt="">`;

  const stop = () => { token++; clearTimeout(timer); };
  const calm = () => { stop(); plot?.set({ s: 0, ...see.scene.start }); if (ggb && moved) { moved = false; ggb.restart(); } };
  let moved = false;

  $('form', host).onsubmit = (e) => {
    e.preventDefault();
    const picked = $('form input:checked', host), value = options ? (picked ? +picked.value : null) : parseNumber(input.value, unit);
    if (value === null) { fb.innerHTML = `<p class="error">${options ? 'Choose one answer.' : 'Enter a number, for example 2.5 or 1/2.'}</p>`; input.focus(); return; }
    const res = check(q, value), typed = options ? options[value] : `${input.value.trim()}${unit && !input.value.includes(unit) ? ` ${unit}` : ''}`;
    put('answers', { id: uid(), owner: user.id, at: Date.now(), email: user.email, name: user.name, qid: q.id, topic: q.topic, topicName: `${topic.part}: ${topic.name}`.slice(0, 200), text: questionText(q).slice(0, 800), kind: 'section', given: typed.slice(0, 100), right: answerText(q), ok: res.ok, mistake: res.label || '', live: live || '' });
    if (res.ok) right(); else wrong(res);
  };
  $('form', host).oninput = () => { if ($('.error', fb)) fb.innerHTML = ''; };

  const buttons = (html) => `<div class="row">${html}${next ? '<button type="button" class="btn main" data-a="next">Next question</button>' : ''}</div>`;
  function wire(id) {
    $('[data-a=next]', fb)?.addEventListener('click', next);
    $('[data-a=again]', fb)?.addEventListener('click', () => { calm(); fb.innerHTML = ''; if (options) $$('form input', host).forEach((i) => { i.checked = false; }); else input.value = ''; input.focus(); });
    $('[data-a=replay]', fb)?.addEventListener('click', () => play(id));
  }
  function right() {
    stop();
    fb.innerHTML = `<p><span class="tag good">Correct</span></p><p>${rich(workOf(q))}</p>${buttons('')}`;
    wire();
  }
  function wrong({ id, label }) {
    const named = label && !/^(Other mistake|Chose: )/.test(label);
    fb.innerHTML = `<p><span class="tag bad">Not yet</span>${named ? ` <b class="why">${rich(label)}</b>` : ''}</p><div class="steps"><i></i><p class="step-say"></p></div>${buttons('<button type="button" class="btn" data-a="again">Try again</button><button type="button" class="btn" data-a="replay">Replay</button>')}`;
    wire(id);
    play(id);
  }
  function play(id) {
    calm();
    const my = token, all = explain(q, id), own = all.length - kindOf(q).look(sizesOf(q), q).length, list = timed(all, 1 - own); // the words about the mistake come first and keep the picture as it is
    const run = (i) => {
      if (my !== token || !fb.isConnected) return;
      const s = list[i];
      if (!s) return;
      $('.steps i', fb).textContent = `${i + 1} of ${list.length}`;
      $('.step-say', fb).innerHTML = rich(s.say);
      if (plot) { if (s.set) plot.set(s.set); plot.to({ ...s.to, s: Math.max(0, s.to.s) }, s.ms * 0.5); }
      if (ggb && s.graph?.length) { moved = true; ggb.run(s.graph); }
      if (i < list.length - 1) timer = setTimeout(() => run(i + 1), s.ms);
    };
    run(0);
  }
  return { destroy() { over = true; stop(); plot?.dispose(); ggb?.dispose(); } };
}
