// A formula in words for the voice: "S_T = πr(l + r)" → "the total area equals pi r times the quantity l plus r".
// It reads the short formulas of Solids and the LaTeX of the other sections.

const AREAS = { S_L: 'the lateral area', S_T: 'the total area', S_B: 'the base area' };
const SIGNS = {
  '=': 'equals', '+': 'plus', '-': 'minus', '−': 'minus', '–': 'minus', '·': 'times', '*': 'times', '×': 'times', '/': 'over', '<': 'is less than', '>': 'is greater than', '≤': 'is at most', '≥': 'is at least', '≠': 'is not equal to', '≈': 'is about', '→': 'goes to', '⇒': ', so', ',': ',', ';': ',', ':': ',', '!': 'factorial', 'π': 'pi', '∞': 'infinity',
  '½': 'one half', '⅓': 'one third', '⅔': 'two thirds', '¼': 'one quarter', '¾': 'three quarters', '°': 'degrees',
  cdot: 'times', times: 'times', le: 'is at most', leq: 'is at most', ge: 'is at least', geq: 'is at least', ne: 'is not equal to', neq: 'is not equal to', approx: 'is about', to: 'goes to', Rightarrow: ', so', pm: 'plus or minus', mid: 'given', cup: 'or', cap: 'and', infty: 'infinity', circ: 'degrees', quad: ',', qquad: ',', in: 'lies in', notin: 'does not lie in', subset: 'lies in', parallel: 'is parallel to', perp: 'is perpendicular to', Leftrightarrow: 'exactly when', angle: 'the angle', varphi: 'phi', Delta: 'delta', max: 'the maximum', min: 'the minimum', sum: 'the sum of', ldots: 'and so on', dots: 'and so on', cdots: 'and so on'
};
const FUNCTIONS = { sin: 'sine', cos: 'cosine', tan: 'tangent', cot: 'cotangent', arccot: 'arc cotangent', arcsin: 'arc sine', arccos: 'arc cosine', arctan: 'arc tangent', ln: 'the natural log', log: 'log', lg: 'log' };
const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], PARTS = { 2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['quarter', 'quarters'], 5: ['fifth', 'fifths'], 6: ['sixth', 'sixths'], 8: ['eighth', 'eighths'], 10: ['tenth', 'tenths'] };
const QUIET = ['left', 'right', 'displaystyle', 'limits', 'bigl', 'bigr', 'big', 'Big'];

