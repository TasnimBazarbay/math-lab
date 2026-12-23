// An extra for the teacher's assistant: a small open model that runs inside the browser (web-llm, Apache-2.0).
// Nothing is sent to an AI service. The model only writes sentences: every number and answer is computed by the site.
const LIB = 'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/+esm';
export const MODELS = [
  { id: 'Llama-3.2-1B-Instruct-q4f16_1-MLC', name: 'Light', size: 'about 700 MB' },
  { id: 'Llama-3.2-3B-Instruct-q4f16_1-MLC', name: 'Smarter', size: 'about 1.8 GB, needs a stronger computer' }
];
let engine = null, starting = null;
export const isOn = () => Boolean(engine);

export async function problem() {
  if (!navigator.gpu) return 'This browser cannot run the AI. Use a new version of Chrome or Edge on a computer. The stories above work without it.';
  const gpu = await navigator.gpu.requestAdapter().catch(() => null);
  if (!gpu) return 'The graphics card of this computer cannot run the AI. The stories above work without it.';
  return gpu.features.has('shader-f16') ? '' : 'The graphics card of this computer is too old for the AI. The stories above work without it.';
}

/** The first start downloads the model. Later it opens from the browser's own storage. */
export function start(id, onprogress) {
  starting ||= (async () => {
    const { CreateWebWorkerMLCEngine } = await import(LIB);
    const worker = new Worker(new URL('./ai-worker.js', import.meta.url), { type: 'module' });
    engine = await CreateWebWorkerMLCEngine(worker, id, { initProgressCallback: (p) => onprogress(p.progress, p.text) });
  })().catch((err) => { starting = null; throw err; });
  return starting;
}

export async function ask(system, text, { max = 220, temperature = 0.7, ontext, examples = [] } = {}) {
  const stream = await engine.chat.completions.create({ messages: [{ role: 'system', content: system }, ...examples.flatMap(([q, a]) => [{ role: 'user', content: q }, { role: 'assistant', content: a }]), { role: 'user', content: text }], max_tokens: max, temperature, stream: true });
  let out = '';
  for await (const part of stream) { out += part.choices[0]?.delta?.content || ''; ontext?.(out.replace(/\*\*/g, '')); }
  return out.replace(/\*\*/g, '').trim();
}

const WORDS = /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|half|double|twice)\b/gi;
const units = (s) => [...new Set(s.match(/\b(?:cm|m)[²³]?(?![a-z])/g) || [])].sort().join();
/** True when the story has the same numbers and units, still asks something and does not give the answer away. */
export function faithful(task, s, answer) {
  const asks = task.trim().endsWith('?') ? s.endsWith('?') : /\b(?:Find|How|What)\b[^.?]*[.?]$/.test(s);
  const words = (x) => (x.match(WORDS) || []).map((w) => w.toLowerCase()).sort().join();
  return s.length > 20 && s.length < 420 && s !== task && asks && numbers(s) === numbers(task) && words(s) === words(task) && units(s) === units(task) && !s.includes(answer);
}
const numbers = (s) => (s.match(/\d+(?:\.\d+)?/g) || []).map(Number).sort((a, b) => a - b).join();

/** The same task as a small story. Returns '' if the model changed a number, a unit or gave the answer away. */
export async function story(task, answer) {
  const system = 'You turn a school geometry task into a tiny story about a real object. The object has the same shape. Keep every number, every unit and the question. Do not solve the task. Do not add numbers. Answer with the story only.';
  const examples = [ // a small model follows examples much better than rules
    ['A cylinder has radius 2 cm and height 9 cm. Find its total surface area.', 'Aigerim paints a closed tin can that is a cylinder. Its radius is 2 cm and its height is 9 cm. Find its total surface area.'],
    ['A regular square pyramid has base side 8 cm and height 3 cm. Find its volume.', 'A shop sells a candle in the shape of a regular square pyramid. Its base side is 8 cm and its height is 3 cm. Find its volume.']];
  for (let i = 0; i < 3; i++) {
    const s = (await ask(system, task, { max: 140, temperature: 0.5 + i * 0.2, examples })).replace(/^["“]|["”]$/g, '').replace(/\s+/g, ' ');
    if (faithful(task, s, answer)) return s;
  }
  return '';
}
