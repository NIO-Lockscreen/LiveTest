// Inside every place: each building has a door, and behind it a room seen as a doll's house (the front wall left out), as the house at home.
// The rooms are full of things to tap (props, interact.js), and some have a game or a treat:
//  KIWI: shelves, the dairy fridge, bread, fruit and vegetables, the till with Mons, and the shopping list game (HANDLE).
//  The kindergarten: the blackboard (SKRIV), building blocks, a xylophone, books, coats, a teddy and paints.
//  Ludvig's room: his bed, the sofa, the TV, Lego, a football, a guitar and a toy car going round its track.
//  William's room: his bed, a toy box, dinosaurs, a drum, a bean bag and a rocket from the ceiling.
//  Vilde's room: her bed, a doll's house, her teddy, a piano, a tea party table with two chairs, and a mirror.
// The friends who live at a place come in with her (main.js, enterPlace); in Ludvig's, William's and Vilde's rooms the children play at
// the spots the room lists (play, see play.js).
//  The kiosk by Lianvannet: ice cream, an aquarium, life jackets, a canoe and fishing rods.
//  The barn: a cow, a horse, hens and their eggs, hay to jump in and the ladder to the hayloft.
//  Dalgård ishall: the cloakroom and café, with hot chocolate, skates, lockers, trophies and the ice machine.
//  The rocket base: the control room, with the big red button, screens, a globe, a space suit, a telescope and the planet game (FLY).
import { clamp, pick, rnd, wait, hexMix } from './util.js';

const ease = k => k * k * (3 - 2 * k);
const tween = (ms, fn) => new Promise(res => { const t0 = performance.now(); const step = now => { const k = clamp((now - t0) / ms); fn(ease(k), k); if (k < 1) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });

// The room: floor, back and side walls, a door out on the left (on its hinge), skirting, and windows that show the sky. Returns what the
// engine needs (spawn, bounds, camera) and an update for the windows.
function room(ctx, { floor = '#c99a6b', tiles = false, wall = '#f6e7d2', side = '#f3dcc6', trim = '#fbf7ee', doorCol = '#8a5a3b', windows = [], stripe = null, curtain = '#f48fb1', straw = false, paper = null, gloss = null, strips = 0, lampCol = trim, garage = false } = {}) {
  const { T, kit, group } = ctx, W = 14, D = 9;
  layFloor(ctx, floor, { kind: tiles ? 'tiles' : straw ? 'straw' : 'planks', rough: tiles ? .45 : .72, plinth: hexMix(trim, '#6b4a33', .55) });
  kit.box(W, 4, .2, wall, 0, 0, -D / 2, group); kit.box(.2, 4, D * .55, side, -W / 2, 0, -D * .225, group); kit.box(.2, 4, D * .55, side, W / 2, 0, -D * .225, group);
  // The way out in the left wall, from z0 to z1: a door on its hinge, or in the garage a door that rolls up on to a drum, with the daylight outside.
  const z0 = garage ? 1.95 : 2.395, z1 = garage ? 4.05 : 3.6; kit.box(.2, 1.1, z0 - .445, side, -W / 2, 0, (z0 + .445) / 2, group); kit.box(.2, 1.1, 4.5 - z1, side, -W / 2, 0, (4.5 + z1) / 2, group); kit.box(.2, 1.1, D * .45, side, W / 2, 0, D * .275, group);
  if (stripe) { kit.box(W, .35, .04, stripe, 0, 1.2, -D / 2 + .12, group); for (const s of [-1, 1]) kit.box(.04, .35, D * .55, stripe, s * (W / 2 - .12), 1.2, -D * .225, group); }
  for (const z of garage ? [z0, z1] : [2.38, 3.62]) kit.box(.26, 2.3, .14, trim, -W / 2, 0, z, group); if (!garage) kit.box(.26, .16, 1.38, trim, -W / 2, 2.25, 3, group);
  let exitDoor;
  if (garage) {
    exitDoor = kit.rollDoor(group, z1 - z0 - .14, 2.1, { x: -W / 2, z: (z0 + z1) / 2, rot: Math.PI / 2, col: doorCol, drum: true });
    kit.mesh(new T.PlaneGeometry(z1 - z0 - .1, 2.1), ctx.engine.indoors.view, -W / 2 - .09, 1.05, (z0 + z1) / 2, 1, 1, 1, group, false).rotation.y = Math.PI / 2;
  } else {
    exitDoor = new T.Group(); exitDoor.position.set(-W / 2, 0, 2.45); exitDoor.rotation.y = -Math.PI / 2; group.add(exitDoor);
    kit.box(1.1, 2.2, .1, doorCol, .55, 0, 0, exitDoor); kit.ball(.06, '#d9b45a', .95, 1.05, .08, exitDoor);
  }
  kit.box(W, .3, .25, trim, 0, 0, -D / 2 + .12, group);
  // A cornice along the top of the walls, skirting along the sides, a mat at the door, and a lamp hanging from above.
  kit.box(W, .14, .18, trim, 0, 3.86, -D / 2 + .1, group); for (const sx of [-1, 1]) { kit.box(.18, .14, D * .55, trim, sx * (W / 2 - .1), 3.86, -D * .225, group); kit.box(.12, .22, D * .55, trim, sx * (W / 2 - .12), 0, -D * .225, group); }
  kit.mesh(kit.G.box, kit.mat('#8a5a3b', { rough: 1 }), -6.1, .015, 3, 1, .02, 1.3, group, false);
  if (!garage) hangLamp(ctx, 0, -.6, lampCol); // (it would hang in front of the models)
  ctx.wall(-W / 2, -D / 2 - 1, W / 2, -D / 2 + .25); ctx.wall(-W / 2 - 1, -D / 2, -W / 2 + .25, D / 2); ctx.wall(W / 2 - .25, -D / 2, W / 2 + 1, D / 2);
  ctx.thing({ id: 'out', x: -6, z: 3, r: 1.8, h: 1.2, sign: 'UT', emoji: '🚪', label: 'GÅ UT', cls: 'sky', obj: exitDoor, anim: false, ...(garage ? { pokes: [[exitDoor, 'roll']], gate: { front: { x: -5.7, z: 3 } }, enter: { x: -6.6, z: 3 } } : { door: exitDoor }), gesture: false, action: () => GAME.goOutside() });
  // Windows in the back wall, with the view outside (indoors.js).
  for (const [x, w = 2.2, h = 1.4] of windows) {
    const g = new T.Group(); group.add(g); 
    kit.box(w + .3, h + .3, .12, trim, x, 2.3 - h / 2 - .15, -D / 2 + .1, g); kit.mesh(new T.PlaneGeometry(w, h), ctx.engine.indoors.view, x, 2.3, -D / 2 + .18, 1, 1, 1, g, false); kit.box(.07, h, .1, trim, x, 2.3 - h / 2, -D / 2 + .2, g);
    kit.box(w + .5, .1, .2, trim, x, 2.3 - h / 2 - .2, -D / 2 + .2, g); // the sill
    for (const sx of [-1, 1]) kit.box(.28, h + .5, .06, curtain, x + sx * (w / 2 + .12), 2.3 - h / 2 - .15, -D / 2 + .22, g);
    ctx.prop(g, 'custom', { word: 'VINDU', x, z: -D / 2 + 1, h: 2.6, r: 1.8, use: (p, fx) => { ctx.sofia.act('reach', .5); sfx.tap(); fx.emote(p, GAME.isNight() ? '🌙' : pick(['☀️', '🐦', '☁️'])); } });
  }
  const info = {
    spawn: { x: -5.4, z: 3, heading: Math.PI }, bounds: { x0: -6.6, x1: 6.6, z0: -4.1, z1: 4.4 }, camera: { dist: 11.5, height: 10.5, clamp: { x0: -2.2, x1: 2.2, z0: -.5, z1: 1.1 } },
    // for the light of the room (indoors.js, look.js)
    room: { tint: wall, floor, lamp: [0, -.6], windows: windows.map(([x, w = 2.2, h = 1.4]) => [x, 2.3, w, h]), gloss: gloss ?? (tiles ? .8 : straw ? 0 : .5), strips, paper },
  };
  return { W, D, info, tick: () => { } };
}
// Small furniture.
function shelf(kit, parent, x, z, w, h, d, { col = '#a0683f', levels = 3, rot = 0 } = {}) {
  const g = new kit.T.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g);
  kit.box(w, .08, d, col, 0, 0, 0, g); kit.box(.08, h, d, col, -w / 2, 0, 0, g); kit.box(.08, h, d, col, w / 2, 0, 0, g); kit.box(w, h, .05, col, 0, 0, -d / 2, g);
  for (let i = 1; i <= levels; i++) kit.box(w, .06, d, col, 0, i * h / (levels + .2), 0, g);
  return g;
}
const COLS = ['#ff7aa8', '#ffd34d', '#7fc7ff', '#7fd26b', '#ff8a5c', '#b98cf0', '#ffffff', '#e03b3b'];
function products(kit, parent, w, h, levels, d, seed = 1, front = 1) {
  let n = seed;
  for (let i = 1; i <= levels; i++) for (let x = -w / 2 + .25; x < w / 2 - .15; x += .32) { n = (n * 7 + 3) % 97; const hh = .22 + (n % 4) * .05; kit.box(.24, hh, .22, COLS[n % COLS.length], x, (i - 1) * h / (levels + .2) + .06, front * (d / 2 - .15), parent); }
}
// A treat in her hand (an ice cream, a cup of hot chocolate): the arm brings it to her mouth twice, and it is gone.
async function snack(ctx, make, icon) {
  const s = ctx.sofia, M = s.model; if (!M.arms) return;
  const g = make(ctx.T, ctx.kit); g.position.set(0, -.25, -.03); M.arms[1].add(g);
  const mouth = s.mouth, low = [.08, .62, -.25];
  s.arm = { to: low, k: 0 }; await tween(300, k => { s.arm.k = k; });
  for (let i = 0; i < 2; i++) {
    await tween(350, k => { s.arm.to = low.map((v, j) => v + (mouth[j] - v) * k); g.quaternion.copy(M.arms[1].quaternion).invert(); });
    M.setLaugh?.(true); sfx.pop(); await wait(220); M.setLaugh?.(false); g.scale.multiplyScalar(.8);
    await tween(300, k => { s.arm.to = mouth.map((v, j) => v + (low[j] - v) * k); g.quaternion.copy(M.arms[1].quaternion).invert(); });
  }
  ui().emote(s, icon, 1400); sfx.bite();
  await tween(250, k => { s.arm.k = 1 - k; }); s.arm = null; g.parent?.remove(g);
}
const ui = () => GAME.ui;
function iceCream(T) { const g = new T.Group(), m = c => new T.MeshStandardMaterial({ color: c, roughness: .6 }); const cone = new T.Mesh(new T.ConeGeometry(.035, .1, 10), m('#d9a35b')); cone.rotation.x = Math.PI; cone.position.y = .0; g.add(cone); const b = new T.Mesh(new T.SphereGeometry(.04, 12, 10), m(pick(['#ff9ec4', '#fff3d2', '#8fd3ff', '#7b4a2c']))); b.position.y = .06; g.add(b); return g; }
function cup(T) { const g = new T.Group(), m = c => new T.MeshStandardMaterial({ color: c, roughness: .6 }); const c = new T.Mesh(new T.CylinderGeometry(.035, .03, .07, 12), m('#ffffff')); c.position.y = .03; g.add(c); const k = new T.Mesh(new T.CylinderGeometry(.031, .031, .005, 12), m('#7b4a2c')); k.position.y = .066; g.add(k); return g; }

