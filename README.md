# Sofiaby

En liten by for Sofia, i samme ånd som Animal Crossing: lite prat, mye personlighet. Hun våkner hjemme, pusser tennene, går ut,
hilser på venner, setter seg i bilen og kjører til steder der det er lek, venner og ting å låse opp. En dag varer femten minutter, fra
07:00 til 21:00. Om kvelden blir hun bedt om å kjøre hjem, pusse tennene og legge seg.

Spillet er satt sammen av klosser fra de andre Sofia-spillene:

| Kloss | Fra |
|---|---|
| Bilen (NIO ET5), alle «Kjør som»-figurene (katt, hund, and, gris, rakett, enhjørning, brannbil, ballong, T-rex, edderkopp), taxi, KIWI-lakk, bilfargene, regnbuespor, såpebobler, tut, svevebil | Sofiatur (`car-model.js`, `rides.js`, `spider.js`, `rainbow-trail.js`, `bubbles.js`) |
| Sofia, Ludvig, den lille gule kyllingen, anda, kjempeanda i Lianvannet, nisseluen i desember | Sofiatur (`girl.js`, `boy.js`, `duck-runner.js`, `duck.js`, `santa-hat.js`) |
| Drømmeboblen ved leggetid, tannpussleken (med de nye tennene som vokser hver ekte dag), PEG-sekken og slangen, maten på bordet, bakgrunnsmusikken og tutelydene | Sofiatur / SofiaSpace (`dream.js`, `teeth.js`, `peg.js`, `food.js`, `music.js`, `src/sounds/`) |
| Ordlistene med emoji, bokstaver som ofte forveksles, ord som ligner (HUS/MUS) | Ordreisen (Sofialite) |
| Planetene og «Fly til …» | SofiaSpace (planetspillet) |
| Stedene: hjemme i Herlofsons veg, KIWI, Skjermvegen barnehage, Ludvig i Bøckmans veg 102, Lianvannet, Dalgård ishall | Sofiatur |
| William (5 år, oransje hår, hvitt hus med trampoline) og Vilde (5 år, blondt hår, rødt hus) | Nye, laget av Sofiaturs gutt og jente med egne farger og hår (`kids.js`) |

Modellene er kopiert fra Sofiatur (`src/models/`); bare `import`/`export` pakkes om når spillet bygges. Kjøretøyene er bygd om i desember 2026 (se Kjøretøyene). Én annen endring: tannpussleken (`teeth.js`)
kan få farten og hjelpen som valg (`rate`, `cap`, `reach`, `doneAfter`, `enough`, `help`). Standardverdiene er de gamle, så bilspillet og romspillet pusser som før.

## Slik spiller man

- **Siden zoomer ikke**: dobbelttrykk, to fingre og knip gjør ingenting med skjermbildet (`touch.js`).
- **Trykk på bakken** for å gå (eller hold og dra). **Trykk på en ting eller en venn** for å gå dit og bruke den. Når Sofia står nær noe, kommer en stor knapp med et ord (GÅ INN, KJØR, PUSS TENNER …), og en myk gul flekk under tingen. Ordene står også over tingene: lesing i forbifarten.
- **Trykk er romslige**: et trykk treffer selve tingen (treet, benken, huset), ikke et punkt på skjermen, og bommer hun litt, teller den nærmeste tingen. Et trykk leses først når fingeren løftes, så et drag som starter på et tre blir en gåtur, ikke en risting. En ring på bakken viser hvor hun går.
- **Hun finner veien**: trykk hvor som helst, så går hun rundt bordet, huset, gjerdet og stolene i stedet for å gå seg fast (veifinning på et rutenett over stedet). Trykker hun inni noe, går hun til nærmeste ledige sted. Langt unna, og hun løper. Hun setter fart mykt og bremser når hun er framme, og kameraet ser litt foran henne. En hvit ring viser hvor hun går, og en gul pil spretter over tingen hun skal til (eller over den nærmeste tingen hun kan bruke). Hold fingeren på bakken og dra, så følger hun fingeren rett fram.
- **Et trykk får svar med en gang**: tingen spretter litt idet hun trykker, og en venn vinker tilbake før Sofia er framme.
- **Dører**: hun går inn i døråpningen mens døra åpner seg, kameraet følger henne inn, en sirkel lukker seg rundt henne, og på den andre siden åpner sirkelen seg tett på henne mens kameraet trekker seg tilbake og viser rommet. Sirkelen åpner seg først når det nye stedet er tegnet, så den ikke hakker.
- **Alt har en animasjon**: dørene svinger opp (eller glir til side på KIWI og ishallen), garasjeporten ruller opp, bilen hopper når hun setter seg inn, ting spretter når de brukes, og Sofia rekker ut hånden.
- **Sofia lever**: små støvskyer fra føttene når hun går ute, hopp med sats og landing, hun hopper opp på benken og ned igjen, og står hun stille en stund, vinker hun til en venn eller til oss, snurrer, hopper eller danser.
- **Nesten alt kan trykkes på**, også det som ikke har en knapp: trær (bladene drysser, epletreet slipper et eple), busker (en sommerfugl flyr ut), blomster (hun lukter), benker, sofaer og stoler (hun setter seg; trykk på bakken for å reise seg), steiner, lykter, baller (de triller), vannet (det spruter), dyrene (BÆÆ, MØØ, KAKAKA), lekene, xylofonen og gitaren (toner), og mye mer. Ordet for tingen spretter opp over den (TRE, BENK, SAU …). Ingen stjerner for dette: stjernene er for lesing og skriving.
- **Alle steder har et inne**: GÅ INN ved døra. Se tabellen under.
- **Snakke**: trykk på en venn, så kommer en boble med valg (LEKE, BLI MED, GI, KOS, HADE). Et trykk utenfor boblen lukker den, og bare lukker den: hun går ikke av gårde på det samme trykket. Trykker hun på en knapp (sekken, klokka), lukkes boblen og knappen virker.
- **Bilen**: sett deg i den, så kommer listen over steder. Så kjører hun selv (se Kjøreturen).
  Sofia synes der det gir mening: i traktoren sitter hun i førerhuset med hendene på rattet, og på dyrene (katten, hunden, anda, grisen,
  enhjørningen, T-rexen og edderkoppen) sitter hun oppå ryggen og holder seg fast, med musefletter som blafrer i farta. I ballongen står hun i kurven.
  I bilen, drosjen, brannbilen og raketten er hun inni. Når bilen er parkert, er hun ute og går.
  Kjører hun som T-rex og Ludvig er med, bærer T-rexen ham i skjorta i venstre munnvik (der kameraet ser ham), med beina som spreller i lufta, og setter
  ham ned når de er framme.
  Bytter hun bil i garasjen, får den nye sine egne farger igjen (rød traktor, brunstripet katt, rosa gris, grønn T-rex …); malingen fra hylla kan tas på etterpå.
