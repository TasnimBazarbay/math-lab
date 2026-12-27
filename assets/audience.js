// Who sees a video, a link or a picture: all groups or only the chosen ones. The choice lives in `for`, a list of group ids.
// It only sorts the page of a student. The database still gives the whole list to everybody who is signed in, so nothing secret goes here.
import { $$, esc, icon } from './ui.js';
import { currentUser } from './store.js';
import { groupName, groups, myGroup } from './groups.js';

const idsOf = (x) => Object.values(x?.for || {});
/** The teacher sees everything, a student only what is for the own group. */
export const sees = (x) => currentUser()?.role === 'teacher' || !idsOf(x).length || idsOf(x).includes(myGroup());
/** True when some group would see both of them. */
export const meet = (a, b) => !idsOf(a).length || !idsOf(b).length || idsOf(a).some((id) => idsOf(b).includes(id));
export const forTag = (x) => { const names = idsOf(x).map((id) => groupName(id) || id); return `<span class="tag for${names.length ? ' some' : ''}">${icon('people')}${names.length ? `Only ${esc(names.join(', '))}` : 'All groups'}</span>`; };

/** The buttons "Who sees it". → a function that gives { for: [ids] } or {} for all groups */
export function audience(host, x) {
  let ids = idsOf(x).filter((id) => groupName(id));
  const draw = (at = -1) => {
    host.innerHTML = `<div class="field" role="group" aria-label="Who sees it"><span>Who sees it</span><div class="row who-for"><button type="button" class="btn" aria-pressed="${!ids.length}">All groups</button>${groups().map((g) => `<button type="button" class="btn" data-g="${esc(g.id)}" aria-pressed="${ids.includes(g.id)}">${esc(g.name)}</button>`).join('')}</div></div>`;
    $$('.btn', host).forEach((b, i) => { b.onclick = () => { const { g } = b.dataset; ids = !g ? [] : ids.includes(g) ? ids.filter((y) => y !== g) : [...ids, g]; draw(i); }; });
    if (at >= 0) $$('.btn', host)[at].focus({ preventScroll: true });
  };
  draw();
  return () => (ids.length ? { for: ids } : {});
}
