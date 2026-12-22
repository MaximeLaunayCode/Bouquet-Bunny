// Boot, input, camera, saving. One file on purpose: this is where everything meets.
import { Renderer, STRIDE } from './renderer.js';
import { ITEMS, FLOWERS, FOLIAGE, DECOR, VASES, byId, vaseById, buildItem, buildVase, buildProps, put, upright } from './library.js';
import { Bouquet, limits } from './bouquet.js';
import { LOOKS, blend } from './looks.js';
import { RECIPES, PROMPTS, RIBBONS } from './recipes.js';
import { Sound } from './audio.js';
import { Quality, LEVELS } from './quality.js';
import { createPlot, TABS as GROW_TABS, TABLE } from './plot.js';
import { clamp, lerp, lin, norm, rotY, TAU } from './math.js';

const $ = id => document.getElementById(id), body = document.body, cv = $('view');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('bouquet-bunny.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('bouquet-bunny.' + k, JSON.stringify(v)); return true; } catch { return false; } } };
const icon = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const IC = {
  undo: '<path d="M8 5 4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3"/>', redo: '<path d="m16 5 4 4-4 4M20 9H10a6 6 0 0 0 0 12h3"/>',
  morning: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>', golden: '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 6v3M4.5 10.5l2 1.5M19.500 10.500l-2 1.500M8 21h8"/>', rain: '<path d="M7 14a4 4 0 0 1 .5-8A5 5 0 0 1 17 7a3.500 3.500 0 0 1 0 7zM8 17l-1 3M12.500 17l-1 3M17 17l-1 3"/>', night: '<path d="M19 14.500A7.500 7.500 0 0 1 9.500 5 7.500 7.500 0 1 0 19 14.500z"/>',
  on: '<path d="M4 10v4h3l5 4V6L7 10zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/>', off: '<path d="M4 10v4h3l5 4V6L7 10zM16 10l4 4M20 10l-4 4"/>',
  photo: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.500"/>', shelf: '<path d="M4 20h16M6 20V9h5v11M13 20V5h5v15M8.500 9V6"/>',
  flowers: '<circle cx="12" cy="8" r="2"/><path d="M12 6a3 3 0 1 1 3 3 3 3 0 1 1-3 3 3 3 0 1 1-3-3 3 3 0 1 1 3-3M12 12v9M12 21c-4 0-6-2-7-5 4 0 6 1 7 5 1-4 3-5 7-5-1 3-3 5-7 5"/>', greens: '<path d="M5 20c0-9 5-14 15-15 1 10-4 15-12 14M5 20c2-5 5-8 9-9"/>', extras: '<path d="m11 4 1.800 5.200L18 11l-5.200 1.800L11 18l-1.800-5.200L4 11l5.200-1.800zM19 3v4M17 5h4M18 17v4M16 19h4"/>', vase: '<path d="M9 3h6M10 3v4c-3 1.500-4 4-4 6.500C6 17 7.500 19 9 21h6c1.500-2 3-4 3-7.500C18 11 17 8.500 14 7V3M6.500 11.500h11"/>',
 table: '<path d="M12 13V5M12 5c-2-2-5-1-5 1.500S10 10 12 9c2 1 5 0 5-2.500S14 3 12 5M8 13h8l-1.500 8h-5z"/>', shop: '<path d="M4 10v10h16V10M3 10l2-6h14l2 6zM9 20v-6h6v6"/>',
 plots: '<path d="M6 13h12l-1.500 8h-9zM12 13V8M12 8c0-3 2-5 6-5 0 4-2 6-6 6M12 10c0-2-1.500-4-5-4 0 3 2 5 5 5"/>', stems: '<path d="M12 21V11M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 18c0-2 2-4 5-4 0 3-2 5-5 5"/>', letters: '<path d="M4 6h16v12H4zM4 7l8 6 8-6"/>',
  up: '<path d="M12 20V5M6 11l6-6 6 6"/>', down: '<path d="M12 4v15M6 13l6 6 6-6"/>', turn: '<path d="M20 12a8 8 0 1 1-2.500-5.800M20 3v4h-4"/>', big: '<circle cx="12" cy="12" r="8"/><path d="M12 8.500v7M8.500 12h7"/>', small: '<circle cx="12" cy="12" r="8"/><path d="M8.500 12h7"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 5V4H4v12h1"/>', del: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>'
};
for (const [id, k] of [['bUndo', 'undo'], ['bRedo', 'redo'], ['bLook', 'morning'], ['bSound', 'on'], ['bPhoto', 'photo'], ['bShelf', 'shelf']]) $(id).innerHTML = icon(IC[k]);
document.querySelectorAll('#tBtns button').forEach(b => b.innerHTML = icon(IC[b.dataset.a])); document.querySelectorAll('.x').forEach(b => b.innerHTML = icon(IC.x));
$('ldBloom').innerHTML = [...Array(8)].map((_, i) => `<ellipse cx="60" cy="40" rx="12" ry="22" fill="#e97383" transform="rotate(${i * 45} 60 66)"/>`).join('') + '<circle cx="60" cy="66" r="13" fill="#ffdb72"/>';

const B = new Bouquet(), snd = new Sound(), coarse = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let R, roomPic, look = { ...LOOKS.morning }, lookId = 'morning', lookFrom = null, lookT = 1, tab = 'flowers', sel = null, titled = true, holdRender = true;
const cam = { yaw: .2, pitch: .2, zoom: 1, vy: 0, tyaw: null, dist: 11, shift: [0, 0] }, thumbs = {}, petals = [];

/* ---------- saving & undo ---------- */
let past = [], future = [], cur = null;
const snap = () => JSON.stringify(B.save());
function commit() { const s = snap(); if (s === cur) return; if (cur) past.push(cur); if (past.length > 80) past.shift(); cur = s; future = []; keepNow(); marks(); if (grow?.on) grow.changed(); }
function keepNow() { if (!titled && !grow?.on) store.set('now', { b: JSON.parse(cur || snap()), look: lookId }); }
function marks() { $('bUndo').disabled = !past.length; $('bRedo').disabled = !future.length; }
function travel(from, to) { if (!from.length) return; to.push(cur); cur = from.pop(); restore(JSON.parse(cur)); keepNow(); marks(); if (grow?.on) grow.changed(); snd.pick(); }
function restore(o, instant = true) { select(null); stopRecipe(); B.load(o, instant); useVase(B.vase.id, B.vaseCol, true); setRibbon(B.ribbonId, true); drawBench(); }

/* ---------- vase, ribbon, look ---------- */
function useVase(id, col = 0, quiet) { if (!R.models.has('v:' + id)) buildVase(R, vaseById[id]); B.setVase(id, col); for (const i of B.items) if (i.s.table) B.keepOnDisc(i); if (!quiet) { snd.vase(); commit(); } }
function setRibbon(id, quiet) { const r = RIBBONS.find(r => r[0] === id && r[2]); B.ribbonId = r ? id : null; B.ribbon = r ? lin(r[2]) : null; if (!quiet) { snd.tick(); commit(); } }
const page = id => { document.documentElement.style.background = body.style.background = LOOKS[id].page; document.querySelector('meta[name=theme-color]').content = LOOKS[id].page; };
function setLook(id, quiet) { if (!LOOKS[id]) id = 'morning'; lookFrom = { ...look }; lookT = 0; lookId = id; page(id); snd.setMood(id); $('bLook').innerHTML = icon(IC[id]); if (!quiet) { toast(LOOKS[id].name); keepNow(); } }

/* ---------- bench ---------- */
const TABS = [['flowers', 'Flowers', FLOWERS], ['greens', 'Greens', FOLIAGE], ['extras', 'Extras', DECOR], ['vase', 'Vase', VASES]], lastCol = {};
const drawTabs = () => $('tabs').innerHTML = (grow?.on ? GROW_TABS : TABS).map(([id, n]) => `<button class="tab" role="tab" data-t="${id}">${icon(IC[id])}<span>${n}</span></button>`).join('');
$('subs').onclick = e => { const t = e.target.closest('button')?.dataset.t; if (t) { snd.tick(); grow.go(t); } };
$('tabs').onclick = e => { const t = e.target.closest('.tab')?.dataset.t; if (t && grow.on) { snd.tick(); return grow.go(t); } if (t) { tab = t; if (t === 'vase') select(null); snd.tick(); drawBench(); $('shelfRow').scrollTo(0, 0); } };
// card colours from Bloomroom's tray
const TINTS = { greens: ['#deeee0', '#eaf0d7', '#f0efcf'], rest: ['#fce5e4', '#fbefd7', '#fce5d8', '#fff0bf', '#fbe1df', '#eee5fa', '#ffe1ec', '#fff0da', '#f1e5fb', '#fde0d5', '#fbefcf', '#ffdacc', '#e2effd', '#e3efdb'] };
const swatch = (c, on, name, attr) => `<button class="sw" ${attr} aria-pressed="${on}" aria-label="${name}" title="${name}"><i ${c ? `style="background:${c}"` : 'class="no"'}></i></button>`;
function drawBench() {
  if (grow?.on) tab = grow.tab; document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', t.dataset.t === (grow?.on ? grow.place() : tab))); const sub = $('subs'); sub.hidden = !(grow?.on && grow.onTable()); if (!sub.hidden) sub.innerHTML = TABLE.map(([id, n]) => `<button role="tab" data-t="${id}" aria-selected="${id === tab}">${n}</button>`).join(''); const row = $('shelfRow'), list = grow?.on ? [] : TABS.find(t => t[0] === tab)[2], keep = [row.scrollLeft, row.scrollTop]; row.textContent = ''; let opt = null;
  if (tab === 'vase') { const o = document.createElement('div'); o.className = 'opts'; o.innerHTML = `<div role="group" aria-label="Vase colour">${B.vase.pal.map((p, i) => swatch(p.c[1], i === B.vaseCol, p.name, `data-vc="${i}"`)).join('')}</div><div role="group" aria-label="Ribbon">${RIBBONS.map(r => swatch(r[2], (B.ribbonId || 'none') === r[0], r[1], `data-rb="${r[0]}"`)).join('')}</div>`; opt = o; }
  for (const s of list) { const b = document.createElement('button'), n = document.createElement('span'); b.className = 'card'; b.dataset.id = s.id; b.style.setProperty('--tint', TINTS[tab === 'greens' ? 'greens' : 'rest'][row.childElementCount % (tab === 'greens' ? 3 : 14)]); n.textContent = s.name; if (thumbs[s.id]) b.append(thumbs[s.id]); b.append(n); if (tab === 'vase') b.setAttribute('aria-pressed', s.id === B.vase.id); row.append(b); }
  if (grow?.on) grow.bench(row);
  const fl = $('vaseOpts'); fl.textContent = ''; if (opt) (wide() ? row : fl).append(opt); fl.hidden = !opt || wide() || !!sel;
  row.scrollLeft = keep[0]; row.scrollTop = keep[1];
}
const wide = () => matchMedia('(min-width:860px) and (min-height:480px)').matches;
const benchTap = e => {
  const t = e.target.closest('button'); if (!t || bench.moved) return; if (grow.on && !t.dataset.vc && !t.dataset.rb && grow.benchTap(t, e)) return;
  if (t.dataset.vc) { useVase(B.vase.id, +t.dataset.vc); drawBench(); } else if (t.dataset.rb) { setRibbon(t.dataset.rb); drawBench(); }
  else if (tab === 'vase') { useVase(t.dataset.id, 0); drawBench(); } else autoAdd(t.dataset.id, t.dataset.col ? +t.dataset.col : undefined);
};
$('shelfRow').addEventListener('click', benchTap); $('vaseOpts').addEventListener('click', benchTap); matchMedia('(min-width:860px) and (min-height:480px)').addEventListener('change', drawBench);
function autoAdd(id, col = lastCol[id] || 0) { if (full() || (grow.on && !grow.take(id, col))) return; const s = byId[id], p = B.suggest(s, cam.yaw), it = B.add(id, col, p.dir || [0, 1, 0], p.L || 1, { tab: p.tab }); snd.place(B.items.length); shed(it, 3); select(it); commit(); return it; }
const full = () => B.items.length >= 70 && (toast('That vase is wonderfully full. Take something out first.'), true);

/* ---------- selection tools ---------- */
const GIFTS = new Set(DECOR.map(s => s.id)); // in the garden, grown stems keep the colour they grew in
function select(it) { if (sel) sel.sel = false; sel = it; const t = $('tools'); t.hidden = !it; $('vaseOpts').hidden = !!it || tab !== 'vase' || wide(); if (!it) return; it.sel = true; $('tName').textContent = it.s.name; $('tCols').innerHTML = it.s.pal.length > 1 && !(grow.on && !it.s.table && !GIFTS.has(it.s.id)) ? it.s.pal.map((p, i) => swatch(p.s || p.c[1], i === it.col, p.name, `data-c="${i}"`)).join('') : ''; for (const a of ['up', 'down']) document.querySelector(`[data-a=${a}]`).hidden = !!it.s.table; }
$('tCols').onclick = e => { const b = e.target.closest('[data-c]'); if (b && sel) { sel.col = lastCol[sel.s.id] = +b.dataset.c; snd.place(sel.col); select(sel); commit(); } };
$('tBtns').onclick = e => { const a = e.target.closest('button')?.dataset.a; if (a && sel) act(a); };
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
const overBench = e => { const r = $('bench').getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; };
const lifted = e => e.pointerType === 'touch' ? { clientX: e.clientX, clientY: e.clientY - 44 } : e; // keep the bloom visible above a fingertip
function grab(it) { held = it; mode = 'item'; base = it.L; body.classList.add('dragging'); cv.classList.add('held'); select(null); }
cv.addEventListener('pointerdown', e => {
  if (titled) return; if (grow.plots()) { lastTouch = performance.now(); snd.start(); look0 = { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch { } return; } lastTouch = performance.now(); snd.start(); pts.set(e.pointerId, e); try { cv.setPointerCapture(e.pointerId); } catch { }
  if (pts.size === 2) { if (held) release(e, true); const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: cam.zoom }; mode = 'pinch'; return; }
  const hit = B.pick(ray(e), e.pointerType === 'touch' ? .06 : 0); start = { x: e.clientX, y: e.clientY, hit, t: performance.now() }; mode = hit && hit !== 'vase' ? 'maybe' : 'turn'; cam.vy = 0; cam.tyaw = null;
});
cv.addEventListener('pointermove', e => {
  if (grow.plots() && !titled) { if (look0?.id === e.pointerId) { lastTouch = performance.now(); if (look0.on ||= Math.hypot(e.clientX - look0.x, e.clientY - look0.y) > 8) grow.turn(e.clientX - look0.px, e.clientY - look0.py); look0.px = e.clientX; look0.py = e.clientY; return; } if (e.pointerType === 'mouse') cv.classList.toggle('over', grow.over(ray(e))); return; }
  const p = pts.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse' && !titled) cv.classList.toggle('over', !!B.pick(ray(e))); return; } lastTouch = performance.now();
  const dx = e.clientX - p.clientX, dy = e.clientY - p.clientY; pts.set(e.pointerId, e);
  if (mode === 'pinch' && pts.size === 2) { const [a, b] = [...pts.values()]; cam.zoom = clamp(pinch.z * pinch.d / Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), .5, 1.5); return; }
  if (mode === 'maybe' && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 7) { grab(start.hit); snd.pick(); }
  if (mode === 'item') { moveHeld(e); } else if (mode === 'turn') { const k = 5 / Math.max(420, cv.clientWidth); cam.yaw += dx * k * 1.2; cam.vy = lerp(cam.vy, dx * k * 70, .4); cam.pitch = clamp(cam.pitch + dy * .004, -.02, .95); }
});
function moveHeld(e) { const off = overBench(e); body.classList.toggle('binned', off); if (!off) B.drag(held, ray(start?.fresh || held.s.table ? lifted(e) : e), base); }
function release(e, cancel) { if (held) { if (!cancel && overBench(e)) { shed(held, 7); B.remove(held); snd.drop(); } else { snd.place(B.items.indexOf(held)); if (!cancel) select(held); } held = null; commit(); } body.classList.remove('dragging', 'binned'); cv.classList.remove('held'); }
const up = e => {
  if (look0?.id === e.pointerId) { const q = look0; look0 = null; if (!q.on && e.type === 'pointerup' && grow.plots()) grow.tapRay(ray(e)); return; }
  if (!pts.delete(e.pointerId)) return; if (mode === 'item') release(e, e.type === 'pointercancel');
  else if (e.type === 'pointerup' && start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8) { if (start.hit === 'vase') { tab = 'vase'; if (grow.on) grow.go('vase'); else drawBench(); $('shelfRow').scrollTo(0, 0); select(null); snd.tick(); } else { select(start.hit); if (start.hit) snd.pick(); } }
  mode = pts.size ? 'idle' : null; if (performance.now() - lastTouch > 60) cam.vy = 0;
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); if (titled || grow.plots()) return; lastTouch = performance.now(); if (held && !held.s.table) { const [lo, hi] = limits(held.s); base = held.L = clamp(held.L - e.deltaY * .0015, lo, hi); } else cam.zoom = clamp(cam.zoom * Math.exp(e.deltaY * .0011), .5, 1.5); }, { passive: false });

