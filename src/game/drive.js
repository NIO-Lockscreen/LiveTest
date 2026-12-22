// The drive: sitting in the car opens the list of places, and then she drives there herself (since 22 December 2026; before, it was a film of
// ten seconds). The road begins at the place she leaves: its own buildings stand there, drawn by the same code (each place's landmark), and
// the camera starts exactly where it stood, so nothing jumps. She hops in, the car spins round in the air, and off they go, the friends
// running after. A finger on the screen steers (the car goes to that side of the road and stays there), HOPP jumps, there are ramps, heaps
// of snow or hay to burst, and gingerbread men (strawberries in summer) to pick up; they fill the SUPER button, and then the car flies.
// Nothing can go wrong and nothing has to be done: with no finger on the screen the car still gets there. The road ends at the place she is
// going to, placed so that the car stops exactly where it will then stand parked, and in we go. Treats that are left over go in the bag.
import { clamp, lerp, smooth, wait, el, pick } from './util.js';

const CRUISE = 15, FAST = 23, HALF = 2.35; // m/s on the road and flying, and how far to each side of the middle she can go
export const treatOf = () => isWinter() ? 'PEPPERKAKE' : 'JORDBÆR';

// Points along a curve worked out once, evenly spaced, so the frames only look them up: at(s) gives { x, z, tx, tz } s metres along it.
function measure(curve) {
  const len = curve.getLength(), n = Math.ceil(len), P = [];
  for (let i = 0; i <= n; i++) { const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n); P.push([p.x, p.z, t.x, t.z]); }
  return { len, at(s, out = {}) { const f = clamp(s / len, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i, a = P[i], b = P[i + 1]; out.x = lerp(a[0], b[0], k); out.z = lerp(a[1], b[1], k); const tx = lerp(a[2], b[2], k), tz = lerp(a[3], b[3], k), l = Math.hypot(tx, tz) || 1; out.tx = tx / l; out.tz = tz / l; return out; } };
}
// Something laid along the road in one piece: cross is its section, [metres to the right of the middle, height] from left to right. The road
// itself, the wheel tracks, the dashes down the middle and the banks of snow are all made with it.
// taper: how many metres it takes to rise from the ground at each end.
function strip(T, parent, road, { from = 0, to = road.len, step = 1.5, cross, material, dash = 0, shadow = false, taper = 0 }) {
  const pos = [], idx = [], n = cross.length, p = {}, rows = Math.ceil((to - from) / step);
  for (let row = 0; row <= rows; row++) { // the last row lies exactly at the end
    const s = from + (to - from) * row / rows;
    road.at(s, p); const h = taper ? smooth(clamp(Math.min(s - from, to - s) / taper)) : 1; for (const [x, y] of cross) pos.push(p.x - p.tz * x, y * h, p.z + p.tx * x);
    if (row && (!dash || Math.floor((s - from) / dash) % 2 === 0)) for (let i = 0; i + 1 < n; i++) { const a = (row - 1) * n + i, c = row * n + i; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new T.Mesh(g, material); m.receiveShadow = true; m.castShadow = shadow; m.frustumCulled = false; parent.add(m); return m;
}
// Many small shapes baked into one geometry with their colours in it: [geometry, colour, position, scale, rotation].
function bake(T, parts) {
  const pos = [], nor = [], col = [], c = new T.Color(), o = new T.Object3D(), v = new T.Vector3(), nm = new T.Matrix3();
  for (const [g0, colour, at, sc = [1, 1, 1], rot = [0, 0, 0]] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0; o.position.set(...at); o.scale.set(...sc); o.rotation.set(...rot); o.updateMatrix(); nm.getNormalMatrix(o.matrix); c.set(colour);
    for (let i = 0; i < g.attributes.position.count; i++) { v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(o.matrix); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return g;
}
function gingerbread(T) {
  const S = new T.SphereGeometry(1, 12, 8), C = new T.CapsuleGeometry(1, 2.2, 4, 8), dough = '#b5682c', ice = '#fffaf0', out = [[S, dough, [0, 0, 0], [.25, .3, .1]], [S, dough, [0, .45, 0], [.23, .22, .1]]];
  for (const e of [-1, 1]) { out.push([C, dough, [e * .3, .12, 0], [.1, .09, .09], [0, 0, e * -1.15]], [C, dough, [e * .15, -.34, 0], [.115, .1, .09], [0, 0, e * .28]]); for (const f of [-1, 1]) { out.push([S, ice, [e * .085, .49, f * .09], [.034, .042, .03]], [S, ice, [e * .4, .18, f * .075], [.035, .09, .03], [0, 0, e * .45]], [S, ice, [e * .22, -.5, f * .075], [.09, .03, .03], [0, 0, e * .28]]); } }
  for (const f of [-1, 1]) { for (let i = 0; i < 5; i++) { const a = -.7 + i * .35; out.push([S, ice, [Math.sin(a) * .11, .43 - Math.cos(a) * .075, f * .092], [.022, .02, .02]]); } out.push([S, '#e2353f', [0, .13, f * .1], [.042, .042, .03]], [S, '#4fb84f', [0, .01, f * .102], [.042, .042, .03]], [S, '#e2353f', [0, -.11, f * .1], [.042, .042, .03]]); }
  return bake(T, out);
}
function strawberry(T) {
  const S = new T.SphereGeometry(1, 14, 10), body = new T.LatheGeometry([[0, -.5], [.12, -.44], [.27, -.2], [.37, .08], [.35, .28], [.2, .4], [0, .42]].map(p => new T.Vector2(...p)), 16), out = [[body, '#e8283c', [0, 0, 0]], [new T.CylinderGeometry(.03, .03, .22, 6), '#4c9a3a', [0, .5, 0]]];
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; out.push([S, '#58ad43', [Math.cos(a) * .19, .4, Math.sin(a) * .19], [.17, .035, .08], [0, -a, -.35]]); }
  for (let i = 0; i < 15; i++) { const a = i * 2.4, y = .24 - (i % 5) * .13, r = .36 - Math.max(0, .1 - y) * .42; out.push([S, '#ffe08a', [Math.cos(a) * r, y, Math.sin(a) * r], [.022, .034, .022]]); }
  return bake(T, out);
}

// The road for the drive: a winding street with houses, trees and lamp posts on both sides (Byåsen in miniature), from one place to another.
export const ROAD_PLACE = {
  id: 'veien', name: 'PÅ VEIEN',
  build(ctx) {
    const { T, kit, group } = ctx, winter = kit.winter, V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
    // The grass is the place's own colours all the way (and at the end exactly the place's grass, below), so nothing changes colour on arrival.
    const def = ROAD_PLACE.destDef, org = ROAD_PLACE.fromDef, grass = d => ({ color: '#86c266', color2: '#a2d27b', w: 160, d: 160, ...d?.ground }), gr = grass(def);
    const land = kit.ground(group, { w: 300, d: 460, color: gr.color, color2: gr.color2, seed: 7, hole: def?.ground?.hole || org?.ground?.hole }); land.position.z = 24;
    const pts = []; for (let i = -6; i <= 14; i++) pts.push(V(Math.sin(i * .7) * 9 + Math.sin(i * .23) * 6, 0, 60 - i * 9));
    // Both ends are straight: there it goes over the places' own road and in to where the car stands.
    for (const [a, b, c, d] of [[3, 2, 1, 0], [17, 18, 19, 20]]) { const dir = pts[b].clone().sub(pts[a]).normalize(); pts[c].copy(pts[b]).addScaledVector(dir, 10); pts[d].copy(pts[b]).addScaledVector(dir, 21); }
    const curve = new T.CatmullRomCurve3(pts, false, 'catmullrom', .3), road = measure(curve), len = road.len, A = road.at(0, {}), B = road.at(len, {});
    // The road is drawn between the places' own streets, which reach out to meet it (kit.streets, south: to z = 21 there).
    const reach = d => 20.5 - (d?.carSpot?.z ?? 5.2), from0 = org ? reach(org) : 0, to0 = len - (def ? reach(def) : 0);
    const lay = (cross, m, o = {}) => strip(T, group, road, { from: from0, to: to0, cross, material: m, ...o }), flat = (x, w, y) => [[x - w / 2, y], [x + w / 2, y]];
    lay(flat(0, 7, .008), kit.mat(kit.asphalt(), { rough: 1 }));
    if (winter) {
      for (const x of [-.95, .95]) lay(flat(x, .46, .013), kit.mat(kit.RUT, { rough: 1 }));
      for (const s of [-1, 1]) lay([[3.3, 0], [3.65, .24], [4.1, .38], [4.6, .27], [5.3, 0]].map(([x, y]) => [x * s, y]).sort((a, b) => a[0] - b[0]), kit.mat(kit.SNOW, { rough: 1 }), { taper: 5 }); // the banks the plough has left
    } else { lay(flat(0, .2, .013), kit.mat(kit.LINE, { rough: 1 }), { step: 1.2, dash: 2.4 }); for (const s of [-1, 1]) lay(flat(s * 3.2, .14, .013), kit.mat(kit.LINE, { rough: 1 })); }
    // A place at an end of the road, turned so that its parking spot is there. face: which way its front looks along the road (−1: she leaves
    // it, 1: she comes to it).
    const stand = (d, end, face) => {
      const h = Math.atan2(-end.tx * face, -end.tz * face), lm = new T.Group(); lm.rotation.y = h; group.add(lm);
      const cs = d?.carSpot || { x: -11.5, z: 5.2 }, off = V(cs.x, 0, cs.z).applyAxisAngle(UP, h); lm.position.set(end.x - off.x, 0, end.z - off.z);
      if (d?.landmark) {
        const lawn = kit.ground(lm, { ...grass(d), y: .004 }); // the place's own grass, laid exactly as at the place
        if (d.ground?.hole) { lm.updateMatrixWorld(true); for (const m of [land, lawn]) m.userData.toPlace.value.copy(lm.matrixWorld).invert(); }
        kit.streets(lm, { ...d.ground?.street, half: 42, south: 21 });
        // The trees round the place and its lamps, as at the place (home's are in its garden, in its landmark).
        if (d.id !== 'hjem') placeEdge(kit, lm, d.ground);
        d.landmark(kit, T, lm);
      }
      lm.updateMatrixWorld(true); return { lm, h };
    };
    const to = stand(def, B, 1), from = org ? stand(org, A, -1) : null, lm = to.lm, eh = to.h;
    // Nothing else is built on the places, nor right by the first and last stretch of road (where the camera comes close).
    const L = V(); const clear = (x, z) => Math.hypot(x - lm.position.x, z - lm.position.z) > 26 && Math.hypot(x - B.x, z - B.z) > 22 && (!from || Math.hypot(x - from.lm.position.x, z - from.lm.position.z) > 27) && Math.hypot(x - A.x, z - A.z) > 20 && ![lm, from?.lm].some(o => { if (!o) return false; o.worldToLocal(L.set(x, 0, z)); return Math.abs(L.x) < 46 && L.z > 6 && L.z < 20; }); // nor on the places' own roads
    const colours = ['#6b4a35', '#f2efe6', '#c9573f', '#e8d7a6', '#7a96b8', '#fbf7ee', '#9a6a4a'], rows = Math.floor(len / 11), p = {};
    for (let i = 1; i < rows; i++) {
      road.at(i / rows * len, p); const nx = p.tz, nz = -p.tx;
      for (const s of [-1, 1]) {
        const off = s * (10.2 + (i % 3) * 1.5), x = p.x + nx * off, z = p.z + nz * off;
        if (!clear(x, z)) continue;
        if (i % 2 === 0) kit.house(group, { x, z, rot: Math.atan2(-nx * s, -nz * s), w: 6 + (i % 2), d: 5, wall: colours[(i * 3 + (s > 0 ? 1 : 0)) % colours.length], roof: i % 3 ? '#3b3f44' : '#7a3f32', windows: 2 });
        else { kit.tree(group, x, z, { kind: i % 4 === 1 ? 'spruce' : i % 4 === 3 ? 'birch' : 'round', s: 1.2 }); const q = s * 6.4, x2 = p.x + nx * q, z2 = p.z + nz * q; if (winter && (i + (s > 0 ? 2 : 0)) % 4 === 1 && clear(x2, z2)) kit.snowman(group, x2, z2, { rot: Math.atan2(-nx * s, -nz * s), s: .95, scarf: pick(['#e2353f', '#3f8ff0', '#2f9e57', '#ffb52e']) }); }
        if (i % 3 === 0) kit.lampPost(group, p.x + nx * s * 5.7, p.z + nz * s * 5.7);
      }
      if (i % 2 && clear(p.x + nx * 21, p.z + nz * 21)) kit.tree(group, p.x + nx * 21, p.z + nz * 21, { kind: 'spruce', s: 1.6 });
      // Lights across the road at Christmas.
      if (kit.christmas && i % 4 === 2 && clear(p.x, p.z)) {
        const at = (o, y) => [p.x + nx * o, y, p.z + nz * o]; for (const s of [-1, 1]) { const [x, , z] = at(s * 5.4, 0); kit.cyl(.07, 5.1, '#4a5257', x, 0, z, group); kit.cap(.3, .2, .3, x, 5.15, z, group); }
        kit.lights(group, Array.from({ length: 13 }, (_, k) => { const f = k / 6 - 1; return at(f * 5.4, 5 - (1 - f * f) * .85); }), { gap: .5, r: .11, sag: 0 });
      }
    }
    // Hills far off, pale in the haze.
    for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, z = 130 - i * 17, r = 15 + (i * 7) % 11; kit.mesh(kit.G.ico, kit.mat(winter ? '#dbe6f2' : i % 3 ? '#7fb573' : '#6da468', { flat: true }), s * (72 + (i * 13) % 20), -2, z, r * 1.7, r, r * 1.5, group, false); }
    // A sign by the road with the place's name and an arrow: reading on the way.
    if (ROAD_PLACE.dest) { road.at(len * .55, p); kit.sign(`${ROAD_PLACE.dest} →`, p.x - p.tz * 6.3, p.z + p.tx * 6.3, { rot: Math.atan2(-p.tx, -p.tz) + Math.PI, w: 4.6, h: 1.2, post: 1.9, bg: '#2f6f56', fg: '#ffffff', parent: group }); }

    // ---- What there is to do on the way ---- (s: metres along the road, x: metres to the right of its middle, y: height)
    const treats = [], ramps = [], heaps = [], spot = (s, x) => { road.at(s, p); return { x: p.x - p.tz * x, z: p.z + p.tx * x, h: Math.atan2(-p.tx, -p.tz) }; };
    const row = (s, x, n = 5, bend = 0) => { for (let i = 0; i < n; i++) treats.push({ s: s + i * 2.6, x: x + bend * i, y: .95 }); };
    const G = 17, LEAP = 8.8;
    const ramp = (s, x) => { ramps.push({ s, x }); for (let i = 1; i <= 5; i++) { const t = i * .17; treats.push({ s: s + t * CRUISE, x, y: .95 + LEAP * t - G / 2 * t * t }); } };
    const heap = (s, x) => heaps.push({ s, x });
    const first = 24, last = len - 42, gap = (last - first) / 7;
    [s => row(s, 0), s => { row(s, 1.7); heap(s + 7, -1.6); }, s => ramp(s + 4, 0), s => { row(s, -1.7); heap(s + 5, 1.6); }, s => { row(s, -1.8, 7, .6); }, s => ramp(s + 3, 0), s => { heap(s + 1, 0); row(s + 4, 1.6, 4); }].forEach((f, i) => f(first + i * gap));
    for (const r of ramps) {
      const at = spot(r.s, r.x), g = new T.Group(); g.position.set(at.x, 0, at.z); g.rotation.y = at.h; group.add(g);
      const sh = new T.Shape(); sh.moveTo(1.5, 0); sh.lineTo(-1.5, 0); sh.lineTo(-1.5, .8); sh.closePath(); const wedge = new T.ExtrudeGeometry(sh, { depth: 3.4, bevelEnabled: false }); wedge.translate(0, 0, -1.7); wedge.rotateY(-Math.PI / 2);
      kit.mesh(wedge, kit.mat(winter ? '#eef5fc' : '#c98f55', { rough: .85 }), 0, 0, -.2, 1, 1, 1, g);
      for (const k of [0, 1]) for (const e of [-1, 1]) { const a = kit.box(1.25, .05, .3, e * .5 && '#e2353f', e * .5, 0, 0, g); a.position.set(e * .5, .34 + k * .3 + .06, .06 - k * 1.1); a.rotation.set(Math.atan(.8 / 3), e * .55, 0, 'YXZ'); }
      for (const e of [-1, 1]) { for (let k = 0; k < 6; k++) kit.cyl(.1, .27, k % 2 ? '#ffffff' : '#e2353f', e * 1.95, k * .27, -1.2, g); kit.ball(.17, winter ? '#ffd34d' : '#4fb84f', e * 1.95, 1.72, -1.2, g); }
    }
    for (const h of heaps) {
      const at = spot(h.s, h.x), g = h.group = new T.Group(); g.position.set(at.x, 0, at.z); g.rotation.y = at.h; group.add(g); h.at = at;
      if (winter) for (const [x, y, z, r] of [[0, .3, 0, .8], [-.6, .2, .2, .5], [.6, .22, .1, .55], [.1, .85, 0, .48], [-.1, .2, .5, .45]]) kit.mesh(kit.G.ico, kit.mat(kit.SNOW, { flat: true }), x, y, z, r, r * .85, r, g);
      else for (const [x, y, r] of [[-.5, .42, 0], [.5, .42, .2], [0, 1.2, -.1]]) { const b = kit.cyl(.44, .95, '#e8c66a', 0, 0, 0, g); b.position.set(x, y, 0); b.rotation.set(Math.PI / 2, 0, r); }
    }
    // The treats: one shape drawn many times.
    const cake = new T.InstancedMesh(winter ? gingerbread(T) : strawberry(T), new T.MeshStandardMaterial({ vertexColors: true, roughness: .6, emissive: winter ? '#5a2c10' : '#5a0a12', emissiveIntensity: .55 }), treats.length); cake.castShadow = true; cake.frustumCulled = false; group.add(cake);
    for (const t of treats) { const a = spot(t.s, t.x); t.px = a.x; t.pz = a.z; }

    // Where the camera ends up: exactly where the place's own camera will stand when Sofia is out of the car beside it (as engine.js
    // places it: up and back from her, looking a little ahead), so that the change from the road to the place does not jump.
    const w = (x, y, z) => lm.localToWorld(V(x, y, z)), as = def?.arriveSpot || { x: -9.5, z: 5.6 }, asp = ctx.engine.camera.aspect;
    const zoom = asp < 1 ? 1 + (1 / asp - 1) * .6 : 1;
    const arrive = { at: w(as.x, 1 + 11.5 * zoom, as.z + 14.5 * zoom), look: w(as.x, 1.2, as.z - 1.5), spot: w(as.x, 0, as.z), heading: eh + Math.PI };
    // yaw: the place is turned to face along the road, so the sun is turned with it (the shadows fall as they will at the place).
    return { spawn: { x: A.x, z: A.z }, bounds: { x0: -400, x1: 400, z0: -400, z1: 400 }, curve, road, len, arrive, yaw: eh, from, treats, ramps, heaps, cake, LEAP };
  },
};

// The list of places, shown when she sits in the car. Places open one by one as she collects stars.
export function travelMenu({ ui, places, here, night, onPick, onCancel }) {
  ui.panel('HVOR SKAL VI?', (body, close) => {
    if (night) body.appendChild(el('div', '', '<div style="text-align:center;font-size:22px;font-weight:800;margin-bottom:10px">🌙 Det er natt. Nå kjører vi hjem og legger oss!</div>'));
    const g = el('div', 'grid'); body.appendChild(g);
    for (const p of places) {
      const open = p.open(), visited = (SAVE.visits[p.id] || 0) > 0, isHere = p.id === here;
      const c = el('button', 'card' + (open ? '' : ' locked') + (isHere ? ' here' : ''));
      c.innerHTML = `<span class="e">${p.emoji}</span><span class="t">${p.name}</span><span class="s">${isHere ? 'Her er du' : open ? p.blurb : p.lockText()}</span>`;
      // Where the ducks want to go: home with the flock, and to the lake with the car they became.
      const calls = p.id === 'hjem' && SAVE.flock ? '🐥' : p.id === 'lianvannet' && SAVE.ride === 'andebil' && !has('badeand') ? '🦆' : null;
      if (calls && !isHere) { c.classList.add('calls'); c.appendChild(el('span', 'badge new', calls)); }
      else if (open && !visited && !isHere) c.appendChild(el('span', 'badge new', 'NY!'));
      else if (visited && !isHere) c.appendChild(el('span', 'badge', '✔️'));
      if (night && p.id !== 'hjem') c.classList.add('locked');
      c.onclick = () => {
        if (isHere) { sfx.wrong(); return; }
        if (!open) { sfx.wrong(); ui.toast(p.lockText()); return; }
        if (night && p.id !== 'hjem') { sfx.wrong(); ui.toast('🌙 Alt er stengt nå. Kjør hjem!'); return; }
        sfx.tap(); close(); onPick(p);
      };
      g.appendChild(c);
    }
  }, () => onCancel?.());
}

// The buttons for the drive, by her thumbs: HOPP to the right (with TUT over it once she has the horn), and SUPER to the left, a ring that fills
// up as she picks up treats. Made once.
let hud = null;
function driveHud() {
  if (hud) return hud;
  const root = el('div', 'hidden', '<button class="drv super"><span class="ring"></span><span class="e"></span><span class="t">SUPER!</span></button><div class="side"><button class="drv horn"><span class="e">📯</span><span class="t">TUT</span></button><button class="drv jump"><span class="t">HOPP!</span></button></div>');
  root.id = 'drivehud'; document.body.appendChild(root); const q = c => root.querySelector(c);
  return hud = { root, sup: q('.super'), gift: q('.super .e'), horn: q('.horn'), jump: q('.jump') };
}
let charge = 0; const FULL = 9; // how full the ring is, kept from one drive to the next; it takes nine treats

// Drive to a place. from: the place she leaves (its buildings stand at the start of the road). Resolves with how many treats she picked up.
export async function driveTo({ engine, ui, vehicle, place, from = null, party, onHorn }) {
  const T = engine.T, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), girl = engine.sofia, cam = engine.camera;
  // Everything as it stands at the place now, to be put up again in the same way at the start of the road.
  const stood = { cam: cam.position.clone(), look: V(0, 0, -20).applyQuaternion(cam.quaternion).add(cam.position), girl: girl.pos.clone(), heading: girl.heading, friends: party.members.map(m => [m, m.pos.clone(), m.heading]) };
  ROAD_PLACE.dest = place.name; ROAD_PLACE.destDef = place; ROAD_PLACE.fromDef = from?.landmark ? from : null;
  document.getElementById('placeName').textContent = '🚗 ' + place.name;
  const info = engine.load(ROAD_PLACE), { road, len, arrive, treats, ramps, heaps, cake } = info, out0 = info.from, winter = engine.kit.winter;
  const yaw0 = out0 ? out0.h : info.yaw, turnYaw = Math.atan2(Math.sin(info.yaw - yaw0), Math.cos(info.yaw - yaw0)); engine.setSunYaw(yaw0);
  // Driving as the T. rex with Ludvig along: he is carried in its mouth instead of running behind.
  const ludvig = vehicle.model === 'trex' && SAVE.party.includes('ludvig') ? engine.actor('ludvig') : null;
  const P = road.at(0, {}), pos = V(P.x, 0, P.z), face = V(P.tx, 0, P.tz), H0 = Math.atan2(-P.tx, -P.tz);
  vehicle.setVisible(true); vehicle.place(P.x, P.z, out0 ? out0.h : H0);
  const ghost = { pos: pos.clone() }; party.reset(ghost.pos, H0, { behind: 1.5 });
  const girlFrom = V(), world = v => out0.lm.localToWorld(v);
  if (out0) { world(stood.cam); world(stood.look); girlFrom.copy(world(stood.girl)); girl.group.visible = true; girl.pos.copy(girlFrom); girl.heading = stood.heading + out0.h; for (const [m, at, h] of stood.friends) { m.pos.copy(world(at)); m.heading = h + out0.h; } }
  else girl.group.visible = false;
  let s = 0, v = 0, off = 0, want = 0, slide = 0, got = 0, inRow = 0, rowT = 0, fov = 0, prev = 0, tl = -1, inside = !out0, spun = !out0;
  engine.setLeader(ghost, { lead: 1.5, maxSpeed: 40 }, () => v < .3); engine.setInput(false); ui.setActions([]);
  function getIn() { // she (and Ludvig, for the T. rex) is on board
    inside = true; girl.group.visible = false; vehicle.setRider(true); sfx.carDoor(); vehicle.hop();
    if (ludvig) { ludvig.group.visible = false; party.set(party.members.filter(m => m !== ludvig)); vehicle.setCarry(true); }
  }
  if (inside) getIn();

  // ---- Her controls ----
  const H = driveHud(), listen = [], on = (o, n, f) => { o.addEventListener(n, f); listen.push([o, n, f]); }, canvas = engine.renderer.domElement;
  let driving = false, down = null; const keys = new Set();
  const left = () => len - s, ready = () => charge >= FULL && !vehicle.powered && left() > 62;
  const jump = v0 => { if (!driving || left() < 30 || vehicle.powered) return false; if (!vehicle.leap(v0)) return false; sfx.jump(); return true; };
  // Too near the end of the road to fly: the button still answers, and the full ring waits for the next drive.
  const boost = () => { if (!driving || !ready()) { if (driving && charge >= FULL && !vehicle.powered) { sfx.boing(); vehicle.hop(); ui.hint('Snart fremme! SUPER er klar til neste tur ' + vehicle.gift, 2600); } return; } charge = 0; H.sup.classList.remove('full'); vehicle.power(clamp((left() - 38) / FAST, 1.2, 4)); sfx.power(); ui.hideHint(); SAVE.flights = (SAVE.flights || 0) + 1; persist(); if (SAVE.flights <= 3 && !has('universe')) ui.toast('🌌 ' + '🪐'.repeat(SAVE.flights) + '▫️'.repeat(3 - SAVE.flights)); };
  const steer = e => { want = clamp((e.clientX / innerWidth - .5) * 2.7, -1, 1) * HALF; };
  on(canvas, 'pointerdown', e => { e.preventDefault(); if (!driving) return; const c = engine.screen(vehicle.position.x, 1 + vehicle.air, vehicle.position.z); down = { x: e.clientX, y: e.clientY, t: performance.now(), car: Math.hypot(c.x - e.clientX, c.y - e.clientY) < Math.min(innerWidth, innerHeight) * .15 }; if (!down.car) steer(e); });
  on(canvas, 'pointermove', e => { if (!driving || !down) return; if (!down.car || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 16) { down.car = false; steer(e); } });
  for (const n of ['pointerup', 'pointercancel']) on(canvas, n, () => { if (down?.car && performance.now() - down.t < 450) jump(7.4); down = null; }); // a tap on the car itself: hop
  on(window, 'keydown', e => { if (!driving || e.repeat && e.key !== 'ArrowLeft') return; keys.add(e.key); if (e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); jump(7.4); } if (e.key === 'Enter') boost(); }); on(window, 'keyup', e => keys.delete(e.key));
  on(H.jump, 'pointerdown', e => { e.preventDefault(); jump(7.4); }); on(H.sup, 'pointerdown', e => { e.preventDefault(); boost(); }); on(H.horn, 'pointerdown', e => { e.preventDefault(); if (driving) onHorn?.(); });
  H.horn.style.display = has('horn') ? '' : 'none'; H.gift.textContent = vehicle.gift; H.sup.style.setProperty('--k', charge / FULL); H.sup.classList.toggle('full', charge >= FULL);
  const showHud = yes => { driving = yes; H.root.classList.toggle('hidden', !yes); };
  function begin() {
    showHud(true); SAVE.drives = (SAVE.drives || 0) + 1; persist();
    if (SAVE.drives <= 3) ui.hint('Dra med fingeren for å svinge! 👆', 4500);
  }

  // ---- What she meets ----
  const M = new T.Object3D(), fx = vehicle.fx, treat = ITEMS[treatOf()].emoji; for (const t of treats) t.k = -1; for (const h of heaps) h.done = false; for (const r of ramps) r.done = false;
  function meet(dt, time) {
    const lift = vehicle.air, fly = vehicle.powered; rowT -= dt; if (rowT < 0) inRow = 0;
    treats.forEach((t, i) => {
      if (t.k < 0 && Math.abs(t.s - s) < 60) {
        const ds = t.s - s, near = fly ? ds < 11 && ds > -3 : ds < 1.9 && t.s > prev - 1.2 && Math.abs(t.x - off) < 1.35 && Math.abs(t.y - .95 - lift) < 1.5;
        if (near) { t.k = 0; got++; rowT = 1.6; sfx.treat(inRow++); if (charge < FULL && ++charge >= FULL) { sfx.sparkle(); H.sup.classList.add('full'); if ((SAVE.supers || 0) < 3) { SAVE.supers = (SAVE.supers || 0) + 1; ui.hint('Trykk på SUPER! ' + vehicle.gift, 4000); } } H.sup.style.setProperty('--k', charge / FULL); H.sup.classList.remove('bump'); void H.sup.offsetWidth; H.sup.classList.add('bump'); }
      }
      let size = 1.25, x = t.px, y = t.y + Math.sin(time * 3 + t.s) * .09, z = t.pz;
      if (t.k >= 0) { // it jumps into the car
        if (t.k < 1) { t.k = Math.min(1, t.k + dt * 5.5); const c = vehicle.position; x = lerp(x, c.x, t.k); y = lerp(y, 1.2 + lift, t.k) + Math.sin(t.k * Math.PI) * .9; z = lerp(z, c.z, t.k); if (t.k >= 1) fx.emit('star', c.x, 1.5 + lift, c.z, { n: 5, spread: 2.6, v: [face.x * v * .7, 2.4, face.z * v * .7], g: 6, life: .7, size: .34, colour: '#ffe27a' }); }
        size *= 1 - t.k;
      }
      M.position.set(x, y, z); M.rotation.y = time * 2.2 + t.s; M.scale.setScalar(Math.max(.0001, size)); M.updateMatrix(); cake.setMatrixAt(i, M.matrix);
    });
    cake.instanceMatrix.needsUpdate = true;
    for (const r of ramps) if (!r.done && s > r.s - 1.4) { r.done = true; if (Math.abs(off - r.x) < 2.1 && lift < .5 && vehicle.leap(info.LEAP)) sfx.jump(); }
    for (const h of heaps) if (!h.done && s > h.s - 1.6) {
      if (s > h.s + 1) { h.done = true; continue; } if (Math.abs(off - h.x) > 1.75 || lift > 1.3) continue;
      h.done = true; h.group.visible = false; sfx.crunch(); vehicle.squash?.(.2); const a = h.at, go = [face.x * v * .8, 4.4, face.z * v * .8];
      if (winter) { fx.emit('ball', a.x, .8, a.z, { n: 20, at: .5, spread: 4, v: go, g: 11, life: 1.2, size: .36, bounce: true }); fx.emit('puff', a.x, .7, a.z, { n: 16, at: .8, spread: 2.5, v: [face.x * v * .5, 1.2, face.z * v * .5], life: .9, size: 1.2, grow: 1.4, drag: 2 }); }
      else { fx.emit('🌾', a.x, .8, a.z, { n: 14, at: .5, spread: 4, v: go, g: 10, life: 1.2, size: .5, bounce: true }); fx.emit('puff', a.x, .7, a.z, { n: 12, at: .8, spread: 2.5, v: [face.x * v * .5, 1.2, face.z * v * .5], life: .8, size: 1, grow: 1.4, drag: 2, colour: '#ecd48a' }); }
      fx.emit(treat, a.x, 1, a.z, { n: 3, spread: 2.4, v: [face.x * v, 5, face.z * v], g: 10, life: 1, size: .7 }); got++; if (charge < FULL && ++charge >= FULL) { sfx.sparkle(); H.sup.classList.add('full'); } H.sup.style.setProperty('--k', charge / FULL);
    }
  }

  return new Promise(resolve => {
    let then = 0, clock = 0; // real time, so the drive takes as long on a slow machine as on a fast one
    let parked = -1, out = false; const camPos = V(), camFrom = V(), look = V(), lookFrom = V(), lookNow = V(), door = V(), chase = V(), ahead = V(), Q = {};
    // The shadows are centred on the car as it drives, and move over to where Sofia will stand as the camera glides to the place: so at the
    // change to the place itself (centred on her there) they are the same.
    const sunAt = V().copy(out0 ? girlFrom : pos), sunFrom = V();
    const tall = cam.aspect < 1 ? 1.3 : 1, baseFov = () => innerWidth < innerHeight ? 50 : 40;
    // Where the camera wants to be behind the car: a little to the left, and higher as the car flies.
    // (A little further back with many friends along: they run on both sides of the car.)
    const many = Math.min(9, party.members.length), behind = (o, dist = 10.5 + many * .3) => { const h = vehicle.air + many * .22; road.at(s, Q); const mid = off * .45; o.set(pos.x + (off - mid) * P.tz - P.tx * dist * tall + P.tz * 1.2, 5.6 * tall + h * .55, pos.z - (off - mid) * P.tx - P.tz * dist * tall - P.tx * 1.2); return o; };
    const see = o => { road.at(Math.min(len, s + 8), Q); return o.set(Q.x, 1.1 + vehicle.air * .5, Q.z); };
    engine.setCamera((camera, dt, time) => {
      const now = performance.now(), real = then ? Math.min(.25, (now - then) / 1000) : 0; then = now; clock += real;
      if (parked < 0) {
        // Off we go: she runs to the car and hops in, it leaps and spins round to face the road, and the camera swings in behind it.
        tl = clock; const t0 = out0 ? 1.45 : .2;
        if (!inside) { const k = smooth(clamp(tl / .5)); door.set(pos.x, 0, pos.z).lerp(girlFrom, .45); girl.pos.lerpVectors(girlFrom, door, k); girl.speed = 2.4; girl.heading = turnToward(girl.heading, Math.atan2(-(pos.x - girl.pos.x), -(pos.z - girl.pos.z)), Math.min(1, dt * 12)); if (tl > .55) getIn(); }
        if (inside && !spun && tl > .8) { spun = true; vehicle.leap(6.6); sfx.jump(); }
        if (tl > t0) {
          if (!driving && left() > 34) begin();
          const fly = vehicle.powered, top = fly ? FAST : CRUISE, brake = Math.sqrt(2 * 5.2 * Math.max(0, left())) + .25;
          v = Math.min(brake, v + (top - v) * (1 - Math.exp(-real * (v < top ? 1.9 : 2.6))) + real * 3); prev = s; s = Math.min(len, s + v * real);
          if (keys.has('ArrowLeft') || keys.has('a')) want = Math.max(-HALF, want - real * 7); if (keys.has('ArrowRight') || keys.has('d')) want = Math.min(HALF, want + real * 7);
          if (left() < 30) want = 0; if (left() < 26 && driving) showHud(false);
        }
        const o0 = off, ease = 1 - Math.exp(-real * 5.5); slide += ((want - off) * 5 - slide) * ease; off += clamp(slide, -7, 7) * real; if (left() < 6) off *= Math.exp(-real * 9);
        road.at(s, P); pos.set(P.x - P.tz * off, 0, P.z + P.tx * off);
        // It faces the way it goes, so it points a little to the side as it changes lanes.
        const sideways = v > 1 && real ? clamp((off - o0) / real / Math.max(6, v), -.5, .5) : 0; face.set(P.tx - P.tz * sideways, 0, P.tz + P.tx * sideways).normalize();
        if (out0 && tl < 1.7) { const a = (1 - smooth(clamp((tl - .82) / .72))) * Math.PI, c = Math.cos(a), n = Math.sin(a), x = face.x, z = face.z; face.set(x * c + z * n, 0, z * c - x * n); }
        vehicle.update(dt, time, pos, face, v); ghost.pos.copy(pos); meet(real, time);
        engine.setSunYaw(yaw0 + Math.round(turnYaw * smooth(clamp((s - 12) / (len - 40))) * 95) / 95);
        behind(chase); see(ahead); const swing = out0 ? smooth(clamp((tl - .75) / 1.75)) : 1;
        if (swing < 1) { // round the car from where the place's camera stood, on a circle
          const a0 = Math.atan2(stood.cam.x - pos.x, stood.cam.z - pos.z), a1 = Math.atan2(chase.x - pos.x, chase.z - pos.z), da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)), a = a0 + da * swing, r = lerp(Math.hypot(stood.cam.x - pos.x, stood.cam.z - pos.z), Math.hypot(chase.x - pos.x, chase.z - pos.z), swing);
          camPos.set(pos.x + Math.sin(a) * r, lerp(stood.cam.y, chase.y, swing), pos.z + Math.cos(a) * r); look.lerpVectors(stood.look, ahead, swing); sunAt.lerpVectors(girlFrom, pos, swing);
          if (!swing) { camPos.copy(stood.cam); look.copy(stood.look); }
        } else { if (!camPos.lengthSq()) { camPos.copy(chase); look.copy(ahead); } camPos.lerp(chase, 1 - Math.exp(-real * 5)); look.lerp(ahead, 1 - Math.exp(-real * 8)); sunAt.copy(pos); }
        camera.position.copy(camPos); camera.lookAt(look);
        fov += ((vehicle.powered ? 9 : 0) - fov) * (1 - Math.exp(-real * 3)); const f = baseFov() + (left() < 12 ? fov * left() / 12 : fov); if (Math.abs(camera.fov - f) > .02) { camera.fov = f; camera.updateProjectionMatrix(); }
        if (left() < .06 && vehicle.air < .05) { // there: the car is parked and its name pops up; the camera glides to the place's own view
          s = len; v = 0; parked = 0; clock = 0; camera.fov = baseFov(); camera.updateProjectionMatrix(); camFrom.copy(camera.position); lookFrom.copy(look); sunFrom.copy(sunAt); engine.setSunYaw(info.yaw);
          for (const [o, n, f] of listen) o.removeEventListener(n, f); showHud(false);
          ui.arrive?.(`${place.emoji} ${place.name}`); sfx.arrive();
        }
      } else {
        parked = clock; road.at(len, P); pos.set(P.x, 0, P.z); face.set(P.tx, 0, P.tz); vehicle.update(dt, time, pos, face, 0); ghost.pos.copy(pos);
        const e = smooth(smooth(clamp(parked / 1.9)));
        camera.position.lerpVectors(camFrom, arrive.at, e); lookNow.lerpVectors(lookFrom, arrive.look, e); camera.lookAt(lookNow);
        sunAt.lerpVectors(sunFrom, arrive.spot, e);
        // Sofia gets out by the car's door and steps over to where she will stand at the place, turning to face the camera.
        if (parked >= 1 && !out) {
          out = true; vehicle.setRider(false); door.copy(pos).lerp(arrive.spot, .45);
          if (ludvig) { const g = vehicle.gripPoint(V()); vehicle.setCarry(false); ludvig.pos.set(g.x, 0, g.z); ludvig.group.visible = true; ludvig.act('hop', .6); party.set([...party.members, ludvig]); } girl.pos.copy(door); girl.heading = Math.atan2(-(arrive.spot.x - door.x), -(arrive.spot.z - door.z));
          girl.group.visible = true; girl.act('hop', .5); sfx.carDoor();
        }
        if (out) {
          const k = smooth(clamp((parked - 1.15) / .6)); girl.pos.lerpVectors(door, arrive.spot, k); girl.speed = k > 0 && k < 1 ? 2.2 : 0;
          if (k >= 1) girl.heading = turnToward(girl.heading, arrive.heading, Math.min(1, dt * 7));
        }
        if (parked >= 2.35) { girl.action = null; girl.speed = 0; girl.pos.copy(arrive.spot); girl.heading = arrive.heading; engine.setCamera(null); engine.setLeader(null); resolve(got); }
      }
    }, sunAt);
  });
}
