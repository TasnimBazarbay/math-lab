// The voice of the short lessons. The recordings (voice/*.mp3) were not in the file of the pair, so the device reads the same words.
import { DUR } from './voice-times.js';
export { DUR };
const synth = 'speechSynthesis' in window ? speechSynthesis : null;
export function hush() { synth?.cancel(); }
export function say(id, text, onStart) {
  hush();
  if (!synth) return;
  const en = synth.getVoices().filter((v) => /^en/i.test(v.lang)), u = new SpeechSynthesisUtterance(text);
  const v = [/natural|premium|enhanced|siri/i, /google us|samantha|ava|jenny|aria/i, /./].map((r) => en.find((x) => r.test(x.name))).find(Boolean);
  u.lang = 'en-US'; u.rate = 0.95; u.onstart = () => onStart?.(); if (v) u.voice = v; synth.speak(u);
}
export const warm = () => {};
