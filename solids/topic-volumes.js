// Volumes of polyhedra and of round solids. Both topics use several kinds of models.
import { exact, fmt, sizes, steps } from './text.js';
import polyhedra from './topic-polyhedra.js';
import round from './topic-round.js';

const FILL = { k: 'fill', label: 'Fill', min: 0, max: 1 };
const from = (id, extra) => { const t = [...polyhedra, ...round].find((x) => x.id === id); return { name: t.name, type: t.type, params: t.params, fix: t.fix, pins: t.pins, spin: t.spin, slider: FILL, ...extra }; };
const about = (c, unit) => `${fmt(c)}π ≈ ${fmt(c * Math.PI)} ${unit}`;
const area = (v, a = v.a) => (v.n * a * a) / (4 * Math.tan(Math.PI / v.n));
const third = (n) => `⅓ · ${n}`;

// ------------------------------------------------------------------ polyhedra
const fr = (v) => (v.h / 3) * (v.a ** 2 + v.a * v.b + v.b ** 2);
const smallerSide = (v) => (v.b < v.a ? '' : 'The upper side must be less than the lower one.');
const hexSide = (S) => Math.sqrt((S * 4 * Math.tan(Math.PI / 6)) / 6);
const volumesPoly = {
  id: 'volumes-polyhedra', name: 'Volumes of polyhedra', type: 'cuboid', slider: FILL,
  intro: 'Volume tells how much space a solid takes. We measure it in cubic units: how many unit cubes fit inside.',
  params: [],
  variants: [
    from('prism', { tools: [{ label: 'One layer', on: { slice: 1 } }],
      calc: (v) => [['Base area', `${v.n} sides of ${v.a} cm`, `${fmt(area(v))} cm²`], ['Volume', `${exact(area(v), 'S')} · ${v.h}`, `${fmt(area(v) * v.h)} cm³`]],
      ggb: (v) => ['a=Slider(1,8,0.5)', 'h=Slider(1,12,0.5)', `SetValue(a,${v.a})`, `SetValue(h,${v.h})`, `base=Polygon((0,0),(a,0),${v.n})`, 'solid=Prism(base,h)', 'V=Volume(solid)'], wolfram: (v) => `volume of regular ${v.n}-sided prism edge ${v.a} height ${v.h}` }),
    from('cuboid', { tools: [{ label: 'One layer', on: { slice: 1 } }],
      calc: (v) => [['Volume', `${v.a} · ${v.b} · ${v.c}`, `${fmt(v.a * v.b * v.c)} cm³`]],
      ggb: (v) => ['a=Slider(1,10,0.5)', 'b=Slider(1,10,0.5)', 'c=Slider(1,10,0.5)', `SetValue(a,${v.a})`, `SetValue(b,${v.b})`, `SetValue(c,${v.c})`, 'base=Polygon((0,0),(a,0),(a,b),(0,b))', 'solid=Prism(base,c)', 'V=Volume(solid)'], wolfram: (v) => `volume of cuboid ${v.a} by ${v.b} by ${v.c}` }),
    from('pyramid', { tools: [{ label: 'Prism around it', on: { ghost: 1 } }, { label: 'Same volume in the prism', on: { ghost: 1, ghostFill: 1 / 3 } }],
      calc: (v) => [['Base area', `${v.n} sides of ${v.a} cm`, `${fmt(area(v))} cm²`], ['Volume', third(`${exact(area(v), 'S')} · ${v.h}`), `${fmt((area(v) * v.h) / 3)} cm³`]],
      ggb: (v) => ['a=Slider(1,12,0.5)', 'h=Slider(1,12,0.5)', `SetValue(a,${v.a})`, `SetValue(h,${v.h})`, `base=Polygon((0,0),(a,0),${v.n})`, 'solid=Pyramid(base,h)', 'V=Volume(solid)'], wolfram: (v) => (v.n === 4 ? `volume of square pyramid base ${v.a} height ${v.h}` : `regular ${v.n}-gonal pyramid edge ${v.a} height ${v.h} volume`) }),
    from('truncated-pyramid', { tools: [{ label: 'Whole pyramid', on: { tip: 1 } }],
      calc: (v) => { const S = area(v), s = area(v, v.b); return [['Base areas', `S and s`, `${fmt(S)} and ${fmt(s)} cm²`], ['Volume', third(`${v.h} · (S + √(S · s) + s)`), `${fmt((v.h / 3) * (S + Math.sqrt(S * s) + s))} cm³`]]; },
      ggb: polyhedra.find((t) => t.id === 'truncated-pyramid').ggb, wolfram: (v) => `square frustum base edge ${v.a} top edge ${v.b} height ${v.h} volume` })],
  terms: [
    ['Unit cube', 'A cube with edge 1. Its volume is 1 cubic unit.'],
    ['Equal solids', 'They have equal volumes.'],
    ['Sum', 'If you cut a solid into parts, its volume is the sum of the volumes of the parts.'],
    ["Cavalieri's principle", 'Two solids have equal heights. If every plane parallel to the bases cuts them in equal areas, their volumes are equal.'],
    ['Scale', 'If all edges become k times longer, the volume becomes k³ times larger.']],
  shorts: [
    { id: 'prism', title: 'Volume of a prism', type: 'prism', v: { n: 6, a: 2.4, h: 5 }, steps: steps([
      ['Take a thin layer of a prism. Every layer is equal to the base.', { slice: 1, sliceAt: 0.1 }, { set: { sliceAt: 0.02 } }],
      ['Put layers on top of each other up to the height h.', { sliceAt: 1, fill: 1 }, { ms: 5000 }],
      ['So the volume is the area of the base times the height.', { slice: 0 }, { math: 'V = Sh' }]]) },
    { id: 'cuboid', title: 'Volume of a cuboid', type: 'cuboid', v: { a: 5, b: 3, c: 4 }, steps: steps([
      ['The bottom layer has a · b unit cubes.', { fill: 0.25 }, { math: 'ab' }],
      ['There are c layers.', { fill: 1 }, { ms: 4200 }],
      ['Multiply the three edges.', {}, { math: 'V = abc' }]]) },
    { id: 'cavalieri', title: "Cavalieri's principle", type: 'prism', v: { n: 4, a: 3, h: 5 }, steps: steps([
      ['Take two solids with equal heights and cut them at the same level.', { slice: 1, sliceAt: 0.3 }],
      ['If the cuts have equal areas at every level, the volumes are equal.', { sliceAt: 0.85 }, { ms: 5000 }],
      ['Think of a stack of paper. Push it to one side: the shape changes, the volume does not.', { az: 1.4 }]]) },
    { id: 'pyramid', title: 'One third of a prism', type: 'pyramid', v: { n: 4, a: 5, h: 5 }, steps: steps([
      ['Take a pyramid and a prism with the same base and the same height.', { ghost: 1 }],
      ['Fill the pyramid and pour it into the prism.', { fill: 1 }],
      ['It fills one third of the prism.', { ghostFill: 1 / 3 }],
      ['Three pyramids fill the whole prism.', { ghostFill: 1 }],
      ['So the volume of a pyramid is one third.', { ghostFill: 1 / 3 }, { math: 'V = ⅓Sh' }]]) },
    { id: 'frustum', title: 'Truncated pyramid', type: 'frustum', v: { n: 4, a: 6, b: 3, h: 4 }, steps: steps([
      ['Start with a whole pyramid.', {}, { set: { tip: 1 } }],
      ['Take away the small pyramid on the top.', { tip: 0 }],
      ['The difference of the two volumes gives this formula.', { fill: 1 }, { math: 'V = ⅓h(S + √(Ss) + s)' }],
      ['S and s are the areas of the bases.', { side: 0.4 }]]) }],
  formulas: [['Prism', 'V = Sh', 'prism'], ['Cuboid', 'V = abc', 'cuboid'], ['Pyramid', 'V = ⅓Sh', 'pyramid'], ['Truncated pyramid', 'V = ⅓h(S + √(Ss) + s)', 'frustum']],
  example: { task: 'A regular square pyramid has base side 9 cm and height 10 cm. Find its volume.', steps: ['The area of the base is S = 9² = 81 cm².', 'V = ⅓Sh = ⅓ · 81 · 10.', 'The volume is 270 cm³.'] },
  kinds: {
    cuboid: {
      name: 'Volume of a cuboid', type: 'cuboid', unit: 'cm³', sizes: sizes('a b c', [5, 4, 3], [6, 2, 7], [8, 3, 5], [9, 4, 2], [7, 6, 5]),
      text: (v) => `The edges of a cuboid from one corner are ${v.a} cm, ${v.b} cm and ${v.c} cm. Find its volume.`,
      answer: (v) => v.a * v.b * v.c, work: (v) => `${v.a} · ${v.b} · ${v.c} = ${fmt(v.a * v.b * v.c)}`,
      wrong: (v) => ({
        surface: [2 * (v.a * v.b + v.b * v.c + v.a * v.c), 'Found the surface', [['You found the area of all faces.', { unfold: 1 }], ['Volume is the space inside. Close the cuboid and fill it.', { unfold: 0 }], [`One layer has ${v.a} · ${v.b} cubes, and there are ${v.c} layers.`, { fill: 1 }]]],
        sum: [v.a + v.b + v.c, 'Added the edges', [['The sum of the edges is a length.', { side: 0.4 }], ['Count unit cubes: multiply the edges.', { fill: 1, side: 1 }]]] }),
      look: (v) => [[`The bottom layer has ${v.a} · ${v.b} unit cubes.`, { fill: 1 / v.c }], [`There are ${v.c} such layers.`, { fill: 1 }]]
    },
    prism: {
      name: 'Volume of a prism', type: 'prism', unit: 'cm³', sizes: sizes('S h', [12, 5], [15, 4], [24, 7], [18, 10], [30, 6]), dims: (v) => ({ n: 6, a: hexSide(v.S), h: v.h }),
      text: (v) => `The base of a prism has area ${v.S} cm². The height is ${v.h} cm. Find the volume.`,
      answer: (v) => v.S * v.h, work: (v) => `${v.S} · ${v.h} = ${fmt(v.S * v.h)}`,
      wrong: (v) => ({
        third: [(v.S * v.h) / 3, 'Took one third, as in a pyramid', [['One third is for a pyramid. A prism has the same width at every level.', { slice: 1, sliceAt: 0.2 }], ['So take the whole product.', { sliceAt: 1, fill: 1 }]]],
        twoBases: [2 * v.S * v.h, 'Counted both bases', [['A prism has two bases, but the layers start from one of them.', { fill: 0.1 }], ['Move one base up to the height h.', { fill: 1 }]]] }),
      look: () => [['One layer equals the base.', { slice: 1, sliceAt: 0.05 }], ['Fill the prism up to the height h.', { sliceAt: 1, fill: 1 }]]
    },
    pyramid: {
      name: 'Volume of a pyramid', type: 'pyramid', unit: 'cm³', sizes: sizes('n a h', [4, 6, 4], [4, 3, 5], [4, 9, 4], [4, 6, 7], [4, 12, 5]),
      text: (v) => `A regular square pyramid has base side ${v.a} cm and height ${v.h} cm. Find its volume.`,
      answer: (v) => (v.a ** 2 * v.h) / 3, work: (v) => `⅓ · ${v.a}² · ${v.h} = ${fmt((v.a ** 2 * v.h) / 3)}`,
      wrong: (v) => ({
        noThird: [v.a ** 2 * v.h, 'Forgot the ⅓', [[`${v.a}² · ${v.h} is the volume of the prism around the pyramid.`, { ghost: 1, ghostFill: 1 }], ['Pour the pyramid into it. It fills only one third.', { ghostFill: 1 / 3 }]]],
        half: [(v.a ** 2 * v.h) / 2, 'Took ½ instead of ⅓', [['Half is for a triangle on a plane.', { ghost: 1, ghostFill: 0.5 }], ['A pyramid is one third of the prism.', { ghostFill: 1 / 3 }]]],
        perimeter: [(4 * v.a * v.h) / 3, 'Used the perimeter of the base', [[`4 · ${v.a} is the perimeter of the base.`, { side: 0.2, el: 0.9 }], [`We need its area: ${v.a}² = ${fmt(v.a ** 2)} cm².`, { side: 1, el: 0.42 }]]] }),
      look: () => [['Compare the pyramid with the prism around it.', { ghost: 1 }], ['The pyramid is one third of the prism.', { ghostFill: 1 / 3 }]]
    },
    frustum: {
      name: 'Volume of a truncated pyramid', type: 'frustum', unit: 'cm³', sizes: sizes('n a b h', [4, 6, 3, 4], [4, 8, 2, 3], [4, 5, 2, 3], [4, 4, 1, 6], [4, 9, 3, 4]), valid: smallerSide,
      text: (v) => `The bases of a truncated pyramid are squares with sides ${v.a} cm and ${v.b} cm. The height is ${v.h} cm. Find the volume.`,
      answer: fr, work: (v) => `⅓ · ${v.h} · (${fmt(v.a ** 2)} + ${fmt(v.a * v.b)} + ${fmt(v.b ** 2)}) = ${fmt(fr(v))}`,
      wrong: (v) => ({
        noMiddle: [(v.h / 3) * (v.a ** 2 + v.b ** 2), 'Forgot the middle part √(Ss)', [['You added only the two bases.', { slice: 0, side: 0.3 }], [`The formula has one more part between them: √(S · s) = ${fmt(v.a * v.b)}.`, { slice: 1, sliceAt: 0.5 }]]],
        average: [(v.h * (v.a ** 2 + v.b ** 2)) / 2, 'Took the average of the bases', [['The average of the bases gives too much.', { side: 0.3 }], ['Use all three parts: S, √(Ss) and s. Then take one third.', { fill: 1 }]]],
        whole: [(v.a ** 2 * v.h) / 3, 'Used the formula of a whole pyramid', [['⅓Sh is for a pyramid with an apex at this height.', { side: 0.4 }], ['Here the top is cut off.', { tip: 1 }], ['Use the formula with both bases.', { tip: 0, side: 1 }]]] }),
      look: (v) => [[`Find the areas of the bases: ${fmt(v.a ** 2)} and ${fmt(v.b ** 2)} cm².`, { side: 0.3 }], [`The middle part is √(${fmt(v.a ** 2)} · ${fmt(v.b ** 2)}) = ${fmt(v.a * v.b)}.`], ['Add the three numbers and take one third of the height.', { side: 1, fill: 1 }]]
    },
    scale: {
      name: 'Longer edges', type: 'cuboid', unit: 'times', sizes: sizes('k', [2], [3], [4], [5]), dims: () => ({ a: 3, b: 3, c: 3 }), labels: { k: 'How many times longer' },
      text: (v) => `The edge of a cube becomes ${v.k} times longer. How many times larger does its volume become?`,
      answer: (v) => v.k ** 3, work: (v) => `${v.k}³ = ${v.k ** 3}`,
      wrong: (v) => ({
        linear: [v.k, 'Counted only the length', [[`The cube becomes ${v.k} times longer.`, { fill: 0.15 }], ['It also becomes wider and higher.', { fill: 1 }]]],
        squared: [v.k ** 2, 'Found the change of the area', [[`${v.k}² is for the surface.`, { unfold: 1 }], ['The volume has three directions, so take the third power.', { unfold: 0 }]]] }),
      look: (v) => [[`The large cube is ${v.k} small cubes long, ${v.k} wide and ${v.k} high.`, { az: 1 }], ['Multiply the three numbers.', { fill: 1 }]]
    }
  },
  first: [['cuboid', 0], ['prism', 0], ['pyramid', 0], ['frustum', 0], ['scale', 0]]
};

