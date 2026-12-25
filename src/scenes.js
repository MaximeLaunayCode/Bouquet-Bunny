// The places of the garden game, ready to draw: their camera, their light and everything standing in them.
import { greenhouse, shelf, firstThings, moreThings, binCorner, binsClosed, pottingCorner, cornerClosed, soilBin, basket, SPOTS as PLOTS, GATES, LEAVES, PLANTS, SEEDLINGS, BAY, BAYS, bayX } from './greenhouse.js';
import { paintSetTexture, DISPLAY, coins } from './sets.js';
import { walls, floor, shell, roof, street, doorstep, plotSign, STREET_PLANTS, PLOT, MAILBOX, GABLE } from './house.js';
import { furniture, ring, GROWN, CUPS } from './furniture.js';
import { teaSign, POT, DOOR, SIGN } from './tea.js';
import { atticWalls, atticShell, atticRoof, lights, wrapped, inPaper, SHOW, LIKE, FOOT, TOP, SPOT } from './attic.js';
import { PIECES, ROOM, STOREY, UP, ATTIC, floorOf, half, sizeOf, under, showSpot, way, walkway } from './decor.js';
import { critter, arm, leg } from './neighbours.js';
import { figure, trip, line, spotOn, leads, gap, toward, paceOf, PACE, SLOWEST, TALL } from './walking.js';
import { FOLK } from './folk.js';
import { Bouquet } from './bouquet.js';
import { RIBBONS } from './recipes.js';
import { Mesh } from './mesh.js';
import { STRIDE } from './renderer.js';
import { byId, put, upright } from './library.js';
import { rng, lin, lerp, smooth, norm, sub, len } from './math.js';

const { sin, cos, tan, PI, max, min, abs } = Math, WHITE = [0, 0, 0].map(() => [1, 1, 1]);
export const CLAY = ['#744b35', '#dd8456', '#ea9a6a'].map(lin), SPROUT = ['#7fa04a', '#8fb255', '#b4cf74'].map(lin);
let ready = false;
// Paint the walls' pictures and build the big models, once, on the first visit.
export async function prepare(R, room, logo) { if (ready) return; await document.fonts?.load('600 40px Fraunces').catch(() => { }); if (ready) return; ready = true; R.setTex = R.picture(paintSetTexture(room, logo)); build(R, 'greenhouse', greenhouse, 7); Object.entries({ firstThings, moreThings, binCorner, binsClosed, pottingCorner, cornerClosed }).forEach(([id, f], i) => build(R, id, f, 7 + i)); for (const pale of ['', '~']) { [0, 1, 2].forEach(n => { build(R, 'bin' + n + pale, soilBin(n, !!pale), 4 + n); build(R, 'shelf' + n + pale, shelf(n, !!pale), 8); }); build(R, 'basket' + pale, basket(!!pale), 6); } }
export const build = (R, id, f, seed, q = 1, dim = 0) => { if (R.models.has(id)) return; const make = q => { const m = new Mesh(q); f(m, rng(seed)); return m.pack(); }, m = make(q); R.addModel(id, dim ? [m, m, make(dim)] : [m]); }; // dim: the detail its shadow is drawn with
// home: how the shop looks now, from decor.js. Whatever it needs is built the first time it is seen.
export function prepareShop(R, home, people) { build(R, 'street', street, 7, 1, .45); build(R, 'coins', coins, 2); dress(R, home); people.forEach(f => needFolk(R, f)); build(R, 'arm', arm, 3, .62); build(R, 'leg', leg, 3, .62); }
// f: a neighbour from folk.js, built when they first live here.
export const needFolk = (R, f) => { for (const part of ['head', 'body']) build(R, part + ':' + f.id, critter(f, .036, part), 3, .62); };
export const isReady = () => ready;
const size = home => '~' + +home.big, model = (o, home) => 'f:' + o.id + (PIECES[o.id].stay ? '~' + +!!home.big : '') + (o.id === 'rolls' ? home.papers.join('+') : '') + ':' + (o.s || 0);
export function dress(R, home, house = home.house) {
  const b = home.big, z = size(home), roofs = (id, part) => build(R, id + z + house, roof(house, b, part), 7, 1, .45); if (!(b > 1)) { build(R, 'doorstep' + z, doorstep(b), 7, 1, .45); if (!b) build(R, 'plotSign', plotSign, 5); if (home.up) { roofs('band', 1); if (home.attic) build(R, 'loft' + house, atticRoof(house), 7, 1, .45); else { roofs('gable', 2); build(R, 'teaSign', teaSign, 5); } } else { roofs('roof', 0); if (b) build(R, 'teaSign', teaSign, 5); } }
  build(R, 'walls' + z + home.walls, b === ATTIC ? atticWalls(home.walls) : walls(home.walls, b), 7, 1, .45); build(R, 'floor' + z + home.floor, floor(home.floor, b), 7, 1, .45); build(R, 'shell' + z + house, b === ATTIC ? atticShell(house) : shell(house, b), 7, 1, .45);
  for (const o of home.items) if (o.id === 'lights') { build(R, 'lights', lights(true), 1); build(R, 'lights~', lights(false), 1); } else build(R, model(o, home), furniture(o.id, o.s || 0, b, home.papers), 3, 1, .45); for (const up of [home.up, home.attic]) if (up) dress(R, up, house);
}

