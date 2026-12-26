// The flower house itself: open at the front like a doll's house, with a street before it. Its rooms are filled by furniture.js.
import { shop, pot, trail, bucket, mailbox, board, HONEY, AMBER, CREAM, SIGN } from './sets.js';
import { tilePx } from './papers.js';
import { PAT } from './mesh.js';
import { ROOM, UP as TEA, half, tall } from './decor.js';
import { door } from './tea.js';
import { TAU, lerp } from './math.js';

const { sin, cos, PI, abs, min, max } = Math, UP = [0, 1, 0], { back: ZB, front: ZF, y: Y0, h: H0 } = ROOM, TOP = 5.62, TH = .16, ZC = (ZB + ZF) / 2, ZH = (ZF - ZB) / 2, cream = { c: CREAM, pat: PAT.board, v: .04 };
// How each wallpaper, floor and house of decor.js is drawn. tile: its number in papers.js; low: the boards under the paper.
export const PAPER = { rose: [0, '#fff0dc'], stripes: [4, '#cfe0cb'], meadow: [1, '#b7cb9f', '#fffaec'], gingham: [11, '#f3b9b0'], lemon: [2, '#a9cdd6', '#fffaf0'], blue: [5, '#fff0dc'], moon: [3, '#8a82b4', '#f4e6d6'] };
export const GROUND = { honey: [HONEY, '#e3aa6c'], pale: ['#fbf0dc', '#f3e2c4'], walnut: ['#b87e64', '#a8705a'], rosy: 6, sage: 7, clay: 8, dusk: 9 };
export const COAT = { rose: { wall: '#f8bfa8', board: '#a9cfbd', awn: '#ec8c94', roof: ['#e27f86', '#ee9ea0', '#f6b9b4'] }, meadow: { wall: '#dfe3c4', board: '#b7cb9f', awn: '#9dbb82', roof: ['#8fae78', '#a5c08c', '#b7cf9c'] }, lemon: { wall: '#fbe6b0', board: '#a9cdd6', awn: '#8dbccb', roof: ['#7fb0c0', '#97c3cf', '#b2d5db'] }, moon: { wall: '#c9c0e0', board: '#8a82b4', awn: '#8f86c0', roof: ['#7f77b2', '#968ec4', '#aea7d4'] } };

