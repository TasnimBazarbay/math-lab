import { SITE } from './config.js';
import { signOut } from './store.js';

export const $ = (sel, el = document) => el.querySelector(sel);
export const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Accepts only web addresses, so a saved link can never run a script. */
export function safeUrl(raw) {
  try {
    const u = new URL(String(raw).trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch { return ''; }
}

/** Text with formulas for a table: "Find $\frac{1}{2}x^2$" becomes "Find 1/2x²". */
const SIGNS = { cdot: '·', times: '×', pi: 'π', infty: '∞', le: '≤', ge: '≥', ne: '≠', int: '∫', cup: '∪', cap: '∩', to: '→', approx: '≈', Rightarrow: '⇒', pm: '±', mid: '|', sum: 'Σ', geq: '≥', leq: '≤', neq: '≠', alpha: 'α', sigma: 'σ', lim: 'lim ' };
const UP = '0123456789+-nx', SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿˣ', DOWN = '0123456789+-n', SUB = '₀₁₂₃₄₅₆₇₈₉₊₋ₙ';
const small = (t, from, into, mark) => ([...t].every((c) => from.includes(c)) ? [...t].map((c) => [...into][from.indexOf(c)]).join('') : `${mark}${t.length > 1 ? `(${t})` : t}`);
const whole = (t) => (/^[\wπ.]+$/.test(t) ? t : `(${t})`);
export const plain = (s) => String(s ?? '').replace(/\$([^$]+)\$/g, (_, tex) => {
  let t = tex.replace(/\\(left|right|big|Big|displaystyle)(?![a-zA-Z])/g, '').replace(/\\[,;:! ]|\\q?quad/g, ' '), old;
  do {
    old = t;
    t = t.replace(/\\[dt]?frac(?:\{([^{}]*)\}\{([^{}]*)\}|\s*(\w)\s*(\w))/g, (m, a, b, c, d) => `${whole(a ?? c)}/${whole(b ?? d)}`)
      .replace(/\\binom(?:\{([^{}]*)\}\{([^{}]*)\}|\s*(\w)\s*(\w))/g, (m, a, b, c, d) => `C(${a ?? c}, ${b ?? d})`)
      .replace(/\\sqrt\{([^{}]*)\}/g, (m, a) => `√${whole(a)}`).replace(/\\(?:text|mathrm|mathbb)\{([^{}]*)\}/g, '$1')
      .replace(/\^(?:\{([^{}\\]*)\}|(\w))/g, (m, a, b) => small(a ?? b, UP, SUP, '^')).replace(/_(?:\{([^{}\\]*)\}|(\w))/g, (m, a, b) => small(a ?? b, DOWN, SUB, '_'));
    t = t.replace(/\\([a-zA-Z]+)/g, (m, w) => SIGNS[w] || (/^([dt]?frac|binom|sqrt|text|mathrm|mathbb)$/.test(w) ? m : w));
  } while (t !== old);
  t = t.replace(/lim\s*_(\([^()]*\)|\S)\s*(?=(\S)?)/g, (m, where, next) => `lim${where}${next ? ' ' : ''}`); // "lim(x→2) (x²+1)"
  return t.replace(/[{}\\]/g, '').replace(/\s+/g, ' ').trim();
});

export function youtubeId(raw) {
  const m = String(raw || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  return m ? m[1] : /^[\w-]{11}$/.test(raw || '') ? raw : '';
}

export const LOGO = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#1f61ec"/><g fill="none" stroke="#fff" stroke-width="2.4"><ellipse cx="20" cy="12.5" rx="8" ry="3.2"/><path d="M12 12.5v15c0 1.8 3.6 3.2 8 3.2s8-1.4 8-3.2v-15"/></g></svg>`;

const PATHS = {
  book: '<path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>',
  cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/>',
  pen: '<path d="m4 20 1-4L16.5 4.5l3 3L8 19z"/>',
  live: '<circle cx="12" cy="12" r="2.5"/><path d="M7 7a7 7 0 0 0 0 10M17 7a7 7 0 0 1 0 10"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.500 2"/>', flag: '<path d="M5 21V4M5 5h13l-3 4 3 4H5"/>', people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0M16 5.200a3.200 3.200 0 0 1 0 5.800M17.500 14.300A6 6 0 0 1 21 20"/>', repeat: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>',
  chart: '<path d="M4 20V4M4 20h16M9 16v-5M13 16V8M17 16v-3"/>',
  cloud: '<path d="M7 19a4.500 4.500 0 0 1-.6-8.960A6 6 0 0 1 18 9.500a4.800 4.800 0 0 1-.5 9.500zM9 13h6M10.500 16h3"/>',
  ask: '<path d="M4 5h16v11h-8l-4 4v-4H4z"/><path d="M10 8.700a2 2 0 1 1 2.800 1.800c-.6.3-.8.6-.8 1.200M12 13.600v.1"/>',
  chat: '<path d="M4 5h16v11h-8l-4 4v-4H4zM8 9h8M8 12h5"/>',
  help: '<circle cx="12" cy="12" r="8.500"/><path d="M9.600 9.600a2.400 2.400 0 1 1 3.400 2.200c-.8.4-1 .8-1 1.500M12 16.300v.1"/>',
  lines: '<path d="M4 6h16M4 11h16M4 16h9"/>', power: '<path d="m4 10 7 9M11 10l-7 9M14.500 6.500a2 2 0 1 1 3.700 1.100c-.7 1.200-3.700 2.400-3.700 3.900h4.500"/>', curve: '<path d="M4 20V4M4 20h16M7 17c5 0 5-11 12-11"/>',
  down: '<path d="m6 9 6 6 6-6"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', low: '<path d="M12 5v14M6 13l6 6 6-6"/>', left: '<path d="M19 12H5M11 6l-6 6 6 6"/>', bin: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  out: '<path d="M13 5h6v6M19 5l-9 9M10 6H5v13h13v-5"/>',
  image: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m5 18 5-5 3 3 3-3 4 4"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
  next: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  find: '<circle cx="10.500" cy="10.500" r="6"/><path d="m15 15 5 5M10.500 8v3M10.500 13.300v.1"/>',
  play: '<path d="M8 5v14l11-7z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14"/>',
  sound: '<path d="M4 10v4h3l5 4V6L7 10zM16 9a4 4 0 0 1 0 6"/>',
  spark: '<path d="M11 4c.7 5 2.500 6.800 7.500 7.500-5 .7-6.800 2.500-7.500 7.500-.7-5-2.500-6.800-7.500-7.500C8.500 10.800 10.300 9 11 4zM19 3v4M17 5h4M19 17v3"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  heart: '<path d="M12 20S4 15 4 9.5A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 15 12 20 12 20z"/>',
  text: '<path d="M5 6h14M12 6v13"/>', erase: '<path d="m8 19-4-4 9-9 6 6-7 7zM8 19h12"/>', undo: '<path d="M9 7 4 12l5 5M4 12h10a5 5 0 0 1 0 10"/>'
};
/** Scrolls to a part only when it is not on the screen. */
export function reveal(el, block = 'nearest', space = 0) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  if (r.top >= 60 && r.bottom + space <= innerHeight) return;
  el.scrollIntoView({ block: r.height > innerHeight - 60 ? 'start' : block, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
export const icon = (n) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[n]}</svg>`;

/** The bin asks once: the first press turns it into "Remove?", the second one removes. */
export function askBin(b, done) {
  if (b.dataset.sure) { done(); return; }
  const was = b.innerHTML;
  b.dataset.sure = 1; b.classList.add('sure'); b.textContent = 'Remove?';
  b.onblur = () => { delete b.dataset.sure; b.classList.remove('sure'); b.innerHTML = was; };
}

/** The menu at the bottom of a phone, see assets/phone.css. */
function dock(user, root, crumb) {
  const el = document.createElement('nav'), mine = crumb === 'My progress', link = (href, ic, name, on) => `<a href="${root}${href}"${on ? ' aria-current="page"' : ''}>${icon(ic)}${name}</a>`;
  el.className = 'dock'; el.setAttribute('aria-label', 'Main menu');
  el.innerHTML = `${link('index.html', 'book', 'Topics', !mine)}${user.role === 'teacher' ? link('teacher.html', 'people', 'Teacher page') : link('my.html', 'chart', 'My progress', mine)}<button type="button" class="help-open">${icon('help')}Help</button>`;
  return el;
}

export function topbar(user, root, crumb = '') {
  const el = document.createElement('header');
  el.className = 'bar';
  el.innerHTML = `<a class="logo" href="${root}index.html" aria-label="${SITE}, all sections">${LOGO}<span>${SITE}</span></a><span class="crumb">${esc(crumb)}</span>
    <div class="who">${crumb === 'My progress' || user.role === 'teacher' ? '' : `<a class="btn quiet" href="${root}my.html">My progress</a>`}${user.role === 'teacher' && crumb !== 'Teacher page' ? `<a class="btn quiet" href="${root}teacher.html">Teacher page</a>` : ''}
    <span class="name">${esc(user.name)}</span><button class="btn quiet help-open" type="button" aria-label="Help">${icon('help')}<span>Help</span></button><button class="btn sign-out" type="button">Sign out</button><button class="me-open" type="button" aria-label="Account"><span>${esc([...String(user.name || '?').trim()][0].toUpperCase())}</span></button></div>`;
  const out = async () => { for (const k of Object.keys(sessionStorage)) if (k.startsWith('mathlab:chat:')) sessionStorage.removeItem(k); await signOut(); location.href = root + 'index.html'; };
  $('.sign-out', el).onclick = out;
  $('.me-open', el).onclick = () => { // on a phone
    const box = document.createElement('dialog');
    box.className = 'edit'; box.setAttribute('aria-label', 'Account');
    box.innerHTML = `<div class="stack"><div><b>${esc(user.name)}</b><p class="small muted">${esc(user.email)}</p></div><p class="row"><button type="button" class="btn" data-a="out">Sign out</button><button type="button" class="btn main" data-a="close">Close</button></p></div>`;
    $('[data-a=out]', box).onclick = out; $('[data-a=close]', box).onclick = () => box.close();
    box.onclick = (e) => { if (e.target === box) box.close(); }; box.onclose = () => box.remove();
    document.body.append(box); box.showModal();
  };
  document.body.prepend(el);
  if (crumb !== 'Teacher page') document.body.append(dock(user, root, crumb)); // the teacher page has its own menu there
  import('./tour.js').then((m) => m.mountHelp([...document.querySelectorAll('.help-open')], user)).catch((err) => console.error(err));
  if (user.role !== 'teacher') import('./live-bar.js').then((m) => m.mountLiveBar(el, root)).catch((err) => console.error(err));
  return el;
}
