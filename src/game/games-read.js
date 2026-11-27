// The reading games. In each the word is the only way to the answer: the choices are pictures (or the word must be found among
// words that look alike), and nothing is read aloud before she has answered. See minigames.js for the rules they share.
import { el, pick, shuffle, wait, clamp, rnd } from './util.js';

const maxLen = api => clamp(api.level('read'), 3, 7);
const lenOk = (w, L) => w.length <= L && w.length >= Math.min(3, L);

// KIWI: the shopping list. A note with 2–4 words (no pictures) and a shelf of groceries (pictures, no words).
// She puts what the list says in the basket. Something not on the list goes back on the shelf, with a thinking pause.
export function shoppingGame({ friendName = 'PUSEN' } = {}) {
  return {
    id: 'kiwi', title: 'HANDLELISTA', icon: '🛒', rounds: 3, kind: 'read', thinker: '🐱',
    async task(api) {
      const L = maxLen(api), n = L <= 3 ? 2 : L <= 4 ? 3 : 4;
      const pool = shuffle(FOODS.filter(([w]) => lenOk(w, Math.max(L, 3))));
      const list = pool.slice(0, n);
      const others = shuffle(FOODS.filter(f => !list.includes(f)));
      // Distractors: some that look like the list's words (EPLE / PÆRE), the rest at random.
      const alike = list.flatMap(([w]) => similarWords(w, 2, others.map(o => o[0]))).map(w => others.find(o => o[0] === w)).filter(Boolean);
      const shelfN = L <= 3 ? 8 : 10;
      const shelf = shuffle([...list, ...[...new Set([...alike, ...others])].slice(0, shelfN - n)]);
      const wrap = el('div', 'row'); wrap.style.cssText = 'gap:28px;align-items:flex-start'; api.body.appendChild(wrap);
      const paper = el('div', 'listpaper'); wrap.appendChild(paper);
      paper.appendChild(el('div', '', '<small style="font-size:20px;letter-spacing:1px">HANDLELISTE</small>'));
      const lines = list.map(([w]) => { const d = el('div', '', w); paper.appendChild(d); return d; });
      const right = el('div'); wrap.appendChild(right);
      const sh = el('div', 'shelf'); right.appendChild(sh);
      const basket = el('div', 'basket', '🧺'); right.appendChild(basket);
      api.msg('Les lista og finn varene!');
      return new Promise(resolve => {
        let found = 0, mistakes = 0, busy = false;
        for (const item of shelf) {
          const b = el('button', 'choice', item[1]); b.style.cssText = 'font-size:min(9vh,60px);min-width:0;min-height:0;width:min(14vw,104px);height:min(14vw,104px)'; sh.appendChild(b);
          b.onclick = async () => {
            if (busy || b.disabled) return; sfx.pop();
            const i = list.indexOf(item);
            if (i >= 0) {
              b.disabled = true; b.style.visibility = 'hidden'; lines[i].classList.add('done'); basket.append(item[1]); sfx.ladder(found); found++; api.right();
              if (found === list.length) { busy = true; for (const [w] of list) api.note(w, mistakes === 0); api.msg(mistakes === 0 ? 'Alt riktig! 🎉' : 'Alt i kurven!'); SAVE.pantry = [...(SAVE.pantry || []), ...list.map(x => x[0])].slice(-12); await wait(900); resolve(mistakes === 0 ? 2 : mistakes <= 2 ? 1 : 0); }
              return;
            }
            mistakes++; busy = true; b.classList.add('wrong'); sfx.wrong();
            if (mistakes >= 3) {
              api.msg('Se her: dette står på lista.');
              shelf.forEach((it, k) => { if (list.includes(it)) sh.children[k].classList.add('right'); });
              for (const [w] of list) api.note(w, false);
              await wait(2600); resolve(0); return;
            }
            api.msg(`${friendName}: «Står det på lista?»`); await api.think(); b.classList.remove('wrong'); api.msg(''); busy = false;
          };
        }
      });
    },
  };
}

