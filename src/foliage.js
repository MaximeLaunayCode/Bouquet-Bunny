// Greenery and grasses.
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
  const far = m.q < .4; for (let i = 0; i < 900; i++) { const f = r(), y = lerp(.95, -.85, f), a = r() * TAU, R = .055 + .17 * Math.sin(Math.min(1, f * 1.3 + .08) * Math.PI * .75) ** .8, c = Math.cos(a), s = Math.sin(a), l = r.r(.2, .42), w = far ? .011 : .0065, k = r(), e = [c * R * r.r(.6, 1.35), y + l * .55 - .12 * r(), s * R * r.r(.6, 1.35)], p = arc([0, y - .1, 0], [c * R * .7, y + l * .5, s * R * .7], e, 4); if (!far || i % 2) m.grid(1, 4, (u, v) => { const q = p[Math.round(v * 4)], x = (u - .5) * w * (1.4 - v); return [q[0] - s * x, q[1], q[2] + c * x]; }, [k * .6, 1 - k * .5, k * k]); }
  m.set(STEM); m.tube([[0, 0, 0], [0, .4, 0], [0, .9, 0]], .01, 4, [.75, .66, .48]); m.stem(.024, [.72, .64, .42], [.62, .56, .34]);
  for (const [y, p] of [[-1.2, 1], [-1.5, 4]]) leaf(m, r, { y, phi: p, pat: PAT.blade, tilt: .2, droop: .9, len: .7, w: .024, col: [.66, .62, .4], nu: 2, nv: 12 });
}
function bunnytail(m, r) {
  const head = () => { m.set({ ...RAW, tint: 1, tr: .4 }); m.ball([0, .17, 0], .092, [.4, .6, 0], 12, 10, 1.7); m.set({ pat: 0, tr: .95, ro: .9 }); for (let i = 0; i < 620; i++) { const y = 1 - (i + .5) / 310, q = Math.sqrt(1 - y * y * .999), a = i * GA, d = [Math.cos(a) * q, y * 1.1 + .75, Math.sin(a) * q], b = [Math.cos(a) * q * .07, .17 + y * .135, Math.sin(a) * q * .07], l = r.r(.05, .1); const n = norm(d), k = r(), s = Math.sin(a), c = Math.cos(a), far = m.q < .4; if (!far || i % 2) m.grid(1, far ? 1 : 2, (u, v) => { const x = (u - .5) * (far ? .0095 : .0055) * (1.2 - v); return [b[0] + n[0] * l * v - s * x, b[1] + n[1] * l * v, b[2] + n[2] * l * v + c * x]; }, [k * .4, 1 - k * .4, k * .5]); } };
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
export function loosePetal(m) { m.set(PET); m.petal({ len: .24, w: .1, cup: 3, ruf: .08, th: v => .5 + 1.2 * v, wid: spoon(.3), L: round(), nu: 5, nv: 6, y0: -.1, r0: -.1, col: grad(.3, .8) }); }

const P = (...v) => v.map(([name, a, b, c]) => ({ name, c: [a, b, c] }));
export const FOLIAGE = [
  { id: 'monstera', name: 'Monstera leaf', build: monstera, r: .3, bead: [[.55, .4]], role: 'green', nod: .35, pal: P(['Green', '#164a22', '#24662d', '#3f8a3d'], ['Lime', '#4a8a28', '#77b03a', '#a4cf5c'], ['Gold', '#8c6420', '#bd8d34', '#dfb862']) },
  { id: 'bunnytail', name: 'Bunny tails', build: bunnytail, r: .28, bead: [[-.4, .36]], role: 'filler', pal: P(['Natural', '#cdb98a', '#efe3c4', '#fdf8ea'], ['Rose', '#d99aa0', '#f0c0c4', '#fbe2e2'], ['Lilac', '#a795c4', '#cbbde0', '#ebe2f4']) },
  { id: 'pampas', name: 'Pampas grass', build: pampas, r: .22, bead: [[.55, .2], [-.45, .24]], role: 'line', pal: P(['Natural', '#c8ab7c', '#ead8b6', '#fbf3e2'], ['Rose', '#c98f8c', '#ecbdb6', '#fae2dc'], ['Smoke', '#8f8a90', '#bab5ba', '#e2dfe2']) },
  { id: 'cotton', name: 'Cotton', build: cotton, r: .28, bead: [[-.4, .4]], role: 'filler', pal: P(['White', '#efe8da', '#fbf8f2', '#ffffff']) },
  { id: 'lotus', name: 'Lotus pod', build: lotus, r: .34, role: 'accent', nod: .25, pal: P(['Dried', '#3f2a1b', '#7d5a3c', '#a47d55'], ['Green', '#56642c', '#86984c', '#aebc74'], ['Gilded', '#8a5a14', '#d09a32', '#f2cc6c']) },
];
