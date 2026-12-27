// One question with its own movable 3D model. A wrong answer plays an explanation on that same model.
import { makeScene } from './scenes.js';
import { CALM, REST } from './stage.js';
import { answerText, check, explain, isFind, modelOf, optionsOf, parseNumber, questionText, unitOf, workOf } from './questions.js';
import { sliderOf, topicOf } from './topics.js';
import { $, $$, esc, reveal } from '../assets/ui.js';
import { FIND_HINT, mountSteps } from '../assets/steps.js';
import { celebrate, LEVELS, saveAnswer } from '../assets/progress.js';

/** `test`: no explanations, only onAnswer(result). `hw`: the answer also goes to a homework. `free`: the answer is not saved. */
export function mountQuestion(host, q, { user, live = null, next = null, nextName = 'Next question', test = false, free = false, hw = null, onAnswer = null }) {
  const model = modelOf(q), slider = sliderOf(topicOf(q.topic)), options = optionsOf(q);
  host.innerHTML = `<div class="quiz card" data-id="${esc(q.id)}" data-topic="${esc(q.topic)}">
    <div class="quiz-see"><div class="quiz-scene"></div><label class="slide"><span>${slider.label}</span><input type="range" min="${slider.min}" max="${slider.max}" step="0.01" value="0"></label></div>
    <div class="quiz-ask"><div class="stack">${isFind(q) ? '<p><span class="tag find">Find the mistake</span></p>' : ''}<p class="quiz-q">${esc(questionText(q))}</p>${isFind(q) ? '<p class="muted">Which step has the first mistake?</p>' : ''}</div>
      <form class="${options ? 'stack' : 'row'}">${options ? `<fieldset class="pick"><legend class="sr">Choose an answer</legend>${options.map((o, i) => `<label class="opt"><input type="radio" name="o" value="${i}"> ${isFind(q) ? `<b class="num">${i + 1}</b>` : ''}<span>${esc(o)}</span></label>`).join('')}</fieldset><p><button class="btn main">Check</button></p>`
        : `<input type="text" inputmode="decimal" autocomplete="off" aria-label="Your answer" aria-describedby="fb-${q.id}"><span class="unit">${esc(unitOf(q))}</span><button class="btn main">Check</button>`}</form>
      <div class="fb" id="fb-${q.id}" role="status"></div></div></div>`;
  const scene = makeScene($('.quiz-scene', host), model.type, model.dims, { label: model.hide ? 'A solid' : model.name });
  const range = $('input[type=range]', host), input = $('form input', host), fb = $('.fb', host);
  let told = null, tries = 0;
  const stop = () => told?.stop();
  range.oninput = () => { stop(); scene.set({ ...CALM, ...(scene.state.unfold && slider.k !== 'unfold' ? { unfold: 0 } : {}), ...slider.on, [slider.k]: +range.value }); };

  $('form', host).onsubmit = (e) => {
    e.preventDefault();
    const value = options ? ($('form input:checked', host) ? +$('form input:checked', host).value : null) : parseNumber(input.value, unitOf(q));
    if (value === null) { fb.innerHTML = `<p class="error">${options ? 'Choose one answer.' : 'Write only one number, for example 24.'}</p>`; input.focus(); return; }
    const res = check(q, value);
    if (res.decimal) { fb.innerHTML = '<p>Your number is right, but π is already written after the field. Write only the number before it. For 10π write 10.</p>'; return; }
    if (test) { onAnswer(res, answerText(q, value)); return; }
    if (!free) saveAnswer(user, q, { given: answerText(q, value), res, live: live || '', hw }).then((level) => { if (level > 2 && fb.isConnected) { $('.level-up', fb)?.remove(); fb.insertAdjacentHTML('beforeend', `<p class="level-up">New level in this topic: <b>${LEVELS[level]}</b></p>`); if (level === 4) celebrate(); } });
    onAnswer?.(res);
    input?.blur(); // the keyboard of a phone covers the explanation
    if (res.ok) right(); else wrong(res.id);
  };
  $('form', host).oninput = () => { if ($('.error', fb)) fb.innerHTML = ''; };

  function right() {
    stop();
    $('.quiz', host).classList.remove('telling');
    fb.innerHTML = `<p><span class="tag good">Correct</span></p><p>${esc(workOf(q))}</p>${next ? `<div class="row"><button type="button" class="btn main" data-a="next">${nextName}</button></div>` : ''}`;
    if (next) $('[data-a=next]', fb).onclick = next;
    range.value = 0;
    scene.to({ ...REST, az: REST.az + Math.PI * 2 }, 1400).then(() => scene.renderer && scene.set({ az: scene.state.az - Math.PI * 2 }));
    reveal(fb.lastElementChild);
  }
  function wrong(id) {
    stop();
    const list = explain(q, id);
    $('.quiz', host).classList.add('telling'); // on a phone the picture stays over the text
    told = mountSteps(fb, {
      list, next, nextName, hint: isFind(q) ? FIND_HINT : '',
      show(i, jump) {
        if (jump) { scene.set({ ...REST, ...model.dims, ...Object.assign({}, ...list.slice(0, i).map((s) => ({ ...s.set, ...s.to }))) }); range.value = 0; }
        const s = list[i];
        if (s.set) scene.set(s.set);
        scene.to(s.to, s.ms * 0.6);
        if (s.to?.[slider.k] !== undefined) range.value = s.to[slider.k];
      },
      again() { $('.quiz', host).classList.remove('telling'); fb.innerHTML = ''; if (options) $$('form input', host).forEach((i) => { i.checked = false; }); else input.value = ''; range.value = 0; scene.to({ ...REST, ...model.dims }, 600); input.focus(); }
    });
    told.tell(++tries > 1);
  }
  return { destroy() { stop(); scene.dispose(); } };
}
