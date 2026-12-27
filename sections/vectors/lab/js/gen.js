// Random stereometry challenge generators (shared by Challenge Arena, Escape Room and Mission of the Day).
// Every challenge: { type, title, q, kind: 'mc'|'num', o?, a, tol?, why, draw(P), pts }
import { V, f2 } from './scenes.js';

export function rng(seed) {
  if (seed == null) return Math.random;
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const tools = (R) => ({
  ri: (a, b) => a + Math.floor(R() * (b - a + 1)),
  pick: (arr) => arr[Math.floor(R() * arr.length)],
  nz: (a, b) => { let x = 0; while (!x) x = a + Math.floor(R() * (b - a + 1)); return x; },
  shuffle: (arr) => { arr = [...arr]; for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; },
});
const deg = (r) => (r * 180) / Math.PI;
const QUAD = [[1, 2, 2, 3], [2, 3, 6, 7], [1, 4, 8, 9], [4, 4, 7, 9], [2, 6, 9, 11], [6, 6, 7, 11], [2, 10, 11, 15], [1, 12, 12, 17], [3, 4, 12, 13]];
const vt = (a) => `(${a.map((x) => f2(x)).join(',\\ ')})`;
const sgn = (x) => (x < 0 ? '-' : '+');
const planeTex = (n, d) => `${f2(n[0])}x${sgn(n[1])}${f2(Math.abs(n[1]))}y${sgn(n[2])}${f2(Math.abs(n[2]))}z${sgn(d)}${f2(Math.abs(d))}=0`;
export const LEVELS = [['beginner', 'Beginner', 10], ['intermediate', 'Intermediate', 20], ['advanced', 'Advanced', 30]];
export const TYPES = { lines: 'Position of lines', perp: 'Perpendicularity', angle: 'Angles', dist: 'Distances', planes: 'Planes', veclen: 'Length of a vector', theorem: 'Theorems', coplanar: 'Coplanarity' };

/* ---------- cube helper ---------- */
const CUBE = (() => { const a = 3, o = -1.5, n = ['A', 'B', 'C', 'D'], c = [[0, 0], [a, 0], [a, a], [0, a]], P = {};
  c.forEach(([x, y], i) => { P[n[i]] = [x + o, y + o, 0]; P[n[i] + '₁'] = [x + o, y + o, a]; }); return P; })();
const CUBE_E = ['AB', 'BC', 'CD', 'DA', 'A₁B₁', 'B₁C₁', 'C₁D₁', 'D₁A₁', 'AA₁', 'BB₁', 'CC₁', 'DD₁'];
const CUBE_DIAG = ['AC', 'BD', 'A₁C₁', 'B₁D₁', 'AB₁', 'A₁B', 'BC₁', 'B₁C', 'AD₁', 'A₁D', 'CD₁', 'C₁D'];
const sv = (s) => s.match(/[A-Z][₁]?/g);
export function drawCube(P, hi = [], col = ['#fbbf24', '#22d3ee']) {
  const F = [['A', 'B', 'C', 'D'], ['A₁', 'B₁', 'C₁', 'D₁']];
  F.forEach((f) => P.poly(f.map((v) => CUBE[v]), '#8b5cf6', 0.08));
  CUBE_E.forEach((e) => { const [a, b] = sv(e); P.seg(CUBE[a], CUBE[b], '#c7c9e8', 0.02); });
  hi.forEach((e, i) => { const [a, b] = sv(e), u = V.sub(CUBE[b], CUBE[a]); P.line(CUBE[a], u, col[i % 2], e, V.len(u) * 0.9 + 1.2); });
  Object.entries(CUBE).forEach(([n, p]) => P.label(p, n, 'v'));
}
const relation = (p1, d1, p2, d2) => {
  if (V.len(V.cross(d1, d2)) < 1e-9) return V.len(V.cross(V.sub(p2, p1), d1)) < 1e-9 ? 'same' : 'par';
  return Math.abs(V.det(V.sub(p2, p1), d1, d2)) < 1e-9 ? 'int' : 'skew';
};
const RELN = { int: 'Intersect', par: 'Parallel', skew: 'Skew' };

/* ---------- generators ---------- */
const G = {
  lines(L, T) {
    const o = ['Intersect', 'Parallel', 'Skew'];
    if (L === 'beginner') {
      const k = T.pick(['int', 'par', 'skew']), th = T.ri(40, 120), h = k === 'int' ? 0 : T.ri(12, 25) / 10;
      const db = k === 'par' ? [1, 0, 0] : [Math.cos((th * Math.PI) / 180), Math.sin((th * Math.PI) / 180), 0];
      return { title: 'How do the lines lie?', q: 'Rotate the model. How do lines $a$ and $b$ lie?', kind: 'mc', o, a: ['int', 'par', 'skew'].indexOf(k),
        why: { int: 'The lines have a common point, so they intersect (and lie in one plane).', par: 'The lines lie in one plane and do not meet, so they are parallel: their directions are the same.', skew: 'The lines do not meet and are not parallel (their directions are different), so they are not in one plane: they are skew.' }[k],
        draw: (P) => { P.line([0, 0, 1], [1, 0, 0], '#a78bfa', 'a', 5); P.line([0, 0, 1 + h], db, '#22d3ee', 'b', 5); if (h) P.dash([0, 0, 1], [0, 0, 1 + h], '#475569'); } };
    }
    const pool = L === 'advanced' ? [...CUBE_E, ...CUBE_DIAG] : CUBE_E;
    let e1, e2; do { e1 = T.pick(L === 'advanced' ? CUBE_DIAG : CUBE_E); e2 = T.pick(pool); } while (e1 === e2);
    const [a1, b1] = sv(e1), [a2, b2] = sv(e2);
    const k = relation(CUBE[a1], V.sub(CUBE[b1], CUBE[a1]), CUBE[a2], V.sub(CUBE[b2], CUBE[a2]));
    if (k === 'same') return G.lines(L, T);
    const why = { int: `Lines ${e1} and ${e2} lie in one plane and have a common point, so they intersect.`, par: `Lines ${e1} and ${e2} lie in one face (or a diagonal plane) and do not meet, so they are parallel.`, skew: `One line lies in a plane, and the other meets this plane at a point not on the first line. By the test, lines ${e1} and ${e2} are skew.` }[k];
    return { title: 'Lines in a cube', q: `How do the lines $${e1}$ and $${e2}$ lie in the cube $ABCDA_1B_1C_1D_1$?`, kind: 'mc', o, a: ['int', 'par', 'skew'].indexOf(k), why, draw: (P) => drawCube(P, [e1, e2]) };
  },
  perp(L, T) {
    if (L === 'beginner') {
      const yes = T.R() < 0.5, tau = yes ? 0 : T.ri(15, 35), psi = T.ri(0, 359);
      const d = [Math.sin((tau * Math.PI) / 180) * Math.cos((psi * Math.PI) / 180), Math.sin((tau * Math.PI) / 180) * Math.sin((psi * Math.PI) / 180), Math.cos((tau * Math.PI) / 180)];
      const ab = Math.round(deg(Math.acos(Math.abs(d[0])))), ac = Math.round(deg(Math.acos(Math.abs(d[1]))));
      return { title: 'Perpendicular to a plane', q: `Line $l$ makes angles of $${ab}^\\circ$ and $${ac}^\\circ$ with two intersecting lines of a plane. Is $l$ perpendicular to the plane?`, kind: 'mc', o: ['Yes', 'No'], a: yes ? 0 : 1,
        why: yes ? 'Both angles are right angles: $l$ is perpendicular to two intersecting lines of the plane, so by the test $l\\perp\\alpha$.' : 'At least one angle is not $90^\\circ$, so $l$ is not perpendicular to the plane.',
        draw: (P) => { P.plane([0, 0, 0], [0, 0, 1], 7, '#8b5cf6', 0.2, 'α'); P.line([0, 0, 0], [1, 0, 0], '#22d3ee', 'b', 3.5); P.line([0, 0, 0], [0, 1, 0], '#f472b6', 'c', 3.5); P.seg([0, 0, 0], V.mul(d, 3.5), '#fbbf24', 0.045); P.label(V.mul(d, 3.7), 'l', 't', '#fbbf24'); } };
    }
    const n = [T.nz(-3, 3), T.nz(-3, 3), T.nz(-3, 3)], d0 = T.ri(-6, 6), k = T.nz(-2, 2);
    const c = T.pick(['perp', 'par', 'other']);
    let dir;
    if (c === 'perp') dir = V.mul(n, k);
    else if (c === 'par') { dir = V.cross(n, [n[1] === 0 ? 1 : 0, n[1] === 0 ? 0 : 1, 1]); if (V.len(dir) < 1e-9) dir = V.cross(n, [1, 0, 0]); }
    else { do { dir = [T.nz(-3, 3), T.nz(-3, 3), T.nz(-3, 3)]; } while (V.len(V.cross(dir, n)) < 1e-9 || Math.abs(V.dot(dir, n)) < 1e-9); }
    const o = ['Yes, perpendicular', 'No, parallel to the plane or lying in it', 'No, it meets the plane at an angle that is not 90°'];
    return { title: 'A line and a plane in coordinates', q: `The plane $${planeTex(n, d0)}$, the direction vector of the line $\\vec d=${vt(dir)}$. Is the line perpendicular to the plane?`, kind: 'mc', o, a: { perp: 0, par: 1, other: 2 }[c],
      why: `The normal is $\\vec n=${vt(n)}$. ${c === 'perp' ? `$\\vec d=${f2(k)}\\vec n$: the vectors are collinear, so the line is perpendicular to the plane.` : c === 'par' ? `$\\vec d\\cdot\\vec n=${f2(V.dot(dir, n))}=0$, so the line is parallel to the plane (or lies in it).` : `$\\vec d$ is not collinear with $\\vec n$ and $\\vec d\\cdot\\vec n=${f2(V.dot(dir, n))}\\ne0$: the line meets the plane at an acute angle.`}`,
      draw: (P) => { P.plane([0, 0, 0], n, 6, '#8b5cf6', 0.2, 'α'); P.vec([0, 0, 0], V.mul(V.unit(n), 2), '#fbbf24', 'n'); P.line([0, 0, 0], dir, '#22d3ee', 'l', 4); } };
  },
  angle(L, T) {
    if (L === 'beginner') {
      const [h, p] = T.pick([[3, 4], [4, 3], [1, 1], [5, 12], [12, 5], [2, 2], [8, 15]]), ans = deg(Math.atan(h / p));
      const opts = T.shuffle([...new Set([Math.round(ans), Math.round(deg(Math.atan(p / h))), Math.round(ans / 2) + 10, 90 - Math.round(ans / 3)])]).slice(0, 4);
      if (!opts.includes(Math.round(ans))) opts[0] = Math.round(ans);
      return { title: 'The angle between an oblique line and a plane', q: `The perpendicular $AO=${h}$, the projection $OB=${p}$. About what is the angle between the oblique line $AB$ and the plane?`, kind: 'mc', o: opts.map((x) => x + '°'), a: opts.indexOf(Math.round(ans)),
        why: `The angle between the oblique line and the plane is angle $ABO$: $\\tan\\varphi=\\frac{AO}{OB}=\\frac{${h}}{${p}}$, $\\varphi\\approx${f2(ans, 1)}^\\circ$.`,
        draw: (P) => { const s = 3 / Math.max(h, p); P.plane([1, 0, 0], [0, 0, 1], 7, '#8b5cf6', 0.18); P.seg([0, 0, h * s], [0, 0, 0], '#f87171', 0.04); P.seg([0, 0, h * s], [p * s, 0, 0], '#fbbf24', 0.04); P.seg([0, 0, 0], [p * s, 0, 0], '#34d399', 0.04); P.point([0, 0, h * s], 'A'); P.point([0, 0, 0], 'O', '#f87171'); P.point([p * s, 0, 0], 'B', '#fbbf24'); P.arc([p * s, 0, 0], [-1, 0, 0], [-p, 0, h], 0.8, '#f472b6', 'φ'); P.right([0, 0, 0], [0, 0, 1], [1, 0, 0]); } };
    }
    if (L === 'intermediate') {
      let a, b; do { a = [T.ri(-3, 3), T.ri(-3, 3), T.ri(-3, 3)]; b = [T.ri(-3, 3), T.ri(-3, 3), T.ri(-3, 3)]; } while (V.len(a) < 1 || V.len(b) < 1 || V.len(V.cross(a, b)) < 1e-9);
      const ans = deg(Math.acos(Math.abs(V.dot(a, b)) / (V.len(a) * V.len(b))));
      return { title: 'Angle between lines', q: `Find the angle (in degrees, to one decimal place) between lines with direction vectors $\\vec a=${vt(a)}$ and $\\vec b=${vt(b)}$.`, kind: 'num', a: ans, tol: 0.15,
        why: `$\\cos\\varphi=\\frac{|\\vec a\\cdot\\vec b|}{|\\vec a||\\vec b|}=\\frac{|${f2(V.dot(a, b))}|}{${f2(V.len(a), 3)}\\cdot${f2(V.len(b), 3)}}\\approx${f2(Math.cos((ans * Math.PI) / 180), 4)}$, $\\varphi\\approx${f2(ans, 1)}^\\circ$. We need the absolute value because the angle between lines is not more than $90^\\circ$.`,
        draw: (P) => { P.line([0, 0, 1], a, '#a78bfa', 'a', 3.5); P.line([0, 0, 1], b, '#22d3ee', 'b', 3.5); } };
    }
    let d, n; do { d = [T.ri(-3, 3), T.ri(-3, 3), T.nz(-3, 3)]; n = [T.ri(-2, 2), T.ri(-2, 2), T.nz(1, 3)]; } while (V.len(d) < 1 || Math.abs(V.dot(d, n)) < 1e-9);
    const ans = deg(Math.asin(Math.abs(V.dot(d, n)) / (V.len(d) * V.len(n))));
    return { title: 'Angle between a line and a plane', q: `Find the angle (in degrees, to one decimal place) between the line with direction $\\vec d=${vt(d)}$ and the plane $${planeTex(n, 0)}$.`, kind: 'num', a: ans, tol: 0.15,
      why: `$\\sin\\theta=\\frac{|\\vec d\\cdot\\vec n|}{|\\vec d||\\vec n|}=\\frac{${f2(Math.abs(V.dot(d, n)))}}{${f2(V.len(d), 3)}\\cdot${f2(V.len(n), 3)}}$, $\\theta\\approx${f2(ans, 1)}^\\circ$. Sine, not cosine: the angle with the normal and the angle with the plane add up to $90^\\circ$.`,
      draw: (P) => { P.plane([0, 0, 0], n, 6, '#8b5cf6', 0.2, 'α'); P.vec([0, 0, 0], V.mul(V.unit(n), 1.8), '#fbbf24', 'n'); P.line([0, 0, 0], d, '#22d3ee', 'l', 4); } };
  },
  dist(L, T) {
    if (L !== 'advanced') {
      const A = [T.ri(-3, 3), T.ri(-3, 3), T.ri(0, 3)];
      let dv; if (L === 'beginner') { const q = T.pick(QUAD), s = [T.pick([-1, 1]), T.pick([-1, 1]), 1]; dv = T.shuffle(q.slice(0, 3)).map((x, i) => x * s[i]); } else dv = [T.ri(-4, 4), T.ri(-4, 4), T.ri(-3, 3)];
      const B = V.add(A, dv), ans = V.len(dv), sc = 3 / Math.max(3, ...A.map(Math.abs), ...B.map(Math.abs));
      return { title: 'Distance between points', q: `Find the distance between the points $A${vt(A)}$ and $B${vt(B)}$${L === 'beginner' ? '' : ' (to two decimal places)'}.`, kind: 'num', a: ans, tol: L === 'beginner' ? 0.01 : 0.02,
        why: `$AB=\\sqrt{(${f2(dv[0])})^2+(${f2(dv[1])})^2+(${f2(dv[2])})^2}=\\sqrt{${f2(V.dot(dv, dv))}}${Number.isInteger(ans) ? '' : '\\approx'}=${f2(ans)}$.`,
        draw: (P) => { const a = V.mul(A, sc), b = V.mul(B, sc); P.point(a, 'A'); P.point(b, 'B', '#f472b6'); P.seg(a, b, '#22d3ee', 0.035); P.dash(a, [a[0], a[1], 0]); P.dash(b, [b[0], b[1], 0]); }, axes: true };
    }
    const q = T.pick(QUAD.slice(0, 6)), n = [q[0] * T.pick([-1, 1]), q[1] * T.pick([-1, 1]), q[2]], M = [T.ri(-3, 3), T.ri(-3, 3), T.ri(0, 4)], d = T.ri(-12, 12);
    const num = V.dot(n, M) + d, ans = Math.abs(num) / q[3];
    return { title: 'Distance from a point to a plane', q: `Find the distance from the point $M${vt(M)}$ to the plane $${planeTex(n, d)}$ (to two decimal places).`, kind: 'num', a: ans, tol: 0.02,
      why: `$\\rho=\\frac{|${f2(n[0])}\\cdot${f2(M[0])}${sgn(n[1])}${f2(Math.abs(n[1]))}\\cdot${f2(M[1])}+${f2(n[2])}\\cdot${f2(M[2])}${sgn(d)}${f2(Math.abs(d))}|}{\\sqrt{${n[0] ** 2}+${n[1] ** 2}+${n[2] ** 2}}}=\\frac{${f2(Math.abs(num))}}{${q[3]}}\\approx${f2(ans)}$.`,
      draw: (P) => { const u = V.unit(n), c0 = V.mul(u, -d / q[3]); P.plane(V.mul(c0, 0.4), n, 6, '#8b5cf6', 0.2, 'α'); P.point([0, 0, 2], 'M', '#fbbf24'); P.seg([0, 0, 2], V.add([0, 0, 2], V.mul(u, -1.5)), '#34d399', 0.04); } };
  },
  planes(L, T) {
    const n1 = L === 'beginner' ? T.pick([[0, 0, 1], [1, 0, 0], [0, 1, 0]]) : [T.nz(-3, 3), T.ri(-3, 3), T.nz(-3, 3)], d1 = T.ri(-6, 6);
    const opts = L === 'advanced' ? ['Parallel', 'Coincide', 'Perpendicular', 'Intersect at another angle'] : ['Parallel', 'Coincide', 'Intersect'];
    let k = T.pick(L === 'advanced' ? ['par', 'same', 'perp', 'int'] : ['par', 'same', 'int']), n2, d2;
    const m = L === 'beginner' ? 1 : T.nz(-3, 3);
    if (k === 'par') { n2 = V.mul(n1, m); d2 = d1 * m + T.nz(-4, 4); }
    else if (k === 'same') { n2 = V.mul(n1, m); d2 = d1 * m; }
    else if (k === 'perp') { const t = Math.abs(n1[1]) > 0 || Math.abs(n1[0]) > 0 ? [0, 0, 1] : [1, 0, 0]; n2 = V.cross(n1, t); if (V.len(n2) < 1e-9) n2 = V.cross(n1, [0, 1, 0]); d2 = T.ri(-5, 5); }
    else { do { n2 = L === 'beginner' ? T.pick([[0, 0, 1], [1, 0, 0], [0, 1, 0], [1, 0, 1]]) : [T.ri(-3, 3), T.ri(-3, 3), T.nz(-3, 3)]; } while (V.len(V.cross(n1, n2)) < 1e-9 || (L === 'advanced' && Math.abs(V.dot(n1, n2)) < 1e-9)); d2 = T.ri(-5, 5); if (L !== 'advanced' && Math.abs(V.dot(n1, n2)) < 1e-9) k = 'int'; }
    const ans = L === 'advanced' ? { par: 0, same: 1, perp: 2, int: 3 }[k] : { par: 0, same: 1, int: 2, perp: 2 }[k];
    const why = { par: `The normals are collinear ($\\vec n_2=${f2(m)}\\vec n_1$), but the equations are not fully proportional, so the planes are parallel.`, same: `The equations are fully proportional (with factor ${f2(m)}), including the free term, so it is the same plane.`, perp: `The normals are not collinear and $\\vec n_1\\cdot\\vec n_2=0$, so the planes are perpendicular.`, int: `The normals are not collinear, so the planes meet along a line${L === 'advanced' ? `; $\\vec n_1\\cdot\\vec n_2=${f2(V.dot(n1, n2))}\\ne0$, so they are not perpendicular` : ''}.` }[k];
    return { title: 'Two planes', q: `How do the planes $${planeTex(n1, d1)}$ and $${planeTex(n2, d2)}$?`, kind: 'mc', o: opts, a: ans, why,
      draw: (P) => { const c1 = V.mul(n1, -d1 / V.dot(n1, n1)), c2 = V.mul(n2, -d2 / V.dot(n2, n2)); const s = (c) => (V.len(c) > 3 ? V.mul(V.unit(c), 3) : c); P.plane(s(c1), n1, 6, '#8b5cf6', 0.22, 'α'); P.plane(s(c2), n2, 6, '#3b82f6', 0.22, 'β'); } };
  },
  veclen(L, T) {
    if (L === 'beginner') { const q = T.pick(QUAD), v = T.shuffle(q.slice(0, 3)).map((x) => x * T.pick([-1, 1]));
      return { title: 'Length of a vector', q: `Find the length of the vector $\\vec a=${vt(v)}$.`, kind: 'num', a: q[3], tol: 0.01, why: `$|\\vec a|=\\sqrt{${v.map((x) => (x < 0 ? `(${x})^2` : `${x}^2`)).join('+')}}=\\sqrt{${q[3] ** 2}}=${q[3]}$.`, draw: (P) => { const s = 3 / q[3]; P.vec([0, 0, 0], V.mul(v, s), '#22d3ee', 'a'); }, axes: true }; }
    const a = [T.ri(-3, 3), T.ri(-3, 3), T.ri(-3, 3)], b = [T.ri(-3, 3), T.ri(-3, 3), T.ri(-3, 3)];
    if (L === 'intermediate') { const A = a, B = V.add(a, b.map((x) => x || 1)), d = V.sub(B, A), ans = V.len(d);
      return { title: 'Length of a vector from points', q: `$A${vt(A)}$, $B${vt(B)}$. Find $|\\overrightarrow{AB}|$ (to two decimal places).`, kind: 'num', a: ans, tol: 0.02, why: `$\\overrightarrow{AB}=${vt(d)}$, $|\\overrightarrow{AB}|=\\sqrt{${f2(V.dot(d, d))}}\\approx${f2(ans)}$.`, draw: (P) => { const s = 3 / Math.max(3, ...A.map(Math.abs), ...B.map(Math.abs)); P.point(V.mul(A, s), 'A'); P.point(V.mul(B, s), 'B', '#f472b6'); P.vec(V.mul(A, s), V.mul(B, s), '#22d3ee', 'AB'); }, axes: true }; }
    const r = V.sub(V.mul(a, 2), b), ans = V.len(r);
    return { title: 'Length of a linear combination', q: `$\\vec a=${vt(a)}$, $\\vec b=${vt(b)}$. Find $|2\\vec a-\\vec b|$ (to two decimal places).`, kind: 'num', a: ans, tol: 0.02, why: `$2\\vec a-\\vec b=${vt(r)}$, its length is $\\sqrt{${f2(V.dot(r, r))}}\\approx${f2(ans)}$.`, draw: (P) => { const s = 3 / Math.max(3, V.len(r), V.len(a) * 2, V.len(b)); P.vec([0, 0, 0], V.mul(a, 2 * s), '#a78bfa', '2a'); P.vec(V.mul(a, 2 * s), V.mul(r, s), '#f472b6', '−b'); P.vec([0, 0, 0], V.mul(r, s), '#fbbf24', '2a−b'); }, axes: true };
  },
  theorem(L, T) {
    const TH = ['Test for a line parallel to a plane', 'Test for parallel planes', 'Test for a line perpendicular to a plane', 'Theorem of three perpendiculars', 'Test for perpendicular planes', 'Test for skew lines', 'Axiom A1', 'Parallelepiped rule'];
    const S = [
      ['To prove that $SB\\perp BC$ in the pyramid $SABCD$ with $SA\\perp(ABC)$, it is enough to know that $BC\\perp AB$. Which theorem allows this?', 3, 'AB is the projection of the oblique line SB; line BC is perpendicular to the projection, so it is perpendicular to the oblique line too.'],
      ['A builder checked with a set square that a post is perpendicular to two non-parallel floor boards. Which statement guarantees that the post is vertical?', 2, 'Being perpendicular to two intersecting lines of a plane makes a line perpendicular to the plane.'],
      ['A door is perpendicular to the floor in any position. Why?', 4, 'The plane of the door passes through the hinge axis, which is perpendicular to the floor.'],
      ['A three-legged stool does not rock. Which fact explains this?', 6, 'Exactly one plane passes through three points not on one line.'],
      ['A shelf is fixed parallel to a board lying on the floor. Why is the shelf parallel to the floor?', 0, 'A line not in a plane that is parallel to a line of this plane is parallel to the plane.'],
      ['Two intersecting bars of one frame are parallel to two bars of another frame. What can we say about the planes of the frames?', 1, 'This is the test for parallel planes.'],
      ['In a cube, $AB$ lies in the base plane, and $CC_1$ meets it at point $C\\notin AB$. Which statement shows that $AB$ and $CC_1$ are skew?', 5, 'The test for skew lines.'],
      ['$\\overrightarrow{AC_1}=\\overrightarrow{AB}+\\overrightarrow{AD}+\\overrightarrow{AA_1}$: which rule is this?', 7, 'The diagonal of a parallelepiped is the sum of the three edge vectors from one vertex.'],
    ];
    const [q, a, why] = T.pick(S), wrong = T.shuffle(TH.filter((_, i) => i !== a)).slice(0, 3), o = T.shuffle([TH[a], ...wrong]);
    return { title: 'Which theorem?', q, kind: 'mc', o, a: o.indexOf(TH[a]), why, draw: null };
  },
  coplanar(L, T) {
    let a, b, c, yes = T.R() < 0.5;
    do { a = [T.ri(-3, 3), T.ri(-3, 3), T.ri(-3, 3)]; b = [T.ri(-3, 3), T.ri(-3, 3), T.ri(-3, 3)]; } while (V.len(V.cross(a, b)) < 1e-9);
    if (yes) { const x = T.nz(-2, 2), y = T.nz(-2, 2); c = V.add(V.mul(a, x), V.mul(b, y)); } else do { c = [T.ri(-3, 3), T.ri(-3, 3), T.ri(-3, 3)]; } while (Math.abs(V.det(a, b, c)) < 1e-9);
    const D = V.det(a, b, c);
    return { title: 'Are the vectors coplanar?', q: `Are the vectors $\\vec a=${vt(a)}$, $\\vec b=${vt(b)}$, $\\vec c=${vt(c)}$?`, kind: 'mc', o: ['Yes', 'No'], a: yes ? 0 : 1,
      why: `The determinant of the coordinates is $${f2(D)}$. ${yes ? 'It is zero, so the vectors are coplanar.' : 'It is not zero, so the vectors are not coplanar.'}`,
      draw: (P) => { const s = 2.6 / Math.max(3, V.len(a), V.len(b), V.len(c)); P.plane([0, 0, 0], V.cross(a, b), 6, '#8b5cf6', 0.15); P.vec([0, 0, 0], V.mul(a, s), '#a78bfa', 'a'); P.vec([0, 0, 0], V.mul(b, s), '#22d3ee', 'b'); P.vec([0, 0, 0], V.mul(c, s), '#f472b6', 'c'); }, axes: true };
  },
};

export function challenge(type, level = 'beginner', seed) {
  const R = rng(seed), T = { ...tools(R), R };
  const c = G[type](level, T);
  const pts = LEVELS.find((l) => l[0] === level)[2];
  return { type, level, pts, ...c };
}
export const ARENA_TYPES = { beginner: ['lines', 'perp', 'angle', 'dist', 'planes', 'veclen', 'theorem'], intermediate: ['lines', 'perp', 'angle', 'dist', 'planes', 'veclen', 'theorem'], advanced: ['lines', 'perp', 'angle', 'dist', 'planes', 'veclen', 'coplanar', 'theorem'] };

/* ---------- Mission of the day ---------- */
const FALSE_ST = [
  { s: ['Exactly one plane passes through three points not on one line.', 'Two planes perpendicular to a third plane are always parallel.', 'Skew lines have no common points.', 'Two lines perpendicular to one plane are parallel.'], bad: 1, why: 'Two neighbouring walls are perpendicular to the floor but meet each other.' },
  { s: ['The angle between lines can be $120^\\circ$.', 'Any two vectors are coplanar.', 'The distance from a point to a plane is the length of the perpendicular.', 'The plane angles of a dihedral angle are equal.'], bad: 0, why: 'The angle between lines is from $0^\\circ$ to $90^\\circ$.' },
  { s: ['If a line is parallel to a plane, then it is parallel to every line of this plane.', 'A third plane cuts parallel planes along parallel lines.', 'The perpendicular is shorter than any oblique line from the same point.', 'The vector $(a, b, c)$ is perpendicular to the plane $ax+by+cz+d=0$.'], bad: 0, why: 'It is skew to some lines of the plane.' },
];
export function missionOfDay(dateKey) {
  const seed = [...dateKey].reduce((s, ch) => (s * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const R = rng(seed), kinds = ['angle', 'false', 'dist', 'planes'], k = kinds[seed % 4];
  if (k === 'false') {
    const f = FALSE_ST[seed % FALSE_ST.length];
    return { type: 'theorem', pts: 30, mission: 'Find the false statement', title: 'Find the false statement', q: 'One of the statements is false. Which one?', kind: 'mc', o: f.s, a: f.bad, why: f.why, draw: null };
  }
  const c = challenge(k, 'advanced', seed);
  return { ...c, pts: 30, mission: { angle: 'Find the hidden angle', dist: 'Calculate a distance in space', planes: 'Find how the planes lie' }[k] };
}

export const MOD_TYPES = { m1: ['lines', 'planes'], m2: ['perp', 'dist'], m3: ['angle'], m4: ['veclen', 'coplanar'], m5: ['dist', 'planes'] };
