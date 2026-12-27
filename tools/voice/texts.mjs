// All texts that the button "Voice" reads: node tools/voice/texts.mjs > texts.json
// `text` goes to the voice of a device. `read` is for the recording: a letter that is a name is written as {A}, so "a" is not an article.
import fs from 'node:fs';
import { spoken, spokenText } from '../../assets/spoken.js';
import { nameOf } from '../../assets/voice.js';

const root = new URL('../../', import.meta.url), out = new Map();
const names = (s) => s.replace(/(?<![\w'{])([A-Za-z])(?![\w'}])/g, (_, c) => `{${c.toUpperCase()}}`);
/** Plain words: "a" is an article, but not in "line a", "a, b and c" or "a equals 3". */
const plain = (s) => s
  .replace(/\b(?:d[xyt]|bc|ac|ab|rl)\b/g, (w) => names(w.split('').join(' ')))
  .replace(/\b[A-Z]{2,5}\b/g, (w) => (/^(AR|OK|PDF)$/.test(w) ? w : w.split('').join(' ')))
  .replace(/(?<![\w'])a(?=\s*(?:[,.;:?!)]|$)| (?:and|or) [a-z]\b| (?:is|are|equals|plus|minus|times|squared|does|goes|lies|by|and|in|to|with)\b)/g, '{A}')
  .replace(/((?:lines?|vectors?|one half) )a(?![\w'}])/g, '$1{A}')
  .replace(/(?<=[\w,}] )A(?![\w'}])/g, '{A}')
  .replace(/(?<![\w'{])A(?=(?: [A-Z{])|[,.;:?!)(]| (?:and|is|to|with|lies|on|in)\b)/g, '{A}')
  .replace(/(?<![\w'{])([B-HJ-Zb-z])(?![\w'}])/g, (_, c) => `{${c.toUpperCase()}}`);
const marked = (say) => String(say).split(/(\$[^$]+\$)/).map((x) => (x[0] === '$' && x.length > 1 ? names(spokenText(x)) : plain(spokenText(x)))).join(' ');

function add(from, text, read) { out.set(nameOf(text), { name: nameOf(text), from, text, read: read.replace(/\s+/g, ' ').replace(/\b(vectors?) vector\b/g, '$1').replace(/ ([.,!?;:])/g, '$1').trim() }); }
const step = (from, s, solids) => add(from, spokenText(s.say) + (s.math ? ` ${spoken(s.math, solids)}.` : ''), marked(s.say) + (s.math ? ` ${names(spoken(s.math, solids))}.` : ''));

for (const file of ['polyhedra', 'round', 'volumes']) {
  for (const t of Object.values(await import(new URL(`solids/topic-${file}.js`, root))).flat()) for (const s of t?.shorts || []) s.steps.forEach((x) => step(`solids/${t.id}`, x, true));
}
for (const dir of fs.readdirSync(new URL('sections/', root))) {
  const file = new URL(`sections/${dir}/section.json`, root);
  if (dir[0] === '_' || !fs.existsSync(file)) continue;
  for (const t of JSON.parse(fs.readFileSync(file, 'utf8')).topics) for (const s of t.stories || []) s.steps.forEach((x) => step(`${dir}/${t.id}`, x, false));
}
// The short 3D lessons of the vectors section.
const { ALL_LESSONS } = await import(new URL('sections/vectors/lab/js/content.js', root)), { lessonMoments, speakable } = await import(new URL('sections/vectors/lab/js/moments.js', root));
for (const l of ALL_LESSONS) for (const m of lessonMoments(l)) {
  const say = `${m.title}. ${m.say}`;
  add(`vectors/lab/${l.id}`, speakable(say), marked(say.replace(/<[^>]+>/g, '')));
}
console.log(JSON.stringify([...out.values()], null, 1));
