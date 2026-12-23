// Bloomroom's plants, vases and bows, drawn with this game's own mesh builder.
// Lengths are in Bloomroom units inside each model. Heads grow from the origin along +Y, stems run down -Y.
import { TAU, clamp, lerp, add, mad, sub, norm, cross, dot, len, hex } from './math.js';
import { PAT } from './mesh.js';

const { sin, cos, sqrt, pow, abs, max, min, PI } = Math, UP = [0, 1, 0];
const PLANT = .74, POT = .8;                       // Bloomroom units to ours
const W = (...w) => ({ w });                       // a colour as weights over the palette: heart, base, edge
export const HEART = W(1, 0, 0), BASE = W(0, 1, 0), EDGE = W(0, 0, 1);
const raw = c => typeof c === 'string' ? hex(c) : c;
const mixW = (a, b, t) => W(...a.w.map((v, i) => lerp(v, b.w[i], t))), mix = (a, b, t) => { if (a.w) return mixW(a, b, t); const p = raw(a), q = raw(b); return p.map((v, i) => lerp(v, q[i], t)); };
export const vec = (a, r, y = 0) => [sin(a) * r, y, cos(a) * r];
const local = (p, dir, tw = 0) => { // frame with Y along dir, the shortest turn from upright
  const d = norm(dir), k = 1 + d[1], a = k < 1e-5 ? [1, 0, 0] : [1 - d[0] * d[0] / k, -d[0], -d[0] * d[2] / k], c = k < 1e-5 ? [0, 0, -1] : [-d[0] * d[2] / k, -d[2], 1 - d[2] * d[2] / k], s = sin(tw), g = cos(tw);
  return (x, y, z) => { const X = x * g + z * s, Z = z * g - x * s; return [0, 1, 2].map(i => p[i] + a[i] * X + d[i] * y + c[i] * Z); };
};

