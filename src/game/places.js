// The places to drive to. Each has a friend or two who live there, a game, something to visit, and something to unlock.
// The names and the places are from Sofia's car game (Byåsen, Trondheim): KIWI, Skjermvegen barnehage, Ludvig at Bøckmans veg 102,
// Lianvannet with the big duck, Dalgård ishall; and from her space game, the rocket. The farm is new: it is where the pig lives.
// Places open one by one as she collects stars (need), so there is always somewhere new to look forward to.
import { clamp, pick, rnd, wait } from './util.js';

// Common scenery: ground, the road along the front where the car parks, and trees round the edge.
const KEEP = {}; // characters who live at a place but are not friends: made once
function outdoor(ctx, { seed = 1, color = '#86c266', color2 = '#a2d27b', trees = 'mixed', x0 = -15, x1 = 15, back = -12 } = {}) {
  const { kit, group } = ctx;
  kit.ground(group, { w: 160, d: 160, color, color2, seed });
  kit.path(group, [[-70, 13], [70, 13]], { w: 6, color: '#70757a' });
  kit.path(group, [[-11.5, 12.5], [-11.5, 2.5]], { w: 5, color: '#8b9096' });
  for (let i = 0; i < 18; i++) { const x = x0 + i * ((x1 - x0) / 17); kit.tree(group, x + (i % 2) * .7, back - (i % 3) * .9, { kind: trees === 'spruce' || i % 3 === 0 ? 'spruce' : i % 3 === 1 ? 'round' : 'birch', s: 1.3 + (i % 4) * .15, seed: seed * 100 + i }); }
  for (const z of [-8, -3, 2, 7]) { kit.tree(group, x0 - .8, z, { kind: 'spruce', s: 1.4, seed: seed + z }); kit.tree(group, x1 + .8, z + 1, { kind: z % 2 ? 'round' : 'spruce', s: 1.3, seed: seed - z }); }
  kit.lampPost(group, x0 + 1.2, -2); kit.lampPost(group, x1 - 1.5, 4); kit.lampPost(group, -4, back + 3.5);
  return { car: { x: -11.5, z: 5.2, heading: 0 }, spawn: { x: -7.5, z: 6.5, heading: Math.PI }, bounds: { x0: x0 + 1, x1: x1 - 1, z0: back + 2, z1: 10.4 } };
}

export const KIWI = {
  id: 'kiwi', name: 'KIWI', emoji: '🛒', blurb: 'Handle mat etter lista', need: 0,
  build(ctx) {
    const { kit, group, T } = ctx, base = outdoor(ctx, { seed: 11 });
    kit.path(group, [[-12, 4], [12, 4]], { w: 9, color: '#7d8287' });
    for (let x = -10; x <= 10; x += 2.6) kit.box(.12, .02, 3, '#f4f0e0', x, .03, 4, group);
    const shop = kit.building(group, { x: 1, z: -5.5, w: 15, d: 8, h: 4.4, wall: '#f4f1ea', accent: '#5fae36', name: 'KIWI' });
    ctx.wall(-6.5, -9.5, 8.5, -1.5); void shop;
    // Trolleys and a flower stand by the door.
    for (let i = 0; i < 3; i++) { const g = new T.Group(); g.position.set(-5.5 + i * .5, 0, -.6); group.add(g); kit.box(.9, .6, .6, kit.mat('#b7c0c7', { metal: .5, rough: .4 }), 0, .45, 0, g); kit.box(.05, .5, .05, '#5fae36', .45, .9, 0, g); }
    ctx.collide(-5, -.6, 1);
    for (let i = 0; i < 4; i++) { kit.cyl(.35, .45, '#d9784a', 5.5 + i * .9, 0, -.6, group); kit.flowers(group, 5.5 + i * .9, -.6, 4, .2, i); }
    ctx.wall(5, -1, 9, -.2);
    ctx.thing({ id: 'shop', x: 1, z: -.6, r: 2.2, h: 3, sign: 'INNGANG', emoji: '🛒', label: 'HANDLE', cls: 'sun', when: () => true, action: () => GAME.play('kiwi') });
    // Mons, the cat at the till, comes out to say hello.
    const mons = KEEP.mons ??= new Actor(T, 'pusen', { colour: '#8a8a8a' });
    ctx.npc('mons', 3.5, 1.5, { actor: mons, wander: 2, talk: () => GAME.chat(mons, 'MONS', pick(['Mjau! Velkommen til KIWI!', 'Har du lista?', 'Jeg liker FISK.']), 1.5) });
    return { ...base };
  },
};

