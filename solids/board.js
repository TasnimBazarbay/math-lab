// Live board: everyone draws and writes on their own board at once, and the whole class sees all boards.
import { getStroke } from 'perfect-freehand';
import { materialsOf, questionText } from './questions.js';
import { curipodUrl, frame } from '../assets/embed.js';
import { loadTopic } from '../assets/sections.js';
import { $, $$, esc, icon, plain } from '../assets/ui.js';
import { get, list, load, put, remove, SAVE_GAP, watch } from '../assets/store.js';

const W = 1000, H = 625;
const INKS = ['#1a1d21', '#1f61ec', '#c0261f', '#0a7444', '#8a4bc9'];
export const BACKGROUNDS = { blank: 'Blank', grid: 'Grid', prism: 'Prism', cuboid: 'Cuboid', pyramid: 'Pyramid', frustum: 'Truncated pyramid', cylinder: 'Cylinder', cone: 'Cone', coneFrustum: 'Truncated cone', sphere: 'Sphere', net: 'Net of a cylinder', coneNet: 'Net of a cone', axes: 'Axes x and y', quarter: 'Axes, only positive', venn: 'Two groups', tree: 'Tree of chances' };
const boardId = (activity, user) => `${activity}~${user.id}`;

export const activity = () => { const a = get('activity', 'current'); return a?.open ? a : null; };

// ---------- drawing ----------
// A stroke is { c: ink, w: width, p: 'x,y x,y …' }. Text keeps strokes small on the network.
const packed = (item) => (Array.isArray(item.p) ? { ...item, p: item.p.map((q) => q.join(',')).join(' ') } : item);
const points = (p) => (Array.isArray(p) ? p : p.split(' ').map((q) => q.split(',').map(Number)));
let paths = new Map();
function pathOf(item) {
  const key = Array.isArray(item.p) ? '' : `${item.w}/${item.p}`;
  if (key && paths.has(key)) return paths.get(key);
  const out = getStroke(points(item.p), { size: item.w * 2, thinning: 0.45, smoothing: 0.6, streamline: 0.4 });
  const path = new Path2D();
  out.forEach(([x, y], i) => {
    const [nx, ny] = out[(i + 1) % out.length];
    if (i === 0) path.moveTo((x + nx) / 2, (y + ny) / 2); else path.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
  });
  path.closePath();
  if (key) { if (paths.size > 6000) paths = new Map(); paths.set(key, path); }
  return path;
}

function drawItem(c, it) {
  c.fillStyle = INKS[it.c] || INKS[0];
  if (it.t !== undefined) {
    c.font = '34px "IBM Plex Sans", sans-serif';
    c.textBaseline = 'middle';
    c.fillText(it.t, it.x, it.y);
  } else c.fill(pathOf(it));
}

