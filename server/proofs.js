// Checked proofs. The chat shows them word for word, because an AI that retells a proof makes mistakes in it.
// Each proof: what it is about (for the AI), the English text and the Russian text.
export const PROOFS = {
  pyramid: ['volume of a pyramid, V = Sh/3, one third of a prism', `**Volume of a pyramid: V = Sh/3**

Take a triangular prism ABCA₁B₁C₁ with base area S and height h. The planes A₁BC and A₁BC₁ cut it into three triangular pyramids: A₁ABC, A₁BCC₁ and A₁BB₁C₁.

1. A₁BCC₁ and A₁BB₁C₁ have the same apex A₁. Their bases BCC₁ and BB₁C₁ are two equal halves of the parallelogram BCC₁B₁, so they lie in one plane. The areas of the bases and the heights are equal. So the volumes are equal.
2. A₁ABC has base ABC and apex A₁. The pyramid BA₁B₁C₁ has base A₁B₁C₁ and apex B. The bases are equal, and both heights are h. So the volumes are equal.
3. BA₁B₁C₁ and A₁BB₁C₁ are the same pyramid with different names. So all three volumes are equal, and each one is Sh/3.
4. Any triangular pyramid with base area S and height h has the same volume, because pyramids with equal base areas and equal heights have equal volumes (Cavalieri's principle).
5. For any other pyramid, divide the base into triangles S₁, S₂, … The small pyramids have the same height h. The sum is S₁h/3 + S₂h/3 + … = Sh/3.

Be careful: the three pyramids have equal volumes, but they can have different shapes.

**Show it in class.** Fill an open pyramid with sand and pour it into a prism with the same base and height. The prism is full after three times.`,
  `**Объём пирамиды: V = Sh/3**

Возьмём треугольную призму ABCA₁B₁C₁ с площадью основания S и высотой h. Плоскости A₁BC и A₁BC₁ делят её на три треугольные пирамиды: A₁ABC, A₁BCC₁ и A₁BB₁C₁.

1. У A₁BCC₁ и A₁BB₁C₁ общая вершина A₁. Их основания BCC₁ и BB₁C₁ это две равные половины параллелограмма BCC₁B₁, поэтому они лежат в одной плоскости. Площади оснований и высоты равны. Значит, объёмы равны.
2. У A₁ABC основание ABC и вершина A₁. У пирамиды BA₁B₁C₁ основание A₁B₁C₁ и вершина B. Основания равны, обе высоты равны h. Значит, объёмы равны.
3. BA₁B₁C₁ и A₁BB₁C₁ это одна и та же пирамида, записанная по-разному. Поэтому все три объёма равны, и каждый составляет Sh/3.
4. У любой треугольной пирамиды с площадью основания S и высотой h такой же объём: пирамиды с равными площадями оснований и равными высотами имеют равные объёмы (принцип Кавальери).
5. Основание любой другой пирамиды делим на треугольники S₁, S₂, … У маленьких пирамид та же высота h. Сумма: S₁h/3 + S₂h/3 + … = Sh/3.

Осторожно: объёмы трёх пирамид равны, но форма у них может быть разной.

**Показать на уроке.** Насыпьте песок в открытую пирамиду и пересыпьте в призму с таким же основанием и высотой. Призма заполнится за три раза.`],

  cone: ['volume of a cone, V = πr²h/3', `**Volume of a cone: V = πr²h/3**

Compare the cone with a pyramid that has the same height h and the same base area S = πr².

1. Cut both solids with a plane parallel to the bases, at distance x from the apex.
2. Each section is similar to its base, and the scale is x/h. So both sections have area S · (x/h)².
3. The sections are equal at every distance x. By Cavalieri's principle the volumes are equal.
4. The volume of the pyramid is Sh/3. So for the cone V = Sh/3 = πr²h/3.

**Show it in class.** Fill a paper cone with sand and pour it into a cylinder with the same base and height. The cylinder is full after three times.`,
  `**Объём конуса: V = πr²h/3**

Сравним конус с пирамидой, у которой та же высота h и та же площадь основания S = πr².

1. Пересечём оба тела плоскостью, параллельной основаниям, на расстоянии x от вершины.
2. Каждое сечение подобно своему основанию с коэффициентом x/h. Поэтому площадь обоих сечений равна S · (x/h)².
3. Сечения равны на любом расстоянии x. По принципу Кавальери объёмы равны.
4. Объём пирамиды равен Sh/3. Значит, для конуса V = Sh/3 = πr²h/3.

**Показать на уроке.** Насыпьте песок в бумажный конус и пересыпьте в цилиндр с таким же основанием и высотой. Цилиндр заполнится за три раза.`],

  ball: ['volume of a ball (sphere), V = 4πR³/3', `**Volume of a ball: V = (4/3)πR³**

Compare two solids of height R that stand on one plane:
- half of the ball, its flat side is down;
- a cylinder with radius R and height R without a cone. The base of the cone is the upper base of the cylinder. The apex of the cone is the centre of the lower base.

1. Cut both solids with a plane at height d above the lower plane.
2. The section of the half-ball is a circle. By the Pythagorean theorem its radius squared is R² − d². The area is π(R² − d²).
3. The cone has height R and base radius R, so at height d its radius is d. The section of the second solid is a ring with area πR² − πd² = π(R² − d²).
4. The areas are equal at every height d. By Cavalieri's principle the volumes are equal.
5. The volume of the second solid is πR² · R − (1/3)πR² · R = (2/3)πR³. This is also the volume of the half-ball.
6. So the volume of the whole ball is 2 · (2/3)πR³ = (4/3)πR³.

Be careful: the half-ball and the second solid have equal volumes, but they are different solids.`,
  `**Объём шара: V = (4/3)πR³**

Сравним два тела высотой R, которые стоят на одной плоскости:
- половина шара плоской стороной вниз;
- цилиндр с радиусом R и высотой R, из которого вырезан конус. Основание конуса это верхнее основание цилиндра. Вершина конуса это центр нижнего основания.

1. Пересечём оба тела плоскостью на высоте d над нижней плоскостью.
2. Сечение половины шара это круг. По теореме Пифагора квадрат его радиуса равен R² − d². Площадь равна π(R² − d²).
3. У конуса высота R и радиус основания R, поэтому на высоте d его радиус равен d. Сечение второго тела это кольцо с площадью πR² − πd² = π(R² − d²).
4. Площади равны на любой высоте d. По принципу Кавальери объёмы равны.
5. Объём второго тела равен πR² · R − (1/3)πR² · R = (2/3)πR³. Такой же объём у половины шара.
6. Значит, объём всего шара равен 2 · (2/3)πR³ = (4/3)πR³.

Осторожно: у половины шара и второго тела равные объёмы, но это разные тела.`],

  'sphere-area': ['area of a sphere, S = 4πR²', `**Area of a sphere: S = 4πR²**

This is a short explanation, not a strict proof. We use the volume of the ball V = (4/3)πR³.

1. Divide the sphere into many very small pieces and join each piece to the centre.
2. Each part is almost a thin pyramid. Its apex is the centre, and its height is almost R.
3. The volume of one pyramid is (1/3) · (area of the piece) · R. Together the pieces have area S, so V = (1/3)SR. The smaller the pieces, the more exact it is.
4. (1/3)SR = (4/3)πR³, so S = 4πR².

**Show it in class.** Draw four circles with the radius of an orange. The peel of the orange covers about four circles.`,
  `**Площадь сферы: S = 4πR²**

Это короткое объяснение, а не строгое доказательство. Используем объём шара V = (4/3)πR³.

1. Разделим сферу на много очень маленьких кусочков и соединим каждый с центром.
2. Каждая часть это почти тонкая пирамида. Её вершина в центре, а высота почти равна R.
3. Объём одной пирамиды равен (1/3) · (площадь кусочка) · R. Вместе кусочки дают площадь S, поэтому V = (1/3)SR. Чем меньше кусочки, тем точнее равенство.
4. (1/3)SR = (4/3)πR³, поэтому S = 4πR².

**Показать на уроке.** Нарисуйте четыре круга с радиусом апельсина. Кожура апельсина закроет примерно четыре круга.`],

  'prism-volume': ['volume of a prism, V = Sh, and of a cylinder, V = πr²h', `**Volume of a prism and a cylinder: V = Sh**

Compare the solid with a cuboid that has the same height h and the same base area S.

1. Cut both solids with a plane parallel to the bases.
2. In a prism and in a cylinder every such section is equal to the base. So both sections have area S at every height.
3. By Cavalieri's principle the volumes are equal. The volume of the cuboid is Sh.
4. So V = Sh. The base of a cylinder is a circle, S = πr², so V = πr²h.

**Show it in class.** Make a stack of equal sheets of paper or coins. Push it to one side: the shape changes, but the volume does not.`,
  `**Объём призмы и цилиндра: V = Sh**

Сравним тело с прямоугольным параллелепипедом, у которого та же высота h и та же площадь основания S.

1. Пересечём оба тела плоскостью, параллельной основаниям.
2. В призме и в цилиндре каждое такое сечение равно основанию. Поэтому на любой высоте площадь обоих сечений равна S.
3. По принципу Кавальери объёмы равны. Объём прямоугольного параллелепипеда равен Sh.
4. Значит, V = Sh. Основание цилиндра это круг, S = πr², поэтому V = πr²h.

**Показать на уроке.** Сложите стопку одинаковых листов или монет. Сдвиньте её вбок: форма изменится, а объём нет.`],

  'prism-side': ['lateral area of a right prism, S = Ph', `**Lateral area of a right prism: S = Ph**

1. The side faces of a right prism are rectangles. One side of each rectangle is a side of the base (a₁, a₂, …), the other side is the height h.
2. Add the areas: S = a₁h + a₂h + … = (a₁ + a₂ + …) · h.
3. The sum in the brackets is the perimeter P of the base. So S = Ph.

**Show it in class.** Cut a paper box along a side edge and open it. The side becomes one long rectangle with sides P and h.`,
  `**Боковая поверхность прямой призмы: S = Ph**

1. Боковые грани прямой призмы это прямоугольники. Одна сторона каждого это сторона основания (a₁, a₂, …), другая это высота h.
2. Складываем площади: S = a₁h + a₂h + … = (a₁ + a₂ + …) · h.
3. Сумма в скобках это периметр основания P. Значит, S = Ph.

**Показать на уроке.** Разрежьте бумажную коробку по боковому ребру и разверните. Получится один длинный прямоугольник со сторонами P и h.`],

  'cylinder-side': ['lateral area of a cylinder, S = 2πrh', `**Lateral area of a cylinder: S = 2πrh**

1. Cut the side of the cylinder along a generatrix and unroll it. We get a rectangle.
2. One side of the rectangle is the height h. The other side is the length of the base circle, 2πr.
3. So S = 2πr · h = 2πrh.

**Show it in class.** Take the paper label off a can. It is this rectangle.`,
  `**Боковая поверхность цилиндра: S = 2πrh**

1. Разрежем боковую поверхность цилиндра по образующей и развернём. Получится прямоугольник.
2. Одна сторона прямоугольника это высота h. Другая это длина окружности основания, 2πr.
3. Значит, S = 2πr · h = 2πrh.

**Показать на уроке.** Снимите бумажную этикетку с банки. Это и есть такой прямоугольник.`],

  'cone-side': ['lateral area of a cone, S = πrl', `**Lateral area of a cone: S = πrl**

1. Cut the side of the cone along a generatrix and unroll it. We get a sector of a circle.
2. The radius of the sector is the generatrix l. Its arc is the length of the base circle, 2πr.
3. The whole circle with radius l has area πl² and length 2πl. The sector is the part 2πr/(2πl) = r/l of this circle.
4. So S = πl² · r/l = πrl.

**Show it in class.** Open a paper party hat. It is this sector.`,
  `**Боковая поверхность конуса: S = πrl**

1. Разрежем боковую поверхность конуса по образующей и развернём. Получится сектор круга.
2. Радиус сектора это образующая l. Его дуга это длина окружности основания, 2πr.
3. Весь круг с радиусом l имеет площадь πl² и длину окружности 2πl. Сектор составляет часть 2πr/(2πl) = r/l этого круга.
4. Значит, S = πl² · r/l = πrl.

**Показать на уроке.** Разверните бумажный праздничный колпак. Это и есть такой сектор.`],

  'pyramid-side': ['lateral area of a regular pyramid, S = Pl/2, l is the apothem', `**Lateral area of a regular pyramid: S = Pl/2**

1. The side faces of a regular pyramid are n equal isosceles triangles. The base of each triangle is a side a of the base of the pyramid. Its height is the apothem l.
2. The area of one face is al/2.
3. There are n faces: S = n · al/2 = (na) · l/2.
4. na is the perimeter P of the base. So S = Pl/2.

Be careful: l is the height of a side face, not the height of the pyramid.`,
  `**Боковая поверхность правильной пирамиды: S = Pl/2**

1. Боковые грани правильной пирамиды это n равных равнобедренных треугольников. Основание каждого это сторона a основания пирамиды. Его высота это апофема l.
2. Площадь одной грани равна al/2.
3. Всего n граней: S = n · al/2 = (na) · l/2.
4. na это периметр основания P. Значит, S = Pl/2.

Осторожно: l это высота боковой грани, а не высота пирамиды.`],

  'frustum-volume': ['volume of a truncated pyramid, V = h(S + √(Ss) + s)/3, and of a truncated cone, V = πh(R² + Rr + r²)/3', `**Volume of a truncated pyramid and a truncated cone: V = (h/3)(S + √(Ss) + s)**

S and s are the areas of the bases, h is the height. The solid is the whole pyramid (or cone) without the small one on the top.

1. Let x be the height of the small pyramid. Then the height of the whole pyramid is h + x.
2. The small base is similar to the big one, and the scale is x/(h + x). So √s/√S = x/(h + x).
3. From this x(√S − √s) = h√s.
4. V = S(h + x)/3 − sx/3 = (Sh + (S − s)x)/3.
5. S − s = (√S + √s)(√S − √s). With step 3: (S − s)x = (√S + √s) · h√s = h(√(Ss) + s).
6. So V = (h/3)(S + √(Ss) + s).

For a truncated cone S = πR² and s = πr², so √(Ss) = πRr and V = (πh/3)(R² + Rr + r²).`,
  `**Объём усечённой пирамиды и усечённого конуса: V = (h/3)(S + √(Ss) + s)**

S и s это площади оснований, h это высота. Тело получается из целой пирамиды (или конуса), если убрать маленькую сверху.

1. Пусть x это высота маленькой пирамиды. Тогда высота целой равна h + x.
2. Малое основание подобно большому с коэффициентом x/(h + x). Поэтому √s/√S = x/(h + x).
3. Отсюда x(√S − √s) = h√s.
4. V = S(h + x)/3 − sx/3 = (Sh + (S − s)x)/3.
5. S − s = (√S + √s)(√S − √s). С учётом шага 3: (S − s)x = (√S + √s) · h√s = h(√(Ss) + s).
6. Значит, V = (h/3)(S + √(Ss) + s).

Для усечённого конуса S = πR² и s = πr², поэтому √(Ss) = πRr и V = (πh/3)(R² + Rr + r²).`],

  'frustum-side': ['lateral area of a regular truncated pyramid, S = (P + P₁)l/2, and of a truncated cone, S = π(R + r)l', `**Lateral area of a truncated pyramid and a truncated cone**

**Regular truncated pyramid: S = (P + P₁)l/2**

1. The side faces are n equal trapezoids with bases a and b. Their height is the apothem l.
2. The area of one face is (a + b)l/2.
3. S = n(a + b)l/2 = (na + nb)l/2 = (P + P₁)l/2.

**Truncated cone: S = π(R + r)l**

1. Let L be the generatrix of the whole cone. The small cone on the top has generatrix L − l.
2. S = πRL − πr(L − l) = π(RL − rL + rl).
3. The cones are similar: r/R = (L − l)/L. From this rL = RL − Rl, so RL − rL = Rl.
4. So S = π(Rl + rl) = π(R + r)l.`,
  `**Боковая поверхность усечённой пирамиды и усечённого конуса**

**Правильная усечённая пирамида: S = (P + P₁)l/2**

1. Боковые грани это n равных трапеций с основаниями a и b. Их высота это апофема l.
2. Площадь одной грани равна (a + b)l/2.
3. S = n(a + b)l/2 = (na + nb)l/2 = (P + P₁)l/2.

**Усечённый конус: S = π(R + r)l**

1. Пусть L это образующая целого конуса. У маленького конуса сверху образующая L − l.
2. S = πRL − πr(L − l) = π(RL − rL + rl).
3. Конусы подобны: r/R = (L − l)/L. Отсюда rL = RL − Rl, поэтому RL − rL = Rl.
4. Значит, S = π(Rl + rl) = π(R + r)l.`],

  five: ['there are only five regular polyhedra', `**Why there are only five regular polyhedra**

1. At every corner at least 3 faces meet, and the sum of their angles is less than 360°. With 360° the faces lie flat, so there is no corner.
2. **Triangles**, the angle is 60°. Three, four or five can meet: 180°, 240°, 300°. Six give 360°, this is too much. We get the tetrahedron, the octahedron and the icosahedron.
3. **Squares**, the angle is 90°. Only three can meet: 270°. Four give 360°. We get the cube.
4. **Pentagons**, the angle is 108°. Only three can meet: 324°. Four give 432°. We get the dodecahedron.
5. **Hexagons**, the angle is 120°. Three already give 360°. Polygons with more sides have even bigger angles, so they are impossible.

So there are 3 + 1 + 1 = 5 cases, and all five solids really exist.

**Show it in class.** Cut equal paper triangles, squares, pentagons and hexagons. The students put three, four, five and six of them around one point and see when a corner is possible.`,
  `**Почему правильных многогранников только пять**

1. В каждой вершине сходятся не меньше 3 граней, и сумма их углов меньше 360°. При 360° грани лежат в одной плоскости, и вершины не получится.
2. **Треугольники**, угол 60°. Могут сойтись три, четыре или пять: 180°, 240°, 300°. Шесть дают 360°, это слишком много. Получаем тетраэдр, октаэдр и икосаэдр.
3. **Квадраты**, угол 90°. Могут сойтись только три: 270°. Четыре дают 360°. Получаем куб.
4. **Пятиугольники**, угол 108°. Могут сойтись только три: 324°. Четыре дают 432°. Получаем додекаэдр.
5. **Шестиугольники**, угол 120°. Уже три дают 360°. У многоугольников с большим числом сторон углы ещё больше, поэтому они не подходят.

Всего 3 + 1 + 1 = 5 случаев, и все пять тел действительно существуют.

**Показать на уроке.** Вырежьте одинаковые бумажные треугольники, квадраты, пятиугольники и шестиугольники. Ученики кладут три, четыре, пять и шесть штук вокруг одной точки и видят, когда получается вершина.`],

  euler: ["Euler's formula, V − E + F = 2", `**Euler's formula for a convex polyhedron: V − E + F = 2**

1. Take away one face and stretch the other faces flat, as if they are made of rubber. V and E stay the same, F is one less. Now we must show that V − E + F = 1 for the flat net.
2. Divide every face into triangles with diagonals. Each diagonal adds one edge and one face, so V − E + F does not change.
3. Take away the triangles one by one from the outside, so that the net stays in one piece without holes. There are two cases:
- one edge and one face go away;
- two edges, one corner and one face go away.
4. In both cases V − E + F does not change.
5. One triangle is left: V = 3, E = 3, F = 1, and 3 − 3 + 1 = 1. With the face from step 1 we get 2.`,
  `**Формула Эйлера для выпуклого многогранника: V − E + F = 2**

V это число вершин, E рёбер, F граней.

1. Уберём одну грань и растянем остальные на плоскости, как будто они из резины. V и E не меняются, F становится на одну меньше. Теперь нужно показать, что для плоской сетки V − E + F = 1.
2. Разделим каждую грань диагоналями на треугольники. Каждая диагональ добавляет одно ребро и одну грань, поэтому V − E + F не меняется.
3. Будем убирать треугольники снаружи по одному так, чтобы сетка оставалась целой и без дыр. Есть два случая:
- исчезают одно ребро и одна грань;
- исчезают два ребра, одна вершина и одна грань.
4. В обоих случаях V − E + F не меняется.
5. Остаётся один треугольник: V = 3, E = 3, F = 1, и 3 − 3 + 1 = 1. Вместе с гранью из шага 1 получаем 2.`]
};

