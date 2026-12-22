// Times of day, painted over one garden room. Colours here are display values, multiplied over the scene:
// room: wall and window, table: the wood, light: the bouquet, sat: room saturation, page: colour behind the canvas.
// sky, ground, sunC, out1, out2 and wall only feed reflections in clear glass (linear light).
import { lin, hex } from './math.js';
const L = (h, k = 1) => lin(h).map(v => v * k);
const M = (h, k = 1) => hex(h).map(v => v * k);
export const LOOKS = {
  morning: { name: 'Sunny morning', page: '#f3d3a0', sun: [-.72, .87, .53], room: [1, 1, 1], table: [1, 1, 1], light: [1, 1, 1], sat: 1, sunC: L('#fff0d8', 1.2), sky: L('#fff0d8', .9), ground: L('#d9a468', .7), wall: L('#f3cba8', .9), out1: L('#fff6c4', 1), out2: L('#c8d070', .8), vig: [.98, .95, .92], night: 0, rain: 0 },
  golden: { name: 'Golden hour', page: '#dd9a5e', sun: [-.88, .60, .48], room: M('#ffcf9a', 1.0), table: M('#f6c8a0', 1.0), light: M('#ffe8cc', 1.0), sat: .82, sunC: L('#ffcf98', 1.2), sky: L('#f4c49c', .8), ground: L('#a8683c', .6), wall: L('#dca080', .8), out1: L('#ffd08c', 1), out2: L('#c0923c', .7), vig: [.84, .70, .62], night: 0, rain: 0 },
  rain: { name: 'Rainy day', page: '#a9a79c', sun: [-.55, .95, .5], room: M('#b2bfd0', 1.0), table: M('#c4c0bc', 1.0), light: M('#e2e6ea', 1.0), sat: .38, sunC: L('#dfe8ee', .8), sky: L('#c4d0d8', .8), ground: L('#857a6c', .6), wall: L('#b4b0a8', .7), out1: L('#cfdbe0', .8), out2: L('#8aa08c', .6), vig: [.78, .80, .84], night: 0, rain: 1 },
  night: { name: 'Evening', page: '#4d3a48', sun: [-.60, .85, .6], room: M('#5a64a4', .88), table: M('#8c6470', .92), light: M('#d8bccb', .92), sat: .5, sunC: L('#ffcf9d', .7), sky: L('#7a78a4', .4), ground: L('#7a4a3a', .4), wall: L('#5a4c68', .5), out1: L('#56649c', .5), out2: L('#2c3f66', .4), vig: [.62, .56, .66], night: 1, rain: 0 },
};
export function blend(a, b, t) { const o = {}; for (const k in b) o[k] = Array.isArray(b[k]) ? b[k].map((v, i) => a[k][i] + (v - a[k][i]) * t) : typeof b[k] === 'number' ? a[k] + (b[k] - a[k]) * t : b[k]; return o; }
