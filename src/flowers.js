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
    m.set({ pat: PAT.plain, tr: .3, ro: .5, tint: 0 }); m.tube(arc(b, [e[0] * .5, y + H * .7, e[2] * .5], e, 3), rad, 3, fil);
    m.set(RAW); m.ball(e, size, vary(tip, r), 5, 4, long);
  }
}

function rose(m, r) {
  m.set(PET); const N = 44;
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1), sd = r() * 9, a = r.s(.12), flare = lerp(.15, 1.75, f ** 1.6) * r.r(.8, 1.2);
    m.petal({
      phi: i * GA + r.s(.15), r0: .012 + .05 * f, y0: .02 - .02 * f, len: lerp(.33, .53, f ** .8), w: lerp(.10, .36, f ** .75), wrap: lerp(1, 1.35, f), edge: .35 * f, ruf: .05 * f, rufF: 2.4, seed: sd,
      th: v => lerp(.12 + 1.25 * f, -.10 + .38 * f + a * f, smooth(0, .6, v)) + flare * v ** 5, wid: spoon(.35, .7), L: round(2.6, .26, .015), col: grad(.6, .72, .8), nu: 14, nv: 14
    });
  }
  hip(m, r, -.01, .085); sepals(m, r, 5, { y: -.02, len: .34, w: .055, th: 1.5, d: .75 });
  m.stem(.034, [.34, .46, .22], [.3, .42, .2]);
  for (const [y, p] of [[-.62, .5], [-1.05, 2.9], [-1.5, 5.1]]) compound(m, r, y, p);
}
function compound(m, r, y, phi) { // five leaflets on a petiole
  const c = Math.cos(phi), s = Math.sin(phi), e = [c * .42, y + .3, s * .42]; m.set({ pat: PAT.stem, tr: .1, ro: .6, tint: 0 }); m.tube(arc([0, y, 0], [c * .2, y + .22, s * .2], e, 5), .012, 5, G.leaf);
  for (const [t, o, l] of [[1, 0, .46], [.75, .95, .36], [.75, -.95, .36], [.45, 1.1, .28], [.45, -1.1, .28]]) leaf(m, r, { p: [e[0] * t, y + .3 * (1 - (1 - t) ** 2), e[2] * t], phi: phi + o, tilt: 1.15, droop: .5, len: l, w: l * .33, col: G.dark, pk: .42, e: .75 });
}

function peony(m, r) {
  m.set(PET); const N = 92;
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1), g = Math.sqrt(f), open = lerp(.05, 1.0, g) + r.s(.12), sd = r() * 20;
    m.petal({
      phi: i * GA + r.s(.3), r0: .02 + .10 * g, y0: .05 - .04 * f, len: lerp(.36, .5, g) * r.r(.9, 1.08), w: lerp(.10, .17, g) * r.r(.8, 1.25), cup: 1.6, ruf: .17, rufF: 4.5, seed: sd, twist: r.s(.5) * (1 - f * .5),
      th: v => lerp(open + .35, open * .62 - .2, smooth(0, .7, v)) + .55 * v ** 4 * f, wid: spoon(.25, .8), L: round(2.4, .3, .06), col: grad(.5, .7), nu: 8, nv: 8
    });
  }
  for (let i = 0; i < 13; i++) { // cupped guard petals
    const f = i / 12; m.petal({ phi: i * GA, r0: .07, y0: 0, len: .56 + .06 * f, w: .31, cup: 1.7, ruf: .07, rufF: 3, seed: r() * 20, edge: .15, th: v => lerp(1.62, .55 + .35 * f, smooth(0, .7, v)) + .55 * v ** 4, wid: spoon(.3, .75), L: round(2.3, .3, .06), col: grad(.3, .8), nu: 9, nv: 10 });
  }
  hip(m, r, -.02, .1); sepals(m, r, 5, { y: -.02, len: .28, w: .1, th: 1.4, d: .3, col: G.leaf }); m.stem(.04, G.stem, [.42, .4, .22]);
  for (const [y, p] of [[-.5, 1], [-.9, 3.6], [-1.4, 5.6]]) for (const o of [-.7, 0, .7]) leaf(m, r, { y, phi: p + o, tilt: .75 + Math.abs(o) * .3, len: .85 - Math.abs(o) * .2, w: .13, col: G.dark, droop: .8 });
}