// ---------- KIWI ----------
let monsInside = null; // Mons at the till: made once
export const KIWI_INSIDE = {
  id: 'kiwi_inne', name: 'KIWI', interior: true, outer: 'kiwi', hello: 'Ta handlelista og finn varene!',
  build(ctx) {
    const { T, kit, group } = ctx, R = room(ctx, { floor: '#e9e7e2', tiles: true, strips: .16, wall: '#fbfbf8', side: '#eef2ec', trim: '#5fae36', doorCol: '#5fae36' }), D = R.D;
    // The green band and the logo on the back wall, and the words over each part of the shop.
    kit.box(14, .9, .06, '#5fae36', 0, 3.1, -D / 2 + .13, group); kit.kiwiSign(group, 3.4, 0, 3.55, -D / 2 + .17);
    kit.poster(group, 'BRØD', 1.3, .5, -4.8, 2.6, -D / 2 + .17, { bg: '#5fae36', fg: '#ffffff' }); kit.poster(group, 'MEIERI', 1.6, .5, 4.1, 2.6, -D / 2 + .17, { bg: '#5fae36', fg: '#ffffff' });
    // Bread, back left.
    const bread = shelf(kit, group, -4.8, -4, 3, 1.9, .7, { levels: 3 });
    for (let i = 1; i <= 3; i++) for (let x = -1.2; x <= 1.2; x += .42) kit.mesh(kit.G.sph, kit.mat(i % 2 ? '#c98a4e' : '#a9692f'), x, i * 1.9 / 3.2 + .14, .05, .19, .12, .14, bread);
    ctx.wall(-6.4, -4.5, -3.2, -3.6);
    ctx.prop(bread, 'custom', { word: 'BRØD', x: -4.8, z: -3, h: 2.2, r: 1.8, use: () => { ctx.sofia.act('reach', .5); ctx.engine.poke(bread, 'squash', { amp: .3 }); GAME.bag.add(pick(['BRØD', 'BRØD', 'KAKE']), 1, { x: -4.8, y: 1.4, z: -3.8 }); } });
    // The dairy fridge, back right, with a glass door that opens.
    const fr = new T.Group(); fr.position.set(4.1, 0, -4); group.add(fr);
    kit.box(4.2, 2.3, .9, '#f4f6f8', 0, 0, 0, fr); kit.box(4, .1, .7, '#dfe3e6', 0, .75, .05, fr); kit.box(4, .1, .7, '#dfe3e6', 0, 1.45, .05, fr);
    for (let lvl = 0; lvl < 3; lvl++) for (let x = -1.8; x <= 1.8; x += .3) { const c = lvl === 2 ? '#ffd34d' : x > 0 ? '#3b8fd6' : '#ffffff'; kit.box(.2, .38, .2, c, x, .12 + lvl * .7, .15, fr); if (lvl < 2) kit.box(.2, .08, .2, '#e03b3b', x, .5 + lvl * .7, .15, fr); }
    const glass = new T.Group(); glass.position.set(-2.05, 0, .47); fr.add(glass);
    kit.box(4.1, 2.2, .04, kit.mat('#cfeaf7', { rough: .05, opacity: .35 }), 2.05, .05, 0, glass); kit.box(.05, .5, .06, '#9aa7b8', 3.9, 1, .05, glass);
    ctx.wall(1.9, -4.5, 6.3, -3.5);
    ctx.prop(fr, 'custom', { word: 'MELK', x: 4.1, z: -2.9, h: 2.4, r: 1.9, use: (p, fx) => { ctx.sofia.act('reach', .6); ctx.engine.poke(glass, 'open', { amp: .9 }); sfx.door(); setTimeout(() => GAME.bag.add(pick(['MELK', 'OST']), 1, { x: 4.1, y: 1.2, z: -3.6 }), 450); } });
    // The long shelf in the middle, with things on both sides and yellow price tags: here is the shopping list game.
    const gond = new T.Group(); gond.position.set(-1.6, 0, -1.2); group.add(gond);
    kit.box(5.4, 1.5, .9, '#eceae4', 0, 0, 0, gond); kit.box(5.6, .08, 1.1, '#5fae36', 0, 1.5, 0, gond);
    for (const f of [1, -1]) { for (let i = 0; i < 3; i++) kit.box(5.4, .05, .25, '#d7d4cc', 0, .05 + i * .48, f * .55, gond); products(kit, gond, 5.2, 1.5, 3, 1.2, f > 0 ? 3 : 11, f); for (let x = -2.4; x <= 2.4; x += 1.2) kit.box(.32, .14, .02, '#ffd34d', x, .02, f * .69, gond); }
    ctx.wall(-4.4, -1.7, 1.2, -.7);
    ctx.thing({ id: 'list', x: -1.6, z: -.2, r: 2.3, h: 1.8, sign: 'HANDLELISTE', emoji: '📝', label: 'HANDLE', cls: 'sun', obj: gond, anim: 'squash', action: () => GAME.play('kiwi') });
    // Fruit and vegetables, front right: four crates, each a word.
    const fruit = [['EPLER', '#e03b3b', '🍎', 'ball'], ['BANANER', '#ffd34d', '🍌', 'long'], ['GULRØTTER', '#ff8a2c', '🥕', 'cone'], ['KIWI', '#8a6a3a', '🥝', 'ball']];
    fruit.forEach(([word, col, icon, shape], i) => {
      const g = new T.Group(); g.position.set(2.6 + i * 1.15, 0, 1.4); group.add(g);
      kit.box(1, .7, .9, '#a0683f', 0, 0, 0, g); kit.box(1.04, .06, .94, '#c48a5a', 0, .7, 0, g);
      for (let k = 0; k < 9; k++) { const x = (k % 3 - 1) * .27, z = (Math.floor(k / 3) - 1) * .25; const m = shape === 'cone' ? kit.mesh(kit.G.cone, col, x, .82, z, .07, .26, .07, g) : kit.mesh(kit.G.sph, col, x, .8, z, shape === 'long' ? .16 : .11, .09, shape === 'long' ? .07 : .11, g); if (shape === 'cone') m.rotation.z = Math.PI / 2; }
      kit.poster(g, word, .95, .26, 0, .4, .46, { bg: '#ffffff' });
      ctx.collide(2.6 + i * 1.15, 1.4, .55);
      const item = { EPLER: 'EPLE', BANANER: 'BANAN', GULRØTTER: 'GULROT', KIWI: 'KIWI' }[word]; void icon;
      ctx.prop(g, 'custom', { word, h: 1.3, r: 1.6, use: () => { ctx.sofia.act('reach', .5); ctx.engine.poke(g, 'squash', { amp: .5 }); GAME.bag.add(item, 1, { x: g.position.x, y: 1, z: 1.4 }); } });
    });
    // The till, front left, with the conveyor belt and the screen. Mons works here.
    const till = new T.Group(); till.position.set(-2.8, 0, 2.9); group.add(till);
    kit.box(2.8, .9, 1, '#d7dcdf', 0, 0, 0, till); kit.box(2.4, .04, .7, '#2b2f33', -.1, .9, 0, till); kit.box(.6, .5, .45, '#3a4048', 1.05, .9, -.1, till); kit.box(.5, .32, .03, kit.mat('#8fd3ff', { emissive: '#8fd3ff' }), 1.05, 1.15, .14, till);
    ctx.wall(-4.3, 2.35, -1.3, 3.45);
    ctx.thing({ id: 'till', x: -2.8, z: 4, r: 1.8, h: 1.6, sign: 'KASSE', emoji: '💳', label: 'BETALE', cls: 'mint', obj: till, action: () => { sfx.till(); ui().emote({ pos: { x: -1.75, y: 0, z: 2.9 }, h: 1.3 }, '🧾', 1500); ui().talk(mons, { name: 'MONS', text: pick(['Takk! Ha en fin dag!', 'Pip! Det ble 10 kroner.', 'Mjau! Takk for handelen!']), pitch: 1.5, ms: 2200 }); } });
    const mons = monsInside ??= new Actor(T, 'pusen', { colour: '#8a8a8a' });
    ctx.npc('mons', -2.8, 1.9, { actor: mons, still: true, talk: () => GAME.chat(mons, 'MONS', pick(['Mjau! Velkommen til KIWI!', 'Husk lista!', 'Bananer er på tilbud!']), 1.5) });
    mons.heading = Math.PI;
    // Two trolleys by the door.
    for (let i = 0; i < 2; i++) { const t = new T.Group(); t.position.set(-5.4 + i * .55, 0, .6); group.add(t); kit.box(.8, .5, .55, kit.mat('#b7c0c7', { metal: .5, rough: .4 }), 0, .45, 0, t); kit.box(.05, .45, .5, '#5fae36', .42, .85, 0, t); for (const wx of [-.3, .3]) kit.ball(.07, '#333', wx, .07, 0, t);
      ctx.prop(t, 'custom', { word: 'HANDLEVOGN', h: 1.2, r: 1.4, use: () => { ctx.sofia.act('reach', .5); sfx.whoosh(); ctx.engine.poke(t, 'none', { dur: 1.2, fn: (o, k, tt, b) => { o.position.z = b.p.z + Math.sin(k * Math.PI) * .9; } }); } }); }
    ctx.collide(-5.1, .6, .6);
    return { ...R.info, update: R.tick };
  },
};

// ---------- the kindergarten ----------
export const KINDERGARTEN_INSIDE = {
  id: 'barnehage_inne', name: 'BARNEHAGEN', interior: true, outer: 'barnehage', hello: 'Trykk på tingene. Tavla er for å skrive!',
  build(ctx) {
    const { T, kit, group } = ctx, R = room(ctx, { floor: '#f0d6a8', wall: '#fff3d6', side: '#ffe9bf', trim: '#ff8a5c', doorCol: '#7fc7ff', windows: [[-4.6, 1.8, 1.3], [4.6, 1.8, 1.3]], paper: ['dots', '#ffc36b'] }), D = R.D;
    // The blackboard: write words with Fido's game.
    const board = new T.Group(); group.add(board);
    kit.box(3.4, 1.8, .1, '#a0683f', 0, 1.1, -D / 2 + .13, board); kit.mesh(new T.PlaneGeometry(3.2, 1.6), new T.MeshStandardMaterial({ map: kit.textTexture('A B C', { bg: '#2f5a46', fg: '#ffffff', w: 512, h: 256, size: 110 }), roughness: .9 }), 0, 2, -D / 2 + .19, 1, 1, 1, board, false);
    kit.box(3.4, .08, .2, '#a0683f', 0, 1.1, -D / 2 + .24, board);
    ctx.thing({ id: 'board', x: 0, z: -3, r: 2.2, h: 2.6, sign: 'TAVLE', emoji: '✏️', label: 'SKRIV', cls: 'sun', obj: board, anim: 'wobble', action: () => GAME.play('skriv') });
    // Drawings on the wall.
    [['SOL', '#ffe28a', -2.6], ['HUS', '#bfe3f2', 2.6]].forEach(([w, bg, x]) => { const p = kit.poster(group, w, 1, .75, x, 2.4, -D / 2 + .16, { bg }); ctx.prop(p, 'thing', { word: 'TEGNING', x, z: -3.4, h: 2.6, r: 1.5, anim: 'wobble', amp: .5, icon: '🖍️' }); });
    // A low table with four little chairs.
    const tb = new T.Group(); tb.position.set(-3, 0, .6); group.add(tb); kit.cyl(.9, .06, '#ffd34d', 0, .55, 0, tb); kit.cyl(.08, .55, '#ff8a5c', 0, 0, 0, tb);
    ctx.collide(-3, .6, 1);
    [[-1.2, 0, -Math.PI / 2], [1.2, 0, Math.PI / 2], [0, -1.2, Math.PI], [0, 1.2, 0]].forEach(([dx, dz, h], i) => { const c = chair(kit, T, group, -3 + dx, .6 + dz, h, COLS[i + 1]); c.scale.setScalar(.7); ctx.prop(c, 'bench', { word: 'STOL', h: .9, r: 1.1, sit: { y: .39, heading: h } }); });
    // Building blocks: a tower that tumbles and stands up again.
    const blocks = new T.Group(); blocks.position.set(2, 0, .8); group.add(blocks); const bl = [];
    for (let i = 0; i < 6; i++) { const b = kit.box(.42, .42, .42, COLS[i], (i % 2) * .06, i * .42, 0, blocks); b.rotation.y = i * .3; bl.push(b); }
    ctx.prop(blocks, 'custom', { word: 'KLOSSER', h: 2.4, r: 1.5, use: (p, fx) => { ctx.sofia.act('reach', .5); bl.forEach((b, i) => setTimeout(() => { ctx.engine.poke(b, 'none', { dur: 1.6, fn: (o, k, t, base) => { const e = Math.sin(k * Math.PI); o.position.x = base.p.x + e * (i - 2.5) * .35; o.position.y = Math.max(0, base.p.y * (1 - e)); o.rotation.z = e * (i % 2 ? 1 : -1) * 1.2; } }); sfx.tap(); }, i * 60)); setTimeout(() => sfx.boing(), 900); } });
    // The xylophone: a note for each tap.
    const xy = new T.Group(); xy.position.set(4.6, 0, -1.6); group.add(xy); kit.box(1.8, .5, .8, '#a0683f', 0, 0, 0, xy);
    for (let i = 0; i < 6; i++) kit.box(.22, .06, .7 - i * .08, COLS[i], -.7 + i * .28, .52, 0, xy);
    ctx.collide(4.6, -1.6, .9); ctx.prop(xy, 'music', { word: 'XYLOFON', h: 1, r: 1.6 });
    // Books, coats on their hooks, a teddy on a beanbag, an easel with paints.
    const books = shelf(kit, group, -5, -4, 2.2, 1.5, .6, { levels: 2, col: '#7fc7ff' });
    for (let l = 0; l < 2; l++) for (let i = 0; i < 6; i++) kit.box(.16, .45, .4, COLS[(i + l) % 8], -.85 + i * .32, l * 1.5 / 2.2 + .07, 0, books);
    ctx.wall(-6.2, -4.5, -3.8, -3.6); ctx.prop(books, 'custom', { word: 'BØKER', x: -5, z: -3.1, h: 1.8, r: 1.7, use: () => { ctx.sofia.act('reach', .5); ctx.engine.poke(books, 'squash', { amp: .3 }); GAME.bag.add('BOK', 1, { x: -5, y: 1.2, z: -3.9 }); } });
    const coats = new T.Group(); group.add(coats);
    for (let i = 0; i < 4; i++) { kit.box(.06, .06, .2, '#a0683f', -6.85, 2, -1.6 + i * .7, coats); kit.box(.18, .9, .55, COLS[i + 3], -6.75, 1.05, -1.6 + i * .7, coats); }
    ctx.prop(coats, 'thing', { word: 'JAKKER', x: -6, z: -.6, h: 2.2, r: 1.6, anim: 'none', sound: 'whoosh', icon: '🧥' });
    const bean = kit.mesh(kit.G.sph, '#b98cf0', 5, .35, 2.6, .8, .45, .8, group); ctx.prop(bean, 'bench', { word: 'SAKKOSEKK', h: .9, r: 1.6, sit: { y: .42, heading: 0 } });
    const teddy = new T.Group(); teddy.position.set(5.9, 0, 1.6); group.add(teddy); kit.ball(.25, '#c98a4e', 0, .25, 0, teddy); kit.ball(.18, '#c98a4e', 0, .6, 0, teddy); for (const sx of [-1, 1]) kit.ball(.07, '#c98a4e', sx * .13, .76, 0, teddy);
    ctx.prop(teddy, 'toy', { word: 'BAMSE', h: 1, r: 1.4, anim: 'hop', icon: '❤️' });
    const easel = new T.Group(); easel.position.set(3, 0, 3); easel.rotation.y = -.4; group.add(easel);
    for (const sx of [-.4, .4]) { const l = kit.box(.06, 1.6, .06, '#a0683f', sx, 0, 0, easel); l.rotation.z = -sx * .2; }
    kit.box(1.1, .82, .04, '#a0683f', 0, .8, .04, easel); const pic = new T.MeshBasicMaterial({ color: '#ffffff' }); kit.mesh(new T.PlaneGeometry(1, .75), pic, 0, 1.21, .07, 1, 1, 1, easel, false);
    for (const [c, x] of [['#e5373a', -.35], ['#41a7f4', -.15], ['#ffd23a', .05], ['#5ccf66', .25]]) kit.cyl(.06, .08, c, x, .74, .14, easel);
    ctx.thing({ id: 'easel', x: 2.4, z: 3.8, r: 1.6, h: 1.9, sign: 'MALING', emoji: '🎨', label: 'MALE', cls: 'pink', obj: easel, anim: 'wobble', action: () => GAME.paint() });
    const hang = url => { pic.map?.dispose(); pic.map = url ? paintingTexture(T, url) : kit.textTexture('MAL!', { w: 512, h: 384, size: 96, bg: '#ffffff', fg: '#d9c9a6' }); pic.needsUpdate = true; };
    hang(SAVE.paintings?.[0]); GAME.onPainting = hang;
    const rug = layRug(ctx, '#7fd26b', 0, 1.8, 1.6, 1.1);
    ctx.prop(rug, 'custom', { word: 'TEPPE', h: .3, r: 1.6, use: () => { ctx.sofia.act('dance', 1.6); sfx.sparkle(); } });
    return { ...R.info, update: R.tick };
  },
};

