// The rules of the garden: seeds, growing, requests, coins and levels. No drawing and no page access here,
// so the whole economy can be played by a script. Times are in milliseconds, taken from the clock,
// which is why plants keep growing while the game is closed. Nothing ever wilts.
const MIN = 60000;
// species, level that unlocks it, minutes to bloom
const LIST = [['daisy', 1, .5], ['eucalyptus', 1, 1], ['tulip', 1, 1.5], ['lavender', 2, 3], ['gypsophila', 2, 4], ['ranunculus', 3, 6], ['fern', 3, 5], ['cosmos', 4, 9], ['aster', 4, 12], ['rose', 5, 20], ['olive', 5, 12], ['sunflower', 6, 30], ['forgetmenot', 6, 18], ['poppy', 7, 28], ['gerbera', 7, 36], ['ruscus', 7, 20], ['peony', 8, 60], ['berries', 8, 45], ['anemone', 9, 75], ['willow', 9, 40], ['lily', 10, 90], ['delphinium', 10, 100], ['dahlia', 11, 120], ['wheat', 11, 60], ['hydrangea', 12, 180], ['bunnytail', 12, 90], ['pampas', 13, 150], ['zantedeschia', 13, 240], ['cotton', 14, 200], ['protea', 14, 300], ['monstera', 15, 240], ['lotus', 15, 300], ['blossom', 16, 420], ['orchid', 17, 480]];
import { FOLK, folkById } from './folk.js';
import { Home, PIECES, SETS, TASTE, HURRY, freePlace, drawnUp } from './decor.js';
import { WRAP, PAPERS, suits } from './wrapping.js';
import { CART, COATS, wanted } from './market.js';
import { TERRACE, VINES, guestList } from './seating.js';
import { WINTER, KEEPSAKES, themeOf, fits, isLeaf, nextWeek } from './weekly.js';
export const SEEDS = LIST.map(([id, level, min]) => { const value = Math.round(2 + 1.3 * Math.sqrt(min)); return { id, level, time: min * MIN, value, cost: id === 'daisy' ? 0 : value }; });
export const seedOf = Object.fromEntries(SEEDS.map(s => [s.id, s]));

// Everything a shop could one day sell is a number in this block. All of it is earned by playing.
// Three kinds of places to grow, numbered one after the other. free: yours from the start, price: what each further one costs, time: how long a plant takes there.
// level: the soil bins and the potting corner are closed until then. The first bin or basket opens its corner.
export const KINDS = {
  pot: { from: 0, n: 9, open: 'open', free: 3, price: [40, 110, 260, 500, 900, 1500], time: 1, yield: () => 3 },
  bed: { from: 9, n: 4, open: 'beds', free: 0, level: 5, price: [150, 220, 500, 1000], time: 2, yield: i => i < 11 ? 9 : 12 },
  basket: { from: 13, n: 3, open: 'hung', free: 0, level: 9, price: [300, 400, 800], time: .6, yield: () => 3 },
};
export const PLOTS = 16, kindOf = i => i < 9 ? 'pot' : i < 13 ? 'bed' : 'basket', yieldOf = i => KINDS[kindOf(i)].yield(i), timeOf = (s, i) => s.time * KINDS[kindOf(i)].time, costOf = (s, i) => Math.round(s.cost * yieldOf(i) / 3);
export const WATER = .3, BEAMS = 2, BEAMS_PER_LEVEL = 1;
// The shop: display places, what the next ones cost, and how long a bouquet waits for its buyer.
// The fifth place comes with the bigger shop, which opens at a level.
export const SPOTS = 7, FREE_SPOTS = 2, SPOT_PRICE = [60, 150, 320, 600, 900], SMALL = 4, WIDER = 4, LEAST = 3, FIRST_SALE = 25000;
export const COLOUR_EVERY = 3;                                   // harvests of a kind that reveal its next colour
const VASE_ORDER = ['flute', 'celadon', 'clay', 'blush', 'sky', 'cylinder', 'moon', 'porcelain', 'lilac', 'pitcher', 'fluted', 'stoneware', 'hobnail', 'demijohn', 'delft', 'basket', 'terracotta'];
const EXTRA_ORDER = ['butterfly', 'heart', 'star', 'candle', 'pearl', 'teacup', 'glowtwig', 'toadstool', 'feather', 'pebbles'];
const GONE = { bunny: 60 };                                      // extras no longer in the game, and the coins given back for them
const vaseLevel = id => Math.max(1, VASE_ORDER.indexOf(id) - 1), extraLevel = id => 2 + EXTRA_ORDER.indexOf(id);
// Vases and decorations open with a level and are then bought once, with coins. The first three vases are a gift.
export const goodsLevel = id => VASE_ORDER.includes(id) ? vaseLevel(id) : extraLevel(id), goodsPrice = id => VASE_ORDER.indexOf(id) >= 3 ? Math.round(5 * goodsLevel(id) ** 1.3) * 5 : VASE_ORDER.includes(id) ? 0 : 15 * goodsLevel(id);
export const need = level => Math.round(14 + 12 * level ** 1.75);  // experience from this level to the next

