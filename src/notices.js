// What the iPhone app may tell you while the game is closed: flowers in bloom, bouquets sold, letters. No drawing and no page access here.
// Things that happen close together become one message, with hours between two of them, a few at most, and none at night.
import { folkById } from './folk.js';
const MIN = 60000, HOUR = 60 * MIN;
export const NOTICE = { soon: 10 * MIN, join: 45 * MIN, span: 2 * HOUR, apart: 3 * HOUR, most: 3, night: [21.5, 9] };

const listed = l => l.length < 2 ? l.join('') : l.length < 4 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : `${l.slice(0, 2).join(', ')} and ${l.length - 2} more`;
const count = (n, one, many) => n === 1 ? one : `${n} ${many}`;
// By the clock on the wall: a message that would come at night waits for the morning.
function awake(at) { const d = new Date(at), h = d.getHours() + d.getMinutes() / 60, [from, to] = NOTICE.night; if (h < from && h >= to) return at; if (h >= from) d.setDate(d.getDate() + 1); d.setHours(to, 0, 0, 0); return d.getTime(); }

function words(events) {
  const of = k => events.filter(e => e.kind === k).map(e => e.it), pots = of('bloom'), sales = of('sold'), post = of('letter'), out = [];
  if (pots.length) out.push(['In bloom', `Ready to pick in your greenhouse: ${listed([...new Set(pots)])}.`]);
  if (sales.length) out.push([sales.length === 1 ? 'A bouquet is sold' : 'Your bouquets are sold', `${count(sales.length, `${folkById[sales[0].who].name} bought a bouquet`, 'bouquets found a home')}. ${sales.reduce((s, b) => s + b.price, 0)} coins wait in your shop.`]);
  if (post.length) out.push([post.length === 1 ? `${folkById[post[0].who].name} wrote to you` : 'You have post', `${count(post.length, 'A letter waits', 'letters wait')} in your letter box.`]);
  return { title: out[0][0], body: out.map(o => o[1]).join(' ') };
}

// g: the garden, name: what a flower is called. Returns the messages to come, [{at, title, body}].
export function notices(g, name, now = Date.now()) {
  const events = [...g.pots.filter(Boolean).map(p => ({ kind: 'bloom', at: p.end, it: name(p.id).toLowerCase() })), ...g.shop.filter(Boolean).map(s => ({ kind: 'sold', at: s.end, it: s })), ...g.letters.map(l => ({ kind: 'letter', at: l.at, it: l }))].filter(e => e.at > now).sort((a, b) => a.at - b.at), out = [];
  while (events.length && out.length < NOTICE.most) {
    const first = events[0].at; let at = first; for (const e of events) if (e.at - at <= NOTICE.join && e.at - first <= NOTICE.span) at = e.at; else break;
    at = awake(Math.max(at, now + NOTICE.soon, out.length ? out.at(-1).at + NOTICE.apart : 0)); let n = 0; while (n < events.length && events[n].at <= at) n++;
    out.push({ at, ...words(events.splice(0, n)) });
  }
  return out;
}
