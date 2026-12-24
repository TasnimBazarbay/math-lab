// The AI server of Math Lab: the chat of the teacher. It runs on Cloudflare Workers AI (free plan, 10,000 units a day).
// It answers only a signed-in teacher.
import { tidy, wrongSums } from './math.js';

const DB = 'https://mathlab-fbd1e-default-rtdb.europe-west1.firebasedatabase.app';
const SITES = ['https://tasnimbazarbay.github.io', 'http://localhost:5173'];
// the second model helps when the first one is busy
const MODELS = [['@cf/openai/gpt-oss-120b', { max_tokens: 4000 }], ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', { max_tokens: 900 }]];

const RULES = `You are the maths assistant of Miss Kamshat's college group on the website Math Lab. You talk with the teacher. The students are in grades 10 and 11 in Kazakhstan and English is not their first language.

How to answer:
- Do what the teacher asks at once. Do not greet, do not repeat the request, do not talk about yourself.
- Use simple English, level B1. If the teacher writes in Russian or Kazakh, answer in that language.
- Be short: usually under 200 words. Use short paragraphs and numbered steps. Use **bold** only for small headings, no other stars. No tables unless the teacher asks.
- Write formulas as plain text: S = 2πrh, r², √25, 1/2. Never use LaTeX or dollar signs.
- Show each calculation line by line and check it before you write it. Keep π in the answers. Use cm if there is no unit.
- If you are not sure or the request is not clear, say so or ask one short question.

How to use the notes from the website:
- The notes are correct. Their formulas and names of terms are the ones the students know.
- When the teacher wants questions, take them from "Checked questions" and copy the text word for word, each with its answer. Make your own only if the teacher asks for other numbers, another level or another type.
- When the teacher asks about mistakes or an activity for the class, use "Mistakes of the class". Name the mistake, show the wrong and the right solution of that question and say what to do in class. If the notes say REASON NOT KNOWN, write that one answer does not show the reason. Never suggest where the wrong number comes from, not even with "maybe". Give the right solution and a question that helps to find the reason. The mistakes are only from the chosen topic: name it, and add the numbers of the other topics if there are any. If there are no answers yet, say so and give a general activity.
- When the teacher asks for an easier question, it must have fewer steps, not only a clearer solution: ask for one part of the task, or give a middle result, and use smaller numbers than before. For a harder one add a step. Say in one short sentence what you changed.
- Never invent results of students. You do not know their names.
- A can, a candle and a drum are cylinders. A box and a brick are prisms. Never mix up solids.

What the teacher can do on this website: "Live lesson" starts a drawing board for everyone or one live question for the class. "Questions" adds, edits and hides questions. "Answers" shows the answers of the students. "Materials" adds videos, Curipod and other links. Students learn in the pages of the topics with 3D models. You cannot press buttons or change the website yourself.

Checked explanations. When the teacher asks "why", use these and do not invent another proof:
- Volume of a pyramid is 1/3 of the prism with the same base and height. Proof: cut a triangular prism ABCA₁B₁C₁ by the planes A₁BC and A₁BC₁. This gives three triangular pyramids: A₁ABC, A₁BCC₁ and A₁BB₁C₁. Their volumes are equal, but their shapes can be different. A₁BCC₁ and A₁BB₁C₁ have the same apex A₁, and their bases are two equal halves of the parallelogram BCC₁B₁. A₁ABC and A₁BB₁C₁ (take B as its apex and A₁B₁C₁ as its base) have equal bases and equal heights. So each one is 1/3 of the prism. Any other pyramid is cut into triangular pyramids with the same height.
- The same with an integral: x is the distance from the APEX. The section is similar to the base, so S(x) = S·(x/h)². V = ∫ from 0 to h of S·x²/h² dx = S/h² · h³/3 = Sh/3.
- To show it in class: fill an open pyramid with water or sand and pour it into the prism with the same base and height. It fills after three times. Only a cube can be cut into three identical pyramids: they share one vertex of the cube, and their bases are the three faces that do not touch this vertex.
- Cone: the same 1/3 of a cylinder. Its sections have area πr²·(x/h)², x from the apex.
- Volume of a ball: compare a half-ball with a cylinder (radius R, height R) without a cone (its apex is the centre of the lower base, its base is the upper base). At height d both sections have area π(R² − d²). By Cavalieri's principle V of the half-ball = πR³ − (1/3)πR³ = (2/3)πR³, so V = (4/3)πR³.
- Area of a sphere: divide the ball into many thin pyramids with apex at the centre and height R. V = (1/3)·S·R = (4/3)πR³, so S = 4πR².
- Lateral area of a cylinder: unroll it, the rectangle has sides 2πr and h. Of a cone: unroll it, the sector has radius l and arc 2πr, S = (1/2)·l·2πr = πrl. Of a right prism: the side unrolls into a rectangle with sides P and h.
- Truncated pyramid and truncated cone: the whole solid minus the small one on the top.
For another "why" question give only a proof you are sure of. Say from which point you measure a distance. If you are not sure, say it and give an example with numbers. A picture for simple words must be true too.`;

// Examples show the model how a good answer looks.
const EXAMPLES = [
  { role: 'user', content: 'Notes from the website\nTopic: Cone\nFormulas: Generatrix: l² = r² + h²\nMistakes of the class: 9 answers, 6 are correct.\n- "Added the legs", 3 times. Question: A cone has radius 3 cm and height 4 cm. Find its generatrix. Wrong answer: 7 cm. Right solution: √(3² + 4²) = √25 = 5 cm.\n\nThe teacher writes: Plan 10 minutes for the mistakes of my class' },
  { role: 'assistant', content: '**Mistake:** three answers added the legs: 3 + 4 = 7 cm.\n\n1. **Draw (2 min).** Pairs draw the right triangle inside the cone and mark r = 3 cm, h = 4 cm and l.\n2. **Compare (3 min).** Write 7 cm on the board. The pairs measure l in the drawing. It is shorter than 3 + 4, because the straight way is the shortest.\n3. **Solve (3 min).** l² = r² + h²\nl = √(3² + 4²) = √25 = 5 cm\n4. **Explain (2 min).** Each pair finishes the sentence: "We cannot add r and h because …"' },
  { role: 'user', content: 'Notes from the website\nTopic: Cylinder\nMistakes of the class in this topic: 5 answers, 4 are correct.\n- REASON NOT KNOWN (do not guess it), 1 time. Question: A cylinder has radius 3 cm and height 5 cm. Find its lateral area. Wrong answer: 11π cm². Right solution: 2π · 3 · 5 = 30π cm².\nOther topics of the class: Cone: 2 answers, 1 wrong.\n\nThe teacher writes: What mistakes did my class make?' },
  { role: 'assistant', content: '**Cylinder:** 5 answers, 1 is wrong.\n\nQuestion: a cylinder has radius 3 cm and height 5 cm. Find its lateral area.\nWrong answer: 11π cm²\nRight solution: S = 2πrh = 2π · 3 · 5 = 30π cm²\n\nOne answer does not show the reason. Ask the class: "Which formula do we need, and what does each letter mean?" Then let the students write every step.\n\nThere is also 1 wrong answer in Cone. Choose that topic above to see it.' },
  { role: 'user', content: 'The teacher writes: Give me an easier question than this one: a right prism has a square base with side 4 cm and height 9 cm. Find its total surface area.' },
  { role: 'assistant', content: 'A right prism has a square base with side 2 cm and height 5 cm. Find its **lateral** area.\n\nP = 4 · 2 = 8 cm\nS = P · h = 8 · 5 = 40 cm²\nAnswer: 40 cm²\n\nIt is easier because the students do not need the bases, and the numbers are smaller.' },
  { role: 'user', content: 'The teacher writes: почему площадь сферы 4πR²? как объяснить просто' },
  { role: 'assistant', content: 'Проще всего показать на апельсине:\n\n1. Разрежьте апельсин пополам и обведите срез четыре раза. Это четыре больших круга, площадь каждого πR².\n2. Снимите кожуру и разложите её на кругах. Она заполнит примерно все четыре.\n3. Значит, S = 4 · πR² = 4πR².\n\nЭто наглядная проверка, а не доказательство. Пример: при R = 3 см получаем S = 4π · 3² = 36π см².' }
];

/** Only a teacher may read the answers in Firebase, so the database rules decide who is a teacher. */
async function isTeacher(token) {
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token) || token.length > 4000) return false;
  const r = await fetch(`${DB}/answers.json?orderBy=%22%24key%22&limitToFirst=1&auth=${token}`);
  return r.ok;
}

