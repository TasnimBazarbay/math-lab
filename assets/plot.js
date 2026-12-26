// Draws the pictures of section.json: graphs and simple diagrams with moving parts.
// A picture is { x, y, fns, vars, start, items }. With x and y it is a graph, without them a diagram on a sheet of 400 × 300.
// `s` is the number of the step. An item with step: 2 appears in step 2, an item with step: [0, 1] is there in steps 0 and 1.
import { calc, fill, withFunctions } from './expr.js';
import { esc } from './ui.js';

const INK = { blue: '#1f61ec', orange: '#c2540a', green: '#0b7a4b', red: '#c0261f', purple: '#7a3fc4', teal: '#0e7f8c', grey: '#64748b', navy: '#0c4c6e', white: '#ffffff' };
const ink = (c, other = 'blue') => INK[c] || INK[other];
const FONT = '"IBM Plex Sans","Segoe UI",sans-serif';
const pen = document.createElement('canvas').getContext('2d');
const bare = (t) => t.replace(/[\^_]\{([^}]*)\}/g, '$1').replace(/[\^_](?=\S)/g, '');
const width = (t, size, weight = 500) => { pen.font = `${weight} ${size}px ${FONT}`; return pen.measureText(bare(t)).width; };
/** "2^{x-1}" and "x_0" with raised and lowered letters. */
function letters(t, size) {
  let back = 0;
  return String(t).split(/([\^_](?:\{[^}]*\}|\S))/).filter(Boolean).map((p) => {
    const m = /^([\^_])(?:\{([^}]*)\}|(\S))$/.exec(p);
    if (!m) { const out = back ? `<tspan dy="${back}">${esc(p)}</tspan>` : esc(p); back = 0; return out; }
    const dy = m[1] === '^' ? -size * 0.38 : size * 0.22, out = `<tspan font-size="${(size * 0.72).toFixed(1)}" dy="${(dy + back).toFixed(1)}">${esc(m[2] ?? m[3])}</tspan>`;
    back = +(-dy).toFixed(1);
    return out;
  }).join('');
}
const write = (x, y, t, { size = 15, color = INK.navy, anchor = 'middle', weight = 500, halo = '' } = {}) => `<text x="${x.toFixed(1)}" y="${(y + size * 0.35).toFixed(1)}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}"${halo ? ` stroke="${halo}" stroke-width="4" stroke-linejoin="round" paint-order="stroke"` : ''}>${letters(t, size)}</text>`;
const path = (pts, close) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('') + (close ? 'Z' : '');
const niceStep = (range, room) => { const raw = range / room, ten = 10 ** Math.floor(Math.log10(raw)); return [1, 2, 5, 10].map((k) => k * ten).find((s) => s >= raw - 1e-9); };
let count = 0;

const part01 = (x) => Math.min(1, Math.max(0, x));
const stepOf = (step, s) => { if (step === undefined) return 1; const [a, b = Infinity] = [step].flat(); return part01(s - a + 1) * (1 - part01(s - b)); };

