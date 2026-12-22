// Sofiaby: the game itself. A day lasts ten minutes, from 07:00 to 21:00. Sofia wakes up at home, brushes her teeth, walks about,
// visits friends and plays their games, and drives to the places she has found. In the evening she is asked to drive home, brush her
// teeth and go to bed. Brushing morning and evening builds a streak: ten in a row gives a prize; forgetting breaks it, clearly.
import { $, el, clamp, wait, pick, shuffle, lerp, smooth } from './util.js';

const T = THREE;
lockZoom();
loadSave();
const engine = createEngine({ canvas: $('game') });
const ui = createUI(engine);
const mg = createMinigames({ engine, ui });
const vehicle = createVehicle(T, engine.scene, engine.renderer, engine.fx);
const music = getMusic();
const interact = createInteract({ engine, ui });
const bag = createBag({ engine, ui }); GAME.bag = bag;
const painter = createPainter();
setSfxGate(() => SAVE.settings.sfx);
setVoiceGate(() => SAVE.settings.voice);
const boombox = createBoombox();
// The music is the soundtrack (score.js), a tune for each place; music.js is still there for the horns, the lullaby and the tooth brushing's dings.
const soundtrack = createSoundtrack();
const ambience = createAmbience({ on: () => SAVE.settings.sfx });
setDucking(on => { soundtrack.duck(on); boombox.duck(on); });
// Which tune: the place's, the road's on the drive, a hushed one at night; indoors a little softer.
function tune() { soundtrack.setTheme(sleeping || isNight() ? 'natt' : engine.level?.id === 'veien' ? 'veien' : place.id, { indoor: inside && engine.level?.id !== 'veien' }); }
// The animals' own voices (audio.js), for the friends and the shop cat and the space dog.
const VOICE = { pusen: 'katt', fido: 'hund', gris: 'gris', anda: 'and', kylling: 'kylling', stjerne: 'hest' };
GAME.ui = ui;

// ---------- the day ----------
const MORNING_DEADLINE = 3 / 14;   // 10:00: brush before then
const EVENING_BRUSH = 11 / 14;     // 18:00: the evening brushing counts from here
const BEDTIME = 12 / 14;           // 19:00: she may go to bed
const EVENING_CALL = 12.5 / 14;    // 19:30: "time to go home"
const isNight = () => SAVE.t >= 1;
const isEvening = () => SAVE.t >= BEDTIME;
let paused = true, place = HOME, inside = false, busy = false, sleeping = false, brushingNow = false;
let saidMorning = false, saidEvening = false, saidNight = false;

// ---------- applying the unlocks to the car ----------
// Each ride's own colours (as in the car game and the dream): changing ride puts them back, and the KIWI paint comes off; a paint
// from the garage's shelf can be put on afterwards.
const RIDE_PAINT = { sleigh: '#c62828', pram: '#ff8ac0', car: '#14171c', taxi: '#f3c531', tractor: '#d33a2c', pig: PIG_SKIN, cat: CAT_TABBY, dog: '#b9824a', duck: '#8a7a68', rocket: '#d94a4a', unicorn: '#f4efff', firetruck: '#c62828', balloon: '#e5528f', trex: '#4caf50', spider: SPIDER_BLACK, andebil: '#ffd63f', badeand: '#ffd21f' };
function setRide(id) { SAVE.ride = id; SAVE.colour = RIDE_PAINT[id] || '#14171c'; SAVE.skin = null; }
function applyCar() {
  vehicle.setModel(has(SAVE.ride) ? SAVE.ride : 'car');
  const kiwi = SAVE.skin === 'kiwi' && has('kiwi'); // the KIWI car is KIWI green with the shop's logo on the doors (as in Sofiatur)
  vehicle.setColour(kiwi ? '#5fae36' : SAVE.colour === 'rainbow' && !has('col_REGNBUE') ? '#14171c' : SAVE.colour);
  vehicle.setSkin(kiwi ? 'kiwi' : null);
  vehicle.setBehind(has(SAVE.behind) ? SAVE.behind : 'none');
  vehicle.setHover(SAVE.hover && has('hover'));
}
const RIDE_TEXT = { andebil: 'Andungene ble til en bil!', badeand: 'En kjempestor badeand! Klem den, så piper den!', sleigh: 'Nå kan du fly med nissens slede!', pram: 'Nå kan bilen bli en barnevogn!', tractor: 'Nå kan du kjøre traktor!', taxi: 'Nå kan bilen bli en taxi!', cat: 'Nå kan du kjøre som en katt!', dog: 'Nå kan du kjøre som en hund!', duck: 'Nå kan du kjøre som en and!', pig: 'Nå kan du kjøre som en gris!', rocket: 'Nå kan du kjøre som en rakett!', unicorn: 'Nå kan du kjøre som en enhjørning!', firetruck: 'Nå kan du kjøre brannbil!', balloon: 'Nå kan du fly ballong!', trex: 'Nå kan du kjøre som en T-rex! Den har store, rene tenner.', spider: 'Nå kan du ri på edderkoppen!' };
const UNLOCK_TEXT = { kiwi: 'Bilen er grønn som KIWI!', trail: 'Et regnbuespor bak bilen!', bubbles: 'Såpebobler bak bilen!', universe: 'Stjerner og planeter følger bilen!', horn: 'Trykk TUT når du kjører!', hover: 'Bilen svever over veien!', boombox: 'Den står hjemme i rommet ditt. Trykk på den, så danser alle!' };
async function unlock(id, { quiet = false } = {}) {
  if (!UNLOCKS[id]) return false;
  if (has(id)) { addStars(5); ui.toast('⭐ +5'); return false; }
  SAVE.unlocked[id] = true; const u = UNLOCKS[id];
  if (u.kind === 'ride') setRide(id);
  if (u.kind === 'behind') SAVE.behind = id;
  if (id === 'kiwi') SAVE.skin = 'kiwi';
  if (id === 'hover') SAVE.hover = true;
  if (u.kind === 'colour') { SAVE.colour = u.hex; SAVE.skin = null; }
  persist(); applyCar(); hud();
  if (!quiet) await ui.banner({ icon: u.kind === 'colour' ? '🎨' : u.emoji, title: 'NY: ' + u.name, text: u.kind === 'ride' ? RIDE_TEXT[id] || '' : u.kind === 'colour' ? 'En ny farge på bilen. Velg den i garasjen.' : UNLOCK_TEXT[id] || '', speak: u.kind === 'ride' ? RIDE_TEXT[id] : u.kind === 'behind' ? UNLOCK_TEXT[id] : null });
  return true;
}
GAME.unlock = unlock;
GAME.blow = (x, y, z, n) => vehicle.blow(x, y, z, n); // soap bubbles (the pot at William's)

// ---------- friends ----------
const FRIEND_GIFTS = { ludvig: [[3, 'bubbles']], william: [[3, 'col_ORANSJE']], vilde: [[3, 'col_ROSA']], gris: [[3, 'pig']], kylling: [[3, 'col_GUL']], anda: [[3, 'duck']], pusen: [[3, 'cat']], fido: [[3, 'dog']], stjerne: [[3, 'unicorn']] };
const LINES = {
  kylling: ['Pip pip!', 'Pip! Jeg liker deg!', 'Pip? Skal vi gå?', 'Pipipip!'],
  ludvig: ['Hei, Sofia!', 'Skal vi leke?', 'Jeg er sulten!', 'Fotball?'],
  william: ['Hei, Sofia!', 'Skal vi hoppe?', 'Jeg er fem år!', 'Se, jeg kan salto! Nesten …', 'Hopp hopp hopp!'],
  vilde: ['Hei, Sofia!', 'Skal vi plante blomster?', 'Jeg er fem år, akkurat som deg!', 'Jeg liker rosa!', 'Se på huset mitt! Det er rødt.'],
  gris: ['Nøff nøff!', 'Nøff! Har du mat?', 'Jeg liker gjørme!', 'Nøøøff!'],
  pusen: ['Mjau!', 'Mjau … kos?', 'Purr purr.', 'Mjau! Fisk?'],
  anda: ['Kvakk!', 'Kvakk kvakk!', 'Bading?', 'Kvakk! Hei!', 'Kvakk! Kjør som en and, så roper vi på alle andungene!'],
  fido: ['Voff!', 'Voff! Skal vi skrive?', 'Voff voff!', 'Jeg kan bokstaver!'],
  stjerne: ['Ihihi!', 'Se, jeg skøyter!', 'Ihihi! Glitter!', 'Hei, Sofia!'],
};
const friendActor = id => engine.actor(id);
function heartUp(id, why) {
  const f = SAVE.friends[id], key = 'h_' + why;
  if (f[key] === SAVE.day) return false;
  f[key] = SAVE.day; f.hearts = Math.min(5, f.hearts + 1); persist();
  const a = friendActor(id); ui.emote(a, '❤️', 1800); sfx.sparkle();
  for (const [n, gift] of FRIEND_GIFTS[id] || []) if (f.hearts === n) setTimeout(async () => { await ui.talk(a, { name: FRIENDS[id].name, text: 'Her er en gave til deg!', pitch: FRIENDS[id].pitch }); await unlock(gift); }, 900);
  if (id === 'ludvig' && f.hearts === 5) setTimeout(() => ui.toast('🕷️ Noe gjemmer seg i hagen til Ludvig …', 4000), 2600);
  hud(); return true;
}
function meet(id) {
  const f = SAVE.friends[id]; if (f.met) return false;
  f.met = true; persist();
  ui.toast(`${FRIENDS[id].emoji} Ny venn: ${FRIENDS[id].name}!`, 3200); sfx.fanfare();
  return true;
}
function joinParty(id) {
  if (SAVE.party.includes(id)) return;
  const n = engine.removeNpc(id); const a = friendActor(id);
  if (!n) a.pos.set(engine.sofia.pos.x + 1, 0, engine.sofia.pos.z + 1);
  engine.scene.add(a.group); SAVE.party.push(id); persist(); syncParty();
  ui.emote(a, '🎵'); a.act('hop'); sfx.boing();
}
function leaveParty(id, { toHome = true } = {}) {
  SAVE.party = SAVE.party.filter(x => x !== id); persist();
  const a = friendActor(id); engine.scene.remove(a.group); syncParty();
  // At their own place they stay as one who lives here; elsewhere they go home.
  if (place.id === FRIENDS[id].home && !inside) engine.addNpc(id, a.pos.x, a.pos.z, { wander: 2.5, talk: n => talkFriend(id, n) });
  else if (toHome) ui.toast(`${FRIENDS[id].emoji} ${FRIENDS[id].name} gikk hjem.`);
}
function syncParty() {
  engine.party.set(SAVE.party.map(friendActor));
  for (const id of SAVE.party) engine.scene.add(friendActor(id).group);
  hud();
}
async function talkFriend(id, n) {
  if (busy || mg.active) return;
  const F = FRIENDS[id], a = n?.actor || friendActor(id), first = meet(id);
  if (isNight() && !SAVE.party.includes(id)) { a.act('sleep'); return ui.talk(a, { name: F.name, text: 'Zzz … God natt, Sofia!', pitch: F.pitch }); }
  a.act('hop'); if (VOICE[id]) sfx.animal(VOICE[id]);
  const choices = [];
  if (PLAYS[id] && place.id === id && !inside) choices.push({ label: '🎲 LEKE', value: 'play' }); // their game is out in the garden
  if (!SAVE.party.includes(id)) choices.push({ label: '🤝 BLI MED', value: 'join' });
  if (bag.total()) choices.push({ label: '🎁 GI', value: 'give' });
  choices.push({ label: '❤️ KOS', value: 'pet' }, { label: '👋 HADE', value: 'bye', cls: 'no' });
  const text = first ? { kylling: 'Pip pip! Hei! Jeg er KYLLINGEN.', ludvig: 'Hei, Sofia! Jeg er LUDVIG.', william: 'Hei! Jeg heter WILLIAM, og jeg er fem år!', vilde: 'Hei! Jeg heter VILDE. Jeg er fem år, akkurat som deg!', gris: 'Nøff! Jeg er GRISEN.', pusen: 'Mjau! Jeg er PUSEN.', anda: 'Kvakk! Jeg er ANDA.', fido: 'Voff! Jeg er FIDO.', stjerne: 'Ihihi! Jeg heter STJERNE.' }[id] : pick(LINES[id]);
  const r = await ui.talk(a, { name: F.name, text, pitch: F.pitch, choices });
  if (r === 'play') return play(PLAYS[id]);
  if (r === 'join') { joinParty(id); heartUp(id, 'tur'); ui.talk(a, { name: F.name, text: isPerson(id) ? 'Ja! Jeg blir med!' : pick(LINES[id]), pitch: F.pitch, ms: 1800 }); }
  if (r === 'pet') { a.act(isPerson(id) ? 'laugh' : 'hop'); ui.emote(a, '❤️'); if (!heartUp(id, 'kos')) ui.emote(a, '😊'); }
  if (r === 'give') await giveTo(id, a);
}
// Giving: she picks something from the bag; it flies over to the friend. The thing a friend wished for in the letter makes them very happy
// (a heart and three stars); a favourite gives a heart (once a day); anything else gets a thank-you.
async function giveTo(id, a) {
  const F = FRIENDS[id], item = await bag.choose(`GI TIL ${F.name}`); if (!item) return;
  bag.take(item); const s = engine.sofia; s.face(a.pos.x, a.pos.z); s.act('reach', .6);
  const from = engine.screen(s.pos.x, 1.4, s.pos.z), to = engine.screen(a.pos.x, a.h * .8, a.pos.z), f = el('div', 'flyitem', ITEMS[item].emoji);
  f.style.left = from.x + 'px'; f.style.top = from.y + 'px'; document.body.appendChild(f);
  requestAnimationFrame(() => requestAnimationFrame(() => { f.style.left = to.x + 'px'; f.style.top = to.y + 'px'; f.classList.add('go'); }));
  await wait(750); f.remove(); sfx.give();
  const wished = SAVE.wish && SAVE.wish.from === id && SAVE.wish.item === item;
  if (wished) {
    SAVE.wish = null; persist(); addStars(3); hud(); a.act('hop'); ui.emote(a, '😍', 2000); ui.confetti(40); sfx.fanfare(); heartUp(id, 'onske');
    await ui.talk(a, { name: F.name, text: `${item}! Akkurat det jeg ønsket meg! Tusen takk, Sofia!`, pitch: F.pitch });
    ui.toast('💌 Ønsket er oppfylt! +3 ⭐', 3000); checkPlaces();
  } else if ((FAVS[id] || []).includes(item)) { a.act('hop'); ui.emote(a, '😋', 1600); heartUp(id, 'gave'); await ui.talk(a, { name: F.name, text: `Mmm, ${item}! Det er det beste jeg vet. Takk!`, pitch: F.pitch, ms: 2600 }); }
  else { a.act('nod'); ui.emote(a, '😊', 1400); await ui.talk(a, { name: F.name, text: `${item}! Takk, Sofia!`, pitch: F.pitch, ms: 2000 }); }
}
async function partyMenu(m) {
  const id = m.id, F = FRIENDS[id];
  const r = await ui.talk(m, { name: F.name, text: pick(LINES[id]), pitch: F.pitch, choices: [{ label: '❤️ KOS', value: 'pet' }, ...(bag.total() ? [{ label: '🎁 GI', value: 'give' }] : []), { label: '🏠 GÅ HJEM', value: 'home', cls: 'no' }] });
  if (r === 'pet') { m.act('hop'); ui.emote(m, '❤️'); heartUp(id, 'kos'); }
  if (r === 'give') await giveTo(id, m);
  if (r === 'home') leaveParty(id);
}
GAME.talkFriend = talkFriend;
GAME.chat = (actor, name, text, pitch = 1) => { actor.act('hop'); if (VOICE[actor.id]) sfx.animal(VOICE[actor.id]); return ui.talk(actor, { name, text, pitch }); };