export const KINDERGARTEN = {
  id: 'barnehage', name: 'BARNEHAGEN', emoji: '🏫', blurb: 'Skriv ord med Fido', need: 0,
  build(ctx) {
    const { kit, group, T } = ctx, base = outdoor(ctx, { seed: 21, color: '#8cc96a' });
    kit.house(group, { x: 0, z: -6.5, w: 13, d: 6, h: 3.2, wall: '#f2c94c', roof: '#7a3f32', trim: '#fbf7ee', windows: 4, chimney: false, roofH: 2 });
    ctx.wall(-6.5, -9.5, 6.5, -3.5);
    kit.sign('SKJERMVEGEN BARNEHAGE', -4.5, -2.4, { w: 4.6, h: .9, post: 1.1, bg: '#c98938', fg: '#ffffff', parent: group }); ctx.collide(-4.5, -2.4, .5);
    kit.fence(group, [[-13, 9.5], [-11, 9.5]]); kit.fence(group, [[-6.5, 9.5], [13, 9.5]]);
    // The playground: a sandbox, a slide and a swing.
    const sand = kit.mesh(kit.G.box, '#f1dca0', 6, .08, 2.5, 3, .16, 3, group); void sand; kit.box(3.2, .3, .15, '#a0683f', 6, 0, 1, group); kit.box(3.2, .3, .15, '#a0683f', 6, 0, 4, group);
    kit.ball(.25, '#ff7aa8', 5.5, .25, 2.4, group); kit.box(.4, .3, .4, '#7fc7ff', 6.8, .1, 3, group);
    const slide = new T.Group(); slide.position.set(-7, 0, 1); group.add(slide);
    kit.box(1.2, 2, 1.2, '#ff8a5c', 0, 0, 0, slide); const ramp = kit.box(1, .12, 3.2, '#7fd1c7', 0, .9, 2, slide); ramp.rotation.x = .55; kit.box(.12, 1.2, .12, '#ffffff', -.5, 2, -.5, slide);
    ctx.collide(-7, 1, 1); ctx.collide(-7, 2.6, .7);
    const sw = new T.Group(); sw.position.set(0, 0, 3); group.add(sw);
    for (const s of [-1.4, 1.4]) { const p = kit.box(.12, 2.8, .12, '#a0683f', s, 0, 0, sw); p.rotation.z = s * .1; }
    kit.box(3, .12, .12, '#a0683f', 0, 2.75, 0, sw);
    const seat = new T.Group(); seat.position.set(0, 2.7, 0); sw.add(seat); kit.box(.04, 2, .04, '#666', -.3, -2, 0, seat); kit.box(.04, 2, .04, '#666', .3, -2, 0, seat); kit.box(.8, .08, .4, '#ff7aa8', 0, -2.05, 0, seat);
    ctx.collide(-1.4, 3, .3); ctx.collide(1.4, 3, .3);
    let swingT = -1, slideT = -1;
    ctx.thing({ id: 'board', x: 3.2, z: -2.5, r: 2.2, h: 2.4, sign: 'SKRIVE', emoji: '✏️', label: 'SKRIV', cls: 'sun', action: () => GAME.play('skriv') });
    kit.box(2.4, 1.6, .12, '#2f5a46', 3.2, 1, -3.3, group); kit.box(2.6, .1, .3, '#a0683f', 3.2, .9, -3.2, group);
    ctx.thing({ id: 'swing', x: 0, z: 4.4, r: 1.8, h: 1.2, emoji: '🛝', label: 'HUSKE', cls: 'mint', action: () => { swingT = 0; GAME.ride('swing'); } });
    ctx.thing({ id: 'slide', x: -7, z: 4.6, r: 1.8, h: 1.2, emoji: '🛝', label: 'SKLI', cls: 'mint', action: () => { slideT = 0; GAME.ride('slide'); } });
    ctx.npc('fido', 2.6, -1.2, { wander: 3, talk: n => GAME.talkFriend('fido', n) });
    return {
      ...base,
      update(dt, time) {
        const s = ctx.sofia;
        if (swingT >= 0) { swingT += dt; const a = Math.sin(swingT * 3) * .6 * Math.min(1, swingT, 4 - swingT); seat.rotation.x = a; s.pos.set(0, 0, 3 + Math.sin(a) * 2); s.inner.position.y = .55 + (1 - Math.cos(a)) * 2; s.heading = Math.PI; if (swingT > 4) { swingT = -1; s.pos.set(0, 0, 4.4); } }
        else seat.rotation.x *= .95;
        if (slideT >= 0) { slideT += dt; const k = Math.min(1, slideT / 1.6); s.heading = Math.PI; s.pos.set(-7, 0, 1 + k * 3.2); s.inner.position.y = 2 * (1 - k); if (slideT > 1.7) { slideT = -1; sfx.boing(); } }
      },
    };
  },
};

