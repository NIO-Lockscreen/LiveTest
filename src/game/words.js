// Words and pictures, taken from Sofia's word game Ordreisen (Sofialite): every word has one clear emoji, so the picture is the whole clue.
// Ordered by length; the games start at three letters and grow as she masters them (SAVE.level).
export const WORDS = {
  2: [['IS', '🍦'], ['KU', '🐮'], ['BI', '🐝'], ['ØY', '🏝️'], ['TE', '🍵'], ['UR', '⌚'], ['TV', '📺'], ['BY', '🏙️']],
  3: [['SOL', '☀️'], ['HUS', '🏠'], ['BIL', '🚗'], ['BOK', '📖'], ['EGG', '🥚'], ['MUS', '🐭'], ['SKO', '👟'], ['APE', '🐒'], ['TRE', '🌳'], ['BÅT', '⛵'], ['FLY', '✈️'], ['REV', '🦊'], ['ULV', '🐺'], ['SAU', '🐑'], ['OST', '🧀'], ['SEL', '🦭'], ['SNØ', '❄️'], ['TOG', '🚂'], ['ØRN', '🦅'], ['HAI', '🦈'],
    ['AND', '🦆'], ['HAV', '🌊'], ['LYN', '⚡'], ['BÅL', '🔥'], ['RIS', '🍚'], ['ØYE', '👁️'], ['ØRE', '👂'], ['FOT', '🦶'], ['ARM', '💪'], ['SAG', '🪚'], ['LYS', '🕯️'], ['SKY', '☁️'], ['ORM', '🪱']],
  4: [['KATT', '🐱'], ['HUND', '🐶'], ['FISK', '🐟'], ['EPLE', '🍎'], ['HATT', '🎩'], ['LØVE', '🦁'], ['SOPP', '🍄'], ['BALL', '⚽'], ['KAKE', '🍰'], ['STOL', '🪑'], ['MELK', '🥛'], ['BUSS', '🚌'], ['MÅNE', '🌙'], ['GRIS', '🐷'], ['UGLE', '🦉'], ['REGN', '🌧️'], ['VANN', '💧'], ['BRØD', '🍞'], ['ROSE', '🌹'],
    ['HEST', '🐴'], ['GEIT', '🐐'], ['HØNE', '🐔'], ['HVAL', '🐋'], ['FUGL', '🐦'], ['MAUR', '🐜'], ['ØGLE', '🦎'], ['REKE', '🦐'], ['DRUE', '🍇'], ['PÆRE', '🍐'], ['MAIS', '🌽'], ['KIWI', '🥝'], ['TACO', '🌮'], ['SAFT', '🧃'], ['BRUS', '🥤'], ['SMØR', '🧈'], ['NØTT', '🥜'],
    ['SAKS', '✂️'], ['SÅPE', '🧼'], ['SENG', '🛏️'], ['DUSJ', '🚿'], ['TELT', '⛺'], ['SKIP', '🚢'], ['RING', '💍'], ['SOKK', '🧦'], ['TANN', '🦷'], ['NESE', '👃'], ['MUNN', '👄'], ['HÅND', '✋'], ['BABY', '👶'], ['KOST', '🧹']],
  5: [['BJØRN', '🐻'], ['TIGER', '🐯'], ['DRAGE', '🐉'], ['PIZZA', '🍕'], ['ROBOT', '🤖'], ['KRONE', '👑'], ['PANDA', '🐼'], ['KOALA', '🐨'], ['SEBRA', '🦓'], ['LAMPE', '💡'], ['FROSK', '🐸'], ['SLOTT', '🏰'], ['KLOVN', '🤡'],
    ['BANAN', '🍌'], ['TOMAT', '🍅'], ['MELON', '🍉'], ['AGURK', '🥒'], ['POTET', '🥔'], ['PØLSE', '🌭'], ['SUPPE', '🍲'], ['SALAT', '🥗'],
    ['SVANE', '🦢'], ['SNEGL', '🐌'], ['LARVE', '🐛'], ['BILLE', '🪲'], ['KAMEL', '🐫'], ['EKORN', '🐿️'],
    ['HYTTE', '🛖'], ['KIRKE', '⛪'], ['SKOLE', '🏫'], ['FJELL', '⛰️'], ['SPEIL', '🪞'], ['GITAR', '🎸'], ['PIANO', '🎹'],
    ['JAKKE', '🧥'], ['KJOLE', '👗'], ['BUKSE', '👖'], ['MOBIL', '📱'], ['BØTTE', '🪣'], ['SVAMP', '🧽'], ['STIGE', '🪜'], ['KONGE', '🤴'], ['NISSE', '🎅'], ['ENGEL', '👼'], ['FLAGG', '🚩']],
  6: [['SYKKEL', '🚲'], ['SITRON', '🍋'], ['ANANAS', '🍍'], ['GULROT', '🥕'], ['VAFFEL', '🧇'], ['KRABBE', '🦀'], ['SLANGE', '🐍'], ['PÅFUGL', '🦚'], ['DELFIN', '🐬'],
    ['HJERTE', '❤️'], ['KLOKKE', '⏰'], ['NØKKEL', '🔑'], ['TROMME', '🥁'], ['FIOLIN', '🎻'], ['HAMMER', '🔨'], ['PENSEL', '🖌️'], ['STRAND', '🏖️'], ['VULKAN', '🌋'], ['PLANET', '🪐'], ['BLOMST', '🌷'], ['RAKETT', '🚀'],
    ['SKJERF', '🧣'], ['HANSKE', '🧤'], ['STØVEL', '👢'], ['KAMERA', '📷'], ['TENNIS', '🎾'], ['BLYANT', '✏️']],
  7: [['ELEFANT', '🐘'], ['SJIRAFF', '🦒'], ['PINGVIN', '🐧'], ['LEOPARD', '🐆'], ['KYLLING', '🐥'], ['TRAKTOR', '🚜'], ['BALLONG', '🎈'], ['REGNBUE', '🌈']],
};
export const ALL_WORDS = Object.values(WORDS).flat();
export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ'.split('');
const COMMON = 'ABDEFGHIJKLMNOPRSTUVYÆØÅ'.split('');
// Letters children often mix up: the decoys are these more often than not (Ordreisen's FORVEKSLING).
export const CONFUSABLE = { B: ['D', 'P'], D: ['B', 'T'], P: ['B'], T: ['D'], M: ['N'], N: ['M'], E: ['Æ', 'I'], Æ: ['E', 'Å'], O: ['Å', 'U'], Å: ['O', 'Æ'], U: ['Y', 'O'], Y: ['U', 'I'], I: ['Y', 'E'], F: ['V'], V: ['F'], G: ['K'], K: ['G'], S: ['F'], R: ['L'], L: ['R'] };
export function decoyLetter(letter, exclude) {
  const c = (CONFUSABLE[letter] || []).filter(l => !exclude.includes(l));
  if (c.length && Math.random() < .7) return c[Math.floor(Math.random() * c.length)];
  const rest = COMMON.filter(l => !exclude.includes(l));
  return rest[Math.floor(Math.random() * rest.length)];
}
// Words that look alike (HUS/MUS): the distractors in the reading games, so the picture cannot be matched by its first letter alone.
export function similarWords(W, n = 2, pool = ALL_WORDS.map(x => x[0])) {
  const scored = pool.filter(w => w !== W && w.length >= 3).map(w => {
    let s = 0;
    if (w.length === W.length) { s += 3; let d = 0; for (let i = 0; i < w.length; i++) if (w[i] !== W[i]) d++; if (d === 1) s += 6; if (w[0] === W[0]) s += 2; }
    else if (Math.abs(w.length - W.length) === 1) { s += 1; if (w[0] === W[0]) s += 2; }
    if (w.slice(-2) === W.slice(-2)) s += 1.5;
    return [w, s + Math.random() * 1.5];
  }).sort((a, b) => b[1] - a[1]);
  return scored.slice(0, n).map(x => x[0]);
}
export const emojiOf = w => (ALL_WORDS.find(x => x[0] === w) || [])[1] || '❓';
// A word of length len (or the nearest), avoiding the recent ones. Weak words (missed before) come back more often.
const recent = [];
export function wordOfLength(len, filter = () => true, stats = {}) {
  let list = [];
  for (let d = 0; d <= 4 && list.length < 3; d++) list = [...(WORDS[len - d] || []), ...(d ? WORDS[len + d] || [] : [])].filter(([w]) => filter(w));
  if (!list.length) list = ALL_WORDS.filter(([w]) => filter(w));
  const fresh = list.filter(([w]) => !recent.includes(w));
  const from = fresh.length ? fresh : list;
  const weak = from.filter(([w]) => (stats[w]?.miss || 0) > (stats[w]?.ok || 0));
  const pickFrom = weak.length && Math.random() < .35 ? weak : from;
  const it = pickFrom[Math.floor(Math.random() * pickFrom.length)];
  recent.push(it[0]); if (recent.length > 12) recent.shift();
  return it;
}