// ---------- games ----------
const GAMES = {
  kiwi: () => shoppingGame({ friendName: 'MONS' }),
  skriv: () => writeGame({ teacher: '🐶' }),
  fiske: () => fishingGame(),
  simon: () => simonGame({ sofia: engine.sofia, ludvig: friendActor('ludvig'), ui }),
  hopp: () => hoppGame({ jump: n => GAME.jumpTogether?.(n) }),
  blomster: () => flowerGame({ plant: c => GAME.plant?.(c) }),
  gard: () => farmGame({ ui, pig: friendActor('gris') }),
  rakett: o => planetGame({ onLaunch: o?.onLaunch }),
};
// Who has a game at their place (LEKE when she talks to them there).
const PLAYS = { ludvig: 'simon', william: 'hopp', vilde: 'blomster' }, HOSTS = Object.fromEntries(Object.entries(PLAYS).map(([k, v]) => [v, k]));
function closedNow() { sfx.wrong(); ui.talk(engine.sofia, { text: 'Det er stengt. Alle sover! Nå kjører vi hjem.', ms: 2600 }); }
GAME.closedNow = closedNow;
async function play(id, opts) {
  if (busy || mg.active) return;
  if (isNight()) return closedNow();
  const host = engine.npcs.find(x => x.id === HOSTS[id]); if (host) host.still = true; // the friend whose game it is stands still for it
  if (id === 'hopp') GAME.setupHopp?.(); // by the trampoline, with William
  if (id === 'blomster') GAME.setupBlomster?.(); // by the flower bed, with Vilde
  if (id === 'simon') { // Sofia and Ludvig side by side, facing the camera, so their moves can be seen.
    const L = friendActor('ludvig');
    engine.stop(); engine.sofia.pos.set(.6, 0, 3); L.pos.set(2.6, 0, 3); engine.sofia.heading = L.heading = Math.PI; engine.party.reset(engine.sofia.pos, Math.PI);
  }
  const res = await mg.open(GAMES[id](opts), { place: place.id });
  if (host) host.still = false;
  if (!res) return;
  // Every fish caught on the right word goes in the bag (for Pusen, who loves fish).
  if (id === 'fiske') { const n = res.results.filter(r => r > 0).length; if (n) bag.add('FISK', n, { x: engine.sofia.pos.x, y: 1.4, z: engine.sofia.pos.z }); }
  hud(); checkPlaces();
  if (!res.finished) return;
  // What each place gives.
  if (id === 'skriv' && res.stars > 0) { const next = KINDERGARTEN_REWARDS.find(u => !has(u)); if (next) { await ui.talk(friendActor('fido'), { name: 'FIDO', text: 'Voff! Så fint du skrev! Her er en premie.', pitch: .95 }); await unlock(next); } heartUp('fido', 'spill'); }
  if (id === 'fiske' && (SAVE.rounds.fiske || 0) >= 2 && !has('duck')) await unlock('duck');
  if (id === 'fiske') heartUp('anda', 'spill');
  if (id === 'hopp' || id === 'blomster') { const who = id === 'hopp' ? 'william' : 'vilde'; heartUp(who, 'spill'); if (!SAVE.party.includes(who)) { const r = await ui.talk(friendActor(who), { name: FRIENDS[who].name, text: id === 'hopp' ? 'Det var kjempegøy! Kan jeg bli med deg?' : 'Så fine blomster! Kan jeg bli med deg?', pitch: FRIENDS[who].pitch, choices: [{ label: '🤝 JA!', value: 'y' }, { label: 'NEI', value: 'n', cls: 'no' }] }); if (r === 'y') joinParty(who); } }
  if (id === 'simon') { heartUp('ludvig', 'spill'); if (!SAVE.party.includes('ludvig')) { const r = await ui.talk(friendActor('ludvig'), { name: 'LUDVIG', text: 'Det var gøy! Kan jeg bli med deg hjem og spise?', pitch: 1.15, choices: [{ label: '🤝 JA!', value: 'y' }, { label: 'NEI', value: 'n', cls: 'no' }] }); if (r === 'y') joinParty('ludvig'); } }
  if (id === 'gard') { heartUp('gris', 'spill'); meet('gris'); if (!SAVE.party.includes('gris')) { const r = await ui.talk(friendActor('gris'), { name: 'GRISEN', text: 'Nøff! Kan jeg bli med på tur?', pitch: .7, choices: [{ label: '🤝 JA!', value: 'y' }, { label: 'NEI', value: 'n', cls: 'no' }] }); if (r === 'y') joinParty('gris'); } }
  if (id === 'rakett' && !has('rocket')) await unlock('rocket');
  if (id === 'gard' && (SAVE.rounds.gard || 0) >= 2 && !has('tractor')) { await ui.talk(friendActor('gris'), { name: 'GRISEN', text: 'Nøff! Du har gitt dyra mat to ganger. Traktoren er din!', pitch: .7 }); await unlock('tractor'); }
}
GAME.play = play;
GAME.afterSkate = async stars => { hud(); checkPlaces(); meet('stjerne'); heartUp('stjerne', 'spill'); if (!has('unicorn')) await unlock('unicorn'); };
GAME.isNight = isNight; GAME.isEvening = isEvening;
GAME.ride = kind => { engine.setInput(false); engine.stop(); setTimeout(() => sfx.giggle(), 900); setTimeout(() => engine.setInput(true), { swing: 4100, slide: 1800, tramp: 3200, scooter: 2900, hop: 3600 }[kind] || 2000); if (kind === 'tramp') engine.sofia.act('dance', 3); };
GAME.findChick = async chick => {
  engine.removeThing('pip'); chick.group.parent?.remove(chick.group);
  meet('kylling');
  const a = friendActor('kylling'); a.pos.copy(chick.pos); engine.scene.add(a.group); a.act('hop');
  await ui.talk(a, { name: 'KYLLINGEN', text: 'Pip pip! Du fant meg! Kan jeg bli med deg?', pitch: 2.1, choices: [{ label: '🤝 JA!', value: 'y' }] });
  engine.scene.remove(a.group); joinParty('kylling'); heartUp('kylling', 'tur');
  await ui.banner({ icon: '🐥', title: 'KYLLINGEN', text: 'Den lille gule kyllingen er vennen din! Den går etter deg overalt.', speak: 'Du fant den lille gule kyllingen! Nå blir den med deg overalt.' });
};
GAME.findSpider = async sp => { engine.removeThing('spider'); sp.group.parent?.remove(sp.group); await unlock('spider'); };

// ---------- mailbox ----------
GAME.hasLetter = () => SAVE.letterDay !== SAVE.day;
GAME.mailbox = async () => {
  if (busy) return;
  if (!GAME.hasLetter()) { ui.toast('📭 Ingen brev nå. Kom igjen i morgen!'); return; }
  const met = Object.keys(FRIENDS).filter(k => SAVE.friends[k].met);
  const want = pick(WISHES), from = pick(met.length ? met : ['ludvig', 'kylling']), gift = LETTER_GIFTS.find(g => g[0] === want) || LETTER_GIFTS[0];
  let right = 0;
  const res = await mg.open(letterGame({ from, gift, onAnswered: () => { right++; } }));
  if (res?.finished) {
    SAVE.letterDay = SAVE.day; meet(from); SAVE.wish = { from, item: gift[0], day: SAVE.day }; persist();
    if (res.stars >= 3) { heartUp(from, 'brev'); }
    hud(); checkPlaces();
    await ui.banner({ icon: '💌', title: `${FRIENDS[from].name} ØNSKER SEG ${gift[0]}`, text: `${ITEMS[gift[0]]?.where || ''}. Gi den til ${FRIENDS[from].name} (🎁 GI).`, ok: 'OK 👍', sound: 'sparkle' });
  }
};

