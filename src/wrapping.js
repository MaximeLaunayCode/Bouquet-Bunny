// The wrapping room's rules: its papers, which flowers they suit, and what they cost. No drawing and no page access, like grow.js.
// The colour family of every flower, one letter for each of its colours in order: p pink, r red, o orange, y yellow, w white, l lilac, b blue, g green.
export const HUE = { peony: 'pwlo', daisy: 'wpy', tulip: 'oyplw', sunflower: 'yoy', rose: 'rpwol', lavender: 'lwp', cosmos: 'pwl', lily: 'opy', aster: 'lbp', poppy: 'row', ranunculus: 'ypwr', gerbera: 'rpy', forgetmenot: 'bp', gypsophila: 'wpb', zantedeschia: 'wpl', anemone: 'wlrr', dahlia: 'wrlw', hydrangea: 'bpgl', orchid: 'wpy', delphinium: 'bbwp', protea: 'pwr', blossom: 'pwp', berries: 'rby', wheat: 'yw', bunnytail: 'wpl', pampas: 'wpw', cotton: 'w', lotus: 'ogy' };
export const LEAVES = ['eucalyptus', 'fern', 'olive', 'ruscus', 'willow', 'monstera'];
export const WRAP = { level: 12, price: 2000, more: .25, suit: .25, share: .4, rest: 3600000 }; // more: what any paper adds to a price, suit: what a fitting one adds on top, share: how many of the flowers it must flatter, rest: how long a neighbour enjoys a present before the next
// suits: the colour families it flatters. c: outside, lining, ribbon. ink and pattern: what is printed on it. The first one comes with the room, the others are bought once.
export const PAPERS = {
  rose: { name: 'Rose', price: 0, level: 12, suits: 'p', c: ['#f3aab0', '#fff2e0', '#fffaf0'], ink: '#fff6ee', pattern: 'dots' },
  kraft: { name: 'Kraft', price: 60, level: 12, suits: 'og', c: ['#d9b184', '#fff2e0', '#ee8f9c'] },
  sage: { name: 'Sage', price: 100, level: 12, suits: 'wg', c: ['#a9cdbb', '#fff6e6', '#f3c469'], ink: '#fff6e6', pattern: 'dots' },
  lemon: { name: 'Lemon', price: 130, level: 12, suits: 'y', c: ['#f8dc86', '#fffaf0', '#8fbfae'], ink: '#fff4cf', pattern: 'checks' },
  lilac: { name: 'Lilac', price: 160, level: 13, suits: 'l', c: ['#c3b0de', '#fff2e0', '#fffaf0'], ink: '#e4d8f2', pattern: 'stripes' },
  sky: { name: 'Sky', price: 200, level: 13, suits: 'b', c: ['#a3cbe2', '#fffaf0', '#fff0c0'], ink: '#fffdf6', pattern: 'dots' },
  cherry: { name: 'Cherry', price: 240, level: 14, suits: 'r', c: ['#e2747d', '#fff2e0', '#fff2e0'], ink: '#f5c3bf', pattern: 'stripes' },
  moon: { name: 'Moonlight', price: 300, level: 15, suits: 'lbw', c: ['#827ab8', '#f6e2c0', '#f3c469'], ink: '#f6dba0', pattern: 'dots' },
};
// Does this paper flatter these stems? Leaves only count where there is nothing else.
export function suits(paper, stems) { const bloom = stems.filter(i => !LEAVES.includes(i.id)), l = bloom.length ? bloom : stems; return l.length > 0 && l.filter(i => PAPERS[paper].suits.includes(HUE[i.id]?.[i.c] || 'g')).length / l.length >= WRAP.share; }
// The colours it flatters, in words.
const NAMES = { p: 'pink', r: 'red', o: 'orange', y: 'yellow', w: 'white', l: 'lilac', b: 'blue', g: 'green' };
export const inWords = hues => [...hues].map(h => NAMES[h]).join(', ').replace(/, (\w+)$/, ' and $1'), flatters = paper => inWords(PAPERS[paper].suits);
