// Turns pasted code into a real 3D scene. Used only by sandbox.js: everything here works inside the closed frame.
// Two ways:
//   only JavaScript       the scene, the light, the floor and the mouse are ready (see `stage`), the code only adds figures
//   a whole page (HTML)   it runs as it is, but every three.js figure can be turned with the mouse or a finger (see `hook`)
// The functions hook and stage are sent into the frame as text on one line, so: no comments with two slashes inside them.

const CDN = 'https://cdn.jsdelivr.net/npm/three@0.164.1/', CORE = `${CDN}build/three.module.min.js`;
/** `three` for the pasted code: the same library, but the page knows about every new renderer. */
const WRAP = `data:text/javascript,${encodeURIComponent(`import * as R from '${CORE}'; export * from '${CORE}'; export class WebGLRenderer extends R.WebGLRenderer { constructor(o) { super(o); window.mathlab3d?.(this); } }`)}`;
const LINKS = { three: WRAP, 'three/addons/': `${CDN}examples/jsm/`, 'three/examples/jsm/': `${CDN}examples/jsm/` };

export const isPage = (s) => /<(!doctype|html|head|body|script|style|svg|canvas|div|main|section|h1|p|button|table|a-scene)\b[^>]*>/i.test(s);
const oneLine = (f) => `(${f})`.replace(/\n\s*/g, ' ');
const blank = (s) => s.replace(/[^\n]/g, ''); // the numbers of lines in errors stay right

/** Mouse and finger for every three.js picture, also from an old version of the library that a page brings itself. */
function hook() {
  const say = (kind) => parent.parent.postMessage({ mathlabRun: kind, text: '' }, '*'), get = HTMLCanvasElement.prototype.getContext;
  let told = false;
  HTMLCanvasElement.prototype.getContext = function (type, ...more) { if (!told && /webgl/.test(type)) { told = true; say('3d'); } return get.call(this, type, ...more); };

  /* drag turns the camera around the figure, the wheel or two fingers change the distance */
  window.mathlabTurn = (camera, dom, changed, target) => {
    const at = new Map(), up = 1.52;
    let aim = target, gap = 0;
    const where = () => { if (aim) return aim; const d = camera.getWorldDirection(camera.position.clone()), p = camera.position, far = Math.max(-p.dot(d), p.length() * 0.2, 0.1); return (aim = p.clone().addScaledVector(d, far)); };
    const move = (da, de, k = 1) => {
      const c = where(), v = camera.position.clone().sub(c), r = Math.max(v.length() * k, 0.05), a = Math.atan2(v.x, v.z) - da, e = Math.max(-up, Math.min(up, Math.asin(Math.max(-1, Math.min(1, v.y / v.length()))) + de));
      camera.position.set(c.x + r * Math.cos(e) * Math.sin(a), c.y + r * Math.sin(e), c.z + r * Math.cos(e) * Math.cos(a));
      if (camera.isOrthographicCamera && k !== 1) { camera.zoom /= k; camera.updateProjectionMatrix(); }
      camera.lookAt(c); changed();
    };
    dom.style.touchAction = 'none'; dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', (e) => { at.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; try { dom.setPointerCapture(e.pointerId); } catch { /* the pointer is gone */ } });
    dom.addEventListener('pointermove', (e) => {
      const was = at.get(e.pointerId);
      if (!was) return;
      at.set(e.pointerId, [e.clientX, e.clientY]);
      if (at.size === 1) { move((e.clientX - was[0]) * 0.009, (e.clientY - was[1]) * 0.009); return; }
      const [p, q] = [...at.values()], now = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (gap && now) move(0, 0, gap / now);
      gap = now;
    });
    for (const n of ['pointerup', 'pointercancel']) dom.addEventListener(n, (e) => { at.delete(e.pointerId); gap = 0; });
    dom.addEventListener('wheel', (e) => { e.preventDefault(); move(0, 0, Math.exp(Math.max(-100, Math.min(100, e.deltaY)) * 0.0012)); }, { passive: false });
    return move;
  };

  /* the page asks for a small picture of the work: it is taken right after the next frame is drawn */
  let want = false, again = null;
  window.mathlabSnap = (from) => {
    if (!want || !from?.width) return;
    want = false;
    const c = document.createElement('canvas'), g = c.getContext('2d'), k = Math.max(360 / from.width, 225 / from.height), w = from.width * k, h = from.height * k;
    c.width = 360; c.height = 225; g.fillStyle = '#e8f1fc'; g.fillRect(0, 0, 360, 225);
    let img = '';
    try { g.drawImage(from, (360 - w) / 2, (225 - h) / 2, w, h); for (const q of [0.75, 0.5, 0.25]) if ((img = c.toDataURL('image/jpeg', q)).length < 39000) break; } catch { /* a picture from another site closes the canvas */ }
    parent.parent.postMessage({ mathlabRun: 'shot', img }, '*');
  };
  addEventListener('message', (e) => {
    if (e.source !== parent.parent || e.data?.mathlabAsk !== 'shot') return;
    want = true; again?.();
    setTimeout(() => window.mathlabSnap([...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0]), 500);
  });

  /* a renderer of the pasted code: the first picture shows which scene and camera it uses */
  window.mathlab3d = (r) => {
    if (window.mathlabStage || r.mathlabSeen) return;
    r.mathlabSeen = true;
    const draw = r.render;
    let seen = null;
    r.render = function (scene, camera) {
      if (!seen && camera?.isCamera && scene?.isScene && !r.getRenderTarget?.()) { seen = [scene, camera]; again = () => r.render(...seen); if (!window.mathlabOwnMouse) window.mathlabTurn(camera, r.domElement, () => draw.call(r, ...seen)); }
      const out = draw.call(r, scene, camera); if (want && seen?.[0] === scene) window.mathlabSnap(r.domElement); return out;
    };
  };
  /* old pages load the library as a file and use the global THREE */
  let lib;
  Object.defineProperty(window, 'THREE', { configurable: true, set(v) { lib = v; }, get() {
    const Real = lib?.WebGLRenderer;
    if (Real && !Real.mathlab && !lib[Symbol.toStringTag]) try { const Next = function (o) { const r = new Real(o); window.mathlab3d(r); return r; }; Next.mathlab = true; Next.prototype = Real.prototype; lib.WebGLRenderer = Next; } catch { /* this copy cannot be changed */ }
    return lib;
  } });
}

