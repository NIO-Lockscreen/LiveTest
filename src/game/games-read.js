// The reading games. In each the word is the only way to the answer: the choices are pictures (or the word must be found among
// words that look alike), and nothing is read aloud before she has answered. See minigames.js for the rules they share.
import { el, pick, shuffle, wait, clamp, rnd } from './util.js';

const maxLen = api => clamp(api.level('read'), 3, 7);
const andList = ws => ws.length < 2 ? ws.join('') : ws.slice(0, -1).join(', ') + ' og ' + ws.at(-1);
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
      const lines = list.map(([w]) => { const d = el('div', '', w + (readHelp() ? '<small class="hr">🔊</small>' : '')); paper.appendChild(d); return d; }); // (a tap on a word reads it again)
      const right = el('div'); wrap.appendChild(right);
      const sh = el('div', 'shelf'); right.appendChild(sh);
      const basket = el('div', 'basket', '🧺'); right.appendChild(basket);
      api.msg('Les lista og finn varene!');
      const left = () => 'På lista står: ' + andList(list.filter((_, i) => !lines[i].classList.contains('done')).map(([w]) => w));
      api.prompt(left());
      lines.forEach((d, i) => { d.style.cursor = 'pointer'; d.onclick = () => api.say(list[i][0], { force: true }); });
      return new Promise(resolve => {
        let found = 0, mistakes = 0, busy = false;
        for (const item of shelf) {
          const b = el('button', 'choice', item[1]); b.classList.add('goods'); sh.appendChild(b);
          b.onclick = async () => {
            if (busy || b.disabled) return; sfx.pop();
            const i = list.indexOf(item);
            if (i >= 0) {
              b.disabled = true; b.style.visibility = 'hidden'; lines[i].classList.add('done'); basket.append(item[1]); sfx.ladder(found); found++; api.right(); if (found < list.length) { api.say(item[0]); api.reprompt(left()); }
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
            api.msg(`${friendName}: «Står det på lista?»`); await api.think(); b.classList.remove('wrong'); api.msg(''); api.again(); busy = false;
          };
        }
      });
    },
  };
}

