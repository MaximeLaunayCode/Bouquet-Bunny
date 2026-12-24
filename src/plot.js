// The growing game: pots on the table, seeds, requests, coins. It borrows the bouquet, the bench and the camera from main.js.
import { Garden, SEEDS, seedOf, PLOTS, KINDS, kindOf, yieldOf, timeOf, costOf, BEAMS_PER_LEVEL, COLOUR_EVERY, SPOTS, SMALL, FREE_SPOTS, SPOT_PRICE, WIDER, LEAST, need, clock, goodsLevel, goodsPrice, TEA, TEAS } from './grow.js';
import { STOREY } from './decor.js';
import { byId, vaseById, upright, VASES, DECOR } from './library.js';
import { Stage, CLAY, tuft, addGreenhouse, addPlots, crop, inView, addShop, setCam, setLight, ALL, PLOTS as GROUND, GATES, BAYS, bayX, showSpot, PLOT, MAILBOX, dress, prepare, prepareShop, isReady, showpiece, buyer, passer, guest, leaveTime, guestSpot, potSpot, TEASIGN, COME, GO } from './scenes.js';
import { clamp, lerp, smooth, lin, xform } from './math.js';

const $ = id => document.getElementById(id), svg = (p, c = '') => `<svg viewBox="0 0 24 24" class="${c}" aria-hidden="true">${p}</svg>`;
const COIN = '<i class="coin"></i>', BEAM = '<i class="coin sun"></i>';
const DROP = svg('<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" fill="#6fb3e8"/>', 'coin');
const LOCK = svg('<path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>', 'coin'), TICK = svg('<path d="m5 12.500 4.500 4.500L19 7.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>', 'coin');
const GOLD = ['#ffcf57', '#ffe08a', '#fff2c0'].map(lin), BOUQUET = '<svg viewBox="0 0 64 64"><path d="M32 58 20 32M32 58l12-26M32 58V28" stroke="#7f9f63" stroke-width="3" fill="none" stroke-linecap="round"/><g stroke="#fff6" stroke-width="1"><circle cx="18" cy="24" r="10" fill="#ef9aa6"/><circle cx="46" cy="24" r="10" fill="#b9a0dc"/><circle cx="32" cy="17" r="11" fill="#f8cf6a"/></g><g fill="#fff8"><circle cx="18" cy="24" r="4"/><circle cx="46" cy="24" r="4"/><circle cx="32" cy="17" r="4"/></g><path d="M25 41h14l-2 5h-10z" fill="#d95c73"/></svg>', BOW = '<svg viewBox="0 0 64 64"><g fill="#e27a8b" stroke="#c75a6e" stroke-width="1.500" stroke-linejoin="round"><path d="M30 30 20 56l8-3 4 6 4-6 8 3-10-26z"/><path d="M32 28C20 10 6 14 8 26s14 12 24 2zM32 28c12-18 26-14 24-2s-14 12-24 2z" fill="#ee93a0"/><circle cx="32" cy="28" r="6"/></g></svg>', PALE = ['#d8bb95', '#e6c39a', '#edd0ac'].map(lin), WATER_C = ['#6fb3e8', '#8cc8f4', '#c4e6ff'].map(lin);
import { photo, seal, sticker } from './scrapbook.js';
import { createDecor, ROOMTABS } from './decorate.js';
import { folkById } from './folk.js';
import { holdCard, envelopeHTML, fetchEnvelopes, platesOf, cover, faces } from './cardview.js';
// The places you can be in, as the menu shows them. The table's tray has its own small tabs.
const PLACES = [['plots', 'Greenhouse'], ['table', 'Bouquet'], ['shop', 'Shop'], ['letters', 'Letters']];
export const TABLE = [['stems', 'Flowers'], ['extras', 'Extras'], ['vase', 'Vase'], ['ribbon', 'Ribbon']];
const onTable = t => TABLE.some(x => x[0] === t), inRoom = t => ROOMTABS.some(x => x[0] === t);
const PLOTSIGN = SPOTS, POTLABEL = SPOTS + 1, SEATLABEL = SPOTS + 2; // what the labels in the shop stand for, after the places for bouquets: the sign of the bigger shop, the teapot or its sign, and the guests

