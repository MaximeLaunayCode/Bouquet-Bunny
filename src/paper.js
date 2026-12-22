// The menus' scrapbook: torn paper, washi tape, stickers and gold seals, pressed and lit exactly like the greeting cards.
// Only used by bake.js, which keeps the results as small pictures in assets/ui.
import { form, tinted, heart, Press } from './cards.js';

const { sin, cos, PI, round } = Math, TAU = PI * 2, K = 3; // K: picture pixels per page pixel
const CREAM = '#fff6e6', WHITE = '#fffaf0', TAPES = ['#f3a9ae', '#a9bf93', '#c3aede', '#efc874', '#8fb6d6'], PASTEL = ['#f9d3cf', '#fbe3ae', '#dcd0ee', '#cfe3d2', '#cfe0ee'];
const gray = v => `rgb(${round(v * 255)},${round(v * 255)},${round(v * 255)})`;
const box = (x, y, w, h, r) => c => c.roundRect(x, y, w, h, r), disc = (x, y, r) => c => c.arc(x, y, r, 0, TAU);
const scallop = (x, y, r, n, d) => c => { for (let i = 0; i <= 240; i++) { const t = i / 240 * TAU, q = r + d * cos(t * n); c.lineTo(x + cos(t) * q, y + sin(t) * q); } c.closePath(); };
const hearts = (x, y, s) => c => heart({ beginPath() { }, moveTo: (...a) => c.moveTo(...a), bezierCurveTo: (...a) => c.bezierCurveTo(...a) }, x, y, s);
// A hand-torn edge around a box. s: which tear.
const torn = (x, y, w, h, s = 0, k = 1) => c => { const j = (t, a) => k * (1.1 * sin(t * .83 + s + a) + .7 * sin(t * .31 + s * 2 + a)); for (let i = 0; i <= w; i += 4) c.lineTo(x + i, y + j(i, 0)); for (let i = 4; i <= h; i += 4) c.lineTo(x + w + j(i, 2), y + i); for (let i = w; i >= 0; i -= 4) c.lineTo(x + i, y + h + j(i, 4)); for (let i = h - 4; i > 0; i -= 4) c.lineTo(x + j(i, 1), y + i); c.closePath(); };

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
  tape(x, y, w, h, colour, kind) {
    const edge = c => { for (let i = 0; i <= 6; i++) c.lineTo(x + (i % 2 ? 2.4 : 0), y + i * h / 6); for (let i = 6; i >= 0; i--) c.lineTo(x + w - (i % 2 ? 2.4 : 0), y + i * h / 6); c.closePath(); }; this.fill(edge, colour, .36);
    return this.clip(edge, () => {
      if (kind === 'stripes') for (let i = 0; i < w / 8 + 5; i++) this.fill(c => { const a = x + i * 8 - h * .5; c.moveTo(a, y + h); c.lineTo(a + 3, y + h); c.lineTo(a + 3 + h * .5, y); c.lineTo(a + h * .5, y); }, '#fff6e6aa', .38);
      if (kind === 'dots') for (let i = 0; i < w / 9; i++) for (let j = 0; j < h / 8; j++) this.fill(disc(x + 5 + i * 9 + (j % 2) * 4.5, y + 4 + j * 8, 1.6), CREAM, .4);
      if (kind === 'gold') for (let i = 0; i < w / 9; i++) this.fill(box(x + i * 9, y, 2, h, 0), '#e9b95c', .4, .8);
      if (kind === 'hearts') for (let i = 0; i < w / 13; i++) this.fill(hearts(x + 8 + i * 13, y + h / 2 + (i % 2 ? 3 : -3), 3.2), CREAM, .42);
      if (kind === 'edge') for (const e of [2.6, h - 4]) this.fill(box(x, y + e, w, 1.4, 0), '#e9b95c', .42, .85);
    });
  }
  // Lit, with its own soft shadow, as a canvas.
  print(press, shade = 1) {
    const [c, ...rest] = this.all, map = new ImageData(this.W, this.H), A = rest.map(x => x.getImageData(0, 0, this.W, this.H).data); for (let i = 0; i < map.data.length; i += 4) { for (let j = 0; j < 3; j++) map.data[i + j] = A[j][i]; map.data[i + 3] = 255; }
    const lit = document.createElement('canvas'), out = document.createElement('canvas'); for (const k of [lit, out]) { k.width = this.W; k.height = this.H; } press.print({ col: c.canvas, map }, lit, .1, .1, 1.03);
    const x = out.getContext('2d'); x.shadowColor = `rgba(74,38,26,${.32 * shade})`; x.shadowBlur = 4 * K * shade; x.shadowOffsetY = 2 * K * shade; x.drawImage(lit, 0, 0); return out;
  }
}
const seal = (p, x, y, r) => p.fill(scallop(x, y, r, 16, r * .06), '#ecc060', .45, .42).line(disc(x, y, r * .76), .9, '#a9762a', .3, .3);