// A fish with room for a word on its side (drawn swimming to the left; .flip turns the drawing, never the word).
const FISH_PAINT = [['#ffb45c', '#f08a24'], ['#ff9a9a', '#e86464'], ['#ffe07a', '#e8b52e'], ['#9fe3c4', '#4fb98c'], ['#d3b8f5', '#a37fd8']];
const fishSvg = ([a, b]) => `<svg class="fb" viewBox="0 0 220 100" preserveAspectRatio="none" aria-hidden="true"><path d="M176 50 L216 12 Q206 50 216 88 Z" fill="${b}"/><path d="M84 14 Q112 -8 142 16 Z M92 86 Q112 106 134 85 Z" fill="${b}"/><ellipse cx="100" cy="50" rx="96" ry="41" fill="${a}"/><path d="M8 62 Q100 112 190 62 Q160 91 100 91 Q40 91 8 62 Z" fill="${b}" opacity=".45"/><ellipse cx="26" cy="38" rx="7.5" ry="10" fill="#fff"/><ellipse cx="24" cy="39" rx="4" ry="6" fill="#3b2a20"/><path d="M8 60 Q16 67 26 63" fill="none" stroke="#3b2a20" stroke-width="3" stroke-linecap="round"/></svg>`;
// Lianvannet: word fishing. A picture, and fish swimming with words on them; catch the fish whose word goes with the picture.
// The other fish carry words that look like it (AND, SAND, LAND …).
export function fishingGame() {
  return {
    id: 'fiske', title: 'ORDFISKE', icon: '🎣', rounds: 3, kind: 'read', thinker: '🦆',
    task(api) {
      const L = maxLen(api);
      const [W, E] = wordOfLength(L, w => w.length >= 3, SAVE.words);
      const nFish = L <= 3 ? 3 : L <= 4 ? 4 : 5;
      const words = shuffle([W, ...similarWords(W, nFish - 1)]), paints = shuffle(FISH_PAINT);
      const top = el('div', 'row'); api.body.appendChild(top); top.appendChild(el('div', 'bigpic', E));
      const pond = el('div', 'pond'); api.body.appendChild(pond);
      api.msg('Fang fisken med riktig ord!');
      api.prompt(W);
      const fish = words.map((w, i) => {
        const f = el('button', 'fish', fishSvg(paints[i]) + `<b>${w}</b>`); pond.appendChild(f);
        return { w, f, x: rnd(.05, .95), y: words.length > 1 ? i / (words.length - 1) : .5, vx: (Math.random() < .5 ? -1 : 1) * rnd(.035, .055), ph: rnd(0, 6), gone: false };
      });
      let alive = true, last = 0;
      const swim = now => {
        if (!alive) return;
        const W0 = pond.clientWidth, H0 = pond.clientHeight, dt = Math.min(.05, (now - (last || now)) / 1000); last = now; // (the same speed on a 60 and a 120 Hz screen)
        for (const o of fish) {
          if (o.gone) continue;
          o.x += o.vx * dt; if (o.x < 0 || o.x > 1) { o.vx *= -1; o.x = clamp(o.x, 0, 1); }
          o.f.classList.toggle('flip', o.vx > 0); // drawn swimming to the left
          const w = o.f.offsetWidth, h = o.f.offsetHeight;
          o.f.style.transform = `translate(${o.x * (W0 - w)}px, ${6 + o.y * (H0 - h - 12) + Math.sin(now / 600 + o.ph) * 5}px)`;
        }
        requestAnimationFrame(swim);
      };
      requestAnimationFrame(swim);
      return new Promise(resolve => {
        let misses = 0, busy = false;
        const finish = async s => { busy = true; api.note(W, s === 2); await wait(1100); alive = false; resolve(s); };
        for (const o of fish) o.f.onclick = async () => {
          if (busy || o.gone) return; sfx.pop();
          if (o.w === W) { o.gone = true; o.f.classList.add('caught'); o.f.style.transform = `translate(${(pond.clientWidth - o.f.offsetWidth) / 2}px, ${-o.f.offsetHeight - 30}px) scale(1.25)`; sfx.splash(); // up out of the water, to the picture
          setTimeout(() => sfx.right(), 250); api.right(); api.msg('Fanget! 🎉'); finish(misses === 0 ? 2 : 1); return; }
          misses++; busy = true; o.f.classList.add('splash'); sfx.splash();
          if (misses >= 2) { const r = fish.find(x => x.w === W); r.f.classList.add('right'); api.msg('Denne fisken var riktig.'); await wait(1600); say(W.toLowerCase()); finish(0); return; }
          api.msg('Plask! Den fisken slapp. Les igjen.'); o.gone = true; o.f.style.opacity = .25;
          await api.think(); api.msg(''); if (readHelp()) top.appendChild(el('div', 'word pale', W)); api.again(); busy = false; // the word to look for, in pale letters
        };
      });
    },
  };
}