export const LUDVIG = {
  id: 'ludvig', name: 'LUDVIG', emoji: '👦', blurb: 'Lek «Ludvig sier»', need: 0,
  build(ctx) {
    const { kit, group, T } = ctx, base = outdoor(ctx, { seed: 31 });
    // Bøckmans veg 102: a white house in vertical boards with a dark grey roof and dark timber steps, a gravel yard in front.
    kit.path(group, [[-12, 4], [8, 4]], { w: 7, color: '#c9bfae' });
    const h = kit.house(group, { x: 1, z: -6, w: 9, d: 6, h: 4.6, wall: '#f4f2ec', roof: '#62676e', trim: '#ffffff', door: '#3b3530', windows: 4, roofH: 2.4 });
    void h; ctx.wall(-3.5, -9, 5.5, -3);
    kit.box(2.6, .5, 1.4, '#4a3a30', 1, 0, -2.2, group); kit.box(.08, 1, 1.4, '#4a3a30', -.3, .5, -2.2, group); kit.box(.08, 1, 1.4, '#4a3a30', 2.3, .5, -2.2, group);
    kit.sign('102', -2.6, -2.6, { w: 1.2, h: .6, post: 1.2, bg: '#2f3336', fg: '#ffffff', parent: group }); ctx.collide(-2.6, -2.6, .4);
    // A trampoline in the garden.
    const tramp = new T.Group(); tramp.position.set(8, 0, 0); group.add(tramp);
    kit.cyl(1.9, .1, '#2f3336', 0, .7, 0, tramp); kit.cyl(1.95, .12, '#3b8fd6', 0, .72, 0, tramp, new T.CylinderGeometry(1, 1, 1, 24, 1, true));
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; kit.box(.08, .7, .08, '#6a6f74', Math.cos(a) * 1.8, 0, Math.sin(a) * 1.8, tramp); }
    let jumpT = -1;
    ctx.thing({ id: 'tramp', x: 8, z: 2.4, r: 2.2, h: 1.2, emoji: '🤸', label: 'HOPPE', cls: 'mint', action: () => { jumpT = 0; GAME.ride('tramp'); } });
    kit.tree(group, -6, -4, { kind: 'apple', s: 1.2 }); ctx.collide(-6, -4, .6);
    kit.flowers(group, -4, -1.8, 8, 1); kit.bush(group, 6.2, -3.2, 1.1);
    // The spider hides behind the bush once Ludvig is her best friend (5 hearts): the car game's last ride.
    if (SAVE.friends.ludvig.hearts >= 5 && !has('spider')) {
      const sp = createSpider(T, {}); sp.group.scale.setScalar(.45); sp.group.position.set(7.2, 0, -4.6); sp.group.rotation.y = .5; group.add(sp.group);
      ctx.thing({ id: 'spider', x: 7.2, z: -3.2, r: 2.4, h: 1.6, emoji: '🕷️', label: 'HVA ER DET?', cls: 'pink', action: () => GAME.findSpider(sp) });
      const purple = new T.Color('#7b4cc2'); ctx.anim = (dt, time) => sp.update(dt, 0, time, purple);
    }
    if (!SAVE.party.includes('ludvig')) ctx.npc('ludvig', 2, 1, { wander: 3, talk: n => GAME.talkFriend('ludvig', n) });
    return {
      ...base,
      update(dt, time) {
        ctx.anim?.(dt, time);
        if (jumpT >= 0) { jumpT += dt; const s = ctx.sofia; s.pos.set(8, 0, 0); s.inner.position.y = .8 + Math.abs(Math.sin(jumpT * 4)) * 1.4; if (Math.sin(jumpT * 4) * Math.sin((jumpT - dt) * 4) < 0) sfx.boing(); if (jumpT > 3.1) { jumpT = -1; s.pos.set(8, 0, 2.4); } }
      },
    };
  },
};

