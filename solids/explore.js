// Explore tab: change the sizes, unfold, cut, look at the parts, put the solid on a desk.
import { makeScene } from './scenes.js';
import { REST } from './stage.js';
import { sliderOf, startSizes, variantsOf } from './topics.js';
import { $, $$, esc, icon } from '../assets/ui.js';

/** The last sizes are kept, so GeoGebra opens with the same solid. */
export const chosen = { variant: null, v: null };

export function mountExplore(host, { topic }) {
  const variants = variantsOf(topic);
  let scene = null, variant = null, v = null, tool = null, pinned = false;
  host.innerHTML = `${variants.length > 1 ? `<div class="row pickers" role="group" aria-label="Solid">${variants.map((x, i) => `<button type="button" class="btn" data-i="${i}">${x.name}</button>`).join('')}</div>` : ''}
    <div class="explore"><div class="card lab"><div class="lab-scene"></div><button type="button" class="btn ar-btn" id="ar">${icon('phone')} See it on your desk</button><div class="pin-card" role="status" hidden></div></div><div class="card stack controls"></div></div>
    <dialog class="window small" id="ar-box"><div class="window-top"><h2 class="grow"></h2><button type="button" class="btn">Close</button></div><div class="window-body ar-body"></div></dialog>`;
  const box = $('#ar-box', host), panel = $('.controls', host), card = $('.pin-card', host);
  $('.btn', box).onclick = () => box.close();
  box.onclose = () => { $('.ar-body', box).innerHTML = ''; };
  $$('.pickers .btn', host).forEach((b) => { b.onclick = () => open(variants[+b.dataset.i]); });

  function open(next) {
    variant = next; v = chosen.variant === next ? { ...chosen.v } : startSizes(next); tool = null; pinned = false;
    Object.assign(chosen, { variant, v });
    $$('.pickers .btn', host).forEach((b) => b.setAttribute('aria-pressed', variants[+b.dataset.i] === variant));
    const slider = sliderOf(variant);
    panel.innerHTML = `<h3>Sizes</h3>${variant.params.map((p) => (p.options
      ? `<label class="slide wide"><span>${p.label}</span><select data-k="${p.k}">${p.options.map(([id, name]) => `<option value="${id}" ${String(v[p.k]) === String(id) ? 'selected' : ''}>${name}</option>`).join('')}</select></label>`
      : `<label class="slide"><span>${p.label} <span class="math">${p.sym}</span></span><input type="range" data-k="${p.k}" min="${p.min}" max="${p.max}" step="${p.step}" value="${v[p.k]}"><output class="num"></output></label>`)).join('')}
      <h3 class="line">Look inside</h3><label class="slide"><span>${slider.label}</span><input type="range" id="main" min="${slider.min}" max="${slider.max}" step="0.01" value="0"></label>
      <div class="row">${(variant.tools || []).map((t, i) => `<button type="button" class="btn" data-tool="${i}" aria-pressed="false">${t.label}</button>`).join('')}<button type="button" class="btn" id="pins" aria-pressed="false">Show parts</button>${variant.spin ? '<button type="button" class="btn" id="spin">Build it</button>' : ''}</div>
      <h3 class="line">Results</h3><dl class="calc"></dl><p><a class="btn soft wolfram" target="_blank" rel="noopener">Check in Wolfram Alpha ${icon('out')}</a></p>`;
    scene?.dispose();
    scene = makeScene($('.lab-scene', host), variant.type, v, { pins: variant.pins, label: variant.name });
    scene.onpin = (p) => { card.innerHTML = `<b>${esc(p.title)}</b><p>${esc(p.text)}</p>`; };
    showPins(false);
    const main = $('#main', panel);
    const calm = (extra = {}) => {
      const looks = (variant.tools || []).flatMap((t) => Object.keys(t.on)).concat(Object.keys(slider.on), slider.k);
      return { ...Object.fromEntries(looks.map((k) => [k, REST[k]])), sweep: 1, ...extra };
    };
    const press = () => $$('[data-tool]', panel).forEach((b) => b.setAttribute('aria-pressed', +b.dataset.tool === tool));
    main.oninput = () => { if (pinned) showPins(false); tool = null; press(); const c = calm({ ...slider.on, [slider.k]: +main.value }); delete c.az; delete c.el; scene.set(c); };
    $$('[data-tool]', panel).forEach((b) => {
      b.onclick = () => {
        tool = tool === +b.dataset.tool ? null : +b.dataset.tool;
        press(); main.value = 0; showPins(false);
        scene.to(calm(tool === null ? { ...(scene.state.unfold ? { unfold: 0 } : {}) } : { ...(scene.state.unfold ? { unfold: 0 } : {}), ...variant.tools[tool].on }), 800);
      };
    });
    $$('[data-k]', panel).forEach((el) => {
      el.oninput = () => {
        const p = variant.params.find((x) => x.k === el.dataset.k);
        v[p.k] = p.options ? p.options.find(([id]) => String(id) === el.value)[0] : +el.value;
        variant.fix?.(v);
        $$('input[data-k]', panel).forEach((x) => { x.value = v[x.dataset.k]; });
        scene.set(v);
        numbers();
      };
    });
    $('#pins', panel).onclick = () => { const on = !pinned; tool = null; press(); main.value = 0; scene.to(calm(scene.state.unfold ? { unfold: 0 } : {}), 500); showPins(on); };
    $('#spin', panel)?.addEventListener('click', () => { tool = null; press(); showPins(false); main.value = 0; scene.set({ ...calm(), unfold: 0, sweep: 0.004 }); scene.to({ sweep: 1 }, 3200); });
    $('#ar', host).onclick = async () => {
      box.showModal();
      $('h2', box).textContent = `${variant.name} on your desk`;
      $('.ar-body', box).innerHTML = '<p class="muted">Preparing the model…</p>';
      try { const { showAR } = await import('./ar.js'); await showAR($('.ar-body', box), scene.solid(scene.state), scene.radius({ ...scene.state, ...REST }), variant.name); }
      catch { $('.ar-body', box).innerHTML = '<p class="error">The AR model did not load. Check the internet and try again.</p>'; }
    };
    numbers();
  }

  function showPins(on) {
    pinned = on; scene.pinsOn = on;
    $('#pins', panel).setAttribute('aria-pressed', on);
    $('.lab', host).classList.toggle('has-card', on);
    card.hidden = !on;
    card.innerHTML = '<p>Choose a number on the solid.</p>';
    scene.draw();
  }
  function numbers() {
    $('.wolfram', panel).href = `https://www.wolframalpha.com/input?i=${encodeURIComponent(variant.wolfram(v))}`;
    $$('input[data-k]', panel).forEach((x) => { x.nextElementSibling.textContent = `${v[x.dataset.k]} cm`; });
    $('.calc', panel).innerHTML = variant.calc(v).map(([name, how, res]) => `<div><dt>${esc(name)}</dt><dd><b class="num">${esc(res)}</b><span class="num">${esc(how)}</span></dd></div>`).join('');
  }
  open(variants.includes(chosen.variant) ? chosen.variant : variants[0]);
  return { destroy() { if (box.open) box.close(); scene.dispose(); } };
}
