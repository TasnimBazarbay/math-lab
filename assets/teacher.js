import { $, $$, esc, icon, plain, safeUrl, topbar } from './ui.js';
import { closed, list, now, put, remove, requireUser, uid, watch } from './store.js';
import { classTable, homeworkPage } from './class.js';
import { runGame } from './game.js';
import { answerText, fieldsOf, graphOf, isBuiltIn, kindOf, kindsOf, makeQuestion, materialsOf, optionsOf, parseAnswer, isFormula, parseNumber, questions, questionText, saveQuestion, sizeProblem, unitOf } from '../solids/questions.js';
import { activity, activityTitle, BACKGROUNDS, mountWall } from '../solids/board.js';
import { mountMedia } from '../solids/media.js';
import { showPicture } from '../solids/pictures.js';
import { allGroups, boardOf, startSizes, topicOf, variantOf, variantsOf } from '../solids/topics.js';
import { loadSections } from './sections.js';
import { compile } from './expr.js';
import { loadMaths, rich } from './maths.js';
import { chat } from './chat.js';

const user = requireUser('', 'teacher');
const PAGES = { live: ['Live lesson', 'live', live], questions: ['Questions', 'list', bank], homework: ['Homework', 'clock', (host) => stop.push(homeworkPage(host, topic))], class: ['Class', 'people', (host) => stop.push(classTable(host))], answers: ['Answers', 'chart', answers], materials: ['Materials', 'link', materials], ai: ['AI chat', 'spark', (host) => stop.push(chat(host, topic, user))] };
let stop = [], topic;
/** Questions of the sections have formulas between dollar signs. A list and a table show them as text. */
const said = (q) => plain(questionText(q)), right = (q) => plain(answerText(q));
const short = (s) => plain(s).replace(/\d+\.\d{5,}/g, (n) => String(+(+n).toFixed(4))); // 0.3333333333333333 → 0.3333

if (user) {
  topbar(user, '', 'Teacher page');
  $('#page').innerHTML = '<p class="muted">Loading the topics…</p>';
  // the topics of all sections and the formulas are loaded before the first page
  Promise.all([loadSections(), loadMaths()]).then(() => {
    topic = topicOf(sessionStorage.getItem('mathlab:topic'));
    addEventListener('hashchange', open);
    open();
  });
}

