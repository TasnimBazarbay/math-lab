// Runs code that somebody pasted. The code is never trusted: a student can send anything to the teacher.
// Two frames, one inside the other:
//   the outer one has no code. Its policy (POLICY) also rules the inner one: no internet except known libraries, no other pages
//   the inner one runs the code. It has an origin of its own, so it cannot see the account, the answers or the page around it
// Never add allow-same-origin, allow-top-navigation or allow-popups here.
import { esc } from './ui.js';

// Libraries that an AI often uses, for example three.js for solids.
const LIBS = 'https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://unpkg.com https://cdn.tailwindcss.com https://cdn.plot.ly https://d3js.org https://code.jquery.com';
export const POLICY = [
  "default-src 'none'", `script-src 'unsafe-inline' 'unsafe-eval' blob: data: ${LIBS}`, `style-src 'unsafe-inline' ${LIBS} https://fonts.googleapis.com`, `font-src data: ${LIBS} https://fonts.gstatic.com`,
  'img-src data: blob:', 'media-src data: blob:', 'worker-src blob:', 'connect-src data: blob:', "frame-src 'none'", "object-src 'none'", "form-action 'none'", "base-uri 'none'"
].join('; ');
const SANDBOX = 'allow-scripts allow-forms';
export const LIMIT = 100000; // the same number is in firebase-rules.json

/** Works inside the frame before the pasted code: tells the page about errors and gives what the closed frame does not have. It becomes one line, so no comments with two slashes here. */
function helper() {
  const top = parent.parent, text = (x) => { try { return String(x?.message || x).slice(0, 500); } catch { return 'Error'; } }, say = (kind, x) => top.postMessage({ mathlabRun: kind, text: text(x) }, '*');
  addEventListener('error', (e) => { if (e.target instanceof Element) { if (e.target.src || e.target.href) say('file', e.target.src || e.target.href); } else say('error', `${e.message}${e.lineno ? `, line ${e.lineno}` : ''}`); }, true);
  addEventListener('unhandledrejection', (e) => say('error', e.reason));
  addEventListener('securitypolicyviolation', (e) => { if (/^(script|connect|frame|form)/.test(e.effectiveDirective)) say('blocked', e.blockedURI); });
  const error = console.error; console.error = (...a) => { error(...a); say('error', a.map(text).join(' ')); };
  window.alert = (x) => say('say', x ?? ''); window.confirm = () => true; window.prompt = () => { say('error', 'prompt() does not work here. Use a text field on the page.'); return null; };
  for (const name of ['localStorage', 'sessionStorage']) { /* closed for this frame, and a game must not stop because of it */
    const m = new Map();
    Object.defineProperty(window, name, { configurable: true, value: { getItem: (k) => m.get(String(k)) ?? null, setItem: (k, v) => { m.set(String(k), String(v)); }, removeItem: (k) => { m.delete(String(k)); }, clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } } });
  }
  for (const name of ['RTCPeerConnection', 'webkitRTCPeerConnection']) try { delete window[name]; } catch { /* not in this browser */ }
  addEventListener('load', () => say('ready', ''));
}
const HELPER = `<script>(${helper})()</script>`.replace(/\n\s*/g, ' '); // one line, so the numbers of lines in errors stay right

/** Takes the code out of an answer of an AI. → { code } or { error } */
export function codeFrom(raw) {
  const all = String(raw || ''), blocks = [...all.matchAll(/```[ \t]*(\w*)[^\n]*\n([\s\S]*?)(?:```|$)/g)].map((m) => ({ lang: m[1].toLowerCase(), text: m[2] }));
  const code = ((blocks.filter((b) => /<\w/.test(b.text)).sort((a, b) => (b.lang === 'html') - (a.lang === 'html') || b.text.length - a.text.length)[0]?.text) ?? all).trim();
  if (!code) return { error: 'Paste the code first.' };
  if (code.length > LIMIT) return { error: `The code is too long: ${Math.ceil(code.length / 1000)} thousand characters, the limit is ${LIMIT / 1000}. Ask the AI to make it shorter.` };
  if (!/<(!doctype|html|head|body|script|style|svg|canvas|div|main|section|h1|p|button|table)\b/i.test(code)) return { error: 'This is not a web page. Ask the AI for one HTML file with everything inside.' };
  return { code };
}

/** Shows the work inside `host`. `tell(kind, text)`: ready, error, file, blocked, say. → { stop } */
export function runCode(host, code, tell = () => {}) {
  const frame = document.createElement('iframe'), inner = `<!DOCTYPE html>${HELPER}${code}`;
  frame.title = 'The work'; frame.className = 'run-frame';
  frame.setAttribute('sandbox', SANDBOX); frame.referrerPolicy = 'no-referrer';
  frame.srcdoc = `<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${esc(POLICY)}"><meta name="referrer" content="no-referrer"><style>html,body{margin:0;height:100%}iframe{display:block;width:100%;height:100%;border:0;background:#fff}</style><iframe title="The work" sandbox="${SANDBOX}" srcdoc="${esc(inner)}"></iframe>`;
  let left = 40; // a loop of errors must not flood the page
  const hear = (e) => {
    let mine = false;
    try { mine = Boolean(frame.contentWindow) && e.source === frame.contentWindow[0]; } catch { /* another page */ }
    if (!mine || !left || typeof e.data?.mathlabRun !== 'string') return;
    left--; tell(e.data.mathlabRun, String(e.data.text || '').slice(0, 500));
  };
  addEventListener('message', hear);
  host.replaceChildren(frame);
  return { stop() { removeEventListener('message', hear); frame.remove(); } };
}
