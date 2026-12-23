// The places of the growing game, built plank by plank: a greenhouse to grow in.
// The garden behind them is cut from the panes of the painted room, so every place shares one light.
import { kit, spline, vec } from './garden.js';
import { PAT } from './mesh.js';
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
  // inside the shop (0,1380) 760x620: the painted room's own shelves, in lamplight
  const I = [0, 1380, 760, 620]; let g = x.createLinearGradient(0, 1380, 0, 2000); g.addColorStop(0, '#f8c99a'); g.addColorStop(1, '#eaa67c'); x.fillStyle = g; x.fillRect(...I); x.save(); x.beginPath(); x.rect(...I); x.clip();
  x.drawImage(room, 1215, 0, 371, 600, 390, 1380, 383, 620); x.save(); x.translate(380, 0); x.scale(-1, 1); x.drawImage(room, 1215, 0, 371, 600, 0, 1380, 383, 620); x.restore();
  for (const [X, Y, R, c1] of [[380, 1560, 330, '#fff0b8d0'], [120, 1480, 200, '#ffe3a070'], [650, 1480, 200, '#ffe3a070']]) { g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, c1); g.addColorStop(1, '#ffe3a000'); x.fillStyle = g; x.fillRect(...I); } x.restore();
  // the sign (780,1380) 820x230
  x.fillStyle = '#fff3dc'; x.fillRect(780, 1380, 820, 230); x.strokeStyle = '#d9808a'; x.lineWidth = 7; x.strokeRect(800, 1400, 780, 190); x.drawImage(logo[0], 824, 1412, 178, 178 * logo[0].height / logo[0].width); x.drawImage(logo[1], 1012, 1456, 544, 544 * logo[1].height / logo[1].width);
  // chalkboard (780,1630) 330x410
  x.fillStyle = '#4d5a50'; x.fillRect(780, 1630, 330, 410); type('Fresh', 74, 945, 1722, '#fff6e2'); type('today', 74, 945, 1790, '#fff6e2'); flower(945, 1890, 58, '#f6b6b6', '#ffdb72'); x.strokeStyle = '#b9d29a'; x.lineWidth = 7; x.beginPath(); x.moveTo(945, 1940); x.lineTo(945, 2015); x.stroke(); x.fillStyle = '#b9d29a'; x.beginPath(); x.ellipse(975, 1985, 30, 13, -.5, 0, TAU); x.fill();
  // envelope (1130,1630) 300x200
  x.fillStyle = '#fff7e8'; x.fillRect(1130, 1630, 300, 200); x.strokeStyle = '#e2c7a8'; x.lineWidth = 6; x.beginPath(); x.moveTo(1130, 1632); x.lineTo(1280, 1750); x.lineTo(1430, 1632); x.stroke(); x.fillStyle = '#d95c73'; x.beginPath(); x.arc(1280, 1746, 24, 0, TAU); x.fill();
  return c;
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

