// Vases. Profiles are splines turned on a virtual wheel: outside, over the lip, then back down inside.
import { TAU, lerp, clamp, smooth } from './math.js';
import { PAT, arc } from './mesh.js';

function spline(pts) { // Catmull-Rom through [r,y] points
  const n = pts.length - 1; return t => { const x = clamp(t) * n, i = Math.min(n - 1, x | 0), f = x - i, g = k => pts[clamp(k, 0, n)], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; return [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f)); };
}
function pot(m, pts, { th = .05, col = [0, 1, 0], lip = col, mod, nu = 72, nv = 64, inner = .75, foot = true } = {}) {
  const s = spline(pts), top = s(1);
  m.lathe(s, nu, nv, (u, v) => v > .975 ? lip : col, mod);
  m.lathe(v => { const a = v * Math.PI; return [top[0] - th / 2 + Math.cos(a) * th / 2, top[1] + Math.sin(a) * th / 2]; }, nu, 6, lip, mod && ((u) => mod(u, 1)));
  m.lathe(v => { const [r, y] = s(1 - v * inner); return [Math.max(.01, r - th), y]; }, nu, 24, col);
  if (foot) m.lathe(v => [pts[0][0] * v * .94, pts[0][1] + .03], nu, 2, col);
}
const T = [0, 1, 0], A = [1, 0, 0], C = [0, 0, 1];
const glassSet = { pat: 0, tr: 0, ro: .05, tint: 1 };
function water(m, r, y) { m.set({ ...glassSet, pat: 1 }); m.lathe(v => [r * (1 - v) + .001, y + .012 * (1 - v) ** 12], 48, 6, [0, 1, 0]); }
const tumbler = (R0, R1, H, mod, pat = 0) => m => {
  m.set({ ...glassSet, pat }); pot(m, [[R0, .06], [lerp(R0, R1, .33), H * .33], [lerp(R0, R1, .66), H * .66], [R1, H]], { th: .045, mod, inner: 1, foot: false, nu: mod ? 160 : 72, nv: 30 });
  m.lathe(v => [R0 * v, .012 + .05 * v ** 8], 48, 8, T); m.lathe(v => [(R0 - .045) * v, .12], 48, 3, T); water(m, lerp(R0, R1, .6) - .05, H * .6);
};
const P = (...v) => v.map(([name, a, b, c]) => ({ name, c: [a, b, c] }));

