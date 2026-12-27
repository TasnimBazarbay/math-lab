// Section Cutting Lab: a plane cuts a solid; the section polygon is computed exactly and analysed.
import { Viewer, THREE, M } from './viewer.js';
import { Prims, V, f2 } from './scenes.js';
import { $, esc, tex, icon, icons, slider } from './ui.js';
import * as store from './store.js';

const s3 = Math.sqrt(3);
function makeSolid(id) {
  const P = {}, a = 3;
  if (id === 'cube') {
    const n = ['A', 'B', 'C', 'D'], c = [[0, 0], [a, 0], [a, a], [0, a]];
    c.forEach(([x, y], i) => { P[n[i]] = [x - a / 2, y - a / 2, 0]; P[n[i] + '₁'] = [x - a / 2, y - a / 2, a]; });
    return { P, F: [['A', 'B', 'C', 'D'], ['A₁', 'B₁', 'C₁', 'D₁'], ['A', 'B', 'B₁', 'A₁'], ['B', 'C', 'C₁', 'B₁'], ['C', 'D', 'D₁', 'C₁'], ['D', 'A', 'A₁', 'D₁']] };
  }
  if (id === 'tprism') {
    const c = [[0, 0], [a, 0], [a / 2, (a * s3) / 2]], cx = a / 2, cy = (a * s3) / 6, h = 3.2;
    ['A', 'B', 'C'].forEach((k, i) => { P[k] = [c[i][0] - cx, c[i][1] - cy, 0]; P[k + '₁'] = [c[i][0] - cx, c[i][1] - cy, h]; });
    return { P, F: [['A', 'B', 'C'], ['A₁', 'B₁', 'C₁'], ['A', 'B', 'B₁', 'A₁'], ['B', 'C', 'C₁', 'B₁'], ['C', 'A', 'A₁', 'C₁']] };
  }
  if (id === 'pyramid') {
    const b = 3.2, h = 3.2;
    [['A', 0, 0], ['B', b, 0], ['C', b, b], ['D', 0, b]].forEach(([k, x, y]) => (P[k] = [x - b / 2, y - b / 2, 0]));
    P.S = [0, 0, h];
    return { P, F: [['A', 'B', 'C', 'D'], ['A', 'B', 'S'], ['B', 'C', 'S'], ['C', 'D', 'S'], ['D', 'A', 'S']] };
  }
  // regular tetrahedron DABC
  const e = 3.4, c = [[0, 0], [e, 0], [e / 2, (e * s3) / 2]], cx = e / 2, cy = (e * s3) / 6;
  ['A', 'B', 'C'].forEach((k, i) => (P[k] = [c[i][0] - cx, c[i][1] - cy, 0]));
  P.D = [0, 0, e * Math.sqrt(2 / 3)];
  return { P, F: [['A', 'B', 'C'], ['A', 'B', 'D'], ['B', 'C', 'D'], ['C', 'A', 'D']] };
}
const SOLIDS = { cube: 'Cube', tprism: 'Triangular prism', pyramid: 'Square pyramid', tetra: 'Triangular pyramid (tetrahedron)' };
const edgesOf = (S) => { const set = new Map(); S.F.forEach((f) => f.forEach((a, i) => { const b = f[(i + 1) % f.length], k = [a, b].sort().join('|'); set.set(k, [a, b]); })); return [...set.values()]; };
const mid = (S, a, b) => V.mul(V.add(S.P[a], S.P[b]), 0.5);
const at = (S, a, b, t) => V.add(S.P[a], V.mul(V.sub(S.P[b], S.P[a]), t));
// Presets: three points that define the cutting plane.
const PRESETS = {
  cube: [
    ['Through A, C and B₁', (S) => [S.P.A, S.P.C, S.P['B₁']], 'The plane goes through three face diagonals, so all sides are equal.'],
    ['Diagonal section AA₁C₁C', (S) => [S.P.A, S.P.C, S.P['C₁']], 'The plane contains two parallel side edges.'],
    ['Through the midpoints of six edges', (S) => [mid(S, 'A', 'B'), mid(S, 'B', 'C'), mid(S, 'C', 'C₁')], 'The plane is perpendicular to the cube diagonal and passes through the centre, so it cuts all six faces.'],
    ['Through A, B and the midpoint of CC₁', (S) => [S.P.A, S.P.B, mid(S, 'C', 'C₁')], 'The plane contains edge AB and cuts the opposite face along a segment parallel to AB.'],
    ['Through the midpoints of AB, AD and a point on CC₁', (S) => [mid(S, 'A', 'B'), mid(S, 'A', 'D'), at(S, 'C', 'C₁', 0.75)], 'The plane cuts off corner A and crosses five faces.'],
    ['Horizontal section', (S) => [at(S, 'A', 'A₁', 0.4), at(S, 'B', 'B₁', 0.4), at(S, 'C', 'C₁', 0.4)], 'The plane is parallel to the base.'],
    ['Through vertex A and the midpoints of BB₁ and DD₁', (S) => [S.P.A, mid(S, 'B', 'B₁'), mid(S, 'D', 'D₁')], 'The section passes through the opposite vertex C₁.'],
    ['Through the midpoints of AB, BC and vertex B₁', (S) => [mid(S, 'A', 'B'), mid(S, 'B', 'C'), S.P['B₁']], 'The plane cuts off a triangular pyramid at vertex B.'],
  ],
  tprism: [
    ['Through A, B and C₁', (S) => [S.P.A, S.P.B, S.P['C₁']], 'The plane goes through a base edge and the opposite vertex of the top base.'],
    ['Through edge AA₁ and the midpoint of BC', (S) => [S.P.A, S.P['A₁'], mid(S, 'B', 'C')], 'The plane contains a side edge.'],
    ['Through A, B and the midpoint of CC₁', (S) => [S.P.A, S.P.B, mid(S, 'C', 'C₁')], 'The plane contains a base edge and the midpoint of the opposite side edge.'],
    ['Through the midpoints of AC, BC and B₁', (S) => [mid(S, 'A', 'C'), mid(S, 'B', 'C'), at(S, 'B', 'B₁', 0.9)], 'The plane cuts off corner C of the prism and crosses four faces.'],
    ['Horizontal section', (S) => [at(S, 'A', 'A₁', 0.5), at(S, 'B', 'B₁', 0.5), at(S, 'C', 'C₁', 0.5)], 'The section is parallel to the base and equal to it.'],
  ],
  pyramid: [
    ['Through S, A and C', (S) => [S.P.S, S.P.A, S.P.C], 'A diagonal section through the apex.'],
    ['Horizontal section', (S) => [at(S, 'A', 'S', 0.5), at(S, 'B', 'S', 0.5), at(S, 'C', 'S', 0.5)], 'The section is parallel to the base and similar to it.'],
    ['Through A, B and the midpoint of SC', (S) => [S.P.A, S.P.B, mid(S, 'S', 'C')], 'The plane contains AB ∥ CD, so it cuts face SCD along a segment parallel to CD.'],
    ['Through the midpoints of SA, SB and BC', (S) => [mid(S, 'S', 'A'), mid(S, 'S', 'B'), mid(S, 'B', 'C')], 'MN ∥ AB, so the plane cuts the base along a line parallel to AB; the section crosses the base and three side faces.'],
    ['Through the midpoints of AB, AD and SC', (S) => [mid(S, 'A', 'B'), mid(S, 'A', 'D'), mid(S, 'S', 'C')], 'The plane crosses all five faces of the pyramid.'],
  ],
  tetra: [
    ['Through the midpoints of DA, DB, DC', (S) => [mid(S, 'D', 'A'), mid(S, 'D', 'B'), mid(S, 'D', 'C')], 'Midlines of the side faces: the section is parallel to the base.'],
    ['Through the midpoints of four edges', (S) => [mid(S, 'A', 'B'), mid(S, 'B', 'D'), mid(S, 'D', 'C')], 'The plane is parallel to two skew edges, AD and BC.'],
    ['Through edge AB and the midpoint of DC', (S) => [S.P.A, S.P.B, mid(S, 'D', 'C')], 'The section contains an edge and the midpoint of the opposite edge.'],
    ['Through the midpoints of AB, AC and vertex D', (S) => [mid(S, 'A', 'B'), mid(S, 'A', 'C'), S.P.D], 'The plane passes through vertex D.'],
  ],
};

