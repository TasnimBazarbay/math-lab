// Visual effects: animated geometric background, achievement overlay, small shared widgets.
import { Viewer } from './viewer.js';
import { Prims } from './scenes.js';
import { esc, icon, icons } from './ui.js';

/* ---------- animated background: slow wireframes, axes and vectors (2D canvas, cheap) ---------- */
export function startBackground() {
  const cv = document.createElement('canvas');
  cv.id = 'bgfx'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const g = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const P = Math.min(devicePixelRatio || 1, 1.5);
  const cube = { v: [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], e: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]] };
  const tet = { v: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], e: [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] };
  const oct = { v: [[1.3, 0, 0], [-1.3, 0, 0], [0, 1.3, 0], [0, -1.3, 0], [0, 0, 1.3], [0, 0, -1.3]], e: [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [2, 5], [3, 4], [3, 5]] };
  const items = [
    { s: cube, x: 0.86, y: 0.2, r: 70, sp: 0.12, c: '139,92,246' }, { s: tet, x: 0.1, y: 0.78, r: 64, sp: -0.1, c: '96,165,250' },
    { s: oct, x: 0.58, y: 0.9, r: 46, sp: 0.16, c: '34,211,238' }, { s: cube, x: 0.3, y: 0.12, r: 32, sp: -0.18, c: '167,139,250' },
  ];
  let W = 0, H = 0;
  const size = () => { W = innerWidth; H = innerHeight; cv.width = W * P; cv.height = H * P; g.setTransform(P, 0, 0, P, 0, 0); };
  size(); addEventListener('resize', size);
  const rot = ([x, y, z], a, b) => { const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); const x1 = x * ca - z * sa, z1 = x * sa + z * ca; return [x1, y * cb - z1 * sb, y * sb + z1 * cb]; };
  const draw = (t) => {
    g.clearRect(0, 0, W, H);
    // coordinate axes with arrows, bottom-left
    const ox = W * 0.08, oy = H * 0.3, L = 70;
    [[[1, 0], '248,113,113', 'x'], [[0, -1], '96,165,250', 'z'], [[-0.62, 0.5], '52,211,153', 'y']].forEach(([[dx, dy], c, n]) => {
      g.strokeStyle = `rgba(${c},.22)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + dx * L, oy + dy * L); g.stroke();
      g.fillStyle = `rgba(${c},.3)`; g.font = '600 11px Inter,sans-serif'; g.fillText(n, ox + dx * (L + 10) - 3, oy + dy * (L + 10) + 4);
    });
    // floating vectors
    for (let i = 0; i < 3; i++) {
      const a = t * 0.15 + i * 2.1, x0 = W * (0.68 + 0.08 * i), y0 = H * (0.55 + 0.1 * Math.sin(i)), dx = Math.cos(a) * 46, dy = Math.sin(a) * 26;
      g.strokeStyle = 'rgba(167,139,250,.18)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + dx, y0 + dy); g.stroke();
      const an = Math.atan2(dy, dx); g.beginPath(); g.moveTo(x0 + dx, y0 + dy); g.lineTo(x0 + dx - 8 * Math.cos(an - 0.4), y0 + dy - 8 * Math.sin(an - 0.4)); g.lineTo(x0 + dx - 8 * Math.cos(an + 0.4), y0 + dy - 8 * Math.sin(an + 0.4)); g.closePath(); g.fillStyle = 'rgba(167,139,250,.2)'; g.fill();
    }
    for (const it of items) {
      const a = t * it.sp, b = 0.5 + t * it.sp * 0.6, cx = it.x * W, cy = it.y * H;
      const pts = it.s.v.map((p) => { const q = rot(p, a, b), k = 4 / (4 + q[2]); return [cx + q[0] * it.r * k, cy + q[1] * it.r * k]; });
      g.strokeStyle = `rgba(${it.c},.17)`; g.lineWidth = 1;
      g.beginPath(); it.s.e.forEach(([i, j]) => { g.moveTo(...pts[i]); g.lineTo(...pts[j]); }); g.stroke();
      g.fillStyle = `rgba(${it.c},.3)`; pts.forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 1.8, 0, 7); g.fill(); });
    }
  };
  if (reduce) { draw(3); addEventListener('resize', () => draw(3)); return; }
  let last = 0;
  const loop = (ms) => { if (document.visibilityState === 'visible' && ms - last > 40) { last = ms; draw(ms / 1000); } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}

/* ---------- achievement overlay (listens for the store's 'achievement' event) ---------- */
const queue = [];
let showing = false;
function nextAchievement() {
  if (showing || !queue.length) return;
  showing = true;
  const b = queue.shift(), el = document.createElement('div');
  el.className = 'ach'; el.setAttribute('role', 'status');
  el.innerHTML = `<div class="achc"><div class="achr">${Array.from({ length: 14 }, (_, i) => `<i style="--a:${i * 25.7}deg;--d:${(i % 5) * 0.06}s"></i>`).join('')}<span class="achi">${icon(b.icon || 'award')}</span></div>
    <div class="achk">New achievement</div><h2>${esc(b.name)}</h2>${b.en ? `<div class="ache">${esc(b.en)}</div>` : ''}<p>${esc(b.desc || '')}</p><button class="btn sm">Great</button></div>`;
  document.body.appendChild(el); icons();
  const close = () => { el.classList.add('out'); setTimeout(() => { el.remove(); showing = false; nextAchievement(); }, 350); };
  el.querySelector('button').onclick = close; el.onclick = (e) => e.target === el && close();
  setTimeout(close, 4200);
}
addEventListener('achievement', (e) => { queue.push(e.detail); nextAchievement(); });

/* ---------- small 3D figure for questions and cards ---------- */
export function mini3D(el, draw, { axes = false, pos = [7, 6, 8], auto = false, size } = {}) {
  el.innerHTML = '<div class="vp-tools"><button class="btn sm icon" data-r aria-label="Reset the camera" data-tip="Reset the camera"><i data-lucide="rotate-ccw"></i></button></div>';
  const v = new Viewer(el, { pos, target: [0, 0.6, 0], axes, gridSize: 12, auto, ...(size ? { size } : {}) });
  el.querySelector('[data-r]').onclick = () => v.reset();
  const P = new Prims(v.world);
  draw(P, v);
  icons();
  return { v, P, redraw: (f) => { P.clear(); f(P, v); } };
}

/** Bar chart of XP per day (SVG). */
export function xpChart(log, days = 14) {
  const d = new Date(), rows = [];
  for (let i = days - 1; i >= 0; i--) {
    const x = new Date(d); x.setDate(d.getDate() - i);
    const k = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    rows.push([k, log[k] || 0, x]);
  }
  const max = Math.max(50, ...rows.map((r) => r[1])), W = 560, H = 150, bw = W / days;
  const wd = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  return `<svg class="xpc" viewBox="0 0 ${W} ${H + 24}" role="img" aria-label="XP by day for ${days} days"><defs><linearGradient id="xpg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a78bfa"/><stop offset="1" stop-color="#4f46e5"/></linearGradient></defs>
    ${[0.5, 1].map((f) => `<line x1="0" x2="${W}" y1="${H - H * f * 0.92}" y2="${H - H * f * 0.92}" stroke="#e3e8ef"/>`).join('')}
    ${rows.map(([k, v, x], i) => { const h = (v / max) * H * 0.92; return `<g><title>${x.getDate()}.${x.getMonth() + 1}: ${v} XP</title><rect x="${i * bw + bw * 0.18}" y="${H - Math.max(h, 2)}" width="${bw * 0.64}" height="${Math.max(h, 2)}" rx="4" fill="${v ? '#1f61ec' : '#e3e8ef'}"/>${v ? `<text x="${i * bw + bw / 2}" y="${H - h - 5}" text-anchor="middle" class="xpv">${v}</text>` : ''}<text x="${i * bw + bw / 2}" y="${H + 16}" text-anchor="middle" class="xpd">${i === days - 1 ? 'today' : wd[x.getDay()]}</text></g>`; }).join('')}</svg>`;
}

/** Fictional demo leaderboard — clearly labelled; the user's real XP is inserted. */
const DEMO_USERS = [['Alina K.', 1480], ['Timur N.', 1210], ['Daria S.', 980], ['Arman B.', 760], ['Miron L.', 540], ['Eva R.', 390], ['Kamila Zh.', 250], ['Ilya P.', 120]];
export function leaderboard(xp) {
  const rows = [...DEMO_USERS.map(([n, x]) => ({ n, x })), { n: 'You', x: xp, me: true }].sort((a, b) => b.x - a.x);
  return `<div class="lb"><div class="note warn">${icon('flask-conical')}<span><b>Demo data.</b> The other players are made up and are here only as an example. Your XP is real and comes from this browser. A shared class leaderboard needs a server with accounts, which this site does not have.</span></div>
    ${rows.map((r, i) => `<div class="lbr ${r.me ? 'me' : ''}"><span class="lbn">${i + 1}</span><span class="lba">${esc(r.n[0])}</span><b>${esc(r.n)}</b>${r.me ? '' : '<span class="pill" style="opacity:.7">demo</span>'}<span class="lbx">${r.x} XP</span></div>`).join('')}</div>`;
}
