// Vibe coding: a student writes a prompt for any AI, pastes its code here, sees the work and sends it to the teacher.
//   works/<student>/<topic>   { name, title, topicName, at }   the list, small
//   codes/<student>/<topic>   { code, prompt }                 the work itself, downloaded only when somebody opens it
// The site does not talk to the AI. The code runs in a closed frame, see sandbox.js.
import { $, $$, askBin, esc, icon } from './ui.js';
import { currentUser, follow, now, read, write } from './store.js';
import { keyOf } from '../solids/topics.js';
import { dueText } from './progress.js';
import { codeFrom, runCode } from './sandbox.js';
import { face, heading, nothing } from './topic.js';

const PROMPT = 3000;

/** The place where a work runs, with its errors under it. Used by the student and by the teacher. */
function stage(host, { fix = false } = {}) {
  host.innerHTML = `<div class="run-place"><p class="muted">The work appears here.</p></div><div class="run-say" role="status"></div>`;
  let run = null, code = '', errors = [];
  const place = $('.run-place', host), say = $('.run-say', host);
  const line = (cls, text) => { const p = document.createElement('p'); p.className = cls; p.textContent = text; return p; };
  const show = () => {
    say.replaceChildren(...errors.slice(0, 3).map((x) => line('error', x)));
    if (!fix || !errors.length) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn soft'; b.textContent = 'Copy the error for the AI';
    b.onclick = () => copy(b, `Your code has this problem:\n${errors.slice(0, 3).join('\n')}\nCorrect it and give me the whole HTML file again.`);
    say.append(b);
  };
  const add = (text) => { if (!errors.includes(text)) { errors.push(text); show(); } };
  const stop = () => { run?.stop(); run = null; };
  return {
    start(next = code) {
      stop(); code = next; errors = []; say.replaceChildren();
      run = runCode(place, code, (kind, text) => {
        if (kind === 'error') add(text);
        if (kind === 'file') add(`This file did not open: ${text}`);
        if (kind === 'blocked') add(`The work asks for something from the internet, and that is closed here: ${text}. Everything must be inside the HTML file.`);
        if (kind === 'say' && text && !errors.length) say.replaceChildren(line('', text));
      });
    },
    stop() { stop(); place.innerHTML = '<p class="muted">Stopped. Press Run to start it again.</p>'; },
    destroy: stop
  };
}

async function copy(button, text) {
  const was = button.textContent;
  try { await navigator.clipboard.writeText(text); button.textContent = 'Copied'; } catch { button.textContent = 'Not copied. Select the text and copy it.'; }
  setTimeout(() => { button.textContent = was; }, 1800);
}