// ---------- Ludvig's room ----------
export const LUDVIG_INSIDE = {
  id: 'ludvig_inne', name: 'HOS LUDVIG', interior: true, outer: 'ludvig', hello: 'Rommet til Ludvig! Trykk på tingene.',
  build(ctx) {
    const { T, kit, group } = ctx, R = room(ctx, { floor: '#c9a27a', wall: '#e3f0fb', side: '#d6e8f7', trim: '#ffffff', doorCol: '#3b3530', windows: [[-1.6]], paper: ['stripes', '#8fbfe8'] }), D = R.D;
    kit.poster(group, 'LUDVIG', 1.8, .55, 1.8, 2.9, -D / 2 + .16, { bg: '#2f7fd6', fg: '#ffd34d' });
    // The sofa.
    const sofa = new T.Group(); sofa.position.set(-4.4, 0, -3.3); group.add(sofa);
    kit.box(2.6, .45, 1, '#3b6fd6', 0, 0, 0, sofa); kit.box(2.6, .9, .3, '#3b6fd6', 0, .2, -.45, sofa); for (const sx of [-1.25, 1.25]) kit.box(.25, .7, 1, '#2f5fb8', sx, 0, 0, sofa); kit.box(2.1, .12, .8, '#5a8be8', 0, .45, .05, sofa);
    ctx.wall(-5.8, -4.5, -3, -2.8); ctx.prop(sofa, 'bench', { word: 'SOFA', x: -4.4, z: -2.4, h: 1.2, r: 1.8, sit: { y: .55, heading: Math.PI, dz: -.7 } });
    // The TV: tap to turn it on and off (a football match, in colour).
    const tv = new T.Group(); tv.position.set(1.6, 0, -4.1); group.add(tv);
    kit.box(1.8, .5, .5, '#3a3a40', 0, 0, 0, tv); kit.box(1.6, .95, .08, '#1c1c22', 0, .7, 0, tv);
    const scr = new T.MeshBasicMaterial({ color: '#202428' }); kit.mesh(new T.PlaneGeometry(1.45, .82), scr, 0, 1.17, .05, 1, 1, 1, tv, false);
    let tvOn = false; ctx.wall(.6, -4.5, 2.6, -3.8);
    ctx.prop(tv, 'custom', { word: 'TV', x: 1.6, z: -3.1, h: 1.8, r: 1.8, use: (p, fx) => { ctx.sofia.act('reach', .5); tvOn = !tvOn; sfx.tap(); if (tvOn) fx.emote(p, pick(['⚽', '🦖', '🚀'])); } });
    // Ludvig's bed: jump on it.
    const bed = new T.Group(); bed.position.set(4.9, 0, -2.7); group.add(bed);
    kit.box(2, .45, 3.2, '#6b4a35', 0, 0, 0, bed); kit.box(1.9, .28, 3, '#ffffff', 0, .45, 0, bed); kit.box(1.95, .2, 2, '#2f7fd6', 0, .72, .45, bed); kit.box(1.2, .22, .6, '#fffdf6', 0, .76, -1.05, bed); kit.box(2.1, 1.1, .15, '#6b4a35', 0, 0, -1.6, bed);
    ctx.wall(3.8, -4.5, 6, -1.1);
    ctx.prop(bed, 'custom', { word: 'SENG', x: 4.9, z: -.6, h: 1.3, r: 1.8, use: async () => { const s = ctx.sofia; ctx.engine.setInput(false); s.pos.set(4.9, 0, -2.2); s.heading = Math.PI; for (let i = 0; i < 4; i++) { s.act('hop', .5); sfx.boing(); ctx.engine.poke(bed, 'squash', { amp: .4 }); await wait(500); } s.pos.set(4.9, 0, -.6); ctx.engine.setInput(true); } });
    // Lego on the rug, a football, a guitar against the wall.
    const rug = layRug(ctx, '#f2c94c', 0, 1.3, 2.2, 1.4);
    const lego = new T.Group(); lego.position.set(-.8, 0, .9); group.add(lego);
    for (let i = 0; i < 12; i++) { const b = kit.box(.28, .16, .18, COLS[i % 8], (i % 4) * .3 - .45, Math.floor(i / 4) * .16, (i % 3) * .05, lego); for (let k = 0; k < 2; k++) kit.cyl(.04, .04, COLS[i % 8], (i % 4) * .3 - .51 + k * .14, Math.floor(i / 4) * .16 + .16, (i % 3) * .05, lego); void b; }
    ctx.prop(lego, 'toy', { word: 'LEGO', h: .8, r: 1.4, anim: 'hop', icon: '🧱' });
    const ball = kit.ball(.26, '#ffffff', 2.8, .26, 2.6, group); kit.ball(.265, '#2f3336', 2.8, .26, 2.6, group).scale.set(.1, .265, .265); ctx.prop(ball, 'ball', { word: 'FOTBALL', h: .6, r: 1.3 });
    const gtr = new T.Group(); gtr.position.set(6.5, 0, .6); gtr.rotation.z = .25; group.add(gtr); kit.mesh(kit.G.sph, '#c9573f', 0, .45, 0, .32, .4, .1, gtr); kit.box(.1, .9, .06, '#6b4a35', 0, .8, 0, gtr); kit.cyl(.1, .02, '#1c1c22', 0, .45, .1, gtr).rotation.x = Math.PI / 2;
    ctx.prop(gtr, 'music', { word: 'GITAR', x: 5.9, z: .6, h: 1.6, r: 1.5 });
    // A toy car going round its track.
    const track = kit.mesh(new T.TorusGeometry(1, .12, 6, 32), kit.mat('#3a3a40'), -3.6, .04, 2.4, 1.2, 1, 1, group, false); track.rotation.x = Math.PI / 2;
    const toyCar = new T.Group(); toyCar.userData.roams = .3; group.add(toyCar); kit.box(.4, .18, .25, '#e03b3b', 0, .08, 0, toyCar); kit.box(.22, .12, .22, '#9ccbe6', -.03, .26, 0, toyCar);
    let carSpeed = 1;
    ctx.prop(track, 'custom', { word: 'BILBANE', x: -3.6, z: 2.4, h: .6, r: 1.8, use: () => { ctx.sofia.act('reach', .5); carSpeed = 4; sfx.boing(); setTimeout(() => { carSpeed = 1; }, 1800); } });
    // A bookshelf (a book for the bag), a toy robot that walks and beeps, and a lamp by the bed.
    const shelfG = shelf(kit, group, -1.7, -4.05, 1.6, 1.7, .5, { col: '#6b4a35' });
    for (let lv = 0; lv < 3; lv++) for (let i = 0; i < 6; i++) kit.box(.12 + (i % 3) * .03, .3 + ((i + lv) % 3) * .06, .3, COLS[(i + lv * 3) % 8], -.6 + i * .24, .06 + lv * 1.7 / 3.2, 0, shelfG);
    ctx.wall(-2.6, -4.5, -.8, -3.7); ctx.prop(shelfG, 'custom', { word: 'BOKHYLLE', x: -1.7, z: -3.1, h: 1.9, r: 1.6, use: (p, fx) => { ctx.sofia.act('reach', .5); ctx.engine.poke(shelfG, 'squash', { amp: .3 }); GAME.bag.add('BOK', 1, { x: -1.7, y: 1.2, z: -3.9 }); } });
    const robot = new T.Group(); robot.position.set(1.4, 0, 2.4); group.add(robot);
    kit.box(.36, .42, .26, '#9aa1a6', 0, .2, 0, robot); kit.box(.28, .24, .24, '#b9bfc4', 0, .64, 0, robot); kit.cyl(.015, .14, '#4a5257', 0, .88, 0, robot); kit.ball(.035, '#e5373a', 0, 1.03, 0, robot);
    const eyes = kit.mat('#0b2533', { emissive: '#7fe3ff' }); for (const sx of [-.06, .06]) kit.ball(.03, eyes, sx, .68, .125, robot);
    for (const sx of [-.12, .12]) kit.box(.1, .2, .12, '#6a6f74', sx, 0, 0, robot);
    ctx.prop(robot, 'custom', { word: 'ROBOT', h: 1.1, r: 1.4, use: (p, fx) => {
      ctx.sofia.act('reach', .5); eyes.emissiveIntensity = 2; [0, 2, 1, 3].forEach((n, i) => setTimeout(() => sfx.ladder(n), i * 160));
      ctx.engine.poke(robot, 'none', { dur: 2.2, fn: (o, k, t, b) => { const e = Math.sin(k * Math.PI); o.position.z = b.p.z + e * .9; o.rotation.y = k > .5 ? Math.PI : 0; o.position.y = Math.abs(Math.sin(t * 16)) * .03; } });
      setTimeout(() => { eyes.emissiveIntensity = 0; fx.emote(p, '🤖'); }, 2200);
    } });
    const night = new T.Group(); night.position.set(3.4, 0, -3.9); group.add(night);
    kit.box(.6, .55, .5, '#6b4a35', 0, 0, 0, night); kit.cyl(.04, .4, '#4a5257', 0, .55, 0, night);
    const shade = kit.mat('#ffe9a8', { emissive: '#ffd27a' }); kit.mesh(new T.ConeGeometry(.22, .25, 14, 1, true), shade, 0, 1.02, 0, 1, 1, 1, night).material.side = T.DoubleSide;
    let lampOn = false; ctx.collide(3.4, -3.9, .4);
    ctx.prop(night, 'custom', { word: 'LAMPE', x: 3.4, z: -3.1, h: 1.3, r: 1.3, use: (p, fx) => { ctx.sofia.act('reach', .5); sfx.tap(); lampOn = !lampOn; shade.emissiveIntensity = lampOn ? 1.6 : 0; fx.emote(p, lampOn ? '💡' : '🌙'); } });
    // Where the children play: the sofa (watching TV), the bed, the Lego, the guitar, the ball, the robot, the toy cars.
    const play = [
      { type: 'sit', x: -4.4, z: -3.1, h: Math.PI, y: .55, dur: 6 },
      { type: 'hop', x: 4.9, z: -2.2, every: .6, dur: 3.2, beat: (a, i) => { if (i % 2) sfx.boing(); ctx.engine.poke(bed, 'squash', { amp: .3 }); } },
      { type: 'act', x: -.8, z: 1.7, h: 0, act: 'reach', every: 1.3, beat: () => ctx.engine.poke(lego, 'hop', { amp: .5 }) },
      { type: 'act', x: 5.7, z: 1.1, h: -Math.PI / 2, act: 'dance', actDur: 1.6, every: 1.7, beat: () => sfx.ladder(Math.floor(Math.random() * 6)) },
      { type: 'act', x: 2.8, z: 3.4, h: 0, act: 'hop', actDur: .5, every: 1.4, beat: () => ctx.engine.poke(ball, 'squash', { amp: .6 }) },
      { type: 'act', x: 1.4, z: 3.2, h: 0, act: 'clap', every: 1.8, beat: () => ctx.engine.poke(robot, 'hop', { amp: .5 }) },
      { type: 'act', x: -3.6, z: 3.5, h: 0, act: 'reach', every: 1.5, beat: () => { carSpeed = 3; setTimeout(() => { carSpeed = 1; }, 1200); } },
    ];
    let a = 0;
    return { ...R.info, play, update(dt) { R.tick(); a += dt * carSpeed; toyCar.position.set(-3.6 + Math.cos(a) * 1.2, .04, 2.4 + Math.sin(a)); toyCar.rotation.y = -a; toyCar.userData.grooveY = null; grooveModel(toyCar, 1, .8, .12); if (tvOn) scr.color.setHSL((performance.now() / 1500) % 1, .55, .5); else scr.color.set('#202428'); } };
  },
};