// Letters. How many requests can wait at once, how long the post takes, and how many bouquets make a friend.
// Six neighbours live here from the start. The others move in at a level (see folk.js) and write a letter first. SETTLE: the least time between two of them, when a garden is already past their levels.
export const SETTLE = 10 * MIN, HELLO = 20000;
export const OPEN = level => level < 6 ? 3 : 4, POST = [60000, 240000], HEARTS = [1, 3, 6, 10, 15], TIP = .15;

// The tea room upstairs. Whoever buys a bouquet stays for tea if a seat is free, waits as long as it takes for a pot, and leaves a tip.
// Three stems of one flower make a pot. Every neighbour has a favourite: it doubles the tip and counts half as much as a bouquet towards friendship.
export const TEA = { level: 8, price: 900, stems: 3, cups: 6, drink: [2 * MIN, 5 * MIN], first: 25000, stairs: 12500, cosy: .5, cake: .25, friend: .5 };
export const TEAS = { daisy: ['Daisy tea', 'lou'], eucalyptus: ['Eucalyptus tea', 'bao'], lavender: ['Lavender tea', 'ines'], rose: ['Rose tea', 'nora'], sunflower: ['Sunflower tea', 'mina'], peony: ['Peony tea', 'papaya'], berries: ['Berry tea', 'theo'], lotus: ['Lotus tea', 'gus'], blossom: ['Cherry blossom tea', 'colette'] };
export const tipOf = id => 3 + seedOf[id].value * .8;

export class Garden {
  constructor(data, rnd = Math.random) {
    this.rnd = rnd; const d = data || {};
    Object.assign(this, { coins: 10, xp: 0, level: 1, open: KINDS.pot.free, beds: KINDS.bed.free, hung: KINDS.basket.free, beams: BEAMS, have: {}, picked: {}, pots: [], letters: [], friends: {}, next: 1, given: 0, own: [], b: null, look: 'morning', pin: 0, shop: [], places: FREE_SPOTS, sold: 0, home: null, tea: { pot: null, guests: [] }, wrap: null, gifts: {}, cart: null, terrace: null, winter: null, folk: [], moved: 0 }, d); this.folk = this.folk.filter(id => folkById[id]?.level); this.home = new Home(this.home, this.places > SMALL); this.shop = Array.from({ length: SPOTS }, (_, i) => this.shop[i] || null); this.shop.forEach((s, i) => { if (s && !folkById[s.who]) s.who = FOLK[i % 6].id; });
    this.pots = Array.from({ length: PLOTS }, (_, i) => { const p = this.pots[i]; return p && seedOf[p.id] ? p : null; });
    for (const id in GONE) { if (this.own.includes(id)) { this.own = this.own.filter(o => o !== id); this.coins += GONE[id]; } for (const l of this.letters) if (l.gift === id) l.gift = null; }
    if (!this.home.attic?.papers.includes(this.wrap)) this.wrap = null; delete this.orders; this.letters = this.letters.filter(l => folkById[l.who] && (l.want || []).every(w => !w.id || seedOf[w.id])); if (!this.letter(this.pin)) this.pin = 0; const now = Date.now();
    if (!this.letters.length && !this.given) { this.send({ kind: 'ask', who: 'nora', text: folkById.nora.asks[0], want: [{ id: 'daisy', k: 3 }], base: 6, pay: 14, at: now }); this.restock(now, [25000, 80000]); } this.restock(now); this.tea.guests = this.tea.guests.filter(g => folkById[g.who]); if (this.tea.pot && !TEAS[this.tea.pot.id]) this.tea.pot = null; this.seat(); this.host(now);
    if (this.cart) { const c = this.cart = { look: 'rose', own: [], pails: CART.pails, sold: 0, ...this.cart }; if (!COATS[c.look]) c.look = 'rose'; c.buckets = Array.from({ length: CART.all }, (_, i) => { const b = c.buckets?.[i]; return b && seedOf[b.id] ? b : null; }); this.vend(now); }
    if (this.terrace) { const t = this.terrace = { look: 'wisteria', own: [], tables: TERRACE.tables, served: 0, ...this.terrace }; if (!VINES[t.look]) t.look = 'wisteria'; t.set = Array.from({ length: TERRACE.all }, (_, i) => t.set?.[i] || null); t.till = Array.from({ length: TERRACE.all }, (_, i) => t.till?.[i] || 0); this.tend(now); }
    if (this.winter) { const w = this.winter = { done: 0, full: 0, paid: 0, given: 0, next: 0, gift: null, ...this.winter }; w.stems = (w.stems || []).filter(k => seedOf[k.split(':')[0]]).slice(0, WINTER.size); if (w.gift && !seedOf[w.gift.id]) w.gift = null; if (w.stems.length < WINTER.size) w.full = w.paid = 0; this.bloom(now); }
  }
  save() { const { rnd, aside, ...d } = this; return d; }

