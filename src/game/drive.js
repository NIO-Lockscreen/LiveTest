// The car: Sofia's car from the car game (the NIO ET5, car-model.js), with everything it could become there: the taxi, the cat,
// dog, duck, pig, rocket, unicorn, fire engine, hot-air balloon, T. rex and spider (rides.js), in any of the colours or the KIWI paint,
// with the rainbow trail or soap bubbles behind it, the horn, and the hover car that floats on folded wheels.
// It is put together as in Sofiatur's world.js, so it looks and moves the same.
//
// The drive: sitting in the car opens the list of places; then a short drive along a winding road through the town,
// the friends running after the car as they do in the car game, and a sign that says where she is going. The road ends at the place
// itself: its buildings stand at the end of the road (each place's landmark, drawn by the same code as the place), placed so that the car
// stops exactly where it will then stand parked. The camera swings round to show the place, its name pops up, and in we go.
import { clamp, lerp, smooth, wait, el, pick } from './util.js';

export function createVehicle(T, scene) {
  const { car, wheels, paint, skins, taxi, glow, hover: carHover } = createET5(T); scene.add(car);
  const bodywork = [...car.children], skinParts = new Set([...Object.values(skins).flat(), taxi, glow]);
  const logos = Object.fromEntries(Object.entries(skins).map(([k, list]) => [k, list[0].material]));
  const spiderRider = createGirlModel(T);
  const rides = { cat: createCat(T, { logos }), dog: createDog(T, { logos }), duck: createRideDuck(T, { logos }), rocket: createRocket(T, { logos }), unicorn: createUnicorn(T, { logos }),
    firetruck: createFireTruck(T, { logos }), balloon: createBalloon(T, { logos }), trex: createTRex(T, { logos }), pig: createPig(T, { logos }), spider: createSpider(T, { logos, rider: spiderRider }),
    tractor: createTractor(T, { logos }), pram: createPram(T, { logos }) };
  for (const r of Object.values(rides)) { r.group.visible = false; car.add(r.group); }
  const balloonGirl = createGirlModel(T); balloonGirl.group.scale.setScalar(1.75); balloonGirl.group.position.x = .5; balloonGirl.group.visible = false; rides.balloon.seat.add(balloonGirl.group);
  spiderRider.group.visible = false;
  // Sofia rides along where she can be seen: in the tractor's seat with her hands on the wheel, and astride the animals (cat, dog, duck,
  // pig, unicorn, T. rex), on the top of the back a little behind the middle, found by looking straight down at the animal; in the balloon's
  // basket and on the spider's saddle as before. In the car, the taxi, the fire engine and the rocket she is inside, out of sight.
  // Only while driving (setRider): parked at a place she is out of the car, walking about.
  const SOFIA = 1.6, riders = [], ray = new T.Raycaster(), wp = new T.Vector3(), ws = new T.Vector3();
  car.updateMatrixWorld(true);
  for (const name of ['cat', 'dog', 'duck', 'pig', 'unicorn', 'trex', 'tractor', 'pram']) {
    const r = rides[name], girl = createGirlModel(T); girl.group.visible = false;
    if (name === 'tractor' || name === 'pram') { girl.group.scale.setScalar(SOFIA); girl.group.position.y = -.42 * SOFIA + .06; r.seat.add(girl.group); riders.push({ girl, pose: 'seat' }); continue; }
    r.group.visible = true; r.group.updateMatrixWorld(true);
    const box = new T.Box3(); r.group.traverseVisible(o => { if (o.isMesh) box.expandByObject(o); });
    const zc = (box.min.z + box.max.z) / 2 + (box.max.z - box.min.z) * .08, solid = [];
    r.group.traverseVisible(o => { if (o.isMesh && !o.material.transparent) solid.push(o); });
    ray.set(new T.Vector3(0, box.max.y + 5, zc), new T.Vector3(0, -1, 0));
    const hit = ray.intersectObjects(solid, false)[0]; r.group.visible = false;
    if (!hit) continue;
    const parent = hit.object.parent; parent.getWorldScale(ws);
    girl.group.scale.setScalar(SOFIA / ws.x); parent.add(girl.group);
    girl.group.position.copy(parent.worldToLocal(wp.copy(hit.point).add(new T.Vector3(0, -.36 * SOFIA, 0))));
    riders.push({ girl, pose: 'astride' });
  }
  let riding = false;
  // Ludvig in the T. rex's mouth (the car game's easter egg): driving as the T. rex with Ludvig along, it carries him by the back of his
  // shirt in the corner of its mouth, his legs running in the air (boy.js: createBoy's hold, a little ragdoll on a string). He is drawn at
  // the size he has in the town, so the follower lives in a scaled group and is given the mouth's place in that group's units.
  const CARRY_S = 1.6, carryRoot = new T.Group(); carryRoot.scale.setScalar(CARRY_S); scene.add(carryRoot);
  const carried = createBoy({ T, scene: carryRoot }); carried.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
  let carrying = false; const gripAt = new T.Vector3(), gripQ = new T.Quaternion();
  // In the LEFT corner of its mouth (the model has him in the right): the drive's camera follows from behind on the left, so on the right
  // its head hid him. The grip, the head's turn and the side he swings out to are mirrored.
  rides.trex.grip.position.x = -Math.abs(rides.trex.grip.position.x);
  function setCarry(on) { carrying = !!on; carried.setOn(carrying); rides.trex.carrying = carrying; }
  function poseRiders(dt, time, v) {
    const wind = clamp(v / 14, 0, 1);
    for (const { girl, pose } of riders) {
      if (!girl.group.visible) continue;
      girl.update(dt, 0, time, 0);
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1;
        if (pose === 'seat') { girl.legs[i].rotation.set(1.35, 0, s * .08); girl.arms[i].rotation.set(1.1, 0, -s * .18); } // sitting, hands on the wheel
        else { girl.legs[i].rotation.set(.25, 0, s * .95); girl.arms[i].rotation.set(.95, 0, -s * .32); } // astride, holding on
        girl.pigtails[i].rotation.x += -.9 * wind + .12 * wind * Math.sin(time * 13 + i * 2);
      }
      girl.head.rotation.y *= 1 - wind; girl.head.rotation.z *= 1 - wind;
    }
  }
  car.traverse(o => { if (o.isMesh) o.castShadow = true; });
  let model = 'car', skin = null, rainbow = false, hoverOn = false, hv = 0, hopT = 0;
  function showModel() {
    const drive = model === 'car' || model === 'taxi';
    for (const o of bodywork) if (!skinParts.has(o)) o.visible = drive;
    taxi.visible = model === 'taxi';
    for (const [k, list] of Object.entries(skins)) for (const m of list) m.visible = drive && k === skin;
    for (const [name, r] of Object.entries(rides)) { for (const [k, list] of Object.entries(r.skins)) for (const m of list) m.visible = k === skin; r.group.visible = model === name; }
  }
  function paintBeacons() { rides.firetruck.beacons?.(skin === 'kiwi' ? 'kiwi' : rainbow ? 'rainbow' : car.userData.colour); }
  const trail = createRainbowTrail({ T, scene }), bubbles = createBubbles({ T, scene });
  const forward = new T.Vector3(0, 0, -1), q = new T.Quaternion(), e = new T.Euler();
  let heading = 0, velocity = 0;
  const api = {
    car, rides, get model() { return model; },
    setModel(name) { model = rides[name] || name === 'taxi' ? name : 'car'; showModel(); },
    setSkin(name) { skin = name || null; car.userData.skin = skin; taxi.userData.dress?.(skin); showModel(); paintBeacons(); },
    setColour(hex) {
      rainbow = hex === 'rainbow'; car.userData.colour = hex; paintBeacons(); if (rainbow) { paint.metalness = .3; paint.roughness = .28; return; }
      paint.color.set(hex); const c = paint.color, dark = Math.max(c.r, c.g, c.b) < .06; paint.metalness = dark ? .72 : .38; paint.roughness = dark ? .24 : .3;
    },
    setHover(on) { hoverOn = !!on; },
    setBehind(kind) { trail.setOn(kind === 'trail'); bubbles.setOn(kind === 'bubbles'); },
    honk() { hopT = .55; rides[model]?.honk?.(); },
    hop() { hopT = .55; },
    turn(h) { heading = h; }, // on the turntable in the garage
    place(x, z, h) { car.position.set(x, 0, z); heading = h; car.rotation.set(0, h, 0); q.setFromEuler(e.set(0, h, 0)); car.quaternion.copy(q); trail.clear(); bubbles.clear(); },
    setVisible(v) { car.visible = v; if (!v) { trail.clear(); bubbles.clear(); } },
    // Sofia on (or in) the ride while it drives; off when it is parked and she is out.
    setRider(on) { riding = !!on; for (const r of riders) r.girl.group.visible = riding; balloonGirl.group.visible = riding; spiderRider.group.visible = riding; },
    get riding() { return riding; },
    setCarry, get carrying() { return carrying; },
    // Where Ludvig is in the mouth (to set him down there when the drive is over).
    gripPoint(out) { rides.trex.grip.getWorldPosition(out); return out; },
    get heading() { return heading; }, get position() { return car.position; },
    // Move along: pos (Vector3 on the ground), facing (unit Vector3), v (m/s).
    update(dt, time, pos = null, facing = null, v = 0) {
      velocity = v;
      if (pos) { heading = Math.atan2(-facing.x, -facing.z); forward.copy(facing); }
      else forward.set(-Math.sin(heading), 0, -Math.cos(heading));
      const at = pos || car.position.clone().setY(0);
      trail.update(dt, at, forward); bubbles.update(dt, at, forward);
      if (rainbow) paint.color.setHSL((time * .3) % 1, .9, .42);
      if (rides[model]) rides[model].update(dt, Math.abs(v), time, paint.color);
      if (model === 'balloon') balloonGirl.update(dt, 0, time, clamp(Math.sin(time * .5) * 1.7 - .9));
      if (riding) poseRiders(dt, time, Math.abs(v));
      if (carrying) {
        if (model !== 'trex') setCarry(false);
        else { rides.trex.head.rotation.y *= -1; car.updateMatrixWorld(true); rides.trex.grip.getWorldPosition(gripAt); rides.trex.grip.getWorldQuaternion(gripQ); carried.hold(gripAt.divideScalar(CARRY_S), gripQ, dt, time, -1); }
      }
      const wheeled = model === 'car' || model === 'taxi' || model === 'firetruck';
      hv = wheeled ? hv + ((hoverOn ? 1 : 0) - hv) * (1 - Math.exp(-dt * 3)) : 0;
      carHover(model === 'firetruck' ? 0 : hv, time); rides.firetruck.hover?.(model === 'firetruck' ? hv : 0, time);
      car.position.copy(at); car.position.y = hv * (.85 + Math.sin(time * 2.3) * .07);
      if (hopT > 0) { hopT = Math.max(0, hopT - dt); car.position.y += Math.sin(Math.PI * hopT / .55) * .45; }
      // The boombox's squish bounce (actors.js): squashed on the beat, a hop and a jelly wobble between, parked or driving.
      if (GROOVE.on) { const g = grooveSquish(GROOVE.beat, .6); car.scale.set(g.w, g.y, g.w); car.position.y += g.hop * .32; } else if (car.scale.y !== 1) car.scale.set(1, 1, 1);
      q.setFromEuler(e.set(0, heading, 0)); car.quaternion.slerp(q, 1 - Math.exp(-dt * 9));
      wheels.forEach(w => w.rotation.x -= v * dt / .39);
    },
  };
  showModel();
  return api;
}

