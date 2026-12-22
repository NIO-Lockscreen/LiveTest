// Light and colour through the day. Ten minutes of play go from 07:00 to 21:00 (SAVE.t from 0 to 1); after that it is night until she sleeps.
// The sun rises in the east (+x), passes south (+z, behind the camera, so faces toward us are lit) and sets in the west.
import { hexMix, lerp, clamp } from './util.js';

export const DAY_START = 7, DAY_END = 21;
export const hourOf = t => DAY_START + t * (DAY_END - DAY_START);
export function clockText(t) {
  const h = hourOf(Math.min(t, 1.2)), hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 5) * 5;
  return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}
// [hour, sky top, sky horizon, sun colour, sun intensity, hemisphere sky, hemisphere ground, hemisphere intensity, sun elevation (deg), night 0..1]
const KEYS = [
  [6.5, '#8fb2e6', '#ffc6a8', '#ffc08a', 1.1, '#ffd9c4', '#6f6255', .75, 6, .1],
  [8.5, '#7fc4ff', '#ffe6c8', '#ffe8c8', 2.0, '#d4ecff', '#83966a', .95, 26, 0],
  [12.5, '#6bb8ff', '#d9f0ff', '#fffaf0', 2.5, '#dcf0ff', '#8ea56e', 1.05, 52, 0],
  [16.5, '#79bdf5', '#ffe9c9', '#ffe1b0', 2.2, '#e0ecff', '#8a9a68', .95, 30, 0],
  [18.6, '#6f8fd8', '#ffb37a', '#ff9c5a', 1.7, '#ffd1b5', '#6c5a5a', .8, 12, .05],
  [20.0, '#5b5fae', '#ff8a7a', '#ff7a5c', .9, '#c3a3d8', '#4b4058', .62, 3, .35],
  [21.0, '#1f2a5a', '#4b4a8a', '#a8b8ff', .5, '#4b5a96', '#1d2036', .5, 25, .85],
  [23.0, '#0f1638', '#2b2f66', '#9fb0ff', .42, '#3a4680', '#151829', .42, 35, 1],
];
export function dayLook(t) {
  const h = hourOf(t);
  let i = 0; while (i < KEYS.length - 2 && h > KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1], k = clamp((h - a[0]) / (b[0] - a[0]));
  return {
    h, top: hexMix(a[1], b[1], k), horizon: hexMix(a[2], b[2], k), sun: hexMix(a[3], b[3], k), sunI: lerp(a[4], b[4], k),
    hemiSky: hexMix(a[5], b[5], k), hemiGround: hexMix(a[6], b[6], k), hemiI: lerp(a[7], b[7], k), elev: lerp(a[8], b[8], k), night: lerp(a[9], b[9], k),
  };
}

