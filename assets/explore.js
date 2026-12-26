// Explore for the sections: a picture that moves, its sliders and the calculations next to it.
import { calc, fill, fmt } from './expr.js';
import { rich } from './maths.js';
import { makePlot, scopeOf } from './plot.js';
import { geogebra } from './embed.js';
import { $, $$, esc } from './ui.js';

/** Models of a topic: [{ name, about, scene, params, presets, calc, notes, simulate }] or [{ name, about, graph }] for GeoGebra. */
export function mountModels(host, models) {
  let plot = null, ggb = null;
  host.innerHTML = `${models.length > 1 ? `<div class="row pickers" role="group" aria-label="Model">${models.map((m) => `<button type="button" class="btn">${esc(m.name)}</button>`).join('')}</div>` : ''}
    <div class="explore"><div class="card lab"><div class="lab-scene"></div></div><div class="card stack controls"></div></div>`;
  const panel = $('.controls', host);
  $$('.pickers .btn', host).forEach((b, i) => { b.onclick = () => open(i); });

  function open(i) {
    const m = models[i], v = { s: 0, runs: 0, hits: 0, ...m.scene?.start };
    $$('.pickers .btn', host).forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    plot?.dispose(); ggb?.dispose(); plot = ggb = null;
    $('.explore', host).classList.toggle('one', Boolean(m.graph));
    if (m.graph) { panel.innerHTML = `<p>${rich(m.about)}</p>`; $('.lab-scene', host).innerHTML = '<div class="ggb-card"></div>'; ggb = geogebra($('.lab .ggb-card', host), m.graph, { space: m.graph3d, height: $('.lab-scene', host).clientHeight }); return; }
    m.params.forEach((p) => { v[p.k] = p.value; });
    panel.innerHTML = `${m.about ? `<p>${rich(m.about)}</p>` : ''}${m.presets ? `<div class="row presets">${m.presets.map((p) => `<button type="button" class="btn">${rich(p.name)}</button>`).join('')}</div>` : ''}
      ${m.params.map((p) => (p.options
        ? `<label class="slide wide"><span>${rich(p.label)}</span><select data-k="${p.k}">${p.options.map((name, n) => `<option value="${n}">${esc(name)}</option>`).join('')}</select></label>`
        : `<label class="slide"><span>${rich(p.label)}</span><input type="range" data-k="${p.k}" step="${p.step || 1}"><output class="num"></output></label>`)).join('')}
      <dl class="calc"></dl><div class="notes"></div>
      ${m.simulate ? '<div class="stack sim"><b>Test it</b><div class="row"><button type="button" class="btn" data-n="1">Run once</button><button type="button" class="btn" data-n="100">100 runs</button><button type="button" class="btn" data-n="1000">1000 runs</button></div><p class="small muted" role="status"></p></div>' : ''}`;
    plot = makePlot($('.lab-scene', host), m.scene, { state: v, label: m.name });
    const number = (t) => calc(t, scopeOf(m.scene, v));
    function show(clear = true) {
      if (clear) { v.runs = 0; v.hits = 0; }
      for (const p of m.params) {
        const el = $(`[data-k="${p.k}"]`, panel);
        if (p.options) { el.value = v[p.k]; continue; }
        el.min = number(p.min); el.max = number(p.max); // the limit of one slider may be the value of another
        v[p.k] = Math.min(+el.max, Math.max(+el.min, v[p.k]));
        if (p.skip !== undefined && Math.abs(v[p.k] - p.skip) < 1e-9) v[p.k] = +(p.skip + (p.step || 1)).toFixed(6);
        el.value = v[p.k];
        el.nextElementSibling.textContent = `${fmt(v[p.k], 2).replace('-', '−')}${p.unit ? (/^[%°]/.test(p.unit) ? p.unit : ` ${p.unit}`) : ''}`;
      }
      plot.set(v);
      if (plot.error) return;
      const s = scopeOf(m.scene, v), on = (x) => x === undefined || calc(x, s);
      $('.calc', panel).innerHTML = (m.calc || []).filter((c) => on(c[3])).map(([name, how, res]) => `<div><dt>${rich(fill(name, s))}</dt><dd><span class="num">${rich(fill(how, s))}</span>${res ? `<b class="num">${rich(fill(res, s))}</b>` : ''}</dd></div>`).join('');
      $('.notes', panel).innerHTML = (m.notes || []).filter((x) => on(x.on)).map((x) => `<p class="notice">${rich(fill(x.text, s))}</p>`).join('');
      if (m.simulate) $('.sim p', panel).textContent = v.runs ? `${fill(m.simulate.hit, s)}: ${v.hits} of ${v.runs} runs (${fmt((100 * v.hits) / v.runs, 1)}%).` : `Guess how often this happens in 100 runs: ${fill(m.simulate.hit, s)}. Then press the button.`;
    }
    $$('[data-k]', panel).forEach((el) => { el.oninput = () => { v[el.dataset.k] = +el.value; show(); }; });
    $$('.presets .btn', panel).forEach((b, k) => { b.onclick = () => { Object.assign(v, m.presets[k].set); show(); }; });
    $$('.sim .btn', panel).forEach((b) => {
      b.onclick = () => {
        const n = Math.round(number(m.simulate.trials)), p = number(m.simulate.chance), want = Math.round(number(m.simulate.target));
        for (let r = 0; r < +b.dataset.n; r++) { let got = 0; for (let k = 0; k < n; k++) got += Math.random() < p; v.runs++; if (got === want) v.hits++; }
        show(false);
      };
    });
    plot.ondrag = (k, x) => { const p = m.params.find((a) => a.k === k); if (!p) return; v[k] = +(Math.round(x / (p.step || 1)) * (p.step || 1)).toFixed(6); show(); };
    show();
  }
  open(0);
  return { destroy() { plot?.dispose(); ggb?.dispose(); } };
}
