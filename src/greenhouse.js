// The long greenhouse: soil bins on the left, shelves of pots in the middle, a potting corner under hanging baskets on the right.
// The glass house is one model, each place another, so what is out of view need not be drawn. Bins and baskets are models of their own: they arrive one by one.
import { shop, sack, pot, trail, can, cat, bulbs, trowel, bucket, HONEY, AMBER, CREAM, CLAY, SOIL } from './sets.js';
import { PAT } from './mesh.js';
import { TAU } from './math.js';

const { sin, cos, PI, sqrt } = Math, UP = [0, 1, 0], PALE = '#ecd2ac', paint = { c: CREAM, pat: PAT.board, v: .05 };
export const BAY = 6.6, BAYS = ['Soil bins', 'Shelves', 'Potting corner'], bayX = b => (b - 1) * BAY; // the three places, and how far apart they are

/* ---------- where things grow ---------- */
const TIERS = [[1.34, 1.05], [3.52, 0], [5.70, -1.05]], PITCH = 1.78; // height and depth of each shelf, and the room between two pots
const BINS = [{ z: 1.75, hw: 2.72, hd: .66, h: 1.05, cells: 2 }, { z: .15, hw: 2.62, hd: .60, h: .95, legs: 1.55, planks: 2, s: 1 }, { z: -1.35, hw: 2.52, hd: .56, h: .95, legs: 3.35, planks: 2 }];
const HOOKS = [[-1.75, 6.5], [0, 6.05], [1.75, 6.5]], HOOK_Z = .9, ROOT = .70; // the soil of a pot lies this high above its foot
const pots = TIERS.flatMap(([y, z]) => [-1, 0, 1].map(i => ({ kind: 'pot', bay: 1, at: [i * PITCH, y, z], tag: [i * PITCH, y + .30, z + .52] })));
const beds = BINS.flatMap((b, n) => { const top = (b.legs || 0) + b.h - .03, hw = b.hw / (b.cells || 1); return Array.from({ length: b.cells || 1 }, (_, i) => { const x = bayX(0) + (b.cells ? (i * 2 - 1) * hw : 0); return { kind: 'bed', bay: 0, bin: n, hw: hw - .22, hd: b.hd - .18, high: n === 2 ? 1.5 : 1, at: [x, top - ROOT, b.z], tag: [x, top - .50, b.z + b.hd + .1] }; }); });
const baskets = HOOKS.map(([x, y]) => ({ kind: 'basket', bay: 2, at: [bayX(2) + x, y - ROOT, HOOK_Z], tag: [bayX(2) + x, y - .28, HOOK_Z + .56] }));
// Every place to grow, numbered as in grow.js: pots, beds of soil, baskets. at: where a pot's foot would stand, tag: where its label hangs.
export const SPOTS = [...pots, ...beds, ...baskets];

/* ---------- the glass house ---------- */
export function greenhouse(m, r) {
  const k = shop(m, r), X = 12, BACK = -2.7, FRONT = 7, E = 8.7, L = FRONT - BACK, board = { ...paint, c: '#f3dcbc', ax: 1 };
  k.grid(2, 2, (u, v) => [[(u - .5) * 42, 0, BACK - .3 + v * 20], '#eeb48c', 1.0], PAT.bricks, .03);
  for (let x = -X; x < X; x += .5) k.box([x + .25, .62, BACK], [.24, .62, .07], board);
  k.box([0, 1.30, BACK + .12], [X, .07, .26], { ...paint, ax: 0 }); k.box([0, .09, BACK + .1], [X, .09, .08], { ...paint, ax: 0 });
  // glazing bars
  for (let i = 0; i <= 14; i++) { const x = -X + i * X / 7; k.box([x, (E + 1.35) / 2, BACK], [i % 4 ? .08 : .13, (E - 1.35) / 2, .09], { ...paint, ax: 1 }); k.beam([x, E, BACK], [x, E + 3.4, BACK + 5.2], .07, .09, paint); }
  for (const [y, h] of [[4.1, .07], [6.6, .07], [E, .15]]) k.box([0, y, BACK], [X, h, .09], { ...paint, ax: 0 }); for (let j = 1; j < 3; j++) k.box([0, E + 1.13 * j, BACK + 1.73 * j], [X, .04, .05], { ...paint, ax: 0 });
  for (const x of [-X, X]) { for (let z = 0; z < L; z += .5) k.box([x, .62, BACK + .3 + z], [.07, .62, .24], board); k.box([x, 1.3, BACK + L / 2], [.2, .07, L / 2], { ...paint, ax: 2 }); for (let z = 0; z < L; z += 1.6) k.box([x, 5, BACK + z], [.08, 3.75, .06], { ...paint, ax: 1 }); for (const y of [4.1, 6.6, E]) k.box([x, y, BACK + L / 2], [.08, .07, L / 2], { ...paint, ax: 2 }); }
  // vines under the roof, lamps, and two baskets of leaves between the places
  for (let x = -X + .5; x < X; x += 1.05) trail(k, r, [x + r() * .5, E + .15, BACK + .25 + r() * .3], 2, .8 + r() * 1.1, .7, .36);
  bulbs(k, [-X, 8.2, -1.9], [X, 8.2, -1.9], 7, 6, .5); for (const s of [-1, 1]) { hanger(k, [s * 3.4, 6.8, .4], '#d9a566'); trail(k, r, [s * 3.4, 6.82, .4], 11, 1.1, .9, .30); }
}