/* ---------- the room ---------- */
export const walls = (id, big) => (m, r) => {
  const k = shop(m, r), w = half(big), [tile, low, trim = '#fff6e6'] = PAPER[id], c = { c: trim, pat: PAT.board, v: .03 }, px = tilePx(tile), S = .92, Y = Y0 + 1.12, H = Y0 + tall(big);
  const paper = (m0, m1, at) => { for (let a = m0; a < m1 - .01; a += S) for (let b = Y; b < H - .01; b += S) { const e = min(S, m1 - a), q = min(S, H - b); k.print([px[0], px[1] + px[3] * (1 - q / S), px[2] * e / S, px[3] * q / S], (u, v) => at(a + u * e, b + v * q), 1, 1, 1); } }, boards = (n, l, at, ax) => { for (let a = n - l; a < n + l - .05; a += .42) { const e = min(.21, (n + l - a) / 2); k.box(at(a + e), ax ? [.05, .54, e - .008] : [e - .008, .54, .05], { c: low, pat: PAT.board, ax: 1, v: .04 }, { b: .02 }); } };
  paper(-w, w, (x, y) => [x, y, ZB]); boards(0, w, x => [x, Y0 + .54, ZB + .03]); for (const y of [[Y, .05, .09, .06], [Y0 + .09, .09, .07, .07], [H - .07, .08, .08, .07]]) k.box([0, y[0], ZB + y[3]], [w, y[1], y[2]], { ...c, ax: 0 });
  for (const s of [-1, 1]) { paper(ZB, ZF, (z, y) => [s * w, y, z]); boards(ZC, ZH, z => [s * (w - .03), Y0 + .54, z], 1); k.box([s * (w - .06), Y, ZC], [.09, .05, ZH], { ...c, ax: 2 }); k.box([s * (w - .07), H - .07, ZC], [.08, .08, ZH], { ...c, ax: 2 }); }
  if (big === TEA) door(k, c);
};
export const floor = (id, big) => (m, r) => {
  const k = shop(m, r), w = half(big), g = GROUND[id]; if (Array.isArray(g)) { for (let z = ZB; z < ZF - .02; z += .355) k.box([0, Y0 - .03, z + .178], [w, .03, .172], { ...k.wood(g[Math.floor(r() * 2)], 0), v: .12 }, { b: .012 }); return; }
  const F = .84, p = tilePx(g); for (let a = -w; a < w - .01; a += F) for (let z = ZF; z > ZB + .01; z -= F) { const e = min(F, w - a), d = min(F, z - ZB); k.print([p[0], p[1] + p[3] * (1 - d / F), p[2] * e / F, p[3] * d / F], (u, v) => [a + u * e, Y0 + .002, z - v * d], 1, 1); }
};
// The walls from outside, up to the ceiling. What lies above is lifted off while you decorate.
export const shell = (id, big) => (m, r) => {
  const k = shop(m, r), w = half(big), pl = { c: COAT[id].wall, pat: PAT.plaster }, up = big === TEA, H = Y0 + tall(big); if (!up) k.box([0, Y0 / 2 - .05, ZC + .1], [w + TH * 2 + .1, Y0 / 2 - .01, ZH + .22], { c: '#ecd3b4', pat: PAT.plaster }, { b: .05 }); k.box([0, H / 2, ZB - .12], [w + TH * 2, H / 2, .1], pl);
  for (const s of [-1, 1]) { const x = s * (w + TH); k.box([x, H / 2, ZC - .1], [TH - .005, H / 2, ZH + .1], pl); k.box([x, H / 2 + .02, ZF], [TH + .035, H / 2 - .02, .09], { ...cream, ax: 1 }, { b: .05 }); if (!up) for (let i = 0; i < 3; i++) k.box([x, .34 + i * .36, ZF + .07], [TH + .06, .16, .07], { c: ['#ecd3b4', '#e4c5a2', '#f3dfc4'][i], pat: PAT.plaster }, { b: .05 }); k.box([x, H + .03, ZC], [TH + .03, .05, ZH + .12], { ...cream, ax: 2 }); }
  k.box([0, H + .03, ZB - .10], [w + TH * 2 + .03, .05, .14], { ...cream, ax: 0 }); for (let i = 0; i < 8; i++) { trail(k, r, [-(w + TH * 2) - .02, up ? .3 + i * .45 : 1 + i * .5, ZF - .1 + r() * .2], 3, .75 + r() * .4, .5, .27); if (i > 1) trail(k, r, [w + TH * 2 + .02, 1 + i * .5, ZF + .05], 3, .8 + r() * .5, .5, .27); }
};
// part 1: only the sign and the awning, with a ledge for the floor above. part 2: only the gable and its tiles, GABLE higher than on a single floor.
export const GABLE = Y0 + tall(TEA) + .10;
export const roof = (id, big, part = 0) => (m, r) => {
  const k = shop(m, r), w = half(big), C = COAT[id], pl = { c: C.wall, pat: PAT.plaster }, f = TH, F0 = Y0 + H0, F1 = TOP - .02;
  // the board with the sign, and a short striped awning
  if (part !== 2) {
  k.box([0, (F0 + F1) / 2, ZC], [w + f * 2, (F1 - F0) / 2, ZH - .02], { c: '#f6dfc2', pat: PAT.board, ax: 0 }); k.box([0, (F0 + F1) / 2 + .02, ZF], [w + f * 2 + .04, (F1 - F0) / 2 + .02, .10], { c: C.board, pat: PAT.board, ax: 0 }); for (const y of [F0 + .02, F1 + .02]) k.box([0, y, ZF + .04], [w + f * 2 + .10, .06, .14], { ...cream, ax: 0 });
  const sw = min(1.62, w * .8), sh = sw * .27; k.box([0, F1 - .38, ZF + .20], [sw + .10, sh + .08, .06], k.wood('#d99b5b', 0), { b: .05 }); k.print(SIGN, (u, v) => [lerp(-sw, sw, u), F1 - .38 + lerp(-sh, sh, v), ZF + .268]);
  const N = Math.round(w * 4.3) | 1, AW = w + f * 2 + .06; for (let i = 0; i < N; i++) { const x0 = -AW + i * 2 * AW / N, q = 2 * AW / N; k.grid(8, 16, (u, v) => { const e = max(0, (v - .7) / .3), t = min(1, v / .7), sc = e * .13 * (1 - sin(u * PI)); return [[x0 + u * q, F0 + .30 - t * .26 - e * .26 + sc, ZF + .10 + t * .80 + .012 * sin(u * PI)], i % 2 ? '#fff4de' : C.awn, .95 + .05 * sin(u * PI)]; }, PAT.burlap, .02); }
  }
  if (part === 1) return k.box([0, F1 + .10, ZF - .1], [w + f * 2 + .1, .07, .3], { ...cream, ax: 0 });
  // gable, tiles and chimney
  const yb = TOP + .1, yr = TOP + w * .72, X = w + f * 2 + .52, top = x => yr - abs(x) * (yr - yb + .30) / X, cap = [0, TOP + w * .28, ZF - .02], R = .40;
  k.grid(24, 12, (u, v) => { const x = (u - .5) * 2 * (w + f * 2); return [[x, lerp(TOP - .05, max(TOP, top(x) - .1), v), ZF - .02], pl.c, .97]; }, PAT.plaster); k.print([600, 200, 400, 400], (u, v) => { const a = u * TAU; return [sin(a) * R * v, cap[1] + cos(a) * R * v, cap[2] + .03]; }, 36, 2, .3); k.grid(48, 10, (u, v) => { const a = u * TAU, b = v * TAU, q = R + .09 * cos(b); return [[sin(a) * q, cap[1] + cos(a) * q, cap[2] + .06 + .09 * sin(b)], '#fff6e6', 1]; }, PAT.paint, .1); k.box([0, cap[1], cap[2] + .06], [.03, R, .035], { c: '#fff6e6' }); k.box([0, cap[1], cap[2] + .06], [R, .03, .035], { c: '#fff6e6' });
  k.box([0, TOP - .02, ZF], [w + f * 2 + .05, .10, .11], { ...cream, ax: 0 }, { b: .05 });
  for (const s of [-1, 1]) { k.grid(6, 24, (u, v) => { const x = X * (1 - v); return [[s * x, top(x) + .06, lerp(ZB - .4, ZF + .30, u)], C.roof[0], .9 + .1 * sin(v * 60)]; }, PAT.plaster);
    const L = big ? 15 : 11; for (const [z, d, n] of [[ZF + .24, -.02, 0], [ZF + .30, .17, 1]]) for (let i = 0; i < L; i++) { const x = X * (1 - (i + .5) / L), q = X / L * .74; k.ball([s * x, top(x) - d - .02, z], q, q * 1.15, .045, C.roof[i % 2 + n], UP, 14, 8, PAT.paint, .08); } k.beam([s * X, top(X) + .16, ZF + .28], [0, top(0) + .16, ZF + .28], .07, .07, cream); }
  k.ball([0, yr + .26, ZF + .28], .15, .15, .15, '#f3c469', UP, 16, 12, PAT.paint, .4); k.ball([0, yr + .44, ZF + .28], .06, .10, .06, '#f3c469', UP, 12, 8, PAT.paint, .4); const cx = w * .55; k.box([cx, top(cx) + .55, -.9], [.34, .85, .30], { c: '#eeb08c', pat: PAT.bricks }, { b: .02 }); k.box([cx, top(cx) + 1.42, -.9], [.41, .07, .37], { c: '#f6dcbc', pat: PAT.plaster }, { b: .03 }); for (const d of [-.14, .14]) pot(k, [cx + d, top(cx) + 1.48, -.9], .22);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) trail(k, r, [s * (w + f * 2 + .02), yb - .1 - i * .35, ZF + .02], 3, .8 + r() * .4, .5, .27);
};

