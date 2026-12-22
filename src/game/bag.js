// The bag (28 November 2026): things Sofia finds and picks up in the town, to keep or to give to her friends.
//  - Flowers she picks from the flower beds, apples from the apple trees, fish from the word fishing at Lianvannet, an egg from the hens in
//    the barn, a book from the kindergarten, ice cream from the kiosk, and at KIWI: apples, bananas, carrots, kiwis, bread, cake, milk, cheese.
//  - Each thing flies into the 🎒 in the corner, with its word. The bag holds up to five of each.
//  - Giving (🎁 GI when she talks to a friend): every friend says thank you, a friend's favourite gives a heart (once a day), and the thing a
//    friend wished for in today's letter makes them very happy (a heart and three stars).
import { $, el, clamp, wait, pick } from './util.js';

export const ITEMS = {
  BLOMST: { emoji: '🌷', where: 'Plukk blomster i et blomsterbed' }, EPLE: { emoji: '🍎', where: 'Rist epletreet, eller KIWI' }, FISK: { emoji: '🐟', where: 'Fisk ved Lianvannet' },
  IS: { emoji: '🍦', where: 'Kiosken ved Lianvannet' }, BOK: { emoji: '📖', where: 'Bokhylla i barnehagen' }, OST: { emoji: '🧀', where: 'Kjøleskapet på KIWI' },
  KAKE: { emoji: '🍰', where: 'Brødhylla på KIWI' }, EGG: { emoji: '🥚', where: 'Reiret i låven' }, GULROT: { emoji: '🥕', where: 'KIWI' }, BANAN: { emoji: '🍌', where: 'KIWI' },
  KIWI: { emoji: '🥝', where: 'KIWI' }, BRØD: { emoji: '🍞', where: 'Brødhylla på KIWI' }, MELK: { emoji: '🥛', where: 'Kjøleskapet på KIWI' },
  PEPPERKAKE: { emoji: '🍪', where: 'På veien om vinteren: kjør en tur' }, JORDBÆR: { emoji: '🍓', where: 'På veien om sommeren: kjør en tur' },
};
// What a friend may wish for in a letter: only things that can be found in the town (and that the letter's pictures have).
export const WISHES = ['BLOMST', 'EPLE', 'FISK', 'IS', 'BOK', 'OST', 'KAKE'];
// Each friend's favourites.
export const FAVS = { ludvig: ['BLOMST', 'KAKE', 'IS'], william: ['IS', 'BANAN', 'EPLE'], vilde: ['BLOMST', 'KIWI', 'BOK'], pusen: ['FISK', 'MELK'], gris: ['EPLE', 'GULROT'], kylling: ['BRØD', 'KAKE'], anda: ['BRØD', 'FISK'], fido: ['EGG', 'OST'], stjerne: ['GULROT', 'EPLE'] };
const MAX = 5;

export function createBag({ engine, ui }) {
  const count = id => SAVE.bag[id] || 0, total = () => Object.values(SAVE.bag).reduce((a, b) => a + b, 0);
  function badge() { const b = $('menuBtn'); let n = b.querySelector('.n'); if (!n) { n = el('span', 'n'); b.appendChild(n); } const t = total(); n.textContent = t || ''; n.style.display = t ? '' : 'none'; }
  // The thing flies from where it was found (a point in the world) up into the bag.
  function fly(emoji, from) {
    const p = from ? engine.screen(from.x, from.y ?? 1, from.z) : { x: innerWidth / 2, y: innerHeight / 2 }, bagEl = $('menuBtn').getBoundingClientRect();
    const f = el('div', 'flyitem', emoji); document.body.appendChild(f);
    f.style.left = p.x + 'px'; f.style.top = p.y + 'px';
    requestAnimationFrame(() => requestAnimationFrame(() => { f.style.left = (bagEl.left + bagEl.width / 2) + 'px'; f.style.top = (bagEl.top + bagEl.height / 2) + 'px'; f.classList.add('go'); }));
    setTimeout(() => { f.remove(); const b = $('menuBtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); sfx.collect(); }, 750);
  }
  // Put n of a thing in the bag (from: where in the world it came from). False when there is no room for it.
  function add(id, n = 1, from = null) {
    const it = ITEMS[id]; if (!it) return false;
    const room = MAX - count(id); if (room <= 0) { ui.toast(`🎒 Sekken er full av ${id}.`); return false; }
    const k = Math.min(n, room); SAVE.bag[id] = count(id) + k; persist();
    for (let i = 0; i < k; i++) setTimeout(() => fly(it.emoji, from), i * 160);
    setTimeout(() => { ui.toast(`${it.emoji} ${id}${k > 1 ? ' × ' + k : ''} i sekken`, 2000); badge(); }, 650);
    return true;
  }
  function take(id) { if (!count(id)) return false; SAVE.bag[id]--; if (!SAVE.bag[id]) delete SAVE.bag[id]; persist(); badge(); return true; }
  // The cards for what is in the bag (the bag menu's first tab), with today's wish at the top.
  function render(body, { onPick = null } = {}) {
    if (SAVE.wish && FRIENDS[SAVE.wish.from]) {
      const w = SAVE.wish, it = ITEMS[w.item] || { emoji: '🎁', where: '' };
      body.appendChild(el('div', 'wishcard', `<span class="e">💌</span><span><b>${FRIENDS[w.from].name}</b> ønsker seg <b>${w.item}</b> ${it.emoji}<br><small>${it.where}</small></span>`));
    }
    const ids = Object.keys(SAVE.bag).filter(count);
    if (!ids.length) { body.appendChild(el('div', 'emptybag', 'Sekken er tom.<br><small>Plukk blomster, rist epletreet, fisk ved Lianvannet, og se etter ting på KIWI.</small>')); return; }
    const g = el('div', 'grid'); body.appendChild(g);
    for (const id of ids) {
      const it = ITEMS[id], c = el(onPick ? 'button' : 'div', 'card', `<span class="e">${it.emoji}</span><span class="t">${id}</span><span class="s">× ${count(id)}</span>`);
      if (onPick) c.onclick = () => { sfx.pop(); onPick(id); };
      g.appendChild(c);
    }
  }
  // Choose what to give (or null).
  function choose(title) {
    return new Promise(res => ui.panel(title, (body, close) => render(body, { onPick: id => { close(); res(id); } }), () => res(null)));
  }
  badge();
  return { add, take, count, total, render, choose, badge, fly, ITEMS };
}
