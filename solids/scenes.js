// The three families of models: round solids, polyhedra and the sphere.
import * as THREE from 'three';
import { PLATONIC } from './platonic.js';
import { COLORS, inRadius, lerp, loft, outRadius, polygon, REST, Stage, V } from './stage.js';
import { startSizes, variantOf } from './topics.js';

const SEG = 96, TAU = 2 * Math.PI;
const m = (t) => `<span class="math">${t}</span>`;

// =====================================================================================
/** Cylinder, cone or truncated cone. The side is unrolled without stretching. */
export class RoundScene extends Stage {
  r2(s) { return this.opt.type === 'cylinder' ? s.r : this.opt.type === 'cone' ? 0 : s.r2; }
  /** Angle between the axis and the side: 0 for a cylinder. */
  tilt(s) { return Math.atan((s.r - this.r2(s)) / s.h); }
  flat(s) { return { az: 0, el: this.tilt(s) + 0.02 }; }
  tipH(s) { const k = this.r2(s) / s.r; return this.opt.type === 'frustum' ? (s.h * k) / (1 - k) : 0; }
  radius(s) { return Math.hypot(s.r, s.h / 2 + (s.tip > 0.02 ? this.tipH(s) : 0)); }

  build() {
    const n = SEG + 1, g = new THREE.BufferGeometry(), idx = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    for (let i = 0; i < SEG; i++) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    g.setIndex(idx);
    this.side = this.mesh(g, COLORS.side);
    this.edge = this.line(Array.from({ length: 2 * n + 1 }, () => V(0, 0, 0)));
    this.half = this.mesh(new THREE.PlaneGeometry(1, 1), COLORS.bad, 0.85);
    // each base hinges on its front point, so it swings into the plane of the net
    const disc = () => {
      const hinge = new THREE.Group(), body = new THREE.Group();
      const face = this.mesh(new THREE.CircleGeometry(1, SEG, -1.5 * Math.PI, TAU), COLORS.base, 0.92, body);
      const rim = this.line(Array.from({ length: SEG + 1 }, (_, i) => V(Math.cos((i / SEG) * TAU), Math.sin((i / SEG) * TAU), 0)), body);
      const radius = this.line([V(0, 0, 0.004), V(1, 0, 0.004)], body);
      body.rotation.x = -Math.PI / 2;
      hinge.add(body);
      this.scene.add(hinge);
      return { hinge, body, face, rim, radius };
    };
    this.top = disc();
    this.bottom = disc();
    this.axis = this.line([V(0, -0.5, 0), V(0, 0.5, 0)]);
  }

  marks() {
    const T = this.opt.type, cyl = T === 'cylinder', inDisc = (d, x, y) => d.body.localToWorld(V(x, y, 0));
    const closed = (s) => s.unfold < 0.05 && s.sweep > 0.99, edgeMid = (i) => {
      const p = this.side.geometry.attributes.position;
      return V(0, 0, 0).fromBufferAttribute(p, 2 * i).add(V(0, 0, 0).fromBufferAttribute(p, 2 * i + 1)).multiplyScalar(0.5);
    };
    const list = [
      { html: m('h'), at: (s) => (cyl ? V(lerp(s.r, Math.PI * s.r, s.unfold) + s.r * 0.12, 0, lerp(0, s.r, s.unfold)) : V(-s.r * 0.09, -s.h * 0.08, 0)), on: (s) => (cyl ? s.sweep > 0 : closed(s) && s.section < 0.95) },
      { html: m(T === 'frustum' ? '<i>2π</i>R' : '<i>2π</i>r'), at: (s) => {
        const p = V(0, 0, 0).fromBufferAttribute(this.side.geometry.attributes.position, 2 * Math.round(SEG * 0.8) + 1);
        return p.addScaledVector(V(0, -Math.cos(this.tilt(s)), Math.sin(this.tilt(s))), s.r * 0.22);
      }, on: (s) => s.unfold > 0.85 && s.side > 0.1 },
      { html: m(T === 'frustum' ? '<i>2</i>R' : '<i>2</i>r'), at: (s) => V(0, -s.h / 2 - s.r * 0.12, 0), on: (s) => s.section > 0.6 && s.cutAt < 0.02 }
    ];
    if (cyl) list.push({ html: m('r'), at: () => inDisc(this.top, 0.5, 0.17), on: (s) => s.top > 0.5 && s.sweep > 0.99 && s.slice < 0.5 });
    else {
      list.push({ html: m(T === 'cone' ? 'r' : 'R'), at: (s) => (s.unfold < 0.05 ? V(s.r * 0.5, -s.h / 2 - s.r * 0.06, 0) : inDisc(this.bottom, 0.5, 0.17)), on: (s) => s.bottom > 0.5 && s.sweep > 0.99 && s.section < 0.6 });
      list.push({ html: m('l'), at: (s) => (s.unfold < 0.5 ? V((s.r + this.r2(s)) / 2 + s.r * 0.12, 0, 0) : edgeMid(SEG).add(V(s.r * 0.12, 0, 0))), on: (s) => s.sweep > 0.99 && s.side > 0.1 && (s.unfold < 0.05 || s.unfold > 0.85) });
      if (T === 'frustum') list.push({ html: m('r'), at: () => inDisc(this.top, 0.5, 0.25), on: (s) => s.top > 0.5 && s.sweep > 0.99 && s.tip < 0.5 });
    }
    return list;
  }