/* ---------- the street ---------- */
export function street(m, r) {
  const k = shop(m, r); k.grid(2, 2, (u, v) => [[(u - .5) * 64, 0, -9 + v * 46], '#f3cda4', 1], PAT.stones, .03);
  for (const s of [-1, 1]) { for (let i = 0; i < (s < 0 ? 54 : 72); i++) { const x = s * (2.7 + i * .42); k.box([x, .8, -3.6], [.12, .8, .04], { ...cream, ax: 1 }); k.box([x, 1.6, -3.6], [.085, .085, .038], { ...cream, ax: 1 }, { dir: [1, 1, 0] }); } for (const y of [.45, 1.1]) k.box([s < 0 ? -14 : 17.8, y, -3.67], [s < 0 ? 11.3 : 15.1, .07, .03], { ...cream, ax: 0 }); }
  for (let i = 0; i < 76; i++) { const x = (i / 75 - .5) * 63 + 4.5 + r() * .5, R = 1.1 + r() * .7, g = ['#a9c26a', '#b9cf78', '#96b45e', '#c6d885'][i % 4]; k.grid(22, 12, (u, v) => { const a = u * TAU, b = (v - .5) * PI, q = R * (1 + .05 * sin(a * 5 + b * 6 + i) + .035 * sin(a * 9 - b * 8)); return [[x + sin(a) * cos(b) * q, .9 + sin(b) * q * 1.05, -5.4 + cos(a) * cos(b) * q * .7], g, .80 + .2 * v]; }); }
}
// By the door: the letter box, and for the bigger shop a chalkboard and buckets of flowers.
export const MAILBOX = big => [half(big) - .02, 0, 2.7];
export const doorstep = big => (m, r) => { const k = shop(m, r); mailbox(k, MAILBOX(big), .82); if (!big) return; board(k, [-3.1, 0, 2.7], .80); bucket(k, [-2.30, 0, 2.35], .42); bucket(k, [-1.72, 0, 2.62], .34); bucket(k, [2.36, 0, 2.35], .40); };
export const STREET_PLANTS = [['peony', 0, [-2.30, .34, 2.35], .48, 6, .72, .40], ['tulip', 1, [-1.72, .28, 2.62], .60, 6, .58, .28], ['hydrangea', 0, [2.36, .32, 2.35], .48, 5, .64, .38]];
// Pegs and a ribbon mark out the bigger shop while it can still be built. PLOT: where its label hangs.
export const PLOT = [-2.22, 1.12, 2.1];
export function plotSign(m, r) {
  const k = shop(m, r), W = k.wood; for (const s of [-1, 1]) { const P = [[s * 2.75, 1.6], [s * 3.85, 1.6], [s * 3.85, -2.4]]; for (const [x, z] of P) { k.box([x, .30, z], [.05, .34, .05], W(HONEY, 1)); k.ball([x, .68, z], .07, .07, .07, '#ec8c94', UP, 12, 8, PAT.paint); } for (let i = 1; i < 3; i++) { const [a, b] = [P[i - 1], P[i]]; let q = null; for (let j = 0; j <= 10; j++) { const t = j / 10, e = [lerp(a[0], b[0], t), .56 - .14 * sin(t * PI), lerp(a[1], b[1], t)]; if (q) k.rod(q, e, .018, '#fff2e0', .018, 6, 1, PAT.paint); q = e; } } }
  const [x, y, z] = PLOT; for (const s of [-1, 1]) k.box([x + s * .50, .62, z - .12], [.05, .62, .045], W(AMBER, 1)); k.box([x, y, z - .04], [.80, .41, .05], W(HONEY, 0), { b: .05 }); k.box([x, y, z + .01], [.71, .33, .02], { c: '#fff3dc', pat: PAT.board, v: .03 }, { b: .015 });
}
