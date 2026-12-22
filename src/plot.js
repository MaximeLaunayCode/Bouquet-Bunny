// The growing game: pots on the table, seeds, requests, coins. It borrows the bouquet, the bench and the camera from main.js.
import { Garden, SEEDS, seedOf, POTS, BEAMS_PER_LEVEL, COLOUR_EVERY, need, clock, goodsLevel, goodsPrice } from './grow.js';
import { byId, vaseById, put, upright, VASES, DECOR } from './library.js';
import { STRIDE } from './renderer.js';
import { clamp, lerp, smooth, lin, norm, sub, len, xform } from './math.js';

const $ = id => document.getElementById(id), svg = (p, c = '') => `<svg viewBox="0 0 24 24" class="${c}" aria-hidden="true">${p}</svg>`;
const COIN = svg('<circle cx="12" cy="12" r="9" fill="#ffcf57" stroke="#d99a2b" stroke-width="1.6"/><path d="M12 7.500c2 1.500 2 3 0 4.500-2-1.500-2-3 0-4.500zM12 16.500c-2-1.500-2-3 0-4.500 2 1.500 2 3 0 4.500zM7.500 12c1.500-2 3-2 4.500 0-1.500 2-3 2-4.500 0zM16.500 12c-1.500 2-3 2-4.500 0 1.500-2 3-2 4.500 0z" fill="#e5a83a"/>', 'coin');
const DROP = svg('<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" fill="#6fb3e8"/>', 'coin'), BEAM = svg('<circle cx="12" cy="12" r="5" fill="#ffb92e"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" stroke="#f0a020" stroke-width="2" stroke-linecap="round"/>', 'coin');
const LOCK = svg('<path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>', 'coin'), TICK = svg('<path d="m5 12.500 4.500 4.500L19 7.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>', 'coin');
const CLAY = ['#6b4632', '#d67748', '#e58e5e'].map(lin), PALE = ['#d8bb95', '#e6c39a', '#edd0ac'].map(lin), SPROUT = ['#7fa04a', '#8fb255', '#b4cf74'].map(lin), WATER_C = ['#6fb3e8', '#8cc8f4', '#c4e6ff'].map(lin);
export const TABS = [['plots', 'Garden'], ['stems', 'Stems'], ['extras', 'Extras'], ['vase', 'Vase'], ['orders', 'Requests']];

