// Turns species definitions into GPU models and instance records.
import { Mesh, PAT } from './mesh.js';
import { rng, lin, lerp } from './math.js';
import { FLOWERS as MORE } from './flowers.js';
import { FOLIAGE as WILD, loosePetal } from './foliage.js';
import { EXTRAS } from './extras.js';
import { VASES as GLASSWARE } from './vases.js';
import { BLOOMS, GREENS, POTS, bow, bowSize, RELIEF, planter } from './garden.js';
import { STRIDE } from './renderer.js';

export const FLOWERS = [...BLOOMS, ...MORE], FOLIAGE = [...GREENS, ...WILD], DECOR = EXTRAS, VASES = [...POTS, ...GLASSWARE];
export const ITEMS = [...FLOWERS, ...FOLIAGE, ...DECOR];
export const byId = Object.fromEntries(ITEMS.map(s => [s.id, s]));
export const vaseById = Object.fromEntries(VASES.map(s => [s.id, s]));
for (const s of [...ITEMS, ...VASES]) for (const p of s.pal) p.lin = p.c.map(lin);

const hash = s => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
const make = (id, build, q, ao = 1) => { const m = new Mesh(q); build(m, rng(hash(id))); if (ao) m.bakeAO(ao); return m.pack(); };

// Returns [low, high, half width] of the visible part, used to frame thumbnails.
export function buildItem(R, s) {
  const m = make(s.id, s.build, 1), f = new Float32Array(m.v), lo = s.table ? -1 : s.role === 'line' || s.role === 'green' ? -1.5 : -.75, b = [0, 0, 0]; R.addModel(s.id, [m, make(s.id, s.build, .55), make(s.id, s.build, .34)]); // on the table, a little away, and small on a shelf or as a shadow
  for (let i = 0; i < f.length; i += 7) { const y = f[i + 1]; if (y < lo) continue; b[0] = Math.min(b[0], y); b[1] = Math.max(b[1], y); b[2] = Math.max(b[2], Math.hypot(f[i], f[i + 2])); }
  s.top = b[1]; return b;
}
export function buildVase(R, v) {
  const m = new Mesh(1), out = []; v.build(m, rng(hash(v.id))); if (!v.glass) m.bakeAO(.6);
  // The body's radius at each height, from 24 directions, so that a handle or a spout does not count.
  const dirs = {}; for (let i = 0; i < m.P.length; i += 3) { const k = Math.max(0, Math.round(m.P[i + 1] * 24)), a = Math.floor((Math.atan2(m.P[i], m.P[i + 2]) / 6.2832 + 1) * 24) % 24, r = Math.hypot(m.P[i], m.P[i + 2]); for (const j of [k - 1, k, k + 1]) if (j >= 0) { const d = dirs[j] ||= Array(24).fill(0); d[a] = Math.max(d[a], r); } }
  for (const j in dirs) out[j] = dirs[j].sort((a, b) => a - b)[16];
  v.wall = new Float32Array(32); for (let i = 0; i < 32; i++) v.wall[i] = i / 12 > v.rim[1] ? 0 : (out[i * 2] || 0) + .035; // what leaves outside the vase must stay clear of
  // The same outline drawn finely, for the ribbon. The heights above were widened by one step, which is taken back here, then smoothed.
  const at = y => { const k = Math.max(0, y * 24), i = Math.floor(k); return lerp(out[i] || 0, out[i + 1] || out[i] || 0, k - i); }, snug = y => Math.min(at(y - 1 / 24), at(y), at(y + 1 / 24)), outer = y => [-2, -1, 0, 1, 2].reduce((n, k) => n + snug(y + k * .025), 0) / 5;
  R.addModel('v:' + v.id, [m.pack(), make(v.id, v.build, .6, 0), make(v.id, v.build, .34, v.glass ? 0 : .6)]);
  v.bow = relief(v, outer);
  const tie = q => make('r', (b, r) => bow(b, r, v.neck[0], v.neck[1], outer), q, .5), near = tie(1); R.addModel('r:' + v.id, [near, near, tie(.5)]);
}
// How far the tied bow stands out from the middle of the vase, seen from every side (12 steps from the front to the back) and
// height (16 steps). Leaves lie on this shape. Both halves share the larger value, and everything is a little wider than the bow
// itself, so that the straight edges of a leaf do not cut a loop between two of its points.
function relief(v, outer) {
  const NA = 12, NY = 16, m = new Mesh(1), [R, y0] = v.neck, s = bowSize(R), P = m.P, top = new Float32Array(NA * NY); bow(m, rng(1), R, y0, outer);
  for (let i = 0; i < P.length; i += 3) { const a = Math.round(Math.abs(Math.atan2(P[i], P[i + 2])) / RELIEF.turn * (NA - 1)), y = Math.round(((P[i + 1] - y0) / s + RELIEF.low) / (RELIEF.low + RELIEF.high) * (NY - 1)); if (a < NA && y >= 0 && y < NY) top[y * NA + a] = Math.max(top[y * NA + a], Math.hypot(P[i], P[i + 2]) + .07); }
  const near = (g, f, at) => g.map((_, n) => { const a = n % NA, y = (n - a) / NA, l = []; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const b = Math.min(NA - 1, Math.abs(a + i)), c = y + j; l.push(c < 0 || c >= NY ? at(y) : g[c * NA + b]); } return f(l); });
  const skin = y => outer(y0 + (y / (NY - 1) * (RELIEF.low + RELIEF.high) - RELIEF.low) * s), wide = near(top, l => Math.max(...l), () => 0).map((r, n) => Math.max(r, skin(Math.floor(n / NA))));
  return near(wide, l => l.reduce((a, b) => a + b, 0) / 9, skin);
}
export function buildProps(R) {
  R.addModel('planter', [make('planter', planter, 1, .5), make('planter', planter, .6, 0)]);
  R.addModel('petal', [make('petal', loosePetal, 1, 0)]);
}
// Write one instance. o: {root,c1,c2,tip,axis,len,twist,scale,seed,glow,nod,wing,cut,pal}
export function put(b, i, o) {
  const k = i * STRIDE, p = o.pal;
  b.set(o.root, k); b[k + 3] = o.twist || 0; b.set(o.c1, k + 4); b[k + 7] = o.scale ?? 1; b.set(o.c2, k + 8); b[k + 11] = o.seed || 0; b.set(o.tip, k + 12); b[k + 15] = o.glow || 0;
  b.set(o.axis, k + 16); b[k + 19] = o.len; b.set(p[0], k + 20); b[k + 23] = o.nod || 0; b.set(p[1], k + 24); b[k + 27] = o.wing || 0; b.set(p[2], k + 28); b[k + 31] = o.cut || 0;
}
// A thing standing upright at pos.
export const upright = (pos, pal, o = {}) => ({ root: [pos[0], pos[1] - 1, pos[2]], c1: [pos[0], pos[1] - .667, pos[2]], c2: [pos[0], pos[1] - .333, pos[2]], tip: pos, axis: [1, 0, 0], len: 1, pal, ...o });