function ranunculus(m, r) {
  m.set(PET); const N = 78;
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1), g = f ** .75, sd = r() * 9;
    m.petal({ phi: i * GA + r.s(.1), r0: .012 + .05 * g, y0: .07 - .07 * g, len: lerp(.20, .50, g), w: lerp(.07, .23, g), wrap: lerp(1.05, 1.2, f), ruf: .02 + .03 * f, seed: sd, edge: .12 * f,
      th: v => lerp(.35 + 1.25 * g, lerp(-.75, -.12, g ** 1.5), smooth(.05, .8, v)) + .55 * f ** 5 * v ** 3, wid: spoon(.4, .7), L: round(2.6, .2), col: (s, v) => { const c = smooth(.72, 1, v), h = (1 - f) ** 3; return [h, (1 - c * .8) * (1 - h), c * .8 * (1 - h)]; }, nu: 10, nv: 9 });
  }
  m.set({ ...RAW }); m.ball([0, .19, 0], .045, [.42, .52, .2], 10, 6);
  hip(m, r, -.01, .07); sepals(m, r, 5, { len: .24, w: .07, th: 1.7, d: .6, col: G.lime }); m.stem(.03, G.lime, G.stem);
  for (const [y, p] of [[-.6, .4], [-1.15, 3.3]]) for (let k = 0; k < 5; k++) leaf(m, r, { y, phi: p + (k - 2) * .38, tilt: .7 + Math.abs(k - 2) * .15, len: .55 - Math.abs(k - 2) * .07, w: .045, col: G.lime, droop: .7, nu: 3, nv: 8 });
}

function tulip(m, r) {
  m.set({ ...PET, ro: .42, tr: .65 });
  for (let i = 0; i < 6; i++) {
    const o = i > 2, sd = r() * 9;
    m.petal({ phi: i * TAU / 3 + (o ? 0 : TAU / 6) + r.s(.05), r0: .03, y0: 0, len: o ? .86 : .82, w: o ? .30 : .27, wrap: o ? 1.12 : 1.0, ruf: .035, rufF: 2.2, seed: sd, fold: -.05, edge: .05,
      th: v => lerp(1.5, -.02, smooth(0, .36, v)) - .32 * smooth(.45, .8, v) + (o ? .55 : .15) * v ** 6, wid: v => lerp(.45, 1, Math.sin(Math.min(1, v * 1.7) * Math.PI / 2)) * (1 - .35 * smooth(.6, 1, v)), L: s => 1 - .34 * Math.abs(s) ** 1.7, col: (s, v) => { const h = 1 - smooth(.04, .2, v), e = clamp(smooth(.45, 1, Math.abs(s)) * .8 + smooth(.8, 1, v) * .6) * (1 - h); return [h, 1 - h - e, e]; }, nu: 14, nv: 18 });
  }
  m.set({ ...RAW, ro: .5 }); m.tube([[0, 0, 0], [0, .15, 0], [0, .3, 0]], v => .035 - .01 * v, 6, [.6, .68, .35], true);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; m.tube([[Math.cos(a) * .05, .02, Math.sin(a) * .05], [Math.cos(a) * .09, .14, Math.sin(a) * .09], [Math.cos(a) * .10, .28, Math.sin(a) * .1]], v => v > .4 ? .016 : .007, 4, [.1, .07, .1], true); }
  m.stem(.042, [.45, .58, .3], [.4, .55, .28]);
  for (const [y, p, l] of [[-1.5, .7, 1.35], [-1.75, 3.6, 1.2]]) leaf(m, r, { y, phi: p, pat: PAT.blade, tilt: .16, droop: .75, len: l, w: .16, col: [.33, .47, .33], fold: .55, pk: .35, nv: 18, twist: .5, ruf: .1 });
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

