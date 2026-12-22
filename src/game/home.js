// Home: Herlofsons veg 3A, as the car game draws it (dark brown timber, a charcoal gable roof, white trims, a garage, a stone wall and
// a planted slope), with the car in the drive, the mailbox by the road, and Pusen the cat. Inside: the bed, the bathroom basin with
// the toothbrush, the kitchen table with four chairs (Sofia sits at it to eat, as in the other games), her PEG backpack beside her chair
// (PEG is its own meal, not a way to eat the food on the table), and the tooth-brushing chart on the wall that fills with stars.
import { el, clamp, wait, pick } from './util.js';

// The house and the garage (also seen at the end of the drive home).
function homeFacade(kit, T, g) {
  const H = kit.house(g, { x: 0, z: -6.2, w: 9, d: 6.5, h: 3.4, wall: '#5a3d2b', roof: '#585d66', trim: '#fbf7ee', door: '#2a2f33', windows: 2, roofH: 2.1 });
  const garage = kit.house(g, { x: 7.2, z: -6.4, w: 4.6, d: 6, h: 2.8, wall: '#5a3d2b', roof: '#585d66', windows: 0, chimney: false, roofH: 1.2 });
  garage.hinge.visible = false;
  // The garage door rolls up (poke 'roll'): a grey door with ribs.
  const gd = new T.Group(); gd.position.set(7.2, 0, -3.35); g.add(gd);
  kit.box(3.4, 2.3, .1, '#8d9399', 0, 0, 0, gd); for (let i = 0; i < 6; i++) kit.box(3.4, .04, .12, '#71777d', 0, .3 + i * .36, .02, gd);
  kit.box(3.5, 2.35, .05, '#2b2f33', 7.2, 0, -3.42, g);
  return { H, garage, gd };
}

// The garden round the house: the path to the door, the stone wall along the road, flowers, bushes, the apple tree, the bench, a ball,
// the trees round the edge and the lamps. The same at home (D: things to tap) and at the end of the drive home (drawn only), so they are
// there already when she arrives.
function homeGarden(kit, T, g, D = null) {
  const tree = D ? D.tree : (x, z, o) => kit.tree(g, x, z, o), flowers = D ? D.flowers : (x, z, n, sp, seed) => kit.flowers(g, x, z, n, sp, seed);
  const bush = D ? D.bush : (x, z, sc, c) => kit.bush(g, x, z, sc, c), lamp = D ? D.lamp : (x, z) => kit.lampPost(g, x, z), bench = D ? D.bench : (x, z, r) => kit.bench(g, x, z, r);
  kit.path(g, [[0, -2], [0, 3], [4.5, 4]], { w: 1.6, color: '#e2cfa3', y: .009 });
  // The stone wall along the road, with the planted slope above it.
  const stones = new T.Group(); g.add(stones);
  for (let x = -13; x <= 13; x += .9) if (x < 2.7 || x > 10.7) { kit.mesh(kit.G.ico, kit.mat('#9b968d', { flat: true }), x, .35, 9.75, .55, .4, .4, stones); }
  for (const [x, z] of [[-10, 8.3], [-7, 8.6], [-4, 8.2], [-1, 8.5], [11, 8.4]]) flowers(x, z, 7, 1.1, x);
  bush(-12, 7.5, 1.2); bush(12.5, 7.8, 1); bush(-5.8, -2.4, .9, '#4e9a46');
  // Garden: an apple tree, a bench, flowers by the door, a ball on the lawn.
  tree(-9, 1, { kind: 'apple', s: 1.25 });
  bench(-6.5, 3.5, .4);
  flowers(-2.4, -2.2, 6, .6, 2); flowers(2.4, -2.2, 6, .6, 5);
  const ball = kit.ball(.32, '#ff7aa8', -3, .32, 5, g); kit.ball(.325, '#ffffff', -3, .32, 5, g).scale.set(.33, .33, .1);
  // Trees round the edge (spruce and birch, as on Byåsen).
  for (let i = 0; i < 18; i++) { const x = -15 + i * 1.8; tree(x + (i % 2) * .6, -12 - (i % 3), { kind: i % 3 ? 'spruce' : 'birch', s: 1.3 + (i % 4) * .15 }); }
  for (const z of [-8, -3, 2, 6]) { tree(-15.5, z, { kind: 'spruce', s: 1.4 }); tree(15.5, z + 1, { kind: z % 2 ? 'birch' : 'spruce', s: 1.3 }); }
  lamp(-13, 4); lamp(12.6, 0);
  // At Christmas: the tree with its lights in the middle of the garden, a snowman, and the big present that has Santa's sleigh in it.
  let gift = null;
  if (kit.winter) (D ? D.snowman : (x, z, o) => kit.snowman(g, x, z, o))(2.7, 6.9, { rot: -.35, s: 1.05 });
  if (kit.christmas) {
    (D ? D.xmas : (x, z, o) => kit.christmasTree(g, x, z, o))(-4.9, 1.2, { s: 1.12 });
    if (!has('sleigh')) gift = kit.gift(g, -2.5, 3.3, 1.7, '#e2353f', '#ffd34d', .35);
  }
  return { stones, ball, gift };
}

