// The menus' stickers and coins, pressed and lit exactly like the greeting cards.
// Only used by bake.js, which keeps the results as small pictures in assets/ui.
import { form, tinted, heart, Press } from './cards.js';

const { sin, cos, PI, round } = Math, TAU = PI * 2, K = 3; // K: picture pixels per page pixel
const WHITE = '#fffaf0';
const gray = v => `rgb(${round(v * 255)},${round(v * 255)},${round(v * 255)})`;
const box = (x, y, w, h, r) => c => c.roundRect(x, y, w, h, r), disc = (x, y, r) => c => c.arc(x, y, r, 0, TAU);
const scallop = (x, y, r, n, d) => c => { for (let i = 0; i <= 240; i++) { const t = i / 240 * TAU, q = r + d * cos(t * n); c.lineTo(x + cos(t) * q, y + sin(t) * q); } c.closePath(); };
const hearts = (x, y, s) => c => heart({ beginPath() { }, moveTo: (...a) => c.moveTo(...a), bezierCurveTo: (...a) => c.bezierCurveTo(...a) }, x, y, s);

class Piece {
  constructor(w, h, pad = 8) {
    this.w = w; this.h = h; this.pad = pad; this.W = round((w + pad * 2) * K); this.H = round((h + pad * 2) * K);
    this.all = [0, 1, 2, 3].map(i => { const k = document.createElement('canvas'); k.width = this.W; k.height = this.H; const x = k.getContext('2d', { willReadFrequently: true }); if (i) { x.fillStyle = '#000'; x.fillRect(0, 0, this.W, this.H); } x.scale(K, K); x.translate(pad, pad); x.lineJoin = x.lineCap = 'round'; return x; });
  }
  fill(path, colour, high, foil = 0) { [colour, gray(high), gray(foil)].forEach((v, i) => { const x = this.all[i]; x.fillStyle = v; x.beginPath(); path(x); x.fill(); }); return this; }
  line(path, w, colour, high, foil = 0) { [colour, gray(high), gray(foil)].forEach((v, i) => { const x = this.all[i]; x.strokeStyle = v; x.lineWidth = w; x.beginPath(); path(x); x.stroke(); }); return this; }
  gold(path, w = 1.6, high = .34) { return this.line(path, w, '#d9a441', high, 1); }
  clip(path, fn) { for (const x of this.all) { x.save(); x.beginPath(); path(x); x.clip(); } fn(); for (const x of this.all) x.restore(); return this; }
  // A flower or a vase as a die-cut sticker with a paper rim.
  stamp(key, pic, x0, y0, s, turn = 0, rim = 2.2, low = .8) { const F = form(key, pic), under = tinted(F.col, key); [F.col, F.high, F.foil, F.glit].forEach((m, k) => { const x = this.all[k]; x.save(); x.translate(x0, y0); x.rotate(turn); if (!k) for (let i = 0; i < 20; i++) x.drawImage(under, -s / 2 + cos(i / 20 * TAU) * rim, -s / 2 + sin(i / 20 * TAU) * rim, s, s); if (k === 1) x.globalAlpha = low; x.drawImage(m, -s / 2, -s / 2, s, s); x.restore(); }); return this; }
  // Lit, with its own soft shadow, as a canvas.
  print(press, shade = 1) {
    const [c, ...rest] = this.all, map = new ImageData(this.W, this.H), A = rest.map(x => x.getImageData(0, 0, this.W, this.H).data); for (let i = 0; i < map.data.length; i += 4) { for (let j = 0; j < 3; j++) map.data[i + j] = A[j][i]; map.data[i + 3] = 255; }
    const lit = document.createElement('canvas'), out = document.createElement('canvas'); for (const k of [lit, out]) { k.width = this.W; k.height = this.H; } press.print({ col: c.canvas, map }, lit, .1, .1, 1.03);
    const x = out.getContext('2d'); x.shadowColor = `rgba(74,38,26,${.32 * shade})`; x.shadowBlur = 4 * K * shade; x.shadowOffsetY = 2 * K * shade; x.drawImage(lit, 0, 0); return out;
  }
}
// The little pictures for each place.
const ICONS = {
  plots: (p, s, x, y) => { s('tulip:0', x - 6, y - 9, 28, -.25); s('daisy:0', x + 6, y - 8, 20, .1); p.fill(c => { c.moveTo(x - 11, y + 2); c.lineTo(x + 11, y + 2); c.lineTo(x + 8, y + 17); c.lineTo(x - 8, y + 17); }, '#dd8456', .42).fill(box(x - 13, y - 1, 26, 6, 2), '#ea9a6a', .55); },
  table: (p, s, x, y) => { for (const [h, a, b, z, t] of [['olive:0', -9, -8, 24, -.7], ['olive:0', 9, -8, 24, .7], ['peony:0', -6, -6, 19, 0], ['daisy:0', 7, -5, 17, 0], ['ranunculus:0', 0, -13, 16, 0]]) s(h, x + a, y + b, z, t); p.fill(c => { c.moveTo(x - 6, y + 1); c.lineTo(x + 6, y + 1); c.quadraticCurveTo(x + 13, y + 10, x + 7, y + 18); c.lineTo(x - 7, y + 18); c.quadraticCurveTo(x - 13, y + 10, x - 6, y + 1); }, '#f3d9d6', .5).gold(c => { c.moveTo(x - 6, y + 3); c.lineTo(x + 6, y + 3); }, 1.3, .6); },
  shop: (p, s, x, y) => { p.fill(box(x - 14, y - 4, 28, 20, 1.5), '#f8c7b0', .34).fill(box(x - 10, y + 3, 11, 8, 1), '#fff1cf', .26).fill(box(x + 4, y + 3, 7, 13, 1), '#9fcbb8', .42); for (let i = 0; i < 6; i++) p.fill(c => { const a = x - 17 + i * 5.67, w = 5.67; c.moveTo(a + .6 * (3 - i), y - 14); c.lineTo(a + w + .6 * (2 - i), y - 14); c.lineTo(a + w, y - 3); c.arc(a + w / 2, y - 3, w / 2, 0, PI); c.closePath(); }, i % 2 ? '#ffe9c4' : '#ec8c94', .5 + .04 * (i % 2)); },
  letters: (p, s, x, y) => p.fill(box(x - 16, y - 11, 32, 23, 2.5), '#f7cdc8', .36).fill(c => { c.moveTo(x - 15, y - 10.5); c.lineTo(x + 15, y - 10.5); c.lineTo(x, y + 3); c.closePath(); }, '#fbe0dc', .5).fill(hearts(x, y + 1.5, 5), '#d95c73', .7),
  flowers: (p, s, x, y) => { s('peony:0', x - 7, y - 4, 25, 0); s('daisy:0', x + 8, y - 6, 22, .2); s('ranunculus:0', x + 2, y + 9, 19, 0); },
  extras: (p, s, x, y) => { const d = '#e27a8b'; p.fill(c => { c.moveTo(x - 1, y); c.lineTo(x - 10, y + 16); c.lineTo(x - 4, y + 14); c.lineTo(x, y + 4); c.lineTo(x + 4, y + 14); c.lineTo(x + 10, y + 16); c.closePath(); }, d, .4); for (const q of [-1, 1]) p.fill(c => { c.moveTo(x, y - 2); c.bezierCurveTo(x + q * 6, y - 14, x + q * 18, y - 13, x + q * 16, y - 2); c.bezierCurveTo(x + q * 15, y + 6, x + q * 6, y + 5, x, y - 1); }, '#ee93a0', .52); p.fill(disc(x, y - 1.5, 3.8), d, .68); },
};

