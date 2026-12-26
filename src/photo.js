// The photo mode: a camera to turn, bring closer and focus, neighbours who sit down beside the bouquet, and the print that comes out.
import { clamp, lerp, lin, rotY, smooth, sub, add, mul, norm } from './math.js';
import { FOLK, folkById } from './folk.js';
import { faces } from './cardview.js';
import { figure } from './walking.js';
import { Stage, build, needFolk } from './scenes.js';
import { arm, leg } from './neighbours.js';
import { onKeyboard, hears, ask } from './app.js';
import { INKS, INK_NAMES, paint, createPen, read as strokes, write as inked } from './pen.js';

const $ = id => document.getElementById(id), { sin, cos, tan, atan, atan2, hypot, max, min, abs, PI } = Math;
const FOV = .46, NEAREST = 2.7, BIG = 1.35, HEAD = 1.32; // BIG: how large the neighbours are beside a vase, HEAD: how high their heads are when they sit
const FORMATS = [['Portrait', 4 / 5, 1536], ['Square', 1, 1720], ['Story', 9 / 16, 1296]]; // name, shape, width of the photo in pixels
const EDGE = .05, FOOT = .23; // the paper around the photo, in widths of the photo
// How large the paper is and how much of it stands beside the photo, in widths of the photo. s: a photo as numbers, see take().
const sizeOf = s => { const h = 1 / FORMATS[s.f][1]; return s.plain ? { side: 0, w: 1, h } : { side: EDGE, w: 1 + 2 * EDGE, h: h + EDGE + FOOT }; };
export const SHAPES = FORMATS.length, LINE = 32, printSize = sizeOf, retakeWidth = s => min(1200, 1500 * FORMATS[s.f][1]); // large enough for every picture of a sent bouquet
// The finished print: the paper, the photo, the line of writing and the drawing. z: the width of the photo in pixels. The font has to be there already.
export function develop(photo, s, z, ink = '#57382e') {
  const p = sizeOf(s), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.round(p.w * z); c.height = Math.round(p.h * z);
  x.fillStyle = '#fffaf0'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(photo, p.side * z, p.side * z, z, z / FORMATS[s.f][1]);
  if (!s.plain && s.line) { const font = n => `600 ${n}px Cav, cursive`; let n = .088 * z; x.font = font(n); n *= min(1, z / x.measureText(s.line).width); x.font = font(n); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s.line, c.width / 2, c.height - FOOT * z / 2); }
  paint(x, strokes(s.ink), p.side * z, p.side * z, z); return c;
}
const SVG = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;

