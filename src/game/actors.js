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
  pusen: { make: T => createCat(T), scale: .24, h: 1, kind: 'ride', colour: '#e07b39' },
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
    this.lookAt = null;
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
      else if (a === 'sleep') { const s = Math.min(1, k * 4, (1 - k) * 4); inner.rotation.z = s * 1.2; inner.position.y = s * .15; this.model.setAsleep?.(s > .5); }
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

// The followers: friends walk in Sofia's footsteps, each a little further behind, as in the car game where Ludvig and the duckling run after the car.
export function createParty(T, scene) {
  const trail = []; let members = [], held = false;
  function record(p) { const last = trail[0]; if (!last || Math.hypot(p.x - last.x, p.z - last.z) > .12) { trail.unshift({ x: p.x, z: p.z }); if (trail.length > 400) trail.pop(); } }
  function pointBehind(dist) { let acc = 0; for (let i = 1; i < trail.length; i++) { acc += Math.hypot(trail[i].x - trail[i - 1].x, trail[i].z - trail[i - 1].z); if (acc >= dist) return trail[i]; } return trail[trail.length - 1]; }
  return {
    get members() { return members; },
    set(list) { members = list; },
    // Held: the friends stay where they are put (on their chairs at the table), only breathing and moving their arms.
    hold(on) { held = !!on; if (!on) { trail.length = 0; } },
    get held() { return held; },
    reset(p, heading = 0) { trail.length = 0; for (let i = 0; i < 60; i++) trail.push({ x: p.x + Math.sin(heading) * i * .12, z: p.z + Math.cos(heading) * i * .12 }); members.forEach((m, i) => { const side = (i % 2 ? 1 : -1) * (1 + Math.floor(i / 2) * .9); m.pos.set(p.x + Math.cos(heading) * side + Math.sin(heading) * .5, 0, p.z - Math.sin(heading) * side + Math.cos(heading) * .5); m.heading = heading; }); },
    // opts.lead: extra room behind the leader (the car is long); opts.maxSpeed: how fast they may run (after the car: fast).
    update(dt, time, sofia, still, { lead = 0, maxSpeed = 5.5 } = {}) {
      if (held) { for (const m of members) { m.speed = 0; m.update(dt, time); } return; }
      if (!trail.length) this.reset(sofia.pos, sofia.heading || 0);
      record(sofia.pos);
      members.forEach((m, i) => {
        if (m.free) { m.update(dt, time); return; } // off playing in the room (play.js)
        const gap = lead + 1.25 + i * 1.1, q = pointBehind(gap);
        const dx = q.x - m.pos.x, dz = q.z - m.pos.z, d = Math.hypot(dx, dz);
        const dS = Math.hypot(sofia.pos.x - m.pos.x, sofia.pos.z - m.pos.z);
        let sp = 0;
        if (lead && d > 9) { m.pos.x = q.x + dx / d * 6; m.pos.z = q.z + dz / d * 6; } // after the car: never fall far behind
        if (d > .15 && dS > .9 + lead) { sp = Math.min(maxSpeed, d * 3.2 + (lead ? d * 4 : 0)); m.pos.x += dx / d * Math.min(d, sp * dt); m.pos.z += dz / d * Math.min(d, sp * dt); m.face(q.x, q.z, Math.min(1, dt * 10)); }
        else if (still) m.face(sofia.pos.x, sofia.pos.z, Math.min(1, dt * 3));
        m.speed = lerp(m.speed, sp, Math.min(1, dt * 8));
        m.update(dt, time);
      });
    },
  };
}
