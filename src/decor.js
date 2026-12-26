// Your shop as a home: what can stand in it, where it may stand, and what it costs. No drawing and no page access, like grow.js.
import { PAPERS } from './wrapping.js';
const { sin, cos, abs, min, max, hypot, round, PI } = Math;
// The rooms: half their width, back and front, floor and height. big says which one: 0 the small shop, 1 the bigger shop, 2 the tea room upstairs, 3 the wrapping room in the attic.
// Each room is measured from its own floor. STOREY: how much higher the tea room really stands. floorOf: how high each room does.
export const ROOM = { w: [2.1, 3.3, 3.3, 3.3], back: -2.4, front: 1.5, y: .16, h: 4.35 }, STOREY = 5.62, UP = 2, ATTIC = 3, half = big => ROOM.w[+big], floorOf = big => big === UP ? STOREY : big === ATTIC ? STOREY + 3.70 : 0;
// The attic stands under the roof. EAVES: how high its side walls are, roofAt: how high the roof is, x from the middle, headroom: what is left under it. ROUND: its window.
export const EAVES = 1.15, RIDGE = EAVES + 3.3 * .72, PITCH = (RIDGE - EAVES + .30) / 4.14, roofAt = x => RIDGE - abs(x) * PITCH, headroom = (x, big) => big === ATTIC ? roofAt(x) - .16 : tall(big), ROUND = { y: ROOM.y + 2.35, r: .55 };
export const tall = big => [ROOM.h, ROOM.h, 3.55, RIDGE - .16][+big];
const widest = h => (RIDGE - .28 - h) / PITCH; // how far from the middle something this high still fits under the roof

// kind: where it goes. floor, rug (under the others), top (on a table), wall, roof (along the attic's beams). w, d: half its size seen from above (on a wall: w, h around its middle). top: how high things stand on it.
// stay: part of every shop, it can be moved and recoloured but not put away. cosy: how much it warms the room.
const F = (name, price, level, w, d, h, o = {}) => ({ name, price, level, kind: 'floor', w, d, h, cosy: Math.max(1, round(price / 30)), ...o });
export const PIECES = {
  hutch: F('Flower shelves', 0, 1, 1.80, .52, 3.8, { stay: true, back: true, cosy: 0 }), counter: F('Counter', 0, 1, 1.12, .55, 1.75, { stay: true, cosy: 0 }), stand: F('Display table', 0, 1, .66, .66, .95, { stay: true, cosy: 0 }), window: F('Window', 0, 1, .92, .3, 1.04, { stay: true, kind: 'wall', cosy: 0 }),
  teabar: F('Tea cupboard', 0, 1, 1.08, .50, 2.85, { stay: true, back: true, cosy: 0 }),
  wrapping: F('Wrapping table', 0, 1, 1.45, .58, 1.42, { stay: true, back: true, cosy: 0 }), rolls: F('Paper rolls', 0, 1, .66, .16, .52, { stay: true, kind: 'wall', cosy: 0 }),
  chair: F('Chair', 40, 1, .32, .32, 1.3, { seats: [0] }), rug: F('Rug', 60, 1, 1.02, .70, .03, { kind: 'rug' }), fern: F('Fern', 40, 1, .32, .32, 1.1), picture: F('Picture', 50, 1, .32, .1, .39, { kind: 'wall' }),
  table: F('Tea table', 80, 2, .56, .56, .86, { top: .86 }), bucket: F('Flower bucket', 50, 2, .30, .30, .9), lamp: F('Lamp', 90, 2, .32, .32, 2.15), wreath: F('Wreath', 45, 3, .40, .1, .40, { kind: 'wall' }),
  cake: F('Cake', 60, 3, .26, .26, .6, { kind: 'top' }), tea: F('Tea for two', 45, 3, .32, .2, .25, { kind: 'top' }), armchair: F('Armchair', 120, 3, .70, .54, 1.3, { seats: [0] }), gifts: F('Presents', 55, 4, .48, .36, .9),
  crate: F('Sunflowers', 70, 4, .46, .38, 1.0), bookcase: F('Bookcase', 180, 5, .82, .24, 2.25, { top: 2.25 }), monstera: F('Monstera', 80, 5, .42, .42, 1.6), ledge: F('Flower ledge', 75, 6, .72, .2, .45, { kind: 'wall' }), sofa: F('Sofa', 220, 6, 1.08, .54, 1.25, { seats: [-.46, .46] }), cat: F('Sleepy cat', 300, 8, .50, .38, .45),
  lights: F('Fairy lights', 120, 12, 0, 0, 0, { kind: 'roof' }),
};
export const GOODS = Object.keys(PIECES).filter(id => !PIECES[id].stay);
// The colours a piece can wear, by number.
export const TONES = ['rose', 'sage', 'meadow', 'lemon', 'moon'];
// Wallpapers: flowers they flatter sell for more. Floors, and colours for the outside of the house.
export const WALLS = { rose: ['Roses', 0, 1, ['rose', 'peony', 'ranunculus', 'tulip']], stripes: ['Candy stripes', 90, 2, ['gerbera', 'dahlia', 'tulip', 'cosmos']], meadow: ['Daisies', 120, 3, ['daisy', 'cosmos', 'poppy', 'gypsophila']], gingham: ['Picnic', 140, 5, ['poppy', 'daisy', 'wheat', 'berries']], lemon: ['Lemons', 180, 6, ['sunflower', 'olive', 'gerbera', 'lily']], blue: ['Blue garden', 220, 8, ['forgetmenot', 'hydrangea', 'delphinium', 'anemone']], moon: ['Moonlight', 280, 10, ['lavender', 'aster', 'delphinium', 'orchid']] };
export const FLOORS = { honey: ['Honey boards', 0, 1], pale: ['Pale boards', 70, 2], rosy: ['Rose tiles', 100, 3], sage: ['Sage tiles', 100, 4], walnut: ['Walnut boards', 130, 5], clay: ['Sunny tiles', 160, 7], dusk: ['Dusk tiles', 200, 10] };
export const HOUSES = { rose: ['Rose house', 0, 1], meadow: ['Meadow house', 200, 4], lemon: ['Lemon house', 260, 6], moon: ['Moonlight house', 340, 10] };
export const SETS = { walls: WALLS, floor: FLOORS, house: HOUSES };
export const TASTE = .2, HURRY = .3, SNUG = 45; // what a flattering wallpaper adds to a price, how much sooner buyers come to a cosy shop, and how cosy is as cosy as it gets