// The sky: a dome round the camera, drawn before everything else (it used to be a gradient behind a see-through canvas, laid out anew by the
// browser in every frame). Outdoors the colours follow the height over the horizon, with a glow and a disc where the sun is, soft drifting
// clouds, and at night stars, the moon and northern lights. Indoors a plain backdrop in the room's own colour, brightest behind the room.
function createSky(T) {
  const mat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
    uniforms: { top: { value: new T.Color() }, hor: { value: new T.Color() }, sunC: { value: new T.Color() }, sunD: { value: new T.Vector3(0, 1, 0) }, moonD: { value: new T.Vector3(-.45, .42, -.79).normalize() }, night: { value: 0 }, cloud: { value: .6 }, t: { value: 0 }, flat_: { value: 0 }, res: { value: new T.Vector2(1, 1) } },
    vertexShader: 'varying vec3 d; void main(){ d = (modelMatrix * vec4(position, 0.)).xyz; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(d, 1.); gl_Position.z = gl_Position.w * .9999; }',
    fragmentShader: `
      uniform vec3 top, hor, sunC, sunD, moonD; uniform vec2 res; uniform float night, cloud, t, flat_; varying vec3 d;
      float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
      void main(){
        if (flat_ > .5) { vec2 q = gl_FragCoord.xy / res - vec2(.5, .52); gl_FragColor = vec4(mix(hor, top, smoothstep(.12, .78, length(q))), 1.); }
        else {
          vec3 v = normalize(d); float h = v.y;
          vec3 c = mix(hor, top, smoothstep(-.04, .34, h));
          float s = max(dot(v, sunD), 0.), day = 1. - night;
          c += sunC * day * (pow(s, 6.) * .12 + pow(s, 60.) * .3); c = mix(c, vec3(1., .98, .9), day * smoothstep(.9985, .9992, s));
          if (h > .0) {
            vec2 p = v.xz / (h + .22);
            float n = n2(p * 1.6 + t * .012) * .62 + n2(p * 4.1 - t * .02) * .38, m = smoothstep(.62 - cloud * .22, .74 - cloud * .12, n) * smoothstep(.02, .16, h);
            c = mix(c, mix(vec3(1.), hor, .25) * mix(1., .28, night), m * mix(.85, .35, night));
            if (night > .05) {
              vec2 g = vec2(atan(v.z, v.x) * 60., h * 90.), id = floor(g); float r = h2(id), sp = length(fract(g) - .5);
              c += step(.93, r) * smoothstep(.22 * r, .0, sp) * (.65 + .35 * sin(t * 2. + r * 90.)) * night * (1. - m) * smoothstep(.0, .12, h);
              float mo = dot(v, moonD); c = mix(c, vec3(.98, .96, .86), smoothstep(.9975, .9981, mo) * night); c += vec3(.5, .55, .8) * pow(max(mo, 0.), 90.) * .35 * night;
              float a = atan(v.x, -v.z), band = n2(vec2(a * 3. + t * .05, t * .06)) * n2(vec2(a * 9. - t * .11, 3.)), sh = smoothstep(.1, .24, h + sin(a * 4. + t * .15) * .04) * smoothstep(.75, .25, h);
              c += mix(vec3(.12, .95, .5), vec3(.55, .25, .95), smoothstep(.22, .55, h)) * band * sh * night * 1.15;
            }
          }
          gl_FragColor = vec4(c, 1.);
        }
        #include <colorspace_fragment>
      }`,
  });
  const dome = new T.Mesh(new T.SphereGeometry(1, 32, 20), mat); dome.name = 'sky'; dome.frustumCulled = false; dome.renderOrder = -1000; dome.matrixAutoUpdate = false; dome.raycast = () => { };
  return { dome, u: mat.uniforms };
}

