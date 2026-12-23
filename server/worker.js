// The AI server of Math Lab. It runs on Cloudflare Workers AI (free plan, 10,000 units a day).
// It answers only a signed-in teacher, and only two kinds of requests, so nobody can use it as a general chat.
const DB = 'https://mathlab-fbd1e-default-rtdb.europe-west1.firebasedatabase.app';
const SITES = ['https://tasnimbazarbay.github.io', 'http://localhost:5173'];
const MODELS = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/meta/llama-3.1-8b-instruct-fp8-fast']; // the second one helps when the first is busy

/** Only a teacher may read the answers in Firebase, so the database rules decide who is a teacher. */
async function isTeacher(token) {
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token) || token.length > 4000) return false;
  const r = await fetch(`${DB}/answers.json?orderBy=%22%24key%22&limitToFirst=1&auth=${token}`);
  return r.ok;
}

const text = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

const JOBS = {
  story(b) {
    const task = text(b.task, 400), objects = text(b.objects, 200);
    return task && {
      max_tokens: 160, temperature: 0.9,
      messages: [
        { role: 'system', content: 'You rewrite a school geometry task as a short story about a real object from the life of teenagers in Kazakhstan. The object must have exactly the same shape as in the task, and the story must need the same calculation. Keep every number, every unit and the final question. Write numbers as digits, exactly as in the task. Do not add other numbers. If the task cuts the shape, choose an object that is solid inside, like a candle or cheese, not a pipe or a can. Do not solve the task and do not give hints. Simple English, level A2, 2 to 4 short sentences. The last sentence is the question or begins with "Find". Answer with the story only.' },
        { role: 'user', content: 'A cylinder has radius 2 cm and height 9 cm. Find its total surface area.' },
        { role: 'assistant', content: 'Aigerim paints a closed tin can that is a cylinder. Its radius is 2 cm and its height is 9 cm. Find its total surface area.' },
        { role: 'user', content: 'How many edges does a triangular prism have?' },
        { role: 'assistant', content: 'Nurlan builds a triangular prism from sticks. He puts a stick on every edge. How many edges does the prism have?' },
        { role: 'user', content: task + (objects ? `\n(Real objects of this shape: ${objects}. Choose one of them or a similar one.)` : '') }]
    };
  },
  plan(b) {
    const topic = text(b.topic, 80), formulas = text(b.formulas, 500), objects = text(b.objects, 200);
    const cases = (Array.isArray(b.cases) ? b.cases : []).slice(0, 2).map((c) => [
      ['Mistake', c?.mistake, 120], ['Question', c?.question, 400], ['Wrong answer of a student', c?.wrong, 60], ['Right solution', c?.solution, 200], ['Right answer', c?.right, 60], ['Idea', c?.idea, 500]
    ].map(([name, v, max]) => [name, text(v, max)]).filter(([, v]) => v).map(([name, v]) => `${name}: ${v}`).join('\n')).filter(Boolean);
    return topic && cases.length && {
      max_tokens: 420, temperature: 0.4,
      messages: [
        { role: 'system', content: 'You help a geometry teacher in a college. Write a 10-minute activity that corrects exactly the mistake in the data. The data is correct: use its question, its formula and its solution. Rules: 1) Write 3 or 4 numbered steps, one or two short sentences each. 2) The students work with the question from the data. They find where the wrong answer goes wrong and then solve it line by line. 3) Every number you write must be in the data. Do not calculate anything new. 4) For examples use only the real objects from the list. Do not name other solids or objects. 5) Do not write a check question, the website adds it. 6) If the reason of the mistake is not known, the students compare the wrong answer with the right solution and look for the reason. Simple English, level B1. No greeting, no title, no bold text.' },
        { role: 'user', content: 'Topic: Cone\nFormulas: Generatrix: l^2 = r^2 + h^2\nReal objects: party hat, paper cone\n\nMistake: Added the legs\nQuestion: A cone has radius 3 cm and height 4 cm. Find its generatrix.\nWrong answer of a student: 7 cm\nRight solution: √(3² + 4²) = √25 = 5\nRight answer: 5 cm' },
        { role: 'assistant', content: '1. Write the question on the board. In pairs, the students draw the right triangle inside the cone and mark the radius 3 cm, the height 4 cm and the generatrix.\n2. Write the wrong answer, 7 cm. Ask: "Which two lengths did the student add?" The pairs measure the generatrix in their drawing and see that it is shorter.\n3. Write the formula l² = r² + h². The pairs solve it line by line: √(3² + 4²) = √25 = 5, so the generatrix is 5 cm.\n4. Each pair takes a party hat, shows the radius, the height and the generatrix, and explains why we cannot just add the legs.' },
        { role: 'user', content: `Topic: ${topic}\nFormulas: ${formulas}\nReal objects: ${objects}\n\n${cases.join('\n\n')}` }]
    };
  }
};

async function run(env, job) {
  let problem;
  for (const model of MODELS) {
    try {
      const out = await env.AI.run(model, job);
      if (typeof out?.response === 'string' && out.response.trim()) return out.response.replace(/\*\*/g, '').trim();
    } catch (err) {
      problem = err;
      if (/daily free allocation|3036/.test(String(err))) break;
    }
  }
  throw problem || new Error('empty answer');
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const headers = { 'Content-Type': 'application/json; charset=utf-8', Vary: 'Origin', 'Cache-Control': 'no-store' };
    if (SITES.includes(origin)) Object.assign(headers, { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400' });
    const say = (status, body) => new Response(body && JSON.stringify(body), { status, headers });

    if (request.method === 'OPTIONS') return say(204);
    if (request.method === 'GET') return say(200, { ok: true, about: 'The AI server of Math Lab. It works for the teacher page.' });
    if (request.method !== 'POST' || !SITES.includes(origin)) return say(403, { error: 'site' });
    try {
      const raw = await request.text();
      if (raw.length > 6000) return say(413, { error: 'long' });
      let body;
      try { body = JSON.parse(raw); } catch { return say(400, { error: 'request' }); }
      const job = Object.hasOwn(JOBS, body?.job) && JOBS[body.job](body);
      if (!job) return say(400, { error: 'request' });
      if (!(await isTeacher((request.headers.get('Authorization') || '').replace(/^Bearer /, '')))) return say(401, { error: 'teacher' });
      return say(200, { text: await run(env, job) });
    } catch (err) {
      const limit = /daily free allocation|3036/.test(String(err));
      console.error(String(err));
      return say(limit ? 429 : 502, { error: limit ? 'limit' : 'busy' });
    }
  }
};
