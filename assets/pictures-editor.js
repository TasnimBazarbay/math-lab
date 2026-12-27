// Pictures with dots on the teacher page: upload a photo, put dots on it, write the text.
import { $, $$, esc } from './ui.js';
import { list, put, remove, uid } from './store.js';
import { showPicture } from '../solids/pictures.js';

export function pictures(host, topic) {
  const mine = () => list('pictures').filter((p) => p.topic === topic.id).sort((a, b) => b.at - a.at);
  function all() {
    host.innerHTML = `<div class="card stack"><p class="muted">Upload a photo or a drawing and put dots on it. Students tap a dot and read your text.</p><p><label class="btn">Upload a picture<input type="file" accept="image/*" hidden></label></p><p class="error" role="alert"></p>
      ${mine().map((p) => `<div class="qrow" data-id="${p.id}"><p class="grow">${esc(p.title)} <span class="muted">${p.dots.length} ${p.dots.length === 1 ? 'dot' : 'dots'}</span></p><div class="row"><button type="button" class="btn" data-a="edit">Edit</button><button type="button" class="btn danger" data-a="del">Delete</button></div></div>`).join('')}</div>`;
    $('input[type=file]', host).onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try { edit({ id: uid(), topic: topic.id, title: file.name.replace(/\.\w+$/, '').slice(0, 60), src: await shrink(file), dots: [], at: Date.now() }); } catch { $('.error', host).textContent = 'This file is not a picture. Use JPG or PNG.'; }
    };
    $$('.qrow', host).forEach((row) => {
      const p = mine().find((x) => x.id === row.dataset.id);
      $('[data-a=edit]', row).onclick = () => edit(structuredClone(p));
      $('[data-a=del]', row).onclick = (e) => { const b = e.target; if (b.dataset.sure) { remove('pictures', p.id); all(); } else { b.dataset.sure = 1; b.textContent = 'Delete for good?'; b.onblur = () => { delete b.dataset.sure; b.textContent = 'Delete'; }; } };
    });
  }
  function edit(p) {
    host.innerHTML = `<div class="card stack"><label class="field"><span>Title</span><input type="text" maxlength="60" id="pic-title" value="${esc(p.title)}"></label><p class="muted">Click the picture to add a dot.</p><div class="spot"></div><div class="dot-list stack"></div><div class="row"><button type="button" class="btn main" data-a="save">Save picture</button><button type="button" class="btn" data-a="cancel">Cancel</button></div></div>`;
    const draw = () => {
      showPicture($('.spot', host), p);
      $('.dots', host).onclick = (e) => {
        if (e.target.closest('.dot') || p.dots.length >= 20) return;
        const b = e.currentTarget.getBoundingClientRect();
        p.dots.push([+(((e.clientX - b.left) / b.width) * 100).toFixed(1), +(((e.clientY - b.top) / b.height) * 100).toFixed(1), '', '', '']);
        draw();
        $(`[data-d="${p.dots.length - 1}"][data-f="2"]`, host).focus();
      };
      $('.dot-list', host).innerHTML = p.dots.map((d, i) => `<div class="dot-row"><b class="num">${i + 1}</b><input type="text" maxlength="60" placeholder="Name" aria-label="Name of dot ${i + 1}" data-d="${i}" data-f="2" value="${esc(d[2])}"><input type="text" maxlength="300" placeholder="Explanation" aria-label="Explanation of dot ${i + 1}" data-d="${i}" data-f="3" value="${esc(d[3])}"><input type="url" placeholder="Link (optional)" aria-label="Link of dot ${i + 1}" data-d="${i}" data-f="4" value="${esc(d[4])}"><button type="button" class="btn danger" data-del="${i}">Remove</button></div>`).join('');
      $$('[data-d]', host).forEach((el) => { el.oninput = () => { p.dots[+el.dataset.d][+el.dataset.f] = el.value; }; });
      $$('[data-del]', host).forEach((b) => { b.onclick = () => { p.dots.splice(+b.dataset.del, 1); draw(); }; });
    };
    $('[data-a=save]', host).onclick = () => { p.title = $('#pic-title', host).value.trim() || 'Picture'; p.dots = p.dots.filter((d) => d[2].trim() || d[3].trim()); put('pictures', p); all(); };
    $('[data-a=cancel]', host).onclick = all;
    draw();
  }
  all();
}

/** Makes a photo small enough for the database: at most 1280 px and about 300 KB. */
async function shrink(file) {
  const img = await createImageBitmap(file), k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  let q = 0.82, src = c.toDataURL('image/jpeg', q);
  while (src.length > 420000 && q > 0.35) { q -= 0.12; src = c.toDataURL('image/jpeg', q); }
  return src;
}
