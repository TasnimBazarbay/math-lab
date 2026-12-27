// The students of one group on the teacher page: the report, the answers and the page of one student.
import { $, $$, esc, icon, plain } from './ui.js';
import { closed, list, now, watch } from './store.js';
import { TEACHERS } from './config.js';
import { dueText, goalOf, homeworkOf, LEVELS } from './progress.js';
import { groupName, groupOf, groups, moveStudent, studentsOf, watchGroups } from './groups.js';
import { allGroups, keyOf, topicOf } from '../solids/topics.js';
import { mistakesOf, topicsOf, WEAK } from './know.js';
import { back, face, heading, nothing, ring } from './topic.js';
import { download } from './xlsx.js';
import { worksList } from './vibe.js';

const WEEK = 7 * 864e5, ENOUGH = 5; // fewer answers say too little about a student
const kpi = (ic, tone, name, value) => `<div class="card kpi"><span class="sec-ic ${tone}">${icon(ic)}</span><span><span class="muted">${name}</span><b class="num">${value}</b></span></div>`;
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
  const out = [], weak = topicsOf(answers).filter((t) => t.p < WEAK && t.n >= ENOUGH).slice(0, 2);
  weak.forEach((t) => out.push(`${plain(t.name || topicOf(t.topic).name)}: many wrong answers${t.mistake?.[1] > 1 ? `, most often "${plain(t.mistake[0])}"` : ''}`));
  const missed = tasks.filter((h) => h.due < now() && !homeworkOf(h, s).end).length;
  if (missed) out.push(`${missed} ${missed === 1 ? 'homework is' : 'homeworks are'} not finished`);
  if (s.last && now() - s.last.t > WEEK) out.push('Was not here for a week');
  return out;
}

