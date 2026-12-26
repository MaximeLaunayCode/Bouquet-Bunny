// The flower cart's rules: what it costs, how fast it sells, and the flower everybody wants today. No drawing and no page access, like grow.js.
const MIN = 60000, DAY = 86400000;
// room: how many stems a bucket holds, wait: how long until the next stem of a bucket is sold, first: the very first sale comes soon.
export const CART = { level: 15, price: 3000, pails: 3, all: 6, more: [600, 1200, 2000], room: 12, wait: [2 * MIN, 5 * MIN], first: 18000, today: 2 };
// Its colours: name, price, level. The first one comes with the cart.
export const COATS = { rose: ['Rose cart', 0, 15], meadow: ['Meadow cart', 250, 15], lemon: ['Lemon cart', 320, 15], moon: ['Moonlight cart', 400, 15] };
// One flower a day sells for double. It follows from the date, so it is the same whenever you look, and never the same two days running.
const WANTED = ['cosmos', 'tulip', 'lavender', 'peony', 'sunflower', 'aster', 'rose', 'anemone', 'daisy', 'hydrangea', 'poppy', 'lily', 'ranunculus', 'delphinium', 'gerbera', 'dahlia', 'forgetmenot', 'protea', 'berries', 'zantedeschia', 'gypsophila', 'cotton', 'wheat', 'lotus', 'bunnytail', 'pampas'];
export const wanted = (now = Date.now()) => WANTED[Math.floor((now - new Date(now).getTimezoneOffset() * MIN) / DAY) % WANTED.length];
