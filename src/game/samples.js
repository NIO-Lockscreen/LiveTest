// The recordings (22 December 2026): real sounds and real instruments, all CC0 (src/sounds/SOURCES.md), instead of beeps that were made to
// sound like them. The build puts the files in SOUND_FILES as data: URLs, so there is still nothing to download while she plays.
//   fx-…     a sound effect (audio.js)            loop-…    a sound that goes round without a seam: engines, hooves, sleigh bells (ambience.js)
//   ins-…    one note of an instrument, with its pitch (MIDI) last in the name; the notes between are the nearest one played faster or slower
//   drum-…   the drums (score.js, boombox.js)
// They are decoded after START, the effects first, and a tune's instruments when it asks for them. Until a sound is there (or if a device
// cannot decode it), sample() gives null, and whoever asked plays the synthesised sound it always had.

const bank = new Map(), coming = new Map(); let decoder = null, begun = false, failed = 0;
// The loops' lengths in seconds. Each file holds a little more than one round, and any stretch of exactly this length can be repeated: so the
// silence that the MP3 format puts in front of a sound does no harm.
export const LOOPS = { ev: 1.9, truck: 1.8, tractor: 2.2249, gallop: 1.8458, rocket: 2.4, bells: 1.7211 };
const NOTES = {};
for (const k of Object.keys(SOUND_FILES)) { const m = /^ins-(\w+)-(\d+)$/.exec(k); if (m) (NOTES[m[1]] ||= []).push(+m[2]); }
for (const l of Object.values(NOTES)) l.sort((a, b) => a - b);
export const INSTRUMENTS = Object.keys(NOTES);

function bytes(url) { const s = atob(url.slice(url.indexOf(',') + 1)), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; }
// Where the sound itself begins in the file.
function onset(buf) { const d = buf.getChannelData(0); let top = 0; for (let i = 0; i < d.length; i += 3) top = Math.max(top, Math.abs(d[i])); let i = 0; while (i < d.length && Math.abs(d[i]) < top * .02) i++; return Math.max(0, i / buf.sampleRate - .002); }
function decode(name) {
  if (coming.has(name)) return coming.get(name);
  const p = new Promise((ok, no) => { try { const r = decoder.decodeAudioData(bytes(SOUND_FILES[name]), ok, no); r?.catch?.(() => { }); } catch (e) { no(e); } })
    .then(buf => { const at = onset(buf); bank.set(name, { buf, at, len: buf.duration - at }); }, () => { failed++; });
  coming.set(name, p); return p;
}
// Decode them all, a few at a time (the device does it beside the game): the effects first, so that a tap never waits, the instruments last.
export function loadSamples(ctx) {
  if (begun) return; begun = true; decoder ||= ctx;
  const order = ['fx', 'horn', 'drum', 'loop', 'ins'], list = Object.keys(SOUND_FILES).sort((a, b) => order.indexOf(a.split('-')[0]) - order.indexOf(b.split('-')[0])), next = () => { const n = list.shift(); if (n) decode(n).then(next); };
  for (let i = 0; i < 4; i++) next();
}
// The instruments of a tune; done when they are all there.
export function loadInstruments(ctx, names) { decoder ||= ctx; return Promise.all(names.flatMap(n => (NOTES[n] || []).map(m => decode(`ins-${n}-${m}`)))); }
export const sample = name => bank.get(name) || null;
// The recorded note nearest to this one, and how fast to play it.
export function noteOf(ins, midi) {
  let best = null; for (const m of NOTES[ins] || []) if (bank.has(`ins-${ins}-${m}`) && (best === null || Math.abs(m - midi) < Math.abs(best - midi))) best = m;
  return best === null ? null : { ...bank.get(`ins-${ins}-${best}`), rate: 2 ** ((midi - best) / 12) };
}
export const sampleState = () => ({ files: Object.keys(SOUND_FILES).length, ready: bank.size, failed });