export function kit(m, r) {
  const rand = () => r();
  // point(u, v) -> [position, colour, brightness]. shine: 0 petals and leaves, .39 ribbon, .85 ceramic
  function grid(w, h, point, pat = PAT.paint, shine = 0) {
    const first = point(.5, .5)[1], start = m.P.length / 3, q = m.q, nu = max(4, Math.round(w * q)), nv = max(h > 1 ? 3 : 1, Math.round(h * q)), k = [];
    m.set({ pat, tr: 0, ro: shine, tint: first.w ? 1 : 0 });
    m.grid(nu, nv, (u, v) => point(u, v)[0], (u, v) => { const [, c, b = 1] = point(u, v); k.push(b); return c.w || raw(c); });
    k.forEach((b, i) => { m.U[(start + i) * 2] = b / 1.5; });
  }
  const ball = (p, rx, ry, rz, c, dir = UP, w = 9, h = 6, pat) => { const f = local(p, dir); grid(w, h, (u, v) => { const a = u * TAU, b = (v - .5) * PI; return [f(rx * cos(b) * sin(a), ry * sin(b), rz * cos(b) * cos(a)), c, .73 + .27 * v]; }, pat); };
  const rod = (a, b, r0, c, tip = r0, sides = 7, rows = 1, pat = PAT.paintLeaf) => { const d = sub(b, a), L = len(d), f = local(a, d); grid(sides, rows, (u, v) => { const k = lerp(r0, tip, v); return [f(sin(TAU * u) * k, L * v, cos(TAU * u) * k), c, .88 + v * .12]; }, pat); };
  const twig = (a, b, r0, c, tip = r0, sides = 7) => rod(a, b, r0, c, tip, sides, 5);
  function stem(r0, tip, c) { const L = 9.5; grid(9, 34, (u, v) => { const k = lerp(r0, tip, clamp(1 - (1 - v) * 3)); return [[sin(u * TAU) * k, -L * (1 - v), cos(u * TAU) * k], c, .83 + .17 * clamp(1 - (1 - v) * 3)]; }, PAT.paintStem); }
  function leaf(p, dir, L, wd, c, tw = 0, bend = .28, round = .73, small = false) {
    const f = local(p, dir, tw), ph = rand() * 6, blade = (x, t) => f(x * wd * pow(max(0, sin(PI * t)), round) * (1 - .18 * t), t * L, L * (bend * t * t + .06 * sin(PI * t)) + wd * sin(PI * t) * (.32 * abs(x) + .11 * x * sin(t * 6 + ph)));
    grid(8, small ? 6 : 13, (u, t) => { const x = u * 2 - 1; return [blade(x, t), c.w ? mixW(c, EDGE, .3 * t + (abs(x) < .05 ? .2 : 0)) : mix(c, '#d7e788', .17 * t + (abs(x) < .05 ? .12 : 0)), .76 + .24 * t + .09 * sin(t * PI) + .075 * x]; }, PAT.paintLeaf);
    if (small || m.q < 1) return; let a = p; for (let i = 1; i <= 5; i++) { const b = blade(0, i * .17); rod(a, b, wd * .031 * (1 - i * .14), c.w ? mixW(c, EDGE, .6) : mix(c, '#dde69c', .48), wd * .029 * (1 - i * .16), 4); a = b; }
  }
  function flower(type, p, n, s, angle = 0) {
    const f = local(p, n, angle), D = (a, k, h) => norm(sub(f(sin(a) * k, h, cos(a) * k), p));
    function ray(a, l, w, tilt, drop, c1, c2, shape = 0, steps = 9, offset = 0) {
      const ph = rand() * 6; grid(steps <= 5 ? 4 : 8, steps, (u, t) => {
        const x = u * 2 - 1, z = pow(max(0, sin(PI * t)), shape === 2 ? .62 : .39), wide = w * z * (.55 + t * .8), k = offset + l * (t - (shape === 1 ? .06 : .023) * x * x * t * t + .015 * sin(x * 9 + ph) * t * t), h = tilt * t + drop * t * t + wide * (.35 * x * x + .17 * x * sin(ph + t * 3) + .052 * cos(x * 8));
        return [f(s * (k * sin(a) + wide * x * cos(a)), s * h, s * (k * cos(a) - wide * x * sin(a))), mix(c1, c2, min(1, t * 1.25)), .83 + .18 * t + .045 * cos(x * 8)];
      });
    }
    function disk(rad, height, c, ct, num) {
      ball(f(0, s * height, 0), s * rad, s * rad * .64, s * rad, c, n, 16, 8);
      for (let i = 0; i < num; i++) { const k = sqrt((i + .5) / num), a = i * 2.4, h = sqrt(1 - k * k), z = s * rad * (.8 + rand() * .45) / sqrt(num); ball(f(s * rad * k * sin(a), s * (height + rad * h * .63), s * rad * k * cos(a)), z, z * 1.35, z, mix(c, ct, rand()), D(a, k, h), 5, 3); }
    }
    if (type === 'zantedeschia') {
      grid(72, 32, (u, t) => { // one spiral spathe that rolls back into a tip
        const side = 2 * u - 1, back = pow(max(0, cos(side * PI / 2)), 2), th = PI + side * (PI + .58 - .68 * t * t) + .21 * t, tip = pow(back, 9), lip = pow(t, 5), k = .084 + .27 * t + .28 * lip + side * (.018 + .065 * t) - .19 * tip * lip, h = t * (.72 + .54 * back + .49 * tip + .17 * side) - lip * .15 * (1 - tip);
        return [f((k * sin(th) + .17 * tip * lip) * s, h * s, (k * cos(th) - .12 * tip * lip) * s), mixW(mixW(HEART, BASE, min(1, t * 2.35)), EDGE, t * t), .8 + .2 * t + .024 * cos(26 * th + 2 * t) * sin(PI * t) + .055 * side];
      });
      grid(24, 36, (u, t) => { const a = u * TAU, k = .085 * (1 - .38 * t) * sqrt(min(1, (1 - t) * 16)); return [f(s * k * sin(a), s * (.22 + .92 * t), s * k * cos(a)), mix('#d47a09', '#ffdd55', t)]; });
      for (let i = 0; i < 130; i++) { const t = .28 + .68 * i / 130, a = i * 2.4, k = .084 * (1 - .38 * t); ball(f(s * k * sin(a), s * (.22 + .92 * t), s * k * cos(a)), s * .013, s * .018, s * .013, mix('#ed9c0b', '#ffdd55', rand()), n, 5, 3); }
    } else if (LAYERS[type]) {
      const rose = type === 'rose', tulip = type === 'tulip', peony = type === 'peony', layers = LAYERS[type];
      layers.forEach(([count, start, end, bump, H, span], k) => {
        for (let i = 0; i < count; i++) {
          const a = i * TAU / count + k * 2.399 + rand() * .16, ph = rand() * TAU, alt = H * (.94 + .115 * rand()), wob = peony ? .022 : rose ? .017 : .009, tip = mixW(EDGE, BASE, k / layers.length * (tulip ? .12 : .64) + rand() * .1), dark = mixW(BASE, HEART, k / layers.length * .65);
          grid(peony ? 12 : 16, rose || tulip ? 13 : 9, (u, t) => {
            const x = u * 2 - 1, xt = x * x, t2 = t * (1 - (tulip ? .27 : peony ? .064 : .16) * xt), wave = sin(x * 8 + ph) + .51 * sin(x * 18 + ph * 2);
            let g = a + span * x * (.65 + .35 * sin(t * PI * .77)) + t * (rose ? .58 : .07), q = start + (end - start) * t2 + bump * sin(t2 * PI) + t * t * (wob * wave + span * (rose ? .14 : .041) * x), h = alt * t2 + t * t * (wob * wave + .037 * x) + .024 * k * t;
            if (rose) { q += .13 * pow(t, 6) * (1 - xt) * (1 - k * .13); h -= .08 * pow(t, 5) * (1 - xt); }
            if (peony) { const curl = pow(t, 4), rad = max(.018, end); g = a + span * x * (.87 + .09 * sin(t * PI)) + t * .22; q = max(.008, rad * t2 + bump * sin(t2 * PI) + .027 * (1 - t2) + (.048 * x + .009 * wave) * curl * min(1, rad * 6)); h = (H + .024 * k) * t2 + (.024 * sin(ph) + .009 * wave - .048 * xt * xt) * curl; }
            return [f(s * q * sin(g), s * h, s * q * cos(g)), mixW(dark, tip, pow(t, 1.45)), .78 + .246 * sqrt(t) + .032 * wave * t - .054 * xt];
          });
        }
      });
      ball(f(0, s * (tulip ? .55 : .41), 0), s * .26, s * .32, s * .26, HEART, n);
    } else if (RAYS[type]) {
      const [count, rows, w, step, disc, c, ct, num] = RAYS[type], sun = type === 'sunflower';
      for (let k = 0; k < rows; k++) for (let i = 0; i < count; i++) ray(TAU * (i + k * .54) / count, (.83 + rand() * .11) * (1 - k * step), w, .37 + rand() * .26 + .045 * k, -.49 + k * .11, BASE, EDGE, sun ? 2 : 1, 9, .09);
      disk(disc, .108, c, ct, num);
    } else if (type === 'cosmos' || type === 'poppy' || type === 'lily') {
      const lily = type === 'lily', num = lily ? 6 : type === 'poppy' ? 7 : 9;
      for (let i = 0; i < num; i++) ray(TAU * i / num, .93 + rand() * .12, lily ? .29 : type === 'poppy' ? .51 : .36, lily ? 1.7 : .6 + rand() * .28, lily ? -1.31 : -.29 + .12 * (i % 2), BASE, EDGE, lily ? 2 : 1, 14);
      disk(.204, .135, { cosmos: '#ec8516', poppy: '#362339', lily: '#e9c442' }[type], type === 'poppy' ? '#49344c' : '#ffdd55', 48);
      if (lily) for (let i = 0; i < 6; i++) { const b = mad(p, D(i * 1.047, .36, 1), s * (.63 + .2 * rand())); rod(p, b, .015 * s, '#fceaae', .015 * s, 7, 1, PAT.paint); ball(b, .035 * s, .105 * s, .04 * s, '#a14926', D(i, 1, .3)); }
    } else {
      for (let i = 0; i < 5; i++) ray(i * TAU / 5, .98, .46, .52, -.17, BASE, EDGE, 0, 5);
      ball(f(0, .27 * s, 0), s * .23, s * .2, s * .23, HEART, n, 6, 4);
    }
  }
  return { rand, grid, ball, rod, twig, stem, leaf, flower };
}
// count, start radius, end radius, bulge, height, half angle
const LAYERS = {
  tulip: [[3, .02, .65, .27, 1.35, 1.24], [3, .04, .47, .33, 1.43, 1.26]],
  rose: [[5, .04, 1, .05, .38, .98], [5, .09, .78, .13, .61, 1.05], [5, .12, .58, .18, .77, 1], [5, .1, .4, .18, .86, 1.04], [4, .08, .23, .15, .91, 1.25], [4, .03, .105, .1, .94, 1.3], [3, .01, .03, .05, .95, 1.65]],
  peony: [[7, .05, .97, .15, .46, .74], [8, .11, .82, .22, .66, .64], [9, .14, .64, .27, .85, .58], [10, .13, .52, .24, .93, .51], [10, .1, .36, .25, 1.03, .54], [9, .06, .22, .24, 1.06, .62], [7, .05, .09, .18, 1.1, .71], [5, .02, .025, .11, 1.13, .91]],
  ranunculus: Array.from({ length: 9 }, (_, i) => [7, .06, .98 - .12 * i, .18, .38 + .1 * i - .004 * i * i, .76]),
};
// petals per row, rows, width, step between rows, disc radius, disc colours, florets
const RAYS = { daisy: [14, 2, .134, .103, .275, '#f49c08', '#ffce42', 74], aster: [14, 2, .16, .103, .275, '#ff9d22', '#ffce42', 74], sunflower: [18, 2, .158, .103, .435, '#56291f', '#a95e24', 165], gerbera: [22, 3, .108, .14, .3, '#902e2c', '#ffce42', 74] };
const GREEN = ['#72934a', '#70933d', '#638441', '#809941'];