// ---------- William's room ----------
// Orange and green, as William: his bed to jump on, a toy box that toys pop out of, dinosaurs, a drum, a bean bag to sit in, a rocket
// hanging from the ceiling, and a racing-car rug.
export const WILLIAM_INSIDE = {
  id: 'william_inne', name: 'HOS WILLIAM', interior: true, outer: 'william', hello: 'Rommet til William! Trykk på tingene.',
  build(ctx) {
    const { T, kit, group } = ctx, R = room(ctx, { floor: '#c9a27a', wall: '#e6f4e1', side: '#d7ecd2', trim: '#ffffff', doorCol: '#2f7fd6', windows: [[-1.6]], curtain: '#ff9a4a', paper: ['stars', '#7fc47a'] }), D = R.D;
    kit.poster(group, 'WILLIAM', 2.2, .55, 1.9, 2.9, -D / 2 + .16, { bg: '#e8711f', fg: '#ffffff' });
    // His bed: jump on it.
    const bed = new T.Group(); bed.position.set(4.9, 0, -2.7); group.add(bed);
    kit.box(2, .45, 3.2, '#ffffff', 0, 0, 0, bed); kit.box(1.9, .28, 3, '#f4f2ec', 0, .45, 0, bed); kit.box(1.95, .2, 2, '#e8711f', 0, .72, .45, bed); kit.box(1.2, .22, .6, '#fffdf6', 0, .76, -1.05, bed); kit.box(2.1, 1.1, .15, '#ffffff', 0, 0, -1.6, bed);
    for (let i = 0; i < 4; i++) kit.ball(.12, '#ffd23a', -.6 + i * .4, .93, .3 + (i % 2) * .5, bed); // stars on the duvet
    ctx.wall(3.8, -4.5, 6, -1.1);
    ctx.prop(bed, 'custom', { word: 'SENG', x: 4.9, z: -.6, h: 1.3, r: 1.8, use: async () => { const s = ctx.sofia; ctx.engine.setInput(false); s.pos.set(4.9, 0, -2.2); s.heading = Math.PI; for (let i = 0; i < 4; i++) { s.act('hop', .5); sfx.boing(); ctx.engine.poke(bed, 'squash', { amp: .4 }); await wait(500); } s.pos.set(4.9, 0, -.6); ctx.engine.setInput(true); } });
    // The toy box: the lid opens and a toy jumps out.
    const box = new T.Group(); box.position.set(1.6, 0, -3.6); group.add(box);
    kit.box(1.8, .8, .9, '#3a9d4f', 0, 0, 0, box); kit.box(1.9, .08, .95, '#ffd23a', 0, .78, 0, box); const lid = new T.Group(); lid.position.set(0, .86, -.45); box.add(lid); kit.box(1.9, .1, .95, '#2f8a43', 0, 0, .45, lid);
    kit.poster(box, 'LEKER', 1.2, .3, 0, .4, .46, { bg: '#ffffff', fg: '#3a9d4f' });
    ctx.wall(.6, -4.5, 2.6, -3.1);
    ctx.prop(box, 'custom', { word: 'LEKEKASSE', x: 1.6, z: -2.6, h: 1.4, r: 1.8, anim: 'none', use: (p, fx) => {
      ctx.sofia.act('reach', .6); sfx.pop(); ctx.engine.poke(lid, 'none', { dur: 1.6, fn: (o, k) => { o.rotation.x = -Math.sin(k * Math.PI) * 1.3; } });
      setTimeout(() => { sfx.boing(); fx.emote({ x: 1.6, z: -3.4, h: 2 }, pick(['🧸', '🚗', '⚽', '🦖', '🚀', '🎺'])); }, 350);
    } });
    // Dinosaurs on the rug: a tap and they roar.
    const dinos = new T.Group(); dinos.position.set(-1, 0, 1.4); group.add(dinos);
    [['#5ccf66', 0, 0, 1], ['#ff8a5c', .9, .4, .75], ['#7fc7ff', -.8, .5, .6]].forEach(([c, x, z, sc]) => {
      const d = new T.Group(); d.position.set(x, 0, z); d.scale.setScalar(sc); d.rotation.y = x * .8; dinos.add(d);
      kit.mesh(kit.G.sph, c, 0, .35, 0, .26, .2, .36, d); kit.mesh(kit.G.sph, c, 0, .62, -.34, .14, .13, .17, d); kit.mesh(kit.G.cone, c, 0, .32, .42, .1, .42, .1, d).rotation.x = Math.PI / 2 + .3;
      for (const sx of [-.11, .11]) kit.box(.08, .24, .1, c, sx, 0, .04, d);
      kit.ball(.02, '#1c1c22', .08, .67, -.47, d); kit.ball(.02, '#1c1c22', -.08, .67, -.47, d);
    });
    const rug = layRug(ctx, '#9a9186', -1.2, 1.4, 2.6, 1.5);
    kit.path(group, [[-3.2, 1.4], [.8, 1.4]], { w: .5, color: '#f4f0e0', y: .025 }); // the racing track on the rug
    ctx.prop(dinos, 'custom', { word: 'DINOSAURER', h: .9, r: 1.8, use: (p, fx) => { ctx.sofia.act('reach', .5); dinos.children.forEach((d, i) => setTimeout(() => ctx.engine.poke(d, 'hop', { amp: .8 }), i * 150)); sfx.roar(); fx.emote(p, '🦖'); } });
    // A drum, and a bean bag to sit in.
    const drum = new T.Group(); drum.position.set(-3.6, 0, -3.3); group.add(drum);
    kit.cyl(.55, .6, '#e03b3b', 0, 0, 0, drum); kit.cyl(.56, .04, '#ffffff', 0, .6, 0, drum); kit.cyl(.57, .06, '#ffd23a', 0, .05, 0, drum);
    for (const sx of [-.3, .3]) { const st = kit.cyl(.025, .5, '#a0683f', sx, .66, .1, drum); st.rotation.z = sx * 2; }
    ctx.wall(-4.3, -4, -2.9, -2.6); ctx.prop(drum, 'music', { word: 'TROMME', x: -3.6, z: -2.4, h: 1.2, r: 1.5 });
    const bag = kit.mesh(kit.G.sph, kit.mat('#ff9a4a', { rough: 1 }), -5, .35, -1.2, .75, .4, .7, group);
    ctx.prop(bag, 'bench', { word: 'SITTESEKK', x: -5, z: -.4, h: .9, r: 1.5, sit: { y: .45, heading: Math.PI, dz: -.7 } });
    // A rocket hanging from the ceiling.
    const rocket = new T.Group(); rocket.position.set(3.2, 3.1, -1); group.add(rocket);
    kit.cyl(.008, .7, '#4a5257', 0, .1, 0, rocket); kit.mesh(kit.G.cyl, '#ffffff', 0, -.15, 0, .13, .5, .13, rocket).rotation.z = Math.PI / 2; kit.mesh(kit.G.cone, '#e03b3b', .35, -.15, 0, .13, .22, .13, rocket).rotation.z = -Math.PI / 2;
    ctx.prop(rocket, 'thing', { word: 'RAKETT', x: 3.2, z: -.2, h: 3.3, r: 1.5, anim: 'wobble', amp: .4, sound: 'whoosh', icon: '🚀' });
    // A train going round its track, a night lamp that puts stars on the wall, and a basket of balls.
    const track = kit.mesh(new T.TorusGeometry(1, .08, 6, 36), kit.mat('#8a5a3b'), 2.6, .03, 2.3, 1.5, .9, 1, group, false); track.rotation.x = Math.PI / 2;
    const train = new T.Group(); group.add(train); const cars = [];
    for (let i = 0; i < 3; i++) { const c = new T.Group(); c.userData.roams = .26; train.add(c); kit.box(.34, .2, .2, i ? ['#41a7f4', '#ffd23a'][i - 1] : '#e5373a', 0, .06, 0, c); if (!i) { kit.cyl(.05, .14, '#2b2b2b', .1, .26, 0, c); kit.box(.12, .14, .2, '#e5373a', -.1, .26, 0, c); } cars.push(c); }
    let trainSpeed = .7, ta = 0;
    ctx.prop(track, 'custom', { word: 'TOG', x: 2.6, z: 2.3, h: .6, r: 1.8, use: () => { ctx.sofia.act('reach', .5); trainSpeed = 2.6; sfx.train(); setTimeout(() => { trainSpeed = .7; }, 2000); } });
    const nl = new T.Group(); nl.position.set(3.2, 0, -4); group.add(nl);
    kit.box(.6, .55, .45, '#ffffff', 0, 0, 0, nl); const dome = kit.mat('#bfe0ff', { emissive: '#9fd0ff' }); kit.mesh(kit.G.sph, dome, 0, .7, 0, .18, .18, .18, nl);
    const starMat = kit.mat('#fff6c0', { emissive: '#fff0a0' }), stars = new T.Group(); stars.visible = false; group.add(stars);
    for (let i = 0; i < 18; i++) { const st = kit.mesh(kit.G.sph, starMat, -6 + (i * 2.3) % 12 + (i % 3) * .3, 2.3 + (i * 7 % 5) * .32, -D / 2 + .14, .06, .06, .01, stars, false); st.userData.p = i; }
    ctx.collide(3.2, -4, .4);
    ctx.prop(nl, 'custom', { word: 'NATTLAMPE', x: 3.2, z: -3.2, h: 1.1, r: 1.3, use: (p, fx) => { ctx.sofia.act('reach', .5); sfx.sparkle(); stars.visible = !stars.visible; dome.emissiveIntensity = stars.visible ? 1.5 : 0; starMat.emissiveIntensity = 1.6; fx.emote(p, stars.visible ? '⭐' : '🌙'); } });
    const balls = new T.Group(); balls.position.set(-5.6, 0, 2.6); group.add(balls);
    kit.cyl(.45, .5, '#a0683f', 0, 0, 0, balls, new T.CylinderGeometry(1, .85, 1, 16, 1, true)).material.side = T.DoubleSide;
    const bl = ['#e5373a', '#ffd23a', '#41a7f4', '#5ccf66'].map((c, i) => kit.ball(.16, c, Math.cos(i * 1.6) * .22, .5, Math.sin(i * 1.6) * .22, balls));
    ctx.collide(-5.6, 2.6, .5);
    ctx.prop(balls, 'custom', { word: 'BALLER', h: .9, r: 1.4, use: () => { ctx.sofia.act('reach', .5); bl.forEach((b, i) => setTimeout(() => { ctx.engine.poke(b, 'hop', { amp: 2.2 }); sfx.boing(); }, i * 120)); } });
    // Where the children play: the bed, the drum, the dinosaurs, the bean bag, the toy box, the train, the balls.
    const play = [
      { type: 'hop', x: 4.9, z: -2.2, every: .6, dur: 3.2, beat: (a, i) => { if (i % 2) sfx.boing(); ctx.engine.poke(bed, 'squash', { amp: .3 }); } },
      { type: 'act', x: -3.6, z: -2.4, h: 0, act: 'reach', actDur: .35, every: .45, dur: 3, beat: () => { sfx.pop(); ctx.engine.poke(drum, 'squash', { amp: .3 }); } },
      { type: 'act', x: -1, z: 2.4, h: 0, act: 'reach', every: 1.6, beat: (a, i) => { dinos.children.forEach((d, k) => setTimeout(() => ctx.engine.poke(d, 'hop', { amp: .6 }), k * 120)); if (i === 1) sfx.roar(); } },
      { type: 'sit', x: -5, z: -1.1, h: Math.PI, y: .45, dur: 5 },
      { type: 'act', x: 1.6, z: -2.6, h: 0, act: 'reach', every: 1.6, beat: () => ctx.engine.poke(lid, 'none', { dur: 1, fn: (o, k) => { o.rotation.x = -Math.sin(k * Math.PI) * 1.2; } }) },
      { type: 'act', x: 2.6, z: 3.5, h: 0, act: 'clap', every: 1.8, beat: () => { trainSpeed = 2.2; setTimeout(() => { trainSpeed = .7; }, 1200); } },
      { type: 'act', x: -5.6, z: 3.5, h: 0, act: 'hop', actDur: .5, every: 1.2, beat: () => bl.forEach(b => ctx.engine.poke(b, 'hop', { amp: 1.2 })) },
    ];
    let t = 0;
    return { ...R.info, play, update(dt) {
      R.tick(); t += dt; rocket.rotation.y = Math.sin(t * .6) * .5;
      ta += dt * trainSpeed; cars.forEach((c, i) => { const a = ta - i * .42; c.position.set(2.6 + Math.cos(a) * 1.5, .04, 2.3 + Math.sin(a) * .9); c.rotation.y = -Math.atan2(Math.cos(a) * .9, -Math.sin(a) * 1.5); });
      if (stars.visible) starMat.emissiveIntensity = 1.2 + Math.sin(t * 3) * .4;
    } };
  },
};