function drawBack(c, bg) {
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  c.lineWidth = 1; c.strokeStyle = '#e3e8ef';
  if (bg === 'grid') {
    c.beginPath();
    for (let x = 50; x < W; x += 50) { c.moveTo(x, 0); c.lineTo(x, H); }
    for (let y = 50; y < H; y += 50) { c.moveTo(0, y); c.lineTo(W, y); }
    c.stroke();
  }
  c.lineWidth = 3; c.strokeStyle = '#9db4d6';
  const round = (x, y, rx, ry, back) => { // the far half of a base is dashed
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, back ? Math.PI : 7); c.stroke();
    if (back) { c.setLineDash([10, 10]); c.beginPath(); c.ellipse(x, y, rx, ry, 0, Math.PI, 0); c.stroke(); c.setLineDash([]); }
  };
  const lines = (list, dash) => { c.setLineDash(dash ? [10, 10] : []); c.beginPath(); list.forEach((p) => p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))); c.stroke(); c.setLineDash([]); };
  const arrow = (a, [x, y]) => { const d = a[0] === x ? [[x - 9, y + 18], [x + 9, y + 18]] : [[x - 18, y - 9], [x - 18, y + 9]]; lines([[a, [x, y]], [d[0], [x, y], d[1]]]); };
  const ticks = (ox, oy) => { c.lineWidth = 2; for (let x = ox % 60; x < 930; x += 60) if (x > 70) lines([[[x, oy - 7], [x, oy + 7]]]); for (let y = oy % 60; y < 600; y += 60) if (y > 50) lines([[[ox - 7, y], [ox + 7, y]]]); };
  const SHAPES = {
    prism() { lines([[[340, 180], [660, 180], [560, 110], [340, 180], [340, 480], [660, 480], [660, 180]]]); lines([[[340, 480], [560, 410], [660, 480]], [[560, 410], [560, 110]]], true); },
    cuboid() { lines([[[320, 230], [600, 230], [600, 500], [320, 500], [320, 230], [430, 130], [710, 130], [600, 230]], [[710, 130], [710, 400], [600, 500]]]); lines([[[430, 130], [430, 400], [320, 500]], [[430, 400], [710, 400]]], true); },
    pyramid() { lines([[[300, 480], [580, 480], [720, 380], [510, 100], [300, 480]], [[510, 100], [580, 480]]]); lines([[[300, 480], [440, 380], [720, 380]], [[440, 380], [510, 100]]], true); },
    frustum() { lines([[[280, 490], [590, 490], [740, 370], [620, 170], [540, 230], [400, 230], [280, 490]], [[400, 230], [480, 170], [620, 170]], [[540, 230], [590, 490]]]); lines([[[280, 490], [430, 370], [740, 370]], [[430, 370], [480, 170]]], true); },
    cylinder() { round(500, 150, 150, 45); round(500, 470, 150, 45, true); lines([[[350, 150], [350, 470]], [[650, 150], [650, 470]]]); },
    cone() { round(500, 470, 180, 52, true); lines([[[320, 470], [500, 90], [680, 470]]]); },
    coneFrustum() { round(500, 180, 95, 28); round(500, 470, 200, 56, true); lines([[[405, 180], [300, 470]], [[595, 180], [700, 470]]]); },
    sphere() { round(500, 312, 220, 220); round(500, 312, 220, 60, true); },
    net() { c.strokeRect(500 - Math.PI * 80, 200, 2 * Math.PI * 80, 225); round(500, 120, 80, 80); round(500, 505, 80, 80); },
    axes() { arrow([60, 312], [945, 312]); arrow([500, 600], [500, 28]); ticks(500, 312); },
    quarter() { arrow([80, 560], [945, 560]); arrow([120, 600], [120, 28]); ticks(120, 560); },
    venn() { c.strokeRect(120, 60, 760, 505); round(400, 312, 190, 190); round(600, 312, 190, 190); },
    tree() { lines([[[110, 312], [420, 160], [740, 90]], [[420, 160], [740, 230]], [[110, 312], [420, 465], [740, 395]], [[420, 465], [740, 535]]]); [[110, 312], [420, 160], [420, 465], [740, 90], [740, 230], [740, 395], [740, 535]].forEach(([x, y]) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 26, 0, 7); c.fill(); c.stroke(); }); },
    coneNet() { c.beginPath(); c.moveTo(500, 60); c.arc(500, 60, 330, Math.PI * 0.2, Math.PI * 0.8); c.closePath(); c.stroke(); round(500, 489, 99, 99); }
  };
  SHAPES[bg]?.();
}

/** Paints a whole board into a canvas of any size. */
export function paintBoard(canvas, items, bg) {
  const w = canvas.clientWidth;
  if (!w) return;
  const k = Math.min(devicePixelRatio || 1, 2) * (w / W);
  const cw = Math.round(W * k), ch = Math.round(H * k);
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  const c = canvas.getContext('2d');
  c.setTransform(k, 0, 0, k, 0, 0);
  drawBack(c, bg);
  items.forEach((it) => drawItem(c, it));
}

