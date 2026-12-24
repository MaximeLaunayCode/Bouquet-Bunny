// The places of the garden game, ready to draw: their camera, their light and everything standing in them.
import { greenhouse, shelf, firstThings, moreThings, binCorner, binsClosed, pottingCorner, cornerClosed, soilBin, basket, SPOTS as PLOTS, GATES, LEAVES, PLANTS, SEEDLINGS, BAY, BAYS, bayX } from './greenhouse.js';
import { paintSetTexture, DISPLAY, coins } from './sets.js';
import { walls, floor, shell, roof, street, doorstep, plotSign, STREET_PLANTS, PLOT, MAILBOX, GABLE } from './house.js';
import { furniture, ring, GROWN, CUPS } from './furniture.js';
import { teaSign, POT, DOOR, SIGN } from './tea.js';
import { atticWalls, atticShell, atticRoof, lights, wrapped, LIKE, FOOT, TOP, SPOT } from './attic.js';
import { PIECES, ROOM, STOREY, UP, ATTIC, floorOf, half, sizeOf, under, showSpot, way, walkway } from './decor.js';
import { critter } from './neighbours.js';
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
const build = (R, id, f, seed, q = 1, dim = 0) => { if (R.models.has(id)) return; const make = q => { const m = new Mesh(q); f(m, rng(seed)); return m.pack(); }, m = make(q); R.addModel(id, dim ? [m, m, make(dim)] : [m]); }; // dim: the detail its shadow is drawn with
let hugs = null; // whose carrying arms are ready: they are built just after the shop opens, one neighbour at a time
// home: how the shop looks now, from decor.js. Whatever it needs is built the first time it is seen.
export function prepareShop(R, home) { build(R, 'street', street, 7, 1, .45); build(R, 'coins', coins, 2); dress(R, home); for (const f of FOLK) for (const part of ['head', 'body']) build(R, part + ':' + f.id, critter(f, .036, part), 3, .62); if (!hugs) { hugs = new Set(); FOLK.forEach((f, i) => setTimeout(() => { build(R, 'hold:' + f.id, critter(f, .036, 'body', true), 3, .62); hugs.add(f.id); }, 150 + i * 90)); } }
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
export function addShop(st, home, { open = false, held = null, sign = false } = {}) {
  const z = size(home), { house } = home; st.add('street', here); addRoom(st, home, house, held);
  if (!open) { if (home.up) { st.add('band' + z + house, here); addRoom(st, home.up, house, null, STOREY); if (home.attic) { addRoom(st, home.attic, house, null, floorOf(ATTIC)); st.add('loft' + house, at(floorOf(ATTIC))); } else { st.add('gable' + z + house, at(GABLE)); if (sign) st.add('teaSign', at(GABLE)); } } else { st.add('roof' + z + house, here); if (sign && home.big) st.add('teaSign', here); } st.add('doorstep' + z, here); if (home.big) for (const [id, o] of STEP) st.add(id, o); else if (sign) st.add('plotSign', here); }
}
const high = new Map(), at = (y, lit) => { const k = y + (lit ? '*' : ''); let o = high.get(k); if (!o) high.set(k, o = upright([0, y, 0], WHITE, lit ? WARM : {})); return o; }; // standing in the middle, y up
// One floor with everything standing in it. dy: how high it is.
function addRoom(st, home, house, held, dy = 0) {
  const z = size(home), warm = (id, o = dy ? at(dy, true) : lit) => st.add(id, o); st.add('shell' + z + house, dy ? at(dy) : here); warm('walls' + z + home.walls); warm('floor' + z + home.floor);
  for (const o of home.items) {
    if (o.id === 'lights') { st.add(dy ? 'lights' : 'lights~', at(dy, true)); continue; }
    const mine = held?.o === o, P = placeOf(o, home.items); P[1] += dy; const a = (o.r || 0) * EIGHTH, pal = mine && !held.ok ? RED : WHITE; if (mine && held.up) P[1] += held.up; warm(model(o, home), upright(P, pal, { twist: -a, glow: mine ? .8 : .35 }));
    lively(st, o.id, P, a);
    if (mine && PIECES[o.id].kind !== 'wall') st.add('ring:' + o.id, upright([o.x, PIECES[o.id].kind === 'top' ? P[1] - (held.up || 0) : ROOM.y, o.z], WHITE, { twist: -a, scale: 1 }));
  }
}
export const ringFor = (R, o, big) => { const p = sizeOf(o, big); build(R, 'ring:' + o.id, ring(p.w, p.d), 1); };
// f: {w, h, wide: a computer's screen, bench: height taken at the bottom, top}, look: how far the visitor leans left/right and up/down.
const FRAME = { greenhouse: [[-.25, 8, 3.02], [-.55, 8, 3.02]], shop: [[-1.1, 9.6, 3.15], [-.7, 8.5, 4]], shopBig: [[-1.1, 11.4, 3.95], [-.7, 9.3, 5]], room: [[-1.0, 5.4, 2.42], [-1.1, 5.2, 3]], roomBig: [[-1.0, 5.4, 3.60], [-1.1, 5.2, 4]], shopTall: [[-1.1, 15.2, 3.95], [-.8, 13.2, 5]], shopAttic: [[-1.1, 15.6, 3.95], [-.8, 14.7, 5]], wrap: [[-.4, 3.75, 2.1], [-.5, 3.9, 3]] }; // [bottom, top, half width], on a phone and on a wide screen
const LENS = { greenhouse: [.44, .15], shop: [.56, .12], room: [.56, .44], wrap: [.56, .24] }; // how wide each view is, and how far down it looks
// tall: how many floors the house has above the shop. x: how far the visitor has walked along the greenhouse, or where the wrapping table stands. Returns half the width that can be seen.
export function setCam(R, place, f, look, x = 0) {
  const pc = f.wide, [fov, tip] = LENS[place], asp = f.w / f.h, [y0, y1, X0] = FRAME[place + (place === 'wrap' ? '' : f.tall && place === 'shop' ? f.tall > 1 ? 'Attic' : 'Tall' : f.big ? 'Big' : '')][+pc], X = place === 'greenhouse' ? min(ALL, max(X0, (y1 - y0) * .75 * asp)) : X0, H = y1 - y0, D = max(H / (1 - f.top - f.bench), 2 * X / asp) / 2 / tan(fov / 2) * (f.closer ?? 1) + 1.2, p = tip + look[1], T = [x, (y0 + y1) / 2, 0], y = look[0];
  R.camera([x + sin(y) * cos(p) * D, T[1] + sin(p) * D, cos(y) * cos(p) * D], T, fov, asp, [0, -(f.bench - f.top)]);
  return (D - 1.2) * tan(fov / 2) * asp;
}
export const ALL = 10.7; // half the width of all three places together
const near = x => smooth(.3, 1, x / BAY); // the lamp steps back from the hanging baskets
// tall: how many floors the house has above the shop.
export const setLight = (place, look, calm, view, tall) => ({ look: { ...look, light: look.light.map((v, i) => lerp(v, [.62, .55, .72][i], look.night)) }, yaw: 0, room: true, disc: -50, set: [0, .1, 14, 1], dapple: 1 - look.night, lampP: [0, 6.9, 1.6, 1], lampC: [4.6, 3, 1.5].map(v => v * look.night), beam: .2 * (1 - look.night) * (1 - (look.rain || 0)), motes: calm ? 0 : 60, focus: [0, 3.6, .2], shadowR: 7.2, ...(place === 'greenhouse' && { set: [0, .1, 22, 1], lampP: [view.x, lerp(6.9, 7.6, near(view.x)), lerp(1.6, 3.8, near(view.x)), 1], focus: [view.x, 3.6, .2], shadowR: view.half > 5.2 ? 11.6 : 7.4 }), ...(place !== 'greenhouse' && { set: [0, -1.5, 34, 1], lampP: [0, 3.9, 1.0, 1], lampC: [6.4, 4.1, 2.0].map(v => v * look.night), beam: .14 * (1 - look.night) * (1 - (look.rain || 0)), focus: [0, place === 'room' ? 2 : 3.6, 0], shadowR: place === 'room' ? 6.2 : 7.4 }), ...(tall && place === 'shop' && { lampP: [0, 8.3, 2.6, 1], lampC: [7.6, 4.9, 2.4].map(v => v * look.night), focus: [0, 5.6, 0], shadowR: 9.6 }), ...(tall > 1 && place === 'shop' && { lampP: [0, 9.0, 4.6, 1], lampC: [11.4, 7.3, 3.6].map(v => v * look.night), focus: [0, 6.6, 0], shadowR: 11 }) });

