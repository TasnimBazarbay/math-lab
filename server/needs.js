// Which rules and notes a message needs. The page and the server both use it, so the AI reads only what it has to and the free limit lasts longer.

const WORDS = {
  questions: /question|task|problem|exercise|homework|\btests?\b|quiz|exam|worksheet|задач|задани|вопрос|домашн|на дом|тест|контрольн|упражн|самостоятельн|есеп|есебі|сұрақ|тапсырма|үй жұмыс/,
  class: /mistake|error|wrong|activit|class|student|pupil|group|ошиб|неверн|неправ|класс|ученик|активност|игр[ауы]|групп|қате|оқушы|сынып/,
  easier: /\beas(?:y|ier|iest)\b|\bhard(?:er|est)?\b|difficult|simpler|challeng|легч|легк|проще|сложн|трудн|оңай|қиын/,
  plan: /\bplans?\b|lesson|\bmin(?:ute)?s?\b|план|урок|минут|\d ?мин|сабақ|жоспар/,
  page: /how (?:do|can|to)\b|website|\bsite\b|button|\bpage\b|click|press|\bsend\b|upload|\badd\b|\bsave\b|\blive\b|board|material|video|where (?:is|are|do|can)|сайт|кнопк|страниц|нажа|отправ|добав|сохран|загруз|видео|доск|материал|где |түйме|қосу|жібер/,
  proofs: /\bwhy\b|prove|proof|deriv|explain|formula|come from|understand|почему|докаж|доказ|вывед|вывест|откуда|объясн|формул|понят|понял|неге|неліктен|дәлел|түсіндір/
};
export const ALL = Object.keys(WORDS);

/** `messages` are { role, content }, the last one is from the teacher. A message like "in Russian, please" needs the same as the one before it. */
export function needs(messages) {
  const said = messages.filter((m) => m.role === 'user').map((m) => m.content.toLowerCase().replace(/ё/g, 'е')).reverse();
  for (const s of said.slice(0, 3)) {
    const found = new Set(ALL.filter((k) => WORDS[k].test(s)));
    if (!found.size) continue;
    if (found.has('easier')) found.add('questions');
    if (found.has('plan')) { found.add('questions'); found.add('page'); }
    return found;
  }
  return new Set(ALL); // not clear, so the AI gets everything
}
