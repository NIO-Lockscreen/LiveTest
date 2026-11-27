// The town's building blocks, made from simple shapes in the soft, low-poly style of a toy town: ground, paths, houses, trees, flowers,
// fences, lamps, signs, water. Windows and lamps glow at night (setNight). Every place in the game is put together from these.
import { seeded, clamp } from './util.js';

export function createKit(T) {
  const mats = new Map(), glowMats = [], lampSprites = [], shared = new Set();
  const mat = (color, { rough = .9, metal = 0, flat = false, emissive = null, opacity = 1 } = {}) => {
    const key = [color, rough, metal, flat, emissive, opacity].join('|');
    if (!mats.has(key)) {
      const m = new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, flatShading: flat, transparent: opacity < 1, opacity });
      if (emissive) { m.emissive = new T.Color(emissive); m.emissiveIntensity = 0; glowMats.push(m); }
      mats.set(key, m); shared.add(m);
    }
    return mats.get(key);
  };
  const G = { box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(1, 1, 1, 14), cyl6: new T.CylinderGeometry(1, 1, 1, 7), sph: new T.SphereGeometry(1, 16, 12),
    ico: new T.IcosahedronGeometry(1, 1), cone: new T.ConeGeometry(1, 1, 10), cone6: new T.ConeGeometry(1, 1, 7), disc: new T.CircleGeometry(1, 28), torus: new T.TorusGeometry(1, .08, 8, 24) };
  // A gable roof: a triangular prism one unit wide, high and deep (ridge along z).
  const prism = (() => { const s = new T.Shape(); s.moveTo(-.5, 0); s.lineTo(.5, 0); s.lineTo(0, 1); s.lineTo(-.5, 0); const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -.5); return g; })();
  function mesh(geo, material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, parent = null, shadow = true) {
    const o = new T.Mesh(geo, typeof material === 'string' ? mat(material) : material);
    o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = shadow; o.receiveShadow = true;
    if (parent) parent.add(o); return o;
  }
  const box = (w, h, d, m, x, y, z, p) => mesh(G.box, m, x, y + h / 2, z, w, h, d, p);
  const cyl = (r, h, m, x, y, z, p, geo = G.cyl) => mesh(geo, m, x, y + h / 2, z, r, h, r, p);
  const ball = (r, m, x, y, z, p) => mesh(G.sph, m, x, y, z, r, r, r, p);

  // Text on a canvas, for signs and labels. Capital letters, big and clear: they are reading practice too.
  function textTexture(text, { w = 512, h = 160, bg = '#fff8e8', fg = '#5b4332', font = 900, size = 96, border = null, radius = 30 } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d');
    if (bg) { q.fillStyle = bg; q.beginPath(); q.roundRect ? q.roundRect(4, 4, w - 8, h - 8, radius) : q.rect(4, 4, w - 8, h - 8); q.fill(); }
    if (border) { q.strokeStyle = border; q.lineWidth = 10; q.stroke(); }
    q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle';
    let s = size; q.font = `${font} ${s}px ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", sans-serif`;
    while (q.measureText(text).width > w - 40 && s > 20) { s -= 4; q.font = `${font} ${s}px ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", sans-serif`; }
    q.fillText(text, w / 2, h / 2 + s * .04);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function sign(text, x, z, { rot = 0, w = 2.6, h = .8, post = 1.3, bg = '#fff8e8', fg = '#5b4332', wood = '#8a5a3b', parent } = {}) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g);
    cyl(.07, post + h, wood, -w / 2 + .15, 0, 0, g); cyl(.07, post + h, wood, w / 2 - .15, 0, 0, g);
    box(w + .1, h + .1, .08, wood, 0, post, -.02, g);
    const face = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: textTexture(text, { bg, fg, w: 512, h: Math.round(512 * h / w) }), roughness: .8 }));
    face.position.set(0, post + h / 2 + .05, .03); g.add(face);
    const back = face.clone(); back.rotation.y = Math.PI; back.position.z = -.07; g.add(back);
    return g;
  }

  // Ground: a big soft-coloured plane with gentle colour patches (vertex colours), so it never looks flat.
  function ground(parent, { w = 120, d = 120, color = '#8cc66b', color2 = '#a3d47a', seed = 1, y = 0 } = {}) {
    const geo = new T.PlaneGeometry(w, d, 60, 60); geo.rotateX(-Math.PI / 2);
    const r = seeded(seed), cA = new T.Color(color), cB = new T.Color(color2), c = new T.Color(), cols = [];
    const p = geo.attributes.position;
    const blobs = Array.from({ length: 24 }, () => [(r() - .5) * w, (r() - .5) * d, 4 + r() * 9]);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i); let k = 0;
      for (const [bx, bz, br] of blobs) k = Math.max(k, 1 - Math.hypot(x - bx, z - bz) / br);
      c.copy(cA).lerp(cB, clamp(k * 1.2)); cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    const m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.position.y = y; m.receiveShadow = true; parent.add(m); return m;
  }
  // A flat path or road, through points [[x,z],...], width w.
  function path(parent, points, { w = 2, color = '#e6cf9f', y = .02, edge = null } = {}) {
    const g = new T.Group(); parent.add(g);
    const m = mat(color, { rough: 1 });
    for (let i = 0; i < points.length; i++) {
      const [x, z] = points[i];
      const d = mesh(G.disc, m, x, y, z, w / 2, w / 2, 1, g, false); d.rotation.x = -Math.PI / 2;
      if (i + 1 < points.length) {
        const [x2, z2] = points[i + 1], len = Math.hypot(x2 - x, z2 - z);
        const s = mesh(new T.PlaneGeometry(1, 1), m, (x + x2) / 2, y + .001, (z + z2) / 2, w, len, 1, g, false);
        s.rotation.x = -Math.PI / 2; s.rotation.z = Math.atan2(x2 - x, z2 - z);
      }
    }
    return g;
  }
  function water(parent, x, z, rx, rz, { color = '#4fb0e0' } = {}) {
    const m = new T.MeshStandardMaterial({ color, roughness: .12, metalness: .15, transparent: true, opacity: .9 });
    const w = mesh(G.disc, m, x, .05, z, rx, rz, 1, parent, false); w.rotation.x = -Math.PI / 2; w.receiveShadow = true;
    const shore = mesh(G.disc, mat('#e9d6a8', { rough: 1 }), x, .03, z, rx + 1.2, rz + 1.2, 1, parent, false); shore.rotation.x = -Math.PI / 2;
    return w;
  }

  // A house: walls, a gable roof, white trims, a door and windows that light up at night. Returns its group and where its door is (local).
  function house(parent, { x = 0, z = 0, rot = 0, w = 7, d = 5.5, h = 3.2, wall = '#6b4a35', roof = '#3b3f44', trim = '#fbf7ee', door = '#2f3a3f', roofH = 2.2, windows = 2, chimney = true, boards = true } = {}) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g);
    box(w, h, d, wall, 0, 0, 0, g);
    if (boards) for (let i = -w / 2 + .35; i < w / 2; i += .45) box(.05, h - .1, .04, mat(wall, { rough: .85 }), i, .05, d / 2 + .01, g);
    const r = mesh(prism, roof, 0, h, 0, w + .7, roofH, d + .7, g); r.rotation.y = Math.PI / 2; r.scale.set(d + .8, roofH, w + .6);
    box(w + .1, .18, d + .1, trim, 0, h - .18, 0, g);
    for (const s of [-1, 1]) box(.14, h, .14, trim, s * (w / 2), 0, d / 2, g);
    // door, with a step and a little lamp over it
    box(1.1, 2.05, .12, door, 0, 0, d / 2 + .02, g); box(1.3, .12, .15, trim, 0, 2.05, d / 2 + .03, g);
    ball(.05, '#d9b45a', .38, 1.05, d / 2 + .1, g);
    box(1.8, .16, .9, '#b9a58a', 0, 0, d / 2 + .45, g);
    const light = ball(.13, mat('#fff4cc', { emissive: '#ffd27a' }), 0, 2.35, d / 2 + .2, g);
    const glass = mat('#9ccbe6', { rough: .2, emissive: '#ffcf7a' });
    const xs = windows === 1 ? [w * .3] : windows === 2 ? [-w * .3, w * .3] : [-w * .34, -w * .15, w * .15, w * .34];
    for (const wx of xs) { box(1.15, 1.05, .1, trim, wx, 1.05, d / 2 + .02, g); box(.95, .85, .12, glass, wx, 1.15, d / 2 + .03, g); box(.06, .85, .14, trim, wx, 1.15, d / 2 + .04, g); }
    for (const s of [-1, 1]) { box(.1, 1.05, 1.15, trim, s * (w / 2 + .02), 1.05, 0, g); box(.12, .85, .95, glass, s * (w / 2 + .03), 1.15, 0, g); }
    if (chimney) box(.6, 1.6, .6, '#8a5f4a', w * .25, h + roofH * .35, -d * .15, g);
    return { group: g, door: new T.Vector3(0, 0, d / 2 + 1.2).applyAxisAngle(new T.Vector3(0, 1, 0), rot).add(new T.Vector3(x, 0, z)), light };
  }
  // A shop or public building: a flat roof, big glass front and a sign with its name.
  function building(parent, { x = 0, z = 0, rot = 0, w = 12, d = 8, h = 4.2, wall = '#f3efe6', roof = '#5a6066', accent = '#63a83a', name = '', fg = '#ffffff', glassW = .6 } = {}) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g);
    box(w, h, d, wall, 0, 0, 0, g); box(w + .5, .35, d + .5, roof, 0, h, 0, g);
    box(w + .3, .5, .3, accent, 0, h - .5, d / 2 + .05, g);
    const glass = mat('#a9d6ea', { rough: .3, emissive: '#ffe3a8' });
    box(w * glassW, h * .5, .1, glass, 0, .1, d / 2 + .03, g);
    box(1.6, 2.2, .12, mat('#bfe3f2', { rough: .1, emissive: '#ffe3a8' }), 0, 0, d / 2 + .05, g);
    if (name) { const sw = Math.min(w * .8, name.length * .75 + 1.6), s = new T.Mesh(new T.PlaneGeometry(sw, sw * 150 / 512), new T.MeshStandardMaterial({ map: textTexture(name, { bg: accent, fg, w: 512, h: 150, radius: 24 }), roughness: .7 }));
      s.position.set(0, h - .2, d / 2 + .25); g.add(s); }
    return { group: g, door: new T.Vector3(0, 0, d / 2 + 1.4).applyAxisAngle(new T.Vector3(0, 1, 0), rot).add(new T.Vector3(x, 0, z)) };
  }

  // Trees: round leafy ones, birches and spruces (Byåsen has all three). Low-poly, flat-shaded leaves.
  const leafCols = ['#5aa34a', '#6db552', '#4e9a46', '#7cc35a'];
  function tree(parent, x, z, { kind = 'round', s = 1, seed = x * 13.1 + z * 7.7 } = {}) {
    const r = seeded(Math.abs(Math.floor(seed * 1000)) + 1), g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = r() * 6; parent.add(g);
    if (kind === 'spruce') {
      cyl(.18 * s, 1 * s, '#6b4a33', 0, 0, 0, g, G.cyl6);
      for (let i = 0; i < 3; i++) mesh(G.cone6, mat('#3f7d4a', { flat: true }), 0, (1.4 + i * 1.05) * s, 0, (1.7 - i * .45) * s, 1.8 * s, (1.7 - i * .45) * s, g);
    } else {
      cyl(.2 * s, 1.6 * s, kind === 'birch' ? '#f2efe8' : '#7a5236', 0, 0, 0, g, G.cyl6);
      if (kind === 'birch') for (let i = 0; i < 3; i++) box(.22 * s, .05 * s, .22 * s, '#333', 0, (.4 + i * .45) * s, 0, g);
      const n = 3 + Math.floor(r() * 2);
      for (let i = 0; i < n; i++) mesh(G.ico, mat(kind === 'birch' ? '#8fc75a' : leafCols[Math.floor(r() * leafCols.length)], { flat: true }),
        (r() - .5) * 1.1 * s, (2.1 + r() * .9) * s, (r() - .5) * 1.1 * s, (1 + r() * .5) * s, (.95 + r() * .4) * s, (1 + r() * .5) * s, g);
      if (kind === 'apple') for (let i = 0; i < 6; i++) ball(.12 * s, '#e03b3b', (r() - .5) * 2 * s, (1.9 + r() * 1.2) * s, (r() - .5) * 2 * s, g);
    }
    return g;
  }
  function bush(parent, x, z, s = 1, color = '#5fae4c') { const g = new T.Group(); g.position.set(x, 0, z); parent.add(g); for (let i = 0; i < 3; i++) mesh(G.ico, mat(color, { flat: true }), (i - 1) * .45 * s, .45 * s, (i % 2) * .2 * s, .6 * s, .55 * s, .6 * s, g); return g; }
  const flowerCols = ['#ff7aa8', '#ffd34d', '#ffffff', '#b98cf0', '#ff8a5c', '#7fc7ff'];
  function flowers(parent, x, z, n = 8, spread = 1.4, seed = 1) {
    const r = seeded(seed + Math.floor(x * 31 + z * 17)), g = new T.Group(); parent.add(g);
    for (let i = 0; i < n; i++) {
      const fx = x + (r() - .5) * spread * 2, fz = z + (r() - .5) * spread * 2;
      cyl(.02, .32, '#4c8a3a', fx, 0, fz, g); const c = flowerCols[Math.floor(r() * flowerCols.length)];
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; ball(.07, c, fx + Math.cos(a) * .08, .36, fz + Math.sin(a) * .08, g); }
      ball(.05, '#ffcc33', fx, .38, fz, g);
    }
    return g;
  }
  function fence(parent, points, { color = '#fbf7ee', h = .9 } = {}) {
    const g = new T.Group(); parent.add(g);
    for (let i = 0; i + 1 < points.length; i++) {
      const [x1, z1] = points[i], [x2, z2] = points[i + 1], len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / .9));
      for (let k = 0; k <= n; k++) { const f = k / n; box(.1, h, .1, color, x1 + (x2 - x1) * f, 0, z1 + (z2 - z1) * f, g); }
      for (const y of [h * .45, h * .85]) { const r = box(len, .07, .05, color, (x1 + x2) / 2, y, (z1 + z2) / 2, g); r.rotation.y = -Math.atan2(z2 - z1, x2 - x1); }
    }
    return g;
  }
  function lampPost(parent, x, z) {
    const g = new T.Group(); g.position.set(x, 0, z); parent.add(g);
    cyl(.07, 3.2, '#4a5257', 0, 0, 0, g); box(.5, .1, .5, '#4a5257', 0, 3.2, 0, g);
    ball(.2, mat('#fff6d6', { emissive: '#ffd27a' }), 0, 3.05, 0, g);
    const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: '#ffcf7a', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }));
    sp.position.set(0, 3.05, 0); sp.scale.set(2.6, 2.6, 1); g.add(sp); lampSprites.push(sp);
    return g;
  }
  let glow = null;
  function glowTex() { if (glow) return glow; const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'); const gr = q.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); glow = new T.CanvasTexture(c); return glow; }
  function rock(parent, x, z, s = 1) { const m = mesh(G.ico, mat('#a3a09a', { flat: true }), x, .25 * s, z, .7 * s, .45 * s, .55 * s, parent); m.rotation.y = x; return m; }
  function bench(parent, x, z, rot = 0) { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g); box(1.8, .08, .5, '#a0683f', 0, .45, 0, g); box(1.8, .5, .08, '#a0683f', 0, .55, -.25, g); for (const s of [-.8, .8]) box(.08, .45, .45, '#4a5257', s, 0, 0, g); return g; }
  function mailbox(parent, x, z, rot = 0) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g);
    cyl(.06, 1, '#5a4636', 0, 0, 0, g); box(.5, .42, .7, '#d9432f', 0, 1, 0, g); cyl(.25, .7, '#d9432f', 0, 1.42, 0, g).rotation.x = Math.PI / 2;
    const flag = new T.Group(); flag.position.set(.27, 1.15, .1); g.add(flag); box(.04, .5, .06, '#ffd34d', 0, 0, 0, flag); box(.04, .18, .26, '#ffd34d', 0, .35, .12, flag);
    return { group: g, flag };
  }
  // Forget the lamps of a place that has been taken away (every drive builds a road with lamps).
  function forget(group) { const inside = o => { for (; o; o = o.parent) if (o === group) return true; return false; }; for (let i = lampSprites.length - 1; i >= 0; i--) if (inside(lampSprites[i])) lampSprites.splice(i, 1); }
  function setNight(n) {
    for (const m of glowMats) m.emissiveIntensity = clamp((n - .15) * 1.6) * 1.4;
    for (const s of lampSprites) s.material.opacity = clamp((n - .2) * 1.5) * .8;
  }
  return { T, shared, forget, mat, G, mesh, box, cyl, ball, prism, textTexture, sign, ground, path, water, house, building, tree, bush, flowers, fence, lampPost, rock, bench, mailbox, setNight, glowTex };
}
