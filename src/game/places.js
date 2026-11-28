// The places to drive to. Each has a friend or two who live there, a game, something to visit, something to unlock, and an inside to go
// into through its door (interiors.js). The names and the places are from Sofia's car game (Byåsen, Trondheim): KIWI, Skjermvegen barnehage,
// Ludvig at Bøckmans veg 102, Lianvannet with the big duck, Dalgård ishall; and from her space game, the rocket. The farm is new: it is
// where the pig lives. Places open one by one as she collects stars (need), so there is always somewhere new to look forward to.
//
// Each place's main buildings are drawn by its facade, which the drive also draws at the end of the road (landmark), placed so that the car
// stops exactly where it then stands parked at the place: the drive ends at the place itself.
import { clamp, pick, rnd, wait } from './util.js';

// Common scenery: ground, the road along the front where the car parks, and trees round the edge (all of them can be tapped).
export const LAYER = { road: .02, strip: .03, yard: .04 };
const KEEP = {}; // characters who live at a place but are not friends: made once
function outdoor(ctx, { seed = 1, color = '#86c266', color2 = '#a2d27b', trees = 'mixed', x0 = -15, x1 = 15, back = -12 } = {}) {
  const { kit, group } = ctx, D = decorate(ctx);
  kit.ground(group, { w: 160, d: 160, color, color2, seed });
  // Flat things lie in layers a centimetre apart: the road, the parking strip on it, a place's own yard on that (layers at one height
  // fight over who is drawn and flicker as the camera moves).
  kit.path(group, [[-70, 13], [70, 13]], { w: 6, color: '#70757a', y: LAYER.road });
  kit.path(group, [[-11.5, 12.5], [-11.5, 2.5]], { w: 5, color: '#8b9096', y: LAYER.strip });
  edge(D.tree, D.lamp, { seed, trees, x0, x1, back });
  return { D, car: { x: -11.5, z: 5.2, heading: 0 }, spawn: { x: -7.5, z: 6.5, heading: Math.PI }, arrive: { x: -9.5, z: 5.6, heading: Math.PI }, bounds: { x0: x0 + 1, x1: x1 - 1, z0: back + 2, z1: 10.4 } };
}
// The trees round the edge and the lamps: the same at the place (to tap) and at the end of the drive (placeEdge), so they are there already.
function edge(tree, lamp, { seed = 1, trees = 'mixed', x0 = -15, x1 = 15, back = -12 } = {}) {
  for (let i = 0; i < 18; i++) { const x = x0 + i * ((x1 - x0) / 17); tree(x + (i % 2) * .7, back - (i % 3) * .9, { kind: trees === 'spruce' || i % 3 === 0 ? 'spruce' : i % 3 === 1 ? 'round' : 'birch', s: 1.3 + (i % 4) * .15, seed: seed * 100 + i }); }
  for (const z of [-8, -3, 2, 7]) { tree(x0 - .8, z, { kind: 'spruce', s: 1.4, seed: seed + z }); tree(x1 + .8, z + 1, { kind: z % 2 ? 'round' : 'spruce', s: 1.3, seed: seed - z }); }
  lamp(x0 + 1.2, -2); lamp(x1 - 1.5, 4); lamp(-4, back + 3.5);
}
export function placeEdge(kit, g, ground) { edge((x, z, o) => kit.tree(g, x, z, o), (x, z) => kit.lampPost(g, x, z), ground); }
const door = (ctx, def, o) => ctx.thing({ id: 'door', r: 2, h: 2.4, sign: 'DØR', emoji: '🚪', label: 'GÅ INN', cls: 'sky', anim: false, ...o, action: () => GAME.goIn(def.inside) });
const exitAt = (p, dz = .3) => ({ x: p.x, z: p.z + dz, heading: Math.PI });

// ---------- KIWI ----------
function kiwiFacade(kit, T, g) {
  kit.path(g, [[-12, 4], [12, 4]], { w: 9, color: '#7d8287', y: LAYER.yard });
  for (let x = -10; x <= 10; x += 2.6) kit.box(.12, .012, 3, '#f4f0e0', x, LAYER.yard + .002, 4, g);
  return kit.kiwiStore(g, { x: 1, z: -5.5, pylon: [9.6, 9.2] });
}
export const KIWI = {
  ground: { seed: 11 },
  id: 'kiwi', name: 'KIWI', view: { x: 1, z: -5.5 },  emoji: '🛒', blurb: 'Handle mat etter lista', need: 0,
  landmark: (kit, T, g) => kiwiFacade(kit, T, g),
  build(ctx) {
    const { kit, group, T } = ctx, base = outdoor(ctx, this.ground), D = base.D;
    const shop = kiwiFacade(kit, T, group);
    ctx.wall(-6.5, -9.5, 8.5, -1.5); ctx.collide(-5.2, .6, 1.3); ctx.collide(9.6, 9.2, .5);
    for (const t of shop.trolleys) ctx.prop(t, 'custom', { word: 'HANDLEVOGN', h: 1.2, r: 1.6, use: (p, fx) => { ctx.sofia.act('reach', .5); sfx.whoosh(); ctx.engine.poke(t, 'squash', { dur: 1.2, fn: (o, k, tt, b) => { o.position.z = b.p.z + Math.sin(k * Math.PI) * .8; } }); } });
    ctx.prop(shop.pylon, 'sign', { word: 'KIWI', x: 9.6, z: 9.2, h: 5.5, r: 1.8 });
    // A flower stand by the door.
    for (let i = 0; i < 4; i++) { kit.cyl(.35, .45, '#d9784a', 5.5 + i * .9, 0, -.6, group); D.flowers(5.5 + i * .9, -.6, 4, .2, i); }
    ctx.wall(5, -1, 9, -.2);
    door(ctx, KIWI, { x: shop.door.x, z: shop.door.z, sign: 'INNGANG', emoji: '🛒', obj: shop.group, slide: shop.slide });
    // Mons, the cat at the till, comes out to say hello.
    const mons = KEEP.mons ??= new Actor(T, 'pusen', { colour: '#8a8a8a' });
    ctx.npc('mons', 3.5, 1.5, { actor: mons, wander: 2, talk: () => GAME.chat(mons, 'MONS', pick(['Mjau! Velkommen til KIWI!', 'Har du lista?', 'Jeg liker FISK.']), 1.5) });
    return { ...base, exit: exitAt(shop.door, .5) };
  },
};

