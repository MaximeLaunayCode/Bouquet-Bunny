// The places of the growing game, built plank by plank: a greenhouse to grow in.
// The garden behind them is cut from the panes of the painted room, so every place shares one light.
import { kit, spline, vec } from './garden.js';
import { PAT } from './mesh.js';
import { TAU, clamp, lerp, norm, sub, len } from './math.js';

const { sin, cos, PI, abs, max, min, sqrt } = Math, UP = [0, 1, 0];
export const SET_TEX = [1600, 1600], GARDEN_H = 950;

/* ---------- printed things: the garden outside, labels and signs ---------- */
const PANES = [[232, 2, 268, 186], [536, 2, 286, 186], [859, 2, 238, 186], [232, 224, 268, 276], [536, 224, 286, 276], [859, 224, 238, 276]];
export function paintSetTexture(room) {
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
  return c;
}

/* ---------- carpentry ---------- */
function shop(m, r) {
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
  k.print = (px, f, nu = 2, nv = 2) => { m.set({ pat: PAT.print, tr: 0, ro: .02, tint: 0 }); m.grid(nu, nv, f, [1, 1, 1], true); const n = (nu + 1) * (nv + 1), s = m.P.length / 3 - n; for (let i = s; i < s + n; i++) { m.U[i * 2] = (px[0] + px[2] * m.U[i * 2]) / SET_TEX[0]; m.U[i * 2 + 1] = (px[1] + px[3] * (1 - m.U[i * 2 + 1])) / SET_TEX[1]; } };
  k.wood = wood; return k;
}
const hexc = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => v / 255); };
const HONEY = '#dca061', AMBER = '#c98a4e', CREAM = '#fff4dc', CLAY = '#dd8456', SOIL = '#744b35', LEAF = ['#c9dc62', '#b0cd58', '#dfe67c', '#9cc05a'];

