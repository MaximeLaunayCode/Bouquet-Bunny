// Carpentry and garden things for the places of the growing game. The greenhouse is in greenhouse.js, the flower house in house.js and furniture.js.
// The garden behind them is cut from the panes of the painted room, so every place shares one light.
import { kit, spline } from './garden.js';
import { PAT } from './mesh.js';
import { paintPapers } from './papers.js';
import { TAU, clamp, lerp, norm, sub, len } from './math.js';

const { sin, cos, PI, abs, max, min, sqrt } = Math, UP = [0, 1, 0];
export const SET_TEX = [1600, 2048], GARDEN_H = 950;

/* ---------- printed things: the garden outside, labels and signs ---------- */
const PANES = [[232, 2, 268, 186], [536, 2, 286, 186], [859, 2, 238, 186], [232, 224, 268, 276], [536, 224, 286, 276], [859, 224, 238, 276]];
export function paintSetTexture(room, logo) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); [c.width, c.height] = SET_TEX; x.fillStyle = '#e9e2a0'; x.fillRect(0, 0, 1600, GARDEN_H);
  const t = document.createElement('canvas'), y = t.getContext('2d'), F = 60; // panes, enlarged until they meet and blended at the seams
  PANES.forEach(([a, b, w, h], i) => {
    const col = i % 3, low = i > 2, W = 1600 / 3 + F * 2, H = (low ? 570 : 380) + F * 2; t.width = W; t.height = H; y.drawImage(room, a, b, w, h, 0, 0, W, H); y.globalCompositeOperation = 'destination-in';
    for (const [x0, y0, x1, y1] of [[0, 0, W, 0], [0, 0, 0, H]]) { const g = y.createLinearGradient(x0, y0, x1, y1), k = F * 2 / (x1 || y1); const first = x1 ? col === 0 : !low, last = x1 ? col === 2 : low; g.addColorStop(0, first ? '#000' : '#0000'); g.addColorStop(k, '#000'); g.addColorStop(1 - k, '#000'); g.addColorStop(1, last ? '#000' : '#0000'); y.fillStyle = g; y.fillRect(0, 0, W, H); }
    x.drawImage(t, col * 1600 / 3 - F, (low ? 380 : 0) - F);
  });
  const type = (s, px, X, Y, col, font = 'Fraunces') => { x.font = `600 ${px}px ${font},Georgia,serif`; x.fillStyle = col; x.textAlign = 'center'; x.fillText(s, X, Y); };
  const flower = (X, Y, s, c1, c2) => { x.fillStyle = c1; for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - PI / 2; x.beginPath(); x.ellipse(X + cos(a) * s * .62, Y + sin(a) * s * .62, s * .52, s * .42, a, 0, TAU); x.fill(); } x.fillStyle = c2; x.beginPath(); x.arc(X, Y, s * .34, 0, TAU); x.fill(); };
  const sprout = (X, Y, s, col) => { x.strokeStyle = x.fillStyle = col; x.lineWidth = s * .1; x.lineCap = 'round'; x.beginPath(); x.moveTo(X, Y + s * .7); x.quadraticCurveTo(X - s * .06, Y + s * .2, X, Y - s * .1); x.stroke(); for (const h of [-1, 1]) { x.beginPath(); x.moveTo(X, Y - s * .02); x.bezierCurveTo(X + h * s * .1, Y - s * .7, X + h * s * .7, Y - s * .75, X + h * s * .85, Y - s * .6); x.bezierCurveTo(X + h * s * .8, Y - s * .05, X + h * s * .3, Y + s * .1, X, Y - s * .02); x.fill(); } };
  // sack label (0,960) 400x400
  const label = (X, bg, edge, a, b, art) => { x.fillStyle = bg; x.fillRect(X, 960, 400, 400); x.strokeStyle = edge; x.lineWidth = 8; x.setLineDash([22, 14]); x.strokeRect(X + 22, 982, 356, 356); x.setLineDash([]); art(X + 200, 1100); type(a, 62, X + 200, 1250, edge); type(b, 32, X + 200, 1300, edge); };
  label(0, '#fff3dc', '#8a5a3c', 'Potting', 'soil for happy roots', (X, Y) => sprout(X, Y, 88, '#6f9150'));
  label(420, '#f3b9b6', '#7d3f45', 'Bloom mix', 'with a pinch of love', (X, Y) => flower(X, Y - 10, 82, '#fff4e4', '#f2b84e'));
  label(840, '#cfdcb4', '#4f6b3c', 'Compost', 'warm and crumbly', (X, Y) => sprout(X, Y, 88, '#4f6b3c'));
  paintPapers(x);
  // the sign (780,1380) 820x230
  x.fillStyle = '#fff3dc'; x.fillRect(780, 1380, 820, 230); x.strokeStyle = '#d9808a'; x.lineWidth = 7; x.strokeRect(800, 1400, 780, 190); x.drawImage(logo[0], 824, 1412, 178, 178 * logo[0].height / logo[0].width); x.drawImage(logo[1], 1012, 1456, 544, 544 * logo[1].height / logo[1].width);
  // chalkboard (780,1630) 330x410: today's flower is drawn on it later, see chalk()
  x.fillStyle = '#4d5a50'; x.fillRect(780, 1630, 330, 410); type('Fresh', 74, 945, 1722, '#fff6e2'); type('today', 74, 945, 1790, '#fff6e2'); flower(945, 1890, 58, '#f6b6b6', '#ffdb72'); x.strokeStyle = '#b9d29a'; x.lineWidth = 7; x.beginPath(); x.moveTo(945, 1940); x.lineTo(945, 2015); x.stroke(); x.fillStyle = '#b9d29a'; x.beginPath(); x.ellipse(975, 1985, 30, 13, -.5, 0, TAU); x.fill();
  // envelope (1130,1630) 300x200
  x.fillStyle = '#fff7e8'; x.fillRect(1130, 1630, 300, 200); x.strokeStyle = '#e2c7a8'; x.lineWidth = 6; x.beginPath(); x.moveTo(1130, 1632); x.lineTo(1280, 1750); x.lineTo(1430, 1632); x.stroke(); x.fillStyle = '#d95c73'; x.beginPath(); x.arc(1280, 1746, 24, 0, TAU); x.fill();
  return c;
}
// The flower of the day, pic, on the chalkboard by the door and on the slate of the flower cart: [[place on the sheet, picture], ...].
export function chalk(pic) {
  const slab = ([, , w, h], f) => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; x.fillStyle = '#4d5a50'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff6e2'; x.textAlign = 'center'; x.imageSmoothingQuality = 'high'; f(x); return c; }, type = (x, s, px, X, Y) => { x.font = `600 ${px}px Fraunces,Georgia,serif`; x.fillText(s, X, Y); };
  return [[CHALK, slab(CHALK, x => { type(x, 'Today', 78, 165, 96); x.drawImage(pic, 45, 116, 240, 240); type(x, 'sells double', 44, 165, 388); })], [SLATE, slab(SLATE, x => { x.drawImage(pic, 0, 14, 172, 172); type(x, '×2', 92, 206, 132); })]];
}

