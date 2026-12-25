// The flower cart beside the house: filling its buckets, the neighbours who stop for a flower, its colours, and how it is drawn. Its rules are in market.js and grow.js, its models in cart.js.
import { CART, COATS, wanted } from './market.js';
import { cart, tree, place, BOARD, BUCKETS, PAIL, HALF, DECK } from './cart.js';
import { build, tuft, CART_AT } from './scenes.js';
import { chalk } from './sets.js';
import { figure, trip, line, spotOn, leads, gap, toward, PACE, paceOf } from './walking.js';
import { FOLK } from './folk.js';
import { byId, upright } from './library.js';
import { photo, seal } from './scrapbook.js';
import { clamp, smooth, lerp, lin, xform } from './math.js';

const { sin, PI, abs, min, ceil } = Math, [X, , Z] = CART_AT, WHITE = [0, 0, 0].map(() => [1, 1, 1]), GOLD = ['#ffcf57', '#ffe08a', '#fff2c0'].map(lin), FUR = Object.fromEntries(FOLK.map(f => [f.id, lin(f.f)]));
const HEART = '<svg viewBox="0 0 24 24"><path d="M12 20C2 13 3 5 8 5c2 0 3.300 1 4 2.500C12.700 6 14 5 16 5c5 0 6 8-4 15z"/></svg>';
const here = upright(CART_AT, WHITE, { glow: .1 }), rooted = upright([X - .35, 0, -1.95], WHITE, { glow: .1 }), bucketAt = i => BUCKETS[i].map((v, n) => v + CART_AT[n]);
export const isCart = t => t === 'fill' || t === 'paint'; // the two trays of the cart, seen from close by

