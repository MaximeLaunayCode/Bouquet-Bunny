// The winter garden at the end of the street: a round glass house with one great urn in the middle, for the grand bouquet of the week.
import { shop, bulbs, pot, CREAM, LEAF, SOIL } from './sets.js';
import { PAT } from './mesh.js';
import { byId } from './library.js';
import { TAU, clamp, lerp, rng, norm, sub, len } from './math.js';
const { sin, cos, PI, abs, max, sqrt } = Math, UP = [0, 1, 0], cream = { c: CREAM, pat: PAT.board, v: .04 }, GOLD = '#edc065';
export const R = 2.62, FLOOR = .26, H = 4.45, RISE = 2.65, SIDES = 12, GAP = 3; // GAP: how many of its sides are open at the front, on each side of the middle
const at = (a, y, r = R) => [sin(a) * r, y, cos(a) * r], ang = i => (i + .5) / SIDES * TAU, dome = (a, t) => at(a, H + sin(t) * RISE, R * cos(t));
const closed = i => { const j = ((i % SIDES) + SIDES) % SIDES; return j >= GAP && j <= SIDES - GAP; }; // the side between post i-1 and post i
export const house = (m, r) => { const k = shop(m, r);
  // two round steps and a floor of tiles
  k.turned([0, 0, 0], [[.02, .13], [3.10, .13], [3.16, .10], [3.16, 0]].reverse(), '#ecd3b4', { n: 72, rows: 10, pat: PAT.plaster }); k.turned([0, .12, 0], [[.02, .13], [2.84, .13], [2.90, .10], [2.90, 0]].reverse(), '#fbeacb', { n: 72, rows: 10, pat: PAT.plaster });
  for (let q = 0; q < 4; q++) { const n = [12, 24, 24, 24][q], a0 = [.75, 1.2, 1.7, 2.2][q], a1 = a0 + .48; for (let i = 0; i < n; i++) k.grid(4, 2, (u, v) => { const a = (i + .02 + u * .96) / n * TAU, d = lerp(a0, a1, v); return [[sin(a) * d, FLOOR, cos(a) * d], (i + q) % 2 ? '#f6bfb6' : '#fff3df', 1]; }, PAT.plaster, .1); }
  // low walls with panels, the posts, and an arch in every window
  for (let i = 0; i < SIDES; i++) { const a = ang(i), p = at(a, 0), open = !closed(i) && !closed(i + 1); if (!open) { k.beam(at(a, FLOOR), at(a, H), .075, .075, cream); k.beam(at(a, FLOOR), at(a, FLOOR + .98), .12, .12, cream); k.ball(at(a, H - .22, R + .02), .13, .07, .13, CREAM, UP, 14, 8, PAT.paint, .1); }
    const b = ang(i + 1), A = at(a, 0), B = at(b, 0), mid = t => A.map((v, n) => lerp(v, B[n], t));
    if (closed(i + 1)) { const y = FLOOR + .48, D = norm(sub(B, A)), yaw = Math.atan2(D[0], D[2]), L = len(sub(B, A)); m.at([mid(.5)[0], y, mid(.5)[2]], UP, -yaw, 1, () => { k.box([0, 0, 0], [.05, .44, L / 2], { c: '#a9cfbd', pat: PAT.board, ax: 1, v: .04 }); for (const s of [-1, 1]) for (const z of [-1, 1]) k.box([s * .055, 0, z * L * .23], [.02, .30, L * .17], { c: '#bfdccd', pat: PAT.board, ax: 1, v: .03 }); k.box([0, .48, 0], [.13, .045, L / 2], { ...cream, ax: 2 }); k.box([0, -.42, 0], [.09, .06, L / 2], { ...cream, ax: 2 }); });
      k.beam([mid(.5)[0], FLOOR + .98, mid(.5)[2]], [mid(.5)[0], H - .15, mid(.5)[2]], .032, .032, cream); for (const h of [2.15]) k.beam([A[0], h, A[2]], [B[0], h, B[2]], .032, .032, cream);
      let q = null; for (let j = 0; j <= 14; j++) { const t = j / 14, e = mid(t); e[1] = H - .62 + .50 * sqrt(max(0, 1 - (2 * t - 1) ** 2)); if (q) k.rod(q, e, .036, CREAM, .036, 8, 1, PAT.paint); q = e; } }
    k.beam([A[0], H, A[2]], [B[0], H, B[2]], .13, .12, cream); k.beam([A[0], H + .13, A[2]].map((v, n) => n === 1 ? v : v * 1.04), [B[0], H + .13, B[2]].map((v, n) => n === 1 ? v : v * 1.04), .06, .07, cream);
    // the ribs of the dome and its two rings
    let q = null; for (let j = 0; j <= 12; j++) { const e = dome(a, j / 12 * PI * .485); if (q) k.rod(q, e, .055, CREAM, .055, 8, 1, PAT.paint); q = e; } for (const t of [.36, .78, 1.15]) k.rod(dome(a, t), dome(b, t), t > 1 ? .045 : .032, CREAM, t > 1 ? .045 : .032, 8, 1, PAT.paint);
    let z = null; for (let j = 0; j <= 10; j++) { const t = j / 10, w = lerp(a, b, t), e = dome(w, .10 + .26 * sqrt(max(0, 1 - (2 * t - 1) ** 2))); if (z) k.rod(z, e, .028, CREAM, .028, 6, 1, PAT.paint); z = e; } k.ball(at(a, H + .20, R * 1.05), .075, .10, .075, GOLD, UP, 12, 8, PAT.paint, .4); }
  k.turned([0, H + RISE - .05, 0], [[.34, 0], [.36, .08], [.22, .16], [.16, .30], [.24, .40], [.10, .52], [.02, .54]], CREAM, { n: 24, rows: 24 }); k.ball([0, H + RISE + .62, 0], .15, .15, .15, GOLD, UP, 16, 12, PAT.paint, .4); k.ball([0, H + RISE + .83, 0], .055, .13, .055, GOLD, UP, 12, 8, PAT.paint, .4);
};
// Ivy round the two front posts, up to the ring.
export const ivy = (m, r) => { const k = shop(m, r); for (const i of [GAP - 1, SIDES - GAP]) { const a = ang(i); let q = null; for (let j = 0; j <= 30; j++) { const t = j / 30, w = t * 11 + i, p = at(a, FLOOR + t * (H - .1 - FLOOR)); p[0] += sin(w) * .12; p[2] += cos(w) * .12; if (q) k.rod(q, p, .024, '#9a7452', .022, 6, 1, PAT.bark); q = p; for (let n = 0; n < 3; n++) { const b = r() * TAU; k.leaf(p, [sin(b), .2 - r() * .5, cos(b) * .6 + .5], .24 + r() * .12, .13, LEAF[(j + n) % 4], r() * .6, .2, .5, true); } } }
  for (let i = -GAP; i < GAP; i++) for (let j = 0; j < 7; j++) { const a = ang(i) + j / 7 * TAU / SIDES, p = at(a, H + .12, R * 1.06); for (let n = 0; n < 4; n++) k.leaf(p, [sin(a) + (r() - .5) * 1.4, -.7 + r() * 1.3, cos(a) + (r() - .5)], .25 + r() * .1, .12, LEAF[(j + n) % 4], r(), .2, .5, true); if (j % 2) for (let e = 0; e < 5; e++) { const b = e / 5 * TAU, P = at(a, H + .10 + (j % 3) * .06, R * 1.06 + .15); k.ball([P[0] + sin(b) * .065 * cos(a), P[1] + cos(b) * .065, P[2] - sin(b) * .065 * sin(a)], .062, .062, .03, ['#fff3e6', '#f7b8bb', '#fff3e6', '#f0919c'][(i + j + 8) % 4], [sin(a), .1, cos(a)], 9, 6, PAT.paint, .05); if (!e) k.ball(at(a, P[1], R * 1.06 + .18), .035, .035, .03, '#f8d98a', UP, 8, 6); } } };