/* ---------- what stands where ---------- */
// An item: {id, x, z, r: eighths of a turn, s: its colour}. On a wall, y instead of z.
const START = [[{ id: 'hutch', x: -.92, z: -1.82, r: 0, s: 0 }, { id: 'counter', x: 1.08, z: -.35, r: 0, s: 0 }, { id: 'window', x: 1.42, y: 2.42, r: 0, s: 0 }], [{ id: 'hutch', x: -1.42, z: -1.82, r: 0, s: 0 }, { id: 'counter', x: 1.95, z: -.75, r: 0, s: 0 }, { id: 'window', x: 1.40, y: 2.52, r: 0, s: 0 }, { id: 'stand', x: -.45, z: .30, r: 0, s: 0 }],
  [{ id: 'teabar', x: -1.75, z: -1.84, r: 0, s: 1 }, { id: 'window', x: .75, y: 2.5, r: 0, s: 1 }, { id: 'table', x: 1.25, z: -.10, r: 0, s: 1 }, { id: 'chair', x: 2.28, z: -.30, r: 7, s: 1 }],
  [{ id: 'wrapping', x: .65, z: -1.76, r: 0, s: 0 }, { id: 'rolls', x: -1.50, y: 1.48, r: 0, s: 0 }]];
export const furnish = big => START[+big].map(o => ({ ...o }));
export const sizeOf = (o, big) => { const p = PIECES[o.id]; return big ? p : o.id === 'hutch' ? { ...p, w: 1.08 } : o.id === 'counter' ? { ...p, w: .95 } : o.id === 'window' ? { ...p, w: .62, h: .92 } : p; };
const turn = o => (o.r || 0) * PI / 4, axes = a => [[cos(a), -sin(a)], [sin(a), cos(a)]];
const reach = (p, a) => [abs(cos(a)) * p.w + abs(sin(a)) * p.d, abs(sin(a)) * p.w + abs(cos(a)) * p.d];
// Do two turned rectangles on the floor touch? A little overlap is allowed, so a chair can be drawn up to a table.
function touch(a, p, b, q, slack = .05) { const A = axes(turn(a)), B = axes(turn(b)), d = [b.x - a.x, b.z - a.z], dot = (u, v) => u[0] * v[0] + u[1] * v[1]; for (const n of [...A, ...B]) if (abs(dot(d, n)) > p.w * abs(dot(A[0], n)) + p.d * abs(dot(A[1], n)) + q.w * abs(dot(B[0], n)) + q.d * abs(dot(B[1], n)) - slack) return false; return true; }
const over = (o, b, p) => { const [u, v] = axes(turn(b)), d = [o.x - b.x, o.z - b.z]; return abs(d[0] * u[0] + d[1] * u[1]) < p.w - .06 && abs(d[0] * v[0] + d[1] * v[1]) < p.d - .04; };
// The table an ornament stands on, and everything standing on a table.
export const under = (o, items) => PIECES[o.id].kind !== 'top' ? null : items.find(b => b !== o && PIECES[b.id].top && over(o, b, PIECES[b.id])) || null;
export const riders = (b, items) => PIECES[b.id].top ? items.filter(o => under(o, items) === b) : [];
// Bring an item back inside the walls.
export function inside(o, big) {
  const p = sizeOf(o, big), W = half(big), slant = big === ATTIC, low = (slant ? .80 : 1.24) + p.h; if (p.kind === 'roof') return { ...o, x: 0, z: 0 };
  if (p.kind === 'wall') { const x = clampTo(o.x, min(W - .04, slant ? widest(low + p.h) : W) - p.w); return { ...o, x, y: min(ROOM.y + headroom(abs(x) + p.w, big) - p.h - .12, max(ROOM.y + low, o.y)) }; }
  const [a, b] = reach(p, turn(o)); return { ...o, x: clampTo(o.x, min(W - .06, slant ? widest(p.h) : W) - a), z: p.back ? ROOM.back + p.d + .06 : min(ROOM.front - b - .06, max(ROOM.back + b + .10, o.z)) };
}
const clampTo = (v, m) => m <= 0 ? 0 : min(m, max(-m, v));
// May it stand here, among the others?
export function fits(o, items, big) {
  const p = sizeOf(o, big), at = inside(o, big); if (abs(at.x - o.x) + abs((at.z ?? at.y) - (o.z ?? o.y)) > .02) return false; if (p.kind === 'top' && !under(o, items)) return false; if (p.kind === 'roof') return big === ATTIC && !items.some(b => b !== o && b.id === o.id);
  if (big === ATTIC && (p.kind === 'top' ? PIECES[under(o, items).id].top + p.h > headroom(abs(o.x) + p.w, big) : p.kind === 'wall' && abs(o.x) < ROUND.r + p.w && abs(o.y - ROUND.y) < ROUND.r + p.h)) return false; // under the roof, and beside the round window
  for (const b of items) { if (b === o || PIECES[b.id].kind === 'roof') continue; const q = sizeOf(b, big);
    if (p.kind === 'wall' || q.kind === 'wall') { if (p.kind !== q.kind) { const [w, f, wp, fp] = p.kind === 'wall' ? [o, b, p, q] : [b, o, q, p]; if (fp.kind !== 'floor') continue; const [a, c] = reach(fp, turn(f)); if (f.z - c < ROOM.back + .32 && abs(w.x - f.x) < wp.w + a - .05 && w.y - wp.h < ROOM.y + fp.h - .10) return false; } else if (abs(o.x - b.x) < p.w + q.w - .04 && abs(o.y - b.y) < p.h + q.h - .04) return false; continue; }
    if (p.kind === q.kind && touch(o, p, b, q)) return false; }
  return true;
}
// The free place nearest to the middle of the room, or to where a piece stood before. Null if there is none.
export function freePlace(id, items, big, near = {}) {
  const p = PIECES[id], W = half(big), all = [], { x: X = 0, y: Y = 2.6, z: Z = .5, r = 0, s = 0 } = near, stood = big === ATTIC && p.kind === 'floor' ? items.filter(b => PIECES[b.id].kind === 'floor') : [];
  // The attic is seen from the front, so a new piece goes beside the others there, not before or behind them.
  const hides = o => stood.reduce((n, b) => n + max(0, p.w + PIECES[b.id].w - abs(o.x - b.x)), 0) * 1.6;
  const put = o => { o = inside({ id, r, s, ...o }, big); all.push([hypot((o.x - X) * .8, p.kind === 'wall' ? o.y - Y : o.z - Z) + hides(o), o]); };
  if (p.kind === 'roof') put({}); else if (p.kind === 'top') for (const b of items.filter(b => PIECES[b.id].top)) for (const [x, z] of [[0, 0], [.18, .12], [-.18, .12], [.2, -.12], [-.2, -.12]]) put({ x: b.x + x, z: b.z + z });
  else for (let x = -W; x <= W; x += .15) for (let j = 0; j <= 24; j++) put(p.kind === 'wall' ? { x, y: 1.4 + j * .12 } : { x, z: ROOM.back + j * .16 });
  return all.sort((a, b) => a[0] - b[0]).map(a => a[1]).find(o => fits(o, items, big)) || null;
}
// How far a visitor can walk in a straight line before a piece of furniture is in the way, from 0 to 1.
export function way(items, big, a, b, r = .30) { const N = 24, solid = items.filter(o => PIECES[o.id].kind === 'floor').map(o => [o, sizeOf(o, big)]); for (let i = 0; i <= N; i++) { const t = i / N, me = { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t }; if (solid.some(([o, p]) => touch(me, { w: r, d: r }, o, p, 0))) return max(0, i - 1) / N; } return 1; }

