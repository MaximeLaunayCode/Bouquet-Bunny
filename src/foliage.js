// Greenery, grasses, decorations and the little objects that stand beside the vase.
import { TAU, lerp, smooth, norm, clamp, noise } from './math.js';
import { PAT, arc } from './mesh.js';
import { GA, G, vary, leaf, grad, round, spoon, lance, branched, PET, RAW } from './flowers.js';

const LEAF = { pat: PAT.leaf, tr: .4, ro: .5, tint: 1 }, STEM = { pat: PAT.stem, tr: .1, ro: .6, tint: 0 };
const tone = r => { const k = r(); return (s, v) => [Math.max(0, .55 - k) * (1 - v * .4), 1 - Math.abs(k - .5) * .8, Math.max(0, k - .45) + v * .15]; };

function monstera(m, r) {
  m.set({ ...LEAF, ro: .32, tr: .35 }); const H = 1.12, mid = t => [0, t * H, .30 * t * t - .02]; // blade in the XY plane, tip curling outward
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
    const t0 = i / 7.6, a = lerp(-.62, 1.15, i / 6), l = [.50, .60, .64, .62, .54, .44, .32][i], c = tone(r), w = [.17, .125, .115, .112, .105, .10, .09][i];
    m.grid(Math.round(8 * m.q), Math.round(12 * m.q), (u, v) => { const k = u * 2 - 1, sp = .076 * (1 - v) ** .7, b = mid(clamp(t0 + k * (.075 * (1 - smooth(.35, .75, v)) + .0) + .06)), hw = w * Math.sqrt(Math.max(0, 1 - v ** 5)) * smooth(-.6, .5, v) * smooth(.28, .62, v), x = v * l, bend = a + .25 * v; const px = Math.cos(bend) * x, py = Math.sin(bend) * x; return [s * (px - Math.sin(bend) * k * hw * .9), b[1] + py + Math.cos(bend) * k * hw * .9, b[2] - .16 * x * x - .05 * Math.sin(v * 3) + .02 * noise(v * 4 + i * 3, k)]; }, (u, v) => c(0, v), s > 0);
  }
  m.set(STEM); m.tube([0, .25, .5, .75, 1].map(mid), v => .022 * (1 - .8 * v), 6, G.lime); m.stem(.034, G.leaf, G.dark);
}
function pampas(m, r) {
  m.set({ pat: 0, tr: .9, ro: .9, tint: 1 });
  for (let i = 0; i < 900; i++) { const f = r(), y = lerp(.95, -.85, f), a = r() * TAU, R = .055 + .17 * Math.sin(Math.min(1, f * 1.3 + .08) * Math.PI * .75) ** .8, c = Math.cos(a), s = Math.sin(a), l = r.r(.2, .42), w = .0065, k = r(), e = [c * R * r.r(.6, 1.35), y + l * .55 - .12 * r(), s * R * r.r(.6, 1.35)], p = arc([0, y - .1, 0], [c * R * .7, y + l * .5, s * R * .7], e, 4); m.grid(1, 4, (u, v) => { const q = p[Math.round(v * 4)], x = (u - .5) * w * (1.4 - v); return [q[0] - s * x, q[1], q[2] + c * x]; }, [k * .6, 1 - k * .5, k * k]); }
  m.set(STEM); m.tube([[0, 0, 0], [0, .4, 0], [0, .9, 0]], .01, 4, [.75, .66, .48]); m.stem(.024, [.72, .64, .42], [.62, .56, .34]);
  for (const [y, p] of [[-1.2, 1], [-1.5, 4]]) leaf(m, r, { y, phi: p, pat: PAT.blade, tilt: .2, droop: .9, len: .7, w: .024, col: [.66, .62, .4], nu: 2, nv: 12 });
}
function bunnytail(m, r) {
  const head = () => { m.set({ ...RAW, tint: 1, tr: .4 }); m.ball([0, .17, 0], .092, [.4, .6, 0], 12, 10, 1.7); m.set({ pat: 0, tr: .95, ro: .9 }); for (let i = 0; i < 620; i++) { const y = 1 - (i + .5) / 310, q = Math.sqrt(1 - y * y * .999), a = i * GA, d = [Math.cos(a) * q, y * 1.1 + .75, Math.sin(a) * q], b = [Math.cos(a) * q * .07, .17 + y * .135, Math.sin(a) * q * .07], l = r.r(.05, .1); const n = norm(d), k = r(), s = Math.sin(a), c = Math.cos(a); m.grid(1, 2, (u, v) => { const x = (u - .5) * .0055 * (1.2 - v); return [b[0] + n[0] * l * v - s * x, b[1] + n[1] * l * v, b[2] + n[2] * l * v + c * x]; }, [k * .4, 1 - k * .4, k * .5]); } };
  head(); branched(m, r, [[-.8, .6, .8, .9, 1], [-1, 2.9, .75, .82, 1.1], [-.9, 4.8, .62, .95, .95]], .009, [.62, .6, .36], head); m.stem(.013, [.6, .6, .36], [.52, .54, .3]);
  leaf(m, r, { y: -1.0, phi: 2, pat: PAT.blade, tilt: .3, droop: .8, len: .7, w: .022, col: [.55, .58, .33], nu: 2, nv: 9 });
}
function lotus(m, r) {
  m.set({ pat: PAT.bark, tr: 0, ro: .8, tint: 1 }); m.lathe(v => v < .75 ? [lerp(.04, .30, Math.sin(v / .75 * Math.PI / 2) ** 1.2), lerp(0, .34, v / .75)] : [.30 * (1 - (v - .75) / .25) + .001, .34 + .02 * Math.sin((v - .75) * 12)], 26, 18, (u, v) => [v > .8 ? .3 : 0, 1, v < .8 ? v * .5 : 0], (u, v) => 1 + (v < .7 ? .03 * Math.cos(u * TAU * 16) * v : 0));
  for (let i = 0; i < 19; i++) { const k = Math.sqrt((i + .3) / 19.5), a = i * GA, p = [Math.cos(a) * .235 * k, .355, Math.sin(a) * .235 * k]; m.set({ pat: PAT.bark, tint: 1, ro: .8 }); m.lathe(v => [.036 - .012 * v, v < .5 ? v * .03 : .03 - v * .02], 9, 3, [1, .3, 0]); m.at(p, [0, 1, 0], 0, 1, () => { m.lathe(v => [.032 + .010 * Math.sin(v * Math.PI), -.01 + .022 * Math.sin(v * Math.PI)], 10, 4, [0, 1, .5]); m.set({ tint: 0, ro: .35, pat: 0 }); m.ball([0, -.004, 0], .025, [.16, .09, .05], 8, 6, 1); }); }
  m.stem(.03, [.45, .33, .2], [.42, .3, .18]);
}
function cotton(m, r) {
  const boll = () => { m.set({ pat: PAT.bark, tr: 0, ro: .85, tint: 0 }); for (let k = 0; k < 5; k++) m.petal({ phi: k * TAU / 5, r0: .02, len: .27, w: .07, cup: 4, th: v => 1.25 - .35 * v + .8 * v * v, wid: lance(.6, .35, .9), nu: 4, nv: 7, col: [.36, .22, .13] }); m.set({ pat: PAT.velvet, tr: .5, ro: .95, tint: 1 }); for (let k = 0; k < 5; k++) { const a = (k + .5) * TAU / 5; m.grid(Math.round(16 * m.q), Math.round(12 * m.q), (u, v) => { const t = -u * TAU, b = (v - .5) * Math.PI, d = [Math.cos(t) * Math.cos(b), Math.sin(b), Math.sin(t) * Math.cos(b)], R = .125 * (1 + .16 * noise(d[0] * 3 + k * 7, d[1] * 3 + d[2] * 2) + .07 * noise(d[0] * 9 + k, d[1] * 9 + d[2] * 7)); return [Math.cos(a) * .085 + d[0] * R, .14 + d[1] * R * 1.05, Math.sin(a) * .085 + d[2] * R]; }, [.1, .8, .3]); } };
  boll(); branched(m, r, [[-.5, .9, .6, .9], [-.85, 3.5, .7, .95], [-1.2, 5.4, .7, .85]], .016, [.36, .25, .17], boll); m.set({ pat: PAT.bark }); m.stem(.024, [.36, .25, .17], [.32, .22, .15]);
}
function glowTwig(m, r) {
  const tw = [], bark = [.42, .3, .22]; const grow = (p, d, l, k) => { const e = [0, 1, 2].map(i => p[i] + d[i] * l), c = [0, 1, 2].map(i => (p[i] + e[i]) / 2 + r.s(.05)); m.set({ pat: PAT.bark, tr: 0, ro: .7, tint: 0 }); m.tube(arc(p, c, e, 5), v => .006 + k * .003 - .002 * v, 5, bark); for (const t of [c, e]) { m.set({ pat: PAT.glow, tint: 1 }); m.ball(t, .024, [0, 1, 0], 8, 6, 1.35); } if (k) for (let i = 0; i < 3; i++) { const a = i * 2.1 + r() * 2; grow(e, norm([d[0] + Math.cos(a) * .55, d[1] + .3, d[2] + Math.sin(a) * .55]), l * .72, k - 1); } };
  grow([0, 0, 0], [0, 1, 0], .4, 2); grow([0, -.4, 0], norm([.6, 1, .2]), .42, 1); grow([0, -.6, 0], norm([-.6, 1, -.1]), .45, 1); grow([0, -.8, 0], norm([.1, 1, .7]), .45, 1); m.stem(.016, bark, bark);
}
function feather(m, r) {
  const mid = t => [.10 * Math.sin(t * 2.4) * t, t * 1.25 - .15, .22 * t * t]; m.set({ pat: 0, tr: .85, ro: .8, tint: 1 });
  for (const s of [-1, 1]) for (let i = 0; i < 150; i++) { const t = .1 + .9 * i / 150, b = mid(t), l = .22 * Math.sin(Math.min(1, t * 1.02) * Math.PI) ** .55 * (s > 0 ? 1 : .8) * r.r(.93, 1.05) + .012, k = r(), gap = noise(i * .09, s * 3) > .55 ? .25 : 0; m.grid(1, 4, (u, v) => { const x = (u - .5) * .0125 * (1.15 - v * .8), y = l * v * (.62 + .5 * v) + gap * l * v * .3; return [b[0] + s * l * v * (1 - .25 * v), b[1] + y + x, b[2] - .06 * v * v + .012 * Math.sin(i * .4) * v]; }, [k * .25 + (t < .25 ? .5 : 0), .8, smooth(.6, 1, t)]); }
  m.set({ pat: 0, ro: .35, tint: 0, tr: .3 }); m.tube([0, .2, .4, .6, .8, 1].map(mid), v => .009 * (1.05 - v), 5, [.93, .89, .8]); m.stem(.009, [.93, .89, .8], [.7, .6, .42]);
}
function butterfly(m, r) {
  m.at([0, .1, 0], norm([0, .55, 1]), Math.PI, 1, () => { // body along Y, wings in XY so they can flap about Y
    m.set({ pat: PAT.wing, tr: .6, ro: .6, tint: 1 }); });
  const wing = (s, up) => m.grid(12, 20, (u, z) => { const v = 1 - (1 - z) ** 1.5, k = u * 2 - 1, L = up ? .60 : .42, a = up ? .72 : -.55, w = (up ? .18 : .185) * Math.sin(Math.min(1, v * 1.08 + .03) * Math.PI * .62) * Math.sqrt(1 - Math.min(1, Math.max(0, v - .3) / .7) ** 2.4), x = v * L + (up ? .03 * k * v : 0), y = k * w + (up ? .07 * v * v : 0); return [s * (.014 + Math.cos(a) * x - Math.sin(a) * y), .12 + Math.sin(a) * x + Math.cos(a) * y, .012 + (up ? .012 : 0)]; }, [0, 1, 0], s > 0);
  m.set({ pat: PAT.wing, tr: .6, ro: .6, tint: 1 }); for (const s of [-1, 1]) { wing(s, true); wing(s, false); }
  m.set({ ...RAW, tint: 0 }); m.ball([0, .14, .01], .026, [.09, .07, .07], 8, 7, 2.4); m.ball([0, .0, .01], .02, [.08, .06, .06], 8, 7, 4.6); m.ball([0, .225, .012], .022, [.08, .06, .07], 8, 6);
  m.set({ pat: 0, ro: .4 }); for (const s of [-1, 1]) { m.tube(arc([0, .235, .015], [s * .04, .33, .05], [s * .1, .4, .06], 5), .0025, 3, [.07, .05, .06]); m.ball([s * .1, .4, .06], .007, [.07, .05, .06], 5, 4); }
  m.set({ pat: 0, ro: .3 }); m.grid(4, 20, (u, v) => { const a = -u * TAU, y = -7 * (1 - v) - .05; return [Math.cos(a) * .006, y, Math.sin(a) * .006]; }, [.5, .55, .5]);
}
function mushroom(m, r) { // little felt toadstools on a pick
  const one = () => { m.set({ pat: PAT.velvet, tr: .1, ro: .9, tint: 1 }); m.lathe(v => v < .3 ? [lerp(.02, .24, v / .3), .2 + .02 * (v / .3)] : [.24 * Math.cos((v - .3) / .7 * Math.PI / 2) ** .8, .22 + .2 * Math.sin((v - .3) / .7 * Math.PI / 2)], 26, 16, (u, v) => v < .29 ? [1, 0, 0] : [0, 1, 0]); m.set({ tint: 0 }); for (let i = 0; i < 13; i++) { const f = (i + .6) / 14, b = Math.acos(1 - f * .85), a = i * GA, R = .236 * Math.sin(b) ** .9; m.at([Math.cos(a) * R, .222 + .195 * Math.cos(b), Math.sin(a) * R], [Math.cos(a) * Math.sin(b), Math.cos(b) + .1, Math.sin(a) * Math.sin(b)], 0, 1, () => m.ball([0, 0, 0], .034 * r.r(.6, 1.1), [.96, .94, .88], 8, 5, .4)); } m.lathe(v => [.05 + .025 * (1 - v) ** 3 + (v > .72 && v < .8 ? .035 : 0), v * .22 - .02], 14, 14, [.93, .89, .8]); };
  one(); branched(m, r, [[-.35, .5, .3, .62, .9], [-.4, 3.3, .32, .5, .7]], .012, [.7, .6, .45], one); m.stem(.016, [.7, .6, .45], [.6, .5, .36]);
}

