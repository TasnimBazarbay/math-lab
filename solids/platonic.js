// The five regular polyhedra: corner points and the numbers students compare.
const GOLD = (1 + Math.sqrt(5)) / 2;
const signs = (f) => [1, -1].flatMap((a) => [1, -1].flatMap((b) => f(a, b)));
export const PLATONIC = {
  tetra: { name: 'Tetrahedron', V: 4, E: 6, F: 4, face: 'triangle', at: 3, pts: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]] },
  cube: { name: 'Cube', V: 8, E: 12, F: 6, face: 'square', at: 3, pts: signs((a, b) => [[a, b, 1], [a, b, -1]]) },
  octa: { name: 'Octahedron', V: 6, E: 12, F: 8, face: 'triangle', at: 4, pts: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] },
  dodeca: { name: 'Dodecahedron', V: 20, E: 30, F: 12, face: 'pentagon', at: 3, pts: [...signs((a, b) => [[a, b, 1], [a, b, -1]]), ...signs((a, b) => [[0, a / GOLD, b * GOLD], [a / GOLD, b * GOLD, 0], [b * GOLD, 0, a / GOLD]])] },
  icosa: { name: 'Icosahedron', V: 12, E: 30, F: 20, face: 'triangle', at: 5, pts: signs((a, b) => [[0, a, b * GOLD], [a, b * GOLD, 0], [b * GOLD, 0, a]]) }
};
