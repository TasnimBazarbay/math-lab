// Pictures with dots: tap a dot to read, watch, listen or answer. A 360° photo turns around. The teacher adds own pictures on the teacher page.
import { list, watch } from '../assets/store.js';
import { $, $$, esc, icon, safeUrl } from '../assets/ui.js';
import { loadMaths, rich } from '../assets/maths.js';
import { svgOf } from '../assets/plot.js';
import { watchGroups } from '../assets/groups.js';
import { sees } from '../assets/audience.js';
import { playerOf, readLink } from './media.js';

const INK = '#0c4c6e';
const TOWN = `<svg viewBox="0 0 900 520" xmlns="http://www.w3.org/2000/svg"><rect width="900" height="520" fill="#c0dffd"/><rect y="400" width="900" height="120" fill="#92d9e2"/>
<g stroke="${INK}" stroke-width="3" stroke-linejoin="round">
<path d="M60 230h110v170H60z" fill="#4f8cff"/><path d="M170 230l45-26v170l-45 26z" fill="#1f61ec"/><path d="M60 230l45-26h110l-45 26z" fill="#fff"/><path d="M76 250h32v36H76zM122 250h32v36h-32zM76 304h32v36H76zM122 304h32v36h-32z" fill="#eaf4ff"/><path d="M100 356h30v44h-30z" fill="#fff"/>
<path d="M260 400 350 210 440 400z" fill="#f3d8e0"/><path d="M350 210 440 400 478 366z" fill="#e79ab0"/>
<path d="M520 240v150c0 14 27 24 60 24s60-10 60-24V240" fill="#fff"/><ellipse cx="580" cy="240" rx="60" ry="20" fill="#5fc6d3"/><path d="M520 290c0 14 27 24 60 24s60-10 60-24M520 340c0 14 27 24 60 24s60-10 60-24" fill="none"/>
<path d="M728 260 684 392c0 9 20 16 44 16s44-7 44-16z" fill="#0a7444"/><path d="M720 407h16v26h-16z" fill="#8a5a3c"/>
<circle cx="770" cy="105" r="56" fill="#fff"/><path d="M714 105c0 10 25 19 56 19s56-9 56-19" fill="none"/>
<path d="M806 372h64l-12 58h-40z" fill="#c9c1f5"/><ellipse cx="838" cy="372" rx="32" ry="9" fill="#fff"/></g></svg>`;
const YURT = `<svg viewBox="0 0 900 520" xmlns="http://www.w3.org/2000/svg"><rect width="900" height="520" fill="#f3d8e0"/><rect y="410" width="900" height="110" fill="#92d9e2"/>
<g stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M230 270v150c0 24 98 42 220 42s220-18 220-42V270" fill="#fff"/>
<path d="M394 120 230 270c0 22 98 38 220 38s220-16 220-38L506 120z" fill="#c0dffd"/><ellipse cx="450" cy="120" rx="56" ry="15" fill="#fff"/><path d="M394 120q56-46 112 0" fill="none"/><path d="M412 113q38 14 76 14M488 113q-38 14-76 14" fill="none"/>
<path d="M405 326h90v134h-90z" fill="#e79ab0"/><path d="M450 326v134" fill="none"/><path d="M230 322c0 22 98 38 175 41M495 363c80-3 175-19 175-41" fill="none" stroke="#1f61ec" stroke-width="9"/></g></svg>`;
const ALL = [
  { id: 'town', title: 'Solids around us', svg: TOWN, dots: [
    [20, 47, 'House', 'A cuboid. Its walls are rectangles, and opposite walls are equal.'], [39, 62, 'Pyramid', 'The Palace of Peace in Astana has this shape. It is a square pyramid 62 m high.'],
    [64, 62, 'Water tank', 'A cylinder. Its side is a rectangle when you unroll it: 2πrh.'], [81, 66, 'Tree', 'A cone. Its side is πrl.'],
    [86, 20, 'Balloon', 'A sphere. Its area is 4πR², the same as four great circles.'], [93, 78, 'Flower pot', 'A truncated cone. The top radius is larger than the bottom one.']] },
  { id: 'yurt', title: 'A yurt', only: ['cylinder', 'cone', 'truncated-cone', 'volumes-round'], svg: YURT, dots: [
    [32, 74, 'Wall (kerege)', 'The wall is a cylinder. The felt for it has area 2πrh.'], [63, 42, 'Roof (uyk)', 'The roof is a truncated cone. The felt for it has area π(R + r)l.'],
    [50, 22, 'Ring (shanyrak)', 'The small base of the truncated cone. Light and air come in through this circle.'], [50, 88, 'Floor', 'The base of the cylinder. Its area is πr².']] }];

