// Draws the greeting cards of assets/cards and the menu's paper pieces of assets/ui. Only needed after a change to a card, a flower, a vase or a neighbour.
// In the running game's console: (await import('./src/bake.js')).bake(game.R, game.thumbs).then(...) gives {'cards/name' or 'ui/name': data URL}.
import { critter } from './neighbours.js';
import { Mesh } from './mesh.js';
import { rng } from './math.js';
import { put, upright, byId } from './library.js';
import { LOOKS } from './looks.js';
import { FOLK } from './folk.js';
import { STRIDE } from './renderer.js';
import { SW, SH, coverFlowers, paintCover, paintInside, paintEnvelope, Press } from './cards.js';
import { paper, homely } from './paper.js';
import { GOODS, WALLS, FLOORS, HOUSES } from './decor.js';
import { furniture } from './furniture.js';
import { shell, roof, walls, floor, PAPER, GROUND } from './house.js';
import { paintPapers, tilePx } from './papers.js';
import { SET_TEX } from './sets.js';
import { Stage, lively, prepare, tuft } from './scenes.js';
import { cart, BUCKETS } from './cart.js';
import { COATS } from './market.js';
import { sprig } from './terrace.js';
import { VINES } from './seating.js';

// The stickers for decorating the shop: furniture, wallpapers, floors and houses.
import { onlyPot } from './tea.js';
import { onlyRoll, lights } from './attic.js';
export async function bakeHome(R, room, logo) {
  await prepare(R, room, logo); const c = R.gl.canvas, N = 360, W = [0, 0, 0].map(() => [1, 1, 1]), pics = {}, cards = {}, out = {}; c.width = c.height = N; R.size(N, N);
  const shot = (add, models, tip, turn) => { const st = new Stage(), lo = [9, 9, 9], hi = [-9, -9, -9]; for (const [id, f] of models) { const m = new Mesh(1); f(m, rng(3)); for (let i = 0; i < m.P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], m.P[i]); hi[i % 3] = Math.max(hi[i % 3], m.P[i]); } R.addModel(id, [m.pack()]); st.add(id, upright([0, 0, 0], W, { glow: .35, twist: -turn })); } hi[1] += add(st) || 0;
    const w = Math.max(hi[0], -lo[0]) * Math.cos(turn) + Math.max(hi[2], -lo[2]) * Math.abs(Math.sin(turn)), h = hi[1] - lo[1], cy = (lo[1] + hi[1]) / 2, half = Math.max(w, h / 2 * Math.cos(tip) + hi[2] * Math.sin(tip)) * 1.06, D = half / Math.tan(.2) + hi[2]; R.camera([0, cy + Math.sin(tip) * D, Math.cos(tip) * D], [0, cy, 0], .4, 1);
    R.render({ batches: st.batches(), look: LOOKS.morning, time: 1, alpha: true, clear: [0, 0, 0], focus: [0, cy, 0], shadowR: Math.max(1.6, half * 1.6) }); const k = document.createElement('canvas'); k.width = k.height = N; k.getContext('2d').drawImage(c, 0, 0); return k; };
  const TALLER = { fern: .75, monstera: 1.45, bucket: 1.0, crate: .6, ledge: .1, tea: .15 }; for (const id of GOODS) { if (id === 'lights') { pics['f-lights'] = shot(() => 0, [['t:lights', lights(true)]], .05, 0); continue; } const flat = /picture|wreath|ledge/.test(id), turn = flat || /sofa|cat|gifts/.test(id) ? 0 : -.4; pics['f-' + id] = shot(st => { lively(st, id, [0, 0, 0], turn); return TALLER[id]; }, [['t:' + id, furniture(id, /armchair|sofa|chair/.test(id) ? 1 : 0, true)]], id === 'rug' ? .75 : flat ? .05 : .28, turn); }
  pics['f-teapot'] = shot(() => 0, [['t:pot', onlyPot]], .16, 0); pics['f-paper'] = shot(() => 0, [['t:roll', onlyRoll]], .5, -.35);
  for (const id in HOUSES) pics['h-' + id] = shot(() => 0, [['t:s' + id, shell(id, false)], ['t:r' + id, roof(id, false)], ['t:w' + id, walls({ rose: 'rose', meadow: 'meadow', lemon: 'lemon', moon: 'moon' }[id], false)], ['t:f' + id, floor('honey', false)]], .1, 0);
  for (const id in COATS) pics['c-' + id] = shot(st => { [['daisy', 0], ['tulip', 2], ['daisy', 0], ['rose', 1], ['sunflower', 0], ['rose', 1]].forEach(([f, c], i) => tuft(st.add, f, c, [BUCKETS[i][0], BUCKETS[i][1] + .2, BUCKETS[i][2]], { size: .6, n: 6, h: .75, seed: i * 3 + 2, wide: .33 })); }, [['t:c' + id, cart(id)]], .12, 0);
  for (const id in VINES) pics['v-' + id] = shot(() => 0, [['t:v' + id, sprig(id)]], .05, 0);
  const sheet = document.createElement('canvas'); [sheet.width, sheet.height] = SET_TEX; paintPapers(sheet.getContext('2d')); const card = draw => { const k = document.createElement('canvas'); k.width = k.height = 300; draw(k.getContext('2d')); return k; }, tiles = n => card(x => { const [a, b, w, h] = tilePx(n); for (const i of [0, 1]) for (const j of [0, 1]) x.drawImage(sheet, a, b, w, h, i * 200, j * 200, 200, 200); });
  for (const id in WALLS) cards['w-' + id] = tiles(PAPER[id][0]); for (const id in FLOORS) { const g = GROUND[id]; cards['g-' + id] = Array.isArray(g) ? card(x => { for (let i = 0; i < 5; i++) { x.fillStyle = g[i % 2]; x.fillRect(0, i * 60, 300, 60); x.fillStyle = '#6b3d1f55'; x.fillRect(0, i * 60 + 57, 300, 3); x.fillRect((i * 110 + 60) % 300, i * 60, 3, 60); } }) : tiles(g); }
  const all = homely(pics, cards); for (const n in all) out['ui/' + n + '.webp'] = all[n].toDataURL('image/webp', .9); return out;
}