/* A sack of soil: a plump pillow with a tied or open top. */
function sack(k, m, p, s, turn, o) {
  const { c, label, open, fat = 1 } = o; m.at(p, UP, turn + PI, s, () => {
    const W = .62 * fat, D = .36, H = 1.24, shape = (u, v) => { const a = u * TAU, ca = cos(a), sa = sin(a), e = .62, t = v, belly = min(1, sqrt(t * 9 + .02)) * (1 - .10 * t * t), pinch = open ? 1 : 1 - .30 * max(0, (t - .80) / .20) ** 1.5, flat = open ? 1 : 1 - .86 * max(0, (t - .62) / .38) ** 1.3;
      const crease = .018 * sin(a * 9 + t * 5) * (t > .7 ? (t - .7) * 4 : .4) + .02 * sin(a * 3 + t * 8); return [(Math.sign(sa) * abs(sa) ** e * W * pinch + crease) * belly, t * H + .02 * sin(a * 5) * t, (Math.sign(ca) * abs(ca) ** e * D * flat + crease) * belly]; };
    k.grid(56, 26, (u, v) => [shape(u, v), c, .80 + .20 * min(1, v * 2.4) - .05 * abs(sin(u * TAU * 4 + v * 4)) * (v > .75 ? 1 : .2)], PAT.burlap, .02);
    if (open) { k.grid(40, 6, (u, v) => { const q = shape(u, .97), z = v; return [[q[0] * (1 - z) * .94, q[1] - .03 + .10 * z * (2 - z) + .02 * sin(u * 40) * z * (1 - z), q[2] * (1 - z) * .94], SOIL, .86 + .14 * sin(u * 70 + z * 30)]; }); k.grid(56, 8, (u, v) => { const q = shape(u, 1), a = v * PI * 1.1, out = .05 * sin(a) + .015; return [[q[0] * (1 + out), q[1] - .09 + .10 * cos(a), q[2] * (1 + out * 1.5)], c, .95]; }, PAT.burlap, .02); }
    else k.grid(40, 4, (u, v) => { const q = shape(u, 1), t = v; return [[q[0] * (1 + .10 * t), q[1] + .10 * t, q[2] * (1 + t * .4) + .012 * sin(u * 50) * t], c, .98 - .08 * abs(sin(u * 30))]; }, PAT.burlap, .02);
    if (label >= 0) k.print([label, 960, 400, 400], (u, v) => { const x = (u - .5) * .74, y = .24 + v * .74, a = Math.asin(min(.98, abs(x / W) ** 1.61)), z = cos(a) ** .62 * D * (open ? 1 : 1 - .86 * max(0, (y / H - .62) / .38) ** 1.3) * (1 - .10 * (y / H) ** 2); return [x, y, z + .034]; }, 14, 14);
  });
}
const pot = (k, p, s, c = CLAY, turnDown) => { const y = turnDown ? h => .82 * s - h * s : h => h * s, P = [[.02, 0], [.36, 0], [.40, .05], [.50, .40], [.555, .60], [.63, .61], [.65, .68], [.645, .80], [.60, .82], [.575, .78], [.53, .30], [.02, .28]]; k.turned(p, P.map(([r, h]) => [r * s, y(h)]), c, { n: 36, rows: 40 }); };
/* Foliage spilling from a point: heart leaves on hanging runners. */
function trail(k, r, p, n, L, spread, size = .30) {
  for (let i = 0; i < n; i++) { let q = [...p], a = (i + r() * .6) / n * TAU, d = [sin(a) * spread, .34, cos(a) * spread]; const steps = Math.round(L * (.55 + r() * .6) / .19), c = LEAF[i % 4]; for (let j = 0; j < steps; j++) { const e = q.map((v, z) => v + d[z] * .19); k.rod(q, e, .013, '#7a8f45', .011, 4); d = [d[0] * .84 + (r() - .5) * .12, max(-1, d[1] - .27), d[2] * .84 + (r() - .5) * .10]; const h = j % 2 ? 1 : -1; k.leaf(e, [h * (.6 + r() * .4), -.55 - r() * .4, .55 + r() * .5], size * (.75 + r() * .5), size * .40, LEAF[(i + j) % 4], r() * .8, .2, .55, true); q = e; } }
}

