// The page of one pair: ?t=topic#learn. Everything it shows comes from section.json in the folder of the pair.
// The page around the topic is assets/topic.js, the same as in Solids.
import { $, $$, esc, plain, safeUrl } from './ui.js';
import { requireUser } from './store.js';
import { loadSection } from './sections.js';
import { formula, loadMaths, rich } from './maths.js';
import { desmos, frame, geogebra } from './embed.js';
import { makePlot } from './plot.js';
import { mountModels } from './explore.js';
import { mountPractice } from './practice.js';
import { mountQuestion } from './question.js';
import { ART, heading, mountMore, mountTopic, onward } from './topic.js';
import { mountShorts } from '../solids/shorts.js';
import { mountMedia } from '../solids/media.js';
import { mountPictures } from '../solids/pictures.js';
import { visit } from './progress.js';

const user = requireUser('../../');
const here = location.pathname.split('/').filter(Boolean).filter((p) => p !== 'index.html').pop();
let section, topic, t, next;

if (user) start();

async function start() {
  try { [section] = await Promise.all([loadSection(here), loadMaths()]); } catch (err) {
    console.error(err);
    document.body.innerHTML = `<p style="padding:40px;font:18px sans-serif">section.json has a mistake: ${esc(err.message)}. Run <b>node tools/check.mjs</b> to find it.</p>`;
    return;
  }
  const all = section.topics, asked = new URLSearchParams(location.search).get('t');
  topic = all.find((x) => x.data.id === asked) || all.find((x) => x.data.ready) || all[0];
  t = topic.data;
  next = all.slice(all.indexOf(topic) + 1).find((x) => x.data.ready);
  if (user.role === 'teacher' && t.ready) sessionStorage.setItem('mathlab:topic', topic.id); // the teacher page opens with the same topic
  if (t.ready) visit(topic);
  mountTopic({
    user, root: '../../', crumb: section.title, title: topic.name, topicId: topic.id,
    groups: [[section.team.join(', '), all.map((x) => ({ id: x.id, name: x.name, url: `?t=${encodeURIComponent(x.data.id)}#learn`, soon: !x.data.ready }))]],
    tabs: [['learn', 'Learn', 'book', learn], has.explore() && ['explore', 'Explore', 'cube', explore], t.questions?.length && ['practice', 'Practice', 'target', practice]].filter(Boolean),
    live, liveTitle: (a) => a.text || a.prompt || 'a question from your teacher'
  });
}

const has = { explore: () => t.models?.length || t.graph?.length };
const list = (x) => x || [];
const after = () => (next ? { href: `?t=${encodeURIComponent(next.data.id)}#learn`, name: next.name } : { href: '../../index.html', name: 'All sections' });

// ---------- Learn ----------
const stage = (host, short, old) => {
  let scene = old;
  if (scene?.of !== short) { scene?.dispose(); scene = makePlot(host, short.scene, { label: short.title }); scene.of = short; }
  scene.set({ s: 0, ...short.scene.start });
  return scene;
};

