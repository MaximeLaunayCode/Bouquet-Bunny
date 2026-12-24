// Flower species. Every model is grown from code: origin at the base of the head, stem running down -Y,
// +Z facing outward from the bouquet. Petal colours are weights over a 3-colour palette (heart, body, rim).
import { TAU, lerp, smooth, rng, noise, norm, clamp } from './math.js';
import { PAT, arc } from './mesh.js';

export const GA = 2.399963;
const G = { leaf: [.25, .42, .17], dark: [.16, .33, .15], lime: [.46, .6, .24], blue: [.36, .5, .43], stem: [.36, .5, .24], red: [.42, .3, .2] };
const PET = { pat: PAT.petal, tr: .75, ro: .62, tint: 1 }, RAW = { pat: PAT.velvet, tr: 0, ro: .8, tint: 0 };
// heart -> body -> rim gradient; a: where the heart ends, c: where the rim starts, k: rim strength
const grad = (a = .4, c = .75, k = 1) => (s, v) => { const h = 1 - smooth(a * .3, a, v), r = smooth(c, 1, v + Math.abs(s) ** 3 * .12) * k; return [h, Math.max(0, 1 - h - r), r]; };
const round = (p = 2.6, k = .3, notch = 0) => s => 1 - k * Math.abs(s) ** p - notch * Math.exp(-((s / .16) ** 2));
const spoon = (b = .3, e = .8) => v => lerp(b, 1, Math.sin(Math.min(1, v * 1.25) * Math.PI / 2) ** e);       // wide top, trimmed by L
const lance = (b = .2, pk = .5, e = 1) => v => v < pk ? lerp(b, 1, Math.sin(v / pk * Math.PI / 2)) : Math.max(.02, Math.cos((v - pk) / (1 - pk) * Math.PI / 2) ** e);
const vary = (c, r, k = .12) => { const a = 1 + r.s(k), b = r.s(k * .4); return [clamp(c[0] * a + b), clamp(c[1] * a), clamp(c[2] * a - b)]; };

export function leaf(m, r, { y = 0, p = [0, y, 0], phi = 0, tilt = .8, droop = .9, len = .8, w = .2, col = G.leaf, fold = .35, pat = PAT.leaf, pk = .4, e = .9, nu = 6, nv = 12, twist = 0, ruf = .06, ro = .5, tr = .4, side = 0 }) {
  m.set({ pat, tr, ro, tint: 0 }); const c = vary(col, r);
  m.at(p, [0, 1, 0], 0, 1, () => m.petal({ phi, len, w, fold, twist, ruf, rufF: 4, seed: r() * 9, nu, nv, side, th: v => tilt + droop * v * v, wid: lance(.12, pk, e), col: (s, v) => [c[0] * (1 - .12 * v), c[1], c[2] * (1 - .1 * Math.abs(s))] }));
}
function sepals(m, r, n, { y = 0, len = .22, w = .05, th = 1.5, d = .5, col = G.leaf, r0 = .05 } = {}) {
  m.set({ pat: PAT.leaf, tr: .3, ro: .6, tint: 0 });
  for (let i = 0; i < n; i++) { const c = vary(col, r); m.petal({ phi: i / n * TAU + r.s(.15), r0, y0: y, len: len * r.r(.85, 1.15), w, fold: .3, th: v => th + d * v + r.s(.02), wid: lance(.6, .3), nu: 3, nv: 6, col: c }); }
}
const hip = (m, r, y, k, col = G.leaf) => { m.set({ pat: PAT.stem, tr: .1, ro: .5, tint: 0 }); m.ball([0, y, 0], k, col, 10, 7, .9); };
function stamens(m, r, n, { r0 = .02, r1 = .16, h = .2, y = 0, fil = [.8, .78, .5], tip = [.75, .5, .1], size = .014, rad = .005, long = 1.4 }) {
  for (let i = 0; i < n; i += m.q < 1 ? 2 : 1) {
    const a = i * GA, k = Math.sqrt((i + .5) / n), R = lerp(r0, r1, k) * r.r(.85, 1.1), H = h * r.r(.8, 1.1) * (1 - .35 * k), e = [Math.cos(a) * R, y + H, Math.sin(a) * R], b = [Math.cos(a) * r0 * k, y, Math.sin(a) * r0 * k];
    const c = vary(tip, r); if (m.q < .4 && i % 4) continue; // from far away half of them will do
    m.set({ pat: PAT.plain, tr: .3, ro: .5, tint: 0 }); m.tube(arc(b, [e[0] * .5, y + H * .7, e[2] * .5], e, 3), rad, 3, fil);
    m.set(RAW); m.ball(e, size, c, 5, 4, long);
  }
}