export const lamps = (m, r) => { const k = shop(m, r); for (const i of [1, 4, 7, 10]) { const a = ang(i), b = ang(i + 6); if (i < 6) for (const [s, e] of [[a, 0], [b, 0]]) bulbs(k, at(s, H - .06, R - .1), [0, H + .95, 0], 1, 8, .34); } };
export const MOUTH = 1.72;
// The urn on its round step.
export const urn = (m, r) => { const k = shop(m, r), y = FLOOR; k.turned([0, y, 0], [[.98, 0], [1.0, .06], [.96, .14], [.88, .16], [.02, .16]], '#fffaf0', { n: 56, rows: 16, pat: PAT.plaster }); k.turned([0, y + .15, 0], [[.72, 0], [.74, .06], [.70, .12], [.02, .13]], '#f6bfb6', { n: 56, rows: 16, pat: PAT.plaster });
  const P = [[.50, .26], [.52, .32], [.44, .38], [.22, .48], [.17, .58], [.24, .68], [.52, .78], [.76, .98], [.84, 1.18], [.78, 1.32], [.74, 1.36], [.90, 1.44], [.93, 1.48], [.88, 1.51], [.74, 1.46], [.68, 1.30], [.02, 1.28]]; k.turned([0, y, 0], P, (t, a) => t > .72 && t < .80 ? GOLD : t > .15 && t < .25 ? GOLD : '#fff6ea', { n: 96, rows: 110, shine: .35 });
  // flutes round the bowl, and a garland
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; for (const [q, d] of [[0, 1], [1, 1], [2, 1], [3, 1]]) k.ball([sin(a) * [.50, .64, .75, .81][q], y + [.79, .88, .98, 1.08][q], cos(a) * [.50, .64, .75, .81][q]], .055 + q * .006, .075, .035, '#fbe3d6', [sin(a), .6 - q * .15, cos(a)], 8, 6, PAT.paint, .3); }
  for (let s = 0; s < 6; s++) for (let j = 0; j <= 9; j++) { const t = j / 9, a = (s + t) / 6 * TAU + .52, y1 = y + 1.31 - .26 * sin(t * PI), R1 = lerp(.80, .855, sin(t * PI)); for (let n = 0; n < 3; n++) k.leaf([sin(a) * R1, y1, cos(a) * R1], [sin(a) + (r() - .5), (r() - .5) * 1.6, cos(a) + (r() - .5)], .15, .07, LEAF[(j + n) % 4], r(), .2, .5, true); if (j % 3 === 0) k.ball([sin(a) * (R1 + .03), y1, cos(a) * (R1 + .03)], .07, .07, .06, j ? '#f7b8bb' : '#ec8c94', UP, 12, 8, PAT.paint, .1); }
  k.turned([0, y, 0], [[.72, 1.38], [.02, 1.40]], SOIL, { n: 30, rows: 4 }); };
