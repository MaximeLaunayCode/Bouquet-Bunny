// The winter garden at the end of the street: filling the grand bouquet of the week, the neighbours who bring flowers and come to see it, and how it is drawn. Its rules are in weekly.js and grow.js, its models in winter.js.
import { WINTER, THEMES, fits, isLeaf, nextWeek } from './weekly.js';
import { house, ivy, lamps, urn, tree, grand, BOARD, FLOOR, H, RISE, R, MOUTH } from './winter.js';
import { inWords } from './wrapping.js';
import { place } from './cart.js';
import { Stage, build, tuft, WINTER_AT } from './scenes.js';
import { figure, trip, line, spotOn, leads, gap, toward, PACE, paceOf } from './walking.js';
import { FOLK, folkById } from './folk.js';
import { byId, upright } from './library.js';
import { seal, sticker } from './scrapbook.js';
import { smooth, lerp, lin, xform } from './math.js';

const { sin, PI, abs, min, max, hypot } = Math, [X, , Z] = WINTER_AT, WHITE = [0, 0, 0].map(() => [1, 1, 1]), GOLD = ['#ffcf57', '#ffe08a', '#fff2c0'].map(lin), PETALS = ['#f5b1b4', '#fff2dc', '#f7c65e', '#c9b4e6'].map(lin), FUR = Object.fromEntries(FOLK.map(f => [f.id, lin(f.f)]));
const here = upright(WINTER_AT, WHITE, { glow: .12 }), lit = upright(WINTER_AT, WHITE, { glow: .9 }), sign = upright([X, 0, Z + BOARD[2]], WHITE, { glow: .1 }), LETTERS = [X, BOARD[1], Z + BOARD[2] + .12], TOP = [X, H + RISE + 1.75, Z];
// Where the keepsakes stand, one after the other: on both sides of the steps.
const TREES = [[-2.72, 2.45], [2.72, 2.45], [-3.12, 1.0], [3.12, 1.0]].map(([x, z], i) => upright([X + x, 0, Z + z], WHITE, { scale: .74, twist: i * 2, glow: .1 }));
// Where neighbours stand: four in front of the bouquet, and the one who brings flowers. They come from the end of the street and up the steps.
const GIVER = 4, SPOTS = [[-1.02, 2.05, .32], [1.02, 2.10, -.32], [-1.80, 1.42, .5], [1.80, 1.46, -.5], [1.32, 1.95, -.42]].map(([x, z, face]) => ({ face, way: line([[X + 9.6, 4.3], [X + 4.6, 4.3], [X + lerp(x, 0, .3) + .5, Z + 3.6], [X + x, Z + z]]) }));
const ground = (x, z) => FLOOR * smooth(3.22, 2.78, hypot(x - X, z - Z)), LONG = 1e6, SOON = 40000;
export const isWinter = t => t === 'grand'; // adding flowers, seen from close by

