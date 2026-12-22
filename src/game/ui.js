// Everything drawn over the 3D world: the clock and counters, the buttons for what is near, speech bubbles over the friends
// (a few words, their babble, and a 🔊 that reads it for her), emotes (❤️ ❗ 💤), toasts, the big unlock card, panels and confetti.
import { $, el, clamp, wait } from './util.js';

export function createUI(engine) {
  const bubbles = $('bubbles'), live = new Set();
  // A bubble over someone (an Actor, or {pos, h}). choices: [{label, cls, fn}] — it stays until one is chosen.
  function talk(who, { name = '', text = '', pitch = 1, choices = null, read = true, ms = null, sound = true, speak = null } = {}) {
    return new Promise(resolve => {
      for (const b of [...live]) if (b.who === who) b.close();
      const node = el('div', 'bubble');
      if (name) node.appendChild(el('span', 'who', name));
      const txt = el('span', 'txt'); node.appendChild(txt);
      if (read && text) { const s = el('button', 'say', '🔊'); s.onclick = e => { e.stopPropagation(); say(text, { force: true }); }; node.appendChild(s); }
      bubbles.appendChild(node);
      const entry = { who, node, close: () => { if (!live.has(entry)) return; live.delete(entry); node.remove(); off(); resolve(null); } };
      let off = () => {};
      live.add(entry);
      // The text appears letter by letter with the babble, as the friends talk.
      let i = 0; const letters = [...text];
      const tick = () => { if (!live.has(entry)) return; i++; txt.textContent = letters.slice(0, i).join(''); if (i < letters.length) setTimeout(tick, 38); };
      if (letters.length) tick();
      // Someone asks her something (there are answers to choose from, or it ends in a question): it is said aloud with the reading help on,
      // in a voice a little like theirs. Anything else is babble, and 🔊 reads it.
      if (read && text && (choices || text.includes('?')) && SAVE.settings.voice !== false && SAVE.settings.readAloud !== false) say(speak || text, { pitch: clamp(pitch, .7, 1.8), rate: .95 });
      else if (sound) babble(text, pitch);
      if (choices) {
        const row = el('div', 'choices');
        for (const c of choices) { const b = el('button', c.cls || '', c.label); b.onclick = e => { e.stopPropagation(); sfx.tap(); live.delete(entry); node.remove(); off(); c.fn?.(); resolve(c.value ?? c.label); }; row.appendChild(b); }
        node.appendChild(row);
        // A tap anywhere outside the bubble closes it (as HADE / NEI). A tap on the world only closes it: she does not walk off as well.
        // A tap on a button (the bag, the clock) closes it and does what the button does.
        const outside = e => {
          if (node.contains(e.target)) return;
          entry.close(); sfx.tap();
          if (e.target === engine.renderer.domElement) { e.stopPropagation(); e.preventDefault(); } // the world never hears of this tap
        };
        const t = setTimeout(() => addEventListener('pointerdown', outside, true), 0); // after the tap that opened it
        off = () => { clearTimeout(t); removeEventListener('pointerdown', outside, true); };
      } else {
        node.onclick = () => entry.close();
        setTimeout(entry.close, ms ?? (1800 + letters.length * 70));
      }
      position(entry);
    });
  }
  function closeTalk() { for (const b of [...live]) b.close(); }
  function anchor(who) { const p = who.pos || who.position || who; return { x: p.x, y: (p.y || 0) + (who.h ?? 1.6) + .35, z: p.z }; }
  function position(entry) {
    const a = anchor(entry.who), s = engine.screen(a.x, a.y, a.z), n = entry.node;
    // Keep the whole bubble on screen and below the clock and counters (its top is at y minus its height).
    const hw = (n.offsetWidth || 200) / 2 + 10, hh = n.offsetHeight || 60;
    n.style.left = clamp(s.x, hw, innerWidth - hw) + 'px'; n.style.top = clamp(s.y, hh + 96, innerHeight - 110) + 'px';
    entry.node.style.display = s.behind ? 'none' : '';
  }
  const emotes = new Set();
  function emote(who, icon, ms = 1600) {
    const node = el('div', 'emote', icon); bubbles.appendChild(node);
    const e = { who, node }; emotes.add(e); position(e);
    setTimeout(() => { emotes.delete(e); node.remove(); }, ms);
  }
  // A word that pops up over a prop she has just used (TRE, BENK …), rises a little and fades: reading in passing.
  function word(who, text, ms = 1900, big = false) {
    for (const e of [...emotes]) if (e.word && e.who.pos?.x === who.pos?.x && e.who.pos?.z === who.pos?.z) { emotes.delete(e); e.node.remove(); }
    const node = el('div', big ? 'wordpop big' : 'wordpop', text); bubbles.appendChild(node);
    const e = { who, node, word: true }; emotes.add(e); position(e);
    setTimeout(() => { emotes.delete(e); node.remove(); }, ms);
  }
  // Floating word labels over the things near Sofia (POSTKASSE, SENG, BIL …): reading in passing.
  const labels = new Map();
  function tickLabels() {
    const s = engine.sofia.pos, seen = new Set();
    if (!engine.input) { for (const [, n] of labels) n.remove(); labels.clear(); return; } // none in a close-up (a meal, a drive)
    for (const it of engine.things) {
      if (!it.sign || (it.when && !it.when())) continue;
      const d = Math.hypot(s.x - it.x, s.z - it.z); if (d > 7.5) continue;
      seen.add(it); let n = labels.get(it);
      if (!n) { n = el('div', 'signlabel', it.sign); bubbles.appendChild(n); labels.set(it, n); }
      const p = engine.screen(it.x, it.h + .5, it.z);
      n.style.left = p.x + 'px'; n.style.top = p.y + 'px'; n.style.opacity = clamp(1.4 - d / 7.5); n.style.display = p.behind ? 'none' : '';
    }
    for (const [it, n] of labels) if (!seen.has(it)) { n.remove(); labels.delete(it); }
  }
  function tick() { for (const b of live) position(b); for (const e of emotes) position(e); tickLabels(); }

  // Buttons for what is near (the nearest first): a picture and a word.
  const actionsEl = $('actions');
  function setActions(list) {
    actionsEl.innerHTML = '';
    for (const a of list) {
      const b = el('button', 'act ' + (a.cls || ''), `<span class="e">${a.emoji || ''}</span>${a.label}`);
      b.onclick = e => { e.stopPropagation(); sfx.tap(); a.fn(); };
      actionsEl.appendChild(b);
    }
  }
  const hintEl = $('hint'); let hintTimer = null;
  function hint(text, ms = 4000) { hintEl.textContent = text; hintEl.classList.remove('hidden'); clearTimeout(hintTimer); if (ms) hintTimer = setTimeout(() => hintEl.classList.add('hidden'), ms); }
  function hideHint() { hintEl.classList.add('hidden'); }

  // The name of the place, big, when the car gets there.
  function arrive(text, ms = 3000) { const a = $('arrive'); a.textContent = text; a.classList.remove('on'); void a.offsetWidth; a.classList.add('on'); clearTimeout(arrive.t); arrive.t = setTimeout(() => a.classList.remove('on'), ms); }
  function toast(text, ms = 2600) { const t = el('div', '', text); $('toast').appendChild(t); setTimeout(() => t.remove(), ms); }
  // The big card for something new (an unlock, a new friend, a streak prize).
  function banner({ icon = '🎉', title = '', text = '', ok = 'JA! 👍', speak = null, sound = 'fanfare' }) {
    return new Promise(res => {
      $('bannerIcon').textContent = icon; $('bannerTitle').textContent = title; $('bannerText').textContent = text; $('bannerOk').textContent = ok;
      $('banner').classList.remove('hidden'); if (sound) sfx[sound]?.(); if (speak) say(speak);
      confetti(70);
      $('bannerOk').onclick = () => { sfx.tap(); $('banner').classList.add('hidden'); res(); };
    });
  }
  let panelClose = null;
  function panel(title, build, onClose = null) {
    $('panelTitle').textContent = title; const body = $('panelBody'); body.innerHTML = ''; sfx.page();
    $('panel').classList.remove('hidden'); engine.setInput(false);
    if (title.endsWith('?') && SAVE.settings.readAloud !== false) say(title, { rate: .92 }); // a question is asked aloud (reading help)
    // close(true) from a choice inside the panel; the ✕ closes it without a choice, and only then is onClose called.
    panelClose = (chosen = false) => { $('panel').classList.add('hidden'); engine.setInput(true); panelClose = null; if (!chosen) onClose?.(); };
    $('panelClose').onclick = () => { sfx.tap(); panelClose?.(); };
    build(body, () => panelClose?.(true));
  }
  const closePanel = () => panelClose?.(true);

  // Confetti, drawn on its own canvas.
  const cc = $('confetti'), cq = cc.getContext('2d'); let bits = [], running = false;
  function confetti(n = 80) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    cc.width = innerWidth; cc.height = innerHeight;
    const cols = ['#ffd66c', '#6ad2c9', '#f29bb8', '#8fb8f0', '#7fd26b', '#b98cf0', '#ff8a5c'];
    for (let i = 0; i < n; i++) bits.push({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .45, vx: (Math.random() - .5) * 900, vy: -300 - Math.random() * 700, r: Math.random() * 6, vr: (Math.random() - .5) * 12, c: cols[i % cols.length], s: 6 + Math.random() * 7, t: 0 });
    if (!running) { running = true; let lt = performance.now(); const go = now => { const dt = Math.min(.05, (now - lt) / 1000); lt = now; cq.clearRect(0, 0, cc.width, cc.height); bits = bits.filter(b => (b.t += dt) < 3 && b.y < cc.height + 40); for (const b of bits) { b.vy += 900 * dt; b.vx *= .99; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; cq.save(); cq.translate(b.x, b.y); cq.rotate(b.r); cq.fillStyle = b.c; cq.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * .66); cq.restore(); } if (bits.length) requestAnimationFrame(go); else { running = false; cq.clearRect(0, 0, cc.width, cc.height); } }; requestAnimationFrame(go); }
  }
  // Between places: a circle closes on Sofia, and opens again round her where she is now. It opens only when the new place has been drawn a couple of
  // times (the first picture of a place is the slow one), so the opening itself never stutters. after: done as it opens.
  function irisAt() {
    const f = $('fade'), s = engine.sofia.pos; engine.camera.updateMatrixWorld();
    const p = engine.sofia.group.visible ? engine.screen(s.x, 1, s.z) : { x: innerWidth / 2, y: innerHeight * .55, behind: false }; // (in the car: round the middle)
    f.style.setProperty('--x', (p.behind ? innerWidth / 2 : clamp(p.x, 0, innerWidth)) + 'px'); f.style.setProperty('--y', (p.behind ? innerHeight / 2 : clamp(p.y, 0, innerHeight)) + 'px');
  }
  async function fade(fn, after = null) { irisAt(); $('fade').classList.add('on'); await wait(480); await fn?.(); await Promise.race([new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))), wait(900)]); irisAt(); $('fade').classList.remove('on'); after?.(); await wait(300); }

  return { talk, closeTalk, emote, word, tick, setActions, hint, hideHint, toast, arrive, banner, panel, closePanel, confetti, fade, get talking() { return live.size > 0; } };
}
