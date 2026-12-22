// The menus are pages of a scrapbook, put together from the small pressed pictures in assets/ui.
const DIR = 'assets/ui/', kept = [];
export const sticker = n => `<img src="${DIR + n}.webp" alt="" draggable="false">`;
// A flower or a vase taped to the page with its name under it. i: its place in the row, which decides the paper and the tape.
export const photo = (id, name, i) => `<div class="photo p${i % 10}">${sticker('i-' + id)}</div><span${name.length > 12 ? ' class="long"' : ''}>${name}</span>`;
export const seal = (n, kind = '') => `<i class="seal ${kind}${String(n).length > 2 ? ' long' : ''}">${n}</i>`;
// Fetch every piece early, so that no page opens half empty.
export function unpack(items) {
  const names = ['ring', 'slip', 'button', 'label', 'round', 'dot', 'dot-on', 'seal', 'count', 'coin', 'sun', ...[0, 1, 2, 3].map(i => 'tape-' + i), ...[0, 1, 2, 3, 4].map(i => 'bit-' + i), ...[...Array(10).keys()].map(i => 'photo-' + i), ...['plots', 'table', 'shop', 'letters', 'flowers', 'greens', 'extras', 'vase'].map(k => 't-' + k), ...items.map(s => 'i-' + s.id)];
  for (const n of names) { const i = new Image(); i.src = `${DIR + n}.webp`; kept.push(i); }
}
