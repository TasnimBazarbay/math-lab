// Question engine: multiple choice, true/false, numeric, matching, 3D identification.
import { Viewer, THREE } from './viewer.js';
import { Prims, V } from './scenes.js';
import { esc, rich, icons } from './ui.js';
import { answer } from './store.js';
import { lessonById } from './content.js';

export const parseNum = (s) => parseFloat(String(s).replace(',', '.').replace(/\s/g, ''));
export const numOk = (x, a, tol) => isFinite(x) && Math.abs(x - a) <= (tol ?? Math.max(0.01, Math.abs(a) * 0.005));
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const REL = [['int', 'Intersect'], ['par', 'Parallel'], ['skew', 'Skew']];

/** Render a question into el. cb(ok) is called once after the answer. */
export function ask(el, q, cb, { kind = 'test', compact = false } = {}) {
  let done = false;
  const finish = (ok, extra = '') => {
    if (done) return; done = true;
    answer(ok, kind);
    const link = q.link ? lessonById(q.link) : null;
    fb.className = 'qfb on ' + (ok ? 'ok' : 'no');
    fb.innerHTML = ok
      ? `<b>${icoOk} Correct!</b> ${rich(q.why || '')} <span class="pill g">+${kind === 'practice' ? 5 : 10} XP</span>`
      : `<b>${icoNo} Not correct.</b> ${extra}${rich(q.why || '')}${q.hint ? `<div class="small" style="margin-top:6px"><b>Hint:</b> ${rich(q.hint)}</div>` : ''}${link ? `<div style="margin-top:6px"><a href="#${link.id}">Review the theory: ${esc(link.title)} →</a></div>` : ''}`;
    icons();
    cb?.(ok);
  };
  const icoOk = '<i data-lucide="circle-check"></i>', icoNo = '<i data-lucide="circle-x"></i>';
  el.innerHTML = `<div class="q"><div class="qq">${rich(q.q)}</div><div class="qa"></div><div class="qfb"></div></div>`;
  const qa = el.querySelector('.qa'), fb = el.querySelector('.qfb');

  if (q.t === 'mc' || q.t === 'tf' || q.t === 'id3d') {
    let opts, right;
    if (q.t === 'tf') { opts = ['True', 'False']; right = q.a ? 0 : 1; }
    else if (q.t === 'mc') { const order = shuffle(q.o.map((_, i) => i)); opts = order.map((i) => q.o[i]); right = order.indexOf(q.a); }
    else {
      const pick = REL[Math.floor(Math.random() * 3)][0];
      qa.insertAdjacentHTML('beforebegin', '<div class="vp qvp"></div>');
      drawRelation(el.querySelector('.qvp'), pick);
      opts = REL.map((r) => r[1]); right = REL.findIndex((r) => r[0] === pick);
    }
    qa.innerHTML = `<div class="opts">${opts.map((o, i) => `<button class="opt" data-i="${i}"><span class="l">${q.t === 'tf' ? (i ? '✗' : '✓') : 'ABCD'[i]}</span><span>${rich(o)}</span></button>`).join('')}</div>`;
    qa.addEventListener('click', (e) => {
      const b = e.target.closest('.opt'); if (!b || done) return;
      const i = +b.dataset.i, ok = i === right;
      qa.querySelectorAll('.opt').forEach((x, j) => { x.disabled = true; if (j === right) x.classList.add('right'); else if (j === i) x.classList.add('wrong'); });
      finish(ok, ok ? '' : `The correct answer: <b>${rich(opts[right])}</b>. `);
    });
  } else if (q.t === 'num') {
    qa.innerHTML = `<form class="numf"><input class="field" inputmode="decimal" placeholder="Your answer" aria-label="Answer"><button class="btn p">Check</button></form><div class="small faint" style="margin-top:4px">You can type decimals with a point or a comma.</div>`;
    const f = qa.querySelector('form'), inp = f.querySelector('input');
    f.addEventListener('submit', (e) => {
      e.preventDefault(); if (done) return;
      const x = parseNum(inp.value);
      if (!isFinite(x)) { inp.classList.add('err'); inp.placeholder = 'Enter a number'; inp.value = ''; return; }
      const ok = numOk(x, q.a, q.tol);
      inp.disabled = true; f.querySelector('button').disabled = true;
      inp.style.borderColor = ok ? 'var(--ok)' : 'var(--bad)';
      finish(ok, ok ? '' : `The correct answer: <b>${String(+q.a.toFixed(3))}</b>. `);
    });
  } else if (q.t === 'match') {
    const rights = shuffle(q.pairs.map((p, i) => i));
    qa.innerHTML = `<div class="match">${q.pairs.map((p, i) => `<div class="mrow"><span>${rich(p[0])}</span><select class="field" data-i="${i}" aria-label="Match for: ${esc(p[0].replace(/\$/g, ''))}"><option value="">— choose —</option>${rights.map((j) => `<option value="${j}">${esc(q.pairs[j][1].replace(/\$/g, ''))}</option>`).join('')}</select></div>`).join('')}</div><button class="btn p" style="margin-top:10px">Check</button>`;
    qa.querySelector('.btn').addEventListener('click', () => {
      if (done) return;
      const sels = [...qa.querySelectorAll('select')];
      if (sels.some((s) => s.value === '')) { fb.className = 'qfb on no'; fb.textContent = 'Choose a match for every row.'; return; }
      let ok = true;
      sels.forEach((s) => { const good = +s.value === +s.dataset.i; ok &&= good; s.style.borderColor = good ? 'var(--ok)' : 'var(--bad)'; s.disabled = true; });
      qa.querySelector('.btn').disabled = true;
      finish(ok, ok ? '' : 'Correct: ' + q.pairs.map((p) => `${rich(p[0])} → ${rich(p[1])}`).join(', ') + '. ');
    });
  }
  icons();
}

export function drawRelation(el, kind) {
  el.style.height = '240px'; el.style.marginBottom = '12px';
  const v = new Viewer(el, { pos: [7, 5, 7], target: [0, 1, 0], gridSize: 12 });
  const P = new Prims(v.world);
  const th = 40 + Math.random() * 80, h = kind === 'int' ? 0 : 1.2 + Math.random() * 1.2;
  const pb = [0, 0, 1 + h], db = kind === 'par' ? [1, 0, 0] : [Math.cos(th * Math.PI / 180), Math.sin(th * Math.PI / 180), 0];
  P.line([0, 0, 1], [1, 0, 0], '#a78bfa', 'a', 5);
  P.line(pb, db, '#22d3ee', 'b', 5);
  if (kind !== 'int') P.dash([0, 0, 1], pb, '#475569');
  v.controls.autoRotate = true; v.controls.autoRotateSpeed = 1.5;
}
