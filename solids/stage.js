// Shared base of every 3D model: canvas, camera, labels, dragging and animation.
// Everything visible is a number in `state`; `to()` animates those numbers.
// Frames are drawn only when something changes, so an idle model costs nothing.
import * as THREE from 'three';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const lerp = (a, b, t) => a + (b - a) * t;
export const COLORS = { side: 0x4f8cff, base: 0x5fc6d3, cut: 0xe79ab0, bad: 0xe0463e, line: 0x0c3c78, fill: 0x1f61ec };
const BAD = new THREE.Color(COLORS.bad);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** The resting look of every model. Topics animate away from it and back. */
export const REST = {
  unfold: 0, sweep: 1, side: 1, top: 1, bottom: 1, sideBad: 0, topBad: 0, bottomBad: 0, one: 0, part: 0,
  section: 0, cutAt: 0, slice: 0, sliceAt: 0.5, fill: 0, ghost: 0, ghostFill: 0, tip: 0, diag: 0,
  plane: 0, planeAt: 0.5, discs: 0, az: 0.68, el: 0.42
};

const { az: _az, el: _el, unfold: _un, ...calm } = REST;
/** Like REST, but it keeps the direction the student is looking from. */
export const CALM = calm;

export class Stage {
  /** @param dims sizes of the model, @param opt { label, pins, type } */
  constructor(host, dims, opt = {}) {
    this.host = host;
    this.opt = opt;
    this.state = { ...REST, ...dims };
    this.tweens = new Map();
    host.classList.add('scene');
    host.innerHTML = '<div class="scene-labels"></div>';
    this.layer = host.firstChild;
    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      host.innerHTML = '<p class="scene-off">This browser cannot show 3D. Turn on hardware acceleration or try Chrome.</p>';
      return;
    }
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    const canvas = this.renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `${opt.label || '3D model'}. Drag or use the arrow keys to turn it.`);
    host.prepend(canvas);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(9, 1, 1, 4000);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xb9c8e0, 2.3));
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(4, 7, 9);
    this.scene.add(sun);
    this.extra = {};
    this.build();
    this.pinsOn = false;
    this.markEls = this.marks().map((m) => this.#label(m.html, 'mark', m));
    this.pinEls = (opt.pins || []).map((p, i) => {
      const m = this.#label(String(i + 1), 'pin', { at: () => V(...p.at(this.state, this)) });
      m.el.type = 'button';
      m.el.setAttribute('aria-label', p.title);
      m.el.onclick = () => this.onpin?.(p);
      return m;
    });
    this.#drag(canvas);
    this.ro = new ResizeObserver(() => this.#resize());
    this.ro.observe(host);
    this.#resize();
  }

  // ---------- to be filled in by each model ----------
  build() {}
  pose() {}
  marks() { return []; }
  /** Where the camera stands when the net is flat. */
  flat() { return { az: 0, el: 0.02 }; }
  /** Radius of a ball around the closed model. */
  radius() { return 1; }
  /** 0 = closed, 1 = spread out: then the camera frames `bounds()` instead of the ball. */
  spread(s) { return s.unfold; }
  bounds() { return []; }

  // ---------- public ----------
  /** `unfold` also turns the camera to face the net, unless a direction is given. */
  #aim(v) {
    if (v.unfold === undefined || v.az !== undefined || v.el !== undefined) return v;
    const f = this.flat({ ...this.state, ...v });
    return { ...v, az: lerp(REST.az, f.az, v.unfold), el: lerp(REST.el, f.el, v.unfold) };
  }
  set(values) { values = this.#aim(values); for (const k in values) this.tweens.delete(k); Object.assign(this.state, values); this.draw(); }

  to(values, ms = 900) {
    if (!this.renderer) return Promise.resolve();
    values = this.#aim(values);
    const t0 = performance.now();
    for (const k in values) if (values[k] !== this.state[k] || this.tweens.has(k)) this.tweens.set(k, { from: this.state[k], to: values[k], t0, ms });
    this.draw();
    return new Promise((ok) => setTimeout(ok, ms));
  }

  draw() { if (!this.frame && this.renderer) this.frame = requestAnimationFrame((now) => this.#tick(now)); }

  dispose() {
    this.ro?.disconnect();
    cancelAnimationFrame(this.frame);
    this.scene?.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    this.renderer?.dispose();
    this.renderer?.forceContextLoss();
    this.renderer = null;
    this.host.replaceChildren();
  }

  // ---------- building blocks ----------
  mat(color, opacity = 0.9) {
    return new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  }
  mesh(geometry, color, opacity, parent = this.scene) { const m = new THREE.Mesh(geometry, this.mat(color, opacity)); m.frustumCulled = false; parent.add(m); return m; }
  line(points, parent = this.scene) {
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: COLORS.line, transparent: true }));
    l.frustumCulled = false;
    parent.add(l);
    return l;
  }
  tint(mesh, base, bad, opacity) {
    mesh.material.color.setHex(base).lerp(BAD, bad);
    mesh.material.opacity = opacity;
    mesh.material.depthWrite = opacity > 0.8;
    mesh.visible = opacity > 0.02;
  }
  /** A part that appears only sometimes. It is rebuilt when its shape changes. */
  part(name, on, key, make, look) {
    let e = this.extra[name];
    if (!on) { if (e) e.group.visible = false; return; }
    if (!e || e.key !== key) {
      if (e) { this.scene.remove(e.group); e.group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); }
      const group = new THREE.Group();
      this.scene.add(group);
      make(group);
      e = this.extra[name] = { key, group };
    }
    e.group.visible = true;
    look?.(e.group);
  }

  /** Water, a surrounding prism, a level cut and the removed tip: the same for every solid with two parallel bases.
   *  `ring(f)` gives the outline [x, z] at height f from 0 to 1. */
  levels(s, h, ring, { round, tipH = 0 } = {}) {
    const y = (f) => -h / 2 + h * f, open = s.unfold < 0.05, id = this.sizeKey(s);
    this.part('fill', open && s.fill > 0.005, `${id}/${s.fill}`, (g) => this.mesh(loft(ring(0), y(0.004), ring(s.fill), y(0.004 + s.fill * 0.988), 0.985), COLORS.fill, 0.6, g));
    this.part('ghost', open && s.ghost > 0.02, id, (g) => {
      this.mesh(loft(ring(0), y(0), ring(0), y(1)), COLORS.base, 0.15, g).material.depthWrite = false;
      for (const f of [0, 1]) this.line([...ring(0), ring(0)[0]].map(([x, z]) => V(x, y(f), z)), g);
      if (!round) ring(0).forEach(([x, z]) => this.line([V(x, y(0), z), V(x, y(1), z)], g));
    });
    this.part('ghostFill', open && s.ghostFill > 0.005, `${id}/${s.ghostFill}`, (g) => { this.mesh(loft(ring(0), y(0.004), ring(0), y(0.004 + s.ghostFill * 0.988), 0.98), COLORS.fill, 0.4, g).material.depthWrite = false; });
    this.part('slice', open && s.slice > 0.02, `${id}/${s.sliceAt}`, (g) => {
      const p = ring(s.sliceAt);
      this.mesh(loft(p, y(s.sliceAt) - 0.002, p, y(s.sliceAt) + 0.002, 1.002), COLORS.cut, 0.95, g);
      this.line([...p, p[0]].map(([x, z]) => V(x, y(s.sliceAt) + 0.004, z)), g);
    });
    this.part('tip', open && tipH > 0 && s.tip > 0.02, id, (g) => {
      this.mesh(loft(ring(1), y(1), ring(1).map(() => [0, 0]), y(1) + tipH), COLORS.cut, 0.45, g).material.depthWrite = false;
      if (!round) ring(1).forEach(([x, z]) => this.line([V(x, y(1), z), V(0, y(1) + tipH, 0)], g));
    }, (g) => { g.position.y = (1 - s.tip) * tipH; g.children[0].material.opacity = 0.45 * s.tip; });
  }
  sizeKey(s) { return ['r', 'r2', 'h', 'a', 'b', 'c', 'n'].map((k) => s[k]).join(); }

  // ---------- inside ----------
  #label(html, cls, m) {
    const el = document.createElement(cls === 'pin' ? 'button' : 'span');
    el.className = cls;
    el.innerHTML = html;
    this.layer.append(el);
    return { el, ...m };
  }

  #drag(canvas) {
    let last = null;
    const turn = (dx, dy) => this.set({ az: this.state.az - dx * 0.009, el: Math.max(-1.3, Math.min(1.5, this.state.el + dy * 0.009)) });
    canvas.onpointerdown = (e) => { last = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); };
    canvas.onpointermove = (e) => { if (last) { turn(e.clientX - last[0], e.clientY - last[1]); last = [e.clientX, e.clientY]; } };
    canvas.onpointerup = canvas.onpointercancel = () => { last = null; };
    canvas.onkeydown = (e) => {
      const d = { ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, -14], ArrowDown: [0, 14] }[e.key];
      if (d) { e.preventDefault(); turn(...d); }
    };
  }

  #resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h || !this.renderer) return;
    this.size = [w, h];
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.draw();
  }

  #tick(now) {
    this.frame = 0;
    if (!this.renderer) return;
    for (const [k, t] of this.tweens) {
      const p = Math.min(1, Math.max(0, (now - t.t0) / t.ms));
      this.state[k] = p === 1 ? t.to : lerp(t.from, t.to, ease(p));
      if (p === 1) this.tweens.delete(k);
    }
    if (this.size) {
      this.pose(this.state);
      this.scene.updateMatrixWorld();
      this.#fit(this.state);
      this.renderer.render(this.scene, this.camera);
      this.#place();
    }
    if (this.tweens.size) this.draw();
  }

  #fit(s) {
    const dir = V(Math.sin(s.az) * Math.cos(s.el), Math.sin(s.el), Math.cos(s.az) * Math.cos(s.el));
    const right = V(Math.cos(s.az), 0, -Math.sin(s.az)), up = dir.clone().cross(right);
    const q = this.spread(s), R = this.radius(s);
    let hw = R, hh = R, cx = 0, cy = 0;
    if (q > 0.001) {
      const xs = [], ys = [];
      for (const p of this.bounds(s)) { xs.push(p.dot(right)); ys.push(p.dot(up)); }
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      cx = ((x0 + x1) / 2) * q; cy = ((y0 + y1) / 2) * q;
      hw = Math.max(R * (1 - q), x1 - cx, cx - x0);
      hh = Math.max(R * (1 - q), y1 - cy, cy - y0);
    }
    const tan = Math.tan((this.camera.fov * Math.PI) / 360), pad = 1.09;
    const dist = Math.max((hh * pad) / tan, (hw * pad) / (tan * this.camera.aspect)) + R;
    const c = right.multiplyScalar(cx).addScaledVector(up, cy);
    this.camera.position.copy(c).addScaledVector(dir, dist);
    this.camera.lookAt(c);
    this.camera.near = dist / 20; this.camera.far = dist * 4;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  #place() {
    const [w, h] = this.size;
    const put = (m, on) => {
      m.el.hidden = !on;
      if (!on) return;
      const v = m.at(this.state).project(this.camera);
      const x = Math.max(16, Math.min(w - 16, ((v.x + 1) / 2) * w)), y = Math.max(14, Math.min(h - 14, ((1 - v.y) / 2) * h));
      m.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    };
    this.markEls.forEach((m) => put(m, m.on(this.state)));
    this.pinEls.forEach((m) => put(m, this.pinsOn && this.state.unfold < 0.05));
  }
}

/** A closed solid between two outlines with the same number of points. */
export function loft(low, y0, high, y1, k = 1) {
  const p = [], n = low.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [ax, az] = low[i], [bx, bz] = low[j], [cx, cz] = high[j], [dx, dz] = high[i];
    p.push(ax * k, y0, az * k, bx * k, y0, bz * k, cx * k, y1, cz * k, ax * k, y0, az * k, cx * k, y1, cz * k, dx * k, y1, dz * k);
    p.push(0, y0, 0, bx * k, y0, bz * k, ax * k, y0, az * k, 0, y1, 0, dx * k, y1, dz * k, cx * k, y1, cz * k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}

/** Outline of a regular polygon. Side number 0 faces the viewer. */
export const polygon = (n, R) => Array.from({ length: n }, (_, k) => { const a = ((k - 0.5) * 2 * Math.PI) / n; return [R * Math.sin(a), R * Math.cos(a)]; });
export const outRadius = (n, a) => a / (2 * Math.sin(Math.PI / n));
export const inRadius = (n, a) => a / (2 * Math.tan(Math.PI / n));
