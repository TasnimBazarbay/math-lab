// Prism, cuboid, pyramid, truncated pyramid, regular polyhedra.
import { PLATONIC } from './platonic.js';
import { exact, fmt, NO_BASES, sizes, steps, tex } from './text.js';

const WORD = { 3: 'triangular', 4: 'square', 5: 'pentagonal', 6: 'hexagonal', 8: 'octagonal' };
const SHAPE = { 3: 'triangle', 4: 'square', 5: 'pentagon', 6: 'hexagon', 8: 'octagon' };
const sidesParam = { k: 'n', label: 'Base', v: 4, options: [[3, 'Triangle'], [4, 'Square'], [5, 'Pentagon'], [6, 'Hexagon'], [8, 'Octagon']] };
const baseArea = (n, a) => (n * a * a) / (4 * Math.tan(Math.PI / n));
const clean = (n) => +n.toFixed(9); // 5, not 5.000000000000001
const apo = (v) => clean(Math.hypot(v.h, v.a / (2 * Math.tan(Math.PI / (v.n || 4)))));
const apoF = (v) => clean(Math.hypot(v.h, (v.a - v.b) / (2 * Math.tan(Math.PI / (v.n || 4)))));

const prism = {
  id: 'prism', name: 'Prism', type: 'prism',
  intro: 'A prism has two equal bases in parallel planes. Its other faces are parallelograms.',
  params: [sidesParam, { k: 'a', label: 'Base side', sym: 'a', min: 1, max: 8, step: 0.5, v: 3 }, { k: 'h', label: 'Height', sym: 'h', min: 1, max: 12, step: 0.5, v: 5 }],
  terms: [
    ['Bases', 'Two equal polygons in parallel planes.'],
    ['Side faces', 'The parallelograms that join the bases.'],
    ['Height', 'The distance between the planes of the bases.'],
    ['Right prism', 'Its side edges are perpendicular to the bases. Then the side faces are rectangles, and the height equals a side edge.'],
    ['Regular prism', 'A right prism with a regular polygon as its base.'],
    ['Diagonal', 'A segment that joins two corners which are not in one face.']],
  pins: [
    { title: 'Base', text: 'One of two equal polygons. The bases lie in parallel planes.', at: (s, g) => g.faces.at(-1).c.toArray() },
    { title: 'Side face', text: 'In a right prism every side face is a rectangle.', at: (s, g) => g.faces[0].c.toArray() },
    { title: 'Side edge', text: 'All side edges are equal and parallel. In a right prism they are as long as the height.', at: (s, g) => [g.verts[1].x, s.h * 0.2, g.verts[1].z] }],
  shorts: [
    { id: 'what', title: 'What a prism is', steps: steps([
      ['A prism has two equal bases in parallel planes.', { side: 0.2, az: 0.9 }],
      ['Side faces join the bases. In any prism they are parallelograms.', { side: 1, ...NO_BASES }],
      ['In a right prism the side edges are perpendicular to the bases, so the side faces are rectangles.', { top: 1, bottom: 1, el: 0.15 }]]) },
    { id: 'names', title: 'The base gives the name', steps: steps([
      ['The base is a triangle, so this is a triangular prism.', { az: 0.9 }, { set: { n: 3 } }],
      ['A square base makes a square prism.', { az: 0.4 }, { set: { n: 4 } }],
      ['A hexagon makes a hexagonal prism.', { az: 0.9 }, { set: { n: 6 } }]]) },
    { id: 'count', title: 'Corners, edges, faces', v: { n: 6 }, steps: steps([
      ['Take a prism with n sides in the base. Here n is 6.', { el: 0.7 }],
      ['Each base has n corners, so there are 2n corners.', { side: 0.15 }, { math: 'V = 2n' }],
      ['There are n edges in each base and n side edges: 3n in all.', { side: 0.5 }, { math: 'E = 3n' }],
      ['There are n side faces and two bases.', { side: 1 }, { math: 'F = n + 2' }]]) },
    { id: 'net', title: 'Unfold the net', steps: steps([
      ['Cut the prism along one side edge.', { az: 0.9 }],
      ['Open the side faces into one strip. The bases open like lids.', { unfold: 1 }],
      ['The area of the surface is the area of this net.']]) },
    { id: 'lateral', title: 'Lateral area', steps: steps([
      ['Open the side without the bases.', { unfold: 1, ...NO_BASES }],
      ['It is one long rectangle. Its height is h.'],
      ['Its width is all sides of the base together, the perimeter P.'],
      ['So the lateral area is the perimeter times the height.', {}, { math: 'S_L = Ph' }]]) },
    { id: 'total', title: 'Total area', steps: steps([
      ['The strip is the lateral area.', { ...NO_BASES }, { set: { unfold: 1 }, math: 'Ph' }],
      ['Add two equal bases.', { top: 1, bottom: 1, side: 0.2 }, { math: '2S_B' }],
      ['Together they make the total area.', { side: 1 }, { math: 'S_T = Ph + 2S_B' }]]) }],
  formulas: [['Lateral area', 'S_L = Ph', 'lateral'], ['Total area', 'S_T = Ph + 2S_B', 'total'], ['Corners, edges, faces', '2n, 3n, n + 2', 'count']],
  example: { task: 'A regular triangular prism has base side 4 cm and height 10 cm. Find its lateral area.', steps: ['The base is a triangle, so P = 3 · 4 = 12 cm.', 'S = Ph = 12 · 10.', 'The lateral area is 120 cm².'] },
  tools: [{ label: 'Cut across', on: { slice: 1 } }],
  calc: (v) => { const P = v.n * v.a, B = baseArea(v.n, v.a); return [['Lateral area', `${v.n} · ${v.a} · ${v.h}`, `${fmt(P * v.h)} cm²`], ['Total area', `${fmt(P * v.h)} + 2 · ${fmt(B)}`, `${fmt(P * v.h + 2 * B)} cm²`]]; },
  ggb: (v) => [`a=Slider(1,8,0.5)`, `h=Slider(1,12,0.5)`, `SetValue(a,${v.a})`, `SetValue(h,${v.h})`, `base=Polygon((0,0),(a,0),${v.n})`, 'solid=Prism(base,h)'],
  wolfram: (v) => `surface area of regular ${v.n}-sided prism edge ${v.a} height ${v.h}`,
  kinds: {
    lateral: {
      name: 'Lateral area', unit: 'cm²', sizes: sizes('n a h', [3, 4, 10], [6, 3, 5], [4, 5, 8], [5, 4, 7], [6, 5, 9], [3, 7, 6]),
      text: (v) => `A regular ${WORD[v.n]} prism has base side ${v.a} cm and height ${v.h} cm. Find its lateral area.`,
      answer: (v) => v.n * v.a * v.h, work: (v) => `P = ${v.n} · ${v.a} = ${v.n * v.a} cm, S = ${v.n * v.a} · ${v.h} = ${v.n * v.a * v.h}`,
      wrong: (v) => ({
        oneFace: [v.a * v.h, 'Counted one side face', [[`${v.a} · ${v.h} is the area of one side face, shown in red.`, { one: 1 }], ['Open the prism and count the side faces.', { unfold: 1, ...NO_BASES }], [`There are ${v.n} of them, so take ${v.n} · ${v.a} as the width.`, { one: 0 }]]],
        perimeter: [v.n * v.a, 'Stopped at the perimeter', [[`${v.n * v.a} cm is the perimeter of the base.`, { side: 0.2, el: 0.8 }], ['It is only the width of the opened side.', { side: 1, unfold: 1, ...NO_BASES }], [`Now multiply it by the height ${v.h} cm.`]]] }),
      look: () => [['Open the prism. We need only the side.', { unfold: 1, ...NO_BASES }], ['Its width is the perimeter of the base, its height is h.']]
    },
    total: {
      name: 'Total area', unit: 'cm²', sizes: sizes('n a h', [4, 3, 5], [4, 7, 5], [4, 5, 6], [4, 6, 9], [4, 2, 7]),
      text: (v) => `The base of a right prism is a square with side ${v.a} cm. The height is ${v.h} cm. Find the total surface area.`,
      answer: (v) => 4 * v.a * v.h + 2 * v.a * v.a, work: (v) => `4 · ${v.a} · ${v.h} + 2 · ${v.a}² = ${4 * v.a * v.h} + ${2 * v.a * v.a} = ${4 * v.a * v.h + 2 * v.a * v.a}`,
      wrong: (v) => ({
        noBases: [4 * v.a * v.h, 'Forgot the bases', [[`${4 * v.a * v.h} cm² is only the side.`, { unfold: 1, ...NO_BASES }], ['Total area also needs the two bases, shown in red.', { top: 1, bottom: 1, topBad: 1, bottomBad: 1 }], [`Each base is ${v.a}² = ${v.a * v.a} cm².`, { topBad: 0, bottomBad: 0 }]]],
        oneBase: [4 * v.a * v.h + v.a * v.a, 'Counted one base', [['Open the prism and count the bases.', { unfold: 1 }], ['You counted one. The red one is missing.', { bottomBad: 1 }], [`Two bases give 2 · ${v.a}² = ${2 * v.a * v.a} cm².`, { bottomBad: 0 }]]],
        volume: [v.a * v.a * v.h, 'Found the volume', [[`${v.a}² · ${v.h} is the volume. It tells how much fits inside.`, { fill: 1 }], ['The question asks about the surface. Empty the prism and open it.', { fill: 0 }], ['Add up these flat shapes.', { unfold: 1 }]]] }),
      look: (v) => [['Open the prism.', { unfold: 1 }], [`The strip is 4 · ${v.a} wide and ${v.h} high.`, { ...NO_BASES }], ['Then add two squares.', { top: 1, bottom: 1 }]]
    },
    height: {
      name: 'Find the height', unit: 'cm', sizes: sizes('n a h', [3, 5, 8], [4, 6, 5], [6, 2, 9], [5, 3, 4], [6, 4, 7]),
      text: (v) => `The lateral area of a regular ${WORD[v.n]} prism is ${v.n * v.a * v.h} cm². The base side is ${v.a} cm. Find the height.`,
      answer: (v) => v.h, work: (v) => `P = ${v.n * v.a} cm, h = ${v.n * v.a * v.h} : ${v.n * v.a} = ${v.h}`,
      wrong: (v) => ({ oneSide: [v.n * v.h, 'Divided by one side of the base', [['Open the side of the prism.', { unfold: 1, ...NO_BASES }], [`You divided by one side, ${v.a} cm. That is the red part only.`, { one: 1 }], [`The full width is the perimeter: ${v.n} · ${v.a} = ${v.n * v.a} cm.`, { one: 0 }]]] }),
      look: () => [['Open the side. It is a rectangle.', { unfold: 1, ...NO_BASES }], ['Divide its area by its width, the perimeter.']]
    },
    edges: {
      name: 'Count the edges', unit: 'edges', sizes: sizes('n a h', [3, 4, 6], [5, 3, 5], [6, 3, 5], [8, 2, 5]),
      text: (v) => `How many edges does ${v.n === 8 ? 'an' : 'a'} ${WORD[v.n]} prism have?`,
      answer: (v) => 3 * v.n, work: (v) => `3 · ${v.n} = ${3 * v.n}`,
      wrong: (v) => ({
        corners: [2 * v.n, 'Counted the corners', [[`${2 * v.n} is the number of corners, or the edges of the two bases.`, { side: 0.12, el: 0.7 }], [`Do not forget the ${v.n} side edges.`, { side: 0.6 }]]],
        faces: [v.n + 2, 'Counted the faces', [[`${v.n + 2} is the number of faces: ${v.n} sides and 2 bases.`, { az: 1.2 }], ['An edge is a segment where two faces meet.', { side: 0.3 }]]] }),
      look: (v) => [[`Each base has ${v.n} edges.`, { side: 0.12, el: 0.7 }], [`There are ${v.n} more edges between the bases.`, { side: 0.6 }]]
    }
  },
  first: [['lateral', 0], ['total', 0], ['height', 0], ['edges', 2], ['lateral', 1]]
};