// The same in simple words, with an example. It is the answer to "Explain it more simply" after a proof.
const SIMPLE = {
  pyramid: ['A prism and an open pyramid have the same base and the same height. Fill the pyramid with sand and pour it into the prism. The prism is full after **three** times.\n\nWhy three? A triangular prism can be cut into three pyramids with equal volumes.\n\n**Example.** S = 12 cm², h = 5 cm\nPrism: 12 · 5 = 60 cm³\nPyramid: 60 : 3 = 20 cm³',
    'У призмы и открытой пирамиды одинаковые основания и высоты. Насыпьте песок в пирамиду и пересыпьте в призму. Призма заполнится за **три** раза.\n\nПочему три? Треугольную призму можно разрезать на три пирамиды с равными объёмами.\n\n**Пример.** S = 12 см², h = 5 см\nПризма: 12 · 5 = 60 см³\nПирамида: 60 : 3 = 20 см³'],
  cone: ['A cylinder and a paper cone have the same base and the same height. Fill the cone with sand and pour it into the cylinder. The cylinder is full after **three** times.\n\nIt is the same as with a pyramid and a prism.\n\n**Example.** r = 3 cm, h = 4 cm\nCylinder: π · 3² · 4 = 36π cm³\nCone: 36π : 3 = 12π cm³',
    'У цилиндра и бумажного конуса одинаковые основания и высоты. Насыпьте песок в конус и пересыпьте в цилиндр. Цилиндр заполнится за **три** раза.\n\nЭто так же, как с пирамидой и призмой.\n\n**Пример.** r = 3 см, h = 4 см\nЦилиндр: π · 3² · 4 = 36π см³\nКонус: 36π : 3 = 12π см³'],
  ball: ['Put a ball into a cylinder so that it touches the side and both bases. The ball takes **two thirds** of the cylinder.\n\nThe radius of this cylinder is R and its height is 2R.\n\n**Example.** R = 3 cm\nCylinder: π · 3² · 6 = 54π cm³\nBall: 54π · 2 : 3 = 36π cm³\nWith the formula: (4/3) · π · 3³ = 36π cm³',
    'Положим шар в цилиндр так, чтобы он касался боковой поверхности и обоих оснований. Шар займёт **две трети** цилиндра.\n\nРадиус этого цилиндра R, а высота 2R.\n\n**Пример.** R = 3 см\nЦилиндр: π · 3² · 6 = 54π см³\nШар: 54π · 2 : 3 = 36π см³\nПо формуле: (4/3) · π · 3³ = 36π см³'],
  'sphere-area': ['Take an orange and draw **four** circles with its radius. Peel the orange and put the peel on the circles. It covers about four circles.\n\nThe area of one circle is πR², so the area of the sphere is 4πR².\n\n**Example.** R = 3 cm\nOne circle: π · 3² = 9π cm²\nSphere: 4 · 9π = 36π cm²',
    'Возьмите апельсин и нарисуйте **четыре** круга с его радиусом. Снимите кожуру и положите на круги. Она закроет примерно четыре круга.\n\nПлощадь одного круга πR², поэтому площадь сферы 4πR².\n\n**Пример.** R = 3 см\nОдин круг: π · 3² = 9π см²\nСфера: 4 · 9π = 36π см²'],
  'prism-volume': ['Think of the solid as a stack of equal layers. Each layer is 1 cm high and has the same area S as the base, so its volume is S · 1. A solid with height h has h layers. So V = Sh.\n\n**Example.** S = 12 cm², h = 5 cm\nOne layer: 12 · 1 = 12 cm³\nFive layers: 12 · 5 = 60 cm³',
    'Представьте тело как стопку одинаковых слоёв. Каждый слой высотой 1 см, а его площадь S такая же, как у основания, поэтому объём слоя S · 1. В теле высотой h таких слоёв h. Значит, V = Sh.\n\n**Пример.** S = 12 см², h = 5 см\nОдин слой: 12 · 1 = 12 см³\nПять слоёв: 12 · 5 = 60 см³'],
  'prism-side': ['Put a strip of paper around the box. Open the strip: it is a rectangle. Its length is the perimeter of the base and its width is the height of the box.\n\n**Example.** The sides of the base are 3 cm, 4 cm and 5 cm, h = 10 cm\nP = 3 + 4 + 5 = 12 cm\nS = 12 · 10 = 120 cm²',
    'Оберните коробку полоской бумаги. Разверните полоску: это прямоугольник. Его длина это периметр основания, а ширина это высота коробки.\n\n**Пример.** Стороны основания 3 см, 4 см и 5 см, h = 10 см\nP = 3 + 4 + 5 = 12 см\nS = 12 · 10 = 120 см²'],
  'cylinder-side': ['Take the paper label off a can and put it on the table. It is a rectangle. Its length is the length of the circle, 2πr, and its width is the height h.\n\n**Example.** r = 3 cm, h = 5 cm\nLength: 2π · 3 = 6π cm\nS = 6π · 5 = 30π cm²',
    'Снимите с банки бумажную этикетку и положите на стол. Это прямоугольник. Его длина это длина окружности 2πr, а ширина это высота h.\n\n**Пример.** r = 3 см, h = 5 см\nДлина: 2π · 3 = 6π см\nS = 6π · 5 = 30π см²'],
  'cone-side': ['Open a paper party hat. It is a part of a circle with radius l. Its curved edge is the length of the base circle, 2πr. Its area is half of the curved edge times the radius, like the area of a triangle.\n\n**Example.** r = 3 cm, l = 5 cm\nCurved edge: 2π · 3 = 6π cm\nS = 6π · 5 : 2 = 15π cm²',
    'Разверните бумажный колпак. Это часть круга с радиусом l. Её дуга это длина окружности основания, 2πr. Площадь равна половине дуги, умноженной на радиус, похоже на площадь треугольника.\n\n**Пример.** r = 3 см, l = 5 см\nДуга: 2π · 3 = 6π см\nS = 6π · 5 : 2 = 15π см²'],
  'pyramid-side': ['The side of a regular pyramid is a few equal triangles. Find the area of one triangle and multiply by the number of triangles.\n\n**Example.** The base is a square with side 6 cm, the apothem is 5 cm\nOne triangle: 6 · 5 : 2 = 15 cm²\nFour triangles: 4 · 15 = 60 cm²',
    'Боковая поверхность правильной пирамиды это несколько равных треугольников. Найдите площадь одного и умножьте на их число.\n\n**Пример.** Основание это квадрат со стороной 6 см, апофема 5 см\nОдин треугольник: 6 · 5 : 2 = 15 см²\nЧетыре треугольника: 4 · 15 = 60 см²'],
  'frustum-volume': ['Take the whole pyramid and cut off the small one on the top. So we find two volumes and subtract. It is the same with a cone.\n\n**Example.** The areas of the bases are 36 cm² and 9 cm², h = 4 cm. The sides of the small base are half as long, so the whole pyramid is 8 cm high and the small one is 4 cm high.\nWhole pyramid: 36 · 8 : 3 = 96 cm³\nSmall pyramid: 9 · 4 : 3 = 12 cm³\nTruncated pyramid: 96 − 12 = 84 cm³',
    'Возьмём целую пирамиду и отрежем маленькую сверху. Значит, находим два объёма и вычитаем. С конусом так же.\n\n**Пример.** Площади оснований 36 см² и 9 см², h = 4 см. Стороны малого основания в два раза короче, поэтому высота целой пирамиды 8 см, а маленькой 4 см.\nЦелая пирамида: 36 · 8 : 3 = 96 см³\nМаленькая пирамида: 9 · 4 : 3 = 12 см³\nУсечённая пирамида: 96 − 12 = 84 см³'],
  'frustum-side': ['The side of a regular truncated pyramid is a few equal trapezoids. Find one area and multiply. For a truncated cone we take the side of the whole cone minus the side of the small cone on the top.\n\n**Example 1.** The bases are squares with sides 10 cm and 4 cm, the apothem is 5 cm\nOne trapezoid: (10 + 4) · 5 : 2 = 35 cm²\nFour trapezoids: 4 · 35 = 140 cm²\n\n**Example 2.** A truncated cone: R = 6 cm, r = 2 cm, l = 5 cm\nS = π · (6 + 2) · 5 = 40π cm²',
    'Боковая поверхность правильной усечённой пирамиды это несколько равных трапеций. Находим площадь одной и умножаем. Для усечённого конуса берём боковую поверхность целого конуса минус поверхность маленького сверху.\n\n**Пример 1.** Основания это квадраты со сторонами 10 см и 4 см, апофема 5 см\nОдна трапеция: (10 + 4) · 5 : 2 = 35 см²\nЧетыре трапеции: 4 · 35 = 140 см²\n\n**Пример 2.** Усечённый конус: R = 6 см, r = 2 см, l = 5 см\nS = π · (6 + 2) · 5 = 40π см²'],
  five: ['Put equal polygons around one point on a table. If there is a gap, you can fold them into a corner. If there is no gap, you cannot.\n\n- Triangles: 3, 4 or 5 leave a gap. Six do not.\n- Squares: 3 leave a gap. Four do not.\n- Pentagons: 3 leave a gap. Four do not fit.\n- Hexagons: 3 already leave no gap.\n\nSo there are 3 + 1 + 1 = 5 solids.',
    'Положите одинаковые многоугольники вокруг одной точки на столе. Если остаётся щель, их можно согнуть в вершину. Если щели нет, нельзя.\n\n- Треугольники: 3, 4 или 5 оставляют щель. Шесть нет.\n- Квадраты: 3 оставляют щель. Четыре нет.\n- Пятиугольники: 3 оставляют щель. Четыре не помещаются.\n- Шестиугольники: уже 3 не оставляют щели.\n\nВсего 3 + 1 + 1 = 5 тел.'],
  euler: ['Count the corners, the edges and the faces. Corners minus edges plus faces is always 2.\n\n**Example.**\nCube: 8 − 12 + 6 = 2\nTetrahedron: 4 − 6 + 4 = 2\nPentagonal prism: 10 − 15 + 7 = 2\n\nWhy it does not change: cut a small corner off a cube. We get 2 more corners, 3 more edges and 1 more face, and 2 − 3 + 1 = 0.',
    'Посчитайте вершины, рёбра и грани. Вершины минус рёбра плюс грани всегда 2.\n\n**Пример.**\nКуб: 8 − 12 + 6 = 2\nТетраэдр: 4 − 6 + 4 = 2\nПятиугольная призма: 10 − 15 + 7 = 2\n\nПочему число не меняется: отрежьте от куба маленький уголок. Станет на 2 вершины, 3 ребра и 1 грань больше, и 2 − 3 + 1 = 0.']
};

