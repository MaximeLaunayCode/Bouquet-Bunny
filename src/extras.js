// The little extras: things to tuck into a bouquet or stand beside the vase, as soft and round as the neighbours.
// Table things stand on y = 0. The others hold their stem along -Y, like the flowers.
import { TAU, clamp, lerp, norm, noise } from './math.js';
import { PAT } from './mesh.js';
import { kit, spline, HEART, BASE, EDGE } from './garden.js';
import { ss, ell, cap, join, soft, face, relief } from './soft.js';

const { sin, cos, abs, min, max, sqrt, PI } = Math, UP = [0, 1, 0], Z = PAT.paint, GLOSS = .5, CERAMIC = .85;
const A = HEART.w, B = BASE.w, C = EDGE.w, mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), CREAM = '#fff6e4', HONEY = '#d9a35a', LEAF = '#7f9f58';
const rod = (k, r, c, top = 0, L = 7) => k.rod([0, -L, 0], [0, top, 0], r, c, r, 9, 30, Z);

// Five round petals and a yolk, as on the shop's sign.
function posy(k, p, n, s, c = '#fffdf6', yolk = '#ffc94f') {
  const d = norm(n), a = norm(abs(d[1]) > .9 ? [1, 0, 0] : [-d[2], 0, d[0]]), b = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]];
  for (let i = 0; i < 5; i++) { const t = i / 5 * TAU + .3, q = [0, 1, 2].map(j => p[j] + (a[j] * cos(t) + b[j] * sin(t)) * s * .58); k.ball(q, s * .40, s * .15, s * .40, c, d, 10, 6, Z); }
  k.ball([0, 1, 2].map(j => p[j] + d[j] * s * .10), s * .30, s * .18, s * .30, yolk, d, 10, 6, Z);
}
// A small plump bow: two loops, two tails and a knot, facing +Z.
function bow(k, p, s, c) {
  for (const h of [-1, 1]) {
    k.grid(20, 16, (u, v) => { const a = u * TAU, w = sin(PI * v ** .72) ** .8; return [[p[0] + h * s * (.06 + .78 * v), p[1] + s * (.16 * v + cos(a) * .32 * w * h), p[2] + s * (sin(a) * .17 * w - .10 * v * v)], c, .86 + .14 * v]; }, Z, .39);
    k.grid(12, 12, (u, v) => { const a = u * TAU, w = .10 + .10 * v; return [[p[0] + h * s * (.10 + .30 * v) + cos(a) * w * s * h, p[1] - s * (.05 + .72 * v) + s * .10 * cos(a) * v, p[2] + s * (.02 + .05 * sin(a) + .05 * sin(v * 4))], c, .96 - .10 * v]; }, Z, .39);
  }
  k.ball([p[0], p[1], p[2] + s * .06], s * .17, s * .19, s * .15, c, UP, 14, 10, Z, .39);
}
const plumpHeart = (x, y, z, [cx, cy], s, flat = 1.35) => { const f = h => cap(h * (x - cx) / s, (y - cy) / s, z / s, [.47, .42, 0], [0, -.72, 0], .56, .13, flat); return join(f(1), f(-1), .16) * s; };