function anemone(m, r) {
  m.set({ ...PET, ro: .55 });
  for (let i = 0; i < 13; i++) { const o = i > 5, f = i / 12; m.petal({ phi: i * TAU / (o ? 7 : 6) + (o ? .3 : 0) + r.s(.08), r0: .05, y0: .02 - .025 * f, len: r.r(.46, .53), w: .205, cup: 1.1, ruf: .07, rufF: 2.5, seed: r() * 20, th: v => lerp(1.45, .85 + .25 * f, smooth(0, .6, v)) + .45 * v * v, wid: spoon(.28, .8), L: round(2.2, .32, .03), col: grad(.38, .85), nu: 9, nv: 11 }); }
  m.set(RAW); m.ball([0, .09, 0], .085, [.05, .045, .085], 16, 10, .8);
  for (let i = 0; i < 70; i++) { const a = i * GA, k = Math.sqrt(i / 70), c = [Math.cos(a) * .08 * k, .1 + .068 * Math.sqrt(1 - k * k * .9), Math.sin(a) * .08 * k]; m.ball(c, .010, [.09, .08, .14], 4, 3); }
  stamens(m, r, 84, { r0: .08, r1: .21, h: .15, y: .03, fil: [.1, .08, .16], tip: [.05, .045, .10], size: .0125, rad: .0032 });
  m.stem(.03, [.42, .5, .27], [.42, .42, .26]);
  for (let k = 0; k < 11; k++) leaf(m, r, { y: -.42, phi: k / 11 * TAU, tilt: .9 + r.s(.2), droop: .7, len: r.r(.24, .36), w: .035, col: G.leaf, nu: 3, nv: 6 });
}


function branched(m, r, list, stemR, col, head) { // side shoots that leave the main stem
  for (const [y, phi, l, s, up = .8] of list) { const c = Math.cos(phi), n = Math.sin(phi), e = [c * l * .62, y + l * up, n * l * .62]; m.set({ pat: PAT.stem, tr: .1, ro: .6, tint: 0 }); m.tube(arc([0, y, 0], [c * l * .4, y + l * .25, n * l * .4], e, 8), v => stemR * (1 - .35 * v), 6, col); m.at(e, norm([c * .35, 1, n * .35]), r() * 6, s, head); }
}

function dahlia(m, r) {
  m.set({ ...PET, ro: .5 }); const N = 150;
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1), g = Math.sqrt(f), op = lerp(-.55, 1.95, g ** .95), l = lerp(.13, .43, g ** .8);
    m.petal({ phi: i * GA, r0: .015 + .11 * g, y0: .16 * (1 - g), len: l, w: lerp(.04, .088, g), cup: lerp(14, 8.5, g), th: v => op + lerp(.0, -.42, g) * Math.sin(v * 2.2) + (v ** 3) * .25 * f, wid: lance(.5, .55, .6), nu: 5, nv: 8, col: (s, v) => { const h = (1 - f) ** 3, e = smooth(.55, 1, v) * .85 * (1 - h); return [h, 1 - h - e, e]; } });
  }
  hip(m, r, -.03, .1); sepals(m, r, 8, { y: -.03, len: .2, w: .06, th: 1.8, d: .4 }); m.stem(.036, [.38, .42, .22], G.dark);
  for (const [y, p] of [[-.65, .3], [-.65, 3.44], [-1.25, 1.9], [-1.25, 5.0]]) leaf(m, r, { y, phi: p, tilt: .85, len: .7, w: .19, col: G.dark, pk: .35, nu: 7, ruf: .1 });
}