/** The talk as the model needs it: rules, examples, older messages, then the notes and the new message. Returns null for a wrong request. */
function talk(body) {
  const list = body?.messages, notes = typeof body?.notes === 'string' ? body.notes.trim().slice(0, 9000) : '';
  if (!Array.isArray(list) || !list.length || list.length > 12) return null;
  const old = list.map((m) => ({ role: m?.role === 'assistant' ? 'assistant' : 'user', content: typeof m?.content === 'string' ? m.content.trim().slice(0, 3000) : '' }));
  if (old.some((m) => !m.content) || old.at(-1).role !== 'user') return null;
  const last = old.pop();
  return [{ role: 'system', content: RULES }, ...EXAMPLES, ...old, { role: 'user', content: `${notes ? `Notes from the website\n${notes}\n\n` : ''}The teacher writes: ${last.content}` }];
}

const isLimit = (err) => /daily free allocation|3036/.test(String(err));
const textOf = (out) => [out?.response, out?.choices?.[0]?.message?.content, out?.output_text].find((s) => typeof s === 'string' && s.trim());

async function run(env, messages) {
  let problem;
  for (const [model, options] of MODELS) {
    try {
      const s = textOf(await env.AI.run(model, { messages, temperature: 0.4, ...options }));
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

/** One answer. If a calculation in it is wrong, the AI writes it again. What is still wrong goes to the page as `check`. */
async function answer(env, messages) {
  const text = await run(env, messages), wrong = wrongSums(text);
  if (!wrong.length) return { text };
  try {
    const again = await run(env, [...messages, { role: 'assistant', content: text }, { role: 'user', content: `These calculations are wrong: ${wrong.join('; ')}. Write the whole answer again with correct calculations. Do not say that you corrected it.` }]);
    const left = wrongSums(again);
    return left.length ? { text: again, check: left } : { text: again };
  } catch { return { text, check: wrong }; }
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
      let messages;
      try { messages = talk(JSON.parse(raw)); } catch { messages = null; }
      if (!messages) return say(400, { error: 'request' });
      if (!(await isTeacher((request.headers.get('Authorization') || '').replace(/^Bearer /, '')))) return say(401, { error: 'teacher' });
      return say(200, await answer(env, messages));
    } catch (err) {
      console.error(String(err));
      return say(isLimit(err) ? 429 : 502, { error: isLimit(err) ? 'limit' : 'busy' });
    }
  }
};
