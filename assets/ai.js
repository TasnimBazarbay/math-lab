// The AI of the teacher's assistant. The model runs on our own small server (server/worker.js on Cloudflare).
// It only writes sentences: every number and answer is computed by the site.
import { AI_SERVER } from './config.js';
import { token } from './store.js';

/** The AI needs the server and a real account. The demo has no account, so it shows only the ready texts. */
export const isOn = () => Boolean(AI_SERVER && token);
export const SAY = {
  limit: 'The free AI limit for today is used up. It starts again tomorrow.',
  teacher: 'The AI answers only teachers. Sign out and sign in again.'
};

async function ask(body) {
  const r = await fetch(AI_SERVER, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await token()}` }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || r.status), { code: data.error });
  return data.text;
}

const WORDS = /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|half|double|twice)\b/gi;
const units = (s) => [...new Set(s.match(/\b(?:cm|m)[²³]?(?![a-z])/g) || [])].sort().join();
const numbers = (s) => (s.match(/\d+(?:\.\d+)?/g) || []).map(Number).sort((a, b) => a - b).join();
/** True when the story has the same numbers and units, still asks something and does not give the answer away. */
export function faithful(task, s, answer) {
  const asks = task.trim().endsWith('?') ? s.endsWith('?') : /\b(?:Find|How|What)\b[^.?]*[.?]$/.test(s);
  const words = (x) => (x.match(WORDS) || []).map((w) => w.toLowerCase()).sort().join();
  return s.length > 20 && s.length < 420 && s !== task && asks && numbers(s) === numbers(task) && words(s) === words(task) && units(s) === units(task) && !s.includes(answer);
}

/** The same task as a new story. Returns '' if the AI changed the task twice. */
export async function story(task, answer, objects) {
  for (let i = 0; i < 2; i++) {
    const s = (await ask({ job: 'story', task, objects })).replace(/^["“]|["”]$/g, '').replace(/\s+/g, ' ').trim();
    if (faithful(task, s, answer)) return s;
  }
  return '';
}

const ROUND = ['can', 'cans', 'tin', 'tins', 'cylinder', 'cylinders', 'cone', 'cones', 'sphere', 'spheres', 'ball', 'balls', 'bottle', 'bottles', 'cup', 'cups', 'mug', 'mugs', 'drum', 'orange', 'globe'];
const FLAT = ['box', 'boxes', 'cube', 'cubes', 'cuboid', 'cuboids', 'prism', 'prisms', 'pyramid', 'pyramids', 'brick', 'bricks', 'book', 'books', 'dice'];
const things = (s) => new Set(s.toLowerCase().replace(/\b(?:they|we|you|it|students?|pairs?|class|teacher|who|that|which|one|how) can(?:not)?\b|\bcan (?:be|you|they|we|the students|see|find|use|draw|not)\b/g, ' ').match(/[a-z]+/g) || []);
/** True when a plan has 3 to 5 steps, uses only numbers from the data, solves that question and does not mix up the shapes. */
export function sound(plan, data, round) {
  const lines = plan.split('\n').filter((l) => l.trim()), steps = lines.filter((l) => /^\s*\d[.)]/.test(l)), sent = JSON.stringify(data), known = things(sent), used = things(plan);
  const body = lines.map((l) => l.replace(/^\s*\d[.)]/, '')).join(' '), own = new Set([...(sent.match(/\d+(?:\.\d+)?/g) || []), '1', '2', '3', '4', '10']);
  return steps.length >= 3 && steps.length <= 5 && plan.length < 1500 && (body.match(/\d+(?:\.\d+)?/g) || []).every((n) => own.has(n))
    && body.replace(/ (?=π)/g, '').includes(data.cases[0].right.replace(/ .*/, '')) && !(round ? FLAT : ROUND).some((w) => used.has(w) && !known.has(w));
}

/** A 10-minute activity for real mistakes. It gets questions and answers, never names of students. Returns '' if the AI made a mistake twice. */
export async function plan(data, round) {
  for (let i = 0; i < 2; i++) { const s = await ask({ job: 'plan', ...data }); if (sound(s, data, round)) return s; }
  return '';
}