export function createPlot(a) { // a: what main.js lends us
  let G = null, on = false, tab = 'plots', seedCol = {}, clockT = 0, stage = new Stage(), lean = [0, 0], aimed = [0, 0], pop = Array(PLOTS).fill(1), labels = [], ask = null;
  let upper = false, went = [], chimed = new Set(); // upper: decorating the tea room and not the shop; went: guests on their way out; chimed: tips that were announced
  const placeFor = t => onTable(t) ? 'table' : t === 'house' ? 'front' : inRoom(t) ? upper ? 'upper' : 'room' : t; // house colours are chosen looking at its front. 'tea' is the tea room, open to make tea
  const items = () => a.B.save().items, plots = () => on && !onTable(tab), inShop = () => tab === 'shop', inTea = () => tab === 'tea', indoors = () => ['room', 'upper', 'tea'].includes(placeFor(tab)), tall = () => !!G.home.up, reading = () => tab === 'letters', name = id => (byId[id] || vaseById[id]).name, many = (id, k) => { const n = name(id).toLowerCase(); return k + ' ' + (k === 1 || /s$|s’|grass|wheat|lavender|eucalyptus|fern|olive|breath|cotton|branch|leaf|blossom/.test(n) ? n : /y$/.test(n) ? n.replace(/y$/, /[aeiou]y$/.test(n) ? 'ys' : 'ies') : n + 's'); };
  const save = () => { if (!on) return; G.b = a.B.save(); G.look = a.look(); a.store.set('garden', G.save()); };
  const standSpot = i => showSpot(i, G.home.items, G.home.big).at, spot = i => inShop() ? standSpot(i) : GROUND[i].at, ready = () => on && G.stems(items()).length >= LEAST;
  let known = new Set(), held = null, stillFor = '', sales = [], tableTab = 'stems', bed = -1, leaving = []; // leaving: buyers still on their way out after their coins were taken
  let bay = 1, walk = 0, walkTo = 0, speed = 0, step = 0, seen = 0, up = 0, view = { x: 0, half: 3 }, drag = null; // where the visitor stands in the greenhouse, and where they are heading
  for (let i = 0; i < PLOTS; i++) { const b = document.createElement('button'); b.className = 'plot'; b.onclick = () => tap(i); $('plotLabels').append(b); labels.push(b); }

  // The sign of a corner that is still closed, and what can be seen of place i: yours, a closed corner's sign, or the next one once half its price is saved.
  const gate = i => G.forSale(i) && G.closed(i) ? GATES[kindOf(i)] : null, shows = i => G.usable(i) || (G.forSale(i) && (!!gate(i) || G.coins >= G.plotPrice(i) / 2)), CORNER = { bed: 'soil bins', basket: 'potting corner' };
  const canOpen = i => gate(i) && G.level >= G.closed(i) && G.coins >= G.plotPrice(i);

  /* ---------- entering and leaving ---------- */
  function start() { G = new Garden(a.store.get('garden', null)); on = true; tab = 'shop'; prepareShop(a.R(), G.home); document.body.classList.add('growing'); a.restore(G.b || { vase: 'flute', vc: 0, rb: 'rose', items: [] }); a.setLook(G.look, true); a.room(prepare); fetchEnvelopes(); refresh(); const n = G.readyCount(), c = G.boughtCount(), m = G.unread(); known = new Set(G.mail().map(l => l.id)); sales = G.shop.map((s, k) => G.bought(k)); upper = false; went = []; chimed = new Set(G.tea.guests.filter(g => G.tipped(g))); a.toast(!G.given && m ? 'Nora wrote to you. Tap the letter box to read it.' : c ? (c === 1 ? 'A bouquet found a home while you were away.' : c + ' bouquets found a home while you were away.') : n ? (n === 1 ? 'Something bloomed while you were away.' : 'Your greenhouse bloomed while you were away.') : G.given || Object.keys(G.picked).length ? 'Welcome back to your shop.' : 'Your flowers grow in the greenhouse. The button is below.'); }
  function leave() { putAway(); save(); on = false; drawBays(); deco.leave(); $('decorate').hidden = $('toPlots').hidden = $('done').hidden = $('cosy').hidden = $('storey').hidden = true; $('bHome').hidden = false; document.body.classList.remove('growing', 'plots', 'decor', 'brewing'); quiet(); $('letters').hidden = $('coins').hidden = $('face').hidden = true; document.body.classList.remove('reading'); }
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
    if (!G.upstairs()) return openTea(); if (i === POTLABEL) return makeTea(); const g = G.tea.guests.find(g => g.seat === i - SEATLABEL), seat = G.home.up.seats[i - SEATLABEL]; if (!g || !seat) return; const who = folkById[g.who].name;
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
  function display(i = G.shop.findIndex((s, k) => !s && k < G.places)) {
    if (i < 0) return a.toast('Every place is taken. Someone will come by soon.'); if (!ready()) return a.toast(`A bouquet needs ${LEAST} stems or more.`); const b = a.B.save(), s = G.display(i, b); if (!s) return; if (!inShop()) a.dissolve(); sales[i] = false; a.fresh(); tab = 'shop'; prepareShop(a.R(), G.home); const at = standSpot(i); done(); a.burst([at[0], at[1] + .9, at[2]], ['#f5b1b4', '#fff2dc', '#f7c65e'].map(lin), 10); a.snd.place(3); a.toast(G.flattered(b.items) >= .3 ? `On display for ${s.price} coins. It suits your wallpaper.` : `On display for ${s.price} coins.`);
  }
  function tap(i) {
    if (reading()) return; if (inShop()) return tapShop(i); if (inTea()) return tapUp(i); if (!shows(i)) return; const at = spot(i), kind = kindOf(i);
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
  function fly(i, text) { const e = document.createElement('b'); e.className = 'fly'; e.textContent = text; [e.style.left, e.style.top] = labels[i].at.split(' '); $('plotLabels').append(e); setTimeout(() => e.remove(), 1500); }
  let askNo = null; const quiet = () => { $('ask').hidden = true; document.body.classList.remove('asking'); const f = askNo; askNo = null; f?.(); };
  // no: what to do when it is turned down, or left for something else
  function question(html, yes, fn, off, no) { a.tray(false); a.showWish(false); document.body.classList.add('asking'); $('askText').innerHTML = html; const b = $('askYes'); b.innerHTML = yes; b.disabled = !!off; ask = fn; askNo = no; $('ask').hidden = false; }
  $('askYes').onclick = () => { askNo = null; quiet(); ask?.(); }; $('askNo').onclick = quiet;

  /* ---------- decorating ---------- */
  const deco = createDecor(a, { G: () => G, done: () => done(), question, quiet, home: () => placeFor(tab) === 'upper' ? G.home.up : G.home, front: () => placeFor(tab) === 'front', open: () => { if (inRoom(tab)) a.tray(true); }, coin: COIN, opens: lv => opens(lv) });
  $('decorate').innerHTML = `${sticker('f-armchair')}<span>Decorate</span>`; const decorate = (up = false) => { a.snd.start(); a.snd.tick(); go('furn', up); deco.enter(); a.tray(true); };
  const STAIRS = '<path d="M4 20h4v-4h4v-4h4V8h4"/>'; $('storey').onclick = () => { a.snd.tick(); go(tab === 'house' ? 'furn' : tab, !upper); deco.enter(); a.tray(true); };
  $('decorate').onclick = () => decorate(); $('toPlots').innerHTML = `${sticker('t-plots')}<span>Greenhouse</span>`; $('toPlots').onclick = () => { a.snd.start(); a.snd.tick(); go('plots'); }; $('done').onclick = () => { a.snd.tick(); go('shop'); };

  /* ---------- progress ---------- */
  function done(levels) { G.host(); save(); refresh(); if (levels?.length) levelUp(levels); }
  function levelUp(l) {
    const L = l[l.length - 1], fresh = [...SEEDS.filter(s => l.includes(s.level)), ...[...VASES, ...DECOR].filter(v => l.includes(goodsLevel(v.id)))]; $('lvN').textContent = 'Level ' + L; const box = $('lvNew'); box.textContent = '';
    for (const s of fresh) { const d = document.createElement('div'); d.className = 'card'; d.innerHTML = photo(s.id, name(s.id) + (seedOf[s.id] ? ' seeds' : '')); box.append(d); } $('lvText').innerHTML = `${BEAM} ${l.length * BEAMS_PER_LEVEL} sunbeam${l.length > 1 ? 's' : ''} for you` + (fresh.length ? ', and something new:' : '.') + ['bed', 'basket'].filter(k => l.includes(KINDS[k].level) && !G[KINDS[k].open]).map(k => `<br>You can open the ${CORNER[k]} in the greenhouse now.`).join('') + (l.includes(TEA.level) && !tall() ? `<br>You can build a tea room above your ${G.home.big ? '' : 'bigger '}shop now.` : ''); a.snd.vase(); setTimeout(() => $('levelUp').open || $('levelUp').showModal(), 500);
  }
  function refresh() {
    if (!on) return; document.body.classList.toggle('plots', plots()); document.body.classList.toggle('decor', inRoom(tab)); document.body.classList.toggle('brewing', inTea()); $('decorate').hidden = $('toPlots').hidden = !inShop(); $('cosy').hidden = !inRoom(tab); $('done').hidden = $('bHome').hidden = false; $(inRoom(tab) || inTea() ? 'bHome' : 'done').hidden = true; const s = $('storey'); s.hidden = !inRoom(tab) || !tall(); if (!s.hidden) { s.innerHTML = svg(upper && tab !== 'house' ? STAIRS + '<path d="M13 20h7v-5M20 20l-6-6" class="way"/>' : STAIRS + '<path d="M4 4h7v5M4 11l7-7" class="way"/>'); s.title = upper && tab !== 'house' ? 'Downstairs' : 'Upstairs'; s.setAttribute('aria-label', s.title); } $('plotLabels').classList.toggle('small', inShop() || inTea()); $('purse').innerHTML = `<span class="lv" style="--p:${Math.round(G.xp / need(G.level) * 100)}%" title="Level ${G.level}">${seal(G.level)}</span><span>${COIN}${G.coins}</span><span>${BEAM}${G.beams}</span>`; $('purse').setAttribute('aria-label', `Level ${G.level}, ${G.coins} coins, ${G.beams} sunbeams`);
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
  const news = () => ({ plots: G.readyCount(), shop: G.boughtCount() + G.tipCount(), letters: G.unread(), table: 0 });
  function badge() { const b = $('bHome'), w = on ? news() : {}, n = Object.keys(w).reduce((s, k) => s + (k === (inTea() ? 'shop' : placeFor(tab)) ? 0 : w[k]), 0); if (n) b.dataset.n = n; else delete b.dataset.n; const g = $('toPlots'); if (w.plots) g.dataset.n = w.plots; else delete g.dataset.n; g.setAttribute('aria-label', w.plots ? `Greenhouse, ${w.plots} in bloom` : 'Greenhouse'); }
  function menu() {
    const w = news(), here = onTable(tab) ? 'table' : tab, busy = G.pots.filter(Boolean).length - w.plots, sell = ready() && !G.letter(G.pin), sold = G.boughtCount(), tips = G.tipCount(), out = G.shop.filter(Boolean).length - sold, stems = G.stems(items()).length;
    const sub = { plots: w.plots ? `${w.plots} in bloom` : busy ? `${busy} growing` : 'Plant something', table: G.letter(G.pin) ? `For ${folkById[G.letter(G.pin).who].name}` : stems ? `${stems} stem${stems > 1 ? 's' : ''}` : 'An empty vase', shop: sold ? `${sold} sold` : tips ? `${tips} tip${tips > 1 ? 's' : ''} upstairs` : sell ? `Sell yours for ${G.price(items())}` : out ? `${out} on display` : 'Nothing on display', letters: w.letters ? `${w.letters} new` : 'No new post' };
    return PLACES.map(([id, n]) => ({ id, name: n, sub: id === here ? 'You are here' : sub[id], n: id === here ? 0 : w[id], on: id === here }));
  }
  // The big button at the bottom of each place.
  const main = () => onTable(tab) ? ['t-flowers', 'Add'] : inRoom(tab) ? ['f-armchair', 'Furniture'] : inTea() ? ['f-teapot', 'Brew'] : inShop() && ready() ? ['t-table', 'Display'] : ['t-table', 'Arrange'];
  function mainTap() { if (inRoom(tab) || inTea()) return a.tray(true); if (inShop() && ready()) return display(); go('stems'); if (!items().length) a.tray(true); }
  // The post keeps coming while you do other things.
  setInterval(() => { if (!on || document.hidden) return; const fresh = G.mail().filter(l => !known.has(l.id)); fresh.forEach(l => known.add(l.id)); if (fresh.length) { a.snd.tick(); if (!onTable(tab)) a.toast(`${fresh[0].kind === 'thanks' ? 'A thank-you card' : 'A letter'} from ${folkById[fresh[0].who].name} has arrived.`); } if (!inRoom(tab)) { const n = G.tea.guests.length; G.host(); if (G.tea.guests.length !== n) save(); } for (const g of G.tea.guests) if (G.tipped(g) && !chimed.has(g)) { chimed.add(g); if (inShop() || inTea()) a.snd.pick(); } badge(); if (reading() && !held) drawLetters(); }, 1500);
  // Behind the letters stands the shop, out of focus: one small picture of it, so nothing has to be drawn while you read.
  function backdrop(cv, look) { const k = $('blur'), w = 54; k.width = w; k.height = Math.round(w * cv.height / cv.width); const x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; const m = document.createElement('canvas'); m.width = w * 4; m.height = k.height * 4; m.getContext('2d').drawImage(cv, 0, 0, m.width, m.height); x.drawImage(m, 0, 0, w, k.height); stillFor = look; }

  /* ---------- bench ---------- */
  // o: sold (still to buy), off (cannot be used now), dot (a colour), col, seal: price or count
  const opens = lv => seal(`${LOCK}Level ${lv}`, 'count lock');
  function card(id, text, o = {}) { const b = document.createElement('button'); b.className = 'card' + (o.off ? ' off' : ''); b.dataset.id = id; b.innerHTML = photo(id, name(id)) + (text ? `<small>${text}</small>` : '') + (o.seal || ''); if (o.dot) { const d = document.createElement('i'); d.className = 'dot'; d.style.background = o.dot; b.append(d); } if (o.col != null) b.dataset.col = o.col; if (o.sold) b.dataset.need = 1; return b; }
  function bench(row) {
    if (inRoom(tab)) return deco.bench(row, tab);
    const L = G.level, its = items();
    if (tab === 'tea') for (const id in TEAS) { const lv = seedOf[id].level, n = G.free(id, its), lock = lv > L, on = G.tea.pot?.id === id, fan = TEAS[id][1]; if (lv > L + 3) continue; const c = card(id, on ? `${G.tea.pot.cups} cup${G.tea.pot.cups > 1 ? 's' : ''} left` : lock ? '' : n < TEA.stems ? `you have ${n}` : `${TEA.stems} stems`, { off: lock || (!on && n < TEA.stems), seal: lock ? opens(lv) : fan ? `<img class="fan" src="${faces[fan]}" alt="${folkById[fan].name} loves it">` : '' }); c.setAttribute('aria-pressed', on); row.append(c); }
    if (tab === 'plots') SEEDS.filter(s => s.level <= L + 2).forEach(s => { const cost = costOf(s, Math.max(0, bed)), col = seedCol[s.id] || 0, p = byId[s.id].pal, n = Math.min(p.length, G.colours(s.id)), lock = s.level > L; const c = card(s.id, `${cost ? '' : 'free, '}${clock(timeOf(s, Math.max(0, bed)))}`, { off: lock || cost > G.coins, seal: lock ? opens(s.level) : cost ? seal(cost) : '', dot: n > 1 && (p[col].s || p[col].c[1]) }); if (n > 1 && !lock) { const d = c.querySelector('.dot'); d.dataset.turn = s.id; d.title = 'Change colour'; } row.append(c); });
    if (tab === 'stems') { const l = Object.keys(G.have).filter(k => G.have[k] > 0); l.forEach(k => { const [id, c] = k.split(':'), n = G.stock(id, +c, its), p = byId[id].pal[+c] || byId[id].pal[0]; row.append(card(id, '', { off: n < 1, seal: seal(n, 'count'), col: +c, dot: +c ? p.s || p.c[1] : '' })); }); if (!l.length) { const n = note('No flowers yet. The ones you pick wait here, always fresh.'), b = document.createElement('button'); b.className = 'pill'; b.dataset.grow = 1; b.textContent = 'To the greenhouse'; n.append(b); row.append(n); } }
    if (tab === 'extras' || tab === 'vase') (tab === 'vase' ? VASES : DECOR).slice().sort((x, y) => goodsLevel(x.id) - goodsLevel(y.id)).forEach(s => { const lv = goodsLevel(s.id), own = G.owns(s.id) && (goodsPrice(s.id) > 0 || lv <= L); if (lv > L + 3 && !own) return; const c = card(s.id, '', { off: !own && lv > L, seal: own ? '' : lv > L ? opens(lv) : seal(goodsPrice(s.id)), sold: !own }); if (tab === 'vase') c.setAttribute('aria-pressed', s.id === a.B.vase.id); row.append(c); });
  }
  const note = t => { const p = document.createElement('p'); p.className = 'none'; p.textContent = t; return p; };
  function benchTap(t, e) { // returns true when the garden has dealt with it
    if (inRoom(tab)) { deco.pickCard(tab, t.dataset.id); return true; } if (inTea()) { brew(t.dataset.id); return true; }
    const turn = e.target.dataset.turn; if (turn) { const n = Math.min(byId[turn].pal.length, G.colours(turn)); seedCol[turn] = ((seedCol[turn] || 0) + 1) % n; a.toast(name(turn) + ' in ' + byId[turn].pal[seedCol[turn]].name.toLowerCase() + '.'); a.snd.tick(); refresh(); return true; }
    if (t.dataset.grow) { a.tray(false); go('plots'); return true; }
    if (tab === 'plots') { sow(t.dataset.id); return true; } return !offer(t.dataset.id);
  }
  // May this vase or decoration be used? If not yet bought, ask.
  function offer(id) { if (seedOf[id] || !id || (G.owns(id) && (goodsPrice(id) || goodsLevel(id) <= G.level))) return true; const lv = goodsLevel(id), c = goodsPrice(id); if (lv > G.level) a.toast(`${name(id)} opens at level ${lv}.`); else question(`${name(id)} for ${COIN}${c}?`, G.coins >= c ? 'Buy it' : `You have ${G.coins}`, () => { if (G.buy(id)) { a.snd.vase(); vaseById[id] ? a.useVase(id) : a.add(id); done(); } }, G.coins < c); return false; }
  function take(id, col) { if (!seedOf[id]) return offer(id); if (G.stock(id, col, items()) > 0) return true; a.toast(`No ${name(id).toLowerCase()} left. Grow some more in the greenhouse.`); return false; }
  function go(t, up = upper) { const was = placeFor(tab), before = upper; upper = up && tall() && inRoom(t); const next = placeFor(t); upper = before; if (!on || next !== was) { a.dissolve(); aimed = [0, 0]; if (inRoom(tab)) { deco.leave(); if (!inRoom(t)) G.seat(); } } upper = up && tall() && inRoom(t); if (onTable(t)) tableTab = t; tab = t === 'table' ? tableTab : t; putAway(); a.tray(false); stillFor = ''; if (tab === 'shop' || tab === 'letters' || inTea() || inRoom(tab)) prepareShop(a.R(), G.home); if (tab === 'shop' && !a.store.get('told-deco', 0)) { a.store.set('told-deco', 1); a.toast('This little shop is yours. Tap the room to decorate it.', 4200); } labels.forEach(b => { delete b.dataset.h; }); quiet(); a.select(null); a.showWish(false); a.clearPetals(); refresh(); $('shelfRow').scrollLeft = 0; if (tab === 'plots' && !Object.keys(G.picked).length && !G.pots.some(Boolean)) a.toast('Tap an empty pot to plant a flower in it.'); }

  /* ---------- drawing ---------- */
  function aim(w, h, R, side, bench, closer) { for (const k of [0, 1]) lean[k] += (aimed[k] - lean[k]) * (1 - Math.exp(-step * 7.7)); if (inRoom(tab) || inTea()) return void setCam(R, indoors() ? 'room' : 'shop', { w, h, wide: side, bench: a.inset(), top: .10, closer, big: G.home.big, tall: tall() }, lean); if (tab !== 'plots') return void setCam(R, 'shop', { w, h, wide: side, bench, top: .075, closer, big: G.home.big, tall: tall() }, lean);
    const dt = step; step = 0; up += ((side || !a.trayOpen() ? 0 : .07) - up) * (1 - Math.exp(-dt * 10)); // an open tray lifts the view, so the front bed stays in sight
    if (!drag) { const t = walks() ? walkTo : clamp(walkTo, -room(), room()); const d = walk - t, c = speed + GLIDE * d, e = Math.exp(-GLIDE * dt); walk = t + (d + c * dt) * e; speed = (speed - GLIDE * c * dt) * e; if (abs(walk - t) < .002 && abs(speed) < .02) { walk = t; speed = 0; } } if (dt) pace = (walk - seen) / dt; seen = walk; view.x = walk; view.half = setCam(R, 'greenhouse', { w, h, wide: side, bench: bench + up, top: .075, closer }, lean, walk); drawBays(); }
  // Walking along the greenhouse. A phone shows one place at a time and stops at each. A wide screen shows them all.
  const { abs, round } = Math, walks = () => view.half < 5.2, room = () => Math.max(0, walks() ? bayX(2) : ALL - view.half);
  const GLIDE = 9; let pace = 0; // a soft spring: it sets off with the finger's speed and slows down without a jolt. pace: how fast the view is moving now
  function visit(b) { b = clamp(b, 0, 2); if (b !== bay) { a.tray(false); quiet(); } bay = b; walkTo = bayX(bay); drawLabels(true); }
  function settle() { // let go: on to the next place, or back to this one
    if (!drag) return; const d = drag; drag = null; if (!walks()) { walkTo = walk; return; } const v = performance.now() - d.t < 90 ? d.v : 0; speed = v * 1000; const on = walk + v * 180 - bayX(d.bay); a.snd.tick(); visit(abs(on) > .22 * bayX(2) ? d.bay + Math.sign(on) : d.bay); const most = GLIDE * abs(walkTo - walk); speed = speed * (walkTo - walk) > 0 ? clamp(speed, -most, most) : 0;
  }
  let rolled = 0; function roll(d) { if (tab !== 'plots' || abs(d) < 4) return; if (!walks()) { walkTo = clamp(walkTo + d * .01, -room(), room()); return; } const now = performance.now(); if (now - rolled > 420) visit(bay + Math.sign(d)); rolled = now; }
  // Three dots tell where you are, and which place has something in bloom.
  const dots = BAYS.map((n, b) => { const e = document.createElement('button'); e.setAttribute('aria-label', n); e.onclick = () => { a.snd.tick(); a.tray(false); visit(b); }; $('bays').append(e); return e; });
  function drawBays() { const box = $('bays'); box.hidden = !(on && tab === 'plots' && walks()); if (box.hidden) return; const at = round(walk / bayX(2)) + 1; dots.forEach((e, b) => { const k = (b === at ? 'here' : '') + (b !== at && blooms[b] ? ' new' : ''); if (e.className === k) return; e.className = k; if (b === at) e.setAttribute('aria-current', true); else e.removeAttribute('aria-current'); }); }
  let blooms = [0, 0, 0];
  // Lean to look around the shelves. The view stays where it is left, within reason.
  const turn = (dx, dy) => {
    if (tab === 'plots' && room() > .05) { const now = performance.now(), m = -dx * 2 * view.half / innerWidth; drag ||= { bay, t: now, v: 0, x: 0, y: 0 }; drag.x += abs(dx); drag.y += abs(dy); if (drag.x > drag.y) dy = 0; const over = abs(walk + m) > room() ? .3 : 1, dt = Math.max(1, now - drag.t); walk += m * over; drag.v = drag.v * .5 + m / dt * .5; drag.t = now; dx = 0; }
    aimed = [clamp(aimed[0] - dx * .0016, -.30, .30), clamp(aimed[1] + dy * .0012, -.07, .22)];
  };
  const pin = (b, q) => { const at = `${((q[0] * .5 + .5) * innerWidth).toFixed(1)}px ${((.5 - q[1] * .5) * innerHeight).toFixed(1)}px`; if (b.at !== at) b.style.translate = b.at = at; }; // moved without a new page layout
  function drawLabels(force) {
    const box = $('plotLabels'); box.hidden = !plots() || reading(); if (box.hidden) return; const VP = a.R().cam.VP;
    if (inRoom(tab)) { labels.forEach(b => { b.hidden = true; }); return deco.draw(VP); }
    if (inShop() || inTea()) return shopLabels(VP, force);
    if (force || performance.now() - clockT >= 400) blooms = BAYS.map((_, n) => GROUND.filter((g, i) => g.bay === n && (G.ready(i) || canOpen(i))).length);
    labels.forEach((b, i) => {
      const sale = G.forSale(i), shut = gate(i); const off = !shows(i) || !inView(view, GROUND[i].bay); if (b.hidden !== off) b.hidden = off; if (off) return; pin(b, xform(VP, (shut || GROUND[i]).tag)); if (!force && performance.now() - clockT < 400) return;
      const p = G.pots[i], rd = p && G.ready(i), html = shut && G.closed(i) > G.level ? `Level ${G.closed(i)}` : sale ? `${shut ? 'Open' : '+'} ${COIN}${G.plotPrice(i)}` : !p ? '' : rd ? sticker('i-' + p.id) : p.wet ? clock(G.left(i)) : `${DROP}${clock(G.left(i))}`; if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; } b.className = 'plot' + (rd ? ' ready' : html ? '' : ' bare') + (i === bed && a.trayOpen() ? ' bed' : '') + (sale && (G.closed(i) > G.level || G.coins < G.plotPrice(i)) ? ' far' : ''); b.setAttribute('aria-label', shut ? `Open the ${CORNER[kindOf(i)]}${G.closed(i) > G.level ? ', from level ' + G.closed(i) : ''}` : sale ? { pot: 'Add a pot', bed: 'Add a soil bin', basket: 'Hang a basket' }[kindOf(i)] : !p ? `${{ pot: 'Pot', bed: 'Soil bin', basket: 'Basket' }[kindOf(i)]} ${i - KINDS[kindOf(i)].from + 1}, empty` : rd ? `Pick ${name(p.id)}` : `${name(p.id)}, ${clock(G.left(i))} left${p.wet ? '' : ', tap to water'}`);
    });
    if (force || performance.now() - clockT >= 400) clockT = performance.now();
  }
  function shopLabels(VP, force) {
    const now = Date.now(), slow = !force && performance.now() - clockT < 400; labels.forEach((b, i) => {
      if (i > PLOTSIGN || inTea()) return upLabel(b, i, VP, slow, now); const plot = i === SPOTS && !G.home.big, next = i === G.places; b.hidden = !plot && (i >= SPOTS || i > G.places || (next && G.widens())); if (b.hidden) return; const s = plot ? PLOT : standSpot(i), q = xform(VP, plot ? s : [s[0], s[1] + (G.bought(i, now) ? .95 : .4), s[2] + .3]); pin(b, q); if (slow) return; const d = G.shop[i], sold = G.bought(i, now), html = plot ? `Bigger shop<small>${G.level < WIDER ? 'Level ' + WIDER : COIN + SPOT_PRICE[SMALL - FREE_SPOTS]}</small>` : next ? (G.coins >= G.spotPrice() ? `+ ${COIN}${G.spotPrice()}` : '') : sold ? `${COIN}${d.price}` : '';
      if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; } b.className = 'plot' + (sold ? ' ready sold' : plot ? ' sign' : html ? '' : ' bare'); b.setAttribute('aria-label', plot ? `Make the shop bigger${G.level < WIDER ? ', from level ' + WIDER : ''}` : next ? 'Make room for one more bouquet' : !d ? `Place ${i + 1}, free` : sold ? `Collect ${d.price} coins` : `Bouquet for ${d.price} coins, ${clock(d.end - now)} until a buyer comes`);
    }); if (!slow) clockT = performance.now();
  }
  // Upstairs: the sign of the tea room, then its teapot and its guests.
  function upLabel(b, i, VP, slow, now) {
    const was = b.hidden, room = G.home.up, dy = inTea() ? 0 : STOREY, seat = room && i >= SEATLABEL && seats[i - SEATLABEL], g = seat && G.tea.guests.find(g => g.seat === i - SEATLABEL && now > g.at), sign = i === POTLABEL && !room; b.hidden = i <= PLOTSIGN || (sign ? !G.home.big : i !== POTLABEL && !g); if (b.hidden) return; if (was) slow = false;
    const P = sign ? TEASIGN : g ? guestSpot(seat, dy) : potSpot(room, dy), { pot } = G.tea, tip = g && G.tipped(g, now), dry = !sign && !g && !pot && G.thirsty(); pin(b, xform(VP, sign ? [P[0], P[1] + .05, P[2] + .1] : [P[0], P[1] + (tip ? 1.2 : dry ? 1.15 : .3), P[2]])); if (slow) return;
    const html = sign ? `Tea room<small>${G.level < TEA.level ? 'Level ' + TEA.level : COIN + TEA.price}</small>` : tip ? `${COIN}${g.tip}` : dry ? sticker('f-teapot') : ''; if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; } b.className = 'plot' + (sign ? ' sign' : tip ? ' ready sold' : dry ? ' ready' : ' bare');
    b.setAttribute('aria-label', sign ? `Build a tea room${G.level < TEA.level ? ', from level ' + TEA.level : ''}` : !g ? pot ? `Teapot, ${pot.cups} cups of ${TEAS[pot.id][0].toLowerCase()}` : 'Teapot, empty' : tip ? `Collect a tip of ${g.tip} coins from ${folkById[g.who].name}` : g.end ? `${folkById[g.who].name}, drinking tea` : `${folkById[g.who].name}, waiting for tea`);
  }
  let seats = []; // of the tea room, found afresh for every picture
  function addGuests(now) {
    seats = G.home.up?.seats || []; if (!G.home.up || inRoom(tab)) return []; const dy = inTea() ? 0 : STOREY, up = G.home.up; for (const g of G.tea.guests) if (seats[g.seat]) guest(stage, g, seats[g.seat], up, (now - g.at) / 1000, null, dy, now / 1000);
    went = went.filter(w => { const t = (now - w.at) / 1000; if (t > leaveTime(w.seat, up)) return false; guest(stage, w.g, w.seat, up, 99, t, dy, now / 1000); return true; }); return [...G.tea.guests, ...went.map(w => w.g)].map(g => g.who);
  }
  function shopBatches(now) {
    const deciding = inRoom(tab), room = indoors(), home = deciding ? deco.shown() : inTea() ? G.home.up : G.home; dress(a.R(), home); addShop(stage, home, { open: room, held: room && deciding ? deco.held() : null, sign: !deciding }); groups = []; const busy = addGuests(now), piece = b => showpiece(b, a.needVase), show = (b, at, size, yaw = piece(b).g.yaw) => groups.push({ ...piece(b).g, yaw, place: [...at, size] });
    const walks = (k, who, end, b) => { const o = piece(b), s = showSpot(k, home.items, home.big).size; return deciding ? null : buyer(stage, k, who, (now - end) / 1000, { ...o, size: o.size * s }, home); };
    if (home.big !== 2) G.shop.forEach((s, k) => { if (!s) return; busy.push(s.who); const t = (now - s.end) / 1000, { at: P, size } = showSpot(k, home.items, home.big), off = walks(k, s.who, s.end, s.b); if (t < 0) show(s.b, P, piece(s.b).size * size); else { if (off) show(s.b, off.at, off.size, off.yaw); stage.add('coins', upright([P[0], P[1] + .05, P[2] + .1], [0, 0, 0].map(() => [1, 1, 1]), { scale: 1.2 })); if (!sales[k]) { sales[k] = true; a.snd.vase(); a.burst([P[0], P[1] + 1.1, P[2] + .3], ['#f08a98', '#f8c0c4', '#ffd76a'].map(lin), 12); a.toast(`${folkById[s.who].name} takes it home for ${s.price} coins.`); badge(); } } });
    if (home.big !== 2) leaving = leaving.filter(l => { if ((now - l.end) / 1000 > GO) return false; const off = walks(l.k, l.who, l.end, l.b); if (off) { busy.push(l.who); show(l.b, off.at, off.size, off.yaw); } return true; }); if (!deciding && !room) passer(stage, now, busy); const out = stage.batches(); folk = out.some(b => b.id.startsWith('head:')); for (const b of out) if (byId[b.id]) b.lod = 1; return out;
  }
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
  function pickUp(ray) { const room = G.home.up, dy = inTea() ? 0 : STOREY; if (!room) return G.home.big && inShop() && from(ray, TEASIGN) < .8 ? POTLABEL : -1; let best = -1, bd = .62; const P = potSpot(room, dy), d = from(ray, [P[0], P[1] + .3, P[2]]); if (d < bd) { bd = d; best = POTLABEL; } for (const g of G.tea.guests) { const s = seats[g.seat]; if (!s || Date.now() < g.at) continue; const [x, y, z] = guestSpot(s, dy); for (const q of [-.2, .5]) { const d = from(ray, [x, y + q, z]); if (d < bd) { bd = d; best = SEATLABEL + g.seat; } } } return best; }
  function pickShop(ray) { const up = pickUp(ray); if (up >= 0) return up; let best = -1, bd = .62; if (!G.home.big && from(ray, PLOT) < .7) return SPOTS; for (let i = 0; i <= Math.min(G.places, SPOTS - 1); i++) { if (i === G.places && G.widens()) break; const s = standSpot(i), d = from(ray, [s[0], s[1] + (G.shop[i] ? .55 : .25), s[2]]); if (d < bd) { bd = d; best = i; } } return best; }
  function pick(ray) { if (inShop()) return pickShop(ray); if (inTea()) return pickUp(ray); let best = -1, bd = 1e9; GROUND.forEach((g, i) => { if (!shows(i) || !inView(view, g.bay)) return; if (gate(i)) { const p = gate(i).tag, v = [p[0] - ray.o[0], p[1] + .3 - ray.o[1], p[2] - ray.o[2]], t = v[0] * ray.d[0] + v[1] * ray.d[1] + v[2] * ray.d[2]; if (Math.hypot(...v.map((x, n) => x - ray.d[n] * t)) < 1.1 && t < bd) { bd = t; best = i; } return; } for (const dx of g.kind === 'bed' ? [-1, -.5, 0, .5, 1] : [0]) for (const y of [.45, 1.3]) { if (y > 1 && !G.pots[i]) continue; const s = g.at, v = [s[0] + dx * (g.hw || 0) - ray.o[0], s[1] + y - ray.o[1], s[2] - ray.o[2]], t = v[0] * ray.d[0] + v[1] * ray.d[1] + v[2] * ray.d[2], d = Math.hypot(...v.map((x, n) => x - ray.d[n] * t)); if (d < (g.kind === 'bed' ? .55 : .72) && t < bd) { bd = t; best = i; } } }); return best; }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && on) refresh(); });
  return { calm: () => tab === 'plots' ? pop.every(p => p === 1) : !folk && !inRoom(tab), moving: () => tab === 'plots' && abs(pace) > .5, start, leave, waiting, plots, reading, take, bench, benchTap, go, menu, main, mainTap, trayClosed() { if (bed >= 0) { bed = -1; if (on && G) drawLabels(true); } }, aim, turn, settle, roll, step: d => { if (tab === 'plots') walks() ? visit(bay + d) : roll(d * 100); }, batches, drawLabels, light: (look, calm) => ({ ...setLight(tab === 'plots' ? 'greenhouse' : indoors() ? 'room' : 'shop', look, calm, view, tall()), glide: abs(pace) > .02 ? Math.sign(pace) : 0, groups }), prepared: isReady, place: () => placeFor(tab), onTable: () => onTable(tab), tabs: () => inRoom(tab) ? ROOMTABS : TABLE, heading: () => inTea() ? 'What shall we brew?' : '', inRoom: () => inRoom(tab), deco, changed() { save(); drawWish(); if (tab !== 'plots') a.drawBench(); if (ready() && !G.letter(G.pin) && !a.store.get('sellhint', 0)) { a.store.set('sellhint', 1); a.toast('Lovely. Tap the house, then Shop, to sell it.', 4000); } }, tapRay(r) { if (inRoom(tab)) return deco.tap(r); if (inShop() && nearBox(r)) { a.snd.tick(); return go('letters'); } const i = pick(r); if (i >= 0) return tap(i); if (inTea()) return a.tray(false); if (!inShop()) return; if (deco.inRoom(r, G.home)) decorate(); else if (tall() && deco.inRoom(r, G.home.up)) decorate(true); }, over: r => reading() ? false : inRoom(tab) ? deco.over(r) : pick(r) >= 0 || (inShop() && (nearBox(r) || deco.inRoom(r, G.home) || (tall() && deco.inRoom(r, G.home.up)))), still: look => reading() && isReady() && stillFor === look, after: (cv, look) => { if (reading()) backdrop(cv, look); }, resized() { stillFor = ''; }, get on() { return on; }, get tab() { return tab; }, get G() { return G; } };
}
