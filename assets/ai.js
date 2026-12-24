// What the AI chat sends to our server (server/worker.js on Cloudflare): the talk and notes about the topic and the class.
// Notes never have names or emails of students.
import { AI_SERVER } from './config.js';
import { list, token } from './store.js';
import { answerOf, answerText, kindOf, makeQuestion, modelOf, optionsOf, questions, questionText, workOf } from '../solids/questions.js';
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

const times = (n) => `${n} ${n === 1 ? 'time' : 'times'}`, answersOf = (n) => `${n} ${n === 1 ? 'answer' : 'answers'}`;
/** The common mistakes in a topic. A question comes from our bank, not from the student. `mistake` is '' when the reason is not known. */
function classOf(topic) {
  const every = list('answers'), rows = every.filter((a) => a.topic === topic.id), count = new Map();
  const others = TOPICS.filter((t) => t !== topic).map((t) => [t.name, every.filter((a) => a.topic === t.id)]).filter(([, all]) => all.length)
    .map(([name, all]) => `${name}: ${answersOf(all.length)}, ${all.filter((a) => !a.ok).length} wrong`).join('; ');
  rows.filter((a) => !a.ok).forEach((a) => { const m = hasActivity(a.mistake) ? a.mistake : ''; count.set(m, [...(count.get(m) || []), a]); });
  const cases = [...count].sort((a, b) => b[1].length - a[1].length).slice(0, 4).map(([mistake, all]) => {
    const bankOf = (x) => questions(topic.id).find((q) => q.id === x.qid && answerText(q) === x.right), a = all.find(bankOf), q = a && bankOf(a);
    return { mistake, n: all.length, q, given: q && (/^-?[\d.]+(?:π|°)?(?: [a-z]+[²³]?)?$/.test(a.given) || optionsOf(q)?.includes(a.given)) ? a.given : '' };
  });
  return { total: rows.length, wrong: rows.filter((a) => !a.ok).length, others, cases };
}

/** For the AI. When the reason is not known, it does not even get the wrong number, so it cannot guess where it comes from. */
function classNotes(topic) {
  const { total, wrong, others, cases } = classOf(topic), rest = `\nOther topics of the class: ${others || 'no answers yet'}.`;
  if (!total) return `Mistakes of the class in this topic: there are no answers yet.${rest}`;
  if (!wrong) return `Mistakes of the class in this topic: no mistakes, all ${total} answers are correct.${rest}`;
  return `Mistakes of the class in this topic: ${answersOf(total)}, ${wrong} wrong.\n${cases.map(({ mistake, n, q }) => `- ${mistake ? `"${mistake}"` : 'THE REASON IS NOT KNOWN'}, ${times(n)}.${q ? ` Question: ${questionText(q)} Right solution: ${workOf(q)}. Right answer: ${answerText(q)}.` : ''}${mistake ? ` Idea for class: ${activityFor(mistake)}` : ''}`).join('\n')}${cases.every((c) => !c.mistake) ? '\nNo reason is known here. Asked about mistakes, write [[mistakes]] and then only this: One answer does not show the reason. Ask the students to write every step. Asked for an activity, write only the two marks [[mistakes]] and [[compare]].' : ''}${rest}`;
}

/** The same for the teacher, with the wrong answers. */
function classText(topic) {
  const { total, wrong, others, cases } = classOf(topic), rest = others ? `\n\nOther topics: ${others}.` : '';
  if (!total) return `**${topic.name}:** there are no answers in this topic yet.${rest}`;
  if (!wrong) return `**${topic.name}:** ${answersOf(total)}, all correct.${rest}`;
  return `**${topic.name}:** ${answersOf(total)}, ${wrong} wrong.\n\n${cases.map(({ mistake, n, q, given }) => `**${mistake || 'Reason not known'}**, ${times(n)}${q ? `\nQuestion: ${questionText(q)}${given ? `\nWrong answer: ${given}` : ''}\nRight solution: ${workOf(q)}` : ''}`).join('\n\n')}${rest}`;
}

/** A ready activity for a wrong answer without a known reason. */
function compareText(topic) {
  const c = classOf(topic).cases.find((x) => x.q), next = c && makeQuestion(topic.id, c.q.kind);
  return `**Activity, 10 minutes**\n\n1. **Solve (3 min).** Pairs solve ${c ? 'this question' : 'the question'} on paper, one line for each step.\n2. **Compare (3 min).** Write the wrong answer next to the right solution. The pairs look for a calculation that gives the wrong number. If nobody finds it, that is fine: it can be a slip.\n3. **Say it (2 min).** Each pair names the formula and says what every letter means.${next ? `\n4. **Check (2 min).** Everyone solves a new question: ${questionText(next)}\n   **Answer: ${answerText(next)}**` : ''}`;
}

