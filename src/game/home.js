// Home: Herlofsons veg 3A, as the car game draws it (dark brown timber, a charcoal gable roof, white trims, a garage, a stone wall and
// a planted slope), with the car in the drive, the mailbox by the road, and Pusen the cat. Inside: the bed, the bathroom basin with
// the toothbrush, the kitchen table, and the tooth-brushing chart on the wall that fills with stars as the streak grows.
import { el, clamp, wait, pick } from './util.js';

export const HOME = {
  id: 'hjem', name: 'HJEM', emoji: '🏠', blurb: 'Huset, bilen og postkassen', open: () => true, lockText: () => '',
  build(ctx) {
    const { T, kit, group } = ctx;
    kit.ground(group, { w: 140, d: 140, color: '#86c266', color2: '#a2d27b', seed: 3 });
    // The road in front, the drive up to the garage, and a path to the door.
    kit.path(group, [[-60, 13], [60, 13]], { w: 6, color: '#70757a' });
    kit.path(group, [[6.5, 12], [6.5, -1]], { w: 4.2, color: '#b5ab9c' });
    kit.path(group, [[0, -2], [0, 3], [4.5, 4]], { w: 1.6, color: '#e2cfa3' });
    const H = kit.house(group, { x: 0, z: -6.2, w: 9, d: 6.5, h: 3.4, wall: '#5a3d2b', roof: '#585d66', trim: '#fbf7ee', door: '#2a2f33', windows: 2, roofH: 2.1 });
    ctx.wall(-4.5, -9.45, 4.5, -2.95);
    // The garage beside the house, with a grey door that rolls up.
    const garage = kit.house(group, { x: 7.2, z: -6.4, w: 4.6, d: 6, h: 2.8, wall: '#5a3d2b', roof: '#585d66', windows: 0, chimney: false, roofH: 1.2 });
    kit.box(3.4, 2.3, .1, '#8d9399', 7.2, 0, -3.35, group); for (let i = 0; i < 6; i++) kit.box(3.4, .04, .12, '#71777d', 7.2, .3 + i * .36, -3.33, group);
    ctx.wall(4.9, -9.4, 9.5, -3.3); void garage;
    // The stone wall along the road, with the planted slope above it.
    for (let x = -13; x <= 13; x += .9) if (x < 3.8 || x > 9.2) { kit.mesh(kit.G.ico, kit.mat('#9b968d', { flat: true }), x, .35, 10.2, .55, .4, .4, group); }
    ctx.wall(-14, 9.9, 3.8, 10.6); ctx.wall(9.2, 9.9, 14, 10.6);
    for (const [x, z] of [[-10, 8.3], [-7, 8.6], [-4, 8.2], [-1, 8.5], [11, 8.4]]) kit.flowers(group, x, z, 7, 1.1, x);
    kit.bush(group, -12, 7.5, 1.2); kit.bush(group, 12.5, 7.8, 1); kit.bush(group, -5.8, -2.4, .9, '#4e9a46');
    // Garden: an apple tree, a bench, flowers by the door.
    kit.tree(group, -9, 1, { kind: 'apple', s: 1.25 }); ctx.collide(-9, 1, .6);
    kit.bench(group, -6.5, 3.5, .4); ctx.collide(-6.5, 3.5, 1);
    kit.flowers(group, -2.4, -2.2, 6, .6, 2); kit.flowers(group, 2.4, -2.2, 6, .6, 5);
    // Trees round the edge (spruce and birch, as on Byåsen).
    for (let i = 0; i < 18; i++) { const x = -15 + i * 1.8; kit.tree(group, x + (i % 2) * .6, -12 - (i % 3), { kind: i % 3 ? 'spruce' : 'birch', s: 1.3 + (i % 4) * .15 }); }
    for (const z of [-8, -3, 2, 6]) { kit.tree(group, -15.5, z, { kind: 'spruce', s: 1.4 }); kit.tree(group, 15.5, z + 1, { kind: z % 2 ? 'birch' : 'spruce', s: 1.3 }); }
    kit.lampPost(group, -13, 4); kit.lampPost(group, 12.6, 0);
    // The mailbox by the road; its flag is up when there is a letter.
    const mb = kit.mailbox(group, -3.2, 9.3, 0); ctx.collide(-3.2, 9.3, .4);
    ctx.thing({ id: 'post', x: -3.2, z: 9.3, r: 2, h: 1.6, sign: 'POSTKASSE', emoji: '💌', label: 'POST', cls: 'pink', action: () => GAME.mailbox() });
    ctx.thing({ id: 'door', x: H.door.x, z: H.door.z - .4, r: 1.8, h: 2.4, sign: 'DØR', emoji: '🚪', label: 'GÅ INN', cls: 'sky', action: () => GAME.goInside() });
    ctx.thing({ id: 'garage', x: 7.2, z: -2.6, r: 2.2, h: 2.6, sign: 'GARASJE', emoji: '🔧', label: 'GARASJE', cls: 'mint', action: () => GAME.garage() });
    // Pusen the cat lives here.
    if (!SAVE.party.includes('pusen')) ctx.npc('pusen', -3.5, 0, { wander: 3.5, talk: n => GAME.talkFriend('pusen', n) });
    return {
      spawn: { x: 0, z: -1.6, heading: Math.PI }, bounds: { x0: -14, x1: 14, z0: -10, z1: 9.6 }, car: { x: 6.5, z: 2.2, heading: 0 },
      camera: { dist: 14.5, height: 11.5 },
      update(dt, time) { mb.flag.rotation.z = GAME.hasLetter?.() ? 0 : -Math.PI / 2; },
    };
  },
};