export const HOME = {
  id: 'hjem', name: 'HJEM', emoji: '🏠', blurb: 'Huset, bilen og postkassen', open: () => true, lockText: () => '',
  carSpot: { x: 6.5, z: 2.2 }, arriveSpot: { x: 4.5, z: 2.6 }, view: { x: 2, z: -6 },
  // The drive goes from the road up to the garage door, through the gap in the stone wall.
  ground: { w: 140, d: 140, seed: 3, street: { x: 6.5, z: 2.2, x0: 4.5, x1: 9.1, top: -3.4, round: 0, flare: 1.5, color: '#b5ab9c' } },
  landmark(kit, T, g) { homeFacade(kit, T, g); kit.mailbox(g, -3.2, 9.3, 0); homeGarden(kit, T, g); },
  build(ctx) {
    const { T, kit, group } = ctx, D = decorate(ctx);
    kit.ground(group, { color: '#86c266', color2: '#a2d27b', ...this.ground });
    kit.streets(group, this.ground.street);
    const { H, garage, gd } = homeFacade(kit, T, group);
    ctx.wall(-4.5, -9.45, 4.5, -2.95); ctx.wall(4.9, -9.4, 9.5, -3.3);
    const { stones, ball, gift } = homeGarden(kit, T, group, D);
    if (gift) { ctx.collide(-2.5, 3.3, 1); ctx.thing({ id: 'gave', x: -2.5, z: 3.3, r: 2.2, h: 1.9, sign: 'GAVE', emoji: '🎁', label: 'ÅPNE', cls: 'pink', obj: gift.group, anim: 'none', when: () => !has('sleigh'), action: () => GAME.openPresent(gift) }); }
    let hopT = 2;
    ctx.wall(-14, 9.5, 2.9, 10.6); ctx.wall(10.5, 9.5, 14, 10.6); ctx.collide(-9, 1, .6);
    ctx.prop(ball, 'ball', { word: 'BALL', h: .7, r: 1.3 });
    // The mailbox by the road; its flag is up when there is a letter.
    const mb = kit.mailbox(group, -3.2, 9.3, 0); ctx.collide(-3.2, 9.3, .4);
    ctx.thing({ id: 'post', x: -3.2, z: 9.3, r: 2, h: 1.6, sign: 'POSTKASSE', emoji: '💌', label: 'POST', cls: 'pink', obj: mb.group, action: () => GAME.mailbox() });
    ctx.thing({ id: 'door', x: H.door.x, z: H.door.z - .4, r: 1.8, h: 2.4, sign: 'DØR', emoji: '🚪', label: 'GÅ INN', cls: 'sky', obj: H.group, anim: false, door: H.hinge, action: () => GAME.goIn(HOUSE) });
    ctx.thing({ id: 'garage', x: 7.2, z: -2.6, r: 2.2, h: 2.6, sign: 'GARASJE', emoji: '🔧', label: 'GARASJE', cls: 'mint', obj: garage.group, anim: false, pokes: [[gd, 'roll']], enter: { x: 7.2, z: -3.3 }, action: () => GAME.goIn(GARAGE_INSIDE) });
    ctx.prop(stones, 'thing', { word: 'MUR', x: -6, z: 10.2, h: .8, r: 1.6, anim: 'none', sound: 'tap', icon: '🐌', spread: true });
    // Pusen the cat lives here.
    if (!SAVE.party.includes('pusen') && !SAVE.guests?.includes('pusen')) ctx.npc('pusen', -3.5, 0, { wander: 3.5, talk: n => GAME.talkFriend('pusen', n) });
    return {
      spawn: { x: 0, z: -1.6, heading: Math.PI }, arrive: { x: 4.5, z: 2.6, heading: Math.PI }, exit: { x: H.door.x, z: H.door.z + .2, heading: Math.PI }, garageExit: { x: 7.2, z: -1.7, heading: Math.PI }, bounds: { x0: -14, x1: 14, z0: -10, z1: 9.6 }, car: { x: 6.5, z: 2.2, heading: 0 },
      camera: { dist: 14.5, height: 11.5 },
      update(dt, time) {
        // The present cannot wait: it gives a hop and a sparkle every few seconds until she opens it.
        if (gift && gift.group.visible && !gift.opening && (hopT -= dt) < 0) { hopT = 3.4; ctx.engine.poke(gift.group, 'hop', { amp: 1.1 }); ctx.engine.fx.emit('✨', -2.5, 1.8, 3.3, { n: 6, spread: 1.6, v: [0, 1.4, 0], g: 2.5, life: 1.3, size: .5 }); }
        mb.flag.rotation.z = GAME.hasLetter?.() ? 0 : -Math.PI / 2;
      },
    };
  },
};

