// Light and shadow inside (22 December 2026). A room is a doll's house without a ceiling, and the sun of the town used to shine straight into it:
// the side wall threw a grey triangle over the room, the lamp a loose blob on the wall, and the furniture stood on the floor without touching it.
//
// Now a room has a light of its own, the same in every room:
//  - the light comes from above and a little from the front, always from the same side, with soft shadows (look.js); walls and lamps throw none;
//  - contact shadows: as she comes in, the room is drawn once from under the floor and once from behind each wall, and what is near the surface
//    darkens it, blurred. So everything that stands on the floor or hangs on a wall is settled there, for the price of one picture on each;
//  - the sun of the hour falls through the windows on the floor, and at night the moon; the windows and the lamp are mirrored in the floor;
//  - in the evening the lamp gives a warm pool of light, and the corners are dim.
// All of it is four see-through skins, over the floor and the three walls, so it costs four draw calls and no work for each piece of furniture.
import { clamp, lerp, seeded, hexMix } from './util.js';

const W = 14, D = 9, IN = 6.9, BACK = -4.4, TOP = 4; // the room of interiors.js and home.js: its size, and where the walls' surfaces are
const EDGE = .25; // how far the baked pictures reach outside the surface, so the walls themselves darken the corners

// ---------- Floors and rugs: pictures drawn once ----------
const pictures = new Map();
function picture(key, w, h, draw) { if (!pictures.has(key)) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); pictures.set(key, c); } return pictures.get(key); }
const shade = (hex, k) => k < 0 ? hexMix(hex, '#2a1a10', -k) : hexMix(hex, '#ffffff', k);

// A floor of 14 by 9 metres: planks (each board its own tone, grain, knots and end joints), tiles, or straw over boards.
export function floorTexture(T, colour, kind = 'planks') {
  const S = 100, c = picture(['floor', colour, kind].join('|'), W * S, D * S, (q, w, h) => {
    const r = seeded(41);
    if (kind === 'tiles') {
      q.fillStyle = shade(colour, -.2); q.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += S) for (let y = 0; y < h; y += S) { q.fillStyle = shade(colour, (r() - .5) * .07); q.beginPath(); q.roundRect(x + 1.5, y + 1.5, S - 3, S - 3, 5); q.fill(); const g = q.createLinearGradient(x, y, x + S, y + S); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(40,50,70,.05)'); q.fillStyle = g; q.fill(); }
      return;
    }
    const B = 50; // a board is half a metre wide
    for (let x = 0; x < w; x += B) {
      let y = -r() * 300;
      while (y < h) {
        const len = 230 + r() * 260, tone = (r() - .5) * .2; q.save(); q.beginPath(); q.rect(x, y, B, len); q.clip();
        q.fillStyle = shade(colour, tone); q.fillRect(x, y, B, len);
        for (let i = 0; i < 9; i++) { const gx = x + r() * B, dx = (r() - .5) * 10; q.strokeStyle = `rgba(70,38,18,${.035 + r() * .07})`; q.lineWidth = .8 + r() * 1.8; q.beginPath(); q.moveTo(gx, y); q.bezierCurveTo(gx + dx, y + len * .3, gx - dx, y + len * .7, gx + dx * .5, y + len); q.stroke(); }
        if (r() < .4) { const kx = x + 12 + r() * (B - 24), ky = y + 30 + r() * (len - 60); for (const [a, k] of [[8, .07], [5, .1], [2.4, .22]]) { q.fillStyle = `rgba(70,36,16,${k})`; q.beginPath(); q.ellipse(kx, ky, a * .7, a, 0, 0, 7); q.fill(); } }
        q.fillStyle = 'rgba(255,240,215,.16)'; q.fillRect(x + 1.5, y, 1.4, len); q.fillStyle = 'rgba(50,26,12,.34)'; q.fillRect(x, y, 1.6, len); q.fillRect(x, y, B, 1.6); q.restore(); y += len;
      }
    }
    if (kind === 'straw') for (let i = 0; i < 5200; i++) { const x = r() * w, y = r() * h, a = r() * 7, l = 8 + r() * 22; q.strokeStyle = ['rgba(250,214,104,.6)', 'rgba(196,146,52,.55)', 'rgba(234,190,84,.65)'][i % 3]; q.lineWidth = 1.4 + r() * 1.4; q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); q.stroke(); }
  });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