/* ---------- the greenhouse ---------- */
export const TIERS = [[1.34, 1.05], [3.52, 0], [5.70, -1.05]], PITCH = 1.78; // height and depth of each shelf, and the room between two pots
export const potSpot = i => { const [y, z] = TIERS[Math.floor(i / 3)]; return [(i % 3 - 1) * PITCH, y, z]; };
export function greenhouse(m, r) {
  const k = shop(m, r), W = k.wood, BACK = -2.7, paint = { c: CREAM, pat: PAT.board, v: .05 }, X = 8.6, EAVE = 8.7;
  // floor of old bricks, and a low wall
  k.grid(2, 2, (u, v) => [[(u - .5) * 34, 0, -3 + v * 17], '#eeb48c', 1.0], PAT.bricks, .03);
  for (let x = -X; x < X; x += .5) k.box([x + .25, .62, BACK], [.24, .62, .07], { ...paint, c: '#f3dcbc', ax: 1 });
  k.box([0, 1.30, BACK + .12], [X, .07, .26], { ...paint, ax: 0 }); k.box([0, .09, BACK + .1], [X, .09, .08], { ...paint, ax: 0 });
  // glazing bars
  for (let i = -5; i <= 5; i++) { const x = i * 1.72; k.box([x, 5.1, BACK], [i % 5 ? .08 : .13, 3.75, .09], { ...paint, ax: 1 }); k.beam([x, EAVE, BACK], [x, EAVE + 3.4, BACK + 5.2], .07, .09, paint); }
  for (const [y, h] of [[4.1, .07], [6.6, .07], [EAVE, .15]]) k.box([0, y, BACK], [X, h, .09], { ...paint, ax: 0 }); for (let j = 1; j < 3; j++) k.box([0, EAVE + 1.13 * j, BACK + 1.73 * j], [X, .04, .05], { ...paint, ax: 0 });
  for (const s of [-1, 1]) { for (let z = 0; z < 20; z++) k.box([s * X, .62, BACK + .3 + z * .5], [.07, .62, .24], { ...paint, c: '#f3dcbc', ax: 1 }); k.box([s * X, 1.3, 2.2], [.2, .07, 5], { ...paint, ax: 2 }); for (let z = 0; z < 7; z++) k.box([s * X, 5, BACK + z * 1.6], [.08, 3.75, .06], { ...paint, ax: 1 }); for (const y of [4.1, 6.6, EAVE]) k.box([s * X, y, 2.2], [.08, .07, 5], { ...paint, ax: 2 }); }
  // the shelves: three steps, slatted
  const half = PITCH * 1.5 + .16; TIERS.forEach(([y, z]) => {
    for (let j = 0; j < 4; j++) k.box([0, y - .06, z - .55 + j * .365], [half + .1, .055, .165], { ...W(HONEY, 0) }, { b: .03 });
    k.box([0, y - .19, z + .70], [half + .13, .15, .045], W('#e3aa6c', 0), { b: .03 }); k.box([0, y - .20, z - .66], [half, .08, .04], W(AMBER, 0));
    for (const s of [-1, 1]) { k.box([s * (half + .02), y - .20, z], [.045, .09, .68], W(AMBER, 2)); k.beam([s * half, y - .30, z + .52], [s * half, y - .95, z - .5], .05, .045, W(AMBER, 1)); }
  });
  for (const s of [-1, 1]) { const x = s * (half + .03); k.beam([x, 0, 1.62], [x, TIERS[2][0] + .02, -.42], .075, .07, W(HONEY, 1)); for (const [y, z] of TIERS) k.box([x, y / 2 - .06, z - .62], [.07, y / 2 - .06, .07], W('#d2955a', 1)); }
  // before the shelves: sacks, watering can, spare pots
  sack(k, m, [-2.02, 0, 2.28], 1.0, .20, { c: '#e3bd86', label: 0, open: true }); sack(k, m, [-.86, 0, 2.02], .86, -.10, { c: '#eaa9a4', label: 420 });
  can(k, m, [2.16, 0, 2.35], .78, 3.95); for (let i = 0; i < 4; i++) pot(k, [1.12 + .01 * i, .16 * i, 1.72], .38, i % 2 ? '#e29468' : CLAY); pot(k, [1.12, 0, 2.45], .28, '#f0dcc0');
  cat(k, m, [.24, 0, 2.5], .74, .1); bulbs(k, [-X, 8.1, -1.9], [X, 8.1, -1.9], 5, 6, .55);
  for (let i = 0; i < 40; i++) { const a = r() * TAU, d = sqrt(r()) * .5, z = .02 + r() * .035; k.ball([-1.5 + sin(a) * d * 1.8, z * .5, 2.78 + cos(a) * d * .5], z, z * .7, z, SOIL, UP, 5, 4); }
  // left, for wide screens: more sacks and a barrel of tools
  sack(k, m, [-4.55, 0, .7], 1.25, .35, { c: '#dcc092', label: 840 }); sack(k, m, [-5.95, 0, .35], 1.3, .1, { c: '#e8c795', label: 0 }); sack(k, m, [-5.2, 0, 1.75], 1.05, -.12, { c: '#edb0aa', label: 420, open: true });
  bucket(k, [-6.9, 0, 1.75], .62); for (const [dx, dz, h, t] of [[-.12, 0, 2.7, 0], [.16, -.1, 2.9, 1], [.02, .14, 2.4, 2]]) { const a = [-6.9 + dx, .3, 1.75 + dz], b = [a[0] + dx * 1.6, h, a[2] - .25]; k.rod(a, b, .045, '#d8a067', .04, 10, 4); if (t === 0) k.box([b[0], h + .1, b[2]], [.26, .05, .05], W(HONEY, 0)); if (t === 1) for (let i = -2; i < 3; i++) k.rod([b[0] + i * .09, h, b[2]], [b[0] + i * .10, h + .34, b[2] + .04], .018, '#8fa3a0', .012, 6); if (t === 2) k.ball([b[0], h + .16, b[2]], .15, .24, .03, '#9db0ac'); }
  // right: the potting bench
  const bx = 5.55; for (let j = 0; j < 4; j++) k.box([bx, 2.02, -.2 + j * .36], [1.75, .06, .17], W(HONEY, 0)); k.box([bx, 1.84, 1.02], [1.7, .12, .04], W('#e3aa6c', 0)); k.box([bx, .55, .3], [1.6, .05, .65], W(AMBER, 0));
  for (const s of [-1, 1]) for (const z of [-.25, .92]) k.box([bx + s * 1.6, 1, z], [.08, 1, .08], W(HONEY, 1)); for (let i = 0; i < 6; i++) k.box([bx - 1.46 + i * .585, 2.9, -.46], [.28, .85, .035], W('#e6b57c', 1)); k.box([bx, 3.55, -.34], [1.75, .05, .16], W(HONEY, 0));
  pot(k, [bx - 1.25, 2.08, .45], .46); pot(k, [bx - 1.25, 2.26, .45], .46, '#e29468'); pot(k, [bx + 1.2, .6, .4], .8, '#f0dcc0'); pot(k, [bx + .1, .6, .4], .7); pot(k, [bx - 1.05, .6, .3], .62, '#e6a87e'); trowel(k, m, [bx - .3, 2.12, .75]);
  k.grid(20, 8, (u, v) => { const a = u * TAU, d = (1 - v) * .42; return [[bx + .55 + sin(a) * d * 1.2, 2.08 + .20 * v * (1.6 - v * .6) + .015 * sin(a * 7 + v * 20), .5 + cos(a) * d * .8], SOIL, .9 + .1 * sin(a * 9 + v * 30)]; });
  for (const [x, c] of [[-1.3, '#f3b9b6'], [-.95, '#cfdcb4'], [-.6, '#fff3dc']]) k.box([bx + x, 3.82, -.32], [.14, .20, .025], { c, v: .05 }, { b: .012 }); pot(k, [bx + .2, 3.60, -.28], .36, '#e6a87e'); pot(k, [bx + .85, 3.60, -.28], .42, '#f0dcc0');
  can(k, m, [3.75, 0, 1.9], 1.0, -2.7, '#eab0a8');
  // vines under the roof and hanging baskets
  for (let i = 0; i < 17; i++) { const x = -8 + i + r() * .5; trail(k, r, [x, EAVE + .15, BACK + .25 + r() * .3], 2, abs(x) > 3.4 ? 2.6 + r() * 1.6 : .8 + r() * .7, .7, .36); }
  for (const [x, y, z] of [[-3.75, 6.7, .5], [3.75, 6.9, .4], [-6.7, 6.2, .4], [6.9, 6.4, .2]]) { k.turned([x, y - .5, z], [[.02, 0], [.3, .03], [.5, .22], [.58, .5], [.55, .54], [.5, .44]], '#d9a566', { pat: PAT.burlap }); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .5; k.rod([x + sin(a) * .54, y, z + cos(a) * .54], [x, y + 2.2, z], .012, '#a77a4c', .012, 4); } trail(k, r, [x, y + .05, z], 13, 1.9, .9, .34); }
}
function can(k, m, p, s, turn, c = '#9cc4b4') { m.at(p, UP, turn + PI, s, () => {
  k.turned([0, 0, 0], [[.02, 0], [.50, 0], [.53, .04], [.51, .30], [.47, .72], [.45, .80], [.40, .80], [.38, .5], [.02, .5]], (t, a) => c, { shine: .5, n: 44 }); for (const y of [.12, .66]) k.grid(44, 6, (u, v) => { const R = .505 - y * .055 + .018 * cos(v * TAU); return [[sin(u * TAU) * R, y + .022 * sin(v * TAU), cos(u * TAU) * R], '#fff0d6', 1]; }, PAT.paint, .5);
  k.rod([.42, .22, 0], [1.16, .98, 0], .085, c, .055, 16, 3, PAT.paint); k.grid(24, 10, (u, v) => { const a = u * TAU, R = v < .8 ? .055 + .13 * v : .16 * (1 - v) * 5; const d = norm([.7, .72, 0]), q = [-d[1], d[0], 0]; return [[1.10 + d[0] * min(v, .8) * .18 + q[0] * cos(a) * R, .92 + d[1] * min(v, .8) * .18 + q[1] * cos(a) * R, sin(a) * R], '#fff0d6', 1]; }, PAT.paint, .4);
  for (const f of [t => [-.44 - .34 * sin(t * PI), .18 + .50 * t, 0], t => [-.34 + .68 * t, .80 + .42 * sin(t * PI), 0]]) k.grid(10, 18, (u, v) => { const q = f(v), a = u * TAU; return [[q[0] + cos(a) * .035, q[1] + cos(a) * .02, sin(a) * .05], c, 1]; }, PAT.paint, .4);
}); }
// Asleep on a cushion, most of the day.
function cat(k, m, p, s, turn) { m.at(p, UP, turn + PI, s, () => {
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
function bulbs(k, a, b, spans, per, sag) { for (let i = 0; i < spans; i++) { let q = null; for (let j = 0; j <= per; j++) { const t = (i + j / per) / spans, f = j / per, p = a.map((v, n) => lerp(v, b[n], t)); p[1] -= sag * 4 * f * (1 - f); if (q) k.rod(q, p, .014, '#7a5a42', .014, 5); if (j < per) { k.rod([p[0], p[1] - .10, p[2]], p, .032, '#8a6448', .026, 8); k.ball([p[0], p[1] - .18, p[2]], .068, .088, .068, '#ffcf7a', UP, 10, 8, PAT.glow); } q = p; } } }
function trowel(k, m, p) { m.at(p, UP, .5, 1, () => { k.rod([-.42, .03, 0], [-.05, .03, 0], .045, '#e08a8a', .036, 10, 4); k.rod([-.06, .03, 0], [.08, .02, 0], .016, '#a9b8b2', .016, 6); k.grid(8, 8, (u, v) => { const x = (u - .5) * 2; return [[.06 + v * .42, .01 + .04 * x * x, x * .10 * sqrt(max(0, 1 - v ** 3)) * min(1, .5 + v * 3)], '#b7c6bf', 1]; }, PAT.paint, .6); }); }
function bucket(k, p, s) { k.turned(p, [[.02, 0], [.62, 0], [.66, .1], [.76, 1.1], [.78, 1.2], [.74, 1.2], [.68, .4], [.02, .4]].map(q => q.map(v => v * s)), '#a9c6c6', { shine: .4 }); }
// growing things that only decorate: [species, colour, position, scale, stems, height]
export const GREENHOUSE_PLANTS = [['monstera', 0, [-7.6, 0, -.9], 1.5, 5, 3.2], ['fern', 0, [-3.9, 0, -1.7], 1.2, 6, 2.1], ['delphinium', 0, [7.9, 0, -.6], 1.15, 5, 3.4], ['hydrangea', 0, [3.55, 0, -1.6], 1, 4, 2.0], ['lavender', 0, [6.75, 2.08, .5], .55, 5, 1.0], ['daisy', 0, [5.05, 2.08, .25], .5, 4, .85]];