// ---------- places and travel ----------
// spawn: where she stands ({x, z, heading}), or the name of a spot the place gives (exit: outside its door).
// The word over the car: what it is just now (BIL, HUND, SLEDE …), to read as she comes up to it.
const rideWord = () => (UNLOCKS[vehicle.model]?.name || 'BIL').split(' ')[0];
// Christmas morning in the garden: the big present shakes, the lid flies off, and out comes Santa's sleigh, spinning through the air to where
// the car stands. It is hers to keep.
GAME.openPresent = async gift => {
  if (busy || mg.active || gift.opening) return;
  busy = true; gift.opening = true; engine.stop(); engine.setInput(false); ui.setActions([]); ui.hideHint();
  const s = engine.sofia, g = gift.group.position, car = engine.info.car, to = new T.Vector3((g.x + car.x) / 2 - .4, 9.5, 17), look = new T.Vector3((g.x + car.x) / 2 - .4, 1.8, 2), aim = new T.Vector3(engine.camera.position.x, 1.2, s.pos.z - 1.5), zoom = engine.camera.aspect < 1 ? 1.35 : 1;
  to.set(look.x, 9 * zoom, look.z + 14 * zoom); s.face(g.x, g.z); s.act('reach', .6);
  engine.setCamera((camera, dt) => { const k = 1 - Math.exp(-dt * 2.6); camera.position.lerp(to, k); aim.lerp(look, k); camera.lookAt(aim); }, s.pos);
  for (let i = 0; i < 3; i++) { engine.poke(gift.group, 'shake', { amp: 1 + i * .8, dur: .5 }); sfx.crunch(); engine.fx.emit('✨', g.x, 1.6, g.z, { n: 5 + i * 5, spread: 2, v: [0, 1.5, 0], g: 3, life: 1, size: .5 }); await wait(620); }
  engine.poke(gift.lid, 'none', { dur: 2.2, fn: (o, k, t, b) => { o.position.y = b.p.y + 7 * Math.sin(Math.min(1, k * 1.25) * Math.PI * .5); o.position.x = b.p.x - k * 3; o.rotation.z = k * 7; o.scale.setScalar(Math.max(.01, 1 - k)); if (k >= 1) o.visible = false; } });
  sfx.power(); engine.fx.emit('star', g.x, 1.6, g.z, { n: 34, spread: 5, v: [0, 6, 0], g: 7, life: 1.8, size: .5, colour: '#ffe27a' }); engine.fx.emit('🎁', g.x, 1.6, g.z, { n: 6, spread: 4, v: [0, 6, 0], g: 7, life: 1.8, size: .6 });
  engine.fx.emit('puff', car.x, 1, car.z, { n: 26, at: 1.2, spread: 2, life: 1, size: 1.1, grow: 1, drag: 2 });
  await unlock('sleigh', { quiet: true }); vehicle.enter(g.x, g.z, 2.4); s.act('hop', .8); for (const id of SAVE.party) friendActor(id).act('hop', .9);
  await wait(1100); sfx.jingle(); s.face(car.x, car.z); for (let i = 0; i < 60 && vehicle.entering; i++) await wait(100);
  gift.group.visible = false; engine.fx.emit('puff', g.x, .8, g.z, { n: 14, at: .6, spread: 1.6, life: .9, size: 1.2, grow: 1.4, drag: 2 }); sfx.land(); ui.confetti(); s.act('dance', 1.6); vehicle.honk(); await wait(1500);
  await ui.banner({ icon: '🛷', title: 'NISSENS SLEDE!', text: RIDE_TEXT.sleigh, speak: RIDE_TEXT.sleigh });
  engine.setCamera(null); engine.removeThing('gave'); const t = engine.things.find(x => x.id === 'car'); if (t) { engine.removeThing('car'); engine.addThing({ ...t, sign: rideWord(), emoji: '🛷' }); }
  engine.setInput(true); busy = false; engine.refreshNear(); ui.hint('Gå til sleden og kjør en tur! 🛷', 5000);
};
function enterPlace(def, spawn) {
  ui.closeTalk(); ui.setActions([]); interact.clear(); GAME.onPainting = null;
  const info = engine.load(def, typeof spawn === 'string' ? { at: spawn } : spawn ? { spawn } : {});
  inside = !!def.interior;
  place = inside ? placeById(def.outer) : def;
  engine.sofia.group.visible = true; engine.sofia.stand();
  if (info.car) {
    vehicle.setVisible(true); vehicle.place(info.car.x, info.car.z, info.car.heading); applyCar();
    const h = info.car.heading, fx = -Math.sin(h), fz = -Math.cos(h), side = (info.car.side || -1) * 2.2; // (side: where she gets in, -1 its left, 1 its right)
    engine.addCollider(info.car.x + fx * 1.3, info.car.z + fz * 1.3, 1.25); engine.addCollider(info.car.x - fx * 1.3, info.car.z - fz * 1.3, 1.25);
    engine.addThing({ id: 'car', x: info.car.x + Math.cos(h) * side, z: info.car.z - Math.sin(h) * side, r: 2.4, h: 1.8, sign: rideWord(), emoji: UNLOCKS[vehicle.model]?.emoji || '🚗', label: 'KJØR', cls: 'pink', obj: vehicle.car, anim: false, glow: 1.2, action: () => { vehicle.hop(); sfx.door(); setTimeout(enterCar, 350); } });
  } else if (info.showcar) { vehicle.setVisible(true); vehicle.place(info.showcar.x, info.showcar.z, info.showcar.heading || 0); applyCar(); } // on the turntable in the garage
  else vehicle.setVisible(false);
  syncParty(); engine.party.reset(engine.sofia.pos, engine.sofia.heading);
  // The friends who live here always come in with her: Vilde into her room, William into his, Fido into the kindergarten, the pig into the
  // barn … (Ludvig too, who also comes along with her from his room). They come in by the door; the children play in the room (play.js),
  // the pets wander about. Not at home (Pusen has his own ways there), not at night, not those already with her, and the chick only once found.
  if (inside && def.outer !== 'hjem' && !isNight()) Object.keys(FRIENDS).filter(id => FRIENDS[id].home === def.outer && !SAVE.party.includes(id) && (id !== 'kylling' || SAVE.friends.kylling.met)).forEach((id, i) => {
    const person = isPerson(id), n = engine.addNpc(id, -5.2 + i * .9, 2.2 - i * .4, { wander: person ? 0 : 2.5, still: person, talk: n => talkFriend(id, n) });
    if (person) n.player = true; else n.home = { x: -2, z: 1.5 }; // the pets wander about the middle of the room
  });
  $('placeName').textContent = def.name;
  SAVE.place = place.id; SAVE.inside = inside; SAVE.room = inside ? def.id : null; persist();
  tune();
  hud(); updateGerm(true);
  if (SAVE.flock && !inside) flock.follow(); else flock.off(); // the ducklings wait outside
  if (def.id === 'lianvannet') setTimeout(() => { if (engine.level === def && !busy) duckHint(); }, 1600);
  if (engine.things.some(t => t.id === 'gave')) setTimeout(() => { if (engine.level === def && !busy) ui.hint('Se! En stor gave ved juletreet! 🎁', 5000); }, 1500);
  return info;
}
// Arrive at a place; true the first time. The first-visit surprise (firstVisit) must come after any fade, or its card is hidden behind it.
function arrive(def, spot) {
  place = def;
  SAVE.visits[def.id] = (SAVE.visits[def.id] || 0) + 1; persist();
  enterPlace(def, spot);
  return SAVE.visits[def.id] === 1;
}
async function goTo(def) { if (arrive(def)) await firstVisit(def.id); }
async function firstVisit(id) {
  await wait(600);
  if (id === 'kiwi') { await unlock('kiwi'); }
  else if (id === 'lianvannet') ui.hint('Hører du noe? Pip pip … 🐥', 5000);
  else if (id === 'ludvig') ui.hint('Trykk på Ludvig for å leke!', 4000);
  else if (id === 'william') ui.hint('Trykk på William for å leke, eller hopp på trampolinen!', 4500);
  else if (id === 'vilde') ui.hint('Trykk på Vilde, så planter dere blomster!', 4500);
  else if (id === 'barnehage') ui.hint('Gå til tavla og skriv ord med Fido!', 4000);
  else if (id === 'gard') ui.hint('Grisen bor her. Gi dyra mat!', 4000);
  else if (id === 'ishall') ui.hint('Gå til SKØYTER for å skøyte!', 4000);
  else if (id === 'rakettbasen') ui.hint('Gå til OPPDRAG og fly til planetene!', 4000);
}
const FLIGHTS = 3; // flying with SUPER this many times gives the universe
async function enterCar() {
  if (busy || mg.active) return;
  busy = true; engine.stop(); ui.closeTalk(); ui.setActions([]);
  travelMenu({
    ui, places: PLACES, here: place.id, night: isNight(),
    onPick: async dest => {
      ui.setActions([]); engine.setInput(false);
      let drive = null; const from = place;
      engine.crossfade(() => { drive = driveTo({ engine, ui, vehicle, place: dest, from, party: engine.party, onHorn: honk }); tune(); }, 380); // the road begins at the place itself, seen from the same spot
      const treats = await drive;
      let first = false;
      await engine.crossfade(() => { first = arrive(dest, 'arrive'); }); // the last picture of the drive fades into the place
      SAVE.t = Math.min(1.15, SAVE.t + .012);
      engine.setInput(true); busy = false; engine.refreshNear();
      const some = Math.min(3, Math.floor(treats / 5)); if (some) { const s = engine.sofia.pos; bag.add(treatOf(), some, { x: s.x, y: 1.2, z: s.z }); } // some of the treats are left for the bag
      if (first) await firstVisit(dest.id);
      if (SAVE.flights >= FLIGHTS && !has('universe')) { busy = true; await unlock('universe'); busy = false; engine.refreshNear(); }
      if (dest.id === 'hjem' && isEvening()) setTimeout(() => ui.hint('Gå inn, puss tennene og legg deg! 🪥🛏️', 6000), 800);
    },
    onCancel: () => { busy = false; engine.refreshNear(); },
  });
}
// Every ride has a horn of its own: the ten recordings from Sofiatur (music.js), and since then the taxi's deeper toot, the old tractor's, sleigh
// bells, a rubber duck's squeak, a whole flock, and a laugh from the pram.
const HONK = {
  taxi: () => sfx.horn('car', .82), sleigh: () => { sfx.jingle(); return true; }, badeand: () => { sfx.squeak(); setTimeout(() => sfx.squeak(), 460); return true; }, tractor: () => sfx.tractorHorn(),
  andebil: () => { sfx.horn('duck', 1.3); chorus(900); return true; }, pram: () => sfx.giggle(1.8), spider: () => { sfx.boing(); setTimeout(() => sfx.boing(), 240); return true; },
};
function honk() { const m = vehicle.model; if (SAVE.settings.sfx && !(HONK[m] ? HONK[m]() : music.horn(m))) sfx.boing(); vehicle.honk(); for (const id of SAVE.party) if (id === 'kylling' || id === 'anda') setTimeout(() => babble('kvakk', 1.6), 300); }
// ---------- the ducklings of Lianvannet (ducklings.js) ----------
// Here as the duck, with a little duck along, there is a button: KVAKK! The whole flock comes flying and follows her, on foot and along the road,
// and at home they turn into a car made of ducklings. That one, driven to the lake, brings up the great rubber duck out of the water.
const flock = createFlock({ T, scene: engine.scene, blocked: engine.blocked });
const littleDuck = () => SAVE.party.find(id => id === 'kylling' || id === 'anda');
GAME.canKvakk = () => place.id === 'lianvannet' && !inside && vehicle.model === 'duck' && !!littleDuck() && flock.mode === 'off';
// Peeps and quacks from all of them at once, for a while.
function chorus(ms, every = 130) { const t0 = performance.now(), pip = () => { if (performance.now() - t0 > ms) return; sfx.animal(Math.random() < .8 ? 'kylling' : 'and', .6); setTimeout(pip, every * (.6 + Math.random())); }; pip(); }
function duckHint() {
  if (GAME.canKvakk()) { ui.hint('Trykk på KVAKK! 🦆', 6000); say('Trykk på kvakk, og rop på alle andungene!'); }
  else if (vehicle.model === 'duck' && !SAVE.flock && !has('andebil') && !littleDuck()) { const n = engine.npcs.find(x => x.id === 'anda' || x.id === 'kylling'); if (n) ui.emote(n.actor, '🤝', 2600); ui.hint('Ta med en liten and! 🐥🤝', 6000); say('Ta med deg en liten and, så kan dere rope kvakk sammen!'); }
}
// A camera of its own for a surprise: it glides to where it sees (x, z), and stays till shot(null).
function shot(x, z, { dist = 13, up = 7.5, y = 1.4 } = {}) {
  if (x == null) return engine.setCamera(null);
  const zoom = engine.camera.aspect < 1 ? 1.45 : 1, to = new T.Vector3(x, y + up * zoom, z + dist * zoom), look = new T.Vector3(x, y, z), aim = new T.Vector3(engine.camera.position.x, 1.2, engine.sofia.pos.z - 1.5);
  engine.setCamera((c, dt) => { const k = 1 - Math.exp(-dt * 2.4); c.position.lerp(to, k); aim.lerp(look, k); c.lookAt(aim); }, engine.sofia.pos);
}
const stage = () => { busy = true; engine.stop(); interact.standUp(); engine.setInput(false); ui.closeTalk(); ui.setActions([]); ui.hideHint(); };
const curtain = () => { shot(null); engine.setInput(true); busy = false; engine.refreshNear(); };
const poof = (x, z, n = 26, y = 1) => { engine.fx.emit('puff', x, y, z, { n, at: 1.3, spread: 2.2, life: 1, size: 1.3, grow: 1.2, drag: 2 }); engine.fx.emit('star', x, y + .4, z, { n: Math.round(n * .8), spread: 5, v: [0, 5, 0], g: 7, life: 1.5, size: .45, colour: '#ffe27a' }); };
// The thing beside the car says what it is now.
function resign() { const t = engine.things.find(x => x.id === 'car'); if (t) { engine.removeThing('car'); engine.addThing({ ...t, sign: rideWord(), emoji: UNLOCKS[vehicle.model]?.emoji || '🚗' }); } }
GAME.kvakk = async () => {
  if (busy || mg.active || !GAME.canKvakk()) return;
  stage();
  const s = engine.sofia, d = friendActor(littleDuck()), voice = d.id === 'anda' ? 'and' : 'kylling';
  s.heading = Math.PI; shot(s.pos.x, s.pos.z, { dist: 14.5, up: 8.5 });
  await wait(350); s.act('hop', .9); sfx.kvakk(); ui.word({ pos: s.pos, h: 3.6 }, 'KVAKK!', 1500, true); engine.fx.emit('ring', s.pos.x, 1.4, s.pos.z, { n: 3, spread: .1, life: .8, size: 1.4, grow: 5, colour: '#ffe27a' });
  await wait(1000); d.act('hop', .8); sfx.animal(voice); ui.emote(d, '❗', 1100);
  // It is quite still. Then one answers, far away, and another …
  await wait(900); for (const ms of [420, 320, 240, 180, 140, 110]) { sfx.animal('kylling'); await wait(ms); }
  const all = flock.come(s.pos); sfx.whoosh(); chorus(4600, 95); setTimeout(() => sfx.whoosh(), 700); setTimeout(() => sfx.whoosh(), 1500); s.act('spin', 1);
  const feathers = setInterval(() => engine.fx.emit('puff', s.pos.x, 2, s.pos.z, { n: 2, at: 2.6, spread: 1.6, v: [0, .6, 0], g: 1.4, life: 1.3, size: .3, colour: '#ffe27a' }), 90); setTimeout(() => s.act('laugh', 1.4), 1200); for (const id of SAVE.party) setTimeout(() => friendActor(id).act('hop'), 900 + Math.random() * 700);
  await all; clearInterval(feathers); SAVE.flock = true; persist();
  engine.fx.emit('heart', s.pos.x, 1.6, s.pos.z, { n: 16, at: 1.2, spread: 1.6, v: [0, 2.4, 0], g: 1, life: 1.8, size: .45, colour: '#ff6f9f' }); sfx.fanfare(); ui.confetti(40); s.act('dance', 1.5); chorus(700);
  await wait(1500); curtain();
  ui.hint('🐥🐥🐥 ➜ 🏠 Ta med andungene hjem!', 8000); say('Så mange andunger! De vil bli med deg hjem.');
};
async function flockHome() {
  stage();
  const s = engine.sofia, car = engine.info.car, again = has('andebil');
  shot((s.pos.x + car.x) / 2 + .4, car.z, { dist: 11.5, up: 6.2 }); s.face(car.x, car.z); chorus(900);
  await wait(900);
  if (again) { // she has the car already: once round her, and home to the lake they go
    chorus(1800); s.act('wave', 1.6); const away = flock.leave(); SAVE.flock = false; persist(); await away; addStars(3); ui.toast('🐥 +3 ⭐'); sfx.sparkle(); return curtain();
  }
  // The ride gives a hop and is gone in a cloud; in its place, one after the other, sit the ducklings, and they are a car.
  vehicle.hop(); sfx.boing(); await wait(420); poof(car.x, car.z); sfx.whoosh(); vehicle.setVisible(false); s.act('laugh', 1);
  chorus(2000, 80); await flock.gather(carSpots(car.x, car.z, car.heading));
  poof(car.x, car.z, 30, .7); sfx.power(); await unlock('andebil', { quiet: true }); SAVE.flock = false; persist(); vehicle.setVisible(true); flock.off(); vehicle.squash(.3); resign();
  await wait(350); honk(); ui.confetti(); s.act('dance', 1.8); for (const id of SAVE.party) friendActor(id).act('hop'); await wait(1700);
  await ui.banner({ icon: '🐥', title: 'ANDEBIL!', text: RIDE_TEXT.andebil, speak: RIDE_TEXT.andebil });
  curtain(); ui.hint('🐥🚗 ➜ 🦆 Kjør andebilen til Lianvannet!', 8000); say('Kjør andebilen til Lianvannet, så skjer det noe!');
}
async function rubberDuck() {
  stage();
  const s = engine.sofia, car = engine.info.car, spots = carSpots(car.x, car.z, car.heading), pond = { x: -2.2, z: -5.4, splash: (x, z) => { engine.fx.emit('drop', x, .2, z, { n: 5, spread: 1, v: [0, 2.4, 0], g: 9, life: .8, size: .2, colour: '#d6f0fb' }); if (Math.random() < .3) sfx.splash(); } };
  shot((car.x + pond.x) / 2, -.5, { dist: 15, up: 9 }); s.face(car.x, car.z); honk(); await wait(1000);
  // The ducklings let go of each other, and off they hop to the water, where they swim in a ring.
  poof(car.x, car.z, 16); sfx.whoosh(); vehicle.setVisible(false); chorus(2600, 90);
  const ring = spots.map((_, i) => { const a = i / spots.length * Math.PI * 2, r = 3.7 + (i % 3) * .55; return { x: pond.x + Math.cos(a) * r, y: -.2, z: pond.z + Math.sin(a) * r * .62, yaw: Math.atan2(Math.sin(a), -Math.cos(a) * .62) }; });
  s.face(pond.x, pond.z); await flock.gather(ring, { from: spots, swim: pond }); s.face(pond.x, pond.z);
  // Bubbles in the middle … more bubbles … and up it comes.
  for (let i = 0; i < 6; i++) { engine.fx.emit('bubble', pond.x, .1, pond.z, { n: 4 + i * 3, at: .5 + i * .2, spread: .6, v: [0, 1.3 + i * .15, 0], life: 1.2, size: .35 + i * .04 }); sfx.pop(); await wait(330 - i * 35); }
  const R = createRubberDuck(T), g = R.group; polish(T, g); const swell = { t: 0, dur: 1, fn: null, done: null }; g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.position.set(pond.x, -4, pond.z); g.rotation.y = Math.PI; engine.scene.add(g);
  sfx.splash(true); sfx.whoosh(); engine.fx.emit('drop', pond.x, .3, pond.z, { n: 50, at: 1.6, spread: 4, v: [0, 6, 0], g: 9, life: 1.6, size: .34, colour: '#d6f0fb' }); chorus(1200, 90);
  const move = (dur, fn) => new Promise(res => { swell.t = 0; swell.dur = dur; swell.fn = fn; swell.done = res; }); let clock = 0;
  rubber = dt => { clock += dt; R.update(dt, 0, clock); if (!swell.fn) return; swell.t = Math.min(1, swell.t + dt / swell.dur); swell.fn(swell.t); if (swell.t >= 1) { const d = swell.done; swell.fn = null; d(); } };
  await move(1.5, k => { const e = 1 - Math.pow(1 - k, 3); g.position.y = -3.6 + e * 3.35 + Math.sin(k * Math.PI) * .9; g.rotation.y = Math.PI + (1 - e) * 5; g.scale.setScalar(.75 + e * .25); });
  R.honk(); sfx.squeak(); sfx.splash(); flock.cheer(); s.act('hop', .8); await wait(900); R.honk(); sfx.squeak(); s.act('laugh', 1); await wait(900);
  // One great leap over to where the car stood.
  shot((car.x + s.pos.x) / 2 - .2, car.z - .6, { dist: 13, up: 7.5 });
  const y0 = g.position.y, h0 = g.rotation.y, h1 = h0 + Math.atan2(Math.sin(car.heading - h0), Math.cos(car.heading - h0)) + Math.PI * 2; sfx.jump(); sfx.whoosh(); engine.fx.emit('drop', pond.x, .3, pond.z, { n: 30, at: 1.4, spread: 3, v: [0, 4.5, 0], g: 9, life: 1.3, size: .3, colour: '#d6f0fb' });
  await move(1.3, k => { const e = smooth(k); g.position.set(lerp(pond.x, car.x, e), lerp(y0, 0, e) + Math.sin(k * Math.PI) * 4.2, lerp(pond.z, car.z, e)); g.rotation.y = lerp(h0, h1, e); });
  rubber = null; poof(car.x, car.z, 22, .5); sfx.land(); await unlock('badeand', { quiet: true }); vehicle.setVisible(true); engine.scene.remove(g); vehicle.squash(.4); vehicle.honk(); sfx.squeak(); resign(); flock.cheer(); chorus(900);
  ui.confetti(); s.face(car.x, car.z); s.act('dance', 1.8); await wait(1700);
  await ui.banner({ icon: '🛁', title: 'BADEAND!', text: RIDE_TEXT.badeand, speak: RIDE_TEXT.badeand });
  curtain(); ui.hint('Gå til badeanda og kjør en tur! 🛁', 5000);
}
let rubber = null, flockV = 0; const lastLead = new T.Vector3();
function flockFrame(dt, time) {
  rubber?.(dt); if (flock.mode === 'off') return;
  const road = !!engine.info?.curve, at = road ? vehicle.position : engine.sofia.pos, v = dt > 0 ? Math.min(30, at.distanceTo(lastLead) / dt) : 0; lastLead.copy(at); flockV += (v - flockV) * Math.min(1, dt * 6);
  flock.update(dt, time, { x: at.x, z: at.z, h: road ? vehicle.heading : engine.sofia.heading, v: flockV, lift: road ? vehicle.air : 0, key: engine.info });
}
// Come home with the flock, or to the lake with the car it became: the surprise begins as soon as she is out of the car and nothing else is going on.
function surprises() {
  if (busy || paused || inside || doorBusy || sleeping || mg.active || !engine.input || !engine.info?.car || engine.info.curve) return;
  if (place.id === 'hjem' && SAVE.flock) flockHome();
  else if (place.id === 'lianvannet' && vehicle.model === 'andebil' && !has('badeand')) rubberDuck();
}
// Going in and out of a building: the door swings (or slides) open first, then the room. Every place has an inside (interiors.js);
// at night only home is open.
let doorBusy = false;
// Where a door is: the middle of a door on its hinge, the sliding doors, the garage door, or the spot a thing names (enter).
const doorV = new T.Vector3();
function doorPoint(t) {
  if (t?.enter) return t.enter;
  const o = t?.door || t?.slide || t?.pokes?.[0]?.[0]; if (!o) return null;
  if (t.door) o.localToWorld(doorV.set(.55, 0, 0)); else o.getWorldPosition(doorV); return { x: doorV.x, z: doorV.z };
}
// Coming through a door: the door nearest her opens, and she walks out of the doorway to where she stands.
function throughDoor() {
  const s = engine.sofia; let best = null, bd = 3.5;
  for (const t of engine.things) { if (!(t.door || t.slide || t.pokes)) continue; const d = Math.hypot(t.x - s.pos.x, t.z - s.pos.z); if (d < bd) { bd = d; best = t; } }
  const dp = doorPoint(best); if (!dp) return;
  if (best.door) engine.poke(best.door, 'open'); if (best.slide) engine.poke(best.slide, 'slideOpen'); for (const [o, k, opt] of best.pokes || []) engine.poke(o, k, best.gate ? { dur: 3.6, up: .001, down: .36 } : opt); // the garage door is up already, and comes down behind her
  const to = { x: s.pos.x, z: s.pos.z }, dx = to.x - dp.x, dz = to.z - dp.z, d = Math.hypot(dx, dz) || 1, back = Math.min(d, best.gate ? 2.6 : 1.1), box = best.gate?.box; s.heading = Math.atan2(-dx, -dz);
  if (box) { engine.party.reset(s.pos, s.heading + Math.PI); box.open = true; setTimeout(() => { box.open = false; }, 6000); } // out of the garage, under the door; the friends wait outside
  s.pos.set(to.x - dx / d * back, 0, to.z - dz / d * back); if (!box) engine.party.reset(s.pos, s.heading + Math.PI);
  engine.walkTo(to.x, to.z, () => { if (box) box.open = false; }, .1, { direct: true });
}
// In or out by the garage door: it takes a good second to roll up. She goes up to it, and when it is high enough in under it. (It waits for the door and
// for her, however slowly the game runs, but never for long.)
async function underGate(t) {
  const s = engine.sofia, { x, z } = t.gate.front, door = t.pokes[0][0].userData, till = async (ok, ms) => { const t0 = performance.now(); while (!ok() && performance.now() - t0 < ms) await new Promise(requestAnimationFrame); };
  sfx.roll(); engine.dolly(1, .62, 1500, 1, t.gate.box ? .5 : 1); engine.walkTo(x + clamp(s.pos.x - x, -.8, .8), z, null, .2, { direct: true });
  await till(() => door.up > .8, 2600); if (t.gate.box) t.gate.box.open = true; engine.walkTo(t.enter.x, t.enter.z, null, .2, { direct: true });
  await till(() => Math.hypot(s.pos.x - t.enter.x, s.pos.z - t.enter.z) < (t.gate.box ? 1.5 : .6), 1400);
}
// Through the door: the camera follows her in, the picture closes round her, and opens on the other side with the camera close to her, drawing back
// to show the new room (or the town) as she walks out of the doorway.
async function intoRoom(enter, hinge = false, gate = null) {
  if (gate) await underGate(gate); else { engine.dolly(1, .5, 900); await wait(420); }
  await ui.fade(() => { enter(); const low = gate && !gate.gate.box ? .5 : 1; engine.dolly(.5, .5, 1, low); throughDoor(); if (hinge) sfx.shut(); }, () => engine.dolly(.5, 1, gate ? 1900 : 1100, gate && !gate.gate.box ? .5 : 1, 1));
}
GAME.goIn = async def => {
  if (busy || doorBusy) return;
  if (isNight() && def.outer !== 'hjem') return closedNow();
  doorBusy = true; engine.setInput(false);
  const lu = engine.lastUsed, gate = lu?.gate ? lu : null; if (!gate) (lu?.slide ? sfx.slide : sfx.door)(); // sliding glass, or a door on its hinge (the garage door: underGate)
  const dp = doorPoint(lu); if (dp && !gate) engine.walkTo(dp.x, dp.z, null, .2, { direct: true }); // into the doorway as the door opens
  // Going in to Ludvig: he comes in with her (and so he is with her afterwards, to come home with her).
  if (def.outer === 'ludvig' && !SAVE.party.includes('ludvig') && !isNight()) {
    const L = engine.npcs.find(n => n.id === 'ludvig');
    if (L) { meet('ludvig'); joinParty('ludvig'); heartUp('ludvig', 'tur'); ui.talk(friendActor('ludvig'), { name: 'LUDVIG', text: 'Kom inn! Jeg blir med deg!', pitch: 1.15, ms: 2200 }); }
  }
  await intoRoom(() => enterPlace(def), !lu?.slide && !gate, gate);
  doorBusy = false; engine.setInput(true);
  if (!SAVE['in_' + def.id] && def.hello) { SAVE['in_' + def.id] = true; persist(); ui.hint(def.hello, 4500); }
};
GAME.goInside = () => GAME.goIn(HOUSE);
GAME.goOutside = async () => {
  if (busy || doorBusy) return;
  const gate = engine.lastUsed?.gate && engine.things.includes(engine.lastUsed) ? engine.lastUsed : null; doorBusy = true; if (!gate) sfx.door(); engine.setInput(false);
  const dp = doorPoint(engine.lastUsed); if (dp && !gate) engine.walkTo(dp.x, dp.z, null, .2, { direct: true });
  const from = engine.level; await intoRoom(() => enterPlace(place, from?.exitAt || 'exit'), !gate, gate);
  doorBusy = false; engine.setInput(true);
};

