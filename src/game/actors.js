// The characters: Sofia and her friends, made from the car game's models (girl.js, boy.js, duck-runner.js, cat-model.js, rides.js).
// Models face −z with their feet at y = 0. The rides are car-sized, so as pets they are scaled down, and their legs are told the speed
// at their own scale so they step at the right pace. Everyone can hop, spin, dance, sit, wave, laugh, bow and sleep (act()).
import { clamp, lerp, turnToward } from './util.js';

// hip: the height of the hips in the model's own units (where a person bends to sit); mouth: where a bite goes (model units, from girl.js and boy.js).
const DEFS = {
  sofia: { make: T => createGirlModel(T), scale: 1.6, h: 1.8, kind: 'person', hip: .42, mouth: [0, .867, -.13] },
  ludvig: { make: T => createBoyModel(T), scale: 1.6, h: 1.95, kind: 'person', hip: .46, mouth: [0, .94, -.13] },
  // William and Vilde are five, as tall as Sofia (kids.js).
  william: { make: T => createWilliamModel(T), scale: 1.47, h: 1.8, kind: 'person', hip: .46, mouth: [0, .94, -.13] },
  vilde: { make: T => createVildeModel(T), scale: 1.6, h: 1.8, kind: 'person', hip: .42, mouth: [0, .867, -.13] },
  kylling: { make: T => createDucklingModel(T), scale: 1.75, h: 1, kind: 'bird' },
  anda: { make: T => createDuckRunnerModel(T), scale: 1.25, h: 1.25, kind: 'bird' },
  gris: { make: T => createPig(T), scale: .29, h: .85, kind: 'ride', colour: PIG_SKIN },
  pusen: { make: T => createCat(T, { locks: .45 }), scale: .24, h: 1, kind: 'ride', colour: CAT_TABBY },
  fido: { make: T => createDog(T), scale: .29, h: .95, kind: 'ride', colour: '#b9824a' },
  stjerne: { make: T => createUnicorn(T), scale: .48, h: 2.1, kind: 'ride', colour: '#f4efff' },
};

// Persons (Ludvig, William, Vilde) eat from a plate at the table and go home to sleep; the pets eat from a bowl and stay over.
export const isPerson = id => DEFS[id]?.kind === 'person' && id !== 'sofia';

// The boombox's beat (boombox.js): while it plays, everyone does the squish bounce, in time. On the beat they are squashed flat and wide
// (almost half as high, half as wide again), then they spring back like jelly: long and thin in the hop (a quarter taller), a little short,
// a little tall, dying away before the next beat. Width goes the other way to height, a little more than keeping the volume would. A sway from side to side every two beats, and persons pump their arms.
// amp: how much (the car takes a little less). main.js sets GROOVE every frame.
export const GROOVE = { on: false, beat: 0 };
export function grooveSquish(beat, amp = 1) {
  const f = beat - Math.floor(beat), spring = Math.exp(-f * 5.5) * Math.cos(f * Math.PI * 4.4);
  // Squashed deep and wide on the beat; stretched long and thin as it springs up (the stretch is pushed harder, since the spring has
  // already died down a little by then). Width goes further than keeping the volume, so both ends read clearly.
  const y = 1 - amp * spring * (spring > 0 ? .46 : 1);
  return { y, w: Math.pow(y, -.72), hop: Math.sin(Math.PI * f), sway: Math.sin(beat * Math.PI) };
}

// The same for any model that is not an actor (the tractor on the farm, the models in the garage, the toy car): base is its own scale.
export function grooveModel(obj, base = 1, amp = .6, hop = .2) {
  if (!obj) return;
  if (GROOVE.on) { const g = grooveSquish(GROOVE.beat, amp); obj.scale.set(base * g.w, base * g.y, base * g.w); obj.userData.grooveY ??= obj.position.y; obj.position.y = obj.userData.grooveY + g.hop * hop; }
  else if (obj.userData.grooveY != null) { obj.scale.setScalar(base); obj.position.y = obj.userData.grooveY; obj.userData.grooveY = null; }
}