  /* pots, beds and baskets */
  usable(i) { const k = KINDS[kindOf(i)]; return i >= 0 && i < PLOTS && i - k.from < this[k.open]; }
  forSale(i) { const k = KINDS[kindOf(i)]; return i - k.from === this[k.open]; } // the next one of its kind
  closed(i) { const k = KINDS[kindOf(i)]; return this[k.open] ? 0 : k.level; } // the level that opens this corner, 0 once it is open
  plotPrice(i) { const k = KINDS[kindOf(i)]; return k.price[i - k.from - k.free]; }
  buyPlot(i) { if (!this.forSale(i) || this.closed(i) > this.level || this.coins < this.plotPrice(i)) return false; this.coins -= this.plotPrice(i); this[KINDS[kindOf(i)].open]++; return true; }
  emptyOf(kind) { const { from, n } = KINDS[kind]; for (let i = from; i < from + n; i++) if (this.usable(i) && !this.pots[i]) return i; return -1; }
  growth(i, now = Date.now()) { const p = this.pots[i]; return p ? Math.min(1, Math.max(0, 1 - (p.end - now) / p.time)) : 0; }
  left(i, now = Date.now()) { const p = this.pots[i]; return p ? Math.max(0, p.end - now) : 0; }
  ready(i, now) { return !!this.pots[i] && this.left(i, now) <= 0; }
  readyCount(now) { return this.pots.filter((p, i) => this.ready(i, now)).length; }
  plant(id, col = 0, i = this.emptyOf('pot'), now = Date.now()) {
    const s = seedOf[id]; if (!s || s.level > this.level) return { no: 'locked' }; if (!this.usable(i) || this.pots[i]) return { no: 'full' }; const cost = costOf(s, i), time = timeOf(s, i); if (this.coins < cost) return { no: 'coins' };
    this.coins -= cost; this.pots[i] = { id, col: col < this.colours(id) ? col : 0, time, end: now + time, wet: false }; return { i };
  }
  water(i, now = Date.now()) { const p = this.pots[i]; if (!p || p.wet || this.ready(i, now)) return false; p.wet = true; p.end -= (p.end - now) * WATER; return true; }
  shine(i, now = Date.now()) { const p = this.pots[i]; if (!p || !this.beams || this.ready(i, now)) return false; this.beams--; p.end = now; return true; }
  harvest(i, now = Date.now()) {
    if (!this.ready(i, now)) return null; const p = this.pots[i], s = seedOf[p.id], n = yieldOf(i), k = p.id + ':' + p.col, before = this.colours(p.id); this.pots[i] = null; this.have[k] = (this.have[k] || 0) + n; this.picked[p.id] = (this.picked[p.id] || 0) + 1;
    return { id: p.id, col: p.col, n, colour: this.colours(p.id) > before, levels: this.learn(Math.ceil(s.value * n / 3)) };
  }
  colours(id) { return 1 + Math.floor((this.picked[id] || 0) / COLOUR_EVERY); }

  owns(id) { return !goodsPrice(id) || this.own.includes(id); }
  buy(id) { const c = goodsPrice(id); if (this.owns(id) || goodsLevel(id) > this.level || this.coins < c) return false; this.coins -= c; this.own.push(id); return true; }

