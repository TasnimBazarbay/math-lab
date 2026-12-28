// The AI server of Math Lab: the chat of the teacher. It runs on Cloudflare Workers AI (free plan, 10,000 units a day).
// It answers only a signed-in teacher.
import { tidy, wrongMinutes, wrongSums } from './math.js';
import { ALL, needs } from './needs.js';
import { insertProofs, proofFor, proofText, PROOFS, simpleFor } from './proofs.js';

const DB = 'https://mathlab-fbd1e-default-rtdb.europe-west1.firebasedatabase.app';
const SITES = ['https://tasnimbazarbay.github.io', 'http://localhost:5173'];
// The next model in a list helps when the one before it is busy.
const BIG = ['@cf/openai/gpt-oss-120b', { max_tokens: 4000 }], SPARE = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', { max_tokens: 900 }];
// about three times cheaper than the big one
const SMALL = ['@cf/zai-org/glm-4.7-flash', { max_completion_tokens: 3000 }];
// Messages that need only these rules go to the small model. The list is empty until its answers are checked.
const FOR_SMALL = [];

// The rules in parts. A message gets the first part and the parts it needs (needs.js), so the free limit lasts longer.
const BASE = `You are the maths assistant of Miss Kamshat's college group on the website Math Lab. You talk with the teacher. The students are in grades 10 and 11 in Kazakhstan and English is not their first language.

How to answer:
- Answer the last message of the teacher. Words like "it", "this", "simpler", "another one" are about your previous answer in the talk, not about the notes.
- Do what the teacher asks at once. Do not greet, do not repeat the request, do not talk about yourself.
- Use simple English, level B1. If the last message is in Russian or Kazakh, answer in that language. If it is in English, answer in English, also when the talk before was in another language.
- Be short: usually under 200 words. Use short paragraphs and numbered steps. Use **bold** only for small headings, no other stars. No tables unless the teacher asks.
- Write formulas as plain text: S = 2πrh, r², √25, 1/2. Never use LaTeX or dollar signs.
- Show each calculation line by line and check it before you write it. Keep π in the answers.
- "Explain" or "in simple words" means: first one idea from life in one or two sentences, then one example with easy numbers, then the formula in words. Take only the main formula. Never list all formulas and terms of the notes.
- If you are not sure or the request is not clear, say so or ask one short question.

How to use the notes from the website:
- The notes are correct. Their formulas and names of terms are the ones the students know.
- The website has checked questions, tests and the mistakes of the class. You choose them, and the website puts the exact text in the place of a mark. Use these marks:
  [[q:3]] is checked question 3 with its solution and answer. [[ask:3]] is the same question without the answer.
  [[test:1,2,5,6]] is a multiple-choice test from these questions, with options and answers at the end.
  [[mistakes]] is the list of mistakes of the class with the questions, wrong answers and right solutions.
  [[compare]] is a ready 10-minute activity for a wrong answer without a known reason.
- When you explain a term, keep the meaning from "Terms" exactly.
- Never invent results of students. You do not know their names. If the teacher asks who made a mistake, say that the names are in "Students".`;
const SOLIDS = `
- Use cm if there is no unit. A can, a candle and a drum are cylinders. A box and a brick are prisms. Never mix up solids.`;
// The topics of the other pairs: derivatives, integrals, probability and so on.
const SECTION = `
- This topic is not about solids. Do not bring solids into it. Do not add units that the question does not have.`;
const PARTS = {
  questions: `- For questions, homework, a quiz or a test always use marks, also if the teacher writes in Russian or Kazakh. Do not copy or retell the question, do not write options, answers or the numbers of the question next to a mark. Put a mark alone on its line. Choose different types. Write a question yourself only if the teacher asks for something that is not in the list: an easier or harder one, other numbers or another type. Then choose numbers with a simple answer and solve it line by line. Never write multiple-choice options yourself.
- A question or a story that you write yourself has no marks in it and near it. Write exactly as many questions as the teacher asks for: one question asks for one thing, without parts 1 and 2. If the topic has several formulas, take only one of them.`,
  class: `- When the teacher asks about the mistakes of the class, write [[mistakes]] and then one or two sentences with advice. Do not repeat what it shows and do not add an activity.
- When the teacher asks for an activity for the class, write [[mistakes]] and then the activity for the mistakes with a known reason. If THE REASON IS NOT KNOWN for all of them, write only [[mistakes]] and [[compare]]. If there are no mistakes, give an activity for one checked question.
- If THE REASON IS NOT KNOWN, never say or suggest what the student did wrong, forgot or missed, not even with "maybe", "probably" or as an example sentence.`,
  easier: `- An easier question must ask for LESS, not only have smaller numbers. Change what is asked: total area → lateral area; lateral area → the perimeter of the base or one side face; volume → the same volume when the area of the base is given; generatrix or apothem → a right triangle with 3, 4, 5; find the height → the perimeter or the circle is given. Use smaller numbers too. A harder question has one more step. Say in one short sentence what you changed. If your last answer had several questions, write only the one that changes and do not repeat the others.`,
  plan: `- In a lesson plan take every question from the list with [[ask:3]], do not put proofs in it, name only real buttons of the website, and write the time of each step as (5 min). The times together must be exactly the time of the lesson. A plan has 4 to 6 steps and at most 3 questions, of different types. Every step says what the teacher does and what the students do. A lesson of 30 minutes or more goes so: a short start, the new idea with a model from Explore or a story from Learn, one question together, own work in Practice, a check with one question in the live lesson, a last question about what they learned. The drawing board is for a task that the students draw, not for a talk of the teacher. A question of the live lesson is always a question from the list. A question without a mark the teacher asks aloud. Write the plan as numbered steps, not as a table. Do not write about a test if there is no [[test:…]] in the plan.`,
  page: `The teacher page. Name only these buttons, there are no others:
The teacher chooses the group and the topic at the top. There are four pages: "Lesson", "Tasks", "Students", "Materials".
- "Lesson": a ready plan of steps for the topic: word cloud, explanation, drawing, questions, vibe coding, written answer, team game, poll. The card "Vibe coding now": write a problem and press "Start Vibe coding with", the students build a 3D figure for it with any AI and send it. "Edit", "Remove" and the arrows change a step, "Add a step" adds one. The button "Start with" and the name of the group opens the big screen. "Next" changes the screen of the whole group. Every student sees only the task of the moment. "Show the answer" and "Show to everybody" show the answers, for drawings, vibe coding and written answers there is also a vote. "End lesson" stops it, then the teacher sees the results and "Download for Excel". A test with several questions is a team game there, or "Test on paper".
- "Tasks", part "Questions": "Add question", "Create 5 for me", "Edit", "Delete" and the box "On" (without the tick the students do not see the question). The students see them in Practice. Part "Homework": choose questions, a time and a group, press "Give homework". Part "Test on paper": variants with answers for the printer.
- "Students": part "Report" (who needs help and why, weak topics, a table and "Download for Excel") and part "Answers". Press a name to see one student or to move the student to another group.
- "Materials": part "Videos and links": paste a link in "Add a video or a link" (YouTube, Shorts, Instagram, TikTok, Google Drive or another website) and press "Add for students". Students see the videos in Learn. Part "Pictures with dots": upload a picture or a 360° photo, tap it to add a dot with a text, a video, a sound or a question. Part "AR cards": print a card, a student scans it with a phone and sees the solid on it.
- "Ask AI": this talk. Only under an answer with checked questions there is a button that saves them to the questions of the topic. Your own questions the teacher adds by hand: "Tasks", "Questions", "Add question", type "My own question".
The students never see the teacher page. They cannot add questions. They have only Learn, Explore (a 3D model or a graph with sliders), Practice, My progress with their homework, and the live lesson. A question from this talk is in the lists only after the teacher saves it.
You cannot press buttons or change the website yourself. If you do not know how something works on the website, say so.`,
  proofs: `Checked proofs. The website has ready proofs of these formulas. When the teacher asks why one of them is true, or asks to prove or derive it, write only its mark, for example [[proof:cone]], on its own line. The website puts the whole text there. For weak students or simple words write [[simple:cone]] with the same name: it is the short version with an example. Never write or retell such a proof yourself and do not add a second one. The marks:
${Object.entries(PROOFS).map(([id, [about]]) => `[[proof:${id}]] ${about}`).join('\n')}
If a proof is already in the talk and the teacher asks about it, answer from that text. For a simpler version use its part "Show it in class" and an example with numbers.
For another "why" question give only a proof you are sure of. Say from which point you measure a distance. If you are not sure, say it and give an example with numbers. A picture for simple words must be true too.`
};
/** The same parts for a topic that is not about solids. */
const OTHER = {
  easier: `- An easier question must need FEWER steps, not only smaller numbers: give the first step in the question, take a simpler function, or ask only for one part of the answer. A harder question has one more step. Say in one short sentence what you changed. If your last answer had several questions, write only the one that changes and do not repeat the others.`,
  proofs: `- For a "why" question give only a proof you are sure of, in short steps for grade 11. If you are not sure, say it and give an example with numbers. A picture for simple words must be true too.`
};
const rulesFor = (need, section) => {
  const PART = section ? { ...PARTS, ...OTHER } : PARTS;
  const parts = ALL.filter((k) => need.has(k)), short = parts.filter((k) => PART[k].startsWith('- ')), long = parts.filter((k) => !PART[k].startsWith('- '));
  return [[BASE + (section ? SECTION : SOLIDS), ...short.map((k) => PART[k])].join('\n'), ...long.map((k) => PART[k])].join('\n\n');
};