// a: what main.js lends us. p: what plot.js lends us: {G, items, tab, go, card, note, done, save, question, quiet, coin, opens, pin, fly, view: what can be seen}.
export function createStall(a, p) {
  let sel = -1, trying = null, chalked = ''; const G = () => p.G(), C = () => G().cart; // sel: the bucket to fill, trying: colours that are not bought yet, chalked: the flower on the chalkboard
  const some = (id, n) => p.many(id, n), names = id => p.many(id, 2).slice(2);

  /* ---------- what a tap does ---------- */
  function sign() {
    const g = G(), c = CART.price; if (g.level < CART.level) { a.snd.tick(); return a.toast(`The flower cart opens at level ${CART.level}. You are at level ${g.level}.`); }
    p.question(`Open a flower cart beside your house for ${p.coin}${c}? It sells single flowers, one by one.`, g.coins >= c ? 'Open it' : `You have ${g.coins}`, () => { a.dissolve(); if (!g.openCart()) return; prepare(); a.snd.vase(); for (const x of [-1.2, 0, 1.2]) a.burst([X + x, 2.4, Z + 1], GOLD, 12); a.toast('Your flower cart is open! Tap a bucket to fill it.', 4400); p.done(); }, g.coins < c);
  }
  function collect() { const r = G().cash(); if (!r) return; for (const x of [-.8, 0, .8]) a.burst([X + x, 2.3, Z + .6], GOLD, 6); a.snd.vase(); p.fly(till, `+${r.got}`); p.done(r.levels); }
  function tray(i = G().emptyPail()) { // open the tray for bucket i
    const g = G(); if (p.tab() !== 'fill') p.go('fill'); sel = i; if (i < 0) { a.tray(false); return a.toast('Every bucket has flowers in it. They sell one by one.'); } $('shelfRow').scrollLeft = 0; a.drawBench(); a.tray(true); p.draw();
  }
  function bucket(i) {
    const g = G(), c = C(), b = c.buckets[i], P = bucketAt(i); if (i >= c.pails) { const n = g.pailPrice(); return p.question(`Add one more bucket for ${p.coin}${n}?`, g.coins >= n ? 'Add it' : `You have ${g.coins}`, () => { if (g.buyPail()) { prepare(); a.snd.vase(); a.burst([X + BUCKETS[c.pails - 1][0], P[1] + .6, P[2] + .3], GOLD, 8); p.done(); } }, g.coins < n); }
    a.snd.tick(); if (!b?.n) return tray(i); const more = min(CART.room - b.n, g.stock(b.id, b.c, p.items()));
    p.question(`${some(b.id, b.n)}, ${p.coin}${g.each(b.id)} each. The next one sells in about ${p.clock(b.next - Date.now())}.`, more > 0 ? `Add ${more} more` : 'Take them back', () => { if (more > 0) { g.fill(i, b.id, b.c, p.items()); a.snd.place(2); } else { g.empty(i); a.snd.drop(); } p.done(); });
  }
  const tap = q => q === 'way' ? p.visit(0) : q === 'sign' ? sign() : q === 'till' ? collect() : q === 'cart' ? p.tab() === 'paint' ? paint() : tray() : q === 'awning' ? paint() : bucket(q);
  function paint() { if (p.tab() !== 'paint') p.go('paint'); a.tray(true); }

  /* ---------- the tray ---------- */
  function bench(row) {
    const g = G(); if (p.tab() === 'paint') { for (const id in COATS) { const [name, price] = COATS[id], b = document.createElement('button'); b.className = 'card'; b.dataset.id = id; b.innerHTML = photo(id, name.replace(' cart', ''), 'c-') + (g.hasCoat(id) ? '' : seal(price)); b.setAttribute('aria-pressed', C().look === id); row.append(b); } return; }
    const its = p.items(), fan = wanted(), have = Object.keys(g.have).map(k => k.split(':')).map(([id, c]) => ({ id, c: +c, n: g.stock(id, +c, its) })).filter(o => o.n > 0); if (!have.length) return void row.append(p.none());
    have.sort((x, y) => (y.id === fan) - (x.id === fan)); if (have[0].id !== fan) have.unshift({ id: fan, c: 0, n: 0 });
    for (const { id, c, n } of have) { const pal = byId[id].pal[c] || byId[id].pal[0], k = p.card(id, `${g.each(id)} coins each`, { off: !n, seal: seal(n, 'count'), col: c, dot: c ? pal.s || pal.c[1] : '' }); if (id === fan) k.insertAdjacentHTML('beforeend', `<i class="fits" role="img" aria-label="Sells for double today">${HEART}</i>`); row.append(k); }
  }
  function pick(t) {
    const g = G(), { id } = t.dataset; if (t.dataset.grow) return p.go('plots'); if (p.tab() === 'paint') return coat(id); const c = +t.dataset.col, b = C().buckets[sel]; if (sel < 0 || b?.n) sel = g.emptyPail(); if (sel < 0) { a.tray(false); return a.toast('Every bucket has flowers in it.'); }
    if (!g.stock(id, c, p.items())) return a.toast(`Everybody wants ${names(id)} today. Grow some in the greenhouse.`, 3400); const P = bucketAt(sel), n = g.fill(sel, id, c, p.items()); if (!n) return;
    a.snd.place(sel + 1); a.burst([P[0], P[1] + .9, P[2] + .3], (byId[id].pal[c] || byId[id].pal[0]).lin, 10); if (!a.store.get('told-cart', 0)) { a.store.set('told-cart', 1); a.toast('Neighbours stop by and buy them one by one, also while you are away.', 4400); }
    sel = g.emptyPail(); if (sel < 0 || !Object.keys(g.have).some(k => g.stock(...k.split(':').map((v, i) => i ? +v : v), p.items()) > 0)) { sel = -1; a.tray(false); } p.done();
  }
  function coat(id) {
    const g = G(), [name, price] = COATS[id]; if (g.hasCoat(id)) { if (C().look === id) return; C().look = id; prepare(); a.snd.place(3); return p.done(); }
    trying = id; prepare(); p.question(`${name} for ${p.coin}${price}?`, g.coins >= price ? 'Buy it' : `You have ${g.coins}`, () => { trying = null; if (g.buyCoat(id)) { C().look = id; a.snd.vase(); p.done(); } paint(); }, g.coins < price, () => { trying = null; paint(); });
  }

  /* ---------- the neighbours ---------- */
  // Two can stand at the cart, left and right of it. They come along the street in time for the next sale, take their flower and walk home with it.
  const SPOTS = [[-8.60, 1.45], [-4.45, 2.10]], WAYS = SPOTS.map(([x, z], i) => line([[-20, 3.6], [x - (i ? 4.4 : 1.6), 3.4], [x - .3, i ? 3.1 : 2.6], [x, z]])), FACE = [1.05, -1.05], STOP = 1.5, OFF = 1.8, BACK = .8; let visits = [];
  function invite(now, busy) {
    SPOTS.forEach((_, s) => {
      if (visits.some(v => v.s === s)) return; const l = C().buckets.map((b, i) => ({ b, i })).filter(({ b }) => b?.n && !visits.some(v => v.b === b && abs(v.at - b.next) < 2000)).sort((x, y) => x.b.next - y.b.next); if (!l.length) return;
      const free = G().people().filter(f => !busy.includes(f.id) && !visits.some(v => v.who === f.id)); if (!free.length) return; const { b, i } = l[0], who = free[Math.floor(b.next / 7) % free.length].id, lead = (trip(WAYS[s].L, PACE * paceOf(who), 0, BACK).T + STOP) * 1000, wait = b.next - now; if (wait > lead - 800 && wait < lead + 1500) visits.push({ s, i, b, at: b.next, id: b.id, c: b.c, who, got: false });
    });
  }
  const rate = (f, t) => gap(f(t - .05), f(t + .05)) / .1;
  function stroll(st, v, t) { // t: seconds since the flower was sold. Returns false once they are gone.
    const W = WAYS[v.s], L = W.L, pace = PACE * paceOf(v.who), face = FACE[v.s], show = (d, o) => { const [x, z] = spotOn(W, d); return figure(st, v.who, FUR[v.who], { at: [x, 0, z], far: d, time: t, ...o }); };
    if (t < 0) { const go = trip(L, pace, 0, BACK), T = t + STOP + go.T; if (T < 0) return true; const aim = t => toward(leads(W, go.at(t + STOP + go.T)), face, smooth(-2.1, -1.2, t)); show(go.at(T), { yaw: aim(t), look: aim(t + .25), how: go.how(T), turns: abs(gap(leads(W, L), face)) * smooth(-2.1, -1.2, t), spin: rate(aim, t), reach: smooth(-.45, 0, t), bow: .08 * smooth(-1.2, -.7, t) }); return true; }
    const go = trip(L, pace * .95, .7, 0), T = t - OFF; if (T > go.T) return false; const home = leads(W, L) + PI, aim = t => toward(toward(face, 0, smooth(.4, 1.1, t)), leads(W, L - go.at(t - OFF)) + PI, smooth(OFF - .1, OFF + .7, t)), joy = v.got && t > 1.1 && t < 1.46 ? .10 * sin(PI * (t - 1.1) / .36) : 0;
    const put = show(L - go.at(T), { yaw: aim(t), look: toward(aim(t + .25), 0, .35 * smooth(OFF + .4, OFF + 1.2, t)), how: go.how(T), turns: abs(face) * smooth(.4, 1.1, t) + abs(gap(0, home)) * smooth(OFF - .1, OFF + .7, t), spin: rate(aim, t), lift: joy, hold: +v.got, reach: 1 - smooth(0, .6, t), bow: .08 * (1 - smooth(0, .6, t)) });
    if (v.got) { const s = byId[v.id], up = smooth(0, .5, t), q = put([.02, lerp(.5, .16, up), .42]), e = put([.17, lerp(1.1, .92, up), .50]), c1 = q.map((x, i) => lerp(x, e[i], .36)), c2 = q.map((x, i) => lerp(x, e[i], .72)); st.add(v.id, { root: q, c1, c2, tip: e, axis: [1, 0, 0], len: .8, twist: .5, scale: clamp(.24 / s.r, .4, .7), seed: 3, nod: 0, pal: (s.pal[v.c] || s.pal[0]).lin }); }
    return true;
  }

  /* ---------- drawing ---------- */
  function prepare() {
    const R = a.R(), g = G(); if (!g.home.big) return; build(R, 'tree', tree, 7, .7, .4); if (!C()) return build(R, 'cartSign', place, 5); const look = trying || C().look; build(R, 'cart:' + look + C().pails, cart(look, C().pails), 7, 1, .45);
  }
  // Today's flower, chalked on the boards once a day.
  function write(now) { const id = wanted(now), pic = a.thumbs[id]; if (id === chalked || !pic || !C()) return; chalked = id; for (const [at, c] of chalk(pic)) a.R().stamp(a.R().setTex, at, c); }
  // How full a bucket looks: as many stems as fit, fewer when only some are left.
  function stems(st, b, i, time) { const s = byId[b.id], tall = s.role === 'line' || s.role === 'green', [x, y, z] = bucketAt(i); tuft(st.add, b.id, b.c, [x, y + PAIL * .55, z], { size: clamp(.265 / s.r, .42, tall ? .66 : .74), n: min(7, ceil(b.n * .65)), h: tall ? .96 : i < 3 ? .74 : .90, seed: i * 3 + 2, wide: .33, time }); }
  // busy: who is somewhere else just now, or null when nobody should come.
  function add(st, now, busy) {
    const g = G(), v = p.view(), c = C(), left = v.x - v.half * 1.12, sees = x => x > left && x < v.x + v.half * 1.12; if (!g.home.big) return []; const sold = tick(now); if (left > -3.3) { visits = []; return []; } prepare(); st.add('tree', rooted); if (left > -3.8) return []; if (!c) { st.add('cartSign', here); return []; }
    write(now); st.add('cart:' + (trying || c.look) + c.pails, here); c.buckets.forEach((b, i) => { if (b?.n && sees(bucketAt(i)[0] - .5)) stems(st, b, i, now / 1000 % 3600); });
    for (const i of sold) { const P = bucketAt(i); a.burst([P[0], P[1] + .9, P[2] + .3], GOLD, 4); a.snd.pick(); } for (const w of visits) if (!w.got && now >= w.at && now < w.at + 1500 && w.b.next !== w.at) w.got = true;
    if (!busy) return []; invite(now, busy); visits = visits.filter(w => stroll(st, w, (now - w.at) / 1000)); return visits.map(w => w.who);
  }
  // What was sold since the last look. Also asked for while the visitor is somewhere else.
  function tick(now = Date.now()) { if (!C()) return []; const l = G().vend(now); if (l.length) p.save(); return l; }

  /* ---------- labels, and what lies under a finger ---------- */
  const $ = id => document.getElementById(id), make = f => { const b = document.createElement('button'); b.className = 'plot'; b.hidden = true; b.onclick = f; $('plotLabels').append(b); return b; }, board = make(sign), till = make(collect), pails = BUCKETS.map((_, i) => make(() => bucket(i)));
  const unit = () => innerWidth / 2 / p.view().half, close = () => isCart(p.tab()) || unit() > 46; // how many pixels a step sideways is: from far away the cart is one thing to tap
  const text = (b, html, cls, name) => { if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; } b.className = 'plot' + cls; b.setAttribute('aria-label', name); };
  function labels(VP, shown) {
    const g = G(), c = C(), v = p.view(); shown = shown && g.home.big && !(v.walks && (v.east || v.off < .4)); board.hidden = !shown || !!c; const money = g.till(); till.hidden = !shown || !c || !money || p.tab() === 'paint';
    if (!board.hidden) { p.sign(board, VP, BOARD.map((x, i) => x + CART_AT[i]), 1.80, 'Flower cart', p.cost(CART.level, CART.price)); board.setAttribute('aria-label', `Open a flower cart${g.level < CART.level ? ', from level ' + CART.level : ''}`); }
    if (!till.hidden) { p.pin(till, xform(VP, [X, 3.98, Z + .9])); text(till, p.coin + money, ' ready sold', `Collect ${money} coins from the flower cart`); }
    const next = c && g.coins >= g.pailPrice() ? c.pails : -1; pails.forEach((b, i) => { b.hidden = !shown || !c || !close() || p.tab() === 'paint' || !(i < c.pails || i === next); if (b.hidden) return; const f = c.buckets[i], P = bucketAt(i), more = i >= c.pails; p.pin(b, xform(VP, [P[0], P[1] + (more ? .3 : i < 3 ? .42 : .66), P[2] + .2])); b.style.width = more ? '' : min(60, unit() * .98) + 'px'; b.style.height = more ? '' : min(56, unit() * 1.1) + 'px'; text(b, more ? `+ ${p.coin}${g.pailPrice()}` : '', more ? '' : ' bare' + (i === sel && a.trayOpen() ? ' bed' : ''), more ? 'Add one more bucket' : f?.n ? some(f.id, f.n) : `Bucket ${i + 1}, empty`); });
  }
  function under(ray) { // the sign, a bucket, the awning or the cart
    const v = p.view(); if (!G().home.big) return null; const t = (Z + .5 - ray.o[2]) / ray.d[2], x = ray.o[0] + ray.d[0] * t - X, y = ray.o[1] + ray.d[1] * t; if (v.walks && (v.east || v.off < .4)) return abs(x) < HALF + .8 && y > 0 && y < 8.5 ? 'way' : null; if (!C()) return abs(x) < 1.1 && y > .4 && y < 1.8 ? 'sign' : null; if (abs(x) > HALF + .3 || y < 0 || y > 4.5) return null; if (y > 3.3) return 'awning'; if (!close()) return 'cart';
    if (y > DECK - .1) { const i = clamp(Math.round(x), -1, 1) + 1 + (y > 2.15 ? 3 : 0); if (i < C().pails) return i; } return 'cart';
  }
  const canOpen = () => G().home.big && !C() && G().level >= CART.level && G().coins >= CART.price;
  return { people: () => visits.map(v => v.who), prepare, add, tick, labels, under, tap, bench, pick, tray, paint, isOpen: () => !!C(), news: () => canOpen() || G().soldOut(), calls: () => canOpen() || G().till() > 0, heading: () => p.tab() === 'paint' ? 'Which colours?' : 'Which flower?', leave() { sel = -1; trying = null; }, closed() { sel = -1; }, start() { visits = []; } };
}