// Lianvannet: word fishing. A picture, and fish swimming with words on them; catch the fish whose word goes with the picture.
// The other fish carry words that look like it (AND, SAND, LAND …).
export function fishingGame() {
  return {
    id: 'fiske', title: 'ORDFISKE', icon: '🎣', rounds: 5, kind: 'read', thinker: '🦆',
    task(api) {
      const L = maxLen(api);
      const [W, E] = wordOfLength(L, w => w.length >= 3, SAVE.words);
      const nFish = L <= 3 ? 3 : L <= 4 ? 4 : 5;
      const words = shuffle([W, ...similarWords(W, nFish - 1)]);
      api.body.appendChild(el('div', 'bigpic', E));
      const pond = el('div', 'pond'); api.body.appendChild(pond);
      api.msg('Fang fisken med riktig ord!');
      const fish = words.map((w, i) => {
        const f = el('button', 'fish', `<span class="f">🐟</span>${w}`); pond.appendChild(f);
        return { w, f, x: rnd(.05, .7), y: (i + .5) / words.length, vx: (Math.random() < .5 ? -1 : 1) * rnd(.035, .06), ph: rnd(0, 6), gone: false };
      });
      let alive = true;
      const swim = now => {
        if (!alive) return;
        const W0 = pond.clientWidth, H0 = pond.clientHeight;
        for (const o of fish) {
          if (o.gone) continue;
          o.x += o.vx / 60; if (o.x < 0 || o.x > .78) { o.vx *= -1; o.x = clamp(o.x, 0, .78); }
          o.f.classList.toggle('flip', o.vx < 0);
          o.f.style.transform = `translate(${o.x * W0}px, ${o.y * H0 * .86 - 20 + Math.sin(now / 600 + o.ph) * 8}px)`;
        }
        requestAnimationFrame(swim);
      };
      requestAnimationFrame(swim);
      return new Promise(resolve => {
        let misses = 0, busy = false;
        const finish = async s => { busy = true; api.note(W, s === 2); await wait(1100); alive = false; resolve(s); };
        for (const o of fish) o.f.onclick = async () => {
          if (busy || o.gone) return; sfx.pop();
          if (o.w === W) { o.gone = true; o.f.classList.add('caught'); sfx.splash(); setTimeout(() => sfx.right(), 250); api.right(); api.msg('Fanget! 🎉'); finish(misses === 0 ? 2 : 1); return; }
          misses++; busy = true; o.f.classList.add('splash'); sfx.splash();
          if (misses >= 2) { const r = fish.find(x => x.w === W); r.f.style.background = '#c9f5df'; api.msg('Denne fisken var riktig.'); await wait(1600); say(W.toLowerCase()); finish(0); return; }
          api.msg('Plask! Den fisken slapp. Les igjen.'); o.gone = true; o.f.style.opacity = .25;
          await api.think(); api.msg(''); busy = false;
        };
      });
    },
  };
}

// Ludvig sier: Ludvig holds up a word (HOPP, VINK, SNURR …), the buttons are only pictures, and when she picks the right one
// Sofia and Ludvig do it together out in the world. The panel sits low so they can be seen.
export function simonGame({ sofia, ludvig, ui }) {
  return {
    id: 'simon', title: 'LUDVIG SIER', icon: '👦', rounds: 5, kind: 'read', thinker: '👦', layout: 'low',
    task(api) {
      const L = maxLen(api), n = L <= 3 ? 3 : L <= 4 ? 4 : 5;
      const pool = ACTIONS.filter(a => a.w.length <= Math.max(3, L) + 1);
      const target = pick(pool);
      const options = shuffle([target, ...shuffle(ACTIONS.filter(a => a !== target)).slice(0, n - 1)]);
      const top = el('div', 'row'); api.body.appendChild(top);
      top.appendChild(el('div', '', '<div style="font-size:22px;font-weight:900;color:#8a6c55">LUDVIG SIER:</div>'));
      top.appendChild(el('div', 'word', target.w));
      api.msg('');
      const ACT = { HOPP: 'hop', VINK: 'wave', SNURR: 'spin', DANS: 'dance', SITT: 'sit', SOV: 'sleep', KLAPP: 'clap', 'LØP': 'run', LE: 'laugh', BUKK: 'bow' };
      return pickTask(api, {
        options: options.map(a => ({ html: a.e, a })), isRight: o => o.a === target, word: target.w,
        onRight: async () => { const d = sofia.act(ACT[target.w]); ludvig?.act(ACT[target.w]); if (target.w === 'HOPP') sfx.boing(); if (target.w === 'LE') babble('hihihi', 1.4); await wait(Math.min(2200, d * 1000)); },
        reveal: async () => { ludvig?.act('laugh'); babble('hihi', 1.2); api.msg('Hihi! Det sto ' + target.w + '.'); },
      }).then(async r => { if (r === 0) return 0; ui?.emote(ludvig || sofia, r === 2 ? '😄' : '🙂', 1200); return r; });
    },
  };
}