function floret(m, r, n, l, w, open = 1.35) { const p0 = r() * 6; for (let k = 0; k < n; k++) m.petal({ phi: p0 + k * TAU / n, r0: .006, len: l * r.r(.9, 1.1), w, cup: 2, fold: .1, ruf: .06, rufF: 3, seed: r() * 30, th: v => open - .35 * Math.sin(v * 3.1) + .25 * v, wid: spoon(.25, .8), L: round(2.2, .32), nu: 4, nv: 5, col: grad(.3, .7) }); }
function hydrangea(m, r) {
  const N = 120; for (let i = 0; i < N; i++) {
    const y = 1 - (i + .5) / N * 1.45, q = Math.sqrt(1 - y * y), a = i * GA, d = [Math.cos(a) * q, y, Math.sin(a) * q], R = .43 * r.r(.93, 1.06), p = [d[0] * R * 1.12, .22 + d[1] * R * .86, d[2] * R * 1.12];
    m.set({ pat: PAT.stem, tr: .1, ro: .6, tint: 0 }); if (i % 2) m.tube([[0, .02, 0], [p[0] * .6, p[1] * .55 + .05, p[2] * .6], p], .006, 3, G.lime);
    m.set(PET); m.at(p, norm([d[0] + r.s(.3), d[1] + r.s(.3) + .1, d[2] + r.s(.3)]), 0, 1, () => { floret(m, r, 4, .115, .066); m.set({ pat: 0, ro: .4, tr: .2 }); m.ball([0, .008, 0], .011, [.3, .6, .4], 5, 4); });
  }
  m.stem(.042, G.stem, [.4, .4, .24]);
  for (const [y, p] of [[-.35, .8], [-.4, 3.9], [-.95, 2.3], [-1, 5.5]]) leaf(m, r, { y, phi: p, tilt: 1.0, droop: .7, len: .85, w: .27, col: G.leaf, pk: .42, e: .8, nu: 9, nv: 14, ruf: .09 });
}


function orchidHead(m, r) { // faces +Y locally
  m.set({ ...PET, ro: .4, tr: .7 }); const c = grad(.3, .82);
  for (const a of [Math.PI / 2, Math.PI / 2 + 2.25, Math.PI / 2 - 2.25]) m.petal({ phi: a, r0: .01, y0: -.01, len: .33, w: .10, cup: 1.5, th: v => 1.35 + .35 * v, wid: lance(.35, .55, .6), nu: 7, nv: 10, col: c });
  for (const a of [.12, Math.PI - .12]) m.petal({ phi: a, r0: .015, y0: .012, len: .36, w: .215, cup: .8, ruf: .05, seed: r() * 9, th: v => 1.25 + .3 * v, wid: v => lerp(.12, 1, Math.sin(Math.min(1, v * 1.5) * Math.PI / 2)), L: round(2, .42), nu: 10, nv: 11, col: c });
  m.set({ tr: .4, ro: .35 }); const lip = (s, v) => [.85, .15 * v, .15];
  m.petal({ phi: -Math.PI / 2, r0: .01, y0: .03, len: .2, w: .07, cup: 4, th: v => .8 + 1.2 * v, wid: lance(.5, .6, .8), nu: 6, nv: 8, col: lip });
  for (const s of [-1, 1]) m.petal({ phi: -Math.PI / 2 + s * 1.1, r0: .012, y0: .03, len: .11, w: .045, cup: 7, th: v => .3 + .3 * v, wid: spoon(.5), L: round(), nu: 5, nv: 6, col: lip });
  m.set({ tint: 0, pat: 0 }); m.ball([0, .05, 0], .024, [.95, .9, .85], 8, 6, 1.4); m.ball([0, .045, -.03], .014, [.9, .7, .15], 6, 5);
}
function orchid(m, r) {
  for (let i = 0; i < 9; i++) { const y = .28 - i * .215, s = i % 2 ? 1 : -1, k = Math.min(1, .45 + i * .16), e = [s * .15 * k, y + .05, .13 * k]; m.set({ pat: PAT.stem, tr: .1, ro: .5, tint: 0 }); m.tube(arc([0, y - .06, 0], [s * .08, y + .03, .03], e, 4), .009, 5, [.45, .5, .28]);
    if (i < 2) { m.set({ ...PET }); m.ball(e, .05 + i * .014, [.2, .7, .1], 9, 7, 1.25); } else m.at(e, norm([s * .38, .14, 1]), 0, k * 1.02, () => m.at([0, 0, 0], [0, 1, 0], Math.PI, 1, () => orchidHead(m, r))); }
  m.set({ pat: PAT.stem, tr: .1, ro: .5, tint: 0 }); m.tube([[0, 0, 0], [0, .12, 0], [0, .25, .01]], .016, 6, [.42, .48, .27]); m.stem(.026, [.42, .48, .27], [.32, .4, .2]);
}