// heads: 'daisy:0' -> picture of a bloom. items: id -> the tray picture of everything that can be picked up.
// Furniture as die-cut stickers, wallpapers and floors as little cards. pieces and cards: name -> picture.
export function homely(pieces, cards) {
  const press = new Press(), out = {}; for (const id in pieces) out[id] = new Piece(84, 84, 6).stamp('item ' + id, pieces[id], 42, 42, 80).print(press);
  for (const id in cards) { const p = new Piece(84, 84, 6).fill(box(9, 9, 66, 66, 15), WHITE, .42); p.clip(box(13, 13, 58, 58, 11), () => p.all[0].drawImage(cards[id], 13, 13, 58, 58)); out[id] = p.print(press); } return out;
}
export function paper(heads, items) {
  const press = new Press(), out = {}, put = (name, p, shade) => { out[name] = p.print(press, shade); };
  for (const id in items) { const p = new Piece(84, 84, 6), t = items[id]; if (t.className === 'glass') p.fill(box(8, 6, 68, 72, 5), WHITE, .3).clip(box(11, 9, 62, 66, 3), () => { p.all[0].drawImage(t, 11, 9, 62, 66); }); else p.stamp('item ' + id, t, 42, 42, 80); put('i-' + id, p); }
  put('coin', new Piece(20, 20, 3).fill(scallop(10, 10, 9, 14, .5), '#ecc060', .45, .5).fill(hearts(10, 10.3, 3.9), '#8a5a1c', .3), .6);
  const sun = new Piece(20, 20, 3); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; sun.gold(c => { c.moveTo(10 + cos(a) * 6.8, 10 + sin(a) * 6.8); c.lineTo(10 + cos(a) * 9, 10 + sin(a) * 9); }, 1.8, .45); } put('sun', sun.fill(disc(10, 10, 5.4), '#f6c550', .5, .45), .6);
  for (const k in ICONS) { const p = new Piece(40, 40, 3); ICONS[k](p, (h, x, y, z, t) => p.stamp(h, heads[h], x, y, z, t, 1.4, 1), 20, 20); put('t-' + k, p, .6); }
  return out;
}