  bounds() {
    const out = [], p = this.side.geometry.attributes.position;
    for (let i = 0; i <= SEG; i += 6) out.push(V(0, 0, 0).fromBufferAttribute(p, 2 * i), V(0, 0, 0).fromBufferAttribute(p, 2 * i + 1));
    for (const d of [this.top, this.bottom]) if (d.body.scale.x > 0.001) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) out.push(d.body.localToWorld(V(x, y, 0)));
    return out;
  }

  pose(s) {
    const { r, h } = s, r2 = this.r2(s), t = s.unfold, a0 = this.tilt(s);
    const pos = this.side.geometry.attributes.position, nor = this.side.geometry.attributes.normal, ed = this.edge.geometry.attributes.position;
    const put = (i, top, low, n) => {
      pos.setXYZ(2 * i, top.x, top.y, top.z); pos.setXYZ(2 * i + 1, low.x, low.y, low.z);
      nor.setXYZ(2 * i, n.x, n.y, n.z); nor.setXYZ(2 * i + 1, n.x, n.y, n.z);
      ed.setXYZ(i, top.x, top.y, top.z); ed.setXYZ(2 * SEG + 1 - i, low.x, low.y, low.z);
      if (i === 0) ed.setXYZ(2 * SEG + 2, top.x, top.y, top.z);
    };
    if (a0 < 1e-6) { // cylinder: a strip of constant width 2πr, bent into a circle or laid flat
      const rho = t < 0.9995 ? r / (1 - t) : 0;
      for (let i = 0; i <= SEG; i++) {
        const arc = (i / SEG - 0.5) * TAU * r, a = rho ? arc / rho : 0;
        const x = rho ? rho * Math.sin(a) : arc, z = rho ? rho * Math.cos(a) - rho + r : r;
        put(i, V(x, h / 2, z), V(x, -h / 2, z), V(Math.sin(a), 0, Math.cos(a)));
      }
    } else { // cone: the opening angle grows to 180° while every distance on the surface stays the same
      const g = V(0, -Math.cos(a0), Math.sin(a0)), n = V(0, Math.sin(a0), Math.cos(a0)), ex = V(1, 0, 0);
      const L = r / Math.sin(a0), l1 = r2 / Math.sin(a0), sector = TAU * Math.sin(a0);
      const apex = V(0, -h / 2, r).addScaledVector(g, -L);
      const a = lerp(a0, Math.PI / 2, t), sa = Math.sin(a), ca = Math.cos(a);
      const axis = g.clone().multiplyScalar(ca).addScaledVector(n, -sa), e1 = g.clone().multiplyScalar(sa).addScaledVector(n, ca);
      for (let i = 0; i <= SEG; i++) {
        const psi = ((i / SEG - 0.5) * sector) / sa;
        const ring = e1.clone().multiplyScalar(Math.cos(psi)).addScaledVector(ex, Math.sin(psi));
        const d = axis.clone().multiplyScalar(ca).addScaledVector(ring, sa);
        put(i, apex.clone().addScaledVector(d, l1), apex.clone().addScaledVector(d, L), ring.multiplyScalar(ca).addScaledVector(axis, -sa));
      }
    }
    pos.needsUpdate = nor.needsUpdate = ed.needsUpdate = true;

    const steps = Math.round(SEG * s.sweep), full = s.sweep > 0.99;
    const thin = Math.max(s.section, s.slice, s.fill > 0.01 ? 1 : 0, s.ghost) > 0.05;
    this.side.geometry.setDrawRange(0, steps * 6);
    this.edge.visible = full && s.side > 0.05;
    this.tint(this.side, COLORS.side, s.sideBad, s.side * (thin ? 0.3 : 0.9));
    for (const [d, sign, R, on, bad] of [[this.top, 1, r2, s.top, s.topBad], [this.bottom, -1, r, s.bottom, s.bottomBad]]) {
      d.hinge.visible = R > 0.001;
      d.hinge.position.set(0, (sign * h) / 2, R);
      d.hinge.rotation.x = t * (sign > 0 ? Math.PI / 2 - a0 : -(Math.PI / 2 + a0));
      d.body.position.z = -R;
      d.body.scale.setScalar(Math.max(R, 0.0001));
      d.face.geometry.setDrawRange(0, steps * 3);
      d.rim.visible = full && on > 0.05;
      this.tint(d.face, COLORS.base, bad, on * (thin ? 0.35 : 0.92));
    }
    const cyl = this.opt.type === 'cylinder';
    this.top.radius.visible = full && s.top > 0.5 && this.opt.type !== 'cone';
    this.bottom.radius.visible = full && s.bottom > 0.5 && !cyl;

    this.half.visible = s.part > 0.01;
    this.half.scale.set(Math.max(0.001, TAU * r * s.part), h, 1);
    this.half.position.set(-Math.PI * r + Math.PI * r * s.part, 0, r + 0.03);

    this.axis.visible = t < 0.05 && (!cyl || s.section > 0.05 || !full);
    this.axis.scale.y = h * (cyl ? 1.25 : 1);
    this.part('spin', !full, `${this.sizeKey(s)}`, (g) => { this.mesh(quad(0, r, r2, 0, h), COLORS.cut, 0.95, g); }, (g) => { g.rotation.y = -1.5 * Math.PI + TAU * (steps / SEG); });
    const d = s.cutAt * r, w = Math.sqrt(Math.max(0, r * r - d * d));
    this.part('section', t < 0.05 && s.section > 0.02, `${this.sizeKey(s)}/${s.cutAt}`, (g) => {
      this.mesh(cyl ? quad(-w, w, w, -w, h) : quad(-r, r, r2, -r2, h), COLORS.cut, 0.95, g);
      g.position.z = cyl ? d : 0;
      const W = cyl ? w : r, W2 = cyl ? w : r2;
      this.line([V(-W, -h / 2, 0), V(W, -h / 2, 0), V(W2, h / 2, 0), V(-W2, h / 2, 0), V(-W, -h / 2, 0)], g);
    }, (g) => { g.children[0].material.opacity = 0.95 * s.section; });
    this.levels(s, h, (f) => polygon(64, lerp(r, r2, f)), { round: true, tipH: this.tipH(s) });
  }

  /** Plain closed solid for AR. */
  solid(s) {
    const r2 = this.r2(s);
    return [[new THREE.CylinderGeometry(r2, s.r, s.h, 64, 1, true), COLORS.side],
      ...[[1, r2], [-1, s.r]].filter(([, R]) => R > 0.001).map(([sg, R]) => [new THREE.CircleGeometry(R, 64).rotateX((-sg * Math.PI) / 2).translate(0, (sg * s.h) / 2, 0), COLORS.base])];
  }
}