/* ---------- carpentry ---------- */
export function shop(m, r) {
  const k = kit(m, r), wood = (c, ax, seed = r()) => ({ pat: PAT.board, ax, c, seed, v: .10 });
  // A box with rounded edges. mat: {c, pat, ax: 0 x, 1 y, 2 z grain, shine, v: brightness variation}
  k.box = (p, h, mat, o = {}) => {
    const b = min(o.b ?? .035, ...h.map(v => v * .95)), br = (mat.br ?? 1) * (1 - (mat.v || 0) * r()), seed = mat.seed ?? r(), I = h.map(v => v - b); m.set({ pat: mat.pat ?? PAT.paint, tr: [0, .5, 1][mat.ax || 0], ro: mat.shine ?? .04, tint: 0 });
    const c = typeof mat.c === 'string' ? hexc(mat.c) : mat.c, go = () => { for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const u = (a + 1) % 3, v = (a + 2) % 3, S = [-1, -.9999, .9999, 1], at = m.P.length / 3;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const q = [0, 0, 0]; q[a] = s * h[a]; q[u] = i === 0 ? -h[u] : i === 1 ? -I[u] : i === 2 ? I[u] : h[u]; q[v] = j === 0 ? -h[v] : j === 1 ? -I[v] : j === 2 ? I[v] : h[v]; const n0 = q.map((x, n) => clamp(x, -I[n], I[n])), n = norm(sub(q, n0)); m.vert(n0.map((x, z) => x + n[z] * b), n, c, br / 1.5, seed); }
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const q = at + j * 4 + i; s > 0 ? m.I.push(q, q + 1, q + 4, q + 1, q + 5, q + 4) : m.I.push(q, q + 4, q + 1, q + 1, q + 4, q + 5); } } };
    m.at(p, o.dir || UP, o.roll || 0, 1, go);
  };
  // A beam between two points.
  k.beam = (a, b, w, d, mat, roll = 0) => { const D = sub(b, a), L = len(D); k.box(a.map((v, i) => (v + b[i]) / 2), [w, L / 2, d], { ...mat, ax: abs(D[0]) > max(abs(D[1]), abs(D[2])) ? 0 : abs(D[1]) > abs(D[2]) ? 1 : 2 }, { dir: D, roll }); };
  k.turned = (p, prof, c, o = {}) => { const path = spline(prof); k.grid(o.n || 40, o.rows || prof.length * 4, (u, t) => { const [R, y] = path(t), a = u * TAU; return [[p[0] + sin(a) * max(.001, R), p[1] + y, p[2] + cos(a) * max(.001, R)], typeof c === 'function' ? c(t, a) : c, .84 + .16 * min(1, y * 2)]; }, o.pat ?? PAT.paint, o.shine ?? .1); };
  // A flat picture from the printed sheet: px = [x, y, w, h]. f(u, v) places it.
  k.print = (px, f, nu = 2, nv = 2, lit = 0) => { m.set({ pat: PAT.print, tr: lit, ro: .02, tint: 0 }); m.grid(nu, nv, f, [1, 1, 1], true); const n = (nu + 1) * (nv + 1), s = m.P.length / 3 - n; for (let i = s; i < s + n; i++) { m.U[i * 2] = (px[0] + px[2] * m.U[i * 2]) / SET_TEX[0]; m.U[i * 2 + 1] = (px[1] + px[3] * (1 - m.U[i * 2 + 1])) / SET_TEX[1]; } };
  k.wood = wood; k.m = m; return k;
}
const hexc = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => v / 255); };
export const HONEY = '#dca061', AMBER = '#c98a4e', CREAM = '#fff4dc', CLAY = '#dd8456', SOIL = '#744b35', LEAF = ['#c9dc62', '#b0cd58', '#dfe67c', '#9cc05a'];