// Ludvig sier: Ludvig holds up a word (HOPP, VINK, SNURR …), the buttons are only pictures, and when she picks the right one
// Sofia and Ludvig do it together out in the world. The panel sits low so they can be seen.
export function simonGame({ sofia, ludvig, ui }) {
  return {
    id: 'simon', title: 'LUDVIG SIER', icon: '👦', rounds: 3, kind: 'read', thinker: '👦', layout: 'low',
    task(api) {
      const L = maxLen(api), n = L <= 3 ? 3 : L <= 4 ? 4 : 5;
      const pool = ACTIONS.filter(a => a.w.length <= Math.max(3, L) + 1);
      const target = pick(pool);
      const options = shuffle([target, ...shuffle(ACTIONS.filter(a => a !== target)).slice(0, n - 1)]);
      const top = el('div', 'row'); api.body.appendChild(top);
      top.appendChild(el('div', '', '<div style="font-size:22px;font-weight:900;color:#8a6c55">LUDVIG SIER:</div>'));
      top.appendChild(el('div', 'word', target.w));
      api.msg(''); api.prompt(`Ludvig sier: ${target.w}!`);
      const ACT = { HOPP: 'hop', VINK: 'wave', SNURR: 'spin', DANS: 'dance', SITT: 'sit', SOV: 'sleep', KLAPP: 'clap', 'LØP': 'run', LE: 'laugh', BUKK: 'bow' };
      return pickTask(api, {
        options: options.map(a => ({ html: a.e, a })), isRight: o => o.a === target, word: target.w,
        onRight: async () => { const d = sofia.act(ACT[target.w]); ludvig?.act(ACT[target.w]); if (target.w === 'HOPP') sfx.boing(); if (target.w === 'LE') babble('hihihi', 1.4); await wait(Math.min(2200, d * 1000)); },
        reveal: async () => { ludvig?.act('laugh'); babble('hihi', 1.2); api.msg('Hihi! Det sto ' + target.w + '.'); },
      }).then(async r => { if (r === 0) return 0; ui?.emote(ludvig || sofia, r === 2 ? '😄' : '🙂', 1200); return r; });
    },
  };
}

// Hopp med William: William says how many times to jump (HOPP TRE!), the choices are only dots, and when she picks the right number Sofia
// and William jump that many times together on the trampoline, out in the world. The panel sits low so they can be seen.
const NUMS = [['EN', 1], ['TO', 2], ['TRE', 3], ['FIRE', 4], ['FEM', 5], ['SEKS', 6]];
const dots = n => `<span style="display:grid;grid-template-columns:repeat(${n > 3 ? 3 : n},1fr);gap:6px;justify-items:center">${'<span style="width:min(4.4vh,30px);height:min(4.4vh,30px);border-radius:50%;background:#e8711f;box-shadow:inset 0 -4px 0 #b9520f"></span>'.repeat(n)}</span>`;
export function hoppGame({ jump } = {}) {
  return {
    id: 'hopp', title: 'HOPP MED WILLIAM', icon: '🤸', rounds: 3, kind: 'read', thinker: '🧑‍🦰', layout: 'low',
    task(api) {
      const L = maxLen(api), pool = NUMS.filter(([w]) => w.length <= Math.max(3, L)), n = L <= 3 ? 3 : 4;
      const target = pick(pool), options = shuffle([target, ...shuffle(NUMS.filter(x => x !== target)).slice(0, n - 1)]);
      const top = el('div', 'row'); api.body.appendChild(top);
      top.appendChild(el('div', '', '<div style="font-size:22px;font-weight:900;color:#8a6c55">WILLIAM SIER: HOPP</div>'));
      top.appendChild(el('div', 'word', target[0]));
      api.msg(''); api.prompt(`William sier: hopp ${target[0]}!`);
      return pickTask(api, {
        options: options.map(o => ({ html: dots(o[1]), o })), isRight: x => x.o === target, word: target[0],
        onRight: async () => { await jump?.(target[1]); },
        hint: () => top.appendChild(el('div', 'word pale', String(target[1]))), // the figure, to count to
        reveal: async () => { api.msg(`Det sto ${target[0]}. Det er ${target[1]}.`); },
      });
    },
  };
}