- **Vennene** (KYLLINGEN, LUDVIG, WILLIAM, VILDE, GRISEN, PUSEN, ANDA, FIDO, STJERNE): trykk på dem for å hilse, kose (❤️) eller be dem bli med (🤝 BLI MED). Så mange hun vil kan bli med samtidig, gjerne hele byen (alle ni), overalt: til fots går de to og to etter henne med Stjerne bakerst, og når hun kjører, løper de på begge sider av bilen. Ved leggetid går Ludvig, William og Vilde hjem; da må hun hente dem eller ringe dem neste dag. Kjæledyrene blir. Trykk på en venn for å kose eller sende den hjem (de runde ansiktene nede til venstre er tatt bort: Sofia skjønte dem ikke. Hjertene vises i sekken under VENNER). Hjerter kommer av kos, turer, lek, brev og middag (én gang om dagen hver), og på tre hjerter gir vennen en gave.
- **Mobilen** 📱: en hvit mobil ligger på kommoden hjemme (RINGE). Kontaktene er vennene hun har møtt, med bilde og navn å lese. Hun ringer
  en: det ringer, vennen svarer på skjermen («Hei! Det er William!», «Jeg kommer!»), og litt etter kommer vennen inn døra og er med henne. Alle hun ringer, blir med, uansett
  hvor mange som er der fra før. Om natta sover alle, og da sier mobilen det.
- **William og Vilde** er fem år, som Sofia. William har oransje hår og fregner og bor i et hvitt hus med trampoline i hagen. Vilde har blondt hår i hestehale og bor i et rødt hus med et blomsterbed foran. Trykk på dem og velg 🎲 LEKE for leken deres; etterpå spør de om de kan bli med.
- **Vennene blir med inn og leker**: den som bor på et sted, blir alltid med inn når Sofia går inn (Vilde, William, Ludvig, Fido i
  barnehagen, grisen i låven, anda og kyllingen i kiosken, Stjerne i ishallen). Hos Ludvig, William og Vilde leker barna i rommet på egen
  hånd, både verten og barna som er med henne: de går rundt møblene fra lek til lek, sitter i sofaen og ser på TV, hopper i senga, slår på
  trommen, spiller piano, har teselskap, snurrer foran speilet og danser på teppet, og hviler litt imellom. Kjæledyrene går rundt i rommet
  (de som er med henne, følger henne). Går hun ut, blir barna som er med henne, med ut igjen.
- **Ludvig kan bli med hjem og spise**: går hun inn til Ludvig, blir han med henne inn, og da er han med henne videre, også hjem i bilen. Han kan også bli med via 🤝 BLI MED, eller etter «Ludvig sier». Se «Mat og PEG» under.
- **Kjempeanda på Lianvannet** kvakker med en gang hun trykker på den, uansett hvor Sofia står. Trykker hun fem ganger på rad, letter den med et digert KVAKK!, plasker ned igjen, og anda og kyllingen kvakker tilbake.
- **KVAKK!** Kommer hun til Lianvannet *som and*, med en liten and i følge (kyllingen eller anda), dukker det opp en stor KVAKK-knapp. Trykker hun, blir det helt stille … og så kommer en hel flokk andunger flygende fra alle kanter (som hønene i Zelda, bare snille). De følger etter henne til fots, flyr ved siden av bilen på veien, og hjemme blir de til en **ANDEBIL**: en bil laget av andunger. Kjører hun andebilen til Lianvannet, hopper andungene ut på vannet, det begynner å boble, og opp kommer en kjempestor **BADEAND** som piper når hun tuter. Kartet i bilen viser hvor andungene vil. (`ducklings.js`)
- **Den lille gule kyllingen** gjemmer seg i sivet ved Lianvannet (der det står PIP PIP?): sivet rister, kyllingen kikker opp og sier pip pip, og trykker hun der, finner hun den.
- **Grisen** bor på Bondegården og vil gjerne være med på tur.

## Stedene

