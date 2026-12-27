// The page of one pair: ?t=topic#learn. Everything it shows comes from section.json in the folder of the pair.
// It has the same tabs as Solids and uses the same player, videos, live board and pictures.
import { $, $$, esc, icon, plain, safeUrl, topbar } from './ui.js';
import { requireUser, watch } from './store.js';
import { loadSection } from './sections.js';
import { formula, loadMaths, rich } from './maths.js';
import { curipodUrl, desmos, frame, geogebra } from './embed.js';
import { makePlot } from './plot.js';
import { mountModels } from './explore.js';
import { mountPractice } from './practice.js';
import { mountQuestion } from './question.js';
import { mountShorts } from '../solids/shorts.js';
import { mountMedia } from '../solids/media.js';
import { mountPictures } from '../solids/pictures.js';
import { materialsOf } from '../solids/questions.js';
import { visit } from './progress.js';

const user = requireUser('../../');
const here = location.pathname.split('/').filter(Boolean).filter((p) => p !== 'index.html').pop();
let section, topic, t, board = null, view = null, tab = '', tabs = [];

if (user) start();

async function start() {
  try { section = await loadSection(here); } catch (err) {
    console.error(err);
    document.body.innerHTML = `<p style="padding:40px;font:18px sans-serif">section.json has a mistake: ${esc(err.message)}. Run <b>node tools/check.mjs</b> to find it.</p>`;
    return;
  }
  const all = section.topics, asked = new URLSearchParams(location.search).get('t');
  topbar(user, '../../', section.title);
  topic = all.find((x) => x.data.id === asked) || all.find((x) => x.data.ready) || all[0];
  t = topic.data;
  document.title = `${topic.name}: ${section.title}, Math Lab`;
  if (user.role === 'teacher' && t.ready) sessionStorage.setItem('mathlab:topic', topic.id); // the teacher page opens with the same topic
  $('.side').innerHTML = `<p>${esc(section.team.join(', '))}</p>${all.map((x, i) => `<a href="?t=${encodeURIComponent(x.data.id)}#learn" ${x === topic ? 'aria-current="page"' : ''}><span class="num">${i + 1}</span>${esc(x.name)}${x.data.ready ? '' : '<small>Soon</small>'}</a>`).join('')}`;
  // on a narrow screen the list is a scrolling row, so start it at the open topic
  $('.side').scrollLeft = $('.side [aria-current]').offsetLeft - 12;
  $('h1').textContent = topic.name;
  tabs = [['learn', 'Learn', 'book', learn, true], ['explore', 'Explore', 'cube', explore, t.models?.length || t.graph?.length], ['practice', 'Practice', 'target', practice, t.questions?.length], ['live', 'Live board', 'live', live, true], ['tools', 'Tools', 'link', tools, t.ready]].filter((x) => x[4]);
  $('.tabs').innerHTML = tabs.map(([id, name, ic]) => `<button type="button" role="tab" id="tab-${id}" aria-controls="view" class="tab" data-t="${id}">${icon(ic)}${name}</button>`).join('');
  $$('.tab').forEach((b, i, list) => {
    b.onclick = () => { location.hash = b.dataset.t; };
    b.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = list[(i + d + list.length) % list.length]; n.focus(); n.click(); } };
  });
  addEventListener('hashchange', route);
  watch('activity', liveBar);
  if (t.ready) visit(topic);
  await loadMaths();
  route();
}

