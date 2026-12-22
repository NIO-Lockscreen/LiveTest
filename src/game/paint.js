// Painting (28 November 2026; made easier for small hands 22 December 2026): an easel at home and in the kindergarten.
// First she picks a sheet: a blank one, or a drawing to colour in (paint-sheets.js). Then a big sheet of paper with the colours down one side
// and the tools down the other, each with its word: PENSEL, FYLL (one tap colours a whole field), STEMPEL and VISK. Under the paper are only the
// choices that belong to the tool in her hand (three sizes, or the stamps). What makes it forgiving:
//  - ANGRE takes back the last thing, again and again, a new sheet too, so nothing is ever lost by a tap in the wrong place;
//  - closing with the cross keeps the picture as FERDIG does; only an empty sheet is thrown away;
//  - every finger draws its own line, so a thumb on the edge does not make the line jump across the paper; a resting palm draws nothing;
//    and once an Apple Pencil has been used on the picture, only the pencil draws;
//  - the lines of a drawing lie on top, so she cannot paint over them, and the bucket does not run out through a small gap in a line she drew;
//  - a stamp can be dragged into place before she lets go.
// The picture is kept (the last five, small): they hang on the wall at home, the newest on the easel.
import { $, el, clamp } from './util.js';

const COLOURS = ['#e5373a', '#ff8a2c', '#ffd23a', '#5ccf66', '#2f9e5a', '#41a7f4', '#3b4fd6', '#b06ad9', '#ff7aa8', '#8a5a3b', '#1c1c22', 'rainbow'];
const STAMPS = ['⭐', '❤️', '🌸', '☀️', '🐥', '🚗', '🦄', '🎄'], SIZES = [16, 38, 76];
const PW = SHEET_W, PH = SHEET_H, UNDOS = 14; // the paper in pixels; how many steps back
const RAINBOW = 'conic-gradient(#ff5b5b,#ffb03a,#ffe34a,#6edb6e,#4fd0f0,#5a7bff,#c06af0,#ff5b5b)';
const svg = (d, w = 3) => `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

export function createPainter() {
  let wrap = null, cv = null, q = null, ov = null, oq = null, colour = COLOURS[0], size = SIZES[1], tool = 'brush', stamp = STAMPS[0], resolve = null, hue = 0, dirty = false, sheet = null, penOnly = false, mark = null, idle = 0, since = 0;
  const strokes = new Map(), history = [];
  const layer = () => { const c = document.createElement('canvas'); c.width = PW; c.height = PH; return c; };

  // ---- Undo: a copy of the paper before each change ----
  const spare = [];
  function remember() {
    const c = spare.pop() || (history.length >= UNDOS ? history.shift().c : layer()); c.getContext('2d').drawImage(cv, 0, 0);
    history.push({ c, sheet, dirty }); wrap.querySelector('.undo').disabled = false;
  }
  function undo() {
    const h = history.pop(); if (!h) return; strokes.clear();
    q.drawImage(h.c, 0, 0); if (h.sheet !== sheet) outline(h.sheet); dirty = h.dirty; spare.push(h.c); wrap.querySelector('.undo').disabled = !history.length;
  }
  function outline(s) { sheet = s; oq.clearRect(0, 0, PW, PH); if (s) { oq.save(); s.draw(oq); oq.restore(); } }
  function blank() { q.fillStyle = '#ffffff'; q.fillRect(0, 0, PW, PH); }

  function build() {
    wrap = el('div', 'paintwrap hidden'); document.body.appendChild(wrap);
    const top = el('div', 'painttop'); wrap.appendChild(top);
    const bUndo = el('button', 'btn sky undo', svg('M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3') + '<span>ANGRE</span>'), bNew = el('button', 'btn grey', '<i>📄</i><span>NYTT ARK</span>'), bDone = el('button', 'btn done', '<span>FERDIG</span>' + svg('M5 13l5 5L20 7', 3.4));
    const bX = el('button', 'x', svg('M6 6l12 12M18 6L6 18')); bX.setAttribute('aria-label', 'Lukk');
    top.append(bUndo, bNew, bDone, bX);
    const mid = el('div', 'paintmid'); wrap.appendChild(mid);
    const potBox = el('div', 'paintpots'), paper = el('div', 'paper'), toolBox = el('div', 'painttools'); mid.append(potBox, paper, toolBox);
    cv = layer(); q = cv.getContext('2d', { willReadFrequently: false }); ov = layer(); ov.className = 'lines'; oq = ov.getContext('2d'); paper.append(cv, ov, el('div', 'painthint', '<i>👆</i> TEGN MED FINGEREN'));
    const sub = el('div', 'paintsub'); wrap.appendChild(sub);
    // The colours. A colour keeps the tool; with the rubber or a stamp in her hand it goes back to the brush.
    const pots = COLOURS.map(c => { const b = el('button', 'pot'); b.style.background = c === 'rainbow' ? RAINBOW : c; b.onclick = () => { sfx.pop(); colour = c; if (tool === 'rubber' || tool === 'stamp') tool = 'brush'; mark(); }; potBox.appendChild(b); return [c, b]; });
    const tools = [['brush', '🖌️', 'PENSEL'], ['fill', '🪣', 'FYLL'], ['stamp', '', 'STEMPEL'], ['rubber', '🧽', 'VISK']].map(([id, e, w]) => { const b = el('button', 'tool ' + id, `<i>${e}</i><small>${w}</small>`); b.onclick = () => { sfx.tap(); tool = id; mark(); }; toolBox.appendChild(b); return [id, b]; });
    const sizeBtns = SIZES.map((s, i) => { const b = el('button', 'opt size', `<i style="width:${12 + i * 13}px;height:${12 + i * 13}px"></i>`); b.setAttribute('aria-label', ['Tynn', 'Middels', 'Tykk'][i]); b.onclick = () => { sfx.tap(); size = s; mark(); }; return [s, b]; });
    const stampBtns = STAMPS.map(s => { const b = el('button', 'opt', s); b.onclick = () => { sfx.pop(); stamp = s; mark(); }; return [s, b]; });
    const fillTip = el('div', 'filltip', '👆 TRYKK DER DU VIL HA FARGE');
    mark = () => {
      const css = colour === 'rainbow' ? RAINBOW : colour;
      for (const [c, b] of pots) b.classList.toggle('on', (tool === 'brush' || tool === 'fill') && c === colour);
      for (const [id, b] of tools) { b.classList.toggle('on', id === tool); if (id === 'stamp') b.firstChild.textContent = stamp; b.style.setProperty('--ink', css); }
      for (const [s, b] of sizeBtns) { b.classList.toggle('on', s === size); b.firstChild.style.background = tool === 'rubber' ? '#ffffff' : tool === 'stamp' ? '#b9a58a' : css; }
      for (const [s, b] of stampBtns) b.classList.toggle('on', s === stamp);
      sub.replaceChildren(...(tool === 'fill' ? [fillTip] : [...(tool === 'stamp' ? stampBtns : []), ...sizeBtns].map(x => x[1])));
      paper.dataset.tool = tool;
    };
    mark();
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * PW, (e.clientY - r.top) / r.height * PH]; };
    const ink = () => tool === 'rubber' ? '#ffffff' : colour === 'rainbow' ? `hsl(${hue % 360},90%,55%)` : colour;
    const width = () => tool === 'rubber' ? size * 1.7 : size;
    const drawStamp = (s, x, y) => { q.font = `${s.size * 2.2 + 70}px sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(s.stamp, x, y); };
    const down = e => {
      e.preventDefault(); if (penOnly && e.pointerType !== 'pen') return; if (e.pointerType === 'pen') penOnly = true;
      if (e.pointerType === 'touch' && Math.max(e.width || 0, e.height || 0) > 90) return; // a palm
      paper.setPointerCapture?.(e.pointerId); const [x, y] = at(e); quiet();
      if (tool === 'fill') { if (strokes.size) return; const c = ink(); hue += 47; remember(); if (fill(x, y, c)) { dirty = true; sfx.splash(); splash(e, c); } else { undo(); sfx.tap(); } return; }
      if (tool === 'stamp' && strokes.size) return;
      if (!strokes.size || performance.now() - since > 300) { remember(); since = performance.now(); } // fingers set down together are one step back
      dirty = true;
      if (tool === 'stamp') { const s = { stamp, size, base: history[history.length - 1].c }; strokes.set(e.pointerId, s); drawStamp(s, x, y); sfx.pop(); return; }
      strokes.set(e.pointerId, { x, y, mx: x, my: y }); q.fillStyle = ink(); q.beginPath(); q.arc(x, y, width() / 2, 0, Math.PI * 2); q.fill();
    };
    const lineTo = (d, x, y) => {
      const step = Math.hypot(x - d.x, y - d.y); if (step < 2.5) return; hue += step * .4;
      q.strokeStyle = ink(); q.lineWidth = width(); q.lineCap = q.lineJoin = 'round';
      const mx = (d.x + x) / 2, my = (d.y + y) / 2; q.beginPath(); q.moveTo(d.mx, d.my); q.quadraticCurveTo(d.x, d.y, mx, my); q.stroke();
      d.x = x; d.y = y; d.mx = mx; d.my = my;
    };
    const move = e => {
      const d = strokes.get(e.pointerId); if (!d) return; e.preventDefault();
      if (d.stamp) { const [x, y] = at(e); q.drawImage(d.base, 0, 0); drawStamp(d, x, y); return; } // held: it follows the finger until she lets go
      const list = e.getCoalescedEvents?.() || []; for (const c of list.length ? list : [e]) { const [x, y] = at(c); lineTo(d, x, y); } // every point the finger passed, so a quick curve stays round
      const now = performance.now(); if (now - (d.sound || 0) > 120) { d.sound = now; sfx.brush(); }
    };
    const up = e => { const d = strokes.get(e.pointerId); if (!d) return; strokes.delete(e.pointerId); if (!d.stamp) { q.strokeStyle = ink(); q.lineWidth = width(); q.lineCap = 'round'; q.beginPath(); q.moveTo(d.mx, d.my); q.lineTo(d.x, d.y); q.stroke(); } };
    paper.addEventListener('pointerdown', down); paper.addEventListener('pointermove', move);
    for (const ev of ['pointerup', 'pointercancel']) paper.addEventListener(ev, up);
    bUndo.onclick = () => { sfx.whoosh(); undo(); };
    bNew.onclick = () => { sfx.tap(); choose(true); };
    bDone.onclick = () => { sfx.sparkle(); finish(); };
    bX.onclick = () => { sfx.tap(); finish(); };
  }
  // A ring that spreads where the bucket poured, so she sees that the tap counted.
  function splash(e, css) { const d = el('div', 'pour'); d.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;border-color:${css}`; wrap.appendChild(d); setTimeout(() => d.remove(), 500); }
  // Nothing drawn yet after a few seconds: a finger shows what to do.
  function quiet(ms = 0) { clearTimeout(idle); const h = wrap.querySelector('.painthint'); h.classList.remove('on'); if (ms) idle = setTimeout(() => h.classList.add('on'), ms); }

  // ---- Choosing a sheet: a blank one or a drawing to colour in ----
  function choose(back) {
    wrap.querySelector('.paintpick')?.remove();
    const pickBox = el('div', 'paintpick'), grid = el('div', 'sheets'); pickBox.append(el('div', 'painttitle', 'VELG ET ARK'), grid); wrap.appendChild(pickBox);
    const close = () => pickBox.remove();
    for (const s of [null, ...SHEETS]) {
      const b = el('button', 'sheet'), c = document.createElement('canvas'); c.width = 300; c.height = 225; b.append(c, el('span', '', s ? s.name : 'BLANKT ARK')); b.dataset.sheet = s ? s.id : 'blank';
      if (s) { const g = c.getContext('2d'); g.scale(.25, .25); s.draw(g); }
      b.onclick = () => { sfx.pop(); if (back) remember(); blank(); outline(s); dirty = false; if (s) { tool = 'fill'; } else if (tool === 'fill') tool = 'brush'; mark(); close(); if (!s) quiet(3500); };
      grid.appendChild(b);
    }
    if (back) { const x = el('button', 'x', svg('M6 6l12 12M18 6L6 18')); x.setAttribute('aria-label', 'Lukk'); x.onclick = () => { sfx.tap(); close(); }; pickBox.appendChild(x); }
  }

  // ---- The bucket: the field under the finger turns the new colour ----
  // The field is all that has the colour tapped (or nearly) and is not a line of the drawing. A line she drew herself often has a small gap;
  // so that the colour does not run out over the whole sheet, the walls are first made GAP pixels thicker, the field is found inside them, and
  // then grown back out to the lines, into every corner that leads nowhere else (and one pixel under their soft edge: no pale rim is left).
  // The lines of a drawing to colour in have no gaps, so there the walls hardly grow at all.
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); probe.canvas.width = probe.canvas.height = 1;
  function rgbOf(css) { probe.clearRect(0, 0, 1, 1); probe.fillStyle = css; probe.fillRect(0, 0, 1, 1); return probe.getImageData(0, 0, 1, 1).data; }
  function fill(fx, fy, css) {
    const x0 = Math.floor(fx), y0 = Math.floor(fy), N = PW * PH, GAP = sheet ? 2 : 11; if (x0 < 0 || y0 < 0 || x0 >= PW || y0 >= PH) return false;
    const img = q.getImageData(0, 0, PW, PH), d = img.data, line = sheet ? oq.getImageData(0, 0, PW, PH).data : null, [r1, g1, b1] = rgbOf(css);
    const isLine = p => line && line[p * 4 + 3] > 110;
    let start = y0 * PW + x0;
    if (isLine(start)) { let best = -1, bd = 1e9; for (let j = -26; j <= 26; j += 2) for (let i = -26; i <= 26; i += 2) { const x = x0 + i, y = y0 + j; if (x < 0 || y < 0 || x >= PW || y >= PH) continue; const p = y * PW + x, k = i * i + j * j; if (k < bd && !isLine(p)) { bd = k; best = p; } } if (best < 0) return false; start = best; } // on a line: the field beside it
    const r0 = d[start * 4], g0 = d[start * 4 + 1], b0 = d[start * 4 + 2], TOL = 70;
    if (Math.abs(r0 - r1) + Math.abs(g0 - g1) + Math.abs(b0 - b1) < 12) return false; // it is that colour already
    const open = new Uint8Array(N); for (let p = 0, i = 0; p < N; p++, i += 4) open[p] = Math.abs(d[i] - r0) + Math.abs(d[i + 1] - g0) + Math.abs(d[i + 2] - b0) <= TOL && !(line && line[i + 3] > 110) ? 1 : 0;
    // how far each pixel is from the nearest wall (in steps, no further than GAP + 1): two sweeps over the paper
    const far = new Uint8Array(N), M = GAP + 1;
    for (let p = 0; p < N; p++) { if (!open[p]) continue; const x = p % PW; far[p] = Math.min(M, 1 + (x ? far[p - 1] : M), 1 + (p >= PW ? far[p - PW] : M)); }
    for (let p = N - 1; p >= 0; p--) { if (!far[p]) continue; const x = p % PW; far[p] = Math.min(far[p], 1 + (x < PW - 1 ? far[p + 1] : M), 1 + (p < N - PW ? far[p + PW] : M)); }
    const flood = (from, ok) => {
      const seen = new Uint8Array(N), stack = [from]; let n = 0;
      while (stack.length) {
        const p = stack.pop(); if (seen[p] || !ok(p)) continue;
        const row0 = p - p % PW, row1 = row0 + PW - 1; let l = p, r = p; while (l > row0 && !seen[l - 1] && ok(l - 1)) l--; while (r < row1 && !seen[r + 1] && ok(r + 1)) r++;
        for (let i = l; i <= r; i++) { seen[i] = 1; n++; if (row0 && !seen[i - PW] && ok(i - PW)) stack.push(i - PW); if (row0 < N - PW && !seen[i + PW] && ok(i + PW)) stack.push(i + PW); }
      }
      return { seen, n };
    };
    // a place inside the thicker walls near the tap; a field too narrow for that is filled as it is
    let inner = far[start] > GAP ? start : -1;
    if (inner < 0) for (let k = 1; k <= GAP + 3 && inner < 0; k++) for (const [i, j] of [[k, 0], [-k, 0], [0, k], [0, -k], [k, k], [-k, -k], [k, -k], [-k, k]]) { const p = start + i + j * PW; if (p >= 0 && p < N && far[p] > GAP) { inner = p; break; } }
    let field;
    if (inner >= 0) {
      field = flood(inner, p => far[p] > GAP).seen; let edge = []; for (let p = 0; p < N; p++) if (field[p] && far[p] === M) { const x = p % PW; if ((x && !field[p - 1]) || (x < PW - 1 && !field[p + 1]) || (p >= PW && !field[p - PW]) || (p < N - PW && !field[p + PW])) edge.push(p); }
      const round = p => { const x = p % PW; return [x ? p - 1 : -1, x < PW - 1 ? p + 1 : -1, p - PW, p + PW < N ? p + PW : -1]; };
      for (let k = 0; k <= GAP; k++) { const next = []; for (const p of edge) for (const n of round(p)) if (n >= 0 && !field[n] && open[n]) { field[n] = 1; next.push(n); } edge = next; }
      // what is left beside it: a corner that leads nowhere is filled too; a gap that leads out to another field is not
      const seen = new Uint8Array(N);
      for (const e of edge) for (const n0 of round(e)) {
        if (n0 < 0 || field[n0] || seen[n0] || !open[n0]) continue;
        const part = [n0]; let out = false; seen[n0] = 1;
        for (let i = 0; i < part.length; i++) { if (far[part[i]] > GAP) { out = true; break; } for (const n of round(part[i])) if (n >= 0 && open[n] && !field[n] && !seen[n]) { seen[n] = 1; part.push(n); } }
        if (!out) for (const p of part) field[p] = 1;
      }
    } else field = flood(start, p => open[p]).seen;
    const paint = p => { const i = p * 4; d[i] = r1; d[i + 1] = g1; d[i + 2] = b1; d[i + 3] = 255; };
    const rim = []; for (let p = 0; p < N; p++) { if (field[p]) { paint(p); continue; } const x = p % PW; if ((x && field[p - 1]) || (x < PW - 1 && field[p + 1]) || (p >= PW && field[p - PW]) || (p < N - PW && field[p + PW])) rim.push(p); }
    for (const p of rim) paint(p);
    // Under a line of the drawing the colour goes on to its middle, so no white shows along its soft edge.
    if (line) { let edge = rim; const seen = new Uint8Array(N); for (let k = 0; k < 4; k++) { const next = []; for (const p of edge) for (const n of [p - 1, p + 1, p - PW, p + PW]) if (n >= 0 && n < N && !seen[n] && !field[n] && line[n * 4 + 3] > 40) { seen[n] = 1; paint(n); next.push(n); } edge = next; } }
    q.putImageData(img, 0, 0); return true;
  }
  function finish() {
    if (!resolve) return; const r = resolve; resolve = null; quiet(); strokes.clear(); wrap.querySelector('.paintpick')?.remove(); wrap.classList.add('hidden'); $('hud').classList.remove('hidden');
    while (history.length) spare.push(history.pop().c); spare.length = Math.min(spare.length, 2); // the copies are big: let most of them go
    if (!dirty) { r(null); return; }
    const small = document.createElement('canvas'); small.width = 480; small.height = 360; const g = small.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, 480, 360); g.drawImage(ov, 0, 0, 480, 360);
    r(small.toDataURL('image/jpeg', .78));
  }
  // Paint a picture: resolves with the picture (a small JPEG data URL), or null.
  function open(id) {
    if (!wrap) build();
    blank(); outline(null); dirty = false; penOnly = false; hue = 0; wrap.querySelector('.undo').disabled = true; wrap.classList.remove('hidden'); $('hud').classList.add('hidden');
    choose(false); if (id) wrap.querySelector(`[data-sheet="${id}"]`)?.click();
    return new Promise(r => { resolve = r; });
  }
  return { open, undo, get open_() { return !!resolve; }, get steps() { return history.length; } };
}

// A picture as a texture, for a frame on the wall or the easel.
export function paintingTexture(T, url) {
  const tex = new T.Texture(); tex.colorSpace = T.SRGBColorSpace;
  const img = new Image(); img.onload = () => { tex.image = img; tex.needsUpdate = true; }; img.src = url;
  return tex;
}
