// Build Your Own Geometry: a playground with points, lines, planes, vectors and solids.
import { Viewer, THREE, M, toMath } from './viewer.js';
import { Prims, V, f2, tc } from './scenes.js';
import { $, esc, tex, icon, icons, toast } from './ui.js';
import * as store from './store.js';

const KEY = 'stereolab-build';
const TYPES = {
  point: { n: 'Point', i: 'circle-dot', keys: ['p'] }, line: { n: 'Line', i: 'minus', keys: ['p1', 'p2'] }, plane: { n: 'A plane', i: 'square', keys: ['p'] },
  vector: { n: 'Vector', i: 'move-up-right', keys: ['a', 'b'] }, cube: { n: 'Cube', i: 'box', keys: ['c'] }, pyramid: { n: 'Pyramid', i: 'pyramid', keys: ['c'] }, prism: { n: 'Prism', i: 'triangle', keys: ['c'] },
};
const PAL = ['#a78bfa', '#22d3ee', '#f472b6', '#fbbf24', '#34d399', '#60a5fa', '#fb923c'];
const KEYN = { p: 'Point', p1: 'Point 1', p2: 'Point 2', a: 'Start', b: 'End', c: 'Base centre' };
const vt = (a) => `(${a.map((x) => f2(x)).join(',\\ ')})`;
const deg = (r) => (r * 180) / Math.PI;
const LET = 'ABCDEFGHKLMNPQRST';

const PRESETS = {
  skew: { n: 'Skew lines', o: [{ type: 'line', name: 'a', color: '#a78bfa', p1: [-2, 0, 0.5], p2: [2, 0, 0.5] }, { type: 'line', name: 'b', color: '#22d3ee', p1: [0, -2, 2.5], p2: [0, 2, 2.5] }] },
  perp: { n: 'Perpendicular to a plane', o: [{ type: 'plane', name: 'α', color: '#8b5cf6', p: [0, 0, 0], n: [0, 0, 1] }, { type: 'line', name: 'l', color: '#fbbf24', p1: [0.5, 0.5, 0], p2: [0.5, 0.5, 3] }, { type: 'point', name: 'M', color: '#f472b6', p: [-2, 1, 2] }] },
  cube: { n: 'Cube and a cutting plane', o: [{ type: 'cube', name: 'Cube', color: '#8b5cf6', c: [0, 0, 0], s: 3 }, { type: 'plane', name: 'β', color: '#22d3ee', p: [0, 0, 1.5], n: [1, 1, 1] }] },
  vec: { n: 'Vectors from one point', o: [{ type: 'vector', name: 'a', color: '#a78bfa', a: [0, 0, 0], b: [3, 0, 1] }, { type: 'vector', name: 'b', color: '#22d3ee', a: [0, 0, 0], b: [0, 2, 2] }] },
};

