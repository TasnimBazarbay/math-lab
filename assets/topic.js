// The page around one topic, the same for every section: the list of topics, the tabs, and "what is next".
import { $, $$, esc, icon, topbar } from './ui.js';
import { mine } from './store.js';
import { doneOf, visit } from './progress.js';

/** A small ring: how far the goal is. A tick means that the goal is reached. */
export function ring({ r, n }) {
  const part = n ? r / n : 0, full = part >= 1;
  return `<svg class="ring${full ? ' full' : ''}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/>${full ? '<path d="m7.500 12.300 3 3 6-6.300"/>' : part ? `<circle class="on" cx="12" cy="12" r="9" pathLength="100" stroke-dasharray="${Math.round(part * 100)} 100"/>` : ''}</svg>`;
}

/** One block of the picture in the banner: its top, two sides and the thin layers on them. */
function block(x, y, w, h, [top, left, right]) {
  const d = w / 2, at = (...p) => p.map(([a, b]) => `${x + a},${y + b}`).join(' ');
  const layers = Array.from({ length: Math.floor(h / 9) }, (_, i) => `<polyline points="${at([-w, 9 * (i + 1)], [0, d + 9 * (i + 1)], [w, 9 * (i + 1)])}"/>`).join('');
  return `<polygon fill="${left}" points="${at([-w, 0], [0, d], [0, d + h], [-w, h])}"/><polygon fill="${right}" points="${at([w, 0], [0, d], [0, d + h], [w, h])}"/><g fill="none" stroke="#fff" stroke-opacity=".28">${layers}</g><polygon fill="${top}" points="${at([-w, 0], [0, -d], [w, 0], [0, d])}"/>`;
}
const BLOCKS = `<svg class="blocks" viewBox="0 0 230 110" aria-hidden="true">${block(115, 28, 38, 90, ['#8fd3e4', '#5b8fd6', '#7fa9e6'])}${block(56, 58, 38, 90, ['#b3a6f0', '#7a72d8', '#9a90e6'])}${block(174, 58, 38, 90, ['#c0dffd', '#6f9fe6', '#93bbf0'])}${block(115, 88, 38, 60, ['#f3d8e0', '#c79fce', '#dcb9d6'])}</svg>`;

/** The big link at the end of a tab. */
export const onward = (href, small, big) => `<a class="onward" href="${href}">${BLOCKS}<span class="grow"><small>${esc(small)}</small><b>${esc(big)}</b></span><span class="onward-go">${icon('next')}</span></a>`;

/** A heading with its icon in a pastel circle. */
/** A round sign with the first letters of a name. The same name always has the same colour. */
export const face = (name, big = false) => `<span class="face ${['sky', 'lilac', 'teal', 'pink'][[...String(name)].reduce((x, c) => x + c.charCodeAt(0), 0) % 4]}${big ? ' big' : ''}" aria-hidden="true">${esc(String(name).split(/\s+/).filter((w) => /^\p{L}/u.test(w)).slice(0, 2).map((w) => [...w][0] || '').join('').toUpperCase())}</span>`;
/** An empty list: a sign and one line that says what comes here. */
export const nothing = (ic, tone, text) => `<div class="nothing"><span class="sec-ic ${tone}">${icon(ic)}</span><p>${esc(text)}</p></div>`;
export const back = (text) => `<p class="back"><button type="button" class="btn soft" data-a="back">${icon('left')} ${esc(text)}</button></p>`;
export const heading = (ic, tone, text, more = '') => `<div class="sec-head"><span class="sec-ic ${tone}">${icon(ic)}</span><h2 class="grow">${esc(text)}</h2>${more}</div>`;

/**
 * @param groups [[title, [{ id, name, url, soon }]]]: the list on the left
 * @param tabs [[id, name, icon, mount(host) → { destroy }]]
 */