// ---------- the kindergarten ----------
function kindergartenFacade(kit, T, g, D = sketch(kit, g)) {
  const H = kit.house(g, { x: 0, z: -6.5, w: 13, d: 6, h: 3.2, wall: '#f2c94c', roof: '#7a3f32', trim: '#fbf7ee', windows: 4, chimney: false, roofH: 2 });
  const sign = kit.sign('SKJERMVEGEN BARNEHAGE', -4.5, -2.4, { w: 4.6, h: .9, post: 1.1, bg: '#c98938', fg: '#ffffff', parent: g });
  kit.fence(g, [[-13, 9.5], [-11, 9.5]]); const fence = kit.fence(g, [[-6.5, 9.5], [13, 9.5]]);
  // The playground: a sandbox, a slide and a swing (drawn here, so the drive's end shows it too).
  const sand = kit.mesh(kit.G.box, '#f1dca0', 6, .08, 2.5, 3, .16, 3, g); kit.box(3.2, .3, .15, '#a0683f', 6, 0, 1, g); kit.box(3.2, .3, .15, '#a0683f', 6, 0, 4, g);
  const ball = kit.ball(.25, '#ff7aa8', 5.5, .25, 2.4, g), bucket = kit.box(.4, .3, .4, '#7fc7ff', 6.8, .1, 3, g);
  const slide = new T.Group(); slide.position.set(-7, 0, 1); g.add(slide);
  kit.box(1.2, 2, 1.2, '#ff8a5c', 0, 0, 0, slide); const ramp = kit.box(1, .12, 3.2, '#7fd1c7', 0, .9, 2, slide); ramp.rotation.x = .55; kit.box(.12, 1.2, .12, '#ffffff', -.5, 2, -.5, slide);
  const sw = new T.Group(); sw.position.set(0, 0, 3); g.add(sw);
  for (const s of [-1.4, 1.4]) { const p = kit.box(.12, 2.8, .12, '#a0683f', s, 0, 0, sw); p.rotation.z = s * .1; }
  kit.box(3, .12, .12, '#a0683f', 0, 2.75, 0, sw);
  const seat = new T.Group(); seat.position.set(0, 2.7, 0); sw.add(seat); kit.box(.04, 2, .04, '#666', -.3, -2, 0, seat); kit.box(.04, 2, .04, '#666', .3, -2, 0, seat); kit.box(.8, .08, .4, '#ff7aa8', 0, -2.05, 0, seat);
  const board = new T.Group(); g.add(board);
  kit.box(2.4, 1.6, .12, '#2f5a46', 3.2, 1, -3.3, board); kit.box(2.6, .1, .3, '#a0683f', 3.2, .9, -3.2, board);
  D.flowers(-2, -2.6, 6, .7, 3); D.flowers(2, -2.6, 6, .7, 8); D.bush(9.5, -2.8, 1);
  return { H, sign, fence, sand, ball, bucket, slide, sw, seat, board };
}
export const KINDERGARTEN = {
  ground: { seed: 21, color: '#8cc96a' },
  id: 'barnehage', view: { x: 0, z: -6 },  name: 'BARNEHAGEN', emoji: '🏫', blurb: 'Skriv ord med Fido', need: 0,
  landmark: (kit, T, g) => { kindergartenFacade(kit, T, g); },
  build(ctx) {
    const { kit, group, T } = ctx, base = outdoor(ctx, this.ground), D = base.D;
    const { H, sign, fence, sand, ball, bucket, slide, sw, seat, board } = kindergartenFacade(kit, T, group, D);
    ctx.wall(-6.5, -9.5, 6.5, -3.5); ctx.collide(-4.5, -2.4, .5);
    ctx.prop(sign, 'sign', { word: 'BARNEHAGE', h: 2.2, r: 1.6 });
    ctx.prop(fence, 'fence', { word: 'GJERDE', x: 3, z: 9.5, h: 1, r: 1.4, spread: true });
    ctx.prop(sand, 'sand', { word: 'SANDKASSE', x: 6, z: 2.5, h: .4, r: 2 });
    ctx.prop(ball, 'ball', { word: 'BALL', h: .5, r: 1.3 });
    ctx.prop(bucket, 'toy', { word: 'BØTTE', h: .5, r: 1.3, anim: 'hop' });
    ctx.collide(-7, 1, 1); ctx.collide(-7, 2.6, .7);
    ctx.collide(-1.4, 3, .3); ctx.collide(1.4, 3, .3);
    let swingT = -1, slideT = -1;
    ctx.thing({ id: 'board', x: 3.2, z: -2.5, r: 2.2, h: 2.4, sign: 'SKRIVE', emoji: '✏️', label: 'SKRIV', cls: 'sun', obj: board, anim: 'wobble', action: () => GAME.play('skriv') });
    ctx.thing({ id: 'swing', x: 0, z: 4.4, r: 1.8, h: 1.2, emoji: '🛝', label: 'HUSKE', cls: 'mint', obj: sw, anim: false, gesture: false, action: () => { swingT = 0; GAME.ride('swing'); } });
    ctx.thing({ id: 'slide', x: -7, z: 4.6, r: 1.8, h: 1.2, emoji: '🛝', label: 'SKLI', cls: 'mint', obj: slide, anim: false, gesture: false, action: () => { slideT = 0; GAME.ride('slide'); } });
    door(ctx, KINDERGARTEN, { x: H.door.x, z: H.door.z - .4, obj: H.group, door: H.hinge });
    ctx.npc('fido', 2.6, -1.2, { wander: 3, talk: n => GAME.talkFriend('fido', n) });
    return {
      ...base, exit: exitAt(H.door, .1),
      update(dt, time) {
        const s = ctx.sofia;
        if (swingT >= 0) { swingT += dt; const a = Math.sin(swingT * 3) * .6 * Math.min(1, swingT, 4 - swingT); seat.rotation.x = a; s.pos.set(0, 0, 3 + Math.sin(a) * 2); s.inner.position.y = .55 + (1 - Math.cos(a)) * 2; s.heading = Math.PI; if (swingT > 4) { swingT = -1; s.pos.set(0, 0, 4.4); } }
        else seat.rotation.x *= .95;
        if (slideT >= 0) { slideT += dt; const k = Math.min(1, slideT / 1.6); s.heading = Math.PI; s.pos.set(-7, 0, 1 + k * 3.2); s.inner.position.y = 2 * (1 - k); if (slideT > 1.7) { slideT = -1; sfx.boing(); } }
      },
    };
  },
};

