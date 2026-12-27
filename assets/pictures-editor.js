// Pictures with dots on the teacher page: upload a photo or a 360° photo, tap it to put a dot, fill the dot on the right.
import { $, $$, esc } from './ui.js';
import { list, put, remove, uid, watch } from './store.js';
import { showPicture, SOUND } from '../solids/pictures.js';
import { readLink } from '../solids/media.js';
import { audience, forTag } from './audience.js';

const MORE = { none: 'Only text', link: 'Video or link', sound: 'Sound', q: 'Question' };
const MAX_SOUND = 400000; // about 300 KB, 40 seconds of voice
const kindOf = (d) => (d[5]?.q ? 'q' : d[5]?.sound ? 'sound' : d[4] ? 'link' : 'none');

export function pictures(host, topic) {
  const mine = () => list('pictures').filter((p) => p.topic === topic.id).sort((a, b) => b.at - a.at);
  let shown = null, editing = false;
  function all() {
    dropRecord(); shown?.destroy(); shown = null; editing = false;
    host.innerHTML = `<div class="card stack"><p class="muted">Upload a photo or a drawing and put dots on it. A dot can open a text, a formula, a video, a sound or a question. A 360° photo turns around. Students find it in Learn of this topic.</p><p><label class="btn main">Upload a picture<input type="file" accept="image/*" hidden></label></p><p class="error" role="alert"></p>
      ${mine().map((p) => `<div class="qrow" data-id="${p.id}"><img class="thumb" alt=""><p class="grow">${esc(p.title)} <span class="muted">${p.dots?.length || 0} ${p.dots?.length === 1 ? 'dot' : 'dots'}${p.pano ? ', 360°' : ''}</span><br>${forTag(p)}</p><div class="row"><button type="button" class="btn" data-a="edit">Edit</button><button type="button" class="btn danger" data-a="del">Delete</button></div></div>`).join('')}</div>`;
    $('input[type=file]', host).onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try { const { src, pano } = await shrink(file); edit({ id: uid(), topic: topic.id, title: file.name.replace(/\.\w+$/, '').slice(0, 60), src, dots: [], at: Date.now(), ...(pano && { pano }) }); } catch (err) { console.error(err); $('.error', host).textContent = 'This file is not a picture. Use JPG or PNG.'; }
    };
    $$('.qrow', host).forEach((row) => {
      const p = mine().find((x) => x.id === row.dataset.id);
      if (/^data:image\/(jpeg|png|webp);base64,/.test(p.src)) $('.thumb', row).src = p.src;
      $('[data-a=edit]', row).onclick = () => edit({ ...structuredClone(p), dots: structuredClone(p.dots || []) });
      $('[data-a=del]', row).onclick = (e) => { const b = e.target; if (b.dataset.sure) { remove('pictures', p.id); all(); } else { b.dataset.sure = 1; b.textContent = 'Delete for good?'; b.onblur = () => { delete b.dataset.sure; b.textContent = 'Delete'; }; } };
    });
  }

  function edit(p) {
    let at = -1, preview = false;
    editing = true;
    host.innerHTML = `<div class="card stack"><div class="row"><label class="field grow"><span>Title</span><input type="text" maxlength="60" id="pic-title" value="${esc(p.title)}"></label><label class="check"><input type="checkbox" id="pic-pano" ${p.pano ? 'checked' : ''}> 360° photo</label></div><div class="for-host"></div><p class="muted">Tap an empty place to add a dot. Move a dot with the mouse or a finger. Tap a dot to change it.</p><div class="spot editor"></div><p class="error" role="alert"></p><div class="row"><button type="button" class="btn main" data-a="save">Save picture</button><button type="button" class="btn" data-a="try" aria-pressed="false">Try as a student</button><button type="button" class="btn" data-a="cancel">Cancel</button></div></div>`;
    const forWhom = audience($('.for-host', host), p);
    const spot = $('.spot', host), bad = (t) => { $('.error', host).textContent = t; };
    const draw = () => {
      shown?.destroy();
      shown = showPicture(spot, p, preview ? {} : {
        onplace(xy) { if (p.dots.length >= 20) { bad('A picture can have 20 dots.'); return; } p.dots.push([...xy, '', '', '', {}]); at = p.dots.length - 1; draw(); },
        onpick(i) { at = i; form(); }, onmove(i, [x, y]) { p.dots[i][0] = x; p.dots[i][1] = y; at = i; shown.mark(i); form(); }
      });
      if (!preview && at >= 0) { shown.mark(at); form(true); }
    };
    function form(focus = false) {
      const card = $('.dot-card', spot), d = p.dots[at];
      if (!d) return;
      d[5] ||= {};
      const kind = d.kind || kindOf(d), q = d[5].q || { text: '', options: [] };
      card.innerHTML = `<div class="stack"><div class="row"><b class="grow">Dot ${at + 1}</b><button type="button" class="btn quiet danger" data-a="cut">Remove</button></div>
        <label class="field"><span>Name</span><input type="text" maxlength="60" name="name" value="${esc(d[2])}"></label>
        <label class="field"><span>Text</span><textarea maxlength="400" rows="3" name="text">${esc(d[3])}</textarea><small class="muted">A formula goes between dollar signs: $S = \\pi r^2$</small></label>
        <label class="field"><span>Add to the dot</span><select name="kind">${Object.entries(MORE).map(([k, n]) => `<option value="${k}" ${k === kind ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        ${kind === 'link' ? `<label class="field"><span>Link</span><input type="url" name="link" value="${esc(d[4])}" placeholder="https://"><small class="muted">A video from YouTube, TikTok, Instagram or Google Drive opens inside the dot.</small></label>` : ''}
        ${kind === 'sound' ? `<div class="stack"><div class="row"><button type="button" class="btn" data-a="rec">Record</button><label class="btn">Upload<input type="file" accept="audio/*" hidden></label></div>${d[5].sound ? '<audio controls></audio>' : ''}<p class="small muted rec-say" role="status">${d[5].sound ? 'The sound is ready.' : 'Up to 40 seconds.'}</p></div>` : ''}
        ${kind === 'q' ? `<label class="field"><span>Question</span><input type="text" maxlength="200" name="qtext" value="${esc(q.text)}"></label><label class="field"><span>Choices, one on each line</span><textarea rows="4" maxlength="400" name="options">${esc(q.options.join('\n'))}</textarea><small class="muted">Write the right one first. Students see them mixed.</small></label>` : ''}</div>`;
      const el = (n) => $(`[name=${n}]`, card);
      el('name').oninput = (e) => { d[2] = e.target.value; };
      el('text').oninput = (e) => { d[3] = e.target.value; };
      el('kind').onchange = (e) => { d.kind = e.target.value; if (d.kind !== 'link') d[4] = ''; d[5] = {}; form(); };
      if (el('link')) el('link').oninput = (e) => { d[4] = e.target.value.trim(); };
      if (el('qtext')) el('qtext').oninput = el('options').oninput = () => { d[5] = { q: { text: el('qtext').value.trim(), options: el('options').value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 5) } }; };
      if ($('audio', card)) $('audio', card).src = d[5].sound;
      if ($('[data-a=rec]', card)) {
        const put2 = (blob) => { const r = new FileReader(); r.onload = () => { if (!SOUND.test(r.result)) { $('.rec-say', card).textContent = 'This kind of sound does not play on every phone. Use MP3, M4A or WAV.'; return; } if (r.result.length > MAX_SOUND) { $('.rec-say', card).textContent = 'The sound is too long. Make it shorter than 40 seconds.'; return; } d[5] = { sound: r.result }; if (p.dots[at] === d) form(); }; r.readAsDataURL(blob); };
        $('input[type=file]', card).onchange = (e) => { const file = e.target.files[0]; if (file) put2(file); };
        $('[data-a=rec]', card).onclick = (e) => record(e.target, $('.rec-say', card), put2);
      }
      $('[data-a=cut]', card).onclick = () => { p.dots.splice(at, 1); at = -1; draw(); };
      if (focus) el('name').focus({ preventScroll: true });
    }
    $('#pic-pano', host).onchange = (e) => { if (e.target.checked) p.pano = true; else delete p.pano; draw(); };
    $('[data-a=try]', host).onclick = (e) => { preview = !preview; e.target.setAttribute('aria-pressed', preview); e.target.textContent = preview ? 'Back to editing' : 'Try as a student'; draw(); };
    $('[data-a=save]', host).onclick = () => {
      if (recorder) { bad('Stop the recording first.'); return; }
      const wrong = p.dots.findIndex((d) => (d.kind || kindOf(d)) === 'link' && d[4] && !readLink(d[4])), open = p.dots.findIndex((d) => d[5]?.q && (!d[5].q.text || d[5].q.options.length < 2));
      if (wrong >= 0 || open >= 0) { at = wrong >= 0 ? wrong : open; preview = false; draw(); bad(wrong >= 0 ? `Check the link of dot ${at + 1}.` : `Dot ${at + 1} needs a question and at least two choices.`); return; }
      p.title = $('#pic-title', host).value.trim() || 'Picture';
      // Array.from drops what the form kept on the side
      delete p.for;
      put('pictures', { ...p, ...forWhom(), dots: p.dots.filter((d) => d[2].trim() || d[3].trim() || d[4] || Object.keys(d[5] || {}).length).map((d) => Array.from(d)) });
      all();
    };
    $('[data-a=cancel]', host).onclick = all;
    draw();
  }
  const off = watch('pictures', () => { if (!editing) all(); });
  all();
  return { destroy() { off(); dropRecord(); shown?.destroy(); } };
}

let recorder = null;
/** Switches the microphone off when the teacher leaves, the sound is not kept. */
function dropRecord() { if (recorder) { recorder.dropped = true; recorder.stop(); } }
/** Records the voice of the teacher. The second press or 40 seconds stop it. */
async function record(b, say, done) {
  if (b.rec) { b.rec.stop(); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { say.textContent = 'The browser did not allow the microphone.'; return; }
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((t) => window.MediaRecorder?.isTypeSupported(t)), parts = []; // every phone plays mp4
  if (!b.isConnected) { stream.getTracks().forEach((t) => t.stop()); return; } // the teacher has left while the browser was asking
  const rec = b.rec = recorder = new MediaRecorder(stream, { ...(type && { mimeType: type }), audioBitsPerSecond: 32000 });
  rec.ondataavailable = (e) => parts.push(e.data);
  rec.onstop = () => { clearTimeout(late); b.rec = recorder = null; b.textContent = 'Record'; stream.getTracks().forEach((t) => t.stop()); if (!rec.dropped) done(new Blob(parts, { type: rec.mimeType.split(';')[0] })); };
  const late = setTimeout(() => rec.state === 'recording' && rec.stop(), 40000);
  rec.start(); b.textContent = 'Stop'; say.textContent = 'Recording…';
}

/** Makes a photo small enough for the database: 1280 px and about 300 KB, a 360° photo 2400 px and about 700 KB. */
async function shrink(file) {
  const img = await createImageBitmap(file), pano = Math.abs(img.width / img.height - 2) < 0.03 && img.width >= 1800, k = Math.min(1, (pano ? 2400 : 1280) / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  let q = 0.82, src = c.toDataURL('image/jpeg', q);
  while (src.length > (pano ? 950000 : 420000) && q > 0.35) { q -= 0.12; src = c.toDataURL('image/jpeg', q); }
  return { src, pano };
}
