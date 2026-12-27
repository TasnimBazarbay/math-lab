// Answers that are formulas: "3x^2". Reads what a student types, compares it with the right answer and shows the input with a maths keyboard.
import { compile } from './expr.js';

const NAMES = { sin: 'sin', cos: 'cos', tan: 'tan', tg: 'tan', cot: 'cot', ctg: 'cot', arcsin: 'asin', arccos: 'acos', arctan: 'atan', arctg: 'atan', arccot: 'acot', arcctg: 'acot', asin: 'asin', acos: 'acos', atan: 'atan', ln: 'ln', lg: 'lg', log: 'log', exp: 'exp', sqrt: 'sqrt' };
const WORDS = Object.keys(NAMES).sort((a, b) => b.length - a.length);
const call = (f, a) => (f === 'cot' ? `(1/tan(${a}))` : f === 'acot' ? `(pi/2-atan(${a}))` : f === 'lg' || f === 'log' ? `log(10,${a})` : `${f}(${a})`);

function split(raw) {
  let s = String(raw).replace(/−|–/g, '-').replace(/·|×|⋅/g, '*').replace(/÷/g, '/').replace(/π/g, ' pi ').replace(/√/g, ' sqrt ').replace(/²/g, '^2').replace(/³/g, '^3').replace(/\{,\}|(?<=\d),(?=\d)/g, '.').replace(/\\(?:left|right|displaystyle|bigl|bigr|limits)(?![a-zA-Z])/g, ' ').replace(/\\[,;:! ]/g, ' ').replace(/\\(?:operatorname|mathrm|text|mathit)\{\s*([a-zA-Z]+)\s*\}/g, ' $1 ').replace(/\\exponentialE|\\mathrm\{e\}/g, 'e');
  const out = [];
  while ((s = s.trimStart())) {
    let m;
    if ((m = /^(?:\d+\.?\d*|\.\d+)/.exec(s))) out.push({ n: m[0].replace(/\.$/, '') });
    else if ((m = /^\\([a-zA-Z]+)/.exec(s))) { const w = m[1]; if (['cdot', 'times', 'ast'].includes(w)) out.push('*'); else if (w === 'div') out.push('/'); else if (['lbrack', 'lparen'].includes(w)) out.push('('); else if (['rbrack', 'rparen'].includes(w)) out.push(')'); else if (/^[lr]?vert$|^mid$/.test(w)) out.push('|'); else out.push({ w }); } else if ((m = /^[a-zA-Z]+/.exec(s))) {
      const word = m[0].toLowerCase(), f = WORDS.find((x) => word.startsWith(x)) || (word.startsWith('pi') ? 'pi' : '');
      m = f ? [f] : [m[0][0]];
      out.push(f ? { w: f } : { v: m[0] });
    } else if ((m = /^[-+*/^_(){}[\]|]/.exec(s))) out.push(m[0]);
    else throw new Error(`Cannot read "${s[0]}"`);
    s = s.slice(m[0].length);
  }
  return out;
}

