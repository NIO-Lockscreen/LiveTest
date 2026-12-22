// Home, as it is drawn in Sofiatur (landmarks.js there) and as it is in reality. (No house number: this repository is open to all.) A dark timber
// house with its gable to the front. High up in the gable, under a deep roof, sits a balcony with a railing of red-brown boards; below it is the big
// veranda, with the same railing: it fills the garden in front of the house, with one corner cut off, and has steps to the yard and to the mailbox (she can
// walk up on it). The garage stands on the left: a low, wide gable, a timber door that rolls up and an open doorway next to it, both with white frames
// whose upper corners are cut off, and lanterns on the wall. The entrance is a little gable of its own by the house, with a white door and wide timber
// steps. Between the garage and the entrance a path goes down, by stone steps, and round behind the house.
import { seeded } from './util.js';

const TIMBER = '#40292a', GROOVE = '#2b1b1c', ROOF = '#544e4d', COURSE = '#6a6361', TRIM = '#fbf7ee', RAIL = '#8f4530', RAIL2 = '#83402d', CAP = '#a4573d', DECK = '#9a7455', DECK2 = '#8c684b', FOOT = '#97988d', BLACK = '#2c2b2f';
// Where things stand (x0..x1, the front at z, d deep). floor: how high the veranda and the entrance are. The car stands in front of the garage door (gate).
// deck: the veranda, from the house to z1, cut: how much of its corner is cut off, left: its steps to the yard (from z to z), front: those to the mailbox (from x to x).
// lane: the path that goes down: from the yard (top) between x0 and x1, down to deep, and round the corner (r) to the right behind the house (z0..z1) till end.
export const HOME_AT = {
  floor: .36, house: { x0: 1, x1: 10, z: -3.2, d: 7.6, h: 3.05, rise: 3.1 }, porch: { x0: -1.9, x1: 1, z: -4.2, d: 4, h: 2.8, rise: 1.3 }, garage: { x0: -12.7, x1: -4.5, z: -4.2, d: 6, h: 2.8, rise: 1.85 }, gate: { x: -9.46, w: 4.4, h: 2.25 },
  door: -.75, deck: { x0: 1, x1: 10, z1: 6.4, cut: 1.7, left: [-.7, 1.9], front: [3.5, 5.3] }, lane: { x0: -4.45, x1: -1.95, top: -5.1, z0: -13.6, z1: -11.2, end: 8, deep: 1.26, r: 2.2, steps: 7, run: .42 },
};
// The floors she can stand on, for ctx.floor: [x0, z0, x1, z1, y].
export const HOME_FLOORS = (({ floor: y, porch: p, deck: d, house: h, lane: l }) => [[p.x0, p.z, p.x1, p.z + 1.1, y], [p.x0, p.z + 1.1, p.x1, p.z + 1.5, y * .67], [p.x0, p.z + 1.5, p.x1, p.z + 1.9, y * .33],
  [d.x0, h.z, d.x1, d.z1 - d.cut, y], ...[0, 1, 2, 3, 4].map(i => [d.x0 + d.cut * i / 5, d.z1 - d.cut * (1 - i / 5), d.x1, d.z1 - d.cut * (.8 - i / 5), y]), ...[1, 2].flatMap(i => [[d.x0 - .38 * i, d.left[0], d.x0 - .38 * (i - 1), d.left[1], y * (1 - i * .33)], [d.front[0], d.z1 + .38 * (i - 1), d.front[1], d.z1 + .38 * i, y * (1 - i * .33)]]),
  ...Array.from({ length: l.steps }, (_, i) => [l.x0, l.top - l.run * (i + 1), l.x1, l.top - l.run * i, -l.deep * (i + 1) / l.steps]), [l.x0, l.z0, l.x1, l.top - l.run * l.steps, -l.deep], [l.x1, l.z0, l.end, l.z1, -l.deep]])(HOME_AT);