function bunny(m, r) {
  const k = kit(m, r), top = .83, lean = .17, E0 = [.135, 1.015];
  const head = (x, y, z) => join(ell(x, y, z, [0, .605, .04], [.285, .240, .240]), ell(x, y, z, [.125, .535, .10], [.145, .130, .155]), .12);
  const ear = (x, y, z) => { const q = (x - E0[0]) * cos(lean) - (y - E0[1]) * sin(lean), l = (x - E0[0]) * sin(lean) + (y - E0[1]) * cos(lean); return ell(q * (1 + .22 * clamp(-l / .24)), l, z, [0, 0, 0], [.074, .262, .046]); };
  const body = (x, y, z) => { let d = ell(x, y, z, [0, .235, -.03], [.225, .235, .220]); d = join(d, ell(x, y, z, [.145, .125, .00], [.110, .125, .155]), .05); d = join(d, ell(x, y, z, [.140, .042, .165], [.068, .042, .110]), .035); d = join(d, cap(x, y, z, [.075, .300, .135], [.058, .085, .232], .046, .054), .03); return join(d, ell(x, y, z, [0, .150, -.250], [.088, .085, .080]), .025); };
  const H = (x, y, z) => head(abs(x), y, z), pale = p => mix(B, A, ss(1.1, .92, Math.hypot(p[0] / .14, (p[1] - .27) / .16)) * ss(.05, .11, p[2]));
  soft(m, (x, y, z) => body(abs(x), y, z), [-.30, -.02, -.37], [.30, .52, .32], .028, pale, { shine: GLOSS });
  soft(m, (x, y, z) => join(H(x, y, z), ear(abs(x), y, z), .045), [-.34, .33, -.24], [.34, 1.32, .33], .028, () => B, { shine: GLOSS });
  const inner = relief((x, y, z) => ear(abs(x), y, z)).front; for (const h of [-1, 1]) k.grid(12, 24, (u, v) => { const a = u * 2 - 1, l = -.15 + .34 * v, q = a * .040 * sin(PI * v) ** .7, X = E0[0] + q * cos(lean) + l * sin(lean), y = E0[1] - q * sin(lean) + l * cos(lean); return [[h * X, y, inner(X, y) + .003 - .005 * a * a], EDGE, .98]; }, Z);
  const { front } = relief(H), mz = front(0, .535) - .028; k.ball([0, .535, mz], .104, .072, .070, HEART, UP, 26, 18, Z, GLOSS);
  const M = (x, y, z) => min(H(x, y, z), ell(x, y, z, [0, .535, mz], [.104, .072, .070])); k.ball([0, .572, relief(M).front(0, .572) + .004], .027, .019, .016, EDGE, UP, 14, 10, Z, GLOSS);
  face(k, M, { x: .118, y: .622, s: .86, cx: .200, cy: .552, my: .540, mw: .032, blush: EDGE });
  k.grid(48, 12, (u, v) => { const a = u * TAU, t = v * TAU, R = .172 + .026 * cos(t); return [[sin(a) * R, .405 + .030 * sin(t) - .018 * cos(a), .02 + cos(a) * R * 1.02], EDGE, .92 + .08 * sin(t)]; }, Z, .39);
  bow(k, [0, .385, .222], .125, EDGE);
}

function candle(m, r) { // a stub of candle in an old chamberstick
  const k = kit(m, r), dish = spline([[.02, .012], [.17, .008], [.20, .02], [.265, .065], [.295, .125], [.300, .140], [.288, .143], [.262, .100], [.19, .050], [.15, .048], [.001, .048]]);
  k.grid(72, 28, (u, v) => { const [R, y] = dish(v), a = u * TAU; return [[sin(a) * R, y, cos(a) * R], BASE, .86 + .14 * min(1, y * 8)]; }, Z, CERAMIC);
  k.grid(28, 12, (u, v) => { const a = u * TAU, t = v * TAU, R = .072 + .021 * cos(t); return [[.335 + cos(a) * R, .115 + sin(a) * R, .024 * sin(t)], BASE, .95]; }, Z, CERAMIC);
  k.grid(40, 10, (u, v) => { const a = u * TAU, t = v * TAU; return [[sin(a) * (.150 + .020 * cos(t)), .075 + .030 * sin(t), cos(a) * (.150 + .020 * cos(t))], BASE, .96]; }, Z, CERAMIC);
  const drip = a => .335 - .115 * max(0, sin(a * 2 + .8)) ** 3 - .165 * max(0, sin(a * 3 - 1.2)) ** 5, wax = spline([[.128, .05], [.128, .20], [.129, .36], [.124, .405], [.104, .425], [.080, .418], [.05, .400], [.001, .396]]);
  k.grid(54, 34, (u, v) => { const [R, y] = wax(v), a = u * TAU, d = R > .11 ? .017 * ss(drip(a) - .022, drip(a) + .012, y) * ss(.44, .40, y) : 0; return [[sin(a) * (R + d), y, cos(a) * (R + d)], '#fff3dc', .88 + .12 * v + (d > .008 ? .03 : 0)]; }, Z, .39);
  k.rod([0, .39, 0], [.006, .455, 0], .008, '#5b4036', .007, 7, 2, Z);
  m.set({ pat: PAT.glow, tr: 0, tint: 1 }); m.lathe(v => [.045 * sin(PI * v ** .60) ** .85 + .0005, .435 + v * .175], 18, 16, (u, v) => [.25 * (1 - v), 0, .75 + .25 * v]);
  posy(k, [0, .225, .136], [0, .05, 1], .056);
}

