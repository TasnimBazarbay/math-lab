// The page of one pair. Everything it shows comes from section.json in the folder of the pair.
import { $, $$, esc, icon, safeUrl, topbar, youtubeId } from './ui.js';
import { get, put, requireUser, uid, watch } from './store.js';

const KATEX = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/';
const user = requireUser('../../');
const here = location.pathname.split('/').filter(Boolean).filter((p) => p !== 'index.html').pop();
let data, topic, api = null, turn = 0;

if (user) start();

async function start() {
  try { data = await (await fetch('section.json', { cache: 'no-cache' })).json(); } catch (err) {
    console.error(err);
    document.body.innerHTML = `<p style="padding:40px;font:18px sans-serif">section.json has a mistake: ${esc(err.message)}. Run <b>node tools/check.mjs</b> to find it.</p>`;
    return;
  }
  topbar(user, '../../', data.title);
  topic = data.topics.find((t) => t.id === new URLSearchParams(location.search).get('t')) || data.topics.find((t) => t.ready) || data.topics[0];
  document.title = `${topic.title}: ${data.title}, Math Lab`;
  $('.side').innerHTML = `<p>${esc(data.team.join(', '))}</p>${data.topics.map((t, i) => `<a href="?t=${encodeURIComponent(t.id)}" ${t === topic ? 'aria-current="page"' : ''}><span class="num">${i + 1}</span>${esc(t.title)}${t.ready ? '' : '<small>Soon</small>'}</a>`).join('')}`;
  $('h1').textContent = topic.title;
  addEventListener('hashchange', show);
  watch('activity', live); live();
  await maths();
  show();
}

function live() {
  const a = get('activity', 'current'), bar = $('#live-bar');
  bar.hidden = !a?.open;
  if (a?.open) bar.innerHTML = `${icon('live')}<span class="grow">Your teacher has started a live task</span><a class="btn" href="../../solids/#live">Join</a>`;
}

// ---------- text with formulas: $x^2$ ----------
let katex = null;
async function maths() {
  const css = document.createElement('link');
  Object.assign(css, { rel: 'stylesheet', href: `${KATEX}katex.min.css` });
  const styled = new Promise((ok) => { css.onload = css.onerror = ok; });
  document.head.append(css);
  try { katex = (await import(KATEX + 'katex.mjs')).default; } catch (err) { console.error(err); }
  await styled;
}
const formula = (t, big) => (katex ? katex.renderToString(t, { throwOnError: false, displayMode: big }) : esc(t));
const rich = (s) => String(s ?? '').split(/\$([^$]+)\$/).map((part, i) => (i % 2 ? formula(part) : esc(part))).join('');
const picture = (p) => `<figure class="card pic"><img src="${esc(p.file)}" alt="${esc(p.caption || '')}" loading="lazy"><figcaption class="small muted">${rich(p.caption)}</figcaption></figure>`;

// ---------- pages ----------
function show() {
  const parts = [['learn', 'Learn', 'book', true], ['graph', 'Explore', 'cube', topic.graph?.length], ['practice', 'Practice', 'target', topic.questions?.length], ['tools', 'Tools', 'link', topic.tools?.length]].filter((p) => p[3]);
  const now = parts.find(([id]) => id === location.hash.slice(1))?.[0] || 'learn';
  turn++; api = null;
  $('.tabs').innerHTML = parts.map(([id, name, ic]) => `<button type="button" role="tab" class="tab" aria-selected="${id === now}" data-t="${id}">${icon(ic)}${name}</button>`).join('');
  $$('.tab').forEach((b) => { b.onclick = () => { location.hash = b.dataset.t; }; });
  const host = $('#view');
  host.innerHTML = '';
  ({ learn, graph: explore, practice, tools })[now](host);
}