/* A sack of soil: a plump pillow with a tied or open top. */
export function sack(k, m, p, s, turn, o) {
  const { c, label, open, fat = 1 } = o; m.at(p, UP, turn + PI, s, () => {
    const W = .62 * fat, D = .36, H = 1.24, shape = (u, v) => { const a = u * TAU, ca = cos(a), sa = sin(a), e = .62, t = v, belly = min(1, sqrt(t * 9 + .02)) * (1 - .10 * t * t), pinch = open ? 1 : 1 - .30 * max(0, (t - .80) / .20) ** 1.5, flat = open ? 1 : 1 - .86 * max(0, (t - .62) / .38) ** 1.3;
      const crease = .018 * sin(a * 9 + t * 5) * (t > .7 ? (t - .7) * 4 : .4) + .02 * sin(a * 3 + t * 8); return [(Math.sign(sa) * abs(sa) ** e * W * pinch + crease) * belly, t * H + .02 * sin(a * 5) * t, (Math.sign(ca) * abs(ca) ** e * D * flat + crease) * belly]; };
    k.grid(56, 26, (u, v) => [shape(u, v), c, .80 + .20 * min(1, v * 2.4) - .05 * abs(sin(u * TAU * 4 + v * 4)) * (v > .75 ? 1 : .2)], PAT.burlap, .02);
    if (open) { k.grid(40, 6, (u, v) => { const q = shape(u, .97), z = v; return [[q[0] * (1 - z) * .94, q[1] - .03 + .10 * z * (2 - z) + .02 * sin(u * 40) * z * (1 - z), q[2] * (1 - z) * .94], SOIL, .86 + .14 * sin(u * 70 + z * 30)]; }); k.grid(56, 8, (u, v) => { const q = shape(u, 1), a = v * PI * 1.1, out = .05 * sin(a) + .015; return [[q[0] * (1 + out), q[1] - .09 + .10 * cos(a), q[2] * (1 + out * 1.5)], c, .95]; }, PAT.burlap, .02); }
    else k.grid(40, 4, (u, v) => { const q = shape(u, 1), t = v; return [[q[0] * (1 + .10 * t), q[1] + .10 * t, q[2] * (1 + t * .4) + .012 * sin(u * 50) * t], c, .98 - .08 * abs(sin(u * 30))]; }, PAT.burlap, .02);
    if (label >= 0) k.print([label, 960, 400, 400], (u, v) => { const x = (u - .5) * .74, y = .24 + v * .74, a = Math.asin(min(.98, abs(x / W) ** 1.61)), z = cos(a) ** .62 * D * (open ? 1 : 1 - .86 * max(0, (y / H - .62) / .38) ** 1.3) * (1 - .10 * (y / H) ** 2); return [x, y, z + .034]; }, 14, 14);
  });
}
export const pot = (k, p, s, c = CLAY, turnDown) => { const y = turnDown ? h => .82 * s - h * s : h => h * s, P = [[.02, 0], [.36, 0], [.40, .05], [.50, .40], [.555, .60], [.63, .61], [.65, .68], [.645, .80], [.60, .82], [.575, .78], [.53, .30], [.02, .28]]; k.turned(p, P.map(([r, h]) => [r * s, y(h)]), c, { n: 36, rows: 40 }); };
/* Foliage spilling from a point: heart leaves on hanging runners. */
export function trail(k, r, p, n, L, spread, size = .30) {
  for (let i = 0; i < n; i++) { let q = [...p], a = (i + r() * .6) / n * TAU, d = [sin(a) * spread, .34, cos(a) * spread]; const steps = Math.round(L * (.55 + r() * .6) / .19), c = LEAF[i % 4]; for (let j = 0; j < steps; j++) { const e = q.map((v, z) => v + d[z] * .19); k.rod(q, e, .013, '#7a8f45', .011, 4); d = [d[0] * .84 + (r() - .5) * .12, max(-1, d[1] - .27), d[2] * .84 + (r() - .5) * .10]; const h = j % 2 ? 1 : -1; k.leaf(e, [h * (.6 + r() * .4), -.55 - r() * .4, .55 + r() * .5], size * (.75 + r() * .5), size * .40, LEAF[(i + j) % 4], r() * .8, .2, .55, true); q = e; } }
}