/* ---------- the shop ---------- */
export const STAND = [[1.30, 1.45], [3.62, .30]], GAP = 1.88, DISPLAY = .42; // the two display steps, the room for a bouquet and its size there
export const standSpot = i => { const [y, z] = STAND[1 - Math.floor(i / 3)]; return [(i % 3 - 1) * GAP, y, z]; };
export const INSIDE = [0, 1380, 760, 620], SIGN = [780, 1380, 820, 230], CHALK = [780, 1630, 330, 410], LETTER = [1130, 1630, 300, 200];
const flat = (x0, x1, y0, y1, z) => (u, v) => [lerp(x0, x1, u), lerp(y0, y1, v), typeof z === 'function' ? z(v) : z];
export function shopfront(m, r) {
  const k = shop(m, r), W = k.wood, WALL = -1.3, X = 7.6, cream = { c: CREAM, pat: PAT.board, v: .05 }, pink = '#f8bfa8';
  k.grid(2, 2, (u, v) => [[(u - .5) * 40, 0, -9 + v * 24], '#f3cda4', 1], PAT.stones, .03);
  // walls around the openings, then a stone foot
  const wall = (x0, x1, y0, y1) => k.box([(x0 + x1) / 2, (y0 + y1) / 2, WALL - .2], [(x1 - x0) / 2, (y1 - y0) / 2, .2], { c: pink, pat: PAT.plaster }, { b: .0004 });
  wall(-X, X, 6.5, 12); wall(-X, X, 0, 1.5); wall(-6.5, -4.3, 5.9, 6.5); wall(-6.5, -4.3, 1.5, 2.5); wall(3.95, 6.25, 4.7, 6.5); wall(-X, -6.5, 1.5, 6.5); wall(-4.3, -2.75, 1.5, 6.5); wall(2.75, 3.95, 1.5, 6.5); wall(6.25, X, 1.5, 6.5);
  for (let y = 0; y < 2; y++) for (let x = -X; x < X - .1; x += .95) k.box([x + .47 + (y ? .3 : 0) * (x < X - 1.5), .24 + y * .42, WALL + .05], [.45, .20, .10], { c: ['#ecd3b4', '#e4c5a2', '#f3dfc4'][Math.floor(r() * 3)], pat: PAT.plaster, v: .06 }, { b: .07 });
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.box([s * (X - .1), 1.2 + i * 1.1, WALL + .02], [i % 2 ? .30 : .46, .46, .08], { c: i % 3 ? '#f0dabd' : '#e6caa8', pat: PAT.plaster, v: .05 }, { b: .06 });
  const window = (x0, x1, y0, y1, nx, ny, px = INSIDE) => { k.print(px, flat(x0, x1, y0, y1, WALL - .34), 2, 2, 1); const c = (x0 + x1) / 2, h = (y0 + y1) / 2, a = (x1 - x0) / 2, b = (y1 - y0) / 2; for (const s of [-1, 1]) { k.box([c + s * a, h, WALL + .03], [.12, b + .12, .13], { ...cream, ax: 1 }); k.box([c, h + s * b, WALL + .03], [a + .12, .12, .13], { ...cream, ax: 0 }); }
    for (let i = 1; i < nx; i++) k.box([x0 + (x1 - x0) * i / nx, h, WALL - .1], [.045, b, .05], { ...cream, ax: 1 }); for (let j = 1; j < ny; j++) k.box([c, y0 + (y1 - y0) * j / ny, WALL - .1], [a, .045, .05], { ...cream, ax: 0 }); k.box([c, y0 - .17, WALL + .16], [a + .28, .07, .22], { ...cream, ax: 0 }); };
  window(-2.7, 2.7, 1.5, 6.5, 4, 3); window(-6.4, -4.4, 2.5, 6.0, 2, 3, [0, 1400, 380, 560]);
  for (const s of [-1, 1]) { const x = -5.4 + s * 1.62; k.box([x, 4.25, WALL + .08], [.44, 1.85, .05], { c: '#a9cfbd', pat: PAT.board, ax: 1, v: .04 }); for (let i = 0; i < 9; i++) k.box([x, 2.8 + i * .36, WALL + .15], [.34, .06, .03], { c: '#94bfab', v: .06 }); }
  // the door
  k.box([5.1, 2.35, WALL - .05], [1.05, 2.35, .07], { c: '#a3cbb9', pat: PAT.board, ax: 1 }); for (const [dx, y, a, b] of [[0, 4.78, 1.27, .13], [-1.15, 2.35, .13, 2.4], [1.15, 2.35, .13, 2.4]]) k.box([5.1 + dx, y, WALL + .04], [a, b, .14], { ...cream, ax: a > b ? 0 : 1 });
  k.print([190, 1400, 380, 400], flat(4.42, 5.78, 2.35, 4.25, WALL + .035), 2, 2, 1); for (const [x, y, a, b] of [[5.1, 4.28, .76, .07], [5.1, 2.32, .76, .07], [4.4, 3.3, .07, 1.0], [5.8, 3.3, .07, 1.0], [5.1, 3.3, .035, .95], [5.1, 3.3, .7, .035]]) k.box([x, y, WALL + .06], [a, b, .05], { c: '#b9dbcb' }); k.box([5.1, 1.25, WALL + .05], [.72, .72, .035], { c: '#b3d6c6', pat: PAT.board, ax: 1 }); k.ball([5.95, 2.15, WALL + .17], .085, .085, .085, '#e8b95a', UP, 14, 10, PAT.paint);
  k.box([5.1, .09, WALL + .55], [1.35, .09, .5], { c: '#ecd3b4', pat: PAT.plaster }, { b: .05 }); wreath(k, r, [5.1, 3.35, WALL + .22], .50);
  // the display: two steps of honey wood, with a skirt of planks
  const half = GAP * 1.5 + .06; STAND.forEach(([y, z], n) => { const back = n ? -1.0 : STAND[1][1] - .1; for (let j = 0; j < 4; j++) k.box([0, y - .06, z - .62 + j * .40], [half + .06, .06, .185], W(HONEY, 0)); k.box([0, y - .22, z + .76], [half + .10, .14, .05], W('#e9b477', 0)); for (let i = 0; i < 12; i++) { const b = n ? STAND[0][0] : 0; k.box([-half + .245 + i * half / 6, (y - .34 + b) / 2, z + .68], [half / 12 - .012, (y - .34 - b) / 2, .04], { ...W('#e2a86a', 1), v: .14 }); } for (const s of [-1, 1]) k.box([s * half, y / 2 - .1, z + .02], [.06, y / 2 - .1, .66], W(AMBER, 1)); });
  // striped awning
  const N = 16, AW = 3.42, prof = v => v < .82 ? [lerp(7.02, 6.38, v / .82) + .06 * sin(v / .82 * PI), lerp(WALL + .02, 1.55, v / .82)] : [6.38 - (v - .82) / .18 * .48, 1.57]; for (let i = 0; i < N; i++) { const x0 = -AW + i * 2 * AW / N, w = 2 * AW / N, c = i % 2 ? '#fff4de' : '#ec8c94'; k.grid(8, 22, (u, v) => { const [y, z] = prof(v), sc = v > .82 ? (v - .82) / .18 : 0; return [[x0 + u * w, y + (sc ? sc * .20 * (1 - sin(u * PI)) : 0), z + .012 * sin(u * PI)], c, .95 + .05 * sin(u * PI)]; }, PAT.burlap, .02); }
  for (const s of [-1, 1]) { k.rod([s * AW, 7.0, WALL], [s * AW, 6.38, 1.55], .035, '#b98757', .035, 8); k.rod([s * (AW - .06), 5.3, WALL], [s * (AW - .06), 6.42, 1.4], .03, '#b98757', .03, 8); }
  // sign and its lamps
  k.box([0, 8.02, WALL + .12], [2.62, .76, .10], W('#d99b5b', 0), { b: .06 }); k.print(SIGN, flat(-2.48, 2.48, 7.36, 8.68, WALL + .225)); for (const x of [-1.5, 1.5]) { let q = [x, 9.1, WALL]; for (let i = 1; i <= 10; i++) { const a = i / 10 * PI * .8, e = [x, 9.1 + .42 * sin(a), WALL + .85 * (1 - cos(a)) * .6]; k.rod(q, e, .028, '#7d8f80', .028, 8); q = e; } k.turned([x, q[1] - .30, q[2]], [[.30, 0], [.27, .10], [.13, .25], [.05, .33], [.01, .34]], '#8fb7a5', { shine: .4 }); k.ball([x, q[1] - .26, q[2]], .11, .11, .11, '#ffd58a', UP, 12, 8, PAT.glow); }
  // lantern by the door
  for (const x of [3.35 + .02]) { k.rod([x, 5.2, WALL], [x, 5.35, WALL + .5], .03, '#6d5a4a', .03, 8); k.box([x, 4.72, WALL + .5], [.15, .22, .15], { c: '#ffcf80', pat: PAT.glow }); for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box([x + dx * .16, 4.72, WALL + .5 + dz * .16], [.022, .25, .022], { c: '#6d5a4a' }, { b: .008 }); for (const y of [4.47, 4.97]) k.box([x, y, WALL + .5], [.21, .03, .21], { c: '#6d5a4a' }); k.turned([x, 5.0, WALL + .5], [[.2, 0], [.12, .12], [.03, .2], [.01, .22]], '#6d5a4a'); }
  mailbox(k, [2.42, 0, 3.05], 1); board(k, [-2.35, 0, 3.0], 1);
  // window box, ivy, pots and a bench for wide screens
  k.box([-5.4, 2.05, WALL + .42], [1.15, .25, .26], W('#d99b5b', 0)); for (let i = 0; i < 5; i++) trail(k, r, [-6.4 + i * .5, 2.32, WALL + .45], 4, .9, .5, .26);
  for (let i = 0; i < 9; i++) trail(k, r, [-7.5 + r() * .5, 9.8 - i * .95, WALL + .12], 3, 1.2, .5, .36); for (let i = 0; i < 9; i++) trail(k, r, [3.7 + i * .42, 5.35 + .5 * sin(i * .39) + .1 * r(), WALL + .12], 3, .75 + .6 * r(), .5, .34); for (let i = 0; i < 4; i++) trail(k, r, [6.6 + r() * .6, 9.4 - i, WALL + .12], 3, 1.1, .5, .36);
  for (let j = 0; j < 3; j++) k.box([-5.6, 1.02, .0 + j * .26], [1.3, .045, .115], W(HONEY, 0)); for (let j = 0; j < 2; j++) k.box([-5.6, 1.55 + j * .36, -.26 - j * .05], [1.3, .12, .04], W(HONEY, 0)); for (const s of [-1, 1]) for (const z of [-.2, .5]) k.box([-5.6 + s * 1.12, z < 0 ? .95 : .5, z], [.06, z < 0 ? .95 : .5, .06], W(AMBER, 1));
  // picket fence, both ways
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const x = s * (X + .35 + i * .42); k.box([x, .85, WALL - .3], [.12, .85, .04], { ...cream, ax: 1 }); k.box([x, 1.7, WALL - .3], [.085, .085, .038], { ...cream, ax: 1 }, { dir: [1, 1, 0] }); } for (const s of [-1, 1]) for (const y of [.5, 1.2]) k.box([s * (X + 2.7), y, WALL - .37], [2.7, .07, .03], { ...cream, ax: 0 });
}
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

