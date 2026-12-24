// The wrapping room under the roof: its walls and the open roof above them, the table where bouquets are wrapped, the rolls of paper, and the paper round a bouquet.
import { shop, pot } from './sets.js';
import { PAT } from './mesh.js';
import { tilePx } from './papers.js';
import { PAPER, COAT } from './house.js';
import { ROOM, ATTIC, EAVES, RIDGE, ROUND, half, roofAt, headroom } from './decor.js';
import { PAPERS } from './wrapping.js';
import { TAU, lerp } from './math.js';

const { sin, cos, PI, min, max, round, floor, hypot, sqrt } = Math, UP = [0, 1, 0], { back: ZB, front: ZF, y: Y0 } = ROOM, w = half(ATTIC), f = .16, X = w + f * 2 + .52, ZC = (ZB + ZF) / 2, ZH = (ZF - ZB) / 2, LOW = .72, cream = { c: '#fff4dc', pat: PAT.board, v: .04 }, ceil = x => headroom(x, ATTIC), BEAM = '#d99b5b';
const raised = build => (m, r) => { const n = m.P.length; build(m, r); for (let i = n + 1; i < m.P.length; i += 3) m.P[i] += Y0; }; // everything below is measured from the attic's floor
const rafters = (k, z) => { for (const s of [-1, 1]) k.beam([s * w, ceil(w) - .05, z], [0, ceil(0) - .05, z], .07, .09, k.wood(BEAM, 0)); };