function route() {
  const name = location.hash.slice(1), id = tabs.some(([x]) => x === name) ? name : name === 'graph' ? 'explore' : 'learn';
  if (id !== tab) {
    view?.destroy?.();
    tab = id;
    $$('.tab').forEach((b) => { const on = b.dataset.t === id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    $('.tabs').scrollLeft = $(`[data-t=${id}]`).offsetLeft - $('.tabs').offsetLeft - 12; // the open tab stays in view on a phone
    const host = $('#view');
    host.setAttribute('aria-labelledby', `tab-${id}`);
    host.innerHTML = '';
    view = tabs.find(([x]) => x === id)[3](host);
  }
  liveBar();
}

const getBoard = () => (board ||= import('../solids/board.js')); // the drawing tools load only when somebody needs them
async function liveBar() {
  const bar = $('#live-bar'), { get } = await import('./store.js'), a = get('activity', 'current');
  bar.hidden = !a?.open || tab === 'live';
  if (!bar.hidden) bar.innerHTML = `${icon('live')}<span class="grow">Live now: ${esc(a.text || a.prompt || 'a question from your teacher')}</span><a class="btn" href="#live">Join</a>`;
}

/** Several things one after another: destroy() closes what is open. */
function parts() { let now = null; return { open(x) { now?.destroy?.(); now = null; now = x() || null; }, destroy() { now?.destroy?.(); now = null; } }; }

// ---------- Learn ----------
const stage = (host, short, old) => {
  let scene = old;
  if (scene?.of !== short) { scene?.dispose(); scene = makePlot(host, short.scene, { label: short.title }); scene.of = short; }
  scene.set({ s: 0, ...short.scene.start });
  return scene;
};

function learn(host) {
  const list = (x) => x || [], i = section.topics.indexOf(topic), next = section.topics[i + 1];
  if (!t.ready && !t.intro) { host.innerHTML = `<div class="card stack"><h2>This topic is not ready yet</h2><p class="muted">${esc(section.team.join(' and '))} are working on it.</p></div>`; return null; }
  host.innerHTML = `<div class="stack"><p class="lead">${rich(t.intro)}</p>${topic.shorts.length ? '<div class="shorts card"></div>' : ''}
    ${list(t.formulas).length ? `<div class="formulas">${t.formulas.map((f, k) => `<div class="card formula"><span class="muted">${rich(f.name)}</span><div class="tex">${formula(f.tex, true)}</div>${f.why ? `<button type="button" class="link" data-why="${k}" aria-expanded="false">Show why</button><div class="because" hidden><p>${rich(f.why)}</p>${topic.shorts.some((s) => s.id === f.story) ? `<button type="button" class="link" data-story="${esc(f.story)}">Watch the story</button>` : ''}</div>` : ''}</div>`).join('')}</div>` : ''}
    <div class="two">${list(t.terms).length ? `<section class="card stack"><h2>Key words</h2><dl class="terms">${t.terms.map((x) => `<div><dt>${rich(x.word)}</dt><dd>${rich(x.text)}</dd></div>`).join('')}</dl></section>` : ''}
      ${list(t.examples).length ? '<section class="card stack example"></section>' : ''}</div>
    ${list(t.pictures).length ? `<div class="videos">${t.pictures.map((p) => `<figure class="card pic"><img src="${esc(p.file)}" alt="${esc(plain(p.caption))}" loading="lazy"><figcaption class="small muted">${rich(p.caption)}</figcaption></figure>`).join('')}</div>` : ''}
    <div class="row"><h2 class="grow">Videos and links</h2>${user.role === 'teacher' ? '<button type="button" class="btn" id="edit-media" aria-pressed="false">Edit videos</button>' : ''}</div><div class="media-host"></div>
    <div class="row">${list(t.questions).length ? '<a class="btn main" href="#practice">Try the questions</a>' : ''}${next ? `<a class="btn" href="?t=${encodeURIComponent(next.data.id)}#learn">Next topic: ${esc(next.name)}</a>` : '<a class="btn" href="../../index.html">All sections</a>'}</div></div>`;

  const shorts = topic.shorts.length ? mountShorts($('.shorts', host), topic, { onPractice: () => { location.hash = 'practice'; }, stage, maths: formula, words: rich, read: plain }) : null;
  $$('[data-why]', host).forEach((b) => { b.onclick = () => { const p = b.nextElementSibling; p.hidden = !p.hidden; b.setAttribute('aria-expanded', !p.hidden); b.textContent = p.hidden ? 'Show why' : 'Hide'; }; });
  $$('[data-story]', host).forEach((b) => { b.onclick = () => { shorts.open(b.dataset.story); $('.short', host).scrollIntoView({ behavior: 'smooth', block: 'center' }); }; });
  // A long formula gets a card of two columns, so that nobody has to scroll it.
  if (host.offsetHeight) /* the layout starts the loading of the fonts */ document.fonts.ready.then(() => $$('.formula', host).forEach((c) => { const m = $('.tex', c); c.classList.toggle('wide', m.scrollWidth > m.clientWidth + 1); c.classList.toggle('tight', m.scrollWidth > m.clientWidth + 1); }));
  if ($('.example', host)) example($('.example', host), t.examples);

  let media = null, editing = false;
  const showMedia = () => { media?.destroy(); media = mountMedia($('.media-host', host), { topic, edit: editing }); };
  showMedia();
  if ($('#edit-media', host)) $('#edit-media', host).onclick = (e) => { editing = !editing; e.target.textContent = editing ? 'Show as a student' : 'Edit videos'; e.target.setAttribute('aria-pressed', editing); showMedia(); };
  return { destroy() { media.destroy(); shorts?.destroy(); } };
}

/** All examples of a topic live in one card, one at a time. */
function example(host, all) {
  const open = (i) => {
    host.innerHTML = `<div class="row"><h2 class="grow">Worked example</h2>${all.length > 1 ? `<div class="row nums" role="group" aria-label="Examples">${all.map((_, k) => `<button type="button" class="btn num" aria-pressed="${k === i}" aria-label="Example ${k + 1}">${k + 1}</button>`).join('')}</div>` : ''}</div>
      <p class="quiz-q">${rich(all[i].task)}</p><ol class="solve">${all[i].steps.map((s) => `<li hidden>${rich(s)}</li>`).join('')}</ol><p><button type="button" class="btn" data-step>Show the first step</button></p>`;
    $$('.nums .btn', host).forEach((b, k) => { b.onclick = () => open(k); });
    $('[data-step]', host).onclick = (e) => { const left = $$('li[hidden]', host); left[0].hidden = false; if (left.length > 1) e.target.textContent = 'Next step'; else if (i < all.length - 1) { e.target.textContent = 'Next example'; e.target.onclick = () => open(i + 1); } else e.target.remove(); };
  };
  open(0);
}

// ---------- Explore and Practice ----------
/** Buttons over the main part of a tab for the games and models that the pair made on own pages. */
function withExtras(host, name, first, main) {
  const more = (t.extras || []).filter((x) => x.tab === first), box = parts();
  if (!more.length) return main(host);
  host.innerHTML = `<div class="row pickers extras" role="group" aria-label="${name}"><button type="button" class="btn">${name}</button>${more.map((x) => `<button type="button" class="btn">${esc(x.name)}</button>`).join('')}</div><div class="part"></div>`;
  const all = $$('.extras .btn', host), open = (i) => { all.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); const el = $('.part', host); box.open(() => { el.innerHTML = ''; return i ? inside(el, more[i - 1]) : main(el); }); };
  all.forEach((b, i) => { b.onclick = () => open(i); });
  open(0);
  return box;
}

/** A page of the pair as a part of our page: it grows with its content, so there is no second scroll bar. */
function inside(host, { url, name }) {
  host.innerHTML = `<iframe class="inside" src="${esc(url)}" title="${esc(name)}" allow="autoplay; fullscreen; clipboard-write"></iframe>`;
  const el = $('iframe', host);
  let ro = null;
  el.onload = () => {
    const win = el.contentWindow, body = win.document.body, fit = () => { el.style.height = `${Math.max(320, Math.ceil(body.getBoundingClientRect().height))}px`; };
    ro = new win.ResizeObserver(fit); ro.observe(body); fit();
    // its own links to Learn, Explore and Practice open our tabs
    win.addEventListener('hashchange', () => { const m = /\/(learn|explore|practice)$/.exec(win.location.hash); if (m) { if (m[1] === tab) tab = ''; location.hash = m[1]; route(); } });
  };
  return { destroy() { ro?.disconnect(); } };
}

const explore = (host) => withExtras(host, 'Model', 'explore', (el) => {
  if (t.models?.length) return mountModels(el, t.models);
  el.innerHTML = '<p class="muted">Move the points and the sliders.</p><div class="card ggb-card"></div>';
  const g = geogebra($('.card', el), t.graph, { space: t.graph3d, height: 560 });
  return { destroy: g.dispose };
});
const practice = (host) => withExtras(host, 'Questions', 'practice', (el) => {
  const next = section.topics[section.topics.indexOf(topic) + 1];
  return mountPractice(el, { user, topic, mount: mountQuestion, after: next ? { href: `?t=${encodeURIComponent(next.data.id)}#learn`, name: next.name } : { href: '../../index.html', name: 'All sections' } });
});

function live(host) {
  let part = null, over = false;
  host.innerHTML = '<p class="muted">Loading…</p>';
  getBoard().then((m) => { if (!over) part = m.mountLive(host, { user, topic }); }).catch((err) => { console.error(err); host.innerHTML = '<p class="error">The live board did not load. Check the internet and reload the page.</p>'; });
  return { destroy() { over = true; part?.destroy(); } };
}

// ---------- Tools ----------
function tools(host) {
  const m = materialsOf(topic.id), box = parts(), given = (re) => (t.tools || []).find((x) => re.test(x.name))?.url || '', own = (url, ...plainOnes) => (plainOnes.some((p) => url.replace(/\/(en\/?)?$/, '').endsWith(p)) ? '' : safeUrl(url));
  const pod = m.curipod || own(given(/curipod/i), 'curi.live', 'curipod.com'), ar = m.webar || own(given(/web-?ar/i), 'web-ar.studio'), lines = t.desmos?.lines || [];
  const page = (url, name) => (el) => { el.innerHTML = frame(url, name); };
  const all = [
    t.graph?.length && ['GeoGebra', 'The graph of this topic. Move the points and the sliders or write your own line on the left.', (el) => { el.innerHTML = '<div class="card ggb-card"></div>'; const g = geogebra($('.card', el), t.graph, { space: t.graph3d, height: 560, algebra: innerWidth > 760 }); return { destroy: g.dispose }; }],
    ['Pictures with dots', 'Tap a dot on the picture to read about that place.', (el) => mountPictures(el, { topic, user })],
    ['Curipod', pod ? 'The Curipod lesson for this topic.' : 'Enter the PIN from your teacher.', page(curipodUrl(pod), 'Curipod')],
    ['Web-AR.Studio', ar ? 'Allow the camera and point it at the marker.' : 'Your teacher has not added an AR project to this topic yet. This is the studio itself.', page(safeUrl(ar) || 'https://web-ar.studio/en/', 'Web-AR.Studio')],
    lines.length && ['Desmos', 'The lines of this topic are ready. Change the numbers and see what happens.', (el) => desmos(el, lines, t.desmos.view)],
    ...(t.tools || []).filter((x) => safeUrl(x.url) && !/geogebra|curipod|web-?ar|^desmos( graphing)?$/i.test(x.name)).map((x) => [x.name, x.about || '', page(safeUrl(x.url), x.name)]),
    section.sheet?.length && ['Formula sheet', 'All rules of the section on one page.', sheet],
    ...(t.extras || []).filter((x) => x.tab === 'tools').map((x) => [x.name, x.about || '', (el) => inside(el, x)])
  ].filter(Boolean);
  host.innerHTML = `<div class="row pickers" role="group" aria-label="Tools">${all.map(([name], i) => `<button type="button" class="btn" data-i="${i}">${esc(name)}</button>`).join('')}${t.wolfram ? `<a class="btn" href="https://www.wolframalpha.com/input?i=${encodeURIComponent(t.wolfram)}" target="_blank" rel="noopener">Check in Wolfram Alpha</a>` : ''}</div><p class="muted tool-about"></p><div class="tool-body"></div>${section.page ? `<p class="small muted frame-note"><a href="${esc(section.page)}" target="_blank" rel="noopener">Open the page that ${esc(section.team.join(' and '))} made</a></p>` : ''}`;
  const open = (i) => {
    $$('.pickers [data-i]', host).forEach((b) => b.setAttribute('aria-pressed', +b.dataset.i === i));
    $('.tool-about', host).textContent = all[i][1];
    const el = document.createElement('div');
    box.open(() => { $('.tool-body', host).replaceChildren(el); return all[i][2](el); });
  };
  $$('.pickers [data-i]', host).forEach((b) => { b.onclick = () => open(+b.dataset.i); });
  open(all.findIndex(([name]) => name === 'Pictures with dots'));
  return box;
}

function sheet(host) {
  host.innerHTML = `<div class="card table sheet"><table><thead><tr><th>Rule</th><th>Formula</th><th>Tip</th></tr></thead><tbody>${section.sheet.map((r) => `<tr><td><b>${rich(r.name)}</b></td><td>${formula(r.tex)}</td><td>${rich(r.tip)}</td></tr>`).join('')}</tbody></table></div><p class="row"><button type="button" class="btn">Print</button></p>`;
  $('button', host).onclick = () => print();
}
