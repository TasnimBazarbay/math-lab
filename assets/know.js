// How likely it is that a student knows a topic. Bayesian Knowledge Tracing (Corbett and Anderson, 1994) counts it in the browser from the answers.
// It is a hint for the teacher, not a mark.
/** Below this the student probably does not know the topic yet. */
export const WEAK = 0.6;
const START = 0.3, LEARN = 0.12, SLIP = 0.1, GUESS = 0.2;

/** `oks`: true or false for every answer, the oldest first. → a number from 0 to 1 */
export function chance(oks) {
  return oks.reduce((p, ok) => {
    const seen = ok ? (p * (1 - SLIP)) / (p * (1 - SLIP) + (1 - p) * GUESS) : (p * SLIP) / (p * SLIP + (1 - p) * (1 - GUESS));
    return seen + (1 - seen) * LEARN;
  }, START);
}

/** A mistake with a name. "Chose: …" and "Other mistake" do not tell the teacher anything. */
const named = (m) => Boolean(m) && !/^(Chose: |Other mistake$|Wrong)/.test(m);
/** The common mistakes of a group in one topic. `people`: the answers of every student. → [[mistake, number of students]], at most three */
export function mistakesOf(people, topic) {
  const count = new Map();
  people.forEach((answers) => new Set(answers.filter((a) => a.topic === topic && !a.ok && named(a.mistake)).map((a) => a.mistake)).forEach((m) => count.set(m, (count.get(m) || 0) + 1)));
  return [...count].sort((a, b) => b[1] - a[1]).slice(0, 3);
}

/** Answers of one student → [{ topic, name, n, p, mistake }], the weakest topic first. Only topics with three answers or more. */
export function topicsOf(answers) {
  const all = Object.create(null); // a topic or a mistake can have any name, also "constructor"
  [...answers].sort((a, b) => a.at - b.at).forEach((a) => { (all[a.topic] ||= { topic: a.topic, name: a.topicName || '', oks: [], count: Object.create(null) }).oks.push(Boolean(a.ok)); if (!a.ok && named(a.mistake)) all[a.topic].count[a.mistake] = (all[a.topic].count[a.mistake] || 0) + 1; });
  return Object.values(all).filter((t) => t.oks.length >= 3).map((t) => ({ topic: t.topic, name: t.name, n: t.oks.length, p: chance(t.oks), mistake: Object.entries(t.count).sort((a, b) => b[1] - a[1])[0] || null })).sort((a, b) => a.p - b.p);
}
