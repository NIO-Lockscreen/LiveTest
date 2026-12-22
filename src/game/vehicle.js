// The car: Sofia's car from the car game (the NIO ET5, car-model.js), with everything it could become there and since: the taxi, the cat, dog,
// duck, pig, unicorn, T. rex and spider, the rocket, the fire engine, the hot-air balloon, the tractor, the pram and Santa's sleigh, in any of
// the colours or the KIWI paint, with the rainbow trail, soap bubbles or the universe behind it, the horn, and the hover car that floats on folded wheels.
//
// Since 22 December 2026 a ride is built the first time it is used (all twelve used to be built at the start and carried along, hidden), its
// shapes are welded into a few meshes (batch.js), and they all share how they move: they lean into the turns, dip when they brake, steer with
// the front wheels, land with a squash, throw up dust or snow, light the road at night, and can jump and fly (leap, power).
//
// The hard ones are made of jelly, a little (jelly, below): in a turn the body leans out and its top lags behind, when it brakes the top goes on,
// in a jump it grows long, and when it lands it goes flat; and each time it swings back too far and wobbles until it is still. The wheels stay
// on the road meanwhile, and hang down in the air. The whole body is slanted (a shear) and squeezed, so windows, lamps and Sofia go with it.

// size: the shadow's width and length. sit: how Sofia sits, in a seat or astride the saddle. lean: how far it leans over in a turn. rear: where
// the dust comes from. gift: what it throws when it uses its power.
const TALL = { firetruck: 2.9, tractor: 3.1, trex: 3.6, rocket: 2, cat: 2.7, dog: 2.6, duck: 2.8, pig: 2.6, unicorn: 3.3, spider: 2.6, pram: 2.7, sleigh: 2.3, balloon: 2.2, andebil: 2.2, badeand: 3.2 }; // how high a ride is, where the planets of the universe trail circle
// How soft: how far the top goes to the side in a full turn, for each metre of height. (The animals bend by themselves.)
const JELLY = { car: .15, taxi: .15, firetruck: .105, tractor: .1, pram: .12, rocket: .12, sleigh: .12, balloon: .1, andebil: .1, badeand: .17 };
const SPEC = {
  car: { size: [2.2, 5], lean: .05, rear: 1.6, gift: '⚡', wheels: true, lights: true }, taxi: { size: [2.2, 5], lean: .05, rear: 1.6, gift: '🪙', wheels: true, lights: true },
  firetruck: { size: [2.5, 5.8], lean: .035, rear: 1.9, gift: '💧', wheels: true, lights: true }, tractor: { size: [2.5, 4.6], lean: .04, rear: 1, gift: '🌽', lights: true, sit: 1.6 },
  pram: { size: [2.4, 4.4], lean: .06, rear: 1.4, gift: '🧸', sit: 1.6 }, rocket: { size: [2, 4.6], lean: .32, rear: 2.4, gift: '✨', air: true }, sleigh: { size: [2, 5.4], lean: .2, rear: 1.8, gift: '🎁', air: true, lights: true },
  balloon: { size: [2.6, 2.6], lean: .1, rear: 0, gift: '❤️', air: true, sit: 1.75, pose: 'stand' }, cat: { size: [1.7, 3.9], lean: .16, rear: 1, gift: '🐟' }, dog: { size: [1.7, 3.9], lean: .16, rear: 1, gift: '🦴' },
  duck: { size: [1.9, 3.4], lean: .14, rear: .5, gift: '💧' }, pig: { size: [2.1, 3.9], lean: .13, rear: 1, gift: '🌸' }, unicorn: { size: [1.6, 3.9], lean: .16, rear: 1, gift: '🌈' }, trex: { size: [1.9, 5.4], lean: .1, rear: .4, gift: '🔥' }, spider: { size: [4.4, 4.4], lean: .05, rear: .8, gift: '🕸️' },
  andebil: { size: [2.6, 5.2], lean: .1, rear: 1.8, gift: '🐥', sit: 1.6 }, badeand: { size: [2.7, 4.4], lean: .14, rear: 1.4, gift: '🛁', sit: 1.6, pose: 'astride' },
};
export const RIDE_GIFT = Object.fromEntries(Object.entries(SPEC).map(([k, s]) => [k, s.gift]));