function learn(host) {
  if (!t.ready && !t.intro) { host.innerHTML = `<div class="card stack"><h2>This topic is not ready yet</h2><p class="muted">${esc(section.team.join(' and '))} are working on it.</p></div>`; return null; }
  const intro = `<p class="lead">${rich(t.intro)}</p>`, go = has.explore() ? onward('#explore', 'Next', 'Try it yourself') : list(t.questions).length ? onward('#practice', 'Next', 'Solve the questions') : onward(after().href, 'Next', after().name);
  host.innerHTML = `<div class="flow"><section class="card hero"><div class="hero-strip" aria-hidden="true"></div>${topic.shorts.length ? '<div class="shorts"></div>' : `<div class="hero-text">${intro}</div>`}</section>
    ${list(t.formulas).length ? `<section class="card stack">${heading('list', 'sky', 'Formulas')}<div class="rules">${t.formulas.map((f, k) => `<div class="rule"><span class="muted">${rich(f.name)}</span><div class="tex">${formula(f.tex, true)}</div>${f.why ? `<button type="button" class="link" data-why="${k}" aria-expanded="false">Show why</button><div class="because" hidden><p>${rich(f.why)}</p>${topic.shorts.some((s) => s.id === f.story) ? `<button type="button" class="link" data-story="${esc(f.story)}">Watch it</button>` : ''}</div>` : ''}</div>`).join('')}</div></section>` : ''}
    ${list(t.terms).length ? `<section class="card stack">${heading('book', 'lilac', 'Key words')}<dl class="terms">${t.terms.map((x) => `<div><dt>${rich(x.word)}</dt><dd>${rich(x.text)}</dd></div>`).join('')}</dl></section>` : ''}
    ${list(t.examples).length ? '<section class="card example"></section>' : ''}
    <section class="part-of around">${heading('image', 'pink', 'Find it around you')}<div class="pictures"></div></section>
    ${list(t.pictures).length ? `<div class="videos">${t.pictures.map((p) => `<figure class="card pic"><img src="${esc(p.file)}" alt="${esc(plain(p.caption))}" loading="lazy"><figcaption class="small muted">${rich(p.caption)}</figcaption></figure>`).join('')}</div>` : ''}
    <section class="part-of">${heading('play', 'sky', 'Videos and links', user.role === 'teacher' ? '<button type="button" class="btn" id="edit-media" aria-pressed="false">Edit videos</button>' : '')}<div class="media-host"></div></section>
    ${go}</div>`;

  const shorts = topic.shorts.length ? mountShorts($('.shorts', host), topic, { onPractice: () => { location.hash = has.explore() ? 'explore' : 'practice'; }, stage, maths: formula, words: rich, read: plain, before: intro, last: has.explore() ? 'Explore' : 'Try questions' }) : null;
  $$('[data-why]', host).forEach((b) => { b.onclick = () => { const p = b.nextElementSibling; p.hidden = !p.hidden; b.setAttribute('aria-expanded', !p.hidden); b.textContent = p.hidden ? 'Show why' : 'Hide'; }; });
  $$('[data-story]', host).forEach((b) => { b.onclick = () => { shorts.open(b.dataset.story); $('.short', host).scrollIntoView({ behavior: 'smooth', block: 'center' }); }; });
  // A long formula gets two columns, so that nobody has to scroll it.
  if (host.offsetHeight) /* the layout starts the loading of the fonts */ document.fonts.ready.then(() => $$('.rule', host).forEach((c) => { const m = $('.tex', c); c.classList.toggle('wide', m.scrollWidth > m.clientWidth + 1); c.classList.toggle('tight', m.scrollWidth > m.clientWidth + 1); }));
  if ($('.example', host)) example($('.example', host), t.examples);
  const pictures = mountPictures($('.pictures', host), { topic, user });

  let media = null, editing = false;
  const showMedia = () => { media?.destroy(); media = mountMedia($('.media-host', host), { topic, edit: editing }); };
  showMedia();
  if ($('#edit-media', host)) $('#edit-media', host).onclick = (e) => { editing = !editing; e.target.textContent = editing ? 'Show as a student' : 'Edit videos'; e.target.setAttribute('aria-pressed', editing); showMedia(); };
  return { destroy() { media.destroy(); shorts?.destroy(); pictures?.destroy?.(); } };
}

/** All examples of a topic live in one card, one at a time. */
function example(host, all) {
  const open = (i) => {
    const nums = all.length > 1 ? `<div class="row nums" role="group" aria-label="Examples">${all.map((_, k) => `<button type="button" class="btn num" aria-pressed="${k === i}" aria-label="Example ${k + 1}">${k + 1}</button>`).join('')}</div>` : '';
    host.innerHTML = `<div class="stack">${heading('pen', 'teal', 'Worked example', nums)}<p class="quiz-q">${rich(all[i].task)}</p><p><button type="button" class="btn" data-step>Show the first step</button></p></div>
      <ol class="solve">${all[i].steps.map((s) => `<li class="wait" aria-hidden="true"><span>${rich(s)}</span></li>`).join('')}</ol>`;
    $$('.nums .btn', host).forEach((b, k) => { b.onclick = () => open(k); });
    $('[data-step]', host).onclick = (e) => {
      const left = $$('li.wait', host);
      left[0].classList.remove('wait'); left[0].removeAttribute('aria-hidden');
      if (left.length > 1) e.target.textContent = 'Next step'; else if (i < all.length - 1) { e.target.textContent = 'Next example'; e.target.onclick = () => open(i + 1); } else e.target.remove();
    };
  };
  open(0);
}

// ---------- Explore and Practice ----------
/** The games and models that the pair made on own pages: a card for each of them. */
const extras = (...of) => list(t.extras).filter((x) => of.includes(x.tab)).map((x) => ({ name: x.name, about: x.about || 'Made by the authors of this section', art: ART.page, open: (el) => inside(el, x) }));

