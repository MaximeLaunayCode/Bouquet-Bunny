// The flower cart beside the house: a wagon with buckets of single stems, under a striped awning, and the blossom tree it stands under.
import { shop, trail, HONEY, AMBER, CREAM, SLATE } from './sets.js';
import { COAT } from './house.js';
import { PAT } from './mesh.js';
import { TAU, lerp } from './math.js';
const { sin, cos, PI, abs, max, min } = Math, UP = [0, 1, 0];
export const HALF = 1.62, DECK = 1.22, STEP = 1.72, ZF = .78, ZB = -.62;
// Where the buckets stand: three in front, three on a step behind them.
export const BUCKETS = [[-1.0, DECK, .38], [0, DECK, .38], [1.0, DECK, .38], [-1.0, STEP, -.28], [0, STEP, -.28], [1.0, STEP, -.28]], PAIL = .40;
export const pail = (k, p, s, c) => { k.turned(p, [[.02, 0], [.56, 0], [.60, .06], [.72, 1.0], [.76, 1.06], [.72, 1.08], [.64, .5], [.02, .5]].map(q => q.map(v => v * s)), c, { shine: .4 }); for (const y of [.28, .78]) k.grid(36, 5, (u, v) => { const a = u * TAU, b = v * TAU, R = (.60 + .12 * y + .022 * cos(b) + .012) * s; return [[p[0] + sin(a) * R, p[1] + y * s + .022 * s * sin(b), p[2] + cos(a) * R], '#fff4e2', 1]; }, PAT.paint, .4); };
export const cart = (id, pails = 6) => (m, r) => {
  const k = shop(m, r), C = COAT[id], W = k.wood, body = { c: C.board, pat: PAT.board, ax: 0, v: .06 }, cream = { c: CREAM, pat: PAT.board, v: .04 };
  // the wagon: boards on a frame, a step at the back, a cream rim
  for (let i = 0; i < 3; i++) for (const z of [ZF, ZB - .06]) k.box([0, .74 + i * .165, z], [HALF, .076, .05], body, { b: .02 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box([s * (HALF - .04), .74 + i * .165, (ZF + ZB) / 2], [.05, .076, (ZF - ZB) / 2], { ...body, ax: 2 }, { b: .02 });
  k.box([0, DECK - .03, (ZF + ZB) / 2], [HALF - .05, .035, (ZF - ZB) / 2 - .02], W(HONEY, 0)); k.box([0, DECK + .02, ZF + .03], [HALF + .07, .055, .07], { ...cream, ax: 0 }); for (const s of [-1, 1]) k.box([s * (HALF + .02), DECK + .02, (ZF + ZB) / 2], [.06, .055, (ZF - ZB) / 2 + .05], { ...cream, ax: 2 });
  k.box([0, (DECK + STEP) / 2, -.28], [HALF - .12, (STEP - DECK) / 2, .32], W('#e3aa6c', 0)); k.box([0, STEP - .02, -.28], [HALF - .08, .035, .36], W(HONEY, 0));
  // wheels: a rim, spokes and a brass hub
  for (const [x, z] of [[-1.02, ZF + .16], [1.02, ZF + .16], [-1.02, ZB - .2], [1.02, ZB - .2]]) { const R = .60, y = R + .02;
    k.grid(56, 10, (u, v) => { const a = u * TAU, b = v * TAU, q = R - .055 + .062 * cos(b); return [[x + sin(a) * q, y + cos(a) * q, z + .055 * sin(b)], '#fff1da', .86 + .14 * cos(b)]; }, PAT.paint, .15);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2; k.beam([x, y, z], [x + sin(a) * (R - .08), y + cos(a) * (R - .08), z], .034, .026, { c: C.awn }); }
    k.ball([x, y, z + .01], .12, .12, .07, '#e8b95a', UP, 18, 12, PAT.paint, .5); }
  for (const z of [ZF + .02, ZB - .06]) k.beam([-1.3, .60, z], [1.3, .60, z], .05, .05, W(AMBER, 0));
  // two handles to pull it by, and a prop
  for (const z of [ZF - .12, ZB + .12]) { k.rod([HALF, 1.05, z], [HALF + .80, 1.22, z], .05, HONEY, .045, 10, 6); k.ball([HALF + .82, 1.225, z], .075, .065, .065, C.awn, UP, 12, 8, PAT.paint, .3); }
  k.beam([HALF - .12, .62, .1], [HALF - .02, .02, .1], .05, .05, W(AMBER, 1));
  // four posts and the awning
  const Y = 3.62; for (const x of [-1, 1]) for (const z of [ZF - .02, ZB + .02]) { k.box([x * (HALF - .06), (DECK + Y) / 2, z], [.05, (Y - DECK) / 2, .05], { ...cream, ax: 1 }); } for (const z of [ZF - .02, ZB + .02]) k.box([0, Y, z], [HALF, .05, .05], { ...cream, ax: 0 });
  const N = 11, AW = HALF + .22, zf = ZF + .42, zb = ZB - .3, top = 4.42; for (const side of [1, -1]) for (let i = 0; i < N; i++) { const x0 = -AW + i * 2 * AW / N, q = 2 * AW / N; k.grid(8, 18, (u, v) => { const e = max(0, (v - .74) / .26), t = min(1, v / .74), z = side > 0 ? lerp(.08, zf, t) : lerp(.08, zb, t); return [[x0 + (side > 0 ? u : 1 - u) * q, lerp(top, Y + .12, t ** .9) - e * .27 + e * .12 * (1 - sin(u * PI)), z + .03 * e * side], i % 2 ? '#fff4de' : C.awn, .95 + .05 * sin(u * PI)]; }, PAT.burlap, .02); }
  for (const s of [-1, 1]) k.grid(8, 8, (u, v) => { const z = lerp(zb, zf, u), h = u < (.08 - zb) / (zf - zb) ? (z - zb) / (.08 - zb) : (zf - z) / (zf - .08); return [[s * (AW - .04), Y + .10 + v * max(0, h) * (top - Y - .05), z], '#fff4de', .95]; }, PAT.burlap, .02);
  k.rod([-AW, top + .02, .08], [AW, top + .02, .08], .055, '#e8b95a', .055, 12, 2); for (const s of [-1, 1]) k.ball([s * AW, top + .02, .08], .09, .09, .09, '#e8b95a', UP, 14, 10, PAT.paint, .4);
  const tones = [C.awn, '#fff0d8', C.board]; BUCKETS.slice(0, pails).forEach((p, i) => pail(k, p, PAIL, i < 3 ? tones[[1, 0, 1][i]] : tones[[2, 1, 2][i - 3]]));
  for (const s of [-1, 1]) trail(k, r, [s * (HALF - .04), Y - .02, ZF + .05], 3, .9, .4, .22);
  // a little slate between the wheels names the flower of the day
  k.box([0, .80, ZF + .10], [.40, .30, .03], W(HONEY, 0), { b: .02 }); k.print(SLATE, (u, v) => [lerp(-.35, .35, u), lerp(.55, 1.05, v), ZF + .135]);
};
// An old blossom tree with a round crown.
export const tree = (m, r) => { const k = shop(m, r), bark = '#a8765a'; const limb = (a, b, R, Q, n = 10) => k.rod(a, b, R, bark, Q, 14, n, PAT.bark);
  limb([0, -.1, 0], [.12, 1.9, 0], .42, .30); limb([.12, 1.85, 0], [-.05, 3.6, .02], .30, .24); limb([-.05, 3.5, 0], [-1.45, 5.3, .1], .20, .11); limb([-.05, 3.4, 0], [1.35, 5.2, .1], .20, .11); limb([-.05, 3.5, 0], [.05, 6.2, 0], .22, .10);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .4; limb([sin(a) * .22, .32, cos(a) * .22], [sin(a) * .72, -.05, cos(a) * .6], .16, .07, 4); }
  const cols = ['#f3b3bd', '#f7c6cb', '#ee9fae', '#fad8d6']; CROWN.forEach(([x, y, z, R], i) => k.grid(44, 26, (u, v) => { const a = u * TAU, b = (v - .5) * PI, q = R * .93 * (1 + .04 * sin(a * 3 + b * 4 + i * 2)); return [[x + sin(a) * cos(b) * q, y + sin(b) * q * .86, z + cos(a) * cos(b) * q * .8], cols[i % 3], .74 + .26 * v]; }, PAT.paint, .02));
  // little five-petalled flowers, evenly spread over the crown
  const pal = ['#fff0ee', '#fde0e0', '#ffe9e4']; CROWN.forEach(([x, y, z, R], n) => { const N = Math.round(46 * R * R); for (let i = 0; i < N; i++) { const h = 1 - 2 * (i + .5) / N, a = i * 2.39996 + n, w = Math.sqrt(1 - h * h), d = [sin(a) * w, h, cos(a) * w], q = R * .945, P = [x + d[0] * q, y + d[1] * q * .86, z + d[2] * q * .8];
    if (d[2] < -.25 || CROWN.some(([X, Y, Z, Q], j) => j !== n && ((P[0] - X) / Q) ** 2 + ((P[1] - Y) / Q / .86) ** 2 + ((P[2] - Z) / Q / .8) ** 2 < .93)) continue; const c = pal[i % 3], S = .085 + .03 * r();
    m.at(P, d, r() * 6, S, () => { for (let e = 0; e < 5; e++) { const b = e / 5 * TAU; k.ball([sin(b) * .95, .10, cos(b) * .95], .72, .20, .72, c, UP, 10, 6, PAT.paint, .04); } k.ball([0, .24, 0], .42, .22, .42, '#f6c667', UP, 9, 6, PAT.paint, .1); }); } }); };
