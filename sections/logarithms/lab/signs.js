// The rounds of a game from the LogLab page of Sanzhar and Beibarys. lab.html draws them.
import { integer, pick } from './random.js';

const BASES = [
  { tex: '2', value: 2, powers: [0, 1, 2, 3] }, { tex: '3', value: 3, powers: [0, 1, 2] },
  { tex: '\\frac{1}{2}', value: 1 / 2, powers: [0, -1, -2, -3] }, { tex: '\\frac{1}{3}', value: 1 / 3, powers: [0, -1, -2] },
];
const SIGNS = [{ tex: '<', up: false, closed: false }, { tex: '>', up: true, closed: false }, { tex: '\\le', up: false, closed: true }, { tex: '\\ge', up: true, closed: true }];

export function createRound(random) {
  const base = pick(random, BASES);
  const sign = pick(random, SIGNS);
  const c = pick(random, base.powers);
  const p = integer(random, -3, 3);
  const edge = p + Math.round(base.value ** c);
  const right = (base.value > 1) === sign.up; // the solution goes to the right of the edge
  const solution = right
    ? { from: edge, to: Infinity, fromClosed: sign.closed, toClosed: false }
    : { from: p, to: edge, fromClosed: false, toClosed: sign.closed };
  const inside = p === 0 ? 'x' : `(x ${p < 0 ? '+' : '-'} ${Math.abs(p)})`;
  return {
    tex: `\\log_{${base.tex}} ${inside} ${sign.tex} ${c}`,
    solution,
    ticks: Array.from({ length: edge - p + 5 }, (_, i) => p - 2 + i),
    why: `$${c} = \\log_{${base.tex}} ${edge - p}$. The base is ${base.value > 1 ? 'greater than $1$, so the sign stays' : 'less than $1$, so the sign changes'}. The domain is $x > ${p}$.`,
    // Infinity is never included, so a square bracket next to it is a mistake too.
    check: (answer) => ['from', 'to', 'fromClosed', 'toClosed'].every((key) => answer[key] === solution[key]),
  };
}

const label = (x) => ({ [Infinity]: '+∞', [-Infinity]: '−∞' })[x] ?? String(x).replace('-', '−');
export const intervalText = ({ from, to, fromClosed, toClosed }) => `${fromClosed ? '[' : '('}${label(from)}, ${label(to)}${toClosed ? ']' : ')'}`;
