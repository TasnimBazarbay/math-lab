// The first visit: a few blue tips on the page, and the button Help with the same tips and short answers.
// Every page shows its tips once on this device. The tips point at real parts of the page, a part that is not there is left out.
import { $, $$, esc, icon } from './ui.js';

const HELP = ['.help-open', 'Help is always here', 'Press it to see these tips again and to read short answers.'];
const TIPS = {
  hub: [
    ['#mine .strip', 'Start here', 'New here? Take the short test. Later your last topic, questions to repeat and homework are here.'],
    ['.hub-head input', 'Find a topic', 'Write a word, for example cone. You can also open a section below.'],
    ['.sections .sec', 'Sections', 'Every card is one part of the course. Open it to see its topics.'],
    ['.who a[href$="my.html"], .dock a[href$="my.html"]', 'My progress', 'Your results, homework and questions to repeat are here.'], HELP],
  topic: [
    ['#tab-learn', 'First: Learn', 'Short animations, formulas, key words and examples.'],
    ['.short-ctl', 'Watch step by step', 'Press Play, or press Next step and read as long as you need. The arrow goes one step back. Voice reads the text and the formula.'],
    ['#tab-explore', 'Then: Explore', 'Move the sliders and see how the picture and the numbers change.'],
    ['#tab-practice', 'Last: Practice', 'Solve questions. After a wrong answer you see what went wrong.'],
    ['#tab-vibe', 'Vibe coding', 'Turn code from any AI into a real 3D figure and send it to your teacher.'],
    ['.topic-done', 'Your result', 'This circle fills when your answers are right.'], HELP],
  my: [['.card.next', 'Go on here', 'This card opens the topic that comes next for you.'], ['.map-head', 'All topics', 'Every topic of the course and how well you know it.'], HELP],
  teacher: [
    ['.picks', 'Choose the group and the topic', 'Everything on the page is about this group and this topic.'],
    ['.maker', 'Say what lesson you want', 'Write it in your own words, for example 40 minutes, more practice. Math Lab puts the steps together.'],
    ['[data-a=start]', 'Start the lesson', 'This page becomes the big screen. Students see the button Join on their phones.'],
    ['.side a[href="#tasks"]', 'Tasks', 'Questions, homework and a test on paper.'],
    ['.side a[href="#students"]', 'Students', 'Who needs help, weak topics, all answers and a table for the journal.'],
    ['.side a[href="#materials"]', 'Materials', 'Add videos, links and pictures. You choose which groups see them.'], HELP]
};
const ANSWERS = {
  student: [
    ['Where do I start?', 'Open a section and choose a topic. Go from left to right: Learn, Explore, Practice.'],
    ['When is a topic learned?', 'When enough of your answers in Practice are right. The goal is at the top of the topic, next to the circle.'],
    ['What does Repeat mean?', 'Math Lab brings a question back after some days, so you do not forget it.'],
    ['What is Vibe coding?', 'You ask any AI in your own words for a 3D figure. You paste its code into Math Lab, press Run and turn the figure. You can also start with an example or write short commands yourself.'],
    ['How do I join a lesson?', 'When your teacher starts a lesson, a line with the button Join appears at the top of every page. You do not need a code.'],
    ['Where is my homework?', 'On the first page and in My progress.'],
    ['I chose the wrong group', 'Tell your teacher. Only the teacher can change your group.'],
    ['Who sees my answers?', 'Your answers in Practice and homework are for you and your teacher.']],
  teacher: [
    ['How does a live lesson work?', 'Press Start on the page Lesson. Students see the button Join on their phones. You press Next, and everybody gets the next step.'],
    ['How do I make my own lesson?', 'On the page Lesson write what you want, or press a ready idea. Use simple words: the time, new topic, revision, practice, a game, a poll. Then change, move or remove any step.'],
    ['Is it the same as Ask AI?', 'No. The lesson maker follows simple rules, so it is free and has no limit. Ask AI is a neural network with a free limit for a day. It can make mistakes, so check its answers.'],
    ['How do I add a video or a picture?', 'Open Materials and choose the topic. Paste a link or upload a picture. Choose All groups or only some of them. Students find it in Learn of this topic.'],
    ['How do I give homework?', 'Open Tasks, then Homework.'],
    ['How do I hide a question?', 'Open Tasks, then Questions, and switch the question off.'],
    ['A student is in the wrong group', 'Open Students, press the name and choose another group.'],
    ['How do I start Vibe coding with the class?', 'Open Lesson, choose the group and the topic, write a problem in the card Vibe coding now and press Start. The students get only your problem, without examples. Stop answers closes the work, Show to everybody shows all figures, End lesson finishes.'],
    ['Where are the works from Vibe coding?', 'Open Students, then Vibe coding. The code of a student runs in a closed window, so it cannot see your account.'],
    ['Where are the results of a lesson?', 'On the page Lesson, press See the results.']]
};

