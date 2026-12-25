// The winter garden's rules: what it costs, the colours of each grand bouquet, and when the next one begins. No drawing and no page access, like grow.js.
import { HUE, LEAVES } from './wrapping.js';
const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;
// size: the flowers of a grand bouquet, most: of one kind, leaves: of all leaves together, hand: how many are added at once, pays: what a full one earns.
// The neighbours bring gift stems, gifts times: the first soon after you began the very first bouquet (first), then every few hours. party: how long they stay after you took the coins.
export const WINTER = { level: 22, price: 8000, size: 60, most: 12, leaves: 14, hand: 3, pays: 2500, gift: 3, gifts: 6, first: 20000, every: [3 * HOUR, 5 * HOUR], party: 3 * MIN };
// The colours of the week: name, and the colour families that suit it, as in wrapping.js. They follow one another.
export const THEMES = { rosy: ['Rosy dawn', 'pwb'], sunny: ['Sunny meadow', 'yow'], moon: ['Moonlight', 'lb'], cherry: ['Cherry jam', 'rp'], frost: ['First frost', 'wb'], sunset: ['Sunset', 'orl'] };
export const themeOf = done => Object.keys(THEMES)[done % Object.keys(THEMES).length];
// What the neighbours leave for the steps after the first full bouquets, a small tree each time.
export const KEEPSAKES = [['camellia', 'camellia'], ['lemon', 'lemon tree'], ['orange', 'orange tree'], ['snow', 'white camellia']];
export const isLeaf = id => LEAVES.includes(id), fits = (theme, id, c) => isLeaf(id) || THEMES[theme][1].includes(HUE[id]?.[c] || '-');
// A new week begins on Monday, but a full bouquet is there to be seen for a day at least.
export const nextWeek = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); return Math.max(d.getTime(), t + DAY); };