export const CROWN = [[-1.7, 5.7, -.1, 1.15], [1.65, 5.6, -.1, 1.15], [0, 5.5, .35, 1.15], [-.95, 6.9, 0, 1.25], [1.0, 6.85, 0, 1.2], [0, 7.8, -.1, 1.15], [-2.45, 5.0, .1, .72], [2.45, 4.95, .1, .70], [.1, 6.4, .7, 1.0]];
// A sign on two posts, its board at BOARD, marks the place before the cart is there.
export const BOARD = [0, 1.20, .12];
export const place = (m, r) => { const k = shop(m, r), W = k.wood; for (const s of [-1, 1]) k.box([s * .72, .72, 0], [.06, .74, .055], W(AMBER, 1)); k.box([0, 1.20, .06], [1.0, .48, .05], W(HONEY, 0), { b: .05 }); k.box([0, 1.20, .115], [.90, .39, .02], { c: '#fff3dc', pat: PAT.board, v: .03 }, { b: .015 });
  let q = null; const P = [[-1.7, -.7], [-1.7, .9], [1.7, .9], [1.7, -.7]]; for (const [x, z] of P) { k.box([x, .30, z], [.05, .34, .05], W(HONEY, 1)); k.ball([x, .68, z], .07, .07, .07, '#ec8c94', UP, 12, 8, PAT.paint); } for (let i = 1; i < 4; i++) { q = null; for (let j = 0; j <= 10; j++) { const t = j / 10, e = [lerp(P[i - 1][0], P[i][0], t), .56 - .14 * sin(t * PI), lerp(P[i - 1][1], P[i][1], t)]; if (q) k.rod(q, e, .018, '#fff2e0', .018, 6, 1, PAT.paint); q = e; } } };
