// The growing game: pots on the table, seeds, requests, coins. It borrows the bouquet, the bench and the camera from main.js.
import { Garden, SEEDS, seedOf, POTS, BEAMS_PER_LEVEL, COLOUR_EVERY, SPOTS, LEAST, need, clock, goodsLevel, goodsPrice } from './grow.js';
import { byId, vaseById, upright, VASES, DECOR } from './library.js';
import { Stage, CLAY, tuft, addGreenhouse, addShop, setCam, setLight, potSpot, standSpot, prepare, prepareShop, isReady, showpiece, buyer, passer, COME, GO } from './scenes.js';
import { clamp, lerp, smooth, lin, xform } from './math.js';

const $ = id => document.getElementById(id), svg = (p, c = '') => `<svg viewBox="0 0 24 24" class="${c}" aria-hidden="true">${p}</svg>`;
const COIN = svg('<circle cx="12" cy="12" r="9" fill="#ffcf57" stroke="#d99a2b" stroke-width="1.6"/><path d="M12 7.500c2 1.500 2 3 0 4.500-2-1.500-2-3 0-4.500zM12 16.500c-2-1.500-2-3 0-4.500 2 1.500 2 3 0 4.500zM7.500 12c1.500-2 3-2 4.500 0-1.500 2-3 2-4.500 0zM16.500 12c-1.500 2-3 2-4.500 0 1.500-2 3-2 4.500 0z" fill="#e5a83a"/>', 'coin');
const DROP = svg('<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" fill="#6fb3e8"/>', 'coin'), BEAM = svg('<circle cx="12" cy="12" r="5" fill="#ffb92e"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" stroke="#f0a020" stroke-width="2" stroke-linecap="round"/>', 'coin');
const LOCK = svg('<path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>', 'coin'), TICK = svg('<path d="m5 12.500 4.500 4.500L19 7.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>', 'coin');
const GOLD = ['#ffcf57', '#ffe08a', '#fff2c0'].map(lin), PALE = ['#d8bb95', '#e6c39a', '#edd0ac'].map(lin), WATER_C = ['#6fb3e8', '#8cc8f4', '#c4e6ff'].map(lin);
import { folkById } from './folk.js';
// The places you can be in. The table has its own small tabs.
export const TABS = [['plots', 'Greenhouse'], ['table', 'Bouquet'], ['shop', 'Shop'], ['orders', 'Requests']], TABLE = [['stems', 'Stems'], ['extras', 'Extras'], ['vase', 'Vase']];
const onTable = t => TABLE.some(x => x[0] === t);

