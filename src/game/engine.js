// The world: one Three.js scene, a camera that follows Sofia from above and in front (the cosy, tilted view of a toy town),
// tap or hold to walk, simple collisions, and the places (levels) that are swapped in and out.
//
// A place is { id, name, interior, build(ctx) } (places.js, home.js). build() adds its scenery to ctx.group and returns
// { spawn:{x,z,heading}, bounds:{x0,x1,z0,z1}, car:{x,z,heading}?, camera:{dist,height}?, update(dt,time)?, leave()? }.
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
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  const maxDpr = /iPad|iPhone|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document ? 1.6 : 2;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, maxDpr));
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(42, 1, .3, 240);
  const look = createLook({ T, renderer, scene });
  const kit = createKit(T), indoors = createIndoors({ T, renderer, scene, kit }), fx = createFx(T, scene), snowfall = createSnowfall(T, scene), buffer = new T.Vector2(); let smokes = [], smokeT = 0;
  const sofia = new Actor(T, 'sofia'); scene.add(sofia.group);
  const party = createParty(T, scene, { open: (x, z, r) => x >= bounds.x0 && x <= bounds.x1 && z >= bounds.z0 && z <= bounds.z1 && !blocked(x, z, r) });
  const actors = {};
  function actor(id) { if (!actors[id]) { actors[id] = new Actor(T, id); } return actors[id]; }

  let level = null, levelInfo = null, levelGroup = null, levelWeld = null;
  let colliders = [], boxes = [], interactables = [], props = [], npcs = [], bounds = { x0: -30, x1: 30, z0: -30, z1: 30 };
  let target = null, onArrive = null, holding = false, stuckT = 0, walkSpeed = 3.2, runSpeed = 4.8;
  let route = [], running = false, replans = 0, moveSpeed = 0, focus = null, grid = null;
  let frameShift = { k: 1, z: 0 };
  let leader = null, leaderOpts = {}, leaderStill = () => true;
  let input = true, camDist = 11, camHeight = 8.2, camTarget = new T.Vector3(), camOverride = null;
  let sunYaw = 0, camFocus = null, drawing = true; // drawing: false while something covers the whole screen (the painting) // where the sun's shadows are centred while a scripted camera runs (the drive): else round Sofia
  const listeners = { tapActor: () => { }, near: () => { }, frame: () => { }, prop: () => { } };

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    // Portrait screens see less of the width: step the camera back a little.
    camera.fov = w < h ? 50 : 40; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  function clear() {
    // The place being left tidies up after itself first (the ice rink stops a skating game: its word at the top of the screen goes too).
    try { levelInfo?.leave?.(); } catch (e) { console.warn(e); }
    if (levelGroup) {
      scene.remove(levelGroup);
      const keepGeo = new Set([...Object.values(kit.G), kit.prism, ...kit.soft]), glow = kit.glowTex();
      levelGroup.traverse(o => {
        if (o.geometry && !keepGeo.has(o.geometry)) o.geometry.dispose();
        for (const m of [].concat(o.material || [])) { if (kit.shared.has(m) || isWeldMat(m)) continue; for (const k of ['map', 'emissiveMap']) if (m[k] && m[k] !== glow) m[k].dispose(); m.dispose(); }
      });
      // A glow sprite or a glowing material from this place no longer needs updating at night.
      kit.forget?.(levelGroup);
    }
    levelWeld = null;
    for (const n of npcs) scene.remove(n.actor.group);
    fx.clear(); smokes = []; FLOORS.length = 0; indoors.leave();
    sunYaw = 0; colliders = []; boxes = []; interactables = []; props = []; npcs = []; camOverride = null; pokes.clear(); nearList = []; nearKey = '#'; grid = null; route = []; focus = null;
  }
  function load(def, opts = {}) {
    clear();
    const winter = !def.interior && isWinter(); kit.season(winter, isChristmas()); kit.setSoft(!!def.interior); look.setWinter(winter);
    levelGroup = new T.Group(); levelGroup.name = def.id; scene.add(levelGroup);
    const ctx = {
      T, kit, group: levelGroup, scene, sofia, engine: api,
      collide: (x, z, r) => { grid = null; colliders.push({ x, z, r }); },
      wall: (x0, z0, x1, z1) => { const b = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), open: false }; grid = null; boxes.push(b); return b; }, // open: one may walk through it just now (the garage)
      floor: (x0, z0, x1, z1, y) => FLOORS.push([x0, z0, x1, z1, y]), // higher (or lower) than the ground: who walks there stands at y
      thing: it => addThing(it),
      // A prop: something to tap that has no button (a tree, a bench, a toy). kind says what happens (interact.js); word is shown over it.
      prop: (obj, kind, o = {}) => addProp(obj, kind, o),
      npc: (id, x, z, o = {}) => { const a = o.actor || actor(id); a.pos.set(x, 0, z); a.heading = o.heading ?? 0; a.speed = 0; scene.add(a.group); const n = { id, actor: a, home: { x, z }, wander: o.wander ?? 2.5, talk: o.talk, next: 2 + Math.random() * 3, goal: null, still: !!o.still, name: o.name, follow: o.follow }; npcs.push(n); return n; },
    };
    level = def; levelInfo = def.build(ctx) || {};
    // What stands still in the place is drawn as one (batch.js). What slides or is moved child by child is left as it is.
    for (const it of interactables) if (it.slide) it.slide.userData.live = true;
    smokes = []; if (winter) { levelGroup.updateMatrixWorld(true); levelGroup.traverse(o => { if (o.name === 'skorstein') smokes.push(o.getWorldPosition(new T.Vector3())); }); }
    if (def.interior) indoors.enter(levelGroup, levelInfo.room); // the light of the room, before its shapes are welded
    levelWeld = weld(T, levelGroup, { mix: m => kit.shared.has(m) });
    bounds = levelInfo.bounds || bounds;
    camDist = levelInfo.camera?.dist ?? 14.5; camHeight = levelInfo.camera?.height ?? 11.5;
    look.setInterior(!!def.interior, levelInfo.room); shineRoom(T, renderer, !!def.interior);
    const sp = opts.spawn || (opts.at && levelInfo[opts.at]) || levelInfo.spawn || { x: 0, z: 0, heading: 0 };
    sofia.pos.set(sp.x, 0, sp.z); sofia.heading = sp.heading || 0; sofia.speed = 0; target = null; onArrive = null; route = []; focus = null; lead.set(0, 0, 0);
    party.reset(sofia.pos, sofia.heading); for (const a of [sofia, ...party.members]) a.lift = floorAt(a.pos.x, a.pos.z);
    camTarget.set(sofia.pos.x, 1, sofia.pos.z); placeCamera(1); placeCamera(1);
    return levelInfo;
  }

  // Collisions: push a point out of circles and boxes, and keep it inside the bounds.
  function resolve(p, r = .35) {
    for (const c of colliders) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 1e-6) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } }
    for (const b of boxes) {
      if (!b.open && p.x > b.x0 - r && p.x < b.x1 + r && p.z > b.z0 - r && p.z < b.z1 + r) {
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
  // ---- Finding the way ----
  // A grid over the place (cells of 40 cm), A* round what is in the way, then the corners cut wherever the straight way is clear, so she
  // walks round the table, the house and the fence instead of pushing into them. A tap inside something goes to the nearest free spot.
  const CELL = .4, RAD = .3, DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const freeAt = (x, z) => x >= bounds.x0 && x <= bounds.x1 && z >= bounds.z0 && z <= bounds.z1 && !blocked(x, z, RAD);
  function clearLine(ax, az, bx, bz) { const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / .15)); for (let i = 1; i <= n; i++) { const k = i / n; if (!freeAt(ax + (bx - ax) * k, az + (bz - az) * k)) return false; } return true; }
  function makeGrid() {
    const w = Math.floor((bounds.x1 - bounds.x0) / CELL) + 1, h = Math.floor((bounds.z1 - bounds.z0) / CELL) + 1;
    if (w * h > 40000) return { w: 0 }; // the road on the drive: nobody walks there
    const free = new Uint8Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) free[j * w + i] = freeAt(bounds.x0 + i * CELL, bounds.z0 + j * CELL) ? 1 : 0;
    return { w, h, free };
  }
  function plan(sx, sz, tx, tz) {
    if (clearLine(sx, sz, tx, tz)) return { route: [], end: { x: tx, z: tz } };
    grid ||= makeGrid(); const { w, h, free } = grid; if (!w) return null;
    const ci = x => clamp(Math.round((x - bounds.x0) / CELL), 0, w - 1), cj = z => clamp(Math.round((z - bounds.z0) / CELL), 0, h - 1);
    const nearest = (i0, j0) => { if (free[j0 * w + i0]) return j0 * w + i0; for (let r = 1; r < 14; r++) { let best = -1, bd = 1e9; for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const i = i0 + di, j = j0 + dj; if (i < 0 || j < 0 || i >= w || j >= h || !free[j * w + i]) continue; const d = di * di + dj * dj; if (d < bd) { bd = d; best = j * w + i; } } if (best >= 0) return best; } return -1; };
    const st = nearest(ci(sx), cj(sz)), go = nearest(ci(tx), cj(tz)); if (st < 0 || go < 0) return null;
    const N = w * h, G = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), shut = new Uint8Array(N), gx = go % w, gy = (go / w) | 0;
    const H = k => { const dx = Math.abs(k % w - gx), dy = Math.abs(((k / w) | 0) - gy); return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy); };
    const heap = [], push = (k, f) => { heap.push([f, k]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top[1]; };
    G[st] = 0; push(st, H(st));
    while (heap.length) {
      const k = pop(); if (k === go) break; if (shut[k]) continue; shut[k] = 1; const i = k % w, j = (k / w) | 0;
      for (const [di, dj] of DIRS) { const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= w || nj >= h) continue; const nk = nj * w + ni; if (!free[nk] || shut[nk]) continue; if (di && dj && (!free[j * w + ni] || !free[nj * w + i])) continue; const c = G[k] + (di && dj ? Math.SQRT2 : 1); if (c < G[nk]) { G[nk] = c; from[nk] = k; push(nk, c + H(nk)); } }
    }
    if (go !== st && from[go] < 0) return null;
    const cells = []; for (let k = go; k >= 0; k = k === st ? -1 : from[k]) cells.push(k); cells.reverse();
    const pts = cells.map(k => ({ x: bounds.x0 + (k % w) * CELL, z: bounds.z0 + ((k / w) | 0) * CELL }));
    const end = freeAt(tx, tz) ? { x: tx, z: tz } : pts[pts.length - 1]; pts[pts.length - 1] = end;
    const out = []; let cur = { x: sx, z: sz }, i = -1;
    while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !clearLine(cur.x, cur.z, pts[j].x, pts[j].z)) j--; out.push(pts[j]); cur = pts[j]; i = j; }
    return { route: out.slice(0, -1), end };
  }
  const pathLen = () => { let l = 0, p = sofia.pos; for (const q of [...route, target]) { l += Math.hypot(q.x - p.x, q.z - p.z); p = q; } return l; };
  // Walk to (x, z); then() on arrival. near: arrive as soon as she is that close to (x, z) (to use a thing from where she can reach it).
  // direct: straight at it (a finger held on the ground, the arrow keys), no way-finding.
  function walkTo(x, z, then = null, stopAt = .12, o = {}) {
    target = { x, z, stop: stopAt, near: o.near || 0, ox: x, oz: z, direct: !!o.direct }; onArrive = then; stuckT = 0; replans = 0; route = [];
    if (!o.direct) { const p = plan(sofia.pos.x, sofia.pos.z, x, z); if (p) { route = p.route; target.x = p.end.x; target.z = p.end.z; } }
    running = !o.direct && pathLen() > 7;
  }
  function stop() { target = null; onArrive = null; route = []; focus = null; }
  function arrive() { const f = onArrive; target = null; onArrive = null; route = []; focus = null; f?.(); }

  // Input: tap a friend or a thing to go to it; tap or hold on the ground to walk there.
  const ray = new T.Raycaster(), ndc = new T.Vector2(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3();
  function groundAt(cx, cy) { ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); let on = ray.ray.intersectPlane(plane, hit); for (let i = 0, y; on && i < 2 && (y = floorAt(hit.x, hit.z)); i++) { plane.constant = -y; on = ray.ray.intersectPlane(plane, hit); plane.constant = 0; } return on ? hit.clone() : null; } // (on the veranda: where the finger is on its floor)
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
    // (with a crowd round her only a tap on the friend itself counts, or she could hardly tap the ground without someone answering)
    if (party.members.length <= 3) for (const m of party.members) { const s = screen(m.pos.x, m.h * .55, m.pos.z), d = Math.hypot(s.x - cx, s.y - cy); if (d < bestD) { bestD = d; best = { member: m }; } }
    for (const it of interactables) { if (it.when && !it.when()) continue; const s = screen(it.x, it.h * .6, it.z), d = Math.hypot(s.x - cx, s.y - cy) * .9; if (d < bestD * 1.25) { bestD = d; best = { thing: it }; } }
    if (best) return best;
    // 3. Close to a prop on screen (a finger just beside the bench): that counts too, but only quite close, so walking past is still a walk.
    let bp = null, bpD = Math.min(innerWidth, innerHeight) * .04;
    for (const p of props) { if (p.spread || !shown(p.obj)) continue; const s = screen(p.x, Math.min(p.h, 2) * .4, p.z), d = Math.hypot(s.x - cx, s.y - cy); if (d < bpD) { bpD = d; bp = { prop: p }; } }
    return bp;
  }
  // Go to something and use it (or use it at once when she is already there).
  function approach(x, z, r, then, h = 1.2) {
    const d = Math.hypot(sofia.pos.x - x, sofia.pos.z - z);
    if (d <= r) { then(); return; }
    walkTo(x, z, then, .3, { near: r * .75 }); focus = { x, z, h };
  }
  function activate(p) {
    // A tap gets an answer at once: the thing gives a little bounce, a friend waves back, and the arrow shows where she is going.
    if (p.thing) { const it = p.thing; mark(it.x, it.z, 'thing'); if (it.obj && it.anim !== false) poke(it.obj, 'squash', { amp: .35, dur: .45 }); approach(it.x, it.z, it.r, () => use(it), it.h); }
    else if (p.prop) { const q = p.prop.spread && p.point ? { ...p.prop, x: p.point.x, z: p.point.z } : p.prop; mark(q.x, q.z, 'thing'); if (!q.spread) poke(q.hopObj || q.obj, 'squash', { amp: .3, dur: .45 }); approach(q.x, q.z, q.r, () => { if (q.face !== false) sofia.face(q.x, q.z); listeners.prop(q); }, q.h); }
    else if (p.npc) { const a = p.npc.actor, d = Math.hypot(sofia.pos.x - a.pos.x, sofia.pos.z - a.pos.z); const go = () => { sofia.face(a.pos.x, a.pos.z); a.face(sofia.pos.x, sofia.pos.z); listeners.tapActor(p.npc); };
      a.waveT = 1.2; a.face(sofia.pos.x, sofia.pos.z, .5);
      if (d < 2.4) go(); else { walkTo(a.pos.x, a.pos.z, go, .3, { near: 1.7 }); focus = { x: a.pos.x, z: a.pos.z, h: a.h }; } }
    else if (p.member) { p.member.waveT = 1; listeners.tapActor({ member: p.member, actor: p.member, id: p.member.id }); }
  }
  // Using a thing: she turns to it and reaches out, it bounces (or its door opens), then its action runs.
  function use(it) {
    if (it.when && !it.when()) return;
    api.lastUsed = it;
    if (!it.always && Math.hypot(sofia.pos.x - it.x, sofia.pos.z - it.z) > .4) sofia.face(it.x, it.z);
    if (it.gesture !== false && !sofia.busy) sofia.act(it.gesture || 'reach', .5);
    if (it.obj && it.anim !== false) poke(it.obj, it.anim || 'squash');
    if (it.door) poke(it.door, 'open');
    if (it.slide) poke(it.slide, 'slideOpen');
    for (const [o, k, opt] of it.pokes || []) poke(o, k, opt);
    it.action?.();
  }
  let downAt = null, pending = null, dragged = false;
  canvas.addEventListener('pointerdown', e => {
    if (!input) return; e.preventDefault();
    canvas.setPointerCapture?.(e.pointerId);
    downAt = { x: e.clientX, y: e.clientY, t: performance.now() };
    pending = pickAt(e.clientX, e.clientY);
    if (pending) { holding = false; return; } // decided when the finger lifts
    const g = groundAt(e.clientX, e.clientY); if (g) { holding = true; walkTo(g.x, g.z); mark(g.x, g.z, 'walk'); }
    dragged = false;
  });
  canvas.addEventListener('pointermove', e => {
    if (!input) return;
    if (pending && downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 18) { pending = null; holding = true; } // a drag: walk
    if (!holding) return;
    // A finger held and moved: she follows it straight (the way-finding is for taps).
    if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 18) dragged = true;
    const g = dragged && groundAt(e.clientX, e.clientY); if (g) walkTo(g.x, g.z, null, .12, { direct: true });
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
  // (rotation.y, out and back); slideOpen: sliding glass doors (children apart and back); roll: a garage door (props.js: rollDoor; up and
  // back down; up and down: how large a part of the time each takes).
  const pokes = new Map(), DUR = { squash: .7, wobble: 1, shake: .9, hop: .8, spin: .9, open: 1.9, slideOpen: 1.9, roll: 4.6, nod: .7 };
  function poke(obj, kind = 'squash', o = {}) {
    if (!obj) return;
    let a = pokes.get(obj);
    if (a) restore(obj, a.base);
    else a = { base: { p: obj.position.clone(), r: obj.rotation.clone(), s: obj.scale.clone(), kids: new Map(obj.children.map(c => [c, c.position.clone()])) } };
    Object.assign(a, { kind, t: 0, dur: o.dur ?? DUR[kind] ?? .8, amp: o.amp ?? 1, fn: o.fn || null, up: o.up ?? .27, down: o.down ?? .27 });
    pokes.set(obj, a);
  }
  function restore(obj, b) { obj.position.copy(b.p); obj.rotation.copy(b.r); obj.scale.copy(b.s); for (const [c, p] of b.kids) c.position.copy(p); obj.userData.roll?.(0); }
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
      else if (a.kind === 'slideOpen') { let i = 0; for (const [c, p] of b.kids) c.position.x = p.x + Math.sign(p.x || (i++ ? 1 : -1)) * .8 * env(k) * A; }
      else if (a.kind === 'roll') { const u = env(k, a.up, a.down); obj.userData.roll(u * u * (3 - 2 * u) * A); }
      a.fn?.(obj, k, a.t, b);
      if (k >= 1) { restore(obj, b); pokes.delete(obj); }
    }
  }
  // ---- Marks on the ground: a ring where she is going, and a soft glow under what is near enough to use ----
  const markGeo = new T.RingGeometry(.3, .42, 32), marks = [];
  function mark(x, z, kind = 'walk') {
    const m = new T.Mesh(markGeo, new T.MeshBasicMaterial({ color: kind === 'walk' ? '#ffffff' : '#ffd34d', transparent: true, opacity: .9, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, .06 + floorAt(x, z), z); m.renderOrder = 2; scene.add(m); marks.push({ m, t: 0, big: kind === 'walk' ? 1 : 1.8 });
  }
  function stepMarks(dt) {
    for (let i = marks.length - 1; i >= 0; i--) { const k = marks[i]; k.t += dt; const e = k.t / .55; k.m.scale.setScalar(k.big * (.6 + e * 1.2)); k.m.material.opacity = .9 * (1 - e); if (e >= 1) { scene.remove(k.m); k.m.material.dispose(); marks.splice(i, 1); } }
  }
  const glows = [0, 1].map(() => { const m = new T.Mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({ color: '#fff3a8', transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 1; scene.add(m); return m; });
  function stepGlows(time) {
    glows.forEach((g, i) => {
      const it = input && !nearList[i]?.always ? nearList[i] : null; g.visible = !!it; if (!it) return;
      const r = it.glow ?? Math.min(1.3, it.r * .5); g.position.set(it.x, .045 + floorAt(it.x, it.z), it.z); g.scale.setScalar(r * (1 + Math.sin(time * 4 + i) * .06)); g.material.opacity = .32 + Math.sin(time * 4 + i) * .08;
    });
  }

  // The arrow over what she is going to (or the nearest thing she can use), and a ring where she is walking to.
  const chevron = new T.Group(); scene.add(chevron);
  { const m = new T.MeshBasicMaterial({ color: '#ffd34d' }), c = new T.Mesh(new T.ConeGeometry(.3, .55, 4), m); c.rotation.x = Math.PI; chevron.add(c);
    const e = new T.Mesh(new T.ConeGeometry(.36, .63, 4), new T.MeshBasicMaterial({ color: '#8a5a1b', side: T.BackSide })); e.rotation.x = Math.PI; chevron.add(e); }
  const dest = new T.Mesh(new T.RingGeometry(.2, .3, 28), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, depthWrite: false })); dest.rotation.x = -Math.PI / 2; dest.renderOrder = 2; scene.add(dest);
  function stepPointer(time) {
    const f = target && focus ? focus : input && !target && nearList[0] && !nearList[0].always ? nearList[0] : null;
    chevron.visible = !!f && !camOverride;
    if (f) { chevron.position.set(f.x, Math.min(f.h ?? 1.2, 3.2) + 1.45 + Math.abs(Math.sin(time * 4)) * .25, f.z); chevron.rotation.y = time * 1.5; } // (high enough to clear the word label)
    dest.visible = !!target && !focus && !target.direct && !camOverride;
    if (dest.visible) { dest.position.set(target.x, .05 + floorAt(target.x, target.z), target.z); dest.scale.setScalar(1 + Math.sin(time * 6) * .12); }
  }
  // Little puffs of dust from her feet when she walks outdoors (bigger when she runs).
  const puffGeo = new T.SphereGeometry(1, 8, 6), puffList = []; let stride = 0, foot = 1;
  function puffs(moved) {
    if (camOverride) return;
    stride += moved; if (stride < (running ? .7 : .55)) return; stride = 0; foot = -foot;
    if (levelInfo?.skate?.active) { if (foot > 0) sfx.skate(); } else sfx.step(level?.interior || sofia.lift > .05 ? 'wood' : kit.winter ? 'snow' : 'grass', foot > 0 ? 1 : .7); // a soft footstep (on the ice, the skates)
    if (level?.interior || sofia.lift > .05) return;
    const m = new T.Mesh(puffGeo, new T.MeshBasicMaterial({ color: kit.winter ? '#ffffff' : '#efe6d2', transparent: true, opacity: .45, depthWrite: false }));
    const h = sofia.heading; m.position.set(sofia.pos.x + Math.cos(h) * .12 * foot + Math.sin(h) * .15, .08 + sofia.lift, sofia.pos.z - Math.sin(h) * .12 * foot + Math.cos(h) * .15);
    scene.add(m); puffList.push({ m, t: 0, s: running ? .16 : .1 });
  }
  function stepPuffs(dt) {
    for (let i = puffList.length - 1; i >= 0; i--) { const p = puffList[i]; p.t += dt; const k = p.t / .6; p.m.scale.setScalar(p.s * (1 + k * 1.6)); p.m.position.y += dt * .25; p.m.material.opacity = .45 * (1 - k); if (k >= 1) { scene.remove(p.m); p.m.material.dispose(); puffList.splice(i, 1); } }
  }

  // A soft change from one scene to the next: the last picture of the old one is kept on top and fades away over the new one.
  // (Drawn right after a render, while the picture is still there, so the canvas needs no preserveDrawingBuffer.)
  const xf = document.createElement('canvas'); xf.id = 'xfade'; document.body.insertBefore(xf, renderer.domElement.nextSibling);
  async function crossfade(fn, ms = 520) {
    renderer.render(scene, camera);
    xf.width = renderer.domElement.width; xf.height = renderer.domElement.height;
    xf.getContext('2d').drawImage(renderer.domElement, 0, 0);
    xf.style.transition = 'none'; xf.style.opacity = '1'; xf.style.display = 'block';
    await fn?.();
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    xf.style.transition = `opacity ${ms}ms ease-in-out`; xf.style.opacity = '0';
    await new Promise(r => setTimeout(r, ms + 30)); xf.style.display = 'none';
  }

  // Through a door the camera goes along: it closes in on her as she walks into the doorway, and draws back from her in the new room (main.js).
  // near is how close it is just now: 1 is where it always stands, .5 is half way in to her.
  // low: how high it stands over her, 1 is as always; at the garage door it sinks, to look in under it.
  const camAt = new T.Vector3(), dl = { a: 1, b: 1, t: 1, ms: 1, near: 1, low: 1, la: 1, lb: 1 };
  function dolly(a, b, ms, la = 1, lb = la) { Object.assign(dl, { a, b, ms, t: 0, near: a, la, lb, low: la }); }
  function stepDolly(dt) { if (dl.t >= 1) return; dl.t = Math.min(1, dl.t + dt * 1000 / dl.ms); const k = dl.b > dl.a ? 1 - Math.pow(1 - dl.t, 3) : dl.t * dl.t * (3 - 2 * dl.t); dl.near = dl.a + (dl.b - dl.a) * k; dl.low = dl.la + (dl.lb - dl.la) * k; }
  const tmpC = new T.Vector3();
  function placeCamera(k) {
    if (camOverride) return;
    const cl = levelInfo?.camera?.clamp; // indoors the camera keeps the whole room in view
    // a little ahead of her as she walks, so she sees where she is going
    const fx = sofia.pos.x + lead.x, fz = sofia.pos.z + lead.z, tx = cl ? clamp(fx, cl.x0, cl.x1) : fx, tz = cl ? clamp(fz, cl.z0, cl.z1) : fz;
    camTarget.lerp(tmpC.set(tx, 1 + Math.min(0, sofia.lift) * .7, tz), k);
    const f = frameShift; // a game panel low on the screen: look at a point nearer the camera, so Sofia shows above the panel
    const zoom = camera.aspect < 1 ? 1 + (1 / camera.aspect - 1) * .6 : 1; // a tall screen sees less width: step back
    if (dl.near === 1 && dl.low === 1) camAt.copy(camera.position);
    camAt.lerp(tmpC.set(camTarget.x, camTarget.y + camHeight * f.k * zoom, camTarget.z + camDist * f.k * zoom + f.z), k);
    tmpC.set(camTarget.x, camTarget.y + .2, camTarget.z - 1.5 * dl.near + f.z); camera.position.copy(camAt).sub(tmpC).multiplyScalar(dl.near); camera.position.y *= dl.low; camera.position.add(tmpC); camera.lookAt(tmpC);
  }

  // Quality steps down by itself if the frame rate stays low (a slower iPad): first the resolution and the finest shadows, then the shadows
  // altogether, then the resolution again. If it then runs well for a good while, it may step up once more, but only once, so it never
  // swings to and fro.
  let slowT = 0, fastT = 0, quality = 0, rises = 0; const fullDpr = renderer.getPixelRatio();
  function setQuality(q) {
    const shadows = q < 2, was = renderer.shadowMap.enabled; quality = q; slowT = fastT = 0;
    renderer.setPixelRatio(q === 0 ? fullDpr : Math.min(fullDpr, q === 3 ? 1 : 1.25)); look.setShadow(q === 0);
    if (shadows !== was) { renderer.shadowMap.enabled = shadows; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); }); }
    resize();
  }
  function adapt(dt) {
    if (dt > 1 / 38) { slowT += dt; fastT = 0; } else { slowT = Math.max(0, slowT - dt * .5); fastT += dt; }
    if (slowT > 4 && quality < 3) setQuality(quality + 1);
    else if (fastT > 25 && quality > 0 && rises < 1) { rises++; setQuality(quality - 1); }
  }
  let time = 0, last = performance.now(), dayT = 0, nearList = [], nearKey = '';
  const lead = new T.Vector3(), tmpV = new T.Vector3(), spotList = [];
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
    if (document.hidden) return;
    time += dt; if (!camOverride) adapt(dt);
    listeners.frame(dt, time);
    // Sofia walks toward the target, sliding along what is in the way.
    let kx = 0, kz = 0;
    if (input) { if (keys.has('arrowleft') || keys.has('a')) kx--; if (keys.has('arrowright') || keys.has('d')) kx++; if (keys.has('arrowup') || keys.has('w')) kz--; if (keys.has('arrowdown') || keys.has('s')) kz++; }
    if (kx || kz) { walkTo(sofia.pos.x + kx * 2, sofia.pos.z + kz * 2, null, .1, { direct: true }); }
    // She follows the way, point by point: she speeds up gently, runs when it is far, slows down as she gets there, and if something
    // still stops her (a friend in the way), she finds the way again; after that she gives up and does what she was going to do if close.
    let moving = false;
    if (target && !sofia.busy) {
      const aim = route[0] || target, dx = aim.x - sofia.pos.x, dz = aim.z - sofia.pos.z, d = Math.hypot(dx, dz);
      const dEnd = Math.hypot(target.x - sofia.pos.x, target.z - sofia.pos.z), dWant = Math.hypot(target.ox - sofia.pos.x, target.oz - sofia.pos.z);
      if ((!route.length && dEnd <= target.stop) || (target.near && dWant <= target.near)) arrive();
      else if (route.length && (d < .1 || d < .35 && clearLine(sofia.pos.x, sofia.pos.z, (route[1] || target).x, (route[1] || target).z))) route.shift(); // (no cutting the corner of a railing)
      else {
        const left = route.length ? pathLen() : dEnd, top = running ? runSpeed : walkSpeed;
        moveSpeed = Math.min(top, left * 4 + .6, moveSpeed + dt * (top + 4) * 2.5);
        const step = Math.min(d, moveSpeed * dt), before = tmpC.copy(sofia.pos);
        sofia.pos.x += dx / d * step; sofia.pos.z += dz / d * step; resolve(sofia.pos);
        const moved = Math.hypot(sofia.pos.x - before.x, sofia.pos.z - before.z);
        sofia.heading = turnToward(sofia.heading, Math.atan2(-dx, -dz), Math.min(1, dt * (running ? 9 : 12)));
        sofia.speed = lerp(sofia.speed, moved / dt, Math.min(1, dt * 10)); moving = true;
        if (moved > .001) { lead.lerp(tmpV.set(dx / d, 0, dz / d).multiplyScalar(moved / dt * .32), Math.min(1, dt * 2.5)); puffs(moved, time); }
        if (moved < step * .25) {
          stuckT += dt;
          if (stuckT > .45) {
            stuckT = 0;
            const p = !target.direct && replans < 2 && plan(sofia.pos.x, sofia.pos.z, target.ox, target.oz);
            if (p && (p.route.length || Math.hypot(p.end.x - sofia.pos.x, p.end.z - sofia.pos.z) > .4)) { replans++; route = p.route; target.x = p.end.x; target.z = p.end.z; }
            else { const f = onArrive, close = dWant < 3; target = null; onArrive = null; route = []; focus = null; if (f && close) f(); }
          }
        } else stuckT = 0;
      }
    }
    if (!moving) { sofia.speed = lerp(sofia.speed, 0, Math.min(1, dt * 10)); moveSpeed = 0; lead.lerp(tmpV.set(0, 0, 0), Math.min(1, dt * 1.5)); }
    sofia.update(dt, time);
    if (leader) party.update(dt, time, leader, leaderStill(), leaderOpts); else party.update(dt, time, sofia, !moving);
    // The friends who live here potter about, turn to look at Sofia when she comes close, and wave.
    for (const n of npcs) {
      const a = n.actor, dS = Math.hypot(sofia.pos.x - a.pos.x, sofia.pos.z - a.pos.z);
      if (n.playing) { /* playing in the room: play.js moves it */ }
      else if (n.still) { a.speed = 0; if (dS < 5) a.face(sofia.pos.x, sofia.pos.z, Math.min(1, dt * 3)); }
      else if (dS < 3.2) { n.goal = null; a.speed = lerp(a.speed, 0, Math.min(1, dt * 8)); a.face(sofia.pos.x, sofia.pos.z, Math.min(1, dt * 4)); if (!n.greeted) { n.greeted = true; a.waveT = 1.2; } }
      else {
        if (dS > 6) n.greeted = false;
        n.next -= dt;
        if (!n.goal && n.next <= 0 && !a.busy) { const ang = Math.random() * 6.28, r = Math.random() * n.wander; const gx = n.home.x + Math.cos(ang) * r, gz = n.home.z + Math.sin(ang) * r; if (!blocked(gx, gz)) n.goal = { x: gx, z: gz }; n.next = 3 + Math.random() * 5; }
        if (n.goal) { const dx = n.goal.x - a.pos.x, dz = n.goal.z - a.pos.z, d = Math.hypot(dx, dz); if (d < .15) { n.goal = null; a.speed = 0; } else { const sp = 1.1; a.pos.x += dx / d * Math.min(d, sp * dt); a.pos.z += dz / d * Math.min(d, sp * dt); resolve(a.pos, .25); a.face(n.goal.x, n.goal.z, Math.min(1, dt * 6)); a.speed = lerp(a.speed, sp, Math.min(1, dt * 6)); } }
        else a.speed = lerp(a.speed, 0, Math.min(1, dt * 6));
      }
      a.update(dt, time);
    }
    levelInfo?.update?.(dt, time);
    stepPokes(dt); stepMarks(dt); stepPuffs(dt); levelWeld?.step();
    // What is near enough to use? A thing already shown stays a little longer as she walks away, so the buttons do not flicker.
    // (always: a thing with no place of its own, whose button is there wherever she stands, like KVAKK at the lake.)
    const near = [], always = [];
    for (const it of interactables) { if (it.when && !it.when()) continue; if (it.always) { always.push(it); continue; } const d = Math.hypot(sofia.pos.x - it.x, sofia.pos.z - it.z); if (d <= it.r + (nearList.includes(it) ? .7 : 0)) near.push([d, it]); }
    near.sort((a, b) => a[0] - b[0]); nearList = [...near.slice(0, 2).map(x => x[1]), ...always];
    const key = nearList.map(i => i.id + ':' + (typeof i.label === 'function' ? i.label() : i.label)).join('|');
    if (key !== nearKey) { nearKey = key; listeners.near(nearList); }
    // Camera, light, night glow, and draw.
    stepGlows(time); stepPointer(time);
    if (camOverride) camOverride(camera, dt, time); else { stepDolly(dt); placeCamera(Math.min(1, dt * 4)); }
    const L = look.update(dayT, camOverride ? camFocus || camera.position : sofia.pos, sunYaw, time);
    indoors.update(L, time, isWinter()); if (level?.interior) { spotList.length = 0; for (const a of [sofia, ...party.members, ...npcs.map(n => n.actor)]) if (a.group.visible) spotList.push([a.pos.x, a.pos.z, a.id === 'sofia' || isPerson(a.id) ? .46 : .5, Math.max(0, a.pos.y + a.inner.position.y)]); indoors.spots(spotList); }
    kit.setNight(level?.interior ? Math.max(L.night, .5) : L.night); kit.blink(time);
    // The snow in the air, the smoke from the chimneys in winter, and all the small things that fly about.
    const outdoors = !!level && !level.interior, resY = renderer.getDrawingBufferSize(buffer).y; snowfall.step(time, camera, outdoors && kit.winter && drawing, resY, 1 - L.night * .35);
    if (outdoors && smokes.length && (smokeT -= dt) < 0) { smokeT = .3; for (const s of smokes) if (s.distanceTo(camera.position) < 34) fx.emit('puff', s.x, s.y, s.z, { v: [.35, .9, 0], spread: .12, life: 3.4, size: .8, grow: 2.2, colour: '#eef1f6', alpha: .5 }); }
    fx.step(dt, resY, 1 - L.night * .3);
    if (drawing) renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);

  const api = {
    T, renderer, scene, camera, look, kit, indoors, fx, sofia, party, actor, actors, load,
    get level() { return level; }, get info() { return levelInfo; }, get npcs() { return npcs; }, get things() { return interactables; }, get near() { return nearList; }, get time() { return time; },
    walkTo, stop, screen, resolve, blocked,
    get walking() { return !!target; }, get running() { return !!target && running; },
    get goal() { return target && { x: target.x, z: target.z, near: target.near, turns: route.length, focus: !!focus, direct: target.direct }; }, // for tests
    get quality() { return quality; }, setQuality, get weld() { return levelWeld; },
    setInput(on) { input = on; if (!on) { holding = false; } },
    get input() { return input; },
    setDay(t) { dayT = t; },
    setSunYaw(y = 0) { sunYaw = y; },
    setDrawing(on) { drawing = !!on; },
    // A way from one point to another round what is in the way (the same way-finding as Sofia's): the points to walk through, the last
    // the nearest free point to the end (play.js: the children going from toy to toy).
    findWay(x0, z0, x1, z1) { const p = plan(x0, z0, x1, z1); return p ? [...p.route.map(q => ({ x: q.x, z: q.z })), { x: p.end.x, z: p.end.z }] : [{ x: x1, z: z1 }]; },
    setCamera(fn, focus = null) { camOverride = fn; camFocus = fn ? focus : null; },
    crossfade, dolly,
    setFrame(k = 1, z = 0) { frameShift = { k, z }; },
    // Who the friends follow: Sofia (null), or the car on the drive.
    setLeader(obj, opts = {}, still = () => true) { leader = obj; leaderOpts = opts; leaderStill = still; },
    resetCamera() { camOverride = null; camTarget.set(sofia.pos.x, 1, sofia.pos.z); placeCamera(1); },
    on(name, fn) { listeners[name] = fn; },
    addCollider(x, z, r) { grid = null; colliders.push({ x, z, r }); }, plan,
    addThing, addProp, use, poke, mark, get props() { return props; },
    removeThing(id) { interactables = interactables.filter(i => i.id !== id); nearKey = '#'; },
    removeProp(p) { props = props.filter(x => x !== p); },
    removeNpc(id) { const n = npcs.find(x => x.id === id); if (n) { scene.remove(n.actor.group); npcs = npcs.filter(x => x !== n); } return n; },
    addNpc(id, x, z, o) { const a = o.actor || actor(id); a.pos.set(x, 0, z); scene.add(a.group); const n = { id, actor: a, home: { x, z }, wander: o.wander ?? 2.5, talk: o.talk, next: 2, goal: null, still: !!o.still }; npcs.push(n); return n; },
    refreshNear() { nearKey = '#'; },
  };
  return api;
}