/* ---------- the room ---------- */
// Wallpaper cut to the slope of the roof, boards below it, and the round window.
export const atticWalls = id => raised((m, r) => {
  const k = shop(m, r), [tile, low, trim = '#fff6e6'] = PAPER[id], px = tilePx(tile), S = .92, c = { c: trim, pat: PAT.board, v: .03 };
  for (let a = -w; a < w - .01; a += S / 2) for (let b = LOW; b < RIDGE; b += S) { const e = min(S / 2, w - a), u0 = round((a + w) / (S / 2)) % 2 / 2; if (b > max(ceil(a), ceil(a + e))) continue; k.grid(4, 6, (u, v) => { const x = a + u * e; return [[x, min(b + v * S, max(b, ceil(x))), ZB], '#fff', 1]; }, PAT.paint); k.print([px[0] + px[2] * u0, px[1], px[2] / 2, px[3]], (u, v) => { const x = a + u * e; return [x, min(b + v * S, max(b, ceil(x))), ZB + .004]; }, 4, 6, 1); }
  for (let a = -w; a < w - .05; a += .42) k.box([a + .21, LOW / 2, ZB + .03], [.202, LOW / 2, .05], { c: low, pat: PAT.board, ax: 1, v: .04 }, { b: .02 }); k.box([0, LOW, ZB + .06], [w, .05, .09], { ...c, ax: 0 }); k.box([0, .08, ZB + .07], [w, .08, .07], { ...c, ax: 0 });
  for (const s of [-1, 1]) { const h = ceil(w); k.box([s * (w + .02), h / 2, ZC], [.03, h / 2 + .05, ZH], { c: low, pat: PAT.board, ax: 2, v: .04 }); k.box([s * (w - .03), .08, ZC], [.05, .08, ZH], { ...c, ax: 2 }); }
  const y = ROUND.y - Y0, z = ZB + .02, R = .46; k.print([600, 200, 400, 400], (u, v) => { const a = u * TAU; return [sin(a) * R * v, y + cos(a) * R * v, z + .03]; }, 36, 2, .3); k.grid(48, 10, (u, v) => { const a = u * TAU, b = v * TAU, q = R + .09 * cos(b); return [[sin(a) * q, y + cos(a) * q, z + .06 + .09 * sin(b)], trim, 1]; }, PAT.paint, .1); k.box([0, y, z + .06], [.03, R, .035], { c: trim }); k.box([0, y, z + .06], [R, .03, .035], { c: trim });
});
// The walls from outside, up to the eaves. This much stays when the roof is lifted off.
export const atticShell = house => raised((m, r) => {
  const k = shop(m, r), h = ceil(w), pl = { c: COAT[house].wall, pat: PAT.plaster }; for (const s of [-1, 1]) { k.box([s * (w + f + .03), h / 2, ZC - .1], [f - .02, h / 2 + .06, ZH + .1], pl); k.box([s * (w + f), h / 2 - .02, ZF], [f + .035, h / 2 + .05, .09], { ...cream, ax: 1 }, { b: .05 }); }
  k.grid(24, 2, (u, v) => { const x = (u - .5) * 2 * (w + f * 2); return [[x, v * ceil(x), ZB - .12], pl.c, .95]; }, PAT.plaster); rafters(k, ZB + .15); k.box([0, -.06, ZF], [w + f * 2 + .05, .12, .13], { ...cream, ax: 0 }, { b: .05 });
});
// The roof, open at the front: rafters and boards below, tiles above.
export const atticRoof = house => raised((m, r) => {
  const k = shop(m, r), C = COAT[house]; for (const z of [ZC, ZF - .12]) rafters(k, z);
  for (const s of [-1, 1]) { for (let i = 0; i < 10; i++) { const z = ZB + (i + .5) * .39; k.grid(8, 2, (u, v) => { const x = s * w * (1 - u); return [[x, ceil(x) + .01, z + (v - .5) * .376 * s], '#fff0dc', .93 + .07 * u]; }, PAT.board); }
    k.grid(20, 2, (u, v) => { const x = s * (w + f * 2) * (1 - u); return [[x, roofAt(x) - .02 - v * .26, ZF + .10], C.wall, 1]; }, PAT.plaster); k.beam([s * (w + f * 2), roofAt(w + f * 2) - .30, ZF + .08], [0, roofAt(0) - .30, ZF + .08], .05, .10, cream);
    k.grid(6, 24, (u, v) => { const x = X * (1 - v); return [[s * x, roofAt(x) + .06, lerp(ZB - .4, ZF + .30, u)], C.roof[0], .9 + .1 * sin(v * 60)]; }, PAT.plaster);
    const L = 15; for (const [z, d, n] of [[ZF + .24, -.02, 0], [ZF + .30, .17, 1]]) for (let i = 0; i < L; i++) { const x = X * (1 - (i + .5) / L), q = X / L * .74; k.ball([s * x, roofAt(x) - d - .02, z], q, q * 1.15, .045, C.roof[i % 2 + n], UP, 14, 8, PAT.paint, .08); } k.beam([s * X, roofAt(X) + .16, ZF + .28], [0, roofAt(0) + .16, ZF + .28], .07, .07, cream); }
  k.ball([0, RIDGE + .26, ZF + .28], .15, .15, .15, '#f3c469', UP, 16, 12, PAT.paint, .4); k.ball([0, RIDGE + .44, ZF + .28], .06, .10, .06, '#f3c469', UP, 12, 8, PAT.paint, .4);
  const cx = w * .55, y = roofAt(cx); k.box([cx, y + .55, -.9], [.34, .85, .30], { c: '#eeb08c', pat: PAT.bricks }, { b: .02 }); k.box([cx, y + 1.42, -.9], [.41, .07, .37], { c: '#f6dcbc', pat: PAT.plaster }, { b: .03 }); for (const d of [-.14, .14]) pot(k, [cx + d, y + 1.48, -.9], .22);
});
// Fairy lights along the front of the roof, or along the back wall while the roof is off.
export const lights = front => raised((m, r) => { const k = shop(m, r), z = front ? ZF - .30 : ZB + .30, N = 8, at = i => [w - .15 - i * .42, i % 2]; for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const [x, odd] = at(i), y = ceil(x) - .20 - .05 * odd; k.ball([s * x, y - .06, z], .055, .07, .055, '#ffd98a', UP, 10, 8, PAT.glow); k.rod([s * x, y - .01, z], [s * x, y + .07, z], .014, '#c99a56', .014, 6, 1, PAT.paint); if (i) { const [q, o] = at(i - 1); k.rod([s * x, y + .06, z], [s * q, ceil(q) - .14 - .05 * o, z], .010, '#c99a56', .010, 6, 1, PAT.paint); } } });