/* ---------- the three places ---------- */
export function binCorner(m, r) {
  const k = shop(m, r); sack(k, m, [-2.42, 0, 3.0], .84, .22, { c: '#e3bd86', label: 0, open: true }); sack(k, m, [.05, 0, 2.95], .66, -.08, { c: '#dcc092', label: 840 }); crumbs(k, r, -1.5, 3.5); can(k, m, [2.35, 0, 3.0], .66, 3.95, '#eab0a8');
}
export function shelves(m, r) {
  const k = shop(m, r), W = k.wood, half = PITCH * 1.5 + .16; // three steps, slatted
  TIERS.forEach(([y, z]) => {
    for (let j = 0; j < 4; j++) k.box([0, y - .06, z - .55 + j * .365], [half + .1, .055, .165], W(HONEY, 0), { b: .03 });
    k.box([0, y - .19, z + .70], [half + .13, .15, .045], W('#e3aa6c', 0), { b: .03 }); k.box([0, y - .20, z - .66], [half, .08, .04], W(AMBER, 0));
    for (const s of [-1, 1]) { k.box([s * (half + .02), y - .20, z], [.045, .09, .68], W(AMBER, 2)); k.beam([s * half, y - .30, z + .52], [s * half, y - .95, z - .5], .05, .045, W(AMBER, 1)); }
  });
  for (const s of [-1, 1]) { const x = s * (half + .03); k.beam([x, 0, 1.62], [x, TIERS[2][0] + .02, -.42], .075, .07, W(HONEY, 1)); for (const [y, z] of TIERS) k.box([x, y / 2 - .06, z - .62], [.07, y / 2 - .06, .07], W('#d2955a', 1)); }
  sack(k, m, [-2.02, 0, 2.28], 1.0, .20, { c: '#e3bd86', label: 0, open: true }); sack(k, m, [-.86, 0, 2.02], .86, -.10, { c: '#eaa9a4', label: 420 }); crumbs(k, r, -1.5, 2.78);
  can(k, m, [2.16, 0, 2.35], .78, 3.95); for (let i = 0; i < 4; i++) pot(k, [1.12 + .01 * i, .16 * i, 1.72], .38, i % 2 ? '#e29468' : CLAY); pot(k, [1.12, 0, 2.45], .28, '#f0dcc0'); cat(k, m, [.24, 0, 2.5], .74, .1);
}
export function pottingCorner(m, r) {
  const k = shop(m, r), W = k.wood;
  for (let j = 0; j < 4; j++) k.box([0, 2.32, .1 + j * .40], [2.72, .07, .19], W(HONEY, 0)); k.box([0, 2.06, 1.42], [2.62, .19, .05], W('#e3aa6c', 0)); k.box([0, .45, .7], [2.5, .05, .7], W(AMBER, 0)); for (const s of [-1, 1]) for (const z of [0, 1.38]) k.box([s * 2.52, 1.13, z], [.10, 1.13, .10], W(HONEY, 1));
  for (let i = 0; i < 4; i++) { const x = -1.86 + i * 1.24; k.box([x, 2.06, 1.48], [.54, .15, .04], W('#edbd80', 0), { b: .03 }); k.ball([x, 2.06, 1.55], .055, .055, .05, '#fff0d6', UP, 12, 8); }
  for (let i = 0; i < 9; i++) k.box([-2.44 + i * .61, 3.62, -.16], [.295, 1.28, .04], W('#e6b57c', 1)); k.box([0, 4.92, -.02], [2.80, .06, .26], W(HONEY, 0)); k.box([0, 3.62, .02], [2.68, .05, .16], W(HONEY, 0));
  // seed packets, spare pots, a heap of soil and a box of seedlings
  ['#f3b9b6', '#cfdcb4', '#fff3dc', '#cfc0e6', '#f6d58c'].forEach((c, i) => { const x = -2.2 + i * .42; k.box([x, 3.92, .06], [.16, .24, .025], { c, v: .05 }, { b: .012 }); for (let a = 0; a < 5; a++) k.ball([x + cos(a * TAU / 5) * .05, 3.94 + sin(a * TAU / 5) * .05, .09], .036, .036, .01, i % 2 ? '#fffaf0' : '#d9707a', UP, 8, 6); });
  pot(k, [.55, 3.67, .02], .30, '#f0dcc0'); pot(k, [1.1, 3.67, .02], .34, '#e6a87e'); pot(k, [1.7, 3.67, .02], .34); pot(k, [1.7, 3.80, .02], .34, '#e29468'); pot(k, [2.25, 3.67, .02], .28, '#f0dcc0');
  box(k, m, r, [-1.35, 2.39, .75], { hw: .95, hd: .42, h: .42, planks: 1 }); trowel(k, m, [.55, 2.42, 1.0]); k.grid(20, 8, (u, v) => { const a = u * TAU, d = (1 - v) * .5; return [[.35 + sin(a) * d * 1.3, 2.38 + .26 * v * (1.6 - v * .6) + .015 * sin(a * 7 + v * 20), .45 + cos(a) * d * .8], SOIL, .9 + .1 * sin(a * 9 + v * 30)]; });
  pot(k, [-1.8, .5, .8], .9); pot(k, [-.55, .5, .8], .8, '#f0dcc0'); pot(k, [-.55, .72, .8], .8, '#e6a87e'); sack(k, m, [1.5, .5, .85], .95, .1, { c: '#eaa9a4', label: 420 }); bucket(k, [2.1, 0, 2.6], .5); sack(k, m, [-1.9, 0, 2.75], .85, .15, { c: '#dcc092', label: 840, open: true });
}
const crumbs = (k, r, x, z) => { for (let i = 0; i < 30; i++) { const a = r() * TAU, d = sqrt(r()) * .5, q = .02 + r() * .035; k.ball([x + sin(a) * d * 1.8, q * .5, z + cos(a) * d * .5], q, q * .7, q, SOIL, UP, 5, 4); } };