// The floors of the place one is in that are higher or lower than the ground (engine.js: ctx.floor), such as the veranda at home and the path that goes down
// beside it: [x0, z0, x1, z1, y]. Who walks there, stands at y.
export const FLOORS = [];
export const floorAt = (x, z) => { let y = -9; for (const f of FLOORS) if (f[4] > y && x > f[0] && x < f[2] && z > f[1] && z < f[3]) y = f[4]; return y < -8 ? 0 : y; };

export class Actor {
  constructor(T, id, opts = {}) {
    const def = DEFS[id] || DEFS.sofia;
    this.T = T; this.id = id; this.def = def; this.h = def.h * (opts.size || 1);
    this.group = new T.Group(); this.group.name = id;
    this.model = def.make(T);
    this.inner = new T.Group(); this.group.add(this.inner); this.inner.add(this.model.group);
    this.model.group.scale.setScalar(def.scale * (opts.size || 1));
    this.model.group.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
    this.pos = this.group.position; this.heading = 0; this.speed = 0; this.wave = 0; this.waveT = 0;
    // The rides take their colour as a THREE.Color (the car's paint colour in the car game).
    this.colour = new T.Color(opts.colour || def.colour || '#ffffff');
    this.action = null; this.actT = 0; this.actDur = 0; this.queue = [];
    this.lookAt = null; this.lift = 0;
  }
  face(x, z, k = 1) { const want = Math.atan2(-(x - this.pos.x), -(z - this.pos.z)); this.heading = turnToward(this.heading, want, k); }
  // act('hop' | 'spin' | 'dance' | 'sit' | 'wave' | 'laugh' | 'bow' | 'sleep' | 'run' | 'clap' | 'shake' | 'fall' | 'reach' | 'sniff', seconds)
  act(name, dur) { const d = dur ?? { hop: .9, spin: 1, dance: 2.4, sit: 2.2, wave: 1.8, laugh: 1.8, bow: 1.4, sleep: 2.6, run: 2, clap: 1.8, shake: .8, fall: 1.6, nod: .8, reach: .5, sniff: 1.2 }[name] ?? 1.5; this.action = name; this.actT = 0; this.actDur = d; return d; }
  // Sitting on a chair or a bench whose seat is at height y (world). Persons bend at the hips with their legs forward; animals sit on the seat.
  sit(y = .55) { this.seat = y; this.speed = 0; }
  stand() { this.seat = null; this.arm = null; }
  // The right arm held out towards a point in the model's own frame (to the dish, to the mouth): arm = { to: [x, y, z], k: 0..1 }.
  get mouth() { return this.def.mouth; }
  get busy() { return !!this.action; }
  update(dt, time) {
    const T = this.T, inner = this.inner;
    let speed = this.speed, wave = this.wave;
    inner.position.set(0, 0, 0); inner.rotation.set(0, 0, 0); inner.scale.set(1, 1, 1);
    if (this.action) {
      this.actT += dt; const k = clamp(this.actT / this.actDur), a = this.action;
      // a hop: crouch, stretch up in the air, squash on landing
      if (a === 'hop') { const j = clamp((k - .15) / .7), q = k < .15 ? Math.sin(k / .15 * Math.PI) * .16 : k > .85 ? Math.sin((k - .85) / .15 * Math.PI) * .13 : -Math.sin(j * Math.PI) * .07; inner.position.y = Math.sin(j * Math.PI) * .7; inner.scale.set(1 + q * .5, 1 - q, 1 + q * .5); }
      else if (a === 'spin') inner.rotation.y = smoothK(k) * Math.PI * 2;
      else if (a === 'dance') { inner.rotation.y = Math.sin(time * 9) * .5; inner.position.y = Math.abs(Math.sin(time * 9)) * .18; wave = .5 + .5 * Math.sin(time * 6); }
      else if (a === 'sit') { const s = Math.min(1, k * 5, (1 - k) * 5); inner.scale.y = 1 - .32 * s; inner.position.y = 0; }
      else if (a === 'wave') wave = Math.min(1, k * 6, (1 - k) * 6);
      else if (a === 'laugh') { inner.position.y = Math.abs(Math.sin(time * 14)) * .08; inner.rotation.x = -.12 * Math.sin(k * Math.PI); this.model.setLaugh?.(true); }
      else if (a === 'clap') { wave = Math.abs(Math.sin(time * 10)); inner.position.y = Math.abs(Math.sin(time * 10)) * .04; }
      else if (a === 'bow') inner.rotation.x = -Math.sin(k * Math.PI) * .55;
      else if (a === 'sniff') inner.rotation.x = -Math.sin(k * Math.PI) * .4;
      else if (a === 'nod') inner.rotation.x = -Math.sin(k * Math.PI * 2) * .18;
      else if (a === 'shake') inner.rotation.y = Math.sin(k * Math.PI * 4) * .45;
      else if (a === 'run') speed = 4;
      else if (a === 'sleep') { const s = Math.min(1, this.actT * 1.5, (this.actDur - this.actT) * 1.5); inner.rotation.z = s * 1.2; inner.position.y = s * .15; this.model.setAsleep?.(s > .5); }
      else if (a === 'fall') { const s = Math.min(1, k * 5, (1 - k) * 3); inner.rotation.y = k * Math.PI * 3 * (1 - k); inner.rotation.x = -s * 1.1; inner.position.y = s * .1; }
      if (k >= 1) { if (a === 'laugh') this.model.setLaugh?.(false); if (a === 'sleep') this.model.setAsleep?.(false); this.action = null; }
    }
    // Lying in bed, on her back, head to the headboard (with heading π): eyes closed, a slow breath.
    if (this.pose === 'lie') { inner.rotation.set(Math.PI / 2, 0, 0); inner.position.set(0, .22 + Math.sin(time * 1.6) * .008, 0); speed = 0; wave = 0; }
    if (this.waveT > 0) { this.waveT -= dt; wave = Math.max(wave, Math.min(1, this.waveT * 3)); }
    if (GROOVE.on && this.pose !== 'lie') {
      const g = grooveSquish(GROOVE.beat, speed > .5 ? .6 : 1);
      inner.scale.y *= g.y; inner.scale.x *= g.w; inner.scale.z *= g.w; inner.rotation.z += g.sway * .07;
      if (this.seat == null) inner.position.y += g.hop * (this.def.kind === 'person' ? .24 : .16) * (speed > .5 ? .5 : 1);
    }
    if (this.seat != null) { speed = 0; inner.position.y += this.def.kind === 'person' ? this.seat + .05 - this.def.hip * this.def.scale : this.def.h > 1.6 ? 0 : this.seat; }
    if (FLOORS.length || this.lift) { const y = floorAt(this.pos.x, this.pos.z); this.lift = Math.abs(y - this.lift) < .004 ? y : lerp(this.lift, y, 1 - Math.exp(-dt * 13)); inner.position.y += this.lift; }
    this.group.rotation.y = this.heading;
    const s = this.def.scale;
    if (this.def.kind === 'ride') this.model.update(dt, speed / s, time, this.colour);
    else this.model.update(dt, speed / s, time, wave);
    // (batch.js: after the first update everything has its colour and its place, and the parts that never move by themselves become one)
    if (this.weld) this.weld.step(); else this.weld = weld(T, this.model.group, { mix: () => true });
    // Poses on top of the model's own walk: legs forward on a chair, arms reaching out, a hand on its way to the mouth.
    const M = this.model;
    if (M.legs && M.arms && this.def.kind === 'person') {
      if (this.seat != null) { for (const l of M.legs) { l.rotation.x = 1.35; l.rotation.z = 0; } if (!wave) for (const a of M.arms) a.rotation.x = .45; }
      if (GROOVE.on && !wave && !this.action && this.speed < .5 && this.pose !== 'lie') { const g = grooveSquish(GROOVE.beat); M.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (.5 + g.hop * .7); a.rotation.x = -.3; }); }
      if (this.action === 'reach') { const e = Math.sin(clamp(this.actT / this.actDur) * Math.PI); for (const a of M.arms) { a.rotation.x = lerp(a.rotation.x, 1.25, e); a.rotation.z *= 1 - e; } }
      // Hands held out at a height of her own (playing the piano: hands, one angle for each arm), over the other poses.
      if (this.hands) M.arms.forEach((a, i) => { a.rotation.x = this.hands[i]; a.rotation.z = (i ? -1 : 1) * .12; });
      if (this.arm) { const a = M.arms[1], [x, y, z] = this.arm.to, k = clamp(this.arm.k), sx = a.position.x, sy = a.position.y, sz = a.position.z;
        const dx = lerp(0, x - sx, k), dy = lerp(-1, y - sy, k), dz = lerp(-.45, z - sz, k); aimArm(a, dx, dy, dz); }
    }
  }
}
const smoothK = k => k * k * (3 - 2 * k);

