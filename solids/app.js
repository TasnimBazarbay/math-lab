// The page of one topic: ?t=cone#learn
import { GROUPS, TOPICS, topicOf, VIDEOS } from './topics.js';
import { mountShorts } from './shorts.js';
import { mountExplore } from './explore.js';
import { mountTools } from './tools.js';
import { mountPractice } from './quiz.js';
import { materialsOf } from './questions.js';
import { tex } from './text.js';
import { activity, activityTitle, mountLive } from './board.js';
import { $, $$, esc, icon, topbar, youtubeId } from '../assets/ui.js';
import { requireUser, watch } from '../assets/store.js';

const user = requireUser('../');
const topic = topicOf(new URLSearchParams(location.search).get('t'));
const TABS = [['learn', 'Learn', 'book'], ['explore', 'Explore in 3D', 'cube'], ['practice', 'Practice', 'target'], ['live', 'Live board', 'live'], ['tools', 'Tools', 'link']];
let view = null, tab = '';

if (user) {
  topbar(user, '../', 'Solids');
  document.title = `${topic.name}: Solids, Math Lab`;
  $('h1').textContent = topic.name;
  $('.tabs').setAttribute('aria-label', topic.name);
  $('.side').innerHTML = GROUPS.map(([part, list]) => `<p>${part}</p>${list.map((t) => `<a href="?t=${t.id}#learn" ${t === topic ? 'aria-current="page"' : ''}><span class="num">${TOPICS.indexOf(t) + 1}</span>${t.name}</a>`).join('')}`).join('');
  // on a narrow screen the list is a scrolling row, so start it at the open topic
  $('.side').scrollLeft = $('.side [aria-current]').offsetLeft - 12;
  $('.tabs').innerHTML = TABS.map(([id, name, ic]) => `<button type="button" role="tab" id="tab-${id}" aria-controls="view" class="tab" data-t="${id}">${icon(ic)}${name}</button>`).join('');
  $$('.tab').forEach((b, i, all) => {
    b.onclick = () => { location.hash = b.dataset.t; };
    b.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const t = all[(i + d + all.length) % all.length]; t.focus(); t.click(); } };
  });
  addEventListener('hashchange', route);
  watch('activity', liveBar);
  route();
}

function route() {
  const id = TABS.some(([t]) => t === location.hash.slice(1)) ? location.hash.slice(1) : 'learn';
  if (id !== tab) {
    view?.destroy();
    tab = id;
    $$('.tab').forEach((b) => { const on = b.dataset.t === id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    $('.tabs').scrollLeft = $(`[data-t=${id}]`).offsetLeft - $('.tabs').offsetLeft - 12; // the open tab stays in view on a phone
    $('#view').setAttribute('aria-labelledby', 'tab-' + id);
    $('#view').innerHTML = '';
    view = { learn, explore: mountExplore, practice: mountPractice, live: mountLive, tools: mountTools }[id]($('#view'), { user, topic });
  }
  liveBar();
}

function liveBar() {
  const a = activity(), bar = $('#live-bar');
  bar.hidden = !a || tab === 'live';
  if (!bar.hidden) bar.innerHTML = `${icon('live')}<span class="grow">Live now: ${esc(activityTitle(a))}</span><a class="btn" href="#live">Join</a>`;
}

// ---------- Learn ----------
function learn(host) {
  const i = TOPICS.indexOf(topic), next = TOPICS[i + 1], ex = topic.example;
  const mine = youtubeId(materialsOf(topic.id).video);
  const videos = [...(mine ? [[mine, 'Lesson from your teacher', '']] : []), ...VIDEOS[topic.id]];
  host.innerHTML = `<div class="stack"><p class="lead">${esc(topic.intro)}</p><div class="shorts card"></div>
    <div class="formulas">${topic.formulas.map(([name, f, id]) => `<button type="button" class="card formula" data-s="${id}"><span class="muted">${esc(name)}</span>${tex(f)}<span class="link">Show why</span></button>`).join('')}</div>
    <div class="two"><section class="card stack"><h2>Key words</h2><dl class="terms">${topic.terms.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl></section>
      <section class="card stack"><h2>Worked example</h2><p class="quiz-q">${esc(ex.task)}</p><ol class="solve">${ex.steps.map((s) => `<li hidden>${esc(s)}</li>`).join('')}</ol><p><button type="button" class="btn" id="step">Show the first step</button></p></section></div>
    <h2>Full lessons</h2><div class="videos">${videos.map(([id, title, by]) => `<figure class="card video"><button type="button" data-v="${id}" aria-label="Play: ${esc(title)}"><img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy" width="480" height="270"><span>${icon('play')}</span></button><figcaption><b>${esc(title)}</b><br><span class="small muted">${esc(by)}</span></figcaption></figure>`).join('')}</div>
    <div class="row"><a class="btn main" href="#practice">Try the questions</a>${next ? `<a class="btn" href="?t=${next.id}#learn">Next topic: ${next.name}</a>` : ''}</div></div>`;
  const shorts = mountShorts($('.shorts', host), topic, { onPractice: () => { location.hash = 'practice'; } });
  $$('.formula', host).forEach((b) => { b.onclick = () => { shorts.open(b.dataset.s); $('.short', host).scrollIntoView({ behavior: 'smooth', block: 'center' }); }; });
  $('#step', host).onclick = (e) => {
    const left = $$('.solve li[hidden]', host);
    left[0].hidden = false;
    if (left.length === 1) e.target.remove(); else e.target.textContent = 'Next step';
  };
  $$('[data-v]', host).forEach((b) => {
    b.onclick = () => {
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.v}?autoplay=1`;
      f.title = b.getAttribute('aria-label'); f.allow = 'autoplay; encrypted-media; fullscreen';
      b.replaceWith(f);
    };
  });
  return shorts;
}
