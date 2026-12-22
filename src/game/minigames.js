// The word games' common frame: a panel over the world, a row of dots (one per task), stars, and the rules that make guessing pointless.
//
// The rules (so she has to read and write, not tap everything until something is right):
//  - The answers are never read aloud. The voice may say the task, or the word to write, but never the choices.
//    The reading help (a grown-ups' setting, on while she cannot read yet) reads the task aloud: the word or sentence to read, the
//    instructions and what the friend says, and each letter as she writes it; 🔊 at the top reads the task again. Still never the choices.
//  - A wrong answer gives a "thinking pause": the buttons rest for a moment (1.6 s, longer for each wrong in a row) while a friend thinks.
//    Fast tapping gets her nowhere.
//  - With the reading help on, a miss also gives her something to go on for the second try: the task is read again, and the word she is
//    looking for stands there in pale letters to match (writing, skating, fishing), or the number as a figure (William). Never before
//    the first try, and the second try is worth one star, as always.
//  - Right the first time: 2 stars. Right the second time: 1 star. Wrong twice: the answer is shown (and then read, to learn from),
//    no star, and a new task comes. Trying everything costs more than thinking.
//  - Writing has no letter-by-letter checking: she writes the whole word, then presses FERDIG ✓, and only then sees which letters were right.
//  - The reading words grow with her: three letters first, then four, five and six as she gets them right the first time (SAVE.level).
//    The writing words are always three letters.
import { $, el, wait, clamp } from './util.js';

// The reading help: read aloud what she would read (a grown-ups' setting, on by default).
export const readHelp = () => SAVE.settings.readAloud !== false;
export function createMinigames({ engine, ui }) {
  const ovl = $('mg'), panel = ovl.querySelector('.panel'), body = $('mgBody'), msg = $('mgMsg'), dots = $('mgDots'), hear = $('mgHear');
  let current = null, wrongRun = 0, prompt = '';
  hear.onclick = () => { if (prompt) say(prompt, { force: true, rate: .85 }); };
  function setDots(n, i, results) {
    dots.innerHTML = '';
    for (let k = 0; k < n; k++) { const d = el('i'); if (k < results.length) d.className = results[k] === 2 ? 'ok2' : results[k] === 1 ? 'ok1' : 'miss'; else if (k === i) d.className = 'now'; dots.appendChild(d); }
  }
  // The api each game's task gets.
  function makeApi(game, state) {
    return {
      body, game, state,
      // A message under the task; read aloud with the reading help on.
      msg(text, cls = '') { msg.textContent = text; msg.className = cls; if (text && readHelp()) say(text, { rate: .92 }); },
      clear() { body.innerHTML = ''; msg.textContent = ''; prompt = ''; hear.classList.add('hidden'); },
      // The task to read (the word, the sentence): read aloud after the instruction (reading help), and again with 🔊.
      prompt(text) { prompt = text; hear.classList.remove('hidden'); if (readHelp()) setTimeout(() => { if (prompt === text) say(text, { rate: .85, queue: true }); }, 300); },
      // The task changed under way (one thing on the list is found): what 🔊 reads from now on, without reading it now.
      reprompt(text) { prompt = text; },
      // After a miss: read the task once more (reading help).
      again() { if (prompt && readHelp() && !state.closed) say(prompt, { rate: .8, queue: true }); },
      // Anything else to read aloud with the reading help on (a letter as she writes it).
      say(text, o = {}) { if (readHelp()) say(text, { rate: .9, ...o }); },
      // Lock the buttons for a moment after a wrong answer, with someone thinking in the corner.
      async think(ms) {
        wrongRun++; const t = ms ?? Math.min(3200, 1300 + wrongRun * 350);
        ovl.classList.add('mgwait'); const th = el('div', 'think', game.thinker || '🤔'); body.appendChild(th);
        await wait(t); th.remove(); ovl.classList.remove('mgwait');
      },
      right() { wrongRun = 0; },
      get closed() { return state.closed; },
      // Track how each word went, for the levels and for bringing weak words back.
      note(word, ok) { const s = SAVE.words[word] || (SAVE.words[word] = { ok: 0, miss: 0 }); ok ? s.ok++ : s.miss++; },
      level: kind => SAVE.level[kind] || 3,
    };
  }
  function levelUp(kind, stars) {
    const L = SAVE.level, k = kind + 'Ok';
    if (stars === 2) L[k] = (L[k] || 0) + 1; else if (stars === 0) L[k] = Math.max(0, (L[k] || 0) - 2);
    if (L[k] >= 6 && L[kind] < 6) { L[kind]++; L[k] = 0; persist(); return L[kind]; }
    persist(); return 0;
  }
  // Play a game: open(game, {place}) -> Promise<{stars, results}>. game: {id, title, icon, rounds, kind:'read'|'write', layout?, start?(api), task(api, i), end?(api, result)}
  async function open(game, opts = {}) {
    if (current) return null;
    const state = { closed: false, place: opts.place };
    current = { game, state };
    engine.setInput(false); ui.closeTalk(); ui.setActions([]);
    if (game.layout === 'low') engine.setFrame(.62, 4.2);
    ovl.classList.remove('hidden'); ovl.classList.toggle('low', game.layout === 'low');
    panel.style.cssText = game.layout === 'low' ? 'min-height:0;position:absolute;bottom:10px;max-height:58vh;background:rgba(255,250,240,.96)' : '';
    ovl.style.background = game.layout === 'low' ? 'transparent' : '';
    $('mgTitle').textContent = game.title; $('mgIcon').textContent = game.icon;
    const api = makeApi(game, state); const results = []; wrongRun = 0;
    let closeResolve; const closed = new Promise(r => { closeResolve = r; });
    $('mgClose').onclick = () => { sfx.tap(); state.closed = true; closeResolve('closed'); };
    try {
      await game.start?.(api);
      for (let i = 0; i < game.rounds && !state.closed; i++) {
        setDots(game.rounds, i, results); api.clear();
        const r = await Promise.race([game.task(api, i), closed]);
        if (state.closed || r === 'closed') break;
        results.push(r);
        if (game.kind === 'read') { const up = levelUp('read', r); if (up) { ui.toast(`🎉 Nå kommer ord med ${up} bokstaver!`); sfx.sparkle(); } } // (writing stays at three letters)
        setDots(game.rounds, i + 1, results);
        if (r > 0) sfx.star();
        await wait(r === 0 ? 400 : 700);
      }
    } catch (e) { console.error(e); }
    const stars = results.reduce((a, b) => a + b, 0);
    if (!state.closed && results.length) {
      api.clear(); dots.innerHTML = '';
      const done = el('div', '', `<div class="bigpic">${stars >= game.rounds * 1.5 ? '🏆' : stars > 0 ? '⭐' : '💪'}</div>`);
      done.appendChild(el('div', 'word', `${stars} ⭐`));
      const best = results.filter(r => r === 2).length;
      api.msg(stars >= game.rounds * 1.5 ? (game.kind === 'write' ? 'Kjempebra skrevet!' : 'Kjempebra lest!') : stars > 0 ? 'Bra jobbet!' : 'Godt øvd! Prøv igjen.');
      body.appendChild(done);
      const b = el('button', 'btn sun', 'FERDIG 👍'); body.appendChild(b);
      sfx.fanfare(); ui.confetti(stars * 6 + 10);
      await new Promise(r => { b.onclick = () => { sfx.tap(); r(); }; $('mgClose').onclick = () => r(); });
      addStars(stars);
      SAVE.rounds[game.id] = (SAVE.rounds[game.id] || 0) + 1; persist();
      void best;
    }
    ovl.classList.add('hidden'); panel.style.cssText = ''; ovl.style.background = ''; current = null; engine.setFrame(); prompt = ''; hear.classList.add('hidden');
    engine.setInput(true); engine.refreshNear();
    const result = { stars, results, finished: !state.closed && results.length === game.rounds };
    await game.end?.(api, result);
    return result;
  }
  return { open, get active() { return !!current; } };
}