// A little germ that follows Sofia about after she forgot to brush her teeth (the streak is lost): green, round, with a cheeky grin.
// It goes away when she brushes again.
export function createGerm(T) {
  const g = new T.Group(), body = new T.Group(); g.add(body);
  const green = new T.MeshStandardMaterial({ color: '#7bd148', roughness: .6, flatShading: true }), dark = new T.MeshBasicMaterial({ color: '#1d2a14' }), white = new T.MeshBasicMaterial({ color: '#ffffff' });
  const core = new T.Mesh(new T.IcosahedronGeometry(.26, 1), green); body.add(core);
  for (let i = 0; i < 9; i++) { const b = new T.Mesh(new T.SphereGeometry(.07, 8, 6), green); const a = i / 9 * Math.PI * 2, e = (i % 3 - 1) * .7; b.position.set(Math.cos(a) * .26 * Math.cos(e), Math.sin(e) * .26, Math.sin(a) * .26 * Math.cos(e)); body.add(b); }
  for (const s of [-1, 1]) { const w = new T.Mesh(new T.SphereGeometry(.07, 10, 8), white); w.position.set(s * .09, .06, .22); body.add(w); const p = new T.Mesh(new T.SphereGeometry(.035, 8, 6), dark); p.position.set(s * .09, .06, .285); body.add(p); }
  const grin = new T.Mesh(new T.TorusGeometry(.08, .018, 6, 12, Math.PI), dark); grin.rotation.z = Math.PI; grin.position.set(0, -.06, .24); body.add(grin);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { group: g, update(dt, time) { body.position.y = Math.sin(time * 3) * .1; body.rotation.y = Math.sin(time * 1.3) * .5; body.rotation.z = Math.sin(time * 2.1) * .2; } };
}

