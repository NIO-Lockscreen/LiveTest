// The writing games.
//  - Skriv ordet (the kindergarten): a picture and its word said aloud; she writes it with a keyboard and presses FERDIG ✓.
//    Only then does she see which letters were right (green) and wrong (red). The wrong ones are taken away and she gets one more go.
//    With the reading help on, the right letters then stand in the empty places in pale grey, to find on the keyboard.
//    The keyboard grows with her: first the word's letters and a few others, then more, then the whole alphabet.
//  - Skøyteord (the ice rink): out on the ice, she skates to the letters of the word in order. A wrong letter makes her slip and fall
//    (and then, with the reading help on, the letter she is looking for stands in pale grey in its place, and its block jumps for her).
import { el, shuffle, wait, clamp, pick, rnd } from './util.js';

export function writeGame({ teacher = '🐶' } = {}) {
  return {
    id: 'skriv', title: 'SKRIV ORDET', icon: '✏️', rounds: 3, kind: 'write', thinker: teacher,
    task(api) {
      // Always three letters (SOL, BIL, APE …): she is only starting to write. 33 such words have a picture.
      const L = 3;
      const [W, E] = wordOfLength(L, w => w.length === L && !/[CQWXZ]/.test(w), SAVE.words);
      const letters = [...W];
      const mode = L <= 3 ? 'few' : L === 4 ? 'more' : 'all';
      let keys;
      if (mode === 'all') keys = ALPHABET.filter(c => !'CQWXZ'.includes(c));
      else { const set = new Set(letters); const want = set.size + (mode === 'few' ? 4 : 8); while (set.size < want) set.add(decoyLetter(pick(letters), [...set])); keys = shuffle([...set]); }
      const pic = el('div', 'row'); api.body.appendChild(pic);
      pic.appendChild(el('div', 'bigpic', E));
      const hear = el('button', 'roundbtn', '🔊'); hear.style.cssText = 'width:72px;height:72px;font-size:36px'; pic.appendChild(hear);
      hear.onclick = () => say(W.toLowerCase(), { force: true, rate: .8 });
      api.prompt(`Skriv ${W.toLowerCase()}.`); // (and 🔊 at the top too)
      const slotsEl = el('div', 'slots'); api.body.appendChild(slotsEl);
      const slots = letters.map(() => { const s = el('div', 'slot'); slotsEl.appendChild(s); return { el: s, ch: '', locked: false }; });
      const kb = el('div', 'keys'); api.body.appendChild(kb);
      api.msg('Skriv ordet, og trykk FERDIG.');
      return new Promise(done0 => {
        let tries = 0, busy = false;
        const resolve = v => { removeEventListener('keydown', onKey); done0(v); };
        const firstEmpty = () => slots.findIndex(s => !s.ch);
        const mark = () => { const i = firstEmpty(); slots.forEach((s, k) => { s.el.classList.toggle('on', k === i); s.el.classList.toggle('filled', !!s.ch); }); done.disabled = i >= 0; done.style.opacity = i >= 0 ? .45 : 1; done.classList.toggle('ready', i < 0); };
        const typeLetter = c => { if (busy) return; const i = firstEmpty(); if (i < 0) return; sfx.tap(); slots[i].ch = c; slots[i].el.textContent = c; mark(); api.say(c, { rate: .85 }); }; // each letter read as she types it
        const keyBtn = {};
        for (const c of keys) { const b = el('button', 'key', c); kb.appendChild(b); keyBtn[c] = b; b.onclick = () => typeLetter(c); }
        const back = el('button', 'key wide back', '<svg viewBox="0 0 28 24" width="40" height="34" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4h16v16H9L2 12ZM14 9l6 6M20 9l-6 6"/></svg>'); back.setAttribute('aria-label', 'Visk ut'); kb.appendChild(back);
        back.onclick = () => { if (busy) return; for (let i = slots.length - 1; i >= 0; i--) if (slots[i].ch && !slots[i].locked) { slots[i].ch = ''; slots[i].el.textContent = ''; slots[i].el.classList.remove('bad'); break; } sfx.tap(); mark(); };
        slots.forEach(s => s.el.onclick = () => { if (busy || s.locked || !s.ch) return; s.ch = ''; s.el.textContent = ''; s.el.classList.remove('bad'); sfx.tap(); mark(); });
        kb.appendChild(el('i', 'brk')); const done = el('button', 'key wide done', 'FERDIG ✓'); kb.appendChild(done); // (on a line of its own, away from the letters)
        done.onclick = async () => {
          if (busy || firstEmpty() >= 0) return; busy = true; tries++;
          let wrong = 0;
          slots.forEach((s, k) => { const ok = s.ch === letters[k]; s.el.classList.toggle('good', ok); s.el.classList.toggle('bad', !ok); if (ok) s.locked = true; else wrong++; });
          if (!wrong) { api.right(); sfx.right(); api.msg(tries === 1 ? 'Helt riktig! 🎉' : 'Riktig!'); api.note(W, tries === 1); await wait(1200); resolve(tries === 1 ? 2 : 1); return; }
          sfx.wrong();
          if (tries >= 2) { api.note(W, false); api.msg('Slik skrives det:'); slots.forEach((s, k) => { s.el.textContent = letters[k]; s.el.classList.remove('bad'); s.el.classList.add('good'); }); await wait(700); say(W.toLowerCase(), { rate: .8 }); await wait(2200); resolve(0); return; }
          api.msg(wrong === 1 ? 'Nesten! Én bokstav er feil.' : `${wrong} bokstaver er feil.`);
          await api.think(1800);
          const help = readHelp();
          slots.forEach((s, k) => { if (!s.locked) { s.ch = ''; s.el.textContent = ''; s.el.classList.remove('bad'); if (help) { s.el.dataset.g = letters[k]; s.el.classList.add('ghost'); } } });
          api.msg(help ? 'Se på de grå bokstavene, og prøv igjen!' : 'Prøv de røde en gang til. 🔊 hjelper.'); api.again(); mark(); busy = false;
        };
        // A real keyboard works too (a PC, or an iPad with a keyboard): every letter A–Å, ⌫ to rub out, Enter for FERDIG.
        // It may type letters that are not on the screen: that only makes it harder, never easier.
        function onKey(e) {
          if (api.closed || !kb.isConnected) { removeEventListener('keydown', onKey); return; }
          if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
          if (e.key === 'Enter') { e.preventDefault(); done.onclick(); return; }
          if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); back.onclick(); return; }
          const c = e.key.length === 1 ? e.key.toLocaleUpperCase('nb') : '';
          if (!/^[A-ZÆØÅ]$/.test(c)) return;
          e.preventDefault(); typeLetter(c);
          const b = keyBtn[c]; if (b) { b.style.transform = 'translateY(3px)'; setTimeout(() => { b.style.transform = ''; }, 120); }
        }
        addEventListener('keydown', onKey);
        mark();
      });
    },
  };
}

