// A card you can hold: it leans with your finger, its foil glints, and a tap opens it upwards like a real one.
import { Press, heart, SW, SH, CW, CH, PAD } from './cards.js';
import { picture } from './load.js';
import { folkById } from './folk.js';
export const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const HEART = '<path d="M12 20C5 15 3 11.500 3 8.500A4.800 4.800 0 0 1 12 6.500 4.800 4.800 0 0 1 21 8.500C21 11.500 19 15 12 20z"/>';
export const hearts = n => `<span class="hearts" role="img" aria-label="Friendship ${n} of 5">${[0, 1, 2, 3, 4].map(i => `<svg viewBox="0 0 24 24" class="${i < n ? 'on' : ''}">${HEART}</svg>`).join('')}</span>`;
// Each word leans a little its own way and is written in turn when the card opens.
const words = t => t.split(' ').map((w, i) => `<span style="--i:${i};--dy:${((i * 37 + w.length * 13) % 7 / 3 - 1).toFixed(2)}">${esc(w)}</span>`).join(' ');
// What is written inside. wants: chips of the flowers asked for, pay: coins, shown as a foil seal on the paper tag that is the button.
export const pageHTML = l => { const p = folkById[l.who]; return `<div class="sheetlet${l.wants ? '' : ' note'}${l.from ? ' friend' : ''}" style="--scarf:${p.s};--hand:'${p.hand[0]}';--z:${p.hand[1]};--ink2:${p.hand[2]}"><p class="hand">${words(l.text)}</p><p class="sign"><span style="--i:${l.text.split(' ').length + 2};--dy:-2">${l.from ? esc(l.from) : p.name}</span>${l.from ? '' : hearts(l.hearts || 0)}</p>${l.gift ? `<div class="wants gifted"><li>${l.gift}</li></div>` : ''}${l.wants ? `<ul class="wants${l.wants.length > 3 ? ' four' : ''}">${l.wants.map(w => `<li>${w}</li>`).join('')}</ul>` : ''}<footer>${l.pay ? `<button class="tag"${l.wants ? '' : ' data-thanks="1"'}><span>${l.wants ? 'Make this bouquet' : 'Thank you!'}</span><i class="foil" aria-label="${l.pay} coins">${l.pay}</i></button>` : l.foot || ''}</footer></div>`; };
// The envelope a card arrives in, pressed like the cards (see bake.js).
const envelopes = {}; export const fetchEnvelopes = people => { for (const { id } of people) (envelopes[id] ||= new Image()).src = `${DIR + id}-envelope.webp`; };
export const envelopeHTML = who => `<button class="envelope" data-open="${who}" aria-label="Letter from ${folkById[who].name}"><img src="${DIR + who}-envelope.webp" alt="" draggable="false"></button>`;
// Cards are pressed ahead of time (see bake.js) and fetched when first needed.
const plates = new Map(), DIR = 'assets/cards/'; export const faces = Object.fromEntries(Object.keys(folkById).map(id => [id, DIR + id + '-face.webp']));
export const plate = n => { if (!plates.has(n)) { const p = Promise.all([n, n + '-map'].map(k => picture(`${DIR + k}.webp`))).then(([col, map]) => ({ col, map })); p.catch(() => plates.delete(n)); plates.set(n, p); } return plates.get(n); };
const frontOf = l => l.who + (l.kind === 'thanks' ? '-thanks' : '');
// A letter always opens: when its pressed card is not here within a few seconds, it comes as a plain one with a foil heart.
export const platesOf = async (l, wait = 5000) => { const soon = (n, inside) => Promise.race([plate(n), new Promise((_, no) => setTimeout(no, wait))]).catch(() => plain(l.who, inside)); const [front, back] = await Promise.all([soon(frontOf(l)), soon(l.who + '-inside', true)]); return { front, back }; };
function plain(who, inside) {
  const [col, map] = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = SW; c.height = SH; return c; }), c = col.getContext('2d'), m = map.getContext('2d'), board = (x, a) => { x.fillStyle = a; x.beginPath(); x.roundRect(PAD, PAD, CW, CH, 12); x.fill(); };
  board(c, inside ? '#fbeedb' : folkById[who].bg); m.fillStyle = '#000'; m.fillRect(0, 0, SW, SH); board(m, '#2a0000'); if (inside) return { col, map };
  c.lineWidth = 9; c.strokeStyle = '#fff6e6'; c.beginPath(); c.roundRect(PAD + 4.5, PAD + 4.5, CW - 9, CH - 9, 9); c.stroke(); for (const [x, a] of [[c, '#e6bd66'], [m, '#70ff00']]) { x.fillStyle = a; heart(x, SW / 2, SH / 2, 110); x.fill(); } return { col, map };
}
// Bring every card of those who live here in quietly, the ones on the table first, so that a tap opens a letter at once, also after the connection is gone.
export async function fetchCards(letters, people) { for (const n of new Set([...letters.flatMap(l => [frontOf(l), l.who + '-inside']), ...people.flatMap(({ id }) => [id, id + '-inside', id + '-thanks'])])) await plate(n).catch(() => { }); for (const f of people) document.fonts?.load(`20px '${f.hand[0]}'`).catch(() => { }); }
// A small picture of a card's cover.
export async function cover(l, w = 260) { const f = await plate(frontOf(l)), k = document.createElement('canvas'), c = document.createElement('canvas'); press ||= new Press(); k.width = SW; k.height = SH; press.print(f, k, .1, .1); c.width = w; c.height = Math.round(w * SH / SW); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(k, 0, 0, c.width, c.height); return c; }
let press;
// plates: {front, back} from paintCover and paintInside. Returns {el, open(), close(), toggle(), stop()}.
export function holdCard(l, plates, { onOpen } = {}) {
  press ||= new Press(); const name = l.from || folkById[l.who].name, el = document.createElement('div'); el.className = 'gift'; el.style.setProperty('--bg', folkById[l.who].bg);
  el.innerHTML = `<div class="lean"><i class="board"></i><div class="inner"><div class="page">${pageHTML(l)}</div><i class="fall"></i></div><button class="cover" aria-expanded="false" aria-label="Card from ${esc(name)}. Open it"><canvas class="front" width="${SW}" height="${SH}"></canvas><canvas class="back" width="${SW}" height="${SH}"></canvas></button></div>`;
  const q = s => el.querySelector(s), lean = q('.lean'), cover = q('.cover'), page = q('.page'), inner = q('.inner'), fall = q('.fall'), [F, B] = cover.children, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let a = 0, va = 0, goal = 0, tx = 0, ty = 0, gx = 0, gy = 0, t0 = performance.now(), last = t0, touch = -1e9, raf = 0, ink = 0, down = null, moved = false, seen = '', closed = null; document.fonts?.load(`20px '${folkById[l.who].hand[0]}'`).catch(() => { }); page.inert = true;
  // Flower pictures are copied onto small canvases: iPhones may blink an <img> while the page around it is being redrawn.
  for (const im of page.querySelectorAll('.wants img')) { const c = document.createElement('canvas'); c.width = c.height = 128; im.decode().catch(() => { }).then(() => { c.getContext('2d').drawImage(im, 0, 0, 128, 128); im.replaceWith(c); }); }
  // The note is written once, word after word. Driven from here and not by CSS animations: iPhones drop the pictures beside words that are animated on their own layers.
  const inks = [...el.querySelectorAll('.hand span,.sign span:first-child')], write = t => { ink = t; inks.forEach((w, i) => { const k = calm ? 1 : (t - i * .12) / .15; w.style.visibility = k > 0 ? 'visible' : 'hidden'; w.style.clipPath = k >= 1 ? 'none' : `inset(-40% ${(100 - Math.max(0, k) * 112).toFixed(0)}% -40% -8%)`; }); }; write(0);
  const point = e => { const r = el.getBoundingClientRect(); gx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1)); gy = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1)); touch = performance.now(); };
  el.addEventListener('pointermove', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 9) moved = true; point(e); }); el.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; moved = false; point(e); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(k, () => { down = null; });
  const set = o => { goal = o ? 1 : 0; cover.setAttribute('aria-expanded', !!o); cover.setAttribute('aria-label', o ? 'Close the card' : `Card from ${name}. Open it`); page.inert = !o; el.classList.toggle('open', !!o); if (o) onOpen?.(); };
  cover.addEventListener('click', () => { if (!moved) set(!goal); });
  const draw = () => {
    const A = Math.max(0, a) * 176, shut = a < .004 && !goal; if (shut !== closed) { closed = shut; inner.style.visibility = shut ? 'hidden' : ''; } // shut: nothing inside may show through the cover
     el.style.setProperty('--gx', `${(50 + tx * 60 + ty * 25).toFixed(1)}%`); lean.style.transform = `translateY(${a * 50}%) rotateX(${(-ty * 9 * (1 - a * .6)).toFixed(2)}deg) rotateY(${(tx * 11 * (1 - a * .5)).toFixed(2)}deg)`; cover.style.transform = `translateZ(1.5px) rotateX(${A.toFixed(2)}deg)`; fall.style.opacity = Math.max(0, 1 - a * 1.300);
    const back = A > 90, key = [back, tx.toFixed(3), ty.toFixed(3), a.toFixed(3)].join(); if (key === seen) return; seen = key; const s = Math.sin(a * Math.PI); press.print(back ? plates.back : plates.front, back ? B : F, back ? tx * .4 : tx, back ? ty * .35 - s * .3 : ty + s * .8, 1 - .22 * s);
  };
  const tick = now => {
    raf = requestAnimationFrame(tick); let dt = Math.min(.05, (now - last) / 1000); last = now; const step = dt, T = (now - t0) / 1000; let X = gx, Y = gy; if (now - touch > 1600) { X = calm ? 0 : Math.sin(T * .7) * .5; Y = calm ? 0 : Math.sin(T * .53 + 1) * .4; }
    const k = 1 - Math.exp(-dt * 7); tx += (X - tx) * k; ty += (Y - ty) * k; if (calm) a = goal; else while (dt > 0) { const h = Math.min(dt, .008); va += ((goal - a) * 46 - va * 11.500) * h; a += va * h; dt -= h; } if (Math.abs(goal - a) < .0004 && Math.abs(va) < .002) { a = goal; va = 0; } if (goal && a > .7 && ink < inks.length * .12 + .2) write(ink + step); draw();
  };
  raf = requestAnimationFrame(tick);
  return { el, open: () => set(true), close: () => set(false), toggle: () => set(!goal), pose: (o, x, y) => { cancelAnimationFrame(raf); if (o > .5) set(true); a = o; tx = x; ty = y; if (o === 1) write(99); seen = ''; draw(); }, stop: () => { cancelAnimationFrame(raf); el.remove(); } };
}
export const RATIO = CH / CW, SPILL = PAD / CW;
