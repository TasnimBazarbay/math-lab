// Vector Laboratory: drag vector tips in 3D, edit coordinates, operations and live relationships.
import { Viewer, THREE, M, toMath } from './viewer.js';
import { Prims, V, f2, tc } from './scenes.js';
import { $, esc, tex, icon, icons } from './ui.js';
import * as store from './store.js';

const COL = { a: '#a78bfa', b: '#22d3ee', c: '#f472b6', r: '#fbbf24' };
const vt = (a) => `(${a.map((x) => f2(x)).join(',\\ ')})`;
const ang = (a, b) => (Math.acos(Math.max(-1, Math.min(1, V.dot(a, b) / (V.len(a) * V.len(b) || 1)))) * 180) / Math.PI;
const EX = [
  { id: 'len5', t: 'Make the length of vector $\\vec a$ equal to 5', ok: (s) => Math.abs(V.len(s.a) - 5) < 0.01, hint: 'For example, $(3, 4, 0)$ or $(0, 3, 4)$.' },
  { id: 'perp', t: 'Make $\\vec a\\perp\\vec b$ (both non-zero)', ok: (s) => V.len(s.a) > 0 && V.len(s.b) > 0 && Math.abs(V.dot(s.a, s.b)) < 1e-6, hint: 'The dot product must become zero.' },
  { id: 'col', t: 'Make $\\vec b$ collinear with $\\vec a$ but not equal to it', ok: (s) => V.len(s.a) > 0 && V.len(s.b) > 0 && V.len(V.cross(s.a, s.b)) < 1e-6 && V.len(V.sub(s.a, s.b)) > 1e-6, hint: 'Take $\\vec b=k\\vec a$, for example $k=-1$ or $k=2$.' },
  { id: 'sum', t: 'Get $\\vec a+\\vec b=(2,\\ 2,\\ 2)$', ok: (s) => V.len(V.sub(V.add(s.a, s.b), [2, 2, 2])) < 1e-6, hint: 'The matching coordinates add up: $a_x+b_x=2$ and so on.' },
  { id: 'cop', t: 'Make $\\vec a,\\vec b,\\vec c$ coplanar (no two of them collinear)', ok: (s) => s.showC && Math.abs(V.det(s.a, s.b, s.c)) < 1e-6 && [[s.a, s.b], [s.a, s.c], [s.b, s.c]].every(([x, y]) => V.len(V.cross(x, y)) > 1e-6), hint: 'Turn on $\\vec c$ and make, for example, $\\vec c=\\vec a+\\vec b$.' },
  { id: 'ang60', t: 'Make the angle between $\\vec a$ and $\\vec b$ equal to $60^\\circ$', ok: (s) => V.len(s.a) > 0 && V.len(s.b) > 0 && Math.abs(ang(s.a, s.b) - 60) < 0.05, hint: 'For example, $\\vec a=(1, 0, 1)$ and $\\vec b=(0, 1, 1)$: $\\cos\\varphi=\\frac{1}{2}$.' },
];

