// Decorating the shop: choosing, placing and moving furniture, wallpapers, floors and house colours. The rules are in decor.js, the models in furniture.js and house.js.
import { PIECES, GOODS, SETS, TONES, WALLS, ROOM, UP, ATTIC, half, headroom, floorOf, inside, fits, freePlace, riders, sizeOf } from './decor.js';
import { placeOf, ringFor, EIGHTH } from './scenes.js';
import { byId } from './library.js';
import { photo, seal } from './scrapbook.js';
import { clamp, lin, xform } from './math.js';

const $ = id => document.getElementById(id), { sin, cos, abs, round } = Math, icon = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20C2 13 3 5 8 5c2 0 3.300 1 4 2.500C12.700 6 14 5 16 5c5 0 6 8-4 15z"/></svg>', GOLD = ['#ffcf57', '#ffe08a', '#fff2c0'].map(lin);
// The tabs of the tray while decorating.
export const ROOMTABS = [['furn', 'Furniture'], ['walls', 'Walls'], ['floor', 'Floor'], ['house', 'House']];
const PIC = { furn: 'f-', walls: 'w-', floor: 'g-', house: 'h-' }, PLAIN = ['wreath', 'cat', 'fern', 'monstera', 'bucket', 'lights'], WORDS = { walls: ' wallpaper', floor: '', house: '' };
const list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];

