// The menus are cut from paper: a few small pressed pictures from assets/ui, put together by the style sheet.
const DIR = 'assets/ui/', kept = [];
export const sticker = n => `<img src="${DIR + n}.webp" alt="" draggable="false">`;
// A flower or a vase as a sticker, with its name under it.
export const photo = (id, name) => `<div class="photo">${sticker('i-' + id)}</div><span${name.length > 12 ? ' class="long"' : ''}>${name}</span>`;
export const seal = (n, kind = '') => `<i class="seal ${kind}${String(n).length > 2 ? ' long' : ''}">${n}</i>`;
// Fetch every piece early, so that no page opens half empty.
export function unpack(items) {
  const names = ['sheet', 'slip', 'button', 'label', 'round', 'main', 'seal', 'count', 'coin', 'sun', ...[0, 1, 2, 3].map(i => 'tile-' + i), ...[0, 1, 2, 3, 4].map(i => 'bit-' + i), ...['plots', 'table', 'shop', 'letters', 'flowers', 'extras'].map(k => 't-' + k), ...items.map(s => 'i-' + s.id)];
  for (const n of names) { const i = new Image(); i.src = `${DIR + n}.webp`; kept.push(i); }
}
