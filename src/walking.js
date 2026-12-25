// How the neighbours move: small quick steps that carry them, a bounce and a waddle, arms that swing against the legs, and time to start, turn and stop.
// Everything follows from the moment asked for, so a neighbour looks the same whenever the picture is drawn.
import { lerp, smooth, clamp, add, sub, mul, norm, cross, lin, TAU } from './math.js';
import { FOLK } from './folk.js';

const { sin, cos, atan2, sqrt, hypot, PI, max, min, abs } = Math;
export const TALL = 1.12, PACE = 1.5; // how large they stand, and how far they get in a second
// Everybody walks in their own way. step: its length, pace: how quick, bob: how high they bounce, roll: how much they waddle, turn: with the hips, swing: of the arms, lean: forwards, tilt: of the head.
const WAY = {
  nora: { step: .41, pace: 1.02, bob: .085, roll: .040, turn: .08, swing: .60, lean: .05, tilt: .02 }, // hops a little
  lou: { step: .34, pace: .86, bob: .034, roll: .115, turn: .12, swing: .34, lean: .07, tilt: .03 }, // sways from foot to foot
  mina: { step: .35, pace: 1.10, bob: .055, roll: .045, turn: .10, swing: .85, lean: .09, tilt: .02 }, // brisk
  theo: { step: .41, pace: .92, bob: .042, roll: .065, turn: .07, swing: .38, lean: .02, tilt: .07 }, // dreamy, with a nodding head
  ines: { step: .33, pace: .98, bob: .046, roll: .050, turn: .09, swing: .48, lean: .03, tilt: .04 }, // neat small steps
  papaya: { step: .38, pace: .94, bob: .044, roll: .085, turn: .17, swing: .62, lean: -.03, tilt: .02 }, // proud
};
  // new ones
Object.assign(WAY, {
  colette: { step: .36, pace: 1.00, bob: .036, roll: .040, turn: .15, swing: .50, lean: .02, tilt: .03 }, // glides, with a sway of the hips
  basile: { step: .33, pace: .95, bob: .075, roll: .060, turn: .07, swing: .45, lean: .05, tilt: .04 }, // bouncy
  gus: { step: .44, pace: 1.00, bob: .110, roll: .030, turn: .05, swing: .55, lean: .06, tilt: .02 }, // springs along
  pip: { step: .27, pace: .92, bob: .036, roll: .150, turn: .18, swing: .30, lean: -.02, tilt: .05 }, // waddles
  elio: { step: .42, pace: 1.06, bob: .070, roll: .035, turn: .06, swing: .55, lean: .03, tilt: .03 }, // light on their feet
  hazel: { step: .29, pace: .90, bob: .040, roll: .090, turn: .10, swing: .40, lean: .08, tilt: .05 }, // shuffles
  dot: { step: .28, pace: 1.12, bob: .050, roll: .045, turn: .08, swing: .75, lean: .08, tilt: .02 }, // scurries
  bao: { step: .36, pace: .84, bob: .034, roll: .125, turn: .13, swing: .36, lean: .04, tilt: .04 }, // rolls along
});
// Arms and legs of another colour than the fur.
const LIMBS = Object.fromEntries(FOLK.map(f => [f.id, [f.arm, f.leg].map(c => c && Array(3).fill(lin(c)))]));
export const paceOf = id => WAY[id].pace, SLOWEST = min(...Object.values(WAY).map(w => w.pace));

