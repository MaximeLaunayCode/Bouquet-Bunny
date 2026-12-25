// The tea terrace beside the house: setting its tables, the guests who come for a bouquet, its climbing flowers, and how it is drawn. Its rules are in seating.js and grow.js, its models in terrace.js.
import { TERRACE, VINES } from './seating.js';
import { deck, box, climber, lamps, BOXES, POSTS, TABLES, CHAIRS, BOARD, HALF, DECK, FRONT, TOP } from './terrace.js';
import { place } from './cart.js';
import { build, tuft, sitter, wayTime, TERRACE_AT } from './scenes.js';
import { furniture } from './furniture.js';
import { PIECES } from './decor.js';
import { line, PACE, TALL } from './walking.js';
import { folkById } from './folk.js';
import { byId, upright } from './library.js';
import { photo, seal, sticker } from './scrapbook.js';
import { smooth, lerp, lin, xform } from './math.js';

const { sin, cos, atan2, hypot, abs, PI } = Math, [X, , Z] = TERRACE_AT, WHITE = [0, 0, 0].map(() => [1, 1, 1]), GOLD = ['#ffcf57', '#ffe08a', '#fff2c0'].map(lin), PETALS = ['#f5b1b4', '#fff2dc', '#f7c65e'].map(lin);
const here = upright(TERRACE_AT, WHITE, { glow: .12 }), lit = upright(TERRACE_AT, WHITE, { glow: .9 }), sign = upright([X, 0, Z + BOARD[2]], WHITE, { glow: .1 }), LETTERS = [X, BOARD[1], Z + BOARD[2] + .12];
const at = i => [X + TABLES[i][0], DECK, Z + TABLES[i][1]], top = PIECES.table.top, stand = TABLES.map((_, i) => upright(at(i), WHITE, { glow: .2 })), SIZE = .8, ASIDE = .36; // SIZE: of a bouquet out here, beside one in the shop. ASIDE: how far to the side it is carried, so that a face looks past the flowers
// The way to every chair, from the street round the tables. floor: up onto the deck.
const WAYS = [[[-1.5, 2.95], [-2.0, 2.0]], [[.35, 2.95], [.1, 1.9]], [[.95, 2.95], [.58, 1.4], [.16, -.1]], [[1.75, 2.95], [1.62, 1.4], [1.98, .35]]], floor = z => DECK * smooth(Z + FRONT + .16, Z + FRONT - .10, z);
const SEATS = TABLES.map(([a, b], i) => CHAIRS[i].map(([x, z, face], n) => { const P = [X + a + x, DECK, Z + b + z], way = line([[23, 4.45], [X + 3.8, 4.2], ...WAYS[i * 2 + n].map(([x, z]) => [X + x, z]), [P[0], P[2]]]), d = atan2(x, z) + (x > 0 ? -.5 : .5); return { at: P, face: face * .7, floor, aside: ASIDE, pace: PACE * .92, way, gone: wayTime(way, PACE * .92), stool: upright(P, WHITE, { twist: -face, glow: .2 }), cup: [X + a + sin(d) * .37, DECK + top + .02, Z + b + cos(d) * .37] }; }));
export const isPatio = t => t === 'vines'; // choosing its climbing flowers, seen from close by