function learn(host) {
  const t = topic, list = (x) => x || [];
  if (!t.ready && !t.intro) { host.innerHTML = `<div class="card stack"><h2>This topic is not ready yet</h2><p class="muted">${esc(data.team.join(' and '))} are working on it.</p></div>`; return; }
  host.innerHTML = `<div class="stack"><p class="lead">${rich(t.intro)}</p>
    ${list(t.pictures).length ? `<div class="videos">${t.pictures.map(picture).join('')}</div>` : ''}
    ${list(t.formulas).length ? `<div class="formulas">${t.formulas.map((f) => `<div class="card formula"><span class="muted">${rich(f.name)}</span><div>${formula(f.tex, true)}</div></div>`).join('')}</div>` : ''}
    <div class="two">${list(t.terms).length ? `<section class="card stack"><h2>Key words</h2><dl class="terms">${t.terms.map((x) => `<div><dt>${rich(x.word)}</dt><dd>${rich(x.text)}</dd></div>`).join('')}</dl></section>` : ''}
    ${list(t.examples).map((x) => `<section class="card stack"><h2>Worked example</h2><p class="quiz-q">${rich(x.task)}</p><ol class="solve">${x.steps.map((s) => `<li hidden>${rich(s)}</li>`).join('')}</ol><p><button type="button" class="btn" data-step>Show the first step</button></p></section>`).join('')}</div>
    ${list(t.videos).length ? `<h2>Videos</h2><div class="videos">${t.videos.map((v) => `<figure class="card video"><iframe src="https://www.youtube-nocookie.com/embed/${youtubeId(v.url)}" title="${esc(v.title)}" loading="lazy" allow="encrypted-media; fullscreen"></iframe><figcaption>${esc(v.title)}</figcaption></figure>`).join('')}</div>` : ''}
    ${list(t.questions).length ? '<p><a class="btn main" href="#practice">Try the questions</a></p>' : ''}</div>`;
  // A long formula gets a card of two columns, so that nobody has to scroll it.
  if (host.offsetHeight) /* the layout starts the loading of the fonts */ document.fonts.ready.then(() => $$('.formula', host).forEach((c) => { const m = c.lastElementChild; c.classList.toggle('wide', m.scrollWidth > m.clientWidth + 1); }));
  $$('[data-step]', host).forEach((b) => {
    b.onclick = () => { const left = $$('li[hidden]', b.closest('section')); left[0].hidden = false; if (left.length === 1) b.remove(); else b.textContent = 'Next step'; };
  });
}

function explore(host) {
  host.innerHTML = '<p class="muted">Move the points and the sliders.</p><div class="card ggb-card"></div>';
  geogebra($('.card', host), topic.graph, topic.graph3d, 560);
}

function tools(host) {
  const open = (i) => {
    const t = topic.tools[i], url = esc(safeUrl(t.url));
    $$('.pickers .btn', host).forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    $('.tool', host).innerHTML = `<div class="frame"><iframe src="${url}" title="${esc(t.name)}" allow="camera; microphone; gyroscope; accelerometer; xr-spatial-tracking; autoplay; fullscreen"></iframe></div><p class="small muted frame-note">If the window stays empty, <a href="${url}" target="_blank" rel="noopener">open it in a new tab</a>.</p>`;
  };
  host.innerHTML = `<div class="row pickers">${topic.tools.map((t) => `<button type="button" class="btn">${esc(t.name)}</button>`).join('')}</div><div class="tool"></div>`;
  $$('.pickers .btn', host).forEach((b, i) => { b.onclick = () => open(i); });
  open(0);
}

// ---------- questions ----------
/** Reads 0.5, 0,5, 1/2 and -3. */
const number = (s) => { const m = String(s).trim().replace(',', '.').replace('−', '-').match(/^(-?\d+(?:\.\d+)?)(?:\s*\/\s*(\d+(?:\.\d+)?))?$/); return m ? +m[1] / (m[2] ? +m[2] : 1) : null; };