function sunflower(m, r) {
  m.set({ ...PET, ro: .58 });
  for (let i = 0; i < 46; i++) { const o = i > 21, f = i / 46; m.petal({ phi: i * TAU / (o ? 24 : 22) + r.s(.09), r0: .27, y0: o ? -.02 : .01, len: r.r(.42, .52), w: .072, fold: .38, side: r.s(.07), twist: r.s(.5), ruf: .05, seed: r() * 20, th: v => (o ? 1.56 : 1.26) - .25 * v + .4 * v * v * (.6 + .6 * f), wid: lance(.45, .42, .8), col: grad(.4, .8), nu: 5, nv: 11 }); }
  m.set({ ...RAW, ro: .85 }); m.lathe(v => [.33 * Math.sin(Math.min(1, v * 1.05) * Math.PI / 2) * (1 - v * .0) + (v > .97 ? 0 : 0), .035 + .05 * Math.sin(v * Math.PI * .5)].map((x, i) => i ? .08 - .07 * v * v : .32 * v), 24, 6, [.10, .055, .03]);
  const N = 330; for (let i = 0; i < N; i++) { // seed head in a golden-angle spiral
    const k = Math.sqrt((i + .5) / N), a = i * GA, R = .315 * k, y = .085 - .055 * k * k - .03 * Math.exp(-((k / .3) ** 2)), t = smooth(.55, .85, k), h = lerp(.03, .055, t) * r.r(.8, 1.2), c = k < .3 ? [.38, .40, .14] : (z => [lerp(.15, .50, z), lerp(.08, .29, z), .03])(t * r());
    m.at([Math.cos(a) * R, y, Math.sin(a) * R], [Math.cos(a) * k * .5, 1, Math.sin(a) * k * .5], 0, 1, () => m.tube([[0, 0, 0], [0, h * .6, 0], [0, h, 0]], v => .0125 * (1.1 - v * .5), 4, c, true));
  }
  m.set({ pat: PAT.leaf, tr: .2, ro: .6, tint: 0 }); m.lathe(v => [lerp(.045, .28, Math.sin(v * Math.PI / 2)), -.16 + .12 * v * v], 18, 6, G.leaf);
  for (let i = 0; i < 26; i++) m.petal({ phi: i * GA, r0: .22, y0: -.11, len: .25, w: .055, fold: .3, th: v => 1.72 + .5 * v, wid: lance(.7, .25), nu: 3, nv: 5, col: vary(G.leaf, r) });
  m.stem(.05, [.4, .52, .25], G.leaf);
  for (const [y, p] of [[-.75, .6], [-1.25, 3.4], [-1.7, 5.3]]) leaf(m, r, { y, phi: p, tilt: .95, droop: .9, len: .85, w: .30, col: G.leaf, pk: .3, e: .85, nu: 9, nv: 14, ruf: .16 });
}

