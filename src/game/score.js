// The soundtrack: music for each place (28 November 2026), and from 22 December 2026 with real instruments and real tunes. A piano and a music
// box at home, a marimba at KIWI, a xylophone with ukulele in the kindergarten, hand chimes and a harp at Vilde's, a recorder by the lake, a
// banjo and a mouth organ on the farm, a skating waltz, an ocarina that whistles along the road. Ludvig's room and the rocket base keep their
// synthesisers. The notes are recordings (samples.js); an instrument that is not there is played by the old synthesised one.
// Each place has a tune of its own, written down below: A A' B A', then a few bars of only the band, then the tune again on another instrument
// with a second voice under it. When the town is dressed for Christmas, most places play a carol first, and then take turns with their own.
// Changing place fades from one to the next; indoors the music is a little softer and duller, as if through the walls.
import { sample, noteOf, loadInstruments } from './samples.js';
import { isChristmas } from './season.js';

const SCALE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };

// Tunes are written as one line a part, bars between |. A note is its step in the scale (1–7), ' an octave up, a comma an octave down, # a
// half tone up; then its length: s a sixteenth, e an eighth, nothing a beat, h two beats, w four, and a dot for half as much again. _ is a rest.
// Chords (c) are steps of the scale too, shared evenly over the bar.
const LEN = { s: 1, e: 2, '': 4, h: 8, w: 16 };
export function readTune({ c, m }, meter) {
  const chords = c.split('|').map(b => b.trim().split(/\s+/).map(x => +x - 1)), size = meter * 4;
  return m.split('|').map((bar, i) => {
    let at = 0; const notes = [];
    for (const w of bar.trim().split(/\s+/)) {
      const n = /^(#?)([1-7_])([',]*)([sehw]?)(\.?)$/.exec(w); if (!n) throw new Error('score: ' + w);
      const len = LEN[n[4]] * (n[5] ? 1.5 : 1);
      if (n[2] !== '_') notes.push({ at, len, deg: +n[2] - 1 + 7 * [...n[3]].reduce((a, x) => a + (x === "'" ? 1 : -1), 0), sharp: n[1] ? 1 : 0 });
      at += len;
    }
    if (at !== size) throw new Error(`score: bar ${i + 1} is ${at / 4} beats long: ${bar}`);
    return { notes, chords: chords[i % chords.length] };
  });
}

// ---------- the carols (all old enough to be everyone's) ----------
const CAROLS = {
  // Bjelleklang (J. L. Pierpont, 1857): the verse and the chorus.
  bjelleklang: { bpm: 116, meter: 4, parts: [
    { c: '1|1|1|4|4|5|5|1', m: "5, 3 2 1|5,h. 5,e 5,e|5, 3 2 1|6,w|6, 4 3 2|7,w|5 5 4 2|3w" },
    { c: '1|1|1|4|4|5|5|1', m: "5, 3 2 1|5,w|5, 3 2 1|6,h. 6,|6, 4 3 2|5 5 5 5|6 5 4 2|1h 5h" },
    { c: '1|1|1|1|4|1|2|5', m: "3 3 3h|3 3 3h|3 5 1. 2e|3w|4 4 4. 4e|4 3 3 3e 3e|3 2 2 3|2h 5h" },
    { c: '1|1|1|1|4|1|5|1', m: "3 3 3h|3 3 3h|3 5 1. 2e|3w|4 4 4. 4e|4 3 3 3e 3e|5 5 4 2|1w" }] },
  refreng: { bpm: 108, meter: 4, parts: [
    { c: '1|1|1|1|4|1|2|5', m: "3 3 3h|3 3 3h|3 5 1. 2e|3w|4 4 4. 4e|4 3 3 3e 3e|3 2 2 3|2h 5h" },
    { c: '1|1|1|1|4|1|5|1', m: "3 3 3h|3 3 3h|3 5 1. 2e|3w|4 4 4. 4e|4 3 3 3e 3e|5 5 4 2|1w" }] },
  // Deck the Halls (Welsh, 16th century).
  hallene: { bpm: 120, meter: 4, parts: [
    { c: '1|1|5 1|1 5 1 1', m: "5. 4e 3 2|1 2 3 1|2e 3e 4e 2e 3. 2e|1 7, 1h" },
    { c: '1|1|5 1|1 5 1 1', m: "5. 4e 3 2|1 2 3 1|2e 3e 4e 2e 3. 2e|1 7, 1h" },
    { c: '5|1 5|1 4|5', m: "2. 3e 4 2|3. 4e 5 2|3e #4e 5 6e 7e 1'|7 6 5h" },
    { c: '1|1|4 1|1 5 1 1', m: "5. 4e 3 2|1 2 3 1|6e 6e 6e 6e 5. 4e|3 2 1h" }] },
  // We Wish You a Merry Christmas (English).
  godjul: { bpm: 144, meter: 3, parts: [
    { c: '1|4|2|5|1|6|4 5 5|1', m: "1 1e 2e 1e 7,e|6, 6, 6,|2 2e 3e 2e 1e|7, 5, 5,|3 3e 4e 3e 2e|1 6, 5,e 5,e|6, 2 7,|1h 5," },
    { c: '1|5|6|5|1|5|4 5 5|1', m: "1 1 1|7,h 7,|1 7, 6,|5,h 2|3 2 1|5 5, 5,e 5,e|6, 2 7,|1h 5," },
    { c: '1|4|2|5|1|6|4 5 5|1', m: "1 1e 2e 1e 7,e|6, 6, 6,|2 2e 3e 2e 1e|7, 5, 5,|3 3e 4e 3e 2e|1 6, 5,e 5,e|6, 2 7,|1h _" }] },
  // O Tannenbaum (German, 16th century).
  grantre: { bpm: 92, meter: 3, parts: [
    { c: '1 1 5|1|2 2 5|5 1 1', m: "1e. 1s 1 2|3e. 3s 3. 3e|2e 3e 4 7,|2 1 _e 5,e" },
    { c: '1 1 5|1|2 2 5|5 1 1', m: "1e. 1s 1 2|3e. 3s 3. 3e|2e 3e 4 7,|2 1 _e 5e" },
    { c: '1 4 4|5|5|1', m: "5e 3e 6. 5e|5e 4e 4. 4e|4e 2e 5. 4e|4e 3e 3 _e 5,e" },
    { c: '1 1 5|1|2 2 5|5 1 1', m: "1e. 1s 1 2|3e. 3s 3. 3e|2e 3e 4 7,|2 1 _" }] },
  // Glade jul (F. X. Gruber, 1818).
  gladejul: { bpm: 84, meter: 3, parts: [
    { c: '1|1|1|1|5|5|1|1', m: "5. 6e 5|3h.|5. 6e 5|3h.|2'h 2'|7h.|1'h 1'|5h." },
    { c: '4|4|1|1|4|4|1|1', m: "6h 6|1'. 7e 6|5. 6e 5|3h.|6h 6|1'. 7e 6|5. 6e 5|3h." },
    { c: '5|5|1|1|1|5|1|1', m: "2'h 2'|4'. 2'e 7|1'h.|3'h.|1' 5 3|5. 4e 2|1h.|1h _" }] },
};

// ---------- the places ----------
// bpm, meter, root (the bass's, MIDI), scale; lead: who plays the tune (first time, and again), oct: how many octaves over the bass, sing: A, A' and B;
// comp: what is under it ([style, instrument, loudness]); bass, drums (steps in the bar, sixteenths), swing; carol; gain: how loud, levelled by ear and meter.
export const THEMES = {
  hjem: { bpm: 76, meter: 4, root: 41, scale: 'major', lead: ['piano', 'glock'], oct: 2, comp: ['broken', 'piano', .5], bass: 'roots', pad: true, carol: 'grantre', gain: 1,
    A: { c: '1|6|4|5', m: "5e 3e 5e 1'e 7 5|6. 5e 3h|4e 3e 4e 6e 5 4|3 2e 3e 2h" }, A2: { c: '1|6|2 5|1', m: "5e 3e 5e 1'e 7 5|6. 5e 3h|4e 6e 5e 4e 3e 2e 7,e 2e|1h. _" },
    B: { c: '4|1|2|5', m: "6 6e 1'e 6h|5 5e 1'e 5h|4e 5e 6e 4e 2 4|5 7e 1'e 2'h" } },
  kiwi: { bpm: 104, meter: 4, root: 36, scale: 'major', lead: ['marimba', 'xylo'], oct: 3, comp: ['offbeat', 'strum', .5], bass: 'walk', drums: { low: [0, 8], clap: [4, 12], shake: [2, 6, 10, 14], hat: [0, 4, 8, 12] }, swing: .16, carol: 'hallene', gain: 1,
    A: { c: '1|4|5|1', m: "1e 3e 5e 3e _e 5e 6e 5e|4e 6e 1'e 6e _e 1'e 6|5e 4e 2e 4e _e 5e 4e 2e|3 1e 3e 5h" }, A2: { c: '1|4|5|1', m: "1e 3e 5e 3e _e 5e 6e 5e|4e 6e 1'e 6e _e 1'e 6|5e 4e 2e 4e 7,e 2e 4e 2e|1 5,e 5,e 1h" },
    B: { c: '6|3|2|5', m: "6e 6e _e 6e 7e 1'e 7e 6e|5e 5e _e 5e 6e 5e 3|4e 4e _e 4e 5e 6e 5e 4e|5e 6e 7e 5e 2' _" } },
  barnehage: { bpm: 100, meter: 4, root: 43, scale: 'major', lead: ['xylo', 'recorder'], oct: 2, comp: ['strum', 'strum', .55], strum: [[0, 1], [4, .8], [6, .5], [10, .55], [12, .85], [14, .5]], bass: 'rootfifth', drums: { low: [0, 8], clap: [12], shake: [2, 6, 10, 14], block: [4] }, carol: 'refreng', gain: 1,
    A: { c: '1|5|1|5', m: "5 5e 6e 5 3|4 4e 5e 4 2|3 3e 4e 3e 2e 1e 3e|2 5, 2h" }, A2: { c: '1|4|5|1', m: "5 5e 6e 5 3|4 6e 1'e 6h|5e 4e 3e 2e 7, 2|1 1e 1e 1h" },
    B: { c: '4|1|5|1', m: "6 1' 6 4|5 1' 5 3|4e 4e 4e 4e 2 5|3 5 1'h" } },
  ludvig: { bpm: 102, meter: 4, root: 38, scale: 'major', lead: ['synth', 'synth'], oct: 2, comp: ['arp', 'synth', .32], pad: true, bass: 'pulse', drums: { kick: [0, 6, 8], slap: [4, 12], clap: [12], hat: [2, 6, 10, 14], shake: [0, 4, 8, 12] }, gain: 1.12,
    A: { c: '1|5|6|4', m: "5e _e 5e 3e 5e 1'e _e 5e|2'e _e 2'e 1'e 7e 5e _|1'e _e 1'e 7e 6e 5e _e 6e|4e 6e 1'e 6e 5h" }, A2: { c: '1|5|4 5|1', m: "5e _e 5e 3e 5e 1'e _e 5e|2'e _e 2'e 1'e 7e 5e _|6e _e 6e 1'e 7e _e 7e 2'e|1'h. _" },
    B: { c: '4|5|3|6', m: "4e 5e 6 6e 5e 4|5e 6e 7 7e 6e 5|3e 5e 7 7e 5e 3|6e 5e 6e 7e 1'h" } },
  william: { bpm: 122, meter: 4, root: 40, scale: 'major', lead: ['xylo', 'marimba'], oct: 2, comp: ['offbeat', 'strum', .5], bass: 'pulse', drums: { low: [0, 8], clap: [4, 12], tamb: [4, 12], shake: [2, 6, 10, 14] }, carol: 'refreng', gain: 1,
    A: { c: '1|4|1|5', m: "1 5e 5e 1' 5|6 4e 4e 1' 6|5 3e 3e 1' 5|2'e 1'e 7e 6e 5h" }, A2: { c: '1|4|5|1', m: "1 5e 5e 1' 5|6 4e 4e 1' 6|5e 4e 3e 2e 5 7,|1 1' 1h" },
    B: { c: '4|1|2|5', m: "6e 6e 1' 6e 6e 1'|5e 5e 1' 5e 5e 1'|4e 4e 6 4e 4e 6|5e 6e 7e 1'e 2'h" } },
  vilde: { bpm: 86, meter: 4, root: 46, scale: 'major', lead: ['chime', 'glock'], oct: 2, comp: ['harp', 'harp', .55], bass: 'roots', pad: true, drums: { tri: [0] }, every: { tri: 4 }, carol: 'gladejul', gain: 1,
    A: { c: '1|3|4|5', m: "3 5 1'h|7. 6e 5h|6 1'e 6e 5 4|5h. _" }, A2: { c: '1|3|2 5|1', m: "3 5 1'h|7. 6e 5h|4 6e 5e 4 2|1h. _" },
    B: { c: '4|1|4|5', m: "1'. 2'e 1' 6|5. 6e 5 3|4. 5e 6 1'|7 6e 7e 2'h" } },
  lianvannet: { bpm: 68, meter: 4, root: 45, scale: 'major', lead: ['recorder', 'chime'], oct: 2, comp: ['harp', 'harp', .55], bass: 'roots', pad: true, gain: 1,
    A: { c: '1|4|1|5', m: "5. 3e 5 1'|6h. _|5. 3e 2 3|2h. _" }, A2: { c: '1|4|5|1', m: "5. 3e 5 1'|6. 1'e 6h|5 4e 3e 2 7,|1h. _" },
    B: { c: '6|1|4|5', m: "1'h 7 6|5. 6e 5h|4 6 5 4|3e 4e 5 2h" } },
  gard: { bpm: 112, meter: 4, root: 43, scale: 'major', lead: ['strum', 'harmonica'], oct: 2, comp: ['strum', 'strum', .42], strum: [[4, 1], [6, .5], [12, 1], [14, .5]], bass: 'boomchick', drums: { low: [0, 8], slap: [4, 12], tamb: [4, 12] }, swing: .12, carol: 'hallene', gain: 1,
    A: { c: '1|1|4|1', m: "1e 2e 3e 5e 6e 5e 3e 5e|1'e 6e 5e 3e 5 5|4e 5e 6e 1'e 6e 5e 4e 6e|5e 3e 2e 3e 1 1" }, A2: { c: '1|1|2 5|1', m: "1e 2e 3e 5e 6e 5e 3e 5e|1'e 6e 5e 3e 5 5|4e 6e 5e 4e 2e 4e 3e 2e|1 1e 1e 1h" },
    B: { c: '4|1|2|5', m: "6 6e 5e 4 6|5 5e 3e 1 3|2e 3e 4e 5e 6 4|5e 5e 5e 6e 7 2'" } },
  ishall: { bpm: 144, meter: 3, root: 38, scale: 'major', lead: ['glock', 'chime'], oct: 3, comp: ['waltz', 'piano', .4], bass: 'waltz', pad: true, drums: { tri: [0] }, every: { tri: 4 }, carol: 'godjul', gain: 1.1,
    A: { c: '1|1|5|5|5|5|1|1', m: "5h 6|5 3 1'|7h 6|4h.|4h 5|4 2 7|6h 5|3h." }, A2: { c: '1|1|4|4|2|5|1|1', m: "5h 6|5 3 1'|1'h 7|6h.|4 5 6|5h 2|1h.|1h _" },
    B: { c: '6|2|5|1|4|4|1|5', m: "1' 7 1'|2'h 1'|7 6 7|1'h 5|6 5 6|1'h 6|5 4 3|2h." } },
  rakettbasen: { bpm: 92, meter: 4, root: 38, scale: 'minor', lead: ['synth', 'chime'], oct: 2, comp: ['arp', 'synth', .3], bass: 'roots', pad: true, drums: { kick: [0, 10], block: [12], hat: [4, 12], shake: [2, 6, 14] }, gain: 1,
    A: { c: '1|6|7|1', m: "1 5h 4e 5e|3h. 2e 3e|4 2h 1e 2e|5,h. _" }, A2: { c: '1|6|7|1', m: "1 5h 4e 5e|1'h. 7e 6e|7 4h 3e 2e|1h. _" },
    B: { c: '6|3|4|5', m: "6. 7e 1'h|7. 6e 5h|6. 5e 4h|5w" } },
  veien: { bpm: 116, meter: 4, root: 36, scale: 'major', lead: ['ocarina', 'strum'], oct: 3, comp: ['strum', 'strum', .5], strum: [[0, 1], [4, .8], [6, .55], [10, .6], [12, .85], [14, .55]], bass: 'pulse', drums: { low: [0, 8], clap: [4, 12], hat: [2, 6, 10, 14], shake: [0, 4, 8, 12] }, carol: 'bjelleklang', gain: 1,
    A: { c: '1|5|6|4', m: "5e 5e 5e 6e 5 3|5e 5e 5e 6e 5 2|3e 3e 3e 5e 6 1'|1'e 7e 6e 5e 6h" }, A2: { c: '1|5|4 5|1', m: "5e 5e 5e 6e 5 3|5e 5e 5e 6e 5 2|4e 4e 6e 1'e 7 2'|1'h. _" },
    B: { c: '4|1|4|5', m: "1' 1'e 2'e 1' 6|5 5e 6e 5 3|4 4e 5e 6 1'|7 6e 7e 2'h" } },
  natt: { bpm: 56, meter: 4, root: 41, scale: 'major', lead: ['glock', 'chime'], oct: 3, comp: ['broken', 'harp', .4], bass: 'roots', pad: true, carol: 'gladejul', gain: .62,
    A: { c: '1|4|1|5', m: "5h 3h|6h. _|5h 2 3|2h. _" }, A2: { c: '1|4|5|1', m: "5h 3h|6h 4h|3 2 7, 2|1h. _" }, B: { c: '4|1|2|5', m: "4h 6h|5h 3h|4 3 2 4|5h. _" } },
};
// How loud each instrument is in the band, and which ones hold a note for as long as it is played.
const MIX = { piano: .36, glock: .15, marimba: .36, xylo: .24, chime: .3, harp: .34, strum: .27, recorder: .22, ocarina: .22, harmonica: .16 };
const HELD = new Set(['recorder', 'ocarina', 'harmonica']);

// The band: plays the pieces of a place, a sixteenth at a time, into any audio context (the game's, or an offline one in the tests).
export function createBand(ctx, out) {
  const hz = m => 440 * 2 ** ((m - 69) / 12), rnd = (a = 1) => (Math.random() * 2 - 1) * a;
  const bus = ctx.createGain(); bus.connect(out);
  // A room (a longer tail than the effects'), and an echo for the synth and the flutes.
  const conv = ctx.createConvolver(), n = Math.floor(ctx.sampleRate * 2.2), ir = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { lp += ((Math.random() * 2 - 1) - lp) * .45; d[i] = lp * 1.6 * (1 - i / n) ** 3.2; } }
  conv.buffer = ir; const verb = ctx.createGain(); verb.gain.value = .5; verb.connect(conv).connect(out);
  const echo = ctx.createDelay(1), fb = ctx.createGain(), eo = ctx.createGain(); echo.delayTime.value = .33; fb.gain.value = .3; eo.gain.value = .3; echo.connect(fb).connect(echo); echo.connect(eo).connect(out);
  const send = (g, rev, ech) => { g.connect(bus); if (rev) { const r = ctx.createGain(); r.gain.value = rev; g.connect(r).connect(verb); } if (ech) { const e = ctx.createGain(); e.gain.value = ech; g.connect(e).connect(echo); } };

  // ---- the instruments: each plays a note (MIDI) at time t for len seconds at velocity v ----
  function osc(type, f, t, len, v, { attack = .005, cut = 0, cutTo = 0, q = .7, rev = .2, ech = 0, detune = 0, vib = 0 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; o.detune.value = detune;
    if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(vib, t + .25); l.connect(lg).connect(o.detune); l.start(t); l.stop(t + len + .1); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(.0006, t + len);
    let node = o; if (cut) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = q; fl.frequency.setValueAtTime(cut, t); if (cutTo) fl.frequency.exponentialRampToValueAtTime(cutTo, t + Math.min(len, .3)); node = o.connect(fl); }
    node.connect(g); send(g, rev, ech); o.start(t); o.stop(t + len + .05);
  }
  const SYN = {
    glock: (m, t, len, v) => { const f = hz(m); osc('sine', f, t, 1.4, .05 * v, { rev: .5 }); osc('sine', f * 2.76, t, .5, .013 * v, { rev: .5 }); },
    marimba: (m, t, len, v) => { const f = hz(m); osc('sine', f, t, .45, .07 * v, { attack: .003, rev: .2 }); osc('sine', f * 4, t, .1, .012 * v, { attack: .002, rev: 0 }); },
    xylo: (m, t, len, v) => { const f = hz(m); osc('sine', f, t, .32, .06 * v, { attack: .002, rev: .25 }); osc('sine', f * 3, t, .12, .02 * v, { attack: .002, rev: .1 }); },
    strum: (m, t, len, v) => osc('sawtooth', hz(m), t, .4, .04 * v, { cut: 3000, cutTo: 600, rev: .2 }),
    recorder: (m, t, len, v) => osc('sine', hz(m), t, Math.max(.3, len), .055 * v, { attack: .07, vib: 12, rev: .45, ech: .4 }),
    synth: (m, t, len, v) => { osc('square', hz(m), t, Math.min(.5, len), .024 * v, { cut: 2000, cutTo: 700, rev: .25, ech: .5 }); osc('sawtooth', hz(m), t, Math.min(.5, len), .014 * v, { cut: 2400, cutTo: 700, rev: .2, detune: 8 }); },
    harp: (m, t, len, v) => { osc('triangle', hz(m), t, 1.5, .04 * v, { rev: .5 }); osc('sine', hz(m) * 2, t, .5, .008 * v, { rev: .5 }); },
    bass: (m, t, len, v) => { osc('triangle', hz(m), t, Math.max(.2, len), .12 * v, { attack: .01, cut: 900, rev: .04 }); osc('sine', hz(m) / 2, t, Math.max(.2, len), .04 * v, { attack: .01, rev: 0 }); },
    pad: (ms, t, len, v) => { for (const m of ms) for (const dt of [-7, 7]) { const o = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = hz(m); o.detune.value = dt; fl.type = 'lowpass'; fl.frequency.value = 1100;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.011 * v, t + Math.min(.8, len * .4)); g.gain.setValueAtTime(.011 * v, t + len * .8); g.gain.linearRampToValueAtTime(0, t + len + .5); o.connect(fl).connect(g); send(g, .5, 0); o.start(t); o.stop(t + len + .6); } },
  };
  Object.assign(SYN, { chime: SYN.glock, piano: SYN.harp, ocarina: SYN.recorder, harmonica: SYN.recorder });
  const REV = { recorder: .4, ocarina: .35, harmonica: .25, chime: .4, glock: .4, harp: .35, piano: .2 };
  function voice(ins, m, t, len, v) {
    const S = noteOf(ins, m); if (!S) return (SYN[ins] || SYN.harp)(m, t, len, v);
    const s = ctx.createBufferSource(), g = ctx.createGain(), top = v * (MIX[ins] || .25), held = HELD.has(ins), room = S.len / S.rate; s.buffer = S.buf; s.playbackRate.value = S.rate;
    const hold = held ? Math.min(len, room - .15) : Math.min(Math.max(len * 1.6, .7), room - .15), off = held ? .1 : .35;
    g.gain.setValueAtTime(held ? 0 : top, t); if (held) g.gain.linearRampToValueAtTime(top, t + .03); g.gain.setValueAtTime(top, t + Math.max(.04, hold)); g.gain.linearRampToValueAtTime(0, t + hold + off);
    s.connect(g); send(g, REV[ins] ?? .15, ins === 'ocarina' || ins === 'recorder' ? .25 : 0); s.start(t, S.at); s.stop(t + hold + off + .02);
  }
  // ---- the drums: a cajon (low and slap), claps, a shaker, a tambourine, a wood block, a hi-hat, a triangle and sleigh bells; kick is the synth's ----
  const HIT = { low: ['drum-low', .42], slap: ['drum-slap', .26], clap: ['drum-clap1', .17], shake: ['drum-shake1', .1], hat: ['drum-hat', .07], tamb: ['drum-tamb', .1], block: ['drum-block', .16], tri: ['drum-tri', .06], bells: ['fx-bells', .065] };
  function drum(k, t, v = 1) {
    const H = HIT[k], S = H && sample(k === 'clap' && Math.random() < .5 ? 'drum-clap2' : k === 'shake' && v < .8 ? 'drum-shake2' : H[0]);
    if (S) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = S.buf; s.playbackRate.value = 1 + rnd(.03); g.gain.value = H[1] * v; s.connect(g); send(g, k === 'tri' || k === 'bells' ? .3 : .1, 0); s.start(t, S.at); return; }
    if (k === 'kick' || k === 'low') { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(125, t); o.frequency.exponentialRampToValueAtTime(48, t + .12); g.gain.setValueAtTime(.3 * v, t); g.gain.exponentialRampToValueAtTime(.0006, t + .24); o.connect(g).connect(bus); o.start(t); o.stop(t + .26); return; }
    osc('square', k === 'tri' ? 5200 : 2600, t, .04, .01 * v, { rev: .1 }); // (a tick, till the drums have been loaded)
  }

  // ---- the pieces of a place, one after the other for as long as she is there ----
  function pieces(T, christmas) {
    const own = [...readTune(T.A, T.meter), ...readTune(T.A2, T.meter), ...readTune(T.B, T.meter), ...readTune(T.A2, T.meter)], rest = readTune(T.A, T.meter).slice(0, 4).map(b => ({ notes: [], chords: b.chords }));
    const base = { T, bpm: T.bpm, meter: T.meter, christmas }, list = [{ ...base, bars: own, lead: T.lead[0], second: null }, { ...base, bars: rest }, { ...base, bars: own, lead: T.lead[1], second: T.lead[0] }, { ...base, bars: rest }];
    const C = christmas && CAROLS[T.carol]; if (!C) return list;
    const song = { T, bpm: T === THEMES.natt ? C.bpm * .8 : C.bpm, meter: C.meter, christmas, bars: C.parts.flatMap(p => readTune(p, C.meter)), carol: true };
    return [{ ...song, lead: T.lead[0], second: T.lead[1] }, ...list.slice(0, 2), { ...song, lead: T.lead[1], second: T.lead[0] }, ...list.slice(2)];
  }

  const degToMidi = (T, deg, base) => { const s = SCALE[T.scale], o = Math.floor(deg / 7); return base + o * 12 + s[((deg % 7) + 7) % 7]; };
  // The chord's notes, all within the octave from lo: so the hands move as little as they can from chord to chord.
  const voicing = (T, deg, lo) => [0, 2, 4].map(k => { let m = degToMidi(T, deg + k, T.root); while (m < lo) m += 12; while (m >= lo + 12) m -= 12; return m; }).sort((a, b) => a - b);
  // One sixteenth of a piece: everything that plays on it. st: a sixteenth in seconds.
  function play(P, i, t, st) {
    const T = P.T, size = P.meter * 4, s = i % size, nr = Math.floor(i / size), bar = P.bars[nr], three = P.meter === 3, share = size / bar.chords.length, k = Math.floor(s / share), deg = bar.chords[k], fresh = s === Math.round(k * share);
    if (T.swing && P.bpm > 90 && !three && s % 4 === 2) t += T.swing * st * 2;
    const root = degToMidi(T, deg, T.root), fifth = degToMidi(T, deg + 4, T.root), low = root > T.root + 8 ? root - 12 : root, style = three ? 'waltz' : T.comp[0], [, ins, loud] = T.comp, last = nr === P.bars.length - 1;
    // under the tune
    if (fresh && T.pad) SYN.pad(voicing(T, deg, 57), t, st * share, 1);
    if (style === 'broken' && s % 2 === 0) { const c = voicing(T, deg, 53), h = [0, 1, 2, 1][(s / 2) % 4]; voice(ins, c[h] + (s === 8 ? 0 : 0), t + rnd(.004), st * 4, loud * (s % 8 === 0 ? .9 : .62)); }
    if (style === 'harp' && s % 2 === 0) { const c = voicing(T, deg, 52), run = [c[0], c[1], c[2], c[0] + 12, c[1] + 12, c[0] + 12, c[2], c[1]]; voice(ins, run[(s / 2) % 8], t + rnd(.004), st * 5, loud * (s === 0 ? 1 : .72)); }
    if (style === 'arp') { const c = voicing(T, deg, 62); if (s % 2 === 0 || nr % 4 === 3) voice(ins, c[[0, 1, 2, 1, 2, 0, 1, 2][Math.floor(s / 2) % 8]] + (s % 4 === 2 ? 12 : 0), t, st * 1.2, loud); }
    if (style === 'offbeat' && s % 4 === 2) voicing(T, deg, 57).forEach((m, j) => voice(ins, m, t + j * .009, st * 1.6, loud * (.9 + rnd(.1))));
    if (style === 'strum') { const hit = (T.strum || []).find(x => x[0] === s); if (hit) { const c = voicing(T, deg, 55), all = [...c, c[0] + 12]; (s % 4 === 2 ? all.slice(1).reverse() : all).forEach((m, j) => voice(ins, m, t + j * .013, st * (s % 4 ? 2 : 4), loud * hit[1] * (.92 + rnd(.08)))); } }
    if (style === 'waltz' && (s === 4 || s === 8)) voicing(T, deg, 55).forEach((m, j) => voice(ins, m, t + j * .008, st * 3, loud * (s === 4 ? .85 : .7)));
    // the bass
    const B = three ? 'waltz' : T.bass;
    if (B === 'roots' && fresh) SYN.bass(low, t, st * share * .92, 1);
    if (B === 'rootfifth' && (s === 0 || s === 8)) SYN.bass(s && share > 8 ? fifth : low, t, st * 6.4, 1);
    if (B === 'boomchick' && (s === 0 || s === 8)) SYN.bass(s && share > 8 ? fifth - (fifth > T.root + 12 ? 12 : 0) : low, t, st * 3.2, 1.05);
    if (B === 'pulse' && s % 2 === 0) SYN.bass(low, t, st * 1.8, s % 4 ? .6 : .85);
    if (B === 'walk' && s % 4 === 0) SYN.bass(degToMidi(T, deg + [0, 2, 4, 5][s / 4], T.root), t, st * 3.6, .95);
    if (B === 'waltz' && s === 0) SYN.bass(low, t, st * 6, 1);
    // the drums, with a little roll into the next part
    if (!three) for (const [d, steps] of Object.entries(T.drums || {})) if (steps.includes(s) && !(T.every?.[d] && nr % T.every[d])) drum(d, t + rnd(.003), (s % 8 === 0 ? 1 : .85) + rnd(.08));
    if (!three && T.drums?.low && (nr % 8 === 7 || last) && s >= 12) drum(s % 2 ? 'slap' : 'low', t, .5 + (s - 12) * .1);
    if (three && T.drums && s === 0 && !(nr % 4)) drum('tri', t, 1);
    if (P.christmas && T !== THEMES.natt && (P.carol || T === THEMES.veien) && (three ? s === 0 : s % 8 === 4 || (P.bpm > 105 && s % 4 === 0))) drum('bells', t, s % 8 === 4 || three ? 1 : .5);
    // the tune
    for (const x of bar.notes) if (x.at === s && P.lead) {
      const m = degToMidi(T, x.deg, T.root + 12 * T.oct) + x.sharp, v = (s === 0 ? 1.06 : s % 4 === 0 ? .98 : .86) + rnd(.04), len = x.len * st * .96, at = t + (s ? rnd(.005) : 0);
      voice(P.lead, m, at, len, v);
      if (P.lead === 'glock' && T.oct < 3) voice('chime', m, at, len, v * .6); // the music box has a warm note under it
      // The second voice: the nearest note of the chord a third or more below, on the longer notes.
      if (P.second && x.len >= 4) { const under = voicing(T, deg, 0).flatMap(c => [36, 48, 60, 72, 84].map(o => c + o)).filter(c => c <= m - 3).sort((a, b) => b - a)[0]; if (under) voice(P.second, under, at + .006, len, v * .5); }
    }
  }
  return { pieces, play, bus };
}