export function mountPictures(host, { topic }) {
  let at = 0, shown = null, many = 0;
  const all = () => [...list('pictures').filter((p) => p.topic === topic.id && sees(p)).sort((a, b) => b.at - a.at), ...(topic.section ? topic.pictures : ALL.filter((p) => !p.only || p.only.includes(topic.id)).reverse())];
  function draw() {
    const pics = all();
    many = pics.length;
    shown?.destroy(); shown = null;
    if (!pics.length) { host.innerHTML = '<div class="card"><p class="muted">There are no pictures in this topic yet.</p></div>'; return; }
    at = Math.max(0, Math.min(at, pics.length - 1));
    host.innerHTML = `<div class="spot"></div>${pics.length > 1 ? `<div class="row pickers" role="group" aria-label="Pictures">${pics.map((p, i) => `<button type="button" class="btn" aria-pressed="${i === at}">${esc(p.title)}</button>`).join('')}</div>` : ''}`;
    $$('.pickers .btn', host).forEach((b, i) => { b.onclick = () => { at = i; draw(); }; });
    shown = showPicture($('.spot', host), pics[at]);
  }
  const off = watch('pictures', draw, topic.id), offGroups = watchGroups(() => { if (all().length !== many) draw(); });
  draw();
  return { destroy() { off(); offGroups(); shown?.destroy(); } };
}

// ---------- one picture ----------
const PANO = 'https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum';
let pano = null;
const loadPano = () => (pano ||= new Promise((ok, no) => {
  document.head.insertAdjacentHTML('beforeend', `<link rel="stylesheet" href="${PANO}.css">`);
  const s = document.createElement('script');
  s.src = `${PANO}.js`; s.onload = () => ok(window.pannellum); s.onerror = () => { pano = null; no(new Error('The 360° viewer did not load')); };
  document.head.append(s);
}));
const IMAGE = /^data:image\/(jpeg|png|webp);base64,/;
export const SOUND = /^data:audio\/(webm|mp4|mpeg|mp3|ogg|wav|x-wav|x-m4a|aac)[^,]*;base64,/;
/** A place in percent ↔ the direction in a 360° photo. */
const angles = ([x, y]) => ({ yaw: (x / 100) * 360 - 180, pitch: 90 - (y / 100) * 180 });
const place = ([pitch, yaw]) => [+(((yaw + 180) / 360) * 100).toFixed(2), +(((90 - pitch) / 180) * 100).toFixed(2)];
/** What a dot shows: its picture tells the student what to expect. */
const signOf = (d, i) => (d[5]?.q ? icon('ask') : d[5]?.sound ? icon('sound') : readLink(d[4])?.src ? icon('play') : i + 1);

/** The card of a dot: text with formulas, a video or a link, a sound, a question. */
function fillCard(box, d) {
  const [, , title, text, link, more = {}] = d, found = readLink(link), url = safeUrl(link), q = more?.q;
  box.innerHTML = `<b>${rich(title)}</b>${text ? `<p>${rich(text)}</p>` : ''}<div class="dot-more"></div>`;
  const host = $('.dot-more', box);
  if (SOUND.test(more?.sound || '')) { const a = document.createElement('audio'); a.controls = true; a.src = more.sound; host.append(a); }
  if (found?.src) { const f = document.createElement('div'); f.className = `dot-video ${found.shape}`; f.append(playerOf(found, title)); host.append(f); } else if (url) host.insertAdjacentHTML('beforeend', `<p><a class="btn soft" href="${esc(url)}" target="_blank" rel="noopener">Learn more ${icon('out')}</a></p>`);
  if (q?.options?.length > 1) {
    const all = q.options.map((o, i) => [o, i]).sort((a, b) => (a[0].length * 7 + a[0].charCodeAt(0)) % 11 - (b[0].length * 7 + b[0].charCodeAt(0)) % 11); // mixed, but the same for everybody
    host.insertAdjacentHTML('beforeend', `<p><b class="dot-q">${rich(q.text)}</b></p><div class="dot-options">${all.map(([o, i]) => `<button type="button" class="btn" data-o="${i}">${rich(o)}</button>`).join('')}</div><p class="dot-say" role="status"></p>`);
    $$('[data-o]', host).forEach((b) => { b.onclick = () => { const ok = b.dataset.o === '0'; b.classList.add(ok ? 'yes' : 'no'); b.disabled = true; $('.dot-say', host).textContent = ok ? 'Correct.' : 'Not this one. Try again.'; if (ok) $$('[data-o]', host).forEach((x) => { x.disabled = true; }); }; });
  }
}