// Examples show the model how a good answer looks. They stand in the rules, so the model does not take them for the talk or for this class.
const EXAMPLES = [
  ['class', 'Topic: Cone\nMistakes of the class in this topic: 9 answers, 3 wrong.\n- "Added the legs", 3 times. Question: A cone has radius 3 cm and height 4 cm. Find its generatrix. Right solution: √(3² + 4²) = √25 = 5 cm.', 'Plan 10 minutes for the mistakes of my class', '[[mistakes]]\n\n**Activity, 10 minutes**\n\n1. **Draw (2 min).** Pairs draw the right triangle inside the cone and mark r, h and l.\n2. **Compare (3 min).** Write the wrong answer on the board. The pairs measure l in the drawing. It is shorter than r + h, because the straight way is the shortest.\n3. **Solve (3 min).** l² = r² + h², so l = √(3² + 4²) = √25 = 5 cm.\n4. **Explain (2 min).** Each pair finishes the sentence: "We cannot add r and h because …"'],
  ['class', 'Topic: Cone\nMistakes of the class in this topic: 5 answers, 1 wrong.\n- THE REASON IS NOT KNOWN, 1 time. Question: A cone has radius 3 cm and generatrix 5 cm. Find its lateral area. Right solution: π · 3 · 5 = 15π cm².', 'What mistakes did my class make?', '[[mistakes]]\n\nOne answer does not show the reason. Ask the class: "Which formula do we need, and what does each letter mean?" Then let the students write every step and compare.'],
  ['questions', '', 'Write 3 questions with answers', '1. [[q:2]]\n2. [[q:5]]\n3. [[q:1]]'],
  ['questions', '', '4 вопроса для домашней работы без ответов', '1. [[ask:1]]\n2. [[ask:4]]\n3. [[ask:6]]\n4. [[ask:7]]'],
  ['questions', '', 'Make a test with options', '[[test:1,3,4,6]]'],
  ['easier', '', 'Give me an easier question than this one: a cone has radius 6 cm and height 8 cm. Find its total surface area.', 'A cone has radius 3 cm and generatrix 5 cm. Find its **lateral** area.\n\nS = πrl = π · 3 · 5 = 15π cm²\nAnswer: 15π cm²\n\nIt is easier because the students get the generatrix and do not need the base.'],
  ['page', '', 'How do I give this question to the whole class?', '1. If there is a button "Save to Questions" under my answer, press it. If not, open "Tasks", "Questions", press "Add question", choose the type "My own question" and write the text and the answer.\n2. Open "Lesson" and press "Question" in "Add a step". Choose the question and save the step.\n3. Press the button "Start with" and the name of the group. When you come to this step, everyone gets the question at once, and you see the answers live.'],
  ['proofs', '', 'почему площадь сферы 4πR²? как объяснить просто', '[[proof:sphere-area]]']
];
// the same for the topics that are not about solids
const MORE = [
  ['easier', '', 'Make the second one easier (the answer before had two questions: 1. For f(x) = (3x - 1)³ find f\'(1). 2. For f(x) = 5 cos²(2x) find f\'(0).)', 'For f(x) = cos²x find f\'(0).\n\nf\'(x) = 2 cos x · (-sin x)\nf\'(0) = 2 · 1 · 0 = 0\nAnswer: 0\n\nIt is easier because there is one inner function less.'],
  ['questions', '', 'Придумай историю из жизни и одну задачу к ней с решением', '**История.** В коробке 6 красных и 4 синих ручки. Ученик берёт одну ручку не глядя.\n\n**Задача.** Найдите вероятность того, что ручка синяя.\n\n**Решение.** Всего ручек: 6 + 4 = 10. P = 4/10 = 0,4\n**Ответ: 0,4**']
];
const shown = (need, section) => [...EXAMPLES.filter(([part]) => !(section && OTHER[part])), ...(section ? MORE : [])].filter(([part]) => need.has(part)).map(([, notes, said, good]) => `<example>\n${notes ? `Notes: ${notes}\n` : ''}The teacher writes: ${said}\nGood answer:\n${good}\n</example>`).join('\n');