export function studentsPage(host, group, regroup, from = '') {
  let tab = from === 'works' ? 'works' : 'report', who = '', only = '', offs = [], works = null;
  const people = () => classOf(group);
  const draw = () => {
    if (host.contains(document.activeElement) && document.activeElement.matches('select')) return; // a list that is open stays open
    if (closed('progress')) { host.innerHTML = RULES; return; }
    if (works) { if (tab === 'works' && !who && works.host.isConnected) { works.draw(); return; } works.destroy(); works = null; } // a new answer must not draw the list of works again
    const all = people(), one = all.find((s) => s.id === who);
    if (one) { profile(one); return; }
    if (!all.length) { host.innerHTML = `<div class="card stack">${heading('people', 'sky', group ? 'Nobody is in this group yet' : 'Every student has a group')}<p class="muted">${group ? 'A student signs in with the college e-mail and chooses the group once. Then the name appears here by itself.' : 'New students choose the group when they open Math Lab for the first time.'}</p></div>`; return; }
    host.innerHTML = `<div class="tabs" role="tablist"><button type="button" class="tab" role="tab" aria-selected="${tab === 'report'}" data-t="report">Report</button><button type="button" class="tab" role="tab" aria-selected="${tab === 'answers'}" data-t="answers">Answers</button><button type="button" class="tab" role="tab" aria-selected="${tab === 'works'}" data-t="works">Vibe coding</button></div><div class="out"></div>`;
    $$('[data-t]', host).forEach((b) => { b.onclick = () => { tab = b.dataset.t; draw(); }; });
    if (tab === 'works') { const out = $('.out', host); works = { host: out, ...worksList(out, people) }; } else (tab === 'report' ? report : answers)($('.out', host), all);
  };

  function report(out, all) {
    const tasks = homeworkFor(group), rows = all.map((s) => { const own = answersOf(s); return { s, own, why: reasons(s, own, tasks), learned: Object.values(s.lv || {}).filter((x) => x.l >= 3).length, right: own.length ? Math.round((own.filter((a) => a.ok).length / own.length) * 100) : null }; });
    const help = rows.filter((r) => r.why.length).sort((a, b) => b.why.length - a.why.length), active = all.filter((s) => s.last && now() - s.last.t < WEEK).length, answered = rows.flatMap((r) => r.own);
    // a topic is weak when many of the students who tried it do not know it yet
    const weak = Object.values(rows.flatMap((r) => topicsOf(r.own).filter((t) => t.n >= ENOUGH)).reduce((m, t) => { const x = (m[t.topic] ||= { ...t, of: 0, low: 0 }); x.of++; if (t.p < WEAK) x.low++; return m; }, Object.create(null))).filter((x) => x.low).sort((a, b) => b.low - a.low || b.low / b.of - a.low / a.of).slice(0, 4).map((x) => ({ ...x, mistakes: mistakesOf(rows.map((r) => r.own), x.topic) }));
    out.innerHTML = `<div class="kpis">${kpi('people', 'sky', 'Students', all.length)}${kpi('clock', 'teal', 'Active this week', `${active} of ${all.length}`)}${kpi('target', 'lilac', 'Right answers', answered.length ? Math.round((answered.filter((a) => a.ok).length / answered.length) * 100) + '%' : 'None yet')}</div>
      <div class="two"><section class="card stack">${heading('heart', 'pink', 'Who needs help')}${help.length ? `<ul class="people">${help.slice(0, 6).map((r) => `<li><button type="button" data-id="${esc(r.s.id)}">${face(r.s.name)}<span class="grow"><b>${esc(r.s.name)}</b><span class="small muted">${esc(r.why.slice(0, 2).join('. '))}</span></span>${icon('next')}</button></li>`).join('')}</ul>${help.length > 6 ? `<p class="small muted">And ${help.length - 6} more in the table.</p>` : ''}` : nothing('heart', 'pink', answered.length ? 'Nobody right now.' : 'Names appear here after the first answers.')}<p class="small muted">Math Lab counts it from the answers. It is a hint, not a mark.</p></section>
      <section class="card stack">${heading('target', 'lilac', 'Weak topics')}${weak.length ? `<ul class="weak">${weak.map((t) => `<li><div class="row"><b class="grow">${esc(plain(t.name || topicOf(t.topic).name))}</b><span class="small muted num">${t.low} of ${t.of} students</span></div><div class="meter"><i style="width:${Math.round((t.low / t.of) * 100)}%"></i></div>${t.mistakes.length ? `<p class="small muted">Common mistakes</p><ul class="plain small">${t.mistakes.map(([m, k]) => `<li class="line"><span class="grow">${esc(plain(m))}</span><span class="muted num">${k} ${k === 1 ? 'student' : 'students'}</span></li>`).join('')}</ul>` : ''}${topicOf(t.topic).id === t.topic ? `<a class="btn" href="#tasks=${encodeURIComponent(t.topic)}">Give homework</a>` : ''}</li>`).join('')}</ul>` : nothing('target', 'lilac', 'No weak topics yet.')}</section></div>
      <div class="row table-head">${heading('list', 'sky', 'Table for the journal')}<button type="button" class="btn" data-a="excel">Download for Excel</button></div>
      <div class="card table"><table class="students open-rows"><thead><tr><th>Student</th><th>Topics learned</th><th>Right answers</th><th>Homework</th><th>Last visit</th></tr></thead><tbody>${rows.map((r) => { const done = tasks.filter((h) => homeworkOf(h, r.s).end).length; return `<tr><td data-n="Student"><span class="who-cell">${face(r.s.name)}<button type="button" class="who-name" data-id="${esc(r.s.id)}">${esc(r.s.name)}</button>${r.why.length ? '<span class="tag bad">Needs help</span>' : ''}</span></td><td class="num" data-n="Topics learned">${r.learned}</td><td class="num" data-n="Right answers">${r.right === null ? '<span class="muted">No answers</span>' : `<span class="share"><span class="meter"><i style="width:${r.right}%"></i></span>${r.right}%</span>`}</td><td class="num" data-n="Homework">${tasks.length ? `${done} of ${tasks.length}` : '<span class="muted">Not given</span>'}</td><td class="num" data-n="Last visit">${r.s.last ? time(r.s.last.t) : '<span class="muted">Not yet</span>'}</td></tr>`; }).join('')}</tbody></table></div>`;
    const show = (id) => { who = id; draw(); scrollTo(0, 0); };
    $$('[data-id]', out).forEach((b) => { b.onclick = () => show(b.dataset.id); });
    $$('.open-rows tbody tr', out).forEach((tr) => { tr.onclick = () => show($('[data-id]', tr).dataset.id); });
    $('[data-a=excel]', out).onclick = () => excel(rows, tasks);
  }

  function excel(rows, tasks) {
    const parts = allGroups().filter(([, x]) => rows.some((r) => x.some((t) => cell(r.s, t).l))), learned = (s, x) => x.filter((t) => cell(s, t).l >= 3).length;
    download(`Math Lab ${groupName(group) || 'no group'}`, [
      ['Journal', [['Student', 'E-mail', 'Topics learned', 'Answers', 'Right, %', 'Starting test', ...tasks.map((h) => `Homework: ${h.title}`), ...parts.map(([n, x]) => `${plain(n)} (of ${x.length})`)],
        ...rows.map((r) => { const test = Object.values(r.s.start?.res || {}); return [r.s.name, r.s.email || '', r.learned, r.own.length, r.right ?? '', test.length ? `${test.filter(Boolean).length} of ${test.length}` : '', ...tasks.map((h) => { const m = homeworkOf(h, r.s); return m.done ? `${m.right} of ${m.of}${m.first !== null && m.first !== m.right ? `, first try ${m.first}` : ''}${m.end ? (m.late ? ', late' : '') : ', not finished'}` : 'not started'; }), ...parts.map(([, x]) => learned(r.s, x))]; })]],
      ['Last answers', [['Student', 'Topic', 'Question', 'Answer', 'Right answer', 'Correct', 'Mistake', 'Time'], ...rows.flatMap((r) => r.own.filter((a) => !a.old)).sort((a, b) => b.at - a.at).map((a) => [a.name, plain(nameOf(a)), plain(a.text), short(a.given), short(a.right), a.ok ? 'yes' : 'no', plain(a.mistake), time(a.at)])]]
    ]);
  }

  function answers(out, all) {
    const ids = new Set(all.map((s) => s.id)), mine = list('answers').filter((a) => ids.has(a.owner)).sort((a, b) => b.at - a.at), topics = [...new Map(mine.map((a) => [a.topic, plain(nameOf(a))]))].sort((a, b) => a[1].localeCompare(b[1])), rows = mine.filter((a) => !only || a.topic === only);
    if (!mine.length) { out.innerHTML = `<div class="card">${nothing('text', 'sky', 'No answers yet. They appear here when students answer questions.')}</div>`; return; }
    const count = Object.create(null);
    rows.forEach((a) => { if (!a.ok) { const m = plain(a.mistake) || 'Wrong'; count[m] = (count[m] || 0) + 1; } });
    const top = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 3);
    out.innerHTML = `<div class="row"><label class="row"><span>Topic</span><select><option value="">All topics</option>${topics.map(([id, n]) => `<option value="${esc(id)}" ${id === only ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>
      ${top.length ? `<p class="muted common">Most common mistakes: ${top.map(([n, x]) => `<b>${esc(n)}</b> (${x})`).join(', ')}</p>` : ''}${table(rows.slice(0, 200))}${rows.length > 200 ? `<p class="small muted">The last 200 of ${rows.length} answers. The others are in the Excel table of the report.</p>` : ''}`;
    $('select', out).onchange = (e) => { only = e.target.value; e.target.blur(); draw(); };
  }

  function profile(s) {
    const own = answersOf(s).sort((a, b) => b.at - a.at), tasks = homeworkFor(group), why = reasons(s, own, tasks), seen = allGroups().map(([name, x]) => [name, x.filter((t) => cell(s, t).l)]).filter(([, x]) => x.length), test = Object.values(s.start?.res || {});
    host.innerHTML = `${back('Back to the group')}<div class="card stack"><div class="row profile">${face(s.name, true)}<div class="grow"><h2>${esc(s.name)}</h2><p class="muted">${esc(s.email || '')}</p></div><label class="row"><span>Group</span><select>${group ? '' : '<option value="">Not chosen</option>'}${groups().map((g) => `<option value="${esc(g.id)}" ${g.id === group ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></label></div>
        <p class="muted">${s.last ? `Last visit: ${dueText(s.last.t)}.` : 'Did not open a topic yet.'}${test.length ? ` Starting test: ${test.filter(Boolean).length} of ${test.length}.` : ''}</p>${why.length ? `<p class="notice"><b>Needs help.</b> ${esc(why.join('. '))}.</p>` : ''}<p class="error" role="alert"></p></div>
      <div class="two gap"><section class="card stack">${heading('book', 'sky', 'Topics')}${seen.map(([name, x]) => `<h3>${esc(name)}</h3><ul class="plain">${x.map((t) => { const c = cell(s, t); return `<li class="line"><span class="grow">${esc(t.name)}</span><span class="small muted num">${c.l >= 3 ? 'Learned' : `${Math.min(+c.r || 0, goalOf(+c.n || 0))} of ${goalOf(+c.n || 0)} right`}</span>${ring({ r: +c.r || 0, n: goalOf(+c.n || 0) })}<span class="sr">${LEVELS[c.l]}</span></li>`; }).join('')}</ul>`).join('') || nothing('book', 'sky', 'No answers yet.')}</section>
      <section class="card stack">${heading('clock', 'pink', 'Homework')}${tasks.length ? `<ul class="plain">${tasks.map((h) => { const m = homeworkOf(h, s); return `<li class="line"><span class="grow">${esc(h.title)}</span><span class="tag ${m.end ? 'good' : h.due < now() ? 'bad' : ''}">${m.end ? `${m.right} of ${m.of} right${m.first !== null && m.first !== m.right ? `, first try ${m.first}` : ''}${m.late ? ', late' : ''}` : m.done ? `${m.done} of ${m.of} answered` : 'Not started'}</span></li>`; }).join('')}</ul>` : nothing('list', 'sky', 'No homework for this group.')}</section></div>
      ${own.some((a) => !a.old) ? `<h2 class="gap">Last answers</h2>${table(own.filter((a) => !a.old).slice(0, 30), true)}` : ''}`;
    $('[data-a=back]', host).onclick = () => { who = ''; draw(); };
    $('select', host).onchange = async (e) => {
      const to = e.target.value; e.target.blur();
      if (await moveStudent(s.id, to, s.name)) { who = ''; regroup(to); } else { e.target.value = group; $('.error', host).textContent = 'The group was not changed. Check the internet and try again.'; }
    };
  }

  /** `one`: all answers belong to one student, so the name is not repeated. */
  const table = (rows, one = false) => `<div class="card table"><table class="students"><thead><tr>${one ? '' : '<th>Student</th>'}<th>Topic</th><th>Question</th><th>Answer</th><th>Result</th><th>Time</th></tr></thead><tbody>${rows.map((a) => `<tr>${one ? '' : `<td data-n="Student"><span class="who-cell">${face(a.name)}${esc(a.name)}</span></td>`}<td data-n="Topic">${esc(plain(nameOf(a)))}</td><td data-n="Question">${esc(plain(a.text))}</td><td class="num" data-n="Answer">${esc(short(a.given))}</td><td data-n="Result">${a.ok ? '<span class="tag good">Correct</span>' : `<span class="tag bad">${esc(/^Chose: /.test(a.mistake || '') ? 'Wrong' : plain(a.mistake) || 'Wrong')}</span>`}</td><td class="num" data-n="Time">${time(a.at)}</td></tr>`).join('')}</tbody></table></div>`;

  offs = [watch('progress', draw), watch('homework', draw), watch('answers', draw), watchGroups(draw)];
  draw();
  return { destroy: () => { offs.forEach((f) => f()); works?.destroy(); } };
}
