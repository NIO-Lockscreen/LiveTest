// The time of the year (22 December 2026). From December to February it is winter in the town: snow on the ground, on the roofs and in the
// trees, snow in the air, a snowman in the garden; and all through December it is Christmas too, with lights, a tree and Santa's sleigh. The
// device's calendar decides, but a grown-up can choose (the settings: AUTO, SOMMER, VINTER), and so can the address: ?vinter=1 or ?vinter=0.
// Santa hats and the rest of Christmas follow santa-hat.js (?jul=1 or ?jul=0).
import { seeded } from './util.js';

let forcedWinter = null;
try { const v = new URLSearchParams(globalThis.location?.search || '').get('vinter'); if (v !== null) forcedWinter = v !== '0'; } catch { }
export function setWinter(on) { forcedWinter = on == null ? null : !!on; } // for the tests
export function isWinter(date = new Date()) {
  if (forcedWinter !== null) return forcedWinter;
  const s = SAVE.settings.season; if (s === 'vinter') return true; if (s === 'sommer') return false;
  return date.getMonth() === 11 || date.getMonth() < 2;
}
export const isChristmas = () => isWinter() && santaSeason();

// Snow in the air: a box of flakes that goes with the camera, each falling and swaying at its own pace. The graphics card moves them, so it is
// one draw call and no work in JavaScript.
export function createSnowfall(T, scene, n = 760) {
  const pos = new Float32Array(n * 3), k = new Float32Array(n), r = seeded(24);
  for (let i = 0; i < n; i++) { pos[i * 3] = r(); pos[i * 3 + 1] = r(); pos[i * 3 + 2] = r(); k[i] = r(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('k', new T.BufferAttribute(k, 1));
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, at: { value: new T.Vector3() }, res: { value: 800 }, light: { value: 1 } },
    vertexShader: `attribute float k; uniform float t, res; uniform vec3 at; varying float a;
      void main(){ vec3 box = vec3(44., 19., 44.), p = position * box; p.y -= t * (1.1 + k * 1.1); p.x += sin(t * .6 + k * 40.) * .8 + t * .3; p.z += cos(t * .5 + k * 31.) * .7;
        p = mod(p - at, box) - box * .5 + at; vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q;
        gl_PointSize = min(26., (.11 + k * .1) * res * .5 * projectionMatrix[1][1] / max(.1, -q.z)); a = smoothstep(1.5, 5., -q.z) * smoothstep(-.1, .25, p.y); }`,
    fragmentShader: `uniform float light; varying float a; void main(){ float d = length(gl_PointCoord - .5); float s = smoothstep(.5, .12, d) * a; if (s < .02) discard; gl_FragColor = vec4(vec3(light), s * .92);
      #include <colorspace_fragment>
    }`,
  });
  const snow = new T.Points(g, m); snow.name = 'snø'; snow.frustumCulled = false; snow.renderOrder = 5; snow.visible = false; snow.raycast = () => { }; scene.add(snow);
  const dir = new T.Vector3();
  return {
    snow,
    step(time, camera, on, resY, light = 1) {
      snow.visible = !!on; if (!on) return; camera.getWorldDirection(dir);
      const u = m.uniforms; u.t.value = time; u.at.value.set(camera.position.x + dir.x * 16, 9.4, camera.position.z + dir.z * 16); u.res.value = resY; u.light.value = light;
    },
  };
}
