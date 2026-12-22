// The boombox (28 November 2026): a reward that turns up at home. Switched on, it plays a funky tune until Sofia goes to bed, wherever she
// goes, and while it plays everyone in the town does the squish bounce to the beat (actors.js, GROOVE).
// (22 December 2026) The snare, the claps and the hi-hats are real ones (samples.js), over the synthesised kick and bass.
// The tune is made here with Web Audio: 112 beats a minute, four bars round and round in E (an Em7 and A7 vamp): a kick, a snare
// with ghost notes, sixteenth hi-hats, a slap-ish bass, chord stabs on the off-beats, and a little synth hook every other two bars.
import { sample } from './samples.js';
const BPM = 112, BEAT = 60 / BPM, STEP = BEAT / 4;
const E2 = 82.41, G2 = 98, A2 = 110, B2 = 123.47, D3 = 146.83, E3 = 164.81, A1 = 55, CS3 = 138.59;
// [step, frequency, length in steps] for the bass, bar by bar (A: Em7, B: A7).
const BASS_A = [[0, E2, 2], [2, E3, 1], [3, E2, 1], [6, G2, 1], [7, A2, 1], [8, E2, 2], [10, D3, 1], [11, E3, 1], [13, B2, 1], [14, A2, 1], [15, G2, 1]];
const BASS_B = [[0, A1, 2], [2, A2, 1], [3, A1, 1], [6, E2, 1], [7, G2, 1], [8, A1, 2], [10, E2, 1], [11, A2, 1], [13, CS3, 1], [14, B2, 1], [15, G2, 1]];
const EM7 = [164.81, 196, 246.94, 293.66], A7 = [220, 277.18, 329.63, 392];
const HOOK = [[[0, 493.88, 2], [2, 587.33, 2], [4, 493.88, 2], [6, 440, 2], [8, 392, 3], [12, 329.63, 3]], [[0, 440, 2], [2, 493.88, 2], [4, 440, 2], [6, 392, 2], [8, 329.63, 6]]];

export function createBoombox() {
  let on = false, bus = null, ctx = null, noise = null, timer = null, step = 0, next = 0, t0 = 0, wall0 = 0, mute = false, duck = false;
  function setup() {
    const a = audioOut(); if (!a) return false; ctx = a.ctx;
    if (!bus) { bus = ctx.createGain(); bus.gain.value = 0; bus.connect(a.out); const n = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noise = n; }
    return true;
  }
  const env = (g, t, peak, len, attack = .004) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(.0008, t + len); };
  function kick(t) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(44, t + .14); env(g, t, .95, .32, .002); o.connect(g).connect(bus); o.start(t); o.stop(t + .34); }
  function hiss(t, len, vol, type, freq, q = .8) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q; env(g, t, vol, len, .002); s.connect(f).connect(g).connect(bus); s.start(t, Math.random() * .5); s.stop(t + len + .02); }
  function hit(name, t, v, rate = 1) { const S = sample(name); if (!S) return false; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = S.buf; s.playbackRate.value = rate; g.gain.value = v; s.connect(g).connect(bus); s.start(t, S.at); return true; }
  function snare(t, v) { if (hit('drum-slap', t, .8 * v)) { if (v > .5) hit('drum-clap1', t, .34); hiss(t, .12, .22 * v, 'bandpass', 2600, .7); return; } hiss(t, .17, .55 * v, 'bandpass', 1900, .7); const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(160, t + .08); env(g, t, .35 * v, .09); o.connect(g).connect(bus); o.start(t); o.stop(t + .1); }
  function bass(t, f, len) {
    const o = ctx.createOscillator(), s = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), d = Math.max(.1, len * STEP * .92);
    o.type = 'sawtooth'; o.frequency.value = f; s.type = 'sine'; s.frequency.value = f / 2 > 30 ? f / 2 : f; fl.type = 'lowpass'; fl.Q.value = 9; fl.frequency.setValueAtTime(2200, t); fl.frequency.exponentialRampToValueAtTime(240, t + .12);
    env(g, t, .42, d, .003); o.connect(fl); s.connect(fl); fl.connect(g).connect(bus); o.start(t); s.start(t); o.stop(t + d + .02); s.stop(t + d + .02);
  }
  function stab(t, chord) {
    for (const f of chord) for (const det of [-6, 6]) { const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = f; o.detune.value = det; fl.type = 'lowpass'; fl.frequency.setValueAtTime(2600, t); fl.frequency.exponentialRampToValueAtTime(700, t + .15); env(g, t, .028, .17); o.connect(fl).connect(g).connect(bus); o.start(t); o.stop(t + .2); }
  }
  function lead(t, f, len) {
    const o = ctx.createOscillator(), v = ctx.createOscillator(), vg = ctx.createGain(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), d = len * STEP;
    o.type = 'sawtooth'; o.frequency.value = f; v.frequency.value = 6; vg.gain.value = 5; v.connect(vg).connect(o.detune);
    fl.type = 'bandpass'; fl.Q.value = 3; fl.frequency.setValueAtTime(600, t); fl.frequency.linearRampToValueAtTime(2400, t + d * .5); fl.frequency.linearRampToValueAtTime(900, t + d); // a little wah
    env(g, t, .12, d, .01); o.connect(fl).connect(g).connect(bus); o.start(t); v.start(t); o.stop(t + d + .05); v.stop(t + d + .05);
  }
  // One sixteenth: everything that plays on it.
  function play(i, t) {
    const s = i % 16, bar = Math.floor(i / 16) % 4, chordBar = bar % 2;
    if ([0, 7, 8, 13].includes(s) || (bar === 3 && s === 15)) kick(t);
    if (s === 4 || s === 12) snare(t, 1); else if (s === 10 || s === 15) snare(t, .22);
    if (s === 14 && bar % 2 || !hit('drum-hat', t, s % 2 ? .1 : .2, 1.1)) hiss(t, s === 14 && bar % 2 ? .2 : .045, s % 2 ? .07 : .13, 'highpass', 7200);
    for (const [st, f, len] of chordBar ? BASS_B : BASS_A) if (st === s) bass(t, f, len);
    if (s === 6 || s === 14 || (s === 3 && bar % 2)) stab(t, chordBar ? A7 : EM7);
    if (bar >= 2) for (const [st, f, len] of HOOK[bar - 2]) if (st === s) lead(t, f, len);
  }
  function tick() { if (!on || !ctx) return; while (next < ctx.currentTime + .15) { play(step, next); step++; next += STEP; } }
  function level() { if (bus && ctx) bus.gain.setTargetAtTime(on && !mute ? (duck ? .22 : .62) : 0, ctx.currentTime, .08); }
  return {
    get on() { return on; },
    // Switch on: sound if music is allowed (the grown-ups' setting), the beat (for the bouncing) either way.
    start({ sound = true } = {}) {
      if (on) return; on = true; mute = !sound; wall0 = performance.now();
      if (setup()) { if (ctx.state === 'suspended') ctx.resume(); step = 0; next = ctx.currentTime + .08; t0 = next; level(); clearInterval(timer); timer = setInterval(tick, 25); tick(); }
    },
    stop() { if (!on) return; on = false; level(); clearInterval(timer); timer = null; },
    setSound(sound) { mute = !sound; level(); },
    duck(d) { duck = !!d; level(); },
    // Where in the beat we are now (beats since the start): the audio clock when there is sound, else the wall clock.
    beat() { if (!on) return 0; return ctx && !mute ? Math.max(0, (ctx.currentTime - t0) / BEAT) : (performance.now() - wall0) / 1000 / BEAT; },
  };
}