/* ---------- garden things ---------- */
export function can(k, m, p, s, turn, c = '#9cc4b4') { m.at(p, UP, turn + PI, s, () => {
  k.turned([0, 0, 0], [[.02, 0], [.50, 0], [.53, .04], [.51, .30], [.47, .72], [.45, .80], [.40, .80], [.38, .5], [.02, .5]], (t, a) => c, { shine: .5, n: 44 }); for (const y of [.12, .66]) k.grid(44, 6, (u, v) => { const R = .505 - y * .055 + .018 * cos(v * TAU); return [[sin(u * TAU) * R, y + .022 * sin(v * TAU), cos(u * TAU) * R], '#fff0d6', 1]; }, PAT.paint, .5);
  k.rod([.42, .22, 0], [1.16, .98, 0], .085, c, .055, 16, 3, PAT.paint); k.grid(24, 10, (u, v) => { const a = u * TAU, R = v < .8 ? .055 + .13 * v : .16 * (1 - v) * 5; const d = norm([.7, .72, 0]), q = [-d[1], d[0], 0]; return [[1.10 + d[0] * min(v, .8) * .18 + q[0] * cos(a) * R, .92 + d[1] * min(v, .8) * .18 + q[1] * cos(a) * R, sin(a) * R], '#fff0d6', 1]; }, PAT.paint, .4);
  for (const f of [t => [-.44 - .34 * sin(t * PI), .18 + .50 * t, 0], t => [-.34 + .68 * t, .80 + .42 * sin(t * PI), 0]]) k.grid(10, 18, (u, v) => { const q = f(v), a = u * TAU; return [[q[0] + cos(a) * .035, q[1] + cos(a) * .02, sin(a) * .05], c, 1]; }, PAT.paint, .4);
}); }
// Asleep on a cushion, most of the day.
export function cat(k, m, p, s, turn) { m.at(p, UP, turn + PI, s, () => {
  const F = '#f0a860', S = '#d98a48', L = '#fff1da', z = PAT.paint; k.grid(40, 16, (u, v) => { const a = u * TAU, b = (v - .5) * PI, e = 1 + .05 * cos(a * 4), R = .92 * cos(b) ** .5 * e; return [[sin(a) * R, .15 + .14 * sin(b), cos(a) * R * .74], '#e58f97', .84 + .16 * v]; }, PAT.burlap);
  const fur = (p, h, dir = UP, st = 0) => k.grid(36, 22, (u, v) => { const a = u * TAU, b = (v - .5) * PI, x = cos(b) * sin(a), y = sin(b), w = cos(b) * cos(a); return [[p[0] + x * h[0], p[1] + y * h[1], p[2] + w * h[2]], st && y > .1 && sin((st > 1 ? x : a) * 13) > .45 ? S : F, .80 + .20 * v]; }, z);
  fur([-.12, .47, -.06], [.62, .34, .44], UP, 2); fur([-.44, .42, .12], [.32, .27, .34], UP); // back and haunch
  const hx = .36, hy = .50, hz = .34; fur([hx, hy, hz], [.30, .255, .25], UP, 0); k.ball([hx, hy - .075, hz + .19], .125, .085, .085, L, UP, 14, 10); k.ball([hx, hy - .03, hz + .268], .027, .019, .018, '#d9707a', UP, 8, 6);
  for (const h of [-1, 1]) { const x = hx + h * .165; k.grid(18, 8, (u, v) => { const a = u * TAU, R = .105 * (1 - v) ** .8; return [[x + sin(a) * R + h * .035 * v, hy + .16 + v * .21, hz + .03 + cos(a) * R * .55], F, .92 + .08 * v]; }, z); k.grid(8, 5, (u, v) => { const R = .055 * (1 - v); return [[x + (u - .5) * 2 * R + h * .03 * v, hy + .19 + v * .13, hz + .098 - v * .045], '#f2b3a6']; }, z);
    k.grid(14, 5, (u, v) => { const t = u * PI, e = (v - .5) * .02; return [[hx + h * .125 - cos(t) * .055, hy + .035 - .032 * sin(t) + e, hz + .243 - abs(h * .125 - cos(t) * .055) * .22], '#6a4030', 1]; }, z); k.ball([hx + h * .185, hy - .035, hz + .19], .04, .025, .018, '#f3a08c', UP, 8, 6); }
  for (const h of [-1, 1]) k.ball([hx - .02 + h * .13, .30, hz + .16], .105, .065, .13, L, UP, 12, 8); // paws
  k.grid(16, 28, (u, v) => { const a = -2.2 + v * 2.35, R = .105 * (1 - .25 * v) * sqrt(max(0, min(1, (1 - v) * 9))), b = u * TAU, d = .66 + cos(b) * R; return [[sin(a) * d * 1.05 - .12, .31 + sin(b) * R, cos(a) * d * .74 + .02], v > .84 ? L : sin(v * 34) > .5 ? S : F, .88 + .12 * sin(b)]; }, z);
}); }
// A string of warm little lamps.
export function bulbs(k, a, b, spans, per, sag) { for (let i = 0; i < spans; i++) { let q = null; for (let j = 0; j <= per; j++) { const t = (i + j / per) / spans, f = j / per, p = a.map((v, n) => lerp(v, b[n], t)); p[1] -= sag * 4 * f * (1 - f); if (q) k.rod(q, p, .014, '#7a5a42', .014, 5); if (j < per) { k.rod([p[0], p[1] - .10, p[2]], p, .032, '#8a6448', .026, 8); k.ball([p[0], p[1] - .18, p[2]], .068, .088, .068, '#ffcf7a', UP, 10, 8, PAT.glow); } q = p; } } }
export function trowel(k, m, p) { m.at(p, UP, .5, 1, () => { k.rod([-.42, .03, 0], [-.05, .03, 0], .045, '#e08a8a', .036, 10, 4); k.rod([-.06, .03, 0], [.08, .02, 0], .016, '#a9b8b2', .016, 6); k.grid(8, 8, (u, v) => { const x = (u - .5) * 2; return [[.06 + v * .42, .01 + .04 * x * x, x * .10 * sqrt(max(0, 1 - v ** 3)) * min(1, .5 + v * 3)], '#b7c6bf', 1]; }, PAT.paint, .6); }); }
export function bucket(k, p, s) { k.turned(p, [[.02, 0], [.62, 0], [.66, .1], [.76, 1.1], [.78, 1.2], [.74, 1.2], [.68, .4], [.02, .4]].map(q => q.map(v => v * s)), '#a9c6c6', { shine: .4 }); }