// Walk somewhere as part of an action (to the sink, the bed, the table). If she gets stuck on the way, she is put there after a few
// seconds, so the action never waits for ever with the input off.
function walkThere(x, z, stop = .3) {
  return new Promise(res => {
    let done = false; const fin = () => { if (!done) { done = true; res(); } };
    engine.walkTo(x, z, fin, stop);
    setTimeout(() => { if (!done) { engine.stop(); engine.sofia.pos.set(x, engine.sofia.pos.y, z); fin(); } }, 6000);
  });
}

// ---------- painting, at the easel (paint.js) ----------
GAME.paint = async () => {
  if (busy || mg.active) return;
  busy = true; engine.setInput(false); ui.setActions([]); ui.closeTalk();
  engine.setDrawing(false); // the paper covers the screen: the world is not drawn under it, so the brush runs smoothly
  const url = await painter.open();
  engine.setDrawing(true); busy = false; engine.setInput(true); engine.refreshNear();
  if (!url) return;
  SAVE.paintings = [url, ...(SAVE.paintings || [])].slice(0, 5); persist(); // the five newest hang at home
  GAME.onPainting?.(url);
  sfx.fanfare(); ui.confetti(30); engine.sofia.act('hop'); ui.talk(engine.sofia, { text: pick(['Se, jeg har malt!', 'Så fint det ble!', 'Det skal henge på veggen!']), ms: 2200 });
  for (const id of SAVE.party) { const a = friendActor(id); setTimeout(() => { a.act('hop'); ui.emote(a, pick(['😍', '👏', '⭐'])); }, 400); }
};

// A picture on the wall at home, tapped: shown big, to keep or take down (the others move up; the easel shows the newest).
GAME.viewPainting = i => {
  const url = SAVE.paintings?.[i]; if (busy) return;
  if (!url) { engine.sofia.act('reach', .5); sfx.tap(); ui.toast('🎨 Mal et bilde ved staffeliet, så henger det her!', 2600); return; } // an empty frame
  sfx.pop();
  ui.panel('BILDET DITT', (body, close) => {
    const img = el('img'); img.src = url; img.style.cssText = 'display:block;width:auto;height:auto;max-width:min(70vw,520px);max-height:46vh;margin:0 auto 16px;border:10px solid #a0683f;border-radius:8px;background:#fff;'; body.appendChild(img);
    const row = el('div', 'row'); row.style.justifyContent = 'center'; body.appendChild(row);
    const keep = el('button', 'btn sky', '✓ BEHOLD'), drop = el('button', 'btn pink', '🗑️ FJERN');
    keep.onclick = () => { sfx.tap(); close(); };
    drop.onclick = () => { sfx.whoosh(); close(); SAVE.paintings = SAVE.paintings.filter((_, k) => k !== i); persist(); GAME.onPainting?.(SAVE.paintings[0]); ui.toast('🖼️ Bildet er tatt ned.', 2000); };
    row.append(keep, drop);
  });
};

