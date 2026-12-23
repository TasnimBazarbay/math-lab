// Tools tab: outside tools open right inside the page.
import { chosen } from './explore.js';
import { mountPictures } from './pictures.js';
import { materialsOf } from './questions.js';
import { startSizes, variantsOf } from './topics.js';
import { $, $$, esc, safeUrl } from '../assets/ui.js';

const FRAME = 'camera; microphone; gyroscope; accelerometer; magnetometer; xr-spatial-tracking; autoplay; fullscreen; clipboard-write';

/** A site inside the page. The link below it is for sites that refuse to open in a frame. */
export function frame(url, title) {
  return `<div class="frame"><iframe src="${esc(url)}" title="${esc(title)}" allow="${FRAME}" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><p class="small muted frame-note">If the window stays empty, <a href="${esc(url)}" target="_blank" rel="noopener">open ${esc(title)} in a new tab</a>.</p>`;
}
export const curipodUrl = (raw) => safeUrl(raw) || 'https://curi.live/';

export function mountTools(host, { topic, user }) {
  const variant = variantsOf(topic).includes(chosen.variant) ? chosen.variant : variantsOf(topic)[0];
  const v = chosen.variant === variant ? chosen.v : startSizes(variant), m = materialsOf(topic.id);
  let part = null;
  const TOOLS = [
    ['geogebra', 'GeoGebra', 'The same solid with sliders. You can add your own points and planes.', (el) => geogebra(el, variant.ggb(v))],
    ['pictures', 'Pictures with dots', 'Tap a dot on the picture to read about that place.', (el) => { part = mountPictures(el, { topic, user }); }],
    ['curipod', 'Curipod', m.curipod ? 'The Curipod lesson of your teacher.' : 'Enter the PIN from your teacher.', (el) => { el.innerHTML = frame(curipodUrl(m.curipod), 'Curipod'); }],
    ['webar', 'Web-AR.Studio', m.webar ? 'Allow the camera and point it at the marker.' : 'Your teacher has not added an AR project to this topic yet. This is the studio itself.', (el) => { el.innerHTML = frame(safeUrl(m.webar) || 'https://web-ar.studio/en/', 'Web-AR.Studio'); }],
    ['desmos', 'Desmos 3D', 'Write an equation and see the surface.', (el) => { el.innerHTML = frame('https://www.desmos.com/3d?lang=en', 'Desmos 3D'); }]];
  host.innerHTML = `<div class="row pickers" role="group" aria-label="Tools">${TOOLS.map(([id, name]) => `<button type="button" class="btn" data-id="${id}" aria-pressed="false">${name}</button>`).join('')}
    <a class="btn" href="https://www.wolframalpha.com/input?i=${encodeURIComponent(variant.wolfram(v))}" target="_blank" rel="noopener">Check in Wolfram Alpha</a></div><p class="muted tool-about"></p><div class="tool-body"></div>`;
  const open = (id) => {
    part?.destroy(); part = null;
    const t = TOOLS.find((x) => x[0] === id);
    $$('.pickers [data-id]', host).forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === id));
    $('.tool-about', host).textContent = t[2];
    const el = document.createElement('div');
    $('.tool-body', host).replaceChildren(el);
    t[3](el);
  };
  $$('.pickers [data-id]', host).forEach((b) => { b.onclick = () => open(b.dataset.id); });
  open('pictures');
  return { destroy() { part?.destroy(); } };
}

let script = null, count = 0;
function geogebra(host, commands) {
  const id = `ggb-${++count}`;
  host.innerHTML = `<div class="card ggb-card"><p class="muted">Loading GeoGebra…</p><div id="${id}"></div></div>`;
  script ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://www.geogebra.org/apps/deployggb.js'; s.onload = ok; s.onerror = () => { script = null; s.remove(); no(); }; document.head.append(s); });
  script.then(() => {
    if (!host.isConnected) return;
    const box = $('.ggb-card', host);
    new window.GGBApplet({
      appName: '3d', width: box.clientWidth - 2, height: 560, showToolBar: false, showAlgebraInput: true, showMenuBar: false, showResetIcon: true, showKeyboardOnFocus: false, language: 'en',
      appletOnLoad(api) { $('p', box)?.remove(); window.ggbApi = api; commands.forEach((c) => api.evalCommand(c)); }
    }, true).inject(id);
  }, () => { host.innerHTML = '<p class="error">GeoGebra did not load. Check the internet and try again.</p>'; });
}