export const inUnits = (s, fn) => (m, r) => m.at([0, 0, 0], UP, 0, s, () => fn(kit(m, r), m));
const bloom = (type, size, col = 0) => inUnits(PLANT, k => {
  const c = GREEN[col], tulip = type === 'tulip'; k.ball([0, -.05, 0], .109, .123, .109, c, UP, 9, 6, PAT.paintLeaf); k.flower(type, [0, 0, 0], UP, size, 0); k.stem(.049, .036, c);
  for (let i = 0; i < 3; i++) { const a = i * 2.38 + 1.25; k.leaf([0, -(tulip ? 2.3 : 2.05) + i * .5, 0], vec(a, 1, tulip ? 1.4 : .38 + k.rand() * .7), tulip ? 1.68 : .78 + .36 * k.rand(), .227, c, a, .26); }
});
const D0 = 2.6, at = t => [0, (t - 1) * D0, 0]; // points along the last stretch of a stem
const lavender = inUnits(PLANT, k => {
  const c = GREEN[0]; k.stem(.032, .012, c);
  for (let j = -1; j < 2; j++) {
    const start = at(.36), end = vec(1.46, j * .34, -abs(j) * .34), dir = norm(sub(end, start)), L = 1 - abs(j) * .2, foot = mad(end, dir, -L); if (j) k.twig(start, end, .019, c, .009);
    for (let i = 0; i < 34; i++) { const t = i / 34, z = L * (.108 - .048 * t), v = norm(vec(i * 2.4, .74, .72)); k.ball(mad(mad(foot, dir, L * t), v, z * .74), z * .64, z, z * .64, mixW(BASE, EDGE, .24 * t + .65 * k.rand()), v, 7, 5); }
    k.leaf(start, vec(1.4 + j, 1, 1), .87, .085, '#779555', 0);
  }
});
const spray = type => inUnits(PLANT, k => {
  const berry = type === 'berries', pearl = type === 'pearl', blue = type === 'blue', c = GREEN[2]; k.stem(.032, .012, c);
  for (let j = 0; j < 6; j++) {
    const aa = j * 2.399, b = at(.51 + j * .072), e0 = mad(b, vec(aa, .4, .26), 1); k.twig(at(.3 + j * .08), e0, .015, c, .009);
    for (let i = 0; i < (blue ? 3 : 5); i++) { const e = mad(e0, vec(aa + 2.4 * i, .27 * k.rand(), .21 + k.rand() * .33), 1); k.twig(e0, e, .009, pearl ? '#d8a258' : c, .006, 5); if (berry || pearl) k.ball(e, .099, .105, .099, mixW(BASE, EDGE, k.rand())); else k.flower(type, e, vec(aa + i * 1.02, .92, .6), (blue ? .18 : .105) * (.67 + k.rand() * .4), i); }
    if (berry || blue) k.leaf(b, vec(aa + .68, 1, .7), .53, .145, c, aa);
  }
});
const SPRIG = { eucalyptus: [14, .61, .296, .48], fern: [36, .74, .092, .74], olive: [16, .8, .126, .72], willow: [11, 1.1, .13, .76], ruscus: [10, .85, .263, .8], wheat: [34, .24, .073, .6] };
const sprig = type => inUnits(PLANT, k => {
  const [num, L, w, round] = SPRIG[type], wheat = type === 'wheat'; k.stem(.032, .012, wheat ? '#b99a4c' : GREEN[1]);
  for (let i = 0; i < num; i++) {
    const t = i / num, b = at(wheat ? .65 + .35 * t : .19 + .81 * t), side = (i % 2 ? 1 : -1) * 1.5 + (type === 'fern' ? 0 : sin(i * 1.3) * .65), dir = norm(mad(vec(side, 1, .29 + k.rand() * .62), [0, D0, 0], .15)), g = 1.03 - .55 * t * t;
    if (wheat) { k.ball(b, .067, .2, .069, mixW(BASE, EDGE, k.rand()), dir); k.rod(b, mad(b, dir, .44), .007, '#e5ac4a'); } else k.leaf(b, dir, L * g, w * g, mixW(BASE, HEART, .3 * k.rand()), .35 + sin(i) * .67, type === 'willow' ? -.43 : .24, round, type === 'fern');
  }
});
const pick = type => inUnits(PLANT, k => {
  k.twig([0, -9.5, 0], [0, 0, 0], .024, '#d99c36');
  for (const h of [-1, 1]) k.grid(60, 7, (u, v) => { const t = TAU * u, q = (.36 + .14 * cos(t * 5)) * v; const p = type === 'heart' ? [.42 * v * pow(sin(t), 3), .45 + v * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) * .027, h * .16 * (1 - v * v)] : [q * sin(t), .42 + q * cos(t), h * .135 * (1 - v)]; return [p, BASE]; }, PAT.paint, .39);
});

