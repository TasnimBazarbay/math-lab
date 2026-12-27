// The short moments of a lesson and the words of the voice. No page is needed here, so tools/voice/texts.mjs can read them too.
import { lengthOf } from '../../../../assets/voice.js';
import { spokenText } from '../../../../assets/spoken.js';

const strip = (s) => String(s).replace(/<[^>]+>/g, '');
const firstSentence = (s) => { const t = strip(s); const m = t.match(/^(.+?[.!?])(\s|$)/); return m ? m[1] : t; };
/** Text with $…$ maths in words, the same way as in all lessons of the site. */
export const speakable = (s) => spokenText(strip(s));

export function lessonMoments(L) {
  const M = [{ title: 'What we study', say: firstSentence(L.intro) }];
  L.defs.slice(0, 2).forEach(([t, d]) => M.push({ title: t, say: firstSentence(d) }));
  L.theorems.slice(0, 2).forEach((t) => M.push({ title: t.name, say: firstSentence(t.statement) }));
  if (L.formulas[0]) M.push({ title: L.formulas[0][0], say: 'The main formula of the topic.', math: L.formulas[0][1] });
  return M.map((m, i) => ({ ...m, id: `${L.id}-${i + 1}`, sec: lengthOf(textOf(m)) ? +(lengthOf(textOf(m)) + 1.2).toFixed(1) : Math.max(6, Math.min(16, Math.round(speakable(m.say).split(' ').length * 0.45 + 3))) }));
}

/** The words of the voice for one moment. */
export const textOf = (m) => speakable(`${m.title}. ${m.say}`);
