// Opens one model or one game of the section, the name is in the address: #model/threeperp, #cut, #vectors, #build, #detective, #endless/m2, #lesson/m2t1, #test/m2.
import { MODULES, ALL_LESSONS, lessonById } from './content.js';
import { GOALS, SHORT } from './extra.js';
import { DemoHost, DEMOS } from './scenes.js';
import { sectionPage } from './sectionlab.js';
import { vectorPage } from './vectorlab.js';
import { buildPage } from './build.js';
import { detective } from './detective.js';
import { renderChallenge } from './arena.js';
import { challenge, MOD_TYPES } from './gen.js';
import { shorts } from './shorts.js';
import { hush } from './voice.js';
import { test } from './test.js';
import { setCatalog } from './store.js';
import { party } from './party.js';
import { $, esc, icon, icons, closeModal, toast } from './ui.js';

const view = $('view'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
setCatalog(MODULES);

/** One model of a lesson with its small goals. `mode` is the first position, for example "skew". */
function model(id, mode) {
  const lesson = MODULES.flatMap((m) => m.lessons).find((l) => l.demo === id), goals = GOALS[id] || [];
  view.innerHTML = `<div class="xdemo"></div><div class="card xgoals fgap"><h2>Can you do it?</h2><p class="muted">${esc(lesson.demoText)}</p><ul>${goals.map(([t], i) => `<li data-g="${i}"><span class="gdot">${icon('check')}</span>${esc(t)}</li>`).join('')}</ul></div>`;
  const host = new DemoHost(view.querySelector('.xdemo'), id, mode ? { mode } : {}, { auto: !still });
  host.onChange = (v) => goals.forEach(([text, done], i) => {
    const li = view.querySelector(`[data-g="${i}"]`);
    if (li.classList.contains('ok') || !done(v)) return;
    li.classList.add('ok'); toast(`Done: ${text}`); party(li);
  });
}

/** New random problems without end. They get harder with every right answer in a row. */
function endless(module) {
  const types = MOD_TYPES[module] || MOD_TYPES.m1;
  let run = 0;
  const go = () => {
    const c = challenge(types[Math.floor(Math.random() * types.length)], run < 3 ? 'beginner' : run < 6 ? 'intermediate' : 'advanced');
    view.innerHTML = `<p class="muted">New problems without end. They get harder. In a row: <b id="run">${run}</b></p><div class="card" id="task"></div><button class="btn main fgap" id="next" hidden>Next problem</button>`;
    renderChallenge($('task'), c, (ok) => { run = ok ? run + 1 : 0; $('run').textContent = run; if (ok) party($('task')); $('next').hidden = false; $('next').onclick = go; }, { pts: false });
    icons();
  };
  go();
}

/** "Lesson in a minute": the short moments of a lesson with a live 3D scene. The buttons open the other lessons of the group. */
function lesson(id) {
  const L = lessonById(id);
  view.innerHTML = `<div class="row lessons">${ALL_LESSONS.filter((l) => l.module.id === L.module.id).map((l) => `<a class="btn" href="#lesson/${l.id}"${l.id === id ? ' aria-current="page"' : ''}>${esc(SHORT[l.id])}</a>`).join('')}</div><div id="mom"></div>`;
  shorts($('mom'), L);
}

function route() {
  const [name, arg, mode] = location.hash.slice(1).split('/');
  closeModal(); hush();
  if (name === 'model' && DEMOS[arg]) model(arg, mode);
  else if (name === 'cut') sectionPage(view);
  else if (name === 'vectors') vectorPage(view);
  else if (name === 'build') buildPage(view);
  else if (name === 'detective') detective(view);
  else if (name === 'endless') endless(arg);
  else if (name === 'lesson' && lessonById(arg)) lesson(arg);
  else if (name === 'test') test(view, MODULES.find((m) => m.id === arg) || MODULES[0]);
  else model('axioms');
  icons();
}
$('modalClose').onclick = closeModal;
$('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
addEventListener('hashchange', route);
route();
