// Finds unfinished places on all pages. It runs in the browser on localhost, after a sign-in in the demo:
//   (await import('/tools/look.js')).look(['/index.html', '/my.html'], [375, 1366])
// It opens every page in a hidden frame and looks for text links and buttons without a style, cut text and pages that are too wide.
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const seen = (el, win) => { const r = el.getBoundingClientRect(), s = win.getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.opacity !== '0'; };
const nameOf = (el) => `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? `.${el.className.trim().replace(/\s+/g, '.')}` : ''} "${(el.innerText || el.ariaLabel || '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`;

export function check(win) {
  const doc = win.document, bad = new Set(), base = win.innerWidth;
  if (doc.documentElement.scrollWidth > base + 1) bad.add(`page is ${doc.documentElement.scrollWidth} wide in ${base}`);
  for (const el of doc.querySelectorAll('a[href], button, summary, select, input, textarea, label.btn')) {
    if (!seen(el, win) || el.closest('.katex, .sr, .ggb-card')) continue;
    const s = win.getComputedStyle(el), r = el.getBoundingClientRect();
    if (s.textDecorationLine.includes('underline')) bad.add(`underlined: ${nameOf(el)}`);
    if (/^(BUTTON|SELECT)$/.test(el.tagName) && (s.backgroundColor === 'rgb(239, 239, 239)' || s.borderStyle.includes('outset'))) bad.add(`browser style: ${nameOf(el)}`);
    if (/^(A|BUTTON|SELECT)$/.test(el.tagName) && r.height < 32 && !el.closest('.short-bars')) bad.add(`small, ${Math.round(r.height)} px: ${nameOf(el)}`);
    if (r.right > base + 2 && !el.closest('.table, .tabs, .heat, .bar-scroll')) bad.add(`out of the screen: ${nameOf(el)}`);
    if (/^(A|BUTTON)$/.test(el.tagName) && el.scrollWidth > el.clientWidth + 2 && s.overflow !== 'visible') bad.add(`cut: ${nameOf(el)}`);
    if (!el.innerText?.trim() && !el.ariaLabel && !el.title && !/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) bad.add(`no name: ${nameOf(el)}`);
  }
  return [...bad];
}

export async function look(urls, widths = [375, 1366], ms = 2500) {
  const out = {};
  await Promise.all(widths.map(async (w) => {
    const f = document.createElement('iframe');
    f.style.cssText = `position:fixed;left:-5000px;top:0;width:${w}px;height:900px`;
    document.body.append(f);
    for (const url of urls) {
      f.src = 'about:blank'; await wait(60);
      f.src = url; await new Promise((ok) => { f.onload = ok; }); await wait(ms);
      for (const x of check(f.contentWindow)) ((out[x] ||= new Set())).add(`${url} ${w}`);
    }
    f.remove();
  }));
  return Object.entries(out).map(([x, where]) => `${x}  [${where.size}] ${[...where][0]}`).sort();
}