// a: what main.js lends us. p: what plot.js lends us: {G, home: the floor being decorated, done, question, quiet, coin, opens, open: bring the tray back}.
export function createDecor(a, p) {
  let sel = null, held = null, trying = null; const home = () => p.home(), big = () => home().big;
  // The home as it is drawn: with the wallpaper, floor or colours that are being tried on.
  const shown = () => trying ? Object.assign(Object.create(home()), { [trying.set]: trying.id }) : home();

  /* ---------- the piece in hand ---------- */
  function choose(o) { sel = o; const t = $('pieceTools'), P = o && PIECES[o.id]; t.hidden = !o; if (!o) return; ringFor(a.R(), o, big()); t.setAttribute('aria-label', P.name); $('pTurn').hidden = P.kind === 'wall' || P.back || P.kind === 'top'; $('pTone').hidden = PLAIN.includes(o.id); $('pAway').hidden = !!P.stay; }
  const settled = () => { p.done(); hearts(); };
  function turnIt() {
    const all = home().items, kids = riders(sel, all).map(k => [k, k.x - sel.x, k.z - sel.z]); for (let n = 1; n < 8; n++) { const o = inside({ ...sel, r: ((sel.r || 0) + n) % 8 }, big()); if (!fits(o, all.filter(i => i !== sel), big())) continue; const d = n * EIGHTH; Object.assign(sel, o); for (const [k, x, z] of kids) { k.x = sel.x + x * cos(d) + z * sin(d); k.z = sel.z - x * sin(d) + z * cos(d); } a.snd.tick(); return settled(); }
    a.toast('It needs a little more room to turn.');
  }
  function away() { const o = sel; if (!o || !home().putAway(o)) return; choose(null); a.snd.drop(); a.toast(`${PIECES[o.id].name} put away. It waits in the tray.`); settled(); }
  $('pTurn').innerHTML = icon('<path d="M20 12a8 8 0 1 1-2.500-5.800M20 3v4h-4"/>'); $('pTone').innerHTML = '<i class="pal"></i>'; $('pAway').innerHTML = icon('<path d="M4 8h16v11H4zM3 4.500h18V8H3zM9.500 12h5"/>');
  $('pTurn').onclick = turnIt; $('pAway').onclick = away; $('pTone').onclick = () => { sel.s = ((sel.s || 0) + 1) % TONES.length; a.snd.place(sel.s); settled(); };

  /* ---------- finding and moving ---------- */
  // Where a ray meets a piece: its box, turned as the piece is.
  function meets(ray, o) {
    const z = sizeOf(o, big()), wall = z.kind === 'wall', [x, y, q] = placeOf(o, home().items), t = wall ? 0 : (o.r || 0) * EIGHTH, c = cos(t), s = sin(t), flat = (v, w) => [v * c - w * s, v * s + w * c], [ox, oz] = flat(ray.o[0] - x, ray.o[2] - q), [dx, dz] = flat(ray.d[0], ray.d[2]), O = [ox, ray.o[1] - y, oz], D = [dx, ray.d[1], dz];
    const lo = wall ? [-z.w, -z.h, 0] : [-z.w, 0, -z.d], hi = wall ? [z.w, z.h, .3] : [z.w, z.h, z.d]; let n = -1e9, f = 1e9; for (let i = 0; i < 3; i++) { const u = (lo[i] - O[i]) / D[i], v = (hi[i] - O[i]) / D[i]; n = Math.max(n, Math.min(u, v)); f = Math.min(f, Math.max(u, v)); } return n <= f && f > 0 ? n : null;
  }
  function find(ray) { let best = null, near = 1e9; for (const o of home().items) { if (PIECES[o.id].kind === 'roof') continue; const t = meets(ray, o); if (t != null && t < near) { near = t; best = o; } } return best && { o: best, at: ray.o.map((v, i) => v + ray.d[i] * near) }; }
  const hit = (ray, i, v) => { const t = (v - ray.o[i]) / ray.d[i]; return ray.o.map((q, n) => q + ray.d[n] * t); };
  function grab(ray) { if (trying || p.front()) return false; const f = find(ray); if (!f) return false; const { o, at } = f, wall = PIECES[o.id].kind === 'wall'; held = { o, wall, plane: wall ? at[2] : at[1], off: wall ? [o.x - at[0], o.y - at[1]] : [o.x - at[0], o.z - at[2]], was: { ...o }, ok: true, up: 0, kids: riders(o, home().items).map(k => [k, k.x - o.x, k.z - o.z]), on: false }; return true; }
  function carry(ray) {
    if (!held) return; const { o } = held; if (!held.on) { held.on = true; held.up = held.wall ? 0 : .07; choose(o); a.snd.pick(); document.body.classList.add('placing', 'dragging'); document.body.classList.toggle('stays', !!PIECES[o.id].stay); }
    const q = hit(ray, held.wall ? 2 : 1, held.plane), snap = v => round(v * 20) / 20; Object.assign(o, inside(held.wall ? { ...o, x: snap(q[0] + held.off[0]), y: snap(q[1] + held.off[1]) } : { ...o, x: snap(q[0] + held.off[0]), z: snap(q[2] + held.off[1]) }, big())); for (const [k, x, z] of held.kids) { k.x = o.x + x; k.z = o.z + z; } held.ok = fits(o, home().items, big());
  }
  const back = h => { Object.assign(h.o, h.was); for (const [k, x, z] of h.kids) { k.x = h.o.x + x; k.z = h.o.z + z; } };
  // Let go: here, in the tray, or back where it was.
  function drop(bin, cancel) { const h = held; held = null; document.body.classList.remove('placing', 'dragging', 'binned', 'stays'); if (!h?.on) return false; if (bin && !cancel && !PIECES[h.o.id].stay) { back(h); sel = h.o; away(); return true; } if (cancel || !h.ok) { back(h); a.snd.drop(); if (!cancel) a.toast(PIECES[h.o.id].kind === 'top' ? 'It needs a table to stand on.' : 'There is something in the way there.'); return true; } a.snd.place(2); settled(); return true; }
  function tap(ray) { if (trying || p.front()) { p.quiet(); return; } const f = find(ray); choose(f?.o === sel ? null : f?.o || null); if (f) a.snd.tick(); }

  /* ---------- the tray ---------- */
  function bench(row, tab) {
    const G = p.G(), H = home(); const add = (id, name, level, price, own, n) => { if (level > G.level + 3 && !own) return; const b = document.createElement('button'), lock = level > G.level && !own; b.className = 'card' + (lock ? ' off' : ''); b.dataset.id = id; b.innerHTML = photo(id, name, PIC[tab]) + (lock ? p.opens(level) : n ? seal(n, 'count') : own ? '' : seal(price)); if (tab !== 'furn') b.setAttribute('aria-pressed', H[tab] === id); else if (hung(id)) b.setAttribute('aria-pressed', true); row.append(b); };
    if (tab === 'furn') GOODS.filter(id => PIECES[id].kind !== 'roof' || H.big === ATTIC).sort((x, y) => !!H.spare[y] - !!H.spare[x]).forEach(id => add(id, PIECES[id].name, PIECES[id].level, PIECES[id].price, !!H.spare[id] || !!hung(id), H.spare[id])); else for (const id in SETS[tab]) { const [name, price, level] = SETS[tab][id]; add(id, name.replace(' house', ''), level, price, H.has(tab, id)); }
  }
  const hung = id => PIECES[id].kind === 'roof' && home().items.find(o => o.id === id); // lights hang from the beams: their card puts them up and takes them down
  const tableFirst = id => PIECES[id].kind === 'top' && !home().items.some(o => PIECES[o.id].top);
  function arrived(o) { choose(PIECES[o.id].kind === 'roof' ? null : o); const up = home().big === UP, n = up && home().seats.length; const P = placeOf(o, home().items); a.burst([P[0], P[1] + .6, P[2] + .3], GOLD, 10); a.snd.vase(); settled(); if (up && PIECES[o.id].seats && !a.store.get('told-seat', 0)) { a.store.set('told-seat', 1); a.toast(`Every seat at a table is room for a guest. You can welcome ${n} now.`, 4400); } else if (!a.store.get('told-cosy', 0)) { a.store.set('told-cosy', 1); a.toast(home().big === UP ? 'Cosier already. The cosier your tea room, the bigger the tips.' : home().big === ATTIC ? 'Cosier already. The cosier your wrapping room, the more comes with a thank-you card.' : 'Cosier already. The cosier your shop, the sooner buyers come.', 4400); } }
  function pickCard(tab, id) {
    const G = p.G(), H = home(); if (tab === 'furn') {
      const q = PIECES[id], none = () => a.toast(tableFirst(id) ? 'It needs a tea table or a bookcase to stand on.' : q.kind === 'wall' ? 'The wall is full. Move something first.' : 'The room is full. Move or put something away first.', 3600); if (!H.spare[id] && q.level > G.level) return a.toast(`${q.name} opens at level ${q.level}.`);
      if (hung(id)) { H.putAway(hung(id)); a.snd.drop(); return settled(); } if (!freePlace(id, H.items, H.big)) return none(); if (H.spare[id]) return arrived(H.takeOut(id));
      return p.question(`${q.name} for ${p.coin}${q.price}?`, G.coins >= q.price ? 'Buy it' : `You have ${G.coins}`, () => { const o = G.buyPiece(id, H); p.open(); if (o) arrived(o); }, G.coins < q.price, p.open);
    }
    const [name, price, level] = SETS[tab][id], likes = tab === 'walls' && !(H.big > 1) ? list(WALLS[id][3].map(f => byId[f].name.toLowerCase())) : ''; if (!H.has(tab, id) && level > G.level) return a.toast(`${name} opens at level ${level}.`); choose(null);
    if (H.has(tab, id)) { if (H[tab] === id) return; H[tab] = id; a.snd.place(3); settled(); if (likes) a.toast(`These flowers sell for more here: ${likes}.`, 4200); return; }
    trying = { set: tab, id }; p.question(`${name}${WORDS[tab]} for ${p.coin}${price}?${likes ? `<small>With it, these sell for more: ${likes}.</small>` : ''}`, G.coins >= price ? 'Buy it' : `You have ${G.coins}`, () => { trying = null; if (G.buyLook(tab, id, H)) { H[tab] = id; a.snd.vase(); settled(); } p.open(); }, G.coins < price, () => { trying = null; p.open(); });
  }

  /* ---------- on screen ---------- */
  function hearts() { const n = home().cosy * 5; $('cosy').innerHTML = [0, 1, 2, 3, 4].map(i => `<i style="--p:${round(clamp(n - i) * 100)}%">${HEART}${HEART}</i>`).join(''); $('cosy').setAttribute('aria-label', `Cosiness: ${round(n)} of 5 hearts`); }
  function draw(VP) { // the tools float above the chosen piece
    const t = $('pieceTools'); if (!sel) return; t.hidden = !!held?.on || !!trying || !$('ask').hidden; if (t.hidden) return; $('pTone').firstChild.style.background = ['#ee9aa2', '#9cc4b0', '#a9c48c', '#8db9c8', '#8d86bd'][sel.s || 0];
    const z = sizeOf(sel, big()), P = placeOf(sel, home().items), q = xform(VP, [P[0], P[1] + Math.min(z.h, 2.6) + .1, P[2]]), W = t.offsetWidth / 2 + 12; t.style.translate = `${clamp((q[0] * .5 + .5) * innerWidth, W, innerWidth - W).toFixed(1)}px ${Math.max(100, (.5 - q[1] * .5) * innerHeight - 34).toFixed(1)}px`;
  }
  function key(k) { const d = { arrowleft: [-.1, 0], arrowright: [.1, 0], arrowup: [0, -.1], arrowdown: [0, .1] }[k]; if (!sel) return false; if (k === 'escape') { choose(null); return true; } if (k === 'r' && !$('pTurn').hidden) { turnIt(); return true; } if (k === 'delete' || k === 'backspace') { away(); return true; } if (!d) return false; const w = PIECES[sel.id].kind === 'wall', kids = riders(sel, home().items).map(c => [c, c.x - sel.x, c.z - sel.z]), o = inside(w ? { ...sel, x: sel.x + d[0], y: sel.y - d[1] } : { ...sel, x: sel.x + d[0], z: sel.z + d[1] }, big()); if (fits(o, home().items.filter(i => i !== sel), big())) { Object.assign(sel, o); for (const [c, x, z] of kids) { c.x = sel.x + x; c.z = sel.z + z; } settled(); } return true; }
  const inRoom = (ray, room) => { const q = hit(ray, 2, ROOM.front), y = q[1] - floorOf(room.big); return abs(q[0]) < half(room.big) && y > ROOM.y && y < ROOM.y + headroom(q[0], room.big); };
  return { shown, bench, pickCard, grab, carry, drop, tap, draw, key, hearts, inRoom, over: r => !!find(r), held: () => sel && { o: sel, ok: !held?.on || held.ok, up: held?.on ? held.up : 0 }, enter() { hearts(); choose(null); }, leave() { if (held) drop(false, true); trying = null; choose(null); }  };
}