// a: what main.js lends: B, cam, cv, R, grow, snd, toast, store, icon, coarse, calm, hang(cy, D, fov, asp, shift), draw(dt, keep, more), fit, dissolve, light, pack: the bouquet as it is, send(photo): on to the card
export function createPhoto(a) {
  const { B, cam, cv, grow, snd, toast, store } = a, st = new Stage(), body = document.body;
  let on = false, format = clamp(store.get('format', 0) | 0, 0, 2), guests = [], seen = null, focus = null, k = 1, pan = [0, 0], was = .2, frame = null, snap = false, now = null;
  let soft = clamp(+store.get('soft', .5) || 0); // how much melts away: 0 nothing, 1 all but what is in focus
  const ease = {}; // values that glide after what they should be

  /* ---------- the neighbours ---------- */
  const people = () => grow.on ? grow.G.people() : FOLK.filter(f => !f.level);
  const loud = st.add; st.add = (id, o) => loud(id, { ...o, root: mul(o.root, zoomed), c1: mul(o.c1, zoomed), c2: mul(o.c2, zoomed), tip: mul(o.tip, zoomed), scale: (o.scale || 1) * zoomed }); let zoomed = BIG;
  const need = (R, id) => { needFolk(R, folkById[id]); build(R, 'arm', arm, 3, .62); build(R, 'leg', leg, 3, .62); };
  function invite(id) {
    const i = guests.findIndex(g => g.id === id && !g.gone); if (i >= 0) { guests[i].gone = true; snd.drop(); } else {
      const R = a.R(); need(R, id);
      const here = guests.filter(g => !g.gone); if (here.length > 1) here[0].gone = true; guests.push({ id, side: 0, in: 0, at: null }); snd.place(guests.length);
    }
    seen = null; if (focus && focus.id) focus = null; drawFaces(); store.set('guests', guests.filter(g => !g.gone).map(g => g.id));
  }
  // The roomiest place beside the vase: clear of the small things on the table, with no flower in their face.
  function place(side) {
    const near = max((B.vase.belly ?? B.vase.foot + .1) + .64, 1.3), low = B.items.map(i => ({ p: rotY(i.p, cam.yaw), r: i.s.r * i.scale, table: i.s.table })); let best = null, bs = 1e9;
    for (const s of side ? [side] : [1, -1]) for (let r = near; r < near + 1.1; r += .15) for (let g = .55; g < 1.5; g += .12) {
      const x = s * sin(g) * r, z = cos(g) * r; let c = (r - near) * .9 + abs(g - 1.05) * .5 + (s < 0 ? .02 : 0);
      for (const { p, r: q, table } of low) c += table ? max(0, q + .52 - hypot(p[0] - x, p[2] - z)) * 5 : max(0, q * .9 + .42 - hypot(p[0] - x, p[1] - HEAD, p[2] - z)) * 2.2 + (p[2] > z ? max(0, q * .9 + .4 - hypot(p[0] - x, p[1] - HEAD)) * 1.6 : 0);
      if (c < bs) { bs = c; best = { side: s, at: [x, z] }; }
    }
    return best;
  }
  function seat(dt) {
    if (!pts.size && abs(cam.vy) < .1 && (seen == null || abs(seen - cam.yaw) > .03)) { seen = cam.yaw; const l = guests.filter(g => !g.gone); l.forEach((g, i) => { const q = place(i ? -l[0].side : l.length > 1 ? g.side : 0); g.side = q.side; g.goal = q.at; }); }
    st.clear(); guests = guests.filter(g => { g.in = clamp(g.in + (g.gone ? -dt / .22 : dt / .5)); return !(g.gone && g.in <= 0); });
    for (const g of guests) {
      const e = 1 - Math.exp(-dt * 5); g.goal ||= g.at || [1.5, .8]; g.at = g.at && !snap ? g.at.map((v, i) => lerp(v, g.goal[i], e)) : [...g.goal]; const t = g.in, pop = a.calm || g.gone ? smooth(0, 1, t) : 1 + (t - 1) ** 3 * (1 - 2.6 * t); // grows a little past its size and settles
      settle(g, now?.eye || [0, 3, 10], pop, a.calm ? 0 : .5 * (1 - smooth(0, .8, t)));
    }
  }
  function settle({ id, at: [x, z] }, eye, pop = 1, lift = 0) { zoomed = max(.01, BIG * pop); const see = atan2(eye[0] - x, eye[2] - z); figure(st, id, lin(folkById[id].f), { at: rotY([x / zoomed, 0, z / zoomed], -cam.yaw), yaw: see - x * .10 - cam.yaw, look: see - cam.yaw, time: B.t, sit: 1, lift }); }
  const headOf = g => [g.at[0], HEAD, g.at[1] + .3];

  /* ---------- the camera ---------- */
  const glide = (n, to, dt, speed = 9) => ease[n] = ease[n] == null || snap ? to : lerp(ease[n], to, 1 - Math.exp(-dt * speed));
  function layout() {
    const box = $('shootArea').getBoundingClientRect(), s = FORMATS[format][1], w = min(box.width, box.height * s), h = w / s, x = box.left + (box.width - w) / 2, y = box.top + (box.height - h) / 2, W = innerWidth, H = innerHeight;
    Object.assign($('frame').style, { width: w + 'px', height: h + 'px', left: x + 'px', top: y + 'px' }); frame = { fw: w / W, fh: h / H, shift: [-((x + w / 2) / W * 2 - 1), -(1 - (y + h / 2) / H * 2)] };
  }
  // h: the height of the photo in pixels, looks: how many times the lens looks around. A wide blur needs more.
  const lens = (h, looks, far = now.far, s = soft) => s ? [far, lerp(17, 4.5, smooth(3.5, 10, far)) * 12 * s ** 1.3, h * (.026 + .05 * s), Math.round(looks * (1 + s / 2))] : null;
  // Where the camera is now. Returns what to add to the picture.
  function view(dt) {
    let hi = max(B.rimY + 1.6, 3.6), wd = 1.9; for (const i of B.items) if (!i.s.table) { const f = B.face(i); hi = max(hi, i.p[1] + max(i.s.r * .9, i.s.top * f[1] + .1) * i.scale); wd = max(wd, hypot(i.p[0], i.p[2]) + (i.s.r * .8 + i.s.top * .5 * hypot(f[0], f[2])) * i.scale); }
    seat(dt); for (const g of guests) if (!g.gone) wd = max(wd, abs(g.goal[0]) + .85);
    const asp = cv.width / cv.height, H = glide('hi', hi, dt, 4), need = max((H + .7) / frame.fh, 2.05 * glide('wd', wd, dt, 4) / (asp * frame.fw)), D = glide('D', need / 2 / tan(FOV / 2) + 1.1, dt), cy = (H - .15) / 2, shift = [glide('sx', frame.shift[0], dt), glide('sy', frame.shift[1], dt)], least = NEAREST / D;
    a.hang(cy, D, FOV, asp, shift); k = max(k, least);
    const to = focus ? focus.guest ? headOf(focus.guest) : rotY(focus.item.p, cam.yaw) : [0, cy + .5, .95], F = to.map((v, i) => glide('f' + i, v, dt, 6)), zoom = glide('k', k, dt, 11), c = smooth(.95, .5, zoom), P = pan.map((v, i) => glide('p' + i, v, dt, 14));
    const at = [F[0] * c + P[0], lerp(cy, F[1], c) + P[1], F[2] * c], d = D * zoom, eye = [at[0], max(.3, at[1] + sin(cam.pitch) * d), at[2] + cos(cam.pitch) * d], dir = norm(sub(at, eye)), far = sub(F, eye).reduce((s, v, i) => s + v * dir[i], 0);
    now = { eye, at, asp, shift, far: max(1, far) }; a.R().camera(eye, at, FOV, asp, shift); snap = false;
    return { batches: st.batches(), lens: lens(cv.height * frame.fh, 36) };
  }
  // Exactly what is inside the frame, as numbers. They are enough to take the photo again, here or on a friend's phone.
  const r3 = v => Math.round(v * 1000) / 1000, numbers = () => ({ f: format, eye: now.eye.map(r3), at: now.at.map(r3), fov: r3(2 * atan(tan(FOV / 2) * frame.fh)), room: cam.span.map(r3), far: r3(now.far), soft: r3(soft), who: guests.filter(g => !g.gone).map(g => [g.id, ...g.at.map(r3)]) });
  // Takes the photo that the numbers describe, sharp and w pixels wide. It is left on the canvas.
  function develops(s, w) {
    const R = a.R(), h = Math.round(w / FORMATS[s.f][1]), { ao, fine } = R.opts; for (const [id] of s.who) need(R, id);
    st.clear(); for (const [id, ...at] of s.who) settle({ id, at }, s.eye); cam.span = s.room;
    cv.width = w; cv.height = h; R.opts.ao = R.opts.fine = true; R.size(w, h); R.camera(s.eye, s.at, s.fov, w / h); a.draw(0, false, { batches: st.batches(), lens: lens(h, 220, s.far, s.soft) }); Object.assign(R.opts, { ao, fine });
  }
  function shoot(s) {
    const R = a.R(), ow = cv.width, oh = cv.height; develops(s, min(FORMATS[s.f][2], R.gl.getParameter(R.gl.MAX_RENDERBUFFER_SIZE), 4096)); const u = cv.toDataURL('image/jpeg', .94);
    cv.width = ow; cv.height = oh; a.fit(); a.draw(0, false, view(0)); return u;
  }

  /* ---------- fingers, mouse and keys ---------- */
  const pad = $('shoot'), pts = new Map(); let start = null, pinch = null;
  const two = () => { const [p, q] = [...pts.values()]; return { d: max(20, hypot(p.clientX - q.clientX, p.clientY - q.clientY)), x: (p.clientX + q.clientX) / 2, y: (p.clientY + q.clientY) / 2 }; };
  const reach = (dx, dy) => { const u = 2 * tan(FOV / 2) * hypot(...sub(now.eye, now.at)) / innerHeight; pan = [clamp(pan[0] - dx * u, -2.2, 2.2), clamp(pan[1] + dy * u, -2.2, 2.2)]; };
  pad.addEventListener('pointerdown', e => { if (e.target.closest('button,#faces,#sSoft')) return; if (!$('faces').hidden) { showFaces(false); return; } a.touched(); pts.set(e.pointerId, e); try { pad.setPointerCapture(e.pointerId); } catch { } cam.vy = 0; if (pts.size === 1) start = { x: e.clientX, y: e.clientY, one: true }; else if (pts.size === 2) { start = null; pinch = { ...two(), k }; } });
  pad.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return; a.touched(); pts.set(e.pointerId, e); const dx = e.clientX - p.clientX, dy = e.clientY - p.clientY;
    if (pts.size === 2 && pinch) { const q = two(); k = clamp(pinch.k * pinch.d / q.d, .2, 1.25); reach(q.x - pinch.x, q.y - pinch.y); pinch.x = q.x; pinch.y = q.y; return; }
    if (pts.size > 1 || !start) return; if (start.one && hypot(e.clientX - start.x, e.clientY - start.y) < 8) return; start.one = false; if (e.shiftKey || p.button === 2 || e.buttons === 2) return reach(dx, dy);
    const s = 6 / max(420, innerWidth) * clamp(k, .45, 1); cam.yaw += dx * s; cam.vy = lerp(cam.vy, dx * s * 58, .4); cam.pitch = clamp(cam.pitch + dy * .004 * clamp(k, .45, 1), -.02, .95);
  });
  const lift = e => { if (!pts.delete(e.pointerId)) return; pinch = null; if (e.type === 'pointerup' && start?.one) tap(e); start = null; if (pts.size) cam.vy = 0; };
  pad.addEventListener('pointerup', lift); pad.addEventListener('pointercancel', lift);
  pad.addEventListener('wheel', e => { e.preventDefault(); if (e.target.closest('#faces')) { $('faces').scrollLeft += e.deltaY + e.deltaX; return; } a.touched(); k = clamp(k * Math.exp(e.deltaY * .0011), .2, 1.25); }, { passive: false });
  // A tap says what should be sharp.
  function tap(e) {
    const q = a.R().ray(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), miss = p => { const v = sub(p, q.o), t = v.reduce((s, x, i) => s + x * q.d[i], 0); return [hypot(...sub(v, mul(q.d, t))), t]; };
    const g = guests.filter(g => !g.gone).map(g => ({ g, m: [headOf(g), [g.at[0], .6, g.at[1]]].map(miss) })).filter(({ m }) => m.some(([d]) => d < .5)).sort((x, y) => x.m[0][1] - y.m[0][1])[0], back = p => rotY(p, -cam.yaw), hit = B.pick({ o: back(q.o), d: back(q.d) }, .05), item = hit && hit !== 'vase' ? hit : null;
    const nearer = g && (!item || miss(rotY(item.p, cam.yaw))[1] > g.m[0][1]); focus = nearer ? { guest: g.g, id: g.g.id } : item ? { item } : null; pan = [0, 0]; const r = $('focus'); if (!focus && hit !== 'vase') return r.classList.remove('on');
    Object.assign(r.style, { left: e.clientX + 'px', top: e.clientY + 'px' }); r.classList.remove('on'); void r.offsetWidth; r.classList.add('on'); snd.tick();
  }
  function key(e) { // returns true when the photo mode has dealt with it
    if (e.target.type === 'range' && /^(Arrow|Home|End|Page)/.test(e.key)) { a.touched(); return false; }
    const n = e.key.toLowerCase(), b = e.target.closest?.('button'); a.touched(); if (n === 'escape') { $('faces').hidden ? close() : showFaces(false); return true; }
    if ((n === ' ' || n === 'enter') && !b) { take(); return true; } if (n === '+' || n === '=' || n === '-') { k = clamp(k * (n === '-' ? 1.1 : .9), .2, 1.25); return true; }
    if (n === 'arrowleft' || n === 'arrowright') { cam.yaw += n === 'arrowleft' ? -.12 : .12; return true; } if (n === 'arrowup' || n === 'arrowdown') { cam.pitch = clamp(cam.pitch + (n === 'arrowup' ? .06 : -.06), -.02, .95); return true; } return false;
  }

  /* ---------- buttons ---------- */
  $('sClose').innerHTML = a.icon('x');
  const drawFormat = () => { const [n, s] = FORMATS[format], h = s < .7 ? 17 : s < 1 ? 16 : 14, w = h * s, b = $('sFormat'); b.innerHTML = SVG(`<rect x="${12 - w / 2}" y="${12 - h / 2}" width="${w}" height="${h}" rx="2.5"/>`); b.setAttribute('aria-label', 'Shape: ' + n); b.title = n; };
  $('sFormat').onclick = () => { format = (format + 1) % 3; store.set('format', format); drawFormat(); layout(); snd.tick(); toast(FORMATS[format][0], 1200); };
  $('sLight').onclick = () => a.light(); $('sClose').onclick = () => { snd.tick(); close(); }; $('sTake').onclick = () => take();
  const slide = $('sSoft').querySelector('input'), drawSoft = () => slide.style.setProperty('--p', soft * 100 + '%'); slide.value = soft * 100; drawSoft();
  slide.oninput = () => { soft = slide.value / 100; drawSoft(); a.touched(); store.set('soft', soft); };
  const face = id => `<img src="${faces[id]}" alt="" draggable="false">`;
  function drawFaces() {
    const here = guests.filter(g => !g.gone).map(g => g.id); $('sFriend').innerHTML = face(here[0] || 'nora'); $('sFriend').classList.toggle('some', !!here.length);
    if (!$('faces').children.length) $('faces').innerHTML = people().map(f => `<button data-who="${f.id}">${face(f.id)}<span>${f.name.split(' ').pop()}</span></button>`).join(''); for (const b of $('faces').children) b.setAttribute('aria-pressed', here.includes(b.dataset.who));
  }
  function showFaces(v) { $('faces').hidden = !v; body.classList.toggle('inviting', v); $('sFriend').setAttribute('aria-expanded', v); }
  $('sFriend').onclick = () => { snd.tick(); drawFaces(); showFaces($('faces').hidden); };
  $('faces').onclick = e => { const b = e.target.closest('[data-who]'); if (b) invite(b.dataset.who); };

  function open() {
    if (on) return; a.dissolve(); on = true; was = cam.pitch; k = 1; pan = [0, 0]; focus = null; seen = null; snap = true; cam.vy = 0; pts.clear(); $('faces').textContent = ''; pad.hidden = false; body.classList.add('shooting'); drawFormat(); layout();
    const known = people().map(f => f.id), l = guests.map(g => g.id); guests = guests.filter(g => !g.gone && known.includes(g.id)); if (!l.length) for (const id of store.get('guests', []).filter(id => known.includes(id)).slice(0, 2)) invite(id); for (const g of guests) g.in = 1; drawFaces(); showFaces(false);
    if (!store.get('shothint', 0)) { store.set('shothint', 1); toast(a.coarse ? 'Tap a flower to focus, pinch to zoom.' : 'Click a flower to focus, scroll to zoom.', 4200); }
  }
  function close() { if (!on) return; a.dissolve(); on = false; cam.pitch = was; cam.vy = 0; pad.hidden = true; body.classList.remove('shooting', 'inviting'); $('photo').close(); }

  /* ---------- the print ---------- */
  let shot = null, taken = null, plain = false, dl = null; window.claude?.use?.('downloads').then(d => dl = d).catch(() => { });
  const shape = () => FORMATS[format][1], state = () => ({ ...taken?.shot, f: format, plain, line: $('words').value.trim(), ink: inked(pen.lines) }), paper = () => sizeOf({ f: format, plain });
  let unit = 300; const TILT = -2 * PI / 180, tilted = () => plain ? 0 : TILT;
  const pen = createPen($('ink'), {
    spot: e => { if (sheet) return null; const r = $('print').getBoundingClientRect(), x = e.clientX - (r.left + r.right) / 2, y = e.clientY - (r.top + r.bottom) / 2, c = cos(-tilted()), s = sin(-tilted()), p = paper(); return [(x * c - y * s) / unit + p.w / 2 - p.side, (x * s + y * c) / unit + p.h / 2 - p.side]; },
    show: l => { const c = $('ink'), x = c.getContext('2d'), p = paper(), z = c.width / p.w; x.clearRect(0, 0, c.width, c.height); paint(x, l, p.side * z, p.side * z, z); },
    tap: e => { if (plain) return false; const r = $('words').getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom) return false; $('words').focus(); return true; }, // the line to write on is under the drawing
    change: (l, gone) => { $('pUndo').disabled = !l.length; $('pRedo').disabled = !gone.length; },
  });
  $('inks').insertAdjacentHTML('afterbegin', INKS.map((c, i) => `<button class="sw" data-ink="${i}" aria-label="${INK_NAMES[i]} pen" title="${INK_NAMES[i]}"><i style="background:${c}"></i></button>`).join('')); $('pUndo').innerHTML = a.icon('undo'); $('pRedo').innerHTML = a.icon('redo');
  const inks = () => $('inks').querySelectorAll('[data-ink]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.ink === pen.ink)); inks();
  $('inks').onclick = e => { const b = e.target.closest('[data-ink]'); if (b) { pen.ink = +b.dataset.ink; inks(); snd.tick(); } }; $('pUndo').onclick = () => { pen.undo(); snd.tick(); }; $('pRedo').onclick = () => { pen.redo(); snd.tick(); };
  $('photo').addEventListener('keydown', e => { const z = e.key.toLowerCase(); if (!(e.metaKey || e.ctrlKey) || (z !== 'z' && z !== 'y') || e.target === $('words')) return; e.preventDefault(); if (z === 'y' || e.shiftKey) pen.redo(); else pen.undo(); });
  function lay() { // the print as large as the room above the buttons allows
    if (!$('photo').open) return; const p = paper(), top = $('pTop').getBoundingClientRect(), z = Math.floor(min((top.width - 44) / p.w, (top.height - 28) / p.h)), el = $('print'), c = $('ink'), d = min(3, devicePixelRatio || 1); unit = z;
    Object.assign(el.style, { width: p.w * z + 'px', height: p.h * z + 'px', rotate: tilted() + 'rad' }); el.classList.toggle('plain', plain); Object.assign($('pImg').style, { left: p.side * z + 'px', top: p.side * z + 'px', width: z + 'px', height: z / shape() + 'px' });
    Object.assign($('words').style, { bottom: 0, height: FOOT * z + 'px', fontSize: max(16, .088 * z) + 'px' }); c.width = Math.round(p.w * z * d); c.height = Math.round(p.h * z * d); pen.load(pen.lines);
    for (const b of $('pStyle').children) b.setAttribute('aria-pressed', (b.dataset.k === 'plain') === plain);
  }
  $('pStyle').onclick = e => { const n = e.target.closest('button')?.dataset.k; if (!n) return; plain = n === 'plain'; store.set('plain', plain); unflat(); lay(); snd.tick(); };
  const unflat = () => { $('print').classList.remove('flat'); $('pNote').textContent = ''; $('pDone').classList.remove('on'); if (shot) $('pImg').src = shot; };
  function take() {
    if (!on || $('photo').open) return; showFaces(false); a.touched(); const glow = B.items.map(i => i.glow); for (const i of B.items) i.glow = 0; const s = numbers(), b = a.pack(); shot = shoot(s); taken = { t: Date.now(), b, shot: s }; B.items.forEach((i, n) => i.glow = glow[n]); snd.shutter();
    $('pAgain').textContent = 'Try again'; plain = !!store.get('plain', false); $('words').value = ''; pen.clear(); unflat(); const el = $('print'); el.classList.remove('out'); $('photo').showModal(); lay(); void el.offsetWidth; el.classList.add('out'); document.activeElement?.blur?.();
  }
  $('ink').addEventListener('mousedown', e => e.preventDefault()); // after a touch iPhones also send a click, which would take the focus from the line again
  onKeyboard(high => { const t = $('pTop').style; t.translate = ''; if (high > 120 && $('photo').open && document.activeElement === $('words')) t.translate = `0 ${min(0, innerHeight - high - 12 - $('words').getBoundingClientRect().bottom)}px`; }); // the print moves up until the line stands above the keyboard
  $('words').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') e.target.blur(); });
  async function finished(wide) { const im = new Image(); im.src = shot; await Promise.all([im.decode(), document.fonts?.load('600 40px Cav').catch(() => { })]); return develop(im, state(), wide || im.naturalWidth); }
  const file = async () => (await finished()).toDataURL('image/jpeg', .94);
  // Photos stay in the game, to be sent later: the bouquet, the numbers and a small picture. The oldest makes room.
  async function keep() {
    const { b, shot: _, ...one } = taken, now = { ...one, p: { ...b, shot: state() }, img: (await finished(400)).toDataURL('image/jpeg', .75) }, l = store.get('photos', []).filter(o => o.t !== now.t); l.unshift(now); l.length = min(l.length, 18);
    while (!store.set('photos', l) && l.length > 1) l.pop(); $('pAgain').textContent = 'Take another'; return now;
  }
  let doneT; const done = text => { const t = $('pDone'); t.textContent = text; t.classList.add('on'); snd.pick(); clearTimeout(doneT); doneT = setTimeout(() => t.classList.remove('on'), 2800); };
  let sheet = false; // the tap that closes the share sheet must not draw on the print
  let ready = null; // iPhones only share right after a touch, so the finished picture is prepared before the button is let go
  $('pSave').addEventListener('pointerdown', () => { ready = file(); });
  $('pSave').onclick = async () => {
    const u = await (ready || file()); ready = null;
    if (app) { if (a.pack()) await keep(); const ok = await ask('savePhoto', u.split(',')[1]); $('pNote').textContent = ok ? '' : 'To save photos, open Settings, then Bouquet Bunny, and allow Photos.'; lay(); return ok && done('Saved to your photos'); }
    const bin = atob(u.split(',')[1]), bytes = new Uint8Array(bin.length); for (let i = 0; i < bytes.length; i++) bytes[i] = bin.charCodeAt(i); const blob = new Blob([bytes], { type: 'image/jpeg' }), name = 'my-bouquet.jpg';
    try { if (dl) { await dl.save({ filename: name, data: blob }); return done('Photo saved'); } if (!window.claude) { const f = new File([blob], name, { type: 'image/jpeg' }); if (a.coarse && navigator.canShare?.({ files: [f] })) { sheet = true; try { await navigator.share({ files: [f] }); } finally { setTimeout(() => sheet = false, 600); } return done('All done'); } const l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = name; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 4000); return done('Photo saved'); } } catch (e) { if (e?.name === 'AbortError') return; }
    $('pImg').src = u; $('print').classList.add('flat'); $('pNote').textContent = a.coarse ? 'Press and hold the picture to save it.' : 'Right-click the picture to save it.'; lay(); // as one picture, so that it can be saved by hand
  };
  $('photo').addEventListener('close', () => { a.touched(); ready = null; });
  const app = hears('post'); body.classList.toggle('app', app); $('pSend').hidden = !app; if (!a.coarse || app) $('pSave').textContent = 'Save';
  $('pSend').onclick = async () => { if (!taken.b) return done('Put a flower in first'); const one = await keep(); snd.pick(); close(); a.send(one); };
  addEventListener('resize', () => { if (on) { layout(); if (document.activeElement !== $('words')) lay(); } });
  return { get on() { return on; }, get busy() { return $('photo').open; }, open, close, view, key, invite, develops, take, get state() { return { k, pan, focus, guests, now, frame, pen }; }, set zoom(v) { k = v; } };
}
