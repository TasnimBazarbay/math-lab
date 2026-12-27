// AR cards: a printed picture that the camera of a phone recognises, with a code that opens the right page.
import { $, esc } from './ui.js';
import { TOPICS } from '../solids/topics.js';

const COLORS = ['#0f1e96', '#1f61ec', '#92d9e2', '#f3d8e0', '#c9c1f5', '#0a7444', '#c25400', '#1a1d21', '#ffffff'];
const SIDE = 512;
/** The same numbers for the same text on every device. */
function numbers(text) {
  let a = [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** The picture of a topic: many sharp corners and no repetition, so the camera finds it fast. */
export function drawMarker(topicId, canvas = document.createElement('canvas')) {
  const next = numbers(`math-lab:${topicId}`), c = canvas.getContext('2d', { willReadFrequently: true }) || canvas.getContext('2d'), pick = () => COLORS[Math.floor(next() * COLORS.length)];
  canvas.width = canvas.height = SIDE;
  c.fillStyle = '#eaf4ff'; c.fillRect(0, 0, SIDE, SIDE);
  for (let i = 0; i < 95; i++) {
    const x = next() * SIDE, y = next() * SIDE, size = 70 * (1 - i / 130) + 12, turn = next() * 6.3, corners = 3 + Math.floor(next() * 3);
    c.fillStyle = pick(); c.beginPath();
    for (let k = 0; k < corners; k++) { const a = turn + (k / corners) * 6.283, r = size * (0.6 + next() * 0.6); c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); }
    c.closePath(); c.fill();
  }
  c.lineWidth = 14; c.strokeStyle = '#0f1e96'; c.strokeRect(7, 7, SIDE - 14, SIDE - 14);
  return canvas;
}

const address = (id) => new URL(`ar.html?t=${encodeURIComponent(id)}`, document.baseURI).href;
async function code(text) {
  const { default: qrcode } = await import('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/+esm'), q = qrcode(0, 'M');
  q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
}

/** The page of the teacher: one card, or the cards of all solids for the printer. */
export function cardsPage(host, topic) {
  let over = false;
  const known = TOPICS.includes(topic);
  host.innerHTML = `<div class="card stack no-print"><h2>AR cards</h2><p class="muted">Print a card or show it on the big screen. A student scans the code with a phone, allows the camera and points it at the coloured picture. The solid stands on the card.</p>
    <div class="row">${known ? `<button type="button" class="btn main" data-a="one">Print this card</button><button type="button" class="btn" data-a="all">Print the cards of all solids</button>` : '<button type="button" class="btn main" data-a="all">Print the cards of all solids</button>'}</div>${known ? '' : '<p class="muted">This topic has no 3D solid. The cards belong to the section Solids.</p>'}<p class="error" role="alert"></p></div><div class="sheets"></div>`;
  async function show(all) {
    const codes = await Promise.all(all.map((t) => code(address(t.id))));
    if (over) return;
    $('.sheets', host).innerHTML = all.map((t, i) => `<section class="sheet-page ar-card"><header><h2>${esc(t.name)}</h2><b>Math Lab</b></header><div class="ar-both"><img alt="Picture for the camera"><div class="ar-how"><div class="ar-code">${codes[i]}</div><ol><li>Scan this code with the phone.</li><li>Press Start the camera.</li><li>Point the phone at the picture.</li></ol></div></div></section>`).join('');
    const pics = host.querySelectorAll('.ar-card img');
    all.forEach((t, i) => { pics[i].src = drawMarker(t.id).toDataURL('image/png'); });
    await Promise.all([...pics].map((p) => p.decode().catch(() => {})));
  }
  const bad = (err) => { console.error(err); $('.error', host).textContent = 'The codes did not load. Check the internet and try again.'; };
  if (known) { show([topic]).catch(bad); $('[data-a=one]', host).onclick = () => show([topic]).then(() => print(), bad); }
  $('[data-a=all]', host).onclick = () => show(TOPICS).then(() => print(), bad);
  return { destroy() { over = true; } };
}
