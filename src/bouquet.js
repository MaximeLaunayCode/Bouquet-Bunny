// The arrangement itself: where stems sit, how they bend, nudge each other and sway.
import { clamp, lerp, smooth, add, sub, mul, mad, dot, cross, norm, len, rotY } from './math.js';
import { byId, vaseById, put, upright } from './library.js';
import { STRIDE } from './renderer.js';
import { bowSize } from './garden.js';

const GRAV = [0, 1, 0];
export const DISC = 1.96, DISC_Y = 0; // how far from the vase small things may stand, and the height of the table
// how much of its radius a stem defends: blooms are solid, sprays and leaves mingle
const SOFT = { focal: .97, accent: .96, filler: .86, line: .86, green: .62 };
let uid = 1;

export class Bouquet {
  constructor() { this.items = []; this.leaving = []; this.vase = vaseById.flute; this.vaseCol = 0; this.ribbon = null; this.buf = new Map(); this.t = 0; this.pop = 1; this.paper = null; this.show = 0; } // paper(a, y): how much room there is in direction a at height y, for a wrapped bouquet; show: how high its heads stand at least
  get rimY() { return this.vase.rim[1] + DISC_Y; }
  get center() { return [0, this.rimY - .25, 0]; }
  setVase(id, col = 0) { const old = this.rimY; if (this.vase.id !== id) this.pop = 0; this.vase = vaseById[id]; this.vaseCol = col; const d = this.rimY - old; for (const i of this.items) if (!i.s.table) { i.p[1] += d; } }

  // dir: unit vector from the vase mouth, L: distance of the head from it
  add(id, col, dir, L, o = {}) {
    const s = byId[id], it = { uid: uid++, s, col, dir: norm(dir), L, twist: o.twist ?? (s.stand ? 0 : Math.random() * 6.28), scale: o.scale ?? 1, seed: Math.random() * 6.28, grow: o.instant ? 1 : 0, glow: 0, v: [0, 0, 0], tab: o.tab || null };
    if (s.table) { it.tab ||= [0, 1.45]; it.p = [it.tab[0], DISC_Y, it.tab[1]]; if (o.twist === undefined) it.twist = -.15 + Math.random() * .3 - Math.atan2(it.tab[0], it.tab[1]) * .6; } else it.p = this.home(it);
    this.items.push(it); return it;
  }
  home(it) { return add(this.center, mul(it.dir, it.L)); }
  remove(it) { const i = this.items.indexOf(it); if (i >= 0) { this.items.splice(i, 1); it.out = 1; this.leaving.push(it); } }
  clear() { for (const i of [...this.items]) this.remove(i); }

  // Direction the flower looks towards at its tip.
  face(it, p = it.p) { const d = norm(sub(p, [0, this.rimY - (it.s.role === 'line' ? 2.4 : .8), 0])); return norm(mad(d, GRAV, it.s.up ?? (it.s.role === 'line' ? .5 : .12))); }
  // How far a head bows outwards, and where it looks once it has.
  nod(it, p = it.p) { return (it.s.nod || 0) * smooth(0, .8, Math.hypot(p[0], p[2])); }
  gaze(it, p = it.p) { const f = this.face(it, p), a = this.nod(it, p); if (!a) return f; const x = norm(cross(GRAV, [p[0], 0, p[2]])), X = norm(mad(x, f, -dot(x, f))); return norm(add(mul(f, Math.cos(a)), mul(cross(X, f), Math.sin(a)))); }
  beads(it, p = it.p) { const f = this.gaze(it, p), k = it.scale, b = [[mad(p, f, it.s.r * .35 * k), it.s.r * k]]; for (const [y, r] of it.s.bead || []) b.push([mad(p, f, y * k), r * k]); return b; }