const quad = (x0, x1, x2, x3, h) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, -h / 2, 0, x1, -h / 2, 0, x2, h / 2, 0, x0, -h / 2, 0, x2, h / 2, 0, x3, h / 2, 0], 3));
  g.computeVertexNormals();
  return g;
};

// =====================================================================================
const at3 = (ring, y) => ring.map(([x, z]) => V(x, y, z));

/** Side faces of a solid between two outlines, plus its bases. */
function banded(low, high, h, stripNet) {
  const n = low.length, verts = [...at3(low, -h / 2), ...at3(high, h / 2)];
  const sides = low.map((_, k) => ({ v: [k, (k + 1) % n, n + ((k + 1) % n), n + k], group: 'side' }));
  const bottom = { v: low.map((_, k) => k), group: 'bottom' }, top = { v: low.map((_, k) => n + k), group: 'top' };
  const faces = [...sides, bottom, top];
  if (stripNet) { // prism: the side becomes one long strip
    const right = Math.ceil((n - 1) / 2);
    sides.forEach((f, k) => { f.parent = k === 0 ? null : k <= right ? k - 1 : (k + 1) % n; });
    bottom.parent = top.parent = 0;
  } else { // truncated pyramid: the sides open around the bottom base
    sides.forEach((f) => { f.parent = n; });
    bottom.parent = null;
    top.parent = 0;
  }
  return { verts, faces };
}