/** `solids`: a letter before a bracket is a number there, so r(l + r) is "r times", and f(x) in the other sections is "f of x". */
export function spoken(raw, solids = false) {
  const text = String(raw).replace(/⁴⁄₃/g, '\\frac43 ').replace(/√/g, '\\sqrt ').replace(/\\[,;:! ]/g, ' ').replace(/\\[dt]frac/g, '\\frac');
  const all = text.match(/\\[a-zA-Z]+(?:\s*\{[^{}]*\})?|\d+(?:\.\d+)?|'+|\S/g)?.flatMap((x) => (/^\\(text|mathrm|operatorname)\s*\{/.test(x) ? [{ say: x.replace(/^[^{]*\{|\}$/g, '').trim() }] : x[0] === '\\' && x.includes('{') ? [x.match(/^\\[a-zA-Z]+/)[0], ...x.slice(x.indexOf('{')).match(/\\[a-zA-Z]+|\d+(?:\.\d+)?|'+|\S/g)] : [x])).filter((x) => !QUIET.includes(String(x).slice(1))) || [];
  const letters = text.replace(/\\(?:text|mathrm|operatorname)\s*\{[^{}]*\}|\\[a-zA-Z]+|_\w/g, ' '), both = (c) => c.toLowerCase() !== c.toUpperCase() && letters.includes(c.toLowerCase()) && letters.includes(c.toUpperCase()) && !(c.toLowerCase() === 'd' && /d[xt]/.test(letters));
  // "a" alone is read as an article, so it is written as a capital letter. R and r in one formula sound the same.
  const letter = (c) => `${both(c) ? (c === c.toUpperCase() ? 'big ' : 'small ') : ''}${c === 'a' ? 'A' : c}`;
  let i = 0;
  const simple = (x) => /^(\S+|d [a-z]|(big|small) \S)$/.test(x);
  const join = (list) => list.filter(Boolean).join(' ');

  /** One number, letter or {group}: the part after ^, _ and \sqrt. */
  function part() {
    const t = all[i];
    if (t === '{') { i++; return seq('}'); }
    if (t === '(') { i++; return seq(')'); }
    if (/^\d{2,}$/.test(t) && all.short) { all.splice(i, 1, t[0], t.slice(1)); return all[i++]; } // \frac12
    if (t === '-' || t === '−') { i++; return all[i] === '}' || all[i] === undefined ? 'minus' : `minus ${part()}`; }
    return one() || '';
  }
  const short = () => { all.short = true; const x = part(); all.short = false; return x; };
  function power(x) {
    if (x === 'degrees') return 'degrees';
    return x === '2' ? 'squared' : x === '3' ? 'cubed' : simple(x) || /^(minus|one|two|three|four) \S+$/.test(x) ? `to the power ${x}` : `to the power , ${x} ,`;
  }
  /** Bounds of an integral or a limit: { low, up }. */
  function bounds() {
    const out = {};
    while (all[i] === '_' || all[i] === '^') { const k = all[i++] === '_' ? 'low' : 'up'; out[k] = part(); }
    return out;
  }

  function one() {
    const t = all[i++];
    if (t === undefined) return '';
    if (typeof t === 'object') return t.say;
    if (t === '{') return seq('}');
    if (t === '[') { const inside = seq(']').split(' , '); return inside.length === 2 ? `from ${inside[0]} to ${inside[1]}` : inside.join(' '); }
    if (t === '|') { const inside = seq('|'); return `the ${/^vector (?!.*(plus|minus))/.test(inside) ? 'length' : 'absolute value'} of ${inside}`; }
    if (t[0] === '\\') {
      const w = t.slice(1);
      if (w === 'frac') {
        const a = short(), b = short();
        if (ONES[a] && PARTS[b]) return `${ONES[a]} ${PARTS[b][a === '1' ? 0 : 1]}`;
        return `${a}${simple(a) ? '' : ' ,'} over ${simple(b) || b.startsWith('the ') || /^\S+ of \S+$/.test(b) ? '' : 'the quantity '}${b}${simple(a) && simple(b) ? '' : ' ,'}`;
      }
      if (w === 'sqrt') { let n = ''; if (all[i] === '[') { i++; n = seq(']'); } return `the ${n === '3' ? 'cube' : n ? { 4: 'fourth', 5: 'fifth', 6: 'sixth' }[n] || `${n}-th` : 'square'} root of ${part()}`; }
      if (w === 'vec' || w === 'overrightarrow') return `vector ${part()}`;
      if (w === 'binom') return `C ${part()} ${part()}`;
      if (w === 'lim') { const { low } = bounds(); return low ? `the limit as ${low.replace(/ to the power plus$/, ' from the right').replace(/ to the power minus$/, ' from the left')} of` : 'the limit of'; }
      if (w === 'int') { const { low, up } = bounds(); return low ? `the integral from ${low} to ${up} of` : 'the integral of'; }
      if (FUNCTIONS[w]) { let base = '', up = ''; for (;;) { if (all[i] === '_') { i++; base = ` base ${part()}`; } else if (all[i] === '^') { i++; up = ` ${power(part())}`; } else break; } const log = /^l(og|n|g)$/.test(w), name = log && up === ' squared' ? `the square of ${FUNCTIONS[w]}${base} of` : `${FUNCTIONS[w]}${base}${up} of`; if (all[i] === '(') { i++; const inside = seq(')'); return `${name} ${log && / (plus|minus) /.test(inside) ? `the quantity ${inside} ,` : inside}`; } return name; }
      return SIGNS[w] || w;
    }
    if (SIGNS[t]) return SIGNS[t];
    if (/^\d/.test(t)) return t;
    return /^[a-zA-Z]$/.test(t) ? letter(t) : '';
  }

  /** Everything up to the closing sign. */
  function seq(end) {
    const out = [];
    let last = ''; // what stands before: 'number', 'letter', 'group' or 'sign'
    while (i < all.length) {
      const t = all[i];
      if (t === end) { i++; break; }
      if (t === '(') {
        const from = ++i, inside = seq(')'), list = all.slice(from, i).includes(',') && last !== 'letter', vectors = /^vector /.test(inside), mark = /^'+$/.test(String(all[i])) ? all[i++] : '', plain = simple(inside);
        if (mark) out.push(`the ${mark.length > 1 ? 'second derivative' : 'derivative'} of ${inside}${plain ? '' : ' ,'}`);
        else if (list) out.push(`${/^vector /.test(out.at(-1)) ? 'with coordinates ' : ''}${inside}`);
        else if (last === 'letter' && !solids && !vectors) out.push(`of ${inside}`);
        else out.push(`${['letter', 'number', 'group', 'bracket'].includes(last) ? 'times ' : ''}${plain ? '' : 'the quantity '}${inside}`);
        last = plain || mark || out.at(-1).startsWith('of ') ? 'group' : 'bracket';
        if (all[i] === '^') { i++; out.push(plain || mark ? '' : ',', power(part())); }
        continue;
      }
      if (t === '^') { i++; const x = part(); out.push(power(x)); if (last !== 'letter') last = 'group'; continue; }
      if (t === '_') {
        i++;
        const x = part(), name = `S_${x.replace(/^(big|small) /, '')}`, before = out.at(-1);
        if (solids && AREAS[name] && /S$/.test(before)) out[out.length - 1] = `${/^\d+$/.test(out.at(-2)) ? 'times ' : ''}${AREAS[name]}`;
        else if (/^[CA]$/.test(before) && all[i] === '^' && /^\d+$/.test(x)) { i++; out[out.length - 1] = `the number of ${before === 'C' ? 'combinations' : 'arrangements'} of ${part()} from ${x}`; last = 'group'; } else out.push(x);
        continue;
      }
      if (/^'+$/.test(String(t))) { i++; out.push(t.length > 1 ? 'double prime' : 'prime'); continue; }
      const mixed = last === 'number' && t === '\\frac', x = one(); // 8⅔ is "8 and two thirds"
      const operand = !['sign', '', 'word'].includes(last);
      if (last === 'bracket' && /^[\w\\½⅓⅔¼¾π]/.test(String(t)) && !SIGNS[t.slice?.(1)]) out.push(t === 'd' ? ',' : ', times'); else if (operand && /^the /.test(x)) out.push('times');
      out.push(mixed && /^(one|two|three|four|five|six|seven|eight|nine) /.test(x) ? `and ${x}` : x);
      last = typeof t === 'object' ? 'word' : /^\d/.test(t) ? 'number' : t === '|' ? 'group' : /^[a-zA-Zπ]$/.test(t) ? (/^[xπ]$/.test(t) ? 'number' : 'letter') : t === '\\pi' || t === '\\frac' || t === '\\sqrt' || t === '{' ? 'group' : /^[½⅓⅔¼¾]$/.test(t) ? 'group' : 'sign';
    }
    return join(out);
  }
  return seq().replace(/\s+/g, ' ').replace(/\b([fgh]) to the power minus 1\b/g, '$1 inverse').replace(/ of (?=equals|plus)| of$/g, ' ').replace(/ +/g, ' ').replace(/ ,/g, ',').replace(/,+/g, ',').replace(/^,\s*|,\s*$/g, '').trim();
}

const DIGITS = '₀₁₂₃₄₅₆₇₈₉';
/** Signs that stand in a sentence outside a formula. */
const signs = (s) => s
  .replace(/π/g, ' pi ').replace(/²/g, ' squared').replace(/³/g, ' cubed').replace(/√/g, ' the square root of ')
  .replace(/½/g, ' one half ').replace(/[₀-₉]/g, (c) => ` ${DIGITS.indexOf(c)}`).replace(/°/g, ' degrees').replace(/(\d)%/g, '$1 percent')
  .replace(/(^|[\s(])[−-](?=\d)/g, '$1minus ').replace(/\s*[·×]\s*/g, ' times ').replace(/ = /g, ' equals ').replace(/ [−–] /g, ' minus ').replace(/ \+ /g, ' plus ');
/** A sentence for the voice: the formulas between dollar signs become words. */
export const spokenText = (say) => signs(String(say).replace(/\$([^$]+)\$/g, (_, f) => spoken(f))).replace(/\s+/g, ' ').replace(/\b(vectors?) vector\b/g, '$1').replace(/ ([.,;:?!])/g, '$1').trim();
