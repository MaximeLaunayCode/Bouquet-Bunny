// The places of the garden game, ready to draw: their camera, their light and everything standing in them.
import { greenhouse, shelf, firstThings, moreThings, binCorner, binsClosed, pottingCorner, cornerClosed, soilBin, basket, SPOTS as PLOTS, GATES, LEAVES, PLANTS, SEEDLINGS, BAY, BAYS, bayX } from './greenhouse.js';
import { paintSetTexture, shopfront, SHOP_PLANTS, standSpot, DISPLAY, coins } from './sets.js';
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
const build = (R, id, f, seed, q = 1) => { if (R.models.has(id)) return; const m = new Mesh(q); f(m, rng(seed)); R.addModel(id, [m.pack()]); };
let hugs = null; // whose carrying arms are ready: they are built just after the shop opens, one neighbour at a time
export function prepareShop(R) { build(R, 'shopfront', shopfront, 5); build(R, 'coins', coins, 2); for (const f of FOLK) for (const part of ['head', 'body']) build(R, part + ':' + f.id, critter(f, .036, part), 3, .62); if (!hugs) { hugs = new Set(); FOLK.forEach((f, i) => setTimeout(() => { build(R, 'hold:' + f.id, critter(f, .036, 'body', true), 3, .62); hugs.add(f.id); }, 150 + i * 90)); } }
export const isReady = () => ready;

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
export const addShop = st => { for (const [id, o] of still('shopfront', SHOP_PLANTS)) st.add(id, o); };
// f: {w, h, wide: a computer's screen, bench: height taken at the bottom, top}, look: how far the visitor leans left/right and up/down.
const FRAME = { greenhouse: [[-.25, 8, 3.02], [-.55, 8, 3.02]], shop: [[-1.25, 8.9, 3], [-.6, 8.9, 4]] }; // [bottom, top, half width], on a phone and on a wide screen
// x: how far the visitor has walked along the greenhouse. Returns half the width that can be seen.
export function setCam(R, place, f, look, x = 0) {
  const pc = f.wide, fov = .44, asp = f.w / f.h, [y0, y1, X0] = FRAME[place][+pc], X = place === 'greenhouse' ? min(ALL, max(X0, (y1 - y0) * .75 * asp)) : X0, H = y1 - y0, D = max(H / (1 - f.top - f.bench), 2 * X / asp) / 2 / tan(fov / 2) * (f.closer ?? 1) + 1.2, p = .15 + look[1], T = [x, (y0 + y1) / 2, 0], y = look[0];
  R.camera([x + sin(y) * cos(p) * D, T[1] + sin(p) * D, cos(y) * cos(p) * D], T, fov, asp, [0, -(f.bench - f.top)]);
  return (D - 1.2) * tan(fov / 2) * asp;
}
export const ALL = 10.7; // half the width of all three places together
const near = x => smooth(.3, 1, x / BAY); // the lamp steps back from the hanging baskets
export const setLight = (place, look, calm, view) => ({ look: { ...look, light: look.light.map((v, i) => lerp(v, [.62, .55, .72][i], look.night)) }, yaw: 0, room: true, disc: -50, set: [0, .1, 14, 1], dapple: 1 - look.night, lampP: [0, 6.9, 1.6, 1], lampC: [4.6, 3, 1.5].map(v => v * look.night), beam: .2 * (1 - look.night) * (1 - (look.rain || 0)), motes: calm ? 0 : 60, focus: [0, 3.6, .2], shadowR: 7.2, ...(place === 'greenhouse' && { set: [0, .1, 22, 1], lampP: [view.x, lerp(6.9, 7.6, near(view.x)), lerp(1.6, 3.8, near(view.x)), 1], focus: [view.x, 3.6, .2], shadowR: view.half > 5.2 ? 11.6 : 7.4 }), ...(place === 'shop' && { lampP: [0, 5.6, 2.6, 1], lampC: [2.7, 1.75, .9].map(v => v * look.night), beam: .14 * (1 - look.night) * (1 - (look.rain || 0)), focus: [0, 3.8, .4], shadowR: 7.4 }) });