/* ---------- vases ---------- */
export const spline = pts => t => { const n = pts.length - 1, x = clamp(t) * n, i = min(n - 1, x | 0), f = x - i, g = k => pts[clamp(k, 0, n)], a = i ? g(i - 1) : sub2(g(0), g(1)), d = i + 2 > n ? sub2(g(n), g(n - 1)) : g(i + 2), b = g(i), c = g(i + 1); return [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f)); };
const sub2 = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]], YS = [.06, .22, .52, .86, 1.21, 1.56, 1.86, 2.13, 2.4];
// name, ribs, rib depth, radii from foot to rim, painted pattern
const SHAPES = {
  flute: ['Fluted', 26, .032, [.75, .94, 1.04, 1.07, 1.04, .94, .74, .62, .635]],
  celadon: ['Celadon', 0, 0, [.72, 1, 1.22, 1.24, 1.16, .91, .66, .61, .68]],
  blush: ['Blush', 12, .06, [.67, .75, .93, .97, .94, .83, .68, .66, .75]],
  clay: ['Terracotta', 0, 0, [.78, .85, .9, .98, 1.07, 1.13, .91, .64, .65], (a, y) => abs(y - 1.62) < .06 || abs(y - 1.42) < .04],
  porcelain: ['Porcelain', 0, 0, [.58, .81, .95, .93, .88, .79, .65, .63, .74]],
  sky: ['Sky blue', 32, .017, [.8, .85, .85, .85, .85, .85, .82, .67, .67]],
  lilac: ['Lilac', 9, .063, [.71, .89, 1.12, 1.13, .97, .78, .7, .68, .77]],
};
const vase = id => inUnits(POT, k => {
  const [, ribs, depth, R, art] = SHAPES[id], ware = id === 'porcelain' ? PAT.porcelain : PAT.paint, path = spline([[.02, 0], [R[0] - .08, 0], ...R.map((r, i) => [r, YS[i]]), [R[8] + .025, 2.455], [R[8] - .028, 2.49], [R[8] - .08, 2.455], [R[8] - .105, 2.38], [.5, 1.65], [.001, 1.58]]);
  k.grid(208, 104, (u, t) => { const a = u * TAU, [r, y] = path(t), v = min(1, max(0, (2 - y) * 4)) * min(1, max(0, y * 6)), ridge = .5 + .5 * cos(a * ribs); return [vec(a, max(.001, r + v * depth * (2 * ridge - 1)), y), art?.(a, y) && t < .8 ? EDGE : BASE, (.81 + .19 * min(1, y / 2.5 * 4)) * (1 - .05 * (1 - ridge) * v) * (t > .8 ? .52 : 1)]; }, ware, .85);
  for (const [y, r] of [[2.455, R[8] + .021], [.055, R[0] - .005]]) k.grid(144, 8, (u, v) => [vec(u * TAU, r + .018 * cos(v * TAU), y + .018 * sin(v * TAU)), HEART], PAT.paint, .85);
});
const GLAZE = { flute: ['Ivory', '#fff4dd'], celadon: ['Celadon', '#91c7b1'], blush: ['Blush', '#ffafac'], clay: ['Terracotta', '#d67748'], porcelain: ['White', '#fff9ed'], sky: ['Sky', '#93bfdd'], lilac: ['Lilac', '#cea7db'] };
const glaze = (id, ...also) => [id, ...also].map(k => ({ name: GLAZE[k][0], c: [id === 'clay' ? '#ffcc9a' : '#dca44b', GLAZE[k][1], id === 'clay' ? '#f7c994' : '#3868a7'] }));
const ALSO = { flute: ['blush', 'celadon', 'sky'], celadon: ['flute', 'lilac', 'blush'], blush: ['flute', 'lilac', 'sky'], clay: ['celadon', 'sky', 'blush'], porcelain: ['flute', 'blush'], sky: ['flute', 'celadon', 'lilac'], lilac: ['flute', 'sky', 'blush'] };
export const POTS = Object.entries(SHAPES).map(([id, [name, , depth, R]]) => ({ id, name, rim: [(R[8] - .06) * POT, 2.49 * POT], foot: R[0] * POT, belly: (max(...R) + depth) * POT, neck: [R[7] * POT, 2.12 * POT], build: vase(id), pal: glaze(id, ...ALSO[id]) }));

