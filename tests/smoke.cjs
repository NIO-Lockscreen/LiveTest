// A smoke test in a real browser (Playwright + Chromium): node tests/smoke.cjs
// It serves the folder itself, starts the game, visits every place, plays parts of the games (also wrongly, to check that guessing
// gives no stars), brushes teeth, sleeps without the evening brushing (the streak must break), and drives to KIWI.
// Screenshots go to tests/shots/. Exits with code 1 on any page error or failed check.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const server = http.createServer((req, res) => { const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]) === '/' ? 'index.html' : decodeURIComponent(req.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' }); res.end(d); }); });
const fails = [];
const check = (ok, what) => { console.log((ok ? '  ok  ' : '  FAIL') + ' ' + what); if (!ok) fails.push(what); };
server.listen(0, async () => {
  const url = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1180, height: 820 } });
  page.setDefaultTimeout(10000);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  // What the voice is asked to say (the reading help), kept for the checks.
  await page.addInitScript(() => { window.__said = []; const sp = window.speechSynthesis; if (sp) { const o = sp.speak.bind(sp); sp.speak = u => { window.__said.push(u.text); try { o(u); } catch (e) { } }; } });
  const S = (fn, arg) => page.evaluate(fn, arg);
  const shot = n => page.screenshot({ path: path.join(SHOTS, n + '.png') });
  try {
    await page.goto(url); await page.waitForTimeout(600);
    // The grown-ups' settings: from the quiet button on the start screen (not from the bag).
    await page.click('#grownStart'); await page.waitForTimeout(300);
    check(await page.isVisible('#grownBody label'), 'the start screen opens the grown-ups\' settings');
    await page.click('#grownClose'); await page.waitForTimeout(200);
    await page.click('#startBtn'); await page.waitForTimeout(1200); await shot('01-home-inside');
    check(await S(() => window.sofiaby.SAVE.day === 1), 'starts on day 1');
    check(await S(() => window.sofiaby.SAVE.settings.dayMinutes === 15), 'a day is 15 minutes');
    // The bag has no way to the grown-ups' settings; holding the clock for three seconds opens them.
    await page.click('#menuBtn'); await page.waitForTimeout(300);
    check(await S(() => !/voksne/i.test(document.getElementById('panelBody').textContent)), 'the bag has no grown-ups\' button');
    await page.click('#panelClose'); await page.waitForTimeout(300);
    const clk = await page.locator('#clock').boundingBox();
    await page.mouse.move(clk.x + clk.width / 2, clk.y + clk.height / 2); await page.mouse.down(); await page.waitForTimeout(1200);
    const early = await page.isVisible('#grownBody label'); await page.waitForTimeout(2200); await page.mouse.up();
    check(!early && await page.isVisible('#grownBody label'), 'holding the clock for three seconds opens the grown-ups\' settings');
    await page.click('#grownClose'); await page.waitForTimeout(200);
    check(await S(() => document.getElementById('grown').classList.contains('hidden')), 'the grown-ups\' settings close again');
    // The fullscreen button: there, and a tap goes full-screen (and back).
    await page.click('#fsBtn'); await page.waitForTimeout(500);
    const fsOn = await S(() => !!document.fullscreenElement); await page.click('#fsBtn'); await page.waitForTimeout(500);
    check(fsOn && await S(() => !document.fullscreenElement), 'the fullscreen button goes full-screen and back');
    for (const id of ['hjem', 'kiwi', 'barnehage', 'ludvig', 'william', 'vilde', 'lianvannet', 'gard', 'ishall', 'rakettbasen']) {
      await S(id => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === id)); }, id); await page.waitForTimeout(700); await shot('02-' + id);
    }
    check(errors.length === 0, 'every place loads without errors');
    // Every place has an inside and a landmark for the end of the drive, and every inside loads.
    check(await S(() => window.sofiaby.places.every(p => p.inside && p.landmark)), 'every place has an inside and a landmark');
    for (const id of ['kiwi', 'barnehage', 'ludvig', 'william', 'vilde', 'lianvannet', 'gard', 'ishall', 'rakettbasen']) {
      await S(id => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === id).inside); }, id); await page.waitForTimeout(500); await shot('02-inne-' + id);
    }
    check(errors.length === 0, 'every inside loads without errors');
    // Nearly everything can be tapped: use every prop in every place and every inside, and nothing may go wrong.
    const used = await S(async () => {
      const s = window.sofiaby, levels = [...s.places, ...s.rooms]; let n = 0;
      for (const L of levels) { s.enterPlace(L); for (const p of [...s.engine.props]) { s.interact.use(p); n++; await new Promise(r => setTimeout(r, 40)); } await new Promise(r => setTimeout(r, 400)); s.interact.standUp(); s.engine.setInput(true); }
      return n;
    });
    await page.waitForTimeout(1500);
    check(used > 150 && errors.length === 0, `${used} props used in every place and inside, without errors`);
    // Skating at the ice rink, then leaving in the middle of it: the word at the top of the screen goes with the game.
    await S(() => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === 'ishall')); const e = s.engine; e.use(e.things.find(t => t.id === 'skates')); });
    await page.waitForTimeout(2500);
    const skating = await S(() => !!document.querySelector('body > .panel .slots'));
    await S(() => { const s = window.sofiaby; s.enterPlace(s.HOME); }); await page.waitForTimeout(400);
    check(skating && await S(() => !document.querySelector('body > .panel .slots')), 'leaving the ice rink mid-game takes the skating word off the screen');
    // The door: it opens, in she goes; GÅ UT and she is back outside, in front of the door.
    await S(() => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === 'ludvig')); }); await page.waitForTimeout(500);
    await S(() => { const e = window.sofiaby.engine; e.use(e.things.find(t => t.id === 'door')); });
    await page.waitForFunction(() => window.sofiaby.engine.level.id === 'ludvig_inne', null, { timeout: 6000 }).catch(() => { });
    check(await S(() => window.sofiaby.engine.level.id === 'ludvig_inne'), 'the door takes her inside Ludvig\'s house');
    check(await S(() => window.sofiaby.SAVE.party.includes('ludvig')), 'Ludvig comes in with her (and so comes home with her)');
    await page.waitForTimeout(600);
    await S(() => { const e = window.sofiaby.engine; e.use(e.things.find(t => t.id === 'out')); });
    await page.waitForFunction(() => window.sofiaby.engine.level.id === 'ludvig', null, { timeout: 6000 }).catch(() => { });
    check(await S(() => { const e = window.sofiaby.engine, d = e.things.find(t => t.id === 'door'); return e.level.id === 'ludvig' && Math.hypot(e.sofia.pos.x - d.x, e.sofia.pos.z - d.z) < 2; }), 'GÅ UT puts her outside, by the door');
    // A real tap on a prop (the bench in the garden at home): she walks there, sits down, and its word pops up.
    // (She starts a few steps away: a browser without a graphics card draws only a few frames a second, so long walks are slow here.)
    await S(() => { const s = window.sofiaby; s.enterPlace(s.HOME, { x: -4, z: 4.6, heading: Math.PI }); }); await page.waitForTimeout(600);
    const benchAt = await S(() => { const e = window.sofiaby.engine, b = e.props.find(p => p.word === 'BENK'), p = e.screen(b.x, .6, b.z); return [p.x, p.y]; });
    await page.mouse.click(benchAt[0], benchAt[1]);
    await page.waitForFunction(() => [...document.querySelectorAll('.wordpop')].some(w => w.textContent === 'BENK'), null, { timeout: 15000 }).catch(() => { });
    await page.waitForFunction(() => window.sofiaby.engine.sofia.seat != null, null, { timeout: 5000 }).catch(() => { }); // she hops onto the seat
    check(await S(() => window.sofiaby.engine.sofia.seat != null), 'a tap on the bench: she walks there and sits down');
    // Finding the way: from one side of the kitchen table to the other, she walks round it (and the chairs) instead of getting stuck.
    await S(() => { const s = window.sofiaby; s.enterPlace(s.HOUSE, { x: 1, z: -1.3, heading: Math.PI }); }); await page.waitForTimeout(400);
    const way = await S(() => { const e = window.sofiaby.engine, p = e.plan(1, -1.3, 3.2, 3.4); e.walkTo(3.2, 3.4); return p ? p.route.length : -1; });
    await page.waitForFunction(() => !window.sofiaby.engine.walking, null, { timeout: 40000 }).catch(() => { });
    check(way > 0 && await S(() => Math.hypot(window.sofiaby.engine.sofia.pos.x - 3.2, window.sofiaby.engine.sofia.pos.z - 3.4) < .5), `she walks round the table to the other side (${way} turns on the way)`);
    await shot('02b-bench');
    // The plant at home stands well away from the door.
    await S(() => { const s = window.sofiaby; s.enterPlace(s.HOUSE); }); await page.waitForTimeout(400);
    check(await S(() => { const p = window.sofiaby.engine.props.find(p => p.word === 'PLANTE'); return Math.hypot(p.x + 6.3, p.z - 3) > 4; }), 'the plant at home is not in front of the door');
    // Painting at the easel: a stroke, FERDIG, and the picture is kept (and hangs on the wall).
    await S(() => { window.sofiaby.GAME.paint(); }); await page.waitForSelector('.paintwrap:not(.hidden) canvas', { timeout: 5000 });
    const pb = await page.$eval('.paintwrap canvas', c => { const r = c.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
    await page.mouse.move(pb[0] + pb[2] * .2, pb[1] + pb[3] * .3); await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(pb[0] + pb[2] * (.2 + i * .05), pb[1] + pb[3] * (.3 + Math.sin(i / 2) * .2));
    await page.mouse.up();
    // The paint bucket: a tap on the white paper fills it with the colour.
    await page.click('.paintbar .tool:has-text("🪣")'); await page.click('.paintbar .pot >> nth=6'); await page.mouse.click(pb[0] + pb[2] * .9, pb[1] + pb[3] * .9); await shot('11-paint');
    check(await page.$eval('.paintwrap canvas', c => { const d = c.getContext('2d').getImageData(Math.floor(c.width * .9), Math.floor(c.height * .9), 1, 1).data; return d[2] > 200 && d[0] < 120; }), 'the paint bucket fills the paper with the colour');
    await page.click('.painttop .btn:not(.grey)'); await page.waitForTimeout(800);
    check(await S(() => window.sofiaby.SAVE.paintings.length === 1 && window.sofiaby.SAVE.paintings[0].startsWith('data:image/jpeg')), 'painting at the easel: the picture is kept');
    // The white phone on the dresser at home: the contacts are the friends she has met; she calls Vilde, and Vilde comes in and is with her.
    await S(() => { const s = window.sofiaby; s.SAVE.friends.vilde.met = true; s.SAVE.party = []; s.engine.party.set([]); s.enterPlace(s.HOUSE); });
    await S(() => window.sofiaby.GAME.phone()); await page.waitForSelector('#panel:not(.hidden) #panelBody .card', { timeout: 4000 });
    check(await S(() => [...document.querySelectorAll('#panelBody .card .t')].map(t => t.textContent).includes('VILDE')), 'the phone lists the friends she has met');
    await page.click('#panelBody .card:has-text("VILDE")');
    await page.waitForFunction(() => window.sofiaby.SAVE.party.includes('vilde'), null, { timeout: 15000 }).catch(() => { });
    check(await S(() => window.sofiaby.SAVE.party.includes('vilde') && !document.querySelector('.phonecall')), 'calling Vilde on the phone: she comes over and is with her');
    await page.waitForTimeout(600);
    // Calling one more than can come along: the one who came first stays on in the room as a guest.
    await S(() => { const s = window.sofiaby; for (const k of ['kylling', 'gris', 'william']) s.SAVE.friends[k].met = true; s.SAVE.party = ['kylling', 'gris', 'vilde']; s.enterPlace(s.HOUSE); });
    await S(() => window.sofiaby.GAME.phone()); await page.waitForSelector('#panel:not(.hidden) #panelBody .card', { timeout: 4000 });
    await page.click('#panelBody .card:has-text("WILLIAM")');
    await page.waitForFunction(() => window.sofiaby.SAVE.party.includes('william'), null, { timeout: 15000 }).catch(() => { }); await page.waitForTimeout(400);
    check(await S(() => { const s = window.sofiaby; return s.SAVE.party.length === 3 && !s.SAVE.party.includes('kylling') && s.SAVE.guests.includes('kylling') && s.engine.npcs.some(n => n.id === 'kylling'); }), 'one friend too many on the phone: the first stays in the room as a guest');
    await S(() => { const s = window.sofiaby; s.SAVE.guests = []; s.SAVE.party = []; s.engine.party.set([]); });
    // Five pictures hang at home (a sixth pushes the oldest out); a tap on one shows it, and FJERN takes it down.
    await S(() => { const s = window.sofiaby, p = s.SAVE.paintings[0]; s.SAVE.paintings = [p, p, p, p, p, p].slice(0, 5); s.GAME.onPainting?.(p); });
    check(await S(() => window.sofiaby.engine.props.filter(p => p.word === 'BILDE').length === 5), 'five picture frames on the wall at home');
    await S(() => window.sofiaby.GAME.viewPainting(1)); await page.waitForSelector('#panel:not(.hidden) #panelBody img', { timeout: 4000 });
    await page.click('#panelBody .btn.pink'); await page.waitForTimeout(400);
    check(await S(() => window.sofiaby.SAVE.paintings.length === 4), 'a picture at home can be taken down (FJERN)');
    // The bag and giving: Ludvig wished for a flower in the letter; she has one; 🎁 GI and it makes him very happy (+3 stars, wish done).
    await S(() => { const s = window.sofiaby; s.SAVE.party = []; s.SAVE.bag = {}; s.bag.add('BLOMST', 1); s.SAVE.wish = { from: 'ludvig', item: 'BLOMST', day: s.SAVE.day }; s.enterPlace(s.places.find(p => p.id === 'ludvig')); });
    await page.waitForTimeout(600);
    // Talking to someone: a tap outside the bubble closes its menu, and only closes it (she does not walk off).
    await S(() => { const s = window.sofiaby, n = s.engine.npcs.find(n => n.id === 'ludvig'); s.GAME.talkFriend('ludvig', n); });
    await page.waitForSelector('.bubble .choices button', { timeout: 6000 }); await page.waitForTimeout(300);
    const spot = await S(() => { const p = window.sofiaby.engine.sofia.pos; return [p.x, p.z]; });
    await page.mouse.click(80, 700); await page.waitForTimeout(500);
    check(await S(() => !document.querySelector('.bubble .choices')), 'a tap outside closes the talk menu');
    check(await S(sp => { const p = window.sofiaby.engine.sofia.pos; return Math.hypot(p.x - sp[0], p.z - sp[1]) < .05; }, spot), 'the tap that closes the menu does not make her walk');
    await page.waitForTimeout(400);
    const starsBefore = await S(() => window.sofiaby.SAVE.stars);
    await S(() => { const s = window.sofiaby, n = s.engine.npcs.find(n => n.id === 'ludvig'); s.GAME.talkFriend('ludvig', n); });
    await page.waitForFunction(() => [...document.querySelectorAll('.bubble .choices button')].some(b => b.textContent.includes('GI')), null, { timeout: 6000 });
    await page.$$eval('.bubble .choices button', bs => bs.find(b => b.textContent.includes('GI')).click());
    await page.waitForSelector('#panel:not(.hidden) #panelBody button.card', { timeout: 5000 }); await shot('12-give');
    await page.click('#panelBody button.card'); await page.waitForTimeout(2500);
    check(await S((b) => { const s = window.sofiaby.SAVE; return !s.wish && !s.bag.BLOMST && s.stars === b + 3; }, starsBefore), 'giving Ludvig the flower he wished for: +3 stars, the wish is done');
    await S(() => { window.sofiaby.ui.closeTalk(); });
    // William and Vilde: the trampoline is William's (not Ludvig's); his game (read a number, jump that many times together) and Vilde's
    // (read a colour, plant that flower in her bed) play through with the right answers, and the flowers stay in the bed.
    check(await S(() => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === 'ludvig')); const l = !s.engine.things.some(t => t.id === 'tramp'); s.enterPlace(s.places.find(p => p.id === 'william')); return l && s.engine.things.some(t => t.id === 'tramp'); }), 'the trampoline is at William\'s, not at Ludvig\'s');
    for (const [placeId, who, game] of [['william', 'william', 'hopp'], ['vilde', 'vilde', 'blomster']]) {
      for (let i = 0; i < 3 && await page.isVisible('#bannerOk'); i++) { await page.click('#bannerOk'); await page.waitForTimeout(400); } // a card left from before
      await S(([p, w]) => { const s = window.sofiaby; s.SAVE.party = []; s.engine.party.set([]); s.enterPlace(s.places.find(x => x.id === p)); s.GAME.talkFriend(w, s.engine.npcs.find(n => n.id === w)); }, [placeId, who]);
      await page.waitForSelector('.bubble .choices button', { timeout: 6000 }); await page.waitForTimeout(300);
      await page.$$eval('.bubble .choices button', bs => bs.find(b => b.textContent.includes('LEKE')).click());
      for (let r = 0; r < 3; r++) {
        await page.waitForSelector('#mgBody .choice:not(.right)', { timeout: 15000 }); await page.waitForTimeout(300);
        if (await page.isVisible('#bannerOk')) { await page.click('#bannerOk'); await page.waitForTimeout(400); }
        const idx = await S(() => {
          const word = document.querySelector('#mgBody .word').textContent, NUM = { EN: 1, TO: 2, TRE: 3, FIRE: 4, FEM: 5, SEKS: 6 };
          const COL = { RØD: '#e5373a', BLÅ: '#2f7fd6', GUL: '#ffd23a', ROSA: '#ff8ac0', HVIT: '#ffffff', LILLA: '#8e4fd0', ORANSJE: '#ff8a2c' };
          return [...document.querySelectorAll('#mgBody .choice')].findIndex(b => NUM[word] ? b.querySelectorAll('span span').length === NUM[word] : b.innerHTML.includes(`fill="${COL[word]}"`));
        });
        await page.click(`#mgBody .choice >> nth=${idx}`); await page.waitForTimeout(r === 1 ? 900 : 300); if (r === 1) await shot('12-' + game);
        await page.waitForFunction(() => !document.querySelector('#mgBody .choice.right'), null, { timeout: 15000 }).catch(() => { });
      }
      // The trophy and FERDIG: the round counts once she taps it. Then the cards (a new place opened) and the friend asking to come along.
      await page.waitForSelector('#mg:not(.hidden) .btn', { timeout: 15000 }).catch(() => { });
      for (let i = 0; i < 6; i++) {
        const b = await page.$('#mg:not(.hidden) .btn'); if (b) await b.click().catch(() => { });
        if (await page.isVisible('#bannerOk')) await page.click('#bannerOk').catch(() => { });
        await S(() => { document.querySelectorAll('.bubble .choices button.no').forEach(b => b.click()); });
        await page.waitForTimeout(400);
      }
      await page.waitForFunction(g => (window.sofiaby.SAVE.rounds[g] || 0) >= 1, game, { timeout: 8000 }).catch(() => { });
      check(await S(g => (window.sofiaby.SAVE.rounds[g] || 0) >= 1, game), `${who}'s game plays through (${game})`);
      await S(() => window.sofiaby.ui.closeTalk());
    }
    check(await S(() => (window.sofiaby.SAVE.vildeBed || []).length === 3), 'three flowers planted in Vilde\'s bed, and they stay');
    check(await S(() => window.sofiaby.SAVE.friends.william.met && window.sofiaby.SAVE.friends.vilde.met), 'she has met William and Vilde');
    for (let i = 0; i < 3; i++) { await page.waitForTimeout(400); if (await page.isVisible('#bannerOk')) await page.click('#bannerOk').catch(() => { }); } // any card still up
    // Vilde's piano: she sits at it, a keyboard opens, a key plays, the song lights the next key; closing gets her up again.
    await S(() => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === 'vilde').inside); const e = s.engine; e.use(e.things.find(t => t.id === 'piano')); });
    await page.waitForSelector('.pianowrap', { timeout: 10000 }).catch(() => { });
    await page.click('.pianowrap .btn').catch(() => { }); await page.waitForTimeout(200);
    const nk = await page.$('.pkey.white.next'); if (nk) { const b = await nk.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height * .8); }
    await page.waitForTimeout(300); await shot('14-piano');
    check(await S(() => window.sofiaby.engine.sofia.seat != null && document.querySelectorAll('.pkey').length === 13), 'the piano: she sits at it, and it has 13 keys to play');
    await page.click('.pianowrap .x').catch(() => { }); await page.waitForTimeout(300);
    check(await S(() => !document.querySelector('.pianowrap') && window.sofiaby.engine.sofia.seat == null), 'closing the piano gets her up again');
    // The friends who live at a place come in with her; in a friend's room the children play there (and those with her follow her out again).
    await S(() => { const s = window.sofiaby; s.SAVE.friends.vilde.met = true; s.SAVE.party = ['william']; s.engine.party.set([]); s.enterPlace(s.places.find(p => p.id === 'vilde').inside); });
    await page.waitForTimeout(1200);
    check(await S(() => { const e = window.sofiaby.engine; return e.npcs.some(n => n.id === 'vilde' && n.playing) && e.actor('william').free === true; }), 'in Vilde\'s room Vilde is there and the children play');
    await S(() => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === 'vilde')); }); await page.waitForTimeout(600);
    check(await S(() => window.sofiaby.engine.actor('william').free === false && window.sofiaby.SAVE.party.includes('william')), 'out again, the child with her follows her');
    await S(() => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === 'barnehage').inside); });
    check(await S(() => window.sofiaby.engine.npcs.some(n => n.id === 'fido')), 'Fido comes into the kindergarten with her');
    await S(() => { const s = window.sofiaby; s.SAVE.party = []; s.engine.party.set([]); });
    // Vilde's doll's pram: TRILLE, and after enough metres pushed the pram ride is unlocked.
    await S(() => { const s = window.sofiaby; s.SAVE.pramM = 34; delete s.SAVE.unlocked.pram; s.enterPlace(s.places.find(p => p.id === 'vilde')); const e = s.engine; e.sofia.pos.set(1.4, 0, 3.4); e.use(e.things.find(t => t.id === 'pram')); });
    await page.waitForTimeout(2500);
    await S(() => new Promise(r => { const e = window.sofiaby.engine; e.walkTo(e.sofia.pos.x + 3, e.sofia.pos.z + 1.5, r, .3); setTimeout(r, 9000); }));
    await page.waitForFunction(() => !!window.sofiaby.SAVE.unlocked.pram, null, { timeout: 8000 }).catch(() => { });
    check(await S(() => !!window.sofiaby.SAVE.unlocked.pram), 'pushing the doll\'s pram far enough unlocks the pram ride');
    for (let i = 0; i < 4; i++) { await page.waitForTimeout(500); if (await page.isVisible('#bannerOk')) await page.click('#bannerOk').catch(() => { }); }
    // Eating at the table: she sits on her chair, reads the menu (food only, no PEG there), and eats five bites; Ludvig eats with her.
    await S(() => { const s = window.sofiaby; s.SAVE.friends.ludvig.met = true; s.SAVE.party = ['ludvig']; s.enterPlace(s.HOUSE); }); await page.waitForTimeout(600);
    await S(() => window.sofiaby.GAME.meal());
    await page.waitForSelector('#panel:not(.hidden) #panelBody .card', { timeout: 15000 });
    check(await S(() => window.sofiaby.engine.sofia.seat != null), 'she sits down on her chair before the menu');
    check(!(await page.textContent('#panelBody')).includes('PEG'), 'the menu is food only (PEG is its own meal)');
    await page.click('#panelBody .card:nth-child(1)');
    for (let i = 0; i < 5; i++) { await page.waitForSelector('#actions button', { timeout: 8000 }); if (i === 2) { await page.click('#actions button'); await page.waitForTimeout(500); await shot('08-meal'); await page.waitForTimeout(1200); } else { await page.click('#actions button'); await page.waitForTimeout(1700); } }
    await page.waitForFunction(() => !window.sofiaby.meals.busy, null, { timeout: 15000 }).catch(() => { });
    check(await S(() => { const s = window.sofiaby; return !s.meals.busy && s.engine.sofia.seat == null && s.SAVE.friends.ludvig.h_mat === s.SAVE.day; }), 'five bites at the table, then up again; Ludvig got a heart for the meal');
    // PEG: from the backpack, on her chair: the tube on, START the pump, it beeps, and the tube comes off.
    await S(() => window.sofiaby.GAME.peg());
    await page.waitForFunction(() => [...document.querySelectorAll('#actions button')].some(b => b.textContent.includes('START')), null, { timeout: 15000 });
    check(await S(() => window.sofiaby.engine.sofia.seat != null), 'PEG: she sits at her place and the pump waits for START');
    while (await page.isVisible('#bannerOk')) { await page.click('#bannerOk'); await page.waitForTimeout(400); } // (Ludvig's gift at three hearts)
    await page.click('#actions button'); await page.waitForTimeout(2500); await shot('09-peg');
    await page.waitForFunction(() => !window.sofiaby.meals.busy, null, { timeout: 20000 }).catch(() => { });
    check(await S(() => !window.sofiaby.meals.busy && window.sofiaby.engine.input && window.sofiaby.engine.sofia.seat == null), 'PEG finishes and she can walk again');
    while (await page.isVisible('#bannerOk')) { await page.click('#bannerOk'); await page.waitForTimeout(400); }
    // The garage: in through the garage door, the car on the turntable, a model for every ride. Buy the cat with stars and the car is the cat;
    // tap the car's own model and it is a car again. Out again, and she is by the garage door.
    await S(() => { const s = window.sofiaby; s.SAVE.party = []; s.SAVE.stars = 100; s.enterPlace(s.HOME); }); await page.waitForTimeout(500);
    await S(() => { const e = window.sofiaby.engine; e.use(e.things.find(t => t.id === 'garage')); });
    await page.waitForFunction(() => window.sofiaby.engine.level.id === 'garasje', null, { timeout: 8000 }).catch(() => { });
    check(await S(() => { const s = window.sofiaby; return s.engine.level.id === 'garasje' && s.vehicle.car.visible && s.engine.things.filter(t => t.id.startsWith('ride_')).length === 14; }), 'the garage: the car on its turntable and a model for each of the 14 rides (the tractor and the pram too)');
    await shot('10-garage');
    await S(() => { window.sofiaby.GAME.chooseRide('cat'); });
    await page.waitForSelector('.bubble .choices button', { timeout: 8000 }); await page.click('.bubble .choices button');
    await page.waitForSelector('#bannerOk', { state: 'visible', timeout: 8000 }); await page.click('#bannerOk'); await page.waitForTimeout(400);
    check(await S(() => { const s = window.sofiaby.SAVE; return s.ride === 'cat' && s.unlocked.cat && s.stars === 40; }), 'buying the cat in the garage: 60 stars, and the car is the cat');
    check(await S(() => window.sofiaby.SAVE.colour === '#e07b39' && !window.sofiaby.SAVE.skin), 'a new ride comes in its own colours (the cat is ginger)');
    await S(() => { window.sofiaby.GAME.chooseRide('car'); window.sofiaby.GAME.chooseColour('SVART'); }); await page.waitForTimeout(300);
    check(await S(() => window.sofiaby.SAVE.ride === 'car' && window.sofiaby.SAVE.colour === '#14171c'), 'a tap on the car model and the black paint: back to the black car');
    await S(() => { const e = window.sofiaby.engine; e.use(e.things.find(t => t.id === 'out')); });
    await page.waitForFunction(() => window.sofiaby.engine.level.id === 'hjem', null, { timeout: 8000 }).catch(() => { });
    check(await S(() => { const e = window.sofiaby.engine; return e.level.id === 'hjem' && Math.hypot(e.sofia.pos.x - 7.2, e.sofia.pos.z + 1.7) < 1.5; }), 'out of the garage, by the garage door');
    await S(() => { const s = window.sofiaby; s.SAVE.stars = 0; s.enterPlace(s.HOUSE); });
    // Fishing: catching two wrong fish gives no star for that task.
    await S(() => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === 'lianvannet')); s.GAME.play('fiske'); }); await page.waitForTimeout(900);
    // The reading help reads the word that goes with the picture (never the fish's words one by one), and 🔊 is there to hear it again.
    await page.waitForTimeout(700);
    check(await S(() => { const pic = document.querySelector('#mgBody .bigpic').textContent.trim(), said = window.__said.join(' ').toUpperCase(); const ws = window.sofiaby.wordsFor(pic); return ws.some(w => said.includes(w)) && !document.getElementById('mgHear').classList.contains('hidden'); }), 'the reading help reads the word to find, and 🔊 is there');
    // Catch two wrong fish on purpose (the ones whose word does not go with the picture): that task must give no star.
    const pic = (await page.textContent('#mgBody .bigpic')).trim();
    const wrongIdx = await page.$$eval('#mgBody .fish', (fs, pic) => fs.map((f, i) => [i, f.textContent.replace('🐟', '').trim()]).filter(([, w]) => window.sofiaby.emojiOf(w) !== pic).map(([i]) => i), pic);
    let misses = 0;
    for (const i of wrongIdx.slice(0, 2)) { await page.$$eval('#mgBody .fish', (fs, i) => fs[i].click(), i); misses++; await page.waitForTimeout(misses < 2 ? 3600 : 4500); }
    const dot = await page.$eval('#mgDots i', d => d.className);
    check(misses === 2 && dot === 'miss', `two wrong fish give no star (dot: ${dot})`);
    await shot('03-fishing');
    check(await page.$$eval('#mgDots i', d => d.length) === 3, 'a word game has three words');
    // The other two right the first time: two fish in the bag.
    for (let r = 0; r < 2; r++) {
      await page.waitForFunction(() => document.querySelectorAll('#mgBody .fish').length && document.querySelector('#mgDots i.now'), null, { timeout: 8000 });
      const pic2 = (await page.textContent('#mgBody .bigpic')).trim();
      await page.$$eval('#mgBody .fish', (fs, pic) => fs.find(f => window.sofiaby.emojiOf(f.textContent.replace('🐟', '').trim()) === pic)?.click(), pic2);
      await page.waitForTimeout(2200);
    }
    await page.waitForSelector('#mgBody .btn.sun', { timeout: 8000 }); await page.click('#mgBody .btn.sun'); await page.waitForTimeout(1600);
    while (await page.isVisible('#bannerOk')) { await page.click('#bannerOk'); await page.waitForTimeout(400); }
    check(await S(() => window.sofiaby.SAVE.bag.FISK === 2), 'two fish caught on the right word go in the bag');
    // Writing: FERDIG does nothing until every slot is filled; a wrong word is marked, not accepted.
    await S(() => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === 'barnehage')); s.GAME.play('skriv'); }); await page.waitForTimeout(900);
    const slots = await page.$$eval('#mgBody .slot', x => x.length);
    check(await page.$eval('#mgBody .key.done', b => b.disabled), 'FERDIG is off until the word is written');
    check(await page.$$eval('#mgBody .slot', x => x.length) === 3, 'the word to write has three letters');
    const keys = await page.$$('#mgBody .key:not(.wide)');
    for (let i = 0; i < slots; i++) await keys[0].click();
    await page.click('#mgBody .key.done'); await page.waitForTimeout(400);
    const marked = await page.$$eval('#mgBody .slot.good, #mgBody .slot.bad', x => x.length);
    check(marked === slots, 'after FERDIG every letter is marked right or wrong');
    await shot('04-writing'); await page.click('#mgClose'); await page.waitForTimeout(500);
    // A real keyboard: type the word for the picture, Enter for FERDIG; every letter must come out right.
    await S(() => window.sofiaby.GAME.play('skriv') && null); await page.waitForTimeout(900);
    const wpic = (await page.textContent('#mgBody .bigpic')).trim(), word = (await S(e => window.sofiaby.wordsFor(e), wpic))[0];
    // A key event for each letter (Playwright's keyboard has no keys for Æ, Ø and Å, so those are sent as the event a keyboard sends).
    for (const ch of word.toLowerCase()) { if (/[a-z]/.test(ch)) await page.keyboard.press(ch); else await S(k => dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })), ch); }
    await page.keyboard.press('Enter'); await page.waitForTimeout(400);
    check(await page.$$eval('#mgBody .slot.good', x => x.length) === word.length, `typing ${word} on the keyboard writes it`);
    await page.click('#mgClose'); await page.waitForTimeout(500);
    // The boombox: at 12 stars it turns up at home; switched on, everyone squish-bounces to the beat, in another place too; bed, and it stops.
    await S(() => { const s = window.sofiaby; s.SAVE.totalStars = Math.max(12, s.SAVE.totalStars); s.GAME.checkRewards(); });
    // (Its card may have come already, when the stars from William's and Vilde's games passed 12.)
    await page.waitForSelector('#bannerOk', { state: 'visible', timeout: 4000 }).catch(() => { }); if (await page.isVisible('#bannerOk')) await page.click('#bannerOk'); await page.waitForTimeout(400);
    check(await S(() => !!window.sofiaby.SAVE.unlocked.boombox), 'the boombox is unlocked at 12 stars');
    await S(() => { const s = window.sofiaby; s.enterPlace(s.HOUSE, { x: .8, z: -1.8, heading: Math.PI }); }); await page.waitForTimeout(600);
    await S(() => { const e = window.sofiaby.engine; e.use(e.things.find(t => t.id === 'boombox')); }); await page.waitForTimeout(1200);
    const ys = []; for (let i = 0; i < 5; i++) { ys.push(await S(() => window.sofiaby.engine.sofia.inner.scale.y)); await page.waitForTimeout(130); }
    await shot('13-boombox');
    check(await S(() => window.sofiaby.GROOVE.on) && ys.some(y => Math.abs(y - 1) > .02), 'the boombox plays, and Sofia squish-bounces to the beat');
    await S(() => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === 'lianvannet')); }); await page.waitForTimeout(600);
    check(await S(() => window.sofiaby.GROOVE.on), 'the music goes on in another place');
    // Teeth: the morning brushing counts once; sleeping without the evening brushing breaks the streak and brings the germ.
    await S(() => { const s = window.sofiaby; s.enterPlace(s.HOUSE); s.brushed(); }); await page.waitForTimeout(600);
    check(await S(() => window.sofiaby.SAVE.streak === 1 && window.sofiaby.SAVE.brushedMorning), 'morning brushing: streak 1');
    await S(() => { window.sofiaby.SAVE.t = .95; window.sofiaby.GAME.bed(); });
    // Bedtime: she lies down, the dream bubble opens, and STÅ OPP starts the next day.
    await page.waitForFunction(() => [...document.querySelectorAll('#actions button')].some(b => b.textContent.includes('STÅ OPP')), null, { timeout: 20000 });
    await page.waitForTimeout(1500); await shot('05-dream');
    check(await S(() => window.sofiaby.dream?.group.visible === true), 'she dreams when she sleeps');
    await page.click('#actions button'); await page.waitForTimeout(3000);
    check(await S(() => window.sofiaby.SAVE.day === 2 && window.sofiaby.SAVE.streak === 0 && window.sofiaby.SAVE.germ), 'sleeping without brushing: new day, streak 0, germ');
    check(await S(() => !window.sofiaby.GROOVE.on && !window.sofiaby.SAVE.boombox), 'the boombox stopped when she went to bed');
    await shot('06-streak-lost');
    if (await page.isVisible('#bannerOk')) await page.click('#bannerOk');
    // Drive to KIWI: the first visit unlocks the KIWI paint.
    await S(() => { const s = window.sofiaby; s.goTo(s.HOME); }); await page.waitForTimeout(800);
    if (await page.isVisible('#bannerOk')) await page.click('#bannerOk');
    await S(() => window.sofiaby.engine.things.find(t => t.id === 'car').action()); await page.waitForTimeout(600);
    await page.click('#panelBody .card:nth-child(2)'); await page.waitForTimeout(5000); await shot('06-drive');
    await page.waitForFunction(() => window.sofiaby.SAVE.visits.kiwi === 1, null, { timeout: 30000 }); await page.waitForTimeout(1500);
    await page.waitForFunction(() => !!window.sofiaby.SAVE.unlocked.kiwi, null, { timeout: 8000 }).catch(() => { });
    check(await S(() => window.sofiaby.SAVE.visits.kiwi === 1 && !!window.sofiaby.SAVE.unlocked.kiwi), 'drove to KIWI and got the KIWI paint');
    check(await S(() => { const p = window.sofiaby.engine.sofia.pos; return Math.hypot(p.x + 9.5, p.z - 5.6) < 1.2; }), 'after the drive she stands by the car, where she got out');
    check(await S(() => getComputedStyle(document.getElementById('xfade')).display === 'none'), 'the cross-fade from the drive to the place is over');
    // The first-visit card must be on top and tappable, not hidden behind the black fade.
    await page.waitForSelector('#bannerOk', { state: 'visible', timeout: 5000 }).catch(() => { });
    check(await S(() => !document.getElementById('fade').classList.contains('on')), 'the screen is not left black after arriving');
    let tapped = true; await page.click('#bannerOk', { timeout: 3000 }).catch(() => { tapped = false; });
    check(tapped, 'the KIWI card can be tapped away');
    await shot('07-kiwi');
  } catch (e) { fails.push('test error: ' + e.message); console.log(e); }
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close(); server.close();
  console.log(fails.length ? `\n${fails.length} failed` : '\nall passed');
  process.exit(fails.length ? 1 : 0);
});