/** An editable board. onchange(items) fires while drawing, but not more often than SAVE_GAP. */
export function mountBoard(host, { items = [], bg = 'blank', onchange }) {
  host.innerHTML = `<div class="board-tools row" role="toolbar" aria-label="Board tools">
      <button type="button" class="btn" data-m="pen" aria-pressed="true">${icon('pen')} Draw</button><button type="button" class="btn" data-m="text" aria-pressed="false">${icon('text')} Write</button><button type="button" class="btn" data-m="erase" aria-pressed="false">${icon('erase')} Erase</button>
      <span class="inks">${INKS.map((c, i) => `<button type="button" class="ink" style="background:${c}" data-c="${i}" aria-pressed="${i === 0}" aria-label="${['Black', 'Blue', 'Red', 'Green', 'Purple'][i]} ink"></button>`).join('')}</span>
      <label class="thick"><span>Size</span><input type="range" min="2" max="9" value="4"></label>
      <button type="button" class="btn" data-a="undo">${icon('undo')} Undo</button><button type="button" class="btn" data-a="clear">Clear</button></div>
    <div class="board"><canvas class="base"></canvas><canvas class="top" aria-label="Your board"></canvas></div>`;
  const wrap = $('.board', host), base = $('.base', host), top = $('.top', host);
  let mode = 'pen', ink = 0, active = null, box = null, last = 0, late = 0, drawFrame = 0, erasing = false;

  const save = (now) => {
    clearTimeout(late);
    const gap = SAVE_GAP - (performance.now() - last);
    if (now || gap <= 0) { last = performance.now(); onchange(active ? [...items, packed(active)] : items); } else late = setTimeout(() => save(true), gap);
  };
  const paint = () => paintBoard(base, items, bg);
  const paintTop = () => {
    drawFrame = 0;
    const k = base.width / W;
    if (top.width !== base.width || top.height !== base.height) { top.width = base.width; top.height = base.height; }
    const c = top.getContext('2d');
    c.setTransform(k, 0, 0, k, 0, 0);
    c.clearRect(0, 0, W, H);
    if (active) drawItem(c, active);
  };
  const at = (e) => {
    const b = top.getBoundingClientRect();
    return [Math.round(((e.clientX - b.left) / b.width) * W), Math.round(((e.clientY - b.top) / b.height) * H)];
  };
  const erase = ([x, y]) => {
    const left = items.filter((it) => (it.t !== undefined ? !(x > it.x - 10 && x < it.x + it.t.length * 19 + 10 && Math.abs(y - it.y) < 26) : !points(it.p).some((p) => Math.hypot(p[0] - x, p[1] - y) < 20)));
    if (left.length !== items.length) { items = left; paint(); save(); }
  };
  const write = ([x, y]) => {
    box?.remove();
    const el = box = document.createElement('input');
    el.type = 'text'; el.maxLength = 60; el.className = 'board-text'; el.setAttribute('aria-label', 'Text on the board');
    el.style.left = `${Math.min(x / W, 0.7) * 100}%`; el.style.top = `${(y / H) * 100}%`;
    let done = false;
    const commit = () => {
      if (done) return; done = true;
      const t = el.value.trim(); el.remove(); if (box === el) box = null;
      if (t) { items = [...items, { t, x: Math.min(x, W * 0.7), y, c: ink }]; paint(); save(true); }
    };
    el.onblur = commit;
    el.onkeydown = (e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') { done = true; el.remove(); box = null; } };
    wrap.append(el);
    setTimeout(() => el.focus(), 0);
  };

  top.onpointerdown = (e) => {
    if (e.button) return;
    const p = at(e);
    if (mode === 'text') { e.preventDefault(); return write(p); }
    top.setPointerCapture(e.pointerId);
    if (mode === 'erase') { erasing = true; return erase(p); }
    active = { c: ink, w: +$('.thick input', host).value, p: [p] };
    paintTop();
  };
  top.onpointermove = (e) => {
    if (erasing) return erase(at(e));
    if (!active) return;
    const all = e.getCoalescedEvents?.() || [];
    for (const ev of all.length ? all : [e]) {
      const p = at(ev), q = active.p.at(-1);
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 3) active.p.push(p);
    }
    if (!drawFrame) drawFrame = requestAnimationFrame(paintTop);
    save();
  };
  top.onpointerup = top.onpointercancel = () => {
    erasing = false;
    if (!active) return;
    items = [...items, packed(active)]; active = null;
    paint(); paintTop(); save(true);
  };
  $$('[data-m]', host).forEach((b) => { b.onclick = () => { mode = b.dataset.m; wrap.dataset.mode = mode; $$('[data-m]', host).forEach((x) => x.setAttribute('aria-pressed', x === b)); }; });
  $$('.ink', host).forEach((b) => { b.onclick = () => { ink = +b.dataset.c; $$('.ink', host).forEach((x) => x.setAttribute('aria-pressed', x === b)); }; });
  $('[data-a=undo]', host).onclick = () => { items = items.slice(0, -1); paint(); save(true); };
  $('[data-a=clear]', host).onclick = () => { items = []; paint(); save(true); };
  const ro = new ResizeObserver(() => { paint(); paintTop(); });
  ro.observe(wrap);
  return { destroy() { ro.disconnect(); clearTimeout(late); box?.remove(); } };
}

