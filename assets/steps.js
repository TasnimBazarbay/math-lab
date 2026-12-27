// What a student sees after a wrong answer: first a small hint, after the second try every step. The steps stay on the screen.
import { $, $$, esc, reveal } from './ui.js';

/**
 * `list`: [{ say, ms }], `show(i, jump)` moves the picture to step i; with `jump` the steps before it are applied at once.
 * → { tell(whole), stop() }
 */
export function mountSteps(fb, { list, head = '', words = esc, next = null, nextName = 'Next question', show, again }) {
  let timer = 0, whole = false;
  const stop = () => clearTimeout(timer);
  function go(i, run, jump = false) {
    stop();
    const ol = $('.told', fb);
    if (!ol) return;
    const last = ol.lastElementChild, seen = !last || last.getBoundingClientRect().bottom <= innerHeight;
    for (let k = ol.children.length; k <= i; k++) {
      ol.insertAdjacentHTML('beforeend', `<li><button type="button"><span>${words(list[k].say)}</span></button></li>`);
      ol.lastElementChild.firstElementChild.onclick = () => go(k, false, true);
    }
    [...ol.children].forEach((li, k) => { if (k === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    show(i, jump);
    if (run && seen) reveal(ol.lastElementChild); // follow the text only while the student looks at it
    if (run && i < list.length - 1) timer = setTimeout(() => go(i + 1, true), list[i].ms);
  }
  function tell(all) {
    stop();
    whole = all || list.length < 2;
    fb.innerHTML = `<p><span class="tag bad">Not yet</span>${head}</p><div class="steps">${whole ? '' : '<b>Hint</b>'}<ol class="told${whole ? '' : ' one'}"></ol></div>
      <div class="row"><button type="button" class="btn main" data-a="again">Try again</button><button type="button" class="btn" data-a="steps">${whole ? 'Play again' : 'Show all steps'}</button>${next ? `<button type="button" class="btn" data-a="next">${esc(nextName)}</button>` : ''}</div>`;
    $('[data-a=again]', fb).onclick = () => { stop(); again(); };
    $('[data-a=steps]', fb).onclick = () => tell(true);
    if (next) $('[data-a=next]', fb).onclick = next;
    go(0, whole, true);
    reveal($('.steps', fb));
  }
  return { tell, stop };
}
