// Small helpers for the topic texts.
export const fmt = (n, digits = 2) => String(Math.round(n * 10 ** digits) / 10 ** digits);

/** A number inside a calculation: a rounded one is shown as its letter, because the result is counted without rounding. */
export const exact = (n, letter) => (Math.abs(n * 100 - Math.round(n * 100)) < 1e-6 ? fmt(n) : letter);

/** 'S_L = 2πrh^2' → maths markup: letters slanted, numbers upright. */
export const tex = (t) => `<span class="math">${t.replace(/_(\w)/g, '<sub>$1</sub>').replace(/\^(\d)/g, '<sup>$1</sup>').replace(/(<[^>]+>)|([\dπ½⅓⁴⁄₃]+)/g, (_, tag, n) => tag || `<i>${n}</i>`)}</span>`;

/** One step of an animation: [text, state to move to, { set, math, ms }]. Reading time sets the length. */
export const steps = (list) => list.map(([say, to = {}, more = {}]) => ({ say, to, ms: Math.max(2800, 1300 + say.length * 52), ...more }));

/** sizes('a h', [3, 5], [4, 6]) → [{ a: 3, h: 5 }, { a: 4, h: 6 }] */
export const sizes = (keys, ...rows) => rows.map((r) => Object.fromEntries(keys.split(' ').map((k, i) => [k, r[i]])));

export const NO_BASES = { top: 0.12, bottom: 0.12 };
