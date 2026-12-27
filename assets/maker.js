// "What lesson do you want?": puts a live lesson together from a few words of the teacher.
// This is not a neural network. It looks for known words and follows the rules below, so it is free, works at once and sends nothing anywhere.
import { makeQuestion, questionText } from '../solids/questions.js';
import { allGroups } from '../solids/topics.js';
import { bankOf, newStep } from './plans.js';

const ORDER = ['cloud', 'explain', 'draw', 'question', 'vibe', 'text', 'game', 'poll'];
const NAME = { cloud: 'a word cloud', explain: 'an explanation', draw: 'a drawing', vibe: 'vibe coding', question: 'questions', text: 'a written answer', game: 'a team game', poll: 'a poll' };
const WORDS = {
  cloud: /word ?clouds?/, explain: /explanations?|explain(?:ing)?(?! in (?:their|your) own words)|theory|animations?|(?:short )?lecture/, vibe: /vibe[- ]?cod(?:ing|e)|vibe|coding|3d figures?/, draw: /draw(?:ings?)?|sketch(?:es|ing)?|whiteboard/,
  question: /questions?|problems?|exercises?|examples?|tasks?/, text: /written answers?|(?:in|with) (?:their|your) own words|writing|write/, game: /games?|compet\w+|teams?/, poll: /polls?|votes?|voting|feedback|reflection/
};
const KINDS = [
  ['new', /\bnew\b|introduc\w+|first lesson|first time|start(?:ing)? the topic/, 'New topic'], ['check', /\bcheck\b|\btest\b|quiz|exam|assess\w*|control work/, 'Check'], ['revision', /revis\w+|review\w*|repeat\w*|recap|remember|refresh/, 'Revision'],
  ['practice', /practi[cs]\w*|solv\w+|training|train\b|exercises/, 'More practice'], ['fun', /\bfun\b|funny|play\w*|interesting|not boring|relax\w*|easy lesson/, 'Fun lesson']
];
/** What a lesson of this kind starts with, and what is added while there is time. */
const START = { usual: ['cloud', 'explain', 'question', 'poll'], new: ['cloud', 'explain', 'draw', 'question', 'poll'], revision: ['question', 'question', 'explain', 'game'], check: ['question', 'question', 'question', 'text'], practice: ['explain', 'question', 'question', 'question'], fun: ['cloud', 'game', 'question', 'poll'] };
const MORE = { usual: ['question', 'draw', 'text', 'game', 'question'], new: ['question', 'text', 'explain', 'question', 'game'], revision: ['question', 'poll', 'question', 'draw', 'text', 'cloud'], check: ['question', 'question', 'question', 'poll'], practice: ['question', 'draw', 'question', 'game', 'question', 'poll'], fun: ['draw', 'question', 'explain', 'text', 'question'] };
const DROP = ['text', 'cloud', 'draw', 'poll', 'question', 'explain', 'game', 'vibe'];

const COST = { cloud: 3, explain: 6, draw: 5, vibe: 15, question: 3, text: 4, poll: 2 };
const costOf = (s) => (s.kind === 'game' ? s.minutes + 2 : COST[s.kind]);
/** About how many minutes the lesson takes in the class. */
export const minutesOf = (plan) => plan.reduce((sum, s) => sum + costOf(s), 0);

const NUMBER = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const N = '(\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)';
const num = (x) => NUMBER[x] || +x;
const flat = (s) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/s\b/g, '').replace(/\s+/g, ' ').trim(), flatWords = (s) => flat(s).split(' ');