function delphinium(m, r) {
  const N = 46; for (let i = 0; i < N; i++) {
    const f = i / (N - 1), y = .62 - f * 1.95, a = i * GA, s = lerp(.25, 1, smooth(0, .5, f)), d = [Math.cos(a), .25 + .5 * (1 - f), Math.sin(a)], R = lerp(.03, .19, smooth(0, .45, f)), p = [d[0] * R, y, d[2] * R];
    m.set({ pat: PAT.stem, tr: .1, ro: .6, tint: 0 }); m.tube([[0, y - .06, 0], [p[0] * .6, y - .03, p[2] * .6], p], .007, 3, G.leaf);
    m.set(PET); m.at(p, norm(d), 0, s, () => { if (f < .2) return m.ball([0, 0, 0], .13, [.1, .8, .1], 7, 5, 1.2); for (let k = 0; k < 5; k++) m.petal({ phi: k * TAU / 5, r0: .008, len: .165, w: .078, cup: 3, ruf: .08, seed: r() * 30, th: v => 1.0 + .35 * v, wid: spoon(.3, .8), L: round(2.2, .3), nu: 5, nv: 6, col: grad(.35, .7) }); m.set({ tint: 0 }); for (let k = 0; k < 4; k++) m.petal({ phi: k * 1.57, r0: .004, len: .06, w: .022, cup: 6, th: () => .4, wid: spoon(.5), L: round(), nu: 3, nv: 4, col: [.95, .93, .9] }); m.set({ tint: 1 }); });
  }
  m.set({ pat: PAT.stem, tr: .1, ro: .6, tint: 0 }); m.tube([[0, 0, 0], [0, .35, 0], [0, .72, 0]], v => .022 - .014 * v, 6, G.leaf); m.stem(.03, G.leaf, G.stem);
  for (const [y, p] of [[-1.6, .5], [-1.8, 3.2]]) for (let k = 0; k < 5; k++) leaf(m, r, { y, phi: p + (k - 2) * .4, tilt: .8, len: .5, w: .05, col: G.leaf, nu: 3, nv: 7 });
}



function protea(m, r) {
  m.set({ ...PET, pat: PAT.blade, ro: .6, tr: .4 }); const N = 72;
  for (let i = 0; i < N; i++) { const f = i / (N - 1), g = 1 - f; m.petal({ phi: i * GA, r0: .16 + .05 * f, y0: .1 - .24 * f, len: lerp(.62, .2, f ** 1.6) + .06, w: lerp(.075, .085, f), cup: 3.2, fold: .1, th: v => lerp(.75 + .2 * f, .12 + .22 * f, smooth(0, .5, v)) + .3 * v ** 4, wid: lance(.6, .5, .7), nu: 5, nv: 10, col: (s, v) => { const h = f * .75 * (1 - v * .5), e = smooth(.62, 1, v); return [h, clamp(1 - h - e), e]; } }); }
  m.set({ ...RAW, tint: 1, tr: .3 }); for (let i = 0; i < 260; i++) { const k = Math.sqrt((i + .5) / 260), a = i * GA, R = .17 * k, h = .52 - .28 * k * k; m.tube(arc([Math.cos(a) * R, .02, Math.sin(a) * R], [Math.cos(a) * R * 1.35, h * .6, Math.sin(a) * R * 1.35], [Math.cos(a) * R * .75, h, Math.sin(a) * R * .75], 4), v => .0065 * (1.2 - v), 3, (u, v) => [0, 1 - v, .3 + v]); }
  m.stem(.055, [.45, .36, .24], [.4, .32, .2]);
  for (let i = 0; i < 13; i++) leaf(m, r, { y: -.22 - i * .1, phi: i * GA, tilt: .7, droop: .3, len: .58, w: .12, col: G.blue, pk: .55, e: .6, nu: 5, nv: 9, ruf: .04 });
}

function blossom(m, r) { // flowering cherry branch
  const bark = [.26, .17, .14], tw = []; m.set({ pat: PAT.bark, tr: 0, ro: .8, tint: 0 });
  const main = arc([0, 0, 0], [.05, .3, .04], [-.06, .75, .1], 8); m.tube(main, v => .026 * (1 - .65 * v), 7, bark);
  for (const [y, a, l] of [[.3, 1, .5], [-.1, 3.4, .75], [-.45, 5.6, .8], [-.8, 2.3, .8], [-1.15, 4.4, .65]]) { const e = [Math.cos(a) * l * .7, y + l * .72, Math.sin(a) * l * .7], p = arc([0, y, 0], [e[0] * .7, y + l * .2, e[2] * .7], e, 8); m.set({ pat: PAT.bark, tr: 0, ro: .8, tint: 0 }); m.tube(p, v => .018 * (1 - .65 * v), 6, bark); tw.push(p); }
  tw.push(main);
  for (const p of tw) for (let i = 2; i < p.length; i++) for (let k = 0; k < 2; k++) {
    const d = norm([r.s(1), r.r(-.1, 1), r.s(1)]), c = [0, 1, 2].map(j => p[i][j] + d[j] * .09); m.set({ pat: PAT.stem, tr: .1, ro: .6, tint: 0 }); m.tube([p[i], c], .005, 3, [.45, .4, .2]);
    m.at(c, d, r() * 6, r.r(.85, 1.15), () => { m.set(PET); if (r() < .2) return m.ball([0, 0, 0], .035, [.2, .4, .4], 7, 5, 1.3); for (let j = 0; j < 5; j++) m.petal({ phi: j * TAU / 5, r0: .008, len: .125, w: .06, cup: 3.5, ruf: .05, seed: r() * 30, th: v => 1.0 + .3 * v, wid: spoon(.22, .8), L: round(2.2, .3, .13), nu: 6, nv: 6, col: grad(.45, .65) }); stamens(m, r, 7, { r0: .008, r1: .05, h: .06, fil: [.95, .75, .8], tip: [.85, .6, .2], size: .006, rad: .0018 }); });
    if (r() < .18) leaf(m, r, { p: p[i], phi: r() * 6.28, tilt: .7, len: .2, w: .045, col: [.42, .42, .2], nu: 3, nv: 6 });
  }
  m.set({ pat: PAT.bark, tr: 0, ro: .8, tint: 0 }); const L = 7; m.grid(8, 40, (u, v) => { const y = -L * (1 - v), a = -u * TAU, k = .027 + .012 * (1 - v) + .003 * noise(y * 6, u * 3); return [Math.cos(a) * k, y, Math.sin(a) * k]; }, bark);
}

