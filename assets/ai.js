// What the AI chat sends to our server (server/worker.js on Cloudflare): the talk and notes about the topic and the class.
// Notes never have names or emails of students.
import { AI_SERVER } from './config.js';
import { direct } from './direct.js';
import { list, token } from './store.js';
import { plain as words } from './ui.js';
import { answerOf, answerText, isFormulaQ, kindOf, makeQuestion, modelOf, optionsOf, questions, questionText, sizesOf, workOf } from '../solids/questions.js';
import { activityFor, hasActivity, readyStories, OBJECTS } from '../solids/stories.js';
import { allGroups, TOPICS } from '../solids/topics.js';
import { ALL, needs } from '../server/needs.js';

const SAY = {
  // midnight UTC is 5:00 in Kazakhstan
  limit: 'The free AI limit for today is used up. It starts again at 5:00 in the morning. Questions with answers, homework, tests and the mistakes of your class still work.',
  teacher: 'The AI answers only teachers. Sign out and sign in again.',
  long: 'The message is too long. Make it shorter.',
  off: 'The AI works only on the published website with a teacher account.'
};
export const why = (err) => SAY[err.code] || 'The AI does not answer now. Try again in a minute.';

/** Questions of the sections have formulas between dollar signs. The talk is ordinary text. */
export const said = (q) => words(questionText(q));
const right = (q, n) => words(answerText(q, n));
const solution = (q) => (kindOf(q).section ? kindOf(q).look(sizesOf(q), q).map((s) => words(s.say)).join(' ').replace(/\.$/, '') : workOf(q));
const plain = (tex) => tex.replace(/\^2/g, '²').replace(/\^3/g, '³');
const formulas = (t) => t.formulas.map(([name, f]) => `${name}: ${plain(f)}`).join('; ');

/** Fresh questions with a ready story. The site computes the answers, so the AI does not have to. */
export function checkedQuestions(topic) {
  const found = new Map();
  if (topic.section) {
    const own = questions(topic.id).filter((q) => !optionsOf(q) && !isFormulaQ(q)); // the questions that the pair wrote come after the new ones
    for (let i = 0; i < 24 && topic.canMake && found.size < 6; i++) { const q = makeQuestion(topic.id); if (!isFormulaQ(q)) found.set(said(q), q); }
    own.sort(() => Math.random() - 0.5).forEach((q) => { if (found.size < 8) found.set(said(q), q); });
    return [...found.values()];
  }
  const kinds = Object.keys(topic.kinds).filter((k) => !topic.kinds[k].options);
  for (let i = 0; i < 16 && found.size < 8; i++) {
    const q = makeQuestion(topic.id, kinds[i % kinds.length]), all = readyStories(topic.id, q.kind, said(q));
    if (i % 2 && all.length) q.story = all[Math.floor(Math.random() * all.length)].replace(/ Round to 2 decimal places\.$/, '');
    found.set(said(q), q);
  }
  return [...found.values()];
}

const times = (n) => `${n} ${n === 1 ? 'time' : 'times'}`, answersOf = (n) => `${n} ${n === 1 ? 'answer' : 'answers'}`;
let inClass = () => true;
/** `f(owner)` tells whether a student belongs to the group that the teacher has chosen. */
export const useClass = (f) => { inClass = f; };
/** The common mistakes in a topic. A question comes from our bank, not from the student. `mistake` is '' when the reason is not known. */
function classOf(topic) {
  const every = list('answers').filter((a) => inClass(a.owner)), rows = every.filter((a) => a.topic === topic.id), count = new Map();
  const others = allGroups().flatMap(([, all]) => all).filter((t) => t !== topic).map((t) => [t.name, every.filter((a) => a.topic === t.id)]).filter(([, all]) => all.length)
    .map(([name, all]) => `${name}: ${answersOf(all.length)}, ${all.filter((a) => !a.ok).length} wrong`).join('; ');
  rows.filter((a) => !a.ok).forEach((a) => { const m = topic.section ? (/^(Other mistake$|Wrong|Chose: |$)/.test(a.mistake || '') ? '' : words(a.mistake)) : hasActivity(a.mistake) ? a.mistake : ''; count.set(m, [...(count.get(m) || []), a]); });
  const cases = [...count].sort((a, b) => b[1].length - a[1].length).slice(0, 4).map(([mistake, all]) => {
    const bankOf = (x) => questions(topic.id).find((q) => q.id === x.qid && right(q) === words(x.right)), a = all.find(bankOf), q = a && bankOf(a);
    return { mistake, n: all.length, q, given: q && (/^-?[\d.,/]+(?:π|°|%)?(?: [a-z/]+[²³]?)?$/.test(a.given) || optionsOf(q)?.includes(a.given)) ? words(a.given) : '' };
  });
  return { total: rows.length, wrong: rows.filter((a) => !a.ok).length, others, cases };
}