/* ---------- the neighbours: small plush animals who write, visit and buy ---------- */
// f fur, b belly and muzzle, s scarf, e kind of ear, n nose
export function critter(o) { return (m, r) => { const k = shop(m, r); m.at([0, 0, 0], UP, PI, 1, () => {
  const { f, b, s, e, n = '#6a4030' } = o, z = PAT.paint, dark = '#533629', blob = (p, h, c, w = 26, q = 18) => k.ball(p, ...h, c, UP, w, q, z);
  for (const h of [-1, 1]) { blob([h * .15, .07, .09], [.125, .075, .17], f, 14, 10); }
  k.grid(36, 24, (u, v) => { const a = u * TAU, y = v, R = .335 * sin(PI * (.10 + .86 * y)) ** .62 * (1.08 - .34 * y); const front = cos(a); return [[sin(a) * R, .06 + y * .66, cos(a) * R * .92], front > .55 && y > .10 && y < .80 ? b : f, .82 + .18 * v]; }, z);
  for (const h of [-1, 1]) k.m.at([h * .27, .54, .05], norm([h * .55, -1, .55]), 0, 1, () => blob([0, .15, 0], [.082, .20, .082], f, 14, 12));
  const Y = .98; blob([0, Y, 0], [.36, .325, .325], f, 34, 24); blob([0, Y - .10, .25], [.165, .115, .115], b, 20, 14); blob([0, Y - .045, .355], [.042, .030, .026], n, 12, 8);
  for (const h of [-1, 1]) { blob([h * .145, Y + .035, .295], [.034, .044, .022], dark, 12, 9); blob([h * .137, Y + .053, .315], [.011, .012, .006], '#fff', 6, 5); blob([h * .235, Y - .065, .225], [.056, .034, .03], '#f3a08c', 10, 7); }
  for (const h of [-1, 1]) {
    if (e === 'long') k.m.at([h * .14, Y + .24, -.02], norm([h * .20, 1, -.06]), PI, 1, () => { blob([0, .25, 0], [.092, .33, .055], f, 18, 16); blob([0, .25, .034], [.052, .25, .034], '#f4b7ad', 14, 12); });
    if (e === 'round') { blob([h * .26, Y + .26, 0], [.125, .125, .075], f, 18, 12); blob([h * .26, Y + .26, .05], [.075, .075, .04], b, 14, 10); }
    if (e === 'point') { k.grid(20, 8, (u, v) => { const a = u * TAU, R = .125 * (1 - v) ** .8; return [[h * .20 + sin(a) * R + h * .04 * v, Y + .20 + v * .27, cos(a) * R * .5], v > .7 && o.tip ? o.tip : f]; }, z); k.grid(8, 5, (u, v) => { const R = .07 * (1 - v); return [[h * .20 + (u - .5) * 2 * R + h * .035 * v, Y + .235 + v * .17, .066 - v * .05], '#f4b7ad']; }, z); }
  }
  if (e === 'long') blob([0, .20, -.32], [.12, .12, .11], b, 14, 10); if (e === 'point') k.grid(14, 22, (u, v) => { const a = u * TAU, R = (o.bush || .075) * sin(PI * (.12 + .86 * v)) ** .6; return [[.10 + .32 * sin(v * 1.9) + cos(a) * R, .16 + .52 * v * v + sin(a) * R * .6, -.30 - .16 * sin(v * 2.4) + sin(a) * R], v > .75 ? o.tip || b : f]; }, z);
  k.grid(36, 10, (u, v) => { const a = u * TAU, R = .245 + .055 * cos(v * TAU); return [[sin(a) * R, .705 + .065 * sin(v * TAU) + .012 * sin(a * 5), cos(a) * R * .95], sin(a * 9) > .8 ? '#fff4de' : s, .92 + .08 * sin(v * TAU)]; }, PAT.burlap); k.m.at([.13, .69, .25], norm([.12, -1, .25]), 0, 1, () => k.box([0, .16, 0], [.065, .16, .025], { c: s, pat: PAT.burlap }, { b: .02 }));
}); }; }

