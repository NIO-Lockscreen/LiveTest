// What Sofia has found and done, kept on the device (localStorage 'sofiaby.v1').
// The catalogue of unlocks is everything from her car game (Sofiatur): the rides, the colours, the KIWI paint,
// the rainbow trail, the bubbles, the universe, the horn, the hover car, and the friends who run after the car.

export const CAR_COLOURS = [['SVART', '#14171c'], ['RØD', '#c62828'], ['ROSA', '#ec6aa8'], ['LILLA', '#7b4cc2'], ['BLÅ', '#1f63c6'], ['TURKIS', '#17a2a0'],
  ['GRØNN', '#3b9a43'], ['GUL', '#f3c531'], ['ORANSJE', '#f07b22'], ['HVIT', '#eef0ef'], ['GRÅ', '#9a9186'], ['REGNBUE', 'rainbow']];

// kind: ride | colour | skin | behind | extra. how: a short hint shown in the garage while it is locked. price: stars in the garage (0 = cannot be bought).
export const UNLOCKS = {
  car: { kind: 'ride', name: 'BIL', emoji: '🚗', how: '', price: 0 },
  taxi: { kind: 'ride', name: 'TAXI', emoji: '🚕', how: 'Kjøp i garasjen', price: 25 },
  cat: { kind: 'ride', name: 'KATT', emoji: '🐱', how: 'Barnehagen', price: 60 },
  dog: { kind: 'ride', name: 'HUND', emoji: '🐶', how: 'Barnehagen', price: 60 },
  duck: { kind: 'ride', name: 'AND', emoji: '🦆', how: 'Lianvannet', price: 60 },
  pig: { kind: 'ride', name: 'GRIS', emoji: '🐷', how: 'Bli venn med grisen', price: 60 },
  rocket: { kind: 'ride', name: 'RAKETT', emoji: '🚀', how: 'Rakettbasen', price: 60 },
  unicorn: { kind: 'ride', name: 'ENHJØRNING', emoji: '🦄', how: 'Ishallen', price: 60 },
  firetruck: { kind: 'ride', name: 'BRANNBIL', emoji: '🚒', how: 'Barnehagen', price: 70 },
  balloon: { kind: 'ride', name: 'BALLONG', emoji: '🎈', how: '20 tannpuss på rad', price: 0 },
  trex: { kind: 'ride', name: 'T-REX', emoji: '🦖', how: '10 tannpuss på rad', price: 0 },
  spider: { kind: 'ride', name: 'EDDERKOPP', emoji: '🕷️', how: 'Bli bestevenn med Ludvig', price: 0 },
  tractor: { kind: 'ride', name: 'TRAKTOR', emoji: '🚜', how: 'Bondegården', price: 70 },
  pram: { kind: 'ride', name: 'BARNEVOGN', emoji: '👶', how: 'Trill dukkevogna hos Vilde', price: 0 },
  sleigh: { kind: 'ride', name: 'SLEDE', emoji: '🛷', how: 'Åpne den store gaven hjemme', price: 80 },
  andebil: { kind: 'ride', name: 'ANDEBIL', emoji: '🐥', how: 'Ta med andeflokken hjem', price: 0 },
  badeand: { kind: 'ride', name: 'BADEAND', emoji: '🛁', how: 'Kjør andebilen til Lianvannet', price: 0 },
  kiwi: { kind: 'skin', name: 'KIWI-LAKK', emoji: '🥝', how: 'Besøk KIWI', price: 0 },
  trail: { kind: 'behind', name: 'REGNBUESPOR', emoji: '🌈', how: 'Barnehagen', price: 40 },
  bubbles: { kind: 'behind', name: 'SÅPEBOBLER', emoji: '🫧', how: 'Bli venn med Ludvig', price: 40 },
  universe: { kind: 'behind', name: 'UNIVERS', emoji: '🌌', how: 'Fly med SUPER 3 ganger', price: 40 },
  horn: { kind: 'extra', name: 'TUT', emoji: '📯', how: 'Barnehagen', price: 15 },
  hover: { kind: 'extra', name: 'SVEVEBIL', emoji: '⚡', how: '30 tannpuss på rad', price: 0 },
  boombox: { kind: 'extra', name: 'BOOMBOX', emoji: '📻', how: 'Samle 12 ⭐', price: 0 },
};
for (const [name, hex] of CAR_COLOURS) if (hex !== '#14171c') UNLOCKS['col_' + name] = { kind: 'colour', name, hex, emoji: '🎨', how: 'Kjøp i garasjen', price: hex === 'rainbow' ? 45 : 6 };

// The kindergarten gives the car game's rewards in order, one for each round of writing that earns a star.
export const KINDERGARTEN_REWARDS = ['horn', 'cat', 'trail', 'dog', 'firetruck'];
// Brushing streak prizes (both morning and evening count): ten in a row, twenty, thirty.
export const STREAK_PRIZES = [[10, 'trex'], [20, 'balloon'], [30, 'hover']];

