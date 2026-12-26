// Boot, input, camera, saving. One file on purpose: this is where everything meets.
import { Renderer, STRIDE } from './renderer.js';
import { ITEMS, FLOWERS, FOLIAGE, DECOR, VASES, byId, vaseById, buildItem, buildVase, buildProps, put, upright } from './library.js';
import { Bouquet, limits } from './bouquet.js';
import { LOOKS, blend } from './looks.js';
import { RECIPES, PROMPTS, RIBBONS } from './recipes.js';
import { welcome } from './welcome.js';
import { picture } from './load.js';
import { hears, tell } from './app.js';
import { Sound } from './audio.js';
import { Quality, LEVELS } from './quality.js';
import { createPlot } from './plot.js';
import { createPost } from './post.js';
import { sticker, photo, unpack } from './scrapbook.js';
import { clamp, lerp, lin, norm, rotY, smooth, TAU } from './math.js';

const $ = id => document.getElementById(id), body = document.body, cv = $('view');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('bouquet-bunny.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('bouquet-bunny.' + k, JSON.stringify(v)); return true; } catch { return false; } } };
const icon = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const IC = {
  undo: '<path d="M8 5 4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3"/>', redo: '<path d="m16 5 4 4-4 4M20 9H10a6 6 0 0 0 0 12h3"/>',
  morning: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>', golden: '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 6v3M4.5 10.5l2 1.5M19.500 10.500l-2 1.500M8 21h8"/>', rain: '<path d="M7 14a4 4 0 0 1 .5-8A5 5 0 0 1 17 7a3.500 3.500 0 0 1 0 7zM8 17l-1 3M12.500 17l-1 3M17 17l-1 3"/>', night: '<path d="M19 14.500A7.500 7.500 0 0 1 9.500 5 7.500 7.500 0 1 0 19 14.500z"/>',
  on: '<path d="M4 10v4h3l5 4V6L7 10zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/>', off: '<path d="M4 10v4h3l5 4V6L7 10zM16 10l4 4M20 10l-4 4"/>',
  photo: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.500"/>', shelf: '<path d="M4 20h16M6 20V9h5v11M13 20V5h5v15M8.500 9V6"/>',
  up: '<path d="M12 20V5M6 11l6-6 6 6"/>', down: '<path d="M12 4v15M6 13l6 6 6-6"/>', turn: '<path d="M20 12a8 8 0 1 1-2.500-5.800M20 3v4h-4"/>', big: '<circle cx="12" cy="12" r="8"/><path d="M12 8.500v7M8.500 12h7"/>', small: '<circle cx="12" cy="12" r="8"/><path d="M8.500 12h7"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 5V4H4v12h1"/>', del: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>',
  send: '<rect x="3.500" y="6" width="17" height="12.500" rx="2"/><path d="m4 7.500 8 6 8-6"/>',
  house: '<path d="M4 11.500 12 4.500l8 7M6.500 10v9.500h11V10M10 19.500v-5h4v5"/>', leave: '<path d="M13 4H6v16h7M10 12h10M16.500 8l4 4-4 4"/>'
};
const label = (id, k, n) => { $(id).innerHTML = icon(IC[k]) + (n ? `<span>${n}</span>` : ''); };
for (const l of [['bHome', 'house'], ['bUndo', 'undo'], ['bRedo', 'redo'], ['bLook', 'morning', 'Light'], ['bSound', 'on', 'Sound'], ['bPhoto', 'photo', 'Photo'], ['bShelf', 'shelf', 'Saved'], ['bSend', 'send', 'Send'], ['mark', 'leave', 'Title']]) label(...l);
for (const [a, n] of [['col', 'Colour'], ['copy', 'One more'], ['del', 'Remove']]) document.querySelector(`#tBtns [data-a=${a}]`).innerHTML = (a === 'col' ? '<i class="pal"></i>' : icon(IC[a])) + `<span>${n}</span>`;
document.querySelectorAll('.x').forEach(b => b.innerHTML = icon(IC.x));

const B = new Bouquet(), snd = new Sound(), coarse = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let R, roomPic, logoPic, look = { ...LOOKS.morning }, lookId = 'morning', lookFrom = null, lookT = 1, tab = 'flowers', sel = null, titled = true, head = .33, foot = .23, holdRender = true, tray = false, rest = 0;
const cam = { yaw: .2, pitch: .2, zoom: 1, vy: 0, tyaw: null, dist: 11, shift: [0, 0], ease: {}, goal: {} }, thumbs = {}, petals = [];

/* ---------- saving & undo ---------- */
let past = [], future = [], cur = null;
const snap = () => JSON.stringify(B.save());
function commit() { const s = snap(); if (s === cur) return; if (cur) past.push(cur); if (past.length > 80) past.shift(); cur = s; future = []; keepNow(); marks(); recall(); if (grow?.on) grow.changed(); pose(); }
function keepNow() { if (!titled && !grow?.on) store.set('now', { b: JSON.parse(cur || snap()), look: lookId }); }
function marks() { $('bUndo').disabled = !past.length; $('bRedo').hidden = !future.length; if (!past.length && !future.length) body.classList.remove('hist'); }
// Undo shows itself for a while after each change, then steps aside.
let ht; function recall() { if (!past.length && !future.length) return; body.classList.add('hist'); clearTimeout(ht); ht = setTimeout(() => body.classList.remove('hist'), 7000); }
function travel(from, to) { if (!from.length) return; to.push(cur); cur = from.pop(); const open = tray; restore(JSON.parse(cur)); setTray(open); keepNow(); marks(); recall(); if (grow?.on) grow.changed(); snd.pick(); }
function restore(o, instant = true) { select(null); stopRecipe(); B.load(o, instant); useVase(B.vase.id, B.vaseCol, true); setRibbon(B.ribbonId, true); drawBench(); }

/* ---------- vase, ribbon, look ---------- */
function useVase(id, col = 0, quiet) { needVase(id); B.setVase(id, col); for (const i of B.items) if (i.s.table) B.keepOnDisc(i); if (!quiet) { snd.vase(); commit(); } }
const empty = () => { B.clear(); setRibbon(null, true); }; // a vase to start from has no ribbon
function setRibbon(id, quiet) { const r = RIBBONS.find(r => r[0] === id && r[2]); B.ribbonId = r ? id : null; B.ribbon = r ? lin(r[2]) : null; if (!quiet) { snd.tick(); commit(); } }
const page = id => { document.documentElement.style.background = body.style.background = LOOKS[id].page; document.querySelector('meta[name=theme-color]').content = LOOKS[id].page; };
function setLook(id, quiet) { if (!LOOKS[id]) id = 'morning'; lookFrom = { ...look }; lookT = 0; lookId = id; page(id); snd.setMood(id); label('bLook', id, 'Light'); if (!quiet) { toast(LOOKS[id].name); keepNow(); } }

/* ---------- tray ---------- */
// At rest there is one big button at the bottom. It opens the tray; touching the bouquet closes it.
const TABS = [['flowers', 'Flowers', FLOWERS], ['greens', 'Greens', FOLIAGE], ['extras', 'Extras', DECOR], ['vase', 'Vase', VASES], ['ribbon', 'Ribbon', []]], lastCol = {};
const wide = () => matchMedia('(min-width:860px) and (min-height:480px)').matches, table = () => !grow?.on || grow.onTable();
const swatch = (c, on, name, attr) => `<button class="sw" ${attr} aria-pressed="${on}" aria-label="${name}" title="${name}"><i style="background:${c}"></i></button>`;
const bow = c => c ? `<svg class="bow" viewBox="0 0 64 64" style="--c:${c}"><path d="M30 30 20 56l8-3 4 6 4-6 8 3-10-26z"/><path d="M32 28C20 10 6 14 8 26s14 12 24 2zM32 28c12-18 26-14 24-2s-14 12-24 2z"/><circle cx="32" cy="28" r="6"/></svg>` : '<svg class="bow none" viewBox="0 0 64 64"><circle cx="32" cy="32" r="19"/><path d="M19 45 45 19"/></svg>';
function setTray(v) { if (v) { select(null); showWish(false); } const was = tray; tray = !!v; body.classList.toggle('tray', tray); $('bench').inert = !tray; if (was && !tray) grow?.trayClosed(); settle(); }
function settle() { if (!held) $('bin').style.height = tray ? $('bench').offsetHeight + 'px' : ''; }
// The camera always leaves room for the open tray at the bottom, so that opening and closing menus never moves it.
let roomFor = ''; function measure() {
  const k = innerWidth + 'x' + innerHeight; if (k === roomFor) return; roomFor = k; const s = $('subs'), o = $('vaseOpts'), was = [s.hidden, o.hidden]; s.hidden = false; o.hidden = true;
  rest = $('bench').offsetHeight + parseFloat(getComputedStyle($('bench')).bottom) + 2; [s.hidden, o.hidden] = was;
}
const inset = () => Math.min(.34, rest / cv.clientHeight), footing = () => Math.min(.3, (74 + (parseFloat(getComputedStyle($('dock')).bottom) || 0)) / cv.clientHeight); // under the shelves and the shop there is only floor, which trays may cover
function showTab(t, open = true) { const row = $('shelfRow'); if (grow.on) grow.go(t); else { tab = t; drawBench(); } row.scrollTo(0, 0); setTray(open); }
$('subs').onclick = e => { const t = e.target.closest('button')?.dataset.t; if (t) { snd.tick(); showTab(t); } };
$('bClose').onclick = () => { snd.tick(); setTray(false); };
function drawBench() {
  if (grow?.on) tab = grow.tab; body.classList.toggle('arranging', table()); const sub = $('subs'), tabs = grow?.on ? grow.tabs() : TABS, head = grow?.on ? grow.heading() : ''; sub.hidden = !table() && !grow?.inRoom() && !head; sub.innerHTML = head ? `<h3>${head}</h3>` : tabs.map(([id, n]) => `<button role="tab" data-t="${id}" aria-selected="${id === tab}">${n}</button>`).join('');
  const row = $('shelfRow'), list = grow?.on || tab === 'ribbon' ? [] : TABS.find(t => t[0] === tab)[2], keep = row.scrollLeft; row.textContent = '';
  for (const s of list) { const b = document.createElement('button'); b.className = 'card'; b.dataset.id = s.id; b.innerHTML = photo(s.id, s.name); if (tab === 'vase') b.setAttribute('aria-pressed', s.id === B.vase.id); row.append(b); }
  if (tab === 'ribbon') row.innerHTML = RIBBONS.map(r => `<button class="card" data-rb="${r[0]}" aria-pressed="${(B.ribbonId || 'none') === r[0]}"><div class="photo">${bow(r[2])}</div><span>${r[2] ? r[1] : 'None'}</span></button>`).join('');
  if (grow?.on) grow.bench(row);
  const o = $('vaseOpts'); o.hidden = tab !== 'vase' || B.vase.pal.length < 2; o.innerHTML = o.hidden ? '' : B.vase.pal.map((p, i) => swatch(p.c[1], i === B.vaseCol, p.name, `data-vc="${i}"`)).join('');
  row.scrollLeft = keep; dock(); settle(); measure();
}
function dock() { const m = $('main'), [pic, n] = grow?.on ? grow.main() : ['t-flowers', 'Add']; m.innerHTML = `${sticker(pic)}<span>${n}</span>`; }
$('main').onclick = () => { snd.start(); snd.tick(); if (grow.on && !grow.onTable()) return grow.mainTap(); setTray(true); };
const benchTap = e => {
  const t = e.target.closest('button'); if (!t || bench.moved) return; if (grow.on && !t.dataset.vc && !t.dataset.rb && grow.benchTap(t, e)) return;
  if (t.dataset.vc) { useVase(B.vase.id, +t.dataset.vc); drawBench(); } else if (t.dataset.rb) { setRibbon(t.dataset.rb); drawBench(); }
  else if (tab === 'vase') { useVase(t.dataset.id, 0); drawBench(); } else autoAdd(t.dataset.id, t.dataset.col ? +t.dataset.col : undefined);
};
$('shelfRow').addEventListener('click', benchTap); $('vaseOpts').addEventListener('click', benchTap); $('shelfRow').addEventListener('wheel', e => { $('shelfRow').scrollLeft += e.deltaY + e.deltaX; e.preventDefault(); }, { passive: false });
function autoAdd(id, col = lastCol[id] || 0) { if (full() || (grow.on && !grow.take(id, col))) return; const s = byId[id], p = B.suggest(s, cam.yaw), it = B.add(id, col, p.dir || [0, 1, 0], p.L || 1, { tab: p.tab }); snd.place(B.items.length); shed(it, 3); hint(); commit(); return it; }
// The tools stay away until a stem is tapped. Say so once.
function hint() { if (store.get('hint', 0) || B.items.length < 3) return; store.set('hint', 1); toast('Tap a flower in the vase to change it.'); }
function hint2() { const n = store.get('hint2', 0); if (n > 1) return; store.set('hint2', n + 1); toast(coarse ? 'Drag to move it. Two fingers make it bigger, turn it, or lift it higher.' : 'Drag to move it. Scroll to make it bigger, hold Shift and scroll to turn it.', 4600); }
const full = () => B.items.length >= 70 && (toast('That vase is wonderfully full. Take something out first.'), true);

/* ---------- selection tools ---------- */
const GIFTS = new Set(DECOR.map(s => s.id)); // in the garden, grown stems keep the colour they grew in
const ownCol = s => s.pal.length > 1 && !(grow.on && !s.table && !GIFTS.has(s.id));
function select(it) { if (sel) sel.sel = false; const had = sel; sel = it; const t = $('tools'); t.hidden = !it; body.classList.toggle('stem', !!it); if (!it) { if (had) { $('tCols').hidden = true; settle(); } return; } if (tray) setTray(false); showWish(false); it.sel = true; if (it !== had) $('tCols').hidden = true; const col = ownCol(it.s), p = it.s.pal[it.col], q = document.querySelector('#tBtns [data-a=col]'); t.setAttribute('aria-label', it.s.name); q.hidden = !col; q.firstChild.style.background = p.s || p.c[1]; q.setAttribute('aria-expanded', !$('tCols').hidden); $('tCols').innerHTML = col ? it.s.pal.map((p, i) => swatch(p.s || p.c[1], i === it.col, p.name, `data-c="${i}"`)).join('') : ''; settle(); if (it !== had) hint2(); }
$('tCols').onclick = e => { const b = e.target.closest('[data-c]'); if (b && sel) { sel.col = lastCol[sel.s.id] = +b.dataset.c; snd.place(sel.col); select(sel); commit(); } };
$('tBtns').onclick = e => { const a = e.target.closest('button')?.dataset.a; if (!a || !sel) return; if (a === 'col') { $('tCols').hidden = !$('tCols').hidden; snd.tick(); select(sel); } else act(a); };
function act(a) {
  const it = sel, [lo, hi] = limits(it.s);
  if (a === 'up') it.L = Math.min(hi, it.L + .16); if (a === 'down') it.L = Math.max(lo, it.L - .16); if (a === 'turn') it.twist += .5; if (a === 'big') it.scale = Math.min(1.45, it.scale * 1.08); if (a === 'small') it.scale = Math.max(.65, it.scale / 1.08);
  if (a === 'copy') return autoAdd(it.s.id, it.col); if (a === 'del') { shed(it, 7); B.remove(it); select(null); snd.drop(); } else snd.tick(); commit();
}

/* ---------- loose petals ---------- */
function shed(it, n) { if (it.s.table || it.s.role === 'green' || calm) return; const pal = it.s.pal[it.col].lin; for (let i = 0; i < n && petals.length < 40; i++) petals.push({ p: rotY([it.p[0] + rnd(.3), it.p[1] + rnd(.2), it.p[2] + rnd(.3)], cam.yaw), v: [rnd(.5), .3, rnd(.5) + .2], a: Math.random() * 6, s: rnd(3), t: 0, pal, k: .55 + Math.random() * .5 }); }
const rnd = x => (Math.random() * 2 - 1) * x, pbuf = new Float32Array(40 * STRIDE);
function burst(p, pal, n, drops) { if (calm) return; for (let i = 0; i < n && petals.length < 40; i++) petals.push({ p: [p[0] + rnd(.4), p[1] + rnd(.2), p[2] + rnd(.4)], v: drops ? [rnd(.3), -.4, rnd(.3)] : [rnd(1.3), 1 + Math.random(), rnd(1.3)], a: Math.random() * 6, s: rnd(4), t: drops ? 6.500 : 5, pal, k: drops ? .28 : .5 + Math.random() * .4, fast: drops ? 5 : 0 }); }
const turned = () => grow.plots() ? 0 : cam.yaw; // the pots do not turn
function petalBatch(dt) {
  for (const q of petals) { q.t += dt; const y0 = .02; if (q.p[1] > y0) { q.v[1] += (-.62 - (q.fast || 0) - q.v[1]) * dt * 2; q.v[0] += Math.sin(q.t * 3.1 + q.a) * dt * 1.6; q.v[2] += Math.cos(q.t * 2.6 + q.a) * dt * 1.2; q.a += q.s * dt; q.p = q.p.map((x, i) => x + q.v[i] * dt); if (q.p[1] <= y0) { q.p[1] = y0; q.end = q.t; } } }
  for (let i = petals.length; i--;) if (petals[i].end && petals[i].t > petals[i].end + 9) petals.splice(i, 1);
  petals.forEach((q, i) => { const fl = q.end ? 0 : 1, d = norm([Math.sin(q.a) * .9 * fl, 1 - .5 * fl * Math.sin(q.a * .7) ** 2, Math.cos(q.a * 1.3) * .8 * fl]), p = rotY(q.p, -turned()), z = q.end ? clamp((q.end + 9 - q.t) / 1.5) : 1; put(pbuf, i, { root: p.map((x, k) => x - d[k]), c1: p.map((x, k) => x - d[k] * .667), c2: p.map((x, k) => x - d[k] * .333), tip: p, axis: Math.abs(d[0]) > .9 ? [0, 0, 1] : [1, 0, 0], len: 1, twist: q.a, scale: q.k * z, pal: q.pal }); });
  return { id: 'petal', data: pbuf, n: petals.length };
}

/* ---------- pointer input ---------- */
const pts = new Map(), bench = { moved: false }; let held = null, mode = null, base = 1, start = null, pinch = null, lastTouch = performance.now(), look0 = null;
const ray = e => { const r = cv.getBoundingClientRect(), q = R.ray((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); return { o: rotY(q.o, -turned()), d: rotY(q.d, -turned()) }; };
const overBench = e => { const r = $('bin').getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; };
const lifted = e => e.pointerType === 'touch' ? { clientX: e.clientX, clientY: e.clientY - 44 } : e; // keep the bloom visible above a fingertip
const two = () => { const [a, b] = [...pts.values()], x = b.clientX - a.clientX, y = b.clientY - a.clientY; return { d: Math.max(20, Math.hypot(x, y)), a: Math.atan2(y, x), y: (a.clientY + b.clientY) / 2 }; };
// Two fingers on a chosen flower: pinch for its size, twist to turn it, slide up or down for the length of its stem.
function shape(it, q) { const da = Math.atan2(Math.sin(q.a - pinch.a), Math.cos(q.a - pinch.a)); it.scale = clamp(pinch.s * q.d / pinch.d, .65, 1.45); it.twist = pinch.t - da; if (!it.s.table) { const [lo, hi] = limits(it.s); it.L = clamp(pinch.L + (pinch.y - q.y) * .006, lo, hi); } }
function grab(it) { held = it; mode = 'item'; base = it.L; body.classList.add('dragging'); cv.classList.add('held'); select(null); }
cv.addEventListener('pointerdown', e => {
  if (titled) return; if (grow.plots()) { lastTouch = performance.now(); snd.start(); if (look0 && grow.inRoom()) return; look0 = { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, id: e.pointerId, piece: grow.inRoom() && grow.deco.grab(ray(e)) }; try { cv.setPointerCapture(e.pointerId); } catch { } return; } lastTouch = performance.now(); snd.start(); pts.set(e.pointerId, e); try { cv.setPointerCapture(e.pointerId); } catch { }
  showWish(false);
  if (pts.size === 2) { if (held) release(e, true); pinch = { ...two(), z: cam.zoom, it: sel, s: sel?.scale, t: sel?.twist, L: sel?.L }; mode = 'pinch'; return; }
  if (pts.size > 2) return;
  const hit = B.pick(ray(e), e.pointerType === 'touch' ? .06 : 0); start = { x: e.clientX, y: e.clientY, hit, t: performance.now() }; mode = hit && hit !== 'vase' ? 'maybe' : 'turn'; cam.vy = 0; cam.tyaw = null;
});
cv.addEventListener('pointermove', e => {
  if (grow.plots() && !titled) { if (look0?.id === e.pointerId) { lastTouch = performance.now(); if (look0.on ||= Math.hypot(e.clientX - look0.x, e.clientY - look0.y) > 8) { if (look0.piece) { grow.deco.carry(ray(e)); body.classList.toggle('binned', overBench(e)); } else grow.turn(e.clientX - look0.px, e.clientY - look0.py); } look0.px = e.clientX; look0.py = e.clientY; return; } if (e.pointerType === 'mouse') cv.classList.toggle('over', grow.over(ray(e))); return; }
  const p = pts.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse' && !titled) cv.classList.toggle('over', !!B.pick(ray(e))); return; } lastTouch = performance.now();
  const dx = e.clientX - p.clientX, dy = e.clientY - p.clientY; pts.set(e.pointerId, e);
  if (mode === 'pinch' && pts.size === 2) { const q = two(); if (pinch.it) shape(pinch.it, q); else cam.zoom = clamp(pinch.z * pinch.d / q.d, .5, 1.5); return; }
  if (mode === 'maybe' && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 7) { grab(start.hit); snd.pick(); }
  if (mode === 'item') { moveHeld(e); } else if (mode === 'turn') { if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) body.classList.add('turning'); const k = 5 / Math.max(420, cv.clientWidth); cam.yaw += dx * k * 1.2; cam.vy = lerp(cam.vy, dx * k * 70, .4); cam.pitch = clamp(cam.pitch + dy * .004, -.02, .95); }
});
function moveHeld(e) { const off = overBench(e); body.classList.toggle('binned', off); if (!off) B.drag(held, ray(start?.fresh || held.s.table ? lifted(e) : e), base); }
function release(e, cancel) { if (held) { if (!cancel && overBench(e)) { shed(held, 7); B.remove(held); snd.drop(); } else { snd.place(B.items.indexOf(held)); if (!start?.fresh) { const it = held; held = null; select(it); } } held = null; settle(); commit(); } body.classList.remove('dragging', 'binned'); cv.classList.remove('held'); }
const up = e => {
  if (look0?.id === e.pointerId) { const q = look0; look0 = null; if (q.piece) grow.deco.drop(q.on && overBench(e), e.type === 'pointercancel'); else if (q.on) { grow.settle(); if (q.label) swept = performance.now(); } if (!q.on && e.type === 'pointerup' && grow.plots()) grow.tapRay(ray(e)); return; }
  if (!pts.delete(e.pointerId)) return; body.classList.remove('turning'); const open = tray; if (mode === 'item') release(e, e.type === 'pointercancel'); else if (mode === 'pinch' && pinch.it) { snd.tick(); commit(); }
  else if (e.type === 'pointerup' && start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8) { if (start.hit === 'vase') { showTab('vase'); snd.tick(); } else { select(start.hit); if (start.hit) snd.pick(); if (open) setTray(false); } } else if (open) setTray(false);
  mode = pts.size ? 'idle' : null; if (performance.now() - lastTouch > 60) cam.vy = 0;
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
// A swipe may also begin on one of the labels over the greenhouse and the shop: once the finger has moved, the picture takes it over, and the label is not pressed.
const over = $('plotLabels'); let swept = 0;
over.addEventListener('pointerdown', e => { if (look0 || !e.isPrimary) return; lastTouch = performance.now(); look0 = { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, id: e.pointerId, label: true }; });
over.addEventListener('pointermove', e => { if (look0?.id !== e.pointerId || Math.hypot(e.clientX - look0.x, e.clientY - look0.y) <= 8) return; swept = performance.now(); look0.on = true; try { cv.setPointerCapture(e.pointerId); } catch { look0 = null; } });
for (const n of ['pointerup', 'pointercancel']) over.addEventListener(n, e => { if (look0?.id === e.pointerId) look0 = null; });
over.addEventListener('click', e => { if (performance.now() - swept < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
let wt; cv.addEventListener('wheel', e => { e.preventDefault(); if (titled) return; if (grow.plots()) { lastTouch = performance.now(); return grow.roll(e.deltaX || (e.shiftKey ? e.deltaY : 0)); } lastTouch = performance.now(); if (held && !held.s.table) { const [lo, hi] = limits(held.s); base = held.L = clamp(held.L - e.deltaY * .0015, lo, hi); } else if (sel) { if (e.shiftKey) sel.twist += (e.deltaX || e.deltaY) * .004; else sel.scale = clamp(sel.scale * Math.exp(-e.deltaY * .0008), .65, 1.45); clearTimeout(wt); wt = setTimeout(commit, 400); } else cam.zoom = clamp(cam.zoom * Math.exp(e.deltaY * .0011), .5, 1.5); }, { passive: false });

// Pull a card off the bench and carry it straight into the vase.
$('shelfRow').addEventListener('pointerdown', e => { snd.start(); bench.moved = false; const c = e.target.closest('.card'); bench.c = c && c.dataset.id && tab !== 'vase' && !grow.plots() && !c.dataset.need && e.button === 0 ? { id: c.dataset.id, col: c.dataset.col ? +c.dataset.col : lastCol[c.dataset.id] || 0, x: e.clientX, y: e.clientY, p: e.pointerId } : null; });
addEventListener('pointermove', e => {
  const c = bench.c; if (!c || e.pointerId !== c.p) return; lastTouch = performance.now();
  if (!bench.moved) { const dx = Math.abs(e.clientX - c.x), dy = Math.abs(e.clientY - c.y), out = e.pointerType === 'mouse' ? Math.hypot(dx, dy) > 8 : dy > 12 && dy > dx; if (!out) return; if (full() || (grow.on && !grow.take(c.id, c.col))) { bench.c = null; return; } bench.moved = true; start = { fresh: true }; snd.pick(); }
  if (!held) { if (overBench(lifted(e))) return; const s = byId[c.id], g = B.suggest(s, cam.yaw); grab(B.add(c.id, c.col, g.dir || [0, 1, 0], g.L || 1, { tab: g.tab })); }
  moveHeld(e); held.p = held.s.table ? held.p : B.home(held);
});
const benchUp = e => { if (bench.c && e.pointerId === bench.c.p) { bench.c = null; if (held) release(e, e.type === 'pointercancel'); mode = null; setTimeout(() => bench.moved = false); } };
addEventListener('pointerup', benchUp); addEventListener('pointercancel', benchUp); addEventListener('contextmenu', e => { if (e.target !== $('pImg')) e.preventDefault(); });
addEventListener('gesturestart', e => e.preventDefault());

addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || titled) return; const k = e.key.toLowerCase(); lastTouch = performance.now(); if (grow.plots()) { if (grow.inRoom() && grow.deco.key(k)) { e.preventDefault(); return; } if (/^arrow(left|right)$/.test(k) && !e.target.closest?.('#shelfRow')) { e.preventDefault(); grow.step(k === 'arrowleft' ? -1 : 1); } return; }
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? travel(future, past) : travel(past, future); return; } if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); return travel(future, past); }
  if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.target.closest?.('#subs,#shelfRow') && k.startsWith('arrow')) return;
  if (sel) { const m = { delete: 'del', backspace: 'del', '+': 'big', '=': 'big', '-': 'small', r: 'turn', d: 'copy', arrowup: 'up', arrowdown: 'down' }[k]; if (m) { e.preventDefault(); return act(m); } if (k === 'escape') return select(null); }
  if (k === 'escape') return setTray(false);
  if (k === 'arrowleft') cam.yaw -= .15; if (k === 'arrowright') cam.yaw += .15; if (k === 'arrowup') cam.pitch = Math.min(.95, cam.pitch + .06); if (k === 'arrowdown') cam.pitch = Math.max(-.02, cam.pitch - .06);
});

