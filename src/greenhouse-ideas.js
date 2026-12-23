// Design sketches for a bigger greenhouse: A bins below and shelves above, B a long greenhouse, C an alley. Not loaded by the game.
import { shop, sack, pot, trail, can, cat, bulbs, trowel, bucket, HONEY, AMBER, CREAM, CLAY, SOIL } from './sets.js';
import { PAT } from './mesh.js';
import { TAU, rng } from './math.js';
import { tuft, CLAY as CL } from './scenes.js';
import { byId, upright } from './library.js';
const { sin, cos, PI, abs, sqrt } = Math, UP = [0, 1, 0];
const paint = { c: CREAM, pat: PAT.board, v: .05 };
// glass house: x0..x1 wide, back wall at B, side walls to z F
function house(k, m, r, { X0, X1, B = -2.7, F = 7, E = 8.7, step = 1.72, sides = true, vines = 1 }) {
  const c = (X0 + X1) / 2, h = (X1 - X0) / 2; k.grid(2, 2, (u, v) => [[c + (u - .5) * (h * 2 + 17), 0, B - .3 + v * 20], '#eeb48c', 1.0], PAT.bricks, .03);
  for (let x = X0; x < X1 - .1; x += .5) k.box([x + .25, .62, B], [.24, .62, .07], { ...paint, c: '#f3dcbc', ax: 1 });
  k.box([c, 1.30, B + .12], [h, .07, .26], { ...paint, ax: 0 }); k.box([c, .09, B + .1], [h, .09, .08], { ...paint, ax: 0 });
  const n = Math.round(h * 2 / step); for (let i = 0; i <= n; i++) { const x = X0 + i * h * 2 / n; k.box([x, (E + 1.35) / 2, B], [i % 4 ? .08 : .13, (E - 1.35) / 2, .09], { ...paint, ax: 1 }); k.beam([x, E, B], [x, E + 3.4, B + 5.2], .07, .09, paint); }
  for (const [y, t] of [[4.1, .07], [6.6, .07], [E, .15]]) k.box([c, y, B], [h, t, .09], { ...paint, ax: 0 }); for (let j = 1; j < 3; j++) k.box([c, E + 1.13 * j, B + 1.73 * j], [h, .04, .05], { ...paint, ax: 0 });
  if (sides) for (const x of [X0, X1]) { const L = F - B; for (let z = 0; z < L; z += .5) k.box([x, .62, B + .3 + z], [.07, .62, .24], { ...paint, c: '#f3dcbc', ax: 1 }); k.box([x, 1.3, (B + F) / 2], [.2, .07, L / 2], { ...paint, ax: 2 }); for (let z = 0; z < L; z += 1.6) k.box([x, 5, B + z], [.08, 3.75, .06], { ...paint, ax: 1 }); for (const y of [4.1, 6.6, E]) k.box([x, y, (B + F) / 2], [.08, .07, L / 2], { ...paint, ax: 2 }); }
  for (let x = X0 + .5; x < X1; x += 1.05) trail(k, r, [x + r() * .5, E + .15, B + .25 + r() * .3], 2, (.8 + r() * 1.1) * vines, .7, .36);
}
// A soil bin: planks, posts, a rim, and a bed of dark soil. p: middle of the foot. h: how high, hw/hd: half width and depth. turn: long side along z
function bin(k, m, r, p, hw, hd, h, o = {}) {
  const W = k.wood, legs = o.legs || 0, n = o.planks || 3, ph = (h - .06) / n, wood = o.c || HONEY; m.at(p, UP, (o.turn || 0) + PI, 1, () => {
    for (let j = 0; j < n; j++) { const y = legs + .04 + ph * (j + .5), c = [wood, '#e3aa6c', '#d59a5c'][(j + (o.s || 0)) % 3]; for (const s of [-1, 1]) { k.box([0, y, s * hd], [hw, ph / 2 - .012, .06], W(c, 0), { b: .035 }); k.box([s * hw, y, 0], [.06, ph / 2 - .012, hd], W(c, 2), { b: .035 }); } }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box([sx * (hw - .01), (legs + h) / 2 + .02, sz * (hd + .045)], [.10, (legs + h) / 2 + .02, .06], W(AMBER, 1), { b: .03 });
    for (const s of [-1, 1]) { k.box([0, legs + h + .03, s * (hd + .02)], [hw + .14, .05, .13], W('#edbd80', 0), { b: .035 }); k.box([s * (hw + .02), legs + h + .031, 0], [.13, .05, hd - .1], W('#edbd80', 2), { b: .035 }); }
    for (let i = 1; i < (o.cells || 1); i++) k.box([-hw + 2 * hw * i / o.cells, legs + h - .02, 0], [.05, .07, hd - .05], W('#edbd80', 2), { b: .03 });
    const top = legs + h - .08; k.grid(70, 26, (u, v) => { const x = (u - .5) * 2, z = (v - .5) * 2, e = (1 - x ** 8) * (1 - z ** 4); return [[x * (hw - .05), top + .13 * e + .028 * sin(x * hw * 9) * sin(z * hd * 11) + .02 * sin(x * hw * 21 + z * 9), -z * (hd - .05)], SOIL, .80 + .2 * sin(x * hw * 23 + z * 17) * sin(z * 29 - x * 7)]; });
    for (let i = 0; i < 60 * hw; i++) { const x = (r() * 2 - 1) * (hw - .15), z = (r() * 2 - 1) * (hd - .15), q = .02 + r() * .03; k.ball([x, top + .13, z], q, q * .7, q, SOIL, UP, 5, 4); }
    const cells = o.cells || 1; for (let i = 0; i < cells; i++) { const x = -hw + 2 * hw * (i + .5) / cells, y = legs + h * .50, z = hd + .075; k.box([x, y, z], [.30, .22, .02], { c: '#fff3dc' }, { b: .015 }); const px = (i + (o.s || 0)) % 2 ? [525, 1000, 190, 170] : [100, 1022, 200, 150]; if (!((i + (o.s || 0)) % 2)) k.print(px, (u, v) => [x + (u - .5) * .50, y + (v - .5) * .36, z + .024], 2, 2); else { for (let a = 0; a < 5; a++) k.ball([x + cos(a * TAU / 5 + .3) * .085, y + sin(a * TAU / 5 + .3) * .085, z + .02], .062, .062, .014, '#f0a3ac', UP, 10, 8); k.ball([x, y, z + .03], .045, .045, .014, '#f2b84e', UP, 10, 8); } }
  });
}
const plank = (k, y, z, half, d = .5) => { const W = k.wood; for (let j = 0; j < 3; j++) k.box([0, y - .06, z - d + .17 + j * (d * 2 - .34) / 2], [half + .1, .055, d / 3 - .01], W(HONEY, 0), { b: .03 }); k.box([0, y - .17, z + d + .03], [half + .13, .13, .045], W('#e3aa6c', 0), { b: .03 }); k.box([0, y - .18, z - d - .02], [half, .08, .04], W(AMBER, 0)); for (const s of [-1, 1]) k.box([s * (half + .02), y - .20, z], [.045, .09, d], W(AMBER, 2)); };
const basket = (k, r, x, y, z) => { k.turned([x, y - .5, z], [[.02, 0], [.3, .03], [.5, .22], [.58, .5], [.55, .54], [.5, .44]], '#d9a566', { pat: PAT.burlap }); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .5; k.rod([x + sin(a) * .54, y, z + cos(a) * .54], [x, y + 2.6, z], .012, '#a77a4c', .012, 4); } trail(k, r, [x, y + .02, z], 11, 1.1, .9, .30); };
const crumbs = (k, r, x, z, n = 30) => { for (let i = 0; i < n; i++) { const a = r() * TAU, d = sqrt(r()) * .5, q = .02 + r() * .035; k.ball([x + sin(a) * d * 1.8, q * .5, z + cos(a) * d * .5], q, q * .7, q, SOIL, UP, 5, 4); } };