export function vectorPage(view) {
  const st = { a: [3, 0, 1], b: [0, 2, 2], c: [1.5, -1.5, 2.5], showC: false, op: 'add', k: 2, snap: true, d: [2, 3, 4] };
  try { Object.assign(st, JSON.parse(localStorage.getItem('stereolab-vec') || '{}')); } catch {}
  view.innerHTML = `<div class="head"><div><div class="eyebrow">${icon('move-3d')} Vector lab</div><h1>Vectors in space</h1><p>Drag the ends of vectors right in 3D (by the glowing balls) or type coordinates. Lengths, the dot product, the angle and the relations update at once.</p></div></div>
  <div class="demo vlab"><div class="vp" id="vVp" style="min-height:460px"><div class="vp-tools"><button class="btn sm icon" id="vR" aria-label="Reset the camera" data-tip="Reset the camera">${icon('rotate-ccw')}</button></div><span class="vp-hint">Drag the ball at the end of a vector · drag the background to rotate the camera</span></div>
  <div class="card pan">
    <div class="seg wrap" id="vOp">${[['add', 'a + b'], ['sub', 'a − b'], ['mul', 'k · a'], ['cmp', 'Compare'], ['dec', 'Decompose']].map(([k, n]) => `<button data-o="${k}" class="${st.op === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div id="vIn" style="margin-top:12px"></div>
    <label class="chk"><input type="checkbox" id="vC" ${st.showC ? 'checked' : ''}> Show a third vector ${tex('\\vec c')}</label>
    <label class="chk"><input type="checkbox" id="vS" ${st.snap ? 'checked' : ''}> Snap to a 0.5 grid</label>
  </div></div>
  <div class="grid g2" style="margin-top:16px"><div class="card" id="vRead"></div><div class="card"><h3>${icon('target')} Exercises</h3><p class="small muted">A task is marked as done as soon as the vectors meet the condition.</p><div id="vEx"></div></div></div>`;
  icons();
  const v = new Viewer($('vVp'), { pos: [8, 7, 9], target: [0, 0.8, 0], axes: true, gridSize: 14 });
  $('vR').onclick = () => v.reset();
  const P = new Prims(v.world), handles = new THREE.Group();
  v.scene.add(handles);
  const hmat = (c) => (c = tc(c), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9, transparent: true, opacity: 0.9 }));
  const H = { a: new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), hmat(COL.a)), b: new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), hmat(COL.b)), c: new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), hmat(COL.c)) };
  Object.entries(H).forEach(([k, m]) => { m.userData.k = k; handles.add(m); });
  const save = () => { try { localStorage.setItem('stereolab-vec', JSON.stringify(st)); } catch {} };

  function inputs() {
    const row = (k, lbl) => `<div class="ctl"><span>${tex(lbl)}</span><div class="vrow">${[0, 1, 2].map((j) => `<input class="field num" type="number" step="0.5" value="${f2(st[k][j])}" data-v="${k}" data-j="${j}" aria-label="${k} ${'xyz'[j]}">`).join('')}</div></div>`;
    $('vIn').innerHTML = row('a', '\\vec a') + row('b', '\\vec b') + (st.showC ? row('c', '\\vec c') : '') + (st.op === 'mul' ? `<label class="ctl"><span>Factor k <b>${f2(st.k)}</b></span><input type="range" id="vK" min="-3" max="3" step="0.25" value="${st.k}"></label>` : '') + (st.op === 'dec' ? row('d', '\\vec d\\ (\\text{to decompose})') : '');
    $('vIn').querySelectorAll('[data-v]').forEach((inp) => inp.addEventListener('input', () => { const x = parseFloat(inp.value); if (!isFinite(x)) return; st[inp.dataset.v][+inp.dataset.j] = Math.max(-8, Math.min(8, x)); update(false); }));
    const K = $('vK'); if (K) { const u = () => K.style.setProperty('--p', ((K.value - K.min) / (K.max - K.min)) * 100 + '%'); u(); K.oninput = () => { st.k = +K.value; K.previousElementSibling.querySelector('b').textContent = f2(st.k); u(); update(false); }; }
  }
  function syncInputs() { $('vIn').querySelectorAll('[data-v]').forEach((inp) => { if (document.activeElement !== inp) inp.value = f2(st[inp.dataset.v][+inp.dataset.j]); }); }

  function update(sync = true) {
    if (sync) syncInputs();
    save();
    P.clear();
    const O = [0, 0, 0], { a, b, c } = st;
    P.vec(O, a, COL.a, 'a'); P.vec(O, b, COL.b, 'b'); if (st.showC) P.vec(O, c, COL.c, 'c');
    H.a.position.copy(M(...a)); H.b.position.copy(M(...b)); H.c.position.copy(M(...c)); H.c.visible = st.showC;
    let html = '';
    const La = V.len(a), Lb = V.len(b), dot = V.dot(a, b), cr = V.cross(a, b);
    const col = La > 1e-9 && Lb > 1e-9 && V.len(cr) < 1e-9, perp = La > 1e-9 && Lb > 1e-9 && Math.abs(dot) < 1e-9;
    if (st.op === 'add') { const r = V.add(a, b); P.vec(a, r, COL.b); P.dash(b, r, COL.a); P.vec(O, r, COL.r, 'a+b'); html = `<div class="kd">${tex(`\\vec a+\\vec b=${vt(a)}+${vt(b)}=${vt(r)}`, true)}</div><p>Parallelogram rule: from the end of ${tex('\\vec a')} we draw ${tex('\\vec b')}. ${tex(`|\\vec a+\\vec b|=${f2(V.len(r), 3)}`)}</p>`; }
    if (st.op === 'sub') { const r = V.sub(a, b); P.vec(b, a, COL.r, 'a−b'); P.dash(O, r, COL.r); html = `<div class="kd">${tex(`\\vec a-\\vec b=${vt(r)}`, true)}</div><p>The difference is the vector from the end of ${tex('\\vec b')} to the end of ${tex('\\vec a')}. ${tex(`|\\vec a-\\vec b|=${f2(V.len(r), 3)}`)}</p>`; }
    if (st.op === 'mul') { const r = V.mul(a, st.k); P.vec([0, 0, 0.001], r, COL.r, f2(st.k) + 'a'); html = `<div class="kd">${tex(`${f2(st.k)}\\cdot\\vec a=${vt(r)}`, true)}</div><p>${st.k > 0 ? 'Points the same way' : st.k < 0 ? 'Points the opposite way' : 'Zero vector:'} ${st.k ? 's ' + tex('\\vec a') + ', the length is multiplied by ' + tex('|k|=' + f2(Math.abs(st.k))) : 'it has no direction'}.</p>`; }
    if (st.op === 'cmp') { if (La > 1e-9 && Lb > 1e-9 && !col) P.arc(O, a, b, 0.9, COL.r, f2(ang(a, b), 1) + '°'); html = `<p>${col ? `Vectors <b>collinear</b>: ${tex('\\vec b=' + f2(Lb / La * Math.sign(dot), 3) + '\\vec a')} — ${dot > 0 ? 'point the same way' : 'point opposite ways'}.` : perp ? 'The vectors are <b>perpendicular</b>: the dot product is zero.' : 'The vectors are neither collinear nor perpendicular.'}</p><div class="kd">${tex(`[\\vec a,\\vec b]=${vt(cr)}`)}</div><p class="small muted">The cross product ${tex('[\\vec a,\\vec b]')} (beyond the school course) is perpendicular to both vectors; it is zero exactly for collinear vectors.</p>`; }
    if (st.op === 'dec') {
      const D = st.showC ? V.det(a, b, c) : 0;
      P.vec(O, st.d, COL.r, 'd');
      if (!st.showC) html = `<p>Turn on ${tex('\\vec c')}: in space a vector is decomposed into <b>three non-coplanar</b> vectors.</p>`;
      else if (Math.abs(D) < 1e-9) html = `<p class="bad">${tex('\\vec a,\\vec b,\\vec c')} are coplanar (${tex('\\Delta=0')}), so an arbitrary vector cannot be written with them.</p>`;
      else {
        const x = V.det(st.d, b, c) / D, y = V.det(a, st.d, c) / D, z = V.det(a, b, st.d) / D;
        const p1 = V.mul(a, x), p2 = V.add(p1, V.mul(b, y));
        P.vec(O, p1, COL.a); P.vec(p1, p2, COL.b); P.vec(p2, st.d, COL.c);
        html = `<div class="kd">${tex(`\\vec d=${f2(x, 3)}\\,\\vec a${y < 0 ? '' : '+'}${f2(y, 3)}\\,\\vec b${z < 0 ? '' : '+'}${f2(z, 3)}\\,\\vec c`, true)}</div><p class="small">The coefficients are found with Cramer's rule: ${tex(`\\Delta=${f2(D, 3)}`)}, ${tex('x=\\Delta_x/\\Delta')} and so on. The picture shows a path of three terms that ends at the end of ${tex('\\vec d')}.</p>`;
      }
    }
    const cop = st.showC ? V.det(a, b, c) : null;
    $('vRead').innerHTML = `<h3>${icon('calculator')} Calculations</h3>${html}
      <table class="tbl"><tr><td>${tex('\\vec a')}</td><td>${tex(vt(a))}</td><td>${tex(`|\\vec a|=${f2(La, 3)}`)}</td></tr><tr><td>${tex('\\vec b')}</td><td>${tex(vt(b))}</td><td>${tex(`|\\vec b|=${f2(Lb, 3)}`)}</td></tr>${st.showC ? `<tr><td>${tex('\\vec c')}</td><td>${tex(vt(c))}</td><td>${tex(`|\\vec c|=${f2(V.len(c), 3)}`)}</td></tr>` : ''}
      <tr><td>Dot product</td><td colspan="2">${tex(`\\vec a\\cdot\\vec b=${a.map((x, i) => `${f2(x)}\\cdot${b[i] < 0 ? `(${f2(b[i])})` : f2(b[i])}`).join('+')}=${f2(dot, 3)}`)}</td></tr>
      <tr><td>Angle</td><td colspan="2">${La > 1e-9 && Lb > 1e-9 ? tex(`\\cos\\varphi=\\frac{${f2(dot, 3)}}{${f2(La, 3)}\\cdot${f2(Lb, 3)}},\\ \\varphi=${f2(ang(a, b), 2)}^\\circ`) : 'not defined (there is a zero vector)'}</td></tr>
      <tr><td>Relation</td><td colspan="2">${col ? '<span class="pill">collinear</span>' : ''}${perp ? '<span class="pill g">perpendicular</span>' : ''}${!col && !perp ? '<span class="pill b">general position</span>' : ''}${cop != null ? ` <span class="pill ${Math.abs(cop) < 1e-9 ? 'y' : 'b'}">${Math.abs(cop) < 1e-9 ? 'a, b, c are coplanar' : 'a, b, c are not coplanar'} (Δ = ${f2(cop, 3)})</span>` : ''}</td></tr></table>`;
    // exercises
    $('vEx').innerHTML = EX.map((e) => { const done = store.get().vecEx[e.id] || e.ok(st); return `<div class="vex ${done ? 'done' : ''}">${icon(done ? 'circle-check' : 'circle')}<div><div>${rich2(e.t)}</div>${done ? '' : `<details><summary class="small">Hint</summary><p class="small muted">${rich2(e.hint)}</p></details>`}</div></div>`; }).join('');
    EX.forEach((e) => { if (e.ok(st)) store.vecDone(e.id, 'vectors: task done'); });
    icons();
  }
  const rich2 = (s) => s.replace(/\$([^$]+)\$/g, (_, m) => tex(m));

  // dragging
  let drag = null; const plane = new THREE.Plane(), hit = new THREE.Vector3(), rc = new THREE.Raycaster();
  const ray = (e) => { const r = v.el.getBoundingClientRect(); rc.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), v.camera); return rc; };
  v.el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.vp-tools')) return;
    const h = ray(e).intersectObjects(Object.values(H).filter((m) => m.visible), false)[0];
    if (!h) return;
    drag = h.object.userData.k; v.controls.enabled = false;
    const dir = new THREE.Vector3(); v.camera.getWorldDirection(dir);
    plane.setFromNormalAndCoplanarPoint(dir.negate(), h.object.position);
    v.el.setPointerCapture(e.pointerId); e.preventDefault();
  });
  v.el.addEventListener('pointermove', (e) => {
    if (!drag) { const h = ray(e).intersectObjects(Object.values(H).filter((m) => m.visible), false)[0]; v.el.style.cursor = h ? 'grab' : ''; return; }
    if (!ray(e).ray.intersectPlane(plane, hit)) return;
    let p = toMath(hit).map((x) => Math.max(-6, Math.min(6, x)));
    if (st.snap) p = p.map((x) => Math.round(x * 2) / 2);
    st[drag] = p; update();
  });
  const end = () => { if (drag) { drag = null; v.controls.enabled = true; } };
  v.el.addEventListener('pointerup', end); v.el.addEventListener('pointercancel', end);

  $('vOp').onclick = (e) => { const b = e.target.closest('[data-o]'); if (!b) return; st.op = b.dataset.o; $('vOp').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); if (st.op === 'dec' && !st.showC) { st.showC = true; $('vC').checked = true; } inputs(); update(); };
  $('vC').onchange = (e) => { st.showC = e.target.checked; inputs(); update(); };
  $('vS').onchange = (e) => { st.snap = e.target.checked; save(); };
  inputs(); update();
}