// ------------------------------------------------------------------ round solids
const cf = (v) => (v.h / 3) * (v.r ** 2 + v.r * v.r2 + v.r2 ** 2);
const smallerR = (v) => (v.r2 < v.r ? '' : 'The small radius must be less than the large one.');
const volumesRound = {
  id: 'volumes-round', name: 'Volumes of round solids', type: 'cylinder', slider: FILL,
  intro: 'A cylinder works like a prism and a cone works like a pyramid. The ball has its own formula, and we can find it with a cylinder.',
  params: [],
  variants: [
    from('cylinder', { tools: [{ label: 'One layer', on: { slice: 1 } }], calc: (v) => [['Volume', `π · ${v.r}² · ${v.h}`, about(v.r ** 2 * v.h, 'cm³')]],
      ggb: (v) => ['r=Slider(1,6,0.5)', 'h=Slider(1,10,0.5)', `SetValue(r,${v.r})`, `SetValue(h,${v.h})`, 'c=Cylinder((0,0,0),(0,0,h),r)', 'V=pi*r^2*h'], wolfram: (v) => `volume of cylinder radius ${v.r} height ${v.h}` }),
    from('cone', { tools: [{ label: 'Cylinder around it', on: { ghost: 1 } }, { label: 'Same volume in the cylinder', on: { ghost: 1, ghostFill: 1 / 3 } }], calc: (v) => [['Volume', third(`π · ${v.r}² · ${v.h}`), about((v.r ** 2 * v.h) / 3, 'cm³')]],
      ggb: (v) => ['r=Slider(1,8,0.5)', 'h=Slider(1,12,0.5)', `SetValue(r,${v.r})`, `SetValue(h,${v.h})`, 'c=Cone((0,0,0),(0,0,h),r)', 'V=pi*r^2*h/3'], wolfram: (v) => `volume of cone radius ${v.r} height ${v.h}` }),
    from('truncated-cone', { tools: [{ label: 'Whole cone', on: { tip: 1 } }], calc: (v) => [['Volume', third(`π · ${v.h} · (${fmt(v.r ** 2)} + ${fmt(v.r * v.r2)} + ${fmt(v.r2 ** 2)})`), about(cf(v), 'cm³')]],
      ggb: (v) => [...round.find((t) => t.id === 'truncated-cone').ggb(v).slice(0, -2), 'V=pi*h*(R^2+R*r+r^2)/3'], wolfram: (v) => `conical frustum bottom radius ${v.r} top radius ${v.r2} height ${v.h} volume` }),
    from('sphere', { name: 'Ball', tools: [{ label: 'Cylinder around it', on: { ghost: 1 } }, { label: 'Same volume in the cylinder', on: { ghost: 1, ghostFill: 2 / 3 } }], calc: (v) => [['Volume', `4/3 · π · ${v.r}³`, about((4 / 3) * v.r ** 3, 'cm³')]],
      ggb: (v) => ['R=Slider(1,12,0.5)', `SetValue(R,${v.r})`, 's=Sphere((0,0,0),R)', 'V=4*pi*R^3/3'], wolfram: (v) => `volume of sphere radius ${v.r}` })],
  terms: [
    ['Cylinder', 'Base πr² times the height, as in a prism.'],
    ['Cone', 'One third of the cylinder with the same base and height.'],
    ['Truncated cone', 'The whole cone minus the small cone on the top.'],
    ['Ball', 'Two thirds of the cylinder around it.'],
    ['Units', 'Volume is in cubic units. 1 dm³ is 1 litre.']],
  shorts: [
    { id: 'cylinder', title: 'Volume of a cylinder', type: 'cylinder', v: { r: 2.4, h: 4.6 }, steps: steps([
      ['Every layer of a cylinder is a circle equal to the base.', { slice: 1, sliceAt: 0.1 }, { set: { sliceAt: 0.02 }, math: 'πr^2' }],
      ['Put the layers together up to the height h.', { sliceAt: 1, fill: 1 }, { ms: 5000 }],
      ['The volume is the area of the base times the height.', { slice: 0 }, { math: 'V = πr^2h' }]]) },
    { id: 'cone', title: 'One third of a cylinder', type: 'cone', v: { r: 2.6, h: 4.6 }, steps: steps([
      ['Take a cone and a cylinder with the same base and the same height.', { ghost: 1 }],
      ['Fill the cone and pour it into the cylinder.', { fill: 1 }],
      ['One cone fills one third.', { ghostFill: 1 / 3 }],
      ['Three cones fill it to the top.', { ghostFill: 1 }],
      ['So the cone is one third of the cylinder.', { ghostFill: 1 / 3 }, { math: 'V = ⅓πr^2h' }]]) },
    { id: 'frustum', title: 'Truncated cone', type: 'coneFrustum', v: { r: 4, r2: 2, h: 3.4 }, steps: steps([
      ['Start with a whole cone.', {}, { set: { tip: 1 } }],
      ['Take away the small cone on the top.', { tip: 0 }],
      ['The difference of the two volumes gives this formula.', { fill: 1 }, { math: 'V = ⅓πh(R^2 + Rr + r^2)' }]]) },
    { id: 'ball', title: 'Volume of a ball', type: 'sphere', v: { r: 3 }, steps: steps([
      ['Put a ball into a cylinder. The height of the cylinder is 2R.', { ghost: 1, el: 0.2 }],
      ['The volume of this cylinder is πR² · 2R.', { az: 0.9 }, { math: '2πR^3' }],
      ['Pour the ball into the cylinder. It fills two thirds.', { ghostFill: 2 / 3 }, { ms: 4600 }],
      ['Two thirds of 2πR cubed is the volume of the ball.', {}, { math: 'V = ⁴⁄₃πR^3' }]]) },
    { id: 'why', title: 'Why two thirds', type: 'sphere', v: { r: 3 }, steps: steps([
      ['Take half of a ball and cut it at height d. The cut has area π(R² − d²).', { plane: 1, planeAt: 0.55, el: 0.25 }, { set: { planeAt: 0.1 }, math: 'πR^2 − πd^2' }],
      ['A cylinder with height R without a cone inside has the same area at the same level.', { planeAt: 0.85 }],
      ["So by Cavalieri's principle half of the ball is the cylinder minus the cone.", { plane: 0 }, { math: 'πR^3 − ⅓πR^3 = ⅔πR^3' }],
      ['The whole ball is twice as much.', { fill: 1 }, { math: 'V = ⁴⁄₃πR^3' }]]) }],
  formulas: [['Cylinder', 'V = πr^2h', 'cylinder'], ['Cone', 'V = ⅓πr^2h', 'cone'], ['Truncated cone', 'V = ⅓πh(R^2 + Rr + r^2)', 'frustum'], ['Ball', 'V = ⁴⁄₃πR^3', 'ball']],
  example: { task: 'A yurt is a cylinder with radius 3 m and height 2 m under a cone with height 1.5 m. Find the volume of air inside.', steps: ['Cylinder: π · 3² · 2 = 18π.', 'Cone: ⅓ · π · 3² · 1.5 = 4.5π.', 'Together 22.5π m³, about 70.7 m³.'] },
  kinds: {
    cylinder: {
      name: 'Volume of a cylinder', type: 'cylinder', pi: true, unit: 'cm³', sizes: sizes('r h', [3, 7], [4, 5], [5, 6], [6, 4], [3, 10]),
      text: (v) => `A cylinder has radius ${v.r} cm and height ${v.h} cm. Find its volume.`,
      answer: (v) => v.r ** 2 * v.h, work: (v) => `π · ${v.r}² · ${v.h} = ${fmt(v.r ** 2 * v.h)}π`,
      wrong: (v) => ({
        lateral: [2 * v.r * v.h, 'Found the lateral area', [['2πrh is the area of the side.', { unfold: 1, top: 0.12, bottom: 0.12 }], ['Volume is the space inside. Roll the cylinder back and fill it.', { unfold: 0, top: 1, bottom: 1 }], ['Each layer is πr².', { fill: 1 }]]],
        noSquare: [v.r * v.h, 'Forgot to square the radius', [['The base is a circle with area πr².', { slice: 1, sliceAt: 0.05 }], ['Square the radius, then multiply by the height.', { sliceAt: 1, fill: 1 }]]],
        diameter: [4 * v.r ** 2 * v.h, 'Used the diameter as the radius', [['Cut the cylinder through its axis.', { section: 1, az: 0.2, el: 0.2 }], [`${fmt(2 * v.r)} cm is the diameter. The radius is ${v.r} cm.`]]] }),
      look: () => [['One layer is a circle with area πr².', { slice: 1, sliceAt: 0.05 }], ['Fill the cylinder up to the height h.', { sliceAt: 1, fill: 1 }]]
    },
    cone: {
      name: 'Volume of a cone', type: 'cone', pi: true, unit: 'cm³', sizes: sizes('r h', [3, 4], [6, 5], [4, 9], [5, 6], [9, 4]),
      text: (v) => `A cone has radius ${v.r} cm and height ${v.h} cm. Find its volume.`,
      answer: (v) => (v.r ** 2 * v.h) / 3, work: (v) => `⅓ · π · ${v.r}² · ${v.h} = ${fmt((v.r ** 2 * v.h) / 3)}π`,
      wrong: (v) => ({
        noThird: [v.r ** 2 * v.h, 'Forgot the ⅓', [[`π · ${v.r}² · ${v.h} is the volume of the cylinder around the cone.`, { ghost: 1, ghostFill: 1 }], ['Pour the cone into it. It fills only one third.', { ghostFill: 1 / 3 }]]],
        half: [(v.r ** 2 * v.h) / 2, 'Took ½ instead of ⅓', [['Half is for a triangle on a plane.', { ghost: 1, ghostFill: 0.5 }], ['A cone is one third of the cylinder.', { ghostFill: 1 / 3 }]]],
        noSquare: [(v.r * v.h) / 3, 'Forgot to square the radius', [['The base is a circle.', { side: 0.2, el: 0.9 }], [`Its area is π · ${v.r}² = ${fmt(v.r ** 2)}π cm².`, { side: 1, el: 0.42 }]]] }),
      look: () => [['Compare the cone with the cylinder around it.', { ghost: 1 }], ['The cone is one third of the cylinder.', { ghostFill: 1 / 3 }]]
    },
    frustum: {
      name: 'Volume of a truncated cone', type: 'coneFrustum', pi: true, unit: 'cm³', sizes: sizes('r r2 h', [4, 1, 5], [6, 3, 4], [5, 2, 6], [7, 1, 3], [4, 2, 9]), valid: smallerR,
      text: (v) => `The radii of the bases of a truncated cone are ${v.r} cm and ${v.r2} cm. The height is ${v.h} cm. Find its volume.`,
      answer: cf, work: (v) => `⅓ · π · ${v.h} · (${fmt(v.r ** 2)} + ${fmt(v.r * v.r2)} + ${fmt(v.r2 ** 2)}) = ${fmt(cf(v))}π`,
      wrong: (v) => ({
        noMiddle: [(v.h / 3) * (v.r ** 2 + v.r2 ** 2), 'Forgot the middle part Rr', [['You used only R² and r².', { side: 0.3 }], [`The formula has one more part: R · r = ${fmt(v.r * v.r2)}.`, { slice: 1 }]]],
        noThird: [v.h * (v.r ** 2 + v.r * v.r2 + v.r2 ** 2), 'Forgot the ⅓', [['The solid comes from a cone, so take one third.', { tip: 1 }], ['The top cone is taken away, the ⅓ stays.', { tip: 0 }]]],
        average: [(v.h * (v.r ** 2 + v.r2 ** 2)) / 2, 'Took the average of the bases', [['The average of the bases gives too much.', { side: 0.3 }], ['Use R², Rr and r². Then take one third.', { side: 1, fill: 1 }]]] }),
      look: (v) => [['It is a cone without its top.', { tip: 1 }], ['Take the top away.', { tip: 0 }], [`Add R² = ${fmt(v.r ** 2)}, Rr = ${fmt(v.r * v.r2)} and r² = ${fmt(v.r2 ** 2)}.`, { fill: 1 }]]
    },
    ball: {
      name: 'Volume of a ball', type: 'sphere', pi: true, unit: 'cm³', sizes: sizes('r', [6], [9], [15], [1.5]),
      text: (v) => `The radius of a ball is ${v.r} cm. Find its volume.`,
      answer: (v) => (4 / 3) * v.r ** 3, work: (v) => `4/3 · π · ${v.r}³ = ${fmt((4 / 3) * v.r ** 3)}π`,
      wrong: (v) => ({
        area: [4 * v.r ** 2, 'Found the area', [['4πR² is the area of the sphere.', { discs: 1, az: 0, el: 0 }], ['Volume is the space inside.', { discs: 0, fill: 1, el: 0.42 }]]],
        noThird: [4 * v.r ** 3, 'Forgot to divide by 3', [['The cylinder around the ball has volume 2πR³.', { ghost: 1, el: 0.2 }], ['4πR³ is even more than this cylinder. The ball is only two thirds of it.', { ghostFill: 2 / 3 }]]],
        noFour: [v.r ** 3 / 3, 'Forgot the 4', [['Look at the cylinder around the ball. Its volume is 2πR³.', { ghost: 1, el: 0.2 }], ['The ball fills two thirds of it: 4/3 · πR³.', { ghostFill: 2 / 3 }]]] }),
      look: () => [['Put the ball into a cylinder. Its volume is 2πR³.', { ghost: 1, el: 0.2 }], ['The ball is two thirds of it.', { ghostFill: 2 / 3 }]]
    },
    inside: {
      name: 'Ball in a cylinder', type: 'sphere', pi: true, unit: 'cm³', sizes: sizes('r', [3], [6], [1.5], [9]),
      text: (v) => `A ball touches both bases and the side of a cylinder. The volume of the cylinder is ${fmt(2 * v.r ** 3)}π cm³. Find the volume of the ball.`,
      answer: (v) => (4 / 3) * v.r ** 3, work: (v) => `⅔ · ${fmt(2 * v.r ** 3)}π = ${fmt((4 / 3) * v.r ** 3)}π`,
      wrong: (v) => ({
        third: [(2 / 3) * v.r ** 3, 'Took one third, as for a cone', [['One third is for a cone.', { ghost: 1, ghostFill: 1 / 3, el: 0.2 }], ['A ball fills two thirds of the cylinder.', { ghostFill: 2 / 3 }]]],
        half: [v.r ** 3, 'Took a half', [['A half is too little.', { ghost: 1, ghostFill: 0.5, el: 0.2 }], ['A ball fills two thirds of the cylinder.', { ghostFill: 2 / 3 }]]] }),
      look: () => [['Look at the cylinder around the ball.', { ghost: 1, el: 0.2 }], ['The ball fills two thirds of it.', { ghostFill: 2 / 3 }]]
    }
  },
  first: [['cylinder', 0], ['cone', 0], ['frustum', 0], ['ball', 0], ['inside', 0]]
};

export default [volumesPoly, volumesRound];