| Sted | Åpner | Lek | Inne | Låser opp |
|---|---|---|---|---|
| 🏠 Hjem | alltid | Postkassen: dagens brev (lese og svare) · verandaen (benk, stoler, grill) · stien ned bak huset | Huset: seng, tannbørste, bordet (SPISE) og PEG-sekken, bamse, speil, plante · Garasjen (se under) | Garasjen: alt fra bilturen |
| 🛒 KIWI | alltid | Handlelista: lese ord, finne varene (inne, ved hylla) | Brød, meierikjøleskap med glassdør, frukt og grønt, kassa med Mons, handlevogner | KIWI-lakk (første besøk) |
| 🏫 Barnehagen | alltid | Skriv ordet (tastatur, ute eller på tavla inne) · huske, sklie, sandkasse | Tavla, klosser som velter, xylofon, bøker, jakker, bamse, maling | Tut → katt → regnbuespor → hund → brannbil, én for hver runde med stjerner |
| 👦 Ludvig | alltid | Ludvig sier (lese et ord, gjøre det) · fotballmål (sparke ballen i mål) · fuglekasse, vannspreder (hun danser i vannet), sparkesykkel (en runde på grusen) | Rommet hans: seng å hoppe i, sofa, TV, Lego, fotball, gitar, bilbane, bokhylle (en bok i sekken), robot som går og piper, lampe | Ludvig blir med · såpebobler (3 ❤️) · edderkoppen i hagen (5 ❤️) |
| 🧑‍🦰 William | 3 ⭐ | Hopp med William: han sier HOPP TRE!, hun leser tallet og velger prikkene, og så hopper de like mange ganger sammen på trampolinen · trampolinen (HOPPE) · sykkel, dinosaur, sandkasse med gravemaskin, basketkurv, såpebobler | Rommet hans: seng å hoppe i, lekekasse, dinosaurer, tromme, sittesekk, rakett i taket, togbane, nattlampe med stjerner på veggen, ballkurv | William blir med · oransje lakk (3 ❤️) |
| 👱‍♀️ Vilde | 8 ⭐ | Vildes blomster: PLANT EN RØD BLOMST, hun leser fargen og velger blomsten, og den vokser opp i blomsterbedet foran det røde huset, og blir stående · vannkanne, lekestue, paradis (hun hopper), dekkhuske, fuglebad · dukkevogna (TRILLE: den trilles foran henne) | Rommet hennes: seng å hoppe i, dukkehus med lys, bamse, piano hun spiller på, teselskap med to stoler, speil, utkledningskiste (krone, tiara), lysslynge, spilledåse med ballerina | Vilde blir med · rosa lakk (3 ❤️) · barnevogna (trill dukkevogna 35 meter) |
| 🦆 Lianvannet | alltid | Ordfiske | Kiosken: iskrem, akvarium, redningsvester, kano, fiskestenger | Kyllingen · anda · AND (etter to runder) · andeflokken, ANDEBIL og BADEAND (se KVAKK!) |
| 🚜 Bondegården | 6 ⭐ | Mat dyrene («GRISEN VIL HA EPLE») | Låven: ku, hest, høner og egg, høy, stige | Grisen blir med · grisebilen (3 ❤️) |
| ⛸️ Ishallen | 15 ⭐ | Skøyteord: skøyt til bokstavene i riktig rekkefølge (kjører hun derfra midt i, slutter leken og ordet forsvinner) | Garderoben og kafeen: kakao, skøyter, skap, pokaler, ismaskin | Enhjørningen |
| 🚀 Rakettbasen | 25 ⭐ | Fly til …: les hva du ser etter (FLY TIL DEN RØDE, … DEN MED RINGER, … DEN BLÅ MED PRIKKER), og raketten flyr dit | Kontrollrommet: den røde knappen (3, 2, 1 …), skjermer, globus, romdrakt, teleskop, FLY | Raketten |

Om natta er alt stengt unntatt hjemme, også dørene.

**KIWI** er tegnet etter KIWI Dalgård ved ishallen: en lang, lav butikk kledd med solceller på veggene og taket, et KIWI-grønt bånd med logoen
(KIWI i grønt og «mini pris» i hvitt på en mørk plate, samme logo som på KIWI-bilen i Sofiatur), glassfront med skyvedører som glir opp,
plakater (FRUKT, BRØD, MELK), grønt tak over inngangen, vognskur og logostolpen ved veien.

**Huset** er tegnet etter det ordentlige (og som i Sofiatur): mørk stående kledning med hvite vindskier, balkongen oppe i gavlen under det dype taket, og en stor
veranda på bakkeplan med det samme rødbrune rekkverket. Verandaen fyller hagen foran huset, har ett hjørne skåret av, trapp til gårdsplassen og trapp til
postkassen, og på den står bord og stoler, en benk, en grill, blomsterkasser, og i jula juletreet og den store gaven. Garasjen ligger til venstre, med tømmerport og en åpen
døråpning ved siden av, og inngangen har sin egen lille gavl og trapp. Mellom garasjen og inngangen går en sti ned steintrinn mellom tørrmurer og rundt bak huset. Hun
kan gå ned til hjørnet; videre går den ut av syne. Gulv som er høyere eller lavere enn bakken, legges inn med `ctx.floor` i `engine.js`, og alle som går der, står
like høyt. Der stien går ned, er det et hull i bakken (`hole` i `ground`, `props.js`), også når hun kommer kjørende. Alt dette er i `home-house.js` og `home.js`.

