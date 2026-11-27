# Sofiaby

En liten by for Sofia, i samme ånd som Animal Crossing: lite prat, mye personlighet. Hun våkner hjemme, pusser tennene, går ut,
hilser på venner, setter seg i bilen og kjører til steder der det er lek, venner og ting å låse opp. En dag varer ti minutter, fra
07:00 til 21:00. Om kvelden blir hun bedt om å kjøre hjem, pusse tennene og legge seg.

Spillet er satt sammen av klosser fra de andre Sofia-spillene:

| Kloss | Fra |
|---|---|
| Bilen (NIO ET5), alle «Kjør som»-figurene (katt, hund, and, gris, rakett, enhjørning, brannbil, ballong, T-rex, edderkopp), taxi, KIWI-lakk, bilfargene, regnbuespor, såpebobler, tut, svevebil | Sofiatur (`car-model.js`, `rides.js`, `spider.js`, `rainbow-trail.js`, `bubbles.js`) |
| Sofia, Ludvig, den lille gule kyllingen, anda, kjempeanda i Lianvannet, nisseluen i desember | Sofiatur (`girl.js`, `boy.js`, `duck-runner.js`, `duck.js`, `santa-hat.js`) |
| Drømmeboblen ved leggetid, tannpussleken (med de nye tennene som vokser hver ekte dag), PEG-sekken, maten på bordet, bakgrunnsmusikken og tutelydene | Sofiatur / SofiaSpace (`dream.js`, `teeth.js`, `peg.js`, `food.js`, `music.js`, `src/sounds/`) |
| Ordlistene med emoji, bokstaver som ofte forveksles, ord som ligner (HUS/MUS) | Ordreisen (Sofialite) |
| Planetene og «Fly til …» | SofiaSpace (planetspillet) |
| Stedene: hjemme i Herlofsons veg, KIWI, Skjermvegen barnehage, Ludvig i Bøckmans veg 102, Lianvannet, Dalgård ishall | Sofiatur |

Modellene er kopiert uendret fra Sofiatur (`src/models/`); bare `import`/`export` pakkes om når spillet bygges.

## Slik spiller man

- **Trykk på bakken** for å gå (eller hold og dra). **Trykk på en ting eller en venn** for å gå dit og bruke den. Når Sofia står nær noe, kommer en stor knapp med et ord (GÅ INN, KJØR, PUSS TENNER …). Ordene står også over tingene: lesing i forbifarten.
- **Bilen**: sett deg i den, så kommer listen over steder. Så en kort kjøretur der vennene løper etter bilen, og et veiskilt som sier hvor dere skal.
- **Vennene** (KYLLINGEN, LUDVIG, GRISEN, PUSEN, ANDA, FIDO, STJERNE): trykk på dem for å hilse, kose (❤️) eller be dem bli med (🤝 BLI MED). Opptil tre kan bli med samtidig, overalt, også i bilen. Trykk på ansiktene nede til venstre for å kose eller sende en venn hjem. Hjerter kommer av kos, turer, lek, brev og middag (én gang om dagen hver), og på tre hjerter gir vennen en gave.
- **Ludvig kan bli med hjem og spise**: etter «Ludvig sier» spør han om han kan bli med. Hjemme ved bordet velger Sofia mat fra menyen (ord, uten bilder) og spiser med skje eller med PEG-sekken, begge like vanlig som i de andre spillene.
- **Den lille gule kyllingen** gjemmer seg i sivet ved Lianvannet. Finner hun den, blir den med henne overalt.
- **Grisen** bor på Bondegården og vil gjerne være med på tur.

## Stedene

| Sted | Åpner | Lek | Låser opp |
|---|---|---|---|
| 🏠 Hjem | alltid | Postkassen: dagens brev (lese og svare) | Garasjen: alt fra bilturen |
| 🛒 KIWI | alltid | Handlelista: lese ord, finne varene | KIWI-lakk (første besøk) |
| 🏫 Barnehagen | alltid | Skriv ordet (tastatur) · huske, sklie | Tut → katt → regnbuespor → hund → brannbil, én for hver runde med stjerner |
| 👦 Ludvig | alltid | Ludvig sier (lese et ord, gjøre det) · trampoline | Ludvig blir med · såpebobler (3 ❤️) · edderkoppen i hagen (5 ❤️) |
| 🦆 Lianvannet | alltid | Ordfiske | Kyllingen · anda · andebilen (etter to runder) |
| 🚜 Bondegården | 6 ⭐ | Mat dyrene («GRISEN VIL HA EPLE») | Grisen blir med · grisebilen (3 ❤️) |
| ⛸️ Ishallen | 15 ⭐ | Skøyteord: skøyt til bokstavene i riktig rekkefølge | Enhjørningen |
| 🚀 Rakettbasen | 25 ⭐ | Fly til …: les navnet, velg planeten | Raketten |

Alt som har en pris, kan også kjøpes for stjerner i garasjen, så stjernene alltid er verdt noe.

## Lesing og skriving uten gjetting

Ordspillene er laget slik at det ikke lønner seg å trykke på alt til noe blir riktig:

- **Svarene leses aldri opp.** Stemmen kan si oppgaven eller ordet som skal skrives, men aldri valgene. Brevene leses ikke opp.
- **Svarene er bilder, eller ord som ligner** (ØRN/ØRE/ØYE, HUS/MUS), så første bokstav alene ikke holder.
- **Tenkepause etter feil**: knappene hviler 1,6 sekunder (lenger for hver feil på rad) mens en venn tenker.
- **2 ⭐ for riktig første gang, 1 ⭐ andre gang, ingen etter to feil**: da vises svaret, og en ny oppgave kommer.
- **Skriving sjekkes først når hele ordet er skrevet** og hun trykker FERDIG ✓. Et ekte tastatur virker også (PC, eller iPad med tastatur): alle bokstaver A–Å, ⌫ for å viske ut og Enter for FERDIG. Det kan skrive bokstaver som ikke står på skjermen, så det gjør oppgaven vanskeligere, aldri lettere. Da blir riktige bokstaver grønne og feil røde, og hun får ett forsøk til på de røde. Ingen bokstav-for-bokstav-gjetting. Tastaturet vokser: først ordets bokstaver og noen få andre, så flere, så hele alfabetet.
- **Ordene vokser med henne**: tre bokstaver først, så fire, fem og seks når hun får dem riktig første gang. Ord hun har bommet på, kommer oftere igjen.
- På skøytebanen gjør feil bokstav at hun sklir og faller, og bokstaven glir unna.

## Døgnet og tannpuss-streaken

- Dagen går fra 07:00 til 21:00 på 10 minutter (kan endres for voksne). Kl. 19:30 kommer «Det er kveld». Kl. 21:00 er det natt: alle sover, stedene er stengt, og bare HJEM er åpent i bilen.
- **Tannpuss morgen og kveld** (Sofiaturs tannpusslek). Morgenpussen må gjøres før klokka 10, kveldspussen teller fra 18:00 og må gjøres før hun legger seg. Hver puss som teller, øker streaken (🪥 øverst, og stjerner på tannpusskartet på veggen hjemme). Knappen blinker når det er tid for tannpuss.
- **Premier**: 10 på rad gir T-rexen (store, rene tenner), 20 gir ballongen, 30 svevebilen, deretter 10 ⭐ for hver tiende. Fra 10 på rad har hun krone 👑 på streaken.
- **Glemmer hun det**, er tapet tydelig: streaken går til 0 med en trist melodi og et eget kort, kronen forsvinner, og en liten grønn bakterie 🦠 følger etter henne overalt til hun pusser tennene igjen.
- Senga: om dagen hopper hun i den. Fra kl. 19 legger hun seg under dyna, sier god natt, og kameraet glir inn mot senga. Z-er stiger fra puta, og en drømmeboble åpner seg over henne (drømmen fra Sofiatur, `dream.js`): bilen hennes, en regnbue, vennene hun har møtt og det hun har låst opp, tre om gangen, og en komet nå og da. Trykk på noe i drømmen for å høre navnet. «☀️ STÅ OPP» (eller ett minutt) gir en ny dag. Ludvig går hjem for å sove; kjæledyrene sover over.

## For voksne

🎒 øverst til høyre åpner sekken (venner, samling, steder) og ⚙️ For voksne: dagens lengde, musikk, lyd, stemme, ordlengde for lesing og skriving, «Hopp til kveld», og nullstilling (låst bak et gangestykke). Der står også hvor mange ord hun har fått riktig på første forsøk.

Fremgangen lagres på enheten (`localStorage`, nøkkel `sofiaby.v1`).

## Bygging og testing

`index.html` er hele spillet i én fil (ca. 1,3 MB, med Three.js og lydene innebygd). Den kan åpnes direkte i en nettleser og trenger ingen server, installasjon eller CDN. Vercel serverer den som den er, uten byggesteg (`vercel.json`).

Kildene ligger i `src/`, og `node build.mjs` (Node 18+, ingen avhengigheter) setter dem sammen til `index.html`:

- `src/shell.html`: siden og stilene.
- `src/vendor/three.min.js`: Three.js 0.170 (MIT, `THREE-LICENSE.txt`).
- `src/models/`: modellene fra Sofiatur.
- `src/game/`: spillet. `engine.js` (verden, kamera, gange), `look.js` (lys gjennom døgnet), `props.js` (hus, trær, skilt), `actors.js` (figurene og følget), `ui.js` (bobler, knapper, kort), `minigames.js` (reglene mot gjetting), `games-read.js` og `games-write.js` (spillene), `home.js` og `places.js` (stedene), `drive.js` (bilen og kjøreturen), `main.js` (døgnet, streaken, venner, garasjen).
- `src/sounds/`: tutelydene fra Sofiatur (CC0, kilder i `SOURCES.md`).

`node tests/smoke.cjs` kjører en røyktest i Chromium med Playwright: alle stedene, at to feil i ordfisket gir null stjerner, at skriving først sjekkes etter FERDIG, skriving med ekte tastatur, morgenpuss, leggetid med drøm og en natt uten kveldspuss (streaken brytes), og en kjøretur til KIWI der kortet for første besøk kan trykkes bort. Skjermbilder havner i `tests/shots/`.

Ikke testet på en ekte iPad ennå: ytelse og iPadens norske stemme er bare sjekket i en nettleser på PC.