// Pull a card off the bench and carry it straight into the vase.
$('shelfRow').addEventListener('pointerdown', e => { snd.start(); bench.moved = false; const c = e.target.closest('.card'); bench.c = c && tab !== 'vase' && !grow.plots() && !c.dataset.need && e.button === 0 ? { id: c.dataset.id, col: c.dataset.col ? +c.dataset.col : lastCol[c.dataset.id] || 0, x: e.clientX, y: e.clientY, p: e.pointerId } : null; });
addEventListener('pointermove', e => {
  const c = bench.c; if (!c || e.pointerId !== c.p) return; lastTouch = performance.now();
  if (!bench.moved) { const dx = Math.abs(e.clientX - c.x), dy = Math.abs(e.clientY - c.y), out = e.pointerType === 'mouse' ? Math.hypot(dx, dy) > 8 : wide() ? dx > 12 && dx > dy : dy > 12 && dy > dx; if (!out) return; if (full() || (grow.on && !grow.take(c.id, c.col))) { bench.c = null; return; } bench.moved = true; start = { fresh: true }; snd.pick(); }
  if (!held) { if (overBench(lifted(e))) return; const s = byId[c.id], g = B.suggest(s, cam.yaw); grab(B.add(c.id, c.col, g.dir || [0, 1, 0], g.L || 1, { tab: g.tab })); }
  moveHeld(e); held.p = held.s.table ? held.p : B.home(held);
});
const benchUp = e => { if (bench.c && e.pointerId === bench.c.p) { bench.c = null; if (held) release(e, e.type === 'pointercancel'); mode = null; setTimeout(() => bench.moved = false); } };
addEventListener('pointerup', benchUp); addEventListener('pointercancel', benchUp); addEventListener('contextmenu', e => { if (e.target !== $('pImg')) e.preventDefault(); });
addEventListener('gesturestart', e => e.preventDefault());

addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || titled || grow.plots()) return; const k = e.key.toLowerCase(); lastTouch = performance.now();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? travel(future, past) : travel(past, future); return; } if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); return travel(future, past); }
  if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.target.closest?.('#tabs,#shelfRow') && k.startsWith('arrow')) return;
  if (sel) { const m = { delete: 'del', backspace: 'del', '+': 'big', '=': 'big', '-': 'small', r: 'turn', d: 'copy', arrowup: 'up', arrowdown: 'down' }[k]; if (m) { e.preventDefault(); return act(m); } if (k === 'escape') return select(null); }
  if (k === 'arrowleft') cam.yaw -= .15; if (k === 'arrowright') cam.yaw += .15; if (k === 'arrowup') cam.pitch = Math.min(.95, cam.pitch + .06); if (k === 'arrowdown') cam.pitch = Math.max(-.02, cam.pitch - .06);
});

/* ---------- top bar, shelf, ideas, photo ---------- */
let tt; function toast(s) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }
$('bUndo').onclick = () => travel(past, future); $('bRedo').onclick = () => travel(future, past);
$('bLook').onclick = () => { const k = Object.keys(LOOKS); snd.start(); setLook(k[(k.indexOf(lookId) + 1) % k.length]); snd.tick(); };
$('bSound').onclick = () => { snd.start(); const on = snd.toggle(); $('bSound').innerHTML = icon(IC[on ? 'on' : 'off']); $('bSound').setAttribute('aria-pressed', on); store.set('sound', on); };
$('bShelf').onclick = () => { drawShelf(); $('prompt').textContent = 'Or start from a thought: ' + PROMPTS[Math.random() * PROMPTS.length | 0].toLowerCase() + '.'; $('shelf').showModal(); };
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }));
function drawShelf() {
  const l = store.get('shelf', []), box = $('saved'); box.textContent = ''; if (!l.length) { const p = document.createElement('p'); p.textContent = 'Bouquets you keep will stand here.'; box.append(p); }
  l.forEach((s, i) => { const d = document.createElement('div'), b = document.createElement('button'), im = new Image(), x = document.createElement('button'); d.className = 'keep'; im.src = s.img; im.alt = 'Bouquet ' + (l.length - i); b.append(im); b.onclick = () => { restore(s.b, false); setLook(s.look, true); commit(); $('shelf').close(); }; x.className = 'x'; x.innerHTML = icon(IC.x); x.setAttribute('aria-label', 'Remove from shelf'); x.onclick = () => { if (x.dataset.sure) { const n = store.get('shelf', []); n.splice(i, 1); store.set('shelf', n); drawShelf(); } else { x.dataset.sure = 1; x.style.background = '#d95c73', x.style.color = '#fff'; x.setAttribute('aria-label', 'Press again to remove'); } }; d.append(b, x); box.append(d); });
}
$('sSave').onclick = () => { select(null); if (!B.items.length) return toast('Put a stem in first.'), $('shelf').close(); const img = capture(320, 400, .82), l = store.get('shelf', []); l.unshift({ b: B.save(), look: lookId, img }); if (l.length > 24) { $('shelf').close(); return toast('The shelf is full. Remove a bouquet to make room.'); } if (!store.set('shelf', l)) { $('shelf').close(); return toast('This browser would not save it.'); } drawShelf(); snd.vase(); };
$('sNew').onclick = () => { $('shelf').close(); stopRecipe(); select(null); B.items.forEach(i => shed(i, 2)); B.clear(); snd.drop(); commit(); toast('A fresh start. Undo brings it back.'); };
RECIPES.forEach((r, i) => { const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span'); b.className = 'idea'; n.textContent = r.name; s.textContent = r.note; b.append(n, s); b.onclick = () => { $('shelf').close(); playRecipe(RECIPES[i]); }; $('ideas').append(b); });

let rec = null; const stopRecipe = () => { clearTimeout(rec); rec = null; };
const expand = r => r.stems || r.items.flatMap(s => { const [id, c, n] = s.split(':'); return Array.from({ length: +n }, () => [id, +c]); });
function playRecipe(r) {
  stopRecipe(); select(null); B.clear(); useVase(r.vase, r.vc, true); setRibbon(r.ribbon || null, true); setLook(r.look, true); drawBench(); snd.vase(); const q = expand(r); let i = 0;
  const next = () => { rec = null; if (i >= q.length) { commit(); return toast(r.name + '. Now make it yours.'); } if (mode !== 'item') { const [id, c, o] = q[i++], p = o || B.suggest(byId[id], cam.yaw); B.add(id, c, p.dir || [0, 1, 0], p.L || 1, { tab: p.tab, scale: o?.scale }); snd.place(i * 2); } rec = setTimeout(next, r.stems ? 110 : 190); }; rec = setTimeout(next, 500);
}
function fillNow(r) { B.items = []; useVase(r.vase, r.vc, true); setRibbon(r.ribbon || null, true); for (const [id, c, o] of expand(r)) { const p = o || B.suggest(byId[id], cam.yaw); B.add(id, c, p.dir || [0, 1, 0], p.L || 1, { tab: p.tab, scale: o?.scale, instant: true }); if (!o) B.settle(8); } B.settle(60); }

function capture(w, h, q) { // draw one frame at another size, then put the live view back
  const ow = cv.width, oh = cv.height, z = cam.zoom; cv.width = w; cv.height = h; R.size(w, h); aim(w, h, true); draw(0); const u = cv.toDataURL('image/jpeg', q); cam.zoom = z; cv.width = ow; cv.height = oh; R.size(ow, oh); aim(ow, oh); draw(0); return u;
}
let shot = null, dl = null; window.claude?.use?.('downloads').then(d => dl = d).catch(() => { });
$('bPhoto').onclick = () => { select(null); const m = Math.min(2400, R.gl.getParameter(R.gl.MAX_RENDERBUFFER_SIZE)), v = wide() ? [m * .8, m * .8] : [m * .64, m * .8]; for (const i of B.items) i.glow = 0; shot = capture(v[0] | 0, v[1] | 0, .93); $('pImg').src = shot; $('pNote').textContent = ''; $('photo').showModal(); snd.tick(); };
$('pSave').onclick = async () => {
  const bin = atob(shot.split(',')[1]), a = new Uint8Array(bin.length); for (let i = 0; i < a.length; i++) a[i] = bin.charCodeAt(i); const blob = new Blob([a], { type: 'image/jpeg' }), name = 'my-bouquet.jpg';
  try { if (dl) { await dl.save({ filename: name, data: blob }); return; } if (!window.claude) { const f = new File([blob], name, { type: 'image/jpeg' }); if (coarse && navigator.canShare?.({ files: [f] })) return void await navigator.share({ files: [f] }); const l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = name; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 4000); return; } } catch (e) { if (e?.name === 'AbortError') return; }
  $('pNote').textContent = coarse ? 'Press and hold the picture to save it.' : 'Right-click the picture to save it.';
};

/* ---------- camera & frame ---------- */
function aim(w, h, photo) {
  const p = titled ? .13 : cam.pitch, asp = w / h, fov = .46, side = !photo && !titled && wide(), bh = !photo && !titled && !wide() ? $('bench').offsetHeight / cv.clientHeight : 0, bw = side ? 358 / cv.clientWidth : titled && !photo && wide() ? .34 : 0;
  const top = photo || titled ? 0 : .07, fh = 1 - bh - top, fw = side ? 1 - bw : 1; let hi = B.rimY + 1.6, wd = 2.2; for (const i of B.items) if (!i.s.table) { const f = B.face(i), k = i.scale; hi = Math.max(hi, i.p[1] + Math.max(i.s.r * .9, i.s.top * f[1] + .1) * k); wd = Math.max(wd, Math.hypot(i.p[0], i.p[2]) + (i.s.r * .8 + i.s.top * .5 * Math.hypot(f[0], f[2])) * k); }
  if (!held) cam.wd = lerp(cam.wd ?? wd, wd, photo ? 1 : .04);
  if (!held) cam.hi = lerp(cam.hi ?? hi, hi, photo ? 1 : .04); const tall = cam.hi + .55, need = Math.max(tall / fh, 2.05 * cam.wd / (asp * fw)), D = need / 2 / Math.tan(fov / 2) * (photo ? 1.04 : cam.zoom) * (titled ? 1.12 : 1) + 1.1; cam.dist = photo ? D : lerp(cam.dist, D, .12);
  const cy = (cam.hi - .2) / 2 + (titled ? .1 : 0), d = photo ? D : cam.dist, t = [0, cy, 0];
  // Hang the painted room so it fills the resting view. Tilting and moving closer then reveal its depth.
  const rp = titled ? .13 : .2, rd = photo ? D : (D - 1.1) / cam.zoom * Math.max(1, cam.zoom) + 1.1; R.camera([0, cy + Math.sin(rp) * rd, Math.cos(rp) * rd], t, fov, asp, [-bw, -(bh - top)]);
  const wall = (x, y) => { const q = R.ray(x, y), k = (-5.2 - q.o[2]) / q.d[2]; return [q.o[0] + q.d[0] * k, q.o[1] + q.d[1] * k]; }, xl = wall(-1, 0)[0], xr = wall(1, 0)[0], A = asp < 1 ? 1.95 : 2.6, H = Math.max(wall(0, 1)[1], (xr - xl) / A), half = H * A / 2; cam.span = [half * 2, H, clamp(0, xr - half, xl + half)];
  R.camera([0, cy + Math.sin(p) * d, Math.cos(p) * d], t, fov, asp, [-bw, -(bh - top)]);
}
function drawPots(dt, keepShadow) {
  if (!grow.prepared()) return;   const bh = wide() ? 0 : $('bench').offsetHeight / cv.clientHeight, bs = grow.batches(B.t, dt); grow.aim(cv.width, cv.height, R, wide(), bh); if (petals.length) bs.push(petalBatch(dt));
  R.render({ batches: bs, time: B.t, ...grow.light(look, calm), keepShadow }); grow.after(cv, lookId); grow.drawLabels();
}
function draw(dt, keepShadow) {
  const L = B.items.find(i => i.s.lamp && !i.out), k = .22 + .78 * look.night, fl = 1 + .08 * Math.sin(B.t * 11) + .05 * Math.sin(B.t * 17.3), lp = L ? rotY([L.p[0], .64, L.p[2]], cam.yaw) : [0, 0, 0];
  const bs = B.batches(); if (petals.length) bs.push(petalBatch(dt));
  R.render({ batches: bs, blooms: B.blooms(), look, time: B.t, yaw: cam.yaw, rimY: B.rimY, rimR: B.vase.rim[0], baseR: B.vase.base ?? B.vase.rim[0], room: true, disc: B.vase.foot, span: cam.span, keepShadow, motes: calm ? 0 : 70, lampP: [...lp, 1], lampC: L ? [.66 * k * fl, .50 * k * fl, .30 * k * fl] : [0, 0, 0], focus: [0, 2.5, 0], shadowR: 4.1 });
}
const quality = new Quality(coarse ? 1 : 0); let tick = 0;
function fit() { const [d, ao, fine] = LEVELS[quality.level], r = Math.min(devicePixelRatio || 1, d), w = Math.max(2, Math.round(cv.clientWidth * r)), h = Math.max(2, Math.round(cv.clientHeight * r)); R.opts.ao = !!ao; R.opts.fine = !!fine; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } R.size(w, h); }
let last = 0, odd = 0;
function frame(now) {
  requestAnimationFrame(frame); if (holdRender || document.hidden) { last = now; return; } const raw = now - last;
  if (now - lastTouch > 12000 && !titled && !rec && (odd ^= 1) && raw < 24) return; // idle: half rate, kinder to batteries
  last = now; const dt = Math.min(.04, raw / 1000);
  if (now - lastTouch < 12000) quality.frame(raw);
  if (lookT < 1) { lookT = Math.min(1, lookT + dt / 1.6); const e = lookT * lookT * (3 - 2 * lookT); look = blend(lookFrom, LOOKS[lookId], e); }
  if (titled && !calm) cam.yaw += dt * .12; else if (mode !== 'turn') { cam.yaw += cam.vy * dt; cam.vy *= Math.exp(-dt * 3); }
  if (grow.plots() && !titled) { if (lookT >= 1 && grow.still(lookId)) return; B.t += dt; fit(); return drawPots(dt, LEVELS[quality.level][3] && (tick ^= 1)); }
  B.step(dt, held); fit(); aim(cv.width, cv.height); draw(dt, LEVELS[quality.level][3] && (tick ^= 1));
}

