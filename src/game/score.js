// The soundtrack (28 November 2026): music for each place, made here with Web Audio (no files), instead of one music-box loop everywhere.
// Each place has its own tune: its key, tempo, instruments and groove. Home is a cosy music box, KIWI a bouncy marimba, the kindergarten a
// xylophone with ukulele, Ludvig's a bright synth-pop, William's a bouncy xylophone (trampoline music), Vilde's bells over harp, Lianvannet a flute over harp, the farm a banjo with boom-chick bass, the ice rink a skating
// waltz in 3/4, the rocket base a spacey arpeggio, the drive a road tune, and the night a hushed lullaby-like tune. Changing place fades from
// one to the next; indoors the music is a little softer and duller, as if through the walls.
// The melodies are made as they play (a seeded random walk on the scale, landing on the chord's notes on the strong beats), in phrases of
// A A B A, so they repeat enough to stick; a new pair of phrases comes every sixteen bars.
const SCALE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
const R = {
  slow: [[0, 1, 2, 3], [0, 2, 3], [0, 1.5, 2, 3], [0, 2], [0, 1, 2], [0, 3], [0, .5, 1, 2]],
  bouncy: [[0, .5, 1, 1.5, 2, 3], [0, 1, 1.5, 2.5, 3], [0, .5, 1.5, 2, 3, 3.5], [0, 1, 2, 2.5, 3], [0, .5, 1, 2, 3]],
  waltz: [[0, 1, 2], [0, 2], [0, .5, 1, 2], [0, 1]],
  sparse: [[0, 2], [0, 3], [0, 1.5, 3], [0], [0, 2, 3]],
  space: [[0, 1.5, 3], [0, 2, 2.5], [0, .75, 1.5, 3], [0, 2]],
};
// root: the bass's root (MIDI); prog: chords as scale degrees, one a bar; lead/chords/bass: the instruments and patterns; drums: steps in the bar
// (sixteenths) for each drum; gain: how loud.
export const THEMES = {
  hjem: { bpm: 74, meter: 4, root: 41, scale: 'major', prog: [0, 5, 3, 4], lead: 'box', rhythm: R.slow, chords: 'pad', bass: 'roots', gain: .85 },
  kiwi: { bpm: 104, meter: 4, root: 36, scale: 'major', prog: [0, 3, 4, 0, 5, 3, 1, 4], lead: 'marimba', rhythm: R.bouncy, chords: 'pluck', chordSteps: [2, 6, 10, 14], bass: 'walk', drums: { kick: [0, 8], clap: [4, 12], shaker: [0, 2, 4, 6, 8, 10, 12, 14] }, gain: .7 },
  barnehage: { bpm: 98, meter: 4, root: 43, scale: 'major', prog: [0, 4, 5, 3], lead: 'xylo', rhythm: R.bouncy, chords: 'uke', chordSteps: [0, 6, 8, 14], bass: 'rootfifth', drums: { snap: [4], clap: [12], shaker: [2, 6, 10, 14] }, gain: 1.05 },
  ludvig: { bpm: 100, meter: 4, root: 38, scale: 'major', prog: [0, 2, 3, 4], lead: 'synth', rhythm: R.bouncy, chords: 'pad', bass: 'pulse', drums: { kick: [0, 6, 8], snap: [4, 12], shaker: [2, 6, 10, 14] }, gain: .62 },
  william: { bpm: 122, meter: 4, root: 40, scale: 'major', prog: [0, 4, 5, 3], lead: 'xylo', rhythm: R.bouncy, chords: 'pluck', chordSteps: [2, 6, 10, 14], bass: 'pulse', drums: { kick: [0, 8], clap: [4, 12], shaker: [2, 6, 10, 14] }, gain: .95 },
  vilde: { bpm: 86, meter: 4, root: 46, scale: 'major', prog: [0, 5, 3, 4], lead: 'bell', rhythm: R.slow, chords: 'harp', bass: 'roots', pad: true, drums: { shaker: [4, 12] }, gain: .78 },
  lianvannet: { bpm: 66, meter: 4, root: 45, scale: 'major', prog: [0, 3, 5, 4], lead: 'flute', rhythm: R.slow, chords: 'harp', bass: 'roots', pad: true, gain: .75 },
  gard: { bpm: 112, meter: 4, root: 43, scale: 'major', prog: [0, 3, 0, 4], lead: 'banjo', rhythm: R.bouncy, chords: 'uke', chordSteps: [4, 12], bass: 'boomchick', drums: { kick: [0, 8], shaker: [2, 6, 10, 14] }, gain: 1.05 },
  ishall: { bpm: 138, meter: 3, root: 38, scale: 'major', prog: [0, 4, 4, 0, 3, 0, 4, 0], lead: 'bell', rhythm: R.waltz, chords: 'waltz', bass: 'waltz', gain: .7 },
  rakettbasen: { bpm: 92, meter: 4, root: 38, scale: 'minor', prog: [0, 5, 6, 0], lead: 'synth', rhythm: R.space, chords: 'arp', bass: 'roots', pad: true, drums: { kick: [0], rim: [12] }, gain: .62 },
  veien: { bpm: 116, meter: 4, root: 36, scale: 'major', prog: [0, 4, 5, 3], lead: 'pluck', rhythm: R.bouncy, chords: 'pad', bass: 'pulse', drums: { kick: [0, 8], clap: [4, 12], shaker: [0, 2, 4, 6, 8, 10, 12, 14] }, gain: .66 },
  natt: { bpm: 56, meter: 4, root: 41, scale: 'major', prog: [0, 3, 0, 4], lead: 'box', rhythm: R.sparse, chords: 'pad', bass: 'roots', gain: .5 },
};

