// The car: Sofia's car from the car game (the NIO ET5, car-model.js), with everything it could become there: the taxi, the cat,
// dog, duck, pig, rocket, unicorn, fire engine, hot-air balloon, T. rex and spider (rides.js), in any of the colours or the KIWI paint,
// with the rainbow trail or soap bubbles behind it, the horn, and the hover car that floats on folded wheels.
// It is put together as in Sofiatur's world.js, so it looks and moves the same.
//
// The drive: sitting in the car opens the list of places; then a short drive along a winding road through the town,
// the friends running after the car as they do in the car game, and a sign that says where she is going.
import { clamp, lerp, smooth, wait, el, pick } from './util.js';

export function createVehicle(T, scene) {
  const { car, wheels, paint, skins, taxi, glow, hover: carHover } = createET5(T); scene.add(car);
  const bodywork = [...car.children], skinParts = new Set([...Object.values(skins).flat(), taxi, glow]);
  const logos = Object.fromEntries(Object.entries(skins).map(([k, list]) => [k, list[0].material]));
  const rides = { cat: createCat(T, { logos }), dog: createDog(T, { logos }), duck: createRideDuck(T, { logos }), rocket: createRocket(T, { logos }), unicorn: createUnicorn(T, { logos }),
    firetruck: createFireTruck(T, { logos }), balloon: createBalloon(T, { logos }), trex: createTRex(T, { logos }), pig: createPig(T, { logos }), spider: createSpider(T, { logos, rider: createGirlModel(T) }) };
  for (const r of Object.values(rides)) { r.group.visible = false; car.add(r.group); }
  const balloonGirl = createGirlModel(T); balloonGirl.group.scale.setScalar(1.75); balloonGirl.group.position.x = .5; balloonGirl.group.visible = true; rides.balloon.seat.add(balloonGirl.group);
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
    place(x, z, h) { car.position.set(x, 0, z); heading = h; car.rotation.set(0, h, 0); q.setFromEuler(e.set(0, h, 0)); car.quaternion.copy(q); trail.clear(); bubbles.clear(); },
    setVisible(v) { car.visible = v; if (!v) { trail.clear(); bubbles.clear(); } },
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
      const wheeled = model === 'car' || model === 'taxi' || model === 'firetruck';
      hv = wheeled ? hv + ((hoverOn ? 1 : 0) - hv) * (1 - Math.exp(-dt * 3)) : 0;
      carHover(model === 'firetruck' ? 0 : hv, time); rides.firetruck.hover?.(model === 'firetruck' ? hv : 0, time);
      car.position.copy(at); car.position.y = hv * (.85 + Math.sin(time * 2.3) * .07);
      if (hopT > 0) { hopT = Math.max(0, hopT - dt); car.position.y += Math.sin(Math.PI * hopT / .55) * .45; }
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
    kit.ground(group, { w: 260, d: 260, color: '#8cc66b', color2: '#9fd07a', seed: 7 });
    const pts = []; for (let i = 0; i <= 14; i++) { const z = 60 - i * 9; pts.push(new T.Vector3(Math.sin(i * .7) * 9 + Math.sin(i * .23) * 6, 0, z)); }
    const curve = new T.CatmullRomCurve3(pts, false, 'catmullrom', .3);
    const samples = curve.getSpacedPoints(120).map(p => [p.x, p.z]);
    kit.path(group, samples, { w: 7, color: '#6f7378', y: .02 });
    kit.path(group, samples, { w: .25, color: '#f4f0e0', y: .03 });
    const len = curve.getLength(), rows = Math.floor(len / 11);
    const colours = ['#6b4a35', '#f2efe6', '#c9573f', '#e8d7a6', '#7a96b8', '#fbf7ee', '#9a6a4a'];
    for (let i = 1; i < rows; i++) {
      const u = i / rows, p = curve.getPointAt(u), t = curve.getTangentAt(u), n = new T.Vector3(t.z, 0, -t.x);
      for (const s of [-1, 1]) {
        const off = s * (9 + (i % 3) * 1.5), x = p.x + n.x * off, z = p.z + n.z * off;
        if (i % 2 === 0) kit.house(group, { x, z, rot: Math.atan2(-n.x * s, -n.z * s), w: 6 + (i % 2), d: 5, wall: colours[(i * 3 + (s > 0 ? 1 : 0)) % colours.length], roof: i % 3 ? '#3b3f44' : '#7a3f32', windows: 2 });
        else kit.tree(group, x, z, { kind: i % 4 === 1 ? 'spruce' : i % 4 === 3 ? 'birch' : 'round', s: 1.2 });
        if (i % 3 === 0) kit.lampPost(group, p.x + n.x * s * 4.4, p.z + n.z * s * 4.4);
      }
      if (i % 2) kit.tree(group, p.x + n.x * 20, p.z + n.z * 20, { kind: 'spruce', s: 1.6 });
    }
    // A sign by the road with the place's name and an arrow: reading on the way.
    const sp = curve.getPointAt(.8), st = curve.getTangentAt(.8), sn = new T.Vector3(st.z, 0, -st.x);
    if (ROAD_PLACE.dest) kit.sign(`${ROAD_PLACE.dest} →`, sp.x - sn.x * 5.5, sp.z - sn.z * 5.5, { rot: Math.atan2(-st.x, -st.z) + Math.PI, w: 4.6, h: 1.2, post: 1.7, bg: '#2f6f56', fg: '#ffffff', parent: group });
    return { spawn: { x: pts[0].x, z: pts[0].z }, bounds: { x0: -200, x1: 200, z0: -200, z1: 200 }, curve, len };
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
  ROAD_PLACE.dest = place.name;
  document.getElementById('placeName').textContent = '🚗 ' + place.name;
  const info = engine.load(ROAD_PLACE);
  const { curve, len } = info;
  engine.sofia.group.visible = false;
  vehicle.setVisible(true);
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
    engine.setCamera((camera, dt, time) => {
      const t = (performance.now() - t0) / 1000, k = clamp(t / DUR), e2 = k < .15 ? (k / .15) ** 2 * .075 : k > .85 ? 1 - ((1 - k) / .15) ** 2 * .075 : .075 + (k - .15) / .7 * .85;
      const ns = clamp(e2) * len; v = (ns - s) / Math.max(dt, 1e-3); s = ns;
      const u = clamp(s / len, 0, .999), p = curve.getPointAt(u), tg = curve.getTangentAt(u);
      vehicle.update(dt, time, p, tg, v);
      ghost.pos.copy(p);
      const want = new T.Vector3(p.x - tg.x * 11 + tg.z * 3, 6.5, p.z - tg.z * 11 - tg.x * 3);
      camPos.lerp(want, Math.min(1, dt * 3)); camera.position.copy(camPos);
      look.set(p.x + tg.x * 6, 1.2, p.z + tg.z * 6); camera.lookAt(look);
      if (k >= 1) { engine.setCamera(null); engine.setLeader(null); resolve(); }
    });
  });
}
