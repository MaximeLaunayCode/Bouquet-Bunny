// What the tea room upstairs has of its own: the cupboard where tea is made, the door the guests come through, and the sign on the roof before it opens.
import { shop } from './sets.js';
import { PAT } from './mesh.js';
import { ROOM, UP as TEA, half } from './decor.js';

const { sin, cos, PI } = Math, TAU = PI * 2, UP = [0, 1, 0], sized = (l, s) => l.map(q => q.map(v => v * s));
const teapot = (k, [x, y, z], s, c, lid = '#fff6e6') => { // round, with its spout to the left and a flower on its belly
  k.turned([x, y, z], sized([[.02, 0], [.20, 0], [.34, .10], [.40, .26], [.36, .42], [.22, .52], [.02, .53]], s), c, { shine: .75, n: 44 }); k.turned([x, y + .50 * s, z], sized([[.22, -.03], [.23, 0], [.20, .06], [.02, .09]], s), lid, { shine: .7, n: 36 }); k.ball([x, y + .65 * s, z], .06 * s, .06 * s, .06 * s, '#f3c469', UP, 12, 10, PAT.paint, .5);
  let a = null; for (let i = 0; i <= 8; i++) { const t = i / 8, p = [x - (.34 + .32 * t) * s, y + (.20 + .10 * sin(t * PI * .5) + .26 * t * t) * s, z]; if (a) k.rod(a, p, (.10 - .05 * t) * s, c, (.10 - .05 * (t + .12)) * s, 14, 1, PAT.paint); a = p; }
  a = null; for (let i = 0; i <= 12; i++) { const t = i / 12 * PI, p = [x + (.32 + .27 * sin(t)) * s, y + (.27 + .17 * cos(t)) * s, z]; if (a) k.rod(a, p, .04 * s, lid, .04 * s, 12, 1, PAT.paint); a = p; }
  for (let i = 0; i < 5; i++) { const b = i * TAU / 5; k.ball([x + sin(b) * .085 * s, y + (.27 + cos(b) * .085) * s, z + .385 * s], .062 * s, .02 * s, .062 * s, '#fffaf0', [0, 0, 1], 12, 8, PAT.paint, .4); } k.ball([x, y + .27 * s, z + .40 * s], .045 * s, .02 * s, .045 * s, '#f3c469', [0, 0, 1], 10, 8, PAT.paint, .4);
};
const cup = (k, [x, y, z], s, c) => { k.turned([x, y, z], sized([[.02, 0], [.15, .01], [.17, .03]], s), '#fffaf0', { shine: .6, n: 26 }); k.turned([x, y + .02 * s, z], sized([[.02, 0], [.05, 0], [.10, .06], [.12, .15], [.11, .15], [.02, .11]], s), c, { shine: .6, n: 26 }); };
const jar = (k, [x, y, z], c) => { k.turned([x, y, z], [[.02, 0], [.13, 0], [.145, .03], [.145, .27], [.12, .32]], '#f4ead9', { shine: .7, n: 26 }); k.turned([x, y + .045, z], [[.147, 0], [.150, .02], [.150, .18], [.147, .20]], c, { n: 26 }); k.turned([x, y + .32, z], [[.13, 0], [.135, .05], [.12, .09], [.02, .10]], '#d99b5b', { n: 26 }); };
// A painted cupboard with the pot on it, and a shelf of dried flowers above. T: its tone. POT: where the pot stands.
export const POT = [.30, 1.19, .02];
export function teabar(k, T) {
  const W = (c, a) => k.wood(T.wood[c], a), w = .98, D = .40, H = 1.12, cr = { c: T.low, pat: PAT.board, v: .04 };
  k.box([0, H / 2, 0], [w, H / 2, D], cr); for (const s of [-1, 1]) { k.box([s * w / 2, H / 2 - .02, D + .02], [w / 2 - .07, H / 2 - .14, .03], { c: T.trim, pat: PAT.board }); k.box([s * w / 2, H / 2 - .02, D + .045], [w / 2 - .17, H / 2 - .24, .02], cr); k.ball([s * .09, H / 2 + .08, D + .08], .04, .04, .035, '#ecc06c', UP, 10, 8, PAT.paint, .5); } k.box([0, H + .04, .02], [w + .08, .06, D + .08], W(0, 0)); k.box([0, .06, .02], [w + .02, .07, D + .03], { c: T.trim });
  const y = H + .10; k.turned([POT[0], y, POT[2]], [[.02, 0], [.30, 0], [.31, .04], [.20, .07], [.02, .07]], '#e2b566', { shine: .5, n: 30 }); teapot(k, POT, 1, '#f0a0a6'); [[-.72, .12, T.cloth], [-.42, .16, '#fff6e6'], [-.60, -.14, '#f3c469']].forEach(([a, b, c]) => cup(k, [a, y, b], 1, c));
  const S = 2.34; k.box([0, S, -.18], [w, .045, .20], W(0, 0)); for (const s of [-1, 1]) k.box([s * (w - .22), S - .16, -.24], [.04, .14, .12], W(2, 1)); ['#f6d25c', '#ee8f9c', '#a58ad0', '#8fb59e', '#f0a35e'].forEach((c, i) => jar(k, [-.74 + i * .37, S + .045, -.17], c));
}
// The way in, on the right: the stairs come up behind it. DOOR: where its middle is on the floor.
export const DOOR = [half(TEA), -1.0];
export function door(k, trim) {
  const [x, z] = DOOR, y = ROOM.y, W = .52, H = 2.05; k.grid(2, 8, (u, v) => [[x - .012, y + v * H, z + (.5 - u) * 2 * W], '#b9795c', .72 + .28 * (1 - v)], PAT.plaster);
  for (const s of [-1, 1]) k.box([x - .08, y + H / 2, z + s * W], [.10, H / 2, .07], { ...trim, ax: 1 }, { b: .03 }); k.box([x - .08, y + H + .05, z], [.12, .09, W + .14], { ...trim, ax: 2 }, { b: .03 });
}
export const onlyPot = (m, r) => teapot(shop(m, r), [0, 0, 0], 1, '#f0a0a6'); // for its sticker
// The little board that hangs from the roof. SIGN: its middle, and its label.
export const SIGN = [1.72, 6.02, 1.98];
export function teaSign(m, r) { const k = shop(m, r), [x, y, z] = SIGN; for (const e of [-1, 1]) k.rod([x + e * .62, y + .38, z], [x, y + .86, z - .04], .02, '#c99a56', .02, 8, 1, PAT.paint); k.ball([x, y + .87, z - .02], .06, .06, .06, '#f3c469', UP, 12, 10, PAT.paint, .4); k.box([x, y, z], [1.0, .43, .05], k.wood('#d99b5b', 0), { b: .05 }); k.box([x, y, z + .05], [.89, .32, .02], { c: '#fff3dc', pat: PAT.board, v: .03 }, { b: .015 }); }
