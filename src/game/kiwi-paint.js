// The KIWI paint's signs (22 December 2026): every ride wears the shop's logo on both its sides, where nothing stands in front of it. Most have it in
// their own model (skins.kiwi: the doors of the car, the flank of the pig); here are those that need more than a plate on a flat side. The duck
// has it on its wings, the spider behind its last legs and the rubber duck on its wings, laid over the curve by feeling for it with rays; the
// tractor has a sign on its roof, for the loader's arms cover its bonnet; and the car made of ducklings flies a KIWI flag as well.
//
// All of it hangs in the ride's own body, so it leans, bounces and flaps along, and only shows with the KIWI paint (vehicle.js: dress).

const PLATE = '#1f2424', LIME = '#8dc63f';
// Where the logos lie on each side, in metres round the ride as it is built: the middle of the sign (how high, how far back), its size, and how far off the surface.
const SIGNS = { duck: { y: 1.46, z: .08, w: 1.12, h: .36, lift: .07 }, spider: { y: 1.55, z: 1.5, w: 1.2, h: .38, lift: .125 }, badeand: { y: 1.14, z: .42, w: 1.1, h: .35, lift: .03 } };
// The flag: where its pole stands, how long the cloth is and how high the pole.
const FLAGS = { andebil: { at: [0, .8, 1.2], w: 1.4, pole: 2.05 } };

// Lay the logo on side s (-1, 1) of a ride: a sheet of points, each let go straight at the ride until it meets it.
function lay(T, solid, logo, s, { y, z, w, h, lift }) {
  const g = new T.PlaneGeometry(w, h, 18, 6), P = g.attributes.position, ray = new T.Raycaster(), dir = new T.Vector3(-s, 0, 0), from = [], hits = [], score = new Map();
  for (let i = 0; i < P.count; i++) {
    const o = new T.Vector3(s * 5, y + P.getY(i), z - s * P.getX(i)); ray.set(o, dir); const hit = ray.intersectObjects(solid, false), seen = new Set(); from.push(o); hits.push(hit);
    hit.forEach((k, j) => { if (!seen.has(k.object)) { seen.add(k.object); score.set(k.object, (score.get(k.object) || 0) + (j ? 1 : 2)); } });
  }
  const on = [...score].sort((a, b) => b[1] - a[1])[0][0], far = hits.map(q => q.find(k => k.object === on)?.distance ?? null), known = far.filter(d => d != null), mean = known.reduce((a, b) => a + b, 0) / known.length, back = on.parent.matrixWorld.clone().invert(); // on: the shape it mostly lies on
  for (let i = 0; i < P.count; i++) { const p = from[i].addScaledVector(dir, (far[i] ?? mean) - lift).applyMatrix4(back); P.setXYZ(i, p.x, p.y, p.z); }
  g.computeVertexNormals(); g.computeBoundingSphere(); const m = new T.Mesh(g, logo); m.name = 'KIWI-skilt'; on.parent.add(m); return m;
}

