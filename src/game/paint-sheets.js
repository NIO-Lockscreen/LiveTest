// Drawings to colour in (22 December 2026): outlines on a sheet, drawn with a few shapes each. Every shape is closed, so one tap with the
// bucket fills it, and the lines lie on a layer of their own over the paint (paint.js), so no brush can cover them.
// A shape first wipes out the lines behind it and is then outlined, so things can be drawn from the back to the front.
export const SHEET_W = 1200;
export const SHEET_H = 900;

function pen(q) {
  q.lineWidth = 11; q.lineCap = q.lineJoin = 'round'; q.strokeStyle = '#2b2430'; q.fillStyle = '#000';
  const done = (hollow = true) => { if (hollow) { q.save(); q.globalCompositeOperation = 'destination-out'; q.fill(); q.restore(); } q.stroke(); };
  const P = {
    oval: (x, y, rx, ry = rx, rot = 0) => { q.beginPath(); q.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); done(); return P; },
    poly: (...p) => { q.beginPath(); p.forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo'](x, y)); q.closePath(); done(); return P; },
    box: (x, y, w, h, r = 0) => { q.beginPath(); q.roundRect ? q.roundRect(x, y, w, h, r) : q.rect(x, y, w, h); done(); return P; },
    path: d => { const p = new Path2D(d); q.save(); q.globalCompositeOperation = 'destination-out'; q.fill(p); q.restore(); q.stroke(p); return P; },
    line: d => { q.stroke(new Path2D(d)); return P; },
    dot: (x, y, r = 13) => { q.save(); q.fillStyle = '#2b2430'; q.beginPath(); q.arc(x, y, r, 0, Math.PI * 2); q.fill(); q.restore(); return P; },
  };
  return P;
}
const starPoints = (x, y, r, k = .45) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * k : r; return [x + Math.cos(a) * d, y + Math.sin(a) * d]; });