export function createVehicle(T, scene, renderer = null, fx = createFx(T, scene)) {
  if (renderer) rideEnv(T, renderer);
  const car = new T.Group(), tilt = new T.Group(); car.name = 'car'; car.add(tilt); scene.add(car);
  // The car itself, always there: its KIWI logos are lent to all the others.
  const { car: et5, wheels, hinges, paint, skins, taxi, hover: carHover, seat: carSeat, brake, lamps } = createET5(T);
  const logos = Object.fromEntries(Object.entries(skins).map(([k, list]) => [k, list[0].material]));
  const MAKE = { cat: createCat, dog: createDog, duck: createRideDuck, rocket: createRocket, unicorn: createUnicorn, firetruck: createFireTruck, balloon: createBalloon, trex: createTRex, pig: createPig, spider: createSpider, tractor: createTractor, pram: createPram, sleigh: createSleigh, andebil: createDucklingCar, badeand: createRubberDuck };
  const rides = {}, girls = {};
  // Sofia, who rides along where she can be seen (setRider): at the wheel, astride the saddle, or standing in the balloon's basket.
  function passenger(name, seat, scale, pose) {
    const girl = createGirlModel(T); girl.group.scale.setScalar(scale); girl.group.position.y = pose === 'astride' ? -.36 * scale + .1 : pose === 'stand' ? 0 : -.42 * scale + .06; girl.group.visible = riding; seat.add(girl.group);
    if (name === 'car' || name === 'firetruck' || name === 'rocket') girl.hat.group.visible = false; // no room for the Santa hat under the roof
    girl.update(0, 0, 0); girl.weld = weld(T, girl.group, { mix: () => true }); girls[name] = { girl, pose }; return girl;
  }
  let riding = false;
  polish(T, et5); passenger('car', carSeat, 1.1, 'seat'); et5.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = true; });
  const cab = weld(T, et5, { mix: () => false }); tilt.add(et5);
  // A ride, built when it is first asked for.
  function ride(name) {
    if (rides[name]) return rides[name]; const S = SPEC[name], extra = { logos };
    const spiderGirl = name === 'spider' ? createGirlModel(T) : null; if (spiderGirl) extra.rider = spiderGirl;
    const r = rides[name] = MAKE[name](T, extra); r.group.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = true; });
    if (name in BLANKETS) { const seat = saddleUp(T, r.group, name); if (seat) passenger(name, seat, 1.6 / seat.getWorldScale(new T.Vector3()).x, 'astride'); }
    else if (spiderGirl) { spiderGirl.group.visible = riding; girls.spider = { girl: spiderGirl, pose: 'own' }; }
    else if (r.seat) passenger(name, r.seat, S.sit || r.sit || 1.6, S.pose || 'seat');
    // Ludvig in the T. rex's mouth hangs in the LEFT corner (the model has him in the right): the drive's camera follows from behind on the left.
    if (name === 'trex') r.grip.position.x = -Math.abs(r.grip.position.x);
    const k = kiwiPaint(T, name, r.group, logos.kiwi); r.skins = { ...r.skins, kiwi: [...(r.skins.kiwi || []), ...k.list] }; r.flag = k.flag;
    polish(T, r.group); r.weld = weld(T, r.group, { mix: () => false }); dress(r); return r;
  }
  function dress(r) { for (const [k, list] of Object.entries(r.skins)) for (const m of list) m.visible = k === skin; }

  // Ludvig in the T. rex's mouth (the car game's easter egg): driving as the T. rex with Ludvig along, it carries him by the back of his
  // shirt in the corner of its mouth, his legs running in the air (boy.js: createBoy's hold, a little ragdoll on a string). He is drawn at
  // the size he has in the town, so the follower lives in a scaled group and is given the mouth's place in that group's units.
  const CARRY_S = 1.6; let carried = null, carrying = false; const gripAt = new T.Vector3(), gripQ = new T.Quaternion();
  function setCarry(on) {
    carrying = !!on; if (carrying && !carried) { const root = new T.Group(); root.scale.setScalar(CARRY_S); scene.add(root); carried = createBoy({ T, scene: root }); carried.group.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
    carried?.setOn(carrying); if (rides.trex) rides.trex.carrying = carrying;
  }
  function poseRider(dt, time, v) {
    const g = girls[model === 'taxi' ? 'car' : model]; if (!g || !riding || g.pose === 'own') return; const { girl, pose } = g, wind = clamp(v / 14, 0, 1), joy = clamp(jy * .8 + (power > 0 ? 1 : 0) + cheer * 2, 0, 1);
    girl.update(dt, 0, time, pose === 'stand' ? Math.max(joy, clamp(Math.sin(time * .5) * 1.7 - .9, 0, 1)) : 0);
    if (pose !== 'stand') for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      if (pose === 'seat') { girl.legs[i].rotation.set(1.35, 0, s * .08); girl.arms[i].rotation.set(1.1, 0, -s * .18 + turn * .5); } // sitting, hands on the wheel
      else { girl.legs[i].rotation.set(.25, 0, s * .95); girl.arms[i].rotation.set(.95, 0, -s * .32); } // astride, holding on
      if (joy > 0) { girl.arms[i].rotation.x = lerp(girl.arms[i].rotation.x, -.1, joy); girl.arms[i].rotation.z = lerp(girl.arms[i].rotation.z, s * (2.5 + Math.sin(time * 14 + i) * .25), joy); } // arms in the air: hooray!
      girl.pigtails[i].rotation.x += (pose === 'seat' && model !== 'pram' && model !== 'tractor' && model !== 'sleigh' && model !== 'andebil' ? 0 : 1) * (-.9 * wind + .12 * wind * Math.sin(time * 13 + i * 2));
    }
    girl.setLaugh?.(joy > .3); girl.head.rotation.y = girl.head.rotation.y * (1 - wind) - turn * .5; girl.head.rotation.z *= 1 - wind; girl.weld.step();
  }

  // Under it: a soft dark shadow that stays on the ground, smaller and paler the higher it is; and the light of the headlamps on the road.
  const flat = (w, h, m, y) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.rotation.x = -Math.PI / 2; o.position.y = y; o.raycast = () => { }; o.renderOrder = 1; return o; };
  const soft = drawn(T, 64, 64, q => { const g = q.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.55, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); });
  const under = flat(1, 1, new T.MeshBasicMaterial({ map: soft, color: '#0c1420', transparent: true, opacity: .4, depthWrite: false }), .05); car.add(under);
  const cone = drawn(T, 128, 256, q => { for (const s of [44, 84]) { const g = q.createRadialGradient(s, 250, 6, 64 + (s - 64) * 1.6, 110, 130); g.addColorStop(0, 'rgba(255,244,205,.95)'); g.addColorStop(.6, 'rgba(255,236,180,.32)'); g.addColorStop(1, 'rgba(255,230,170,0)'); q.fillStyle = g; q.beginPath(); q.moveTo(s - 7, 254); q.lineTo(s + 7, 254); q.lineTo(64 + (s - 64) * 3.1 + 34, 0); q.lineTo(64 + (s - 64) * 3.1 - 34, 0); q.fill(); } });
  const pool = flat(7, 10, new T.MeshBasicMaterial({ map: cone, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }), .07); pool.position.z = -7.4; pool.visible = false; car.add(pool);
  const eyesOn = [-1, 1].map(s => { const g = glow(T, '#fff3cf', 1.1); g.position.set(s * .66, .84, -2.36); et5.add(g); return g; }), brakes = [-1, 1].map(s => { const g = glow(T, '#ff2a20', 1.3); g.position.set(s * .72, .85, 2.42); et5.add(g); return g; });
  void lamps;

  let model = 'car', skin = null, rainbow = false, hoverOn = false, hv = 0, hopT = 0;
  function showModel() {
    const drive = model === 'car' || model === 'taxi', want = drive ? et5 : ride(model).group;
    for (const g of tilt.children.slice()) if (g !== want) tilt.remove(g); if (want.parent !== tilt) tilt.add(want);
    taxi.visible = model === 'taxi'; for (const [k, list] of Object.entries(skins)) for (const m of list) m.visible = k === skin;
    if (!drive) dress(rides[model]); const [w, l] = SPEC[model].size; under.scale.set(w * 1.35, l * 1.25, 1);
  }
  function paintBeacons() { rides.firetruck?.beacons?.(skin === 'kiwi' ? 'kiwi' : rainbow ? 'rainbow' : car.userData.colour); }
  const trail = createRainbowTrail({ T, scene }), bubbles = createBubbles({ T, scene }), universe = createUniverse({ T, scene }); let behind = 'none';
  const forward = new T.Vector3(0, 0, -1), q = new T.Quaternion(), e = new T.Euler(), at = new T.Vector3(), P = new T.Vector3(), D = new T.Vector3();
  let heading = 0, speed = 0, turn = 0, roll = 0, pitch = 0, lastH = 0, jy = 0, vy = 0, fly = 0, power = 0, powerDur = 1, dust = 0, night = 0, cheer = 0, spin = 0, giftT = 0, ent = null;
  // In the air: jumped (leap), or carried by its power.
  const GRAVITY = 17, FLY = 3.6;
  // The jelly: three springs, to the side, along and up, each pulled towards where the body should be and let swing past it.
  const jelly = { side: 0, along: 0, tall: 0, vs: 0, va: 0, vt: 0, down: 1 }, slant = new T.Matrix4();
  function wobble(dt) {
    const soft = JELLY[model] || .05, n = Math.ceil(dt / .01), h = dt / n, air = jy > 0, toSide = turn * soft, toLong = -gasNow * .055 * (soft / .15 + .3), toTall = air ? clamp(Math.abs(vy) * .015, 0, .13) : power > .5 ? .05 : 0;
    for (let i = 0; i < n; i++) {
      jelly.vs += ((toSide - jelly.side) * 210 - jelly.vs * 5.2) * h; jelly.side += jelly.vs * h; jelly.va += ((toLong - jelly.along) * 230 - jelly.va * 5.6) * h; jelly.along += jelly.va * h;
      jelly.vt += ((toTall - jelly.tall) * 300 - jelly.vt * 7) * h; jelly.tall += jelly.vt * h;
    }
    const m = soft * 1.3; jelly.side = clamp(jelly.side, -m, m); jelly.along = clamp(jelly.along, -.14, .14); jelly.tall = clamp(jelly.tall, -.3, .24);
  }
  tilt.updateMatrix = function () { this.matrix.compose(this.position, this.quaternion, this.scale); slant.set(1, jelly.side, 0, 0, 0, 1, 0, 0, 0, jelly.along, 1, 0, 0, 0, 0, 1); this.matrix.multiply(slant); this.matrixWorldNeedsUpdate = true; };
  // Each wheel moves against the lean of the body, so it stays on the road; in the air it hangs down.
  function planted(list, base) {
    const sr = Math.sin(tilt.rotation.z), sp = Math.sin(tilt.rotation.x), k = jelly.down;
    for (const w of list) { const y0 = base ? (w.userData.y0 ??= w.position.y) : w.position.y; w.position.y = y0 + (-w.position.x * sr + w.position.z * sp) * k - .07 * (1 - k); }
  }
  let gasNow = 0;
  function land(hard) { jelly.vt -= Math.min(4.4, 1.5 + hard * .27); const w = isWinter(); fx.emit('puff', at.x, .2, at.z, { n: 18, at: .9, spread: 3.2, v: [0, 1.2, 0], life: .8, size: 1, grow: 1.6, drag: 2, colour: w ? '#ffffff' : '#d8ccb0', alpha: .7 }); api.onLand?.(hard); }
  const api = {
    car, rides, fx, get model() { return model; }, get gift() { return SPEC[model].gift; }, ride,
    setModel(name) { name = MAKE[name] || name === 'taxi' ? name : 'car'; if (name !== model || !tilt.children.length) { model = name; hv = 0; showModel(); paintBeacons(); } },
    setSkin(name) { skin = name || null; car.userData.skin = skin; taxi.userData.dress?.(skin); showModel(); paintBeacons(); },
    setColour(hex) {
      rainbow = hex === 'rainbow'; car.userData.colour = hex; paintBeacons(); if (rainbow) { paint.metalness = .3; paint.roughness = .28; return; }
      paint.color.set(hex); const c = paint.color, dark = Math.max(c.r, c.g, c.b) < .06; paint.metalness = dark ? .6 : .32; paint.roughness = dark ? .16 : .22;
    },
    setHover(on) { hoverOn = !!on; },
    setBehind(kind) { behind = kind; trail.setOn(kind === 'trail'); bubbles.setOn(kind === 'bubbles'); universe.setOn(kind === 'universe'); },
    // Blow n soap bubbles from a point (the pot at William's), whatever is behind the car.
    blow(x, y, z, n = 1) { for (let i = 0; i < n; i++) bubbles.blow(x, y, z, (Math.random() - .5) * 1.6, .6 + Math.random() * .8, .3 + Math.random() * 1.1, .8); },
    setNight(k) { night = k; },
    honk() { hopT = .55; cheer = .4; jelly.vt -= 1.8; jelly.vs += (Math.random() < .5 ? -1 : 1) * .5; rides[model]?.honk?.(); const g = SPEC[model].gift; fx.emit(model === 'trex' ? '🔥' : '🎵', at.x + forward.x * 2, 2.4, at.z + forward.z * 2, { n: 4, spread: 1, v: [forward.x * 2, 1.6, forward.z * 2], life: 1.2, size: .55, drag: .8 }); void g; },
    hop() { hopT = .55; jelly.vt -= 1.6; },
    // A jump: v is how fast it leaves the ground (6 is a small hop, 10 a big one). Gives false while it is already in the air.
    leap(v = 7) { if (jy > .05 || fly > .5) return false; vy = v; jy = .06; cheer = .8; jelly.vt += 1.4; return true; },
    // Its power: up it goes, with a roll in the air, and flies for a while with a rainbow and its own treats behind it.
    power(sec = 4) { power = powerDur = sec; spin = 1; cheer = sec; if (behind !== 'universe') trail.setOn(true); rides[model]?.honk?.(); },
    get powered() { return power > 0; }, get air() { return jy + fly; }, get speed() { return speed; },
    burst(kind, o = {}) { fx.emit(kind, at.x, 1.3 + api.air, at.z, { n: 14, spread: 4, v: [forward.x * speed * .6, 3, forward.z * speed * .6], g: 9, life: 1.1, size: .5, ...o }); },
    squash(k = .2) { jelly.vt -= k * 14; },
    get jelly() { return jelly; }, get tilt() { return tilt; }, wheelsOf: () => hinges, // for tests
    get entering() { return !!ent; },
    turn(h) { heading = h; }, // on the turntable in the garage
    place(x, z, h) { at.set(x, 0, z); car.position.copy(at); heading = lastH = h; turn = roll = pitch = jy = vy = fly = power = spin = speed = gasNow = 0; jelly.side = jelly.along = jelly.tall = jelly.vs = jelly.va = jelly.vt = 0; jelly.down = 1; car.rotation.set(0, h, 0); q.setFromEuler(e.set(0, h, 0)); car.quaternion.copy(q); trail.setOn(behind === 'trail'); trail.clear(); bubbles.clear(); universe.clear(); },
    setVisible(v) { car.visible = v; if (!v) { ent = null; trail.clear(); bubbles.clear(); universe.clear(); } },
    // It comes flying in from (x, z), small at first, turning in the air, and lands where it stands (out of the Christmas present).
    enter(x, z, sec = 2.2) { ent = { x, z, t: 0, dur: sec }; },
    // Sofia on (or in) the ride while it drives; off when it is parked and she is out.
    setRider(on) { riding = !!on; for (const g of Object.values(girls)) g.girl.group.visible = riding; },
    get riding() { return riding; },
    setCarry, get carrying() { return carrying; },
    // Where Ludvig is in the mouth (to set him down there when the drive is over).
    gripPoint(out) { rides.trex.grip.getWorldPosition(out); return out; },
    get heading() { return heading; }, get position() { return car.position; },
    // Move along: pos (Vector3 on the ground), facing (unit Vector3), v (m/s).
    update(dt, time, pos = null, facing = null, v = 0) {
      const S = SPEC[model], r = rides[model], gas = clamp((v - speed) / Math.max(dt, .004) / 30, -1, 1); speed = v; gasNow = gas; const run = Math.abs(v);
      if (pos) { heading = Math.atan2(-facing.x, -facing.z); forward.copy(facing); at.copy(pos).setY(0); }
      else { forward.set(-Math.sin(heading), 0, -Math.cos(heading)); at.copy(car.position).setY(0); }
      // How fast it turns, and from that the lean, the front wheels and the dip of the nose.
      let dh = heading - lastH; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); lastH = heading; const ease = k => 1 - Math.exp(-dt * k);
      turn += (clamp(dh / Math.max(dt, .004) * (pos ? .55 : 0), -1, 1) - turn) * ease(6); roll += ((S.air || !S.wheels ? 1 : -1) * turn * S.lean - roll) * ease(5); pitch += ((gas * .06) - pitch) * ease(5);
      trail.update(dt, at, forward); bubbles.update(dt, at, forward, 1 - night * .3, jy + fly); universe.update(dt, at, forward, 1 - night * .15, jy + fly, TALL[model] || 1.5); if (trail.mesh.visible) trail.mesh.position.y = (jy + fly) * .8;
      if (rainbow) paint.color.setHSL((time * .3) % 1, .9, .42);
      if (r) { r.lift = jy + fly; r.update(dt, run, time, paint.color); r.weld.step(); if (r.flag?.group.visible) r.flag.update(dt, time, Math.min(1, run / 9), Math.min(1, cheer * 2)); } else cab.step();
      if (riding) { poseRider(dt, time, run); if (model === 'spider') girls.spider.girl.weld?.step(); }
      if (carrying) {
        if (model !== 'trex') setCarry(false);
        else { r.head.rotation.y *= -1; car.updateMatrixWorld(true); r.grip.getWorldPosition(gripAt); r.grip.getWorldQuaternion(gripQ); carried.hold(gripAt.divideScalar(CARRY_S), gripQ, dt, time, -1); }
      }
      // Up in the air: the jump, and the power.
      cheer = Math.max(0, cheer - dt); wobble(dt);
      if (jy > 0) { vy -= GRAVITY * dt; jy += vy * dt; if (jy <= 0) { const hard = -vy; jy = vy = 0; land(hard); } }
      if (power > 0) { power -= dt; if (power <= 0) { power = 0; if (behind !== 'trail') setTimeout(() => { if (power <= 0 && behind !== 'trail') trail.setOn(false); }, 1600); } }
      const high = fly; fly += ((power > .5 ? FLY + Math.sin(time * 3) * .3 : 0) - fly) * ease(power > .5 ? 2.6 : 3.4); if (high > .12 && fly <= .12 && power <= 0) { fly = 0; land(4); } spin = Math.max(0, spin - dt / 1.1);
      const wheeled = !!S.wheels, folded = hoverOn || fly > .5; hv = wheeled ? hv + ((folded ? 1 : 0) - hv) * ease(3) : 0; if (hv < .001) hv = 0;
      if (!r) carHover(hv, time); else if (r.hover) r.hover(hv, time);
      const steer = clamp(-turn * -.42, -.42, .42); if (hinges.length) hinges.forEach(h => { h.rotation.y = h.position.z < 0 ? steer * (1 - hv) : 0; }); if (r?.hinges) r.hinges.forEach(h => { h.rotation.y = h.position.z < -1 ? steer * (1 - hv) : 0; });
      const lift = jy + fly; car.position.copy(at); tilt.position.y = lift + (hoverOn ? hv : 0) * (.85 + Math.sin(time * 2.3) * .07);
      if (hopT > 0) { hopT = Math.max(0, hopT - dt); tilt.position.y += Math.sin(Math.PI * hopT / .55) * .45; }
      const nose = clamp(vy * .035, -.28, .28) * (jy > 0 ? 1 : 0) + (power > .5 ? .1 : 0), barrel = spin > 0 ? smooth(1 - spin) * Math.PI * 2 : 0;
      const out = S.wheels || model === 'tractor' || model === 'pram' ? clamp(roll - jelly.side * .38, -.085, .085) : roll - jelly.side * .3; tilt.rotation.set(pitch + nose, 0, out + barrel); if (barrel) { const c = 1.1; tilt.position.y += c * (1 - Math.cos(barrel)); tilt.position.x = Math.sin(barrel) * c; } else tilt.position.x = 0;
      // The boombox's squish bounce (actors.js): squashed on the beat, a hop and a jelly wobble between, parked or driving; and the squash of a landing.
      let sy = 1 + jelly.tall, sw = 1 - jelly.tall * .5; if (GROOVE.on) { const g = grooveSquish(GROOVE.beat, .6); sy *= g.y; sw *= g.w; tilt.position.y += g.hop * .32; } tilt.scale.set(sw, sy, sw); tilt.position.z = 0;
      jelly.down += ((lift < .04 ? 1 : 0) - jelly.down) * ease(14); if (!barrel && hv < .01) { if (!r) planted(hinges); else if (r.hover && r.hinges) planted(r.hinges); else if (r.wheels) planted(r.wheels.map(w => w.g), true); }
      if (ent) {
        ent.t += dt; const k = clamp(ent.t / ent.dur), e1 = smooth(k), s = .1 + .9 * smooth(clamp(k * 1.5));
        P.set((ent.x - at.x) * (1 - e1), 0, (ent.z - at.z) * (1 - e1)); const wx = P.x + at.x, wz = P.z + at.z; P.applyQuaternion(q.clone().invert()); tilt.position.x += P.x; tilt.position.z = P.z; tilt.position.y += Math.sin(Math.PI * Math.pow(k, .8)) * 3 + (1 - e1) * 1.2;
        tilt.scale.multiplyScalar(s); tilt.rotation.y = (1 - e1) * Math.PI * 4; under.material.opacity *= k; fx.emit(Math.random() < .5 ? '✨' : 'star', wx, tilt.position.y + .8, wz, { spread: 1.4, g: 3, life: 1.1, size: .5, colour: '#ffe27a' });
        if (k >= 1) { ent = null; tilt.position.z = 0; land(9); }
      }
      q.setFromEuler(e.set(0, heading, 0)); car.quaternion.slerp(q, ease(9)); for (const w of wheels) w.rotation.x -= v * dt / .39;
      // Shadow, lamps, brake lights.
      const far = 1 / (1 + lift * .35); under.material.opacity = (night > .6 ? .28 : .42) * far; under.position.y = .05; const lit = S.lights && riding ? clamp(night * 1.3 - .15) : 0;
      pool.material.opacity = lit * .55 * far; pool.visible = lit > .02; if (!r) { for (const g of eyesOn) g.set(riding ? .1 + lit * .75 : 0); const b = riding && gas < -.12 ? 1 : lit * .3; for (const g of brakes) g.set(b * .8); brake.color.setRGB(1, .06 + b * .12, .05 + b * .08); }
      // What flies about: dust or snow behind it, water, treats.
      dust += dt * Math.min(26, run * 1.5); const winter = isWinter();
      if (pos && lift < .2 && run > 3) while (dust > 1) { dust--; const s = Math.random() < .5 ? -1 : 1; P.set(s * S.size[0] * .36, .15, S.rear).applyQuaternion(car.quaternion).add(at); fx.emit('puff', P.x, P.y, P.z, { v: [-forward.x * run * .12, .9, -forward.z * run * .12], spread: .5, life: winter ? 1 : .7, size: winter ? .75 : .5, grow: 1.8, drag: 1.5, colour: winter ? '#ffffff' : '#cfc3a6', alpha: winter ? .75 : .4 }); } else dust = 0;
      if (r?.spraying) { car.updateMatrixWorld(true); r.jet.getWorldPosition(P); r.jet.getWorldDirection(D); fx.emit('drop', P.x, P.y, P.z, { n: 2, v: [-D.x * 9 + forward.x * run, 4.2, -D.z * 9 + forward.z * run], spread: .7, g: 9, life: 1.3, size: .34, colour: '#a8dcff', alpha: .9 }); }
      if (power > 0) { giftT -= dt; if (giftT <= 0) { giftT = .09; P.set((Math.random() - .5) * 1.6, 1.2 + lift, 1.5).applyQuaternion(car.quaternion).add(at); fx.emit(Math.random() < .6 ? S.gift : '⭐', P.x, P.y, P.z, { v: [forward.x * run * .35, 2.5, forward.z * run * .35], spread: 1.6, g: 6, life: 1.4, size: .62, bounce: true }); } }
      shineLevel(1 - night * .72);
    },
  };
  showModel();
  return api;
}
