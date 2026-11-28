// Sound: little effects made with Web Audio (no files), the friends' "talk" (a babble of blips, one per letter, in each friend's own pitch,
// as the villagers in Animal Crossing talk), the car game's background music and horns (music.js from Sofiatur), and the voice.
// The voice is the device's own Norwegian voice (speechSynthesis). It reads only what helps: greetings, bedtime, tooth brushing.
// In the word games it never reads the answers: reading them is the game.

let ctx = null, out = null;
function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C(); out = ctx.createGain(); out.gain.value = .55; out.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function unlockAudio() { ac(); }
// The game's own audio context and its output (the boombox plays through it: it is unlocked by START, so it may start from any tap later).
export function audioOut() { const c = ac(); return c ? { ctx: c, out } : null; }
let sfxOn = () => true;
export function setSfxGate(fn) { sfxOn = fn; }
function tone(f, d = 0, len = .15, vol = .12, type = 'sine', slide = 0) {
  const c = ac(); if (!c || !sfxOn()) return;
  const t = c.currentTime + d, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + len);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .05);
}
function noise(d = 0, len = .3, vol = .08, freq = 900) {
  const c = ac(); if (!c || !sfxOn()) return;
  const n = Math.floor(c.sampleRate * len), b = c.createBuffer(1, n, c.sampleRate), data = b.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(out); s.start(c.currentTime + d);
}
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
export const sfx = {
  tap: () => tone(660, 0, .07, .07, 'triangle'),
  pop: () => tone(520, 0, .09, .1, 'sine', 1150),
  step: () => tone(180 + Math.random() * 40, 0, .05, .025, 'triangle'),
  // A rising note for each right letter or answer in a row (Ordreisen's ladder).
  ladder: i => { const s = PENTA[Math.min(i, PENTA.length - 1)]; tone(523 * 2 ** (s / 12), 0, .22, .1, 'triangle'); tone(1046 * 2 ** (s / 12), .02, .12, .03); },
  right: () => { [0, 4, 7, 12].forEach((s, i) => tone(523 * 2 ** (s / 12), i * .07, .25, .09, 'triangle')); },
  // Wrong: a soft "oops" (two low notes), never a buzzer.
  wrong: () => { tone(330, 0, .16, .08, 'triangle', 300); tone(262, .14, .22, .07, 'triangle', 240); },
  star: () => { tone(1318, 0, .14, .07); tone(1760, .08, .2, .06); },
  coin: () => { tone(988, 0, .08, .07, 'square'); tone(1318, .07, .2, .06, 'square'); },
  fanfare: () => { [[0, 0], [4, .12], [7, .24], [12, .36], [7, .52], [12, .62]].forEach(([s, d]) => { tone(392 * 2 ** (s / 12), d, .3, .1, 'triangle'); tone(196 * 2 ** (s / 12), d, .3, .05, 'sine'); }); },
  door: () => { tone(300, 0, .12, .07, 'triangle', 200); noise(.05, .2, .05, 600); },
  splash: () => noise(0, .45, .14, 1200),
  whoosh: () => noise(0, .6, .08, 500),
  slip: () => { tone(500, 0, .5, .08, 'sine', 120); noise(0, .3, .05, 2000); },
  boing: () => tone(210, 0, .42, .09, 'sine', 640),
  sparkle: () => [1319, 1568, 2093, 2637].forEach((f, i) => tone(f, i * .05, .16, .05)),
  snore: () => { tone(110, 0, .9, .05, 'sawtooth', 90); },
  lost: () => { [7, 4, 0, -5].forEach((s, i) => tone(392 * 2 ** (s / 12), i * .18, .35, .08, 'triangle')); noise(.6, .4, .05, 300); },
  germ: () => { tone(880, 0, .08, .05, 'square', 1200); tone(700, .1, .1, .05, 'square', 500); },
  launch: () => { noise(0, 2.4, .16, 300); tone(80, 0, 2.4, .08, 'sawtooth', 300); },
  engine: () => { tone(90, 0, .5, .04, 'sawtooth', 130); },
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
      tone(base * (1 + ((code * 7) % 9) / 14), 0, v ? .09 : .055, .06, 'square');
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
export function say(text, { rate = .95, pitch = 1.05, force = false } = {}) {
  if (!('speechSynthesis' in window) || (!voiceOn() && !force)) return;
  const t = String(text).replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
  if (!t) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(spokenText(t));
    u.lang = 'nb-NO'; if (voice) u.voice = voice; u.rate = rate; u.pitch = pitch;
    u.onstart = () => duckFn(true); u.onend = u.onerror = () => duckFn(false);
    speechSynthesis.speak(u);
  } catch { }
}
export function unlockVoice() { try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch { } }
export function hush() { try { speechSynthesis.cancel(); } catch { } duckFn(false); }
// Words in capitals are read as words, not spelled (Sofiatur's spoken()): "KIWI" stays, "SOFIABY" becomes "Sofiaby"; PEG is "pegg".
function spokenText(t) {
  return t.replace(/\bPEG\b/g, 'pegg').replace(/(^|[^\p{L}])(\p{Lu})(\p{Lu}{2,})(?!\p{L})/gu, (m, pre, a, b) => pre + a + b.toLowerCase());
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