// The little pictures on the labels of each place.
const ICONS = {
  plots: (p, s, x, y) => { s('tulip:0', x - 6, y - 9, 28, -.25); s('daisy:0', x + 6, y - 8, 20, .1); p.fill(c => { c.moveTo(x - 11, y + 2); c.lineTo(x + 11, y + 2); c.lineTo(x + 8, y + 17); c.lineTo(x - 8, y + 17); }, '#dd8456', .42).fill(box(x - 13, y - 1, 26, 6, 2), '#ea9a6a', .55); },
  table: (p, s, x, y) => { for (const [h, a, b, z, t] of [['olive:0', -9, -8, 24, -.7], ['olive:0', 9, -8, 24, .7], ['peony:0', -6, -6, 19, 0], ['daisy:0', 7, -5, 17, 0], ['ranunculus:0', 0, -13, 16, 0]]) s(h, x + a, y + b, z, t); p.fill(c => { c.moveTo(x - 6, y + 1); c.lineTo(x + 6, y + 1); c.quadraticCurveTo(x + 13, y + 10, x + 7, y + 18); c.lineTo(x - 7, y + 18); c.quadraticCurveTo(x - 13, y + 10, x - 6, y + 1); }, '#f3d9d6', .5).gold(c => { c.moveTo(x - 6, y + 3); c.lineTo(x + 6, y + 3); }, 1.3, .6); },
  shop: (p, s, x, y) => { p.fill(box(x - 14, y - 4, 28, 20, 1.5), '#f8c7b0', .34).fill(box(x - 10, y + 3, 11, 8, 1), '#fff1cf', .26).fill(box(x + 4, y + 3, 7, 13, 1), '#9fcbb8', .42); for (let i = 0; i < 6; i++) p.fill(c => { const a = x - 17 + i * 5.67, w = 5.67; c.moveTo(a + .6 * (3 - i), y - 14); c.lineTo(a + w + .6 * (2 - i), y - 14); c.lineTo(a + w, y - 3); c.arc(a + w / 2, y - 3, w / 2, 0, PI); c.closePath(); }, i % 2 ? '#ffe9c4' : '#ec8c94', .5 + .04 * (i % 2)); },
  letters: (p, s, x, y) => p.fill(box(x - 16, y - 11, 32, 23, 2.5), '#f7cdc8', .36).fill(c => { c.moveTo(x - 15, y - 10.5); c.lineTo(x + 15, y - 10.5); c.lineTo(x, y + 3); c.closePath(); }, '#fbe0dc', .5).fill(hearts(x, y + 1.5, 5), '#d95c73', .7),
  flowers: (p, s, x, y) => { s('peony:0', x - 7, y - 4, 25, 0); s('daisy:0', x + 8, y - 6, 22, .2); s('ranunculus:0', x + 2, y + 9, 19, 0); },
  greens: (p, s, x, y) => { s('olive:0', x - 6, y, 36, -.5); s('eucalyptus:0', x + 6, y, 36, .45); },
  extras: (p, s, x, y) => { const d = '#e27a8b'; p.fill(c => { c.moveTo(x - 1, y); c.lineTo(x - 10, y + 16); c.lineTo(x - 4, y + 14); c.lineTo(x, y + 4); c.lineTo(x + 4, y + 14); c.lineTo(x + 10, y + 16); c.closePath(); }, d, .4); for (const q of [-1, 1]) p.fill(c => { c.moveTo(x, y - 2); c.bezierCurveTo(x + q * 6, y - 14, x + q * 18, y - 13, x + q * 16, y - 2); c.bezierCurveTo(x + q * 15, y + 6, x + q * 6, y + 5, x, y - 1); }, '#ee93a0', .52); p.fill(disc(x, y - 1.5, 3.8), d, .68); },
  vase: (p, s, x, y) => p.fill(c => { c.moveTo(x - 6, y - 15); c.lineTo(x + 6, y - 15); c.lineTo(x + 4.5, y - 8); c.bezierCurveTo(x + 17, y - 2, x + 14, y + 12, x + 7, y + 16); c.lineTo(x - 7, y + 16); c.bezierCurveTo(x - 14, y + 12, x - 17, y - 2, x - 4.5, y - 8); c.closePath(); }, '#8fb6d6', .5).gold(c => { c.moveTo(x - 5, y - 11); c.lineTo(x + 5, y - 11); }, 1.4, .6).fill(hearts(x, y + 3, 5), CREAM, .62),
};

