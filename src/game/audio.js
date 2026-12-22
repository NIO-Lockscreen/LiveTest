// Sound: the effects, the friends' "talk" (a babble of blips, one per letter, in each friend's own pitch, as the villagers in Animal Crossing
// talk), the car game's horns (music.js from Sofiatur), and the voice.
// (22 December 2026) The effects are recordings now (samples.js): real snow under her feet, a real cow, a real shop door, and the little tunes
// are played on a marimba and a glockenspiel. The sounds made with Web Audio are still here, and play if a recording is not there.
// The voice is the device's own Norwegian voice (speechSynthesis). It reads only what helps: greetings, bedtime, tooth brushing.
// In the word games it never reads the answers: reading them is the game.

import { sample, noteOf, loadSamples } from './samples.js';

let ctx = null, out = null, fxBus = null, room = null, clipBus = null;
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
    clipBus = ctx.createGain(); clipBus.connect(comp); // the recordings keep their brightness
  }
  // (iOS also has a state of its own, 'interrupted', after a call or another app.)
  if (ctx.state !== 'running' && !document.hidden) ctx.resume?.()?.catch?.(() => { });
  return ctx;
}
export function unlockAudio() { const c = ac(); if (c) loadSamples(c); }
// Back from another app: the sound comes back with the first touch.
document.addEventListener('pointerdown', () => { if (ctx && ctx.state !== 'running') ac(); }, true);
// Out of sight (the home button, another tab): everything stops, also an engine that was running and the music, and goes on from there after.
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend?.()?.catch?.(() => { }); else ac(); });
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
// A recording. vol: loudness (they are all levelled alike); rate: how fast (and so how high), a little different each time (jit); d: later;
// at, len: only a part of it (at 'any': from a random place, for the strokes of a brush); rev: how much goes to the room; pan: from the left
// (-1) or the right; cut: a lowpass, for something far away. False if the recording is not there: then the caller plays the old sound.
export function clip(name, { vol = .4, rate = 1, jit = .04, d = 0, at = 0, len = 0, rev = .08, pan = 0, cut = 0 } = {}) {
  const c = ac(); if (!c) return true; const S = sample(name); if (!S) return false; if (!sfxOn()) return true;
  const t = c.currentTime + d, s = c.createBufferSource(), g = c.createGain(); s.buffer = S.buf; s.playbackRate.value = rate * J(jit);
  const from = at === 'any' ? S.at + Math.random() * Math.max(0, S.len - len - .05) : S.at + at;
  g.gain.setValueAtTime(vol, t); if (len) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.02, len * .25)); g.gain.setValueAtTime(vol, t + len * .6); g.gain.linearRampToValueAtTime(0, t + len); }
  let node = s; if (cut) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; node = s.connect(f); }
  node.connect(g); let end = g; if (pan && c.createStereoPanner) { end = c.createStereoPanner(); end.pan.value = pan; g.connect(end); }
  end.connect(clipBus); if (rev) { const r = c.createGain(); r.gain.value = rev; g.connect(r).connect(room); }
  s.start(t, from); if (len) s.stop(t + len + .02); return true;
}
// One note on a real instrument (the frequency in Hz); false if it is not there.
function note(ins, f, d = 0, vol = .2, rev = .15, len = 0) {
  const c = ac(); if (!c) return true; const S = noteOf(ins, 69 + 12 * Math.log2(f / 440)); if (!S) return false; if (!sfxOn()) return true;
  const t = c.currentTime + d, s = c.createBufferSource(), g = c.createGain(); s.buffer = S.buf; s.playbackRate.value = S.rate; g.gain.setValueAtTime(vol, t);
  s.connect(g).connect(clipBus); if (rev) { const r = c.createGain(); r.gain.value = rev; g.connect(r).connect(room); } s.start(t, S.at);
  if (len) { g.gain.setValueAtTime(vol, t + len); g.gain.linearRampToValueAtTime(0, t + len + .12); s.stop(t + len + .15); }
  return true;
}
// Tuned percussion: a bell (a glockenspiel), and a soft marimba; and the same two made of tones.
const bell = (f, d = 0, len = .6, vol = .06, rev = .3) => { if (note('glock', f, d, vol * 3.1, rev, len * 1.6)) return; ringing(f, d, len, vol, rev); };
const mallet = (f, d = 0, vol = .09) => { if (!note('marimba', f, d, vol * 3, .15)) knock(f, d, vol); };
const ringing = (f, d, len, vol, rev) => { tone(f, d, len, vol, 'sine', 0, { rev }); tone(f * 2.76, d, len * .45, vol * .22, 'sine', 0, { rev }); tone(f * 5.4, d, len * .2, vol * .08, 'sine', 0, { rev }); };
const knock = (f, d, vol) => { tone(f, d, .38, vol, 'sine', 0, { attack: .003, rev: .15 }); tone(f * 4, d, .09, vol * .18, 'sine', 0, { attack: .002, rev: 0 }); };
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
// The animals: the recordings (the cat, the dog, the pig, the duck and the horse are the horns' own), and the old cries.
const CALLS = { sau: ['fx-sheep', .3], ku: ['fx-cow', .4], hone: ['fx-hen', .3], kylling: ['fx-chick', .22] }, HORN_CALLS = { katt: ['horn-cat', .3], hund: ['horn-dog', .3], gris: ['horn-pig', .34], and: ['horn-duck', .3], hest: ['horn-unicorn', .28] };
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
// The sounds as they were, made with Web Audio: played while a recording is not there.
const SYNTH = {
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
let lastStep = 0;
export const sfx = {
  ...SYNTH,
  pop: () => clip('fx-pop', { vol: .3, jit: .12, rev: .05 }) || SYNTH.pop(),
  // Footsteps, soft: snow that creaks in winter, grass in summer, a wooden floor indoors.
  step: (surface = 'grass', vol = 1) => {
    if (surface === 'snow') { lastStep = 1 - lastStep; if (clip(lastStep ? 'fx-snow1' : 'fx-snow2', { vol: .13 * vol, jit: .1, rev: 0 })) return; }
    else if (clip(surface === 'wood' ? 'fx-wood' : 'fx-grass', { vol: (surface === 'wood' ? .16 : .1) * vol, jit: .1, rev: surface === 'wood' ? .06 : 0 })) return;
    SYNTH.step(surface === 'snow' ? 'grass' : surface);
  },
  wrong: () => { if (!(note('marimba', 330, 0, .24, .12) && note('marimba', 247, .17, .24, .12))) SYNTH.wrong(); },
  // Won! A brass "ta-da", a party popper and the children cheering.
  fanfare: () => { if (!clip('fx-tada', { vol: .34, jit: 0, rev: .12 })) return SYNTH.fanfare(); clip('fx-popper', { vol: .24, d: .05 }); clip('fx-kids', { vol: .17, d: .25, rev: .12 }); [1568, 2093, 2637].forEach((f, i) => bell(f, .55 + i * .07, .5, .025)); },
  piano: f => { if (!note('piano', f, 0, .42, .2)) SYNTH.piano(f); },
  ring: () => clip('fx-phone', { vol: .2, jit: 0 }) || SYNTH.ring(),
  door: () => clip('fx-door', { vol: .36, jit: .06 }) || SYNTH.door(),
  carDoor: () => clip('fx-shut', { vol: .34, rate: 1.15, jit: .05 }) || SYNTH.door(),
  // The great duck when it takes off: a real quack, played so slowly that it must come from something enormous.
  kvakk: () => { if (!clip('horn-duck', { vol: .8, rate: .52, jit: .03, rev: .25 })) SYNTH.kvakk(); },
  power: () => { SYNTH.power(); clip('fx-magic', { vol: .26, jit: 0, rev: .2 }); clip('fx-whoosh', { vol: .45, rate: .5, rev: .15 }); },
  jump: () => { SYNTH.jump(); clip('fx-whoosh', { vol: .2, rate: 1.15 }); },
  shut: () => clip('fx-shut', { vol: .26, jit: .06, rev: .14 }),
  // The shop: the glass doors glide, and the little bell over the door rings.
  slide: () => { if (!clip('fx-slide', { vol: .3 })) return SYNTH.slide(); clip('fx-shopbell', { vol: .26, d: .45, rev: .2 }); },
  roll: () => clip('fx-garage', { vol: .36 }) || SYNTH.roll(),
  // The till: beep, beep, and the drawer with its bell.
  scan: () => clip('fx-scan', { vol: .17, jit: 0 }) || SYNTH.tap(),
  till: () => { if (!clip('fx-scan', { vol: .17, jit: 0 })) return SYNTH.coin(); clip('fx-scan', { vol: .17, jit: 0, d: .28 }); clip('fx-till', { vol: .28, d: .62 }); },
  splash: (big = false) => { if (!clip('fx-splash', { vol: big ? .55 : .32, rate: big ? .72 : 1, jit: .1, rev: .15 })) return SYNTH.splash(); if (big) clip('fx-splash', { vol: .4, rate: .55, d: .12, rev: .25 }); },
  whoosh: () => clip('fx-whoosh', { vol: .3, rate: .8, jit: .15, rev: .12 }) || SYNTH.whoosh(),
  boing: () => clip('fx-boing', { vol: .26, jit: .1 }) || SYNTH.boing(),
  // Something magic: a run on the chimes, and a few high notes on the glockenspiel.
  sparkle: () => { if (!clip('fx-chimes', { vol: .16, jit: .08, rev: .25 })) return SYNTH.sparkle(); for (let i = 0; i < 4; i++) bell(1046 * 2 ** (PENTA[3 + Math.floor(Math.random() * 6)] / 12), .04 + i * .07, .4, .022, .4); },
  collect: () => { if (!clip('fx-magic', { vol: .24, jit: 0, rev: .15 })) SYNTH.collect(); },
  snore: () => clip('fx-snore', { vol: .2, rate: 1.12, jit: .05, cut: 3500 }) || SYNTH.snore(),
  launch: () => { if (!clip('fx-launch', { vol: .55, jit: 0, rev: .15 })) SYNTH.launch(); },
  // Sleigh bells: the first bars of Jingle Bells on the glockenspiel, with a real shake of bells under each note.
  jingle: () => { if (!sample('fx-bells')) return SYNTH.jingle(); [[659, 0], [659, .2], [659, .4], [659, .75], [659, .95], [659, 1.15], [659, 1.5], [784, 1.7], [523, 1.9], [587, 2.15], [659, 2.3]].forEach(([f, d], i) => { bell(f * 2, d, .5, .05); if (i % 3 === 0 || i > 5) clip('fx-bells', { vol: .16, d, jit: .06, rev: .1 }); }); },
  bells: (vol = .2) => clip('fx-bells', { vol, jit: .08, rev: .12 }),
  land: () => { SYNTH.land(); clip('fx-snowhit', { vol: .2, rate: .62, rev: .05 }); },
  // Snow that bursts: a snowman, a snow heap, the snow off a tree.
  crunch: () => { if (clip('fx-snowhit', { vol: .42, jit: .1 })) clip('fx-snow1', { vol: .28, rate: .8, d: .05 }); else SYNTH.crunch(); },
  // Eating: a bite, and the popcorn of those who watch.
  bite: () => clip('fx-bite', { vol: .34, jit: .1 }) || SYNTH.munch(),
  munch: () => clip('fx-munch', { vol: .2, rate: 1.05, jit: .2, rev: .03, pan: Math.random() * 1.2 - .6 }) || SYNTH.munch(),
  cheer: (big = false) => { if (!clip('fx-cheer', { vol: big ? .36 : .26, rate: 1.06, rev: .12 })) return SYNTH.cheer(); if (big) clip('fx-kids', { vol: .24, d: .1, rev: .12 }); },
  clap: () => clip('fx-clap', { vol: .24, rev: .1 }),
  giggle: (vol = 1) => clip('fx-giggle', { vol: .22 * vol, rate: 1.12, jit: .05 }),
  popper: () => clip('fx-popper', { vol: .3, jit: .1 }) || SYNTH.pop(),
  page: () => clip('fx-page', { vol: .22, jit: .12, rev: .03 }) || SYNTH.page(),
  brush: () => clip('fx-brush', { vol: .16, at: 'any', len: .2, rev: 0 }) || SYNTH.brush(),
  // The ice rink: a stroke of the skates.
  skate: () => clip('fx-skate', { vol: .2, jit: .1, rev: .12 }),
  // Brushing her teeth, and rinsing.
  scrub: () => clip('fx-teeth', { vol: .6, at: 'any', len: .34, rev: .03 }),
  ding: i => note('glock', 1046.5 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24, 26][Math.min(i, 15)] / 12), 0, .2, .2),
  gargle: () => clip('fx-gargle', { vol: .32, rate: 1.1 }),
  engine: () => loopBit('loop-tractor', 1.1, .3) || SYNTH.engine(),
  squeak: () => { if (!clip('fx-squeak', { vol: .3, jit: .06 })) SYNTH.squeak(); },
  roar: () => clip('horn-trex', { vol: .2, rate: 1.45, jit: .08 }) || babble('raaah', .5),
  birds: () => clip('fx-birds', { vol: .3, jit: .1, rev: .15 }) || babble('pip pip', 2.3),
  train: () => clip('fx-train', { vol: .34, jit: .02, rev: .15 }) || babble('tut tut', 1.3),
  pump: () => SYNTH.step('wood'), // the food pump's soft click
  // The horn of the old tractor.
  tractorHorn: () => { if (!clip('fx-horn-tractor', { vol: 1, jit: 0 })) return false; clip('fx-horn-tractor', { vol: 1, jit: 0, d: .72 }); return true; },
  horn: (name, rate = 1) => clip('horn-' + name, { vol: 1.1, rate, jit: 0, rev: .05 }),
  // The lullaby (Brahms), on a music box, with a harp under it.
  lullaby: () => {
    const ok = [[440, 0], [440, .4], [523.25, .8], [440, 1.45], [440, 1.85], [523.25, 2.25], [440, 2.9], [523.25, 3.3], [698.46, 3.7], [659.26, 4.35], [587.33, 4.75], [587.33, 5.15], [523.25, 5.55]].map(([f, d]) => note('chime', f, d, .2, .4) & note('glock', f * 2, d, .05, .4));
    if (!ok[0]) return false; for (const [d, ...fs] of [[.8, 174.6, 220, 261.6], [2.25, 174.6, 220, 261.6], [3.7, 174.6, 220, 349.2], [5.55, 174.6, 261.6, 440]]) fs.forEach((f, i) => note('harp', f, d + i * .16, .16, .35)); return true;
  },
  animal: (kind, vol = 1, far = {}) => {
    const call = CALLS[kind] || HORN_CALLS[kind]; if (!call) return;
    if (!clip(call[0], { vol: call[1] * vol, jit: .07, ...far }) && !far.cut) ANIMALS[kind]?.();
  },
};
// A stretch of one of the loops, as a sound of its own (a tractor that coughs into life).
function loopBit(name, len, vol) { return clip(name, { vol, at: 'any', len, rev: .04 }); }