// The farm: "GRISEN VIL HA EPLE". Pick the food and the animal (two choices, so there are many wrong pairs and one right one).
export function farmGame({ ui, pig } = {}) {
  return {
    id: 'gard', title: 'MAT DYRENE', icon: '🧺', rounds: 4, kind: 'read', thinker: '🐷',
    task(api) {
      const L = maxLen(api), nA = L <= 3 ? 2 : L <= 4 ? 3 : 4, nF = L <= 3 ? 3 : 4;
      const animals = shuffle(FARM).slice(0, nA), A = pick(animals);
      const foodWord = pick(A.likes), foods = shuffle([foodWord, ...shuffle(FOODS.map(f => f[0]).filter(w => w !== foodWord && w.length <= 6)).slice(0, nF - 1)]);
      api.body.appendChild(el('div', 'sentence', `${A.the} VIL HA ${foodWord}`));
      const rowA = el('div', 'row'), rowF = el('div', 'row'); api.body.appendChild(rowF); api.body.appendChild(rowA);
      api.msg('Velg mat, og velg dyret som skal få den.');
      return new Promise(resolve => {
        let selA = null, selF = null, misses = 0, busy = false;
        const btnA = animals.map(a => { const b = el('button', 'choice', a.emoji); rowA.appendChild(b); b.onclick = () => { if (busy) return; sfx.pop(); selA = a; btnA.forEach(x => x.classList.remove('picked')); b.classList.add('picked'); check(); }; return b; });
        const btnF = foods.map(w => { const b = el('button', 'choice', emojiOf(w)); b.style.fontSize = 'min(9vh,64px)'; rowF.appendChild(b); b.onclick = () => { if (busy) return; sfx.pop(); selF = w; btnF.forEach(x => x.classList.remove('picked')); b.classList.add('picked'); check(); }; return b; });
        async function check() {
          if (!selA || !selF) return;
          busy = true;
          if (selA === A && selF === foodWord) {
            api.right(); btnA[animals.indexOf(A)].classList.add('right'); btnF[foods.indexOf(foodWord)].classList.add('right'); sfx.right();
            babble(A.id === 'gris' ? 'nøff nøff' : A.id === 'ku' ? 'mø' : A.id === 'hone' ? 'klukk' : A.id === 'sau' ? 'bæ' : A.id === 'geit' ? 'mæ' : 'ihi', A.id === 'gris' ? .7 : 1);
            api.msg('Nam nam! 😋'); api.note(foodWord, misses === 0); api.note(A.the, misses === 0); if (A.id === 'gris') pig?.act('hop');
            await wait(1100); resolve(misses === 0 ? 2 : 1); return;
          }
          misses++; sfx.wrong();
          const bA = btnA[animals.indexOf(selA)], bF = btnF[foods.indexOf(selF)]; bA.classList.add('wrong'); bF.classList.add('wrong');
          if (misses >= 2) { api.msg('Se her!'); btnA[animals.indexOf(A)].classList.add('right'); btnF[foods.indexOf(foodWord)].classList.add('right'); api.note(foodWord, false); await wait(2400); resolve(0); return; }
          api.msg(selA === A ? `${A.the}: «Nei takk, ikke den maten!»` : 'Det dyret ville ikke ha den. Les en gang til.');
          await api.think(); bA.classList.remove('wrong', 'picked'); bF.classList.remove('wrong', 'picked'); selA = selF = null; api.msg(''); busy = false;
        }
      });
    },
  };
}

