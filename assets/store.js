// Accounts and shared data. Pages use only these exports.
//   store-cloud.js  Google sign-in and Firebase: works between all computers
//   store-demo.js   everything stays in this browser: for trying the site without the internet
import { FIREBASE } from './config.js';

const here = ['localhost', '127.0.0.1'].includes(location.hostname);
if (here && new URLSearchParams(location.search).has('demo')) sessionStorage.setItem('mathlab:demo', '1');
/** The demo opens without accounts, so on the published site it is available only when Firebase is not set up. */
export const DEMO = !FIREBASE || (here && sessionStorage.getItem('mathlab:demo') === '1');

let driver;
try {
  driver = DEMO ? await import('./store-demo.js') : await import('./store-cloud.js');
  await driver.ready;
} catch (err) {
  document.body.innerHTML = '<p style="padding:40px;font:18px sans-serif">Math Lab could not connect. Check the internet and reload the page.</p>';
  throw err;
}

/**
 * signIn(email?)      → { user } or { error }
 * currentUser()       → { id, email, name, role } or null
 * get(coll, id), list(coll)   read what is already here
 * load(coll, id)      → promise of one record, waits for the network
 * put(coll, record), remove(coll, id)   save at once, the network follows
 * watch(coll, cb, topic?)     → calls cb(id) after every change, returns a function that stops it. With `topic` a student downloads only the pictures of this topic
 * mine(), patchMine(patch)   the progress of this student: { 'q/prism-1': {...} } changes only that part
 * closed(coll)        true when the database does not allow it yet (new rules are not published)
 * follow(path, cb)    → calls cb(value) now and after every change under one path (null: nothing there), returns a function that stops it
 * read(path)          → promise of the value, waits for the network. An error when the database does not allow it
 * write({ path: value })   saves all parts together or none → promise of true or false. null deletes
 * stay(path, record)  keeps { ...record, on: true } while this page is open, then `on` is false. Returns a function that ends it
 *                     These four are for assets/groups.js and assets/lesson-data.js
 * now()               time of the server, the same on all computers
 * token()             proof of the account for the AI server, undefined in the demo
 * SAVE_GAP            shortest time between two saves of a drawing, ms
 */
export const { signIn, signOut, currentUser, get, list, load, put, remove, watch, mine, patchMine, closed, now, token, SAVE_GAP, follow, read, write, stay } = driver;
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** Returns the user, or sends the visitor to the sign-in page. */
export function requireUser(root, role) {
  const user = currentUser();
  if (user && (!role || user.role === role)) return user;
  location.replace(root + 'index.html');
  return null;
}
