// Runs code that somebody pasted. The code is never trusted: a student can send anything to the teacher.
// Two frames, one inside the other:
//   the outer one has no code. Its policy (POLICY) also rules the inner one: no internet except known libraries, no other pages
//   the inner one runs the code. It has an origin of its own, so it cannot see the account, the answers or the page around it
// Never add allow-same-origin, allow-top-navigation or allow-popups here.
import { esc } from './ui.js';
import { isPage, pageWith, sceneWith } from './scene3d.js';

// Libraries that an AI often uses, for example three.js for solids.
const LIBS = 'https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://unpkg.com https://cdn.tailwindcss.com https://cdn.plot.ly https://d3js.org https://code.jquery.com https://esm.sh https://cdn.babylonjs.com https://aframe.io';
const FILES = 'https://cdn.jsdelivr.net https://unpkg.com https://threejs.org'; // fonts and pictures of the libraries, nobody can receive data there
export const POLICY = [
  "default-src 'none'", `script-src 'unsafe-inline' 'unsafe-eval' blob: data: ${LIBS}`, `style-src 'unsafe-inline' ${LIBS} https://fonts.googleapis.com`, `font-src data: ${LIBS} https://fonts.gstatic.com`,
  `img-src data: blob: ${FILES}`, 'media-src data: blob:', 'worker-src blob:', `connect-src data: blob: ${FILES}`, "frame-src 'none'", "object-src 'none'", "form-action 'none'", "base-uri 'none'"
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

const JSX = /@react-three|from\s*['"]react|<Canvas\b|useFrame\(/, PYTHON = /^\s*(?:import (?:numpy|matplotlib|math|turtle|random|manim)|from [\w.]+ import |def \w+\(.*\)\s*:|print\()/m;
const LIKE_CODE = /\bTHREE\b|\bscene\b|\b(?:const|let|var|function)\s+[\w{[]|=>|^\s*[a-z]\w*\s*\([^]*\)\s*;?\s*$/m;

/** Takes the code out of an answer of an AI: a whole page, its parts, or only JavaScript. → { code } or { error } */
export function codeFrom(raw) {
  const all = String(raw || ''), blocks = [...all.matchAll(/```[ \t]*([\w+-]*)[^\n]*\n([\s\S]*?)(?:```|$)/g)].map((m) => ({ lang: m[1].toLowerCase(), text: m[2].trim() })).filter((b) => b.text);
  const longest = (list) => [...list].sort((a, b) => b.text.length - a.text.length)[0]?.text || '', is = (b, ...langs) => langs.includes(b.lang), script = (b) => is(b, 'js', 'javascript', 'mjs', 'ts', 'typescript');
  let code = all.trim();
  if (blocks.length) {
    const page = longest(blocks.filter((b) => is(b, 'html')).length ? blocks.filter((b) => is(b, 'html')) : blocks.filter((b) => !script(b) && !is(b, 'css') && isPage(b.text))), css = longest(blocks.filter((b) => is(b, 'css'))), js = longest(blocks.filter(script));
    // the AI gave the page, the style and the script one by one
    if (page) code = page.replace(/<script[^>]*src\s*=\s*["'](?!https?:|\/\/|data:)[^"']*["'][^>]*>\s*<\/script>|<link[^>]*href\s*=\s*["'](?!https?:|\/\/|data:)[^"']*["'][^>]*>/gi, '') + (css ? `\n<style>\n${css}\n</style>` : '') + (js && !page.includes(js.slice(0, 60)) ? `\n<script type="module">\n${js}\n</script>` : '');
    else code = js || longest(blocks);
  }
  if (!code) return { error: 'Paste the code first.' };
  if (code.length > LIMIT) return { error: `The code is too long: ${Math.ceil(code.length / 1000)} thousand characters, the limit is ${LIMIT / 1000}. Ask the AI to make it shorter.` };
  if (JSX.test(code)) return { error: 'This is React code, it does not run here. Ask the AI for plain JavaScript with three.js.' };
  if (isPage(code)) return { code };
  if (PYTHON.test(code)) return { error: 'This is Python. Ask the AI for JavaScript with three.js.' };
  if (!LIKE_CODE.test(code)) return { error: 'This is not code. Copy only the code from the answer of the AI.' };
  return { code };
}

/** Shows the work inside `host`. `tell(kind, text)`: ready, error, file, blocked, say, 3d (a 3D picture has begun), empty (the code added no figure). → { stop, shot }: shot() gives a small JPEG of the figure as text, or '' */
export function runCode(host, code, tell = () => {}) {
  const frame = document.createElement('iframe'), inner = `<!DOCTYPE html>${HELPER}${isPage(code) ? pageWith(code) : sceneWith(code)}`;
  frame.title = 'The work'; frame.className = 'run-frame';
  frame.setAttribute('sandbox', SANDBOX); frame.referrerPolicy = 'no-referrer';
  frame.srcdoc = `<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${esc(POLICY)}"><meta name="referrer" content="no-referrer"><style>html,body{margin:0;height:100%}iframe{display:block;width:100%;height:100%;border:0;background:#fff}</style><iframe title="The work" sandbox="${SANDBOX}" srcdoc="${esc(inner)}"></iframe>`;
  let photo = null, left = 40; // a loop of errors must not flood the page
  const hear = (e) => {
    let mine = false;
    try { mine = Boolean(frame.contentWindow) && e.source === frame.contentWindow[0]; } catch { /* another page */ }
    if (mine && photo && e.data?.mathlabRun === 'shot') { photo(e.data.img); return; }
    if (!mine || !left || typeof e.data?.mathlabRun !== 'string') return;
    left--; tell(e.data.mathlabRun, String(e.data.text || '').slice(0, 500));
  };
  addEventListener('message', hear);
  host.replaceChildren(frame);
  const shot = () => new Promise((ok) => {
    const done = (img) => { photo = null; clearTimeout(timer); ok(typeof img === 'string' && img.length <= 40000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(img) ? img : ''); }, timer = setTimeout(done, 2500);
    photo = done;
    try { frame.contentWindow[0].postMessage({ mathlabAsk: 'shot' }, '*'); } catch { done(''); }
  });
  return { shot, stop() { removeEventListener('message', hear); frame.remove(); } };
}