**Garasjen** har også et inne: hun går bort til porten, den ruller opp bak bjelken, kameraet synker litt, og en ser rett inn i rommet hun
skal til: dreieskiven med hennes egen bil i sin lakk, modellene på soklene (grå de hun ikke har), malingen på hylla og arbeidsbenken. Det er en enkel, liten kopi i ett
stykke som bare tegnes mens porten er oppe (`garage-view.js`). Først når porten er høyt nok, går hun inn under den. Når hun kommer ut igjen, ruller den ned bak henne (`rollDoor` i `props.js`). Inne står bilen på en dreieskive som snur seg sakte. Rundt den står alle «Kjør som»-figurene
fra bilspillet som små modeller på hver sin sokkel med navnet på: de hun har i farger, de hun ikke har ennå i grått, med prisen eller hva som skal
til (🔒 60 ⭐, 🔒 10 TANNPUSS PÅ RAD …). Trykk på en modell, så blir bilen den, med en gang, på dreieskiva. Har hun nok stjerner, kan hun kjøpe den
(⭐ KJØP eller NEI). Malingen står på hylla over modellene, en boks for hver farge og en for KIWI-lakken: trykk på en boks, så blir bilen malt.
Arbeidsbenken (VERKTØY) har resten i garasjemenyen: regnbuesporet, såpeboblene, universet, tuten og svevebilen. GÅ UT, og hun står ved garasjeporten.

## Kjøreturen

Fra desember 2026 kjører Sofia selv. Hun hopper inn, bilen snur i lufta, og av sted går det:

- **Svinge**: en finger på skjermen, så går bilen til den siden av veien (piltastene på PC). Slipper hun, kjører bilen videre av seg selv.
- **HOPP!** (eller et trykk på bilen, eller mellomrom), og ramper som sender bilen i lufta.
- **Pepperkaker** om vinteren og jordbær om sommeren. De fyller ringen rundt **SUPER!**. Når den er full, flyr bilen med regnbue bak seg.
- **Snøhauger** (høyballer om sommeren) som bare er gøy å kjøre gjennom.
- Ingenting kan gå galt, og ingenting må gjøres: uten en finger på skjermen kommer bilen fram likevel. Noen av godbitene havner i sekken.
- Tredje gang hun flyr med SUPER, får hun **universet** bak bilen: Melkeveien over veien, stjerner, og tre planeter med ansikt som går i ring rundt bilen.

**Veiene**: alle steder har samme slags kryss (`kit.streets`): veien forbi, veien hun kommer på, og innkjørselen, i ett stykke med runde hjørner. Om vinteren
svinger hjulsporene rundt hjørnene, om sommeren er det hvite striper.

**Kjøreturen ender på stedet**: veien går rett inn til stedets egne bygninger (tegnet av den samme koden som stedet), og bilen stopper akkurat
der den står parkert når hun kommer fram. Navnet spretter opp stort, kameraet glir mykt til akkurat der stedets eget kamera vil stå, og Sofia
går ut av bildøra og bort til plassen sin. Enden av veien er tegnet helt som stedet: det samme gresset, trærne og lyktene rundt, lekeplassen,
hagen, sivet og høyballene, og sola står likt, så skyggene faller på samme måte. Så tones det over til stedet (det siste bildet av kjøreturen
fades ut over stedet), og de to bildene er nesten helt like, så det ikke blir noe hopp.

**Ingen flimring**: veien, parkeringsstripa og stedets egen plass ligger i lag én centimeter over hverandre (før lå de i samme høyde og
kjempet om hvem som skulle vises, så asfalten flimret når kameraet beveget seg). Skyggene følger Sofia i hele skygge-piksler, og sola flytter
seg i små trinn, så skyggekantene står stille i stedet for å krype og flimre.

Alt som har en pris, kan også kjøpes for stjerner i garasjen, så stjernene alltid er verdt noe.

## Kjøretøyene

Sytten stykker: bil, taxi, brannbil, traktor, barnevogn, rakett, ballong, nissens slede, andebil, badeand, katt, hund, and, gris, enhjørning, T-rex og edderkopp. De krenger i
svingene, dupper når de bremser, svinger på forhjulene, klemmes når de lander, virvler opp snø eller støv og lyser på veien når det er mørkt. Hver har sin egen godbit
i SUPER (fisk, bein, gaver, flammer …). Alt på dem henger sammen: røyktesten måler at ingen del svever løst.
Edderkoppen er svart fra den er ny.

**Katten** er en langhåret, brunstripet skogkatt, laget etter et bilde: gråbrun pels med mørke striper, gyllen krage, hvit hake, grønne øyne, dusker i ørene og en
buskete hale med mørk tupp. Det gjelder både den hun kjører og Pusen hjemme; Mons på KIWI er den samme katten i grått. Pelsen er noen tusen flate hårlokker som ligger
langs kroppen, og stripene følger malingen, så en blå katt får mørkeblå striper. De små kattene har færre og bredere lokker (`locks` i `cat-model.js`). Filen er den
samme som i Sofiatur. En katt som var lagret i den gamle oransje fargen, blir brun av seg selv.

**KIWI-lakken** har logoen på begge sidene av alle sytten, der ingenting står foran: på dørene, på siden av dyra, på vingene til anda og badeanda, bak beina på
edderkoppen og på et skilt på taket av traktoren (lasteren dekker panseret). Andebilen har i tillegg et KIWI-flagg som vaier i farta (`kiwi-paint.js`).
Røyktesten sikter på hver logo fra begge sider og måler at den er fri.

**De harde er litt gelé**: bilen, taxien, brannbilen, traktoren, barnevogna, raketten, sleden og ballongen heller utover i svingene med toppen etter, blir lange i hoppet, flate når de
lander og gynger litt før de står stille. Hjulene blir på veien og henger ned i lufta. Hvor myke de er, står i `JELLY` i `vehicle.js`.

**Såpeboblene** er klare i midten med regnbuefarger som flyter i kanten, blir blåst opp, duver oppover og sprekker i små dråper. De samme boblene kommer fra boblekrukka hos William.

## Lyset inne

