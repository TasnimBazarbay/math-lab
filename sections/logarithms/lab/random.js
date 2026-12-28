// From the LogLab page of Sanzhar and Beibarys.
export const integer = (random, from, to) => from + Math.floor(random() * (to - from + 1));
export const pick = (random, list) => list[integer(random, 0, list.length - 1)];
export function shuffle(random, list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = integer(random, 0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