/** Phones copy short links such as vm.tiktok.com/abc. Follows them only inside TikTok and Instagram. Returns the address of the video or null. */
export async function longLink(raw) {
  const home = (u) => u.protocol === 'https:' && /(^|\.)(tiktok|instagram)\.com$/.test(u.hostname);
  const video = /\/(video|v)\/\d{8,25}|^\/(?!share\/)([\w.]+\/)?(p|reel|reels|tv)\/[\w-]{5,40}/;
  let u;
  try { u = new URL(raw); } catch { return null; }
  for (let i = 0; i < 5 && home(u); i++) {
    if (video.test(u.pathname)) return u.origin + u.pathname;
    const r = await fetch(u.href, { redirect: 'manual', headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(6000) });
    const next = r.headers.get('Location');
    if (!next) return null;
    u = new URL(next, u);
  }
  return null;
}

/** Only a teacher may read the answers in Firebase, so the database rules decide who is a teacher. */
async function isTeacher(token) {
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token) || token.length > 4000) return false;
  const r = await fetch(`${DB}/answers.json?orderBy=%22%24key%22&limitToFirst=1&auth=${token}`, { signal: AbortSignal.timeout(8000) });
  return r.ok;
}

// The model does not know the Kazakh school terms well, so it gets them with a Kazakh message.
const KAZAKH = `

The teacher writes in Kazakh. Use the school terms: generatrix = жасаушы, apothem = апофема, base = табан, height = биіктік, radius = радиус (центрден шеңберге дейінгі кесінді), diameter = диаметр, lateral area = бүйір бетінің ауданы, total area = толық бетінің ауданы, volume = көлем, area = аудан, perimeter = периметр, face = жақ, side face = бүйір жағы, edge = қыр, vertex = төбе, section = қима, axial section = осьтік қима, right triangle = тікбұрышты үшбұрыш, leg = катет, hypotenuse = гипотенуза, regular = дұрыс, right prism = тік призма, truncated cone = қиық конус, truncated pyramid = қиық пирамида, circle = дөңгелек, circumference = шеңбердің ұзындығы, sphere = сфера, ball = шар, net = жазба, Pythagorean theorem = Пифагор теоремасы. Write short sentences. Never write "генератрис" or "оң үшбұрыш".`;