export function createPlot(a) { // a: what main.js lends us
  let G = null, on = false, tab = 'plots', seedCol = {}, clockT = 0, buf = new Map(), pop = Array(POTS).fill(1), labels = [], ask = null, spots = [];
  const items = () => a.B.save().items, plots = () => on && tab === 'plots', name = id => (byId[id] || vaseById[id]).name, many = (id, k) => { const n = name(id).toLowerCase(); return k + ' ' + (k === 1 || /s$|s’|grass|wheat|lavender|eucalyptus|fern|olive|breath|cotton|branch|leaf|blossom/.test(n) ? n : /y$/.test(n) ? n.replace(/y$/, /[aeiou]y$/.test(n) ? 'ys' : 'ies') : n + 's'); };
  const save = () => { if (!on) return; G.b = a.B.save(); G.look = a.look(); a.store.set('garden', G.save()); };
  const spot = i => spots[i];
  for (let i = 0; i < POTS; i++) { const b = document.createElement('button'); b.className = 'plot'; b.onclick = () => tap(i); $('plotLabels').append(b); labels.push(b); }

  /* ---------- entering and leaving ---------- */
  function start() { G = new Garden(a.store.get('garden', null)); on = true; tab = 'plots'; document.body.classList.add('growing'); a.restore(G.b || { vase: 'flute', vc: 0, rb: 'rose', items: [] }); a.setLook(G.look, true); layout(); refresh(); const n = G.readyCount(); a.toast(n ? (n === 1 ? 'A pot bloomed while you were away.' : n + ' pots bloomed while you were away.') : G.given || Object.keys(G.picked).length ? 'Welcome back to your garden.' : 'Pick a seed to plant it. Daisies are always free.'); }
  function leave() { save(); on = false; document.body.classList.remove('growing', 'plots'); $('ask').hidden = true; }
  const waiting = () => { const d = a.store.get('garden', null); return d ? { n: new Garden(d).readyCount() } : null; };

  /* ---------- pots ---------- */
  function layout() { const two = a.aspect() < 1; spots = Array.from({ length: POTS }, (_, i) => two ? [(i % 2 ? 1 : -1) * 1.08, 0, (Math.floor(i / 2) - 1) * 2.5] : [(i % 3 - 1) * 2.2 + (i < 3 ? -.5 : .5), 0, (i < 3 ? -1 : 1) * 1.2]); }
  function tap(i) {
    if (i > G.open) return; const at = spot(i);
    if (i === G.open) { const c = G.potPrice(); return question(`Add another pot for ${COIN}${c}?`, G.coins >= c ? 'Add pot' : `You have ${G.coins}`, () => { if (G.buyPot()) { pop[i] = 0; a.snd.vase(); a.burst([at[0], .8, at[2]], ['#ffcf57', '#ffe08a', '#fff2c0'].map(lin), 8); done(); } }, G.coins < c); }
    const p = G.pots[i]; if (!p) return a.toast('This pot is empty. Pick a seed below.');
    if (G.ready(i)) { const r = G.harvest(i), pal = byId[r.id].pal[r.col].lin; pop[i] = 0; a.burst([at[0], 1.7, at[2]], pal, 12); a.snd.place(i * 2); fly(i, '+' + many(r.id, r.n)); if (r.colour && byId[r.id].pal[G.colours(r.id) - 1]) a.toast(`New ${name(r.id).toLowerCase()} colour: ${byId[r.id].pal[G.colours(r.id) - 1].name.toLowerCase()}.`); done(r.levels); return; }
    if (G.water(i)) { a.burst([at[0], 2.1, at[2]], WATER_C, 14, true); a.snd.pick(); fly(i, 'Growing faster'); return done(); }
    question(`${name(p.id)} blooms in ${clock(G.left(i))}. ${G.beams ? `Use a sunbeam ${BEAM} to finish it now?` : 'You get a sunbeam with every level.'}`, `Use one of ${G.beams}`, () => { if (G.shine(i)) { a.burst([at[0], 1.6, at[2]], ['#ffb92e', '#ffd76a', '#fff2c0'].map(lin), 14); a.snd.vase(); done(); } }, !G.beams);
  }
  function sow(id) { const r = G.plant(id, seedCol[id] || 0), s = seedOf[id]; if (r.no) return a.toast(r.no === 'locked' ? `${name(id)} opens at level ${s.level}.` : r.no === 'full' ? 'Every pot is busy. Tap one to water it.' : `You need ${s.cost - G.coins} more coins. Daisies are free.`); pop[r.i] = .4; a.snd.drop(); a.burst([spot(r.i)[0], 1.1, spot(r.i)[2]], CLAY.slice(0, 1).concat(CLAY.slice(0, 1), CLAY.slice(0, 1)), 6); done(); }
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
    const w = $('wish'), o = G.orders[G.pin]; w.hidden = !on || tab === 'plots' || tab === 'orders' || !o; if (w.hidden) return; const st = G.check(o, items(), a.B.ribbonId), ok = st.every(s => s.ok);
    w.innerHTML = `<span><b>For ${o.who.replace(/^The/, 'the')}</b> ${o.want.map((x, i) => chip(x, st[i])).join('')}</span>${ok ? `<button class="pill">Give it ${COIN}${G.pays(o, items())}</button>` : ''}`; if (ok) w.querySelector('button').onclick = give;
  }
  const chip = (w, s) => `<em class="${s.ok ? 'ok' : ''}">${s.ok ? TICK : ''}${w.id ? many(w.id, w.k) : w.kinds ? w.kinds + ' different kinds' : w.ribbon ? 'a ribbon' : w.n + ' stems'}${s.ok || w.ribbon ? '' : ` <small>${s.n}/${s.k}</small>`}</em>`;
  function give() { const who = G.orders[G.pin].who, r = G.give(G.pin, items(), a.B.ribbonId); if (!r) return; finish(`${who} loves it. You earned ${r.pay} coins.`, r.levels); }
  function sell() { const r = G.sell(items()); if (!r) return a.toast('Put a few stems in the vase first.'); finish(`Sold at the market for ${r.pay} coins.`, r.levels); }
  function finish(text, levels) { a.fresh(); a.toast(text); tab = 'orders'; done(levels); }

  /* ---------- bench ---------- */
  const pic = id => { const s = a.thumbs[id], c = document.createElement('canvas'); c.width = s.width; c.height = s.height; c.className = s.className; c.getContext('2d').drawImage(s, 0, 0); return c; };
  function card(id, text, o = {}) { const b = document.createElement('button'), n = document.createElement('span'), m = document.createElement('small'); b.className = 'card' + (o.off ? ' off' : ''); b.dataset.id = id; b.style.setProperty('--tint', o.tint || '#fbefd7'); n.textContent = o.name || name(id); m.innerHTML = text; b.append(pic(id), n, m); if (o.dot) { const d = document.createElement('i'); d.className = 'dot'; d.style.background = o.dot; b.append(d); } if (o.col != null) b.dataset.col = o.col; if (o.sold) b.dataset.need = 1; return b; }
  function bench(row) {
    const L = G.level, its = items(), tint = i => a.tints[i % a.tints.length];
    if (tab === 'plots') SEEDS.filter(s => s.level <= L + 2).forEach((s, i) => { const col = seedCol[s.id] || 0, p = byId[s.id].pal, n = Math.min(p.length, G.colours(s.id)), lock = s.level > L; const c = card(s.id, lock ? `${LOCK}Level ${s.level}` : `${s.cost ? COIN + s.cost : 'Free'} · ${clock(s.time)}`, { off: lock || s.cost > G.coins, tint: tint(i), dot: n > 1 && (p[col].s || p[col].c[1]) }); if (n > 1 && !lock) { const d = c.querySelector('.dot'); d.dataset.turn = s.id; d.title = 'Change colour'; } row.append(c); });
    if (tab === 'stems') { const l = Object.keys(G.have).filter(k => G.have[k] > 0); l.forEach((k, i) => { const [id, c] = k.split(':'), n = G.stock(id, +c, its), p = byId[id].pal[+c] || byId[id].pal[0]; row.append(card(id, n + ' left', { off: n < 1, tint: tint(i), col: +c, dot: +c ? p.s || p.c[1] : '' })); }); if (!l.length) row.append(note('No stems yet. Harvest a pot and they will wait for you here, always fresh.')); }
    if (tab === 'extras' || tab === 'vase') (tab === 'vase' ? VASES : DECOR).slice().sort((x, y) => goodsLevel(x.id) - goodsLevel(y.id)).forEach((s, i) => { const lv = goodsLevel(s.id), own = G.owns(s.id); if (lv > L + 3) return; const c = card(s.id, lv > L ? `${LOCK}Level ${lv}` : own ? '' : COIN + goodsPrice(s.id), { off: lv > L, tint: tint(i), sold: !own || lv > L }); if (tab === 'vase') c.setAttribute('aria-pressed', s.id === a.B.vase.id); row.append(c); });
    if (tab === 'orders') { G.orders.forEach((o, k) => { const st = G.check(o, its, a.B.ribbonId), d = document.createElement('div'); d.className = 'order'; d.setAttribute('aria-current', k === G.pin); d.innerHTML = `<button class="go" data-pin="${k}"><b>${o.who}</b><q>${o.say}</q><p>${o.want.map((w, i) => chip(w, st[i])).join('')}</p></button><button class="swap" data-swap="${k}">Not this one</button><strong>${COIN}${o.pay}</strong>`; row.append(d); }); const w = G.worth(its), d = document.createElement('div'); d.className = 'order'; d.innerHTML = `<button class="go" data-sell="1"><b>Market stall</b><q>${w ? 'Sell the bouquet on the table as it is.' : 'Sells any bouquet you make, for a little less.'}</q></button><strong>${COIN}${w}</strong>`; row.append(d); }
  }
  const note = t => { const p = document.createElement('p'); p.className = 'none'; p.textContent = t; return p; };
  function benchTap(t, e) { // returns true when the garden has dealt with it
    const turn = e.target.dataset.turn; if (turn) { const n = Math.min(byId[turn].pal.length, G.colours(turn)); seedCol[turn] = ((seedCol[turn] || 0) + 1) % n; a.toast(name(turn) + ' in ' + byId[turn].pal[seedCol[turn]].name.toLowerCase() + '.'); a.snd.tick(); refresh(); return true; }
    if (t.dataset.pin) { G.pin = +t.dataset.pin; a.snd.tick(); go('stems'); return true; } if (t.dataset.swap) { G.swap(+t.dataset.swap); a.snd.tick(); done(); return true; } if (t.dataset.sell) { sell(); return true; }
    if (tab === 'plots') { sow(t.dataset.id); return true; } return !offer(t.dataset.id);
  }
  // May this vase or decoration be used? If not yet bought, ask.
  function offer(id) { if (seedOf[id] || !id || (G.owns(id) && goodsLevel(id) <= G.level)) return true; const lv = goodsLevel(id), c = goodsPrice(id); if (lv > G.level) a.toast(`${name(id)} opens at level ${lv}.`); else question(`${name(id)} for ${COIN}${c}?`, G.coins >= c ? 'Buy it' : `You have ${G.coins}`, () => { if (G.buy(id)) { a.snd.vase(); vaseById[id] ? a.useVase(id) : a.add(id); done(); } }, G.coins < c); return false; }
  function take(id, col) { if (!seedOf[id]) return offer(id); if (G.stock(id, col, items()) > 0) return true; a.toast(`No ${name(id).toLowerCase()} left. Grow some more in the garden.`); return false; }
  function go(t) { tab = t; $('ask').hidden = true; a.select(null); a.clearPetals(); refresh(); $('shelfRow').scrollTo(0, 0); }

  /* ---------- drawing ---------- */
  function aim(w, h, R, side, bh) {
    const two = a.aspect() < 1, rows = Math.ceil(Math.min(POTS, G.open + 1) / (two ? 2 : 3)), z0 = spots[0][2], z1 = z0 + (rows - 1) * (two ? 2.5 : 2.4), asp = w / h, fov = .46, p = two ? .70 : .60, bw = side ? 358 / innerWidth : 0, top = .08, X = two ? 1.9 : 3.5, H = 3.1 + (z1 - z0) * Math.sin(p), D = Math.max(X / (asp * (1 - bw)), H / 2 / (1 - bh - top)) / Math.tan(fov / 2) + 1.3 + (z1 - z0) * .35, t = [0, .85, (z0 + z1) / 2];
    R.camera([t[0], t[1] + Math.sin(p) * D, t[2] + Math.cos(p) * D], t, fov, asp, [-bw, -(bh - top)]); const wall = (x, y) => { const q = R.ray(x, y), k = (-5.2 - q.o[2]) / q.d[2]; return [q.o[0] + q.d[0] * k, q.o[1] + q.d[1] * k]; }, xl = wall(-1, .9)[0], xr = wall(1, .9)[0], A = asp < 1 ? 1.95 : 2.6, hh = Math.max(4.6, wall(0, 1)[1], (xr - xl) / A), half = hh * A / 2; return [half * 2, hh, clamp(0, xr - half, xl + half)];
  }
  function drawLabels(force) {
    const box = $('plotLabels'); box.hidden = !plots(); if (box.hidden) return; const VP = a.R().cam.VP;
    labels.forEach((b, i) => {
      b.hidden = i > G.open; if (b.hidden) return; const s = spot(i), q = xform(VP, [s[0], .40, s[2] + .52]); b.style.left = (q[0] * .5 + .5) * 100 + '%'; b.style.top = (.5 - q[1] * .5) * 100 + '%'; if (!force && performance.now() - clockT < 400) return;
      const p = G.pots[i], rd = p && G.ready(i), html = i === G.open ? `Add pot ${COIN}${G.potPrice()}` : !p ? 'Empty' : rd ? 'Pick' : p.wet ? clock(G.left(i)) : `${DROP}${clock(G.left(i))}`; if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; } b.className = 'plot' + (rd ? ' ready' : i === G.open || !p ? ' quiet' : ''); b.setAttribute('aria-label', i === G.open ? 'Add a pot' : !p ? `Pot ${i + 1}, empty` : rd ? `Pick ${name(p.id)}` : `${name(p.id)}, ${clock(G.left(i))} left${p.wet ? '' : ', tap to water'}`);
    });
    if (force || performance.now() - clockT >= 400) clockT = performance.now();
  }
  const store = (id, n) => { let b = buf.get(id); if (!b || b.length < n * STRIDE) buf.set(id, b = new Float32Array(n * 2 * STRIDE)); return b; };
  function batches(time, dt) {
    const by = new Map(), out = [], np = Math.min(POTS, G.open + 1), pb = store('planter', POTS); let k = 0;
    for (let i = 0; i < np; i++) {
      pop[i] = Math.min(1, pop[i] + dt * 2.4); const s = spot(i), sq = 1 + .10 * Math.sin(pop[i] * Math.PI * 2) * (1 - pop[i]), ghost = i === G.open; put(pb, k++, upright(s, ghost ? PALE : CLAY, { scale: (ghost ? .82 : 1) * sq, twist: i * 1.7 }));
      const p = G.pots[i]; if (!p || ghost) continue; const sp = byId[p.id], g = G.growth(i), rd = g >= 1, h = lerp(.10, sp.role === 'line' || sp.role === 'green' ? 1.75 : 1.5, smooth(0, .8, g)), z = lerp(.14, sp.r > .5 ? .74 : .86, smooth(.05, 1, g)) * (rd ? 1 + .025 * Math.sin(time * 3 + i) : 1), c = smooth(.55, .95, g), pal = (sp.pal[p.col] || sp.pal[0]).lin.map((x, j) => x.map((v, n) => lerp(SPROUT[j][n], v, sp.role === 'green' ? 1 : c)));
      if (!by.has(p.id)) by.set(p.id, []); for (let j = 0; j < 3; j++) { const an = i * 1.3 + j * 2.094 + .5, wide = lerp(.10, Math.min(.62, .30 + sp.r * .5), smooth(0, .9, g)), sw = Math.sin(time * 1.1 + i + j * 2) * .02 * h, b = [s[0] + Math.cos(an) * .16, .72, s[2] + Math.sin(an) * .16], t = [s[0] + Math.cos(an) * wide + sw, .74 + h * (1 - j * .13), s[2] + Math.sin(an) * wide * .8 + .06], up = len(sub(t, b)), f = norm([Math.cos(an) * .35, 1, Math.sin(an) * .35 + .30]); by.get(p.id).push({ root: b, c1: [b[0], b[1] + up * .36, b[2]], c2: t.map((v, n) => v - f[n] * up * .34), tip: t, axis: [1, 0, 0], len: Math.max(.12, up), twist: an, scale: z, seed: i * 3 + j, nod: (sp.nod || 0) * .8 * c, pal }); }
    }
    out.push({ id: 'planter', data: pb, n: k }); for (const [id, l] of by) { const b = store(id, l.length); l.forEach((o, n) => put(b, n, o)); out.push({ id, data: b, n: l.length }); } return out;
  }
  function pick(ray) { let best = -1, bd = 1e9; for (let i = 0; i <= Math.min(G.open, POTS - 1); i++) for (const y of [.45, 1.5]) { if (y > 1 && !G.pots[i]) continue; const s = spot(i), v = [s[0] - ray.o[0], y - ray.o[1], s[2] - ray.o[2]], t = v[0] * ray.d[0] + v[1] * ray.d[1] + v[2] * ray.d[2], d = Math.hypot(...v.map((x, n) => x - ray.d[n] * t)); if (d < .72 && t < bd) { bd = t; best = i; } } return best; }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && on) refresh(); });
  return { start, leave, waiting, plots, take, bench, benchTap, go, aim, batches, drawLabels, layout, changed() { save(); drawWish(); if (tab !== 'plots') a.drawBench(); }, tapRay(r) { const i = pick(r); if (i >= 0) tap(i); }, over: r => pick(r) >= 0, get on() { return on; }, get tab() { return tab; }, get G() { return G; } };
}
