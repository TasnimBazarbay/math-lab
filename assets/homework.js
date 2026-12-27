// Homework on the teacher page: questions of a topic for one group with a time to finish.
import { $, $$, esc } from './ui.js';
import { closed, now, remove, uid, watch, write } from './store.js';
import { dueText, homeworkOf } from './progress.js';
import { groupName, groups, watchGroups } from './groups.js';
import { answerText, isFind, questions, questionText } from '../solids/questions.js';
import { classOf, homeworkFor, RULES } from './students.js';
import { rich } from './maths.js';
import { heading, nothing } from './topic.js';

const NOBODY = 'Students appear here after they choose this group.';
const pad = (n) => String(n).padStart(2, '0');
/** A week from now at 20:00, in the form of <input type="datetime-local">. */
const inAWeek = () => { const d = new Date(now() + 7 * 864e5); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T20:00`; };

export function homeworkPage(host, topic, group) {
  const qs = questions(topic.id).filter((q) => q.on), offs = [];
  host.innerHTML = `<form class="card stack" novalidate>${heading('clock', 'lilac', 'New homework')}
      <div class="form2"><label class="field"><span>Name</span><input type="text" name="title" maxlength="80" value="${esc(topic.name.slice(0, 80))}"></label><label class="field"><span>Finish before</span><input type="datetime-local" name="due" value="${inAWeek()}"></label></div>
      <div class="form2"><label class="field"><span>For</span><select name="group">${group ? '' : '<option value="?">Choose a group</option>'}${groups().map((g) => `<option value="${esc(g.id)}" ${g.id === group ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}<option value="">All groups</option></select></label><label class="field"><span>Note for students (optional)</span><input type="text" name="note" maxlength="200"></label></div>
      <fieldset class="pick"><legend><b>Questions</b> <span class="muted chosen"></span></legend>${qs.map((q, i) => `<label class="opt"><input type="checkbox" value="${i}" ${i < 5 ? 'checked' : ''}><span class="grow">${isFind(q) ? '<span class="tag find">Find the mistake</span> ' : ''}${rich(questionText(q))} <span class="small muted">Answer: ${rich(answerText(q))}</span></span></label>`).join('') || '<p class="muted">This topic has no questions that are switched on.</p>'}</fieldset>
      <p class="error" role="alert"></p><div class="row"><button class="btn main">Give homework</button><p class="sent muted" role="status"></p></div></form><h2 class="gap">Homework of this group</h2><div class="given"></div>`;
  const f = $('form', host), picked = () => $$('input[type=checkbox]', f).filter((x) => x.checked).map((x) => qs[+x.value]), count = () => { $('.chosen', f).textContent = `${picked().length} chosen`; $('.error', f).textContent = $('.sent', f).textContent = ''; };
  const btn = $('.btn.main', f);
  let id = uid(), sending = false; // a repeated try saves the same homework, not a second one
  f.oninput = () => { count(); if (!sending) { btn.disabled = false; btn.textContent = 'Give homework'; } }; count();
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (sending) return;
    const due = +new Date(f.elements.due.value), all = picked(), title = f.elements.title.value.trim(), say = (t) => { $('.error', f).textContent = t; };
    if (!title) return say('Write a name.');
    if (f.elements.group.value === '?') return say('Choose a group.');
    if (!due || due < now()) return say('Choose a time in the future.');
    if (!all.length) return say('Choose at least one question.');
    if (closed('homework')) return say('The database does not allow homework yet. Publish the new access rules in Firebase.');
    const to = f.elements.group.value, sent = (t) => { $('.sent', f).textContent = t; };
    say(''); sending = true; btn.disabled = true; btn.textContent = 'Sending…'; sent('');
    const slow = setTimeout(() => sent('Still sending. Check the internet and keep this page open.'), 8000);
    const ok = await write({ [`homework/${id}`]: { id, title, topic: topic.id, topicName: topic.name, questions: all, due, at: now(), note: f.elements.note.value.trim(), ...(to && { group: to }) } });
    clearTimeout(slow); sending = false; sent('');
    if (!ok) { btn.disabled = false; btn.textContent = 'Try again'; return say('The homework was not given. Check the internet and try again.'); }
    id = uid(); btn.textContent = 'Given'; // the button works again after a change in the form
    sent(`Given to ${to ? groupName(to) : 'all groups'}.`);
    if (f.isConnected && (!to || to === group)) $('.given', host).scrollIntoView({ behavior: 'smooth' });
  };
  let open = '', sure = '';
  let calm = 0;
  const draw = () => {
    const box = $('.given', host), all = homeworkFor(group).reverse(), who = classOf(group);
    if (closed('homework') || closed('progress')) { box.innerHTML = RULES; return; }
    box.innerHTML = all.length ? `<div class="card qs">${all.map((h) => {
      const marks = who.map((s) => ({ s, m: homeworkOf(h, s) })), done = marks.filter((x) => x.m.end).length;
      return `<div class="qrow" data-id="${esc(h.id)}"><div class="grow"><p><b>${esc(h.title)}</b></p><p class="small muted">${esc(h.topicName)}, ${h.questions.length} questions. Before ${dueText(h.due)}</p></div><span class="tag ${done === who.length && done ? 'good' : ''}">${done} of ${who.length} finished</span><button type="button" class="btn" data-a="who" aria-expanded="${open === h.id}">${open === h.id ? 'Hide' : 'Who did it'}</button><button type="button" class="btn danger" data-a="del">${sure === h.id ? 'Delete for good?' : 'Delete'}</button></div>
        ${open === h.id ? `<div class="table">${who.length ? `<table><thead><tr><th>Student</th><th>Answered</th><th>Right at the first try</th><th>Right now</th><th>Finished</th></tr></thead><tbody>${marks.sort((a, b) => a.m.done - b.m.done).map(({ s, m }) => `<tr><td>${esc(s.name)}</td><td class="num">${m.done} of ${m.of}</td><td class="num">${m.first ?? (m.done ? '<span class="muted">Not known</span>' : 0)}</td><td class="num">${m.right}</td><td>${m.end ? `${dueText(m.end)}${m.t - m.end > 6e4 ? `<br><span class="small muted">Last answer ${dueText(m.t)}</span>` : ''} ${m.late ? '<span class="tag bad">Late</span>' : ''}` : `<span class="tag ${now() > h.due ? 'bad' : ''}">${m.done ? 'Not finished' : 'Not started'}</span>`}</td></tr>`).join('')}</tbody></table>` : `<p class="muted" style="padding:16px">${NOBODY}</p>`}</div>` : ''}`;
    }).join('')}</div>` : `<div class="card">${nothing('clock', 'pink', 'No homework yet. Give the first one above.')}</div>`;
    $$('.qrow', box).forEach((row) => {
      $('[data-a=who]', row).onclick = () => { open = open === row.dataset.id ? '' : row.dataset.id; draw(); };
      $('[data-a=del]', row).onclick = () => { const { id } = row.dataset; if (sure === id) { sure = ''; remove('homework', id); return; } sure = id; draw(); clearTimeout(calm); calm = setTimeout(() => { sure = ''; draw(); }, 5000); }; // the list may be drawn again between the two clicks
    });
  };
  offs.push(watch('homework', draw), watch('progress', draw), watchGroups(draw));
  draw();
  return { destroy: () => { clearTimeout(calm); offs.forEach((x) => x()); } };
}
