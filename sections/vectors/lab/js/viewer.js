// Reusable Three.js viewport: cameras, orbit controls, grid, axes, labels,
// picking, screenshots and WebGL-context management (contexts are released
// when a viewport scrolls far away, so many viewports can live on one page).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

export { THREE, CSS2DObject };

const viewers = new Set();
let dark = document.documentElement.dataset.theme !== 'light';
let last = performance.now();
const PR = Math.min(devicePixelRatio || 1, 2);
const tmpSize = new THREE.Vector2();
let shared, sharedFailed = false;
function sharedRenderer() {
  if (shared || sharedFailed) return shared;
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
    r.setPixelRatio(PR);
    r.setSize(16, 16, false);
    r.localClippingEnabled = true;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.setScissorTest(true);
    r.setClearColor(0x000000, 0);
    r.domElement.addEventListener('webglcontextlost', (e) => e.preventDefault());
    shared = r;
  } catch (e) { sharedFailed = true; console.warn('WebGL unavailable', e); }
  return shared;
}

/** Convert math coordinates (x, y, z with z up) to Three.js (y up). */
export const M = (x, y, z) => new THREE.Vector3(x, z, -y);
/** Convert a Three.js vector back to math coordinates. */
export const toMath = (v) => [v.x, -v.z, v.y];

export function label(text, cls = '') {
  const d = document.createElement('div');
  d.className = 'lbl ' + cls;
  d.textContent = text;
  return new CSS2DObject(d);
}

export function rod(a, b, r, mat, seg = 10) {
  const d = b.clone().sub(a), L = d.length() || 1e-6;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, seg, 1), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}

export function disposeTree(obj) {
  obj.traverse((o) => {
    if (o.isCSS2DObject) o.element.remove();
    o.geometry?.dispose?.();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
  });
}

function makeAxes(L) {
  const g = new THREE.Group();
  const defs = [
    ['x', new THREE.Vector3(1, 0, 0), 0xf87171],
    ['y', new THREE.Vector3(0, 0, -1), 0x34d399],
    ['z', new THREE.Vector3(0, 1, 0), 0x60a5fa],
  ];
  for (const [name, dir, col] of defs) {
    const mat = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.9 });
    const neg = new THREE.LineDashedMaterial({ color: col, transparent: true, opacity: 0.35, dashSize: 0.2, gapSize: 0.15 });
    const p = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), dir.clone().multiplyScalar(L)]), mat);
    const n = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), dir.clone().multiplyScalar(-L * 0.6)]), neg);
    n.computeLineDistances();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 14), new THREE.MeshBasicMaterial({ color: col }));
    cone.position.copy(dir.clone().multiplyScalar(L));
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const lb = label(name.toUpperCase(), 'ax');
    lb.element.style.color = '#' + col.toString(16).padStart(6, '0');
    lb.position.copy(dir.clone().multiplyScalar(L + 0.45));
    g.add(p, n, cone, lb);
  }
  return g;
}