// growing things that only decorate: [species, colour, position, scale, stems, height]
export const GREENHOUSE_PLANTS = [['monstera', 0, [-7.6, 0, -.9], 1.5, 5, 3.2], ['fern', 0, [-3.9, 0, -1.7], 1.2, 6, 2.1], ['delphinium', 0, [7.9, 0, -.6], 1.15, 5, 3.4], ['hydrangea', 0, [3.55, 0, -1.6], 1, 4, 2.0], ['lavender', 0, [6.75, 2.08, .5], .55, 5, 1.0], ['daisy', 0, [5.05, 2.08, .25], .5, 4, .85]];
export const SHOP_PLANTS = [['hydrangea', 1, [-7.0, 0, .9], 1.0, 4, 2.1], ['lavender', 0, [-3.75, 0, .7], .95, 6, 1.7], ['rose', 1, [3.72, 0, .35], .9, 5, 2.0], ['daisy', 0, [6.85, 0, .5], .95, 6, 1.6], ['daisy', 0, [-6.1, 1.62, -.88], .62, 4, 1.0], ['tulip', 1, [-5.4, 1.62, -.88], .62, 4, 1.1], ['daisy', 0, [-4.7, 1.62, -.88], .62, 4, 1.0]];
// The coins a buyer leaves on the shelf.
export function coins(m, r) { const k = shop(m, r); [[-.16, 0, 3], [.17, .06, 2], [.0, .24, 1]].forEach(([x, z, n]) => { for (let i = 0; i < n; i++) k.turned([x + (r() - .5) * .04, .01 + i * .055, z + (r() - .5) * .04], [[.01, 0], [.15, 0], [.165, .012], [.165, .04], [.15, .052], [.125, .052], [.118, .044], [.01, .044]], i % 2 ? '#f6c04c' : '#ffd066', { shine: .7 }); }); }
