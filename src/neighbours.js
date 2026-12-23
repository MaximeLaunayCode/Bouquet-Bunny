// The neighbours: smooth little toys who write, visit and buy.
// Bodies are soft unions of rounded shapes, turned into one surface when the game starts. x right, y up, z front.
import { TAU, lin, norm, sub, cross, clamp } from './math.js';
import { PAT } from './mesh.js';
import { kit } from './garden.js';

const { sin, cos, abs, min, max, hypot, sqrt, PI } = Math, UP = [0, 1, 0];
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ell = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = sqrt(a * a + b * b + d * d), e = a / r[0], g = b / r[1], h = d / r[2]; return k * (k - 1) / (sqrt(e * e + g * g + h * h) + 1e-9); };
const cap = (x, y, z, a, b, ra, rb, f = 1) => { const d = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * f], p = [x - a[0], y - a[1], (z - a[2]) * f], t = clamp((p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)); return hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t) - ra - (rb - ra) * t; };
const join = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };

// Naive surface nets: one vertex per crossed cell, then settled onto the exact surface.
function skin(f, lo, hi, h) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / h) + 1), [X, Y, Z] = n, at = (i, j, k) => (k * Y + j) * X + i, D = new Float32Array(X * Y * Z), id = new Int32Array(X * Y * Z).fill(-1), V = [], N = [], F = [];
  const B = 4, far = h * B * 1.5; // blocks far from the surface are filled without looking closer
  for (let K = 0; K < Z; K += B) for (let J = 0; J < Y; J += B) for (let Q = 0; Q < X; Q += B) {
    const m = f(lo[0] + (Q + 1.5) * h, lo[1] + (J + 1.5) * h, lo[2] + (K + 1.5) * h), skip = abs(m) > far;
    for (let k = K; k < min(Z, K + B); k++) for (let j = J; j < min(Y, J + B); j++) for (let i = Q; i < min(X, Q + B); i++) D[at(i, j, k)] = skip ? m : f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  }
  const g = (p, e = .003) => [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)].map(v => v / 2 / e);
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    const o = at(i, j, k), w = D[o] < 0; if (D[o + 1] < 0 === w && D[o + X] < 0 === w && D[o + X + 1] < 0 === w && D[o + X * Y] < 0 === w && D[o + X * Y + 1] < 0 === w && D[o + X * Y + X] < 0 === w && D[o + X * Y + X + 1] < 0 === w) continue;
    let s = 0, p = [0, 0, 0]; const c = q => [i + (q & 1), j + (q >> 1 & 1), k + (q >> 2)];
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) { const u = c(a), v = c(a | b), d = D[at(...u)], e = D[at(...v)]; if (d < 0 !== e < 0) { const t = d / (d - e); s++; for (let q = 0; q < 3; q++) p[q] += u[q] + (v[q] - u[q]) * t; } }
    p = p.map((v, q) => lo[q] + v / s * h); for (let r = 0; r < 2; r++) { const G = g(p), l = G[0] ** 2 + G[1] ** 2 + G[2] ** 2 + 1e-6, d = f(...p); p = p.map((v, q) => v - G[q] * d / l); } id[at(i, j, k)] = V.length; V.push(p); N.push(norm(g(p)));
  }
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const d = D[at(i, j, k)] < 0;
    if (d !== D[at(i + 1, j, k)] < 0) F.push([at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k)]); if (d !== D[at(i, j + 1, k)] < 0) F.push([at(i - 1, j, k - 1), at(i, j, k - 1), at(i, j, k), at(i - 1, j, k)]); if (d !== D[at(i, j, k + 1)] < 0) F.push([at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k)]); }
  return { V, N, F: F.map(q => q.map(c => id[c])) };
}