function teacup(m, r) {
  const k = kit(m, r), saucer = spline([[.02, .02], [.16, .012], [.20, .02], [.33, .050], [.425, .088], [.434, .100], [.420, .104], [.33, .070], [.20, .044], [.001, .040]]);
  k.grid(84, 22, (u, v) => { const [R, y] = saucer(v), a = u * TAU; return [[sin(a) * R, y, cos(a) * R], R > .408 ? EDGE : BASE, .88 + .12 * min(1, y * 11)]; }, Z, CERAMIC);
  const cup = spline([[.02, .05], [.135, .05], [.150, .068], [.140, .088], [.215, .130], [.272, .215], [.284, .300], [.288, .375], [.292, .388], [.280, .392], [.268, .375], [.262, .300], [.20, .16], [.001, .15]]);
  k.grid(52, 40, (u, v) => { const [R, y] = cup(v), a = u * TAU; return [[sin(a) * R, y, cos(a) * R], y > .366 ? EDGE : BASE, (.86 + .14 * min(1, y * 3)) * (v > .80 ? .9 : 1)]; }, Z, CERAMIC);
  k.grid(12, 30, (u, v) => { const a = u * TAU, t = lerp(-1.75, 1.85, v), w = .026 + .008 * abs(v - .5), R = .098 + w * cos(a); return [[.292 + cos(t) * R * 1.02, .245 + sin(t) * R, w * sin(a)], BASE, .95]; }, Z, CERAMIC);
  k.grid(44, 6, (u, v) => { const a = u * TAU, R = .268 * (1 - v); return [[sin(a) * R, .335 - .006 * v, cos(a) * R], '#c98a54', .92 + .10 * (1 - v)]; }, Z, GLOSS);
  posy(k, [-.06, .345, .07], UP, .072);
  const rim = relief((x, y, z) => { const q = clamp((y - .13) / .17); return Math.hypot(x, z) - lerp(.215, .284, q ** .6); }).front; for (const [x, y, s] of [[0, .240, .058], [-.130, .262, .040], [.130, .262, .040]]) { const w = rim(x, y), q = 1.03; posy(k, [x * q, y, w * q], [x, -.12, w], s, EDGE, CREAM); }
  for (const [x, z, y, tilt] of [[-.300, .175, .098, .10], [-.262, .232, .128, .22]]) { const n = norm([-.2, 1, tilt]); k.ball([x, y, z], .088, .026, .088, '#e6b16c', n, 26, 10, Z); k.ball([x - .004, y + .020, z + .004], .046, .012, .046, '#e0707c', n, 18, 8, Z, GLOSS); } // jam biscuits
}

