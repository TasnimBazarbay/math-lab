// The students of one group on the teacher page: the report, the answers and the page of one student.
import { $, $$, esc, icon, plain } from './ui.js';
import { closed, list, now, watch } from './store.js';
import { TEACHERS } from './config.js';
import { dueText, homeworkOf, LEVELS } from './progress.js';
import { groupName, groupOf, groups, moveStudent, studentsOf, watchGroups } from './groups.js';
import { allGroups, keyOf, topicOf } from '../solids/topics.js';
import { topicsOf, WEAK } from './know.js';
import { heading, ring } from './topic.js';
import { download } from './xlsx.js';

const WEEK = 7 * 864e5;
export const RULES = '<div class="card"><p class="error">This page needs the new access rules. Publish the text of firebase-rules.json in Firebase: Realtime Database, Rules.</p></div>';
const short = (s) => plain(s).replace(/\d+\.\d{5,}/g, (n) => String(+(+n).toFixed(4))); // 0.3333333333333333 → 0.3333
const nameOf = (a) => a.topicName || topicOf(a.topic).name;
const time = (t) => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const cell = (s, t) => s.lv?.[keyOf(t.id)] || { l: 0, r: 0, n: 0 };

/** Everybody who opened Math Lab, with the progress. `group` '' means: the group is not chosen yet. */
export function classOf(group) {
  const seen = new Map(list('progress').filter((r) => r.name && !TEACHERS.includes(r.email) && groupOf(r.id) === group).map((r) => [r.id, r]));
  if (group) studentsOf(group).forEach((s) => { if (!seen.has(s.id)) seen.set(s.id, s); });
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
}
export const homeworkFor = (group) => list('homework').filter((h) => h.questions?.length && (!h.group || h.group === group)).sort((a, b) => a.at - b.at);
/** Answers of a student. The site loads only the last 1500 answers of the college, so older questions come from the progress: their last result. */
function answersOf(s) {
  const own = list('answers').filter((a) => a.owner === s.id), known = new Set(own.map((a) => a.qid));
  return [...own, ...Object.entries(s.q || {}).filter(([id, e]) => e?.i && !known.has(id)).map(([id, e]) => ({ qid: id, topic: String(e.i), ok: Boolean(e.r), at: +e.t || 0, old: true }))];
}

/** Why a student may need help: short reasons, the most important first. */
function reasons(s, answers, tasks) {
  const out = [], weak = topicsOf(answers).filter((t) => t.p < WEAK).slice(0, 2);
  weak.forEach((t) => out.push(`${plain(t.name || topicOf(t.topic).name)}: many wrong answers${t.mistake?.[1] > 1 ? `, most often "${plain(t.mistake[0])}"` : ''}`));
  const missed = tasks.filter((h) => h.due < now() && !homeworkOf(h, s).end).length;
  if (missed) out.push(`${missed} ${missed === 1 ? 'homework is' : 'homeworks are'} not finished`);
  if (s.last && now() - s.last.t > WEEK) out.push('Was not here for a week');
  return out;
}