// The road for the drive: a winding street with houses, trees and lamp posts on both sides (Byåsen in miniature).
export const ROAD_PLACE = {
  id: 'veien', name: 'PÅ VEIEN',
  build(ctx) {
    const { T, kit, group } = ctx;
    // The grass is the place's own colours all the way (and at the end exactly the place's grass, below), so nothing changes colour on arrival.
    const def = ROAD_PLACE.destDef, gr = { color: '#86c266', color2: '#a2d27b', w: 160, d: 160, ...def?.ground };
    kit.ground(group, { w: 260, d: 260, color: gr.color, color2: gr.color2, seed: 7 });
    const pts = []; for (let i = 0; i <= 14; i++) { const z = 60 - i * 9; pts.push(new T.Vector3(Math.sin(i * .7) * 9 + Math.sin(i * .23) * 6, 0, z)); }
    const curve = new T.CatmullRomCurve3(pts, false, 'catmullrom', .3);
    const len = curve.getLength(), rows = Math.floor(len / 11);
    // The road is drawn as far as the place's own road, under the layers of the place (the car drives on along the parking strip).
    const samples = curve.getSpacedPoints(120).filter((p, i, all) => p.distanceTo(all[all.length - 1]) > 8.6).map(p => [p.x, p.z]);
    kit.path(group, samples, { w: 7, color: '#6f7378', y: .008 });
    kit.path(group, samples, { w: .25, color: '#f4f0e0', y: .012 });
    // The place at the end of the road, turned so that its parking spot is where the road ends, facing along it.
    const end = curve.getPointAt(1), et = curve.getTangentAt(1), eh = Math.atan2(-et.x, -et.z);
    const lm = new T.Group(); lm.rotation.y = eh; group.add(lm);
    const cs = def?.carSpot || { x: -11.5, z: 5.2 }, off = new T.Vector3(cs.x, 0, cs.z).applyAxisAngle(new T.Vector3(0, 1, 0), eh);
    lm.position.set(end.x - off.x, 0, end.z - off.z);
    if (def?.landmark) {
      kit.ground(lm, { ...gr, y: .004 }); // the place's own grass, laid exactly as at the place
      kit.path(lm, [[-40, 13], [40, 13]], { w: 6, color: '#70757a', y: LAYER.road });
      if (def.id !== 'hjem') kit.path(lm, [[-11.5, 12.5], [-11.5, 2.5]], { w: 5, color: '#8b9096', y: LAYER.strip });
      // The trees round the place and its lamps, as at the place (home's are in its garden, in its landmark).
      if (def.id !== 'hjem') placeEdge(kit, lm, def.ground);
      def.landmark(kit, T, lm);
    }
    // Nothing else is built on the place, nor right by the last stretch of road (where the camera comes close).
    const lmc = lm.position, clear = (x, z) => Math.hypot(x - lmc.x, z - lmc.z) > 26 && Math.hypot(x - end.x, z - end.z) > 22;
    const colours = ['#6b4a35', '#f2efe6', '#c9573f', '#e8d7a6', '#7a96b8', '#fbf7ee', '#9a6a4a'];
    for (let i = 1; i < rows; i++) {
      const u = i / rows, p = curve.getPointAt(u), t = curve.getTangentAt(u), n = new T.Vector3(t.z, 0, -t.x);
      for (const s of [-1, 1]) {
        const off = s * (9 + (i % 3) * 1.5), x = p.x + n.x * off, z = p.z + n.z * off;
        if (!clear(x, z)) continue;
        if (i % 2 === 0) kit.house(group, { x, z, rot: Math.atan2(-n.x * s, -n.z * s), w: 6 + (i % 2), d: 5, wall: colours[(i * 3 + (s > 0 ? 1 : 0)) % colours.length], roof: i % 3 ? '#3b3f44' : '#7a3f32', windows: 2 });
        else kit.tree(group, x, z, { kind: i % 4 === 1 ? 'spruce' : i % 4 === 3 ? 'birch' : 'round', s: 1.2 });
        if (i % 3 === 0) kit.lampPost(group, p.x + n.x * s * 4.4, p.z + n.z * s * 4.4);
      }
      if (i % 2 && clear(p.x + n.x * 20, p.z + n.z * 20)) kit.tree(group, p.x + n.x * 20, p.z + n.z * 20, { kind: 'spruce', s: 1.6 });
    }
    // A sign by the road with the place's name and an arrow: reading on the way.
    const sp = curve.getPointAt(.62), st = curve.getTangentAt(.62), sn = new T.Vector3(st.z, 0, -st.x);
    if (ROAD_PLACE.dest) kit.sign(`${ROAD_PLACE.dest} →`, sp.x - sn.x * 5.5, sp.z - sn.z * 5.5, { rot: Math.atan2(-st.x, -st.z) + Math.PI, w: 4.6, h: 1.2, post: 1.7, bg: '#2f6f56', fg: '#ffffff', parent: group });
    // Where the camera ends up: exactly where the place's own camera will stand when Sofia is out of the car beside it (as engine.js
    // places it: up and back from her, looking a little ahead), so that the change from the road to the place does not jump.
    const w = (x, y, z) => lm.localToWorld(new T.Vector3(x, y, z)), as = def?.arriveSpot || { x: -9.5, z: 5.6 }, asp = ctx.engine.camera.aspect;
    const zoom = asp < 1 ? 1 + (1 / asp - 1) * .6 : 1;
    lm.updateMatrixWorld(true);
    const arrive = { at: w(as.x, 1 + 11.5 * zoom, as.z + 14.5 * zoom), look: w(as.x, 1.2, as.z - 1.5), spot: w(as.x, 0, as.z), heading: eh + Math.PI };
    // yaw: the place is turned to face along the road, so the sun is turned with it (the shadows fall as they will at the place).
    return { spawn: { x: pts[0].x, z: pts[0].z }, bounds: { x0: -200, x1: 200, z0: -200, z1: 200 }, curve, len, arrive, yaw: eh };
  },
};

