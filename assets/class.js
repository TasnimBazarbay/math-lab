// Two pages of the teacher: Homework and Class. Both read the progress of the students.
import { $, $$, esc, plain } from './ui.js';
import { closed, list, now, put, remove, uid, watch } from './store.js';
import { TEACHERS } from './config.js';
import { homeworkOf, dueText, LEVELS } from './progress.js';
import { answerText, isFind, questions, questionText } from '../solids/questions.js';
import { rich } from './maths.js';
import { allGroups, keyOf } from '../solids/topics.js';

const students = () => list('progress').filter((r) => r.name && !TEACHERS.includes(r.email)).sort((a, b) => a.name.localeCompare(b.name));
const RULES = '<div class="card"><p class="error">This page needs the new access rules. Publish the text of firebase-rules.json in Firebase: Realtime Database, Rules.</p></div>';
const NOBODY = 'Students appear here after they open Math Lab for the first time.';
const pad = (n) => String(n).padStart(2, '0');
/** The end of the day a week from now, in the form of <input type="datetime-local">. */
const inAWeek = () => { const d = new Date(now() + 7 * 864e5); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T20:00`; };

export function homeworkPage(host, topic) {
  const qs = questions(topic.id).filter((q) => q.on), offs = [];
  host.innerHTML = `<form class="card stack" novalidate><h2>New homework</h2><p class="muted">Topic: ${esc(topic.name)}. Another topic is at the top of the page.</p>
      <div class="form2"><label class="field"><span>Name</span><input type="text" name="title" maxlength="80" value="${esc(topic.name.slice(0, 80))}"></label><label class="field"><span>Finish before</span><input type="datetime-local" name="due" value="${inAWeek()}"></label></div>
      <label class="field"><span>Note for students (optional)</span><input type="text" name="note" maxlength="200"></label>
      <fieldset class="pick"><legend><b>Questions</b> <span class="muted chosen"></span></legend>${qs.map((q, i) => `<label class="opt"><input type="checkbox" value="${i}" ${i < 5 ? 'checked' : ''}><span class="grow">${isFind(q) ? '<span class="tag find">Find the mistake</span> ' : ''}${rich(questionText(q))} <span class="small muted">Answer: ${rich(answerText(q))}</span></span></label>`).join('') || '<p class="muted">This topic has no questions that are switched on.</p>'}</fieldset>
      <p class="error" role="alert"></p><p><button class="btn main">Give homework</button></p></form><h2 class="gap">Homework for the class</h2><div class="given"></div>`;
  const f = $('form', host), picked = () => $$('input[type=checkbox]', f).filter((x) => x.checked).map((x) => qs[+x.value]), count = () => { $('.chosen', f).textContent = `${picked().length} chosen`; $('.error', f).textContent = ''; };
  f.oninput = count; count();
  f.onsubmit = (e) => {
    e.preventDefault();
    const due = +new Date(f.elements.due.value), all = picked(), title = f.elements.title.value.trim(), say = (t) => { $('.error', f).textContent = t; };
    if (!title) return say('Write a name.');
    if (!due || due < now()) return say('Choose a time in the future.');
    if (!all.length) return say('Choose at least one question.');
    if (closed('homework')) return say('The database does not allow homework yet. Publish the new access rules in Firebase.');
    put('homework', { id: uid(), title, topic: topic.id, topicName: topic.name, questions: all, due, at: now(), note: f.elements.note.value.trim() });
    $('.given', host).scrollIntoView({ behavior: 'smooth' });
  };
  let open = '';
  const draw = () => {
    const box = $('.given', host), all = list('homework').filter((h) => h.questions?.length).sort((a, b) => b.at - a.at), who = students();
    if (closed('homework') || closed('progress')) { box.innerHTML = RULES; return; }
    box.innerHTML = all.length ? `<div class="card qs">${all.map((h) => {
      const marks = who.map((s) => ({ s, m: homeworkOf(h, s) })), done = marks.filter((x) => x.m.end).length;
      return `<div class="qrow" data-id="${h.id}"><div class="grow"><p><b>${esc(h.title)}</b></p><p class="small muted">${esc(h.topicName)}, ${h.questions.length} questions. Before ${dueText(h.due)}</p></div><span class="tag ${done === who.length && done ? 'good' : ''}">${done} of ${who.length} finished</span><button type="button" class="btn" data-a="who" aria-expanded="${open === h.id}">${open === h.id ? 'Hide' : 'Who did it'}</button><button type="button" class="btn danger" data-a="del">Delete</button></div>
        ${open === h.id ? `<div class="table">${who.length ? `<table><thead><tr><th>Student</th><th>Answered</th><th>Right</th><th>Finished</th></tr></thead><tbody>${marks.sort((a, b) => a.m.done - b.m.done).map(({ s, m }) => `<tr><td>${esc(s.name)}</td><td class="num">${m.done} of ${m.of}</td><td class="num">${m.right}</td><td>${m.end ? `${dueText(m.end)} ${m.late ? '<span class="tag bad">Late</span>' : ''}` : `<span class="tag ${now() > h.due ? 'bad' : ''}">${m.done ? 'Not finished' : 'Not started'}</span>`}</td></tr>`).join('')}</tbody></table>` : `<p class="muted" style="padding:16px">${NOBODY}</p>`}</div>` : ''}`;
    }).join('')}</div>` : '<div class="card"><p>No homework yet.</p></div>';
    $$('.qrow', box).forEach((row) => {
      $('[data-a=who]', row).onclick = () => { open = open === row.dataset.id ? '' : row.dataset.id; draw(); };
      $('[data-a=del]', row).onclick = (e) => { const b = e.target; if (b.dataset.sure) { remove('homework', row.dataset.id); return; } b.dataset.sure = 1; b.textContent = 'Delete for good?'; b.onblur = () => { delete b.dataset.sure; b.textContent = 'Delete'; }; };
    });
  };
  offs.push(watch('homework', draw), watch('progress', draw));
  draw();
  return () => offs.forEach((x) => x());
}

export function classTable(host) {
  let part = '', who = '';
  const groups = allGroups();
  host.innerHTML = `<div class="row"><label class="row"><span>Section</span><select><option value="">All sections</option>${groups.map(([name], i) => `<option value="${i}">${esc(name)}</option>`).join('')}</select></label><button type="button" class="btn">Download table</button></div><div class="key" aria-hidden="true">${LEVELS.map((n, l) => `<span class="h h${l}">${n}</span>`).join('')}</div><div class="out"></div>`;
  const cell = (s, t) => s.lv?.[keyOf(t.id)] || { l: 0, r: 0, n: 0 };
  /** Columns: the sections, or the topics of one section. */
  const columns = () => (part === '' ? groups.map(([name, all]) => ({ name: name.replace('Solids: ', ''), all })) : groups[+part][1].map((t) => ({ name: t.name, all: [t] })));
  /** The colour of a section follows its number of strong topics. */
  const level = (s, c) => { const all = c.all.map((t) => cell(s, t).l), strong = all.filter((l) => l >= 3).length / all.length; return part !== '' ? all[0] : !all.some(Boolean) ? 0 : all.every((l) => l === 4) ? 4 : strong >= 0.8 ? 3 : strong >= 0.5 ? 2 : 1; };
  const words = (s, c) => { if (part !== '') { const x = cell(s, c.all[0]); return x.l ? `${x.r} of ${x.n}` : 'Not yet'; } const n = c.all.filter((t) => cell(s, t).l >= 3).length, some = c.all.some((t) => cell(s, t).l); return some ? `${n} of ${c.all.length}` : 'Not yet'; };
  const draw = () => {
    const out = $('.out', host), all = students(), cols = columns();
    if (closed('progress')) { out.innerHTML = RULES; return; }
    if (!all.length) { out.innerHTML = `<div class="card"><p>${NOBODY}</p></div>`; return; }
    if (who && all.some((s) => s.id === who)) { one(out, all.find((s) => s.id === who)); return; }
    // the topic that most of the students who tried it do not know yet
    const topics = cols.flatMap((c) => c.all), hard = topics.map((t) => { const x = all.map((s) => cell(s, t).l).filter(Boolean); return { t, n: x.filter((l) => l < 2).length, of: x.length }; }).filter((x) => x.n).sort((a, b) => b.n / b.of - a.n / a.of || b.n - a.n)[0];
    const quiet = all.filter((s) => now() - (s.last?.t || 0) > 7 * 864e5);
    out.innerHTML = `<div class="kpis"><div class="card"><span class="muted">Students</span><b class="num">${all.length}</b></div><div class="card long"><span class="muted">Hardest topic</span><b>${hard ? `${esc(hard.t.name)} (${hard.n} of ${hard.of} students)` : 'None yet'}</b></div><div class="card long"><span class="muted">Not here for a week</span><b>${quiet.length ? esc(quiet.slice(0, 3).map((s) => s.name).join(', ')) + (quiet.length > 3 ? ` and ${quiet.length - 3} more` : '') : 'Nobody'}</b></div></div>
      <p class="small muted" style="margin-bottom:8px">${part === '' ? 'The numbers show how many topics are strong. Choose a section to see its topics.' : 'The numbers show how many questions are right.'} Press a name to see one student.</p>
      <div class="card table"><table class="heat"><thead><tr><th>Student</th>${cols.map((c) => `<th>${esc(c.name)}</th>`).join('')}</tr></thead><tbody>${all.map((s) => `<tr><td><button type="button" class="link" data-id="${esc(s.id)}">${esc(s.name)}</button></td>${cols.map((c) => { const l = level(s, c); return `<td><span class="h h${l}" title="${LEVELS[l]}">${words(s, c)}</span></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
    $$('[data-id]', out).forEach((b) => { b.onclick = () => { who = b.dataset.id; draw(); }; });
  };
  function one(out, s) {
    const seen = groups.map(([name, all]) => [name, all.filter((t) => cell(s, t).l)]).filter(([, x]) => x.length), hw = list('homework').filter((h) => h.questions?.length).sort((a, b) => b.at - a.at), test = s.start && Object.values(s.start.res || {}).filter((x) => x !== null);
    out.innerHTML = `<div class="card stack"><p><button type="button" class="link" data-a="back">Back to the class</button></p><h2>${esc(s.name)}</h2><p class="muted">${esc(s.email || '')}${s.last ? `. Last visit: ${dueText(s.last.t)}, ${esc(s.last.name)}` : ''}${test ? `. Starting test: ${test.filter(Boolean).length} of ${test.length}` : ''}</p>
      ${hw.length ? `<h3>Homework</h3><ul>${hw.map((h) => { const m = homeworkOf(h, s); return `<li>${esc(h.title)}: ${m.end ? `${m.right} of ${m.of} right${m.late ? ', late' : ''}` : m.done ? `${m.done} of ${m.of} answered` : 'not started'}</li>`; }).join('')}</ul>` : ''}
      ${seen.map(([name, x]) => `<h3>${esc(name)}</h3><div class="key">${x.map((t) => { const c = cell(s, t); return `<span class="h h${c.l}">${esc(t.name)}: ${LEVELS[c.l]}, ${c.r} of ${c.n}</span>`; }).join('')}</div>`).join('') || '<p>No answers yet.</p>'}</div>`;
    $('[data-a=back]', out).onclick = () => { who = ''; draw(); };
  }
  $('select', host).onchange = (e) => { part = e.target.value; who = ''; draw(); };
  $('.btn', host).onclick = () => {
    const cols = columns(), cellOf = (v) => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + [['Student', 'Email', ...cols.map((c) => plain(c.name))], ...students().map((s) => [s.name, s.email, ...cols.map((c) => `${LEVELS[level(s, c)]}, ${words(s, c)}`)])].map((r) => r.map(cellOf).join(',')).join('\r\n')], { type: 'text/csv' }));
    a.download = 'math-lab-class.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const offs = [watch('progress', draw), watch('homework', draw)];
  draw();
  return () => offs.forEach((x) => x());
}