/** The words of the teacher → { minutes, kind, only, with, without, count, teams, game, weak, edit, topic } */
export function read(raw, current) {
  let text = ` ${raw.toLowerCase().replace(/[’`]/g, "'").replace(/(\d),(\d)/g, '$1.$2').replace(/\s+/g, ' ')} `;
  const ask = { with: [], without: [], unused: [] }, take = (re) => { const m = re.exec(text); if (m) text = text.replace(m[0], ' '); return m; };
  // another topic, named in full. It is cut out: "Definition of a limit" is not a wish
  const said = ` ${flat(text)} `;
  const named = allGroups().flatMap(([, all]) => all).filter((t) => (!t.section || t.data?.ready !== false) && said.includes(` ${flat(t.name)} `)).sort((a, b) => b.name.length - a.name.length)[0];
  if (named && named.id !== current?.id) ask.topic = named;
  const old = take(/\b(?:check(?:ing)? (?:the )?|discuss )?home ?works?(?: check\w*)?\b/); // homework lives in Tasks, a lesson has no step for it
  if (old) ask.unused.push(old[0].trim());
  // time: first the time of the game, then the time of the lesson
  let m = take(new RegExp(`(\\d{1,2})[ -]?min\\w*[ -](?:team )?game`)) || take(/game (?:for|of) (\d{1,2}) ?min\w*/);
  if (m) { ask.game = +m[1]; ask.with.push('game'); }
  if ((m = take(/\b(\d(?:\.\d)?|an|one|two) ?(?:hours?|h)\b(?: and a half| (?:and )?(\d{1,2}) ?(?:min\w*)?)?/)) && !/half an hour/.test(raw.toLowerCase())) ask.minutes = (m[1] === 'an' ? 1 : num(m[1])) * 60 + (/and a half/.test(m[0]) ? 30 : +m[2] || 0);
  else if (m || take(/half an hour|half[- ]hour/)) { ask.minutes = 30; take(/\bhalf\b/); }
  else if ((m = take(/\b(\d{1,3})[ -]?(?:min\w*|m)\b/)) || (m = /^ (\d{2,3}) $/.exec(text))) ask.minutes = +m[1];
  if (ask.minutes) ask.minutes = Math.max(5, Math.min(120, Math.round(ask.minutes)));
  if (/^ ?(?:please )?(?:add|put in|give me)\b/.test(text)) ask.edit = 'add';
  if (/^ ?(?:please )?(?:remove|delete|cut|take out|drop)\b/.test(text)) ask.edit = 'remove';
  if (/\bshorter\b|less time/.test(text)) ask.edit = 'shorter';
  if (/\blonger\b|more time/.test(text)) ask.edit = 'longer';
  if (/\bmake it\b|\bchange\b|\binstead\b/.test(text) && ask.minutes) ask.edit ||= 'time';
  if (!ask.minutes && !ask.edit && /\b(?:short|quick|small)\b/.test(text)) ask.minutes = 15;
  if (!ask.minutes && !ask.edit && /\b(?:long|big) lesson/.test(text)) ask.minutes = 60;
  if ((m = take(new RegExp(`\\b${N} teams?\\b`)))) { ask.teams = Math.max(2, Math.min(4, num(m[1]))); ask.with.push('game'); }
  if ((m = new RegExp(`\\b(${N.slice(1, -1)}|a) (?:\\w+ )?(?:questions?|problems?|exercises?|examples?|tasks?)\\b`).exec(text))) ask.count = Math.max(1, Math.min(12, num(m[1])));
  ask.weak = /mistakes?|weak|wrong|difficult|\bhard\b|errors?|problems? (?:they|my|the students?) (?:have|had)/.test(text);
  ask.kind = (KINDS.find(([, re]) => { const k = re.exec(text); return k && !no(text, k.index); }) || (ask.weak ? ['revision'] : ['']))[0];
  for (const [kind, re] of Object.entries(WORDS)) {
    const all = [...text.matchAll(new RegExp(`\\b(?:${re.source})\\b`, 'g'))];
    if (!all.length) continue;
    (all.some((x) => no(text, x.index)) ? ask.without : ask.with).push(kind);
  }
  ask.with = [...new Set(ask.with)].filter((k) => !ask.without.includes(k));
  if (ask.with.length && (/\bonly\b|\bjust\b/.test(text) || (ask.with.length > 1 && !ask.minutes && !ask.kind && !ask.edit && !ask.teams))) ask.only = true; // "a poll and 5 questions" is the whole lesson
  // the words that changed nothing
  let rest = text;
  for (const re of [...KINDS.map(([, x]) => x), ...Object.values(WORDS)]) rest = rest.replace(new RegExp(re.source, 'g'), ' ');
  const topicWords = flat(`${(ask.topic || current)?.name || ''} ${(ask.topic || current)?.part || ''}`).split(' ');
  ask.unused.push(...new Set((rest.match(/[a-z']{3,}/g) || []).filter((w) => !KNOWN.has(w) && !topicWords.includes(flat(w)))));
  ask.said = said;
  return ask;
}
/** Words that need no answer. */
const KNOWN = new Set(('the and for with without but then not that this they them their your our you can want need make made give please would like lesson lessons class classes group groups student students topic topics about minutes minute min hour hours half more less very much many some all one two three four five six seven eight nine ten only just also than have has had are was will should could let lets may from into after before first last next again today tomorrow now step steps plan add remove delete cut take out drop put skip don\'t dont except never short shorter long longer quick small big change instead time total mistakes mistake weak wrong difficult hard error errors who what when where how which there here i\'d i\'m it\'s end start finish beginning own words in own part parts good nice i\'ll something few several simple explain prepare create help').split(' '));
/** "without a game or a poll": the word before stands in the same part of the sentence. */
const no = (text, at) => /\b(?:no|not|without|skip|don'?t|except|never)\b(?:(?!\b(?:but|with|and then)\b)[^,.;!?])*$/.test(text.slice(0, at));

/**
 * @param old the plan on the page: "add a game" changes it, other words make a new one
 * @param weak ids of questions that students of the group have wrong, the most frequent first
 * → { plan, topic, notes: [what was understood], say }
 */
export function makeLesson(raw, topic, { old = [], weak = [] } = {}) {
  const ask = read(raw, topic), notes = [], edit = old.length && !ask.topic && !ask.kind ? ask.edit : '';
  if (ask.topic) { topic = ask.topic; weak = []; notes.push(`Topic changed to ${topic.name}`); }
  const kind = ask.kind || 'usual', canPlay = bankOf(topic).length || topic.canMake || !topic.section, banned = (k) => ask.without.includes(k) || (k === 'game' && !canPlay) || (ask.only && !ask.with.includes(k));
  let plan = edit ? structuredClone(old) : [];
  const used = new Set(plan.filter((s) => s.question).map((s) => questionText(s.question))), left = bankOf(topic).filter((q) => !used.has(questionText(q)));
  if (ask.weak || kind === 'revision') left.sort((a, b) => (weak.indexOf(b.id) >= 0) - (weak.indexOf(a.id) >= 0) || weak.indexOf(a.id) - weak.indexOf(b.id));
  let hard = 0, shorts = plan.filter((s) => s.kind === 'explain').length;

  /** The animation whose name the teacher has said, for example "volume". */
  function bestShort() {
    const own = flatWords(topic.name), points = topic.shorts.map((x) => flatWords(x.title).filter((w) => w.length > 3 && !own.includes(w) && ask.said.includes(` ${w} `)).length), top = Math.max(0, ...points);
    return top ? points.indexOf(top) : 0;
  }
  function make(k) {
    if (k === 'question') {
      let q = left.shift();
      for (let i = 0; !q && i < 40 && (!topic.section || topic.canMake); i++) { const x = makeQuestion(topic.id); if (!used.has(questionText(x))) q = x; }
      if (!q) return null;
      used.add(questionText(q)); if (weak.includes(q.id)) hard++;
      return { kind: k, question: q };
    }
    const s = newStep(topic, k);
    if (k === 'explain' && !shorts) { const best = bestShort(); if (best > 0) { s.text = topic.shorts[best].title; s.short = topic.shorts[best].id; s.lines = []; delete s.math; } }
    if (k === 'explain' && shorts) { const next = topic.shorts[shorts]; if (!next) return null; s.text = next.title; s.short = next.id; s.lines = []; delete s.math; }
    if (k === 'explain') shorts++;
    if (k === 'game') Object.assign(s, { teams: ask.teams || s.teams, minutes: [3, 5, 8, 10, 15].find((x) => x >= (ask.game || 5)) || 15 });
    return s;
  }
  const has = (k) => plan.filter((s) => s.kind === k).length;
  const add = (k) => { if (banned(k) || plan.length >= 16 || (k === 'question' && has(k) >= 10) || (has(k) && !['question', 'explain'].includes(k))) return false; const s = make(k); if (s) plan.push(s); return Boolean(s); };
  const stay = (s) => ask.with.includes(s.kind) && (s.kind !== 'question' || ask.count) && !(edit && ask.edit !== 'add');
  const shorten = (to) => {
    const game = plan.find((s) => s.kind === 'game');
    while (minutesOf(plan) > to + 1 && plan.length > 1) {
      if (game && !ask.game && plan.includes(game) && game.minutes > 3) { game.minutes = game.minutes > 5 ? 5 : 3; continue; }
      const k = DROP.find((x) => plan.some((s) => s.kind === x && !stay(s)) && (x !== 'question' || has(x) > 1 || plan.every((s) => s.kind === x || stay(s)))) || DROP.find((x) => has(x));
      plan.splice(plan.findLastIndex((s) => s.kind === k), 1);
    }
  };
  const lengthen = (to) => {
    const more = MORE[kind].filter((k) => k !== 'question' || !ask.count);
    for (let i = 0, idle = 0; minutesOf(plan) < to - 2 && idle < more.length; i++) { const k = more[i % more.length]; if (minutesOf(plan) + (k === 'game' ? 7 : COST[k]) <= to + 1 && add(k)) idle = 0; else idle++; }
    if (!ask.count) while (minutesOf(plan) < to - 2 && add('question'));
    const game = plan.find((s) => s.kind === 'game');
    if (game && !ask.game) for (const n of [8, 10, 15]) if (n > game.minutes && minutesOf(plan) - game.minutes + n <= to) game.minutes = n;
  };

  let failed = '';
  if (edit === 'add') {
    const what = ask.with.length ? ask.with : ['question'];
    what.forEach((k) => { for (let i = 0; i < (k === 'question' ? ask.count || 1 : 1); i++) if (!add(k)) { failed = has(k) ? `The lesson already has ${NAME[k]}.` : `This topic has nothing for ${NAME[k]}.`; break; } });
  } else if (edit === 'remove') {
    let n = ask.count || 99;
    const before = plan.length;
    plan = plan.filter((s) => !(ask.with.includes(s.kind) && (s.kind !== 'question' || n-- > 0)));
    if (!plan.length) { plan = structuredClone(old); failed = 'A lesson needs one step or more, so nothing was removed.'; } else if (before === plan.length) failed = 'There is no such step in the lesson.';
  } else if (edit) {
    const was = minutesOf(plan), to = ask.minutes || (edit === 'shorter' ? Math.max(5, was - 10) : was + 10);
    if (to < was) shorten(to); else lengthen(to);
  } else {
    const to = ask.minutes || 40, first = ask.only ? ask.with.filter((k) => k !== 'question' || !ask.count) : [...START[kind].filter((k) => k !== 'question' || !ask.count), ...ask.with.filter((k) => k !== 'question')];
    first.forEach(add);
    if (ask.count && !ask.without.includes('question')) for (let i = 0; i < ask.count; i++) if (!make2()) break;
    if (!ask.only || !ask.count || ask.with.length > 1) lengthen(to);
    if (minutesOf(plan) > to + 1 && !(ask.only && !ask.minutes)) shorten(to);
    if (!plan.length) add(ask.without.includes('question') ? 'explain' : 'question');
  }
  function make2() { const s = plan.length < 16 && make('question'); if (s) plan.push(s); return s; }
  if (!edit || edit === 'add' || edit === 'longer' || edit === 'time') plan = plan.map((s, i) => [s, i]).sort((a, b) => ORDER.indexOf(a[0].kind) - ORDER.indexOf(b[0].kind) || a[1] - b[1]).map(([s]) => s);

  if (ask.minutes) notes.push(`${ask.minutes} minutes`);
  if (ask.kind) notes.push(KINDS.find(([k]) => k === ask.kind)[2]);
  if (!edit) { ask.with.filter((k) => k !== 'question' && has(k)).forEach((k) => notes.push(`With ${NAME[k]}`)); if (ask.count) notes.push(`${has('question')} ${has('question') === 1 ? 'question' : 'questions'}`); }
  ask.without.forEach((k) => notes.push(`Without ${NAME[k]}`));
  if (hard) notes.push(`${hard} ${hard === 1 ? 'question' : 'questions'} that your students had wrong`);
  const about = `${plan.length} ${plan.length === 1 ? 'step' : 'steps'}, about ${minutesOf(plan)} minutes`, known = ask.minutes || ask.kind || ask.with.length || ask.without.length || ask.topic || ask.edit;
  let say = failed || (edit ? `Done. Now the lesson has ${about}.` : known ? `The lesson is ready: ${about}.` : `I did not find the time or the kind of the lesson in your words, so this is a usual lesson: ${about}.`);
  if (!failed && ask.weak && !hard) say += ' Nobody in this group has wrong answers in this topic yet, so these are usual questions.';
  if (!failed && !edit && ask.count > has('question')) say += ` There is place for ${has('question')} of ${ask.count} questions in this time.`;
  if (!failed && !edit && ask.minutes && !ask.only && minutesOf(plan) < ask.minutes - 5) say += ` This topic has no more good steps for ${ask.minutes} minutes, so leave the rest for talking and homework.`;
  return { plan, topic, notes, say, unused: ask.unused.filter((w) => !plan.some((x) => x.kind === 'explain' && flatWords(x.text).includes(flat(w)))).slice(0, 5), ok: !failed };
}