// A handful of stems growing from one spot. g: how grown, 0 to 1. out(id, stem) receives each stem.
export function tuft(out, id, col, P, o) {
  const { size, n, h, g = 1, seed, wide, time = 0 } = o, sp = byId[id], c = smooth(.3, .8, g), pal = (sp.pal[col] || sp.pal[0]).lin.map((x, j) => c === 1 ? x : x.map((v, k) => lerp(SPROUT[j][k], v, sp.role === 'green' ? 1 : c)));
  for (let j = 0; j < n; j++) { const an = seed * 1.3 + j * PI * 2 / n + .5, sw = time ? sin(time * 1.1 + seed + j * 2) * .02 * h : 0, b = [P[0] + cos(an) * .14, P[1], P[2] + sin(an) * .12], q = [P[0] + cos(an) * wide + sw, P[1] + h * (1 - (j % 3) * .13), P[2] + sin(an) * wide * .7 + .05], up = len(sub(q, b)), f = norm([cos(an) * .35, 1, sin(an) * .35 + .42]); out(id, { root: b, c1: [b[0], b[1] + up * .36, b[2]], c2: q.map((v, k) => v - f[k] * up * .34), tip: q, axis: [1, 0, 0], len: max(.12, up), twist: an, scale: size, seed: seed * 3 + j, nod: (sp.nod || 0) * .8 * c, pal }); }
}
// Collects instances by model and hands them over as the renderer's batches, reusing its buffers.
export class Stage {
  constructor() { this.buf = new Map(); this.by = new Map(); this.add = (id, o) => { let l = this.by.get(id); if (!l) this.by.set(id, l = []); l.push(o); }; }
  clear() { for (const l of this.by.values()) l.length = 0; return this; }
  batches() { const out = []; for (const [id, l] of this.by) if (l.length) { let b = this.buf.get(id); if (!b || b.length < l.length * STRIDE) this.buf.set(id, b = new Float32Array(l.length * 2 * STRIDE)); l.forEach((o, i) => put(b, i, o)); out.push({ id, data: b, n: l.length }); } return out; }
}

