// One question of a section with its graph or diagram. A wrong answer plays an explanation on the same picture.
import { geogebra } from './embed.js';
import { loadMaths, rich } from './maths.js';
import { makePlot } from './plot.js';
import { timed } from './sections.js';
import { answerText, check, explain, isFind, isFormula, isFormulaQ, kindOf, optionsOf, parseNumber, questionText, sizesOf, unitOf, workOf } from '../solids/questions.js';
import { topicOf } from '../solids/topics.js';
import { $, $$, esc, plain, reveal } from './ui.js';
import { FIND_HINT, mountSteps } from './steps.js';
import { formulaField } from './formula.js';
import { celebrate, LEVELS, saveAnswer } from './progress.js';

/** `test`: no explanations, only onAnswer(result). `hw`: the answer also goes to a homework. `free`: the answer is not saved. */
export function mountQuestion(host, q, { user, live = null, next = null, nextName = 'Next question', test = false, free = false, hw = null, onAnswer = null }) {
  const topic = topicOf(q.topic), see = kindOf(q).see(q), options = optionsOf(q), unit = unitOf(q), find = isFind(q), typing = isFormulaQ(q);
  let plot = null, ggb = null, told = null, tries = 0, over = false;
  const shown = see.scene || see.graph?.length || see.picture;
  const ask = () => { // drawn again when the formulas are loaded
    $('.quiz-q', host).innerHTML = rich(questionText(q));
    $$('.opt > span', host).forEach((el, i) => { el.innerHTML = rich(options[i]); });
    if ($('.unit', host)) $('.unit', host).innerHTML = rich(unit);
  };
  host.innerHTML = `<div class="quiz card ${shown ? '' : 'plain'}" data-id="${esc(q.id)}" data-topic="${esc(q.topic)}">${shown ? '<div class="quiz-see"><div class="quiz-pic"></div></div>' : ''}
    <div class="quiz-ask"><div class="stack">${find ? '<p><span class="tag find">Find the mistake</span></p>' : ''}<p class="quiz-q"></p>${find ? '<p class="muted">Which step has the first mistake?</p>' : ''}</div><form class="${options ? 'stack' : 'row'}">${options ? `<fieldset class="pick"><legend class="sr">Choose an answer</legend>${options.map((_, k) => `<label class="opt"><input type="radio" name="o" value="${k}"> ${find ? `<b class="num">${k + 1}</b>` : ''}<span></span></label>`).join('')}</fieldset><p><button class="btn main">Check</button></p>`
    : typing ? '<div class="formula-box"></div><button class="btn main">Check</button>'
    : `<input type="text" autocomplete="off" aria-label="Your answer" aria-describedby="fb-${q.id}"><span class="unit"></span><button class="btn main">Check</button>`}</form><div class="fb" id="fb-${q.id}" role="status"></div></div></div>`;
  ask(); loadMaths().then(() => { if (!over) ask(); });
  const box = $('.quiz-pic', host), fb = $('.fb', host), own = typing ? formulaField($('.formula-box', host), `fb-${q.id}`) : null, input = own || $('form input', host);
  if (see.scene) plot = makePlot(box, see.scene, { label: 'Picture for the question' });
  else if (see.graph?.length) { box.classList.add('ggb-card'); ggb = geogebra(box, see.graph, { space: see.graph3d, height: matchMedia('(max-width: 640px)').matches ? 300 : 400 }); }
  else if (see.picture) box.innerHTML = `<img src="${esc(new URL(see.picture, topic.base).href)}" alt="">`;

  const stop = () => told?.stop();
  const calm = () => { stop(); plot?.set({ s: 0, ...see.scene.start }); if (ggb && moved) { moved = false; ggb.restart(); } };
  let moved = false;

  $('form', host).onsubmit = (e) => {
    e.preventDefault();
    const picked = $('form input:checked', host), value = options ? (picked ? +picked.value : null) : typing ? (isFormula(own.value) ? own.value : null) : parseNumber(input.value, unit);
    if (value === null) { fb.innerHTML = `<p class="error">${options ? 'Choose one answer.' : typing ? 'Write a formula, for example 3x^2.' : 'Write only one number, for example 2.5 or 1/2.'}</p>`; input.focus(); return; }
    const res = check(q, value), typed = options ? options[value] : typing ? `$${value}$` : `${input.value.trim()}${unit && !input.value.includes(unit) ? ` ${unit}` : ''}`;
    if (test) { onAnswer(res, typed); return; }
    if (!free) saveAnswer(user, q, { given: typing ? plain(typed) : typed, res, live: live || '', hw }).then((level) => { if (level > 2 && fb.isConnected) { $('.level-up', fb)?.remove(); fb.insertAdjacentHTML('beforeend', `<p class="level-up">New level in this topic: <b>${LEVELS[level]}</b></p>`); if (level === 4) celebrate(); } });
    onAnswer?.(res);
    input?.blur?.(); // the keyboard of a phone covers the explanation
    if (res.ok) right(); else wrong(res);
  };
  $('form', host).oninput = () => { if ($('.error', fb)) fb.innerHTML = ''; };

  function right() { // the picture goes to its last step
    calm();
    $('.quiz', host).classList.remove('telling');
    const end = timed(kindOf(q).look(sizesOf(q), q), 1);
    if (plot && end.length) plot.to(Object.assign({}, ...end.map((s) => ({ ...s.set, ...s.to }))), 900);
    fb.innerHTML = `<p><span class="tag good">Correct</span></p><p>${rich(workOf(q))}</p>${next ? `<div class="row"><button type="button" class="btn main" data-a="next">${nextName}</button></div>` : ''}`;
    if (next) $('[data-a=next]', fb).onclick = next;
    reveal(fb.lastElementChild);
  }
  function wrong({ id, label }) {
    stop();
    const all = explain(q, id), own2 = all.length - kindOf(q).look(sizesOf(q), q).length, list = timed(all, 1 - own2); // the words about the mistake come first and keep the picture as it is
    $('.quiz', host).classList.toggle('telling', Boolean(shown)); // on a phone the picture stays over the text
    told = mountSteps(fb, {
      list, words: rich, next, nextName, hint: find ? FIND_HINT : '', head: label && !/^(Other mistake|Chose: )/.test(label) ? ` <span class="went">What went wrong: <b>${rich(label)}</b></span>` : '',
      show(i, jump) {
        if (jump) { plot?.set({ s: 0, ...see.scene.start, ...Object.assign({}, ...list.slice(0, i).map((s) => ({ ...s.set, ...s.to, s: Math.max(0, s.to.s) }))) }); if (ggb && moved) { moved = false; ggb.restart(); list.slice(0, i).forEach((s) => { if (s.graph?.length) { moved = true; ggb.run(s.graph); } }); } }
        const s = list[i];
        if (plot) { if (s.set) plot.set(s.set); plot.to({ ...s.to, s: Math.max(0, s.to.s) }, s.ms * 0.5); }
        if (ggb && s.graph?.length) { moved = true; ggb.run(s.graph); }
      },
      again() { calm(); $('.quiz', host).classList.remove('telling'); fb.innerHTML = ''; if (options) $$('form input', host).forEach((i) => { i.checked = false; }); else if (own) own.clear(); else input.value = ''; input.focus(); }
    });
    if (!list.length) { fb.innerHTML = '<p><span class="tag bad">Not yet</span></p><p>Try again.</p>'; return; }
    told.tell(++tries > 1);
  }
  return { destroy() { over = true; stop(); own?.destroy(); plot?.dispose(); ggb?.dispose(); } };
}