export const LAKE = {
  id: 'lianvannet', name: 'LIANVANNET', emoji: '🦆', blurb: 'Fisk ord ved vannet', need: 0,
  build(ctx) {
    const { kit, group, T } = ctx, base = outdoor(ctx, { seed: 41, trees: 'spruce', back: -16 });
    const water = kit.water(group, 1, -7, 12, 5.2); void water;
    ctx.collide(1, -7.5, 5.3); for (const x of [-8, -4, 4, 9]) ctx.collide(x, -7.5, 4.2);
    // The big duck of Lianvannet (duck.js), swimming round out on the water.
    const duck = createDuck(T); duck.group.scale.setScalar(.38); group.add(duck.group); duck.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
    // A wooden jetty out into the water, where she fishes.
    for (let i = 0; i < 5; i++) kit.box(1.8, .12, .8, '#a0683f', -5, .2, -1.5 - i * .85, group);
    for (const z of [-1.6, -4.8]) for (const x of [-5.8, -4.2]) kit.cyl(.08, .6, '#6b4a33', x, -.3, z, group);
    ctx.thing({ id: 'fish', x: -5, z: -2.2, r: 2, h: 1.2, sign: 'FISKE', emoji: '🎣', label: 'FISKE', cls: 'sky', action: () => GAME.play('fiske') });
    // Reeds along the shore, and the little yellow chick hiding in them (the first time).
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, x = 1 + Math.cos(a) * 12.6, z = -7 + Math.sin(a) * 5.9; if (z > -2.5 && x > -7 && x < -3) continue; if (z < -11) continue; kit.cyl(.04, .9 + (i % 3) * .3, '#5f8f3a', x, 0, z, group); kit.cyl(.06, .22, '#7a5236', x, .9 + (i % 3) * .3, z, group); }
    for (const [x, z] of [[8, -1.6], [10, -2.6], [-10, -3]]) kit.rock(group, x, z, 1.2);
    kit.bench(group, 4, 2, 0); ctx.collide(4, 2, 1);
    if (!SAVE.friends.kylling.met) {
      const egg = new T.Group(); egg.position.set(8.6, 0, -1.2); group.add(egg);
      for (let i = 0; i < 7; i++) kit.cyl(.04, 1.1, '#5f8f3a', (i - 3) * .15, 0, (i % 2) * .2, egg);
      const chick = new Actor(T, 'kylling'); chick.pos.set(8.6, 0, -1.6); group.add(chick.group); chick.group.visible = true;
      ctx.chick = chick;
      ctx.thing({ id: 'pip', x: 8.6, z: -.6, r: 2.2, h: 1, sign: 'PIP PIP?', emoji: '🐥', label: 'HVA ER DET?', cls: 'sun', action: () => GAME.findChick(chick) });
    } else if (!SAVE.party.includes('kylling')) ctx.npc('kylling', 6, 0, { wander: 2.5, talk: n => GAME.talkFriend('kylling', n) });
    if (!SAVE.party.includes('anda')) ctx.npc('anda', -1, 1.5, { wander: 3, talk: n => GAME.talkFriend('anda', n) });
    return {
      ...base, bounds: { ...base.bounds, z0: -10 },
      update(dt, time) {
        const a = time * .12; duck.group.position.set(1 + Math.cos(a) * 6, 0, -8 + Math.sin(a) * 2.4); duck.group.rotation.y = -a + Math.PI; duck.update(dt, time);
        if (ctx.chick) { const c = ctx.chick; c.speed = 0; c.inner.position.y = Math.abs(Math.sin(time * 5)) * .06; c.update(dt, time); }
      },
    };
  },
};