const RUSSIAN = `

The teacher writes in Russian. Use the school terms and correct grammar: regular prism = правильная призма, right prism = прямая призма, regular pyramid = правильная пирамида, regular polyhedron = правильный многогранник, cuboid = прямоугольный параллелепипед, truncated cone = усечённый конус, truncated pyramid = усечённая пирамида, lateral area = площадь боковой поверхности, total area = площадь полной поверхности, base = основание, side face = боковая грань, edge = ребро, vertex = вершина, apex = вершина (never "апекс"), students = ученики (never "студенты"), height = высота, generatrix = образующая, apothem = апофема, axial section = осевое сечение, right triangle = прямоугольный треугольник, net = развёртка, ball = шар, sphere = сфера. Never write "регулярный" or "латеральный". Example: "Сторона основания правильной треугольной призмы равна 4 см, а высота 10 см. Найдите площадь боковой поверхности."`;

// Terms of the topics that are not about solids. In Russian and Kazakh "concave up" is the opposite word, so it needs care.
const RUSSIAN_MORE = ` Also: derivative = производная, tangent = касательная, slope = угловой коэффициент, normal = нормаль, chain rule = правило производной сложной функции, increasing = возрастает, decreasing = убывает, concave up (∪, f″ > 0) = выпуклость вниз, concave down (∩, f″ < 0) = выпуклость вверх, inflection point = точка перегиба, antiderivative = первообразная, definite integral = определённый интеграл, area under a curve = площадь криволинейной трапеции, exponential function = показательная функция, base = основание, exponent = показатель, permutations = размещения (order matters), combinations = сочетания, total probability = формула полной вероятности, Bernoulli trials = испытания Бернулли, random variable = случайная величина, expected value = математическое ожидание, variance = дисперсия, standard deviation = стандартное отклонение, density = плотность, limit = предел, one-sided limit = односторонний предел, sequence = последовательность, first special limit = первый замечательный предел, continuous = непрерывная, removable discontinuity = устранимый разрыв, jump = скачок, asymptote = асимптота, slant asymptote = наклонная асимптота. Never write "выпуклый вверх" about the shape ∪. Geometry in space: plane = плоскость, skew lines = скрещивающиеся прямые, parallel = параллельный, perpendicular = перпендикуляр, oblique line = наклонная, projection = проекция, theorem of three perpendiculars = теорема о трёх перпендикулярах, dihedral angle = двугранный угол, common perpendicular = общий перпендикуляр, vector = вектор, collinear = коллинеарные, coplanar = компланарные, dot product = скалярное произведение, coordinates = координаты, normal vector = вектор нормали, direction vector = направляющий вектор. Trigonometry: unit circle = единичная окружность, radian = радиан, amplitude = амплитуда, period = период, phase shift = сдвиг фазы, domain = область определения, range = множество значений, even function = чётная функция, odd function = нечётная функция, arcsine = арксинус, arccosine = арккосинус, inverse function = обратная функция, trigonometric equation = тригонометрическое уравнение, trigonometric inequality = тригонометрическое неравенство, root = корень, arc = дуга, rational exponent = рациональный показатель, radicand = подкоренное выражение, radical equation = иррациональное уравнение, radical inequality = иррациональное неравенство, extraneous root = посторонний корень, logarithm = логарифм, base of a logarithm = основание логарифма, logarithmic equation = логарифмическое уравнение, logarithmic inequality = логарифмическое неравенство.`;
const KAZAKH_MORE = ` Also: derivative = туынды, tangent = жанама, slope = бұрыштық коэффициент, chain rule = күрделі функцияның туындысы, increasing = өспелі, decreasing = кемімелі, concave up (∪, f″ > 0) = дөңестігі төмен қараған, concave down (∩, f″ < 0) = дөңестігі жоғары қараған, inflection point = иілу нүктесі, antiderivative = алғашқы функция, definite integral = анықталған интеграл, area under a curve = қисықсызықты трапецияның ауданы, exponential function = көрсеткіштік функция, equation = теңдеу, inequality = теңсіздік, exponent = дәреже көрсеткіші, permutations = орналастыру (order matters), combinations = теру, probability = ықтималдық, event = оқиға, total probability = толық ықтималдық, random variable = кездейсоқ шама, expected value = математикалық күтім, variance = дисперсия, limit = шек, one-sided limit = біржақты шек, sequence = тізбек, continuous = үзіліссіз, discontinuity point = үзіліс нүктесі, asymptote = асимптота, slant asymptote = көлбеу асимптота. Geometry in space: plane = жазықтық, skew lines = айқас түзулер, parallel = параллель, perpendicular = перпендикуляр, oblique line = көлбеу, projection = проекция, theorem of three perpendiculars = үш перпендикуляр туралы теорема, dihedral angle = екіжақты бұрыш, vector = вектор, collinear = коллинеар, coplanar = компланар, dot product = скаляр көбейтінді, coordinates = координаталар, normal vector = нормаль вектор, direction vector = бағыттаушы вектор. Trigonometry: unit circle = бірлік шеңбер, radian = радиан, amplitude = амплитуда, period = период, phase shift = фазалық ығысу, domain = анықталу облысы, range = мәндер жиыны, even function = жұп функция, odd function = тақ функция, arcsine = арксинус, arccosine = арккосинус, inverse function = кері функция, trigonometric equation = тригонометриялық теңдеу, trigonometric inequality = тригонометриялық теңсіздік, root = түбір, arc = доға, rational exponent = рационал көрсеткіш, radical equation = иррационал теңдеу, radical inequality = иррационал теңсіздік, extraneous root = бөгде түбір, logarithm = логарифм, base of a logarithm = логарифмнің негізі, logarithmic equation = логарифмдік теңдеу, logarithmic inequality = логарифмдік теңсіздік.`;