const pageOf = () => ($('.page.topic') ? 'topic' : /teacher\.html$/.test(location.pathname) ? 'teacher' : /my\.html$/.test(location.pathname) ? 'my' : $('.hub-head') ? 'hub' : '');
const shown = (el) => { const r = el?.getBoundingClientRect(); return Boolean(r && r.width > 2 && r.height > 2 && el.checkVisibility?.() !== false); };
const find = (sel) => $$(sel).find(shown);
const busy = () => $('dialog[open], .desk-room, .ai-panel:not([hidden])');

/** The button in the top bar. The tips start by themselves on the first visit. */
export function mountHelp(buttons, user) {
  buttons.forEach((b) => { b.onclick = () => helpBox(user); });
  if (window.top !== window) return; // a page inside a frame
  const key = (page) => `mathlab-tips:${page}:${user.id}`, start = Date.now();
  const wait = setInterval(() => {
    const page = pageOf(), first = TIPS[page]?.[0][0];
    if (page && (localStorage.getItem(key(page)) || (page === 'topic' && (user.role === 'teacher' || !/^#?(learn)?$/.test(location.hash))) || (page === 'hub' && user.role === 'teacher') || (page === 'teacher' && !/^#?(lesson)?$/.test(location.hash)))) { clearInterval(wait); return; }
    if (Date.now() - start > 6e5) { clearInterval(wait); return; }
    if (!page || !find(first) || busy() || document.hidden) return; // the choice of the group comes first
    clearInterval(wait);
    tips(page, () => localStorage.setItem(key(page), '1'));
  }, 700);
}

function helpBox(user) {
  const box = document.createElement('dialog'), page = pageOf();
  box.className = 'help-box';
  box.innerHTML = `<div class="help-top"><h2 class="grow">Help</h2><button type="button" class="btn">Close</button></div>
    <div class="help-in">${TIPS[page] ? `<button type="button" class="help-tour"><span class="grow"><b>Show me around</b><span>Short tips about this page</span></span>${icon('next')}</button>` : ''}
    <div class="faq">${ANSWERS[user.role === 'teacher' ? 'teacher' : 'student'].map(([q, a]) => `<details name="faq"><summary><span class="grow">${esc(q)}</span>${icon('down')}</summary><p>${esc(a)}</p></details>`).join('')}</div></div>`;
  document.body.append(box);
  box.onclose = () => box.remove();
  box.onclick = (e) => { if (e.target === box) box.close(); };
  $('.btn', box).onclick = () => box.close();
  if ($('.help-tour', box)) $('.help-tour', box).onclick = () => {
    box.close();
    const home = { teacher: 'lesson', topic: 'learn' }[page];
    if (home && location.hash !== `#${home}`) location.hash = home;
    setTimeout(() => tips(page), 400);
  };
  box.showModal();
}

/** Shows the tips one after another. */
function tips(page, done = () => {}) {
  if (busy()) return;
  const all = TIPS[page].filter(([sel]) => find(sel));
  let at = 0, el = null;
  const box = document.createElement('dialog');
  box.className = 'tour'; box.setAttribute('aria-labelledby', 'tour-name');
  box.innerHTML = '<div class="tour-hole"></div><section class="tour-card"><i class="tour-arrow"></i><div class="tour-text" aria-live="polite"></div><div class="tour-foot"><span class="grow num"></span><button type="button" class="tour-skip">Skip</button><button type="button" class="tour-back">Back</button><button type="button" class="tour-next">Next</button></div></section>';
  document.body.append(box);
  const card = $('.tour-card', box), hole = $('.tour-hole', box), arrow = $('.tour-arrow', box);

  function place() {
    if (!el?.isConnected) el = find(all[at][0]); // the page has drawn itself again
    if (!el) return;
    const r = el.getBoundingClientRect(), W = document.documentElement.clientWidth, H = innerHeight, gap = 14, w = card.offsetWidth, h = card.offsetHeight, x0 = Math.max(4, r.left - 6), y0 = Math.max(4, r.top - 6), x1 = Math.min(W - 4, r.right + 6), y1 = Math.min(H - 4, r.bottom + 6);
    Object.assign(hole.style, { left: `${x0}px`, top: `${y0}px`, width: `${Math.max(0, x1 - x0)}px`, height: `${Math.max(0, y1 - y0)}px` });
    const low = H - y1 >= h + gap + 8, high = y0 >= h + gap + 8, side = W - x1 >= w + gap + 8 && ((!low && !high) || (W > 700 && x1 < 300)); // the list on the left stays open to read
    const left = side ? x1 + gap : Math.max(12, Math.min(W - w - 12, (x0 + x1) / 2 - w / 2)), top = side ? Math.max(12, Math.min(H - h - 12, (y0 + y1) / 2 - h / 2)) : low ? y1 + gap : high ? y0 - gap - h : H - h - 12;
    Object.assign(card.style, { left: `${left}px`, top: `${top}px` });
    arrow.hidden = !low && !high && !side;
    Object.assign(arrow.style, side ? { left: '-6px', top: `${Math.max(12, Math.min(h - 24, (y0 + y1) / 2 - top - 6))}px` } : { left: `${Math.max(12, Math.min(w - 24, (x0 + x1) / 2 - left - 6))}px`, top: low ? '-6px' : `${h - 6}px` });
  }
  function show() {
    const [sel, name, text] = all[at];
    el = find(sel);
    $('.tour-text', box).innerHTML = `<h2 id="tour-name">${esc(name)}</h2><p>${esc(text)}</p>`;
    $('.num', box).textContent = `${at + 1} of ${all.length}`;
    $('.tour-back', box).hidden = !at; $('.tour-skip', box).hidden = at === all.length - 1;
    $('.tour-next', box).textContent = at === all.length - 1 ? 'Got it' : 'Next';
    const r = el?.getBoundingClientRect();
    if (r && (r.top < 70 || r.bottom > innerHeight - 190)) el.scrollIntoView({ block: 'center' });
    place(); requestAnimationFrame(place);
  }
  const again = setInterval(place, 400); // pictures and fonts can still move the page
  $('.tour-next', box).onclick = () => { if (at < all.length - 1) { at++; show(); } else box.close(); };
  $('.tour-back', box).onclick = () => { at--; show(); };
  $('.tour-skip', box).onclick = () => box.close();
  box.onkeydown = (e) => { if (e.key === 'ArrowRight' && at < all.length - 1) { at++; show(); } if (e.key === 'ArrowLeft' && at) { at--; show(); } };
  addEventListener('resize', place); addEventListener('scroll', place, true);
  box.onclose = () => { clearInterval(again); removeEventListener('resize', place); removeEventListener('scroll', place, true); box.remove(); done(); };
  box.showModal(); show(); $('.tour-next', box).focus();
}
