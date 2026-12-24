// The tea terrace's rules: what it costs, when its guests come and what they leave, and what can climb over it. No drawing and no page access, like grow.js.
const MIN = 60000;
// tables: how many come with it, more: what the next one costs. A bouquet on a table draws so many guests, one after another, and their tips add up to pays times its price in the shop.
export const TERRACE = { level: 18, price: 4500, tables: 1, all: 2, more: 1800, guests: 8, pays: 1.5, every: 15 * MIN, stay: [9 * MIN, 16 * MIN], first: 15000, leave: 40000 };
// Its climbing flowers: name, price, level. The first one comes with the terrace.
export const VINES = { wisteria: ['Wisteria', 0, 18], roses: ['Climbing roses', 300, 18], golden: ['Golden rain', 380, 18], jasmine: ['Jasmine', 450, 18] };
// The guests of one bouquet: {at: when they come, end: when they pay and go, tip}. They take the two chairs in turn. The first comes at once and does not stay long, so that you see how it works.
export function guestList(price, now, rnd) {
  const n = TERRACE.guests, share = Array.from({ length: n }, () => .8 + rnd() * .4), all = share.reduce((a, b) => a + b), sum = Math.round(price * TERRACE.pays); let paid = 0, part = 0;
  return share.map((s, i) => {
    const at = now + (i === 0 ? TERRACE.first : i === 1 ? TERRACE.first * 4 : i * TERRACE.every + (rnd() - .5) * 5 * MIN), end = at + (i < 2 ? (3 + i * 4) * MIN : TERRACE.stay[0] + rnd() * (TERRACE.stay[1] - TERRACE.stay[0])); part += s;
    const tip = Math.round(sum * part / all) - paid; paid += tip; return { at, end, tip };
  });
}
