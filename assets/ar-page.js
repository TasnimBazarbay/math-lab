// AR by a printed picture: ar.html?t=cone. The camera image never leaves the phone.
import * as THREE from 'three';
import { $, esc, icon } from './ui.js';
import { drawMarker } from './ar-card.js';
import { compileImage } from './vendor/tracear/compiler.js';
import { Tracear } from './vendor/tracear/index.js';
import { TracearThree } from './vendor/tracear/three.js';
import { makeScene } from '../solids/scenes.js';
import { startSizes, topicOf, variantsOf } from '../solids/topics.js';
import { tex } from '../solids/text.js';

const topic = topicOf(new URLSearchParams(location.search).get('t')), variants = variantsOf(topic);
let variant = variants[0], model = null, shape = null, big = 1;
document.title = `${topic.name} in AR, Math Lab`;
$('#ar').innerHTML = `<header class="room-bar"><b class="grow">${esc(topic.name)}</b><a class="btn" href="solids/?t=${topic.id}">Open the topic</a></header>
  <div class="ar-view"><div class="ar-start card stack"><h1>${esc(topic.name)} on your card</h1><p>Point the camera at the coloured picture on the card. The solid stands on it.</p><p class="muted small">The camera picture stays on your phone.</p><p class="error" role="alert"></p><p><button type="button" class="btn main">Start the camera</button></p></div></div>
  <footer class="ar-foot" hidden><p class="ar-say" role="status"></p>${variants.length > 1 ? `<select aria-label="Solid">${variants.map((v, i) => `<option value="${i}">${esc(v.name)}</option>`).join('')}</select>` : ''}<label><span>Unfold</span><input type="range" min="0" max="1" step="0.02" value="0" data-r="unfold"></label><label><span>Size</span><input type="range" min="0.5" max="2" step="0.05" value="1" data-r="size"></label><p class="ar-math">${topic.formulas.slice(0, 2).map((f) => tex(f[1])).join('')}</p></footer>`;

/** The solid stands on the card: its lowest point is on the paper. 1 is the width of the card. */
function build(unfold) {
  shape.clear();
  const s = { ...model.state, unfold }, k = 0.42 / model.radius(model.state), group = new THREE.Group();
  for (const [geometry, color] of model.solid(s)) {
    group.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.55, transparent: true, opacity: 0.92 })), new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 25), new THREE.LineBasicMaterial({ color: 0x0c3c78 })));
  }
  group.rotation.x = Math.PI / 2; group.scale.setScalar(k * big);
  group.updateMatrixWorld(true);
  group.position.z = -new THREE.Box3().setFromObject(group).min.z;
  shape.add(group);
}
function choose(i) {
  variant = variants[i]; model?.dispose();
  $('#hidden').innerHTML = '';
  model = makeScene($('#hidden'), variant.type, startSizes(variant), { label: variant.name });
  look();
}
function look() { const u = +$('[data-r=unfold]').value; big = +$('[data-r=size]').value; model.set({ unfold: u }); build(u); }

$('.ar-start .btn').onclick = async (e) => {
  const button = e.target, bad = $('.ar-start .error');
  button.disabled = true; button.textContent = 'Starting…'; bad.textContent = '';
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('no camera', 'NotFoundError');
    const picture = await compileImage(drawMarker(topic.id)), view = $('.ar-view');
    const tracker = await Tracear.create({ container: view, targets: [picture.data] });
    await tracker.start();
    $('.ar-start').remove(); $('.ar-foot').hidden = false;
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }), scene = new THREE.Scene(), t3 = new TracearThree(tracker), say = (t) => { $('.ar-say').innerHTML = t; };
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    view.append(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb8c8e0, 2.2), t3.anchor(0));
    const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(1, 2, 3); scene.add(sun);
    shape = new THREE.Group(); t3.anchor(0).add(shape);
    choose(0);
    const fit = () => { const v = tracker.video; renderer.setSize(v.clientWidth, v.clientHeight, true); renderer.domElement.style.top = `${v.offsetTop}px`; renderer.domElement.style.left = `${v.offsetLeft}px`; };
    new ResizeObserver(fit).observe(tracker.video); fit();
    say(`${icon('find')} Look for the coloured picture`);
    tracker.on('targetFound', () => say('Move around the card and look from every side.'));
    tracker.on('targetLost', () => say(`${icon('find')} Point the camera at the picture again`));
    if ($('select')) $('select').onchange = (x) => choose(+x.target.value);
    $('[data-r=unfold]').oninput = $('[data-r=size]').oninput = look;
    renderer.setAnimationLoop(() => { t3.update(); renderer.render(scene, t3.camera); });
  } catch (err) {
    console.error(err);
    button.disabled = false; button.textContent = 'Try again';
    bad.textContent = err.name === 'NotAllowedError' ? 'The camera is not allowed. Allow it in the settings of the browser and try again.' : err.name === 'NotFoundError' ? 'This device has no camera, or the page is not open in Safari or Chrome.' : 'AR did not start on this device. Open the topic and press "See it on your desk".';
  }
};