// The followers: friends walk in Sofia's footsteps, as in the car game where Ludvig and the duckling run after the car. As many as she
// likes: up to three walk one behind the other; more than that walk two and two, the unicorn last, and keep out of each other's way.
// open(x, z, r): is there room to stand here (no furniture, no wall)?
export function createParty(T, scene, { open = () => true } = {}) {
  const trail = [], last = { x: 0, z: 0 }; let members = [], held = false, pace = 0;
  const big = m => m.h > 1.6 && m.def.kind !== 'person'; // the unicorn
  function record(p) { const last = trail[0]; if (!last || Math.hypot(p.x - last.x, p.z - last.z) > .12) { trail.unshift({ x: p.x, z: p.z }); if (trail.length > 400) trail.pop(); } }
  // The point so far back along her footsteps; null when she has not walked that far yet.
  // (Between two footprints when need be: after a car they lie far apart, and friends side by side would end up on the same one.)
  function pointBehind(dist) {
    let acc = 0;
    for (let i = 1; i < trail.length; i++) { const a = trail[i - 1], b = trail[i], l = Math.hypot(b.x - a.x, b.z - a.z); if (acc + l >= dist && l > 0) { const k = (dist - acc) / l; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; } acc += l; }
    return null;
  }
  // Who walks where: [friend, how far behind, how far to the side]. car: they run in two rows, one on each side of it, so they all show.
  function places(list, car) {
    if (car) { const long = [0, 0]; return [...list].sort((a, b) => big(b) - big(a)).map(m => { const c = long[0] <= long[1] ? 0 : 1, at = long[c]; long[c] += big(m) ? 1.7 : 1.1; return [m, at, (c ? 1 : -1) * (big(m) ? 2.3 : 1.9)]; }); }
    if (list.length <= 3) return list.map((m, i) => [m, 1.25 + i * 1.1, 0]);
    const small = list.filter(m => !big(m)), side = .52;
    const out = small.map((m, i) => [m, 1.25 + (i >> 1) * 1.15 + (i % 2) * .4, i === small.length - 1 && !(i % 2) ? 0 : i % 2 ? side : -side]);
    let back = out.length ? out[out.length - 1][1] : 0; for (const m of list) if (big(m)) out.push([m, back += 1.6, 0]);
    return out;
  }
  // Free spots to stand round a point, the nearest first, at the sides and behind before in front; each with a clear way from the point.
  // Never between her and the camera (it looks from +z), and the unicorn is placed last, well to the side: Sofia must show.
  function spots(p, heading, list) {
    const taken = [], cand = [];
    for (let ring = 0; ring < 6; ring++) { const r = 1.1 + ring * .9, n = Math.floor(r * 6.6); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 - Math.PI; cand.push([ring * 10 + Math.abs(Math.abs(a) - 1.95), p.x - Math.sin(heading + a) * r, p.z - Math.cos(heading + a) * r]); } }
    cand.sort((a, b) => a[0] - b[0]);
    const at = new Map(), hides = (m, x, z) => z > p.z + .2 && Math.abs(x - p.x) < (big(m) ? 2.1 : .8);
    for (const m of [...list].sort((a, b) => big(a) - big(b))) {
      const need = big(m) ? 1.35 : .85, c = cand.find(([, x, z]) => !hides(m, x, z) && open(x, z, big(m) ? .5 : .3) && [.3, .55, .8].every(k => open(p.x + (x - p.x) * k, p.z + (z - p.z) * k, .1)) && taken.every(t => Math.hypot(t.x - x, t.z - z) > Math.max(need, t.need)));
      const spot = c ? { x: c[1], z: c[2], need } : { x: p.x + Math.random() * .6 - .3, z: p.z - .5, need: 0 }; taken.push(spot); at.set(m, spot);
    }
    return list.map(m => at.get(m));
  }
  // Nobody stands inside anybody (only when there are many: three in a row never meet).
  function apart(list, sofia, dt) {
    const k = Math.min(1, dt * 10), push = (m, x, z) => { if (open(m.pos.x + x, m.pos.z + z, .25)) { m.pos.x += x; m.pos.z += z; } };
    list.forEach((a, i) => {
      const sx = a.pos.x - sofia.pos.x, sz = a.pos.z - sofia.pos.z, s = Math.hypot(sx, sz), room = big(a) ? 1.1 : .7; if (s < room && s > .001) push(a, sx / s * (room - s) * k, sz / s * (room - s) * k);
      for (let j = i + 1; j < list.length; j++) { const b = list[j], dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz), min = big(a) || big(b) ? 1 : .66; if (d >= min) continue; const f = (min - d) * .5 * k, x = d > .001 ? dx / d : Math.cos(i), z = d > .001 ? dz / d : Math.sin(i); push(a, -x * f, -z * f); push(b, x * f, z * f); }
    });
  }
  return {
    get members() { return members; },
    set(list) { members = list; },
    // Held: the friends stay where they are put (on their chairs at the table, asleep on the floor), only breathing and moving their arms.
    hold(on) { held = !!on; if (!on) trail.length = 0; },
    get held() { return held; },
    // Gathered round her at a new place. behind: beside and behind her instead, from so far back (after the car).
    reset(p, heading = 0, { behind = 0 } = {}) {
      trail.length = 0; pace = 0; last.x = p.x; last.z = p.z; const sin = Math.sin(heading), cos = Math.cos(heading), put = (m, x, z) => { m.pos.set(x, 0, z); m.heading = heading; m.speed = 0; m.going = false; };
      if (behind) { for (let i = 0; i < 140; i++) trail.push({ x: p.x + sin * i * .12, z: p.z + cos * i * .12 }); for (const [m, gap, side] of places(members, true)) put(m, p.x + sin * (behind + gap) + cos * side, p.z + cos * (behind + gap) - sin * side); return; }
      trail.push({ x: p.x, z: p.z }); spots(p, heading, members).forEach((at, i) => put(members[i], at.x, at.z));
    },
    // opts.lead: they run after a car: the first pair so far behind the middle of it; opts.maxSpeed: how fast they may run (after the car: fast).
    update(dt, time, sofia, still, { lead = 0, maxSpeed = 5.5 } = {}) {
      if (held) { for (const m of members) { m.speed = 0; m.update(dt, time); } return; }
      record(sofia.pos);
      // After the car they run so fast that they would trail behind their places; they aim as much further ahead.
      if (dt > 0) pace = lerp(pace, Math.min(maxSpeed, Math.hypot(sofia.pos.x - last.x, sofia.pos.z - last.z) / dt), Math.min(1, dt * 5)); last.x = sofia.pos.x; last.z = sofia.pos.z;
      for (const m of members) if (m.free) m.update(dt, time); // off playing in the room (play.js)
      const walking = members.filter(m => !m.free), many = walking.length > 3 && !lead;
      places(walking, lead > 0).forEach(([m, back, side], i) => {
        const gap = lead ? Math.max(.1, lead + back - pace / 12) : back, dS = Math.hypot(sofia.pos.x - m.pos.x, sofia.pos.z - m.pos.z), p = pointBehind(gap); let q = p;
        // She has only just come: they stay where they stand until she has walked a bit, and the first set off first. One who is far away
        // (come in by the door just now) comes over.
        if (!p) q = dS > 2.6 + i * .3 ? trail[trail.length - 1] : m.pos;
        else if (side) { const a = pointBehind(gap + .7) || trail[trail.length - 1], dx = p.x - a.x, dz = p.z - a.z, l = Math.hypot(dx, dz) || 1; for (const k of [1, .5]) { const x = p.x - dz / l * side * k, z = p.z + dx / l * side * k; if (lead || open(x, z, .28)) { q = { x, z }; break; } } }
        const dx = q.x - m.pos.x, dz = q.z - m.pos.z, d = Math.hypot(dx, dz);
        let sp = 0;
        if (lead && d > 9) { m.pos.x = q.x - dx / d * 4; m.pos.z = q.z - dz / d * 4; } // after the car: never fall far behind
        if (d > (many && !m.going ? .5 : .15) && dS > .9) { m.going = true; sp = Math.min(maxSpeed, d * (lead ? 12 : 3.2)); m.pos.x += dx / d * Math.min(d, sp * dt); m.pos.z += dz / d * Math.min(d, sp * dt); m.face(q.x, q.z, Math.min(1, dt * 10)); }
        else { m.going = false; if (still) m.face(sofia.pos.x, sofia.pos.z, Math.min(1, dt * 3)); }
        m.speed = lerp(m.speed, sp, Math.min(1, dt * 8));
        m.update(dt, time);
      });
      if (many) apart(walking, sofia, dt);
    },
  };
}