/* ---------- greenhouse ---------- */
const fixed = {}, still = (set, plants, X = 0) => { if (fixed[set]) return fixed[set]; const l = fixed[set] = X == null ? [] : [[set, upright([X, 0, 0], WHITE)]]; X ||= 0; plants.map(([id, c, P, ...o]) => [id, c, [P[0] + X, P[1], P[2]], ...o]).forEach(([id, c, P, z, n, h], i) => { l.push(['planter', upright(P, CLAY, { scale: z })]); tuft((k, o) => l.push([k, o]), id, c, [P[0], P[1] + .7 * z, P[2]], { size: z * (byId[id].r > .5 ? .7 : .85), n, h, seed: i + 20, wide: .55 * z }); }); return l; };
// view: {x, half}, the middle and half the width of what can be seen. The places outside it are left out.
export const inView = (view, b, reach = 3.3) => abs(bayX(b) - view.x) < view.half + reach; // reach: how far a place stretches, wider with its potted plants
// own: {shelves, next: is a further shelf in sight, bins and corner: are they open}.
export function addGreenhouse(st, view, own) {
  const see = b => inView(view, b, 5), set = (id, b) => st.add(id, standing(id, bayX(b))), plants = (id, b) => { for (const [k, o] of still('plants:' + id, PLANTS[id].map(([s, c, P, ...q]) => [s, c, [P[0] + bayX(b), P[1], P[2]], ...q]), null)) st.add(k, o); };
  set('greenhouse', 1); if (see(1)) { set('firstThings', 1); for (let n = 0; n < own.shelves; n++) set('shelf' + n, 1); if (own.next) set('shelf' + own.shelves + '~', 1); if (own.shelves > 1) { set('moreThings', 1); plants('second', 1); } if (own.shelves > 2) plants('third', 1); }
  if (see(0)) { set(own.bins ? 'binCorner' : 'binsClosed', 0); if (own.bins) plants('bins', 0); } if (see(2)) { set(own.corner ? 'pottingCorner' : 'cornerClosed', 2); if (own.corner) plants('corner', 2); }
  [own.bins, own.corner].forEach((o, n) => { if (o) st.add('basket', upright(LEAVES[n], WHITE, { twist: n * 2 })); });
  if (own.corner && inView(view, 2)) SEEDLINGS.forEach(([x, y, z], i) => tuft(st.add, 'daisy', 0, [bayX(2) + x, y, z], { size: .3, n: 1, h: .35, g: .45, seed: i * 7 + 1, wide: .06 }));
}
const ROOT = .70, solid = new Map(), standing = (id, x) => { let o = solid.get(id + x); if (!o) solid.set(id + x, o = upright([x, 0, 0], WHITE)); return o; };
// Bins and baskets. has(i): is place i yours, sale(i): is it the next one to buy. pop(i): how far it has settled after a touch, 0 to 1.
export function addPlots(st, view, has, sale, pop) {
  PLOTS.forEach((p, i) => { if (p.kind === 'pot' || !inView(view, p.bay) || !(has(i) || sale(i))) return; const pale = has(i) ? '' : '~'; if (p.kind === 'basket') return st.add('basket' + pale, upright(p.at, WHITE, { scale: 1 + .06 * sin(pop(i) * PI * 2) * (1 - pop(i)), twist: i * 1.3 })); if (p.bin === 0 && i !== BED0) return; st.add('bin' + p.bin + pale, standing('bin' + p.bin, p.at[0] + (p.bin ? 0 : p.hw + .22))); });
}
const BED0 = PLOTS.findIndex(p => p.kind === 'bed');
// What grows in place i: three stems in a pot or a basket, one for each flower you will pick in a bed.
export function crop(out, i, id, col, g, n, time) {
  const P = PLOTS[i], sp = byId[id], wideHead = sp.r > .5, tall = sp.role === 'line' || sp.role === 'green', ripe = g >= 1 ? 1 + .025 * sin(time * 3 + i) : 1, up = smooth(0, .8, g), y = P.at[1] + ROOT;
  if (P.kind !== 'bed') return tuft(out, id, col, [P.at[0], y, P.at[2]], { size: lerp(.14, wideHead ? .62 : .76, smooth(.05, 1, g)) * ripe * (P.kind === 'pot' ? 1 : .92), n: 3, h: lerp(.10, tall ? 1.2 : 1.02, up) * (P.kind === 'pot' ? 1 : .8), g, seed: i, wide: lerp(.10, .40, smooth(0, .9, g)), time });
  const rnd = rng(i * 31 + 5), rows = 2, slim = !wideHead && sp.role === 'line'; if (slim) n *= 2; const per = Math.ceil(n / rows); // twice as many slim spikes, so their bed looks full too
  for (let j = 0; j < n; j++) { const back = j >= per, m = back ? n - per : per, u = ((j - (back ? per : 0) + .5) / m) * 2 - 1, dx = u * P.hw + (rnd() - .5) * .16, dz = (back ? -.62 : .52) * P.hd + (rnd() - .5) * .10, seed = Math.floor(rnd() * 60), k = .9 + rnd() * .2; tuft(out, id, col, [P.at[0] + dx, y, P.at[2] + dz], { size: lerp(.14, wideHead ? .56 : .70, smooth(.05, 1, g)) * ripe * (.92 + .16 * rnd()), n: 1, h: lerp(.10, (tall ? 1.12 : .94) * P.high * (back ? 1.12 : 1), up) * k, g, seed, wide: lerp(.05, .15, up), time }); }
}
/* ---------- the flower house ---------- */
const WARM = { glow: .35 }, here = upright([0, 0, 0], WHITE), lit = upright([0, 0, 0], WHITE, WARM), RED = [0, 0, 0].map(() => [1, .52, .50]), STEP = STREET_PLANTS.map(([id, c, P, z, n, h, wide], i) => { const l = []; tuft((k, o) => l.push([k, o]), id, c, P, { size: z, n, h, seed: i * 5 + 4, wide }); return l; }).flat();
export const EIGHTH = PI / 4;
// Where a piece stands: ornaments on their table, pictures on the wall, everything else on the floor.
export const placeOf = (o, items) => { const p = PIECES[o.id]; if (p.kind === 'wall') return [o.x, o.y, ROOM.back]; const t = under(o, items); return [o.x, ROOM.y + (t ? PIECES[t.id].top : p.kind === 'rug' ? 0 : .004), o.z]; };
// The leaves and flowers in a piece, and the cups on a tray.
export function lively(st, piece, P, a) { for (const [id, c, [x, y, w], s, n, h, wide] of GROWN[piece] || []) tuft(st.add, id, c, [P[0] + x * cos(a) + w * sin(a), P[1] + y, P[2] - x * sin(a) + w * cos(a)], { size: s, n, h, seed: x * 9 + 4, wide }); if (piece === 'tea') for (const cup of CUPS) st.add('teacup', cup(P)); }
// open: the roof is off and the street is cleared, to decorate. held: the piece in your hand, {o, ok: may it stand there}.
// far: the visitor stands beside the house and cannot look into its rooms.
export function addShop(st, home, { open = false, held = null, sign = false, far = false } = {}) {
  const z = size(home), { house } = home; st.add('street', here); addRoom(st, home, house, held, 0, far);
  if (!open) { if (home.up) { st.add('band' + z + house, here); addRoom(st, home.up, house, null, STOREY, far); if (home.attic) { addRoom(st, home.attic, house, null, floorOf(ATTIC), far); st.add('loft' + house, at(floorOf(ATTIC))); } else { st.add('gable' + z + house, at(GABLE)); if (sign) st.add('teaSign', at(GABLE)); } } else { st.add('roof' + z + house, here); if (sign && home.big) st.add('teaSign', here); } if (far) return; st.add('doorstep' + z, here); if (home.big) for (const [id, o] of STEP) st.add(id, o); else if (sign) st.add('plotSign', here); }
}
const high = new Map(), at = (y, lit) => { const k = y + (lit ? '*' : ''); let o = high.get(k); if (!o) high.set(k, o = upright([0, y, 0], WHITE, lit ? WARM : {})); return o; }; // standing in the middle, y up
// One floor with everything standing in it. dy: how high it is.
function addRoom(st, home, house, held, dy = 0, far = false) {
  const z = size(home), warm = (id, o = dy ? at(dy, true) : lit) => st.add(id, o); st.add('shell' + z + house, dy ? at(dy) : here); if (far) return; warm('walls' + z + home.walls); warm('floor' + z + home.floor);
  for (const o of home.items) {
    if (o.id === 'lights') { st.add(dy ? 'lights' : 'lights~', at(dy, true)); continue; }
    const mine = held?.o === o, P = placeOf(o, home.items); P[1] += dy; const a = (o.r || 0) * EIGHTH, pal = mine && !held.ok ? RED : WHITE; if (mine && held.up) P[1] += held.up; warm(model(o, home), upright(P, pal, { twist: -a, glow: mine ? .8 : .35 }));
    lively(st, o.id, P, a);
    if (mine && PIECES[o.id].kind !== 'wall') st.add('ring:' + o.id, upright([o.x, PIECES[o.id].kind === 'top' ? P[1] - (held.up || 0) : ROOM.y, o.z], WHITE, { twist: -a, scale: 1 }));
  }
}
export const ringFor = (R, o, big) => { const p = sizeOf(o, big); build(R, 'ring:' + o.id, ring(p.w, p.d), 1); };
// f: {w, h, wide: a computer's screen, bench: height taken at the bottom, top}, look: how far the visitor leans left/right and up/down.
const FRAME = { greenhouse: [[-.25, 8, 3.02], [-.55, 8, 3.02]], shop: [[-1.1, 9.6, 3.15], [-.7, 8.5, 4]], shopBig: [[-1.1, 11.4, 3.95], [-.7, 9.3, 5]], room: [[-1.0, 5.4, 2.42], [-1.1, 5.2, 3]], roomBig: [[-1.0, 5.4, 3.60], [-1.1, 5.2, 4]], shopTall: [[-1.1, 15.2, 3.95], [-.8, 13.2, 5]], shopAttic: [[-1.1, 15.6, 3.95], [-.8, 14.7, 5]], wrap: [[-.4, 3.75, 2.1], [-.5, 3.9, 3]], street: [[-2.6, 9.8, 2.75], [-2.6, 9.8, 2.75]], yard: [[-2.3, 8.2, 2.85], [-2.3, 8.2, 2.85]], cart: [[-1.55, 5.0, 2.12], [-1.2, 5.0, 3]], terrace: [[-1.5, 5.9, 2.72], [-1.2, 5.9, 3.4]], end: [[-1.9, 10.1, 3.2], [-1.9, 10.1, 3.2]], winter: [[-1.5, 6.5, 2.5], [-1.0, 7.4, 3.6]] }; // [bottom, top, half width], on a phone and on a wide screen
const BESIDE = ['cart', 'terrace', 'winter'], LENS = { greenhouse: [.44, .15], shop: [.56, .12], room: [.56, .44], wrap: [.56, .24], cart: [.56, .20], terrace: [.56, .17], winter: [.56, .16] }; // how wide each view is, and how far down it looks
// tall: how many floors the house has above the shop. x: how far the visitor has walked along the greenhouse or the street, or where the wrapping table stands. off: how far they are from the shop to what stands beside it, 0 to 1: the terrace if east, the flower cart if not. past: how far from the terrace to the winter garden behind it, 0 to 1. all: a wide screen that shows the whole street, as wide as it is. Returns half the width that can be seen.
export function setCam(R, place, f, look, x = 0) {
  const pc = f.wide, [fov, tip] = LENS[place], asp = f.w / f.h, own = FRAME[place + (place === 'wrap' || BESIDE.includes(place) ? '' : f.tall && place === 'shop' ? f.tall > 1 ? 'Attic' : 'Tall' : f.big ? 'Big' : '')][+pc], [y0, y1, X0] = f.off ? own.map((v, i) => lerp(lerp(v, FRAME[f.east ? 'yard' : 'street'][+pc][i], f.off), FRAME.end[+pc][i], f.past || 0)) : own;
  const X = place === 'greenhouse' ? min(ALL, max(X0, (y1 - y0) * .75 * asp)) : f.all ? max(X0, f.all) : X0, H = y1 - y0, D = max(H / (1 - f.top - f.bench), 2 * X / asp) / 2 / tan(fov / 2) * (f.closer ?? 1) + 1.2, p = tip + look[1], T = [x, (y0 + y1) / 2, 0], y = look[0];
  R.camera([x + sin(y) * cos(p) * D, T[1] + sin(p) * D, cos(y) * cos(p) * D], T, fov, asp, [0, -(f.bench - f.top)]);
  return (D - 1.2) * tan(fov / 2) * asp;
}
export const ALL = 10.7, STREET = [[0, 10.3], [3.6, 12.9]]; // half the width of all three places in the greenhouse. The middle of the street and half its width, up to the terrace and up to the winter garden
const near = x => smooth(.3, 1, x / BAY); // the lamp steps back from the hanging baskets
// tall: how many floors the house has above the shop.
export const setLight = (place, look, calm, view, tall) => ({ look: { ...look, light: look.light.map((v, i) => lerp(v, [.62, .55, .72][i], look.night)) }, yaw: 0, room: true, disc: -50, set: [0, .1, 14, 1], dapple: 1 - look.night, lampP: [0, 6.9, 1.6, 1], lampC: [4.6, 3, 1.5].map(v => v * look.night), beam: .2 * (1 - look.night) * (1 - (look.rain || 0)), motes: calm ? 0 : 60, focus: [0, 3.6, .2], shadowR: 7.2, ...(place === 'greenhouse' && { set: [0, .1, 22, 1], lampP: [view.x, lerp(6.9, 7.6, near(view.x)), lerp(1.6, 3.8, near(view.x)), 1], focus: [view.x, 3.6, .2], shadowR: view.half > 5.2 ? 11.6 : 7.4 }), ...(place !== 'greenhouse' && { set: [0, -1.5, 34, 1], lampP: [0, 3.9, 1.0, 1], lampC: [6.4, 4.1, 2.0].map(v => v * look.night), beam: .14 * (1 - look.night) * (1 - (look.rain || 0)), focus: [0, place === 'room' ? 2 : 3.6, 0], shadowR: place === 'room' ? 6.2 : 7.4 }), ...(tall && place === 'shop' && { lampP: [0, 8.3, 2.6, 1], lampC: [7.6, 4.9, 2.4].map(v => v * look.night), focus: [0, 5.6, 0], shadowR: 9.6 }), ...(tall > 1 && place === 'shop' && { lampP: [0, 9.0, 4.6, 1], lampC: [11.4, 7.3, 3.6].map(v => v * look.night), focus: [0, 6.6, 0], shadowR: 11 }), ...(view.lot && place === 'shop' && beside(view, tall, look.night)), ...(place === 'cart' && { lampP: [CART_AT[0] + .3, 2.9, 3.4, 1], focus: [CART_AT[0], 2.4, .4], shadowR: 6.6 }), ...(place === 'terrace' && { lampP: [TERRACE_AT[0] + .3, 2.7, 4.2, 1], lampC: [3.2, 2.05, 1.0].map(v => v * look.night), focus: [TERRACE_AT[0], 2.8, .3], shadowR: 7 }), ...(place === 'winter' && { lampP: [WINTER_AT[0] + .3, 3.6, 4.6, 1], lampC: [3.8, 2.45, 1.2].map(v => v * look.night), focus: [WINTER_AT[0], 2.8, .3], shadowR: 7 }), ...(place !== 'greenhouse' && view.half && { set: behind(view) }) });
// The street with the flower cart and the terrace. view: {x, half, lot: are they there, walks: the visitor walks from one to the next, off: how far from the shop, 0 to 1, east: towards the terrace, past: how far from there to the winter garden}.
export const CART_AT = [-6.3, 0, .55], TERRACE_AT = [6.75, 0, .25], WINTER_AT = [13.2, 0, .25];
// The garden behind it all, a painting that repeats itself beyond its edges: past the terrace it comes along, and a view of the whole street gets a wider one.
const behind = v => v.half > 13.5 && v.x > 1 ? [v.x, -1.5, 46, 1] : [max(0, v.x - TERRACE_AT[0]) * .9, -1.5, 34, 1];
const beside = (v, tall, night) => v.walks ? { ...(v.east && { lampC: [6.4, 4.1, 2.0].map(c => c * night * lerp(1, lerp(.5, .6, v.past), v.off)) }), focus: [v.x, lerp([3.8, 5.6, 6.6][tall], v.east ? 3.4 : 4.2, v.off), 0], shadowR: lerp([9, 9.6, 11][tall], 9, v.off), lampP: [v.x, lerp([3.9, 8.3, 9.0][tall], v.east ? lerp(2.7, 3.6, v.past) : 3.4, v.off), lerp(lerp([1.0, 2.6, 4.6][tall], 4.1, v.off), 4.8, v.past || 0), 1] } : { focus: [v.x, [3.8, 5.6, 6.6][tall], 0], shadowR: v.x > 1 ? 17.5 : 14.5 };

