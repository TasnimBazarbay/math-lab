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

/** Answers of one student → [{ topic, name, n, p, mistake }], the weakest topic first. Only topics with three answers or more. */
export function topicsOf(answers) {
  const all = Object.create(null); // a topic or a mistake can have any name, also "constructor"
  [...answers].sort((a, b) => a.at - b.at).forEach((a) => { (all[a.topic] ||= { topic: a.topic, name: a.topicName || '', oks: [], count: Object.create(null) }).oks.push(Boolean(a.ok)); if (!a.ok && a.mistake) all[a.topic].count[a.mistake] = (all[a.topic].count[a.mistake] || 0) + 1; });
  return Object.values(all).filter((t) => t.oks.length >= 3).map((t) => ({ topic: t.topic, name: t.name, n: t.oks.length, p: chance(t.oks), mistake: Object.entries(t.count).sort((a, b) => b[1] - a[1])[0] || null })).sort((a, b) => a.p - b.p);
}