function regular(id, a) {
  let pts = PLATONIC[id].pts.map((p) => V(...p));
  const edge = Math.min(...pts.slice(1).map((p) => p.distanceTo(pts[0])));
  // faces: planes through three points that keep all other points on one side
  const seen = new Map();
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) for (let k = j + 1; k < pts.length; k++) {
    const n = pts[j].clone().sub(pts[i]).cross(pts[k].clone().sub(pts[i])).normalize(), d = n.dot(pts[i]);
    if (Math.abs(d) < 1e-6) continue;
    if (d < 0) n.negate();
    const D = Math.abs(d);
    if (pts.some((p) => n.dot(p) > D + 1e-6)) continue;
    const on = pts.map((p, q) => q).filter((q) => Math.abs(n.dot(pts[q]) - D) < 1e-6);
    seen.set(on.join(), { on, n });
  }
  const list = [...seen.values()];
  const turn = new THREE.Quaternion().setFromUnitVectors(list[0].n, V(0, -1, 0));
  pts = pts.map((p) => p.applyQuaternion(turn).multiplyScalar(a / edge));
  const faces = list.map(({ on, n }) => {
    n.applyQuaternion(turn);
    const c = on.reduce((s, q) => s.add(pts[q]), V(0, 0, 0)).divideScalar(on.length), u = pts[on[0]].clone().sub(c).normalize(), w = n.clone().cross(u);
    const ang = (q) => { const v = pts[q].clone().sub(c); return Math.atan2(v.dot(w), v.dot(u)); };
    return { v: [...on].sort((p, q) => ang(p) - ang(q)), group: 'side', parent: null };
  });
  // a net: walk from the bottom face to its neighbours
  const queue = [0], done = new Set([0]);
  while (queue.length) {
    const i = queue.shift();
    faces.forEach((f, k) => { if (!done.has(k) && f.v.filter((q) => faces[i].v.includes(q)).length === 2) { f.parent = i; done.add(k); queue.push(k); } });
  }
  return { verts: pts, faces };
}

/** Corner points and faces for every polyhedron. `parent` says which face each one is hinged to in the net. */
const SHAPES = {
  prism: (s) => banded(polygon(s.n, outRadius(s.n, s.a)), polygon(s.n, outRadius(s.n, s.a)), s.h, true),
  cuboid: (s) => { const p = [[-s.a / 2, s.b / 2], [s.a / 2, s.b / 2], [s.a / 2, -s.b / 2], [-s.a / 2, -s.b / 2]]; return banded(p, p, s.c, true); },
  pyramid: (s) => {
    const low = polygon(s.n, outRadius(s.n, s.a)), n = s.n;
    return { verts: [...at3(low, -s.h / 2), V(0, s.h / 2, 0)], faces: [...low.map((_, k) => ({ v: [k, (k + 1) % n, n], group: 'side', parent: n })), { v: low.map((_, k) => k), group: 'bottom', parent: null }] };
  },
  frustum: (s) => banded(polygon(s.n, outRadius(s.n, s.a)), polygon(s.n, outRadius(s.n, s.b)), s.h, false),
  regular: (s) => regular(s.solid, s.a)
};

export class PolyScene extends Stage {
  flat() { return { az: 0, el: ['prism', 'cuboid'].includes(this.opt.type) ? 0.02 : 1.5 }; }
  hOf(s) { return this.opt.type === 'cuboid' ? s.c : s.h; }
  tipH(s) { const k = s.b / s.a; return this.opt.type === 'frustum' ? (s.h * k) / (1 - k) : 0; }
  radius(s) { return s.tip > 0.02 ? Math.max(this.R, this.hOf(s) / 2 + this.tipH(s)) : this.R; }
  build() { this.root = new THREE.Group(); this.scene.add(this.root); this.inner = new THREE.Group(); this.scene.add(this.inner); this.shape(this.state); }

