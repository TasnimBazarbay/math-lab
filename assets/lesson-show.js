// What the group answered in one step of a live lesson. The teacher's big screen and the phones of the students use the same pictures.
import { $, esc, icon, plain } from './ui.js';
import { codeOf, hideReply, replies, vote, votes, watchReplies } from './lesson-data.js';
import { answerText } from '../solids/questions.js';
import { paintBoard } from '../solids/board.js';
import { rich } from './maths.js';
import { tex } from '../solids/text.js';

export const NAMES = { explain: ['Explanation', 'book', 'sky'], draw: ['Drawing', 'pen', 'lilac'], vibe: ['Vibe coding', 'spark', 'lilac'], question: ['Question', 'ask', 'teal'], poll: ['Poll', 'chart', 'sky'], cloud: ['Word cloud', 'cloud', 'pink'], text: ['Written answer', 'lines', 'lilac'], game: ['Team game', 'flag', 'pink'] };
/** Steps where everybody makes something of their own: the replies are cards on a wall, the class can vote for the best one. */
export const MADE = ['draw', 'vibe', 'text'];
export const TEAMS = [['Blue', '#1f61ec'], ['Orange', '#c25400'], ['Green', '#0a7444'], ['Purple', '#8a4bc9']];

/** A formula of a section is LaTeX between dollar signs, a formula of Solids is a short text. */
export const mathOf = (m) => (m.includes('$') ? rich(m) : tex(m));
const norm = (s) => String(s).trim().replace(/\s+/g, ' ').toLowerCase();
const count = (all) => { const m = new Map(); all.forEach(([key, name]) => { const x = m.get(key) || { key, name, n: 0 }; x.n++; m.set(key, x); }); return [...m.values()].sort((a, b) => b.n - a.n); };
const bars = (rows, most) => `<div class="bars">${rows.map((r) => `<div class="bar-row ${r.good ? 'good' : ''}"><span class="bar-name">${r.html}</span><span class="bar-line"><i style="width:${most ? Math.round((r.n / most) * 100) : 0}%"></i></span><b class="num">${r.n}</b></div>`).join('')}</div>`;

/** Teams of different size are equal: the result is the right answers of one player on average. */
export const teamsOf = (step, all) => TEAMS.slice(0, step.teams).map(([name, color], i) => { const own = all.filter((r) => r.value?.team === i), right = own.reduce((s, r) => s + Math.max(0, Math.min(step.questions?.length || 0, Number(r.value.ok) || 0)), 0); return { i, name, color, players: own.length, mean: own.length ? right / own.length : 0 }; });
export function winnerOf(step, all) {
  const teams = teamsOf(step, all), top = Math.max(...teams.map((t) => t.mean)), best = teams.filter((t) => t.mean === top);
  return !top ? 'No right answers this time' : best.length > 1 ? `A draw: ${best.map((t) => t.name).join(' and ')}` : `${best[0].name} team wins`;
}

