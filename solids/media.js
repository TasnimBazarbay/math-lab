// Videos and links of a topic. Students see them in Learn. The teacher changes them there or on the teacher page.
import { AI_SERVER } from '../assets/config.js';
import { put, token, uid, watch } from '../assets/store.js';
import { watchGroups } from '../assets/groups.js';
import { audience, forTag, meet, sees } from '../assets/audience.js';
import { $, $$, askBin, esc, icon, safeUrl } from '../assets/ui.js';
import { materialsOf } from './questions.js';
import { videosOf } from './topics.js';

const ALLOW = 'autoplay; encrypted-media; fullscreen; picture-in-picture; clipboard-write';
/** 90, "90s", "1m30s" and "1h2m3s" → seconds */
const seconds = (t) => { const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(t || ''); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0; };
const at = (u, ...hosts) => hosts.some((h) => u.hostname === h || u.hostname.endsWith('.' + h));

/**
 * Understands a pasted link, also inside a text or an <iframe> code. Returns null when there is no link.
 * → { kind, name, url, shape: 'wide' | 'tall' | 'link', src?, id?, short?, page? }
 * `short` links must be opened by the server first. `page` is a page of a video site without one video.
 */
export function readLink(raw) {
  const text = String(raw || '').trim(), found = /https?:\/\/[^\s"'<>]+/i.exec(text)?.[0] || (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(text) ? `https://${text}` : '');
  const url = safeUrl(found);
  if (!url) return null;
  const u = new URL(url), path = u.pathname, make = (kind, name, shape, src, more) => ({ kind, name, shape, src, url, ...more });
  if (at(u, 'youtube.com', 'youtube-nocookie.com', 'youtu.be')) {
    const id = (at(u, 'youtu.be') ? path.slice(1) : u.searchParams.get('v') || /^\/(?:shorts|embed|live|v)\/([\w-]+)/.exec(path)?.[1] || '').slice(0, 11), tall = path.startsWith('/shorts/');
    const start = seconds(u.searchParams.get('t') || u.searchParams.get('start') || /[#&]t=(\w+)/.exec(u.hash)?.[1]), end = seconds(u.searchParams.get('end')), part = [start && `start=${start}`, end > start && `end=${end}`].filter(Boolean).join('&'); // the video starts at the moment in the link
    return /^[\w-]{11}$/.test(id) ? make('youtube', tall ? 'YouTube Short' : 'YouTube video', tall ? 'tall' : 'wide', `https://www.youtube-nocookie.com/embed/${id}${part && `?${part}`}`, { id, start }) : make('link', 'YouTube', 'link', '', { page: true });
  }
  if (at(u, 'tiktok.com')) {
    const id = /\/(?:video|v|embed\/v2|player\/v1)\/(\d{8,25})/.exec(path)?.[1];
    if (id) return make('tiktok', 'TikTok video', 'tall', `https://www.tiktok.com/player/v1/${id}?rel=0`, { id });
    return make('link', 'TikTok', 'link', '', /^(vm|vt)\./.test(u.hostname) || path.startsWith('/t/') ? { short: true } : { page: true });
  }
  if (at(u, 'instagram.com')) {
    const [, type, id] = /\/(p|reel|reels|tv)\/([\w-]{5,40})/.exec(path) || [];
    if (id && !path.startsWith('/share/')) return make('instagram', type === 'p' ? 'Instagram post' : 'Instagram video', 'tall', `https://www.instagram.com/${type === 'reels' ? 'reel' : type}/${id}/embed/`, { id });
    return make('link', 'Instagram', 'link', '', path.startsWith('/share/') ? { short: true } : { page: true });
  }
  if (at(u, 'vimeo.com')) { const id = /\/(\d{6,12})/.exec(path)?.[1]; if (id) return make('vimeo', 'Vimeo video', 'wide', `https://player.vimeo.com/video/${id}`, { id }); }
  if (at(u, 'drive.google.com')) { const id = /\/file\/d\/([\w-]{15,})/.exec(path)?.[1] || (/^[\w-]{15,}$/.test(u.searchParams.get('id') || '') ? u.searchParams.get('id') : ''); if (id) return make('drive', 'Google Drive file', 'wide', `https://drive.google.com/file/d/${id}/preview`, { id }); }
  if (at(u, 'docs.google.com')) { const [, type, id] = /\/(document|presentation|spreadsheets)\/d\/([\w-]{15,})/.exec(path) || []; if (id) return make('drive', { document: 'Google document', presentation: 'Google Slides', spreadsheets: 'Google table' }[type], 'wide', `https://docs.google.com/${type}/d/${id}/${type === 'presentation' ? 'embed' : 'preview'}`, { id }); }
  if (/\.(mp4|webm|m4v)$/i.test(path) && (u.protocol === 'https:' || u.origin === location.origin)) return make('file', 'Video file', 'wide', url);
  return make('link', u.hostname.replace(/^www\./, ''), 'link', '');
}

const readyOf = videosOf;
/** All videos and links of a topic, for a student only those for the own group: [{ id, url, title, by?, moment? }]. Until the teacher changes something it is the ready list. */
export const mediaOf = (topic) => allOf(topic).filter(sees);
function allOf(topic) {
  const m = materialsOf(topic.id);
  if (m.edited) return Object.values(m.media || {}).filter((x) => x && readLink(x.url));
  const old = [m.video && { id: 'old-video', url: m.video, title: 'Lesson from your teacher' }, ...topic.shorts.map((s) => m.shorts?.[s.id] && { id: `old-${s.id}`, url: m.shorts[s.id], title: s.title, moment: s.id })];
  return [...old.filter((x) => x && readLink(x.url)), ...readyOf(topic)];
}
const save = (topic, media) => put('materials', { ...materialsOf(topic.id), video: '', shorts: {}, media, edited: true });
/** The video that the teacher put next to one animation. */
export const momentLink = (topic, moment) => { const x = mediaOf(topic).find((v) => v.moment === moment), link = x && readLink(x.url); return link?.src ? link : null; };

// Instagram tells the height of a post, so the post has no scroll bar inside
addEventListener('message', (e) => {
  if (e.origin !== 'https://www.instagram.com') return;
  try {
    const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data, height = Number(d?.details?.height);
    const el = d?.type === 'MEASURE' && height > 200 && height < 1500 && $$('.instagram iframe').find((x) => x.contentWindow === e.source);
    if (el) el.style.height = `${Math.ceil(height)}px`;
  } catch { /* another message */ }
});

/** `now` starts the video at once, it is used after a click. */
export function playerOf(link, title, now = false) {
  let el;
  if (link.kind === 'file') { el = document.createElement('video'); el.controls = true; el.playsInline = true; el.preload = 'metadata'; el.autoplay = now; } else { el = document.createElement('iframe'); el.loading = 'lazy'; el.allow = ALLOW; el.allowFullscreen = true; if (link.kind === 'instagram') el.scrolling = 'no'; }
  el.title = title;
  el.src = now && ['youtube', 'tiktok', 'vimeo'].includes(link.kind) ? `${link.src}${link.src.includes('?') ? '&' : '?'}autoplay=1` : link.src;
  return el;
}

function card(x, now) {
  const link = readLink(x.url), el = document.createElement('figure');
  el.className = `card video ${link.shape} ${link.kind}`;
  el.innerHTML = `<div class="play"></div><figcaption><b>${esc(x.title)}</b>${x.by ? `<span class="small muted">${esc(x.by)}</span>` : ''}<span><a class="btn soft" href="${esc(link.url)}" target="_blank" rel="noopener">${link.src ? `Open in ${{ youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram', vimeo: 'Vimeo', drive: 'Google' }[link.kind] || 'a new tab'}` : `Open ${esc(link.name)}`} ${icon('out')}</a></span></figcaption>`;
  const box = $('.play', el);
  if (!link.src) box.remove();
  else if ((link.kind === 'youtube' || x.cover) && !now) { // a light picture first, the player after a click
    box.innerHTML = `<button type="button" aria-label="Play: ${esc(x.title)}"><img src="${esc(x.cover || `https://i.ytimg.com/vi/${link.id}/hqdefault.jpg`)}" alt="" loading="lazy" width="480" height="270"><span>${icon('play')}</span></button>`;
    $('button', box).onclick = () => box.replaceChildren(playerOf(link, x.title, true));
  } else box.append(playerOf(link, x.title));
  return el;
}

/** YouTube tells the title of a video. Returns { title, by } or { problem } or {}. Instagram and TikTok do not tell it. */
async function about(link) {
  if (link.kind !== 'youtube') return {};
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${link.id}`)}`, { signal: AbortSignal.timeout(8000) });
    if (r.status === 401 || r.status === 403) return { problem: 'The author does not allow this video on other websites. Students can open it only with the link under it.' };
    if (r.status === 400 || r.status === 404) return { problem: 'This video was not found. It may be private or deleted.' };
    const d = await r.json();
    return r.ok ? { title: String(d.title || '').replace(/\s+/g, ' ').trim().slice(0, 90), by: String(d.author_name || '').slice(0, 60) } : {};
  } catch { return {}; }
}
/** vm.tiktok.com and other short links: our server finds the full address. */
async function longLink(url) {
  if (!AI_SERVER || !token) return null;
  try {
    const r = await fetch(AI_SERVER, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await token()}` }, body: JSON.stringify({ link: url }), signal: AbortSignal.timeout(12000) });
    const link = r.ok ? readLink((await r.json()).url) : null;
    return link?.src ? link : null;
  } catch { return null; }
}

const NOTE = {
  instagram: 'Look at the preview. If you do not see the post there, the account is private and students will not see it.',
  tiktok: 'Look at the preview. If you do not see the video there, it is private or deleted.',
  drive: 'In Google Drive set the access to "Anyone with the link", otherwise students cannot open it.',
  link: 'This website opens in a new tab.'
};

/** The list for students. With `edit` the teacher adds, renames, moves and removes. */
export function mountMedia(host, { topic, edit = false }) {
  let drawn = '', open = '';
  host.innerHTML = `${edit ? '<div class="adder"></div>' : ''}<div class="media"></div>`;
  const out = $('.media', host), places = (x) => `<option value="">With the other videos</option>${topic.shorts.map((s, i) => `<option value="${esc(s.id)}" ${x?.moment === s.id ? 'selected' : ''}>Next to animation ${i + 1}: ${esc(s.title)}</option>`).join('')}`;
  const placeOf = (x) => topic.shorts.findIndex((s) => s.id === x.moment);
  // one animation has one video for a group, the older one goes to the other videos
  const store = (list, x) => save(topic, list.map((v) => { const n = { ...v }; if (x?.moment && v.id !== x.id && v.moment === x.moment && meet(v, x)) delete n.moment; return n; }));

  function draw() {
    const all = mediaOf(topic), key = JSON.stringify([all, open]);
    if (key === drawn) return; // do not stop a video that somebody is watching
    drawn = key;
    const seen = edit ? all : all.filter((x) => placeOf(x) < 0), shape = (x) => readLink(x.url).shape;
    out.replaceChildren();
    for (const [kind, name] of [['wide', 'Videos'], ['tall', 'Short videos'], ['link', 'Links']]) {
      const part = seen.filter((x) => shape(x) === kind);
      if (!part.length) continue;
      const h = document.createElement('h3'), box = document.createElement('div');
      h.textContent = name; box.className = `videos ${kind}s`;
      part.forEach((x, i) => { const el = card(x); if (edit) tools(el, x, part[i - 1], part[i + 1]); box.append(el); });
      out.append(h, box);
    }
    if (!seen.length) out.innerHTML = `<p class="muted">${edit ? 'There are no videos in this topic. Paste a link above.' : 'Your teacher has not added videos to this topic yet.'}</p>`;
    if (edit) {
      const gone = readyOf(topic).filter((r) => !all.some((x) => x.id === r.id));
      if (gone.length) { const p = document.createElement('p'); p.innerHTML = `<button type="button" class="btn">Bring back ${gone.length} ready ${gone.length === 1 ? 'video' : 'videos'}</button>`; $('button', p).onclick = () => save(topic, [...mediaOf(topic), ...gone]); out.append(p); }
    }
  }

  function tools(el, x, before, after) {
    const row = document.createElement('div');
    row.className = 'media-edit';
    const n = placeOf(x);
    if (open === x.id) {
      row.innerHTML = `<form class="stack" novalidate><label class="field"><span>Title</span><input type="text" maxlength="90" name="title" value="${esc(x.title)}"></label>${readLink(x.url).src ? `<label class="field"><span>Where students see it</span><select name="moment">${places(x)}</select></label>` : ''}<div class="for-host"></div><div class="row"><button class="btn main">Save</button><button type="button" class="btn" data-a="cancel">Cancel</button></div></form>`;
      const f = $('form', row), forWhom = audience($('.for-host', row), x);
      f.onsubmit = (e) => {
        e.preventDefault();
        const { for: _, ...rest } = x, next = { ...rest, title: f.elements.title.value.trim() || x.title, ...forWhom() };
        if (f.elements.moment?.value) next.moment = f.elements.moment.value; else delete next.moment;
        open = '';
        store(mediaOf(topic).map((v) => (v.id === x.id ? next : v)), next); draw();
      };
      $('[data-a=cancel]', f).onclick = () => { open = ''; draw(); };
    } else {
      row.innerHTML = `${n < 0 ? '' : `<p><span class="tag">Next to animation ${n + 1}</span></p>`}<p>${forTag(x)}</p><div class="row"><button type="button" class="btn" data-a="edit">Edit</button><button type="button" class="btn only danger" data-a="del" aria-label="Remove: ${esc(x.title)}" title="Remove">${icon('bin')}</button><span class="grow"></span><button type="button" class="btn only" data-a="left" aria-label="Move earlier: ${esc(x.title)}" title="Move earlier" ${before ? '' : 'disabled'}>${icon('left')}</button><button type="button" class="btn only" data-a="right" aria-label="Move later: ${esc(x.title)}" title="Move later" ${after ? '' : 'disabled'}>${icon('next')}</button></div>`;
      $('[data-a=edit]', row).onclick = () => { open = x.id; draw(); $('.media-edit input', out)?.focus(); };
      $('[data-a=del]', row).onclick = (e) => { askBin(e.currentTarget, () => save(topic, mediaOf(topic).filter((v) => v.id !== x.id))); };
      const swap = (y) => () => { const all = mediaOf(topic), i = all.findIndex((v) => v.id === x.id), k = all.findIndex((v) => v.id === y.id); [all[i], all[k]] = [all[k], all[i]]; save(topic, all); };
      if (before) $('[data-a=left]', row).onclick = swap(before);
      if (after) $('[data-a=right]', row).onclick = swap(after);
    }
    el.append(row);
  }

  function adder(box) {
    let link = null, by = '', turn = 0, timer = 0, typed = false, forWhom = null;
    box.innerHTML = `<form class="card stack add" novalidate><label class="field"><span>Add a video or a link to this topic</span><input type="text" inputmode="url" name="url" autocomplete="off" placeholder="Paste a link here"></label>
      <p class="muted small">YouTube, Shorts, Instagram, TikTok, Google Drive, Google Slides and other websites. A video from your computer: upload it to YouTube or Google Drive and paste its link here. To start a YouTube video in the middle, press Share in YouTube and choose "Start at".</p>
      <p class="error" role="alert"></p><div class="found" hidden><div class="look"></div><div class="stack"><p class="state" role="status"></p><p class="small muted note"></p><label class="field"><span>Title</span><input type="text" name="title" maxlength="90" placeholder="Write a short title"></label>
      <label class="field place"><span>Where students see it</span><select name="moment">${places()}</select></label><div class="for-host"></div><div class="row"><button class="btn main">Add for students</button><button type="button" class="btn" data-a="cancel">Cancel</button></div></div></div></form><p class="saved" role="status"></p>`;
    const f = $('form', box), found = $('.found', f), error = $('.error', f), state = $('.state', f);
    const clear = () => { turn++; link = null; by = ''; typed = false; error.textContent = ''; found.hidden = true; $('.look', f).replaceChildren(); f.elements.title.value = ''; f.elements.moment.value = ''; forWhom = audience($('.for-host', f)); };
    async function look() {
      const raw = f.elements.url.value.trim();
      clear();
      if (!raw) return;
      const my = turn;
      let l = readLink(raw);
      if (!l) { error.textContent = 'This is not a link. Copy the whole address, for example https://youtu.be/…'; return; }
      if (l.short) {
        error.textContent = 'Opening the short link…';
        l = await longLink(l.url);
        if (my !== turn) return;
        if (!l) { error.textContent = 'This short link did not open. Open it in the browser, then copy the long address from the top of the browser.'; return; }
        error.textContent = '';
      }
      if (l.page) { error.textContent = `This link opens a page of ${l.name}, not one video. Open the video, press Share, then Copy link.`; return; }
      if (mediaOf(topic).some((x) => { const o = readLink(x.url); return l.id ? o.id === l.id && (o.start || 0) === (l.start || 0) : o.url === l.url; })) { error.textContent = 'This link is already in the list below.'; return; }
      link = l;
      found.hidden = false;
      found.dataset.shape = l.shape;
      state.innerHTML = `<span class="tag good">${l.src ? `${esc(l.name)} found` : esc(l.name)}</span>`;
      $('.note', f).textContent = l.start ? `The video starts at ${Math.floor(l.start / 60)}:${String(l.start % 60).padStart(2, '0')}.` : NOTE[l.kind] || '';
      $('.place', f).hidden = !l.src;
      if (l.src) { $('.look', f).className = `look ${l.shape} ${l.kind}`; $('.look', f).replaceChildren(playerOf(l, 'Preview')); }
      const info = await about(l);
      if (my !== turn) return;
      if (info.problem) $('.note', f).textContent = info.problem;
      if (info.title && !typed) f.elements.title.value = info.title;
      by = info.by || '';
    }
    f.elements.url.oninput = (e) => { $('.saved', box).textContent = ''; clearTimeout(timer); timer = setTimeout(look, e.inputType === 'insertFromPaste' ? 0 : 500); };
    f.elements.title.oninput = () => { typed = true; };
    $('[data-a=cancel]', f).onclick = () => { f.elements.url.value = ''; clear(); f.elements.url.focus(); };
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (!link) { clearTimeout(timer); await look(); if (!f.elements.url.value.trim()) error.textContent = 'Paste a link first.'; return; }
      const x = { id: uid(), url: link.url, title: f.elements.title.value.trim() || link.name, ...forWhom() };
      if (by) x.by = by;
      if (link.src && f.elements.moment.value) x.moment = f.elements.moment.value;
      f.elements.url.value = ''; clear();
      store([x, ...mediaOf(topic)], x);
      $('.saved', box).innerHTML = `Added to Learn of this topic. ${forTag(x)}`;
    };
  }

  if (edit) adder($('.adder', host));
  const off = watch('materials', draw), offGroups = watchGroups(draw);
  draw();
  return { destroy() { off(); offGroups(); } };
}
