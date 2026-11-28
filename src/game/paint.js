// Painting (28 November 2026): an easel at home and in the kindergarten. A sheet of paper, paint pots in ten colours and a rainbow brush,
// a thin and a fat brush, stamps (a star, a heart, a flower, a sun), a rubber, NY for a clean sheet and FERDIG when the picture is done.
// The picture is kept (the last four, small) and hangs on the wall at home and on the easel.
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
    const pots = COLOURS.map(c => { const b = el('button', 'pot'); b.style.background = c === 'rainbow' ? 'conic-gradient(red,orange,yellow,lime,cyan,blue,violet,red)' : c; b.onclick = () => { sfx.pop(); colour = c; if (tool !== 'brush' && tool !== 'stamp') tool = 'brush'; mark(); }; bar.appendChild(b); return [c, b]; });
    const sizes = [[7, '•'], [18, '●'], [34, '⬤']].map(([s, t]) => { const b = el('button', 'tool', t); b.onclick = () => { sfx.tap(); size = s; if (tool === 'stamp') tool = 'brush'; mark(); }; bar.appendChild(b); return [s, b]; });
    const stampBtns = STAMPS.map(s => { const b = el('button', 'tool', s); b.onclick = () => { sfx.tap(); tool = 'stamp'; stamp = s; mark(); }; bar.appendChild(b); return [s, b]; });
    const rub = el('button', 'tool', '🧽'); rub.onclick = () => { sfx.tap(); tool = 'rubber'; mark(); }; bar.appendChild(rub);
    function mark() {
      for (const [c, b] of pots) b.classList.toggle('on', tool !== 'rubber' && c === colour);
      for (const [s, b] of sizes) b.classList.toggle('on', tool !== 'stamp' && s === size);
      for (const [s, b] of stampBtns) b.classList.toggle('on', tool === 'stamp' && s === stamp);
      rub.classList.toggle('on', tool === 'rubber');
    }
    mark();
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * PW, (e.clientY - r.top) / r.height * PH]; };
    const ink = () => tool === 'rubber' ? '#ffffff' : colour === 'rainbow' ? `hsl(${hue % 360},90%,55%)` : colour;
    cv.addEventListener('pointerdown', e => {
      e.preventDefault(); cv.setPointerCapture?.(e.pointerId); const [x, y] = at(e); dirty = true;
      if (tool === 'stamp') { q.font = `${size * 4 + 40}px sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(stamp, x, y); sfx.pop(); return; }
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