/* ---------- its furniture. T: a tone of furniture.js ---------- */
const roll = (k, a, b, R, c) => { k.rod(a, b, R, c, R, 22, 1, PAT.paint); const d = b.map((v, i) => v - a[i]), l = hypot(...d), n = d.map(v => v / l); for (const p of [a, b]) { k.ball(p, R, .008, R, '#f6e6cd', n, 16, 5, PAT.paint); k.ball(p, R * .4, .014, R * .4, '#b98a5a', n, 12, 5, PAT.paint); } };
const spool = (k, [x, y, z], R, c) => { for (const h of [-.06, .06]) k.ball([x, y + h, z], R * 1.15, .014, R * 1.15, '#e6bd86', UP, 18, 6, PAT.paint); k.rod([x, y - .055, z], [x, y + .055, z], R, c, R, 18, 1, PAT.burlap); };
// Where bouquets are wrapped: a low chest of drawers with a roll of paper on its end, ribbons and scissors. TOP: its height, SPOT: where the bouquet stands on it.
export const TOP = 1.04, SPOT = [-.05, .16];
export function wrapping(k, T) {
  const W = (c, a) => k.wood(T.wood[c], a), w = 1.35, D = .48, H = .94, cr = { c: T.low, pat: PAT.board, v: .04 }, t = TOP;
  k.box([0, H / 2, 0], [w, H / 2, D], cr); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = -w + (2 * i + 1) * w / 3, y = .28 + j * .42; k.box([x, y, D + .02], [w / 3 - .05, .17, .03], { c: T.trim, pat: PAT.board }); k.box([x, y, D + .045], [w / 3 - .11, .115, .02], cr); k.ball([x, y, D + .09], .045, .045, .04, '#ecc06c', UP, 10, 8, PAT.paint, .5); }
  k.box([0, .05, .02], [w + .02, .06, D + .03], { c: T.trim }); k.box([0, H + .04, .03], [w + .10, .06, D + .10], W(0, 0));
  for (const s of [-1, 1]) k.box([-w + .34 + s * .30, t + .16, -.22], [.03, .17, .09], W(2, 1)); roll(k, [-w + .07, t + .22, -.22], [-w + .61, t + .22, -.22], .13, T.cloth); k.grid(4, 12, (u, v) => [[-w + .10 + u * .48, t + .012 + .19 * (1 - v) ** 3, -.10 + v * .62], T.cloth, 1], PAT.paint);
  ['#f3c469', '#fff2e0', '#9cc4b0'].forEach((c, i) => spool(k, [w - .28, t + .07 + i * .13, .05], .13, c)); spool(k, [w - .58, t + .07, .22], .11, '#ee9aa2');
  k.rod([w - .95, t + .03, .28], [w - .72, t + .03, .05], .014, '#c9ccd2', .02, 8, 1, PAT.paint, .6); k.rod([w - .92, t + .03, .05], [w - .75, t + .03, .28], .014, '#c9ccd2', .02, 8, 1, PAT.paint, .6); for (const [a, b] of [[w - .69, .02], [w - .72, .32]]) k.grid(14, 6, (u, v) => { const p = u * TAU, q = v * TAU; return [[a + cos(p) * (.05 + .014 * cos(q)), t + .03 + .014 * sin(q), b + sin(p) * (.05 + .014 * cos(q))], '#e58a94', 1]; }, PAT.paint, .4);
}
// The rolls of paper you own, on pegs: one to a peg, two once there are more than four.
export function rolls(k, T, papers = ['rose']) {
  const W = (c, a) => k.wood(T.wood[c], a), n = papers.length > 4 ? 2 : 1, l = 1.12 / n; for (const s of [-1, 1]) k.box([s * .61, 0, .08], [.045, .52, .08], W(2, 1));
  for (let i = 0; i < 4; i++) { const y = .37 - i * .25; k.box([0, y - .105, .12], [.58, .02, .09], W(0, 0)); for (let j = 0; j < n; j++) { const p = PAPERS[papers[i * n + j]]; if (p) roll(k, [-.56 + j * l + .015, y, .13], [-.56 + (j + 1) * l - .015, y, .13], .082, p.c[0]); } }
}

