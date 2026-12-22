// Home: as the car game draws it (the house and the garage are in home-house.js), with the car in the yard, the stone wall
// round it, the mailbox by the road, and Pusen the cat. Inside: the bed, the bathroom basin with
// the toothbrush, the kitchen table with four chairs (Sofia sits at it to eat, as in the other games), her PEG backpack beside her chair
// (PEG is its own meal, not a way to eat the food on the table), and the tooth-brushing chart on the wall that fills with stars.
import { el, clamp, wait, pick, seeded } from './util.js';

// The house and the garage (also seen at the end of the drive home). At home (view) one sees into the garage while its door is up, and it looks like
// the room she goes into (garage-view.js); nothing of that is drawn while the door is shut.
function homeFacade(kit, T, g, view = false) {
  const F = homeHouse(kit, T, g), roll = F.gd.userData.roll;
  if (view) { const inside = garageView(T, { w: 5.5, h: 2.62, ...GAME.garageLook() }); inside.position.set(DOOR.x, 0, HOME_AT.garage.z - .16); inside.visible = false; g.add(inside); F.gd.userData.roll = k => { roll(k); inside.visible = k > .001; if (inside.visible) inside.material.color.set(SAVE.t > .72 ? '#ffe6c4' : '#ffffff'); }; } // (in the evening by lamplight)
  return F;
}
const DOOR = HOME_AT.gate, CAR = { x: DOOR.x, z: 2.3 };
// The low dry-stone wall that curves round the lower side of the yard, from the road up towards the house: its points, a step apart.
const CURB = (() => { // a straight piece along the drive, a quarter of an ellipse, and a last bit towards the house
  const at = [], out = []; for (let z = 9.6; z > 6.6; z -= .05) at.push([-5.8, z]); for (let a = 0; a <= 1; a += .01) at.push([-3 - 2.8 * Math.cos(a * Math.PI / 2), 6.6 - 2.5 * Math.sin(a * Math.PI / 2)]); for (let x = -3; x < -1.7; x += .05) at.push([x, 4.1]);
  let d = 0, next = .3; for (let i = 1; i < at.length; i++) { const [a, b] = at[i - 1], [c, e] = at[i]; d += Math.hypot(c - a, e - b); if (d >= next) { next += .58; out.push({ x: c, z: e, h: Math.atan2(b - e, c - a) }); } } return out;
})();
// The garden round the house: the wall along the road and round the yard, the path to the mailbox, flowers, bushes, the apple tree, the bench, a ball,
// the trees round the edge and the lamps. The same at home (D: things to tap) and at the end of the drive home (drawn only), so they are
// there already when she arrives.
function homeGarden(kit, T, g, D = null) {
  const tree = D ? D.tree : (x, z, o) => kit.tree(g, x, z, o), flowers = D ? D.flowers : (x, z, n, sp, seed) => kit.flowers(g, x, z, n, sp, seed);
  const bush = D ? D.bush : (x, z, sc, c) => kit.bush(g, x, z, sc, c), lamp = D ? D.lamp : (x, z) => kit.lampPost(g, x, z), bench = D ? D.bench : (x, z, r) => kit.bench(g, x, z, r);
  kit.path(g, [[-.4, 3.2], [-.3, 4.9], [.6, 6.6], [2, 7.8], [3.1, 8.2], [4.3, 7.9], [4.4, 7]], { w: 1.3, color: '#e2cfa3', y: .009 }); // (from the yard round the corner of the veranda to the mailbox, and up to the veranda's front steps)
  // The dry-stone wall, along the road and curving in round the yard: grey blocks with flat slabs of slate on top, and low green shrubs behind it.
  const stones = new T.Group(), r = seeded(9), block = (x, z, h) => {
    const at = (w, y, t, d, cols) => { const b = kit.box(w, t, d, cols[Math.floor(r() * cols.length)], x, y, z, stones); b.rotation.y = h + (r() - .5) * .16; return b; };
    at(.6 + r() * .1, 0, .34, .4, ['#85888a', '#74777a', '#96999a']); at(.7 + r() * .2, .34, .1, .5 + r() * .14, ['#a9adb1', '#9a9fa4', '#b7babc']); if (kit.winter) kit.cap(.86, .2, .54, x, .5, z, stones).rotation.y = h;
  }; g.add(stones);
  for (let x = -13.6; x <= 13.8; x += .66) if (x < -13.5 || x > -5.6) block(x, 9.75, 0); for (const c of CURB) block(c.x, c.z, c.h);
  const heath = new T.Group(), low = (x, z, s) => { kit.mesh(kit.G.ico, kit.mat(['#7fa843', '#8fb64c', '#6f9a3f'][Math.floor(r() * 3)], { flat: true }), x, .06, z, .62 * s, .34 * s, .52 * s, heath); if (kit.winter) kit.mesh(kit.G.ico, kit.SNOW, x, .17, z, .52 * s, .3 * s, .44 * s, heath, false); }; g.add(heath);
  CURB.forEach((c, i) => { if (i < CURB.length - 3) low(c.x + Math.sin(c.h) * .7 + .1, c.z + Math.cos(c.h) * .7, .8 + r() * .5); }); for (let x = -4.8; x < 1; x += .8) low(x, 8.9 - r() * .4, .8 + r() * .5);
  for (const [x, z] of [[10.4, 8.3], [7.4, 8.6], [6.2, 7.5], [-3.4, 6.6]]) flowers(x, z, 7, 1.1, x);
  bush(13, 7.8, 1.1); bush(-13.7, 4.4, .7); bush(13.4, -3.2, .9, '#4e9a46');
  // The lawn to the right of the veranda: the apple tree, a bench, flowers.
  tree(12.8, .6, { kind: 'apple', s: 1.1 }); bench(12.2, 5, -.5); flowers(8.6, 7.4, 6, .7, 5); flowers(11.4, 2.6, 5, .5, 2);
  // On the veranda: a round table with four chairs, the kettle grill, boxes of flowers along the railing, a white bench by the wall, a ball.
  const y = HOME_AT.floor, up = new T.Group(), white = '#f4f2ec', box = (x, z, w, d = .42) => { kit.box(w, .36, d, '#7a4a34', x, 0, z, up); for (let i = 0; i < w * 4; i++) { const px = x + (d > w ? 0 : (i + .5) / (w * 4) - .5) * w, pz = z + (d > w ? (i + .5) / (w * 4) - .5 : (r() - .5) * .2) * (d > w ? d : 1); kit.mesh(kit.G.ico, kit.mat('#5f9a48', { flat: true }), px, .42, pz, .15, .13, .15, up); if (!kit.winter) kit.ball(.07, ['#ff7aa8', '#ffd34d', '#ffffff', '#b98cf0'][i % 4], px, .56, pz, up); } if (kit.winter) kit.cap(w - .04, .2, d, x, .52, z, up); };
  up.position.y = y; g.add(up); box(7.3, 6.12, 1.7); box(9, 6.12, 1.3); box(1.32, 3.1, .42, 1.3);
  kit.cyl(.72, .06, white, TABLE.x, .7, TABLE.z, up); kit.cyl(.06, .7, white, TABLE.x, 0, TABLE.z, up); kit.cyl(.34, .05, white, TABLE.x, 0, TABLE.z, up); if (kit.winter) kit.cap(1.2, .24, 1.2, TABLE.x, .82, TABLE.z, up); else { kit.cyl(.1, .17, '#b5553d', TABLE.x, .76, TABLE.z, up); kit.mesh(kit.G.ico, kit.mat('#5f9a48', { flat: true }), TABLE.x, 1.03, TABLE.z, .19, .18, .19, up); }
  const chairs = [.25, .75, 1.25, 1.75].map(a => { const x = TABLE.x + Math.sin(a * Math.PI) * 1.12, z = TABLE.z + Math.cos(a * Math.PI) * 1.12; return { x, z, a, obj: chair(kit, T, up, x, z, a * Math.PI, white) }; });
  const grill = new T.Group(); grill.position.set(9.3, 0, 1.6); up.add(grill); kit.mesh(kit.G.sph, '#2c2b2f', 0, .82, 0, .36, .3, .36, grill); kit.cyl(.375, .03, '#8d9094', 0, .82, 0, grill); kit.box(.2, .05, .06, '#8a5a3b', 0, 1.13, 0, grill); for (const a of [0, 2.1, 4.2]) { const q = kit.cyl(.025, .7, '#5b5d61', Math.sin(a) * .2, 0, Math.cos(a) * .2, grill); q.rotation.z = -Math.sin(a) * .2; q.rotation.x = Math.cos(a) * .2; } kit.cap(.5, .2, .5, 0, 1.13, 0, grill);
  const seat = kit.bench(up, SEAT.x, SEAT.z, 0, white), ball = kit.ball(.32, '#ff7aa8', 2.3, y + .32, 3.7, g); kit.ball(.325, '#ffffff', 2.3, y + .32, 3.7, g).scale.set(.33, .33, .1);
  // Trees round the edge (spruce and birch, as on Byåsen).
  for (let i = 0; i < 18; i++) { const x = -15 + i * 1.8; // (a little further off where the path goes behind the house)
    tree(x + (i % 2) * .6, -12 - (i % 3) - (x > -8 && x < 9.5 ? 3.4 : 0), { kind: i % 3 ? 'spruce' : 'birch', s: 1.3 + (i % 4) * .15 }); }
  for (const z of [-8, -3, 2, 6]) { tree(-15.5, z, { kind: 'spruce', s: 1.4 }); tree(15.5, z + 1, { kind: z % 2 ? 'birch' : 'spruce', s: 1.3 }); }
  lamp(13.5, 3); lamp(-13.5, 7);
  // At Christmas: the tree with its lights on the veranda, a snowman, and the big present that has Santa's sleigh in it.
  let gift = null;
  if (kit.winter) (D ? D.snowman : (x, z, o) => kit.snowman(g, x, z, o))(-2.9, 6.7, { rot: .3, s: 1.05 });
  if (kit.christmas) {
    (D ? D.xmas : (x, z, o) => kit.christmasTree(g, x, z, o))(8, 4, { s: 1.05 }).group.position.y = y;
    if (!has('sleigh')) { gift = kit.gift(g, GIFT.x, GIFT.z, 1.7, '#e2353f', '#ffd34d', -.35); gift.group.position.y = y; }
  }
  return { stones, ball, gift, chairs, grill, seat };
}

