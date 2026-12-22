import { roundBox, glow } from '../models/ride-kit.js';
// The tractor (28 November 2026): a little farm tractor that can be one of the rides, as the cat or the fire engine are in the car game, and
// that stands on the farm. Big rear wheels with a tread, small front wheels, a long bonnet with a grille and two lamps, a cab with windows on
// four posts, mudguards over the rear wheels, a seat and a steering wheel inside, and an exhaust that puffs when it drives.
// Built the way rides.js builds the rides: car-sized, facing −z, the ground at y = 0, and update(dt, speed, time, colour) paints the body in
// the car's colour and turns the wheels at speed m/s. With the KIWI paint it wears the shop's logo on both sides of the bonnet (logos.kiwi).
export function createTractor(T, { logos = {} } = {}) {
  const group = new T.Group(); group.name = 'tractor';
  const paint = new T.MeshStandardMaterial({ color: '#d33a2c', roughness: .45, metalness: .15 });
  const mat = (c, r = .8, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const dark = mat('#2b2b2b', .9), steel = mat('#5a6066', .5, .4), rim = mat('#ffd34d', .5, .2), glass = new T.MeshStandardMaterial({ color: '#bfe3f2', roughness: .1, transparent: true, opacity: .35 });
  const lamp = new T.MeshStandardMaterial({ color: '#fff6cc', emissive: '#ffe08a', emissiveIntensity: .6 });
  const add = (geo, m, x, y, z, p = body) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const box = (w, h, d, m, x, y, z, p) => add(new T.BoxGeometry(w, h, d), m, x, y, z, p);
  const body = new T.Group(); group.add(body);
  // The frame under it all, and the bonnet over the engine: rounded on top, a grille and lamps at the front.
  box(.8, .35, 3.4, steel, 0, .75, -.25); box(1.2, .5, 1.0, steel, 0, .95, .75); for (const s of [-1, 1]) { const a = add(new T.CylinderGeometry(.11, .11, .8, 10), steel, s * .6, .85, .75); a.rotation.z = Math.PI / 2; const b = add(new T.CylinderGeometry(.07, .07, .7, 10), steel, s * .45, .5, -1.45); b.rotation.z = Math.PI / 2; box(.16, .4, .16, steel, s * .3, .62, -1.45); }
  add(roundBox(T, 1, .78, 1.92, .1), paint, 0, 1.2, -1.05);
  const top = add(new T.CylinderGeometry(.5, .5, 1.9, 16, 1, false, Math.PI / 2, Math.PI), paint, 0, 1.53, -1.05); top.rotation.x = Math.PI / 2; top.scale.set(1, 1, .45); // the upper half, lying along the bonnet
  box(.9, .62, .06, dark, 0, 1.2, -2.01); for (let i = 0; i < 5; i++) box(.86, .04, .07, steel, 0, .95 + i * .12, -2.03);
  for (const s of [-1, 1]) { add(new T.SphereGeometry(.1, 12, 8), lamp, s * .38, 1.5, -2.0); add(new T.CylinderGeometry(.13, .13, .06, 12), steel, s * .38, 1.5, -1.98).rotation.x = Math.PI / 2; }
  // A white stripe and three air slits on each side of the bonnet, and a front loader with a bale of hay in its bucket (22 December 2026).
  // The loader lifts on the horn, and a little when it drives.
  const white = mat('#fbf7ea', .4), hay = mat('#e3bd58', .95), hayD = mat('#c79a3a', .95), loader = new T.Group(); loader.position.set(0, 1.25, -.55); body.add(loader);
  for (const s of [-1, 1]) { box(.02, .07, 1.7, white, s * .505, 1.42, -1.05); for (let i = 0; i < 3; i++) box(.02, .2, .06, dark, s * .505, 1.12, -1.55 + i * .16); }
  for (const s of [-1, 1]) { const a = add(roundBox(T, .1, .16, 1.6, .04), rim, s * .62, -.02, -.85, loader); a.rotation.x = -.28; const b = add(roundBox(T, .1, .14, .7, .04), rim, s * .62, -.42, -1.9, loader); b.rotation.x = -.62; add(new T.CylinderGeometry(.035, .035, .9, 8), steel, s * .62, -.3, -1.0, loader).rotation.x = 1.0; }
  const bucket = new T.Group(); bucket.position.set(0, -.72, -2.2); loader.add(bucket);
  add(roundBox(T, 1.7, .08, .62, .03), rim, 0, -.16, -.12, bucket); add(roundBox(T, 1.7, .55, .08, .03), rim, 0, .08, .2, bucket); for (const s of [-1, 1]) add(roundBox(T, .07, .42, .6, .03), rim, s * .83, .02, -.1, bucket);
  const bale = add(roundBox(T, 1.35, .5, .56, .1), hay, 0, .16, -.12, bucket); void bale; for (const x of [-.35, .35]) box(.05, .52, .58, hayD, x, .16, -.12, bucket);
  // The cab over the rear axle: floor, four posts, a roof, windows all round, a seat and a steering wheel.
  box(1.5, .2, 1.3, paint, 0, 1.25, .75);
  for (const [x, z] of [[-.68, .15], [.68, .15], [-.68, 1.35], [.68, 1.35]]) box(.08, 1.45, .08, dark, x, 2.05, z);
  add(roundBox(T, 1.62, .16, 1.5, .07), paint, 0, 2.82, .75); add(roundBox(T, 1.4, .08, 1.25, .04), mat('#ffffff', .5), 0, 2.92, .75);
  // An orange beacon that turns, and work lights under the roof.
  const beaconM = new T.MeshStandardMaterial({ color: '#ff9a1f', emissive: '#ff8a00', emissiveIntensity: .8, roughness: .2 }); add(new T.CylinderGeometry(.11, .12, .06, 14), dark, .48, 2.98, 1.1); add(new T.CapsuleGeometry(.09, .1, 5, 14), beaconM, .48, 3.08, 1.1); const beacon = glow(T, '#ffa53a', 1.5); beacon.position.set(.48, 3.1, 1.1); body.add(beacon);
  for (const s of [-1, 1]) add(roundBox(T, .22, .12, .1, .03), lamp, s * .5, 2.72, -.02);
  box(1.3, 1.25, .03, glass, 0, 2.05, .15); box(1.3, 1.25, .03, glass, 0, 2.05, 1.35); for (const s of [-1, 1]) box(.03, 1.25, 1.1, glass, s * .68, 2.05, .75);
  box(.36, .16, .36, dark, 0, 1.4, 1); add(roundBox(T, .62, .16, .55, .06), mat('#3a4654'), 0, 1.5, 1); add(roundBox(T, .62, .62, .14, .06), mat('#3a4654'), 0, 1.8, 1.27);
  const seat = new T.Group(); seat.position.set(0, 1.57, .98); body.add(seat); // the top of the seat cushion: where the driver sits
  const wheelSteer = add(new T.TorusGeometry(.17, .025, 6, 16), dark, 0, 1.95, .45); wheelSteer.rotation.x = -1.1; box(.33, .045, .025, dark, 0, 1.95, .45).rotation.x = -1.1; box(.04, .5, .04, dark, 0, 1.76, .38).rotation.x = .42; box(.24, .4, .16, dark, 0, 1.5, .24);
  // Mudguards over the rear wheels, and the exhaust pipe up beside the bonnet.
  paint.side = T.DoubleSide;
  for (const s of [-1, 1]) { const g = add(new T.CylinderGeometry(1, 1, .5, 18, 1, true, 0, Math.PI), paint, s * .95, .85, .75); g.rotation.z = Math.PI / 2; } // the upper half of a ring over each wheel
  const pipe = add(new T.CylinderGeometry(.06, .06, 1.2, 10), dark, .32, 2.05, -1.55); add(new T.CylinderGeometry(.09, .06, .12, 10), dark, .32, 2.68, -1.55); void pipe;
  // The wheels: big ones behind, small ones in front, each a tyre with a tread and a yellow rim. They turn round x.
  const wheels = [];
  function wheel(r, w, x, z) {
    const g = new T.Group(); g.position.set(x, r, z); group.add(g);
    const t = add(new T.CylinderGeometry(r, r, w, 22), dark, 0, 0, 0, g); t.rotation.z = Math.PI / 2;
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, c = box(w * 1.02, r * .16, r * .22, dark, 0, Math.sin(a) * r, Math.cos(a) * r, g); c.rotation.x = -a; }
    const h = add(new T.CylinderGeometry(r * .58, r * .58, w * 1.04, 22), rim, 0, 0, 0, g); h.rotation.z = Math.PI / 2; const d2 = add(new T.CylinderGeometry(r * .44, r * .44, w * 1.07, 20), white, 0, 0, 0, g); d2.rotation.z = Math.PI / 2; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; for (const s of [-1, 1]) add(new T.SphereGeometry(r * .045, 7, 5), dark, s * w * .54, Math.cos(a) * r * .32, Math.sin(a) * r * .32, g); }
    const n = add(new T.CylinderGeometry(r * .18, r * .18, w * 1.1, 10), steel, 0, 0, 0, g); n.rotation.z = Math.PI / 2;
    wheels.push({ g, r }); return g;
  }
  for (const s of [-1, 1]) { wheel(.85, .45, s * .95, .75); wheel(.48, .3, s * .72, -1.45); }
  // The KIWI logo on the bonnet's sides, shown with the KIWI paint.
  const kiwi = [];
  if (logos.kiwi) for (const s of [-1, 1]) { const o = add(new T.PlaneGeometry(1.1, .34), logos.kiwi, s * .51, 1.2, -1.05); o.rotation.y = s * Math.PI / 2; o.visible = false; kiwi.push(o); }
  // Exhaust puffs: a few grey balls that rise from the pipe and fade while the engine runs.
  const puffs = Array.from({ length: 6 }, (_, i) => { const m = new T.Mesh(new T.SphereGeometry(.12, 8, 6), new T.MeshBasicMaterial({ color: '#d7dcdf', transparent: true, opacity: 0, depthWrite: false })); m.position.set(.32, 2.8, -1.55); body.add(m); return { m, t: i / 6 }; });
  let lift = 0;
  function update(dt, speed = 0, time = 0, colour = null) {
    if (colour) paint.color.copy(colour);
    for (const w of wheels) w.g.rotation.x -= speed * dt / w.r;
    lift = Math.max(0, lift - dt * .55); const up = Math.sin(Math.PI * Math.min(1, lift)); loader.rotation.x = .06 * Math.min(1, speed / 6) + .75 * up; bucket.rotation.x = -loader.rotation.x * .8;
    const turn = .5 + .5 * Math.sin(time * 7); beaconM.emissiveIntensity = .4 + turn * 1.3; beacon.set((speed > .3 || lift ? .75 : .3) * turn);
    body.position.y = Math.sin(time * 38) * .012 + (speed > .3 ? Math.sin(time * 9) * .015 : 0);
    const rate = .5 + Math.min(1.5, speed * .2);
    for (const p of puffs) { p.t = (p.t + dt * rate) % 1; p.m.position.set(.32 + Math.sin(p.t * 5) * .08, 2.8 + p.t * 1.1, -1.55 + p.t * (speed > .3 ? .9 : .15)); p.m.scale.setScalar(.6 + p.t * 1.8); p.m.material.opacity = (1 - p.t) * .5; }
  }
  update(0, 0, 0);
  return { group, update, paint, wheels, seat, skins: { kiwi }, honk() { lift = 1; } };
}
