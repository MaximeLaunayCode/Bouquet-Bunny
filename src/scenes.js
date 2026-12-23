// The places of the garden game, ready to draw: their camera, their light and everything standing in them.
import { paintSetTexture, greenhouse, GREENHOUSE_PLANTS, potSpot, shopfront, SHOP_PLANTS, standSpot, DISPLAY, coins } from './sets.js';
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
export async function prepare(R, room, logo) { if (ready) return; await document.fonts?.load('600 40px Fraunces').catch(() => { }); if (ready) return; ready = true; R.setTex = R.picture(paintSetTexture(room, logo)); build(R, 'greenhouse', greenhouse, 7); }
const build = (R, id, f, seed, q = 1) => { if (R.models.has(id)) return; const m = new Mesh(q); f(m, rng(seed)); R.addModel(id, [m.pack()]); };
export function prepareShop(R) { build(R, 'shopfront', shopfront, 5); build(R, 'coins', coins, 2); for (const f of FOLK) build(R, 'folk:' + f.id, critter(f, .036), 3, .62); }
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
const fixed = {}, still = (set, plants) => { if (fixed[set]) return fixed[set]; const l = fixed[set] = [[set, upright([0, 0, 0], WHITE)]]; plants.forEach(([id, c, P, z, n, h], i) => { l.push(['planter', upright(P, CLAY, { scale: z })]); tuft((k, o) => l.push([k, o]), id, c, [P[0], P[1] + .7 * z, P[2]], { size: z * (byId[id].r > .5 ? .7 : .85), n, h, seed: i + 20, wide: .55 * z }); }); return l; };
export const addGreenhouse = st => { for (const [id, o] of still('greenhouse', GREENHOUSE_PLANTS)) st.add(id, o); };
export const addShop = st => { for (const [id, o] of still('shopfront', SHOP_PLANTS)) st.add(id, o); };
// f: {w, h, wide: a computer's screen, bench: height taken at the bottom, top}, look: how far the visitor leans left/right and up/down.
const FRAME = { greenhouse: [[-.25, 8, 2.95], [-.55, 8, 4]], shop: [[-1.25, 8.9, 3], [-.6, 8.9, 4]] }; // [bottom, top, half width], on a phone and on a wide screen
export function setCam(R, place, f, look) {
  const pc = f.wide, fov = .44, asp = f.w / f.h, [y0, y1, X] = FRAME[place][+pc], H = y1 - y0, D = max(H / (1 - f.top - f.bench), 2 * X / asp) / 2 / tan(fov / 2) * (f.closer ?? 1) + 1.2, p = .15 + look[1], T = [0, (y0 + y1) / 2, 0], y = look[0];
  R.camera([sin(y) * cos(p) * D, T[1] + sin(p) * D, cos(y) * cos(p) * D], T, fov, asp, [0, -(f.bench - f.top)]);
}
export const setLight = (place, look, calm) => ({ look: { ...look, light: look.light.map((v, i) => lerp(v, [.62, .55, .72][i], look.night)) }, yaw: 0, room: true, disc: -50, set: [0, .1, 14, 1], dapple: 1 - look.night, lampP: [0, 6.9, 1.6, 1], lampC: [4.6, 3, 1.5].map(v => v * look.night), beam: .2 * (1 - look.night) * (1 - (look.rain || 0)), motes: calm ? 0 : 60, focus: [0, 3.6, .2], shadowR: 7.2, ...(place === 'shop' && { lampP: [0, 5.6, 2.6, 1], lampC: [2.7, 1.75, .9].map(v => v * look.night), beam: .14 * (1 - look.night) * (1 - (look.rain || 0)), focus: [0, 3.8, .4], shadowR: 7.4 }) });

/* ---------- shop ---------- */
// A displayed bouquet: arranged once, then drawn as one group at any place and size.
const shown = new WeakMap();
export function showpiece(b, vase) {
  let o = shown.get(b); if (o) return o; vase(b.vase); const B = new Bouquet(); B.load(b, true); const rb = RIBBONS.find(r => r[0] === b.rb && r[2]); B.ribbon = rb ? lin(rb[2]) : null; B.settle(40); B.pop = 1; let hi = B.rimY, wd = .9; for (const i of B.items) { hi = max(hi, i.p[1] + i.s.r); wd = max(wd, Math.hypot(i.p[0], i.p[2]) + i.s.r * .8); }
  o = { size: min(DISPLAY, 2.02 / hi, .98 / wd), g: { yaw: .2, batches: B.batches(), rimY: B.rimY, ...B.skirt(), rimR: B.vase.rim[0], baseR: B.vase.base ?? B.vase.rim[0], blooms: { ...B.blooms() } } }; shown.set(b, o); return o;
}
export const COME = 7, GO = 8; // seconds a buyer takes to walk up, and to leave
const walk = (st, id, x, z, face, t, going) => st.add('folk:' + id, upright([x, going ? abs(sin(t * 7)) * .09 : 0, z], WHITE, { twist: -face + (going ? sin(t * 7) * .07 : sin(t * 1.3) * .05), scale: 1.12 }));
// The buyer of place k, t seconds after the sale (negative: on the way). Returns where the bouquet is while it is carried off.
export function buyer(st, k, who, t) {
  if (t < -COME || t > GO) return null; const P = standSpot(k), from = P[0] > 0 || (P[0] === 0 && k > 2) ? 1 : -1, X = P[0] * .7, far = from * 9.5, way = x => 2.7 + 1.3 * smooth(1.33, 1.8, abs(x)); // they step around the sign and the letter box
  if (t < 0) { const u = smooth(0, 1, (t + COME) / (COME - 1.8)), going = t < -1.8; walk(st, who, lerp(far, X, u), way(lerp(far, X, u)), going ? -from * 1.2 : PI - from * .75, t, going); return null; }
  const wait = 1.1, u = max(0, (t - wait) / (GO - wait)), going = u > 0, x = lerp(X, far, u * u * .4 + u * .6), face = going ? from * 1.1 : from * .25, Z = way(x); walk(st, who, x, Z, face, t, going); const lift = smooth(0, .7, t), h = going ? abs(sin(t * 7)) * .09 : 0; return [[lerp(P[0], x + sin(face) * .42, lift), lerp(P[1], .36 + h, lift) + sin(lift * PI) * .3, lerp(P[2], Z + cos(face) * .42, lift)], lerp(1, .5, lift)];
}
// Somebody strolls past now and then, stops to admire the shelves and walks on.
export function passer(st, now, busy) {
  const L = 26, slot = Math.floor(now / 1000 / L), t = now / 1000 - slot * L, h = (slot * 7919) % 97, id = FOLK[h % 6].id, dir = h % 2 ? 1 : -1; if (busy.includes(id) || t > 19) return; const stop = (h % 5 - 2) * .9, a = 6.5, b = 12, Z = 4.8, going = t < a || t > b;
  const x = t < a ? lerp(-dir * 9.5, stop, t / a) : t < b ? stop : lerp(stop, dir * 9.5, (t - b) / 7); walk(st, id, x, Z, going ? dir * 1.15 : PI * dir * .82, t, going);
}
export { potSpot, standSpot };
