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