// Groceries for the KIWI shopping list and the farm. Short words first.
export const FOODS = [['EPLE', '🍎'], ['MELK', '🥛'], ['BRØD', '🍞'], ['OST', '🧀'], ['EGG', '🥚'], ['RIS', '🍚'], ['MAIS', '🌽'], ['PÆRE', '🍐'], ['DRUE', '🍇'], ['KIWI', '🥝'], ['SMØR', '🧈'], ['SAFT', '🧃'], ['FISK', '🐟'], ['KAKE', '🍰'], ['TACO', '🌮'], ['NØTT', '🥜'],
  ['BANAN', '🍌'], ['TOMAT', '🍅'], ['MELON', '🍉'], ['AGURK', '🥒'], ['POTET', '🥔'], ['PØLSE', '🌭'], ['PIZZA', '🍕'], ['SUPPE', '🍲'], ['GULROT', '🥕'], ['SITRON', '🍋'], ['ANANAS', '🍍'], ['VAFFEL', '🧇']];
// The farm: which animal (definite form, as in the sentence) likes which food.
export const FARM = [
  { id: 'gris', the: 'GRISEN', emoji: '🐷', likes: ['EPLE', 'POTET', 'MAIS', 'BRØD', 'GULROT'] },
  { id: 'ku', the: 'KUA', emoji: '🐮', likes: ['MAIS', 'EPLE', 'GULROT', 'BRØD'] },
  { id: 'hone', the: 'HØNA', emoji: '🐔', likes: ['MAIS', 'RIS', 'BRØD'] },
  { id: 'hest', the: 'HESTEN', emoji: '🐴', likes: ['EPLE', 'GULROT', 'BRØD'] },
  { id: 'sau', the: 'SAUEN', emoji: '🐑', likes: ['EPLE', 'GULROT', 'MAIS'] },
  { id: 'geit', the: 'GEITA', emoji: '🐐', likes: ['BRØD', 'EPLE', 'GULROT', 'POTET'] },
];
// "Ludvig sier": the word on his sign and the picture on the buttons (the buttons have no words).
export const ACTIONS = [
  { w: 'HOPP', e: '🦘' }, { w: 'VINK', e: '👋' }, { w: 'SNURR', e: '🌀' }, { w: 'DANS', e: '💃' }, { w: 'SITT', e: '🪑' }, { w: 'SOV', e: '😴' }, { w: 'KLAPP', e: '👏' }, { w: 'LØP', e: '🏃' }, { w: 'LE', e: '😂' }, { w: 'BUKK', e: '🙇' },
];
// Planets for the rocket base, as in Sofia's space game (painted with CSS gradients there; here too).
export const PLANETS = [
  { w: 'SOL', css: 'radial-gradient(circle at 35% 35%,#fff6a8,#ffc21a 55%,#ff8a00)', glow: '#ffb300' },
  { w: 'MÅNE', css: 'radial-gradient(circle at 35% 35%,#f4f4f0,#b9b9b4 60%,#8d8d88)', spots: true },
  { w: 'JORDA', css: 'radial-gradient(circle at 35% 35%,#7fd1ff,#2f7fd6 55%,#1b4f99)', land: true },
  { w: 'MARS', css: 'radial-gradient(circle at 35% 35%,#ffb08a,#e0582f 55%,#a5301a)' },
  { w: 'SATURN', css: 'radial-gradient(circle at 35% 35%,#fff0c2,#e6c37a 55%,#b98c43)', ring: true },
  { w: 'VENUS', css: 'radial-gradient(circle at 35% 35%,#fff3d1,#f0c98a 60%,#c99a52)' },
  { w: 'JUPITER', css: 'repeating-linear-gradient(170deg,#e9cfa8 0 10%,#c98f5f 10% 18%,#f3e1c5 18% 26%,#b77a4c 26% 32%)' },
  { w: 'NEPTUN', css: 'radial-gradient(circle at 35% 35%,#9fd8ff,#3b6fe0 55%,#1f3fa8)' },
  { w: 'PLUTO', css: 'radial-gradient(circle at 35% 35%,#fbe6d6,#c9a38a 60%,#8a6a58)' },
];
// The daily letter: who writes, and what they would like. Answered with two picture choices (who, what), never read aloud.
export const LETTER_GIFTS = [['EPLE', '🍎'], ['KAKE', '🍰'], ['BALL', '⚽'], ['BOK', '📖'], ['FISK', '🐟'], ['IS', '🍦'], ['HATT', '🎩'], ['SOKK', '🧦'], ['BLOMST', '🌷'], ['OST', '🧀']];