export function mountTopic({ user, root, crumb, title, groups, topicId, tabs }) {
  let view = null, tab = '';
  const all = [...tabs, ['vibe', 'Vibe coding', 'spark', vibe]];
  const flat = groups.flatMap(([, list]) => list);

  topbar(user, root, crumb);
  document.title = `${title}: ${crumb}, Math Lab`;
  $('.page').classList.add('topic');
  $('.page').insertAdjacentHTML('afterbegin', '<header class="topic-top"><div class="topic-head"></div></header>');
  $('.topic-head').append($('h1'));
  $('.topic-top').append($('.tabs'));
  $('.topic-head').insertAdjacentHTML('beforeend', '<p class="topic-done" role="status"></p>');
  $('h1').textContent = title;
  $('.topic-top').insertAdjacentHTML('afterbegin', '<label class="topic-pick"><span>Topic</span><select></select></label>');
  $('.topic-pick select').onchange = (e) => { location.href = e.target.value; };
  $('.tabs').setAttribute('aria-label', title);
  $('.tabs').innerHTML = all.map(([id, name, ic]) => `<button type="button" role="tab" id="tab-${id}" aria-controls="view" class="tab" data-t="${id}">${icon(ic)}${name}</button>`).join('');
  $$('.tab').forEach((b) => {
    b.onclick = () => { location.hash = b.dataset.t; };
    b.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key], list = $$('.tab:not([hidden])'); if (d) { const t = list[(list.indexOf(b) + d + list.length) % list.length]; t.focus(); t.click(); } };
  });
  side();
  addEventListener('hashchange', route);
  addEventListener('mathlab:progress', side);
  route();

  function vibe(host) {
    let part = null, gone = false;
    host.innerHTML = '<p class="muted">Loading…</p>';
    import('./vibe.js').then((m) => { if (!gone) part = m.mountVibe(host, { id: topicId, title }); }).catch((err) => { console.error(err); if (!gone) host.innerHTML = '<p class="muted">This part did not load. Check the internet and reload the page.</p>'; });
    return { destroy() { gone = true; part?.destroy(); } };
  }
  function side() {
    const learned = flat.filter((t) => { const d = doneOf(t.id); return d.n && d.r >= d.n; }).length;
    $('.side').innerHTML = `${groups.map(([name, list]) => `<p>${esc(name)}</p>${list.map((t) => { const d = doneOf(t.id); return `<a href="${t.url}" ${t.id === topicId ? 'aria-current="page"' : ''}><span class="grow">${esc(t.name)}</span>${t.soon ? '<small>Soon</small>' : `${d.r ? ring(d) : ''}<span class="sr">${d.r} right, the goal is ${d.n}</span>`}</a>`; }).join('')}`).join('')}
      <div class="side-card"><div class="side-count"><span class="grow">Topics learned</span><span class="num">${learned} / ${flat.length}</span></div><div class="meter"><i style="width:${Math.round(learned / flat.length * 100)}%"></i></div></div>`;
    $('.topic-pick select').innerHTML = groups.map(([name, list]) => `<optgroup label="${esc(name)}">${list.map((t) => { const x = doneOf(t.id); return `<option value="${esc(t.url)}"${t.id === topicId ? ' selected' : ''}${t.soon ? ' disabled' : ''}>${esc(t.name)}${t.soon ? ' (soon)' : x.n && x.r >= x.n ? ' ✓' : ''}</option>`; }).join('')}</optgroup>`).join('');
    const d = doneOf(topicId);
    $('.topic-done').innerHTML = d.n && !flat.find((t) => t.id === topicId)?.soon ? `${ring(d)}<span>${d.r >= d.n ? 'Topic learned' : d.r ? `${d.r} right, the goal is ${d.n}` : `${d.all} questions, the goal is ${d.n} right`}</span>` : '';
  }
  function route() {
    const [asked, place] = location.hash.slice(1).split('='), id = all.some(([x]) => x === asked) ? asked : { tools: 'explore', graph: 'explore' }[asked] || 'learn';
    if (id !== tab) {
      view?.destroy?.();
      tab = id;
      $$('.tab').forEach((b) => { const on = b.dataset.t === id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
      $('.tabs').scrollLeft = $(`[data-t=${id}]`).offsetLeft - $('.tabs').offsetLeft - 12; // the open tab stays in view on a phone
      const host = $('#view');
      host.setAttribute('aria-labelledby', `tab-${id}`);
      host.innerHTML = '';
      if ($('.topic-head').getBoundingClientRect().bottom < 0) scrollTo({ top: 0 });
      if (id !== 'practice' && !flat.find((t) => t.id === topicId)?.soon) visit({ id: topicId, name: title }, id); // Practice saves the question too
      view = all.find(([x]) => x === id)[3](host, place && decodeURIComponent(place));
    }
  }
  return { record: mine };
}

/**
 * Cards under the model. Each one opens a big window over the page, so the page itself never turns into a menu.
 * @param cards [{ name, about, art, url } or { …, open(host) → { destroy } }]
 */
export function mountMore(host, title, cards) {
  let part = null;
  host.innerHTML = `<div class="card more-box">${heading('pen', 'lilac', title)}<div class="more">${cards.map((c, i) => `<${c.url ? `a href="${esc(c.url)}" target="_blank" rel="noopener"` : 'button type="button"'} class="more-card" data-i="${i}"><span class="more-text"><b>${esc(c.name)}</b><span class="muted">${esc(c.about)}</span></span><span class="more-art">${c.art}</span></${c.url ? 'a' : 'button'}>`).join('')}</div></div>
    <dialog class="window"><div class="window-top"><div class="grow"><h2></h2><p class="muted"></p></div><button type="button" class="btn">Close</button></div><div class="window-body"></div></dialog>`;
  const box = $('dialog', host);
  const shut = () => { part?.destroy?.(); part = null; $('.window-body', box).innerHTML = ''; };
  $('.window-top .btn', box).onclick = () => box.close();
  box.onclick = (e) => { if (e.target === box) box.close(); };
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); box.close(); } }, true); // GeoGebra keeps the key for itself
  box.onclose = () => { if (!box.open) shut(); }; // the event is late: another card may be open already
  $$('button.more-card', host).forEach((b) => {
    b.onclick = () => {
      const c = cards[+b.dataset.i];
      shut();
      $('h2', box).textContent = c.name; $('.window-top p', box).textContent = c.help || c.about;
      box.showModal();
      part = c.open($('.window-body', box)) || null;
    };
  });
  return { destroy() { if (box.open) box.close(); shut(); } };
}