// ---------- the tab of a topic ----------
export function mountVibe(host, { id, title }) {
  const user = currentUser(), teacher = user.role === 'teacher', key = keyOf(id), at = `${user.id}/${key}`, box = `mathlab-vibe:${at}`;
  let sent = null, gone = false, ran = '';
  host.innerHTML = `<div class="vibe"><section class="card stack">
      ${heading('spark', 'lilac', 'Make it with AI')}
      <p class="muted">Think of something about this topic: a figure that moves, a graph, a small game. Ask any AI to write it, for example ChatGPT or Gemini, and run the code here.</p>
      <label class="field"><span>1. Write your prompt</span><textarea name="prompt" maxlength="${PROMPT}" rows="3" placeholder="Say what you want to see and what can move. Ask for one HTML file."></textarea></label>
      <p><button type="button" class="btn" data-a="copy">Copy the prompt</button></p>
      <label class="field"><span>2. Paste the code from the AI</span><textarea name="code" class="code" rows="6" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea></label>
      <p class="row"><button type="button" class="btn main" data-a="run">${icon('play')}Run</button><button type="button" class="btn" data-a="stop" hidden>Stop</button></p>
      <p class="error" data-e="code" role="alert"></p>
    </section>
    <section class="card stack vibe-see"><div class="vibe-stage"></div>
      <div class="vibe-send" hidden>${teacher ? '<p class="muted">Students see here the button that sends the work to you. You find the works in Students, Vibe coding.</p>' : `<label class="field"><span>3. Name your work and send it to your teacher</span><input type="text" name="title" maxlength="80"></label>
      <p class="small muted">First check the numbers. Do they agree with the formulas of this topic?</p>
      <p class="row"><button type="button" class="btn main" data-a="send">Send</button><span class="muted small" data-e="sent" role="status"></span></p><p class="error" data-e="send" role="alert"></p>`}</div>
    </section></div>`;
  const el = (n) => $(`[name=${n}]`, host), act = (n) => $(`[data-a=${n}]`, host), note = (n, text) => { const e = $(`[data-e=${n}]`, host); if (e) e.textContent = text; };
  const place = stage($('.vibe-stage', host), { fix: true });
  const values = () => ({ prompt: el('prompt').value, code: el('code').value, title: el('title')?.value || '' });
  let timer = 0;
  const keep = () => { clearTimeout(timer); try { localStorage.setItem(box, JSON.stringify(values())); } catch { /* the storage is full or closed */ } };
  const fill = (v) => { for (const n of ['prompt', 'code', 'title']) if (el(n) && typeof v?.[n] === 'string') el(n).value = v[n]; };
  const told = () => { note('sent', sent ? `Sent ${dueText(sent.at)}.` : ''); if (act('send')) act('send').textContent = sent ? 'Send again' : 'Send'; };

  let draft = null;
  try { draft = JSON.parse(localStorage.getItem(box)); } catch { /* a broken draft */ }
  fill(draft);
  // the work that is already sent comes back on another computer too
  if (!teacher) (async () => {
    try {
      const old = await read(`works/${at}`);
      if (!old || gone) return;
      sent = old; told();
      const own = values();
      if (own.prompt || own.code) return;
      const full = await read(`codes/${at}`), late = values();
      if (gone || late.prompt || late.code) return;
      fill({ ...full, title: old.title });
    } catch (err) { console.warn('works', err.code || err.message); }
  })();

  host.oninput = () => { clearTimeout(timer); timer = setTimeout(keep, 500); };
  act('copy').onclick = () => { if (el('prompt').value.trim()) copy(act('copy'), el('prompt').value.trim()); else el('prompt').focus(); };
  act('run').onclick = () => {
    const { code, error } = codeFrom(el('code').value);
    note('code', error || '');
    if (error) return;
    keep(); ran = code; place.start(code);
    act('stop').hidden = false; $('.vibe-send', host).hidden = false;
    if (innerWidth <= 980) $('.vibe-see', host).scrollIntoView({ block: 'start' });
  };
  act('stop').onclick = () => { place.stop(); act('stop').hidden = true; };
  if (act('send')) act('send').onclick = async () => {
    const name = el('title').value.trim();
    note('send', name ? '' : 'Give your work a name.');
    if (!name) { el('title').focus(); return; }
    if (codeFrom(el('code').value).code !== ran) { note('send', 'The code has changed. Run it first.'); return; }
    act('send').disabled = true;
    const record = { name: user.name.slice(0, 100), title: name.slice(0, 80), topicName: title.slice(0, 200), at: now() };
    const ok = await write({ [`works/${at}`]: record, [`codes/${at}`]: { code: ran, prompt: el('prompt').value.trim().slice(0, PROMPT) } });
    if (gone) return;
    act('send').disabled = false;
    if (ok) { sent = record; told(); keep(); } else note('send', 'It was not sent. Your work stays in this browser. Try again later.');
  };
  return { destroy() { gone = true; keep(); place.destroy(); } };
}