export function createPlot(a) { // a: what main.js lends us
  let G = null, on = false, tab = 'plots', seedCol = {}, clockT = 0, stage = new Stage(), lean = [0, 0], aimed = [0, 0], pop = Array(POTS).fill(1), labels = [], ask = null;
  const items = () => a.B.save().items, plots = () => on && (tab === 'plots' || tab === 'shop'), inShop = () => tab === 'shop', name = id => (byId[id] || vaseById[id]).name, many = (id, k) => { const n = name(id).toLowerCase(); return k + ' ' + (k === 1 || /s$|s’|grass|wheat|lavender|eucalyptus|fern|olive|breath|cotton|branch|leaf|blossom/.test(n) ? n : /y$/.test(n) ? n.replace(/y$/, /[aeiou]y$/.test(n) ? 'ys' : 'ies') : n + 's'); };
  const save = () => { if (!on) return; G.b = a.B.save(); G.look = a.look(); a.store.set('garden', G.save()); };
  const spot = i => inShop() ? standSpot(i) : potSpot(i), ready = () => on && G.stems(items()).length >= LEAST;
  let benchT = 0, sales = [], tableTab = 'stems', leaving = []; // leaving: buyers still on their way out after their coins were taken
  for (let i = 0; i < POTS; i++) { const b = document.createElement('button'); b.className = 'plot'; b.onclick = () => tap(i); $('plotLabels').append(b); labels.push(b); }

  /* ---------- entering and leaving ---------- */
  function start() { G = new Garden(a.store.get('garden', null)); on = true; tab = 'plots'; document.body.classList.add('growing'); a.restore(G.b || { vase: 'flute', vc: 0, rb: 'rose', items: [] }); a.setLook(G.look, true); a.room(prepare); refresh(); const n = G.readyCount(), c = G.boughtCount(); sales = G.shop.map((s, k) => G.bought(k)); a.toast(c ? (c === 1 ? 'A bouquet found a home while you were away.' : c + ' bouquets found a home while you were away.') : n ? (n === 1 ? 'A pot bloomed while you were away.' : n + ' pots bloomed while you were away.') : G.given || Object.keys(G.picked).length ? 'Welcome back to your greenhouse.' : 'Pick a seed to plant it. Daisies are always free.'); }
  function leave() { save(); on = false; document.body.classList.remove('growing', 'plots'); $('ask').hidden = true; }
  const waiting = () => { const d = a.store.get('garden', null); if (!d) return null; const g = new Garden(d); return { n: g.readyCount(), sold: g.boughtCount() }; };

  /* ---------- pots ---------- */
  function tapShop(i) {
    if (i > G.places) return; const at = standSpot(i), s = G.shop[i];
    if (i === G.places) { const c = G.spotPrice(); return question(`Make room for one more bouquet for ${COIN}${c}?`, G.coins >= c ? 'Make room' : `You have ${G.coins}`, () => { if (G.buySpot()) { a.snd.vase(); a.burst([at[0], at[1] + .6, at[2]], GOLD, 8); done(); } }, G.coins < c); }
    if (!s) return ready() ? display(i) : a.toast(`Make a bouquet of ${LEAST} stems or more, then put it here.`);
    if (G.bought(i)) { const r = G.collect(i), t = (Date.now() - r.end) / 1000; sales[i] = false; if (t < GO) leaving.push({ ...r, k: i }); a.burst([at[0], at[1] + .5, at[2]], GOLD, 12); a.snd.vase(); fly(i, `+${r.price}`); return done(r.levels); }
    if ((s.end - Date.now()) / 1000 < COME) return a.toast(`${folkById[s.who].name} is on the way to this one.`);
    question(`This bouquet sells for ${COIN}${s.price}. Take it apart and keep the stems?`, 'Take it back', () => { if (G.takeBack(i)) { a.snd.drop(); done(); } });
  }
  function display(i = G.shop.findIndex((s, k) => !s && k < G.places)) {
    if (i < 0) return a.toast('Every place is taken. Someone will come by soon.'); if (!ready()) return a.toast(`A bouquet needs ${LEAST} stems or more.`); const b = a.B.save(), s = G.display(i, b); if (!s) return; sales[i] = false; a.fresh(); tab = 'shop'; const at = standSpot(i); done(); a.burst([at[0], at[1] + .9, at[2]], ['#f5b1b4', '#fff2dc', '#f7c65e'].map(lin), 10); a.snd.place(3); a.toast(`On display for ${s.price} coins.`);
  }
  function tap(i) {
    if (inShop()) return tapShop(i); if (i > G.open) return; const at = spot(i);
    if (i === G.open) { const c = G.potPrice(); return question(`Add another pot for ${COIN}${c}?`, G.coins >= c ? 'Add pot' : `You have ${G.coins}`, () => { if (G.buyPot()) { pop[i] = 0; a.snd.vase(); a.burst([at[0], at[1] + .8, at[2]], ['#ffcf57', '#ffe08a', '#fff2c0'].map(lin), 8); done(); } }, G.coins < c); }
    const p = G.pots[i]; if (!p) return a.toast('This pot is empty. Pick a seed below.');
    if (G.ready(i)) { const r = G.harvest(i), pal = byId[r.id].pal[r.col].lin; pop[i] = 0; a.burst([at[0], at[1] + 1.5, at[2]], pal, 12); a.snd.place(i * 2); fly(i, '+' + many(r.id, r.n)); if (r.colour && byId[r.id].pal[G.colours(r.id) - 1]) a.toast(`New ${name(r.id).toLowerCase()} colour: ${byId[r.id].pal[G.colours(r.id) - 1].name.toLowerCase()}.`); done(r.levels); return; }
    if (G.water(i)) { a.burst([at[0], at[1] + 1.9, at[2]], WATER_C, 14, true); a.snd.pick(); fly(i, 'Growing faster'); return done(); }
    question(`${name(p.id)} blooms in ${clock(G.left(i))}. ${G.beams ? `Use a sunbeam ${BEAM} to finish it now?` : 'You get a sunbeam with every level.'}`, `Use one of ${G.beams}`, () => { if (G.shine(i)) { a.burst([at[0], at[1] + 1.4, at[2]], ['#ffb92e', '#ffd76a', '#fff2c0'].map(lin), 14); a.snd.vase(); done(); } }, !G.beams);
  }
  function sow(id) { const r = G.plant(id, seedCol[id] || 0), s = seedOf[id]; if (r.no) return a.toast(r.no === 'locked' ? `${name(id)} opens at level ${s.level}.` : r.no === 'full' ? 'Every pot is busy. Tap one to water it.' : `You need ${s.cost - G.coins} more coins. Daisies are free.`); pop[r.i] = .4; a.snd.drop(); a.burst([spot(r.i)[0], spot(r.i)[1] + 1.1, spot(r.i)[2]], CLAY.slice(0, 1).concat(CLAY.slice(0, 1), CLAY.slice(0, 1)), 6); done(); }
  function fly(i, text) { const e = document.createElement('b'); e.className = 'fly'; e.textContent = text; e.style.left = labels[i].style.left; e.style.top = labels[i].style.top; $('plotLabels').append(e); setTimeout(() => e.remove(), 1500); }
  function question(html, yes, fn, off) { $('askText').innerHTML = html; const b = $('askYes'); b.innerHTML = yes; b.disabled = !!off; ask = fn; $('ask').hidden = false; }
  $('askYes').onclick = () => { $('ask').hidden = true; ask?.(); }; $('askNo').onclick = () => { $('ask').hidden = true; };

  /* ---------- progress ---------- */
  function done(levels) { save(); refresh(); if (levels?.length) levelUp(levels); }
  function levelUp(l) {
    const L = l[l.length - 1], fresh = [...SEEDS.filter(s => l.includes(s.level)), ...[...VASES, ...DECOR].filter(v => l.includes(goodsLevel(v.id)))]; $('lvN').textContent = 'Level ' + L; const box = $('lvNew'); box.textContent = '';
    for (const s of fresh) { const d = document.createElement('div'), c = pic(s.id), n = document.createElement('span'); n.textContent = name(s.id) + (seedOf[s.id] ? ' seeds' : ''); d.append(c, n); box.append(d); } $('lvText').innerHTML = `${BEAM} ${l.length * BEAMS_PER_LEVEL} sunbeam${l.length > 1 ? 's' : ''} for you` + (fresh.length ? ', and something new:' : '.'); a.snd.vase(); setTimeout(() => $('levelUp').open || $('levelUp').showModal(), 500);
  }
  function refresh() {
    if (!on) return; document.body.classList.toggle('plots', plots()); $('purse').innerHTML = `<span class="lv" style="--p:${Math.round(G.xp / need(G.level) * 100)}%" title="Level ${G.level}"><i>${G.level}</i></span><span>${COIN}${G.coins}</span><span>${BEAM}${G.beams}</span>`; $('purse').setAttribute('aria-label', `Level ${G.level}, ${G.coins} coins, ${G.beams} sunbeams`);
    drawWish(); drawLabels(true); a.drawBench();
  }
  function drawWish() {
    const w = $('wish'), o = G.orders[G.pin]; w.hidden = !on || !onTable(tab) || !o; if (w.hidden) return; const st = G.check(o, items(), a.B.ribbonId), ok = st.every(s => s.ok);
    w.innerHTML = `<span><b>For ${o.who.replace(/^The/, 'the')}</b> ${o.want.map((x, i) => chip(x, st[i])).join('')}</span>${ok ? `<button class="pill">Give it ${COIN}${G.pays(o, items())}</button>` : ready() ? `<button class="pill quiet">To the shop ${COIN}${G.price(items())}</button>` : ''}`; const go = w.querySelector('button'); if (go) go.onclick = ok ? give : () => display();
  }
  const chip = (w, s) => `<em class="${s.ok ? 'ok' : ''}">${s.ok ? TICK : ''}${w.id ? many(w.id, w.k) : w.kinds ? w.kinds + ' different kinds' : w.ribbon ? 'a ribbon' : w.n + ' stems'}${s.ok || w.ribbon ? '' : ` <small>${s.n}/${s.k}</small>`}</em>`;
  function give() { const who = G.orders[G.pin].who, r = G.give(G.pin, items(), a.B.ribbonId); if (!r) return; finish(`${who} loves it. You earned ${r.pay} coins.`, r.levels); }
  function finish(text, levels) { a.fresh(); a.toast(text); tab = 'orders'; done(levels); }

  /* ---------- bench ---------- */
  const pic = id => { const s = a.thumbs[id], c = document.createElement('canvas'); c.width = s.width; c.height = s.height; c.className = s.className; c.getContext('2d').drawImage(s, 0, 0); return c; };
  function card(id, text, o = {}) { const b = document.createElement('button'), n = document.createElement('span'), m = document.createElement('small'); b.className = 'card' + (o.off ? ' off' : ''); b.dataset.id = id; b.style.setProperty('--tint', o.tint || '#fbefd7'); n.textContent = o.name || name(id); m.innerHTML = text; b.append(pic(id), n, m); if (o.dot) { const d = document.createElement('i'); d.className = 'dot'; d.style.background = o.dot; b.append(d); } if (o.col != null) b.dataset.col = o.col; if (o.sold) b.dataset.need = 1; return b; }
  function bench(row) {
    const L = G.level, its = items(), tint = i => a.tints[i % a.tints.length];
    if (tab === 'plots') SEEDS.filter(s => s.level <= L + 2).forEach((s, i) => { const col = seedCol[s.id] || 0, p = byId[s.id].pal, n = Math.min(p.length, G.colours(s.id)), lock = s.level > L; const c = card(s.id, lock ? `${LOCK}Level ${s.level}` : `${s.cost ? COIN + s.cost : 'Free'} · ${clock(s.time)}`, { off: lock || s.cost > G.coins, tint: tint(i), dot: n > 1 && (p[col].s || p[col].c[1]) }); if (n > 1 && !lock) { const d = c.querySelector('.dot'); d.dataset.turn = s.id; d.title = 'Change colour'; } row.append(c); });
    if (tab === 'stems') { const l = Object.keys(G.have).filter(k => G.have[k] > 0); l.forEach((k, i) => { const [id, c] = k.split(':'), n = G.stock(id, +c, its), p = byId[id].pal[+c] || byId[id].pal[0]; row.append(card(id, n + ' left', { off: n < 1, tint: tint(i), col: +c, dot: +c ? p.s || p.c[1] : '' })); }); if (!l.length) row.append(note('No stems yet. Harvest a pot and they will wait for you here, always fresh.')); }
    if (tab === 'extras' || tab === 'vase') (tab === 'vase' ? VASES : DECOR).slice().sort((x, y) => goodsLevel(x.id) - goodsLevel(y.id)).forEach((s, i) => { const lv = goodsLevel(s.id), own = G.owns(s.id); if (lv > L + 3) return; const c = card(s.id, lv > L ? `${LOCK}Level ${lv}` : own ? '' : COIN + goodsPrice(s.id), { off: lv > L, tint: tint(i), sold: !own || lv > L }); if (tab === 'vase') c.setAttribute('aria-pressed', s.id === a.B.vase.id); row.append(c); });
    if (tab === 'orders') { G.orders.forEach((o, k) => { const st = G.check(o, its, a.B.ribbonId), d = document.createElement('div'); d.className = 'order'; d.setAttribute('aria-current', k === G.pin); d.innerHTML = `<button class="go" data-pin="${k}"><b>${o.who}</b><q>${o.say}</q><p>${o.want.map((w, i) => chip(w, st[i])).join('')}</p></button><button class="swap" data-swap="${k}">Not this one</button><strong>${COIN}${o.pay}</strong>`; row.append(d); }); }
    if (tab === 'shop') { const put = (html, attr = '', on) => { const d = document.createElement('div'); d.className = 'order'; if (on) d.setAttribute('aria-current', true); d.innerHTML = `<button class="go" ${attr}>${html}</button>`; row.append(d); }, free = G.shop.findIndex((s, k) => !s && k < G.places);
      put(ready() ? `<b>Your bouquet</b><q>${free < 0 ? 'Every place is taken for now.' : 'Put it on display and see who falls for it.'}</q><p><em class="ok">${COIN}${G.price(its)}</em></p>` : `<b>Make a bouquet</b><q>Arrange ${LEAST} stems or more, then bring it here. Mixed bouquets sell for more.</q>`, ready() ? 'data-show="1"' : 'data-make="1"', ready() && free >= 0);
      G.shop.forEach((s, k) => { if (!s) return; const n = G.stems(s.b.items).length, b = G.bought(k); put(`<b>${b ? 'Sold to ' + folkById[s.who].name : n + ' stems on display'}</b><q>${b ? folkById[s.who].thanks[Math.floor(s.at / 1000) % 2] : 'A buyer will pass by in ' + clock(s.end - Date.now()) + '.'}</q><p><em class="${b ? 'ok' : ''}">${COIN}${s.price}</em></p>`, `data-spot="${k}"`); }); }
  }
  const note = t => { const p = document.createElement('p'); p.className = 'none'; p.textContent = t; return p; };
  function benchTap(t, e) { // returns true when the garden has dealt with it
    const turn = e.target.dataset.turn; if (turn) { const n = Math.min(byId[turn].pal.length, G.colours(turn)); seedCol[turn] = ((seedCol[turn] || 0) + 1) % n; a.toast(name(turn) + ' in ' + byId[turn].pal[seedCol[turn]].name.toLowerCase() + '.'); a.snd.tick(); refresh(); return true; }
    if (t.dataset.pin) { G.pin = +t.dataset.pin; a.snd.tick(); go('stems'); return true; } if (t.dataset.swap) { G.swap(+t.dataset.swap); a.snd.tick(); done(); return true; } if (t.dataset.show) { display(); return true; } if (t.dataset.make) { go('stems'); return true; } if (t.dataset.spot) { tapShop(+t.dataset.spot); return true; }
    if (tab === 'plots') { sow(t.dataset.id); return true; } return !offer(t.dataset.id);
  }
  // May this vase or decoration be used? If not yet bought, ask.
  function offer(id) { if (seedOf[id] || !id || (G.owns(id) && goodsLevel(id) <= G.level)) return true; const lv = goodsLevel(id), c = goodsPrice(id); if (lv > G.level) a.toast(`${name(id)} opens at level ${lv}.`); else question(`${name(id)} for ${COIN}${c}?`, G.coins >= c ? 'Buy it' : `You have ${G.coins}`, () => { if (G.buy(id)) { a.snd.vase(); vaseById[id] ? a.useVase(id) : a.add(id); done(); } }, G.coins < c); return false; }
  function take(id, col) { if (!seedOf[id]) return offer(id); if (G.stock(id, col, items()) > 0) return true; a.toast(`No ${name(id).toLowerCase()} left. Grow some more in the greenhouse.`); return false; }
  function go(t) { if (onTable(t)) tableTab = t; tab = t === 'table' ? tableTab : t; if (tab === 'shop') prepareShop(a.R()); labels.forEach(b => { delete b.dataset.h; }); $('ask').hidden = true; a.select(null); a.clearPetals(); refresh(); $('shelfRow').scrollTo(0, 0); }

  /* ---------- drawing ---------- */
  function aim(w, h, R, side, bench) { for (const k of [0, 1]) lean[k] += (aimed[k] - lean[k]) * .12; setCam(R, inShop() ? 'shop' : 'greenhouse', { w, h, side: side ? 358 / innerWidth : 0, bench, top: side ? .06 : .075 }, lean); }
  // Lean to look around the shelves. The view stays where it is left, within reason.
  const turn = (dx, dy) => { aimed = [clamp(aimed[0] - dx * .0016, -.30, .30), clamp(aimed[1] + dy * .0012, -.07, .22)]; };
  function drawLabels(force) {
    const box = $('plotLabels'); box.hidden = !plots(); if (box.hidden) return; const VP = a.R().cam.VP;
    if (inShop()) return shopLabels(VP, force);
    labels.forEach((b, i) => {
      b.hidden = i > G.open; if (b.hidden) return; const s = spot(i), q = xform(VP, [s[0], s[1] + .30, s[2] + .52]); b.style.left = (q[0] * .5 + .5) * 100 + '%'; b.style.top = (.5 - q[1] * .5) * 100 + '%'; if (!force && performance.now() - clockT < 400) return;
      const p = G.pots[i], rd = p && G.ready(i), html = i === G.open ? `Add pot ${COIN}${G.potPrice()}` : !p ? 'Empty' : rd ? 'Pick' : p.wet ? clock(G.left(i)) : `${DROP}${clock(G.left(i))}`; if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; } b.className = 'plot' + (rd ? ' ready' : i === G.open || !p ? ' quiet' : ''); b.setAttribute('aria-label', i === G.open ? 'Add a pot' : !p ? `Pot ${i + 1}, empty` : rd ? `Pick ${name(p.id)}` : `${name(p.id)}, ${clock(G.left(i))} left${p.wet ? '' : ', tap to water'}`);
    });
    if (force || performance.now() - clockT >= 400) clockT = performance.now();
  }
  function shopLabels(VP, force) {
    const now = Date.now(), slow = !force && performance.now() - clockT < 400; labels.forEach((b, i) => {
      b.hidden = i > G.places || i >= SPOTS; if (b.hidden) return; const s = standSpot(i), q = xform(VP, [s[0], s[1] - .20, s[2] + .82]); b.style.left = (q[0] * .5 + .5) * 100 + '%'; b.style.top = (.5 - q[1] * .5) * 100 + '%'; if (slow) return; const d = G.shop[i], sold = G.bought(i, now), html = i === G.places ? `Add ${COIN}${G.spotPrice()}` : !d ? (ready() ? 'Put it here' : 'Free') : sold ? `Collect ${COIN}${d.price}` : `${COIN}${d.price}`;
      if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; } b.className = 'plot' + (sold || (!d && ready() && i < G.places) ? ' ready' : i === G.places || !d ? ' quiet' : ''); b.setAttribute('aria-label', i === G.places ? 'Make room for one more bouquet' : !d ? `Place ${i + 1}, free` : sold ? `Collect ${d.price} coins` : `Bouquet for ${d.price} coins, ${clock(d.end - now)} until a buyer comes`);
    }); if (!slow) { clockT = performance.now(); if (clockT - benchT > 15000) { benchT = clockT; a.drawBench(); } }
  }
  function shopBatches(now) {
    addShop(stage); groups = []; const busy = []; const show = (b, at, z) => { const o = showpiece(b, a.needVase); groups.push({ ...o.g, place: [...at, o.size * z] }); };
    G.shop.forEach((s, k) => { if (!s) return; busy.push(s.who); const t = (now - s.end) / 1000, P = standSpot(k), off = buyer(stage, k, s.who, t); if (t < 0) show(s.b, P, 1); else { if (off) show(s.b, ...off); stage.add('coins', upright([P[0], P[1], P[2] + .1], [0, 0, 0].map(() => [1, 1, 1]), { scale: 1.5 })); if (!sales[k]) { sales[k] = true; a.snd.vase(); a.burst([P[0], P[1] + 1.1, P[2] + .3], ['#f08a98', '#f8c0c4', '#ffd76a'].map(lin), 12); a.toast(`${folkById[s.who].name} takes it home for ${s.price} coins.`); a.drawBench(); } } });
    leaving = leaving.filter(l => { const off = buyer(stage, l.k, l.who, (now - l.end) / 1000); if (off) { busy.push(l.who); show(l.b, ...off); } return !!off; }); passer(stage, now, busy); return stage.batches();
  }
  let groups = null;
  function batches(time, dt) {
    if (inShop() && isReady()) { stage.clear(); return shopBatches(Date.now()); } groups = null;
    stage.clear(); if (isReady()) addGreenhouse(stage);
    for (let i = 0; i < Math.min(POTS, G.open + 1); i++) {
      pop[i] = Math.min(1, pop[i] + dt * 2.4); const s = spot(i), sq = 1 + .10 * Math.sin(pop[i] * Math.PI * 2) * (1 - pop[i]), ghost = i === G.open, p = G.pots[i]; stage.add('planter', upright(s, ghost ? PALE : CLAY, { scale: (ghost ? .8 : .96) * sq, twist: i * 1.7 })); if (!p || ghost) continue;
      const sp = byId[p.id], g = G.growth(i), rd = g >= 1, tall = sp.role === 'line' || sp.role === 'green'; tuft(stage.add, p.id, p.col, [s[0], s[1] + .70, s[2]], { size: lerp(.14, sp.r > .5 ? .62 : .76, smooth(.05, 1, g)) * (rd ? 1 + .025 * Math.sin(time * 3 + i) : 1), n: 3, h: lerp(.10, tall ? 1.2 : 1.02, smooth(0, .8, g)), g, seed: i, wide: lerp(.10, .40, smooth(0, .9, g)), time });
    }
    return stage.batches();
  }
  function pickShop(ray) { let best = -1, bd = .95; for (let i = 0; i <= Math.min(G.places, SPOTS - 1); i++) { const s = standSpot(i), v = [s[0] - ray.o[0], s[1] + (G.shop[i] ? .85 : .3) - ray.o[1], s[2] - ray.o[2]], t = v[0] * ray.d[0] + v[1] * ray.d[1] + v[2] * ray.d[2], d = Math.hypot(...v.map((x, n) => x - ray.d[n] * t)); if (d < bd) { bd = d; best = i; } } return best; }
  function pick(ray) { if (inShop()) return pickShop(ray); let best = -1, bd = 1e9; for (let i = 0; i <= Math.min(G.open, POTS - 1); i++) for (const y of [.45, 1.3]) { if (y > 1 && !G.pots[i]) continue; const s = spot(i), v = [s[0] - ray.o[0], s[1] + y - ray.o[1], s[2] - ray.o[2]], t = v[0] * ray.d[0] + v[1] * ray.d[1] + v[2] * ray.d[2], d = Math.hypot(...v.map((x, n) => x - ray.d[n] * t)); if (d < .72 && t < bd) { bd = t; best = i; } } return best; }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && on) refresh(); });
  return { start, leave, waiting, plots, take, bench, benchTap, go, aim, turn, batches, drawLabels, light: (look, calm) => ({ ...setLight(inShop() ? 'shop' : 'greenhouse', look, calm), groups }), prepared: isReady, place: () => onTable(tab) ? 'table' : tab, onTable: () => onTable(tab), changed() { save(); drawWish(); if (tab !== 'plots') a.drawBench(); }, tapRay(r) { const i = pick(r); if (i >= 0) tap(i); }, over: r => pick(r) >= 0, get on() { return on; }, get tab() { return tab; }, get G() { return G; } };
}
