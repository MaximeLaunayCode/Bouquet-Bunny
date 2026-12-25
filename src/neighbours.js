// The neighbours: smooth little toys who write, visit and buy.
// Bodies are soft unions of rounded shapes, turned into one surface when the game starts. x right, y up, z front.
import { TAU, lin, norm, sub, cross, clamp } from './math.js';
import { PAT } from './mesh.js';
import { kit } from './garden.js';
import { ss, ell, cap, join, skin, spread } from './soft.js';

const { sin, cos, abs, min, max, hypot, sqrt, PI } = Math, UP = [0, 1, 0];
// Wool: a rounded form with soft bumps all over, like a cloud. Bumps sit around its middle c.
const PUFFS = spread(46), wool = (d, x, y, z, c, high = .045) => { const a = x - c[0], b = y - c[1], e = z - c[2], l = 1 / (hypot(a, b, e) + 1e-6); let k = -1; for (const p of PUFFS) { const q = (p[0] * a + p[1] * b + p[2] * e) * l; if (q > k) k = q; } return d - high * sqrt(max(0, 1 - (1 - k) / .062)); };
// Where a line from the middle c in direction d leaves the shape F, and which way the surface faces there.
const leaves = (F, c, d) => { let a = 0, b = .9; const at = t => c.map((v, i) => v + d[i] * t); for (let i = 0; i < 14; i++) { const q = (a + b) / 2; F(...at(q)) < 0 ? a = q : b = q; } const p = at(a), h = .006, g = i => { const u = [...p], v = [...p]; u[i] += h; v[i] -= h; return F(...u) - F(...v); }; return [p, norm([g(0), g(1), g(2)])]; };
// o: a neighbour from folk.js (f fur, b belly and muzzle, s scarf, e kind of ear, n nose, top a second colour). cell: how fine the body is, smaller for close-ups.
// part: 'head', or 'body' without its arms and legs, for a neighbour who moves (see walking.js); all of it without.
export const critter = (o, cell = .024, part = '') => (m, r) => {
  const k = kit(m, r), { f, b, s, e, n = '#6a4030' } = o, z = PAT.paint, dark = '#4a2c24', C = c => lin(c).map(v => v ** (1 / 2.2));
  const hy = .935, hx = .385, hh = .335, hz = .335, long = e === 'long', round = e === 'round', point = e === 'point', top = hy + hh;
  const cat = e === 'cat', lamb = e === 'lamb', frog = e === 'frog', duck = e === 'duck', deer = e === 'deer', hog = e === 'hog', mouse = e === 'mouse', side = lamb || deer;
  const head = (x, y, w) => join(ell(x, y, w, [0, hy, 0], [hx, hh, hz]), ell(x, y, w, [.17, hy - .10, .08], [.19, .175, .21]), .16);
  const trunk0 = (x, y, w) => join(ell(x, y, w, [0, .27, 0], [.272, .245, .24]), ell(x, y, w, [0, .47, 0], [.20, .17, .17]), .16);
  const trunk = (x, y, w) => { let d = trunk0(x, y, w); if (lamb) d = wool(d, x, y, w, [0, .36, 0], .034); if (duck) d = join(d, cap(x, y, w, [0, .17, -.20], [0, .31, -.37], .10, .046), .08); return d; };
  const body = (x, y, w) => { let d = trunk(x, y, w); if (!part) d = join(join(d, ell(x, y, w, [.135, .062, .10], [.115, .068, .155]), .045), cap(x, y, w, [.185, .485, .02], [.300, .275, .10], .056, .082), .028); return long ? join(d, ell(x, y, w, [0, .21, -.255], [.11, .11, .10]), .03) : d; };
  // a long ear is one leaf shape, leaning outwards: its own axes are q (across) and l (along)
  const lean = .17, EC = [.185, top + .235], leaf = (x, y) => [(x - EC[0]) * cos(lean) - (y - EC[1]) * sin(lean), (x - EC[0]) * sin(lean) + (y - EC[1]) * cos(lean)];
  // an ear at the side of the head: a leaf that hangs a little (lamb) or stands out (deer)
  const SL = lamb ? -.42 : .42, SC = lamb ? [.425, hy + .10] : [.415, hy + .235], flank = (x, y) => [(x - SC[0]) * cos(SL) + (y - SC[1]) * sin(SL), (y - SC[1]) * cos(SL) - (x - SC[0]) * sin(SL)];
  const cloud = (x, y, w) => wool(join(ell(x, y, w, [0, hy + .115, -.075], [.375, .295, .315]), ell(x, y, w, [0, hy - .05, -.135], [.330, .250, .235]), .12), x, y, w, [0, hy + .04, -.09], .046);
  const ear = (x, y, w) => side ? (([l, q]) => ell(l, q * (1 + .9 * clamp(l / .3)), w, [0, 0, -.03], [.175, .088, .050]))(flank(x, y)) : frog ? ell(x, y, w, [.190, hy + .275, .070], [.128, .128, .125]) : mouse ? ell(x, y, w, [.315, hy + .315, -.03], [.185, .185, .058]) : hog ? ell(x, y, w, [.285, hy + .235, .06], [.088, .088, .060]) : duck ? 9 : cat ? cap(x, y, w, [hx * .54, hy + hh * .66, -.01], [hx * .74, hy + hh * 1.17, -.02], .135, .042, 1.8) : long ? (([q, l]) => ell(q * (1 + .22 * clamp(-l / .3)), l, w, [0, 0, -.02], [.094, .335, .058]))(leaf(x, y)) : round ? ell(x, y, w, [hx * .70, hy + hh * .80, -.01], [.128, .128, .078]) : cap(x, y, w, [hx * .52, hy + hh * .72, -.01], [hx * .70, hy + hh * 1.32, -.02], .125, .026, 1.8);
  const surf = (F, lo, hi, h, col) => { m.set({ pat: z, tr: 0, ro: 0, tint: 0 }); const q = skin(F, lo, hi, h), at = q.V.map((p, i) => { const v = m.vert(p, q.N[i], col(p), 0, 0); m.U[v * 2] = (.90 + .10 * ss(0, 1.1, p[1])) / 1.5; return v; }); for (const [a, c, d, g] of q.F) { m.I.push(at[a], at[c], at[d], at[a], at[d], at[g]); } };
  const fur = C(f), pale = C(b), tip = o.tip && C(o.tip), blend = (a, c, t) => a.map((v, i) => v + (c[i] - v) * t);
  const second = o.top && C(o.top), patch = o.mark && C(o.mark), arms = C(o.arm || f), legs = C(o.leg || f);
  // the coat: a face and a back in two colours for some, patches for the cat
  const face = p => p[2] < 0 ? 2 : hypot(p[0] / .335, (p[1] - hy + .055) / .285) - .55 * p[2] + .5 * max(0, .16 - p[2]) / .16; // under .85: the open part of a hedgehog's face
  const coat = p => { const [x, y, w] = p;
    if (tip && point) return blend(fur, tip, ss(hy + hh * 1.12, hy + hh * 1.20, y));
    if (hog) return blend(fur, second, ss(.80, .88, face(p)) * ss(.0, .03, ear(abs(x), y, w)));
    if (lamb) return blend(fur, second, ss(.012, -.006, cloud(abs(x), y, w) - min(head(abs(x), y, w), ear(abs(x), y, w))));
    if (cat) return blend(blend(fur, second, ss(.03, -.03, hypot((x - .27) / 1.05, (y - hy - .20) / 1.25, w - .10) - .205)), patch, ss(.03, -.03, hypot((x + .30) / 1.0, (y - hy - .27) / 1.0, w + .02) - .215));
    if (o.ears && round) return blend(fur, C(o.ears), ss(.010, .026, head(abs(x), y, w)) * ss(hy + hh * .55, hy + hh * .60, y));
    return fur; };
  const hide = p => { const [x, y, w] = p, a = abs(x), d = trunk(a, y, w); if (!part && d > .012 && !(long && w < 0)) return y > .20 ? arms : legs; if (lamb) return second; const bib = blend(fur, pale, ss(1.08, .94, hypot(x / .185, (y - .30) / .215)) * ss(.02, .08, w)); if (hog) return blend(bib, second, ss(.02, -.05, w)); if (cat) return blend(bib, second, ss(.03, -.03, hypot(x + .20, y - .42, w + .16) - .17)); return bib; };
  // a soft prickle: a plump drop that leans backwards
  const prickle = (p, q, l) => { const x = norm(cross([.3, 1, .2], q)), y = cross(q, x); k.grid(9, 7, (u, v) => { const a = u * TAU, R = .043 * (1 - v ** 1.7) ** .62 + .001, h = l * v - .012; return [p.map((c, i) => c + q[i] * h + (x[i] * cos(a) + y[i] * sin(a)) * R), v > .62 ? o.tip : o.top, .90 + .10 * v]; }, z); };
  const blob = (p, h, c, d = UP, w = 26, q = 18, shine) => k.ball(p, ...h, c, d, w, q, z);
  m.at([0, 0, 0], UP, PI, 1, () => {
    if (part !== 'head') surf((x, y, w) => body(abs(x), y, w), [-.45, -.03, duck ? -.50 : -.40], [.45, .70, .36], cell, hide);
    if (part !== 'body') surf((x, y, w) => { const a = abs(x), d = duck ? head(a, y, w) : join(head(a, y, w), ear(a, y, w), frog ? .09 : .045); return lamb ? min(d, cloud(a, y, w)) : d; }, side ? [-.64, .48, -.54] : [-.52, .48, -.42], [side ? .64 : .52, long ? top + .60 : top + .22, .44], cell, coat);
    const front = (x, y, F = head) => { let a = 0, c = .6; for (let i = 0; i < 13; i++) { const q = (a + c) / 2; F(abs(x), y, q) < 0 ? a = q : c = q; } return a; }, facing = (x, y, F = head) => { const h = .01, p = [x, y, front(x, y, F)]; return norm(cross(sub([x + h, y, front(x + h, y, F)], p), sub([x, y + h, front(x, y + h, F)], p))); };
    if (part !== 'body') {
      // face: a soft muzzle, a button nose, a small smile, simple shiny eyes and rosy cheeks
      const whole = (x, y, w) => frog ? join(head(x, y, w), ear(x, y, w), .09) : head(x, y, w), bare = frog || duck;
      const my = hy - .105, mz = front(0, my) - .035, mr = hog || mouse ? [.118, .088, .125] : [.150, .103, .095]; if (!bare) blob([0, my, mz], mr, b, UP, 34, 24); const out = (x, y) => frog ? front(x, y) : mz + mr[2] * sqrt(max(0, 1 - (x / mr[0]) ** 2 - ((y - my) / mr[1]) ** 2));
      if (!bare) blob([0, my + .050, out(0, my + .05) + .008], deer || hog ? [.045, .034, .030] : mouse ? [.030, .024, .022] : [.037, .026, .022], n, UP, 16, 12);
      const smile = (pts, out) => { for (let i = 1; i < pts.length; i++) { const [p, q] = [pts[i - 1], pts[i]].map(([x, y]) => [x, y, out(x, y) + .001]); k.rod(p, q, .0058, dark, .0058, 7, 1, z); k.ball(q, .0058, .0058, .0058, dark, UP, 7, 5, z); } }, line = pts => smile(pts, out);
      if (frog) { line([...Array(19)].map((_, i) => { const t = i / 9 - 1; return [t * .155, hy - .085 - .062 * (1 - t * t)]; })); for (const h of [-1, 1]) blob([h * .030, hy + .015, front(.03, hy + .015)], [.009, .004, .007], dark, facing(h * .030, hy + .015), 10, 6); }
      if (duck) { const y = hy - .075, z0 = front(0, y); const q = [.120, .056, .118], beak = (x, v) => z0 + .012 + q[2] * sqrt(max(0, 1 - (x / q[0]) ** 2 - ((v - y) / q[1]) ** 2)); blob([0, y, z0 + .012], q, n, UP, 32, 20); smile([...Array(15)].map((_, i) => { const t = i / 7 - 1; return [t * .088, y - .022 + .026 * t * t]; }), beak); for (const h of [-1, 1]) blob([h * .030, y + .036, beak(.030, y + .036)], [.008, .005, .006], '#b8652f', norm([0, 1, .3]), 8, 6);
        for (const [x, a, l] of [[0, 0, .15], [-.035, -.55, .11], [.035, .55, .11]]) k.grid(14, 14, (u, v) => { const q = u * TAU, R = .030 * sin(PI * (.12 + .86 * v)) ** .7, L = l * v; return [[x + sin(a) * L + cos(q) * R, top - .025 + cos(a) * L, -.02 - .10 * v * v + sin(q) * R], f, .95 + .05 * v]; }, z); }
      if (cat || mouse) for (const h of [-1, 1]) for (const [q, t] of [[.012, .10], [-.018, -.06]]) { const p = [h * .118, my + q, mz + .055]; k.rod(p, [h * (.118 + .150), my + q + t * .34, mz + .030], .0045, cat ? '#c9a78e' : '#a98d92', .0022, 6, 1, z); }
      if (deer) { for (const h of [-1, 1]) { const A = [h * .125, top - .045, -.02], B = [h * .175, top + .10, -.045], D = [h * .165, top + .195, -.03], E = [h * .245, top + .150, -.02]; for (const [p, q, a, c] of [[A, B, .030, .025], [B, D, .025, .020], [B, E, .023, .019]]) { k.rod(p, q, a, o.horn, c, 14, 2, z); k.ball(q, c, c, c, o.horn, UP, 14, 10, z); } }
        for (const [x, y, w, q] of [[0, .92, .40, .030], [-.17, .93, .32, .024], [.17, .93, .32, .024], [-.09, .98, .12, .026], [.10, .98, .10, .028], [-.22, .86, -.42, .032], [.03, .80, -.60, .034], [.26, .72, -.62, .028], [-.05, .30, -.95, .032], [-.42, .30, -.85, .028], [.40, .20, -.89, .030]]) { const [p, d] = leaves(head, [0, hy, 0], norm([x, y, w])); blob(p, [q, .007, q], b, d, 16, 8); } }
      if (hog) for (const d of spread(125)) { const [p, g] = leaves((x, y, w) => head(abs(x), y, w), [0, hy, 0], d); if (face(p) < .92 || p[1] < hy - .24 || ear(abs(p[0]), p[1], p[2]) < .03) continue; prickle(p, norm([g[0], g[1] + .10, g[2] - .35]), .092); }
      if (!bare) line([[0, my + .03], [0, my - .004]]); if (!bare) for (const h of [-1, 1]) line([...Array(7)].map((_, i) => { const t = i / 6; return [h * t * .046, my - .004 - .020 * sin(t * PI * .80)]; }));
      for (const h of [-1, 1]) {
        const x = h * (frog ? .200 : .158), y = hy + (frog ? .290 : .012), g = frog ? 1.12 : 1, d = facing(x, y, whole), w = front(x, y, whole), ex = [.040 * g, .021, .052 * g]; if (o.mask) blob([h * .170, y - .012, front(.170, y - .012)], [.074, .011, .092], o.mask, facing(h * .170, y - .012), 26, 14); blob([x, y, w], ex, dark, d, 22, 16);
        const right = norm(cross(UP, d)), u = cross(d, right), on = (a, c, l) => [0, 1, 2].map(i => [x, y, w][i] + right[i] * a * g + u[i] * c * g + d[i] * l); blob(on(-.011, .019, .0185), [.0125 * g, .004, .0135 * g], '#fff', d, 12, 8); blob(on(.013, -.018, .018), [.006 * g, .003, .006 * g], '#fff', d, 10, 6);
        const cx = h * .262, cy = hy - .092; blob([cx, cy, front(cx, cy)], [.058, .010, .040], o.blush || '#f5a79c', facing(cx, cy), 22, 12);
        if (long) k.grid(16, 30, (p, v) => { const a = p * 2 - 1, l = -.185 + .43 * v, q = a * .050 * sin(PI * v) ** .7, X = EC[0] + q * cos(lean) + l * sin(lean), y = EC[1] - q * sin(lean) + l * cos(lean); return [[h * X, y, front(X, y, ear) + .004 - .007 * a * a], '#f6b9b2', .98]; }, z);
        if (side) k.grid(20, 14, (p, v) => { const l = -.09 + .215 * p, q = (v * 2 - 1) * .046 * sin(PI * (.06 + .90 * p)) ** .7, X = SC[0] + l * cos(SL) - q * sin(SL), y = SC[1] + l * sin(SL) + q * cos(SL); return [[h * X, y, front(X, y, ear) + .004 - .006 * (v * 2 - 1) ** 2], '#f6b9b2', .98]; }, z);
        if (mouse) blob([h * .318, hy + .318, .012], [.130, .130, .026], '#f6b9b2', UP, 26, 18);
        if (hog) blob([h * .285, hy + .237, .106], [.052, .052, .020], '#f6b9b2', UP, 18, 12);
        if (round) { const c = [h * hx * .70, hy + hh * .80]; blob([c[0], c[1] + .004, .050], [.078, .078, .030], o.ears ? '#8f7d80' : b, UP, 22, 16); }
        if (cat) k.grid(14, 12, (p, v) => { const a = p * 2 - 1, y = hy + hh * .84 + v * hh * .30, X = hx * .60 + hx * .10 * v + a * .070 * (1 - v) ** .8, w = front(X, y, ear); return [[h * X, y, w + .004 - .006 * a * a], '#f6b9b2', .98]; }, z);
        if (point) k.grid(14, 12, (p, v) => { const a = p * 2 - 1, y = hy + hh * .90 + v * hh * .36, X = hx * .565 + hx * .10 * v + a * .062 * (1 - v) ** .8, w = front(X, y, ear); return [[h * X, y, w + .004 - .006 * a * a], '#f6b9b2', .98]; }, z);
      }
    }
    if (part === 'head') return;
    if (point) k.grid(20, 28, (u, v) => { const a = u * TAU, R = (o.bush || .085) * 1.1 * sin(PI * (.10 + .88 * v)) ** .6; return [[.08 + .33 * sin(v * 1.9) + cos(a) * R, .15 + .50 * v * v + sin(a) * R * .7, -.24 - .16 * sin(v * 2.4) + sin(a) * R], v > .72 ? o.tip || b : f]; }, z);
    if (round) blob([0, .20, -.24], [.075, .075, .06], f, UP, 16, 12);
    if (deer) { blob([0, .25, -.255], [.060, .095, .055], f, norm([0, 1, -.35]), 18, 12); blob([0, .235, -.275], [.044, .074, .048], b, norm([0, 1, -.35]), 16, 10); for (const [x, y, w, q] of [[-.5, .30, -.8, .027], [.5, .25, -.8, .025], [.2, .62, -.75, .025], [-.25, .72, -.6, .023], [-.75, .10, -.6, .023], [.8, .45, -.35, .024], [-.85, .45, -.2, .024]]) { const [p, d] = leaves(trunk, [0, .34, 0], norm([x, y, w])); blob(p, [q, .007, q], b, d, 14, 8); } }
    if (lamb) k.ball([0, .23, -.285], .075, .080, .065, o.top, UP, 18, 12, z);
    const rope = (at, R, c, end) => { const L = 40; let x = [0, 0, 1]; const F = [...Array(L + 1)].map((_, i) => { const t = norm(sub(at((i + .5) / L), at((i - .5) / L))), d = x[0] * t[0] + x[1] * t[1] + x[2] * t[2]; x = norm(x.map((v, q) => v - t[q] * d)); return [x, cross(t, x)]; }); k.grid(14, L, (u, v) => { const a = u * TAU, [x, y] = F[Math.round(v * L)], w = R(v); return [at(v).map((l, i) => l + (x[i] * cos(a) + y[i] * sin(a)) * w), v > .74 ? end : c]; }, z); k.ball(at(1), R(1), R(1), R(1), end, UP, 14, 10, z); };
    if (cat) rope(v => [.02 + .27 * sin(v * 2.1), .17 + .06 * v + .46 * v * v, -.15 - .26 * sin(v * 2.5)], v => .050 - .006 * v, f, o.top);
    if (mouse) rope(v => [.02 + .30 * sin(v * 1.9), .13 - .05 * sin(v * 3.4) + .36 * max(0, v) ** 2.6, -.14 - .28 * sin(v * 2.6)], v => .030 - .014 * v, '#eeb0ad', '#eeb0ad');
    if (hog) for (const d of spread(76)) { if (d[2] > -.16) continue; const [p, g] = leaves(trunk, [0, .32, 0], d); if (p[1] > .11 && p[1] < .50) prickle(p, norm([g[0], g[1] + .05, g[2] - .3]), .074); }
    // the plaid scarf: a plump roll, a knot and a tail that rests on the belly
    const Y = .585, cream = '#fff4de', plaid = (u, v, a, c) => { const p = sin(u * a) > .72, q = sin(v * c) > .80; return p && q ? '#fffdf6' : p || q ? cream : s; };
    k.grid(96, 20, (u, v) => { const a = u * TAU, t = v * TAU, fold = 1 + .06 * sin(a * 5 + sin(t) * 1.2), R = .212 + .064 * fold * cos(t); return [[sin(a) * R, Y + .070 * fold * sin(t) + .012 * cos(a + .6), cos(a) * R * .96], plaid(a, 0, 9, 1), .90 + .10 * sin(t)]; }, PAT.burlap);
    const kx = .105; k.ball([kx, Y - .012, .262], .050, .058, .040, s, norm([.35, .2, 1]), 20, 14, PAT.burlap);
    for (const [x0, len, sw, wd, tw] of [[kx + .012, .235, .030, .058, .10], [kx + .045, .165, .085, .050, .45]]) { const mid = t => [x0 + sw * t, Y - .035 - len * t], w = t => wd * (.72 + .34 * t), zz = (x, y) => max(.215, front(x, y, body)) + .022;
      k.grid(26, 26, (u, v) => { const a = u * TAU, [x, y] = mid(v), c = cos(a), X = x + Math.sign(c) * abs(c) ** .6 * w(v), l = sin(a) * .017; return [[X, y - tw * (X - x) * .5, zz(X, y) + l + .010 * sin((X - x) * 46) * v + (x0 > kx + .02 ? -.012 : .008)], abs(v - .80) < .055 || abs(v - .62) < .02 ? cream : s, .93 + .07 * sin(a)]; }, PAT.burlap);
      for (let i = 0; i < 7; i++) { const a = (i / 3 - 1) * .86, [x, y] = mid(1), X = x + a * w(1), q = [X, y + .006 - tw * (X - x) * .5, zz(X, y) + (x0 > kx + .02 ? -.012 : .008)]; k.rod(q, [q[0] + a * .008, q[1] - .040, q[2] - .004], .0075, i % 2 ? cream : s, .0055, 7, 1, PAT.burlap); }
    }
  });
  m.bakeAO(.45);
};
// An arm and a leg for everybody, in the colour of their fur. The arm runs up from its paw, the leg down from the hip.
const limb = (F, lo, hi) => m => { m.set({ pat: PAT.paint, tr: 0, ro: 0, tint: 1 }); const q = skin(F, lo, hi, .024 / m.q), at = q.V.map((p, i) => { const v = m.vert(p, q.N[i], [0, 1, 0], 0, 0); m.U[v * 2] = .92 / 1.5; return v; }); for (const [a, c, d, g] of q.F) m.I.push(at[a], at[c], at[d], at[a], at[d], at[g]); };
export const arm = limb((x, y, z) => cap(x, y, z, [0, 0, 0], [0, .33, 0], .059, .045), [-.10, -.10, -.10], [.10, .42, .10]);
export const leg = limb((x, y, z) => join(cap(x, y, z, [0, .02, 0], [0, -.14, .01], .092, .080), ell(x, y, z, [0, -.188, .10], [.113, .068, .155]), .07), [-.16, -.30, -.14], [.16, .16, .30]);
