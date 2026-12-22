// Props: nearly everything in the town can be tapped. A prop has no button and no star: it just does something, with an animation, a sound
// and its word floating up over it (reading in passing: TRE, BENK, BLOMSTER …). Sofia walks to it, turns to it and reaches out (or sniffs,
// sits, hops); the prop shakes, bounces or opens; and something small happens: leaves and apples fall, petals fly, the water splashes,
// a sheep says bæ, the ball rolls away, music notes rise from the xylophone.
//
// A place adds a prop with ctx.prop(obj, kind, { word, … }) (engine.js). kind is one of KINDS below, or 'custom' with its own use(p, fx).
import { clamp, pick, rnd, wait } from './util.js';

const VOICES = { sheep: 'sau', cow: 'ku', horse: 'hest', hen: 'hone', duck: 'and' };
export function createInteract({ engine, ui }) {
  const T = engine.T, s = engine.sofia, scene = engine.scene;
  // ---- little effects: leaves, apples, petals, drops, notes, sand ----
  const bits = [], geo = { leaf: new T.PlaneGeometry(.16, .1), ball: new T.SphereGeometry(1, 10, 8), box: new T.BoxGeometry(1, 1, 1) }, mats = new Map();
  const mat = c => { if (!mats.has(c)) mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: .8, side: T.DoubleSide })); return mats.get(c); };
  function bit(kind, color, x, y, z, { vx = rnd(-1, 1), vy = rnd(0, 1), vz = rnd(-1, 1), size = 1, life = 1.6, g = -6, spin = 6, bounce = 0, geom = 'leaf' } = {}) {
    const m = new T.Mesh(geo[geom], mat(color)); m.position.set(x, y, z); m.scale.setScalar(size); m.castShadow = geom === 'ball';
    if (geom === 'leaf') m.rotation.set(rnd(0, 6), rnd(0, 6), rnd(0, 6));
    scene.add(m); bits.push({ m, kind, vx, vy, vz, life, t: 0, g, spin, bounce, size }); return m;
  }
  function update(dt) {
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i], m = b.m; b.t += dt;
      b.vy += b.g * dt; if (b.kind === 'leaf') { b.vy = Math.max(b.vy, -1.1); b.vx += Math.sin(b.t * 5) * dt * 2; }
      m.position.x += b.vx * dt; m.position.y += b.vy * dt; m.position.z += b.vz * dt;
      if (b.spin) { m.rotation.x += b.spin * dt; m.rotation.z += b.spin * .7 * dt; }
      const floor = b.size * (b.kind === 'apple' ? 1 : .02);
      if (m.position.y < floor) { m.position.y = floor; if (b.bounce && b.vy < -1) { b.vy = -b.vy * b.bounce; b.vx *= .6; b.vz *= .6; if (b.kind === 'apple') sfx.tap(); } else { b.vy = 0; b.vx *= .9; b.vz *= .9; b.spin *= .9; } }
      const fade = clamp((b.life - b.t) / .4); m.scale.setScalar(b.size * (b.kind === 'apple' ? 1 : fade));
      if (b.t >= b.life) { scene.remove(m); bits.splice(i, 1); }
    }
    // Sitting on a bench or a chair: a tap on the ground gets her up again.
    if (sitting && engine.walking) standUp();
  }
  function clear() { for (const b of bits) scene.remove(b.m); bits.length = 0; sitting = null; }
  const at = p => ({ pos: { x: p.x, y: 0, z: p.z }, h: p.h ?? 1 });
  function word(p) { if (p.word) ui.word(at(p), p.word); }
  function emote(p, icon, ms = 1500) { ui.emote(at(p), icon, ms); }

  // ---- sitting down (benches, sofas, chairs) ----
  let sitting = null;
  // She hops onto the seat, turning round as she goes, and settles; getting up is a little hop off it.
  function sitOn(p, { y = .5, heading = Math.PI, dx = 0, dz = 0, ms = 0 } = {}) {
    engine.stop(); engine.setInput(false); sitting = { x: s.pos.x, z: s.pos.z };
    const fx = s.pos.x, fz = s.pos.z, tx = p.x + dx, tz = p.z + dz, h0 = s.heading, turn = Math.atan2(Math.sin(heading - h0), Math.cos(heading - h0)), t0 = performance.now();
    const step = now => {
      if (!sitting) return; // up again (or gone elsewhere) before she landed
      const k = clamp((now - t0) / 380), e = k * k * (3 - 2 * k);
      s.pos.set(fx + (tx - fx) * e, Math.sin(k * Math.PI) * .45, fz + (tz - fz) * e); s.heading = h0 + turn * e;
      if (k < 1) requestAnimationFrame(step);
      else { s.pos.y = 0; s.heading = heading; s.sit(y); engine.setInput(true); ui.emote(s, pick(['😊', '😌', '🙂']), 1400); sfx.pop(); }
    };
    requestAnimationFrame(step);
    if (ms) setTimeout(() => { if (sitting) standUp(); }, ms);
  }
  function standUp() { if (!sitting) return; s.stand(); sitting = null; s.act('hop', .4); }

  // A sound of its own for each animal.
  const animal = (p, text, pitch, icon) => { engine.poke(p.hopObj || p.obj, 'hop'); if (VOICES[p.kind]) sfx.animal(VOICES[p.kind]); else babble(text, pitch); ui.talk(at(p), { text, pitch, ms: 1500, read: false, sound: false }); if (icon) setTimeout(() => emote(p, icon), 500); };
  const notes = p => { for (let i = 0; i < 3; i++) setTimeout(() => emote(p, pick(['🎵', '🎶']), 1300), i * 220); };

  const KINDS = {
    // Trees: the leaves rustle and a few fall; an apple tree drops an apple, and she picks it up.
    tree(p) {
      s.act('reach', .5); engine.poke(p.obj, 'shake'); sfx.whoosh();
      const h = (p.h || 3) * .8, cold = engine.kit.winter, col = cold ? '#ffffff' : p.leaf || pick(['#5aa34a', '#6db552', '#8fc75a']);
      if (cold) { sfx.crunch(); engine.fx.emit('puff', p.x, h * .8, p.z, { n: 16, at: .9, spread: 1, v: [0, -.6, 0], g: 2.5, life: 1.3, size: 1, grow: 1, alpha: .9 }); } // the snow falls off it
      for (let i = 0; i < 7; i++) bit('leaf', i % 3 ? col : cold ? '#dfe9f5' : '#c9d96a', p.x + rnd(-1, 1), h + rnd(0, 1), p.z + rnd(-1, 1), { vy: rnd(-.5, .5), life: 2.4, g: -2 });
      if (p.apple) {
        const ax = p.x + rnd(-.7, .7), az = p.z + rnd(.4, .9);
        bit('apple', '#e03b3b', ax, h + .6, az, { vx: 0, vz: 0, vy: 0, size: .13, life: 2.2, g: -9.8, spin: 0, bounce: .45, geom: 'ball' });
        setTimeout(() => { s.act('reach', .5); GAME.bag?.add('EPLE', 1, { x: ax, y: .3, z: az }); }, 1300);
      } else if (Math.random() < .35) setTimeout(() => emote(p, pick(['🐿️', '🐦', '🦉'])), 500);
    },
    // Bushes: a rustle, and now and then a butterfly or a bird flies out.
    bush(p) { s.act('reach', .5); engine.poke(p.obj, 'shake'); sfx.whoosh(); for (let i = 0; i < 4; i++) bit('leaf', '#5fae4c', p.x + rnd(-.6, .6), .8, p.z + rnd(-.4, .4), { vy: rnd(.5, 1.5), life: 1.6, g: -2 }); setTimeout(() => emote(p, pick(['🦋', '🐦', '🐞', '🦋'])), 400); },
    // Flowers: she bends down to smell them, and a few petals fly up.
    // Flowers: she bends down to smell them and picks one for the bag (for a friend who would like a flower).
    flowers(p) { s.act('sniff', 1.1); engine.poke(p.obj, 'wobble'); setTimeout(() => { sfx.sparkle(); GAME.bag?.add('BLOMST', 1, { x: p.x, y: .4, z: p.z }); }, 700); for (let i = 0; i < 6; i++) bit('leaf', pick(['#ff7aa8', '#ffd34d', '#ffffff', '#b98cf0']), p.x + rnd(-.4, .4), .4, p.z + rnd(-.4, .4), { vy: rnd(1, 2), life: 1.6, g: -1.5 }); },
    // Benches, sofas and chairs: she sits down (a tap on the ground and she is up again).
    bench(p) { sfx.pop(); sitOn(p, p.sit || {}); },
    snowman(p) { s.act('reach', .5); engine.poke(p.top, 'hop', { dur: 1.1 }); sfx.crunch(); engine.fx.emit('ball', p.x, 1.5, p.z, { n: 12, spread: 3, v: [0, 3, 0], g: 9, life: 1, size: .22 }); setTimeout(() => { ui.talk(at(p), { text: pick(['Hei hei!', 'Brrr!', 'Kaldt og godt!', 'God jul!']), pitch: .8, ms: 1700, read: false }); }, 350); },
    jul(p) { s.act('hop', .8); engine.poke(p.star, 'spin'); sfx.jingle(); engine.fx.emit('✨', p.x, (p.h || 5) * .75, p.z, { n: 14, spread: 2.4, v: [0, .5, 0], g: 2, life: 1.8, size: .6 }); setTimeout(() => emote(s, pick(['🎄', '🎶', '⭐', '🎅'])), 500); },
    rock(p) { s.act('reach', .5); engine.poke(p.obj, 'wobble'); sfx.tap(); setTimeout(() => emote(p, pick(['🐞', '🐌', '🐜', '🪲'])), 300); },
    lamp(p) { s.act('reach', .5); engine.poke(p.obj, 'wobble', { amp: .5 }); sfx.tap(); emote({ x: p.x, z: p.z, h: 3.3 }, '💡'); },
    sign(p) { engine.poke(p.obj, 'wobble', { amp: .6 }); sfx.tap(); },
    fence(p) { engine.poke(p.obj, 'wobble', { amp: .4 }); sfx.tap(); },
    // A ball rolls away when she kicks it, and rolls back.
    ball(p) {
      s.act('hop', .5); sfx.boing(); const o = p.obj, from = o.position.clone(), dx = p.x - s.pos.x, dz = p.z - s.pos.z, d = Math.hypot(dx, dz) || 1, far = 2.2;
      engine.poke(o, 'squash', { dur: 1.6, fn: (obj, k) => { const e = Math.sin(k * Math.PI); obj.position.set(from.x + dx / d * far * e, from.y + Math.abs(Math.sin(k * Math.PI * 3)) * .5 * (1 - k), from.z + dz / d * far * e); obj.rotation.x = k * 12; } });
    },
    // Water: a splash and ripples.
    water(p) { s.act('reach', .5); sfx.splash(); const x = p.wx ?? p.x, z = p.wz ?? p.z; engine.mark(x, z, 'walk'); setTimeout(() => engine.mark(x, z, 'walk'), 200); for (let i = 0; i < 8; i++) bit('drop', '#bfe6ff', x + rnd(-.3, .3), .2, z + rnd(-.3, .3), { vy: rnd(2, 3.5), vx: rnd(-1, 1), vz: rnd(-1, 1), size: .05, life: .9, g: -9, geom: 'ball', spin: 0 }); emote(p, '💦'); },
    sand(p) { s.act('sniff', .9); sfx.whoosh(); for (let i = 0; i < 8; i++) bit('sand', '#e9cf85', p.x + rnd(-.3, .3), .2, p.z + rnd(-.3, .3), { vy: rnd(1.5, 3), size: .05, life: 1, g: -9, geom: 'ball', spin: 0 }); setTimeout(() => emote(p, pick(['🏰', '⭐', '🐚'])), 600); },
    hay(p) { s.act('hop', .8); sfx.boing(); engine.poke(p.obj, 'squash'); for (let i = 0; i < 8; i++) bit('leaf', '#e8c66a', p.x + rnd(-.5, .5), 1, p.z + rnd(-.5, .5), { vy: rnd(1, 2.5), life: 1.4, g: -4 }); },
    sheep: p => animal(p, 'Bææææ!', .9, '🐑'),
    hen: p => { animal(p, 'Kakaka!', 1.9); for (let i = 0; i < 3; i++) bit('leaf', '#fbf8f0', p.x, .5, p.z, { vy: rnd(1, 2), life: 1.2, g: -3 }); },
    cow: p => animal(p, 'Møøøø!', .55, '🥛'),
    horse: p => animal(p, 'Vrinsk!', .8, '🥕'),
    duck: p => animal(p, 'Kvakk!', 1.3, '💛'),
    fish: p => { engine.poke(p.obj, 'wobble'); sfx.splash(); emote(p, pick(['🐟', '🐠', '🫧'])); },
    tractor(p) { engine.poke(p.obj, 'hop', { amp: .4 }); sfx.engine(); setTimeout(() => sfx.engine(), 300); emote(p, '🚜'); },
    // Music: a note for each tap, up the scale.
    music(p) { s.act('reach', .5); engine.poke(p.obj, 'squash', { amp: .4 }); p.n = ((p.n ?? -1) + 1) % 8; sfx.ladder(p.n); setTimeout(() => sfx.ladder(p.n + 2), 160); notes(p); },
    toy(p) { s.act('reach', .5); engine.poke(p.obj, p.anim || 'spin'); sfx.pop(); if (p.icon) emote(p, p.icon); },
    // Something to look at or touch: it bounces; an icon says what it is about.
    thing(p) { if (p.gesture !== false) s.act(p.gesture || 'reach', .5); engine.poke(p.obj, p.anim || 'squash', { amp: p.amp ?? 1 }); (sfx[p.sound] || sfx.pop)(); if (p.icon) emote(p, p.icon); },
  };
  function use(p) {
    if (sitting && !p.far) standUp(); // far: something out of reach that answers from where it is, so she may stay on the bench
    const k = p.use || KINDS[p.kind] || KINDS.thing;
    k(p, api); word(p);
  }
  const api = { use, update, clear, bit, emote, sitOn, standUp, word, get sitting() { return !!sitting; } };
  return api;
}

