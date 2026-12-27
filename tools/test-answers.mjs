// Checks how the site reads and compares answers: node tools/test-answers.mjs
// 1. numbers and formulas typed by a student, 2. every question of every ready topic takes its own answer and not the number next to it, 3. formulas in words for the voice.
import fs from 'node:fs';

// the parts of a browser that the modules need
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i], get length() { return m.size; } }; };
Object.assign(globalThis, { sessionStorage: memory(), localStorage: memory(), location: { hostname: 'localhost', search: '?demo', hash: '' }, document: { addEventListener() {}, body: {} } });
globalThis.addEventListener ??= () => {};
globalThis.fetch = async (url) => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(url, 'utf8')) });

const Q = await import('../solids/questions.js'), { sameFormula } = await import('../assets/formula.js'), { spoken } = await import('../assets/spoken.js');
const { allGroups } = await import('../solids/topics.js'), { loadSections } = await import('../assets/sections.js'), { plain } = await import('../assets/ui.js');
let n = 0, bad = 0;
const is = (name, got, want = true) => { n++; if (got !== want) { bad++; console.log(`FAIL ${name}: ${got}, not ${want}`); } };

for (const [text, unit, want] of [['15^2', '', null], ['15 kg', '', null], ['15abc', 'm/s', null], ['3 4', '', null], ['', '', null], ['1/0', '', null], ['30 cm3', 'π cm²', null],
  ['15 m/s', 'm/s', 15], ['5 m/s^2', 'm/s²', 5], ['30π', 'π cm²', 30], ['30 cm^2', 'π cm²', 30], ['120°', '°', 120], ['1/2', '', 0.5], ['1 1/2', '', 1.5], ['4,5', '', 4.5], ['35%', '', 0.35], ['−3', '', -3], ['12 000', '', 12000]]) is(`reads "${text}"`, Q.parseNumber(text, unit), want);
for (const [a, b, want, shift] of [['(\\sqrt{x})^2+4', 'x+4', false], ['2(x+1)', '2x+2', true], ['x^(2/3)', '\\sqrt[3]{x^2}', true], ['\\ln x', '\\ln|x|', false], ['\\ln|x|+3', '\\ln|x|', true, true]]) is(`${a} and ${b}`, sameFormula(a, b, shift), want);

await loadSections();
for (const t of allGroups().flatMap(([, all]) => all)) for (const q of Q.questions(t.id)) {
  const a = Q.answerOf(q);
  if (Q.optionsOf(q) || Q.isFind(q)) continue;
  if (typeof a === 'string') { is(`${q.id}: ${a}`, Q.check(q, a).ok); continue; }
  for (const text of [String(a), plain(Q.answerText(q)), ...(Number.isInteger(a) ? [] : [a.toFixed(2)])]) { const v = Q.parseNumber(text, Q.unitOf(q)); is(`${q.id}: ${text}`, v !== null && Q.check(q, v).ok); }
  is(`${q.id}: not ${a + 1} and ${a - 1}`, Q.check(q, a + 1).ok || Q.check(q, a - 1).ok, false);
}

is('voice, Solids', spoken('S_T = πr(l + r)', true), 'the total area equals pi r times the quantity l plus r');
is('voice, LaTeX', spoken('f\'(x) = \\frac{1}{\\sqrt{x}}'), 'f prime of x equals 1 over the square root of x');
is('voice, integral', spoken('\\int_0^3 x^2\\,dx = 9'), 'the integral from 0 to 3 of x squared d x equals 9');

console.log(bad ? `${bad} of ${n} checks failed.` : `All ${n} checks of the answers passed.`);
process.exit(bad ? 1 : 0);