// o: a neighbour from folk.js (f fur, b belly and muzzle, s scarf, e kind of ear, n nose). cell: how fine the body is, smaller for close-ups.
// part: 'head' or 'body' alone, so that a head can turn; both without it. hold: arms reaching around a vase.
export const critter = (o, cell = .024, part = '', hold = false) => (m, r) => {
  const k = kit(m, r), { f, b, s, e, n = '#6a4030' } = o, z = PAT.paint, dark = '#4a2c24', C = c => lin(c).map(v => v ** (1 / 2.2));
  const hy = .935, hx = .385, hh = .335, hz = .335, long = e === 'long', round = e === 'round', point = e === 'point', top = hy + hh;
  const head = (x, y, w) => join(ell(x, y, w, [0, hy, 0], [hx, hh, hz]), ell(x, y, w, [.17, hy - .10, .08], [.19, .175, .21]), .16);
  const trunk = (x, y, w) => { const d = join(ell(x, y, w, [0, .27, 0], [.272, .245, .24]), ell(x, y, w, [0, .47, 0], [.20, .17, .17]), .16); return join(d, ell(x, y, w, [.135, .062, .10], [.115, .068, .155]), .045); };
  const body = (x, y, w) => { let d = trunk(x, y, w); d = hold ? join(d, join(cap(x, y, w, [.170, .470, .03], [.262, .375, .17], .048, .052), cap(x, y, w, [.262, .375, .17], [.240, .345, .325], .052, .062), .03), .028) : join(d, cap(x, y, w, [.185, .485, .02], [.300, .275, .10], .056, .082), .028); return long ? join(d, ell(x, y, w, [0, .21, -.255], [.11, .11, .10]), .03) : d; };
  // a long ear is one leaf shape, leaning outwards: its own axes are q (across) and l (along)
  const lean = .17, EC = [.185, top + .235], leaf = (x, y) => [(x - EC[0]) * cos(lean) - (y - EC[1]) * sin(lean), (x - EC[0]) * sin(lean) + (y - EC[1]) * cos(lean)];
  const ear = (x, y, w) => long ? (([q, l]) => ell(q * (1 + .22 * clamp(-l / .3)), l, w, [0, 0, -.02], [.094, .335, .058]))(leaf(x, y)) : round ? ell(x, y, w, [hx * .70, hy + hh * .80, -.01], [.128, .128, .078]) : cap(x, y, w, [hx * .52, hy + hh * .72, -.01], [hx * .70, hy + hh * 1.32, -.02], .125, .026, 1.8);
  const surf = (F, lo, hi, h, col) => { m.set({ pat: z, tr: 0, ro: 0, tint: 0 }); const q = skin(F, lo, hi, h), at = q.V.map((p, i) => { const v = m.vert(p, q.N[i], col(p, q.N[i]), 0, 0); m.U[v * 2] = (.90 + .10 * ss(0, 1.1, p[1])) / 1.5; return v; }); for (const [a, c, d, g] of q.F) { m.I.push(at[a], at[c], at[d], at[a], at[d], at[g]); } };
  const fur = C(f), pale = C(b), tip = o.tip && C(o.tip), blend = (a, c, t) => a.map((v, i) => v + (c[i] - v) * t);
  const blob = (p, h, c, d = UP, w = 26, q = 18, shine) => k.ball(p, ...h, c, d, w, q, z);
  m.at([0, 0, 0], UP, PI, 1, () => {
    if (part !== 'head') surf((x, y, w) => body(abs(x), y, w), [-.45, -.03, -.40], [.45, .70, hold ? .46 : .36], cell, p => blend(fur, pale, ss(1.08, .94, hypot(p[0] / .185, (p[1] - .30) / .215)) * ss(.02, .08, p[2])));
    if (part !== 'body') surf((x, y, w) => { const a = abs(x); return join(head(a, y, w), ear(a, y, w), .045); }, [-.52, .48, -.42], [.52, long ? top + .60 : top + .22, .44], cell, p => tip && point ? blend(fur, tip, ss(hy + hh * 1.12, hy + hh * 1.20, p[1])) : fur);
    const front = (x, y, F = head) => { let a = 0, c = .6; for (let i = 0; i < 13; i++) { const q = (a + c) / 2; F(abs(x), y, q) < 0 ? a = q : c = q; } return a; }, facing = (x, y, F = head) => { const h = .01, p = [x, y, front(x, y, F)]; return norm(cross(sub([x + h, y, front(x + h, y, F)], p), sub([x, y + h, front(x, y + h, F)], p))); };
    if (part !== 'body') {
      // face: a soft muzzle, a button nose, a small smile, simple shiny eyes and rosy cheeks
      const my = hy - .105, mz = front(0, my) - .035, mr = [.150, .103, .095]; blob([0, my, mz], mr, b, UP, 34, 24); const out = (x, y) => mz + mr[2] * sqrt(max(0, 1 - (x / mr[0]) ** 2 - ((y - my) / mr[1]) ** 2));
      blob([0, my + .050, out(0, my + .05) + .008], [.037, .026, .022], n, UP, 16, 12);
      const line = pts => { for (let i = 1; i < pts.length; i++) { const [p, q] = [pts[i - 1], pts[i]].map(([x, y]) => [x, y, out(x, y) + .001]); k.rod(p, q, .0058, dark, .0058, 7, 1, z); k.ball(q, .0058, .0058, .0058, dark, UP, 7, 5, z); } };
      line([[0, my + .03], [0, my - .004]]); for (const h of [-1, 1]) line([...Array(7)].map((_, i) => { const t = i / 6; return [h * t * .046, my - .004 - .020 * sin(t * PI * .80)]; }));
      for (const h of [-1, 1]) {
        const x = h * .158, y = hy + .012, g = 1, d = facing(x, y), w = front(x, y), ex = [.040 * g, .021, .052 * g]; blob([x, y, w], ex, dark, d, 22, 16);
        const right = norm(cross(UP, d)), u = cross(d, right), on = (a, c, l) => [0, 1, 2].map(i => [x, y, w][i] + right[i] * a * g + u[i] * c * g + d[i] * l); blob(on(-.011, .019, .0185), [.0125 * g, .004, .0135 * g], '#fff', d, 12, 8); blob(on(.013, -.018, .018), [.006 * g, .003, .006 * g], '#fff', d, 10, 6);
        const cx = h * .262, cy = hy - .092; blob([cx, cy, front(cx, cy)], [.058, .010, .040], '#f5a79c', facing(cx, cy), 22, 12);
        if (long) k.grid(16, 30, (p, v) => { const a = p * 2 - 1, l = -.185 + .43 * v, q = a * .050 * sin(PI * v) ** .7, X = EC[0] + q * cos(lean) + l * sin(lean), y = EC[1] - q * sin(lean) + l * cos(lean); return [[h * X, y, front(X, y, ear) + .004 - .007 * a * a], '#f6b9b2', .98]; }, z);
        if (round) { const c = [h * hx * .70, hy + hh * .80]; blob([c[0], c[1] + .004, .050], [.078, .078, .030], b, UP, 22, 16); }
        if (point) k.grid(14, 12, (p, v) => { const a = p * 2 - 1, y = hy + hh * .90 + v * hh * .36, X = hx * .565 + hx * .10 * v + a * .062 * (1 - v) ** .8, w = front(X, y, ear); return [[h * X, y, w + .004 - .006 * a * a], '#f6b9b2', .98]; }, z);
      }
    }
    if (part === 'head') return;
    if (point) k.grid(20, 28, (u, v) => { const a = u * TAU, R = (o.bush || .085) * 1.1 * sin(PI * (.10 + .88 * v)) ** .6; return [[.08 + .33 * sin(v * 1.9) + cos(a) * R, .15 + .50 * v * v + sin(a) * R * .7, -.24 - .16 * sin(v * 2.4) + sin(a) * R], v > .72 ? o.tip || b : f]; }, z);
    if (round) blob([0, .20, -.24], [.075, .075, .06], f, UP, 16, 12);
    // the plaid scarf: a plump roll, a knot and a tail that rests on the belly
    const Y = .585, cream = '#fff4de', plaid = (u, v, a, c) => { const p = sin(u * a) > .72, q = sin(v * c) > .80; return p && q ? '#fffdf6' : p || q ? cream : s; };
    k.grid(96, 20, (u, v) => { const a = u * TAU, t = v * TAU, fold = 1 + .06 * sin(a * 5 + sin(t) * 1.2), R = .212 + .064 * fold * cos(t); return [[sin(a) * R, Y + .070 * fold * sin(t) + .012 * cos(a + .6), cos(a) * R * .96], plaid(a, 0, 9, 1), .90 + .10 * sin(t)]; }, PAT.burlap);
    const kx = .105; k.ball([kx, Y - .012, .262], .050, .058, .040, s, norm([.35, .2, 1]), 20, 14, PAT.burlap);
    for (const [x0, len, sw, wd, tw] of [[kx + .012, .235, .030, .058, .10], [kx + .045, .165, .085, .050, .45]]) { const mid = t => [x0 + sw * t, Y - .035 - len * t], w = t => wd * (.72 + .34 * t), zz = (x, y) => max(.215, front(x, y, hold ? trunk : body)) + .022;
      k.grid(26, 26, (u, v) => { const a = u * TAU, [x, y] = mid(v), c = cos(a), X = x + Math.sign(c) * abs(c) ** .6 * w(v), l = sin(a) * .017; return [[X, y - tw * (X - x) * .5, zz(X, y) + l + .010 * sin((X - x) * 46) * v + (x0 > kx + .02 ? -.012 : .008)], abs(v - .80) < .055 || abs(v - .62) < .02 ? cream : s, .93 + .07 * sin(a)]; }, PAT.burlap);
      for (let i = 0; i < 7; i++) { const a = (i / 3 - 1) * .86, [x, y] = mid(1), X = x + a * w(1), q = [X, y + .006 - tw * (X - x) * .5, zz(X, y) + (x0 > kx + .02 ? -.012 : .008)]; k.rod(q, [q[0] + a * .008, q[1] - .040, q[2] - .004], .0075, i % 2 ? cream : s, .0055, 7, 1, PAT.burlap); }
    }
  });
  m.bakeAO(.45);
};
