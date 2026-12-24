// Procedural mesh builder: petals, leaves, tubes, lathes and a voxel ambient-occlusion bake.
import { TAU, clamp, lerp, mmul, mat4, frame, noise, cross, norm, sub, add, mul, xform } from './math.js';

export const PAT = { plain: 0, petal: 1, leaf: 2, stem: 3, velvet: 4, spots: 5, blade: 6, glow: 7, wing: 8, bark: 9, matte: 10, glaze: 11, speckle: 12, terra: 13, delft: 14, satin: 15, marble: 16, wood: 17, paint: 18, paintLeaf: 19, paintStem: 20, porcelain: 21, board: 22, plaster: 23, stones: 24, bricks: 25, burlap: 26, print: 27 };

export class Mesh {
  constructor(q = 1) {
    this.q = q; this.P = []; this.N = []; this.C = []; this.U = []; this.M = []; this.I = [];
    this.m = mat4(); this.set({ pat: 0, tr: 0, ro: .6, tint: 0 });
  }
  set(o) { this.mat = { ...this.mat, ...o }; return this; }
  // Run fn with a local frame: Y axis along dir, origin at p.
  at(p, dir, roll, s, fn) { const k = this.m; this.m = mmul(k, frame(p, dir, roll, s)); fn(); this.m = k; }
  vert(p, n, c, u, v) {
    const m = this.m, { pat, tr, ro, tint } = this.mat;
    this.P.push(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]);
    const x = m[0] * n[0] + m[4] * n[1] + m[8] * n[2], y = m[1] * n[0] + m[5] * n[1] + m[9] * n[2], z = m[2] * n[0] + m[6] * n[1] + m[10] * n[2], l = Math.hypot(x, y, z) || 1;
    this.N.push(x / l, y / l, z / l);
    this.C.push(c[0], c[1], c[2], c.length > 3 ? c[3] : 1); this.U.push(u, v); this.M.push(pat, tr, ro, tint);
    return this.P.length / 3 - 1;
  }
  // Generic surface: f(u,v) -> point, col(u,v) -> colour. Normals come from finite differences.
  grid(nu, nv, f, col, flip = false) {
    const g = [], b = this.P.length / 3, W = nu + 1, cf = typeof col === 'function' ? col : () => col;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) g.push(f(i / nu, j / nv));
    const wrap = len2(g[0], g[nu]) < 1e-9 && len2(g[W * (nv >> 1)], g[W * (nv >> 1) + nu]) < 1e-9;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const il = i > 0 ? i - 1 : wrap ? nu - 1 : 0, ir = i < nu ? i + 1 : wrap ? 1 : nu;
      let du = sub(g[j * W + ir], g[j * W + il]);
      if (du[0] * du[0] + du[1] * du[1] + du[2] * du[2] < 1e-12) { const k = j ? j - 1 : 1; du = sub(g[k * W + ir], g[k * W + il]); }
      const dv = sub(g[Math.min(j + 1, nv) * W + i], g[Math.max(j - 1, 0) * W + i]);
      let n = norm(cross(du, dv)); if (flip) n = mul(n, -1);
      this.vert(g[j * W + i], n, cf(i / nu, j / nv), i / nu, j / nv);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = b + j * W + i, c = a + W;
      if (flip) this.I.push(a, a + 1, c, a + 1, c + 1, c); else this.I.push(a, c, a + 1, a + 1, c, c + 1);
    }
  }
  /* A petal grows from (r0,y0) in the plane at angle phi. `th(v)` is its angle from vertical at v.
     L(s) trims the outline, wid(v) is the half-width profile, cup is 1/curvature radius,
     wrap follows the flower axis, fold makes a keel, ruf ruffles the rim, edge rolls the sides back. */
  petal(o) {
    const { len = 1, w = .3, r0 = 0, y0 = 0, phi = 0, th, wid, L = () => 1, cup = 0, wrap = 0, fold = 0, ruf = 0, rufF = 3, edge = 0, seed = 0, twist = 0, col, nu = 8, nv = 10, side = 0 } = o;
    const S = 28, R = [r0], Y = [y0], T = [th(0)];
    for (let i = 1; i <= S; i++) { const a = th((i - .5) / S); R.push(R[i - 1] + Math.sin(a) * len / S); Y.push(Y[i - 1] + Math.cos(a) * len / S); T.push(th(i / S)); }
    const cp = Math.cos(phi), sp = Math.sin(phi), q = this.q;
    const f = (u, v) => {
      const s = u * 2 - 1, vv = v * L(s), x = Math.min(vv * S, S - .001), i = x | 0, t = x - i;
      let r = lerp(R[i], R[i + 1], t), y = lerp(Y[i], Y[i + 1], t); const a = lerp(T[i], T[i + 1], t);
      const hw = w * wid(vv), X = s * hw; let k = cup;
      if (wrap) k = 1 / (Math.max(Math.abs(r), .02) * wrap);
      let lat = X, inn = 0;
      if (Math.abs(k) > 1e-3) { const g = clamp(X * k, -2.9, 2.9); lat = Math.sin(g) / k; inn = (1 - Math.cos(g)) / k; }
      let nr = -Math.cos(a), ny = Math.sin(a);
      const as = Math.abs(s);
      const out = fold * as * hw - edge * as ** 3 * vv * hw + ruf * (as * as * .7 + vv * vv * .6) * vv * noise(s * rufF + seed * 7.3, vv * rufF * .8 + seed * 3.1);
      if (wrap) { r -= inn; inn = 0; }
      r += (inn + out) * nr; y += (inn + out) * ny;
      if (twist) { const g = twist * vv, c = Math.cos(g), n = Math.sin(g), l0 = lat; lat = l0 * c; y += l0 * n * Math.sin(a); r -= l0 * n * Math.cos(a); }
      lat += side * vv * vv;
      return [r * cp - lat * sp, y, r * sp + lat * cp];
    };
    this.grid(Math.max(2, Math.round(nu * q)), Math.max(q < .4 ? 2 : 3, Math.round(nv * q)), f, typeof col === 'function' ? (u, v) => col(u * 2 - 1, v * L(u * 2 - 1)) : col, true);
  }
  tube(pts, rad, sides, col, cap = false) {
    const n = pts.length - 1, s = Math.max(3, Math.round(sides * Math.min(1, this.q + .15))), fr = [];
    let ref = null;
    for (let i = 0; i <= n; i++) {
      const t = norm(sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)]));
      if (!ref) ref = norm(cross(t, Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0]));
      ref = norm(sub(ref, mul(t, ref[0] * t[0] + ref[1] * t[1] + ref[2] * t[2]))); fr.push([ref, cross(t, ref)]);
    }
    const rf = typeof rad === 'function' ? rad : () => rad;
    this.grid(s, n + (cap ? 1 : 0), (u, v) => {
      let i = Math.round(v * (n + (cap ? 1 : 0))), r = 0;
      if (i <= n) r = rf(i / n); else i = n;
      const a = -u * TAU, x = Math.cos(a) * r, y = Math.sin(a) * r;
      return add(pts[i], add(mul(fr[i][0], x), mul(fr[i][1], y)));
    }, col);
  }
  // Surface of revolution, prof(v) -> [radius, y]; mod(angle, v) scales the radius.
  lathe(prof, nu, nv, col, mod) {
    this.grid(Math.round(nu * this.q), Math.round(nv * this.q), (u, v) => {
      const [r, y] = prof(v), a = -u * TAU, k = r * (mod ? mod(u, v) : 1);
      return [Math.cos(a) * k, y, Math.sin(a) * k];
    }, col);
  }
  ball(p, r, col, nu = 8, nv = 6, sy = 1) {
    this.grid(Math.max(this.q < .4 ? 3 : 4, Math.round(nu * this.q)), Math.max(this.q < .4 ? 2 : 3, Math.round(nv * this.q)), (u, v) => {
      const a = -u * TAU, b = (v - .5) * Math.PI, c = Math.cos(b) * r;
      return [p[0] + Math.cos(a) * c, p[1] + Math.sin(b) * r * sy, p[2] + Math.sin(a) * c];
    }, col);
  }
  // Stem running straight down from the head at y=0. The vertex shader bends it along its curve.
  stem(r = .035, col = [.33, .47, .22], col2 = null, L = 7) {
    this.set({ pat: PAT.stem, tr: .1, ro: .55, tint: 0 });
    const n = this.q < .4 ? 16 : 34, c2 = col2 || col;
    this.grid(Math.max(5, Math.round(9 * this.q)), n, (u, v) => {
      const a = -u * TAU, y = -L * (1 - v), k = r * (1 + .25 * (1 - v)); return [Math.cos(a) * k, y, Math.sin(a) * k];
    }, (u, v) => { const t = clamp((1 - v) * 3); return [lerp(c2[0], col[0], t), lerp(c2[1], col[1], t), lerp(c2[2], col[2], t)]; });
  }

  // Voxel AO: splat triangle area into a grid, then march a few rays from each occupied cell.
  bakeAO(strength = 1, yMin = -3) {
    const { P, C, I } = this, R = 34, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < P.length; i += 3) { if (P[i + 1] < yMin) continue; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[i + k]); hi[k] = Math.max(hi[k], P[i + k]); } }
    const ext = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) + 1e-3, h = ext / (R - 4), o = [0, 1, 2].map(k => (lo[k] + hi[k]) / 2 - h * R / 2);
    const D = new Float32Array(R * R * R), id = (x, y, z) => (z * R + y) * R + x;
    const cell = (x, y, z) => { const i = (x - o[0]) / h | 0, j = (y - o[1]) / h | 0, k = (z - o[2]) / h | 0; return i < 0 || j < 0 || k < 0 || i >= R || j >= R || k >= R ? -1 : id(i, j, k); };
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; if (P[a + 1] < yMin) continue;
      const e = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], g = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], x = cross(e, g);
      const A = Math.hypot(...x) / 2 / (h * h) / 4;
      for (const [s, t] of [[.33, .33], [.7, .15], [.15, .7], [.12, .12]]) { const q = cell(P[a] + e[0] * s + g[0] * t, P[a + 1] + e[1] * s + g[1] * t, P[a + 2] + e[2] * s + g[2] * t); if (q >= 0) D[q] += A; }
    }
    for (let i = 0; i < D.length; i++) D[i] = Math.min(.62, D[i] * .42);
    const dirs = []; for (let i = 0; i < 16; i++) { const y = 1 - (i + .5) / 16 * 1.75, r = Math.sqrt(1 - y * y), a = i * 2.39996; dirs.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
    const A = new Float32Array(D.length).fill(-1);
    for (let z = 1; z < R - 1; z++) for (let y = 1; y < R - 1; y++) for (let x = 1; x < R - 1; x++) {
      const i = id(x, y, z);
      if (!(D[i] || D[i + 1] || D[i - 1] || D[i + R] || D[i - R] || D[i + R * R] || D[i - R * R])) continue;
      let sum = 0;
      for (const d of dirs) { let T = 1; for (let s = 1.6; s < 11 && T > .05; s += 1.1) { const X = x + .5 + d[0] * s | 0, Y = y + .5 + d[1] * s | 0, Z = z + .5 + d[2] * s | 0; if (X < 0 || Y < 0 || Z < 0 || X >= R || Y >= R || Z >= R) break; T *= 1 - D[id(X, Y, Z)]; } sum += T; }
      A[i] = sum / 16;
    }
    for (let i = 0; i < P.length / 3; i++) {
      const y = P[i * 3 + 1]; if (y < yMin) continue;
      const fx = (P[i * 3] - o[0]) / h - .5, fy = (y - o[1]) / h - .5, fz = (P[i * 3 + 2] - o[2]) / h - .5, X = Math.floor(fx), Y = Math.floor(fy), Z = Math.floor(fz);
      let s = 0, w = 0;
      for (let k = 0; k < 8; k++) {
        const a = k & 1, b = k >> 1 & 1, c = k >> 2, q = A[id(X + a, Y + b, Z + c)];
        if (q >= 0) { const W = (a ? fx - X : 1 - fx + X) * (b ? fy - Y : 1 - fy + Y) * (c ? fz - Z : 1 - fz + Z); s += q * W; w += W; }
      }
      if (w > .01) C[i * 4 + 3] *= lerp(1, clamp(s / w * 1.25 + .02), strength);
    }
    return this;
  }
  // Interleave to 28 bytes per vertex.
  pack() {
    const n = this.P.length / 3, buf = new ArrayBuffer(n * 28), f = new Float32Array(buf), b = new Uint8Array(buf), s = new Int8Array(buf), h = new Uint16Array(buf);
    for (let i = 0; i < n; i++) {
      const o = i * 28;
      f[i * 7] = this.P[i * 3]; f[i * 7 + 1] = this.P[i * 3 + 1]; f[i * 7 + 2] = this.P[i * 3 + 2];
      for (let k = 0; k < 3; k++) s[o + 12 + k] = Math.round(this.N[i * 3 + k] * 127);
      for (let k = 0; k < 4; k++) b[o + 16 + k] = clamp(this.C[i * 4 + k]) * 255 + .5 | 0;
      h[i * 14 + 10] = clamp(this.U[i * 2]) * 65535; h[i * 14 + 11] = clamp(this.U[i * 2 + 1]) * 65535;
      b[o + 24] = this.M[i * 4]; b[o + 25] = clamp(this.M[i * 4 + 1]) * 255; b[o + 26] = clamp(this.M[i * 4 + 2]) * 255; b[o + 27] = this.M[i * 4 + 3];
    }
    return { v: buf, i: n < 65536 ? new Uint16Array(this.I) : new Uint32Array(this.I), n: this.I.length, wide: n >= 65536 };
  }
}
const len2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

// Quadratic path sampled into n points, handy for branches.
export const arc = (a, b, c, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = 1 - t; return [0, 1, 2].map(k => a[k] * s * s + 2 * b[k] * s * t + c[k] * t * t); });
export { xform };
