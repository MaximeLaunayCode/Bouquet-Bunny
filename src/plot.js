// The growing game: pots on the table, seeds, requests, coins. It borrows the bouquet, the bench and the camera from main.js.
import { Garden, SEEDS, seedOf, PLOTS, KINDS, kindOf, yieldOf, timeOf, costOf, BEAMS_PER_LEVEL, COLOUR_EVERY, SPOTS, SMALL, FREE_SPOTS, SPOT_PRICE, WIDER, LEAST, need, clock, goodsLevel, goodsPrice, TEA, TEAS } from './grow.js';
import { STOREY, UP, ATTIC, floorOf, way } from './decor.js';
import { WRAP, PAPERS, suits, flatters } from './wrapping.js';
import { CART } from './market.js';
import { FOLK, folkById } from './folk.js';
import { byId, vaseById, upright, VASES, DECOR } from './library.js';
import { Stage, CLAY, tuft, addGreenhouse, addPlots, crop, inView, addShop, setCam, setLight, ALL, PLOTS as GROUND, GATES, BAYS, bayX, showSpot, PLOT, MAILBOX, dress, prepare, prepareShop, isReady, showpiece, buyer, passer, guest, visitor, GABLE, leaveTime, guestSpot, potSpot, benchSpot, needPaper, TEASIGN, CART_AT, COME, GO } from './scenes.js';
import { Glide } from './glide.js';
import { createStall, isCart } from './stall.js';
import { clamp, lerp, smooth, lin, xform } from './math.js';

const $ = id => document.getElementById(id), svg = (p, c = '') => `<svg viewBox="0 0 24 24" class="${c}" aria-hidden="true">${p}</svg>`;
const COIN = '<i class="coin"></i>', BEAM = '<i class="coin sun"></i>';
const DROP = svg('<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" fill="#6fb3e8"/>', 'coin');
const LOCK = svg('<path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>', 'coin'), TICK = svg('<path d="m5 12.500 4.500 4.500L19 7.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>', 'coin');
const GOLD = ['#ffcf57', '#ffe08a', '#fff2c0'].map(lin), BOUQUET = '<svg viewBox="0 0 64 64"><path d="M32 58 20 32M32 58l12-26M32 58V28" stroke="#7f9f63" stroke-width="3" fill="none" stroke-linecap="round"/><g stroke="#fff6" stroke-width="1"><circle cx="18" cy="24" r="10" fill="#ef9aa6"/><circle cx="46" cy="24" r="10" fill="#b9a0dc"/><circle cx="32" cy="17" r="11" fill="#f8cf6a"/></g><g fill="#fff8"><circle cx="18" cy="24" r="4"/><circle cx="46" cy="24" r="4"/><circle cx="32" cy="17" r="4"/></g><path d="M25 41h14l-2 5h-10z" fill="#d95c73"/></svg>', BOW = '<svg viewBox="0 0 64 64"><g fill="#e27a8b" stroke="#c75a6e" stroke-width="1.500" stroke-linejoin="round"><path d="M30 30 20 56l8-3 4 6 4-6 8 3-10-26z"/><path d="M32 28C20 10 6 14 8 26s14 12 24 2zM32 28c12-18 26-14 24-2s-14 12-24 2z" fill="#ee93a0"/><circle cx="32" cy="28" r="6"/></g></svg>', PALE = ['#d8bb95', '#e6c39a', '#edd0ac'].map(lin), WATER_C = ['#6fb3e8', '#8cc8f4', '#c4e6ff'].map(lin);
import { photo, seal, sticker } from './scrapbook.js';
import { createDecor, ROOMTABS } from './decorate.js';
import { holdCard, envelopeHTML, fetchEnvelopes, platesOf, cover, faces } from './cardview.js';
// The places you can be in, as the menu shows them. The table's tray has its own small tabs.
const PLACES = [['plots', 'Greenhouse'], ['table', 'Bouquet'], ['shop', 'Shop'], ['letters', 'Letters']];
export const TABLE = [['stems', 'Flowers'], ['extras', 'Extras'], ['vase', 'Vase'], ['ribbon', 'Ribbon']];
const onTable = t => TABLE.some(x => x[0] === t), inRoom = t => ROOMTABS.some(x => x[0] === t);
const PLOTSIGN = SPOTS, POTLABEL = SPOTS + 1, SEATLABEL = SPOTS + 2, WRAPLABEL = SPOTS + 8; // what the labels in the shop stand for, after the places for bouquets: the sign of the bigger shop, the teapot or its sign, the six guests, and the wrapping table or its sign
const ATTICSIGN = [TEASIGN[0], TEASIGN[1] + GABLE, TEASIGN[2]];

