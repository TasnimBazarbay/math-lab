// Cylinder, cone, truncated cone, sphere.
import { exact, fmt, NO_BASES, sizes, steps } from './text.js';

const about = (c, unit) => `${fmt(c)}π ≈ ${fmt(c * Math.PI)} ${unit}`;
const slant = (v) => Math.hypot(v.h, v.r - (v.r2 || 0));

// ------------------------------------------------------------------ cylinder
const chord = (v) => 2 * Math.sqrt(v.r ** 2 - v.d ** 2);
const cylinder = {
  id: 'cylinder', name: 'Cylinder', type: 'cylinder', spin: true,
  intro: 'Turn a rectangle around one of its sides. The solid you get is a cylinder.',
  params: [{ k: 'r', label: 'Radius', sym: 'r', min: 1, max: 6, step: 0.5, v: 3 }, { k: 'h', label: 'Height', sym: 'h', min: 1, max: 10, step: 0.5, v: 5 }],
  terms: [
    ['Axis', 'The side that the rectangle turns around. It joins the centres of the bases.'],
    ['Bases', 'Two equal circles in parallel planes.'],
    ['Generatrix', 'A segment on the side that joins the bases. In a right cylinder it equals the height.'],
    ['Axial section', 'The cut through the axis. It is a rectangle with sides 2r and h.'],
    ['Section parallel to the axis', 'Also a rectangle with height h. The farther it is from the axis, the narrower it gets.'],
    ['Section parallel to the base', 'A circle equal to the base.']],
  pins: [
    { title: 'Base', text: 'One of two equal circles. The bases lie in parallel planes.', at: (s) => [-s.r * 0.45, s.h / 2, s.r * 0.35] },
    { title: 'Lateral surface', text: 'The curved side. Unrolled, it is a rectangle.', at: (s) => [s.r * 0.35, -s.h * 0.22, s.r * 0.94] },
    { title: 'Generatrix', text: 'A straight segment on the side that joins the bases. In a right cylinder it equals the height h.', at: (s) => [s.r * 0.92, s.h * 0.2, s.r * 0.38] },
    { title: 'Edge of the base', text: 'A circle of radius r. Its length is 2πr, and it becomes the width of the rectangle in the net.', at: (s) => [-s.r * 0.5, -s.h / 2, s.r * 0.86] }],
  shorts: [
    { id: 'made', title: 'How a cylinder is made', steps: steps([
      ['Take a rectangle and fix one side. That side is the axis.', { az: 0.7 }, { set: { sweep: 0.004 } }],
      ['Turn the rectangle around the axis.', { sweep: 1 }, { ms: 4200 }],
      ['One full turn makes a cylinder.', { az: 0.3 }]]) },
    { id: 'parts', title: 'Parts of a cylinder', steps: steps([
      ['The two bases are equal circles. Their radius is r.', { side: 0.25, el: 0.8 }],
      ['The side of the cylinder is called the lateral surface.', { side: 1, top: 0.2, bottom: 0.2, el: 0.25 }],
      ['The height h is the distance between the bases.', { top: 1, bottom: 1 }]]) },
    { id: 'net', title: 'Unroll the net', steps: steps([
      ['Cut the side from top to bottom.', { az: 0.9 }],
      ['Unroll it. The two bases open like lids.', { unfold: 1 }, { ms: 5000 }],
      ['The net is one rectangle and two circles.']]) },
    { id: 'lateral', title: 'Lateral area', steps: steps([
      ['We need only the side, without the bases.', { ...NO_BASES }],
      ['Unrolled, the side is a rectangle.', { unfold: 1 }, { ms: 4000 }],
      ['Its width is the edge of the base, 2πr. Its height is h.'],
      ['So the lateral area is 2πr times h.', {}, { math: 'S_L = 2πrh' }]]) },
    { id: 'total', title: 'Total area', steps: steps([
      ['Start with the net: one rectangle and two circles.', {}, { set: { unfold: 1 } }],
      ['The rectangle is the lateral area.', { ...NO_BASES }, { math: '2πrh' }],
      ['Each circle has area πr squared, and there are two.', { top: 1, bottom: 1, side: 0.15 }, { math: '2πr^2' }],
      ['Add them to get the total area.', { side: 1 }, { math: 'S_T = 2πr(r + h)' }]]) },
    { id: 'axial', title: 'Sections', steps: steps([
      ['Cut the cylinder through its axis. The cut is a rectangle.', { section: 1, az: 0.45, el: 0.25 }],
      ['Its height is h. Its width is the diameter 2r, not the radius.', { az: 0.15 }, { math: 'S = 2rh' }],
      ['Move the cut away from the axis. It is still a rectangle, but narrower.', { cutAt: 0.75, az: 0.7 }, { ms: 4600 }],
      ['Cut parallel to the base. Now the cut is a circle equal to the base.', { section: 0, cutAt: 0, slice: 1, el: 0.5 }]]) }],
  formulas: [['Lateral area', 'S_L = 2πrh', 'lateral'], ['Total area', 'S_T = 2πr(r + h)', 'total'], ['Axial section', 'S = 2rh', 'axial']],
  example: { task: 'The wall of a yurt is a cylinder with diameter 6 m and height 2 m. How much felt covers the wall?', steps: ['The radius is 6 : 2 = 3 m.', 'Only the side is covered: S = 2πrh = 2π · 3 · 2 = 12π.', 'The wall needs about 37.7 m² of felt.'] },
  tools: [{ label: 'Axial section', on: { section: 1 } }, { label: 'Cut beside the axis', on: { section: 1, cutAt: 0.6 } }, { label: 'Cut across', on: { slice: 1 } }],
  calc: (v) => [['Lateral area', `2π · ${v.r} · ${v.h}`, about(2 * v.r * v.h, 'cm²')], ['Total area', `2π · ${v.r} · (${v.r} + ${v.h})`, about(2 * v.r * (v.r + v.h), 'cm²')]],
  ggb: (v) => ['r=Slider(1,6,0.5)', 'h=Slider(1,10,0.5)', `SetValue(r,${v.r})`, `SetValue(h,${v.h})`, 'c=Cylinder((0,0,0),(0,0,h),r)', 'S_L=2*pi*r*h', 'S_T=2*pi*r*(r+h)'],
  wolfram: (v) => `surface area of cylinder radius ${v.r} height ${v.h}`,
  kinds: {
    lateral: {
      name: 'Lateral area', pi: true, unit: 'cm²', sizes: sizes('r h', [3, 5], [8, 3], [5, 9], [6, 8], [7, 4]),
      text: (v) => `A cylinder has radius ${v.r} cm and height ${v.h} cm. Find its lateral area.`,
      answer: (v) => 2 * v.r * v.h, work: (v) => `2π · ${v.r} · ${v.h} = ${fmt(2 * v.r * v.h)}π`,
      wrong: (v) => ({
        half: [v.r * v.h, 'Lost the 2 in 2πr', [['Unroll the side.', { unfold: 1, ...NO_BASES }], ['It looks like you used πr as the width. That covers only half of the rectangle.', { part: 0.5 }], [`The full width is 2πr = ${fmt(2 * v.r)}π cm.`, { part: 0 }]]],
        addedBases: [2 * v.r * (v.r + v.h), 'Added the bases', [['Lateral area means only the curved side.', { topBad: 1, bottomBad: 1 }], ['You also added the two bases, shown in red.', { unfold: 1 }], ['Take them away. The rectangle is left.', { ...NO_BASES }]]],
        volume: [v.r * v.r * v.h, 'Found the volume', [[`πr²h = ${fmt(v.r * v.r * v.h)}π is the volume. It tells how much fits inside.`, { fill: 1 }], ['The question asks about the surface, so empty the cylinder.', { fill: 0 }], ['Unroll it. Now the area is a flat rectangle.', { unfold: 1, ...NO_BASES }]]],
        diameter: [4 * v.r * v.h, 'Used the diameter as the radius', [['Cut the cylinder through its axis.', { section: 1, az: 0.2, el: 0.2 }], [`The width of the cut is the diameter, ${fmt(2 * v.r)} cm. You used it as the radius.`, { side: 0.3 }], [`The radius is half of it: ${v.r} cm.`, { section: 0, side: 1, el: 0.8 }]]] }),
      look: (v) => [['Unroll the side. It is a rectangle.', { unfold: 1, ...NO_BASES }], [`Its width is 2π · ${v.r} and its height is ${v.h}.`]]
    },
    total: {
      name: 'Total area', pi: true, unit: 'cm²', sizes: sizes('r h', [4, 6], [6, 10], [3, 7], [5, 8], [7, 9]),
      text: (v) => `A cylinder has radius ${v.r} cm and height ${v.h} cm. Find its total surface area.`,
      answer: (v) => 2 * v.r * (v.r + v.h), work: (v) => `2π · ${v.r} · (${v.r} + ${v.h}) = ${fmt(2 * v.r * (v.r + v.h))}π`,
      wrong: (v) => ({
        noBases: [2 * v.r * v.h, 'Forgot the bases', [[`${fmt(2 * v.r * v.h)}π cm² is only the curved side.`, { unfold: 1, ...NO_BASES }], ['Total area also needs the two bases, shown in red.', { top: 1, bottom: 1, topBad: 1, bottomBad: 1 }], [`They add 2 · π · ${v.r}² = ${fmt(2 * v.r * v.r)}π cm².`, { topBad: 0, bottomBad: 0 }]]],
        oneBase: [2 * v.r * v.h + v.r * v.r, 'Counted one base', [['Unroll the cylinder and count the circles.', { unfold: 1 }], ['You counted one base. The red one is missing.', { bottomBad: 1 }], [`Two bases give 2 · π · ${v.r}² = ${fmt(2 * v.r * v.r)}π cm².`, { bottomBad: 0 }]]],
        volume: [v.r * v.r * v.h, 'Found the volume', [[`πr²h = ${fmt(v.r * v.r * v.h)}π is the volume. It tells how much fits inside.`, { fill: 1 }], ['The question asks about the surface, so empty the cylinder.', { fill: 0 }], ['Unroll it and add the flat shapes.', { unfold: 1 }]]],
        diameter: [4 * v.r * (2 * v.r + v.h), 'Used the diameter as the radius', [['Cut the cylinder through its axis.', { section: 1, az: 0.2, el: 0.2 }], [`The width of the cut is the diameter, ${fmt(2 * v.r)} cm. You used it as the radius.`, { side: 0.3 }], [`The radius is half of it: ${v.r} cm.`, { section: 0, side: 1, el: 0.8 }]]] }),
      look: (v) => [['Look at the net. Start with the rectangle.', { unfold: 1, ...NO_BASES }], [`Its area is 2π · ${v.r} · ${v.h} = ${fmt(2 * v.r * v.h)}π cm².`], [`Then add two circles: ${fmt(2 * v.r * v.r)}π cm².`, { top: 1, bottom: 1 }]]
    },
    axial: {
      name: 'From the axial section', pi: true, unit: 'cm²', sizes: sizes('r h', [3, 8], [5, 7], [4, 9], [6, 5], [2, 7]),
      text: (v) => `The axial section of a cylinder is a rectangle ${fmt(2 * v.r)} cm wide and ${v.h} cm high. Find the total surface area of the cylinder.`,
      answer: (v) => 2 * v.r * (v.r + v.h), work: (v) => `r = ${fmt(2 * v.r)} : 2 = ${v.r}, 2π · ${v.r} · (${v.r} + ${v.h}) = ${fmt(2 * v.r * (v.r + v.h))}π`,
      wrong: (v) => ({
        diameter: [4 * v.r * (2 * v.r + v.h), 'Used the diameter as the radius', [['Cut the cylinder through its axis.', { section: 1, az: 0.2, el: 0.2 }], [`The width of the cut is the diameter, ${fmt(2 * v.r)} cm. You used it as the radius.`, { side: 0.3 }], [`The radius is half of it: ${v.r} cm.`, { section: 0, side: 1, el: 0.8 }]]],
        noBases: [2 * v.r * v.h, 'Forgot the bases', [['You found only the curved side.', { unfold: 1, ...NO_BASES }], ['Total area also needs the two bases, shown in red.', { top: 1, bottom: 1, topBad: 1, bottomBad: 1 }]]],
        section: [(2 * v.r * v.h) / Math.PI, 'Found the area of the section', [[`${fmt(2 * v.r)} · ${v.h} is the area of the cut, not of the surface.`, { section: 1, az: 0.2, el: 0.2 }], ['The surface is the net of the cylinder.', { section: 0, unfold: 1 }]]] }),
      look: (v) => [['The cut goes through the axis.', { section: 1, az: 0.2, el: 0.2 }], [`Its width is the diameter, so the radius is ${v.r} cm.`], ['Now unroll the cylinder and add the areas.', { section: 0, unfold: 1 }]]
    },
    height: {
      name: 'Find the height', unit: 'cm', sizes: sizes('r h', [5, 9], [3, 8], [4, 5], [6, 7]),
      text: (v) => `The lateral area of a cylinder is ${fmt(2 * v.r * v.h)}π cm² and its radius is ${v.r} cm. Find its height.`,
      answer: (v) => v.h, work: (v) => `${fmt(2 * v.r * v.h)}π : (2π · ${v.r}) = ${v.h}`,
      wrong: (v) => ({ half: [2 * v.h, 'Lost the 2 in 2πr', [['Unroll the side.', { unfold: 1, ...NO_BASES }], ['You divided by πr. That is only half of the width.', { part: 0.5 }], [`The full width is 2πr = ${fmt(2 * v.r)}π cm.`, { part: 0 }]]] }),
      look: (v) => [['Unroll the side. It is a rectangle.', { unfold: 1, ...NO_BASES }], [`Divide its area by its width, ${fmt(2 * v.r)}π cm.`]]
    },
    parallel: {
      name: 'Section parallel to the axis', unit: 'cm²', sizes: sizes('r h d', [5, 7, 3], [5, 6, 4], [10, 9, 6], [13, 10, 5]),
      text: (v) => `A cylinder has radius ${v.r} cm and height ${v.h} cm. It is cut parallel to the axis, ${v.d} cm away from it. Find the area of the section.`,
      valid: (v) => (v.d < v.r ? '' : 'The distance must be less than the radius.'),
      answer: (v) => chord(v) * v.h, work: (v) => `width 2√(${v.r}² − ${v.d}²) = ${fmt(chord(v))}, area ${fmt(chord(v))} · ${v.h} = ${fmt(chord(v) * v.h)}`,
      wrong: (v) => ({
        axial: [2 * v.r * v.h, 'Used the axial section', [[`${fmt(2 * v.r)} · ${v.h} is the cut through the axis.`, { section: 1, az: 0.3, el: 0.4 }], [`This cut is ${v.d} cm away from the axis, so it is narrower.`, { cutAt: v.d / v.r, az: 0.7 }]]],
        halfChord: [(chord(v) * v.h) / 2, 'Used half of the width', [['Look at the base from above.', { section: 1, cutAt: v.d / v.r, side: 0.3, el: 1.2, az: 0 }], [`The right triangle gives only half of the width: ${fmt(chord(v) / 2)} cm.`], ['Double it.', { el: 0.35 }]]] }),
      look: (v) => [['The section is a rectangle with the height of the cylinder.', { section: 1, cutAt: v.d / v.r, az: 0.7 }], [`Look from above. The radius ${v.r} and the distance ${v.d} make a right triangle.`, { side: 0.3, el: 1.2, az: 0 }], ['Its second leg is half of the width.']]
    },
    yurt: {
      name: 'Yurt wall', pi: true, unit: 'm²', sizes: sizes('r h', [3, 2], [4, 1.5], [2.5, 1.8], [3.5, 2]),
      text: (v) => `The wall of a yurt is a cylinder with diameter ${fmt(2 * v.r)} m and height ${v.h} m. Find the area of felt for the wall.`,
      answer: (v) => 2 * v.r * v.h, work: (v) => `r = ${v.r} m, 2π · ${v.r} · ${v.h} = ${fmt(2 * v.r * v.h)}π`,
      wrong: (v) => ({
        diameter: [4 * v.r * v.h, 'Used the diameter as the radius', [['Look at the yurt from above.', { el: 1.3 }], [`The diameter is ${fmt(2 * v.r)} m, so the radius is ${v.r} m.`]]],
        addedBases: [2 * v.r * (v.r + v.h), 'Added the bases', [['The floor and the ceiling are not part of the wall.', { topBad: 1, bottomBad: 1 }], ['Take them away and unroll the wall.', { ...NO_BASES, unfold: 1 }]]] }),
      look: () => [['The wall is the side of a cylinder.', { ...NO_BASES }], ['Unroll it into a rectangle.', { unfold: 1 }]]
    }
  },
  first: [['lateral', 0], ['total', 0], ['axial', 0], ['height', 0], ['parallel', 0], ['yurt', 0]]
};