/* plants */
const row = (l, id, c, P, hw, hd, n, o = {}) => { const add = (k, q) => l.push([k, q]), rows = o.rows || 2, R = rng(P[0] * 7 + P[1] * 13 + P[2] + 40), g = o.g ?? 1; for (let z = 0; z < rows; z++) for (let i = 0; i < n; i++) { const u = (i + .5 + (z % 2 ? .22 : -.22)) / n * 2 - 1, v = rows > 1 ? z / (rows - 1) * 2 - 1 : 0, dx = u * hw, dz = -v * hd * .6, t = o.turn ? [dz, dx] : [dx, dz]; tuft(add, id, c, [P[0] + t[0], P[1], P[2] + t[1]], { size: (o.size || (byId[id].r > .5 ? .6 : .74)) * (.92 + R() * .16), n: o.n || 1, h: (o.h || 1.1) * (.86 + R() * .24) * (z ? 1.0 + .10 * z : 1), g, seed: Math.floor(R() * 60), wide: o.wide ?? .16 }); } };
const pots = (l, spots) => spots.forEach(([id, c, P, s, g = 1], i) => { l.push(['planter', upright(P, CL, { scale: s, twist: i * 1.7 })]); if (id) { const tall = byId[id].role !== 'bloom' && ['line', 'green'].includes(byId[id].role); tuft((k, q) => l.push([k, q]), id, c, [P[0], P[1] + .72 * s, P[2]], { size: (byId[id].r > .5 ? .66 : .8) * s * (g < 1 ? .3 : 1), n: 3, h: (tall ? 1.25 : 1.08) * s * (g < 1 ? .5 : 1), g, seed: i + 3, wide: .42 * s }); } });