Alle rommene har samme lys (`indoors.js`). Sola kommer inn av vinduet, legger seg på gulvet og flytter seg med klokka, med støv som danser i strålen. Møblene har myke skygger under seg
og på veggen bak, og det har Sofia, vennene og lekene som ruller også. Om kvelden tennes lampa i taket og rommet blir varmt. Gulvene er planker, fliser eller halm og speiler litt, vennene har
tapet, og utenfor vinduet er det sommer, snø eller stjerner. Skyggene regnes ut én gang når hun går inn, så de koster nesten ingenting mens hun leker.

## Vinter og jul

Fra desember til februar ligger det snø ute: på tak, trær, gjerder og veier, med istapper, røyk fra pipene, snømenn og snø som daler. I desember er det også juletrær
(ett inne hos Sofia), lys på husene og over veien, og en stor gave i hagen hjemme. Den åpner hun ett sted: ut kommer nissens slede, som hun kan fly med.
Årstiden kan velges for hånd i innstillingene for voksne (auto, sommer, vinter).

## Sekken og gaver

Ting hun finner, havner i sekken (🎒 øverst til høyre, med tallet på). Tingen flyr ned i sekken med ordet sitt, og det får plass til fem av hver.

| Ting | Hvor |
|---|---|
| 🌷 BLOMST | Lukt på et blomsterbed, så plukker hun en |
| 🍎 EPLE | Rist epletreet hjemme eller hos Ludvig, eller fruktkassene på KIWI |
| 🐟 FISK | Ordfisket ved Lianvannet: én fisk for hvert ord hun fisker riktig |
| 🍦 IS | Kiosken ved Lianvannet |
| 📖 BOK | Bokhylla i barnehagen |
| 🥚 EGG | Reiret i låven |
| 🍞 BRØD, 🍰 KAKE, 🥛 MELK, 🧀 OST, 🍌 BANAN, 🥕 GULROT, 🥝 KIWI | KIWI |

**Gi**: når hun snakker med en venn, kommer 🎁 GI (når det er noe i sekken). Alle sier takk; en venns favoritt gir et hjerte (én gang om dagen):
Ludvig liker blomster, kake og is, William is, banan og eple, Vilde blomster, kiwi og bøker, Pusen fisk og melk, grisen epler og gulrøtter, kyllingen brød og kake, anda brød og fisk, Fido egg og ost, Stjerne gulrøtter og epler.

**Brevet**: dagens brev sier hva vennen ønsker seg (bare ting som finnes i byen). Når brevet er lest, kommer et kort som sier hva og hvor, ønsket står
øverst i sekken, og vennen tenker på det (💭🌷) når hun er i nærheten. Gir hun vennen akkurat det, blir vennen kjempeglad: et hjerte og 3 ⭐.

## Male

Staffeliet står hjemme (i hjørnet foran til høyre) og i barnehagen. Først velger hun et ark: et blankt, eller en tegning å fargelegge (KATT, BIL, HUS,
JULETRE, SNØMANN, ENHJØRNING, BLOMSTER, FISK). Så er det tolv store farger (den siste er regnbue) på den ene siden og fire verktøy på den andre, hvert med ordet sitt:

- **PENSEL** (tre størrelser), **FYLL** 🪣 (ett trykk farger et helt felt), **STEMPEL** (⭐ ❤️ 🌸 ☀️ 🐥 🚗 🦄 🎄, kan dras på plass før hun slipper) og **VISK**.
- Strekene i tegningen ligger øverst, så hun kan ikke male dem bort.
- **ANGRE** tar bort det siste, om igjen og om igjen, også et nytt ark. Krysset lagrer bildet, akkurat som FERDIG; bare et tomt ark blir kastet.
- Hver finger tegner sin egen strek, og en hånd som hviler på skjermen, tegner ingenting.

De fem siste bildene lagres og henger i rammer på veggen over senga hjemme, tre over to, det nyeste først (en tom ramme sier MAL!, og et trykk på
den minner om staffeliet). Trykk på et bilde for å se det stort: ✓ BEHOLD eller 🗑️ FJERN (da tas det ned, og de andre rykker opp). Det nyeste står også på staffeliene.
Mens hun maler, går klokka i spillet bare en firedel så fort, så et bilde ikke spiser opp ettermiddagen (og verden bak arket tegnes ikke imens,
så penselen går lett).

## Pianoet

Hos Vilde står et piano med en krakk. Trykk SPILLE: Sofia setter seg, og et tastatur kommer opp nederst på skjermen, med åtte hvite tangenter
(C til C, hver med sin fargeprikk) og fem svarte, og ekte pianolyd. Dra fingeren over tangentene for å spille mange etter hverandre. 🎵 SANG
lyser opp neste tangent i «Bæ, bæ, lille lam», så hun kan spille den selv; til slutt blir det applaus. Hendene hennes slår an tangentene.

## Barnevogna

Dukkevogna hos Vilde kan trilles: TRILLE, og den ruller foran henne dit hun går (SLIPP for å slippe). Når hun har trillet 35 meter til sammen,
sier Vilde at hun er flink, og bilen kan bli en barnevogn: en stor gammeldags barnevogn med kurv, kalesje, store eikehjul og håndtak, rosa som
standard, der Sofia sitter i kurven når hun kjører. Den står i garasjen sammen med de andre.

## Boomboxen