// A chair for the table: a seat, four legs and a back. Local: the one sitting faces −z (as the models do), the back is at +z.
export function chair(kit, T, parent, x, z, heading, colour = '#f48fb1') {
  const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = heading; parent.add(g);
  kit.box(.62, .08, .62, colour, 0, .47, 0, g);
  for (const [lx, lz] of [[-.26, -.26], [.26, -.26], [-.26, .26], [.26, .26]]) kit.box(.06, .47, .06, '#a0683f', lx, 0, lz, g);
  kit.box(.62, .62, .07, colour, 0, .55, .28, g); kit.box(.07, .62, .07, '#a0683f', -.28, .55, .28, g); kit.box(.07, .62, .07, '#a0683f', .28, .55, .28, g);
  return g;
}

// Inside the house. One cosy room seen from the front, the front wall left out (as a doll's house).
export const HOUSE = {
  id: 'huset', name: 'HJEMME', interior: true, outer: 'hjem',
  build(ctx) {
    const { T, kit, group } = ctx;
    const W = 14, D = 9;
    kit.box(W, .1, D, kit.mat('#c99a6b', { rough: .8 }), 0, -.1, 0, group);
    for (let x = -W / 2 + .4; x < W / 2; x += .8) kit.box(.02, .012, D, '#b5875a', x, 0, 0, group);
    kit.box(W, 4, .2, '#f6e7d2', 0, 0, -D / 2, group); kit.box(.2, 4, D * .55, '#f3dcc6', -W / 2, 0, -D * .225, group); kit.box(.2, 4, D * .55, '#f3dcc6', W / 2, 0, -D * .225, group);
    // The front of the side walls is low (a doll's house); on the left a door out, on its hinge.
    kit.box(.2, 1.1, 1.95, '#f3dcc6', -W / 2, 0, 1.42, group); kit.box(.2, 1.1, .9, '#f3dcc6', -W / 2, 0, 4.05, group); kit.box(.2, 1.1, D * .45, '#f3dcc6', W / 2, 0, D * .275, group);
    kit.box(.26, 2.3, .14, '#fbf7ee', -W / 2, 0, 2.38, group); kit.box(.26, 2.3, .14, '#fbf7ee', -W / 2, 0, 3.62, group); kit.box(.26, .16, 1.38, '#fbf7ee', -W / 2, 2.25, 3, group);
    const exitDoor = new T.Group(); exitDoor.position.set(-W / 2, 0, 2.45); exitDoor.rotation.y = -Math.PI / 2; group.add(exitDoor);
    kit.box(1.1, 2.2, .1, '#8a5a3b', .55, 0, 0, exitDoor); kit.ball(.06, '#d9b45a', .95, 1.05, .08, exitDoor); kit.box(.7, .5, .02, '#a87452', .55, 1.3, .06, exitDoor);
    kit.box(W, .3, .25, '#fbf7ee', 0, 0, -D / 2 + .12, group);
    ctx.wall(-W / 2, -D / 2 - 1, W / 2, -D / 2 + .25); ctx.wall(-W / 2 - 1, -D / 2, -W / 2 + .25, D / 2); ctx.wall(W / 2 - .25, -D / 2, W / 2 + 1, D / 2);
    // The window, showing the sky outside (its colour follows the day).
    const sky = new T.MeshBasicMaterial({ color: '#9fd4ff' });
    const winG = new T.Group(); group.add(winG);
    kit.box(2.6, 1.8, .12, '#fbf7ee', 0, 1.4, -D / 2 + .1, winG); kit.mesh(new T.PlaneGeometry(2.3, 1.5), sky, 0, 2.3, -D / 2 + .18, 1, 1, 1, winG, false);
    kit.box(.08, 1.5, .1, '#fbf7ee', 0, 1.55, -D / 2 + .2, winG);
    const moon = kit.mesh(kit.G.sph, new T.MeshBasicMaterial({ color: '#fff6cc' }), .6, 2.6, -D / 2 + .2, .16, .16, .02, winG, false);
    ctx.prop(winG, 'custom', { word: 'VINDU', x: 0, z: -D / 2 + 1, h: 2.6, r: 1.8, use: (p, fx) => { ctx.engine.sofia.act('reach', .5); sfx.tap(); fx.emote(p, GAME.isNight() ? '🌙' : ctx.engine.look.last?.h >= 18 ? '🌇' : pick(['☀️', '🐦', '☁️'])); } });
    // The bed, back left: a frame, mattress, a pink duvet, a pillow and her teddy.
    const bed = new T.Group(); bed.position.set(-4.6, 0, -2.9); group.add(bed);
    kit.box(2.2, .45, 3.4, '#a0683f', 0, 0, 0, bed); kit.box(2.3, 1.3, .2, '#a0683f', 0, 0, -1.7, bed); kit.box(2.1, .3, 3.2, '#ffffff', 0, .45, 0, bed);
    const duvet = kit.box(2.14, .22, 2.2, '#f48fb1', 0, .72, .5, bed); kit.box(1.3, .25, .7, '#fffdf6', 0, .78, -1.15, bed);
    const teddy = new T.Group(); teddy.position.set(-5.4, .95, -3.8); group.add(teddy);
    kit.ball(.22, '#c98a4e', 0, .2, 0, teddy); kit.ball(.16, '#c98a4e', 0, .5, 0, teddy); for (const sx of [-1, 1]) { kit.ball(.06, '#c98a4e', sx * .12, .64, 0, teddy); kit.ball(.07, '#c98a4e', sx * .2, .25, .05, teddy); }
    kit.ball(.05, '#f0d2b0', 0, .47, .14, teddy);
    ctx.prop(teddy, 'toy', { word: 'BAMSE', x: -5, z: -2.2, h: 1.6, r: 2, anim: 'hop', icon: '❤️' });
    ctx.wall(-5.8, -4.6, -3.4, -1.1);
    ctx.thing({ id: 'bed', x: -4.6, z: -.6, r: 2.2, h: 1.4, sign: 'SENG', emoji: '🛏️', label: () => GAME.isEvening() ? 'SOVE' : 'HOPPE', cls: 'sky', obj: bed, anim: false, gesture: false, action: () => GAME.bed() });
    // At Christmas: a tree with lights and presents by the left wall, between the bed and the door.
    if (isChristmas()) { const tr = kit.christmasTree(group, -5.85, .65, { s: .56, snow: false }); ctx.prop(tr.group, 'jul', { word: 'JULETRE', x: -5.85, z: .65, h: 2.9, r: 2, star: tr.star }); ctx.collide(-5.85, .65, .85); }
    // The bathroom corner, back right: a basin, a mirror and a cup with the toothbrush.
    kit.box(2.8, .05, 2.4, '#d8eef5', 4.9, 0, -3.1, group);
    const basin = new T.Group(); group.add(basin);
    kit.box(1.4, .9, .8, '#fbf7ee', 4.9, 0, -4, basin); kit.box(1.1, .12, .6, '#e6f3f7', 4.9, .9, -4, basin);
    kit.cyl(.12, .3, '#7fd1c7', 5.4, 1, -4, basin); kit.cyl(.025, .45, '#f48fb1', 5.38, 1.1, -4, basin); kit.cyl(.03, .35, '#ffd34d', 5.45, 1.1, -3.98, basin);
    const mirror = new T.Group(); group.add(mirror);
    kit.box(1.3, 1.3, .06, '#fbf7ee', 4.9, 1.65, -4.4, mirror); kit.box(1.1, 1.1, .07, kit.mat('#dff3fb', { rough: .05 }), 4.9, 1.75, -4.38, mirror);
    ctx.wall(4, -4.6, 5.8, -3.5);
    ctx.thing({ id: 'brush', x: 4.9, z: -2.8, r: 2, h: 1.6, sign: 'TANNBØRSTE', emoji: '🪥', label: 'PUSS TENNER', cls: 'mint', obj: basin, anim: false, gesture: false, action: () => GAME.brush() });
    ctx.prop(mirror, 'custom', { word: 'SPEIL', x: 4.9, z: -3.2, h: 2.4, r: 1.8, use: (p, fx) => { const s = ctx.engine.sofia; s.face(4.9, -5); s.act('wave', 1.4); setTimeout(() => fx.emote({ x: s.pos.x, z: s.pos.z, h: 1.8 }, pick(['😊', '😄', '🥰'])), 400); sfx.sparkle(); } });
    // The tooth-brushing chart on the back wall: one star for each brushing in the streak (ten places).
    const chartC = document.createElement('canvas'); chartC.width = 512; chartC.height = 256; const chartT = new T.CanvasTexture(chartC); chartT.colorSpace = T.SRGBColorSpace;
    const chart = kit.mesh(new T.PlaneGeometry(2.4, 1.2), new T.MeshBasicMaterial({ map: chartT }), 2.9, 2.4, -D / 2 + .13, 1, 1, 1, group, false);
    ctx.prop(chart, 'custom', { word: 'TANNPUSS', x: 2.9, z: -D / 2 + 1, h: 2.8, r: 2, use: (p, fx) => { ctx.engine.poke(chart, 'squash', { amp: .4 }); sfx.star(); GAME.ui.toast(`🪥 ${SAVE.streak} på rad${SAVE.streak >= 10 ? ' 👑' : ''}`); } });
    let chartKey = '';
    function drawChart() {
      const n = SAVE.streak, key = n + '|' + SAVE.germ; if (key === chartKey) return; chartKey = key;
      const q = chartC.getContext('2d'); q.fillStyle = '#fffdf6'; q.fillRect(0, 0, 512, 256); q.strokeStyle = '#f48fb1'; q.lineWidth = 12; q.strokeRect(6, 6, 500, 244);
      q.fillStyle = '#5b4332'; q.font = '900 40px ui-rounded, sans-serif'; q.textAlign = 'center'; q.fillText('TANNPUSS', 256, 56);
      const inRow = n % 10, full = Math.floor(n / 10);
      for (let i = 0; i < 10; i++) { const x = 52 + (i % 5) * 102, y = 116 + Math.floor(i / 5) * 78; q.font = '52px sans-serif'; q.globalAlpha = i < inRow || (inRow === 0 && n > 0) ? 1 : .18; q.fillText('⭐', x, y + 18); }
      q.globalAlpha = 1; if (full) { q.font = '900 26px ui-rounded, sans-serif'; q.fillText('🏆 × ' + full, 450, 56); }
      if (SAVE.germ) { q.font = '50px sans-serif'; q.fillText('🦠', 60, 56); }
      chartT.needsUpdate = true;
    }
    // The kitchen table, front right: round, with four chairs. Sofia's is at the back, facing the room (and the camera), so her face shows
    // while she eats; the friends sit at the sides and the front. Her PEG backpack stands beside her chair.
    const TX = 2.6, TZ = 1.25, TOP = .85;
    const table = new T.Group(); table.position.set(TX, 0, TZ); group.add(table);
    kit.cyl(1.15, .08, '#e9c89a', 0, TOP - .08, 0, table); kit.cyl(1.17, .03, '#d9b483', 0, TOP - .11, 0, table); kit.cyl(.12, TOP - .08, '#a0683f', 0, 0, 0, table); kit.cyl(.5, .05, '#a0683f', 0, 0, 0, table);
    const seats = [{ x: TX, z: TZ - 1.4, heading: Math.PI }, { x: TX - 1.4, z: TZ, heading: -Math.PI / 2 }, { x: TX + 1.4, z: TZ, heading: Math.PI / 2 }, { x: TX, z: TZ + 1.4, heading: 0 }];
    const chairs = seats.map((c, i) => chair(kit, T, group, c.x, c.z, c.heading, ['#f48fb1', '#7fc7ff', '#ffd34d', '#7fd26b'][i]));
    ctx.collide(TX, TZ, 1.25); for (const c of seats) ctx.collide(c.x, c.z, .35);
    const peg = createPegBag(T); peg.bag.scale.setScalar(1.6); peg.bag.position.set(seats[0].x + .85, 0, seats[0].z + .15); peg.bag.rotation.y = .5; group.add(peg.bag); peg.bag.traverse(o => { if (o.isMesh) o.castShadow = true; });
    ctx.collide(peg.bag.position.x, peg.bag.position.z, .3);
    ctx.thing({ id: 'table', x: TX, z: TZ + .3, r: 2.3, h: 1.3, sign: 'BORD', emoji: '🍽️', label: 'SPISE', cls: 'sun', obj: table, anim: false, gesture: false, glow: 1.4, action: () => GAME.meal() });
    ctx.thing({ id: 'peg', x: peg.bag.position.x + .2, z: peg.bag.position.z + .3, r: 1.5, h: 1.2, sign: 'PEG', emoji: '🎒', label: 'PEG', cls: 'pink', obj: peg.bag, gesture: false, glow: .7, action: () => GAME.peg() });
    // A rug, a plant, a toy shelf with balls, a ceiling lamp.
    const rug = kit.mesh(kit.G.disc, kit.mat('#b98cf0', { rough: 1 }), -1.6, .015, .8, 2, 1.5, 1, group, false); rug.rotation.x = -Math.PI / 2;
    ctx.prop(rug, 'custom', { word: 'TEPPE', h: .3, r: 1.9, use: () => { const s = ctx.engine.sofia; s.act('spin', 1); sfx.whoosh(); } });
    // (The plant stands by the right wall, out of the way of the door.)
    const plant = new T.Group(); plant.position.set(6.2, 0, -1.1); group.add(plant);
    kit.cyl(.35, .6, '#d9784a', 0, 0, 0, plant); kit.mesh(kit.G.ico, kit.mat('#4e9a46', { flat: true }), 0, 1.1, 0, .6, .7, .6, plant);
    ctx.prop(plant, 'custom', { word: 'PLANTE', h: 1.6, r: 1.6, use: (p, fx) => { ctx.engine.sofia.act('reach', .6); ctx.engine.poke(plant, 'squash'); for (let i = 0; i < 6; i++) fx.bit('drop', '#7fc7ff', 6.2 + Math.random() * .4 - .2, 1.6, -1.1, { vy: -1, vx: 0, vz: 0, size: .04, life: .6, g: -6, geom: 'ball', spin: 0 }); fx.emote(p, '💧'); sfx.splash(); } });
    ctx.collide(6.2, -1.1, .5);
    kit.mesh(kit.G.ico, kit.mat('#5aa34a', { flat: true }), .25, 1.45, .1, .35, .4, .35, plant); kit.mesh(kit.G.ico, kit.mat('#6db552', { flat: true }), -.2, 1.35, -.15, .3, .35, .3, plant);
    // Painting: the easel in the front corner, and the latest picture in a frame on the wall over the bed.
    const easel = new T.Group(); easel.position.set(5.3, 0, 3.3); easel.rotation.y = -.55; group.add(easel);
    for (const sx of [-.45, .45]) { const l = kit.box(.07, 1.9, .07, '#a0683f', sx, 0, 0, easel); l.rotation.z = -sx * .18; }
    kit.box(.07, 1.7, .07, '#a0683f', 0, 0, -.35, easel).rotation.x = .25; kit.box(1.2, .06, .14, '#a0683f', 0, .75, .07, easel);
    const easelPic = new T.MeshBasicMaterial({ color: '#ffffff' }); kit.mesh(new T.PlaneGeometry(1.1, .82), easelPic, 0, 1.25, .08, 1, 1, 1, easel, false);
    for (const [c, x] of [['#e5373a', -.4], ['#41a7f4', -.25], ['#ffd23a', -.1]]) kit.cyl(.06, .08, c, x, .78, .12, easel);
    ctx.collide(5.3, 3.3, .5);
    ctx.thing({ id: 'easel', x: 4.6, z: 3.5, r: 1.7, h: 1.9, sign: 'STAFFELI', emoji: '🎨', label: 'MALE', cls: 'pink', obj: easel, anim: 'wobble', action: () => GAME.paint() });
    // The gallery: her five newest pictures in frames on the wall over the bed, three over two, the newest first. An empty frame says MAL!
    // (tap it: paint at the easel); tap a picture to see it big and keep it or take it down (GAME.viewPainting).
    const SPOTS = [[-6.25, 3.12], [-5, 3.12], [-3.75, 3.12], [-5.62, 2.2], [-4.37, 2.2]];
    const frames = SPOTS.map(([x, y], i) => {
      const f = new T.Group(); f.position.set(x, y, -D / 2 + .14); group.add(f);
      kit.box(1.1, .84, .06, '#a0683f', 0, -.42, 0, f); const pic = new T.MeshBasicMaterial({ color: '#ffffff' }); kit.mesh(new T.PlaneGeometry(.96, .72), pic, 0, 0, .04, 1, 1, 1, f, false);
      ctx.prop(f, 'custom', { word: 'BILDE', x, z: -D / 2 + 1.1, h: y + .4, r: 1.2, anim: 'none', use: () => { ctx.engine.poke(f, 'wobble', { amp: .3 }); GAME.viewPainting(i); } });
      return { f, pic };
    });
    const blank = () => kit.textTexture('MAL!', { w: 512, h: 384, size: 120, bg: '#ffffff', fg: '#d9c9a6' });
    const hang = () => {
      const list = SAVE.paintings || [];
      frames.forEach(({ f, pic }, i) => { pic.map?.dispose(); pic.map = list[i] ? paintingTexture(T, list[i]) : blank(); pic.needsUpdate = true; f.visible = i <= list.length; });
      easelPic.map?.dispose(); easelPic.map = list[0] ? paintingTexture(T, list[0]) : kit.textTexture('MAL ET BILDE!', { w: 512, h: 384, size: 64, bg: '#ffffff', fg: '#d9c9a6' }); easelPic.needsUpdate = true;
    };
    hang(); GAME.onPainting = hang;
    // A clock on the wall over the window that shows the time of the day, and curtains at the window.
    const clock = new T.Group(); clock.position.set(0, 3.55, -D / 2 + .16); group.add(clock);
    kit.mesh(kit.G.cyl, kit.mat('#fffdf6'), 0, 0, 0, .34, .06, .34, clock).rotation.x = Math.PI / 2; kit.mesh(kit.G.torus, kit.mat('#f48fb1'), 0, 0, .02, .34, .34, .34, clock);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; kit.box(.03, .06, .02, '#5b4332', Math.sin(a) * .27, Math.cos(a) * .27 - .03, .04, clock); }
    const hourH = new T.Group(), minH = new T.Group(); hourH.position.z = minH.position.z = .05; clock.add(hourH, minH);
    kit.box(.04, .17, .02, '#5b4332', 0, 0, 0, hourH); kit.box(.025, .25, .02, '#e5373a', 0, 0, 0, minH);
    ctx.prop(clock, 'custom', { word: 'KLOKKE', x: 0, z: -D / 2 + 1.2, h: 3.6, r: 1.8, use: (p, fx) => { ctx.engine.poke(clock, 'wobble'); sfx.tap(); GAME.ui.toast('🕰️ Klokka er ' + clockText(SAVE.t), 2200); } });
    for (const sx of [-1, 1]) { kit.box(.34, 1.95, .08, '#f48fb1', sx * 1.45, 1.25, -D / 2 + .2, group); kit.box(.36, .12, .1, '#d0668b', sx * 1.45, 2.9, -D / 2 + .22, group); }
    kit.box(3.3, .06, .06, '#a0683f', 0, 3.25, -D / 2 + .2, group);
    kit.box(2.4, 1.1, .6, '#a0683f', -1.4, 0, -4.1, group); kit.box(2.2, .06, .5, '#c48a5a', -1.4, .55, -4.05, group);
    ['#ff7aa8', '#ffd34d', '#7fc7ff', '#7fd26b'].forEach((c, i) => { const b = kit.ball(.16, c, -2.2 + i * .5, 1.27, -4.1, group); ctx.prop(b, 'toy', { word: 'BALL', x: -2.2 + i * .5, z: -3.3, h: 1.5, r: 1.6, anim: 'hop' }); });
    ctx.wall(-2.7, -4.6, -.1, -3.7);
    // Her white mobile phone, lying on the dresser: RINGE, and she can call a friend she has met to come over (GAME.phone, main.js).
    const phone = new T.Group(); phone.position.set(-.42, 1.1, -3.98); phone.rotation.y = .35; group.add(phone);
    kit.box(.26, .03, .48, kit.mat('#fbfbf9', { rough: .3 }), 0, 0, 0, phone);
    const screen = kit.mat('#1c1f24', { rough: .15, emissive: '#7fd0ff' }); kit.box(.22, .006, .4, screen, 0, .03, 0, phone);
    kit.ball(.012, '#3a3f45', 0, .034, -.215, phone);
    GAME.phoneGlow = on => { screen.emissiveIntensity = on ? 1.2 : 0; };
    ctx.thing({ id: 'phone', x: -.4, z: -2.9, r: 1.6, h: 1.5, sign: 'MOBIL', emoji: '📱', label: 'RINGE', cls: 'sky', obj: phone, anim: 'wobble', action: () => GAME.phone() });
    const lampG = new T.Group(); group.add(lampG);
    kit.cyl(.02, 1, '#4a5257', -1.6, 3, .8, lampG); kit.mesh(new T.ConeGeometry(.45, .4, 16, 1, true), kit.mat('#ffd34d'), -1.6, 2.85, .8, 1, 1, 1, lampG);
    // The boombox (a reward, at 12 stars): on the floor under the window, hot pink, with two speakers that pump to the beat, a cassette deck,
    // buttons, a handle, an aerial and a row of lights that jump with the music. It is not there until she has it.
    const bb = new T.Group(); bb.position.set(.8, 0, -3.65); group.add(bb);
    const bbBody = new T.Group(); bb.add(bbBody);
    const chrome = kit.mat('#d7dcdf', { rough: .25, metal: .7 });
    kit.box(1.5, .74, .46, '#ff5fa2', 0, 0, 0, bbBody); kit.box(1.42, .6, .04, '#2b2b2b', 0, .07, .23, bbBody);
    const cones = [-.44, .44].map(sx => { const c = new T.Group(); c.position.set(sx, .37, .25); bbBody.add(c);
      kit.mesh(kit.G.torus, chrome, 0, 0, 0, .22, .22, .3, c, false); const k = kit.mesh(kit.G.cyl, kit.mat('#3a3f45'), 0, 0, 0, .2, .04, .2, c, false); k.rotation.x = Math.PI / 2; kit.ball(.06, chrome, 0, 0, .03, c); return c; });
    kit.box(.34, .22, .03, '#cfd8e2', 0, .41, .25, bbBody); for (const sx of [-.07, .07]) { const r = kit.mesh(kit.G.cyl, kit.mat('#5a6066'), sx, .52, .27, .04, .02, .04, bbBody, false); r.rotation.x = Math.PI / 2; }
    const eq = []; for (let i = 0; i < 6; i++) { const m = new T.MeshBasicMaterial({ color: ['#5ccf66', '#5ccf66', '#ffd23a', '#ffd23a', '#ff8a2c', '#e5373a'][i] }); eq.push(kit.mesh(kit.G.box, m, -.15 + i * .06, .14, .26, .04, .1, .02, bbBody, false)); }
    for (let i = 0; i < 5; i++) kit.box(.12, .06, .1, ['#ffd23a', '#41a7f4', '#5ccf66', '#e5373a', '#b06ad9'][i], -.3 + i * .15, .74, .05, bbBody);
    const hdl = kit.mesh(new T.TorusGeometry(.55, .04, 8, 24, Math.PI), chrome, 0, .74, -.05, 1, .55, 1, bbBody); void hdl;
    const aer = kit.cyl(.012, .9, chrome, .6, .74, -.1, bbBody); aer.rotation.z = -.5;
    ctx.collide(.8, -3.65, .7);
    ctx.thing({ id: 'boombox', x: .8, z: -2.6, r: 1.7, h: 1.2, sign: 'BOOMBOX', emoji: '📻', label: () => GROOVE.on ? 'STOPP' : 'MUSIKK', cls: 'pink', obj: bb, anim: 'hop', when: () => has('boombox'), action: () => GAME.boombox() });
    let bbShown = has('boombox'), lastBeat = -1; bb.visible = bbShown;
    // The front door, front left.
    ctx.thing({ id: 'out', x: -6, z: 3, r: 1.8, h: 1.2, sign: 'UT', emoji: '🚪', label: 'GÅ UT', cls: 'sky', obj: exitDoor, anim: false, door: exitDoor, gesture: false, action: () => GAME.goOutside() });
    if (!SAVE.party.includes('pusen') && GAME.isEvening?.()) ctx.npc('pusen', -1.6, .8, { still: true, talk: n => GAME.talkFriend('pusen', n) });
    // Friends visiting: those who stayed in the room when she called more friends than can come along. They wander about the room; talk to
    // one to take them along again. (They go home when she drives off, and the persons at night.)
    (SAVE.guests || []).filter(id => !SAVE.party.includes(id) && !ctx.engine.npcs.some(n => n.id === id)).forEach((id, i) => {
      const [x, z] = [[-1.4, 1.4], [1.6, 2], [-2.8, 2.4], [2.8, .6], [0, 3], [-3.8, .6], [1, -.4], [-1, -.6]][i % 8];
      ctx.npc(id, x, z, { wander: 2.2, talk: n => GAME.talkFriend(id, n) });
    });
    return {
      spawn: { x: -5.4, z: 3, heading: Math.PI }, bounds: { x0: -6.6, x1: 6.6, z0: -4.2, z1: 4.4 }, camera: { dist: 11.5, height: 10.5, clamp: { x0: -2.2, x1: 2.2, z0: -.5, z1: 1.1 } },
      bedPos: { x: -4.6, z: -2.6 }, duvet, pillowZ: -4.05, sinkPos: { x: 4.9, z: -3 }, tablePos: { x: TX, z: TZ }, table, seats, chairs, tableTop: TOP, peg,
      update(dt, time) {
        const L = ctx.engine.look.last; if (L) { sky.color.set(L.top); moon.visible = L.night > .5; }
        drawChart();
        // The boombox: there once she has it (a hop as it appears), pumping with the beat while it plays, with notes flying out.
        if (has('boombox') !== bbShown) { bbShown = has('boombox'); bb.visible = bbShown; if (bbShown) { ctx.engine.poke(bb, 'hop'); sfx.sparkle(); } }
        if (GROOVE.on) {
          const g = grooveSquish(GROOVE.beat); bbBody.scale.set(g.w, g.y, g.w); for (const c of cones) c.scale.set(1 + (1 - g.y) * 1.6, 1 + (1 - g.y) * 1.6, 1 + (1 - g.y) * 4);
          const b = Math.floor(GROOVE.beat); if (b !== lastBeat) { lastBeat = b; eq.forEach((m, i) => { m.scale.y = .03 + Math.random() * .2 * (1 - i * .08); m.position.y = .09 + m.scale.y / 2; }); if (b % 2 === 0 && bb.visible) GAME.ui.emote({ pos: { x: .8 + (Math.random() - .5), y: 0, z: -3.6 }, h: 1.1 }, Math.random() < .5 ? '🎵' : '🎶', 1300); }
        } else if (bbBody.scale.y !== 1) { bbBody.scale.set(1, 1, 1); for (const c of cones) c.scale.set(1, 1, 1); }
        const hr = hourOf(Math.min(SAVE.t, 1.2)); minH.rotation.z = -(hr % 1) * Math.PI * 2; hourH.rotation.z = -(hr % 12) / 12 * Math.PI * 2;
        for (const hh of [hourH, minH]) { const L = hh === hourH ? .085 : .125; hh.children[0].position.set(0, L, 0); }
      },
    };
  },
};
HOME.inside = HOUSE;