/** Draws the replies of step `i` and keeps them fresh. `onchange(replies)` tells how many there are. → { update(lesson), destroy } */
export function mountResults(host, lesson, i, { teacher = false, onchange = () => {} } = {}) {
  let l = lesson, zoom = '';
  const kind = lesson.kinds[i], cards = new Map(), step = () => (l.steps ? l.steps[i] : l.now);
  host.classList.add('results', `is-${kind}`);
  if (MADE.includes(kind)) host.innerHTML = '<div class="wall"></div><dialog class="big"><div class="row"><h3 class="grow"></h3><button type="button" class="btn">Close</button></div><canvas></canvas><p class="big-text"></p></dialog>';
  const box = $('dialog', host);
  if (box) { $('.btn', box).onclick = () => box.close(); box.onclose = () => { zoom = ''; }; }

  function draw() {
    const all = replies(l, i), s = step();
    if (MADE.includes(kind)) wall(all, s);
    else if (kind === 'poll') { const n = s.options.map((o, k) => ({ html: rich(o), n: all.filter((r) => r.value === k).length })); host.innerHTML = bars(n, all.length); }
    else if (kind === 'question') {
      const right = plain(answerText(s.question)), rows = count(all.filter((r) => r.value).map((r) => (r.value.ok ? ['ok', right] : [norm(r.value.given), plain(r.value.given)]))), good = rows.find((r) => r.key === 'ok') || { key: 'ok', name: right, n: 0 };
      host.innerHTML = bars([good, ...rows.filter((r) => r !== good).slice(0, 5)].map((r) => ({ html: esc(r.name), n: r.n, good: r === good })), all.length);
    } else if (kind === 'cloud') {
      const words = count(all.flatMap((r) => [...new Map(Object.values(r.value || {}).map((w) => [norm(w), String(w).trim()])).entries()])).filter((w) => w.key).slice(0, 50), top = words[0]?.n || 1;
      host.innerHTML = words.length ? `<ul class="cloud">${words.sort((a, b) => (a.key < b.key ? -1 : 1)).map((w, k) => `<li class="c${k % 5}" style="--k:${(0.35 + 0.65 * (top === 1 ? 0.4 : (w.n - 1) / (top - 1))).toFixed(2)}" title="${w.n}">${esc(w.name)}</li>`).join('')}</ul>` : '<p class="muted">The words appear here.</p>';
    } else if (kind === 'game') {
      const own = all.find((r) => r.own)?.value?.team;
      host.innerHTML = `<div class="teams">${teamsOf(s, all).map((t) => `<div class="team"><b>${t.name}${t.i === own ? ' (you)' : ''}</b><div class="track"><i style="--c:${t.color};width:${Math.round((t.mean / s.questions.length) * 100)}%"></i></div><span class="num">${t.mean.toFixed(1)}<small> of ${s.questions.length}, ${t.players} ${t.players === 1 ? 'player' : 'players'}</small></span></div>`).join('')}</div>`;
    }
    onchange(all);
  }

  /** The figure of a student in a window: everybody can turn it. */
  async function open3d(id) {
    const r = replies(l, i).find((x) => x.id === id), { openWork } = await import('./vibe.js');
    if (r) openWork({ title: (r.own && !teacher ? 'Your work' : r.name && (step().names || !teacher)) ? (r.own && !teacher ? 'Your work' : r.name) : 'Work of a student', about: r.value.text, load: () => codeOf(l, i, id), prompt: teacher || r.own });
  }

  function wall(all, s) {
    const { counts, mine } = votes(l, i), top = Math.max(0, ...Object.values(counts)), here = new Set(all.map((r) => r.id));
    for (const [id, c] of cards) if (!here.has(id)) { c.el.remove(); cards.delete(id); }
    all.forEach((r, n) => {
      const gone = teacher && r.off; // the big screen shows only that something is hidden
      let c = cards.get(r.id);
      if (!c) {
        const el = document.createElement('article');
        el.className = 'wall-card';
        el.innerHTML = `<button type="button" class="wall-open">${kind === 'draw' ? '<canvas></canvas>' : kind === 'vibe' ? `<span class="wall-shot">${icon('spark')}</span><span class="wall-text"></span>` : '<span class="wall-text"></span>'}</button><div class="row"><span class="grow wall-name"></span><span class="wall-votes num"></span><button type="button" class="btn quiet" data-a="act"></button></div>`;
        $('.wall-open', el).onclick = () => { if (kind === 'vibe') { open3d(r.id); return; } zoom = r.id; box.showModal(); draw(); };
        cards.set(r.id, c = { el, said: '' });
        $('.wall', host).append(el);
      }
      const { el } = c, name = r.own ? 'You' : r.name && (s.names || !teacher) ? r.name : `Answer ${n + 1}`, act = $('[data-a=act]', el), won = s.result && !r.off && top > 0 && counts[r.id] === top;
      $('.wall-name', el).textContent = name;
      $('.wall-open', el).setAttribute('aria-label', `Open: ${name}`);
      el.classList.toggle('is-hidden', r.off); el.classList.toggle('won', won);
      $('.wall-votes', el).innerHTML = s.result ? `${icon('heart')} ${counts[r.id] || 0}` : '';
      act.hidden = teacher ? false : !s.voting || s.result || r.own;
      act.textContent = teacher ? (r.off ? 'Show' : 'Hide') : mine === r.id ? 'Your vote' : 'Vote';
      if (!teacher) act.setAttribute('aria-pressed', mine === r.id);
      act.onclick = () => (teacher ? hideReply(l, i, r.id, !r.off) : vote(l, i, mine === r.id ? null : r.id));
      $('.wall-open', el).disabled = gone;
      if (gone) { c.said = ''; if (kind === 'draw') { const p = $('canvas', el); p.width = p.width; } else { $('.wall-text', el).textContent = 'Hidden'; if (kind === 'vibe') $('.wall-shot', el).innerHTML = icon('spark'); } if (zoom === r.id) box.close(); return; }
      const said = JSON.stringify(r.value);
      if (said !== c.said || el.clientWidth !== c.w) { c.said = said; c.w = el.clientWidth; if (kind === 'draw') paintBoard($('canvas', el), r.value, s.bg); else if (kind === 'vibe') { $('.wall-text', el).textContent = r.value.text; $('.wall-shot', el).innerHTML = r.value.img ? `<img src="${esc(r.value.img)}" alt="">` : icon('spark'); } else $('.wall-text', el).textContent = r.value; }
      if (zoom === r.id) { $('h3', box).textContent = name; $('canvas', box).hidden = kind !== 'draw'; if (kind === 'draw') paintBoard($('canvas', box), r.value, s.bg); else $('.big-text', box).textContent = r.value; }
    });
    if (s.result) [...cards].sort((a, b) => (counts[b[0]] || 0) - (counts[a[0]] || 0)).forEach(([, c], n) => { c.el.style.order = n; });
  }

  const off = watchReplies(lesson, i, draw), ro = new ResizeObserver(() => { if (kind === 'draw') draw(); });
  ro.observe(host);
  return { update(next) { l = next; draw(); }, destroy() { off(); ro.disconnect(); if (box?.open) box.close(); } };
}
