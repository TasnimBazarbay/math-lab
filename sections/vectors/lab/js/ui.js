// Shared UI helpers: DOM, toast, modal, KaTeX, sliders, downloads.
export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const icon = (n, cls = '') => `<i data-lucide="${n}" class="${cls}"></i>`;
export const icons = () => { try { window.lucide?.createIcons(); } catch {} };

let tt;
export function toast(msg, ic = 'check') {
  const t = $('toast');
  t.innerHTML = `${icon(ic)}${esc(msg)}`;
  icons();
  t.classList.add('on');
  clearTimeout(tt);
  tt = setTimeout(() => t.classList.remove('on'), 2600);
}
export function modal(html) {
  $('modalBody').innerHTML = html;
  $('modal').classList.add('on');
  renderTex($('modalBody'));
  icons();
}
export const closeModal = () => $('modal').classList.remove('on');

/** KaTeX: whole-string render. */
export const tex = (s, display = false) => {
  try { return katex.renderToString(s, { displayMode: display, throwOnError: false }); } catch { return esc(s); }
};
/** Text with inline $…$ and display $$…$$ maths (trusted, authored content). */
export function rich(s) {
  if (s == null) return '';
  return String(s).replace(/\$\$([^$]+)\$\$/g, (_, m) => `<div class="kd">${tex(m, true)}</div>`).replace(/\$([^$]+)\$/g, (_, m) => tex(m));
}
export function renderTex(root = document) {
  if (!window.katex) return;
  root.querySelectorAll('[data-tex]').forEach((el) => { try { katex.render(el.dataset.tex, el, { displayMode: el.hasAttribute('data-d'), throwOnError: false }); } catch {} });
}

export function slider(el, fmtFn, onInput) {
  const out = el.parentElement.querySelector('b');
  const upd = () => {
    el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min)) * 100 + '%');
    if (out) out.textContent = fmtFn ? fmtFn(+el.value) : el.value;
  };
  el.addEventListener('input', () => { upd(); onInput?.(+el.value); });
  upd();
  return { el, get v() { return +el.value; }, set(v) { el.value = v; upd(); } };
}

export async function copyText(text, msg = 'Copied') {
  try { await navigator.clipboard.writeText(text); toast(msg, 'copy'); }
  catch { modal(`<h3>Copy it by hand</h3><textarea class="field" style="height:200px;margin-top:10px" readonly>${esc(text)}</textarea>`); }
}

let dl = null;
const dlReady = (async () => { try { dl = await window.claude?.use?.('downloads'); } catch { dl = null; } })();
/** Offer a file: Claude downloads capability inside Claude, plain download elsewhere. */
export async function download(filename, blob) {
  await Promise.race([dlReady, new Promise((r) => setTimeout(r, 1200))]);
  if (dl) { try { await dl.save({ filename, data: blob }); toast('File saved: ' + filename, 'download'); return true; } catch (e) { if (/declin|cancel|abort/i.test(e?.message || e?.name || '')) return false; } }
  try {
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: filename });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return true;
  } catch { return false; }
}

/** True when the page runs inside Claude's sandboxed artifact frame. */
export const inClaude = () => typeof window.claude?.use === 'function';

/** Load a classic script; resolves true/false (CSP blocks resolve false). */
export function loadScript(src, timeout = 12000) {
  return new Promise((res) => {
    const s = document.createElement('script');
    let done = false;
    const end = (ok) => { if (!done) { done = true; res(ok); } };
    s.src = src; s.async = true;
    s.onload = () => end(true); s.onerror = () => end(false);
    document.head.appendChild(s);
    setTimeout(() => end(false), timeout);
  });
}