export const SHEETS = [
  { id: 'katt', name: 'KATT', draw(q) {
    pen(q).path('M780 700C980 760 1040 560 940 470C900 430 840 480 880 520C940 580 880 660 780 620Z')
      .oval(600, 660, 220, 190).oval(500, 820, 80, 44).oval(700, 820, 80, 44).oval(600, 690, 110, 120)
      .poly([400, 330], [410, 110], [560, 215]).poly([800, 330], [790, 110], [640, 215])
      .oval(600, 350, 235, 195).oval(515, 330, 42, 52).oval(685, 330, 42, 52).dot(515, 340, 22).dot(685, 340, 22)
      .poly([570, 405], [630, 405], [600, 440]).line('M600 440C600 480 550 490 530 465M600 440C600 480 650 490 670 465M430 400L290 375M430 430L290 445M770 400L910 375M770 430L910 445');
  } },
  { id: 'bil', name: 'BIL', draw(q) {
    pen(q).line('M60 770H1140').path('M330 420L440 240Q455 215 490 215H760Q795 215 820 245L930 420Z').poly([400, 410], [475, 285], [600, 285], [600, 410]).poly([640, 410], [640, 285], [770, 285], [850, 410])
      .path('M170 660V500Q170 420 260 420H960Q1060 430 1060 530V660Q1060 690 1030 690H200Q170 690 170 660Z').box(150, 600, 70, 50, 18).box(1010, 600, 70, 50, 18)
      .oval(1010, 505, 34).oval(215, 505, 26, 30).oval(360, 690, 105).oval(360, 690, 48).oval(860, 690, 105).oval(860, 690, 48).box(560, 480, 80, 26, 12)
      .oval(980, 150, 85).line('M980 30V8M1100 150H1122M1065 65L1082 48M895 65L878 48');
  } },
  { id: 'hus', name: 'HUS', draw(q) {
    pen(q).line('M40 800H1160').oval(1010, 180, 90).box(760, 170, 90, 180).poly([250, 400], [600, 120], [950, 400]).box(310, 400, 580, 400)
      .box(530, 540, 140, 260).dot(645, 680, 11).box(370, 480, 110, 120).line('M425 480V600M370 540H480').box(720, 480, 110, 120).line('M775 480V600M720 540H830').oval(600, 290, 48)
      .box(130, 600, 46, 200).oval(153, 520, 105, 120).oval(1010, 730, 70).oval(1090, 750, 55, 50);
  } },
  { id: 'juletre', name: 'JULETRE', draw(q) {
    pen(q).box(555, 740, 90, 110).poly([600, 430], [320, 750], [880, 750]).poly([600, 280], [370, 560], [830, 560]).poly([600, 130], [430, 380], [770, 380]).poly(...starPoints(600, 110, 80))
      .oval(540, 330, 28).oval(660, 330, 28).oval(480, 500, 32).oval(600, 480, 32).oval(720, 500, 32).oval(430, 690, 34).oval(545, 665, 34).oval(660, 670, 34).oval(770, 690, 34)
      .box(130, 670, 200, 170, 10).box(210, 670, 40, 170).oval(195, 640, 38, 26, .5).oval(265, 640, 38, 26, -.5).box(900, 700, 160, 140, 10).box(963, 700, 34, 140).oval(950, 676, 32, 22, .5).oval(1010, 676, 32, 22, -.5);
  } },
  { id: 'snomann', name: 'SNØMANN', draw(q) {
    pen(q).line('M60 830H1140M430 500L240 380M285 408L230 440M770 500L960 380M915 408L970 440').oval(600, 690, 205, 160).oval(600, 460, 155, 130).oval(600, 270, 118, 110)
      .box(510, 60, 180, 130, 10).box(450, 170, 300, 38, 16).box(510, 130, 180, 38).dot(560, 250, 15).dot(640, 250, 15).poly([600, 275], [740, 300], [600, 312]).line('M555 325Q600 355 640 330')
      .path('M480 350Q600 420 720 350L730 395Q600 465 470 395Z').path('M660 400L740 390L770 540L690 550Z').oval(600, 500, 17).oval(600, 640, 17).oval(600, 720, 17)
      .oval(180, 160, 24).oval(320, 90, 20).oval(1000, 130, 26).oval(880, 70, 18).oval(1060, 270, 20).oval(130, 300, 18);
  } },
  { id: 'enhjorning', name: 'ENHJØRNING', draw(q) {
    pen(q).path('M250 520C120 500 110 700 190 780C230 720 250 680 290 620Z').box(340, 600, 70, 220, 24).box(450, 620, 70, 210, 24).box(660, 620, 70, 210, 24).box(760, 600, 70, 220, 24)
      .oval(570, 540, 310, 165).path('M720 480C730 330 760 270 830 220L960 330C930 420 900 500 850 560Z').path('M960 330C1040 340 1080 380 1070 420C1050 460 960 450 910 420Z').oval(870, 290, 125, 100, .35)
      .poly([870, 200], [990, 40], [930, 225]).line('M893 168L950 185M925 122L968 140').poly([800, 215], [790, 120], [860, 195]).dot(900, 280, 17).line('M1020 420Q1000 440 975 430')
      .path('M810 200C700 190 650 270 690 330C620 340 610 430 680 460C650 500 690 550 740 530C730 440 750 330 830 250Z').poly(...starPoints(470, 530, 62)).oval(620, 600, 34);
  } },
  { id: 'blomst', name: 'BLOMSTER', draw(q) {
    const P = pen(q); P.line('M600 480V860M260 600V860M940 600V860');
    P.path('M600 760C500 640 430 700 420 720C470 790 540 800 600 760Z').path('M600 700C700 580 780 640 790 660C730 740 660 750 600 700Z');
    for (const [x, y, r, n] of [[600, 320, 105, 6], [260, 520, 66, 5], [940, 520, 66, 5]]) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 - Math.PI / 2; P.oval(x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25, r * .82, r * .56, a); } P.oval(x, y, r * .72); }
    P.line('M40 862H1160').oval(980, 170, 52, 70, -.6).oval(1080, 170, 52, 70, .6).oval(1000, 260, 36, 46, -.5).oval(1062, 260, 36, 46, .5).oval(1030, 215, 17, 75).line('M1024 142Q1000 100 975 105M1036 142Q1060 100 1085 105');
  } },
  { id: 'fisk', name: 'FISK', draw(q) {
    pen(q).poly([300, 450], [90, 270], [90, 630]).path('M480 260Q600 90 780 250Z').path('M520 640Q600 790 720 640Z').oval(640, 450, 370, 220).line('M820 270Q720 450 820 630').oval(880, 380, 48).dot(892, 384, 22).line('M985 500Q940 540 890 520')
      .path('M560 450C620 370 720 400 740 450C720 510 620 540 560 450Z').line('M420 360Q460 400 420 440M420 460Q460 500 420 540M500 320Q540 360 500 400').oval(1080, 250, 34).oval(1130, 150, 24).oval(1050, 130, 17)
      .path('M180 860C140 780 230 760 190 680C260 740 220 800 250 860Z').path('M1000 860C960 780 1040 740 1010 670C1090 730 1050 800 1080 860Z').line('M60 862H1140');
  } },
];
