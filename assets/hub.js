import { SECTIONS, SITE, DOMAIN } from './config.js';
import { currentUser, DEMO, list, mine, now, signIn, watch } from './store.js';
import { dueNow, dueText, homeworkOf, lastPlace, myHomework, topicUrl } from './progress.js';
import { $, esc, LOGO, topbar } from './ui.js';
import { heading } from './topic.js';
import { loadSections } from './sections.js';
import { watchGroups } from './groups.js';
import { allGroups, topicOf } from '../solids/topics.js';
import { questions } from '../solids/questions.js';

const GOOGLE = '<svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.500 0 6.700 1.200 9.200 3.600l6.900-6.900C35.900 2.400 30.500 0 24 0 14.600 0 6.500 5.400 2.600 13.200l8 6.200C12.400 13.700 17.700 9.500 24 9.500z"/><path fill="#4285F4" d="M47 24.600c0-1.600-.2-3.100-.4-4.600H24v9h12.900c-.6 3-2.200 5.500-4.800 7.200l7.700 6C44.400 38 47 31.900 47 24.600z"/><path fill="#FBBC05" d="M10.500 28.600a14.500 14.500 0 0 1 0-9.200l-8-6.200a24 24 0 0 0 0 21.600z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z"/></svg>';
const AREAS = { Geometry: ['cube', 'teal'], Algebra: ['power', 'sky'], Calculus: ['curve', 'lilac'], Statistics: ['chart', 'pink'] };
let asked = false; // the sections are loaded once for Repeat
const app = $('#app');
const user = currentUser();
if (!user) showSignIn(); else showHub();

function showSignIn() {
  app.innerHTML = `<main class="enter">
    <svg viewBox="0 0 330 420" aria-hidden="true"><circle cx="40" cy="70" r="70" fill="#92d9e2"/><rect y="140" width="180" height="140" fill="#f3d8e0"/><rect y="280" width="110" height="140" fill="#c0dffd"/><path d="M250 140A70 70 0 1 0 320 210H250Z" fill="#c0dffd"/></svg>
    <svg viewBox="0 0 330 420" aria-hidden="true"><path d="M20 280 160 60V280Z" fill="#f3d8e0"/><rect x="160" width="170" height="140" fill="#92d9e2"/><circle cx="250" cy="260" r="120" fill="#c0dffd"/></svg>
    <div class="enter-box"><div class="logo">${LOGO}<span>${SITE}</span></div>
    <form class="card" novalidate>
      <h1>Sign in to ${SITE}</h1>
      ${DEMO ? `<label class="field"><span>College email</span><input type="email" id="email" autocomplete="username" placeholder="name@${DOMAIN}" aria-describedby="err"></label>
      <p class="error" id="err" role="alert"></p>
      <button class="btn main">Continue</button>
      <p class="muted small" style="margin-top:10px">Demo version: no password check, data stays in this browser.</p>
      <div class="row"><button class="btn grow" type="button" data-mail="student@${DOMAIN}">Demo student</button><button class="btn grow" type="button" data-mail="teacher@${DOMAIN}">Demo teacher</button></div>`
      : `<p class="muted">Use your college account. It ends with @${DOMAIN}.</p><button class="btn google">${GOOGLE} Sign in with Google</button><p class="error" id="err" role="alert"></p>`}
    </form></div></main>`;
  const go = async (email) => {
    const button = $('form button');
    button.disabled = true;
    const res = await signIn(email);
    button.disabled = false;
    if (!res.user) { $('#err').textContent = res.error; $('#email')?.focus(); return; }
    location.href = res.user.role === 'teacher' ? 'teacher.html' : 'index.html';
  };
  $('form').onsubmit = (e) => { e.preventDefault(); $('#err').textContent = ''; go($('#email')?.value); };
  if ($('#email')) $('#email').oninput = () => { $('#err').textContent = ''; };
  app.querySelectorAll('[data-mail]').forEach((b) => { b.onclick = () => go(b.dataset.mail); });
}