const T3 = (v) => v.a * v.b + v.b * v.c + v.a * v.c;
const cuboid = {
  id: 'cuboid', name: 'Cuboid', type: 'cuboid',
  intro: 'A cuboid (rectangular parallelepiped) is a right prism with a rectangle as its base. A cube is a cuboid with equal edges.',
  params: [{ k: 'a', label: 'Length', sym: 'a', min: 1, max: 10, step: 0.5, v: 5 }, { k: 'b', label: 'Width', sym: 'b', min: 1, max: 10, step: 0.5, v: 3 }, { k: 'c', label: 'Height', sym: 'c', min: 1, max: 10, step: 0.5, v: 4 }],
  terms: [
    ['Parallelepiped', 'A solid with six faces. Opposite faces are equal and parallel, and every face is a parallelogram.'],
    ['Cuboid', 'A parallelepiped where all faces are rectangles.'],
    ['Cube', 'A solid with six square faces. A cube with edge 1 is a unit cube.'],
    ['Diagonal', 'A segment between two corners that are not in one face. A cuboid has four equal diagonals.']],
  pins: [
    { title: 'Face', text: 'A cuboid has 6 faces. Opposite faces are equal.', at: (s, g) => g.faces[0].c.toArray() },
    { title: 'Edge', text: 'There are 12 edges: four of length a, four of length b and four of length c.', at: (s) => [s.a / 2, 0, s.b / 2] },
    { title: 'Corner', text: 'There are 8 corners. Three edges meet in each one at right angles.', at: (s) => [-s.a / 2, s.c / 2, s.b / 2] }],
  shorts: [
    { id: 'what', title: 'What a cuboid is', steps: steps([
      ['A cuboid has six faces, and all of them are rectangles.', { az: 0.9 }],
      ['Opposite faces are equal and parallel.', { side: 0.25 }],
      ['Three edges meet in every corner: a, b and c.', { side: 1, az: 0.55 }]]) },
    { id: 'net', title: 'Unfold the net', steps: steps([
      ['Cut the cuboid along some edges.', { az: 0.9 }], ['Open it until every face lies flat.', { unfold: 1 }], ['The net has three pairs of equal rectangles.']]) },
    { id: 'total', title: 'Total area', steps: steps([
      ['Look at the three faces that meet in one corner.', { az: 0.7, el: 0.5 }],
      ['Their areas are ab, bc and ac.', {}, { math: 'ab + bc + ac' }],
      ['Every face has an equal one on the other side, so double the sum.', { unfold: 1 }, { math: 'S = 2(ab + bc + ac)' }]]) },
    { id: 'diagonal', title: 'Diagonal', steps: steps([
      ['A diagonal goes through the inside, from corner to opposite corner.', { diag: 1, az: 0.3 }],
      ['Cut along it. The cut is a rectangle with height c.', { section: 0.8 }],
      ['Its base is the diagonal of the bottom face.', { el: 0.7 }, { math: 'a^2 + b^2' }],
      ['Use the Pythagorean theorem once more.', { el: 0.35 }, { math: 'd^2 = a^2 + b^2 + c^2' }]]) },
    { id: 'cube', title: 'The cube', v: { a: 4, b: 4, c: 4 }, steps: steps([
      ['A cube has equal edges. All six faces are equal squares.', { az: 0.9 }],
      ['Each square has area a squared.', { unfold: 1 }, { math: 'S = 6a^2' }],
      ['If the edge becomes 2 times longer, the area becomes 4 times larger.', { unfold: 0 }]]) }],
  formulas: [['Total area', 'S = 2(ab + bc + ac)', 'total'], ['Diagonal', 'd^2 = a^2 + b^2 + c^2', 'diagonal'], ['Cube', 'S = 6a^2', 'cube']],
  example: { task: 'The edges of a cuboid from one corner are 2 cm, 3 cm and 6 cm. Find its diagonal.', steps: ['d² = 2² + 3² + 6² = 4 + 9 + 36 = 49.', 'd = √49.', 'The diagonal is 7 cm.'] },
  tools: [{ label: 'Diagonal', on: { diag: 1, section: 0.8 } }, { label: 'Cut across', on: { slice: 1 } }],
  calc: (v) => [['Total area', `2(${v.a} · ${v.b} + ${v.b} · ${v.c} + ${v.a} · ${v.c})`, `${fmt(2 * T3(v))} cm²`], ['Diagonal', `√(${v.a}² + ${v.b}² + ${v.c}²)`, `${fmt(Math.hypot(v.a, v.b, v.c))} cm`]],
  ggb: (v) => ['a=Slider(1,10,0.5)', 'b=Slider(1,10,0.5)', 'c=Slider(1,10,0.5)', `SetValue(a,${v.a})`, `SetValue(b,${v.b})`, `SetValue(c,${v.c})`, 'base=Polygon((0,0),(a,0),(a,b),(0,b))', 'solid=Prism(base,c)', 'd=Segment((0,0,0),(a,b,c))'],
  wolfram: (v) => `cuboid ${v.a} by ${v.b} by ${v.c} surface area and diagonal`,
  kinds: {
    total: {
      name: 'Total area', unit: 'cm²', sizes: sizes('a b c', [5, 4, 3], [6, 2, 5], [7, 3, 4], [8, 5, 2], [6, 4, 5]),
      text: (v) => `The edges of a cuboid from one corner are ${v.a} cm, ${v.b} cm and ${v.c} cm. Find its surface area.`,
      answer: (v) => 2 * T3(v), work: (v) => `2(${v.a * v.b} + ${v.b * v.c} + ${v.a * v.c}) = ${2 * T3(v)}`,
      wrong: (v) => ({
        half: [T3(v), 'Counted three faces of six', [[`${v.a * v.b} + ${v.b * v.c} + ${v.a * v.c} is the area of three faces.`, { az: 0.7, el: 0.5 }], ['Open the cuboid. There are six faces.', { unfold: 1 }], ['Each one has a pair, so multiply by 2.']]],
        lateral: [2 * (v.a + v.b) * v.c, 'Forgot the top and bottom', [['You found only the four side faces.', { unfold: 1, ...NO_BASES }], ['The top and the bottom are missing.', { top: 1, bottom: 1, topBad: 1, bottomBad: 1 }], [`They add 2 · ${v.a} · ${v.b} = ${2 * v.a * v.b} cm².`, { topBad: 0, bottomBad: 0 }]]],
        volume: [v.a * v.b * v.c, 'Found the volume', [[`${v.a} · ${v.b} · ${v.c} is the volume. It tells how much fits inside.`, { fill: 1 }], ['The question asks about the surface.', { fill: 0 }], ['Open the cuboid and add six rectangles.', { unfold: 1 }]]] }),
      look: () => [['Open the cuboid.', { unfold: 1 }], ['There are three pairs of equal rectangles.'], ['Find ab, bc and ac, add them and double the sum.']]
    },
    diagonal: {
      name: 'Diagonal', unit: 'cm', sizes: sizes('a b c', [2, 1, 2], [3, 2, 6], [4, 4, 2], [4, 4, 7], [6, 2, 9], [3, 4, 12], [4, 1, 8]),
      text: (v) => `The edges of a cuboid from one corner are ${v.a} cm, ${v.b} cm and ${v.c} cm. Find its diagonal.`,
      answer: (v) => Math.hypot(v.a, v.b, v.c), work: (v) => `√(${v.a * v.a} + ${v.b * v.b} + ${v.c * v.c}) = √${v.a ** 2 + v.b ** 2 + v.c ** 2} = ${fmt(Math.hypot(v.a, v.b, v.c))}`,
      wrong: (v) => ({
        sum: [v.a + v.b + v.c, 'Added the edges', [[`${v.a} + ${v.b} + ${v.c} is the way along the edges.`, { side: 0.3 }], ['The diagonal goes straight through, so it is shorter.', { diag: 1, section: 0.8, az: 0.3 }]]],
        noRoot: [v.a ** 2 + v.b ** 2 + v.c ** 2, 'Forgot the square root', [['This is d squared, not d.', { diag: 1, section: 0.8, az: 0.3 }], ['Take the square root to get the length.']]],
        base: [Math.hypot(v.a, v.b), 'Found the diagonal of a face', [['You found the diagonal of the bottom face.', { side: 0.25, el: 0.9 }], ['The space diagonal also goes up by c.', { diag: 1, section: 0.8, el: 0.35, az: 0.3 }]]] }),
      look: () => [['Cut the cuboid along the diagonal.', { diag: 1, section: 0.8, az: 0.3 }], ['Square all three edges and add them.'], ['Then take the square root.']]
    },
    cube: {
      name: 'Area of a cube', unit: 'cm²', edit: ['a'], norm: (v) => ({ a: v.a, b: v.a, c: v.a }), sizes: sizes('a b c', [3, 3, 3], [5, 5, 5], [7, 7, 7], [8, 8, 8], [9, 9, 9]),
      text: (v) => `The edge of a cube is ${v.a} cm. Find its surface area.`,
      answer: (v) => 6 * v.a ** 2, work: (v) => `6 · ${v.a}² = ${6 * v.a ** 2}`,
      wrong: (v) => ({
        volume: [v.a ** 3, 'Found the volume', [[`${v.a}³ is the volume of the cube.`, { fill: 1 }], ['The surface is six squares.', { fill: 0, unfold: 1 }]]],
        four: [4 * v.a ** 2, 'Counted four faces', [['You counted the four side faces.', { unfold: 1, ...NO_BASES }], ['The top and the bottom are missing.', { top: 1, bottom: 1, topBad: 1, bottomBad: 1 }]]],
        one: [v.a ** 2, 'Counted one face', [['This is one face.', { one: 1 }], ['A cube has six equal faces.', { one: 0, unfold: 1 }]]] }),
      look: () => [['Open the cube.', { unfold: 1 }], ['Six equal squares.']]
    },
    third: {
      name: 'Find an edge', unit: 'cm', sizes: sizes('a b c', [2, 2, 4], [2, 3, 7], [3, 4, 6], [5, 2, 4], [4, 5, 7]),
      text: (v) => `Two edges of a cuboid from one corner are ${v.a} cm and ${v.b} cm. Its surface area is ${2 * T3(v)} cm². Find the third edge.`,
      answer: (v) => v.c, work: (v) => `${2 * T3(v)} : 2 = ${T3(v)}, then (${T3(v)} − ${v.a * v.b}) : (${v.a} + ${v.b}) = ${v.c}`,
      wrong: (v) => ({ noHalf: [(2 * T3(v) - v.a * v.b) / (v.a + v.b), 'Forgot to divide by 2', [['Open the cuboid. Every rectangle comes twice.', { unfold: 1 }], ['First divide the whole area by 2.'], [`Then ${v.a * v.b} + ${v.a}c + ${v.b}c = ${T3(v)}.`]]] }),
      look: (v) => [['Half of the surface is ab + bc + ac.', { unfold: 1 }], [`Here it is ${T3(v)}, and ab = ${v.a * v.b}.`]]
    }
  },
  first: [['total', 0], ['diagonal', 1], ['cube', 1], ['third', 0], ['diagonal', 2]]
};