// ---------- Vilde's room ----------
// Pink and white: her bed, a doll's house, her teddy, a piano, a little table laid for a tea party with two chairs, and a mirror.
export const VILDE_INSIDE = {
  id: 'vilde_inne', name: 'HOS VILDE', interior: true, outer: 'vilde', hello: 'Rommet til Vilde! Trykk på tingene.',
  build(ctx) {
    const { T, kit, group } = ctx, R = room(ctx, { floor: '#d8b48a', wall: '#fde6ef', side: '#f9d6e3', trim: '#ffffff', doorCol: '#ffffff', windows: [[-1.6], [3.4, 1.6]], curtain: '#ff8ac0', paper: ['hearts', '#f58cb8'] }), D = R.D;
    kit.poster(group, 'VILDE', 1.8, .55, 1, 2.9, -D / 2 + .16, { bg: '#ff8ac0', fg: '#ffffff' });
    // Her bed, with a pink duvet and hearts: jump on it.
    const bed = new T.Group(); bed.position.set(5.1, 0, -2.7); group.add(bed);
    kit.box(2, .45, 3.2, '#ffffff', 0, 0, 0, bed); kit.box(1.9, .28, 3, '#fff6fa', 0, .45, 0, bed); kit.box(1.95, .2, 2, '#ff8ac0', 0, .72, .45, bed); kit.box(1.2, .22, .6, '#ffffff', 0, .76, -1.05, bed); kit.box(2.1, 1.3, .15, '#ffffff', 0, 0, -1.6, bed);
    for (let i = 0; i < 3; i++) kit.ball(.12, '#e5373a', -.5 + i * .5, .93, .5 + (i % 2) * .4, bed);
    ctx.wall(4, -4.5, 6.2, -1.1);
    ctx.prop(bed, 'custom', { word: 'SENG', x: 5.1, z: -.6, h: 1.3, r: 1.8, use: async () => { const s = ctx.sofia; ctx.engine.setInput(false); s.pos.set(5.1, 0, -2.2); s.heading = Math.PI; for (let i = 0; i < 4; i++) { s.act('hop', .5); sfx.boing(); ctx.engine.poke(bed, 'squash', { amp: .4 }); await wait(500); } s.pos.set(5.1, 0, -.6); ctx.engine.setInput(true); } });
    // The doll's house: a little red house on a stand, with windows that light up.
    const dh = new T.Group(); dh.position.set(-4.4, 0, -3.5); group.add(dh);
    kit.box(1.8, .6, .9, '#ffffff', 0, 0, 0, dh); kit.box(1.5, 1.1, .8, '#b8382e', 0, .6, 0, dh);
    const rf = kit.mesh(kit.prism, '#3b3f44', 0, 1.7, 0, .95, .6, 1.75, dh); rf.rotation.y = Math.PI / 2;
    const glow = kit.mat('#fff4cc', { emissive: '#ffd27a' }), lit = [];
    for (const [x, y] of [[-.4, .85], [.4, .85], [-.4, 1.35], [.4, 1.35]]) lit.push(kit.box(.3, .3, .02, glow, x, y, .41, dh));
    ctx.wall(-5.4, -4.5, -3.4, -2.9);
    let lightOn = false;
    ctx.prop(dh, 'custom', { word: 'DUKKEHUS', x: -4.4, z: -2.5, h: 2.3, r: 1.8, use: (p, fx) => { ctx.sofia.act('reach', .5); sfx.tap(); lightOn = !lightOn; glow.emissiveIntensity = lightOn ? 1.4 : 0; fx.emote(p, lightOn ? '💡' : pick(['👧', '🐱', '🛏️'])); } });
    // Her teddy on the floor: a hug.
    const ted = new T.Group(); ted.position.set(-1.6, 0, -3.4); group.add(ted);
    kit.mesh(kit.G.sph, '#b9824a', 0, .32, 0, .3, .33, .26, ted); kit.mesh(kit.G.sph, '#b9824a', 0, .78, 0, .22, .21, .2, ted); for (const sx of [-.15, .15]) { kit.mesh(kit.G.sph, '#b9824a', sx, .98, 0, .08, .08, .05, ted); kit.mesh(kit.G.sph, '#b9824a', sx * 1.6, .35, -.1, .1, .1, .1, ted); }
    kit.mesh(kit.G.sph, '#f2d7b5', 0, .74, -.18, .1, .08, .06, ted); kit.ball(.025, '#1c1c22', .07, .84, -.18, ted); kit.ball(.025, '#1c1c22', -.07, .84, -.18, ted); kit.box(.3, .06, .05, '#ff8ac0', 0, .58, -.2, ted);
    ctx.prop(ted, 'custom', { word: 'BAMSE', x: -1.6, z: -2.6, h: 1.2, r: 1.5, use: (p, fx) => { ctx.sofia.act('reach', .8); sfx.pop(); ctx.engine.poke(ted, 'squash', { amp: .6 }); fx.emote(p, pick(['🧸', '❤️', '🤗'])); } });
    // A piano against the wall.
    const piano = new T.Group(); piano.position.set(1.8, 0, -3.8); group.add(piano);
    kit.box(2, 1.2, .6, '#ffffff', 0, 0, 0, piano); kit.box(2, .08, .4, '#ffffff', 0, .8, .4, piano);
    for (let i = 0; i < 8; i++) kit.box(.2, .04, .3, '#fbfbf7', -.84 + i * .24, .88, .45, piano); for (const i of [0, 1, 3, 4, 5]) kit.box(.12, .05, .18, '#1c1c22', -.72 + i * .24, .92, .38, piano);
    // A stool in front of it; a tap on the piano and she sits down and plays it (GAME.piano: a real keyboard on the screen).
    const stool = new T.Group(); stool.position.set(1.8, 0, -2.75); group.add(stool); kit.cyl(.32, .08, '#ff8ac0', 0, .46, 0, stool); kit.cyl(.05, .46, '#ffffff', 0, 0, 0, stool);
    ctx.wall(.7, -4.5, 2.9, -3.3);
    ctx.thing({ id: 'piano', x: 1.8, z: -2.2, r: 1.6, h: 1.6, sign: 'PIANO', emoji: '🎹', label: 'SPILLE', cls: 'pink', obj: piano, anim: 'wobble', action: () => GAME.piano({ x: 1.8, z: -2.75, heading: 0 }) });
    // The tea party: a little round table with cups, two chairs to sit on.
    const tea = new T.Group(); tea.position.set(-1.8, 0, 1.6); group.add(tea);
    kit.cyl(.7, .06, '#ffffff', 0, .55, 0, tea); kit.cyl(.08, .55, '#ffffff', 0, 0, 0, tea);
    const cups = []; for (const [x, z] of [[-.3, .2], [.3, .2], [0, -.3]]) { const c = new T.Group(); c.position.set(x, .61, z); tea.add(c); kit.cyl(.08, .1, '#ff8ac0', 0, 0, 0, c); kit.cyl(.09, .02, '#ffffff', 0, -.01, 0, c); cups.push(c); }
    const pot = new T.Group(); pot.position.set(.05, .61, -.05); tea.add(pot); kit.mesh(kit.G.sph, '#ffffff', 0, .13, 0, .15, .13, .15, pot); kit.box(.04, .04, .18, '#ffffff', .15, .15, 0, pot).rotation.z = .6;
    ctx.collide(-1.8, 1.6, .8);
    ctx.prop(tea, 'custom', { word: 'TESELSKAP', x: -1.8, z: 2.6, h: 1, r: 1.6, use: (p, fx) => { ctx.sofia.act('reach', .7); sfx.pop(); ctx.engine.poke(pot, 'wobble', { amp: .8 }); cups.forEach((c, i) => setTimeout(() => ctx.engine.poke(c, 'hop', { amp: .6 }), 200 + i * 150)); fx.emote(p, pick(['☕', '🫖', '🍪'])); } });
    for (const [x, rot] of [[-3.2, -Math.PI / 2], [-.4, Math.PI / 2]]) { // each faces the table
      const ch = new T.Group(); ch.position.set(x, 0, 1.6); ch.rotation.y = rot; group.add(ch);
      kit.box(.6, .06, .6, '#ffb3c8', 0, .42, 0, ch); kit.box(.6, .6, .06, '#ffb3c8', 0, .45, .28, ch); for (const [sx, sz] of [[-.25, -.25], [.25, -.25], [-.25, .25], [.25, .25]]) kit.box(.05, .42, .05, '#ffffff', sx, 0, sz, ch);
      ctx.collide(x, 1.6, .35);
      ctx.prop(ch, 'bench', { word: 'STOL', x, z: 2.4, h: .9, r: 1.2, sit: { y: .5, heading: rot, dz: -.8 } });
    }
    // A mirror: she spins in front of it.
    const mirror = new T.Group(); mirror.position.set(6.6, 0, .8); mirror.rotation.y = -Math.PI / 2; group.add(mirror);
    kit.box(1, 1.8, .08, '#ffffff', 0, .3, 0, mirror); kit.box(.8, 1.6, .02, kit.mat('#cfe7f5', { rough: .05, metal: .6 }), 0, .4, .05, mirror);
    ctx.prop(mirror, 'custom', { word: 'SPEIL', x: 5.8, z: .8, h: 2.2, r: 1.5, use: (p, fx) => { ctx.sofia.act('spin', 1); sfx.sparkle(); fx.emote({ x: ctx.sofia.pos.x, z: ctx.sofia.pos.z, h: 2.1 }, pick(['✨', '👑', '🎀'])); } });
    const rug = layRug(ctx, '#ffd0e6', 1.8, 1.4, 1.8, 1.2);
    ctx.prop(rug, 'custom', { word: 'TEPPE', h: .3, r: 1.6, use: () => { ctx.sofia.act('dance', 1.6); sfx.sparkle(); } });
    // The dress-up chest: a crown, then a pink tiara, then nothing, on Sofia's head (taken off when she leaves the room).
    const chest = new T.Group(); chest.position.set(4.6, 0, 2.9); group.add(chest);
    kit.box(1.2, .6, .7, '#b06ad9', 0, 0, 0, chest); kit.box(1.24, .08, .74, '#ffd23a', 0, .6, 0, chest); const lid = new T.Group(); lid.position.set(0, .68, -.35); chest.add(lid); kit.box(1.22, .1, .72, '#9a55c4', 0, 0, .35, lid);
    ctx.collide(4.6, 2.9, .6);
    const head = ctx.sofia.model.head, crown = new T.Group(), tiara = new T.Group(); crown.position.set(0, .14, .01); tiara.position.set(0, .12, -.02);
    const gold = kit.mat('#ffd23a', { metal: .5, rough: .3 }); kit.mesh(kit.G.cyl, gold, 0, 0, 0, .09, .05, .09, crown);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; kit.mesh(kit.G.cone, gold, Math.cos(a) * .08, .05, Math.sin(a) * .08, .025, .06, .025, crown); kit.ball(.012, '#e5373a', Math.cos(a) * .08, .085, Math.sin(a) * .08, crown); }
    const tm = kit.mesh(new T.TorusGeometry(.11, .012, 6, 18, Math.PI), kit.mat('#ff8ac0', { metal: .3, rough: .3 }), 0, 0, 0, 1, 1, 1, tiara); void tm; kit.ball(.025, '#bfe8ff', 0, .11, 0, tiara);
    let dress = 0;
    const dressUp = n => { head.remove(crown); head.remove(tiara); if (n === 1) head.add(crown); if (n === 2) head.add(tiara); };
    ctx.prop(chest, 'custom', { word: 'UTKLEDNING', x: 4.6, z: 3.8, h: 1, r: 1.5, anim: 'none', use: (p, fx) => {
      ctx.sofia.act('reach', .5); ctx.engine.poke(lid, 'none', { dur: 1, fn: (o, k) => { o.rotation.x = -Math.sin(k * Math.PI) * 1.2; } });
      dress = (dress + 1) % 3; setTimeout(() => { dressUp(dress); sfx.sparkle(); ctx.sofia.act('spin', .8); fx.emote({ x: ctx.sofia.pos.x, z: ctx.sofia.pos.z, h: 2.1 }, ['👋', '👑', '✨'][dress]); }, 400);
    } });
    // Fairy lights along the top of the back wall: on and off.
    const lights = new T.Group(); group.add(lights); const bulbs = [];
    for (let i = 0; i < 22; i++) { const x = -6.4 + i * 12.8 / 21, y = 3.55 - Math.abs(Math.sin(i * .9)) * .18, m = kit.mat(['#ffd23a', '#ff8ac0', '#7fc7ff', '#9be07a'][i % 4], { emissive: ['#ffd23a', '#ff8ac0', '#7fc7ff', '#9be07a'][i % 4] }); bulbs.push(m); kit.mesh(kit.G.sph, m, x, y, -D / 2 + .2, .06, .08, .06, lights, false); }
    kit.box(12.8, .012, .012, '#3a3f45', 0, 3.6, -D / 2 + .18, lights);
    let lightsOn = true; for (const m of bulbs) m.emissiveIntensity = .9;
    ctx.prop(lights, 'custom', { word: 'LYSSLYNGE', x: -3, z: -D / 2 + 1, h: 3.7, r: 1.6, spread: true, anim: 'none', use: (p, fx) => { sfx.tap(); lightsOn = !lightsOn; for (const m of bulbs) m.emissiveIntensity = lightsOn ? .9 : 0; fx.emote(p, lightsOn ? '✨' : '🌙'); } });
    // A music box on a little table: the lid opens, a ballerina turns and a tune plays.
    const mbT = new T.Group(); mbT.position.set(3.45, 0, -3.95); group.add(mbT); kit.cyl(.3, .7, '#ffffff', 0, 0, 0, mbT);
    const mbox = new T.Group(); mbox.position.y = .7; mbT.add(mbox); kit.box(.4, .18, .3, '#ff8ac0', 0, 0, 0, mbox);
    const ball2 = new T.Group(); ball2.position.y = .18; mbox.add(ball2); kit.mesh(kit.G.cone, '#ffd0e6', 0, .04, 0, .07, .12, .07, ball2); kit.cyl(.012, .1, '#f4cba9', 0, .1, 0, ball2); kit.ball(.028, '#f4cba9', 0, .22, 0, ball2); ball2.visible = false;
    ctx.collide(3.45, -3.95, .35);
    let mbT0 = -1; const TUNE = [784, 659, 698, 784, 1047, 988, 880, 784, 698, 659, 587, 523];
    ctx.prop(mbT, 'custom', { word: 'SPILLEDÅSE', x: 3.45, z: -3.1, h: 1.2, r: 1.3, use: (p, fx) => { if (mbT0 >= 0) return; ctx.sofia.act('reach', .5); mbT0 = 0; ball2.visible = true; TUNE.forEach((f, i) => setTimeout(() => sfx.piano(f * 2), i * 260)); setTimeout(() => fx.emote(p, '🩰'), 400); } });
    // Where the children play: the piano, the tea party, the teddy, the mirror, the rug, the doll's house, the bed.
    const SCALE = [523, 587, 659, 698, 784, 880];
    const play = [
      { type: 'sit', x: 1.8, z: -2.75, h: 0, y: .5, every: .38, dur: 5, beat: () => sfx.piano(SCALE[Math.floor(Math.random() * SCALE.length)]) },
      { type: 'sit', x: -3.2, z: 1.6, h: -Math.PI / 2, y: .5, every: 1.8, dur: 6, beat: () => ctx.engine.poke(pot, 'wobble', { amp: .5 }) },
      { type: 'sit', x: -.4, z: 1.6, h: Math.PI / 2, y: .5, every: 2.2, dur: 6, beat: () => cups.forEach(c => ctx.engine.poke(c, 'hop', { amp: .4 })) },
      { type: 'act', x: -1.6, z: -2.6, h: 0, act: 'reach', actDur: .8, every: 1.8, beat: () => ctx.engine.poke(ted, 'squash', { amp: .5 }) },
      { type: 'act', x: 5.7, z: .8, h: -Math.PI / 2, act: 'spin', actDur: 1, every: 1.6 },
      { type: 'act', x: 1.8, z: 1.4, h: Math.PI, act: 'dance', actDur: 2, every: 2.1 },
      { type: 'act', x: -4.4, z: -2.5, h: 0, act: 'reach', every: 1.6, beat: () => ctx.engine.poke(dh, 'wobble', { amp: .2 }) },
      { type: 'hop', x: 5.1, z: -2.2, every: .6, dur: 3, beat: (a, i) => { if (i % 2) sfx.boing(); ctx.engine.poke(bed, 'squash', { amp: .3 }); } },
    ];
    return {
      ...R.info, play,
      leave: () => dressUp(0), // the crown or tiara stays in the chest
      update(dt) { R.tick(); if (mbT0 >= 0) { mbT0 += dt; ball2.rotation.y += dt * 4; if (mbT0 > TUNE.length * .26 + .4) { mbT0 = -1; ball2.visible = false; } } },
    };
  },
};