  /* bouquets. items: [{id, c}] as saved by the bouquet; decorations cost nothing and are not counted */
  stock(id, col, items) { return (this.have[id + ':' + col] || 0) - items.filter(i => i.id === id && i.c === col).length; }
  stems(items) { return items.filter(i => seedOf[i.id]); }
  worth(items) { return this.stems(items).reduce((s, i) => s + seedOf[i.id].value, 0); }
  check(o, items, ribbon) { const st = this.stems(items); return o.want.map(w => { const n = w.id ? st.filter(i => i.id === w.id).length : w.kinds ? new Set(st.map(i => i.id)).size : w.ribbon ? +!!ribbon : st.length, k = w.k || w.kinds || w.n || 1; return { n: Math.min(n, k), k, ok: n >= k }; }); }
  pays(o, items) { return o.pay + Math.round(Math.max(0, this.worth(items) - o.base || 0) * .8); } // extra stems are thanked too
  give(id, items, ribbon, now = Date.now()) {
    const o = this.letter(id); if (!o || o.kind !== 'ask' || !this.check(o, items, ribbon).every(c => c.ok)) return null; const pay = this.pays(o, items), before = this.hearts(o.who); this.spend(items); this.letters = this.letters.filter(l => l !== o); this.given++; this.friends[o.who] = (this.friends[o.who] || 0) + 1; this.coins += pay; this.pin = 0;
    this.wrap = null; this.sendThanks(o.who, folkById[o.who].thanks, pay * TIP, before, now); const levels = this.learn(pay); this.restock(now); return { who: o.who, pay, levels };
  }
  // A thank-you card follows by post, with a few coins. A new heart brings a sunbeam, the third and the fifth a present. before: how many hearts there were.
  sendThanks(who, l, coins, before, now) {
    const h = this.hearts(who), up = h > before, gift = up && (h === 3 || h === 5) ? [...VASE_ORDER, ...EXTRA_ORDER].filter(g => !this.owns(g)).sort((a, b) => goodsPrice(a) - goodsPrice(b))[0] : null; this.send({ kind: 'thanks', who, text: l[this.next % l.length], coins: Math.max(3, Math.round(coins)), beam: up ? 1 : 0, gift, at: now + 15000 + this.rnd() * 45000 });
  }
  /* the shop: a displayed bouquet finds a buyer after a while, also while the game is closed. Its coins wait on the shelf. */
  // wrap: the paper around it, if there is one.
  price(items, wrap = null) { const w = this.worth(items), kinds = new Set(this.stems(items).map(i => i.id)).size; return w ? Math.round((Math.round(w * (1.2 + .04 * Math.min(6, kinds - 1)) * (1 + TASTE * this.flattered(items))) + 2) * (wrap ? 1 + WRAP.more + (suits(wrap, this.stems(items)) ? WRAP.suit : 0) : 1)) : 0; }
  flattered(items) { const l = this.stems(items); return l.length ? l.filter(i => this.home.likes(i.id)).length / l.length : 0; } // the share of its flowers that suit the wallpaper
  display(k, b, now = Date.now()) {
    if (k < 0 || k >= this.places || this.shop[k] || this.stems(b.items).length < LEAST) return null; if (this.wrap) b = { ...b, wrap: this.wrap }; const price = this.price(b.items, b.wrap), wait = this.sold || this.shop.some(Boolean) ? Math.min(25, 1.5 + price * .09) * (.7 + this.rnd() * .6) * (1 - HURRY * this.home.cosy) * MIN : FIRST_SALE, busy = this.shop.map(s => s?.who), people = this.people().map(f => f.id), free = people.filter(w => !busy.includes(w)), calm = free.filter(w => !this.tea.guests.some(g => g.who === w) && !this.sitting(now).some(g => g.who === w)), l = calm.length ? calm : free.length ? free : people; // with seven bouquets out, somebody buys two
    this.wrap = null; this.spend(b.items); return this.shop[k] = { b, price, at: now, end: now + wait, who: l[Math.floor(this.rnd() * l.length)] };
  }
  bought(k, now = Date.now()) { return !!this.shop[k] && this.shop[k].end <= now; }
  boughtCount(now) { return this.shop.filter((s, k) => this.bought(k, now)).length; }
  collect(k, now) { this.host(now); if (!this.bought(k, now)) return null; const s = this.shop[k]; this.shop[k] = null; this.sold++; this.coins += s.price; return { ...s, levels: this.learn(Math.ceil(s.price / 3)) }; }
  takeBack(k, now) { const s = this.shop[k]; if (!s || this.bought(k, now)) return null; this.shop[k] = null; for (const i of this.stems(s.b.items)) this.have[i.id + ':' + i.c] = (this.have[i.id + ':' + i.c] || 0) + 1; return s; }
  spotPrice() { return this.places < SPOTS ? SPOT_PRICE[this.places - FREE_SPOTS] : null; }
  widens() { return this.places >= SMALL && !this.home.big; } // the small shelves are all in use: the next place needs a bigger shop
  buySpot() { const c = this.spotPrice(); if (c == null || this.coins < c || (this.widens() && this.level < WIDER)) return false; if (this.widens()) this.aside = this.home.widen(); this.coins -= c; this.places++; return true; }
  // Furniture is bought piece by piece, wallpapers, floors and house colours once. Returns the piece in its new place.
  buyPiece(id, home = this.home) { const p = PIECES[id]; if (!p || p.stay || p.level > this.level || this.coins < p.price) return null; const o = drawnUp(id, home.items, home.big) || freePlace(id, home.items, home.big); if (!o) return null; this.coins -= p.price; return home.add(o); }
  buyLook(set, id, home = this.home) { const [, price, level] = SETS[set][id]; if (home.has(set, id) || level > this.level || this.coins < price) return false; this.coins -= price; home.own.push(set + ':' + id); return true; }
  /* the tea room. A guest: {who, at, end: when the cup is empty, 0 while waiting for tea, tip, tea, fan}. Guests sit in the order of the seats, and their tips wait there. */
  upstairs() { return !!this.home.up; }
  openTea(now = Date.now()) {
    if (this.upstairs() || !this.home.big || this.level < TEA.level || this.coins < TEA.price) return false; this.coins -= TEA.price; this.home.build();
    this.shop.forEach((s, k) => { if (this.bought(k, now)) s.tea = true; }); this.tea.guests.push({ who: 'lou', at: now, end: 0, seat: 0, first: true }); return true; // Lou is the first guest
  }
  // Everything that happened up to now: buyers who came up, and those who got their tea.
  host(now = Date.now()) {
    if (!this.upstairs()) return; const seats = this.home.up.seats.length, sales = this.shop.filter((s, k) => this.bought(k, now) && !s.tea).sort((a, b) => a.end - b.end), { guests } = this.tea;
    for (const s of sales) { s.tea = true; const seat = [...Array(seats).keys()].find(i => !guests.some(g => g.seat === i)); if (seat == null || guests.some(g => g.who === s.who)) continue; const g = { who: s.who, at: s.end + TEA.stairs, end: 0, seat }; guests.push(g); this.pour(g, g.at); }
  }
  pour(g, now) { // tea that was ready is poured on arrival
    const { pot } = this.tea; if (g.end || !pot) return false; const fan = TEAS[pot.id][1] === g.who, room = this.home.up, cake = room.seats[g.seat]?.cake;
    Object.assign(g, { tea: pot.id, fan, tip: Math.round(tipOf(pot.id) * (fan ? 2 : 1) * (1 + TEA.cosy * room.cosy + (cake ? TEA.cake : 0))), end: Math.max(g.at, now) + (g.first ? TEA.first : TEA.drink[0] + this.rnd() * (TEA.drink[1] - TEA.drink[0])) }); if (!--pot.cups) this.tea.pot = null; return true;
  }
  free(id, items = []) { return Object.keys(this.have).filter(k => k.split(':')[0] === id).reduce((n, k) => n + Math.max(0, this.stock(id, +k.split(':')[1], items)), 0); } // how many stems of a flower are free, in any colour. items: the bouquet being made
  brew(id, items = [], now = Date.now()) {
    if (!this.upstairs() || !TEAS[id] || this.free(id, items) < TEA.stems) return false; this.host(now);
    for (let n = 0; n < TEA.stems; n++) { const k = Object.keys(this.have).filter(k => k.split(':')[0] === id).sort((a, b) => this.stock(id, +b.split(':')[1], items) - this.stock(id, +a.split(':')[1], items))[0]; if (!--this.have[k]) delete this.have[k]; }
    this.tea.pot = { id, cups: TEA.cups }; for (const g of [...this.tea.guests].sort((a, b) => a.at - b.at)) this.pour(g, now); return true;
  }
  thirsty() { return this.tea.guests.filter(g => !g.end).length; }
  tipped(g, now = Date.now()) { return !!g.end && g.end <= now; }
  tipCount(now) { return this.tea.guests.filter(g => this.tipped(g, now)).length; }
  takeTip(g, now) { if (!this.tea.guests.includes(g) || !this.tipped(g, now)) return null; this.tea.guests.splice(this.tea.guests.indexOf(g), 1); return this.thankful(g); }
  thankful(g) { const before = this.hearts(g.who); this.coins += g.tip; if (g.fan) this.friends[g.who] = (this.friends[g.who] || 0) + TEA.friend; const heart = this.hearts(g.who) > before; if (heart) this.beams++; return { ...g, heart, levels: this.learn(Math.ceil(g.tip / 3)) }; }
  // The furniture moved: guests take the seats that are there. Whoever has none left goes home, and pays for the tea they had.
  seat() { if (!this.upstairs()) return; const n = this.home.up.seats.length, l = this.tea.guests; for (const g of [...l].filter(g => !(g.seat < n))) { const i = [...Array(n).keys()].find(i => !l.some(o => o.seat === i)); if (i != null) g.seat = i; else { l.splice(l.indexOf(g), 1); if (g.end) this.thankful(g); } } }
  /* the wrapping room. A paper is bought once and wraps any number of bouquets. wrap: the paper around the bouquet that is being made. */
  openAttic() { if (!this.upstairs() || this.home.attic || this.level < WRAP.level || this.coins < WRAP.price) return false; this.coins -= WRAP.price; this.home.raise(); return true; }
  buyPaper(id) { const p = PAPERS[id], room = this.home.attic; if (!room || room.papers.includes(id) || p.level > this.level || this.coins < p.price) return false; this.coins -= p.price; room.papers.push(id); return true; }
  wrapIn(id, items) { if (id && (!this.home.attic?.papers.includes(id) || this.stems(items).length < LEAST)) return false; this.wrap = id; return true; }
  // A wrapped bouquet as a present: friendship and a card instead of its price. resting: how long somebody still enjoys the last one.
  resting(who, now = Date.now()) { return Math.max(0, (this.gifts[who] || 0) + WRAP.rest - now); }
  present(who, items, now = Date.now()) {
    if (!this.wrap || !folkById[who] || this.resting(who, now) || this.stems(items).length < LEAST) return null; const worth = this.price(items, this.wrap), before = this.hearts(who); this.spend(items); this.wrap = null; this.gifts[who] = now; this.friends[who] = (this.friends[who] || 0) + 1;
    this.sendThanks(who, folkById[who].joy, worth * TIP * (1 + this.home.attic.cosy), before, now); return { who, heart: this.hearts(who) > before, levels: this.learn(Math.ceil(worth / 3)) };
  }
  /* the flower cart. A bucket: {id, c: its colour, n: stems left, coins: what they brought so far, next: when the next one is sold}. It sells one by one, also while the game is closed. */
  openCart() { if (this.cart || !this.home.big || this.level < CART.level || this.coins < CART.price) return false; this.coins -= CART.price; this.cart = { look: 'rose', own: [], pails: CART.pails, sold: 0, buckets: Array(CART.all).fill(null) }; return true; }
  pailPrice() { return this.cart && this.cart.pails < CART.all ? CART.more[this.cart.pails - CART.pails] : null; }
  buyPail() { const c = this.pailPrice(); if (c == null || this.coins < c) return false; this.coins -= c; this.cart.pails++; return true; }
  hasCoat(id) { return !COATS[id][1] || this.cart.own.includes(id); }
  buyCoat(id) { const [, price, level] = COATS[id]; if (this.hasCoat(id) || level > this.level || this.coins < price) return false; this.coins -= price; this.cart.own.push(id); return true; }
  each(id, now) { return seedOf[id].value * (wanted(now) === id ? CART.today : 1); } // what one stem brings
  // The first bucket without flowers. Coins may still wait in it.
  emptyPail() { return this.cart.buckets.findIndex((b, i) => !b?.n && i < this.cart.pails); }
  // Put stems in a bucket: all that are free, up to the brim. items: the bouquet being made. Returns how many went in.
  fill(i, id, c, items = [], now = Date.now()) {
    const l = this.cart?.buckets, b = l?.[i]; if (!l || i < 0 || i >= this.cart.pails || (b?.n && (b.id !== id || b.c !== c))) return 0; const k = id + ':' + c, n = Math.min(CART.room - (b?.n || 0), this.stock(id, c, items)); if (n <= 0) return 0;
    if (!(this.have[k] -= n)) delete this.have[k]; if (b?.n) b.n += n; else l[i] = { id, c, n, coins: b?.coins || 0, next: now + (this.cart.sold || l.some(b => b?.n) ? this.pause() : CART.first) }; return n;
  }
  pause() { return CART.wait[0] + this.rnd() * (CART.wait[1] - CART.wait[0]); }
  empty(i, now) { this.vend(now); const b = this.cart.buckets[i]; if (!b?.n) return 0; const { n } = b, k = b.id + ':' + b.c; this.have[k] = (this.have[k] || 0) + n; b.n = 0; if (!b.coins) this.cart.buckets[i] = null; return n; }
  // Everything that was sold up to now. Returns the buckets that sold something.
  vend(now = Date.now()) { const out = []; this.cart?.buckets.forEach((b, i) => { while (b?.n && b.next <= now) { b.n--; b.coins += this.each(b.id, b.next); this.cart.sold++; b.next += this.pause(); if (!out.includes(i)) out.push(i); } }); return out; }
  till() { return this.cart ? this.cart.buckets.reduce((s, b) => s + (b?.coins || 0), 0) : 0; }
  soldOut() { return !!this.cart && this.till() > 0 && !this.cart.buckets.some(b => b?.n); } // nothing is left to sell, and coins are waiting
  cash(now) { this.vend(now); const got = this.till(); if (!got) return null; this.cart.buckets.forEach((b, i) => { if (!b) return; b.coins = 0; if (!b.n) this.cart.buckets[i] = null; }); this.coins += got; return { got, levels: this.learn(Math.ceil(got / 3)) }; }
  /* the tea terrace. A bouquet on a table: {b, guests}, see guestList() in seating.js. A guest also has who: chosen when they are first seen, came: when they walked in, paid. till: the tips that wait on each table. */
  openTerrace() { if (this.terrace || !this.home.big || this.level < TERRACE.level || this.coins < TERRACE.price) return false; this.coins -= TERRACE.price; this.terrace = { look: 'wisteria', own: [], tables: TERRACE.tables, served: 0, set: Array(TERRACE.all).fill(null), till: Array(TERRACE.all).fill(0) }; return true; }
  tablePrice() { return this.terrace && this.terrace.tables < TERRACE.all ? TERRACE.more : null; }
  buyTable() { const c = this.tablePrice(); if (c == null || this.coins < c) return false; this.coins -= c; this.terrace.tables++; return true; }
  hasVine(id) { return !VINES[id][1] || this.terrace.own.includes(id); }
  buyVine(id) { const [, price, level] = VINES[id]; if (this.hasVine(id) || level > this.level || this.coins < price) return false; this.coins -= price; this.terrace.own.push(id); return true; }
  freeTable() { return this.terrace ? this.terrace.set.findIndex((s, i) => !s && i < this.terrace.tables) : -1; }
  // Put the bouquet you made on table i.
  lay(i, b, now = Date.now()) {
    const t = this.terrace; if (!t || i < 0 || i >= t.tables || t.set[i] || this.stems(b.items).length < LEAST) return null; if (this.wrap) b = { ...b, wrap: this.wrap }; const price = this.price(b.items, b.wrap); this.wrap = null; this.spend(b.items); return t.set[i] = { b, guests: guestList(price, now, this.rnd) };
  }
  sitting(now = Date.now()) { return this.terrace ? this.terrace.set.flatMap(s => s ? s.guests.filter(g => g.at <= now && now < g.end) : []) : []; }
  // Who sits down: somebody who is not away elsewhere and not about to buy a bouquet. since: from when on somebody has been watching. Guests who came before that are sitting already.
  greet(now, away, since) {
    for (const g of this.sitting(now)) { if (g.who) continue; const busy = [...away, ...this.sitting(now).map(g => g.who)], buys = (id, until) => this.shop.some(s => s?.who === id && s.end > now - TERRACE.leave && s.end < until), free = this.people().map(f => f.id).filter(id => !busy.includes(id) && !buys(id, now + 2 * TERRACE.leave)), calm = free.filter(id => !buys(id, g.end + TERRACE.leave)), l = calm.length ? calm : free; if (!l.length) return; g.who = l[Math.floor(this.rnd() * l.length)]; g.came = g.at < since ? g.at : now; }
  }
  // Everything that happened up to now. Whoever goes leaves the tip on the table. A guest whose bouquet in the shop is ready gets up earlier. Returns those who left: {i: the table, n: which guest, g, b: the bouquet, last}.
  tend(now = Date.now()) {
    const out = [], t = this.terrace; if (!t) return out; for (const g of this.sitting(now)) if (g.who && this.shop.some(s => s?.who === g.who && s.end > now && s.end < now + TERRACE.leave)) g.end = now;
    t.set.forEach((s, i) => { if (!s) return; s.guests.forEach((g, n) => { if (g.paid || g.end > now) return; g.paid = true; t.till[i] += g.tip; t.served++; out.push({ i, n, g, b: s.b, last: n === s.guests.length - 1 }); }); if (s.guests.every(g => g.paid)) t.set[i] = null; }); return out;
  }
  tips() { return this.terrace ? this.terrace.till.reduce((a, b) => a + b, 0) : 0; }
  takeTips(i, now) { const left = this.tend(now), t = this.terrace, got = t?.till[i] || 0; if (!got) return { got, left }; t.till[i] = 0; this.coins += got; return { got, left, levels: this.learn(Math.ceil(got / 3)) }; }
  /* the winter garden. stems: the flowers of the grand bouquet as 'species:colour', full and paid: when it was completed and when its coins were taken, or 0. gift: the stems a neighbour has brought, given: how often, next: when somebody comes again. done: how many bouquets were finished before. */
  openWinter() { if (this.winter || !this.terrace || this.level < WINTER.level || this.coins < WINTER.price) return false; this.coins -= WINTER.price; this.winter = { done: 0, stems: [], full: 0, paid: 0, given: 0, next: 0, gift: null }; return true; }
  theme() { return themeOf(this.winter.done); }
  // How many more stems of this flower it takes.
  wants(id, c) { const w = this.winter, l = w.stems.map(k => k.split(':')[0]); return w.full || !fits(this.theme(), id, c) ? 0 : Math.max(0, Math.min(WINTER.size - l.length, isLeaf(id) ? WINTER.leaves - l.filter(isLeaf).length : WINTER.most - l.filter(k => k === id).length)); }
  // Add a handful to the grand bouquet. items: the bouquet being made. Returns how many went in.
  join(id, c, items = [], now = Date.now()) { const k = id + ':' + c, n = Math.min(WINTER.hand, this.wants(id, c), this.stock(id, c, items)); if (n <= 0) return 0; if (!(this.have[k] -= n)) delete this.have[k]; this.insert(k, n, now); return n; }
  insert(k, n, now) { const w = this.winter; if (!w.stems.length && !w.next) w.next = now + (w.done ? this.later() : WINTER.first); for (let i = 0; i < n; i++) w.stems.push(k); if (w.stems.length >= WINTER.size) { w.full = now; w.gift = null; } }
  later() { return WINTER.every[0] + this.rnd() * (WINTER.every[1] - WINTER.every[0]); }
  // Everything that happened up to now: a neighbour brought flowers, or a new week began. Returns whether something changed.
  bloom(now = Date.now()) {
    const w = this.winter; if (!w) return false; if (w.full) { if (!w.paid || now < nextWeek(Math.max(w.full, w.paid))) return false; Object.assign(w, { done: w.done + 1, stems: [], full: 0, paid: 0, given: 0, next: 0, gift: null }); return true; }
    if (w.gift) { if (this.wants(w.gift.id, w.gift.c)) return false; w.gift = null; } if (!w.next || now < w.next || w.given >= WINTER.gifts) return false; const all = SEEDS.filter(s => s.level <= this.level && !isLeaf(s.id)).flatMap(s => [0, 1].map(c => ({ id: s.id, c }))).filter(o => this.wants(o.id, o.c) >= WINTER.gift), fresh = all.filter(o => !w.stems.some(k => k.startsWith(o.id + ':'))), l = fresh.length ? fresh : all; if (!l.length) return false;
    w.gift = { ...l[Math.floor(this.rnd() * l.length)] }; return true;
  }
  takeGift(now = Date.now()) { const w = this.winter, o = w?.gift; if (!o) return null; const n = Math.min(WINTER.gift, this.wants(o.id, o.c)); w.gift = null; w.given++; w.next = now + this.later(); this.insert(o.id + ':' + o.c, n, now); return { ...o, n }; }
  // The bouquet is full: coins, and a keepsake for the first few.
  crown(now = Date.now()) { const w = this.winter; if (!w?.full || w.paid) return null; w.paid = now; this.coins += WINTER.pays; return { got: WINTER.pays, tree: KEEPSAKES[w.done]?.[1], levels: this.learn(Math.ceil(WINTER.pays / 3)) }; }
  trees() { const w = this.winter; return w ? KEEPSAKES.slice(0, w.done + +!!w.paid).map(k => k[0]) : []; }
  /* the neighbours who live here. folk: those who moved in later, moved: when the last one did */
  people() { return FOLK.filter(f => !f.level || this.folk.includes(f.id)); }
  lives(id) { return !!folkById[id] && (!folkById[id].level || this.folk.includes(id)); }
  settle(f, now = Date.now()) { if (this.folk.includes(f.id)) return; this.folk.push(f.id); this.moved = now; this.send({ kind: 'ask', ...this.invent(), who: f.id, text: f.hello, at: now + HELLO }); }
  // Whoever should live here by now and does not yet: they come one at a time. Returns who has just moved in.
  arrive(now = Date.now()) { const f = now - this.moved < SETTLE ? null : FOLK.find(f => f.level <= this.level && !this.folk.includes(f.id)); if (f) this.settle(f, now); return f || null; }
  newest(now = Date.now()) { return now - this.moved < 90000 ? this.folk.at(-1) : null; }
  spend(items) { for (const i of this.stems(items)) { const k = i.id + ':' + i.c; this.have[k] = Math.max(0, (this.have[k] || 0) - 1); if (!this.have[k]) delete this.have[k]; } }
  learn(xp) { const up = []; this.xp += xp; while (this.xp >= need(this.level)) { this.xp -= need(this.level); this.level++; this.beams += BEAMS_PER_LEVEL; up.push(this.level); for (const f of FOLK) if (f.level === this.level) this.settle(f); } return up; }