// heads: 'daisy:0' -> picture of a bloom. items: id -> the bench picture of everything that can be picked up.
export function paper(heads, items) {
  const press = new Press(), out = {}, put = (name, p, shade) => { out[name] = p.print(press, shade); };
  for (const id in items) { const p = new Piece(84, 84, 6), t = items[id]; if (t.className === 'glass') p.fill(box(8, 6, 68, 72, 5), WHITE, .3).clip(box(11, 9, 62, 66, 3), () => { p.all[0].drawImage(t, 11, 9, 62, 66); }); else p.stamp('item ' + id, t, 42, 42, 80); put('i-' + id, p); }
  const kinds = ['stripes', 'dots', 'gold', 'hearts'];
  for (let i = 0; i < 10; i++) put('photo-' + i, new Piece(86, 86, 10).fill(torn(1, 5, 84, 80, i * 1.7), WHITE, .26).fill(box(6, 11, 74, 69, 3), PASTEL[(i + 1) % 5], .18).tape(24, -3, 38, 14, TAPES[i % 5], kinds[(i + (i > 4)) % 4]));
  ['#a9bf93', '#f3a9ae', '#8fb6d6', '#c3aede'].forEach((c, i) => put('tape-' + i, new Piece(94, 28, 5).tape(0, 0, 94, 28, c, ['stripes', 'dots', 'gold', 'hearts'][i]), .7));
  TAPES.forEach((c, i) => put('bit-' + i, new Piece(46, 16, 5).tape(0, 0, 46, 16, c, kinds[i % 4]), .7));
  put('button', new Piece(120, 44, 8).tape(0, 0, 120, 44, '#cf566c', 'edge')); put('slip', new Piece(120, 60, 8).fill(torn(0, 0, 120, 60, 1), WHITE, .28)); put('label', new Piece(80, 18, 5).fill(torn(0, 0, 80, 18, 2, .5), WHITE, .4), .7);
  put('round', new Piece(42, 42, 7).fill(scallop(21, 21, 19, 16, 1.3), WHITE, .3).gold(disc(21, 21, 15.5), 1.4, .36)); put('dot', new Piece(34, 34, 5).fill(scallop(17, 17, 16, 12, 1.3), WHITE, .34)); put('dot-on', new Piece(34, 34, 5).fill(scallop(17, 17, 16, 12, 1.3), WHITE, .34).gold(disc(17, 17, 13.8), 1.7, .44));
  put('seal', seal(new Piece(28, 28, 5), 14, 14, 13)); put('count', new Piece(28, 28, 5).fill(scallop(14, 14, 12.6, 14, 1), WHITE, .4).line(disc(14, 14, 9.8), 1, '#e58a94', .34));
  put('coin', new Piece(20, 20, 3).fill(scallop(10, 10, 9, 14, .5), '#ecc060', .45, .5).fill(hearts(10, 10.3, 3.9), '#8a5a1c', .3), .6);
  const sun = new Piece(20, 20, 3); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; sun.gold(c => { c.moveTo(10 + cos(a) * 6.8, 10 + sin(a) * 6.8); c.lineTo(10 + cos(a) * 9, 10 + sin(a) * 9); }, 1.8, .45); } put('sun', sun.fill(disc(10, 10, 5.4), '#f6c550', .5, .45), .6);
  const ring = new Piece(24, 34, 0).fill(disc(12, 27, 3.4), '#c49a72', .06).line(c => c.ellipse(12, 15, 4.2, 12, 0, PI * .62, PI * 2.3), 2.6, '#d9a441', .5, 1); put('ring', ring, .5);
  for (const k in ICONS) { const p = new Piece(40, 40, 3); ICONS[k](p, (h, x, y, z, t) => p.stamp(h, heads[h], x, y, z, t, 1.4, 1), 20, 20); put('t-' + k, p, .6); }
  return out;
}