// ---------- Ludvig ----------
function ludvigFacade(kit, T, g, D = sketch(kit, g)) {
  // Bøckmans veg 102: a white house in vertical boards with a dark grey roof and dark timber steps, a gravel yard in front.
  kit.path(g, [[-12, 4], [8, 4]], { w: 7, color: '#c9bfae', y: LAYER.yard });
  const H = kit.house(g, { x: 1, z: -6, w: 9, d: 6, h: 4.6, wall: '#f4f2ec', roof: '#62676e', trim: '#ffffff', door: '#3b3530', windows: 4, roofH: 2.4 });
  kit.box(2.6, .5, 1.4, '#4a3a30', 1, 0, -2.2, g); kit.box(.08, 1, 1.4, '#4a3a30', -.3, .5, -2.2, g); kit.box(.08, 1, 1.4, '#4a3a30', 2.3, .5, -2.2, g);
  const sign = kit.sign('102', -2.6, -2.6, { w: 1.2, h: .6, post: 1.2, bg: '#2f3336', fg: '#ffffff', parent: g });
  // A trampoline in the garden.
  const tramp = new T.Group(); tramp.position.set(8, 0, 0); g.add(tramp);
  kit.cyl(1.9, .1, '#2f3336', 0, .7, 0, tramp); kit.cyl(1.95, .12, '#3b8fd6', 0, .72, 0, tramp, new T.CylinderGeometry(1, 1, 1, 24, 1, true));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; kit.box(.08, .7, .08, '#6a6f74', Math.cos(a) * 1.8, 0, Math.sin(a) * 1.8, tramp); }
  // The garden: an apple tree, flowers, a bush and a football.
  D.tree(-6, -4, { kind: 'apple', s: 1.2 }); D.flowers(-4, -1.8, 8, 1); D.bush(6.2, -3.2, 1.1);
  const football = kit.ball(.28, '#ffffff', 4.5, .28, 1.5, g); kit.ball(.285, '#2f3336', 4.5, .28, 1.5, g).scale.set(.12, .285, .285);
  return { H, sign, tramp, football };
}
export const LUDVIG = {
  ground: { seed: 31 },
  id: 'ludvig', name: 'LUDVIG', view: { x: 2.5, z: -5 },  emoji: '👦', blurb: 'Lek «Ludvig sier»', need: 0,
  landmark: (kit, T, g) => { ludvigFacade(kit, T, g); },
  build(ctx) {
    const { kit, group, T } = ctx, base = outdoor(ctx, this.ground), D = base.D;
    const { H, sign, tramp, football } = ludvigFacade(kit, T, group, D);
    ctx.wall(-3.5, -9, 5.5, -3); ctx.collide(-2.6, -2.6, .4);
    ctx.prop(sign, 'sign', { word: '102', h: 2, r: 1.4 });
    let jumpT = -1;
    ctx.thing({ id: 'tramp', x: 8, z: 2.4, r: 2.2, h: 1.2, emoji: '🤸', label: 'HOPPE', cls: 'mint', obj: tramp, anim: 'squash', gesture: false, action: () => { jumpT = 0; GAME.ride('tramp'); } });
    door(ctx, LUDVIG, { x: H.door.x, z: H.door.z - .2, obj: H.group, door: H.hinge });
    ctx.collide(-6, -4, .6);
    ctx.prop(football, 'ball', { word: 'FOTBALL', h: .6, r: 1.3 });
    // The spider hides behind the bush once Ludvig is her best friend (5 hearts): the car game's last ride.
    if (SAVE.friends.ludvig.hearts >= 5 && !has('spider')) {
      const sp = createSpider(T, {}); sp.group.scale.setScalar(.45); sp.group.position.set(7.2, 0, -4.6); sp.group.rotation.y = .5; group.add(sp.group);
      ctx.thing({ id: 'spider', x: 7.2, z: -3.2, r: 2.4, h: 1.6, emoji: '🕷️', label: 'HVA ER DET?', cls: 'pink', obj: sp.group, action: () => GAME.findSpider(sp) });
      const purple = new T.Color('#7b4cc2'); ctx.anim = (dt, time) => sp.update(dt, 0, time, purple);
    }
    if (!SAVE.party.includes('ludvig')) ctx.npc('ludvig', 2, 1, { wander: 3, talk: n => GAME.talkFriend('ludvig', n) });
    return {
      ...base, exit: { x: H.door.x, z: H.door.z + .6, heading: Math.PI },
      update(dt, time) {
        ctx.anim?.(dt, time);
        if (jumpT >= 0) { jumpT += dt; const s = ctx.sofia; s.pos.set(8, 0, 0); s.inner.position.y = .8 + Math.abs(Math.sin(jumpT * 4)) * 1.4; if (Math.sin(jumpT * 4) * Math.sin((jumpT - dt) * 4) < 0) sfx.boing(); if (jumpT > 3.1) { jumpT = -1; s.pos.set(8, 0, 2.4); } }
      },
    };
  },
};