// ---------- the kiosk at Lianvannet ----------
export const KIOSK_INSIDE = {
  id: 'kiosk', name: 'KIOSKEN', interior: true, outer: 'lianvannet', hello: 'Kiosken ved vannet. Vil du ha is?',
  build(ctx) {
    const { T, kit, group } = ctx, R = room(ctx, { floor: '#b98b5e', wall: '#eaf5fb', side: '#d7ebf7', trim: '#ffffff', doorCol: '#ffffff', stripe: '#3b8fd6', windows: [[-1.5, 2, 1.2]] }), D = R.D;
    // The counter with the ice-cream freezer.
    const ctr = new T.Group(); ctr.position.set(3.6, 0, -2.6); group.add(ctr);
    kit.box(4.2, 1, 1, '#ffffff', 0, 0, 0, ctr); kit.box(4.3, .08, 1.1, '#3b8fd6', 0, 1, 0, ctr);
    for (let i = 0; i < 6; i++) kit.cyl(.22, .12, ['#ff9ec4', '#fff3d2', '#8fd3ff', '#7b4a2c', '#7fd26b', '#ffd34d'][i], -1.6 + i * .64, 1.02, 0, ctr);
    kit.box(4.2, .5, .06, kit.mat('#cfeaf7', { rough: .05, opacity: .4 }), 0, 1.08, .5, ctr);
    kit.poster(group, 'IS', .9, .5, 3.6, 2.6, -D / 2 + .16, { bg: '#ff9ec4', fg: '#ffffff' }); kit.poster(group, 'KIOSK', 1.6, .5, 5.4, 2.6, -D / 2 + .16, { bg: '#b8382e', fg: '#ffffff' });
    ctx.wall(1.4, -3.2, 5.8, -2);
    ctx.thing({ id: 'ice', x: 3.6, z: -1.2, r: 2, h: 1.6, sign: 'ISKREM', emoji: '🍦', label: 'ISKREM', cls: 'pink', obj: ctr, anim: 'squash', action: () => { sfx.till(); snack(ctx, iceCream, '🍦'); setTimeout(() => GAME.bag.add('IS', 1, { x: 3.6, y: 1.3, z: -2.6 }), 2600); } });
    // The aquarium, with fish swimming.
    const aq = new T.Group(); aq.position.set(-4.6, 0, -3.8); group.add(aq);
    kit.box(2.2, .8, .9, '#6b4a35', 0, 0, 0, aq); kit.box(2.1, 1.1, .8, kit.mat('#7fd0ef', { rough: .1, opacity: .55 }), 0, .8, 0, aq); kit.box(2.1, .1, .8, '#e9d6a8', 0, .8, 0, aq);
    const fish = [0, 1, 2].map(i => { const f = new T.Group(); aq.add(f); kit.mesh(kit.G.sph, ['#ff8a2c', '#ffd34d', '#ff7aa8'][i], 0, 0, 0, .12, .08, .05, f); kit.mesh(kit.G.cone, ['#ff8a2c', '#ffd34d', '#ff7aa8'][i], .14, 0, 0, .06, .1, .03, f).rotation.z = Math.PI / 2; return f; });
    ctx.wall(-5.8, -4.5, -3.4, -3.3); ctx.prop(aq, 'fish', { word: 'FISK', x: -4.6, z: -2.8, h: 2, r: 1.8 });
    // Life jackets, a canoe on the wall, fishing rods, a bench, and the map of the lake.
    const vests = new T.Group(); group.add(vests); for (let i = 0; i < 3; i++) { kit.box(.6, .8, .2, '#ff8a2c', 1.2 + i * .8, 1.3, -D / 2 + .25, vests); kit.box(.5, .06, .21, '#1c1c22', 1.2 + i * .8, 1.5, -D / 2 + .27, vests); }
    ctx.prop(vests, 'thing', { word: 'REDNINGSVEST', x: 2, z: -3.4, h: 2, r: 1.6, anim: 'none', sound: 'whoosh', icon: '🦺' });
    const canoe = new T.Group(); canoe.position.set(-1.5, 3.45, -D / 2 + .5); group.add(canoe); kit.mesh(kit.G.sph, '#2f7fd6', 0, 0, 0, 2.2, .22, .36, canoe); kit.box(4.4, .05, .05, '#a0683f', 0, -.25, .3, canoe);
    ctx.prop(canoe, 'thing', { word: 'KANO', x: -1.5, z: -3.2, h: 3.4, r: 1.6, anim: 'wobble', amp: .3 });
    const rods = new T.Group(); rods.position.set(6.4, 0, -.6); group.add(rods); for (let i = 0; i < 3; i++) { const r = kit.cyl(.025, 2.4, '#6b4a35', i * .15, 0, 0, rods); r.rotation.z = -.15 - i * .05; kit.cyl(.07, .05, '#c9573f', i * .15 + .05, .6, .03, rods).rotation.x = Math.PI / 2; }
    ctx.prop(rods, 'thing', { word: 'FISKESTANG', x: 5.8, z: -.6, h: 2.2, r: 1.5, anim: 'wobble', icon: '🎣' });
    const D2 = decorate(ctx); D2.bench(-2.6, 1.4, 0);
    const map = kit.poster(group, 'LIANVANNET', 2.4, .9, -4.6, 2.85, -D / 2 + .16, { bg: '#7fd0ef', fg: '#1c3a5a' }); ctx.prop(map, 'thing', { word: 'KART', x: -4.6, z: -2.6, h: 3.2, r: 1.6, anim: 'wobble', amp: .3 });
    let t = 0;
    return { ...R.info, update(dt) { R.tick(); t += dt; fish.forEach((f, i) => { const a = t * (.6 + i * .2) + i * 2; f.position.set(Math.cos(a) * .7, .95 + i * .2 + Math.sin(t * 2 + i) * .05, Math.sin(a) * .2); f.rotation.y = Math.sin(a) > 0 ? Math.PI : 0; }); } };
  },
};

// ---------- the barn ----------
// The cow and the horse (28 November 2026, rounder than they were): bodies of stretched balls, legs with hooves, heads with a muzzle,
// ears and eyes, the cow's horns, spots, udder and a tail with a tuft; the horse's mane and tail. b: the part that bounces when tapped;
// head: the part that nods.
function cow(kit, T) {
  const g = new T.Group(), b = new T.Group(); g.add(b); const W = kit.mat('#fbf8f0'), K = kit.mat('#2b2b2b'), P = kit.mat('#f2b8c6');
  kit.mesh(kit.G.sph, W, 0, 1.05, 0, .85, .45, .42, b);
  for (const [x, y, z, s] of [[-.3, 1.25, .36, .22], [.35, .95, .37, .18], [.1, 1.2, -.36, .2], [-.45, .95, -.35, .16], [.5, 1.3, 0, .15]]) kit.mesh(kit.G.sph, K, x, y, z, s, s * .8, .07, b);
  for (const [x, z] of [[-.5, -.22], [.5, -.22], [-.5, .22], [.5, .22]]) { kit.mesh(kit.G.cyl, W, x, .35, z, .09, .7, .09, b); kit.mesh(kit.G.cyl, K, x, .05, z, .1, .1, .1, b); }
  kit.mesh(kit.G.sph, P, -.2, .62, 0, .16, .1, .14, b);
  const tail = new T.Group(); tail.position.set(-.82, 1.2, 0); b.add(tail); kit.mesh(kit.G.cyl, W, 0, -.25, 0, .025, .5, .025, tail); kit.mesh(kit.G.sph, K, 0, -.52, 0, .06, .08, .06, tail);
  const head = new T.Group(); head.position.set(.88, 1.3, 0); b.add(head);
  kit.mesh(kit.G.sph, W, .1, 0, 0, .26, .24, .22, head); kit.mesh(kit.G.sph, P, .32, -.1, 0, .14, .12, .17, head);
  for (const sz of [-1, 1]) { kit.ball(.028, '#1c1c22', .37, -.08, sz * .06, head); kit.ball(.04, '#1c1c22', .22, .07, sz * .13, head); kit.mesh(kit.G.sph, W, 0, .1, sz * .3, .12, .05, .07, head); kit.mesh(kit.G.cone, kit.mat('#e9dcc2'), .05, .25, sz * .14, .04, .16, .04, head).rotation.x = sz * -.4; }
  return { g, b, head, tail };
}
function horse(kit, T) {
  const g = new T.Group(), b = new T.Group(); g.add(b); const B = kit.mat('#8a5a3b'), M = kit.mat('#3b2a20');
  kit.mesh(kit.G.sph, B, 0, 1.25, 0, .82, .42, .36, b);
  for (const [x, z] of [[-.5, -.2], [.5, -.2], [-.5, .2], [.5, .2]]) { kit.mesh(kit.G.cyl, B, x, .5, z, .08, 1, .08, b); kit.mesh(kit.G.cyl, M, x, .05, z, .1, .1, .1, b); }
  const neck = new T.Group(); neck.position.set(.62, 1.45, 0); neck.rotation.z = -.55; b.add(neck);
  kit.mesh(kit.G.sph, B, 0, .35, 0, .18, .45, .17, neck); kit.mesh(kit.G.box, M, -.1, .4, 0, .08, .75, .1, neck);
  const head = new T.Group(); head.position.set(.05, .75, 0); head.rotation.z = 1.35; neck.add(head);
  kit.mesh(kit.G.sph, B, 0, .12, 0, .16, .32, .15, head); kit.mesh(kit.G.sph, kit.mat('#6b4430'), .02, .38, 0, .12, .1, .12, head);
  for (const sz of [-1, 1]) { kit.ball(.035, '#1c1c22', -.07, .06, sz * .14, head); kit.mesh(kit.G.cone, B, -.1, -.18, sz * .07, .05, .14, .04, head); }
  const tail = new T.Group(); tail.position.set(-.8, 1.4, 0); b.add(tail); kit.mesh(kit.G.sph, M, -.1, -.35, 0, .09, .4, .09, tail);
  return { g, b, head: neck, tail };
}
export const BARN_INSIDE = {
  id: 'laave', name: 'LÅVEN', interior: true, outer: 'gard', hello: 'Dyra i låven! Trykk på dem.',
  build(ctx) {
    const { T, kit, group } = ctx, R = room(ctx, { floor: '#c79f5c', straw: true, wall: '#b9784e', side: '#a8693f', trim: '#7a4a2c', doorCol: '#7a2a22' }), D = R.D;
    for (let x = -6.6; x < 7; x += .7) kit.box(.05, 4, .03, '#a5683f', x, 0, -D / 2 + .12, group);
    // Two stalls along the back: the cow and the horse.
    for (const x of [-3.2, 0, 3.2]) kit.box(.15, 1.3, 2.2, '#8a5a3b', x, 0, -3.3, group);
    ctx.wall(-3.4, -4.5, 3.4, -2.2);
    const C = cow(kit, T); C.g.position.set(-1.7, 0, -3.1); C.g.rotation.y = .25; group.add(C.g);
    const H = horse(kit, T); H.g.position.set(1.7, 0, -3.1); H.g.rotation.y = Math.PI - .25; group.add(H.g);
    ctx.prop(C.g, 'cow', { word: 'KU', x: -1.6, z: -1.6, h: 1.8, r: 1.8, hopObj: C.b });
    ctx.prop(H.g, 'horse', { word: 'HEST', x: 1.6, z: -1.6, h: 2.2, r: 1.8, hopObj: H.b });
    // Hay to jump in, the hens on their perch and their nest with eggs, a bucket, the ladder up to the hayloft.
    for (const [x, z, y] of [[-5.6, -3.6, 0], [-4.6, -3.6, 0], [-5.1, -3.6, .7]]) { const h = kit.box(1, .7, .8, '#e8c66a', x, y, z, group); ctx.prop(h, 'hay', { word: 'HØY', x: -5.1, z: -2.6, h: 1.6, r: 1.6 }); }
    ctx.wall(-6.2, -4.5, -4, -3.1);
    const perch = new T.Group(); perch.position.set(5.3, 0, -1); group.add(perch); kit.box(.08, 1.2, .08, '#8a5a3b', -.8, 0, 0, perch); kit.box(.08, 1.2, .08, '#8a5a3b', .8, 0, 0, perch); kit.box(1.8, .08, .08, '#8a5a3b', 0, 1.2, 0, perch);
    const hens = [-.4, .4].map((x, i) => { const g = new T.Group(); g.position.set(x, 1.24, 0); perch.add(g); kit.ball(.2, i ? '#c9573f' : '#fbf8f0', 0, .2, 0, g); kit.ball(.12, i ? '#c9573f' : '#fbf8f0', .15, .38, 0, g); kit.box(.05, .1, .05, '#e03b3b', .15, .52, 0, g); kit.box(.08, .04, .05, '#ffb020', .28, .36, 0, g); return g; });
    ctx.prop(perch, 'hen', { word: 'HØNE', x: 5.3, z: 0, h: 1.9, r: 1.6, hopObj: hens[0] });
    const nest = new T.Group(); nest.position.set(5.6, 0, 2.2); group.add(nest); kit.cyl(.5, .25, '#e8c66a', 0, 0, 0, nest); for (let i = 0; i < 3; i++) kit.mesh(kit.G.sph, '#fff6e6', -.15 + i * .15, .32, (i % 2) * .1, .08, .1, .08, nest);
    ctx.prop(nest, 'custom', { word: 'EGG', h: .8, r: 1.4, use: () => { ctx.sofia.act('sniff', .8); ctx.engine.poke(nest, 'squash', { amp: .4 }); sfx.animal('hone'); GAME.bag.add('EGG', 1, { x: 5.6, y: .6, z: 2.2 }); } });
    const bucket = new T.Group(); bucket.position.set(-.6, 0, .8); group.add(bucket); kit.cyl(.25, .4, '#9aa7b8', 0, 0, 0, bucket); kit.cyl(.22, .02, '#ffffff', 0, .38, 0, bucket);
    ctx.prop(bucket, 'thing', { word: 'BØTTE', h: .8, r: 1.3, icon: '🥛', anim: 'hop' });
    const ladder = new T.Group(); ladder.position.set(-6.6, 0, -1.2); ladder.rotation.z = -.15; group.add(ladder);
    for (const z of [-.3, .3]) kit.box(.08, 3.6, .08, '#a0683f', 0, 0, z, ladder); for (let y = .4; y < 3.6; y += .45) kit.box(.06, .06, .6, '#a0683f', 0, y, 0, ladder);
    ctx.prop(ladder, 'thing', { word: 'STIGE', x: -6, z: -1.2, h: 3, r: 1.5, anim: 'wobble', amp: .3, gesture: 'hop' });
    let t = 0;
    return { ...R.info, update(dt) { t += dt; C.head.rotation.z = -.1 + Math.sin(t * .8) * .15; H.head.rotation.z = -.55 + Math.sin(t * 1.1 + 1) * .1; C.tail.rotation.x = Math.sin(t * 2.3) * .4; H.tail.rotation.x = Math.sin(t * 1.7) * .3; hens.forEach((h, i) => { h.rotation.y = Math.sin(t * 1.5 + i * 2) * .5; }); } };
  },
};