// rim: mouth radius and height; base: where stems rest (glass only); neck: where a ribbon ties
export const VASES = [
  { id: 'cylinder', name: 'Clear cylinder', glass: 1, rim: [.62, 2.15], base: .5, foot: .62, neck: [.63, 1.45], build: tumbler(.6, .62, 2.15), pal: P(['Clear', '#fff', '#eef6f3', '#fff'], ['Sea glass', '#fff', '#a9dcc9', '#fff'], ['Rose', '#fff', '#f6b9c0', '#fff'], ['Amber', '#fff', '#eba24c', '#fff']) },
  { id: 'fluted', name: 'Fluted glass', glass: 1, rim: [.74, 1.95], base: .42, foot: .5, neck: [.6, 1.0], build: tumbler(.48, .74, 1.95, u => 1 + .028 * Math.abs(Math.cos(u * TAU * 12)) - .014), pal: P(['Lilac', '#fff', '#d3bdf0', '#fff'], ['Clear', '#fff', '#eef6f3', '#fff'], ['Forest', '#fff', '#5fae83', '#fff'], ['Cobalt', '#fff', '#6f93ee', '#fff']) },
  { id: 'demijohn', name: 'Demijohn', glass: 1, rim: [.34, 2.2], base: .5, foot: .7, neck: [.33, 1.86], build(m) { m.set(glassSet); pot(m, [[.62, .05], [.84, .26], [.92, .72], [.74, 1.26], [.37, 1.62], [.29, 1.92], [.36, 2.2]], { th: .04, inner: .97 }); water(m, .80, .95); }, pal: P(['Olive', '#fff', '#c9d6a0', '#fff'], ['Smoke', '#fff', '#b9b4b4', '#fff'], ['Aqua', '#fff', '#93d6dc', '#fff'], ['Amber', '#fff', '#e79a45', '#fff']) },
  { id: 'moon', name: 'Moon jar', rim: [.42, 1.98], foot: .5, neck: [.47, 1.88], build(m) { m.set({ pat: PAT.glaze, tr: 0, ro: .3, tint: 1 }); pot(m, [[.46, 0], [.5, .06], [.86, .42], [1.02, .95], [.88, 1.5], [.52, 1.82], [.42, 1.88], [.43, 1.98]], { th: .06 }); }, pal: P(['Celadon', '#fff', '#a6c8b4', '#fff'], ['Milk', '#fff', '#efece4', '#fff'], ['Persimmon', '#fff', '#c8552d', '#fff'], ['Ink', '#fff', '#28374f', '#fff']) },
  { id: 'delft', name: 'Painted porcelain', rim: [.5, 2.3], foot: .5, neck: [.36, 1.98], build(m) { m.set({ pat: PAT.delft, tr: 0, ro: .25, tint: 1 }); pot(m, [[.44, 0], [.47, .08], [.5, .3], [.72, .85], [.82, 1.3], [.62, 1.72], [.36, 1.96], [.38, 2.12], [.52, 2.3]], { th: .05, nu: 96, nv: 80 }); }, pal: P(['Delft blue', '#fff', '#eef0ee', '#fff']) },
  { id: 'stoneware', name: 'Speckled stoneware', rim: [.55, 1.9], foot: .62, neck: [.5, 1.68], build(m) { m.set({ pat: PAT.speckle, tr: 0, ro: .55, tint: 1 }); pot(m, [[.58, 0], [.64, .05], [.72, .5], [.74, 1.0], [.64, 1.42], [.49, 1.68], [.5, 1.8], [.57, 1.9]], { th: .07, mod: (u, v) => 1 + .006 * Math.sin(v * 95) * smooth(.06, .15, v) }); }, pal: P(['Oat', '#fff', '#e3d8c4', '#fff'], ['Moss', '#fff', '#7f8f6a', '#fff'], ['Clay pink', '#fff', '#d6a08c', '#fff'], ['Storm', '#fff', '#77889a', '#fff']) },
  { id: 'terracotta', name: 'Terracotta urn', rim: [.66, 1.85], foot: .5, neck: [.5, 1.5], build(m) { m.set({ pat: PAT.terra, tr: 0, ro: .85, tint: 1 }); pot(m, [[.46, 0], [.5, .08], [.36, .2], [.44, .36], [.74, .8], [.72, 1.2], [.5, 1.5], [.52, 1.66], [.68, 1.78], [.68, 1.86]], { th: .08, nv: 72, mod: (u, v) => v > .36 && v < .6 ? 1 + .035 * Math.abs(Math.sin(u * TAU * 9)) * smooth(.36, .42, v) * smooth(.6, .54, v) : 1 }); for (const s of [0, 1]) m.at([0, 0, 0], [0, 1, 0], s * Math.PI, 1, () => m.tube(arc([.5, 1.56, 0], [1.16, 1.62, 0], [.99, 1.16, 0], 10).concat(arc([.99, 1.16, 0], [.92, .94, 0], [.71, .98, 0], 7).slice(1)), .055, 12, T)); }, pal: P(['Terracotta', '#fff', '#c98867', '#fff'], ['Chalk', '#fff', '#dccfbe', '#fff'], ['Verdigris', '#fff', '#6f9f90', '#fff']) },
  { id: 'pitcher', name: 'Enamel jug', rim: [.52, 2.1], foot: .6, neck: [.44, 1.72], build(m) { m.set({ pat: 0, tr: 0, ro: .16, tint: 1 }); const lip = (u, v) => { const a = u * TAU, k = smooth(.8, 1, v); return 1 + k * .32 * Math.exp(-(((a > Math.PI ? a - TAU : a) / .33) ** 2)); }; pot(m, [[.58, 0], [.6, .05], [.68, .4], [.66, .9], [.52, 1.4], [.43, 1.72], [.46, 1.95], [.54, 2.1]], { th: .035, lip: C, mod: lip, nu: 96 }); m.tube(arc([-.46, 1.84, 0], [-1.1, 1.92, 0], [-1.02, 1.3, 0], 10).concat(arc([-1.02, 1.3, 0], [-.95, .8, 0], [-.66, .74, 0], 8).slice(1)), v => .05 - .012 * v, 12, T); }, pal: P(['Cream', '#fff', '#f4eedd', '#2c4a7c'], ['Butter', '#fff', '#f4cf62', '#8a5a1c'], ['Teal', '#fff', '#2f7f84', '#f2ead8'], ['Cherry', '#fff', '#b8232c', '#f6efe2']) },
  { id: 'hobnail', name: 'Hobnail milk glass', rim: [.62, 1.72], foot: .5, neck: [.4, 1.3], build(m) { m.set({ pat: 0, tr: .25, ro: .2, tint: 1 }); const pts = [[.42, 0], [.46, .06], [.62, .3], [.7, .62], [.6, .98], [.4, 1.28], [.44, 1.5], [.64, 1.72]], s = spline(pts), f = (u, v) => 1 + .09 * smooth(.86, 1, v) * Math.cos(u * TAU * 9); pot(m, pts, { th: .045, mod: f, nu: 110 }); for (let j = 0; j < 9; j++) { const v = .15 + j * .068, [r, y] = s(v); for (let i = 0; i < 22; i++) { const a = (i + (j & 1) * .5) / 22 * TAU; m.ball([Math.cos(a) * r, y, Math.sin(a) * r], .046, T, 9, 7); } } }, pal: P(['Milk', '#fff', '#f3f1ef', '#fff'], ['Jadeite', '#fff', '#9fd2b0', '#fff'], ['Shell pink', '#fff', '#f1bfc0', '#fff']) },
  { id: 'basket', name: 'Willow basket', rim: [.78, 1.3], foot: .62, neck: [.72, .98], build(m) { m.set({ pat: PAT.bark, tr: 0, ro: .75, tint: 1 }); const R = y => .58 + .2 * (y / 1.3) ** 1.2, N = 28; for (let k = 0; k < 24; k++) { const y = .05 + k * .051, pts = []; for (let i = 0; i <= N * 4; i++) { const a = i / (N * 4) * TAU, r = R(y) + .026 * Math.cos(i / 4 * Math.PI + k * Math.PI); pts.push([Math.cos(a) * r, y, Math.sin(a) * r]); } m.tube(pts, .029, 6, [k % 5 === 0 ? .5 : 0, 1, 0]); } for (let i = 0; i < N; i++) { const a = i / N * TAU, c = Math.cos(a), n = Math.sin(a); m.tube([0, .33, .66, 1].map(t => [c * R(t * 1.3), t * 1.28, n * R(t * 1.3)]), .022, 6, [.4, .7, 0]); } for (const o of [0, Math.PI]) { const pts = []; for (let i = 0; i <= 110; i++) { const a = i / 110 * TAU; pts.push([Math.cos(a) * (.79 + .035 * Math.cos(a * 17 + o)), 1.29 + .035 * Math.sin(a * 17 + o), Math.sin(a) * (.79 + .035 * Math.cos(a * 17 + o))]); } m.tube(pts, .036, 7, [0, 1, .3]); } m.lathe(v => [.6 * v, .05], 40, 2, T); m.set({ pat: PAT.velvet, tint: 0, ro: .95 }); m.lathe(v => [.72 * v, 1.0 + .12 * (1 - v * v)], 30, 8, [.24, .32, .12]); }, pal: P(['Willow', '#6b4526', '#b98a56', '#d9b47c'], ['Dark', '#2c1a12', '#5f3d28', '#84583a'], ['Whitewash', '#b3a48e', '#ddd2c0', '#f2eadb']) },
];