/* ---------- bins and baskets ---------- */
// A soil bin, drawn where it stands: planks between posts, a rim, a bed of dark soil and a name plate for each half. pale: not yet yours.
function box(k, m, r, p, o) {
  const { hw, hd, h, legs = 0, planks: n = 3, cells = 1, s: shift = 0, pale } = o, W = (c, ax) => k.wood(pale ? PALE : c, ax), RIM = '#edbd80', ph = (h - .06) / n, top = legs + h; m.at(p, UP, PI, 1, () => { // half a turn, because a frame looks backwards
    for (let j = 0; j < n; j++) { const y = legs + .04 + ph * (j + .5), c = [HONEY, '#e3aa6c', '#d59a5c'][(j + shift) % 3]; for (const s of [-1, 1]) { k.box([0, y, s * hd], [hw, ph / 2 - .012, .06], W(c, 0)); k.box([s * hw, y, 0], [.06, ph / 2 - .012, hd], W(c, 2)); } }
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box([x * (hw - .01), top / 2 + .02, z * (hd + .045)], [.10, top / 2 + .02, .06], W(AMBER, 1), { b: .03 });
    for (const s of [-1, 1]) { k.box([0, top + .03, s * (hd + .02)], [hw + .14, .05, .13], W(RIM, 0)); k.box([s * (hw + .02), top + .031, 0], [.13, .05, hd - .1], W(RIM, 2)); }
    for (let i = 1; i < cells; i++) k.box([-hw + 2 * hw * i / cells, top - .02, 0], [.05, .07, hd - .05], W(RIM, 2), { b: .03 });
    k.grid(70, 26, (u, v) => { const x = (u - .5) * 2, z = (v - .5) * 2, e = (1 - x ** 8) * (1 - z ** 4); return [[x * (hw - .05), top - .08 + .13 * e + .028 * sin(x * hw * 9) * sin(z * hd * 11) + .02 * sin(x * hw * 21 + z * 9), -z * (hd - .05)], pale ? '#c9a483' : SOIL, .80 + .2 * sin(x * hw * 23 + z * 17) * sin(z * 29 - x * 7)]; });
    if (pale) return; for (let i = 0; i < 60 * hw; i++) { const q = .02 + r() * .03; k.ball([(r() * 2 - 1) * (hw - .15), top + .05, (r() * 2 - 1) * (hd - .15)], q, q * .7, q, SOIL, UP, 5, 4); }
    for (let i = 0; i < cells; i++) { const x = -hw + 2 * hw * (i + .5) / cells, y = legs + h * .5, z = hd + .075, odd = (i + shift) % 2; k.box([x, y, z], [.30, .22, .02], { c: '#fff3dc' }, { b: .015 });
      if (!odd) k.print([100, 1022, 200, 150], (u, v) => [x + (u - .5) * .50, y + (v - .5) * .36, z + .024]); else { for (let a = 0; a < 5; a++) k.ball([x + cos(a * TAU / 5 + .3) * .085, y + sin(a * TAU / 5 + .3) * .085, z + .02], .062, .062, .014, '#f0a3ac', UP, 10, 8); k.ball([x, y, z + .03], .045, .045, .014, '#f2b84e', UP, 10, 8); } }
  });
}
export const soilBin = (n, pale) => (m, r) => box(shop(m, r), m, r, [0, 0, BINS[n].z], { ...BINS[n], pale });
const hanger = (k, [x, y, z], c) => { k.turned([x, y - .5, z], [[.02, 0], [.3, .03], [.5, .22], [.58, .5], [.55, .54], [.5, .44]], c, { pat: PAT.burlap }); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .5; k.rod([x + sin(a) * .54, y, z + cos(a) * .54], [x, y + 2.6, z], .012, '#a77a4c', .012, 4); } };
// A hanging basket. Its origin is where a pot's foot would stand.
export const basket = pale => (m, r) => { const k = shop(m, r); hanger(k, [0, ROOT, 0], pale ? PALE : '#d9a566'); k.grid(40, 8, (u, v) => { const a = u * TAU, d = (1 - v) * .52; return [[sin(a) * d, ROOT - .04 + .08 * v + .014 * sin(a * 7 + v * 20), cos(a) * d], pale ? '#c9a483' : SOIL, .84 + .16 * sin(a * 11 + v * 30)]; }); if (!pale) trail(k, r, [0, ROOT + .02, 0], 11, 1.1, .9, .30); };

// growing things that only decorate, place by place: [species, colour, position, scale, stems, height]
export const PLANTS = [
  [['delphinium', 0, [-4.0, 0, -.6], 1.2, 5, 3.4]],
  [['monstera', 0, [-3.35, 0, -1.4], 1.15, 5, 2.6], ['fern', 0, [3.3, 0, -1.5], 1.15, 6, 2.1]],
  [['sunflower', 0, [4.0, 0, -.8], 1.2, 4, 2.9], ['orchid', 0, [1.15, 2.39, .55], .62, 4, .75], ['hydrangea', 0, [2.15, 2.39, .55], .62, 4, .75]],
];
export const SEEDLINGS = [-2.1, -1.72, -1.35, -.98, -.6].map((x, i) => [x, 2.80, .66 + i % 2 * .2]); // in the small box on the bench
