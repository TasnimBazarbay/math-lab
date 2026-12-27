// Vibe coding: a student writes a prompt for any AI, pastes its code here, sees the work and sends it to the teacher.
// The figure is always real 3D: scene3d.js gives the scene, the AI or the student writes only the figure.
//   works/<student>/<topic>   { name, title, topicName, at }   the list, small
//   codes/<student>/<topic>   { code, prompt }                 the work itself, downloaded only when somebody opens it
// The site does not talk to the AI. The code runs in a closed frame, see sandbox.js.
import { $, $$, askBin, esc, icon } from './ui.js';
import { currentUser, follow, now, read, write } from './store.js';
import { keyOf } from '../solids/topics.js';
import { dueText } from './progress.js';
import { codeFrom, runCode } from './sandbox.js';
import { examplesFor } from './vibe-examples.js';
import { face, heading, nothing } from './topic.js';

const PROMPT = 3000;
/** Goes to the AI after the prompt of the student. The idea is always from the student, this only says what our scene understands. */
const noteFor = (title) => `Technical note. The maths topic is "${title}". Make a real 3D figure, not a flat picture. Give me only JavaScript with three.js in one code block, no HTML and no imports. My page already has THREE, scene, camera, renderer, light, a floor and turning with the mouse, so do not create them. Add figures with scene.add(...). The y axis goes up. The whole figure is about 4 to 8 units big. Two functions are ready: label("text", x, y, z) shows a short text, tick((t) => { ... }) runs in every frame, t is the time in seconds. Do not load any files.`;
const COMMANDS = [['box(4, 3, 2)', 'width, height, depth'], ['prism(6, 2, 5)', 'sides, radius of the base, height'], ['pyramid(4, 3, 5)', 'sides, radius of the base, height'], ['cylinder(2, 5)', 'radius, height'], ['cone(2, 5)', 'radius, height'], ['frustum(3, 1, 4)', 'two radii, height: a truncated cone'], ['sphere(3)', 'radius'], ['surface((x, y) => x * y / 3, 3)', 'the graph of two variables, from -3 to 3'], ['spin((x) => Math.sqrt(x), 0, 4)', 'a graph turns around the x axis'], ['curve((a) => [Math.cos(a), a / 5, Math.sin(a)], 0, 20)', 'a line in space'], ['line([0, 0, 0], [0, 5, 0])', 'from a point to a point'], ['point(1, 2, 0)', 'x, height, z'], ["label('h = 5', 0, 6, 0)", 'a text and its place'], ['tick((t) => { c.rotation.y = t; })', 'runs all the time: movement']];

