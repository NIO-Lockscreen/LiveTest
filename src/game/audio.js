// Sound: little effects made with Web Audio (no files), the friends' "talk" (a babble of blips, one per letter, in each friend's own pitch,
// as the villagers in Animal Crossing talk), the car game's background music and horns (music.js from Sofiatur), and the voice.
// The voice is the device's own Norwegian voice (speechSynthesis). It reads only what helps: greetings, bedtime, tooth brushing.
// In the word games it never reads the answers: reading them is the game.

let ctx = null, out = null, fxBus = null, room = null;
function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C(); out = ctx.createGain(); out.gain.value = .55; out.connect(ctx.destination);
    // (28 November 2026) The effects get a little chain of their own: a soft top, a compressor that keeps loud and quiet sounds even,
    // and a short room for a touch of warmth (a decaying noise as the room's echo).
    fxBus = ctx.createGain(); const top = ctx.createBiquadFilter(), comp = ctx.createDynamicsCompressor();
    top.type = 'lowpass'; top.frequency.value = 8500; comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = .004; comp.release.value = .15;
    fxBus.connect(top).connect(comp).connect(out);
    const conv = ctx.createConvolver(), n = Math.floor(ctx.sampleRate * .7), ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4; }
    conv.buffer = ir; room = ctx.createGain(); room.gain.value = .9; room.connect(conv).connect(comp);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function unlockAudio() { ac(); }
