// On every page of a student: the choice of the group, once, and the blue line "a lesson is on".
import { $, esc, icon } from './ui.js';
import { chooseGroup, groupName, groups, myGroup, watchGroups } from './groups.js';
import { watchLesson } from './lesson-data.js';

export function mountLiveBar(after, root) {
  const bar = document.createElement('div');
  let group = '', off = null;
  bar.className = 'live-bar'; bar.hidden = true; bar.setAttribute('role', 'status');
  after.after(bar);
  const show = (l) => {
    bar.hidden = !l;
    if (l) bar.innerHTML = `${icon('live')}<span class="grow">The lesson is on: ${esc(l.title || 'your teacher is waiting')}</span><a class="btn" href="${root}lesson.html">Join</a>`;
  };
  const look = () => {
    const mine = myGroup();
    if (mine === '') askGroup(); else $('#group-choice')?.remove();
    if ((mine || '') === group) return;
    group = mine || ''; off?.(); off = null; show(null);
    if (group) off = watchLesson(group, show);
  };
  watchGroups(look);
  look();
}

/** The student chooses the group one time. Only the teacher can change it later. */
export function askGroup() {
  if ($('#group-choice')) return;
  const box = document.createElement('dialog');
  box.id = 'group-choice'; box.className = 'edit';
  box.innerHTML = `<form class="stack"><h2>What is your group?</h2><p class="muted">You choose it once. Then you see the lessons and the homework of your group.</p>
    <fieldset class="group-list"><legend class="sr">Group</legend>${groups().map((g) => `<label class="opt"><input type="radio" name="g" value="${esc(g.id)}"><span>${esc(g.name)}</span></label>`).join('')}</fieldset>
    <p class="error" role="alert"></p><p><button class="btn main" disabled>Save my group</button></p></form>`;
  document.body.append(box);
  const f = $('form', box), send = $('.btn', box);
  box.oncancel = (e) => e.preventDefault(); // without a group there is no homework and no lesson
  f.oninput = () => { send.disabled = false; send.textContent = `I study in ${groupName(f.elements.g.value)}`; };
  f.onsubmit = async (e) => {
    e.preventDefault(); send.disabled = true;
    if (await chooseGroup(f.elements.g.value)) box.remove(); else { send.disabled = false; $('.error', box).textContent = 'It was not saved. Check the internet and try again.'; }
  };
  box.showModal();
}
