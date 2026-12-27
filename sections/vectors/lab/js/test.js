// The short test of the pair: 8 questions on a group of topics, the answers come at the end.
import { EXAM } from './exam.js';
import { SHORT } from './extra.js';
import { numOk, parseNum } from './quiz.js';
import { party } from './party.js';
import { esc, rich, icon, icons } from './ui.js';

const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const best = {}; // the best result while the page is open

/** Draw a question and return read(): null while empty, else {ok, right}. */
function field(el, q, i = 0) {
  if (q.t === 'num') { el.innerHTML = '<div class="numf"><input type="text" inputmode="decimal" autocomplete="off" aria-label="Your answer"></div>'; const inp = el.querySelector('input'); return () => { const x = parseNum(inp.value); return isFinite(x) ? { ok: numOk(x, q.a, q.tol), right: String(+q.a.toFixed(2)) } : null; }; }
  if (q.t === 'match') { const R = shuffle(q.pairs.map((_, j) => j)); el.innerHTML = q.pairs.map((p, j) => `<label class="mrow2"><span>${rich(p[0])}</span><select data-j="${j}"><option value="">Choose</option>${R.map((r) => `<option value="${r}">${esc(q.pairs[r][1].replace(/\$/g, ''))}</option>`).join('')}</select></label>`).join(''); return () => { const S = [...el.querySelectorAll('select')]; return S.some((s) => s.value === '') ? null : { ok: S.every((s) => s.value === s.dataset.j), right: q.pairs.map((p) => p[0] + ' → ' + p[1]).join('; ') }; }; }
  const o = q.t === 'tf' ? ['True', 'False'] : q.o, good = q.t === 'tf' ? (q.a ? 0 : 1) : q.a, order = q.t === 'tf' ? [0, 1] : shuffle(o.map((_, j) => j));
  el.innerHTML = `<div class="opts">${order.map((j) => `<label class="opt"><input type="radio" name="o${i}" value="${j}"><span>${rich(o[j])}</span></label>`).join('')}</div>`;
  return () => { const c = el.querySelector(':checked'); return c ? { ok: +c.value === good, right: o[good] } : null; };
}
/** A short test on the whole group: 8 questions, answers only at the end. */
export function test(el, m) {
  const start = () => {
    const Q = shuffle([...shuffle(m.lessons.flatMap((l) => l.test.map((q) => ({ ...q, id: l.id })))).slice(0, 5), ...shuffle(m.lessons.flatMap((l) => EXAM[l.id].map((q) => ({ ...q, id: l.id })))).slice(0, 3)]), res = []; let i = 0;
    const ask = () => {
      if (i >= Q.length) return end();
      el.innerHTML = `<form class="card tcard2"><div class="tline"><i style="width:${(i / Q.length) * 100}%"></i></div><span class="muted">Question ${i + 1} of ${Q.length}</span><p class="ex-task">${rich(Q[i].q)}</p><div class="qa2"></div><div class="row"><button class="btn main">${i === Q.length - 1 ? 'Finish' : 'Next'}</button><button type="button" class="link-btn" data-skip>I don't know</button></div><div class="qfb" role="status"></div></form>`;
      const read = field(el.querySelector('.qa2'), Q[i], i), go = (a) => { res.push(a); i++; ask(); };
      el.querySelector('form').onsubmit = (e) => { e.preventDefault(); const a = read(); if (a) go(a); else { const f = el.querySelector('.qfb'); f.className = 'qfb on no'; f.textContent = 'Answer first.'; } };
      el.querySelector('[data-skip]').onclick = () => go(null);
    };
    const end = () => {
      const n = res.filter((r) => r?.ok).length; best[m.id] = Math.max(best[m.id] || 0, n);
      el.innerHTML = `<div class="card tcard2"><p class="tbig">${n} of ${Q.length}</p><p class="muted">${n >= 7 ? 'Excellent. You know this group of topics.' : n >= 5 ? 'Good. Look at the mistakes below.' : 'Read the topics again and try once more.'} Your best: ${best[m.id]}.</p><button class="btn main">New test</button></div>
        <div class="rlist fgap">${Q.map((q, j) => `<div class="card ritem2 ${res[j]?.ok ? 'ok' : 'no'}">${icon(res[j]?.ok ? 'circle-check' : 'circle-x')}<div><p>${rich(q.q)}</p>${res[j]?.ok ? '' : `<p>Answer: <b>${rich(q.t === 'num' ? String(+q.a.toFixed(2)) : q.t === 'tf' ? (q.a ? 'True' : 'False') : q.t === 'mc' ? q.o[q.a] : q.pairs.map((p) => p[0] + ' → ' + p[1]).join('; '))}</b></p><p class="muted">${rich(q.why || '')}</p><a href="#lesson/${q.id}">Read again: ${esc(SHORT[q.id])}</a>`}</div></div>`).join('')}</div>`;
      el.querySelector('.btn').onclick = start; if (n >= 7) party(el.firstElementChild); icons();
    };
    ask();
  };
  start();
}