En belønning på 12 ⭐: en rosa boombox dukker opp hjemme, på gulvet under vinduet. Trykk MUSIKK, så spiller den en funky låt (laget i spillet med
Web Audio: 112 slag i minuttet, ekte skarptromme, klapp og hi-hat, slap-bass, akkordstøt og en liten synth-melodi i E), helt til hun legger seg, også når hun
kjører andre steder. Mens den spiller, gjør alle squish-bounce i takt: Sofia, vennene, dyrene og bilen klemmes flate og brede på slaget (nesten halvparten så
høye og halvparten bredere), og fjærer så tilbake som gelé: lange og tynne i hoppet (en tredjedel høyere og smalere), så litt lave, litt høye, til det dør ut før neste
slag. De svaier, og personene pumper armene (bilen bouncer litt mindre). Høyttalerne pumper og lysene hopper. STOPP slår den av. Den følger voksen-innstillingen
for musikk (uten lyd danser de likevel), og bakgrunnsmusikken hviler mens den spiller.

## Traktoren

En egen traktor (store bakhjul med mønster, panser med grill og lys, førerhus med vinduer, eksos som puffer) står på Bondegården. Gir hun dyra mat to
ganger, blir den hennes og kan velges som «Kjør som» i garasjen (eller kjøpes for 70 ⭐). Den tuter med motoren.

## Mat og PEG

Som i de andre spillene sitter Sofia ved bordet når hun spiser. Hjemme er det et rundt bord med fire stoler. Hennes stol står bakerst, så ansiktet
hennes vises, og vennene som er med, tar de andre stolene (Ludvig, William og Vilde spiser det samme, kjæledyrene får en skål). Kameraet glir inn over bordet.

Er det flere enn tre venner med, sitter barna, og resten er publikum: de står i en halvring rundt bordet med hvert sitt stripete popkornbeger (Stjerne har
sitt på en krakk). Popkornet spretter opp i munnen på dem mens de ser på, og for hver bit Sofia tar, hopper de, snurrer og jubler. «Heia, Sofia!» Når
tallerkenen er tom, danser alle. Det samme publikummet heier når hun har PEG.

- **SPISE** (bordet): hun setter seg, leser menyen (bare ord: PIZZA, BURGER, SUSHI, EGG) og får maten servert. Hvert trykk er én bit: hånden tar et
  stykke (eller skjea med egg), fører det til munnen, og hun tygger. Fem biter, så «Takk for maten!».
- **PEG** (sekken ved stolen hennes) er et eget måltid, ikke en måte å spise maten fra bordet på: hun setter seg, slangen går fra sekken rundt
  til knappen på magen, lampa på pumpa blinker gult til hun trykker START, så er den grønn og maten renner i slangen, og den piper når den er ferdig.

Begge gir vennene ved bordet et hjerte (én gang om dagen).

**Fly til …** (laget på nytt 28. november 2026): planetene er tydelig forskjellige (farge, ringer, prikker, striper, en egen måne, stor eller
liten), og setningen sier hva hun skal se etter, så det er lesingen som gir svaret, ikke å kunne planetene. Korte fargeord først, så kjennetegn,
så begge deler, der feil planeter deler fargen eller kjennetegnet. Riktig svar sender raketten fra bunnen opp til planeten, og noen som bor der
sier hei.

## Lesing og skriving uten gjetting

Ordspillene er laget slik at det ikke lønner seg å trykke på alt til noe blir riktig:

- **Hun må lese selv.** Stemmen stiller spørsmålet, men sier aldri ordet svaret henger på før hun har svart, og aldri valgene. Et ord hun skal
  *skrive* eller *finne* (tavla, isen, ordfisket) blir sagt, som i en diktat: bildet viser det allerede, men bokstavene må hun finne selv.
- **Svarene er bilder, eller ord som ligner** (ØRN/ØRE/ØYE, HUS/MUS), så første bokstav alene ikke holder.
- **Tenkepause etter feil**: knappene hviler 1,6 sekunder (lenger for hver feil på rad) mens en venn tenker.
- **2 ⭐ for riktig første gang, 1 ⭐ andre gang, ingen etter to feil**: da vises svaret, og en ny oppgave kommer.
- **Spørsmålene har stemme** (lesehjelpen: på som standard, kan slås av for voksne, «Lesehjelp: les spørsmålene og samtalene høyt»): iPadens norske
  stemme spør «Hva står på lista? Les, og finn varene!», «Hva sier Ludvig? Les ordet!», «Hvor mange ganger skal dere hoppe?», «Hvilken farge skal
  blomsten ha?», «Hvem er sulten, og hva vil dyret ha?», «Hvor skal raketten?», «Hvem skrev brevet?» og «Hvor står det REV?» (bildet av reven står
  der). 🔊 øverst spør igjen. Ordet på lista, på skiltet eller i brevet sier den ikke. **Når hun har svart**, leses ordet høyt, så hun hører hva hun
  leste; etter to feil leses fasiten. Når hun skriver, leses hver bokstav hun trykker, og på isen hver bokstav hun skøyter til. Røyktesten
  (`aloud`) hører etter i alle spillene at spørsmålet blir stilt og at svaret ikke blir røpet.
- **Vennene høres når de spør om noe** («Kan jeg bli med deg hjem og spise?»), og det samme gjør «Hvor skal vi?» og «Hva vil du spise?». I mobilen
  leses det vennen sier høyt («Hei! Det er William!», «Jeg kommer!»), i en stemme som ligner litt på vennens.