/* ---------- geometry ---------- */
export function section(S, n, k) {
  const pts = [], eps = 1e-7, add = (p) => { if (!pts.some((q) => V.len(V.sub(p, q)) < 1e-5)) pts.push(p); };
  for (const [a, b] of edgesOf(S)) {
    const p = S.P[a], q = S.P[b], sp = V.dot(n, p) - k, sq = V.dot(n, q) - k;
    if (Math.abs(sp) < eps) add(p);
    if (Math.abs(sq) < eps) add(q);
    if (sp * sq < -eps * eps && Math.abs(sp) > eps && Math.abs(sq) > eps) add(V.add(p, V.mul(V.sub(q, p), sp / (sp - sq))));
  }
  if (pts.length < 3) return null;
  const c = pts.reduce((s, p) => V.add(s, V.mul(p, 1 / pts.length)), [0, 0, 0]);
  const u = V.unit(V.sub(pts[0], c)), w = V.cross(V.unit(n), u);
  pts.sort((p, q) => Math.atan2(V.dot(V.sub(p, c), w), V.dot(V.sub(p, c), u)) - Math.atan2(V.dot(V.sub(q, c), w), V.dot(V.sub(q, c), u)));
  // drop collinear points
  const P = pts.filter((p, i) => { const a = pts[(i - 1 + pts.length) % pts.length], b = pts[(i + 1) % pts.length]; return V.len(V.cross(V.sub(p, a), V.sub(b, p))) > 1e-6; });
  return P.length >= 3 ? P : null;
}
export function analyse(P) {
  const n = P.length, sides = P.map((p, i) => V.len(V.sub(P[(i + 1) % n], p)));
  const ang = P.map((p, i) => { const a = V.sub(P[(i - 1 + n) % n], p), b = V.sub(P[(i + 1) % n], p); return (Math.acos(Math.max(-1, Math.min(1, V.dot(a, b) / (V.len(a) * V.len(b))))) * 180) / Math.PI; });
  let area = [0, 0, 0]; for (let i = 0; i < n; i++) area = V.add(area, V.cross(P[i], P[(i + 1) % n]));
  area = V.len(area) / 2;
  const eq = (x, y) => Math.abs(x - y) < 1e-3 * Math.max(1, x, y);
  const par = (i, j) => V.len(V.cross(V.sub(P[(i + 1) % n], P[i]), V.sub(P[(j + 1) % n], P[j]))) < 1e-4 * sides[i] * sides[j];
  const allEq = sides.every((s) => eq(s, sides[0])), allA = ang.every((x) => eq(x, ang[0]));
  let name, props = [];
  if (n === 3) {
    const [a, b, c] = sides, right = ang.some((x) => Math.abs(x - 90) < 0.05), obt = ang.some((x) => x > 90.05);
    if (allEq) { name = 'Equilateral triangle'; props.push('all sides and angles are equal (60°)'); }
    else if (eq(a, b) || eq(b, c) || eq(a, c)) { name = right ? 'Right isosceles triangle' : 'Isosceles triangle'; props.push('two sides are equal'); }
    else name = right ? 'Right triangle' : 'Scalene triangle';
    props.push(right ? 'it has a right angle' : obt ? 'obtuse' : 'acute');
  } else if (n === 4) {
    const p1 = par(0, 2), p2 = par(1, 3), right = ang.every((x) => Math.abs(x - 90) < 0.05);
    if (p1 && p2) {
      if (right && allEq) name = 'Square'; else if (right) name = 'Rectangle'; else if (allEq) name = 'Rhombus'; else name = 'Parallelogram';
      props.push('opposite sides are parallel and equal');
      if (right) props.push('all angles are right angles');
    } else if (p1 || p2) {
      const [i, j] = p1 ? [1, 3] : [0, 2];
      name = eq(sides[i], sides[j]) ? 'Isosceles trapezoid' : 'Trapezoid';
      props.push('one pair of parallel sides; this happens when the plane cuts two parallel faces');
    } else name = 'General quadrilateral';
  } else if (n === 5) { name = 'Pentagon'; props.push('the plane crosses five faces'); }
  else if (n === 6) { name = allEq && allA ? 'Regular hexagon' : 'Hexagon'; props.push('the plane crosses all six faces'); if (allEq && allA) props.push('all sides are equal, all angles are 120°'); }
  else name = n + '-gon';
  const ppairs = []; for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) if (!(i === 0 && j === n - 1) && par(i, j)) ppairs.push([i, j]);
  if (n > 4 && ppairs.length) props.push(`${ppairs.length} ${ppairs.length === 1 ? 'pair' : 'pairs'} of parallel sides, from parallel faces`);
  return { n, sides, ang, area, per: sides.reduce((a, b) => a + b, 0), name, props };
}
const CAT = (n) => ({ 3: 'Triangle', 4: 'Quadrilateral', 5: 'Pentagon', 6: 'Hexagon' }[n] || n + '-gon');
const ALLNAMES = ['Equilateral triangle', 'Isosceles triangle', 'Right triangle', 'Square', 'Rectangle', 'Rhombus', 'Trapezoid', 'Isosceles trapezoid', 'Parallelogram', 'Pentagon', 'Hexagon', 'Regular hexagon'];

