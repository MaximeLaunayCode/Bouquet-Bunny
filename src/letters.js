// Letters as they look on screen: a paper card with a stamp, a postmark and the flowers they ask for.
import { folkById } from './folk.js';
const esc = s => s.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`);
const MARK = '<svg class="postmark" viewBox="0 0 120 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.800"><circle cx="34" cy="32" r="24"/><circle cx="34" cy="32" r="16"/><path d="M60 18q8-6 15 0t15 0 15 0M62 28q8-6 15 0t15 0 15 0M62 38q8-6 15 0t15 0 15 0M60 48q8-6 15 0t15 0 15 0"/></g><path fill="currentColor" d="M34 40c-7-5-9-8-9-11a4.600 4.600 0 0 1 9-1.500 4.600 4.600 0 0 1 9 1.500c0 3-2 6-9 11z"/></svg>';
export const hearts = n => `<span class="hearts" role="img" aria-label="Friendship ${n} of 5">${[0, 1, 2, 3, 4].map(i => `<svg viewBox="0 0 24 24" class="${i < n ? 'on' : ''}"><path d="M12 20C5 15 3 11.500 3 8.500A4.800 4.800 0 0 1 12 6.500 4.800 4.800 0 0 1 21 8.500C21 11.500 19 15 12 20z"/></svg>`).join('')}</span>`;
// stamps: {id: picture}. wants: [{html}] chips with a slot for the flower's picture.
export function letterHTML(l, stamps) {
  const p = folkById[l.who]; return `<article class="letter ${l.kind || 'ask'}" data-who="${l.who}"><header><div class="from"><h3>${p.name}</h3>${hearts(l.hearts || 0)}</div><div class="stamp" style="--bg:${p.bg}"><img src="${stamps[l.who]}" alt=""></div>${MARK}</header><p class="hand">${esc(l.text)}</p>${l.wants ? `<ul class="wants">${l.wants.map(w => `<li>${w}</li>`).join('')}</ul>` : ''}<footer>${l.foot || ''}</footer></article>`;
}
export const envelopeHTML = (who, stamps, extra = '') => `<button class="envelope ${extra}" data-open="${who}"><i></i><span class="stamp" style="--bg:${folkById[who].bg}"><img src="${stamps[who]}" alt=""></span><b>${folkById[who].name}</b></button>`;
