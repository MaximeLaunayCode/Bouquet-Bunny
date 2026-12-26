// WebGL2 renderer: shadow map -> HDR MSAA forward pass -> glass -> AO -> bloom -> composite.
import { SRC } from './shaders.js';
import { perspective, lookAt, ortho, mmul, invert, norm, mul, xform, sub } from './math.js';

export const STRIDE = 32; // floats per instance

const BARE = new Float32Array(32); // no vase to keep clear of
export class Renderer {
  constructor(canvas, shn = 4) { // shn: shadow samples along each side
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('webgl2');
    this.canvas = canvas; this.models = new Map(); this.sizes = [];
    this.fmt = gl.getExtension('EXT_color_buffer_float') ? gl.R11F_G11F_B10F : gl.getExtension('EXT_color_buffer_half_float') ? gl.RGBA16F : gl.RGBA8; // the first holds bright light in half the memory
    this.opts = { shn, ao: true, shadow: 2048, msaa: Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), fine: true };
    this.empty = gl.createVertexArray();
    this.build(); this.makeShadow();
  }
  build() {
    const d = `#define SHN ${this.opts.shn}\n`, P = (v, f) => this.program(v, f.replace('precision highp sampler2DShadow;\n', 'precision highp sampler2DShadow;\n' + d));
    this.pr = { main: P(SRC.MAIN_VS, SRC.MAIN_FS), glass: P(SRC.MAIN_VS, SRC.GLASS_FS), shadow: P(SRC.SHADOW_VS, SRC.SHADOW_FS), ...Object.fromEntries(['WALL', 'TABLE', 'SET'].map(k => [k, P(k === 'TABLE' ? SRC.TABLE_VS : SRC.FAR_VS, SRC.ROOM_FS.replace('precision highp int;', 'precision highp int;\n#define ' + k + '\n'))])), mote: P(SRC.MOTE_VS, SRC.MOTE_FS), beam: P(SRC.QUAD_VS, SRC.BEAM_FS), ao: P(SRC.QUAD_VS, SRC.AO_FS), blur: P(SRC.QUAD_VS, SRC.BLUR_FS), down: P(SRC.QUAD_VS, SRC.DOWN_FS), lens: P(SRC.QUAD_VS, SRC.LENS_FS), post: P(SRC.QUAD_VS, SRC.POST_FS) };
    for (const k in this.pr) this.pr[k] = this.linked(this.pr[k]); // asked only once all are on their way, so the browser can compile them side by side
  }
  program(vs, fs) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h);
    }
    gl.linkProgram(p); return p;
  }
  linked(p) {
    const gl = this.gl; if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(h => gl.getShaderInfoLog(h)).join('\n'));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; }
    return { p, u };
  }
  use(pr, vals) {
    const gl = this.gl; gl.useProgram(pr.p); let unit = 0; this.cur = pr;
    for (const k in pr.u) {
      const [loc, type] = pr.u[k], v = vals[k]; if (v === undefined) continue;
      if (type === gl.FLOAT) v.length ? gl.uniform1fv(loc, v) : gl.uniform1f(loc, v); else if (type === gl.FLOAT_VEC2) gl.uniform2fv(loc, v); else if (type === gl.FLOAT_VEC3) gl.uniform3fv(loc, v);
      else if (type === gl.FLOAT_VEC4) gl.uniform4fv(loc, v); else if (type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(loc, false, v);
      else { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(loc, unit++); }
    }
  }
  // lods: packed meshes from fine to coarse
  addModel(id, lods) {
    const gl = this.gl; this.dropModel(id);
    const inst = gl.createBuffer(), L = []; lods.forEach((m, j) => {
      if (j && m === lods[j - 1]) return L.push(L[j - 1]); // the same mesh twice needs no second copy
      const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 28, 12); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 28, 16);
      gl.vertexAttribPointer(3, 2, gl.UNSIGNED_SHORT, true, 28, 20); gl.vertexAttribIPointer(4, 4, gl.UNSIGNED_BYTE, 28, 24);
      for (let i = 0; i < 5; i++) gl.enableVertexAttribArray(i);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, inst);
      for (let i = 0; i < 8; i++) { gl.enableVertexAttribArray(5 + i); gl.vertexAttribPointer(5 + i, 4, gl.FLOAT, false, 128, i * 16); gl.vertexAttribDivisor(5 + i, 1); }
      gl.bindVertexArray(null); L.push({ vao, vb, ib, n: m.n, type: m.wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT });
    });
    this.models.set(id, { inst, L, cap: 0 });
  }
  dropModel(id) { const m = this.models.get(id), gl = this.gl; if (!m) return; gl.deleteBuffer(m.inst); if (m.far) gl.deleteBuffer(m.far); for (const l of m.L) { gl.deleteVertexArray(l.vao); gl.deleteBuffer(l.vb); gl.deleteBuffer(l.ib); } this.models.delete(id); }
  makeShadow() {
    const gl = this.gl, S = this.opts.shadow; if (this.sh) { gl.deleteTexture(this.sh.t); gl.deleteFramebuffer(this.sh.f); }
    const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, S, S);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    this.sh = { t, f, S };
  }
  setPlate(img) { this.plate = this.picture(img); this.setTex ||= this.plate; } // the painted room
  picture(img) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  stamp(t, [x, y], img) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); } // a new picture on part of an old one
  tex(w, h, fmt, levels = 1, filter) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, levels, fmt, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : filter || gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter || gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  }
  fbo(...att) { const gl = this.gl, f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); for (const [a, t] of att) gl.framebufferTexture2D(gl.FRAMEBUFFER, a, gl.TEXTURE_2D, t, 0); return f; }
  // pair: keep the size used before as well, to switch between standing still and moving without a hitch.
  size(w, h, pair) {
    if (!pair) this.sizes = this.sizes.filter(s => s.w === w && s.h === h || this.free(s.T));
    if (this.w === w && this.h === h) return; const gl = this.gl, was = this.sizes.findIndex(s => s.w === w && s.h === h);
    if (was >= 0) { const [s] = this.sizes.splice(was, 1); this.sizes.push(s); this.t = s.T; this.w = w; this.h = h; return; }
    while (this.sizes.length > 1) this.free(this.sizes.shift().T);
    this.w = w; this.h = h; const F = this.fmt, T = this.t = { tex: [], fb: [], rb: [] }, C0 = gl.COLOR_ATTACHMENT0, D = gl.DEPTH_ATTACHMENT;
    const tx = (...a) => { const t = this.tex(...a); T.tex.push(t); return t; }, fb = (...a) => { const f = this.fbo(...a); T.fb.push(f); return f; };
    const lv = Math.floor(Math.log2(Math.max(w, h))) + 1;
    T.col = tx(w, h, F, Math.min(lv, 6)); T.dep = tx(w, h, gl.DEPTH_COMPONENT24, 1, gl.NEAREST); T.f = fb([C0, T.col], [D, T.dep]);
    T.ms = gl.createFramebuffer(); T.fb.push(T.ms); gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms);
    for (const [a, f] of [[C0, F], [D, gl.DEPTH_COMPONENT24]]) { const r = gl.createRenderbuffer(); T.rb.push(r); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.opts.msaa, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, r); }
    this.sizes.push({ w, h, T });
    if (F === gl.R11F_G11F_B10F && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { this.fmt = gl.RGBA16F; this.free(this.sizes.pop().T); this.w = 0; return this.size(w, h, pair); }
    const hw = T.hw = Math.max(1, w >> 1), hh = T.hh = Math.max(1, h >> 1); T.ao = [tx(hw, hh, gl.RGBA8), tx(hw, hh, gl.RGBA8)]; T.aof = T.ao.map(t => fb([C0, t]));
    T.b = [[w >> 2, h >> 2], [w >> 4, h >> 4]].map(([a, b]) => { a = Math.max(1, a); b = Math.max(1, b); const t = [tx(a, b, F), tx(a, b, F)]; return { a, b, t, f: t.map(x => fb([C0, x])) }; });
  }
  free(T) { const gl = this.gl; T.tex.forEach(t => gl.deleteTexture(t)); T.fb.forEach(t => gl.deleteFramebuffer(t)); T.rb.forEach(t => gl.deleteRenderbuffer(t)); }
  camera(eye, at, fov, asp, shift = [0, 0]) {
    const D = Math.hypot(...sub(eye, at)), P = perspective(fov, asp, Math.max(1, D - 38), Math.max(40, D + 14)); P[8] = shift[0]; P[9] = shift[1]; const V = lookAt(eye, at), VP = mmul(P, V);
    this.cam = { P, V, VP, IP: invert(P), IVP: invert(VP), eye };
  }
  ray(nx, ny) { const a = xform(this.cam.IVP, [nx, ny, -1]), b = xform(this.cam.IVP, [nx, ny, 1]); return { o: a, d: norm(sub(b, a)) }; }
  quad(f, w, h, pr, vals) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (f) gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]); gl.viewport(0, 0, w, h); this.use(pr, vals); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  drawList(list, lod, all) { // all: the same detail for everything, whatever a batch asks for
    const gl = this.gl; for (const b of list) { const m = this.models.get(b.id); if (!m || !b.n) continue; const l = m.L[Math.min(all ? lod : b.lod ?? lod, m.L.length - 1)]; gl.bindVertexArray(l.vao); gl.drawElementsInstanced(gl.TRIANGLES, l.n, l.type, 0, b.n); }
  }
 // Bouquets standing elsewhere share models, so their instances share one buffer and each draw starts further along.
  stow(groups) {
    const gl = this.gl, by = new Map(); for (const g of groups) for (const b of g.batches) if (this.models.has(b.id) && b.n) { by.has(b.id) || by.set(b.id, []); by.get(b.id).push(b); }
    for (const [id, l] of by) { const m = this.models.get(id), n = l.reduce((s, b) => s + b.n, 0); m.far ||= gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, m.far); gl.bufferData(gl.ARRAY_BUFFER, n * STRIDE * 4, gl.DYNAMIC_DRAW); let at = 0; for (const b of l) { b.at = at; gl.bufferSubData(gl.ARRAY_BUFFER, at * STRIDE * 4, b.data, 0, b.n * STRIDE); at += b.n; } }
  }
  drawGroups(groups, lod, glass = false, near = false) { // near: a group may ask for finer flowers
    const gl = this.gl, point = (m, buf, at) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); for (let i = 0; i < 8; i++) gl.vertexAttribPointer(5 + i, 4, gl.FLOAT, false, 128, at * 128 + i * 16); };
    for (const g of groups) { this.use(this.cur, { uPlace: g.place, uYaw: g.yaw || 0, uRimY: g.rimY ?? -99, uRimR: g.rimR ?? 1, uBaseR: g.baseR ?? 1, 'uWallR[0]': g.wall || BARE, uBow: g.bow || [0, 0, 0, 0], 'uRelief[0]': g.relief, uWrap: g.wrap ? 1 : 0, uBlooms: g.blooms?.n || 0, 'uBloom[0]': g.blooms?.a, 'uBloomF[0]': g.blooms?.f }); for (const b of g.batches) { const m = this.models.get(b.id); if (!m || !b.n || !!b.glass !== glass) continue; const l = m.L[Math.min(near ? g.lod ?? lod : lod, m.L.length - 1)]; gl.bindVertexArray(l.vao); point(m, m.far, b.at); gl.drawElementsInstanced(gl.TRIANGLES, l.n, l.type, 0, b.n); point(m, m.inst, 0); } }
  }
  /* scene: {batches:[{id,data,n,glass?}], lens?:[distance in focus, strength, widest blur in pixels, looks around], look, time, yaw, rimY, disc, room:boolean, motes} ; out: framebuffer or null */
  render(sc, out = null, ow = this.canvas.width, oh = this.canvas.height) {
    const gl = this.gl, T = this.t, K = sc.look, c = this.cam;
    for (const b of sc.batches) { const m = this.models.get(b.id); if (!m || !b.n) continue; gl.bindBuffer(gl.ARRAY_BUFFER, m.inst); if (m.cap < b.data.length) { gl.bufferData(gl.ARRAY_BUFFER, b.data.byteLength, gl.DYNAMIC_DRAW); m.cap = b.data.length; } gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.data, 0, b.n * STRIDE); }
    if (sc.groups) this.stow(sc.groups);
    const sun = norm(K.sun), ctr = [...(sc.focus || [0, 2.3, 0])], R = sc.shadowR || 4.6;
    // Kept shadows are looked up where they were drawn. A view that glides along keeps them until it nears their edge, then draws them a little ahead.
    const D = this.drawn, keep = D && D.R === R && (sc.glide ? Math.abs(ctr[0] - D.x) < .7 : sc.keepShadow); if (!keep) ctr[0] += .5 * (sc.glide || 0);
    let LVP = mmul(ortho(R, R, 1, 22), lookAt([ctr[0] + sun[0] * 11, ctr[1] + sun[1] * 11, ctr[2] + sun[2] * 11], ctr)), grain = this.sh.S / 2;
    for (const i of [12, 13]) LVP[i] = Math.round(LVP[i] * grain) / grain; // whole texels, so shadows hold still while the view moves
    if (keep) LVP = D.LVP; else this.drawn = { LVP, R, x: ctr[0] };
    const U = { uVP: c.VP, uInvVP: c.IVP, uLVP: LVP, uEye: c.eye, uSun: sun, uSunC: K.sunC, uSky: K.sky, uGround: K.ground, uWall: K.wall, uOut1: K.out1, uOut2: K.out2, uRoom: K.room, uWood: K.table, uLight: K.light, uSat: K.sat, uSpan: sc.span || [13.7, 5.2, 0], uPlate: this.plate, uSetTex: this.setTex, uSet: sc.set || [0, 0, 1, 0], uDapple: sc.dapple || 0, uBeam: sc.beam || 0, uLampP: sc.lampP || [0, 0, 0, 0], uLampC: sc.lampC || [0, 0, 0], uPlace: [0, 0, 0, 1], uTime: sc.time, uYaw: sc.yaw || 0, uRimY: sc.rimY ?? -99, uRimR: sc.rimR ?? 1, uBaseR: sc.baseR ?? 1, 'uWallR[0]': sc.wall || BARE, uBow: sc.bow || [0, 0, 0, 0], 'uRelief[0]': sc.relief, uWrap: 0, uBlooms: sc.blooms?.n || 0, 'uBloom[0]': sc.blooms?.a, 'uBloomF[0]': sc.blooms?.f, uNight: K.night, uRain: K.rain, uShadow: this.sh.t, uDisc: sc.disc || 0, uRes: [this.w, this.h] };
    const solid = sc.batches.filter(b => !b.glass), glass = sc.batches.filter(b => b.glass);
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
    // 1. shadows
    if (!keep) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sh.f); gl.viewport(0, 0, this.sh.S, this.sh.S); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    this.use(this.pr.shadow, U); this.drawList(solid.filter(b => !b.noShadow), 2, true); if (sc.groups) this.drawGroups(sc.groups, 2); gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    // 2. scene
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); gl.viewport(0, 0, this.w, this.h); gl.clearColor(...(sc.clear || [0, 0, 0]), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.use(this.pr.main, U); this.drawList(solid, this.opts.fine ? 0 : 1); if (sc.groups) this.drawGroups(sc.groups, 2, false, true);
    if (sc.room) {
      gl.bindVertexArray(this.empty); if (sc.set) { this.use(this.pr.SET, U); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      else { this.use(this.pr.TABLE, U); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); this.use(this.pr.WALL, U); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    }
    const resolve = bits => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.f); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, bits, gl.NEAREST); };
    // 3. glass, back walls first. The front walls of the vase on the table show its back walls, small ones on a shelf do without: every copy is costly on phones.
    const far = sc.groups?.some(g => g.batches.some(b => b.glass)); if (glass.length || far) for (const sides of glass.length ? [[-1], [1]] : [[-1, 1]]) {
      resolve(gl.COLOR_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, T.col); gl.generateMipmap(gl.TEXTURE_2D);
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); for (const side of sides) { this.use(this.pr.glass, { ...U, uScene: T.col, uSide: side }); this.drawList(glass, 0); if (far) this.drawGroups(sc.groups, 2, true); }
    }
    if (sc.motes) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); this.use(this.pr.mote, { ...U, uPx: this.h }); gl.bindVertexArray(this.empty); gl.drawArrays(gl.POINTS, 0, sc.motes); gl.disable(gl.BLEND); gl.depthMask(true); }
    if (sc.beam) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); this.use(this.pr.beam, U); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); }
    const cut = sc.alpha, ao = this.opts.ao && !cut; resolve(gl.COLOR_BUFFER_BIT | (ao || cut ? gl.DEPTH_BUFFER_BIT : 0)); gl.disable(gl.DEPTH_TEST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); // phones need not write these samples to memory
    // 4. ambient occlusion, bloom, composite
    if (ao) {
      this.quad(T.aof[0], T.hw, T.hh, this.pr.ao, { uDepth: T.dep, uP: c.P, uIP: c.IP, uPix: [1 / this.w, 1 / this.h] });
      this.quad(T.aof[1], T.hw, T.hh, this.pr.blur, { uT: T.ao[0], uDir: [.8 / T.hw, 0] }); this.quad(T.aof[0], T.hw, T.hh, this.pr.blur, { uT: T.ao[1], uDir: [0, .8 / T.hh] });
    }
    let pic = T.col; const lens = ao && sc.lens; if (lens) {
      if (!T.lens) { T.tex.push(T.lens = this.tex(this.w, this.h, this.fmt)); T.fb.push(T.lensf = this.fbo([gl.COLOR_ATTACHMENT0, T.lens])); }
      this.quad(T.lensf, this.w, this.h, this.pr.lens, { uT: T.col, uAO: T.ao[0], uDepth: T.dep, uIP: c.IP, uPix: [1 / this.w, 1 / this.h], uLens: lens }); pic = T.lens;
    }
    let src = pic, d = [1 / this.w, 1 / this.h];
    T.b.forEach((b, i) => { this.quad(b.f[0], b.a, b.b, this.pr.down, { uT: src, uDir: d, uThr: i ? -2 : 1.0 }); this.quad(b.f[1], b.a, b.b, this.pr.blur, { uT: b.t[0], uDir: [1.3 / b.a, 0] }); this.quad(b.f[0], b.a, b.b, this.pr.blur, { uT: b.t[1], uDir: [0, 1.3 / b.b] }); src = b.t[0]; d = [1 / b.a, 1 / b.b]; });
    this.quad(out, ow, oh, this.pr.post, { uT: pic, uAO: cut ? T.dep : T.ao[0], uB1: T.b[0].t[0], uB2: T.b[1].t[0], uTint: K.vig, uHasAO: ao && !lens ? 1 : 0, uGrain: cut ? 0 : .010, uAlpha: cut ? 1 : 0, uRes: [ow, oh] });
  }
}