// The list of places, shown when she sits in the car. Places open one by one as she collects stars.
export function travelMenu({ ui, places, here, night, onPick, onCancel }) {
  ui.panel('HVOR SKAL VI?', (body, close) => {
    if (night) body.appendChild(el('div', '', '<div style="text-align:center;font-size:22px;font-weight:800;margin-bottom:10px">🌙 Det er natt. Nå kjører vi hjem og legger oss!</div>'));
    const g = el('div', 'grid'); body.appendChild(g);
    for (const p of places) {
      const open = p.open(), visited = (SAVE.visits[p.id] || 0) > 0, isHere = p.id === here;
      const c = el('button', 'card' + (open ? '' : ' locked') + (isHere ? ' here' : ''));
      c.innerHTML = `<span class="e">${p.emoji}</span><span class="t">${p.name}</span><span class="s">${isHere ? 'Her er du' : open ? p.blurb : p.lockText()}</span>`;
      if (open && !visited && !isHere) c.appendChild(el('span', 'badge new', 'NY!'));
      else if (visited && !isHere) c.appendChild(el('span', 'badge', '✔️'));
      if (night && p.id !== 'hjem') c.classList.add('locked');
      c.onclick = () => {
        if (isHere) { sfx.wrong(); return; }
        if (!open) { sfx.wrong(); ui.toast(p.lockText()); return; }
        if (night && p.id !== 'hjem') { sfx.wrong(); ui.toast('🌙 Alt er stengt nå. Kjør hjem!'); return; }
        sfx.tap(); close(); onPick(p);
      };
      g.appendChild(c);
    }
  }, () => onCancel?.());
}

