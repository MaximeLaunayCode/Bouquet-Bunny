// Greeting cards pressed from the game's own flowers: relief, gold foil and glitter that move with the light.
// Each cover is painted once as two pictures, colour and relief (height, foil, glitter), then lit by a small shader.
import { FOLK, folkById } from './folk.js';

export const CW = 640, CH = 620, PAD = 100, SW = CW + PAD * 2, SH = CH + PAD * 2; // card, and the room around it for petals that reach past its edges
const { sin, cos, PI, min, max, abs, round } = Math, TAU = PI * 2;
const sheet = (w = SW, h = SH) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;

function blur(a, w, h, r) { // three box passes, close to a Gaussian
  let s = a, d = new Float32Array(a.length); for (let p = 0; p < 6; p++) { const hor = p % 2 === 0, n = hor ? w : h, m = hor ? h : w, st = hor ? 1 : w, sl = hor ? w : 1; for (let j = 0; j < m; j++) { let o = j * sl, sum = 0; for (let i = -r; i <= r; i++) sum += s[o + clamp(i, 0, n - 1) * st]; for (let i = 0; i < n; i++) { d[o + i * st] = sum / (2 * r + 1); sum += s[o + min(n - 1, i + r + 1) * st] - s[o + max(0, i - r) * st]; } } [s, d] = [d, s === a ? new Float32Array(a.length) : s]; } return s;
}
// From a cut-out picture to its pressed form: a soft pillow, the petals' own light and shade, a foil rim.
const forms = new Map();
export function form(key, pic) {
  if (forms.has(key)) return forms.get(key); const N = 300, [c, x] = sheet(N, N); x.drawImage(pic, 0, 0, N, N); const I = x.getImageData(0, 0, N, N).data, A = new Float32Array(N * N), L = new Float32Array(N * N);
  for (let i = 0; i < A.length; i++) { A[i] = I[i * 4 + 3] / 255; L[i] = A[i] ? (I[i * 4] * .35 + I[i * 4 + 1] * .5 + I[i * 4 + 2] * .15) / 255 : .5; } const P = blur(A, N, N, 9), E = blur(A, N, N, 2), S = blur(L, N, N, 7), F = blur(L, N, N, 1);
  const out = (fn) => { const [q, y] = sheet(N, N), d = y.createImageData(N, N); for (let i = 0; i < A.length; i++) { const v = fn(i); d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = clamp(v) * 255; d.data[i * 4 + 3] = clamp((A[i] - .35) * 2.200) * 255; } y.putImageData(d, 0, 0); return q; };
  const f = { col: c, high: out(i => .30 + .42 * max(0, P[i] * 1.5 - .5) + (F[i] - S[i]) * 1.300 + (S[i] - .5) * .12), foil: out(i => clamp((.97 - E[i]) * 5) * (A[i] > .4)), glit: out(i => clamp((F[i] - S[i]) * 9 - .12)) }; forms.set(key, f); return f;
}