// The game's own audio context and its output (the boombox and the soundtrack play through it: it is unlocked by START, so they may
// start from any tap later).
export function audioOut() { const c = ac(); return c ? { ctx: c, out } : null; }
let sfxOn = () => true;
export function setSfxGate(fn) { sfxOn = fn; }
const J = (a = .04) => 1 + (Math.random() * 2 - 1) * a; // a little different each time, so the same sound never nags
// A tone: freq, delay, length, volume, wave, slide-to; cut: a lowpass; rev: how much goes to the room.
function tone(f, d = 0, len = .15, vol = .12, type = 'sine', slide = 0, { attack = .008, rev = .12, cut = 0, q = .7 } = {}) {
  const c = ac(); if (!c || !sfxOn()) return;
  const t = c.currentTime + d, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0008, t + len);
  let node = o; if (cut) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; fl.Q.value = q; node = o.connect(fl); }
  node.connect(g); g.connect(fxBus); if (rev) { const r = c.createGain(); r.gain.value = rev; g.connect(r).connect(room); }
  o.start(t); o.stop(t + len + .05);
}
// Noise through a filter that may sweep (from freq to sweep), for whooshes, splashes, rustles and clicks.
function noise(d = 0, len = .3, vol = .08, freq = 900, { type = 'bandpass', q = 1, sweep = 0, rev = .1, attack = .005 } = {}) {
  const c = ac(); if (!c || !sfxOn()) return;
  const t = c.currentTime + d, n = Math.max(1, Math.floor(c.sampleRate * len)), b = c.createBuffer(1, n, c.sampleRate), data = b.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = b; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0008, t + len);
  s.connect(f).connect(g); g.connect(fxBus); if (rev) { const r = c.createGain(); r.gain.value = rev; g.connect(r).connect(room); }
  s.start(t); s.stop(t + len + .02);
}
// Tuned percussion: a bell (with its odd overtones), and a soft marimba.
const bell = (f, d = 0, len = .6, vol = .06, rev = .3) => { tone(f, d, len, vol, 'sine', 0, { rev }); tone(f * 2.76, d, len * .45, vol * .22, 'sine', 0, { rev }); tone(f * 5.4, d, len * .2, vol * .08, 'sine', 0, { rev }); };
const mallet = (f, d = 0, vol = .09) => { tone(f, d, .38, vol, 'sine', 0, { attack: .003, rev: .15 }); tone(f * 4, d, .09, vol * .18, 'sine', 0, { attack: .002, rev: 0 }); };
// A cry that moves through pitches: [[seconds, Hz], …], for the animals (a cat's mjau, a sheep's bææ …). vib/trem: wobble in pitch/loudness.
function cry(points, len, { type = 'sawtooth', cut = 1500, q = 1, vol = .07, vib = 0, vibHz = 6, trem = 0, tremHz = 9, d = 0, band = false } = {}) {
  const c = ac(); if (!c || !sfxOn()) return;
  const t = c.currentTime + d, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(points[0][1], t); for (const [at, hz] of points.slice(1)) o.frequency.linearRampToValueAtTime(hz, t + at);
  if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = vibHz; lg.gain.value = vib; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + len + .05); }
  f.type = band ? 'bandpass' : 'lowpass'; f.frequency.value = cut; f.Q.value = q;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .03); g.gain.setValueAtTime(vol, t + len * .7); g.gain.exponentialRampToValueAtTime(.0008, t + len);
  let tail = g; if (trem) { const tg = c.createGain(), l = c.createOscillator(), lg = c.createGain(); tg.gain.value = 1 - trem; l.frequency.value = tremHz; lg.gain.value = trem; l.connect(lg).connect(tg.gain); l.start(t); l.stop(t + len + .05); g.connect(tg); tail = tg; }
  o.connect(f).connect(g); tail.connect(fxBus); const r = c.createGain(); r.gain.value = .12; tail.connect(r).connect(room);
  o.start(t); o.stop(t + len + .05);
}
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const ANIMALS = {
  katt: () => cry([[0, 520], [.18, 820], [.45, 470]], .5, { cut: 1700, q: 2, vol: .06, vib: 8 }),
  hund: () => { for (const d of [0, .24]) { noise(d, .09, .06, 800, { type: 'lowpass' }); cry([[0, 300], [.1, 180]], .12, { type: 'square', cut: 1100, vol: .05, d }); } },
  gris: () => { for (const d of [0, .2]) { cry([[0, 120], [.12, 85]], .16, { cut: 520, q: 3, vol: .09, d }); noise(d, .14, .035, 350, { type: 'lowpass' }); } },
  and: () => { for (const d of [0, .22]) cry([[0, 440], [.15, 300]], .18, { cut: 1150, q: 5, vol: .08, band: true, d }); },
  kylling: () => { for (const d of [0, .1, .2]) cry([[0, 2600], [.05, 3300]], .07, { type: 'sine', cut: 6000, vol: .05, d }); },
  hone: () => { for (const d of [0, .12, .24, .5]) cry([[0, 760], [.06, 640]], .08, { type: 'square', cut: 2200, vol: .035, d }); },
  sau: () => cry([[0, 330], [.6, 290]], .75, { cut: 1900, q: 2, vol: .06, trem: .5, tremHz: 9 }),
  ku: () => cry([[0, 118], [.5, 112], [.9, 96]], 1, { cut: 650, q: 3, vol: .1, vib: 2, vibHz: 4 }),
  hest: () => cry([[0, 620], [.25, 920], [.6, 520]], .65, { cut: 2600, q: 2, vol: .06, vib: 40, vibHz: 14 }),
};
export const sfx = {
  tap: () => { tone(1250 * J(), 0, .05, .05, 'sine', 850, { rev: .05 }); noise(0, .02, .02, 3200, { type: 'highpass', rev: 0 }); },
  pop: () => tone(480 * J(), 0, .1, .09, 'sine', 1150 * J(), { rev: .08 }),
  // Footsteps, very soft: a rustle on grass, a knock on a wooden floor.
  step: (surface = 'grass') => { if (surface === 'wood') { tone(170 * J(.12), 0, .05, .028, 'sine', 115, { rev: .05 }); noise(0, .03, .01, 1600, { rev: 0 }); } else noise(0, .07, .016 * J(.3), 900 * J(.2), { q: .6, rev: 0 }); },
  // A rising note for each right letter or answer in a row (Ordreisen's ladder), now on a marimba.
  ladder: i => { const st = PENTA[Math.min(i, PENTA.length - 1)]; mallet(523 * 2 ** (st / 12)); },
  right: () => { [0, 4, 7, 12].forEach((st, i) => mallet(523 * 2 ** (st / 12), i * .07, .08)); bell(2093, .3, .7, .03); },
  // Wrong: a soft "oops" (two low notes), never a buzzer.
  wrong: () => { tone(330, 0, .18, .07, 'triangle', 300, { cut: 1400 }); tone(247, .15, .26, .065, 'triangle', 220, { cut: 1200 }); },
  star: () => { bell(1568, 0, .5, .05); bell(2093, .08, .6, .045); },
  coin: () => { bell(1318 * J(.02), 0, .4, .05); bell(1760 * J(.02), .07, .55, .045); },
  fanfare: () => { [392, 523, 659, 784].forEach((f, i) => tone(f, i * .1, .32, .055, 'sawtooth', 0, { cut: 2000, attack: .02, rev: .2 })); [523, 659, 784, 1046].forEach(f => tone(f, .42, .9, .04, 'sawtooth', 0, { cut: 1800, attack: .03, rev: .3 })); [1568, 2093, 2637].forEach((f, i) => bell(f, .5 + i * .06, .5, .025)); },
  // Doors: a hinge that creaks a little and the latch; sliding glass doors that hiss open with the shop's chime; a garage door that rumbles up.
  // A piano note: a struck string, bright at first and dying away, with its octave and a little of the fifth above.
  piano: f => { tone(f, 0, 1.8, .1, 'triangle', 0, { attack: .003, rev: .25, cut: 3600 }); tone(f * 2, 0, .9, .035, 'sine', 0, { attack: .003, rev: .2 }); tone(f * 3, 0, .35, .012, 'sine', 0, { attack: .002, rev: .1 }); },
  // The phone ringing at the other end: a bright two-tone trill, twice.
  ring: () => { for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) tone(i % 2 ? 1318 : 1046, k * .55 + i * .045, .05, .035, 'sine', 0, { rev: .08 }); },
  door: () => { tone(150 * J(), 0, .32, .03, 'sawtooth', 210, { cut: 900, q: 4 }); noise(0, .22, .02, 650, { q: 3 }); tone(2300, .3, .03, .035, 'square', 1500, { cut: 4000, rev: .05 }); noise(.3, .04, .04, 3000, { rev: .05 }); },
  slide: () => { noise(0, .5, .05, 3000, { sweep: 900, q: .8 }); bell(1046, .42, .7, .035); bell(784, .6, .8, .035); },
  roll: () => { noise(0, 1.4, .06, 240, { type: 'lowpass', q: 1.5, rev: .05 }); for (let i = 0; i < 10; i++) tone(85 * J(.1), .05 + i * .12, .06, .025, 'square', 0, { cut: 500, rev: 0 }); },
  splash: () => { noise(0, .55, .12, 1500, { sweep: 450, q: .7, rev: .2 }); for (let i = 0; i < 5; i++) tone(1100 + Math.random() * 900, .08 + Math.random() * .35, .06, .03, 'sine', 1800, { rev: .2 }); },
  whoosh: () => noise(0, .6, .07, 400 * J(.2), { sweep: 1700, q: 1.2, rev: .15, attack: .15 }),
  slip: () => { tone(500, 0, .5, .07, 'sine', 120); noise(0, .3, .05, 2000); },
  boing: () => { cry([[0, 200 * J()], [.3, 620 * J()], [.45, 560]], .45, { type: 'sine', cut: 5000, vol: .09, vib: 25, vibHz: 18 }); },
  sparkle: () => { for (let i = 0; i < 5; i++) bell(1046 * 2 ** (PENTA[3 + Math.floor(Math.random() * 7)] / 12), i * .055, .45, .028, .45); },
  snore: () => { tone(110, 0, .9, .05, 'sawtooth', 90, { cut: 500 }); },
  lost: () => { [7, 4, 0, -5].forEach((st, i) => tone(392 * 2 ** (st / 12), i * .18, .38, .07, 'triangle', 0, { cut: 1600, rev: .25 })); noise(.6, .4, .04, 300); },
  germ: () => { tone(880, 0, .08, .045, 'square', 1200, { cut: 3000 }); tone(700, .1, .1, .045, 'square', 500, { cut: 3000 }); },
  launch: () => { noise(0, 2.4, .15, 300, { type: 'lowpass', sweep: 1200, rev: .2 }); tone(80, 0, 2.4, .07, 'sawtooth', 300, { cut: 700 }); },
  // Sleigh bells: the first bars of Jingle Bells, with a shake of little bells under each note (22 December 2026).
  jingle: () => { [[659, 0], [659, .2], [659, .4], [659, .75], [659, .95], [659, 1.15], [659, 1.5], [784, 1.7], [523, 1.9], [587, 2.15], [659, 2.3]].forEach(([f, d]) => { bell(f * 2, d, .5, .04); for (let i = 0; i < 2; i++) noise(d + i * .09, .06, .02, 7000, { type: 'highpass', rev: .1 }); }); },
  // A jump and its landing, the wind of a power, a snowman that bursts, a treat picked up (n: how many in a row, a rising note).
  jump: () => { tone(260 * J(), 0, .28, .09, 'sine', 780, { rev: .1 }); noise(0, .2, .03, 700, { sweep: 2200, rev: .05 }); },
  land: () => { tone(120 * J(), 0, .16, .11, 'sine', 55, { rev: .05 }); noise(0, .22, .06, 420, { type: 'lowpass' }); },
  power: () => { [0, 4, 7, 12, 16, 19, 24].forEach((st, i) => tone(330 * 2 ** (st / 12), i * .055, .3, .05, 'sawtooth', 0, { cut: 2600, rev: .25 })); noise(0, 1.1, .08, 300, { sweep: 3200, q: .8, rev: .2, attack: .2 }); },
  crunch: () => { noise(0, .16, .13, 900, { type: 'lowpass', q: .8 }); noise(.05, .2, .07, 2600, { q: .6 }); tone(190 * J(), 0, .12, .08, 'triangle', 80); },
  // The friends watching her eat: a soft munch of popcorn, and a little crowd that cheers and claps.
  munch: () => { noise(0, .05, .022 * J(.3), 1900 * J(.2), { q: .9, rev: .03 }); noise(.09, .05, .018, 1500 * J(.2), { q: .9, rev: .03 }); },
  cheer: () => { for (let i = 0; i < 6; i++) { const f = 300 * J(.35), d = Math.random() * .16; cry([[0, f], [.16, f * 1.6], [.6, f * 1.3]], .7, { cut: 1500, q: 1.6, vol: .024, vib: 9, d }); } for (let i = 0; i < 14; i++) noise(.05 + Math.random() * .8, .03, .03, 1500 * J(.3), { q: 1.4, rev: .12 }); },
  treat: (n = 0) => { const st = PENTA[Math.min(n, PENTA.length - 1)]; mallet(659 * 2 ** (st / 12), 0, .085); bell(1318 * 2 ** (st / 12), .04, .3, .025); },
  // An engine: a few low putts (the tractor, the ice machine, the car's horn on the tractor).
  engine: () => { for (let i = 0; i < 5; i++) tone(68 * J(.08), i * .085, .08, .07, 'square', 55, { cut: 380, rev: .03 }); },
  // New (28 November 2026): something flying into the bag; a gift given; a stroke of the paintbrush; a panel opening; arriving at a place.
  collect: () => { [1046, 1318, 1568].forEach((f, i) => bell(f * J(.01), i * .06, .4, .04)); bell(2093, .2, .5, .03); },
  give: () => { [523, 659, 784].forEach((f, i) => mallet(f, i * .1, .08)); bell(1046, .32, .8, .045); },
  brush: () => noise(0, .14, .018, 2600 * J(.2), { q: .5, rev: 0, attack: .03 }),
  page: () => noise(0, .14, .025, 1800, { sweep: 4200, q: .7, rev: .05, attack: .02 }),
  arrive: () => { [392, 523, 659].forEach((f, i) => mallet(f, i * .11, .09)); bell(784, .33, .9, .05); bell(1568, .4, .7, .02); },
  // The big duck's own great call, when it takes off (22 December 2026).
  kvakk: () => { for (const [d, f] of [[0, 330], [.42, 300]]) { cry([[0, f], [.1, f * 1.12], [.36, f * .55]], .4, { cut: 950, q: 3, vol: .15, band: true, d }); cry([[0, f / 2], [.36, f * .28]], .4, { cut: 600, vol: .06, d }); } },
  // The rubber duck's squeak: squeezed, and let go.
  squeak: () => { cry([[0, 620], [.06, 1500 * J(.04)], [.15, 1180]], .17, { type: 'square', cut: 2600, vol: .05 }); cry([[0, 900], [.08, 1720 * J(.04)], [.26, 760]], .28, { type: 'square', cut: 2400, vol: .045, d: .2 }); },
  // The animals' own voices: katt, hund, gris, and (duck), kylling, hone, sau, ku, hest.
  animal: kind => ANIMALS[kind]?.(),
};