// ---------- the phone at home ----------
// Her white mobile on the dresser: the contacts are the friends she has met (a picture and the name to read). She calls one: it rings,
// they answer on the screen and say they are coming, and a moment later they come in through the door and are with her (if three are
// already with her, the one who came first goes home). At night they are all asleep.
const PHONE_HI = { kylling: 'Pip pip! Hei, Sofia!', ludvig: 'Hei, Sofia! Det er Ludvig!', william: 'Hei! Det er William!', vilde: 'Hei, Sofia! Det er Vilde!', gris: 'Nøff! Hallo?', pusen: 'Mjau? Hallo?', anda: 'Kvakk! Hallo!', fido: 'Voff! Hallo?', stjerne: 'Ihihi! Hallo!' };
GAME.phone = () => {
  if (busy || mg.active) return;
  const met = Object.keys(FRIENDS).filter(id => SAVE.friends[id]?.met);
  sfx.tap(); GAME.phoneGlow?.(true);
  ui.panel('📱 RING EN VENN', (body, close) => {
    if (!met.length) { body.appendChild(el('div', 'emptybag', 'Du har ingen å ringe ennå.<br><small>Møt vennene dine først, så kommer de i mobilen.</small>')); return; }
    body.appendChild(el('div', '', '<div style="text-align:center;font-size:20px;font-weight:700;margin-bottom:12px">Hvem vil du ringe?</div>')); if (voiceAllowed()) say('Hvem vil du ringe?');
    const g = el('div', 'grid'); body.appendChild(g);
    for (const id of met) {
      const F = FRIENDS[id], here = SAVE.party.includes(id) || engine.npcs.some(n => n.id === id && engine.level?.id === HOUSE.id);
      const c = el('button', 'card' + (here ? ' locked' : ''), `<span class="e">${F.emoji}</span><span class="t">${F.name}</span><span class="s">${here ? 'Er her' : '📞 RING'}</span>`);
      c.onclick = () => { if (here) { sfx.wrong(); ui.toast(`${F.emoji} ${F.name} er her allerede!`); return; } sfx.tap(); close(); callFriend(id); };
      g.appendChild(c);
    }
  }, () => GAME.phoneGlow?.(false));
};
const voiceAllowed = () => SAVE.settings.voice !== false && SAVE.settings.readAloud !== false;
async function callFriend(id) {
  const F = FRIENDS[id], s = engine.sofia;
  busy = true; engine.setInput(false); engine.stop(); ui.setActions([]); GAME.phoneGlow?.(true);
  s.act('reach', .6);
  const call = el('div', 'phonecall', `<div class="scr"><div class="who">${F.emoji}</div><div class="name">${F.name}</div><div class="st">RINGER …</div></div>`);
  document.body.appendChild(call); requestAnimationFrame(() => call.classList.add('on'));
  // What is said on the phone is shown on the screen and read aloud (she cannot read it yet), in a voice a little like the friend's;
  // a pet makes its own sound first. With the voice off, the friend babbles instead.
  const st = call.querySelector('.st'), talking = voiceAllowed(), vp = Math.min(1.8, Math.max(.7, F.pitch));
  const line = (text, ms) => {
    st.textContent = text;
    if (VOICE[id]) sfx.animal(VOICE[id]); else if (!talking) babble(text, F.pitch);
    if (talking) say(text, { pitch: vp, rate: .95, queue: true });
    return wait(Math.max(ms, talking ? 700 + text.length * 70 : 0));
  };
  if (talking) say(`Ringer ${F.name}.`, { rate: .95 });
  for (let i = 0; i < 2; i++) { sfx.ring(); await wait(1300); }
  if (isNight()) await line(`Zzz … ${F.name} sover. Ring i morgen!`, 2400);
  else { sfx.pop(); await line(PHONE_HI[id] || 'Hallo?', 1700); await line(pick(['Jeg kommer!', 'Jeg kommer nå!', 'Ja! Jeg kommer!']), 1500); }
  call.classList.remove('on'); setTimeout(() => call.remove(), 400); GAME.phoneGlow?.(false);
  if (!isNight()) {
    await wait(900);
    // In through the door (the room's door out, or the house's door when she is outside), and over to her.
    const d = engine.things.find(t => t.id === 'out' || t.id === 'door'); if (d?.door) engine.poke(d.door, 'open'); sfx.door();
    joinParty(id); heartUp(id, 'tur');
    const a = friendActor(id); if (d) { a.pos.set(d.x + (inside ? -.2 : 0), 0, d.z); a.face(s.pos.x, s.pos.z); }
    ui.emote(a, '👋', 1500);
    setTimeout(() => ui.talk(a, { name: F.name, text: pick(['Hei, Sofia!', 'Her er jeg!', 'Hei! Jeg kom!']), pitch: F.pitch, sound: !VOICE[id], ms: 1800 }), 900);
  }
  busy = false; engine.setInput(true); engine.refreshNear();
}

// ---------- the piano (Vilde's room) ----------
// A real little piano on the screen: eight white keys from C to C and five black ones, a coloured dot on each white key, and a piano's
// sound; a finger slid over the keys plays each one. 🎵 SANG lights up the next key of a song (Bæ, bæ, lille lam), so she can play it
// herself; at the end there is applause. Sofia sits on the stool at the piano and her hands move as she plays.
const PIANO_WHITE = [['C', 261.63, '#e5373a'], ['D', 293.66, '#ff8a2c'], ['E', 329.63, '#ffd23a'], ['F', 349.23, '#5ccf66'], ['G', 392, '#41a7f4'], ['A', 440, '#3b4fd6'], ['H', 493.88, '#b06ad9'], ['C', 523.25, '#e5373a']];
const PIANO_BLACK = [[0, 277.18], [1, 311.13], [3, 369.99], [4, 415.3], [5, 466.16]]; // after which white key
const BAA = [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0, 4, 4, 3, 3, 2, 2, 1, 4, 4, 3, 3, 2, 2, 1, 0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0];
GAME.piano = seat => {
  if (busy || mg.active) return;
  busy = true; engine.setInput(false); engine.stop(); ui.setActions([]); ui.closeTalk();
  const s = engine.sofia; if (seat) { s.pos.set(seat.x, 0, seat.z); s.heading = seat.heading; s.sit(.5); }
  engine.setFrame(.62, 4.2); // the camera looks a little nearer, so she shows above the keyboard
  const wrap = el('div', 'pianowrap'), top = el('div', 'pianotop'), keys = el('div', 'pianokeys'); wrap.append(top, keys); document.body.appendChild(wrap);
  top.appendChild(el('div', 'pianotitle', '🎹 PIANO'));
  const songBtn = el('button', 'btn sun', '🎵 SANG'), close = el('button', 'x', '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6 18 18M18 6 6 18"/></svg>'); top.append(songBtn); wrap.appendChild(close);
  let song = -1, lastKey = null;
  const whites = PIANO_WHITE.map(([name, f, c], i) => { const k = el('div', 'pkey white', `<span class="dot" style="background:${c}"></span><span class="nm">${name}</span>`); k.dataset.i = i; k.dataset.f = f; keys.appendChild(k); return k; });
  for (const [after, f] of PIANO_BLACK) { const k = el('div', 'pkey black'); k.dataset.f = f; k.style.left = `calc(${(after + 1) * 100 / 8}% - 3.6%)`; keys.appendChild(k); }
  const glow = () => { whites.forEach(k => k.classList.remove('next')); if (song >= 0 && song < BAA.length) whites[BAA[song]].classList.add('next'); };
  function strike(k) {
    if (!k || k === lastKey) return; lastKey = k;
    sfx.piano(+k.dataset.f); k.classList.add('down'); setTimeout(() => k.classList.remove('down'), 180);
    const hand = +(k.dataset.i ?? 4) < 4 ? 0 : 1; s.hands[hand] = 1.3; setTimeout(() => { if (s.hands) s.hands[hand] = .95; }, 150); // that hand strikes
    if (Math.random() < .3) ui.emote(s, pick(['🎵', '🎶']), 700);
    if (song >= 0 && k.dataset.i !== undefined && +k.dataset.i === BAA[song] % 8) {
      song++; glow();
      if (song >= BAA.length) { song = -1; songBtn.textContent = '🎵 SANG'; sfx.fanfare(); ui.confetti(30); ui.toast('👏 Bæ, bæ, lille lam! Så fint du spilte!', 3000); for (const id of SAVE.party) friendActor(id).act('hop'); }
    }
  }
  const at = e => { const el2 = document.elementFromPoint(e.clientX, e.clientY); return el2?.closest?.('.pkey'); };
  keys.addEventListener('pointerdown', e => { e.preventDefault(); keys.releasePointerCapture?.(e.pointerId); lastKey = null; strike(at(e)); });
  keys.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') strike(at(e)); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) keys.addEventListener(ev, () => { lastKey = null; });
  songBtn.onclick = () => { sfx.tap(); if (song >= 0) { song = -1; songBtn.textContent = '🎵 SANG'; } else { song = 0; songBtn.textContent = '⏹ STOPP SANGEN'; } glow(); };
  close.onclick = () => {
    sfx.tap(); wrap.remove(); engine.setFrame(1, 0); s.stand(); s.hands = null;
    if (seat) s.pos.set(seat.x, 0, seat.z + .9);
    busy = false; engine.setInput(true); engine.refreshNear();
  };
  s.hands = [.95, .95]; // her hands on the keys while she sits there
  GAME.closePiano = () => close.onclick();
};

// ---------- the garage: everything from the car game ----------
// In the garage (interiors.js) every ride stands as a model and every paint as a tin: tap one to choose it, or to buy it with stars.
// The menu (GAME.garage, at the workbench) has the same and the rest: the trail, the bubbles, the universe, the horn and the hover car.
UNLOCKS.col_SVART = { kind: 'colour', name: 'SVART', hex: '#14171c', emoji: '🎨', how: '', price: 0 }; SAVE.unlocked.col_SVART = true;
const ROOMS = [HOUSE, GARAGE_INSIDE, ...PLACES.map(p => p.inside)];
const CHOSEN_TEXT = id => id === 'car' ? 'Vanlig bil igjen!' : (RIDE_TEXT[id] || '').replace('Nå kan bilen bli', 'Nå er bilen').replace('Nå kan du kjøre', 'Nå kjører du').replace('Nå kan du fly', 'Nå flyr du').replace('Nå kan du ri', 'Nå rir du');
// Buying with stars: what it costs, and JA or NEI. Things that cannot be bought say how to get them.
async function buy(id, who) {
  const u = UNLOCKS[id];
  if (!u.price) { sfx.wrong(); ui.talk(who, { text: '🔒 ' + u.how, ms: 2600 }); return false; }
  if (SAVE.stars < u.price) { sfx.wrong(); ui.talk(who, { text: `${u.name}: ${u.price} ⭐. Du har ${SAVE.stars} ⭐.`, ms: 2800 }); return false; }
  const r = await ui.talk(who, { text: `${u.name}: ${u.price} ⭐`, speak: `Vil du kjøpe ${u.name} for ${u.price} stjerner?`, choices: [{ label: '⭐ KJØP', value: 'y' }, { label: 'NEI', value: 'n', cls: 'no' }] });
  if (r !== 'y') return false;
  SAVE.stars -= u.price; persist(); await unlock(id); hud(); return true;
}
GAME.chooseRide = async (id, who = engine.sofia) => {
  if (!has(id)) return buy(id, who);
  if (SAVE.ride === id) { ui.talk(engine.sofia, { text: `Bilen er allerede ${UNLOCKS[id].name}!`, ms: 1800 }); return true; }
  setRide(id); persist(); applyCar(); vehicle.hop(); honk(); sfx.sparkle(); ui.emote(who, '✨', 1200);
  ui.talk(engine.sofia, { text: CHOSEN_TEXT(id), ms: 2400 }); return true;
};
GAME.chooseColour = async (key, who = engine.sofia) => {
  const id = key === 'kiwi' ? 'kiwi' : 'col_' + key, u = UNLOCKS[id];
  if (!has(id)) return buy(id, who);
  if (id === 'kiwi') SAVE.skin = 'kiwi'; else { SAVE.colour = u.hex; SAVE.skin = null; }
  persist(); applyCar(); vehicle.hop(); sfx.splash(); setTimeout(() => sfx.sparkle(), 250); return true;
};
GAME.honk = () => honk();
// A model of a ride for the garage (the dream's models, fitted to a metre); grey when she does not have it yet.
GAME.showModel = (id, locked = false) => {
  let m;
  if (id === 'taxi') { const e = createET5(T); e.paint.color.set('#f3c531'); e.paint.metalness = .25; e.paint.roughness = .35; e.taxi.visible = true; e.taxi.userData.dress?.(null); polish(T, e.car); m = fitted(e.car, () => { }); }
  else m = dreamBuild(id);
  if (m && locked) { const grey = new T.MeshStandardMaterial({ color: '#8a9097', roughness: .85 }); m.group.traverse(o => { if (o.isMesh) o.material = grey; else if (o.isSprite) o.material.opacity = 0; }); }
  if (m) { const w = weld(T, m.group, { mix: k => locked || !k.envMap && id !== 'car' }), tick = m.tick; m.tick = locked ? null : (dt, time) => { tick(dt, time); w.step(); }; } // few meshes, for there are fifteen of them in the room; a grey one stands still
  return m;
};
// What one sees of it from the drive (garage-view.js): her ride in its paint, the rides' own colours, which of them she has, and the paints on the shelf.
GAME.garageLook = () => { const ride = has(SAVE.ride) ? SAVE.ride : 'car', kiwi = SAVE.skin === 'kiwi' && has('kiwi'); return { ride, colour: kiwi ? '#5fae36' : SAVE.colour === 'rainbow' ? '#e5373a' : SAVE.colour, paint: id => RIDE_PAINT[id], mine: has, tins: [...CAR_COLOURS.map(([, hex]) => hex === 'rainbow' ? '#b98cf0' : hex), '#5fae36'] }; };
GAME.garage = () => {
  let tab = 'ride';
  ui.panel('GARASJEN', (body) => {
    const render = () => {
      body.innerHTML = '';
      const tabs = el('div', 'tabs'); body.appendChild(tabs);
      for (const [k, t] of [['ride', '🚗 KJØR SOM'], ['colour', '🎨 FARGE'], ['behind', '🌈 BAK BILEN'], ['extra', '📯 EKSTRA']]) { const b = el('button', tab === k ? 'on' : '', t); b.onclick = () => { sfx.tap(); tab = k; render(); }; tabs.appendChild(b); }
      body.appendChild(el('div', '', `<div style="text-align:center;font-weight:900;font-size:20px;margin-bottom:10px">Du har ${SAVE.stars} ⭐</div>`));
      const g = el('div', 'grid'); body.appendChild(g);
      const card = (id, sel, apply) => {
        const u = UNLOCKS[id] || { name: 'INGEN', emoji: '✖️', price: 0, how: '' }, ok = id === 'none' || has(id);
        const c = el('button', 'card' + (ok ? '' : ' locked') + (sel ? ' here' : ''));
        const icon = u.kind === 'colour' ? `<span class="swatch" style="background:${u.hex === 'rainbow' ? 'conic-gradient(red,orange,yellow,lime,cyan,blue,violet,red)' : u.hex}"></span>` : `<span class="e">${u.emoji}</span>`;
        c.innerHTML = `${icon}<span class="t">${u.name}</span><span class="s">${ok ? (sel ? 'Valgt ✔️' : 'Trykk for å velge') : u.price ? `🔒 ${u.how} · eller ${u.price} ⭐` : '🔒 ' + u.how}</span>`;
        c.onclick = async () => {
          if (!ok) {
            if (u.price && SAVE.stars >= u.price) { SAVE.stars -= u.price; persist(); ui.closePanel(); await unlock(id); GAME.garage(); return; }
            sfx.wrong(); ui.toast(u.price ? `Du trenger ${u.price} ⭐` : u.how); return;
          }
          sfx.pop(); apply(); persist(); applyCar(); vehicle.hop(); render();
        };
        g.appendChild(c);
      };
      if (tab === 'ride') { card('car', SAVE.ride === 'car', () => setRide('car')); for (const [id, u] of Object.entries(UNLOCKS)) if (u.kind === 'ride' && id !== 'car') card(id, SAVE.ride === id, () => setRide(id)); }
      if (tab === 'colour') {
        card('kiwi', SAVE.skin === 'kiwi', () => { SAVE.skin = SAVE.skin === 'kiwi' ? null : 'kiwi'; });
        for (const [name, hex] of CAR_COLOURS) card('col_' + name, SAVE.colour === hex && SAVE.skin !== 'kiwi', () => { SAVE.colour = hex; SAVE.skin = null; });
      }
      if (tab === 'behind') { for (const id of ['none', ...Object.keys(UNLOCKS).filter(k => UNLOCKS[k].kind === 'behind')]) card(id, SAVE.behind === id, () => SAVE.behind = id); }
      if (tab === 'extra') { card('horn', has('horn'), () => honk()); card('hover', SAVE.hover && has('hover'), () => SAVE.hover = !SAVE.hover); }
    };
    render();
  });
};