/** The talk as the model needs it: rules, examples and notes first, then only the real messages. Returns null for a wrong request. */
function talk(body) {
  const list = body?.messages, notes = typeof body?.notes === 'string' ? body.notes.trim().slice(0, 9000) : '';
  if (!Array.isArray(list) || !list.length || list.length > 12) return null;
  const old = list.map((m) => ({ role: m?.role === 'assistant' ? 'assistant' : 'user', content: typeof m?.content === 'string' ? m.content.trim().slice(0, 3000) : '' }));
  if (old.some((m) => !m.content) || old.at(-1).role !== 'user') return null;
  const need = needs(old), section = /not about solids/.test(notes.split('\n')[0]), examples = shown(need, section), last = old.at(-1).content;
  const language = /[әғқңөұүһі]/i.test(last) ? KAZAKH + (section ? KAZAKH_MORE : '') : /[а-яё]/i.test(last) ? RUSSIAN + (section ? RUSSIAN_MORE : '') : '';
  const rules = `${rulesFor(need, section)}${examples ? `\n\nExamples from another class. Do not use their numbers:\n${examples}` : ''}${notes ? `\n\nNotes from the website about the topic that is chosen now:\n${notes}` : ''}`;
  return [{ role: 'system', content: rules + language }, ...old];
}

