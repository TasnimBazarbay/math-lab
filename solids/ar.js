// Puts the current solid on a real desk: Quick Look on iPhone, WebXR or Scene Viewer on Android.
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

let lastUrl = '';

/** @param parts [[geometry, color]] of the solid in centimetres, @param size radius of a ball around it */
export async function showAR(host, parts, size, name) {
  await import('https://cdn.jsdelivr.net/npm/@google/model-viewer@4.0.0/dist/model-viewer.min.js');
  // 1 cm in the task is 2 cm on the desk, but the whole solid stays under 40 cm
  const k = Math.min(0.02, 0.2 / size), group = new THREE.Group();
  for (const [geometry, color] of parts) {
    const g = geometry.scale(k, k, k);
    group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.6, flatShading: false })));
    if (parts.length > 3) group.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: 0x0c3c78 })));
  }
  const glb = await new GLTFExporter().parseAsync(group, { binary: true });
  URL.revokeObjectURL(lastUrl);
  lastUrl = URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' }));
  const v = document.createElement('model-viewer');
  Object.entries({ src: lastUrl, alt: name, ar: '', 'ar-modes': 'webxr scene-viewer quick-look', 'camera-controls': '', 'shadow-intensity': '1' }).forEach(([a, b]) => v.setAttribute(a, b));
  v.innerHTML = '<button slot="ar-button" class="btn main">Put it on my desk</button>';
  const note = document.createElement('p');
  note.className = 'muted';
  note.textContent = 'On a phone, tap "Put it on my desk" and point the camera at a table. A laptop shows only the 3D model.';
  host.replaceChildren(v, note);
}
