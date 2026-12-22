// Meals at home, as in the other games: Sofia sits down on her own chair at the kitchen table, the friends with her take the other chairs
// (the children first; with more friends than chairs, the rest stand round the table with a box of popcorn each, watch, and cheer for every bite),
// and the camera comes in close over the table. Two kinds of meal, kept apart:
//  - SPISE (the table): she reads the menu and picks a dish (pizza, burger, sushi or an egg, food.js). It is served in front of her, and each
//    tap is one bite: her hand takes a piece, brings it to her mouth, and she chews. Ludvig eats the same with her; the pets get a bowl.
//  - PEG (the backpack beside her chair): her tube food. The tube goes from the backpack round to the button on her tummy, the lamp on the
//    pump blinks amber until she taps START, then it is green and the food runs down the tube, and it beeps when it is done (peg.js).
//    Food from the table never goes through the PEG.
import { el, clamp, wait, pick } from './util.js';

export function createMeals({ engine, ui, walkThere, friendActor, heartUp, setBusy }) {
  const T = engine.T, s = engine.sofia, ease = k => k * k * (3 - 2 * k);
  const tween = (ms, fn) => new Promise(res => { const t0 = performance.now(); const step = now => { const k = clamp((now - t0) / ms); fn(ease(k), k); if (k < 1) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });
  const fwd = h => ({ x: -Math.sin(h), z: -Math.cos(h) });

  // ---- sitting down and getting up ----
  async function sitDown(a, seat, y = .55) {
    const from = a.pos.clone(), h0 = a.heading, big = seat.stand || a.h > 1.6 && a.def.kind !== 'person';
    const to = seat.stand ? seat : big ? { x: seat.x - fwd(seat.heading).x * .7, z: seat.z - fwd(seat.heading).z * .7 } : seat; // the unicorn stands beside her chair
    await tween(450, k => { a.pos.set(from.x + (to.x - from.x) * k, Math.sin(k * Math.PI) * .35, from.z + (to.z - from.z) * k); a.heading = h0 + Math.atan2(Math.sin(seat.heading - h0), Math.cos(seat.heading - h0)) * k; });
    a.pos.y = 0; a.heading = seat.heading; if (!big) a.sit(y);
  }
  function getUp(a, seat) { a.stand(); const f = fwd(seat.heading); a.pos.set(seat.x - f.z * .8, 0, seat.z + f.x * .8); }
  // Everyone to the table: Sofia to her chair (the first), the friends to the other three, the children before the pets; the rest
  // stand in a half ring behind her and at the sides, where the camera sees them (stand). at: where each friend is, by id.
  const RING = [[-1.05, -2.45], [.9, -2.6], [-2, -1.75], [2.9, -.45], [-2.65, -.75]], RING_BIG = [2.5, -2.45];
  let at = {};
  function seatAll(info) {
    const ids = [...SAVE.party].sort((a, b) => isPerson(b) - isPerson(a) || (friendActor(a).h > 1.6 && !isPerson(a)) - (friendActor(b).h > 1.6 && !isPerson(b))), t = info.tablePos; at = {};
    if (ids.length <= 3) { SAVE.party.forEach((id, i) => { at[id] = info.seats[i + 1]; }); return; }
    ids.slice(0, 3).forEach((id, i) => { at[id] = info.seats[i + 1]; }); let n = 0;
    for (const id of ids.slice(3)) { const [dx, dz] = friendActor(id).h > 1.6 && !isPerson(id) ? RING_BIG : RING[n++]; at[id] = { x: t.x + dx, z: t.z + dz, heading: Math.atan2(dx, dz), stand: true }; }
  }

  // ---- the audience ----
  // Those who stand: a striped box of popcorn in front of each. The popcorn hops up into their mouths, all the time while they watch, and
  // for every bite Sofia takes they jump and cheer.
  let crowd = [], look = null;
  function popcorn(info, id, seat) {
    if (!look) {
      const c = document.createElement('canvas'); c.width = 128; c.height = 8; const q = c.getContext('2d'); for (let i = 0; i < 16; i++) { q.fillStyle = i % 2 ? '#ffffff' : '#e5373a'; q.fillRect(i * 8, 0, 8, 8); }
      const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
      look = { box: new T.CylinderGeometry(.21, .15, .36, 20, 1, true), side: new T.MeshStandardMaterial({ map, roughness: .7, side: T.DoubleSide }), corn: new T.IcosahedronGeometry(.052, 1), white: new T.MeshStandardMaterial({ color: '#ffffff', roughness: .8 }) };
    }
    const a = friendActor(id), big = a.h > 1.6, f = fwd(seat.heading), out = big ? 1.25 : .62, up = big ? .62 : 0, S = big ? 1.35 : 1.1, g = new T.Group();
    g.position.set(seat.x + f.x * out, 0, seat.z + f.z * out); info.table.parent.add(g);
    if (big) { engine.kit.cyl(.3, .06, '#d9b483', 0, up - .06, 0, g); engine.kit.cyl(.07, up - .06, '#a0683f', 0, 0, 0, g); engine.kit.cyl(.2, .05, '#a0683f', 0, 0, 0, g); } // the unicorn has hers on a stool
    const box = new T.Group(); box.position.y = up; box.scale.setScalar(S); g.add(box);
    const side = new T.Mesh(look.box, look.side); side.position.y = .18; side.castShadow = true; box.add(side);
    const heap = new T.InstancedMesh(look.corn, look.white, 22), M = new T.Matrix4(), tint = new T.Color();
    for (let i = 0; i < 22; i++) { const r = i < 13 ? .16 : .09, ang = i * 2.4; M.makeRotationY(i); M.setPosition(Math.cos(ang) * r * (i % 3 ? 1 : .4), .34 + (i < 13 ? 0 : .06) + (i % 4) * .012, Math.sin(ang) * r * (i % 3 ? 1 : .4)); heap.setMatrixAt(i, M); heap.setColorAt(i, tint.set(i % 4 ? '#fff6dc' : '#ffdf8e')); }
    heap.castShadow = true; box.add(heap);
    const one = new T.Mesh(look.corn, look.white); one.visible = false; info.table.parent.add(one);
    g.scale.setScalar(.01); tween(380, k => g.scale.setScalar(k + Math.sin(k * Math.PI) * .2));
    return { id, a, box, S, group: g, one, top: up + .42 * S, mouth: a.h * (big ? .74 : .66), reach: big ? .75 : .24, seat, next: performance.now() + 500 + Math.random() * 1200, flying: false };
  }
  // One piece hops up out of the box: into the mouth, or (toss) straight up in the air and down again.
  async function fly(v, toss = false) {
    if (v.flying) return; v.flying = true; v.one.visible = true; const p = v.group.position, f = fwd(v.seat.heading), side = (Math.random() - .5) * .5;
    if (!toss) v.a.act('nod', .5);
    await tween(toss ? 800 : 430, (_, k) => {
      if (toss) v.one.position.set(p.x + side * k, v.top + Math.sin(k * Math.PI) * 1.1, p.z);
      else v.one.position.set(p.x + (v.seat.x + f.x * v.reach - p.x) * k, v.top + (v.mouth - v.top) * k + Math.sin(k * Math.PI) * .35, p.z + (v.seat.z + f.z * v.reach - p.z) * k);
    });
    v.one.visible = false; v.flying = false; if (!toss && crowd.includes(v)) sfx.munch();
  }
  function watch() {
    if (!crowd.length) return; const now = performance.now();
    for (const v of crowd) if (now > v.next) { v.next = now + 900 + Math.random() * 1500; if (!v.a.busy) fly(v); }
    requestAnimationFrame(watch);
  }
  // They cheer: jumping one after the other, popcorn in the air. big: at the end, all of them dance.
  function cheer(big = false) {
    if (!crowd.length) return; sfx.cheer(big);
    crowd.forEach((v, i) => setTimeout(() => {
      if (!crowd.includes(v)) return; v.next = performance.now() + 1100 + Math.random() * 900;
      v.a.act(big ? 'dance' : i % 3 === 2 ? 'spin' : 'hop', big ? 2 : .8); fly(v, true); tween(300, k => { v.box.scale.set(v.S * (1 + Math.sin(k * Math.PI) * .1), v.S * (1 - Math.sin(k * Math.PI) * .16), v.S * (1 + Math.sin(k * Math.PI) * .1)); });
      if (big || i % 2 === 0) ui.emote(v.a, pick(['🎉', '👏', '💛', '🍿', '🥳']), 1100);
    }, i * 90));
  }
  function crowdGone() { for (const v of crowd.splice(0)) { v.group.parent?.remove(v.group); v.one.parent?.remove(v.one); v.a.action = null; } }

  async function toTable(info) {
    const seat = info.seats[0];
    await walkThere(seat.x - .8, seat.z + .15);
    const sits = [sitDown(s, seat)];
    engine.party.hold(true); seatAll(info);
    SAVE.party.forEach((id, i) => { const a = friendActor(id); sits.push(wait(150 + i * (SAVE.party.length > 3 ? 90 : 200)).then(() => sitDown(a, at[id])).then(() => { if (at[id].stand) crowd.push(popcorn(info, id, at[id])); })); });
    await Promise.all(sits); watch();
  }
  function leaveTable(info) {
    crowdGone(); getUp(s, info.seats[0]); s.arm = null; s.model.setLaugh?.(false);
    SAVE.party.forEach(id => { const a = friendActor(id); a.stand(); a.arm = null; a.model.setLaugh?.(false); if (!at[id].stand) getUp(a, at[id]); });
    engine.party.hold(false); engine.setCamera(null); engine.resetCamera();
  }
  // The camera comes in over the table towards Sofia's face (she sits at the back, facing the room); for PEG it comes from her side,
  // where the backpack stands, so the tube shows.
  function closeUp(info, peg = false) {
    const cam = engine.camera, from = cam.position.clone(), fromLook = cam.position.clone().add(cam.getWorldDirection(new T.Vector3()).multiplyScalar(10));
    const seat = info.seats[0], look = new T.Vector3();
    const to = peg ? new T.Vector3(seat.x + 3, 3, seat.z + 2.1) : new T.Vector3(seat.x + .4, 3.6, seat.z + 4.6);
    const toLook = peg ? new T.Vector3(seat.x + .45, .8, seat.z + .15) : new T.Vector3(seat.x, 1.05, seat.z + .5);
    // With an audience: further back, so they all show (more so on an upright screen).
    if (crowd.length) { const back = cam.aspect < 1 ? 1.5 : 1; to.set(seat.x + (peg ? 2.6 : .3) * back, (peg ? 3.6 : 4.3) * back, seat.z + (peg ? 4 : 5.9) * back); toLook.set(seat.x, .85, seat.z - .3); }
    let k = 0;
    engine.setCamera((c, dt) => { k = Math.min(1, k + dt / 1.4); const e = ease(k); c.position.lerpVectors(from, to, e); look.lerpVectors(fromLook, toLook, e); c.lookAt(look); });
  }
  // Wait for a tap anywhere on the screen or the big button.
  function tapOrButton(actions) {
    return new Promise(res => {
      const canvas = engine.renderer.domElement, done = v => { canvas.removeEventListener('pointerdown', onTap); ui.setActions([]); res(v); };
      const onTap = e => { e.preventDefault(); done(actions[0].value); };
      setTimeout(() => canvas.addEventListener('pointerdown', onTap), 250);
      ui.setActions(actions.map(a => ({ ...a, fn: () => done(a.value) })));
    });
  }

  // ---- SPISE ----
  let busy = false;
  const parts = []; // dishes and bites to take away afterwards
  function serve(info, id, seat, scale = 1.9) {
    const d = createDish(T, id); const f = fwd(seat.heading);
    d.group.position.set(seat.x + f.x * .55, info.tableTop + .005, seat.z + f.z * .55); d.group.rotation.y = seat.heading; info.table.parent.add(d.group); parts.push(d.group);
    d.group.scale.setScalar(.01); tween(380, k => d.group.scale.setScalar(scale * (k + Math.sin(k * Math.PI) * .15)));
    return d;
  }
  function bowl(info, seat) {
    const g = new T.Group(), f = fwd(seat.heading); g.position.set(seat.x + f.x * .5, info.tableTop, seat.z + f.z * .5); info.table.parent.add(g); parts.push(g);
    const k = engine.kit; k.cyl(.22, .12, '#7fc7ff', 0, 0, 0, g); for (let i = 0; i < 6; i++) k.ball(.05, '#c98a4e', Math.cos(i) * .1, .13, Math.sin(i) * .1, g);
    g.scale.setScalar(.01); tween(380, e => g.scale.setScalar(e)); return g;
  }
  // What her hand holds on the way up: a piece of the dish, or the spoon with egg on it.
  function handFood(a, id) {
    let g;
    if (id === 'egg') {
      g = new T.Group(); const m = c => new T.MeshStandardMaterial({ color: c, roughness: .5 });
      const handle = new T.Mesh(new T.CylinderGeometry(.007, .007, .11, 8), m('#d7dcdf')); handle.position.y = -.03; g.add(handle);
      const bowlM = new T.Mesh(new T.SphereGeometry(1, 12, 8), m('#d7dcdf')); bowlM.scale.set(.024, .008, .018); bowlM.position.set(0, .03, -.01); g.add(bowlM);
      const yolk = new T.Mesh(new T.SphereGeometry(1, 10, 8), m('#ffb81c')); yolk.scale.set(.016, .008, .012); yolk.position.set(0, .038, -.01); g.add(yolk);
    } else { g = createBite(T, id); g.scale.setScalar(2.1); }
    g.position.set(0, -.25, -.02); a.model.arms[1].add(g); return g;
  }
  // One bite: the hand goes to the dish, takes a piece, brings it to the mouth, and she chews.
  async function bite(a, dishPt, id, onTake) {
    const M = a.model, mouth = a.mouth; if (!M.arms) return;
    const arm = a.arm = { to: [...dishPt], k: 0 }; // (its own: Sofia may take the next bite before a slower friend is done with this one)
    await tween(330, k => { arm.k = k; });
    const food = handFood(a, id); onTake?.();
    const hold = () => { food.quaternion.copy(M.arms[1].quaternion).invert(); };
    await tween(420, k => { arm.to = dishPt.map((v, i) => v + (mouth[i] - v) * k); hold(); });
    for (let i = 0; i < 4; i++) { M.setLaugh?.(i % 2 === 0); if (i === 1) { sfx.bite(); food.scale.multiplyScalar(.5); } await wait(130); hold(); }
    M.setLaugh?.(false); food.parent?.remove(food);
    await tween(300, k => { arm.k = 1 - k; });
    if (a.arm === arm) a.arm = null;
  }
  async function meal() {
    if (busy) return;
    const info = engine.info; if (!info.seats) return;
    busy = true; setBusy(true); engine.setInput(false); ui.setActions([]); ui.closeTalk();
    await toTable(info); closeUp(info);
    await wait(500);
    // The menu: words only, so she reads it; the question is asked aloud (ui.js).
    const choice = await new Promise(res => ui.panel('HVA VIL DU SPISE?', (body, close) => {
      body.appendChild(el('div', '', '<div style="text-align:center;font-size:20px;font-weight:700;margin-bottom:12px">Les menyen og velg!</div>'));
      const g = el('div', 'grid'); body.appendChild(g);
      for (const d of DISHES) { const c = el('button', 'card', `<span class="t" style="font-size:34px;padding:18px 0">${d.word.toUpperCase()}</span>`); c.onclick = () => { sfx.pop(); close(); res(d); }; g.appendChild(c); }
    }, () => res(null)));
    engine.setInput(false);
    if (!choice) { leaveTable(info); done(); return; }
    // Served: her plate, a plate for each friend who is a person (Ludvig, William, Vilde), a bowl for each pet on a chair.
    const seat = info.seats[0], mine = serve(info, choice.id, seat); sfx.sparkle();
    const theirs = SAVE.party.filter(id => !at[id].stand).map(id => isPerson(id) ? { id, a: friendActor(id), dish: serve(info, choice.id, at[id]) } : { id, a: friendActor(id), bowl: friendActor(id).h > 1.6 ? null : bowl(info, at[id]) });
    ui.talk(s, { text: `${choice.word.toUpperCase()}! Nam!`, ms: 1600 });
    const pt = [.05, .59, -.34], N = 5;
    for (let n = 0; n < N; n++) {
      const label = choice.hand ? '✋ SPIS' : '🥄 SPIS';
      await tapOrButton([{ emoji: '', label: `${label} (${N - n})`, cls: 'sun', value: 'eat' }]);
      const left = 1 - (n + 1) / N;
      const mineBite = bite(s, pt, choice.id, () => mine.set(left));
      for (const f of theirs) {
        if (f.dish) wait(350).then(() => bite(f.a, [.05, .62, -.34], choice.id, () => f.dish.set(left)));
        else if (n % 2 === 0) { f.a.act('hop', .5); ui.emote(f.a, '😋', 1000); }
      }
      if (n === 0) setTimeout(() => babble('nam nam', 1.2), 380);
      await mineBite;
      if (crowd.length && n < N - 1) { cheer(); if (n === 1) { const v = crowd[0]; say('Heia, Sofia!'); ui.talk(v.a, { name: FRIENDS[v.id].name, text: 'Heia, Sofia!', pitch: FRIENDS[v.id].pitch, ms: 1500 }); } }
    }
    await wait(400);
    sfx.right(); ui.confetti(25); cheer(true);
    for (const p of parts.splice(0)) p.parent?.remove(p);
    for (const id of SAVE.party) { if (heartUp(id, 'mat')) await wait(SAVE.party.length > 3 ? 200 : 400); }
    const guest = SAVE.party.find(isPerson); // Ludvig, William or Vilde says thank you
    if (guest) await ui.talk(friendActor(guest), { name: FRIENDS[guest].name, text: 'Mmm! Takk for maten, Sofia!', pitch: FRIENDS[guest].pitch, ms: 2200 });
    else await ui.talk(s, { text: 'Takk for maten!', ms: 1600 });
    leaveTable(info); done();
  }

  // ---- PEG ----
  async function peg() {
    if (busy) return;
    const info = engine.info; if (!info.seats || !info.peg) return;
    busy = true; setBusy(true); engine.setInput(false); ui.setActions([]); ui.closeTalk();
    await toTable(info); closeUp(info, true);
    const seat = info.seats[0], bag = info.peg, cx = seat.x, cz = seat.z;
    // The tube, from the plug low on the bag's front, down along the floor and up round to the button on her tummy. (Drawn a little
    // thicker than in the space game, so it shows from across the room.)
    bag.bag.updateMatrixWorld(true);
    const plug = bag.bag.localToWorld(new T.Vector3(-.135 * .62, .14 * .62, .12 * .62)), S = 2.4;
    const holder = new T.Group(); holder.position.copy(plug); holder.scale.setScalar(S); info.table.parent.add(holder);
    const W = (x, y, z) => new T.Vector3((x - plug.x) / S, (y - plug.y) / S, (z - plug.z) / S);
    const curve = new T.CatmullRomCurve3([W(plug.x, plug.y, plug.z), W(plug.x - .05, .05, plug.z + .28), W(cx + .42, .3, cz + .52), W(cx + .24, .62, cz + .38), W(cx + .04, .85, cz + .17)]);
    const tube = createPegTube(T, holder, curve);
    let step = 'off', grow = 0, flow = false, t = 0;
    const tick = (dt, time) => { t = time; tube.dress(grow, flow, time); bag.light.color.set(pumpLight(step, time)); };
    let live = true; const loop = () => { if (!live) return; tick(0, performance.now() / 1000); requestAnimationFrame(loop); }; loop();
    await ui.talk(s, { text: 'PEG-tid! Slangen på.', ms: 1700 });
    await tween(1100, k => { grow = k; }); sfx.tap(); ui.emote(s, '✔️', 900);
    step = 'ready';
    ui.hint('Trykk på START for å starte pumpa', 0);
    await tapOrButton([{ emoji: '▶️', label: 'START', cls: 'mint', value: 'go' }]);
    ui.hideHint(); step = 'pump'; flow = true; sfx.pop();
    ui.talk(s, { text: 'Pumpa går!', ms: 1400 }); cheer();
    // The pump runs for a while: a soft click now and then, and the friends keep her company.
    const RUN = 6;
    for (let i = 0; i < RUN; i++) {
      ui.hint('🎒 ' + '🟩'.repeat(i + 1) + '⬜'.repeat(RUN - 1 - i), 0); sfx.pump(); setTimeout(() => sfx.pump(), 450);
      if (i === 2) for (const id of SAVE.party) ui.emote(friendActor(id), pick(['😊', '🎵', '💛']), 1200);
      if (i === 3) ui.emote(s, pick(['😊', '🎵']), 1200);
      if (i === 4) cheer();
      await wait(1000);
    }
    ui.hideHint(); step = 'beep'; flow = false;
    [0, 220, 440].forEach(d => setTimeout(() => sfx.ladder(9), d));
    await ui.talk(s, { text: 'Pip pip pip! Ferdig!', ms: 1500 });
    await tween(800, k => { grow = 1 - k; });
    step = 'off'; live = false; tube.dress(0, false, t); holder.parent?.remove(holder); bag.light.color.set(pumpLight('off', 0));
    sfx.right(); cheer(true);
    for (const id of SAVE.party) { if (heartUp(id, 'mat')) await wait(SAVE.party.length > 3 ? 200 : 400); }
    await ui.talk(s, { text: 'Mett og god!', ms: 1400 });
    leaveTable(info); done();
  }
  function done() { busy = false; setBusy(false); engine.setInput(true); engine.refreshNear(); }
  return { meal, peg, get busy() { return busy; }, get audience() { return crowd.map(v => v.id); } };
}