/* ---------- paper round a bouquet ---------- */
// It stands where a vase would, on the measure of the vase named here, so that one shape fits every bouquet.
export const LIKE = 'flute', FOOT = .42; const H = 2.99, MOUTH = 1.60, NECK = .34;
const rad = v => lerp(FOOT, NECK, min(1, v / .3)) + (v > .3 ? (MOUTH - NECK) * ((v - .3) / .7) ** .95 : 0), edge = a => 1 + .13 * cos(a * 5 + .6) + .05 * sin(a * 3) - .22 * max(0, cos(a)) ** 2, fold = (a, v) => 1 + .045 * sin(a * 14) * v;
// The edge dips in front, to show the flowers; heads stand at least SHOW high to be seen over it.
export const SHOW = 2.75;
// How far from the middle its inside is, in direction a at height y. Above the edge there is ever more room. within() in shaders.js does the same.
export function inPaper(a, y) { const g = edge(a) - 1, x = max(0, y) / H, v = x < .5 ? x : min(1, 2 * x / (1 - g + sqrt(max(0, (1 - g) ** 2 + 8 * g * x)))); return rad(v) * fold(a, v) - .04 + 1.2 * max(0, y - (1 + g) * H); }
const INK = { dots: (a, b) => (round(a * 26) + round(b * 12)) % 2 === 0 && hypot(a * 26 - round(a * 26), (b * 12 - round(b * 12)) * 1.1) < .30, stripes: a => (a * 26 + 100) % 1 < .36, checks: (a, b) => ((a * 20 + 100) % 1 < .5) !== ((b * 11) % 1 < .5) };
export const wrapped = id => (m, r) => {
  const { c: [c, lining, ribbon], ink, pattern } = PAPERS[id], k = shop(m, r), print = INK[pattern] || (() => false), P = (a, v, o = 0) => { const h = v * H * (v > .5 ? lerp(1, edge(a), (v - .5) * 2) : 1), q = rad(v) * fold(a, v) + o; return [sin(a) * q, h + .01, cos(a) * q]; };
  k.grid(pattern ? 156 : 90, pattern ? 72 : 26, (u, v) => { const a = u * TAU; return [P(a, v), print(u, v) ? ink : c, .93 + .07 * sin(a * 14)]; }, PAT.paint); k.grid(70, 12, (u, v) => { const a = -u * TAU; return [P(a, .45 + v * .55, -.02), lining, .9 + .06 * sin(a * 14)]; }, PAT.paint);
  k.grid(pattern ? 46 : 14, pattern ? 56 : 20, (u, v) => { const a = lerp(-.75, .55, u) * (.35 + .65 * v), b = .26 + v * .66; return [P(a, b, .035 + .02 * sin(u * PI)), u > .93 || u < .07 ? lining : print(a / TAU + 1, b) ? ink : c, 1]; }, PAT.paint); // the front flap folded over
  const y = .30 * H, z = .40; k.grid(48, 6, (u, v) => { const a = u * TAU, q = .375 + .02 * sin(v * PI); return [[sin(a) * q, y - .07 + v * .14, cos(a) * q], ribbon, .95 + .05 * sin(a * 9)]; }, PAT.burlap);
  for (const s of [-1, 1]) { k.grid(20, 12, (u, v) => { const a = u * TAU, x = s * (.05 + .36 * sin(v * PI / 2)), g = .16 * sin(v * PI) + .03; return [[x, y + .06 + .16 * v + sin(a) * g, z + .05 + cos(a) * .07], ribbon, .9 + .1 * cos(a)]; }, PAT.burlap); for (const d of [-1, 1]) k.grid(4, 12, (u, v) => [[s * (.03 + v * .20) + d * (u - .5) * .11, y - v * .46, z + .03 + .03 * sin(v * 5)], ribbon, .95], PAT.burlap); }
  k.ball([0, y, z + .06], .08, .08, .07, ribbon, UP, 14, 10, PAT.burlap);
};
// For its sticker: a roll of paper with a spool of ribbon before it.
export const onlyRoll = (m, r) => { const k = shop(m, r); roll(k, [-.62, .24, -.12], [.62, .24, -.12], .24, PAPERS.rose.c[0]); k.grid(8, 14, (u, v) => { const a = v * 1.2; return [[-.56 + u * 1.12, v < .4 ? .24 + .25 * cos(PI / 2 + v / .4 * PI / 2) + .005 : .012, v < .4 ? -.12 + .25 * sin(PI / 2 + v / .4 * PI / 2) : -.12 + (v - .4) * .9], PAPERS.rose.c[0], 1]; }, PAT.paint); spool(k, [.30, .09, .42], .20, '#fff2e0'); spool(k, [-.28, .09, .46], .17, '#f3c469'); };