// ---------- class wall ----------
/** All boards of the current task, updating as people draw. */
export function mountWall(host, act, user) {
  const teacher = user.role === 'teacher';
  const cards = new Map();
  const dirty = new Set();
  let frame = 0;
  host.innerHTML = '<p class="muted wall-empty">Boards appear here as soon as someone starts.</p><div class="wall"></div><dialog class="big"><div class="row"><h3 class="grow"></h3><button type="button" class="btn">Close</button></div><canvas></canvas></dialog>';
  const wall = $('.wall', host), dialog = $('dialog', host);
  let zoom = null;
  $('dialog button', host).onclick = () => dialog.close();
  dialog.onclose = () => { zoom = null; };

  function sync(id) {
    if (id && !id.startsWith(act.key + '~')) return;
    for (const b of id ? [get('boards', id)].filter(Boolean) : list('boards').filter((x) => x.activity === act.key)) {
      const hidden = Boolean(get('hidden', b.id));
      let el = cards.get(b.id);
      if (hidden && !teacher) { el?.remove(); cards.delete(b.id); continue; }
      if (!el) {
        el = document.createElement('article');
        el.className = 'wall-card';
        el.innerHTML = `<button type="button" class="wall-open"><canvas></canvas></button><div class="row"><span class="grow wall-name"></span>${teacher ? '<button type="button" class="btn quiet" data-a="hide"></button>' : ''}<button type="button" class="btn quiet" data-a="like"></button></div>`;
        $('.wall-open', el).onclick = () => { zoom = b.id; dialog.showModal(); mark(b.id); };
        $('[data-a=like]', el).onclick = () => { const k = `${b.id}~${user.id}`; if (get('likes', k)) remove('likes', k); else put('likes', { id: k, board: b.id }); };
        if (teacher) $('[data-a=hide]', el).onclick = () => { if (get('hidden', b.id)) remove('hidden', b.id); else put('hidden', { id: b.id }); };
        cards.set(b.id, el);
        wall.append(el);
      }
      const name = act.names || teacher || b.owner === user.id ? b.name + (b.owner === user.id ? ' (you)' : '') : 'Student';
      $('.wall-name', el).textContent = name;
      $('.wall-open', el).setAttribute('aria-label', `Open the board of ${name}`);
      el.classList.toggle('is-hidden', hidden);
      if (teacher) $('[data-a=hide]', el).textContent = hidden ? 'Show to class' : 'Hide';
      likes(b.id);
      mark(b.id);
    }
    $('.wall-empty', host).hidden = cards.size > 0;
  }
  function likes(id) {
    const el = cards.get(id);
    if (!el) return;
    const b = $('[data-a=like]', el), n = list('likes').filter((l) => l.board === id).length;
    b.innerHTML = `${icon('heart')} <span class="num">${n}</span>`;
    b.setAttribute('aria-label', `Like, ${n} so far`);
    b.setAttribute('aria-pressed', Boolean(get('likes', `${id}~${user.id}`)));
  }
  function mark(id) { dirty.add(id); if (!frame) frame = requestAnimationFrame(flush); }
  function flush() {
    frame = 0;
    for (const id of dirty) {
      const b = get('boards', id), el = cards.get(id);
      if (!b || !el) continue;
      paintBoard($('canvas', el), b.items, act.bg);
      if (zoom === id) { $('dialog h3', host).textContent = $('.wall-name', el).textContent; paintBoard($('dialog canvas', host), b.items, act.bg); }
    }
    dirty.clear();
  }
  const offs = [watch('boards', sync), watch('hidden', sync), watch('likes', (k) => likes(k.slice(0, k.lastIndexOf('~'))))];
  const ro = new ResizeObserver(() => cards.forEach((_, id) => mark(id)));
  ro.observe(wall);
  sync();
  return { destroy() { offs.forEach((f) => f()); ro.disconnect(); cancelAnimationFrame(frame); } };
}

// ---------- student side ----------
export function mountLive(host, { user, topic }) {
  let parts = [], key = null;
  const clear = () => { parts.forEach((p) => p.destroy()); parts = []; };
  function show() {
    const act = activity();
    if (key === (act?.key ?? '')) return;
    key = act?.key ?? '';
    clear();
    if (!act) {
      const pod = materialsOf(topic.id).curipod;
      host.innerHTML = `<div class="card stack"><h2>No live task right now</h2><p class="muted">When your teacher starts one, it opens here by itself.</p></div>${pod ? `<h2 class="gap">Curipod lesson</h2>${frame(curipodUrl(pod), 'Curipod')}` : ''}`;
      return;
    }
    if (act.kind === 'question') {
      host.innerHTML = '<div></div>';
      const box = host.firstChild, mine = key; // the 3D or the graph loads only now, when it is needed
      Promise.all([import(act.topic.includes('/') ? '../assets/question.js' : './quiz.js'), loadTopic(act.topic)]).then(([m]) => { if (key === mine && box.isConnected) parts.push(m.mountQuestion(box, act.question, { user, live: act.key })); })
        .catch((err) => { console.error(err); box.innerHTML = '<p class="error">The question did not load. Reload the page.</p>'; });
      return;
    }
    host.innerHTML = `<div class="stack"><div class="card"><p class="quiz-q">${esc(act.prompt)}</p></div><div class="mine"></div><h2>Class boards</h2><div class="all"></div></div>`;
    const id = boardId(act.key, user);
    if (user.role === 'teacher') $('.mine', host).remove();
    else load('boards', id).then((old) => { // wait for the saved drawing, so a reload never wipes it
      if (key !== act.key || !$('.mine', host)) return;
      parts.push(mountBoard($('.mine', host), { items: old?.items || [], bg: act.bg, onchange: (items) => put('boards', { id, activity: act.key, owner: user.id, name: user.name, items }) }));
    });
    parts.push(mountWall($('.all', host), act, user));
  }
  const off = watch('activity', show);
  show();
  return { destroy() { off(); clear(); } };
}

export const activityTitle = (a) => (a.kind === 'question' ? (a.text || plain(questionText(a.question))) : a.prompt);
