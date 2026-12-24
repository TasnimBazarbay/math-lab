// What the AI chat sends to our server (server/worker.js on Cloudflare): the talk and notes about the topic and the class.
// Notes never have names or emails of students.
import { AI_SERVER } from './config.js';
import { list, token } from './store.js';
import { answerText, makeQuestion, modelOf, optionsOf, questions, questionText, workOf } from '../solids/questions.js';
import { activityFor, hasActivity, readyStories, OBJECTS } from '../solids/stories.js';
import { TOPICS } from '../solids/topics.js';

const SAY = {
  limit: 'The free AI limit for today is used up. It starts again tomorrow.',
  teacher: 'The AI answers only teachers. Sign out and sign in again.',
  long: 'The message is too long. Make it shorter.',
  off: 'The AI works only on the published website with a teacher account.'
};
export const why = (err) => SAY[err.code] || 'The AI does not answer now. Try again in a minute.';

const plain = (tex) => tex.replace(/\^2/g, '²').replace(/\^3/g, '³');
const formulas = (t) => t.formulas.map(([name, f]) => `${name}: ${plain(f)}`).join('; ');

/** Fresh questions with a ready story. The site computes the answers, so the AI does not have to. */
export function checkedQuestions(topic) {
  const kinds = Object.keys(topic.kinds).filter((k) => !topic.kinds[k].options), found = new Map();
  for (let i = 0; i < 16 && found.size < 8; i++) {
    const q = makeQuestion(topic.id, kinds[i % kinds.length]), all = readyStories(topic.id, q.kind, questionText(q));
    if (i % 2 && all.length) q.story = all[Math.floor(Math.random() * all.length)].replace(/ Round to 2 decimal places\.$/, '');
    found.set(questionText(q), q);
  }
  return [...found.values()];
}

const UNKNOWN = 'REASON NOT KNOWN (do not guess it)';
/** The common mistakes in a topic. The question comes from our bank, not from the student. */
function classNotes(topic) {
  const every = list('answers'), rows = every.filter((a) => a.topic === topic.id), count = new Map();
  const others = TOPICS.filter((t) => t !== topic).map((t) => [t.name, every.filter((a) => a.topic === t.id)]).filter(([, all]) => all.length)
    .map(([name, all]) => `${name}: ${all.length} answers, ${all.filter((a) => !a.ok).length} wrong`).join('; ');
  const rest = `\nOther topics of the class: ${others || 'no answers yet'}.`;
  if (!rows.length) return `Mistakes of the class in this topic: there are no answers yet.${rest}`;
  rows.filter((a) => !a.ok).forEach((a) => { const m = hasActivity(a.mistake) ? a.mistake : ''; count.set(m, [...(count.get(m) || []), a]); });
  const lines = [...count].sort((a, b) => b[1].length - a[1].length).slice(0, 4).map(([mistake, all]) => {
    const a = all.find((x) => topic.kinds[x.kind]) || all[0], bank = questions(topic.id).find((x) => x.id === a.qid && answerText(x) === a.right);
    if (!bank && !topic.kinds[a.kind]) return `- ${UNKNOWN}, ${all.length} ${all.length === 1 ? 'time' : 'times'}.`;
    const q = bank || makeQuestion(topic.id, a.kind), wrong = bank && (/^-?[\d.]+(?:π|°)?(?: [a-z]+[²³]?)?$/.test(a.given) || optionsOf(q)?.includes(a.given)) ? ` Wrong answer: ${a.given}.` : '';
    return `- ${mistake ? `"${mistake}"` : UNKNOWN}, ${all.length} ${all.length === 1 ? 'time' : 'times'}. Question: ${questionText(q)}${wrong} Right solution: ${workOf(q)}. Right answer: ${answerText(q)}.${mistake ? ` Idea for class: ${activityFor(mistake)}` : ''}`;
  });
  return `Mistakes of the class in this topic: ${rows.length} answers, ${rows.filter((a) => a.ok).length} are correct.\n${lines.join('\n')}${rest}`;
}

export function notesFor(topic, fresh) {
  const type = modelOf(fresh[0]).type;
  return [
    `Topic: ${topic.name}. ${topic.intro}`,
    `Formulas: ${formulas(topic)}`,
    `Terms: ${topic.terms.map(([w, s]) => `${w}: ${s}`).join(' ')}`,
    OBJECTS[type] ? `Real objects of this shape: ${OBJECTS[type]}` : '',
    `Checked questions:\n${fresh.map((q, i) => `${i + 1}) ${questionText(q)} Solution: ${workOf(q)}. Answer: ${answerText(q)}.`).join('\n')}`,
    classNotes(topic),
    `Formulas of the other topics: ${TOPICS.filter((t) => t !== topic).map((t) => `${t.name}: ${formulas(t)}`).join(' | ')}`
  ].filter(Boolean).join('\n').slice(0, 9000);
}

/** → { text, check? }. `check` has calculations that the server found wrong. */
export async function ask(messages, notes) {
  if (!AI_SERVER || !token) throw Object.assign(new Error('off'), { code: 'off' });
  const r = await fetch(AI_SERVER, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await token()}` }, body: JSON.stringify({ messages, notes }), signal: AbortSignal.timeout(90000) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.text) throw Object.assign(new Error(data.error || r.status), { code: data.error });
  return data;
}
