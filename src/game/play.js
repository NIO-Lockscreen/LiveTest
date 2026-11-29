// Playing in the room (29 November 2026): visiting a friend, the children come in with Sofia and play there on their own. Each friend's
// room lists the spots to play at (its level info's play: sit on the sofa, jump on the bed, bang the drum, play the piano, a tea party,
// dance on the rug …). The friend who lives there, and the friends with her who are children (Ludvig, William, Vilde), go from one spot to
// the next round the furniture, play a while, rest a moment and go on; two never take the same spot. The pets keep following her.
// When she leaves the room they stop, and the children with her follow her out again.
//
// A spot: { x, z, h (facing), type: 'sit' | 'hop' | 'act', y (seat height), act ('reach', 'dance', 'clap', 'spin' …), every (seconds
// between beats), dur (seconds), beat(actor, i) (what happens on each beat: a toy moves, a sound) }.
export function createPlay({ engine }) {
  const state = new Map(); // actor -> { phase, t, spot, path, beat, i, npc }
  let levelInfo = null; // the room as built: a new one each time a room is entered, even the same room again
  function release(a) {
    const st = state.get(a); state.delete(a);
    if (a.seat != null) a.stand();
    a.free = false; a.speed = 0; a.action = null;
    if (st?.npc) st.npc.playing = false;
  }
  function choose(a, st, spots) {
    const taken = new Set([...state.values()].filter(s => s !== st).map(s => s.spot));
    const free = spots.filter(s => !taken.has(s) && s !== st.spot);
    const spot = free[Math.floor(Math.random() * free.length)] || null;
    st.spot = spot; if (!spot) { st.phase = 'rest'; st.t = 2; return; }
    // Round the furniture (the way-finding), then the last step onto the spot itself (a seat, the bed).
    st.path = [...engine.findWay(a.pos.x, a.pos.z, spot.x, spot.z), spot];
    st.phase = 'go';
  }
  function update(dt, time) {
    const info = engine.info, spots = info?.play;
    if (info !== levelInfo) { for (const a of [...state.keys()]) release(a); levelInfo = info; }
    if (!spots?.length) return;
    // Who plays: the friend who lives here, and the children who came in with her.
    const now = new Map();
    for (const n of engine.npcs) if (n.player) now.set(n.actor, n);
    for (const m of engine.party.members) if (m.def?.kind === 'person') now.set(m, null);
    for (const a of [...state.keys()]) if (!now.has(a)) release(a);
    for (const [a, npc] of now) {
      let st = state.get(a);
      if (st && st.npc !== npc) { release(a); st = null; } // made again (a new npc record for the same friend)
      if (!st) { st = { phase: 'rest', t: .6 + Math.random() * 1.5, spot: null, path: [], npc }; state.set(a, st); a.free = true; if (npc) npc.playing = true; }
      if (st.phase === 'rest') {
        a.speed = 0; st.t -= dt;
        const s = engine.sofia; if (Math.hypot(s.pos.x - a.pos.x, s.pos.z - a.pos.z) < 4) a.face(s.pos.x, s.pos.z, Math.min(1, dt * 3));
        if (st.t <= 0) choose(a, st, spots);
      } else if (st.phase === 'go') {
        const to = st.path[0], dx = to.x - a.pos.x, dz = to.z - a.pos.z, d = Math.hypot(dx, dz), sp = 1.4;
        if (d < .12) { st.path.shift(); if (!st.path.length) start(a, st); continue; }
        a.pos.x += dx / d * Math.min(d, sp * dt); a.pos.z += dz / d * Math.min(d, sp * dt); a.speed = sp; a.face(to.x, to.z, Math.min(1, dt * 10));
      } else if (st.phase === 'do') {
        const sp = st.spot; st.t -= dt; st.beat -= dt; a.speed = 0;
        if (sp.type !== 'sit') { a.pos.set(sp.x, 0, sp.z); a.heading = sp.h ?? a.heading; }
        if (st.beat <= 0) { st.beat = sp.every || 1.2; st.i++; if (sp.act && !a.busy) a.act(sp.act, sp.actDur); else if (sp.type === 'hop') a.act('hop', .55); sp.beat?.(a, st.i); }
        if (st.t <= 0) { if (a.seat != null) { a.stand(); a.pos.set(sp.x, 0, sp.z + .7); } st.phase = 'rest'; st.t = 1.2 + Math.random() * 2; }
      }
    }
  }
  function start(a, st) {
    const sp = st.spot; st.phase = 'do'; st.t = sp.dur || 4 + Math.random() * 3; st.beat = .3; st.i = 0;
    a.pos.set(sp.x, 0, sp.z); if (sp.h != null) a.heading = sp.h;
    if (sp.type === 'sit') a.sit(sp.y ?? .5);
  }
  return { update, get playing() { return [...state.keys()]; } };
}
