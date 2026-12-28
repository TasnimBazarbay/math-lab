// Everything the group may need to change lives in this file.

export const SITE = 'Math Lab';
export const DOMAIN = 'apec.edu.kz';

// Accounts that open the teacher page. The same emails must be in firebase-rules.json.
// These accounts may sign in even if they are not from the college. The second one is for testing: remove it before the handover.
export const TEACHERS = ['ktulegenova@apec.edu.kz', 'merydeljoy5@gmail.com'];

// Settings of the Firebase project (Google sign-in and the shared database). They are public by design:
// the data is protected by firebase-rules.json. With null here the site runs as a demo inside one browser.
export const FIREBASE = {
  apiKey: 'AIzaSyAKPQxmnt4zR_wKAOP9RlQ2g4HeWcSzO54',
  authDomain: 'mathlab-fbd1e.firebaseapp.com',
  databaseURL: 'https://mathlab-fbd1e-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'mathlab-fbd1e',
  storageBucket: 'mathlab-fbd1e.firebasestorage.app',
  messagingSenderId: '74570018048',
  appId: '1:74570018048:web:637f3c973b78a84deb17e5'
};

// Address of the AI server (server/worker.js on Cloudflare). With an empty address the assistant shows only ready texts.
export const AI_SERVER = 'https://math-lab.t5463106.workers.dev/';

// One entry per pair. When a section is finished, put its folder in `url`, for example 'sections/vectors/'.
// With an empty `url` the card says "In progress".
export const SECTIONS = [
  { title: 'Solids', about: 'Prisms, pyramids, cylinders, cones, spheres and their volumes', topics: 11, team: 'Tasnim and Bibifatima', area: 'Geometry', art: 'solids', url: 'solids/' },
  { title: 'Lines, planes and vectors', about: 'Axioms, angles and distances in space', topics: 5, team: 'Aisha and Aruzhan', area: 'Geometry', art: 'vectors', url: 'sections/vectors/' },
  { title: 'Functions', about: 'Transformations, properties, rational and inverse functions', topics: 4, team: 'Amanbek and Alizhan', area: 'Algebra', art: 'functions', url: 'sections/functions/' },
  { title: 'Trigonometry', about: 'Graphs, equations and inequalities', topics: 5, team: 'Beket, Daniyar and Alikhan', area: 'Algebra', art: 'trig', url: 'sections/trigonometry/' },
  { title: 'Roots and powers', about: 'Rational exponents and radical equations', topics: 3, team: 'Ali and Akylbek', area: 'Algebra', art: 'roots', url: 'sections/roots/' },
  { title: 'Exponential function', about: 'Graph, equations and inequalities', topics: 2, team: 'Gulnur and Dilnaz', area: 'Algebra', art: 'exp', url: 'sections/exponential/' },
  { title: 'Logarithms', about: 'Properties, graph, equations and inequalities', topics: 4, team: 'Sanzhar and Beibarys', area: 'Algebra', art: 'log', url: 'sections/logarithms/' },
  { title: 'Limits and continuity', about: 'Limits at a point and at infinity, asymptotes', topics: 2, team: 'Zhanadil and Assylkhan', area: 'Calculus', art: 'limits', url: 'sections/limits/' },
  { title: 'Derivatives', about: 'Rules, tangents and sketching graphs', topics: 7, team: 'Akniet and Ayaulim', area: 'Calculus', art: 'derivatives', url: 'sections/derivatives/' },
  { title: 'Integrals', about: 'Antiderivative and area under a curve', topics: 4, team: 'Khanzhar and Islam', area: 'Calculus', art: 'integrals', url: 'sections/integrals/' },
  { title: 'Probability', about: 'Combinatorics, Bayes and Bernoulli formulas', topics: 4, team: 'Medina and Amina', area: 'Statistics', art: 'probability', url: 'sections/probability/' }
];