// ---------- the works of a group, for the teacher ----------
/** `who()` gives the students of the group: [{ id, name }]. */
export function worksList(host, who) {
  let all = {}, shut = false, topic = '';
  const rows = () => { const names = new Map(who().map((s) => [s.id, s.name])); return Object.entries(all).filter(([id]) => names.has(id)).flatMap(([id, x]) => Object.entries(x || {}).map(([key, w]) => ({ id, key, at: +w.at || 0, title: String(w.title || 'Work'), topicName: String(w.topicName || ''), name: names.get(id) }))).sort((a, b) => b.at - a.at); };
  const draw = () => {
    if (host.contains(document.activeElement) && document.activeElement.matches('select')) return;
    const list = rows(), topics = [...new Map(list.map((w) => [w.key, w.topicName])).entries()].sort((a, b) => a[1].localeCompare(b[1])), some = list.filter((w) => !topic || w.key === topic);
    if (shut) { host.innerHTML = '<div class="card"><p class="error">This page needs the new access rules. Publish the text of firebase-rules.json in Firebase: Realtime Database, Rules.</p></div>'; return; }
    if (!list.length) { host.innerHTML = `<div class="card">${nothing('spark', 'lilac', 'No works yet. Students open a topic, then Vibe coding, and send what they made with AI.')}</div>`; return; }
    host.innerHTML = `<div class="row"><label class="row"><span>Topic</span><select><option value="">All topics</option>${topics.map(([k, n]) => `<option value="${esc(k)}"${k === topic ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>
      <div class="card works"><ul class="people">${some.map((w, i) => `<li><button type="button" data-i="${i}">${face(w.name)}<span class="grow"><b>${esc(w.title)}</b><span class="small muted">${esc(w.name)}. ${esc(w.topicName)}, ${esc(dueText(w.at))}</span></span>${icon('next')}</button></li>`).join('')}</ul></div>`;
    $('select', host).onchange = (e) => { topic = e.target.value; e.target.blur(); draw(); };
    $$('[data-i]', host).forEach((b) => { b.onclick = () => openWork(some[+b.dataset.i]); });
  };
  const off = follow('works', (v, err) => { shut = Boolean(err); all = v || {}; draw(); });
  draw();
  return { draw, destroy: off };
}

async function openWork(w) {
  const box = document.createElement('dialog');
  box.className = 'window work'; box.setAttribute('aria-label', w.title);
  box.innerHTML = `<div class="window-top"><div class="grow"><h2>${esc(w.title)}</h2><p class="muted">${esc(w.name)}. ${esc(w.topicName)}</p></div><button type="button" class="btn" data-a="close">Close</button></div>
    <div class="window-body stack"><p class="muted">Loading the work…</p></div>`;
  document.body.append(box);
  let place = null, gone = false;
  box.onclose = () => { gone = true; place?.destroy(); box.remove(); };
  $('[data-a=close]', box).onclick = () => box.close();
  box.showModal();
  const full = await read(`codes/${w.id}/${w.key}`).catch(() => null), body = $('.window-body', box);
  if (gone) return;
  const { code, error } = codeFrom(full?.code);
  if (error) { body.innerHTML = '<p class="error">This work did not open. It may be removed.</p>'; return; }
  body.innerHTML = `<div class="vibe-stage"></div><p class="row"><button type="button" class="btn main" data-a="run">${icon('play')}Run</button><button type="button" class="btn" data-a="stop" hidden>Stop</button><span class="grow"></span><button type="button" class="btn only danger" data-a="bin" aria-label="Remove the work">${icon('bin')}</button></p><p class="error" role="alert"></p>
    <details open><summary>The prompt</summary><p class="work-text"></p></details><details><summary>The code</summary><pre class="work-text"></pre></details>`;
  $('p.work-text', body).textContent = full.prompt || 'The student did not write it here.';
  $('pre', body).textContent = code;
  place = stage($('.vibe-stage', body));
  $('.run-place', body).innerHTML = '<p class="muted">Press Run. The code of the student works in a closed window: it cannot see your account.</p>';
  $('[data-a=run]', body).onclick = () => { place.start(code); $('[data-a=stop]', body).hidden = false; };
  $('[data-a=stop]', body).onclick = (e) => { place.stop(); e.currentTarget.hidden = true; };
  $('[data-a=bin]', body).onclick = (e) => askBin(e.currentTarget, async () => { if (await write({ [`works/${w.id}/${w.key}`]: null, [`codes/${w.id}/${w.key}`]: null })) box.close(); else $('.error[role]', body).textContent = 'It was not removed. Check the internet and try again.'; });
}