/** "\frac{1}{2}x^2" or "1/2 x^2" → "((1)/(2))*(x)^(2)" for assets/expr.js. Throws when it is not a formula. */
export function read(raw) {
  const all = split(String(raw).replace(/^\s*[a-zA-Z]'*\s*(?:\\left)?(?:\([a-z]\\?(?:right)?\))?\s*=/, ''));
  let i = 0, bars = 0;
  const now = () => all[i], stop = (what) => { throw new Error(what); }, need = (c) => { if (all[i++] !== c) stop(`"${c}" is missing`); };
  const group = () => { need('{'); const a = sum(); need('}'); return `(${a})`; };
  /** The part after ^ or _, and the two parts of \frac12. */
  const small = (single) => { const t = now(); if (t === '{') return group(); if (t === '-') { i++; return `(-${small()})`; } if (single && t?.n?.length > 1) { all.splice(i, 1, { n: t.n[0] }, { n: t.n.slice(1) }); } return one(); };
  const starts = (t) => t && (t === '(' || t === '{' || t === '[' || (t === '|' && !bars) || typeof t === 'object');
  function sum() {
    let a = now() === '-' ? (i++, `-${product()}`) : (now() === '+' && i++, product());
    while (now() === '+' || now() === '-') { const o = all[i++]; a += o + product(); }
    return a;
  }
  function product() {
    let a = power();
    for (;;) {
      if (now() === '*' || now() === '/') { const o = all[i++]; a += o + (now() === '-' ? (i++, `(-${power()})`) : power()); } else if (starts(now())) a += `*${power()}`; else return a;
    }
  }
  function power() { const a = one(); if (now() !== '^') return a; i++; return `(${a}^${small()})`; }
  /** sin 2x is sin(2x), and sin x cos x is sin(x)·cos(x). */
  function inside() {
    if (now() === '(' || now() === '{') return one();
    let a = power();
    while (now()?.n || now()?.v || now()?.w === 'pi' || now()?.w === 'frac') a += `*${power()}`;
    return a;
  }
  function one() {
    const t = all[i++];
    if (t === undefined) stop('The formula is not finished');
    if (t === '(' || t === '[') { const a = sum(); if (![')', ']'].includes(all[i++])) stop('")" is missing'); return `(${a})`; }
    if (t === '{') { i--; return group(); }
    if (t === '|') { bars++; const a = sum(); need('|'); bars--; return `abs(${a})`; }
    if (t.n) return t.n;
    if (t.v) return t.v === 'e' ? 'e' : t.v;
    if (!t.w) stop(`"${t}" is in a wrong place`);
    if (t.w === 'pi') return 'pi';
    if (/^[dt]?frac$/.test(t.w)) { const a = small(true), b = small(true); return `(${a}/${b})`; }
    if (t.w === 'sqrt') {
      if (now() === '[') { i++; const n = sum(); need(']'); const a = small(), odd = +n % 2 === 1; return odd ? `(sign${a}*abs${a}^(1/${n}))`.replace(/(sign|abs)(?!\()([\w.]+)/g, '$1($2)') : `(${a}^(1/${n}))`; }
      return `sqrt(${now() === '{' ? group() : one()})`;
    }
    const f = NAMES[t.w];
    if (!f) stop(`"${t.w}" is not known`);
    let base = '', up = '';
    if (now() === '_') { i++; base = small(true); }
    if (now() === '^') { i++; up = small(); }
    if (/^\(-1\)$/.test(up) && ['sin', 'cos', 'tan'].includes(f)) return `a${f}(${inside()})`;
    const a = f === 'log' && base ? `log(${base},${inside()})` : call(f, inside());
    return up ? `(${a}^${up})` : a;
  }
  const out = sum();
  if (i < all.length) stop('Something is wrong in the formula');
  return out;
}

const POINTS = [0.37, 0.83, 1.29, 1.71, 2.43, 3.19, 5.3, -0.41, -0.77, -1.37, -2.59];
const LETTERS = 'abcdfghijklmnopqrstuvwyzABCDFGHIJKLMNOPQRSTUVWYZ';
const scope = (x) => ({ ...Object.fromEntries([...LETTERS].map((c, i) => [c, 0.61 + ((i * 0.377) % 1.9)])), x });
const value = (f, x) => { const n = f(scope(x)); return typeof n === 'number' ? n : NaN; };
const near = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
/**
 * True when the answer `a` has the same values as `b`, so 2(x+1) and 2x+2 are the same answer. `shift` allows one constant between them.
 * The answer must also exist everywhere where `b` exists: (√x)² + 4 is not x + 4, because it has no value for x < 0. `loose` does not look at this.
 */
export function sameFormula(a, b, shift = false, loose = false) {
  let f, g;
  try { f = compile(read(a)); g = compile(read(b)); value(f, 1); value(g, 1); } catch { return false; }
  let seen = 0, gap = null;
  const roots = /\^\s*(?:\{|\()*\s*-?(?:\d*\s*\/|\\[dt]?frac)/.test(a); // x^(1/3) is counted only for x > 0 here, but it exists for every x
  for (const x of POINTS) {
    const p = value(f, x), q = value(g, x);
    if (!Number.isFinite(q)) continue;
    if (!Number.isFinite(p)) { if (loose || roots) continue; return false; }
    if (shift) { gap ??= p - q; if (!near(p - q, gap)) return false; } else if (!near(p, q)) return false;
    seen++;
  }
  return seen >= 3;
}
/** An empty text or half of a formula is not an answer yet. */
export const isFormula = (raw) => { try { value(compile(read(raw)), 1.3); return true; } catch { return false; } };

// ---------- the field ----------
const LIVE = 'https://cdn.jsdelivr.net/npm/mathlive@0.111.4/';
let loading = null;
const loadLive = () => (loading ||= import(`${LIVE}mathlive.min.mjs`).then(({ MathfieldElement }) => { MathfieldElement.fontsDirectory = `${LIVE}fonts`; MathfieldElement.soundsDirectory = null; return MathfieldElement; }));
const KEYS = [
  { label: 'x²', tooltip: 'Formula', rows: [['x', '7', '8', '9', { latex: '\\frac{#@}{#?}' }, { latex: '#@^{#?}' }, { latex: '\\sqrt{#0}' }], ['C', '4', '5', '6', '+', '-', { latex: '\\cdot' }], ['e', '1', '2', '3', '(', ')', { latex: '\\pi' }], ['0', '.', '[left]', '[right]', '[backspace]', '[hide-keyboard]']] },
  { label: 'sin', tooltip: 'Functions', rows: [[{ latex: '\\sin' }, { latex: '\\cos' }, { latex: '\\tan' }, { latex: '\\cot' }], [{ latex: '\\ln' }, { latex: '\\log_{#?}' }, { latex: 'e^{#?}' }, { latex: '\\sqrt[#?]{#0}' }], ['x', '(', ')', '[left]', '[right]', '[backspace]', '[hide-keyboard]']] }
];
/** A formula field with a maths keyboard. Without the internet it is a usual text field: 3x^2. → { value, clear(), focus() } */
export function formulaField(host, id) {
  host.innerHTML = `<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your formula" aria-describedby="${id}" placeholder="3x^2">`;
  let field = host.firstChild, over = false;
  loadLive().then((Field) => {
    if (over || !host.isConnected || field.value) return; // the student has already started to write
    const mf = new Field(), had = document.activeElement === field;
    mf.className = 'formula-in'; mf.mathVirtualKeyboardPolicy = 'auto'; mf.smartFence = true;
    host.replaceChildren(mf);
    mf.menuItems = [];
    mf.setAttribute('aria-label', 'Your formula'); mf.setAttribute('aria-describedby', id);
    mf.addEventListener('focusin', () => { window.mathVirtualKeyboard.layouts = KEYS; });
    mf.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); host.closest('form')?.requestSubmit(); } });
    field = mf;
    if (had) mf.focus();
  }).catch((err) => console.error(err));
  return { get value() { return field.value.trim(); }, clear() { field.value = ''; }, focus() { field.focus(); }, destroy() { over = true; window.mathVirtualKeyboard?.hide?.(); } };
}
