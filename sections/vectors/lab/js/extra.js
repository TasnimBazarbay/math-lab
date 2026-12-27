// What the topic pages add to content.js: short names, "Show why", more key words and 3D challenges.
export const GROUP = { m1: 'Parallel lines and planes', m2: 'Perpendicularity', m3: 'Angles', m4: 'Vectors', m5: 'Coordinates' };
export const SHORT = { m1t1: 'Axioms', m1t2: 'Parallel lines', m1t3: 'Two lines in space', m1t4: 'Line and plane', m1t5: 'Parallel planes', m2t1: 'Line ⟂ plane', m2t2: 'Three perpendiculars', m2t3: 'Distances', m3t1: 'Lines and planes', m3t2: 'Dihedral angle', m3t3: 'Perpendicular planes', m4t1: 'Operations with vectors', m4t2: 'Coplanar vectors', m4t3: 'Decomposition', m5t1: 'Vector coordinates', m5t2: 'Length and distance', m5t3: 'Equation of a plane' };

export const WHY = {
  m1t1: ['Read $\\in$ as "belongs to". A point is an element of a plane.', 'Read $\\subset$ as "lies in". By axiom A2 two common points are enough for the whole line to lie in the plane.', 'Read $\\cap$ as "intersection". By axiom A3 it is always a line, never one point.'],
  m1t2: ['The plane through $a$ and $c$ and the plane through $b$ and $c$ share line $c$. From this we get that $a$ and $b$ lie in one plane and cannot meet.', 'Parallel lines have the same or opposite directions, so one direction vector is the other times a number.'],
  m1t3: ['If the triple product is zero, the three vectors lie in one plane, and so do the lines. If it is not zero, the lines are skew.'],
  m1t4: ['The normal $\\vec n$ is perpendicular to the plane. If $\\vec d$ is not perpendicular to $\\vec n$, the line leaves the plane and crosses it.', 'If $\\vec d\\perp\\vec n$, the line goes along the plane. It is parallel to it, or lies in it if they have a common point.'],
  m1t5: ['Parallel planes have collinear normals, so $a,b,c$ are proportional. The last ratio must differ, or it is the same plane.', 'Move from one plane to the other along the normal. The change of $ax+by+cz$ is $|d_1-d_2|$; divide by the length of the normal.'],
  m2t1: ['The dot product is $|\\vec d_1||\\vec d_2|\\cos\\varphi$, and $\\cos90^\\circ=0$.', 'The normal is perpendicular to the plane. A line perpendicular to the plane has the same direction.'],
  m2t2: ['Triangle $AOB$ has a right angle at $O$, so this is the Pythagorean theorem.', 'Line $c$ is perpendicular to $AO$ because $AO\\perp\\alpha$. If also $c\\perp OB$, then $c$ is perpendicular to the plane $AOB$, and $AB$ lies in it.'],
  m2t3: ['Put the point into the equation of the plane and divide by the length of the normal.', 'The top is the volume of the box built on the three vectors, the bottom is the area of its base. Volume divided by base area is the height.'],
  m3t1: ['It is the formula for the angle between vectors. We take the absolute value because the angle between lines is not greater than $90^\\circ$.', 'The angle with the normal and the angle with the plane add up to $90^\\circ$, so cosine becomes sine.'],
  m3t2: ['If you turn both planes by $90^\\circ$ around the edge, you get their normals. So the angle between the normals is the same.', 'The height $h$, the radius $r$ of the inscribed circle and the slant height make a right triangle.'],
  m3t3: ['The planes are perpendicular when their normals are perpendicular. This is the dot product of the normals.'],
  m4t1: ['Go from $A$ to $B$, then from $B$ to $C$. The result is the same as going straight from $A$ to $C$.', 'To subtract a vector, add the opposite one.', 'Multiplying by $k$ stretches the vector $|k|$ times. A length is never negative.'],
  m4t2: ['Collinear vectors differ by a number $k$, so every coordinate changes the same number of times.', 'The determinant is the volume of the box built on the vectors. In one plane the box is flat, and its volume is 0.'],
  m4t3: ['Draw lines parallel to $\\vec a,\\vec b,\\vec c$ through the end of $\\vec p$. You get a box, and $\\vec p$ is its diagonal.', 'The basis vectors have length 1 and go along the axes, so the coefficients are the coordinates.'],
  m5t1: ['$\\overrightarrow{AB}=\\overrightarrow{OB}-\\overrightarrow{OA}$: end minus start.', 'Add the steps along each axis separately.', 'The midpoint is the average of the two ends.'],
  m5t2: ['Use the Pythagorean theorem twice: first in the base of the box, then with the height.', 'It is the length of vector $\\overrightarrow{AB}$.', 'The dot product can be found in two ways: with coordinates, and as $|\\vec a||\\vec b|\\cos\\varphi$.'],
  m5t3: ['For any point of the plane the vector from $(x_0, y_0, z_0)$ is perpendicular to the normal, so their dot product is 0.', 'Put $y=z=0$ and you get $x=p$. The numbers $p,q,r$ are the cuts on the axes.', 'The vector from the given point to any point of the line is collinear with $(p, q, r)$.'],
};
export const WORDS = {
  m1t1: [['Plane', 'A flat surface with no edges. It goes on forever.'], ['Theorem', 'A statement that we prove.'], ['Consequence', 'A fact that follows directly from an axiom or a theorem.']],
  m1t2: [['Coplanar lines', 'Lines that lie in one plane.'], ['Transitivity', 'If the first is parallel to the second and the second to the third, the first is parallel to the third.'], ['Midline', 'A segment that joins the midpoints of two sides of a triangle.']],
  m1t3: [['Parallel lines', 'They lie in one plane and do not meet.'], ['Common point', 'A point that belongs to both lines.'], ['Coinciding lines', 'The same line: all points are common.']],
  m1t4: [['Point of intersection', 'The only common point of a line and a plane.'], ['Line in a plane', 'All points of the line belong to the plane.'], ['Test', 'A condition that is enough to be sure. For example, the test for a line parallel to a plane.'], ['Slope', 'How steep the line is.']],
  m1t5: [['Cutting plane', 'A plane that crosses other planes.'], ['Line of intersection', 'The common line of two planes.'], ['Distance between planes', 'The length of a common perpendicular.'], ['Layer', 'The part of space between two parallel planes.']],
  m2t1: [['Right angle', 'An angle of 90°.'], ['Foot of the perpendicular', 'The point where the perpendicular meets the plane.'], ['Vertical', 'Perpendicular to the ground.']],
  m2t2: [['Foot of the oblique line', 'The point where the oblique line meets the plane.'], ['Converse theorem', 'The condition and the result change places.']],
  m2t3: [['Distance from a point to a plane', 'The length of the perpendicular from the point to the plane.'], ['Shortest path', 'It always goes along the perpendicular.'], ['Normal vector', 'A vector perpendicular to a plane.'], ['Triple product', 'A number: the volume of the box built on three vectors, with a sign.']],
  m3t1: [['Projection', 'The "shadow" of a line on a plane when light falls straight down.'], ['Acute angle', 'An angle less than 90°.'], ['Direction vector', 'A vector that goes along the line.']],
  m3t2: [['Edge', 'The common line of two half-planes.'], ['Face', 'Each of the two half-planes.'], ['Half-plane', 'A part of a plane on one side of a line.'], ['Obtuse angle', 'An angle greater than 90° and less than 180°.']],
  m3t3: [['Right dihedral angle', 'A dihedral angle of 90°.'], ['Normal vector', 'A vector perpendicular to a plane.'], ['Vertical plane', 'A plane that goes through a vertical line, like a wall.'], ['Condition', 'What must be true.']],
  m4t1: [['Length of a vector', 'The distance from its start to its end. Another word is magnitude.'], ['Zero vector', 'A vector whose start and end are the same point.'], ['Scalar', 'A number, not a vector.']],
  m4t2: [['Determinant', 'A number that we calculate from a table of coordinates.'], ['Proportional', 'One is the other times the same number.'], ['Triple product', 'The determinant of the coordinates of three vectors.']],
  m4t3: [['Coefficient', 'The number in front of a vector.'], ['Decomposition', 'Writing a vector as a sum along other vectors.'], ['Unique', 'There is only one way.']],
  m5t1: [['Origin', 'The point O(0, 0, 0) where the axes meet.'], ['Axis', 'A line with a direction and a unit.'], ['Midpoint', 'The point in the middle of a segment.']],
  m5t2: [['Magnitude', 'The length of a vector.'], ['Unit vector', 'A vector with length 1.'], ['Perpendicular vectors', 'Their dot product is zero.'], ['Square root', 'We need it in the length formula.']],
  m5t3: [['Intercept', 'The point where a plane or a line crosses an axis.'], ['Coefficient', 'The numbers a, b, c in the equation. They make the normal vector.'], ['Parameter', 'The number t that moves a point along the line.']],
};