export function createSoundtrack() {
  let ctx = null, master = null, bus = null, muffle = null, verb = null, echo = null, timer = null;
  let theme = null, themeId = null, wanted = false, step = 0, next = 0, seed = 11, motifs = null, ducked = false, inside = false, swapT = null;
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  function setup() {
    const a = audioOut(); if (!a) return false; if (ctx) return true; ctx = a.ctx;
    master = ctx.createGain(); master.gain.value = 0; muffle = ctx.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 9000;
    bus = ctx.createGain(); bus.connect(muffle).connect(master).connect(a.out);
    // A room (a longer tail than the effects'), and an echo for the synth and the flute.
    const conv = ctx.createConvolver(), n = Math.floor(ctx.sampleRate * 2.4), ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
    conv.buffer = ir; verb = ctx.createGain(); verb.gain.value = .5; verb.connect(conv).connect(muffle);
    echo = ctx.createDelay(1); const fb = ctx.createGain(), eo = ctx.createGain(); fb.gain.value = .32; eo.gain.value = .35; echo.connect(fb).connect(echo); echo.connect(eo).connect(muffle);
    return true;
  }
  // ---- the instruments: each plays a note (MIDI) at time t for len seconds at velocity v ----
  function osc(type, f, t, len, v, { attack = .005, cut = 0, cutTo = 0, q = .7, rev = .2, ech = 0, detune = 0, vib = 0 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; o.detune.value = detune;
    if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(vib, t + .25); l.connect(lg).connect(o.detune); l.start(t); l.stop(t + len + .1); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(.0006, t + len);
    let node = o; if (cut) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = q; fl.frequency.setValueAtTime(cut, t); if (cutTo) fl.frequency.exponentialRampToValueAtTime(cutTo, t + Math.min(len, .3)); node = o.connect(fl); }
    node.connect(g); g.connect(bus); if (rev) { const r = ctx.createGain(); r.gain.value = rev; g.connect(r).connect(verb); } if (ech) { const e = ctx.createGain(); e.gain.value = ech; g.connect(e).connect(echo); }
    o.start(t); o.stop(t + len + .05);
  }
  function breath(t, len, v) { const n = Math.floor(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 2400; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .04); g.gain.exponentialRampToValueAtTime(.0006, t + len); s.connect(f).connect(g).connect(bus); s.start(t); s.stop(t + len); }
  const INS = {
    box: (m, t, len, v) => { const f = hz(m); osc('sine', f, t, 1.6, .05 * v, { rev: .6 }); osc('sine', f * 2.76, t, .5, .012 * v, { rev: .6 }); },
    bell: (m, t, len, v) => { const f = hz(m); osc('sine', f, t, 1.4, .05 * v, { rev: .5 }); osc('sine', f * 2.76, t, .6, .015 * v, { rev: .5 }); osc('sine', f * 5.4, t, .25, .006 * v, { rev: .5 }); },
    marimba: (m, t, len, v) => { const f = hz(m); osc('sine', f, t, .45, .07 * v, { attack: .003, rev: .2 }); osc('sine', f * 4, t, .1, .012 * v, { attack: .002, rev: 0 }); },
    xylo: (m, t, len, v) => { const f = hz(m); osc('sine', f, t, .32, .06 * v, { attack: .002, rev: .25 }); osc('sine', f * 3, t, .12, .02 * v, { attack: .002, rev: .1 }); },
    pluck: (m, t, len, v) => osc('sawtooth', hz(m), t, .5, .045 * v, { cut: 3000, cutTo: 500, rev: .25 }),
    banjo: (m, t, len, v) => { osc('sawtooth', hz(m), t, .32, .04 * v, { cut: 3800, cutTo: 900, q: 2, rev: .15 }); osc('square', hz(m) * 2, t, .12, .01 * v, { cut: 4000, rev: 0 }); },
    flute: (m, t, len, v) => { osc('sine', hz(m), t, Math.max(.3, len), .055 * v, { attack: .07, vib: 12, rev: .45, ech: .4 }); breath(t, .12, .006 * v); },
    synth: (m, t, len, v) => osc('square', hz(m), t, Math.min(.5, len), .028 * v, { cut: 1800, cutTo: 700, rev: .25, ech: .6 }),
    harp: (m, t, len, v) => { osc('triangle', hz(m), t, 1.5, .04 * v, { rev: .5 }); osc('sine', hz(m) * 2, t, .5, .008 * v, { rev: .5 }); },
    bass: (m, t, len, v) => { osc('triangle', hz(m), t, Math.max(.2, len), .11 * v, { attack: .01, cut: 700, rev: .05 }); osc('sine', hz(m) / 2, t, Math.max(.2, len), .05 * v, { attack: .01, rev: 0 }); },
    pad: (ms, t, len, v) => { for (const m of ms) for (const dt of [-7, 7]) { const o = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = hz(m); o.detune.value = dt; fl.type = 'lowpass'; fl.frequency.value = 1100;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.012 * v, t + Math.min(.8, len * .4)); g.gain.setValueAtTime(.012 * v, t + len * .8); g.gain.linearRampToValueAtTime(0, t + len + .5); o.connect(fl).connect(g); g.connect(bus); const r = ctx.createGain(); r.gain.value = .5; g.connect(r).connect(verb); o.start(t); o.stop(t + len + .6); } },
    strings: (m, t, len, v) => osc('sawtooth', hz(m), t, .45, .018 * v, { attack: .04, cut: 1300, rev: .35 }),
  };
  const DRUM = {
    kick: t => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(48, t + .12); g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.0006, t + .25); o.connect(g).connect(bus); o.start(t); o.stop(t + .27); },
    hit: (t, len, v, type, f, q = .8) => { const n = Math.floor(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0006, t + len); s.connect(fl).connect(g).connect(bus); s.start(t); s.stop(t + len); },
    clap: t => { for (const d of [0, .012, .024]) DRUM.hit(t + d, .1, .09, 'bandpass', 1500); },
    shaker: t => DRUM.hit(t, .05, .035, 'highpass', 7000),
    snap: t => { DRUM.hit(t, .04, .08, 'bandpass', 2800, 2); },
    rim: t => { osc('sine', 900, t, .05, .05, { rev: .3 }); DRUM.hit(t, .03, .05, 'bandpass', 2200); },
  };
  // ---- the music: chords from scale degrees, a melody in phrases ----
  const sc = () => SCALE[theme.scale];
  const degToMidi = (deg, base) => { const s = sc(), o = Math.floor(deg / 7); return base + o * 12 + s[((deg % 7) + 7) % 7]; };
  const chordDegs = bar => { const d = theme.prog[bar % theme.prog.length]; return [d, d + 2, d + 4]; };
  function makeMotif(bars) {
    const notes = []; let deg = 7 + Math.floor(rnd() * 3);
    for (let b = 0; b < bars; b++) { const rh = theme.rhythm[Math.floor(rnd() * theme.rhythm.length)];
      for (const beat of rh) { deg = Math.max(4, Math.min(13, deg + [-2, -1, -1, 1, 1, 2][Math.floor(rnd() * 6)])); notes.push({ bar: b, beat, deg, strong: beat === 0 || (theme.meter === 4 && beat === 2) }); } }
    return notes;
  }
  function newPhrases() { seed = (seed + 7919) >>> 0; const A = makeMotif(2), B = makeMotif(2); motifs = { A, B }; }
  // One sixteenth: everything that plays on it.
  function play(i, t) {
    const T = theme, spb = 60 / T.bpm, barSteps = T.meter * 4, s = i % barSteps, bar = Math.floor(i / barSteps), chord = chordDegs(bar), base = T.root, lead = T.root + 24;
    if (bar % 16 === 0 && s === 0) newPhrases();
    const ch = chord.map(d => degToMidi(d, base + 12));
    // chords
    if (s === 0 && (T.chords === 'pad' || T.pad)) INS.pad(ch.map(m => m + 12), t, spb * T.meter, 1);
    if ((T.chords === 'pluck' || T.chords === 'uke') && (T.chordSteps || []).includes(s)) ch.forEach((m, k) => INS[T.chords === 'uke' ? 'pluck' : 'pluck'](m + 12 + (T.chords === 'uke' ? 12 : 0), t + k * .012, spb, .55));
    if (T.chords === 'harp' && s % 2 === 0) { const order = [0, 1, 2, 1], m = ch[order[(s / 2) % 4]] + 12 + (s >= 8 ? 12 : 0); INS.harp(m, t, spb, .6); }
    if (T.chords === 'arp') { const m = ch[s % 3] + 24 + (s % 6 >= 3 ? 12 : 0); INS.synth(m, t, spb / 4, .35); }
    if (T.chords === 'waltz' && (s === 4 || s === 8)) ch.forEach(m => INS.strings(m + 12, t, spb, .7));
    // bass
    const root = degToMidi(chord[0], base), fifth = degToMidi(chord[2], base);
    if (T.bass === 'roots' && s === 0) INS.bass(root, t, spb * T.meter * .9, 1);
    if (T.bass === 'rootfifth' && (s === 0 || s === 8)) INS.bass(s ? fifth : root, t, spb * 1.6, 1);
    if (T.bass === 'boomchick' && (s === 0 || s === 8)) INS.bass(s ? fifth : root, t, spb * .8, 1);
    if (T.bass === 'pulse' && s % 2 === 0) INS.bass(root, t, spb * .45, .75);
    if (T.bass === 'walk' && s % 4 === 0) INS.bass(degToMidi(chord[0] + [0, 2, 4, 5][s / 4], base), t, spb * .9, .9);
    if (T.bass === 'waltz' && s === 0) INS.bass(root, t, spb * 1.5, 1);
    // drums
    for (const [k, steps] of Object.entries(T.drums || {})) if (steps.includes(s)) DRUM[k](t);
    // the melody: phrase A A B A over eight bars (the last A ends on the home note)
    const ph = bar % 8, part = ph < 4 ? 'A' : ph < 6 ? 'B' : 'A', mb = ph % 2, notes = motifs[part];
    for (const n of notes) if (n.bar === mb && Math.round(n.beat * 4) === s) {
      let deg = n.deg;
      if (n.strong) { const cands = []; for (const c of chord) for (const o of [0, 7, 14]) cands.push(c + o); deg = cands.reduce((a, b) => Math.abs(b - deg) < Math.abs(a - deg) ? b : a); }
      if (ph === 7 && n === notes.filter(x => x.bar === 1).at(-1)) deg = 7; // home
      const nxt = notes.find(x => x.bar === n.bar && x.beat > n.beat), len = ((nxt ? nxt.beat : T.meter) - n.beat) * spb;
      INS[T.lead](degToMidi(deg, lead - 12), t, Math.min(len, spb * 1.6), 1);
    }
  }
  function tick() { if (!theme || !ctx) return; const st = 60 / theme.bpm / 4; while (next < ctx.currentTime + .2) { play(step, next); step++; next += st; } }
  const fade = (to, s) => { if (!master) return; const now = ctx.currentTime; master.gain.cancelScheduledValues(now); master.gain.setValueAtTime(master.gain.value, now); master.gain.linearRampToValueAtTime(to, now + s); };
  const level = () => (theme?.gain ?? .7) * 1.7 * (ducked ? .35 : 1) * (inside ? .8 : 1);
  function start() { if (!theme || !setup()) return; if (ctx.state === 'suspended') ctx.resume(); step = 0; next = ctx.currentTime + .1; newPhrases(); clearInterval(timer); timer = setInterval(tick, 25); tick(); fade(level(), 1.4); }
  return {
    get theme() { return themeId; }, get playing() { return wanted; },
    // Change to a place's tune (a short fade out and in); indoors softer and duller.
    setTheme(id, { indoor = false } = {}) {
      const T = THEMES[id] || THEMES.hjem, same = themeId === id;
      inside = indoor; if (muffle && ctx) muffle.frequency.setTargetAtTime(indoor ? 2300 : 9000, ctx.currentTime, .3);
      if (same) { if (wanted && ctx) fade(level(), .8); return; }
      themeId = id; clearTimeout(swapT);
      if (!wanted || !ctx || !theme) { theme = T; if (wanted) start(); return; }
      fade(0, .6); swapT = setTimeout(() => { theme = T; if (wanted) start(); }, 650);
    },
    play() { wanted = true; if (!theme) theme = THEMES[themeId || 'hjem']; if (!timer) start(); else fade(level(), 1); },
    stop() { wanted = false; if (!master) return; fade(0, .8); setTimeout(() => { if (!wanted) { clearInterval(timer); timer = null; } }, 900); },
    duck(on) { ducked = !!on; if (wanted && master) fade(level(), on ? .25 : 1); },
  };
}
