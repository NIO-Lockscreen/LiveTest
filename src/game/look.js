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

export function createLook({ T, renderer, scene }) {
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const hemi = new T.HemisphereLight('#dcf0ff', '#8ea56e', 1); scene.add(hemi);
  const sun = new T.DirectionalLight('#ffffff', 2.4); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  const sc = sun.shadow.camera; sc.left = -16; sc.right = 16; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 80;
  scene.add(sun); scene.add(sun.target);
  // A warm fill inside the house (the ceiling lamp), off outdoors.
  const lamp = new T.PointLight('#ffd7a0', 0, 18, 1.4); lamp.position.set(0, 4.2, 1); scene.add(lamp);
  scene.fog = new T.Fog('#d9f0ff', 40, 110);
  let interior = false, last = null;
  const STEP = .6 * Math.PI / 180, UP = new T.Vector3(0, 1, 0), right = new T.Vector3(), up = new T.Vector3(), centre = new T.Vector3();
  function update(t, focus, yaw = 0) {
    const L = dayLook(t); last = L;
    const az = Math.PI * clamp((L.h - 6) / 16), el = L.elev * Math.PI / 180;
    // At night the "sun" is the moon, high in the south.
    // The sun moves in small steps, not a little every frame: a shadow map that turns all the time makes the edges of the shadows shimmer.
    const q = a => Math.round(a / STEP) * STEP;
    const dir = L.night > .6 ? new T.Vector3(-.3, Math.sin(q(el)), .8) : new T.Vector3(Math.cos(q(az)), Math.sin(q(el)), Math.sin(q(az)) * .9 + .25);
    dir.normalize(); if (yaw) dir.applyAxisAngle(UP, yaw);
    // The shadow box follows Sofia (or the drive's car) in whole shadow-map pixels, across the sun's view: so the shadows stand still as
    // she walks, instead of crawling and flickering at their edges.
    right.crossVectors(UP, dir).normalize(); up.crossVectors(dir, right);
    const a = focus.x * right.x + focus.z * right.z, b = focus.x * up.x + focus.z * up.z, ss = (sc.right - sc.left) / sun.shadow.mapSize.x;
    centre.set(focus.x, 0, focus.z).addScaledVector(right, Math.round(a / ss) * ss - a).addScaledVector(up, Math.round(b / ss) * ss - b);
    sun.position.copy(centre).addScaledVector(dir, 40);
    sun.target.position.copy(centre);
    sun.color.set(L.sun); sun.intensity = interior ? L.sunI * .55 : L.sunI;
    hemi.color.set(L.hemiSky); hemi.groundColor.set(L.hemiGround); hemi.intensity = interior ? Math.max(.75, L.hemiI) : L.hemiI;
    lamp.intensity = interior ? lerp(6, 26, clamp(L.night * 1.4 + (L.h > 18 ? .3 : 0))) : 0;
    scene.fog.color.set(L.horizon);
    document.body.style.background = `linear-gradient(180deg,${L.top} 0%,${L.horizon} 55%,${L.horizon} 100%)`;
    return L;
  }
  return {
    hemi, sun, lamp, update, get last() { return last; },
    setInterior(on) { interior = on; scene.fog.near = on ? 60 : 40; scene.fog.far = on ? 200 : 110; },
  };
}
