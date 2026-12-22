// The sound of being there (22 December 2026). Two things: what the ride sounds like as it drives (the hum of the electric car, the tractor's
// putt-putt, hooves, paws in the snow, sleigh bells, a rocket), quicker and higher with the speed, and softer in the air; and what is in the air
// of each place: the winter wind, small birds, water against the shore, a cow far away on the farm, children in the kindergarten. All of it
// lies low, under the music and the voice, and follows the switch for the sound effects.
import { sample, LOOPS } from './samples.js';

// loop: a recording that goes round; at 15 m/s (the cruising speed) it plays at rate, louder and higher with the speed. paws: a step for every so many metres.
const RIDES = {
  car: { loop: 'ev', rate: 1.05, vol: .15 }, taxi: { loop: 'ev', rate: .98, vol: .15 }, firetruck: { loop: 'truck', rate: 1.2, vol: .16 }, tractor: { loop: 'tractor', rate: 1.35, vol: .24, still: .3 },
  rocket: { loop: 'rocket', rate: 1.1, vol: .24, air: true }, unicorn: { loop: 'gallop', rate: 1.05, vol: .24 }, sleigh: { loop: 'bells', rate: 1, vol: .11, air: true }, pram: { loop: 'ev', rate: .7, vol: .08 },
  balloon: { wind: 1.5, now: ['horn-balloon', .14, 5] }, badeand: { wind: .8, now: ['fx-lap', .16, 2.6] }, andebil: { paws: 1.1, vol: .6, now: ['fx-chick', .1, 1.3] },
  cat: { paws: 2.3, vol: 1 }, dog: { paws: 2.3, vol: 1 }, pig: { paws: 1.9, vol: 1.1 }, duck: { paws: 1.7, vol: 1 }, spider: { paws: 1.3, vol: .7 }, trex: { paws: 4.6, vol: 2, heavy: true },
};
// Now and then at a place, in daylight: [what, how loud, every so many seconds, how far away (a lowpass, Hz)].
const PLACE_SOUNDS = {
  hjem: [['fx-birds', .075, 11, 6000]], kiwi: [['fx-shopbell', .053, 17, 5000], ['fx-birds', .053, 17, 5000]], barnehage: [['fx-giggle', .075, 14, 3200], ['fx-kids', .053, 23, 2200], ['fx-birds', .06, 15, 6000]],
  ludvig: [['fx-birds', .068, 13, 6000]], william: [['fx-birds', .075, 12, 6000], ['fx-giggle', .053, 24, 2600]], vilde: [['fx-birds', .09, 8, 7000]], lianvannet: [['fx-lap', .18, 3.4, 5000], ['fx-birds', .075, 10, 6000], ['horn-duck', .075, 19, 2600]],
  gard: [['fx-cow', .105, 16, 1500], ['fx-sheep', .09, 13, 2400], ['fx-hen', .075, 11, 3200], ['fx-birds', .075, 12, 6000]], ishall: [['fx-birds', .053, 16, 5000]], rakettbasen: [],
};

export function createAmbience({ on = () => true } = {}) {
  let ctx = null, out = null, wind = null, motor = null, way = 0, wait = 0, place = null; const due = [];
  function setup() {
    if (ctx) return true; const a = audioOut(); if (!a) return false; ctx = a.ctx; out = ctx.createGain(); out.connect(a.out);
    // The wind: soft noise through a filter that wanders. (Made here: a recording of wind is mostly the hiss of the microphone.)
    const n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let p = 0; for (let i = 0; i < n; i++) { p = p * .985 + (Math.random() * 2 - 1) * .12; d[i] = p; } for (let i = 0; i < 6000; i++) { const k = i / 6000; d[i] = d[i] * k + d[n - 6000 + i] * (1 - k); }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopEnd = (n - 6000) / ctx.sampleRate; f.type = 'bandpass'; f.frequency.value = 400; f.Q.value = .9; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(); wind = { f, g };
    return true;
  }
  function start(R) {
    const S = sample('loop-' + R.loop); if (!S) return null;
    const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(); s.buffer = S.buf; s.loop = true; s.loopStart = S.at + .08; s.loopEnd = s.loopStart + LOOPS[R.loop]; f.type = 'lowpass'; f.frequency.value = 6000; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(0, s.loopStart);
    return { R, s, g, f, stop() { g.gain.setTargetAtTime(0, ctx.currentTime, .12); s.stop(ctx.currentTime + .8); } };
  }
  return {
    get motor() { return motor?.R.loop || null; }, get blowing() { return wind ? wind.g.gain.value : 0; }, // for the tests
    // here: the place's id; ride: what she drives; driving: on the road; v: its speed (m/s); air: how high it flies; quiet: indoors, asleep or in a game.
    step(dt, { here, ride, driving, v = 0, air = 0, winter, night, quiet }) {
      const live = on(); if (!ctx && (!live || !setup())) return; const now = ctx.currentTime, R = driving && live && !quiet ? RIDES[ride] || RIDES.car : null, k = Math.min(1.5, Math.abs(v) / 15);
      // the ride
      if (motor && (!R || motor.R !== R)) { motor.stop(); motor = null; }
      if (R?.loop && !motor) motor = start(R);
      if (motor) {
        const up = air > .5 && !R.air; motor.g.gain.setTargetAtTime(R.vol * ((R.still || 0) + (1 - (R.still || 0)) * Math.min(1, k * 1.3)) * (up ? (R.loop === 'gallop' ? 0 : .4) : 1), now, .1);
        motor.s.playbackRate.setTargetAtTime(R.rate * (R.loop === 'gallop' ? .8 + k * .22 : .62 + k * .4), now, .12); motor.f.frequency.setTargetAtTime(1800 + k * 5200, now, .15);
      }
      if (R?.paws && air < .1) { way += Math.abs(v) * dt; if (way > R.paws) { way %= R.paws; if (R.heavy) { clip('drum-low', { vol: .34, rate: .42, rev: .1 }); clip('fx-snowhit', { vol: .12, rate: .6, rev: 0 }); } else sfx.step(winter ? 'snow' : 'grass', R.vol); } }
      if (R?.now && v > 2 && (wait -= dt) <= 0) { const [name, vol, every] = R.now; wait = every * (.7 + Math.random() * .6); clip(name, { vol, jit: .1 }); }
      // the wind: of the season, and of the speed
      const gust = .7 + .3 * Math.sin(now * .37) + .25 * Math.sin(now * .13 + 2), blow = !live || quiet ? 0 : driving ? .05 * k * (R?.wind || .5) + Math.min(1, air / 3) * .1 : (winter ? .085 : .03) * gust;
      wind.g.gain.setTargetAtTime(blow, now, .4); wind.f.frequency.setTargetAtTime(driving ? 350 + k * 500 + air * 60 : 300 + 180 * gust, now, .5);
      // the place
      if (here !== place) { place = here; due.length = 0; for (const [, , every] of PLACE_SOUNDS[here] || []) due.push(1.5 + Math.random() * every); }
      if (!live || driving || quiet || night) return;
      (PLACE_SOUNDS[here] || []).forEach(([name, vol, every, cut], i) => { if ((due[i] -= dt) > 0) return; due[i] = every * (.6 + Math.random() * .9); clip(name, { vol, cut, jit: .1, rev: .5, pan: Math.random() * 1.6 - .8 }); });
    },
  };
}
