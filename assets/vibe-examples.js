// Small 3D examples for Vibe coding, one for every topic. A student can run them, change the numbers and make something new, also without an AI.
// The commands are in assets/scene3d.js. A key is the id of a topic of Solids or the folder of a section.

const EXAMPLES = {
  prism: ['A prism opens like a box', `// prism(sides, radius, height, colour)
const p = prism(6, 2, 5, '#4f8cff');
const lid = prism(6, 2, 0.15, '#e79ab0');
label('hexagonal prism', 0, 6.6, 0);
label('h = 5', 2.6, 2.5, 0);
tick((t) => { lid.position.y = 5.1 + Math.abs(Math.sin(t)) * 1; });`],
  cuboid: ['The diagonal of a cuboid', `const a = 5, b = 3, c = 4;
const room = box(a, c, b, '#c0dffd'); // width, height, depth
room.material.transparent = true;
room.material.opacity = 0.35;
line([-a/2, 0, -b/2], [a/2, c, b/2], '#e0463e');
line([-a/2, 0, -b/2], [a/2, 0, b/2], '#0a7444');
const d = Math.sqrt(a*a + b*b + c*c);
label('d = ' + d.toFixed(2), 0, c + 0.8, 0, '#e0463e');`],
  pyramid: ['A pyramid with its height', `const side = 5, h = 5;
const p = pyramid(4, side / Math.sqrt(2), h, '#4f8cff');
p.rotation.y = Math.PI / 4;
p.material.transparent = true;
p.material.opacity = 0.45;
line([0, 0, 0], [0, h, 0], '#e0463e');           // the height
line([0, 0, side/2], [0, h, 0], '#0a7444');      // the apothem
line([0, 0, 0], [0, 0, side/2], '#0c3c78');
label('h', 0.35, h * 0.4, 0, '#e0463e');
label('apothem', 0.2, h * 0.55, side/2, '#0a7444');`],
  'truncated-pyramid': ['The cut top flies away', `// frustum(bottom radius, top radius, height, colour, sides)
frustum(3.5, 1.75, 3, '#4f8cff', 4);
const top = pyramid(4, 1.75, 3, '#e79ab0');
tick((t) => { top.position.y = 4.5 + 1.2 + Math.sin(t) * 1.1; });
label('truncated pyramid', 0, -0.7, 3);`],
  'regular-polyhedra': ['All five regular polyhedra', `const all = [
  ['tetrahedron', new THREE.TetrahedronGeometry(1.5), '#4f8cff'],
  ['cube', new THREE.BoxGeometry(1.9, 1.9, 1.9), '#5fc6d3'],
  ['octahedron', new THREE.OctahedronGeometry(1.5), '#e79ab0'],
  ['dodecahedron', new THREE.DodecahedronGeometry(1.4), '#c9c1f5'],
  ['icosahedron', new THREE.IcosahedronGeometry(1.4), '#f0a04b']
];
all.forEach(([name, shape, color], i) => {
  const angle = i / 5 * Math.PI * 2, x = Math.cos(angle) * 4, z = Math.sin(angle) * 4;
  const m = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ color, flatShading: true }));
  m.position.set(x, 2, z);
  scene.add(m);
  label(name, x, 4.2, z);
  tick((t) => { m.rotation.set(t * 0.6, t, 0); });
});`],
  cylinder: ['A cylinder fills with water', `const r = 2, h = 5;
const glass = cylinder(r, h, '#c0dffd');
glass.material.transparent = true;
glass.material.opacity = 0.3;
const water = cylinder(r * 0.97, h, '#1f61ec');
label('V = π · 2² · 5 ≈ ' + (Math.PI * r * r * h).toFixed(1), 0, h + 0.9, 0);
tick((t) => {
  const part = (1 - Math.cos(t)) / 2 * 0.98 + 0.01;
  water.scale.y = part;
  water.position.y = h * part / 2;
});`],
  cone: ['A triangle turns and makes a cone', `const r = 3, h = 5;
const shape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(r, 0), new THREE.Vector2(0, h)]);
const triangle = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: '#e0463e', side: THREE.DoubleSide }));
scene.add(triangle);
const c = cone(r, h, '#4f8cff');
c.material.transparent = true;
c.material.opacity = 0.35;
label('r = 3', r / 2, -0.4, 0);
label('l = ' + Math.hypot(r, h).toFixed(2), r * 0.8, h * 0.6, 0, '#0a7444');
tick((t) => { triangle.rotation.y = t * 1.5; });`],
  'truncated-cone': ['A bucket and its missing top', `frustum(3, 1.5, 4, '#4f8cff');
const top = cone(1.5, 4, '#e79ab0');
top.material.transparent = true;
tick((t) => { top.material.opacity = 0.25 + 0.2 * Math.sin(t * 2); top.position.y = 6; });
label('R = 3', 3.2, 0, 0);
label('r = 1.5', 2.2, 4, 0);`],
  sphere: ['A ball inside its cylinder', `const r = 2.5;
sphere(r, '#4f8cff');
const can = cylinder(r, 2 * r, '#5fc6d3');
can.material.transparent = true;
can.material.opacity = 0.25;
label('ball : cylinder = 2 : 3', 0, 2 * r + 0.9, 0);`],
  'volumes-polyhedra': ['Three pyramids make one cube', `// three equal pyramids: together they are the cube
const a = 4, colors = ['#4f8cff', '#e79ab0', '#f0a04b'];
const top = [a, a, a];
const bases = [
  [[0,0,0], [a,0,0], [a,0,a], [0,0,a]],
  [[0,0,0], [0,a,0], [a,a,0], [a,0,0]],
  [[0,0,0], [0,0,a], [0,a,a], [0,a,0]]
];
const away = [[0,0,0], [0,1.2,-1.2], [-1.2,1.2,0]];
bases.forEach(([p, q, r, s], i) => {
  const points = [p,q,r, p,r,s, p,q,top, q,r,top, r,s,top, s,p,top].flat();
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  shape.computeVertexNormals();
  const m = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ color: colors[i], side: THREE.DoubleSide }));
  scene.add(m);
  tick((t) => { const k = (1 - Math.cos(t)) * 0.9; m.position.set(...away[i].map((x) => x * k)); });
});
label('V of a pyramid = 1/3 of the cube', a / 2, a + 2.6, a / 2);`],
  'volumes-round': ['A cone, a ball and a cylinder', `const r = 1.6, h = 2 * r;
const k = cone(r, h, '#e79ab0'), b = sphere(r, '#4f8cff'), c = cylinder(r, h, '#5fc6d3');
k.position.x = -4.2;
c.position.x = 4.2;
label('1', -4.2, h + 0.8, 0);
label('2', 0, h + 0.8, 0);
label('3', 4.2, h + 0.8, 0);
label('volumes are 1 : 2 : 3', 0, -0.9, 2.5);`],
  derivatives: ['A plane that touches a surface', `const f = (x, y) => 3 - (x * x + y * y) / 4;
surface(f, 3);
const touch = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshStandardMaterial({ color: '#e0463e', side: THREE.DoubleSide, transparent: true, opacity: 0.6 }));
scene.add(touch);
const dot = point(0, 0, 0);
tick((t) => {
  const x = 1.9 * Math.cos(t * 0.7), y = 1.9 * Math.sin(t * 0.7);
  dot.position.set(x, f(x, y), -y);
  touch.position.copy(dot.position);
  // the slopes in two directions give the direction of the plane
  touch.lookAt(touch.position.clone().add(new THREE.Vector3(x / 2, 1, -y / 2)));
});
label('the slope changes from point to point', 0, 4.6, 0);`],
  integrals: ['A graph turns into a solid', `const f = (x) => Math.sqrt(x) + 0.4;
const solid = spin(f, 0, 5, '#4f8cff'); // turns the graph around the x axis
solid.material.transparent = true;
solid.material.opacity = 0.5;
curve((x) => [x, f(x), 0], 0, 5, '#e0463e');
line([-1, 0, 0], [6, 0, 0]);
let V = 0;
for (let i = 0; i < 1000; i++) V += Math.PI * f(i * 0.005) ** 2 * 0.005;
label('V = π ∫ f² dx ≈ ' + V.toFixed(1), 2.5, 3.7, 0);`],
  limits: ['The hill of sin r / r', `// at r = 0 the formula does not work, but the limit is 1
const f = (x, y) => { const r = Math.hypot(x, y) * 3; return r ? 3 * Math.sin(r) / r : 3; };
surface(f, 4);
const dot = point(0, 0, 0);
tick((t) => { const x = 4 * Math.abs(Math.cos(t * 0.5)); dot.position.set(x, f(x, 0) + 0.1, 0); });
label('limit', 0, 3.9, 0, '#e0463e');`],
  exponential: ['Every tower is two times higher', `[0, 1, 2, 3, 4, 5].forEach((x) => {
  const tower = box(0.8, 2 ** x / 5, 0.8, x % 2 ? '#5fc6d3' : '#4f8cff');
  tower.position.x = x * 1.2 - 3;
  label(2 ** x, x * 1.2 - 3, 2 ** x / 5 + 0.5, 0);
});
curve((x) => [x * 1.2 - 3, 2 ** x / 5, 0.6], 0, 5, '#e0463e');`],
  vectors: ['Three vectors and their sum', `const v = [[3, 0, 0], [0, 0, 2], [0, 2.5, 0]], colors = ['#4f8cff', '#e79ab0', '#2f9e6e'];
let at = [0, 0, 0];
v.forEach((step, i) => {
  const next = at.map((x, k) => x + step[k]);
  line(at, next, colors[i]);
  point(...next, colors[i]);
  at = next;
});
line([0, 0, 0], at, '#e0463e');
label('a + b + c', at[0] / 2, at[1] / 2 + 0.5, at[2] / 2, '#e0463e');`],
  roots: ['Areas and volumes from roots', `// a square with the area S has the side √S, a cube with the volume V has the edge ∛V
[1, 8, 27, 64].forEach((V, i) => {
  const a = Math.cbrt(V), x = [-5, -3, 0, 4.2][i];
  const c = box(a, a, a, i % 2 ? '#e79ab0' : '#4f8cff');
  c.position.x = x;
  label('V = ' + V, x, a + 0.9, 0);
  label('edge ' + a.toFixed(0), x, -0.5, a / 2);
});`],
  functions: ['One graph in three places', `// the same parabola: first as it is, then moved up, then turned over
const shapes = [['y = x²', (x) => x * x, '#7a8696'], ['y = x² + 2', (x) => x * x + 2, '#4f8cff'], ['y = 4 - x²', (x) => 4 - x * x, '#e0463e']];
shapes.forEach(([name, f, color], i) => {
  const z = i * 2.5 - 2.5;
  curve((x) => [x, f(x), z], -2, 2, color);
  point(0, f(0), z, color);
  label(name, 2.6, f(2) + 0.4, z, color);
});
line([0, 0, -3.5], [0, 0, 3.5]);`],
  logarithms: ['Equal steps, growing numbers', `// every tower is two times higher, but the red balls go up by equal steps: they show the logarithm
[1, 2, 4, 8].forEach((N, i) => {
  const x = i * 2.4 - 3.6, k = Math.log2(N);
  const tower = box(1, N / 2, 1, '#4f8cff');
  tower.position.x = x;
  label(N, x, N / 2 + 0.6, 0);
  point(x, k, 3, '#e0463e');
  label(k, x, k + 0.6, 3, '#e0463e');
});
line([-3.6, 0, 3], [3.6, 3, 3], '#e0463e');`],
  trigonometry: ['One line, two shadows', `const at = (t) => [t * 0.7 - 4.4, 1.5 * Math.sin(t), 1.5 * Math.cos(t)];
curve(at, 0, 4 * Math.PI, '#4f8cff');
curve((t) => [at(t)[0], at(t)[1], -2.5], 0, 4 * Math.PI, '#e0463e');
curve((t) => [at(t)[0], -2, at(t)[2]], 0, 4 * Math.PI, '#2f9e6e');
const dot = point(0, 0, 0);
tick((t) => dot.position.set(...at((t * 1.5) % (4 * Math.PI))));
label('sin x', 3, 2, -2.5, '#e0463e');
label('cos x', 3, -2, 2.2, '#2f9e6e');`],
  probability: ['1000 throws of two dice', `const sums = Array(13).fill(0);
for (let i = 0; i < 1000; i++) {
  const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6);
  sums[a + b]++;
}
for (let s = 2; s <= 12; s++) {
  const bar = box(0.7, sums[s] / 40, 0.7, s === 7 ? '#e79ab0' : '#4f8cff');
  bar.position.x = s - 7;
  label(s, s - 7, -0.4, 0.7);
}
label('the sum 7 comes most often', 0, 5.8, 0);`]
};
const ANY = [
  ['Waves', `const f = (x, y, t = 0) => Math.sin(x * 1.5 + t) * Math.cos(y * 1.5);
const s = surface(f, 4);
const p = s.geometry.attributes.position;
tick((t) => {
  for (let i = 0; i < p.count; i++) p.setY(i, f(p.getX(i), p.getZ(i), t));
  p.needsUpdate = true;
  s.geometry.computeVertexNormals();
});`],
  ['A spring', `curve((a) => [2 * Math.cos(a), a / 6, 2 * Math.sin(a)], 0, 36, '#1f61ec', 0.14);
const ball = point(0, 0, 0, '#e0463e');
ball.scale.setScalar(2.4);
tick((t) => { const a = 18 + 18 * Math.sin(t * 0.6); ball.position.set(2 * Math.cos(a), a / 6, 2 * Math.sin(a)); });`]
];

