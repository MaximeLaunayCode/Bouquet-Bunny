// Times of day. All colours are linear light. frame: window paint; out1-3: haze, foliage and flowers in the garden; page: page colour behind the canvas.
import { lin } from './math.js';
const L = (h, k = 1) => lin(h).map(v => v * k);
export const LOOKS = {
  morning: { name: 'Sunny morning', page: '#f0d9a6', sun: [-.62, .74, .52], sunC: L('#fff0d8', 1.28), sky: L('#efe4d8', .86), ground: L('#b59a80', .58), wall: L('#efcdb8', .86), wall2: L('#dcb29c', .80), frame: L('#f3dcb4', .86), out1: L('#fff6cc', 1.02), out2: L('#bdb850', .74), out3: L('#eeb0a8', .85), table: L('#d9b68c', .90), vig: [.86, .78, .70], exp: 1.0, night: 0, rain: 0 },
  golden: { name: 'Golden hour', page: '#c98a58', sun: [-.82, .5, .42], sunC: L('#ffd9ae', 1.36), sky: L('#dcb8a6', .74), ground: L('#9a6444', .55), wall: L('#cf9f8a', .74), wall2: L('#a2705f', .64), frame: L('#e2b790', .72), out1: L('#ffd9a0', 1.05), out2: L('#a07a38', .58), out3: L('#dd8468', .75), table: L('#ba9470', .85), vig: [.72, .56, .50], exp: 1.0, night: 0, rain: 0 },
  rain: { name: 'Rainy day', page: '#7f909c', sun: [-.5, .85, .5], sunC: L('#d8e2ea', .82), sky: L('#b4c2ce', .92), ground: L('#6c675f', .6), wall: L('#a3a5a4', .70), wall2: L('#7c8289', .62), frame: L('#c2c6c4', .66), out1: L('#c6d3da', .80), out2: L('#718b78', .60), out3: L('#a5aebf', .65), table: L('#a08468', .85), vig: [.62, .67, .74], exp: 1.05, night: 0, rain: 1 },
  night: { name: 'Evening', page: '#2a2b4a', sun: [-.55, .78, .6], sunC: L('#ffcf9d', .86), sky: L('#7a78a4', .50), ground: L('#7a4a3a', .45), wall: L('#5a4c68', .52), wall2: L('#382f50', .50), frame: L('#6e5c6e', .46), out1: L('#56649c', .46), out2: L('#1e3150', .42), out3: L('#5c4a86', .42), table: L('#8a664c', .75), vig: [.48, .43, .56], exp: 1.12, night: 1, rain: 0 },
};
export function blend(a, b, t) { const o = {}; for (const k in b) o[k] = Array.isArray(b[k]) ? b[k].map((v, i) => a[k][i] + (v - a[k][i]) * t) : typeof b[k] === 'number' ? a[k] + (b[k] - a[k]) * t : b[k]; return o; }