/* ---- table objects: stand on y=0 ---- */
function bunny(m) {
  m.set({ pat: PAT.glaze, tr: 0, ro: .28, tint: 1 }); const W = [0, 1, 0];
  const blob = (p, rad, sx, sy, sz, tilt = 0, c = W) => { const q = m.q; m.grid(Math.round(26 * q), Math.round(18 * q), (u, v) => { const a = -u * TAU, b = (v - .5) * Math.PI, x = Math.cos(a) * Math.cos(b) * rad * sx, y = Math.sin(b) * rad * sy, z = Math.sin(a) * Math.cos(b) * rad * sz, ct = Math.cos(tilt), st = Math.sin(tilt); return [p[0] + x, p[1] + y * ct - z * st, p[2] + y * st + z * ct]; }, c); };
  blob([0, .30, -.06], .30, .92, 1, 1.12); blob([0, .44, .10], .2, .98, 1.05, .9); blob([0, .66, .17], .185, .95, .92, 1.05); blob([0, .615, .305], .085, 1.05, .8, .9);
  blob([.17, .16, .02], .17, .7, .9, 1.25); blob([-.17, .16, .02], .17, .7, .9, 1.25); blob([.15, .05, .2], .08, .8, .6, 1.7); blob([-.15, .05, .2], .08, .8, .6, 1.7); blob([.075, .11, .28], .065, .85, 1.6, .9, .25); blob([-.075, .11, .28], .065, .85, 1.6, .9, .25);
  blob([0, .26, -.4], .095, 1, 1, 1); 
  for (const s of [-1, 1]) { m.at([s * .075, .78, .13], norm([s * .22, 1, -.28]), 0, 1, () => { const q = m.q; m.set({ pat: PAT.glaze, tint: 1 }); m.grid(Math.round(16 * q), Math.round(16 * q), (u, v) => { const a = -u * TAU, w = .075 * Math.sin(Math.min(1, v * .93 + .07) * Math.PI) ** .6; return [Math.cos(a) * w, v * .46, Math.sin(a) * w * .42 - (Math.sin(a) > 0 ? .55 * w * Math.sin(a) * smooth(.1, .4, v) : 0)]; }, (u, v) => { const f = Math.sin(-u * TAU) > .35 && v > .12 && v < .9; return f ? [0, .35, .65] : W; }); });
    m.set({ pat: 0, tint: 0, ro: .08 }); m.ball([s * .115, .70, .30], .026, [.05, .035, .04], 12, 9); m.set({ tint: 0, ro: .5 }); }
  m.set({ pat: 0, tint: 1, ro: .3 }); m.ball([0, .645, .383], .021, [0, .1, .9], 10, 7, .75);
}
function candle(m, r) {
  m.set({ pat: PAT.speckle, tr: 0, ro: .4, tint: 1 }); m.lathe(v => v < .5 ? [.27 + .015 * Math.sin(v * 6), v * .84 + .0] : v < .56 ? [.27 - (v - .5) * .4, .42] : [.245, .42 - (v - .56) * .3], 40, 22, [0, 1, 0]); m.lathe(v => [.27 * v, .004], 24, 2, [0, 1, 0]);
  m.set({ pat: 0, tr: .7, ro: .35, tint: 0 }); m.lathe(v => [.245 * (1 - v), .335 - .02 * Math.sin(v * Math.PI)], 28, 5, [.98, .93, .82]); m.set({ ro: .9, tr: 0 }); m.tube([[0, .33, 0], [.004, .37, 0], [.012, .40, 0]], .008, 5, [.08, .06, .05]);
  m.set({ pat: PAT.glow, tint: 1 }); m.lathe(v => [.031 * Math.sin(v ** .62 * Math.PI) ** .9 + .0005, .385 + v * .16], 12, 12, (u, v) => [0, 1 - .2 * v, .2 * v]);
}
function teacup(m) {
  m.set({ pat: PAT.glaze, tr: 0, ro: .2, tint: 1 }); m.lathe(v => v < .5 ? [lerp(.05, .43, (v / .5) ** .9), .02 + .055 * (v / .5) ** 2.5] : [lerp(.43, .05, (v - .5) / .5), .085 - .04 * Math.sin((v - .5) / .5 * Math.PI / 2) ** .6], 44, 18, (u, v) => Math.abs(v - .5) < .045 ? [0, 0, 1] : [0, 1, 0]);
  const pr = v => { const t = v * 1; return [.13 + .14 * Math.sin(Math.min(1, t * 1.05) * Math.PI / 2) ** .8 + .015 * t ** 4, .06 + .29 * t]; }; m.lathe(v => v < .55 ? pr(v / .55) : (([a, b]) => [a - .012, b])(pr(1 - (v - .55) / .45 * .9)), 40, 26, (u, v) => Math.abs(v - .54) < .035 ? [0, 0, 1] : [0, 1, 0]); m.lathe(v => [.13 * v, .07], 20, 2, [0, 1, 0]);
  m.tube(arc([.26, .29, 0], [.5, .33, 0], [.4, .18, 0], 7).concat(arc([.4, .18, 0], [.34, .1, 0], [.22, .14, 0], 5).slice(1)), .019, 9, [0, 1, 0]);
  m.set({ pat: 0, tint: 0, ro: .05, tr: 0 }); m.lathe(v => [.255 * (1 - v), .27], 30, 2, [.42, .20, .07]);
}
function pebbles(m, r) {
  m.set({ pat: PAT.speckle, tr: 0, ro: .7, tint: 1 }); let y = 0; for (const [R, h, c] of [[.32, .11, [1, 0, 0]], [.25, .095, [0, 1, 0]], [.18, .08, [0, 0, 1]], [.11, .06, [1, 0, 0]]]) { const sd = r() * 30, ox = r.s(.03), oz = r.s(.03); m.grid(Math.round(26 * m.q), Math.round(14 * m.q), (u, v) => { const a = -u * TAU, b = (v - .5) * Math.PI, k = 1 + .10 * noise(Math.cos(a) * 1.4 + sd, Math.sin(a) * 1.4); return [ox + Math.cos(a) * Math.cos(b) ** .75 * R * k, y + h + Math.sin(b) * h, oz + Math.sin(a) * Math.cos(b) ** .75 * R * k * .85]; }, c); y += h * 1.93; }
}
export function loosePetal(m) { m.set(PET); m.petal({ len: .24, w: .1, cup: 3, ruf: .08, th: v => .5 + 1.2 * v, wid: spoon(.3), L: round(), nu: 5, nv: 6, y0: -.1, r0: -.1, col: grad(.3, .8) }); }

