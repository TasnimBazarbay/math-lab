// Vertical player for the animated shorts. A teacher can attach a video to any moment.
import { momentLink, playerOf } from './media.js';
import { $, $$, esc, icon, reveal } from '../assets/ui.js';
import { watch } from '../assets/store.js';

/**
 * `stage(host, short, old)` draws the first picture of a moment and returns it: { set, to, dispose }.
 * `maths` turns a formula into HTML, `words` turns a sentence into HTML and `read` into text for the voice.
 */
export function mountShorts(host, topic, { onPractice, stage, maths, words = esc, read = (s) => s, before = '', formulaOf = () => '', last = 'Try questions' }) {
  const SHORTS = topic.shorts, timeOf = (s) => Math.max(s.ms, 1200 + String(s.say).split(/\s+/).length * 330); // enough time to read the text
  host.innerHTML = `<div class="moments-col">${before}<div class="moments" style="--n:${SHORTS.length}" role="group" aria-label="Moments of the topic">${SHORTS.map((s, i) => `<button type="button" class="moment" data-i="${i}"><span class="moment-n num">${i + 1}</span><span class="grow">${esc(s.title)}</span>${formulaOf(s.id) ? `<span class="moment-f">${formulaOf(s.id)}</span>` : ''}<span class="small muted num">${Math.round(s.steps.reduce((a, b) => a + timeOf(b), 0) / 1000)} s</span></button>`).join('')}</div></div>
    <div class="short"><div class="short-bars"></div><h3 class="short-title"></h3><div class="short-scene"><div class="short-3d"></div></div>
      <div class="short-cap" aria-live="polite"><p class="short-math"></p><p class="short-say"></p></div>
      <div class="short-ctl"><button type="button" class="btn" data-a="play"></button><button type="button" class="btn" data-a="voice" aria-pressed="false">${icon('sound')} Voice</button><button type="button" class="btn" data-a="video" hidden>Watch video</button><button type="button" class="btn main" data-a="next">Next</button></div></div>`;
  let scene = null, cur = 0, step = 0, timer = 0, playing = false, voice = false, token = 0, showVideo = false;
  const canTalk = 'speechSynthesis' in window;
  $('[data-a=voice]', host).hidden = !canTalk;

  const hush = () => canTalk && speechSynthesis.cancel();
  const speak = (text) => new Promise((ok) => {
    if (!voice || !canTalk) return ok();
    const u = new SpeechSynthesisUtterance(read(text));
    u.lang = 'en-US'; u.rate = 0.92; u.onend = u.onerror = ok;
    speechSynthesis.speak(u);
    setTimeout(ok, 12000);
  });
  const video = () => momentLink(topic, SHORTS[cur].id);

  function paint() {
    const s = SHORTS[cur];
    $('.short-title', host).textContent = s.title;
    $('.short-bars', host).innerHTML = s.steps.map((_, i) => `<button type="button" class="${i < step ? 'done' : i === step ? 'on' : ''}" aria-label="Step ${i + 1} of ${s.steps.length}"${i === step ? ' aria-current="step"' : ''}></button>`).join('');
    $$('.short-bars button', host).forEach((b, i) => { b.onclick = () => jump(i); });
    $('.short-say', host).innerHTML = words(s.steps[step].say);
    $('.short-math', host).innerHTML = s.steps[step].math ? maths(s.steps[step].math) : '';
    $$('.moment', host).forEach((b, i) => b.setAttribute('aria-pressed', i === cur));
    $('[data-a=play]', host).innerHTML = playing ? `${icon('pause')} Pause` : `${icon('play')} Play`;
    $('[data-a=next]', host).textContent = step < s.steps.length - 1 ? 'Next step' : cur < SHORTS.length - 1 ? 'Next part' : last;
    const v = $('[data-a=video]', host);
    v.hidden = !video();
    v.textContent = showVideo ? 'Show animation' : 'Watch video';
  }

  function run() {
    const my = ++token, st = SHORTS[cur].steps[step];
    clearTimeout(timer);
    paint();
    if (st.set) scene.set(st.set);
    scene.to(st.to, st.ms * 0.68);
    const talk = speak(st.say);
    timer = setTimeout(async () => {
      await talk;
      if (my !== token || !playing) return;
      if (step < SHORTS[cur].steps.length - 1) { step++; run(); } else { playing = false; paint(); }
    }, timeOf(st));
  }
  /** Shows one step and waits, so the student reads it as long as needed. */
  function jump(i, focus = true) {
    closeVideo(); hush(); token++; clearTimeout(timer);
    const all = SHORTS[cur].steps;
    playing = false; step = i;
    scene = stage($('.short-3d', host), SHORTS[cur], scene);
    all.slice(0, i).forEach((s) => scene.set({ ...s.set, ...s.to }));
    if (all[i].set) scene.set(all[i].set);
    scene.to(all[i].to, all[i].ms * 0.68);
    paint();
    if (focus) $$('.short-bars button', host)[i].focus({ preventScroll: true });
    speak(all[i].say);
  }

  function open(i, autoplay = true) {
    closeVideo();
    cur = i; step = 0; playing = autoplay;
    hush();
    scene = stage($('.short-3d', host), SHORTS[cur], scene);
    if (autoplay) run(); else { token++; clearTimeout(timer); paint(); }
  }
  function pause() { playing = false; token++; clearTimeout(timer); hush(); paint(); }
  function closeVideo() { showVideo = false; $('.short-scene > iframe, .short-scene > video', host)?.remove(); }

  $$('.moment', host).forEach((b) => { b.onclick = () => { open(+b.dataset.i); reveal($('.short', host), 'start'); }; });
  $('[data-a=play]', host).onclick = () => {
    if (playing) return pause();
    if (step === SHORTS[cur].steps.length - 1) return open(cur);
    playing = true; run();
  };
  $('[data-a=voice]', host).onclick = (e) => { voice = !voice; e.currentTarget.setAttribute('aria-pressed', voice); if (voice) open(cur); else hush(); };
  $('[data-a=next]', host).onclick = () => (step < SHORTS[cur].steps.length - 1 ? jump(step + 1, false) : cur < SHORTS.length - 1 ? open(cur + 1) : onPractice());
  $('[data-a=video]', host).onclick = () => {
    if (showVideo) { closeVideo(); return paint(); }
    pause(); showVideo = true;
    $('.short-scene', host).append(playerOf(video(), SHORTS[cur].title, true));
    paint();
  };
  const off = watch('materials', paint);
  open(0, false);
  return { open: (id) => open(SHORTS.findIndex((s) => s.id === id)), destroy() { off(); token++; clearTimeout(timer); hush(); scene.dispose(); } };
}