// The floor itself: its picture on top of a slab, on a plinth, so the doll's house stands on something.
export function layFloor(ctx, colour, { kind = 'planks', rough = .75, plinth = '#8a6a4c' } = {}) {
  const { T, kit, group } = ctx, m = new T.MeshStandardMaterial({ map: floorTexture(T, colour, kind), roughness: rough });
  const f = kit.mesh(new T.PlaneGeometry(W, D), m, 0, 0, 0, 1, 1, 1, group, false); f.rotation.x = -Math.PI / 2; f.userData.surface = true;
  const slab = kit.box(W, .1, D, kit.mat(shade(colour, -.25)), 0, -.11, 0, group), base = kit.box(W + .5, .26, D + .5, plinth, 0, -.37, 0, group); for (const o of [slab, base]) o.castShadow = false;
  return f;
}
// A round rug with a border, rings and woven threads. Lies flat, like the disc it replaces.
export function layRug(ctx, colour, x, z, rx, rz, { ring = '#ffffff', seed = 3 } = {}) {
  const { T, kit, group } = ctx, c = picture(['rug', colour, ring, seed].join('|'), 512, 512, q => {
    const r = seeded(seed), disc = (k, col) => { q.fillStyle = col; q.beginPath(); q.arc(256, 256, 256 * k, 0, 7); q.fill(); };
    for (let i = 0; i < 150; i++) { const a = i / 150 * Math.PI * 2; q.strokeStyle = shade(colour, .35 + r() * .2); q.lineWidth = 4; q.beginPath(); q.moveTo(256 + Math.cos(a) * 236, 256 + Math.sin(a) * 236); q.lineTo(256 + Math.cos(a + .012) * (249 + r() * 6), 256 + Math.sin(a + .012) * (249 + r() * 6)); q.stroke(); } // the fringe
    disc(.945, shade(colour, -.24)); disc(.9, colour); disc(.8, hexMix(colour, ring, .62)); disc(.755, colour); disc(.46, hexMix(colour, ring, .4)); disc(.42, shade(colour, .1));
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, px = 256 + Math.cos(a) * 155, py = 256 + Math.sin(a) * 155; q.fillStyle = hexMix(colour, ring, .72); for (let k = 0; k < 5; k++) { const b = k / 5 * Math.PI * 2 + a; q.beginPath(); q.arc(px + Math.cos(b) * 10, py + Math.sin(b) * 10, 7.5, 0, 7); q.fill(); } q.fillStyle = shade(colour, -.15); q.beginPath(); q.arc(px, py, 5.5, 0, 7); q.fill(); }
    q.globalCompositeOperation = 'source-atop'; for (let k = 8; k < 250; k += 5) { q.strokeStyle = `rgba(${k % 2 ? '255,255,255' : '40,20,30'},.07)`; q.lineWidth = 2; q.beginPath(); q.arc(256, 256, k, 0, 7); q.stroke(); }
  });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  const m = kit.mesh(new T.CircleGeometry(1, 48), new T.MeshStandardMaterial({ map: t, roughness: 1, alphaTest: .5 }), x, .02, z, rx, rz, 1, group, false); m.rotation.x = -Math.PI / 2; m.userData.rug = true; return m;
}
// A lamp from the ceiling: a cord, a domed shade that glows, a bulb. (Its light on the floor is in the skins.)
export function hangLamp(ctx, x, z, colour, y = 2.75) {
  const { T, kit, group } = ctx, g = new T.Group(); g.position.set(x, 0, z); g.userData.live = true; group.add(g);
  const dome = new T.LatheGeometry([[.07, .4], [.12, .39], [.26, .31], [.4, .16], [.48, 0], [.45, 0], [.37, .15], [.24, .28], [.1, .35]].map(([a, b]) => new T.Vector2(a, b)), 28), m = new T.MeshStandardMaterial({ color: colour, roughness: .45, emissive: colour, emissiveIntensity: 0, side: T.DoubleSide });
  kit.cyl(.014, .75, '#4a5257', 0, y + .4, 0, g); kit.cyl(.06, .1, '#4a5257', 0, y + .38, 0, g); const s = kit.mesh(dome, m, 0, y, 0, 1, 1, 1, g);
  const bulb = new T.MeshBasicMaterial({ color: '#fff4d4' }); kit.ball(.13, bulb, 0, y + .04, 0, g);
  const halo = new T.Sprite(new T.SpriteMaterial({ map: kit.glowTex(), color: '#ffc877', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); halo.position.set(0, y - .05, 0); halo.scale.set(2.3, 1.9, 1); halo.raycast = () => { }; g.add(halo);
  g.traverse(o => { o.castShadow = false; }); s.receiveShadow = false; ctx.group.userData.lamp = { x, y, z, shade: m, halo: halo.material }; return g;
}

export function createIndoors({ T, renderer, scene, kit }) {
  const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  // What the skins share. win: up to two windows in the back wall (x, y of the middle, width, height; no width: no window). ray: how far to the side
  // and into the room a sunbeam goes for each metre it falls. strips: ceiling tubes that are mirrored in a tiled floor.
  const U = { win: { value: [new T.Vector4(), new T.Vector4()] }, ray: { value: new T.Vector2(0, 1) }, beam: { value: V3() }, sky: { value: V3() }, lamp: { value: V3(0, 2.7, -.6) }, on: { value: 0 }, warm: { value: V3(1, .72, .38) }, gloss: { value: .5 }, strips: { value: 0 }, accent: { value: new T.Color('#ffffff') }, pattern: { value: 0 }, t: { value: 0 } };
  const COMMON = `
    precision highp float;
    uniform sampler2D ao; uniform vec4 win[2]; uniform vec2 ray; uniform vec3 beam, sky, lamp, warm, accent; uniform float on, gloss, strips, pattern, t; varying vec3 p;
    float box(float x, float h, float s){ return smoothstep(h + s, h - s, abs(x)); }
    const vec3 INK = vec3(.17, .10, .10);
    void show(float dark, vec3 add){ gl_FragColor = vec4(add + INK * dark, dark); }`;
  const skin = frag => new T.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    uniforms: { ...U, ao: { value: null } }, vertexShader: 'varying vec3 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: COMMON + frag,
  });
  const floorMat = skin(`
    void main(){
      vec4 a = texture2D(ao, vec2((p.x + ${(W / 2 + EDGE).toFixed(2)}) / ${(W + EDGE * 2).toFixed(2)}, (p.z + ${(D / 2 + EDGE).toFixed(2)}) / ${(D + EDGE * 2).toFixed(2)}));
      float corner = .26 * exp(-(p.z - ${BACK.toFixed(2)}) * 1.5) + .22 * exp(-(${IN.toFixed(2)} - abs(p.x)) * 1.7) * smoothstep(4.5, -1., p.z);
      float r = length(p.xz - lamp.xz), hard = 1. - a.b, dark = 1. - (1. - a.r) * (1. - corner);
      vec3 add = vec3(0.), d = p - cameraPosition; float s = (${BACK.toFixed(2)} - p.z) / min(d.z, -.01), q = -d.y * s, fall = (p.z - ${BACK.toFixed(2)}) / ray.y;
      for (int i = 0; i < 2; i++) if (win[i].z > 0.) {
        vec4 w = win[i]; float x = p.x - ray.x * fall - w.x, soft = .05 + .07 * fall;
        add += beam * box(x, w.z * .5 - .05, soft) * box(fall - w.y, w.w * .5 - .05, soft) * mix(.3, 1., smoothstep(.015, .03 + soft, abs(x))) * (1. - a.r * .85); // the sun on the floor, with the bar of the window in it
        float mx = p.x + d.x * s - w.x, ms = .05 + .16 * s * 2.;
        add += sky * gloss * hard * box(mx, w.z * .5, ms) * box(q - w.y, w.w * .5, ms) * (1. - a.r * .8); // the window mirrored in the floor
      }
      if (strips > 0.) { vec2 c = p.xz + d.xz * (${TOP.toFixed(1)} / max(-d.y, .01)); add += vec3(.95, .98, 1.) * strips * hard * (1. - a.r) * box(abs(c.x) - 3.4, 2.3, .3) * (box(c.y + 2.4, .16, .2) + box(c.y - .6, .16, .2)); }
      add += warm * on * (.2 * exp(-r * r * .16) + .1 * exp(-r * r * .03)) * (1. - a.r * .7);
      vec2 l = p.xz + d.xz * (lamp.y / max(-d.y, .01)) - lamp.xz; add += warm * hard * gloss * (.12 + on * .5) * exp(-dot(l, l) * 3.2) * (1. - a.r);
      dark = 1. - (1. - dark) * (1. - on * .3 * smoothstep(2.4, 8.5, r));
      show(dark, add);
    }`);
  // A wall: h runs along it. from, to: its ends. corners: which end meets another wall. The wallpaper is a light pattern in the room's own colour.
  const wallMat = (axis, from, to, corners) => skin(`
    float motif(vec2 c){
      if (pattern < 1.5) return smoothstep(-.12, .12, sin(c.x * 9.)) * .7; // stripes
      vec2 g = c / .62; g.x += mod(floor(g.y), 2.) * .5; vec2 f = fract(g) - .5; float e = fwidth(g.y) * 1.2;
      if (pattern < 2.5) return smoothstep(.13 + e, .13 - e, length(f)); // dots
      if (pattern < 3.5) { float an = atan(f.x, f.y), k = cos(floor(.5 + an / 1.2566) * 1.2566 - an) * length(f); return smoothstep(.13 + e, .13 - e, k * mix(1., .62, smoothstep(.0, .2, abs(fract(an / 1.2566) - .5) * .4))); } // stars
      f.y += .03; f.x = abs(f.x); float hrt = length(f - vec2(.062, .04)) - .078; hrt = min(hrt, max(f.x + abs(f.y + .02) * .9 - .13, f.y - .05)); return smoothstep(e, -e, hrt); // hearts
    }
    void main(){
      float h = p.${axis}; vec4 a = texture2D(ao, vec2((h - (${(from - EDGE).toFixed(2)})) / ${(to - from + EDGE * 2).toFixed(2)}, (p.y + ${EDGE.toFixed(2)}) / ${(TOP + EDGE * 2).toFixed(2)}));
      float corner = .15 * exp(-p.y * 1.7) + .07 * exp(-(3.86 - p.y) * 3.) + ${corners.map(c => `.2 * exp(-abs(h - (${c.toFixed(2)})) * 1.5)`).join(' + ')};
      float dark = 1. - (1. - a.r * .8) * (1. - corner); vec3 l = p - lamp; float r2 = dot(l, l); vec3 add = vec3(.105, .092, .07) * (1. - on) * (1. - dark) + warm * on * (.16 * exp(-r2 * .055) + .07 * exp(-r2 * .015));
      dark = 1. - (1. - dark) * (1. - on * .22 * smoothstep(10., 60., r2));
      if (pattern > .5) { float k = motif(vec2(h, p.y)) * .24 * smoothstep(.3, .4, p.y); add = add * (1. - k) + accent * k * (1. - dark) * mix(1., .72, on); dark = 1. - (1. - dark) * (1. - k); }
      show(dark, add);
    }`);
  const group = new T.Group(); group.name = 'romlys'; group.visible = false; scene.add(group);
  const sheet = (w, h, m, x, y, z, rx, ry) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.renderOrder = -2; o.raycast = () => { }; group.add(o); return o; };
  const backMat = wallMat('x', -IN, IN, [-IN, IN]), leftMat = wallMat('z', BACK, .45, [BACK]), rightMat = wallMat('z', BACK, .45, [BACK]), SIDE = .45 - BACK;
  sheet(W, D, floorMat, 0, .026, 0, -Math.PI / 2, 0); sheet(IN * 2 - .012, 3.86, backMat, 0, 1.93, BACK + .004, 0, 0); sheet(SIDE, 3.86, leftMat, -IN + .004, 1.93, BACK + SIDE / 2, 0, Math.PI / 2); sheet(SIDE, 3.86, rightMat, IN - .004, 1.93, BACK + SIDE / 2, 0, -Math.PI / 2);

  // The sunbeams in the air: three thin sheets of light from each window down to the floor, and dust that drifts in them.
  const sheets = [], corner = []; for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { sheets.push(a, b, 0); corner.push(i, (k - 1) * .36); }
  const beamGeo = new T.BufferGeometry(); beamGeo.setAttribute('position', new T.Float32BufferAttribute(sheets, 3)); beamGeo.setAttribute('which', new T.Float32BufferAttribute(corner, 2));
  const PLACE = 'uniform vec4 win[2]; uniform vec2 ray; vec3 along(vec4 w, float x, float y, float k){ return vec3(w.x + x * w.z * .47 + ray.x * y * k, y * (1. - k), -4.36 + ray.y * y * k); }';
  const air = new T.Mesh(beamGeo, new T.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, fog: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: U,
    vertexShader: PLACE + 'attribute vec2 which; varying vec2 k; void main(){ vec4 w = which.x < .5 ? win[0] : win[1]; k = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(along(w, position.x, w.y + which.y * w.w, position.y), 1.); if (w.z <= 0.) gl_Position = vec4(2., 2., 2., 1.); }',
    fragmentShader: 'uniform vec3 beam; varying vec2 k; void main(){ float a = smoothstep(1., .72, abs(k.x)) * smoothstep(0., .12, k.y) * (1. - k.y) * .3; gl_FragColor = vec4(beam * a, 1.); }',
  })); air.frustumCulled = false; air.renderOrder = 4; air.raycast = () => { }; group.add(air);
  const rnd = seeded(8), motes = []; for (let i = 0; i < 44; i++) motes.push(rnd() * 2 - 1, rnd(), rnd());
  const dustGeo = new T.BufferGeometry(); dustGeo.setAttribute('position', new T.Float32BufferAttribute(motes, 3));
  const dust = new T.Points(dustGeo, new T.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: T.AdditiveBlending, uniforms: U,
    vertexShader: PLACE + 'uniform float t; varying float a; void main(){ vec4 w = win[1].z > 0. && fract(position.z * 7.) > .5 ? win[1] : win[0]; float k = fract(position.y + t * .012 * (1. + position.z)); vec3 q = along(w, position.x + sin(t * .23 + position.z * 40.) * .12, w.y + (position.z - .5) * w.w * .9, k); q.y += sin(t * .4 + position.z * 60.) * .08; a = sin(k * 3.1416) * (.5 + .5 * sin(t * 1.3 + position.z * 90.)); vec4 v = viewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * v; gl_PointSize = 62. / -v.z; if (w.z <= 0.) gl_Position = vec4(2., 2., 2., 1.); }',
    fragmentShader: 'uniform vec3 beam; varying float a; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4((beam * 1.5 + .06) * a * smoothstep(.5, .1, r), 1.); }',
  })); dust.frustumCulled = false; dust.renderOrder = 4; dust.raycast = () => { }; group.add(dust);
  // A soft spot under everyone who walks about (and the toys that drive), so they are settled on the floor too.
  const SPOTS = 14, spotMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 q; void main(){ float r = length(q); gl_FragColor = vec4(.13, .07, .08, .5 * smoothstep(1., .1, r)); }' });
  const spots = new T.InstancedMesh(new T.CircleGeometry(1, 20), spotMat, SPOTS); spots.frustumCulled = false; spots.renderOrder = -1; spots.raycast = () => { }; spots.count = 0; group.add(spots); const M = new T.Matrix4(), at = V3();
  // The shadow of the whole doll's house on the table it stands on.
  const under = new T.Mesh(new T.PlaneGeometry(W + 9, D + 9), new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 q; void main(){ vec2 e = max(abs(q) - vec2(${(W / 2).toFixed(1)}, ${(D / 2).toFixed(1)}), 0.); gl_FragColor = vec4(.12, .07, .12, .42 * exp(-length(e) * 1.15)); }` }));
  under.position.y = -.37; under.rotation.x = -Math.PI / 2; under.renderOrder = -3; under.raycast = () => { }; group.add(under);

  // ---------- The view from the windows ----------
  // A hill, spruces and the sky of the hour; snow falls outside in the winter, and at night there are stars and a moon.
  const viewU = { top: { value: V3() }, hor: { value: V3() }, night: { value: 0 }, snow: { value: 0 }, t: U.t };
  const view = new T.ShaderMaterial({
    toneMapped: false, fog: false, uniforms: viewU, vertexShader: 'varying vec2 u; varying vec3 p; void main(){ u = uv; p = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
    fragmentShader: `
      uniform vec3 top, hor; uniform float night, snow, t; varying vec2 u; varying vec3 p;
      float h1(vec2 q){ q = fract(q * vec2(123.34, 456.21)); q += dot(q, q + 45.32); return fract(q.x * q.y); }
      float tree(float x, float y, float n, float base, float hgt){ float c = floor(x * n), f = fract(x * n) - .5, k = h1(vec2(c, n)), H = hgt * (.55 + .6 * k), v = (y - base) / H; float w = .46 * (1. - v) * (.72 + .28 * fract(1. - v * 3.)); return step(0., v) * step(v, 1.) * smoothstep(.03, -.03, abs(f) - w); }
      void main(){
        vec2 q = vec2(p.x + cameraPosition.x * .16, u.y); // the view moves a little as she walks
        vec3 c = mix(hor, top, smoothstep(.2, 1.05, u.y));
        if (night > .1) { vec2 g = q * vec2(9., 13.); c += step(.93, h1(floor(g))) * smoothstep(.16, .03, length(fract(g) - .5)) * night * .9; float m = length(vec2(q.x - .62, (u.y - .74) * 1.4)); c = mix(c, vec3(1., .97, .84), smoothstep(.15, .135, m) * night) + vec3(.4, .42, .6) * exp(-m * 6.) * night * .5; }
        vec3 far = mix(mix(vec3(.55, .72, .62), vec3(.86, .91, .97), snow), hor, .45), land = mix(vec3(.45, .68, .34), vec3(.95, .97, 1.), snow), fir = mix(vec3(.16, .38, .24), vec3(.3, .45, .42), snow * .5); float dim = mix(1., .3, night);
        float hill = .3 + .09 * sin(q.x * 1.7 + 1.) + .04 * sin(q.x * 4.1), near = .15 + .05 * sin(q.x * 2.3 + 2.);
        c = mix(c, far * dim, smoothstep(.01, -.01, u.y - hill)); float f = tree(q.x + .3, u.y, 2.6, near - .03, .46); c = mix(c, mix(fir, vec3(.96), snow * .55 * step(.55, fract((u.y - near) * 9.))) * dim, f); c = mix(c, land * dim, smoothstep(.01, -.01, u.y - near));
        if (snow > .5) for (int i = 0; i < 2; i++) { float s = 5. + float(i) * 4.; vec2 g = vec2(q.x * s * .7 + sin(t * .6 + float(i)) * .25, u.y * s + t * (.55 + .25 * float(i))), id = floor(g); vec2 o = vec2(h1(id), h1(id + 7.)) * .6 - .3; c += smoothstep(.13, .05, length(fract(g) - .5 - o)) * .65 * dim; }
        c += .07 * smoothstep(.06, .0, abs(fract((u.x + u.y * .35) * 1.0) - .55) - .05); // a glint in the glass
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  kit.shared.add(view); // it outlives the room

  // ---------- The contact shadows ----------
  const RT = (w, h) => new T.WebGLRenderTarget(w, h, { depthBuffer: true, generateMipmaps: false }), PX = 34; // pixels to the metre: they are blurred anyway
  const nearMat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { from: { value: new T.Vector4() }, reach: { value: 1 }, k: { value: 1 } }, vertexShader: 'uniform vec4 from; varying float h; void main(){ vec4 w = modelMatrix * vec4(position, 1.); h = dot(w, from); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'uniform float reach, k; varying float h; void main(){ gl_FragColor = vec4(k * pow(clamp(1. - h / reach, 0., 1.), 1.7), 0., 0., 1.); }' });
  const rugMat = new T.ShaderMaterial({ side: T.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: T.AdditiveBlending, vertexShader: 'void main(){ gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(0., 0., 1., 1.); }' });
  // Blurred twice over: close (what touches the surface) and wide (what is over it), then smoothed.
  const blurMat = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { map: { value: null }, size: { value: new T.Vector2() }, last: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
    uniform sampler2D map; uniform vec2 size; uniform float last; varying vec2 u;
    void main(){
      if (last > .5) { vec4 s = vec4(0.); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) s += texture2D(map, u + vec2(x, y) * 1.3 / size); gl_FragColor = s / 9.; return; }
      float a = 0., b = 0.; for (int i = 0; i < 40; i++) { float r = sqrt((float(i) + .5) / 40.), an = float(i) * 2.39996; vec2 o = vec2(cos(an), sin(an)) * r / size; a += texture2D(map, u + o * ${(PX * .16).toFixed(1)}).r; b += texture2D(map, u + o * ${(PX * .62).toFixed(1)}).r; }
      gl_FragColor = vec4(1. - (1. - .74 * a / 40.) * (1. - .66 * b / 40.), 0., texture2D(map, u).b, 1.);
    }` });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), blurMat), flat = new T.Scene(), stage = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, .001, 3), lens = new T.Camera(); quad.frustumCulled = false; flat.add(quad);
  const FACES = [
    { mat: floorMat, w: W + EDGE * 2, h: D + EDGE * 2, eye: V3(0, -.06, 0), to: V3(0, 1, 0), up: V3(0, 0, 1), plane: new T.Vector4(0, 1, 0, 0), reach: 1.25, flipX: 1 },
    { mat: backMat, w: IN * 2 + EDGE * 2, h: TOP + EDGE * 2, eye: V3(0, TOP / 2, BACK - .06), to: V3(0, TOP / 2, 1), up: V3(0, 1, 0), plane: new T.Vector4(0, 0, 1, -BACK), reach: .9, flipX: -1 },
    { mat: leftMat, w: SIDE + EDGE * 2, h: TOP + EDGE * 2, eye: V3(-IN - .06, TOP / 2, BACK + SIDE / 2), to: V3(1, TOP / 2, BACK + SIDE / 2), up: V3(0, 1, 0), plane: new T.Vector4(1, 0, 0, IN), reach: .9, flipX: 1 },
    { mat: rightMat, w: SIDE + EDGE * 2, h: TOP + EDGE * 2, eye: V3(IN + .06, TOP / 2, BACK + SIDE / 2), to: V3(-1, TOP / 2, BACK + SIDE / 2), up: V3(0, 1, 0), plane: new T.Vector4(-1, 0, 0, IN), reach: .9, flipX: -1 },
  ];
  let raw = null;
  function bake(list) {
    const was = renderer.getRenderTarget(), auto = renderer.autoClear, sh = renderer.shadowMap.enabled, cc = renderer.getClearColor(new T.Color()).clone(), ca = renderer.getClearAlpha(); renderer.shadowMap.enabled = false; renderer.setClearColor('#000000', 1);
    for (const f of FACES) {
      const w = Math.round(f.w * PX), h = Math.round(f.h * PX); f.out ||= RT(w, h); f.mat.uniforms.ao.value = f.out.texture;
      if (!raw || raw.width !== w || raw.height !== h) { raw?.dispose(); raw = RT(w, h); }
      cam.left = -f.w / 2 * f.flipX; cam.right = f.w / 2 * f.flipX; cam.top = f.h / 2; cam.bottom = -f.h / 2; cam.position.copy(f.eye); cam.up.copy(f.up); cam.lookAt(f.to); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      nearMat.uniforms.from.value.copy(f.plane); nearMat.uniforms.reach.value = f.reach; const n = f.plane, rugs = []; stage.children.length = 0;
      for (const { o, b } of list) {
        // how near the surface it comes, and how far out it reaches: paint on the wall, a rug or a skirting board throws no shadow
        const lo = (n.x > 0 ? b.min.x : n.x < 0 ? -b.max.x : 0) + (n.y > 0 ? b.min.y : 0) + (n.z > 0 ? b.min.z : 0) + n.w, hi = (n.x > 0 ? b.max.x : n.x < 0 ? -b.min.x : 0) + (n.y > 0 ? b.max.y : 0) + (n.z > 0 ? b.max.z : 0) + n.w;
        if (n.y > 0 && o.userData.rug) { const m = new T.Mesh(o.geometry, rugMat); m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); m.frustumCulled = false; m.renderOrder = 9; rugs.push(m); continue; }
        if (lo > f.reach || hi < .07) continue; const m = new T.Mesh(o.geometry, nearMat), k = clamp((hi - Math.max(lo, 0)) / .45, .3, 1); m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); m.frustumCulled = false;
        m.onBeforeRender = () => { nearMat.uniforms.k.value = k; nearMat.uniformsNeedUpdate = true; }; stage.add(m);
      }
      for (const m of rugs) stage.add(m);
      renderer.autoClear = true; renderer.setRenderTarget(raw); renderer.render(stage, cam);
      const mid = f.mid ||= RT(w, h); blurMat.uniforms.size.value.set(w, h); blurMat.uniforms.map.value = raw.texture; blurMat.uniforms.last.value = 0; renderer.setRenderTarget(mid); renderer.render(flat, lens);
      blurMat.uniforms.map.value = mid.texture; blurMat.uniforms.last.value = 1; renderer.setRenderTarget(f.out); renderer.render(flat, lens);
    }
    stage.children.length = 0; renderer.setRenderTarget(was); renderer.autoClear = auto; renderer.shadowMap.enabled = sh; renderer.setClearColor(cc, ca);
  }

  let lampNow = null, roamers = [];
  const PATTERNS = { stripes: 1, dots: 2, stars: 3, hearts: 4 };
  const api = {
    group, view,
    // A room has been built (engine.js, before its shapes are welded). o: what it says about itself (info.room): windows [[x, y, w, h]], gloss, strips, paper [pattern, colour].
    enter(root, o = {}) {
      root.updateMatrixWorld(true); const list = [], box3 = new T.Box3();
      roamers = []; root.traverse(m => {
        if (m.userData.roams) roamers.push(m);
        if (!m.isMesh || m.isInstancedMesh || !m.geometry.attributes.position) return; for (let q = m; q && q !== root; q = q.parent) if (!q.visible) return;
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = box3.clone().copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
        // Walls, what hangs on them and what hangs from the ceiling throw no shadow of their own: there is no ceiling, and the light would come through it.
        const cx = (b.min.x + b.max.x) / 2; if (b.max.y > 2.9 || Math.abs(cx) > 6.78 || b.max.z < BACK + .12) m.castShadow = false;
        let roams = false; for (let q = m; q && q !== root; q = q.parent) if (q.userData.roams) roams = true;
        if (!m.userData.surface && !roams && !(m.material.transparent && m.material.opacity < .3)) list.push({ o: m, b });
      });
      (o.windows || []).concat([[0, 0, 0, 0], [0, 0, 0, 0]]).slice(0, 2).forEach((w, i) => U.win.value[i].set(...w));
      U.gloss.value = o.gloss ?? .5; U.strips.value = o.strips || 0; U.pattern.value = o.paper ? PATTERNS[o.paper[0]] : 0; U.accent.value.set(o.paper?.[1] || '#ffffff').convertLinearToSRGB();
      lampNow = root.userData.lamp; if (lampNow) U.lamp.value.set(lampNow.x, lampNow.y, lampNow.z);
      bake(list); group.visible = true;
    },
    leave() { group.visible = false; lampNow = null; },
    // The hour: where the sun comes in and in what colour, and how much the lamp gives. L: look.last.
    update(L, time, winter) {
      if (!group.visible) return; const day = 1 - clamp(L.night * 1.6), on = api.lampOn(L); U.t.value = time % 3600; U.on.value = on;
      const noon = clamp((L.h - 8) / 10), low = Math.abs(noon - .5) * 2; U.ray.value.set(lerp(-.62, .62, noon), lerp(1.05, 1.75, low * low)); C.set(L.sun).convertLinearToSRGB();
      // At night the moon looks in: a pale blue patch on the floor.
      if (L.night > .6) { U.ray.value.set(-.35, 1.25); U.beam.value.set(.2, .27, .46).multiplyScalar(.55 * L.night); } else U.beam.value.set(C.r, C.g * .93, C.b * .62).multiplyScalar(.27 * day);
      C.set(L.top).convertLinearToSRGB(); viewU.top.value.set(C.r, C.g, C.b); const c2 = C2.set(L.horizon).convertLinearToSRGB(); viewU.hor.value.set(c2.r, c2.g, c2.b); viewU.night.value = clamp((L.night - .2) / .7); viewU.snow.value = winter ? 1 : 0;
      U.sky.value.set((C.r + c2.r) / 2, (C.g + c2.g) / 2, (C.b + c2.b) / 2).multiplyScalar(.34);
      if (lampNow) { lampNow.shade.emissiveIntensity = .08 + on * .75; lampNow.halo.opacity = on * .55; }
    },
    lampOn: L => clamp((L.h - 17.4) / 1.8),
    // How dark the contact shadow is at a place on the floor, 0 to 1 (for the tests).
    shadowAt(x, z) { const f = FACES[0], px = new Uint8Array(4); if (!f.out) return 0; renderer.readRenderTargetPixels(f.out, Math.round((x / f.w + .5) * f.out.width), Math.round((z / f.h + .5) * f.out.height), 1, 1, px); return px[0] / 255; },
    get spotted() { return spots.count; },
    // Who is on the floor now: [x, z, size, how high up]
    spots(list) {
      if (!group.visible) return; let n = 0; const put = (x, z, r, y) => { if (n >= SPOTS) return; const k = r * (1 + y * .25), f = Math.max(0, 1 - y * .55); if (f <= .05) return; M.makeRotationX(-Math.PI / 2); M.scale(at.set(k * f, k * f, 1)); M.setPosition(x, .028 + n * .0004, z); spots.setMatrixAt(n++, M); };
      for (const [x, z, r, y] of list) put(x, z, r, y); for (const o of roamers) if (o.visible) { o.getWorldPosition(at); put(at.x, at.z, o.userData.roams, 0); }
      spots.count = n; spots.instanceMatrix.needsUpdate = true;
    },
  };
  const C = new T.Color(), C2 = new T.Color();
  return api;
}