const isLimit = (err) => /daily free allocation|3036/.test(String(err));
const textOf = (out) => [out?.response, out?.choices?.[0]?.message?.content, out?.output_text].find((s) => typeof s === 'string' && s.trim());

/** `used` gets the size of every request, so the cost of an answer can be measured. */
async function run(env, messages, models, used) {
  let problem;
  for (const [model, options] of models) {
    try {
      const out = await env.AI.run(model, { messages, temperature: 0.4, ...options }), s = textOf(out);
      used.push({ model: model.split('/').pop(), in: out?.usage?.prompt_tokens, out: out?.usage?.completion_tokens });
      if (s) return tidy(s);
      problem = new Error(`${model}: empty answer`);
    } catch (err) {
      problem = err;
      if (isLimit(err)) break;
    }
    console.error(String(problem));
  }
  throw problem;
}
const modelsFor = (messages, wish) => {
  const small = wish ? wish === 'small' : [...needs(messages.slice(1))].every((k) => FOR_SMALL.includes(k));
  return small ? [SMALL, BIG] : [BIG, SPARE];
};

/** One answer. If a calculation in it is wrong, the AI writes it again. What is still wrong goes to the page as `check`. */
async function answer(env, messages, wish) {
  const models = modelsFor(messages, wish), used = [];
  const said = messages.at(-1).content, look = (s) => [...wrongSums(s), ...wrongMinutes(s, said)], text = await run(env, messages, models, used), wrong = look(text);
  if (!wrong.length) return { text, used };
  try {
    const again = await run(env, [...messages, { role: 'assistant', content: text }, { role: 'user', content: `This is wrong: ${wrong.join('; ')}. Write the whole answer again and correct it. Keep the marks in [[ ]]. Do not say that you corrected it.` }], models, used);
    const left = look(again);
    return left.length ? { text: again, check: left, used } : { text: again, used };
  } catch { return { text, check: wrong, used }; }
}

