// The questions of a topic on the teacher page: the list, the switches and the two editors.
import { $, $$, askBin, esc, icon, plain } from './ui.js';
import { remove, watch } from './store.js';
import { answerText, fieldsOf, graphOf, isBuiltIn, isFormula, kindOf, kindsOf, makeQuestion, optionsOf, parseNumber, questions, questionText, saveQuestion, sizeProblem, unitOf } from '../solids/questions.js';
import { startSizes, variantOf, variantsOf } from '../solids/topics.js';
import { compile } from './expr.js';
import { rich } from './maths.js';

let topic;

export function bank(host, of) {
  topic = of;
  const draw = () => {
    if ($('dialog[open]', host)) return; // do not close the editor under the teacher's hands
    const qs = questions(topic.id);
    host.innerHTML = `<div class="row" style="margin-bottom:16px"><button type="button" class="btn main" data-a="add">Add question</button>${topic.section && !topic.canMake ? '' : '<button type="button" class="btn" data-a="make">Create 5 for me</button>'}</div>
      <div class="card qs">${qs.map((q) => `<div class="qrow ${q.on ? '' : 'off'}" data-id="${esc(q.id)}"><div class="grow"><p>${rich(questionText(q))}</p><p class="small muted">${esc(kindOf(q).name)}. Answer: ${rich(answerText(q))}</p></div>
        <label class="check switch" title="Students see this question"><input type="checkbox" role="switch" ${q.on ? 'checked' : ''}><span>${q.on ? 'On' : 'Off'}</span></label><div class="row">${q.kind === 'find' ? '<span class="btn ghost" aria-hidden="true">Edit</span>' : '<button type="button" class="btn" data-a="edit">Edit</button>'}<button type="button" class="btn only danger" data-a="del" aria-label="Remove the question" title="Remove">${icon('bin')}</button></div></div>`).join('') || '<p style="padding:20px">No questions yet. Add one or let Math Lab create five.</p>'}</div>
      <dialog class="edit"></dialog>`;
    $('[data-a=add]', host).onclick = () => editor($('dialog', host), null, draw);
    if ($('[data-a=make]', host)) $('[data-a=make]', host).onclick = () => { for (let i = 0; i < 5; i++) saveQuestion({ ...makeQuestion(topic.id), at: Date.now() + i }); draw(); };
    $$('.qrow', host).forEach((row) => {
      const q = qs.find((x) => x.id === row.dataset.id);
      $('input', row).onchange = (e) => { saveQuestion({ ...q, on: e.target.checked }); draw(); };
      if ($('[data-a=edit]', row)) $('[data-a=edit]', row).onclick = () => editor($('dialog', host), q, draw);
      $('[data-a=del]', row).onclick = (e) => askBin(e.currentTarget, () => {
        // a built-in question is only marked, otherwise it would come back
        if (isBuiltIn(q)) saveQuestion({ ...q, deleted: true }); else remove('questions', q.id);
        draw();
      });
    });
  };
  draw();
  return { destroy: watch('questions', draw) };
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
      Object.assign(n, { text: f.text.value.trim(), answer: parseNumber(f.answer.value, f.unit.value), unit: f.unit.value.trim(), hint: f.hint.value.trim(), unfoldOnMistake: f.unfoldOnMistake.checked, model: model() });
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
