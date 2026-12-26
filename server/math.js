// Cleans formulas in the answers of the AI and finds wrong calculations in them.
const UP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', n: 'ⁿ' };

/** LaTeX and other special signs become ordinary text: \frac{1}{2} → 1/2, x^2 → x². */
export function tidy(s) {
  const wrap = (x) => (/^[\w.πⁿ²³]+$/.test(x.trim()) ? x.trim() : `(${x.trim()})`);
  s = s.replace(/【[^】]*】/g, '').replace(/\\[()[\]]/g, '').replace(/\${1,2}([^$\n]+)\${1,2}/g, '$1').replace(/\\(?:left|right|displaystyle|,|;|!|quad)/g, ' ').replace(/\\(?:text|mathrm|mathbf|boxed)\{([^{}]*)\}/g, '$1');
  s = s.replace(/\\(?:cdot|times)\s*/g, '· ').replace(/\\pi(?![a-z])/g, 'π').replace(/\\approx/g, '≈').replace(/\\int/g, '∫').replace(/\\(?:infty|infinity)/g, '∞').replace(/\\(?:to|rightarrow|Rightarrow)(?![a-z])/g, '→').replace(/\\(?:leq?)(?![a-z])/g, '≤').replace(/\\(?:geq?)(?![a-z])/g, '≥').replace(/\\neq?(?![a-z])/g, '≠').replace(/\\(sin|cos|tan|cot|arcsin|arccos|arctan|ln|log|lim|max|min)(?![a-z])/g, '$1').replace(/\\(?:circ|degree)/g, '°').replace(/\\pm/g, '±').replace(/\^\{?°\}?/g, '°').replace(/\^\{?([0-3n])\}?(?!\d)/g, (_, n) => UP[n]);
  for (let i = 0; i < 4; i++) s = s.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, (_, a, b) => `${wrap(a)}/${wrap(b)}`).replace(/\\sqrt\{([^{}]*)\}/g, (_, a) => `√${wrap(a)}`);
  return s.replace(/_\{([^{}]*)\}/g, '_$1').replace(/<br\s*\/?>/g, ' ').replace(/[ \t]+$/gm, '').trim();
}

/** Value of "2π · 3 · 5", "√(3² + 4²)" or "120 : 15". Returns null when it is not pure arithmetic. */
function value(src) {
  const s = src.replace(/\s+/g, ''); let i = 0;
  if (!s) return null;
  const atom = () => {
    let v;
    if (s[i] === '√') { i++; v = atom(); return v === null || v < 0 ? null : Math.sqrt(v); }
    if (s[i] === '(') { i++; v = sum(); if (v === null || s[i++] !== ')') return null; }
    else if (s[i] === 'π') { i++; v = Math.PI; }
    else if ('½⅓⅔¼¾'.includes(s[i] || ' ')) v = { '½': 1 / 2, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 1 / 4, '¾': 3 / 4 }[s[i++]];
    else { const m = /^\d+(?:\.\d+)?/.exec(s.slice(i)); if (!m) return null; i += m[0].length; v = Number(m[0]); }
    if (s[i] === '²') { i++; v **= 2; } else if (s[i] === '³') { i++; v **= 3; }
    return v;
  };
  const product = () => {
    let v = atom();
    while (v !== null && i < s.length) {
      const c = s[i], times = '·×*'.includes(c), by = ':/÷'.includes(c);
      if (times || by) i++; else if (!'(√π'.includes(c)) break; // 2π and 2(3 + 4)
      const w = atom(); if (w === null) return null;
      v = by ? v / w : v * w;
    }
    return v;
  };
  const sum = () => {
    let v = product();
    while (v !== null && '+-−–'.includes(s[i] || ' ')) { const plus = s[i++] === '+', w = product(); if (w === null) return null; v += plus ? w : -w; }
    return v;
  };
  const v = sum();
  return i === s.length && Number.isFinite(v) ? v : null;
}

const UNIT = /(?<=[\dπ²³)\s])(?:mm|cm|dm|km|m|°)[²³]?(?![a-zA-Z])/g, SIGNS = '[\\d.π½⅓⅔¼¾√()²³·×*:/÷+\\-−–\\s]';
const START = new RegExp(`^${SIGNS}+`), END = new RegExp(`(?:^|[:;,]\\s|[a-z]{2,}\\s)(\\s*[\\d√(π½⅓⅔¼¾]${SIGNS}*)$`);
const HAS_SIGN = /[·×*:/÷+\-−–√²³½⅓⅔¼¾(]/;
/** The calculations in a text that are not true, for example ["3 · 4 = 14"]. Lines with letters are left alone. */
export function wrongSums(text) {
  const bad = [];
  // 0,922 and 5,12 are decimals. 1,250 is a decimal only in a Russian or Kazakh text
  text = text.replace(/(?<![\d.,])0,(?=\d)/g, '0.').replace(/(?<![\d.,])(\d+),(?=(?:\d{1,2}|\d{4,})(?![\d,]))/g, '$1.');
  if (/[а-я]{3}/i.test(text)) text = text.replace(/(?<![\d.,])(\d+),(?=\d{3}(?![\d,]))/g, '$1.');
  for (const line of text.replace(/\*\*|`/g, '').replace(/(\d)[,\u202f ](?=\d{3}(?!\d))/g, '$1').replace(/⁴⁄₃/g, '(4/3)').split('\n')) {
    const parts = line.replace(/^\s*[-•*]\s+/, '').replace(/\|/g, ' ; ').replace(UNIT, '').split(/[=≈]/);
    for (let i = 0; i + 1 < parts.length; i++) {
      const a = parts[i], b = parts[i + 1];
      const left = (i && value(a) !== null ? a : END.exec(a)?.[1])?.trim();
      let right = START.exec(b)?.[0] || '';
      const rest = b.slice(right.length); // after the number: the end, a comma or a word, but not a letter of a formula
      if (rest && !/^(?:[,;!?)]|[a-z]{2,})/i.test(rest)) continue;
      right = right.trim().replace(/[.:]$/, '');
      if (!left || !right || !(HAS_SIGN.test(left) || HAS_SIGN.test(right))) continue;
      const x = value(left), y = value(right);
      if (x !== null && y !== null && Math.abs(x - y) > Math.max(0.011, Math.abs(x) * 0.006)) bad.push(`${left} = ${right}`);
    }
  }
  return [...new Set(bad)];
}

/** The steps of a lesson plan must take as long as the teacher asked. Returns [] or a sentence about the difference. */
export function wrongMinutes(text, message) {
  const asked = Number(/(\d+)\s*[-‑–]?\s*(?:min|мин)/i.exec(message)?.[1]);
  const all = [...text.matchAll(/\((?:about |~)?(\d+)\s*(?:min|мин)[a-zа-яәғқңөұүһі]*\.?\)/gi)].map((m) => Number(m[1])).filter((n) => n !== asked), steps = [];
  const add = (list) => list.reduce((a, b) => a + b, 0);
  // a step of 10 minutes with parts of 2, 5 and 3 minutes counts once
  for (let i = 0; i < all.length; i++) {
    steps.push(all[i]);
    for (let k = i + 3; k <= all.length && add(all.slice(i + 1, k)) <= all[i]; k++) if (add(all.slice(i + 1, k)) === all[i]) { i = k - 1; break; }
  }
  if (!asked || all.length < 2 || add(all) === asked || add(steps) === asked) return [];
  return [`the steps take ${steps.join(' + ')} = ${add(steps)} minutes, but the plan is for ${asked} minutes`];
}
