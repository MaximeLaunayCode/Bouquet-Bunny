// Bouquets for friends: the card you write, the envelope that arrives, and the pictures for the friend's widget.
import { DESIGNS, WORDS, read, tidy } from './parcel.js';
import { holdCard, platesOf, esc } from './cardview.js';
import { folkById } from './folk.js';
import { develop, printSize, retakeWidth } from './photo.js';
import { hears, tell, onKeyboard } from './app.js';
import { INKS, INK_NAMES, createPen, paint, read as strokes, write as inked } from './pen.js';

const $ = id => document.getElementById(id), HAND = 'Cav', INK = '#57382e', ROSE = '#c2465e', PAPER = '#fffaf0';
const font = px => `600 ${px}px ${HAND}, Hand, cursive`;
// The words in as few lines as fit, as large as they can be.
function lines(x, text, w, h, big, small) {
  for (let px = big; ; px -= 2) {
    x.font = font(px); const out = ['']; for (const word of text.split(' ')) { const t = out.at(-1) ? out.at(-1) + ' ' + word : word; if (!out.at(-1) || x.measureText(t).width <= w) out[out.length - 1] = t; else out.push(word); }
    if (px <= small || out.length * px * .98 <= h && out.every(l => x.measureText(l).width <= w)) return { px, out };
  }
}
function sheet(x, w, h, r, fill) { x.save(); x.shadowColor = '#4a261a66'; x.shadowBlur = 22; x.shadowOffsetY = 9; x.fillStyle = fill; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, r); x.fill(); x.restore(); }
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
// Soft colours from the photo, to stand behind it. Canvases on iPhones cannot blur, but a tiny picture made large again looks the same.
function backdrop(x, photo, w, h) {
  let c = photo; const m = Math.max(w, h), square = (n, cut) => { const d = document.createElement('canvas'), y = d.getContext('2d'), z = Math.min(c.width, c.height) - cut * 2; d.width = d.height = n; y.imageSmoothingQuality = 'high'; y.drawImage(c, (c.width - z) / 2, (c.height - z) / 2, z, z, 0, 0, n, n); c = d; };
  for (let n = 512; n >= 16; n /= 2) square(n, 0); square(128, 1); x.drawImage(c, (w - m) / 2, (h - m) / 2, m, m);
}
const FRONT = { f: 0, plain: false, line: '', ink: '' }, TILT = -.026, LEAN = .045; // FRONT: the print of a bouquet that came without a photo of its own
const picture = (w, h, k, f) => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w * k; c.height = h * k; x.scale(k, k); x.imageSmoothingQuality = 'high'; f(x); return c.toDataURL('image/jpeg', .88).split(',')[1]; };
function lay(x, print, w, h, at) { x.save(); x.translate(...at); x.rotate(TILT); sheet(x, w, h, 8, PAPER); x.drawImage(print, -w / 2, -h / 2, w, h); x.restore(); }
// The print with its card beside it: for the large widget, and lower for Messages, which cuts off the bottom of tall pictures. The card may lie on the paper around the photo, but never on the photo. In Messages the card stands on the left, because our icon lies on that corner of the picture above it.
const WIDGET = [1000, 1040], CHAT = [1000, 800];
function together(p, photo, [w, h], k = 1) {
  const s = p.shot || FRONT, d = printSize(s), cw = W + 34, ch = H + 34, free = w - cw - 52, z = Math.min(free / (1 + d.side + d.h * .03), (h - 64) / (d.h + d.w * .03)), print = develop(photo, s, z * k);
  const left = h < w, middle = Math.max(d.w * z / 2 + 28, free / 2 + 12), card = w - cw / 2 - 20;
  return picture(w, h, k, x => {
    backdrop(x, photo, w, h); lay(x, print, d.w * z, d.h * z, [left ? w - middle : middle, h / 2]);
    x.translate(left ? w - card : card, h - ch / 2 - 28); x.rotate(left ? -LEAN : LEAN); sheet(x, cw, ch, 12, '#fffdf8'); x.fillStyle = folkById[p.card].bg; x.beginPath(); x.roundRect(4 - cw / 2, 4 - ch / 2, cw - 8, ch - 8, 9); x.fill(); face(x, p);
  });
}
// The small widget: the print, with who sent it written on its paper.
function signed(p, photo) {
  const s = { ...(p.shot || FRONT), plain: false, line: 'From ' + p.from }, d = printSize(s), z = 920 / d.h, print = develop(photo, s, z, ROSE);
  return picture(1000, 1000, 1, x => { backdrop(x, photo, 1000, 1000); lay(x, print, d.w * z, 920, [500, 500]); });
}

