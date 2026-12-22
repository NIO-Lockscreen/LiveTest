// The garage as one sees it from the drive when its door rolls up (22 December 2026): a small, simple copy of the showroom inside (interiors.js:
// GARAGE_INSIDE), so it looks like the room she is about to walk into. The turntable with her own ride on it, in its paint; the models on their stands along
// the back and the right wall, grey for the ones she does not have yet; the shelf of paint over them; and the workbench on the left.
//
// All of it is one mesh of a few big facets. The light is painted into the corners of the triangles, as it is lit by its own lamps, whatever the
// hour, so it costs one draw call, and only while the door is up.

const GREY = '#8a9097', DARK = '#23272b', GOLD = '#ffd34d', GLASS = '#6f8b9c', PALE = '#9aa3b2';
// Every ride in a few shapes, about a metre long, facing -z. [shape, colour, position, size, rotation]; 'P' is its paint.
const legs = (x, z, h, c = 'P', w = .07) => [-1, 1].flatMap(a => [-1, 1].map(b => ['box', c, [a * x, h / 2, b * z], [w, h, w]]));
const rolls = (x, z, r, c = DARK) => [-1, 1].flatMap(a => [-1, 1].map(b => ['cyl', c, [a * x, r, b * z], [r, .09, r], [0, 0, Math.PI / 2]]));
const beast = (body, more) => [['ball', 'P', [0, .36, .04], body], ...legs(.11, .2, .26), ...more];
const sedan = [['box', 'P', [0, .19, 0], [.42, .17, 1]], ['box', GLASS, [0, .33, .05], [.35, .15, .5]], ['box', 'P', [0, .42, .06], [.32, .03, .36]], ...rolls(.2, .3, .1)];
const MINI = {
  car: sedan, taxi: [...sedan, ['box', '#fffdf0', [0, .48, .02], [.18, .08, .08]]],
  cat: beast([.18, .17, .32], [['ball', 'P', [0, .5, -.34], [.16, .15, .14]], ['cone', 'P', [-.09, .67, -.34], [.05, .1, .05]], ['cone', 'P', [.09, .67, -.34], [.05, .1, .05]], ['ball', '#f3ead9', [0, .45, -.47], [.07, .05, .04]], ['ball', 'P', [0, .38, -.27], [.17, .17, .13]], ['cyl', 'P', [0, .6, .36], [.055, .4, .055], [.2, 0, 0]], ['ball', '#261d17', [0, .82, .405], [.062, .1, .062]]]),
  dog: beast([.17, .16, .32], [['ball', 'P', [0, .52, -.32], [.15, .15, .15]], ['ball', '#f3e6d0', [0, .47, -.46], [.08, .07, .1]], ['box', '#6b4426', [-.15, .5, -.3], [.04, .18, .1]], ['box', '#6b4426', [.15, .5, -.3], [.04, .18, .1]], ['cyl', 'P', [0, .52, .36], [.025, .24, .025], [.4, 0, 0]]]),
  pig: beast([.23, .2, .33], [['ball', 'P', [0, .44, -.34], [.17, .16, .13]], ['cyl', '#e58fa0', [0, .42, -.48], [.07, .06, .07], [Math.PI / 2, 0, 0]]]),
  duck: [['ball', 'P', [0, .32, .05], [.21, .18, .34]], ['ball', '#6e3a26', [0, .34, -.18], [.16, .16, .14]], ['ball', '#17643a', [0, .6, -.26], [.11, .13, .12]], ['box', '#e5b52b', [0, .58, -.42], [.1, .035, .14]], ...[-1, 1].map(s => ['box', '#f08a24', [s * .09, .08, 0], [.03, .16, .03]])],
  unicorn: beast([.17, .17, .32], [['cyl', 'P', [0, .56, -.3], [.07, .34, .08], [.5, 0, 0]], ['ball', 'P', [0, .73, -.42], [.08, .09, .15]], ['cone', GOLD, [0, .9, -.46], [.025, .2, .025], [-.4, 0, 0]], ['box', '#ec6aa8', [0, .64, -.2], [.04, .3, .1], [.5, 0, 0]], ['cone', '#8b6cf0', [0, .36, .42], [.06, .3, .06], [Math.PI * .85, 0, 0]]]),
  rocket: [['cyl', 'P', [0, .36, .06], [.17, .62, .17], [Math.PI / 2, 0, 0]], ['cone', '#f6f5f0', [0, .36, -.42], [.17, .36, .17], [-Math.PI / 2, 0, 0]], ['box', '#e23b30', [0, .58, .32], [.03, .24, .2]], ['box', '#e23b30', [.2, .3, .32], [.26, .03, .2]], ['box', '#e23b30', [-.2, .3, .32], [.26, .03, .2]]],
  firetruck: [['box', 'P', [0, .36, .1], [.38, .4, .72]], ['box', 'P', [0, .3, -.38], [.38, .3, .24]], ['box', '#bfe3f2', [0, .42, -.46], [.34, .14, .1]], ['box', GOLD, [0, .6, 0], [.12, .04, .8]], ...rolls(.18, .32, .11)],
  tractor: [['box', 'P', [0, .36, -.18], [.24, .2, .5]], ['box', '#bfe3f2', [0, .56, .2], [.3, .3, .3]], ['box', 'P', [0, .73, .2], [.36, .05, .36]], ...[-1, 1].flatMap(s => [['cyl', DARK, [s * .24, .22, .2], [.22, .12, .22], [0, 0, Math.PI / 2]], ['cyl', DARK, [s * .18, .12, -.34], [.12, .08, .12], [0, 0, Math.PI / 2]]])],
  balloon: [['ball', 'P', [0, .78, 0], [.3, .32, .3]], ['ball', GOLD, [0, .78, 0], [.31, .1, .31]], ['box', '#a87040', [0, .2, 0], [.18, .16, .18]], ['cyl', '#6a5642', [0, .38, 0], [.05, .22, .05]]],
  trex: [['ball', 'P', [0, .5, .06], [.16, .19, .3]], ['cone', 'P', [0, .48, .5], [.1, .6, .1], [Math.PI / 2, 0, 0]], ['box', 'P', [0, .76, -.34], [.17, .16, .34]], ['cyl', 'P', [0, .64, -.18], [.08, .28, .08], [.7, 0, 0]], ['box', 'P', [-.1, .18, .05], [.08, .36, .12]], ['box', 'P', [.1, .18, .05], [.08, .36, .12]]],
  spider: [['ball', 'P', [0, .34, .22], [.22, .2, .26]], ['ball', 'P', [0, .3, -.16], [.17, .15, .18]], ...[-1, 1].flatMap(s => [-.4, -.14, .12, .38].map(k => ['box', 'P', [s * .3, .2, k * .8], [.3, .035, .035], [0, s * -k, s * -.6]])), ...[-1, 1].flatMap(s => [-.4, -.14, .12, .38].map(k => ['ball', PALE, [s * .43, .28, k * .84], [.045, .045, .045]])), ...[-.09, .09].map(x => ['ball', PALE, [x, .5, .26], [.05, .04, .07]]), ...[-1, 1].map(s => ['ball', '#ffffff', [s * .07, .37, -.31], [.05, .05, .04]])],
  pram: [['box', 'P', [0, .4, 0], [.36, .22, .7]], ['ball', 'P', [0, .5, .16], [.19, .28, .22]], ['box', '#ffffff', [0, .5, -.12], [.38, .04, .5]], ...rolls(.2, .24, .16, '#e8eaec')],
  sleigh: [['box', 'P', [0, .3, .1], [.36, .26, .6]], ['box', 'P', [0, .5, .36], [.36, .3, .08]], ['box', GOLD, [-.16, .08, 0], [.04, .04, .9]], ['box', GOLD, [.16, .08, 0], [.04, .04, .9]], ['box', '#a8743f', [0, .5, .2], [.24, .22, .2]]],
  andebil: [-.36, -.12, .12, .36].flatMap(z => [-.15, .15].map(x => ['ball', 'P', [x, .3 + Math.abs(z) * .1, z], [.13, .14, .13]])).concat(rolls(.2, .28, .13, '#f08a24')),
  badeand: [['ball', 'P', [0, .3, .06], [.26, .22, .38]], ['ball', 'P', [0, .64, -.16], [.18, .18, .18]], ['box', '#ff7f1f', [0, .6, -.38], [.16, .05, .14]], ['ball', '#ffffff', [0, .1, .04], [.32, .1, .44]]],
};
const BACK_ROW = ['taxi', 'cat', 'dog', 'duck', 'pig', 'rocket', 'unicorn'], RIGHT_ROW = ['firetruck', 'balloon', 'trex', 'spider'];

