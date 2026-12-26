// Coloured pens: draw with a finger or a mouse, keep the drawing as short text, and paint it on any canvas at any size.
// A drawing is a list of lines { ink, p: [x, y, x, y, ...] } in thousandths of the width of what it is drawn on.
export const INKS = ['#fffaf0', '#cf566c', '#f0b445', '#6f9a5b', '#5b86b5', '#57382e'], INK_NAMES = ['White', 'Rose', 'Yellow', 'Green', 'Blue', 'Brown'];
const WIDE = 13, LONG = 12000, LINES = 300, clampTo = (v, a) => Math.max(-a, Math.min(a, v)); // how thick a line is, how many letters a drawing may take as text, and how many lines

// Paints lines with their origin at x, y. k: how many pixels a width of one is.
export function paint(c, lines, x, y, k) {
  c.save(); c.translate(x, y); c.scale(k / 1000, k / 1000); c.lineCap = c.lineJoin = 'round'; c.lineWidth = WIDE;
  for (const { ink, p } of lines) {
    c.strokeStyle = INKS[ink]; c.beginPath(); c.moveTo(p[0], p[1]); if (p.length < 4) c.lineTo(p[0] + .1, p[1]);
    for (let i = 2; i < p.length - 2; i += 2) c.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2); // round through the middles
    if (p.length > 3) c.lineTo(p[p.length - 2], p[p.length - 1]); c.stroke();
  }
  c.restore();
}

// Leaves out the points that a line passes close to anyway.
function thin(p, near = 1.6) {
  const n = p.length / 2; if (n < 3) return p; const keep = new Uint8Array(n), todo = [[0, n - 1]]; keep[0] = keep[n - 1] = 1;
  while (todo.length) { const [a, b] = todo.pop(), X = p[a * 2], Y = p[a * 2 + 1], dx = p[b * 2] - X, dy = p[b * 2 + 1] - Y, l = dx * dx + dy * dy; let far = near, at = 0; for (let i = a + 1; i < b; i++) { const x = p[i * 2] - X, y = p[i * 2 + 1] - Y, t = l ? Math.max(0, Math.min(1, (x * dx + y * dy) / l)) : 0, d = Math.hypot(x - dx * t, y - dy * t); if (d > far) { far = d; at = i; } } if (at) { keep[at] = 1; todo.push([a, at], [at, b]); } }
  return p.filter((_, i) => keep[i >> 1]);
}

// As text: the ink, the first point, then every step from one point to the next.
export const write = lines => lines.map(({ ink, p }) => ink + ':' + p.map((v, i) => i < 2 ? v : v - p[i - 2]).join(',')).join(';');
// Back from text. It may come from someone else, so anything odd in it is left out.
export function read(text) {
  const out = []; for (const part of String(text || '').slice(0, LONG).split(';').slice(0, LINES)) {
    const m = /^([0-9]):(-?\d{1,4}(?:,-?\d{1,4})+)$/.exec(part); if (!m || !INKS[m[1]]) continue; const p = m[2].split(',').map(Number); if (p.length % 2) continue;
    for (let i = 2; i < p.length; i++) p[i] += p[i - 2]; out.push({ ink: +m[1], p: p.map(v => clampTo(v, 4000)) });
  }
  return out;
}

// Makes a canvas something to draw on. spot(e): where the pointer is, in widths, or null where drawing is not possible. show(lines): draw them again. tap(e): touched without drawing. change(lines, gone): gone are the lines taken back, which redo brings again until a new one is drawn.
export function createPen(canvas, { spot, show, tap = () => { }, change = () => { } }) {
  let lines = [], gone = [], line = null, id = null, ink = 1, from = null;
  const at = e => { const q = spot(e); return q && q.map(v => clampTo(Math.round(v * 1000), 4000)); }, shown = () => show(line ? [...lines, line] : lines), changed = () => { shown(); change(lines, gone); };
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', e => { if (id != null || e.button) return; const q = at(e); if (!q) return; id = e.pointerId; from = e; line = { ink, p: q }; try { canvas.setPointerCapture(id); } catch { } });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return; for (const m of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const q = at(m), p = line.p; if (q && Math.hypot(q[0] - p[p.length - 2], q[1] - p[p.length - 1]) > 3) p.push(...q); } if (line.p.length > 2) shown();
  });
  const end = e => {
    if (e.pointerId !== id) return; id = null; const l = line; line = null; const still = Math.hypot(e.clientX - from.clientX, e.clientY - from.clientY) < 5 && l.p.length < 6;
    if (e.type === 'pointercancel' || (still && tap(e))) return shown(); l.p = thin(l.p); if (lines.length < LINES && write([...lines, l]).length <= LONG) { lines.push(l); gone = []; } changed();
  };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  return { get lines() { return lines; }, get ink() { return ink; }, set ink(i) { ink = i; }, undo() { if (lines.length) gone.push(lines.pop()); changed(); }, redo() { if (gone.length) lines.push(gone.pop()); changed(); }, clear() { lines = []; gone = []; line = null; id = null; changed(); }, load(l) { if (l !== lines) gone = []; lines = [...l]; changed(); }, get drawing() { return id != null; } };
}