/* ---------- the covers ---------- */
// items: [species, colour, x, y, size, turn] on a 640 x 620 card. Whoever stands in the round frame signs the letter.
const COVERS = {
  nora: { bg: '#f3a9ae', two: '#ee969d', pat: 'stripes', ink: '#fff8ea', face: [330, 236, 250], items: [['fern', 0, 92, 420, 230, -.6], ['fern', 0, 545, 420, 230, .7], ['peony', 0, 96, 508, 270, -.2], ['peony', 1, 552, 500, 262, .3], ['daisy', 0, 246, 470, 158, 0], ['daisy', 0, 420, 482, 150, .5], ['daisy', 0, 604, 330, 138, .2], ['tulip', 0, 40, 330, 150, -.5], ['gypsophila', 0, 332, 522, 180, 0]] },
  lou: { bg: '#a9bf93', two: '#9db585', pat: 'gingham', ink: '#fff8e6', face: [320, 232, 262], items: [['olive', 0, 88, 380, 250, -.5], ['olive', 0, 560, 380, 250, .6], ['sunflower', 0, 108, 512, 280, 0], ['sunflower', 0, 560, 520, 240, .4], ['dahlia', 1, 304, 540, 180, 0], ['daisy', 0, 428, 500, 140, .3], ['berries', 0, 214, 450, 150, -.2], ['poppy', 0, 32, 356, 142, .2]] },
  mina: { bg: '#8fb6d6', two: '#80a9cc', pat: 'stars', ink: '#fff8ea', face: [320, 238, 256], items: [['eucalyptus', 0, 92, 390, 240, -.5], ['eucalyptus', 0, 552, 390, 240, .6], ['hydrangea', 0, 104, 512, 262, 0], ['cosmos', 0, 556, 505, 226, .2], ['cosmos', 0, 290, 520, 172, .6], ['forgetmenot', 0, 420, 486, 170, 0], ['anemone', 0, 612, 340, 150, 0], ['daisy', 0, 30, 366, 136, 0]] },
  theo: { bg: '#efc874', two: '#e8bc5f', pat: 'rays', ink: '#6b4326', face: [320, 236, 262], items: [['fern', 1, 92, 400, 230, -.6], ['fern', 1, 550, 400, 230, .7], ['ranunculus', 0, 104, 512, 236, 0], ['ranunculus', 1, 548, 514, 240, .3], ['gerbera', 0, 300, 530, 196, 0], ['daisy', 0, 428, 486, 140, .3], ['poppy', 0, 612, 344, 146, 0], ['tulip', 1, 36, 348, 150, -.4]] },
  ines: { bg: '#c3aede', two: '#b89fd6', pat: 'dots', ink: '#fff8ea', face: [320, 238, 256], items: [['lavender', 0, 70, 380, 250, -.5], ['lavender', 0, 572, 380, 250, .5], ['aster', 0, 110, 514, 224, 0], ['rose', 1, 552, 512, 232, .2], ['anemone', 1, 296, 528, 176, 0], ['gypsophila', 0, 424, 500, 190, 0], ['aster', 0, 616, 350, 134, .4], ['daisy', 0, 30, 356, 136, 0]] },
  papaya: { bg: '#7fbba6', two: '#70ae98', pat: 'scales', ink: '#fff8ea', face: [326, 236, 250], items: [['monstera', 0, 70, 392, 250, -.6], ['monstera', 0, 578, 392, 250, .6], ['lily', 0, 112, 510, 270, 0], ['dahlia', 0, 552, 512, 236, 0], ['orchid', 0, 304, 528, 190, 0], ['hydrangea', 1, 436, 540, 160, 0], ['gerbera', 1, 612, 344, 146, 0], ['cosmos', 0, 32, 360, 146, 0]] },
  pip: { bg: '#f2a9a4', two: '#ec9a96', pat: 'drops', ink: '#fff8ea', face: [320, 238, 256], items: [['fern', 1, 90, 400, 230, -.6], ['fern', 1, 552, 400, 230, .7], ['gerbera', 1, 78, 474, 200, -.3], ['sunflower', 0, 556, 512, 244, .3], ['ranunculus', 0, 176, 528, 200, 0], ['daisy', 0, 300, 524, 160, 0], ['cosmos', 0, 420, 500, 164, .3], ['daisy', 0, 612, 338, 136, .4], ['daisy', 0, 34, 352, 136, 0]] },
  colette: { bg: '#86bcc2', two: '#78b0b7', pat: 'stripes', ink: '#fff8ea', face: [320, 238, 252], items: [['eucalyptus', 0, 84, 386, 246, -.5], ['eucalyptus', 0, 560, 386, 246, .6], ['rose', 0, 104, 508, 240, 0], ['peony', 0, 552, 508, 250, .2], ['ranunculus', 0, 292, 530, 180, 0], ['gypsophila', 0, 424, 500, 190, 0], ['anemone', 0, 612, 344, 146, 0], ['rose', 1, 34, 352, 140, .3]] },
  gus: { bg: '#b9cf8c', two: '#adc47e', pat: 'waves', ink: '#4a5a2c', face: [320, 234, 250], items: [['monstera', 0, 74, 392, 240, -.6], ['fern', 0, 556, 400, 240, .7], ['lily', 0, 112, 510, 266, 0], ['poppy', 0, 552, 508, 226, .2], ['gerbera', 0, 300, 530, 186, 0], ['daisy', 0, 430, 494, 144, .3], ['forgetmenot', 0, 612, 346, 140, 0], ['daisy', 0, 34, 356, 134, 0]] },
  basile: { bg: '#a9bbe4', two: '#9bafdb', pat: 'dots', ink: '#fff8ea', face: [320, 238, 250], items: [['lavender', 0, 72, 384, 250, -.5], ['olive', 0, 564, 384, 250, .6], ['hydrangea', 0, 108, 512, 254, 0], ['cotton', 0, 552, 508, 230, .2], ['daisy', 0, 296, 526, 164, 0], ['forgetmenot', 0, 424, 500, 176, 0], ['cotton', 0, 612, 346, 140, 0], ['daisy', 0, 32, 354, 136, 0]] },
  dot: { bg: '#f0cd7d', two: '#e9c26c', pat: 'hearts', ink: '#6b4326', face: [320, 242, 250], items: [['eucalyptus', 0, 84, 392, 240, -.5], ['eucalyptus', 0, 560, 392, 240, .6], ['cosmos', 0, 106, 510, 236, 0], ['aster', 0, 552, 512, 226, .3], ['tulip', 0, 206, 500, 170, -.1], ['forgetmenot', 0, 320, 526, 176, 0], ['daisy', 0, 436, 508, 150, .2], ['daisy', 0, 612, 346, 138, 0], ['cosmos', 0, 32, 354, 138, .2]] },
  elio: { bg: '#9cc0a4', two: '#8db396', pat: 'leaves', ink: '#fff8ea', face: [320, 240, 252], items: [['fern', 0, 86, 400, 240, -.6], ['fern', 0, 554, 400, 240, .7], ['anemone', 0, 104, 510, 226, 0], ['dahlia', 1, 552, 512, 234, .2], ['berries', 0, 232, 470, 170, -.2], ['aster', 0, 316, 530, 176, 0], ['daisy', 0, 434, 502, 146, .3], ['poppy', 0, 612, 346, 142, 0], ['berries', 0, 32, 366, 136, 0]] },
  hazel: { bg: '#d6a8c8', two: '#cb9abd', pat: 'stars', ink: '#fff8ea', face: [320, 238, 252], items: [['olive', 0, 86, 386, 246, -.5], ['wheat', 0, 566, 376, 250, .5], ['dahlia', 0, 106, 512, 246, 0], ['ranunculus', 1, 552, 510, 226, .2], ['berries', 0, 226, 462, 160, -.2], ['aster', 0, 308, 530, 180, 0], ['cosmos', 0, 430, 504, 156, .2], ['berries', 0, 616, 350, 140, .3], ['ranunculus', 0, 34, 352, 138, 0]] },
  bao: { bg: '#e79a88', two: '#de8b79', pat: 'scales', ink: '#fff8ea', face: [320, 236, 252], items: [['eucalyptus', 0, 80, 386, 250, -.5], ['eucalyptus', 0, 564, 386, 250, .6], ['orchid', 0, 108, 506, 246, 0], ['dahlia', 0, 552, 512, 240, 0], ['peony', 1, 302, 528, 196, 0], ['poppy', 0, 430, 498, 150, .3], ['daisy', 0, 612, 346, 140, 0], ['anemone', 0, 32, 354, 140, 0]] },
};
// Which pictures of flowers the covers need.
export const coverFlowers = () => [...new Set(Object.values(COVERS).flatMap(c => c.items.map(i => i[0] + ':' + i[1])))];
export const star = (x, X, Y, r, n = 5, k = .46) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * PI / n - PI / 2, q = i % 2 ? r * k : r; x.lineTo(X + cos(a) * q, Y + sin(a) * q); } x.closePath(); };
export const heart = (x, X, Y, s) => { x.beginPath(); x.moveTo(X, Y + s * .8); x.bezierCurveTo(X - s * 1.500, Y - s * .2, X - s * .75, Y - s * 1.150, X, Y - s * .35); x.bezierCurveTo(X + s * .75, Y - s * 1.150, X + s * 1.500, Y - s * .2, X, Y + s * .8); };
function pattern(kind, each) { // calls each(draw) with a path to fill, in card coordinates
  if (kind === 'stripes') for (let i = 0; i < 16; i++) each(x => { x.beginPath(); x.rect(12 + i * 41, 0, 9, CH); });
  if (kind === 'gingham') { for (let i = 0; i < 9; i++) { each(x => { x.beginPath(); x.rect(i * 76 + 14, 0, 7, CH); }); each(x => { x.beginPath(); x.rect(0, i * 76 + 14, CW, 7); }); } }
  if (kind === 'stars') for (let i = 0; i < 46; i++) each(x => star(x, (i * 197.3) % 620 + 10, (i * 83.7 + (i * i * 7) % 40) % 600 + 10, 7 + (i * 5) % 11));
  if (kind === 'dots') for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) each(x => { x.beginPath(); if ((i + j) % 3) x.arc(i * 56 + (j % 2) * 28 + 12, j * 54 + 16, 6.500, 0, TAU); else heart(x, i * 56 + (j % 2) * 28 + 12, j * 54 + 16, 11); });
  if (kind === 'rays') for (let i = 0; i < 30; i++) each(x => { const a = i * TAU / 30, b = a + .045; x.beginPath(); x.moveTo(320 + cos(a) * 150, 236 + sin(a) * 150); x.lineTo(320 + cos(a) * 760, 236 + sin(a) * 760); x.lineTo(320 + cos(b) * 760, 236 + sin(b) * 760); x.lineTo(320 + cos(b) * 150, 236 + sin(b) * 150); x.closePath(); });
  if (kind === 'waves') for (let j = 0; j < 14; j++) each(x => { const Y = j * 47 + 14, y = (X, d) => Y + d + 9 * sin(X / 26 + (j % 2) * PI); x.beginPath(); for (let X = 0; X <= CW; X += 8) x.lineTo(X, y(X, 0)); for (let X = CW; X >= 0; X -= 8) x.lineTo(X, y(X, 6)); x.closePath(); });
  if (kind === 'hearts') for (let j = 0; j < 11; j++) for (let i = 0; i < 11; i++) each(x => { x.beginPath(); heart(x, i * 64 + (j % 2) * 32 + 4, j * 58 + 18, (i + j) % 3 ? 8 : 13); });
  const leaf = (x, X, Y, a, l, w) => { const p = (u, v) => [X + cos(a) * u - sin(a) * v, Y + sin(a) * u + cos(a) * v]; x.beginPath(); x.moveTo(...p(-l, 0)); x.quadraticCurveTo(...p(0, w), ...p(l, 0)); x.quadraticCurveTo(...p(0, -w), ...p(-l, 0)); x.closePath(); };
  if (kind === 'leaves') for (let j = 0; j < 10; j++) for (let i = 0; i < 11; i++) each(x => leaf(x, i * 62 + (j % 2) * 31 + 6, j * 64 + 20, (i + j) % 2 ? .8 : 2.3, 17, 12));
  if (kind === 'drops') for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) each(x => { const X = i * 56 + (j % 2) * 28 + 10, Y = j * 54 + 20, q = (i * 5 + j * 3) % 3 ? 6 : 9; x.beginPath(); x.moveTo(X, Y - q * 2.1); x.quadraticCurveTo(X + q * 1.1, Y - q * .5, X + q, Y + q * .1); x.arc(X, Y + q * .1, q, 0, PI); x.quadraticCurveTo(X - q * 1.1, Y - q * .5, X, Y - q * 2.1); x.closePath(); });
  if (kind === 'scales') for (let j = 0; j < 13; j++) for (let i = 0; i < 10; i++) each((x, s) => { const X = i * 72 + (j % 2) * 36, Y = j * 50; x.beginPath(); x.arc(X, Y, 35, .06, PI - .06); x.arc(X, Y, 30, PI - .06, .06, true); x.closePath(); });
}
// Presses one cut-out picture into the four layers. rim: a cream paper edge around it. clip: a window it has to stay inside.
function pressed([c, h, f, g], pic, key, x0, y0, s, turn, rim = 1, clip) {
  const F = form(key, pic(key)); for (const [x, m] of [[c, F.col], [h, F.high], [f, F.foil], [g, F.glit]]) { x.save(); clip?.(x); x.translate(x0, y0); x.rotate(turn); if (rim && x === c) { const w = tinted(F.col, key); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; x.drawImage(w, -s / 2 + cos(a) * 5.500, -s / 2 + sin(a) * 5.500, s, s); } } if (x === f && !rim) x.globalAlpha = .0; if (x === h && clip) x.globalAlpha = .62; x.drawImage(m, -s / 2, -s / 2, s, s); x.restore(); }
}
// pic(key) gives the picture of 'species:colour' or of a neighbour.
export function paintCover(who, pic, thanks) {
  const V = COVERS[who], [col, c] = sheet(), [high, h] = sheet(), [foil, f] = sheet(), [glit, g] = sheet(), all = [c, h, f, g]; for (const x of [h, f, g]) { x.fillStyle = '#000'; x.fillRect(0, 0, SW, SH); } for (const x of all) { x.translate(PAD, PAD); x.lineJoin = x.lineCap = 'round'; }
  const gray = v => `rgb(${round(v * 255)},${round(v * 255)},${round(v * 255)})`, card = x => { x.beginPath(); x.roundRect(0, 0, CW, CH, 12); };
  // the board, its painted ground and its foil pattern
  card(c); c.fillStyle = V.bg; c.fill(); c.save(); card(c); c.clip(); for (let i = 0; i < 160; i++) { c.globalAlpha = .10; c.fillStyle = i % 2 ? V.two : '#fff4e0'; c.beginPath(); c.ellipse((i * 137.5) % CW, (i * 91.3) % CH, 60 + i % 40, 22 + i % 17, i, 0, TAU); c.fill(); } c.restore();
  card(h); h.fillStyle = gray(.16); h.fill(); for (const x of [c, h, f]) { x.save(); card(x); x.clip(); } pattern(V.pat, d => { d(f); f.fillStyle = '#d8d8d8'; f.fill(); d(h); h.fillStyle = gray(.24); h.fill(); }); for (const x of [c, h, f]) x.restore();
  c.lineWidth = 9; c.strokeStyle = '#fff6e6'; c.beginPath(); c.roundRect(4.500, 4.500, CW - 9, CH - 9, 9); c.stroke(); for (const [x, s] of [[f, '#000'], [h, gray(.20)]]) { x.lineWidth = 9; x.strokeStyle = s; x.beginPath(); x.roundRect(4.500, 4.500, CW - 9, CH - 9, 9); x.stroke(); }
  // the round frame
  const [X, Y, D] = V.face, R = D / 2 + 6; for (const [x, a] of [[c, '#fff6e6'], [h, gray(.27)], [f, '#000']]) { x.fillStyle = a; x.beginPath(); for (let i = 0; i <= 180; i++) { const t = i / 180 * TAU, q = R + 16 + 7 * cos(t * 20); x.lineTo(X + cos(t) * q, Y + sin(t) * q); } x.fill(); }
  c.fillStyle = folkById[who].bg; c.beginPath(); c.arc(X, Y, R - 4, 0, TAU); c.fill(); h.fillStyle = gray(.14); h.beginPath(); h.arc(X, Y, R - 4, 0, TAU); h.fill(); f.lineWidth = 7; f.strokeStyle = '#fff'; f.beginPath(); f.arc(X, Y, R + 2, 0, TAU); f.stroke(); h.lineWidth = 7; h.strokeStyle = gray(.36); h.beginPath(); h.arc(X, Y, R + 2, 0, TAU); h.stroke();
  const frame = x => { x.beginPath(); x.rect(X - R + 4, Y - R - 60, R * 2 - 8, R + 60); x.arc(X, Y, R - 4, 0, PI); x.clip(); }, stamp = (key, x0, y0, s, turn, rim, clip) => pressed(all, pic, key, x0, y0, s, turn, rim, clip && frame);
  stamp(who, X, Y + 6, D * 1.040, 0, 0, true); const leafy = V.items.filter(i => /fern|olive|eucalyptus|lavender|monstera/.test(i[0])), key = i => i[0] + ':' + i[1], L = leafy[0];
  for (const i of leafy) stamp(key(i), i[2], i[3], i[4] * 1.250, i[5], 1); for (const [x, y, t, k] of [[196, 520, -.9, 210], [262, 560, -.35, 190], [384, 560, .4, 190], [458, 520, .9, 210], [30, 440, -1.2, 200], [612, 440, 1.2, 200]]) stamp(key(L), x, y, k, t, 1);
  for (const i of V.items) if (!leafy.includes(i)) stamp(key(i), i[2], i[3] + (i[4] < 180 && i[3] > 440 ? 14 : 0), i[4] * 1.200, i[5], 1);
  if (thanks) banner('Thank you', c, h, f, X);
  return { col, map: merge(high, foil, glit) };
}
const tints = new Map(); export function tinted(src, key) { if (tints.has(key)) return tints.get(key); const [q, y] = sheet(src.width, src.height); y.drawImage(src, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#fff6e6'; y.fillRect(0, 0, q.width, q.height); tints.set(key, q); return q; }
function banner(text, c, h, f, X) { const Y = 402; for (const [x, a] of [[c, '#fff6e6'], [h, 'rgb(150,150,150)'], [f, '#000']]) { x.fillStyle = a; x.beginPath(); x.moveTo(X - 172, Y - 30); x.quadraticCurveTo(X, Y - 54, X + 172, Y - 30); x.lineTo(X + 158, Y + 4); x.lineTo(X + 172, Y + 40); x.quadraticCurveTo(X, Y + 16, X - 172, Y + 40); x.lineTo(X - 158, Y + 4); x.fill(); } for (const [x, a] of [[c, '#c08a3a'], [f, '#fff'], [h, 'rgb(190,190,190)']]) { x.fillStyle = a; x.font = '600 50px Fraunces,Georgia,serif'; x.textAlign = 'center'; x.fillText(text, X, Y + 6); } }
function merge(high, foil, glit) { const W = high.width, H = high.height, d = high.getContext('2d').createImageData(W, H), A = [high, foil, glit].map(k => k.getContext('2d').getImageData(0, 0, W, H).data); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = A[0][i]; d.data[i + 1] = A[1][i]; d.data[i + 2] = A[2][i]; d.data[i + 3] = 255; } return d; }
// The back of the cover: plain board that shows where the petals reach past it, with a few foil outlines.
export function paintInside(who, front, pic) {
  const V = COVERS[who], [col, c] = sheet(), [high, h] = sheet(), [foil, f] = sheet(), [glit] = sheet(); for (const x of [h, f, glit.getContext('2d')]) { x.fillStyle = '#000'; x.fillRect(0, 0, SW, SH); }
  c.save(); c.translate(0, SH); c.scale(1, -1); c.drawImage(front.col, 0, 0); c.restore(); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#e9d8c0'; c.fillRect(0, 0, SW, SH); c.globalCompositeOperation = 'source-over'; for (const x of [c, h, f]) x.translate(PAD, PAD);
  c.fillStyle = '#fbeedb'; c.beginPath(); c.roundRect(0, 0, CW, CH, 12); c.fill(); h.fillStyle = 'rgb(60,60,60)'; h.beginPath(); h.roundRect(0, 0, CW, CH, 12); h.fill(); const own = V.items.filter(i => !/fern|olive|eucalyptus|lavender|monstera|peony|ranunculus|gypsophila|berries|orchid|forget|tulip/.test(i[0])).sort((a, b) => b[4] - a[4]), P = [[200, 300, 290, -.2], [440, 390, 210, .3], [410, 170, 170, .1]];
  P.forEach(([x0, y0, s, t], i) => { const it = own[i], F = form(it[0] + ':' + it[1], pic(it[0] + ':' + it[1])); for (const [x, m, a] of [[c, F.col, .42], [h, F.high, .26], [f, F.foil, 1], [f, F.glit, .55]]) { x.save(); x.globalAlpha = a; if (m === F.glit) x.globalCompositeOperation = 'lighter'; x.translate(x0, y0); x.rotate(t); x.drawImage(m, -s / 2, -s / 2, s, s); x.restore(); } });
  for (const [X, Y, s] of [[90, 120, 14], [560, 250, 12], [90, 500, 12], [330, 540, 15], [570, 540, 11], [250, 90, 10]]) for (const [x, a] of [[f, '#fff'], [h, 'rgb(90,90,90)']]) { x.fillStyle = a; (X % 3 ? star(x, X, Y, s) : heart(x, X, Y, s)); x.fill(); } 
  return { col, map: merge(high, foil, glit) };
}

/* ---------- the envelopes ---------- */
export const EH = 430; // as wide as a card, less tall
// The same board, foil pattern and pressed petals as the card inside.
export function paintEnvelope(who, pic) {
  const V = COVERS[who], H = EH + PAD * 2, [col, c] = sheet(SW, H), [high, h] = sheet(SW, H), [foil, f] = sheet(SW, H), [glit, g] = sheet(SW, H), all = [c, h, f, g]; for (const x of [h, f, g]) { x.fillStyle = '#000'; x.fillRect(0, 0, SW, H); } for (const x of all) { x.translate(PAD, PAD); x.lineJoin = x.lineCap = 'round'; }
  const gray = v => `rgb(${round(v * 255)},${round(v * 255)},${round(v * 255)})`, body = x => { x.beginPath(); x.roundRect(0, 0, CW, EH, 16); }, cloud = n => { for (let i = 0; i < n; i++) { c.globalAlpha = .10; c.fillStyle = i % 2 ? V.two : '#fff4e0'; c.beginPath(); c.ellipse((i * 137.5) % CW, (i * 91.3) % EH, 60 + i % 40, 22 + i % 17, i, 0, TAU); c.fill(); } c.globalAlpha = 1; };
  // the back of the envelope with its foil pattern, and the two folds that meet in the middle
  body(c); c.fillStyle = V.bg; c.fill(); body(h); h.fillStyle = gray(.16); h.fill(); for (const x of all) { x.save(); body(x); x.clip(); } cloud(120); pattern(V.pat, d => { d(f); f.fillStyle = '#d8d8d8'; f.fill(); d(h); h.fillStyle = gray(.23); h.fill(); });
  const flap = (x, k = 0) => { x.beginPath(); x.moveTo(-20, -20); x.lineTo(CW + 20, -20); x.lineTo(CW + 20 - k, 10); x.lineTo(CW / 2 + 46, 238 - k); x.quadraticCurveTo(CW / 2, 274 - k, CW / 2 - 46, 238 - k); x.lineTo(-20 + k, 10); x.closePath(); };
  // the flap: a cream paper edge, a lighter ground and a foil line
  for (const [x, a] of [[c, '#fff6e6'], [h, gray(.36)], [f, '#000']]) { x.fillStyle = x.strokeStyle = a; x.lineWidth = 14; flap(x); x.fill(); x.stroke(); }
  c.save(); flap(c, 6); c.clip(); c.fillStyle = V.bg; c.fillRect(0, 0, CW, EH); c.fillStyle = '#fff6e6'; c.globalAlpha = .34; c.fillRect(0, 0, CW, EH); cloud(120); c.restore(); for (const [x, a] of [[f, '#fff'], [h, gray(.44)]]) { x.lineWidth = 6; x.strokeStyle = a; flap(x, 26); x.stroke(); }
  for (const [x, a] of [[c, '#fff6e6'], [f, '#000'], [h, gray(.20)]]) { x.lineWidth = 18; x.strokeStyle = a; body(x); x.stroke(); } for (const x of all) x.restore();
  // the stamp with the neighbour's face
  const W = 142, T = 160, turned = d => { for (const x of all) { x.save(); x.translate(540, 318); x.rotate(.09); d(x); x.restore(); } }, edge = x => { x.beginPath(); x.rect(-W / 2, -T / 2, W, T); }, inner = x => { x.beginPath(); x.roundRect(-W / 2 + 15, -T / 2 + 15, W - 30, T - 30, 5); };
  turned(x => { edge(x); x.fillStyle = x === c ? '#fffaf0' : x === h ? gray(.40) : '#000'; x.fill(); for (const [n, L, D, hor] of [[9, W, T, 1], [10, T, W, 0]]) for (let i = 0; i <= n; i++) for (const e of [-1, 1]) { const p = -L / 2 + i * L / n, q = e * D / 2; x.beginPath(); x.arc(hor ? p : q, hor ? q : p, 5.200, 0, TAU); x.fillStyle = x === c ? V.bg : x === h ? gray(.16) : '#000'; x.fill(); } inner(x); x.fillStyle = x === c ? folkById[who].bg : x === h ? gray(.30) : '#000'; x.fill(); if (x === f || x === h) { x.lineWidth = 4; x.strokeStyle = x === f ? '#fff' : gray(.46); x.stroke(); } });
  { const at = x => { x.translate(540, 318); x.rotate(.09); inner(x); x.clip(); x.rotate(-.09); x.translate(-540, -318); }; pressed(all.slice(0, 3).concat(g), pic, who, 540, 326, 142, .09, 0, at); }
  // petals over the corner, past the edge like on the card
  const leafy = V.items.filter(i => /fern|olive|eucalyptus|lavender|monstera/.test(i[0])), key = i => i[0] + ':' + i[1], L = key(leafy[0]), [big, ...rest] = V.items.filter(i => !leafy.includes(i) && !/gypsophila|forget|berries/.test(i[0])), small = rest.filter(i => i[4] < 200 && i[0] !== big[0]).sort((a, b) => b[4] - a[4]);
  for (const [x, y, t, s] of [[36, 268, -.7, 210], [128, 300, .1, 200], [214, 340, .75, 200], [250, 408, 1.350, 170]]) pressed(all, pic, L, x, y, s, t);
  pressed(all, pic, key(small.at(-1)), 24, 296, 120, -.4); pressed(all, pic, key(small[0]), 208, 398, 172, .3); pressed(all, pic, key(big), 88, 372, 248, -.1); pressed(all, pic, 'daisy:0', 606, 408, 108, .4);
  // the seal: gold foil with a pressed heart
  const X = CW / 2, Y = 238; for (const [x, a] of [[c, '#e6bd66'], [h, gray(.60)], [f, '#fff']]) { x.fillStyle = a; x.beginPath(); for (let i = 0; i <= 160; i++) { const t = i / 160 * TAU, q = 50 + 4 * cos(t * 16); x.lineTo(X + cos(t) * q, Y + sin(t) * q); } x.fill(); }
  h.lineWidth = 5; h.strokeStyle = gray(.44); h.beginPath(); h.arc(X, Y, 37, 0, TAU); h.stroke(); for (const [x, a] of [[c, '#c2465e'], [h, gray(.76)], [f, '#000'], [g, '#777']]) { x.fillStyle = a; heart(x, X, Y + 3, 23); x.fill(); }
  return { col, map: merge(high, foil, glit) };
}

/* ---------- light ---------- */
const VS = `#version 300 es
out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=vec2(p.x,1.-p.y); gl_Position=vec4(p*2.-1.,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uC,uM; uniform vec2 uS,uTilt; uniform vec3 uGold; uniform float uDim;
float hs(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
float H(vec2 p){ return texture(uM,p).r; }
float fib(vec2 p){ return vn(p*.22)*.5+vn(p*.55+9.)*.32+vn(vec2(p.x*.07,p.y*.5))*.3; } // paper tooth
void main(){ vec4 c=texture(uC,uv); if(c.a<.01){ o=vec4(0); return; } vec3 al=c.rgb/c.a; vec2 e=1.3/uS, px=uv*uS; vec4 m=texture(uM,uv); float h=m.r;
  vec2 g=vec2(H(uv+vec2(e.x,0.))-H(uv-vec2(e.x,0.)),H(uv+vec2(0.,e.y))-H(uv-vec2(0.,e.y)))*5.2; float f0=fib(px); g+=vec2(fib(px+vec2(1.2,0.))-f0,fib(px+vec2(0.,1.2))-f0)*.36*(1.-m.g*.6);
  vec3 N=normalize(vec3(-g,1.)), L=normalize(vec3(-.50+uTilt.x*1.1,-.62+uTilt.y*1.1,1.05)), Hh=normalize(L+vec3(0,0,1));
  float d=dot(N,L)/L.z, sh=0.; for(int i=1;i<10;i++){ float k=float(i); sh=max(sh,H(uv+L.xy*k*2.1/uS)-h-k*.021); } sh=smoothstep(.0,.16,sh);
  float ao=clamp((textureLod(uM,uv,4.2).r-h)*1.1,0.,.24);
  vec3 r=al*mix(1.,clamp(d,.45,1.45),.52)*(1.-ao)*mix(vec3(1.),vec3(.76,.66,.67),sh*.7); r+=pow(max(dot(N,Hh),0.),38.)*.10;
  vec2 cell=floor(px/1.9), rn=vec2(hs(cell),hs(cell+71.))*2.-1.; float sp=pow(max(0.,1.-length(rn*.95-(uTilt*1.6+N.xy*.6+vec2(-.2,-.3)))),5.)*hs(cell+13.);
  float band=.5+.5*sin((uv.x*1.3+uv.y*1.7)*5.+uTilt.x*5.+uTilt.y*4.+N.x*3.+N.y*3.); vec3 gold=mix(uGold*.52,uGold*1.12,band)*(.80+.34*hs(cell+5.))+vec3(1.,.94,.74)*sp*3.2; gold*=mix(1.,.72,sh)*(.75+.35*clamp(d,0.,1.4));
  r=mix(r,gold,smoothstep(.25,.7,m.g)); r+=mix(al,vec3(1.),.6)*sp*m.b*2.6*(1.-m.g);
  o=vec4(clamp(r*uDim,0.,1.),1.)*smoothstep(.35,.65,c.a); }`;
export class Press {
  constructor() {
    this.done = new Map(); const c = this.cv = document.createElement('canvas'), gl = this.gl = c.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false }); c.width = SW; c.height = SH; if (!gl) return; const p = this.p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); gl.useProgram(p); gl.bindVertexArray(gl.createVertexArray()); this.u = Object.fromEntries(['uC', 'uM', 'uS', 'uTilt', 'uGold', 'uDim'].map(k => [k, gl.getUniformLocation(p, k)]));
  }
  ink(plate) { const gl = this.gl; const had = this.done.get(plate); if (had) { this.done.delete(plate); this.done.set(plate, had); return had; } if (this.done.size > 5) { const [old, l] = this.done.entries().next().value; l.forEach(t => gl.deleteTexture(t)); this.done.delete(old); } const tex = [plate.col, plate.map].map(s => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, s === plate.col); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); gl.generateMipmap(gl.TEXTURE_2D); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t; }); this.done.set(plate, tex); return tex; }
  // Light a plate for this tilt and copy it onto a page canvas.
  print(plate, to, tx, ty, dim = 1) { const gl = this.gl, x = to.getContext('2d'); if (!gl) { x.drawImage(plate.col, 0, 0); return; } const tex = this.ink(plate), W = plate.col.width, H = plate.col.height; if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; } gl.viewport(0, 0, W, H); tex.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); const u = this.u; gl.uniform1i(u.uC, 0); gl.uniform1i(u.uM, 1); gl.uniform2f(u.uS, W, H); gl.uniform2f(u.uTilt, tx, ty); gl.uniform3f(u.uGold, .90, .68, .30); gl.uniform1f(u.uDim, dim); gl.drawArrays(gl.TRIANGLES, 0, 3); x.clearRect(0, 0, W, H); x.drawImage(this.cv, 0, 0); }
}
