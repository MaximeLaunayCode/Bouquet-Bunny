// Soft shapes: smooth unions of rounded forms, turned into one surface. Neighbours and the little extras are made of them.
import { norm, clamp, cross, sub } from './math.js';
import { PAT } from './mesh.js';

const { abs, min, max, hypot, sqrt, sin, PI } = Math, UP = [0, 1, 0];
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ell = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = sqrt(a * a + b * b + d * d), e = a / r[0], g = b / r[1], h = d / r[2]; return k * (k - 1) / (sqrt(e * e + g * g + h * h) + 1e-9); };
export const cap = (x, y, z, a, b, ra, rb, f = 1) => { const d = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * f], p = [x - a[0], y - a[1], (z - a[2]) * f], t = clamp((p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)); return hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t) - ra - (rb - ra) * t; };
export const join = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };

// Naive surface nets: one vertex per crossed cell, then settled onto the exact surface.
export function skin(f, lo, hi, h) {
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
// Add a soft shape to a mesh. col(p) is a colour or palette weights; tint: 1 for weights.
export function soft(m, F, lo, hi, h, col, { shine = 0, tint = 1 } = {}) {
  m.set({ pat: PAT.paint, tr: 0, ro: shine, tint }); const q = skin(F, lo, hi, h / m.q), y0 = lo[1], H = hi[1] - lo[1];
  const at = q.V.map((p, i) => { const v = m.vert(p, q.N[i], col(p), 0, 0); m.U[v * 2] = (.86 + .14 * ss(0, .8, (p[1] - y0) / H)) / 1.5; return v; }); for (const [a, c, d, g] of q.F) m.I.push(at[a], at[c], at[d], at[a], at[d], at[g]);
}
// Where a shape's front lies at x, y, and which way it faces there.
export const relief = (F, deep = .7) => {
  const front = (x, y) => { let a = 0, c = deep; for (let i = 0; i < 13; i++) { const q = (a + c) / 2; F(x, y, q) < 0 ? a = q : c = q; } return a; };
  return { front, facing: (x, y) => { const h = .01, p = [x, y, front(x, y)]; return norm(cross(sub([x + h, y, front(x + h, y)], p), sub([x, y + h, front(x, y + h)], p))); } };
};
// Two shiny eyes, rosy cheeks and a small smile on the front of a shape, in the neighbours' manner.
export function face(k, F, { x, y, s = 1, cx = x * 1.7, cy = y - .075 * s, my, mw = .036 * s, blush = '#f5a79c', deep }) {
  const { front, facing } = relief(F, deep), dark = '#4a2c24', z = PAT.paint;
  for (const h of [-1, 1]) {
    const X = h * x, d = facing(X, y), w = front(X, y), right = norm(cross(UP, d)), u = cross(d, right), on = (a, c, l) => [0, 1, 2].map(i => [X, y, w][i] + (right[i] * a + u[i] * c + d[i] * l) * s);
    k.ball([X, y, w], .034 * s, .018 * s, .043 * s, dark, d, 18, 12, z, .5); k.ball(on(-.010, .016, .0155), .0105 * s, .004 * s, .0115 * s, '#ffffff', d, 10, 6, z); if (blush) k.ball([h * cx, cy, front(h * cx, cy)], .046 * s, .008 * s, .031 * s, blush, facing(h * cx, cy), 18, 8, z);
  }
  if (my) { const at = i => { const t = i / 5 - 1, X = t * mw, Y = my - .016 * s * sin(PI * (1 - abs(t)) / 2) + .006 * s; return [X, Y, front(X, Y) + .002]; }; for (let i = 0; i < 10; i++) { k.rod(at(i), at(i + 1), .0056 * s, dark, .0056 * s, 6, 1, z); k.ball(at(i), .0056 * s, .0056 * s, .0056 * s, dark, UP, 6, 4, z); } }
}