let flagMat = null;
function flagCloth(T) {
  if (flagMat) return flagMat; const c = document.createElement('canvas'); c.width = 384; c.height = 256; const q = c.getContext('2d'); q.fillStyle = LIME; q.fillRect(0, 0, 384, 256); q.fillStyle = PLATE; q.fillRect(12, 12, 360, 232);
  q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = LIME; q.font = '900 132px Arial'; q.fillText('KIWI', 192, 104, 336); q.fillStyle = '#ffffff'; q.font = 'bold 50px Arial'; q.fillText('mini pris', 192, 196, 300);
  const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; flagMat = new T.MeshBasicMaterial({ map: tx, vertexColors: true }); flagMat.name = 'KIWI'; return flagMat;
}
// A flag on a pole. It flies backwards, and reads the right way from both sides (the cloth has two faces, each with its own print).
// update(dt, time, run 0..1, wild 0..1): it hangs and sways when it stands, and flutters at speed.
function createFlag(T, { w, pole }) {
  const group = new T.Group(), h = w * 2 / 3, NX = 14, NY = 4, n = (NX + 1) * (NY + 1), pos = new Float32Array(n * 6), col = new Float32Array(n * 6).fill(1), uv = [], idx = []; group.name = 'KIWI-flagg';
  const wood = new T.MeshStandardMaterial({ color: '#f6f5f0', roughness: .4 }), gold = new T.MeshStandardMaterial({ color: '#f0c040', roughness: .25, metalness: .8 });
  const put = (g, m, y) => { const o = new T.Mesh(g, m); o.position.y = y; o.castShadow = true; group.add(o); }; put(new T.CylinderGeometry(.022, .03, pole, 10), wood, pole / 2); put(new T.SphereGeometry(.055, 14, 10), gold, pole + .03);
  for (const face of [0, 1]) for (let i = 0; i <= NX; i++) for (let j = 0; j <= NY; j++) uv.push(face ? 1 - i / NX : i / NX, 1 - j / NY);
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const a = i * (NY + 1) + j, b = a + NY + 1; idx.push(a, a + 1, b, b, a + 1, b + 1, n + a, n + b, n + a + 1, n + b, n + b + 1, n + a + 1); }
  const g = new T.BufferGeometry(), P = new T.BufferAttribute(pos, 3), C = new T.BufferAttribute(col, 3); g.setAttribute('position', P); g.setAttribute('color', C); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); P.setUsage(T.DynamicDrawUsage); C.setUsage(T.DynamicDrawUsage);
  const cloth = new T.Mesh(g, flagCloth(T)); cloth.position.y = pole - h - .02; cloth.castShadow = true; cloth.frustumCulled = false; group.add(cloth); let phase = 0, blow = 0; cloth.rotation.y = Math.PI / 2;
  const api = {
    group, cloth,
    update(dt, time = 0, run = 0, wild = 0) {
      blow += (run - blow) * (1 - Math.exp(-dt * 3)); phase += dt * (2.6 + blow * 7 + wild * 6); cloth.rotation.y = Math.PI / 2 + Math.sin(time * .9) * .16 * (1 - blow); const amp = .05 + .03 * blow + .05 * wild;
      for (let i = 0; i <= NX; i++) {
        const u = i / NX, k = u * 7.2 - phase, z = Math.sin(k) * amp * w * Math.sqrt(u), sag = u * u * h * .16 * (1 - blow), shade = Math.min(1, .9 + Math.cos(k) * .16 * Math.sqrt(u));
        for (let j = 0; j <= NY; j++) { const a = i * (NY + 1) + j; for (const b of [a, a + n]) { pos[b * 3] = -u * w * (.985 - amp * .3); pos[b * 3 + 1] = h * (1 - j / NY) - sag + Math.sin(k * .7 + j * .3) * .012 * u; pos[b * 3 + 2] = z; const s = b < n ? shade : Math.min(1, 1.8 - shade); col[b * 3] = col[b * 3 + 1] = col[b * 3 + 2] = s; } }
      }
      P.needsUpdate = C.needsUpdate = true;
    },
  };
  api.update(0); return api;
}

// The sign on the tractor's roof: a box with the logo on all four sides.
function roofSign(T, body, logo) {
  const box = new T.Mesh(new T.BoxGeometry(1, .38, 1.06), new T.MeshStandardMaterial({ color: LIME, roughness: .45 })), all = [box]; box.position.set(-.07, 3.13, .46); box.castShadow = true; body.add(box);
  for (let i = 0; i < 4; i++) { const m = new T.Mesh(new T.PlaneGeometry(.92, .29), logo), a = i * Math.PI / 2, d = i % 2 ? .508 : .538; m.position.set(box.position.x + Math.sin(a) * d, box.position.y, box.position.z + Math.cos(a) * d); m.rotation.y = a; body.add(m); all.push(m); }
  return all;
}

// What the KIWI paint puts on a ride besides its own logos: { list: to be shown and hidden, flag }. group stands by itself, as it was built.
export function kiwiPaint(T, name, group, logo) {
  const list = []; let flag = null; group.updateMatrixWorld(true);
  if (SIGNS[name]) { const solid = []; group.traverseVisible(o => { if (o.isMesh && !o.isInstancedMesh && !o.material.transparent) solid.push(o); }); for (const s of [-1, 1]) list.push(lay(T, solid, logo, s, SIGNS[name])); }
  if (name === 'tractor') list.push(...roofSign(T, group.children[0], logo));
  if (FLAGS[name]) { flag = createFlag(T, FLAGS[name]); flag.group.position.set(...FLAGS[name].at); group.add(flag.group); list.push(flag.group); }
  return { list, flag };
}
