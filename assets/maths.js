// Formulas between dollar signs: "Find $x^2$". KaTeX is loaded once.
import { esc } from './ui.js';

const KATEX = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/';
let katex = null, wait = null;
export const loadMaths = () => (wait ||= (async () => {
  const css = document.createElement('link');
  Object.assign(css, { rel: 'stylesheet', href: `${KATEX}katex.min.css` });
  const styled = new Promise((ok) => { css.onload = css.onerror = ok; });
  document.head.append(css);
  try { katex = (await import(KATEX + 'katex.mjs')).default; } catch (err) { console.error(err); }
  await styled;
})());
export const formula = (t, big = false) => (katex ? katex.renderToString(String(t), { throwOnError: false, displayMode: big, strict: false }) : esc(t));
export const rich = (s) => String(s ?? '').split(/\$([^$]+)\$/).map((part, i) => (i % 2 ? formula(part) : esc(part))).join('');