/* ---------- getting from here to there ---------- */
// A walk of length L at speed v that takes `up` seconds to get going and `down` seconds to come to a halt. at(t): how far along, how(t): how fast, 0 to 1.
export function trip(L, v, up, down) {
  const k = min(1, L / (v * (up + down) / 2 || 1e-9)); up *= k; down *= k; const T = L / v + (up + down) / 2, ramp = x => x ** 3 - x ** 4 / 2; // both ramps are shorter on a very short way
  return { T, at: t => t <= 0 ? 0 : t >= T ? L : t < up ? v * up * ramp(t / up) : t > T - down ? L - v * down * ramp((T - t) / down) : v * (t - up / 2), how: t => t <= 0 ? up || t < 0 ? 0 : 1 : t >= T ? 0 : min(up ? smooth(0, up, t) : 1, down ? smooth(0, down, T - t) : 1) };
}
// A line on the floor: pts, and how far along each lies.
export function line(pts) { const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, at, L: at[at.length - 1] }; }
const raw = (p, d) => { let i = 1; while (i < p.at.length - 1 && p.at[i] < d) i++; const a = p.pts[i - 1], b = p.pts[i], t = clamp((d - p.at[i - 1]) / (p.at[i] - p.at[i - 1] || 1)); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; };
// Where they are after a distance d, with the corners rounded off, and which way the line leads there.
export function spotOn(p, d) { const w = max(0, min(.24, d, p.L - d)), a = raw(p, d - w), b = raw(p, d), c = raw(p, d + w); return [(a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4]; }
export function leads(p, d) { const a = raw(p, max(0, min(p.L - .3, d - .34))), b = raw(p, min(p.L, max(.3, d + .34))); return atan2(b[0] - a[0], b[1] - a[1]); }
export const gap = (a, b) => atan2(sin(b - a), cos(b - a)), toward = (a, b, t) => a + gap(a, b) * t; // turning the short way round

/* ---------- the figure ---------- */
// Three directions of something turned by yaw, then tipped forwards and to its side (towards +x).
function turned(yaw, tip, side) {
  const [a, b, c, d, e, f] = [cos(yaw), sin(yaw), cos(tip), sin(tip), cos(side), sin(side)], out = (x, y, z) => { const v = y * c - z * d, w = y * d + z * c; return [x * a + w * b, v, w * a - x * b]; };
  return { X: out(e, -f, 0), Y: out(f, e, 0), of: ([x, y, z]) => out(x * e + y * f, y * e - x * f, z) };
}
const WHITE = [0, 0, 0].map(() => [1, 1, 1]);
// A rigid part whose own middle lies at P and whose axes are X and Y.
const part = (P, X, Y, scale, pal = WHITE) => ({ root: sub(P, Y), c1: add(P, mul(Y, -.667)), c2: add(P, mul(Y, -.333)), tip: P, axis: X, len: 1, scale, pal });
const HIP = [.122, .20], SOLE = [.188, .10, .068, .155], NECK = [0, .60, 0], REST = { hand: [.300, .275, .10], arm: [.185, .485, .02], size: 1.39 }, HOLD = { hand: [.178, .318, .375], arm: [.168, .450, .07], size: 1 }, REACH = [.165, .470, .420];
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
// o: {at: the floor under them, yaw, look: where the head turns, how: 0 standing to 1 walking, far: the way walked so far, turns: how much they have turned on the spot, spin: how fast they are turning, time,
//  hold: carrying a vase, aside: how far to the side, so that the face looks past the flowers, reach: stretching for it, sit, lift: off the floor, bow: leaning forwards}. pal: the colour of their fur.
// Returns out(p): where a point of the body is now.
export function figure(st, id, pal, o) {
  const w = WAY[id], { at, yaw, look = yaw, time, how = 0, far = 0, turns = 0, spin = 0, hold = 0, reach = 0, sit = 0, lift = 0, bow = 0, aside = 0 } = o, load = 1 - .35 * hold, seed = id.charCodeAt(0) + id.length;
  const pace = max(how, min(.55, abs(spin) * .22) * (1 - sit)), step = w.step * (1 - .14 * hold), ph = PI * far / step + 1.9 * turns, rest = 1 - pace, still = time * 1.25 + seed; // turning on the spot takes small steps too
  // The body is highest while one foot passes the other, leans over the foot it stands on, and its hips follow the steps.
  const bounce = abs(sin(ph)) ** 1.25, over = sin(ph), bob = pace * (w.bob * load * bounce + .035) + rest * .006 * sin(still * 1.3) + lift;
  const tip = w.lean * how * (1 - 1.5 * hold) + .035 * pace * cos(2 * ph) * load + bow, side = pace * w.roll * load * over + rest * (1 - sit) * .022 * sin(still * .7) + clamp(spin * how * .07, -.13, .13);
  const B = turned(yaw - pace * w.turn * load * cos(ph), tip, side), floorAt = [at[0], at[1] + bob, at[2]], put = p => add(floorAt, mul(B.of(p), TALL));
  st.add('body:' + id, part(floorAt, B.X, B.Y, TALL));
  // The head stays calm above the bouncing body and follows a moment later.
  const H = turned(look + rest * .05 * sin(still * .43), .30 * tip + pace * .035 * cos(2 * ph - 1.1) + rest * .018 * sin(still * .9), -.35 * side + pace * w.tilt * sin(ph - .7) + rest * .035 * sin(still * .52 + 1) - .55 * aside), neck = put(NECK);
  st.add('head:' + id, part(sub(neck, mul(H.of(NECK), TALL)), H.X, H.Y, TALL));
  const fur = [pal, pal, pal], reachOut = step * .55 / TALL * pace;
  for (const s of [-1, 1]) {
    // A foot stands still on the floor while the body passes over it, then swings forwards. s = 1 touches down at ph = 0.
    const c = (ph / TAU + (s > 0 ? 0 : .5)) % 1, u = c < 0 ? c + 1 : c, down = u < .55, v = (u - .55) / .45, z = reachOut * (down ? 1 - 2 * u / .55 : -1 + 2 * smooth(0, 1, v)), up = down ? 0 : sin(v * PI) * (.085 + w.bob * .5) * pace;
    const a = lerp(Math.asin(clamp(z * .55 / SOLE[0], -.8, .8)) + (down ? 0 : -.35 * sin(v * PI) * (1 - v) * pace), 1.25 + .10 * sin(time * 1.7 + s + seed), sit), [ca, sa] = [cos(a), sin(a)];
    const sole = -SOLE[0] * ca + SOLE[1] * sa - sqrt((SOLE[2] * ca) ** 2 + (SOLE[3] * sa) ** 2), F = turned(yaw, -a, 0), G = turned(yaw, 0, 0), hip = G.of([s * lerp(HIP[0], HIP[0] * .85, sit), lerp(up - sole, HIP[1], sit), lerp(z * .45, .06, sit)]);
    st.add('leg', part(add([at[0], at[1] + lift, at[2]], mul(hip, TALL)), F.X, F.Y, TALL, LIMBS[id][1] || fur));
    // An arm swings against the leg on its side. For a vase both reach forwards.
    const swing = -pace * w.swing * cos(ph - .25) * s + rest * .05 * sin(still + s), [sc, sn] = [cos(swing), sin(swing)], [x, y, q] = sub(REST.hand, REST.arm), loose = add(REST.arm, [x + .03 * pace, y * sc + q * sn, q * sc - y * sn]);
    const flip = p => [p[0] * s, p[1], p[2]], hand = put(add(flip(mix(mix(loose, HOLD.hand, hold), REACH, reach)), [clamp(aside, -.31, .31), 0, .2 * abs(aside)])), arm = put(flip(mix(REST.arm, HOLD.arm, max(hold, reach)))), Y = norm(sub(arm, hand)), X = norm(cross(Y, B.of([0, 0, 1])));
    st.add('arm', part(hand, X, Y, TALL * lerp(REST.size, HOLD.size, max(hold, reach)), LIMBS[id][0] || fur));
  }
  return put;
}
