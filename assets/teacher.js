// The teacher page: Lesson, Tasks, Students and Materials for one group and one topic, and the AI on every page.
import { $, $$, esc, icon, topbar } from './ui.js';
import { requireUser, watch } from './store.js';
import { groupName, groupOf, groups, groupsClosed, saveGroup, watchGroups } from './groups.js';
import { deskPage } from './desk.js';
import { bank } from './bank.js';
import { homeworkPage } from './homework.js';
import { paperPage } from './paper.js';
import { classOf, studentsPage } from './students.js';
import { pictures } from './pictures-editor.js';
import { cardsPage } from './ar-card.js';
import { useClass } from './ai.js';
import { chat } from './chat.js';
import { loadSections } from './sections.js';
import { loadMaths } from './maths.js';
import { mountMedia } from '../solids/media.js';
import { allGroups, topicOf } from '../solids/topics.js';

const user = requireUser('', 'teacher');
const PAGES = { lesson: ['Lesson', 'live', (host) => deskPage(host, topic, group, user, (id) => { setTopic(id); open(); })], tasks: ['Tasks', 'list', tasks], students: ['Students', 'people', (host) => { const from = part; part = ''; return studentsPage(host, group, choose, from); }], materials: ['Materials', 'image', materials] };
const OLD = { live: 'lesson', questions: 'tasks', homework: 'tasks', class: 'students', answers: 'students', ai: 'lesson' };
let view = null, topic, group = '', tab = 'questions', page = '', part = '';

if (user) {
  topbar(user, '', 'Teacher page');
  $('#page').innerHTML = '<p class="muted">Loading the topics…</p>';
  // the topics of all sections and the formulas are loaded before the first page
  Promise.all([loadSections(), loadMaths()]).then(() => {
    topic = topicOf(sessionStorage.getItem('mathlab:topic'));
    group = localStorage.getItem('mathlab-group') || '';
    if (!groups().some((g) => g.id === group)) group = groups()[0]?.id || '';
    addEventListener('hashchange', open);
    watchGroups(head); watch('progress', head);
    open();
  });
}

function open() {
  const [asked, wanted] = location.hash.slice(1).split('='), id = PAGES[asked] ? asked : OLD[asked] || 'lesson';
  if (wanted && id === 'students') { part = wanted; history.replaceState(null, '', '#students'); } // #students=works opens one tab of the page
  else if (wanted) { setTopic(decodeURIComponent(wanted)); tab = 'homework'; history.replaceState(null, '', `#${id}`); }
  if (asked === 'homework') tab = 'homework';
  view?.destroy?.(); view = null;
  if (page && page !== id) scrollTo(0, 0);
  page = id;
  $('.ai-panel')?.off?.();
  $('.side').innerHTML = Object.entries(PAGES).map(([p, [name, ic]]) => `<a href="#${p}" ${p === id ? 'aria-current="page"' : ''}>${icon(ic)}<span>${name}</span></a>`).join('');
  $('#page').innerHTML = `<header class="teacher-top"><h1>${PAGES[id][0]}</h1><div class="row picks"></div><button type="button" class="btn ai-open">${icon('chat')} Ask AI</button></header><div class="body"></div><aside class="ai-panel" aria-label="AI helper" hidden></aside><dialog class="edit group-box"></dialog>`;
  $('.ai-open').onclick = () => ai(true);
  head();
  view = PAGES[id][2]($('.body')) || null;
}
const setTopic = (id) => { topic = topicOf(id); sessionStorage.setItem('mathlab:topic', topic.id); };
function choose(id) { group = id; localStorage.setItem('mathlab-group', id); open(); }

