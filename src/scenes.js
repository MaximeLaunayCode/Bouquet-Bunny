// The places of the garden game, ready to draw: their camera, their light and everything standing in them.
import { paintSetTexture, greenhouse, GREENHOUSE_PLANTS, potSpot } from './sets.js';
import { Mesh } from './mesh.js';
import { STRIDE } from './renderer.js';
import { byId, put, upright } from './library.js';
import { rng, lin, lerp, smooth, norm, sub, len } from './math.js';

const { sin, cos, tan, PI, max, min } = Math, WHITE = [0, 0, 0].map(() => [1, 1, 1]);
export const CLAY = ['#744b35', '#dd8456', '#ea9a6a'].map(lin), SPROUT = ['#7fa04a', '#8fb255', '#b4cf74'].map(lin);
let ready = false;
// Paint the walls' pictures and build the big models, once, on the first visit.
export async function prepare(R, room) { if (ready) return; await document.fonts?.load('600 40px Fraunces').catch(() => { }); if (ready) return; ready = true; R.setTex = R.picture(paintSetTexture(room)); const m = new Mesh(1); greenhouse(m, rng(7)); R.addModel('greenhouse', [m.pack()]); }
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
let fixed; const still = () => { if (fixed) return fixed; fixed = [['greenhouse', upright([0, 0, 0], WHITE)]]; GREENHOUSE_PLANTS.forEach(([id, c, P, z, n, h], i) => { fixed.push(['planter', upright(P, CLAY, { scale: z })]); tuft((k, o) => fixed.push([k, o]), id, c, [P[0], P[1] + .7 * z, P[2]], { size: z * (byId[id].r > .5 ? .7 : .85), n, h, seed: i + 20, wide: .55 * z }); }); return fixed; };
export const addGreenhouse = st => { for (const [id, o] of still()) st.add(id, o); };
// f: {w, h, side: width taken by the panel, bench: height taken by the tray, top}, look: how far the visitor leans left/right and up/down.
export function greenhouseCam(R, f, look) {
  const pc = f.side > 0, fov = .44, asp = f.w / f.h, y0 = pc ? -.55 : -.25, y1 = 8, X = pc ? 4 : 2.95, H = y1 - y0, D = max(H / (1 - f.top - f.bench), 2 * X / (asp * (1 - f.side))) / 2 / tan(fov / 2) + 1.2, p = .15 + look[1], T = [0, (y0 + y1) / 2, 0], y = look[0];
  R.camera([sin(y) * cos(p) * D, T[1] + sin(p) * D, cos(y) * cos(p) * D], T, fov, asp, [-f.side, -(f.bench - f.top)]);
}
export const greenhouseLight = (look, calm) => ({ look: { ...look, light: look.light.map((v, i) => lerp(v, [.62, .55, .72][i], look.night)) }, yaw: 0, room: true, disc: -50, set: [0, .1, 14, 1], dapple: 1 - look.night, lampP: [0, 6.9, 1.6, 1], lampC: [4.6, 3, 1.5].map(v => v * look.night), beam: .2 * (1 - look.night) * (1 - (look.rain || 0)), motes: calm ? 0 : 60, focus: [0, 3.6, .2], shadowR: 7.2 });
export { potSpot };