/* ---------- shop ---------- */
// A displayed bouquet: arranged once, then drawn as one group at any place and size.
const shown = new WeakMap();
export function showpiece(b, vase) {
  let o = shown.get(b); if (o) return o; vase(b.vase); const B = new Bouquet(); B.load(b, true); const rb = RIBBONS.find(r => r[0] === b.rb && r[2]); B.ribbon = rb ? lin(rb[2]) : null; B.settle(40); B.pop = 1; let hi = B.rimY, wd = .9; for (const i of B.items) { hi = max(hi, i.p[1] + i.s.r); wd = max(wd, Math.hypot(i.p[0], i.p[2]) + i.s.r * .8); }
  const girth = max(...B.vase.wall); // held: its size in a neighbour's arms, as wide as the hug
  o = { size: min(DISPLAY, 2.02 / hi, .98 / wd), girth, held: min(.31 / girth, 1.7 / hi), g: { yaw: .2, batches: B.batches(), rimY: B.rimY, ...B.skirt(), rimR: B.vase.rim[0], baseR: B.vase.base ?? B.vase.rim[0], blooms: { ...B.blooms() } } }; shown.set(b, o); return o;
}
export const COME = 7, GO = 8; // seconds a buyer takes to walk up, and to leave
const TALL = 1.12, turned = (x, y, z, twist) => upright([x, y, z], WHITE, { twist: -twist, scale: TALL }), sway = (t, going) => going ? sin(t * 7) * .07 : sin(t * 1.3) * .05, hop = (t, going) => going ? abs(sin(t * 7)) * .09 : 0;
// face: where the feet point; look: where the head turns.
const walk = (st, id, x, z, face, look, t, going, hold) => { const y = hop(t, going), s = sway(t, going); st.add((hold && hugs?.has(id) ? 'hold:' : 'body:') + id, turned(x, y, z, face + s)); st.add('head:' + id, turned(x, y, z, look + s * .6)); };
// The buyer of place k, t seconds after the sale (negative: on the way), and o, the bouquet from showpiece(). Returns the bouquet's place, size and turn while it is carried off.
export function buyer(st, k, who, t, o) {
  if (t < -COME || t > GO) return null; const P = standSpot(k), from = P[0] > 0 || (P[0] === 0 && k > 2) ? 1 : -1, X = P[0] * .7, far = from * 9.5, way = x => 2.7 + 1.3 * smooth(1.33, 1.8, abs(x)); // they step around the sign and the letter box
  if (t < 0) { const u = smooth(0, 1, (t + COME) / (COME - 1.8)), x = lerp(far, X, u), face = from * lerp(2 * PI - 1.2, PI - .75, smooth(-1.8, -1.2, t)); walk(st, who, x, way(x), face, face, t, t < -1.8); return null; }
  const wait = 1.1, u = max(0, (t - wait) / (GO - wait)), going = u > 0, x = lerp(X, far, u * u * .4 + u * .6), turn = smooth(0, .6, t), face = from * lerp(PI - .75, 1.42, turn), Z = way(x); walk(st, who, x, Z, face, from * lerp(PI - .75, .12, turn), t, going, true);
  // carried on both paws at chest height, beside the face, which looks out at the visitor
  const lift = smooth(0, .7, t), a = face + sway(t, going), d = .23 * TALL + o.girth * o.held; return { at: [lerp(P[0], x + sin(a) * d, lift), lerp(P[1], .32 + hop(t, going), lift) + sin(lift * PI) * .3, lerp(P[2], Z + cos(a) * d, lift)], size: lerp(o.size, o.held, lift), yaw: o.g.yaw + a * lift };
}
// Somebody strolls past now and then, stops to admire the shelves and walks on.
export function passer(st, now, busy) {
  const L = 26, slot = Math.floor(now / 1000 / L), t = now / 1000 - slot * L, h = (slot * 7919) % 97, id = FOLK[h % 6].id, dir = h % 2 ? 1 : -1; if (busy.includes(id) || t > 19) return; const stop = (h % 5 - 2) * .9, a = 6.5, b = 12, Z = 4.8, going = t < a || t > b;
  const x = t < a ? lerp(-dir * 9.5, stop, t / a) : t < b ? stop : lerp(stop, dir * 9.5, (t - b) / 7); const face = going ? dir * 1.15 : PI * dir * .82; walk(st, id, x, Z, face, going ? dir * .8 : face, t, going);
}
export { standSpot, PLOTS, GATES, BAY, BAYS, bayX };