/* ---------- the garden, and the way back to the title ---------- */
const grow = createPlot({ B, snd, thumbs, store, toast, select, drawBench, setLook, useVase: id => useVase(id, 0), needVase: id => { if (!R.models.has('v:' + id)) buildVase(R, vaseById[id]); }, add: id => autoAdd(id), burst, look: () => lookId, R: () => R, room: async f => { await f(R, await roomPic); }, tints: TINTS.rest, clearPetals: () => { petals.length = 0; },
  restore: o => { B.items = []; restore(o); drawTabs(); }, fresh: () => { select(null); B.items.forEach(i => shed(i, 1)); B.clear(); past = []; future = []; cur = snap(); marks(); } });
drawTabs(); addEventListener('resize', () => { if (grow.on) { grow.resized(); drawBench(); } });
function home() { // back to the title, keeping whatever was on the table
  if (titled) return; select(null); stopRecipe(); keepNow(); if (grow.on) { grow.leave(); drawTabs(); tab = 'flowers'; drawBench(); } titled = true; petals.length = 0; $('vaseOpts').hidden = true; fillNow(RECIPES[0]); setLook('morning', true); titleButtons(); body.classList.add('titled'); snd.tick();
}
$('mark').onclick = home; $('lvOk').onclick = () => $('levelUp').close();
function titleButtons() { const w = grow.waiting(); $('garden').textContent = w ? (w.mail ? `My garden · ${w.mail} letter${w.mail > 1 ? 's' : ''}` : w.sold ? `My garden · ${w.sold} sold` : w.n ? `My garden · ${w.n} ready` : 'My garden') : 'Grow a garden'; $('keep').hidden = !store.get('now', null)?.b?.items?.length; }