// ---------- Lianvannet ----------
function lakeFacade(kit, T, g) {
  const water = kit.water(g, 1, -7, 12, 5.2);
  // A wooden jetty out into the water, where she fishes.
  for (let i = 0; i < 5; i++) kit.box(1.8, .12, .8, '#a0683f', -5, .2, -1.5 - i * .85, g);
  for (const z of [-1.6, -4.8]) for (const x of [-5.8, -4.2]) kit.cyl(.08, .6, '#6b4a33', x, -.3, z, g);
  // The kiosk on the shore: a little red boathouse with a white door and an ice-cream sign.
  const K = kit.house(g, { x: 9.2, z: 3.2, rot: -Math.PI / 2, w: 4.4, d: 3.6, h: 2.6, wall: '#b8382e', roof: '#3b3f44', trim: '#ffffff', door: '#ffffff', windows: 1, chimney: false, roofH: 1.4 });
  const sign = kit.sign('KIOSK', 7, 5.6, { w: 1.8, h: .6, post: 1, bg: '#ffffff', fg: '#b8382e', rot: -.3, parent: g });
  // A fishing rod and a bucket at the end of the jetty.
  const rod = new T.Group(); rod.position.set(-4.3, .26, -3.2); g.add(rod);
  const pole = kit.cyl(.03, 2.4, '#6b4a35', 0, 0, 0, rod); pole.rotation.x = -.7; pole.position.set(0, .3, -.6); kit.cyl(.08, .06, '#c9573f', 0, .25, .05, rod).rotation.z = Math.PI / 2;
  kit.cyl(.22, .35, '#7fc7ff', -.9, 0, .3, rod);
  // Reeds along the shore.
  const reeds = new T.Group(); g.add(reeds);
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, x = 1 + Math.cos(a) * 12.6, z = -7 + Math.sin(a) * 5.9; if (z > -2.5 && x > -7 && x < -3) continue; if (z < -11) continue; kit.cyl(.04, .9 + (i % 3) * .3, '#5f8f3a', x, 0, z, reeds); kit.cyl(.06, .22, '#7a5236', x, .9 + (i % 3) * .3, z, reeds); }
  return { water, K, sign, rod, reeds };
}
const LAKE_ROCKS = [[8, -1.6], [10, -2.6], [-10, -3]];
export const LAKE = {
  ground: { seed: 41, trees: 'spruce', back: -16 },
  id: 'lianvannet', view: { x: 3, z: -4 },  name: 'LIANVANNET', emoji: '🦆', blurb: 'Fisk ord ved vannet', need: 0,
  landmark: (kit, T, g) => {
    lakeFacade(kit, T, g); for (const [x, z] of LAKE_ROCKS) kit.rock(g, x, z, 1.2); kit.bench(g, 4, 2, 0);
    const d = createDuck(T); d.group.scale.setScalar(.38); d.group.position.set(7, 0, -8); d.group.rotation.y = Math.PI; d.update?.(0, 0); g.add(d.group);
  },
  build(ctx) {
    const { kit, group, T } = ctx, base = outdoor(ctx, this.ground), D = base.D;
    let peek = 2, peekT = 0, duckT0 = null; // the duck sets off from where it is at the end of the drive (x 7, z -8)
    const { water, K, sign, rod, reeds } = lakeFacade(kit, T, group);
    ctx.collide(1, -7.5, 5.3); for (const x of [-8, -4, 4, 9]) ctx.collide(x, -7.5, 4.2);
    ctx.prop(water, 'water', { word: 'VANN', x: 1, z: -2.2, h: .4, r: 2.4, spread: true });
    ctx.wall(7.4, 1, 11, 5.4); ctx.collide(7, 5.6, .4);
    ctx.prop(sign, 'sign', { word: 'KIOSK', h: 1.8, r: 1.4 });
    door(ctx, LAKE, { x: K.door.x + .2, z: K.door.z, obj: K.group, door: K.hinge, sign: 'KIOSK' });
    // The big duck of Lianvannet (duck.js), swimming round out on the water.
    const duck = createDuck(T); duck.group.scale.setScalar(.38); group.add(duck.group); duck.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
    const duckProp = ctx.prop(duck.group, 'custom', { word: 'AND', x: 1, z: -2.6, h: 1.2, r: 2.4, use: (p, fx) => { sfx.animal('and'); fx.emote({ x: duck.group.position.x, z: duck.group.position.z, h: 2.4 }, pick(['💛', '🦆', '💦'])); sfx.splash(); } });
    ctx.thing({ id: 'fish', x: -5, z: -2.2, r: 2, h: 1.2, sign: 'FISKE', emoji: '🎣', label: 'FISKE', cls: 'sky', obj: rod, anim: 'wobble', action: () => GAME.play('fiske') });
    // The reeds along the shore, and the little yellow chick hiding in them (the first time).
    ctx.prop(reeds, 'thing', { word: 'SIV', x: -9, z: -3, h: 1.4, r: 1.6, anim: 'none', sound: 'whoosh', icon: '🐸', spread: true });
    for (const [x, z] of LAKE_ROCKS) D.rock(x, z, 1.2);
    D.bench(4, 2, 0);
    if (!SAVE.friends.kylling.met) {
      const egg = new T.Group(); egg.position.set(8.6, 0, -1.2); group.add(egg);
      for (let i = 0; i < 7; i++) kit.cyl(.04, 1.1, '#5f8f3a', (i - 3) * .15, 0, (i % 2) * .2, egg);
      const chick = new Actor(T, 'kylling'); chick.pos.set(8.6, -.35, -1.6); group.add(chick.group); chick.group.visible = true;
      ctx.chick = chick; ctx.egg = egg;
      ctx.thing({ id: 'pip', x: 8.6, z: -.6, r: 2.2, h: 1, sign: 'PIP PIP?', emoji: '🐥', label: 'HVA ER DET?', cls: 'sun', obj: egg, anim: 'shake', action: () => GAME.findChick(chick) });
    } else if (!SAVE.party.includes('kylling')) ctx.npc('kylling', 6, 0, { wander: 2.5, talk: n => GAME.talkFriend('kylling', n) });
    if (!SAVE.party.includes('anda')) ctx.npc('anda', -1, 1.5, { wander: 3, talk: n => GAME.talkFriend('anda', n) });
    return {
      ...base, bounds: { ...base.bounds, z0: -10 }, exit: { x: K.door.x - .4, z: K.door.z, heading: Math.PI / 2 },
      update(dt, time) {
        duckT0 ??= time; const a = (time - duckT0) * .12; duck.group.position.set(1 + Math.cos(a) * 6, 0, -8 + Math.sin(a) * 2.4); duck.group.rotation.y = -a + Math.PI; duck.update(dt, time);
        duckProp.x = duck.group.position.x; duckProp.z = Math.max(-3, duck.group.position.z + 4);
        // The little yellow chick hides in the reeds: now and then the reeds shake, it peeks up and says pip pip (louder when she is near).
        if (ctx.chick) {
          const c = ctx.chick, d = Math.hypot(ctx.sofia.pos.x - 8.6, ctx.sofia.pos.z + 1.2); c.speed = 0; peek -= dt;
          if (peek <= 0) { peek = d < 9 ? 3 : 6; peekT = 1.2; ctx.engine.poke(ctx.egg, 'shake', { amp: .8 }); if (d < 12) { sfx.animal('kylling'); GAME.ui.emote({ pos: { x: 8.6, y: 0, z: -1.4 }, h: 1.3 }, d < 9 ? '🐥' : '❓', 1300); } }
          peekT = Math.max(0, peekT - dt); c.inner.position.y = (peekT > 0 ? Math.sin(Math.min(1, (1.2 - peekT) / 1.2) * Math.PI) * .7 : 0) + Math.abs(Math.sin(time * 5)) * .04; c.update(dt, time);
        }
      },
    };
  },
};