/** The place where a work runs, with its errors under it. Used by the student and by the teacher. */
function stage(host, { fix = false, hints = true } = {}) {
  host.innerHTML = `<div class="run-place"><p class="muted">The figure appears here.</p></div><div class="run-foot"><p class="small muted">Drag to turn, use the wheel or two fingers to come closer.</p><button type="button" class="btn" data-a="full" hidden>Full screen</button></div><div class="run-say" role="status"></div>`;
  let run = null, code = '', errors = [], solid = false, timer = 0;
  const place = $('.run-place', host), say = $('.run-say', host), full = $('[data-a=full]', host);
  const line = (cls, text) => { const p = document.createElement('p'); p.className = cls; p.textContent = text; return p; };
  const forAI = (text, name) => { if (!fix) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'btn soft'; b.textContent = name; b.onclick = () => copy(b, text); say.append(b); };
  const show = () => { say.replaceChildren(...errors.slice(0, 3).map((x) => line('error', x))); forAI(`Your code has this problem:\n${errors.slice(0, 3).join('\n')}\nCorrect it and give me the whole code again.`, 'Copy the error for the AI'); };
  const add = (text) => { if (!errors.includes(text)) { errors.push(text); show(); } };
  const stop = () => { clearTimeout(timer); run?.stop(); run = null; };
  full.hidden = !place.requestFullscreen;
  full.onclick = () => place.requestFullscreen().catch(() => {});
  return {
    start(next = code) {
      stop(); code = next; errors = []; solid = false; say.replaceChildren();
      run = runCode(place, code, (kind, text) => {
        if (kind === '3d') solid = true;
        if (kind === 'error') add(text);
        if (kind === 'file') add(`This file did not open: ${text}`);
        if (kind === 'blocked') add(`The work asks for something from the internet, and that is closed here: ${text}. Everything must be inside the code.`);
        if (kind === 'empty' && !errors.length) add('The code works, but it does not add a figure to the scene. It needs scene.add(...).');
        if (kind === 'say' && text && !errors.length) say.replaceChildren(line('', text));
        if (kind === 'ready') timer = setTimeout(() => {
          if (solid || errors.length || !fix) return;
          say.replaceChildren(line('', 'This work is flat, not 3D.'));
          if (hints) forAI('This is flat. Make a real 3D figure with three.js instead. Give me the whole code again.', 'Copy this for the AI');
        }, 2500);
      });
    },
    shot: () => run?.shot() ?? '',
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
  const examples = examplesFor(id), ready = new Set(examples.map((x) => x[1].trim()));
  let sent = null, gone = false, ran = '', own = '';
  host.innerHTML = `<div class="vibe"><section class="card stack">
      ${heading('spark', 'lilac', 'Make a 3D figure')}
      <p class="muted">Turn code into a real 3D figure. Any AI can write the code, or write it yourself.</p>
      <label class="field"><span>1. Write your prompt</span><textarea name="prompt" maxlength="${PROMPT}" rows="3" placeholder="Which 3D figure do you want? What moves? What is written on it?"></textarea></label>
      <p><button type="button" class="btn" data-a="copy">Copy the prompt</button></p>
      <details class="vibe-more"><summary>What Math Lab adds to your prompt</summary><p class="small muted">A short technical note, so the AI gives a 3D figure that works here. Your idea stays as you wrote it.</p><p class="small work-text">${esc(noteFor(title))}</p></details>
      <label class="field"><span>2. Paste the code</span><textarea name="code" class="code" rows="6" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea></label>
      <p class="row"><button type="button" class="btn main" data-a="run">${icon('play')}Run</button><button type="button" class="btn" data-a="stop" hidden>Stop</button></p>
      <p class="error" data-e="code" role="alert"></p>
      <div class="vibe-try"><p class="small muted">Or start with an example and change it:</p><div class="row">${examples.map(([name], i) => `<button type="button" class="btn" data-x="${i}">${esc(name)}</button>`).join('')}<button type="button" class="btn soft" data-a="mine" hidden>Back to my code</button></div></div>
      <details class="vibe-more"><summary>Write it yourself, without an AI</summary><p class="small muted">Write the commands one under another in the field and press Run. The last word can be a colour: cone(2, 5, 'orange').</p><dl class="vibe-commands">${COMMANDS.map(([c, about]) => `<div><dt><code>${esc(c)}</code></dt><dd>${esc(about)}</dd></div>`).join('')}</dl></details>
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
      if (own.prompt || (own.code.trim() && !ready.has(own.code.trim()))) return;
      const full = await read(`codes/${at}`), late = values();
      if (gone || late.prompt || (late.code.trim() && !ready.has(late.code.trim()))) return;
      fill({ ...full, title: old.title }); go(false);
    } catch (err) { console.warn('works', err.code || err.message); }
  })();

  host.oninput = () => { clearTimeout(timer); timer = setTimeout(keep, 500); };
  act('copy').onclick = () => { if (el('prompt').value.trim()) copy(act('copy'), `${el('prompt').value.trim()}\n\n${noteFor(title)}`); else el('prompt').focus(); };
  const go = (look = true) => {
    const { code, error } = codeFrom(el('code').value);
    note('code', error || '');
    if (error) return;
    keep(); ran = code; place.start(code);
    act('stop').hidden = false; $('.vibe-send', host).hidden = false;
    if (look && innerWidth <= 980) $('.vibe-see', host).scrollIntoView({ block: 'start' });
  };
  act('run').onclick = () => go();
  $$('[data-x]', host).forEach((b) => { b.onclick = () => {
    const now = el('code').value;
    if (now.trim() && !ready.has(now.trim())) { own = now; act('mine').hidden = false; }
    el('code').value = examples[+b.dataset.x][1]; go();
  }; });
  act('mine').onclick = () => { el('code').value = own; act('mine').hidden = true; go(); };
  // the tab opens with something to look at: the own work or the example of this topic
  if (!el('code').value.trim()) el('code').value = examples[0][1];
  go(false);
  act('stop').onclick = () => { place.stop(); act('stop').hidden = true; };
  if (act('send')) act('send').onclick = async () => {
    const name = el('title').value.trim();
    note('send', name ? '' : 'Give your work a name.');
    if (!name) { el('title').focus(); return; }
    if (ready.has(ran)) { note('send', 'This is our example. Change it or make your own figure.'); return; }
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

// ---------- Vibe coding in a live lesson ----------
/**
 * The teacher gives a problem, the student decides what to build. No examples, no commands and no text added to the prompt here: finding the way is the task.
 * `old` is a promise of { text, code, prompt } or null, `send({ text, code, prompt, img })` → promise of true when the work is saved.
 */
export function mountTask(host, { place: spot, old, send }) {
  const box = `mathlab-vibe:${currentUser().id}/${spot}`;
  let ran = '', gone = false, timer = 0;
  host.innerHTML = `<div class="vibe"><section class="card stack">
      <label class="field"><span>1. Your prompt for any AI</span><textarea name="prompt" maxlength="${PROMPT}" rows="4" placeholder="Think first: what must the figure be?"></textarea></label>
      <p><button type="button" class="btn" data-a="copy">Copy the prompt</button></p>
      <label class="field"><span>2. The code</span><textarea name="code" class="code" rows="7" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea></label>
      <p class="row"><button type="button" class="btn main" data-a="run">${icon('play')}Run</button></p><p class="error" data-e="code" role="alert"></p>
    </section>
    <section class="card stack vibe-see"><div class="vibe-stage"></div>
      <div class="vibe-send"><label class="field"><span>3. Why does your figure answer the question?</span><textarea name="text" maxlength="300" rows="2"></textarea></label>
      <p class="row"><button type="button" class="btn main" data-a="send">Send</button></p><p class="error" data-e="send" role="alert"></p></div>
    </section></div>`;
  const el = (n) => $(`[name=${n}]`, host), act = (n) => $(`[data-a=${n}]`, host), note = (n, text) => { $(`[data-e=${n}]`, host).textContent = text; };
  const view = stage($('.vibe-stage', host), { fix: true, hints: false }), names = ['prompt', 'code', 'text'];
  const keep = () => { clearTimeout(timer); try { localStorage.setItem(box, JSON.stringify(Object.fromEntries(names.map((n) => [n, el(n).value])))); } catch { /* the storage is full or closed */ } };
  const fill = (v) => names.forEach((n) => { if (typeof v?.[n] === 'string' && !el(n).value) el(n).value = v[n]; });
  try { fill(JSON.parse(localStorage.getItem(box))); } catch { /* a broken draft */ }
  old.then((v) => { if (gone || !v) return; fill(v); act('send').textContent = 'Send again'; });
  host.oninput = () => { clearTimeout(timer); timer = setTimeout(keep, 500); };
  act('copy').onclick = () => { const text = el('prompt').value.trim(); if (text) copy(act('copy'), text); else el('prompt').focus(); };
  const go = () => {
    const { code, error } = codeFrom(el('code').value);
    note('code', error || '');
    if (error) return false;
    keep(); ran = code; view.start(code); return true;
  };
  act('run').onclick = () => { if (go() && innerWidth <= 980) $('.vibe-see', host).scrollIntoView({ block: 'start' }); };
  act('send').onclick = async () => {
    const text = el('text').value.trim(), { code } = codeFrom(el('code').value);
    note('send', !code || code !== ran ? 'Run your code first and look at the figure.' : text ? '' : 'Write in one sentence why your figure answers the question.');
    if (!code || code !== ran) return;
    if (!text) { el('text').focus(); return; }
    act('send').disabled = true;
    const ok = await send({ text, code, prompt: el('prompt').value.trim(), img: await view.shot() });
    if (gone) return;
    act('send').disabled = false; keep();
    if (ok) act('send').textContent = 'Send again';
  };
  return { destroy() { gone = true; keep(); view.destroy(); } };
}

// ---------- the works of a group, for the teacher ----------
/** `who()` gives the students of the group: [{ id, name }]. */
export function worksList(host, who) {
  let all = {}, shut = false, topic = '';
  const rows = () => { const names = new Map(who().map((s) => [s.id, s.name])); return Object.entries(all).filter(([id]) => names.has(id)).flatMap(([id, x]) => Object.entries(x || {}).map(([key, w]) => ({ id, key, at: +w.at || 0, title: String(w.title || 'Work'), topicName: String(w.topicName || ''), name: names.get(id) }))).sort((a, b) => b.at - a.at); };
  const draw = () => {
    if (host.contains(document.activeElement) && document.activeElement.matches('select')) return;
    const list = rows(), topics = [...new Map(list.map((w) => [w.topicName, w.topicName])).entries()].sort((a, b) => a[1].localeCompare(b[1])), some = list.filter((w) => !topic || w.topicName === topic);
    if (shut) { host.innerHTML = '<div class="card"><p class="error">This page needs the new access rules. Publish the text of firebase-rules.json in Firebase: Realtime Database, Rules.</p></div>'; return; }
    if (!list.length) { host.innerHTML = `<div class="card">${nothing('spark', 'lilac', 'No works yet. Students open a topic, then Vibe coding, and send their 3D figures.')}</div>`; return; }
    host.innerHTML = `<div class="row"><label class="row"><span>Topic</span><select><option value="">All topics</option>${topics.map(([k, n]) => `<option value="${esc(k)}"${k === topic ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>
      <div class="card works"><ul class="people">${some.map((w, i) => `<li><button type="button" data-i="${i}">${face(w.name)}<span class="grow"><b>${esc(w.title)}</b><span class="small muted">${esc(w.name)}. ${esc(w.topicName)}, ${esc(dueText(w.at))}</span></span>${icon('next')}</button></li>`).join('')}</ul></div>`;
    $('select', host).onchange = (e) => { topic = e.target.value; e.target.blur(); draw(); };
    $$('[data-i]', host).forEach((b) => { b.onclick = () => {
      const w = some[+b.dataset.i];
      openWork({ title: w.title, about: `${w.name}. ${w.topicName}`, prompt: true, load: () => read(`codes/${w.id}/${w.key}`), remove: () => write({ [`works/${w.id}/${w.key}`]: null, [`codes/${w.id}/${w.key}`]: null }) });
    }; });
  };
  const off = follow('works', (v, err) => { shut = Boolean(err); all = v || {}; draw(); });
  draw();
  return { draw, destroy: off };
}

/** A work in a window. `load()` → promise of { code, prompt }, `prompt`: show also the prompt and the code, `remove()` → promise of true */
export async function openWork(w) {
  const box = document.createElement('dialog');
  box.className = 'window work'; box.setAttribute('aria-label', w.title);
  box.innerHTML = `<div class="window-top"><div class="grow"><h2>${esc(w.title)}</h2><p class="muted">${esc(w.about)}</p></div><button type="button" class="btn" data-a="close">Close</button></div>
    <div class="window-body stack"><p class="muted">Loading the work…</p></div>`;
  document.body.append(box);
  let place = null, gone = false;
  box.onclose = () => { gone = true; place?.destroy(); box.remove(); };
  $('[data-a=close]', box).onclick = () => box.close();
  box.showModal();
  const full = await Promise.resolve(w.load()).catch(() => null), body = $('.window-body', box);
  if (gone) return;
  const { code, error } = codeFrom(full?.code);
  if (error) { body.innerHTML = '<p class="error">This work did not open. It may be removed.</p>'; return; }
  body.innerHTML = `<div class="vibe-stage"></div><p class="row"><button type="button" class="btn main" data-a="run">${icon('play')}Run</button><button type="button" class="btn" data-a="stop" hidden>Stop</button><span class="grow"></span>${w.remove ? `<button type="button" class="btn only danger" data-a="bin" aria-label="Remove the work">${icon('bin')}</button>` : ''}</p><p class="error" role="alert"></p>
    ${w.prompt ? '<details open><summary>The prompt</summary><p class="work-text"></p></details><details><summary>The code</summary><pre class="work-text"></pre></details>' : ''}`;
  if (w.prompt) { $('p.work-text', body).textContent = full.prompt || 'The student did not write it here.'; $('pre', body).textContent = code; }
  place = stage($('.vibe-stage', body));
  $('[data-a=run]', body).onclick = () => { place.start(code); $('[data-a=stop]', body).hidden = false; };
  $('[data-a=stop]', body).onclick = (e) => { place.stop(); e.currentTarget.hidden = true; };
  $('[data-a=run]', body).click(); // the code works in a closed window, so it can start at once
  if (w.remove) $('[data-a=bin]', body).onclick = (e) => askBin(e.currentTarget, async () => { if (await w.remove()) box.close(); else $('.error[role]', body).textContent = 'It was not removed. Check the internet and try again.'; });
}