export const FARMPLACE = {
  id: 'gard', name: 'BONDEGÅRDEN', emoji: '🚜', blurb: 'Gi dyra mat', need: 6,
  build(ctx) {
    const { kit, group, T } = ctx, base = outdoor(ctx, { seed: 51, color: '#93c96c', color2: '#b5d77e' });
    kit.house(group, { x: -2, z: -6.5, w: 10, d: 6.5, h: 4, wall: '#b8382e', roof: '#5e636b', trim: '#ffffff', door: '#7a2a22', windows: 2, roofH: 3, chimney: false, boards: true });
    ctx.wall(-7, -9.8, 3, -3.2);
    kit.box(3.2, 3, .14, '#ffffff', -2, 0, -3.2, group); kit.box(2.8, 2.6, .16, '#7a2a22', -2, 0, -3.18, group);
    // A paddock with a fence, hay bales, a trough, and a little red tractor.
    kit.fence(group, [[3, -4], [12, -4], [12, 4], [3, 4], [3, 1.5]], { color: '#e9dcc2' });
    ctx.wall(2.8, -4.2, 12.2, -3.8); ctx.wall(11.8, -4, 12.2, 4); ctx.wall(2.8, 3.8, 12.2, 4.2); ctx.wall(2.8, 1.5, 3.2, 4);
    for (const [x, z] of [[-8, -2], [-9.2, -1.2], [-8.5, -3.2]]) { const b = kit.cyl(.7, 1.1, '#e8c66a', x, 0, z, group); b.rotation.z = Math.PI / 2; b.position.y = .7; ctx.collide(x, z, .8); }
    kit.box(2, .6, .7, '#8a5a3b', 7.5, 0, -2.8, group);
    const tr = new T.Group(); tr.position.set(9.5, 0, 7); tr.rotation.y = -.7; group.add(tr);
    kit.box(1.6, 1, 2.4, '#d33a2c', 0, .5, 0, tr); kit.box(1.3, 1, 1, '#d33a2c', 0, 1.5, .4, tr); kit.box(1.2, .8, .05, kit.mat('#9ccbe6', { rough: .2 }), 0, 1.6, -.1, tr);
    for (const [x, z, r] of [[-.9, .7, .7], [.9, .7, .7], [-.85, -.8, .45], [.85, -.8, .45]]) { const w = kit.cyl(r, .35, '#2b2b2b', x, r, z, tr); w.rotation.z = Math.PI / 2; w.position.y = r; }
    ctx.collide(9.5, 7, 1.5);
    // Simple farm animals: two sheep and some hens (the farm game's animals).
    const sheep = [];
    for (const [x, z] of [[9, 1.5], [6, -1]]) { const g = new T.Group(); g.position.set(x, 0, z); group.add(g); for (let i = 0; i < 6; i++) kit.mesh(kit.G.ico, kit.mat('#fbf8f0', { flat: true }), (i % 3 - 1) * .3, .75 + (i > 2 ? .15 : 0), (i % 2) * .25 - .1, .38, .32, .38, g); kit.box(.3, .32, .34, '#2f2a28', 0, .75, -.55, g); for (const [lx, lz] of [[-.2, -.25], [.2, -.25], [-.2, .25], [.2, .25]]) kit.box(.08, .5, .08, '#2f2a28', lx, 0, lz, g); sheep.push(g); }
    const hens = [];
    for (let i = 0; i < 4; i++) { const g = new T.Group(); g.position.set(-4 + i * 1.3, 0, 2 + (i % 2)); group.add(g); kit.ball(.22, '#fbf8f0', 0, .35, 0, g); kit.ball(.13, '#fbf8f0', 0, .58, -.16, g); kit.box(.06, .1, .06, '#e03b3b', 0, .72, -.16, g); kit.box(.06, .05, .1, '#ffb020', 0, .56, -.3, g); hens.push(g); }
    ctx.thing({ id: 'feed', x: 2, z: -1.5, r: 2.2, h: 1.4, sign: 'DYREMAT', emoji: '🧺', label: 'GI MAT', cls: 'sun', action: () => GAME.play('gard') });
    kit.box(1.4, .8, .8, '#a0683f', 2, 0, -2.4, group); kit.ball(.25, '#e03b3b', 1.7, .95, -2.4, group); kit.ball(.25, '#ff9a3c', 2.2, .95, -2.3, group); ctx.collide(2, -2.4, .8);
    if (!SAVE.party.includes('gris')) ctx.npc('gris', 7, .5, { wander: 2.5, talk: n => GAME.talkFriend('gris', n) });
    return {
      ...base,
      update(dt, time) {
        sheep.forEach((g, i) => { g.rotation.y = Math.sin(time * .3 + i * 2) * 1.5; g.position.y = Math.abs(Math.sin(time * 1.5 + i)) * .03; });
        hens.forEach((g, i) => { const a = time * .5 + i * 1.7; g.position.x = -4 + i * 1.3 + Math.sin(a) * .8; g.rotation.y = Math.cos(a) > 0 ? -Math.PI / 2 : Math.PI / 2; g.children[1].position.y = .58 - Math.max(0, Math.sin(time * 6 + i)) * .12; });
      },
    };
  },
};