/** Returns the inside of an <svg>. `size` is [width, height] in pixels, `scope` has all numbers of the picture. */
function draw(scene, scope, [W, H], id) {
  const graph = Boolean(scene.x && scene.y), n = (t, more) => calc(t, more ? { ...scope, ...more } : scope), say = (t, more) => fill(t, more ? { ...scope, ...more } : scope);
  const px = 16;
  let X = (x) => x, Y = (y) => y, x0 = 0, x1 = 400, y0 = 0, y1 = 300, under = '', body = '', over = '';
  const taken = []; // places of the labels, so that two labels never lie on each other
  if (graph) {
    [x0, x1] = scene.x.map((v) => n(v)); [y0, y1] = scene.y.map((v) => n(v));
    if (scene.equal) { const u = Math.max((x1 - x0) / (W - 2 * px), (y1 - y0) / (H - 2 * px)), mx = (x0 + x1) / 2, my = (y0 + y1) / 2; x0 = mx - (u * (W - 2 * px)) / 2; x1 = 2 * mx - x0; y0 = my - (u * (H - 2 * px)) / 2; y1 = 2 * my - y0; }
    X = (x) => px + ((x - x0) / (x1 - x0)) * (W - 2 * px); Y = (y) => H - px - ((y - y0) / (y1 - y0)) * (H - 2 * px);
    if (scene.axes !== false) under = axes();
  }
  const size = graph ? 15 : 16, box = graph ? [4, 4, W - 4, H - 4] : [4, 4, 396, 296];

  function axes() {
    const sx = scene.xpi ? Math.PI / scene.xpi : scene.xstep || niceStep(x1 - x0, Math.max(2, W / 52)), sy = scene.ystep || niceStep(y1 - y0, Math.max(2, H / 44)), ax = Math.min(H - px, Math.max(px, Y(0))), ay = Math.min(W - px, Math.max(px, X(0)));
    let grid = '', nums = '';
    const name = (v, s) => String(+v.toFixed(Math.max(0, -Math.floor(Math.log10(s))))).replace('-', '−');
    const pi = (v) => { const k = Math.round(v / sx), d = scene.xpi, g = k % d ? d : 1, n = g === 1 ? k / d : k; return `${n < 0 ? '−' : ''}${Math.abs(n) === 1 ? '' : Math.abs(n)}π${g === 1 ? '' : `/${d}`}`; }; // xpi: 2 writes π/2, π, 3π/2
    for (let v = Math.ceil(x0 / sx - 1e-9) * sx; v <= x1 + 1e-9; v += sx) { grid += `M${X(v).toFixed(1)},0V${H}`; if (Math.abs(v) > 1e-9 && X(v) > 14 && X(v) < W - 26) nums += write(X(v), Math.min(H - 10, ax + 13), scene.xpi ? pi(v) : name(v, sx), { size: 12, color: '#565b63', weight: 400, halo: '#fff' }); }
    for (let v = Math.ceil(y0 / sy - 1e-9) * sy; v <= y1 + 1e-9; v += sy) { grid += `M0,${Y(v).toFixed(1)}H${W}`; if (Math.abs(v) > 1e-9 && Y(v) > 24 && Y(v) < H - 10) nums += write(Math.max(22, ay - 6), Y(v), name(v, sy), { size: 12, color: '#565b63', weight: 400, anchor: 'end', halo: '#fff' }); }
    const mark = (x, y, t) => write(x, y, t, { size: 14, color: '#3c4654', halo: '#fff' });
    return `<path d="${grid}" stroke="#e3eaf3"/><path d="M0,${ax.toFixed(1)}H${W - 5}m-7,-4l7,4l-7,4M${ay.toFixed(1)},${H}V5m-4,7l4,-7l4,7" fill="none" stroke="#7a8696" stroke-width="1.4"/>${nums}${mark(W - 12, ax - 13, scene.xname || 'x')}${mark(ay + 13 > W - 10 ? ay - 14 : ay + 13, 12, scene.yname || 'y')}`;
  }

  /** A label next to a point. It looks for a free place around it and stays inside the picture. */
  const DIRS = { n: [0, -1], ne: [1, -1], e: [1, 0], se: [1, 1], s: [0, 1], sw: [-1, 1], w: [-1, 0], nw: [-1, -1], c: [0, 0] };
  function label(x, y, t, { color = INK.navy, pos = 'ne', tag = false, big = size, gap = 9 }, o = 1) {
    if (!t || o <= 0.02) return;
    big = Math.min(big, (big * (box[2] - box[0] - 18)) / Math.max(1, width(t, big, 600)));
    const w = width(t, big, 600) + (tag ? 16 : 6), h = big + (tag ? 11 : 6), tries = pos === 'c' ? ['c', 'n', 's'] : [pos, 'ne', 'nw', 'se', 'sw', 'n', 's', 'e', 'w'];
    let best = null;
    for (const p of tries) {
      const [dx, dy] = DIRS[p], k = dx && dy ? 0.75 : 1;
      const cx = Math.min(box[2] - w / 2, Math.max(box[0] + w / 2, x + dx * (w / 2 + gap * k))), cy = Math.min(box[3] - h / 2, Math.max(box[1] + h / 2, y + dy * (h / 2 + gap * k)));
      const r = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], hit = taken.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]), over0 = p !== 'c' && x > r[0] && x < r[2] && y > r[1] && y < r[3];
      best ||= [cx, cy, r];
      if (!hit && !over0) { best = [cx, cy, r]; break; }
    }
    const [cx, cy, r] = best;
    taken.push(r);
    over += `<g opacity="${o}">${tag ? `<rect x="${r[0].toFixed(1)}" y="${r[1].toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="5" fill="#fff" stroke="${color}" stroke-width="1.4"/>` : ''}${write(cx, cy, t, { size: big, color, weight: 600, halo: tag ? '' : graph ? '#fff' : '#eef5ff' })}</g>`;
  }
  const tile = (x, y, w, h, t, hot = 0, hot2 = 0, more = {}) => {
    const lit = hot > 0.5 || hot2 > 0.5 || more.color, o = more.pale ? 1 - 0.78 * more.pale : 1, r = more.round ? Math.min(w, h) / 2 : Math.min(9, h / 4), fs = Math.min(more.size || 18, h * 0.5, t ? (w - 6) / Math.max(1, width(t, 1, 600)) : 99), one = (fill, o, dy = 0) => (o > 0.01 ? `<rect x="${(x - w / 2).toFixed(1)}" y="${(y - h / 2 + dy).toFixed(1)}" width="${w}" height="${h}" rx="${r}" fill="${fill}" fill-opacity="${o}"/>` : '');
    const dots = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[more.die ? +t : 0];
    const inside = dots ? dots.map((d) => `<circle cx="${(x + ((d % 3) - 1) * w * 0.27).toFixed(1)}" cy="${(y + (Math.floor(d / 3) - 1) * h * 0.27).toFixed(1)}" r="${(w * 0.085).toFixed(1)}" fill="${lit ? '#fff' : INK.navy}"/>`).join('') : t ? write(x, y, t, { size: +fs.toFixed(1), color: lit ? '#fff' : INK.navy, weight: 600 }) : '';
    return `<g opacity="${o}">${one('#1f4f8c', 0.18, 2.5) + one(ink(more.color, 'white'), 1) + one(INK.blue, hot) + one(INK.green, hot2) + inside}</g>`;
  };

  const KINDS = {
    fn(it, c) {
      const a = Math.max(x0, it.from === undefined ? x0 : n(it.from)), b = Math.min(x1, it.to === undefined ? x1 : n(it.to)), f = (x) => n(it.fn, { x }), N = 260, tall = y1 - y0;
      let d = '', up = false, last = null, was = a;
      const see = (y) => Number.isFinite(y) && y > y0 - tall * 3 && y < y1 + tall * 3;
      const edge = (p, q) => { for (let k = 0; k < 24; k++) { const m = (p + q) / 2; if (see(f(m))) p = m; else q = m; } return `${X(p).toFixed(1)},${Y(f(p)).toFixed(1)}`; }; // the last point where the graph still exists, from p to q
      if (b <= a) return;
      for (let i = 0; i <= N; i++) {
        const x = a + ((b - a) * i) / N, y = f(x), ok = see(y);
        if (i && ok && !up) { d += `M${edge(x, was)}`; up = true; last = y; } else if (i && !ok && up) d += `L${edge(was, x)}`;
        if (ok && up && Math.abs(y - last) > tall * 1.5 && Math.sign(y) !== Math.sign(last)) up = false; // a jump over an asymptote
        if (ok) d += `${up ? 'L' : 'M'}${X(x).toFixed(1)},${Y(y).toFixed(1)}`;
        up = ok; last = y; was = x;
      }
      body += `<path d="${d}" fill="none" stroke="${c}" stroke-width="${it.w || 3}" stroke-linejoin="round" stroke-linecap="round"${it.dash ? ' stroke-dasharray="7 6"' : ''}/>`;
      if (it.label) {
        let x = it.at === undefined ? a + (b - a) * 0.8 : n(it.at);
        const seen = (v) => { const y = f(v); return Number.isFinite(y) && y > y0 + tall * 0.06 && y < y1 - tall * 0.06; };
        for (let k = 1; k <= 50 && !(x >= a && x <= b && seen(x)); k++) x = b - ((b - a) * k) / 51; // the label moves along the graph until it is on the screen
        if (seen(x)) label(X(x), Y(f(x)), say(it.label), { color: c, pos: it.pos });
      }
    },
    area(it, c) {
      const [f, g = '0'] = it.area, a = n(it.from), b = n(it.to), at = (t, i) => { const x = a + ((b - a) * i) / 90; return [X(x), Y(Math.max(y0 - 1e3, Math.min(y1 + 1e3, n(t, { x }))))]; };
      const top = Array.from({ length: 91 }, (_, i) => at(f, i)), low = Array.from({ length: 91 }, (_, i) => at(g, 90 - i));
      body += `<path d="${path([...top, ...low], true)}" fill="${c}" fill-opacity="${it.shade || 0.2}"/>`;
    },
    boxes(it, c) {
      const a = n(it.from), b = n(it.to), k = Math.max(1, Math.round(n(it.count))), w = (b - a) / k, where = it.where === undefined ? 0.5 : n(it.where);
      for (let i = 0; i < k; i++) { const x = a + i * w, h = n(it.boxes, { x: x + where * w }); body += `<rect x="${X(Math.min(x, x + w)).toFixed(1)}" y="${Math.min(Y(h), Y(0)).toFixed(1)}" width="${Math.abs(X(x + w) - X(x)).toFixed(1)}" height="${Math.abs(Y(h) - Y(0)).toFixed(1)}" fill="${c}" fill-opacity=".2" stroke="${c}" stroke-width="1"/>`; }
    },
    line(it, c) {
      const pts = it.line.map(([x, y]) => [X(n(x)), Y(n(y))]);
      body += `<path d="${path(pts, it.close)}" fill="${it.fill ? c : 'none'}" fill-opacity=".18" stroke="${c}" stroke-width="${it.w || 3}" stroke-linejoin="round" stroke-linecap="round"${it.dash ? ' stroke-dasharray="7 6"' : ''}/>`;
      if (it.arrow) body += arrow(pts.at(-2), pts.at(-1), c);
      if (it.label) { const m = Math.floor((pts.length - 1) / 2), [p, q] = [pts[m], pts[m + 1] || pts[m]]; label((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, say(it.label), { color: c, pos: it.pos || 'e', tag: it.tag }); }
    },
    curve(it, c) { const a = n(it.from), b = n(it.to), pts = Array.from({ length: 61 }, (_, i) => { const u = a + ((b - a) * i) / 60; return [X(n(it.curve[0], { u })), Y(n(it.curve[1], { u }))]; }); body += `<path d="${path(pts)}" fill="none" stroke="${c}" stroke-width="${it.w || 3}" stroke-linecap="round"/>`; },
    hline(it, c) { const y = n(it.hline); body += `<path d="M0,${Y(y)}H${W}" stroke="${c}" stroke-width="${it.w || 2}"${it.dash === false ? '' : ' stroke-dasharray="7 6"'}/>`; if (it.label && y >= y0 && y <= y1) label(X(it.at === undefined ? x0 + (x1 - x0) * 0.12 : n(it.at)), Y(y), say(it.label), { color: c, pos: it.pos || 'n' }); },
    vline(it, c) { const x = n(it.vline); body += `<path d="M${X(x)},0V${H}" stroke="${c}" stroke-width="${it.w || 2}"${it.dash === false ? '' : ' stroke-dasharray="7 6"'}/>`; if (it.label && x >= x0 && x <= x1) label(X(x), Y(it.at === undefined ? y1 - (y1 - y0) * 0.1 : n(it.at)), say(it.label), { color: c, pos: it.pos || 'e' }); },
    point(it, c, o) {
      const x = n(it.point[0]), y = n(it.point[1]);
      if (!Number.isFinite(x + y) || (graph && (x < x0 - 1e-9 || x > x1 + 1e-9 || y < y0 - 1e-9 || y > y1 + 1e-9))) return;
      const grip = it.drag ? ` data-drag="${esc(it.drag)}"` : '';
      over += `<g opacity="${o}"${grip}>${it.drag ? `<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="20" fill="${c}" fill-opacity=".14"/>` : ''}<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="${it.r || 6}" fill="${it.open ? '#fff' : c}" stroke="${it.open ? c : '#fff'}" stroke-width="${it.open ? 3 : 2}"/></g>`;
      taken.push([X(x) - 6, Y(y) - 6, X(x) + 6, Y(y) + 6]);
      if (it.label) label(X(x), Y(y), say(it.label), { color: c, pos: it.pos, tag: it.tag }, o);
    },
    text(it, c, o) { label(X(n(it.at[0])), Y(n(it.at[1])), say(it.text), { color: it.color ? c : INK.navy, pos: it.pos || 'c', tag: it.tag, big: it.size || size, gap: 0 }, o); },
    ellipse(it, c) {
      const x = X(n(it.ellipse[0])), y = Y(n(it.ellipse[1])), rx = Math.abs(X(n(it.rx)) - X(0)), ry = Math.abs(Y(n(it.ry)) - Y(0));
      body += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${c}" fill-opacity="${it.fill === undefined ? 0.2 : n(it.fill)}" stroke="${c}" stroke-width="${it.w || 2}"/>`;
    },
    arrow(it, c) { const [p, q] = it.arrow.map(([x, y]) => [X(n(x)), Y(n(y))]); body += `<path d="${path([p, q])}" stroke="${c}" stroke-width="2.5"/>${arrow(p, q, c)}`; if (it.label) label((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, say(it.label), { color: c, pos: it.pos || 'n' }); },
    box(it) { const w = it.w || Math.min(380, width(say(it.box), it.size || 20, 600) + 34); body += tile(n(it.at[0]), n(it.at[1]), w, it.h || 46, say(it.box), it.hot === undefined ? 0 : n(it.hot), it.hot2 === undefined ? 0 : n(it.hot2), { size: it.size || 20 }); },
    tiles(it) {
      const k = Array.isArray(it.tiles) ? it.tiles.length : Math.round(n(it.tiles)), cols = Math.min(k, it.cols || k), w = Math.min(it.size || 52, 372 / cols - (it.gap ?? 8)), h = it.h || (it.wide ? 44 : w), gap = it.gap ?? 8, rows = Math.ceil(k / cols), [cx, cy] = (it.at || [200, 150]).map((v) => n(v));
      for (let i = 0; i < k; i++) {
        const r = Math.floor(i / cols), c = i % cols, own = { i, r, c };
        body += tile(cx + (c - (cols - 1) / 2) * (w + gap), cy + (r - (rows - 1) / 2) * (h + gap), w, h, say(Array.isArray(it.tiles) ? it.tiles[i] : it.name || '', own), it.hot === undefined ? 0 : n(it.hot, own), it.hot2 === undefined ? 0 : n(it.hot2, own), { ...it, pale: it.dim === undefined ? 0 : n(it.dim, own) });
      }
    },
    bars(it) {
      const k = Array.isArray(it.bars) ? it.bars.length : Math.round(n(it.bars)), v = Array.from({ length: k }, (_, i) => n(Array.isArray(it.bars) ? it.bars[i] : it.value, { i })), top = it.max === undefined ? Math.max(...v, 1e-9) : n(it.max), [a, b, right, base] = it.place || [30, 60, 370, 236], gap = (right - a) / k, w = Math.min(64, gap * 0.66), show = it.show === undefined ? 1 : n(it.show);
      v.forEach((y, i) => {
        const h = ((base - b) * Math.min(y, top)) / top, x = a + gap * (i + 0.5), hot = it.hot === undefined ? 0 : n(it.hot, { i }), hidden = it.hide === undefined ? 0 : n(it.hide, { i });
        body += `<rect x="${(x - w / 2).toFixed(1)}" y="${(base - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="#8fb4f7" fill-opacity="${1 - hidden}"/><rect x="${(x - w / 2).toFixed(1)}" y="${(base - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="${INK.blue}" fill-opacity="${hot * (1 - hidden)}"/>`;
        if (show > 0.02) body += `<g opacity="${show}">${write(x, hidden > 0.5 ? base - 14 : base - h - 12, hidden > 0.5 ? '?' : say(`[[v|${it.digits ?? 3}]]`, { v: y }), { size: Math.min(15, gap * 0.36), weight: 600 })}</g>`;
        body += write(x, base + 15, say(it.names ? it.names[i] : it.name || '[[i]]', { i }), { size: Math.min(15, gap * 0.45) });
      });
      body += `<path d="M${a - 6},${base}H${right + 6}" stroke="${INK.navy}" stroke-width="2"/>`;
    },
    venn(it) {
      const [a, both, b] = it.venn.map((t) => say(t)), f = Object.fromEntries(['a', 'b', 'both', 'out'].map((k) => [k, it.lit?.[k] === undefined ? 0 : n(it.lit[k])])), key = `${id}-${taken.length}-${body.length}`, L = '<circle cx="150" cy="150" r="88"/>', R = '<circle cx="250" cy="150" r="88"/>';
      const cut = `<clipPath id="${key}">${L}</clipPath>`, on = (o, inner) => (o > 0.01 ? `<g fill="${INK.blue}" fill-opacity="${0.5 * o}">${inner}</g>` : '');
      body += `<defs>${cut}<mask id="${key}l"><rect width="400" height="300" fill="#fff"/><g fill="#000">${R}</g></mask><mask id="${key}r"><rect width="400" height="300" fill="#fff"/><g fill="#000">${L}</g></mask><mask id="${key}o"><rect width="400" height="300" fill="#fff"/><g fill="#000">${L}${R}</g></mask></defs>
        <rect x="22" y="36" width="356" height="228" rx="10" fill="#fff" stroke="#9db4d6" stroke-width="1.6"/><g fill="#d6e8ff">${L}</g><g fill="#c9efe9" fill-opacity=".8">${R}</g>
        ${f.out > 0.01 ? `<rect x="23" y="37" width="354" height="226" rx="9" fill="${INK.blue}" fill-opacity="${0.35 * f.out}" mask="url(#${key}o)"/>` : ''}${on(f.a, `<g mask="url(#${key}l)">${L}</g>`)}${on(f.b, `<g mask="url(#${key}r)">${R}</g>`)}${on(f.both, `<g clip-path="url(#${key})">${R}</g>`)}
        <g fill="none" stroke-width="2.4"><g stroke="${INK.blue}">${L}</g><g stroke="${INK.teal}">${R}</g></g>`;
      const [na, nb] = it.names || ['A', 'B'];
      body += write(108, 18, na, { size: 17, color: INK.blue, weight: 600 }) + write(292, 18, nb, { size: 17, color: INK.teal, weight: 600 });
      [[a, 104], [both, 200], [b, 296]].forEach(([t, x]) => { if (t) body += write(x, 150, t, { size: Math.min(22, 76 / Math.max(1, width(t, 1, 600))), weight: 600 }); });
      if (it.out !== undefined) body += write(200, 251, say(it.out), { size: 15, weight: 600 });
    },
    tree(it) {
      const leaves = [], place = (node, depth) => { node = { ...node, depth, kids: (node.to || []).filter((k) => k.on === undefined || n(k.on) > 0.02).map((k) => place(k, depth + 1)) }; if (node.kids.length) node.y = (node.kids[0].y + node.kids.at(-1).y) / 2; else { node.y = leaves.length; leaves.push(node); } return node; };
      const root = place({ name: '', ...it.tree }, 0), [tx0, ty0, tx1, ty1] = it.place || [14, 34, 386, 266], deep = Math.max(...leaves.map((l) => l.depth)), end = leaves.some((l) => l.end), step = (tx1 - tx0 - (end ? 74 : 0) - 62) / Math.max(1, deep), sx = (d) => tx0 + 31 + d * step, sy = (y) => (leaves.length === 1 ? (ty0 + ty1) / 2 : ty0 + 14 + (y / (leaves.length - 1)) * (ty1 - ty0 - 28));
      const walk = (node) => {
        for (const k of node.kids) {
          const o = k.on === undefined ? 1 : n(k.on), hot = k.hot === undefined ? 0 : n(k.hot), a = [sx(node.depth) + 28, sy(node.y)], b = [sx(k.depth) - 29, sy(k.y)], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          body += `<g opacity="${o}"><path d="${path([a, b])}" stroke="${hot > 0.5 ? INK.blue : '#8ea3bd'}" stroke-width="${2.2 + 2 * hot}"/>`;
          if (k.p !== undefined) { const t = say(k.p), w = width(t, 14, 600) + 10; body += `<rect x="${mid[0] - w / 2}" y="${mid[1] - 10}" width="${w}" height="20" rx="5" fill="#eaf4ff"/>${write(mid[0], mid[1], t, { size: 14, weight: 600, color: hot > 0.5 ? INK.blue : INK.navy })}`; }
          body += tile(sx(k.depth), sy(k.y), 58, 32, say(k.name), hot, 0, { size: 15 });
          if (k.end !== undefined) body += write(sx(k.depth) + 36, sy(k.y), say(k.end), { size: 15, anchor: 'start', weight: 600, color: hot > 0.5 ? INK.blue : INK.navy });
          body += '</g>';
          walk(k);
        }
      };
      body += tile(sx(0), sy(root.y), 58, 32, say(root.name), 0, 0, { size: 15 });
      walk(root);
    },
    band(it) {
      const [a, b] = it.band.map((v) => n(v)), S = (v) => 36 + ((v - a) / (b - a)) * 328, y = it.y || 150, h = 62, from = n(it.from), to = n(it.to), o = it.lit === undefined ? 1 : n(it.lit);
      const small = it.after === undefined ? a : n(it.after);
      body += `<rect x="36" y="${y - h / 2}" width="328" height="${h}" fill="#fff" stroke="#8ea3bd" stroke-width="1.6"/><rect x="36" y="${y - h / 2}" width="${S(small) - 36}" height="${h}" fill="#94a3b8" fill-opacity=".45"/><rect x="${S(from)}" y="${y - h / 2}" width="${Math.max(to > from ? 0 : 3, S(to) - S(from))}" height="${h}" fill="${INK.blue}" fill-opacity="${0.55 * o}"/>`;
      const marks = [...new Set([a, small, from, to, b])].sort((p, q) => p - q);
      let right = Infinity; // labels that are too near move to the left
      marks.map((v) => [v, S(v)]).reverse().forEach(([v, px0]) => { const t = say('[[v|3]]', { v }), px1 = Math.min(px0, right - width(t, 15, 600) / 2 - 5); right = px1 - width(t, 15, 600) / 2; body += `<path d="M${px0},${y + h / 2}v8" stroke="${INK.navy}" stroke-width="2"/>${write(px1, y + h / 2 + 18, t, { size: 15, weight: 600, color: v === from || v === to ? INK.blue : INK.navy })}`; });
      if (it.unit) body += write(200, y + h / 2 + 48, it.unit, { size: 14, color: '#565b63' });
    },
    pascal(it) {
      const N = Math.round(n(it.pascal)), k = it.k === undefined ? -1 : Math.round(n(it.k)), row = it.row === undefined ? N : Math.round(n(it.row)), gap = Math.min(54, 372 / (N + 1)), dy = Math.min(44, 268 / (N + 1)), top = 150 - (dy * N) / 2;
      for (let r = 0; r <= N; r++) for (let c = 0; c <= r; c++) body += tile(200 + (c - r / 2) * gap, top + r * dy, gap - 6, dy - 7, String(calc(`C(${r},${c})`)), r === row && c === k ? 1 : 0, r === row - 1 && (c === k || c === k - 1) ? 1 : 0, { size: 17 });
    }
  };
  function arrow([ax, ay], [bx, by], c) { const a = Math.atan2(by - ay, bx - ax), p = (d) => [bx - 12 * Math.cos(a + d), by - 12 * Math.sin(a + d)]; return `<path d="${path([[bx, by], p(0.45), p(-0.45)], true)}" fill="${c}"/>`; }

  for (const it of scene.items) {
    const kind = Object.keys(KINDS).find((k) => k in it), o = (it.on === undefined ? 1 : Math.min(1, Math.max(0, Number(n(it.on))))) * stepOf(it.step, scope.s);
    if (!kind || o <= 0.02) continue;
    const before = body;
    body = '';
    KINDS[kind](it, ink(it.color), o);
    body = before + (o < 0.99 && body ? `<g opacity="${o.toFixed(2)}">${body}</g>` : body);
  }
  const part = graph ? `<clipPath id="${id}"><rect width="${W}" height="${H}" rx="8"/></clipPath>` : '';
  return `${part}${under}<g${graph ? ` clip-path="url(#${id})"` : ''}>${body}</g>${over}`;
}

/** All numbers a picture knows: the sliders, the counted `vars` and the own functions `fns`. */
export function scopeOf(scene, state) {
  const s = withFunctions(state, scene.fns);
  for (const [k, t] of Object.entries(scene.vars || {})) s[k] = calc(t, s);
  return scene.vars && scene.fns ? withFunctions(s, scene.fns) : s;
}
const canvas = (scene, W, H) => (scene.x && scene.y ? [W, H] : [400, 300]);
/** The picture as a text, for a list of dots and for the check tool. */
export function svgOf(scene, state = {}, W = 900, H = 520) {
  const s = canvas(scene, W, H);
  return `<svg viewBox="0 0 ${s[0]} ${s[1]}" xmlns="http://www.w3.org/2000/svg" font-family='${FONT}'>${draw(scene, scopeOf(scene, { s: 0, ...scene.start, ...state }), s, `pl${++count}`)}</svg>`;
}

/** A living picture. Has the same commands as a 3D scene: state, set, to, dispose. */
export function makePlot(host, scene, { state = {}, label = 'Graph' } = {}) {
  const graph = Boolean(scene.x && scene.y), el = document.createElement('div'), id = `pl${++count}`;
  el.className = `plot ${graph ? 'graph' : 'pic'}`;
  el.innerHTML = `<svg role="img" aria-label="${esc(label)}" font-family='${FONT}'></svg>`;
  host.replaceChildren(el);
  const svg = el.firstChild, me = { state: { s: 0, ...scene.start, ...state }, scene };
  let turn = 0, frame = 0, end = 0, over = false;
  me.redraw = () => {
    const W = el.clientWidth, H = el.clientHeight;
    if (!W || !H || over) return;
    const s = canvas(scene, W, H);
    svg.setAttribute('viewBox', `0 0 ${s[0]} ${s[1]}`);
    try { svg.innerHTML = draw(scene, scopeOf(scene, me.state), s, id); me.error = null; } catch (err) { me.error = err; console.error(err); svg.innerHTML = `<text x="12" y="28" font-size="14" fill="#c0261f">${esc(err.message)}</text>`; }
  };
  const stop = () => { turn++; cancelAnimationFrame(frame); clearTimeout(end); };
  me.set = (o) => { stop(); Object.assign(me.state, o); me.redraw(); };
  me.to = (o, ms = 800) => {
    stop();
    const my = turn, from = { ...me.state }, t0 = performance.now(), keys = Object.keys(o || {}).filter((k) => typeof o[k] === 'number' && typeof from[k] === 'number' && from[k] !== o[k]);
    return new Promise((ok) => {
      const finish = () => { if (my !== turn) return ok(); cancelAnimationFrame(frame); clearTimeout(end); Object.assign(me.state, o); me.redraw(); ok(); };
      if (!keys.length || ms < 30) return finish();
      const tick = (now) => {
        if (my !== turn) return ok();
        const t = Math.min(1, (now - t0) / ms), e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
        if (t >= 1) return finish();
        keys.forEach((k) => { me.state[k] = from[k] + (o[k] - from[k]) * e; });
        me.redraw();
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
      end = setTimeout(finish, ms + 120); // a hidden tab has no frames, the picture still gets to the end
    });
  };
  me.dispose = () => { stop(); over = true; ro.disconnect(); el.remove(); };
  // a point with `drag` moves its slider
  let held = null;
  const xAt = (e) => { const b = svg.getBoundingClientRect(), [a, z] = scene.x.map((v) => calc(v, scopeOf(scene, me.state))); return a + ((e.clientX - b.left - 16) / (b.width - 32)) * (z - a); };
  svg.onpointerdown = (e) => { const g = e.target.closest('[data-drag]'); if (!g || !graph || scene.equal) return; held = g.dataset.drag; svg.setPointerCapture(e.pointerId); e.preventDefault(); };
  svg.onpointermove = (e) => { if (held) me.ondrag?.(held, xAt(e)); };
  svg.onpointerup = svg.onpointercancel = () => { held = null; };
  const ro = new ResizeObserver(me.redraw);
  ro.observe(el);
  me.redraw();
  document.fonts?.ready.then(me.redraw); // the labels are measured again with the right font
  return me;
}