/** A clear "why" question gets the ready proof without the AI, and "simpler" after a proof gets its simple version. If a proof is already in the talk, the teacher asks about a detail. */
function ready(messages) {
  const said = messages.at(-1).content, before = messages.slice(1, -1).filter((m) => m.role === 'assistant').map((m) => m.content), id = proofFor(said);
  if (id && !before.some((s) => PROOFS[id].slice(1).some((t) => s.includes(t.slice(0, 200))))) return proofText(id, said);
  return simpleFor(said, before.at(-1) || '');
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const headers = { 'Content-Type': 'application/json; charset=utf-8', Vary: 'Origin', 'Cache-Control': 'no-store' };
    if (SITES.includes(origin)) Object.assign(headers, { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400' });
    const say = (status, body) => new Response(body && JSON.stringify(body), { status, headers });

    if (request.method === 'OPTIONS') return say(204);
    if (request.method === 'GET') return say(200, { ok: true, about: 'The AI chat of Math Lab. It works for the teacher page.' });
    if (request.method !== 'POST' || !SITES.includes(origin)) return say(403, { error: 'site' });
    try {
      const raw = await request.text();
      if (raw.length > 50000) return say(413, { error: 'long' });
      let messages = null, link = '', wish = '';
      try {
        const body = JSON.parse(raw);
        if (typeof body?.link === 'string') link = body.link.slice(0, 500); else messages = talk(body);
        if (['small', 'big'].includes(body?.model)) wish = body.model; // for checking the models
      } catch { messages = null; }
      if (!messages && !link) return say(400, { error: 'request' });
      if (!(await isTeacher((request.headers.get('Authorization') || '').replace(/^Bearer /, '')))) return say(401, { error: 'teacher' });
      if (link) {
        const url = await longLink(link).catch(() => null);
        return say(url ? 200 : 404, url ? { url } : { error: 'link' });
      }
      const proof = ready(messages);
      if (proof) return say(200, { text: proof });
      const out = await answer(env, messages, wish), text = insertProofs(out.text, messages.at(-1).content);
      if (!text) throw new Error('empty answer');
      return say(200, { ...out, text });
    } catch (err) {
      console.error(String(err));
      return say(isLimit(err) ? 429 : 502, { error: isLimit(err) ? 'limit' : 'busy' });
    }
  }
};