// ---------- the farm ----------
function farmFacade(kit, T, g) {
  const H = kit.house(g, { x: -2, z: -6.5, w: 10, d: 6.5, h: 4, wall: '#b8382e', roof: '#5e636b', trim: '#ffffff', door: '#7a2a22', windows: 2, roofH: 3, chimney: false, boards: true });
  H.hinge.visible = false;
  kit.box(3.2, 3, .14, '#ffffff', -2, 0, -3.2, g);
  // The big barn door slides to the side (poke with its own fn).
  const bd = new T.Group(); bd.position.set(-2, 0, -3.12); g.add(bd);
  kit.box(2.8, 2.6, .16, '#7a2a22', 0, 0, 0, bd); kit.box(2.6, .12, .05, '#ffffff', 0, 1.3, .09, bd).rotation.z = .75; kit.box(2.6, .12, .05, '#ffffff', 0, 1.3, .09, bd).rotation.z = -.75;
  kit.fence(g, [[3, -4], [12, -4], [12, 4], [3, 4], [3, 1.5]], { color: '#e9dcc2' });
  // The tractor (tractor.js), parked in the yard in farm red.
  const T0 = createTractor(T); T0.group.scale.setScalar(.85); T0.group.position.set(9.3, 0, 7); T0.group.rotation.y = -.7; g.add(T0.group); T0.update(0, 0, 0, new T.Color('#d33a2c'));
  T0.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
  // Hay bales and a trough.
  const hay = [[-8, -2], [-9.2, -1.2], [-8.5, -3.2]].map(([x, z]) => { const b = kit.cyl(.7, 1.1, '#e8c66a', x, 0, z, g); b.rotation.z = Math.PI / 2; b.position.y = .7; return [b, x, z]; });
  kit.box(2, .6, .7, '#8a5a3b', 7.5, 0, -2.8, g);
  return { H, bd, tr: T0.group, tractor: T0, hay };
}
export const FARMPLACE = {
  ground: { seed: 51, color: '#93c96c', color2: '#b5d77e' },
  id: 'gard', view: { x: 0, z: -5 },  name: 'BONDEGÅRDEN', emoji: '🚜', blurb: 'Gi dyra mat', need: 6,
  landmark: (kit, T, g) => farmFacade(kit, T, g),
  build(ctx) {
    const { kit, group, T } = ctx, base = outdoor(ctx, this.ground), D = base.D;
    const { H, bd, tr, tractor, hay } = farmFacade(kit, T, group);
    ctx.wall(-7, -9.8, 3, -3.2);
    ctx.wall(2.8, -4.2, 12.2, -3.8); ctx.wall(11.8, -4, 12.2, 4); ctx.wall(2.8, 3.8, 12.2, 4.2); ctx.wall(2.8, 1.5, 3.2, 4);
    const slideBarn = (o, k, t, b) => { o.position.x = b.p.x + 2.7 * Math.min(1, k / .2, (1 - k) / .3); };
    door(ctx, FARMPLACE, { x: -2, z: -2, obj: H.group, sign: 'LÅVE', pokes: [[bd, 'none', { dur: 1.9, fn: slideBarn }]] });
    // The hay bales (the facade draws them, with the trough and the tractor), and a box of apples.
    for (const [b, x, z] of hay) { ctx.collide(x, z, .8); ctx.prop(b, 'hay', { word: 'HØY', h: 1.4, r: 1.6 }); }
    ctx.collide(9.1, 6.8, 1.6); ctx.collide(9.9, 7.7, 1.2);
    // The tractor: it putters; once she has fed the animals twice it is hers, to drive (choose it in the garage).
    ctx.prop(tr, 'custom', { word: 'TRAKTOR', x: 9.3, z: 4.6, h: 2.8, r: 2.6, use: (p, fx) => {
      ctx.engine.poke(tr, 'hop', { amp: .25 }); sfx.engine(); setTimeout(() => sfx.engine(), 260); puff = 2.5;
      GAME.ui.talk({ pos: { x: 9.3, y: 0, z: 7 }, h: 3 }, { text: has('tractor') ? 'Traktoren er din! Velg den i garasjen.' : `Gi dyra mat to ganger, så får du traktoren! (${Math.min(2, SAVE.rounds.gard || 0)} av 2)`, ms: 3000 });
    } });
    let puff = 0;
    // Simple farm animals: two sheep and some hens (the farm game's animals).
    const sheep = [];
    // (Each animal is an outer group that the place moves, round an inner one that bounces when she taps it.)
    for (const [x, z] of [[9, 1.5], [6, -1]]) { const g = new T.Group(), b = new T.Group(); g.position.set(x, 0, z); group.add(g); g.add(b);
      const wool = kit.mat('#fbf8f0', { flat: true }), face = kit.mat('#3a302b');
      for (let i = 0; i < 9; i++) kit.mesh(kit.G.ico, wool, (i % 3 - 1) * .26, .78 + (i % 2) * .14, (Math.floor(i / 3) - 1) * .26, .3, .27, .3, b);
      for (const [lx, lz] of [[-.18, -.24], [.18, -.24], [-.18, .24], [.18, .24]]) { kit.box(.08, .48, .08, '#2f2a28', lx, 0, lz, b); kit.box(.1, .06, .12, '#1c1c22', lx, 0, lz - .02, b); }
      const head = new T.Group(); head.position.set(0, .95, -.5); b.add(head); kit.mesh(kit.G.sph, face, 0, 0, -.06, .17, .2, .22, head); kit.mesh(kit.G.ico, wool, 0, .14, .03, .16, .12, .16, head);
      for (const sx of [-1, 1]) { kit.mesh(kit.G.sph, face, sx * .2, .04, 0, .1, .04, .06, head).rotation.z = sx * .3; kit.ball(.03, '#ffffff', sx * .08, .05, -.22, head); kit.ball(.018, '#1c1c22', sx * .08, .05, -.245, head); }
      kit.mesh(kit.G.ico, wool, 0, .82, .42, .1, .1, .1, b); sheep.push(g); ctx.prop(g, 'sheep', { word: 'SAU', h: 1.3, r: 2.4, hopObj: b }); }
    const hens = [];
    for (let i = 0; i < 4; i++) { const g = new T.Group(), b = new T.Group(); g.position.set(-4 + i * 1.3, 0, 2 + (i % 2)); group.add(g); g.add(b); const fe = i % 2 ? '#c9573f' : '#fbf8f0'; kit.mesh(kit.G.sph, fe, 0, .36, .02, .2, .19, .25, b); kit.mesh(kit.G.cone, fe, 0, .5, .24, .1, .22, .07, b).rotation.x = -.5;
      for (const sx of [-1, 1]) { kit.mesh(kit.G.sph, fe, sx * .17, .38, .04, .05, .12, .16, b); kit.box(.03, .18, .03, '#ffb020', sx * .07, 0, 0, b); }
      g.head = new T.Group(); g.head.position.set(0, .58, -.16); b.add(g.head); kit.ball(.12, fe, 0, 0, 0, g.head); kit.mesh(kit.G.box, '#e03b3b', 0, .13, .01, .04, .1, .12, g.head); kit.mesh(kit.G.sph, '#e03b3b', 0, -.09, -.1, .03, .05, .03, g.head);
      kit.mesh(kit.G.cone, '#ffb020', 0, -.01, -.15, .035, .09, .035, g.head).rotation.x = -Math.PI / 2; for (const sx of [-1, 1]) kit.ball(.02, '#1c1c22', sx * .07, .03, -.08, g.head);
      hens.push(g); g.prop = ctx.prop(g, 'hen', { word: 'HØNE', h: .9, r: 1.3, hopObj: b }); }
    const apples = new T.Group(); group.add(apples);
    ctx.thing({ id: 'feed', x: 2, z: -1.5, r: 2.2, h: 1.4, sign: 'DYREMAT', emoji: '🧺', label: 'GI MAT', cls: 'sun', obj: apples, anim: 'squash', action: () => GAME.play('gard') });
    kit.box(1.4, .8, .8, '#a0683f', 2, 0, -2.4, apples); kit.ball(.25, '#e03b3b', 1.7, .95, -2.4, apples); kit.ball(.25, '#ff9a3c', 2.2, .95, -2.3, apples); ctx.collide(2, -2.4, .8);
    if (!SAVE.party.includes('gris')) ctx.npc('gris', 7, .5, { wander: 2.5, talk: n => GAME.talkFriend('gris', n) });
    D.bush(-11, -6, 1.2); D.flowers(5, 6, 8, 1.2, 4);
    return {
      ...base, exit: { x: -2, z: -1.6, heading: Math.PI },
      update(dt, time) {
        puff = Math.max(0, puff - dt); tractor.update(dt, puff > 0 ? .6 : 0, time); grooveModel(tr, .85, .6, .28);
        sheep.forEach((g, i) => { g.rotation.y = Math.sin(time * .3 + i * 2) * 1.5; g.position.y = Math.abs(Math.sin(time * 1.5 + i)) * .03; });
        hens.forEach((g, i) => { const a = time * .5 + i * 1.7; g.position.x = -4 + i * 1.3 + Math.sin(a) * .8; g.rotation.y = Math.cos(a) > 0 ? -Math.PI / 2 : Math.PI / 2; g.head.position.y = .58 - Math.max(0, Math.sin(time * 6 + i)) * .12; g.prop.x = g.position.x; });
      },
    };
  },
};

