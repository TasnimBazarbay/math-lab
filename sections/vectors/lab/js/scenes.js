// 3D primitives (math coordinates, z up) and the interactive lesson demonstrations.
import { Viewer, THREE, M, label, rod, disposeTree, themeEdge } from './viewer.js';
import { $, esc, rich, tex, slider, icons } from './ui.js';

/* ---------- vector helpers (arrays) ---------- */
export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]), unit: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  det: (a, b, c) => a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]),
};
const deg = (r) => (r * 180) / Math.PI, rad = (d) => (d * Math.PI) / 180;
export const f2 = (x, d = 2) => { let s = (+x).toFixed(d); if (s.includes('.')) s = s.replace(/\.?0+$/, ''); return s === '-0' ? '0' : s; };
const vt = (a) => `(${a.map((x) => f2(x)).join(',\\ ')})`;
const angleBetween = (u, v) => deg(Math.acos(Math.min(1, Math.abs(V.dot(u, v)) / (V.len(u) * V.len(v) || 1))));
const perpTo = (n) => V.unit(Math.abs(n[2]) < 0.9 ? V.cross([0, 0, 1], n) : V.cross([1, 0, 0], n));

/* ---------- primitives ---------- */
// The light theme (Math Lab style, sky-blue scenes) needs deeper colours than the old dark palette.
const LIGHT = { '#e0e7ff': '#1e3a5f', '#c7c9e8': '#1e3a5f', '#fff': '#0c4c6e', '#ffffff': '#0c4c6e', '#a5b4fc': '#3b5b9a', '#4b4f7a': '#7b8aa8', '#a78bfa': '#6d28d9', '#8b5cf6': '#2f63e0',
  '#3b82f6': '#0e8f9c', '#22d3ee': '#0369a1', '#f472b6': '#db2777', '#34d399': '#047857', '#fbbf24': '#d97706', '#fde68a': '#b45309', '#f87171': '#dc2626', '#c4b5fd': '#7c3aed',
  '#a5f3fc': '#0e7490', '#86efac': '#15803d', '#f9a8d4': '#be185d', '#94a3b8': '#64748b', '#60a5fa': '#1d4ed8', '#6366f1': '#4338ca', '#67e8f9': '#0e7490' };
export const tc = (c) => (c && document.documentElement.dataset.theme === 'light' ? LIGHT[String(c).toLowerCase()] || c : c);
export class Prims {
  constructor(group) { this.g = group; }
  clear() { this.g.children.slice().forEach((c) => { this.g.remove(c); disposeTree(c); }); }
  add(o) { this.g.add(o); return o; }
  label(p, text, cls = 't', color) { color = tc(color); const l = label(text, cls); l.position.copy(M(...p)); if (color) l.element.style.color = color; return this.add(l); }
  point(p, name, color = '#fbbf24', cls = 'v') {
    color = tc(color);
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 18, 12), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.6 }));
    m.position.copy(M(...p)); this.add(m);
    if (name) this.label(p, name, cls);
    return m;
  }
  seg(a, b, color = '#e0e7ff', r = 0.028) { color = tc(color); return this.add(rod(M(...a), M(...b), r, new THREE.MeshBasicMaterial({ color }), 8)); }
  dash(a, b, color = '#a5b4fc') {
    color = tc(color);
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([M(...a), M(...b)]), new THREE.LineDashedMaterial({ color, dashSize: 0.14, gapSize: 0.09 }));
    l.computeLineDistances(); return this.add(l);
  }
  line(p, d, color, name, len = 7) {
    const u = V.unit(d), a = V.add(p, V.mul(u, -len)), b = V.add(p, V.mul(u, len));
    this.seg(a, b, color, 0.035);
    if (name) this.label(V.add(p, V.mul(u, len * 0.85)), name, 't', color);
  }
  plane(c, n, size = 7, color = '#8b5cf6', opacity = 0.22, name, u0) {
    color = tc(color);
    n = V.unit(n); const u = u0 ? V.unit(V.sub(u0, V.mul(n, V.dot(u0, n)))) : perpTo(n), v = V.cross(n, u), h = size / 2;
    const pts = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([s, t]) => V.add(c, V.add(V.mul(u, s), V.mul(v, t))));
    this.poly(pts, color, opacity);
    const e = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts.map((p) => M(...p))), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.7 }));
    this.add(e);
    if (name) this.label(pts[2], name, 't', color);
    return { u, v, n, pts };
  }
  poly(pts, color, opacity = 0.3) {
    color = tc(color);
    const c = pts.reduce((s, p) => V.add(s, V.mul(p, 1 / pts.length)), [0, 0, 0]), arr = [];
    for (let i = 0; i < pts.length; i++) arr.push(...M(...c).toArray(), ...M(...pts[i]).toArray(), ...M(...pts[(i + 1) % pts.length]).toArray());
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals();
    return this.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, emissive: color, emissiveIntensity: 0.15 })));
  }
  vec(a, b, color = '#22d3ee', name) {
    color = tc(color);
    const d = V.sub(b, a), L = V.len(d);
    if (L < 1e-6) { this.point(a, name, color); return; }
    const u = V.unit(d), head = Math.min(0.35, L * 0.35), base = V.sub(b, V.mul(u, head));
    this.seg(a, base, color, 0.04);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, head, 16), new THREE.MeshBasicMaterial({ color }));
    cone.position.copy(M(...V.add(base, V.mul(u, head / 2))));
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), M(...u).normalize());
    this.add(cone);
    if (name) this.label(V.add(V.mul(V.add(a, b), 0.5), [0, 0, 0.15]), name, 't', color);
  }
  arc(c, u, v, r = 0.8, color = '#f472b6', name) {
    color = tc(color);
    u = V.unit(u); v = V.unit(v);
    const ang = Math.acos(Math.max(-1, Math.min(1, V.dot(u, v))));
    if (ang < 1e-3) return;
    const w = V.unit(V.sub(v, V.mul(u, V.dot(u, v)))), pts = [];
    for (let i = 0; i <= 32; i++) { const t = (ang * i) / 32; pts.push(M(...V.add(c, V.add(V.mul(u, r * Math.cos(t)), V.mul(w, r * Math.sin(t)))))); }
    this.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color })));
    if (name) this.label(V.add(c, V.mul(V.unit(V.add(u, v)), r * 1.35)), name, 't', color);
  }
  right(c, u, v, s = 0.3, color = '#fbbf24') {
    color = tc(color);
    u = V.mul(V.unit(u), s); v = V.mul(V.unit(v), s);
    const p = [V.add(c, u), V.add(V.add(c, u), v), V.add(c, v)];
    this.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(p.map((q) => M(...q))), new THREE.LineBasicMaterial({ color })));
  }
}