// ------------------------------------------------------------------ cone
const rl = (v) => ({ r: v.r, h: Math.sqrt(v.l ** 2 - v.r ** 2) });
const longer = (v) => (v.l > v.r ? '' : 'The generatrix must be longer than the radius.');
const cone = {
  id: 'cone', name: 'Cone', type: 'cone', spin: true,
  intro: 'Turn a right triangle around one of its legs. The solid you get is a cone.',
  params: [{ k: 'r', label: 'Radius', sym: 'r', min: 1, max: 8, step: 0.5, v: 3 }, { k: 'h', label: 'Height', sym: 'h', min: 1, max: 12, step: 0.5, v: 4 }],
  terms: [
    ['Apex', 'The point at the top of the cone.'],
    ['Height', 'The perpendicular from the apex to the base. It lies on the axis.'],
    ['Generatrix', 'A segment from the apex to the edge of the base. All of them have the same length l.'],
    ['Axial section', 'The cut through the axis. It is an isosceles triangle with base 2r and sides l.'],
    ['Section parallel to the base', 'A circle. The closer it is to the apex, the smaller it gets.']],
  pins: [
    { title: 'Apex', text: 'All generatrices start here.', at: (s) => [0, s.h / 2, 0] },
    { title: 'Lateral surface', text: 'Unrolled, it is a sector of a circle with radius l.', at: (s) => [s.r * 0.2, -s.h * 0.1, s.r * 0.57] },
    { title: 'Generatrix', text: 'It goes from the apex to the edge of the base. Its length is l.', at: (s) => [s.r * 0.68, -s.h * 0.25, s.r * 0.31] },
    { title: 'Edge of the base', text: 'A circle with length 2πr. It becomes the arc of the sector.', at: (s) => [-s.r * 0.5, -s.h / 2, s.r * 0.86] }],
  shorts: [
    { id: 'made', title: 'How a cone is made', steps: steps([
      ['Take a right triangle and fix one leg. That leg is the axis.', { az: 0.7 }, { set: { sweep: 0.004 } }],
      ['Turn the triangle around the axis.', { sweep: 1 }, { ms: 4200 }],
      ['The other leg draws the base. The hypotenuse draws the side.', { az: 0.3 }]]) },
    { id: 'slant', title: 'Height and generatrix', steps: steps([
      ['Cut the cone through its axis. The cut is an isosceles triangle.', { section: 1, az: 0.2, el: 0.15 }],
      ['The height h is inside. The generatrix l is on the side.'],
      ['Together with the radius they make a right triangle.', {}, { math: 'l^2 = r^2 + h^2' }]]) },
    { id: 'net', title: 'Unroll the net', steps: steps([
      ['Cut the side along one generatrix.', { az: 0.9 }],
      ['Unroll it.', { unfold: 1 }, { ms: 5000 }],
      ['The net is a sector with radius l and a circle with radius r.'],
      ['The arc of the sector is as long as the edge of the base.', {}, { math: '2πr' }]]) },
    { id: 'lateral', title: 'Lateral area', steps: steps([
      ['Unroll only the side. It is a sector of a circle with radius l.', { unfold: 1, ...NO_BASES }, { ms: 4600 }],
      ['Its arc is 2πr.'],
      ['The area of a sector is half of the arc times the radius.', {}, { math: '½ · 2πr · l' }],
      ['So the lateral area is πrl.', {}, { math: 'S_L = πrl' }]]) },
    { id: 'total', title: 'Total area', steps: steps([
      ['The sector is the lateral area.', { ...NO_BASES }, { set: { unfold: 1 }, math: 'πrl' }],
      ['Add the base. A cone has only one.', { bottom: 1, side: 0.2 }, { math: 'πr^2' }],
      ['This is the total area.', { side: 1 }, { math: 'S_T = πr(l + r)' }]]) },
    { id: 'sections', title: 'Sections', steps: steps([
      ['Cut parallel to the base. The cut is a circle.', { slice: 1, sliceAt: 0.2 }],
      ['Move the cut to the apex. The circle gets smaller.', { sliceAt: 0.85 }, { ms: 4600 }],
      ['The cut through the axis is an isosceles triangle.', { slice: 0, section: 1, az: 0.2, el: 0.2 }]]) }],
  formulas: [['Generatrix', 'l^2 = r^2 + h^2', 'slant'], ['Lateral area', 'S_L = πrl', 'lateral'], ['Total area', 'S_T = πr(l + r)', 'total']],
  example: { task: 'A cone has radius 6 cm and height 8 cm. Find its total surface area.', steps: ['l² = 6² + 8² = 100, so l = 10 cm.', 'S = πr(l + r) = π · 6 · (10 + 6).', 'The total area is 96π cm², about 301.6 cm².'] },
  tools: [{ label: 'Axial section', on: { section: 1 } }, { label: 'Cut across', on: { slice: 1 } }],
  calc: (v) => { const l = slant(v); return [['Generatrix', `√(${v.r}² + ${v.h}²)`, `${fmt(l)} cm`], ['Lateral area', `π · ${v.r} · ${exact(l, 'l')}`, about(v.r * l, 'cm²')], ['Total area', `π · ${v.r} · (${exact(l, 'l')} + ${v.r})`, about(v.r * (l + v.r), 'cm²')]]; },
  ggb: (v) => ['r=Slider(1,8,0.5)', 'h=Slider(1,12,0.5)', `SetValue(r,${v.r})`, `SetValue(h,${v.h})`, 'c=Cone((0,0,0),(0,0,h),r)', 'l=sqrt(r^2+h^2)', 'S_L=pi*r*l', 'S_T=pi*r*(l+r)'],
  wolfram: (v) => `surface area of cone radius ${v.r} height ${v.h}`,
  kinds: {
    slant: {
      name: 'Find the generatrix', unit: 'cm', sizes: sizes('r h', [3, 4], [6, 8], [5, 12], [8, 15], [9, 12]),
      text: (v) => `A cone has radius ${v.r} cm and height ${v.h} cm. Find its generatrix.`,
      answer: slant, work: (v) => `√(${v.r}² + ${v.h}²) = √${fmt(v.r ** 2 + v.h ** 2)} = ${fmt(slant(v))}`,
      wrong: (v) => ({
        sum: [v.r + v.h, 'Added the legs', [['Cut the cone through its axis.', { section: 1, az: 0.2, el: 0.15 }], ['r and h are the legs of a right triangle. The generatrix is the hypotenuse, so it is shorter than their sum.']]],
        noRoot: [v.r ** 2 + v.h ** 2, 'Forgot the square root', [['Cut the cone through its axis.', { section: 1, az: 0.2, el: 0.15 }], ['You found l squared. Take the square root.']]] }),
      look: () => [['Cut the cone through its axis.', { section: 1, az: 0.2, el: 0.15 }], ['Use the Pythagorean theorem for r, h and l.']]
    },
    lateral: {
      name: 'Lateral area', pi: true, unit: 'cm²', sizes: sizes('r l', [3, 5], [4, 9], [6, 10], [5, 13], [2, 7]), dims: rl, valid: longer,
      text: (v) => `The radius of a cone is ${v.r} cm and its generatrix is ${v.l} cm. Find its lateral area.`,
      answer: (v) => v.r * v.l, work: (v) => `π · ${v.r} · ${v.l} = ${fmt(v.r * v.l)}π`,
      wrong: (v) => ({
        twoPi: [2 * v.r * v.l, 'Used the cylinder formula', [['2πr · l would be a full rectangle, as in a cylinder.', { az: 0.9 }], ['Unroll the cone. The side is a sector, not a rectangle.', { unfold: 1, ...NO_BASES }], ['Its area is half of the arc times the radius: πrl.']]],
        plusBase: [v.r * (v.l + v.r), 'Added the base', [['Lateral area means only the side.', { unfold: 1 }], ['You also added the base, shown in red.', { bottomBad: 1 }], ['Take it away.', { bottom: 0.12 }]]],
        square: [v.l ** 2, 'Took the whole circle', [['πl² is a full circle with radius l.', { unfold: 1, ...NO_BASES }], ['The side is only a part of that circle: a sector with arc 2πr.']]] }),
      look: () => [['Unroll the side. It is a sector with radius l.', { unfold: 1, ...NO_BASES }], ['Its arc is 2πr. Take half of the arc times l.']]
    },
    total: {
      name: 'Total area', pi: true, unit: 'cm²', sizes: sizes('r h', [6, 8], [3, 4], [5, 12], [9, 12], [8, 15]),
      text: (v) => `A cone has radius ${v.r} cm and height ${v.h} cm. Find its total surface area.`,
      answer: (v) => v.r * (slant(v) + v.r), work: (v) => `l = ${fmt(slant(v))} cm, π · ${v.r} · (${fmt(slant(v))} + ${v.r}) = ${fmt(v.r * (slant(v) + v.r))}π`,
      wrong: (v) => ({
        noBase: [v.r * slant(v), 'Forgot the base', [['You found only the side.', { unfold: 1, bottom: 0.12 }], ['The base is missing, shown in red.', { bottom: 1, bottomBad: 1 }], [`Add π · ${v.r}² = ${fmt(v.r ** 2)}π cm².`, { bottomBad: 0 }]]],
        usedHeight: [v.r * (v.h + v.r), 'Used the height instead of the generatrix', [[`You used the height ${v.h} cm for the side.`, { section: 1, az: 0.2, el: 0.15 }], [`The side is tilted. Its length is the generatrix: ${fmt(slant(v))} cm.`], ['Now unroll the cone and add the areas.', { section: 0, unfold: 1 }]]],
        twoBases: [v.r * (slant(v) + 2 * v.r), 'Counted two bases', [['A cylinder has two bases. A cone has one base and an apex.', { az: 1.1 }], ['Look at the net: one sector and one circle.', { unfold: 1 }]]] }),
      look: (v) => [['First find the generatrix.', { section: 1, az: 0.2, el: 0.15 }], [`l = ${fmt(slant(v))} cm.`], ['Then add the sector and the base.', { section: 0, unfold: 1 }]]
    },
    angle: {
      name: 'Angle of the net', unit: '°', sizes: sizes('r l', [2, 6], [3, 4], [4, 5], [3, 9], [2, 8]), dims: rl, valid: longer,
      text: (v) => `A cone has radius ${v.r} cm and generatrix ${v.l} cm. Its side is unrolled into a sector. Find the angle of the sector.`,
      answer: (v) => (360 * v.r) / v.l, work: (v) => `360° · ${v.r} : ${v.l} = ${fmt((360 * v.r) / v.l)}°`,
      wrong: (v) => ({ rest: [360 - (360 * v.r) / v.l, 'Found the empty part', [['Unroll the side.', { unfold: 1, ...NO_BASES }], ['You found the angle of the part that is missing from the full circle.'], ['The sector itself is the blue part.']]], half: [(180 * v.r) / v.l, 'Used 180° instead of 360°', [['Unroll the side.', { unfold: 1, ...NO_BASES }], ['A full circle with radius l has 360°. Compare the arc with the full circle.']]] }),
      look: (v) => [['Unroll the side.', { unfold: 1, ...NO_BASES }], [`Its arc is 2π · ${v.r}. A full circle with radius ${v.l} is 2π · ${v.l}.`], ['The sector is the same part of 360°.']]
    }
  },
  first: [['slant', 0], ['lateral', 1], ['total', 0], ['angle', 0], ['total', 2]]
};