/** What to do in class about a mistake. A section has a short advice next to every mistake. */
const ideaFor = (topic, mistake) => {
  if (!topic.section) return activityFor(mistake);
  const say = questions(topic.id).flatMap((q) => Object.values(kindOf(q).wrong(sizesOf(q), q))).find((w) => words(w[1]) === mistake)?.[2]?.[0].say;
  return `${say ? `Remind the class: ${words(say)} ` : ''}Write a wrong and a right solution on the board. The class finds the first line that is different.`;
};

/** For the AI. When the reason is not known, it does not even get the wrong number, so it cannot guess where it comes from. */
function classNotes(topic) {
  const { total, wrong, others, cases } = classOf(topic), rest = `\nOther topics of the class: ${others || 'no answers yet'}.`;
  if (!total) return `Mistakes of the class in this topic: there are no answers yet.${rest}`;
  if (!wrong) return `Mistakes of the class in this topic: no mistakes, all ${total} answers are correct.${rest}`;
  return `Mistakes of the class in this topic: ${answersOf(total)}, ${wrong} wrong.\n${cases.map(({ mistake, n, q }) => `- ${mistake ? `"${mistake}"` : 'THE REASON IS NOT KNOWN'}, ${times(n)}.${q ? ` Question: ${said(q)} Right solution: ${solution(q)}. Right answer: ${right(q)}.` : ''}${mistake ? ` Idea for class: ${ideaFor(topic, mistake)}` : ''}`).join('\n')}${cases.every((c) => !c.mistake) ? '\nNo reason is known here. Asked about mistakes, write [[mistakes]] and then only this: One answer does not show the reason. Ask the students to write every step. Asked for an activity, write only the two marks [[mistakes]] and [[compare]].' : ''}${rest}`;
}

/** The same for the teacher, with the wrong answers. */
function classText(topic) {
  const { total, wrong, others, cases } = classOf(topic), rest = others ? `\n\nOther topics: ${others}.` : '';
  if (!total) return `**${topic.name}:** there are no answers in this topic yet.${rest}`;
  if (!wrong) return `**${topic.name}:** ${answersOf(total)}, all correct.${rest}`;
  return `**${topic.name}:** ${answersOf(total)}, ${wrong} wrong.\n\n${cases.map(({ mistake, n, q, given }) => `**${mistake || 'Reason not known'}**, ${times(n)}${q ? `\nQuestion: ${said(q)}${given ? `\nWrong answer: ${given}` : ''}\nRight solution: ${solution(q)}` : ''}`).join('\n\n')}${rest}`;
}

/** A ready activity for a wrong answer without a known reason. */
function compareText(topic) {
  const c = classOf(topic).cases.find((x) => x.q), next = c && makeQuestion(topic.id, c.q.kind);
  return `**Activity, 10 minutes**\n\n1. **Solve (3 min).** Pairs solve ${c ? 'this question' : 'the question'} on paper, one line for each step.\n2. **Compare (3 min).** Write the wrong answer next to the right solution. The pairs look for a calculation that gives the wrong number. If nobody finds it, that is fine: it can be a slip.\n3. **Say it (2 min).** Each pair names the formula and says what every letter means.${next ? `\n4. **Check (2 min).** Everyone solves a new question: ${said(next)}\n   **Answer: ${right(next)}**` : ''}`;
}

