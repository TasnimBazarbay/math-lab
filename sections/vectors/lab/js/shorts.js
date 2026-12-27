// "Lesson in a minute": short moments of a lesson with a live 3D scene, captions, autoplay and voice.
import { DemoHost, DEMOS } from './scenes.js';
import { esc, rich, icon, icons } from './ui.js';
import { say, hush, warm } from './voice.js';
import { textOf, lessonMoments } from './moments.js';

export function shorts(el, L) {
  const M = lessonMoments(L), def = DEMOS[L.demo];
  const ranges = def.controls.filter((c) => c.k === 'range'), seg = def.controls.find((c) => c.k === 'seg');
  let k = 0, playing = false, voice = true, timer = null, raf = 0, host = null;
  el.innerHTML = `<div class="shorts"><div class="moments">${M.map((m, i) => `<button class="moment" data-k="${i}" aria-pressed="${i === 0}"><span class="moment-n">${i + 1}</span><span class="grow">${esc(m.title)}</span><span class="small muted num">${Math.round(m.sec)} s</span></button>`).join('')}</div>
    <div class="short"><div class="short-bars">${M.map(() => '<i><b></b></i>').join('')}</div><div class="short-title"></div><div class="short-scene"><div class="short-3d"></div></div>
      <div class="short-cap"><div class="short-say"></div><div class="short-math"></div></div>
      <div class="short-ctl"><button class="btn" data-play>${icon('play')}<span>Play</span></button><button class="btn" data-voice aria-pressed="true">${icon('volume-2')}<span>Voice</span></button><button class="btn main" data-next>Next</button></div></div></div>`;
  icons();
  host = new DemoHost(el.querySelector('.short-3d'), L.demo, L.demoPreset || {});
  const base = { ...host.vals };
  const bars = [...el.querySelectorAll('.short-bars i')];
  const speak = () => {
    if (!voice) return;
    const at = k; say(textOf(M[k]), () => { if (playing && k === at) count(); });
    if (M[k + 1]) warm(textOf(M[k + 1]));
  };
  /** Run the progress bar, then go to the next moment. Restarts when the voice really begins, so a slow network never cuts it. */
  const count = () => {
    clearTimeout(timer); const fill = bars[k].firstElementChild; fill.style.transition = 'none'; fill.style.width = '0';
    requestAnimationFrame(() => requestAnimationFrame(() => { if (playing) { fill.style.transition = `width ${M[k].sec}s linear`; fill.style.width = '100%'; } }));
    timer = setTimeout(() => { if (!el.isConnected) return; if (k < M.length - 1) show(k + 1); else setPlay(false); }, M[k].sec * 1000);
  };
  const animate = () => {
    cancelAnimationFrame(raf);
    if (k > 0 && seg) host.set({ ...base, [seg.id]: seg.opts[k % seg.opts.length][0], ...(seg.preset?.[seg.opts[k % seg.opts.length][0]] || {}) });
    else host.set({ ...base });
    const r = ranges[k % Math.max(1, ranges.length)];
    if (!r || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const v0 = host.vals[r.id], t0 = performance.now(), dur = M[k].sec * 900;
    const step = (t) => {
      if (!el.isConnected) return;
      const p = Math.min(1, (t - t0) / dur), e = Math.sin(Math.PI * p);
      let x = v0 + (r.max - v0) * 0.8 * e; x = Math.round(x / r.step) * r.step;
      host.set({ [r.id]: +x.toFixed(4) });
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  const show = (i, quiet) => {
    hush(); k = i; clearTimeout(timer);
    el.querySelectorAll('.moment').forEach((b, j) => b.setAttribute('aria-pressed', String(j === k)));
    bars.forEach((b, j) => { b.className = j < k ? 'done' : j === k ? 'on' : ''; const fill = b.firstElementChild; fill.style.transition = 'none'; fill.style.width = j < k || (j === k && !playing) ? '100%' : '0'; });
    el.querySelector('.short-title').textContent = M[k].title;
    el.querySelector('.short-say').innerHTML = rich(M[k].say);
    el.querySelector('.short-math').innerHTML = M[k].math ? rich('$' + M[k].math + '$') : '';
    animate(); if (playing) count(); if (!quiet) speak();
  };
  const setPlay = (on) => {
    playing = on;
    const b = el.querySelector('[data-play]'); b.innerHTML = `${icon(on ? 'pause' : 'play')}<span>${on ? 'Pause' : 'Play'}</span>`; icons();
    if (on && k === M.length - 1 && !timer) k = 0;
    show(k, !on);
    if (!on) { cancelAnimationFrame(raf); clearTimeout(timer); timer = null; }
  };
  el.querySelectorAll('.moment').forEach((b) => (b.onclick = () => show(+b.dataset.k)));
  el.querySelector('[data-play]').onclick = () => setPlay(!playing);
  el.querySelector('[data-next]').onclick = () => show((k + 1) % M.length);
  el.querySelector('[data-voice]').onclick = (e) => {
    voice = !voice; e.currentTarget.setAttribute('aria-pressed', String(voice));
    if (!voice) hush(); else if (playing) speak();
  };
  addEventListener('hashchange', () => { clearTimeout(timer); hush(); }, { once: true });
  show(0, true);
  return host;
}
