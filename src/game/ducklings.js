// The ducklings of Lianvannet (22 December 2026). Driving there as the duck with the little duck along, a KVAKK button comes up, and a whole flock
// of ducklings comes flying in from every side, over and round Sofia, as friendly as can be. They follow her, and the car, all the way home;
// there they climb together into a car made of ducklings. Drive that one to Lianvannet, and a great rubber duck comes up out of the water.
//
// Here are the flock (createFlock) and the two rides (createDucklingCar, createRubberDuck), built as the other rides are: car-sized, facing −z,
// the ground at y = 0, update(dt, speed, time, colour). The ducklings are the little yellow one of duck-runner.js, drawn many at a time: every
// body in one mesh, every head in another and so on (crowd), so fifty of them cost less to draw than one car.
import { santaSeason } from '../models/santa-hat.js';
import { clamp, lerp, smooth } from './util.js';

const YELLOW = '#ffd63f';
// Small shapes baked into one, each with its colour: [geometry, colour, position, scale, rotation].
function bakeParts(T, parts) {
  const pos = [], nor = [], col = [], o = new T.Object3D(), v = new T.Vector3(), nm = new T.Matrix3(), c = new T.Color();
  for (const [g0, colour, at, size, rot = [0, 0, 0]] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, N = g.attributes.normal; o.position.set(...at); o.scale.set(...size); o.rotation.set(...rot); o.updateMatrix(); nm.getNormalMatrix(o.matrix); c.set(colour);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrix); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return g;
}
let shapes = null;
function ducklingShapes(T) {
  if (shapes) return shapes;
  const ball = new T.SphereGeometry(1, 14, 10), small = new T.SphereGeometry(1, 8, 6), box = new T.BoxGeometry(1, 1, 1), w = '#ffffff', beak = '#f08a24', ink = '#1c1f21';
  return shapes = {
    // The fluff (body and head) is white here and takes the colour of its material, so a car of ducklings can be painted.
    body: bakeParts(T, [[ball, w, [0, .22, .02], [.15, .13, .19]], [small, w, [0, .28, .2], [.05, .05, .06]], [ball, w, [0, .28, -.1], [.115, .11, .11]]]),
    head: bakeParts(T, [[ball, w, [0, .1, 0], [.105, .1, .105]], [small, w, [0, .2, .01], [.02, .03, .02]]]),
    face: bakeParts(T, [[small, beak, [0, .07, -.115], [.05, .02, .064]], ...[-1, 1].flatMap(s => [[small, ink, [s * .062, .13, -.07], [.021, .025, .021]], [small, w, [s * .066, .14, -.085], [.008, .008, .008]]])]),
    wing: bakeParts(T, [[small, '#f2c230', [0, 0, 0], [.028, .035, .1]]]),
    foot: bakeParts(T, [[box, beak, [0, -.06, 0], [.022, .13, .022]], [box, beak, [0, -.125, -.035], [.05, .012, .075]]]),
    hat: bakeParts(T, [[new T.ConeGeometry(1, 1, 12), '#dc2b33', [0, .085, 0], [.075, .17, .075], [0, 0, -.25]], [new T.TorusGeometry(1, .3, 6, 14), '#fbf8f1', [0, 0, 0], [.076, .076, .076], [Math.PI / 2, 0, 0]], [small, '#fbf8f1', [.03, .17, 0], [.03, .03, .03]]]),
  };
}
// n ducklings drawn together. set(i, matrix, pose) puts one down: pose { yaw and pitch of the head, flap 0..1 (how far the wings are out), beat (-1..1,
// where they are in the beat), step (the swing of the feet) }. hats: every how many wears a Santa hat in December.
export function crowd(T, n, { fluff = null, hats = 1 } = {}) {
  const G = ducklingShapes(T), group = new T.Group(), M = new T.Matrix4(), A = new T.Matrix4(), B = new T.Matrix4(), e = new T.Euler(), none = new T.Matrix4().makeScale(0, 0, 0);
  const paint = fluff || new T.MeshStandardMaterial({ color: YELLOW, roughness: .8, emissive: '#40320a' }), own = new T.MeshStandardMaterial({ vertexColors: true, roughness: .7 });
  const make = (g, m, k, shade = false) => { const o = new T.InstancedMesh(g, m, n * k); o.castShadow = shade; o.frustumCulled = false; o.instanceMatrix.setUsage(T.DynamicDrawUsage); group.add(o); return o; };
  const body = make(G.body, paint, 1, true), head = make(G.head, paint, 1, true), face = make(G.face, own, 1), wing = make(G.wing, own, 2), foot = make(G.foot, own, 2), hat = make(G.hat, own, 1), all = [body, head, face, wing, foot, hat];
  const hide = i => { body.setMatrixAt(i, none); head.setMatrixAt(i, none); face.setMatrixAt(i, none); hat.setMatrixAt(i, none); for (const k of [0, 1]) { wing.setMatrixAt(i * 2 + k, none); foot.setMatrixAt(i * 2 + k, none); } };
  for (let i = 0; i < n; i++) hide(i);
  return {
    group, n, paint, hide,
    set(i, at, { yaw = 0, pitch = 0, flap = 0, beat = 0, step = 0 } = {}) {
      body.setMatrixAt(i, at); A.makeRotationFromEuler(e.set(pitch, yaw, 0)).setPosition(0, .31, -.15); M.multiplyMatrices(at, A); head.setMatrixAt(i, M); face.setMatrixAt(i, M);
      if (i % hats === 0) { A.makeTranslation(0, .185, .01); hat.setMatrixAt(i, B.multiplyMatrices(M, A)); }
      for (const k of [0, 1]) {
        const s = k ? 1 : -1; A.makeRotationZ(s * flap * (.35 + .75 * beat)).setPosition(s * .13, .27, -.02); M.multiplyMatrices(at, A); A.makeScale(1 + flap * 3.4, 1, 1 + flap * .2).setPosition(s * (.02 + flap * .1), -.02 * (1 - flap), .05); wing.setMatrixAt(i * 2 + k, B.multiplyMatrices(M, A));
        A.makeRotationX(s * step).setPosition(s * .06, .13, .02); foot.setMatrixAt(i * 2 + k, B.multiplyMatrices(at, A));
      }
    },
    done() { hat.visible = santaSeason(); for (const o of all) o.instanceMatrix.needsUpdate = true; },
  };
}