const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(([, x]) => x);
/** Four different options for a question: the right answer and the typical mistakes. */
export function optionsFor(q) {
  const k = kindOf(q), n = answerOf(q), right = answerText(q), v = k.norm ? k.norm(q.v) : q.v;
  const spare = [2 * n, n / 2, 3 * n, n + 2, n - 2, 1.5 * n, n + 5, n + 10].filter((x) => x > 0 && (!Number.isInteger(n) || Number.isInteger(x)));
  const wrong = [...new Set([...shuffle(Object.values(k.wrong(v)).map((w) => w[0]).filter((x) => x > 0)), ...spare].map((x) => answerText(q, x)))].filter((x) => x !== right).slice(0, 3);
  return shuffle([right, ...wrong]);
}

/** Puts questions, tests and the mistakes of the class in the place of the marks of the AI. → { text, used } */
export function fill(text, topic, fresh) {
  const used = [], asked = new Map();
  // A question is not repeated. When the list is empty, the site makes a new one, so no mark leaves a hole.
  const take = (n) => {
    const free = (q) => q && !used.some((x) => questionText(x) === questionText(q));
    const q = [fresh[n - 1], ...fresh].find(free) || checkedQuestions(topic).find(free) || fresh[n - 1] || fresh[0];
    if (q && !used.includes(q)) used.push(q);
    return q;
  };
  // [[q:2]] after [[ask:2]] is the solution of the same question
  const takeFor = (what) => (n) => { const q = (what === 'q' && asked.get(n)) || take(n); if (what === 'ask') asked.set(n, q); else asked.delete(n); return q; };
  const out = text.replace(/\[\[\s*(q|ask|test|mistakes|compare)\s*(?::\s*([\d\s,;]+))?\s*\]\]/gi, (_, kind, raw, at) => {
    const what = kind.toLowerCase(), numbers = ((raw || '').match(/\d+/g) || []).map(Number);
    if (what === 'mistakes') return classText(topic);
    if (what === 'compare') return `\n\n${compareText(topic)}\n\n`;
    const before = text.slice(text.lastIndexOf('\n', at) + 1, at), after = text.slice(at + _.length).split('\n')[0];
    if (what === 'test') {
      const all = (numbers.length ? numbers : [1, 2, 3, 4]).slice(0, fresh.length).map(take).filter(Boolean), key = [];
      return (before.trim() ? '\n\n' : '') + all.map((q, i) => { const o = optionsFor(q); key.push(`${i + 1} – ${'ABCD'[o.indexOf(answerText(q))]}`); return `${i + 1}. ${questionText(q)}\n${o.map((x, n) => `   ${'ABCD'[n]}) ${x}`).join('\n')}`; }).join('\n\n') + `\n\n**Answers:** ${key.join(', ')}${after.trim() ? '\n\n' : ''}`;
    }
    // inside a sentence only the text of the question fits
    if (/[^\s*]/.test(after) || !/^\s*(?:\d+[.)]|[-*•])?\s*(?:\*\*[^*]+\*\*:?)?\s*$/.test(before)) return (numbers.length ? numbers : [0]).map(takeFor(what)).filter(Boolean).map((q) => `"${questionText(q)}"`).join(', ');
    return (numbers.length ? numbers : [0]).map(takeFor(what)).filter(Boolean).map((q) => (what === 'ask' ? questionText(q) : `${questionText(q)}\n   Solution: ${workOf(q)}\n   **Answer: ${answerText(q)}**`)).join('\n\n');
  });
  return { text: out.replace(/^[ \t]*(?:\d+[.)]|[-*•]|[).,;]+)[ \t]*$/gm, '').replace(/\n{3,}/g, '\n\n').trim(), used };
}

export function notesFor(topic, fresh) {
  const type = modelOf(fresh[0]).type;
  return [
    `Topic: ${topic.name}. ${topic.intro}`,
    `Formulas: ${formulas(topic)}`,
    `Terms: ${topic.terms.map(([w, s]) => `${w}: ${s}`).join(' ')}`,
    OBJECTS[type] ? `Real objects of this shape: ${OBJECTS[type]}` : '',
    `Checked questions, use them with marks:\n${fresh.map((q, i) => `${i + 1}) ${questionText(q)} Solution: ${workOf(q)}. Answer: ${answerText(q)}.`).join('\n')}`,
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
