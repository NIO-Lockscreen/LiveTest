// The pram (29 November 2026): a ride, unlocked by pushing Vilde's doll's pram about. A big old-fashioned pram, as big as the car: a deep
// rounded basket in the car's colour with a white rim, a folding hood at the back, four big spoked wheels on curved springs, a white
// handle behind, and a pink blanket. Sofia rides in the basket (seat). Built as rides.js builds the rides: car-sized, facing −z, the
// ground at y = 0; update(dt, speed, time, colour) paints it and turns the wheels at speed m/s, and the basket rocks on its springs.
// With the KIWI paint it wears the shop's logo on both sides (logos.kiwi).
export function createPram(T, { logos = {} } = {}) {
  const group = new T.Group(); group.name = 'pram';
  const paint = new T.MeshStandardMaterial({ color: '#ff8ac0', roughness: .4, metalness: .1 });
  const mat = (c, r = .6, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const white = mat('#fbfbf7', .5), chrome = mat('#c9ced3', .25, .8), tyre = mat('#22252a', .9), blanket = mat('#ffd0e6', .9), hoodIn = mat('#3a2f3a', .8);
  const add = (geo, m, x, y, z, p) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const body = new T.Group(); body.position.y = 1.45; group.add(body); // the basket, on its springs
  // The basket: a deep tub, rounded below, with a white rim round the top.
  const tub = add(new T.SphereGeometry(1, 28, 18, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), paint, 0, .55, 0, body); tub.scale.set(1.05, 1.15, 1.85);
  add(new T.CylinderGeometry(1, 1, .7, 28, 1, true), paint, 0, .2, 0, body).scale.set(1.05, 1, 1.85);
  paint.side = T.DoubleSide;
  const rim = add(new T.TorusGeometry(1, .07, 8, 36), white, 0, .55, 0, body); rim.rotation.x = Math.PI / 2; rim.scale.set(1.06, 1.86, 1);
  // A pink blanket over the front of the basket, and a pillow behind.
  const bl = add(new T.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), blanket, 0, .42, -.75, body); bl.scale.set(.92, .22, .95);
  // The hood at the back: a quarter of a ball (the back, upper part, open to the front), dark inside, with white ribs across it.
  const HX = 1.04, HY = 1.1, HZ = 1.25, hood = new T.Group(); hood.position.set(0, .55, .45); body.add(hood);
  const shell = add(new T.SphereGeometry(1, 24, 14, 0, Math.PI, 0, Math.PI / 2), paint, 0, 0, 0, hood); shell.scale.set(HX, HY, HZ);
  const lining = add(new T.SphereGeometry(.97, 24, 14, 0, Math.PI, 0, Math.PI / 2), hoodIn, 0, 0, 0, hood); lining.scale.set(HX, HY, HZ); lining.material.side = T.BackSide;
  for (const c of [0, .5, .8]) { const r = Math.sqrt(1 - c * c), rib = add(new T.TorusGeometry(1, .03 / r, 6, 24, Math.PI), white, 0, 0, c * HZ, hood); rib.scale.set(HX * r + .01, HY * r + .01, 1); }
  // The handle behind: two white bars from the back of the basket up and back to a soft grip.
  for (const s of [-1, 1]) { const bar = add(new T.TubeGeometry(new T.CatmullRomCurve3([[s * .78, 1.15, 1.35], [s * .76, 1.45, 1.95], [s * .74, 1.95, 2.4], [s * .72, 2.12, 2.62]].map(p => new T.Vector3(...p))), 18, .045, 8), chrome, 0, 0, 0, group); void bar; }
  const grip = add(new T.CapsuleGeometry(.08, 1.4, 6, 14), white, 0, 2.12, 2.62, group); grip.rotation.z = Math.PI / 2;
  // Lace round the rim, hearts of quilting on the blanket, a teddy bear along for the ride, and a mobile of stars and moons that swings
  // from the hood (22 December 2026).
  const lace = new T.SphereGeometry(.075, 8, 6); for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2; add(lace, white, Math.cos(a) * 1.09, .46, Math.sin(a) * 1.9, body); }
  const pinkD = mat('#ff9fc6', .9); for (const [x, z] of [[-.4, -1.15], [.4, -1.15], [0, -.8], [-.45, -.45], [.45, -.45]]) { const q = add(new T.SphereGeometry(.11, 10, 8), pinkD, x, .42 + .2 * Math.sqrt(Math.max(0, 1 - (x / .92) ** 2 - ((z + .75) / .95) ** 2)), z, body); q.scale.y = .35; }
  const bear = mat('#b9803f', .9), bearL = mat('#e8c48e', .9), ink = mat('#2a1c14', .4), ball = new T.SphereGeometry(1, 14, 10), bp = (m, x, y, z, a, b, c, p) => { const o = add(ball, m, x, y, z, p); o.scale.set(a, b, c); return o; };
  const teddy = new T.Group(); teddy.position.set(.5, .62, -.35); teddy.rotation.y = .35; body.add(teddy);
  bp(bear, 0, .16, 0, .19, .22, .16, teddy); bp(bearL, 0, .15, -.1, .12, .14, .08, teddy); bp(bear, 0, .5, 0, .19, .18, .17, teddy); bp(bearL, 0, .45, -.14, .085, .07, .06, teddy); bp(ink, 0, .475, -.2, .03, .022, .02, teddy);
  for (const s of [-1, 1]) { bp(bear, s * .15, .65, 0, .07, .07, .04, teddy); bp(ink, s * .07, .54, -.15, .022, .026, .015, teddy); bp(bear, s * .2, .24, -.06, .07, .13, .07, teddy).rotation.z = s * .7; bp(bear, s * .12, .0, -.14, .08, .08, .13, teddy); }
  const mobile = new T.Group(); mobile.position.set(0, 1.62, .1); body.add(mobile); const bob = [];
  const ringM = add(new T.TorusGeometry(.3, .02, 6, 24), chrome, 0, 0, 0, mobile); ringM.rotation.x = Math.PI / 2; add(new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0, .35], [0, .14, .2], [0, .02, 0]].map(p => new T.Vector3(...p))), 10, .018, 6), chrome, 0, 0, 0, mobile);
  const starS = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? .045 : .1; starS[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const starG = new T.ExtrudeGeometry(starS, { depth: .03, bevelEnabled: false });
  ['#ffd34d', '#7fc8ff', '#ffd34d', '#c79bff'].forEach((c, i) => { const a = i / 4 * Math.PI * 2, h = new T.Group(); h.position.set(Math.cos(a) * .3, 0, Math.sin(a) * .3); mobile.add(h); add(new T.CylinderGeometry(.006, .006, .2, 4), white, 0, -.1, 0, h); add(starG, mat(c, .35, .2), 0, -.28, -.015, h); bob.push(h); });
  // The chassis: two chrome rails, C-springs, and forks from the rails down to the axles.
  for (const s of [-1, 1]) for (const [z, y] of [[-1.3, .66], [1.35, .78]]) for (const d of [-.28, .28]) { const a = new T.Vector3(s * .8, y, z), b = new T.Vector3(s * .8, .95, z + d), v = b.clone().sub(a), o = add(new T.CylinderGeometry(.035, .035, v.length() + .04, 8), chrome, 0, 0, 0, group); o.position.copy(a).addScaledVector(v, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); }
  for (const s of [-1, 1]) {
    add(new T.CylinderGeometry(.045, .045, 3.4, 8), chrome, s * .8, .95, .1, group).rotation.x = Math.PI / 2;
    for (const z of [-1.25, 1.35]) { const sp = add(new T.TorusGeometry(.32, .04, 6, 16, Math.PI * 1.4), chrome, s * .8, 1.2, z, group); sp.rotation.y = Math.PI / 2; sp.rotation.z = -.5; }
  }
  // The wheels: big ones behind, a little smaller in front, each a black tyre, chrome spokes and a hub. They turn round x.
  const wheels = [];
  function wheel(r, x, z) {
    const g = new T.Group(); g.position.set(x, r, z); group.add(g);
    const t = add(new T.TorusGeometry(r, .09, 10, 32), tyre, 0, 0, 0, g); t.rotation.y = Math.PI / 2; const wall = add(new T.TorusGeometry(r - .055, .055, 8, 32), white, 0, 0, 0, g); wall.rotation.y = Math.PI / 2;
    for (let i = 0; i < 12; i++) { const sp = add(new T.CylinderGeometry(.018, .018, r * 2, 5), chrome, 0, 0, 0, g); sp.rotation.x = i / 12 * Math.PI; }
    const hub = add(new T.CylinderGeometry(.13, .13, .16, 18), paint, 0, 0, 0, g); hub.rotation.z = Math.PI / 2;
    wheels.push({ g, r }); return g;
  }
  for (const s of [-1, 1]) { wheel(.78, s * 1.05, 1.35); wheel(.66, s * 1.05, -1.3); }
  for (const z of [-1.3, 1.35]) add(new T.CylinderGeometry(.04, .04, 2.1, 8), chrome, 0, z < 0 ? .66 : .78, z, group).rotation.z = Math.PI / 2; // the axles
  // Where Sofia sits: in the basket, a little forward of the hood.
  const seat = new T.Group(); seat.position.set(0, .46, .15); body.add(seat);
  // The KIWI logo on both sides of the basket.
  const kiwi = [];
  if (logos.kiwi) for (const s of [-1, 1]) { const o = add(new T.PlaneGeometry(1.4, .44), logos.kiwi, s * 1.07, .25, -.2, body); o.rotation.y = s * Math.PI / 2; o.visible = false; kiwi.push(o); }
  let coo = 0;
  function update(dt, speed = 0, time = 0, colour = null) {
    if (colour) paint.color.copy(colour);
    coo = Math.max(0, coo - dt * .7); mobile.rotation.y = time * (.5 + coo * 6); bob.forEach((h, i) => { h.rotation.z = Math.sin(time * 2.2 + i) * (.12 + coo * .5); h.children[1].rotation.y = time * 1.5 + i; }); teddy.rotation.z = Math.sin(time * 3 + 1) * .06 + Math.sin(time * 12) * .18 * coo; teddy.position.y = .62 + Math.abs(Math.sin(time * 9)) * .2 * coo;
    for (const w of wheels) w.g.rotation.x -= speed * dt / w.r;
    // The basket rocks a little on its springs (more when it rolls), and the hood nods with it.
    const run = Math.min(1, speed / 6);
    body.position.y = 1.45 + Math.sin(time * 7) * .025 * (.4 + run) + Math.sin(time * 17) * .01 * run;
    body.rotation.x = Math.sin(time * 3.1) * .02 * (.3 + run); body.rotation.z = Math.sin(time * 2.3) * .015 * (.3 + run);
  }
  update(0, 0, 0);
  return { group, update, paint, wheels, seat, skins: { kiwi }, honk() { coo = 1; } };
}
