// What a student sees after a wrong answer: first a small hint, after the second try every step. The steps stay on the screen.
import { $, $$, esc, reveal } from './ui.js';

/** The first step of "Find the mistake" names the wrong step, so its hint is a general one. */
export const FIND_HINT = 'Check every step: does it follow from the formula and from the step before?';

/**
 * `list`: [{ say, ms }], `show(i, jump)` moves the picture to step i; with `jump` the steps before it are applied at once.
 * → { tell(whole), stop() }
 */
export function mountSteps(fb, { list, head = '', words = esc, next = null, nextName = 'Next question', show, again, hint = '' }) {
  let timer = 0, whole = false;
  const stop = () => clearTimeout(timer);
  /** Writes the steps up to number i. */
  function write(i) {
    const ol = $('.told', fb);
    for (let k = ol.children.length; k <= i; k++) {
      ol.insertAdjacentHTML('beforeend', `<li><button type="button"><span>${words(list[k].say)}</span></button></li>`);
      ol.lastElementChild.firstElementChild.onclick = () => go(k, false, true);
    }
  }
  function go(i, run, jump = false) {
    stop();
    const ol = $('.told', fb);
    if (!ol) return;
    const last = ol.lastElementChild, seen = !last || last.getBoundingClientRect().bottom <= innerHeight, row = ol.closest('.steps').nextElementSibling; // the buttons under the steps
    write(i);
    [...ol.children].forEach((li, k) => { if (k === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    show(i, jump);
    if (run && seen) reveal(row, 'nearest', 12); // follow the text only while the student looks at it
    if (run && i < list.length - 1) timer = setTimeout(() => go(i + 1, true), list[i].ms);
  }
  function tell(all) {
    stop();
    whole = all || (list.length < 2 && !hint);
    fb.innerHTML = `<p><span class="tag bad">Not yet</span>${head}</p><div class="steps">${whole ? '' : '<b>Hint</b>'}${!whole && hint ? `<p>${words(hint)}</p>` : `<ol class="told${whole ? '' : ' one'}"></ol>`}</div>
      <div class="row"><button type="button" class="btn main" data-a="again">Try again</button>${whole && list.length < 2 ? '' : `<button type="button" class="btn" data-a="steps">${whole ? 'Play again' : 'Show all steps'}</button>`}${next ? `<button type="button" class="btn" data-a="next">${esc(nextName)}</button>` : ''}</div>`;
    $('[data-a=again]', fb).onclick = () => { stop(); again(); };
    if ($('[data-a=steps]', fb)) $('[data-a=steps]', fb).onclick = () => tell(true);
    if (next) $('[data-a=next]', fb).onclick = next;
    if (whole) write(list.length - 1); // all steps at once, then the picture goes through them
    if (whole || !hint) go(0, whole, true);
    reveal(fb.lastElementChild, 'nearest', 12);
  }
  return { tell, stop };
}