/* 3D challenges for "Explore": [text, check(values)] */
const near = (a, b, e = 0.011) => Math.abs(a - b) <= e, rad = (d) => (d * Math.PI) / 180;
export const GOALS = {
  axioms: [['Put A, B and C on one line', (v) => v.d < 0.04], ['Move C to the distance 2.5 from line AB', (v) => near(v.d, 2.5)]],
  lines: [['Make a and b intersect at a right angle', (v) => v.h < 0.01 && v.th === 90], ['Make them parallel at the distance 2', (v) => near(v.h, 2) && v.th % 180 === 0], ['Make them skew with an angle of 30°', (v) => v.h > 0.01 && Math.min(v.th, 180 - v.th) === 30]],
  lineplane: [['Make the line parallel to the plane', (v) => v.phi === 0 && v.h > 0.01], ['Put the line in the plane', (v) => v.phi === 0 && v.h < 0.01], ['Make the line perpendicular to the plane', (v) => v.phi === 90]],
  planes: [['Make the planes parallel at the distance 3', (v) => v.psi === 0 && near(v.d, 3)], ['Tilt β to 45° and find the common line', (v) => v.psi === 45]],
  perp: [['Make l perpendicular to the plane', (v) => v.tau === 0], ['Make an angle of 60° between l and the plane', (v) => v.tau === 30]],
  threeperp: [['Make c perpendicular to the oblique line AB', (v) => v.w === 90], ['Make AB = 5', (v) => near(Math.hypot(v.h, v.r), 5, 0.02)]],
  dist: [['Put P at the distance 2 from the plane', (v) => v.mode === 'pp' && near(v.y * Math.sin(rad(v.tilt)) + v.z * Math.cos(rad(v.tilt)), 2, 0.05)], ['Make the distance between the planes 3', (v) => v.mode === 'pl' && near(v.k, 3)], ['Make skew lines with an angle of 90°', (v) => v.mode === 'sk' && v.th === 90]],
  angles: [['Find skew lines that are perpendicular', (v) => v.mode === 'll' && v.h > 0.01 && v.phi === 90], ['Make 45° between a line and a plane', (v) => v.mode === 'lp' && v.phi === 45]],
  dihedral: [['Make the faces perpendicular', (v) => v.phi === 90], ['Make an obtuse dihedral angle of 120°', (v) => v.phi === 120]],
  perpplanes: [['Keep a vertical and turn β to 90°', (v) => v.tau === 0 && v.psi === 90], ['Tilt a to 30°, but keep the planes perpendicular', (v) => v.tau === 30 && v.psi % 180 === 0]],
  vectors: [['Make a + b the zero vector', (v) => v.op === 'add' && ['x', 'y', 'z'].every((k) => near(v['a' + k] + v['b' + k], 0))], ['Make |a| = 3', (v) => near(Math.hypot(v.ax, v.ay, v.az), 3, 0.02)]],
  coplanar: [['Move c into the plane of a and b', (v) => near(2 * v.cz - 4 * v.cy + 2 * v.cx, 0)], ['Make c collinear with b', (v) => near(v.cx, 0) && near(v.cz, 2 * v.cy) && Math.abs(v.cy) > 0.05]],
  decomp: [['Make p = a + b + c', (v) => near(v.px, 3.5) && near(v.py, 2.5) && near(v.pz, 2)], ['Put p in the plane of a and b', (v) => near(v.pz, 0)]],
  coords: [['Put the midpoint M at the origin', (v) => v.A.every((x, i) => near(x + v.B[i], 0))], ['Make AB = 3', (v) => near(Math.hypot(...v.A.map((x, i) => v.B[i] - x)), 3)]],
  planeeq: [['Make the plane go through the origin', (v) => v.pl[3] === 0], ['Make the line parallel to the plane', (v) => near(v.pl[0] * v.dir[0] + v.pl[1] * v.dir[1] + v.pl[2] * v.dir[2], 0) && v.dir.some((x) => x)]],
};
