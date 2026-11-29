// Painting (28 November 2026): an easel at home and in the kindergarten. A sheet of paper, paint pots in ten colours and a rainbow brush,
// a thin and a fat brush, stamps (a star, a heart, a flower, a sun), a paint bucket that fills an area (🪣), a rubber, NY for a clean sheet
// and FERDIG when the picture is done. The picture is kept (the last five, small): they hang on the wall at home, the newest on the easel.
import { $, el, clamp } from './util.js';

const COLOURS = ['#1c1c22', '#e5373a', '#ff8a2c', '#ffd23a', '#5ccf66', '#2f9e5a', '#41a7f4', '#3b4fd6', '#b06ad9', '#ff7aa8', '#8a5a3b', 'rainbow'];
const STAMPS = ['⭐', '❤️', '🌸', '☀️', '🐥', '🚗'];
const PW = 800, PH = 600; // the paper, in pixels

export function createPainter() {
  let wrap = null, cv = null, q = null, colour = COLOURS[1], size = 14, tool = 'brush', stamp = STAMPS[0], resolve = null, hue = 0, drawing = null, dirty = false;
  function build() {
    wrap = el('div', 'paintwrap hidden'); document.body.appendChild(wrap);
    const top = el('div', 'painttop'); wrap.appendChild(top);
    top.appendChild(el('div', 'painttitle', '🎨 MAL ET BILDE'));
    const bNew = el('button', 'btn grey', '🧻 NY'), bDone = el('button', 'btn', 'FERDIG ✓'), bX = el('button', 'x', '✕');
    top.append(bNew, bDone); wrap.appendChild(bX);
    const paper = el('div', 'paper'); wrap.appendChild(paper);
    cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; paper.appendChild(cv); q = cv.getContext('2d');
    const bar = el('div', 'paintbar'); wrap.appendChild(bar);
    const pots = COLOURS.map(c => { const b = el('button', 'pot'); b.style.background = c === 'rainbow' ? 'conic-gradient(red,orange,yellow,lime,cyan,blue,violet,red)' : c; b.onclick = () => { sfx.pop(); colour = c; if (tool === 'rubber') tool = 'brush'; mark(); }; bar.appendChild(b); return [c, b]; });  // a colour keeps the brush, stamp or bucket
    const sizes = [[7, '•'], [18, '●'], [34, '⬤']].map(([s, t]) => { const b = el('button', 'tool', t); b.onclick = () => { sfx.tap(); size = s; if (tool === 'stamp' || tool === 'fill') tool = 'brush'; mark(); }; bar.appendChild(b); return [s, b]; });
    const stampBtns = STAMPS.map(s => { const b = el('button', 'tool', s); b.onclick = () => { sfx.tap(); tool = 'stamp'; stamp = s; mark(); }; bar.appendChild(b); return [s, b]; });
    const bucket = el('button', 'tool', '🪣'); bucket.onclick = () => { sfx.tap(); tool = 'fill'; mark(); }; bar.appendChild(bucket);
    const rub = el('button', 'tool', '🧽'); rub.onclick = () => { sfx.tap(); tool = 'rubber'; mark(); }; bar.appendChild(rub);
    function mark() {
      for (const [c, b] of pots) b.classList.toggle('on', tool !== 'rubber' && c === colour);
      for (const [s, b] of sizes) b.classList.toggle('on', (tool === 'brush' || tool === 'rubber') && s === size);
      for (const [s, b] of stampBtns) b.classList.toggle('on', tool === 'stamp' && s === stamp);
      rub.classList.toggle('on', tool === 'rubber'); bucket.classList.toggle('on', tool === 'fill');
    }
    mark();
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * PW, (e.clientY - r.top) / r.height * PH]; };
    const ink = () => tool === 'rubber' ? '#ffffff' : colour === 'rainbow' ? `hsl(${hue % 360},90%,55%)` : colour;
    cv.addEventListener('pointerdown', e => {
      e.preventDefault(); cv.setPointerCapture?.(e.pointerId); const [x, y] = at(e); dirty = true;
      if (tool === 'stamp') { q.font = `${size * 4 + 40}px sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(stamp, x, y); sfx.pop(); return; }
      if (tool === 'fill') { const c = ink(); hue += 47; if (fill(x, y, c)) sfx.splash(); else sfx.tap(); return; }
      drawing = { x, y, mx: x, my: y }; q.fillStyle = ink(); q.beginPath(); q.arc(x, y, (tool === 'rubber' ? size * 1.6 : size) / 2, 0, Math.PI * 2); q.fill();
    });
    cv.addEventListener('pointermove', e => {
      if (!drawing) return; const [x, y] = at(e), d = drawing;
      if (Math.hypot(x - d.x, y - d.y) < 2) return;
      hue += Math.hypot(x - d.x, y - d.y) * .6;
      const now = performance.now(); if (now - (d.sound || 0) > 120) { d.sound = now; sfx.brush(); }
      q.strokeStyle = ink(); q.lineWidth = tool === 'rubber' ? size * 1.6 : size; q.lineCap = q.lineJoin = 'round';
      const mx = (d.x + x) / 2, my = (d.y + y) / 2; q.beginPath(); q.moveTo(d.mx, d.my); q.quadraticCurveTo(d.x, d.y, mx, my); q.stroke();
      Object.assign(d, { x, y, mx, my });
    });
    for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => { drawing = null; });
    bNew.onclick = () => { sfx.whoosh(); clear(); };
    bDone.onclick = () => { sfx.sparkle(); finish(true); };
    bX.onclick = () => { sfx.tap(); finish(false); };
  }
  // The paint bucket: the area of one colour under the finger (and the soft edge round it) turns the new colour. A scanline flood fill
  // on the pixels; colours close to the one tapped count as the same, so a brushed area fills right up to the lines.
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); probe.canvas.width = probe.canvas.height = 1;
  function rgbOf(css) { probe.clearRect(0, 0, 1, 1); probe.fillStyle = css; probe.fillRect(0, 0, 1, 1); return probe.getImageData(0, 0, 1, 1).data; }
  function fill(fx, fy, css) {
    const x0 = Math.floor(fx), y0 = Math.floor(fy); if (x0 < 0 || y0 < 0 || x0 >= PW || y0 >= PH) return false;
    const img = q.getImageData(0, 0, PW, PH), d = img.data, at = (y0 * PW + x0) * 4, [r0, g0, b0] = [d[at], d[at + 1], d[at + 2]], [r1, g1, b1] = rgbOf(css);
    if (Math.abs(r0 - r1) + Math.abs(g0 - g1) + Math.abs(b0 - b1) < 12) return false; // it is that colour already
    const TOL = 70, done = new Uint8Array(PW * PH);
    const same = p => !done[p] && Math.abs(d[p * 4] - r0) + Math.abs(d[p * 4 + 1] - g0) + Math.abs(d[p * 4 + 2] - b0) <= TOL;
    const set = p => { done[p] = 1; d[p * 4] = r1; d[p * 4 + 1] = g1; d[p * 4 + 2] = b1; d[p * 4 + 3] = 255; };
    const stack = [y0 * PW + x0];
    while (stack.length) {
      const p = stack.pop(); if (!same(p)) continue;
      const y = Math.floor(p / PW); let l = p, r = p; const row0 = y * PW, row1 = row0 + PW - 1;
      while (l > row0 && same(l - 1)) l--; while (r < row1 && same(r + 1)) r++;
      for (let i = l; i <= r; i++) { set(i); if (y > 0 && same(i - PW)) stack.push(i - PW); if (y < PH - 1 && same(i + PW)) stack.push(i + PW); }
    }
    // One pixel more all round, over the soft edge of the lines, so no pale rim is left between the fill and the line.
    const grow = []; for (let p = 0; p < done.length; p++) { if (done[p]) continue; const x = p % PW; if ((x > 0 && done[p - 1] === 1) || (x < PW - 1 && done[p + 1] === 1) || (p >= PW && done[p - PW] === 1) || (p < done.length - PW && done[p + PW] === 1)) grow.push(p); }
    for (const p of grow) { d[p * 4] = r1; d[p * 4 + 1] = g1; d[p * 4 + 2] = b1; d[p * 4 + 3] = 255; }
    q.putImageData(img, 0, 0); return true;
  }
  function clear() { q.fillStyle = '#ffffff'; q.fillRect(0, 0, PW, PH); dirty = false; }
  function finish(keep) {
    if (!resolve) return; const r = resolve; resolve = null; wrap.classList.add('hidden'); $('hud').classList.remove('hidden');
    if (!keep || !dirty) { r(null); return; }
    const small = document.createElement('canvas'); small.width = 400; small.height = 300; small.getContext('2d').drawImage(cv, 0, 0, 400, 300);
    r(small.toDataURL('image/jpeg', .78));
  }
  // Paint a picture: resolves with the picture (a small JPEG data URL), or null.
  function open() {
    if (!wrap) build();
    clear(); hue = 0; wrap.classList.remove('hidden'); $('hud').classList.add('hidden');
    return new Promise(r => { resolve = r; });
  }
  return { open, get open_() { return !!resolve; } };
}

// A picture as a texture, for a frame on the wall or the easel.
export function paintingTexture(T, url) {
  const tex = new T.Texture(); tex.colorSpace = T.SRGBColorSpace;
  const img = new Image(); img.onload = () => { tex.image = img; tex.needsUpdate = true; }; img.src = url;
  return tex;
}