// A clay flower pot filled with soil, for growing.
export const planter = inUnits(1, k => {
  const path = spline([[.02, 0], [.36, 0], [.40, .05], [.50, .40], [.555, .60], [.63, .61], [.65, .68], [.645, .80], [.60, .82], [.575, .78], [.56, .70]]);
  k.grid(64, 56, (u, t) => { const [r, y] = path(t); return [vec(u * TAU, max(.001, r), y), y > .6 && t < .85 ? EDGE : BASE, .80 + .2 * min(1, y * 1.6)]; }, PAT.paint, .1);
  k.grid(48, 10, (u, v) => { const a = u * TAU, r = .575 * (1 - v) + .001; return [vec(a, r, .70 + .05 * (1 - r * r * 3) + .018 * sin(a * 7 + r * 20) * sin(a * 3 - r * 31)), HEART, .84 + .16 * sin(a * 11 + r * 40) * sin(r * 53)]; });
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .53 * sqrt(k.rand()), z = .02 + .025 * k.rand(); k.ball([sin(a) * r, .745 - r * r * .12, cos(a) * r], z, z * .7, z, HEART, UP, 5, 4); }
});

// A satin bow for any vase. outer(y) is the vase's radius at a height, so nothing sinks into the glaze.
export const bowSize = R => POT * clamp((R + .02) / (.66 * POT), .72, 1.25);
export function bow(m, r, R, y0, outer) {
  const s = bowSize(R), k = kit(m, r), Z = R / s - .66, put = (x, y, z, wrap) => { let q = [x * s, y0 + (y - 2.12) * s, z * s]; const lim = outer(q[1]) + .02, l = Math.hypot(q[0], q[2]); if (l < lim) { if (wrap) q = [q[0] * lim / l, q[1], q[2] * lim / l]; else q[2] = sqrt(max(0, lim * lim - q[0] * q[0])); } return q; }, S = .39;
  // The band: one straight, snug strip around the neck. It keeps off a flaring shoulder or rim, and has two soft folds.
  let lo = y0 - .1 * s, hi = y0 + .11 * s; while (lo < y0 - .04 * s && outer(lo) > R + .05) lo += .005; while (hi > y0 + .05 * s && outer(hi) > R + .05) hi -= .005;
  let a = max(R, outer(lo)), b = max(R, outer(hi)), gap = 0; for (let i = 0; i <= 12; i++) gap = max(gap, outer(lerp(lo, hi, i / 12)) - lerp(a, b, i / 12)); a += gap + .022; b += gap + .022;
  k.grid(144, 20, (u, v) => { const fold = sin((v + .05 * sin(u * TAU * 2 + 1)) * TAU * 2.5), w = sin(PI * v) ** .5, y = lerp(lo, hi, v) + .012 * s * sin(u * TAU * 2 + .6); return [vec(u * TAU, lerp(a, b, v) + (.012 + .007 * fold) * w, y), BASE, .88 + .08 * v + .05 * fold * w]; }, PAT.paint, S);
  for (const h of [-1, 1]) {
    k.grid(18, 44, (u, t) => { const x = u * 2 - 1, w = (.055 + .16 * sin(PI * t)) * x; return [put(h * (.055 + .685 * sin(PI * t) + w * .23), 2.127 + .21 * sin(t * TAU) + .13 * sin(PI * t) + w * .43, .807 + Z + .14 * sin(t * TAU + .3) + w + .027 * sin(u * PI * 3)), BASE, .89 + .1 * sin(t * TAU) + .055 * cos(u * 6 * PI)]; }, PAT.paint, S);
    k.grid(18, 34, (u, t) => { const x = u * 2 - 1, q = t * (1 - .115 * (1 - abs(x))), w = x * (.096 + .064 * q); return [put(h * (.065 + .51 * q + .045 * sin(7 * q) + w), 2.135 - (h === 1 ? .96 : 1.13) * q + .07 * x * q, .86 + Z + .34 * sin(q * 1.6) + .06 * sin(8 * q) + .04 * cos(u * 2 * PI) + h * w * cos(4 * q)), BASE, .87 + .08 * sin(q * 11) + .052 * cos(u * 5 * PI)]; }, PAT.paint, S);
  }
  k.grid(24, 16, (u, v) => { const a = u * TAU, b = (v - .5) * PI; return [[s * .163 * cos(b) * sin(a), y0 + s * (.015 + .145 * sin(b)), s * (.85 + Z + .145 * cos(b) * cos(a))], BASE, .73 + .27 * v]; }, PAT.paint, S);
}