/* ---------- demo definitions ---------- */
const C = { a: '#a78bfa', b: '#22d3ee', c: '#f472b6', g: '#34d399', y: '#fbbf24', r: '#f87171', al: '#8b5cf6', be: '#3b82f6' };
const R = (id, label, min, max, step, v, fmt) => ({ k: 'range', id, label, min, max, step, v, fmt });

export const DEMOS = {
  axioms: {
    title: 'Axiom A1: three points and a plane', cam: [7, -8, 6],
    controls: [R('d', 'Distance of C from line AB', 0, 3, 0.05, 1.6, (x) => f2(x)), R('t', 'Position of C along AB', -2.5, 2.5, 0.05, 0.4, (x) => f2(x))],
    build(P, v) {
      const A = [-2.2, 0, 1], B = [2.2, 0, 1], Cp = [v.t, v.d, 1 + v.d * 0.4];
      P.line(A, [1, 0, 0], '#e0e7ff', 'AB', 4.2);
      P.point(A, 'A'); P.point(B, 'B'); P.point(Cp, 'C', C.c);
      if (v.d < 0.04) {
        [0, 60, 120].forEach((a, i) => P.plane([0, 0, 1], [0, Math.sin(rad(a)), Math.cos(rad(a))], 6, [C.al, C.be, C.c][i], 0.14, null, [1, 0, 0]));
        return '<b>Points A, B, C lie on one line.</b> Infinitely many planes pass through them; three are shown. The condition of axiom A1 is not met.';
      }
      const n = V.cross(V.sub(B, A), V.sub(Cp, A));
      P.plane([0, v.d / 2, 1 + v.d * 0.2], n, 7, C.al, 0.24, 'α', [1, 0, 0]);
      return '<b>A, B, C are not on one line.</b> By axiom A1 exactly one plane α passes through them. By axiom A2 the whole line AB lies in α.';
    },
  },
  lines: {
    title: 'How two lines lie', cam: [8, -7, 6],
    controls: [
      { k: 'seg', id: 'mode', label: 'Example', opts: [['int', 'Intersect'], ['par', 'Parallel'], ['skew', 'Skew']], v: 'skew', preset: { int: { h: 0, th: 60 }, par: { h: 1.6, th: 0 }, skew: { h: 1.6, th: 60 } } },
      R('h', 'Height of line b above a', 0, 3, 0.05, 1.6, (x) => f2(x)), R('th', 'Turn angle of b', 0, 180, 1, 60, (x) => x + '°'), R('s', 'Shift of b along a', -3, 3, 0.1, 0, (x) => f2(x)),
    ],
    build(P, v) {
      const pa = [0, 0, 1], da = [1, 0, 0], pb = [v.s, 0, 1 + v.h], db = [Math.cos(rad(v.th)), Math.sin(rad(v.th)), 0];
      const cr = V.cross(da, db), par = V.len(cr) < 1e-3, trip = Math.abs(V.det(V.sub(pb, pa), da, db));
      let rel, extra = '';
      if (par && v.h < 1e-3) rel = 'coincide';
      else if (par) { rel = 'are parallel'; P.plane([v.s, 0, 1 + v.h / 2], [0, 1, 0], 7, C.al, 0.14, null, [1, 0, 0]); P.dash([v.s, 0, 1], pb, C.g); extra = `Distance between them: <b>${f2(v.h)}</b>.`; }
      else if (trip < 1e-3) { rel = 'intersect'; P.plane([v.s, 0, 1], [0, 0, 1], 7, C.al, 0.14); P.point([v.s, 0, 1], 'M', C.y); }
      else { rel = 'are skew'; P.plane([0, 0, 1], [0, 0, 1], 7, C.al, 0.1, 'α ∋ a'); P.seg([v.s, 0, 1], pb, C.g, 0.03); P.point([v.s, 0, 1], null, C.g); P.point(pb, null, C.g); extra = `The common perpendicular (green) gives the distance <b>${f2(v.h)}</b>.`; }
      P.line(pa, da, C.a, 'a'); P.line(pb, db, C.b, 'b');
      const ang = par ? 0 : Math.min(v.th, 180 - v.th);
      return `Lines <b>${rel}</b>. Angle between them: <b>${f2(ang, 1)}°</b>. ${extra}<div class="kd">${tex('(\\overrightarrow{M_1M_2},\\vec d_1,\\vec d_2)=' + f2(trip * Math.sign(V.det(V.sub(pb, pa), da, db) || 1)))}</div>`;
    },
  },
  lineplane: {
    title: 'Line and plane', cam: [8, -7, 6],
    controls: [R('phi', 'Slope of the line to the plane', 0, 90, 1, 35, (x) => x + '°'), R('h', 'Height of a point of the line', 0, 3, 0.05, 2, (x) => f2(x)), R('psi', 'Direction seen from above', 0, 360, 1, 30, (x) => x + '°')],
    build(P, v) {
      P.plane([0, 0, 0], [0, 0, 1], 9, C.al, 0.2, 'α');
      const d = [Math.cos(rad(v.phi)) * Math.cos(rad(v.psi)), Math.cos(rad(v.phi)) * Math.sin(rad(v.psi)), -Math.sin(rad(v.phi))], Q = [0, 0, v.h];
      P.line(Q, d, C.b, 'a', 6);
      const dn = V.dot(d, [0, 0, 1]);
      if (Math.abs(dn) > 1e-4) { const t = v.h / -d[2], X = V.add(Q, V.mul(d, t)); P.point(X, 'M', C.y); return `Line <b>meets</b> the plane at point M. ${tex('\\vec d\\cdot\\vec n=' + f2(dn))} ≠ 0.`; }
      if (v.h < 1e-3) return `Line <b>lies in the plane</b>: all its points belong to α. ${tex('\\vec d\\cdot\\vec n=0')}.`;
      P.line([0, 0, 0], d, C.g, 'b ⊂ α', 6); P.dash(Q, [0, 0, 0], C.g);
      return `Line <b>is parallel to the plane</b>: it is parallel to line b, which lies in α (the test). ${tex('\\vec d\\cdot\\vec n=0')}.`;
    },
  },
  planes: {
    title: 'Two planes', cam: [9, -8, 6],
    controls: [R('d', 'Height of plane β', 0.3, 4, 0.05, 2, (x) => f2(x)), R('psi', 'Tilt of plane β', 0, 60, 1, 0, (x) => x + '°'), { k: 'chk', id: 'g', label: 'Cutting plane γ', v: true }],
    build(P, v) {
      P.plane([0, 0, 0], [0, 0, 1], 8, C.al, 0.2, 'α', [1, 0, 0]);
      const n = [0, Math.sin(rad(v.psi)), Math.cos(rad(v.psi))];
      P.plane([0, 0, v.d], n, 8, C.be, 0.22, 'β', [1, 0, 0]);
      if (v.g) {
        P.plane([0, 0, v.d / 2], [1, 0, 0.0001], 7, C.c, 0.12, 'γ', [0, 1, 0]);
        P.seg([0, -4, 0], [0, 4, 0], C.y, 0.04);
        const u = V.cross([1, 0, 0], n); P.seg(V.add([0, 0, v.d], V.mul(V.unit(u), -4)), V.add([0, 0, v.d], V.mul(V.unit(u), 4)), C.y, 0.04);
      }
      if (v.psi === 0) { P.seg([2.8, 2.8, 0], [2.8, 2.8, v.d], C.g, 0.035); return `Planes <b>are parallel</b>: ${tex('\\alpha: z=0')}, ${tex('\\beta: z=' + f2(v.d))}. Distance ${tex('\\rho=' + f2(v.d))}.` + (v.g ? ' The cutting plane γ cuts them along parallel lines (yellow).' : ''); }
      const y0 = (v.d * Math.cos(rad(v.psi))) / Math.sin(rad(v.psi));
      if (Math.abs(y0) < 6) P.seg([-4, y0, 0], [4, y0, 0], C.r, 0.05);
      return `Planes <b>intersect</b> along a line (red): ${Math.abs(y0) < 6 ? 'y = ' + f2(y0) + ', z = 0' : 'it is off the screen'}. By axiom A3 the common points form a whole line.` + (v.g ? ' The lines of intersection with γ are no longer parallel.' : '');
    },
  },
  perp: {
    title: 'Test for a line perpendicular to a plane', cam: [7, -7, 6],
    controls: [R('tau', 'Tilt from the vertical', 0, 60, 1, 25, (x) => x + '°'), R('psi', 'Direction of the tilt', 0, 360, 1, 40, (x) => x + '°')],
    build(P, v) {
      P.plane([0, 0, 0], [0, 0, 1], 8, C.al, 0.2, 'α', [1, 0, 0]);
      const d = [Math.sin(rad(v.tau)) * Math.cos(rad(v.psi)), Math.sin(rad(v.tau)) * Math.sin(rad(v.psi)), Math.cos(rad(v.tau))];
      P.seg([0, 0, 0], V.mul(d, 4), C.y, 0.045); P.label(V.mul(d, 4.2), 'l', 't', C.y);
      P.line([0, 0, 0], [1, 0, 0], C.b, 'b', 3.8); P.line([0, 0, 0], [0.5, 1, 0], C.c, 'c', 3.8);
      P.point([0, 0, 0], 'O', C.y);
      const a1 = 90 - angleBetween(d, [0, 0, 1]) * 0 , ab = 180 - deg(Math.acos(V.dot(d, [1, 0, 0]))) , aB = deg(Math.acos(V.dot(d, [1, 0, 0]))), aC = deg(Math.acos(V.dot(d, V.unit([0.5, 1, 0]))));
      P.arc([0, 0, 0], d, [1, 0, 0], 0.9, C.b, f2(aB, 0) + '°'); P.arc([0, 0, 0], d, [0.5, 1, 0], 1.3, C.c, f2(aC, 0) + '°');
      const ok = v.tau === 0;
      return `${tex('\\angle(l,b)=' + f2(aB, 1) + '^\\circ')}, ${tex('\\angle(l,c)=' + f2(aC, 1) + '^\\circ')}. ${ok ? '<b>Both angles are right angles:</b> l is perpendicular to two intersecting lines of the plane, so <b>l ⟂ α</b>.' : 'At least one angle is not a right angle, so l is not perpendicular to α. '}`;
    },
  },
  threeperp: {
    title: 'Theorem of three perpendiculars', cam: [7, -8, 5],
    controls: [R('w', 'Angle of line c with the projection OB', 0, 180, 1, 60, (x) => x + '°'), R('r', 'Length of the projection OB', 1, 4, 0.1, 3, (x) => f2(x)), R('h', 'Length of the perpendicular AO', 1, 4, 0.1, 2.5, (x) => f2(x))],
    build(P, v) {
      P.plane([1.2, 0, 0], [0, 0, 1], 8, C.al, 0.2, 'α', [1, 0, 0]);
      const A = [0, 0, v.h], O = [0, 0, 0], B = [v.r, 0, 0], c = [Math.cos(rad(v.w)), Math.sin(rad(v.w)), 0];
      P.seg(A, O, C.r, 0.04); P.seg(A, B, C.y, 0.04); P.seg(O, B, C.g, 0.04); P.line(B, c, C.b, 'c', 3);
      P.right(O, [0, 0, 1], [1, 0, 0], 0.3, C.r);
      P.point(A, 'A'); P.point(O, 'O', C.r, 'h'); P.point(B, 'B', C.y, 'apex');
      const aOB = Math.min(v.w, 180 - v.w), aAB = angleBetween(c, V.sub(A, B));
      const toO = [-1, 0, 0], toA = V.unit(V.sub(A, B)), c1 = V.dot(c, toO) < 0 ? V.mul(c, -1) : c, c2 = V.dot(c, toA) < 0 ? V.mul(c, -1) : c;
      P.arc(B, c1, toO, 0.7, C.g, f2(aOB, 0) + '°'); P.arc(B, c2, toA, 1.1, C.y, f2(aAB, 0) + '°');
      const ok = Math.abs(v.w - 90) < 0.5;
      return `${tex('\\angle(c,OB)=' + f2(aOB, 1) + '^\\circ')}, ${tex('\\angle(c,AB)=' + f2(aAB, 1) + '^\\circ')}. ${ok ? '<b>c ⟂ OB, and so c ⟂ AB</b>: the theorem of three perpendiculars.' : 'Set the angle to 90°: both angles become right angles at the same time.'}<div class="kd">${tex('AB=\\sqrt{AO^2+OB^2}=' + f2(Math.hypot(v.h, v.r)))}</div>`;
    },
  },
  dist: {
    title: 'Distances in space', cam: [8, -8, 6],
    controls: [
      { k: 'seg', id: 'mode', label: 'Type of distance', opts: [['pp', 'Point to plane'], ['pl', 'Plane to plane'], ['sk', 'Skew lines']], v: 'pp' },
      R('x', 'Point P: x', -3, 3, 0.1, 1, (x) => f2(x)), R('y', 'Point P: y', -3, 3, 0.1, 1, (x) => f2(x)), R('z', 'Point P: z', 0.2, 4, 0.1, 2.5, (x) => f2(x)), R('tilt', 'Tilt of the plane', 0, 50, 1, 20, (x) => x + '°'),
      R('k', 'Height of the second plane / line', 0.5, 4, 0.1, 2, (x) => f2(x)), R('th', 'Angle between lines', 10, 170, 1, 60, (x) => x + '°'),
    ],
    show: { x: (v) => v.mode === 'pp', y: (v) => v.mode === 'pp', z: (v) => v.mode === 'pp', tilt: (v) => v.mode === 'pp', k: (v) => v.mode !== 'pp', th: (v) => v.mode === 'sk' },
    build(P, v) {
      if (v.mode === 'pp') {
        const n = [0, Math.sin(rad(v.tilt)), Math.cos(rad(v.tilt))], Pt = [v.x, v.y, v.z], dd = V.dot(n, Pt), F = V.sub(Pt, V.mul(n, dd));
        P.plane([0, 0, 0], n, 8, C.al, 0.22, 'α', [1, 0, 0]);
        P.point(Pt, 'P', C.y); P.point(F, 'H', C.g, 'l'); P.seg(Pt, F, C.g, 0.04); P.right(F, V.sub(Pt, F), perpTo(n), 0.3);
        const a = 0, b = n[1], c = n[2];
        return `A plane ${tex(`${f2(b, 3)}y+${f2(c, 3)}z=0`)}. <div class="kd">${tex(`\\rho=\\frac{|${f2(b, 3)}\\cdot${f2(v.y)}+${f2(c, 3)}\\cdot${f2(v.z)}|}{\\sqrt{${f2(b, 3)}^2+${f2(c, 3)}^2}}=${f2(Math.abs(dd))}`)}</div>`;
      }
      if (v.mode === 'pl') {
        P.plane([0, 0, 0], [0, 0, 1], 7, C.al, 0.2, 'α'); P.plane([0, 0, v.k], [0, 0, 1], 7, C.be, 0.2, 'β');
        P.seg([1, 1, 0], [1, 1, v.k], C.g, 0.04); P.point([1, 1, 0], null, C.g); P.point([1, 1, v.k], null, C.g);
        P.dash([-2, 1.5, 0], [-1, 2.5, v.k], '#94a3b8');
        return `The distance between parallel planes is the length of any common perpendicular: ${tex('\\rho=' + f2(v.k))}. The dashed line is an oblique segment; it is longer.`;
      }
      const db = [Math.cos(rad(v.th)), Math.sin(rad(v.th)), 0];
      P.line([0, 0, 0.5], [1, 0, 0], C.a, 'a'); P.line([0, 0, 0.5 + v.k], db, C.b, 'b');
      P.seg([0, 0, 0.5], [0, 0, 0.5 + v.k], C.g, 0.04); P.point([0, 0, 0.5], 'M', C.g, 'l'); P.point([0, 0, 0.5 + v.k], 'N', C.g, 'l');
      P.right([0, 0, 0.5], [0, 0, 1], [1, 0, 0], 0.3); P.right([0, 0, 0.5 + v.k], [0, 0, -1], db, 0.3);
      P.plane([0, 0, 0.5], [0, 0, 1], 6, C.al, 0.1, 'α ∥ b');
      return `MN is the common perpendicular of lines a and b: ${tex('MN\\perp a,\\ MN\\perp b')}. Distance ${tex('\\rho=MN=' + f2(v.k))}. It equals the distance from line b to the plane α through a parallel to b.`;
    },
  },
  angles: {
    title: 'Angles in space', cam: [8, -7, 6],
    controls: [{ k: 'seg', id: 'mode', label: 'What we measure', opts: [['ll', 'Two lines'], ['lp', 'Line and plane']], v: 'll' }, R('phi', 'Angle', 0, 180, 1, 50, (x) => x + '°'), R('h', 'Height shift of line b', 0, 3, 0.05, 1.5, (x) => f2(x))],
    show: { h: (v) => v.mode === 'll' },
    build(P, v) {
      if (v.mode === 'll') {
        const db = [Math.cos(rad(v.phi)), Math.sin(rad(v.phi)), 0];
        P.line([0, 0, 0.5], [1, 0, 0], C.a, 'a'); P.line([0, 0, 0.5 + v.h], db, C.b, 'b');
        if (v.h > 0.01) { P.line([0, 0, 0.5], db, '#67e8f9', "b'", 4); P.dash([0, 0, 0.5], [0, 0, 0.5 + v.h], '#94a3b8'); }
        const a = Math.min(v.phi, 180 - v.phi);
        P.arc([0, 0, 0.5], [1, 0, 0], v.phi <= 90 ? db : V.mul(db, -1), 1, C.c, f2(a, 0) + '°');
        return `${v.h > 0.01 ? 'The lines are skew. We move b parallel to a point of line a (b′) and measure the angle between intersecting lines.' : 'The lines intersect.'} Angle between the lines: <b>${f2(a, 1)}°</b> (we take the smaller of the two angles).`;
      }
      const t = Math.min(v.phi, 90), d = [Math.cos(rad(t)) * 0.8, Math.cos(rad(t)) * 0.6, Math.sin(rad(t))];
      P.plane([0, 0, 0], [0, 0, 1], 8, C.al, 0.2, 'α');
      P.seg([0, 0, 0], V.mul(d, 4), C.y, 0.045); P.label(V.mul(d, 4.2), 'l', 't', C.y);
      const pr = [d[0], d[1], 0];
      if (V.len(pr) > 1e-3) { P.seg([0, 0, 0], V.mul(V.unit(pr), 4), C.g, 0.03); P.label(V.mul(V.unit(pr), 4.3), 'projection', 't', C.g); P.dash(V.mul(d, 4), [d[0] * 4, d[1] * 4, 0], '#94a3b8'); P.arc([0, 0, 0], pr, d, 1.1, C.c, f2(t, 0) + '°'); }
      P.point([0, 0, 0], 'O', C.y);
      return `The angle between a line and a plane is the angle between the line and its projection: <b>${f2(t, 1)}°</b>.<div class="kd">${tex(`\\sin\\theta=\\frac{|\\vec d\\cdot\\vec n|}{|\\vec d|\\,|\\vec n|}=${f2(Math.sin(rad(t)), 3)}`)}</div>${t === 90 ? 'The line is perpendicular to the plane.' : ''}`;
    },
  },
  dihedral: {
    title: 'The dihedral angle and its plane angle', cam: [6, -8, 5],
    controls: [R('phi', 'Opening (dihedral angle)', 5, 180, 1, 70, (x) => x + '°'), R('x0', 'Point on the edge', -2.5, 2.5, 0.05, 0, (x) => f2(x))],
    build(P, v) {
      const L = 3.2, c = Math.cos(rad(v.phi)), s = Math.sin(rad(v.phi));
      P.poly([[-3, 0, 0], [3, 0, 0], [3, L, 0], [-3, L, 0]], C.al, 0.3); P.poly([[-3, 0, 0], [3, 0, 0], [3, L * c, L * s], [-3, L * c, L * s]], C.be, 0.3);
      P.seg([-3.6, 0, 0], [3.6, 0, 0], C.y, 0.05); P.label([3.8, 0, 0], 'edge', 't', C.y);
      const O = [v.x0, 0, 0], r1 = [0, 1, 0], r2 = [0, c, s];
      P.seg(O, V.add(O, V.mul(r1, 2.4)), C.c, 0.035); P.seg(O, V.add(O, V.mul(r2, 2.4)), C.c, 0.035);
      P.right(O, [1, 0, 0], r1, 0.28); P.right(O, [1, 0, 0], r2, 0.28);
      P.arc(O, r1, r2, 1, C.c, v.phi + '°'); P.point(O, 'O', C.y);
      const between = Math.min(v.phi, 180 - v.phi);
      return `Plane angle: rays from point O of the edge, perpendicular to the edge. Dihedral angle = <b>${v.phi}°</b>; angle between the planes = <b>${between}°</b>. ${v.phi === 90 ? '<b>The planes are perpendicular.</b>' : ''} Move point O: the size does not change, because all plane angles are equal.`;
    },
  },
  perpplanes: {
    title: 'Test for perpendicular planes', cam: [8, -7, 6],
    controls: [R('psi', 'Turn β around line a', 0, 180, 1, 40, (x) => x + '°'), R('tau', 'Tilt of line a', 0, 45, 1, 0, (x) => x + '°')],
    build(P, v) {
      P.plane([0, 0, 0], [0, 0, 1], 8, C.al, 0.2, 'α', [1, 0, 0]);
      const a = [Math.sin(rad(v.tau)), 0, Math.cos(rad(v.tau))], h = [Math.cos(rad(v.psi)), Math.sin(rad(v.psi)), 0];
      const n = V.cross(a, h);
      P.plane(V.mul(a, 1.8), n, 5, C.be, 0.25, 'β', h);
      P.seg([0, 0, 0], V.mul(a, 4), C.y, 0.05); P.label(V.mul(a, 4.2), 'a', 't', C.y);
      const ang = 90 - angleBetween(n, [0, 0, 1]) + angleBetween(n, [0, 0, 1]) - angleBetween(n, [0, 0, 1]);
      const between = deg(Math.acos(Math.min(1, Math.abs(V.dot(V.unit(n), [0, 0, 1])))));
      if (v.tau === 0) P.right([0, 0, 0], [0, 0, 1], h, 0.35);
      return `Angle between α and β: <b>${f2(between, 1)}°</b>. ${v.tau === 0 ? 'Line a ⟂ α and lies in β, so <b>β ⟂ α</b> for any turn, like a door on its hinges.' : 'Line a is no longer perpendicular to α: the test does not work, and the angle depends on the turn.'}`;
    },
  },
  vectors: {
    title: 'Vector lab', cam: [7, -8, 6], axes: true,
    controls: [
      { k: 'seg', id: 'op', label: 'Operation', opts: [['add', 'a + b'], ['sub', 'a − b'], ['mul', 'k · a']], v: 'add' },
      R('ax', 'a: x', -3, 3, 0.1, 2, (x) => f2(x)), R('ay', 'a: y', -3, 3, 0.1, 1, (x) => f2(x)), R('az', 'a: z', -3, 3, 0.1, 1, (x) => f2(x)),
      R('bx', 'b: x', -3, 3, 0.1, -1, (x) => f2(x)), R('by', 'b: y', -3, 3, 0.1, 2, (x) => f2(x)), R('bz', 'b: z', -3, 3, 0.1, 1.5, (x) => f2(x)), R('k', 'k', -2, 2, 0.1, 1.5, (x) => f2(x)),
    ],
    show: { k: (v) => v.op === 'mul', bx: (v) => v.op !== 'mul', by: (v) => v.op !== 'mul', bz: (v) => v.op !== 'mul' },
    build(P, v) {
      const O = [0, 0, 0], a = [v.ax, v.ay, v.az], b = [v.bx, v.by, v.bz];
      P.vec(O, a, C.a, 'a');
      let r, name, t;
      if (v.op === 'add') { P.vec(O, b, C.b, 'b'); r = V.add(a, b); P.dash(a, r); P.dash(b, r); name = 'a+b'; t = `\\vec a+\\vec b=${vt(r)}`; }
      else if (v.op === 'sub') { P.vec(O, b, C.b, 'b'); r = V.sub(a, b); P.vec(b, a, '#f9a8d4'); name = 'a−b'; t = `\\vec a-\\vec b=${vt(r)}`; }
      else { r = V.mul(a, v.k); name = 'k·a'; t = `${f2(v.k)}\\cdot\\vec a=${vt(r)}`; }
      P.vec(O, r, C.y, name);
      return `<div class="kd">${tex(`\\vec a=${vt(a)}`)}${v.op !== 'mul' ? ', ' + tex(`\\vec b=${vt(b)}`) : ''}</div><div class="kd">${tex(t)}</div><div class="kd">${tex(`|${v.op === 'add' ? '\\vec a+\\vec b' : v.op === 'sub' ? '\\vec a-\\vec b' : 'k\\vec a'}|=${f2(V.len(r))}`)}</div>`;
    },
  },
  coplanar: {
    title: 'Collinear and coplanar vectors', cam: [7, -8, 6], axes: true,
    controls: [R('cx', 'c: x', -3, 3, 0.1, 0.5, (x) => f2(x)), R('cy', 'c: y', -3, 3, 0.1, 1, (x) => f2(x)), R('cz', 'c: z', -3, 3, 0.1, 2.5, (x) => f2(x)),
      { k: 'btn', label: 'Make coplanar', set: { cx: 1, cy: 1.5, cz: 2 } }, { k: 'btn', label: 'Make c ∥ a', set: { cx: 3, cy: 1.5, cz: 0 } }],
    build(P, v) {
      const a = [2, 1, 0], b = [0, 1, 2], c = [v.cx, v.cy, v.cz], O = [0, 0, 0];
      P.plane([0.6, 0.6, 0.6], V.cross(a, b), 6, C.al, 0.16, 'plane (a, b)', a);
      P.vec(O, a, C.a, 'a'); P.vec(O, b, C.b, 'b'); P.vec(O, c, C.c, 'c');
      const D = V.det(a, b, c), col = V.len(V.cross(a, c)) < 1e-6;
      const verdict = col ? '<b>c is collinear with a</b> (so all three are coplanar)' : Math.abs(D) < 1e-6 ? '<b>The vectors are coplanar</b>: c lies in the plane of a and b' : '<b>The vectors are not coplanar</b>: c leaves the plane';
      return `<div class="kd">${tex(`\\vec a=(2, 1, 0),\\ \\vec b=(0, 1, 2),\\ \\vec c=${vt(c)}`)}</div><div class="kd">${tex(`\\begin{vmatrix}2&1&0\\\\0&1&2\\\\${f2(v.cx)}&${f2(v.cy)}&${f2(v.cz)}\\end{vmatrix}=${f2(D)}`)}</div>${verdict}.`;
    },
  },
  decomp: {
    title: 'Decomposing into three non-coplanar vectors', cam: [8, -8, 6], axes: true,
    controls: [R('px', 'p: x', -3, 4, 0.1, 3, (x) => f2(x)), R('py', 'p: y', -3, 4, 0.1, 2, (x) => f2(x)), R('pz', 'p: z', -3, 4, 0.1, 2.5, (x) => f2(x))],
    build(P, v) {
      const a = [2, 0, 0], b = [1, 2, 0], c = [0.5, 0.5, 2], p = [v.px, v.py, v.pz], O = [0, 0, 0], D = V.det(a, b, c);
      const x = V.det(p, b, c) / D, y = V.det(a, p, c) / D, z = V.det(a, b, p) / D;
      P.vec(O, a, C.a, 'a'); P.vec(O, b, C.b, 'b'); P.vec(O, c, C.g, 'c'); P.vec(O, p, C.y, 'p');
      const A1 = V.mul(a, x), B1 = V.add(A1, V.mul(b, y));
      P.vec(O, A1, '#c4b5fd'); P.vec(A1, B1, '#a5f3fc'); P.vec(B1, p, '#86efac');
      return `We solve the system with Cramer's rule:<div class="kd">${tex(`\\vec p=${f2(x)}\\,\\vec a${y < 0 ? '' : '+'}${f2(y)}\\,\\vec b${z < 0 ? '' : '+'}${f2(z)}\\,\\vec c`)}</div>The see-through arrows show the "route" x·a → y·b → z·c that leads exactly to the end of p.`;
    },
  },
  coords: {
    title: 'Coordinates of points and vectors', cam: [8, -9, 6], axes: true,
    controls: [{ k: 'nums', id: 'A', label: 'Point A (x, y, z)', v: [1, -2, 3] }, { k: 'nums', id: 'B', label: 'Point B (x, y, z)', v: [4, 2, 3] }],
    build(P, v) {
      const A = v.A, B = v.B, AB = V.sub(B, A), Mid = V.mul(V.add(A, B), 0.5);
      for (const [p, n] of [[A, 'A'], [B, 'B']]) {
        P.point(p, `${n}(${p.map((x) => f2(x)).join(', ')})`, n === 'A' ? C.y : C.c, 'v');
        P.dash(p, [p[0], p[1], 0]); P.dash([p[0], p[1], 0], [p[0], 0, 0]); P.dash([p[0], p[1], 0], [0, p[1], 0]);
      }
      P.vec(A, B, C.b, 'AB'); P.point(Mid, 'M', C.g, 'l');
      if (v.len) { const c1 = [B[0], A[1], A[2]], c2 = [B[0], B[1], A[2]]; P.seg(A, c1, C.r, 0.02); P.seg(c1, c2, C.g, 0.02); P.seg(c2, B, C.a, 0.02); }
      return `<div class="kd">${tex(`\\overrightarrow{AB}=${vt(AB)}`)}</div><div class="kd">${tex(`|\\overrightarrow{AB}|=\\sqrt{${f2(AB[0])}^2+${f2(AB[1])}^2+${f2(AB[2])}^2}=${f2(V.len(AB), 3)}`)}</div><div class="kd">${tex(`M=${vt(Mid)}`)}</div>${v.len ? 'The coloured "route" along the axes shows why the length is the Pythagorean theorem used twice.' : ''}`;
    },
  },
  planeeq: {
    title: 'Equation of a plane and a line', cam: [9, -9, 7], axes: true,
    controls: [{ k: 'nums', id: 'pl', label: 'Plane a, b, c, d', v: [2, -1, 1, -3], n: 4 }, { k: 'nums', id: 'm0', label: 'Point of the line M₀', v: [0, 0, 0] }, { k: 'nums', id: 'dir', label: 'Direction of the line (p, q, r)', v: [1, 1, 1] }],
    build(P, v) {
      const [a, b, c, d] = v.pl, n = [a, b, c], nn = V.dot(n, n);
      if (nn < 1e-9) return '<span style="color:var(--bad)">The coefficients a, b, c cannot all be zero.</span>';
      const c0 = V.mul(n, -d / nn);
      P.plane(c0, n, 8, C.al, 0.22, 'π');
      P.vec(c0, V.add(c0, V.mul(V.unit(n), 1.6)), C.y, 'n');
      const dir = v.dir;
      if (V.len(dir) < 1e-9) return 'The direction vector of the line cannot be zero.';
      P.line(v.m0, dir, C.b, 'l', 8); P.point(v.m0, 'M₀', C.b, 'f');
      const dn = V.dot(dir, n);
      let s = `<div class="kd">${tex(`\\pi:\\ ${f2(a)}x${b < 0 ? '' : '+'}${f2(b)}y${c < 0 ? '' : '+'}${f2(c)}z${d < 0 ? '' : '+'}${f2(d)}=0`)}</div><div class="kd">${tex(`l:\\ \\frac{x-${f2(v.m0[0])}}{${f2(dir[0])}}=\\frac{y-${f2(v.m0[1])}}{${f2(dir[1])}}=\\frac{z-${f2(v.m0[2])}}{${f2(dir[2])}}`)}</div>`;
      if (Math.abs(dn) > 1e-9) {
        const t = -(V.dot(n, v.m0) + d) / dn, X = V.add(v.m0, V.mul(dir, t));
        P.point(X, 'X', C.y, 'apex');
        const th = deg(Math.asin(Math.min(1, Math.abs(dn) / (Math.sqrt(nn) * V.len(dir)))));
        s += `Intersection at ${tex('t=' + f2(t, 3))}: ${tex('X' + vt(X))}. Angle of the line with the plane: <b>${f2(th, 1)}°</b>.`;
      } else s += V.dot(n, v.m0) + d === 0 ? 'The line <b>lies</b> in the plane.' : 'The line is <b>parallel</b> to the plane: ' + tex('\\vec d\\cdot\\vec n=0') + '.';
      s += `<div class="kd">${tex(`\\rho(O,\\pi)=\\frac{|d|}{|\\vec n|}=${f2(Math.abs(d) / Math.sqrt(nn), 3)}`)}</div>`;
      return s;
    },
  },
};