/** A page of the pair as a part of our page: it grows with its content, so there is no second scroll bar. */
function inside(host, { url, name }) {
  host.innerHTML = `<iframe class="inside" src="${esc(url)}" title="${esc(name)}" allow="autoplay; fullscreen; clipboard-write"></iframe>`;
  const el = $('iframe', host);
  let ro = null;
  el.onload = () => {
    const win = el.contentWindow, body = win.document.body, fit = () => { el.style.height = `${Math.max(320, Math.ceil(body.getBoundingClientRect().height))}px`; };
    ro = new win.ResizeObserver(fit); ro.observe(body); fit();
    // its own links to Learn, Explore and Practice open our tabs
    win.addEventListener('hashchange', () => { const m = /\/(learn|explore|practice)$/.exec(win.location.hash); if (m) { host.closest('dialog')?.close(); location.hash = m[1]; } });
  };
  return { destroy() { ro?.disconnect(); } };
}

/** The graph of the topic in GeoGebra. */
function graph(host, height) {
  host.innerHTML = '<div class="card ggb-card"></div>';
  const g = geogebra($('.card', host), t.graph, { space: t.graph3d, height, algebra: innerWidth > 760 });
  return { destroy: g.dispose };
}

function explore(host) {
  const tall = () => Math.max(320, Math.min(620, innerHeight - 190)), lines = t.desmos?.lines || [];
  const page = (url, name) => (el) => { el.innerHTML = frame(url, name); };
  const cards = [
    t.models?.length && t.graph?.length && { name: 'GeoGebra', about: 'The graph of this topic', help: 'Move the points and the sliders or write your own line on the left.', art: ART.geogebra, open: (el) => graph(el, tall()) },
    lines.length && { name: 'Desmos', about: 'Your own graph', help: 'The lines of this topic are ready. Change the numbers and see what happens.', art: ART.surface, open: (el) => desmos(el, lines, t.desmos.view) },
    section.sheet?.length && { name: 'Formula sheet', about: 'All rules of the section', art: ART.sheet, open: sheet },
    ...extras('explore', 'tools'),
    ...list(t.tools).filter((x) => safeUrl(x.url) && !/geogebra|curipod|web-?ar|^desmos( graphing)?$/i.test(x.name)).map((x) => ({ name: x.name, about: x.about || '', art: ART.page, open: page(safeUrl(x.url), x.name) })),
    t.wolfram && { name: 'Wolfram Alpha', about: 'Check the answer in a new tab', art: ART.check, url: `https://www.wolframalpha.com/input?i=${encodeURIComponent(t.wolfram)}` }
  ].filter(Boolean);
  host.innerHTML = `<div class="flow"><div class="model"></div>${cards.length ? '<section class="part-of"></section>' : ''}${list(t.questions).length ? onward('#practice', 'Next', 'Solve the questions') : ''}</div>`;
  const model = t.models?.length ? mountModels($('.model', host), t.models) : graph($('.model', host), 560);
  const more = cards.length ? mountMore($('.part-of', host), 'Build it yourself', cards) : null;
  return { destroy() { model?.destroy?.(); more?.destroy(); } };
}

function practice(host) {
  const cards = extras('practice');
  host.innerHTML = `<div class="flow"><div class="questions"></div>${cards.length ? '<section class="part-of"></section>' : ''}</div>`;
  const main = mountPractice($('.questions', host), { user, topic, mount: mountQuestion, after: after() });
  const more = cards.length ? mountMore($('.part-of', host), 'Games and more practice', cards) : null;
  return { destroy() { main.destroy(); more?.destroy(); } };
}

function live(host) {
  let part = null, over = false;
  host.innerHTML = '<p class="muted">Loading…</p>';
  import('../solids/board.js') // the drawing tools load only when somebody needs them
    .then((m) => { if (!over) part = m.mountLive(host, { user, topic }); }).catch((err) => { console.error(err); host.innerHTML = '<p class="error">The live lesson did not load. Check the internet and reload the page.</p>'; });
  return { destroy() { over = true; part?.destroy(); } };
}

function sheet(host) {
  host.innerHTML = `<div class="card table sheet"><table><thead><tr><th>Rule</th><th>Formula</th><th>Tip</th></tr></thead><tbody>${section.sheet.map((r) => `<tr><td><b>${rich(r.name)}</b></td><td>${formula(r.tex)}</td><td>${rich(r.tip)}</td></tr>`).join('')}</tbody></table></div><p class="row"><button type="button" class="btn">Print</button></p>`;
  $('button', host).onclick = () => print();
}