/** The ready scene for code without a page. Gives the code: THREE, scene, camera, renderer, controls, and short commands for figures. */
function stage(THREE) {
  const T = THREE, scene = new T.Scene(), camera = new T.PerspectiveCamera(38, 1, 0.05, 5000), ours = new T.Group(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch { console.error('This browser cannot show 3D. Turn on hardware acceleration or try Chrome.'); return; }
  const dom = renderer.domElement, draw = renderer.render.bind(renderer), aim = new T.Vector3(), ticks = [], INK = 0x0c3c78;
  dom.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block';
  document.body.append(dom);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.render = () => {};
  const size = renderer.setSize.bind(renderer); renderer.setSize = () => {}; renderer.setPixelRatio = () => {};
  const fit = () => { size(innerWidth || 1, innerHeight || 1, false); camera.aspect = (innerWidth || 1) / (innerHeight || 1); camera.updateProjectionMatrix(); };
  addEventListener('resize', () => { fit(); frame(); });

  /* light and floor */
  const sky = new T.HemisphereLight(0xffffff, 0xb9c8e0, 2.1), sun = new T.DirectionalLight(0xffffff, 1.9), lights = new T.Group();
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.04; lights.add(sky, sun, sun.target);
  const floor = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShadowMaterial({ opacity: 0.16 })), grid = new T.GridHelper(1, 20, 0x8fb1dc, 0xc9d8ec);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; ours.add(lights, floor, grid); ours.name = 'mathlab'; scene.add(ours);

  /* the place of the camera comes from the size of the figure */
  const from = new T.Vector3(5, 4, 8); camera.position.copy(from); camera.lookAt(0, 0, 0);
  let world = scene, touched = false, count = -1, near = 0;
  const things = () => world.children.filter((x) => x !== ours && !x.isLight && !x.isCamera && !x.isLightHelper);
  const own = () => !camera.position.equals(from);
  function frame(first) {
    const box = new T.Box3(); world.updateMatrixWorld(true);
    things().forEach((x) => x.traverse((o) => { if ((o.isMesh || o.isLine || o.isPoints) && o.visible && o.geometry) { box.expandByObject(o, true); if (o.isMesh && first !== undefined) { o.castShadow = true; o.receiveShadow = !o.material?.transparent; } } }));
    if (box.isEmpty()) return;
    const ball = box.getBoundingSphere(new T.Sphere()), R = Math.max(ball.radius, 0.2), step = 10 ** Math.floor(Math.log10(R)), wide = Math.ceil((R * 2.4) / step) * step * 2;
    if (!Number.isFinite(R)) return;
    floor.scale.setScalar(wide * 2); floor.position.set(0, box.min.y - R * 0.004, 0); grid.scale.setScalar(wide); grid.position.set(0, box.min.y - R * 0.006, 0);
    sun.position.set(ball.center.x + R * 2, ball.center.y + R * 4, ball.center.z + R * 2.4); sun.target.position.copy(ball.center);
    Object.assign(sun.shadow.camera, { left: -R * 1.6, right: R * 1.6, top: R * 1.6, bottom: -R * 1.6, near: 0.01, far: R * 9 }); sun.shadow.camera.updateProjectionMatrix();
    camera.near = R / 200; camera.far = R * 200; camera.updateProjectionMatrix();
    if (touched) return;
    const old = aim.clone(), half = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect));
    aim.copy(ball.center);
    if (!near) camera.position.copy(ball.center).addScaledVector(new T.Vector3(0.45, 0.42, 0.95).normalize(), (R * 1.02) / Math.sin(half));
    else camera.position.sub(old).setLength((R * 1.02) / Math.sin(half)).add(aim);
    near = R; camera.lookAt(aim);
  }
  const turn = window.mathlabTurn(camera, dom, () => {}, aim);
  for (const n of ['pointerdown', 'wheel']) dom.addEventListener(n, () => { touched = true; }, { passive: true });
  dom.addEventListener('dblclick', () => { touched = false; near = 0; frame(); });
  dom.tabIndex = 0; dom.setAttribute('role', 'img'); dom.setAttribute('aria-label', '3D figure. Drag or use the arrow keys to turn it.'); dom.style.outline = 'none';
  addEventListener('keydown', (e) => { const k = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1], '+': [0, 0, 0.9], '-': [0, 0, 1.1] }[e.key]; if (k && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { e.preventDefault(); touched = true; turn(...k); } });

  let last = performance.now(), begun = last, ready = false, sway = 0;
  function loop(t) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (t - last) / 1000); last = t;
    for (const f of [...ticks]) try { f((t - begun) / 1000, dt); } catch (err) { ticks.splice(ticks.indexOf(f), 1); console.error(err); }
    if (!ready) return;
    const n = things().length;
    if (n !== count) { count = n; frame(true); }
    if (!touched && !still) { const was = Math.sin(sway * 0.35); sway += dt; turn((was - Math.sin(sway * 0.35)) * 0.75, 0); } /* a slow swing shows that it is 3D */
    draw(world, camera); window.mathlabSnap(dom);
  }
  fit(); requestAnimationFrame(loop);

  /* short commands: every one makes a figure, puts it on the floor and gives it back */
  const paint = (c, more) => new T.MeshStandardMaterial({ color: c ?? 0x4f8cff, roughness: 0.55, metalness: 0.05, flatShading: false, ...more });
  const put = (geo, color, y = 0, edges = 24) => { const m = new T.Mesh(geo, paint(color)); if (edges) m.add(new T.LineSegments(new T.EdgesGeometry(geo, edges), new T.LineBasicMaterial({ color: INK }))); m.position.y = y; scene.add(m); return m; };
  const flat = (g) => { const f = g.toNonIndexed(); f.computeVertexNormals(); return f; };
  const V = (p) => new T.Vector3(...(Array.isArray(p) ? p : [p.x, p.y, p.z]));
  const tube = (points, color, w) => { const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(V), false, 'centripetal'), Math.max(2, Math.min(600, points.length * 3)), w, 10), paint(color)); scene.add(m); return m; };
  const commands = {
    box: (a = 4, h = a, b = a, color) => put(new T.BoxGeometry(a, h, b), color, h / 2),
    prism: (n = 6, r = 2, h = 5, color) => put(flat(new T.CylinderGeometry(r, r, h, n)), color, h / 2),
    pyramid: (n = 4, r = 3, h = 5, color) => put(flat(new T.ConeGeometry(r, h, n)), color, h / 2),
    cylinder: (r = 2, h = 5, color) => put(new T.CylinderGeometry(r, r, h, 72), color, h / 2),
    cone: (r = 2, h = 5, color) => put(new T.ConeGeometry(r, h, 72), color, h / 2),
    frustum: (R = 3, r = 1.5, h = 4, color, n = 72) => put(n < 20 ? flat(new T.CylinderGeometry(r, R, h, n)) : new T.CylinderGeometry(r, R, h, n), color, h / 2),
    sphere: (r = 3, color) => put(new T.SphereGeometry(r, 64, 40), color, r, 0),
    point: (x = 0, y = 0, z = 0, color = 0xe0463e) => { const m = new T.Mesh(new T.SphereGeometry(0.11, 20, 14), paint(color)); m.position.set(x, y, z); scene.add(m); return m; },
    line: (a, b, color = INK) => { const p = V(a), q = V(b), m = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, p.distanceTo(q) || 0.001, 10), paint(color)); m.position.copy(p).add(q).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.sub(p).normalize()); scene.add(m); return m; },
    curve: (f, a = 0, b = 10, color = 0xe0463e, w = 0.06) => tube(Array.from({ length: 161 }, (_, i) => f(a + ((b - a) * i) / 160)).filter((p) => V(p).toArray().every(Number.isFinite)), color, w),
    surface: (f, s = 3, color) => {
      const n = 72, geo = new T.PlaneGeometry(2 * s, 2 * s, n, n); geo.rotateX(-Math.PI / 2);
      const p = geo.attributes.position, ys = [];
      for (let i = 0; i < p.count; i++) { let y = +f(p.getX(i), -p.getZ(i)); if (!Number.isFinite(y)) y = +f(p.getX(i) + 1e-4, -p.getZ(i) + 1e-4); y = Number.isFinite(y) ? Math.max(-4 * s, Math.min(4 * s, y)) : 0; p.setY(i, y); ys.push(y); }
      const lo = ys.reduce((a, b) => Math.min(a, b)), hi = ys.reduce((a, b) => Math.max(a, b)), c = new T.Color(), all = [];
      ys.forEach((y) => { c.setHSL(0.62 - 0.5 * ((y - lo) / (hi - lo || 1)), 0.7, 0.58); all.push(c.r, c.g, c.b); });
      if (color === undefined) geo.setAttribute('color', new T.Float32BufferAttribute(all, 3));
      geo.computeVertexNormals();
      const m = new T.Mesh(geo, paint(color ?? 0xffffff, { side: T.DoubleSide, vertexColors: color === undefined })); scene.add(m); return m;
    },
    spin: (f, a = 0, b = 4, color) => {
      const pts = Array.from({ length: 81 }, (_, i) => { const x = a + ((b - a) * i) / 80; return new T.Vector2(Math.max(0, Math.abs(+f(x)) || 0), x); }), geo = new T.LatheGeometry([new T.Vector2(0, a), ...pts, new T.Vector2(0, b)], 72); geo.rotateZ(-Math.PI / 2);
      const m = new T.Mesh(geo, paint(color, { side: T.DoubleSide })); scene.add(m); return m;
    },
    label: (text, x = 0, y = 0, z = 0, color = '#0c3c78') => {
      if (typeof text === 'object' || typeof x === 'object') { const p = V(typeof x === 'object' ? x : [0, 0, 0]); [x, y, z] = p.toArray(); }
      const c = document.createElement('canvas'), g = c.getContext('2d'), font = '600 44px "Segoe UI", Arial, sans-serif', words = String(text).slice(0, 80); g.font = font;
      c.width = Math.ceil(g.measureText(words).width) + 36; c.height = 68; g.font = font; g.fillStyle = 'rgba(255,255,255,.88)'; g.beginPath(); g.roundRect(0, 0, c.width, c.height, 14); g.fill(); g.fillStyle = typeof color === 'number' ? `#${color.toString(16).padStart(6, '0')}` : color; g.textBaseline = 'middle'; g.fillText(words, 18, 36);
      const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
      const s = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false, sizeAttenuation: false })); s.scale.set((c.width / c.height) * 0.052, 0.052, 1); s.position.set(x, y, z); s.renderOrder = 9; scene.add(s); return s;
    },
    tick: (f) => { if (typeof f === 'function') ticks.push(f); }
  };
  const names = { scene, camera, renderer, controls: { target: aim, update() {}, addEventListener() {}, enableDamping: true }, ...commands };
  for (const [k, v] of Object.entries(names)) Object.defineProperty(window, k, { configurable: true, writable: true, value: v });
  /** The code may have made a scene of its own. Called after the code, and also when the code stopped with an error. */
  window.mathlabDone = (s, c) => {
    if (s?.isScene && s !== world) { world = s; world.add(ours); }
    if (c?.isCamera && c !== camera && c.position.length() > 0) { camera.position.copy(c.position); }
    if (own()) { const R = camera.position.length(); near = R; touched = false; from.set(NaN, 0, 0); }
    let lit = 0; world.traverse((x) => { if (x.isLight && x.parent !== lights) lit++; });
    if (lit) { sky.intensity = 0.7; sun.intensity = 0.7; }
    count = -1; ready = true;
    if (!things().length) setTimeout(() => { if (!things().length) parent.parent.postMessage({ mathlabRun: 'empty', text: '' }, '*'); }, 1500);
  };
}

