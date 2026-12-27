// The voice of the lessons: a recording from the folder voice/ if there is one, else the voice of the device.
// The name of a recording is made from its text. When a text changes, the old recording is not used any more.
import { RECORDED } from '../voice/list.js';

/** A short name for a text, the same in the browser and in tools/voice/texts.mjs. */
export function nameOf(text) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (const c of String(text)) {
    const n = c.codePointAt(0);
    a = Math.imul(a ^ n, 2654435761);
    b = Math.imul(b ^ n, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

const synth = globalThis.speechSynthesis;
let player = null, turn = 0, finish = null;
const urlOf = (name) => new URL(`../voice/${name}.mp3`, import.meta.url).href;

/** The length of a recording in seconds, or 0. */
export const lengthOf = (text) => RECORDED.get(nameOf(text)) || 0;
export const canSpeak = (text) => RECORDED.has(nameOf(text)) || !!synth;

/** Stops the voice. The promise of the stopped text ends too. */
export function hush() {
  turn++;
  player?.pause();
  synth?.cancel();
  finish?.();
  finish = null;
}

/** Loads the next recording, so there is no gap between two steps. */
export function warm(text) {
  const name = nameOf(text);
  if (RECORDED.has(name)) fetch(urlOf(name)).catch(() => {});
}

/** Reads a text. The promise ends together with the voice. `onStart` runs when the sound really begins. */
export function say(text, onStart) {
  hush();
  const my = turn, name = nameOf(text);
  return new Promise((ok) => {
    let timer = 0;
    const end = () => { clearTimeout(timer); if (my === turn) finish = null; ok(); };
    // A browser that never tells the end does not stop the lesson.
    const limit = () => { clearTimeout(timer); timer = setTimeout(end, 5000 + text.split(' ').length * 700); };
    const device = () => {
      if (my !== turn || !synth) return end();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US'; u.rate = 0.92; u.onstart = () => onStart?.(); u.onend = u.onerror = end;
      synth.speak(u);
    };
    finish = end;
    limit();
    if (!RECORDED.has(name)) return device();
    player ||= new Audio(); // one player for all texts: a phone lets it go on after the first tap
    player.onplaying = () => { if (my === turn) { limit(); onStart?.(); } };
    player.onended = () => { if (my === turn) end(); };
    player.onerror = () => { if (my === turn) device(); };
    player.src = urlOf(name);
    player.play().catch((e) => { if (my === turn && e.name !== 'AbortError' && !player.error) device(); });
  });
}