export const ROCKET = {
  id: 'rakettbasen', name: 'RAKETTBASEN', emoji: '🚀', blurb: 'Fly til planetene', need: 25,
  build(ctx) {
    const { kit, group, T } = ctx, base = outdoor(ctx, { seed: 61, color: '#a8c98a', color2: '#c3d6a0' });
    kit.path(group, [[-12, 3], [12, 3]], { w: 10, color: '#b9bfc4' });
    const pad = kit.cyl(3.4, .35, '#7d8287', 3, 0, -4, group); void pad; ctx.collide(3, -4, 3.5);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; kit.box(.3, .05, .3, '#ffd34d', 3 + Math.cos(a) * 3, .36, -4 + Math.sin(a) * 3, group); }
    // The rocket from the car game, standing on its tail on the pad.
    const rk = createRocket(T, {}); const holder = new T.Group(); holder.position.set(3, .35, -4); group.add(holder);
    rk.group.rotation.x = -Math.PI / 2; rk.group.position.y = 3.1; rk.group.scale.setScalar(1.1); holder.add(rk.group); rk.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
    const tower = new T.Group(); tower.position.set(6.6, 0, -4); group.add(tower);
    for (const [x, z] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) kit.box(.12, 7, .12, '#d33a2c', x, 0, z, tower);
    for (let y = 1; y < 7; y += 1.2) kit.box(1.1, .1, 1.1, '#d33a2c', 0, y, 0, tower);
    ctx.collide(6.6, -4, .9);
    kit.building(group, { x: -6, z: -6.5, w: 8, d: 5.5, h: 3.4, wall: '#e9eef2', accent: '#3b6fd6', name: 'KONTROLL', glassW: .7 }); ctx.wall(-10, -9.3, -2, -3.7);
    const dish = new T.Group(); dish.position.set(-8.5, 3.6, -6.5); group.add(dish); kit.mesh(new T.SphereGeometry(1.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3), kit.mat('#ffffff', { rough: .4 }), 0, 0, 0, 1, 1, 1, dish).rotation.x = Math.PI * .7;
    let launch = -1; const red = new T.Color('#d94a4a');
    ctx.thing({ id: 'mission', x: -6, z: -2.6, r: 2.4, h: 2.4, sign: 'OPPDRAG', emoji: '🚀', label: 'FLY', cls: 'pink', action: () => GAME.play('rakett', { onLaunch: () => { launch = 0; } }) });
    const laika = KEEP.laika ??= new Actor(T, 'fido', { colour: '#f4f1ea' });
    ctx.npc('laika', -2, 1, { actor: laika, wander: 3, talk: () => GAME.chat(laika, 'ROMHUNDEN LAIKA', pick(['Voff! Klar for avgang?', 'Jeg har vært i rommet!', '3 … 2 … 1 … VOFF!']), .95) });
    return {
      ...base,
      update(dt, time) {
        dish.rotation.y = time * .3; rk.update(dt, launch >= 0 ? 30 : 0, time, red);
        if (launch >= 0) { launch += dt; const k = launch; holder.position.y = .35 + (k < 2.2 ? (k * k) * 6 : Math.max(0, 29 - (k - 2.2) * 30)); holder.rotation.y = k * 2; if (k > 3.3) { launch = -1; holder.position.y = .35; holder.rotation.y = 0; } }
      },
    };
  },
};