/* ---------- buyers and bouquets ---------- */
// A displayed bouquet: arranged once, then drawn as one group at any place and size. A wrapped one stands in its paper, without its vase and what lay beside it.
const shown = new WeakMap();
export function showpiece(b, vase, paper) {
  let o = shown.get(b); if (o) return o; const seen = b; const { wrap } = b; if (wrap) { paper(wrap); b = { ...b, vase: LIKE, rb: null, items: b.items.filter(i => !byId[i.id]?.table) }; } vase(b.vase); const B = new Bouquet(); B.load(b, true); const rb = RIBBONS.find(r => r[0] === b.rb && r[2]); B.ribbon = rb ? lin(rb[2]) : null; B.settle(40); B.pop = 1; let hi = B.rimY, wd = .9; for (const i of B.items) { hi = max(hi, i.p[1] + i.s.r); wd = max(wd, Math.hypot(i.p[0], i.p[2]) + i.s.r * .8); }
  const girth = wrap ? FOOT : max(...B.vase.wall), batches = B.batches(), skirt = B.skirt(); if (wrap) { batches.splice(batches.findIndex(x => x.id === 'v:' + LIKE), 1, { id: 'wrap:' + wrap, data: PAPER1, n: 1 }); skirt.bow = [0, 0, 0, 0]; } // held: its size in a neighbour's arms, as wide as the hug
  o = { size: min(DISPLAY, 2.02 / hi, .98 / wd), girth, held: min(.31 / girth, 1.7 / hi), g: { yaw: .2, batches, rimY: B.rimY, ...skirt, rimR: B.vase.rim[0], baseR: B.vase.base ?? B.vase.rim[0], blooms: { ...B.blooms() } } }; shown.set(seen, o); return o;
}
const PAPER1 = new Float32Array(STRIDE); put(PAPER1, 0, upright([0, 0, 0], WHITE, { glow: .2 }));
// The papers are built when they are first needed. The bouquet on the wrapping table: where it stands.
export const needPaper = (R, id) => build(R, 'wrap:' + id, wrapped(id), 3, 1, .5);
export const benchSpot = (room, dy) => { const o = room.items.find(o => o.id === 'wrapping'); return [o.x + SPOT[0], dy + ROOM.y + TOP, o.z + SPOT[1]]; };
export const COME = 9, GO = 10; // seconds a buyer takes to walk up, and to leave
const TALL = 1.12, turned = (x, y, z, twist) => upright([x, y, z], WHITE, { twist: -twist, scale: TALL }), sway = (t, going) => going ? sin(t * 7) * .07 : sin(t * 1.3) * .05, hop = (t, going) => going ? abs(sin(t * 7)) * .09 : 0;
// face: where the feet point; look: where the head turns.
const walk = (st, id, x, z, face, look, t, going, hold, up = 0) => { const y = up + hop(t, going), s = sway(t, going); st.add((hold && hugs?.has(id) ? 'hold:' : 'body:') + id, turned(x, y, z, face + s)); st.add('head:' + id, turned(x, y, z, look + s * .6)); };
// The way in from the street to the shelf: past the buckets, over the doorstep, and as near as the furniture allows. Points on the floor, and how far along each lies.
const paths = new WeakMap();
function pathTo(k, home) {
  let c = paths.get(home); const key = home.big + home.items.map(o => [o.id, o.x, o.z, o.r].join()).join(); if (c?.key !== key) paths.set(home, c = { key }); if (c[k]) return c[k];
  const P = showSpot(k, home.items, home.big).at, from = P[0] > 0 || (P[0] === 0 && k > 2) ? 1 : -1, door = max(-1.1, min(1.1, P[0] * .6)), A = [door, 1.35], goal = [P[0], max(P[2] + 1.02, ROOM.back + 1.3)], u = goal[1] < A[1] ? way(home.items, home.big, A, goal) : 0, end = [lerp(A[0], goal[0], u), lerp(A[1], goal[1], u)];
  const line = [[from * 10.5, 3.7], [door + from * .9, 3.45], [door, 2.7], A, end], pts = []; for (let i = 0; i < line.length - 1; i++) for (let j = 0; j < 12; j++) { const t = j / 12, [a, b, d, e] = [line[max(0, i - 1)], line[i], line[i + 1], line[min(line.length - 1, i + 2)]]; pts.push([0, 1].map(n => .5 * (2 * b[n] + (d[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * d[n] - e[n]) * t * t + (3 * b[n] - a[n] - 3 * d[n] + e[n]) * t ** 3))); } pts.push(end);
  const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return c[k] = { pts, at, P, look: Math.atan2(P[0] - end[0], P[2] - end[1]) };
}
function along(p, u) { const d = u * p.at[p.at.length - 1]; let i = 1; while (i < p.at.length - 1 && p.at[i] < d) i++; const a = p.pts[i - 1], b = p.pts[i], t = min(1, max(0, (d - p.at[i - 1]) / (p.at[i] - p.at[i - 1] || 1))), n = p.pts[max(0, i - 2)], z = p.pts[min(p.pts.length - 1, i + 1)]; return { x: lerp(a[0], b[0], t), z: lerp(a[1], b[1], t), dir: Math.atan2(z[0] - n[0], z[1] - n[1]) }; }
const toward = (a, b, t) => a + Math.atan2(sin(b - a), cos(b - a)) * t, step = z => ROOM.y * smooth(1.95, 1.55, z); // turning the short way round, and up over the doorstep
// The buyer of place k, t seconds after the sale (negative: on the way), and o, the bouquet from showpiece(). Returns the bouquet's place, size and turn while it is carried off.
export function buyer(st, k, who, t, o, home) {
  if (t < -COME || t > GO) return null; const path = pathTo(k, home), P = path.P;
  if (t < 0) { const u = min(1, (t + COME) / (COME - 1.6)), q = along(path, 1 - (1 - u) * (1 - u * .35)), face = toward(q.dir, path.look, smooth(-1.9, -1.2, t)); walk(st, who, q.x, q.z, face, face, t, u < 1, false, step(q.z)); return null; }
  const wait = 1.3, u = max(0, (t - wait) / (GO - wait)), going = u > 0, q = along(path, 1 - (u * u * .4 + u * .6)), about = smooth(.5, 1.5, t), away = q.dir + PI, face = toward(toward(path.look, 0, about), away, smooth(0, .06, u)), up = step(q.z); walk(st, who, q.x, q.z, face, toward(face, 0, .55 * smooth(.1, .3, u)), t, going, true, up);
  // carried on both paws at chest height, beside the face, which looks out at the visitor
  const lift = smooth(0, .8, t), a = face + sway(t, going), d = .23 * TALL + o.girth * o.held; return { at: [lerp(P[0], q.x + sin(a) * d, lift), lerp(P[1], .32 + up + hop(t, going), lift) + sin(lift * PI) * .3, lerp(P[2], q.z + cos(a) * d, lift)], size: lerp(o.size, o.held, lift), yaw: o.g.yaw + a * lift };
}
// A guest of the tea room comes in by the door upstairs, walks round the furniture and sits down. t: seconds since then; gone: seconds since they paid, if they did. dy: how high the room is.
const routes = new WeakMap(), WALK = 1.7, SIT = .42, RISE = .45;
function route(seat, room) { let c = routes.get(room); const key = room.items.map(o => [o.id, o.x, o.z, o.r].join()).join(), id = seat.x + ',' + seat.z; if (c?.key !== key) routes.set(room, c = { key }); if (c[id]) return c[id]; const pts = [[DOOR[0] + .5, DOOR[1]], ...walkway(room.items, UP, [DOOR[0] - .5, DOOR[1]], [seat.x, seat.z])], at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return c[id] = { pts, at }; }
export const leaveTime = (seat, room) => { const p = route(seat, room); return RISE + p.at[p.at.length - 1] / WALK; };
export function guest(st, g, seat, room, t, gone, dy, time) {
  if (t < 0) return; const p = route(seat, room), all = p.at[p.at.length - 1] / WALK, out = gone != null, u = out ? 1 - (gone - RISE) / all : t / all; if (out && u < 0) return; const calm = max(-1.1, min(1.1, Math.atan2(sin(seat.face), cos(seat.face)) * .55)), back = abs(Math.atan2(sin(seat.face), cos(seat.face))) > 1.8, face = back ? seat.face : calm;
  const down = out ? 1 - smooth(0, RISE, gone) : smooth(all, all + RISE, t), y = dy + ROOM.y; if (down > 0 || u >= 1) { const q = along(p, 1), dir = out ? q.dir + PI : q.dir, turn = toward(dir, face, down); walk(st, g.who, seat.x, seat.z, turn, toward(turn, 0, .35 * down), time, false, false, y + SIT * down + sin(down * PI) * .12); }
  else { const q = along(p, u), dir = q.dir + (out ? PI : 0); walk(st, g.who, q.x, q.z, dir, dir, t, true, false, y); }
  if (g.end && down === 1 && !out) { const { table } = seat, d = Math.atan2(seat.x - table.x, seat.z - table.z) + .35; st.add('teacup', upright([table.x + sin(d) * .30, y + PIECES.table.top + .02, table.z + cos(d) * .30], byId.teacup.pal[g.seat % byId.teacup.pal.length].lin, { scale: .62, twist: g.seat })); }
}
// Where things to tap are upstairs: the teapot, and above a guest's head.
export const potSpot = (room, dy) => { const o = room.items.find(o => o.id === 'teabar'); return [o.x + POT[0], dy + ROOM.y + POT[1], o.z + POT[2]]; }, guestSpot = (seat, dy) => [seat.x, dy + ROOM.y + SIT + .9, seat.z];
// Somebody standing about in a room, turned a little towards what they look at.
export const visitor = (st, id, [x, z], dy, time) => walk(st, id, x, z, x > 0 ? -.3 : .3, x > 0 ? -.05 : .05, time, false, false, dy + ROOM.y);
// Somebody strolls past now and then, stops to admire the shelves and walks on.
export function passer(st, now, busy) {
  const L = 26, slot = Math.floor(now / 1000 / L), t = now / 1000 - slot * L, h = (slot * 7919) % 97, id = FOLK[h % 6].id, dir = h % 2 ? 1 : -1; if (busy.includes(id) || t > 19) return; const stop = (h % 5 - 2) * .9, a = 6.5, b = 12, Z = 4.8, going = t < a || t > b;
  const x = t < a ? lerp(-dir * 9.5, stop, t / a) : t < b ? stop : lerp(stop, dir * 9.5, (t - b) / 7); const face = going ? dir * 1.15 : PI * dir * .82; walk(st, id, x, Z, face, going ? dir * .8 : face, t, going);
}
export { SIGN as TEASIGN, GABLE, showSpot, PLOT, MAILBOX, PLOTS, GATES, BAY, BAYS, bayX };