export function buildPage(view) {
  let objs = [], sel = null, other = null, nextId = 1, moveMode = 'xy', snap = true;
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s?.objs) { objs = s.objs; nextId = Math.max(0, ...objs.map((o) => o.id)) + 1; } } catch {}
  if (!objs.length) objs = PRESETS.skew.o.map((o) => ({ ...structuredClone(o), id: nextId++ }));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ objs })); } catch {} };

  view.innerHTML = `<div class="head"><div><div class="eyebrow">${icon('drafting-compass')} Builder</div><h1>Build your own geometry</h1><p>Add points, lines, planes, vectors and polyhedra. Drag points with the mouse or a finger, edit coordinates and compare two objects: parallelism, perpendicularity, angles, distances and intersection points are calculated for you.</p></div></div>
  <div class="bld">
    <div class="card btool"><div class="eyebrow">${icon('plus')} Add</div><div class="badd">${Object.entries(TYPES).map(([k, t]) => `<button class="btn sm" data-add="${k}">${icon(t.i)}${t.n}</button>`).join('')}</div>
      <div class="eyebrow" style="margin-top:14px">${icon('layers')} Objects</div><div class="blist" id="bList"></div>
      <div class="eyebrow" style="margin-top:14px">${icon('sparkles')} Ready scenes</div><div class="plist">${Object.entries(PRESETS).map(([k, p]) => `<button class="chip" data-pre="${k}">${esc(p.n)}</button>`).join('')}</div>
      <button class="btn sm" id="bClear" style="margin-top:10px">${icon('trash-2')} Clear the scene</button></div>
    <div class="bvwrap"><div class="vp" id="bVp" style="min-height:520px"><div class="vp-tools"><div class="seg sm" id="bMove"><button data-m="xy" class="on" data-tip="Move the point horizontally">XY</button><button data-m="z" data-tip="Move the point up and down">Z</button></div><button class="btn sm icon" id="bSnap" aria-label="Snap to grid" data-tip="Snap to a 0.5 grid">${icon('grid-3x3')}</button><button class="btn sm icon" id="bR" aria-label="Reset the camera" data-tip="Reset the camera">${icon('rotate-ccw')}</button></div><span class="vp-hint">The balls are points you can drag · click an object to select it</span></div></div>
    <div class="card bprops" id="bProps"></div>
  </div>
  <div class="card" id="bRel" style="margin-top:16px"></div>`;
  icons();
  const v = new Viewer($('bVp'), { pos: [9, 8, 10], target: [0, 0.8, 0], axes: true, gridSize: 14 });
  $('bR').onclick = () => v.reset();
  const root = new THREE.Group(), hg = new THREE.Group();
  v.world.add(root); v.scene.add(hg);
  const byId = (id) => objs.find((o) => o.id === id);

  /* ---------- drawing ---------- */
  function drawObj(o, P) {
    const c = o.color, on = o.id === sel;
    if (o.type === 'point') P.point(o.p, o.name, c, 'v');
    if (o.type === 'line') { const d = V.sub(o.p2, o.p1); if (V.len(d) > 1e-9) P.line(V.mul(V.add(o.p1, o.p2), 0.5), d, c, o.name, 7); P.seg(o.p1, o.p2, c, on ? 0.06 : 0.045); }
    if (o.type === 'plane') { if (V.len(o.n) > 1e-9) { P.plane(o.p, o.n, 6, c, on ? 0.32 : 0.2, o.name); P.vec(o.p, V.add(o.p, V.mul(V.unit(o.n), 1.2)), c); } }
    if (o.type === 'vector') P.vec(o.a, o.b, c, o.name);
    if (['cube', 'pyramid', 'prism'].includes(o.type)) solid(o).F.forEach((f, i, F) => { const S = solid(o); P.poly(f.map((k) => S.P[k]), c, on ? 0.22 : 0.12); f.forEach((k, j) => P.seg(S.P[k], S.P[f[(j + 1) % f.length]], on ? '#fff' : '#c7c9e8', 0.02)); });
  }
  function solid(o) {
    const [x, y, z] = o.c, P = {};
    if (o.type === 'cube') { const h = o.s / 2; [[-h, -h], [h, -h], [h, h], [-h, h]].forEach(([u, w], i) => { P['b' + i] = [x + u, y + w, z]; P['t' + i] = [x + u, y + w, z + o.s]; }); return { P, F: [['b0', 'b1', 'b2', 'b3'], ['t0', 't1', 't2', 't3'], ['b0', 'b1', 't1', 't0'], ['b1', 'b2', 't2', 't1'], ['b2', 'b3', 't3', 't2'], ['b3', 'b0', 't0', 't3']] }; }
    if (o.type === 'pyramid') { const h = o.a / 2; [[-h, -h], [h, -h], [h, h], [-h, h]].forEach(([u, w], i) => (P['b' + i] = [x + u, y + w, z])); P.s = [x, y, z + o.h]; return { P, F: [['b0', 'b1', 'b2', 'b3'], ['b0', 'b1', 's'], ['b1', 'b2', 's'], ['b2', 'b3', 's'], ['b3', 'b0', 's']] }; }
    const r = o.a / Math.sqrt(3); [0, 1, 2].forEach((i) => { const t = -Math.PI / 2 + (i * 2 * Math.PI) / 3; P['b' + i] = [x + r * Math.cos(t), y + r * Math.sin(t), z]; P['t' + i] = [x + r * Math.cos(t), y + r * Math.sin(t), z + o.h]; });
    return { P, F: [['b0', 'b1', 'b2'], ['t0', 't1', 't2'], ['b0', 'b1', 't1', 't0'], ['b1', 'b2', 't2', 't1'], ['b2', 'b0', 't0', 't2']] };
  }
  const hgeo = new THREE.SphereGeometry(0.16, 18, 12);
  function render() {
    root.children.slice().forEach((g) => { root.remove(g); new Prims(g).clear(); });
    hg.clear();
    objs.forEach((o) => {
      const g = new THREE.Group(); root.add(g);
      drawObj(o, new Prims(g));
      g.traverse((m) => (m.userData.oid = o.id));
      TYPES[o.type].keys.forEach((k) => {
        const on = o.id === sel, h = new THREE.Mesh(hgeo, new THREE.MeshStandardMaterial({ color: tc(on ? '#fde68a' : o.color), emissive: tc(on ? '#fbbf24' : o.color), emissiveIntensity: on ? 0.9 : 0.4, transparent: true, opacity: on ? 0.95 : 0.6 }));
        h.position.copy(M(...o[k])); h.scale.setScalar(on ? 1.15 : 0.8); h.userData = { oid: o.id, key: k }; hg.add(h);
      });
    });
    save();
  }

  /* ---------- panels ---------- */
  function list() {
    $('bList').innerHTML = objs.length ? objs.map((o) => `<button class="bitem ${o.id === sel ? 'on' : ''}" data-id="${o.id}"><i style="background:${o.color}"></i>${icon(TYPES[o.type].i)}<b>${esc(o.name)}</b><small>${TYPES[o.type].n}</small></button>`).join('') : '<p class="small faint">The scene is empty: add an object.</p>';
    $('bList').querySelectorAll('[data-id]').forEach((b) => (b.onclick = () => select(+b.dataset.id)));
    icons();
  }
  function props() {
    const o = byId(sel), box = $('bProps');
    if (!o) { box.innerHTML = `<div class="empty" style="border:0;padding:12px">${icon('mouse-pointer-click')}<p>Choose an object in the list or click it in 3D to see and change its properties.</p></div>`; icons(); return; }
    const num = (path, val, lbl, step = 0.5) => `<label class="bnum"><span>${lbl}</span><input class="field num" type="number" step="${step}" value="${f2(val)}" data-path="${path}"></label>`;
    const coords = TYPES[o.type].keys.map((k) => `<div class="ctl"><span>${KEYN[k]}</span><div class="vrow">${[0, 1, 2].map((j) => num(k + '.' + j, o[k][j], 'xyz'[j])).join('')}</div></div>`).join('');
    const extra = o.type === 'plane' ? `<div class="ctl"><span>Normal vector ${tex('\\vec n')}</span><div class="vrow">${[0, 1, 2].map((j) => num('n.' + j, o.n[j], 'xyz'[j])).join('')}</div></div>`
      : o.type === 'cube' ? `<div class="vrow">${num('s', o.s, 'Edge')}</div>` : ['pyramid', 'prism'].includes(o.type) ? `<div class="vrow">${num('a', o.a, 'Side')}${num('h', o.h, 'Height')}</div>` : '';
    box.innerHTML = `<div class="eyebrow">${icon(TYPES[o.type].i)} ${TYPES[o.type].n}</div>
      <div class="bname"><input class="field" id="bName" value="${esc(o.name)}" maxlength="12" aria-label="Object name"><input type="color" id="bCol" value="${o.color}" aria-label="Object colour" data-tip="Colour"></div>
      ${coords}${extra}<div class="bcalc">${calc(o)}</div>
      <div class="btns" style="margin-top:10px"><button class="btn sm" id="bDup">${icon('copy')} Copy</button><button class="btn sm" id="bDel" style="color:var(--bad)">${icon('trash-2')} Delete</button></div>`;
    icons();
    $('bName').oninput = (e) => { o.name = e.target.value || '?'; render(); list(); rel(); };
    $('bCol').oninput = (e) => { o.color = e.target.value; render(); list(); };
    box.querySelectorAll('[data-path]').forEach((inp) => inp.addEventListener('input', () => {
      const x = parseFloat(inp.value); if (!isFinite(x)) return;
      const [k, j] = inp.dataset.path.split('.'), lim = (y) => Math.max(-8, Math.min(8, y));
      if (j != null) o[k][+j] = lim(x); else o[k] = Math.max(0.2, Math.min(8, x));
      render(); box.querySelector('.bcalc').innerHTML = calc(o); rel();
    }));
    $('bDel').onclick = () => { objs = objs.filter((x) => x.id !== o.id); if (other === o.id) other = null; sel = null; refresh(); };
    $('bDup').onclick = () => { const c = structuredClone(o); c.id = nextId++; c.name = o.name + "'"; TYPES[c.type].keys.forEach((k) => (c[k] = V.add(c[k], [1, 1, 0]))); objs.push(c); store.built(); select(c.id); };
  }
  function calc(o) {
    if (o.type === 'point') return `<p>${tex(o.name + vt(o.p))}</p><p class="small muted">Distance to the origin: ${tex('|OP|=' + f2(V.len(o.p), 3))}</p>`;
    if (o.type === 'line') { const d = V.sub(o.p2, o.p1); if (V.len(d) < 1e-9) return '<p class="bad">The points are the same, so the line is not defined.</p>'; return `<p>Direction vector ${tex('\\vec d=' + vt(d))}</p><div class="kd">${tex(`\\frac{x-${f2(o.p1[0])}}{${f2(d[0])}}=\\frac{y-${f2(o.p1[1])}}{${f2(d[1])}}=\\frac{z-${f2(o.p1[2])}}{${f2(d[2])}}`)}</div><p class="small muted">Length of the segment between the points: ${f2(V.len(d), 3)}</p>`; }
    if (o.type === 'plane') { const n = o.n, d = -V.dot(n, o.p); if (V.len(n) < 1e-9) return '<p class="bad">The normal vector cannot be zero.</p>'; return `<p>Equation of the plane:</p><div class="kd">${tex(`${f2(n[0])}x${n[1] < 0 ? '' : '+'}${f2(n[1])}y${n[2] < 0 ? '' : '+'}${f2(n[2])}z${d < 0 ? '' : '+'}${f2(d)}=0`)}</div><p class="small muted">Distance from the origin: ${f2(Math.abs(d) / V.len(n), 3)}</p>`; }
    if (o.type === 'vector') { const d = V.sub(o.b, o.a); return `<p>${tex(`\\vec{${o.name}}=${vt(d)}`)}</p><p>${tex(`|\\vec{${o.name}}|=\\sqrt{${d.map((x) => f2(x) + '^2').join('+')}}=${f2(V.len(d), 3)}`)}</p>`; }
    if (o.type === 'cube') return `<p>${tex(`V=a^3=${f2(o.s ** 3, 3)}`)}</p><p>${tex(`S=6a^2=${f2(6 * o.s * o.s, 3)}`)}</p><p>${tex(`d=a\\sqrt3=${f2(o.s * Math.sqrt(3), 3)}`)}</p>`;
    if (o.type === 'pyramid') return `<p>${tex(`V=\\tfrac13a^2h=${f2((o.a * o.a * o.h) / 3, 3)}`)}</p><p>Apothem ${tex(`\\sqrt{h^2+(a/2)^2}=${f2(Math.hypot(o.h, o.a / 2), 3)}`)}</p><p>Side edge ${tex(`\\sqrt{h^2+a^2/2}=${f2(Math.sqrt(o.h * o.h + (o.a * o.a) / 2), 3)}`)}</p>`;
    return `<p>${tex(`V=\\tfrac{\\sqrt3}{4}a^2h=${f2((Math.sqrt(3) / 4) * o.a * o.a * o.h, 3)}`)}</p><p>A regular triangular prism, side edges ⟂ base.</p>`;
  }

  /* ---------- relations between two objects ---------- */
  const lineOf = (o) => o.type === 'line' ? { p: o.p1, d: V.sub(o.p2, o.p1) } : o.type === 'vector' ? { p: o.a, d: V.sub(o.b, o.a) } : null;
  function relation(A, B) {
    if (!A || !B) return null;
    const lA = lineOf(A), lB = lineOf(B), r = { html: '', make: null };
    const isP = (o) => o.type === 'point', isPl = (o) => o.type === 'plane';
    if ([A, B].some((o) => ['cube', 'pyramid', 'prism'].includes(o.type))) { r.html = 'For polyhedra, see the properties in the panel on the right. You can compare points, lines, vectors and planes.'; return r; }
    if (isP(A) && isP(B)) { const d = V.len(V.sub(B.p, A.p)), m = V.mul(V.add(A.p, B.p), 0.5); r.html = `Distance ${tex(`${A.name}${B.name}=${f2(d, 3)}`)}. Midpoint of the segment: ${tex(vt(m))}.`; r.make = ['Mark the midpoint', { type: 'point', p: m }]; return r; }
    if (isP(A) !== isP(B) && (lA || lB)) { const P0 = isP(A) ? A : B, L = lA || lB, t = V.dot(V.sub(P0.p, L.p), L.d) / V.dot(L.d, L.d), F = V.add(L.p, V.mul(L.d, t)), d = V.len(V.sub(P0.p, F)); r.html = d < 1e-9 ? 'The point lies on the line.' : `Distance from the point to the line: ${tex(f2(d, 3))}. Foot of the perpendicular: ${tex(vt(F))}.`; if (d > 1e-9) r.make = ['Build the foot of the perpendicular', { type: 'point', p: F }]; return r; }
    if (isP(A) !== isP(B)) { const P0 = isP(A) ? A : B, Pl = isPl(A) ? A : B, n = Pl.n, s = V.dot(n, V.sub(P0.p, Pl.p)) / V.len(n), F = V.sub(P0.p, V.mul(V.unit(n), s)); r.html = Math.abs(s) < 1e-9 ? 'The point lies in the plane.' : `Distance from the point to the plane: ${tex(`\\rho=\\frac{|\\vec n\\cdot\\overrightarrow{M_0P}|}{|\\vec n|}=${f2(Math.abs(s), 3)}`)}. Foot of the perpendicular: ${tex(vt(F))}.`; if (Math.abs(s) > 1e-9) r.make = ['Build the projection of the point', { type: 'point', p: F }]; return r; }
    if (lA && lB) {
      const c = V.cross(lA.d, lB.d), w = V.sub(lB.p, lA.p), ang = deg(Math.acos(Math.min(1, Math.abs(V.dot(lA.d, lB.d)) / (V.len(lA.d) * V.len(lB.d)))));
      if (A.type === 'vector' && B.type === 'vector') { const a = lA.d, b = lB.d, dot = V.dot(a, b), full = deg(Math.acos(Math.max(-1, Math.min(1, dot / (V.len(a) * V.len(b)))))); r.html = `${tex(`\\vec{${A.name}}\\cdot\\vec{${B.name}}=${f2(dot, 3)}`)}, the angle between the vectors is ${tex(f2(full, 2) + '^\\circ')}. ${V.len(c) < 1e-9 ? 'The vectors are <b>collinear</b>.' : Math.abs(dot) < 1e-9 ? 'The vectors are <b>perpendicular</b>.' : ''}`; return r; }
      if (V.len(c) < 1e-9) { const d = V.len(V.cross(w, lA.d)) / V.len(lA.d); r.html = d < 1e-9 ? 'The lines <b>coincide</b>.' : `Lines <b>are parallel</b>: the direction vectors are collinear. The distance between them is ${tex(f2(d, 3))}.`; return r; }
      const trip = V.dot(w, c);
      if (Math.abs(trip) < 1e-6 * Math.max(1, V.len(c))) { const t = V.dot(V.cross(w, lB.d), c) / V.dot(c, c), X = V.add(lA.p, V.mul(lA.d, t)); r.html = `Lines <b>intersect</b> at the point ${tex(vt(X))} at an angle of ${tex(f2(ang, 2) + '^\\circ')}${Math.abs(ang - 90) < 1e-6 ? ' so they are <b>perpendicular</b>' : ''}.`; r.make = ['Mark the intersection point', { type: 'point', p: X }]; return r; }
      r.html = `Lines <b>are skew</b>: the scalar triple product is ${tex(`(\\overrightarrow{M_1M_2},\\vec d_1,\\vec d_2)=${f2(trip, 3)}\\ne0`)}. The angle between them is ${tex(f2(ang, 2) + '^\\circ')}${Math.abs(ang - 90) < 1e-6 ? ' (perpendicular)' : ''}, the distance is ${tex(`\\frac{|(\\overrightarrow{M_1M_2},\\vec d_1,\\vec d_2)|}{|\\vec d_1\\times\\vec d_2|}=${f2(Math.abs(trip) / V.len(c), 3)}`)}.`;
      return r;
    }
    if ((lA && isPl(B)) || (lB && isPl(A))) {
      const L = lA || lB, Pl = isPl(A) ? A : B, n = Pl.n, dn = V.dot(L.d, n), s = V.dot(n, V.sub(L.p, Pl.p));
      if (Math.abs(dn) < 1e-9) { r.html = Math.abs(s) < 1e-9 ? 'The line <b>lies</b> in the plane.' : `Line <b>parallel</b> to the plane (${tex('\\vec d\\cdot\\vec n=0')}). Distance ${tex(f2(Math.abs(s) / V.len(n), 3))}.`; return r; }
      const t = -s / dn, X = V.add(L.p, V.mul(L.d, t)), th = deg(Math.asin(Math.min(1, Math.abs(dn) / (V.len(L.d) * V.len(n)))));
      r.html = `Line <b>meets</b> the plane at the point ${tex(vt(X))}. The angle between the line and the plane is ${tex(f2(th, 2) + '^\\circ')}${Math.abs(th - 90) < 1e-6 ? ' so the line is <b>perpendicular</b> to the plane' : ''}.`;
      r.make = ['Mark the intersection point', { type: 'point', p: X }];
      return r;
    }
    if (isPl(A) && isPl(B)) {
      const c = V.cross(A.n, B.n);
      if (V.len(c) < 1e-9) { const d = Math.abs(V.dot(A.n, V.sub(B.p, A.p))) / V.len(A.n); r.html = d < 1e-9 ? 'The planes <b>coincide</b>.' : `Planes <b>are parallel</b>, the distance between them is ${tex(f2(d, 3))}.`; return r; }
      const ang = deg(Math.acos(Math.min(1, Math.abs(V.dot(A.n, B.n)) / (V.len(A.n) * V.len(B.n))))), k1 = V.dot(A.n, A.p), k2 = V.dot(B.n, B.p);
      const X = V.mul(V.add(V.mul(V.cross(B.n, c), k1), V.mul(V.cross(c, A.n), k2)), 1 / V.dot(c, c));
      r.html = `Planes <b>intersect</b> along a line with direction ${tex('\\vec n_1\\times\\vec n_2=' + vt(c))} through the point ${tex(vt(X))}. The angle between the planes is ${tex(f2(ang, 2) + '^\\circ')}${Math.abs(ang - 90) < 1e-6 ? ' so they are <b>perpendicular</b>' : ''}.`;
      r.make = ['Build the line of intersection', { type: 'line', p1: V.sub(X, V.mul(V.unit(c), 2)), p2: V.add(X, V.mul(V.unit(c), 2)) }];
      return r;
    }
    return null;
  }
  function rel() {
    const A = byId(sel), box = $('bRel');
    if (!A) { box.innerHTML = `<h3>${icon('git-compare')} Compare objects</h3><p class="small muted">Choose an object, then a second one in the list below, and find out how they lie.</p>`; icons(); return; }
    const opts = objs.filter((o) => o.id !== A.id);
    if (!opts.some((o) => o.id === other)) other = opts[0]?.id ?? null;
    const r = relation(A, byId(other));
    box.innerHTML = `<h3>${icon('git-compare')} Compare: <b>${esc(A.name)}</b> and <select class="field" id="bOther" style="display:inline-block;width:auto;min-height:34px">${opts.map((o) => `<option value="${o.id}" ${o.id === other ? 'selected' : ''}>${esc(o.name)} (${TYPES[o.type].n.toLowerCase()})</option>`).join('')}</select></h3>
      ${opts.length ? `<p>${r?.html || ''}</p>${r?.make ? `<button class="btn sm p" id="bMake">${icon('plus')} ${r.make[0]}</button>` : ''}` : '<p class="small muted">Add a second object to compare.</p>'}`;
    icons();
    $('bOther')?.addEventListener('change', (e) => { other = +e.target.value; rel(); });
    if ($('bMake')) $('bMake').onclick = () => { add(r.make[1].type, r.make[1]); toast('Object built', 'plus'); };
  }
  const refresh = () => { render(); list(); props(); rel(); };
  const select = (id) => { if (sel !== id && sel != null && id != null) other = sel; sel = id; refresh(); };
  function add(type, init = {}) {
    const used = new Set(objs.map((o) => o.name)), nm = type === 'plane' ? ['α', 'β', 'γ', 'δ', 'π'].find((x) => !used.has(x)) || 'π' + nextId : type === 'line' ? ['a', 'b', 'c', 'l', 'm', 'k'].find((x) => !used.has(x)) || 'l' + nextId : type === 'vector' ? ['a', 'b', 'c', 'u', 'v', 'w'].find((x) => !used.has(x)) || 'v' + nextId : type === 'point' ? [...LET].find((x) => !used.has(x)) || 'P' + nextId : TYPES[type].n;
    const r = () => Math.round((Math.random() * 4 - 2) * 2) / 2;
    const def = { point: { p: [r(), r(), Math.abs(r()) + 0.5] }, line: { p1: [r(), -2, 1], p2: [r(), 2, 1.5] }, plane: { p: [0, 0, 1], n: [0, 0.4, 1] }, vector: { a: [0, 0, 0], b: [r() || 2, r() || 1, 2] }, cube: { c: [0, 0, 0], s: 2.5 }, pyramid: { c: [0, 0, 0], a: 3, h: 3 }, prism: { c: [0, 0, 0], a: 3, h: 2.5 } }[type];
    const o = { id: nextId++, type, name: nm, color: PAL[objs.length % PAL.length], ...structuredClone(def), ...structuredClone(init) };
    if (init.type) o.type = init.type;
    objs.push(o); store.built();
    select(o.id);
  }

  /* ---------- interaction ---------- */
  view.querySelectorAll('[data-add]').forEach((b) => (b.onclick = () => add(b.dataset.add)));
  view.querySelectorAll('[data-pre]').forEach((b) => (b.onclick = () => { objs = PRESETS[b.dataset.pre].o.map((o) => ({ ...structuredClone(o), id: nextId++ })); sel = objs[0].id; other = objs[1]?.id; refresh(); }));
  $('bClear').onclick = () => { objs = []; sel = other = null; refresh(); };
  $('bMove').onclick = (e) => { const b = e.target.closest('[data-m]'); if (!b) return; moveMode = b.dataset.m; $('bMove').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); };
  $('bSnap').classList.add('on'); $('bSnap').onclick = () => { snap = !snap; $('bSnap').classList.toggle('on', snap); toast(snap ? 'Snap to grid is on' : 'Snap to grid is off', 'grid-3x3'); };
  const rc = new THREE.Raycaster(), pl = new THREE.Plane(), hit = new THREE.Vector3();
  const ray = (e) => { const r = v.el.getBoundingClientRect(); rc.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), v.camera); return rc; };
  let drag = null, moved = false;
  v.el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.vp-tools')) return;
    const h = ray(e).intersectObjects(hg.children, false)[0];
    if (!h) return;
    drag = h.object.userData; moved = false; v.controls.enabled = false;
    const p = h.object.position.clone();
    if (moveMode === 'xy') pl.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), p);
    else { const d = new THREE.Vector3(); v.camera.getWorldDirection(d); d.y = 0; if (d.lengthSq() < 1e-6) d.set(0, 0, 1); pl.setFromNormalAndCoplanarPoint(d.normalize().negate(), p); }
    if (sel !== drag.oid) { sel = drag.oid; list(); props(); rel(); }
    v.el.setPointerCapture(e.pointerId); e.preventDefault();
  });
  v.el.addEventListener('pointermove', (e) => {
    if (!drag) { v.el.style.cursor = ray(e).intersectObjects(hg.children, false)[0] ? 'grab' : ''; return; }
    if (!ray(e).ray.intersectPlane(pl, hit)) return;
    const o = byId(drag.oid), old = o[drag.key];
    let p = toMath(hit).map((x) => Math.max(-7, Math.min(7, x)));
    if (snap) p = p.map((x) => Math.round(x * 2) / 2);
    if (moveMode === 'xy') p[2] = old[2]; else { p[0] = old[0]; p[1] = old[1]; }
    if (V.len(V.sub(p, old)) < 1e-9) return;
    o[drag.key] = p; moved = true;
    render();
    $('bProps').querySelectorAll(`[data-path^="${drag.key}."]`).forEach((inp) => (inp.value = f2(p[+inp.dataset.path.split('.')[1]])));
    const c = $('bProps').querySelector('.bcalc'); if (c) c.innerHTML = calc(o);
    rel();
  });
  const end = () => { if (drag) { drag = null; v.controls.enabled = true; render(); } };
  v.el.addEventListener('pointerup', end); v.el.addEventListener('pointercancel', end);
  v.onClick((e) => {
    if (moved) { moved = false; return; }
    const h = ray(e).intersectObjects([...hg.children, ...root.children], true).find((x) => x.object.userData.oid != null && x.object.visible);
    select(h ? h.object.userData.oid : null);
  });
  refresh();
}