// ---------- the car made of ducklings ----------
// Where each sits: [x, y, z, which way it looks (0 is ahead)]. The ones on the outside look out, the ones behind look back.
const SIZE = 1.45;
const across = (list, y, z, turn = 0, out = .3) => list.map(x => [x, y, z, turn ? Math.PI + x * out : -x * out]), FOUR = [-.69, -.23, .23, .69], THREE = [-.46, 0, .46];
const SEATS = [
  ...across(FOUR, .66, -1.4), ...across(FOUR, .6, -1.93), ...across(THREE, .2, -2.26), // the bonnet, and the grille under it
  ...across(FOUR, .68, 1.42), ...across(FOUR, .62, 1.96, 1), ...across(THREE, .22, 2.28, 1), // the boot
  ...[-1, 1].flatMap(s => [-.62, 0, .62].map(z => [s * .92, .2, z, -s * (1.5 - z * .25)])), // the doors
  ...[-1, 1].flatMap(s => [[s * .78, .78, -.5, -s * .5], [s * .82, .8, .06, -s * 1.1], [s * .74, .8, .64, -s * 1.9]]), // along the top of the doors
  [-.25, .86, .98, Math.PI + .2], [.25, .86, .98, Math.PI - .2], [0, 1.08, -1.72, 0], // two behind her, and one on the bonnet that shows the way
];
const HUBS = [[-1, -1.44], [1, -1.44], [-1, 1.44], [1, 1.44]];
// The ducklings' places round a car that stands at (x, z) facing h, for the flock to climb into.
export const carSpots = (x, z, h) => SEATS.map(([a, b, c, yaw]) => ({ x: x + a * Math.cos(h) + c * Math.sin(h), y: b, z: z - a * Math.sin(h) + c * Math.cos(h), yaw: yaw + h }));
export function createDucklingCar(T, { logos = {} } = {}) {
  const group = new T.Group(); group.name = 'andeflokk';
  const paint = new T.MeshStandardMaterial({ color: YELLOW, roughness: .8 }), under = new T.MeshStandardMaterial({ color: '#e0b530', roughness: .9 }), orange = new T.MeshStandardMaterial({ color: '#f08a24', roughness: .55 }), cream = new T.MeshStandardMaterial({ color: '#fff3c4', roughness: .7 }), rubber = new T.MeshStandardMaterial({ color: '#d9701a', roughness: .8 });
  const add = (g, m, x, y, z, p = group) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  // The soft hull they sit on: a long rounded cushion, with the seat in the middle.
  const ball = new T.SphereGeometry(1, 24, 16); add(ball, under, 0, .62, 0).scale.set(1, .36, 2.35); const hull = add(new T.CapsuleGeometry(.62, 2.9, 8, 20), under, 0, .6, 0); hull.rotation.x = Math.PI / 2; hull.scale.set(1.35, 1, .58);
  const cushion = add(ball, cream, 0, .86, .12); cushion.scale.set(.52, .2, .56);
  // What makes it a car: a windscreen in an orange frame, big round lamps, and a bumper at each end.
  const frame = add(new T.TorusGeometry(.74, .055, 8, 28, Math.PI), orange, 0, .92, -.92); frame.scale.set(1, .98, 1); frame.rotation.x = -.18;
  const pane = add(new T.CircleGeometry(.72, 28, 0, Math.PI), new T.MeshStandardMaterial({ color: '#cfeeff', roughness: .08, transparent: true, opacity: .28, side: T.DoubleSide, depthWrite: false }), 0, .92, -.92); pane.rotation.x = -.18; pane.castShadow = false;
  const lampGlass = new T.MeshStandardMaterial({ color: '#fffbe6', roughness: .15, emissive: '#fff0b0', emissiveIntensity: .7 }), red = new T.MeshStandardMaterial({ color: '#ff4b3e', roughness: .2, emissive: '#c01810', emissiveIntensity: .5 });
  for (const s of [-1, 1]) {
    for (const [z, r, glass] of [[-2.32, .25, lampGlass], [2.36, .17, red]]) { const d = Math.sign(z), rim = add(new T.CylinderGeometry(r * 1.2, r * 1.05, .2, 22), orange, s * .84, .66, z - d * .04); rim.rotation.x = Math.PI / 2; add(ball, glass, s * .84, .66, z + d * .04).scale.set(r, r, .1); }
    const bar = add(new T.CapsuleGeometry(.09, 1.9, 6, 14), orange, 0, .3, s * 2.62); bar.rotation.z = Math.PI / 2; for (const x of [-.5, .5]) add(new T.BoxGeometry(.1, .1, .95), rubber, x, .36, s * 2.16);
  }
  // The steering wheel, on its column.
  const post = add(new T.CylinderGeometry(.04, .05, .7, 10), rubber, 0, 1.16, -.62); post.rotation.x = .5; const helm = add(new T.TorusGeometry(.2, .045, 8, 22), orange, 0, 1.45, -.47); helm.rotation.x = .5 - Math.PI / 2 + Math.PI; const spoke = add(new T.CylinderGeometry(.028, .028, .4, 8), orange, 0, 1.45, -.47); spoke.rotation.z = Math.PI / 2; add(ball, cream, 0, 1.46, -.46).scale.set(.075, .075, .075);
  // The wheels: orange as their feet, each with a duckling looking out of the hub, that goes round with it.
  const wheels = HUBS.map(([s, z]) => {
    const g = new T.Group(); g.position.set(s * 1.04, .52, z); group.add(g); g.userData.side = s;
    const tyre = add(new T.TorusGeometry(.38, .14, 10, 26), orange, 0, 0, 0, g); tyre.rotation.y = Math.PI / 2; const disc = add(new T.CylinderGeometry(.35, .35, .2, 24), cream, 0, 0, 0, g); disc.rotation.z = Math.PI / 2;
    for (let i = 0; i < 6; i++) { const k = i / 6 * Math.PI * 2, n = add(new T.BoxGeometry(.29, .1, .12), rubber, 0, Math.cos(k) * .49, Math.sin(k) * .49, g); n.rotation.x = k; }
    return { g, r: .52 };
  });
  for (const z of [-1.42, 1.42]) add(new T.CylinderGeometry(.06, .06, 2, 8), rubber, 0, .52, z).rotation.z = Math.PI / 2;
  const ducks = crowd(T, SEATS.length + wheels.length, { fluff: paint, hats: 2 }); group.add(ducks.group);
  const seat = new T.Group(); seat.position.set(0, .98, .16); group.add(seat);
  const kiwi = []; if (logos.kiwi) for (const s of [-1, 1]) { const o = add(new T.PlaneGeometry(1.2, .38), logos.kiwi, s * 1.42, .62, 0); o.rotation.y = s * Math.PI / 2; o.visible = false; kiwi.push(o); }
  const M = new T.Matrix4(), R = new T.Matrix4(), e = new T.Euler(0, 0, 0, 'YXZ'), q = new T.Quaternion(), p = new T.Vector3(), one = new T.Vector3(SIZE, SIZE, SIZE); let call = 0;
  const api = {
    group, paint, wheels, seat, skins: { kiwi }, lift: 0, honk() { call = 1; },
    update(dt, speed = 0, time = 0, colour = null) {
      if (colour) { paint.color.copy(colour); paint.emissive.copy(colour).multiplyScalar(.2); under.color.copy(colour).multiplyScalar(.72); }
      call = Math.max(0, call - dt / 1.1); const run = Math.min(1, speed / 9), up = clamp(api.lift * 1.5); for (const w of wheels) w.g.rotation.x -= speed * dt / w.r;
      SEATS.forEach(([x, y, z, yaw], i) => {
        // Each jogs along in its own time; a honk runs through them from the front to the back; in the air they all beat their wings.
        const own = i * 1.37, wave = call > 0 ? Math.max(0, Math.sin(clamp(((1 - call) * 2.4 - (z + 2.3) * .28) / .7) * Math.PI)) : 0, flap = Math.max(up, wave * .8);
        p.set(x, y + Math.abs(Math.sin(time * (3 + run * 8) + own)) * (.018 + .05 * run) + wave * .3, z); q.setFromEuler(e.set(-wave * .2, yaw + Math.sin(time * 1.3 + own) * .08, Math.sin(time * (3 + run * 8) + own) * (.03 + .06 * run)));
        ducks.set(i, M.compose(p, q, one), { yaw: Math.sin(time * .8 + own * 2) * .45 * (1 - up), pitch: Math.sin(time * 1.7 + own) * .1 + wave * .35, flap, beat: Math.sin(time * 26 + own) });
      });
      wheels.forEach((w, i) => { w.g.updateMatrix(); R.makeRotationY(-w.g.userData.side * Math.PI / 2).setPosition(w.g.userData.side * -.02, 0, 0); M.multiplyMatrices(w.g.matrix, R); R.makeScale(2, 2, 2).setPosition(0, -.82, .27); ducks.set(SEATS.length + i, M.multiply(R), { yaw: 0 }); });
      ducks.done();
    },
  };
  api.update(0, 0, 0); return api;
}

