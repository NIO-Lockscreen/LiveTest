# Where the sounds come from

The horns first, then [the game's own effects](#the-games-own-effects-22-december-2026) and [the instruments](#instruments-drums-and-bells). Everything is Creative Commons 0.

## The horns

From 3 October 2026 the horn (the reward for the eleventh trip) plays a real recording for each ride instead of the voice saying "Tut tut!",
"Voff voff!" and so on; the pig, found inside the house, got its grunts on 5 October 2026. The taxi honks like the car, a little deeper. All ten come from [Freesound](https://freesound.org), all under **Creative Commons 0** (public domain: free to use,
change and share, no attribution required; credited here all the same). Each licence was checked on the sound's own page on 3 October 2026 (the pig's on 5 October 2026).

| File | Ride | Source | By | What it is |
|---|---|---|---|---|
| `horn-car.mp3` | Car | [Car horn beep beep two beeps honk honk](https://freesound.org/s/423990/) | AmishRob | A small car horn, two quick beeps ("tut tut") |
| `horn-cat.mp3` | Cat | [cat meow](https://freesound.org/s/110011/) | tuberatanka | A hungry cat meowing |
| `horn-dog.mp3` | Dog | [LBS_FX DOG Small Alert Bark001](https://freesound.org/s/163459/) | LittleBigSounds | A small dog, two alert barks ("voff voff") |
| `horn-duck.mp3` | Duck | [quack.wav](https://freesound.org/s/242664/) | Reitanna | One duck quack, played twice ("kvakk kvakk") |
| `horn-rocket.mp3` | Rocket | [tiny_rocket.wav](https://freesound.org/s/140726/) | j1987 | A small whistling firework rocket going up ("sjuuuu") |
| `horn-unicorn.mp3` | Unicorn | [horse neigh shortened.wav](https://freesound.org/s/269571/) | shadoWisp, from [Horse_Whinny.wav](https://freesound.org/s/149024/) by foxen10 | A horse's whinny |
| `horn-firetruck.mp3` | Fire engine | [German fire engine](https://freesound.org/s/465700/) | Breviceps | A fire engine's two-tone siren ("ba-bu, ba-bu"), as it passes |
| `horn-balloon.mp3` | Hot-air balloon | [Hot air balloon burner](https://freesound.org/s/778358/) | YannSauvin | A hot-air balloon's burner, one blast ("fffff") |
| `horn-trex.mp3` | T. rex | [DRAGON_ROAR.wav](https://freesound.org/s/85568/) | JoelAudio | A big beast's roar (no one has heard a T. rex; film dinosaurs are made the same way) |
| `horn-pig.mp3` | Pig | [Pig.ogg](https://freesound.org/s/536746/) | egomassive, cut from [A pig grunting, grumbling and falling asleep](https://freesound.org/s/158746/) by felix.blume | A large pig's grunts, the first two of three ("nøff nøff"); both sounds are CC0 |

### How they were chosen and made

- **Search**: Freesound's search with the licence filter set to Creative Commons 0, sorted by downloads, two or three searches a ride (for example
  "car horn honk", "cat meow", "duck quack", "firework whistle", "hot air balloon burner", "dinosaur roar"); 29 candidates were downloaded and
  compared by length, loudness envelope and description. One candidate (a car horn under CC BY) was left out to keep every file CC0.
- **The pig** (5 October 2026): searched "pig oink", "pig oink oink", "pig grunt", "pig snort" and "piglet" with the CC0 filter; 33 candidates were downloaded
  (the 128 kbit/s previews) and compared by length, loudness envelope, tags and description, and by spectrum (the pitch and the centre of the spectrum of the loud
  parts, to tell grunts from squeals). The ones with a bright spectrum (centre above 2.2 kHz, pitch 600 Hz and up) are squeals and were left out: the four
  "Pig" clips by qubodup are pitched-up remixes of an angry pig's squeal, and Jarred Gibb's "Grunt and Squeal" and "Multiple Snorts" are squeals and snorts of
  several pigs with long gaps. Left out for other reasons: "Angry Pig Oinking" (angry, 8 s), "Ugly Pig Voice" (a man doing a pig), "Pigs oinking" (a street in
  the background), "Pig grunts" (a toy pig; another with a piglet eating), the Hackney City Farm recording (22 s of breathing), the geese with the pigs, and
  Felix Blume's own recording (two minutes). Jarred Gibb's single grunts are one low growl each, with nothing to say "nøff nøff" twice. "Pig.ogg" by
  egomassive is a short cut from Felix Blume's recording: three clean, low grunts one after the other (the darkest spectrum of all, 1.6 kHz, and a pitch around
  300 Hz), no background and no squeal, so it sounds friendly rather than scary. The first two grunts were used.
- **The fire engine**: no recording of a Norwegian fire engine was found on Freesound (searches for Norway, Norwegian, Oslo); the European
  two-tone siren is the "ba-bu" children here know, so a German fire engine's was used.
- **Processing** (ffmpeg 7.0.2 static build and NumPy; not part of the game): Freesound's 128 kbit/s preview of each sound, cut to the part that
  is the sound (the second burner blast of the balloon recording, 12.6–14.7 s; the first 2.7 s of the fire engine; the two horn beeps, the two
  barks, the meow, the whinny, the whistle of the rocket, the roar), a short fade in and a longer fade out, mono, all brought to the same loudness
  (RMS −16 dBFS over the part that sounds, peaks at most −1 dBFS), encoded as MP3 at 96 kbit/s, 44.1 kHz. 0.5–2.7 s each, 170 KB together.
  The duck's quack is the same quack twice with 70 ms between. The pig's is 0.9 s and 11 KB: the first two grunts of Pig.ogg (0.04–0.90 s), a 15 ms fade in and
  a 250 ms fade out, RMS −16.4 dBFS over the part that sounds, peak −3.1 dBFS.
- **In the game** (`music.js`, `HORNS`; the taxi plays the car's): loaded and decoded with Web Audio from the start button's tap (iOS starts audio only after a gesture), played one
  at a time straight to the speakers, not through the music. While a clip is not loaded yet (or if it fails to load) the voice says the word as
  before. The sound button switches the horn off with everything else.

## The game's own effects (22 December 2026)

Until now every effect in Sofiaby but the horns was made with Web Audio. These are recordings instead, played by `clip()` in `src/game/audio.js`; the old
made ones are still there and are used while a recording is not decoded yet. All of them from [Freesound](https://freesound.org) under **Creative
Commons 0**, each licence checked on the sound's own page on 22 December 2026.

| File | Source | By | What it is in the game |
|---|---|---|---|
| `fx-door` | [Opening Door Handle](https://freesound.org/s/344355/) | amholma | A door handle and the door opening |
| `fx-shut` | [House Door Closing Interior](https://freesound.org/s/237405/) | squareal | A house door that shuts (also the car's, a little faster) |
| `fx-garage` | [Opening Garage.mp3](https://freesound.org/s/414820/) | bokal | The garage door |
| `fx-slide` | [Automatic Door.wav](https://freesound.org/s/369500/) | Stroms | KIWI's sliding doors |
| `fx-shopbell` | [Ryuuzan_shop_door_bell00.wav](https://freesound.org/s/192761/) | ryuuzan | The bell over the shop door |
| `fx-splash` | [Splash](https://freesound.org/s/398032/) | swordofkings128 | A splash (small and big) |
| `fx-bite` | [Bite (Apple)](https://freesound.org/s/275015/) | wadaltmon | A bite |
| `fx-munch` | [Crunching Chips.wav](https://freesound.org/s/393816/) | TheDCHeck | The friends' popcorn |
| `fx-snowhit` | [JM_IMPACT_01c - Snow on cement.wav](https://freesound.org/s/167080/) | Julien_Matthey | A snowball that hits, and landing in the snow |
| `fx-snow1, fx-snow2` | [Footstep in the snow_01 [RAW]](https://freesound.org/s/384423/) | cabled_mess | Footsteps in the snow |
| `fx-wood` | [Footstep on wood](https://freesound.org/s/340983/) | SoundsAreGr8 | Footsteps indoors |
| `fx-grass` | [Grassy Footstep 4](https://freesound.org/s/151235/) | OwlStorm | Footsteps in the summer |
| `fx-cheer` | [Cheer 2.wav](https://freesound.org/s/333404/) | jayfrosting | Friends cheering |
| `fx-kids` | [Children Cheering Inside School](https://freesound.org/s/640855/) | Moulaythami | A big cheer, and far away at the kindergarten |
| `fx-giggle` | [Child's laugh 1 - medyk3D.wav](https://freesound.org/s/616088/) | medyk3D | A child's laugh (also the pram's horn) |
| `fx-clap` | [Small applause](https://freesound.org/s/462362/) | Breviceps | Applause |
| `fx-pop` | [cartoon pop or drip](https://freesound.org/s/221091/) | AlaskaRobotics | A pop |
| `fx-popper` | [partypopper.flac](https://freesound.org/s/26349/) | Streety | A party popper |
| `fx-phone` | [Phone Ringing Sound.wav](https://freesound.org/s/528111/) | fspera | The phone |
| `fx-chick` | [Baby Chicks Chirp.boaay](https://freesound.org/s/519193/) | BOAAY | Chicks and ducklings |
| `fx-hen` | [Chicken](https://freesound.org/s/607245/) | D4XX | A hen |
| `fx-sheep` | [sheep 3.mp3](https://freesound.org/s/171149/) | esperar | A sheep |
| `fx-cow` | [Cow moo #3](https://freesound.org/s/513557/) | spurioustransients | A cow |
| `fx-squeak` | [Squeaky Toy Sound Effect](https://freesound.org/s/686447/) | donblaxter | The rubber duck's horn |
| `fx-page` | [Page Turn 01](https://freesound.org/s/397548/) | LilMati | Turning a page |
| `fx-brush` | [Paint Brush 1](https://freesound.org/s/487810/) | BenDrain | The paint brush |
| `fx-boing` | [Boing 2](https://freesound.org/s/540790/) | magnuswaker | Boing |
| `fx-whoosh` | [Whoosh](https://freesound.org/s/60013/) | qubodup | Something flying past |
| `fx-launch` | [Launch.wav](https://freesound.org/s/259285/) | Philip_Daniels | The rocket taking off |
| `fx-skate` | [Ice Skating.wav](https://freesound.org/s/655958/) | Santi171 | Skates on the ice |
| `fx-teeth` | [Brushing Teeth.wav](https://freesound.org/s/272422/) | ryanharding95 | Brushing teeth |
| `fx-gargle` | [gargling water.wav](https://freesound.org/s/436764/) | Kiyoshiakira | Rinsing |
| `fx-snore` | [Snoring.wav](https://freesound.org/s/491961/) | cmilo1269 | Sofia asleep |
| `fx-scan` | [Store Scanner Beep](https://freesound.org/s/144418/) | zerolagtime | The till's scanner |
| `fx-till` | [Cash Register Fake.wav](https://freesound.org/s/184438/) | CapsLok | The till |
| `fx-tada` | [Tada Fanfare A](https://freesound.org/s/397355/) | plasterbrain | The fanfare |
| `fx-magic` | [cartoon_wink_magic_sparkle.wav](https://freesound.org/s/511485/) | MLaudio | Sparkle, SUPER |
| `fx-birds` | [R01-10-Birds Chirping Quickly.wav](https://freesound.org/s/479585/) | craigsmith | Birds |
| `fx-lap` | [Water lapping on lake Pukaki,South Island,New Zealand.mp3](https://freesound.org/s/528067/) | laughatlantic | Water against the shore |
| `fx-horn-tractor` | [Kèn Xe Xưa Ngắn](https://freesound.org/s/615566/) | SieuAmThanh | The tractor's horn (an old car's) |
| `loop-ev` | [Electric Train Motor Idle - Loop (Queensland Rail InterCity Express).wav](https://freesound.org/s/700034/) | JotrainG | The car, the taxi and the pram on the road |
| `loop-truck` | [Truck_Idle_2.ogg](https://freesound.org/s/535043/) | FreeCarSoundsGaming | The fire engine on the road |
| `loop-tractor` | [tractor idling](https://freesound.org/s/149193/) | videog | The tractor |
| `loop-gallop` | [SRS_Foley_Horse_Galloping.wav](https://freesound.org/s/165532/) | StephenSaldanha | The unicorn |
| `loop-rocket` | [Rocket Boost Engine Loop.wav](https://freesound.org/s/146770/) | qubodup | The rocket |

## Instruments, drums and bells

From the [Versilian Community Sample Library](https://github.com/sgossner/VCSL) by Versilian Studios, **Creative Commons 0** (`LICENSE` in that repository, at commit `c1ea7bc`):

- `ins-<instrument>-<MIDI note>.mp3`: marimba, xylophone (`xylo`), glockenspiel (`glock`), hand chimes (`chime`), folk harp (`harp`), strumstick (`strum`), baroque alto
  recorder (`recorder`), ocarina, harmonica and an upright piano (`piano`). A few notes of each; the notes between are played a little faster or slower.
- `drum-*.mp3`: cajon (`low`, `slap`), claps, shakers, tambourine, wood block, hi-hat and triangle.
- `fx-chimes` (wind chimes), `fx-bells` and `loop-bells` (sleigh bells), `fx-train` (a toy train whistle).

## How these were chosen and made

- **Chosen without being heard**: Claude cannot listen. Candidates were compared by a sound classifier (YAMNet) on the finished cuts, by waveform, pitch and
  loudness. Left out that way: a snow footstep the classifier took for something rude, and a baby's laugh it took for a scream.
- **Processing** (ffmpeg and NumPy; not part of the game): the part that is the sound, a high-pass, short fades, mono, RMS about −16 dBFS over the part that
  sounds and peaks at most −1.2 dBFS, MP3 at 64 kbit/s (the tractor's horn 96). MP3 because iPad Safari plays it everywhere. The instruments are tuned.
- **Loops**: MP3 puts silence in front, so each loop is written a little longer than one period and `samples.js` (`LOOPS`) plays exactly one period of it.

## Sofiatur's effects (synthesized)

The parts that come from Sofiatur have a few short sounds that are **generated with Web Audio in `dist/music.js`** (`music.effect(name)`): no recordings, no downloads and no licences are involved. They are soft sine tones (the chord of the fanfare is triangle) in F major, like the music, and go straight to the speakers; the game decides whether sound is on.

- `tap`: a road arrow was tapped at a junction. Two quick notes, C6 then F6, 0.13 s in all. Heard many times a trip, so it is gentle.
- `pick`: a colour, ride or toggle was picked on the start card. One very short, soft blip (A5, 0.09 s), softer than `tap`.
- `door`: going into or out of the house. A soft "ding-dong", A5 then F5, 0.7 s.
- `reward`: a secret was unlocked. Three rising chime notes (C6, F6, A6) and a small sparkle (C7, F7, A7), 0.85 s.
- `fanfare`: arrival at the kindergarten, 2.2 s. Three star notes (F5, A5, C6) at 0.15, 0.45 and 0.75 s, matching the three stars popping in on the finish card, then at 1.05 s a quick F-A-C-F run into a held F major chord with a sparkle on top.
- `lullaby`, `sparkle`, `pop` and `boing` are the older bedtime and sofa sounds.

Unknown names do nothing. Tested without a browser in `verify-sounds.mjs`.