export function homeHouse(kit, T, parent) {
  const { box, mesh, prism, mat, SNOW } = kit, W = kit.winter, glass = mat('#7fa9b8', { rough: .15, emissive: '#ffcf7a' }), A = HOME_AT, FY = A.floor, ice = mat('#dff1ff', { rough: .1 }), r = seeded(41), group = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const icicles = (g, a, b, n) => { if (W) for (let i = 0; i < n; i++) { const f = (i + .2 + r() * .6) / n, l = .13 + r() * .3; mesh(kit.G.cone6, ice, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - l / 2, a[2] + (b[2] - a[2]) * f, .045, l, .045, g, false).rotation.x = Math.PI; } };
  const slope = ({ x0, x1, h, rise }, x) => h + rise * (1 - Math.abs(x - (x0 + x1) / 2) / ((x1 - x0) / 2)); // how high the gable is at x
  // Upright boards: a dark line every 30 cm, on the front (up into the gable) and on the sides. holes: the doors and windows in front, [x0, x1, y0, y1].
  const boards = (g, o, holes = []) => {
    for (let x = o.x0 + .25; x < o.x1 - .1; x += .3) { const top = slope(o, x) - .1; let y = 0; for (const [a, b, lo, hi] of [...holes, [o.x0, o.x1, top, top]]) if (x > a - .04 && x < b + .04) { if (Math.min(lo, top) > y + .02) box(.035, Math.min(lo, top) - y, .03, GROOVE, x, y, o.z + .005, g); y = Math.max(y, hi); } }
    for (let k = o.z - .3; k > o.z - o.d; k -= .45) for (const x of [o.x0, o.x1]) box(.03, o.h, .035, GROOVE, x, 0, k, g);
  };
  // A gable roof with the ridge going back from the front: two sheets with their courses of tiles, white boards along the front edge, and in winter
  // a quilt of snow, icicles and (at Christmas) lights along those boards. Returns the two sheets (x along the slope, y out of it).
  const roof = (g, o, { over = .35, front = .4, n = 6 } = {}) => {
    const { x0, x1, z, d, h, rise } = o, cx = (x0 + x1) / 2, w = x1 - x0, tilt = Math.atan2(rise, w / 2), t = .13, L = (w / 2 + over) / Math.cos(tilt), D = d + front + .3;
    mesh(prism, TIMBER, cx, h - .02, z - d / 2, w, rise, d, g);
    const sides = [-1, 1].map(s => {
      const side = group(g, cx, h + rise, z + front - D / 2), up = t * Math.tan(tilt); side.rotation.z = -s * tilt; // (up: past the ridge, so the two meet in an edge)
      mesh(kit.G.box, ROOF, s * (L - up) / 2, t / 2, 0, L + up, t, D, side); if (!W) for (let i = 1; i <= n; i++) box(.05, .035, D - .16, COURSE, s * L * i / (n + .4), t, 0, side);
      box(L + up, .26, .08, TRIM, s * (L - up) / 2, -.11, D / 2 + .03, side);
      if (W) { const q = .24, uq = (t + q) * Math.tan(tilt); mesh(kit.G.box, SNOW, s * (L - .06 - uq) / 2, t + q / 2, -.02, L - .06 + uq, q, D - .1, side); kit.cap(.34, q + .1, D - .02, s * (L - .1), t + q / 2, 0, side); }
      return side;
    });
    const e = z + front + .1, low = h - over * Math.tan(tilt), a = [cx - w / 2 - over, low - .1, e], top = [cx, h + rise - .12, e], b = [cx + w / 2 + over, low - .1, e]; icicles(g, a, top, Math.round(L * 2.4)); icicles(g, top, b, Math.round(L * 2.4)); kit.lights(g, [[a[0], a[1] + .08, e + .06], [top[0], top[1] + .08, e + .06], [b[0], b[1] + .08, e + .06]], { sag: .05 });
    return { sides, L, D, t };
  };
  const frame = (g, x, y, z, w, h, k = .12) => { box(w + k * 2, k, .1, TRIM, x, y + h, z, g); for (const s of [-1, 1]) box(k, h, .1, TRIM, x + s * (w + k) / 2, y, z, g); };
  // A window with a white frame and thin glazing bars: nx panes across, ny up.
  const pane = (g, x, y, z, w, h, nx = 1, ny = 1, k = .1) => { frame(g, x, y, z, w, h, k); box(w + k * 2, k, .14, TRIM, x, y - k, z + .01, g); box(w, h, .06, glass, x, y, z, g); for (let i = 1; i < nx; i++) box(.045, h, .09, TRIM, x - w / 2 + w * i / nx, y, z, g); for (let i = 1; i < ny; i++) box(w, .045, .09, TRIM, x, y + h * i / ny - .02, z, g); if (W) kit.cap(w + .1, .1, .16, x, y + .02, z + .06, g); };
  // An opening's white frame with its upper corners cut off, c along each side; the wall fills the corners.
  const cut = (g, x, z, w, h, k, c) => {
    for (const s of [-1, 1]) {
      box(k, h - c + k * .4, .12, TRIM, x + s * (w + k) / 2, 0, z, g); const S = new T.Shape(); [[w / 2 - c, h], [w / 2 - c, h + .1], [w / 2 + .1, h + .1], [w / 2 + .1, h - c], [w / 2, h - c]].forEach(([a, b], i) => S[i ? 'lineTo' : 'moveTo'](s * a, b)); S.closePath(); const m = new T.Mesh(new T.ShapeGeometry(S), mat(TIMBER)); m.position.set(x, 0, z - .01); g.add(m);
      const d = mesh(kit.G.box, TRIM, x + s * (w / 2 - c / 2 + k * .35), h - c / 2 + k * .35, z, c * Math.SQRT2 + k * .8, k, .12, g); d.rotation.z = -s * Math.PI / 4;
    }
    box(w - c * 2 + k * .8, k, .12, TRIM, x, h, z, g);
  };
  const lantern = (g, x, y, z) => { box(.07, .3, .06, '#d9dcdf', x, y, z, g); box(.17, .05, .2, '#d9dcdf', x, y + .3, z + .1, g); box(.15, .24, .15, mat('#fff4cc', { emissive: '#ffd27a' }), x, y + .06, z + .12, g); mesh(kit.G.cone6, '#d9dcdf', x, y + .42, z + .12, .13, .15, .13, g); box(.18, .04, .18, '#d9dcdf', x, y + .02, z + .12, g); };
  // A railing of upright boards from a to b ([x, z]) on a floor at y, with a cap along the top; snow and lights on it in their time.
  const railing = (g, [ax, az], [bx, bz], y, { h = .84, lit = true } = {}) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / .235), q = group(g, (ax + bx) / 2, y, (az + bz) / 2); q.rotation.y = Math.atan2(-(bz - az), bx - ax); box(len, .07, .05, RAIL2, 0, .12, -.03, q); box(len, .07, .05, RAIL2, 0, h - .16, -.03, q);
    for (let i = 0; i < n; i++) box(len / n - .035, h - .05, .04, i % 3 ? RAIL : RAIL2, -len / 2 + len * (i + .5) / n, .04, .01, q); box(len + .06, .07, .15, CAP, 0, h, 0, q); if (W) kit.cap(len + .04, .2, .24, 0, h + .13, 0, q); if (lit) kit.lights(q, [[-len / 2, h - .1, .1], [0, h - .1, .1], [len / 2, h - .1, .1]], { sag: .18 });
  };
  const planks = (g, x0, x1, z0, z1, y) => { box(x1 - x0, y, z1 - z0, '#5a3c2e', (x0 + x1) / 2, -.05, (z0 + z1) / 2, g); const n = Math.max(1, Math.round((z1 - z0) / .3)), d = (z1 - z0) / n; for (let i = 0; i < n; i++) box(x1 - x0 + .04, .05, d - .025, i % 2 ? DECK : DECK2, (x0 + x1) / 2, y - .05, z0 + d * (i + .5), g); };

  // ---- The house ----
  const H = group(parent), big = group(H); // (big: the big window, a thing to tap)
  { const o = A.house, k = A.deck, w = o.x1 - o.x0, cx = (o.x0 + o.x1) / 2, f = o.z, B = 1.4, wx = o.x0 + w * .5, y = o.h;
    box(w, o.h, o.d, TIMBER, cx, 0, f - o.d / 2, H); box(w + .1, .16, o.d + .1, FOOT, cx, 0, f - o.d / 2, H);
    boards(H, o, [[wx - 2.5, wx + 2.5, .3, 2.6], [cx - 1.35, cx + 1.35, y, y + 2.1]]); const R = roof(H, o, { front: B + .28, over: .4, n: 9 });
    // The big window with its small panes, a glass door in the middle; the awning, rolled up, over it.
    for (const s of [-1, 0, 1]) pane(big, wx + s * 1.6, FY + (s ? .22 : .06), f + .04, 1.4, s ? 1.8 : 1.96, s ? 2 : 2, 4); kit.ball(.045, '#c9ccd0', wx + .58, FY + 1, f + .12, big);
    box(4.1, .2, .24, '#f1f0ec', wx, 2.52, f + .2, H); box(4.1, .05, .26, '#c9c6bf', wx, 2.5, f + .2, H);
    for (const z of [f - 5.4]) { const s = group(H, o.x1 + .04, 0, z); s.rotation.y = Math.PI / 2; pane(s, 0, 1.3, 0, 1.5, 1, 2, 2); }
    // Up in the gable: a glass door and a window, dark under the deep roof, and the balcony in front of them, as wide as the gable is there.
    pane(H, cx - .7, y + .06, f + .04, .9, 1.85, 1, 3); pane(H, cx + .62, y + .75, f + .04, 1, 1.05, 2, 2); box(w + .1, .16, B, '#5d3a2c', cx, y - .16, f + B / 2, H); box(w + .1, .2, .08, '#6d4433', cx, y - .18, f + B, H);
    const n = 40, bw = w - .1; for (let i = 0; i < n; i++) { const x = cx - bw / 2 + bw * (i + .5) / n, h = Math.min(.92, slope(o, x) - y - .16); if (h > .06) box(bw / n - .03, h, .05, i % 3 ? RAIL : RAIL2, x, y, f + B, H); }
    const cw = w * (1 - 1.2 / o.rise); box(cw, .08, .16, CAP, cx, y + .9, f + B, H); if (W) { kit.cap(cw - .05, .2, .24, cx, y + 1.04, f + B, H); icicles(H, [o.x0 + .1, y - .18, f + B + .04], [o.x1 - .1, y - .18, f + B + .04], 20); } kit.lights(H, [[o.x0 + .5, y + .12, f + B + .1], [cx, y + .74, f + B + .1], [o.x1 - .5, y + .12, f + B + .1]], { sag: .1 });
    for (const x of [o.x0 + .12, o.x1 - .12]) box(.17, y - .16, .17, '#4e3127', x, 0, f + B - .08, H);
    // The chimney at the ridge, and the ladder up to it for the sweep.
    const cz = f - 4.3, top = o.h + o.rise, chx = cx - .35; box(.72, 1.7, .78, BLACK, chx, top - .5, cz, H); box(.86, .1, .92, '#1f1e22', chx, top + 1.2, cz, H); box(.8, .3, .86, '#8b8a8c', chx, top - .42, cz, H); kit.cap(.84, .2, .9, chx, top + 1.36, cz, H); group(H, chx, top + 1.5, cz).name = 'skorstein';
    const sd = R.sides[0], lz = cz - (f + B + .28 - R.D / 2), ly = R.t + (W ? .27 : .06), ll = R.L * .82; for (const s of [-1, 1]) box(ll, .06, .06, BLACK, -R.L * .54, ly, lz + s * .19, sd); for (let i = 0; i < 12; i++) box(.05, .05, .38, BLACK, -R.L * .54 - ll / 2 + ll * (i + .5) / 12, ly, lz, sd);
    // ---- The veranda: planks from the house to its front edge (shorter where the corner is cut off), boards round the edge, and the railing with two openings for the steps.
    const [l0, l1] = k.left, [f0, f1] = k.front, c = k.cut, zc = k.z1 - c, xc = k.x0 + c, n2 = Math.round((k.z1 - f) / .3), pd = (k.z1 - f) / n2, edge = '#5a3c2e', at = z => k.x0 + Math.max(0, z - zc);
    for (let i = 0; i < n2; i++) { const z = f + pd * (i + .5), x0 = at(z + pd / 2) + .03; box(k.x1 - x0, .05, pd - .025, i % 2 ? DECK : DECK2, (x0 + k.x1) / 2, FY - .05, z, H); } box(k.x1 - k.x0 - .1, FY - .1, zc - f, '#2a1c16', cx, 0, (f + zc) / 2, H); box(k.x1 - xc, FY - .1, c - .05, '#2a1c16', (xc + k.x1) / 2, 0, zc + c / 2, H);
    const skirt = ([ax, az], [bx, bz]) => { const m = box(Math.hypot(bx - ax, bz - az) + .06, FY + .01, .08, edge, (ax + bx) / 2, 0, (az + bz) / 2, H); m.rotation.y = Math.atan2(-(bz - az), bx - ax); }, run = [[k.x0, f + .1], [k.x0, zc], [xc, k.z1], [k.x1, k.z1], [k.x1, f]]; for (let i = 1; i < run.length; i++) skirt(run[i - 1], run[i]); box(c * Math.SQRT2, .05, .34, DECK2, k.x0 + c / 2 + .1, FY - .045, zc + c / 2 - .1, H).rotation.y = -Math.PI / 4;
    for (const i of [1, 2]) { const y = FY * (1 - i * .33); planks(H, k.x0 - .38 * i, k.x0 - .38 * (i - 1), l0 + .08, l1 - .08, y); planks(H, f0 + .08, f1 - .08, k.z1 + .38 * (i - 1), k.z1 + .38 * i, y); }
    const rails = [[[k.x0, f + .1], [k.x0, l0]], [[k.x0, l1], [k.x0, zc]], [[k.x0, zc], [xc, k.z1]], [[xc, k.z1], [f0, k.z1]], [[f1, k.z1], [k.x1, k.z1]], [[k.x1, k.z1], [k.x1, f + .1]]]; rails.forEach(([a, b], i) => railing(H, a, b, FY, { lit: i > 0 && i < 5 }));
    for (const [x, z] of [[k.x0, l0], [k.x0, l1], [k.x0, zc], [xc, k.z1], [f0, k.z1], [f1, k.z1], [k.x1, k.z1]]) { box(.14, FY + 1.02, .14, '#6b3626', x, 0, z, H); kit.cap(.2, .14, .2, x, FY + 1.08, z, H); }
  }

  // ---- The entrance ----
  const P = A.porch, px = (P.x0 + P.x1) / 2, w = P.x1 - P.x0, pf = P.z, hinge = group(H, A.door - .5, FY, pf + .04);
  { box(w, P.h, P.d, TIMBER, px, 0, pf - P.d / 2, H); boards(H, P, [[A.door - .62, A.door + .62, .2, FY + 2.2], [A.door + .73, A.door + 1.47, .5, 2.5]]); roof(H, P, { over: .24, front: .6, n: 4 });
    frame(H, A.door, FY, pf + .05, 1, 2.02, .12); box(1, 2.02, .1, '#f4f2ec', .5, 0, 0, hinge); for (const y of [.18, .72]) box(.62, .42, .13, '#e4e0d6', .5, y, 0, hinge); box(.5, .6, .13, glass, .5, 1.27, 0, hinge); box(.05, .6, .15, '#f4f2ec', .5, 1.27, 0, hinge); kit.ball(.05, '#c9a24a', .87, .98, .09, hinge);
    pane(H, A.door + 1.1, FY + .16, pf + .04, .5, 1.86, 2, 5, .08); lantern(H, A.door - .85, 1.95, pf + .02);
    // The landing and its two wide steps, with a doormat, a box of plants on the left and a pot on each side.
    const z = pf + 1.1; planks(H, P.x0, P.x1 - .04, pf, z, FY); planks(H, P.x0, P.x1 - .04, z, z + .4, FY * .67); planks(H, P.x0, P.x1 - .04, z + .4, z + .8, FY * .33); box(.95, .03, .5, '#4c5a4a', A.door, FY, pf + .5, H);
    const pot = (x, y, z, c, s = 1) => { mesh(kit.G.cyl, c, x, y + .13 * s, z, .15 * s, .26 * s, .15 * s, H); mesh(kit.G.ico, mat(W ? '#3f7f4a' : '#6aa84c', { flat: true }), x, y + .38 * s, z, .22 * s, .2 * s, .22 * s, H); for (let i = 0; i < 4; i++) kit.ball(.05 * s, W ? '#e2353f' : ['#ff7aa8', '#ffffff', '#ffd34d', '#ff7aa8'][i], x + Math.cos(i * 1.7) * .15 * s, y + .5 * s, z + Math.sin(i * 1.7) * .15 * s, H); };
    pot(A.door - .9, FY, pf + .75, '#7a7f86', 1.1); pot(A.door + 1.49, FY, pf + .7, '#b5553d'); }

  // ---- The garage ---- hollow, with an opening where its door goes; the door itself is rollDoor's (props.js). Beside it the open doorway: a dark little room with the bin.
  const G = group(parent), o = A.garage, D = A.gate, f = o.z, gx = (o.x0 + o.x1) / 2, l = D.x - D.w / 2, m = D.x + D.w / 2, nx = D.x + 3.61, nw = 1.16, nh = 2.12, wall = (x0, x1, y, h) => box(x1 - x0, h, .16, TIMBER, (x0 + x1) / 2, y, f - .08, G);
  wall(o.x0, l, 0, o.h); wall(m, nx - nw / 2, 0, o.h); wall(nx + nw / 2, o.x1, 0, o.h); wall(l, m, D.h, o.h - D.h); wall(nx - nw / 2, nx + nw / 2, nh, o.h - nh); box(o.x1 - o.x0, o.h, .16, TIMBER, gx, 0, f - o.d + .08, G); for (const x of [o.x0 + .08, o.x1 - .08]) box(.16, o.h, o.d, TIMBER, x, 0, f - o.d / 2, G);
  boards(G, o, [[l - .2, m + .2, 0, D.h + .16], [nx - nw / 2 - .12, nx + nw / 2 + .12, 0, nh + .12]]); roof(G, o, { n: 6 }); cut(G, D.x, f + .06, D.w - .06, D.h, .17, .42); cut(G, nx, f + .06, nw, nh, .12, .3);
  box(nw + .3, nh + .1, .06, '#17120f', nx, 0, f - 1.3, G); for (const s of [-1, 1]) box(.06, nh + .1, 1.2, '#211915', nx + s * (nw / 2 + .06), 0, f - .72, G); box(nw + .2, .03, 1.3, '#5d605c', nx, 0, f - .65, G); box(nw + .3, .06, 1.3, '#17120f', nx, nh + .1, f - .7, G);
  const bin = group(G, nx + .16, 0, f - .55); box(.52, .8, .5, '#3d4a45', 0, .06, 0, bin); box(.58, .08, .58, '#4f8a4a', 0, .86, 0, bin); for (const s of [-1, 1]) mesh(kit.G.cyl, '#1c1c1e', s * .2, .08, -.22, .08, .06, .08, bin).rotation.z = Math.PI / 2;
  lantern(G, D.x - 2.76, 1.75, f + .02); lantern(G, D.x + 2.56, 1.75, f + .02);
  const gd = kit.rollDoor(G, D.w - .06, D.h, { x: D.x, z: f - .1 });
  // ---- The path between the garage and the entrance ---- stone steps down from the yard, then trodden gravel between dry-stone walls, round behind the house
  // and on, out of sight. (The ground is left out there: `hole` in props.js, ground.)
  const L = A.lane, Y = -L.deep, lane = group(parent), stone = ['#85888a', '#74777a', '#96999a', '#6c7073'], pick = a => a[Math.floor(r() * a.length)], ls = L.top - L.run * L.steps;
  kit.slab(lane, [[L.x0 - .1, ls + .1], [L.x0 - .1, L.z0 - .1, L.r], [L.end, L.z0 - .1], [L.end, L.z1 + .1], [L.x1 + .1, L.z1 + .1, .5], [L.x1 + .1, ls + .1]], { color: W ? '#cfd9e4' : '#b7a888', y: Y });
  for (let i = 0; i < L.steps; i++) { const y = Y * (i + 1) / L.steps, z = L.top - L.run * (i + .5); box(L.x1 - L.x0 + .1, .5, L.run, '#6c7073', (L.x0 + L.x1) / 2, y - .5, z, lane); for (let q = 0, x = L.x0; x < L.x1 - .05; q++) { const w = Math.min(L.x1 - x, .6 + r() * .4), W2 = L.x1 - x - w < .3 ? L.x1 - x : w; box(W2 - .03, .06, L.run + .03, pick(['#a9adb1', '#9a9fa4', '#b7babc']), x + W2 / 2, y - .05, z, lane); x += W2; } if (W) kit.cap(L.x1 - L.x0 - .5, .1, L.run - .12, (L.x0 + L.x1) / 2, y + .02, z, lane); }
  const face = (pts, coping) => { // a dry-stone wall that holds the ground back, along points [x, z] (its stones lie on the right-hand side of the line)
    for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], len = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(len / .62)), h = Math.atan2(-(bz - az), bx - ax), ox = -(bz - az) / len, oz = (bx - ax) / len;
      for (let q = 0; q < m; q++) { const t = (q + .5) / m, x = ax + (bx - ax) * t - ox * .16, z = az + (bz - az) * t - oz * .16; for (let c = 0; c < 3; c++) box(len / m - .02 + r() * .05, L.deep / 3 - .02, .34 + r() * .06, pick(stone), x, Y + L.deep / 3 * c - .02, z, lane).rotation.y = h; if (coping) { box(len / m + .02, .1, .46, pick(['#a9adb1', '#9a9fa4', '#b7babc']), x, -.04, z, lane).rotation.y = h; if (W) kit.cap(len / m + .1, .2, .5, x, .12, z, lane).rotation.y = h; } } }
  };
  const arc = Array.from({ length: 6 }, (_, i) => { const t = i / 5 * Math.PI / 2; return [L.x0 + L.r * (1 - Math.cos(t)), L.z0 + L.r * (1 - Math.sin(t))]; });
  face([[L.x0, L.top], [L.x0, -10.2]], false); for (const [x, z] of [[L.x0 - .13, -10.2], [L.x1 + .13, P.z - P.d]]) box(.32, .1, L.top - z, '#a9adb1', x, -.05, (L.top + z) / 2, lane); // (a kerb along the walls)
  face([[L.x0, -10.2], ...arc, [3, L.z0]], true); face([[L.x1, P.z - P.d], [L.x1, L.top]], false); face([[L.x1, L.z1], [L.x1, P.z - P.d]], true); box(L.end - 3, L.deep, .3, stone[1], (L.end + 3) / 2, Y, L.z0 - .16, lane); box(L.end - L.x1, L.deep, .3, stone[1], (L.end + L.x1) / 2, Y, L.z1 + .16, lane);
  return { H: { group: H, hinge, door: { x: A.door, z: pf + 1.55 } }, garage: G, gd, big, bin };
}
