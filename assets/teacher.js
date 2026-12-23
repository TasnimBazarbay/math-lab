import { $, $$, esc, icon, safeUrl, topbar, youtubeId } from './ui.js';
import { list, put, remove, requireUser, uid, watch } from './store.js';
import { answerText, fieldsOf, kindOf, kindsOf, makeQuestion, materialsOf, modelOf, optionsOf, parseAnswer, questions, questionText, saveQuestion, sizeProblem, workOf } from '../solids/questions.js';
import { activity, activityTitle, BACKGROUNDS, mountWall } from '../solids/board.js';
import { showPicture } from '../solids/pictures.js';
import { BOARD, GROUPS, startSizes, topicOf, variantOf, variantsOf } from '../solids/topics.js';
import * as AI from './ai.js';
import { activityFor, hasActivity, readyStories, OBJECTS } from '../solids/stories.js';

const user = requireUser('', 'teacher');
const PAGES = { live: ['Live lesson', 'live', live], questions: ['Questions', 'list', bank], answers: ['Answers', 'chart', answers], materials: ['Materials', 'link', materials], assistant: ['Assistant', 'spark', assistant] };
let stop = [], topic = topicOf(sessionStorage.getItem('mathlab:topic'));

if (user) {
  topbar(user, '', 'Teacher page');
  addEventListener('hashchange', open);
  open();
}

function open() {
  stop.forEach((f) => f()); stop = [];
  const id = PAGES[location.hash.slice(1)] ? location.hash.slice(1) : 'live';
  $('.side').innerHTML = Object.entries(PAGES).map(([p, [name, ic]]) => `<a href="#${p}" ${p === id ? 'aria-current="page"' : ''}>${icon(ic)}${name}</a>`).join('') + `<p>Student view</p><a href="solids/?t=${topic.id}">${esc(topic.name)}</a>`;
  const page = $('#page');
  page.innerHTML = `<div class="row page-head"><h1 class="grow">${PAGES[id][0]}</h1>${id === 'answers' ? '' : `<label class="row"><span>Topic</span><select id="topic">${topicOptions(topic.id)}</select></label>`}</div><div class="body"></div>`;
  $('#topic')?.addEventListener('change', (e) => { topic = topicOf(e.target.value); sessionStorage.setItem('mathlab:topic', topic.id); open(); });
  PAGES[id][2]($('.body', page));
}
function topicOptions(id) { return GROUPS.map(([part, all]) => `<optgroup label="${part}">${all.map((t) => `<option value="${t.id}" ${t.id === id ? 'selected' : ''}>${t.name}</option>`).join('')}</optgroup>`).join(''); }

// ---------- live lesson ----------
const start = (data) => put('activity', { id: 'current', key: uid(), topic: topic.id, open: true, names: true, bg: 'blank', at: Date.now(), ...data });