// ---------- Dalgård ishall: the cloakroom and café ----------
export const RINK_INSIDE = {
  id: 'ishall_inne', name: 'ISHALLEN', interior: true, outer: 'ishall', hello: 'Varm kakao, skøyter og pokaler!',
  build(ctx) {
    const { T, kit, group } = ctx, R = room(ctx, { floor: '#5b6770', tiles: true, strips: .22, wall: '#e8eef2', side: '#dbe4ea', trim: '#2f5f8a', doorCol: '#2f5f8a', stripe: '#2f5f8a' }), D = R.D;
    // A big window onto the ice.
    const win = new T.Group(); group.add(win); kit.box(5.4, 2, .1, '#2f5f8a', 0, 1.3, -D / 2 + .12, win); kit.box(5, 1.7, .05, kit.mat('#f2fbff', { emissive: '#cfeaf7' }), 0, 1.45, -D / 2 + .18, win);
    for (let x = -2; x <= 2; x += 2) kit.box(.04, 1.7, .03, '#c62828', x, 1.45, -D / 2 + .21, win);
    ctx.prop(win, 'thing', { word: 'ISEN', x: 0, z: -3.4, h: 2.6, r: 1.8, anim: 'none', icon: '⛸️', sound: 'sparkle' });
    // Benches to sit on and put the skates on.
    const D2 = decorate(ctx); D2.bench(-3.6, .4, 0); D2.bench(.2, 1.6, 0);
    // The skate rack.
    const rack = new T.Group(); rack.position.set(-5, 0, -4.1); group.add(rack); kit.box(2.4, 1.8, .3, '#a0683f', 0, 0, 0, rack);
    for (let l = 0; l < 3; l++) for (let i = 0; i < 4; i++) { kit.box(.24, .2, .4, COLS[(i + l * 2) % 8], -.8 + i * .52, .2 + l * .55, .2, rack); kit.box(.3, .03, .04, '#c7d0d6', -.8 + i * .52, .1 + l * .55, .38, rack); }
    ctx.wall(-6.3, -4.5, -3.7, -3.8); ctx.prop(rack, 'thing', { word: 'SKØYTER', x: -5, z: -3.1, h: 2, r: 1.7, anim: 'squash', amp: .3, icon: '⛸️' });
    // Lockers, one with a door that opens.
    const lk = new T.Group(); lk.position.set(4.6, 0, -4.1); group.add(lk);
    for (let i = 0; i < 4; i++) kit.box(.55, 2, .5, '#3b8fd6', -.85 + i * .57, 0, 0, lk);
    const ld = new T.Group(); ld.position.set(-1.12, 0, .26); lk.add(ld); kit.box(.52, 1.9, .04, '#5aa8ee', .26, .05, 0, ld); kit.box(.04, .2, .04, '#d7dcdf', .45, 1, .03, ld);
    ctx.wall(3.4, -4.5, 5.8, -3.8); ctx.prop(lk, 'custom', { word: 'SKAP', x: 4.6, z: -3, h: 2.3, r: 1.8, use: (p, fx) => { ctx.sofia.act('reach', .5); ctx.engine.poke(ld, 'open'); sfx.door(); setTimeout(() => fx.emote(p, pick(['🧤', '🧣', '🏒', '🎒'])), 400); } });
    // The café counter: hot chocolate.
    const cafe = new T.Group(); cafe.position.set(4.6, 0, 2.3); group.add(cafe); kit.box(2.6, 1, .9, '#c98a4e', 0, 0, 0, cafe); kit.box(2.7, .08, 1, '#f4f1ea', 0, 1, 0, cafe);
    for (let i = 0; i < 3; i++) kit.cyl(.09, .18, '#ffffff', -.7 + i * .6, 1.04, 0, cafe); kit.box(.5, .7, .4, '#c62828', 1, 1.04, -.15, cafe);
    kit.sign('KAFÉ', 4.6, 2.95, { w: 1.6, h: .5, post: 1.7, bg: '#c62828', fg: '#ffffff', parent: group });
    ctx.collide(4.6, 2.3, 1.1);
    ctx.thing({ id: 'cocoa', x: 4.6, z: 1.2, r: 1.8, h: 1.6, sign: 'KAFÉ', emoji: '☕', label: 'KAKAO', cls: 'sun', obj: cafe, anim: 'squash', action: () => { sfx.till(); snack(ctx, cup, '☕'); } });
    // Trophies on a shelf.
    const tro = shelf(kit, group, -1.6, -4.1, 2.2, 1.4, .5, { levels: 1, col: '#2f5f8a' });
    const cups = new T.Group(); tro.add(cups); for (let i = 0; i < 3; i++) { kit.cyl(.12, .1, '#d9b45a', -.6 + i * .6, 1.26, 0, cups); kit.cyl(.16, .3, kit.mat('#ffd34d', { metal: .6, rough: .3 }), -.6 + i * .6, 1.36, 0, cups); }
    ctx.wall(-2.8, -4.5, -.4, -3.8); ctx.prop(tro, 'thing', { word: 'POKAL', x: -1.6, z: -3.1, h: 2, r: 1.6, anim: 'none', sound: 'sparkle', icon: '🏆' });
    // The ice machine, parked: it toots and rolls a little way.
    const zam = new T.Group(); zam.position.set(-3.6, 0, 2.9); group.add(zam);
    kit.box(2, .9, 1.1, '#ffffff', 0, .25, 0, zam); kit.box(2.02, .25, 1.12, '#2f5f8a', 0, .6, 0, zam); kit.box(.7, .7, .9, '#ffffff', -.4, 1.15, 0, zam); kit.box(.5, .4, .92, kit.mat('#9ccbe6', { rough: .2 }), -.4, 1.3, 0, zam);
    for (const [x, z] of [[-.7, .55], [.7, .55], [-.7, -.55], [.7, -.55]]) { const w = kit.cyl(.24, .14, '#2b2b2b', x, .24, z, zam); w.rotation.x = Math.PI / 2; w.position.y = .24; }
    ctx.collide(-3.6, 2.9, 1.1);
    ctx.prop(zam, 'custom', { word: 'ISMASKIN', h: 1.8, r: 2, use: (p, fx) => { sfx.engine(); setTimeout(() => sfx.engine(), 350); ctx.engine.poke(zam, 'none', { dur: 2.2, fn: (o, k, t, b) => { o.position.x = b.p.x + Math.sin(k * Math.PI) * 1.2; o.position.y = Math.abs(Math.sin(t * 20)) * .02; } }); fx.emote(p, '🧊'); } });
    return { ...R.info, update: R.tick };
  },
};

// ---------- the rocket base: the control room ----------
export const CONTROL_INSIDE = {
  id: 'kontroll', name: 'KONTROLLROMMET', interior: true, outer: 'rakettbasen', hello: 'Trykk på den røde knappen!',
  build(ctx) {
    const { T, kit, group } = ctx, R = room(ctx, { floor: '#3b4656', tiles: true, strips: .2, wall: '#dfe6ee', side: '#cfd8e2', trim: '#3b6fd6', doorCol: '#3b6fd6' }), D = R.D;
    // The big screen: stars and the earth; it counts down when the red button is pressed.
    const sc = document.createElement('canvas'); sc.width = 512; sc.height = 256; const st = new T.CanvasTexture(sc); st.colorSpace = T.SRGBColorSpace;
    let count = '';
    function drawScreen(t) {
      const q = sc.getContext('2d'); q.fillStyle = '#0f1638'; q.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 40; i++) { q.fillStyle = `rgba(255,255,255,${.4 + .6 * Math.abs(Math.sin(t * 2 + i))})`; q.fillRect((i * 97) % 512, (i * 53) % 256, 2, 2); }
      q.fillStyle = '#3b8fd6'; q.beginPath(); q.arc(400, 190, 70, 0, Math.PI * 2); q.fill(); q.fillStyle = '#5fae36'; q.beginPath(); q.arc(380, 175, 28, 0, Math.PI * 2); q.fill();
      if (count) { q.fillStyle = '#ffffff'; q.font = '900 150px ui-rounded, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(count, 200, 130); }
      st.needsUpdate = true;
    }
    kit.box(5, 2.4, .1, '#1c1c22', 0, 1.1, -D / 2 + .13, group); kit.mesh(new T.PlaneGeometry(4.7, 2.15), new T.MeshBasicMaterial({ map: st }), 0, 2.3, -D / 2 + .19, 1, 1, 1, group, false);
    // Two desks with screens and blinking buttons. The planet game is at the middle one.
    const lights = [];
    const desk = (x, z, rot) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = rot; group.add(g); kit.box(2.4, .85, .9, '#9aa7b8', 0, 0, 0, g); const top = kit.box(2.4, .08, .9, '#3a4048', 0, .85, 0, g); top.rotation.x = -.2;
      for (const sx of [-.6, .6]) { kit.box(.8, .55, .06, '#1c1c22', sx, 1.05, -.35, g); kit.box(.7, .45, .02, kit.mat('#5be37a', { emissive: '#5be37a' }), sx, 1.1, -.31, g); }
      for (let i = 0; i < 6; i++) { const m = new T.MeshBasicMaterial({ color: COLS[i] }); kit.mesh(kit.G.box, m, -.9 + i * .36, .92, .15, .14, .06, .14, g, false); lights.push(m); }
      return g; };
    const d1 = desk(-3.2, -1.8, .3), d2 = desk(3.2, -1.8, -.3);
    ctx.collide(-3.2, -1.8, 1.2); ctx.collide(3.2, -1.8, 1.2);
    ctx.thing({ id: 'mission', x: -3, z: -.6, r: 1.9, h: 1.6, sign: 'OPPDRAG', emoji: '🚀', label: 'FLY', cls: 'pink', obj: d1, anim: 'squash', action: () => GAME.play('rakett') });
    ctx.prop(d2, 'thing', { word: 'SKJERM', x: 3, z: -.6, h: 1.6, r: 1.8, anim: 'none', sound: 'coin', icon: '🛰️' });
    // The big red button.
    const btn = new T.Group(); btn.position.set(0, 0, .4); group.add(btn); kit.cyl(.35, 1, '#d7dcdf', 0, 0, 0, btn); kit.cyl(.42, .06, '#ffd34d', 0, 1, 0, btn); const red = kit.cyl(.28, .14, kit.mat('#e03b3b', { emissive: '#e03b3b' }), 0, 1.04, 0, btn);
    ctx.collide(0, .4, .5);
    let counting = false;
    ctx.prop(btn, 'custom', { word: 'KNAPP', h: 1.6, r: 1.5, use: async (p, fx) => {
      if (counting) return; counting = true; ctx.sofia.act('reach', .5); ctx.engine.poke(red, 'none', { dur: .4, fn: (o, k, t, b) => { o.position.y = b.p.y - Math.sin(k * Math.PI) * .08; } }); sfx.tap();
      for (const n of ['3', '2', '1']) { count = n; sfx.ladder(+n); say(n); await wait(900); }
      count = '🚀'; sfx.launch(); fx.emote(p, '🚀', 2000); GAME.ui.confetti(30); await wait(1600); count = ''; counting = false;
    } });
    // A globe, a space suit, a telescope, a moon rock, and the planets hanging over it all.
    const globe = new T.Group(); globe.position.set(-5.4, 0, 1); group.add(globe); kit.cyl(.06, .9, '#a0683f', 0, 0, 0, globe); kit.cyl(.3, .06, '#a0683f', 0, 0, 0, globe);
    const earth = new T.Group(); earth.position.y = 1.3; globe.add(earth); kit.ball(.42, '#3b8fd6', 0, 0, 0, earth); for (let i = 0; i < 4; i++) kit.mesh(kit.G.ico, kit.mat('#5fae36', { flat: true }), Math.cos(i * 1.7) * .32, Math.sin(i) * .25, Math.sin(i * 1.7) * .32, .16, .14, .1, earth);
    ctx.collide(-5.4, 1, .5); ctx.prop(globe, 'custom', { word: 'JORDA', h: 2, r: 1.5, use: () => { ctx.sofia.act('reach', .5); ctx.engine.poke(earth, 'spin', { dur: 1.4 }); sfx.whoosh(); } });
    const suit = new T.Group(); suit.position.set(5.6, 0, .6); group.add(suit);
    kit.box(.6, .8, .4, '#f4f6f8', 0, .7, 0, suit); for (const sx of [-.17, .17]) kit.box(.2, .7, .25, '#f4f6f8', sx, 0, 0, suit); for (const sx of [-.42, .42]) kit.box(.18, .65, .2, '#f4f6f8', sx, .8, 0, suit);
    kit.ball(.3, '#f4f6f8', 0, 1.75, 0, suit); kit.mesh(kit.G.sph, kit.mat('#ffd34d', { metal: .7, rough: .2 }), 0, 1.76, .12, .22, .18, .2, suit); kit.box(.3, .1, .05, '#3b6fd6', 0, 1.25, .21, suit);
    ctx.collide(5.6, .6, .5); ctx.prop(suit, 'thing', { word: 'ROMDRAKT', h: 2.3, r: 1.5, icon: '👩‍🚀', anim: 'wobble', amp: .4 });
    const tele = new T.Group(); tele.position.set(-1.8, 0, 2.8); group.add(tele);
    for (const a of [0, 2.1, 4.2]) { const l = kit.box(.05, 1.2, .05, '#3a4048', Math.cos(a) * .2, 0, Math.sin(a) * .2, tele); l.rotation.set(Math.sin(a) * .2, 0, -Math.cos(a) * .2); }
    const tube = kit.cyl(.12, 1.2, '#f4f6f8', 0, 1, 0, tele); tube.rotation.z = .9; tube.position.set(.3, 1.4, 0);
    ctx.prop(tele, 'thing', { word: 'TELESKOP', h: 2, r: 1.4, icon: '✨', anim: 'wobble', amp: .5, sound: 'sparkle' });
    const rockCase = new T.Group(); rockCase.position.set(2, 0, 2.8); group.add(rockCase); kit.box(.7, .9, .7, '#9aa7b8', 0, 0, 0, rockCase); kit.box(.6, .55, .6, kit.mat('#cfeaf7', { rough: .05, opacity: .35 }), 0, .9, 0, rockCase); kit.mesh(kit.G.ico, kit.mat('#b9b5ad', { flat: true }), 0, 1.05, 0, .18, .14, .16, rockCase);
    ctx.collide(2, 2.8, .45); ctx.prop(rockCase, 'thing', { word: 'MÅNESTEIN', h: 1.7, r: 1.4, icon: '🌕', anim: 'none', sound: 'star' });
    const mobile = new T.Group(); mobile.position.set(0, 3.6, -1.2); group.add(mobile); kit.box(3, .04, .04, '#c7d0d6', 0, 0, 0, mobile);
    [['#ff8a2c', .3], ['#e8d7a6', .22], ['#3b8fd6', .26], ['#c9573f', .18]].forEach(([c, r], i) => { const x = -1.3 + i * .87; kit.box(.02, .5, .02, '#c7d0d6', x, -.5, 0, mobile); kit.ball(r, c, x, -.6, 0, mobile); });
    ctx.prop(mobile, 'custom', { word: 'PLANETER', x: 0, z: .6, h: 3.6, r: 1.4, use: () => { mSpin = 3; sfx.sparkle(); setTimeout(() => { mSpin = .2; }, 2000); } });
    let t = 0, mSpin = .2;
    return { ...R.info, update(dt) { R.tick(); t += dt; mobile.rotation.y += dt * mSpin; if (Math.floor(t * 4) !== Math.floor((t - dt) * 4)) { lights.forEach((m, i) => m.color.set(Math.random() < .5 ? COLS[i % 8] : '#2a2f3a')); drawScreen(t); } } };
  },
};