/* ---------- menu, shelf, ideas, photo ---------- */
$('bHome').onclick = () => { snd.start(); snd.tick(); select(null); setTray(false); showWish(false); drawMenu(); $('menu').showModal(); };
function drawMenu() { const l = grow.on ? grow.menu() : []; $('purse').hidden = $('places').hidden = !grow.on; $('bShelf').hidden = grow.on; $('bPhoto').hidden = !table(); $('bSend').hidden = !hears('post') || !table(); $('places').innerHTML = l.map(p => `<button class="tile" data-go="${p.id}"${p.on ? ' aria-current="true"' : ''}>${sticker('t-' + p.id)}<b>${p.name}</b><small>${p.sub}</small>${p.n ? `<i class="n">${p.n}</i>` : ''}</button>`).join(''); }
$('places').onclick = e => { const t = e.target.closest('[data-go]')?.dataset.go; if (t) { $('menu').close(); snd.tick(); if (t !== grow.place()) grow.go(t); } };
function showWish(v) { $('wish').hidden = !v; $('face').setAttribute('aria-expanded', !!v); }
$('face').onclick = () => { const v = $('wish').hidden; snd.tick(); select(null); if (v) setTray(false); showWish(v); };
let tt; function toast(s, ms = 2600) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms); }
$('bUndo').onclick = () => travel(past, future); $('bRedo').onclick = () => travel(future, past);
$('bLook').onclick = () => { const k = Object.keys(LOOKS); snd.start(); setLook(k[(k.indexOf(lookId) + 1) % k.length]); snd.tick(); };
const showSound = on => { label('bSound', on ? 'on' : 'off', on ? 'Sound' : 'Muted'); $('bSound').setAttribute('aria-pressed', on); };
$('bSound').onclick = () => { snd.start(); const on = snd.toggle(); showSound(on); store.set('sound', on); };
$('bShelf').onclick = () => { $('menu').close(); drawShelf(); $('prompt').textContent = 'Or start from a thought: ' + PROMPTS[Math.random() * PROMPTS.length | 0].toLowerCase() + '.'; $('shelf').showModal(); };
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }));
function drawShelf() {
  const l = store.get('shelf', []), box = $('saved'); box.textContent = ''; if (!l.length) { const p = document.createElement('p'); p.textContent = 'Bouquets you keep will stand here.'; box.append(p); }
  l.forEach((s, i) => { const d = document.createElement('div'), b = document.createElement('button'), im = new Image(), x = document.createElement('button'); d.className = 'keep'; im.src = s.img; im.alt = 'Bouquet ' + (l.length - i); b.append(im); b.onclick = () => { restore(s.b, false); setLook(s.look, true); commit(); $('shelf').close(); }; x.className = 'x'; x.innerHTML = icon(IC.x); x.setAttribute('aria-label', 'Remove from shelf'); x.onclick = () => { if (x.dataset.sure) { const n = store.get('shelf', []); n.splice(i, 1); store.set('shelf', n); drawShelf(); } else { x.dataset.sure = 1; x.style.background = '#cf566c', x.style.color = '#fff'; x.setAttribute('aria-label', 'Press again to remove'); } }; d.append(b, x); box.append(d); });
}
$('sSave').onclick = () => { select(null); if (!B.items.length) return toast('Put a stem in first.'), $('shelf').close(); const img = capture(320, 400, .82), l = store.get('shelf', []); l.unshift({ b: B.save(), look: lookId, img }); if (l.length > 24) { $('shelf').close(); return toast('The shelf is full. Remove a bouquet to make room.'); } if (!store.set('shelf', l)) { $('shelf').close(); return toast('This browser would not save it.'); } drawShelf(); snd.vase(); };
$('sNew').onclick = () => { $('shelf').close(); stopRecipe(); select(null); B.items.forEach(i => shed(i, 2)); empty(); snd.drop(); commit(); toast('A fresh start. Undo brings it back.'); };
RECIPES.forEach((r, i) => { const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span'); b.className = 'idea'; n.textContent = r.name; s.textContent = r.note; b.append(n, s); b.onclick = () => { $('shelf').close(); playRecipe(RECIPES[i]); }; $('ideas').append(b); });

let rec = null; const stopRecipe = () => { clearTimeout(rec); rec = null; };
const expand = r => r.stems || r.items.flatMap(s => { const [id, c, n] = s.split(':'); return Array.from({ length: +n }, () => [id, +c]); });
function playRecipe(r) {
  stopRecipe(); select(null); B.clear(); useVase(r.vase, r.vc, true); setRibbon(r.ribbon || null, true); setLook(r.look, true); drawBench(); snd.vase(); const q = expand(r); let i = 0;
  const next = () => { rec = null; if (i >= q.length) { commit(); return toast(r.name + '. Now make it yours.'); } if (mode !== 'item') { const [id, c, o] = q[i++], p = o || B.suggest(byId[id], cam.yaw); B.add(id, c, p.dir || [0, 1, 0], p.L || 1, { tab: p.tab, scale: o?.scale }); snd.place(i * 2); } rec = setTimeout(next, r.stems ? 110 : 190); }; rec = setTimeout(next, 500);
}
function fillNow(r) { B.items = []; useVase(r.vase, r.vc, true); setRibbon(r.ribbon || null, true); for (const [id, c, o] of expand(r)) { const p = o || B.suggest(byId[id], cam.yaw); B.add(id, c, p.dir || [0, 1, 0], p.L || 1, { tab: p.tab, scale: o?.scale, instant: true }); if (!o) B.settle(8); } B.settle(60); }

function capture(w, h, q) { // draw one frame at another size, then put the live view back
  const ow = cv.width, oh = cv.height, z = cam.zoom; shoot(w, h); const u = cv.toDataURL('image/jpeg', q); cam.zoom = z; cv.width = ow; cv.height = oh; R.size(ow, oh); aim(ow, oh); draw(0); return u;
}
function shoot(w, h, space = true) { cv.width = w; cv.height = h; R.size(w, h); aim(w, h, space); draw(0); }
// The bouquet and its vase alone, as the opacity of every pixel.
function outline(w, h, space) {
  cv.width = w; cv.height = h; R.size(w, h); aim(w, h, space); const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = w; c.height = h;
  R.render({ batches: B.batches().map(b => ({ ...b, glass: 0 })), blooms: B.blooms(), look, time: B.t, yaw: cam.yaw, rimY: B.rimY, ...B.skirt(), rimR: B.vase.rim[0], baseR: B.vase.base ?? B.vase.rim[0], alpha: true, clear: [0, 0, 0], focus: [0, 2.5, 0], shadowR: 4.1 });
  x.drawImage(cv, 0, 0); return x.getImageData(0, 0, w, h).data.filter((_, i) => i % 4 === 3);
}
// A friend's bouquet stands on the table just long enough for its pictures. Then everything is as it was.
function host(p, f) {
  const own = { ...B }, view = { yaw: cam.yaw, pitch: cam.pitch, zoom: cam.zoom }, was = [look, lookT, titled], ow = cv.width, oh = cv.height, loose = petals.splice(0);
  try {
    Object.assign(B, { items: [], leaving: [], paper: null, show: 0 }); titled = false; look = { ...LOOKS[p.look] }; lookT = 1; Object.assign(cam, { yaw: p.yaw, pitch: .2, zoom: 1 }); needVase(p.b.vase); B.load(p.b, true); B.pop = 1; const r = RIBBONS.find(r => r[0] === B.ribbonId && r[2]); B.ribbon = r ? lin(r[2]) : null; B.settle(90); R.drawn = null;
    return f({ cv, shoot, outline });
  } finally {
    Object.assign(B, own); Object.assign(cam, view); [look, lookT, titled] = was; petals.push(...loose); cv.width = ow; cv.height = oh; R.size(ow, oh); R.drawn = null;
    if (grow.plots() && !titled) drawPots(0); else { aim(ow, oh); draw(0); }
  }
}
const needVase = id => { if (!R.models.has('v:' + id)) buildVase(R, vaseById[id]); };
// The iPhone's widget shows the last bouquet. Its picture is taken when the hands have been still for a moment.
let posing = 0;
function pose() {
  if (!hears('widgets')) return; clearTimeout(posing);
  posing = setTimeout(() => {
    if (titled || grow.plots() || B.items.length < 3) return; if (held || pts.size || document.hidden) return pose();
    const glow = B.items.map(i => i.glow); for (const i of B.items) i.glow = 0; const loose = petals.splice(0), p = capture(1000, 1000, .86); petals.push(...loose); B.items.forEach((i, k) => i.glow = glow[k]); tell('widgets', { photo: p.split(',')[1] });
  }, 1500);
}
let shot = null, dl = null; window.claude?.use?.('downloads').then(d => dl = d).catch(() => { });
$('bPhoto').onclick = () => { $('menu').close(); select(null); const m = Math.min(2400, R.gl.getParameter(R.gl.MAX_RENDERBUFFER_SIZE)), v = wide() ? [m * .8, m * .8] : [m * .64, m * .8]; for (const i of B.items) i.glow = 0; shot = capture(v[0] | 0, v[1] | 0, .93); $('pImg').src = shot; $('pNote').textContent = ''; $('photo').showModal(); snd.tick(); };
$('pSave').onclick = async () => {
  const bin = atob(shot.split(',')[1]), a = new Uint8Array(bin.length); for (let i = 0; i < a.length; i++) a[i] = bin.charCodeAt(i); const blob = new Blob([a], { type: 'image/jpeg' }), name = 'my-bouquet.jpg';
  try { if (dl) { await dl.save({ filename: name, data: blob }); return; } if (!window.claude) { const f = new File([blob], name, { type: 'image/jpeg' }); if (coarse && navigator.canShare?.({ files: [f] })) return void await navigator.share({ files: [f] }); const l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = name; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 4000); return; } } catch (e) { if (e?.name === 'AbortError') return; }
  $('pNote').textContent = coarse ? 'Press and hold the picture to save it.' : 'Right-click the picture to save it.';
};

/* ---------- camera & frame ---------- */
// Eases from standing still to standing still, whatever the frame rate.
function glide(k, to, dt, time) { const s = cam.ease[k] ??= [to, 0], w = 2 / time, x = w * dt, e = 1 / (1 + x + .48 * x * x + .235 * x ** 3), d = s[0] - to, t = (s[1] + w * d) * dt; s[1] = (s[1] - w * t) * e; s[0] = to + (d + t) * e; return s[0]; }
// The framed size follows the bouquet only when it outgrows the view or becomes much smaller, not with every stem or vase.
function framed(k, size, slack, dt) { const g = cam.goal; if (g[k] == null || cam.snap) { g[k] = size; cam.ease[k] = null; } else if (size > g[k]) g[k] = size + slack * .2; else if (size < g[k] - slack) g[k] = size + slack * .2; return glide(k, g[k], dt, .9); }
function aim(w, h, photo, dt = .017) {
  const p = titled ? .13 : cam.pitch, asp = w / h, fov = .46, tl = titled && !photo && asp < .8, bh = tl ? foot : photo ? photo.foot || 0 : titled ? 0 : inset(), // the logo stands above the flowers on a phone
     bw = photo ? photo.side || 0 : titled && wide() ? .34 : 0; // photo may ask for room: foot below the bouquet, side for how far it stands to the right
  const top = tl ? head : photo || titled ? 0 : .08, fh = 1 - bh - top; const near = !photo && !titled && !wide() ? .75 : 1.1; let hi = Math.max(B.rimY + 1.6, 4), wd = near < 1 ? 1.75 : 2.2; for (const i of B.items) if (!i.s.table) { const f = B.face(i), k = i.scale; hi = Math.max(hi, i.p[1] + Math.max(i.s.r * .9, i.s.top * f[1] + .1) * k); wd = Math.max(wd, Math.hypot(i.p[0], i.p[2]) + (i.s.r * .8 + i.s.top * .5 * Math.hypot(f[0], f[2])) * k); }
  if (!photo) { if (!held || cam.goal.hi == null) { cam.wd = framed('wd', wd, .8, dt); cam.hi = framed('hi', hi, 1.1, dt); } wd = cam.wd; hi = cam.hi; }
  const tall = hi + .55, need = Math.max(tall / fh, (near < 1 ? 1.8 : 2.05) * wd / asp), D = need / 2 / Math.tan(fov / 2) * (photo ? 1.04 : cam.zoom) * (titled && !tl ? 1.12 : 1) + near; if (!photo) cam.dist = cam.snap ? D : lerp(cam.dist, D, 1 - Math.exp(-dt * 7.5));
  const cy = (hi - .2) / 2 + (titled ? .1 : 0), d = photo ? D : near + (cam.dist - near) * closer(), t = [0, cy, 0];
  // Hang the painted room so it fills the resting view. Tilting and moving closer then reveal its depth.
  const rp = titled ? .13 : .2, rd = photo ? D : (D - near) / cam.zoom * Math.max(1, cam.zoom) + near; R.camera([0, cy + Math.sin(rp) * rd, Math.cos(rp) * rd], t, fov, asp, [-bw, -(bh - top)]);
  const wall = (x, y) => { const q = R.ray(x, y), k = (-5.2 - q.o[2]) / q.d[2]; return [q.o[0] + q.d[0] * k, q.o[1] + q.d[1] * k]; }, xl = wall(-1, 0)[0], xr = wall(1, 0)[0], A = asp < 1 ? 1.95 : 2.6, H = Math.max(wall(0, 1)[1], (xr - xl) / A), half = H * A / 2; cam.span = [half * 2, H, clamp(0, xr - half, xl + half)];
  R.camera([0, cy + Math.sin(p) * d, Math.cos(p) * d], t, fov, asp, [-bw, -(bh - top)]);
}
// From one place to the next: the old view stays as a still picture, and melts away once the new place has been drawn behind it.
let hold = 0, holdT, arrive = 0; // frames still to wait, and how much of the arrival is left
const closer = () => calm ? 1 : 1 - .07 * smooth(0, 1, arrive);
function dissolve() {
  if (holdRender || body.classList.contains('loading')) return; const v = $('veil');
  if (!(hold || +getComputedStyle(v).opacity > .5)) {
    if (grow.reading()) { v.width = cv.width; v.height = cv.height; const x = v.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage($('blur'), 0, 0, v.width, v.height); }
    else { fit(); if (grow.plots() && !titled) { if (!grow.prepared()) return; drawPots(0); } else { aim(cv.width, cv.height, false, 0); draw(0); } v.width = cv.width; v.height = cv.height; v.getContext('2d').drawImage(cv, 0, 0); }
  }
  hold = 4; arrive = 1; cam.snap = true; v.classList.add('on'); body.classList.add('moving'); clearTimeout(holdT); holdT = setTimeout(lift, 5000);
}
function lift() { hold = 0; clearTimeout(holdT); cam.snap = false; $('veil').classList.remove('on'); body.classList.remove('moving'); }
function drawPots(dt, keepShadow) {
  if (!grow.prepared()) return; const bh = footing(), bs = grow.batches(B.t, dt); grow.aim(cv.width, cv.height, R, wide(), bh, closer()); if (petals.length) bs.push(petalBatch(dt));
  R.render({ batches: bs, time: B.t, ...grow.light(look, calm), keepShadow }); grow.after(cv, lookId); grow.drawLabels();
}
function draw(dt, keepShadow) {
  const L = B.items.find(i => i.s.lamp && !i.out), k = .22 + .78 * look.night, fl = 1 + .08 * Math.sin(B.t * 11) + .05 * Math.sin(B.t * 17.3), lp = L ? rotY([L.p[0], .64, L.p[2]], cam.yaw) : [0, 0, 0];
  const bs = B.batches(); if (petals.length) bs.push(petalBatch(dt));
  R.render({ batches: bs, blooms: B.blooms(), look, time: B.t, yaw: cam.yaw, rimY: B.rimY, ...B.skirt(), rimR: B.vase.rim[0], baseR: B.vase.base ?? B.vase.rim[0], room: true, disc: B.vase.foot, span: cam.span, keepShadow, motes: calm ? 0 : 70, lampP: [...lp, 1], lampC: L ? [.66 * k * fl, .50 * k * fl, .30 * k * fl] : [0, 0, 0], focus: [0, 2.5, 0], shadowR: 4.1 });
}
const quality = new Quality(coarse ? 1 : 0); let tick = 0;
// While the view glides past, fewer pixels do: nobody sees them, and the walk stays smooth. They are back as it slows down.
function fit() { const [d, ao, fine] = LEVELS[quality.level], r = Math.min(devicePixelRatio || 1, d), w = Math.max(2, Math.round(cv.clientWidth * r)), h = Math.max(2, Math.round(cv.clientHeight * r)); R.opts.ao = !!ao; R.opts.fine = !!fine; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const k = coarse && grow.plots() && !titled && grow.moving() ? Math.min(1, 1.4 / r) : 1; R.size(Math.round(w * k), Math.round(h * k), coarse); }
let last = 0, odd = 0;
function frame(now) {
  requestAnimationFrame(frame); if (holdRender || document.hidden) { last = now; return; } const raw = now - last;
  if (now - lastTouch > 12000 && !titled && !rec && (odd ^= 1) && raw < 24) return; // idle: half rate, kinder to batteries
  last = now; const dt = Math.min(.04, raw / 1000);
  if (now - lastTouch < 12000) quality.frame(raw);
  if (lookT < 1) { lookT = Math.min(1, lookT + dt / 1.6); const e = lookT * lookT * (3 - 2 * lookT); look = blend(lookFrom, LOOKS[lookId], e); }
  if (titled && !calm) cam.yaw += dt * .12; else if (mode !== 'turn') { cam.yaw += cam.vy * dt; cam.vy *= Math.exp(-dt * 3); }
  if (hold) { if ((titled || !grow.plots() || grow.prepared()) && !--hold) lift(); } else if (arrive) arrive = Math.max(0, arrive - dt / 1.5);
  if (grow.plots() && !titled) { if (lookT >= 1 && grow.still(lookId)) return; B.t += dt; fit(); return drawPots(Math.min(.1, raw / 1000), LEVELS[quality.level][3] && ++tick % (grow.calm() && !petals.length ? 6 : 2)); } // leaves that only sway hardly move their shadows
  B.step(dt, held); fit(); aim(cv.width, cv.height, false, dt); draw(dt, LEVELS[quality.level][3] && ++tick % 2);
}

/* ---------- the garden, and the way back to the title ---------- */
const grow = createPlot({ B, snd, dissolve, inset, thumbs, store, toast, select, drawBench, setLook, tray: setTray, trayOpen: () => tray, showWish, dock, useVase: id => useVase(id, 0), needVase, add: id => autoAdd(id), burst, look: () => lookId, R: () => R, room: async f => { await f(R, await roomPic, await logoPic); }, clearPetals: () => { petals.length = 0; },
  restore: o => { B.items = []; restore(o); }, fresh: () => { select(null); B.items.forEach(i => shed(i, 1)); empty(); past = []; future = []; cur = snap(); marks(); } });
addEventListener('keydown', () => body.classList.add('keys'), true); addEventListener('pointerdown', () => body.classList.remove('keys'), true);
addEventListener('resize', () => { if (grow.on) grow.resized(); drawBench(); });
function home() { // back to the title, keeping whatever was on the table
  if (titled) return; dissolve(); $('menu').close(); select(null); setTray(false); showWish(false); stopRecipe(); keepNow(); if (grow.on) { grow.leave(); } tab = 'flowers'; drawBench(); titled = true; petals.length = 0; body.classList.remove('hist'); fillNow(welcome(store)); setLook('morning', true); titleButtons(); body.classList.add('titled'); snd.tick();
}
// Bouquets for friends, in the iPhone app.
const post = createPost({ store, toast, icon: k => icon(IC[k]), snd, host, pack: () => B.items.length ? { b: B.save(), look: lookId, yaw: cam.yaw } : null, pause: v => { holdRender = v; } });
$('bSend').onclick = () => { $('menu').close(); select(null); snd.tick(); post.write(); };
$('mark').onclick = home; $('lvOk').onclick = () => $('levelUp').close();
function titleButtons() { const w = grow.waiting(); $('garden').textContent = w ? (w.mail ? `My garden · ${w.mail} letter${w.mail > 1 ? 's' : ''}` : w.sold ? `My garden · ${w.sold} sold` : w.n ? `My garden · ${w.n} ready` : 'My garden') : 'Grow a garden'; $('keep').hidden = !store.get('now', null)?.b?.items?.length; measureTitle(); }
// On a phone the title's bouquet stands between the words and the buttons, wherever the notch and the number of buttons put them.
function measureTitle() {
  const words = document.querySelector('#title p').getBoundingClientRect().bottom || document.querySelector('#title h1').getBoundingClientRect().bottom;
  head = clamp(words / innerHeight - .02, .33, .42); foot = clamp(1 - ($('garden').getBoundingClientRect().top - 14) / innerHeight, .23, .4);
}
addEventListener('resize', () => { if (titled) measureTitle(); });

/* ---------- boot ---------- */
// Pictures of single things, for the letters. Each is drawn when it is first looked at.
const later = (id, ...a) => Object.defineProperty(thumbs, id, { configurable: true, enumerable: true, get() {
  const w = cv.width, h = cv.height; cv.width = cv.height = 264; R.size(264, 264, true); const c = thumb(...a); cv.width = w; cv.height = h; R.drawn = null; Object.defineProperty(thumbs, id, { value: c }); return c;
} });
function thumb(list, box, lean, glass) { // render one model with a transparent backdrop
  const c = document.createElement('canvas'), S = cv.width, h = box[1] - box[0], cy = (box[0] + box[1]) / 2, span = Math.max(h * Math.cos(lean) + box[2] * Math.sin(lean) * 1.2, box[2] * 2) * .56, D = span / Math.tan(.2) + .3; c.width = c.height = S;
  R.camera([0, cy * Math.cos(lean) + D * .16, D + cy * Math.sin(lean)], [0, cy * Math.cos(lean), cy * Math.sin(lean)], .4, 1); R.render({ batches: list, look: LOOKS.morning, time: 1, alpha: !glass, clear: glass ? [.80, .72, .58] : [0, 0, 0], focus: [0, cy, 0], shadowR: Math.max(1.4, span * 1.5) }); c.getContext('2d').drawImage(cv, 0, 0); if (glass) c.className = 'glass'; return c;
}
async function boot() {
  try { R = new Renderer(cv, coarse ? 3 : 4); } catch (e) { console.error(e); $('ldText').textContent = 'This game needs WebGL 2. Please try a recent version of Safari, Chrome, Firefox or Edge.'; return; }
  const all = [...ITEMS, ...VASES];
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); holdRender = true; }); cv.addEventListener('webglcontextrestored', () => location.reload());
  try { unpack(all); roomPic = picture('assets/room.webp'); logoPic = Promise.all(['mark', 'name'].map(n => picture(`assets/logo-${n}.webp`))); logoPic.catch(() => { }); R.setPlate(await roomPic); } catch (e) { console.error(e); $('ldText').textContent = 'The room did not load. Please check your connection and reload.'; return; }
  buildProps(R); const one = (o, l) => { const b = new Float32Array(STRIDE); put(b, 0, o); return [{ id: l, data: b, n: 1 }]; };
  let done = 0, t = performance.now(); for (const s of all) {
    if (s.rim) { buildVase(R, s); const H = s.rim[1], b = one(upright([0, 0, 0], s.pal[0].lin, { twist: s.id === 'pitcher' ? .5 : 0 }), 'v:' + s.id); b[0].glass = s.glass; later(s.id, b, [-.1, H + .1, 1.05], .18, s.glass); }
    else { const bx = buildItem(R, s), ln = s.table ? 0 : s.stand ? .12 : { line: .1, green: .2, filler: .3 }[s.role] ?? .72, d = [0, Math.cos(ln), Math.sin(ln)], at = k => d.map(x => x * -k); later(s.id, one(s.table ? upright([0, 0, 0], s.pal[0].lin, { twist: -.45 }) : { root: at(4), c1: at(2.667), c2: at(1.333), tip: [0, 0, 0], axis: [1, 0, 0], len: 4, pal: s.pal[0].lin, wing: s.flap ? .35 : 0, seed: 1, twist: s.stand ? .2 : .4 }, s.id), bx, ln); }
    done++; $('ldStem').style.strokeDashoffset = 1 - Math.min(1, done / all.length * 1.5); if (done > all.length * .45) $('ldLeaf').style.transform = 'scale(1)'; if (done > all.length * .6) $('ldBloom').style.transform = `scale(${(done / all.length - .6) * 2.5})`;
    if (performance.now() - t > 30) { await new Promise(r => setTimeout(r)); t = performance.now(); }
  }
  thumbs[VASES.find(v => v.glass).id]; // the first glass takes a moment to prepare: better now than later
  snd.on = store.get('sound', true); showSound(snd.on);
  fillNow(welcome(store)); body.classList.add('titled'); look = { ...LOOKS.morning }; lookId = 'morning'; page(lookId); drawBench(); setTray(false); marks(); titleButtons();
  fit(); aim(cv.width, cv.height); cam.dist = 13; holdRender = false; requestAnimationFrame(frame); requestAnimationFrame(() => body.classList.remove('loading'));
  const enter = f => () => { snd.start(); dissolve(); titled = false; setTray(false); body.classList.remove('titled'); cam.pitch = .2; lastTouch = performance.now(); f(); cur = null; past = []; commit(); marks(); };
  $('go').onclick = enter(() => { B.items.forEach(i => shed(i, 1)); empty(); snd.drop(); showTab('flowers'); toast(coarse ? 'Tap a flower to add it, or slide it up into the vase.' : 'Click a flower to add it, or drag it into the vase.'); });
  $('garden').onclick = enter(() => grow.start());
  $('keep').onclick = enter(() => { const saved = store.get('now', null); restore(saved.b, false); setLook(saved.look, true); });
  // The iPhone's garden widget leads here. It never interrupts a bouquet that is being made outside the garden.
  window.openGreenhouse = () => { if (titled) $('garden').click(); if (grow.on && !document.querySelector('dialog[open]')) grow.go('plots'); return true; };
  window.openBouquet = text => { select(null); post.receive(text); return true; }; // a friend's bouquet was opened in the app
  window.openFriend = () => { post.again(); return true; }; // the widget with it was tapped
  post.back = () => { if (titled) ($('keep').hidden ? $('go') : $('keep')).click(); toast('Make a bouquet, then tap Send in the menu.', 4200); };
  window.game = { capture, post, useVase, look: id => { look = { ...LOOKS[id] }; lookT = 1; page(id); }, B, cam, R, select, autoAdd, setLook, playRecipe, fillNow, draw, aim, fit, RECIPES, grow, thumbs, drawPots, hold: v => holdRender = v, quality };
}
boot();
