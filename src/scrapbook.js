// The stickers in the menus: small pressed pictures from assets/ui.
const DIR = 'assets/ui/', kept = [];
export const sticker = n => `<img src="${DIR + n}.webp" alt="" draggable="false">`;
// A flower or a vase as a sticker, with its name under it.
export const photo = (id, name) => `<div class="photo">${sticker('i-' + id)}</div><span${name.length > 12 ? ' class="long"' : ''}>${name}</span>`;
export const seal = (n, kind = '') => `<i class="seal ${kind}${String(n).length > 2 ? ' long' : ''}">${n}</i>`;
// Fetch them all early, so that no tray opens half empty.
export function unpack(items) {
  const names = ['coin', 'sun', ...['plots', 'table', 'shop', 'letters', 'flowers', 'extras'].map(k => 't-' + k), ...items.map(s => 'i-' + s.id)];
  for (const n of names) { const i = new Image(); i.src = `${DIR + n}.webp`; kept.push(i); }
}
