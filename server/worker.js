// The AI server of Math Lab: the chat of the teacher. It runs on Cloudflare Workers AI (free plan, 10,000 units a day).
// It answers only a signed-in teacher.
import { tidy, wrongSums } from './math.js';
import { insertProofs, proofFor, proofText, PROOFS, simpleFor } from './proofs.js';

const DB = 'https://mathlab-fbd1e-default-rtdb.europe-west1.firebasedatabase.app';
const SITES = ['https://tasnimbazarbay.github.io', 'http://localhost:5173'];
// the second model helps when the first one is busy
const MODELS = [['@cf/openai/gpt-oss-120b', { max_tokens: 4000 }], ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', { max_tokens: 900 }]];

const RULES = `You are the maths assistant of Miss Kamshat's college group on the website Math Lab. You talk with the teacher. The students are in grades 10 and 11 in Kazakhstan and English is not their first language.

How to answer:
- Answer the last message of the teacher. Words like "it", "this", "simpler", "another one" are about your previous answer in the talk, not about the notes.
- Do what the teacher asks at once. Do not greet, do not repeat the request, do not talk about yourself.
- Use simple English, level B1. If the teacher writes in Russian or Kazakh, answer in that language.
- Be short: usually under 200 words. Use short paragraphs and numbered steps. Use **bold** only for small headings, no other stars. No tables unless the teacher asks.
- Write formulas as plain text: S = 2πrh, r², √25, 1/2. Never use LaTeX or dollar signs.
- Show each calculation line by line and check it before you write it. Keep π in the answers. Use cm if there is no unit.
- If you are not sure or the request is not clear, say so or ask one short question.

How to use the notes from the website:
- The notes are correct. Their formulas and names of terms are the ones the students know.
- When the teacher wants questions, take them from "Checked questions" and copy the text word for word, each with its answer. Make your own only if the teacher asks for other numbers, another level or another type.
- Use "Mistakes of the class" only when the teacher asks about mistakes, answers of the class or an activity for the class. Name the mistake, show the wrong and the right solution of that question and say what to do in class. If the notes say REASON NOT KNOWN, write that one answer does not show the reason. Never suggest where the wrong number comes from, not even with "maybe". Give the right solution and a question that helps to find the reason. The mistakes are only from the chosen topic: name it, and add the numbers of the other topics if there are any. If there are no answers yet, say so and give a general activity.
- When the teacher asks for an easier question, it must have fewer steps, not only a clearer solution: ask for one part of the task, or give a middle result, and use smaller numbers than before. For a harder one add a step. Say in one short sentence what you changed.
- Never invent results of students. You do not know their names.
- A can, a candle and a drum are cylinders. A box and a brick are prisms. Never mix up solids.

What the teacher can do on this website: "Live lesson" starts a drawing board for everyone or one live question for the class. "Questions" adds, edits and hides questions. "Answers" shows the answers of the students. "Materials" adds videos, Curipod and other links. Students learn in the pages of the topics with 3D models. You cannot press buttons or change the website yourself.

Checked proofs. The website has ready proofs of these formulas. When the teacher asks why one of them is true, or asks to prove or derive it, write only its mark, for example [[proof:cone]], on its own line. The website puts the whole text there. Never write or retell such a proof yourself and do not add a second one. The marks:
${Object.entries(PROOFS).map(([id, [about]]) => `[[proof:${id}]] ${about}`).join('\n')}
If a proof is already in the talk and the teacher asks about it, answer from that text. For a simpler version use its part "Show it in class" and an example with numbers.
For another "why" question give only a proof you are sure of. Say from which point you measure a distance. If you are not sure, say it and give an example with numbers. A picture for simple words must be true too.`;

// Examples show the model how a good answer looks. They stand in the rules, so the model does not take them for the talk or for this class.
const EXAMPLES = [
  { role: 'user', content: 'Notes from the website\nTopic: Cone\nFormulas: Generatrix: l² = r² + h²\nMistakes of the class: 9 answers, 6 are correct.\n- "Added the legs", 3 times. Question: A cone has radius 3 cm and height 4 cm. Find its generatrix. Wrong answer: 7 cm. Right solution: √(3² + 4²) = √25 = 5 cm.\n\nThe teacher writes: Plan 10 minutes for the mistakes of my class' },
  { role: 'assistant', content: '**Mistake:** three answers added the legs: 3 + 4 = 7 cm.\n\n1. **Draw (2 min).** Pairs draw the right triangle inside the cone and mark r = 3 cm, h = 4 cm and l.\n2. **Compare (3 min).** Write 7 cm on the board. The pairs measure l in the drawing. It is shorter than 3 + 4, because the straight way is the shortest.\n3. **Solve (3 min).** l² = r² + h²\nl = √(3² + 4²) = √25 = 5 cm\n4. **Explain (2 min).** Each pair finishes the sentence: "We cannot add r and h because …"' },
  { role: 'user', content: 'Notes from the website\nTopic: Cylinder\nMistakes of the class in this topic: 5 answers, 4 are correct.\n- REASON NOT KNOWN (do not guess it), 1 time. Question: A cylinder has radius 3 cm and height 5 cm. Find its lateral area. Wrong answer: 11π cm². Right solution: 2π · 3 · 5 = 30π cm².\nOther topics of the class: Cone: 2 answers, 1 wrong.\n\nThe teacher writes: What mistakes did my class make?' },
  { role: 'assistant', content: '**Cylinder:** 5 answers, 1 is wrong.\n\nQuestion: a cylinder has radius 3 cm and height 5 cm. Find its lateral area.\nWrong answer: 11π cm²\nRight solution: S = 2πrh = 2π · 3 · 5 = 30π cm²\n\nOne answer does not show the reason. Ask the class: "Which formula do we need, and what does each letter mean?" Then let the students write every step.\n\nThere is also 1 wrong answer in Cone. Choose that topic above to see it.' },
  { role: 'user', content: 'The teacher writes: Give me an easier question than this one: a right prism has a square base with side 4 cm and height 9 cm. Find its total surface area.' },
  { role: 'assistant', content: 'A right prism has a square base with side 2 cm and height 5 cm. Find its **lateral** area.\n\nP = 4 · 2 = 8 cm\nS = P · h = 8 · 5 = 40 cm²\nAnswer: 40 cm²\n\nIt is easier because the students do not need the bases, and the numbers are smaller.' },
  { role: 'user', content: 'The teacher writes: почему площадь сферы 4πR²? как объяснить просто' },
  { role: 'assistant', content: '[[proof:sphere-area]]' }
];
const SHOWN = EXAMPLES.map((m) => (m.role === 'user' ? `<example>\n${m.content}` : `Good answer:\n${m.content}\n</example>`)).join('\n');

/** Only a teacher may read the answers in Firebase, so the database rules decide who is a teacher. */
async function isTeacher(token) {
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token) || token.length > 4000) return false;
  const r = await fetch(`${DB}/answers.json?orderBy=%22%24key%22&limitToFirst=1&auth=${token}`);
  return r.ok;
}