// w, h: how wide and high the garage is inside. ride and colour: hers. paint(id): a ride's own colour. mine(id): whether she has it. tins: the colours on the shelf.
// The way in is at z = 0, and the room goes back from there to -3.2.
export function garageView(T, { w, h, ride, colour, paint, mine, tins }) {
  const G = { box: new T.BoxGeometry(1, 1, 1), ball: new T.SphereGeometry(1, 9, 6), cyl: new T.CylinderGeometry(1, 1, 1, 12), cone: new T.ConeGeometry(1, 1, 7) }; for (const k in G) G[k] = G[k].toNonIndexed();
  const pos = [], col = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3(), lamp = new T.Vector3(.25, .85, .5).normalize(), tint = new T.Color(), o = new T.Object3D(), root = new T.Matrix4(), M = new T.Matrix4();
  // One shape: every facet gets one tone, by how it is turned to the lamps in the ceiling.
  const add = (shape, hex, at, size, rot = [0, 0, 0]) => {
    const P = G[shape].attributes.position; o.position.set(...at); o.scale.set(...size); o.rotation.set(...rot); o.updateMatrix(); M.multiplyMatrices(root, o.matrix); tint.set(hex);
    for (let i = 0; i < P.count; i += 3) {
      a.fromBufferAttribute(P, i).applyMatrix4(M); b.fromBufferAttribute(P, i + 1).applyMatrix4(M); c.fromBufferAttribute(P, i + 2).applyMatrix4(M); n.copy(b).sub(a).cross(c.clone().sub(a)).normalize(); const up = Math.max(0, n.dot(lamp)), k = .6 + .4 * up, s = .004 + .05 * up * up; // (s: a little shine, or black paint would be a hole)
      for (const p of [a, b, c]) { pos.push(p.x, p.y, p.z); col.push(tint.r * k + s, tint.g * k + s, tint.b * k + s); }
    }
  };
  const mini = (id, hex, x, y, z, size, turn) => { root.makeRotationY(turn).scale(a.set(size, size, size)).setPosition(x, y, z); for (const [shape, col1, ...at] of MINI[id] || MINI.car) add(shape, mine(id) ? col1 === 'P' ? hex : col1 : GREY, ...at); root.identity(); };
  const L = 3.2, W = w / 2;
  // The room: tiles, walls with the yellow stripe, brown trims, a ceiling with two tubes.
  add('box', '#a2a7ac', [0, .01, -L / 2], [w, .02, L]); for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) add('box', '#c6cace', [-W + (i + .5) * w / 7, .022, -(j + .5) * L / 5], [w / 7 - .025, .012, L / 5 - .025]);
  add('box', '#e6e9eb', [0, h / 2, -L], [w, h, .04]); add('box', GOLD, [0, 1.0, -L + .03], [w, .13, .02]); add('box', '#5a3d2b', [0, .06, -L + .04], [w, .12, .04]); add('box', '#cfd3d6', [0, h - .02, -L / 2], [w, .04, L]); for (const z of [-.9, -2.2]) add('box', '#ffffff', [0, h - .07, z], [2.4, .05, .14]);
  for (const s of [-1, 1]) { add('box', '#dce0e3', [s * W, h / 2, -L / 2], [.04, h, L]); add('box', GOLD, [s * (W - .03), 1.0, -L / 2], [.02, .13, L]); add('box', '#5a3d2b', [s * (W - .04), .06, -L / 2], [.04, .12, L]); }
  add('box', '#8f9297', [0, .012, .16], [w - .7, .03, .4]); // the sill, out to the drive
  // The turntable, with her ride.
  add('cyl', '#6a6f74', [-.12, .035, -1.5], [.98, .03, .98]); add('cyl', '#7d8287', [-.12, .045, -1.5], [.9, .03, .9]); for (let i = 0; i < 6; i++) add('box', GOLD, [-.12, .055, -1.5], [.05, .025, 1.75], [0, i * Math.PI / 6, 0]);
  mini(ride, colour, -.12, .07, -1.5, ride === 'balloon' || ride === 'trex' ? 1.15 : 1.4, .5);
  // The models on their stands, each with its name plate.
  const stand = (id, x, z, side) => { add('cyl', '#f4f1ea', [x, .15, z], [.21, .3, .21]); add('cyl', '#5a3d2b', [x, .315, z], [.24, .03, .24]); add('box', '#fffdf6', side ? [x - .42, .1, z] : [x, .12, z + .29], [.4, .02, .17], [.8, 0, 0]); mini(id, paint(id), x, .33, z, .42, side ? -.8 : .5); };
  BACK_ROW.forEach((id, i) => stand(id, -W + .42 + i * (w - .84) / (BACK_ROW.length - 1), -L + .36, false)); RIGHT_ROW.forEach((id, i) => stand(id, W - .3, -.42 - i * .56, true));
  // The paint on its shelf; the workbench with its red box and the wall of tools; a stack of tyres.
  add('box', '#a0683f', [0, 1.32, -L + .14], [w - .3, .04, .22]); tins.forEach((hex, i) => { const x = -W + .32 + i * (w - .64) / (tins.length - 1); add('cyl', '#9aa0a6', [x, 1.42, -L + .14], [.075, .16, .075]); add('cyl', hex, [x, 1.51, -L + .14], [.08, .03, .08]); });
  add('box', '#a0683f', [-W + .26, .24, -1.0], [.44, .48, 1.1]); add('box', '#c48a5a', [-W + .26, .5, -1.0], [.48, .04, 1.16]); add('box', '#e03b3b', [-W + .26, .6, -.75], [.22, .15, .32]); add('box', '#c9a27a', [-W + .04, 1.35, -1.0], [.03, .5, 1.1]); ['#5a6066', '#e03b3b', '#3b6fd6', GOLD].forEach((k, i) => add('box', k, [-W + .07, 1.36, -1.4 + i * .26], [.02, .3 - i * .03, .045]));
  for (let i = 0; i < 3; i++) add('cyl', '#2b2b2b', [-W + .42, .08 + i * .15, -.22], [.2, .13, .2]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); for (const k in G) G[k].dispose();
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true })); m.name = 'garasjen innenfra'; return m;
}