// Skøyteord: the letters stand as big blocks on the ice. The word is a picture and empty slots in the panel at the top.
// She skates to the next letter; skating into a wrong one makes her slip, fall and lose a moment, and the letter slides away.
export function createSkate({ engine, ui, kit, T, group, rink, onDone }) {
  const hudEl = el('div', 'panel'); hudEl.style.cssText = 'position:fixed;top:calc(10px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);width:auto;padding:10px 20px;z-index:25;display:flex;gap:16px;align-items:center;';
  let blocks = [], word = null, idx = 0, falls = 0, round = 0, results = [], active = false, slotEls = [], fallT = 0, game = 0;
  const ROUNDS = 3;
  function makeBlock(ch) {
    const g = new T.Group();
    const m = new T.Mesh(new T.BoxGeometry(1.1, 1.1, 1.1), [1, 2, 3, 4, 5, 6].map(() => new T.MeshStandardMaterial({ map: kit.textTexture(ch, { w: 128, h: 128, size: 100, bg: '#ffffff', fg: '#3b6fd6', radius: 18 }), roughness: .6 })));
    m.position.y = .75; m.castShadow = true; g.add(m); group.add(g);
    return { ch, g, m, x: 0, z: 0, vx: 0, vz: 0 };
  }
  function place(b) { for (let k = 0; k < 20; k++) { b.x = rink.x + rnd(-rink.w / 2 + 1.5, rink.w / 2 - 1.5); b.z = rink.z + rnd(-rink.d / 2 + 1.5, rink.d / 2 - 1.5); if (Math.hypot(b.x - engine.sofia.pos.x, b.z - engine.sofia.pos.z) > 3 && blocks.every(o => o === b || Math.hypot(o.x - b.x, o.z - b.z) > 2.2)) break; } b.g.position.set(b.x, 0, b.z); }
  function nextWord() {
    for (const b of blocks) group.remove(b.g); blocks = [];
    const L = 3; // three letters, as in all the writing games
    word = wordOfLength(L, w => w.length === L && !/[CQWXZ]/.test(w) && new Set(w).size === w.length, SAVE.words); idx = 0; falls = 0;
    const letters = [...word[0]], decoys = [];
    const nD = L <= 3 ? 2 : 3; while (decoys.length < nD) decoys.push(decoyLetter(pick(letters), [...letters, ...decoys]));
    for (const ch of [...letters, ...decoys]) { const b = makeBlock(ch); blocks.push(b); place(b); }
    hudEl.innerHTML = ''; hudEl.appendChild(el('div', '', `<span style="font-size:64px">${word[1]}</span>`));
    const s = el('div', 'slots'); hudEl.appendChild(s); slotEls = letters.map(() => { const d = el('div', 'slot'); d.style.cssText = 'width:54px;height:62px;font-size:40px'; s.appendChild(d); return d; });
    const hear = el('button', 'roundbtn', '🔊'); hearBtn(hear); hudEl.appendChild(hear);
    slotEls[0].classList.add('on'); say(word[0].toLowerCase(), { rate: .8, queue: true });
  }
  function hearBtn(b) { b.onclick = () => say(word[0].toLowerCase(), { force: true, rate: .8 }); }
  function start() { active = true; game++; round = 0; results = []; document.body.appendChild(hudEl); ui.hint('Skøyt til bokstavene i riktig rekkefølge!', 4000); if (readHelp()) say('Skøyt til bokstavene i riktig rekkefølge!', { rate: .92 }); nextWord(); }
  function stopGame() { active = false; game++; hudEl.remove(); for (const b of blocks) group.remove(b.g); blocks = []; }
  async function finishWord() {
    const s = falls <= 1 ? 2 : falls <= 3 ? 1 : 0; results.push(s); api.note(word[0], falls === 0);
    sfx.right(); ui.confetti(30); round++;
    if (round >= ROUNDS) { const stars = results.reduce((a, b) => a + b, 0); stopGame(); addStars(stars); SAVE.rounds.skate = (SAVE.rounds.skate || 0) + 1; persist(); await ui.banner({ icon: '⛸️', title: `${stars} ⭐`, text: 'Du skøytet ordene!', sound: 'fanfare' }); onDone?.(stars); return; }
    const mine = game; await wait(900); if (active && mine === game) nextWord(); // (not if she has left the ice in the meantime)
  }
  const api = { note(w, ok) { const st = SAVE.words[w] || (SAVE.words[w] = { ok: 0, miss: 0 }); ok ? st.ok++ : st.miss++; } };
  function update(dt, time) {
    if (!active) return;
    const s = engine.sofia;
    for (const b of blocks) { b.m.rotation.y += dt * .6; b.m.position.y = .75 + (b.hint ? Math.abs(Math.sin(time * 4)) * .7 : Math.sin(time * 2 + b.x) * .08); if (b.vx || b.vz) { b.x += b.vx * dt; b.z += b.vz * dt; b.vx *= .94; b.vz *= .94; if (Math.abs(b.vx) + Math.abs(b.vz) < .05) b.vx = b.vz = 0; b.x = clamp(b.x, rink.x - rink.w / 2 + 1, rink.x + rink.w / 2 - 1); b.z = clamp(b.z, rink.z - rink.d / 2 + 1, rink.z + rink.d / 2 - 1); b.g.position.set(b.x, 0, b.z); } }
    if (fallT > 0) { fallT -= dt; return; }
    if (idx >= word[0].length) return; // the word is whole: the letters left over trip nobody
    for (const b of [...blocks]) {
      const far = Math.hypot(s.pos.x - b.x, s.pos.z - b.z); if (b.met && far > 1.5) b.met = false;
      if (far > .9 || b.met) continue;
      if (b.ch === word[0][idx]) {
        slotEls[idx].textContent = b.ch; slotEls[idx].classList.remove('on', 'ghost'); slotEls[idx].classList.add('good', 'filled'); sfx.ladder(idx); idx++; slotEls[idx]?.classList.add('on');
        if (readHelp()) say(idx >= word[0].length ? word[0] : b.ch, { rate: .85 }); // the letter she skated to (and the whole word at the end)
        group.remove(b.g); blocks.splice(blocks.indexOf(b), 1);
        if (idx >= word[0].length) { finishWord(); return; }
      } else {
        falls++; fallT = 1.6; b.met = true; engine.stop(); // (met: one that cannot slide away, by the boards, trips her only once until she has moved off)
        s.act('fall', 1.5); sfx.slip(); ui.emote(s, '💫', 1400);
        // It slides away from her; one standing by the boards slides back in over the ice instead.
        let dx = b.x - s.pos.x, dz = b.z - s.pos.z; if (Math.hypot(dx, dz) < .2) { dx = rink.x - b.x || 1; dz = rink.z - b.z; }
        const d = Math.hypot(dx, dz), turn = (at, v, mid, half) => Math.abs(at + v * 2.5 - mid) > half - 1 ? -v : v;
        b.vx = turn(b.x, dx / d, rink.x, rink.w / 2) * 7; b.vz = turn(b.z, dz / d, rink.z, rink.d / 2) * 7;
        const help = readHelp(), text = `Oi! Det var ${b.ch}. ${help ? 'Se på den grå bokstaven!' : 'Hvilken bokstav kommer nå?'}`;
        if (help) { const next = word[0][idx]; slotEls[idx].dataset.g = next; slotEls[idx].classList.add('ghost'); for (const o of blocks) o.hint = o.ch === next; }
        ui.hint(text, 2400); if (help) say(text, { rate: .92 });
        return;
      }
    }
  }
  return { start, stop: stopGame, update, get active() { return active; }, get word() { return word?.[0]; }, get next() { return word?.[0][idx]; }, get blocks() { return blocks; }, get falls() { return falls; } };
}