// Keepsakes: small trees in pots. The neighbours leave one for every grand bouquet.
export const tree = id => (m, r) => { const k = shop(m, r), T = { lemon: ['#8fb255', '#7ba048'], camellia: ['#86a85a', '#6f9450'], snow: ['#7fa35e', '#688d50'], orange: ['#98b85a', '#7fa24a'] }[id]; pot(k, [0, 0, 0], .78, id === 'lemon' ? '#f0dcc0' : id === 'orange' ? '#a9c9d4' : id === 'snow' ? '#c3b6dc' : '#e9a59c'); k.turned([0, .5, 0], [[.40, .02], [.02, .05]], SOIL, { n: 24, rows: 4 });
  k.rod([0, .5, 0], [.03, 1.65, 0], .055, '#a87e58', .045, 10, 3, PAT.bark); const C = [0, 2.12, 0], B = .66; k.grid(40, 24, (u, v) => { const a = u * TAU, b = (v - .5) * PI, q = B * (.93 + .05 * sin(a * 5 + b * 4)); return [[C[0] + sin(a) * cos(b) * q, C[1] + sin(b) * q, C[2] + cos(a) * cos(b) * q], T[1], .72 + .28 * v]; }, PAT.paint, .02);
  for (let i = 0; i < 210; i++) { const y = 1 - 2 * (i + .5) / 210, a = i * 2.39996, s = sqrt(1 - y * y), d = [sin(a) * s, y, cos(a) * s]; k.leaf(d.map((v, n) => C[n] + v * B * .95), [d[0], d[1] * .6 - .25, d[2]], .26, .12, [T[0], '#a5c465', T[1], '#b5cf74'][i % 4], r(), .2, .5, true); }
  const blooms = id === 'camellia' || id === 'snow', N = blooms ? 22 : 15; for (let i = 0; i < N; i++) { const y = .78 - 1.45 * (i + .5) / N, a = i * 2.39996 + .4, s = sqrt(1 - y * y), d = [sin(a) * s, y, cos(a) * s], p = d.map((v, n) => C[n] + v * (B + .05)); if (blooms) m.at(p, d, i, .135, () => { for (let q = 0; q < 2; q++) for (let e = 0; e < 6; e++) { const b = (e + q * .5) / 6 * TAU; k.ball([sin(b) * (.66 - q * .3), .1 + q * .28, cos(b) * (.66 - q * .3)], .5 - q * .14, .22, .5 - q * .14, id === 'snow' ? '#fffaf2' : q ? '#ffd9d6' : '#f39aa4', UP, 9, 6, PAT.paint, .05); } k.ball([0, .46, 0], .24, .18, .24, '#f8d98a', UP, 8, 6); }); else k.ball(p, id === 'lemon' ? .085 : .095, id === 'lemon' ? .12 : .095, id === 'lemon' ? .085 : .095, id === 'lemon' ? '#ffdf6a' : '#f7a552', UP, 14, 10, PAT.paint, .25); } };