export function createPlot(a) { // a: what main.js lends us
  let G = null, on = false, tab = 'plots', seedCol = {}, clockT = 0, stage = new Stage(), lean = [0, 0], aimed = [0, 0], pop = Array(PLOTS).fill(1), labels = [], ask = null;
  let upper = 0, went = [], chimed = new Set(); // upper: which floor is being decorated, 0 the shop, 1 the tea room, 2 the attic; went: guests on their way out; chimed: tips that were announced
  const placeFor = t => onTable(t) ? 'table' : t === 'house' ? 'front' : inRoom(t) ? ['room', 'upper', 'attic'][upper] : isCart(t) ? 'cart' : t; // house colours are chosen looking at its front. 'tea' is the tea room, open to make tea, 'wrap' the wrapping table
  const items = () => a.B.save().items, plots = () => on && !onTable(tab), inShop = () => tab === 'shop', inTea = () => tab === 'tea', inWrap = () => tab === 'wrap', atCart = () => isCart(tab), busyIn = () => inTea() || inWrap() || atCart(), indoors = () => ['room', 'upper', 'attic', 'tea', 'wrap'].includes(placeFor(tab)), tall = () => G.home.attic ? 2 : +!!G.home.up, floors = () => [G.home, G.home.up, G.home.attic], reading = () => tab === 'letters', name = id => (byId[id] || vaseById[id]).name, many = (id, k) => { const n = name(id).toLowerCase(); return k + ' ' + (k === 1 || /s$|s’|grass|wheat|lavender|eucalyptus|fern|olive|breath|cotton|branch|leaf|blossom/.test(n) ? n : /y$/.test(n) ? n.replace(/y$/, /[aeiou]y$/.test(n) ? 'ys' : 'ies') : n + 's'); };
  const save = () => { if (!on) return; G.b = a.B.save(); G.look = a.look(); a.store.set('garden', G.save()); };
  const standSpot = i => showSpot(i, G.home.items, G.home.big).at, spot = i => inShop() ? standSpot(i) : GROUND[i].at, ready = () => on && G.stems(items()).length >= LEAST;
  let known = new Set(), held = null, stillFor = '', sales = [], tableTab = 'stems', bed = -1, leaving = []; // leaving: buyers still on their way out after their coins were taken
  // Where the visitor stands: in the greenhouse, and in the street between the flower cart and the shop.
  const hall = new Glide([0, 1, 2].map(bayX), 1), street = new Glide([CART_AT[0], 0], 1), path = () => tab === 'plots' ? hall : inShop() ? street : null; let step = 0, up = 0, view = { x: 0, half: 3 };
  for (let i = 0; i < PLOTS; i++) { const b = document.createElement('button'); b.className = 'plot'; b.onclick = () => tap(i); $('plotLabels').append(b); labels.push(b); }

  // The sign of a corner that is still closed, and what can be seen of place i: yours, a closed corner's sign, or the next one once half its price is saved.
  const gate = i => G.forSale(i) && G.closed(i) ? GATES[kindOf(i)] : null, shows = i => G.usable(i) || (G.forSale(i) && (!!gate(i) || G.coins >= G.plotPrice(i) / 2)), CORNER = { bed: 'soil bins', basket: 'potting corner' };
  const canOpen = i => gate(i) && G.level >= G.closed(i) && G.coins >= G.plotPrice(i);

  /* ---------- entering and leaving ---------- */
  function start() { const saved = a.store.get('garden', null), before = saved?.cart?.sold || 0; G = new Garden(saved); const stems = (G.cart?.sold || 0) - before; on = true; tab = 'shop'; street.jump(1); stall.start(); prepareShop(a.R(), G.home); document.body.classList.add('growing'); a.restore(G.b?.items.length ? G.b : { vase: 'flute', vc: 0, ...G.b, rb: null, items: [] }); a.setLook(G.look, true); a.room(prepare); fetchEnvelopes(); refresh(); const n = G.readyCount(), c = G.boughtCount(), m = G.unread(); known = new Set(G.mail().map(l => l.id)); sales = G.shop.map((s, k) => G.bought(k)); upper = 0; went = []; gifting = false; trying = null; chimed = new Set(G.tea.guests.filter(g => G.tipped(g))); a.toast(!G.given && m ? 'Nora wrote to you. Tap the letter box to read it.' : c ? (c === 1 ? 'A bouquet found a home while you were away.' : c + ' bouquets found a home while you were away.') : stems ? `Your flower cart sold ${stems === 1 ? 'a flower' : stems + ' flowers'} while you were away.` : n ? (n === 1 ? 'Something bloomed while you were away.' : 'Your greenhouse bloomed while you were away.') : G.given || Object.keys(G.picked).length ? 'Welcome back to your shop.' : 'Your flowers grow in the greenhouse. The button is below.'); }
  function leave() { putAway(); save(); on = false; drawBays(); deco.leave(); $('decorate').hidden = $('toPlots').hidden = $('toWrap').hidden = $('gift').hidden = $('done').hidden = $('cosy').hidden = $('storey').hidden = true; $('bHome').hidden = false; document.body.classList.remove('growing', 'plots', 'decor', 'brewing'); quiet(); $('letters').hidden = $('coins').hidden = $('face').hidden = true; document.body.classList.remove('reading'); }
  const waiting = () => { const d = a.store.get('garden', null); if (!d) return null; const g = new Garden(d); return { n: g.readyCount(), sold: g.boughtCount() + g.tipCount(), mail: g.unread() }; };

  /* ---------- pots ---------- */
  function tapShop(i) {
    if (i === PLOTSIGN) return widen(); if (i > PLOTSIGN) return tapUp(i); if (i > G.places) return; const at = standSpot(i), s = G.shop[i];
    if (i === G.places) { const c = G.spotPrice(); return question(`Make room for one more bouquet for ${COIN}${c}?`, G.coins >= c ? 'Make room' : `You have ${G.coins}`, () => { if (G.buySpot()) { a.snd.vase(); a.burst([at[0], at[1] + .6, at[2]], GOLD, 8); done(); } }, G.coins < c); }
    if (!s) return ready() ? display(i) : a.toast(`Make a bouquet of ${LEAST} stems or more, then put it here.`);
    if (G.bought(i)) { const r = G.collect(i), t = (Date.now() - r.end) / 1000; sales[i] = false; if (t < GO) leaving.push({ ...r, k: i }); a.burst([at[0], at[1] + .5, at[2]], GOLD, 12); a.snd.vase(); fly(i, `+${r.price}`); a.toast(`${folkById[r.who].name}: ${folkById[r.who].thanks[Math.floor(r.at / 1000) % 2]}`, 3600); return done(r.levels); }
    if ((s.end - Date.now()) / 1000 < COME) return a.toast(`${folkById[s.who].name} is on the way to this one.`);
    question(`This bouquet sells for ${COIN}${s.price}, in about ${clock(s.end - Date.now())}. Take it apart and keep the stems?`, 'Take it back', () => { if (G.takeBack(i)) { a.snd.drop(); done(); } });
  }
  function widen() {
    if (G.home.big) return; const left = SMALL - G.places, c = SPOT_PRICE[SMALL - FREE_SPOTS]; if (G.level < WIDER) { a.snd.tick(); return a.toast(`A bigger shop opens at level ${WIDER}. You are at level ${G.level}.`); } if (left > 0) return a.toast(`First make room for ${left === 1 ? 'one more bouquet' : left + ' more bouquets'} on your shelves.`, 3400);
    question(`Make your shop bigger for ${COIN}${c}? You get a wider room, and a table to show one more bouquet.`, G.coins >= c ? 'Make it bigger' : `You have ${G.coins}`, () => { a.dissolve(); if (!G.buySpot()) return; dress(a.R(), G.home); a.snd.vase(); for (const x of [-2.4, 0, 2.4]) a.burst([x, 2.2, 1.8], GOLD, 12); a.toast(G.aside ? 'So much room! A few things did not fit and wait in the tray.' : 'So much room! What will you put in it?', 4200); done(); }, G.coins < c);
  }
  /* ---------- the tea room ---------- */
  function tapUp(i) {
    if (i === WRAPLABEL) return G.home.attic ? toBench() : openAttic(); if (!G.upstairs()) return openTea(); if (i === POTLABEL) return makeTea(); const g = G.tea.guests.find(g => g.seat === i - SEATLABEL), seat = G.home.up.seats[i - SEATLABEL]; if (!g || !seat) return; const who = folkById[g.who].name;
    if (!g.end) return makeTea(); if (!G.tipped(g)) return a.toast(`${who} is enjoying the ${TEAS[g.tea][0].toLowerCase()}. ${clock(g.end - Date.now())} left.`);
    const r = G.takeTip(g), P = guestSpot(seat, inTea() ? 0 : STOREY); went.push({ g, seat, at: Date.now() }); a.burst([P[0], P[1] - .2, P[2] + .4], GOLD, 12); a.snd.vase(); fly(i, `+${r.tip}`); a.toast(r.heart ? `${who} is a better friend now, and leaves you a sunbeam.` : r.fan ? `${who} loves ${TEAS[r.tea][0].toLowerCase()}, and leaves double.` : `${who} thanks you for the tea.`, 3400); done(r.levels);
  }
  function openTea() {
    const c = TEA.price; if (G.level < TEA.level) { a.snd.tick(); return a.toast(`The tea room opens at level ${TEA.level}. You are at level ${G.level}.`); }
    question(`Build a tea room upstairs for ${COIN}${c}? Neighbours who buy a bouquet can stay for flower tea, and leave you a tip.`, G.coins >= c ? 'Build it' : `You have ${G.coins}`, () => { a.dissolve(); if (!G.openTea()) return; dress(a.R(), G.home); a.snd.vase(); for (const x of [-2.4, 0, 2.4]) a.burst([x, STOREY + 2.2, 1.8], GOLD, 12); a.toast('Your tea room is open! Tap the teapot to make tea for your first guest.', 4800); done(); }, G.coins < c);
  }
  function makeTea() { a.snd.tick(); if (!inTea()) go('tea'); a.tray(true); }
  function brew(id) {
    const its = items(), n = G.free(id, its), { pot } = G.tea, tea = TEAS[id][0]; if (seedOf[id].level > G.level) return a.toast(`${name(id)} opens at level ${seedOf[id].level}.`); if (n < TEA.stems) return a.toast(`A pot takes ${TEA.stems} stems. ${n ? `You have ${n}.` : 'Grow some in the greenhouse.'}`);
    if (pot?.id === id) return a.toast(`There ${pot.cups === 1 ? 'is one cup' : `are ${pot.cups} cups`} of ${tea.toLowerCase()} left in the pot.`);
    const pour = () => { const l = G.tea.guests.filter(g => !g.end); if (!G.brew(id, its)) return; const P = potSpot(G.home.up, 0); a.tray(false); a.snd.vase(); a.burst([P[0], P[1] + .7, P[2] + .3], byId[id].pal[0].lin, 14); const fan = l.find(g => g.fan); a.toast(fan ? `${tea}! ${folkById[fan.who].name}’s favourite.` : l.length ? `${tea} is served.` : `${tea} is ready for your next guest.`, 3400); done(); };
    if (pot) question(`${pot.cups === 1 ? 'One cup' : pot.cups + ' cups'} of ${TEAS[pot.id][0].toLowerCase()} would be poured away. Brew ${tea.toLowerCase()} now?`, 'Brew it', pour, false, () => a.tray(true)); else pour();
  }
  /* ---------- the wrapping room ---------- */
  let gifting = false, trying = null, wrapT = 0, laid = null; // gifting: choosing who gets the bouquet, trying: a paper that is not bought yet, wrapT: when the paper last changed
  const loose = () => ready() && !G.letter(G.pin), papers = (g = false) => { gifting = g; a.drawBench(); $('shelfRow').scrollLeft = 0; a.tray(true); };
  function openAttic() {
    const c = WRAP.price; if (G.level < WRAP.level) { a.snd.tick(); return a.toast(`The wrapping room opens at level ${WRAP.level}. You are at level ${G.level}.`); }
    question(`Open the attic as a wrapping room for ${COIN}${c}? Bouquets wrapped in paper sell for more, or make a present.`, G.coins >= c ? 'Open it' : `You have ${G.coins}`, () => { a.dissolve(); if (!G.openAttic()) return; dress(a.R(), G.home); a.snd.vase(); for (const x of [-2.4, 0, 2.4]) a.burst([x, floorOf(ATTIC) + 1.6, 1.8], GOLD, 12); a.toast('Your wrapping room is open! Your first roll of paper is waiting on the table.', 4800); done(); }, G.coins < c);
  }
  function toBench() { a.snd.tick(); const here = inWrap(); if (!here) go('wrap'); if (loose() && (here || !G.wrap)) papers(); else if (ready() && G.letter(G.pin)) a.toast(`This bouquet is for ${folkById[G.letter(G.pin).who].name}, just as it is.`); else if (!ready()) a.toast(`Make a bouquet of ${LEAST} stems or more, then wrap it here.`); }
  function pickPaper(id) {
    const p = PAPERS[id], its = items(), room = G.home.attic; if (!room.papers.includes(id)) {
      if (p.level > G.level) return a.toast(`${p.name} paper opens at level ${p.level}.`); trying = id; wrapT = performance.now(); needPaper(a.R(), id);
      return question(`${p.name} paper for ${COIN}${p.price}?<small>It suits ${flatters(id)} flowers. You keep it for good.</small>`, G.coins >= p.price ? 'Buy it' : `You have ${G.coins}`, () => { trying = null; if (G.buyPaper(id)) pickPaper(id); }, G.coins < p.price, () => { trying = null; papers(); });
    }
    if (G.wrap === id) { G.wrapIn(null); a.snd.drop(); a.tray(false); a.toast('Back in its vase.'); return done(); } if (!G.wrapIn(id, its)) return;
    const P = benchSpot(room, 0); needPaper(a.R(), id); wrapT = performance.now(); a.tray(false); a.snd.place(4); a.burst([P[0], P[1] + .9, P[2] + .4], PAPERS[id].c.map(lin), 12); a.toast(suits(id, G.stems(its)) ? `This paper suits your flowers. It sells for ${G.price(its, id)} now.` : `Wrapped! It sells for ${G.price(its, id)} now.`, 3400); done();
  }
  function giveTo(who) {
    const n = folkById[who].name, left = G.resting(who); if (left) return a.toast(`${n} still enjoys your last present. Try again in ${clock(left)}.`, 3200); a.dissolve(); const r = G.present(who, items()); if (!r) return;
    a.tray(false); a.fresh(); a.snd.vase(); go('shop'); a.toast(r.heart ? `${n} is a better friend now. A card is on its way.` : `${n} is so happy with it. A card is on its way.`, 3600); done(r.levels);
  }
  $('toWrap').innerHTML = `${sticker('f-paper')}<span>Wrap</span>`; $('toWrap').onclick = () => { a.snd.start(); toBench(); }; $('gift').innerHTML = `${sticker('f-gifts')}<span>Give</span>`; $('gift').onclick = () => { a.snd.tick(); papers(true); };
  // The bouquet on the wrapping table, as it would be sold. Kept until it changes, so that it is arranged only once.
  function onBench() { const b = a.B.save(), wrap = trying || G.wrap, key = JSON.stringify([b, wrap]); if (laid?.key !== key) laid = { key, b: { ...b, wrap } }; return laid.b; }
  function display(i = G.shop.findIndex((s, k) => !s && k < G.places)) {
    if (i < 0) return a.toast('Every place is taken. Someone will come by soon.'); if (!ready()) return a.toast(`A bouquet needs ${LEAST} stems or more.`); const b = a.B.save(), s = G.display(i, b); if (!s) return; if (!inShop()) a.dissolve(); sales[i] = false; a.fresh(); tab = 'shop'; prepareShop(a.R(), G.home); const at = standSpot(i); done(); a.burst([at[0], at[1] + .9, at[2]], ['#f5b1b4', '#fff2dc', '#f7c65e'].map(lin), 10); a.snd.place(3); a.toast(G.flattered(b.items) >= .3 ? `On display for ${s.price} coins. It suits your wallpaper.` : `On display for ${s.price} coins.`);
  }
  function tap(i) {
    if (reading()) return; if (inShop()) return tapShop(i); if (busyIn()) return tapUp(i); if (!shows(i)) return; const at = spot(i), kind = kindOf(i);
    if (gate(i)) { const c = G.plotPrice(i), lv = G.closed(i), t = gate(i).tag; if (lv > G.level) { a.snd.tick(); return a.toast(`The ${CORNER[kind]} open${kind === 'bed' ? '' : 's'} at level ${lv}. You are at level ${G.level}.`); }
      return question(`Open the ${CORNER[kind]} for ${COIN}${c}? Your first ${kind === 'bed' ? 'bin' : 'hanging basket'} comes with it.`, G.coins >= c ? 'Open' : `You have ${G.coins}`, () => { if (G.buyPlot(i)) { pop[i] = 0; a.snd.vase(); for (const x of [-1.6, 0, 1.6]) a.burst([t[0] + x, t[1] + 1.2, t[2]], GOLD, 10); tell(kind); done(); } }, G.coins < c); }
    if (G.forSale(i)) { const c = G.plotPrice(i); return question(`${{ pot: 'Add another pot', bed: `Add a soil bin that grows ${yieldOf(i)} flowers at once`, basket: 'Hang a basket near the sun, where flowers grow faster,' }[kind]} for ${COIN}${c}?`, G.coins >= c ? 'Add it' : `You have ${G.coins}`, () => { if (G.buyPlot(i)) { pop[i] = 0; a.snd.vase(); a.burst([at[0], at[1] + .8, at[2]], ['#ffcf57', '#ffe08a', '#fff2c0'].map(lin), 8); done(); } }, G.coins < c); }
    const p = G.pots[i]; if (!p) { quiet(); bed = i; if (kind !== 'pot') tell(kind); $('shelfRow').scrollLeft = 0; a.tray(true); drawLabels(true); return a.snd.tick(); } if (a.trayOpen()) a.tray(false);
    if (G.ready(i)) { const r = G.harvest(i), pal = byId[r.id].pal[r.col].lin; pop[i] = 0; a.burst([at[0], at[1] + 1.5, at[2]], pal, 12); a.snd.place(i * 2 % 10); fly(i, '+' + many(r.id, r.n)); if (r.colour && byId[r.id].pal[G.colours(r.id) - 1]) a.toast(`New ${name(r.id).toLowerCase()} colour: ${byId[r.id].pal[G.colours(r.id) - 1].name.toLowerCase()}.`); done(r.levels); return; }
    if (G.water(i)) { a.burst([at[0], at[1] + 1.9, at[2]], WATER_C, 14, true); a.snd.pick(); fly(i, 'Growing faster'); return done(); }
    question(`${name(p.id)} blooms in ${clock(G.left(i))}. ${G.beams ? `Use a sunbeam ${BEAM} to finish it now?` : 'You get a sunbeam with every level.'}`, `Use one of ${G.beams}`, () => { if (G.shine(i)) { a.burst([at[0], at[1] + 1.4, at[2]], ['#ffb92e', '#ffd76a', '#fff2c0'].map(lin), 14); a.snd.vase(); done(); } }, !G.beams);
  }
  function sow(id) { const kind = kindOf(bed), r = G.plant(id, seedCol[id] || 0, G.pots[bed] ? G.emptyOf(kind) : bed), s = seedOf[id]; if (r.no) return a.toast(r.no === 'locked' ? `${name(id)} opens at level ${s.level}.` : r.no === 'full' ? 'Everything here is growing. Tap a plant to water it.' : `You need ${costOf(s, bed) - G.coins} more coins. Daisies are free.`); pop[r.i] = .4; a.snd.drop(); a.burst([spot(r.i)[0], spot(r.i)[1] + 1.1, spot(r.i)[2]], CLAY.slice(0, 1).concat(CLAY.slice(0, 1), CLAY.slice(0, 1)), 6); bed = G.emptyOf(kind); if (bed < 0) a.tray(false); done(); if (kind === 'pot' && walks() && !a.store.get('walkhint', 0)) { a.store.set('walkhint', 1); a.toast('Swipe to look around. There is room to grow.', 4200); } } // the next empty place of this kind is ready for the next seed
  // What is special about a bed or a basket, said the first time.
  function tell(kind) { if (a.store.get('told-' + kind, 0)) return; a.store.set('told-' + kind, 1); a.toast(kind === 'bed' ? 'A soil bin grows many of one flower at once. It takes a little longer.' : 'So close to the sun, flowers grow faster.', 4200); }
  // A word rises from label i, or from a label itself.
  function fly(i, text) { const e = document.createElement('b'); e.className = 'fly'; e.textContent = text; [e.style.left, e.style.top] = (labels[i] || i).at.split(' '); $('plotLabels').append(e); setTimeout(() => e.remove(), 1500); }
  let askNo = null; const quiet = () => { $('ask').hidden = true; document.body.classList.remove('asking'); const f = askNo; askNo = null; f?.(); };
  // no: what to do when it is turned down, or left for something else
  function question(html, yes, fn, off, no) { a.tray(false); a.showWish(false); document.body.classList.add('asking'); $('askText').innerHTML = html; const b = $('askYes'); b.innerHTML = yes; b.disabled = !!off; ask = fn; askNo = no; $('ask').hidden = false; }
  $('askYes').onclick = () => { askNo = null; quiet(); ask?.(); }; $('askNo').onclick = quiet;

  /* ---------- decorating ---------- */
  const deco = createDecor(a, { G: () => G, done: () => done(), question, quiet, home: () => ({ upper: G.home.up, attic: G.home.attic })[placeFor(tab)] || G.home, front: () => placeFor(tab) === 'front', open: () => { if (inRoom(tab)) a.tray(true); }, coin: COIN, opens: lv => opens(lv) });
  $('decorate').innerHTML = `${sticker('f-armchair')}<span>Decorate</span>`; const decorate = (up = 0) => { a.snd.start(); a.snd.tick(); go('furn', up); deco.enter(); a.tray(true); };
  const STAIRS = '<path d="M4 20h4v-4h4v-4h4V8h4"/>'; $('storey').onclick = () => { a.snd.tick(); tab === 'house' ? go('furn', 1) : go(tab, (upper + 1) % (tall() + 1)); deco.enter(); a.tray(true); };
  $('decorate').onclick = () => (atCart() || beside()) && G.cart ? stall.paint() : decorate(); $('toPlots').innerHTML = `${sticker('t-plots')}<span>Greenhouse</span>`; $('toPlots').onclick = () => { a.snd.start(); a.snd.tick(); go('plots'); }; $('done').onclick = () => { a.snd.tick(); go('shop'); };

  /* ---------- the flower cart ---------- */
  // Back from its trays, the visitor still stands in front of the cart.
  const beside = () => inShop() && street.walks && street.at === 0; // in front of the cart, with the shop out of sight
  const stall = createStall(a, { G: () => G, items, tab: () => tab, view: () => view, go: t => go(t), visit: b => visit(b), done: l => done(l), save: () => save(), question, quiet, many, clock, coin: COIN, opens: lv => opens(lv), card: (...o) => card(...o), none: () => noFlowers(), pin: (b, q) => pin(b, q), sign: (...o) => lettering(...o), cost: (level, price) => cost(level, price), fly: (b, t) => fly(b, t), draw: () => drawLabels(true) });

  /* ---------- progress ---------- */
  function done(levels) { G.host(); save(); refresh(); if (levels?.length) levelUp(levels); }
  function levelUp(l) {
    const L = l[l.length - 1], fresh = [...SEEDS.filter(s => l.includes(s.level)), ...[...VASES, ...DECOR].filter(v => l.includes(goodsLevel(v.id)))]; $('lvN').textContent = 'Level ' + L; const box = $('lvNew'); box.textContent = '';
    for (const s of fresh) { const d = document.createElement('div'); d.className = 'card'; d.innerHTML = photo(s.id, name(s.id) + (seedOf[s.id] ? ' seeds' : '')); box.append(d); } $('lvText').innerHTML = `${BEAM} ${l.length * BEAMS_PER_LEVEL} sunbeam${l.length > 1 ? 's' : ''} for you` + (fresh.length ? ', and something new:' : '.') + ['bed', 'basket'].filter(k => l.includes(KINDS[k].level) && !G[KINDS[k].open]).map(k => `<br>You can open the ${CORNER[k]} in the greenhouse now.`).join('') + (l.includes(TEA.level) && !tall() ? `<br>You can build a tea room above your ${G.home.big ? '' : 'bigger '}shop now.` : '') + (l.includes(WRAP.level) && !G.home.attic ? `<br>The attic above your tea room can become a wrapping room now.` : '') + (l.includes(CART.level) && !G.cart ? `<br>You can open a flower cart beside your ${G.home.big ? '' : 'bigger '}house now.` : ''); a.snd.vase(); setTimeout(() => $('levelUp').open || $('levelUp').showModal(), 500);
  }
  function refresh() {
    if (!on) return; document.body.classList.toggle('plots', plots()); document.body.classList.toggle('decor', inRoom(tab)); document.body.classList.toggle('brewing', busyIn()); $('gift').hidden = !(inWrap() && G.wrap && loose()); $('toWrap').hidden = !(onTable(tab) && G.home.attic && loose()); $('toPlots').hidden = !(onTable(tab) || inShop() && !beside()); $('decorate').hidden = !inShop() && !atCart(); document.body.classList.toggle('empty-lot', beside() && !G.cart); $('cosy').hidden = !inRoom(tab); $('done').hidden = $('bHome').hidden = false; $(inRoom(tab) || busyIn() ? 'bHome' : 'done').hidden = true; const s = $('storey'); s.hidden = !inRoom(tab) || !tall(); if (!s.hidden) { const top = upper === tall() && tab !== 'house'; s.innerHTML = svg(top ? STAIRS + '<path d="M13 20h7v-5M20 20l-6-6" class="way"/>' : STAIRS + '<path d="M4 4h7v5M4 11l7-7" class="way"/>'); s.title = top ? 'Downstairs' : 'Upstairs'; s.setAttribute('aria-label', s.title); } $('plotLabels').classList.toggle('small', inShop() || busyIn()); $('purse').innerHTML = `<span class="lv" style="--p:${Math.round(G.xp / need(G.level) * 100)}%" title="Level ${G.level}">${seal(G.level)}</span><span>${COIN}${G.coins}</span><span>${BEAM}${G.beams}</span>`; $('purse').setAttribute('aria-label', `Level ${G.level}, ${G.coins} coins, ${G.beams} sunbeams`);
    const c = $('coins'); c.hidden = onTable(tab); c.innerHTML = COIN + G.coins; c.setAttribute('aria-label', G.coins + ' coins');
    drawWish(); drawLabels(true); drawBays(); a.drawBench(); document.body.classList.toggle('reading', reading()); drawLetters(); badge();
  }
  // Who the bouquet is for: a face with a ring that fills up. A tap shows the list. Once all is there, the big button gives it away.
  function drawWish() {
    const f = $('face'), g = $('give'), o = on && onTable(tab) ? G.letter(G.pin) : null; f.hidden = !o; if (!o) { g.hidden = true; document.body.classList.remove('ready'); a.showWish(false); return; }
    const st = G.check(o, items(), a.B.ribbonId), ok = st.every(s => s.ok), done = st.reduce((n, s) => n + (s.ok ? 1 : s.k ? Math.min(1, s.n / s.k) * .9 : 0), 0) / st.length; f.innerHTML = `<i style="--p:${Math.round(done * 100)}%"><img src="${faces[o.who]}" alt=""></i>`; f.setAttribute('aria-label', asks(o));
    $('wish').innerHTML = `<h3>For ${folkById[o.who].name}</h3>` + o.want.map((w, i) => `<p class="${st[i].ok ? 'ok' : ''}">${sticker(w.id ? 'i-' + w.id : w.kinds ? 't-flowers' : w.ribbon ? 't-extras' : 't-table')}<span>${w.id ? name(w.id) : w.kinds ? `${w.kinds} different kinds` : w.ribbon ? 'A ribbon' : `${w.n} stems in all`}</span><b>${st[i].ok ? TICK : w.ribbon ? '' : `${st[i].n} of ${st[i].k}`}</b></p>`).join('');
    g.hidden = !ok; document.body.classList.toggle('ready', ok); if (ok) g.innerHTML = `Give to ${folkById[o.who].name} ${COIN}${G.pays(o, items())}`;
  }
  $('give').onclick = give;
  const words = w => w.id ? many(w.id, w.k) : w.kinds ? w.kinds + ' different kinds' : w.ribbon ? 'a ribbon' : w.n + ' stems in all', asks = o => `${folkById[o.who].name} would like ${o.want.map(words).join(', ')}.`;
  function give() { const r = G.give(G.pin, items(), a.B.ribbonId); if (!r) return; a.dissolve(); a.tray(false); a.fresh(); a.toast(`${folkById[r.who].name} loves it. You earned ${r.pay} coins.`); a.snd.vase(); go('letters'); done(r.levels); }

  /* ---------- letters ---------- */
  const present = id => vaseById[id] ? `the ${name(id).toLowerCase().replace(/ vase$/, '')} vase` : `a ${name(id).toLowerCase()}`, tilt = l => ((l.id * 37) % 9 - 4) * .7;
  function drawLetters() {
    const box = $('mail'), list = G.mail(); $('letters').hidden = !on || !reading(); if ($('letters').hidden) return; const next = G.nextMail(); $('mailNote').textContent = list.length ? '' : 'Your letterbox is empty for a moment.'; $('mailNext').textContent = next ? `Next post in ${clock(next)}` : '';
    const key = list.map(l => l.id + (l.read ? 'r' : '') + (l.id === G.pin ? 'p' : '')).join(); if (box.dataset.k === key) return; box.dataset.k = key; box.textContent = '';
    for (const l of list) {
      const d = document.createElement('div'), sealed = () => { d.innerHTML = envelopeHTML(l.who) + `<em${l.read ? '' : ' class="new"'}>${folkById[l.who].name}</em>`; d.firstChild.dataset.open = l.id; }; d.style.rotate = tilt(l) + 'deg'; box.append(d); if (!l.read) { sealed(); continue; }
      d.innerHTML = `<button class="kept" data-open="${l.id}" aria-label="Card from ${folkById[l.who].name}"></button><em>${l.id === G.pin ? 'Making this one' : folkById[l.who].name}</em>`; cover(l).then(c => d.firstChild.prepend(c)).catch(sealed);
    }
  }
  $('mail').onclick = e => { const b = e.target.closest('[data-open]'); if (b) hold(+b.dataset.open); };
  const wantHTML = w => w.id ? `<canvas width="128" height="128" data-pic="${w.id}"></canvas>${many(w.id, w.k)}` : w.kinds ? `${BOUQUET}${w.kinds} kinds` : w.ribbon ? `${BOW}a ribbon` : `${BOUQUET}${w.n} stems in all`;
  async function hold(id) {
    const l = G.letter(id); if (!l || held) return; held = { id }; a.snd.pick(); let p; try { p = await platesOf(l); } catch { held = null; return a.toast('That card did not arrive. Please try again.'); } if (!held || !reading()) return;
    const first = !l.read, c = holdCard({ who: l.who, text: l.text, hearts: G.hearts(l.who), wants: l.want?.map(wantHTML), pay: l.want ? l.pay : l.coins, gift: l.gift ? `<canvas width="128" height="128" data-pic="${l.gift}"></canvas>${present(l.gift)}` : l.beam ? `${BEAM}A sunbeam for you` : '' }, p, { onOpen: () => { a.snd.place(2); if (!l.read) { l.read = true; save(); badge(); } } }); held = { id, c };
    c.el.classList.add('in'); for (const k of c.el.querySelectorAll('[data-pic]')) k.getContext('2d').drawImage(a.thumbs[k.dataset.pic], 0, 0, 128, 128); $('stage').append(c.el); $('desk').hidden = false; document.body.classList.add('holding'); $('swap').hidden = !l.want; if (!first) c.open();
    c.el.querySelector('.tag').onclick = () => { if (l.want) { G.pin = id; putAway(); a.snd.tick(); go('stems'); a.tray(true); save(); if (!Object.keys(G.have).length) a.toast('Grow the flowers in the greenhouse first.'); } else { const r = G.thank(id); putAway(); if (!r) return; a.snd.vase(); a.toast(`${r.coins} coins${r.beam ? ' and a sunbeam' : ''}${r.gift ? `, and ${present(r.gift)}` : ''} from ${folkById[r.who].name}.`); done(); } };
  }
  function putAway() { if (!held) return; held.c?.stop(); held = null; $('desk').hidden = true; document.body.classList.remove('holding'); if (on) drawLetters(); }
  $('desk').onclick = e => { if (e.target.id === 'desk' || e.target.id === 'stage' || e.target.closest('#deskBack')) { a.snd.tick(); putAway(); } if (e.target.closest('#swap')) { G.decline(held.id); a.snd.drop(); putAway(); save(); refresh(); a.toast('Maybe another time. More post is on its way.'); } };
  // What waits elsewhere, counted on the house.
  const news = () => ({ plots: G.readyCount(), shop: G.boughtCount() + G.tipCount() + +stall.news(), letters: G.unread(), table: 0 });
  function badge() { const b = $('bHome'), w = on ? news() : {}, n = Object.keys(w).reduce((s, k) => s + (k === (busyIn() ? 'shop' : placeFor(tab)) ? 0 : w[k]), 0); if (n) b.dataset.n = n; else delete b.dataset.n; const g = $('toPlots'); if (w.plots) g.dataset.n = w.plots; else delete g.dataset.n; g.setAttribute('aria-label', w.plots ? `Greenhouse, ${w.plots} in bloom` : 'Greenhouse'); }
  function menu() {
    const w = news(), here = onTable(tab) ? 'table' : tab, busy = G.pots.filter(Boolean).length - w.plots, sell = ready() && !G.letter(G.pin), sold = G.boughtCount(), tips = G.tipCount(), out = G.shop.filter(Boolean).length - sold, stems = G.stems(items()).length;
    const sub = { plots: w.plots ? `${w.plots} in bloom` : busy ? `${busy} growing` : 'Plant something', table: G.letter(G.pin) ? `For ${folkById[G.letter(G.pin).who].name}` : stems ? `${stems} stem${stems > 1 ? 's' : ''}` : 'An empty vase', shop: sold ? `${sold} sold` : tips ? `${tips} tip${tips > 1 ? 's' : ''} upstairs` : G.soldOut() ? 'The cart is sold out' : sell ? `Sell yours for ${G.price(items(), G.wrap)}` : out ? `${out} on display` : 'Nothing on display', letters: w.letters ? `${w.letters} new` : 'No new post' };
    return PLACES.map(([id, n]) => ({ id, name: n, sub: id === here ? 'You are here' : sub[id], n: id === here ? 0 : w[id], on: id === here }));
  }
  // The big button at the bottom of each place.
  const main = () => onTable(tab) ? ['t-flowers', 'Add'] : inRoom(tab) ? ['f-armchair', 'Furniture'] : atCart() || beside() ? ['t-flowers', 'Fill'] : inTea() ? ['f-teapot', 'Brew'] : inWrap() && loose() && !G.wrap ? ['f-paper', 'Paper'] : inWrap() && loose() ? ['t-table', 'Display'] : inShop() && ready() ? ['t-table', 'Display'] : ['t-table', 'Arrange'];
  function mainTap() { if (atCart() || beside()) return stall.tray(); if (inRoom(tab) || inTea()) return a.tray(true); if (inWrap() && loose()) return G.wrap ? display() : papers(); if (inShop() && ready()) return display(); go('stems'); if (!items().length) a.tray(true); }
  // The post keeps coming while you do other things.
  setInterval(() => { if (!on || document.hidden) return; const fresh = G.mail().filter(l => !known.has(l.id)); fresh.forEach(l => known.add(l.id)); if (fresh.length) { a.snd.tick(); if (!onTable(tab)) a.toast(`${fresh[0].kind === 'thanks' ? 'A thank-you card' : 'A letter'} from ${folkById[fresh[0].who].name} has arrived.`); } if (!inRoom(tab)) { const n = G.tea.guests.length; G.host(); stall.tick(); if (G.tea.guests.length !== n) save(); } for (const g of G.tea.guests) if (G.tipped(g) && !chimed.has(g)) { chimed.add(g); if (inShop() || inTea()) a.snd.pick(); } badge(); if (inShop() && view.walks && street.at === 1 && !G.cart && stall.news() && $('ask').hidden && !a.store.get('told-street', 0)) { a.store.set('told-street', 1); a.toast('There is room for a flower cart beside your house. Swipe to see it.', 4800); } if (reading() && !held) drawLetters(); }, 1500);
  // Behind the letters stands the shop, out of focus: one small picture of it, so nothing has to be drawn while you read.
  function backdrop(cv, look) { const k = $('blur'), w = 54; k.width = w; k.height = Math.round(w * cv.height / cv.width); const x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; const m = document.createElement('canvas'); m.width = w * 4; m.height = k.height * 4; m.getContext('2d').drawImage(cv, 0, 0, m.width, m.height); x.drawImage(m, 0, 0, w, k.height); stillFor = look; }

  /* ---------- bench ---------- */
  // o: sold (still to buy), off (cannot be used now), dot (a colour), col, seal: price or count
  const opens = lv => seal(`${LOCK}Level ${lv}`, 'count lock');
  function card(id, text, o = {}) { const b = document.createElement('button'); b.className = 'card' + (o.off ? ' off' : ''); b.dataset.id = id; b.innerHTML = photo(id, name(id)) + (text ? `<small>${text}</small>` : '') + (o.seal || ''); if (o.dot) { const d = document.createElement('i'); d.className = 'dot'; d.style.background = o.dot; b.append(d); } if (o.col != null) b.dataset.col = o.col; if (o.sold) b.dataset.need = 1; return b; }
  function bench(row) {
    if (inRoom(tab)) return deco.bench(row, tab);
    const L = G.level, its = items();
    if (atCart()) return stall.bench(row); if (inWrap()) return gifting ? friends(row) : swatches(row, L, its);
    if (tab === 'tea') for (const id in TEAS) { const lv = seedOf[id].level, n = G.free(id, its), lock = lv > L, on = G.tea.pot?.id === id, fan = TEAS[id][1]; if (lv > L + 3) continue; const c = card(id, on ? `${G.tea.pot.cups} cup${G.tea.pot.cups > 1 ? 's' : ''} left` : lock ? '' : n < TEA.stems ? `you have ${n}` : `${TEA.stems} stems`, { off: lock || (!on && n < TEA.stems), seal: lock ? opens(lv) : fan ? `<img class="fan" src="${faces[fan]}" alt="${folkById[fan].name} loves it">` : '' }); c.setAttribute('aria-pressed', on); row.append(c); }
    if (tab === 'plots') SEEDS.filter(s => s.level <= L + 2).forEach(s => { const cost = costOf(s, Math.max(0, bed)), col = seedCol[s.id] || 0, p = byId[s.id].pal, n = Math.min(p.length, G.colours(s.id)), lock = s.level > L; const c = card(s.id, `${cost ? '' : 'free, '}${clock(timeOf(s, Math.max(0, bed)))}`, { off: lock || cost > G.coins, seal: lock ? opens(s.level) : cost ? seal(cost) : '', dot: n > 1 && (p[col].s || p[col].c[1]) }); if (n > 1 && !lock) { const d = c.querySelector('.dot'); d.dataset.turn = s.id; d.title = 'Change colour'; } row.append(c); });
    if (tab === 'stems') { const l = Object.keys(G.have).filter(k => G.have[k] > 0); l.forEach(k => { const [id, c] = k.split(':'), n = G.stock(id, +c, its), p = byId[id].pal[+c] || byId[id].pal[0]; row.append(card(id, '', { off: n < 1, seal: seal(n, 'count'), col: +c, dot: +c ? p.s || p.c[1] : '' })); }); if (!l.length) row.append(noFlowers()); }
    if (tab === 'extras' || tab === 'vase') (tab === 'vase' ? VASES : DECOR).slice().sort((x, y) => goodsLevel(x.id) - goodsLevel(y.id)).forEach(s => { const lv = goodsLevel(s.id), own = G.owns(s.id) && (goodsPrice(s.id) > 0 || lv <= L); if (lv > L + 3 && !own) return; const c = card(s.id, '', { off: !own && lv > L, seal: own ? '' : lv > L ? opens(lv) : seal(goodsPrice(s.id)), sold: !own }); if (tab === 'vase') c.setAttribute('aria-pressed', s.id === a.B.vase.id); row.append(c); });
  }
  // The papers, with what the bouquet would sell for in each. A heart marks those that suit its flowers.
  const HEART = svg('<path d="M12 20C2 13 3 5 8 5c2 0 3.300 1 4 2.500C12.700 6 14 5 16 5c5 0 6 8-4 15z"/>');
  function swatches(row, L, its) { for (const id in PAPERS) { const p = PAPERS[id], own = G.home.attic.papers.includes(id), lock = !own && p.level > L, b = document.createElement('button'); if (p.level > L + 3 && !own) continue; b.className = 'card' + (lock ? ' off' : ''); b.dataset.id = id; b.innerHTML = `<div class="photo"><i class="pp ${p.pattern || ''}" style="--c:${p.c[0]};--i:${p.ink || p.c[0]};--rb:${p.c[2]}"></i></div><span>${p.name}</span>${lock ? opens(p.level) : own ? '' : seal(p.price)}${suits(id, G.stems(its)) ? `<i class="fits" role="img" aria-label="It suits your flowers">${HEART}</i>` : ''}<small>${lock ? '' : `sells for ${G.price(its, id)}`}</small>`; b.setAttribute('aria-pressed', G.wrap === id); row.append(b); } }
  function friends(row) { for (const f of FOLK) { const b = document.createElement('button'), left = G.resting(f.id); b.className = 'card face' + (left ? ' off' : ''); b.dataset.id = f.id; b.innerHTML = `<div class="photo"><img src="${faces[f.id]}" alt=""></div><span>${f.name.split(' ').pop()}</span>${left ? `<small>in ${clock(left)}</small>` : `<small class="pals" role="img" aria-label="Friendship ${G.hearts(f.id)} of 5">${[0, 1, 2, 3, 4].map(i => `<i${i < G.hearts(f.id) ? ' class="on"' : ''}>${HEART}</i>`).join('')}</small>`}`; row.append(b); } }
  const noFlowers = () => { const n = note('No flowers yet. The ones you pick wait here, always fresh.'), b = document.createElement('button'); b.className = 'pill'; b.dataset.grow = 1; b.textContent = 'To the greenhouse'; n.append(b); return n; };
  const note = t => { const p = document.createElement('p'); p.className = 'none'; p.textContent = t; return p; };
  function benchTap(t, e) { // returns true when the garden has dealt with it
    if (inRoom(tab)) { deco.pickCard(tab, t.dataset.id); return true; } if (atCart()) { stall.pick(t); return true; } if (inTea()) { brew(t.dataset.id); return true; } if (inWrap()) { gifting ? giveTo(t.dataset.id) : pickPaper(t.dataset.id); return true; }
    const turn = e.target.dataset.turn; if (turn) { const n = Math.min(byId[turn].pal.length, G.colours(turn)); seedCol[turn] = ((seedCol[turn] || 0) + 1) % n; a.toast(name(turn) + ' in ' + byId[turn].pal[seedCol[turn]].name.toLowerCase() + '.'); a.snd.tick(); refresh(); return true; }
    if (t.dataset.grow) { a.tray(false); go('plots'); return true; }
    if (tab === 'plots') { sow(t.dataset.id); return true; } return !offer(t.dataset.id);
  }
  // May this vase or decoration be used? If not yet bought, ask.
  function offer(id) { if (seedOf[id] || !id || (G.owns(id) && (goodsPrice(id) || goodsLevel(id) <= G.level))) return true; const lv = goodsLevel(id), c = goodsPrice(id); if (lv > G.level) a.toast(`${name(id)} opens at level ${lv}.`); else question(`${name(id)} for ${COIN}${c}?`, G.coins >= c ? 'Buy it' : `You have ${G.coins}`, () => { if (G.buy(id)) { a.snd.vase(); vaseById[id] ? a.useVase(id) : a.add(id); done(); } }, G.coins < c); return false; }
  function take(id, col) { if (!seedOf[id]) return offer(id); if (G.stock(id, col, items()) > 0) return true; a.toast(`No ${name(id).toLowerCase()} left. Grow some more in the greenhouse.`); return false; }
  function go(t, up = upper) { const was = placeFor(tab), before = upper, floor = inRoom(t) ? Math.min(up, tall()) : 0; upper = floor; const next = placeFor(t); upper = before; if (!on || next !== was) { a.dissolve(); aimed = [0, 0]; if (inRoom(tab)) { deco.leave(); if (!inRoom(t)) G.seat(); } } upper = floor; gifting = false; trying = null; stall.leave(); if (!isCart(t) && !(t === 'shop' && atCart())) street.jump(1); if (onTable(t)) tableTab = t; tab = t === 'table' ? tableTab : t; putAway(); a.tray(false); stillFor = ''; if (tab === 'shop' || tab === 'letters' || busyIn() || inRoom(tab)) prepareShop(a.R(), G.home), stall.prepare(); if (inWrap() && G.wrap) needPaper(a.R(), G.wrap); if (tab === 'shop') { caller = null; stall.start(); } if (tab === 'shop' && !a.store.get('told-deco', 0)) { a.store.set('told-deco', 1); a.toast('This little shop is yours. Tap the room to decorate it.', 4200); } labels.forEach(b => { delete b.dataset.h; }); quiet(); a.select(null); a.showWish(false); a.clearPetals(); refresh(); $('shelfRow').scrollLeft = 0; if (tab === 'plots' && !Object.keys(G.picked).length && !G.pots.some(Boolean)) a.toast('Tap an empty pot to plant a flower in it.'); }

  /* ---------- drawing ---------- */
  function aim(w, h, R, side, bench, closer) {
    for (const k of [0, 1]) lean[k] += (aimed[k] - lean[k]) * (1 - Math.exp(-step * 7.7)); const f = { w, h, wide: side, bench: a.inset(), top: .10, closer, big: G.home.big, tall: tall() }; if (atCart()) { view = { x: CART_AT[0], half: setCam(R, 'cart', f, lean, CART_AT[0]) }; return; }
    if (inRoom(tab) || busyIn()) { const x = inWrap() ? clamp(benchSpot(G.home.attic, 0)[0], -1.1, 1.1) : 0; view = { x, half: setCam(R, inWrap() ? 'wrap' : indoors() ? 'room' : 'shop', f, lean, x), lot: !!G.home.big, off: 0 }; return; }
    if (tab !== 'plots') return walkStreet(R, { ...f, bench, top: .075 });
    const dt = step; step = 0; up += ((side || !a.trayOpen() ? 0 : .07) - up) * (1 - Math.exp(-dt * 10)); // an open tray lifts the view, so the front bed stays in sight
    view.x = hall.step(dt); view.half = setCam(R, 'greenhouse', { w, h, wide: side, bench: bench + up, top: .075, closer }, lean, view.x); if (walks()) hall.range(true); else { const r = max(0, ALL - view.half); hall.range(false, -r, r); } drawBays();
  }
  // The street: a phone shows the shop or the flower cart beside it, a wide screen both of them.
  function walkStreet(R, f) {
    const dt = step; step = 0; const half = setCam(R, 'shop', f, lean, 0), lot = !!G.home.big, was = street.walks; if (lot && half < 6.9) street.range(true); else street.range(false, 0, 0); if (was !== street.walks) { street.jump(1); refresh(); }
    const x = street.step(dt), off = street.walks ? clamp(x / CART_AT[0]) : 0; view = { x: lot && !street.walks ? -2.3 : x, half, lot, walks: street.walks, off }; if (view.x) view.half = setCam(R, 'shop', { ...f, off }, lean, view.x); drawBays();
  }
  // Walking along the greenhouse. A phone shows one place at a time and stops at each. A wide screen shows them all.
  const { abs, max } = Math, walks = () => view.half < 5.2;
  function visit(b) { const w = path(), was = w.at; if (b !== was) { a.tray(false); quiet(); } w.visit(b); if (inShop() && w.at !== was) refresh(); else drawLabels(true); }
  function settle() { const w = path(), b = w?.release(); if (b == null) return; a.snd.tick(); visit(b); w.keep(); } // let go: on to the next place, or back to this one
  function roll(d) { const b = path()?.roll(d); if (b != null) visit(b); }
  // Dots tell where you are, and which place has something in bloom or to collect.
  const dots = BAYS.map((n, b) => { const e = document.createElement('button'); e.onclick = () => { a.snd.tick(); a.tray(false); visit(b); }; $('bays').append(e); return e; });
  function drawBays() {
    const box = $('bays'), w = on && path(), names = inShop() ? ['Flower cart', 'Shop'] : BAYS; box.hidden = !w || (inShop() ? !view.lot || !w.walks : !walks()); if (box.hidden) return; const at = w.near, news = inShop() ? [stall.calls(), G.boughtCount() + G.tipCount()] : blooms; box.setAttribute('aria-label', inShop() ? 'Places in the street' : 'Places in the greenhouse');
    dots.forEach((e, b) => { const off = b >= names.length; if (e.hidden !== off) e.hidden = off; if (off) return; if (e.title !== names[b]) { e.title = names[b]; e.setAttribute('aria-label', names[b]); } const k = (b === at ? 'here' : '') + (b !== at && news[b] ? ' new' : ''); if (e.className === k) return; e.className = k; if (b === at) e.setAttribute('aria-current', true); else e.removeAttribute('aria-current'); });
  }
  let blooms = [0, 0, 0];
  // Lean to look around the shelves. The view stays where it is left, within reason.
  const turn = (dx, dy) => {
    const w = path(); if (w && (w.walks || w.hi > w.lo + .1)) { if (w.pull(-dx * 2 * view.half / innerWidth, dx, dy)) dy = 0; dx = 0; }
    aimed = [clamp(aimed[0] - dx * .0016, -.30, .30), clamp(aimed[1] + dy * .0012, -.07, .22)];
  };
  const pin = (b, q) => { const at = `${((q[0] * .5 + .5) * innerWidth).toFixed(1)}px ${((.5 - q[1] * .5) * innerHeight).toFixed(1)}px`; if (b.at !== at) b.style.translate = b.at = at; }; // moved without a new page layout
  // Lettering on a wooden sign, as large as its board allows. P: the middle of the board, wide: its width, sub: a level or a price, tall: the most a letter may measure.
  function lettering(b, VP, P, wide, name, sub, tall = .30) {
    const q = xform(VP, P), html = `${name}<small>${sub}</small>`, unit = (xform(VP, [P[0] + 1, P[1], P[2]])[0] - q[0]) * innerWidth / 2, size = Math.min(tall, wide * .90 / (name.length * .56)) * unit; pin(b, q); if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; } b.className = 'plot sign'; const px = Math.max(7, size).toFixed(1) + 'px'; if (b.style.fontSize !== px) b.style.fontSize = px;
  }
  const cost = (level, price) => G.level < level ? 'Level ' + level : COIN + price;
  function drawLabels(force) {
    const box = $('plotLabels'); box.hidden = !plots() || reading(); if (box.hidden) return; const VP = a.R().cam.VP;
    stall.labels(VP, inShop() || atCart()); if (inRoom(tab)) { labels.forEach(b => { b.hidden = true; }); return deco.draw(VP); }
    if (inShop() || busyIn()) return shopLabels(VP, force);
    if (force || performance.now() - clockT >= 400) blooms = BAYS.map((_, n) => GROUND.filter((g, i) => g.bay === n && (G.ready(i) || canOpen(i))).length);
    labels.forEach((b, i) => {
      const sale = G.forSale(i), shut = gate(i); const off = !shows(i) || !inView(view, GROUND[i].bay); if (b.hidden !== off) b.hidden = off; if (off) return; if (shut && G.closed(i) > G.level) { const [x, y, z] = shut.tag; b.setAttribute('aria-label', `Open the ${CORNER[kindOf(i)]}, from level ${G.closed(i)}`); return lettering(b, VP, [x, y + .07, z], 1.9, kindOf(i) === 'bed' ? 'Soil bins' : 'Potting corner', 'Level ' + G.closed(i), .25); } b.style.fontSize = ''; pin(b, xform(VP, (shut || GROUND[i]).tag)); if (!force && performance.now() - clockT < 400) return;
      const p = G.pots[i], rd = p && G.ready(i), html = sale ? `${shut ? 'Open' : '+'} ${COIN}${G.plotPrice(i)}` : !p ? '' : rd ? sticker('i-' + p.id) : p.wet ? clock(G.left(i)) : `${DROP}${clock(G.left(i))}`; if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; } b.className = 'plot' + (rd ? ' ready' : html ? '' : ' bare') + (i === bed && a.trayOpen() ? ' bed' : '') + (sale && G.coins < G.plotPrice(i) ? ' far' : ''); b.setAttribute('aria-label', shut ? `Open the ${CORNER[kindOf(i)]}` : sale ? { pot: 'Add a pot', bed: 'Add a soil bin', basket: 'Hang a basket' }[kindOf(i)] : !p ? `${{ pot: 'Pot', bed: 'Soil bin', basket: 'Basket' }[kindOf(i)]} ${i - KINDS[kindOf(i)].from + 1}, empty` : rd ? `Pick ${name(p.id)}` : `${name(p.id)}, ${clock(G.left(i))} left${p.wet ? '' : ', tap to water'}`);
    });
    if (force || performance.now() - clockT >= 400) clockT = performance.now();
  }
  function shopLabels(VP, force) {
    const now = Date.now(), slow = !force && performance.now() - clockT < 400, gone = atCart() || (view.walks && view.off > .6); labels.forEach((b, i) => { if (gone) { b.hidden = true; return; }
      if (i === WRAPLABEL) return wrapLabel(b, VP, slow); if (i > PLOTSIGN || busyIn()) return upLabel(b, i, VP, slow, now); const plot = i === SPOTS && !G.home.big, next = i === G.places; b.hidden = !plot && (i >= SPOTS || i > G.places || (next && G.widens())); if (b.hidden) return; if (plot) { b.setAttribute('aria-label', `Make the shop bigger${G.level < WIDER ? ', from level ' + WIDER : ''}`); return lettering(b, VP, [PLOT[0], PLOT[1], PLOT[2] + .03], 1.42, 'Bigger shop', cost(WIDER, SPOT_PRICE[SMALL - FREE_SPOTS])); } b.style.fontSize = ''; const s = standSpot(i), q = xform(VP, [s[0], s[1] + (G.bought(i, now) ? .95 : .4), s[2] + .3]); pin(b, q); if (slow) return; const d = G.shop[i], sold = G.bought(i, now), html = next ? (G.coins >= G.spotPrice() ? `+ ${COIN}${G.spotPrice()}` : '') : sold ? `${COIN}${d.price}` : '';
      if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; } b.className = 'plot' + (sold ? ' ready sold' : html ? '' : ' bare'); b.setAttribute('aria-label', next ? 'Make room for one more bouquet' : !d ? `Place ${i + 1}, free` : sold ? `Collect ${d.price} coins` : `Bouquet for ${d.price} coins, ${clock(d.end - now)} until a buyer comes`);
    }); if (!slow) clockT = performance.now();
  }
  // Upstairs: the sign of the tea room, then its teapot and its guests.
  function upLabel(b, i, VP, slow, now) {
    const was = b.hidden, room = G.home.up, dy = inTea() ? 0 : STOREY, seat = room && i >= SEATLABEL && seats[i - SEATLABEL], g = seat && G.tea.guests.find(g => g.seat === i - SEATLABEL && now > g.at), sign = i === POTLABEL && !room; b.hidden = i <= PLOTSIGN || inWrap() || (sign ? !G.home.big : i !== POTLABEL && !g); if (b.hidden) return; if (was) slow = false;
    if (sign) { b.setAttribute('aria-label', `Build a tea room${G.level < TEA.level ? ', from level ' + TEA.level : ''}`); return lettering(b, VP, [TEASIGN[0], TEASIGN[1], TEASIGN[2] + .07], 1.78, 'Tea room', cost(TEA.level, TEA.price)); } b.style.fontSize = '';
    const P = g ? guestSpot(seat, dy) : potSpot(room, dy), { pot } = G.tea, tip = g && G.tipped(g, now), dry = !g && !pot && G.thirsty(); pin(b, xform(VP, [P[0], P[1] + (tip ? 1.2 : dry ? 1.15 : .3), P[2]])); if (slow) return;
    const html = tip ? `${COIN}${g.tip}` : dry ? sticker('f-teapot') : ''; if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; } b.className = 'plot' + (tip ? ' ready sold' : dry ? ' ready' : ' bare');
    b.setAttribute('aria-label', !g ? pot ? `Teapot, ${pot.cups} cups of ${TEAS[pot.id][0].toLowerCase()}` : 'Teapot, empty' : tip ? `Collect a tip of ${g.tip} coins from ${folkById[g.who].name}` : g.end ? `${folkById[g.who].name}, drinking tea` : `${folkById[g.who].name}, waiting for tea`);
  }
  // The attic: its sign on the roof, then the wrapping table. The paper shows itself there while a bouquet is waiting to be wrapped.
  function wrapLabel(b, VP, slow) {
    const was = b.hidden, room = G.home.attic; b.hidden = inTea() || !G.home.up; if (b.hidden) return; if (was) slow = false; if (!room) { b.setAttribute('aria-label', `Open the wrapping room${G.level < WRAP.level ? ', from level ' + WRAP.level : ''}`); return lettering(b, VP, [ATTICSIGN[0], ATTICSIGN[1], ATTICSIGN[2] + .07], 1.78, 'Wrapping room', cost(WRAP.level, WRAP.price)); } b.style.fontSize = ''; const P = benchSpot(room, inWrap() ? 0 : floorOf(ATTIC)), call = inShop() && loose() && !G.wrap; pin(b, xform(VP, [P[0], P[1] + (call ? .9 : .4), P[2]])); if (slow) return;
    const html = call ? sticker('f-paper') : ''; if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; } b.className = 'plot' + (call ? ' ready' : ' bare'); b.setAttribute('aria-label', call ? 'Wrap your bouquet' : 'Wrapping table');
  }
  let seats = []; // of the tea room, found afresh for every picture
  function addGuests(now) {
    seats = G.home.up?.seats || []; if (!G.home.up || inRoom(tab) || inWrap()) return []; const dy = inTea() ? 0 : STOREY, up = G.home.up; for (const g of G.tea.guests) if (seats[g.seat]) guest(stage, g, seats[g.seat], up, (now - g.at) / 1000, null, dy, now / 1000);
    went = went.filter(w => { const t = (now - w.at) / 1000; if (t > leaveTime(w.seat, up)) return false; guest(stage, w.g, w.seat, up, 99, t, dy, now / 1000); return true; }); return [...G.tea.guests, ...went.map(w => w.g)].map(g => g.who);
  }
  function shopBatches(now) {
    const deciding = inRoom(tab), room = indoors(), far = atCart() || inShop() ? view.x + view.half * 1.12 < -3.2 : false, sees = x => atCart() || inShop() ? abs(x - view.x) < view.half * 1.12 + .6 : true, // far: the rooms are out of sight, sees: is this place in the picture
      home = deciding ? deco.shown() : inTea() ? G.home.up : inWrap() ? cleared(G.home.attic) : G.home; dress(a.R(), home); addShop(stage, home, { open: room, held: room && deciding ? deco.held() : null, sign: !deciding, far }); groups = []; const busy = far ? [] : addGuests(now), piece = b => showpiece(b, a.needVase, id => needPaper(a.R(), id)), show = (b, at, size, yaw = piece(b).g.yaw) => sees(at[0]) && groups.push({ ...piece(b).g, yaw, place: [...at, size] });
    const byGuest = new Set(busy), shoppers = new Set(); // shoppers: who will come for a bouquet, but may stop at the cart before
    const walks = (k, who, end, b) => { const o = piece(b), s = showSpot(k, home.items, home.big).size; return deciding ? null : buyer(stage, k, who, (now - end) / 1000, { ...o, size: o.size * s }, home); };
    if (inWrap()) { if (items().length) { const b = onBench(), t = Math.min(1, (performance.now() - wrapT) / 450); show(b, benchSpot(home, 0), piece(b).size * 1.3 * (1 + .09 * Math.sin(t * Math.PI * 2) * (1 - t))); groups[0].lod = 1; } }
    else if (!room && !deciding && !far && G.home.attic) { const dy = floorOf(ATTIC); if (G.wrap && loose()) { const b = onBench(); show(b, benchSpot(G.home.attic, dy), piece(b).size * .8); } if (caller === null) caller = callIn(busy); if (caller && !busy.includes(caller.id) && !G.shop.some(s => s?.who === caller.id && s.end - now < COME * 1000)) { visitor(stage, caller.id, caller.at, dy, now / 1000); busy.push(caller.id); } }
    if (!(home.big > 1)) G.shop.forEach((s, k) => { if (!s) return; busy.push(s.who); if (!byGuest.has(s.who)) shoppers.add(s.who); const t = (now - s.end) / 1000, { at: P, size } = showSpot(k, home.items, home.big), off = walks(k, s.who, s.end, s.b); if (t < 0) show(s.b, P, piece(s.b).size * size); else { if (off) show(s.b, off.at, off.size, off.yaw); stage.add('coins', upright([P[0], P[1] + .05, P[2] + .1], [0, 0, 0].map(() => [1, 1, 1]), { scale: 1.2 })); if (!sales[k]) { sales[k] = true; a.snd.vase(); a.burst([P[0], P[1] + 1.1, P[2] + .3], ['#f08a98', '#f8c0c4', '#ffd76a'].map(lin), 12); a.toast(`${folkById[s.who].name} takes it home for ${s.price} coins.`); badge(); } } });
    if (!(home.big > 1)) leaving = leaving.filter(l => { if ((now - l.end) / 1000 > GO) return false; const off = walks(l.k, l.who, l.end, l.b); if (off) { busy.push(l.who); show(l.b, off.at, off.size, off.yaw); } return true; }); if (!room) { const soon = w => G.shop.some(s => s?.who === w && abs(s.end - now - 12500) < 25500), near = [...busy.filter(w => !shoppers.has(w) || soon(w)), ...(caller ? [caller.id] : [])]; busy.push(...stall.add(stage, now, deciding ? null : near)); if (!deciding) passer(stage, now, busy); } const out = stage.batches(); folk = out.some(b => b.id.startsWith('head:')); const aside = inShop() && view.walks && view.off < .2; for (const b of out) if (byId[b.id]) b.lod = 1; else b.lod = aside && /^(tree|cart:)/.test(b.id) ? 2 : undefined; return out; // at the edge of the picture, the cart and its tree are drawn lightly
  }
  // While the attic is open somebody is usually up there, admiring the papers. Chosen anew with every visit to the shop.
  let caller = null; function callIn(busy) { const room = G.home.attic, x = benchSpot(room, 0)[0], at = [[x + .95, -.35], [x - 1.15, -.35], [x + .5, .2], [x - .5, .2], [-1.6, .3], [1.6, .3], [0, .9]].find(p => abs(p[0]) < 1.75 && way(room.items, ATTIC, p, p, .34) === 1), l = FOLK.filter(f => !busy.includes(f.id) && !G.shop.some(s => s?.who === f.id)); return at && l.length ? { id: l[Math.floor(Math.random() * l.length)].id, at } : undefined; }
  // What would hide the wrapping table is left out while you work there.
  let cut = null; const cleared = room => { const b = room.items.find(o => o.id === 'wrapping'), key = JSON.stringify(room.items); if (cut?.key !== key || cut.room !== room) cut = { key, room, items: room.items.filter(o => !(o.z > b.z + .5 && abs(o.x - b.x) < 1.5 && ['fern', 'monstera', 'lamp', 'bookcase', 'crate', 'bucket', 'armchair', 'sofa', 'chair'].includes(o.id))) }; return Object.assign(Object.create(room), { items: cut.items }); };
  let groups = null, folk = false; // folk: is anybody walking about in the shop
  function batches(time, dt) {
    step = dt;    if (tab !== 'plots' && isReady()) { stage.clear(); return shopBatches(Date.now()); } groups = null;
    stage.clear(); if (isReady()) { addGreenhouse(stage, view, { shelves: Math.ceil(G.open / 3), next: G.open < 9 && G.open % 3 === 0 && shows(G.open), bins: G.beds > 0, corner: G.hung > 0 }); addPlots(stage, view, i => G.usable(i), i => !gate(i) && shows(i), i => pop[i]); }
    for (let i = 0; i < PLOTS; i++) {
      const ghost = G.forSale(i); if (!shows(i) || gate(i) || !inView(view, GROUND[i].bay)) continue; pop[i] = Math.min(1, pop[i] + dt * 2.4); const s = spot(i), sq = 1 + .10 * Math.sin(pop[i] * Math.PI * 2) * (1 - pop[i]), p = G.pots[i]; if (kindOf(i) === 'pot') stage.add('planter', upright(s, ghost ? PALE : CLAY, { scale: (ghost ? .8 : .96) * sq, twist: i * 1.7 })); if (!p || ghost) continue;
      crop(stage.add, i, p.id, p.col, G.growth(i), yieldOf(i), time);
    }
    const out = stage.batches(); for (const b of out) b.lod = 1; return out; // from this far away, lighter flowers will do
  }
  const from = (ray, p) => { const v = p.map((x, n) => x - ray.o[n]), t = v[0] * ray.d[0] + v[1] * ray.d[1] + v[2] * ray.d[2]; return Math.hypot(...v.map((x, n) => x - ray.d[n] * t)); }; // how far a ray passes from a point
  const nearBox = ray => { const [x, , z] = MAILBOX(G.home.big); return from(ray, [x, 1.15, z]) < .55; };
  function pickUp(ray) { if (atCart()) return -1; const room = G.home.up, dy = inTea() ? 0 : STOREY, attic = G.home.attic; if (room && !inTea()) { const P = attic ? benchSpot(attic, inWrap() ? 0 : floorOf(ATTIC)) : ATTICSIGN; for (const y of attic ? inWrap() ? [-.4, .3, .9, 1.4] : [-.3, .4] : [0]) if (from(ray, [P[0], P[1] + y, P[2]]) < .75) return WRAPLABEL; if (inWrap()) return -1; } if (!room) return G.home.big && inShop() && from(ray, TEASIGN) < .8 ? POTLABEL : -1; let best = -1, bd = .62; const P = potSpot(room, dy), d = from(ray, [P[0], P[1] + .3, P[2]]); if (d < bd) { bd = d; best = POTLABEL; } for (const g of G.tea.guests) { const s = seats[g.seat]; if (!s || Date.now() < g.at) continue; const [x, y, z] = guestSpot(s, dy); for (const q of [-.2, .5]) { const d = from(ray, [x, y + q, z]); if (d < bd) { bd = d; best = SEATLABEL + g.seat; } } } return best; }
  function pickShop(ray) { const up = pickUp(ray); if (up >= 0) return up; let best = -1, bd = .62; if (!G.home.big && from(ray, PLOT) < .7) return SPOTS; for (let i = 0; i <= Math.min(G.places, SPOTS - 1); i++) { if (i === G.places && G.widens()) break; const s = standSpot(i), d = from(ray, [s[0], s[1] + (G.shop[i] ? .55 : .25), s[2]]); if (d < bd) { bd = d; best = i; } } return best; }
  function pick(ray) { if (inShop()) return pickShop(ray); if (busyIn()) return pickUp(ray); let best = -1, bd = 1e9; GROUND.forEach((g, i) => { if (!shows(i) || !inView(view, g.bay)) return; if (gate(i)) { const p = gate(i).tag, v = [p[0] - ray.o[0], p[1] + .3 - ray.o[1], p[2] - ray.o[2]], t = v[0] * ray.d[0] + v[1] * ray.d[1] + v[2] * ray.d[2]; if (Math.hypot(...v.map((x, n) => x - ray.d[n] * t)) < 1.1 && t < bd) { bd = t; best = i; } return; } for (const dx of g.kind === 'bed' ? [-1, -.5, 0, .5, 1] : [0]) for (const y of [.45, 1.3]) { if (y > 1 && !G.pots[i]) continue; const s = g.at, v = [s[0] + dx * (g.hw || 0) - ray.o[0], s[1] + y - ray.o[1], s[2] - ray.o[2]], t = v[0] * ray.d[0] + v[1] * ray.d[1] + v[2] * ray.d[2], d = Math.hypot(...v.map((x, n) => x - ray.d[n] * t)); if (d < (g.kind === 'bed' ? .55 : .72) && t < bd) { bd = t; best = i; } } }); return best; }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && on) refresh(); });
  return { calm: () => tab === 'plots' ? pop.every(p => p === 1) : !folk && !inRoom(tab), moving: () => !!path()?.moving, start, leave, waiting, plots, reading, take, bench, benchTap, go, menu, main, mainTap, trayClosed() { stall.closed(); if (gifting) { gifting = false; if (on && inWrap()) a.drawBench(); } if (bed >= 0) { bed = -1; if (on && G) drawLabels(true); } }, aim, turn, settle, roll, step: d => { const w = path(); if (w) w.walks ? visit(w.at + d) : roll(d * 100); }, batches, drawLabels, light: (look, calm) => ({ ...setLight(tab === 'plots' ? 'greenhouse' : atCart() ? 'cart' : indoors() ? 'room' : 'shop', look, calm, view, tall()), glide: path()?.way || 0, groups }), prepared: isReady, place: () => placeFor(tab), onTable: () => onTable(tab), tabs: () => inRoom(tab) ? ROOMTABS : TABLE, heading: () => atCart() ? stall.heading() : inTea() ? 'What shall we brew?' : inWrap() ? gifting ? 'Who is it for?' : 'Which paper?' : '', inRoom: () => inRoom(tab), deco, changed() { if (!ready()) G.wrap = null; save(); drawWish(); $('toWrap').hidden = !(onTable(tab) && G.home.attic && loose()); if (tab !== 'plots') a.drawBench(); if (ready() && !G.letter(G.pin) && !a.store.get('sellhint', 0)) { a.store.set('sellhint', 1); a.toast('Lovely. Tap the house, then Shop, to sell it.', 4000); } }, tapRay(r) { if (inRoom(tab)) return deco.tap(r); if (inShop() && nearBox(r)) { a.snd.tick(); return go('letters'); } const i = pick(r); if (i >= 0) return tap(i); const c = inShop() || atCart() ? stall.under(r) : null; if (c != null) return stall.tap(c); if (busyIn()) return a.tray(false); if (!inShop()) return; const n = floors().findIndex(f => f && deco.inRoom(r, f)); if (n >= 0) decorate(n); }, over: r => reading() ? false : inRoom(tab) ? deco.over(r) : pick(r) >= 0 || ((inShop() || atCart()) && stall.under(r) != null) || (inShop() && (nearBox(r) || floors().some(f => f && deco.inRoom(r, f)))), still: look => reading() && isReady() && stillFor === look, after: (cv, look) => { if (reading()) backdrop(cv, look); }, resized() { stillFor = ''; }, get on() { return on; }, get tab() { return tab; }, get G() { return G; } };
}
