// Pictures with dots: tap a dot to read about that place. The teacher adds own pictures on the teacher page.
import { list, watch } from '../assets/store.js';
import { $, $$, esc, safeUrl } from '../assets/ui.js';
import { svgOf } from '../assets/plot.js';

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
  let at = 0;
  const all = () => [...list('pictures').filter((p) => p.topic === topic.id).sort((a, b) => b.at - a.at), ...(topic.section ? topic.pictures : ALL.filter((p) => !p.only || p.only.includes(topic.id)).reverse())];
  function draw() {
    const pics = all();
    if (!pics.length) { host.innerHTML = '<div class="card"><p class="muted">There are no pictures in this topic yet.</p></div>'; return; }
    at = Math.max(0, Math.min(at, pics.length - 1));
    host.innerHTML = `<div class="spot"></div>${pics.length > 1 ? `<div class="row pickers" role="group" aria-label="Pictures">${pics.map((p, i) => `<button type="button" class="btn" aria-pressed="${i === at}">${esc(p.title)}</button>`).join('')}</div>` : ''}`;
    $$('.pickers .btn', host).forEach((b, i) => { b.onclick = () => { at = i; draw(); }; });
    showPicture($('.spot', host), pics[at]);
  }
  const off = watch('pictures', draw, topic.id);
  draw();
  return { destroy: off };
}

/** Dots are [x %, y %, title, text, link]. */
export function showPicture(host, p) {
  host.innerHTML = `<div class="dots">${p.svg || (p.scene && svgOf(p.scene)) || `<img alt="${esc(p.title)}">`}${p.dots.map(([x, y, t], i) => `<button type="button" class="dot" style="left:${+x}%;top:${+y}%" aria-label="${esc(t)}">${i + 1}</button>`).join('')}</div><div class="card dot-card" role="status"></div>`;
  // only pictures made by our own editor are shown
  if (p.file) $('img', host).src = p.file;
  else if (!p.svg && /^data:image\/(jpeg|png|webp);base64,/.test(p.src)) $('img', host).src = p.src;
  $('.dot-card', host).innerHTML = `<b>${esc(p.title)}</b><p class="muted">Tap a number on the picture.</p>`;
  $$('.dot', host).forEach((b, i) => {
    b.onclick = () => {
      const [, , t, text, link] = p.dots[i], url = safeUrl(link);
      $$('.dot', host).forEach((x) => x.setAttribute('aria-pressed', x === b));
      $('.dot-card', host).innerHTML = `<b>${esc(t)}</b><p>${esc(text)}</p>${url ? `<p><a href="${esc(url)}" target="_blank" rel="noopener">Learn more</a></p>` : ''}`;
    };
  });
}
