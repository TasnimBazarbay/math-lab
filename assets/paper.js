// A test on paper: several variants of the same difficulty, and the answers on the last page.
import { $, esc } from './ui.js';
import { answerText, isFind, makeQuestion, optionsOf, questions, questionText } from '../solids/questions.js';
import { rich } from './maths.js';

const mix = (all) => { const a = [...all]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** Only questions that a student understands without a picture on the screen. */
const onPaper = (topic) => questions(topic.id).filter((q) => q.on && !isFind(q));
const fresh = (topic) => !topic.section || topic.canMake;

/** The same types of questions in every variant. The numbers are different where the topic can make them. */
export function variantsFor(topic, count, size) {
  const base = mix(onPaper(topic)).slice(0, size), used = new Set(base.map(questionText));
  const other = (q) => {
    const kind = topic.kinds[q.kind];
    if (!fresh(topic) || !kind || (topic.section && !kind.vars)) return q;
    for (let i = 0; i < 30; i++) { const n = makeQuestion(topic.id, q.kind); if (n.kind === q.kind && !used.has(questionText(n))) { used.add(questionText(n)); return n; } }
    return q;
  };
  return Array.from({ length: count }, (_, i) => (i ? mix(base.map(other)) : base));
}

const task = (q) => { const all = optionsOf(q); return `<li><p>${rich(questionText(q))}</p>${all ? `<ol type="A">${all.map((o) => `<li>${rich(o)}</li>`).join('')}</ol>` : `<p class="blank">Answer:</p>`}</li>`; };

export function paperPage(host, topic) {
  const most = onPaper(topic).length;
  if (!most) { host.innerHTML = '<div class="card"><p>This topic has no questions that are switched on. Add them in Questions.</p></div>'; return { destroy() {} }; }
  const sizes = [...new Set([4, 5, 6, 8, 10].filter((n) => n < most).concat(Math.min(most, 10)))];
  host.innerHTML = `<form class="card stack no-print"><h2>Test on paper</h2><p class="muted">Every variant has the same types of questions. The answers are on the last page, only for you.</p>
      <div class="form2"><label class="field"><span>Name</span><input type="text" name="title" maxlength="80" value="${esc(topic.name)}"></label>
      <label class="field"><span>Variants</span><select name="count">${[1, 2, 3, 4].map((n) => `<option ${n === 2 ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="field"><span>Questions in one variant</span><select name="size">${sizes.map((n) => `<option ${n === 5 ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
      ${fresh(topic) ? '' : '<p class="small muted">This topic has only ready questions, so the variants differ by their order.</p>'}
      <div class="row"><button class="btn main">Print</button><button type="button" class="btn" data-a="mix">Other questions</button></div></form><div class="sheets"></div>`;
  const f = $('form', host);
  let all = [];
  const draw = () => {
    const title = esc(f.elements.title.value.trim() || topic.name);
    $('.sheets', host).innerHTML = all.map((qs, i) => `<section class="sheet-page"><header><h2>${title}</h2><b>Variant ${i + 1}</b></header><p class="who"><span>Name</span><span>Group</span><span>Date</span></p><ol>${qs.map(task).join('')}</ol></section>`).join('')
      + `<section class="sheet-page"><header><h2>${title}</h2><b>Answers for the teacher</b></header>${all.map((qs, i) => `<h3>Variant ${i + 1}</h3><ol>${qs.map((q) => `<li>${rich(answerText(q))}</li>`).join('')}</ol>`).join('')}</section>`;
  };
  const make = () => { all = variantsFor(topic, +f.elements.count.value, +f.elements.size.value); draw(); };
  f.elements.title.oninput = draw;
  f.elements.count.onchange = f.elements.size.onchange = make;
  $('[data-a=mix]', f).onclick = make;
  f.onsubmit = (e) => { e.preventDefault(); print(); };
  make();
  return { destroy() {} };
}
