// The page of one topic: ?t=cone#learn
import { GROUPS, startSizes, TOPICS, topicOf, variantsOf } from './topics.js';
import { mountShorts } from './shorts.js';
import { solidStage } from './scenes.js';
import { chosen, mountExplore } from './explore.js';
import { mountQuestion } from './quiz.js';
import { mountPictures } from './pictures.js';
import { mountMedia } from './media.js';
import { tex } from './text.js';
import { mountPractice } from '../assets/practice.js';
import { ART, heading, mountMore, mountTopic, onward } from '../assets/topic.js';
import { frame, geogebra } from '../assets/embed.js';
import { $, $$, esc } from '../assets/ui.js';
import { requireUser } from '../assets/store.js';
import { visit } from '../assets/progress.js';

const user = requireUser('../');
const topic = topicOf(new URLSearchParams(location.search).get('t')), next = TOPICS[TOPICS.indexOf(topic) + 1];

if (user) {
  if (user.role === 'teacher') sessionStorage.setItem('mathlab:topic', topic.id); // the teacher page opens with the same topic
  visit(topic);
  mountTopic({
    user, root: '../', crumb: 'Solids', title: topic.name, topicId: topic.id,
    groups: GROUPS.map(([part, list]) => [part, list.map((t) => ({ id: t.id, name: t.name, url: `?t=${t.id}#learn` }))]),
    tabs: [['learn', 'Learn', 'book', learn], ['explore', 'Explore', 'cube', explore], ['practice', 'Practice', 'target', practice]]
  });
}

// ---------- Learn ----------
function learn(host) {
  const ex = topic.example, formulas = (id) => topic.formulas.filter((f) => f[2] === id).map((f) => tex(f[1])).join('');
  host.innerHTML = `<div class="flow"><section class="card hero"><div class="hero-strip" aria-hidden="true"></div><div class="shorts"></div></section>
    <section class="card stack">${heading('book', 'lilac', 'Key words')}<dl class="terms">${topic.terms.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl></section>
    <section class="card example"><div class="stack">${heading('pen', 'teal', 'Worked example')}<p class="quiz-q">${esc(ex.task)}</p><p><button type="button" class="btn" id="step">Show the first step</button></p></div><ol class="solve">${ex.steps.map((s) => `<li class="wait" aria-hidden="true">${esc(s)}</li>`).join('')}</ol></section>
    <section class="part-of">${heading('image', 'pink', 'Find it around you')}<div class="pictures"></div></section>
    <section class="part-of">${heading('play', 'sky', 'Videos', user.role === 'teacher' ? '<button type="button" class="btn" id="edit-media" aria-pressed="false">Edit videos</button>' : '')}<div class="media-host"></div></section>
    ${onward('#explore', 'Next', `See the ${topic.variants ? 'solids' : topic.name.toLowerCase()} in 3D`)}</div>`;
  const shorts = mountShorts($('.shorts', host), topic, { onPractice: () => { location.hash = 'explore'; }, stage: solidStage(topic), maths: tex, before: `<p class="lead">${esc(topic.intro)}</p>`, formulaOf: formulas, last: 'Explore' });
  $('#step', host).onclick = (e) => {
    const left = $$('.solve li.wait', host);
    if (!left.length) { $$('.solve li', host).forEach((li) => { li.classList.add('wait'); li.setAttribute('aria-hidden', 'true'); }); e.target.textContent = 'Show the first step'; return; }
    left[0].classList.remove('wait'); left[0].removeAttribute('aria-hidden');
    e.target.textContent = left.length === 1 ? 'Hide the steps' : 'Next step';
  };
  const pictures = mountPictures($('.pictures', host), { topic, user });
  let media = null, editing = false;
  const showMedia = () => { media?.destroy(); media = mountMedia($('.media-host', host), { topic, edit: editing }); };
  showMedia();
  if ($('#edit-media', host)) $('#edit-media', host).onclick = (e) => { editing = !editing; e.target.textContent = editing ? 'Show as a student' : 'Edit videos'; e.target.setAttribute('aria-pressed', editing); showMedia(); };
  return { destroy() { media.destroy(); shorts.destroy(); pictures.destroy(); } };
}

// ---------- Explore ----------
function explore(host) {
  host.innerHTML = `<div class="flow"><div class="model"></div><section class="part-of"></section>${onward('#practice', 'Next', 'Solve the questions')}</div>`;
  const model = mountExplore($('.model', host), { topic });
  const more = mountMore($('.part-of', host), 'Build it yourself', [
    { name: 'GeoGebra', about: 'The same solid with sliders', help: 'The solid has the sizes that you chose. Add your own points, lines and planes.', art: ART.geogebra, open(box) {
      const variant = variantsOf(topic).includes(chosen.variant) ? chosen.variant : variantsOf(topic)[0], v = chosen.variant === variant ? chosen.v : startSizes(variant);
      box.innerHTML = '<div class="card ggb-card"></div>';
      const g = geogebra($('.card', box), variant.ggb(v), { space: true, height: Math.max(320, Math.min(620, innerHeight - 190)), algebra: innerWidth > 760 });
      return { destroy: g.dispose };
    } },
    { name: 'Desmos 3D', about: 'A surface from your own equation', help: 'Write an equation, for example x² + y² = 9, and look at its surface.', art: ART.surface, open(box) { box.innerHTML = frame('https://www.desmos.com/3d?lang=en', 'Desmos 3D'); } }]);
  return { destroy() { model.destroy(); more.destroy(); } };
}

// ---------- Practice ----------
function practice(host) {
  return mountPractice(host, { user, topic, mount: mountQuestion, after: next ? { href: `?t=${next.id}#learn`, name: next.name } : { href: '../index.html', name: 'All sections' } });
}
