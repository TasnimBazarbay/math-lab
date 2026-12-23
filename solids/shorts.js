// Vertical player for the animated shorts. A teacher can attach a YouTube Short to any moment.
import { makeScene } from './scenes.js';
import { REST } from './stage.js';
import { startSizes, variantOf } from './topics.js';
import { materialsOf } from './questions.js';
import { tex } from './text.js';
import { $, $$, esc, icon, youtubeId } from '../assets/ui.js';
import { watch } from '../assets/store.js';

export function mountShorts(host, topic, { onPractice }) {
  const SHORTS = topic.shorts;
  host.innerHTML = `<div class="moments" role="group" aria-label="Moments of the topic">${SHORTS.map((s, i) => `<button type="button" class="moment" data-i="${i}"><span class="moment-n num">${i + 1}</span><span class="grow">${esc(s.title)}</span><span class="small muted num">${Math.round(s.steps.reduce((a, b) => a + b.ms, 0) / 1000)} s</span></button>`).join('')}</div>
    <div class="short"><div class="short-bars"></div><h3 class="short-title"></h3><div class="short-scene"><div class="short-3d"></div></div>
      <div class="short-cap" aria-live="polite"><p class="short-math"></p><p class="short-say"></p></div>
      <div class="short-ctl"><button type="button" class="btn" data-a="play"></button><button type="button" class="btn" data-a="voice" aria-pressed="false">${icon('sound')} Voice</button><button type="button" class="btn" data-a="video" hidden>Watch video</button><button type="button" class="btn main" data-a="next">Next</button></div></div>`;
  let scene = null, type = '', cur = 0, step = 0, timer = 0, playing = false, voice = false, token = 0, showVideo = false;
  const canTalk = 'speechSynthesis' in window;
  $('[data-a=voice]', host).hidden = !canTalk;

  /** Every short starts from the resting look of its own model. */
  function stage(s) {
    const variant = variantOf(topic, s.type || topic.type), sizes = { ...startSizes(variant), ...s.v };
    if (variant.type !== type) { scene?.dispose(); type = variant.type; scene = makeScene($('.short-3d', host), type, sizes, { label: 'Animated model' }); }
    scene.set({ ...REST, ...sizes });
  }
  const hush = () => canTalk && speechSynthesis.cancel();
  const speak = (text) => new Promise((ok) => {
    if (!voice || !canTalk) return ok();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = 0.92; u.onend = u.onerror = ok;
    speechSynthesis.speak(u);
    setTimeout(ok, 12000);
  });
  const videoId = () => youtubeId(materialsOf(topic.id).shorts?.[SHORTS[cur].id]);

  function paint() {
    const s = SHORTS[cur];
    $('.short-title', host).textContent = s.title;
    $('.short-bars', host).innerHTML = s.steps.map((_, i) => `<i class="${i < step ? 'done' : i === step ? 'on' : ''}"></i>`).join('');
    $('.short-say', host).textContent = s.steps[step].say;
    $('.short-math', host).innerHTML = s.steps[step].math ? tex(s.steps[step].math) : '';
    $$('.moment', host).forEach((b, i) => b.setAttribute('aria-pressed', i === cur));
    $('[data-a=play]', host).innerHTML = playing ? `${icon('pause')} Pause` : `${icon('play')} Play`;
    $('[data-a=next]', host).textContent = cur < SHORTS.length - 1 ? 'Next' : 'Try questions';
    const v = $('[data-a=video]', host);
    v.hidden = !videoId();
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
    }, st.ms);
  }

  function open(i, autoplay = true) {
    closeVideo();
    cur = i; step = 0; playing = autoplay;
    hush();
    stage(SHORTS[cur]);
    if (autoplay) run(); else { token++; clearTimeout(timer); paint(); }
  }
  function pause() { playing = false; token++; clearTimeout(timer); hush(); paint(); }
  function closeVideo() { showVideo = false; $('iframe', host)?.remove(); }

  $$('.moment', host).forEach((b) => { b.onclick = () => open(+b.dataset.i); });
  $('[data-a=play]', host).onclick = () => {
    if (playing) return pause();
    if (step === SHORTS[cur].steps.length - 1) return open(cur);
    playing = true; run();
  };
  $('[data-a=voice]', host).onclick = (e) => { voice = !voice; e.currentTarget.setAttribute('aria-pressed', voice); if (voice) open(cur); else hush(); };
  $('[data-a=next]', host).onclick = () => (cur < SHORTS.length - 1 ? open(cur + 1) : onPractice());
  $('[data-a=video]', host).onclick = () => {
    if (showVideo) { closeVideo(); return paint(); }
    pause(); showVideo = true;
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${videoId()}?autoplay=1`;
    f.title = SHORTS[cur].title; f.allow = 'autoplay; encrypted-media; fullscreen';
    $('.short-scene', host).append(f);
    paint();
  };
  const off = watch('materials', paint);
  open(0, false);
  return { open: (id) => open(SHORTS.findIndex((s) => s.id === id)), destroy() { off(); token++; clearTimeout(timer); hush(); scene.dispose(); } };
}