function showHub() {
  topbar(user, '');
  app.innerHTML = `<main class="wrap"><div id="mine"></div><div class="hub-head"><h1>Choose a topic</h1><input type="search" placeholder="Find a topic, for example cone" aria-label="Find a topic"></div><div id="out"></div></main>`;
  const draw = (q = '') => {
    const hit = SECTIONS.filter((s) => `${s.title} ${s.about} ${s.area}`.toLowerCase().includes(q.trim().toLowerCase()));
    const topics = found(q);
    $('#out').innerHTML = (topics.length ? `${heading('find', 'sky', 'Topics')}<div class="card found">${topics.map(({ t, part, why }) => `<a class="map-row" href="${topicUrl(t.id)}"><span class="grow"><b>${esc(t.name)}</b>${why ? `<span class="muted"> ${esc(why)}</span>` : ''}</span><span class="small muted">${esc(part)}</span></a>`).join('')}</div>` : '') + ([...new Set(hit.map((s) => s.area))].map((area) => `${heading(...(AREAS[area] || ['book', 'sky']), area)}<div class="sections">${hit.filter((s) => s.area === area).map(card).join('')}</div>`).join('') || (topics.length ? '' : '<p class="muted">Nothing found. Try another word.</p>'));
  };
  const field = $('input[type=search]');
  field.oninput = () => draw(field.value);
  field.onfocus = () => loadSections().then(() => { if (field.value) draw(field.value); }); // the topics of the other sections
  draw();
  strip();
  watch('homework', strip);
  if (user.role !== 'teacher') watchGroups(strip);
}

/** Topics by their name, a formula, a key word or an animation: the best ones first. */
function found(raw) {
  const q = raw.trim().toLowerCase();
  if (q.length < 2) return [];
  const has = (s) => String(s).toLowerCase().includes(q), parts = q.split(/\s+/);
  const every = (t) => { const text = [t.name, t.intro, ...t.formulas.map((f) => f[0]), ...t.terms.map((x) => x[0]), ...t.shorts.map((s) => s.title)].join(' ').toLowerCase(); return parts.every((w) => text.includes(w)); };
  return allGroups().flatMap(([part, all]) => all.map((t) => {
    const formula = t.formulas.find((f) => has(f[0])), term = t.terms.find((x) => has(x[0])), short = t.shorts.find((s) => has(s.title));
    const rank = t.name.toLowerCase().startsWith(q) ? 0 : has(t.name) ? 1 : formula ? 2 : term ? 3 : short ? 4 : has(t.intro) ? 5 : every(t) ? 6 : 9;
    return { t, part, rank, why: rank === 2 ? `Formula: ${formula[0]}` : rank === 3 ? `Key word: ${term[0]}` : rank === 4 ? `Animation: ${short.title}` : '' };
  })).filter((x) => x.rank < 9).sort((a, b) => a.rank - b.rank).slice(0, 8);
}

/** One line over the topics: go on, repeat, homework. */

function strip() {
  const rec = mine(), all = dueNow(rec), known = (d) => topicOf(d.i).id === d.i, due = all.filter((d) => known(d) && questions(d.i).some((q) => q.id === d.id && q.on)).length, home = myHomework().filter((h) => !homeworkOf(h).end && now() - h.due < 7 * 864e5).sort((a, b) => a.due - b.due);
  if (user.role === 'teacher' && !rec.last) return;
  if (!asked && !all.every(known)) { asked = true; loadSections().then(strip); } // questions of the other sections
  const last = lastPlace(rec);
  if (user.role === 'teacher' && last) last.learned = false; // My progress is for students
  $('#mine').innerHTML = `<div class="strip">${last ? `<p class="grow last-topic"><span class="muted small">${last.learned ? 'You have learned' : 'Your last topic'}</span><b>${esc(last.name)}</b></p><a class="btn main" href="${last.learned ? 'my.html' : last.url}">${last.learned ? 'Next topic' : 'Continue'}</a>` : `<p class="grow">New here? A short test shows where to start.</p><a class="btn main" href="my.html#start">Start the test</a>`}
    ${due ? `<a class="btn" href="my.html#repeat">Repeat ${due} ${due === 1 ? 'question' : 'questions'}</a>` : ''}${home.slice(0, 2).map((h) => `<a class="btn" href="my.html#homework=${encodeURIComponent(h.id)}">Homework: ${esc(h.title)}, ${now() > h.due ? 'late' : `before ${dueText(h.due)}`}</a>`).join('')}</div>`;
}

