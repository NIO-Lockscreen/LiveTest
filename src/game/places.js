// The places to drive to. Each has a friend or two who live there, a game, something to visit, something to unlock, and an inside to go
// into through its door (interiors.js). The names and the places are from Sofia's car game (Byåsen, Trondheim): KIWI, Skjermvegen barnehage,
// Ludvig at Bøckmans veg 102, Lianvannet with the big duck, Dalgård ishall; and from her space game, the rocket. The farm is new: it is
// where the pig lives. Places open one by one as she collects stars (need), so there is always somewhere new to look forward to.
//
// Each place's main buildings are drawn by its facade, which the drive also draws at the end of the road (landmark), placed so that the car
// stops exactly where it then stands parked at the place: the drive ends at the place itself.
import { clamp, pick, rnd, wait } from './util.js';

// Common scenery: ground, the road along the front where the car parks, and trees round the edge (all of them can be tapped).
export const LAYER = { yard: .015, road: .025 }; // (kit.streets draws both)
const KEEP = {}; // characters who live at a place but are not friends: made once
function outdoor(ctx, { seed = 1, color = '#86c266', color2 = '#a2d27b', trees = 'mixed', x0 = -15, x1 = 15, back = -12, snowman = null, xmas = null, street = {} } = {}) {
  const { kit, group } = ctx, D = decorate(ctx);
  kit.ground(group, { w: 160, d: 160, color, color2, seed });
  // Flat things lie in layers a centimetre apart: the drive and the yard, the road on their edge, the tracks on that (layers at one height
  // fight over who is drawn and flicker as the camera moves).
  kit.streets(group, street);
  edge(D.tree, D.lamp, { seed, trees, x0, x1, back }); festive(kit, { snowman, xmas }, D.snowman, D.xmas);
  return { D, car: { x: -11.5, z: 5.2, heading: 0 }, spawn: { x: -7.5, z: 6.5, heading: Math.PI }, arrive: { x: -9.5, z: 5.6, heading: Math.PI }, bounds: { x0: x0 + 1, x1: x1 - 1, z0: back + 2, z1: 10.4 } };
}
// The trees round the edge and the lamps: the same at the place (to tap) and at the end of the drive (placeEdge), so they are there already.
function edge(tree, lamp, { seed = 1, trees = 'mixed', x0 = -15, x1 = 15, back = -12 } = {}) {
  for (let i = 0; i < 18; i++) { const x = x0 + i * ((x1 - x0) / 17); tree(x + (i % 2) * .7, back - (i % 3) * .9, { kind: trees === 'spruce' || i % 3 === 0 ? 'spruce' : i % 3 === 1 ? 'round' : 'birch', s: 1.3 + (i % 4) * .15, seed: seed * 100 + i }); }
  for (const z of [-8, -3, 2, 7]) { tree(x0 - .8, z, { kind: 'spruce', s: 1.4, seed: seed + z }); tree(x1 + .8, z + 1, { kind: z % 2 ? 'round' : 'spruce', s: 1.3, seed: seed - z }); }
  lamp(x0 + 1.2, -2); lamp(x1 - 1.5, 4); lamp(-4, back + 3.5);
}
// In winter each place has its snowman, and at Christmas a tree with lights (where: in the place's ground).
function festive(kit, { snowman = null, xmas = null } = {}, man, tree) { if (kit.winter && snowman) man(snowman[0], snowman[1], { rot: snowman[2] || 0, s: snowman[3] || 1, scarf: snowman[4] || '#e2353f' }); if (kit.christmas && xmas) tree(xmas[0], xmas[1], { s: xmas[2] || 1 }); }
export function placeEdge(kit, g, ground) { edge((x, z, o) => kit.tree(g, x, z, o), (x, z) => kit.lampPost(g, x, z), ground); festive(kit, ground, (x, z, o) => kit.snowman(g, x, z, o), (x, z, o) => kit.christmasTree(g, x, z, o)); }
const door = (ctx, def, o) => ctx.thing({ id: 'door', r: 2, h: 2.4, sign: 'DØR', emoji: '🚪', label: 'GÅ INN', cls: 'sky', anim: false, ...o, action: () => GAME.goIn(def.inside) });
const exitAt = (p, dz = .3) => ({ x: p.x, z: p.z + dz, heading: Math.PI });

