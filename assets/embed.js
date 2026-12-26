// Other websites inside our pages: GeoGebra, Desmos, Curipod and the rest.
import { $, esc, safeUrl } from './ui.js';

const FRAME = 'camera; microphone; gyroscope; accelerometer; magnetometer; xr-spatial-tracking; autoplay; fullscreen; clipboard-write';

/** A site inside the page. The link below it is for sites that refuse to open in a frame. */
export function frame(url, title) {
  return `<div class="frame"><iframe src="${esc(url)}" title="${esc(title)}" allow="${FRAME}" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><p class="small muted frame-note">If the window stays empty, <a href="${esc(url)}" target="_blank" rel="noopener">open ${esc(title)} in a new tab</a>.</p>`;
}
export const curipodUrl = (raw) => safeUrl(raw) || 'https://curi.live/';

const scripts = {};
const script = (src) => (scripts[src] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete scripts[src]; s.remove(); no(new Error(src)); }; document.head.append(s); }));

let count = 0;
const free = {}; // finished GeoGebra windows: the next graph opens in them at once
/**
 * Draws GeoGebra commands in `box`. → { run(commands), restart(), dispose() }
 * Names of lines go under the graph, because inside it they stick to the edge.
 */
export function geogebra(box, commands, { space = false, height = 400, algebra = false, ready } = {}) {
  const kind = `${space ? '3d' : 'classic'}${algebra ? '+' : ''}`, id = `ggb-${++count}`;
  let win = null, over = false, waiting = [];
  box.innerHTML = '<p class="muted ggb-wait">Loading GeoGebra…</p><div class="ggb-win"></div><div class="legend" hidden></div>';
  const spot = $('.ggb-win', box), legend = $('.legend', box);
  function names() {
    const api = win.api, all = [];
    for (const n of api.getAllObjectNames()) {
      if (!['function', 'line', 'conic', 'segment'].includes(api.getObjectType(n)) || !api.getVisible(n)) continue;
      const caption = api.getCaption(n, false);
      if (!caption || caption === n) continue;
      api.setLabelVisible(n, false);
      all.push([api.getColor(n), caption]);
    }
    legend.hidden = !all.length;
    legend.innerHTML = all.map(([c, t]) => `<span><i style="background:${esc(c)}"></i>${esc(t)}</span>`).join('');
  }
  const run = (list) => { if (!win) { waiting.push(...list); return; } list.forEach((c) => win.api.evalCommand(c)); names(); };
  function open() {
    $('.ggb-wait', box)?.remove();
    win.api.setPerspective(space ? (algebra ? 'AT' : 'T') : algebra ? 'AG' : 'G');
    const list = [...commands, ...waiting]; waiting = [];
    run(list);
    ready?.(win.api);
  }
  function restart() { if (!win) return; win.api.newConstruction(); open(); }
  const wide = () => Math.max(280, Math.floor(box.clientWidth));
  const old = free[kind]?.pop();
  if (old) {
    win = old; spot.append(win.el); win.api.setSize(wide(), height); win.api.newConstruction(); open();
  } else {
    script('https://www.geogebra.org/apps/deployggb.js').then(() => {
      if (over || !box.isConnected) return;
      const el = document.createElement('div'); el.id = id; spot.append(el);
      // 'classic' and not 'graphing': the graphing app silently refuses Segment, Circle and Polygon.
      new window.GGBApplet({ appName: space ? '3d' : 'classic', id: id.replace('-', ''), width: wide(), height, showToolBar: false, showAlgebraInput: algebra, showMenuBar: false, showResetIcon: false, showZoomButtons: false, enableShiftDragZoom: true, showKeyboardOnFocus: false, language: 'en',
        appletOnLoad(api) { win = { el, api }; if (over) { (free[kind] ||= []).push(win); return; } if (box.isConnected) open(); } }, true).inject(id);
    }, () => { box.innerHTML = '<p class="error ggb-wait">GeoGebra did not load. Check the internet and try again.</p>'; });
  }
  const ro = new ResizeObserver(() => { if (win && box.clientWidth) win.api.setSize(wide(), height); });
  ro.observe(box);
  return { run, restart, dispose() { over = true; ro.disconnect(); if (win) { store(win); win = null; } } };
  function store(w) { w.el.remove(); if ((free[kind] ||= []).length < 2) free[kind].push(w); }
}

// The open key from the Desmos documentation. https://www.desmos.com/api
const DESMOS = 'https://www.desmos.com/api/v1.11/calculator.js?apiKey=dcb31709b452b1cf9dc26972add0fda6';
/** Desmos with ready lines. When the script does not open, the usual calculator with the lines to copy. */
export function desmos(box, lines, view) {
  let calc = null;
  box.innerHTML = '<div class="card desmos"><p class="muted ggb-wait">Loading Desmos…</p></div>';
  script(DESMOS).then(() => {
    if (!box.isConnected) return;
    const el = $('.desmos', box); el.innerHTML = '';
    calc = window.Desmos.GraphingCalculator(el, { border: false, keypad: true, expressionsCollapsed: el.clientWidth < 600, language: 'en' });
    lines.forEach((l, i) => calc.setExpression({ id: `l${i}`, ...(typeof l === 'string' ? { latex: l } : l) }));
    if (view) calc.setMathBounds({ left: view[0], bottom: view[1], right: view[2], top: view[3] });
  }).catch(() => { box.innerHTML = `<div class="card stack"><p>Write these lines in Desmos:</p>${lines.map((l) => `<code>${esc(typeof l === 'string' ? l : l.latex)}</code>`).join('')}</div>${frame('https://www.desmos.com/calculator?lang=en', 'Desmos')}`; });
  return { destroy() { calc?.destroy(); } };
}
