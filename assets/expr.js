// Small calculator for the formulas in section.json: "k*a^(x-h)+c", "s>=2 ? 1 : 0", "binom(n,i,p)".
// It never runs JavaScript from a file: every formula is read by the parser below.

const fact = (n) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
const C = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - i + 1)) / i; return Math.round(r); };
const FUNCS = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, ln: Math.log, log: (a, b) => Math.log(b) / Math.log(a), exp: Math.exp, sqrt: Math.sqrt, abs: Math.abs,
  min: Math.min, max: Math.max, round: Math.round, floor: Math.floor, ceil: Math.ceil, sign: Math.sign, fact, C, binom: (n, k, p) => C(n, k) * p ** k * (1 - p) ** (n - k),
  fade: (x) => Math.min(1, Math.max(0, x)) // 0 … 1, for things that appear slowly
};
const SIGNS = /\s*(?:(\d+(?:\.\d+)?)|([A-Za-z_]\w*)|(<=|>=|==|!=|&&|\|\||[-+*/^()<>?:,%]))/y;
const LEVELS = [['||'], ['&&'], ['==', '!='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/', '%']];
const DO = {
  '||': (a, b) => a || b, '&&': (a, b) => a && b, '==': (a, b) => Number(Math.abs(a - b) < 1e-9), '!=': (a, b) => Number(Math.abs(a - b) >= 1e-9), '<': (a, b) => Number(a < b - 1e-9), '>': (a, b) => Number(a > b + 1e-9),
  '<=': (a, b) => Number(a <= b + 1e-9), '>=': (a, b) => Number(a >= b - 1e-9), '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => a / b, '%': (a, b) => a % b
};

function parse(text) {
  const all = [];
  SIGNS.lastIndex = 0;
  const src = text.trimEnd();
  while (SIGNS.lastIndex < src.length) {
    const at = SIGNS.lastIndex, m = SIGNS.exec(src);
    if (!m) throw new Error(`"${text}": cannot read "${src.slice(at)}"`);
    all.push(m[1] !== undefined ? { n: +m[1] } : m[2] ? { w: m[2] } : { o: m[3] });
  }
  let i = 0;
  const is = (o) => all[i]?.o === o, need = (o) => { if (!is(o)) throw new Error(`"${text}": "${o}" is missing`); i++; };
  const choice = () => { const c = level(0); if (!is('?')) return c; i++; const a = choice(); need(':'); const b = choice(); return (s) => (c(s) ? a(s) : b(s)); };
  function level(l) {
    if (l === LEVELS.length) return minus();
    let a = level(l + 1);
    while (all[i]?.o && LEVELS[l].includes(all[i].o)) { const f = DO[all[i++].o], x = a, y = level(l + 1); a = (s) => f(x(s), y(s)); }
    return a;
  }
  const minus = () => { if (is('-')) { i++; const a = minus(); return (s) => -a(s); } return power(); };
  function power() { const a = one(); if (!is('^')) return a; i++; const b = minus(); return (s) => a(s) ** b(s); }
  function one() {
    const t = all[i++];
    if (!t) throw new Error(`"${text}" is not finished`);
    if (t.n !== undefined) return () => t.n;
    if (t.o === '(') { const a = choice(); need(')'); return a; }
    if (!t.w) throw new Error(`"${text}": "${t.o}" is in a wrong place`);
    if (is('(')) {
      i++; const args = [];
      if (!is(')')) { args.push(choice()); while (is(',')) { i++; args.push(choice()); } }
      need(')');
      return (s) => { const f = s[t.w] ?? (Object.hasOwn(FUNCS, t.w) ? FUNCS[t.w] : null); if (typeof f !== 'function') throw new Error(`"${text}": there is no function "${t.w}"`); return f(...args.map((a) => a(s))); };
    }
    if (t.w === 'pi') return () => Math.PI;
    if (t.w === 'e') return () => Math.E;
    return (s) => { const v = s[t.w]; if (v === undefined) throw new Error(`"${text}": "${t.w}" is not known`); return v; };
  }
  const out = choice();
  if (i < all.length) throw new Error(`"${text}": something is wrong near "${all[i].o ?? all[i].w ?? all[i].n}"`);
  return out;
}

const ready = new Map();
/** compile("a*x^2")({ a: 2, x: 3 }) → 18. A number stays a number. */
export function compile(text) {
  if (typeof text === 'number') return () => text;
  if (!ready.has(text)) ready.set(text, parse(String(text)));
  return ready.get(text);
}
export const calc = (text, scope = {}) => Number(compile(text)(scope));

/** 0.333333 → "0.33". */
export const fmt = (n, digits = 2) => (Number.isFinite(n) ? String(Number(n.toFixed(digits))).replace('-0', (m, i, s) => (Number(s) ? m : '0')) : '–');
/** "Area = [[a*b]] cm" → "Area = 12 cm". [[x|3]] keeps 3 digits, [[c|+]] writes "+ 3" or "- 3". */
export const fill = (text, scope) => String(text ?? '').replace(/\[\[(.+?)(?:\|([\d+]))?\]\]/g, (_, code, how) => {
  const n = calc(code, scope);
  return how === '+' ? `${n < 0 ? '-' : '+'} ${fmt(Math.abs(n))}` : fmt(n, how ? +how : 2);
});

/** Own functions of a model, { f: "a*x^2" }, become f(x) for all other formulas. */
export function withFunctions(scope, functions = {}) {
  const s = { ...scope };
  for (const [name, text] of Object.entries(functions)) { const f = compile(text); s[name] = (x) => f({ ...s, x }); }
  return s;
}