// ------------------------------------------------------------------ truncated cone
const smaller = (v) => (v.r2 < v.r ? '' : 'The small radius must be less than the large one.');
const latC = (v) => (v.r + v.r2) * slant(v);
const coneFrustum = {
  id: 'truncated-cone', name: 'Truncated cone', type: 'coneFrustum', spin: true,
  intro: 'Cut a cone with a plane parallel to its base and take away the top. The rest is a truncated cone.',
  params: [{ k: 'r', label: 'Large radius', sym: 'R', min: 2, max: 8, step: 0.5, v: 5 }, { k: 'r2', label: 'Small radius', sym: 'r', min: 0.5, max: 7.5, step: 0.5, v: 2 }, { k: 'h', label: 'Height', sym: 'h', min: 1, max: 10, step: 0.5, v: 4 }],
  fix: (v) => { if (v.r2 > v.r - 0.5) v.r2 = v.r - 0.5; },
  terms: [
    ['Bases', 'Two circles with different radii in parallel planes.'],
    ['Height', 'The distance between the bases.'],
    ['Generatrix', 'The part of a generatrix of the whole cone between the bases. We write it as l.'],
    ['Axial section', 'The cut through the axis. It is an isosceles trapezoid with bases 2R and 2r.'],
    ['Another way to make it', 'Turn a right trapezoid around its shorter side, the one perpendicular to the bases.']],
  pins: [
    { title: 'Small base', text: 'A circle with radius r.', at: (s) => [-s.r2 * 0.4, s.h / 2, s.r2 * 0.3] },
    { title: 'Lateral surface', text: 'Unrolled, it is a part of a ring.', at: (s) => { const q = (s.r + s.r2) / 2; return [q * 0.3, 0, q * 0.95]; } },
    { title: 'Large base', text: 'A circle with radius R. It is parallel to the small base.', at: (s) => [-s.r * 0.5, -s.h / 2, s.r * 0.86] }],
  shorts: [
    { id: 'cut', title: 'Cut off the top', steps: steps([
      ['Start with a whole cone.', { az: 0.8 }, { set: { tip: 1 } }],
      ['Cut it with a plane parallel to the base.', { el: 0.25 }],
      ['Take the small cone away. A truncated cone is left.', { tip: 0 }]]) },
    { id: 'made', title: 'Turn a trapezoid', steps: steps([
      ['Take a right trapezoid. Fix the side perpendicular to the bases.', { az: 0.7 }, { set: { sweep: 0.004 } }],
      ['Turn it around that side.', { sweep: 1 }, { ms: 4200 }],
      ['The result is the same solid.', { az: 0.3 }]]) },
    { id: 'slant', title: 'Find the generatrix', steps: steps([
      ['The cut through the axis is an isosceles trapezoid.', { section: 1, az: 0.15, el: 0.15 }],
      ['Its bases are 2R and 2r. Its height is h.'],
      ['The difference of the radii and h are the legs of a right triangle.', {}, { math: 'l^2 = h^2 + (R − r)^2' }]]) },
    { id: 'net', title: 'Unroll the net', steps: steps([
      ['Cut the side along one generatrix.', { az: 0.9 }],
      ['Unroll it.', { unfold: 1 }, { ms: 5000 }],
      ['The side is a part of a ring. The bases are two different circles.']]) },
    { id: 'lateral', title: 'Lateral area', steps: steps([
      ['Unroll only the side. Its long arc is 2πR, its short arc is 2πr.', { unfold: 1, ...NO_BASES }],
      ['It works like a trapezoid: half of the sum of the arcs, times l.', {}, { math: '½(2πR + 2πr)l' }],
      ['So the lateral area is this.', {}, { math: 'S_L = π(R + r)l' }]]) },
    { id: 'total', title: 'Total area', steps: steps([
      ['Start with the side.', { ...NO_BASES }, { set: { unfold: 1 }, math: 'π(R + r)l' }],
      ['Add the two circles. They are different.', { top: 1, bottom: 1, side: 0.2 }, { math: 'πR^2 + πr^2' }],
      ['This is the total area.', { side: 1 }, { math: 'S_T = π(R + r)l + πR^2 + πr^2' }]]) }],
  formulas: [['Generatrix', 'l^2 = h^2 + (R − r)^2', 'slant'], ['Lateral area', 'S_L = π(R + r)l', 'lateral'], ['Total area', 'S_T = π(R + r)l + πR^2 + πr^2', 'total']],
  example: { task: 'The roof of a yurt is a truncated cone. The radii of its bases are 3 m and 0.6 m, and the generatrix is 2.5 m. How much felt covers the roof?', steps: ['Only the side is covered: S = π(R + r)l.', 'S = π · (3 + 0.6) · 2.5 = 9π.', 'The roof needs about 28.3 m² of felt.'] },
  tools: [{ label: 'Axial section', on: { section: 1 } }, { label: 'Whole cone', on: { tip: 1 } }, { label: 'Cut across', on: { slice: 1 } }],
  calc: (v) => { const l = slant(v), L = latC(v); return [['Generatrix', `√(${v.h}² + ${fmt(v.r - v.r2)}²)`, `${fmt(l)} cm`], ['Lateral area', `π · (${v.r} + ${v.r2}) · ${exact(l, 'l')}`, about(L, 'cm²')], ['Total area', `side + ${fmt(v.r ** 2)}π + ${fmt(v.r2 ** 2)}π`, about(L + v.r ** 2 + v.r2 ** 2, 'cm²')]]; },
  ggb: (v) => ['R=Slider(2,8,0.5)', 'r=Slider(0.5,7.5,0.5)', 'h=Slider(1,10,0.5)', `SetValue(R,${v.r})`, `SetValue(r,${v.r2})`, `SetValue(h,${v.h})`, 'side=Surface((R+(r-R)*u)*cos(t),(R+(r-R)*u)*sin(t),h*u,u,0,1,t,0,2*pi)', 'low=Circle((0,0,0),R,zAxis)', 'high=Circle((0,0,h),r,zAxis)', 'l=sqrt(h^2+(R-r)^2)', 'S_L=pi*(R+r)*l'],
  wolfram: (v) => `conical frustum bottom radius ${v.r} top radius ${v.r2} height ${v.h} surface area`,
  kinds: {
    slant: {
      name: 'Find the generatrix', unit: 'cm', sizes: sizes('r r2 h', [7, 4, 4], [6, 2, 3], [9, 3, 8], [8, 3, 12], [10, 4, 8]), valid: smaller,
      text: (v) => `The radii of the bases of a truncated cone are ${v.r} cm and ${v.r2} cm. Its height is ${v.h} cm. Find its generatrix.`,
      answer: slant, work: (v) => `√(${v.h}² + (${v.r} − ${v.r2})²) = ${fmt(slant(v))}`,
      wrong: (v) => ({
        wholeRadius: [Math.hypot(v.r, v.h), 'Used the large radius', [['Cut through the axis.', { section: 1, az: 0.15, el: 0.15 }], [`The leg is not the whole radius ${v.r} cm. The small base covers ${v.r2} cm of it.`], [`Only ${fmt(v.r - v.r2)} cm is left.`]]],
        sum: [v.h + v.r - v.r2, 'Added the legs', [['Cut through the axis.', { section: 1, az: 0.15, el: 0.15 }], ['The generatrix is the hypotenuse. Use the Pythagorean theorem.']]] }),
      look: () => [['Cut through the axis. It is a trapezoid.', { section: 1, az: 0.15, el: 0.15 }], ['The legs are the height and the difference of the radii.']]
    },
    lateral: {
      name: 'Lateral area', pi: true, unit: 'cm²', sizes: sizes('r r2 l', [6, 2, 5], [7, 3, 6], [5, 4, 9], [8, 3, 10], [9, 5, 7]),
      dims: (v) => ({ r: v.r, r2: v.r2, h: Math.sqrt(v.l ** 2 - (v.r - v.r2) ** 2) }), valid: (v) => smaller(v) || (v.l > v.r - v.r2 ? '' : 'The generatrix is too short for these radii.'),
      text: (v) => `The radii of the bases of a truncated cone are ${v.r} cm and ${v.r2} cm. Its generatrix is ${v.l} cm. Find its lateral area.`,
      answer: (v) => (v.r + v.r2) * v.l, work: (v) => `π · (${v.r} + ${v.r2}) · ${v.l} = ${fmt((v.r + v.r2) * v.l)}π`,
      wrong: (v) => ({
        wholeCone: [v.r * v.l, 'Used only the large radius', [['πRl is the side of a whole cone.', { tip: 1 }], ['Here the top is cut off.', { tip: 0 }], ['The side has two arcs, so use both radii.', { unfold: 1, ...NO_BASES }]]],
        plusBases: [(v.r + v.r2) * v.l + v.r ** 2 + v.r2 ** 2, 'Added the bases', [['Lateral area means only the side.', { unfold: 1 }], ['You also added both circles, shown in red.', { topBad: 1, bottomBad: 1 }], ['Take them away.', { ...NO_BASES }]]],
        difference: [(v.r - v.r2) * v.l, 'Subtracted the radii', [['Unroll the side.', { unfold: 1, ...NO_BASES }], ['Its two arcs are 2πR and 2πr. Take half of their sum, so the radii are added.']]] }),
      look: () => [['Unroll the side. It is a part of a ring.', { unfold: 1, ...NO_BASES }], ['Take half of the sum of the arcs, times l.']]
    },
    total: {
      name: 'Total area', pi: true, unit: 'cm²', sizes: sizes('r r2 h', [7, 4, 4], [6, 2, 3], [9, 3, 8], [8, 3, 12]), valid: smaller,
      text: (v) => `A truncated cone has radii ${v.r} cm and ${v.r2} cm and height ${v.h} cm. Find its total surface area.`,
      answer: (v) => latC(v) + v.r ** 2 + v.r2 ** 2, work: (v) => `l = ${fmt(slant(v))} cm, ${fmt(latC(v))}π + ${fmt(v.r ** 2)}π + ${fmt(v.r2 ** 2)}π = ${fmt(latC(v) + v.r ** 2 + v.r2 ** 2)}π`,
      wrong: (v) => ({
        noBases: [latC(v), 'Forgot the bases', [['You found only the side.', { unfold: 1, ...NO_BASES }], ['Both circles are missing, shown in red.', { top: 1, bottom: 1, topBad: 1, bottomBad: 1 }]]],
        oneBase: [latC(v) + v.r ** 2, 'Forgot the small base', [['Unroll the solid and count the circles.', { unfold: 1 }], ['The small one is missing.', { topBad: 1 }]]],
        usedHeight: [(v.r + v.r2) * v.h + v.r ** 2 + v.r2 ** 2, 'Used the height instead of the generatrix', [[`You used the height ${v.h} cm for the side.`, { section: 1, az: 0.15, el: 0.15 }], [`The side is tilted. The generatrix is ${fmt(slant(v))} cm.`]]] }),
      look: (v) => [['First find the generatrix.', { section: 1, az: 0.15, el: 0.15 }], [`l = ${fmt(slant(v))} cm.`], ['Then add the side and both circles.', { section: 0, unfold: 1 }]]
    },
    axial: {
      name: 'Axial section', unit: 'cm²', sizes: sizes('r r2 h', [5, 2, 4], [6, 3, 7], [8, 2, 5], [7, 4, 6]), valid: smaller,
      text: (v) => `The radii of the bases of a truncated cone are ${v.r} cm and ${v.r2} cm. Its height is ${v.h} cm. Find the area of the axial section.`,
      answer: (v) => (v.r + v.r2) * v.h, work: (v) => `½ · (${fmt(2 * v.r)} + ${fmt(2 * v.r2)}) · ${v.h} = ${fmt((v.r + v.r2) * v.h)}`,
      wrong: (v) => ({
        radii: [((v.r + v.r2) * v.h) / 2, 'Used radii instead of diameters', [['Cut through the axis.', { section: 1, az: 0.15, el: 0.15 }], [`The bases of the trapezoid are the diameters: ${fmt(2 * v.r)} and ${fmt(2 * v.r2)} cm.`]]],
        noHalf: [2 * (v.r + v.r2) * v.h, 'Forgot the ½ of a trapezoid', [['The cut is a trapezoid.', { section: 1, az: 0.15, el: 0.15 }], ['Its area is half of the sum of the bases, times the height.']]] }),
      look: () => [['Cut through the axis.', { section: 1, az: 0.15, el: 0.15 }], ['It is a trapezoid. Its bases are two diameters.']]
    }
  },
  first: [['slant', 0], ['lateral', 0], ['total', 1], ['axial', 0], ['lateral', 2]]
};