// ---------- meals: at the table at home (meal.js); PEG is its own meal, from the backpack ----------
const meals = createMeals({ engine, ui, walkThere, friendActor, heartUp, setBusy: on => { busy = on; } });
GAME.meal = () => { if (!busy) meals.meal(); };
GAME.peg = () => { if (!busy) meals.peg(); };

// ---------- teeth ----------
let toothGame = null;
const TEETH_TEXT = { paste: ['Tannkrem først', 'Trykk på tuben'], brush: ['Puss alle tennene', 'Dra børsten fram og tilbake, oppe og nede'], rinse: ['Skyll munnen', 'Trykk på koppen med vann'], done: ['Så rene tenner!', 'Du pusset kjempebra'] };
GAME.brush = async () => {
  if (busy) return;
  busy = true; engine.setInput(false); ui.setActions([]);
  const info = engine.info;
  await walkThere(info.sinkPos.x, info.sinkPos.z + .6);
  engine.sofia.face(info.sinkPos.x, info.sinkPos.z - 2);
  // Brushing twice a day should not take long: each tooth cleans about four times faster than in the car game, the brush reaches the
  // teeth beside it too, and the big smile at the end is short. All the teeth still have to be brushed, the back ones too, but the longer she
  // is at it, the more the foam helps (teeth.js, help), so she is never stuck on a last bit that she cannot find.
  if (!toothGame) toothGame = createToothGame({ canvas: $('teeth'), skin: '#f4cba9', hair: '#6b4226', say: t => say(t), sound: (n, i) => { if (!(n === 'scrub' ? sfx.scrub() : n === 'rinse' ? sfx.gargle() : n === 'ding' ? sfx.ding(i || 0) : n === 'pop' ? (sfx.pop(), true) : n === 'done' ? (sfx.fanfare(), true) : false)) music.effect?.(n === 'ding' ? 'ding' + (i || 0) : n === 'done' ? 'fanfare' : n); },
    rate: .55, cap: 1.25, reach: .32, doneAfter: 1.5, enough: .12, help: { from: 8, full: 30 }, insets: () => ({ bottom: innerHeight < 560 ? $('teethTip').offsetHeight + 8 : 0 }), // (on a phone the text would hide the lower teeth)
    onStep: step => { const [a, b] = TEETH_TEXT[step] || ['Tannpuss', '']; $('teethTitle').textContent = a; $('teethText').textContent = b; }, onDone: () => setTimeout(brushed, 250) });
  $('teethWrap').classList.remove('hidden'); $('hud').classList.add('hidden'); brushingNow = true;
  toothGame.start();
  $('teethBack').onclick = () => stopBrushing();
};
function stopBrushing() { brushingNow = false; toothGame?.stop(); $('teethWrap').classList.add('hidden'); $('hud').classList.remove('hidden'); hush(); engine.setInput(true); busy = false; engine.refreshNear(); }
async function brushed() {
  stopBrushing();
  SAVE.totalBrush++;
  const wasGerm = SAVE.germ; SAVE.germ = false; updateGerm();
  let counted = null;
  if (!SAVE.brushedMorning && SAVE.t < EVENING_BRUSH) { SAVE.brushedMorning = true; counted = 'morgen'; }
  else if (!SAVE.brushedEvening && SAVE.t >= EVENING_BRUSH) { SAVE.brushedEvening = true; counted = 'kveld'; }
  if (counted) { SAVE.streak++; SAVE.best = Math.max(SAVE.best, SAVE.streak); }
  persist(); hud();
  if (wasGerm) { ui.emote(engine.sofia, '🦠💨', 1800); ui.toast('🦠 Hade, bakterie!'); }
  if (!counted) { ui.toast('🪥 Ekstra rene tenner!'); return; }
  sfx.sparkle(); ui.confetti(40);
  const prize = STREAK_PRIZES.find(([n]) => n === SAVE.streak);
  if (prize) { await ui.banner({ icon: '👑', title: `${SAVE.streak} PÅ RAD!`, text: `Du har pusset tennene ${SAVE.streak} ganger på rad. Her er premien!`, speak: `Wow! ${SAVE.streak} tannpuss på rad! Her er premien din.` }); await unlock(prize[1]); }
  else if (SAVE.streak > 30 && SAVE.streak % 10 === 0) { addStars(10); await ui.banner({ icon: '👑', title: `${SAVE.streak} PÅ RAD!`, text: '+10 ⭐ for flinke tenner!' }); }
  else { const left = 10 - (SAVE.streak % 10); ui.toast(`🪥 ${SAVE.streak} på rad! ${left === 10 ? '' : `${left} til neste premie.`}`, 3200); say(counted === 'morgen' ? 'Så rene tenner! Nå er du klar for dagen.' : 'Så rene tenner! Nå kan du legge deg.'); }
}
// Forgetting: the streak is lost, clearly — the counter breaks, a sad little tune plays, and a germ follows her about until she brushes.
async function loseStreak(why) {
  const had = SAVE.streak; SAVE.streak = 0; SAVE.germ = true; SAVE.lostAt = SAVE.day; persist();
  updateGerm(); hud();
  $('streakPill').classList.add('lost'); sfx.lost();
  await ui.banner({ icon: '🦠', title: had ? `STREAKEN ER BORTE` : 'GLEMT TANNPUSS', text: `${why} ${had ? `Du hadde ${had} på rad. ` : ''}Nå følger en bakterie etter deg til du pusser tennene.`, ok: 'OK 😬', sound: null, speak: why + ' Nå følger en bakterie etter deg til du pusser tennene.' });
}
let germ = null;
function updateGerm(place = false) {
  if (SAVE.germ && !germ) { germ = createGerm(T); engine.scene.add(germ.group); }
  if (!SAVE.germ && germ) { const g = germ; germ = null; let k = 0; const fly = () => { k += .03; g.group.position.y += .12; g.group.scale.setScalar(Math.max(0, 1 - k)); if (k < 1) requestAnimationFrame(fly); else engine.scene.remove(g.group); }; fly(); }
  if (germ && place) germ.group.position.set(engine.sofia.pos.x + .8, 1.8, engine.sofia.pos.z);
}

// ---------- bed, sleep and the next day ----------
GAME.bed = async () => {
  if (busy) return;
  const info = engine.info, s = engine.sofia;
  if (!isEvening()) {
    busy = true; engine.setInput(false); ui.setActions([]);
    await walkThere(info.bedPos.x, info.bedPos.z + 2.4);
    s.pos.set(info.bedPos.x, 0, info.bedPos.z + .6); s.heading = 0;
    s.pos.y = .78;
    for (let i = 0; i < 6; i++) { s.act('hop', .5); sfx.boing(); await wait(500); }
    s.pos.set(info.bedPos.x, 0, info.bedPos.z + 2.4);
    ui.talk(s, { text: 'Det var gøy! Men jeg er ikke trøtt ennå.', ms: 2600 });
    engine.setInput(true); busy = false; engine.refreshNear(); return;
  }
  sleep();
};
// The dream (Sofiatur's dream.js, itself from the bedtime in her space game): when she has fallen asleep, Z's rise from the pillow and a
// bubble of night sky swells over her, with her car, a rainbow, the friends she has met and the rides she has unlocked floating in it,
// three at a time, and a comet now and then. Tap one in the dream and its name is said; tap the comet for a sparkle.
const DREAM_PAINT = { andebil: '#ffd63f', badeand: '#ffd21f', sleigh: '#c62828', pram: '#ff8ac0', tractor: '#d33a2c', pig: PIG_SKIN, gris: PIG_SKIN, cat: CAT_TABBY, pusen: CAT_TABBY, dog: '#b9824a', fido: '#b9824a', duck: '#8a7a68', rocket: '#d94a4a', unicorn: '#f4efff', stjerne: '#f4efff', firetruck: '#c62828', balloon: '#e5528f', trex: '#4caf50', spider: SPIDER_BLACK };
const DREAM_RIDES = { andebil: createDucklingCar, badeand: createRubberDuck, sleigh: createSleigh, pram: createPram, tractor: createTractor, cat: T => createCat(T, { locks: .45 }), pusen: T => createCat(T, { locks: .45 }), dog: createDog, fido: createDog, duck: createRideDuck, rocket: createRocket, unicorn: createUnicorn, stjerne: createUnicorn, firetruck: createFireTruck, balloon: createBalloon, trex: createTRex, pig: createPig, gris: createPig, spider: T => createSpider(T) };
// A model fitted to a metre, standing on y = 0, turning in its holder (as inside.js does it in Sofiatur).
function fitted(group, tick) {
  const spin = new T.Group(); spin.add(group); group.updateWorldMatrix(true, true);
  const b = new T.Box3(); group.traverseVisible(o => { if (o.isMesh) b.expandByObject(o, false); });
  const size = b.getSize(new T.Vector3()), c = b.getCenter(new T.Vector3());
  group.position.set(-c.x, -b.min.y, -c.z); spin.scale.setScalar(1 / Math.max(size.x, size.y, size.z, .01));
  const holder = new T.Group(); holder.add(spin); return { group: holder, spin, tick };
}
function dreamBuild(id) {
  if (DREAM_RIDES[id]) { const col = new T.Color(DREAM_PAINT[id] || '#d93a3a'), m = DREAM_RIDES[id](T); m.update(0, 0, 0, col); if (id in BLANKETS) saddleUp(T, m.group, id); polish(T, m.group); return fitted(m.group, (dt, time) => m.update(dt, 0, time, col)); }
  const person = { ludvig: createBoyModel, william: createWilliamModel, vilde: createVildeModel, kylling: createDucklingModel, anda: createDuckRunnerModel }[id];
  if (person) { const m = person(T); return fitted(m.group, (dt, time) => m.update(dt, 0, time, 0)); }
  if (id === 'car') { // her own car, in her own colour (KIWI green with the logo, or running through the rainbow)
    const e = createET5(T), kiwi = SAVE.skin === 'kiwi' && has('kiwi'), rainbow = !kiwi && SAVE.colour === 'rainbow';
    e.paint.metalness = .25; e.paint.roughness = .35; e.paint.color.set(kiwi ? '#5fae36' : rainbow ? '#e5373a' : SAVE.colour === '#14171c' ? '#e5373a' : SAVE.colour);
    if (kiwi) for (const m of e.skins.kiwi) m.visible = true;
    polish(T, e.car); return fitted(e.car, rainbow ? (dt, time) => e.paint.color.setHSL((time * .3) % 1, .9, .45) : () => { });
  }
  if (id === 'arc') { // a rainbow with a cloud at each end
    const g = new T.Group();
    ['#e5373a', '#ff9a2e', '#ffd23a', '#5ccf66', '#41a7f4', '#8b6cf0'].forEach((c, i) => { const r = new T.Mesh(new T.TorusGeometry(.5 - i * .055, .03, 8, 28, Math.PI), new T.MeshBasicMaterial({ color: c })); r.scale.z = 1.6; g.add(r); });
    for (const sx of [-1, 1]) for (const [x, y, r] of [[0, .02, .1], [.09, 0, .075], [-.09, 0, .075]]) { const b = new T.Mesh(new T.SphereGeometry(r, 12, 8), new T.MeshStandardMaterial({ color: '#ffffff', roughness: .9 })); b.position.set(sx * .39 + x, y, 0); g.add(b); }
    return fitted(g, () => { });
  }
  return null;
}
function dreamList() {
  const friends = ['kylling', 'ludvig', 'william', 'vilde', 'gris', 'pusen', 'anda', 'fido', 'stjerne'].filter(id => SAVE.friends[id]?.met);
  const rides = ['cat', 'dog', 'duck', 'pig', 'tractor', 'pram', 'rocket', 'unicorn', 'firetruck', 'balloon', 'trex', 'spider', 'sleigh', 'andebil', 'badeand'].filter(has);
  return ['car', 'arc', ...friends, ...rides];
}
const DREAM_NAME = { car: 'BILEN', arc: 'REGNBUEN' };
let dream = null, dreamT = 0;
const dreamHead = new T.Vector3(), dreamAt = new T.Vector3(), dreamSide = new T.Vector3(.8, 0, .45).normalize(), dreamRay = new T.Raycaster(), dreamNdc = new T.Vector2();
function dreamFrame(dt, time) {
  if (!dream) return;
  if (dreamT > 0) dreamT += dt;
  dream.update(dt, time, { t: dreamT, head: dreamHead, at: dreamAt, size: 1.1, camera: engine.camera, side: dreamSide });
}
$('game').addEventListener('pointerdown', e => {
  if (!dream || dreamT <= 0) return;
  dreamNdc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); dreamRay.setFromCamera(dreamNdc, engine.camera);
  const hit = dreamRay.intersectObjects(dream.targets(), false)[0]; if (!hit) return;
  const r = dream.hit(hit.object, hit.point);
  if (r?.type === 'dream') { sfx.sparkle(); const name = DREAM_NAME[r.id] || FRIENDS[r.id]?.name || UNLOCKS[r.id]?.name || ''; if (name) { ui.toast('✨ ' + name, 1800); say(name.toLowerCase(), { rate: .9 }); } }
  else if (r?.type === 'comet') sfx.star();
});

