// Draws today's neighbours and the new ones with the game's own renderer. Serve the repository on port 8000 first.
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 430, height: 760 } }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8000/'); await p.waitForFunction(() => window.game, null, { timeout: 60000 });
  const out = await p.evaluate(async () => {
    const g = window.game, { R } = g; g.hold(true); const { put, upright } = await import('/src/library.js'), { LOOKS } = await import('/src/looks.js'), { FOLK } = await import('/src/folk.js'), { Mesh } = await import('/src/mesh.js'), { rng } = await import('/src/math.js'), { toy } = await import('/neighbours/toy.js'), sc = await import('/src/scenes.js'); sc.prepareShop(R);
    const W = [1, 1, 1], info = [], t0 = performance.now(); for (const c of [0, 1]) for (const f of FOLK) { const m = new Mesh(1); toy(f, c)(m, rng(3)); R.addModel(`toy${c}:${f.id}`, [m.pack()]); info.push(m.I.length / 3); }
    const ms = (performance.now() - t0) / 12, shot = (w, h, eye, at, fov, span, list) => { const cv = R.canvas; cv.width = w; cv.height = h; R.size(w, h); R.camera(eye, at, fov, w / h); const bs = list.map(([id, x, tw]) => { const d = new Float32Array(32); put(d, 0, upright([x, 0, 0], [W, W, W], { twist: tw, scale: 1 })); return { id, data: d, n: 1 }; }); R.render({ batches: bs, look: LOOKS.morning, time: 1, yaw: 0, rimY: -9, rimR: 1, baseR: 1, room: true, disc: list.length > 1 ? -50 : .3, span, motes: 0, lampP: [0, 0, 0, 1], lampC: [0, 0, 0], focus: [0, .8, 0], shadowR: 4 }); return cv.toDataURL('image/jpeg', .93); };
    const one = id => shot(800, 1100, [0, 1.35, 6.6], [0, .88, 0], .34, [7, 5, 0], [[id, 0, .25]]), row = k => shot(1800, 640, [0, 1.35, 9], [0, .85, 0], .26, [9, 4, 0], FOLK.map((f, i) => [k + f.id, (i - 2.5) * .98, .2]));
    return { pics: [one('folk:nora'), one('toy0:nora'), one('toy1:nora'), row('folk:'), row('toy0:'), row('toy1:')], info, ms };
  });
  out.pics.forEach((o, i) => fs.writeFileSync(`${process.argv[2] || __dirname}/preview-${i}.jpg`, Buffer.from(o.split(',')[1], 'base64'))); console.log(out.info.join(' '), 'triangles,', Math.round(out.ms), 'ms each'); await b.close();
})();