// The rocket base: the sign says where to fly (FLY TIL MARS); she picks that planet among painted planets without names.
// The planets are the ones from her space game.
export function planetGame({ onLaunch } = {}) {
  return {
    id: 'rakett', title: 'FLY TIL …', icon: '🚀', rounds: 5, kind: 'read', thinker: '👩‍🚀',
    task(api) {
      const L = maxLen(api), n = L <= 3 ? 3 : 4;
      const pool = PLANETS.filter(p => p.w.length <= Math.max(4, L + 1));
      const P = pick(pool), options = shuffle([P, ...shuffle(PLANETS.filter(p => p !== P)).slice(0, n - 1)]);
      api.body.appendChild(el('div', 'sentence', `FLY TIL ${P.w}`));
      api.msg('Hvilken er det?');
      const html = p => `<div class="planet ${p.ring ? 'ring' : ''}" style="background:${p.css};box-shadow:0 0 30px ${p.glow || 'rgba(0,0,0,.2)'}"></div>`;
      return pickTask(api, {
        options: options.map(p => ({ html: html(p), p })), isRight: o => o.p === P, word: P.w, cls: 'choice',
        onRight: async () => { api.msg('3 … 2 … 1 … AVGANG! 🚀'); sfx.launch(); onLaunch?.(P); await wait(1500); },
        reveal: async rb => { if (rb) rb.appendChild(el('div', '', `<b style="font-size:22px;letter-spacing:2px">${P.w}</b>`)); api.msg('Det var denne.'); },
      });
    },
  };
}

// The letter in the mailbox, one a day from a friend: "HEI SOFIA! JEG VIL HA EN KAKE. HILSEN LUDVIG."
// Two questions answered with pictures: who wrote it, and what they would like. It is never read aloud.
export function letterGame({ from, gift, onAnswered }) {
  const F = FRIENDS[from];
  const art = ['IS', 'OST'].includes(gift[0]) ? '' : gift[0] === 'EPLE' ? 'ET ' : 'EN ';
  return {
    id: 'brev', title: 'BREV TIL DEG', icon: '💌', rounds: 2, kind: 'read', thinker: F.emoji,
    task(api, i) {
      const letter = el('div', 'letter', `HEI SOFIA!<br>JEG VIL HA ${art}${gift[0]}.<br>HILSEN ${F.name}`);
      api.body.appendChild(letter);
      if (i === 0) {
        api.body.appendChild(el('div', 'sentence', 'HVEM SKREV BREVET?'));
        const met = Object.keys(FRIENDS).filter(k => SAVE.friends[k].met || k === from);
        const pool = shuffle([from, ...shuffle((met.length >= 4 ? met : Object.keys(FRIENDS)).filter(k => k !== from)).slice(0, 3)]);
        return pickTask(api, { options: pool.map(k => ({ html: FRIENDS[k].emoji, k })), isRight: o => o.k === from, word: F.name, reveal: async () => api.msg(`Det var ${F.name}.`) });
      }
      api.body.appendChild(el('div', 'sentence', `HVA VIL ${F.name} HA?`));
      const gifts = shuffle([gift, ...shuffle(LETTER_GIFTS.filter(g => g !== gift)).slice(0, 3)]);
      return pickTask(api, { options: gifts.map(g => ({ html: g[1], g })), isRight: o => o.g === gift, word: gift[0], reveal: async () => api.msg('Det var denne.'),
        onRight: async () => onAnswered?.() });
    },
  };
}