/* A: one taller wall. Two rows of soil bins below, two shelves of pots above */
export function A(m, r) {
  const k = shop(m, r), W = k.wood, half = 2.82; house(k, m, r, { X0: -8.6, X1: 8.6 });
  bin(k, m, r, [0, 0, 1.75], 2.86, .60, 1.12, { cells: 2 }); bin(k, m, r, [0, 0, .25], 2.70, .52, .86, { cells: 2, legs: 1.95, planks: 2, s: 1 });
  plank(k, 4.62, -.75, half - .15, .46); plank(k, 6.42, -1.45, half - .15, .46);
  for (const s of [-1, 1]) { k.box([s * (half + .02), 3.2, -1.25], [.07, 3.2, .07], W('#d2955a', 1)); k.beam([s * (half + .03), 2.6, .2], [s * (half + .03), 6.44, -1.1], .07, .06, W(HONEY, 1)); }
  sack(k, m, [-4.1, 0, 1.2], 1.25, .3, { c: '#e3bd86', label: 0, open: true }); sack(k, m, [-5.4, 0, .6], 1.3, .15, { c: '#dcc092', label: 840 }); sack(k, m, [-4.9, 0, 2.1], 1.0, .1, { c: '#edb0aa', label: 420 });
  sack(k, m, [-2.42, 0, 3.05], .72, .28, { c: '#eaa9a4', label: 420 }); can(k, m, [2.15, 0, 3.1], .62, 3.95); cat(k, m, [.05, 0, 3.15], .66, .1); crumbs(k, r, -1.3, 3.3, 22);
  can(k, m, [4.4, 0, 1.7], 1.0, -2.7, '#eab0a8'); bulbs(k, [-8.6, 8.35, -1.9], [8.6, 8.35, -1.9], 5, 6, .5); basket(k, r, -4.3, 6.4, .3); basket(k, r, 4.3, 6.6, .3);
}
export const PA = () => { const l = []; row(l, 'tulip', 0, [-1.42, 1.18, 1.75], 1.25, .5, 5, { h: 1.0 }); row(l, 'daisy', 0, [1.42, 1.18, 1.75], 1.25, .5, 5, { h: .85 }); row(l, 'lavender', 0, [-1.34, 2.88, .25], 1.15, .42, 6, { h: 1.05 }); row(l, 'rose', 1, [1.34, 2.88, .25], 1.15, .42, 4, { h: .98 });
  const x = i => (i - 1.5) * 1.34; pots(l, [['ranunculus', 0, [x(0), 4.62, -.75], .72], ['gypsophila', 0, [x(1), 4.62, -.75], .72], ['cosmos', 0, [x(2), 4.62, -.75], .72], ['aster', 0, [x(3), 4.62, -.75], .72, .5], ['sunflower', 0, [x(0), 6.42, -1.45], .72], ['fern', 0, [x(1), 6.42, -1.45], .72], [null, 0, [x(2), 6.42, -1.45], .72], ['poppy', 0, [x(3), 6.42, -1.45], .72]]);
  pots(l, [['hydrangea', 0, [4.9, 0, -.6], 1.15], ['monstera', 0, [-7.4, 0, -.9], 1.4]]); return l; };