function live(host) {
  const act = activity();
  if (act) return running(host, act);
  const qs = questions(topic.id), [task, bg] = BOARD[topic.id];
  host.innerHTML = `<div class="two">
    <form class="card stack" id="draw"><h2>Drawing board</h2><p class="muted">Everyone draws and writes at the same time and sees the whole class.</p>
      <label class="field"><span>Task</span><textarea maxlength="300">${esc(task)}</textarea></label>
      <label class="field"><span>Background</span><select>${Object.entries(BACKGROUNDS).map(([k, v]) => `<option value="${k}" ${k === bg ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="check"><input type="checkbox" checked> Show names on the boards</label>
      <p class="error" role="alert"></p><p><button class="btn main">Start board</button></p></form>
    <form class="card stack" id="ask"><h2>Live question</h2><p class="muted">Everyone gets the same question with a 3D model. You see the answers as they come.</p>
      <label class="field"><span>Question</span><select><option value="">Create a new one</option>${qs.map((q) => `<option value="${q.id}">${esc(questionText(q))}</option>`).join('')}</select></label>
      <p class="preview"></p><div class="row"><button class="btn main">Send question</button><button type="button" class="btn" id="again">Create another</button></div></form></div>`;
  $('#draw').onsubmit = (e) => {
    e.preventDefault();
    const prompt = $('#draw textarea').value.trim();
    if (!prompt) { $('#draw .error').textContent = 'Write a task first.'; return; }
    start({ kind: 'board', prompt, bg: $('#draw select').value, names: $('#draw input').checked });
    open();
  };
  let q = null;
  const choose = () => { const id = $('#ask select').value; q = id ? qs.find((x) => x.id === id) : makeQuestion(topic.id); $('.preview').innerHTML = `${esc(questionText(q))}<br><span class="muted">Answer: ${esc(answerText(q))}</span>`; $('#again').hidden = Boolean(id); };
  $('#ask select').onchange = choose;
  $('#again').onclick = choose;
  $('#ask').onsubmit = (e) => { e.preventDefault(); start({ kind: 'question', question: q }); open(); };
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
  const draw = () => {
    const all = list('answers').filter((a) => a.live === act.key).sort((a, b) => a.at - b.at);
    const last = [...new Map(all.map((a) => [a.email, a])).values()];
    out.innerHTML = `<div class="kpis"><div class="card"><span class="muted">Students answered</span><b class="num">${last.length}</b></div><div class="card"><span class="muted">Correct now</span><b class="num">${last.filter((a) => a.ok).length}</b></div><div class="card"><span class="muted">Right answer</span><b class="num">${esc(answerText(act.question))}</b></div></div>${table(last, 'Answers appear here as students send them.')}`;
  };
  stop.push(watch('answers', draw));
  draw();
}

// ---------- questions ----------
function bank(host) {
  const draw = () => {
    if ($('dialog[open]', host)) return; // do not close the editor under the teacher's hands
    const qs = questions(topic.id);
    host.innerHTML = `<div class="row" style="margin-bottom:16px"><button type="button" class="btn main" data-a="add">Add question</button><button type="button" class="btn" data-a="make">Create 5 for me</button></div>
      <div class="card qs">${qs.map((q) => `<div class="qrow ${q.on ? '' : 'off'}" data-id="${q.id}"><div class="grow"><p>${esc(questionText(q))}</p><p class="small muted">${kindOf(q).name}. Answer: ${esc(answerText(q))}</p></div>
        <label class="check"><input type="checkbox" ${q.on ? 'checked' : ''}> On</label><div class="row"><button type="button" class="btn" data-a="edit">Edit</button><button type="button" class="btn danger" data-a="del">Delete</button></div></div>`).join('') || '<p style="padding:20px">No questions yet. Add one or let Math Lab create five.</p>'}</div>
      <dialog class="edit"></dialog>`;
    $('[data-a=add]', host).onclick = () => editor($('dialog', host), null, draw);
    $('[data-a=make]', host).onclick = () => { for (let i = 0; i < 5; i++) saveQuestion({ ...makeQuestion(topic.id), at: Date.now() + i }); draw(); };
    $$('.qrow', host).forEach((row) => {
      const q = qs.find((x) => x.id === row.dataset.id);
      $('input', row).onchange = (e) => { saveQuestion({ ...q, on: e.target.checked }); draw(); };
      $('[data-a=edit]', row).onclick = () => editor($('dialog', host), q, draw);
      $('[data-a=del]', row).onclick = (e) => {
        // the first click asks, the second deletes
        const b = e.target;
        if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Delete for good?'; b.onblur = () => { delete b.dataset.sure; b.textContent = 'Delete'; }; return; }
        // a built-in question is only marked, otherwise it would come back
        if (q.id.startsWith(topic.id + '-')) saveQuestion({ ...q, deleted: true }); else remove('questions', q.id);
        draw();
      };
    });
  };
  draw();
  stop.push(watch('questions', draw));
}

function editor(dialog, old, done) {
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

// ---------- answers ----------
function table(rows, empty) {
  if (!rows.length) return `<div class="card"><p>${empty}</p></div>`;
  return `<div class="card table"><table><thead><tr><th>Student</th><th>Topic</th><th>Question</th><th>Answer</th><th>Result</th><th>Time</th></tr></thead><tbody>${rows.map((a) => `<tr><td>${esc(a.name)}</td><td>${esc((a.topicName || topicOf(a.topic).name))}</td><td>${esc(a.text)}</td><td class="num">${esc(a.given)}</td><td>${a.ok ? '<span class="tag good">Correct</span>' : `<span class="tag bad">${esc(a.mistake || 'Wrong')}</span>`}</td><td class="num">${new Date(a.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td></tr>`).join('')}</tbody></table></div>`;
}
/** [['Forgot the bases', 4], …] most common first. */
function mistakes(rows) {
  const count = {};
  rows.forEach((a) => { if (!a.ok) count[a.mistake || 'Wrong'] = (count[a.mistake || 'Wrong'] || 0) + 1; });
  return Object.entries(count).sort((a, b) => b[1] - a[1]);
}

function answers(host) {
  let only = '';
  host.innerHTML = `<div class="row" style="margin-bottom:14px"><label class="row"><span>Topic</span><select><option value="">All topics</option>${topicOptions('')}</select></label><button type="button" class="btn">Download table</button></div><div class="out"></div>`;
  const rows = () => list('answers').filter((a) => !only || a.topic === only).sort((a, b) => b.at - a.at);
  const draw = () => {
    const all = rows(), ok = all.filter((a) => a.ok).length, top = mistakes(all)[0];
    $('button', host).hidden = !all.length;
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
  const text = [['Student', 'Email', 'Topic', 'Question', 'Answer', 'Right answer', 'Correct', 'Mistake', 'Time'], ...rows.map((a) => [a.name, a.email, (a.topicName || topicOf(a.topic).name), a.text, a.given, a.right, a.ok ? 'yes' : 'no', a.mistake || '', new Date(a.at).toISOString()])].map((r) => r.map(cell).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv' }));
  a.download = 'math-lab-answers.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- materials ----------
function materials(host) {
  const m = materialsOf(topic.id);
  const field = (name, label, value) => `<label class="field"><span>${label}</span><input type="url" name="${name}" value="${esc(value || '')}" placeholder="https://"></label>`;
  host.innerHTML = `<form class="stack" novalidate><div class="two"><div class="card stack"><h2>Links for ${esc(topic.name)}</h2><p class="muted">Students open them inside the topic, in Tools.</p>
      ${field('curipod', 'Curipod lesson', m.curipod)}${field('webar', 'Web-AR.Studio project', m.webar)}${field('video', 'Your YouTube lesson', m.video)}</div>
    <div class="card stack"><h2>YouTube Shorts</h2><p class="muted">Every moment already has an animation. Add a Short and students can switch to it.</p>${topic.shorts.map((s) => field('s-' + s.id, s.title, m.shorts?.[s.id])).join('')}</div></div>
    <p class="error" role="alert"></p><p><button class="btn main">Save links</button> <span class="saved" role="status"></span></p></form>
    <h2 class="gap">Pictures with dots</h2><div class="pics"></div>`;
  const f = $('form', host);
  f.oninput = () => { $('.error', f).textContent = ''; $('.saved', f).textContent = ''; };
  f.onsubmit = (e) => {
    e.preventDefault();
    const next = { id: topic.id, shorts: {} };
    for (const el of $$('input', f)) {
      const v = el.value.trim(), tube = el.name === 'video' || el.name.startsWith('s-');
      if (v && !(tube ? youtubeId(v) : safeUrl(v))) { $('.error', f).textContent = `Check the link in "${el.previousElementSibling.textContent}".`; el.focus(); return; }
      if (el.name.startsWith('s-')) next.shorts[el.name.slice(2)] = v; else next[el.name] = v;
    }
    put('materials', next);
    $('.error', f).textContent = '';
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

// ---------- assistant ----------
// Ready stories and activities work at once. The AI server writes new ones when a teacher asks.
function assistant(host) {
  host.innerHTML = `<div class="two">
    <section class="card stack"><h2>Question as a story</h2><p class="muted">Math Lab makes new numbers, the answer and a short story.</p>
      <label class="field"><span>Type</span><select id="kind"><option value="">Any</option>${Object.entries(topic.kinds).filter(([, k]) => !k.options).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('')}</select></label>
      <p><button type="button" class="btn main" id="tell">Write a question</button>${AI.isOn() ? ' <button type="button" class="btn" id="tell-ai">Write with AI</button>' : ''}</p><div class="out" role="status"></div></section>
    <section class="card stack"><h2>What went wrong in class</h2><p class="muted">The most common mistakes in this topic, without names, and an activity for each one.</p>
      <p><button type="button" class="btn main" id="sum">Look at the answers</button></p><div class="out2" role="status"></div></section></div>`;
  let last = '';
  const show = (out, q, note = '') => {
    out.innerHTML = `<p class="quiz-q">${esc(questionText(q))}</p><p class="muted">Answer: ${esc(answerText(q))}</p>${note ? `<p class="muted">${note}</p>` : ''}<p><button type="button" class="btn">Save to Questions</button></p>`;
    $('button', out).onclick = (ev) => { saveQuestion({ ...q, at: Date.now() }); ev.target.replaceWith('Saved'); };
  };
  const fresh = () => {
    let q = null;
    for (let i = 0; i < 20 && (!q || kindOf(q).options); i++) q = makeQuestion(topic.id, $('#kind', host).value || undefined);
    return q;
  };
  const readyStory = (q) => {
    const all = readyStories(topic.id, q.kind, kindOf(q).text(q.v, q)), other = all.filter((s) => s.slice(0, 18) !== last);
    const s = (other.length ? other : all)[Math.floor(Math.random() * (other.length || all.length))];
    if (s) { q.story = s; last = s.slice(0, 18); }
    return q;
  };
  /** What the AI needs to know about a mistake. The question comes from our bank, not from the student. */
  const caseOf = (mistake, a) => {
    const old = questions(topic.id).find((x) => x.id === a.qid && answerText(x) === a.right), q = old || makeQuestion(topic.id, a.kind);
    const wrong = old && (/^-?[\d.]+(?:π|°)?(?: [a-z]+[²³]?)?$/.test(a.given) || optionsOf(q)?.includes(a.given)) ? a.given : '';
    const other = ['Other mistake', 'Wrong'].includes(mistake) || mistake.startsWith('Chose:');
    return { mistake: other ? 'The reason is not known' : mistake, question: questionText(q), wrong, solution: workOf(q), right: answerText(q), idea: hasActivity(mistake) ? activityFor(mistake) : '', kind: q.kind, type: modelOf(q).type };
  };
  $('#tell', host).onclick = () => { show($('.out', host), readyStory(fresh())); $('#tell', host).textContent = 'Write another one'; };
  const byAI = async (b, out, work, instead) => {
    const old = b.textContent; b.disabled = true; b.textContent = 'Writing…'; out.textContent = '';
    try { await work(); } catch (err) {
      console.error(err);
      const why = AI.SAY[err.code] || 'The AI does not answer now. Try again in a minute.';
      if (instead) instead(why); else out.textContent = why;
    }
    b.disabled = false; b.textContent = old;
  };
  if (AI.isOn()) $('#tell-ai', host).onclick = (e) => byAI(e.target, $('.out', host), async () => {
    const q = fresh(), text = await AI.story(kindOf(q).text(q.v, q), answerText(q), OBJECTS[modelOf(q).type]);
    if (text) show($('.out', host), Object.assign(q, { story: text }), 'Written by AI. Read it before you save it.');
    else show($('.out', host), readyStory(q), 'The AI changed the task, so this is a ready story.');
  }, (why) => show($('.out', host), readyStory(fresh()), `${why} This is a ready story.`));
  $('#sum', host).onclick = () => {
    const rows = list('answers').filter((a) => a.topic === topic.id), found = mistakes(rows).slice(0, 4), out = $('.out2', host);
    if (!rows.length) { out.textContent = 'There are no answers in this topic yet.'; return; }
    if (!found.length) { out.textContent = `All ${rows.length} answers are correct.`; return; }
    const where = (m) => [...new Set(rows.filter((a) => !a.ok && (a.mistake || 'Wrong') === m).map((a) => kindsOf(topic)[a.kind]?.name).filter(Boolean))].join(', ');
    const same = new Map(); // two mistakes may need the same activity
    found.forEach(([m, n]) => { const t = activityFor(m); same.set(t, [...(same.get(t) || []), [m, n]]); });
    out.innerHTML = [...same].map(([text, ms]) => `<div class="fix">${ms.map(([m, n]) => `<h3>${esc(m)} <span class="muted">${n} ${n === 1 ? 'time' : 'times'}</span></h3>${where(m) ? `<p class="small muted">Repeat: ${esc(where(m))}</p>` : ''}`).join('')}<p>${esc(text)}</p></div>`).join('') + (AI.isOn() ? '<div class="fix"><p><button type="button" class="btn">Plan an activity with AI</button></p><div class="ai-text" role="status"></div></div>' : '');
    if (AI.isOn()) $('button', out).onclick = (e) => byAI(e.target, $('.ai-text', out), async () => {
      const cases = found.slice(0, 2).map(([m]) => caseOf(m, rows.find((a) => !a.ok && (a.mistake || 'Wrong') === m))), type = cases[0].type;
      const data = { topic: topic.name, formulas: topic.formulas.map(([n, f]) => `${n}: ${f}`).join('; '), objects: OBJECTS[type] || '', cases: cases.map(({ type: t, kind, ...c }) => c) };
      const text = await AI.plan(data, ['cylinder', 'cone', 'coneFrustum', 'sphere'].includes(type)), q = makeQuestion(topic.id, cases[0].kind);
      $('.ai-text', out).textContent = text ? `${text}\n\nCheck question: ${questionText(q)}\nAnswer: ${answerText(q)}\n\nThe steps are written by AI. Read them before the lesson.` : 'The AI plan had a mistake in it, so it is not shown. Use the activities above or try again.';
    });
  };
  // the button can be pressed at once, so the answers are loaded in advance
  stop.push(watch('answers', () => {}));
}