  shape(s) {
    const key = `${this.sizeKey(s)}/${s.solid}`;
    if (key === this.key) return;
    this.key = key;
    for (const g of [this.root, this.inner]) { g.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); g.clear(); }
    const { verts, faces } = SHAPES[this.opt.type](s);
    this.verts = verts;
    this.R = Math.max(...verts.map((v) => v.length()));
    const mid = verts.reduce((a, b) => a.add(b), V(0, 0, 0)).divideScalar(verts.length);
    this.faces = faces.map((f) => {
      let p = f.v.map((i) => verts[i]);
      const c = p.reduce((a, b) => a.add(b), V(0, 0, 0)).divideScalar(p.length);
      const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[1])).normalize();
      if (n.dot(c.clone().sub(mid)) < 0) { n.negate(); p = p.reverse(); } // corners always go round as seen from outside
      const tri = [];
      for (let i = 1; i < p.length - 1; i++) tri.push(p[0], p[i], p[i + 1]);
      const g = new THREE.BufferGeometry().setFromPoints(tri);
      g.setAttribute('normal', new THREE.Float32BufferAttribute(tri.flatMap(() => [n.x, n.y, n.z]), 3));
      const mesh = this.mesh(g, f.group === 'side' ? COLORS.side : COLORS.base, 0.9, this.root);
      mesh.matrixAutoUpdate = false;
      const rim = this.line([...p, p[0]], mesh);
      return { ...f, p, c, n, mesh, rim };
    });
    for (const f of this.faces) if (f.parent !== null) {
      const up = this.faces[f.parent], [i, j] = f.v.filter((q) => up.v.includes(q));
      f.pivot = verts[i];
      f.axis = verts[j].clone().sub(verts[i]).normalize();
      f.angle = Math.atan2(f.n.clone().cross(up.n).dot(f.axis), f.n.dot(up.n));
    }
    this.inside(s);
  }

  /** Lines that live inside the closed solid: height, apothem, diagonal and the shape they make. */
  inside(s) {
    const T = this.opt.type, g = this.inner, h = this.hOf(s), O = V(0, -h / 2, 0), O1 = V(0, h / 2, 0);
    this.cut = null; this.diagLine = null; this.k = null;
    if (T === 'pyramid' || T === 'frustum') {
      const K = V(0, -h / 2, inRadius(s.n, s.a)), K1 = T === 'frustum' ? V(0, h / 2, inRadius(s.n, s.b)) : O1;
      this.k = { O, O1, K, K1 };
      this.line([O, O1], g); this.line([O, K], g);
      this.line([K, K1], this.faces[0].mesh); // the apothem travels with its face into the net
      if (T === 'frustum') this.line([O1, K1], g);
      this.cut = this.sheet(T === 'frustum' ? [O, K, K1, O1] : [O, K, O1]);
    }
    if (T === 'cuboid') {
      const D = this.verts[3], B1 = this.verts[5];
      this.diagLine = this.line([D, B1], g);
      this.cut = this.sheet([D, this.verts[1], B1, this.verts[7]]);
      this.diagEnds = [D, B1];
    }
  }
  sheet(p) {
    const tri = p.length === 3 ? p : [p[0], p[1], p[2], p[0], p[2], p[3]];
    const geo = new THREE.BufferGeometry().setFromPoints(tri);
    geo.computeVertexNormals();
    const mesh = this.mesh(geo, COLORS.cut, 0.9, this.inner);
    this.line([...p, p[0]], mesh);
    return mesh;
  }

  marks() {
    const T = this.opt.type, on = (s) => s.sweep > 0, closed = (s) => s.unfold < 0.05, net = (s) => s.unfold > 0.85;
    // a point near a face, carried along when the face opens
    const by = (i, f) => (s) => { const F = this.faces[i]; return f(F, s).applyMatrix4(F.mesh.matrix); };
    const edge = (F, i, j, k = 1.16) => { const e = F.p[i].clone().add(F.p[j]).multiplyScalar(0.5); return e.sub(F.c).multiplyScalar(k).add(F.c); };
    const k = (a, b, off) => (s) => this.k[a].clone().add(this.k[b]).multiplyScalar(0.5).add(V(...off).multiplyScalar(this.R * 0.09));
    if (T === 'regular') return [{ html: m('a'), at: by(0, (F) => edge(F, 0, 1, 1.3)), on }];
    if (T === 'prism') return [{ html: m('a'), at: by(0, (F) => edge(F, 0, 1)), on: (s) => s.unfold < 0.5 }, { html: m('a'), at: by(1, (F) => edge(F, 0, 1, 1.12)), on: net }, { html: m('h'), at: by(0, (F) => edge(F, 1, 2, 1.12)), on }];
    if (T === 'cuboid') return [
      { html: m('a'), at: by(0, (F) => edge(F, 0, 1)), on: closed }, { html: m('b'), at: by(1, (F) => edge(F, 0, 1)), on }, { html: m('c'), at: by(0, (F) => edge(F, 0, 3)), on: closed },
      { html: m('a'), at: by(2, (F) => edge(F, 0, 1)), on: net }, { html: m('c'), at: by(2, (F) => edge(F, 1, 2, 1.1)), on: net },
      { html: m('d'), at: () => this.diagEnds[0].clone().lerp(this.diagEnds[1], 0.6).add(V(0, this.R * 0.09, 0)), on: (s) => closed(s) && s.diag > 0.5 }];
    const list = [
      { html: m('a'), at: by(0, (F) => F.p[0].clone().add(F.p[1]).multiplyScalar(0.5).add(V(this.R * 0.25, -this.R * 0.07, this.R * 0.02))), on: closed },
      { html: m('h'), at: k('O', 'O1', [1.3, -0.8, -0.6]), on: closed },
      { html: m('l'), at: k('K', 'K1', [-1.3, 0.6, 0.3]), on: closed },
      { html: m('l'), at: by(0, () => this.k.K.clone().lerp(this.k.K1, 0.42)), on: net },
      { html: m('a'), at: by(1, (F) => edge(F, 0, 1, 0.78)), on: net }];
    if (T === 'frustum') list.push({ html: m('b'), at: () => this.k.K1.clone().add(V(this.R * 0.05, this.R * 0.09, 0)), on: (s) => closed(s) && s.tip < 0.5 });
    return list;
  }

  bounds() { return this.faces.flatMap((f) => f.p.map((p) => p.clone().applyMatrix4(f.mesh.matrix))); }

  pose(s) {
    this.shape(s);
    const t = s.unfold, done = new Map(), T = this.opt.type;
    const place = (i) => {
      if (done.has(i)) return done.get(i);
      const f = this.faces[i], M = new THREE.Matrix4();
      if (f.parent !== null) {
        M.copy(place(f.parent))
          .multiply(new THREE.Matrix4().makeTranslation(f.pivot))
          .multiply(new THREE.Matrix4().makeRotationAxis(f.axis, f.angle * t))
          .multiply(new THREE.Matrix4().makeTranslation(f.pivot.clone().negate()));
      }
      done.set(i, M);
      return M;
    };
    const thin = Math.max(s.section, s.slice, s.fill > 0.01 ? 1 : 0, s.ghost, s.diag) > 0.05;
    this.faces.forEach((f, i) => {
      f.mesh.matrix.copy(place(i));
      f.mesh.matrixWorldNeedsUpdate = true;
      const on = f.group === 'side' ? s.side * (i === 0 ? 1 : 1 - 0.85 * s.one) : s[f.group];
      this.tint(f.mesh, f.group === 'side' ? COLORS.side : COLORS.base, i === 0 && s.one ? Math.max(s.one, s.sideBad) : s[f.group + 'Bad'], on * (thin ? 0.28 : T === 'regular' ? 0.86 : 0.9));
      f.rim.material.opacity = f.mesh.visible ? 1 : 0;
    });
    this.inner.visible = t < 0.05 && this.inner.children.length > 0;
    if (this.cut) { this.tint(this.cut, COLORS.cut, 0, 0.9 * s.section); }
    if (this.diagLine) this.diagLine.visible = s.diag > 0.5;
    if (T !== 'regular') {
      const h = this.hOf(s), base = this.verts.slice(0, T === 'cuboid' ? 4 : s.n).map((v) => [v.x, v.z]);
      const k = T === 'pyramid' ? 0 : T === 'frustum' ? s.b / s.a : 1;
      this.levels(s, h, (f) => base.map(([x, z]) => [x * lerp(1, k, f), z * lerp(1, k, f)]), { tipH: this.tipH(s) });
    }
  }

  solid() { return this.faces.map((f) => [f.mesh.geometry.clone(), f.group === 'side' ? COLORS.side : COLORS.base]); }
}