/* ---------- where guests sit ---------- */
const NEAR = 1.3, SEATS = 6; // how close to a table's middle a seat must be, and how many guests there can be
// Every seat drawn up to a table: where it is, which way it faces, and its table.
export function seats(items) { const out = [], tables = items.filter(o => o.id === 'table'); for (const o of items) for (const u of PIECES[o.id].seats || []) { const a = (o.r || 0) * PI / 4, x = o.x + u * cos(a), z = o.z - u * sin(a), t = tables.map(t => [hypot(t.x - x, t.z - z), t]).sort((a, b) => a[0] - b[0])[0]; if (t && t[0] < NEAR) out.push({ x, z, face: a, table: t[1], soft: o.id !== 'chair', cake: riders(t[1], items).some(r => r.id === 'cake') }); } return out.slice(0, SEATS); }
// A new chair is drawn up to a table where one more guest can sit, turned towards it and a little towards the visitor.
export function drawnUp(id, items, big) {
  const n = seats(items).length; if (!PIECES[id].seats || big !== UP) return null;
  for (const t of items.filter(o => o.id === 'table')) for (const far of [1.0, 1.1, 1.2, 1.3]) for (const [u, v, r] of [[1, -.1, 7], [-1, -.1, 1], [1, .25, 7], [-1, .25, 1], [.55, -.8, 7], [-.55, -.8, 1], [0, -1, 0], [.8, .6, 6], [-.8, .6, 2]]) { const l = hypot(u, v), o = inside({ id, x: t.x + u / l * far, z: t.z + v / l * far, r, s: t.s }, big); if (fits(o, items, big) && seats([...items, o]).length > n) return o; }
  return null;
}
// A way round the furniture from a to b, as points on the floor. A straight line if there is none.
export function walkway(items, big, a, b, r = .26) {
  const S = .2, W = half(big), nx = Math.ceil(2 * W / S), nz = Math.ceil((ROOM.front - ROOM.back) / S), at = i => [(i % nx + .5) * S - W, ROOM.back + (Math.floor(i / nx) + .5) * S], solid = items.filter(o => PIECES[o.id].kind === 'floor').map(o => [o, sizeOf(o, big)]), cell = p => max(0, min(nx - 1, Math.floor((p[0] + W) / S))) + nx * max(0, min(nz - 1, Math.floor((p[1] - ROOM.back) / S)));
  const from = cell(a), to = cell(b), shut = i => { const [x, z] = at(i); return hypot(x - b[0], z - b[1]) > .75 && hypot(x - a[0], z - a[1]) > .5 && solid.some(([o, p]) => touch({ x, z }, { w: r, d: r }, o, p, 0)); }, prev = new Map([[from, -1]]), open = [from];
  for (let n = 0; n < open.length && !prev.has(to); n++) { const i = open[n], x = i % nx, z = Math.floor(i / nx); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const X = x + u, Z = z + v, j = X + nx * Z; if (X < 0 || Z < 0 || X >= nx || Z >= nz || prev.has(j) || shut(j)) continue; prev.set(j, i); open.push(j); } }
  const line = []; if (prev.has(to)) for (let i = prev.get(to); i !== from && i > -1; i = prev.get(i)) line.unshift(at(i)); return [a, ...line.filter((_, i) => i % 2), b];
}