/* ---------- page ---------- */
export function sectionPage(view) {
  let solid = 'cube', S = makeSolid(solid), n = [0, 0, 1], k = 1.2, cutAway = false, mode = 'free', pred = null;
  view.innerHTML = `<div class="head"><div><div class="eyebrow">${icon('scissors')} Cross-section lab</div><h1>Cross-sections of polyhedra</h1><p>Tilt and move the cutting plane: the section polygon, its sides, angles and area are calculated exactly. In "Predict" mode, first answer which shape will appear, and only then look.</p></div>
    <div class="seg" id="scMode"><button data-m="free" class="on">${icon('sliders-horizontal')} Free mode</button><button data-m="pred">${icon('brain')} Predict the section</button></div></div>
  <div class="seg wrap" id="scSolid" style="margin-bottom:12px">${Object.entries(SOLIDS).map(([id, nm]) => `<button data-s="${id}" class="${id === solid ? 'on' : ''}">${nm}</button>`).join('')}</div>
  <div class="demo sclab"><div class="vp" id="scVp" style="min-height:440px"><div class="vp-tools"><button class="btn sm icon" id="scR" aria-label="Reset the camera" data-tip="Reset the camera">${icon('rotate-ccw')}</button></div><span class="vp-hint">Rotate the model · scroll to zoom</span></div>
    <div class="card pan" id="scPan"></div></div>
  <div class="card" id="scInfo" style="margin-top:16px"></div>`;
  icons();
  const v = new Viewer($('scVp'), { pos: [7, 6, 8], target: [0, 1.4, 0], gridSize: 12 });
  $('scR').onclick = () => v.reset();
  const P = new Prims(v.world);
  const center = () => { const ps = Object.values(S.P); return ps.reduce((s, p) => V.add(s, V.mul(p, 1 / ps.length)), [0, 0, 0]); };
  const angles = () => ({ tilt: (Math.acos(Math.max(-1, Math.min(1, n[2]))) * 180) / Math.PI, az: ((Math.atan2(n[1], n[0]) * 180) / Math.PI + 360) % 360, off: k - V.dot(n, center()) });
  const fromAngles = (tilt, az, off) => { const t = (tilt * Math.PI) / 180, a = (az * Math.PI) / 180; n = [Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a), Math.cos(t)]; k = V.dot(n, center()) + off; };
  const setPreset = (i) => { const [a, b, c] = PRESETS[solid][i][1](S); n = V.unit(V.cross(V.sub(b, a), V.sub(c, a))); if (n[2] < -1e-9 || (Math.abs(n[2]) < 1e-9 && n[0] < 0)) n = V.mul(n, -1); k = V.dot(n, a); };
  let sl = {}, hide = false, presetIdx = -1;

  function render() {
    P.clear();
    const poly = section(S, n, k), clip = cutAway ? [new THREE.Plane(M(...n).normalize(), -k)] : [];
    S.F.forEach((f) => { const m = P.poly(f.map((x) => S.P[x]), '#8b5cf6', poly && !hide ? 0.1 : 0.16); m.material.clippingPlanes = clip; });
    edgesOf(S).forEach(([a, b]) => { const r = P.seg(S.P[a], S.P[b], '#c7c9e8', 0.022); r.material.clippingPlanes = clip; });
    if (cutAway) edgesOf(S).forEach(([a, b]) => P.dash(S.P[a], S.P[b], '#4b4f7a'));
    Object.entries(S.P).forEach(([nm, p]) => P.label(p, nm, 'v'));
    // the cutting plane
    const c0 = V.add(center(), V.mul(n, k - V.dot(n, center())));
    P.plane(c0, n, 6.5, '#22d3ee', hide ? 0.16 : 0.07);
    if (poly && !hide) {
      P.poly(poly, '#fbbf24', 0.55);
      poly.forEach((p, i) => { P.seg(p, poly[(i + 1) % poly.length], '#fbbf24', 0.04); P.point(p, null, '#fde68a'); });
    }
    info(poly);
  }
  function info(poly) {
    const box = $('scInfo');
    if (hide) { box.innerHTML = `<p class="muted">${icon('eye-off')} The section is hidden until you answer.</p>`; icons(); return; }
    if (!poly) { box.innerHTML = `<div class="empty" style="border:0;padding:10px">${icon('circle-off')}<p>The plane does not cut the solid in a polygon. Move it closer to the centre.</p></div>`; icons(); return; }
    const A = analyse(poly), L = 'PQRSTUVW';
    const pr = presetIdx >= 0 ? PRESETS[solid][presetIdx] : null;
    box.innerHTML = `<div class="scres"><div><div class="eyebrow">${icon('hexagon')} Section</div><h2>${A.name}</h2><p class="muted">${CAT(A.n)} · ${A.n} vertices${A.n === 3 ? '' : A.n === 4 ? '' : ''} · ${A.props.join(', ')}.</p>
      ${pr ? `<p class="small"><b>${esc(pr[0])}.</b> ${esc(pr[2])}</p>` : ''}
      <div class="grid g3" style="margin-top:10px"><div class="stat"><small>Perimeter</small><b>${f2(A.per, 2)}</b></div><div class="stat"><small>Area</small><b>${f2(A.area, 2)}</b></div><div class="stat"><small>Sum of angles</small><b>${f2(A.ang.reduce((a, b) => a + b, 0), 0)}°</b></div></div></div>
      <div><table class="tbl"><tr><th>Side</th><th>Length</th><th>Angle at the vertex</th></tr>${A.sides.map((s, i) => `<tr><td>${L[i]}${L[(i + 1) % A.n]}</td><td>${f2(s, 3)}</td><td>${L[i]}: ${f2(A.ang[i], 1)}°</td></tr>`).join('')}</table></div></div>
      <details style="margin-top:12px"><summary>${icon('book-open')} How a section is built</summary><ol class="small"><li>Section segments are drawn only on faces: join two points that lie in one face.</li><li>If the plane cuts two parallel faces, the segments are parallel (property of parallel planes).</li><li>To find a point on an edge, extend the section line until it meets the line of the edge in the plane of a face (the trace method).</li><li>A section has no more sides than the solid has faces: 3 to 6 for a cube, 3 or 4 for a tetrahedron.</li></ol><p class="small muted">The edge of the cube/prism/pyramid here is about 3 units; the calculation uses the exact coordinates of the vertices.</p></details>`;
    icons();
  }
  function panel() {
    const a = angles();
    if (mode === 'free') {
      $('scPan').innerHTML = `<h3 style="margin-bottom:10px">Cutting plane</h3>
      <label class="ctl" data-c="tilt"><span>Tilt from horizontal <b></b></span><input type="range" min="0" max="89" step="0.5" value="${a.tilt}"></label>
      <label class="ctl" data-c="az"><span>Tilt direction <b></b></span><input type="range" min="0" max="359" step="1" value="${a.az}"></label>
      <label class="ctl" data-c="off"><span>Shift from the centre <b></b></span><input type="range" min="-3" max="3" step="0.02" value="${a.off}"></label>
      <label class="chk"><input type="checkbox" id="scCut" ${cutAway ? 'checked' : ''}> Cut off part of the solid</label>
      <h3 style="margin:14px 0 8px;font-size:15px">Ready sections</h3><div class="plist">${PRESETS[solid].map((p, i) => `<button class="chip ${i === presetIdx ? 'on' : ''}" data-p="${i}">${esc(p[0])}</button>`).join('')}</div>`;
      sl = {};
      ['tilt', 'az', 'off'].forEach((id) => { const lab = $('scPan').querySelector(`[data-c="${id}"]`); sl[id] = slider(lab.querySelector('input'), (x) => id === 'off' ? f2(x) : f2(x, 1) + '°', () => { presetIdx = -1; $('scPan').querySelectorAll('[data-p]').forEach((b) => b.classList.remove('on')); fromAngles(sl.tilt.v, sl.az.v, sl.off.v); render(); }); });
      $('scCut').onchange = (e) => { cutAway = e.target.checked; render(); };
      $('scPan').querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { presetIdx = +b.dataset.p; setPreset(presetIdx); const q = angles(); sl.tilt.set(q.tilt); sl.az.set(q.az); sl.off.set(q.off); $('scPan').querySelectorAll('[data-p]').forEach((x) => x.classList.toggle('on', x === b)); render(); }));
    } else predPanel();
  }
  function predPanel() {
    const all = Object.keys(PRESETS).flatMap((s) => PRESETS[s].map((_, i) => [s, i]));
    const pick = all.filter(([s]) => s === solid);
    const [s, i] = pick[Math.floor(Math.random() * pick.length)];
    presetIdx = i; setPreset(i); hide = true; cutAway = false;
    const A = analyse(section(S, n, k));
    let opts = [A.name]; const pool = ALLNAMES.filter((x) => x !== A.name && (solid !== 'tetra' || /triang|square|rectang|rhomb|parallelog|trapez/i.test(x)));
    while (opts.length < 4) { const x = pool[Math.floor(Math.random() * pool.length)]; if (!opts.includes(x)) opts.push(x); }
    opts = opts.sort(() => Math.random() - 0.5);
    pred = { A, opts };
    $('scPan').innerHTML = `<h3>${icon('brain')} Predict the section</h3><p class="small muted">The plane is shown in light blue. Which shape will the section be? <b>${esc(PRESETS[s][i][0])}</b>.</p>
      <div class="cha">${opts.map((o, j) => `<button class="opt" data-o="${j}"><span class="l">${String.fromCharCode(65 + j)}</span>${esc(o)}</button>`).join('')}</div><div class="qfb" id="scFb"></div>
      <div class="btns" style="margin-top:10px"><button class="btn p" id="scNext" hidden>${icon('shuffle')} Next section</button></div><p class="small faint" style="margin-top:10px">Correct predictions: ${store.get().sections}</p>`;
    icons();
    $('scPan').querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => {
      const ok = opts[+b.dataset.o] === A.name;
      $('scPan').querySelectorAll('[data-o]').forEach((x) => { x.disabled = true; if (opts[+x.dataset.o] === A.name) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      $('scFb').className = 'qfb on ' + (ok ? 'ok' : 'no');
      $('scFb').innerHTML = ok ? `<b>Correct!</b> ${esc(PRESETS[s][i][2])}` : `<b>Not quite.</b> The result is a <b>${esc(A.name)}</b>. ${esc(PRESETS[s][i][2])}`;
      store.sectionOk(ok);
      reveal();
      $('scNext').hidden = false;
    }));
    $('scNext').onclick = predPanel;
    render();
  }
  function reveal() {
    hide = false;
    const kk = k, k0 = k + 2.5, t0 = performance.now();
    const step = (t) => { const p = Math.min(1, (t - t0) / 900), e = 1 - (1 - p) ** 3; k = k0 + (kk - k0) * e; render(); if (p < 1 && view.isConnected) requestAnimationFrame(step); else { k = kk; render(); } };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) render(); else requestAnimationFrame(step);
  }
  $('scSolid').onclick = (e) => { const b = e.target.closest('[data-s]'); if (!b) return; solid = b.dataset.s; S = makeSolid(solid); $('scSolid').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); presetIdx = 0; setPreset(0); hide = false; panel(); render(); };
  $('scMode').onclick = (e) => { const b = e.target.closest('[data-m]'); if (!b) return; mode = b.dataset.m; $('scMode').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); hide = false; if (mode === 'free') { presetIdx = 0; setPreset(0); } panel(); render(); };
  presetIdx = 0; setPreset(0); panel(); render();
}