const P = (...v) => v.map(([name, a, b, c]) => ({ name, c: [a, b, c] }));
// r: head radius for spacing, bead: extra spacing beads down the stem, role: how the auto-arranger uses it
export const FLOWERS = [
  { id: 'anemone', name: 'Anemone', build: anemone, r: .53, role: 'focal', nod: .3, pal: P(['White', '#e9e4ee', '#f9f7f6', '#ffffff'], ['Violet', '#efe6f4', '#6a4bb8', '#8f74d2'], ['Scarlet', '#f6e2dc', '#cf1f2c', '#e5434a'], ['Wine', '#e9d0dc', '#8c1c50', '#b0416f']) },
  { id: 'dahlia', name: 'Dahlia', build: dahlia, r: .5, role: 'focal', nod: .3, pal: P(['Café au lait', '#e8b98a', '#efcdb4', '#f7e2d6'], ['Ember', '#8c1412', '#d53a1e', '#f38a3a'], ['Plum', '#38091f', '#651338', '#8f2a55'], ['Pink tips', '#f6e3b4', '#f8efe6', '#ea6f9c']) },
  { id: 'hydrangea', name: 'Hydrangea', build: hydrangea, r: .63, role: 'focal', nod: .15, pal: P(['Blue', '#c9d8e8', '#7f9fe0', '#9a96e0'], ['Pink', '#f4e6cf', '#ee9fc0', '#e27fb0'], ['Green', '#e8efb6', '#bcd58a', '#d3e2a4'], ['Violet', '#dcd4f0', '#9a77cf', '#7d6ad0']) },
  { id: 'orchid', name: 'Moth orchid', build: orchid, r: .3, bead: [[-.4, .38], [-.95, .4]], role: 'line', nod: .05, pal: P(['White', '#e7c64a', '#fbf9f8', '#ffffff'], ['Magenta', '#7c0f55', '#cf4fa0', '#e58cc4'], ['Yellow', '#a8231f', '#f4dc6a', '#f8e998']) },
  { id: 'delphinium', name: 'Delphinium', build: delphinium, r: .22, bead: [[.45, .14], [-.45, .3], [-.95, .3]], role: 'line', pal: P(['Cobalt', '#93a4ee', '#5872d8', '#8478dc'], ['Sky', '#d8ecf8', '#8fc3ee', '#a9b8f0'], ['White', '#e6eed0', '#f8f8f6', '#ffffff'], ['Pink', '#f8e2ea', '#eda3c4', '#dd86b8']) },
  { id: 'protea', name: 'King protea', build: protea, r: .47, role: 'focal', nod: .15, pal: P(['Rose', '#a9b07a', '#e07f8f', '#f5c0bb'], ['Cream', '#a7b57f', '#ecdfae', '#f8f1d6'], ['Crimson', '#7c7a4c', '#b72a44', '#e06a6a']) },
  { id: 'blossom', name: 'Cherry blossom', build: blossom, r: .34, bead: [[.55, .28], [-.4, .5]], role: 'line', pal: P(['Pink', '#e0668f', '#f9cad6', '#fdE6ec'], ['White', '#d9908c', '#fdf4f2', '#ffffff'], ['Deep pink', '#b92d63', '#ee86a8', '#f7b0c5']) },
];
export { G, vary, grad, round, spoon, lance, branched, PET, RAW };