// ---------- the rubber duck ----------
// The bath duck, as big as a car: smooth and shiny, with an orange bill that smiles, sitting in a ring of foam. It rocks as it goes and squeaks.
export function createRubberDuck(T, { logos = {} } = {}) {
  const group = new T.Group(); group.name = 'badeand';
  const paint = new T.MeshStandardMaterial({ color: '#ffd21f', roughness: .2, metalness: 0 }), bill = new T.MeshStandardMaterial({ color: '#ff7f1f', roughness: .22 }), ink = new T.MeshStandardMaterial({ color: '#15181b', roughness: .12 }), white = new T.MeshBasicMaterial({ color: '#ffffff' }), blush = new T.MeshStandardMaterial({ color: '#ff9f6b', roughness: .4 }), foam = new T.MeshStandardMaterial({ color: '#fdfeff', roughness: .35 });
  const ball = new T.SphereGeometry(1, 40, 28), low = new T.SphereGeometry(1, 16, 12), body = new T.Group(); group.add(body);
  const part = (g, m, [x, y, z], [a, b, c], p = body, rot = null) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(a, b, c); if (rot) o.rotation.set(...rot); o.castShadow = true; p.add(o); return o; };
  // The body is one smooth shape: a ball drawn out, flat underneath, with the breast forward and the tail turned up behind.
  const g = new T.SphereGeometry(1, 48, 36), P = g.attributes.position, v = new T.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); const back = clamp(v.z), front = clamp(-v.z), tail = smooth(clamp((v.z - .45) / .55));
    let x = v.x * (1.18 - .3 * tail), y = v.y, z = v.z * 1.75; y = y < 0 ? y * .78 : y * (.86 + front * .1); x *= 1 - back * back * .22; y += tail * tail * .95 * (.35 + .65 * clamp(v.y + .5)); z += tail * .22; P.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals(); part(g, paint, [0, .95, .1], [1, 1, 1]);
  for (const s of [-1, 1]) part(ball, paint, [s * 1.02, 1.12, .35], [.24, .42, .78], body, [-.22, s * .1, s * -.12]); // the wings
  // The head, with the bill (a broad upper part that turns up at the tip, a smaller one below), big glad eyes and red cheeks.
  const head = new T.Group(); head.position.set(0, 1.62, -.82); body.add(head);
  part(ball, paint, [0, .62, 0], [.82, .78, .8], head); part(ball, paint, [0, .02, .1], [.72, .5, .7], head); part(low, paint, [.02, 1.42, .06], [.09, .18, .1], head, [.5, 0, 0]);
  part(ball, bill, [0, .5, -.86], [.42, .12, .42], head, [.16, 0, 0]); part(ball, bill, [0, .38, -.78], [.32, .1, .34], head, [-.12, 0, 0]);
  for (const s of [-1, 1]) { part(ball, ink, [s * .34, .86, -.655], [.13, .18, .075], head, [-.2, s * -.42, 0]); part(low, white, [s * .31, .93, -.735], [.045, .055, .02], head); part(low, blush, [s * .56, .5, -.52], [.13, .09, .06], head, [0, s * -.8, 0]); }
  // The foam it sits in: a ring of bubbles in all sizes.
  const suds = []; for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, r = .2 + ((i * 7) % 5) * .055, o = part(low, foam, [Math.cos(a) * 1.06, r * .7, .12 + Math.sin(a) * 1.72], [r, r, r], group); suds.push(o); }
  const seat = new T.Group(); seat.position.set(0, 1.72, .42); body.add(seat);
  const kiwi = []; if (logos.kiwi) for (const s of [-1, 1]) { const o = new T.Mesh(new T.PlaneGeometry(1.1, .35), logos.kiwi); o.position.set(s * 1.29, 1.12, .35); o.rotation.y = s * Math.PI / 2; o.visible = false; body.add(o); kiwi.push(o); }
  let squeeze = 0;
  const api = {
    group, paint, seat, head, skins: { kiwi }, honk() { squeeze = 1; },
    update(dt, speed = 0, time = 0, colour = null) {
      if (colour) { paint.color.copy(colour); paint.emissive.copy(colour).multiplyScalar(.14); } squeeze = Math.max(0, squeeze - dt / .7);
      const run = Math.min(1, speed / 9), k = Math.sin(clamp((1 - squeeze) * 1.3) * Math.PI) * (squeeze > 0 ? 1 : 0), beat = Math.sin(time * (2 + run * 7)) * (.012 + .03 * run), y = 1 - k * .26 + beat;
      body.scale.set(1 + k * .13 - beat * .5, y, 1 + k * .1 - beat * .5); body.rotation.z = Math.sin(time * (1.6 + run * 3.4)) * (.02 + .05 * run); body.rotation.x = Math.sin(time * (2 + run * 7) + 1) * .02 * (1 + run);
      head.rotation.y = Math.sin(time * .7) * .16 * (1 - run); head.rotation.x = k * .3; suds.forEach((o, i) => { const s = 1 + Math.sin(time * (2 + run * 9) + i * 2.4) * (.05 + .12 * run); o.scale.setScalar((.2 + ((i * 7) % 5) * .055) * s); });
    },
  };
  api.update(0, 0, 0); return api;
}

