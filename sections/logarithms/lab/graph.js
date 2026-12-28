// The rounds of a game from the LogLab page of Sanzhar and Beibarys. lab.html draws them.
import { pick, shuffle } from './random.js';

const BASES = [2, 3, 4, 5].flatMap((n) => [{ value: n, tex: `${n}` }, { value: 1 / n, tex: `\\frac{1}{${n}}`, n }]);

export function createRound(random) {
  const base = pick(random, BASES);
  const mirror = BASES.find((other) => Math.abs(other.value * base.value - 1) < 1e-9); // the most tempting mistake
  const others = shuffle(random, BASES.filter((other) => other !== base && other !== mirror)).slice(0, 2);
  const options = shuffle(random, [base, mirror, ...others]);
  return {
    base: base.value,
    tex: base.tex,
    point: base.value > 1 ? [base.value, 1] : [base.n, -1],
    options: options.map((option) => `y = \\log_{${option.tex}} x`),
    check: (index) => options[index] === base,
  };
}