// The friends' talk, in no language at all: one little sound per syllable, in the speaker's own pitch. (22 December 2026) It is a voice now, not
// a beep: a buzz through two filters where the mouth's own resonances are for that vowel, so an A sounds like an A and an O like an O, with a
// breath for the hard consonants between. The melody falls through the sentence, and rises at the end of a question. A new line stops the old.
const VOWEL = { a: [820, 1250], e: [470, 2150], i: [310, 2650], o: [470, 820], u: [340, 760], y: [310, 2050], æ: [720, 1750], ø: [430, 1550], å: [560, 900] };
let babbleId = 0;
function syllable(f, v, len, vol) {
  const c = ac(); if (!c || !sfxOn()) return;
  const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), [f1, f2] = VOWEL[v], up = Math.max(1, f / 330) ** .5; // a small creature has a small mouth
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .94, t); o.frequency.linearRampToValueAtTime(f * 1.05, t + len * .3); o.frequency.linearRampToValueAtTime(f * .93, t + len);
  for (const [hz, q, k] of [[f1 * up, 4, 1], [f2 * up, 7, .55], [f, 1.2, .3]]) { const b = c.createBiquadFilter(), bg = c.createGain(); b.type = 'bandpass'; b.frequency.value = hz; b.Q.value = q; bg.gain.value = k; o.connect(b).connect(bg).connect(g); }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .018); g.gain.setValueAtTime(vol * .85, t + len * .55); g.gain.linearRampToValueAtTime(0, t + len);
  g.connect(clipBus); const r = c.createGain(); r.gain.value = .07; g.connect(r).connect(room); o.start(t); o.stop(t + len + .02);
}
export function babble(text, pitch = 1) {
  const id = ++babbleId, asks = /\?\s*$/.test(String(text)), letters = [...String(text).toLowerCase().replace(/[^\p{L} ]/gu, '')].slice(0, 34), n = Math.max(1, letters.length), base = 300 * pitch;
  let ms = 0;
  letters.forEach((ch, i) => {
    const at = ms, k = i / n, tune = (1.1 - k * .2) * (asks && k > .72 ? 1 + (k - .72) * 1.1 : 1) * (1 + ((ch.charCodeAt(0) * 7 + i * 5) % 9 - 4) / 42);
    if (VOWEL[ch]) { if (VOWEL[letters[i - 1]]) return; ms += 88; setTimeout(() => { if (id === babbleId) syllable(base * tune, ch, .115, .3); }, at); }
    else if (ch === ' ') ms += 34;
    else if ('sfkpthx'.includes(ch)) { ms += 34; setTimeout(() => { if (id === babbleId) noise(0, ch === 's' || ch === 'f' ? .05 : .018, .012, ch === 's' ? 5200 : 2400, { q: .8, rev: 0 }); }, at); }
    else ms += 26;
  });
  return ms;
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