  step(dt, held) { const n = Math.ceil(dt / .017); for (let i = 0; i < n; i++) this.tick(dt / n, held); }
  tick(dt, held) {
    this.t += dt; this.pop = Math.min(1, this.pop + dt * 2.2); const st = this.items.filter(i => !i.s.table), n = st.length;
    const F = st.map(i => mul(sub(this.home(i), i.p), i === held ? 60 : 26)), B = st.map(i => this.beads(i));
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
      if (len(sub(st[a].p, st[b].p)) > 2.6) continue; const soft = SOFT[st[a].s.role] * SOFT[st[b].s.role];
      for (const [p, r] of B[a]) for (const [q, u] of B[b]) { const d = sub(p, q), l = len(d) || .01, o = (r + u) * soft - l; if (o > 0) { const k = 150 * o / l, wa = st[a] === held ? .35 : 1, wb = st[b] === held ? .35 : 1; F[a] = mad(F[a], d, k * wa); F[b] = mad(F[b], d, -k * wb); } }
    }
    // heads rest on the bow instead of sinking into it
    if (this.ribbon) { const [s, y, z] = this.knot(); for (let a = 0; a < n; a++) for (const [p, r] of B[a]) for (const x of [-.45, 0, .45]) { const d = sub(p, [x * s, y + .06 * s, z]), l = len(d) || .01, o = r * .8 + .34 * s - l; if (o > 0) F[a] = add(F[a], mul(norm([d[0] / l, d[1] / l + .35, d[2] / l + .5]), 90 * o)); } }
    // stems step around other blooms instead of piercing them
    const C = st.map(i => { const c = this.curve(i); return [.4, .62, .82].map(u => { const t = c.tm + (1 - c.tm) * u, s = 1 - t; return [0, 1, 2].map(k => c.root[k] * s ** 3 + 3 * c.c1[k] * s * s * t + 3 * c.c2[k] * s * t * t + c.tip[k] * t ** 3); }); });
    for (let a = 0; a < n; a++) { if (SOFT[st[a].s.role] < .95) continue; const [c, r] = B[a][0]; for (let b = 0; b < n; b++) if (a !== b && !st[b].s.flap) for (const q of C[b]) { const d = sub(q, c), l = len(d) || .01, o = r * .85 - l; if (o > 0) { const k = 90 * o / l; F[b] = mad(F[b], d, k); F[a] = mad(F[a], d, -k * .7); } } }
    for (let i = 0; i < n; i++) {
      const it = st[i], w = this.t; it.v = mul(mad(it.v, F[i], dt), Math.exp(-dt * 9)); it.p = mad(it.p, it.v, dt); if (this.paper) this.tuck(it);
      const lo = DISC_Y + it.s.r * .8; if (it.p[1] < lo) it.p[1] = lo; it.grow = Math.min(1, it.grow + dt * 1.7); it.glow += ((it === held || it.sel ? 1 : 0) - it.glow) * Math.min(1, dt * 9);
      const h = Math.max(.3, it.L) * .012; it.sway = [Math.sin(w * .9 + it.p[0] * 1.3 + it.seed * .4) * h + Math.sin(w * 2.1 + it.seed) * h * .35, 0, Math.cos(w * .73 + it.p[2] * 1.1 + it.seed * .5) * h];
    }
    for (const it of this.items) if (it.s.table) { const g = [it.tab[0], DISC_Y, it.tab[1]]; it.p = add(it.p, mul(sub(g, it.p), Math.min(1, dt * 14))); it.grow = Math.min(1, it.grow + dt * 2); it.glow += ((it === held || it.sel ? 1 : 0) - it.glow) * Math.min(1, dt * 9); }
    const T = this.items.filter(i => i.s.table); for (const a of T) for (const b of T) if (a !== b && a !== held) { const dx = a.tab[0] - b.tab[0], dz = a.tab[1] - b.tab[1], l = Math.hypot(dx, dz) || .01, o = a.s.r + b.s.r - l; if (o > 0) { a.tab[0] += dx / l * o * .3; a.tab[1] += dz / l * o * .3; this.keepOnDisc(a); } }
    for (const it of this.leaving) it.out -= dt * 2.6; this.leaving = this.leaving.filter(i => i.out > 0);
  }
  // Heads stay inside the paper and look out of it. One that is too wide for its place slides up along the paper to where there is room.
  tuck(it) { if (SOFT[it.s.role] > .95) it.p[1] += Math.max(0, this.show - it.p[1]) * .3; for (const [c, r] of this.beads(it)) { const q = Math.hypot(c[0], c[2]) || .01, d = r * .9 - (this.paper(Math.atan2(c[0], c[2]), c[1]) - q) * .85; if (d > 0) { const s = Math.min(q, d * .85) / q; it.p = add(it.p, [-c[0] * s, d * .53, -c[2] * s]); } } }
  // Table things stay near the vase, clear of the vase foot.
  keepOnDisc(it) { const [x, z] = it.tab, l = Math.hypot(x, z) || .01, r = clamp(l, Math.min(DISC - .3, (this.vase.belly ?? this.vase.foot + .1) + it.s.r), DISC - it.s.r * .55); it.tab = [x / l * r, z / l * r]; }
  settle(k = 90) { for (const i of this.items) i.grow = 1; for (let i = 0; i < k; i++) this.step(1 / 40); }

  // Cubic from the water, through the mouth of the vase, to the head.
  curve(it) {
    const { rim, base = 0, glass } = this.vase, p = add(it.p, it.sway || [0, 0, 0]), f = this.face(it, p), az = Math.hypot(p[0], p[2]) > .02 ? norm([p[0], 0, p[2]]) : [Math.cos(it.seed), 0, Math.sin(it.seed)], side = [az[2], 0, -az[0]], out = clamp(Math.hypot(p[0], p[2]) / 1.3), sp = Math.sin(it.seed * 5) * .45;
    const M = add(add([0, this.rimY, 0], mul(az, rim[0] * (.12 + .62 * out))), mul(side, rim[0] * .5 * sp * (1 - out * .4)));
    const root = glass ? [-az[0] * base * .62 + side[0] * sp * .4, DISC_Y + .17, -az[2] * base * .62 + side[2] * sp * .4] : [M[0] * .4, this.rimY - .75, M[2] * .4];
    const dn = len(sub(M, root)), up = len(sub(p, M)), tm = clamp(dn / (dn + up * 1.04), .16, .8), c2 = mad(p, f, -up * .42 - .05), s = 1 - tm;
    const c1 = mul(sub(sub(sub(M, mul(root, s ** 3)), mul(c2, 3 * s * tm * tm)), mul(p, tm ** 3)), 1 / (3 * s * s * tm));
    return { root, c1, c2, tip: p, axis: norm(cross(GRAV, az)), len: Math.max(1.06, dn + up * 1.05), f, tm };
  }
  record(it, b, k) {
    const pal = it.s.pal[it.col % it.s.pal.length].lin, g = it.grow, e = 1 - (1 - g) ** 3, z = it.out ?? 1, pop = lerp(.35, 1, e) * (1 + Math.sin(g * Math.PI) * .10) * smooth(0, .8, z) * it.scale;
    if (it.s.table) { const y = (1 - e) * .9 + (1 - z) * .5; return put(b, k, upright([it.p[0], it.p[1] + y, it.p[2]], pal, { twist: it.twist, scale: pop, glow: it.glow, seed: it.seed })); }
    const c = this.curve(it), lift = (1 - e) * 1.5 + (1 - z) * 1.1; if (lift > .001) for (const q of ['root', 'c1', 'c2', 'tip']) c[q] = mad(c[q], q === 'tip' || q === 'c2' ? c.f : GRAV, lift);
    const fl = it.s.flap ? (Math.sin(this.t * 1.3 + it.seed) > .55 ? .55 + .5 * Math.sin(this.t * 15) : .42 + .25 * Math.sin(this.t * 1.9 + it.seed)) : 0;
    put(b, k, { ...c, pal, twist: it.twist, scale: pop, seed: it.seed, glow: it.glow, nod: this.nod(it), wing: fl, cut: c.tm + (SOFT[it.s.role] < .95 ? 2 : 0) });
  }
  // The vase's outside and the bow tied around it, for leaves to drape over. bow: size, height, how far its knot stands out, tied or not.
  knot() { const [R, y] = this.vase.neck, s = bowSize(R); return [s, y + DISC_Y, R + s * .19, this.ribbon ? 1 : 0]; }
  skirt() { return { wall: this.vase.wall, bow: this.knot(), relief: this.vase.bow }; }
  // The solid heads that everything else has to bend around (largest first, 32 at most).
  blooms() {
    const l = this.items.filter(i => !i.s.table && !i.s.flap && SOFT[i.s.role] > .95).sort((a, b) => b.s.r * b.scale - a.s.r * a.scale).slice(0, 32); this.bl ||= { a: new Float32Array(128), f: new Float32Array(128) };
    l.forEach((it, k) => { const p = add(it.p, it.sway || [0, 0, 0]), f = this.gaze(it, p); let c = 0; const g = it.grow, r = it.s.r * it.scale * smooth(.3, 1, g) * .94; for (; c < 3; c++) { this.bl.a[k * 4 + c] = p[c] + f[c] * it.s.r * .35 * it.scale; this.bl.f[k * 4 + c] = f[c]; } this.bl.a[k * 4 + 3] = r; this.bl.f[k * 4 + 3] = it.seed; });
    this.bl.n = l.length; return this.bl;
  }
  batches() {
    const by = new Map(), out = []; for (const it of [...this.items, ...this.leaving]) { if (!by.has(it.s.id)) by.set(it.s.id, []); by.get(it.s.id).push(it); }
    for (const [id, l] of by) { let b = this.buf.get(id); if (!b || b.length < l.length * STRIDE) this.buf.set(id, b = new Float32Array(Math.max(4, l.length * 2) * STRIDE)); l.forEach((it, k) => this.record(it, b, k)); out.push({ id, data: b, n: l.length }); }
    const v = this.vase, k = 1 - (1 - this.pop) ** 3, sc = lerp(.8, 1, k) + .05 * Math.sin(this.pop * Math.PI); const one = (key, o) => { let b = this.buf.get(key); if (!b) this.buf.set(key, b = new Float32Array(STRIDE)); put(b, 0, o); return b; };
    out.push({ id: 'v:' + v.id, data: one('v', upright([0, DISC_Y, 0], v.pal[this.vaseCol % v.pal.length].lin, { scale: sc })), n: 1, glass: v.glass });
    if (this.ribbon) out.push({ id: 'r:' + v.id, data: one('r', upright([0, DISC_Y, 0], [this.ribbon, this.ribbon, this.ribbon.map(x => x * .6 + .35)], { scale: sc })), n: 1 });
    return out;
  }
  // Nearest thing under a ray (already rotated into the turntable's frame).
  pick(ray, slack = 0) {
    let best = null, bd = 1e9; const test = (it, c, r) => { const v = sub(c, ray.o), t = dot(v, ray.d), d = len(sub(v, mul(ray.d, t))); r += slack; if (d < r && t - Math.sqrt(r * r - d * d) * .8 + d * .5 < bd) { bd = t - Math.sqrt(r * r - d * d) * .8 + d * .5; best = it; } };
    for (const it of this.items) if (it.s.table) test(it, [it.p[0], it.p[1] + it.s.r * .8, it.p[2]], it.s.r); else for (const [c, r] of this.beads(it)) test(it, c, r * .92);
    const { rim } = this.vase; test('vase', [0, DISC_Y + rim[1] * .3, 0], .72); test('vase', [0, DISC_Y + rim[1] * .7, 0], .6); return best;
  }
  // Slide a head along the dome around the vase mouth; pulling past the edge lengthens the stem.
  drag(it, ray, base) {
    if (it.s.table) { const t = (DISC_Y - ray.o[1]) / ray.d[1]; if (t < 0) return; it.tab = [ray.o[0] + ray.d[0] * t, ray.o[2] + ray.d[2] * t]; this.keepOnDisc(it); return; }
    const C = this.center, v = sub(ray.o, C), b = dot(v, ray.d), near = sub(v, mul(ray.d, b)), m = len(near); const [lo, hi] = limits(it.s);
    let L = clamp(base, lo, hi), p; if (m < L) p = add(v, mul(ray.d, -b - Math.sqrt(L * L - m * m))); else { p = near; L = clamp(m, lo, hi); }
    let d = norm(p); if (d[1] < -.12) { d[1] = -.12; d = norm(d); } it.dir = d; it.L = L;
  }
  // A florist's hand: find the roomiest spot that suits this kind of stem, favouring the side in view.
  suggest(s, yaw = 0) {
    if (s.table) { let best = null, bs = -1e9; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, p = [Math.sin(a) * 1.5, Math.cos(a) * 1.5], v = rotY([p[0], 0, p[1]], yaw); let sc = v[2] * .9 - Math.abs(Math.abs(v[0]) - .95) * .9; for (const o of this.items) if (o.s.table) sc -= Math.max(0, 1.2 - Math.hypot(o.tab[0] - p[0], o.tab[1] - p[1])) * 6; if (sc > bs) { bs = sc; best = p; } } return { tab: best }; }
    const st = this.items.filter(i => !i.s.table), role = s.role, [lo, hi] = limits(s); let best = null, bs = -1e9; const want = { focal: .62, accent: .8, filler: .72, line: .42, green: 1.08 }[role] ?? .7;
    for (let i = 0; i < 180; i++) {
      const y = 1 - (i % 90 + .5) / 90 * .84, far = i > 89 ? 1.3 : 1, q = Math.sqrt(1 - y * y), a = i * 2.39996 + .5, d = [Math.cos(a) * q, y, Math.sin(a) * q], v = rotY(d, yaw), pol = Math.acos(y);
      let L = { focal: 1.22 + .3 * y, accent: 1.5, filler: 1.45, line: 1.8 + .45 * y, green: 1.5 }[role] ?? 1.5; L = clamp(s.flap ? 2.1 : L * far, lo, hi); const p = add(this.center, mul(d, L));
      let sc = -Math.abs(pol - want) * .55 + (role === 'line' || role === 'green' ? -v[2] * .1 : v[2] * .42) + Math.sin(i * 7.1) * .04 - (far > 1 ? .22 : 0);
      for (const o of st) { const l = len(sub(o.p, p)), k = o.s.r + s.r; sc -= Math.max(0, k * 1.15 - l) * 2.4 + .05 / (l + .2) * (o.s.id === s.id ? 2.2 : 1); }
      if (sc > bs) { bs = sc; best = { dir: d, L }; }
    }
    return best;
  }
  save() { return { v: 1, vase: this.vase.id, vc: this.vaseCol, rb: this.ribbonId || null, items: this.items.map(i => ({ id: i.s.id, c: i.col, ...(i.s.table ? { t: i.tab.map(r3) } : { d: i.dir.map(r3), L: r3(i.L) }), w: r3(i.twist), s: r3(i.scale) })) }; }
  load(o, instant = false) { this.items = []; if (vaseById[o.vase]) this.setVase(o.vase, o.vc | 0); this.ribbonId = o.rb || null; for (const i of o.items || []) if (byId[i.id]) this.add(i.id, i.c | 0, i.d || [0, 1, 0], i.L || 1.5, { twist: i.w, scale: i.s, tab: i.t && [...i.t], instant }); }
}
const r3 = v => Math.round(v * 1000) / 1000;
export const limits = s => s.role === 'line' ? [1.1, 3.1] : s.role === 'green' ? [.9, 2.7] : [.75, 2.6];
