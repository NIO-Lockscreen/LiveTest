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
  const G = { box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(1, 1, 1, 14), cyl6: new T.CylinderGeometry(1, 1, 1, 7), sph: new T.SphereGeometry(1, 16, 12), sphLo: new T.SphereGeometry(1, 8, 6),
    ico: new T.IcosahedronGeometry(1, 1), cone: new T.ConeGeometry(1, 1, 10), cone6: new T.ConeGeometry(1, 1, 7), disc: new T.CircleGeometry(1, 28), torus: new T.TorusGeometry(1, .08, 8, 24) };
  // A gable roof: a triangular prism one unit wide, high and deep (ridge along z).
  const prism = (() => { const s = new T.Shape(); s.moveTo(-.5, 0); s.lineTo(.5, 0); s.lineTo(0, 1); s.lineTo(-.5, 0); const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -.5); return g; })();
  function mesh(geo, material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, parent = null, shadow = true) {
    if (geo === G.sph && Math.max(sx, sy, sz) < .1) geo = G.sphLo; // a petal or an eye needs no more corners than this
    const o = new T.Mesh(geo, typeof material === 'string' ? mat(material) : material);
    o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = shadow; o.receiveShadow = true;
    if (parent) parent.add(o); return o;
  }
  // Inside, the edges of a box are rounded off a little (soft), so furniture catches the light along them instead of ending in a hard line. It costs
  // no more corners than a plain box: each flat side gives its own direction to its corners, and the light runs smoothly over the edge between two.
  let soft = false; const softBoxes = new Map();
  function softBox(w, h, d) {
    const r = Math.min(.05, Math.min(w, h, d) * .3), b = [w, h, d].map(k => Math.round(r / k * 500) / 500), key = b.join('|'); if (softBoxes.has(key)) return softBoxes.get(key);
    const pos = [], nor = [], idx = [], V = (a, s) => a * 8 + (s[0] > 0 ? 4 : 0) + (s[1] > 0 ? 2 : 0) + (s[2] > 0 ? 1 : 0), S = [-1, 1];
    for (let a = 0; a < 3; a++) for (const x of S) for (const y of S) for (const z of S) { [x, y, z].forEach((s, i) => { pos.push(s * (i === a ? .5 : .5 - b[i])); nor.push(i === a ? s : 0); }); }
    const tri = (i, j, k) => { const p = [i, j, k].map(n => pos.slice(n * 3, n * 3 + 3)), u = p[1].map((v, n) => v - p[0][n]), v = p[2].map((q, n) => q - p[0][n]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; idx.push(...(n[0] * p[0][0] + n[1] * p[0][1] + n[2] * p[0][2] > 0 ? [i, j, k] : [i, k, j])); };
    const quad = (i, j, k, l) => { tri(i, j, k); tri(i, k, l); }, at = (a, sa, u, su, v, sv) => { const s = [0, 0, 0]; s[a] = sa; s[u] = su; s[v] = sv; return s; };
    for (let a = 0; a < 3; a++) {
      const u = (a + 1) % 3, v = (a + 2) % 3; for (const s of S) quad(V(a, at(a, s, u, -1, v, -1)), V(a, at(a, s, u, 1, v, -1)), V(a, at(a, s, u, 1, v, 1)), V(a, at(a, s, u, -1, v, 1)));
      for (const su of S) for (const sv of S) quad(V(u, at(a, -1, u, su, v, sv)), V(u, at(a, 1, u, su, v, sv)), V(v, at(a, 1, u, su, v, sv)), V(v, at(a, -1, u, su, v, sv)));
    }
    for (const x of S) for (const y of S) for (const z of S) tri(V(0, [x, y, z]), V(1, [x, y, z]), V(2, [x, y, z]));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Array(48).fill(0), 2)); g.setIndex(idx); softBoxes.set(key, g); return g;
  }
  const box = (w, h, d, m, x, y, z, p) => mesh(soft && Math.min(w, h, d) >= .05 && Math.max(w, h, d) < 3.6 && !m.map ? softBox(w, h, d) : G.box, m, x, y + h / 2, z, w, h, d, p);
  let cylHi = null; const cyl = (r, h, m, x, y, z, p, geo = G.cyl) => mesh(soft && r > .3 && geo === G.cyl ? cylHi ||= new T.CylinderGeometry(1, 1, 1, 44) : geo, m, x, y + h / 2, z, r, h, r, p);
  const ball = (r, m, x, y, z, p) => mesh(G.sph, m, x, y, z, r, r, r, p);

  // ---- Winter (season.js, 22 December 2026) ----
  // W: snow lies on everything that is built now; X: and the Christmas lights are up. engine.js sets it before a place is built; indoors both are off.
  let W = false, X = false; const SNOW = '#f6faff', cA0 = new T.Color(), cB0 = new T.Color();
  const season = (winter, christmas) => { W = !!winter; X = W && !!christmas; };
  const snowed = (color, k) => W ? '#' + cA0.set(color).lerp(cB0.set('#e4ebf3'), k).getHexString() : color;
  const cap = (w, h, d, x, y, z, p) => W && mesh(roundCap(), SNOW, x, y, z, w, h, d, p, false); // a rounded pillow of snow on top of something
  let capG = null; const roundCap = () => capG ||= roundBox(T, 1, 1, 1, .32, 2);
  const mound = (x, z, r, p, h = .22) => W && mesh(G.sphLo, SNOW, x, 0, z, r, h, r, p, false);
  // Fairy lights: a string of coloured bulbs through points [x, y, z], every other one dimming as its neighbour shines (blink), with a soft halo
  // round each at night. Three draw calls, however long the string.
  const BULB = ['#ff4b4b', '#ffd23a', '#4fd06a', '#4aa8ff', '#ff7ad1'].map(c => new T.Color(c)), bulbMats = [0, 1].map(() => new T.MeshBasicMaterial({ vertexColors: true })), haloMats = [0, 1].map(() => new T.PointsMaterial({ size: .75, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }));
  function lights(parent, pts, { gap = .42, r = .075, sag = .12 } = {}) {
    if (!X) return; const at = []; let n = 0;
    for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = Math.max(1, Math.round(len / gap)); for (let k = 0; k < m; k++) { const f = (k + .5) / m; at.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - Math.sin(f * Math.PI * Math.max(1, Math.round(len / 2.2)) % Math.PI) * sag, a[2] + (b[2] - a[2]) * f, BULB[n++ % BULB.length]]); } }
    const S = G.sphLo.attributes.position, I = G.sphLo.index;
    for (const odd of [0, 1]) {
      const list = at.filter((_, i) => i % 2 === odd), pos = [], col = [], idx = [], hp = [], hc = []; if (!list.length) continue;
      list.forEach(([x, y, z, c], j) => { for (let i = 0; i < S.count; i++) { pos.push(x + S.getX(i) * r, y + S.getY(i) * r * 1.25, z + S.getZ(i) * r); col.push(c.r, c.g, c.b); } for (let i = 0; i < I.count; i++) idx.push(I.getX(i) + j * S.count); hp.push(x, y, z); hc.push(c.r, c.g, c.b); });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); const m = new T.Mesh(g, bulbMats[odd]); parent.add(m);
      const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(hp, 3)); h.setAttribute('color', new T.Float32BufferAttribute(hc, 3)); const mm = haloMats[odd]; mm.map ||= glowTex(); const q = new T.Points(h, mm); q.raycast = () => { }; q.renderOrder = 3; parent.add(q);
    }
  }
  let nightNow = 0;
  function blink(time) { for (const o of [0, 1]) { const k = .5 + .5 * Math.sin(time * 2.4 + o * Math.PI), b = .55 + .6 * k; bulbMats[o].color.setScalar(b); haloMats[o].opacity = (.12 + .75 * nightNow) * (.45 + .55 * k); } }
  // A Christmas tree: a full spruce with garlands of lights, coloured balls and a star on top, and presents round its foot.
  // (gifts: the presents round its foot)
  function christmasTree(parent, x, z, { s = 1, gifts = true, snow = W, seed = 5 } = {}) {
    const g = new T.Group(), r = seeded(seed), was = X; g.position.set(x, 0, z); parent.add(g); cyl(.2 * s, .9 * s, '#6b4a33', 0, 0, 0, g, G.cyl6);
    const tier = [[1.75, 1.5, .55], [1.45, 1.45, 1.35], [1.12, 1.35, 2.1], [.8, 1.2, 2.85], [.48, 1.0, 3.5]];
    tier.forEach(([rad, h, y], i) => { mesh(G.cone, mat(i % 2 ? '#2f7a45' : '#286b3c', { flat: true }), 0, (y + h / 2) * s, 0, rad * s, h * s, rad * s, g).rotation.y = i; if (snow) mesh(G.cone, SNOW, 0, (y + h * .74 + .03) * s, 0, rad * .5 * s, h * .52 * s, rad * .5 * s, g).rotation.y = i; });
    const balls = ['#e2353f', '#f5c542', '#3f8ff0', '#e86bb0', '#f7f7f2']; for (const [rad, h, y] of tier) { const n = Math.round(rad * 6); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + y, k = .12 + r() * .3; mesh(G.sph, mat(balls[Math.floor(r() * 5)], { rough: .25, metal: .2 }), Math.cos(a) * rad * (1 - k) * 1.03 * s, (y + h * k) * s, Math.sin(a) * rad * (1 - k) * 1.03 * s, .115 * s, .115 * s, .115 * s, g, false); } }
    X = true; const helix = []; for (let i = 0; i <= 60; i++) { const f = i / 60, a = f * Math.PI * 2 * 5.5, rad = 1.7 * (1 - f) + .08; helix.push([Math.cos(a) * rad * s, (.78 + f * 3.45) * s, Math.sin(a) * rad * s]); } lights(g, helix, { gap: .3 * s, r: .06 * s, sag: 0 }); X = was;
    const starM = mat('#ffe27a', { rough: .3, emissive: '#ffc83a' }), shape = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, q = i % 2 ? .17 : .4; shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q * s, Math.sin(a) * q * s); } const st = mesh(new T.ExtrudeGeometry(shape, { depth: .08 * s, bevelEnabled: true, bevelSize: .03 * s, bevelThickness: .03 * s, bevelSegments: 1 }), starM, 0, 4.75 * s, -.04 * s, 1, 1, 1, g);
    if (gifts) [['#e2353f', '#ffffff', .5, 1.5, .9], ['#3f8ff0', '#ffd34d', .42, -1.35, 1.15], ['#4fc36a', '#e2353f', .36, .55, 1.65], ['#b06be0', '#ffffff', .34, -.6, 1.7]].forEach(([c, b, w, gx, gz]) => gift(g, gx * s, gz * s, w * s, c, b, r() * 2));
    return { group: g, star: st };
  }
  function gift(parent, x, z, w, colour = '#e2353f', ribbon = '#ffd34d', rot = 0, h = w) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g); const lid = new T.Group(); lid.position.y = h * .8; g.add(lid); const a = mat(colour, { rough: .45 }), b = mat(ribbon, { rough: .4 });
    mesh(G.box, a, 0, h * .4, 0, w, h * .8, w, g); mesh(G.box, b, 0, h * .4, 0, w * 1.02, h * .8, w * .18, g); mesh(G.box, b, 0, h * .4, 0, w * .18, h * .8, w * 1.02, g);
    mesh(G.box, a, 0, h * .09, 0, w * 1.08, h * .18, w * 1.08, lid); mesh(G.box, b, 0, h * .09, 0, w * 1.1, h * .19, w * .19, lid); mesh(G.box, b, 0, h * .09, 0, w * .19, h * .19, w * 1.1, lid);
    for (const s of [-1, 1]) { const l = mesh(G.torus, b, s * w * .17, h * .32, 0, w * .17, w * .13, w * .3, lid); l.rotation.set(0, s * .5, s * .5); } return { group: g, lid };
  }
  function snowman(parent, x, z, { s = 1, rot = 0, scarf = '#e2353f' } = {}) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g); const top = new T.Group(); g.add(top); const coal = '#23272b';
    mesh(G.sph, SNOW, 0, .52 * s, 0, .66 * s, .58 * s, .64 * s, g); mesh(G.sph, SNOW, 0, 1.28 * s, 0, .47 * s, .44 * s, .46 * s, top); mesh(G.sph, SNOW, 0, 1.88 * s, 0, .34 * s, .33 * s, .33 * s, top);
    for (const e of [-1, 1]) { mesh(G.sph, coal, e * .12 * s, 1.95 * s, .3 * s, .045 * s, .05 * s, .03 * s, top, false); const a = cyl(.03 * s, .75 * s, '#6b4a33', 0, 0, 0, top, G.cyl6); a.position.set(e * .7 * s, 1.5 * s, 0); a.rotation.z = -e * 1.05; for (const k of [-.5, .4]) { const t = cyl(.02 * s, .2 * s, '#6b4a33', 0, 0, 0, top, G.cyl6); t.position.set(e * .98 * s, (1.68 + k * .1) * s, 0); t.rotation.z = -e * (1.05 + k); } }
    const nose = mesh(G.cone, '#f08a24', 0, 1.86 * s, .45 * s, .06 * s, .32 * s, .06 * s, top); nose.rotation.x = Math.PI / 2; for (let i = 0; i < 5; i++) { const a = -.6 + i * .3; mesh(G.sphLo, coal, Math.sin(a) * .17 * s, (1.77 + Math.abs(a) * .05) * s, .3 * s, .024 * s, .024 * s, .02 * s, top, false); }
    for (let i = 0; i < 3; i++) mesh(G.sphLo, coal, 0, (1.12 + i * .15) * s, (.44 - Math.abs(i - 1) * .015) * s, .035 * s, .035 * s, .02 * s, top, false);
    const sc = mesh(G.torus, scarf, 0, 1.6 * s, 0, .3 * s, .3 * s, 1.1 * s, top); sc.rotation.x = Math.PI / 2; const tail = box(.15 * s, .45 * s, .06 * s, scarf, .2 * s, 1.12 * s, .4 * s, top); tail.rotation.z = -.15;
    cyl(.34 * s, .05 * s, coal, 0, 2.13 * s, 0, top); cyl(.22 * s, .34 * s, coal, 0, 2.17 * s, 0, top); cyl(.225 * s, .07 * s, scarf, 0, 2.2 * s, 0, top); return { group: g, top };
  }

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
    cap(w + .16, .16, .24, 0, post + h + .15, -.02, g);
    return g;
  }

  // Ground: a big soft-coloured plane with gentle colour patches (vertex colours), so it never looks flat.
  function ground(parent, { w = 120, d = 120, color = '#8cc66b', color2 = '#a3d47a', seed = 1, y = 0, hole = null } = {}) {
    if (W) { color = '#dfe9f5'; color2 = '#ffffff'; }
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
    const m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.position.y = y; m.receiveShadow = true; parent.add(m);
    if (hole) { // no ground where a path goes down (home-house.js: lane): from top back to z0 between x0 and x1, round a corner of radius r, and to the right between z0 and z1 till end
      const f = v => v.toFixed(3), { x0, x1, z0, z1, top, end, r: q } = hole, to = m.userData.toPlace = { value: new T.Matrix4() }; // (toPlace: from the world to the place the hole belongs to; on the drive it is turned)
      m.material.onBeforeCompile = s => {
        s.uniforms.toPlace = to; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPlace; uniform mat4 toPlace;').replace('#include <project_vertex>', '#include <project_vertex>\nvPlace = (toPlace * modelMatrix * vec4(transformed, 1.)).xyz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPlace;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          { vec2 p = vPlace.xz; if (p.x > ${f(x0)} && p.x < ${f(end)} && p.y > ${f(z0)} && p.y < ${f(top)} && !(p.x > ${f(x1)} && p.y > ${f(z1)}) && !(p.x < ${f(x0 + q)} && p.y < ${f(z0 + q)} && distance(p, vec2(${f(x0 + q)}, ${f(z0 + q)})) > ${f(q)})) discard; }`);
      };
      m.material.customProgramCacheKey = () => 'hole';
    }
    return m;
  }
  // A flat path or road, through points [[x,z],...], width w.
  function path(parent, points, { w = 2, color = '#e6cf9f', y = .02, plain = false } = {}) {
    const g = new T.Group(); parent.add(g);
    if (!plain) color = snowed(color, w >= 5 ? .62 : .72); // in winter the paths are trodden snow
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
  // A flat shape with its corners rounded: corners [x, z, r], r how far from the corner the rounding begins (0 or none: a sharp corner). It rounds corners
  // that go out and corners that go in alike, so a road that meets another widens into it.
  function slab(parent, corners, { color, y = .02 }) {
    const S = new T.Shape(), n = corners.length; let first = true; const to = (x, z) => { S[first ? 'moveTo' : 'lineTo'](x, -z); first = false; };
    corners.forEach(([x, z, r = 0], i) => {
      if (!r) return to(x, z); const [ax, az] = corners[(i + n - 1) % n], [bx, bz] = corners[(i + 1) % n], la = Math.hypot(ax - x, az - z), lb = Math.hypot(bx - x, bz - z), ux = (ax - x) / la, uz = (az - z) / la, vx = (bx - x) / lb, vz = (bz - z) / lb;
      for (let k = 0; k <= 12; k++) { const t = k / 12 * Math.PI / 2, c = 1 - Math.sin(t), d = 1 - Math.cos(t); to(x + r * (ux * c + vx * d), z + r * (uz * c + vz * d)); }
    });
    const m = new T.Mesh(new T.ShapeGeometry(S), mat(color, { rough: 1 })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; parent.add(m); return m;
  }
  // Lines painted or pressed on the ground, all in one shape: each { p: [[x, z], …], w, dash: [on, off] }.
  function lines(parent, list, { color, y = .03 }) {
    const pos = [], idx = [], quad = (a, b, na, nb, w) => { const k = pos.length / 3, c = [[a, na, -1], [a, na, 1], [b, nb, 1], [b, nb, -1]].map(([q, m, s]) => [q[0] + m[0] * s * w / 2, q[1] + m[1] * s * w / 2]); for (const [x, z] of c) pos.push(x, 0, z); const up = (c[1][1] - c[0][1]) * (c[2][0] - c[0][0]) > (c[1][0] - c[0][0]) * (c[2][1] - c[0][1]); idx.push(...up ? [k, k + 1, k + 2, k, k + 2, k + 3] : [k, k + 2, k + 1, k, k + 3, k + 2]); };
    for (const { p, w, dash } of list) {
      const dir = p.slice(1).map((q, i) => { const dx = q[0] - p[i][0], dz = q[1] - p[i][1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l, l]; }), nor = p.map((_, i) => { const a = dir[Math.max(0, i - 1)], b = dir[Math.min(dir.length - 1, i)], x = -(a[1] + b[1]), z = a[0] + b[0], l = Math.hypot(x, z) || 1; return [x / l, z / l]; });
      if (!dash) { dir.forEach((_, i) => quad(p[i], p[i + 1], nor[i], nor[i + 1], w)); continue; }
      dir.forEach(([dx, dz, l], i) => { for (let s = 0; s < l; s += dash[0] + dash[1]) { const e = Math.min(l, s + dash[0]), n = [-dz, dx]; quad([p[i][0] + dx * s, p[i][1] + dz * s], [p[i][0] + dx * e, p[i][1] + dz * e], n, n, w); } });
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
    const m = new T.Mesh(g, mat(color, { rough: 1 })); m.position.y = y; m.receiveShadow = true; parent.add(m); return m;
  }
  // The streets by a place (22 December 2026; before, the drive lay on top of the road like a tongue, and stopped in the middle of it): the road past it,
  // the road she comes by from the south, and the drive in to where the car stands, which opens out into the road and into the yard with rounded corners.
  // In winter the wheels have made tracks: clear ones where she drives herself, straight over and in, and faint ones along the road and round one
  // corner on each side (all four corners made a net of lines over half an upright screen). In summer there are white lines.
  // x, z: where the car stands. x0, x1: the sides of the drive, top: how far in it goes. yard: { z0, z1, x1 } a yard to the right of the drive, in one
  // with it. flare: how much it opens at the road. half, south: how far the roads go.
  const asphalt = () => W ? '#b4bac0' : '#6f7378', RUT = '#a3b0bd', FAINT = '#acb5be', LINE = '#f4f0e0';
  function streets(parent, { x = -11.5, z = 5.2, x0 = x - 2.5, x1 = x + 2.5, top = 1.6, color = null, yard = null, flare = 2.3, round = 1.5, half = 70, south = 60, low = .015, y = .025 } = {}) {
    const N = 10, S = 16, HW = 3.5, R = 3, right = yard ? 1.5 : flare; // the road goes from z = 10 to 16
    slab(parent, [[x0 - flare - .1, N + .5], [x0 - flare - .1, N], [x0, N, flare], ...yard ? [[x0, yard.z0, 2.6], [yard.x1, yard.z0, 2.6], [yard.x1, yard.z1, 2.6], [x1, yard.z1, yard.r || 1]] : [[x0, top, round], [x1, top, round]], [x1, N, right], [x1 + right + .1, N], [x1 + right + .1, N + .5]], { color: color ? snowed(color, .62) : asphalt(), y: low });
    slab(parent, [[-half, N], [half, N], [half, S], [x + HW, S, R], [x + HW, south], [x - HW, south], [x - HW, S, R], [-half, S]], { color: asphalt(), y });
    if (W) {
      const bend = (a, b, c) => Array.from({ length: 15 }, (_, i) => { const t = i / 14, u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; }), G = .95, out = [], faint = [];
      for (const o of [10.95, 12.25, 13.75, 15.05]) faint.push({ p: [[-half, o], [half, o]], w: .36 }); for (const s of [-1, 1]) out.push({ p: [[x + s * G, z - 1], [x + s * G, south]], w: .46 });
      for (const [s, from, near, far] of [[1, N - 2.6, 10.95, 12.25], [-1, S + 3.4, 15.05, 13.75]]) faint.push({ p: bend([x + s * G, from], [x + s * G, near], [x + s * (G + 4.4), near]), w: .36 }, { p: bend([x - s * G, from], [x - s * G, far], [x - s * G + s * 6.4, far]), w: .36 });
      lines(parent, faint, { color: FAINT, y: y + .003 }); lines(parent, out, { color: RUT, y: y + .004 });
    } else {
      const out = [], w = .14, e = .3, mouth = [x0 - flare, x1 + right], arc = s => [[s * half, S - e], ...Array.from({ length: 13 }, (_, i) => { const t = i / 12 * Math.PI / 2; return [x + s * (HW + R - (R + e) * Math.sin(t)), S + R - (R + e) * Math.cos(t)]; }), [x + s * (HW - e), south]];
      out.push({ p: [[-half, N + e], [mouth[0], N + e]], w }, { p: [[mouth[1], N + e], [half, N + e]], w }, { p: [[mouth[0] + .3, N + e], [mouth[1], N + e]], w, dash: [.55, .55] }, { p: arc(-1), w }, { p: arc(1), w }, { p: [[x - HW - 1.6, S - e], [x + HW + 1.6, S - e]], w, dash: [.55, .55] });
      for (const [a, b] of [[x - 6.4, -half], [x + 6.4, half]]) out.push({ p: [[a, 13], [b, 13]], w: .2, dash: [2.4, 2.4] }); if (south > 24) out.push({ p: [[x, 19.5], [x, south]], w: .2, dash: [2.4, 2.4] });
      lines(parent, out, { color: LINE, y: y + .004 });
    }
  }
  function water(parent, x, z, rx, rz, { color = '#4fb0e0' } = {}) {
    const m = new T.MeshStandardMaterial({ color, roughness: .12, metalness: .15, transparent: true, opacity: .9 });
    const w = mesh(G.disc, m, x, .05, z, rx, rz, 1, parent, false); w.rotation.x = -Math.PI / 2; w.receiveShadow = true;
    if (W) { const ice = new T.Mesh(new T.RingGeometry(.8, 1, 48, 1), mat('#d3ecf8', { rough: .15 })); ice.rotation.x = -Math.PI / 2; ice.position.set(x, .062, z); ice.scale.set(rx, rz, 1); ice.receiveShadow = true; parent.add(ice); }
    const shore = mesh(G.disc, mat(W ? SNOW : '#e9d6a8', { rough: 1 }), x, .03, z, rx + 1.2, rz + 1.2, 1, parent, false); shore.rotation.x = -Math.PI / 2;
    return w;
  }

  // A house: walls, a gable roof, white trims, a door and windows that light up at night. Returns its group and where its door is (local).
  function house(parent, { x = 0, z = 0, rot = 0, w = 7, d = 5.5, h = 3.2, wall = '#6b4a35', roof = '#3b3f44', trim = '#fbf7ee', door = '#2f3a3f', roofH = 2.2, windows = 2, chimney = true, boards = true, string = true } = {}) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g);
    if (W) { // a thick quilt of snow on the roof, icicles along the front, and at Christmas a string of lights under them
      const q = mesh(prism, SNOW, 0, h + .2, 0, 1, 1, 1, g); q.rotation.y = Math.PI / 2; q.scale.set(d + .74, roofH + .02, w + .5); const e = d / 2 + .4, ic = seeded(Math.floor(w * 10 + x * 7) + 3);
      for (let i = -w / 2; i <= w / 2; i += .34 + ic() * .3) { const l = .14 + ic() * .3; mesh(G.cone6, mat('#dff1ff', { rough: .1 }), i, h - l / 2 + .02, e - .06, .045, l, .045, g, false).rotation.x = Math.PI; }
      for (const s of [-1, 1]) mound(s * w * .32, d / 2 + .1, 1.1, g, .26); if (string) lights(g, [[-w / 2 - .2, h - .06, e + .04], [w / 2 + .2, h - .06, e + .04]]);
    }
    box(w, h, d, wall, 0, 0, 0, g);
    if (boards) for (let i = -w / 2 + .35; i < w / 2; i += .45) box(.05, h - .1, .04, mat(wall, { rough: .85 }), i, .05, d / 2 + .01, g);
    const r = mesh(prism, roof, 0, h, 0, w + .7, roofH, d + .7, g); r.rotation.y = Math.PI / 2; r.scale.set(d + .8, roofH, w + .6);
    box(w + .1, .18, d + .1, trim, 0, h - .18, 0, g);
    for (const s of [-1, 1]) box(.14, h, .14, trim, s * (w / 2), 0, d / 2, g);
    // door (on its hinge, so it can swing open), with a step and a little lamp over it
    const hinge = new T.Group(); hinge.position.set(-.55, 0, d / 2 + .02); g.add(hinge);
    box(1.1, 2.05, .12, door, .55, 0, 0, hinge); ball(.05, '#d9b45a', .93, 1.05, .08, hinge);
    box(1.3, .12, .15, trim, 0, 2.05, d / 2 + .03, g);
    box(1.8, .16, .9, '#b9a58a', 0, 0, d / 2 + .45, g);
    const light = ball(.13, mat('#fff4cc', { emissive: '#ffd27a' }), 0, 2.35, d / 2 + .2, g);
    const glass = mat('#9ccbe6', { rough: .2, emissive: '#ffcf7a' });
    const xs = !windows ? [] : windows === 1 ? [w * .3] : windows === 2 ? [-w * .3, w * .3] : [-w * .34, -w * .15, w * .15, w * .34];
    for (const wx of xs) { box(1.15, 1.05, .1, trim, wx, 1.05, d / 2 + .02, g); box(.95, .85, .12, glass, wx, 1.15, d / 2 + .03, g); box(.06, .85, .14, trim, wx, 1.15, d / 2 + .04, g); }
    for (const s of [-1, 1]) { box(.1, 1.05, 1.15, trim, s * (w / 2 + .02), 1.05, 0, g); box(.12, .85, .95, glass, s * (w / 2 + .03), 1.15, 0, g); }
    if (chimney) { box(.6, 1.6, .6, '#8a5f4a', w * .25, h + roofH * .35, -d * .15, g); cap(.72, .2, .72, w * .25, h + roofH * .35 + 1.66, -d * .15, g); const c = new T.Object3D(); c.name = 'skorstein'; c.position.set(w * .25, h + roofH * .35 + 1.8, -d * .15); g.add(c); }
    return { group: g, door: new T.Vector3(0, 0, d / 2 + 1.2).applyAxisAngle(new T.Vector3(0, 1, 0), rot).add(new T.Vector3(x, 0, z)), light, hinge };
  }
  // A garage door that rolls up (poke 'roll'), w wide and h high, standing in an opening: warm timber slats with a lighter line between them (as the one
  // at home in Sofiatur), which go up behind the lintel one after the other, on to a drum. roll(k): how far up it is, 0 (shut) to 1. The poke drives it
  // (engine.js), through userData.roll.
  function rollDoor(parent, w, h, { x = 0, z = 0, rot = 0, drum = false } = {}) {
    const g = new T.Group(), n = 9, ph = h / n; g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g);
    const leaves = Array.from({ length: n }, (_, i) => {
      const p = new T.Group(); g.add(p); box(w, ph, .06, i % 2 ? '#a36d42' : '#aa7347', 0, 0, 0, p); box(w, .035, .085, '#cf9c68', 0, ph - .035, 0, p);
      if (!i) box(w, .06, .1, '#6d4a30', 0, 0, 0, p); if (i === 2) box(.44, .06, .16, '#3d4348', 0, ph * .4, 0, p); return p;
    });
    const axle = drum ? mesh(G.cyl, '#5a6066', 0, h + .17, 0, .17, w + .1, .17, g) : null; if (axle) { axle.rotation.z = Math.PI / 2; for (const s of [-1, 1]) box(.05, .44, .44, '#4a5257', s * (w / 2 + .06), h - .05, 0, g); }
    g.userData.roll = k => { g.userData.up = k; leaves.forEach((p, i) => { const y = i * ph + k * (h - .1), left = Math.min(1, (h - y) / ph); p.visible = left > .02; p.position.y = y; p.scale.y = Math.max(.02, left); }); };
    g.userData.roll(0); return g;
  }
  // A shop or public building: a flat roof, big glass front and a sign with its name.
  function building(parent, { x = 0, z = 0, rot = 0, w = 12, d = 8, h = 4.2, wall = '#f3efe6', roof = '#5a6066', accent = '#63a83a', name = '', fg = '#ffffff', glassW = .6, doorX = 0 } = {}) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g);
    box(w, h, d, wall, 0, 0, 0, g); box(w + .5, .35, d + .5, roof, 0, h, 0, g); cap(w + .4, .34, d + .4, 0, h + .46, 0, g);
    { const sw = name ? Math.min(w * .8, name.length * .75 + 1.6) / 2 + .15 : 0; for (const s of sw ? [-1, 1] : [1]) lights(g, [[s * (w / 2 + .2), h + .02, d / 2 + .34], [sw ? s * sw : -w / 2 - .2, h + .02, d / 2 + .34]]); }
    box(w + .3, .5, .3, accent, 0, h - .5, d / 2 + .05, g);
    const glass = mat('#a9d6ea', { rough: .3, emissive: '#ffe3a8' });
    box(w * glassW, h * .5, .1, glass, 0, .1, d / 2 + .03, g);
    // sliding glass doors: two panes that slide apart (poke 'slideOpen')
    const slide = new T.Group(); slide.position.set(doorX, 0, d / 2 + .06); slide.userData.live = true; g.add(slide);
    box(1.75, 2.3, .06, mat('#4a5257', { rough: .5 }), doorX, 0, d / 2 + .02, g);
    for (const sx of [-.4, .4]) box(.78, 2.2, .06, mat('#bfe3f2', { rough: .1, emissive: '#ffe3a8' }), sx, 0, 0, slide);
    if (name) { const sw = Math.min(w * .8, name.length * .75 + 1.6), s = new T.Mesh(new T.PlaneGeometry(sw, sw * 150 / 512), new T.MeshStandardMaterial({ map: textTexture(name, { bg: accent, fg, w: 512, h: 150, radius: 24 }), roughness: .7 }));
      s.position.set(0, h - .2, d / 2 + .25); g.add(s); }
    return { group: g, slide, door: new T.Vector3(doorX, 0, d / 2 + 1.4).applyAxisAngle(new T.Vector3(0, 1, 0), rot).add(new T.Vector3(x, 0, z)) };
  }

  // The KIWI logo, drawn as on the KIWI car in Sofiatur (car-model.js): KIWI in KIWI green and «mini pris» in white, on a charcoal plate.
  // (A new texture each time: a place's textures are thrown away when she leaves it.)
  function kiwiLogo() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 320; const q = c.getContext('2d'); q.scale(2, 2);
    q.fillStyle = '#1f2424'; q.beginPath(); q.roundRect ? q.roundRect(6, 10, 500, 140, 34) : q.rect(6, 10, 500, 140); q.fill();
    q.fillStyle = '#8dc63f'; q.font = '900 104px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('KIWI', 210, 84);
    q.fillStyle = '#ffffff'; q.font = 'bold 32px Arial'; q.fillText('mini', 420, 62); q.fillText('pris', 420, 104);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  // A logo plate w wide (both sides when two), lit so it reads at night as well.
  function kiwiSign(parent, w, x, y, z, { rot = 0, two = false } = {}) {
    const m = new T.MeshBasicMaterial({ map: kiwiLogo(), transparent: true }), g = new T.Group(); g.position.set(x, y, z); g.rotation.y = rot; parent.add(g);
    const f = new T.Mesh(new T.PlaneGeometry(w, w * 150 / 512), m); f.position.z = .01; g.add(f);
    if (two) { const b = f.clone(); b.rotation.y = Math.PI; b.position.z = -.01; g.add(b); }
    return g;
  }
  // Solar cells (KIWI Dalgård, "the country's greenest shop", has them on its walls and roof): dark blue cells with silver lines.
  function cells() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d');
    q.fillStyle = '#1c2a44'; q.fillRect(0, 0, 128, 128); q.fillStyle = '#25385a'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) q.fillRect(i * 32 + 3, j * 32 + 3, 26, 26);
    q.strokeStyle = '#9aa7b8'; q.lineWidth = 3; q.strokeRect(1.5, 1.5, 125, 125);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  }
  function cellPanel(parent, w, h, x, y, z, rotY = 0) {
    const t = cells(); t.repeat.set(Math.max(1, Math.round(w / 1.1)), Math.max(1, Math.round(h / 1.1)));
    const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: .35, metalness: .3 }));
    p.position.set(x, y, z); p.rotation.y = rotY; p.receiveShadow = true; parent.add(p); return p;
  }
  // A text poster or price sign (yellow, as in the shop windows).
  function poster(parent, text, w, h, x, y, z, { bg = '#ffd34d', fg = '#1f2424', rot = 0 } = {}) {
    const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: textTexture(text, { bg, fg, w: 512, h: Math.round(512 * h / w), radius: 18 }), roughness: .8 }));
    p.position.set(x, y, z); p.rotation.y = rot; parent.add(p); return p;
  }
  // The KIWI shop, after KIWI Dalgård by the ice rink in Trondheim: a long low box clad in solar cells, a KIWI-green band along the top with
  // the logo, a glass front with sliding doors and posters, a green canopy over the door, solar panels on the roof, a trolley shelter,
  // and the tall logo pylon by the road. Local: the front faces +z, the middle of the front is x = 0.
  function kiwiStore(parent, { x = 0, z = 0, rot = 0, w = 15, d = 8, h = 4.6, pylon = [8.5, 9.4] } = {}) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g);
    const green = '#5fae36';
    box(w, h, d, '#26303c', 0, 0, 0, g);
    cellPanel(g, w, h - 1.1, 0, (h - 1.1) / 2, d / 2 + .02); cellPanel(g, d, h - 1.1, -w / 2 - .02, (h - 1.1) / 2, 0, -Math.PI / 2); cellPanel(g, d, h - 1.1, w / 2 + .02, (h - 1.1) / 2, 0, Math.PI / 2);
    box(w + .2, 1.1, d + .2, green, 0, h - 1.1, 0, g); box(w + .5, .2, d + .5, '#3a4048', 0, h, 0, g); cap(w + .35, .3, d + .35, 0, h + .3, 0, g); lights(g, [[-w / 2 - .2, h + .56, d / 2 + .3], [w / 2 + .2, h + .56, d / 2 + .3]]);
    kiwiSign(g, 6.2, -2.5, h - .55, d / 2 + .14);
    // the glass front, with white mullions, two posters and the sliding doors under a green canopy
    const glass = mat('#a9d6ea', { rough: .2, emissive: '#ffe3a8' });
    box(8.6, 2.7, .1, glass, 1.6, .05, d / 2 + .05, g);
    for (let i = 0; i <= 6; i++) box(.1, 2.75, .14, '#f4f1ea', 1.6 - 4.3 + i * 8.6 / 6, .05, d / 2 + .08, g);
    box(8.7, .12, .16, '#f4f1ea', 1.6, 2.75, d / 2 + .08, g);
    poster(g, 'FRUKT', 1.25, .85, -1.25, 1.45, d / 2 + .16); poster(g, 'BRØD', 1.25, .85, 4.45, 1.45, d / 2 + .16); poster(g, 'MELK', 1.25, .85, 5.9, 1.45, d / 2 + .16, { bg: '#ffffff' });
    const slide = new T.Group(); slide.position.set(1.6, 0, d / 2 + .2); slide.userData.live = true; g.add(slide);
    for (const sx of [-.45, .45]) box(.88, 2.4, .06, mat('#c7e8f5', { rough: .1, emissive: '#ffe3a8' }), sx, 0, 0, slide);
    box(2, 2.55, .08, '#4a5257', 1.6, 0, d / 2 + .12, g);
    box(3.6, .16, 1.8, green, 1.6, 2.95, d / 2 + .9, g); for (const sx of [-1.65, 1.65]) cyl(.06, 2.95, '#d7dcdf', 1.6 + sx, 0, d / 2 + 1.7, g);
    poster(g, 'INNGANG', 2, .45, 1.6, 2.78, d / 2 + 1.81, { bg: green, fg: '#ffffff' });
    // the roof: rows of tilted solar panels
    for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) { const p = box(w / 2 - 1, .06, 1.3, mat('#1c2a44', { rough: .3, metal: .4 }), sx * (w / 4), h + .35, -d / 2 + 1.2 + i * 1.8, g); p.rotation.x = -.3; }
    // the trolley shelter, green-roofed, with a row of trolleys
    const sh = new T.Group(); sh.position.set(-w / 2 + 1.3, 0, d / 2 + 2.1); g.add(sh);
    box(2.6, .1, 1.6, green, 0, 2.1, 0, sh); for (const [sx, sz] of [[-1.2, -.7], [1.2, -.7], [-1.2, .7], [1.2, .7]]) cyl(.05, 2.1, '#d7dcdf', sx, 0, sz, sh);
    const trolleys = [];
    for (let i = 0; i < 4; i++) { const t = new T.Group(); t.position.set(-.8 + i * .45, 0, 0); sh.add(t); box(.8, .5, .55, mat('#b7c0c7', { metal: .5, rough: .4 }), 0, .45, 0, t); box(.05, .45, .5, green, .42, .85, 0, t); for (const wx of [-.3, .3]) ball(.07, '#333', wx, .07, 0, t); trolleys.push(t); }
    // the pylon by the road: two grey posts and the logo on both sides, high up
    let py = null;
    if (pylon) { py = new T.Group(); py.position.set(pylon[0] - x, 0, pylon[1] - z); g.add(py); py.rotation.y = -rot;
      for (const sx of [-.9, .9]) box(.25, 5.2, .25, '#3a4048', sx, 0, 0, py); box(2.6, .95, .3, '#1f2424', 0, 4.55, 0, py); kiwiSign(py, 2.5, 0, 5.02, .16); kiwiSign(py, 2.5, 0, 5.02, -.16, { rot: Math.PI }); }
    return { group: g, slide, shelter: sh, trolleys, pylon: py, door: new T.Vector3(1.6, 0, d / 2 + 1.6).applyAxisAngle(new T.Vector3(0, 1, 0), rot).add(new T.Vector3(x, 0, z)) };
  }

  // Trees: round leafy ones, birches and spruces (Byåsen has all three). Low-poly, flat-shaded leaves.
  const leafCols = ['#5aa34a', '#6db552', '#4e9a46', '#7cc35a'];
  function tree(parent, x, z, { kind = 'round', s = 1, seed = x * 13.1 + z * 7.7 } = {}) {
    const r = seeded(Math.abs(Math.floor(seed * 1000)) + 1), g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = r() * 6; parent.add(g);
    mound(0, 0, .95 * s, g, .2);
    if (kind === 'spruce') {
      cyl(.18 * s, 1 * s, '#6b4a33', 0, 0, 0, g, G.cyl6);
      if (W) for (let i = 0; i < 3; i++) { const h = 1.8 * .6 * s, q = (1.7 - i * .45) * .66 * s; mesh(G.cone6, mat(SNOW, { flat: true }), 0, (1.4 + i * 1.05 + .96) * s - h / 2, 0, q, h, q, g); }
      for (let i = 0; i < 3; i++) mesh(G.cone6, mat('#3f7d4a', { flat: true }), 0, (1.4 + i * 1.05) * s, 0, (1.7 - i * .45) * s, 1.8 * s, (1.7 - i * .45) * s, g);
    } else {
      cyl(.2 * s, 1.6 * s, kind === 'birch' ? '#f2efe8' : '#7a5236', 0, 0, 0, g, G.cyl6);
      if (kind === 'birch') for (let i = 0; i < 3; i++) box(.22 * s, .05 * s, .22 * s, '#333', 0, (.4 + i * .45) * s, 0, g);
      const n = 3 + Math.floor(r() * 2);
      for (let i = 0; i < n; i++) mesh(G.ico, mat(W ? ['#eef4fa', '#dfe9f3', '#f8fbff', '#d3e0ec'][Math.floor(r() * 4)] : kind === 'birch' ? '#8fc75a' : leafCols[Math.floor(r() * leafCols.length)], { flat: true }),
        (r() - .5) * 1.1 * s, (2.1 + r() * .9) * s, (r() - .5) * 1.1 * s, (1 + r() * .5) * s, (.95 + r() * .4) * s, (1 + r() * .5) * s, g);
      if (kind === 'apple') for (let i = 0; i < 6; i++) ball(.12 * s, '#e03b3b', (r() - .5) * 2 * s, (1.9 + r() * 1.2) * s, (r() - .5) * 2 * s, g);
    }
    return g;
  }
  function bush(parent, x, z, s = 1, color = '#5fae4c') { const g = new T.Group(); g.position.set(x, 0, z); parent.add(g); for (let i = 0; i < 3; i++) { mesh(G.ico, mat(color, { flat: true }), (i - 1) * .45 * s, .45 * s, (i % 2) * .2 * s, .6 * s, .55 * s, .6 * s, g); if (W) mesh(G.ico, mat(SNOW, { flat: true }), (i - 1) * .45 * s, .68 * s, (i % 2) * .2 * s, .5 * s, .38 * s, .5 * s, g); } return g; }
  const flowerCols = ['#ff7aa8', '#ffd34d', '#ffffff', '#b98cf0', '#ff8a5c', '#7fc7ff'];
  function flowers(parent, x, z, n = 8, spread = 1.4, seed = 1) {
    const r = seeded(seed + Math.floor(x * 31 + z * 17)), g = new T.Group(); g.position.set(x, 0, z); parent.add(g);
    for (let i = 0; i < n; i++) {
      const fx = (r() - .5) * spread * 2, fz = (r() - .5) * spread * 2;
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
      for (const y of [h * .45, h * .85]) { const r = box(len, .07, .05, color, (x1 + x2) / 2, y, (z1 + z2) / 2, g); r.rotation.y = -Math.atan2(z2 - z1, x2 - x1); if (W && y > h * .6) { const q = cap(len, .13, .17, (x1 + x2) / 2, y + .13, (z1 + z2) / 2, g); q.rotation.y = r.rotation.y; } }
    }
    return g;
  }
  function lampPost(parent, x, z) {
    const g = new T.Group(); g.position.set(x, 0, z); parent.add(g);
    cyl(.07, 3.2, '#4a5257', 0, 0, 0, g); box(.5, .1, .5, '#4a5257', 0, 3.2, 0, g); cap(.58, .2, .58, 0, 3.37, 0, g);
    ball(.2, mat('#fff6d6', { emissive: '#ffd27a' }), 0, 3.05, 0, g);
    const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: '#ffcf7a', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }));
    sp.position.set(0, 3.05, 0); sp.scale.set(2.6, 2.6, 1); g.add(sp); lampSprites.push(sp);
    return g;
  }
  let glow = null;
  function glowTex() { if (glow) return glow; const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'); const gr = q.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); glow = new T.CanvasTexture(c); return glow; }
  function rock(parent, x, z, s = 1) { const m = mesh(G.ico, mat('#a3a09a', { flat: true }), x, .25 * s, z, .7 * s, .45 * s, .55 * s, parent); m.rotation.y = x; if (W) mesh(G.ico, mat(SNOW, { flat: true }), x, .42 * s, z, .55 * s, .32 * s, .44 * s, parent).rotation.y = x; return m; }
  function bench(parent, x, z, rot = 0, col = '#a0683f') { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g); box(1.8, .08, .5, col, 0, .45, 0, g); box(1.8, .5, .08, col, 0, .55, -.25, g); for (const s of [-.8, .8]) box(.08, .45, .45, '#4a5257', s, 0, 0, g); return g; }
  function mailbox(parent, x, z, rot = 0) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g);
    cyl(.06, 1, '#5a4636', 0, 0, 0, g); box(.5, .42, .7, '#d9432f', 0, 1, 0, g); cyl(.25, .7, '#d9432f', 0, 1.42, 0, g).rotation.x = Math.PI / 2;
    const flag = new T.Group(); flag.position.set(.27, 1.15, .1); g.add(flag); cap(.56, .2, .78, 0, 1.72, 0, g); box(.04, .5, .06, '#ffd34d', 0, 0, 0, flag); box(.04, .18, .26, '#ffd34d', 0, .35, .12, flag);
    return { group: g, flag };
  }
  // Forget the lamps of a place that has been taken away (every drive builds a road with lamps).
  function forget(group) { const inside = o => { for (; o; o = o.parent) if (o === group) return true; return false; }; for (let i = lampSprites.length - 1; i >= 0; i--) if (inside(lampSprites[i])) lampSprites.splice(i, 1); }
  function setNight(n) {
    nightNow = n;
    for (const m of glowMats) m.emissiveIntensity = clamp((n - .15) * 1.6) * 1.4;
    for (const s of lampSprites) s.material.opacity = clamp((n - .2) * 1.5) * .8;
  }
  return { T, setSoft(on) { soft = on; }, get soft() { return cylHi ? [...softBoxes.values(), cylHi] : [...softBoxes.values()]; }, slab, lines, streets, asphalt, RUT, LINE, season, get winter() { return W; }, get christmas() { return X; }, blink, lights, christmasTree, gift, snowman, SNOW, cap, mound, shared, forget, mat, G, mesh, box, cyl, ball, prism, textTexture, sign, ground, path, water, house, rollDoor, building, tree, bush, flowers, fence, lampPost, rock, bench, mailbox, setNight, glowTex,
    kiwiLogo, kiwiSign, kiwiStore, cellPanel, poster };
}