- **Alle skriveord har tre bokstaver** (SOL, BIL, APE, HUS …), både på tavla i barnehagen og i skøyteordene i ishallen: hun har så vidt begynt å skrive. 33 slike ord har bilde.
- **Skriving sjekkes først når hele ordet er skrevet** og hun trykker FERDIG ✓. Et ekte tastatur virker også (PC, eller iPad med tastatur): alle bokstaver A–Å, ⌫ for å viske ut og Enter for FERDIG. Det kan skrive bokstaver som ikke står på skjermen, så det gjør oppgaven vanskeligere, aldri lettere. Da blir riktige bokstaver grønne og feil røde, og hun får ett forsøk til på de røde. Ingen bokstav-for-bokstav-gjetting. Tastaturet vokser: først ordets bokstaver og noen få andre, så flere, så hele alfabetet.
- **Tre ord per spill**: hvert ordspill er ferdig etter tre ord (brevet har to spørsmål).
- **Ordene vokser med henne**: tre bokstaver først, så fire, fem og seks når hun får dem riktig første gang. Ord hun har bommet på, kommer oftere igjen.
- På skøytebanen gjør feil bokstav at hun sklir og faller, og bokstaven glir unna (står den inntil vantet, glir den innover isen i stedet).
- Fiskene i ordfisket er ordentlige fisker med ordet på siden, store nok for små fingre; den hun fanger, hopper opp til bildet. William teller høyt mens de hopper.

## Døgnet og tannpuss-streaken

- Dagen går fra 07:00 til 21:00 på 15 minutter (kan endres for voksne). Kl. 19:30 kommer «Det er kveld». Kl. 21:00 er det natt: alle sover, stedene er stengt, og bare HJEM er åpent i bilen.
- **Tannpuss morgen og kveld** (Sofiaturs tannpusslek, men raskere: hver tann blir ren omtrent fire ganger så fort, børsten når tennene ved siden av også, og smilet til slutt er kort. Alle tennene må fortsatt pusses, også de bakerste). Hun kan ikke sette seg fast: etter åtte sekunder begynner skummet å hjelpe, mer og mer jo lenger hun pusser, og til slutt blir tennene rene uansett hvor hun pusser. En tann som ikke er ferdig, ser alltid gul ut, og de tre siste får ring og pil. Morgenpussen må gjøres før klokka 10, kveldspussen teller fra 18:00 og må gjøres før hun legger seg. Hver puss som teller, øker streaken (🪥 øverst, og stjerner på tannpusskartet på veggen hjemme). Knappen blinker når det er tid for tannpuss.
- **Premier**: 10 på rad gir T-rexen (store, rene tenner), 20 gir ballongen, 30 svevebilen, deretter 10 ⭐ for hver tiende. Fra 10 på rad har hun krone 👑 på streaken.
- **Glemmer hun det**, er tapet tydelig: streaken går til 0 med en trist melodi og et eget kort, kronen forsvinner, og en liten grønn bakterie 🦠 følger etter henne overalt til hun pusser tennene igjen.
- Senga: om dagen hopper hun i den. Fra kl. 19 legger hun seg under dyna, sier god natt, og kameraet glir inn mot senga. Z-er stiger fra puta, og en drømmeboble åpner seg over henne (drømmen fra Sofiatur, `dream.js`): bilen hennes, en regnbue, vennene hun har møtt og det hun har låst opp, tre om gangen, og en komet nå og da. Trykk på noe i drømmen for å høre navnet. «☀️ STÅ OPP» (eller ett minutt) gir en ny dag. Før hun legger seg, vinker Ludvig, William og Vilde god natt og går ut døra, hjem til seg selv (stemmen sier hvem som går). Kjæledyrene legger seg på gulvet og sover over. Om morgenen sier stemmen at vennene er hjemme, og at hun kan hente dem eller ringe.

## Fullskjerm

Knappen med fire hjørner (øverst til høyre, og på startskjermen) gjør spillet fullskjerm, og tilbake igjen. På iPad og PC brukes nettleserens
fullskjerm. Der den ikke finnes (iPhone), forteller knappen hvordan man legger spillet på Hjem-skjermen (Del ⬆️, «Legg til på Hjem-skjerm»),
som åpner det i fullskjerm. Kjører spillet fra Hjem-skjermen, er knappen borte.

## Lyd og musikk

Lydene er ekte opptak: 121 små lydfiler (alle CC0, fri bruk, kilder i `src/sounds/SOURCES.md`) som ligger inne i `index.html`. `samples.js` pakker dem ut når
Sofia trykker START. Er en lyd ikke klar ennå, spilles en som lages i spillet med Web Audio.

**Musikk for hvert sted** (`score.js`), spilt på ekte instrumenter, som tones over når hun bytter sted, og er litt mykere og dempet innendørs. Hvert sted
har sin egen melodi. Om jula kommer en julesang først, og så byttes de på:

| Sted | Låt | Julesang |
|---|---|---|
| Hjem | Piano og klokkespill over myke akkorder | *O Tannenbaum* |
| KIWI | Marimba med gående bass, klapp og shaker | *Deck the Halls* |
| Barnehagen | Xylofon og blokkfløyte, knips og klapp | Refrenget i *Jingle Bells* |
| Ludvig | Glad synth-pop med pulserende bass | |
| William | Sprettende xylofon, trampolinemusikk | Refrenget i *Jingle Bells* |
| Vilde | Håndbjeller over harpe, rolig og søtt | *Glade jul* |
| Lianvannet | Blokkfløyte over harpe, rolig | |
| Bondegården | Strengelek og munnspill med «bom-tsjikk»-bass | *Deck the Halls* |
| Ishallen | Skøytevals i 3/4 med klokkespill og triangel | *We Wish You a Merry Christmas* |
| Rakettbasen | Romsynth med arpeggio og ekko, i moll | |
| Kjøreturen | Drivende reiselåt på okarina | Hele *Jingle Bells* |
| Natta | En dempet, langsom nattlåt | *Glade jul* |