// Bedtime: the children with her (Ludvig, William, Vilde) wave, say good night and go out by the door, home to their own beds. She fetches
// them again in the morning, or calls. The pets stay over.
async function childrenGoHome() { // -> were there any?
  const ids = SAVE.party.filter(isPerson), kids = ids.map(friendActor), s = engine.sofia; if (!ids.length) return false;
  SAVE.party = SAVE.party.filter(id => !isPerson(id)); persist(true);
  for (const a of kids) { a.free = true; a.speed = 0; a.face(s.pos.x, s.pos.z); a.act('wave', 1.6); }
  s.face(kids[0].pos.x, kids[0].pos.z); s.act('wave', 1.6);
  const names = ids.map(id => FRIENDS[id].name), list = names.length > 1 ? names.slice(0, -1).join(', ') + ' og ' + names.at(-1) : names[0];
  ui.talk(kids[0], { name: names[0], text: 'God natt, Sofia! Vi ses i morgen!', pitch: FRIENDS[ids[0]].pitch, ms: 2400 }); say(`God natt, Sofia! ${list} går hjem og legger seg.`);
  await wait(1700);
  const door = engine.things.find(t => t.id === 'out'); if (door?.door) { engine.poke(door.door, 'open'); sfx.door(); }
  if (door) await Promise.all(kids.map((a, i) => wait(i * 500).then(() => new Promise(res => {
    const way = [...engine.findWay(a.pos.x, a.pos.z, door.x, door.z), { x: door.x, z: door.z }, { x: door.x - .8, z: door.z }], t0 = performance.now(); let last = t0;
    const step = now => {
      const to = way[0], dt = Math.min(.1, (now - last) / 1000); last = now; if (!to || now - t0 > 7000) { a.group.visible = false; res(); return; }
      const dx = to.x - a.pos.x, dz = to.z - a.pos.z, d = Math.hypot(dx, dz); if (d < .1) way.shift(); else { a.pos.x += dx / d * Math.min(d, 2.6 * dt); a.pos.z += dz / d * Math.min(d, 2.6 * dt); a.speed = 2.6; a.face(to.x, to.z, Math.min(1, dt * 10)); }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }))));
  for (const a of kids) { engine.scene.remove(a.group); a.group.visible = true; a.free = false; a.speed = 0; }
  syncParty(); return true;
}
async function sleep() {
  busy = true; sleeping = true; engine.setInput(false); ui.closeTalk(); ui.setActions([]); ui.hideHint();
  if (boombox.on) { boombox.stop(); SAVE.boombox = false; persist(); if (SAVE.settings.music) soundtrack.play(); } // the music stops when she goes to bed
  tune();
  const info = engine.info, s = engine.sofia;
  const gone = childrenGoHome(); if (engine.party.members.some(a => a.free)) await wait(1700);
  await walkThere(info.bedPos.x, info.bedPos.z + 2.4); const went = await gone;
  const forgot = !SAVE.brushedEvening;
  // Into bed: on her back under the duvet, head on the pillow; the duvet is pulled up.
  s.action = null; s.pose = 'lie'; s.heading = Math.PI; s.model.setAsleep?.(true);
  s.pos.set(info.bedPos.x, .86, info.pillowZ + 1.62);
  info.duvet.scale.y = .54; info.duvet.position.y = 1;
  // The pets lie down on the floor where they are, and stay there till morning.
  engine.party.hold(true); SAVE.party.forEach((id, i) => { const a = friendActor(id); a.act('sleep', 999); setTimeout(() => { if (sleeping) ui.emote(a, '💤', 2200); }, 1500 + i * 700); });
  // The lullaby has the room to itself; then the night's own music, and Sofia, fast asleep.
  soundtrack.rest(9.5); if (!sfx.lullaby()) music.effect?.('lullaby'); say('God natt, Sofia. Sov godt!'); setTimeout(() => { if (sleeping) sfx.snore(); }, 10500);
  $('night').classList.add('on');
  // The camera glides in towards the bed.
  const cam = engine.camera, from = cam.position.clone(), fromLook = cam.position.clone().add(cam.getWorldDirection(new T.Vector3()).multiplyScalar(10));
  const to = new T.Vector3(info.bedPos.x + 3.4, 4.6, info.bedPos.z + 6.2), toLook = new T.Vector3(info.bedPos.x + 1.3, 1.9, info.bedPos.z - .9), look = new T.Vector3();
  let k = 0;
  engine.setCamera((c, dt) => { k = Math.min(1, k + dt / 2.6); const e = k * k * (3 - 2 * k); c.position.lerpVectors(from, to, e); look.lerpVectors(fromLook, toLook, e); c.lookAt(look); });
  dreamHead.set(info.bedPos.x, 1.05, info.pillowZ + .12);
  dreamAt.set(info.bedPos.x + 2.5, 3.25, info.pillowZ + .9);
  if (!dream) dream = createDream({ T, scene: engine.scene, build: dreamBuild });
  dream.reset(); dream.setList(dreamList()); dreamT = .001;
  await wait(3000);
  // Up when she wants: the button, or by itself after a minute.
  await new Promise(res => { let done = false; const go = () => { if (!done) { done = true; res(); } }; ui.setActions([{ emoji: '☀️', label: 'STÅ OPP', cls: 'sun', fn: go }]); setTimeout(go, 60000); });
  ui.setActions([]); dream.burst(dreamAt, 24, 2); sfx.sparkle();
  await wait(500);
  await ui.fade(async () => {
    dreamT = 0; dream.reset(); $('night').classList.remove('on');
    for (const id of SAVE.party) friendActor(id).action = null; engine.party.hold(false);
    SAVE.day++; SAVE.t = 0; SAVE.brushedMorning = false; SAVE.brushedEvening = false;
    saidMorning = saidEvening = saidNight = false; persist(true);
    s.pose = null; s.model.setAsleep?.(false); info.duvet.scale.y = .22; info.duvet.position.y = .83;
    s.pos.set(info.bedPos.x, 0, info.bedPos.z + 2.2); s.heading = Math.PI;
    syncParty(); engine.party.reset(s.pos, Math.PI);
    engine.setCamera(null); engine.resetCamera();
    await wait(700);
  });
  sleeping = false; engine.setInput(true); busy = false; engine.refreshNear(); hud(); tune();
  ui.toast(`☀️ God morgen! DAG ${SAVE.day}`, 3200);
  if (forgot) await loseStreak('Du sovnet uten å pusse tennene i går kveld!');
  else say('God morgen, Sofia! Husk å pusse tennene.');
  if (went) { say('Vennene dine er hjemme hos seg selv. Hent dem, eller ring til dem!', { queue: true }); setTimeout(() => ui.hint('📱 Hent vennene dine, eller ring!', 5000), 3600); }
  if (GAME.hasLetter()) setTimeout(() => ui.toast('💌 Det er post i postkassen!', 3500), 2500);
}

// ---------- places opening up ----------
// The boombox comes at 12 stars, and stands at home.
async function checkRewards() {
  if (has('boombox') || SAVE.totalStars < 12 || mg.active) return;
  await unlock('boombox'); if (!inside || place.id !== 'hjem') ui.hint('📻 Boomboxen står hjemme, i rommet ditt!', 5000);
}
GAME.checkRewards = checkRewards;
// The boombox: on, and the funky tune plays until she goes to bed, wherever she goes, and everyone bounces; on again (tapped), and it stops.
// The tune keeps to the grown-ups' music setting (no sound then, but the bounce); the background music rests while it plays.
GAME.boombox = () => {
  if (boombox.on) { boombox.stop(); SAVE.boombox = false; persist(); if (SAVE.settings.music) soundtrack.play(); sfx.tap(); ui.toast('📻 Stille igjen.'); return; }
  boombox.start({ sound: SAVE.settings.music }); soundtrack.stop(); SAVE.boombox = true; persist();
  ui.toast('📻 Musikk til du legger deg! 🎵', 3000); engine.sofia.act('dance', 1.6);
};
function checkPlaces() {
  setTimeout(checkRewards, 1200);
  for (const p of PLACES) {
    const key = 'open_' + p.id;
    if (p.need && !SAVE[key] && SAVE.totalStars >= p.need) { SAVE[key] = true; persist(); setTimeout(() => ui.banner({ icon: p.emoji, title: 'NYTT STED: ' + p.name, text: 'Sett deg i bilen og kjør dit!', speak: 'Et nytt sted! ' + p.name.toLowerCase() }), 600); }
  }
}

// ---------- the HUD ----------
function hud() {
  const L = engine.look.last, h = L ? L.h : 7;
  const icon = isNight() ? '🌙' : h < 9 ? '🌅' : h >= 19 ? '🌇' : '☀️';
  $('clockIcon').textContent = icon; $('clockTime').textContent = isNight() ? 'NATT' : clockText(SAVE.t);
  $('dayFill').style.width = (clamp(SAVE.t) * 100) + '%'; $('clockDay').textContent = 'DAG ' + SAVE.day;
  $('starPill').querySelector('.n').textContent = SAVE.stars;
  const sp = $('streakPill'); sp.querySelector('.n').textContent = SAVE.streak + (SAVE.streak >= 10 ? ' 👑' : '');
  const due = (!SAVE.brushedMorning && SAVE.t < MORNING_DEADLINE) || (!SAVE.brushedEvening && SAVE.t >= EVENING_BRUSH);
  sp.classList.toggle('need', due && !SAVE.germ); sp.classList.toggle('lost', SAVE.germ);
}

// ---------- the bag menu and the grown-ups' settings ----------
$('menuBtn').onclick = () => {
  if (busy || mg.active || sleeping) return;
  sfx.tap(); let tab = 'ting';
  ui.panel('SEKKEN', body => {
    const render = () => {
      body.innerHTML = '';
      const tabs = el('div', 'tabs'); body.appendChild(tabs);
      for (const [k, t] of [['ting', '🎒 TING'], ['venner', '🐥 VENNER'], ['samling', '🏆 SAMLING'], ['steder', '🗺️ STEDER']]) { const b = el('button', tab === k ? 'on' : '', t); b.onclick = () => { sfx.tap(); tab = k; render(); }; tabs.appendChild(b); }
      if (tab === 'ting') bag.render(body);
      const g = el('div', 'grid'); body.appendChild(g);
      if (tab === 'venner') for (const [id, F] of Object.entries(FRIENDS)) { const f = SAVE.friends[id]; g.appendChild(el('div', 'card' + (f.met ? '' : ' locked'), `<span class="e">${f.met ? F.emoji : '❓'}</span><span class="t">${f.met ? F.name : '???'}</span><span class="s">${f.met ? '❤️'.repeat(f.hearts) + '🤍'.repeat(5 - f.hearts) : 'Ikke møtt ennå'}</span>`)); }
      if (tab === 'samling') for (const [id, u] of Object.entries(UNLOCKS)) { if (id === 'col_SVART') continue; g.appendChild(el('div', 'card' + (has(id) ? '' : ' locked'), `<span class="e">${u.kind === 'colour' ? `<span class="swatch" style="display:inline-block;width:48px;height:48px;background:${u.hex === 'rainbow' ? 'conic-gradient(red,orange,yellow,lime,cyan,blue,violet,red)' : u.hex}"></span>` : u.emoji}</span><span class="t">${u.name}</span><span class="s">${has(id) ? '✔️' : '🔒 ' + u.how}</span>`)); }
      if (tab === 'steder') for (const p of PLACES) g.appendChild(el('div', 'card' + (p.open() ? '' : ' locked'), `<span class="e">${p.emoji}</span><span class="t">${p.name}</span><span class="s">${p.open() ? (SAVE.visits[p.id] ? `Besøkt ${SAVE.visits[p.id]} ganger` : 'Ikke besøkt ennå') : p.lockText()}</span>`));
    };
    render();
  });
};
// The grown-ups' settings are not in the bag (where Sofia would find them): they open from a quiet button on the start screen, or in the
// game by holding a finger on the clock for three seconds.
let grownWasPaused = false;
function grownUps() {
  if (!$('grown').classList.contains('hidden')) return;
  grownWasPaused = paused; paused = true; engine.setInput(false);
  $('grown').classList.remove('hidden');
  const b = $('grownBody'); b.innerHTML = '';
  const total = Object.values(SAVE.words).reduce((a, w) => a + w.ok + w.miss, 0), ok = Object.values(SAVE.words).reduce((a, w) => a + w.ok, 0);
  b.appendChild(el('div', 'small', `Dag ${SAVE.day} · ${SAVE.totalStars} stjerner samlet · tannpuss: ${SAVE.streak} på rad (beste ${SAVE.best}, ${SAVE.totalBrush} totalt) · ord: ${ok} av ${total} riktig på første forsøk · leseord: ${SAVE.level.read} bokstaver, skriveord: 3 bokstaver.`));
  const row = (label, input) => { const l = el('label', '', `<span>${label}</span>`); l.appendChild(input); b.appendChild(l); return input; };
  const len = el('select'); for (const m of [5, 10, 15, 20, 30]) len.appendChild(new Option(m + ' min', m)); len.value = SAVE.settings.dayMinutes;
  row('Lengde på en dag (morgen til kveld)', len).onchange = () => { SAVE.settings.dayMinutes = +len.value; persist(); };
  for (const [k, t] of [['music', 'Musikk'], ['sfx', 'Lydeffekter'], ['voice', 'Stemme (iPadens norske stemme)'], ['readAloud', 'Lesehjelp: les spørsmålene og samtalene høyt']]) { const c = el('input'); c.type = 'checkbox'; c.checked = SAVE.settings[k]; row(t, c).onchange = () => { SAVE.settings[k] = c.checked; persist(); if (k === 'music') { boombox.setSound(c.checked); c.checked && !boombox.on ? soundtrack.play() : soundtrack.stop(); }; }; }
  const se = el('select'); for (const [v, t] of [['auto', 'Etter kalenderen'], ['vinter', 'Vinter'], ['sommer', 'Sommer']]) se.appendChild(new Option(t, v)); se.value = SAVE.settings.season || 'auto';
  row('Årstid (snø fra desember til februar)', se).onchange = () => { SAVE.settings.season = se.value; persist(); if (engine.level && engine.level.id !== 'veien' && !$('hud').classList.contains('hidden')) { const p = engine.sofia; enterPlace(engine.level, { x: p.pos.x, z: p.pos.z, heading: p.heading }); } };
  const lv = el('select'); for (const n of [3, 4, 5, 6]) lv.appendChild(new Option(n + ' bokstaver', n)); lv.value = SAVE.level.read;
  row('Lengde på leseord', lv).onchange = () => { SAVE.level.read = +lv.value; persist(); };
  // (The writing games always use three-letter words.)
  const ev = el('button', 'btn sky', '🌇 Hopp til kveld'); ev.style.fontSize = '18px'; ev.onclick = () => { SAVE.t = Math.max(SAVE.t, EVENING_CALL - .01); persist(); hud(); closeGrown(); };
  const rs = el('button', 'btn pink', '🗑️ Start helt på nytt …'); rs.style.fontSize = '18px';
  rs.onclick = () => { const a = 6 + Math.floor(Math.random() * 4), c = 6 + Math.floor(Math.random() * 4); const ans = prompt(`Alt blir slettet. Skriv svaret for å bekrefte: ${a} × ${c} = ?`); if (ans !== null && +ans === a * c) { resetSave(); location.reload(); } };
  const r = el('div', 'row'); r.style.marginTop = '12px'; r.append(ev, rs); b.appendChild(r);
  b.appendChild(el('div', 'small', '<br>Ordspillene er laget slik at gjetting ikke lønner seg: svarene leses aldri opp, feil gir en liten tenkepause, og bare riktig på første eller andre forsøk gir stjerner. Skriving sjekkes først når hele ordet er skrevet. Lesehjelpen (på til hun kan lese) leser oppgaven høyt (ordet eller setningen hun skal lese, beskjedene, og hver bokstav hun skriver), men aldri svaralternativene; 🔊 øverst leser oppgaven igjen. Den leser også det vennene sier i mobilen.'));
}
function closeGrown() { $('grown').classList.add('hidden'); paused = grownWasPaused; engine.setInput(true); }
$('grownClose').onclick = closeGrown;
$('grownStart').onclick = () => { sfx.tap(); grownUps(); };
{
  const c = $('clock'); let hold = null;
  const stop = () => { clearTimeout(hold); hold = null; c.classList.remove('hold'); };
  c.addEventListener('pointerdown', e => { e.preventDefault(); stop(); c.classList.add('hold'); hold = setTimeout(() => { stop(); if (!busy && !mg.active && !sleeping) { sfx.tap(); grownUps(); } }, 3000); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) c.addEventListener(ev, stop);
}

// ---------- each frame ----------
let hudT = 0;
const roomPlay = createPlay({ engine }); // the children playing in a friend's room (play.js)
engine.on('frame', (dt, time) => {
  roomPlay.update(dt, time);
  if (!paused && !sleeping && !brushingNow && !document.hidden) {
    const was = SAVE.t;
    // While she paints, the day goes slowly (a quarter of the pace), so a picture does not use up the afternoon.
    const pace = painter.open_ ? .25 : 1;
    SAVE.t = Math.min(1.15, SAVE.t + dt * pace / (SAVE.settings.dayMinutes * 60));
    if (Math.floor(was * 400) !== Math.floor(SAVE.t * 400)) persist();
    dayEvents(was);
  }
  engine.setDay(SAVE.t);
  if (engine.info?.showcar) vehicle.turn(vehicle.heading + dt * .35);
  vehicle.setNight(engine.look.last?.night || 0);
  if (vehicle.car.visible && !engine.info?.curve) vehicle.update(dt, time);
  flockFrame(dt, time); surprises();
  ambience.step(dt, { here: place.id, ride: vehicle.model, driving: engine.level?.id === 'veien', v: vehicle.speed, air: vehicle.air, winter: isWinter(), night: isNight(), quiet: paused || engine.level?.id !== 'veien' && (inside || mg.active || sleeping || brushingNow) });
  // The boombox's beat for everyone's bounce (the actors, and the car in drive.js).
  GROOVE.on = boombox.on; GROOVE.beat = boombox.beat();
  if (germ) { const s = engine.sofia.pos, a = time * 1.3; germ.group.position.lerp(new T.Vector3(s.x + Math.cos(a) * .9, 1.7 + Math.sin(time * 2) * .2, s.z + Math.sin(a) * .5), Math.min(1, dt * 4)); germ.update(dt, time); if (Math.random() < dt * .08) { sfx.germ(); ui.emote({ pos: germ.group.position, h: .3 }, '😝', 1200); } }
  ui.tick(); moods(dt); dreamFrame(dt, time); interact.update(dt); idle(dt);
  hudT -= dt; if (hudT <= 0) { hudT = .5; hud(); }
});
// Standing still for a while, Sofia does something of her own: waves to a friend near her, waves at us, spins, hops or dances.
let idleT = 0;
function idle(dt) {
  const s = engine.sofia;
  if (paused || busy || mg.active || sleeping || brushingNow || doorBusy || engine.walking || !engine.input || s.busy || s.seat != null || interact.sitting) { idleT = 0; return; }
  if ((idleT += dt) < 9) return;
  idleT = -Math.random() * 6;
  const friend = SAVE.party.map(friendActor).find(a => Math.hypot(a.pos.x - s.pos.x, a.pos.z - s.pos.z) < 4), r = Math.random();
  if (friend && r < .35) { s.face(friend.pos.x, friend.pos.z); s.act('wave', 1.4); setTimeout(() => { friend.waveT = 1.2; }, 500); }
  else if (r < .5) s.act('wave', 1.4);
  else if (r < .65) s.act('spin', 1);
  else if (r < .8) { s.act('hop', .8); sfx.boing(); }
  else { s.act('dance', 1.8); ui.emote(s, '🎵', 1500); }
}
// Personality without words: now and then a friend nearby shows what is on their mind.
const MOODS = { kylling: ['🎵', '💛', '🐛', '😊'], ludvig: ['⚽', '😄', '🍕', '🎵'], william: ['🤸', '🦖', '😄', '🍦'], vilde: ['🌸', '🌷', '💖', '🎀'], gris: ['🍎', '😋', '💤', '🌸'], pusen: ['🐟', '💤', '😺', '🧶'], anda: ['💧', '🎵', '🐟'], fido: ['🦴', '✏️', '🎾'], stjerne: ['✨', '🌈', '⛸️'] };
let moodT = 4;
function moods(dt) {
  if ((moodT -= dt) > 0 || busy || mg.active) return;
  moodT = 5 + Math.random() * 6;
  const s = engine.sofia.pos, near = [...engine.npcs.filter(n => MOODS[n.id]).map(n => [n.id, n.actor]), ...SAVE.party.map(id => [id, friendActor(id)])]
    .filter(([, a]) => Math.hypot(a.pos.x - s.x, a.pos.z - s.z) < 9);
  if (!near.length) return;
  const [id, a] = pick(near);
  // A friend who wished for something in the letter thinks of it now and then (a hint of whom to give it to).
  const wish = SAVE.wish?.from === id && ITEMS[SAVE.wish.item];
  ui.emote(a, isNight() ? '💤' : wish && Math.random() < .6 ? '💭' + wish.emoji : pick(MOODS[id]), 1700);
  if (Math.random() < .35) { if (VOICE[id] && Math.random() < .6) sfx.animal(VOICE[id]); else babble(FRIENDS[id].say, FRIENDS[id].pitch); }
}
function dayEvents(was) {
  const t = SAVE.t;
  if (was < .1 && t >= .1 && !SAVE.brushedMorning && !saidMorning) { saidMorning = true; ui.hint('🪥 Husk å pusse tennene før klokka 10!', 5000); }
  if (was < MORNING_DEADLINE && t >= MORNING_DEADLINE && !SAVE.brushedMorning) loseStreak('Du glemte å pusse tennene i morges!');
  if (was < EVENING_CALL && t >= EVENING_CALL && !saidEvening) { saidEvening = true; ui.banner({ icon: '🌇', title: 'DET ER KVELD', text: place.id === 'hjem' ? (inside ? 'Puss tennene og legg deg.' : 'Gå inn, puss tennene og legg deg.') : 'Kjør hjem, puss tennene og legg deg.', ok: 'OK 🏠', sound: 'sparkle', speak: 'Det er kveld, Sofia. Nå skal vi hjem, pusse tennene og legge oss.' }); }
  if (was < 1 && t >= 1 && !saidNight) { saidNight = true; tune(); ui.toast('🌙 Nå er det natt. Alle sover. Kjør hjem og legg deg!', 5000); say('Nå er det natt. Alle sover. Kjør hjem og legg deg!'); for (const n of engine.npcs) n.actor.act('sleep', 4); }
}

engine.on('near', list => {
  if (busy || mg.active) return;
  ui.setActions(list.map(it => ({ emoji: it.emoji, label: typeof it.label === 'function' ? it.label() : it.label, cls: it.cls, fn: () => { if (!busy && !mg.active) engine.use(it); } })));
});
engine.on('tapActor', n => { if (busy || mg.active) return; if (n.member) partyMenu(n.member); else n.talk?.(n); });
engine.on('prop', p => { if (busy || mg.active) return; interact.use(p); });
document.addEventListener('visibilitychange', () => { if (document.hidden) persist(true); });
addEventListener('pagehide', () => persist(true));

// ---------- fullscreen ----------
// The ⛶ button (in the corner, and on the start screen): the browser's fullscreen where there is one (the iPad, a PC); where there is not
// (an iPhone), it says how to put the game on the home screen, which opens it full-screen. Hidden when it already runs from the home screen.
{
  const root = document.documentElement, can = !!(root.requestFullscreen || root.webkitRequestFullscreen);
  const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) document.body.classList.add('standalone');
  const sync = () => document.body.classList.toggle('fs', isFs());
  document.addEventListener('fullscreenchange', sync); document.addEventListener('webkitfullscreenchange', sync);
  const toggle = async () => {
    sfx.tap();
    try {
      if (isFs()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else if (can) await (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen());
      else ui.toast('Fullskjerm: trykk Del ⬆️ og «Legg til på Hjem-skjerm»', 5000);
    } catch { ui.toast('Fullskjerm: trykk Del ⬆️ og «Legg til på Hjem-skjerm»', 5000); }
    setTimeout(sync, 300);
  };
  $('fsBtn').onclick = toggle; $('fsStart').onclick = toggle;
  GAME.fullscreen = toggle;
}

// ---------- start ----------
function begin() {
  place = placeById(SAVE.place);
  if (SAVE.asleep) { place = HOME; enterPlace(HOUSE, { x: -4.6, z: -.4, heading: Math.PI }); }
  else if (SAVE.inside) enterPlace(ROOMS.find(r => r.id === SAVE.room && r.outer === place.id) || place.inside || HOUSE);
  else enterPlace(place);
  SAVE.asleep = false; persist();
}
$('loading').textContent = '';
$('startBtn').onclick = async () => {
  unlockAudio(); unlockVoice(); music.preloadHorns?.();
  tune(); if (SAVE.boombox && has('boombox')) boombox.start({ sound: SAVE.settings.music }); else if (SAVE.settings.music) soundtrack.play(); // still playing from before
  $('start').classList.add('hidden'); $('hud').classList.remove('hidden');
  paused = false; begin(); hud();
  if (SAVE.day === 1 && SAVE.t < .02 && !SAVE.visits.hjem) {
    SAVE.visits.hjem = 1; persist();
    await wait(700);
    await ui.talk(engine.sofia, { text: 'God morgen! Først skal jeg pusse tennene.', ms: 3000 });
    ui.hint('Trykk på gulvet for å gå. Trykk på ting for å bruke dem.', 6000);
  } else if (!SAVE.brushedMorning && SAVE.t < MORNING_DEADLINE) ui.hint('🪥 Husk å pusse tennene!', 4000);
};
if (SAVE.day > 1 || SAVE.totalStars > 0) $('startSub').textContent = `Dag ${SAVE.day} · ${SAVE.stars} ⭐ · 🪥 ${SAVE.streak} på rad`;
engine.setDay(SAVE.t);
// For tests and grown-ups: the game's state from the console.
window.sofiaby = { get toothGame() { return toothGame; }, sfx, honk, sampleState, loadInstruments, createBand, THEMES, isChristmas, ambience, flock, audioOut, soundtrack, boombox, GROOVE, bag, painter, meals, interact, rooms: ROOMS, GARAGE: GARAGE_INSIDE, emojiOf, wordsFor: e => ALL_WORDS.filter(w => w[1] === e).map(w => w[0]), get dream() { return dream; }, SAVE, GAME, engine, ui, vehicle, mg, enterPlace, goTo, places: PLACES, HOUSE, HOME, loseStreak, brushed, sleep };