export function createSoundtrack() {
  let ctx = null, master = null, muffle = null, band = null, timer = null;
  let theme = null, themeId = null, wanted = false, list = [], piece = 0, step = 0, next = 0, ducked = false, inside = false, swapT = null, turn = 0;
  function setup() {
    const a = audioOut(); if (!a) return false; if (ctx) return true; ctx = a.ctx;
    master = ctx.createGain(); master.gain.value = 0; muffle = ctx.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = inside ? 3200 : 14000; muffle.connect(master).connect(a.out);
    band = createBand(ctx, muffle); return true;
  }
  const names = T => [...new Set([...T.lead, T.comp[1], 'chime'])];
  function tick() {
    if (!theme || !ctx || !list.length) return;
    if (next < ctx.currentTime - .4) next = ctx.currentTime + .05; // (after a pause: on from here, not everything at once)
    while (next < ctx.currentTime + .2) { const P = list[piece], st = 60 / P.bpm / 4; band.play(P, step, next, st); next += st; if (++step >= P.bars.length * P.meter * 4) { step = 0; piece = (piece + 1) % list.length; } }
  }
  const fade = (to, s) => { if (!master) return; const now = ctx.currentTime; master.gain.cancelScheduledValues(now); master.gain.setValueAtTime(master.gain.value, now); master.gain.linearRampToValueAtTime(to, now + s); };
  const level = () => (theme?.gain ?? 1) * 1.05 * (ducked ? .35 : 1) * (inside ? .8 : 1);
  // The place's instruments first (a moment, the first time), then the music; never more than two and a half seconds later.
  async function start() {
    if (!theme || !setup()) return; const mine = ++turn, T = theme;
    await Promise.race([loadInstruments(ctx, names(T)), new Promise(r => setTimeout(r, 2500))]); if (mine !== turn || !wanted) return;
    list = band.pieces(T, isChristmas()); piece = 0; step = 0; next = ctx.currentTime + .1; clearInterval(timer); timer = setInterval(tick, 25); tick(); fade(level(), 1.4);
  }
  return {
    get theme() { return themeId; }, get playing() { return wanted; }, get piece() { const P = list[piece]; return P ? { carol: !!P.carol, lead: P.lead || null, step } : null; },
    // Change to a place's tune (a short fade out and in); indoors softer and duller.
    setTheme(id, { indoor = false } = {}) {
      const T = THEMES[id] || THEMES.hjem, same = themeId === id;
      inside = indoor; if (muffle && ctx) muffle.frequency.setTargetAtTime(indoor ? 3200 : 14000, ctx.currentTime, .3);
      if (same) { if (wanted && ctx) fade(level(), .8); return; }
      themeId = id; clearTimeout(swapT);
      if (!wanted || !ctx || !theme) { theme = T; if (wanted) start(); return; }
      fade(0, .6); loadInstruments(ctx, names(T)); swapT = setTimeout(() => { theme = T; if (wanted) start(); }, 650);
    },
    play() { wanted = true; if (!theme) theme = THEMES[themeId || 'hjem']; if (!timer) start(); else fade(level(), 1); },
    stop() { wanted = false; turn++; if (!master) return; fade(0, .8); setTimeout(() => { if (!wanted) { clearInterval(timer); timer = null; } }, 900); },
    // Silent for a while (the lullaby), and then the tune from its beginning.
    rest(sec) { if (!wanted || !ctx) return; clearTimeout(swapT); const mine = ++turn; theme = THEMES[themeId] || theme; fade(0, .6); setTimeout(() => { if (mine === turn) { clearInterval(timer); timer = null; } }, 700); swapT = setTimeout(() => { if (wanted) start(); }, sec * 1000); },
    duck(on) { ducked = !!on; if (wanted && master) fade(level(), on ? .25 : 1); },
  };
}