const spread = i => { let t = 0, f = .5; for (i++; i; i >>= 1, f /= 2) t += (i & 1) * f; return t; }; // halves, quarters, eighths: every new stem falls into the widest gap
const front = a => { const b = ((a + PI) % TAU) - PI; return Math.sign(b) * PI * (abs(b) / PI) ** 1.42; }; // more of them where they are seen
export const BOARD = [0, 1.20, 3.2]; // the sign before it opens
// How large a flower is in the urn: its head about as wide as every other.
const sizeIn = sp => sp.role === 'line' || sp.role === 'green' ? .84 : clamp(.355 / sp.r, .58, .86);
// The grand bouquet: every flower gets its place in a wide dome over the urn. keys: 'species:colour', in the order they were added. Returns [{id, o}, ...] with a stem for library.js.
export function grand(keys) {
  const spots = keys.map((key, i) => { const [id, c] = key.split(':'), sp = byId[id], rnd = rng(i * 17 + 3), up = 1 - spread(i) * 1.16, a = front(i * 2.39996 + .7), s = sqrt(max(0, 1 - up * up)), line = sp.role === 'line' || sp.role === 'green', size = sizeIn(sp); return { id, sp, c: +c, size, a, line, d: [sin(a) * s, up, cos(a) * s], r: line ? .13 : sp.r * size * .86, far: (line ? 1.10 : 1) * (.96 + rnd() * .08) }; });
  // Heads that would touch slide apart over the dome.
  const place = o => [o.d[0] * 1.46 * o.far, MOUTH + .36 + max(-.26, o.d[1]) * 1.70 * o.far, o.d[2] * 1.34 * o.far];
  for (let k = 0; k < 60; k++) for (let i = 0; i < spots.length; i++) for (let j = 0; j < i; j++) {
    const A = spots[i], B = spots[j], v = sub(place(A), place(B)), D = len(v) || .01, over = A.r + B.r - D; if (over <= 0) continue; const w = over / D * .16, m = A.line && !B.line ? 1.6 : B.line && !A.line ? .4 : 1;
    A.d = norm(A.d.map((x, n) => x + v[n] * w * m)); B.d = norm(B.d.map((x, n) => x - v[n] * w * (2 - m))); for (const o of [A, B]) if (o.d[1] < -.18) o.d = norm([o.d[0], -.18, o.d[2]]);
  }
  return spots.map((o, i) => {
    const { d, sp } = o, root = [d[0] * .30, MOUTH - .25, d[2] * .30], tip = place(o), f = norm([d[0], d[1] + .30 + (o.line ? .5 : 0), d[2] + .22]), L = len(sub(tip, root));
    return { id: o.id, o: { root, c1: [lerp(root[0], tip[0], .12), root[1] + L * .40, lerp(root[2], tip[2], .12)], c2: tip.map((v, j) => v - f[j] * L * .32), tip, axis: [1, 0, 0], len: L, twist: o.a, scale: o.size, seed: i * 3 + 1, nod: (sp.nod || 0) * .6, glow: .08, pal: (sp.pal[o.c] || sp.pal[0]).lin } };
  });
}