// ---------- the rocket base ----------
function rocketFacade(kit, T, g) {
  kit.path(g, [[-12, 3], [12, 3]], { w: 10, color: '#b9bfc4', y: LAYER.yard });
  kit.cyl(3.4, .35, '#7d8287', 3, 0, -4, g);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; kit.box(.3, .05, .3, '#ffd34d', 3 + Math.cos(a) * 3, .36, -4 + Math.sin(a) * 3, g); }
  // The rocket from the car game, standing on its tail on the pad, nose up (it faces −z, as the rides do).
  const rk = createRocket(T, {}); const holder = new T.Group(); holder.position.set(3, .35, -4); g.add(holder);
  rk.group.rotation.x = Math.PI / 2; rk.group.position.y = 3.1; rk.group.scale.setScalar(1.1); holder.add(rk.group); rk.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
  rk.update(0, 0, 0, new T.Color('#d94a4a'));
  const tower = new T.Group(); tower.position.set(6.6, 0, -4); g.add(tower);
  for (const [x, z] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) kit.box(.12, 7, .12, '#d33a2c', x, 0, z, tower);
  for (let y = 1; y < 7; y += 1.2) kit.box(1.1, .1, 1.1, '#d33a2c', 0, y, 0, tower);
  const B = kit.building(g, { x: -6, z: -6.5, w: 8, d: 5.5, h: 3.4, wall: '#e9eef2', accent: '#3b6fd6', name: 'KONTROLL', glassW: .7, doorX: 2.4 });
  const dish = new T.Group(); dish.position.set(-8.5, 3.6, -6.5); g.add(dish); kit.mesh(new T.SphereGeometry(1.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3), kit.mat('#ffffff', { rough: .4 }), 0, 0, 0, 1, 1, 1, dish).rotation.x = Math.PI * .7;
  return { rk, holder, tower, B, dish };
}
export const ROCKET = {
  ground: { seed: 61, color: '#a8c98a', color2: '#c3d6a0' },
  id: 'rakettbasen', view: { x: -1, z: -4.5 },  name: 'RAKETTBASEN', emoji: '🚀', blurb: 'Fly til planetene', need: 25,
  landmark: (kit, T, g) => rocketFacade(kit, T, g),
  build(ctx) {
    const { kit, group, T } = ctx, base = outdoor(ctx, this.ground);
    const { rk, holder, tower, B, dish } = rocketFacade(kit, T, group);
    ctx.collide(3, -4, 3.5); ctx.collide(6.6, -4, .9); ctx.wall(-10, -9.3, -2, -3.7);
    let launch = -1, spin = .3; const red = new T.Color('#d94a4a');
    ctx.prop(tower, 'thing', { word: 'TÅRN', x: 6.6, z: -2.8, h: 4, r: 1.8, anim: 'wobble', amp: .3, sound: 'tap' });
    ctx.prop(dish, 'custom', { word: 'ANTENNE', x: -8.5, z: -3.4, h: 4, r: 2, use: (p, fx) => { spin = 4; sfx.whoosh(); fx.emote(p, '📡'); setTimeout(() => { spin = .3; }, 2500); } });
    ctx.thing({ id: 'mission', x: -6, z: -2.6, r: 2.4, h: 2.4, sign: 'OPPDRAG', emoji: '🚀', label: 'FLY', cls: 'pink', obj: holder, anim: 'shake', action: () => GAME.play('rakett', { onLaunch: () => { launch = 0; } }) });
    ctx.thing({ id: 'door', x: B.door.x, z: B.door.z - .6, r: 1.6, h: 2.4, sign: 'DØR', emoji: '🚪', label: 'GÅ INN', cls: 'sky', obj: B.group, anim: false, slide: B.slide, action: () => GAME.goIn(ROCKET.inside) });
    const laika = KEEP.laika ??= new Actor(T, 'fido', { colour: '#f4f1ea' });
    ctx.npc('laika', -2, 1, { actor: laika, wander: 3, talk: () => GAME.chat(laika, 'ROMHUNDEN LAIKA', pick(['Voff! Klar for avgang?', 'Jeg har vært i rommet!', '3 … 2 … 1 … VOFF!']), .95) });
    return {
      ...base, exit: { x: B.door.x, z: B.door.z - .4, heading: Math.PI },
      update(dt, time) {
        dish.rotation.y += dt * spin; rk.update(dt, launch >= 0 ? 30 : 0, time, red);
        if (launch >= 0) { launch += dt; const k = launch; holder.position.y = .35 + (k < 2.2 ? (k * k) * 6 : Math.max(0, 29 - (k - 2.2) * 30)); holder.rotation.y = k * 2; if (k > 3.3) { launch = -1; holder.position.y = .35; holder.rotation.y = 0; } }
      },
    };
  },
};