// ------------------------------------------------------------------ sphere
const cutR = (v) => Math.sqrt(v.r ** 2 - v.d ** 2);
const inside = (v) => (v.d < v.r ? '' : 'The distance must be less than the radius.');
const plane = (v) => ({ plane: 1, planeAt: v.d / v.r, el: 0.25 });
const sphere = {
  id: 'sphere', name: 'Sphere', type: 'sphere', spin: true,
  slider: { k: 'planeAt', label: 'Move a plane', min: 0, max: 1.3, on: { plane: 1 } },
  intro: 'A sphere is all points in space at the same distance R from one point, the centre. Together with the space inside it is called a ball.',
  params: [{ k: 'r', label: 'Radius', sym: 'R', min: 1, max: 12, step: 0.5, v: 3 }],
  terms: [
    ['Sphere and ball', 'A sphere is only the surface. A ball is the surface with everything inside.'],
    ['Radius', 'A segment from the centre to the sphere.'],
    ['Chord and diameter', 'A chord joins two points of the sphere. A chord through the centre is a diameter, and it equals 2R.'],
    ['Great circle', 'The section through the centre. Its radius is R.'],
    ['Tangent plane', 'A plane with exactly one common point with the sphere. It is perpendicular to the radius at that point.'],
    ['Tangents from one point', 'All segments of tangents from one point to a sphere are equal.']],
  pins: [
    { title: 'Centre', text: 'Every point of the sphere is at distance R from it.', at: () => [0, 0, 0] },
    { title: 'Great circle', text: 'A section through the centre, like the equator of the Earth.', at: (s) => [-s.r * 0.6, 0, s.r * 0.8] },
    { title: 'Parallel', text: 'A section that does not go through the centre. Its radius is less than R.', at: (s) => [s.r * 0.4, s.r / 2, s.r * 0.768] },
    { title: 'Pole', text: 'The end of the axis. All meridians meet here.', at: (s) => [0, s.r, 0] }],
  shorts: [
    { id: 'made', title: 'How a sphere is made', steps: steps([
      ['Take a half circle and fix its diameter.', { az: 0.7 }, { set: { sweep: 0.004 } }],
      ['Turn it around the diameter. The arc draws a sphere.', { sweep: 1 }, { ms: 4400 }],
      ['Every point of the sphere is at distance R from the centre.', { az: 0.3 }]]) },
    { id: 'planes', title: 'Plane and sphere', steps: steps([
      ['The plane is farther than R. It does not meet the sphere.', { el: 0.2 }, { set: { plane: 1, planeAt: 1.3 }, math: 'd > R' }],
      ['Now the distance is exactly R. The plane touches the sphere at one point.', { planeAt: 1 }, { math: 'd = R' }],
      ['Closer than R it cuts the sphere. The cut is a circle.', { planeAt: 0.5, el: 0.35 }, { math: 'd < R' }]]) },
    { id: 'section', title: 'Radius of a section', steps: steps([
      ['Cut the sphere at distance d from the centre.', { planeAt: 0.6, el: 0.2 }, { set: { plane: 1, planeAt: 0.9 } }],
      ['R, d and the radius r of the cut make a right triangle. R is the hypotenuse.', { az: 0.1, el: 0.08 }],
      ['So we can find r.', {}, { math: 'r^2 = R^2 − d^2' }],
      ['Through the centre d is 0. The cut is the largest one, a great circle.', { planeAt: 0, el: 0.35 }, { math: 'r = R' }]]) },
    { id: 'area', title: 'Area of a sphere', steps: steps([
      ['A sphere has no flat net. You cannot unroll it without stretching.', { az: 1.2 }],
      ['But its area equals four great circles.', { discs: 1, az: 0, el: 0 }, { ms: 4600 }],
      ['Each circle is πR squared.', {}, { math: 'S = 4πR^2' }]]) },
    { id: 'around', title: 'A cylinder around it', steps: steps([
      ['Put the sphere into a cylinder that touches it on all sides.', { ghost: 1, el: 0.2 }],
      ['The radius of the cylinder is R and its height is 2R.', { az: 0.9 }],
      ['The side of this cylinder has area 2πR · 2R. It is the same as the area of the sphere.', { az: 0.3 }, { math: '4πR^2' }]]) }],
  formulas: [['Area', 'S = 4πR^2', 'area'], ['Radius of a section', 'r^2 = R^2 − d^2', 'section'], ['Tangent plane', 'd = R', 'planes']],
  example: { task: 'A sphere with radius 13 cm is cut by a plane 5 cm from its centre. Find the area of the section.', steps: ['The section is a circle with r² = R² − d² = 169 − 25 = 144.', 'Its area is πr².', 'The area is 144π cm².'] },
  tools: [{ label: 'Four great circles', on: { discs: 1, az: 0, el: 0 } }, { label: 'Cylinder around it', on: { ghost: 1 } }],
  calc: (v) => [['Area of the sphere', `4π · ${v.r}²`, about(4 * v.r ** 2, 'cm²')], ['Great circle', `π · ${v.r}²`, about(v.r ** 2, 'cm²')]],
  ggb: (v) => ['R=Slider(1,12,0.5)', 'd=Slider(0,14,0.5)', `SetValue(R,${v.r})`, `SetValue(d,${fmt(v.r / 2)})`, 's=Sphere((0,0,0),R)', 'p: z=d', 'c=IntersectConic(p,s)', 'S=4*pi*R^2'],
  wolfram: (v) => `surface area of sphere radius ${v.r}`,
  kinds: {
    area: {
      name: 'Area of a sphere', pi: true, unit: 'cm²', sizes: sizes('r', [3], [5], [7], [6], [9]),
      text: (v) => `The radius of a sphere is ${v.r} cm. Find its area.`,
      answer: (v) => 4 * v.r ** 2, work: (v) => `4π · ${v.r}² = ${fmt(4 * v.r ** 2)}π`,
      wrong: (v) => ({
        oneCircle: [v.r ** 2, 'Found one great circle', [['πR² is only one great circle.', { plane: 1, planeAt: 0, el: 0.4 }], ['The whole sphere equals four of them.', { plane: 0, discs: 1, az: 0, el: 0 }]]],
        noSquare: [4 * v.r, 'Forgot to square the radius', [['4πR is a length, not an area.', { az: 1.2 }], ['Take four circles. The area of each one is πR².', { discs: 1, az: 0, el: 0 }]]],
        diameter: [16 * v.r ** 2, 'Used the diameter as the radius', [[`${fmt(2 * v.r)} cm is the diameter, from side to side.`, { ghost: 1, el: 0.2 }], [`The radius is ${v.r} cm.`, { ghost: 0 }]]] }),
      look: () => [['The area of a sphere equals four great circles.', { discs: 1, az: 0, el: 0 }], ['Find πR² and multiply it by 4.']]
    },
    section: {
      name: 'Radius of a section', unit: 'cm', sizes: sizes('r d', [5, 3], [5, 4], [10, 6], [13, 5], [13, 12]), valid: inside,
      text: (v) => `A sphere with radius ${v.r} cm is cut by a plane ${v.d} cm from its centre. Find the radius of the section.`,
      answer: cutR, work: (v) => `√(${v.r}² − ${v.d}²) = √${fmt(v.r ** 2 - v.d ** 2)} = ${fmt(cutR(v))}`,
      wrong: (v) => ({
        minus: [v.r - v.d, 'Subtracted the lengths', [['Look at the triangle inside.', plane(v)], ['r is a leg of a right triangle, so use squares: r² = R² − d².']]],
        plus: [Math.hypot(v.r, v.d), 'Added the squares', [['Look at the triangle inside.', plane(v)], ['R is the longest side, the hypotenuse. So subtract: r² = R² − d².']]],
        noRoot: [v.r ** 2 - v.d ** 2, 'Forgot the square root', [['You found r squared.', plane(v)], ['Take the square root.']]] }),
      look: (v) => [['The radius of the section is a leg of a right triangle.', plane(v)], ['The hypotenuse is R and the other leg is d.']]
    },
    sectionArea: {
      name: 'Area of a section', pi: true, unit: 'cm²', sizes: sizes('r d', [6, 2], [7, 3], [9, 4], [5, 1], [8, 5]), valid: inside,
      text: (v) => `A sphere with radius ${v.r} cm is cut by a plane ${v.d} cm from its centre. Find the area of the section.`,
      answer: (v) => v.r ** 2 - v.d ** 2, work: (v) => `r² = ${v.r}² − ${v.d}² = ${fmt(v.r ** 2 - v.d ** 2)}, S = ${fmt(v.r ** 2 - v.d ** 2)}π`,
      wrong: (v) => ({
        great: [v.r ** 2, 'Used the radius of the sphere', [[`π · ${v.r}² is the section through the centre.`, { plane: 1, planeAt: 0, el: 0.4 }], [`This one is ${v.d} cm away, so it is smaller.`, plane(v)]]],
        minus: [(v.r - v.d) ** 2, 'Subtracted the lengths', [['Look at the triangle inside.', plane(v)], ['Subtract the squares, not the lengths.']]],
        plus: [v.r ** 2 + v.d ** 2, 'Added the squares', [['Look at the triangle inside.', plane(v)], ['R is the hypotenuse, so subtract d² from R².']]] }),
      look: (v) => [['The section is a circle.', plane(v)], ['First find r² = R² − d². Then the area is πr².']]
    },
    great: {
      name: 'From the great circle', pi: true, unit: 'cm²', sizes: sizes('r', [4], [6], [8], [10]),
      text: (v) => `The area of a great circle of a sphere is ${fmt(v.r ** 2)}π cm². Find the area of the sphere.`,
      answer: (v) => 4 * v.r ** 2, work: (v) => `4 · ${fmt(v.r ** 2)}π = ${fmt(4 * v.r ** 2)}π`,
      wrong: (v) => ({ twice: [2 * v.r ** 2, 'Counted two circles', [['Two circles cover only a half of the sphere.', { plane: 1, planeAt: 0, el: 0.3 }], ['The whole sphere needs four.', { plane: 0, discs: 1, az: 0, el: 0 }]]] }),
      look: () => [['A great circle goes through the centre.', { plane: 1, planeAt: 0, el: 0.4 }], ['The area of the sphere is four such circles.', { plane: 0, discs: 1, az: 0, el: 0 }]]
    },
    position: {
      name: 'Plane and sphere', unit: '', sizes: sizes('r d', [5, 5], [6, 4], [4, 5], [7, 2]),
      options: () => ['The plane cuts the sphere', 'The plane touches the sphere', 'They have no common points'],
      text: (v) => `The radius of a sphere is ${v.r} cm. A plane is ${v.d} cm from its centre. How are they placed?`,
      answer: (v) => (v.d < v.r ? 0 : v.d === v.r ? 1 : 2), work: (v) => `d = ${v.d} and R = ${v.r}, so d ${v.d < v.r ? '<' : v.d === v.r ? '=' : '>'} R`,
      wrong: () => ({}), look: (v) => [['Compare the distance with the radius.', { plane: 1, planeAt: Math.min(1.35, v.d / v.r), el: 0.12 }], ['Less than R: a circle. Equal to R: one point. More than R: nothing in common.']]
    }
  },
  first: [['area', 0], ['section', 0], ['sectionArea', 0], ['position', 0], ['great', 1]]
};

export default [cylinder, cone, coneFrustum, sphere];