/** The group is on every page except Materials, the topic on every page except Students. */
function head() {
  const host = $('.picks');
  if (!host || host.contains(document.activeElement)) return;
  const lost = classOf('').length;
  host.innerHTML = `${page === 'materials' ? '' : `<label class="pick-one"><span>Group</span><select id="group">${groups().map((g) => `<option value="${esc(g.id)}" ${g.id === group ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}${lost || !group ? `<option value="" ${group ? '' : 'selected'}>No group yet (${lost})</option>` : ''}<option value="+">Change the groups…</option></select></label>`}
    ${page === 'students' ? '' : `<label class="pick-one"><span>Topic</span><select id="topic">${allGroups().map(([part, all]) => `<optgroup label="${esc(part)}">${all.map((t) => `<option value="${esc(t.id)}" ${t.id === topic.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>`}`;
  if ($('#group')) $('#group').onchange = (e) => { const id = e.target.value; e.target.blur(); if (id === '+') { e.target.value = group; groupBox(); } else choose(id); };
  if ($('#topic')) $('#topic').onchange = (e) => { setTopic(e.target.value); e.target.blur(); open(); };
}

function groupBox() {
  const box = $('.group-box'), draw = (say = '') => {
    box.innerHTML = `<div class="stack"><h2>Groups</h2><ul class="plain">${groups(true).map((g) => `<li class="line" data-id="${esc(g.id)}"><input type="text" maxlength="60" aria-label="Name of the group" value="${esc(g.name)}"><button type="button" class="btn quiet">${g.off ? 'Bring back' : 'Hide'}</button></li>`).join('')}</ul>
      <form class="row"><input type="text" name="name" maxlength="60" aria-label="Name of a new group" placeholder="New group, for example Power Supply 4-26"><button class="btn main">Add</button></form><p class="error" role="alert">${say}</p><p><button type="button" class="btn" data-a="close">Done</button></p></div>`;
    const save = async (x) => draw(await saveGroup(x) ? '' : groupsClosed() ? 'The database does not allow it yet. Publish the new access rules in Firebase.' : 'It was not saved. Check the internet and try again.');
    $$('[data-id]', box).forEach((li) => { const { id } = li.dataset; $('input', li).onchange = (e) => { if (e.target.value.trim()) save({ id, name: e.target.value }); }; $('.btn', li).onclick = () => save({ id, off: !groups(true).find((g) => g.id === id).off }); });
    $('form', box).onsubmit = (e) => { e.preventDefault(); const name = e.target.elements.name.value.trim(); if (name) save({ name }); };
    $('[data-a=close]', box).onclick = () => box.close();
  };
  draw();
  box.onclose = () => { if (!groups().some((g) => g.id === group)) choose(groups()[0]?.id || ''); else head(); };
  box.showModal();
}

/** The AI helper opens over any page and knows the chosen topic. */
function ai(on) {
  const box = $('.ai-panel');
  if (box.hidden !== on) return;
  box.hidden = !on; $('.ai-open').hidden = on;
  if (!on) { box.off?.(); box.innerHTML = ''; return; }
  box.innerHTML = `<div class="ai-top row"><div class="grow"><b>AI helper</b><p class="small muted">${esc(topic.name)}${group ? `, ${esc(groupName(group))}` : ''}</p></div><button type="button" class="btn">Close</button></div><div class="ai-body"></div>`;
  $('.btn', box).onclick = () => ai(false);
  useClass((id) => groupOf(id) === group);
  box.off = chat($('.ai-body', box), topic, user, group);
  $('textarea', box)?.focus();
}

function tabs(host, all, mount) {
  let part = null;
  const draw = () => {
    if (!all[tab]) [tab] = Object.keys(all);
    part?.destroy?.();
    host.innerHTML = `<div class="tabs" role="tablist">${Object.entries(all).map(([id, name]) => `<button type="button" class="tab" role="tab" aria-selected="${id === tab}" data-t="${id}">${name}</button>`).join('')}</div><div class="out"></div>`;
    $$('[data-t]', host).forEach((b) => { b.onclick = () => { tab = b.dataset.t; draw(); }; });
    part = mount(tab, $('.out', host));
  };
  draw();
  return { destroy: () => part?.destroy?.() };
}
function tasks(host) { return tabs(host, { questions: 'Questions', homework: 'Homework', paper: 'Test on paper' }, (id, out) => ({ questions: bank, homework: homeworkPage, paper: paperPage }[id](out, topic, group))); }
function materials(host) {
  return tabs(host, { videos: 'Videos and links', pictures: 'Pictures with dots', ar: 'AR cards' }, (id, out) => (id === 'videos' ? mountMedia(out, { topic, edit: true }) : id === 'ar' ? cardsPage(out, topic) : pictures(out, topic)));
}