// ---------- the garage at home: the showroom ----------
// Sofia's own car stands on a turntable in the middle, turning slowly. Round it, every ride from the car game stands on its own pedestal as a
// little model, with its name: the ones she has in colour, the ones she has not yet in grey, with what they cost or how to get them. Tap one
// and the car becomes it (or, if she has the stars, buy it). The paint is on the shelf over the models: tap a tin and the car is painted.
// The workbench has the rest (the rainbow trail, the bubbles, the horn, the hover car) in the garage menu.
const GARAGE_RIDES = ['car', 'taxi', 'cat', 'dog', 'duck', 'pig', 'rocket', 'unicorn', 'tractor', 'firetruck', 'balloon', 'trex', 'spider', 'pram', 'sleigh', 'andebil', 'badeand'];
export const GARAGE_INSIDE = {
  id: 'garasje', name: 'GARASJEN', interior: true, outer: 'hjem', exitAt: 'garageExit', hello: 'Trykk på en modell, så blir bilen den! Malingen står på hylla.',
  build(ctx) {
    const { T, kit, group } = ctx, R = room(ctx, { floor: '#b4b8bc', tiles: true, strips: .2, wall: '#dfe2e4', side: '#d3d7da', trim: '#5a3d2b', doorCol: '#f3ede0', stripe: '#ffd34d', garage: true }), D = R.D;
    const s = ctx.sofia;
    // The turntable with the car on it.
    const TT = { x: 0, z: .5 }, table = new T.Group(); table.position.set(TT.x, 0, TT.z); group.add(table);
    kit.cyl(2.65, .05, '#6a6f74', 0, -.02, 0, table); kit.cyl(2.5, .052, '#7d8287', 0, -.02, 0, table);
    for (let i = 0; i < 8; i++) { const b = kit.box(.12, .055, 2.4, '#ffd34d', 0, -.02, 0, table); b.rotation.y = i * Math.PI / 8; }
    ctx.collide(TT.x, TT.z, 2.6);
    ctx.prop(table, 'custom', { word: 'BIL', h: 1.8, r: 3.2, use: (p, fx) => { s.act('reach', .5); GAME.honk?.(); fx.emote(p, '✨'); } });
    // The pedestals: nine along the back, six down the right, and two in front (she steps up to those from behind).
    const spots = [...Array.from({ length: 9 }, (_, i) => [-5.6 + i * 10.6 / 8, -3.55, 0]), ...[-2, -.84, .32, 1.48, 2.64, 3.8].map(z => [5.95, z, -.8]), [.9, 4, 0, true], [2.6, 4, 0, true]];
    const peds = GARAGE_RIDES.map((id, i) => {
      const [x, z, rot, front0] = spots[i], u = UNLOCKS[id], ped = new T.Group(); ped.position.set(x, 0, z); ped.rotation.y = rot; group.add(ped); // the name in front of it; in the row along the wall to the left of it, where the next model does not hide it
      const sign = new T.Group(); if (rot) { sign.rotation.y = -rot; sign.position.set(-1.15, 0, -.45).applyAxisAngle(new T.Vector3(0, 1, 0), -rot); } ped.add(sign);
      kit.cyl(.56, .5, '#f4f1ea', 0, 0, 0, ped); kit.cyl(.6, .06, '#5a3d2b', 0, .5, 0, ped);
      const ring = kit.mesh(kit.G.torus, kit.mat('#ffd34d', { emissive: '#ffd34d' }), 0, .6, 0, .62, .62, .62, ped, false); ring.rotation.x = Math.PI / 2;
      const c = document.createElement('canvas'); c.width = 512; c.height = 200; const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
      const lab = kit.mesh(new T.PlaneGeometry(1.28, .5), new T.MeshBasicMaterial({ map: tex, transparent: true }), 0, .37, .81, 1, 1, 1, sign, false); lab.rotation.x = -.75;
      kit.box(1.24, .28, .12, '#5a3d2b', 0, 0, .72, sign);
      const stand = new T.Group(); stand.position.y = .56; ped.add(stand);
      ctx.collide(x, z, .62);
      const front = front0 ? [x, z - 1.15] : rot ? [x - 2, z + .45] : [x, z + 1.15], P = { id, u, ped, ring, c, tex, stand, model: null, locked: null, at: { pos: ped.position, h: 2.1 } };
      ctx.thing({ id: 'ride_' + id, x: front[0], z: front[1], r: 1.3, h: 1.8, emoji: u.emoji, cls: 'sun', obj: ped, anim: 'squash', glow: .6,
        label: () => (SAVE.ride === id ? '✔️ ' : has(id) ? '' : '🔒 ') + u.name, action: () => GAME.chooseRide(id, P.at) });
      return P;
    });
    function label(P) {
      const q = P.c.getContext('2d'), u = P.u, on = SAVE.ride === P.id, mine = has(P.id);
      q.clearRect(0, 0, 512, 200); q.fillStyle = on ? '#fff3b0' : '#fffdf6'; q.beginPath(); q.roundRect ? q.roundRect(6, 6, 500, 188, 30) : q.rect(6, 6, 500, 188); q.fill();
      q.strokeStyle = on ? '#e0a800' : '#d9c9a6'; q.lineWidth = 8; q.stroke(); q.textAlign = 'center'; q.textBaseline = 'middle';
      const fit = (t, size, weight, y, col) => { let f = size; q.font = `${weight} ${f}px ui-rounded, sans-serif`; while (q.measureText(t).width > 470 && f > 20) { f -= 4; q.font = `${weight} ${f}px ui-rounded, sans-serif`; } q.fillStyle = col; q.fillText(t, 256, y); };
      fit(u.name, 84, 900, 70, mine ? '#5b4332' : '#8a8f96');
      fit(on ? '✔️ VALGT' : mine ? '' : u.price ? `🔒 ${u.price} ⭐` : '🔒 ' + u.how.toUpperCase(), 44, 800, 150, on ? '#3a9e80' : '#8a6c55');
      P.tex.needsUpdate = true;
    }
    function model(P) {
      const locked = !has(P.id); if (P.locked === locked) return; P.locked = locked;
      if (P.model) { P.stand.remove(P.model.group); }
      P.model = GAME.showModel(P.id, locked); if (!P.model) return;
      P.model.group.scale.setScalar(1.15); P.stand.add(P.model.group); P.model.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
    }
    // The paint: a tin for each colour and one for the KIWI paint, on a shelf over the models, each with its name on the shelf edge.
    kit.box(12.6, .08, .5, '#a0683f', 0, 2.22, -4.12, group); for (const x of [-5.8, 0, 5.8]) kit.box(.08, .4, .45, '#a0683f', x, 1.82, -4.12, group);
    const paints = [...CAR_COLOURS.map(([name, hex]) => ({ key: name, id: 'col_' + name, hex, name })), { key: 'kiwi', id: 'kiwi', hex: '#5fae36', name: 'KIWI' }];
    const tins = paints.map((pt, i) => {
      const x = -5.7 + i * .95, g = new T.Group(); g.position.set(x, 2.3, -4.12); group.add(g);
      const body = new T.MeshStandardMaterial({ color: '#9aa0a6', roughness: .5, metalness: .3 });
      kit.mesh(kit.G.cyl, body, 0, .19, 0, .2, .38, .2, g);
      if (pt.hex === 'rainbow') ['#e5373a', '#ff9a2e', '#ffd23a', '#5ccf66', '#41a7f4', '#8b6cf0'].forEach((c, k) => kit.mesh(kit.G.cyl, kit.mat(c), 0, .4 + k * .012, 0, .21, .012, .21, g));
      else kit.mesh(kit.G.cyl, kit.mat(pt.hex), 0, .41, 0, .21, .05, .21, g);
      if (pt.key === 'kiwi') kit.kiwiSign(g, .36, 0, .2, .205);
      const tag = kit.textTexture(pt.name, { w: 256, h: 80, size: 52, bg: '#fffdf6' }); kit.mesh(new T.PlaneGeometry(.82, .26), new T.MeshBasicMaterial({ map: tag }), x, 2.13, -3.86, 1, 1, 1, group, false);
      const ring = kit.mesh(kit.G.torus, kit.mat('#ffd34d', { emissive: '#ffd34d' }), 0, .03, 0, .27, .27, .27, g, false); ring.rotation.x = Math.PI / 2;
      ctx.prop(g, 'custom', { word: pt.name, x, z: -2.35, h: 2.9, r: 1.7, use: async (p, fx) => {
        s.act('reach', .5); ctx.engine.poke(g, 'hop', { amp: .5 });
        const ok = await GAME.chooseColour(pt.key, { pos: { x, y: 0, z: -3.9 }, h: 2.9 });
        if (ok) { const c = pt.hex === 'rainbow' ? null : pt.hex; for (let k = 0; k < 10; k++) fx.bit('drop', c || ['#e5373a', '#ffd23a', '#41a7f4'][k % 3], TT.x + (Math.random() - .5) * 3, 1.6, TT.z + (Math.random() - .5) * 2, { vy: 1 + Math.random(), size: .07, life: 1, g: -6, geom: 'ball', spin: 0 }); }
      } });
      return { pt, body, ring };
    });
    // The workbench, with a tool wall and a stack of tyres: the garage menu for everything else.
    const bench = new T.Group(); bench.position.set(-6.2, 0, -.2); group.add(bench);
    kit.box(.9, .9, 2.4, '#a0683f', 0, 0, 0, bench); kit.box(.95, .08, 2.5, '#c48a5a', 0, .9, 0, bench); kit.box(.5, .3, .7, '#e03b3b', 0, .98, .5, bench);
    kit.box(.06, 1.2, 2.4, '#c9a27a', -.42, 1.4, 0, bench);
    for (let i = 0; i < 4; i++) kit.box(.04, .5 - i * .05, .08, ['#5a6066', '#e03b3b', '#3b6fd6', '#ffd34d'][i], -.36, 1.75, -.8 + i * .5, bench);
    ctx.wall(-6.8, -1.5, -5.7, 1.1);
    ctx.thing({ id: 'tools', x: -5.2, z: -.2, r: 1.6, h: 1.6, emoji: '🔧', label: 'VERKTØY', cls: 'mint', obj: bench, anim: 'squash', action: () => GAME.garage() });
    const tyres = new T.Group(); tyres.position.set(-3, 0, 3.9); group.add(tyres);
    for (let i = 0; i < 3; i++) { const t = kit.mesh(new T.TorusGeometry(.38, .16, 8, 20), kit.mat('#2b2b2b'), 0, .16 + i * .3, 0, 1, 1, 1, tyres); t.rotation.x = Math.PI / 2; }
    ctx.collide(-3, 3.9, .55); ctx.prop(tyres, 'thing', { word: 'DEKK', h: 1.2, r: 1.3, anim: 'hop', sound: 'boing' });
    let key = '';
    function refresh() {
      const k = [SAVE.ride, SAVE.colour, SAVE.skin, Object.keys(SAVE.unlocked).sort().join(',')].join('|'); if (k === key) return; key = k;
      for (const P of peds) { model(P); label(P); P.ring.visible = SAVE.ride === P.id; }
      for (const t of tins) { const mine = has(t.pt.id); t.body.color.set(mine ? (t.pt.hex === 'rainbow' ? '#f4f1ea' : t.pt.hex) : '#9aa0a6'); t.ring.visible = t.pt.key === 'kiwi' ? SAVE.skin === 'kiwi' : SAVE.skin !== 'kiwi' && SAVE.colour === t.pt.hex; }
      ctx.engine.refreshNear();
    }
    refresh();
    let time = 0;
    return {
      ...R.info, showcar: { x: TT.x, z: TT.z, heading: -.6 },
      update(dt) { R.tick(); refresh(); time += dt; table.rotation.y += dt * .35; for (const P of peds) if (P.model) { P.model.spin.rotation.y = time * (SAVE.ride === P.id ? .9 : .35) + P.ped.position.x; P.model.tick?.(dt, time); grooveModel(P.model.group, 1.15, .7, .12); } },
    };
  },
};