export const RINK = {
  id: 'ishall', name: 'ISHALLEN', emoji: '⛸️', blurb: 'Skøyt bokstavene', need: 15,
  build(ctx) {
    const { kit, group, T } = ctx, base = outdoor(ctx, { seed: 71, color: '#a9cf8e', color2: '#e8f2f5' });
    kit.building(group, { x: 0, z: -9.5, w: 20, d: 5, h: 6, wall: '#dfe7ec', accent: '#2f5f8a', name: 'DALGÅRD ISHALL', glassW: .5 }); ctx.wall(-10, -12, 10, -7);
    // The rink: ice, white boards, a gap to skate in at the front.
    const rink = { x: 0, z: -1.5, w: 16, d: 9 };
    kit.mesh(kit.G.box, new T.MeshStandardMaterial({ color: '#f2fbff', roughness: .3, emissive: '#cfeaf7', emissiveIntensity: .45 }), rink.x, .04, rink.z, rink.w, .08, rink.d, group, false);
    for (const [x, z, w, d] of [[0, -rink.d / 2 - 1.5, rink.w, .2], [-rink.w / 2, -1.5, .2, rink.d], [rink.w / 2, -1.5, .2, rink.d], [-4.6, rink.d / 2 - 1.5, rink.w / 2 - 1.6, .2], [4.6, rink.d / 2 - 1.5, rink.w / 2 - 1.6, .2]]) kit.box(w, .7, d, '#ffffff', x, 0, z, group);
    ctx.wall(-8.2, -6.2, 8.2, -5.9); ctx.wall(-8.2, -6, -7.9, 3); ctx.wall(7.9, -6, 8.2, 3); ctx.wall(-8.2, 2.9, -1.4, 3.15); ctx.wall(1.4, 2.9, 8.2, 3.15);
    for (const x of [-6, 6]) { const g = new T.Group(); g.position.set(x, 0, -1.5); group.add(g); kit.box(.1, 1.2, 2, '#c62828', 0, 0, 0, g); }
    const skate = createSkate({ engine: ctx.engine, ui: GAME.ui, kit, T, group, rink, onDone: s => GAME.afterSkate(s) });
    ctx.thing({ id: 'skates', x: 0, z: 4.2, r: 2, h: 1.2, sign: 'SKØYTER', emoji: '⛸️', label: () => skate.active ? 'AVSLUTT' : 'SKØYT', cls: 'sky', action: () => { if (skate.active) skate.stop(); else if (GAME.isNight()) GAME.closedNow(); else skate.start(); } });
    // Stjerne the unicorn skates round and round.
    const st = SAVE.party.includes('stjerne') ? null : ctx.npc('stjerne', 0, -1.5, { still: true, talk: n => GAME.talkFriend('stjerne', n) });
    return {
      ...base, skate,
      update(dt, time) {
        skate.update(dt, time);
        if (st && !skate.active) { const a = time * .45, x = Math.cos(a) * 5.5, z = -1.5 + Math.sin(a) * 2.8; const p = st.actor.pos; if (Math.hypot(ctx.sofia.pos.x - p.x, ctx.sofia.pos.z - p.z) > 3) { st.actor.face(x, z, .3); p.set(x, 0, z); st.actor.speed = 2.5; } }
        else if (st) st.actor.speed = 0;
      },
    };
  },
};

export const PLACES = [HOME, KIWI, KINDERGARTEN, LUDVIG, LAKE, FARMPLACE, RINK, ROCKET];
for (const p of PLACES) {
  p.need = p.need || 0;
  if (!p.open) p.open = () => SAVE.totalStars >= p.need || (SAVE.visits[p.id] || 0) > 0;
  if (!p.lockText) p.lockText = () => `🔒 Samle ${p.need} ⭐ (du har ${SAVE.totalStars})`;
}
export const placeById = id => PLACES.find(p => p.id === id) || HOME;
