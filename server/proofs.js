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
4. Значит, S = π(Rl + rl) = π(R + r)l.`]
};

const russian = (s) => /[а-яё]/i.test(s) && !/[әғқңөұүһі]/i.test(s);
/** The text of a proof in the language of the message: Russian or English. */
export const proofText = (id, message) => PROOFS[id][russian(message) ? 2 : 1];

const has = (s, list) => list.some((w) => s.includes(w));
/** Finds the proof for a clear question like "Why is the volume of a pyramid Sh/3?". Everything else is for the AI. */
export function proofFor(message) {
  const s = ` ${message.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ')} `;
  if (s.length > 220 || !(/\b(?:why|prove|proof|derive)\b/.test(s) || has(s, ['почему', 'докаж', 'доказат', 'выведи', 'откуда']))) return '';
  if (has(s, ['student', 'pupil', 'class', 'mistake', 'error', 'wrong', 'confus', 'question', 'activity', 'lesson', 'unit', 'cubic', 'total', 'section', 'easier', 'example', 'ученик', 'класс', 'ошиб', 'неверн', 'неправ', 'пута', 'задач', 'задани', 'урок', 'единиц', 'кубич', 'полн', 'сечени', 'пример', 'нужн', 'need', 'learn', 'half', 'половин'])) return '';
  const volume = has(s, ['volume', 'объем']), area = has(s, ['area', 'surface', 'площад', 'поверхн']);
  if (volume === area) return '';
  const cut = has(s, ['truncated', 'frustum', 'усечен']), pyramid = has(s, ['pyramid', 'пирамид']), cone = /\bcones?\b/.test(s) || s.includes('конус'), ball = /\bballs?\b/.test(s) || has(s, ['sphere', ' шар', 'сфер']);
  const cylinder = has(s, ['cylinder', 'цилиндр']), prism = has(s, ['prism', 'призм']);
  if (pyramid + cone + ball > 1 || !(pyramid || cone || ball || cylinder || prism)) return '';
  if (volume) return cut ? 'frustum-volume' : pyramid ? 'pyramid' : cone ? 'cone' : ball ? 'ball' : 'prism-volume';
  if (pyramid + cone + ball + cylinder + prism > 1 || (/\bbases?\b/.test(s) || s.includes('основани'))) return '';
  return cut ? 'frustum-side' : ball ? 'sphere-area' : cone ? 'cone-side' : pyramid ? 'pyramid-side' : cylinder ? 'cylinder-side' : 'prism-side';
}

/** Puts the proofs in the place of marks like [[proof:cone]]. Unknown marks are removed. */
export const insertProofs = (text, message) => text.replace(/[ \t]*\[\[\s*proof\s*:\s*([\w-]+)\s*\]\][.]?/gi, (_, id) => (Object.hasOwn(PROOFS, id.toLowerCase()) ? `\n\n${proofText(id.toLowerCase(), message)}\n\n` : '')).replace(/\n{3,}/g, '\n\n').trim();