// =====================================================================================
/** Sphere with a cutting plane, a cylinder around it and four flat circles of the same total area. */
export class SphereScene extends Stage {
  radius(s) { return s.r * (s.ghost > 0.02 ? 1.42 : s.plane > 0.02 ? 1.45 : 1.02); }
  spread(s) { return s.discs; }
  bounds(s) { const r = s.r; return [V(-4.3 * r, 0, 0), V(4.3 * r, 0, 0), V(0, r, 0), V(0, -3.4 * r, 0)]; }

  build() {
    // one slice after another, so the ball can grow while a half circle turns
    const n = 64, k = 32, pos = [], idx = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) {
      const a = (i / n) * TAU, b = (j / k) * Math.PI;
      pos.push(Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a));
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const q = i * (k + 1) + j; idx.push(q, q + 1, q + k + 1, q + 1, q + k + 2, q + k + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    this.ball = new THREE.Group();
    this.scene.add(this.ball);
    this.skin = this.mesh(g, COLORS.side, 0.85, this.ball);
    this.count = [n, k];
    const ring = (R, y, up) => Array.from({ length: 65 }, (_, i) => { const a = (i / 64) * TAU; return up ? V(R * Math.sin(a) * Math.cos(up), R * Math.cos(a), R * Math.sin(a) * Math.sin(up)) : V(R * Math.sin(a), y, R * Math.cos(a)); });
    this.net = [ring(1, 0), ...[0.5, -0.5].map((y) => ring(Math.sqrt(1 - y * y), y)), ...[0.3, 1.35, 2.4].map((u) => ring(1, 0, u))].map((p, i) => { const l = this.line(p, this.ball); l.material.opacity = i ? 0.28 : 0.9; return l; });
    this.rad = this.line([V(0, 0, 0), V(1, 0, 0)], this.ball);
    this.circles = Array.from({ length: 4 }, () => {
      const c = new THREE.Group();
      this.mesh(new THREE.CircleGeometry(1, 64), COLORS.base, 0.95, c);
      this.line(Array.from({ length: 65 }, (_, i) => V(Math.cos((i / 64) * TAU), Math.sin((i / 64) * TAU), 0.01)), c);
      this.scene.add(c);
      return c;
    });
  }

