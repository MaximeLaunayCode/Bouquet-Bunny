// Bouquets for friends: the card you write, the envelope that arrives, and the pictures for the friend's widget.
import { DESIGNS, WORDS, read, tidy } from './parcel.js';
import { holdCard, platesOf, esc } from './cardview.js';
import { folkById } from './folk.js';
import { hears, tell, onKeyboard } from './app.js';
import { INKS, INK_NAMES, createPen, paint, read as strokes, write as inked } from './pen.js';

const $ = id => document.getElementById(id), HAND = 'Cav', INK = '#57382e', ROSE = '#c2465e', PAPER = '#fffaf0';
const EDGE = 44, STEP = 5; // how far the card keeps from the edge of the widget, and how big one pixel of the small outline is

// Where the card fits without touching a petal: beside the vase if it can, and otherwise the bouquet moves aside or up until there is room.
// size: the picture, card: the room the card needs. Returns {space, x, y}: how to frame the bouquet, and the corner of the card.
export function place(outline, [w, h], [cw, ch]) {
  const W = Math.round(w / STEP), H = Math.round(h / STEP), gap = 3, x1 = Math.round((w - EDGE - cw) / STEP) - gap, x2 = Math.round((EDGE + cw) / STEP) + gap, y1 = Math.round((h - EDGE - ch) / STEP) - gap;
  for (let foot = 0; ; foot += .04) {
    const a = outline(W, H, { foot }), left = new Int32Array(H).fill(W), right = new Int32Array(H).fill(-1); let lo = W, hi = -1;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (a[i] > 20) { if (x < left[y]) left[y] = x; right[y] = x; if (x < lo) lo = x; if (x > hi) hi = x; }
    let r = -1, l = W; for (let y = Math.max(0, y1); y < H; y++) { r = Math.max(r, right[y]); l = Math.min(l, left[y]); }
    const aside = Math.max(0, r - x1), over = Math.max(0, x2 - l), last = foot > .44; // how far the bouquet would have to move, to the left or to the right
    if (aside <= Math.max(0, lo - 2) || last) return { space: { foot, side: -aside * 2 / W }, x: w - EDGE - cw, y: h - EDGE - ch };
    if (over <= Math.max(0, W - 3 - hi)) return { space: { foot, side: over * 2 / W }, x: EDGE, y: h - EDGE - ch };
  }
}
const font = px => `600 ${px}px ${HAND}, Hand, cursive`;
// The words in as few lines as fit, as large as they can be.
function lines(x, text, w, h, big, small) {
  for (let px = big; ; px -= 2) {
    x.font = font(px); const out = ['']; for (const word of text.split(' ')) { const t = out.at(-1) ? out.at(-1) + ' ' + word : word; if (!out.at(-1) || x.measureText(t).width <= w) out[out.length - 1] = t; else out.push(word); }
    if (px <= small || out.length * px * .98 <= h && out.every(l => x.measureText(l).width <= w)) return { px, out };
  }
}
function sheet(x, w, h, r, fill) { x.save(); x.shadowColor = '#4a261a66'; x.shadowBlur = 22; x.shadowOffsetY = 9; x.fillStyle = fill; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, r); x.fill(); x.restore(); }
function scene(s, size, box, write) { const { space, x, y } = place(s.outline, size, box), c = document.createElement('canvas'), k = c.getContext('2d'); [c.width, c.height] = size; s.shoot(...size, space); k.drawImage(s.cv, 0, 0); k.translate(x + box[0] / 2, y + box[1] / 2); k.textAlign = 'center'; k.textBaseline = 'middle'; write(k); return c.toDataURL('image/jpeg', .88); }
// What is on the card: the words, the name and the drawing, on W by H of paper with its middle at 0, 0.
const W = 338, H = 258;
function face(x, p, bare) { // bare: it is painted onto paper that is already there
  x.save(); x.fillStyle = bare ? '#0000' : PAPER; x.beginPath(); x.roundRect(-W / 2, -H / 2, W, H, 4); x.fill(); x.clip(); x.textAlign = 'center'; x.textBaseline = 'middle'; const drawn = strokes(p.draw), n = lines(x, p.from.replaceAll(' ', '\u00a0'), W - 32, 50, 48, 26);
  if (p.text) { const t = lines(x, p.text, W - 32, H - 82, 68, 34), step = t.px * .98, top = -(t.out.length * step + 58) / 2; x.font = font(t.px); x.fillStyle = INK; t.out.forEach((l, i) => x.fillText(l, 0, top + (i + .5) * step, W - 16)); x.font = font(n.px); x.fillStyle = ROSE; x.fillText(p.from, 0, top + t.out.length * step + 33, W - 16); }
  else { x.font = font(drawn.length ? n.px * .8 : n.px * 1.3); x.fillStyle = ROSE; x.fillText(p.from, 0, drawn.length ? H / 2 - 28 : 0, W - 16); } // without words, a drawing has the paper to itself
  paint(x, drawn, -W / 2, -H / 2, W); x.restore();
}
// The same on a canvas of its own, as wide as it is shown.
function paperOf(p, wide, c = document.createElement('canvas'), bare) { const k = Math.max(1, wide * Math.min(3, devicePixelRatio || 1)) / W, x = c.getContext('2d'); c.width = Math.round(W * k); c.height = Math.round(H * k); x.translate(c.width / 2, c.height / 2); x.scale(k, k); face(x, p, bare); return c; }
// The bouquet with its card beside it: for the large widget, and lower for Messages, which cuts off the bottom of tall pictures.
const WIDGET = [1000, 1040], CHAT = [1000, 800];
function withCard(s, p, size = WIDGET) {
  const w = W + 34, h = H + 34, tilt = .055, box = [w * Math.cos(tilt) + h * Math.sin(tilt), h * Math.cos(tilt) + w * Math.sin(tilt)];
  return scene(s, size, box, x => { x.rotate(tilt); sheet(x, w, h, 12, '#fffdf8'); x.fillStyle = folkById[p.card].bg; x.beginPath(); x.roundRect(4 - w / 2, 4 - h / 2, w - 8, h - 8, 9); x.fill(); face(x, p); });
}
// The small widget: the bouquet, and a tag that says who sent it.
function withTag(s, p) {
  const x = document.createElement('canvas').getContext('2d'), words = 'From ' + p.from; let px = 86; do { px -= 2; x.font = font(px); } while (x.measureText(words).width > 760 && px > 50); const w = Math.min(912, x.measureText(words).width + 76), h = px + 36;
  return scene(s, [1000, 1000], [w, h], x => { sheet(x, w, h, h / 2, PAPER); x.font = font(px); x.fillStyle = INK; x.fillText(words, 0, 2, w - 50); });
}

