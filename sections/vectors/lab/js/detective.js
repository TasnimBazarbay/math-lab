// Geometry Detective: find parallel, intersecting and skew lines, parallel and perpendicular planes on a cube.
import { Viewer, THREE, M, label, rod } from './viewer.js';
import { $, icon, icons } from './ui.js';
const rnd = (a) => a[Math.floor(Math.random() * a.length)];

/* ---------------- Geometry Detective ---------------- */
const P = { A: [0, 0, 0], B: [3, 0, 0], C: [3, 3, 0], D: [0, 3, 0] };
['A', 'B', 'C', 'D'].forEach((k) => (P[k + '₁'] = [P[k][0], P[k][1], 3]));
const LINES = ['AB', 'BC', 'CD', 'DA', 'A₁B₁', 'B₁C₁', 'C₁D₁', 'D₁A₁', 'AA₁', 'BB₁', 'CC₁', 'DD₁', 'AC', 'BD', 'A₁C₁', 'B₁D₁', 'AB₁', 'DC₁'];
const PLANES = { ABCD: 'ABCD', 'A₁B₁C₁D₁': 'A₁B₁C₁D₁', 'ABB₁A₁': 'ABB₁A₁', 'DCC₁D₁': 'DCC₁D₁', 'ADD₁A₁': 'ADD₁A₁', 'BCC₁B₁': 'BCC₁B₁', 'AA₁C₁C': 'AA₁C₁C' };
const ends = (n) => { const m = n.match(/[A-D]₁?/g); return [P[m[0]], P[m[1]]]; };
const pts = (n) => n.match(/[A-D]₁?/g).map((k) => P[k]);
const sub = (a, b) => a.map((x, i) => x - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nz = (v) => Math.hypot(...v) > 1e-9;
function lineRel(x, y) { // relation of two different lines (as infinite lines)
  const [a1, a2] = ends(x), [b1, b2] = ends(y), u = sub(a2, a1), v = sub(b2, b1), w = sub(b1, a1);
  if (!nz(cross(u, v))) return nz(cross(u, w)) ? 'par' : 'same';
  return Math.abs(dot(cross(u, v), w)) < 1e-9 ? 'int' : 'skew';
}
const normal = (n) => { const q = pts(n); return cross(sub(q[1], q[0]), sub(q[2], q[0])); };
function planeRel(x, y) { const a = normal(x), b = normal(y); if (!nz(cross(a, b))) { const d = dot(a, sub(pts(y)[0], pts(x)[0])); return Math.abs(d) < 1e-9 ? 'same' : 'par'; } return Math.abs(dot(a, b)) < 1e-9 ? 'perp' : 'other'; }
const WORD = { par: 'parallel', int: 'intersecting', skew: 'skew', perp: 'perpendicular' };

function makeTask() {
  for (;;) {
    if (Math.random() < 0.65) {
      const ref = rnd(LINES.slice(0, 14)), want = rnd(['par', 'int', 'skew']);
      const good = LINES.filter((l) => l !== ref && lineRel(ref, l) === want);
      if (good.length) return { kind: 'line', ref, want, good, text: `Click a line that is <b>${WORD[want]}</b> ${want === 'int' ? 'with' : 'to'} line <b>${ref}</b>.` };
    } else {
      const names = Object.keys(PLANES), ref = rnd(names.slice(0, 6)), want = rnd(['par', 'perp']);
      const good = names.filter((p) => p !== ref && planeRel(ref, p) === want);
      if (good.length) return { kind: 'plane', ref, want, good, text: `Click a plane that is <b>${WORD[want]}</b> to plane <b>(${ref})</b>.` };
    }
  }
}

export function detective(view) {
  const ROUNDS = 8;
  let round = 0, score = 0, task = null, done = false;
  view.innerHTML = `<p class="muted">Read the task and click the right line or face of the cube. Turn the cube to see it better.</p>
  <div class="demo"><div class="vp" id="gdVp"><span class="vp-hint">Drag to rotate · click a line or a face</span></div>
    <div class="card pan"><div class="prh"><span class="pill" id="gdR"></span><span class="pill g" id="gdS"></span></div><h3 id="gdT" class="gdt"></h3><div class="qfb" id="gdF"></div>
      <div class="btns"><button class="btn p" id="gdN" hidden>Next ${icon('arrow-right')}</button><button class="btn" id="gdShow">${icon('eye')} Show answers</button></div>
      <details class="small"><summary>Remember the words</summary><p><b>Parallel lines</b> lie in one plane and do not meet. <b>Intersecting lines</b> have one common point (maybe outside the cube). <b>Skew lines</b> do not lie in one plane.</p><p><b>Parallel planes</b> have no common points. <b>Perpendicular planes</b> meet at a right angle.</p></details></div></div>`;
  const vw = new Viewer($('gdVp'), { pos: [6.5, 5, 7.5], target: [0, 1.5, 0], gridSize: 12 });
  const g = new THREE.Group(); vw.world.add(g);
  const off = (p) => M(p[0] - 1.5, p[1] - 1.5, p[2]);
  const lineObj = {}, planeObj = {}, hits = [];
  for (const n of LINES) {
    const [a, b] = ends(n), A = off(a), B = off(b), d = B.clone().sub(A).normalize();
    const vis = rod(A, B, 0.035, new THREE.MeshBasicMaterial({ color: '#1e3a5f' }));
    const ext = 0.9, hit = rod(A.clone().addScaledVector(d, -0.05), B.clone().addScaledVector(d, 0.05), 0.16, new THREE.MeshBasicMaterial({ visible: false }));
    hit.userData = { type: 'line', name: n };
    const long = rod(A.clone().addScaledVector(d, -ext), B.clone().addScaledVector(d, ext), 0.02, new THREE.MeshBasicMaterial({ color: '#94a3b8', transparent: true, opacity: 0.5 }));
    long.visible = false;
    g.add(vis, hit, long); hits.push(hit); lineObj[n] = { vis, long };
  }
  for (const n of Object.keys(PLANES)) {
    const q = pts(n).map(off), geo = new THREE.BufferGeometry().setFromPoints([q[0], q[1], q[2], q[0], q[2], q[3]]); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#4f7cf0', transparent: true, opacity: n === 'AA₁C₁C' ? 0.1 : 0.07, side: THREE.DoubleSide, depthWrite: false }));
    m.userData = { type: 'plane', name: n }; g.add(m); planeObj[n] = m; hits.push(m);
  }
  Object.entries(P).forEach(([k, p]) => { const l = label(k); l.position.copy(off(p).multiplyScalar(1.12).add(new THREE.Vector3(0, 0.1, 0))); g.add(l); });
  const paint = () => {
    for (const [n, o] of Object.entries(lineObj)) { const ref = task.kind === 'line' && n === task.ref; o.vis.material.color.set(ref ? '#f59e0b' : '#1e3a5f'); o.vis.scale.set(ref ? 2 : 1, 1, ref ? 2 : 1); o.long.visible = ref; }
    for (const [n, m] of Object.entries(planeObj)) { const ref = task.kind === 'plane' && n === task.ref; m.material.color.set(ref ? '#f59e0b' : '#4f7cf0'); m.material.opacity = ref ? 0.35 : n === 'AA₁C₁C' ? 0.1 : 0.07; }
  };
  const next = () => {
    if (round >= ROUNDS) {
      $('gdT').innerHTML = `Case closed! You solved <b>${score} of ${ROUNDS}</b>.`; $('gdF').className = 'qfb on ' + (score >= 6 ? 'ok' : 'no'); $('gdF').textContent = score >= 6 ? 'Great detective work.' : 'Review the lesson "How two lines lie" and try again.';
      $('gdN').hidden = false; $('gdN').innerHTML = `${icon('rotate-ccw')} Play again`; $('gdN').onclick = () => { round = 0; score = 0; next(); }; $('gdShow').hidden = true; icons(); return;
    }
    task = makeTask(); done = false; round++;
    $('gdR').textContent = `Case ${round} of ${ROUNDS}`; $('gdS').textContent = `${score} solved`; $('gdT').innerHTML = task.text; $('gdF').className = 'qfb'; $('gdN').hidden = true; $('gdShow').hidden = false;
    $('gdN').innerHTML = `Next ${icon('arrow-right')}`; $('gdN').onclick = next; paint(); icons();
  };
  const reveal = () => task.good.forEach((n) => { if (task.kind === 'line') lineObj[n].vis.material.color.set('#16a34a'); else { planeObj[n].material.color.set('#16a34a'); planeObj[n].material.opacity = 0.35; } });
  vw.onClick((ev) => {
    if (done || !task) return;
    const h = vw.pick(ev, hits.filter((o) => o.userData.type === task.kind)); if (!h) return;
    const n = h.object.userData.name; if (n === task.ref) { $('gdF').className = 'qfb on no'; $('gdF').textContent = 'This is the given ' + task.kind + '. Choose another one.'; return; }
    done = true; const ok = task.good.includes(n);
    const rel = task.kind === 'line' ? lineRel(task.ref, n) : planeRel(task.ref, n);
    if (ok) score++;
    if (task.kind === 'line') lineObj[n].vis.material.color.set(ok ? '#16a34a' : '#dc2626'); else { planeObj[n].material.color.set(ok ? '#16a34a' : '#dc2626'); planeObj[n].material.opacity = 0.4; }
    if (!ok) reveal();
    const why = task.kind === 'line' ? (rel === 'par' ? 'they lie in one plane and do not meet' : rel === 'int' ? 'they lie in one plane and meet at one point' : 'they do not lie in one plane') : rel === 'par' ? 'the planes have no common points' : rel === 'perp' ? 'one plane passes through a line perpendicular to the other' : 'they meet, but not at a right angle';
    $('gdF').className = 'qfb on ' + (ok ? 'ok' : 'no');
    $('gdF').innerHTML = `<b>${ok ? 'Correct!' : 'Not this one.'}</b> ${task.kind === 'line' ? `${task.ref} and ${n}` : `(${task.ref}) and (${n})`} are ${rel === 'other' ? 'neither parallel nor perpendicular' : WORD[rel]}: ${why}.${ok ? '' : ' The right answers are green.'}`;
    $('gdS').textContent = `${score} solved`; $('gdN').hidden = false; $('gdShow').hidden = true; icons();
  });
  $('gdShow').onclick = () => { if (done) return; done = true; reveal(); $('gdF').className = 'qfb on no'; $('gdF').innerHTML = 'The right answers are green. This case does not count.'; $('gdN').hidden = false; };
  next();
}