/** Code that was written for another address of three.js uses our copy. The other libraries stay. */
const readdress = (code) => code
  .replace(/((?:from|import)\s*\(?\s*)(['"])https?:\/\/[^'"\s]*?three(?:@[^/'"]*)?\/(?:examples\/jsm|addons)\/([^'"?]+)[^'"]*\2/g, '$1$2three/addons/$3$2')
  .replace(/((?:from|import)\s*\(?\s*)(['"])https?:\/\/[^'"\s]*?\/three(?:@[^/'"]*)?(?:\/build\/three[\w.]*\.js)?(?:\?[^'"]*)?\2/g, '$1$2three$2');

const start = (code, imports, own) => `<script>${own ? 'window.mathlabOwnMouse=true;' : ''}${oneLine(hook)}()</script><script type="importmap">${JSON.stringify({ imports })}</script>`;
const mouse = (code) => /\b(Orbit|Trackball|Arcball|Map|Fly|FirstPerson|PointerLock|Drag|Transform)Controls\b/.test(code);

/** A whole page from the AI. */
export function pageWith(code) {
  const imports = { ...LINKS };
  const body = readdress(code).replace(/<script[^>]*type\s*=\s*["']?importmap["']?[^>]*>([\s\S]*?)<\/script>/gi, (all, json) => {
    try { for (const [k, v] of Object.entries(JSON.parse(json).imports || {})) if (!(k in LINKS)) imports[k] = String(v); } catch { /* a broken map: ours is enough */ }
    return blank(all);
  });
  return start(code, imports, mouse(code)) + body;
}

/** Only JavaScript: with a renderer of its own it gets an empty page, without one it gets the ready scene. */
export function sceneWith(code) {
  const whole = /new\s+(?:THREE\s*\.\s*)?WebGLRenderer\b/.test(code), safe = (s) => s.replace(/<\/(script)/gi, '<\\/$1');
  let body = readdress(code);
  if (!whole) body = body // the scene, THREE and the mouse are ready
    .replace(/^[ \t]*import\s+\*\s+as\s+THREE\s+from\s*['"]three['"];?/gm, blank)
    .replace(/^[ \t]*import\s*\{([^}]*)\}\s*from\s*['"]three['"];?/gm, (all, names) => `const {${names.replace(/\s+as\s+/g, ': ')}} = THREE;`)
    .replace(/^[ \t]*import\s*\{\s*OrbitControls\s*\}\s*from\s*['"][^'"]*OrbitControls[^'"]*['"];?/gm, blank);
  const css = '<style>html,body{margin:0;height:100%;overflow:hidden;background:linear-gradient(#f7fbff,#dcebfc);font:16px "Segoe UI",Arial,sans-serif}canvas{display:block}</style>';
  // code for a page that was not pasted looks for its parts by a name: they are made here
  const parts = `<script>{const old=document.getElementById.bind(document),make=(id)=>{const e=document.createElement(/canvas|^c$/i.test(id)?'canvas':'div');e.id=id;if(/canvas|^c$|container|scene|app|root|view/i.test(id))e.style.cssText='width:100vw;height:100vh;display:block';document.body.append(e);return e};document.getElementById=(id)=>old(id)||make(id);const q=document.querySelector.bind(document);document.querySelector=(s)=>q(s)||(/^#[\\w-]+$/.test(s)?make(s.slice(1)):null)}</script>`;
  const ready = `<script type="module">import * as THREE from 'three'; import { OrbitControls } from 'three/addons/controls/OrbitControls.js'; ${whole ? 'window.THREE = { ...THREE, OrbitControls }; window.OrbitControls = OrbitControls;' : `window.mathlabStage = true; const Ready = function () { return window.controls; }; window.THREE = { ...THREE, OrbitControls: Ready }; window.OrbitControls = Ready; ${oneLine(stage)}(THREE);`}</script>`;
  const end = whole ? '' : '\n;{ let s, c; try { s = scene; } catch {} try { c = camera; } catch {} window.mathlabDone?.(s, c); }';
  const late = whole ? '' : '<script>addEventListener("load", () => setTimeout(() => { if (!window.mathlabDone) console.error("The 3D library did not load. Check the internet and press Run again."); else if (!window.mathlabWas) window.mathlabDone(); }, 60))</script>';
  return `<meta charset="utf-8"><meta name="viewport" content="width=device-width">${css}<body>${start(code, LINKS, mouse(code) && whole)}${parts}${ready}${late}<script type="module">${safe(body)}${end.replace('window.mathlabDone?.(s, c);', 'window.mathlabWas = true; window.mathlabDone?.(s, c);')}</script>`;
}
