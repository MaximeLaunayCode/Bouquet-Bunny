// Walking sideways past a row of stops: the view follows the finger, and a soft spring carries it on to the next stop without a jolt. The greenhouse and the street use it.
import { clamp } from './math.js';

const { abs, sign, exp, max } = Math, SPRING = 9;
export class Glide {
  // stops: where the view can rest, from left to right. at: the stop to begin with.
  constructor(stops, at) { Object.assign(this, { stops, at, x: stops[at], to: stops[at], speed: 0, pace: 0, seen: stops[at], drag: null, walks: true, lo: stops[0], hi: stops[stops.length - 1], rolled: 0 }); this.gap = this.stops[1] - this.stops[0]; }
  // walks: does the view stop at each place. Otherwise it can be anywhere from lo to hi.
  range(walks, lo = this.stops[0], hi = this.stops[this.stops.length - 1]) { this.walks = walks; this.lo = lo; this.hi = hi; }
  get near() { let b = 0; this.stops.forEach((s, i) => { if (abs(s - this.x) < abs(this.stops[b] - this.x)) b = i; }); return b; } // the stop in front of the visitor just now
  get moving() { return abs(this.pace) > .5; }
  get way() { return abs(this.pace) > .02 ? sign(this.pace) : 0; }
  step(dt) {
    if (!this.drag) { const t = this.walks ? this.to : clamp(this.to, this.lo, this.hi), d = this.x - t, c = this.speed + SPRING * d, e = exp(-SPRING * dt); this.x = t + (d + c * dt) * e; this.speed = (this.speed - SPRING * c * dt) * e; if (abs(this.x - t) < .002 && abs(this.speed) < .02) { this.x = t; this.speed = 0; } }
    if (dt) this.pace = (this.x - this.seen) / dt; this.seen = this.x; return this.x;
  }
  visit(b) { this.at = clamp(b, 0, this.stops.length - 1); this.to = this.stops[this.at]; }
  jump(b) { this.visit(b); this.x = this.seen = this.walks ? this.to : clamp(this.to, this.lo, this.hi); this.speed = this.pace = 0; this.drag = null; }
  // The finger moves the view by m. dx, dy: the same in pixels, to tell a walk from a look up or down. Returns whether it is one.
  pull(m, dx, dy) {
    const now = performance.now(), d = this.drag ||= { at: this.at, t: now, v: 0, x: 0, y: 0 }; d.x += abs(dx); d.y += abs(dy); const x = this.x + m, dt = max(1, now - d.t); this.x += m * (x > this.hi || x < this.lo ? .3 : 1); d.v = d.v * .5 + m / dt * .5; d.t = now; return d.x > d.y;
  }
  // Let go: returns the stop to go on to, or null where there are none. keep() then takes the finger's speed along.
  release() { const d = this.drag; if (!d) return null; this.drag = null; if (!this.walks) { this.to = this.x; return null; } const v = performance.now() - d.t < 90 ? d.v : 0, on = this.x + v * 180 - this.stops[d.at]; this.speed = v * 1000; return abs(on) > .22 * this.gap ? d.at + sign(on) : d.at; }
  keep() { const most = SPRING * abs(this.to - this.x); this.speed = this.speed * (this.to - this.x) > 0 ? clamp(this.speed, -most, most) : 0; }
  // A wheel or a trackpad: returns the stop to go to, if it is time for the next one.
  roll(d) { if (abs(d) < 4) return null; if (!this.walks) { this.to = clamp(this.to + d * .01, this.lo, this.hi); return null; } const now = performance.now(), due = now - this.rolled > 420; this.rolled = now; return due ? this.at + sign(d) : null; }
}
