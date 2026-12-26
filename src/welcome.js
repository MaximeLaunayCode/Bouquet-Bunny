// The bouquet on the title screen: a new one every time. It keeps the full, round shape of the opening bouquet and changes
// everything else: the flowers, their colours, who stands where, the vase and the bow.
import { opening } from './garden.js';
import { byId } from './library.js';
// Colour families that go well together. "species:colour"; every part lists more than a bouquet needs, so one family gives many bouquets.
const MOODS = {
  bunny: { big: ['peony:0', 'peony:2', 'rose:1', 'dahlia:3'], mid: ['cosmos:0', 'ranunculus:0', 'ranunculus:1', 'cosmos:2'], small: ['daisy:0', 'tulip:0', 'tulip:2', 'aster:0'], line: ['lavender:0', 'delphinium:3'], fill: ['gypsophila:0', 'forgetmenot:0', 'gypsophila:1'], vase: ['flute:0', 'lilac:0', 'blush:0', 'hobnail:0'], bow: ['rose', 'cherry'] },
  sunny: { big: ['sunflower:0', 'sunflower:2', 'gerbera:2', 'rose:3'], mid: ['ranunculus:0', 'gerbera:1', 'lily:2', 'ranunculus:2'], small: ['daisy:0', 'daisy:2', 'tulip:1', 'poppy:1'], line: ['wheat:0', 'delphinium:1'], fill: ['gypsophila:0', 'forgetmenot:0'], vase: ['pitcher:0', 'sky:0', 'clay:0', 'basket:0'], bow: ['sky', 'mustard'] },
  meadow: { big: ['hydrangea:0', 'anemone:0', 'peony:1', 'hydrangea:1'], mid: ['cosmos:1', 'cosmos:0', 'anemone:1', 'ranunculus:2'], small: ['daisy:0', 'aster:1', 'aster:0', 'poppy:2'], line: ['delphinium:0', 'delphinium:1', 'lavender:0'], fill: ['forgetmenot:0', 'gypsophila:2', 'gypsophila:0'], vase: ['porcelain:0', 'delft:0', 'sky:1', 'moon:1'], bow: ['sky', 'ivory'] },
  apricot: { big: ['rose:3', 'peony:3', 'dahlia:0', 'rose:2'], mid: ['ranunculus:0', 'lily:0', 'ranunculus:1', 'cosmos:1'], small: ['tulip:0', 'tulip:4', 'daisy:2', 'poppy:1'], line: ['wheat:1', 'pampas:0', 'blossom:1'], fill: ['gypsophila:0', 'bunnytail:0', 'berries:2'], vase: ['celadon:0', 'stoneware:0', 'flute:1', 'terracotta:1'], bow: ['ivory', 'sage', 'mustard'] },
  berry: { big: ['rose:4', 'anemone:3', 'dahlia:2', 'peony:0'], mid: ['ranunculus:3', 'anemone:0', 'cosmos:2', 'ranunculus:1'], small: ['tulip:3', 'aster:0', 'aster:2', 'daisy:0'], line: ['lavender:0', 'orchid:1', 'delphinium:3'], fill: ['berries:0', 'gypsophila:1', 'berries:1'], vase: ['lilac:1', 'blush:0', 'celadon:2', 'porcelain:0'], bow: ['cherry', 'rose'] },
  cream: { big: ['peony:1', 'rose:2', 'hydrangea:2', 'protea:1'], mid: ['ranunculus:2', 'anemone:0', 'cosmos:1', 'lily:0'], small: ['daisy:0', 'tulip:4', 'zantedeschia:0', 'poppy:2'], line: ['blossom:1', 'delphinium:2', 'lavender:1'], fill: ['gypsophila:0', 'cotton:0', 'bunnytail:0'], vase: ['celadon:0', 'moon:0', 'hobnail:1', 'sky:2'], bow: ['sage', 'ivory'] },
  spring: { big: ['peony:0', 'rose:1', 'hydrangea:3', 'peony:2'], mid: ['ranunculus:0', 'ranunculus:1', 'cosmos:0', 'gerbera:2'], small: ['tulip:1', 'tulip:2', 'tulip:3', 'daisy:0'], line: ['blossom:0', 'blossom:2', 'lavender:2'], fill: ['forgetmenot:0', 'forgetmenot:1', 'gypsophila:0'], vase: ['hobnail:2', 'flute:2', 'pitcher:1', 'blush:1'], bow: ['rose', 'sage', 'sky'] },
  poppy: { big: ['rose:0', 'gerbera:0', 'dahlia:1', 'peony:3'], mid: ['ranunculus:3', 'anemone:2', 'gerbera:1', 'ranunculus:2'], small: ['poppy:0', 'daisy:0', 'tulip:0', 'poppy:2'], line: ['delphinium:0', 'wheat:0', 'lavender:0'], fill: ['berries:0', 'gypsophila:0', 'forgetmenot:0'], vase: ['clay:0', 'terracotta:0', 'pitcher:0', 'porcelain:1'], bow: ['cherry', 'mustard'] },
};
const PART = { peony: 'big', cosmos: 'mid', ranunculus: 'mid', daisy: 'small', tulip: 'small', lavender: 'line', gypsophila: 'fill', forgetmenot: 'fill' }, GREENS = { eucalyptus: ['eucalyptus:0', 'eucalyptus:1', 'eucalyptus:2'], ruscus: ['ruscus:0', 'fern:0'], olive: ['olive:0', 'olive:1', 'willow:0'], fern: ['fern:0', 'fern:1'] };
const pick = a => a[Math.floor(Math.random() * a.length)];
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Every colour family comes up once before any returns, also from one visit to the next, and the same one never comes twice in a row.
export function welcome(store) {
  let bag = [store.get('welcome', null)].flat().filter(m => MOODS[m]); const last = bag[0]; bag = bag.slice(1);
  if (!bag.length) { bag = mix(Object.keys(MOODS)); if (bag[0] === last) bag.push(bag.shift()); }
  store.set('welcome', bag); return arrange(MOODS[bag[0]]);
}

function arrange(m) {
  const turn = (Math.random() - .5) * 1.1, flip = Math.random() < .5 ? -1 : 1, c = Math.cos(turn), s = Math.sin(turn), [vase, vc] = pick(m.vase).split(':');
  const hand = {}; for (const k of ['big', 'mid', 'small', 'line', 'fill']) hand[k] = mix(m[k]).slice(0, k === 'line' ? 1 : k === 'small' ? 3 : 2); // two or three kinds of each, so that it reads as one bouquet
  const green = {}; for (const k in GREENS) green[k] = pick(GREENS[k]);
  const n = {}, stems = opening.map(([id, , o]) => {
    const part = PART[id], kinds = hand[part], to = kinds ? kinds[n[part] = ((n[part] ?? -1) + 1) % kinds.length] : green[id], [kind, col] = to.split(':'), d = o.dir, x = d[0] * flip;
    const fit = kinds && part !== 'line' ? Math.min(1.12, Math.max(.85, byId[id].r / byId[kind].r)) : 1;
    return [kind, +col, { dir: [x * c + d[2] * s, d[1], d[2] * c - x * s], L: o.L, scale: o.scale * fit }];
  });
  return { vase, vc: +vc, ribbon: Math.random() < .8 ? pick(m.bow) : null, stems };
}