/* ---------- catalogue ---------- */
const P = (...v) => v.map(([name, base, edge, heart]) => ({ name, c: [heart, base, edge], s: '#' + hex(base).map((x, i) => Math.round((x + hex(edge)[i]) * 127.5).toString(16).padStart(2, '0')).join('') }));
export const BLOOMS = [
  { id: 'peony', name: 'Peony', build: bloom('peony', .78), r: .58, role: 'focal', nod: 0.6, pal: P(['Pink', '#ff657d', '#ffcad8', '#d92b56'], ['Cream', '#ffd9a8', '#fff8e8', '#f0a878'], ['Lilac', '#b78add', '#ecd9ff', '#8458b4'], ['Coral', '#ff7a55', '#ffd0b4', '#dc4a38']) },
  { id: 'daisy', name: 'Daisy', build: bloom('daisy', .55, 1), r: .37, role: 'accent', nod: 0.55, pal: P(['White', '#ffecb7', '#fffefa', '#f49c08'], ['Pink', '#ff9dbb', '#ffe0ea', '#f49c08'], ['Butter', '#ffc94a', '#fff0a8', '#f49c08']) },
  { id: 'tulip', name: 'Tulip', build: bloom('tulip', .61, 1), r: .3, bead: [[.42, .31]], up: .3, role: 'accent', nod: .05, pal: P(['Coral', '#ed4c49', '#ffaf94', '#c33337'], ['Sunny', '#f7a81c', '#ffe57e', '#d8801a'], ['Pink', '#e85a92', '#ffc6dc', '#b93468'], ['Violet', '#7c4fb4', '#c8a2ee', '#563088'], ['Cream', '#f4dca0', '#fffbea', '#d8b464']) },
  { id: 'sunflower', name: 'Sunflower', build: bloom('sunflower', .78, 2), r: .56, role: 'focal', nod: 0.7, pal: P(['Gold', '#ff8912', '#ffda34', '#56291f'], ['Rust', '#a83a1a', '#f0913a', '#56291f'], ['Lemon', '#f8c638', '#fff3a0', '#56291f']) },
  { id: 'rose', name: 'Rose', build: bloom('rose', .67), r: .46, role: 'focal', nod: 0.5, pal: P(['Red', '#bd103e', '#ff6673', '#740e2e'], ['Pink', '#f0668c', '#ffc9d4', '#c8386a'], ['Ivory', '#f2d6a0', '#fffaec', '#dcae6c'], ['Apricot', '#f58a4a', '#ffd8a8', '#d0602c'], ['Mauve', '#9c62b8', '#e2bcec', '#6d3c8c']) },
  { id: 'lavender', name: 'Lavender', build: lavender, r: .2, bead: [[-.45, .3]], role: 'line', pal: P(['Lavender', '#7045af', '#d0a6ff', '#644bab'], ['White', '#d8d4c0', '#fffdf4', '#b8b498'], ['Pink', '#d0588e', '#ffb8d6', '#a8386a']) },
  { id: 'cosmos', name: 'Cosmos', build: bloom('cosmos', .625, 3), r: .44, role: 'focal', nod: 0.6, pal: P(['Pink', '#cb3c73', '#ff9cc4', '#ec8516'], ['White', '#f2d8dc', '#fffdfa', '#ec8516'], ['Violet', '#7a48b8', '#cba6f4', '#ec8516']) },
  { id: 'lily', name: 'Lily', build: bloom('lily', .8, 2), r: .5, role: 'focal', nod: 0.45, pal: P(['Peach', '#ed8752', '#fff9de', '#e9c442'], ['Stargazer', '#d83a78', '#ffe2ea', '#e9c442'], ['Lemon', '#e8b83a', '#fff6b4', '#e9c442']) },
  { id: 'aster', name: 'Aster', build: bloom('aster', .54, 1), r: .37, role: 'accent', nod: 0.55, pal: P(['Violet', '#8165be', '#d5b6ff', '#ff9d22'], ['Blue', '#4a74cc', '#b4d2ff', '#ff9d22'], ['Pink', '#d0508a', '#ffbcd8', '#ff9d22']) },
  { id: 'poppy', name: 'Poppy', build: bloom('poppy', .58, 0), r: .42, role: 'accent', nod: 0.5, pal: P(['Red', '#be1f23', '#ff7054', '#362339'], ['Tangerine', '#ee7418', '#ffc268', '#362339'], ['White', '#eedcc4', '#fffdf4', '#362339']) },
  { id: 'ranunculus', name: 'Ranunculus', build: bloom('ranunculus', .535, 1), r: .38, role: 'focal', nod: 0.55, pal: P(['Gold', '#f98b2a', '#ffdf77', '#bd5236'], ['Pink', '#ee5f88', '#ffc4d2', '#b83a60'], ['White', '#f2dcb0', '#fffef6', '#c8c070'], ['Red', '#b81c34', '#f46a68', '#780e28']) },
  { id: 'gerbera', name: 'Gerbera', build: bloom('gerbera', .67, 1), r: .46, role: 'focal', nod: 0.6, pal: P(['Red', '#e33345', '#ff9864', '#902e2c'], ['Pink', '#ee4c8c', '#ffb4d0', '#902e2c'], ['Yellow', '#fca81c', '#ffe26a', '#902e2c']) },
  { id: 'forgetmenot', name: 'Forget-me-not', build: spray('blue'), r: .34, bead: [[-.6, .36]], role: 'filler', pal: P(['Blue', '#6152d6', '#92cafa', '#ffcf4d'], ['Pink', '#e0588c', '#ffc0d8', '#ffcf4d']) },
  { id: 'gypsophila', name: 'Baby’s breath', build: spray('breath'), r: .34, bead: [[-.6, .36]], role: 'filler', pal: P(['White', '#f4e3ba', '#fffef6', '#f9d880'], ['Pink', '#f0a4b8', '#ffe2ea', '#f9d880'], ['Blue', '#84a8e0', '#d2e4ff', '#f9d880']) },
  { id: 'zantedeschia', name: 'Zantedeschia', build: bloom('zantedeschia', .84, 2), r: .3, bead: [[.5, .3]], role: 'accent', nod: 0.3, pal: P(['White', '#fff6ca', '#fffdf8', '#8db741'], ['Pink', '#f890ac', '#ffdce6', '#8db741'], ['Plum', '#6c2a5c', '#a85a94', '#6a8a3a']) },
];
const leafy = (id, name, r, bead, pal) => ({ id, name, build: sprig(id), r, bead, role: 'green', pal: pal.map(([n, base, edge, heart]) => ({ name: n, c: [heart, base, edge] })) });
export const GREENS = [
  leafy('eucalyptus', 'Eucalyptus', .26, [[-.5, .32], [-1, .34]], [['Blue green', '#659b82', '#b4d8a8', '#558a74'], ['Silver', '#8fb0a4', '#d6e6cc', '#7a9c92'], ['Blushed', '#a89a8c', '#ecc4b0', '#8c8476']]),
  leafy('fern', 'Fern', .26, [[-.5, .4], [-1, .42]], [['Fresh', '#71973c', '#c2dc78', '#5c8432'], ['Deep', '#3f7240', '#8cb868', '#30603a'], ['Bronze', '#a87a38', '#e2be72', '#8a6030']]),
  leafy('olive', 'Olive', .3, [[-.5, .4], [-1, .4]], [['Olive', '#82924b', '#ccd68c', '#6e7e40'], ['Silver', '#95a582', '#dce4c0', '#7e9070']]),
  leafy('ruscus', 'Ruscus', .28, [[-.5, .34], [-1, .34]], [['Green', '#40824c', '#a2cc78', '#346e42'], ['Bleached', '#dcc898', '#fff4d4', '#c8b080']]),
  leafy('willow', 'Willow', .3, [[-.5, .4], [-1, .4]], [['Fresh', '#99ad4e', '#dcE68c', '#84983e'], ['Grey', '#94aa90', '#d8e2c4', '#7e967c']]),
  { id: 'berries', name: 'Berries', build: spray('berries'), r: .32, bead: [[-.6, .36]], role: 'filler', pal: P(['Red', '#a5243e', '#fb7053', '#a5243e'], ['Blue', '#38427e', '#7e92d8', '#38427e'], ['Gold', '#d88a1c', '#ffd468', '#d88a1c']) },
  { id: 'wheat', name: 'Wheat', build: sprig('wheat'), r: .16, bead: [[-.5, .2]], role: 'line', pal: P(['Gold', '#e5ac4a', '#ffdb85', '#e5ac4a'], ['Pale', '#dccb98', '#fff6d8', '#dccb98']) },
];
export const CHARMS = [
  { id: 'heart', name: 'Heart pick', build: pick('heart'), r: .3, up: .6, stand: 1, role: 'accent', pal: P(['Pink', '#f57283', '#f57283', '#f57283'], ['Red', '#d2344c', '#d2344c', '#d2344c'], ['Cream', '#ffe8c4', '#ffe8c4', '#ffe8c4']) },
  { id: 'star', name: 'Star pick', build: pick('star'), r: .3, up: .6, stand: 1, role: 'accent', pal: P(['Gold', '#ffcc52', '#ffcc52', '#ffcc52'], ['Blue', '#8fb8ec', '#8fb8ec', '#8fb8ec'], ['Pink', '#ff9fb4', '#ff9fb4', '#ff9fb4']) },
  { id: 'pearl', name: 'Pearl spray', build: spray('pearl'), r: .32, bead: [[-.6, .36]], role: 'filler', pal: P(['Pearl', '#fff1d2', '#fffaf0', '#fff1d2'], ['Rose', '#ffc8cc', '#ffe8e6', '#ffc8cc']) },
];
// Bloomroom's opening bouquet: species, then x, y, z of every head in its own units.
const OPENING = [['fern', -2.94, 4.62, -.54], ['daisy', -.1, 5.05, -1.45], ['peony', 1.14, 4.24, -1.33], ['tulip', -1.27, 4.18, -1.24], ['eucalyptus', .12, 6.42, -.8], ['olive', 2.84, 4.42, -.09], ['ruscus', -1.9, 5.56, -.44], ['cosmos', -.41, 4.68, 1.31], ['daisy', 1.18, 5.78, .44, .8], ['gypsophila', -.09, 5.47, .31], ['lavender', -2.12, 5.97, -.45], ['eucalyptus', -2.85, 5.32, -.6], ['ruscus', 2.84, 5.15, -.32], ['eucalyptus', 1.72, 6.25, -.83], ['olive', -1.42, 6.03, -1.05], ['lavender', -1.28, 6.59, -.81], ['lavender', 2.36, 5.99, -.42], ['tulip', .83, 5.57, -.35], ['peony', -.46, 5.57, .41, 1.08], ['daisy', -1.74, 5.26, .37, 1.09], ['cosmos', 1.63, 5.12, .31], ['gypsophila', -.04, 5.91, -1.16], ['ruscus', -2.76, 3.77, .12], ['eucalyptus', 2.68, 3.75, .24], ['olive', -.77, 3.35, 1.76], ['ruscus', 1.25, 3.44, 1.38], ['tulip', -2.21, 4.2, .57], ['peony', 1.34, 4.03, 1.32, 1.06], ['ranunculus', .73, 4.88, 1.06, 1.07], ['peony', -1.11, 4.08, 1.23], ['gypsophila', -2.18, 4.38, .83], ['forgetmenot', -2.07, 3.68, 1.59], ['forgetmenot', 2.03, 4.72, 1.46], ['daisy', .16, 4.01, 1.73, 1.08], ['daisy', -1.46, 5.03, 1.48, .88], ['gypsophila', .95, 3.52, 1.96], ['daisy', 2.35, 4.09, .77, .83]];
export const opening = OPENING.map(([id, x, y, z, scale = 1]) => { const p = [x * PLANT, (y - 2.49) * PLANT + .25, z * PLANT]; return [id, 0, { dir: norm(p), L: len(p), scale }]; });
