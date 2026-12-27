// "Lesson in a minute": short moments of a lesson with a live 3D scene, captions, autoplay and voice.
import { DemoHost, DEMOS } from './scenes.js';
import { esc, rich, icon, icons } from './ui.js';
import { say, hush, warm, DUR } from './voice.js';

const strip = (s) => String(s).replace(/<[^>]+>/g, '');
const firstSentence = (s) => { const t = strip(s); const m = t.match(/^(.+?[.!?])(\s|$)/); return m ? m[1] : t; };
const SAY = { '\\perp': ' is perpendicular to ', '\\parallel': ' is parallel to ', '\\alpha': 'alpha', '\\beta': 'beta', '\\gamma': 'gamma', '\\varphi': 'phi', '\\phi': 'phi', '\\theta': 'theta', '\\rho': 'rho', '\\in': ' lies on ', '\\notin': ' does not lie on ', '\\subset': ' lies in ', '\\cap': ' meets ', '\\cdot': ' times ', '\\sqrt': ' the square root of ', '\\frac': '', '\\vec': 'vector ', '\\overrightarrow': 'vector ', '\\circ': ' degrees', '\\Rightarrow': ' so ', '\\iff': ' if and only if ', '\\ne': ' is not equal to ', '=': ' equals ', '+': ' plus ', '-': ' minus ' };
/** Turn text with $…$ maths into something a speech engine can read. */
export function speakable(s) {
  return strip(s).replace(/\$([^$]+)\$/g, (_, m) => {
    let t = m.replace(/_\{?1\}?/g, ' one').replace(/\^\{?2\}?/g, ' squared').replace(/\^\{?3\}?/g, ' cubed').replace(/\^\\circ/g, ' degrees');
    Object.entries(SAY).sort((a, b) => b[0].length - a[0].length).forEach(([k, v]) => { t = t.split(k).join(v); });
    return ' ' + t.replace(/\\[a-zA-Z]+/g, ' ').replace(/[{}^_\\]/g, ' ') + ' ';
  }).replace(/\s+/g, ' ').trim();
}

export function lessonMoments(L) {
  const M = [{ title: 'What we study', say: firstSentence(L.intro) }];
  L.defs.slice(0, 2).forEach(([t, d]) => M.push({ title: t, say: firstSentence(d) }));
  L.theorems.slice(0, 2).forEach((t) => M.push({ title: t.name, say: firstSentence(t.statement) }));
  if (L.formulas[0]) M.push({ title: L.formulas[0][0], say: 'The main formula of the topic.', math: L.formulas[0][1] });
  return M.map((m, i) => ({ ...m, id: `${L.id}-${i + 1}`, sec: DUR[`${L.id}-${i + 1}`] ? +(DUR[`${L.id}-${i + 1}`] + 1.2).toFixed(1) : Math.max(6, Math.min(16, Math.round(speakable(m.say).split(' ').length * 0.45 + 3))) }));
}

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
    const at = k; say(M[k].id, speakable(M[k].title + '. ' + M[k].say), () => { if (playing && k === at) count(); });
    if (M[k + 1]) warm(M[k + 1].id);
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