// Friends and pets. model: which model actors.js builds. home: the place they live. canFollow: can be taken along.
export const FRIENDS = {
  kylling: { name: 'KYLLINGEN', emoji: '🐥', home: 'lianvannet', say: 'Pip pip!', pitch: 2.1 },
  ludvig: { name: 'LUDVIG', emoji: '👦', home: 'ludvig', say: 'Hei, Sofia!', pitch: 1.15 },
  william: { name: 'WILLIAM', emoji: '🧑‍🦰', home: 'william', say: 'Hei! Jeg er fem!', pitch: 1.25 },
  vilde: { name: 'VILDE', emoji: '👱‍♀️', home: 'vilde', say: 'Hei, Sofia!', pitch: 1.4 },
  gris: { name: 'GRISEN', emoji: '🐷', home: 'gard', say: 'Nøff nøff!', pitch: .7 },
  pusen: { name: 'PUSEN', emoji: '🐱', home: 'hjem', say: 'Mjau!', pitch: 1.6 },
  anda: { name: 'ANDA', emoji: '🦆', home: 'lianvannet', say: 'Kvakk!', pitch: 1.3 },
  fido: { name: 'FIDO', emoji: '🐶', home: 'barnehage', say: 'Voff!', pitch: .95 },
  stjerne: { name: 'STJERNE', emoji: '🦄', home: 'ishall', say: 'Ihihi!', pitch: 1.8 },
};

const KEY = 'sofiaby.v1';
export function freshSave() {
  return {
    v: 2, day: 1, t: 0, night: false,
    brushedMorning: false, brushedEvening: false, streak: 0, best: 0, prizes: [], germ: false, lostAt: 0, totalBrush: 0,
    stars: 0, totalStars: 0,
    unlocked: { car: true }, ride: 'car', colour: '#14171c', skin: null, behind: 'none', horn: true, hover: false,
    visits: {}, rounds: {}, kindergartenRewards: 0,
    friends: Object.fromEntries(Object.keys(FRIENDS).map(k => [k, { met: false, hearts: 0, fedDay: 0, gifts: 0 }])),
    party: [], pantry: [], flock: false,
    bag: {}, wish: null, paintings: [],
    level: { read: 3, write: 3, readOk: 0, writeOk: 0 }, words: {},
    letterDay: 0, letterRead: false,
    settings: { dayMinutes: 15, music: true, voice: true, sfx: true, readAloud: true, season: 'auto' }, // readAloud: the reading help (she cannot read yet)
    place: 'hjem', inside: true, asleep: true,
  };
}
// One object for the whole game: it is filled in place (the build shares names by value, so SAVE itself is never replaced).
export const SAVE = freshSave();
function replaceSave(next) { for (const k of Object.keys(SAVE)) delete SAVE[k]; Object.assign(SAVE, next); }
export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw), base = freshSave();
      replaceSave({ ...base, ...s, settings: { ...base.settings, ...(s.settings || {}) }, level: { ...base.level, ...(s.level || {}) },
        friends: Object.fromEntries(Object.keys(FRIENDS).map(k => [k, { ...base.friends[k], ...((s.friends || {})[k] || {}) }])) });
      // (22 December 2026) As many as she likes may come along. Those who were left in the room as guests when only three could, come too.
      SAVE.party = [...new Set([...(SAVE.party || []), ...(Array.isArray(SAVE.guests) ? SAVE.guests : [])])].filter(k => FRIENDS[k] && SAVE.friends[k].met); delete SAVE.guests;
      if (SAVE.ride === 'spider' && SAVE.colour === '#7b4cc2' && !SAVE.unlocked.col_LILLA) SAVE.colour = '#14171c'; // the spider is black now, unless she painted it purple herself
      if (SAVE.ride === 'cat' && SAVE.colour === '#e07b39') SAVE.colour = CAT_TABBY; // (22 December 2026) the cat is a brown tabby now; it was ginger
      // (28 November 2026) The day is 15 minutes now, not 10: a save still on the old default moves with it.
      if ((s.v || 1) < 2) { if (SAVE.settings.dayMinutes === 10) SAVE.settings.dayMinutes = 15; SAVE.v = 2; }
      SAVE.bag = SAVE.bag && typeof SAVE.bag === 'object' ? SAVE.bag : {}; SAVE.paintings = Array.isArray(SAVE.paintings) ? SAVE.paintings.slice(0, 5) : [];
    }
  } catch { replaceSave(freshSave()); }
  return SAVE;
}
let pending = null;
export function persist(now = false) {
  const write = () => { pending = null; try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch { } };
  if (now) { clearTimeout(pending); write(); return; }
  if (!pending) pending = setTimeout(write, 800);
}
export function resetSave() { replaceSave(freshSave()); try { localStorage.removeItem(KEY); } catch { } persist(true); }
export const has = id => !!SAVE.unlocked[id];
export function addStars(n) { SAVE.stars += n; SAVE.totalStars += Math.max(0, n); persist(); }
export function friend(id) { return SAVE.friends[id]; }

// The game's own functions (unlock, meet a friend, play a game …), filled in by main.js. Places and games call them through this.
export const GAME = {};