/* B: a long greenhouse to walk along, three places: soil bins, shelves, potting corner */
export const BX = 6.9; const T3 = [[1.34, 1.05], [3.52, 0], [5.70, -1.05]];
export function Bb(m, r) {
  const k = shop(m, r), W = k.wood; house(k, m, r, { X0: -12, X1: 12 }); bulbs(k, [-12, 8.2, -1.9], [12, 8.2, -1.9], 7, 6, .5);
  // soil bins, three steps
  const L = -BX; bin(k, m, r, [L, 0, 1.75], 2.72, .66, 1.05, { cells: 2 }); bin(k, m, r, [L, 0, .15], 2.62, .60, .95, { legs: 1.55, planks: 2, s: 1 }); bin(k, m, r, [L, 0, -1.35], 2.52, .56, .95, { legs: 3.35, planks: 2 });
  sack(k, m, [L - 2.0, 0, 3.05], .86, .22, { c: '#e3bd86', label: 0, open: true }); sack(k, m, [L - .95, 0, 2.95], .70, -.08, { c: '#dcc092', label: 840 }); crumbs(k, r, L - 1.4, 3.55); can(k, m, [L + 1.9, 0, 3.05], .72, 3.95, '#eab0a8');
  // shelves, as today
  const half = 1.78 * 1.5 + .16; T3.forEach(([y, z]) => { for (let j = 0; j < 4; j++) k.box([0, y - .06, z - .55 + j * .365], [half + .1, .055, .165], W(HONEY, 0), { b: .03 }); k.box([0, y - .19, z + .70], [half + .13, .15, .045], W('#e3aa6c', 0), { b: .03 }); k.box([0, y - .20, z - .66], [half, .08, .04], W(AMBER, 0)); for (const s of [-1, 1]) { k.box([s * (half + .02), y - .20, z], [.045, .09, .68], W(AMBER, 2)); k.beam([s * half, y - .30, z + .52], [s * half, y - .95, z - .5], .05, .045, W(AMBER, 1)); } });
  for (const s of [-1, 1]) { const x = s * (half + .03); k.beam([x, 0, 1.62], [x, 5.72, -.42], .075, .07, W(HONEY, 1)); for (const [y, z] of T3) k.box([x, y / 2 - .06, z - .62], [.07, y / 2 - .06, .07], W('#d2955a', 1)); }
  sack(k, m, [-2.02, 0, 2.28], 1.0, .20, { c: '#e3bd86', label: 0, open: true }); sack(k, m, [-.86, 0, 2.02], .86, -.10, { c: '#eaa9a4', label: 420 }); can(k, m, [2.16, 0, 2.35], .78, 3.95); for (let i = 0; i < 4; i++) pot(k, [1.12 + .01 * i, .16 * i, 1.72], .38, i % 2 ? '#e29468' : CLAY); cat(k, m, [.24, 0, 2.5], .74, .1);
  // potting corner: a bench with drawers of seeds, a rack of tools, baskets that grow trailing flowers
  const b = BX; for (let j = 0; j < 4; j++) k.box([b, 2.32, .1 + j * .40], [2.72, .07, .19], W(HONEY, 0)); k.box([b, 2.06, 1.42], [2.62, .19, .05], W('#e3aa6c', 0)); k.box([b, .45, .7], [2.5, .05, .7], W(AMBER, 0)); for (const s of [-1, 1]) for (const z of [0, 1.38]) k.box([b + s * 2.52, 1.13, z], [.10, 1.13, .10], W(HONEY, 1));
  for (let i = 0; i < 4; i++) { const x = b - 1.86 + i * 1.24; k.box([x, 2.06, 1.48], [.54, .15, .04], W('#edbd80', 0), { b: .03 }); k.ball([x, 2.06, 1.55], .055, .055, .05, '#fff0d6', UP, 12, 8); }
  for (let i = 0; i < 9; i++) k.box([b - 2.44 + i * .61, 3.62, -.16], [.295, 1.28, .04], W('#e6b57c', 1)); k.box([b, 4.92, -.02], [2.80, .06, .26], W(HONEY, 0)); k.box([b, 3.62, .02], [2.68, .05, .16], W(HONEY, 0));
  const cards = [['#f3b9b6', 0], ['#cfdcb4', 0], ['#fff3dc', 0], ['#cfc0e6', 0], ['#f6d58c', 0]]; cards.forEach(([c], i) => { const x = b - 2.2 + i * .42; k.box([x, 3.92, .06], [.16, .24, .025], { c, v: .05 }, { b: .012 }); for (let a = 0; a < 5; a++) k.ball([x + cos(a * TAU / 5) * .05, 3.94 + sin(a * TAU / 5) * .05, .09], .036, .036, .01, i % 2 ? '#fffaf0' : '#d9707a', UP, 8, 6); });
  pot(k, [b + .55, 3.67, .02], .30, '#f0dcc0'); pot(k, [b + 1.1, 3.67, .02], .34, '#e6a87e'); pot(k, [b + 1.7, 3.67, .02], .34); pot(k, [b + 1.7, 3.80, .02], .34, '#e29468'); pot(k, [b + 2.25, 3.67, .02], .28, '#f0dcc0');
  bin(k, m, r, [b - 1.35, 2.39, .75], .95, .42, .42, { planks: 1 }); trowel(k, m, [b + .55, 2.42, 1.0]); k.grid(20, 8, (u, v) => { const a = u * TAU, d = (1 - v) * .5; return [[b + .35 + sin(a) * d * 1.3, 2.38 + .26 * v * (1.6 - v * .6) + .015 * sin(a * 7 + v * 20), .45 + cos(a) * d * .8], SOIL, .9 + .1 * sin(a * 9 + v * 30)]; });
  pot(k, [b - 1.8, .5, .8], .9); pot(k, [b - .55, .5, .8], .8, '#f0dcc0'); pot(k, [b - .55, .72, .8], .8, '#e6a87e'); sack(k, m, [b + 1.5, .5, .85], .95, .1, { c: '#eaa9a4', label: 420 }); bucket(k, [b + 2.1, 0, 2.6], .5); sack(k, m, [b - 1.9, 0, 2.75], .85, .15, { c: '#dcc092', label: 840, open: true });
  for (const [x, y] of [[-1.75, 6.5], [0, 6.05], [1.75, 6.5]]) basket(k, r, b + x, y, .9); basket(k, r, -3.6, 6.7, .4); basket(k, r, 3.55, 6.9, .4);
}
export const PB = () => { const l = [], L = -BX; row(l, 'tulip', 0, [L - 1.36, 1.10, 1.75], 1.2, .55, 5, { h: .98 }); row(l, 'daisy', 0, [L + 1.36, 1.10, 1.75], 1.2, .55, 5, { h: .8 }); row(l, 'lavender', 0, [L, 2.56, .15], 2.45, .5, 11, { h: 1.05 }); row(l, 'sunflower', 0, [L, 4.36, -1.35], 2.3, .45, 6, { h: 1.75 });
  const s = i => { const [y, z] = T3[Math.floor(i / 3)]; return [(i % 3 - 1) * 1.78, y, z]; }; pots(l, [['daisy', 0, s(0), .96], ['tulip', 1, s(1), .96], ['lavender', 0, s(2), .96], ['peony', 0, s(3), .96], ['ranunculus', 0, s(4), .96], ['gypsophila', 0, s(5), .96], ['sunflower', 0, s(6), .96], ['poppy', 0, s(7), .96, .5], ['cosmos', 0, s(8), .96]]);
  const b = BX, add = (k, q) => l.push([k, q]); [['cosmos', 0, -1.75, 6.5], ['forgetmenot', 0, 0, 6.05], ['anemone', 0, 1.75, 6.5]].forEach(([id, c, x, y], i) => { for (let j = 0; j < 2; j++) tuft(add, id, c, [b + x + (j - .5) * .3, y, .9], { size: .62, n: 3, h: .72, seed: i * 9 + j * 4 + 2, wide: .5 }); });
  row(l, 'daisy', 0, [b - 1.35, 2.86, .75], .85, .36, 5, { h: .35, g: .45, size: .3 }); pots(l, [['orchid', 0, [b + 1.15, 2.39, .55], .62], ['hydrangea', 0, [b + 2.15, 2.39, .55], .62], ['monstera', 0, [-3.45, 0, -1.2], 1.15], ['fern', 0, [3.45, 0, -1.4], 1.15], ['delphinium', 0, [-10.9, 0, -.6], 1.2], ['sunflower', 0, [10.9, 0, -.8], 1.2]]); return l; };