export function createPost(a) {
  let card = a.store.get('card', DESIGNS[0]), chosen = null, now = null, held = null, turn = 0;
  const box = $('sCards'), text = $('sText'), from = $('sFrom'), dialog = $('parcel'), room = $('pRoom'), stage = $('pStage'), next = $('pNext'); if (!DESIGNS.includes(card)) card = DESIGNS[0];

  const retake = p => a.retake(p, retakeWidth(p.shot || FRONT));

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
    const p = chosen && tidy({ v: 1, ...chosen.p, card, text: text.value, from: from.value, draw: inked(pen.lines) }); if (!p) return; a.store.set('card', card); a.store.set('name', from.value.trim()); $('send').close(); a.snd.pick();
    setTimeout(() => tell('post', { way, file: JSON.stringify(p), from: from.value.trim(), photo: together(p, retake(p), CHAT, 1.6) }), 240); // once the sheet has gone, because the picture takes a moment
  }
  $('sGo').onclick = () => send('messages'); $('sMore').onclick = () => send('share');
  // First a photo is chosen, or taken, and then the card is added to it.
  const paper = $('send').querySelector('.sheet');
  function choose() {
    const l = a.store.get('photos', []); paper.dataset.step = 'pick'; document.activeElement?.blur(); $('sPhotos').innerHTML = l.length ? '' : '<p>The photos you take will stand here.</p>';
    l.forEach((one, i) => { const b = document.createElement('button'), im = new Image(); im.src = one.img; im.alt = `Photo ${l.length - i}`; im.draggable = false; b.append(im); b.onclick = () => { a.snd.pick(); use(one); }; $('sPhotos').append(b); });
  }
  function use(one) { chosen = one; $('sPrint').src = one.img; paper.dataset.step = 'card'; $('send').querySelector('.pageful').scrollTo(0, 0); count(); soon(); }
  $('sChange').onclick = () => { a.snd.tick(); choose(); };
  $('sCamera').onclick = () => { a.snd.tick(); $('send').close(); a.camera(); }; $('sFresh').onclick = () => { $('send').close(); a.fresh(); };
  function write(one) { // one: the photo to send, when it is already known
    for (const b of box.children) b.innerHTML ||= `<img src="assets/cards/${b.dataset.card}.webp" alt="" draggable="false">`;
    text.value = ''; from.value = a.store.get('name', ''); pick(card); dip(1); $('send').showModal(); pen.clear(); if (one) use(one); else choose(); document.activeElement?.blur(); document.fonts?.load(font(40)).then(() => show(pen.lines), () => { });
  }

  /* ---------- receiving: the envelope, the card, the bouquet ---------- */
  const letter = p => ({ who: p.card, text: p.text || 'For you', from: p.from }), step = s => { room.dataset.step = s; };
  const shown = (label, back) => { next.hidden = !label; next.textContent = label || ''; $('pBack').hidden = !back; };
  function clear() { held?.stop(); held = null; stage.textContent = ''; $('pHint').textContent = ''; }
  async function open(p, seen) {
    const mine = ++turn; clear(); now = p; $('pFrom').textContent = `A bouquet from ${p.from}`; await document.fonts?.load(font(40), p.text + p.from).catch(() => { }); if (mine !== turn) return;
    now.photo = retake(p); $('pBlur').style.backgroundImage = `url(${now.photo.toDataURL('image/jpeg', .5)})`; if (!dialog.open) dialog.showModal(); document.activeElement?.blur(); a.pause(true); if (seen) return bouquet();
    step('shut'); shown(); stage.innerHTML = `<button class="post" aria-label="Open the envelope"><img src="assets/cards/${p.card}-envelope.webp" alt="" draggable="false"></button>`; $('pHint').textContent = 'Tap the envelope to open it'; const plates = platesOf(letter(p));
    // In a card with a drawing the words stand just as they did when it was made.
    stage.firstChild.onclick = async () => { a.snd.start(); a.snd.pick(); const got = await plates; if (mine !== turn || held) return; clear(); step('card'); held = holdCard(letter(p), got, { onOpen: () => { a.snd.place(2); shown('See the bouquet'); } }); held.el.classList.add('in'); stage.append(held.el); if (p.draw) held.el.querySelector('.page').replaceChildren(paperOf(p, 330, undefined, true)); setTimeout(() => { if (mine === turn) held?.open(); }, 900); };
  }
  function bouquet() {
    clear(); step('seen'); const p = now; const print = develop(p.photo, p.shot || FRONT, 1000); print.className = 'print'; print.setAttribute('role', 'img'); print.setAttribute('aria-label', 'The bouquet'); stage.innerHTML = `<div class="words" style="--edge:${folkById[p.card].bg}"></div>`; const c = paperOf(p, 230); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${p.text} ${p.from}`); stage.lastChild.append(c); stage.prepend(print); shown(hears('widgets') && 'Put on my Home Screen', true);
  }
  next.onclick = () => {
    if (room.dataset.step === 'card') { a.snd.vase(); return bouquet(); } const p = now; a.snd.vase(); next.disabled = true; next.textContent = 'One moment';
    setTimeout(() => { // the button changes first, because the pictures take a moment
      try { tell('widgets', { friend: { large: together(p, p.photo, WIDGET), small: signed(p, p.photo), text: p.text, from: p.from } }); $('pHint').textContent = 'It is on your From a friend widget. To add the widget, hold your Home Screen, then tap Edit and Add Widget.'; next.hidden = true; }
      finally { next.disabled = false; next.textContent = 'Put on my Home Screen'; }
    }, 60);
  };
  $('pBack').onclick = () => { dialog.close(); api.back?.(); };
  dialog.addEventListener('close', () => { turn++; clear(); step(''); a.pause(false); });

  const api = {
    write, back: null, pictures: p => { const photo = retake(p); return [together(p, photo, WIDGET), signed(p, photo), together(p, photo, CHAT)]; },
    receive(text) { const p = read(text); if (!p) return a.toast('This bouquet could not be opened.', 3600); a.store.set('friend', p); return open(p); },
    again() { const p = tidy(a.store.get('friend', null)); if (p) return open(p, true); },
  };
  return api;
}
