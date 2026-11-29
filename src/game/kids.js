// William and Vilde (29 November 2026): two five-year-olds Sofia can visit. They are made from the car game's boy and girl (boy.js, girl.js),
// with their own colours and hair, so they move, sit, eat and dance exactly as Ludvig and Sofia do.
//  - William: orange hair with a tuft at the front and freckles, a green T-shirt with a white stripe, blue shorts and blue trainers.
//  - Vilde: blond hair in a ponytail (not Sofia's two pigtails) with a yellow bobble, a turquoise top, a coral skirt and red shoes.

// Give every part of a model that has one colour another colour (each colour is one material in boy.js and girl.js, shared by its parts).
function recolour(T, group, map) {
  const want = Object.fromEntries(Object.entries(map).map(([from, to]) => [new T.Color(from).getHexString(), to]));
  const done = new Map();
  group.traverse(o => {
    if (!o.isMesh || !o.material?.color) return;
    const to = want[o.material.color.getHexString()]; if (!to) return;
    if (!done.has(o.material)) { const m = o.material.clone(); m.color.set(to); done.set(o.material, m); }
    o.material = done.get(o.material);
  });
}
const ball = (T, mat, [x, y, z], [sx, sy, sz], parent) => { const o = new T.Mesh(new T.SphereGeometry(1, 14, 10), mat); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; parent.add(o); return o; };

export function createWilliamModel(T) {
  const m = createBoyModel(T); m.group.name = 'William';
  const HAIR = '#e8711f';
  recolour(T, m.group, { '#b98a4e': HAIR, '#2f7fd6': '#3a9d4f', '#f6d34a': '#ffffff', '#2c3e57': '#2f5fb8', '#e8453c': '#2f7fd6', '#f1c3a0': '#f7d3b8' });
  const hair = new T.MeshStandardMaterial({ color: HAIR, roughness: .9 }), freckle = new T.MeshBasicMaterial({ color: '#d2885a' });
  // A tuft of hair standing up at the front, and a fringe.
  const tuft = ball(T, hair, [.02, .13, -.04], [.05, .07, .05], m.head); tuft.rotation.z = -.4;
  ball(T, hair, [-.04, .1, -.08], [.06, .035, .05], m.head);
  // Freckles on both cheeks.
  for (const s of [-1, 1]) for (const [x, y] of [[.06, -.03], [.075, -.045], [.05, -.05]]) ball(T, freckle, [s * x, y, -.118], [.007, .007, .004], m.head);
  return m;
}

export function createVildeModel(T) {
  const m = createGirlModel(T); m.group.name = 'Vilde';
  const HAIR = '#ecc75e';
  recolour(T, m.group, { '#6b4226': HAIR, '#e5528f': '#2fb3b8', '#8e4fd0': '#ff7f6b', '#b98cf0': '#ffc2b5', '#6a3fb0': '#d63a35', '#ff8cc0': '#ffd23a' });
  // A ponytail at the back instead of two pigtails: it swings as she walks.
  for (const p of m.pigtails) p.visible = false;
  const hair = new T.MeshStandardMaterial({ color: HAIR, roughness: .9 }), bobble = new T.MeshStandardMaterial({ color: '#ffd23a', roughness: .6 });
  const tail = new T.Group(); tail.position.set(0, .07, .11); m.head.add(tail);
  ball(T, bobble, [0, 0, 0], [.03, .03, .03], tail); ball(T, hair, [0, -.07, .03], [.045, .1, .045], tail); ball(T, hair, [0, -.15, .04], [.035, .05, .035], tail);
  const update = m.update;
  m.update = (dt, speed, time, wave = 0) => {
    update(dt, speed, time, wave);
    const run = Math.min(1, speed / 1.6);
    tail.rotation.x = .25 + Math.sin(time * (run ? 11 : 1.4)) * (run ? .22 : .04); tail.rotation.z = Math.sin(time * (run ? 5.5 : 1.1)) * (run ? .18 : .03);
  };
  return m;
}