// Ribbon tied around the neck: band, two loops, a knot and two tails.
export function ribbon(m, R, y) {
  m.set({ pat: PAT.satin, tr: .25, ro: .38, tint: 1 }); const c = (u, v) => [0, 1, .15 * v];
  m.lathe(v => [R + .012 + .012 * Math.sin(v * Math.PI), y - .06 + .12 * v], 64, 4, c);
  const strip = (path, w, tw = () => 0) => m.grid(8, 26, (u, v) => { const p = path(v), a = tw(v), k = (u - .5) * w(v); return [p[0] + Math.sin(a) * k * .4, p[1] + Math.cos(a) * k, p[2] + Math.sin(a) * k + .02 * Math.sin(u * Math.PI)]; }, c);
  const Z = R + .05; for (const s of [-1, 1]) {
    strip(v => { const a = v * TAU; return [s * .25 * (1 - Math.cos(a)), y + .035 * Math.sin(a) + .05 * (1 - Math.cos(a)), Z + .03 + .085 * Math.sin(a) - .05 * (1 - Math.cos(a))]; }, v => .07 + .15 * Math.sin(v * Math.PI) ** 1.4);
    strip(v => [s * (.05 + .20 * v + .05 * Math.sin(v * 5)), y - .72 * v, Z + .02 + .07 * Math.sin(v * 7 + s) * v], v => .09 + .13 * v, v => Math.sin(v * 5) * .5);
  }
  m.ball([0, y, Z + .035], .062, c, 14, 10, .95);
}