const russian = (s) => /[а-яё]/i.test(s) && !/[әғқңөұүһі]/i.test(s);
const inSimpleWords = (message) => /simpl|\beasy\b|weak|прост|слаб/i.test(message);
/** The text of a proof in the language of the message: Russian or English. For simple words it is the short version. */
export const proofText = (id, message) => (inSimpleWords(message) ? SIMPLE[id][russian(message) ? 1 : 0] : PROOFS[id][russian(message) ? 2 : 1]);

/** The simple version, when the teacher says "Explain it more simply" and the last answer has a proof. Otherwise ''. */
export function simpleFor(message, before) {
  const s = message.toLowerCase(), id = Object.keys(PROOFS).find((k) => PROOFS[k].slice(1).some((t) => before.includes(t.slice(0, 200))));
  if (!id || s.length > 90 || !/simpl|easier|easy|understand|проще|прост|понял|понят/.test(s) || /question|task|problem|activity|example|\btest|lesson|задач|задани|пример|урок|тест/.test(s)) return '';
  return SIMPLE[id][russian(message) ? 1 : 0];
}

const has = (s, list) => list.some((w) => s.includes(w));
/** Finds the proof for a clear question like "Why is the volume of a pyramid Sh/3?". Everything else is for the AI. */
export function proofFor(message) {
  const s = ` ${message.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ')} `;
  if (s.length > 220 || !(/\b(?:why|prove|proof|derive)\b/.test(s) || has(s, ['почему', 'докаж', 'доказат', 'выведи', 'откуда']))) return '';
  if (has(s, ['student', 'pupil', 'class', 'mistake', 'error', 'wrong', 'confus', 'question', 'activity', 'lesson', 'unit', 'cubic', 'total', 'section', 'easier', 'example', 'ученик', 'класс', 'ошиб', 'неверн', 'неправ', 'пута', 'задач', 'задани', 'урок', 'единиц', 'кубич', 'полн', 'сечени', 'пример', 'нужн', 'need', 'learn', 'half', 'половин'])) return '';
  if (has(s, ['euler', 'эйлер'])) return 'euler';
  if (/\bfive\b|\b5\b/.test(s) && s.includes('regular') || has(s, ['пять', ' 5 ']) && s.includes('правильн')) return 'five';
  const volume = has(s, ['volume', 'объем']), area = has(s, ['area', 'surface', 'площад', 'поверхн']);
  if (volume === area) return '';
  const cut = has(s, ['truncated', 'frustum', 'усечен']), pyramid = has(s, ['pyramid', 'пирамид']), cone = /\bcones?\b/.test(s) || s.includes('конус'), ball = /\bballs?\b/.test(s) || has(s, ['sphere', ' шар', 'сфер']);
  const cylinder = has(s, ['cylinder', 'цилиндр']), prism = has(s, ['prism', 'призм']);
  if (pyramid + cone + ball > 1 || !(pyramid || cone || ball || cylinder || prism)) return '';
  if (volume) return cut ? 'frustum-volume' : pyramid ? 'pyramid' : cone ? 'cone' : ball ? 'ball' : 'prism-volume';
  if (pyramid + cone + ball + cylinder + prism > 1 || (/\bbases?\b/.test(s) || s.includes('основани'))) return '';
  return cut ? 'frustum-side' : ball ? 'sphere-area' : cone ? 'cone-side' : pyramid ? 'pyramid-side' : cylinder ? 'cylinder-side' : 'prism-side';
}

