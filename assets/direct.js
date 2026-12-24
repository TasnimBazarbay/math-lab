// Requests the site can answer without the AI: questions, homework, a test, the mistakes of the class. They cost nothing and work at once.
// Only a message with nothing else in it is taken. One unknown word, and the message goes to the AI.

const NUMBERS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, один: 1, одну: 1, одно: 1, два: 2, две: 2, три: 3, четыре: 4, пять: 5, шесть: 6, семь: 7, восемь: 8, трех: 3, четырех: 4, пяти: 5, шести: 6, семи: 7, восьми: 8 };
const FILL = new Set(`please you i we need want me us my our the a an this these some few different write give make create prepare show for on of from with about in topic class students lesson practice today now and
  пожалуйста можешь мне нам нужен нужна нужны нужно напиши дай сделай составь создай придумай подготовь покажи для по на из с и о об эту этой этому теме тема темы моего моих класса учеников урока несколько разных разные`.split(/\s+/));
const RU_TOPIC = { prism: ['призм'], cuboid: ['параллелепипед'], pyramid: ['пирамид'], 'truncated-pyramid': ['усеченн', 'пирамид'], 'regular-polyhedra': ['правильн', 'многогранник'], cylinder: ['цилиндр'], cone: ['конус'], 'truncated-cone': ['усеченн', 'конус'], sphere: ['сфер'] };

/** Removes the name of the open topic. "Cones" in the topic "Truncated cone" is another topic, so all words of the name are needed. */
function withoutTopic(words, topic) {
  const name = topic.name.toLowerCase().split(' ').map((w) => (w.endsWith('s') ? w.slice(0, -1) : w)), is = (list, w) => list.find((n) => w === n || w === `${n}s`), ru = RU_TOPIC[topic.id] || [];
  for (const [list, same] of [[name, (w) => is(name, w)], [ru, (w) => ru.find((n) => w.startsWith(n) && w.length <= n.length + 4)]]) {
    if (list.length && list.every((n) => words.some((w) => same(w) === n))) return words.filter((w) => !same(w));
  }
  return words;
}

/**
 * `after` is true when the last answer had checked questions, then "3 more questions" is clear too.
 * → { kind: 'q' | 'ask' | 'test', n } or { kind: 'mistakes' | 'activity' | 'send' } or null
 */
export function direct(message, topic, after = false) {
  let s = ` ${message.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-яәғқңөұүһі0-9]+/g, ' ').trim()} `;
  if (s.length > 130) return null;
  const t = s.trim().replace(/^please | please$|^пожалуйста | пожалуйста$/g, '');
  if (/^(?:(?:what|which|show me|show|list) )?(?:are )?(?:(?:the|common|typical|main) )*mistakes (?:(?:did|does|do|of|in|by|from) )?(?:(?:my|the|our) )?(?:class|students)(?: (?:make|made))?(?: in this topic)?$/.test(t)
    || /^(?:(?:покажи|какие) )?(?:(?:частые|типичные|основные) )?ошибки (?:(?:сделал|сделали|допустил|допустили|делает|у) )?(?:(?:мой|мои|моего|моих) )?(?:класс|класса|ученики|учеников)(?: (?:сделал|сделали|допустил|допустили))?(?: (?:в|по) этой теме)?$/.test(t)) return { kind: 'mistakes' };
  if (/^(?:(?:plan|make|create|give me|prepare) )?(?:an? )?10 minutes? activity(?: for (?:my|the|our) (?:class|students))?$/.test(t) || /^(?:(?:составь|придумай|подготовь|сделай|дай) )?(?:(?:активность|занятие|упражнение) на 10 минут|10 минутную активность)(?: для (?:моего )?класса)?$/.test(t)) return { kind: 'activity' };
  if (/^how (?:do i|can i|to) (?:give|send|show) (?:this|the|a|my|one|these) (?:(?:first|second|third|last) )?questions? to (?:the|my) (?:whole )?class(?: at (?:the same time|once))?$/.test(t)
    || /^как (?:мне )?(?:дать|отправить|послать|показать) (?:(?:эту|этот|эти) )?(?:задачу|задачи|вопрос|вопросы) (?:сразу )?(?:всему )?классу(?: сразу)?$/.test(t)) return { kind: 'send' };

  const take = (re) => { let hit = null; s = s.replace(re, (...m) => { hit = m; return ' '; }); return hit; };
  take(/ (?:can|could|would) (?=you |i |we )/); // "a question about a can" is not this word
  if (after) take(/ (?:more|other|another|еще|другие|других|другую|другой) /);
  const options = take(/ (?:multiple choice|with (?:the )?(?:answer )?(?:options|choices)|с вариантами(?: ответов| ответа)?) /);
  const without = take(/ (?:without (?:the )?(?:answers|solutions)|без (?:ответов|решений)) /);
  const answers = take(/ (?:with (?:the |full )?(?:answers|solutions)(?: and (?:answers|solutions))?|с (?:ответами|решениями)(?: и (?:ответами|решениями))?) /);
  const home = take(/ (?:homework|home work|домашней работы|домашнего задания|домашнее задание|домашнюю работу|на дом|домашку|домашки) /);
  const asked = take(/ (?:(\d+|[a-zа-я]+) )?(?:(?:different|разных|разные) )?(questions?|tasks?|problems?|exercises?|вопрос(?:ы|а|ов)?|задач(?:а|у|и)?|задани(?:е|я|й)) /);
  const test = take(/ (?:test|quiz|тест) /);
  let n = 0;
  if (asked) {
    const word = asked[1] || '';
    n = Number(word) || NUMBERS[word] || 0;
    if (word && !n) s += `${word} `; // it was not a number, so it stays in the message
    if (!n && !test) n = /^(?:question|task|problem|exercise|вопрос|задача|задачу|задание)$/.test(asked[2]) ? 1 : 3;
    else if (n === 1 && test && /^an?$/.test(word)) return null;
  }
  if (!asked && !test && !home) return null;
  n ||= 4;
  const left = withoutTopic(s.trim().split(/\s+/).filter(Boolean), topic).filter((w) => !FILL.has(w));
  if (left.length || n < 1 || n > 8) return null;
  if (test || options) return without || home || n < 2 ? null : { kind: 'test', n };
  return { kind: without || (home && !answers) ? 'ask' : 'q', n };
}
