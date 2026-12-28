// The rounds of a game from the LogLab page of Sanzhar and Beibarys. lab.html draws them.
import { integer, pick, shuffle } from './random.js';

const SIZE = 6;
const BASES = [[2, 6], [3, 4], [4, 3], [5, 3], [10, 3]]; // base and the largest exponent used

/** A true statement a^c = b written as a power and as a logarithm. */
function definitionPair(random) {
  const [a, most] = pick(random, BASES);
  const inverse = a <= 3 && random() < 0.3; // base 1/2 or 1/3
  const c = integer(random, 1, most) * (random() < 0.4 ? -1 : 1);
  const size = a ** Math.abs(c);
  const whole = inverse ? c < 0 : c > 0;
  const base = inverse ? `\\frac{1}{${a}}` : `${a}`;
  const b = whole ? `${size}` : `\\frac{1}{${size}}`;
  return { key: `${base}|${c}`, left: `${inverse ? `\\left(${base}\\right)` : base}^{${c}} = ${b}`, right: `\\log_{${base}} ${b} = ${c}` };
}

/** log_2 of x^p y^q and its expansion. */
function propertyPair(random) {
  const p = integer(random, 1, 4);
  const q = integer(random, -3, 3);
  const power = (name, n) => (n === 1 ? name : `${name}^{${n}}`);
  const term = (name, n) => `${n === 1 ? '' : n}\\log_{2} ${name}`;
  const x = power('x', p);
  const y = power('y', Math.abs(q));
  let inside = x;
  if (q > 0) inside = `(${x} ${y})`;
  if (q < 0) inside = `\\frac{${x}}{${y}}`;
  let right = term('x', p);
  if (q !== 0) right += ` ${q > 0 ? '+' : '-'} ${term('y', Math.abs(q))}`;
  else if (p === 1) return null; // both sides would look the same
  return { key: `${p}|${q}`, left: `\\log_{2} ${inside}`, right };
}

export function createRound(random, topic) {
  const make = topic === 'properties' ? propertyPair : definitionPair;
  const pairs = new Map();
  while (pairs.size < SIZE) {
    const pair = make(random);
    if (pair) pairs.set(pair.key, pair);
  }
  const lefts = [...pairs.values()];
  const rights = shuffle(random, lefts);
  return { left: lefts.map((pair) => pair.left), right: rights.map((pair) => pair.right), check: (l, r) => lefts[l].key === rights[r].key };
}