const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(([, x]) => x);
/** Four different options for a question: the right answer and the typical mistakes. */
export function optionsFor(q) {
  const k = kindOf(q), n = answerOf(q), ok = right(q), v = k.norm ? k.norm(q.v) : q.v;
  if (optionsOf(q)) return shuffle(optionsOf(q).map((_, i) => right(q, i)));
  if (k.section) {
    const near = n > 0 && n < 1 ? [1 - n, n / 2, n + 0.1, n - 0.1, n + 0.05].filter((x) => x > 0 && x < 1) : [n + 1, n - 1, 2 * n, n + 2, -n, n - 2], own = Object.values(k.wrong(v, q)).map((w) => w[0]);
    return shuffle([ok, ...[...new Set([...shuffle(own), ...near.map((x) => +x.toFixed(4))].map((x) => right(q, x)))].filter((x) => x !== ok).slice(0, 3)]);
  }
  const spare = [2 * n, n / 2, 3 * n, n + 2, n - 2, 1.5 * n, n + 5, n + 10].filter((x) => x > 0 && (!Number.isInteger(n) || Number.isInteger(x)));
  const wrong = [...new Set([...shuffle(Object.values(k.wrong(v)).map((w) => w[0]).filter((x) => x > 0)), ...spare].map((x) => right(q, x)))].filter((x) => x !== ok).slice(0, 3);
  return shuffle([ok, ...wrong]);
}

/** Puts questions, tests and the mistakes of the class in the place of the marks of the AI. → { text, used } */
export function fill(text, topic, fresh) {
  const used = [], asked = new Map();
  // A question is not repeated. When the list is empty, the site makes a new one, so no mark leaves a hole.
  const take = (n) => {
    const free = (q) => q && !used.some((x) => said(x) === said(q));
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
    if (/[=≈]/.test(before)) return ''; // a mark after a calculation is a mistake: the solution there belongs to another question
    if (what === 'test') {
      const all = (numbers.length ? numbers : [1, 2, 3, 4]).slice(0, fresh.length).map(take).filter(Boolean), key = [];
      return (before.trim() ? '\n\n' : '') + all.map((q, i) => { const o = optionsFor(q); key.push(`${i + 1} – ${'ABCD'[o.indexOf(right(q))]}`); return `${i + 1}. ${said(q)}\n${o.map((x, n) => `   ${'ABCD'[n]}) ${x}`).join('\n')}`; }).join('\n\n') + `\n\n**Answers:** ${key.join(', ')}${after.trim() ? '\n\n' : ''}`;
    }
    // inside a sentence only the text of the question fits
    if (/[^\s*]/.test(after) || !/^\s*(?:\d+[.)]|[-*•])?\s*(?:\*\*[^*]+\*\*:?)?\s*$/.test(before)) return (numbers.length ? numbers : [0]).map(takeFor(what)).filter(Boolean).map((q) => `"${said(q)}"`).join(', ');
    return (numbers.length ? numbers : [0]).map(takeFor(what)).filter(Boolean).map((q) => (what === 'ask' ? said(q) : `${said(q)}\n   Solution: ${solution(q)}\n   **Answer: ${right(q)}**`)).join('\n\n');
  });
  return { text: out.replace(/^[ \t]*(?:\d+[.)]|[-*•]|[).,;]+)[ \t]*$/gm, '').replace(/\n{3,}/g, '\n\n').trim(), used };
}