export class Viewer {
  constructor(el, opts = {}) {
    this.el = el;
    this.o = Object.assign({ fov: 38, pos: [8, 6, 9], target: [0, 1.6, 0], grid: true, axes: false, gridSize: 20, auto: false, clip: false, size: 5, controls: true, interactive: true }, opts);
    this.scene = new THREE.Scene();
    this.persp = new THREE.PerspectiveCamera(this.o.fov, 1, 0.05, 500);
    this.ortho = new THREE.OrthographicCamera(-5, 5, 5, -5, -200, 500);
    this.camera = this.persp;
    this.isOrtho = false;
    this.onFrame = [];
    this.renderer = null;
    this.visible = false;

    this.scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x1a1033, 1.25));
    const d1 = new THREE.DirectionalLight(0xffffff, 1.5); d1.position.set(6, 10, 7);
    const d2 = new THREE.DirectionalLight(0x9db7ff, 0.6); d2.position.set(-7, 4, -6);
    this.scene.add(d1, d2);

    this.world = new THREE.Group();
    this.scene.add(this.world);
    this.axes = makeAxes(this.o.gridSize * 0.28);
    this.scene.add(this.axes);
    this.setAxes(this.o.axes);
    this.buildGrid();

    this.labels = new CSS2DRenderer();
    this.labels.domElement.className = 'css2d';
    el.appendChild(this.labels.domElement);

    // The page scrolls with the wheel or a vertical swipe; Ctrl + wheel or a pinch zooms the scene.
    el.addEventListener('wheel', (e) => { if (!e.ctrlKey) e.stopImmediatePropagation(); }, { capture: true });
    this.controls = new OrbitControls(this.camera, el);
    el.style.touchAction = 'pan-y';
    el.addEventListener('pointerdown', () => { this.controls.autoRotate = false; });
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.autoRotate = this.o.auto;
    this.controls.autoRotateSpeed = 1.2;
    this.controls.enabled = this.o.controls;
    this.controls.minDistance = 2;
    this.controls.maxDistance = 60;
    // Overlay buttons must not start an orbit drag.
    el.querySelectorAll('.vp-tools,.vp-info>*').forEach((x) => x.addEventListener('pointerdown', (e) => e.stopPropagation()));
    

    this.reset();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(el);
    this.io = new IntersectionObserver(([e]) => this.setVisible(e.isIntersecting), { rootMargin: '250px' });
    this.io.observe(el);
    viewers.add(this);
  }

  buildGrid() {
    if (this.grid) { this.scene.remove(this.grid); disposeTree(this.grid); }
    const s = this.o.gridSize;
    this.grid = new THREE.GridHelper(s, s, dark ? 0x4b4f7a : 0xb8bcd8, dark ? 0x1f2446 : 0xdfe2f0);
    this.grid.material.transparent = true;
    this.grid.material.opacity = 0.85;
    this.grid.position.y = -0.001;
    this.grid.visible = this.o.grid !== false && (this.gridOn ?? true);
    this.scene.add(this.grid);
  }

  setGrid(on) { this.gridOn = on; this.grid.visible = on; }
  setAxes(on) { this.axes.visible = on; this.axes.traverse((o) => o.isCSS2DObject && (o.visible = on)); }

  /** Each viewport owns only a cheap 2D canvas; one shared WebGL renderer
   *  draws every scene and the result is copied in. iOS Safari kills tabs
   *  that hold several WebGL contexts, so the page never creates more than one. */
  attach() {
    if (this.canvas) return;
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.el.prepend(this.canvas);
    this.resize();
  }

  setVisible(v) { this.visible = v; if (v) this.attach(); }

  resize() {
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (!w || !h) return;
    this.persp.aspect = w / h;
    const f = Math.tan((this.o.fov * Math.PI) / 360); this.persp.fov = (Math.atan(f * Math.max(1, 1.25 / (w / h))) * 360) / Math.PI;
    this.persp.updateProjectionMatrix();
    const s = this.o.size, a = w / h;
    Object.assign(this.ortho, { left: -s * a, right: s * a, top: s, bottom: -s });
    this.ortho.updateProjectionMatrix();
    if (this.canvas) { this.canvas.width = Math.max(1, Math.floor(w * PR)); this.canvas.height = Math.max(1, Math.floor(h * PR)); }
    this.labels.setSize(w, h);
  }

  reset(pos = this.o.pos, target = this.o.target) {
    this.persp.position.set(...pos);
    this.ortho.position.set(...pos);
    this.ortho.zoom = 1;
    this.ortho.updateProjectionMatrix();
    this.controls.target.set(...target);
    this.controls.update();
  }

  setOrtho(on) {
    const from = this.camera, to = on ? this.ortho : this.persp;
    to.position.copy(from.position);
    to.quaternion.copy(from.quaternion);
    if (on) {
      const dist = from.position.distanceTo(this.controls.target);
      this.ortho.zoom = (this.o.size * 2) / (2 * dist * Math.tan((this.persp.fov * Math.PI) / 360));
      this.ortho.updateProjectionMatrix();
    }
    this.camera = to;
    this.isOrtho = on;
    this.controls.object = to;
    this.controls.update();
  }

  /** Rotate the camera around the target (keyboard navigation). */
  orbit(dAz, dPol) {
    const c = this.camera, t = this.controls.target;
    const off = c.position.clone().sub(t);
    const sph = new THREE.Spherical().setFromVector3(off);
    sph.theta += dAz;
    sph.phi = Math.min(Math.PI - 0.05, Math.max(0.05, sph.phi + dPol));
    off.setFromSpherical(sph);
    c.position.copy(t).add(off);
    c.lookAt(t);
  }
  zoom(f) {
    if (this.isOrtho) { this.ortho.zoom = Math.max(0.2, Math.min(8, this.ortho.zoom / f)); this.ortho.updateProjectionMatrix(); }
    else { const t = this.controls.target; this.persp.position.sub(t).multiplyScalar(f).add(t); }
  }

  /** Raycast from a pointer event against a list of meshes. */
  pick(ev, objs) {
    const r = this.el.getBoundingClientRect();
    const v = new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    const rc = new THREE.Raycaster();
    rc.setFromCamera(v, this.camera);
    return rc.intersectObjects(objs, false)[0] || null;
  }

  /** Report clicks (not drags) to fn(ev). */
  onClick(fn) {
    let sx = 0, sy = 0;
    this.el.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
    this.el.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - sx, e.clientY - sy) < 6 && !e.target.closest('.vp-tools,.vp-info')) fn(e);
    });
  }

  render() {
    if (!this.canvas) return;
    const r = sharedRenderer();
    if (!r) return this.noGL();
    const W = this.canvas.width, H = this.canvas.height, w = W / PR, h = H / PR;
    const size = r.getSize(tmpSize);
    if (size.x < w || size.y < h) r.setSize(Math.max(size.x, Math.ceil(w)), Math.max(size.y, Math.ceil(h)), false);
    r.setViewport(0, 0, w, h);
    r.setScissor(0, 0, w, h);
    r.clear();
    r.render(this.scene, this.camera);
    const src = r.domElement;
    this.ctx.clearRect(0, 0, W, H);
    this.ctx.drawImage(src, 0, src.height - H, W, H, 0, 0, W, H);
    this.labels.render(this.scene, this.camera);
  }

  noGL() {
    if (this.el.querySelector('.nogl')) return;
    const p = document.createElement('p');
    p.className = 'nogl small muted';
    p.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;padding:20px;text-align:center';
    p.textContent = 'Your browser could not start WebGL for this 3D view. Try another browser or enable hardware acceleration.';
    this.el.appendChild(p);
  }

  /** PNG snapshot including the HTML labels, composited on a solid background. */
  async snapshot() {
    this.attach();
    this.render();
    const src = this.canvas, W = src.width, H = src.height, k = W / this.el.clientWidth;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = getComputedStyle(document.body).getPropertyValue('--bg2') || '#0a0f22';
    g.fillRect(0, 0, W, H);
    g.drawImage(src, 0, 0);
    const box = this.el.getBoundingClientRect();
    this.el.querySelectorAll('.css2d .lbl').forEach((n) => {
      if (n.style.display === 'none') return;
      const b = n.getBoundingClientRect(), cs = getComputedStyle(n);
      if (!b.width) return;
      const x = (b.left - box.left) * k, y = (b.top - box.top) * k, w = b.width * k, h = b.height * k;
      g.fillStyle = cs.backgroundColor;
      g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, 6 * k) : g.rect(x, y, w, h); g.fill();
      g.fillStyle = cs.color;
      g.font = `${cs.fontWeight} ${parseFloat(cs.fontSize) * k}px Manrope, sans-serif`;
      g.textBaseline = 'middle'; g.textAlign = 'center';
      g.fillText(n.textContent, x + w / 2, y + h / 2);
    });
    g.font = `700 ${14 * k}px Manrope, sans-serif`; g.fillStyle = 'rgba(160,170,220,.8)'; g.textAlign = 'left';
    g.fillText('PYRAMID LAB', 14 * k, H - 16 * k);
    return new Promise((res) => c.toBlob(res, 'image/png'));
  }
}

function loop(t) {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  for (const v of viewers) {
    if (!v.el.isConnected) { viewers.delete(v); v.ro.disconnect(); v.io.disconnect(); disposeTree(v.scene); continue; }
    if (!v.visible || !v.canvas) continue;
    v.controls.update();
    for (const f of v.onFrame) f(dt, t / 1000);
    v.render();
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

export const isDark = () => dark;
/** Tag a line/edge material so its colour follows the light/dark theme. */
export function themeEdge(mat, d = '#e0e7ff', l = '#312e81') {
  mat.userData.te = [d, l];
  mat.color.set(dark ? d : l);
  return mat;
}
export function setViewerTheme(isDarkNow) {
  if (dark === isDarkNow) return;
  dark = isDarkNow;
  for (const v of viewers) {
    v.buildGrid();
    v.scene.traverse((o) => { const te = o.material?.userData?.te; if (te) o.material.color.set(dark ? te[0] : te[1]); });
  }
  dispatchEvent(new Event('pl-theme'));
}
