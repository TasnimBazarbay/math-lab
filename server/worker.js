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
    const task = text(b.task, 400);
    return task && {
      max_tokens: 160, temperature: 0.9,
      messages: [
        { role: 'system', content: 'You rewrite a school geometry task as a short story about a real object from the life of teenagers in Kazakhstan. The object must have exactly the same shape as in the task, and the story must need the same calculation. Keep every number, every unit and the final question. Write numbers as digits, exactly as in the task. Do not add other numbers. Do not solve the task and do not give hints. Simple English, level A2, 2 to 4 short sentences. The last sentence is the question or begins with "Find". Answer with the story only.' },
        { role: 'user', content: 'A cylinder has radius 2 cm and height 9 cm. Find its total surface area.' },
        { role: 'assistant', content: 'Aigerim paints a closed tin can that is a cylinder. Its radius is 2 cm and its height is 9 cm. Find its total surface area.' },
        { role: 'user', content: 'How many edges does a triangular prism have?' },
        { role: 'assistant', content: 'Nurlan builds a triangular prism from sticks. He puts a stick on every edge. How many edges does the prism have?' },
        { role: 'user', content: task }]
    };
  },
  plan(b) {
    const topic = text(b.topic, 80), facts = text(b.facts, 1500);
    const mistakes = (Array.isArray(b.mistakes) ? b.mistakes : []).slice(0, 4).map((m) => text(m, 120)).filter(Boolean);
    return topic && mistakes.length && {
      max_tokens: 380, temperature: 0.5,
      messages: [
        { role: 'system', content: 'You help a geometry teacher in a college. Write a 10-minute activity that corrects the mistakes of the class. Use only the facts from the teacher and correct school geometry. Things in the classroom: paper, scissors, boxes, cans, a board. Write 3 to 5 numbered steps, one or two short sentences each. In the last step give one check question and its answer. Simple English, level B1. No greeting, no title, no bold text.' },
        { role: 'user', content: `Topic: ${topic}. Facts: ${facts} The mistakes: ${mistakes.join('; ')}.` }]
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