const GIFT = { x: 4.8, z: 3.3 }, MAIL = { x: 3.1, z: 9.2 }, TABLE = { x: 5.4, z: -.1 }, SEAT = { x: 8.8, z: HOME_AT.house.z + .55 };

export const HOME = {
  id: 'hjem', name: 'HJEM', emoji: '🏠', blurb: 'Huset, bilen og postkassen', open: () => true, lockText: () => '',
  carSpot: CAR, arriveSpot: { x: CAR.x + 2.1, z: 2.6 }, view: { x: 0, z: -6 }, // (she gets out on the side of the house)
  // The asphalt yard in front of the garage and the entrance, and the drive down to the road through the gap in the stone wall.
  ground: { w: 140, d: 140, seed: 3, hole: HOME_AT.lane, street: { ...CAR, x0: -12.5, x1: -6.02, yard: { z0: HOME_AT.lane.top, z1: 3.86, x1: 1.4, r: 2.7 }, flare: .9, color: '#8b8f89' } },
  landmark(kit, T, g) { homeFacade(kit, T, g); kit.mailbox(g, MAIL.x, MAIL.z, 0); homeGarden(kit, T, g); },
  build(ctx) {
    const { T, kit, group } = ctx, D = decorate(ctx);
    kit.ground(group, { color: '#86c266', color2: '#a2d27b', ...this.ground });
    kit.streets(group, this.ground.street);
    const { H, garage, gd, big, bin } = homeFacade(kit, T, group, true);
    // The house with the balcony's posts, the entrance, and the garage: only the part of it behind the big door opens for her (gate).
    const h = HOME_AT.house, p = HOME_AT.porch, q = HOME_AT.garage, k = HOME_AT.deck, l = DOOR.x - DOOR.w / 2, m = DOOR.x + DOOR.w / 2, f = q.z + .15;
    ctx.wall(h.x0, -11, h.x1, h.z + .15); ctx.wall(p.x0 - .05, -11.2, h.x0, p.z + .1); ctx.wall(q.x0, -11, l, f); ctx.wall(m, -11, q.x1 + .05, f); const gate = ctx.wall(l, -11, m, f);
    // The veranda's railing with its two openings, and the floors that are higher or lower than the ground.
    const rail = (x0, z0, x1, z1) => ctx.wall(x0 - .04, z0 - .04, x1 + .04, z1 + .04), zc = k.z1 - k.cut; for (const F of HOME_FLOORS) ctx.floor(...F);
    rail(k.x0, h.z, k.x0, k.left[0]); rail(k.x0, k.left[1], k.x0, zc); for (let i = 0; i <= 8; i++) ctx.collide(k.x0 + k.cut * i / 8, zc + k.cut * i / 8, .06); rail(k.x0 + k.cut, k.z1, k.front[0], k.z1); rail(k.front[1], k.z1, k.x1, k.z1); rail(k.x1, h.z, k.x1, k.z1);
    // The path down between the garage and the entrance: she can go down the steps and to the corner; there it goes on behind the house, where one would not see her.
    const w = HOME_AT.lane; ctx.wall(-14, -14.5, w.x0, -10.2); ctx.wall(w.x1 + .1, -14.5, 14, -10.4); ctx.collide(w.x0, w.z0, 1);
    const berries = kit.bush(group, w.x1 - .5, w.z0 + .5, .8, '#4d8f45'); berries.position.y = -w.deep; if (!kit.winter) for (let i = 0; i < 12; i++) kit.ball(.055, '#3d4f9e', Math.sin(i * 2.4) * .55, .45 + (i % 4) * .13, .32 + Math.cos(i * 1.7) * .16, berries); ctx.prop(berries, 'bush', { word: kit.winter ? 'BUSK' : 'BLÅBÆR', h: .4, r: 1.5 });
    const { stones, ball, gift, chairs, grill, seat } = homeGarden(kit, T, group, D);
    if (gift) { ctx.collide(GIFT.x, GIFT.z, 1); ctx.thing({ id: 'gave', ...GIFT, r: 2.2, h: 1.9, sign: 'GAVE', emoji: '🎁', label: 'ÅPNE', cls: 'pink', obj: gift.group, anim: 'none', when: () => !has('sleigh'), action: () => GAME.openPresent(gift) }); }
    let hopT = 2;
    ctx.wall(-14, 9.5, -13.3, 10.6); ctx.wall(-5.8, 9.5, 14, 10.6); ctx.collide(12.8, .6, .6); for (const c of CURB) ctx.collide(c.x, c.z, .36);
    ctx.prop(ball, 'ball', { word: 'BALL', h: .7, r: 1.3 });
    // The mailbox by the road; its flag is up when there is a letter.
    const mb = kit.mailbox(group, MAIL.x, MAIL.z, 0); ctx.collide(MAIL.x, MAIL.z, .4);
    ctx.thing({ id: 'post', ...MAIL, r: 2, h: 1.6, sign: 'POSTKASSE', emoji: '💌', label: 'POST', cls: 'pink', obj: mb.group, action: () => GAME.mailbox() });
    ctx.thing({ id: 'door', x: H.door.x, z: H.door.z - .3, r: 1.8, h: 2.4, sign: 'DØR', emoji: '🚪', label: 'GÅ INN', cls: 'sky', obj: H.group, anim: false, door: H.hinge, action: () => GAME.goIn(HOUSE) });
    ctx.thing({ id: 'garage', x: DOOR.x, z: q.z + .8, r: 2.2, h: 2.6, sign: 'GARASJE', emoji: '🔧', label: 'GARASJE', cls: 'mint', obj: garage, anim: false, pokes: [[gd, 'roll']], gate: { box: gate, front: { x: DOOR.x, z: q.z + 1.1 } }, enter: { x: DOOR.x, z: q.z - .7 }, action: () => GAME.goIn(GARAGE_INSIDE) });
    ctx.prop(stones, 'thing', { word: 'MUR', x: 7, z: 10.2, h: .8, r: 1.6, anim: 'none', sound: 'tap', icon: '🐌', spread: true });
    ctx.prop(big, 'thing', { word: 'VINDU', x: 5.5, z: h.z + .9, h: 2.4, r: 1.3, anim: 'none', sound: 'tap', icon: '👋' }); ctx.prop(bin, 'thing', { word: 'SØPPEL', x: DOOR.x + 3.7, z: q.z + .8, h: 1.4, r: 1.1, icon: '🗑️' });
    // The veranda: the bench by the wall, the chairs round the table, the grill.
    ctx.collide(SEAT.x, SEAT.z - .05, .7); ctx.prop(seat, 'bench', { word: 'BENK', ...SEAT, h: 1.4, r: 1.5, sit: { y: .5, heading: Math.PI, dz: .05 } }); ctx.collide(TABLE.x, TABLE.z, .72);
    for (const c of chairs) { ctx.collide(c.x, c.z, .3); ctx.prop(c.obj, 'bench', { word: 'STOL', x: c.x, z: c.z, h: 1.4, r: 1.2, sit: { y: .55, heading: c.a * Math.PI } }); } ctx.collide(9.3, 1.6, .4); ctx.prop(grill, 'thing', { word: 'GRILL', x: 9.3, z: 1.6, h: 1.5, r: 1.4, icon: '🌭' });
    // Pusen the cat lives here.
    if (!SAVE.party.includes('pusen')) ctx.npc('pusen', 3.4, 2.6, { wander: 2, talk: n => GAME.talkFriend('pusen', n) });
    return {
      spawn: { x: H.door.x, z: -1.5, heading: Math.PI }, arrive: { ...HOME.arriveSpot, heading: Math.PI }, exit: { x: H.door.x, z: H.door.z + .4, heading: Math.PI }, garageExit: { x: DOOR.x, z: q.z + 1.6, heading: Math.PI }, bounds: { x0: -14, x1: 14, z0: HOME_AT.lane.z0 + .3, z1: 9.6 }, car: { ...CAR, heading: 0, side: 1 },
      camera: { dist: 14.5, height: 11.5 },
      update(dt, time) {
        // The present cannot wait: it gives a hop and a sparkle every few seconds until she opens it.
        if (gift && gift.group.visible && !gift.opening && (hopT -= dt) < 0) { hopT = 3.4; ctx.engine.poke(gift.group, 'hop', { amp: 1.1 }); ctx.engine.fx.emit('✨', GIFT.x, 1.8, GIFT.z, { n: 6, spread: 1.6, v: [0, 1.4, 0], g: 2.5, life: 1.3, size: .5 }); }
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
  kit.box(.62, .62, .07, colour, 0, .55, .28, g); for (const s of [-1, 1]) kit.box(.08, .64, .09, '#a0683f', s * .285, .54, .28, g);
  return g;
}

// Inside the house. One cosy room seen from the front, the front wall left out (as a doll's house).
export const HOUSE = {
  id: 'huset', name: 'HJEMME', interior: true, outer: 'hjem',
  build(ctx) {
    const { T, kit, group } = ctx;
    const W = 14, D = 9;
    layFloor(ctx, '#c99a6b');
    kit.box(W, 4, .2, '#f6e7d2', 0, 0, -D / 2, group); kit.box(.2, 4, D * .55, '#f3dcc6', -W / 2, 0, -D * .225, group); kit.box(.2, 4, D * .55, '#f3dcc6', W / 2, 0, -D * .225, group);
    // The front of the side walls is low (a doll's house); on the left a door out, on its hinge.
    kit.box(.2, 1.1, 1.95, '#f3dcc6', -W / 2, 0, 1.42, group); kit.box(.2, 1.1, .9, '#f3dcc6', -W / 2, 0, 4.05, group); kit.box(.2, 1.1, D * .45, '#f3dcc6', W / 2, 0, D * .275, group);
    kit.box(.26, 2.3, .14, '#fbf7ee', -W / 2, 0, 2.38, group); kit.box(.26, 2.3, .14, '#fbf7ee', -W / 2, 0, 3.62, group); kit.box(.26, .16, 1.38, '#fbf7ee', -W / 2, 2.25, 3, group);
    const exitDoor = new T.Group(); exitDoor.position.set(-W / 2, 0, 2.45); exitDoor.rotation.y = -Math.PI / 2; group.add(exitDoor);
    kit.box(1.1, 2.2, .1, '#8a5a3b', .55, 0, 0, exitDoor); kit.ball(.06, '#d9b45a', .95, 1.05, .08, exitDoor); kit.box(.7, .5, .02, '#a87452', .55, 1.3, .06, exitDoor);
    kit.box(W, .3, .25, '#fbf7ee', 0, 0, -D / 2 + .12, group);
    ctx.wall(-W / 2, -D / 2 - 1, W / 2, -D / 2 + .25); ctx.wall(-W / 2 - 1, -D / 2, -W / 2 + .25, D / 2); ctx.wall(W / 2 - .25, -D / 2, W / 2 + 1, D / 2);
    // The window, with the view outside (indoors.js).
    const winG = new T.Group(); group.add(winG);
    kit.box(2.6, 1.8, .12, '#fbf7ee', 0, 1.4, -D / 2 + .1, winG); kit.mesh(new T.PlaneGeometry(2.3, 1.5), ctx.engine.indoors.view, 0, 2.3, -D / 2 + .18, 1, 1, 1, winG, false);
    kit.box(.08, 1.5, .1, '#fbf7ee', 0, 1.55, -D / 2 + .2, winG);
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
    kit.box(2.8, .02, 2.4, '#d8eef5', 5.4, 0, -3.1, group);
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
    const rug = layRug(ctx, '#b98cf0', -1.6, .8, 2, 1.5);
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
    hangLamp(ctx, .75, .1, '#ffd34d'); // between the rug and the table, clear of the view of the bed and the dream over it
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
    return {
      spawn: { x: -5.4, z: 3, heading: Math.PI }, bounds: { x0: -6.6, x1: 6.6, z0: -4.2, z1: 4.4 }, camera: { dist: 11.5, height: 10.5, clamp: { x0: -2.2, x1: 2.2, z0: -.5, z1: 1.1 } },
      room: { tint: '#f6e7d2', floor: '#c99a6b', lamp: [.75, .1], windows: [[0, 2.3, 2.3, 1.5]], gloss: .5, paper: ['dots', '#f7b7a0'] },
      bedPos: { x: -4.6, z: -2.6 }, duvet, pillowZ: -4.05, sinkPos: { x: 4.9, z: -3 }, tablePos: { x: TX, z: TZ }, table, seats, chairs, tableTop: TOP, peg,
      update(dt, time) {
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
