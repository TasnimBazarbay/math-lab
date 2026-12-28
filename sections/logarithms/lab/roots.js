// The rounds of a game from the LogLab page of Sanzhar and Beibarys. lab.html draws them.
import { integer, pick, shuffle } from './random.js';

const signed = (n, tail = '') => (n === 0 ? '' : ` ${n < 0 ? '-' : '+'} ${tail && Math.abs(n) === 1 ? '' : Math.abs(n)}${tail}`);
const shifted = (p) => (p === 0 ? 'x' : `(x${signed(-p)})`);
const linear = (k, n) => `${k === 1 ? '' : k === -1 ? '-' : k}x${signed(n)}`;

/** log(x - p) + log(x - q) = c: the second root always falls outside the domain. */
function sum(random) {
  const [b, c] = pick(random, [[2, 2], [2, 3], [2, 4], [3, 2], [3, 3]]);
  const n = b ** c;
  const u = pick(random, Array.from({ length: n }, (_, i) => i + 1).filter((d) => n % d === 0 && d * d !== n));
  const p = integer(random, -3, 3);
  const q = p + u - n / u;
  return {
    tex: `\\log_{${b}} ${shifted(p)} + \\log_{${b}} ${shifted(q)} = ${c}`,
    roots: [p + u, p - n / u],
    valid: [true, false],
    why: `The domain is $x > ${Math.max(p, q)}$.`,
  };
}

/** log(x^2 + mx) = c: both roots are good even though one of them is negative. */
function square(random) {
  const [b, c] = pick(random, [[2, 2], [2, 3], [2, 4], [3, 2], [3, 3]]);
  const n = b ** c;
  const u = pick(random, Array.from({ length: n }, (_, i) => i + 1).filter((d) => n % d === 0 && d * d !== n));
  return {
    tex: `\\log_{${b}} (x^2${signed(n / u - u, 'x')}) = ${c}`,
    roots: [u, -n / u],
    valid: [true, true],
    why: `For both numbers the expression under the logarithm equals $${b}^${c} = ${n} > 0$.`,
  };
}

/** log f = log g, where f = g at two points: each one is a root only if g is positive there. */
function sameBase(random) {
  for (;;) {
    const [r, s] = [integer(random, -5, 6), integer(random, -5, 6)];
    const [k, n] = [pick(random, [-3, -2, -1, 1, 2, 3]), integer(random, -9, 9)];
    const g = (x) => k * x + n;
    if (r === s || g(r) === 0 || g(s) === 0) continue;
    const b = pick(random, [2, 3, 5]);
    return {
      tex: `\\log_{${b}} (x^2${signed(k - r - s, 'x')}${signed(n + r * s)}) = \\log_{${b}} (${linear(k, n)})`,
      roots: [r, s],
      valid: [g(r) > 0, g(s) > 0],
      why: `Substitute into $${linear(k, n)}$: for $x = ${r}$ it is $${g(r)}$, for $x = ${s}$ it is $${g(s)}$. It must be positive.`,
    };
  }
}

export function createRound(random) {
  const round = pick(random, [sum, square, sameBase, sameBase])(random);
  const order = shuffle(random, [0, 1]);
  const valid = order.map((i) => round.valid[i]);
  return { tex: round.tex, candidates: order.map((i) => round.roots[i]), why: round.why, check: (answers) => answers.length === 2 && answers.every((value, i) => value === valid[i]) };
}