export function studentsPage(host, group, regroup) {
  let tab = 'report', who = '', only = '', offs = [];
  const people = () => classOf(group);
  const draw = () => {
    if (host.contains(document.activeElement) && document.activeElement.matches('select')) return; // a list that is open stays open
    if (closed('progress')) { host.innerHTML = RULES; return; }
    const all = people(), one = all.find((s) => s.id === who);
    if (one) { profile(one); return; }
    if (!all.length) { host.innerHTML = `<div class="card stack">${heading('people', 'sky', group ? 'Nobody is in this group yet' : 'Every student has a group')}<p class="muted">${group ? 'A student signs in with the college e-mail and chooses the group once. Then the name appears here by itself.' : 'New students choose the group when they open Math Lab for the first time.'}</p></div>`; return; }
    host.innerHTML = `<div class="tabs" role="tablist"><button type="button" class="tab" role="tab" aria-selected="${tab === 'report'}" data-t="report">Report</button><button type="button" class="tab" role="tab" aria-selected="${tab === 'answers'}" data-t="answers">Answers</button></div><div class="out"></div>`;
    $$('[data-t]', host).forEach((b) => { b.onclick = () => { tab = b.dataset.t; draw(); }; });
    (tab === 'report' ? report : answers)($('.out', host), all);
  };

  function report(out, all) {
    const tasks = homeworkFor(group), rows = all.map((s) => { const own = answersOf(s); return { s, own, why: reasons(s, own, tasks), learned: Object.values(s.lv || {}).filter((x) => x.l >= 3).length, right: own.length ? Math.round((own.filter((a) => a.ok).length / own.length) * 100) : null }; });
    const help = rows.filter((r) => r.why.length).sort((a, b) => b.why.length - a.why.length), active = all.filter((s) => s.last && now() - s.last.t < WEEK).length, answered = rows.flatMap((r) => r.own);
    // a topic is weak when many of the students who tried it do not know it yet
    const weak = Object.values(rows.flatMap((r) => topicsOf(r.own)).reduce((m, t) => { const x = (m[t.topic] ||= { ...t, of: 0, low: 0 }); x.of++; if (t.p < WEAK) x.low++; return m; }, Object.create(null))).filter((x) => x.low).sort((a, b) => b.low - a.low || b.low / b.of - a.low / a.of).slice(0, 4);
    out.innerHTML = `<div class="kpis"><div class="card"><span class="muted">Students</span><b class="num">${all.length}</b></div><div class="card"><span class="muted">Active this week</span><b class="num">${active}</b></div><div class="card"><span class="muted">Right answers</span><b class="num">${answered.length ? Math.round((answered.filter((a) => a.ok).length / answered.length) * 100) + '%' : 'None yet'}</b></div></div>
      <div class="two"><section class="card stack">${heading('heart', 'pink', 'Who needs help')}${help.length ? `<ul class="plain">${help.slice(0, 6).map((r) => `<li><button type="button" class="link" data-id="${esc(r.s.id)}">${esc(r.s.name)}</button><span class="small muted">${esc(r.why.slice(0, 2).join('. '))}</span></li>`).join('')}</ul>${help.length > 6 ? `<p class="small muted">And ${help.length - 6} more in the table.</p>` : ''}` : `<p class="muted">${answered.length ? 'Nobody right now.' : 'It appears after the first answers.'}</p>`}<p class="small muted">Math Lab counts it from the answers. It is a hint, not a mark.</p></section>
      <section class="card stack">${heading('target', 'lilac', 'Weak topics')}${weak.length ? `<ul class="plain">${weak.map((t) => `<li><b>${esc(plain(t.name || topicOf(t.topic).name))}</b><span class="small muted">${t.low} of ${t.of} students${t.mistake ? `. Mistake: ${esc(plain(t.mistake[0]))}` : ''}</span>${topicOf(t.topic).id === t.topic ? `<a class="btn" href="#tasks=${encodeURIComponent(t.topic)}">Give homework</a>` : ''}</li>`).join('')}</ul>` : '<p class="muted">No weak topics yet.</p>'}</section></div>
      <div class="row table-head">${heading('list', 'sky', 'Table for the journal')}<button type="button" class="btn" data-a="excel">Download for Excel</button></div>
      <div class="card table"><table class="students"><thead><tr><th>Student</th><th>Topics learned</th><th>Right answers</th><th>Homework</th><th>Last visit</th></tr></thead><tbody>${rows.map((r) => { const done = tasks.filter((h) => homeworkOf(h, r.s).end).length; return `<tr><td data-n="Student"><button type="button" class="link" data-id="${esc(r.s.id)}">${esc(r.s.name)}</button>${r.why.length ? ' <span class="tag bad">Needs help</span>' : ''}</td><td class="num" data-n="Topics learned">${r.learned}</td><td class="num" data-n="Right answers">${r.right === null ? 'None yet' : `${r.right}% of ${r.own.length}`}</td><td class="num" data-n="Homework">${tasks.length ? `${done} of ${tasks.length}` : 'None'}</td><td class="num" data-n="Last visit">${r.s.last ? time(r.s.last.t) : 'Not yet'}</td></tr>`; }).join('')}</tbody></table></div>`;
    $$('[data-id]', out).forEach((b) => { b.onclick = () => { who = b.dataset.id; draw(); }; });
    $('[data-a=excel]', out).onclick = () => excel(rows, tasks);
  }

  function excel(rows, tasks) {
    const parts = allGroups().filter(([, x]) => rows.some((r) => x.some((t) => cell(r.s, t).l))), learned = (s, x) => x.filter((t) => cell(s, t).l >= 3).length;
    download(`Math Lab ${groupName(group) || 'no group'}`, [
      ['Journal', [['Student', 'E-mail', 'Topics learned', 'Answers', 'Right, %', 'Starting test', ...tasks.map((h) => `Homework: ${h.title}`), ...parts.map(([n, x]) => `${plain(n)} (of ${x.length})`)],
        ...rows.map((r) => { const test = Object.values(r.s.start?.res || {}); return [r.s.name, r.s.email || '', r.learned, r.own.length, r.right ?? '', test.length ? `${test.filter(Boolean).length} of ${test.length}` : '', ...tasks.map((h) => { const m = homeworkOf(h, r.s); return m.done ? `${m.right} of ${m.of}${m.end ? (m.late ? ', late' : '') : ', not finished'}` : 'not started'; }), ...parts.map(([, x]) => learned(r.s, x))]; })]],
      ['Last answers', [['Student', 'Topic', 'Question', 'Answer', 'Right answer', 'Correct', 'Mistake', 'Time'], ...rows.flatMap((r) => r.own.filter((a) => !a.old)).sort((a, b) => b.at - a.at).map((a) => [a.name, plain(nameOf(a)), plain(a.text), short(a.given), short(a.right), a.ok ? 'yes' : 'no', plain(a.mistake), time(a.at)])]]
    ]);
  }

  function answers(out, all) {
    const ids = new Set(all.map((s) => s.id)), mine = list('answers').filter((a) => ids.has(a.owner)).sort((a, b) => b.at - a.at), topics = [...new Map(mine.map((a) => [a.topic, plain(nameOf(a))]))].sort((a, b) => a[1].localeCompare(b[1])), rows = mine.filter((a) => !only || a.topic === only);
    if (!mine.length) { out.innerHTML = '<div class="card"><p>No answers yet. They appear here when students answer questions.</p></div>'; return; }
    const count = Object.create(null);
    rows.forEach((a) => { if (!a.ok) { const m = plain(a.mistake) || 'Wrong'; count[m] = (count[m] || 0) + 1; } });
    const top = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 3);
    out.innerHTML = `<div class="row"><label class="row"><span>Topic</span><select><option value="">All topics</option>${topics.map(([id, n]) => `<option value="${esc(id)}" ${id === only ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>
      ${top.length ? `<p class="muted common">Most common mistakes: ${top.map(([n, x]) => `<b>${esc(n)}</b> (${x})`).join(', ')}</p>` : ''}${table(rows.slice(0, 200))}${rows.length > 200 ? `<p class="small muted">The last 200 of ${rows.length} answers. The others are in the Excel table of the report.</p>` : ''}`;
    $('select', out).onchange = (e) => { only = e.target.value; e.target.blur(); draw(); };
  }

  function profile(s) {
    const own = answersOf(s).sort((a, b) => b.at - a.at), tasks = homeworkFor(group), why = reasons(s, own, tasks), seen = allGroups().map(([name, x]) => [name, x.filter((t) => cell(s, t).l)]).filter(([, x]) => x.length), test = Object.values(s.start?.res || {});
    host.innerHTML = `<p><button type="button" class="link" data-a="back">Back to the group</button></p><div class="card stack"><div class="row"><div class="grow"><h2>${esc(s.name)}</h2><p class="muted">${esc(s.email || '')}</p></div><label class="row"><span>Group</span><select>${group ? '' : '<option value="">Not chosen</option>'}${groups().map((g) => `<option value="${g.id}" ${g.id === group ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></label></div>
        <p class="muted">${s.last ? `Last visit: ${dueText(s.last.t)}.` : 'Did not open a topic yet.'}${test.length ? ` Starting test: ${test.filter(Boolean).length} of ${test.length}.` : ''}</p>${why.length ? `<p class="notice"><b>Needs help.</b> ${esc(why.join('. '))}.</p>` : ''}<p class="error" role="alert"></p></div>
      <div class="two gap"><section class="card stack">${heading('book', 'sky', 'Topics')}${seen.map(([name, x]) => `<h3>${esc(name)}</h3><ul class="plain">${x.map((t) => { const c = cell(s, t); return `<li class="line"><span class="grow">${esc(t.name)}</span><span class="small muted num">${+c.r || 0} of ${+c.n || 0}</span>${ring(c)}<span class="sr">${LEVELS[c.l]}</span></li>`; }).join('')}</ul>`).join('') || '<p class="muted">No answers yet.</p>'}</section>
      <section class="card stack">${heading('clock', 'pink', 'Homework')}${tasks.length ? `<ul class="plain">${tasks.map((h) => { const m = homeworkOf(h, s); return `<li class="line"><span class="grow">${esc(h.title)}</span><span class="tag ${m.end ? 'good' : h.due < now() ? 'bad' : ''}">${m.end ? `${m.right} of ${m.of} right${m.late ? ', late' : ''}` : m.done ? `${m.done} of ${m.of} answered` : 'Not started'}</span></li>`; }).join('')}</ul>` : '<p class="muted">No homework for this group.</p>'}</section></div>
      ${own.some((a) => !a.old) ? `<h2 class="gap">Last answers</h2>${table(own.filter((a) => !a.old).slice(0, 30), true)}` : ''}`;
    $('[data-a=back]', host).onclick = () => { who = ''; draw(); };
    $('select', host).onchange = async (e) => {
      const to = e.target.value; e.target.blur();
      if (await moveStudent(s.id, to, s.name)) { who = ''; regroup(to); } else { e.target.value = group; $('.error', host).textContent = 'The group was not changed. Check the internet and try again.'; }
    };
  }

  /** `one`: all answers belong to one student, so the name is not repeated. */
  const table = (rows, one = false) => `<div class="card table"><table class="students"><thead><tr>${one ? '' : '<th>Student</th>'}<th>Topic</th><th>Question</th><th>Answer</th><th>Result</th><th>Time</th></tr></thead><tbody>${rows.map((a) => `<tr>${one ? '' : `<td data-n="Student">${esc(a.name)}</td>`}<td data-n="Topic">${esc(plain(nameOf(a)))}</td><td data-n="Question">${esc(plain(a.text))}</td><td class="num" data-n="Answer">${esc(short(a.given))}</td><td data-n="Result">${a.ok ? '<span class="tag good">Correct</span>' : `<span class="tag bad">${esc(plain(a.mistake) || 'Wrong')}</span>`}</td><td class="num" data-n="Time">${time(a.at)}</td></tr>`).join('')}</tbody></table></div>`;

  offs = [watch('progress', draw), watch('homework', draw), watch('answers', draw), watchGroups(draw)];
  draw();
  return { destroy: () => offs.forEach((f) => f()) };
}