// Shared pieces for the tasks.
export function choiceButtons(parent, options, { cls = 'choice', onPick }) {
  const row = el('div', 'row'); parent.appendChild(row);
  const btns = options.map(o => { const b = el('button', cls + (o.cls ? ' ' + o.cls : ''), o.html); b.onclick = () => { sfx.pop(); onPick(o, b); }; row.appendChild(b); return b; });
  return { row, btns };
}
// A task where she picks one answer: two tries, a thinking pause between, and the answer shown after the second miss.
// reveal(): show the right answer (it may read it now: she has had her two tries). hint(): something to go on for the second try.
export function pickTask(api, { options, isRight, cls, onRight, reveal, hint, word }) {
  return new Promise(resolve => {
    let misses = 0, done = false;
    const { btns } = choiceButtons(api.body, options, {
      cls, onPick: async (o, b) => {
        if (done) return;
        if (isRight(o)) {
          done = true; api.right(); b.classList.add('right'); sfx.right();
          if (word) api.note(word, misses === 0);
          await onRight?.(o, b, misses);
          await wait(650); resolve(misses === 0 ? 2 : 1); return;
        }
        misses++; b.classList.add('wrong'); sfx.wrong();
        if (misses >= 2) {
          done = true; if (word) api.note(word, false);
          const rb = btns[options.findIndex(isRight)]; rb?.classList.add('right');
          await reveal?.(rb); await wait(2300); resolve(0); return;
        }
        api.msg('Hmm … les en gang til.');
        await api.think(); b.classList.remove('wrong'); b.disabled = true; b.style.opacity = .35; api.msg(''); if (readHelp()) hint?.(); api.again();
      },
    });
  });
}
