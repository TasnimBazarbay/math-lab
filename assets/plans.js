// A ready live lesson for every topic. The teacher can change, move and remove the steps before the start.
import { boardOf } from '../solids/topics.js';
import { tasksFor } from './vibe-examples.js';
import { isFind, makeQuestion, questions, questionText } from '../solids/questions.js';

/** `$…$` for a formula of a section, plain text for Solids. */
const formulasOf = (topic) => (topic.section ? (topic.data.formulas || []).map((f) => ({ name: f.name, math: `$${f.tex}$` })) : topic.formulas.map(([name, math]) => ({ name, math })));

/** Different questions for the game. When the topic has too few, new numbers are added. */
export function gameQuestions(topic, count) {
  const own = questions(topic.id).filter((q) => q.on).sort(() => Math.random() - 0.5).slice(0, count), seen = new Set(own.map(questionText));
  for (let i = 0; own.length < count && i < 60 && (!topic.section || topic.canMake); i++) { const q = makeQuestion(topic.id); if (!seen.has(questionText(q))) { seen.add(questionText(q)); own.push(q); } }
  return own;
}
export const bankOf = (topic) => questions(topic.id).filter((q) => q.on);

/** A new step of one kind with a text that already works. */
export function newStep(topic, kind) {
  const formulas = formulasOf(topic), first = formulas[0], [task, bg] = boardOf(topic), qs = bankOf(topic);
  if (kind === 'explain') { const s = topic.shorts[0]; return { kind, text: s?.title || topic.name, ...(s && { short: s.id }), ...(first && { math: first.math }), lines: [topic.section ? topic.data.intro || topic.name : topic.intro] }; }
  if (kind === 'draw') return { kind, text: task, bg };
  if (kind === 'vibe') return { kind, text: tasksFor(topic.id)[0] };
  if (kind === 'question') return { kind, question: qs.find((q) => !isFind(q)) || qs[0] || makeQuestion(topic.id) };
  if (kind === 'poll') return { kind, text: 'How well do you understand this topic?', options: ['I can explain it to a friend', 'I can solve easy questions', 'I need one more example', 'I am lost'] };
  if (kind === 'cloud') return { kind, text: `What comes to your mind when you hear "${topic.name}"? Write up to three words.` };
  if (kind === 'text') return first ? { kind, text: `Explain in your own words: ${first.name}. When do we use this formula?`, math: first.math } : { kind, text: 'Write one thing that you learned today.' };
  return { kind, text: 'Team game', teams: 3, minutes: 5, count: 5 };
}
/** Warm-up, explanation, work alone, check, game and a last question about the lesson. */
export function planFor(topic) {
  const qs = bankOf(topic), two = [...qs.filter((q) => !isFind(q)).slice(0, 1), ...qs.filter(isFind).slice(0, 1)];
  if (two.length === 1 && qs[1]) two.push(qs.filter((q) => q !== two[0])[0]);
  return [newStep(topic, 'cloud'), newStep(topic, 'explain'), newStep(topic, 'draw'), ...two.map((question) => ({ kind: 'question', question })), newStep(topic, 'text'), ...(qs.length || topic.canMake || !topic.section ? [newStep(topic, 'game')] : []), newStep(topic, 'poll')];
}