// The friends' talk: one blip per letter (vowels a little longer), pitched for the speaker. It stops if a new line starts.
let babbleId = 0;
export function babble(text, pitch = 1) {
  const id = ++babbleId, letters = String(text).replace(/[^\p{L}]/gu, '').slice(0, 26);
  const base = 330 * pitch;
  [...letters].forEach((ch, i) => {
    setTimeout(() => {
      if (id !== babbleId) return;
      const v = 'AEIOUYÆØÅaeiouyæøå'.includes(ch), code = ch.toUpperCase().charCodeAt(0);
      tone(base * (1 + ((code * 7) % 9) / 14), 0, v ? .09 : .055, .055, 'square', 0, { cut: 2600, rev: .05 });
    }, i * 62);
  });
  return letters.length * 62;
}

// The voice. Norwegian Bokmål if the device has it (on the iPad: Nora); emoji are not read.
let voice = null, voiceOn = () => true, duckFn = () => { };
export function setVoiceGate(fn) { voiceOn = fn; }
export function setDucking(fn) { duckFn = fn; }
function findVoice() {
  if (!('speechSynthesis' in window)) return null;
  const vs = speechSynthesis.getVoices();
  return vs.find(v => /nb[-_]NO/i.test(v.lang)) || vs.find(v => /no[-_]NO|^no$/i.test(v.lang)) || vs.find(v => /^nn|^da|^sv/i.test(v.lang)) || null;
}
if ('speechSynthesis' in window) { voice = findVoice(); speechSynthesis.onvoiceschanged = () => { voice = findVoice(); }; }
// queue: after what is being said (a task after its instruction), instead of cutting it off.
export function say(text, { rate = .95, pitch = 1.05, force = false, queue = false } = {}) {
  if (!('speechSynthesis' in window) || (!voiceOn() && !force)) return;
  const t = String(text).replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
  if (!t) return;
  try {
    if (!queue) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(spokenText(t));
    u.lang = 'nb-NO'; if (voice) u.voice = voice; u.rate = rate; u.pitch = pitch;
    u.onstart = () => duckFn(true); u.onend = u.onerror = () => duckFn(false);
    speechSynthesis.speak(u);
  } catch { }
}
export function unlockVoice() { try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch { } }
export function hush() { try { speechSynthesis.cancel(); } catch { } duckFn(false); }
// Words in capitals are read as words, not spelled (Sofiatur's spoken()): "SOFIABY" becomes "Sofiaby", and two-letter words too ("HOPP TO",
// "JEG VIL HA EN KAKE"); a single letter stays a letter (the letters she writes). PEG is "pegg".
function spokenText(t) {
  return t.replace(/\bPEG\b/g, 'pegg').replace(/(^|[^\p{L}])(\p{Lu})(\p{Lu}+)(?!\p{L})/gu, (m, pre, a, b) => pre + a + b.toLowerCase());
}

// The car game's music and horns. The horns are real recordings (CC0, src/sounds/SOURCES.md), here as data: URLs.
let music = null;
export function getMusic() {
  if (!music) {
    const horns = {};
    for (const k of ['car', 'cat', 'dog', 'duck', 'rocket', 'unicorn', 'firetruck', 'balloon', 'trex', 'pig']) if (SOUND_FILES['horn-' + k]) horns[k] = SOUND_FILES['horn-' + k];
    music = createMusic({ horns });
  }
  return music;
}