function daisyHead(m, r, n = 21, R = .33, disc = .095) {
  m.set({ ...PET, ro: .55 });
  for (let i = 0; i < n; i++) m.petal({ phi: i / n * TAU + r.s(.07), r0: disc * .85, y0: i % 2 * .008, len: (R - disc) * 1.15 * r.r(.92, 1.05), w: R * .125, cup: 5, fold: .12, th: v => 1.35 + r.s(.04) + (.25 + i % 2 * .15) * v, wid: lance(.45, .6, .45), L: s => 1 - .06 * s * s - .03 * Math.cos(s * 9), nu: 4, nv: 8, col: grad(.3, .9) });
  m.set(RAW); const N = 90; for (let i = 0; i < N; i++) { const k = Math.sqrt((i + .5) / N), a = i * GA; m.ball([Math.cos(a) * disc * k, .012 + disc * .5 * Math.sqrt(1 - k * k * .92), Math.sin(a) * disc * k], disc * .105, [lerp(.86, .95, r()), lerp(.55, .72, r()) * (k < .4 ? .95 : 1), .08], 4, 3, 1.4); }
  m.set({ pat: PAT.leaf, tr: .2, ro: .6, tint: 0 }); m.lathe(v => [lerp(.02, disc, v), -.05 + .05 * v], 10, 3, G.leaf);
}
function branched(m, r, list, stemR, col, head) { // side shoots that leave the main stem
  for (const [y, phi, l, s, up = .8] of list) { const c = Math.cos(phi), n = Math.sin(phi), e = [c * l * .62, y + l * up, n * l * .62]; m.set({ pat: PAT.stem, tr: .1, ro: .6, tint: 0 }); m.tube(arc([0, y, 0], [c * l * .4, y + l * .25, n * l * .4], e, 8), v => stemR * (1 - .35 * v), 6, col); m.at(e, norm([c * .35, 1, n * .35]), r() * 6, s, head); }
}
function daisy(m, r) {
  daisyHead(m, r); branched(m, r, [[-.75, .5, .75, .85], [-.9, 2.7, .7, .8], [-1.15, 4.6, .95, .9]], .018, G.leaf, () => daisyHead(m, r)); m.stem(.024, G.leaf, G.dark);
  for (let i = 0; i < 14; i++) leaf(m, r, { y: -.5 - i * .1, phi: i * GA, tilt: .7, len: r.r(.2, .34), w: .03, col: G.leaf, nu: 3, nv: 6 });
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

function lilyHead(m, r) {
  m.set({ pat: PAT.spots, tr: .7, ro: .45, tint: 1 });
  for (let i = 0; i < 6; i++) { const o = i > 2; m.petal({ phi: i * TAU / 3 + (o ? TAU / 6 : 0), r0: .025, y0: o ? -.01 : 0, len: .82, w: o ? .125 : .175, fold: .12, cup: 1.2, ruf: .10, rufF: 5, seed: r() * 20, twist: r.s(.25), th: v => .42 + .75 * v + 1.75 * v ** 3.2, wid: lance(.28, .5, .8), nu: 10, nv: 18, col: (s, v) => { const e = smooth(.45, .95, Math.abs(s)) * .95 + smooth(.86, 1, v), h = Math.exp(-((s * 3.2) ** 2)) * (1 - smooth(.55, .85, v)); return [h * .9, clamp(1 - h - e), clamp(e)]; } }); }
  m.set({ pat: 0, tr: .2, ro: .4, tint: 0 }); m.tube(arc([0, 0, 0], [.02, .4, .02], [.09, .66, .05], 7), .012, 5, [.72, .8, .5]); m.ball([.09, .67, .05], .028, [.5, .25, .4], 7, 5, .7);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .4, c = Math.cos(a), s = Math.sin(a), e = [c * .22, .54, s * .22]; m.set({ pat: 0, ro: .4 }); m.tube(arc([c * .02, 0, s * .02], [c * .05, .38, s * .05], e, 6), .006, 4, [.76, .82, .55]); m.set(RAW); m.at(e, [-s, .25, c], 0, 1, () => m.ball([0, 0, 0], .017, [.46, .17, .05], 6, 5, 3.4)); }
}
function lilyBud(m, r) { m.set({ pat: PAT.blade, tr: .3, ro: .45, tint: 1 }); m.lathe(v => [.012 + .062 * Math.sin(Math.min(1, v * 1.05) * Math.PI) ** .7 * (1 - .35 * v), v * .5], 12, 10, (u, v) => { const g = 1 - smooth(.1, .8, v); return [g * .3, .6, .3]; }, u => 1 + .1 * Math.cos(u * TAU * 3)); }
function lily(m, r) {
  lilyHead(m, r); branched(m, r, [[-.55, 2.2, .8, .85, .55], [-.4, 4.4, .62, .9]], .022, G.lime, () => r() < 2 && (m._b = !m._b) ? lilyHead(m, r) : lilyBud(m, r)); m._b = false; m.stem(.038, G.lime, G.leaf);
  for (let i = 0; i < 13; i++) leaf(m, r, { y: -.7 - i * .11, phi: i * GA, pat: PAT.blade, tilt: .75, droop: .9, len: r.r(.5, .68), w: .055, col: G.leaf, nu: 4, nv: 10 });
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

function lavender(m, r) {
  const spike = () => { for (let w = 0; w < 11; w++) { const y = .52 - w * .058 - (w > 8 ? .06 : 0), n = w ? 7 : 4, R = .03 + .018 * Math.sin(Math.min(1, w / 5) * 1.6); for (let k = 0; k < n; k++) { const a = k / n * TAU + w * .5, d = [Math.cos(a), .9, Math.sin(a)]; m.set({ pat: PAT.velvet, tr: .3, ro: .7, tint: 1 }); m.at([d[0] * R * .5, y, d[2] * R * .5], norm(d), 0, 1, () => { m.tube([[0, 0, 0], [0, .03, 0], [0, .06, 0]], v => .013 * (1 - v * .3), 5, [.55, .4, .05], true); if ((k + w) % 3 !== 0) { m.set(PET); for (let j = 0; j < 4; j++) m.petal({ phi: j * 1.57 + w, r0: .003, y0: .055, len: .034, w: .015, th: () => 1.0, wid: spoon(.5), L: round(), nu: 2, nv: 3, col: [0, .35, .65] }); } }); } } m.set({ pat: PAT.stem, tr: .1, ro: .7, tint: 0 }); m.tube([[0, -.02, 0], [0, .25, 0], [0, .5, 0]], .009, 5, [.45, .52, .4]); };
  spike(); branched(m, r, [[-.9, .3, .95, .95, .98], [-.95, 1.6, .8, .85, 1], [-.85, 2.8, 1, 1, .92], [-1, 4.1, .9, .9, 1], [-.9, 5.3, .85, .95, .95]].map(([y, a, l, s, u]) => [y, a, l * .8, s, u]), .011, [.45, .53, .4], spike); m.stem(.018, [.43, .5, .38], [.38, .42, .3]);
  for (let i = 0; i < 16; i++) leaf(m, r, { y: -.95 - r() * .7, phi: i * GA, pat: PAT.blade, tilt: .35, droop: .4, len: r.r(.3, .5), w: .018, col: [.47, .56, .44], nu: 2, nv: 6 });
}

function poppy(m, r) {
  m.set({ ...PET, tr: .95, ro: .5 });
  for (let i = 0; i < 6; i++) { const o = i < 3; m.petal({ phi: i * TAU / 3 + (o ? 0 : TAU / 6) + r.s(.12), r0: .025, y0: o ? -.01 : .01, len: o ? .56 : .5, w: o ? .42 : .36, cup: 1.35, ruf: .13, rufF: 5.5, seed: r() * 30, th: v => lerp(1.35, .55, smooth(0, .55, v)) + (.45 + r.s(.1)) * v ** 3, wid: spoon(.12, .75), L: s => 1 - .3 * Math.abs(s) ** 2.4 + .025 * noise(s * 9 + i * 5), nu: 18, nv: 15, col: grad(.32, .8) }); }
  m.set({ pat: PAT.stem, tr: .1, ro: .6, tint: 0 }); m.ball([0, .10, 0], .065, [.55, .64, .32], 12, 8, 1.3); m.lathe(v => [.06 * v, .19 - .02 * v], 12, 2, [.75, .72, .35], u => 1 + .15 * Math.cos(u * TAU * 8));
  stamens(m, r, 90, { r0: .06, r1: .19, h: .2, fil: [.86, .8, .4], tip: [.92, .68, .14], size: .0135, rad: .0035, long: 1.6 });
  m.stem(.021, [.45, .5, .3], G.stem); m.set({ pat: PAT.plain, tr: .3, ro: .6, tint: 0 });
  for (let i = 0; i < 150; i++) { const y = -.04 - r() * 1.6, a = r() * 6.28, c = Math.cos(a), s = Math.sin(a); m.tube([[c * .018, y, s * .018], [c * .055, y + .012, s * .055]], v => .0018 * (1 - v * .7), 3, [.4, .35, .25]); }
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
  { id: 'rose', name: 'Garden rose', build: rose, r: .46, role: 'focal', nod: .1, pal: P(['Blush', '#f2a29a', '#f7c3c4', '#fbe2e0'], ['Crimson', '#7a0718', '#b80f27', '#d62a3f'], ['Ivory', '#f0dd9c', '#f8efdc', '#fdf9f0'], ['Apricot', '#ee8a3c', '#f6b577', '#fbd6b0'], ['Mauve', '#a7608f', '#c793b8', '#e0bdd6']) },
  { id: 'peony', name: 'Peony', build: peony, r: .64, role: 'focal', nod: .16, pal: P(['Pink', '#e2648f', '#f19ab8', '#fbd0dd'], ['White', '#f4e2c4', '#faf1ea', '#ffffff'], ['Coral', '#f0644f', '#f98d76', '#fdc0a6'], ['Magenta', '#9d1450', '#cc2f73', '#e76a9f']) },
  { id: 'ranunculus', name: 'Ranunculus', build: ranunculus, r: .36, role: 'focal', nod: .12, pal: P(['Peach', '#c8c063', '#fab07c', '#fccfa9'], ['Butter', '#b9c050', '#f9d454', '#fce692'], ['Rose', '#b4b45c', '#ee7f9b', '#f9b7c4'], ['White', '#c3cf7c', '#f7f0e2', '#fffdf7'], ['Burgundy', '#5c1020', '#7f1330', '#a83252']) },
  { id: 'tulip', name: 'Tulip', build: tulip, r: .27, bead: [[.42, .29]], up: .3, role: 'accent', nod: .05, pal: P(['Red flame', '#f0d24a', '#d2202c', '#ef6a34'], ['Lilac', '#efe9c8', '#a77bc4', '#cfb0e0'], ['Sunny', '#d5dd7a', '#f8c928', '#fde37a'], ['Snow', '#dbe6a8', '#f6f3ea', '#ffffff'], ['Midnight', '#5a4a66', '#3a1536', '#5c2752']) },
  { id: 'anemone', name: 'Anemone', build: anemone, r: .53, role: 'focal', nod: .3, pal: P(['White', '#e9e4ee', '#f9f7f6', '#ffffff'], ['Violet', '#efe6f4', '#6a4bb8', '#8f74d2'], ['Scarlet', '#f6e2dc', '#cf1f2c', '#e5434a'], ['Wine', '#e9d0dc', '#8c1c50', '#b0416f']) },
  { id: 'sunflower', name: 'Sunflower', build: sunflower, r: .76, role: 'focal', nod: .5, pal: P(['Gold', '#e58a0c', '#f8b912', '#fdd23c'], ['Rust', '#5a1a0c', '#a8401a', '#e08a2a'], ['Lemon', '#efc02c', '#fae064', '#fdf0a2']) },
  { id: 'daisy', name: 'Daisy spray', build: daisy, r: .34, bead: [[-.35, .42]], role: 'filler', nod: .1, pal: P(['White', '#f2f3dc', '#fbfbf8', '#ffffff'], ['Pink', '#fdf0f0', '#f2a4c0', '#e87aa6'], ['Butter', '#f6d85a', '#fbe88e', '#fdf3bd']) },
  { id: 'dahlia', name: 'Dahlia', build: dahlia, r: .5, role: 'focal', nod: .3, pal: P(['Café au lait', '#e8b98a', '#efcdb4', '#f7e2d6'], ['Ember', '#8c1412', '#d53a1e', '#f38a3a'], ['Plum', '#38091f', '#651338', '#8f2a55'], ['Pink tips', '#f6e3b4', '#f8efe6', '#ea6f9c']) },
  { id: 'hydrangea', name: 'Hydrangea', build: hydrangea, r: .63, role: 'focal', nod: .15, pal: P(['Blue', '#c9d8e8', '#7f9fe0', '#9a96e0'], ['Pink', '#f4e6cf', '#ee9fc0', '#e27fb0'], ['Green', '#e8efb6', '#bcd58a', '#d3e2a4'], ['Violet', '#dcd4f0', '#9a77cf', '#7d6ad0']) },
  { id: 'lily', name: 'Stargazer lily', build: lily, r: .68, bead: [[-.25, .5]], role: 'focal', nod: .35, pal: P(['Stargazer', '#c51f66', '#e4608f', '#fbe3ea'], ['White', '#e3e8a8', '#faf8f2', '#ffffff'], ['Tiger', '#e0560e', '#f47a1c', '#f99a3e']) },
  { id: 'orchid', name: 'Moth orchid', build: orchid, r: .3, bead: [[-.4, .38], [-.95, .4]], role: 'line', nod: .05, pal: P(['White', '#e7c64a', '#fbf9f8', '#ffffff'], ['Magenta', '#7c0f55', '#cf4fa0', '#e58cc4'], ['Yellow', '#a8231f', '#f4dc6a', '#f8e998']) },
  { id: 'delphinium', name: 'Delphinium', build: delphinium, r: .22, bead: [[.45, .14], [-.45, .3], [-.95, .3]], role: 'line', pal: P(['Cobalt', '#93a4ee', '#5872d8', '#8478dc'], ['Sky', '#d8ecf8', '#8fc3ee', '#a9b8f0'], ['White', '#e6eed0', '#f8f8f6', '#ffffff'], ['Pink', '#f8e2ea', '#eda3c4', '#dd86b8']) },
  { id: 'lavender', name: 'Lavender', build: lavender, r: .3, bead: [[.35, .24]], role: 'line', pal: P(['Lavender', '#6d6a9c', '#7d68b8', '#a58ddc'], ['White', '#aab59a', '#d9dcc9', '#f4f2ea']) },
  { id: 'poppy', name: 'Iceland poppy', build: poppy, r: .5, role: 'accent', nod: .3, pal: P(['Tangerine', '#f7d44c', '#f98a2b', '#fba85a'], ['Lemon', '#e4e05a', '#fbdc4a', '#fdeb8c'], ['Coral', '#f8dc8a', '#f4715f', '#f9a08c'], ['White', '#eaea9c', '#fbf8ee', '#ffffff']) },
  { id: 'protea', name: 'King protea', build: protea, r: .47, role: 'focal', nod: .15, pal: P(['Rose', '#a9b07a', '#e07f8f', '#f5c0bb'], ['Cream', '#a7b57f', '#ecdfae', '#f8f1d6'], ['Crimson', '#7c7a4c', '#b72a44', '#e06a6a']) },
  { id: 'blossom', name: 'Cherry blossom', build: blossom, r: .34, bead: [[.55, .28], [-.4, .5]], role: 'line', pal: P(['Pink', '#e0668f', '#f9cad6', '#fdE6ec'], ['White', '#d9908c', '#fdf4f2', '#ffffff'], ['Deep pink', '#b92d63', '#ee86a8', '#f7b0c5']) },
];
export { G, vary, grad, round, spoon, lance, branched, PET, RAW };