function pebbles(m, r) { // three round stones and whatever grew between them
  const k = kit(m, r); let y = 0; for (const [R, h, c, ox, oz] of [[.325, .125, HEART, 0, 0], [.235, .100, BASE, .022, .012], [.150, .078, EDGE, -.012, .010]]) {
    const sd = r() * 30; k.grid(40, 22, (u, v) => { const a = u * TAU, b = (v - .5) * PI, q = 1 + .055 * noise(sin(a) * 1.3 + sd, cos(a) * 1.3), e = cos(b) ** .72; return [[ox + sin(a) * e * R * q, y + h + sin(b) * h, oz + cos(a) * e * R * q * .90], c, .84 + .16 * v]; }, Z, .2); y += h * 1.90;
  }
  posy(k, [.0, y + .012, .030], [.05, 1, .55], .115);
  for (const [a, l] of [[1.1, .16], [-1.2, .15]]) k.leaf([0, y - .005, .01], [sin(a), .55, cos(a) * .4], l, .042, LEAF, 0, .3, .7, true);
  for (let i = 0; i < 9; i++) { const a = 2.0 + i * .14, R = .305 + .012 * (i % 2), z = .026 + .012 * r(); k.ball([sin(a) * R, .012 + z * .6, cos(a) * R * .9 + .02], z, z * .85, z, i % 3 ? '#8fae66' : '#a5c078', UP, 8, 6, Z); }
}