/** Only the notes that these messages need. Without messages it is everything. */
export function notesFor(topic, fresh, messages) {
  const type = topic.section ? '' : modelOf(fresh[0]).type, need = messages ? needs(messages) : new Set(ALL), any = (...parts) => parts.some((p) => need.has(p));
  return [
    `Topic: ${topic.name}${topic.section ? ` (section "${topic.part}", not about solids)` : ''}. ${topic.intro}`,
    `Formulas: ${formulas(topic)}`,
    `Terms: ${topic.terms.map(([w, s]) => `${w}: ${s}`).join(' ')}`,
    OBJECTS[type] ? `Real objects of this shape: ${OBJECTS[type]}` : '',
    any('questions', 'class') && `Checked questions, use them with marks:\n${fresh.map((q, i) => `${i + 1}) ${said(q)} Solution: ${solution(q)}. Answer: ${right(q)}.`).join('\n')}`,
    any('class') && classNotes(topic),
    any('proofs', 'easier') && `Formulas of the other topics: ${(topic.section ? allGroups().find(([, all]) => all.includes(topic))[1] : TOPICS).filter((t) => t !== topic).map((t) => `${t.name}: ${formulas(t)}`).join(' | ')}`
  ].filter(Boolean).join('\n').slice(0, 9000);
}

const SEND = ['1. Press "Save to Questions" under the question. If there is no such button, open "Tasks", "Questions", press "Add question", choose the type "My own question" and write the text and the answer.\n2. Open "Lesson" and press "Question" in "Add a step". Choose the question and save the step.\n3. Press the button "Start with" and the name of the group. When you come to this step, everyone gets the question at once, and you see the answers live.',
  '1. Нажмите "Save to Questions" под задачей. Если такой кнопки нет, откройте "Tasks", "Questions", нажмите "Add question", выберите тип "My own question" и напишите текст и ответ.\n2. Откройте "Lesson" и нажмите "Question" в блоке "Add a step". Выберите задачу и сохраните шаг.\n3. Нажмите кнопку "Start with" с названием группы. Когда вы дойдёте до этого шага, все ученики сразу получат задачу, а вы увидите ответы.'];
/** The answer without the AI, with marks for fill(), or '' when the AI is needed. */
export function withoutAI(message, topic, after) {
  const d = direct(message, topic, after), ru = /[а-я]/i.test(message);
  if (!d) return '';
  if (d.kind === 'send') return SEND[ru ? 1 : 0];
  if (d.kind === 'test') return `[[test:${Array.from({ length: d.n }, (_, i) => i + 1)}]]`;
  if (d.kind === 'q' || d.kind === 'ask') return Array.from({ length: d.n }, (_, i) => (d.n > 1 ? `${i + 1}. [[${d.kind}:${i + 1}]]` : `[[${d.kind}:1]]`)).join('\n\n');
  const { cases } = classOf(topic), known = cases.find((c) => c.mistake);
  if (d.kind === 'activity') return cases.some((c) => c.q) && !known ? '[[mistakes]]\n[[compare]]' : '';
  if (!cases.length) return '[[mistakes]]';
  if (!known) return `[[mistakes]]\n\n${ru ? 'По одному ответу причину не видно. Попросите учеников записать каждый шаг.' : 'One answer does not show the reason. Ask the students to write every step.'}`;
  return ru ? '' : `[[mistakes]]\n\n**Idea for the lesson.** ${ideaFor(topic, known.mistake)}`;
}

/** The talk for the AI: the last answer is whole, the older ones are short, because every word is paid from the free limit. */
export function recent(talk) {
  const list = talk.slice(-7), last = list.findLastIndex((m) => m.role === 'assistant');
  const out = list.map((m, i) => ({ role: m.role, content: m.role === 'user' || i === last ? m.content.slice(0, 3000) : m.content.length > 700 ? `${m.content.slice(0, 700)} …` : m.content }));
  while (out[0].role !== 'user') out.shift();
  return out;
}

/** → { text, check? }. `check` has calculations that the server found wrong. `model` ('small' or 'big') is only for checking the models. */
export async function ask(messages, notes, model) {
  if (!AI_SERVER || !token) throw Object.assign(new Error('off'), { code: 'off' });
  const r = await fetch(AI_SERVER, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await token()}` }, body: JSON.stringify({ messages, notes, model }), signal: AbortSignal.timeout(90000) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.text) throw Object.assign(new Error(data.error || r.status), { code: data.error });
  return data;
}