/**
 * Dots are [x %, y %, title, text, link, { sound, q: { text, options } }]. The first option is the right one.
 * `onplace([x, y])` is called after a tap on an empty place, `onpick(i)` after a tap on a dot, `onmove(i, [x, y])` after a dot was moved: they are for the editor.
 * → { pick(i), destroy() }
 */
export function showPicture(host, p, { onplace = null, onpick = null, onmove = null } = {}) {
  let viewer = null, over = false;
  const own = IMAGE.test(p.src || ''), round = Boolean(p.pano && (p.file || own));
  host.innerHTML = `<div class="dots${round ? ' pano' : ''}">${round ? '' : p.svg || (p.scene && svgOf(p.scene)) || `<img alt="${esc(p.title)}">`}</div><div class="card dot-card" role="status"></div>`;
  const box = $('.dots', host), card = $('.dot-card', host), buttons = [];
  const hint = () => { card.innerHTML = `<b>${esc(p.title)}</b><p class="muted">${round ? 'Turn the photo with a finger or the mouse. Tap a dot to open it.' : 'Tap a dot on the picture.'}</p>`; };
  const mark = (i) => buttons.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  const pick = (i) => { mark(i); if (onpick) onpick(i); else fillCard(card, p.dots[i]); };
  const sign = (b, d, i) => { b.innerHTML = signOf(d, i); b.setAttribute('aria-label', d[2] || `Dot ${i + 1}`); b.setAttribute('aria-pressed', 'false'); buttons[i] = b; };

  if (round) {
    box.innerHTML = '<p class="muted pano-wait">Loading the 360° photo…</p>';
    loadPano().then((lib) => {
      if (over) return;
      box.innerHTML = '<div class="pano-view"></div>';
      viewer = lib.viewer($('.pano-view', box), { type: 'equirectangular', panorama: p.file || p.src, autoLoad: true, showZoomCtrl: true, showFullscreenCtrl: true, hfov: 100, mouseZoom: false,
        hotSpots: p.dots.map((d, i) => ({ ...angles(d), cssClass: 'pano-spot', createTooltipFunc(el) { const b = document.createElement('button'); b.type = 'button'; b.className = 'dot'; sign(b, d, i); b.onclick = (e) => { e.stopPropagation(); pick(i); }; el.append(b); } })) });
      if (onplace) { // a short tap adds a dot, a drag only turns the photo
        let from = null;
        $('.pano-view', box).addEventListener('pointerdown', (e) => { from = [e.clientX, e.clientY]; }, true);
        $('.pano-view', box).addEventListener('click', (e) => { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 6 && !e.target.closest('.dot, .pnlm-controls-container, .pnlm-controls')) onplace(place(viewer.mouseEventToCoords(e))); }, true);
      }
    }).catch((err) => { console.error(err); box.innerHTML = '<p class="error">The 360° photo did not load. Check the internet and reload the page.</p>'; });
  } else {
    // only pictures made by our own editor are shown
    if (p.file) $('img', host).src = p.file; else if (!p.svg && own) $('img', host).src = p.src;
    const at = (e) => { const r = box.getBoundingClientRect(), k = (v, a, w) => +Math.min(98, Math.max(2, ((v - a) / w) * 100)).toFixed(1); return [k(e.clientX, r.left, r.width), k(e.clientY, r.top, r.height)]; };
    p.dots.forEach((d, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'dot'; b.style.left = `${+d[0]}%`; b.style.top = `${+d[1]}%`;
      sign(b, d, i); b.onclick = (e) => { e.stopPropagation(); pick(i); };
      if (onmove) b.onpointerdown = (e) => {
        let moved = false;
        const from = [e.clientX, e.clientY];
        b.setPointerCapture(e.pointerId);
        b.onpointermove = (m) => { if (!moved && Math.hypot(m.clientX - from[0], m.clientY - from[1]) < 5) return; moved = true; const [x, y] = at(m); b.style.left = `${x}%`; b.style.top = `${y}%`; };
        b.onpointerup = (u) => { b.onpointermove = b.onpointerup = null; if (moved) onmove(i, at(u)); };
      };
      box.append(b);
    });
    if (onplace) box.onclick = (e) => { if (!e.target.closest('.dot')) onplace(at(e)); };
  }
  hint();
  loadMaths(); // a formula in a dot is ready before the tap
  return { pick, mark, destroy() { over = true; try { viewer?.destroy(); } catch { /* it was not ready yet */ } } };
}
