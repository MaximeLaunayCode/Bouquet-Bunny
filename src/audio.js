// Generative ambience: slow pads, a music-box pluck for every flower, rain and birds. No samples.
const N = [0, 2, 4, 7, 9], CH = [[0, 7, 16, 23], [-3, 4, 12, 19], [5, 12, 16, 21], [-5, 7, 14, 23]]; // pentatonic over Imaj7 vi IV V
const hz = n => 220 * 2 ** ((n + 3) / 12);
export class Sound {
  constructor() { this.on = true; this.mood = 'morning'; this.k = 0; }
  start() {
    if (this.c) { this.c.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.c = new A(), g = this.g = c.createGain(); g.gain.value = 0; g.connect(c.destination); g.gain.linearRampToValueAtTime(this.on ? .8 : 0, c.currentTime + 2);
    const len = c.sampleRate * 3, ir = c.createBuffer(2, len, c.sampleRate); for (let h = 0; h < 2; h++) { const d = ir.getChannelData(h); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .5; this.rev.connect(rg).connect(g);
    const nb = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = nb.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = b * .97 + w * .03; d[i] = b * 3 + w * .12; } this.nb = nb;
    const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; this.air = c.createGain(); this.air.gain.value = .012; s.connect(f).connect(this.air).connect(g); s.start(); this.af = f;
    this.setMood(this.mood); this.loop();
  }
  loop() {
    clearTimeout(this.tm); if (this.c && this.c.state === 'running' && this.on) {
      const ch = CH[this.k++ % CH.length], t = this.c.currentTime + .1, down = this.mood === 'night' ? -5 : this.mood === 'rain' ? -3 : 0;
      ch.forEach((n, i) => this.pad(hz(n + down - 12), t + i * .35, 9)); this.down = down;
      for (let i = 0; i < 4; i++) if (Math.random() < .6) this.note(ch[(Math.random() * 4) | 0] + down + 12, t + 1 + i * 1.8 + Math.random() * .4, .035);
      if (this.mood === 'morning' || this.mood === 'golden') { if (Math.random() < .7) this.bird(t + 2 + Math.random() * 4); }
    } this.tm = setTimeout(() => this.loop(), 8000);
  }
  pad(f, t, d) { const c = this.c, g = c.createGain(), l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(300, t); l.frequency.linearRampToValueAtTime(900, t + d * .5); l.frequency.linearRampToValueAtTime(300, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.028, t + d * .4); g.gain.linearRampToValueAtTime(0, t + d); for (const k of [-4, 4]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = k; o.connect(l); o.start(t); o.stop(t + d); } l.connect(g); g.connect(this.g); g.connect(this.rev); }
  note(n, t, v = .09) { const c = this.c; if (!c) return; t ||= c.currentTime; for (const [m, a, d] of [[1, 1, 1.8], [2, .35, .9], [5.4, .10, .18]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz(n) * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(this.g); g.connect(this.rev); o.start(t); o.stop(t + d + .05); } }
  hush(t, d, f0, f1, v) { const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(f0, t); f.frequency.linearRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .3); g.gain.linearRampToValueAtTime(0, t + d); s.connect(f).connect(g).connect(this.g); s.start(t, Math.random() * 2, d + .1); }
  bird(t) { const c = this.c, b = 2200 + Math.random() * 1200, n = 2 + (Math.random() * 4 | 0); for (let i = 0; i < n; i++) { const o = c.createOscillator(), g = c.createGain(), s = t + i * .16; o.frequency.setValueAtTime(b, s); o.frequency.linearRampToValueAtTime(b * (1.15 + Math.random() * .2), s + .05); o.frequency.linearRampToValueAtTime(b * .9, s + .11); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.006, s + .02); g.gain.linearRampToValueAtTime(0, s + .12); o.connect(g).connect(this.rev); o.start(s); o.stop(s + .14); } }
  ok() { return this.c && this.on && this.c.state === 'running'; }
  place(i = 0) { if (!this.ok()) return; const t = this.c.currentTime; this.hush(t, .28, 1400, 500, .05); this.note(N[i % 5] + 12 * (1 + (i % 2)) + (this.down || 0), t + .04); }
  pick() { if (this.ok()) this.hush(this.c.currentTime, .18, 700, 1900, .035); }
  drop() { if (this.ok()) { const t = this.c.currentTime; this.hush(t, .4, 1200, 300, .05); this.note(0 + (this.down || 0), t, .04); } }
  vase() { if (this.ok()) { const t = this.c.currentTime; for (const [n, v] of [[31, .04], [38, .025], [43, .015]]) this.note(n, t, v); } }
  shutter() { if (this.ok()) { const t = this.c.currentTime; this.hush(t, .05, 3200, 2200, .16); this.hush(t + .09, .07, 2400, 1500, .12); this.note(36, t + .16, .02); } }
  tick() { if (this.ok()) this.note(24, 0, .02); }
  setMood(m) { this.mood = m; if (!this.c) return; const t = this.c.currentTime, [v, f] = { morning: [.012, 900], golden: [.014, 600], rain: [.17, 3400], night: [.012, 420] }[m]; this.air.gain.linearRampToValueAtTime(v, t + 2); this.af.frequency.linearRampToValueAtTime(f, t + 2); }
  toggle() { this.on = !this.on; if (this.c) { this.c.resume?.(); this.g.gain.cancelScheduledValues(0); this.g.gain.linearRampToValueAtTime(this.on ? .8 : 0, this.c.currentTime + .4); } return this.on; }
}