/** → [[name, code]]: the example of the topic is the first */
export const examplesFor = (id) => [EXAMPLES[id] || EXAMPLES[String(id).split('/')[0]], ...ANY].filter(Boolean);

/** Problems for Vibe coding in a live lesson. They give conditions, not a recipe: the student has to find out what to build. */
const TASKS = {
  prism: ['Build a solid with exactly 8 faces, where 6 of them are rectangles. Write its volume next to it.', 'Build two different solids with straight side edges and the same volume, 60.'],
  cuboid: ['Build a box where the diagonal is exactly 7 and all three sides are whole numbers. Show the diagonal.', 'A box must hold 24 unit cubes. Build the one that needs the least paper.'],
  pyramid: ['Build a solid that takes exactly one third of a box with the base 6 by 6 and the height 5. Show them together.', 'Build a solid with 5 vertices and 5 faces and show its shortest way from the top to the base.'],
  'truncated-pyramid': ['Build what stays when you cut off the top half of a pyramid with a flat cut. Show both parts.', 'Build a stage for a statue: two square bases, 6 by 6 and 3 by 3, and four equal side faces.'],
  'regular-polyhedra': ['Build a solid where all faces are the same and exactly 4 faces meet in every vertex.', 'Build a fair dice that is not a cube. Explain why it is fair.'],
  cylinder: ['Build a can for 100 cubic units of juice. Write r and h next to it.', 'Take a sheet 12 by 6. It can be rolled in two ways. Build both and show which one holds more.'],
  cone: ['Build the solid that a right triangle with the legs 3 and 4 makes when it turns around the longer leg. Show the movement.', 'Build a party hat for a head of radius 3 so that the slant side is exactly 5.'],
  'truncated-cone': ['Build a bucket: 2 at the bottom, 3 at the top, 4 high. Show the part that is missing to a sharp top.', 'Build a lamp shade and show its generatrix.'],
  sphere: ['Build a ball that touches all sides of a box. How much of the box is empty?', 'Cut a ball of radius 5 so that the section has the radius 3. Show the cut.'],
  'volumes-polyhedra': ['Show with a figure why a pyramid takes exactly one third of a prism.', 'Build two solids that look different but have the same volume. Write the calculation next to them.'],
  'volumes-round': ['Show three solids whose volumes are 1 : 2 : 3.', 'How many balls of melted ice cream fit in one cone? Build it with your own sizes.'],
  derivatives: ['Build a hill and put something on it that shows how steep it is at one point.', 'Show a place in space where the slope is zero in every direction.'],
  integrals: ['Turn the graph of y = √x around the x axis and show what appears.', 'Show how many thin slices can give the volume of a round solid.'],
  limits: ['Show something that comes closer and closer to a wall and never touches it.', 'Build a surface with one hole. What value would close the hole?'],
  exponential: ['Show in 3D how fast something grows when it doubles every step. Compare it with steady growth.', 'Build a tower where every next floor is half of the floor below. How high can it be?'],
  vectors: ['Show three vectors that do not lie in one plane, and one vector that is their sum.', 'Build a room and show the shortest way between two lines that never meet.'],
  axioms: ['Build two lines that never meet and are not parallel. Show how far they are from each other.', 'Build three planes that meet in only one point.'],
  perpendicular: ['Build a pole that stands straight on a floor. Show how you can check it with only two lines.', 'Build a pyramid with one side edge perpendicular to the base. Mark all right angles.'],
  angles: ['Build a door that opens and closes. Show the angle between the door and the wall.', 'Build a roof where the two slopes make an angle of 120°.'],
  coordinates: ['Put a drone at the point (2, 3, 4) and show its three steps from the start.', 'Build a plane that cuts the axes at 2, 3 and 4.'],
  roots: ['Build a cube whose volume is exactly two times the volume of a cube with the edge 2. Write its edge as a root.', 'Turn the graph of y = √x around the x axis. Show where the radius of the solid is 2 and where it is 3.'],
  functions: ['Build a machine: a number goes in, the rule 2x + 1 works, another number comes out. Try three inputs.', 'Show one graph and its copies: moved, stretched and turned over. Write the formula next to each copy.'],
  logarithms: ['Build towers with the heights 1, 2, 4 and 8. Show the logarithm of each height next to it. Which numbers grow by equal steps?', 'Turn the graph of y = log₂ x around the x axis. Show where the radius of the solid is 0 and where it is 2.'],
  trigonometry: ['Build a Ferris wheel that turns. Show the height of one cabin as a wave.', 'Show in 3D why the same height on a circle belongs to two different angles.'],
  probability: ['Throw two dice many times and show the results as a 3D picture. Which sum comes most often?', 'Build a wheel of fortune where the chance to win is exactly 1/4.']
};
export const tasksFor = (id) => TASKS[id] || TASKS[String(id).split('/')[0]] || ['Build a 3D figure that explains the main idea of this topic to somebody who missed the lesson.', 'Find something from real life that shows this topic and build it in 3D.'];