const pyramid = {
  id: 'pyramid', name: 'Pyramid', type: 'pyramid',
  intro: 'A pyramid has a polygon as its base. All its side faces are triangles that meet at one point, the apex.',
  params: [sidesParam, { k: 'a', label: 'Base side', sym: 'a', min: 1, max: 12, step: 0.5, v: 6 }, { k: 'h', label: 'Height', sym: 'h', min: 1, max: 12, step: 0.5, v: 4 }],
  terms: [
    ['Apex', 'The common point of all side faces.'],
    ['Height', 'The perpendicular from the apex to the plane of the base.'],
    ['Regular pyramid', 'Its base is a regular polygon and all its side edges are equal. The height goes to the centre of the base.'],
    ['Apothem', 'The height of a side face of a regular pyramid. We write it as l.'],
    ['Tetrahedron', 'Another name for a triangular pyramid.']],
  pins: [
    { title: 'Apex', text: 'All side faces meet here.', at: (s) => [0, s.h / 2, 0] },
    { title: 'Side face', text: 'A triangle. In a regular pyramid all side faces are equal.', at: (s, g) => g.faces[1].c.toArray() },
    { title: 'Apothem', text: 'The height of a side face. It is longer than the height of the pyramid.', at: (s, g) => [0, -s.h * 0.3, g.k.K.z * 0.8] },
    { title: 'Base', text: 'It gives the name: triangular, square, hexagonal pyramid.', at: (s, g) => [g.verts[1].x * 0.7, -s.h / 2, g.verts[1].z * 0.7] }],
  shorts: [
    { id: 'what', title: 'What a pyramid is', steps: steps([
      ['A pyramid has one base. It can be any polygon.', { side: 0.15, el: 0.8 }],
      ['The side faces are triangles that meet at the apex.', { side: 1, el: 0.3, az: 0.9 }],
      ['A triangular pyramid is also called a tetrahedron.', { az: 0.4 }, { set: { n: 3 } }]]) },
    { id: 'regular', title: 'Regular pyramid', steps: steps([
      ['The base is a regular polygon and all side edges are equal.', { az: 0.9 }],
      ['The height goes from the apex to the centre of the base.', { side: 0.25 }],
      ['All side faces are equal triangles.', { side: 1 }]]) },
    { id: 'apothem', title: 'Height and apothem', steps: steps([
      ['The height h stands inside the pyramid.', { side: 0.25, az: 1.1 }],
      ['The apothem l is the height of a side face.', { section: 1, el: 0.2 }],
      ['Together with half of the base they make a right triangle.', { az: 1.4 }, { math: 'l^2 = h^2 + (½a)^2' }]]) },
    { id: 'net', title: 'Unfold the net', steps: steps([
      ['Cut the pyramid along its side edges.', { az: 0.9 }], ['The side faces fall open around the base.', { unfold: 1 }], ['The net is a base and equal triangles.']]) },
    { id: 'lateral', title: 'Lateral area', steps: steps([
      ['One side face is a triangle with base a and height l.', { one: 1, unfold: 1, bottom: 0.15 }, { math: '½al' }],
      ['There are n equal faces.', { one: 0 }, { math: 'n · ½al' }],
      ['All sides a together are the perimeter P.', {}, { math: 'S_L = ½Pl' }]]) },
    { id: 'total', title: 'Total area', steps: steps([
      ['The triangles give the lateral area.', { bottom: 0.15 }, { set: { unfold: 1 }, math: '½Pl' }],
      ['Add the base. A pyramid has only one.', { bottom: 1, side: 0.2 }, { math: 'S_B' }],
      ['This is the total area.', { side: 1 }, { math: 'S_T = ½Pl + S_B' }]]) }],
  formulas: [['Lateral area (regular)', 'S_L = ½Pl', 'lateral'], ['Total area', 'S_T = ½Pl + S_B', 'total'], ['Apothem (square base)', 'l^2 = h^2 + (½a)^2', 'apothem']],
  example: { task: 'A regular square pyramid has base side 6 cm and height 4 cm. Find its total surface area.', steps: ['Half of the base side is 3 cm, so l² = 4² + 3² = 25 and l = 5 cm.', 'Lateral area: ½ · 24 · 5 = 60 cm².', 'Base: 6² = 36 cm².', 'Total: 60 + 36 = 96 cm².'] },
  tools: [{ label: 'Height and apothem', on: { section: 1 } }, { label: 'Cut across', on: { slice: 1 } }],
  calc: (v) => { const l = apo(v), L = (v.n * v.a * l) / 2, B = baseArea(v.n, v.a); return [['Apothem', `√(${v.h}² + ${fmt(v.a / (2 * Math.tan(Math.PI / v.n)))}²)`, `${fmt(l)} cm`], ['Lateral area', `½ · ${fmt(v.n * v.a)} · ${exact(l, 'l')}`, `${fmt(L)} cm²`], ['Total area', `${fmt(L)} + ${fmt(B)}`, `${fmt(L + B)} cm²`]]; },
  ggb: (v) => ['a=Slider(1,12,0.5)', 'h=Slider(1,12,0.5)', `SetValue(a,${v.a})`, `SetValue(h,${v.h})`, `base=Polygon((0,0),(a,0),${v.n})`, 'solid=Pyramid(base,h)'],
  wolfram: (v) => (v.n === 4 ? `square pyramid base ${v.a} height ${v.h} surface area` : `regular ${v.n}-gonal pyramid edge ${v.a} height ${v.h} surface area`),
  kinds: {
    apothem: {
      name: 'Apothem', unit: 'cm', sizes: sizes('n a h', [4, 6, 4], [4, 8, 3], [4, 10, 12], [4, 16, 6], [4, 12, 8]),
      text: (v) => `A regular square pyramid has base side ${v.a} cm and height ${v.h} cm. Find the apothem.`,
      answer: apo, work: (v) => `√(${v.h}² + ${v.a / 2}²) = √${v.h ** 2 + v.a ** 2 / 4} = ${apo(v)}`,
      wrong: (v) => ({
        wholeSide: [Math.hypot(v.a, v.h), 'Used the whole base side', [['Look inside the pyramid.', { section: 1, side: 0.2, az: 1.3, el: 0.2 }], [`The triangle reaches only to the centre. Its leg is half of the side: ${v.a / 2} cm, not ${v.a} cm.`]]],
        sum: [v.h + v.a / 2, 'Added the legs', [['Look at the right triangle inside.', { section: 1, side: 0.2, az: 1.3, el: 0.2 }], ['Its sides are not added. Use the Pythagorean theorem.']]] }),
      look: () => [['Look inside the pyramid.', { section: 1, side: 0.2, az: 1.3, el: 0.2 }], ['The legs are the height and half of the base side. The apothem is the hypotenuse.']]
    },
    lateral: {
      name: 'Lateral area', unit: 'cm²', sizes: sizes('n a h', [4, 6, 4], [4, 8, 3], [4, 10, 12], [4, 12, 8], [4, 16, 6]),
      text: (v) => `A regular square pyramid has base side ${v.a} cm and apothem ${apo(v)} cm. Find its lateral area.`,
      answer: (v) => 2 * v.a * apo(v), work: (v) => `½ · ${4 * v.a} · ${apo(v)} = ${2 * v.a * apo(v)}`,
      wrong: (v) => ({
        noHalf: [4 * v.a * apo(v), 'Forgot the ½ of a triangle', [['Open the pyramid.', { unfold: 1, bottom: 0.15 }], [`${v.a} · ${apo(v)} is a rectangle. A side face is a triangle, so it is half of that.`, { one: 1 }], ['Take half of the whole product.', { one: 0 }]]],
        oneFace: [(v.a * apo(v)) / 2, 'Counted one side face', [['This is the area of one side face.', { one: 1 }], ['There are four equal faces.', { one: 0, unfold: 1, bottom: 0.15 }]]],
        plusBase: [2 * v.a * apo(v) + v.a ** 2, 'Added the base', [['Lateral area means only the triangles.', { unfold: 1 }], ['You also added the base, shown in red.', { bottomBad: 1 }], ['Take it away.', { bottom: 0.12 }]]] }),
      look: () => [['Open the pyramid. We need four triangles.', { unfold: 1, bottom: 0.15 }], ['Each one has base a and height l.']]
    },
    total: {
      name: 'Total area', unit: 'cm²', sizes: sizes('n a h', [4, 6, 4], [4, 8, 3], [4, 10, 12], [4, 12, 8]),
      text: (v) => `A regular square pyramid has base side ${v.a} cm and height ${v.h} cm. Find its total surface area.`,
      answer: (v) => 2 * v.a * apo(v) + v.a ** 2, work: (v) => `l = ${apo(v)} cm, S = ½ · ${4 * v.a} · ${apo(v)} + ${v.a}² = ${2 * v.a * apo(v) + v.a ** 2}`,
      wrong: (v) => ({
        noBase: [2 * v.a * apo(v), 'Forgot the base', [['You found the four triangles.', { unfold: 1, bottom: 0.12 }], ['The base is missing, shown in red.', { bottom: 1, bottomBad: 1 }], [`Add ${v.a}² = ${v.a ** 2} cm².`, { bottomBad: 0 }]]],
        usedHeight: [2 * v.a * v.h + v.a ** 2, 'Used the height instead of the apothem', [[`You used the height ${v.h} cm for the side faces.`, { section: 1, side: 0.2, az: 1.3, el: 0.2 }], [`A side face is tilted. Its height is the apothem ${apo(v)} cm.`], ['Now open the pyramid and add the areas.', { section: 0, side: 1, unfold: 1 }]]] }),
      look: (v) => [['First find the apothem.', { section: 1, side: 0.2, az: 1.3, el: 0.2 }], [`l = √(${v.h}² + ${v.a / 2}²) = ${apo(v)} cm.`], ['Then add four triangles and the base.', { section: 0, side: 1, unfold: 1 }]]
    },
    edges: {
      name: 'Count the edges', unit: 'edges', sizes: sizes('n a h', [3, 5, 5], [5, 4, 6], [6, 4, 7], [8, 3, 6]),
      text: (v) => `The base of a pyramid is ${v.n === 8 ? 'an' : 'a'} ${SHAPE[v.n]}. How many edges does the pyramid have?`,
      answer: (v) => 2 * v.n, work: (v) => `${v.n} + ${v.n} = ${2 * v.n}`,
      wrong: (v) => ({
        prism: [3 * v.n, 'Counted like a prism', [[`3 · ${v.n} is for a prism. It has two bases.`, { az: 1 }], ['A pyramid has one base and an apex.', { side: 0.3, el: 0.7 }]]],
        corners: [v.n + 1, 'Counted the corners or faces', [[`${v.n + 1} is the number of corners, and also of faces.`, { az: 1 }], ['An edge is a segment where two faces meet.', { side: 0.3, el: 0.7 }]]],
        base: [v.n, 'Counted only the base', [[`The base has ${v.n} edges.`, { side: 0.12, el: 0.9 }], ['Add the edges that go up to the apex.', { side: 0.6, el: 0.5 }]]] }),
      look: (v) => [[`The base has ${v.n} edges.`, { side: 0.12, el: 0.9 }], [`From each corner one more edge goes to the apex: ${v.n} more.`, { side: 0.6, el: 0.5 }]]
    }
  },
  first: [['apothem', 0], ['lateral', 1], ['total', 0], ['edges', 2], ['total', 2]]
};