// Drive along the road for a few seconds, then call arrive(). The friends run behind the car; a sign shows where we are going.
export async function driveTo({ engine, ui, vehicle, place, party, onHorn }) {
  const T = engine.T;
  ROAD_PLACE.dest = place.name; ROAD_PLACE.destDef = place;
  document.getElementById('placeName').textContent = '🚗 ' + place.name;
  const info = engine.load(ROAD_PLACE); engine.setSunYaw(info.yaw);
  const { curve, len, arrive } = info;
  engine.sofia.group.visible = false;
  vehicle.setVisible(true); vehicle.setRider(true); // she is in the car (or on the ride) now
  // Driving as the T. rex with Ludvig along: he is carried in its mouth instead of running behind.
  const ludvig = vehicle.model === 'trex' && SAVE.party.includes('ludvig') ? engine.actor('ludvig') : null;
  if (ludvig) { ludvig.group.visible = false; party.set(party.members.filter(m => m !== ludvig)); vehicle.setCarry(true); }
  const start = curve.getPointAt(0), dir = curve.getTangentAt(0);
  vehicle.place(start.x, start.z, Math.atan2(-dir.x, -dir.z));
  const ghost = { pos: start.clone() };
  party.reset(ghost.pos, Math.atan2(-dir.x, -dir.z));
  engine.setLeader(ghost, { lead: 3.2, maxSpeed: 40 }, () => v < .3);
  let s = 0, v = 0; const DUR = 7.5, cam = engine.camera, camPos = new T.Vector3(), look = new T.Vector3();
  camPos.copy(start).add(new T.Vector3(-dir.x * 12, 7, -dir.z * 12));
  engine.setInput(false);
  if (has('horn')) ui.setActions([{ emoji: '📯', label: 'TUT', cls: 'pink', fn: () => onHorn?.() }]); else ui.setActions([]);
  return new Promise(resolve => {
    const t0 = performance.now(); // real time, so the drive takes as long on a slow machine as on a fast one
    let parked = -1, parkedAt = 0, out = false; const camFrom = new T.Vector3(), lookFrom = new T.Vector3(), lookNow = new T.Vector3();
    // The shadows are centred on the car as it drives, and move over to where Sofia will stand as the camera glides to the place: so at the
    // change to the place itself (centred on her there) they are the same.
    const sunAt = new T.Vector3(), sunFrom = new T.Vector3(), door = new T.Vector3();
    engine.setCamera((camera, dt, time) => {
      const t = (performance.now() - t0) / 1000, k = clamp(t / DUR), e2 = k < .15 ? (k / .15) ** 2 * .075 : k > .85 ? 1 - ((1 - k) / .15) ** 2 * .075 : .075 + (k - .15) / .7 * .85;
      const ns = clamp(e2) * len; v = (ns - s) / Math.max(dt, 1e-3); s = ns;
      const u = clamp(s / len, 0, .999), p = curve.getPointAt(u), tg = curve.getTangentAt(u);
      vehicle.update(dt, time, p, tg, parked >= 0 ? 0 : v);
      ghost.pos.copy(p);
      if (parked < 0) sunAt.copy(p);
      if (parked < 0) {
        const want = new T.Vector3(p.x - tg.x * 11 + tg.z * 3, 6.5, p.z - tg.z * 11 - tg.x * 3);
        camPos.lerp(want, Math.min(1, dt * 3)); camera.position.copy(camPos);
        look.set(p.x + tg.x * 6, 1.2, p.z + tg.z * 6); camera.lookAt(look);
        if (k >= 1) { // there: the car is parked and its name pops up; the camera glides to the place's own view
          parked = 0; parkedAt = performance.now(); camFrom.copy(camera.position); lookFrom.copy(look); sunFrom.copy(sunAt);
          ui.arrive?.(`${place.emoji} ${place.name}`); sfx.arrive();
        }
      } else {
        parked = (performance.now() - parkedAt) / 1000; const e = smooth(smooth(clamp(parked / 1.9)));
        camera.position.lerpVectors(camFrom, arrive.at, e); lookNow.lerpVectors(lookFrom, arrive.look, e); camera.lookAt(lookNow);
        sunAt.lerpVectors(sunFrom, arrive.spot, e);
        // Sofia gets out by the car's door and steps over to where she will stand at the place, turning to face the camera.
        const girl = engine.sofia;
        if (parked >= 1 && !out) {
          out = true; vehicle.setRider(false); door.copy(p).lerp(arrive.spot, .45);
          if (ludvig) { const g = vehicle.gripPoint(new T.Vector3()); vehicle.setCarry(false); ludvig.pos.set(g.x, 0, g.z); ludvig.group.visible = true; ludvig.act('hop', .6); party.set([...party.members, ludvig]); } girl.pos.copy(door); girl.heading = Math.atan2(-(arrive.spot.x - door.x), -(arrive.spot.z - door.z));
          girl.group.visible = true; girl.act('hop', .5); sfx.door(); ghost.pos.copy(arrive.spot);
        }
        if (out) {
          const k = smooth(clamp((parked - 1.15) / .6)); girl.pos.lerpVectors(door, arrive.spot, k); girl.speed = k > 0 && k < 1 ? 2.2 : 0;
          if (k >= 1) girl.heading = turnToward(girl.heading, arrive.heading, Math.min(1, dt * 7));
        }
        if (parked >= 2.35) { girl.action = null; girl.speed = 0; girl.pos.copy(arrive.spot); girl.heading = arrive.heading; engine.setCamera(null); engine.setLeader(null); resolve(); }
      }
    }, sunAt);
  });
}