  marks() {
    const whole = (s) => s.sweep > 0.99;
    return [
      { html: m('R'), at: (s) => V(s.r * 0.5, s.r * 0.09, 0), on: (s) => whole(s) && s.plane < 0.5 && s.ghost < 0.5 },
      { html: m('d'), at: (s) => V(-s.r * 0.1, (s.planeAt * s.r) / 2, 0), on: (s) => s.plane > 0.5 && s.planeAt > 0.12 },
      { html: m('R'), at: (s) => V(0.42 * this.rho(s), 0.4 * s.planeAt * s.r, 0), on: (s) => s.plane > 0.5 && s.planeAt < 0.97 },
      { html: m('r'), at: (s) => V(this.rho(s) * 0.55, s.planeAt * s.r + s.r * 0.09, 0), on: (s) => s.plane > 0.5 && s.planeAt < 0.95 && s.planeAt > 0.05 },
      { html: m('<i>2</i>R'), at: (s) => V(s.r * 1.12, 0, 0), on: (s) => s.ghost > 0.5 }];
  }
  rho(s) { return s.r * Math.sqrt(Math.max(0, 1 - s.planeAt ** 2)); }

  pose(s) {
    const r = s.r, [n, k] = this.count, steps = Math.round(n * s.sweep), full = s.sweep > 0.99;
    this.ball.scale.setScalar(r);
    this.skin.geometry.setDrawRange(0, steps * k * 6);
    const thin = Math.max(s.plane, s.fill > 0.01 ? 1 : 0, s.ghost) > 0.05;
    this.tint(this.skin, COLORS.side, s.sideBad, s.side * (thin ? 0.3 : 0.8));
    this.net.forEach((l) => { l.visible = full && s.side > 0.05; });
    this.rad.visible = full && s.plane < 0.05 && s.ghost < 0.05;
    this.part('spin', !full, String(r), (g) => { this.mesh(new THREE.CircleGeometry(r, 48, -Math.PI / 2, Math.PI), COLORS.cut, 0.95, g); this.line([V(0, -r * 1.2, 0), V(0, r * 1.2, 0)], g); }, (g) => { g.children[0].rotation.y = -Math.PI / 2 + TAU * (steps / n); });
    const y = s.planeAt * r, rho = this.rho(s);
    this.part('plane', s.plane > 0.02, `${r}/${s.planeAt}`, (g) => {
      const sheet = this.mesh(new THREE.PlaneGeometry(2.7 * r, 2.7 * r).rotateX(-Math.PI / 2), COLORS.base, 0.3, g);
      sheet.material.depthWrite = false;
      if (rho > 0.02 * r) {
        this.mesh(new THREE.CircleGeometry(rho, 64).rotateX(-Math.PI / 2).translate(0, 0.004 * r, 0), COLORS.cut, 0.95, g);
        this.line(Array.from({ length: 65 }, (_, i) => V(rho * Math.cos((i / 64) * TAU), 0.008 * r, rho * Math.sin((i / 64) * TAU))), g);
        this.line([V(0, 0.01 * r, 0), V(rho, 0.01 * r, 0), V(0, -y, 0)], g);
      }
      this.line([V(0, 0, 0), V(0, -y, 0)], g);
      g.position.y = y;
    });
    const ring = polygon(64, r);
    this.part('ghost', s.ghost > 0.02, String(r), (g) => {
      this.mesh(loft(ring, -r, ring, r), COLORS.base, 0.16, g).material.depthWrite = false;
      for (const f of [-r, r]) this.line([...ring, ring[0]].map(([x, z]) => V(x, f, z)), g);
    }, (g) => { g.children[0].material.color.setHex(COLORS.base).lerp(new THREE.Color(COLORS.bad), s.topBad); });
    this.part('ghostFill', s.ghostFill > 0.005, `${r}/${s.ghostFill}`, (g) => { this.mesh(loft(ring, -r, ring, -r + 2 * r * s.ghostFill, 0.985), COLORS.fill, 0.4, g).material.depthWrite = false; });
    this.part('fill', s.fill > 0.005, `${r}/${s.fill}`, (g) => {
      const end = Math.acos(1 - 2 * s.fill), p = Array.from({ length: 25 }, (_, i) => { const a = (end * i) / 24; return new THREE.Vector2(0.985 * r * Math.sin(a), -0.985 * r * Math.cos(a)); });
      p.push(new THREE.Vector2(0, p.at(-1).y));
      this.mesh(new THREE.LatheGeometry(p, 48), COLORS.fill, 0.55, g);
    });
    this.circles.forEach((c, i) => {
      c.visible = s.discs > 0.02;
      c.scale.setScalar(Math.max(0.001, r * s.discs));
      c.position.set((i - 1.5) * 2.12 * r * s.discs, -2.3 * r * s.discs, r * (1 - s.discs));
      c.children[0].material.color.setHex(COLORS.base).lerp(new THREE.Color(COLORS.bad), i ? s.topBad : 0);
    });
  }

  solid(s) { return [[new THREE.SphereGeometry(s.r, 48, 32), COLORS.side]]; }
}

/** Makes the right model for a shape name. */
export function makeScene(host, type, dims, opt = {}) {
  const Kind = type === 'sphere' ? SphereScene : ['cylinder', 'cone', 'coneFrustum'].includes(type) ? RoundScene : PolyScene;
  return new Kind(host, dims, { ...opt, type: type === 'coneFrustum' ? 'frustum' : type });
}

/** The stage for shorts.js. Every moment starts from the resting look of its own solid. */
export const solidStage = (topic) => (host, short, old) => {
  const variant = variantOf(topic, short.type || topic.type), sizes = { ...startSizes(variant), ...short.v };
  let scene = old;
  if (scene?.solidType !== variant.type) { scene?.dispose(); scene = makeScene(host, variant.type, sizes, { label: 'Animated model' }); scene.solidType = variant.type; }
  scene.set({ ...REST, ...sizes });
  return scene;
};