  /* letters: {id, kind: 'ask' | 'thanks', who, text, at: when it arrives, read, ...} */
  letter(id) { return this.letters.find(l => l.id === id); }
  mail(now = Date.now()) { return this.letters.filter(l => l.at <= now).sort((a, b) => !!a.read - !!b.read || b.at - a.at); }
  unread(now) { return this.mail(now).filter(l => !l.read).length; }
  nextMail(now = Date.now()) { const l = this.letters.filter(l => l.at > now); return l.length ? Math.min(...l.map(l => l.at)) - now : 0; }
  hearts(who) { return HEARTS.filter(n => (this.friends[who] || 0) >= n).length; }
  send(l) { this.letters.push({ id: this.next++, ...l }); }
  restock(now = Date.now(), delays = []) { while (this.letters.filter(l => l.kind === 'ask').length < OPEN(this.level)) this.send({ kind: 'ask', ...this.invent(), at: now + (delays.shift() ?? POST[0] + this.rnd() * (POST[1] - POST[0])) }); }
  decline(id, now) { this.letters = this.letters.filter(l => l.id !== id); if (this.pin === id) this.pin = 0; this.restock(now); }
  thank(id) { const l = this.letter(id); if (!l || l.kind !== 'thanks') return null; this.letters = this.letters.filter(x => x !== l); this.coins += l.coins; this.beams += l.beam; if (l.gift && !this.own.includes(l.gift)) this.own.push(l.gift); return l; }
  invent() {
    const r = this.rnd, L = this.level, pool = SEEDS.filter(s => s.level <= L), late = pool.slice(-8), take = l => l[Math.floor(r() * l.length)], n = 3 + Math.floor(Math.min(11, L * .9) * (.5 + r() * .5));
    const a = take(late), rest = pool.filter(s => s !== a), b = take(rest), want = [{ id: a.id, k: Math.max(2, Math.min(6, Math.round(n * (.35 + r() * .25)))) }]; if (L > 1 && n > 4 && r() < .65) want.push({ id: b.id, k: Math.max(1, Math.round(n * .25)) });
    const sum = want.reduce((s, w) => s + w.k, 0); if (n > sum) want.push(L > 2 && r() < .4 ? { kinds: Math.min(5, want.length + 1 + Math.floor(r() * 2), pool.length) } : { n }); if (r() < .3) want.push({ ribbon: 1 });
    const avg = pool.reduce((s, p) => s + p.value, 0) / pool.length, kinds = want.find(w => w.kinds)?.kinds || 0, base = Math.round(want.reduce((s, w) => s + (w.id ? seedOf[w.id].value * w.k : 0), 0) + Math.max(0, (want.find(w => w.n)?.n || sum + Math.max(0, kinds - want.filter(w => w.id).length)) - sum) * avg);
    const used = this.letters.filter(l => l.kind === 'ask').map(l => l.who), p = take(this.people().filter(f => !used.includes(f.id))); return { who: p.id, text: take(p.asks), want, base, pay: Math.round((base * 1.4 + 5) * (1 + .04 * this.hearts(p.id))) };
  }
}
export const clock = ms => { const s = Math.ceil(ms / 1000); return s < 60 ? s + ' s' : s < 3600 ? Math.ceil(s / 60) + ' min' : (s / 3600 >= 10 ? Math.round(s / 3600) : Math.round(s / 360) / 10) + ' h'; };