/* ---------- where bouquets are shown ---------- */
// The places in the order they are opened: four on the small shelves, the table that comes with the bigger shop, and the shelves' last column.
const SHELF = [[0, 0], [1, 0], [0, 1], [1, 1], null, [2, 0], [2, 1]], LEVELS = [.97, 2.40];
export const COLUMNS = big => big ? 3 : 2, SHELVES = LEVELS;
export function showSpot(k, items, big) {
  if (!SHELF[k]) { const t = items.find(o => o.id === 'stand') || START[1][3]; return { at: [t.x, ROOM.y + .97, t.z], size: .80 }; }
  const h = items.find(o => o.id === 'hutch') || START[+big][0], n = COLUMNS(big), w = (sizeOf(h, big).w - .08), [i, j] = SHELF[k]; return { at: [h.x - w + (2 * i + 1) * w / n, ROOM.y + LEVELS[j], h.z + (j ? -.18 : .02)], size: .66 };
}

/* ---------- the shop's looks, as they are saved ---------- */
export class Home {
  constructor(d, big) {
    Object.assign(this, { big, items: null, spare: {}, own: [], walls: 'rose', floor: 'honey', house: 'rose' }, d); if (!this.items) this.items = furnish(this.big);
    this.items = this.items.filter(o => PIECES[o.id]); for (const o of furnish(this.big)) if (PIECES[o.id].stay && !this.items.some(i => i.id === o.id)) this.items.push(o); for (const k in SETS) if (!SETS[k][this[k]]) this[k] = Object.keys(SETS[k])[0];
    if (this.up) this.up = new TeaRoom(this.up, this); if (this.attic) this.attic = new WrappingRoom(this.attic, this);
  }
  build() { return this.up ||= new TeaRoom(null, this); }
  raise() { return this.attic ||= new WrappingRoom(null, this); }
  get cosy() { return min(1, this.items.reduce((n, o) => n + PIECES[o.id].cosy, 0) / SNUG); }
  // The walls move apart. The shop's own things find new places, and whatever is now in their way is put aside. Returns how many.
  widen() { if (this.big) return 0; const tone = Object.fromEntries(this.items.map(o => [o.id, o.s])), mine = this.items.filter(o => !PIECES[o.id].stay); this.big = true; this.items = furnish(true).map(o => ({ ...o, s: tone[o.id] || 0 })); let n = 0; for (const o of [...mine.filter(o => PIECES[o.id].kind !== 'top'), ...mine.filter(o => PIECES[o.id].kind === 'top')]) { const at = fits(o, this.items, true) ? o : freePlace(o.id, this.items, true, o); if (at) this.items.push(at); else { this.spare[o.id] = (this.spare[o.id] || 0) + 1; n++; } } return n; }
  add(o) { this.items.push(o); return o; }
  putAway(o) { if (PIECES[o.id].stay) return false; for (const q of [o, ...riders(o, this.items)]) { this.items.splice(this.items.indexOf(q), 1); this.spare[q.id] = (this.spare[q.id] || 0) + 1; } return true; }
  takeOut(id) { const o = this.spare[id] > 0 && (drawnUp(id, this.items, this.big) || freePlace(id, this.items, this.big)); if (!o) return null; if (!--this.spare[id]) delete this.spare[id]; return this.add(o); }
  has(set, id) { return !SETS[set][id][1] || this.own.includes(set + ':' + id); }
  likes(id) { return WALLS[this.walls][3].includes(id); }
}
// The rooms upstairs are furnished like the shop. What is put away or bought for one floor can be used on the other, and the house has one colour.
class Upstairs extends Home {
  constructor(d, big, home, gifts) { super({ ...gifts, ...d }, big); Object.defineProperty(this, 'home', { value: home }); this.gifts = Object.entries(gifts).map(g => g.join(':')); }
  get spare() { return this.home?.spare; } get own() { return this.home?.own; } get house() { return this.home?.house; } set house(v) { if (this.home) this.home.house = v; }
  set spare(v) { } set own(v) { }
  has(set, id) { return super.has(set, id) || this.gifts.includes(set + ':' + id); }
}
export class TeaRoom extends Upstairs { constructor(d, home) { super(d, UP, home, { walls: 'stripes', floor: 'rosy' }); } get seats() { return seats(this.items); } }
// papers: the wrapping papers that hang there, by the names of wrapping.js.
export class WrappingRoom extends Upstairs { constructor(d, home) { super(d, ATTIC, home, { walls: 'meadow', floor: 'honey' }); this.papers = (d?.papers || ['rose']).filter(p => PAPERS[p]); } }