function heart(m, r) {
  const k = kit(m, r); soft(m, (x, y, z) => plumpHeart(x, y, z, [0, .36], .25), [-.36, .08, -.18], [.36, .66, .18], .020, () => B, { shine: CERAMIC }); rod(k, .017, HONEY, .20); bow(k, [0, .085, .035], .115, CREAM);
}
function star(m, r) {
  const k = kit(m, r), P = [0, 1, 2, 3, 4].map(i => [sin(i * TAU / 5) * .235, .36 + cos(i * TAU / 5) * .235, 0]), F = (x, y, z) => P.reduce((d, p) => join(d, cap(x, y, z, [0, .36, 0], p, .155, .068, 1.15), .07), 9);
  soft(m, F, [-.34, .03, -.18], [.34, .70, .18], .022, () => B, { shine: GLOSS }); rod(k, .017, HONEY, .20); face(k, F, { x: .066, y: .372, s: .74, cx: .118, cy: .326, my: .340, mw: .026, blush: '#ff9d86', deep: .3 });
}
function pearl(m, r) { // fine gold wires with pearls that grow towards the bottom
  const k = kit(m, r); k.rod([0, -7, 0], [0, -.95, 0], .015, HONEY, .013, 8, 24, Z, .39);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + .4, R = i ? .27 + .04 * (i % 3) : .02, H = i ? .30 - .075 * i : .42, y0 = -1.0 + .03 * i, at = t => [sin(a) * R * (t * 1.15 + .25 * sin(PI * t)) * (.6 + .5 * t), lerp(y0, H, t) - (i ? .10 * t * t : 0), cos(a) * R * (t * 1.15 + .25 * sin(PI * t)) * (.6 + .5 * t)];
    for (let j = 0; j < 7; j++) k.rod(at(j / 7), at((j + 1) / 7), .0075, HONEY, .0065, 6, 1, Z);
    for (let j = 0; j < 4; j++) { const t = 1 - j * .115, s = .036 + .009 * j + .004 * (i % 2), p = at(t), o = j ? (j % 2 ? 1 : -1) * s * .72 : 0; k.ball([p[0] + cos(a) * o, p[1], p[2] - sin(a) * o], s, s, s, j % 2 ? BASE : EDGE, UP, 14, 10, Z, CERAMIC); }
  }
}
function glowtwig(m, r) { // soft twigs with round warm bulbs
  const k = kit(m, r), bark = '#8a6248', bulb = (p, s) => { k.ball([p[0], p[1] - s * .75, p[2]], s * .55, s * .5, s * .55, bark, UP, 9, 6, Z); m.set({ pat: PAT.glow, tr: 0, tint: 1 }); m.ball(p, s, [0, 1, 0], 14, 10); };
  k.rod([0, -7, 0], [0, -.95, 0], .018, bark, .016, 8, 24, Z);
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4 + .3, R = i ? .24 : .03, H = i ? .46 - .10 * i : .60, y0 = -.95 + .08 * i, at = t => [sin(a) * R * t * (1.5 - .5 * t) + .02 * sin(t * 9 + i), lerp(y0, H, t), cos(a) * R * t * (1.5 - .5 * t) + .02 * cos(t * 8 + i)];
    for (let j = 0; j < 9; j++) k.rod(at(j / 9), at((j + 1) / 9), .012 - .0007 * j, bark, .0113 - .0007 * j, 7, 1, Z);
    for (let j = 0; j < 4; j++) { const p = at(1 - j * .20), b = a + j * 2.1, l = j ? .075 : 0, e = [p[0] + sin(b) * l, p[1] + (j ? .045 : .035), p[2] + cos(b) * l]; if (j) k.rod(p, e, .0075, bark, .006, 6, 1, Z); bulb([e[0], e[1] + .02, e[2]], .034 + .006 * ((i + j) % 3)); }
  }
}
function toadstool(m, r) {
  const k = kit(m, r), hat = spline([[.001, .235], [.07, .232], [.17, .212], [.245, .200], [.275, .222], [.272, .275], [.235, .365], [.160, .435], [.075, .468], [.001, .474]]);
  const one = (p, s, smile, turn = 0) => m.at(p, UP, PI, s, () => {
    const F = (x, y, z) => join(ell(x, y, z, [0, .045, 0], [.150, .095, .145]), cap(x, y, z, [0, .07, 0], [0, .24, 0], .125, .090), .05); soft(m, F, [-.19, -.08, -.19], [.19, .36, .19], .026, () => A);
    k.grid(42, 26, (u, v) => { const [R, y] = hat(v), a = u * TAU; return [[sin(a) * R, y, cos(a) * R], v < .30 ? HEART : BASE, v < .30 ? .82 + .2 * v : .86 + .14 * ss(.2, .45, y)]; }, Z, .45);
    for (const [a, v, q] of [[.15 + turn, .74, .050], [1.25 + turn, .64, .040], [-1.0 + turn, .62, .044], [2.4 + turn, .72, .048], [-2.3 + turn, .66, .046], [-.35 + turn, .555, .030], [.72 + turn, .545, .028], [3.3 + turn, .56, .032]]) { const [R, y] = hat(v), [R1, y1] = hat(v + .03), n = norm([sin(a) * (y1 - y), R - R1, cos(a) * (y1 - y)]); k.ball([sin(a) * R, y, cos(a) * R], q, q * .22, q, '#fffaf0', n, 11, 6, Z); }
    if (smile) face(k, F, { x: .056, y: .120, s: .74, cx: .098, cy: .080, my: .088, mw: .024, deep: .3 });
  });
  const stalk = '#a98a5c', twig = (a, b) => { const at = t => [lerp(a[0], b[0], t ** .8), lerp(a[1], b[1], t), lerp(a[2], b[2], t ** .8)]; for (let i = 0; i < 6; i++) k.rod(at(i / 6), at((i + 1) / 6), .014, stalk, .014, 7, 1, Z); };
  rod(k, .017, stalk, 0); one([0, -.02, 0], 1, true); for (const [p, s, t] of [[[-.255, -.27, .06], .60, 1], [[.235, -.33, .08], .50, 2.2]]) { twig([0, -.62, 0], p); one(p, s, false, t); }
}
function feather(m, r) { // one soft plume, a few splits along its edge and down at its foot
  const k = kit(m, r), mid = t => [.13 * sin(t * 2.6) * t, t * 1.16 - .14, .20 * t * t];
  for (const h of [-1, 1]) for (const back of [0, 1]) k.grid(14, 56, (u, v) => {
    const t = .08 + .92 * v, b = mid(t), cut = max(0, sin(t * 21 + h * 1.3 + (h > 0 ? 0 : 2))) ** 14 * ss(.12, .3, t) * ss(1, .85, t), w = (.185 - (h < 0 ? .02 : 0)) * sin(PI * min(1, t * .93 + .06)) ** .62 * (1 - .24 * cut), x = u * w, up = u * u * .10 + u * .05, puff = .022 * sin(PI * u) ** .7 * (back ? -1 : 1);
    return [[b[0] + h * x, b[1] + up * (1 - .4 * v), b[2] + puff - .10 * u * u * .5], { w: mix(mix(A, B, ss(.05, .45, t + u * .25)), C, ss(.62, 1, t) * .9) }, .90 + .08 * u + .035 * sin(t * 90 - u * 9) * u];
  }, Z);
  for (let j = 0; j < 14; j++) { const t = j / 14, p = mid(t), q = mid(t + 1 / 14), z = .004; k.rod([p[0], p[1], p[2] + z], [q[0], q[1], q[2] + z], .0125 * (1.06 - t), CREAM, .0125 * (1 - t), 8, 1, Z, .39); }
  k.rod([0, -7, 0], [0, -.12, 0], .011, '#e2c79a', .012, 8, 24, Z);
}
function butterfly(m, r) { // rounded felt wings; everything drawn with the wing pattern flaps about the body
  const k = kit(m, r), wing = (h, up) => {
    const L = up ? .47 : .33, W = up ? .205 : .150, a = up ? .70 : -.62, dots = up ? [[.70, .0, .046], [.79, .42, .025], [.79, -.42, .025]] : [[.64, 0, .038]];
    for (const back of [0, 1]) k.grid(32, 20, (u, v) => {
      const s = u * 2 - 1, R = v, q = s * PI * .5, wide = W * sin(PI * min(1, R ** .85 * .80)) ** .72 * sin(q), x = .022 + L * (R - .10 * (1 - cos(q)) * R), th = .020 * sqrt(max(0, 1 - max(abs(s) ** 3, R ** 6))) * (back ? -1 : 1), e = max(ss(.80, .90, R), ss(.72, .86, abs(sin(q)) * ss(.1, .4, R)));
      let c = mix(A, B, e); c = mix(c, B, .55 * ss(.30, .05, R));
      return [[h * (cos(a) * x - sin(a) * wide), .115 + sin(a) * x + cos(a) * wide, .012 + (up ? .010 : 0) + th], { w: c }, .95 + .05 * v];
    }, PAT.wing);
    for (const [t, o, z] of dots) { const x = .022 + L * t, w = W * 1.5 * o; k.ball([h * (cos(a) * x - sin(a) * w), .115 + sin(a) * x + cos(a) * w, .012 + (up ? .010 : 0) + .015], z, z, .010, EDGE, UP, 14, 8, PAT.wing); }
  };
  for (const h of [-1, 1]) { wing(h, true); wing(h, false); }
  const fuzz = '#a8744e', F = (x, y, z) => ell(x, y, z, [0, .275, .030], [.062, .056, .056]); k.ball([0, .105, .022], .040, .135, .040, fuzz, UP, 16, 14, Z); k.ball([0, .185, .028], .050, .046, .048, '#fbe6c4', UP, 16, 12, Z); k.ball([0, .275, .030], .062, .056, .056, fuzz, UP, 20, 14, Z); face(k, F, { x: .025, y: .280, s: .46, cx: .042, cy: .258, blush: '#f5a79c', deep: .2 });
  for (const h of [-1, 1]) { const at = t => [h * (.022 + .085 * t), .320 + .115 * sin(t * 1.9), .035 + .03 * t]; for (let i = 0; i < 5; i++) k.rod(at(i / 5), at((i + 1) / 5), .0055, fuzz, .005, 6, 1, Z); k.ball(at(1), .0155, .0155, .0155, fuzz, UP, 9, 7, Z); }
  k.rod([0, -7, 0], [0, .0, .01], .0075, HONEY, .0075, 7, 24, Z);
}