export async function bake(R, thumbs) {
  await document.fonts.load('600 40px Fraunces'); const c = R.gl.canvas, N = 360, white = [0, 0, 0].map(() => [1, 1, 1]), pics = {}, out = {}; c.width = c.height = N; R.size(N, N);
  const shot = (id, o, cy, half) => { const b = new Float32Array(STRIDE), D = half / Math.tan(.2); put(b, 0, o); R.camera([0, cy + D * .04, D], [0, cy, 0], .4, 1); R.render({ batches: [{ id, data: b, n: 1 }], look: LOOKS.morning, time: 1, alpha: true, clear: [0, 0, 0], focus: [0, cy, 0], shadowR: 1.5 }); const k = document.createElement('canvas'); k.width = k.height = N; k.getContext('2d').drawImage(c, 0, 0); return k; };
  for (const f of FOLK) { const m = new Mesh(1), lo = .34, hi = f.e === 'long' ? 1.86 : f.e === 'deer' ? 1.60 : 1.50; critter(f)(m, rng(3)); R.addModel('face:' + f.id, [m.pack()]); pics[f.id] = shot('face:' + f.id, upright([0, 0, 0], white, { twist: -.12 }), (lo + hi) / 2, (hi - lo) * .52); }
  for (const k of coverFlowers()) {
    const [id, col] = k.split(':'), s = byId[id], tall = /line|green|filler/.test(s.role), cup = id === 'tulip', lean = cup ? .38 : tall ? .15 : 1.5, d = [0, Math.cos(lean), Math.sin(lean)], at = q => d.map(x => x * -q), lo = cup ? -.62 : tall ? -1.6 : -s.r * 1.25, hi = cup ? (s.top || .5) + .06 : tall ? (s.top || .4) + .05 : s.r * 1.25;
    pics[k] = shot(id, { root: at(4), c1: at(2.667), c2: at(1.333), tip: [0, 0, 0], axis: [1, 0, 0], len: 4, pal: (s.pal[+col] || s.pal[0]).lin, seed: 1, twist: .4 }, (lo + hi) / 2, (hi - lo) * .53);
  }
  const pic = k => pics[k], small = (p, n) => { const k = document.createElement('canvas'); k.width = k.height = n; k.getContext('2d').drawImage(p, 0, 0, n, n); return k.toDataURL('image/webp', .9); };
  const keep = (name, plate) => { out['cards/' + name + '.webp'] = plate.col.toDataURL('image/webp', .9); const k = document.createElement('canvas'); k.width = SW; k.height = SH; k.getContext('2d').putImageData(plate.map, 0, 0); out['cards/' + name + '-map.webp'] = k.toDataURL('image/webp', .93); };
  const press = new Press(), lit = document.createElement('canvas'); // envelopes only lie on the table, so their light is printed in
  for (const { id } of FOLK) { const e = paintEnvelope(id, pic); lit.width = e.col.width; lit.height = e.col.height; press.print(e, lit, .1, .1); out['cards/' + id + '-envelope.webp'] = lit.toDataURL('image/webp', .9); }
  for (const { id } of FOLK) { const front = paintCover(id, pic); keep(id, front); keep(id + '-inside', paintInside(id, front, pic)); keep(id + '-thanks', paintCover(id, pic, true)); out['cards/' + id + '-face.webp'] = small(pics[id], 160); }
  const ui = paper(pics, thumbs); for (const n in ui) out['ui/' + n + '.webp'] = ui[n].toDataURL('image/webp', .9); return out;
}
