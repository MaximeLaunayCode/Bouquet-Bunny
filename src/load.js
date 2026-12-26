// Fetches a picture that the game draws with. Some browsers and hosts refuse one way of asking and not the other, and a phone
// can lose a download half way, so both ways are tried and then tried again before giving up.
const late = (p, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('too slow')), ms); p.then(ok, no).finally(() => clearTimeout(t)); });
const element = src => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => (i.decode ? i.decode().catch(() => { }) : Promise.resolve()).then(() => ok(i)); i.onerror = () => no(new Error('no picture: ' + src)); i.src = src; });
async function raw(src) {
  const r = await fetch(src, { cache: 'reload' }); if (!r.ok) throw new Error(`${r.status}: ${src}`); const b = await createImageBitmap(await r.blob());
  const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); b.close(); return c; // a canvas goes to the graphics chip just like a picture element
}
export async function picture(src, waits = [0, 700, 2500]) {
  let why; for (const w of waits) { if (w) await new Promise(r => setTimeout(r, w)); for (const way of [element, raw]) try { return await late(way(src), 12000); } catch (e) { why = e; } } throw why;
}