// ---------- KIWI ----------
function kiwiFacade(kit, T, g) {
  for (let x = -10; x <= 10; x += 2.6) kit.box(.12, .012, 3, '#f4f0e0', x, LAYER.yard + .002, 4, g);
  return kit.kiwiStore(g, { x: 1, z: -5.5, pylon: [9.6, 9.2] });
}
export const KIWI = {
  ground: { seed: 11, street: { yard: { z0: -.6, z1: 7.6, x1: 13.6 } }, xmas: [-6.2, .9, .95], snowman: [5.4, 9.3, -.2, .95] },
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
  const fence = kit.fence(g, [[-6.5, 9.5], [13, 9.5]]);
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
  ground: { seed: 21, color: '#8cc96a', xmas: [-6.3, -1.5, 1], snowman: [-7.2, 9.2, .3, .9, '#3f8ff0'] },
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
    if (!SAVE.party.includes('fido')) ctx.npc('fido', 2.6, -1.2, { wander: 3, talk: n => GAME.talkFriend('fido', n) });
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
  const H = kit.house(g, { x: 1, z: -6, w: 9, d: 6, h: 4.6, wall: '#f4f2ec', roof: '#62676e', trim: '#ffffff', door: '#3b3530', windows: 4, roofH: 2.4 });
  kit.box(2.6, .5, 1.4, '#4a3a30', 1, 0, -2.2, g); kit.box(.08, 1, 1.4, '#4a3a30', -.3, .5, -2.2, g); kit.box(.08, 1, 1.4, '#4a3a30', 2.3, .5, -2.2, g);
  const sign = kit.sign('102', -2.6, -2.6, { w: 1.2, h: .6, post: 1.2, bg: '#2f3336', fg: '#ffffff', parent: g });
  // A football goal in the garden (the trampoline is William's, round the corner).
  const goal = new T.Group(); goal.position.set(8.2, 0, .2); goal.rotation.y = -Math.PI / 2; g.add(goal);
  for (const sx of [-1.5, 1.5]) kit.box(.12, 1.6, .12, '#ffffff', sx, 0, 0, goal);
  kit.box(3.12, .12, .12, '#ffffff', 0, 1.55, 0, goal); kit.box(.08, .08, 1.2, '#dcdcdc', -1.5, 0, -.6, goal); kit.box(.08, .08, 1.2, '#dcdcdc', 1.5, 0, -.6, goal);
  const netMat = new T.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .35, side: T.DoubleSide, depthWrite: false });
  const back = kit.mesh(new T.PlaneGeometry(3, 1.75), netMat, 0, .8, -.6, 1, 1, 1, goal, false); back.rotation.x = -.45;
  for (const sx of [-1.5, 1.5]) { const side = kit.mesh(new T.PlaneGeometry(1.2, 1.6), netMat, sx, .78, -.4, 1, 1, 1, goal, false); side.rotation.y = Math.PI / 2; }
  // The garden: an apple tree, flowers, a bush and a football.
  D.tree(-6, -4, { kind: 'apple', s: 1.2 }); D.flowers(-4, -1.8, 8, 1); D.bush(6.2, -3.2, 1.1);
  const football = new T.Group(); football.position.set(4.5, .28, 1.5); g.add(football);
  kit.ball(.28, '#ffffff', 0, 0, 0, football); kit.ball(.285, '#2f3336', 0, 0, 0, football).scale.set(.12, .285, .285);
  // A bird box on a post, a sprinkler on the lawn, and his kick scooter on the gravel.
  const birdbox = new T.Group(); birdbox.position.set(-8.4, 0, -1.2); g.add(birdbox);
  kit.box(.12, 1.8, .12, '#8a5a3b', 0, 0, 0, birdbox); kit.box(.6, .6, .5, '#5aa0d8', 0, 1.8, 0, birdbox);
  const bbr = kit.mesh(kit.prism, '#c9573f', 0, 2.4, 0, .62, .35, .72, birdbox); bbr.rotation.y = Math.PI / 2; kit.ball(.08, '#1c1c22', 0, 2.12, .26, birdbox);
  const sprinkler = new T.Group(); sprinkler.position.set(-1.4, 0, -1.6); g.add(sprinkler);
  kit.cyl(.25, .08, '#2f7fd6', 0, 0, 0, sprinkler); kit.cyl(.05, .3, '#9aa1a6', 0, .08, 0, sprinkler);
  const spArm = new T.Group(); spArm.position.y = .38; sprinkler.add(spArm); kit.box(.7, .05, .06, '#ffd23a', 0, 0, 0, spArm);
  const scooter = new T.Group(); scooter.position.set(-2.4, 0, 2.6); scooter.rotation.y = .4; g.add(scooter);
  kit.box(.22, .06, .9, '#e5373a', 0, .1, 0, scooter);
  for (const z of [-.42, .42]) kit.mesh(kit.G.cyl, '#1c1c22', 0, .09, z, .09, .06, .09, scooter).rotation.z = Math.PI / 2;
  kit.box(.05, .9, .05, '#9aa1a6', 0, .13, -.42, scooter); kit.box(.5, .05, .05, '#1c1c22', 0, 1.03, -.42, scooter);
  return { H, sign, goal, football, birdbox, sprinkler, spArm, scooter };
}
export const LUDVIG = {
  ground: { seed: 31, street: { color: '#c9bfae', yard: { z0: .4, z1: 7.5, x1: 11.4 } }, snowman: [-6.4, 9.2, .3, 1, '#2f9e57'], xmas: [-9.9, -1.2, .85] },
  id: 'ludvig', name: 'LUDVIG', view: { x: 2.5, z: -5 },  emoji: '👦', blurb: 'Lek «Ludvig sier»', need: 0,
  landmark: (kit, T, g) => { ludvigFacade(kit, T, g); },
  build(ctx) {
    const { kit, group, T } = ctx, base = outdoor(ctx, this.ground), D = base.D;
    const { H, sign, goal, football, birdbox, sprinkler, spArm, scooter } = ludvigFacade(kit, T, group, D);
    ctx.collide(-8.4, -1.2, .4);
    ctx.prop(birdbox, 'custom', { word: 'FUGLEKASSE', h: 2.6, r: 1.4, use: (p, fx) => { ctx.sofia.act('reach', .5); ctx.engine.poke(birdbox, 'wobble', { amp: .4 }); babble('pip pip', 2.3); setTimeout(() => fx.emote({ x: p.x, z: p.z, h: 2.9 }, pick(['🐦', '🐣', '🪺'])), 300); } });
    // The sprinkler: it turns and sprays for a few seconds, and she dances in it.
    let spray = 0, sprayFx = null;
    ctx.prop(sprinkler, 'custom', { word: 'VANNSPREDER', h: .6, r: 1.4, use: (p, fx) => { spray = 3.5; sprayFx = fx; sfx.splash(); ctx.sofia.act('dance', 2.4); } });
    // The kick scooter: a lap round the gravel on it.
    let scoot = -1; const scHome = scooter.position.clone(), scRot = scooter.rotation.y, scC = { x: scHome.x + 1.8, z: scHome.z };
    ctx.prop(scooter, 'custom', { word: 'SPARKESYKKEL', h: 1.2, r: 1.4, use: () => { if (scoot >= 0) return; scoot = 0; GAME.ride('scooter'); sfx.whoosh(); } });
    ctx.wall(-3.5, -9, 5.5, -3); ctx.collide(-2.6, -2.6, .4);
    ctx.prop(sign, 'sign', { word: '102', h: 2, r: 1.4 });
    // The goal: a tap and she kicks the ball into the net (and it rolls back).
    ctx.collide(8.2, -1.3, .3); ctx.collide(8.2, 1.7, .3);
    ctx.prop(goal, 'custom', { word: 'MÅL', x: 7.4, z: .2, h: 1.9, r: 1.8, anim: 'none', use: (p, fx) => {
      const s = ctx.sofia; s.face(8.2, .2); s.act('hop', .5); sfx.boing();
      ctx.engine.poke(football, 'none', { dur: 2.2, fn: (o, k, t, b) => { const go = Math.min(1, k / .35), back = Math.max(0, (k - .6) / .4), e = go - back * back * (3 - 2 * back);
        o.position.set(b.p.x + (8.9 - b.p.x) * e, b.p.y + Math.sin(Math.min(1, k / .35) * Math.PI) * .9 * (1 - back), b.p.z + (.2 - b.p.z) * e); o.rotation.x = -k * 12; } });
      setTimeout(() => { sfx.right(); ctx.engine.poke(goal, 'wobble', { amp: .4 }); fx.emote({ x: 8.2, z: .2, h: 2 }, pick(['⚽', '🥅', '🎉'])); }, 750);
    } });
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
        if (spray > 0) {
          spray -= dt; spArm.rotation.y += dt * 7;
          for (const e of [-1, 1]) if (Math.random() < .7) { const a = spArm.rotation.y, ex = Math.cos(a) * .35 * e, ez = -Math.sin(a) * .35 * e; sprayFx?.bit('drop', '#9fd8ff', sprinkler.position.x + ex, .45, sprinkler.position.z + ez, { vx: ex * 6, vy: 3, vz: ez * 6, size: .05, life: .9, g: -9, geom: 'ball' }); }
        }
        if (scoot >= 0) {
          scoot += dt; const k = Math.min(1, scoot / 2.8), a = Math.PI + k * Math.PI * 2, s = ctx.sofia;
          s.pos.set(scC.x + Math.cos(a) * 1.8, 0, scC.z + Math.sin(a) * 1.8); s.heading = Math.PI - a; // facing along the circle
          s.inner.position.y = .14; scooter.position.set(s.pos.x, 0, s.pos.z); scooter.rotation.y = s.heading;
          if (k >= 1) { scoot = -1; s.inner.position.y = 0; scooter.position.copy(scHome); scooter.rotation.y = scRot; s.pos.set(scHome.x + .9, 0, scHome.z + .5); }
        }
      },
    };
  },
};