// Vildes blomster: Vilde wants a flower of a colour (PLANT EN RØD BLOMST), the choices are only flowers in colours, and the right one is
// planted in the flower bed in front of her red house, where it stays (the bed fills up, a little more each time she plays).
export const FLOWER_COLOURS = [['RØD', '#e5373a'], ['BLÅ', '#2f7fd6'], ['GUL', '#ffd23a'], ['ROSA', '#ff8ac0'], ['HVIT', '#ffffff'], ['LILLA', '#8e4fd0'], ['ORANSJE', '#ff8a2c']];
const flowerSvg = c => {
  const petals = [0, 72, 144, 216, 288].map(a => { const r = (a - 90) * Math.PI / 180; return `<circle cx="${(30 + Math.cos(r) * 12).toFixed(1)}" cy="${(28 + Math.sin(r) * 12).toFixed(1)}" r="10.5" fill="${c}" stroke="#7a5a4a" stroke-opacity=".35" stroke-width="1.5"/>`; }).join('');
  return `<svg viewBox="0 0 60 82" style="width:min(10vh,70px);height:auto"><path d="M30 40V80" stroke="#3f9a45" stroke-width="5" stroke-linecap="round"/><ellipse cx="40" cy="64" rx="10" ry="4.5" fill="#5cbf5a" transform="rotate(-30 40 64)"/>${petals}<circle cx="30" cy="28" r="7" fill="${c === '#ffd23a' ? '#b8692e' : '#ffcf3a'}"/></svg>`;
};
export function flowerGame({ plant } = {}) {
  return {
    id: 'blomster', title: 'VILDES BLOMSTER', icon: '🌷', rounds: 3, kind: 'read', thinker: '👱‍♀️', layout: 'low',
    task(api) {
      const L = maxLen(api), pool = FLOWER_COLOURS.filter(([w]) => w.length <= Math.max(3, L)), n = L <= 3 ? 3 : 4;
      const target = pick(pool), options = shuffle([target, ...shuffle(pool.filter(x => x !== target)).slice(0, n - 1)]);
      const top = el('div', 'row'); api.body.appendChild(top);
      top.appendChild(el('div', '', '<div style="font-size:22px;font-weight:900;color:#8a6c55">PLANT EN</div>'));
      top.appendChild(el('div', 'word', target[0]));
      top.appendChild(el('div', '', '<div style="font-size:22px;font-weight:900;color:#8a6c55">BLOMST</div>'));
      api.msg(''); api.prompt(`Plant en ${target[0]} blomst.`);
      return pickTask(api, {
        options: options.map(o => ({ html: flowerSvg(o[1]), o })), isRight: x => x.o === target, word: target[0],
        onRight: async () => { await plant?.(target[1]); },
        reveal: async () => { api.msg(`Det sto ${target[0]}.`); },
      });
    },
  };
}

// The farm: "GRISEN VIL HA EPLE". Pick the food and the animal (two choices, so there are many wrong pairs and one right one).
export function farmGame({ ui, pig } = {}) {
  return {
    id: 'gard', title: 'MAT DYRENE', icon: '🧺', rounds: 3, kind: 'read', thinker: '🐷',
    task(api) {
      const L = maxLen(api), nA = L <= 3 ? 2 : L <= 4 ? 3 : 4, nF = L <= 3 ? 3 : 4;
      const animals = shuffle(FARM).slice(0, nA), A = pick(animals);
      const foodWord = pick(A.likes), foods = shuffle([foodWord, ...shuffle(FOODS.map(f => f[0]).filter(w => w !== foodWord && w.length <= 6)).slice(0, nF - 1)]);
      api.body.appendChild(el('div', 'sentence', `${A.the} VIL HA ${foodWord}`)); api.prompt(`${A.the} vil ha ${foodWord}.`);
      const rowA = el('div', 'row'), rowF = el('div', 'row'); api.body.appendChild(rowF); api.body.appendChild(rowA);
      api.msg('Velg mat, og velg dyret som skal få den.');
      return new Promise(resolve => {
        let selA = null, selF = null, misses = 0, busy = false;
        const btnA = animals.map(a => { const b = el('button', 'choice', a.emoji); rowA.appendChild(b); b.onclick = () => { if (busy) return; sfx.pop(); selA = a; btnA.forEach(x => x.classList.remove('picked')); b.classList.add('picked'); next(); check(); }; return b; });
        const btnF = foods.map(w => { const b = el('button', 'choice', emojiOf(w)); b.style.fontSize = 'min(11vh,76px)'; rowF.appendChild(b); b.onclick = () => { if (busy) return; sfx.pop(); selF = w; btnF.forEach(x => x.classList.remove('picked')); b.classList.add('picked'); next(); check(); }; return b; });
        // One is picked: the other row lights up, and the message asks for that one.
        function next() {
          rowA.classList.toggle('next', !!selF && !selA); rowF.classList.toggle('next', !!selA && !selF);
          if (!selA !== !selF) api.msg(selF ? 'Hvem skal få den?' : 'Hvilken mat?');
        }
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
          await api.think(); bA.classList.remove('wrong'); bF.classList.remove('wrong'); api.msg('');
          // What was right stays picked; only the other one is to be found again.
          if (selA !== A) { bA.classList.remove('picked'); selA = null; } if (selF !== foodWord) { bF.classList.remove('picked'); selF = null; }
          rowA.classList.toggle('next', !!selF && !selA); rowF.classList.toggle('next', !!selA && !selF); api.again(); busy = false;
        }
      });
    },
  };
}