export function createLook({ T, renderer, scene }) {
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const hemi = new T.HemisphereLight('#dcf0ff', '#8ea56e', 1); scene.add(hemi);
  const sun = new T.DirectionalLight('#ffffff', 2.4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03;
  const sc = sun.shadow.camera; sc.left = -16; sc.right = 16; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 80;
  scene.add(sun); scene.add(sun.target);
  // A warm fill inside the house (the ceiling lamp), off outdoors.
  const lamp = new T.PointLight('#ffd7a0', 0, 18, 1.4); lamp.position.set(0, 4.2, 1); scene.add(lamp);
  scene.fog = new T.Fog('#d9f0ff', 40, 110);
  const sky = createSky(T); scene.add(sky.dome);
  let interior = false, winter = false, last = null, seen = -1, tint = '#f6e7d2', bounce = '#c99a6b', finest = true;
  // Inside, the light has nothing to do with the sun: it comes from above and a little from the front, always from the same side, so the
  // shadows are short and stand still, and the shadow map covers just the room. (The sun comes in through the windows: indoors.js.)
  const INDOOR = new T.Vector3(.36, 1, .5).normalize(), ROOM = 8.6;
  const lampOn = h => clamp((h - 17.4) / 1.8);
  const STEP = .6 * Math.PI / 180, UP = new T.Vector3(0, 1, 0), right = new T.Vector3(), up = new T.Vector3(), centre = new T.Vector3(), dir = new T.Vector3(), white = new T.Color('#eaf2ff');
  // The colours of the hour. They change so slowly that they are only worked out anew when the clock has moved a little (or the place changed).
  function colours(t) {
    const L = last = dayLook(t), w = winter && !interior;
    if (interior) {
      const k = lampOn(L.h), n = L.night;
      sun.color.set(hexMix('#fff4e4', '#ffc58f', k)); sun.intensity = lerp(1.75, 1.2, k);
      hemi.color.set(hexMix('#fffaf2', '#b79ac8', k)); hemi.groundColor.set(hexMix(hexMix(bounce, '#ffffff', .35), '#5a4058', k * .8)); hemi.intensity = lerp(1.75, .95 - n * .2, k);
      lamp.intensity = lerp(2, 12, k);
      sky.u.hor.value.set(hexMix(hexMix(tint, '#ffffff', .45), '#75598a', k * .85)); sky.u.top.value.set(hexMix(hexMix(tint, '#a98d86', .3), '#2a2348', k * .9)); sky.u.flat_.value = 1;
      base.copy(INDOOR); return;
    }
    sun.color.set(L.sun); sun.intensity = L.sunI * (w ? .92 : 1);
    hemi.color.set(L.hemiSky); hemi.groundColor.set(L.hemiGround); hemi.intensity = L.hemiI;
    if (w) hemi.groundColor.lerp(white, .45 * (1 - L.night)); // the snow throws light back up
    lamp.intensity = 0;
    scene.fog.color.set(L.horizon); sky.u.top.value.set(L.top); sky.u.hor.value.set(L.horizon); sky.u.sunC.value.set(L.sun); sky.u.night.value = clamp((L.night - .1) / .8);
    sky.u.flat_.value = 0; sky.u.cloud.value = winter ? .75 : .5;
    const az = Math.PI * clamp((L.h - 6) / 16), el = L.elev * Math.PI / 180;
    // At night the "sun" is the moon, high in the south.
    // The sun moves in small steps, not a little every frame: a shadow map that turns all the time makes the edges of the shadows shimmer.
    const q = a => Math.round(a / STEP) * STEP;
    if (L.night > .6) base.set(-.3, Math.sin(q(el)), .8); else base.set(Math.cos(q(az)), Math.sin(q(el)), Math.sin(q(az)) * .9 + .25);
    base.normalize();
  }
  const base = new T.Vector3();
  function update(t, focus, yaw = 0, time = 0) {
    if (Math.abs(t - seen) > .0004) { seen = t; colours(t); }
    const L = last; dir.copy(base); if (yaw) dir.applyAxisAngle(UP, yaw);
    if (interior) { sun.position.copy(dir).multiplyScalar(20); sun.target.position.set(0, 0, 0); renderer.getDrawingBufferSize(sky.u.res.value); return L; }
    // The shadow box follows Sofia (or the drive's car) in whole shadow-map pixels, across the sun's view: so the shadows stand still as
    // she walks, instead of crawling and flickering at their edges.
    right.crossVectors(UP, dir).normalize(); up.crossVectors(dir, right);
    const a = focus.x * right.x + focus.z * right.z, b = focus.x * up.x + focus.z * up.z, ss = (sc.right - sc.left) / sun.shadow.mapSize.x;
    centre.set(focus.x, 0, focus.z).addScaledVector(right, Math.round(a / ss) * ss - a).addScaledVector(up, Math.round(b / ss) * ss - b);
    sun.position.copy(centre).addScaledVector(dir, 40);
    sun.target.position.copy(centre);
    sky.u.sunD.value.copy(dir); sky.u.t.value = time % 3600;
    return L;
  }
  return {
    hemi, sun, lamp, sky, update, get last() { return last; }, get winter() { return winter; },
    // room: { tint: the colour round the doll's house, floor: the colour the floor throws back up, lamp: [x, z] }
    setInterior(on, room = {}) {
      interior = on; seen = -1; scene.fog.near = on ? 60 : 40; scene.fog.far = on ? 200 : 110; tint = room.tint || '#f6e7d2'; bounce = room.floor || '#c99a6b'; lamp.position.set(room.lamp?.[0] ?? 0, 3.3, room.lamp?.[1] ?? 1);
      sc.left = sc.bottom = on ? -ROOM : -16; sc.right = sc.top = on ? ROOM : 16; sc.near = on ? 6 : 1; sc.far = on ? 34 : 80; sc.updateProjectionMatrix(); this.setShadow(finest);
    },
    setWinter(on) { winter = !!on; seen = -1; },
    // A coarser shadow map for a slower machine (engine.js steps the quality down by itself). Inside, the map is small on purpose: its edges
    // are three points wide, and wide points give the soft shadows of a room.
    setShadow(fine) { finest = fine; const px = interior ? 640 : fine ? 2048 : 1024; if (sun.shadow.mapSize.x === px) return; sun.shadow.mapSize.set(px, px); sun.shadow.map?.dispose(); sun.shadow.map = null; },
  };
}
