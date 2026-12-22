import { opening } from './garden.js';
// Ready-made arrangements that build themselves stem by stem. Items are "species:colour:count".
export const RECIPES = [
  { name: 'The Bloomroom bouquet', note: 'Peonies, daisies and a pink bow', look: 'morning', vase: 'flute', vc: 0, ribbon: 'rose', stems: opening },
  { name: 'Garden party', note: 'Roses and peonies straight from the border', look: 'morning', vase: 'celadon', vc: 0, ribbon: 'sage', items: ['eucalyptus:0:5', 'peony:0:3', 'rose:0:5', 'ranunculus:0:4', 'gypsophila:0:3', 'lavender:0:3', 'butterfly:1:1', 'bunny:0:1'] },
  { name: 'Late summer', note: 'Sunflowers with the last of the heat', look: 'golden', vase: 'clay', vc: 0, items: ['fern:0:3', 'sunflower:0:4', 'dahlia:1:3', 'berries:0:4', 'poppy:0:3', 'pampas:0:3', 'butterfly:0:1', 'teacup:0:1'] },
  { name: 'Blue hour', note: 'Hydrangea, delphinium and tiny lights', look: 'night', vase: 'porcelain', vc: 0, items: ['eucalyptus:0:4', 'hydrangea:0:4', 'anemone:0:4', 'delphinium:0:4', 'ranunculus:2:3', 'glowtwig:0:3', 'candle:0:1'] },
  { name: 'Rainy Sunday', note: 'White petals, green leaves, hot tea', look: 'rain', vase: 'cylinder', vc: 0, ribbon: 'sage', items: ['ruscus:0:5', 'hydrangea:2:2', 'tulip:4:6', 'anemone:0:4', 'gypsophila:0:3', 'daisy:0:3', 'teacup:2:1', 'bunny:1:1'] },
  { name: 'First blossom', note: 'A few branches and plenty of air', look: 'morning', vase: 'demijohn', vc: 2, items: ['blossom:0:5', 'ranunculus:1:3', 'tulip:2:4', 'butterfly:3:1', 'pebbles:0:1'] },
  { name: 'Desert postcard', note: 'Proteas, pampas and dried pods', look: 'golden', vase: 'clay', vc: 0, items: ['olive:0:4', 'protea:0:3', 'dahlia:0:3', 'pampas:1:4', 'lotus:0:2', 'bunnytail:0:4', 'cotton:0:2', 'pebbles:1:1'] },
  { name: 'Grandma’s kitchen', note: 'Whatever was open by the back door', look: 'morning', vase: 'pitcher', vc: 0, ribbon: 'cherry', items: ['fern:0:3', 'daisy:0:4', 'tulip:0:5', 'poppy:1:4', 'delphinium:1:3', 'gypsophila:0:2', 'teacup:1:1'] },
  { name: 'Hothouse', note: 'Lilies, orchids and one large leaf', look: 'rain', vase: 'fluted', vc: 2, items: ['monstera:0:4', 'lily:0:3', 'orchid:1:3', 'anemone:3:3', 'berries:1:3', 'fern:1:2', 'butterfly:1:1'] },
];
export const PROMPTS = ['Something for a rainy Sunday', 'A thank-you for a neighbour', 'Only two colours', 'The first warm day of spring', 'One tall thing, one tiny thing', 'A bouquet for someone who hates bouquets', 'Everything the bees would choose', 'What a rabbit would steal', 'Just greens and one surprise', 'The colours of your favourite jumper', 'For the kitchen table, nothing fancy', 'A little too much, on purpose'];
export const RIBBONS = [['none', 'No ribbon', null], ['rose', 'Rose', '#f78592'], ['cherry', 'Velvet', '#ae254a'], ['ivory', 'Ivory', '#ffe2ae'], ['sage', 'Sage', '#8caf82'], ['sky', 'Sky', '#93bfdd'], ['mustard', 'Mustard', '#d59a2c'], ['ink', 'Ink', '#29304f']];
