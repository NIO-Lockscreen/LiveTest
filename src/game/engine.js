// The world: one Three.js scene, a camera that follows Sofia from above and in front (the cosy, tilted view of a toy town),
// tap or hold to walk, simple collisions, and the places (levels) that are swapped in and out.
//
// A place is { id, name, interior, build(ctx) } (places.js, home.js). build() adds its scenery to ctx.group and returns
// { spawn:{x,z,heading}, bounds:{x0,x1,z0,z1}, car:{x,z,heading}?, camera:{dist,height}?, update(dt,time)? }.
// Through ctx it adds colliders (circles and boxes Sofia cannot walk through), things to use (interactables: a word and a button
// that shows when she is near), props (everything else she can tap: trees, flowers, benches, toys … no button, just a tap), and the
// friends and animals who live there (npcs).
//
// Tapping is forgiving for small fingers: a tap hits the real 3D shape of a thing, a prop or a friend (a ray through the scene), and only
// when it misses them all does the nearest thing on screen count, and only then is it a walk. A tap is read when the finger lifts, so a
// drag that starts on a tree is a walk, not a shake. Every use has an animation: the thing bounces, swings or opens (poke), and Sofia
// reaches out to it.
import { clamp, lerp, turnToward } from './util.js';

export function createEngine({ canvas }) {
  const T = THREE;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const maxDpr = /iPad|iPhone|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document ? 1.6 : 2;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, maxDpr));
  renderer.setClearColor(0x000000, 0);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(42, 1, .3, 240);
  const look = createLook({ T, renderer, scene });
  const kit = createKit(T);
  const sofia = new Actor(T, 'sofia'); scene.add(sofia.group);
  const party = createParty(T, scene);
  const actors = {};
  function actor(id) { if (!actors[id]) { actors[id] = new Actor(T, id); } return actors[id]; }

  let level = null, levelInfo = null, levelGroup = null;
  let colliders = [], boxes = [], interactables = [], props = [], npcs = [], bounds = { x0: -30, x1: 30, z0: -30, z1: 30 };
  let target = null, onArrive = null, holding = false, stuckT = 0, walkSpeed = 3.2;
  let frameShift = { k: 1, z: 0 };
  let leader = null, leaderOpts = {}, leaderStill = () => true;
  let input = true, camDist = 11, camHeight = 8.2, camTarget = new T.Vector3(), camOverride = null;
  const listeners = { tapActor: () => { }, near: () => { }, frame: () => { }, prop: () => { } };

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    // Portrait screens see less of the width: step the camera back a little.
    camera.fov = w < h ? 50 : 40; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  function clear() {
    if (levelGroup) {
      scene.remove(levelGroup);
      const keepGeo = new Set([...Object.values(kit.G), kit.prism]), glow = kit.glowTex();
      levelGroup.traverse(o => {
        if (o.geometry && !keepGeo.has(o.geometry)) o.geometry.dispose();
        for (const m of [].concat(o.material || [])) { if (kit.shared.has(m)) continue; for (const k of ['map', 'emissiveMap']) if (m[k] && m[k] !== glow) m[k].dispose(); m.dispose(); }
      });
      // A glow sprite or a glowing material from this place no longer needs updating at night.
      kit.forget?.(levelGroup);
    }
    for (const n of npcs) scene.remove(n.actor.group);
    colliders = []; boxes = []; interactables = []; props = []; npcs = []; camOverride = null; pokes.clear(); nearList = []; nearKey = '#';
  }
  function load(def, opts = {}) {
    clear();
    levelGroup = new T.Group(); levelGroup.name = def.id; scene.add(levelGroup);
    const ctx = {
      T, kit, group: levelGroup, scene, sofia, engine: api,
      collide: (x, z, r) => colliders.push({ x, z, r }),
      wall: (x0, z0, x1, z1) => boxes.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) }),
      thing: it => addThing(it),
      // A prop: something to tap that has no button (a tree, a bench, a toy). kind says what happens (interact.js); word is shown over it.
      prop: (obj, kind, o = {}) => addProp(obj, kind, o),
      npc: (id, x, z, o = {}) => { const a = o.actor || actor(id); a.pos.set(x, 0, z); a.heading = o.heading ?? 0; a.speed = 0; scene.add(a.group); const n = { id, actor: a, home: { x, z }, wander: o.wander ?? 2.5, talk: o.talk, next: 2 + Math.random() * 3, goal: null, still: !!o.still, name: o.name, follow: o.follow }; npcs.push(n); return n; },
    };
    level = def; levelInfo = def.build(ctx) || {};
    bounds = levelInfo.bounds || bounds;
    camDist = levelInfo.camera?.dist ?? 14.5; camHeight = levelInfo.camera?.height ?? 11.5;
    look.setInterior(!!def.interior);
    const sp = opts.spawn || (opts.at && levelInfo[opts.at]) || levelInfo.spawn || { x: 0, z: 0, heading: 0 };
    sofia.pos.set(sp.x, 0, sp.z); sofia.heading = sp.heading || 0; sofia.speed = 0; target = null; onArrive = null;
    party.reset(sofia.pos, sofia.heading);
    camTarget.set(sofia.pos.x, 1, sofia.pos.z); placeCamera(1); placeCamera(1);
    return levelInfo;
  }

  // Collisions: push a point out of circles and boxes, and keep it inside the bounds.
  function resolve(p, r = .35) {
    for (const c of colliders) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 1e-6) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } }
    for (const b of boxes) {
      if (p.x > b.x0 - r && p.x < b.x1 + r && p.z > b.z0 - r && p.z < b.z1 + r) {
        const l = p.x - (b.x0 - r), rr = (b.x1 + r) - p.x, u = p.z - (b.z0 - r), d = (b.z1 + r) - p.z, m = Math.min(l, rr, u, d);
        if (m === l) p.x = b.x0 - r; else if (m === rr) p.x = b.x1 + r; else if (m === u) p.z = b.z0 - r; else p.z = b.z1 + r;
      }
    }
    p.x = clamp(p.x, bounds.x0, bounds.x1); p.z = clamp(p.z, bounds.z0, bounds.z1);
  }
  function blocked(x, z, r = .35) {
    for (const c of colliders) if (Math.hypot(x - c.x, z - c.z) < c.r + r) return true;
    for (const b of boxes) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return true;
    return false;
  }
  // Walk to (x, z); then(arrived) when there (or near, if it is inside something).
  function walkTo(x, z, then = null, stopAt = .12) {
    target = { x, z, stop: stopAt }; onArrive = then; stuckT = 0;
  }
  function stop() { target = null; onArrive = null; }

  // Input: tap a friend or a thing to go to it; tap or hold on the ground to walk there.
  const ray = new T.Raycaster(), ndc = new T.Vector2(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3();
  function groundAt(cx, cy) { ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(plane, hit) ? hit.clone() : null; }
  const tmp = new T.Vector3();
  function screen(x, y, z) { tmp.set(x, y, z).project(camera); return { x: (tmp.x + 1) / 2 * innerWidth, y: (1 - tmp.y) / 2 * innerHeight, behind: tmp.z > 1 }; }
  // Things, props and actors that can be tapped. Each root object carries userData.pick, so a ray hit on any of its meshes finds it.
  function tag(obj, entry) { if (obj) obj.userData.pick = entry; }
  function addThing(it) { const t = { r: 1.8, h: 1.2, ...it }; interactables.push(t); tag(t.obj, { thing: t }); nearKey = '#'; return t; }
  const wp = new T.Vector3();
  function addProp(obj, kind, o = {}) {
    if (!obj) return null;
    obj.getWorldPosition(wp);
    const p = { kind, obj, x: o.x ?? wp.x, z: o.z ?? wp.z, r: o.r ?? 1.4, h: o.h ?? 1, word: o.word || '', ...o };
    props.push(p); tag(obj, { prop: p }); return p;
  }
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  function pickAt(cx, cy) {
    // 1. The real shapes: the nearest thing, prop or friend under the finger.
    ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    const roots = [];
    for (const n of npcs) if (n.talk) { tag(n.actor.group, { npc: n }); roots.push(n.actor.group); }
    for (const m of party.members) { tag(m.group, { member: m }); roots.push(m.group); }
    for (const it of interactables) if (it.obj && !(it.when && !it.when())) roots.push(it.obj);
    for (const p of props) roots.push(p.obj);
    for (const h of ray.intersectObjects(roots, true)) {
      if (h.object.isSprite || !shown(h.object)) continue;
      let o = h.object; while (o && !o.userData.pick) o = o.parent;
      if (o) return { ...o.userData.pick, point: h.point };
    }
    // 2. Missed: the nearest thing or friend on screen, within a finger's width or so.
    let best = null, bestD = Math.min(innerWidth, innerHeight) * .085;
    for (const n of npcs) { if (!n.talk) continue; const s = screen(n.actor.pos.x, n.actor.h * .55, n.actor.pos.z), d = Math.hypot(s.x - cx, s.y - cy); if (d < bestD) { bestD = d; best = { npc: n }; } }
    for (const m of party.members) { const s = screen(m.pos.x, m.h * .55, m.pos.z), d = Math.hypot(s.x - cx, s.y - cy); if (d < bestD) { bestD = d; best = { member: m }; } }
    for (const it of interactables) { if (it.when && !it.when()) continue; const s = screen(it.x, it.h * .6, it.z), d = Math.hypot(s.x - cx, s.y - cy) * .9; if (d < bestD * 1.25) { bestD = d; best = { thing: it }; } }
    if (best) return best;
    // 3. Close to a prop on screen (a finger just beside the bench): that counts too, but only quite close, so walking past is still a walk.
    let bp = null, bpD = Math.min(innerWidth, innerHeight) * .04;
    for (const p of props) { if (p.spread) continue; const s = screen(p.x, Math.min(p.h, 2) * .4, p.z), d = Math.hypot(s.x - cx, s.y - cy); if (d < bpD) { bpD = d; bp = { prop: p }; } }
    return bp;
  }
  // Go to something and use it (or use it at once when she is already there).
  function approach(x, z, r, then) {
    const d = Math.hypot(sofia.pos.x - x, sofia.pos.z - z);
    if (d <= r) { then(); return; }
    const k = Math.max(0, (d - r * .6) / d); walkTo(sofia.pos.x + (x - sofia.pos.x) * k, sofia.pos.z + (z - sofia.pos.z) * k, then, .3);
  }
  function activate(p) {
    if (p.thing) { const it = p.thing; mark(it.x, it.z, 'thing'); approach(it.x, it.z, it.r, () => use(it)); }
    else if (p.prop) { const q = p.prop.spread && p.point ? { ...p.prop, x: p.point.x, z: p.point.z } : p.prop; mark(q.x, q.z, 'thing'); approach(q.x, q.z, q.r, () => { if (q.face !== false) sofia.face(q.x, q.z); listeners.prop(q); }); }
    else if (p.npc) { const a = p.npc.actor, d = Math.hypot(sofia.pos.x - a.pos.x, sofia.pos.z - a.pos.z); const go = () => { sofia.face(a.pos.x, a.pos.z); a.face(sofia.pos.x, sofia.pos.z); listeners.tapActor(p.npc); }; if (d < 2.4) go(); else { const k = (d - 1.6) / d; walkTo(sofia.pos.x + (a.pos.x - sofia.pos.x) * k, sofia.pos.z + (a.pos.z - sofia.pos.z) * k, go, .3); } }
    else if (p.member) listeners.tapActor({ member: p.member, actor: p.member, id: p.member.id });
  }
  // Using a thing: she turns to it and reaches out, it bounces (or its door opens), then its action runs.
  function use(it) {
    if (it.when && !it.when()) return;
    if (Math.hypot(sofia.pos.x - it.x, sofia.pos.z - it.z) > .4) sofia.face(it.x, it.z);
    if (it.gesture !== false && !sofia.busy) sofia.act(it.gesture || 'reach', .5);
    if (it.obj && it.anim !== false) poke(it.obj, it.anim || 'squash');
    if (it.door) poke(it.door, 'open');
    if (it.slide) poke(it.slide, 'slideOpen');
    for (const [o, k, opt] of it.pokes || []) poke(o, k, opt);
    it.action?.();
  }
  let downAt = null, pending = null;
  canvas.addEventListener('pointerdown', e => {
    if (!input) return; e.preventDefault();
    canvas.setPointerCapture?.(e.pointerId);
    downAt = { x: e.clientX, y: e.clientY, t: performance.now() };
    pending = pickAt(e.clientX, e.clientY);
    if (pending) { holding = false; return; } // decided when the finger lifts
    const g = groundAt(e.clientX, e.clientY); if (g) { holding = true; walkTo(g.x, g.z); mark(g.x, g.z, 'walk'); }
  });
  canvas.addEventListener('pointermove', e => {
    if (!input) return;
    if (pending && downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 18) { pending = null; holding = true; } // a drag: walk
    if (!holding) return; const g = groundAt(e.clientX, e.clientY); if (g) walkTo(g.x, g.z);
  });
  const up = e => {
    holding = false;
    if (pending && input && e.type === 'pointerup') activate(pending);
    pending = null;
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  // Keyboard too (arrows / WASD), for a PC.
  const keys = new Set();
  addEventListener('keydown', e => { if (/^Arrow|^[wasd]$/i.test(e.key)) { keys.add(e.key.toLowerCase()); } });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));

  // ---- Animations for using things (poke) ----
  // squash: a springy bounce; wobble: a sway; shake: a tree's rustle; hop: a jump; spin: round once; open: a door on its hinge
  // (rotation.y, out and back); slideOpen: sliding glass doors (children apart and back); roll: a garage door (up and back down).
  const pokes = new Map(), DUR = { squash: .7, wobble: 1, shake: .9, hop: .8, spin: .9, open: 1.9, slideOpen: 1.9, roll: 2.4, nod: .7 };
  function poke(obj, kind = 'squash', o = {}) {
    if (!obj) return;
    let a = pokes.get(obj);
    if (a) restore(obj, a.base);
    else a = { base: { p: obj.position.clone(), r: obj.rotation.clone(), s: obj.scale.clone(), kids: obj.children.map(c => c.position.clone()) } };
    Object.assign(a, { kind, t: 0, dur: o.dur ?? DUR[kind] ?? .8, amp: o.amp ?? 1, fn: o.fn || null });
    pokes.set(obj, a);
  }
  function restore(obj, b) { obj.position.copy(b.p); obj.rotation.copy(b.r); obj.scale.copy(b.s); obj.children.forEach((c, i) => b.kids[i] && c.position.copy(b.kids[i])); }
  const env = (k, i = .18, o = .3) => Math.min(1, k / i, (1 - k) / o); // out, hold, back
  function stepPokes(dt) {
    for (const [obj, a] of pokes) {
      a.t += dt; const k = Math.min(1, a.t / a.dur), d = 1 - k, b = a.base, A = a.amp;
      restore(obj, b);
      if (a.kind === 'squash') { const q = Math.sin(k * Math.PI * 3) * .16 * d * A; obj.scale.set(b.s.x * (1 + q * .6), b.s.y * (1 - q), b.s.z * (1 + q * .6)); }
      else if (a.kind === 'wobble') obj.rotation.z = b.r.z + Math.sin(k * Math.PI * 5) * .14 * d * A;
      else if (a.kind === 'shake') { obj.rotation.z = b.r.z + Math.sin(a.t * 38) * .07 * d * A; obj.rotation.x = b.r.x + Math.cos(a.t * 31) * .05 * d * A; }
      else if (a.kind === 'hop') obj.position.y = b.p.y + Math.abs(Math.sin(k * Math.PI * 2)) * .35 * d * A;
      else if (a.kind === 'spin') obj.rotation.y = b.r.y + (k * k * (3 - 2 * k)) * Math.PI * 2;
      else if (a.kind === 'nod') obj.rotation.x = b.r.x - Math.sin(k * Math.PI * 2) * .15 * A;
      else if (a.kind === 'open') obj.rotation.y = b.r.y - 1.35 * env(k) * A;
      else if (a.kind === 'slideOpen') obj.children.forEach((c, i) => { if (b.kids[i]) c.position.x = b.kids[i].x + Math.sign(b.kids[i].x || (i ? 1 : -1)) * .8 * env(k) * A; });
      else if (a.kind === 'roll') obj.position.y = b.p.y + 2 * env(k, .25, .3) * A;
      a.fn?.(obj, k, a.t, b);
      if (k >= 1) { restore(obj, b); pokes.delete(obj); }
    }
  }
  // ---- Marks on the ground: a ring where she is going, and a soft glow under what is near enough to use ----
  const markGeo = new T.RingGeometry(.3, .42, 32), marks = [];
  function mark(x, z, kind = 'walk') {
    const m = new T.Mesh(markGeo, new T.MeshBasicMaterial({ color: kind === 'walk' ? '#ffffff' : '#ffd34d', transparent: true, opacity: .9, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, .06, z); m.renderOrder = 2; scene.add(m); marks.push({ m, t: 0, big: kind === 'walk' ? 1 : 1.8 });
  }
  function stepMarks(dt) {
    for (let i = marks.length - 1; i >= 0; i--) { const k = marks[i]; k.t += dt; const e = k.t / .55; k.m.scale.setScalar(k.big * (.6 + e * 1.2)); k.m.material.opacity = .9 * (1 - e); if (e >= 1) { scene.remove(k.m); k.m.material.dispose(); marks.splice(i, 1); } }
  }
  const glows = [0, 1].map(() => { const m = new T.Mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({ color: '#fff3a8', transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 1; scene.add(m); return m; });
  function stepGlows(time) {
    glows.forEach((g, i) => {
      const it = input ? nearList[i] : null; g.visible = !!it; if (!it) return;
      const r = it.glow ?? Math.min(1.3, it.r * .5); g.position.set(it.x, .045, it.z); g.scale.setScalar(r * (1 + Math.sin(time * 4 + i) * .06)); g.material.opacity = .32 + Math.sin(time * 4 + i) * .08;
    });
  }

  function placeCamera(k) {
    if (camOverride) return;
    const cl = levelInfo?.camera?.clamp; // indoors the camera keeps the whole room in view
    const tx = cl ? clamp(sofia.pos.x, cl.x0, cl.x1) : sofia.pos.x, tz = cl ? clamp(sofia.pos.z, cl.z0, cl.z1) : sofia.pos.z;
    camTarget.lerp(new T.Vector3(tx, 1, tz), k);
    const f = frameShift; // a game panel low on the screen: look at a point nearer the camera, so Sofia shows above the panel
    const zoom = camera.aspect < 1 ? 1 + (1 / camera.aspect - 1) * .6 : 1; // a tall screen sees less width: step back
    camera.position.lerp(new T.Vector3(camTarget.x, camTarget.y + camHeight * f.k * zoom, camTarget.z + camDist * f.k * zoom + f.z), k);
    camera.lookAt(camTarget.x, camTarget.y + .2, camTarget.z - 1.5 + f.z);
  }

  // Quality steps down by itself if the frame rate stays low (a slower iPad): first the resolution, then the shadows.
  let slowT = 0, quality = 0;
  function adapt(dt) {
    if (dt > 1 / 38) slowT += dt; else slowT = Math.max(0, slowT - dt * .5);
    if (slowT > 4 && quality < 3) {
      quality++; slowT = 0;
      if (quality === 1) renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), 1.25));
      if (quality === 2) { renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); }); }
      if (quality === 3) renderer.setPixelRatio(1);
      resize();
    }
  }
  let time = 0, last = performance.now(), dayT = 0, nearList = [], nearKey = '';
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
    if (document.hidden) return;
    time += dt; if (!camOverride) adapt(dt);
    listeners.frame(dt, time);
    // Sofia walks toward the target, sliding along what is in the way.
    let kx = 0, kz = 0;
    if (input) { if (keys.has('arrowleft') || keys.has('a')) kx--; if (keys.has('arrowright') || keys.has('d')) kx++; if (keys.has('arrowup') || keys.has('w')) kz--; if (keys.has('arrowdown') || keys.has('s')) kz++; }
    if (kx || kz) { target = { x: sofia.pos.x + kx * 2, z: sofia.pos.z + kz * 2, stop: .1 }; onArrive = null; }
    let moving = false;
    if (target && !sofia.busy) {
      const dx = target.x - sofia.pos.x, dz = target.z - sofia.pos.z, d = Math.hypot(dx, dz);
      if (d <= target.stop) { const f = onArrive; target = null; onArrive = null; f?.(); }
      else {
        const sp = Math.min(walkSpeed, d * 4 + .6), step = Math.min(d, sp * dt);
        const before = sofia.pos.clone();
        sofia.pos.x += dx / d * step; sofia.pos.z += dz / d * step; resolve(sofia.pos);
        const moved = Math.hypot(sofia.pos.x - before.x, sofia.pos.z - before.z);
        sofia.heading = turnToward(sofia.heading, Math.atan2(-dx, -dz), Math.min(1, dt * 12));
        sofia.speed = lerp(sofia.speed, moved / dt, Math.min(1, dt * 10)); moving = true;
        if (moved < step * .25) { stuckT += dt; if (stuckT > .45) { const f = onArrive; target = null; onArrive = null; if (f && Math.hypot(dx, dz) < 3) f(); } } else stuckT = 0;
      }
    }
    if (!moving) sofia.speed = lerp(sofia.speed, 0, Math.min(1, dt * 10));
    sofia.update(dt, time);
    if (leader) party.update(dt, time, leader, leaderStill(), leaderOpts); else party.update(dt, time, sofia, !moving);
    // The friends who live here potter about, turn to look at Sofia when she comes close, and wave.
    for (const n of npcs) {
      const a = n.actor, dS = Math.hypot(sofia.pos.x - a.pos.x, sofia.pos.z - a.pos.z);
      if (n.still) { a.speed = 0; if (dS < 5) a.face(sofia.pos.x, sofia.pos.z, Math.min(1, dt * 3)); }
      else if (dS < 3.2) { n.goal = null; a.speed = lerp(a.speed, 0, Math.min(1, dt * 8)); a.face(sofia.pos.x, sofia.pos.z, Math.min(1, dt * 4)); if (!n.greeted) { n.greeted = true; a.waveT = 1.2; } }
      else {
        if (dS > 6) n.greeted = false;
        n.next -= dt;
        if (!n.goal && n.next <= 0 && !a.busy) { const ang = Math.random() * 6.28, r = Math.random() * n.wander; const gx = n.home.x + Math.cos(ang) * r, gz = n.home.z + Math.sin(ang) * r; if (!blocked(gx, gz)) n.goal = { x: gx, z: gz }; n.next = 3 + Math.random() * 5; }
        if (n.goal) { const dx = n.goal.x - a.pos.x, dz = n.goal.z - a.pos.z, d = Math.hypot(dx, dz); if (d < .15) { n.goal = null; a.speed = 0; } else { const sp = 1.1; a.pos.x += dx / d * Math.min(d, sp * dt); a.pos.z += dz / d * Math.min(d, sp * dt); a.face(n.goal.x, n.goal.z, Math.min(1, dt * 6)); a.speed = lerp(a.speed, sp, Math.min(1, dt * 6)); } }
        else a.speed = lerp(a.speed, 0, Math.min(1, dt * 6));
      }
      a.update(dt, time);
    }
    levelInfo?.update?.(dt, time);
    stepPokes(dt); stepMarks(dt);
    // What is near enough to use? A thing already shown stays a little longer as she walks away, so the buttons do not flicker.
    const near = [];
    for (const it of interactables) { if (it.when && !it.when()) continue; const d = Math.hypot(sofia.pos.x - it.x, sofia.pos.z - it.z); if (d <= it.r + (nearList.includes(it) ? .7 : 0)) near.push([d, it]); }
    near.sort((a, b) => a[0] - b[0]); nearList = near.slice(0, 2).map(x => x[1]);
    const key = nearList.map(i => i.id + ':' + (typeof i.label === 'function' ? i.label() : i.label)).join('|');
    if (key !== nearKey) { nearKey = key; listeners.near(nearList); }
    // Camera, light, night glow, and draw.
    stepGlows(time);
    if (camOverride) camOverride(camera, dt, time); else placeCamera(Math.min(1, dt * 4));
    const L = look.update(dayT, camOverride ? camera.position : sofia.pos);
    kit.setNight(level?.interior ? Math.max(L.night, .5) : L.night);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);

  const api = {
    T, renderer, scene, camera, look, kit, sofia, party, actor, actors, load,
    get level() { return level; }, get info() { return levelInfo; }, get npcs() { return npcs; }, get things() { return interactables; }, get near() { return nearList; }, get time() { return time; },
    walkTo, stop, screen, resolve, blocked,
    get walking() { return !!target; },
    get quality() { return quality; },
    setInput(on) { input = on; if (!on) { holding = false; } },
    get input() { return input; },
    setDay(t) { dayT = t; },
    setCamera(fn) { camOverride = fn; },
    setFrame(k = 1, z = 0) { frameShift = { k, z }; },
    // Who the friends follow: Sofia (null), or the car on the drive.
    setLeader(obj, opts = {}, still = () => true) { leader = obj; leaderOpts = opts; leaderStill = still; },
    resetCamera() { camOverride = null; camTarget.set(sofia.pos.x, 1, sofia.pos.z); placeCamera(1); },
    on(name, fn) { listeners[name] = fn; },
    addCollider(x, z, r) { colliders.push({ x, z, r }); },
    addThing, addProp, use, poke, mark, get props() { return props; },
    removeThing(id) { interactables = interactables.filter(i => i.id !== id); nearKey = '#'; },
    removeProp(p) { props = props.filter(x => x !== p); },
    removeNpc(id) { const n = npcs.find(x => x.id === id); if (n) { scene.remove(n.actor.group); npcs = npcs.filter(x => x !== n); } return n; },
    addNpc(id, x, z, o) { const a = o.actor || actor(id); a.pos.set(x, 0, z); scene.add(a.group); const n = { id, actor: a, home: { x, z }, wander: o.wander ?? 2.5, talk: o.talk, next: 2, goal: null, still: !!o.still }; npcs.push(n); return n; },
    refreshNear() { nearKey = '#'; },
  };
  return api;
}
