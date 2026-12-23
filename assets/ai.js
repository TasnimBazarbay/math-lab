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
export async function story(task, answer) {
  for (let i = 0; i < 2; i++) {
    const s = (await ask({ job: 'story', task })).replace(/^["“]|["”]$/g, '').replace(/\s+/g, ' ').trim();
    if (faithful(task, s, answer)) return s;
  }
  return '';
}

/** A 10-minute activity for the mistakes of the class. Only names of mistakes are sent, never names of students. */
export const plan = (topic, mistakes) => ask({ job: 'plan', topic: topic.name, facts: [topic.intro, ...topic.terms.map(([word, about]) => `${word}: ${about}`)].join(' '), mistakes });