/* ---------- demo host: viewport + controls + live readout ---------- */
export class DemoHost {
  constructor(el, id, preset = {}, opts = {}) {
    const def = DEMOS[id];
    this.def = def; this.id = id;
    this.vals = {};
    def.controls.forEach((c) => c.id && (this.vals[c.id] = Array.isArray(c.v) ? [...c.v] : c.v));
    Object.assign(this.vals, preset);
    if (preset.mode && def.controls[0].preset?.[preset.mode]) Object.assign(this.vals, def.controls[0].preset[preset.mode]);
    el.innerHTML = `<div class="demo"><div class="vp"><div class="vp-tools"><button class="btn sm icon" data-r aria-label="Reset the camera" data-tip="Reset the camera">${'<i data-lucide="rotate-ccw"></i>'}</button></div><span class="vp-hint">Drag to turn</span></div>
      <div class="card pan"><h3 style="margin-bottom:10px">${esc(def.title)}</h3><div class="ctls"></div><div class="read"></div></div></div>`;
    this.view = new Viewer(el.querySelector('.vp'), { pos: def.cam || [8, -8, 6], target: [0, 1, 0], axes: !!def.axes, gridSize: 16, ...opts });
    const camPos = def.cam ? M(...def.cam) : null;
    if (camPos) { this.view.o.pos = camPos.toArray(); this.view.o.target = [0, 1, 0]; this.view.reset(); }
    el.querySelector('[data-r]').onclick = () => this.view.reset();
    this.P = new Prims(this.view.world);
    this.read = el.querySelector('.read');
    this.ctls = el.querySelector('.ctls');
    this.controls();
    this.update();
    icons();
  }
  controls() {
    const def = this.def;
    this.ctls.innerHTML = def.controls.map((c, i) => {
      if (c.k === 'range') return `<label class="ctl" data-c="${c.id}"><span>${esc(c.label)}<b></b></span><input type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${this.vals[c.id]}"></label>`;
      if (c.k === 'seg') return `<div class="ctl"><span>${esc(c.label)}</span><div class="seg" data-s="${c.id}">${c.opts.map(([k, l]) => `<button data-k="${k}" class="${this.vals[c.id] === k ? 'on' : ''}">${esc(l)}</button>`).join('')}</div></div>`;
      if (c.k === 'chk') return `<label class="chk"><input type="checkbox" data-k="${c.id}" ${this.vals[c.id] ? 'checked' : ''}>${esc(c.label)}</label>`;
      if (c.k === 'btn') return `<button class="btn sm" data-b="${i}" style="margin:0 6px 8px 0">${esc(c.label)}</button>`;
      if (c.k === 'nums') return `<div class="ctl"><span>${esc(c.label)}</span><div style="display:flex;gap:6px">${this.vals[c.id].map((x, j) => `<input class="field num" type="number" step="0.5" value="${x}" data-n="${c.id}" data-j="${j}" aria-label="${esc(c.label)} ${j + 1}">`).join('')}</div></div>`;
      return '';
    }).join('');
    this.sl = {};
    this.ctls.querySelectorAll('[data-c]').forEach((lab) => {
      const id = lab.dataset.c, c = def.controls.find((x) => x.id === id);
      const inp = lab.querySelector('input'), deg = String(c.fmt?.(1)).endsWith('°'), stops = deg ? [0, 30, 45, 60, 90, 120, 135, 150, 180] : [-3, -2, -1, 0, 1, 2, 3, 4];
      // while dragging, the slider sticks a little to round values
      this.sl[id] = slider(inp, c.fmt, (x) => { const q = inp.matches(':active') && stops.find((z) => z >= c.min && z <= c.max && Math.abs(z - x) <= (deg ? 2 : 0.08)); if (q || q === 0) { x = q; this.sl[id].set(x); } this.vals[id] = x; this.update(); });
    });
    this.ctls.querySelectorAll('[data-s]').forEach((box) => box.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const id = box.dataset.s, c = def.controls.find((x) => x.id === id);
      this.vals[id] = b.dataset.k;
      box.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      if (c.preset?.[b.dataset.k]) for (const [k, x] of Object.entries(c.preset[b.dataset.k])) { this.vals[k] = x; this.sl[k]?.set(x); }
      this.update();
    }));
    this.ctls.querySelectorAll('[data-k]').forEach((inp) => inp.tagName === 'INPUT' && inp.addEventListener('change', () => { this.vals[inp.dataset.k] = inp.checked; this.update(); }));
    this.ctls.querySelectorAll('[data-b]').forEach((b) => b.addEventListener('click', () => {
      const c = def.controls[+b.dataset.b];
      for (const [k, x] of Object.entries(c.set)) { this.vals[k] = x; this.sl[k]?.set(x); }
      this.update();
    }));
    this.ctls.querySelectorAll('[data-n]').forEach((inp) => inp.addEventListener('input', () => {
      const x = parseFloat(inp.value);
      inp.style.borderColor = isFinite(x) ? '' : 'var(--bad)';
      if (!isFinite(x)) return;
      this.vals[inp.dataset.n][+inp.dataset.j] = Math.max(-20, Math.min(20, x));
      this.update();
    }));
  }
  update() {
    const show = this.def.show || {};
    for (const [id, f] of Object.entries(show)) this.ctls.querySelector(`[data-c="${id}"]`)?.toggleAttribute('hidden', !f(this.vals));
    this.P.clear();
    let html = '';
    try { html = this.def.build(this.P, this.vals); } catch (e) { html = '<span style="color:var(--bad)">Could not build the scene: ' + esc(e.message) + '</span>'; }
    this.read.innerHTML = html;
    this.onChange?.(this.vals);
  }
  /** Set values programmatically (used by animations). */
  set(vals) { Object.assign(this.vals, vals); for (const [k, x] of Object.entries(vals)) this.sl[k]?.set(x); this.update(); }
}
