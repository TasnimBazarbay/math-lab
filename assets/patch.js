/** Changes parts of a record: change(rec, { 'q/prism-1': {...}, 'hw/a/0': null }). */
export function change(rec, patch) {
  for (const [path, value] of Object.entries(patch)) {
    const keys = path.split('/'), last = keys.pop();
    let at = rec;
    for (const k of keys) at = at[k] && typeof at[k] === 'object' ? at[k] : (at[k] = {});
    if (value === null) delete at[last]; else at[last] = value;
  }
  return rec;
}

/** Joins two copies of the progress of one student: `a` gets what is newer in `b`. → a patch with everything that `b` does not have yet */
export function join(a, b) {
  const newer = (x, y) => Boolean(x) && (!y || (x.t || 0) > (y.t || 0)), missing = {};
  for (const part of ['start', 'last']) if (newer(a[part], b[part])) missing[part] = a[part]; else if (b[part]) a[part] = b[part];
  for (const part of ['q', 'lv', 'hw']) {
    const x = a[part] ||= {}, y = b[part] || {};
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) {
      const mine = newer(x[k], y[k]);
      // one homework can be done on two devices, so its questions are joined one by one
      const more = part === 'hw' && x[k] && y[k] && Object.keys(x[k]).some((n) => !(n in y[k]));
      if (part === 'hw' && x[k] && y[k]) x[k] = mine ? { ...y[k], ...x[k] } : { ...x[k], ...y[k] }; else if (!mine) x[k] = y[k];
      if (mine || more) missing[`${part}/${k}`] = x[k];
    }
  }
  return missing;
}

/** Strokes that the database accepts. One stroke that is too long would stop the whole drawing. */
export const fit = (items) => items.slice(0, 1000).map((it) => (it.p?.length > 20000 ? { ...it, p: it.p.slice(0, 20000).replace(/ [^ ]*$/, '') } : it));