const P = (...v) => v.map(([name, a, b, c]) => ({ name, c: [a, b, c] }));
export const EXTRAS = [
  { id: 'heart', name: 'Heart pick', build: heart, r: .3, up: .6, stand: 1, role: 'accent', pal: P(['Pink', '#f57283', '#f98a98', '#f57283'], ['Red', '#d2344c', '#dc4259', '#d2344c'], ['Cream', '#ffe8c4', '#ffe8c4', '#ffe8c4']) },
  { id: 'star', name: 'Star pick', build: star, r: .3, up: .6, stand: 1, role: 'accent', pal: P(['Gold', '#ffcc52', '#ffd05e', '#ffcc52'], ['Blue', '#8fb8ec', '#9cc2ee', '#8fb8ec'], ['Pink', '#ff9fb4', '#ffabbd', '#ff9fb4']) },
  { id: 'pearl', name: 'Pearl spray', build: pearl, r: .32, bead: [[-.6, .30]], role: 'filler', pal: P(['Pearl', '#fff1d2', '#fff3e2', '#fffdf8'], ['Rose', '#ffc8cc', '#ffd3d4', '#ffeeea']) },
  { id: 'butterfly', name: 'Butterfly', build: butterfly, r: .3, role: 'accent', nod: .5, flap: 1, pal: P(['Monarch', '#ffb547', '#e2703a', '#fff6e0'], ['Morpho', '#8fd0f2', '#4d86d0', '#f4fbff'], ['Cabbage white', '#fffaea', '#e6d6a8', '#f5b98a'], ['Rose', '#fbc3d0', '#e5809f', '#fff6f4']) },
  { id: 'glowtwig', name: 'Fairy lights', build: glowtwig, r: .3, bead: [[.5, .30], [-.45, .26]], role: 'filler', pal: P(['Warm', '#fff', '#ffc266', '#fff'], ['Rose', '#fff', '#ff8fa6', '#fff'], ['Moon', '#fff', '#a8c8ff', '#fff']) },
  { id: 'feather', name: 'Feather', build: feather, r: .22, bead: [[.6, .24]], role: 'line', nod: .25, pal: P(['Dove', '#d8cfc8', '#f6f0e8', '#fffdf8'], ['Teal', '#a9d6cc', '#5fb0a8', '#2f8088'], ['Blush', '#fdeee6', '#f7c6bd', '#ea9a94']) },
  { id: 'toadstool', name: 'Toadstools', build: toadstool, r: .28, up: .4, stand: 1, role: 'accent', pal: P(['Red', '#fff3df', '#e2533f', '#fff'], ['Brown', '#fff0da', '#b5784e', '#fff'], ['Sky', '#fdf6ea', '#84b4d6', '#fff']) },
  { id: 'bunny', name: 'China bunny', build: bunny, r: .36, table: 1, pal: P(['White', '#fffdf8', '#f8f2ea', '#f3a9b0'], ['Celadon', '#f6fbf3', '#b4d6c4', '#f3b9ab'], ['Cocoa', '#fbeedd', '#a97a5a', '#eba596'], ['Powder blue', '#f8fbff', '#b4cae6', '#f3b4bc']) },
  { id: 'candle', name: 'Candle', build: candle, r: .34, table: 1, lamp: 1, pal: P(['Oat', '#fff', '#ecdcc0', '#ffb35a'], ['Sage', '#fff', '#a9c09c', '#ffb35a'], ['Plum', '#fff', '#a5708c', '#ffb35a']) },
  { id: 'teacup', name: 'Cup of tea', build: teacup, r: .46, table: 1, pal: P(['Porcelain', '#fff', '#fdf6ec', '#e3a857'], ['Rose', '#fff', '#f4bfc2', '#fff4ec'], ['Teal', '#fff', '#74b3b2', '#fbe9c4']) },
  { id: 'pebbles', name: 'Balanced stones', build: pebbles, r: .34, table: 1, pal: P(['River', '#b3bcc2', '#efe4d3', '#d3c3cf'], ['Sunset', '#e3b49c', '#f7e0cb', '#d99a8f']) },
];
