// The AI chat on the teacher page.
import { $, esc } from './ui.js';
import { list, watch } from './store.js';
import { saveQuestion } from '../solids/questions.js';
import { ask, said as textOf, checkedQuestions, fill, notesFor, recent, why, withoutAI } from './ai.js';

const IDEAS = ['Explain this topic in simple words', 'Write 3 questions with answers', 'What mistakes did my class make?', 'Plan a 10-minute activity for my class'];

/** Shows the simple Markdown of the AI: paragraphs, lists, headings, tables and bold text. */
export function format(text) {
  const bold = (s) => esc(s).replace(/\*\*\*?(.+?)\*?\*\*/g, '<b>$1</b>').replace(/\*\*/g, '') // "**" without a pair is not shown
    .replace(/(^|[\s(>"«])\*(?=\S)([^*]*[^*\s])\*(?![\wа-я*])/gi, '$1<i>$2</i>').replace(/^\*(?=[^\s*])([^*]*)$/, '$1').replace(/`([^`]+)`/g, '$1').replace(/(?<![\w])([A-Za-z])_([A-Za-z0-9]|[а-яәғқңөұүһі]+)(?![\wа-яәғқңөұүһі])/gi, '$1<sub>$2</sub>');
  let html = '', open = '', gap = false, para = [], rows = [];
  const flush = () => {
    if (para.length) html += `<p>${para.join('<br>')}</p>`;
    if (rows.length) html += `<div class="scroll"><table>${rows.map((r, i) => `<tr>${r.map((c) => `<${i ? 'td' : 'th'}>${bold(c)}</${i ? 'td' : 'th'}>`).join('')}</tr>`).join('')}</table></div>`;
    para = []; rows = [];
  };
  const close = () => { flush(); if (open) html += `</li></${open}>`; open = ''; };
  for (const line of text.split('\n')) {
    const s = line.trim(), item = /^(?:(\d+)[.)]|[-*•])\s+(.*)$/.exec(s), head = /^#{1,6}\s+(.*)$/.exec(s), inside = /^\s{2,}/.test(line);
    if (!s) { flush(); gap = true; continue; }
    if (/^[-*_]{3,}$/.test(s)) close();
    else if (head) { close(); html += `<h3>${bold(head[1].replace(/\*\*/g, ''))}</h3>`; }
    else if (/^\|.*\|$/.test(s)) { if (!/^\|[\s:|-]+\|$/.test(s)) rows.push(s.slice(1, -1).split('|').map((c) => c.trim())); }
    else if (item && !(open === 'ol' && !item[1])) {
      const tag = item[1] ? 'ol' : 'ul';
      if (open === tag) { flush(); html += '</li>'; } else { close(); html += tag === 'ol' ? `<ol start="${Number(item[1])}">` : '<ul>'; open = tag; }
      html += `<li${item[1] ? ` value="${Number(item[1])}"` : ''}>${bold(item[2])}`;
    } else {
      if (open && gap && !inside) close(); // text after an empty line does not belong to the list
      para.push(bold(item ? `• ${item[2]}` : s));
    }
    gap = false;
  }
  close();
  return html;
}

// signs and powers stay, because x⁴ and x⁵ are different questions
const same = (s) => s.toLowerCase().replace(/[‐‑–−]/g, '-').replace(/[^a-zа-я0-9π²³¹⁰⁴-⁹⁻₀-₉ˣ+\-/√]/g, '');
/** Every group and every topic has its own talk: { key, talk, busy, draft, problem }. An answer that comes late goes to its own talk. */
const talks = new Map();
let shown = null, draw = () => {}; // the talk on the screen
function talkOf(key) {
  if (!talks.has(key)) {
    let talk = [];
    try { talk = JSON.parse(sessionStorage.getItem(key)) || []; } catch { /* a new talk */ }
    talks.set(key, { key, talk, busy: false, draft: '', problem: '' });
  }
  return talks.get(key);
}
const keep = (c) => { try { sessionStorage.setItem(c.key, JSON.stringify(c.talk.slice(-30))); } catch { /* the chat still works, it is only not kept */ } };

/** Draws the chat for a topic and a group. Returns a function that switches it off. */
export function chat(host, topic, user, group = '') {
  const c = shown = talkOf(`mathlab:chat:${user.id}:${group}:${topic.id}`);
  host.innerHTML = `<section class="card chat"><div class="talk" role="log" aria-live="polite"></div><p class="error" role="alert"></p>
    <form><textarea rows="1" maxlength="3000" aria-label="Message" placeholder="Write a message"></textarea><button class="btn main">Send</button><button type="button" class="btn" id="new">New chat</button></form></section>`;
  const box = $('.talk', host), input = $('textarea', host);
  const grow = () => { input.style.height = 'auto'; input.style.height = `${Math.min(input.scrollHeight + 2, 160)}px`; };

  draw = () => {
    box.innerHTML = c.talk.length ? '' : `<div class="hello"><p>What do you need for the lesson?</p><div>${IDEAS.map((t) => `<button type="button" class="btn">${t}</button>`).join('')}</div></div>`;
    box.querySelectorAll('.hello .btn').forEach((b) => { b.onclick = () => send(b.textContent); });
    for (const m of c.talk) {
      const el = document.createElement('div');
      el.className = `msg ${m.role === 'user' ? 'me' : 'ai'}`;
      if (m.role === 'user') el.textContent = m.content;
      else {
        el.innerHTML = format(m.content) + (m.check ? `<p class="warn">Check this calculation: ${esc(m.check.join('; '))}</p>` : '');
        const saved = new Set(list('questions').filter((q) => !q.deleted).map((q) => q.id)), left = (m.questions || []).filter((q) => !saved.has(q.id));
        if (left.length) {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'btn'; b.textContent = left.length === 1 ? 'Save to Questions' : `Save ${left.length} questions to Questions`;
          b.onclick = () => { left.forEach((q, i) => saveQuestion({ ...q, at: Date.now() + i })); b.replaceWith('Saved'); };
          el.append(b);
        }
      }
      box.append(el);
    }
    if (c.busy) box.insertAdjacentHTML('beforeend', '<div class="msg ai"><div class="wait" role="status" aria-label="The AI is writing"><i></i><i></i><i></i></div></div>');
    $('.error', host).textContent = c.problem;
    $('form .main', host).disabled = $('#new', host).disabled = c.busy;
    if (input.value !== c.draft) { input.value = c.draft; grow(); }
    // a long answer starts at its first line
    const last = box.lastElementChild;
    if (c.talk.length) box.scrollTop = c.talk.at(-1).role === 'assistant' ? last.offsetTop - box.offsetTop - 14 : box.scrollHeight;
  };

  async function send(raw) {
    const text = raw.trim();
    if (!text || c.busy) return;
    c.talk.push({ role: 'user', content: text }); c.draft = ''; c.problem = ''; c.busy = true; draw();
    try {
      for (let i = 0; i < 15 && !list('answers').length; i++) await new Promise((ok) => setTimeout(ok, 80)); // the answers of the class may still be on the way
      const before = same(c.talk.filter((m) => m.role === 'assistant').map((m) => m.content).join(' ')), old = (q) => Number(before.includes(same(textOf(q))));
      const fresh = checkedQuestions(topic).sort((a, b) => old(a) - old(b)), said = recent(c.talk), // new questions come first
        ready = withoutAI(text, topic, Boolean(c.talk.at(-2)?.questions));
      const { text: raw, check } = ready ? { text: ready } : await ask(said, notesFor(topic, fresh, said)), { text: answer, used: put } = fill(raw, topic, fresh), flat = same(answer);
      const used = fresh.filter((q) => put.includes(q) || flat.includes(same(textOf(q).replace(/ Round to 2 decimal places\.$/, ''))));
      c.talk.push({ role: 'assistant', content: answer, ...(check && { check }), ...(used.length && { questions: used }) });
      keep(c);
    } catch (err) {
      console.error(err);
      c.talk.pop(); c.draft = text; c.problem = why(err);
    }
    c.busy = false; if (shown === c) draw();
  }

  input.oninput = () => { c.draft = input.value; grow(); };
  input.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(input.value); } };
  $('form', host).onsubmit = (e) => { e.preventDefault(); send(input.value); };
  $('#new', host).onclick = () => { c.talk = []; c.draft = ''; c.problem = ''; keep(c); draw(); input.focus(); };
  draw(); grow();
  const off = watch('answers', () => {}); // the answers of the class are loaded in advance
  return () => { off(); shown = null; draw = () => {}; };
}