function practice(host) {
  let i = 0;
  const open = () => {
    const q = topic.questions[i], my = ++turn;
    host.innerHTML = `<div class="q-nav">${topic.questions.map((_, k) => `<button type="button" class="btn num" aria-pressed="${k === i}" aria-label="Question ${k + 1}">${k + 1}</button>`).join('')}</div>
      <div class="quiz card ${q.graph || q.picture ? '' : 'plain'}">${q.graph ? '<div class="quiz-see"><div class="ggb-card"></div></div>' : q.picture ? `<div class="quiz-see"><img src="${esc(q.picture)}" alt=""></div>` : ''}
      <div class="quiz-ask"><p class="quiz-q">${rich(q.text)}</p><form class="${q.options ? 'stack' : 'row'}">${q.options ? `<div class="pick">${q.options.map((o, k) => `<label class="opt"><input type="radio" name="o" value="${k}"> <span>${rich(o)}</span></label>`).join('')}</div>` : `<input type="text" autocomplete="off" aria-label="Your answer"><span class="unit">${rich(q.unit)}</span>`}<button class="btn main">Check</button></form><div class="fb" role="status"></div></div></div>`;
    $$('.q-nav button', host).forEach((b, k) => { b.onclick = () => { i = k; open(); }; });
    api = null;
    if (q.graph) geogebra($('.ggb-card', host), q.graph, q.graph3d, 400);
    const fb = $('.fb', host), next = i < topic.questions.length - 1 ? '<button type="button" class="btn main" data-next>Next question</button>' : '';
    const wire = () => $('[data-next]', fb)?.addEventListener('click', () => { i++; open(); });
    $('form', host).onsubmit = (e) => {
      e.preventDefault();
      const picked = $('input:checked', host), value = q.options ? (picked ? +picked.value : null) : number($('form input', host).value);
      if (value === null) { fb.innerHTML = `<p class="error">${q.options ? 'Choose one answer.' : 'Enter a number, for example 2.5 or 1/2.'}</p>`; return; }
      const ok = q.options ? value === q.answer : Math.abs(value - q.answer) <= 0.005 * Math.max(1, Math.abs(q.answer));
      const say = (v) => (q.options ? q.options[v] : `${v}${q.unit ? ' ' + q.unit : ''}`);
      put('answers', { id: uid(), owner: user.id, at: Date.now(), email: user.email, name: user.name, qid: `${here}/${topic.id}/${i + 1}`, topic: `${here}/${topic.id}`, topicName: `${data.title}: ${topic.title}`.slice(0, 200), text: String(q.text).slice(0, 800), kind: 'section', given: say(value).slice(0, 100), right: say(q.answer), ok, mistake: ok ? '' : 'Wrong answer', live: '' });
      if (ok) { fb.innerHTML = `<p><span class="tag good">Correct</span></p><div class="row">${next}</div>`; wire(); return; }
      fb.innerHTML = `<p><span class="tag bad">Not yet</span></p><div class="steps"><i></i><p class="step-say"></p></div><div class="row"><button type="button" class="btn" data-replay>Replay</button>${next}</div>`;
      wire();
      const play = (k, run) => {
        if (run !== turn || !fb.isConnected) return;
        const s = q.explain[k];
        $('.steps i', fb).textContent = `${k + 1} of ${q.explain.length}`;
        $('.step-say', fb).innerHTML = rich(s.say);
        (s.graph || []).forEach((c) => api?.evalCommand(c));
        if (k < q.explain.length - 1) setTimeout(play, Math.max(3000, 1400 + s.say.length * 55), k + 1, run);
      };
      $('[data-replay]', fb).onclick = () => play(0, ++turn);
      play(0, ++turn);
    };
    return my;
  };
  open();
}

// ---------- GeoGebra ----------
let script = null, count = 0;
function geogebra(box, commands, flat3d, height) {
  const id = `ggb-${++count}`, my = turn;
  box.innerHTML = `<p class="muted" style="padding:16px">Loading GeoGebra…</p><div id="${id}"></div>`;
  script ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://www.geogebra.org/apps/deployggb.js'; s.onload = ok; s.onerror = () => { script = null; no(); }; document.head.append(s); });
  script.then(() => {
    if (!box.isConnected) return;
    // 'classic' and not 'graphing': the graphing app silently refuses Segment, Circle and Polygon.
    new window.GGBApplet({ appName: flat3d ? '3d' : 'classic', width: box.clientWidth, height, showToolBar: false, showAlgebraInput: false, showMenuBar: false, showResetIcon: true, language: 'en',
      appletOnLoad(a) { if (!box.isConnected) return; $('p', box)?.remove(); api = a; a.setPerspective(flat3d ? 'T' : 'G'); commands.forEach((c) => a.evalCommand(c)); } }, true).inject(id);
  }, () => { box.innerHTML = '<p class="error">GeoGebra did not load. Check the internet and try again.</p>'; });
}