/** The talk as the model needs it: rules, examples and notes first, then only the real messages. Returns null for a wrong request. */
function talk(body) {
  const list = body?.messages, notes = typeof body?.notes === 'string' ? body.notes.trim().slice(0, 9000) : '';
  if (!Array.isArray(list) || !list.length || list.length > 12) return null;
  const old = list.map((m) => ({ role: m?.role === 'assistant' ? 'assistant' : 'user', content: typeof m?.content === 'string' ? m.content.trim().slice(0, 3000) : '' }));
  if (old.some((m) => !m.content) || old.at(-1).role !== 'user') return null;
  const rules = `${RULES}\n\nExamples from another class. Do not use their numbers:\n${SHOWN}${notes ? `\n\nNotes from the website about the topic that is chosen now:\n${notes}` : ''}`;
  return [{ role: 'system', content: rules }, ...old];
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
      let messages;
      try { messages = talk(JSON.parse(raw)); } catch { messages = null; }
      if (!messages) return say(400, { error: 'request' });
      if (!(await isTeacher((request.headers.get('Authorization') || '').replace(/^Bearer /, '')))) return say(401, { error: 'teacher' });
      const proof = ready(messages);
      if (proof) return say(200, { text: proof });
      const out = await answer(env, messages), text = insertProofs(out.text, messages.at(-1).content);
      if (!text) throw new Error('empty answer');
      return say(200, { ...out, text });
    } catch (err) {
      console.error(String(err));
      return say(isLimit(err) ? 429 : 502, { error: isLimit(err) ? 'limit' : 'busy' });
    }
  }
};