// a: what main.js lends us. p: what plot.js lends us, as in stall.js and patio.js, and {none: a note with the way to the greenhouse, long: is the street that long yet}.
export function createPavilion(a, p) {
  let since = 0, folk = [], laid = { key: '', list: [] }, moved = 0, still = false, full = null; const G = () => p.G(), W = () => G().winter, blooms = new Stage(); // since: when the visitor began to look, folk: who is here, laid: where every flower stands, moved: when that changed, still: they have all arrived, full: the grand bouquet as the renderer takes it
  const name = () => THEMES[G().theme()][0], colours = () => inWords(THEMES[G().theme()][1]);

  /* ---------- what a tap does ---------- */
  function open() {
    const g = G(), c = WINTER.price; if (g.level < WINTER.level) { a.snd.tick(); return a.toast(`The winter garden opens at level ${WINTER.level}. You are at level ${g.level}.`); }
    p.question(`Open the winter garden for ${p.coin}${c}? It holds one grand bouquet of ${WINTER.size} flowers, in new colours every week.`, g.coins >= c ? 'Open it' : `You have ${g.coins}`, () => { a.dissolve(); if (!g.openWinter()) return; prepare(); a.snd.vase(); for (const x of [-1.8, 0, 1.8]) a.burst([X + x, 3, Z + 1.6], GOLD, 12); a.toast(`Your winter garden is open! The first grand bouquet is called ${name()}.`, 4600); p.done(); }, g.coins < c);
  }
  function fill() {
    if (W().full) return look(); a.snd.tick(); if (!isWinter(p.tab())) p.go('grand'); a.tray(true); if (!a.store.get('told-winter', 0)) { a.store.set('told-winter', 1); a.toast(`${name()} is made of ${colours()} flowers, and any leaves.`, 4600); }
  }
  // A full bouquet: take the coins, or hear when the next one begins.
  function look() {
    const g = G(), w = W(); if (w.paid) { a.snd.tick(); return a.toast(`${name()} is finished. The next grand bouquet begins in ${days(nextWeek(max(w.full, w.paid)) - Date.now())}.`, 3600); }
    const r = g.crown(); if (!r) return; prepare(); for (const x of [-1.2, 0, 1.2]) a.burst([X + x, 3.4, Z + 1.2], GOLD, 12); a.snd.vase(); p.fly(top, `+${r.got}`); a.toast(r.tree ? `The neighbours love it. They leave you ${/^[aeiou]/.test(r.tree) ? 'an' : 'a'} ${r.tree} for the steps.` : 'The neighbours love it.', 4600); p.done(r.levels);
  }
  const days = ms => ms > 36 * 36e5 ? `${Math.round(ms / 864e5)} days` : p.clock(ms);
  function thank() {
    const g = G(), o = W().gift, who = folk.find(f => f.s === GIVER && !f.gone); if (!o) return; const r = g.takeGift(); if (who) { who.gone = Date.now(); who.empty = true; } a.burst([X + 1.2, 2.2, Z + 2], (byId[r.id].pal[r.c] || byId[r.id].pal[0]).lin, 12); a.snd.place(4); a.toast(`${who ? folkById[who.who].name : 'A neighbour'} brings ${p.many(r.id, r.n)} for ${name()}.`, 3400); added();
  }
  // After flowers went in: the last one brings everybody together.
  function added() {
    if (!W().full) return p.done(); a.tray(false); if (isWinter(p.tab())) p.go('shop'); folk = []; since = 0; a.snd.vase(); for (const [x, y] of [[-1.5, 2.6], [1.5, 2.6], [0, 4.2], [-.8, 3.6], [.8, 3.6]]) a.burst([X + x, y, Z + 1.3], PETALS, 12); a.toast(`${name()} is complete, all ${WINTER.size} flowers! The neighbours come to see it.`, 3600); p.done();
  }
  const tap = q => q === 'way' ? p.visit(3) : q === 'sign' ? open() : q === 'giver' ? thank() : fill();

  /* ---------- the tray ---------- */
  function bench(row) {
    const g = G(), its = p.items(), t = g.theme(), l = Object.keys(g.have).map(k => k.split(':')).map(([id, c]) => ({ id, c: +c, n: g.stock(id, +c, its) })).filter(o => o.n > 0 && fits(t, o.id, o.c)); if (!l.length) return void row.append(p.none(`${name()} takes ${colours()} flowers, and leaves. Pick some first.`));
    l.sort((x, y) => isLeaf(x.id) - isLeaf(y.id) || !!g.wants(y.id, y.c) - !!g.wants(x.id, x.c) || y.n - x.n); for (const { id, c, n } of l) { const pal = byId[id].pal[c] || byId[id].pal[0], enough = !g.wants(id, c); row.append(p.card(id, enough ? 'enough of these' : '', { off: enough, seal: seal(n, 'count'), col: c, dot: c ? pal.s || pal.c[1] : '' })); }
  }
  function pick(t) {
    const g = G(), { id } = t.dataset, c = +t.dataset.col; if (t.dataset.grow) return p.go('plots'); if (!g.wants(id, c)) return a.toast(isLeaf(id) ? 'There are plenty of leaves in it. Now it needs flowers.' : `It has ${WINTER.most} of these. Another kind will look lovely.`, 3200);
    const n = g.join(id, c, p.items()); if (!n) return; a.snd.place(W().stems.length % 10); a.burst([X, MOUTH + 1.4, Z + 1.3], (byId[id].pal[c] || byId[id].pal[0]).lin, 10); added();
  }
  const bar = () => `<i class="fill" style="--p:${W().stems.length / WINTER.size * 100}%"></i>`, heading = () => W() ? `${name()} ${bar()} <span>${W().stems.length} / ${WINTER.size}</span>` : '';

  /* ---------- drawing ---------- */
  function prepare() {
    const S = a.R(), g = G(); if (!p.long()) return; build(S, 'dome', house, 7, 1, .5); if (!W()) return build(S, 'cartSign', place, 5); build(S, 'ivy', ivy, 7, 1, .5); build(S, 'urn', urn, 7, .8, .5); build(S, 'domeLamps', lamps, 7); for (const id of g.trees()) build(S, 'tree:' + id, tree(id), 7, .72, .45);
  }
  // Every flower on its place. When some are added the others make room, and the new ones open up.
  function flowers(now) {
    const w = W(), key = w.stems.join(); if (key !== laid.key) { const was = laid.list, old = now - since < 400 || was.length > w.stems.length ? null : was; laid = { key, list: grand(w.stems).map((f, i) => ({ ...f, from: old ? old[i]?.id === f.id ? old[i].o : 0 : f.o })) }; moved = old ? now : 0; still = false; }
    if (still) return; const t = min(1, (now - moved) / 700), e = 1 - (1 - t) ** 3, mix = (u, v) => u.map((x, i) => lerp(x, v[i], e)); still = t === 1; blooms.clear();
    for (const { id, o, from } of laid.list) blooms.add(id, still || from === o ? o : from ? { ...o, c1: mix(from.c1, o.c1), c2: mix(from.c2, o.c2), tip: mix(from.tip, o.tip), len: lerp(from.len, o.len, e) } : { ...o, scale: o.scale * (e + .25 * sin(t * PI)) }); full = { batches: blooms.batches(), place: [...WINTER_AT, 1] };
  }
  // Who should be here: everybody for a full bouquet, later one who comes to admire it, and the one with the flowers.
  function wanted(now) { const w = W(); if (w.full) return !w.paid || now < w.paid + WINTER.party ? [0, 1, 2, 3] : [0]; return w.gift ? [GIVER] : []; }
  function company(now, away) {
    const g = G(), on = wanted(now), buys = id => g.shop.some(s => s?.who === id && s.end > now - SOON && s.end < now + SOON); for (const f of folk) if (!f.gone && (!on.includes(f.s) || away.includes(f.who) || buys(f.who))) f.gone = now;
    for (const s of on) { if (folk.some(f => f.s === s)) continue; const l = g.people().map(f => f.id).filter(id => !away.includes(id) && !buys(id) && !folk.some(f => f.who === id)); if (!l.length) break; folk.push({ s, who: l[Math.floor(Math.random() * l.length)], at: now - since < 400 ? now - LONG : now }); }
  }
  function stand(st, f, now) { // Returns false once they are out of sight.
    const { way, face } = SPOTS[f.s], v = PACE * paceOf(f.who), out = f.gone, go = trip(way.L, v, out ? .6 : 0, out ? 0 : .8), t = (now - (out || f.at)) / 1000, T = min(t, go.T); if (out && t > go.T) return false; const time = now / 1000 % 3600;
    const d = t => out ? way.L - go.at(t) : go.at(t), aim = t => out ? toward(face, leads(way, d(t)) + PI, smooth(0, .8, t)) : toward(leads(way, d(min(t, go.T))), face, smooth(go.T - .7, go.T + .1, t)), [x, z] = spotOn(way, d(T)), how = t < go.T ? go.how(T) : 0, yaw = aim(t), gift = f.s === GIVER && !f.empty && W().gift, hop = W().full && !W().paid && !how ? max(0, sin(time * 7 + f.s * 1.7)) * smooth(.2, .8, sin(time * .9 + f.s * 2.1)) * .10 : 0;
    const put = figure(st, f.who, FUR[f.who], { at: [x, ground(x, z), z], yaw, look: toward(yaw, 0, how ? .2 : .35), how, far: d(T), turns: t < go.T + .2 ? abs(gap(leads(way, way.L), face)) * smooth(go.T - .7, go.T + .1, t) : 0, spin: t < go.T + .2 || out ? gap(aim(t - .05), aim(t + .05)) / .1 : 0, time, lift: hop, hold: gift ? 1 : 0, aside: gift ? .34 : 0 });
    if (gift) { const q = put([.34, .20, .30]); for (let n = 0; n < WINTER.gift; n++) tuft(st.add, gift.id, gift.c, [q[0] + (n - 1) * .05, q[1], q[2]], { size: min(.58, .22 / byId[gift.id].r), n: 1, h: .56 + n * .08, seed: n * 5 + 1, wide: .12 }); } return true;
  }
  // away: who is somewhere else just now, or null when nobody should come. Returns who is here.
  function add(st, now, away) {
    const v = p.view(), w = W(); if (!p.long()) return []; tick(now); if (v.x + v.half * 1.12 < X - 2.5) { since = 0; folk = []; return []; } since ||= now; prepare(); st.add('dome', here); if (!w) { st.add('cartSign', sign); return []; }
    st.add('ivy', here); st.add('urn', here); st.add('domeLamps', lit); G().trees().forEach((id, i) => { if (abs(TREES[i].tip[0] - v.x) < v.half * 1.12 + .6) st.add('tree:' + id, TREES[i]); }); flowers(now); if (!away) return []; company(now, away); folk = folk.filter(f => stand(st, f, now)); return folk.map(f => f.who);
  }
  const bouquet = () => since && W() && full ? { ...full, lod: p.view().half < 6 && !(p.view().past < .5) ? 1 : 2 } : null; // drawn on its own, lighter from far away
  // A gift that arrived, or a new week. Also asked for while the visitor is somewhere else.
  function tick(now = Date.now()) { if (!W()) return; const was = W().done; if (!G().bloom(now)) return; p.save(); if (W().done !== was && since) { folk = []; a.toast(`A new week, a new grand bouquet: ${name()}.`, 4200); p.refresh(); } }

  /* ---------- labels, and what lies under a finger ---------- */
  const make = f => { const b = document.createElement('button'); b.className = 'plot'; b.hidden = true; b.onclick = f; document.getElementById('plotLabels').append(b); return b; }, board = make(open), top = make(() => fill()), giver = make(thank);
  const near = () => { const v = p.view(); return !(v.walks && !(v.past > .4)); }, text = (b, html, cls, label) => { if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; } b.className = 'plot' + cls; b.setAttribute('aria-label', label); };
  let screen = '', roof = 0; const below = q => { const k = innerWidth + '/' + innerHeight; if (k !== screen) { screen = k; roof = 1 - 2 * (document.getElementById('bHome').getBoundingClientRect().bottom + 26) / innerHeight; } return [q[0], min(q[1], roof)]; }; // never behind the buttons at the top
  const TICK = '<svg viewBox="0 0 24 24" class="coin" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function labels(VP, shown) {
    const g = G(), w = W(); shown = shown && p.long() && near(); board.hidden = !shown || !!w; if (!board.hidden) { p.sign(board, VP, LETTERS, 1.80, 'Winter garden', p.cost(WINTER.level, WINTER.price)); board.setAttribute('aria-label', `Open the winter garden${g.level < WINTER.level ? ', from level ' + WINTER.level : ''}`); }
    const due = w?.full && !w.paid; top.hidden = !shown || !w || isWinter(p.tab()); if (!top.hidden) { p.pin(top, below(xform(VP, TOP))); due ? text(top, p.coin + WINTER.pays, ' ready sold', `Collect ${WINTER.pays} coins for the grand bouquet`) : text(top, w.full ? `${name()} ${TICK}` : `${name()} ${bar()} ${w.stems.length} / ${WINTER.size}`, ' goal', `${name()}: ${w.stems.length} of ${WINTER.size} flowers`); }
    const f = w?.gift && folk.find(f => f.s === GIVER && !f.gone); giver.hidden = !shown || !f || isWinter(p.tab()) || Date.now() - f.at < 3000; if (!giver.hidden) { const [x, z] = spotOn(SPOTS[GIVER].way, SPOTS[GIVER].way.L); p.pin(giver, xform(VP, [x, FLOOR + 1.9, z])); text(giver, sticker('i-' + w.gift.id), ' ready', `${folkById[f.who].name} brings flowers`); }
  }
  const from = (ray, q) => { const v = q.map((x, n) => x - ray.o[n]), t = v[0] * ray.d[0] + v[1] * ray.d[1] + v[2] * ray.d[2]; return hypot(...v.map((x, n) => x - ray.d[n] * t)); };
  function under(ray) { // the sign, whoever brings flowers, or the grand bouquet
    if (!p.long()) return null; const s = (Z + .8 - ray.o[2]) / ray.d[2], x = ray.o[0] + ray.d[0] * s - X, y = ray.o[1] + ray.d[1] * s; if (!near()) return abs(x) < R + .4 && y > 0 && y < H + RISE + .6 ? 'way' : null; if (!W()) return from(ray, LETTERS) < .9 ? 'sign' : null;
    if (W().gift && folk.some(f => f.s === GIVER && !f.gone) && from(ray, [X + 1.32, FLOOR + .8, Z + 1.95]) < .55) return 'giver'; return abs(x) < 1.75 && y > .3 && y < 4.2 ? 'urn' : null;
  }
  const canOpen = () => p.long() && !W() && G().level >= WINTER.level && G().coins >= WINTER.price, due = () => !!W() && (!!W().gift || (!!W().full && !W().paid));
  return { people: () => folk.map(f => f.who), prepare, add, bouquet, tick, labels, under, tap, bench, pick, fill, isOpen: () => !!W(), room: () => !!W() && !W().full, news: () => canOpen() || due(), calls: () => canOpen() || due(), canOpen, due, heading, start() { folk = []; since = 0; } };
}
