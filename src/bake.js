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
import { paper } from './paper.js';

export async function bake(R, thumbs) {
  await document.fonts.load('600 40px Fraunces'); const c = R.gl.canvas, N = 360, white = [0, 0, 0].map(() => [1, 1, 1]), pics = {}, out = {}; c.width = c.height = N; R.size(N, N);
  const shot = (id, o, cy, half) => { const b = new Float32Array(STRIDE), D = half / Math.tan(.2); put(b, 0, o); R.camera([0, cy + D * .04, D], [0, cy, 0], .4, 1); R.render({ batches: [{ id, data: b, n: 1 }], look: LOOKS.morning, time: 1, alpha: true, clear: [0, 0, 0], focus: [0, cy, 0], shadowR: 1.5 }); const k = document.createElement('canvas'); k.width = k.height = N; k.getContext('2d').drawImage(c, 0, 0); return k; };
  for (const f of FOLK) { const m = new Mesh(1), lo = .34, hi = f.e === 'long' ? 1.86 : 1.50; critter(f)(m, rng(3)); R.addModel('face:' + f.id, [m.pack()]); pics[f.id] = shot('face:' + f.id, upright([0, 0, 0], white, { twist: -.12 }), (lo + hi) / 2, (hi - lo) * .52); }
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
