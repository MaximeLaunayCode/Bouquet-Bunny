// Turns species definitions into GPU models and instance records.
import { Mesh, PAT } from './mesh.js';
import { rng, lin } from './math.js';
import { FLOWERS } from './flowers.js';
import { FOLIAGE, DECOR, loosePetal } from './foliage.js';
import { VASES, ribbon } from './vases.js';
import { STRIDE } from './renderer.js';

export { FLOWERS, FOLIAGE, DECOR, VASES };
export const ITEMS = [...FLOWERS, ...FOLIAGE, ...DECOR];
export const byId = Object.fromEntries(ITEMS.map(s => [s.id, s]));
export const vaseById = Object.fromEntries(VASES.map(s => [s.id, s]));
for (const s of [...ITEMS, ...VASES]) for (const p of s.pal) p.lin = p.c.map(lin);

const hash = s => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
const make = (id, build, q, ao = 1) => { const m = new Mesh(q); build(m, rng(hash(id))); if (ao) m.bakeAO(ao); return m.pack(); };

// Returns [low, high, half width] of the visible part, used to frame thumbnails.
export function buildItem(R, s) {
  const m = make(s.id, s.build, 1), f = new Float32Array(m.v), lo = s.table ? -1 : s.role === 'line' || s.role === 'green' ? -1.5 : -.75, b = [0, 0, 0]; R.addModel(s.id, [m, make(s.id, s.build, .55)]);
  for (let i = 0; i < f.length; i += 7) { const y = f[i + 1]; if (y < lo) continue; b[0] = Math.min(b[0], y); b[1] = Math.max(b[1], y); b[2] = Math.max(b[2], Math.hypot(f[i], f[i + 2])); }
  s.top = b[1]; return b;
}
export function buildVase(R, v) {
  R.addModel('v:' + v.id, [make(v.id, v.build, 1, v.glass ? 0 : .8), make(v.id, v.build, .6, 0)]);
  R.addModel('r:' + v.id, [make('r', m => ribbon(m, v.neck[0] * 1.0, v.neck[1]), 1, .6)]);
}
export function buildProps(R) {
  R.addModel('petal', [make('petal', loosePetal, 1, 0)]);
  R.addModel('disc', [make('disc', m => { m.set({ pat: PAT.marble, ro: .25, tr: 0, tint: 0 }); m.lathe(v => v < .2 ? [1.86 + .1 * Math.sin(v / .2 * Math.PI / 2), -.14 + .06 * (v / .2)] : v < .4 ? [1.96 - .06 * (1 - Math.cos((v - .2) / .2 * Math.PI / 2)), -.08 + .08 * Math.sin((v - .2) / .2 * Math.PI / 2)] : [1.90 * (1 - (v - .4) / .6), 0], 96, 30, [.8, .79, .77]); }, 1, 0)]);
}
// Write one instance. o: {root,c1,c2,tip,axis,len,twist,scale,seed,glow,nod,wing,cut,pal}
export function put(b, i, o) {
  const k = i * STRIDE, p = o.pal;
  b.set(o.root, k); b[k + 3] = o.twist || 0; b.set(o.c1, k + 4); b[k + 7] = o.scale ?? 1; b.set(o.c2, k + 8); b[k + 11] = o.seed || 0; b.set(o.tip, k + 12); b[k + 15] = o.glow || 0;
  b.set(o.axis, k + 16); b[k + 19] = o.len; b.set(p[0], k + 20); b[k + 23] = o.nod || 0; b.set(p[1], k + 24); b[k + 27] = o.wing || 0; b.set(p[2], k + 28); b[k + 31] = o.cut || 0;
}
// A thing standing upright at pos.
export const upright = (pos, pal, o = {}) => ({ root: [pos[0], pos[1] - 1, pos[2]], c1: [pos[0], pos[1] - .667, pos[2]], c2: [pos[0], pos[1] - .333, pos[2]], tip: pos, axis: [1, 0, 0], len: 1, pal, ...o });