function open() {
  stop.forEach((f) => f()); stop = [];
  const id = PAGES[location.hash.slice(1)] ? location.hash.slice(1) : 'live';
  $('.side').innerHTML = Object.entries(PAGES).map(([p, [name, ic]]) => `<a href="#${p}" ${p === id ? 'aria-current="page"' : ''}>${icon(ic)}${name}</a>`).join('') + `<p>Student view</p><a href="${topic.section ? `sections/${topic.id.split('/')[0]}/index.html?t=${encodeURIComponent(topic.data.id)}#learn` : `solids/?t=${topic.id}`}">${esc(topic.name)}</a>`;
  const page = $('#page');
  page.innerHTML = `<div class="row page-head"><h1 class="grow">${PAGES[id][0]}</h1>${['answers', 'class'].includes(id) ? '' : `<label class="row"><span>Topic</span><select id="topic">${topicOptions(topic.id)}</select></label>`}</div><div class="body"></div>`;
  $('#topic')?.addEventListener('change', (e) => { topic = topicOf(e.target.value); sessionStorage.setItem('mathlab:topic', topic.id); open(); });
  PAGES[id][2]($('.body', page));
}
function topicOptions(id) { return allGroups().map(([part, all]) => `<optgroup label="${esc(part)}">${all.map((t) => `<option value="${t.id}" ${t.id === id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</optgroup>`).join(''); }

// ---------- live lesson ----------
const start = (data) => put('activity', { id: 'current', key: uid(), topic: topic.id, open: true, names: true, bg: 'blank', at: Date.now(), ...data });

function live(host) {
  const act = activity();
  if (act) return running(host, act);
  const qs = questions(topic.id), [task, bg] = boardOf(topic);
  host.innerHTML = `<div class="two">
    <form class="card stack" id="draw"><h2>Drawing board</h2><p class="muted">Everyone draws and writes at the same time and sees the whole class.</p>
      <label class="field"><span>Task</span><textarea maxlength="300">${esc(task)}</textarea></label>
      <label class="field"><span>Background</span><select>${Object.entries(BACKGROUNDS).map(([k, v]) => `<option value="${k}" ${k === bg ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="check"><input type="checkbox" checked> Show names on the boards</label>
      <p class="error" role="alert"></p><p><button class="btn main">Start board</button></p></form>
    <form class="card stack" id="ask"><h2>Live question</h2><p class="muted">Everyone gets the same question with ${topic.section ? 'its picture' : 'a 3D model'}. You see the answers as they come.</p>
      <label class="field"><span>Question</span><select><option value="">Create a new one</option>${qs.map((q) => `<option value="${q.id}">${esc(said(q))}</option>`).join('')}</select></label>
      <p class="preview"></p><div class="row"><button class="btn main">Send question</button><button type="button" class="btn" id="again">Create another</button></div></form>
    <form class="card stack" id="race"><h2>Team game</h2><p class="muted">Everyone answers alone. Right answers move the whole team. Show this page on the big screen.</p>
      <div class="form2"><label class="field"><span>Teams</span><select name="teams"><option>2</option><option>3</option><option>4</option></select></label><label class="field"><span>Questions</span><select name="count">${[5, 8, 10].map((n) => `<option>${n}</option>`).join('')}</select></label><label class="field"><span>Minutes</span><select name="minutes">${[5, 8, 10, 15].map((n) => `<option>${n}</option>`).join('')}</select></label></div>
      <p class="error" role="alert"></p><p><button class="btn main">Start game</button></p></form></div>`;
  $('#race').onsubmit = (e) => {
    e.preventDefault();
    const f = e.target.elements, count = +f.count.value, own = qs.filter((q) => q.on).sort(() => Math.random() - 0.5).slice(0, count), seen = new Set(own.map(questionText));
    // when the topic has fewer questions, new numbers are added
    for (let i = 0; own.length < count && i < 60 && (!topic.section || topic.canMake); i++) { const q = makeQuestion(topic.id); if (!seen.has(questionText(q))) { seen.add(questionText(q)); own.push(q); } }
    if (!own.length) { $('#race .error').textContent = 'This topic has no questions that are switched on.'; return; }
    start({ kind: 'game', teams: +f.teams.value, questions: own, ends: now() + f.minutes.value * 6e4, text: `Team game: ${topic.name}` });
    open();
  };
  $('#draw').onsubmit = (e) => {
    e.preventDefault();
    const prompt = $('#draw textarea').value.trim();
    if (!prompt) { $('#draw .error').textContent = 'Write a task first.'; return; }
    start({ kind: 'board', prompt, bg: $('#draw select').value, names: $('#draw input').checked });
    open();
  };
  let q = null;
  const choose = () => { const id = $('#ask select').value; q = id ? qs.find((x) => x.id === id) : makeQuestion(topic.id); $('.preview').innerHTML = `${rich(questionText(q))}<br><span class="muted">Answer: ${rich(answerText(q))}</span>`; $('#again').hidden = Boolean(id); };
  $('#ask select').onchange = choose;
  $('#again').onclick = choose;
  $('#ask').onsubmit = (e) => { e.preventDefault(); start({ kind: 'question', question: q, text: said(q) }); open(); };
  choose();
}

function running(host, act) {
  host.innerHTML = `<div class="card row"><span class="tag good">Live</span><p class="grow quiz-q">${esc(activityTitle(act))}</p>${act.kind === 'board' ? `<button type="button" class="btn" id="names" aria-pressed="${act.names}">Show names</button>` : ''}<button type="button" class="btn danger" id="end">End task</button></div><div class="out"></div>`;
  $('#end').onclick = () => { put('activity', { ...act, open: false }); open(); };
  const out = $('.out', host);
  if (act.kind === 'board') {
    $('#names').onclick = () => { put('activity', { ...act, names: !act.names }); open(); };
    const wall = mountWall(out, act, user);
    stop.push(() => wall.destroy());
    return;
  }
  if (act.kind === 'game') { const g = runGame(out, act, { end: () => put('activity', { ...act, open: false }), again: open }); stop.push(() => g.destroy()); $('#end').onclick = () => put('activity', { ...act, open: false }); return; }
  const draw = () => {
    const all = list('answers').filter((a) => a.live === act.key).sort((a, b) => a.at - b.at);
    const last = [...new Map(all.map((a) => [a.email, a])).values()];
    out.innerHTML = `<div class="kpis"><div class="card"><span class="muted">Students answered</span><b class="num">${last.length}</b></div><div class="card"><span class="muted">Correct now</span><b class="num">${last.filter((a) => a.ok).length}</b></div><div class="card"><span class="muted">Right answer</span><b class="num">${esc(right(act.question))}</b></div></div>${table(last, 'Answers appear here as students send them.')}`;
  };
  stop.push(watch('answers', draw));
  draw();
}

// ---------- questions ----------
function bank(host) {
  const draw = () => {
    if ($('dialog[open]', host)) return; // do not close the editor under the teacher's hands
    const qs = questions(topic.id);
    host.innerHTML = `<div class="row" style="margin-bottom:16px"><button type="button" class="btn main" data-a="add">Add question</button>${topic.section && !topic.canMake ? '' : '<button type="button" class="btn" data-a="make">Create 5 for me</button>'}</div>
      <div class="card qs">${qs.map((q) => `<div class="qrow ${q.on ? '' : 'off'}" data-id="${q.id}"><div class="grow"><p>${rich(questionText(q))}</p><p class="small muted">${esc(kindOf(q).name)}. Answer: ${rich(answerText(q))}</p></div>
        <label class="check"><input type="checkbox" ${q.on ? 'checked' : ''}> On</label><div class="row">${q.kind === 'find' ? '' : '<button type="button" class="btn" data-a="edit">Edit</button>'}<button type="button" class="btn danger" data-a="del">Delete</button></div></div>`).join('') || '<p style="padding:20px">No questions yet. Add one or let Math Lab create five.</p>'}</div>
      <dialog class="edit"></dialog>`;
    $('[data-a=add]', host).onclick = () => editor($('dialog', host), null, draw);
    if ($('[data-a=make]', host)) $('[data-a=make]', host).onclick = () => { for (let i = 0; i < 5; i++) saveQuestion({ ...makeQuestion(topic.id), at: Date.now() + i }); draw(); };
    $$('.qrow', host).forEach((row) => {
      const q = qs.find((x) => x.id === row.dataset.id);
      $('input', row).onchange = (e) => { saveQuestion({ ...q, on: e.target.checked }); draw(); };
      if ($('[data-a=edit]', row)) $('[data-a=edit]', row).onclick = () => editor($('dialog', host), q, draw);
      $('[data-a=del]', row).onclick = (e) => {
        // the first click asks, the second deletes
        const b = e.target;
        if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Delete for good?'; b.onblur = () => { delete b.dataset.sure; b.textContent = 'Delete'; }; return; }
        // a built-in question is only marked, otherwise it would come back
        if (isBuiltIn(q)) saveQuestion({ ...q, deleted: true }); else remove('questions', q.id);
        draw();
      };
    });
  };
  draw();
  stop.push(watch('questions', draw));
}

function editor(dialog, old, done) {
  if (topic.section) return sectionEditor(dialog, old, done);
  const q = old || makeQuestion(topic.id, Object.keys(topic.kinds)[0]);
  const models = variantsOf(topic);
  dialog.innerHTML = `<form class="stack" novalidate><h2>${old ? 'Edit question' : 'New question'}</h2>
    <label class="field"><span>Type</span><select name="kind">${Object.entries(kindsOf(topic)).map(([k, v]) => `<option value="${k}" ${k === q.kind ? 'selected' : ''}>${v.name}</option>`).join('')}</select></label>
    <div class="own stack"><label class="field"><span>Question</span><textarea name="text" maxlength="400">${esc(q.text || '')}</textarea></label>
      <div class="form2"><label class="field"><span>Right answer</span><input type="text" inputmode="decimal" name="answer" value="${esc(q.answer ?? '')}"></label><label class="field"><span>Unit</span><input type="text" name="unit" maxlength="12" value="${esc(q.unit || '')}" placeholder="cm"></label></div>
      <label class="field"><span>Explanation after a wrong answer</span><textarea name="hint" maxlength="300">${esc(q.hint || '')}</textarea></label>
      <label class="check"><input type="checkbox" name="unfoldOnMistake" ${q.unfoldOnMistake ? 'checked' : ''}> Unfold the model during the explanation</label>
      ${models.length > 1 ? `<label class="field"><span>3D model</span><select name="model">${models.map((m) => `<option value="${m.type}" ${m.type === q.model ? 'selected' : ''}>${m.name}</option>`).join('')}</select></label>` : ''}</div>
    <div class="form2 sizes"></div>
    ${q.story ? '<label class="check"><input type="checkbox" name="story" checked> Keep the story</label>' : ''}
    <p class="muted preview"></p><p class="error" role="alert"></p>
    <div class="row"><button class="btn main">Save question</button><button type="button" class="btn" data-a="close">Cancel</button></div></form>`;
  const f = $('form', dialog);
  let shown = '';
  const model = () => (f.model ? f.model.value : topic.type);
  function sizeFields() {
    const kind = f.kind.value, key = kind === 'custom' ? kind + model() : kind;
    if (key === shown) return;
    shown = key;
    const from = kind === q.kind ? q.v : kind === 'custom' ? startSizes(variantOf(topic, model())) : topic.kinds[kind].sizes[0];
    f.dataset.v = JSON.stringify(from);
    $('.sizes', f).innerHTML = fieldsOf(topic, kind, model()).map((p) => (p.options
      ? `<label class="field"><span>${p.label}</span><select data-k="${p.k}">${p.options.map(([id, name]) => `<option value="${id}" ${String(from[p.k]) === String(id) ? 'selected' : ''}>${name}</option>`).join('')}</select></label>`
      : `<label class="field"><span>${p.label}</span><input type="number" step="any" min="0" data-k="${p.k}" value="${from[p.k]}"></label>`)).join('');
  }
  const read = () => {
    const kind = f.kind.value, v = JSON.parse(f.dataset.v);
    $$('[data-k]', f).forEach((el) => { v[el.dataset.k] = el.tagName === 'SELECT' && Number.isNaN(+el.value) ? el.value : +el.value; });
    const n = { id: q.id, topic: topic.id, on: q.on, at: q.at, kind, v };
    if (kind === 'custom') {
      Object.assign(n, { text: f.text.value.trim(), answer: parseAnswer(f.answer.value), unit: f.unit.value.trim(), hint: f.hint.value.trim(), unfoldOnMistake: f.unfoldOnMistake.checked, model: model() });
      if (!n.text) return { error: 'Write the question.' };
      if (n.answer === null) return { error: 'The right answer must be a number.' };
    } else if (f.story?.checked && kind === q.kind && JSON.stringify(v) === JSON.stringify(q.v)) n.story = q.story; // new numbers need a new story
    const error = sizeProblem(n);
    return error ? { error } : { q: n };
  };
  const sync = () => {
    $('.own', f).hidden = f.kind.value !== 'custom';
    sizeFields();
    const res = read();
    $('.error', f).textContent = '';
    $('.preview', f).textContent = res.q && res.q.kind !== 'custom' ? `${questionText(res.q)} Answer: ${answerText(res.q)}` : '';
  };
  f.oninput = sync;
  f.onsubmit = (e) => { e.preventDefault(); const res = read(); if (res.error) { $('.error', f).textContent = res.error; return; } dialog.close(); saveQuestion(res.q); done(); };
  $('[data-a=close]', f).onclick = () => { dialog.close(); done(); };
  sync();
  dialog.showModal();
}

/** The editor for the topics of the other pairs: own words with formulas and a graph, or a ready type with other numbers. */
function sectionEditor(dialog, old, done) {
  const types = Object.entries(topic.kinds).filter(([, k]) => k.vars), q = old || makeQuestion(topic.id), made = Boolean(topic.kinds[q.kind]?.vars), kind = made ? q.kind : 'custom';
  const own = made ? {} : { text: questionText(q), answer: kindOf(q).answer(q.v, q), options: optionsOf(q) || [], unit: unitOf(q), hint: kindOf(q).look(q.v, q).map((s) => s.say).join('\n'), fn: q.fn || '' };
  const picture = !made && q.n !== undefined;
  dialog.innerHTML = `<form class="stack" novalidate><h2>${old ? 'Edit question' : 'New question'}</h2>
    <label class="field"><span>Type</span><select name="kind">${types.map(([k, v]) => `<option value="${k}" ${k === kind ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}<option value="custom" ${kind === 'custom' ? 'selected' : ''}>My own question</option></select></label>
    <div class="own stack"><label class="field"><span>Question</span><textarea name="text" maxlength="600" rows="3">${esc(own.text || '')}</textarea><small class="muted">Write a formula between dollar signs: $x^2$, $\\frac{1}{2}$, $\\sqrt{x}$.</small></label>
      <label class="field"><span>Choices, one on each line (empty when the answer is a number)</span><textarea name="options" maxlength="600" rows="2">${esc((own.options || []).join('\n'))}</textarea></label>
      <div class="form2"><label class="field" data-n><span>Right answer</span><input type="text" name="answer" value="${esc(own.options?.length ? '' : own.answer ?? '')}"></label><label class="field" data-o><span>Right choice</span><select name="pick"></select></label><label class="field"><span>Unit</span><input type="text" name="unit" maxlength="12" value="${esc(own.unit || '')}"></label></div>
      <label class="field"><span>Explanation after a wrong answer, one step on each line</span><textarea name="hint" maxlength="1500" rows="4">${esc(own.hint || '')}</textarea></label>
      ${picture ? `<label class="check"><input type="checkbox" name="keep" ${q.bare || q.fn ? '' : 'checked'}> Keep the picture of this question</label>` : ''}
      <label class="field" data-g><span>Graph (optional)</span><input type="text" name="fn" maxlength="120" value="${esc(own.fn || '')}" placeholder="x^2 - 4x; 2x + 1"><small class="muted">Up to three functions with ; between them. You can use sin(x), ln(x), exp(x), sqrt(x).</small></label></div>
    <div class="form2 sizes"></div><div class="preview muted"></div><p class="error" role="alert"></p>
    <div class="row"><button class="btn main">Save question</button><button type="button" class="btn" data-a="close">Cancel</button></div></form>`;
  const f = $('form', dialog), choices = () => f.elements.options.value.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 6);
  let shown = '', right0 = own.options?.length ? own.answer : 0;
  function numbers() {
    if (f.kind.value === shown) return;
    shown = f.kind.value;
    if (shown === 'custom') { $('.sizes', f).innerHTML = ''; return; }
    const v = shown === q.kind ? q.v : makeQuestion(topic.id, shown).v;
    $('.sizes', f).innerHTML = Object.keys(topic.kinds[shown].vars).map((k, i) => `<label class="field"><span>Number ${i + 1}</span><input type="number" step="any" data-k="${k}" value="${v[k]}"></label>`).join('');
  }
  const read = () => {
    const base = { id: q.id, topic: topic.id, on: q.on, at: q.at };
    if (f.kind.value !== 'custom') {
      const k = topic.kinds[f.kind.value], v = Object.fromEntries($$('[data-k]', f).map((el) => [el.dataset.k, el.value === '' ? NaN : +el.value])), n = { ...base, kind: f.kind.value, v };
      if (Object.values(v).some((x) => !Number.isFinite(x))) return { error: 'Write all numbers.' };
      if (!Number.isFinite(k.answer(v)) || (k.rule && !compile(k.rule)(v))) return { error: 'These numbers do not work together. Change one of them.' };
      return { q: n };
    }
    const options = choices(), n = { ...base, kind: 'custom', v: {}, text: f.text.value.trim(), unit: f.unit.value.trim(), hint: f.hint.value.trim(), ...(q.n !== undefined && { n: q.n }) };
    if (!n.text) return { error: 'Write the question.' };
    if (options.length === 1) return { error: 'Write at least two choices.' };
    if (options.length) Object.assign(n, { options, answer: +f.pick.value }); else n.answer = parseNumber(f.answer.value, n.unit) ?? (isFormula(f.answer.value) ? f.answer.value.trim() : null);
    if (n.answer === null) return { error: 'The right answer must be a number or a formula, for example 2.5, 1/2 or 3x^2.' };
    if (f.keep && !f.keep.checked) n.bare = true;
    if (!f.keep?.checked && f.fn.value.trim()) { try { graphOf(f.fn.value); n.fn = f.fn.value.trim(); } catch { return { error: 'Check the graph. Write it like this: x^2 - 4x' }; } }
    return { q: n };
  };
  const sync = () => {
    const mine = f.kind.value === 'custom', all = choices();
    $('.own', f).hidden = !mine; numbers();
    $('[data-n]', f).hidden = all.length > 0; $('[data-o]', f).hidden = !all.length; $('[data-g]', f).hidden = Boolean(f.keep?.checked);
    if (f.pick.options.length) right0 = Math.max(0, f.pick.selectedIndex);
    f.pick.innerHTML = all.map((o, i) => `<option value="${i}" ${i === right0 ? 'selected' : ''}>${i + 1}. ${esc(plain(o))}</option>`).join('');
    const res = read();
    $('.error', f).textContent = '';
    $('.preview', f).innerHTML = res.q ? `<p>${rich(questionText(res.q))}</p><p>Answer: ${rich(answerText(res.q))}</p>` : '';
  };
  f.oninput = sync;
  f.onsubmit = (e) => { e.preventDefault(); const res = read(); if (res.error) { $('.error', f).textContent = res.error; return; } dialog.close(); saveQuestion(res.q); done(); };
  $('[data-a=close]', f).onclick = () => { dialog.close(); done(); };
  sync();
  dialog.showModal();
}

// ---------- answers ----------
function table(rows, empty) {
  if (!rows.length) return `<div class="card"><p>${empty}</p></div>`;
  return `<div class="card table"><table><thead><tr><th>Student</th><th>Topic</th><th>Question</th><th>Answer</th><th>Result</th><th>Time</th></tr></thead><tbody>${rows.map((a) => `<tr><td>${esc(a.name)}</td><td>${esc((a.topicName || topicOf(a.topic).name))}</td><td>${esc(plain(a.text))}</td><td class="num">${esc(short(a.given))}</td><td>${a.ok ? '<span class="tag good">Correct</span>' : `<span class="tag bad">${esc(plain(a.mistake) || 'Wrong')}</span>`}</td><td class="num">${new Date(a.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td></tr>`).join('')}</tbody></table></div>`;
}
/** [['Forgot the bases', 4], …] most common first. */
function mistakes(rows) {
  const count = {};
  rows.forEach((a) => { if (a.ok) return; const name = plain(a.mistake) || 'Wrong'; count[name] = (count[name] || 0) + 1; });
  return Object.entries(count).sort((a, b) => b[1] - a[1]);
}

/** Answers that are not from a topic of the list, for example the final test of a section. */
function sectionOptions(only) {
  const groups = {};
  list('answers').forEach((a) => { if (a.topicName && topicOf(a.topic).id !== a.topic) { const [, part, name] = /^(.+?)(?:: | · )(.+)$/.exec(a.topicName) || [0, 'Other', a.topicName]; (groups[part] ||= {})[a.topic] = name; } });
  return Object.entries(groups).map(([part, all]) => `<optgroup label="${esc(part)}">${Object.entries(all).map(([id, name]) => `<option value="${esc(id)}" ${id === only ? 'selected' : ''}>${esc(name)}</option>`).join('')}</optgroup>`).join('');
}

function answers(host) {
  let only = '', seen = '';
  host.innerHTML = `<div class="row" style="margin-bottom:14px"><label class="row"><span>Topic</span><select><option value="">All topics</option>${topicOptions('')}</select></label><button type="button" class="btn">Download table</button></div><div class="out"></div>`;
  const rows = () => list('answers').filter((a) => !only || a.topic === only).sort((a, b) => b.at - a.at);
  const draw = () => {
    const all = rows(), ok = all.filter((a) => a.ok).length, top = mistakes(all)[0];
    $('button', host).hidden = !all.length;
    const other = sectionOptions(only);
    if (other !== seen) { seen = other; $('select', host).innerHTML = `<option value="">All topics</option>${topicOptions(only)}${other}`; }
    $('.out', host).innerHTML = `<div class="kpis"><div class="card"><span class="muted">Answers</span><b class="num">${all.length}</b></div><div class="card"><span class="muted">Correct</span><b class="num">${all.length ? Math.round((ok / all.length) * 100) + '%' : 'None yet'}</b></div><div class="card long"><span class="muted">Most common mistake</span><b>${top ? `${esc(top[0])} (${top[1]})` : 'None yet'}</b></div></div>
      ${table(all, 'No answers yet. They appear here when students use Practice or a live question.')}`;
  };
  $('select', host).onchange = (e) => { only = e.target.value; draw(); };
  $('button', host).onclick = () => csv(rows());
  stop.push(watch('answers', draw));
  draw();
}

function csv(rows) {
  // a leading apostrophe stops Excel from running a cell as a formula
  const cell = (v) => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const text = [['Student', 'Email', 'Topic', 'Question', 'Answer', 'Right answer', 'Correct', 'Mistake', 'Time'], ...rows.map((a) => [a.name, a.email, (a.topicName || topicOf(a.topic).name), plain(a.text), short(a.given), short(a.right), a.ok ? 'yes' : 'no', plain(a.mistake), new Date(a.at).toISOString()])].map((r) => r.map(cell).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv' }));
  a.download = 'math-lab-answers.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- materials ----------
function materials(host) {
  const m = materialsOf(topic.id);
  const field = (name, label, about) => `<label class="field"><span>${label}</span><input type="url" name="${name}" value="${esc(m[name] || '')}" placeholder="https://"><small class="muted">${about}</small></label>`;
  host.innerHTML = `<div class="vids"></div>
    <h2 class="gap">Pictures with dots</h2><div class="pics"></div>
    <h2 class="gap">Curipod and Web-AR.Studio</h2><form class="card stack" id="tool-links" novalidate><p class="muted">Students open them in this topic, in Tools.</p><div class="two">${field('curipod', 'Curipod lesson', 'Without a link students enter the PIN from you.')}${field('webar', 'Web-AR.Studio project', 'Without a link students see the studio itself.')}</div>
      <p class="error" role="alert"></p><p><button class="btn main">Save links</button> <span class="saved" role="status"></span></p></form>`;
  const vids = mountMedia($('.vids', host), { topic, edit: true });
  stop.push(() => vids.destroy());
  const f = $('#tool-links', host);
  f.oninput = () => { $('.error', f).textContent = ''; $('.saved', f).textContent = ''; };
  f.onsubmit = (e) => {
    e.preventDefault();
    const next = {};
    for (const el of $$('input', f)) {
      next[el.name] = el.value.trim();
      if (next[el.name] && !safeUrl(next[el.name])) { $('.error', f).textContent = `Check the link in "${el.previousElementSibling.textContent}".`; el.focus(); return; }
    }
    put('materials', { ...materialsOf(topic.id), ...next }); // the videos stay as they are
    $('.saved', f).textContent = 'Saved';
  };
  pictures($('.pics', host));
}

function pictures(host) {
  const mine = () => list('pictures').filter((p) => p.topic === topic.id).sort((a, b) => b.at - a.at);
  function all() {
    host.innerHTML = `<div class="card stack"><p class="muted">Upload a photo or a drawing and put dots on it. Students tap a dot and read your text.</p><p><label class="btn">Upload a picture<input type="file" accept="image/*" hidden></label></p><p class="error" role="alert"></p>
      ${mine().map((p) => `<div class="qrow" data-id="${p.id}"><p class="grow">${esc(p.title)} <span class="muted">${p.dots.length} ${p.dots.length === 1 ? 'dot' : 'dots'}</span></p><div class="row"><button type="button" class="btn" data-a="edit">Edit</button><button type="button" class="btn danger" data-a="del">Delete</button></div></div>`).join('')}</div>`;
    $('input[type=file]', host).onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try { edit({ id: uid(), topic: topic.id, title: file.name.replace(/\.\w+$/, '').slice(0, 60), src: await shrink(file), dots: [], at: Date.now() }); } catch { $('.error', host).textContent = 'This file is not a picture. Use JPG or PNG.'; }
    };
    $$('.qrow', host).forEach((row) => {
      const p = mine().find((x) => x.id === row.dataset.id);
      $('[data-a=edit]', row).onclick = () => edit(structuredClone(p));
      $('[data-a=del]', row).onclick = (e) => { const b = e.target; if (b.dataset.sure) { remove('pictures', p.id); all(); } else { b.dataset.sure = 1; b.textContent = 'Delete for good?'; b.onblur = () => { delete b.dataset.sure; b.textContent = 'Delete'; }; } };
    });
  }
  function edit(p) {
    host.innerHTML = `<div class="card stack"><label class="field"><span>Title</span><input type="text" maxlength="60" id="pic-title" value="${esc(p.title)}"></label><p class="muted">Click the picture to add a dot.</p><div class="spot"></div><div class="dot-list stack"></div><div class="row"><button type="button" class="btn main" data-a="save">Save picture</button><button type="button" class="btn" data-a="cancel">Cancel</button></div></div>`;
    const draw = () => {
      showPicture($('.spot', host), p);
      $('.dots', host).onclick = (e) => {
        if (e.target.closest('.dot') || p.dots.length >= 20) return;
        const b = e.currentTarget.getBoundingClientRect();
        p.dots.push([+(((e.clientX - b.left) / b.width) * 100).toFixed(1), +(((e.clientY - b.top) / b.height) * 100).toFixed(1), '', '', '']);
        draw();
        $(`[data-d="${p.dots.length - 1}"][data-f="2"]`, host).focus();
      };
      $('.dot-list', host).innerHTML = p.dots.map((d, i) => `<div class="dot-row"><b class="num">${i + 1}</b><input type="text" maxlength="60" placeholder="Name" aria-label="Name of dot ${i + 1}" data-d="${i}" data-f="2" value="${esc(d[2])}"><input type="text" maxlength="300" placeholder="Explanation" aria-label="Explanation of dot ${i + 1}" data-d="${i}" data-f="3" value="${esc(d[3])}"><input type="url" placeholder="Link (optional)" aria-label="Link of dot ${i + 1}" data-d="${i}" data-f="4" value="${esc(d[4])}"><button type="button" class="btn danger" data-del="${i}">Remove</button></div>`).join('');
      $$('[data-d]', host).forEach((el) => { el.oninput = () => { p.dots[+el.dataset.d][+el.dataset.f] = el.value; }; });
      $$('[data-del]', host).forEach((b) => { b.onclick = () => { p.dots.splice(+b.dataset.del, 1); draw(); }; });
    };
    $('[data-a=save]', host).onclick = () => { p.title = $('#pic-title', host).value.trim() || 'Picture'; p.dots = p.dots.filter((d) => d[2].trim() || d[3].trim()); put('pictures', p); all(); };
    $('[data-a=cancel]', host).onclick = all;
    draw();
  }
  all();
}

/** Makes a photo small enough for the database: at most 1280 px and about 300 KB. */
async function shrink(file) {
  const img = await createImageBitmap(file), k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  let q = 0.82, src = c.toDataURL('image/jpeg', q);
  while (src.length > 420000 && q > 0.35) { q -= 0.12; src = c.toDataURL('image/jpeg', q); }
  return src;
}