// a: what main.js lends us. p: what plot.js lends us, as in stall.js, and {ready: is there a bouquet to put down, free: not promised to somebody, spent: it has been used, show: draws a bouquet}.
export function createPatio(a, p) {
  let trying = null, since = 0, went = []; const G = () => p.G(), T = () => G().terrace; // trying: flowers that are not bought yet, since: when the visitor began to look, went: guests on their way out

  /* ---------- what a tap does ---------- */
  function open() {
    const g = G(), c = TERRACE.price; if (g.level < TERRACE.level) { a.snd.tick(); return a.toast(`The tea terrace opens at level ${TERRACE.level}. You are at level ${g.level}.`); }
    p.question(`Open a tea terrace beside your house for ${p.coin}${c}? Neighbours come to sit by your bouquets, and leave you tips.`, g.coins >= c ? 'Open it' : `You have ${g.coins}`, () => { a.dissolve(); if (!g.openTerrace()) return; prepare(); a.snd.vase(); for (const x of [-1.6, 0, 1.6]) a.burst([X + x, 2.6, Z + 1.4], GOLD, 12); a.toast('Your tea terrace is open! Put a bouquet on the table.', 4400); p.done(); }, g.coins < c);
  }
  function more() { const g = G(), c = g.tablePrice(); p.question(`Add a second table for two for ${p.coin}${c}?`, g.coins >= c ? 'Add it' : `You have ${g.coins}`, () => { if (!g.buyTable()) return; prepare(); const P = at(g.terrace.tables - 1); a.snd.vase(); a.burst([P[0], 1.4, P[2] + .3], GOLD, 10); p.done(); }, g.coins < c); }
  function collect(i) {
    const g = G(), r = g.takeTips(i); see(r.left); if (!r.got) return; if (tiny()) for (let k = i + 1; k < TABLES.length; k++) { const o = g.takeTips(k); r.got += o.got; r.levels = [...r.levels, ...(o.levels || [])]; }
    const P = at(i); a.burst([P[0], 1.7, P[2] + .3], GOLD, 12); a.snd.vase(); p.fly(tags[i], `+${r.got}`); p.done(r.levels);
  }
  function set(i = G().freeTable()) {
    if (i < 0) return a.toast('Every table has a bouquet. More guests are on their way.'); if (!p.ready()) return a.toast('Make a bouquet of 3 stems or more, then put it here.'); if (!p.free()) return a.toast('This bouquet is promised to a neighbour. Give it away first, or make another one.', 3600);
    if (!G().lay(i, a.B.save())) return; const P = at(i); p.spent(); a.burst([P[0], 1.9, P[2] + .2], PETALS, 12); a.snd.place(3); a.toast(a.store.get('told-terrace', 0) ? 'The first guest is on the way.' : 'Eight guests will come to sit by it, one after another, also while you are away.', 4600); a.store.set('told-terrace', 1); p.done();
  }
  function table(i) {
    const g = G(), t = T(); if (i >= t.tables) return more(); if (t.till[i]) return collect(i); const s = t.set[i]; if (!s) return set(i); a.snd.tick(); const now = Date.now(), l = s.guests.filter(q => now < q.at), who = s.guests.filter(q => q.who && q.at <= now && now < q.end).map(q => folkById[q.who].name);
    a.toast(`${who.length ? who.join(' and ') + (who.length > 1 ? ' enjoy' : ' enjoys') + ' your bouquet. ' : ''}${l.length ? `${l.length} more guest${l.length > 1 ? 's' : ''} will come, the next in ${p.clock(l[0].at - now)}.` : 'Nobody else will come for this one.'}`, 3600);
  }
  const tap = q => q === 'way' ? p.visit(2) : q === 'sign' ? open() : q === 'vines' ? grow() : table(q);
  function grow() { a.snd.tick(); if (!isPatio(p.tab())) p.go('vines'); a.tray(true); }

  /* ---------- the tray ---------- */
  function bench(row) { const g = G(); for (const id in VINES) { const [name, price] = VINES[id], b = document.createElement('button'); b.className = 'card'; b.dataset.id = id; b.innerHTML = photo(id, name, 'v-') + (g.hasVine(id) ? '' : seal(price)); b.setAttribute('aria-pressed', T().look === id); row.append(b); } }
  function pick({ dataset: { id } }) {
    const g = G(), [name, price] = VINES[id]; if (g.hasVine(id)) { if (T().look === id) return; T().look = id; prepare(); a.snd.place(3); return p.done(); }
    trying = id; prepare(); p.question(`${name} for ${p.coin}${price}?`, g.coins >= price ? 'Buy it' : `You have ${g.coins}`, () => { trying = null; if (g.buyVine(id)) { T().look = id; a.snd.vase(); p.done(); } grow(); }, g.coins < price, () => { trying = null; grow(); });
  }

  /* ---------- drawing ---------- */
  function prepare() {
    const R = a.R(), g = G(); if (!g.home.big) return; build(R, 'deck', deck, 7, 1, .5); if (!T()) return build(R, 'cartSign', place, 5); const look = trying || T().look;
    build(R, 'vine:' + look, climber(look), 7, 1, .5); build(R, 'vineBox', box, 7); build(R, 'patioLamps', lamps, 7); for (const id of ['table', 'chair']) build(R, `f:${id}:0`, furniture(id, 0, true, g.home.papers), 3, 1, .45);
  }
  const plants = BOXES.flatMap((x, b) => [['ranunculus', 1], ['daisy', 0], ['ranunculus', 2]].map(([id, c], i) => [id, c, [X + x + (i - 1) * .55, .98, Z + POSTS[0] + .19], { size: .42, n: 4, h: .36, seed: i * 4 + b * 7, wide: .16 }]));
  // away: who is somewhere else just now, or null when nobody should come. show(b, at, size, yaw): draws a bouquet, held(b): how it is carried. Returns who is here, or once the terrace is out of sight, who is on the way past the visitor.
  function add(st, now, away, show, held) {
    const g = G(), v = p.view(), t = T(); if (!g.home.big) return []; const right = v.x + v.half * 1.12; tick(now); if (right < 4) { since = 0; went = []; return []; } since ||= now; prepare(); const gone = v.x - v.half * 1.12 > X + HALF + .3; if (gone && !t) return []; if (!gone) st.add('deck', here); if (!t) { st.add('cartSign', sign); return []; }
    if (!gone) { st.add('vine:' + (trying || t.look), here); st.add('vineBox', here); st.add('patioLamps', lit); for (const o of plants) if (Math.abs(o[2][0] - v.x) < v.half * 1.12 + .3) tuft(st.add, ...o); } if (away) g.greet(now, away, since); const seen = [];
    for (let i = 0; i < t.tables; i++) {
      if (!gone) { st.add('f:table:0', stand[i]); for (const c of SEATS[i]) st.add('f:chair:0', c.stool); } const s = t.set[i], P = at(i); if (!s) continue; show(s.b, [P[0], P[1] + top + .01, P[2]], SIZE);
      if (away) s.guests.forEach((q, n) => { const c = SEATS[i][n % 2]; if (!q.who || q.came > now || now >= q.end || (gone && now - q.came > c.gone * 1500)) return; seen.push(q.who); if (sitter(st, q.who, c.way, c, (now - q.came) / 1000, null, now / 1000)) st.add('teacup', upright(c.cup, byId.teacup.pal[n % byId.teacup.pal.length].lin, { scale: .6, twist: n })); });
    }
    if (!away) return []; went = went.filter(w => { const s = (now - w.at) / 1000, c = SEATS[w.i][w.n % 2]; if (s > c.gone) return false; sitter(st, w.who, c.way, c, 99, s, now / 1000, w.last ? (put, up) => carry(w, put, up, show, held) : null); return true; });
    return [...(gone ? seen : g.sitting(now).map(q => q.who)), ...went.map(w => w.who)].filter(Boolean);
  }
  // The last guest takes the bouquet home, from the table into both arms.
  function carry(w, put, up, show, held) { const o = held(w.b), P = at(w.i), q = put([ASIDE * up, .286, .23 + o.girth * o.held / TALL]), e = smooth(0, 1, up); show(w.b, [lerp(P[0], q[0], e), lerp(P[1] + top, q[1], e) + sin(e * PI) * .25, lerp(P[2], q[2], e)], lerp(o.size * SIZE, o.held, e), true); }
  function see(left) { const now = Date.now(); for (const { i, n, g, b, last } of left) if (g.who && now - g.end < 9000 && since) { went.push({ i, n, who: g.who, at: now, b, last }); a.snd.pick(); const P = at(i); a.burst([P[0], 1.6, P[2] + .3], GOLD, 5); } }
  // Who has left since the last look. Also asked for while the visitor is somewhere else.
  function tick(now = Date.now()) { if (!T()) return []; const l = G().tend(now); if (l.length) { see(l); p.save(); } return l; }

  /* ---------- labels, and what lies under a finger ---------- */
  const make = f => { const b = document.createElement('button'); b.className = 'plot'; b.hidden = true; b.onclick = f; document.getElementById('plotLabels').append(b); return b; }, board = make(open), tags = TABLES.map((_, i) => make(() => table(i)));
  const tiny = () => p.view().half * 52 > innerWidth; // so small on the screen that one label speaks for both tables
  const near = () => { const v = p.view(); return !(v.walks && !(v.east && v.off > .4 && v.past < .6)); };
  function labels(VP, shown) {
    const g = G(), t = T(); shown = shown && g.home.big && near(); board.hidden = !shown || !!t; if (!board.hidden) { p.sign(board, VP, LETTERS, 1.80, 'Tea terrace', p.cost(TERRACE.level, TERRACE.price)); board.setAttribute('aria-label', `Open a tea terrace${g.level < TERRACE.level ? ', from level ' + TERRACE.level : ''}`); }
    const buys = t && g.coins >= (g.tablePrice() ?? 1 / 0); tags.forEach((b, i) => {
      const next = t && i >= t.tables; b.hidden = !shown || !t || isPatio(p.tab()) || (next && !buys) || (tiny() && t.till.some((m, k) => m && k < i)); if (b.hidden) return; const money = tiny() && t.till[i] ? g.tips() : t.till[i], free = !next && !t.set[i], call = free && !money && p.ready() && p.free(), P = at(i), c = SEATS[i][i].at; p.pin(b, xform(VP, money ? [c[0], DECK + 1.5 + 25 * p.view().half * 2 / innerWidth, c[2]] : [P[0], DECK + top + (next ? -.2 : free ? .35 : .5), P[2]]));
      const html = money ? p.coin + money : next ? `+ ${p.coin}${g.tablePrice()}` : call ? sticker('t-table') : ''; if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; } b.className = 'plot' + (money ? ' ready sold' : call ? ' ready' : html ? '' : ' bare'); b.setAttribute('aria-label', money ? `Collect ${money} coins in tips` : next ? 'Add a second table' : free ? `Table ${i + 1}, free` : `Table ${i + 1}, with your bouquet`);
    });
  }
  const from = (ray, q) => { const v = q.map((x, n) => x - ray.o[n]), t = v[0] * ray.d[0] + v[1] * ray.d[1] + v[2] * ray.d[2]; return hypot(...v.map((x, n) => x - ray.d[n] * t)); };
  function under(ray) { // the sign, a table or the climbing flowers
    const g = G(), t = T(); if (!g.home.big) return null; const s = (Z + POSTS[1] - ray.o[2]) / ray.d[2], x = ray.o[0] + ray.d[0] * s - X, y = ray.o[1] + ray.d[1] * s; if (!near()) return abs(x) < HALF + .3 && y > 0 && y < TOP + 1 ? 'way' : null; if (!t) return from(ray, LETTERS) < .9 ? 'sign' : null;
    let best = null, bd = .85; TABLES.forEach((_, i) => { if (i >= t.tables) return; const P = at(i); for (const h of [.6, 1.5]) { const d = from(ray, [P[0], DECK + h, P[2]]); if (d < bd) { bd = d; best = i; } } }); if (best != null) return best; return abs(x) < HALF + .3 && y > TOP - 1 && y < TOP + 1 ? 'vines' : null;
  }
  const canOpen = () => { const g = G(); return g.home.big && !T() && g.level >= TERRACE.level && g.coins >= TERRACE.price; };
  return { prepare, add, tick, labels, under, tap, bench, pick, grow, set, isOpen: () => !!T(), hasRoom: () => G().freeTable() >= 0, news: () => canOpen() || (G().tips() > 0 && G().freeTable() >= 0), calls: () => canOpen() || G().tips() > 0, heading: () => 'What climbs over it?', leave() { trying = null; }, start() { went = []; since = 0; } };
}