// ---------- William ----------
// William is five, with orange hair (kids.js). A white house with a black roof and a blue door, a gravel yard, and in the garden the big
// trampoline with a safety net: HOPPE to jump on it, and his game, HOPP MED WILLIAM (games-read.js), where they jump together.
function williamFacade(kit, T, g, D = sketch(kit, g)) {
  const H = kit.house(g, { x: -1, z: -6.2, w: 10, d: 6, h: 3.4, wall: '#fbfbf7', roof: '#2b2f33', trim: '#ffffff', door: '#2f7fd6', windows: 4, roofH: 2.3 });
  kit.box(2.2, .3, 1.2, '#9a9186', H.door.x, 0, -2.6, g);
  const sign = kit.sign('WILLIAM', -5.8, -2.4, { w: 2.4, h: .6, post: 1.1, bg: '#e8711f', fg: '#ffffff', parent: g });
  // The trampoline: a black mat on legs, a padded blue rim, and a net round it on poles.
  const tramp = new T.Group(); tramp.position.set(5.8, 0, .9); g.add(tramp);
  kit.cyl(2.3, .08, '#2b2f33', 0, .78, 0, tramp);
  kit.cyl(2.42, .16, '#2f7fd6', 0, .72, 0, tramp, new T.CylinderGeometry(1, 1, 1, 30, 1, true));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; kit.box(.08, .74, .08, '#6a6f74', Math.cos(a) * 2.2, 0, Math.sin(a) * 2.2, tramp); kit.box(.06, 1.9, .06, '#2b2f33', Math.cos(a) * 2.42, .86, Math.sin(a) * 2.42, tramp); }
  const net = kit.mesh(new T.CylinderGeometry(1, 1, 1, 30, 1, true), new T.MeshStandardMaterial({ color: '#1c1c22', transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false }), 0, 1.75, 0, 2.42, 1.8, 2.42, tramp, false);
  kit.cyl(2.44, .07, '#2f7fd6', 0, 2.64, 0, tramp, new T.CylinderGeometry(1, 1, 1, 30, 1, true));
  // His bike against the wall, a toy dinosaur on the lawn, a birch, a bush and flowers.
  const bike = new T.Group(); bike.position.set(3.6, 0, -2.75); g.add(bike);
  for (const x of [-.45, .45]) { const w = kit.mesh(new T.TorusGeometry(.26, .05, 8, 20), '#1c1c22', x, .3, 0, 1, 1, 1, bike); void w; }
  kit.box(.95, .06, .06, '#e8711f', 0, .48, 0, bike).rotation.z = .2; kit.box(.06, .4, .06, '#e8711f', -.1, .3, 0, bike).rotation.z = -.3; kit.box(.2, .05, .1, '#1c1c22', -.2, .7, 0, bike); kit.box(.05, .05, .4, '#1c1c22', .4, .74, 0, bike);
  const dino = new T.Group(); dino.position.set(-3.5, 0, 1.6); dino.rotation.y = .6; g.add(dino);
  kit.mesh(kit.G.sph, '#5ccf66', 0, .45, 0, .32, .26, .45, dino); kit.mesh(kit.G.sph, '#5ccf66', 0, .78, -.42, .18, .17, .22, dino); kit.mesh(kit.G.cone, '#5ccf66', 0, .4, .52, .12, .5, .12, dino).rotation.x = Math.PI / 2 + .3;
  for (const sx of [-.14, .14]) kit.box(.1, .3, .12, '#3f9a45', sx, 0, .05, dino);
  for (let i = 0; i < 4; i++) kit.mesh(kit.G.cone, '#ffd23a', 0, .7 - i * .02, -.15 + i * .2, .06, .14, .06, dino);
  kit.ball(.025, '#1c1c22', .1, .84, -.58, dino); kit.ball(.025, '#1c1c22', -.1, .84, -.58, dino);
  D.tree(-8.5, -3, { kind: 'birch', s: 1.25 }); D.bush(2.6, -3.1, .9); D.flowers(-3.4, -2.9, 6, .7, 4); D.flowers(1.4, -2.9, 6, .7, 9);
  // A sandbox with a yellow toy digger, a basketball hoop behind the trampoline, and a pot of soap bubbles on the gravel.
  const sand = new T.Group(); sand.position.set(-6.6, 0, -.9); g.add(sand);
  kit.mesh(kit.G.box, '#f1dca0', 0, .08, 0, 2.4, .16, 2.2, sand); for (const z of [-1.1, 1.1]) kit.box(2.6, .28, .12, '#a0683f', 0, 0, z, sand); for (const x of [-1.25, 1.25]) kit.box(.12, .28, 2.2, '#a0683f', x, 0, 0, sand);
  const digger = new T.Group(); digger.position.set(.3, .16, .1); digger.rotation.y = -.5; sand.add(digger);
  kit.box(.6, .22, .4, '#ffd23a', 0, .1, 0, digger); kit.box(.3, .3, .3, '#ffd23a', -.1, .32, 0, digger); kit.box(.26, .2, .02, '#9fd8ff', -.1, .38, .16, digger);
  for (const z of [-.2, .2]) kit.box(.66, .12, .1, '#2b2b2b', 0, 0, z, digger);
  const boom = new T.Group(); boom.position.set(.25, .3, 0); digger.add(boom); kit.box(.6, .07, .07, '#e8b800', .3, 0, 0, boom).rotation.z = .4;
  const bucket = new T.Group(); bucket.position.set(.56, .22, 0); boom.add(bucket); kit.box(.16, .14, .2, '#e8b800', 0, -.1, 0, bucket);
  const hoop = new T.Group(); hoop.position.set(6.2, 0, -2.4); g.add(hoop);
  kit.box(.12, 3, .12, '#6a6f74', 0, 0, 0, hoop); kit.box(1.2, .8, .06, '#ffffff', 0, 2.9, .1, hoop); kit.box(.5, .36, .07, '#e5373a', 0, 2.95, .11, hoop);
  const ring = kit.mesh(new T.TorusGeometry(.26, .03, 6, 18), '#ff8a2c', 0, 2.72, .42, 1, 1, 1, hoop); ring.rotation.x = Math.PI / 2;
  kit.mesh(new T.CylinderGeometry(.26, .18, .3, 12, 1, true), new T.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .55, side: T.DoubleSide }), 0, 2.56, .42, 1, 1, 1, hoop, false); // the net
  const bubblePot = new T.Group(); bubblePot.position.set(-2.8, 0, 2.8); g.add(bubblePot);
  kit.cyl(.16, .3, '#41a7f4', 0, 0, 0, bubblePot); kit.cyl(.17, .05, '#ffffff', 0, .3, 0, bubblePot);
  const wand = kit.mesh(new T.TorusGeometry(.09, .015, 6, 14), '#ff7aa8', .05, .55, 0, 1, 1, 1, bubblePot); kit.box(.02, .35, .02, '#ff7aa8', .05, .3, 0, bubblePot); void wand;
  return { H, sign, tramp, bike, dino, sand, digger, boom, hoop, bubblePot };
}
export const WILLIAM = {
  ground: { seed: 81, street: { color: '#c9bfae', yard: { z0: .4, z1: 7.5, x1: 5.4 } }, snowman: [-6.2, 9.2, .3, 1.1, '#f08a24'], xmas: [-9.9, -1.2, .85] },
  id: 'william', name: 'WILLIAM', view: { x: 2, z: -5 }, emoji: '🧑‍🦰', blurb: 'Hopp på trampolinen', need: 3,
  landmark: (kit, T, g) => { williamFacade(kit, T, g); },
  build(ctx) {
    const { kit, group, T } = ctx, base = outdoor(ctx, this.ground), D = base.D;
    const { H, sign, tramp, bike, dino, sand, digger, boom, hoop, bubblePot } = williamFacade(kit, T, group, D);
    ctx.wall(-7.9, -2.1, -5.3, .3); ctx.collide(6.2, -2.4, .3);
    // The toy digger: its arm digs, and sand flies.
    ctx.prop(sand, 'custom', { word: 'GRAVEMASKIN', x: -6.6, z: .6, h: .9, r: 2, spread: true, use: (p, fx) => {
      ctx.sofia.act('sniff', 1); sfx.engine(); ctx.engine.poke(boom, 'none', { dur: 1.6, fn: (o, k) => { o.rotation.z = -Math.sin(k * Math.PI * 2) * .7; } });
      setTimeout(() => { for (let i = 0; i < 10; i++) fx.bit('sand', '#e9cf85', -6.1 + Math.random() * .4, .3, -.8 + Math.random() * .4, { vy: 1.5 + Math.random() * 1.5, size: .05, life: 1, g: -9, geom: 'ball' }); sfx.whoosh(); }, 500);
    } });
    // The hoop: she throws, the ball arcs up into the basket and drops through the net.
    ctx.prop(hoop, 'custom', { word: 'BASKETKURV', x: 6.2, z: -1.3, h: 3.4, r: 1.8, anim: 'none', use: (p, fx) => {
      const s = ctx.sofia; s.face(6.2, -2.4); s.act('hop', .5); sfx.whoosh();
      const ball = kit.ball(.2, '#ff8a2c', s.pos.x, 1.4, s.pos.z, group), from = ball.position.clone(), to = new T.Vector3(6.2, 2.75, -1.98);
      ctx.engine.poke(ball, 'none', { dur: 1.5, fn: (o, k) => { const a = Math.min(1, k / .6); if (k < .6) { o.position.lerpVectors(from, to, a); o.position.y += Math.sin(a * Math.PI) * 1.4; } else { o.position.set(to.x, to.y - (k - .6) / .4 * 2.5, to.z); } o.rotation.x = k * 9; } });
      setTimeout(() => { sfx.right(); fx.emote({ x: 6.2, z: -2, h: 3.4 }, pick(['🏀', '🎉', '⭐'])); ctx.engine.poke(hoop, 'wobble', { amp: .2 }); }, 950);
      setTimeout(() => ball.parent?.remove(ball), 1450);
    } });
    // Soap bubbles: a puff from the wand and they float up.
    ctx.prop(bubblePot, 'custom', { word: 'SÅPEBOBLER', h: .8, r: 1.4, use: (p, fx) => {
      ctx.sofia.act('reach', .6); sfx.sparkle();
      for (let i = 0; i < 26; i++) setTimeout(() => GAME.blow(p.x + .1, 1.1, p.z), i * 75);
    } });
    ctx.wall(-6, -9.2, 4, -3.2); ctx.collide(-5.8, -2.4, .5); ctx.collide(5.8, .9, 2.55);
    ctx.prop(sign, 'sign', { word: 'WILLIAM', h: 2, r: 1.4 });
    ctx.prop(bike, 'custom', { word: 'SYKKEL', h: 1.1, r: 1.4, use: (p, fx) => { ctx.sofia.act('reach', .5); sfx.coin(); ctx.engine.poke(bike, 'wobble', { amp: .5 }); fx.emote({ x: p.x, z: p.z, h: 1.4 }, '🔔'); } });
    ctx.prop(dino, 'custom', { word: 'DINOSAUR', h: 1.1, r: 1.4, use: (p, fx) => { ctx.sofia.act('reach', .5); ctx.engine.poke(dino, 'hop', { amp: .8 }); babble('raaah', .5); fx.emote({ x: p.x, z: p.z, h: 1.3 }, '🦖'); } });
    door(ctx, WILLIAM, { x: H.door.x, z: H.door.z - .3, obj: H.group, door: H.hinge });
    // Jumping: on her own (HOPPE), or with William in his game (jumpTogether: n jumps, side by side).
    const P = tramp.position; let jump = null;
    const onto = (a, dx) => { a.pos.set(P.x + dx, 0, P.z); a.heading = Math.PI; a.speed = 0; };
    ctx.thing({ id: 'tramp', x: P.x - 2, z: P.z + 2.2, r: 2.2, h: 1.2, sign: 'TRAMPOLINE', emoji: '🤸', label: 'HOPPE', cls: 'mint', obj: tramp, anim: 'squash', gesture: false, action: () => { onto(ctx.sofia, 0); jump = { t: 0, n: 5, who: [[ctx.sofia, 0]] }; GAME.ride('tramp'); } });
    GAME.setupHopp = () => { const s = ctx.sofia, w = ctx.engine.actor('william'); s.pos.set(P.x - 2.4, 0, P.z + 2.6); w.pos.set(P.x - .6, 0, P.z + 2.8); s.heading = w.heading = Math.PI; ctx.engine.party.reset(s.pos, Math.PI); };
    GAME.jumpTogether = n => new Promise(done => {
      const w = ctx.engine.actor('william'), s = ctx.sofia;
      onto(s, -.8); onto(w, .8); jump = { t: 0, n, who: [[s, -.8], [w, .8]], done, count: 0 };
    });
    if (!SAVE.party.includes('william')) ctx.npc('william', 1.5, 1.2, { wander: 3, talk: n => GAME.talkFriend('william', n) });
    const HOP = .62;
    return {
      ...base, exit: { x: H.door.x, z: H.door.z + .6, heading: Math.PI },
      update(dt) {
        if (!jump) return;
        jump.t += dt; const k = jump.t / HOP, i = Math.floor(k);
        for (const [a, dx] of jump.who) { a.pos.set(P.x + dx, 0, P.z); a.inner.position.y = .84 + Math.sin((k - i) * Math.PI) * 1.5; a.inner.scale.y *= k - i < .08 || k - i > .92 ? .85 : 1.04; }
        if (i > (jump.count || 0) && i <= jump.n) { jump.count = i; sfx.boing(); ctx.engine.poke(tramp, 'squash', { amp: .25 }); if (jump.done) { GAME.ui.emote(ctx.sofia, ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣'][i - 1], 600); if (readHelp()) say(['en', 'to', 'tre', 'fire', 'fem', 'seks'][i - 1], { rate: 1.2 }); } }
        if (k >= jump.n) {
          for (const [a, dx] of jump.who) { a.inner.position.y = 0; a.pos.set(P.x - 1.6 + dx, 0, P.z + 2.7); a.heading = Math.PI; } // off, in front of it
          const d = jump.done; jump = null; d?.();
        }
      },
    };
  },
};

// ---------- Vilde ----------
// Vilde is five, with blond hair (kids.js). A red house with white corners and windows and a white door, her playhouse, a doll's pram, and a
// raised flower bed in front: her game, VILDES BLOMSTER (games-read.js), plants a flower in it for every colour word read right, and the
// flowers stay (SAVE.vildeBed, up to 14; then the oldest make room).
const BED = { x: 4.6, z: -1.2, cols: 7, rows: 2 };
function vildeFacade(kit, T, g, D = sketch(kit, g)) {
  const H = kit.house(g, { x: -.5, z: -6.4, w: 9.5, d: 6, h: 3.4, wall: '#b8382e', roof: '#3b3f44', trim: '#ffffff', door: '#ffffff', windows: 4, roofH: 2.3 });
  for (const sx of [-1, 1]) kit.box(.22, 3.4, .22, '#ffffff', -.5 + sx * 4.75, 0, -3.4, g); // white corner boards
  kit.box(2, .3, 1.2, '#9a9186', H.door.x, 0, -2.8, g);
  const sign = kit.sign('VILDE', -5.4, -2.5, { w: 1.9, h: .6, post: 1.1, bg: '#ff8ac0', fg: '#ffffff', parent: g });
  // The raised flower bed: a wooden frame full of soil, with a little sign.
  const bed = new T.Group(); bed.position.set(BED.x, 0, BED.z); g.add(bed);
  kit.box(5.2, .36, 1.7, '#a0683f', 0, 0, 0, bed); kit.box(4.9, .02, 1.42, '#5b3d2a', 0, .36, 0, bed);
  const plants = new T.Group(); bed.add(plants);
  // Her playhouse: a little pink house with a white roof; and the doll's pram.
  const play = kit.house(g, { x: -8, z: -3.2, w: 2.6, d: 2.2, h: 1.6, wall: '#ffb3c8', roof: '#ffffff', trim: '#ffffff', door: '#ff7aa8', windows: 1, chimney: false, roofH: 1, boards: false });
  const pram = new T.Group(); pram.position.set(1.4, 0, 1.8); pram.rotation.y = -.5; g.add(pram);
  kit.box(.9, .45, .5, '#ff8ac0', 0, .35, 0, pram); kit.mesh(kit.G.sph, '#ff7aa8', -.25, .8, 0, .32, .3, .27, pram); kit.box(.05, .55, .05, '#6a6f74', .5, .55, 0, pram).rotation.z = -.5;
  for (const [x, z] of [[-.32, -.22], [.32, -.22], [-.32, .22], [.32, .22]]) kit.mesh(new T.TorusGeometry(.12, .035, 6, 16), '#2f3336', x, .14, z, 1, 1, 1, pram);
  const can = new T.Group(); can.position.set(BED.x + 3.1, 0, BED.z + .6); g.add(can);
  kit.cyl(.2, .38, '#41a7f4', 0, 0, 0, can); kit.box(.06, .06, .45, '#41a7f4', 0, .3, -.32, can).rotation.x = -.6; kit.mesh(new T.TorusGeometry(.14, .03, 6, 14, Math.PI), '#41a7f4', 0, .4, .02, 1, 1, 1, can);
  D.tree(-11.2, -6.2, { kind: 'apple', s: 1.15 }); D.flowers(-3.2, -3, 7, .8, 6); D.flowers(2.2, -3, 7, .8, 11); D.bush(8.5, -3.4, 1);
  // Hopscotch drawn in chalk on the gravel (1, 2, 3, 4-5, 6, 7-8), a tyre swing on a frame, and a bird bath by the flower bed.
  const HOP = [[0, 0], [0, -.9], [0, -1.8], [-.45, -2.7], [.45, -2.7], [0, -3.6], [-.45, -4.5], [.45, -4.5]], chalk = ['#ffd0e6', '#bfe8ff', '#fff4b8', '#d8f5c8'];
  const hop = new T.Group(); hop.position.set(-3.6, 0, 6.6); hop.rotation.y = -Math.PI / 2; g.add(hop);
  HOP.forEach(([x, z], i) => { kit.mesh(kit.G.box, chalk[i % 4], x, LAYER.yard + .008, z, .8, .01, .8, hop, false); kit.mesh(kit.G.box, '#c9bfae', x, LAYER.yard + .01, z, .66, .01, .66, hop, false); });
  const swing = new T.Group(); swing.position.set(-4.8, 0, -1.1); g.add(swing);
  for (const sx of [-1, 1]) for (const sz of [-.5, .5]) { const l = kit.box(.1, 2.9, .1, '#a0683f', sx * 1.1, 0, sz, swing); l.rotation.x = -sz * .35; }
  kit.box(2.4, .12, .12, '#a0683f', 0, 2.78, 0, swing);
  const tyreSeat = new T.Group(); tyreSeat.position.set(0, 2.75, 0); swing.add(tyreSeat);
  for (const sx of [-.25, .25]) kit.box(.03, 2, .03, '#6a6f74', sx, -2, 0, tyreSeat);
  const tyre = kit.mesh(new T.TorusGeometry(.35, .13, 10, 20), '#2b2b2b', 0, -2.1, 0, 1, 1, 1, tyreSeat); tyre.rotation.x = Math.PI / 2;
  const bath = new T.Group(); bath.position.set(7.6, 0, 1.9); g.add(bath);
  kit.cyl(.12, .8, '#c9c4ba', 0, 0, 0, bath); kit.cyl(.5, .14, '#d8d3c9', 0, .8, 0, bath); kit.cyl(.42, .02, '#7fc7ff', 0, .93, 0, bath);
  return { H, sign, bed, plants, play, pram, can, hop, HOP, swing, tyreSeat, bath };
}
// One planted flower in the bed: a stem, five petals and a yellow middle.
function bedFlower(kit, T, parent, i, colour) {
  const c = i % BED.cols, r = Math.floor(i / BED.cols) % BED.rows, f = new T.Group(); f.position.set(-2.1 + c * .7, .37, -.35 + r * .7); parent.add(f);
  const k = new T.Group(); k.scale.setScalar(1.4); f.add(k); // a little bigger than the flowers in the flower beds, so they show
  kit.cyl(.025, .45, '#3f9a45', 0, 0, 0, k); kit.mesh(kit.G.sph, '#5cbf5a', .08, .2, 0, .09, .03, .05, k).rotation.z = -.5;
  for (let n = 0; n < 5; n++) { const a = n / 5 * Math.PI * 2; kit.mesh(kit.G.sph, colour, Math.cos(a) * .09, .5, Math.sin(a) * .09, .08, .04, .08, k); }
  kit.ball(.05, colour === '#ffd23a' ? '#b8692e' : '#ffcf3a', 0, .52, 0, k);
  return f;
}
export const VILDE = {
  ground: { seed: 91, street: { color: '#c9bfae', yard: { z0: .4, z1: 7.5, x1: 4.4 } }, color: '#8cc96a', snowman: [-6.2, 9.2, .3, .9, '#e86bb0'], xmas: [-9.9, -1.6, .8] },
  id: 'vilde', name: 'VILDE', view: { x: 1.5, z: -5 }, emoji: '👱‍♀️', blurb: 'Plant blomster med Vilde', need: 8,
  landmark: (kit, T, g) => { const { plants } = vildeFacade(kit, T, g); (SAVE.vildeBed || []).forEach((c, i) => bedFlower(kit, T, plants, i, c)); },
  build(ctx) {
    const { kit, group, T } = ctx, base = outdoor(ctx, this.ground), D = base.D;
    const { H, sign, bed, plants, play, pram, can, hop, HOP, swing, tyreSeat, bath } = vildeFacade(kit, T, group, D);
    for (const sx of [-1, 1]) ctx.collide(-4.8 + sx * 1.1, -1.1, .3); ctx.collide(7.6, 1.9, .55);
    // Hopscotch: she hops through the squares, one after the other, and back to the start.
    let hopT = -1; const hopAt = HOP.map(([x, z]) => hop.localToWorld(new T.Vector3(x, 0, z)));
    hop.updateMatrixWorld(true); hopAt.forEach((v, i) => v.copy(hop.localToWorld(new T.Vector3(HOP[i][0], 0, HOP[i][1]))));
    ctx.prop(hop, 'custom', { word: 'PARADIS', x: hopAt[0].x, z: hopAt[0].z + .6, h: .3, r: 1.6, spread: true, anim: 'none', use: () => { if (hopT >= 0) return; hopT = 0; GAME.ride('hop'); } });
    // The tyre swing: she sits in the tyre and swings.
    let swingT = -1;
    ctx.prop(swing, 'custom', { word: 'DEKKHUSKE', x: -4.8, z: -.1, h: 1.6, r: 1.8, anim: 'none', use: () => { if (swingT >= 0) return; swingT = 0; GAME.ride('swing'); sfx.whoosh(); } });
    // The bird bath: a little bird comes down to bathe.
    ctx.prop(bath, 'custom', { word: 'FUGLEBAD', h: 1.2, r: 1.4, use: (p, fx) => {
      ctx.sofia.act('reach', .5); babble('pip pip', 2.4);
      const bird = new T.Group(); bird.position.set(7.6, 2.2, 1.9); group.add(bird); kit.mesh(kit.G.sph, '#41a7f4', 0, 0, 0, .14, .12, .18, bird); kit.mesh(kit.G.sph, '#41a7f4', 0, .12, -.12, .09, .09, .09, bird); kit.mesh(kit.G.cone, '#ffb13a', 0, .12, -.22, .03, .07, .03, bird).rotation.x = -Math.PI / 2;
      ctx.engine.poke(bird, 'none', { dur: 2.6, fn: (o, k, t) => { o.position.y = k < .3 ? 2.2 - (k / .3) * 1.15 : k > .8 ? 1.05 + (k - .8) / .2 * 1.5 : 1.05 + Math.abs(Math.sin(t * 14)) * .06; } });
      setTimeout(() => { sfx.splash(); for (let i = 0; i < 8; i++) fx.bit('drop', '#9fd8ff', 7.6, 1, 1.9, { vy: 1.5 + Math.random(), size: .04, life: .7, g: -8, geom: 'ball' }); }, 900);
      setTimeout(() => bird.parent?.remove(bird), 2550);
    } });
    ctx.wall(-5.4, -9.4, 4.4, -3.4); ctx.collide(-5.4, -2.5, .5); ctx.wall(BED.x - 2.7, BED.z - .9, BED.x + 2.7, BED.z + .9); ctx.wall(-9.4, -4.4, -6.6, -2); ctx.collide(-11.2, -6.2, .6);
    ctx.prop(sign, 'sign', { word: 'VILDE', h: 2, r: 1.4 });
    door(ctx, VILDE, { x: H.door.x, z: H.door.z - .3, obj: H.group, door: H.hinge });
    // The flowers she has planted with Vilde, and new ones growing up as they are planted.
    const SAVE_MAX = BED.cols * BED.rows; SAVE.vildeBed = SAVE.vildeBed || [];
    const shown = SAVE.vildeBed.map((c, i) => bedFlower(kit, T, plants, i, c));
    const grow = []; // [flower, t]
    ctx.prop(bed, 'custom', { word: 'BLOMSTERBED', x: BED.x, z: BED.z + 1.2, h: 1, r: 2.6, spread: true, anim: 'none', use: (p, fx) => { ctx.sofia.act('sniff', 1); sfx.sparkle(); for (const f of shown) ctx.engine.poke(f, 'wobble', { amp: .5 }); fx.emote(p, SAVE.vildeBed.length ? '🌸' : '🌱'); } });
    ctx.prop(can, 'custom', { word: 'VANNKANNE', h: .8, r: 1.4, use: (p, fx) => { ctx.sofia.act('reach', .6); sfx.splash(); ctx.engine.poke(can, 'wobble'); for (const f of shown) setTimeout(() => ctx.engine.poke(f, 'hop', { amp: .4 }), 200 + Math.random() * 500); fx.emote({ x: BED.x, z: BED.z, h: 1.4 }, '💧'); } });
    ctx.prop(play.group, 'custom', { word: 'LEKESTUE', x: -8, z: -1.6, h: 2.2, r: 1.8, use: (p, fx) => { ctx.sofia.act('reach', .5); sfx.door(); ctx.engine.poke(play.group, 'squash', { amp: .4 }); fx.emote(p, pick(['🧸', '🎀', '🫖', '👑'])); } });
    // The doll's pram: TRILLE and she pushes it in front of her wherever she walks (SLIPP to let go). Pushed far enough (35 m in all, over
    // as many visits as she likes), Vilde says she is good at it, and the car can become a pram (the BARNEVOGN ride, pram.js).
    let pushing = false; const home = pram.position.clone(), last = new T.Vector3();
    const PRAM_M = 35, letGo = () => { pushing = false; ctx.sofia.arm = null; };
    const pramThing = ctx.thing({ id: 'pram', x: home.x, z: home.z + .8, r: 1.6, h: 1.1, sign: 'DUKKEVOGN', emoji: '👶', cls: 'pink', obj: pram, anim: false, gesture: false,
      label: () => pushing ? 'SLIPP' : 'TRILLE',
      action: () => {
        if (pushing) { letGo(); sfx.pop(); return; }
        pushing = true; last.copy(ctx.sofia.pos); sfx.whoosh(); GAME.ui.emote(ctx.sofia, '👶', 1200);
        if (!has('pram')) GAME.ui.hint('Trill dukkevogna rundt! 👶', 3000);
      } });
    GAME.setupBlomster = () => { const s = ctx.sofia, v = ctx.engine.actor('vilde'); s.pos.set(BED.x - 1.2, 0, BED.z + 1.9); v.pos.set(BED.x + .8, 0, BED.z + 1.9); s.heading = v.heading = Math.PI; ctx.engine.party.reset(s.pos, Math.PI); };
    GAME.plant = colour => new Promise(done => {
      const s = ctx.sofia; s.face(BED.x, BED.z); s.act('reach', .7);
      if (SAVE.vildeBed.length >= SAVE_MAX) { SAVE.vildeBed.shift(); const old = shown.shift(); old.parent?.remove(old); shown.forEach((f, i) => { const c = i % BED.cols, r = Math.floor(i / BED.cols); f.position.set(-2.1 + c * .7, .37, -.35 + r * .7); }); }
      SAVE.vildeBed.push(colour); persist();
      const f = bedFlower(kit, T, plants, SAVE.vildeBed.length - 1, colour); f.scale.setScalar(.01); shown.push(f); grow.push([f, 0]);
      sfx.sparkle(); setTimeout(() => { ctx.engine.actor('vilde').act('hop'); done(); }, 900);
    });
    if (!SAVE.party.includes('vilde')) ctx.npc('vilde', -1.5, 1.4, { wander: 3, talk: n => GAME.talkFriend('vilde', n) });
    return {
      ...base, exit: { x: H.door.x, z: H.door.z + .6, heading: Math.PI },
      leave: () => letGo(),
      update(dt, time) {
        const s = ctx.sofia;
        if (hopT >= 0) { // a hop to each square in turn, a little hop on each, and back off at the end
          hopT += dt; const step = hopT / .38, i = Math.floor(step), f = step - i;
          if (i < hopAt.length) { const a = hopAt[Math.max(0, i - 1)], b = hopAt[i]; s.pos.lerpVectors(a, b, i ? Math.min(1, f * 1.6) : 1); s.inner.position.y = Math.sin(f * Math.PI) * .45; s.heading = Math.atan2(-(hopAt[1].x - hopAt[0].x), -(hopAt[1].z - hopAt[0].z)); if (f < dt / .38 + .001) sfx.boing(); }
          else { hopT = -1; s.inner.position.y = 0; s.pos.set(hopAt[0].x, 0, hopAt[0].z + 1); ctx.engine.actor('vilde') && GAME.ui.emote(s, pick(['🎉', '⭐', '😄']), 1200); }
        }
        if (swingT >= 0) {
          swingT += dt; const a = Math.sin(swingT * 2.8) * .5 * Math.min(1, swingT, 4 - swingT); tyreSeat.rotation.x = a;
          s.pos.set(-4.8, 0, -1.1 + Math.sin(a) * 2.1); s.inner.position.y = .5 + (1 - Math.cos(a)) * 2.1; s.heading = Math.PI;
          if (swingT > 4) { swingT = -1; tyreSeat.rotation.x = 0; s.inner.position.y = 0; s.pos.set(-4.8, 0, .2); }
        } else tyreSeat.rotation.x *= .95;
        if (pushing) {
          // In front of her, its handle to her hands; her arms forward on the handle; the wheels turn as it rolls.
          const s = ctx.sofia, fx = -Math.sin(s.heading), fz = -Math.cos(s.heading), moved = Math.hypot(s.pos.x - last.x, s.pos.z - last.z); last.copy(s.pos);
          pram.position.set(s.pos.x + fx * 1.05, 0, s.pos.z + fz * 1.05); pram.rotation.y = s.heading - Math.PI / 2; pram.rotation.z = Math.sin(time * 9) * .02 * Math.min(1, moved / dt / 2);
          for (const a of s.model.arms || []) { a.rotation.x = 1.05; a.rotation.z = 0; }
          pramThing.x = pram.position.x; pramThing.z = pram.position.z;
          SAVE.pramM = (SAVE.pramM || 0) + moved;
          if (!has('pram') && SAVE.pramM >= PRAM_M) {
            letGo(); persist();
            GAME.ui.talk(ctx.engine.actor('vilde'), { name: 'VILDE', text: 'Så flink du er til å trille! Nå kan bilen din bli en barnevogn!', pitch: FRIENDS.vilde.pitch, ms: 3000 });
            setTimeout(() => GAME.unlock('pram'), 1800);
          }
        }
        for (let i = grow.length - 1; i >= 0; i--) { const g = grow[i]; g[1] += dt; const k = Math.min(1, g[1] / .8); g[0].scale.setScalar(.01 + (1 - .01) * (1 - (1 - k) ** 3) * (1 + Math.sin(k * Math.PI) * .25)); if (k >= 1) { g[0].scale.setScalar(1); grow.splice(i, 1); } }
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
  ground: { seed: 41, street: { color: '#c9bfae' }, trees: 'spruce', back: -16, snowman: [-6.4, 8.8, .3, 1, '#ffb52e'] },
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
    // The big duck of Lianvannet (duck.js), swimming round out on the water. It answers a tap at once, from wherever she stands, and a tap a
    // little beside it counts too (feel, an unseen ball round it). The fifth tap in a row is the surprise: it takes off with a great KVAKK,
    // lands with a splash over the whole lake, and anda and the chick quack back.
    const duck = createDuck(T); duck.group.scale.setScalar(.38); group.add(duck.group); duck.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
    const feel = new T.Mesh(new T.SphereGeometry(1, 12, 8), new T.MeshBasicMaterial({ visible: false })); feel.position.set(0, 1.7, -.4); feel.scale.set(3.8, 3.8, 5.8); feel.userData.live = true; duck.group.add(feel);
    let calls = 0, lastCall = 0; const D0 = duck.group.position, spray = (n, up, wide) => ctx.engine.fx.emit('drop', D0.x, .2, D0.z, { n, at: wide, spread: wide * 1.6, v: [0, up, 0], g: 9, life: 1.3, size: .3, colour: '#d6f0fb' });
    const answer = () => { // anda and the chick, on the shore or with her; the chick that still hides peeks up
      if (!group.parent) return;
      const birds = [...ctx.engine.npcs.map(n => n.actor), ...ctx.engine.party.members].filter(a => a.id === 'anda' || a.id === 'kylling');
      birds.forEach((a, i) => setTimeout(() => { if (!group.parent) return; a.act('hop'); sfx.animal(a.id === 'anda' ? 'and' : 'kylling'); GAME.ui.emote(a, a.id === 'anda' ? '🦆' : '🐥', 1500); }, 350 + i * 500));
      if (ctx.chick) peek = .4;
    };
    const duckProp = ctx.prop(duck.group, 'custom', { word: 'AND', x: 7, z: -8, h: 2.2, r: 99, far: true, face: false, use: (p, fx) => {
      if (duck.flying) return;
      const s = ctx.sofia, now = performance.now(), free = s.seat == null; calls = now - lastCall < 9000 ? calls + 1 : 1; lastCall = now; if (free) { ctx.engine.stop(); s.face(D0.x, D0.z); }
      if (calls < 5) { duck.quack(); sfx.animal('and'); sfx.splash(); spray(4 + calls * 4, 2 + calls * .5, 1.1); fx.emote({ x: D0.x, z: D0.z, h: 2.8 }, ['🦆', '💛', '💦', '❗'][calls - 1]); return; }
      calls = 0; duck.quack(); sfx.kvakk(); spray(26, 4.5, 1.4); setTimeout(() => { if (group.parent) { sfx.whoosh(); GAME.ui.word({ pos: { x: D0.x + (D0.x > 1 ? -8.5 : 8.5), y: 0, z: D0.z + .01 }, h: 2.4 }, 'KVAKK!', 2600, true); } }, 260);
      duck.leap(() => { if (!group.parent) return; sfx.splash(); sfx.land(); spray(60, 5.5, 2.2); if (s.seat == null && !ctx.engine.walking) s.act('laugh'); answer(); });
    } });
    // Here as the duck, with a little duck along: KVAKK! And the whole flock comes (ducklings.js, main.js).
    ctx.thing({ id: 'kvakk', x: 0, z: 0, always: true, gesture: false, emoji: '🦆', label: 'KVAKK!', cls: 'quack', when: () => !!GAME.canKvakk?.(), action: () => GAME.kvakk() });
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
        duckProp.x = duck.group.position.x; duckProp.z = duck.group.position.z;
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
  kit.box(3.2, 3, .14, '#3b1c17', -2, 0, -3.22, g); for (const s of [-1, 1]) kit.box(.2, 3, .1, '#ffffff', -2 + s * 1.5, 0, -3.14, g); kit.box(3.2, .3, .1, '#ffffff', -2, 2.7, -3.14, g); // dark inside, in a white frame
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
  ground: { seed: 51, street: { color: '#c9bfae' }, color: '#93c96c', color2: '#b5d77e', snowman: [-6.2, 9.1, .3, 1.05, '#b0382b'], xmas: [-7.2, -4.6, .95] },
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
  ground: { seed: 61, street: { color: '#b9bfc4', yard: { z0: -2, z1: 7.6, x1: 13.6 } }, color: '#a8c98a', color2: '#c3d6a0', snowman: [-6.4, 9.3, .3, 1, '#3f8ff0'], xmas: [-6.6, -5.4, .9] },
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
  ground: { seed: 71, color: '#a9cf8e', color2: '#e8f2f5', snowman: [-6.2, 9.2, .3, 1, '#b06be0'], xmas: [-8.6, -3.6, .85] },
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
      leave: () => skate.stop(), // driving off, going in or going to bed in the middle of a skating game ends it (and takes its word off the screen)
      update(dt, time) {
        skate.update(dt, time);
        if (st && !skate.active) { const a = time * .45, x = Math.cos(a) * 5.5, z = -1.5 + Math.sin(a) * 2.8; const p = st.actor.pos; if (Math.hypot(ctx.sofia.pos.x - p.x, ctx.sofia.pos.z - p.z) > 3) { st.actor.face(x, z, .3); p.set(x, 0, z); st.actor.speed = 2.5; } }
        else if (st) st.actor.speed = 0;
      },
    };
  },
};

KIWI.inside = KIWI_INSIDE; KINDERGARTEN.inside = KINDERGARTEN_INSIDE; LUDVIG.inside = LUDVIG_INSIDE; WILLIAM.inside = WILLIAM_INSIDE; VILDE.inside = VILDE_INSIDE; LAKE.inside = KIOSK_INSIDE; FARMPLACE.inside = BARN_INSIDE; RINK.inside = RINK_INSIDE; ROCKET.inside = CONTROL_INSIDE;
export const PLACES = [HOME, KIWI, KINDERGARTEN, LUDVIG, WILLIAM, VILDE, LAKE, FARMPLACE, RINK, ROCKET];
for (const p of PLACES) {
  p.need = p.need || 0;
  p.ground = p.ground || {};
  p.carSpot = p.carSpot || { x: -11.5, z: 5.2 };
  p.arriveSpot = p.arriveSpot || { x: -9.5, z: 5.6 }; // where she gets out of the car
  if (!p.open) p.open = () => SAVE.totalStars >= p.need || (SAVE.visits[p.id] || 0) > 0;
  if (!p.lockText) p.lockText = () => `🔒 Samle ${p.need} ⭐ (du har ${SAVE.totalStars})`;
}
export const placeById = id => PLACES.find(p => p.id === id) || HOME;