/* ---------- buyers and bouquets ---------- */
// A displayed bouquet: arranged once, then drawn as one group at any place and size. A wrapped one stands in its paper, without its vase and what lay beside it.
const shown = new WeakMap();
export function showpiece(b, vase, paper) {
  let o = shown.get(b); if (o) return o; const seen = b; const { wrap } = b; if (wrap) { paper(wrap); b = { ...b, vase: LIKE, rb: null, items: b.items.filter(i => !byId[i.id]?.table) }; } vase(b.vase); const B = new Bouquet(); B.load(b, true); const rb = RIBBONS.find(r => r[0] === b.rb && r[2]); B.ribbon = rb ? lin(rb[2]) : null; if (wrap) B.paper = inPaper, B.show = SHOW; B.settle(wrap ? 90 : 40); B.pop = 1; let hi = B.rimY, wd = .9; for (const i of B.items) { hi = max(hi, i.p[1] + i.s.r); wd = max(wd, Math.hypot(i.p[0], i.p[2]) + i.s.r * .8); }
  const girth = wrap ? FOOT : max(...B.vase.wall), batches = B.batches(), skirt = B.skirt(); if (wrap) { batches.splice(batches.findIndex(x => x.id === 'v:' + LIKE), 1, { id: 'wrap:' + wrap, data: PAPER1, n: 1 }); skirt.bow = [0, 0, 0, 0]; } // held: its size in a neighbour's arms, as wide as the hug
  o = { size: min(DISPLAY, 2.02 / hi, .98 / wd), girth, wide: wd, held: min(.31 / girth, 1.7 / hi), g: { yaw: .2, wrap: !!wrap, batches, rimY: B.rimY, ...skirt, rimR: B.vase.rim[0], baseR: B.vase.base ?? B.vase.rim[0], blooms: { ...B.blooms() } } }; shown.set(seen, o); return o;
}
const PAPER1 = new Float32Array(STRIDE); put(PAPER1, 0, upright([0, 0, 0], WHITE, { glow: .2 }));
// The papers are built when they are first needed. The bouquet on the wrapping table: where it stands.
export const needPaper = (R, id) => build(R, 'wrap:' + id, wrapped(id), 3, 1, .5);
export const benchSpot = (room, dy) => { const o = room.items.find(o => o.id === 'wrapping'); return [o.x + SPOT[0], dy + ROOM.y + TOP, o.z + SPOT[1]]; };
let long = false; export const lengthen = v => { long = v; }; // is the whole street in the picture, up to the winter garden? Then nobody may appear at its old end
export const COME = 12, GO = 12.5; // the most seconds a buyer takes to walk up, and to leave
const FUR = Object.fromEntries(FOLK.map(f => [f.id, lin(f.f)])), STOP = 1.5, OFF = 1.7; // STOP: how long before the sale they stand at the shelf, OFF: how long after it they set off
const walk = (st, id, x, y, z, o) => figure(st, id, FUR[id], { at: [x, y, z], ...o });
const rate = (f, t) => gap(f(t - .05), f(t + .05)) / .1;
// The way in from the street to the shelf: past the buckets, over the doorstep, and as near as the furniture allows. A line on the floor.
const paths = new WeakMap();
function pathTo(k, home) {
  let c = paths.get(home); const key = home.big + '/' + long + home.items.map(o => [o.id, o.x, o.z, o.r].join()).join(); if (c?.key !== key) paths.set(home, c = { key }); if (c[k]) return c[k];
  const P = showSpot(k, home.items, home.big).at, from = !long && (P[0] > 0 || (P[0] === 0 && k > 2)) ? 1 : -1, door = max(-1.1, min(1.1, P[0] * .6)), A = [door, 1.35], goal = [P[0], max(P[2] + 1.02, ROOM.back + 1.3)], u = goal[1] < A[1] ? way(home.items, home.big, A, goal) : 0, end = [lerp(A[0], goal[0], u), lerp(A[1], goal[1], u)];
  const via = [[from * 10.5, 3.7], [door + from * .9, 3.45], [door, 2.7], A, end], pts = []; for (let i = 0; i < via.length - 1; i++) for (let j = 0; j < 12; j++) { const t = j / 12, [a, b, d, e] = [via[max(0, i - 1)], via[i], via[i + 1], via[min(via.length - 1, i + 2)]]; pts.push([0, 1].map(n => .5 * (2 * b[n] + (d[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * d[n] - e[n]) * t * t + (3 * b[n] - a[n] - 3 * d[n] + e[n]) * t ** 3))); } pts.push(end);
  return c[k] = { ...line(pts), P, from, look: Math.atan2(P[0] - end[0], P[2] - end[1]) };
}
const step = z => ROOM.y * smooth(1.95, 1.55, z), skip = z => .09 * sin(PI * max(0, min(1, (2.05 - z) / .6))); // up over the doorstep, with a little hop
// The buyer of place k, t seconds after the sale (negative: on the way), and o, the bouquet from showpiece(). Returns the bouquet's place, size and turn while it is carried off.
export function buyer(st, k, who, t, o, home) {
  const path = pathTo(k, home), { P, L } = path, v = PACE * paceOf(who);
  if (t < 0) {
    const go = trip(L, v, 0, .9), T = t + STOP + go.T; if (T < 0) return null; const d = go.at(T), [x, z] = spotOn(path, d), aim = t => toward(leads(path, go.at(t + STOP + go.T)), path.look, smooth(-2.1, -1.2, t)), how = go.how(T), end = leads(path, L);
    // They come to a halt, look the bouquet over and reach out for it.
    walk(st, who, x, step(z), z, { yaw: aim(t), look: aim(t + .25), how, far: d, turns: abs(gap(end, path.look)) * smooth(-2.1, -1.2, t), spin: rate(aim, t), time: t, lift: skip(z) * how, reach: smooth(-.45, 0, t), bow: .10 * smooth(-1.2, -.7, t) + .08 * smooth(-.45, 0, t) }); return null;
  }
  const go = trip(L, v * .92, .7, 0), T = t - OFF; if (T > go.T) return null; const d = go.at(T), [x, z] = spotOn(path, L - d), how = go.how(T), lift = smooth(0, .8, t), first = leads(path, L) + PI;
  // With the bouquet in both paws they turn to the visitor, hop for joy, and walk home beside it, still glancing back now and then.
  const aim = t => toward(toward(path.look, 0, smooth(.55, 1.35, t)), leads(path, L - go.at(t - OFF)) + PI, smooth(OFF - .1, OFF + .7, t)), yaw = aim(t), up = step(z), joy = max(0, sin(PI * (t - 1.2) / .36)) * +(t > 1.2 && t < 1.56) * .10;
  const aside = min(.42, .5 * o.wide * o.held) * path.from * smooth(.8, 1.6, t), put = walk(st, who, x, up, z, { yaw, look: toward(aim(t + .25), 0, .45 * smooth(OFF + .4, OFF + 1.2, t)), how, far: d, turns: abs(gap(path.look, 0)) * smooth(.55, 1.35, t) + abs(gap(0, first)) * smooth(OFF - .1, OFF + .7, t), spin: rate(aim, t), time: t, lift: skip(z) * how + joy, hold: 1, aside, reach: 1 - smooth(0, .7, t), bow: .18 * (1 - smooth(0, .6, t)) });
  const at = put([aside, .286, .23 + o.girth * o.held / TALL]); return { at: [lerp(P[0], at[0], lift), lerp(P[1], at[1], lift) + sin(lift * PI) * .3, lerp(P[2], at[2], lift)], size: lerp(o.size, o.held, lift), yaw: o.g.yaw + yaw * lift };
}
// A guest of the tea room comes in by the door upstairs, walks round the furniture and sits down. t: seconds since then; gone: seconds since they paid, if they did. dy: how high the room is.
const routes = new WeakMap(), INDOORS = 1.35, SIT = .42, RISE = .6;
function route(seat, room) { let c = routes.get(room); const key = room.items.map(o => [o.id, o.x, o.z, o.r].join()).join(), id = seat.x + ',' + seat.z; if (c?.key !== key) routes.set(room, c = { key }); return c[id] ||= line([[DOOR[0] + .5, DOOR[1]], ...walkway(room.items, UP, [DOOR[0] - .5, DOOR[1]], [seat.x, seat.z])]); }
export const leaveTime = (seat, room) => wayTime(route(seat, room), INDOORS);
export function guest(st, g, seat, room, t, gone, dy, time) {
  const side = Math.atan2(sin(seat.face), cos(seat.face)), y = dy + ROOM.y; if (!sitter(st, g.who, route(seat, room), { at: [seat.x, y, seat.z], face: abs(side) > 1.8 ? seat.face : max(-1.1, min(1.1, side * .55)) }, t, gone, time) || !g.end || gone != null) return;
  const { table } = seat, d = Math.atan2(seat.x - table.x, seat.z - table.z) + .35; st.add('teacup', upright([table.x + sin(d) * .30, y + PIECES.table.top + .02, table.z + cos(d) * .30], byId.teacup.pal[g.seat % byId.teacup.pal.length].lin, { scale: .62, twist: g.seat }));
}
// Somebody walks along the line p to a chair, sits down, and goes the same way back. chair: {at, face, pace, floor(z): how high the ground is on the way, aside: how far to the side they hold what they carry}. Returns whether they are sitting.
// done(put, up): called while they leave, to place what they carry. up: how far they have stood up.
export function sitter(st, who, p, chair, t, gone, time, done) {
  if (t < 0) return false; const out = gone != null, { at: [X, Y, Z], face, pace = INDOORS, floor = () => Y, aside = 0 } = chair, go = trip(p.L, pace * paceOf(who), out ? .4 : .2, out ? 0 : .6), T = out ? gone - RISE : t; if (out && T > go.T) return false; const down = out ? 1 - smooth(0, RISE, gone) : smooth(go.T, go.T + RISE, t), hold = done ? 1 - down : 0, arms = { hold, aside: aside * hold }; let put;
  if (down > 0) { const yaw = toward(leads(p, p.L) + (out ? PI : 0), face, down); put = walk(st, who, X, Y + SIT * down, Z, { yaw, look: toward(yaw, 0, .35 * down), time, sit: down, ...arms, lift: sin(down * PI) * .14, bow: .05 * sin(down * PI) }); }
  else { const at = t => out ? p.L - go.at(t) : go.at(t), aim = t => leads(p, at(t)) + (out ? PI : 0), [x, z] = spotOn(p, at(T)); put = walk(st, who, x, floor(z), z, { yaw: aim(T), look: aim(T + .25), how: go.how(T), far: go.at(T), spin: rate(aim, T), time, ...arms }); }
  if (out) done?.(put, 1 - down); return down === 1 && !out;
}
export const wayTime = (p, pace) => RISE + trip(p.L, pace * SLOWEST, .4, 0).T; // how long the slowest of them takes to leave
// Where things to tap are upstairs: the teapot, and above a guest's head.
export const potSpot = (room, dy) => { const o = room.items.find(o => o.id === 'teabar'); return [o.x + POT[0], dy + ROOM.y + POT[1], o.z + POT[2]]; }, guestSpot = (seat, dy) => [seat.x, dy + ROOM.y + SIT + .9, seat.z];
// Somebody standing about in a room, turned a little towards what they look at.
export const visitor = (st, id, [x, z], dy, time) => walk(st, id, x, dy + ROOM.y, z, { yaw: x > 0 ? -.3 : .3, look: x > 0 ? -.05 : .05, time });
// Somebody strolls past now and then, stops to admire the shelves and walks on.
// people: who lives here, newest: somebody who has just moved in comes by first.
let walks = null; const END = 10, stroll = (now, people, newest) => { const all = long ? 38 : 26, slot = Math.floor(now / 1000 / all), t = now / 1000 - slot * all, h = (slot * 7919) % 97, id = (walks?.slot === slot ? walks : walks = { slot, id: newest || people[h % people.length].id }).id, dir = h % 2 ? 1 : -1, stop = (h % 5 - 2) * .9, v = PACE * .95 * paceOf(id), [A, B] = long ? dir > 0 ? [END, 23] : [23, END] : [END, END], a = trip(A + dir * stop, v, 0, .8), b = trip(B - dir * stop, v, .7, 0), off = a.T + 4.8; return { id, t, dir, stop, A, a, b, off, gone: t > off + b.T }; };
export const passing = (now, people, newest) => { const { id, gone } = stroll(now, people, newest); return gone ? [] : [id]; }; // who that is just now
export function passer(st, now, busy, people, newest) {
  const { id, t, dir, stop, A, a, b, off, gone } = stroll(now, people, newest); if (gone || busy.includes(id)) return;
  const along = dir * 1.38, shelf = dir * 2.5, turn = t => smooth(a.T - .5, a.T + .5, t) * (1 - smooth(off - .5, off + .5, t)), aim = t => lerp(along, shelf, turn(t)), x = t < off ? a.at(t) - A : stop * dir + b.at(t - off), how = t < off ? a.how(t) : b.how(t - off);
  walk(st, id, x * dir, 0, 4.8, { yaw: aim(t), look: aim(t + .25) - dir * .45 * (1 - turn(t)), how, far: a.at(t) + b.at(t - off), turns: abs(shelf - along) * (t < off - .5 ? turn(t) : 2 - turn(t)), spin: rate(aim, t), time: t });
}
export { SIGN as TEASIGN, GABLE, showSpot, PLOT, MAILBOX, PLOTS, GATES, BAY, BAYS, bayX };