/* ---------- before the shop ---------- */
export const DISPLAY = .42; // the size of a displayed bouquet
export const SIGN = [780, 1380, 820, 230], CHALK = [780, 1630, 330, 410], LETTER = [1130, 1630, 300, 200], SLATE = [1130, 1840, 280, 200];
const flat = (x0, x1, y0, y1, z) => (u, v) => [lerp(x0, x1, u), lerp(y0, y1, v), typeof z === 'function' ? z(v) : z];
export function mailbox(k, p, s) { k.m.at(p, UP, PI, s, () => {
  k.box([0, .55, 0], [.075, .55, .075], k.wood(HONEY, 1)); k.box([0, .06, 0], [.2, .06, .2], k.wood(AMBER, 0)); const C = '#e27a86', H = '#f7ddc4', arch = (a, R) => a < 1 ? [-R, -.28 + a * .28] : a > 2 ? [R, (3 - a) * .28 - .28] : [-R * cos((a - 1) * PI), R * sin((a - 1) * PI)];
  const y0 = 1.40; k.grid(40, 6, (u, v) => { const [x, y] = arch(u * 3, .30); return [[x, y0 + y, (v - .5) * .95], C, .92 + .08 * v]; }, PAT.paint, .5); k.box([0, y0 - .29, 0], [.31, .03, .49], { c: '#c9626f', shine: .4 });
  for (const [z, c, o] of [[.475, '#ee99a0', 1], [-.475, C, 1]]) k.grid(40, 5, (u, v) => { const [x, y] = arch(u * 3, .30); return [[x * v, y0 + (y + .14) * v - .14, z + .03 * (1 - v * v) * Math.sign(z)], c, 1]; }, PAT.paint, .5);
  k.grid(44, 6, (u, v) => { const [x, y] = arch(u * 3, .315 + .018 * cos(v * TAU)); return [[x, y0 + y, .46 + .025 * sin(v * TAU)], H, 1]; }, PAT.paint, .4); k.ball([0, y0 + .12, .535], .04, .04, .04, '#e8b95a', UP, 10, 8);
  k.box([.335, y0 + .22, .1], [.018, .22, .03], { c: '#e8b95a' }, { b: .01 }); k.box([.34, y0 + .40, .2], [.018, .075, .11], { c: '#e8b95a' }, { b: .015 });
  k.print(LETTER, (u, v) => [-.26 + u * .44, y0 + .22 + v * .30 + u * .06, .18 - v * .1]); k.print(LETTER, (u, v) => [-.10 + u * .40, y0 + .20 + v * .28 - u * .05, .05 - v * .1]);
}); }
export function board(k, p, s) { k.m.at(p, UP, PI + .28, s, () => { for (const h of [1, -1]) { k.m.at([0, 0, h * .30], [0, 1, -h * .22], h > 0 ? PI : 0, 1, () => { for (const x of [-.44, .44]) k.box([x, .68, 0], [.045, .68, .035], k.wood(HONEY, 1)); for (const y of [.16, 1.3]) k.box([0, y, 0], [.46, .05, .035], k.wood(HONEY, 0)); k.box([0, .73, 0], [.40, .54, .015], { c: '#4d5a50' }); if (h > 0) k.print(CHALK, flat(-.40, .40, .22, 1.24, .02)); }); } }); }
export function wreath(k, r, p, R) { for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, q = [p[0] + sin(a) * R, p[1] + cos(a) * R, p[2]]; k.leaf(q, [sin(a) * .5 + cos(a), cos(a) * .5 - sin(a), .3 + r() * .5], .24 + r() * .1, .09, LEAF[i % 4], r() * 3, .2, .6, true); } for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .3, q = [p[0] + sin(a) * R, p[1] + cos(a) * R, p[2] + .12], c = ['#f2a0a8', '#fff2dc', '#f7c65e'][i % 3]; for (let j = 0; j < 5; j++) { const b = j / 5 * TAU; k.ball([q[0] + sin(b) * .065, q[1] + cos(b) * .065, q[2]], .055, .055, .025, c, UP, 8, 5); } k.ball([q[0], q[1], q[2] + .03], .035, .035, .025, i % 3 === 2 ? '#a8663a' : '#ffcf5a', UP, 8, 5); } }

// The coins a buyer leaves on the shelf.
export function coins(m, r) { const k = shop(m, r); [[-.16, 0, 3], [.17, .06, 2], [.0, .24, 1]].forEach(([x, z, n]) => { for (let i = 0; i < n; i++) k.turned([x + (r() - .5) * .04, .01 + i * .055, z + (r() - .5) * .04], [[.01, 0], [.15, 0], [.165, .012], [.165, .04], [.15, .052], [.125, .052], [.118, .044], [.01, .044]], i % 2 ? '#f6c04c' : '#ffd066', { shine: .7 }); }); }