const P = (...v) => v.map(([name, a, b, c]) => ({ name, c: [a, b, c] }));
export const FOLIAGE = [
  { id: 'monstera', name: 'Monstera leaf', build: monstera, r: .3, bead: [[.55, .4]], role: 'green', nod: .35, pal: P(['Green', '#164a22', '#24662d', '#3f8a3d'], ['Lime', '#4a8a28', '#77b03a', '#a4cf5c'], ['Gold', '#8c6420', '#bd8d34', '#dfb862']) },
  { id: 'bunnytail', name: 'Bunny tails', build: bunnytail, r: .28, bead: [[-.4, .36]], role: 'filler', pal: P(['Natural', '#cdb98a', '#efe3c4', '#fdf8ea'], ['Rose', '#d99aa0', '#f0c0c4', '#fbe2e2'], ['Lilac', '#a795c4', '#cbbde0', '#ebe2f4']) },
  { id: 'pampas', name: 'Pampas grass', build: pampas, r: .22, bead: [[.55, .2], [-.45, .24]], role: 'line', pal: P(['Natural', '#c8ab7c', '#ead8b6', '#fbf3e2'], ['Rose', '#c98f8c', '#ecbdb6', '#fae2dc'], ['Smoke', '#8f8a90', '#bab5ba', '#e2dfe2']) },
  { id: 'cotton', name: 'Cotton', build: cotton, r: .28, bead: [[-.4, .4]], role: 'filler', pal: P(['White', '#efe8da', '#fbf8f2', '#ffffff']) },
  { id: 'lotus', name: 'Lotus pod', build: lotus, r: .34, role: 'accent', nod: .25, pal: P(['Dried', '#3f2a1b', '#7d5a3c', '#a47d55'], ['Green', '#56642c', '#86984c', '#aebc74'], ['Gilded', '#8a5a14', '#d09a32', '#f2cc6c']) },
];
export const DECOR = [
  { id: 'butterfly', name: 'Butterfly', build: butterfly, r: .3, role: 'accent', nod: .5, flap: 1, pal: P(['Monarch', '#f9a01e', '#d8560f', '#fff'], ['Morpho', '#6ad0f6', '#1c62d8', '#fff'], ['Cabbage white', '#fbf6e2', '#e9e6c8', '#fff'], ['Rose', '#f9b8cc', '#d8538c', '#fff']) },
  { id: 'glowtwig', name: 'Fairy lights', build: glowTwig, r: .3, bead: [[.5, .36]], role: 'filler', pal: P(['Warm', '#fff', '#ffc266', '#fff'], ['Rose', '#fff', '#ff8fa6', '#fff'], ['Moon', '#fff', '#a8c8ff', '#fff']) },
  { id: 'feather', name: 'Feather', build: feather, r: .2, bead: [[.6, .26]], role: 'line', nod: .25, pal: P(['Dove', '#8f8a88', '#e9e4de', '#fff'], ['Teal', '#123f46', '#1f8a8a', '#0c2b45'], ['Blush', '#f8d9d2', '#f0aea6', '#c9685f']) },
  { id: 'toadstool', name: 'Toadstools', build: mushroom, r: .28, role: 'accent', pal: P(['Red', '#f4ead6', '#c4231d', '#fff'], ['Brown', '#efe0c4', '#8f5a35', '#fff'], ['Sky', '#eef0ea', '#6fa0c4', '#fff']) },
  { id: 'bunny', name: 'China bunny', build: bunny, r: .42, table: 1, pal: P(['White', '#fff', '#f5f1ea', '#f0b2b4'], ['Celadon', '#fff', '#a9cbb8', '#f0c6ba'], ['Cocoa', '#fff', '#8c6248', '#e8a898'], ['Powder blue', '#fff', '#a8bfdc', '#f3c0c4']) },
  { id: 'candle', name: 'Candle', build: candle, r: .3, table: 1, lamp: 1, pal: P(['Oat', '#fff', '#e2d6c0', '#ffb35a'], ['Sage', '#fff', '#93a88c', '#ffb35a'], ['Plum', '#fff', '#6d4358', '#ffb35a']) },
  { id: 'teacup', name: 'Cup of tea', build: teacup, r: .46, table: 1, pal: P(['Porcelain', '#fff', '#f3f1ec', '#c79a45'], ['Rose', '#fff', '#eab6b8', '#fdf4ee'], ['Teal', '#fff', '#3f8288', '#ead9a8']) },
  { id: 'pebbles', name: 'Balanced stones', build: pebbles, r: .34, table: 1, pal: P(['River', '#8b8f92', '#b9b2a6', '#64696e'], ['Sunset', '#c99a80', '#e4c8b0', '#8d6a62']) },
];