/* ---------- boot ---------- */
function thumb(id, list, box, lean, glass) { // render one model with a transparent backdrop
  const c = document.createElement('canvas'), S = cv.width, h = box[1] - box[0], cy = (box[0] + box[1]) / 2, span = Math.max(h * Math.cos(lean) + box[2] * Math.sin(lean) * 1.2, box[2] * 2) * .56, D = span / Math.tan(.2) + .3; c.width = c.height = S;
  R.camera([0, cy * Math.cos(lean) + D * .16, D + cy * Math.sin(lean)], [0, cy * Math.cos(lean), cy * Math.sin(lean)], .4, 1); R.render({ batches: list, look: LOOKS.morning, time: 1, alpha: !glass, clear: glass ? [.80, .72, .58] : [0, 0, 0], focus: [0, cy, 0], shadowR: Math.max(1.4, span * 1.5) }); c.getContext('2d').drawImage(cv, 0, 0); if (glass) c.className = 'glass'; thumbs[id] = c;
}
async function picture(src) { // as an element first, then as raw data for browsers or hosts that refuse the first way
  try { const i = new Image(); i.crossOrigin = 'anonymous'; i.src = src; await i.decode(); return i; } catch { return createImageBitmap(await (await fetch(src)).blob()); }
}
async function boot() {
  try { R = new Renderer(cv); } catch (e) { console.error(e); $('ldText').textContent = 'This game needs WebGL 2. Please try a recent version of Safari, Chrome, Firefox or Edge.'; return; }
  if (coarse) { R.opts.shn = 3; R.build(); }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); holdRender = true; }); cv.addEventListener('webglcontextrestored', () => location.reload());
  try { roomPic = picture('assets/room.webp'); R.setPlate(await roomPic); } catch (e) { console.error(e); $('ldText').textContent = 'The room did not load. Please check your connection and reload.'; return; }
  const S = 264; cv.width = cv.height = S; R.size(S, S); buildProps(R); const all = [...ITEMS, ...VASES], one = (o, l) => { const b = new Float32Array(STRIDE); put(b, 0, o); return [{ id: l, data: b, n: 1 }]; };
  let done = 0, t = performance.now(); for (const s of all) {
    if (s.rim) { buildVase(R, s); const H = s.rim[1], b = one(upright([0, 0, 0], s.pal[0].lin, { twist: s.id === 'pitcher' ? .5 : 0 }), 'v:' + s.id); b[0].glass = s.glass; thumb(s.id, b, [-.1, H + .1, 1.05], .18, s.glass); }
    else { const bx = buildItem(R, s), ln = s.table ? 0 : s.stand ? .12 : { line: .1, green: .2, filler: .3 }[s.role] ?? .72, d = [0, Math.cos(ln), Math.sin(ln)], at = k => d.map(x => x * -k); thumb(s.id, one(s.table ? upright([0, 0, 0], s.pal[0].lin, { twist: -.45 }) : { root: at(4), c1: at(2.667), c2: at(1.333), tip: [0, 0, 0], axis: [1, 0, 0], len: 4, pal: s.pal[0].lin, wing: s.flap ? .35 : 0, seed: 1, twist: s.stand ? .2 : .4 }, s.id), bx, ln); }
    done++; $('ldStem').style.strokeDashoffset = 1 - Math.min(1, done / all.length * 1.5); if (done > all.length * .45) $('ldLeaf').style.transform = 'scale(1)'; if (done > all.length * .6) $('ldBloom').style.transform = `scale(${(done / all.length - .6) * 2.5})`;
    if (performance.now() - t > 30) { await new Promise(r => setTimeout(r)); t = performance.now(); }
  }
  snd.on = store.get('sound', true); if (!snd.on) { $('bSound').innerHTML = icon(IC.off); $('bSound').setAttribute('aria-pressed', false); }
  const show = RECIPES[0]; fillNow(show); body.classList.add('titled'); look = { ...LOOKS[show.look] }; lookId = show.look; page(lookId); drawBench(); marks(); titleButtons();
  fit(); aim(cv.width, cv.height); cam.dist = 13; holdRender = false; requestAnimationFrame(frame); requestAnimationFrame(() => body.classList.remove('loading'));
  const enter = f => () => { snd.start(); titled = false; body.classList.remove('titled'); cam.pitch = .2; lastTouch = performance.now(); f(); cur = null; past = []; commit(); marks(); };
  $('go').onclick = enter(() => { B.items.forEach(i => shed(i, 1)); B.clear(); snd.drop(); toast(coarse ? 'Tap a flower to add it, or slide it up into the vase.' : 'Click a flower to add it, or drag it into the vase.'); });
  $('garden').onclick = enter(() => grow.start());
  $('keep').onclick = enter(() => { const saved = store.get('now', null); restore(saved.b, false); setLook(saved.look, true); });
  window.game = { capture, look: id => { look = { ...LOOKS[id] }; lookT = 1; page(id); }, B, cam, R, select, autoAdd, setLook, playRecipe, fillNow, draw, aim, fit, RECIPES, grow, drawPots, hold: v => holdRender = v, quality };
}
boot();