const latF = (v) => 2 * (v.a + v.b) * apoF(v);
const pyramidFrustum = {
  id: 'truncated-pyramid', name: 'Truncated pyramid', type: 'frustum',
  intro: 'Cut a pyramid with a plane parallel to its base and take away the top. The rest is a truncated pyramid.',
  params: [sidesParam, { k: 'a', label: 'Lower side', sym: 'a', min: 2, max: 12, step: 0.5, v: 8 }, { k: 'b', label: 'Upper side', sym: 'b', min: 1, max: 11, step: 0.5, v: 4 }, { k: 'h', label: 'Height', sym: 'h', min: 1, max: 12, step: 0.5, v: 5 }],
  fix: (v) => { if (v.b > v.a - 0.5) v.b = v.a - 0.5; },
  terms: [
    ['Bases', 'Two similar polygons in parallel planes.'],
    ['Side faces', 'Trapezoids.'],
    ['Height', 'The distance between the planes of the bases.'],
    ['Regular truncated pyramid', 'It is cut from a regular pyramid. Its side faces are equal isosceles trapezoids.'],
    ['Apothem', 'The height of a side face of a regular truncated pyramid.']],
  pins: [
    { title: 'Upper base', text: 'It is similar to the lower base and parallel to it.', at: (s) => [0, s.h / 2, 0] },
    { title: 'Side face', text: 'A trapezoid.', at: (s, g) => g.faces[1].c.toArray() },
    { title: 'Apothem', text: 'The height of the trapezoid.', at: (s, g) => { const k = g.k; return [0, -s.h * 0.25, k.K.z * 0.75 + k.K1.z * 0.25]; } }],
  shorts: [
    { id: 'cut', title: 'Cut off the top', steps: steps([
      ['Start with a whole pyramid.', { az: 0.8 }, { set: { tip: 1 } }],
      ['Cut it with a plane parallel to the base.', { el: 0.25 }],
      ['Take the top away. A truncated pyramid is left.', { tip: 0 }]]) },
    { id: 'parts', title: 'Bases and side faces', steps: steps([
      ['The bases are similar polygons in parallel planes.', { side: 0.2, el: 0.6 }],
      ['The side faces are trapezoids.', { side: 1, ...NO_BASES, el: 0.3 }],
      ['The height of a trapezoid is the apothem l.', { top: 1, bottom: 1, side: 0.3, section: 1, az: 1.2 }]]) },
    { id: 'net', title: 'Unfold the net', steps: steps([
      ['Cut it along the side edges.', { az: 0.9 }], ['The trapezoids open around the lower base.', { unfold: 1 }], ['The net has two bases and equal trapezoids.']]) },
    { id: 'apothem', title: 'Find the apothem', steps: steps([
      ['Look at the cut through the height and the apothem.', { section: 1, side: 0.2, az: 1.4, el: 0.12 }],
      ['It is a trapezoid. Its bases are ½a and ½b.'],
      ['The difference of the bases and h are the legs of a right triangle.', {}, { math: 'l^2 = h^2 + (½(a − b))^2' }]]) },
    { id: 'lateral', title: 'Lateral area', steps: steps([
      ['One side face is a trapezoid with bases a, b and height l.', { unfold: 1, ...NO_BASES, one: 1 }, { math: '½(a + b)l' }],
      ['There are n equal faces.', { one: 0 }],
      ['Together the sides make the two perimeters.', {}, { math: 'S_L = ½(P + P_1)l' }]]) },
    { id: 'total', title: 'Total area', steps: steps([
      ['Take the lateral area.', { ...NO_BASES }, { set: { unfold: 1 }, math: '½(P + P_1)l' }],
      ['Add both bases. They have different areas.', { top: 1, bottom: 1, side: 0.2 }],
      ['This is the total area.', { side: 1 }, { math: 'S_T = S_L + S_1 + S_2' }]]) }],
  formulas: [['Lateral area (regular)', 'S_L = ½(P + P_1)l', 'lateral'], ['Total area', 'S_T = S_L + S_1 + S_2', 'total'], ['Apothem (square bases)', 'l^2 = h^2 + (½(a − b))^2', 'apothem']],
  example: { task: 'The bases of a regular square truncated pyramid have sides 10 cm and 4 cm. The height is 4 cm. Find the lateral area.', steps: ['Half of the difference is (10 − 4) : 2 = 3 cm.', 'l² = 4² + 3² = 25, so l = 5 cm.', 'S = ½(40 + 16) · 5 = 140 cm².'] },
  tools: [{ label: 'Height and apothem', on: { section: 1 } }, { label: 'Whole pyramid', on: { tip: 1 } }],
  calc: (v) => { const l = apoF(v), L = (v.n * (v.a + v.b) * l) / 2, B = baseArea(v.n, v.a) + baseArea(v.n, v.b); return [['Apothem', 'from the right triangle', `${fmt(l)} cm`], ['Lateral area', `½(${fmt(v.n * v.a)} + ${fmt(v.n * v.b)}) · ${exact(l, 'l')}`, `${fmt(L)} cm²`], ['Total area', `${fmt(L)} + ${fmt(B)}`, `${fmt(L + B)} cm²`]]; },
  ggb: (v) => ['a=Slider(2,12,0.5)', 'b=Slider(1,11,0.5)', 'h=Slider(1,12,0.5)', `SetValue(a,${v.a})`, `SetValue(b,${v.b})`, `SetValue(h,${v.h})`,
    ...[['A', 'a', 0], ['B', 'b', 'h']].flatMap(([n, k, z]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y], i) => `${n}_${i + 1}=(${x}*${k}/2,${y}*${k}/2,${z})`)),
    'low=Polygon(A_1,A_2,A_3,A_4)', 'high=Polygon(B_1,B_2,B_3,B_4)', ...[1, 2, 3, 4].map((i) => `side${i}=Polygon(A_${i},A_${(i % 4) + 1},B_${(i % 4) + 1},B_${i})`)],
  wolfram: (v) => `square frustum base edge ${v.a} top edge ${v.b} height ${v.h} surface area`,
  kinds: {
    apothem: {
      name: 'Apothem', unit: 'cm', sizes: sizes('n a b h', [4, 10, 4, 4], [4, 12, 4, 3], [4, 14, 4, 12], [4, 9, 3, 4], [4, 18, 2, 6]),
      text: (v) => `The bases of a regular square truncated pyramid have sides ${v.a} cm and ${v.b} cm. Its height is ${v.h} cm. Find the apothem.`,
      answer: apoF, work: (v) => `(${v.a} − ${v.b}) : 2 = ${(v.a - v.b) / 2}, l = √(${v.h}² + ${(v.a - v.b) / 2}²) = ${apoF(v)}`,
      wrong: (v) => ({ noHalf: [Math.hypot(v.a - v.b, v.h), 'Did not halve the difference', [['Look at the cut through the centre.', { section: 1, side: 0.2, az: 1.4, el: 0.12 }], [`It reaches only to the middle, so the bases are ${v.a / 2} and ${v.b / 2} cm.`], [`Their difference is ${(v.a - v.b) / 2} cm, not ${v.a - v.b} cm.`]]] }),
      look: () => [['Look at the cut through the centre.', { section: 1, side: 0.2, az: 1.4, el: 0.12 }], ['Use the right triangle with the height and half of the difference of the sides.']]
    },
    lateral: {
      name: 'Lateral area', unit: 'cm²', sizes: sizes('n a b h', [4, 10, 4, 4], [4, 18, 2, 6], [4, 9, 3, 4], [4, 14, 4, 12]),
      text: (v) => `The bases of a regular square truncated pyramid have sides ${v.a} cm and ${v.b} cm. The apothem is ${apoF(v)} cm. Find the lateral area.`,
      answer: latF, work: (v) => `½(${4 * v.a} + ${4 * v.b}) · ${apoF(v)} = ${latF(v)}`,
      wrong: (v) => ({
        noHalf: [2 * latF(v), 'Forgot the ½ of a trapezoid', [['Open the solid and look at one face.', { unfold: 1, ...NO_BASES, one: 1 }], ['It is a trapezoid: half of the sum of the bases, times the height.'], ['So take half of the product.', { one: 0 }]]],
        lower: [2 * v.a * apoF(v), 'Used only the lower base', [[`You used triangles with base ${v.a} cm, as in a whole pyramid.`, { tip: 1 }], ['The top is cut off. The faces are trapezoids.', { tip: 0 }], [`Use both perimeters: ${4 * v.a} + ${4 * v.b}.`, { unfold: 1, ...NO_BASES }]]],
        plusBases: [latF(v) + v.a ** 2 + v.b ** 2, 'Added the bases', [['Lateral area means only the side faces.', { unfold: 1 }], ['You also added both bases, shown in red.', { topBad: 1, bottomBad: 1 }], ['Take them away.', { ...NO_BASES }]]] }),
      look: () => [['Open the solid. We need four equal trapezoids.', { unfold: 1, ...NO_BASES }], ['Take half of the sum of the perimeters, times l.']]
    },
    total: {
      name: 'Total area', unit: 'cm²', sizes: sizes('n a b h', [4, 10, 4, 4], [4, 12, 4, 3], [4, 9, 3, 4], [4, 18, 2, 6]),
      text: (v) => `The bases of a regular square truncated pyramid have sides ${v.a} cm and ${v.b} cm. The apothem is ${apoF(v)} cm. Find the total surface area.`,
      answer: (v) => latF(v) + v.a ** 2 + v.b ** 2, work: (v) => `${latF(v)} + ${v.a ** 2} + ${v.b ** 2} = ${latF(v) + v.a ** 2 + v.b ** 2}`,
      wrong: (v) => ({
        noBases: [latF(v), 'Forgot the bases', [['This is only the side.', { unfold: 1, ...NO_BASES }], ['Both bases are missing, shown in red.', { top: 1, bottom: 1, topBad: 1, bottomBad: 1 }]]],
        oneBase: [latF(v) + v.a ** 2, 'Forgot the upper base', [['Open the solid and count the squares.', { unfold: 1 }], ['The small one is missing.', { topBad: 1 }], [`Add ${v.b}² = ${v.b ** 2} cm².`, { topBad: 0 }]]] }),
      look: () => [['Open the solid.', { unfold: 1 }], ['Add four trapezoids, the large square and the small square.']]
    }
  },
  first: [['apothem', 0], ['lateral', 0], ['total', 1], ['apothem', 1], ['lateral', 2]]
};