/** Puts the proofs in the place of marks like [[proof:cone]] and [[simple:cone]]. Unknown marks are removed. If the teacher asked only for the proof, the retelling of the AI next to it is left out. */
export function insertProofs(text, message) {
  const mark = /[ \t]*\[\[\s*(proof|simple)\s*:\s*([\w-]+)\s*\]\][.]?/gi, found = [];
  const out = text.replace(mark, (_, kind, raw) => {
    const id = raw.toLowerCase();
    if (!Object.hasOwn(PROOFS, id) || found.includes(id)) return '';
    found.push(id);
    return `\n\n${kind.toLowerCase() === 'simple' ? SIMPLE[id][russian(message) ? 1 : 0] : proofText(id, message)}\n\n`;
  }).replace(/\n{3,}/g, '\n\n').trim();
  const more = /question|task|problem|activity|lesson|plan|test|quiz|mistake|homework|задач|задани|урок|план|тест|ошиб|вопрос|пример/i.test(message);
  if (!found.length || more || message.length > 200) return out;
  return [...text.matchAll(mark)].filter(([, , id], i, all) => Object.hasOwn(PROOFS, id.toLowerCase()) && all.findIndex((m) => m[2] === id) === i).map(([, kind, id]) => (kind.toLowerCase() === 'simple' ? SIMPLE[id.toLowerCase()][russian(message) ? 1 : 0] : proofText(id.toLowerCase(), message))).join('\n\n');
}