// Inside the house. One cosy room seen from the front, the front wall left out (as a doll's house).
export const HOUSE = {
  id: 'huset', name: 'HJEMME', interior: true,
  build(ctx) {
    const { T, kit, group } = ctx;
    const W = 14, D = 9;
    kit.box(W, .1, D, kit.mat('#c99a6b', { rough: .8 }), 0, -.1, 0, group);
    for (let x = -W / 2 + .4; x < W / 2; x += .8) kit.box(.02, .012, D, '#b5875a', x, 0, 0, group);
    kit.box(W, 4, .2, '#f6e7d2', 0, 0, -D / 2, group); kit.box(.2, 4, D * .55, '#f3dcc6', -W / 2, 0, -D * .225, group); kit.box(.2, 4, D * .55, '#f3dcc6', W / 2, 0, -D * .225, group);
    kit.box(.2, 1.1, D * .45, '#f3dcc6', -W / 2, 0, D * .275, group); kit.box(.2, 1.1, D * .45, '#f3dcc6', W / 2, 0, D * .275, group);
    kit.box(W, .3, .25, '#fbf7ee', 0, 0, -D / 2 + .12, group);
    ctx.wall(-W / 2, -D / 2 - 1, W / 2, -D / 2 + .25); ctx.wall(-W / 2 - 1, -D / 2, -W / 2 + .25, D / 2); ctx.wall(W / 2 - .25, -D / 2, W / 2 + 1, D / 2);
    // The window, showing the sky outside (its colour follows the day).
    const sky = new T.MeshBasicMaterial({ color: '#9fd4ff' });
    kit.box(2.6, 1.8, .12, '#fbf7ee', 0, 1.4, -D / 2 + .1, group); const win = kit.mesh(new T.PlaneGeometry(2.3, 1.5), sky, 0, 2.3, -D / 2 + .18, 1, 1, 1, group, false);
    kit.box(.08, 1.5, .1, '#fbf7ee', 0, 1.55, -D / 2 + .2, group);
    const moon = kit.mesh(kit.G.sph, new T.MeshBasicMaterial({ color: '#fff6cc' }), .6, 2.6, -D / 2 + .2, .16, .16, .02, group, false);
    // The bed, back left: a frame, mattress, a pink duvet and a pillow.
    const bed = new T.Group(); bed.position.set(-4.6, 0, -2.9); group.add(bed);
    kit.box(2.2, .45, 3.4, '#a0683f', 0, 0, 0, bed); kit.box(2.3, 1.3, .2, '#a0683f', 0, 0, -1.7, bed); kit.box(2.1, .3, 3.2, '#ffffff', 0, .45, 0, bed);
    const duvet = kit.box(2.14, .22, 2.2, '#f48fb1', 0, .72, .5, bed); kit.box(1.3, .25, .7, '#fffdf6', 0, .78, -1.15, bed);
    ctx.wall(-5.8, -4.6, -3.4, -1.1);
    ctx.thing({ id: 'bed', x: -4.6, z: -.6, r: 2.2, h: 1.4, sign: 'SENG', emoji: '🛏️', label: () => GAME.isEvening() ? 'SOVE' : 'HOPPE', cls: 'sky', action: () => GAME.bed() });
    // The bathroom corner, back right: a basin, a mirror and a cup with the toothbrush.
    kit.box(2.8, .05, 2.4, '#d8eef5', 4.9, 0, -3.1, group);
    kit.box(1.4, .9, .8, '#fbf7ee', 4.9, 0, -4, group); kit.box(1.1, .12, .6, '#e6f3f7', 4.9, .9, -4, group);
    kit.box(1.3, 1.3, .06, '#fbf7ee', 4.9, 1.65, -4.4, group); kit.box(1.1, 1.1, .07, kit.mat('#dff3fb', { rough: .05 }), 4.9, 1.75, -4.38, group);
    kit.cyl(.12, .3, '#7fd1c7', 5.4, 1, -4, group); kit.cyl(.025, .45, '#f48fb1', 5.38, 1.1, -4, group); kit.cyl(.03, .35, '#ffd34d', 5.45, 1.1, -3.98, group);
    ctx.wall(4, -4.6, 5.8, -3.5);
    ctx.thing({ id: 'brush', x: 4.9, z: -2.8, r: 2, h: 1.6, sign: 'TANNBØRSTE', emoji: '🪥', label: 'PUSS TENNER', cls: 'mint', action: () => GAME.brush() });
    // The tooth-brushing chart on the back wall: one star for each brushing in the streak (ten places).
    const chartC = document.createElement('canvas'); chartC.width = 512; chartC.height = 256; const chartT = new T.CanvasTexture(chartC); chartT.colorSpace = T.SRGBColorSpace;
    const chart = kit.mesh(new T.PlaneGeometry(2.4, 1.2), new T.MeshBasicMaterial({ map: chartT }), 2.6, 2.4, -D / 2 + .13, 1, 1, 1, group, false);
    let chartKey = '';
    function drawChart() {
      const n = SAVE.streak, key = n + '|' + SAVE.germ; if (key === chartKey) return; chartKey = key;
      const q = chartC.getContext('2d'); q.fillStyle = '#fffdf6'; q.fillRect(0, 0, 512, 256); q.strokeStyle = '#f48fb1'; q.lineWidth = 12; q.strokeRect(6, 6, 500, 244);
      q.fillStyle = '#5b4332'; q.font = '900 40px ui-rounded, sans-serif'; q.textAlign = 'center'; q.fillText('TANNPUSS', 256, 56);
      const inRow = n % 10, full = Math.floor(n / 10);
      for (let i = 0; i < 10; i++) { const x = 52 + (i % 5) * 102, y = 116 + Math.floor(i / 5) * 78; q.font = '52px sans-serif'; q.globalAlpha = i < inRow || (inRow === 0 && n > 0) ? 1 : .18; q.fillText('⭐', x, y + 18); }
      q.globalAlpha = 1; if (full) { q.font = '900 26px ui-rounded, sans-serif'; q.fillText('🏆 × ' + full, 450, 56); }
      if (SAVE.germ) { q.font = '50px sans-serif'; q.fillText('🦠', 60, 56); }
      chartT.needsUpdate = true;
    }
    // The kitchen table, front right, with three chairs, and Sofia's PEG backpack by her chair.
    const table = new T.Group(); table.position.set(2.4, 0, .6); group.add(table);
    kit.cyl(1.2, .08, '#e9c89a', 0, .85, 0, table); kit.cyl(.12, .85, '#a0683f', 0, 0, 0, table);
    for (const [cx, cz] of [[-1.6, .3], [1.6, .3], [0, 1.6]]) { kit.box(.7, .5, .7, '#f48fb1', cx, 0, cz, table); kit.box(.7, .7, .1, '#f48fb1', cx, .5, cz + (cz > 1 ? .35 : 0), table); }
    ctx.collide(2.4, .6, 1.3);
    const peg = createPegBag(T); peg.bag.scale.setScalar(1.35); peg.bag.position.set(4.6, 0, 1.5); peg.bag.rotation.y = -.6; group.add(peg.bag); peg.bag.traverse(o => { if (o.isMesh) o.castShadow = true; });
    ctx.thing({ id: 'table', x: 2.4, z: 2.4, r: 2.2, h: 1.3, sign: 'BORD', emoji: '🍽️', label: 'SPISE', cls: 'sun', action: () => GAME.meal() });
    // A rug, a plant and a toy shelf with the car.
    const rug = kit.mesh(kit.G.disc, kit.mat('#b98cf0', { rough: 1 }), -1.6, .015, .8, 2, 1.5, 1, group, false); rug.rotation.x = -Math.PI / 2;
    kit.cyl(.35, .6, '#d9784a', -6.2, 0, 2.8, group); kit.mesh(kit.G.ico, kit.mat('#4e9a46', { flat: true }), -6.2, 1.1, 2.8, .6, .7, .6, group);
    kit.box(2.4, 1.1, .6, '#a0683f', -1.4, 0, -4.1, group); kit.box(2.2, .06, .5, '#c48a5a', -1.4, .55, -4.05, group);
    for (let i = 0; i < 4; i++) kit.ball(.16, ['#ff7aa8', '#ffd34d', '#7fc7ff', '#7fd26b'][i], -2.2 + i * .5, 1.27, -4.1, group);
    ctx.wall(-2.7, -4.6, -.1, -3.7);
    // The front door, front left.
    kit.box(1.4, .05, .9, '#8a5a3b', -5.2, 0, 4.2, group);
    ctx.thing({ id: 'out', x: -5.2, z: 3.8, r: 1.8, h: 1, sign: 'UT', emoji: '🚪', label: 'GÅ UT', cls: 'sky', action: () => GAME.goOutside() });
    if (!SAVE.party.includes('pusen') && GAME.isEvening?.()) ctx.npc('pusen', -1.6, .8, { still: true, talk: n => GAME.talkFriend('pusen', n) });
    return {
      spawn: { x: -5.2, z: 2.6, heading: Math.PI }, bounds: { x0: -6.6, x1: 6.6, z0: -4.2, z1: 4.4 }, camera: { dist: 11.5, height: 10.5, clamp: { x0: -1.5, x1: 1.5, z0: -.5, z1: .8 } },
      bedPos: { x: -4.6, z: -2.6 }, duvet, pillowZ: -4.05, sinkPos: { x: 4.9, z: -3 }, tablePos: { x: 2.4, z: .6 }, table, peg,
      update(dt, time) {
        const L = ctx.engine.look.last; if (L) { sky.color.set(L.top); moon.visible = L.night > .5; }
        drawChart();
      },
    };
  },
};