// The rocket base: FLY TIL … (28 November 2026, made again). The old one asked for a planet by its name (VENUS, PLUTO) among planets that
// look much alike, which only someone who knows the planets can answer. Now the words say what to look for, and the planets are clearly
// different, so reading is the way to the answer: a colour (FLY TIL DEN RØDE), a thing it has (… DEN MED RINGER: rings, spots, stripes, a moon)
// or both (… DEN BLÅ MED PRIKKER, with planets that share the colour or the thing as the wrong ones). Shorter words first, the longer ones
// and both together as she reads more. A right answer sends the rocket up from the bottom to the planet, the planet bounces, and someone
// who lives there says hello.
const P_COL = [['RØDE', '#ff8a6a', '#e0482a', '#9a2412'], ['BLÅ', '#8fd0ff', '#2f7fd6', '#173f8a'], ['GULE', '#fff2a0', '#ffc81a', '#d08a00'], ['ROSA', '#ffd0e6', '#ff7aaf', '#c9407a'],
  ['LILLA', '#e0c6ff', '#9b6ad9', '#5a2f99'], ['GRØNNE', '#b8f0a0', '#4fbf5a', '#21752e']];
const P_FEAT = [['MÅNE', 'moon'], ['RINGER', 'ring'], ['PRIKKER', 'dots'], ['STRIPER', 'stripes']];
function planetHtml(p) {
  const [, a, b, c] = p.col, size = p.big ? 1 : .78;
  const stripes = p.feat === 'stripes' ? `,repeating-linear-gradient(165deg,transparent 0 14%,${c}aa 14% 22%)` : '';
  return `<div class="pl" style="--s:${size}"><div class="ball" style="background:radial-gradient(circle at 35% 30%,${a},${b} 55%,${c})${stripes}">${p.feat === 'dots' ? '<i style="left:22%;top:30%"></i><i style="left:58%;top:22%;width:16%;height:16%"></i><i style="left:44%;top:60%;width:22%;height:22%"></i><i style="left:16%;top:62%;width:12%;height:12%"></i>' : ''}</div>${p.feat === 'ring' ? '<div class="rg"></div>' : ''}${p.feat === 'moon' ? '<div class="mn"></div>' : ''}</div>`;
}
export function planetGame({ onLaunch } = {}) {
  let launched = false;
  return {
    id: 'rakett', title: 'FLY TIL …', icon: '🚀', rounds: 3, kind: 'read', thinker: '👩‍🚀',
    task(api) {
      const L = maxLen(api), n = L <= 3 ? 3 : 4, cols = shuffle(P_COL.filter(c => c[0].length <= Math.max(4, L))), feats = shuffle(P_FEAT.filter(f => f[0].length <= Math.max(4, L + 1)));
      const kind = L <= 3 ? 'col' : L === 4 ? pick(['col', 'feat']) : pick(['col', 'feat', 'both', 'both']);
      let options, target, words;
      if (kind === 'col' || !feats.length) { // all different colours, things at random
        options = cols.slice(0, n).map(col => ({ col, feat: pick([null, ...P_FEAT.map(f => f[1])]), big: Math.random() < .5 }));
        target = options[0]; words = `DEN ${target.col[0]}`;
      } else if (kind === 'feat') { // all different things (one maybe with none), colours at random
        const fs = shuffle([...feats.slice(0, n).map(f => f[1]), null]).slice(0, n); if (!fs.some(Boolean)) fs[0] = feats[0][1];
        options = fs.map(feat => ({ col: pick(P_COL), feat, big: Math.random() < .5 })); target = options.find(o => o.feat);
        words = `DEN MED ${P_FEAT.find(f => f[1] === target.feat)[0]}`;
      } else { // both: the wrong ones share the colour or the thing
        const [c1, c2] = cols, [f1, f2] = feats.length > 1 ? feats : [feats[0], P_FEAT.find(f => f !== feats[0])];
        target = { col: c1, feat: f1[1], big: true };
        options = [target, { col: c1, feat: f2[1], big: true }, { col: c2, feat: f1[1], big: true }, { col: c2, feat: f2[1], big: true }].slice(0, n);
        words = `DEN ${c1[0]} MED ${f1[0]}`;
      }
      options = shuffle(options);
      const space = el('div', 'space'); api.body.appendChild(space);
      space.appendChild(el('div', 'sentence', `FLY TIL ${words}`));
      api.msg('Les, og trykk på planeten!'); api.prompt(`Fly til ${words}.`);
      const rocket = el('div', 'rkt', '🚀');
      return pickTask({ ...api, body: space }, {
        options: options.map(p => ({ html: planetHtml(p), p })), isRight: o => o.p === target, word: words.split(' ').pop(), cls: 'choice planet-btn',
        onRight: async (o, b) => {
          // The rocket flies up from the bottom to the planet, the planet bounces, and someone says hello.
          space.appendChild(rocket); const sr = space.getBoundingClientRect(), br = b.getBoundingClientRect();
          rocket.style.left = (sr.width / 2) + 'px'; rocket.style.top = (sr.height - 20) + 'px'; rocket.classList.remove('go');
          sfx.launch(); if (!launched) { launched = true; onLaunch?.(); }
          requestAnimationFrame(() => requestAnimationFrame(() => { rocket.classList.add('go'); rocket.style.left = (br.left - sr.left + br.width / 2) + 'px'; rocket.style.top = (br.top - sr.top + br.height / 2) + 'px'; }));
          await wait(1100); rocket.remove(); b.classList.add('landed'); sfx.boing();
          const hi = el('div', 'hi', pick(['👽', '🐙', '🤖', '👾', '🐱‍🚀'])); b.appendChild(hi); babble('hei hei', 1.6); api.msg('Framme! 🎉');
          await wait(900);
        },
        reveal: async rb => { api.msg('Det var denne.'); rb?.classList.add('landed'); },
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
        api.prompt(`Hei Sofia! Jeg vil ha ${art}${gift[0]}. Hilsen ${F.name}. Hvem skrev brevet?`);
        const met = Object.keys(FRIENDS).filter(k => SAVE.friends[k].met || k === from);
        const pool = shuffle([from, ...shuffle((met.length >= 4 ? met : Object.keys(FRIENDS)).filter(k => k !== from)).slice(0, 3)]);
        return pickTask(api, { options: pool.map(k => ({ html: FRIENDS[k].emoji, k })), isRight: o => o.k === from, word: F.name, reveal: async () => api.msg(`Det var ${F.name}.`) });
      }
      api.body.appendChild(el('div', 'sentence', `HVA VIL ${F.name} HA?`));
      api.prompt(`Hei Sofia! Jeg vil ha ${art}${gift[0]}. Hilsen ${F.name}. Hva vil ${F.name} ha?`);
      const gifts = shuffle([gift, ...shuffle(LETTER_GIFTS.filter(g => g !== gift)).slice(0, 3)]);
      return pickTask(api, { options: gifts.map(g => ({ html: g[1], g })), isRight: o => o.g === gift, word: gift[0], reveal: async () => api.msg('Det var denne.'),
        onRight: async () => onAnswered?.() });
    },
  };
}
