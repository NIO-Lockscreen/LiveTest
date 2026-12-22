// All the small things that fly about (22 December 2026): dust and snow from the wheels, water from the fire engine, stars, hearts and the
// treats a ride throws when it uses its power. One cloud of points with one picture sheet, so however many there are it is a single draw call.
const CELLS = ['puff', 'star', 'heart', 'drop', 'flake', 'spark', 'ring', 'ball', '🐟', '🦴', '🌸', '🪙', '🌽', '🧸', '🎁', '🎵', '🕸️', '⚡', '🍪', '🍓', '🔥', '🌈', '🎈', '❤️', '⭐', '💧', '🦋', '🍼', '🌾', '💎', '🍎', '✨', '🐥', '🛁', 'bubble'];
export function createFx(T, scene, max = 420) {
  const S = 64, COLS = 8, ROWS = 5, c = document.createElement('canvas'); c.width = COLS * S; c.height = ROWS * S; const q = c.getContext('2d'); q.textAlign = 'center'; q.textBaseline = 'middle';
  CELLS.forEach((k, i) => {
    q.save(); q.translate((i % COLS + .5) * S, (Math.floor(i / COLS) + .5) * S); q.fillStyle = q.strokeStyle = '#fff'; q.lineCap = 'round';
    const soft = (r, a) => { const g = q.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.5, `rgba(255,255,255,${a * .6})`); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(-r, -r, 2 * r, 2 * r); };
    if (k === 'puff') soft(30, .95);
    else if (k === 'spark') { soft(30, .5); q.lineWidth = 5; for (const a of [0, Math.PI / 2]) { q.rotate(a); q.beginPath(); q.moveTo(-26, 0); q.lineTo(26, 0); q.stroke(); } }
    else if (k === 'star') { q.beginPath(); for (let j = 0; j < 10; j++) { const a = j / 10 * Math.PI * 2 - Math.PI / 2, r = j % 2 ? 12 : 28; q[j ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } q.closePath(); q.fill(); }
    else if (k === 'heart') { q.beginPath(); q.moveTo(0, 24); q.bezierCurveTo(-40, -4, -20, -34, 0, -12); q.bezierCurveTo(20, -34, 40, -4, 0, 24); q.fill(); }
    else if (k === 'drop') { q.beginPath(); q.moveTo(0, -26); q.quadraticCurveTo(20, 4, 14, 14); q.arc(0, 12, 15, .2, Math.PI - .2); q.quadraticCurveTo(-20, 4, 0, -26); q.fill(); }
    else if (k === 'flake') { q.lineWidth = 4; for (let j = 0; j < 6; j++) { q.rotate(Math.PI / 3); q.beginPath(); q.moveTo(0, 0); q.lineTo(0, -26); q.moveTo(-8, -20); q.lineTo(0, -13); q.lineTo(8, -20); q.stroke(); } }
    else if (k === 'ring') { q.lineWidth = 6; q.beginPath(); q.arc(0, 0, 24, 0, 7); q.stroke(); }
    else if (k === 'bubble') { q.lineWidth = 3; q.globalAlpha = .9; q.beginPath(); q.arc(0, 0, 25, 0, 7); q.stroke(); q.globalAlpha = .16; q.fill(); q.globalAlpha = 1; q.lineWidth = 5; q.beginPath(); q.arc(0, 0, 17, Math.PI * 1.08, Math.PI * 1.42); q.stroke(); }
    else if (k === 'ball') { q.beginPath(); q.arc(0, 0, 26, 0, 7); q.fill(); q.fillStyle = 'rgba(150,190,225,.5)'; q.beginPath(); q.arc(4, 8, 20, 0, 7); q.fill(); q.fillStyle = '#fff'; q.beginPath(); q.arc(-3, -3, 21, 0, 7); q.fill(); }
    else { q.font = '50px sans-serif'; q.fillText(k, 0, 4); }
    q.restore();
  });
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = T.LinearFilter;
  const pos = new Float32Array(max * 3), col = new Float32Array(max * 4), aux = new Float32Array(max * 2), g = new T.BufferGeometry();
  const at = (n, a, k) => { const b = new T.BufferAttribute(a, k); b.setUsage(T.DynamicDrawUsage); g.setAttribute(n, b); return b; }, A = [at('position', pos, 3), at('tint', col, 4), at('aux', aux, 2)];
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { map: { value: map }, res: { value: 800 }, light: { value: 1 } },
    vertexShader: 'attribute vec4 tint; attribute vec2 aux; uniform float res; varying vec4 vT; varying float vC; void main(){ vT = tint; vC = aux.y; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = aux.x * res * .5 * projectionMatrix[1][1] / max(.1, -p.z); }',
    fragmentShader: `uniform sampler2D map; uniform float light; varying vec4 vT; varying float vC; void main(){ vec2 u = (vec2(mod(vC, ${COLS}.), floor(vC / ${COLS}.)) + clamp(gl_PointCoord, .02, .98)) / vec2(${COLS}., ${ROWS}.); vec4 t = texture2D(map, vec2(u.x, 1. - u.y)); if (t.a * vT.a < .02) discard; gl_FragColor = vec4(t.rgb * vT.rgb * light, t.a * vT.a);
      #include <colorspace_fragment>
    }`,
  });
  const cloud = new T.Points(g, mat); cloud.name = 'fx'; cloud.frustumCulled = false; cloud.renderOrder = 4; cloud.raycast = () => { }; cloud.visible = false; scene.add(cloud);
  const live = [], pool = [], C = new T.Color(), rnd = k => (Math.random() * 2 - 1) * k;
  return {
    cloud, get count() { return live.length; },
    // Throw n of a kind from a point: v the way they go, spread how much they scatter, g their fall, grow how they swell, floor whether they bounce.
    emit(kind, x, y, z, { n = 1, v = [0, 0, 0], spread = 1, at: around = 0, life = 1, size = .3, grow = 0, g: fall = 0, drag = 0, colour = '#ffffff', alpha = 1, bounce = false } = {}) {
      const cell = Math.max(0, CELLS.indexOf(kind)); C.set(colour);
      for (let i = 0; i < n; i++) {
        const p = live.length < max ? pool.pop() || {} : live.shift(), k = .7 + Math.random() * .6;
        p.x = x + rnd(around); p.y = y + rnd(around); p.z = z + rnd(around); p.vx = v[0] + rnd(spread); p.vy = v[1] + rnd(spread); p.vz = v[2] + rnd(spread); p.t = 0; p.life = life * k; p.size = size * k; p.grow = grow; p.g = fall; p.drag = drag; p.r = C.r; p.gr = C.g; p.b = C.b; p.a = alpha; p.cell = cell; p.bounce = bounce; live.push(p);
      }
    },
    step(dt, resY, light = 1) {
      if (!live.length) { cloud.visible = false; return; }
      let k = 0; for (let i = 0; i < live.length; i++) { const p = live[i]; p.t += dt; if (p.t >= p.life) { pool.push(p); continue; } live[k++] = p; } live.length = k;
      for (let i = 0; i < k; i++) {
        const p = live[i], f = p.t / p.life, d = Math.exp(-p.drag * dt); p.vy -= p.g * dt; p.vx *= d; p.vy *= d; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.bounce && p.y < .1 && p.vy < 0) { p.y = .1; p.vy *= -.45; }
        pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; col[i * 4] = p.r; col[i * 4 + 1] = p.gr; col[i * 4 + 2] = p.b; col[i * 4 + 3] = p.a * Math.min(1, f * 12) * (f > .6 ? (1 - f) / .4 : 1); aux[i * 2] = p.size * (1 + p.grow * f); aux[i * 2 + 1] = p.cell;
      }
      for (const a of A) { a.clearUpdateRanges(); a.addUpdateRange(0, k * a.itemSize); a.needsUpdate = true; } g.setDrawRange(0, k); mat.uniforms.res.value = resY; mat.uniforms.light.value = light; cloud.visible = k > 0;
    },
    clear() { while (live.length) pool.push(live.pop()); cloud.visible = false; },
  };
}