function card(s) {
  const inner = `<div><h3>${esc(s.title)}</h3><p class="small muted">${esc(s.about)}</p><p class="small muted">${s.topics} topics by ${esc(s.team)}</p>${s.url ? '' : '<p><span class="tag">Coming soon</span></p>'}</div>${art(s.art)}`;
  return s.url ? `<a class="card sec" href="${esc(s.url)}">${inner}</a>` : `<article class="card sec">${inner}</article>`;
}

function art(name) {
  const B = '#1f61ec', N = '#0c4c6e', L = 'fill="none" stroke="#1f61ec" stroke-width="4" stroke-linecap="round"', AX = '<path d="M80 125H220M100 25V135" stroke="#0c4c6e" stroke-width="2" fill="none"/>';
  const [bg, draw] = {
    solids: ['#92d9e2', `<path d="M62 50v60c0 7 14 12 31 12s31-5 31-12V50" fill="${B}"/><ellipse cx="93" cy="50" rx="31" ry="12" fill="#c0dffd"/><path d="M178 28 142 110c0 7 16 12 36 12s36-5 36-12z" fill="#fff"/><circle cx="244" cy="98" r="24" fill="${N}"/>`],
    vectors: ['#c0dffd', `<path d="M60 110 130 50h130l-70 60z" fill="#fff"/><path d="M130 95 215 35M215 35l-17 3M215 35l-7 15" ${L}/>`],
    functions: ['#f3d8e0', `${AX}<path d="M95 40Q150 200 210 40" ${L}/>`],
    trig: ['#c9c1f5', `<path d="M50 80q25-75 50 0t50 0 50 0 50 0" ${L}/><path d="M45 80H255" stroke="${N}" stroke-width="2"/>`],
    roots: ['#92d9e2', `<path d="M95 85h14l14 32 22-76h65" ${L}/><path d="M160 65l32 42M192 65l-32 42" stroke="${N}" stroke-width="4" stroke-linecap="round"/>`],
    exp: ['#c0dffd', `${AX}<path d="M85 118Q175 115 205 30" ${L}/>`],
    log: ['#f3d8e0', `${AX}<path d="M106 130Q112 60 215 45" ${L}/>`],
    limits: ['#c9c1f5', `${AX}<path d="M100 50H220" stroke="${N}" stroke-width="2" stroke-dasharray="6 6"/><path d="M106 125Q118 58 215 54" ${L}/>`],
    derivatives: ['#92d9e2', `${AX}<path d="M95 60Q150 170 215 45" ${L}/><path d="M130 122 225 72" stroke="${N}" stroke-width="3"/><circle cx="178" cy="97" r="6" fill="#fff" stroke="${N}" stroke-width="3"/>`],
    integrals: ['#c0dffd', `<path d="M120 125V72Q155 25 200 62V125Z" fill="#fff"/>${AX}<path d="M100 100Q150 0 215 75" ${L}/>`],
    probability: ['#c9c1f5', `<rect x="85" y="45" width="60" height="60" rx="9" fill="#fff"/><rect x="160" y="45" width="60" height="60" rx="9" fill="${B}"/><g fill="${N}"><circle cx="102" cy="62" r="5"/><circle cx="115" cy="75" r="5"/><circle cx="128" cy="88" r="5"/></g><g fill="#fff"><circle cx="177" cy="62" r="5"/><circle cx="203" cy="62" r="5"/><circle cx="177" cy="88" r="5"/><circle cx="203" cy="88" r="5"/></g>`]
  }[name];
  return `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="300" height="150" fill="${bg}"/>${draw}</svg>`;
}