/* C: standing in the middle: an alley between big soil bins, shelves at the far end */
export function C(m, r) {
  const k = shop(m, r), W = k.wood, B = -8.2; house(k, m, r, { X0: -5.2, X1: 5.2, B, F: 6, vines: 1.3 });
  [2.3, -1.1, -4.5].forEach((z, i) => { for (const s of [-1, 1]) bin(k, m, r, [s * 2.12, 0, z], 1.42, 1.02, .95, { turn: -s * PI / 2, s: i + (s > 0) }); });
  T3.forEach(([y, z]) => { m.at([0, 0, B + 1.9], UP, 0, 1, () => plank(k, y, z * .7, 2.5, .5)); }); for (const s of [-1, 1]) for (const [y, z] of T3) k.box([s * 2.5, y / 2, B + 1.9 + z * .7 - .5], [.07, y / 2, .07], W('#d2955a', 1));
  for (const s of [-1, 1]) { for (const y of [4.3]) { k.box([s * 4.55, y, -1.5], [.5, .06, 5.6], W(HONEY, 2)); for (let z = -6.5; z < 4; z += 2.1) k.beam([s * 5.0, y - .7, z], [s * 4.2, y - .05, z], .05, .05, W(AMBER, 1)); } }
  bulbs(k, [-4.2, 7.6, 3.5], [-2.6, 7.6, -7.5], 4, 6, .5); bulbs(k, [4.2, 7.6, 3.5], [2.6, 7.6, -7.5], 4, 6, .5); cat(k, m, [.05, 0, 2.2], .66, .1); can(k, m, [-.42, 0, -1.2], .55, 3.95); sack(k, m, [.5, 0, -3.6], .75, -.2, { c: '#eaa9a4', label: 420 });
  basket(k, r, -2.2, 6.3, -2); basket(k, r, 2.2, 6.3, -2);
}
export const PC = () => { const l = [], at = (s, z) => [s * 2.12, 1.0, z], t = { turn: 1, rows: 3 }; row(l, 'tulip', 0, at(-1, 2.3), 1.3, .92, 4, { ...t, h: .95 }); row(l, 'daisy', 0, at(1, 2.3), 1.3, .92, 4, { ...t, h: .8 }); row(l, 'lavender', 0, at(-1, -1.1), 1.3, .92, 6, { ...t, h: 1.1 }); row(l, 'rose', 1, at(1, -1.1), 1.3, .92, 4, { ...t, h: 1.0 }); row(l, 'sunflower', 0, at(-1, -4.5), 1.3, .92, 4, { ...t, h: 1.7 }); row(l, 'peony', 0, at(1, -4.5), 1.3, .92, 4, { ...t, h: 1.2 });
  const ids = ['daisy', 'ranunculus', 'gypsophila', 'cosmos', 'aster', 'fern', 'poppy', 'anemone', 'gerbera']; pots(l, ids.map((id, i) => [id, 0, [(i % 3 - 1) * 1.6, T3[Math.floor(i / 3)][0], -6.3 + T3[Math.floor(i / 3)][1] * .7], .85])); const side = ['hydrangea', 'fern', 'daisy', 'lavender']; pots(l, side.flatMap((id, i) => [-1, 1].map(s => [side[(i + (s > 0)) % 4], 0, [s * 4.45, 4.36, 2.2 - i * 2.4], .7]))); return l; };