// Scenery that can be tapped: the kit's trees, bushes, flowers, benches, rocks and lamps, each made a prop with its word.
const TREE_WORD = { spruce: 'GRAN', birch: 'BJØRK', apple: 'EPLETRE', round: 'TRE' };
// The same things drawn only, with nothing to tap: for the end of the drive, where a place's landmark shows what is there.
export function sketch(kit, g) {
  return {
    tree: (x, z, o) => kit.tree(g, x, z, o), bush: (x, z, s, c) => kit.bush(g, x, z, s, c), flowers: (x, z, n, spread, seed) => kit.flowers(g, x, z, n, spread, seed),
    bench: (x, z, rot) => kit.bench(g, x, z, rot), rock: (x, z, s) => kit.rock(g, x, z, s), lamp: (x, z) => kit.lampPost(g, x, z),
  };
}
export function decorate(ctx) {
  const { kit, group } = ctx;
  return {
    tree(x, z, o = {}) { const g = kit.tree(group, x, z, o), k = o.kind || 'round'; ctx.prop(g, 'tree', { word: TREE_WORD[k], h: (k === 'spruce' ? 4.2 : 3.4) * (o.s || 1), apple: k === 'apple', leaf: k === 'spruce' ? '#3f7d4a' : null, r: 1.7 }); return g; },
    bush(x, z, s = 1, c) { const g = kit.bush(group, x, z, s, c); ctx.prop(g, 'bush', { word: 'BUSK', h: s, r: 1.4 }); return g; },
    flowers(x, z, n, spread, seed) { const g = kit.flowers(group, x, z, n, spread, seed); ctx.prop(g, 'flowers', { word: 'BLOMSTER', h: .5, r: 1.2 + (spread || 1) * .5 }); return g; },
    bench(x, z, rot = 0) { const g = kit.bench(group, x, z, rot); ctx.collide(x, z, 1); ctx.prop(g, 'bench', { word: 'BENK', h: 1, r: 1.6, sit: { y: .5, heading: Math.PI + rot, dx: Math.sin(rot) * .05, dz: Math.cos(rot) * .05 } }); return g; },
    rock(x, z, s = 1) { const m = kit.rock(group, x, z, s); ctx.prop(m, 'rock', { word: 'STEIN', h: .6 * s, r: 1.2 + s * .4 }); return m; },
    // A snowman: its head hops and the snow flies. The Christmas tree: it sparkles and sings (interact.js: snowman, jul).
    snowman(x, z, o = {}) { const m = kit.snowman(group, x, z, o); ctx.collide(x, z, .7 * (o.s || 1)); ctx.prop(m.group, 'snowman', { word: 'SNØMANN', h: 2.3 * (o.s || 1), r: 1.6, top: m.top }); return m; },
    xmas(x, z, o = {}) { const m = kit.christmasTree(group, x, z, o), s = o.s || 1; ctx.collide(x, z, 1.35 * s); ctx.prop(m.group, 'jul', { word: 'JULETRE', h: 5 * s, r: 1.9 + s, star: m.star }); return m; },
    lamp(x, z) { const g = kit.lampPost(group, x, z); ctx.prop(g, 'lamp', { word: 'LYKT', h: 3, r: 1.3 }); return g; },
  };
}