const S = 'fill="none" stroke="#0c4c6e" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"';
/** Small pictures for the cards. */
export const ART = {
  curve: `<svg viewBox="0 0 120 72"><g ${S}><path d="M30 8v54M20 54h84"/><path d="M36 50C52 50 58 16 72 16s14 24 28 26" stroke="#1f61ec" stroke-width="4"/></g><circle cx="72" cy="16" r="6" fill="#fff" stroke="#1f61ec" stroke-width="3"/></svg>`,
  cards: `<svg viewBox="0 0 120 72"><g ${S}><rect x="26" y="12" width="50" height="36" rx="5" fill="#c0dffd"/><rect x="42" y="24" width="50" height="36" rx="5" fill="#fff"/></g><path d="M54 38h26M54 47h16" stroke="#1f61ec" stroke-width="4" stroke-linecap="round"/></svg>`,
  geogebra: `<svg viewBox="0 0 120 72"><path d="M38 52 60 14l26 34z" fill="#fff"/><g ${S}><path d="M38 52 60 14l26 34z"/></g><g fill="#1f61ec" stroke="#fff" stroke-width="2"><circle cx="38" cy="52" r="6"/><circle cx="60" cy="14" r="6"/><circle cx="86" cy="48" r="6"/></g></svg>`,
  surface: `<svg viewBox="0 0 120 72"><g ${S}><path d="M22 46q19-32 38 0t38 0" stroke="#1f61ec" stroke-width="4"/><path d="M60 8v54M16 46h88" stroke-width="1.600"/></g></svg>`,
  check: `<svg viewBox="0 0 120 72"><rect x="30" y="12" width="60" height="48" rx="7" fill="#fff"/><g ${S}><rect x="30" y="12" width="60" height="48" rx="7"/><path d="M42 27h18M42 45h36"/><path d="m67 27 5 5 9-11" stroke="#0a7444" stroke-width="4"/></g></svg>`,
  desk: `<svg viewBox="0 0 120 72"><path d="M12 58h96" ${S}/><path d="m44 30 16-8 16 8v20l-16 8-16-8z" fill="#fff"/><g ${S}><path d="m44 30 16-8 16 8v20l-16 8-16-8zM44 30l16 8 16-8M60 38v20"/><path d="M26 22v-8h10M94 22v-8H84" stroke="#1f61ec" stroke-width="3.600"/></g></svg>`,
  sheet: `<svg viewBox="0 0 120 72"><rect x="36" y="8" width="48" height="56" rx="5" fill="#fff"/><g ${S}><rect x="36" y="8" width="48" height="56" rx="5"/><path d="M45 22h12M45 36h12M45 50h12M65 22h10M65 36h10M65 50h10"/></g></svg>`,
  page: `<svg viewBox="0 0 120 72"><rect x="24" y="12" width="72" height="48" rx="6" fill="#fff"/><g ${S}><rect x="24" y="12" width="72" height="48" rx="6"/><path d="M24 24h72"/></g><path d="m54 32 16 9-16 9z" fill="#1f61ec"/></svg>`
};