// ---------- the ice rink ----------
function rinkFacade(kit, T, g) {
  const B = kit.building(g, { x: 0, z: -9.5, w: 20, d: 5, h: 6, wall: '#dfe7ec', accent: '#2f5f8a', name: 'DALGÅRD ISHALL', glassW: .5, doorX: -8.6 });
  const rink = { x: 0, z: -1.5, w: 16, d: 9 };
  kit.mesh(kit.G.box, new T.MeshStandardMaterial({ color: '#f2fbff', roughness: .3, emissive: '#cfeaf7', emissiveIntensity: .45 }), rink.x, .04, rink.z, rink.w, .08, rink.d, g, false);
  for (const [x, z, w, d] of [[0, -rink.d / 2 - 1.5, rink.w, .2], [-rink.w / 2, -1.5, .2, rink.d], [rink.w / 2, -1.5, .2, rink.d], [-4.6, rink.d / 2 - 1.5, rink.w / 2 - 1.6, .2], [4.6, rink.d / 2 - 1.5, rink.w / 2 - 1.6, .2]]) kit.box(w, .7, d, '#ffffff', x, 0, z, g);
  const goals = [-6, 6].map(x => { const gg = new T.Group(); gg.position.set(x, 0, -1.5); g.add(gg); kit.box(.1, 1.2, 2, '#c62828', 0, 0, 0, gg); return gg; });
  return { B, rink, goals };
}
export const RINK = {
  ground: { seed: 71, color: '#a9cf8e', color2: '#e8f2f5' },
  id: 'ishall', view: { x: 0, z: -6 },  name: 'ISHALLEN', emoji: '⛸️', blurb: 'Skøyt bokstavene', need: 15,
  landmark: (kit, T, g) => rinkFacade(kit, T, g),
  build(ctx) {
    const { kit, group, T } = ctx, base = outdoor(ctx, this.ground);
    const { B, rink, goals } = rinkFacade(kit, T, group);
    ctx.wall(-10, -12, 10, -7);
    // The rink: ice, white boards, a gap to skate in at the front.
    ctx.wall(-8.2, -6.2, 8.2, -5.9); ctx.wall(-8.2, -6, -7.9, 3); ctx.wall(7.9, -6, 8.2, 3); ctx.wall(-8.2, 2.9, -1.4, 3.15); ctx.wall(1.4, 2.9, 8.2, 3.15);
    goals.forEach(g => ctx.prop(g, 'thing', { word: 'MÅL', h: 1.4, r: 1.8, anim: 'wobble', amp: .4, sound: 'tap', icon: '🏒' }));
    const skate = createSkate({ engine: ctx.engine, ui: GAME.ui, kit, T, group, rink, onDone: s => GAME.afterSkate(s) });
    const sr = new T.Group(); sr.position.set(2.6, 0, 4.3); group.add(sr); kit.box(1.4, .5, .5, '#a0683f', 0, 0, 0, sr);
    for (let i = 0; i < 3; i++) { kit.box(.22, .2, .4, ['#ff7aa8', '#ffffff', '#7fc7ff'][i], -.45 + i * .45, .5, 0, sr); kit.box(.3, .03, .04, '#c7d0d6', -.45 + i * .45, .5, .2, sr); }
    ctx.collide(2.6, 4.3, .6);
    ctx.thing({ id: 'skates', x: 0, z: 4.2, r: 2, h: 1.2, sign: 'SKØYTER', emoji: '⛸️', obj: sr, anim: 'squash', label: () => skate.active ? 'AVSLUTT' : 'SKØYT', cls: 'sky', action: () => { if (skate.active) skate.stop(); else if (GAME.isNight()) GAME.closedNow(); else skate.start(); } });
    // The door into the hall is round the side of the rink, on the left.
    ctx.thing({ id: 'door', x: -9.2, z: -6.2, r: 1.8, h: 2.4, sign: 'DØR', emoji: '🚪', label: 'GÅ INN', cls: 'sky', obj: B.group, anim: false, slide: B.slide, when: () => !skate.active, action: () => GAME.goIn(RINK.inside) });
    // Stjerne the unicorn skates round and round.
    const st = SAVE.party.includes('stjerne') ? null : ctx.npc('stjerne', 0, -1.5, { still: true, talk: n => GAME.talkFriend('stjerne', n) });
    return {
      ...base, skate, exit: { x: -9.6, z: -5.6, heading: Math.PI },
      update(dt, time) {
        skate.update(dt, time);
        if (st && !skate.active) { const a = time * .45, x = Math.cos(a) * 5.5, z = -1.5 + Math.sin(a) * 2.8; const p = st.actor.pos; if (Math.hypot(ctx.sofia.pos.x - p.x, ctx.sofia.pos.z - p.z) > 3) { st.actor.face(x, z, .3); p.set(x, 0, z); st.actor.speed = 2.5; } }
        else if (st) st.actor.speed = 0;
      },
    };
  },
};

KIWI.inside = KIWI_INSIDE; KINDERGARTEN.inside = KINDERGARTEN_INSIDE; LUDVIG.inside = LUDVIG_INSIDE; LAKE.inside = KIOSK_INSIDE; FARMPLACE.inside = BARN_INSIDE; RINK.inside = RINK_INSIDE; ROCKET.inside = CONTROL_INSIDE;
export const PLACES = [HOME, KIWI, KINDERGARTEN, LUDVIG, LAKE, FARMPLACE, RINK, ROCKET];
for (const p of PLACES) {
  p.need = p.need || 0;
  p.ground = p.ground || {};
  p.carSpot = p.carSpot || { x: -11.5, z: 5.2 };
  p.arriveSpot = p.arriveSpot || { x: -9.5, z: 5.6 }; // where she gets out of the car
  if (!p.open) p.open = () => SAVE.totalStars >= p.need || (SAVE.visits[p.id] || 0) > 0;
  if (!p.lockText) p.lockText = () => `🔒 Samle ${p.need} ⭐ (du har ${SAVE.totalStars})`;
}
export const placeById = id => PLACES.find(p => p.id === id) || HOME;
