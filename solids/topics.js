// The list of topics and everything that is common to them.
import polyhedra from './topic-polyhedra.js';
import round from './topic-round.js';
import volumes from './topic-volumes.js';
import FIND from './find.js';

export const GROUPS = [['Polyhedra', polyhedra], ['Solids of revolution', round], ['Volumes', volumes]];
export const TOPICS = GROUPS.flatMap(([, list]) => list);
TOPICS.forEach((t) => { t.find = FIND[t.id]; });
const others = []; // topics of the other pairs, assets/sections.js adds them
export const register = (name, list) => { if (!others.some(([n]) => n === name)) others.push([name, list]); };
/** Groups for a list of topics: Solids first, then the other sections that are loaded. */
export const allGroups = () => [...GROUPS.map(([name, list]) => [`Solids: ${name}`, list]), ...others];
export const topicOf = (id) => TOPICS.find((t) => t.id === id) || others.flatMap(([, list]) => list).find((t) => t.id === id) || TOPICS[0];
/** The name of the records of a topic in the database. */
export const keyOf = (id) => topicOf(id).key || topicOf(id).id;

const UNFOLD = { k: 'unfold', label: 'Unfold', min: 0, max: 1, on: {} };
export const boardOf = (t) => t.board || BOARD[t.id];
export const sliderOf = (t) => ({ on: {}, ...(t.slider || UNFOLD) });
/** A topic has one model or several. Each one carries its own sliders and numbers. */
export const variantsOf = (t) => t.variants || (t.section ? [] : [t]);
export const variantOf = (t, type) => variantsOf(t).find((v) => v.type === type) || variantsOf(t)[0];
export const startSizes = (variant) => Object.fromEntries(variant.params.map((p) => [p.k, p.v]));

const Tutor = 'The Organic Chemistry Tutor';
/** The ready videos of a topic: { id, url, title, by }. The teacher can change the list. */
export const videosOf = (t) => t.videos || VIDEOS[t.id].map(([id, title, by]) => ({ id: `ready-${id}`, url: `https://www.youtube.com/watch?v=${id}`, title, by }));
const VIDEOS = {
  prism: [['152tLGR0lms', 'Surface area of a triangular prism', Tutor], ['JCEjvDa7CCQ', 'Lateral area of prisms: P · h', 'CodeLucky']],
  cuboid: [['iO7vb3HLHqU', 'Volume, surface area and diagonal', Tutor], ['402NC9LCSfk', 'How to find the diagonal of a cuboid', 'MathSci EZ']],
  pyramid: [['2g6QuOizzac', 'Surface area of a pyramid', Tutor], ['r5EQCSW_rLQ', 'Finding the slant height', 'My Teacher Rules']],
  'truncated-pyramid': [['99roS3TJyeM', 'Truncated pyramid and cone', 'MR.A']],
  'regular-polyhedra': [['gVzu1_12FUc', '5 Platonic solids', 'Numberphile'], ['ldpwghFp85M', 'There are only five Platonic solids', 'profarrington']],
  cylinder: [['LdztqPczYiI', 'Surface area of a cylinder', Tutor], ['1XQGSMm1JlE', 'Using a net of a cylinder', 'MooMooMath and Science']],
  cone: [['MeWoIcQNqRA', 'Surface area of a cone', Tutor], ['f7Cu-SgbYD4', 'Why the side of a cone is πrl', 'Andy Carson']],
  'truncated-cone': [['zZUygV7yhAQ', 'Proof: surface area of a truncated cone', 'IMA Videos'], ['99roS3TJyeM', 'Truncated pyramid and cone', 'MR.A']],
  sphere: [['GNcFjFmqEc8', "Why is a sphere's area four times its shadow?", '3Blue1Brown'], ['IZ4DpWYO3kY', 'Surface area of a sphere', 'Khan Academy India']],
  'volumes-polyhedra': [['8UWnTqTNe64', 'Three pyramids fit into a cube', 'MooMooMath and Science'], ['F952z0McAhw', 'Why one third of a prism', '1Mjourney'], ['5Q6R0dQHQPk', "Cavalieri's principle", 'Goat Math']],
  'volumes-round': [['Js5k5vmF65o', 'Volume of 3D shapes', 'quickmathvideo'], ['KXKyeA0Pu5Y', 'Volume of cones, cylinders and spheres', 'mrmaisonet']]
};

/** Suggested task and picture for the live board. */
export const BOARD = {
  prism: ['Draw the net of a triangular prism. Label a and h.', 'prism'],
  cuboid: ['Draw a net of a cube. Try to find one that nobody else has.', 'grid'],
  pyramid: ['Draw the height and the apothem in this pyramid. Label h, l and a.', 'pyramid'],
  'truncated-pyramid': ['Draw the net of this solid. How many trapezoids are there?', 'frustum'],
  'regular-polyhedra': ['Which regular polyhedron do you like most? Draw its net.', 'blank'],
  cylinder: ['Draw the net of a cylinder. Label r, h and 2πr.', 'cylinder'],
  cone: ['Draw the axial section of this cone. Label r, h and l.', 'cone'],
  'truncated-cone': ['Draw the axial section of this solid. Label R, r, h and l.', 'coneFrustum'],
  sphere: ['Draw a plane that cuts this sphere. Label R, d and r.', 'sphere'],
  'volumes-polyhedra': ['Show with a drawing why a pyramid is one third of a prism.', 'cuboid'],
  'volumes-round': ['Draw a solid from two round solids. Write the formula for its volume.', 'blank']
};
