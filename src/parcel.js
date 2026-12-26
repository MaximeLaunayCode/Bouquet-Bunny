// A bouquet on its way to a friend: what is in the file, and a careful look at one that comes in. Anybody could have written it.
import { byId, vaseById } from './library.js';
import { LOOKS } from './looks.js';
import { RIBBONS } from './recipes.js';
import { clamp } from './math.js';
import { read as strokes, write as inked } from './pen.js';

export const DESIGNS = ['nora', 'lou', 'mina', 'theo', 'ines', 'papaya'], WORDS = 60, NAME = 20; // the neighbours who are there from the start lend their cards
const MOST = 80; // stems in one bouquet
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), num = (v, lo, hi, d) => Number.isFinite(v) ? clamp(v, lo, hi) : d, line = (v, n) => typeof v === 'string' ? [...v.replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, ' ').trim()].slice(0, n).join('').replace(/ (?=[!?:;»])/g, '\u00a0') : '';
const list = (v, n) => Array.isArray(v) && v.length === n && v.every(Number.isFinite) ? v.map(x => clamp(x, -4, 4)) : null;

function stem(i) {
  if (!i || !own(byId, i.id)) return null; const s = byId[i.id], o = { id: i.id, c: num(i.c, 0, s.pal.length - 1, 0) | 0, w: num(i.w, -100, 100, 0), s: num(i.s, .5, 1.8, 1) };
  if (s.table) { const t = list(i.t, 2); return t && { ...o, t }; } const d = list(i.d, 3); return d && Math.hypot(...d) > .1 ? { ...o, d, L: num(i.L, .3, 5, 1.5) } : null;
}
export function tidy(p) {
  const b = p?.b; if (p?.v !== 1 || !b || !own(vaseById, b.vase) || !Array.isArray(b.items)) return null; const items = b.items.slice(0, MOST).map(stem).filter(Boolean); if (!items.length) return null;
  return { v: 1, look: own(LOOKS, p.look) ? p.look : 'morning', yaw: num(p.yaw, -1e4, 1e4, 0) % (Math.PI * 2), card: DESIGNS.includes(p.card) ? p.card : DESIGNS[0], text: line(p.text, WORDS), from: line(p.from, NAME) || 'a friend', draw: typeof p.draw === 'string' ? inked(strokes(p.draw)) : '',
    b: { v: 1, vase: b.vase, vc: num(b.vc, 0, vaseById[b.vase].pal.length - 1, 0) | 0, rb: RIBBONS.some(r => r[0] === b.rb && r[2]) ? b.rb : null, items } };
}
export const read = text => { try { return tidy(JSON.parse(text)); } catch { return null; } };