export function createPost(a) {
  let card = a.store.get('card', DESIGNS[0]), now = null, held = null, turn = 0;
  const box = $('sCards'), text = $('sText'), from = $('sFrom'), dialog = $('parcel'), room = $('pRoom'), stage = $('pStage'), next = $('pNext'); if (!DESIGNS.includes(card)) card = DESIGNS[0];

  /* ---------- writing ---------- */
  const sheetNow = () => ({ card, text: text.value.trim(), from: from.value.trim() || 'your name', draw: inked(pen.lines) }), count = () => { $('sLeft').textContent = `${text.value.length} of ${WORDS}`; text.style.height = 'auto'; text.style.height = `${text.scrollHeight}px`; }, pick = id => { card = id; pad.style.setProperty('--edge', folkById[id].bg); for (const b of box.children) b.setAttribute('aria-checked', b.dataset.card === id); };
  // The card as it will arrive, to draw on. Cream ink would not show on it.
  let rest = 0, due = 0; const typing = () => document.activeElement === text || document.activeElement === from, soon = () => { due ||= requestAnimationFrame(() => { due = 0; show(pen.lines); }); };
  const pad = $('sPad'), inks = $('sInks'), show = l => { if (pad.clientWidth) paperOf({ ...sheetNow(), draw: inked(l) }, pad.clientWidth, pad); }, pen = createPen(pad, { show, change(l, gone) { $('sUndo').disabled = !l.length; $('sRedo').disabled = !gone.length; }, spot(e) { if (typing() || performance.now() < rest) return null; const r = pad.getBoundingClientRect(), k = pad.clientWidth; return [(e.clientX - r.left - pad.clientLeft) / k, (e.clientY - r.top - pad.clientTop) / k]; } }), dip = i => { pen.ink = i; for (const b of inks.querySelectorAll('[data-ink]')) b.setAttribute('aria-pressed', +b.dataset.ink === i); };
  inks.insertAdjacentHTML('afterbegin', INKS.map((c, i) => i ? `<button class="sw" data-ink="${i}" aria-label="${INK_NAMES[i]} pen" title="${INK_NAMES[i]}"><i style="background:${c}"></i></button>` : '').join('')); $('sUndo').innerHTML = a.icon('undo'); $('sRedo').innerHTML = a.icon('redo');
  inks.onclick = e => { const i = e.target.closest('[data-ink]')?.dataset.ink; if (i) { dip(+i); a.snd.tick(); } }; $('sUndo').onclick = () => { pen.undo(); a.snd.tick(); }; $('sRedo').onclick = () => { pen.redo(); a.snd.tick(); }; pad.addEventListener('pointerdown', () => { if (typing()) { rest = performance.now() + 500; document.activeElement.blur(); } }); // the first touch only puts the keyboard away, because the card moves then
  box.innerHTML = DESIGNS.map(id => `<button role="radio" data-card="${id}" aria-label="${folkById[id].name}'s card"></button>`).join('');
  box.onclick = e => { const id = e.target.closest('[data-card]')?.dataset.card; if (id) { pick(id); a.snd.tick(); } };
  text.oninput = () => { if (/\n/.test(text.value)) { text.value = text.value.replace(/\n/g, ' ').trimEnd(); text.blur(); } count(); soon(); }; from.oninput = soon; from.onkeydown = e => { if (e.key === 'Enter') from.blur(); };
  // The keyboard covers the bottom of the screen, so the sheet moves up above it, and while you type only the card and the words are left on it.
  // In the app, the app tells how high the keyboard is. A browser shows it by making the view smaller, and may push the page up as well.
  const view = window.visualViewport; let keys = 0, was = false;
  const lift = () => { const open = $('send').open, less = open && view ? innerHeight - view.height : 0, high = open ? Math.max(0, keys, less) : 0, st = $('send').style; st.setProperty('--high', `${high}px`); st.setProperty('--up', `${Math.max(0, high - (view?.offsetTop || 0))}px`); if ($('send').classList.toggle('typing', high > 120) !== was) { was = !was; soon(); } if (high) document.activeElement?.scrollIntoView({ block: 'nearest' }); };
  view?.addEventListener('resize', lift); view?.addEventListener('scroll', lift); onKeyboard(h => { keys = h; lift(); });
  $('send').addEventListener('close', () => { document.activeElement?.blur(); scrollTo(0, 0); });
  function send(way) {
    const b = a.pack(), p = b && tidy({ v: 1, ...b, card, text: text.value, from: from.value, draw: inked(pen.lines) }); if (!p) return; a.store.set('card', card); a.store.set('name', from.value.trim()); $('send').close(); a.snd.pick();
    setTimeout(() => tell('post', { way, file: JSON.stringify(p), from: from.value.trim(), photo: a.host(p, s => withCard(s, p, CHAT)).split(',')[1] }), 240); // once the sheet has gone, because the picture takes a moment
  }
  $('sGo').onclick = () => send('messages'); $('sMore').onclick = () => send('share');
  function write() {
    if (!a.pack()) return a.toast('Put a stem in first.'); for (const b of box.children) b.innerHTML ||= `<img src="assets/cards/${b.dataset.card}.webp" alt="" draggable="false">`;
    text.value = ''; from.value = a.store.get('name', ''); pick(card); dip(1); $('send').showModal(); count(); document.activeElement?.blur(); pen.clear(); document.fonts?.load(font(40)).then(() => show(pen.lines), () => { });
  }

  /* ---------- receiving: the envelope, the card, the bouquet ---------- */
  const letter = p => ({ who: p.card, text: p.text || 'For you', from: p.from }), step = s => { room.dataset.step = s; };
  const shown = (label, back) => { next.hidden = !label; next.textContent = label || ''; $('pBack').hidden = !back; };
  function lay() { held?.stop(); held = null; stage.textContent = ''; $('pHint').textContent = ''; }
  async function open(p, seen) {
    const mine = ++turn; lay(); now = p; $('pFrom').textContent = `A bouquet from ${p.from}`; await document.fonts?.load(font(40), p.text + p.from).catch(() => { }); if (mine !== turn) return;
    const photo = a.host(p, s => { s.shoot(900, 900); return s.cv.toDataURL('image/jpeg', .9); }); now.photo = photo; $('pBlur').style.backgroundImage = `url(${photo})`; if (!dialog.open) dialog.showModal(); document.activeElement?.blur(); a.pause(true); if (seen) return bouquet();
    step('shut'); shown(); stage.innerHTML = `<button class="post" aria-label="Open the envelope"><img src="assets/cards/${p.card}-envelope.webp" alt="" draggable="false"></button>`; $('pHint').textContent = 'Tap the envelope to open it'; const plates = platesOf(letter(p));
    // In a card with a drawing the words stand just as they did when it was made.
    stage.firstChild.onclick = async () => { a.snd.start(); a.snd.pick(); const got = await plates; if (mine !== turn || held) return; lay(); step('card'); held = holdCard(letter(p), got, { onOpen: () => { a.snd.place(2); shown('See the bouquet'); } }); held.el.classList.add('in'); stage.append(held.el); if (p.draw) held.el.querySelector('.page').replaceChildren(paperOf(p, 330, undefined, true)); setTimeout(() => { if (mine === turn) held?.open(); }, 900); };
  }
  function bouquet() {
    lay(); step('seen'); const p = now; stage.innerHTML = `<div class="print"><img src="${p.photo}" alt="The bouquet"></div><div class="words" style="--edge:${folkById[p.card].bg}"></div>`; const c = paperOf(p, 230); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${p.text} ${p.from}`); stage.lastChild.append(c); shown(hears('widgets') && 'Put on my Home Screen', true);
  }
  next.onclick = () => {
    if (room.dataset.step === 'card') { a.snd.vase(); return bouquet(); } const p = now; a.snd.vase(); next.disabled = true; next.textContent = 'One moment';
    setTimeout(() => { // the button changes first, because the pictures take a moment
      try { tell('widgets', { friend: a.host(p, s => ({ large: withCard(s, p).split(',')[1], small: withTag(s, p).split(',')[1], text: p.text, from: p.from })) }); $('pHint').textContent = 'It is on your From a friend widget. To add the widget, hold your Home Screen, then tap Edit and Add Widget.'; next.hidden = true; }
      finally { next.disabled = false; next.textContent = 'Put on my Home Screen'; }
    }, 60);
  };
  $('pBack').onclick = () => { dialog.close(); api.back?.(); };
  dialog.addEventListener('close', () => { turn++; lay(); step(''); a.pause(false); });

  const api = {
    write, back: null, pictures: p => a.host(p, s => [withCard(s, p), withTag(s, p)]),
    receive(text) { const p = read(text); if (!p) return a.toast('This bouquet could not be opened.', 3600); a.store.set('friend', p); return open(p); },
    again() { const p = tidy(a.store.get('friend', null)); if (p) return open(p, true); },
  };
  return api;
}