const NAMES = Object.entries(PLATONIC).map(([k, p]) => [k, p.name]);
const P = (v) => PLATONIC[v.solid];
const order = Object.keys(PLATONIC);
const regular = {
  id: 'regular-polyhedra', name: 'Regular polyhedra', type: 'regular',
  intro: 'In a regular polyhedron all faces are equal regular polygons, and the same number of faces meets at every corner. There are only five.',
  params: [{ k: 'solid', label: 'Solid', v: 'cube', options: NAMES }, { k: 'a', label: 'Edge', sym: 'a', min: 1, max: 8, step: 0.5, v: 3 }],
  terms: [
    ['Tetrahedron', '4 triangles, 3 meet at each corner.'], ['Cube', '6 squares, 3 meet at each corner. It is also called a hexahedron.'], ['Octahedron', '8 triangles, 4 meet at each corner.'],
    ['Dodecahedron', '12 pentagons, 3 meet at each corner.'], ['Icosahedron', '20 triangles, 5 meet at each corner.'],
    ['Convex solid', 'If two points belong to it, the whole segment between them belongs to it too.']],
  pins: [
    { title: 'Face', text: 'All faces are equal regular polygons.', at: (s, g) => g.faces.reduce((b, f) => (f.c.z + f.c.x * 0.5 > b.c.z + b.c.x * 0.5 ? f : b)).c.toArray() },
    { title: 'Corner', text: 'The same number of faces meets at every corner.', at: (s, g) => g.verts.reduce((b, v) => (v.y + v.z * 0.4 > b.y + b.z * 0.4 ? v : b)).toArray() }],
  shorts: [
    { id: 'five', title: 'The five solids', v: { solid: 'tetra' }, steps: steps([
      ['Tetrahedron: 4 triangles.', { az: 1.2 }, { set: { solid: 'tetra', az: 0.3 } }], ['Cube: 6 squares.', { az: 1.2 }, { set: { solid: 'cube', az: 0.3 } }], ['Octahedron: 8 triangles.', { az: 1.2 }, { set: { solid: 'octa', az: 0.3 } }],
      ['Dodecahedron: 12 pentagons.', { az: 1.2 }, { set: { solid: 'dodeca', az: 0.3 } }], ['Icosahedron: 20 triangles.', { az: 1.2 }, { set: { solid: 'icosa', az: 0.3 } }]]) },
    { id: 'why', title: 'Why only five', v: { solid: 'icosa' }, steps: steps([
      ['At least 3 faces meet at a corner. Their angles must add up to less than 360°.', { az: 1 }],
      ['An angle of a triangle is 60°. So 3, 4 or 5 triangles can meet, but 6 already give 360° and lie flat.', { az: 0.3 }],
      ['Squares have 90°: only 3 can meet. This is the cube.', { az: 0.9 }, { set: { solid: 'cube' } }],
      ['Pentagons have 108°: only 3 can meet. Hexagons have 120°, and 3 of them already lie flat.', { az: 0.9 }, { set: { solid: 'dodeca' } }]]) },
    { id: 'net', title: 'Unfold the nets', v: { solid: 'octa' }, steps: steps([
      ['Open the octahedron. The net has 8 triangles.', { unfold: 1 }, { ms: 5000 }],
      ['Open the dodecahedron. The net has 12 pentagons.', { unfold: 1 }, { set: { solid: 'dodeca', unfold: 0 }, ms: 6000 }],
      ['Open the icosahedron. The net has 20 triangles.', { unfold: 1 }, { set: { solid: 'icosa', unfold: 0 }, ms: 6000 }]]) },
    { id: 'euler', title: "Euler's formula", v: { solid: 'cube' }, steps: steps([
      ['A cube has 8 corners, 12 edges and 6 faces.', { az: 1 }, { math: '8 − 12 + 6 = 2' }],
      ['An octahedron has 6 corners, 12 edges and 8 faces.', { az: 1 }, { set: { solid: 'octa', az: 0.3 }, math: '6 − 12 + 8 = 2' }],
      ['The result is 2 for every convex polyhedron.', { az: 1.2 }, { set: { solid: 'icosa', az: 0.3 }, math: 'V − E + F = 2' }]]) }],
  formulas: [["Euler's formula", 'V − E + F = 2', 'euler'], ['Surface of n equal faces', 'S = nS_1', 'net']],
  example: { task: 'A convex polyhedron has 6 corners and 12 edges. How many faces does it have?', steps: ["Euler's formula: V − E + F = 2.", '6 − 12 + F = 2.', 'F = 8. An octahedron has these numbers.'] },
  tools: [],
  calc: (v) => { const p = P(v); return [['Corners, edges, faces', `${p.V}, ${p.E}, ${p.F}`, `${p.V} − ${p.E} + ${p.F} = 2`], ['At every corner', `${p.at} faces`, `each face is a ${p.face}`]]; },
  ggb: (v) => ['a=Slider(1,8,0.5)', `SetValue(a,${v.a})`, 't=Slider(0,1,0.01)', `solid=${{ tetra: 'Tetrahedron', cube: 'Cube', octa: 'Octahedron', dodeca: 'Dodecahedron', icosa: 'Icosahedron' }[v.solid]}((0,0,0),(a,0,0))`, 'net=Net(solid,t)'],
  wolfram: (v) => `${P(v).name} edge length ${v.a}`,
  kinds: {
    euler: {
      name: "Euler's formula", unit: 'faces', sizes: sizes('solid a', ['tetra', 3], ['cube', 3], ['octa', 3], ['dodeca', 2], ['icosa', 3]),
      text: (v) => `A convex polyhedron has ${P(v).V} corners and ${P(v).E} edges. How many faces does it have?`,
      answer: (v) => P(v).F, work: (v) => `F = 2 − ${P(v).V} + ${P(v).E} = ${P(v).F}`,
      wrong: (v) => ({ noTwo: [P(v).E - P(v).V, 'Forgot the 2 in Euler’s formula', [["Euler's formula is V − E + F = 2, not 0.", { az: 1.3 }], [`${P(v).V} − ${P(v).E} + F = 2.`, { side: 0.4 }], ['Now count the faces in the net.', { side: 1, unfold: 1 }]]] }),
      look: (v) => [["Use Euler's formula: V − E + F = 2.", { az: 1.3 }], [`${P(v).V} − ${P(v).E} + F = 2.`, { unfold: 1 }]]
    },
    edges: {
      name: 'Count the edges', unit: 'edges', sizes: sizes('solid a', ['octa', 3], ['tetra', 3], ['icosa', 3], ['dodeca', 2], ['cube', 3]),
      text: (v) => `A regular ${P(v).name.toLowerCase()} has ${P(v).F} faces, and each face is a ${P(v).face}. How many edges does it have?`,
      answer: (v) => P(v).E, work: (v) => { const k = { triangle: 3, square: 4, pentagon: 5 }[P(v).face]; return `${P(v).F} · ${k} : 2 = ${P(v).E}`; },
      wrong: (v) => ({ twice: [2 * P(v).E, 'Counted every edge twice', [['In the net each edge you cut is seen twice.', { unfold: 1 }], ['In the solid every edge belongs to two faces.', { unfold: 0 }], ['So divide by 2.']]] }),
      look: (v) => [[`Count the sides of all ${P(v).F} faces.`, { unfold: 1 }], ['Every edge belongs to two faces, so divide by 2.', { unfold: 0 }]]
    },
    surface: {
      name: 'Surface from one face', unit: 'cm²', sizes: sizes('solid a s', ['icosa', 3, 4], ['octa', 3, 5], ['dodeca', 2, 7], ['tetra', 3, 9]),
      text: (v) => `One face of a regular ${P(v).name.toLowerCase()} has area ${v.s} cm². Find its whole surface area.`,
      answer: (v) => P(v).F * v.s, work: (v) => `${P(v).F} · ${v.s} = ${P(v).F * v.s}`,
      wrong: (v) => ({ ...(P(v).V !== P(v).F && { corners: [P(v).V * v.s, 'Multiplied by the corners', [[`${P(v).V} is the number of corners.`, { az: 1.2 }], ['Open the net and count the faces.', { unfold: 1 }]]] }), edges: [P(v).E * v.s, 'Multiplied by the edges', [[`${P(v).E} is the number of edges.`, { az: 1.2 }], ['Open the net and count the faces.', { unfold: 1 }]]] }),
      look: (v) => [['Open the net.', { unfold: 1 }], [`There are ${P(v).F} equal faces.`]]
    },
    which: {
      name: 'Which solid is it?', unit: '', sizes: sizes('solid a', ['icosa', 3], ['octa', 3], ['dodeca', 2], ['cube', 3]),
      text: (v) => ({ icosa: 'In which regular polyhedron do 5 triangles meet at every corner?', octa: 'In which regular polyhedron do 4 triangles meet at every corner?', dodeca: 'Which regular polyhedron has pentagons as faces?', cube: 'Which regular polyhedron has squares as faces?' }[v.solid]),
      options: () => NAMES.map((n) => n[1]), hide: true,
      answer: (v) => order.indexOf(v.solid), work: (v) => `${P(v).name}: ${P(v).F} faces, ${P(v).at} meet at each corner`,
      wrong: () => ({}), look: () => [['Turn the solid and count the faces around one corner.', { az: 1.4 }], ['Then look at the net.', { unfold: 1 }]]
    }
  },
  first: [['euler', 2], ['which', 0], ['edges', 0], ['surface', 0], ['which', 2]]
};

export default [prism, cuboid, pyramid, pyramidFrustum, regular];
