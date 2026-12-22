// Times of day. All colours are linear light.
import { lin } from './math.js';
const L = (h, k = 1) => lin(h).map(v => v * k);
export const LOOKS = {
  morning: { name: 'Morning', sun: [-.62, .74, .52], sunC: L('#fff3e4', 1.25), sky: L('#c6d6dc', .85), ground: L('#8a7a66', .55), wall: L('#8fb0a2', .92), wall2: L('#5f8478', .72), table: L('#c4a482', .95), vig: [.62, .70, .70], exp: 1.0, night: 0, rain: 0 },
  golden: { name: 'Golden hour', sun: [-.82, .5, .42], sunC: L('#ffd0a0', 1.4), sky: L('#c9a7a8', .72), ground: L('#8a5a44', .55), wall: L('#c9a08e', .85), wall2: L('#8f655f', .66), table: L('#a89884', .88), vig: [.66, .52, .52], exp: 1.0, night: 0, rain: 0 },
  rain: { name: 'Rainy day', sun: [-.5, .85, .5], sunC: L('#cfe0ee', .82), sky: L('#aebfd0', .95), ground: L('#5f6670', .6), wall: L('#7f93a6', .72), wall2: L('#4d6076', .6), table: L('#80685a', .85), vig: [.55, .62, .74], exp: 1.08, night: 0, rain: 1 },
  night: { name: 'Evening', sun: [-.55, .78, .6], sunC: L('#ffcf9d', .86), sky: L('#6d76b0', .52), ground: L('#7a4a3a', .42), wall: L('#3c4478', .62), wall2: L('#20244c', .55), table: L('#7a6256', .75), vig: [.42, .40, .58], exp: 1.12, night: 1, rain: 0 },
};
export function blend(a, b, t) { const o = {}; for (const k in b) o[k] = Array.isArray(b[k]) ? b[k].map((v, i) => a[k][i] + (v - a[k][i]) * t) : typeof b[k] === 'number' ? a[k] + (b[k] - a[k]) * t : b[k]; return o; }