// ---------- the flock ----------
// come(at): they come flying in from every side, over and round the one who called, twice, and the first of them land and stay. update(dt, time, leader)
// lets them follow: on foot behind Sofia, in the air round the car. gather(spots): each flies to a spot of its own (the car they turn into, or a ring on
// the water, where they swim). leave(): once round her, and away over the trees.
const MEMBERS = 16, ALL = 46;
export function createFlock({ T, scene, blocked = () => false }) {
  let C = null, mode = 'off', clock = 0, last = null, key = null, done = null, spots = null;
  const rnd = (a, b) => a + Math.random() * (b - a), birds = Array.from({ length: ALL }, (_, i) => {
    const s = i % 2 ? 1 : -1;
    return { i, x: 0, y: -5, z: 0, vx: 0, vz: 0, yaw: 0, flap: 0, size: rnd(1.25, 1.6), own: i * 1.7, in: Math.pow(i / ALL, .7) * 1.5, a: [i * 2.4 + rnd(-.3, .3), i * 2.4 + rnd(1.6, 2.6)], miss: rnd(-1.6, 1.6), high: rnd(.7, 2),
      // its place on foot, behind her and to the sides; and in the air, on both sides of the car and behind it
      foot: [((i % 5) - 2) * .8 + rnd(-.2, .2), 1.7 + Math.floor(i / 5) * .85 + rnd(-.2, .2)], air: [s * rnd(2, 3.5), -2.6 + (i >> 1) * .82 + rnd(-.3, .3)], wait: rnd(0, 3), at: null, peck: 0, from: null };
  });
  const M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), p = new T.Vector3(), z3 = new T.Vector3(), spin = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  const place = (b, L, k = 0) => { const lx = lerp(b.foot[0], b.air[0], k), lz = lerp(b.foot[1], b.air[1], k), c = Math.cos(L.h), s = Math.sin(L.h); return [L.x + lx * c + lz * s, L.z - lx * s + lz * c]; };
  function draw(b, time, pose) { p.set(b.x, b.y, b.z); q.setFromEuler(e.set(pose.lean || 0, b.yaw, pose.roll || 0)); C.set(b.i, M.compose(p, q, z3.setScalar(b.size * (pose.k ?? 1))), { yaw: pose.look || 0, pitch: pose.nod || 0, flap: b.flap, beat: Math.sin(time * 24 + b.own * 3), step: pose.step || 0 }); }
  const api = {
    get mode() { return mode; }, get birds() { return birds; }, count: MEMBERS, joy: 0, pond: null, get group() { return C?.group; },
    come(at) { api.show(); mode = 'swarm'; clock = 0; for (const b of birds) { b.y = -5; b.from = null; } api.centre = { x: at.x, z: at.z }; return new Promise(r => { done = r; }); },
    follow() { api.show(); if (mode === 'off') key = null; mode = 'follow'; for (let i = MEMBERS; i < ALL; i++) C.hide(i); },
    gather(list, { from = null, swim = null } = {}) { api.show(); mode = 'gather'; clock = 0; spots = list; api.pond = swim; for (const b of birds) { if (from) { const f = from[b.i]; if (f) { b.x = f.x; b.y = f.y; b.z = f.z; b.yaw = f.yaw; b.size = SIZE; } } else if (b.i >= MEMBERS) { const a = b.own * 2; b.x = list[0].x + Math.cos(a) * 14; b.z = list[0].z + Math.sin(a) * 14; b.y = 3; } b.from = [b.x, b.y, b.z]; } return new Promise(r => { done = r; }); },
    leave() { if (mode === 'off') return Promise.resolve(); mode = 'leave'; clock = 0; for (const b of birds) b.from = [b.x, b.y, b.z]; return new Promise(r => { done = r; }); },
    cheer() { api.joy = 1; },
    show() { if (!C) { C = crowd(T, ALL, { hats: 1 }); C.group.name = 'andunger'; } if (C.group.parent !== scene) scene.add(C.group); C.group.visible = true; },
    off() { mode = 'off'; for (const b of birds) b.wet = false; if (C) { C.group.visible = false; scene.remove(C.group); } },
    // leader: { x, z, h (which way it faces), v (m/s), lift, key (changes when the world does) }
    update(dt, time, L) {
      if (mode === 'off' || !C) return; clock += dt;
      if (mode === 'swarm') {
        const R = 13, D = 1.7, c = api.centre; let busy = false;
        for (const b of birds) {
          const t = clock - b.in, n = t < 0 ? -1 : t < D ? 0 : t < D * 2 ? 1 : 2, k = n === 1 ? (t - D) / D : t / D, own = b.i < MEMBERS;
          if (n < 0 || n === 2 && !own) { if (n < 0) busy = true; C.hide(b.i); continue; }
          if (n < 2) {
            busy = true; const a = b.a[n], dx = Math.cos(a), dz = Math.sin(a), ox = b.x, oz = b.z; b.flap = 1;
            if (n === 1 && own) { const [tx, tz] = place(b, { x: c.x, z: c.z, h: L.h }), u = smooth(k); b.x = lerp(c.x - dx * R, tx, u); b.z = lerp(c.z - dz * R, tz, u); b.y = Math.pow(1 - k, 1.3) * 3.4 + Math.sin(k * Math.PI) * .6; b.flap = clamp((1 - k) * 4); }
            else { b.x = c.x - dx * R + dx * 2 * R * k - dz * b.miss; b.z = c.z - dz * R + dz * 2 * R * k + dx * b.miss; b.y = b.high + Math.pow(Math.abs(k * 2 - 1), 1.6) * 2.4; }
            if (t > dt) b.yaw = Math.atan2(-(b.x - ox), -(b.z - oz));
          }
          draw(b, time, { lean: n < 2 ? .12 : 0, roll: Math.sin(time * 9 + b.own) * .12, look: Math.sin(time * 5 + b.own) * .3 });
        }
        C.done(); last = { x: L.x, z: L.z }; key = L.key; if (!busy) { api.follow(); done?.(); done = null; } return;
      }
      if (mode === 'gather') {
        for (const b of birds) {
          const s = spots[b.i]; if (!s) { C.hide(b.i); continue; } const k = clamp((clock - b.i * .03) / 1.3), u = smooth(k), [x, y, z] = b.from; b.x = lerp(x, s.x, u); b.z = lerp(z, s.z, u); b.y = lerp(y, s.y, u) + Math.sin(k * Math.PI) * 1.7; b.flap = clamp((1 - k) * 5); b.yaw = spin(b.yaw, k > .75 ? s.yaw : Math.atan2(-(s.x - x), -(s.z - z)), Math.min(1, dt * 9)); b.size += ((api.pond ? 1.7 : SIZE) - b.size) * Math.min(1, dt * 3); if (api.pond && k >= 1 && !b.wet) { b.wet = true; api.pond.splash?.(b.x, b.z); }
          draw(b, time, { look: Math.sin(time * 4 + b.own) * .3 * k });
        }
        C.done(); if (clock > 1.3 + spots.length * .03 + .15) { mode = api.pond ? 'swim' : 'still'; clock = 0; done?.(); done = null; } return;
      }
      if (mode === 'still') return;
      if (mode === 'swim') { // round and round on the water, one after the other; they hop when there is something to cheer for
        const { x, z } = api.pond; api.joy = Math.max(0, api.joy - dt / 1.6);
        for (const b of birds) { const s = spots[b.i]; if (!s) { C.hide(b.i); continue; } const a = Math.atan2(s.z - z, s.x - x) + clock * .16 * smooth(clamp(clock / 3)), r = Math.hypot((s.x - x), (s.z - z) / .62), hop = Math.abs(Math.sin(api.joy * 9 + b.own)) * api.joy; b.x = x + Math.cos(a) * r; b.z = z + Math.sin(a) * r * .62; b.y = s.y + Math.sin(time * 2 + b.own) * .03 + hop * .8; b.yaw = spin(b.yaw, Math.atan2(Math.sin(a), -Math.cos(a) * .62), Math.min(1, dt * 3)); b.flap = clamp(hop * 2); draw(b, time, { look: Math.sin(time * 1.1 + b.own) * .4, roll: Math.sin(time * 2.2 + b.own) * .05 }); }
        C.done(); return;
      }
      if (mode === 'leave') {
        for (const b of birds) {
          if (b.i >= MEMBERS) { C.hide(b.i); continue; } const t = clamp((clock - b.i * .05) / 3), u = smooth(clamp(t * 4)), a = b.own * .7 + t * 9, r = 3 + t * t * 26, ox = b.x, oz = b.z; b.x = lerp(b.from[0], L.x + Math.cos(a) * r, u); b.z = lerp(b.from[2], L.z + Math.sin(a) * r, u); b.y = lerp(b.from[1], 1 + (b.i % 4) * .3 + t * t * 16, u); b.flap = Math.min(1, b.flap + dt * 6);
          if (Math.hypot(b.x - ox, b.z - oz) > .001) b.yaw = spin(b.yaw, Math.atan2(-(b.x - ox), -(b.z - oz)), Math.min(1, dt * 12)); draw(b, time, { lean: -.15 });
        }
        C.done(); if (clock > 3 + MEMBERS * .05) { api.off(); done?.(); done = null; } return;
      }
      // Following. A new place, or a leap across this one: they are there already.
      if (L.key !== key || !last || Math.hypot(L.x - last.x, L.z - last.z) > 7) { key = L.key; for (const b of birds) if (b.i < MEMBERS) { const f = L.v > 5 ? 1 : 0; [b.x, b.z] = place(b, L, f); b.y = f; b.yaw = L.h; b.vx = b.vz = 0; b.at = null; } last = { x: L.x, z: L.z }; }
      const mx = L.x - last.x, mz = L.z - last.z, fast = smooth(clamp((L.v - 4) / 5)), idle = L.v < .3; last.x = L.x; last.z = L.z;
      for (let i = 0; i < MEMBERS; i++) {
        const b = birds[i]; let [tx, tz] = place(b, L, fast); b.x += mx * fast; b.z += mz * fast;
        // Standing still, they potter about their places, and peck at the ground.
        if (idle) { if ((b.wait -= dt) < 0) { b.wait = rnd(1.5, 5); b.at = Math.random() < .6 ? [rnd(-1.1, 1.1), rnd(-1.1, 1.1)] : b.at; if (Math.random() < .5) b.peck = 1; } if (b.at) { tx += b.at[0]; tz += b.at[1]; } } else b.at = null;
        b.peck = Math.max(0, b.peck - dt / 1.2); const far = Math.hypot(tx - b.x, tz - b.z), top = 1.7 + L.v * 1.35 + (far > 4 ? 3 : 0), want = far < .15 ? 0 : Math.min(top, far * 3), ease = Math.min(1, dt * 7), wx = far ? (tx - b.x) / far * want : 0, wz = far ? (tz - b.z) / far * want : 0;
        b.vx += (wx - b.vx) * ease; b.vz += (wz - b.vz) * ease; const nx = b.x + b.vx * dt, nz = b.z + b.vz * dt;
        if (fast > .1 || far > 5 || !blocked(nx, nz, .2) || blocked(b.x, b.z, .2)) { b.x = nx; b.z = nz; } else if (!blocked(nx, b.z, .2)) b.x = nx; else if (!blocked(b.x, nz, .2)) b.z = nz;
        const v = Math.hypot(b.vx, b.vz), run = clamp(v / 2.5), hop = far > 5 && fast < .1 ? .5 : 0, high = Math.max(hop, fast * (.75 + (i % 4) * .28 + Math.sin(time * 2.6 + b.own) * .22) + (L.lift || 0) * fast);
        b.y += (high - b.y) * Math.min(1, dt * 6); if (b.y < .01) b.y = 0; b.flap += ((b.y > .12 ? 1 : 0) - b.flap) * Math.min(1, dt * 8);
        b.yaw = fast > .5 ? spin(b.yaw, L.h, Math.min(1, dt * 8)) : v > .25 ? spin(b.yaw, Math.atan2(-b.vx, -b.vz), Math.min(1, dt * 9)) : b.yaw;
        const step = Math.sin(time * 15 + b.own); draw(b, time, { step: step * run * .8 * (1 - clamp(b.y * 4)), roll: step * .14 * run * (1 - b.flap), look: idle ? Math.sin(time * 1.2 + b.own) * .5 : 0, nod: Math.sin(b.peck * Math.PI) * -1.1 });
      }
      C.done();
    },
  };
  return api;
}