Boomboxen tar over når den spiller.

**Tut** (`main.js`, `HONK`): alt hun kjører har sitt eget. Bilen tuter, taxien litt dypere, brannbilen har sirene, traktoren et gammelt horn, sleden bjeller, badeanda piper,
andebilen er en hel flokk, og barnevogna ler. Enhjørningen, T-rexen, dyrene, raketten og ballongen har lydene fra Sofiatur.

**Lyden av veien og stedene** (`ambience.js`): på veien hører hun det hun kjører. Bilen summer, traktoren dunker, enhjørningen galopperer, sleden ringler og T-rexen tramper, og
lyden følger farten. Stedene har litt lyd rundt seg: vind, fugler, bølger på Lianvannet, dyrene på gården og barn i barnehagen.

**Lydeffekter** (`audio.js`): et lite rom og en kompressor gir varme og jevnt nivå, og hver lyd varierer litt så den ikke blir mas. Dører, plask, tannpuss, kassa på KIWI,
snøen som knirker under skoene, skøyter på isen, latter, jubel og applaus. Dyrene har ekte stemmer, både vennene og dyrene på gården. Ingen lyd røper svaret i
en leseoppgave.

## For voksne

🎒 øverst til høyre åpner sekken (ting, venner, samling, steder). Innstillingene for voksne ligger ikke i sekken, der Sofia ville funnet dem: de åpnes med den lille knappen ⚙️ For voksne nede i hjørnet på startskjermen, eller midt i spillet ved å holde fingeren på klokka i tre sekunder (den får en gul ring mens du holder). Der er dagens lengde, musikk, lyd, stemme, ordlengde for lesing (skriveordene er alltid på tre bokstaver, se under), «Hopp til kveld», og nullstilling (låst bak et gangestykke). Der står også hvor mange ord hun har fått riktig på første forsøk.

Fremgangen lagres på enheten (`localStorage`, nøkkel `sofiaby.v1`).

## Bygging og testing

`index.html` er hele spillet i én fil (ca. 3,5 MB, med Three.js og lydene innebygd). Den kan åpnes direkte i en nettleser og trenger ingen server, installasjon eller CDN. Vercel serverer den som den er, uten byggesteg (`vercel.json`).

Kildene ligger i `src/`, og `node build.mjs` (Node 18+, ingen avhengigheter) setter dem sammen til `index.html`:

- `src/shell.html`: siden og stilene.
- `src/vendor/three.min.js`: Three.js 0.170 (MIT, `THREE-LICENSE.txt`).
- `src/models/`: modellene fra Sofiatur.
- `src/game/`: spillet. `engine.js` (verden, kamera, gange, trykk og animasjoner), `look.js` (lys gjennom døgnet), `indoors.js` (lys og skygger i rommene), `props.js` (hus, trær, skilt, KIWI-butikken), `samples.js` (opptakene), `audio.js` (lydeffekter og stemme), `score.js` (musikken), `ambience.js` (lyden av veien og stedene), `actors.js` (figurene, å sitte, følget), `ui.js` (bobler, knapper, kort), `interact.js` (alt som kan trykkes på), `minigames.js` (reglene mot gjetting), `games-read.js` og `games-write.js` (spillene), `home.js`, `places.js` og `interiors.js` (stedene og innsiden av dem), `home-house.js` (huset hennes: gavlen, verandaene, inngangen og garasjen), `garage-view.js` (det en ser av garasjen fra innkjørselen), `meal.js` (bordet og PEG), `drive.js` (kjøreturen), `vehicle.js` (bilen og alt den kan være), `kiwi-paint.js` (KIWI-skiltene og flagget), `fx.js` (alt smått som flyr rundt), `season.js` (vinter og jul), `batch.js` (slår sammen former så iPaden får færre å tegne), `main.js` (døgnet, streaken, venner, garasjen).
- `src/sounds/`: tutelydene fra Sofiatur, lydeffektene og instrumentene (CC0, kilder i `SOURCES.md`).

`node tests/smoke.cjs` kjører en røyktest i Chromium med Playwright: alle stedene og alle innsidene, alle tingene som kan trykkes på (hver eneste en, på hvert sted), en dør inn og ut, et ekte trykk på en benk, at hun går rundt kjøkkenbordet til den andre siden, et måltid ved bordet og et PEG-måltid, garasjen (at porten er tett når den er lukket, ruller opp før hun går inn og ned igjen bak henne, kjøpe katten for stjerner og velge bilen igjen), at to feil i ordfisket gir null stjerner, at skriving først sjekkes etter FERDIG, skriving med ekte tastatur, tannpuss på mange måter (også bare én tann), morgenpuss, leggetid med drøm og en natt uten kveldspuss (streaken brytes), at alle kjøretøyene henger sammen og viser KIWI-logoen på begge sider, at de harde gynger og står stille igjen med hjulene på veien, boblene og universet, skyggene og lampa i rommene, julegaven, andeflokken hele veien fra KVAKK til andebilen og badeanda, at spørsmålene blir lest høyt uten å røpe svaret, alle stedene om sommeren, at alle lydene kan spilles og alt hun kjører har tut og veilyd, og en kjøretur til KIWI der hun svinger, hopper og flyr, og der kortet for første besøk kan trykkes bort, og at innstillingene for voksne åpnes fra startskjermen og ved å holde klokka, men ikke fra sekken. Skjermbilder havner i `tests/shots/`.

Ikke testet på en ekte iPad ennå: ytelse, iPadens norske stemme og lydene er bare sjekket i en nettleser på PC. Lydene og musikken er valgt og målt med verktøy, ikke hørt gjennom.
