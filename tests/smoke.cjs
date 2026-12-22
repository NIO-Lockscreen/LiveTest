// A smoke test in a real browser (Playwright + Chromium): node tests/smoke.cjs
// It serves the folder itself and plays the game in parts that do not need each other, each in a browser of its own with a fresh save, a few
// at a time: every place and every inside, every thing that can be tapped, parts of the games (also wrongly, to check that guessing gives no
// stars), brushing teeth, sleeping without the evening brushing (the streak must break), painting, and the drive to KIWI.
// Only some of it: node tests/smoke.cjs paint drive   (the names are the keys of PARTS below)
// Screenshots go to tests/shots/. Exits with code 1 on any page error or failed check.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const server = http.createServer((req, res) => { const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]) === '/' ? 'index.html' : decodeURIComponent(req.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' }); res.end(d); }); });

// Each part gets { page, S (run in the page), shot, check, errors, begin (tap START) } and starts with a new game, already begun
// (START tapped, Sofia at home) unless it says begin: false.
const PARTS = {
  // The start screen, the grown-ups' settings, fullscreen
  start: { begin: false, async run({ page, S, shot, check, errors, begin }) {
    // The grown-ups' settings: from the quiet button on the start screen (not from the bag).
    await page.click('#grownStart'); await page.waitForTimeout(300);
    check(await page.isVisible('#grownBody label'), 'the start screen opens the grown-ups\' settings');
    await page.click('#grownClose'); await page.waitForTimeout(200);
    await begin(); await shot('01-home-inside');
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
  } },
  // Every place and every inside loads
  places: { async run({ page, S, shot, check, errors, begin }) {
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
  } },
  // Winter and Christmas: snow everywhere, and the big present in the garden that has Santa's sleigh in it
  christmas: { query: '?jul=1&vinter=1', async run({ page, S, shot, check, errors, begin }) {
    await S(() => { const s = window.sofiaby; s.SAVE.visits.hjem = 1; s.enterPlace(s.HOME); }); await page.waitForTimeout(1200); await shot('11-christmas');
    check(await S(() => { const e = window.sofiaby.engine, w = e.props.map(p => p.word); return e.kit.winter && e.kit.christmas && e.scene.getObjectByName('snø').visible && w.includes('SNØMANN') && w.includes('JULETRE'); }), 'in December home has snow in the air, a snowman and a Christmas tree');
    check(await S(() => { const e = window.sofiaby.engine, t = e.things.find(x => x.id === 'gave'); if (!t) return false; e.sofia.pos.set(t.x + 1.4, 0, t.z + 1); e.use(t); return true; }), 'a big present stands in the garden');
    await page.waitForSelector('#bannerOk', { state: 'visible', timeout: 25000 }); await shot('11-sleigh'); await page.click('#bannerOk'); await page.waitForTimeout(500);
    check(await S(() => { const s = window.sofiaby; return s.SAVE.ride === 'sleigh' && s.SAVE.unlocked.sleigh && s.vehicle.model === 'sleigh' && s.SAVE.stars === 0 && s.engine.input && !s.engine.things.some(t => t.id === 'gave') && s.engine.things.find(t => t.id === 'car').sign === 'SLEDE'; }), 'opening it gives her Santa\'s sleigh, for no stars, and she can walk on');
    check(await S(() => { const s = window.sofiaby; s.enterPlace(s.HOME); return !s.engine.things.some(t => t.id === 'gave'); }), 'the present is not there again');
    // A grown-up can choose the season in the settings (the address wins over it, so here only that it is kept).
    await S(() => window.sofiaby.enterPlace(window.sofiaby.HOUSE)); await page.waitForTimeout(400);
    check(await S(() => !window.sofiaby.engine.scene.getObjectByName('snø').visible), 'it does not snow indoors');
  } },
  // Summer: the same town with grass and flowers, no snow and no present
  summer: { query: '?jul=0&vinter=0', async run({ page, S, shot, check, errors, begin }) {
    for (const id of ['hjem', 'kiwi', 'barnehage', 'ludvig', 'william', 'vilde', 'lianvannet', 'gard', 'ishall', 'rakettbasen']) { await S(id => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === id)); }, id); await page.waitForTimeout(350); if (id === 'hjem') await shot('12-summer'); check(await S(() => { const e = window.sofiaby.engine; return !e.kit.winter && !e.scene.getObjectByName('snø').visible && !e.things.some(t => t.id === 'gave') && !e.props.some(p => p.word === 'SNØMANN' || p.word === 'JULETRE'); }), id + ' in summer has no snow'); }
  } },
  // Nearly everything can be tapped: use every prop in every place and every inside, and nothing may go wrong. In three parts, for it takes a while.
  ...Object.fromEntries([1, 2, 3].map(part => ['props' + part, { async run({ page, S, shot, check, errors, begin }) {
    const [used, levels] = await S(async part => {
      const s = window.sofiaby, levels = [...s.places, ...s.rooms].filter((_, i) => i % 3 === part - 1); let n = 0;
      for (const L of levels) { s.enterPlace(L); for (const p of [...s.engine.props]) { s.interact.use(p); n++; await new Promise(r => setTimeout(r, 40)); } await new Promise(r => setTimeout(r, 400)); s.interact.standUp(); s.engine.setInput(true); }
      return [n, levels.length];
    }, part);
    await page.waitForTimeout(1500);
    check(used > 90 && levels > 5 && errors.length === 0, `${used} props used in ${levels} places and rooms, without errors`);
  } }])),
  // Doors in and out, a real tap, finding the way
  doors: { async run({ page, S, shot, check, errors, begin }) {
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
    // Home: the balcony up in the gable, and the big veranda on the ground, which she can walk up on: from the yard to its far corner, and down its other steps
    // to the mailbox, without getting caught on the railing. And the path between the garage and the house: down the steps, to the corner, and up again.
    const deck = await S(async () => {
      const { engine: e, enterPlace, HOME } = window.sofiaby, T = e.T, p = e.sofia.pos, out = {}, f = () => new Promise(requestAnimationFrame); enterPlace(HOME, { x: -3, z: 1.2, heading: 0 }); e.setDrawing(false); e.scene.updateMatrixWorld(true);
      const solid = []; e.scene.traverseVisible(o => { if (o.isMesh && !o.material.transparent) solid.push(o); });
      const red = (x, y) => { const hit = new T.Raycaster(new T.Vector3(x, y, 8.5), new T.Vector3(0, 0, -1)).intersectObjects(solid, false)[0]; return hit ? 8.5 - hit.distance : -99; }; out.low = red(6.02, 1.23); out.high = red(6.02, 3.5);
      const go = async (x, z) => { let there = false; const t = performance.now(); e.walkTo(x, z, () => { there = true; }); while (!there && performance.now() - t < 15000) await f(); const ok = there && Math.hypot(p.x - x, p.z - z) < .5; for (let i = 0; i < 12; i++) await f(); return { ok, lift: e.sofia.lift }; };
      out.up = await go(9.2, 5.4); out.down = await go(3.6, 8.2); out.yard = await go(-3.2, -3); out.path = await go(-3.3, -12.2); out.back = await go(-3.2, -3); e.setDrawing(true); return out;
    });
    check(Math.abs(deck.low - 6.4) < .15 && Math.abs(deck.high + 1.8) < .15, `home has its balcony and its big veranda: a railing out in the garden (z ${deck.low.toFixed(1)}) and one up in the gable (z ${deck.high.toFixed(1)})`);
    check(deck.up.ok && deck.up.lift > .3, `she walks up on the veranda and to its far corner (${deck.up.lift.toFixed(2)} m up)`); check(deck.down.ok && Math.abs(deck.down.lift) < .02, 'and down the other steps, to the mailbox');
    check(deck.yard.ok && deck.path.ok && deck.path.lift < -1 && deck.back.ok && Math.abs(deck.back.lift) < .02, `the path between the garage and the house takes her down to the corner (${deck.path.lift.toFixed(2)} m), and up again`);
    await S(() => { const s = window.sofiaby; s.enterPlace(s.HOME, { x: 11, z: 6.6, heading: Math.PI }); }); await page.waitForTimeout(600);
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
  } },
  // The easel, and the pictures on the wall
  paint: { async run({ page, S, shot, check, errors, begin }) {
    // Painting at the easel: a blank sheet, a stroke, FERDIG, and the picture is kept (and hangs on the wall).
    const paint = async id => { await S(() => { window.sofiaby.GAME.paint(); }); await page.click(`[data-sheet="${id}"]`); return page.$eval('.paper', c => { const r = c.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }); };
    const px = (x, y) => page.$eval('.paper canvas', (c, [x, y]) => [...c.getContext('2d').getImageData(Math.floor(c.width * x), Math.floor(c.height * y), 1, 1).data].slice(0, 3).join(), [x, y]);
    await S(() => { const s = window.sofiaby; s.enterPlace(s.HOUSE); }); await page.waitForTimeout(400);
    const pb = await paint('blank'), at = (x, y) => [pb[0] + pb[2] * x, pb[1] + pb[3] * y];
    const ring = async (gap, x = .35, y = .5, r = .2) => { for (let a = 0; a <= Math.PI * 2 - gap; a += .05) { await page.mouse.move(...at(x + Math.cos(a) * r * .75, y + Math.sin(a) * r)); if (!a) await page.mouse.down(); } await page.mouse.up(); };
    // The bucket: a tap in a ring that is not quite closed fills the ring, and the colour does not run out through the gap.
    await page.click('.pot >> nth=6'); await ring(.26);
    await page.click('.tool.fill'); await page.click('.pot >> nth=5'); await page.mouse.click(...at(.35, .5)); await shot('11-paint');
    check(await px(.35, .5) === '65,167,244' && await px(.9, .9) === '255,255,255', 'the bucket fills a ring she drew, and does not leak through a small gap in it');
    // ANGRE takes back the fill; a new sheet can be taken back too, so nothing is lost by a tap in the wrong place.
    await page.click('.undo'); check(await px(.35, .5) === '255,255,255' && await px(.5, .5) !== '255,255,255', 'ANGRE takes back the last thing only');
    await page.click('.painttop .btn.grey'); await page.click('[data-sheet="blank"]'); const gone = await px(.5, .5); await page.click('.undo');
    check(gone === '255,255,255' && await px(.5, .5) !== '255,255,255', 'ANGRE takes back a new sheet, and the picture is there again');
    await page.click('.painttop .btn.done'); await page.waitForTimeout(800);
    check(await S(() => window.sofiaby.SAVE.paintings.length === 1 && window.sofiaby.SAVE.paintings[0].startsWith('data:image/jpeg')), 'painting at the easel: the picture is kept');
    // A drawing to colour in: one tap colours the whole field, and closing with the cross keeps the picture as well.
    await paint('katt'); await page.click('.pot >> nth=1'); await page.mouse.click(...at(.5, .22)); await shot('11-paint-katt');
    check(await px(.5, .22) === '255,138,44' && await px(.5, .8) === '255,255,255', 'a drawing to colour in: a tap colours the cat\'s head, and only the head');
    await page.click('.painttop .x'); await page.waitForTimeout(500);
    check(await S(() => window.sofiaby.SAVE.paintings.length === 2), 'closing with the cross keeps the picture');
    await paint('blank'); await page.click('.painttop .x'); await page.waitForTimeout(300);
    check(await S(() => window.sofiaby.SAVE.paintings.length === 2 && !window.sofiaby.painter.open_), 'an empty sheet is not kept');
    // Five pictures hang at home (a sixth pushes the oldest out); a tap on one shows it, and FJERN takes it down.
    await S(() => { const s = window.sofiaby, p = s.SAVE.paintings[0]; s.SAVE.paintings = [p, p, p, p, p, p].slice(0, 5); s.GAME.onPainting?.(p); });
    check(await S(() => window.sofiaby.engine.props.filter(p => p.word === 'BILDE').length === 5), 'five picture frames on the wall at home');
    await S(() => window.sofiaby.GAME.viewPainting(1)); await page.waitForSelector('#panel:not(.hidden) #panelBody img', { timeout: 4000 });
    await page.click('#panelBody .btn.pink'); await page.waitForTimeout(400);
    check(await S(() => window.sofiaby.SAVE.paintings.length === 4), 'a picture at home can be taken down (FJERN)');
  } },
  // Small fingers: pinching and double taps must never zoom the page. Safari on the iPad ignores the viewport tag's user-scalable=no and drops the
  // page's touch-action inside whatever scrolls, so both are taken out of the page here, and touch.js alone has to hold.
  touch: { begin: false, page: { hasTouch: true, isMobile: true }, args: ['--enable-pinch', '--enable-viewport'],
    html: h => h.replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1">').replace(/touch-action:[\w-]+;?/g, ''),
    async run({ page, S, check, begin }) {
    const cdp = await page.context().newCDPSession(page), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    const pinch = async (x, y) => { const P = d => [{ x: x - d, y, id: 1 }, { x: x + d, y, id: 2 }]; await T('touchStart', P(40)); for (let d = 50; d < 280; d += 20) { await T('touchMove', P(d)); await page.waitForTimeout(12); } await T('touchEnd', []); await page.waitForTimeout(200); };
    const twice = async (x, y) => { for (let i = 0; i < 2; i++) { await T('touchStart', [{ x, y, id: 1 }]); await T('touchEnd', []); await page.waitForTimeout(60); } await page.waitForTimeout(300); };
    const full = () => S(() => visualViewport.scale < 1.01);
    await pinch(590, 300); check(await full(), 'a pinch on the start screen does not zoom');
    await begin(); await pinch(590, 400); await twice(590, 500); check(await full(), 'a pinch and a double tap in the town do not zoom');
    await S(() => window.sofiaby.ui.panel('TEST', b => { b.innerHTML = '<div class="grid">' + '<button class="card"><span class="e">🚗</span></button>'.repeat(40) + '</div>'; })); await page.waitForTimeout(400);
    await pinch(590, 400); await twice(590, 300); check(await full(), 'a pinch and a double tap in a panel that scrolls do not zoom');
    await T('touchStart', [{ x: 590, y: 600, id: 1 }]); for (let y = 580; y > 300; y -= 20) { await T('touchMove', [{ x: 590, y, id: 1 }]); await page.waitForTimeout(16); } await T('touchEnd', []); await page.waitForTimeout(200);
    check(await S(() => document.querySelector('#panel .panel').scrollTop > 100), 'one finger still scrolls the panel');
  } },
  // The phone, talking and giving
  people: { async run({ page, S, shot, check, errors, begin }) {
    // The white phone on the dresser at home: the contacts are the friends she has met; she calls Vilde, and Vilde comes in and is with her.
    await S(() => { const s = window.sofiaby; s.SAVE.friends.vilde.met = true; s.SAVE.party = []; s.engine.party.set([]); s.enterPlace(s.HOUSE); });
    await S(() => window.sofiaby.GAME.phone()); await page.waitForSelector('#panel:not(.hidden) #panelBody .card', { timeout: 4000 });
    check(await S(() => [...document.querySelectorAll('#panelBody .card .t')].map(t => t.textContent).includes('VILDE')), 'the phone lists the friends she has met');
    await page.click('#panelBody .card:has-text("VILDE")');
    await page.waitForFunction(() => window.sofiaby.SAVE.party.includes('vilde'), null, { timeout: 15000 }).catch(() => { });
    check(await S(() => window.sofiaby.SAVE.party.includes('vilde') && !document.querySelector('.phonecall')), 'calling Vilde on the phone: she comes over and is with her');
    await page.waitForTimeout(600);
    await S(() => { const s = window.sofiaby; s.SAVE.party = []; s.engine.party.set([]); });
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
  } },
  // William's and Vilde's games, the piano, the pram
  friends: { async run({ page, S, shot, check, errors, begin }) {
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
  } },
  // The whole town along: no limit to how many follow her, at the table, on the road, and the children home to bed at night
  crowd: { async run({ page, S, shot, check, errors }) {
    const calls = () => S(() => window.sofiaby.engine.renderer.info.render.calls);
    // Eight are with her, and she calls the ninth: he comes, and nobody has to leave.
    await S(() => { const s = window.sofiaby; for (const k in s.SAVE.friends) s.SAVE.friends[k].met = true; s.SAVE.party = Object.keys(s.SAVE.friends).filter(k => k !== 'william'); s.enterPlace(s.HOUSE); s.GAME.phone(); });
    await page.waitForSelector('#panel:not(.hidden) #panelBody .card', { timeout: 4000 });
    await page.click('#panelBody .card:has-text("WILLIAM")');
    await page.waitForFunction(() => window.sofiaby.SAVE.party.includes('william'), null, { timeout: 15000 }).catch(() => { }); await page.waitForTimeout(400);
    check(await S(() => { const s = window.sofiaby; return s.SAVE.party.length === 9 && s.engine.party.members.length === 9 && s.engine.party.members.every(m => m.group.parent); }), 'the ninth friend comes when called, and all nine are with her');
    // In every place they all stand on free ground round her, none inside another; and they come after her when she walks.
    const bad = await S(async () => {
      const s = window.sofiaby, e = s.engine, out = [];
      for (const p of s.places) {
        s.enterPlace(p); await new Promise(r => setTimeout(r, 120)); const M = e.party.members;
        if (M.some((a, i) => M.slice(i + 1).some(b => Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z) < .5))) out.push(p.id + ': two in one spot');
        if (M.some(a => Math.hypot(a.pos.x - e.sofia.pos.x, a.pos.z - e.sofia.pos.z) < .6)) out.push(p.id + ': one stands in Sofia');
        for (const a of M) if (e.blocked(a.pos.x, a.pos.z, .1)) out.push(p.id + ': ' + a.id + ' stands in something');
      } return out;
    });
    check(!bad.length, 'nine friends find room round her in every place' + (bad.length ? ': ' + bad.join(', ') : ''));
    await S(() => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === 'ludvig')); }); await page.waitForTimeout(400);
    await S(() => new Promise(r => { const e = window.sofiaby.engine; e.walkTo(6, 5, r); setTimeout(r, 14000); })); await page.waitForTimeout(1200); await shot('17-town');
    const far = await S(() => { const e = window.sofiaby.engine; return Math.max(...e.party.members.map(m => Math.hypot(m.pos.x - e.sofia.pos.x, m.pos.z - e.sofia.pos.z))); });
    check(far < 9, `they all follow when she walks (the last ${far.toFixed(1)} m behind)`);
    const n = await calls(); check(n < 480, `still quick to draw with all nine along (${n} draw calls)`);
    // After the car: two rows, one on each side, never two on the same spot (played at 60 steps a second, at full speed, round a bend).
    const run = await S(() => {
      const P = window.sofiaby.engine.party, g = { pos: { x: 0, z: 0 } }; let h = 0, near = 9, side = 9; P.reset(g.pos, 0, { behind: 1.5 });
      for (let i = 0; i < 360; i++) { h += (i > 180 ? .4 : 0) / 60; g.pos.x -= Math.sin(h) * 23 / 60; g.pos.z -= Math.cos(h) * 23 / 60; P.update(1 / 60, i / 60, g, false, { lead: 1.5, maxSpeed: 40 });
        if (i > 90) P.members.forEach((a, k) => { const dx = a.pos.x - g.pos.x, dz = a.pos.z - g.pos.z; side = Math.min(side, Math.abs(dx * Math.cos(h) - dz * Math.sin(h))); for (const b of P.members.slice(k + 1)) near = Math.min(near, Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z)); }); }
      return { near, side };
    });
    check(run.near > .45 && run.side > 1, `they run on both sides of the car, not in it or in each other (${run.near.toFixed(2)} m apart, ${run.side.toFixed(2)} m from its middle)`);
    // A meal: the children sit, the rest stand round the table with popcorn and cheer for each bite.
    await S(() => { const s = window.sofiaby; s.enterPlace(s.HOUSE); s.engine.sofia.pos.set(1, 0, -.8); s.GAME.meal(); });
    await page.waitForSelector('#panel:not(.hidden) #panelBody .card', { timeout: 20000 });
    check(await S(() => { const s = window.sofiaby, A = s.meals.audience, M = s.engine.party.members; return A.length === 6 && M.filter(m => m.seat != null).map(m => m.id).sort().join() === 'ludvig,vilde,william' && A.every(id => !['ludvig', 'vilde', 'william'].includes(id)); }), 'at the table: the three children sit, and the six others stand round with popcorn');
    await page.click('#panelBody .card:nth-child(1)');
    let cheered = 0;
    for (let i = 0; i < 5; i++) { // (two taps in a row, faster than her friends chew, too)
      await page.waitForSelector('#actions button', { timeout: 15000 }); await page.evaluate(() => document.querySelector('#actions button')?.click());
      if (i < 3) { const ok = await page.waitForFunction(() => window.sofiaby.engine.party.members.some(m => ['hop', 'spin'].includes(m.action)), null, { timeout: 8000 }).then(() => 1, () => 0); cheered += ok; if (i === 1) await shot('17-popcorn'); }
    }
    check(cheered === 3, `they jump and cheer when she takes a bite (${cheered} of 3)`);
    for (let i = 0; i < 40 && await S(() => window.sofiaby.meals.busy); i++) { if (await page.isVisible('#bannerOk')) await page.click('#bannerOk').catch(() => { }); await page.waitForTimeout(500); }
    check(await S(() => { const s = window.sofiaby; return !s.meals.busy && !s.meals.audience.length && !s.engine.party.held && s.SAVE.party.every(id => s.SAVE.friends[id].h_mat === s.SAVE.day); }), 'the meal ends, the popcorn is gone, and all nine got a heart');
    for (let i = 0; i < 20; i++) { if (await page.isVisible('#bannerOk')) await page.click('#bannerOk').catch(() => { }); else if (i > 3) break; await page.waitForTimeout(400); } // (gifts at three hearts)
    // Bedtime: the children say good night and go home; the pets stay over. In the morning she can fetch the children where they live, or call.
    await S(() => { const s = window.sofiaby; s.SAVE.t = .93; s.SAVE.brushedMorning = s.SAVE.brushedEvening = true; window.__said.length = 0; s.enterPlace(s.HOUSE); s.engine.sofia.pos.set(-1.4, 0, .8); s.GAME.bed(); });
    await page.waitForFunction(() => window.sofiaby.engine.sofia.pose === 'lie', null, { timeout: 30000 }).catch(() => { });
    check(await S(() => { const s = window.sofiaby, kids = ['ludvig', 'vilde', 'william']; return s.SAVE.party.length === 6 && !s.SAVE.party.some(id => kids.includes(id)) && kids.every(id => !s.engine.actors[id].group.parent); }), 'at bedtime the children go home, and the six pets stay with her');
    check(await S(() => /god natt.*går hjem/i.test(window.__said.join(' '))), 'it is said aloud that they go home');
    await page.waitForFunction(() => /STÅ OPP/.test(document.querySelector('#actions button')?.textContent || ''), null, { timeout: 20000 }); await page.evaluate(() => document.querySelector('#actions button').click());
    await page.waitForFunction(() => window.sofiaby.engine.input && window.sofiaby.SAVE.t < .1, null, { timeout: 20000 }).catch(() => { });
    check(await S(() => { const s = window.sofiaby, P = s.engine.party; return P.members.length === 6 && !P.held && P.members.every(m => m.action !== 'sleep'); }), 'in the morning the pets are up and with her');
    check(await S(() => ['ludvig', 'vilde', 'william'].every(id => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === id)); return s.engine.npcs.some(n => n.id === id); })), 'the children are at their own places, to be fetched');
    await S(() => { const s = window.sofiaby; s.enterPlace(s.HOUSE); s.GAME.phone(); }); await page.waitForSelector('#panel:not(.hidden) #panelBody .card', { timeout: 4000 });
    await page.click('#panelBody .card:has-text("VILDE")');
    await page.waitForFunction(() => window.sofiaby.SAVE.party.includes('vilde'), null, { timeout: 15000 }).catch(() => { });
    check(await S(() => window.sofiaby.SAVE.party.length === 7), 'or called: Vilde comes, and the pets are still there');
    check(errors.length === 0, 'the whole town along without errors' + (errors.length ? ': ' + errors[0] : ''));
  } },
  // A meal, PEG and the garage
  meal: { async run({ page, S, shot, check, errors, begin }) {
    // Eating at the table: she sits on her chair, reads the menu (food only, no PEG there), and eats five bites; Ludvig eats with her.
    await S(() => { const s = window.sofiaby; s.SAVE.friends.ludvig.met = true; s.SAVE.party = ['ludvig']; s.enterPlace(s.HOUSE); }); await page.waitForTimeout(600);
    await S(() => window.sofiaby.GAME.meal());
    await page.waitForSelector('#panel:not(.hidden) #panelBody .card', { timeout: 15000 });
    check(await S(() => window.sofiaby.engine.sofia.seat != null), 'she sits down on her chair before the menu');
    check(!(await page.textContent('#panelBody')).includes('PEG'), 'the menu is food only (PEG is its own meal)');
    check(await S(() => window.__said.join(' ').toUpperCase().includes('HVA VIL DU SPISE?')) && await page.$$eval('#panelBody .card', cs => cs.every(c => /^[A-ZÆØÅ]+$/.test(c.textContent.trim()))), 'the menu asks its question aloud, and the dishes are words to read');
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
    // Shut, the door covers the opening and nothing sticks out through it; up, it is gone behind the lintel (not out through the roof), and one sees into the
    // garage. Rays from the drive, all over the opening.
    const gate = await S(() => {
      const { engine } = window.sofiaby, T = engine.T, t = engine.things.find(q => q.id === 'garage'), door = t.pokes[0][0], ray = new T.Raycaster(), list = [], of = o => { for (; o; o = o.parent) if (o === door) return true; return false; };
      const look = k => {
        door.userData.roll(k); engine.scene.updateMatrixWorld(true); list.length = 0; door.parent.parent.traverseVisible(o => { if (o.isMesh) list.push(o); }); let on = 0, deep = 0, n = 0;
        for (let x = -1.7; x <= 1.7; x += .247) for (let y = .133; y <= 2.1; y += .187) { ray.set(new T.Vector3(t.x + x, y, t.z), new T.Vector3(0, 0, -1)); const hit = ray.intersectObjects(list, false)[0]; n++; if (hit && of(hit.object)) on++; if (hit && !of(hit.object) && hit.distance > .85) deep++; }
        const b = new T.Box3(); door.traverseVisible(o => { if (o.isMesh) b.expandByObject(o); }); return { on: on / n, deep: deep / n, top: b.max.y };
      };
      const view = door.parent.parent.getObjectByName('garasjen innenfra'), shut = { ...look(0), view: view.visible }, up = { ...look(1), view: view.visible }; door.userData.roll(0); return { shut, up, tris: view.geometry.attributes.position.count / 3 };
    });
    check(gate.shut.on === 1, `the garage door is shut, with nothing sticking out through it (${Math.round(gate.shut.on * 100)} %)`); check(gate.up.deep === 1 && gate.up.top < 2.6, `rolled up it is out of the way, under the roof (${gate.up.top.toFixed(2)} m), and one sees into the garage`);
    check(!gate.shut.view && gate.up.view && gate.tris < 20000, `what one sees is a simple copy of the room (${gate.tris} triangles, one mesh), drawn only while the door is up`);
    await S(() => { window.gateUp = 0; const e = window.sofiaby.engine, t = e.things.find(q => q.id === 'garage'), d = t.pokes[0][0].userData; e.use(t); const f = () => { if (e.level.id === 'hjem') { window.gateUp = Math.max(window.gateUp, d.up); requestAnimationFrame(f); } }; f(); });
    await page.waitForFunction(() => window.sofiaby.engine.level.id === 'garasje', null, { timeout: 12000 }).catch(() => { });
    check(await S(() => window.gateUp > .8), 'it rolls up before she goes in');
    check(await S(() => { const s = window.sofiaby; return s.engine.level.id === 'garasje' && s.vehicle.car.visible && s.engine.things.filter(t => t.id.startsWith('ride_')).length === 17; }), 'the garage: the car on its turntable and a model for each of the 17 rides (the duckling car and the rubber duck too)');
    await shot('10-garage');
    await S(() => { window.sofiaby.GAME.chooseRide('cat'); });
    await page.waitForSelector('.bubble .choices button', { timeout: 8000 }); await page.click('.bubble .choices button');
    await page.waitForSelector('#bannerOk', { state: 'visible', timeout: 8000 }); await page.click('#bannerOk'); await page.waitForTimeout(400);
    check(await S(() => { const s = window.sofiaby.SAVE; return s.ride === 'cat' && s.unlocked.cat && s.stars === 40; }), 'buying the cat in the garage: 60 stars, and the car is the cat');
    check(await S(() => window.sofiaby.SAVE.colour === '#80694e' && !window.sofiaby.SAVE.skin), 'a new ride comes in its own colours (the cat is a brown tabby)');
    await S(() => { window.sofiaby.GAME.chooseRide('car'); window.sofiaby.GAME.chooseColour('SVART'); }); await page.waitForTimeout(300);
    check(await S(() => window.sofiaby.SAVE.ride === 'car' && window.sofiaby.SAVE.colour === '#14171c'), 'a tap on the car model and the black paint: back to the black car');
    await S(() => { const e = window.sofiaby.engine; e.use(e.things.find(t => t.id === 'out')); });
    await page.waitForFunction(() => window.sofiaby.engine.level.id === 'hjem', null, { timeout: 8000 }).catch(() => { });
    await page.waitForFunction(() => window.sofiaby.engine.sofia.pos.z > -2.9, null, { timeout: 8000 }).catch(() => { });
    check(await S(() => { const e = window.sofiaby.engine; return e.level.id === 'hjem' && (t => Math.hypot(e.sofia.pos.x - t.x, e.sofia.pos.z - t.z - .8) < .8)(e.things.find(t => t.id === 'garage')); }), 'out of the garage, by the garage door');
    await page.waitForFunction(() => { const t = window.sofiaby.engine.things.find(q => q.id === 'garage'); return !t.pokes[0][0].userData.up && !t.gate.box.open; }, null, { timeout: 12000 }).catch(() => { });
    check(await S(() => { const e = window.sofiaby.engine, t = e.things.find(q => q.id === 'garage'); return !t.pokes[0][0].userData.up && !t.gate.box.open && ![e.sofia, ...e.party.members].some(a => a.pos.z < t.z - .7 && Math.abs(a.pos.x - t.x) < 3.2); }), 'and it comes down behind her, with nobody left inside');
    await S(() => { const s = window.sofiaby; s.SAVE.stars = 0; s.enterPlace(s.HOUSE); });
  } },
  // Reading and writing
  words: { async run({ page, S, shot, check, errors, begin }) {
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
  } },
  // The questions are asked aloud, and never give the answer away: the word she is to read is not said before she has answered.
  aloud: { async run({ page, S, shot, check }) {
    const open = async (place, id) => { await S(([place, id]) => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === place)); window.__said.length = 0; id === 'brev' ? s.GAME.mailbox() : s.GAME.play(id); }, [place, id]); await page.waitForSelector('#mgBody button', { timeout: 8000 }); await page.waitForTimeout(700); };
    const said = () => S(() => window.__said.join(' ').toUpperCase()), rested = () => page.waitForFunction(() => !document.querySelector('#mg.mgwait'), null, { timeout: 12000 }), shut = async () => { await S(() => document.getElementById('mgClose').click()); await page.waitForTimeout(400); };
    // The words the answer hangs on, as they stand on the screen (without the ones that only frame the sentence).
    const FRAME = ['HANDLELISTE', 'FLY', 'TIL', 'DEN', 'MED', 'VIL', 'HA', 'HEI', 'SOFIA!', 'JEG', 'EN', 'ET', 'HILSEN'];
    const secret = id => S(([id, FRAME]) => { const B = document.getElementById('mgBody'), q = { kiwi: '.listpaper div', gard: '.sentence', rakett: '.sentence', brev: '.letter' }[id] || '.word'; return [...new Set([...B.querySelectorAll(q)].flatMap(e => e.innerText.split(/\s+/)).map(w => w.replace(/[.]$/, '')).filter(w => w && (id === 'hopp' || !FRAME.includes(w))))]; }, [id, FRAME]);
    const leaks = (words, text) => words.filter(w => new RegExp(`(^|[^A-ZÆØÅ])${w}([^A-ZÆØÅ]|$)`).test(text));
    for (const [place, id] of [['kiwi', 'kiwi'], ['ludvig', 'simon'], ['william', 'hopp'], ['vilde', 'blomster'], ['gard', 'gard'], ['rakettbasen', 'rakett'], ['hjem', 'brev']]) {
      await S(() => { window.sofiaby.SAVE.letterDay = 0; }); await open(place, id);
      const words = await secret(id), first = await said();
      // Then a wrong answer (or, on the farm, a first pick): still not said.
      await S(id => { const B = document.getElementById('mgBody'), s = window.sofiaby, t = B.innerText; if (id === 'kiwi') { const l = [...B.querySelectorAll('.listpaper div')].map(d => d.textContent); [...B.querySelectorAll('.goods')].find(b => !s.wordsFor(b.textContent).some(w => l.includes(w))).click(); } else if (id === 'gard') B.querySelector('.choice').click(); }, id);
      await page.click('#mgHear'); await page.waitForTimeout(300); const later = await said(), out = leaks(words, first + ' ' + later);
      check(words.length > 0 && first.includes('?') && out.length === 0, `${id}: the question is asked aloud and gives nothing away (${words.join(', ')}${out.length ? '; SAID: ' + out.join(', ') : ''})`);
      await shut();
    }
    // A friend who asks her something is heard, not only written.
    const heard = await S(async () => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === 'ludvig')); window.__said.length = 0; s.GAME.talkFriend('ludvig'); await new Promise(r => setTimeout(r, 400)); const t = window.__said.join(' '); document.querySelector('.bubble .choices button.no')?.click(); return t; });
    check(heard.length > 3, `a friend with something to ask is read aloud (${heard})`);
    // Once she has answered, she hears the word.
    await open('william', 'hopp');
    const n = await S(() => { const B = document.getElementById('mgBody'), w = B.querySelector('.word').textContent, N = { EN: 1, TO: 2, TRE: 3, FIRE: 4, FEM: 5, SEKS: 6 }[w]; [...B.querySelectorAll('.choice')].find(b => b.querySelectorAll('span span').length === N).click(); return w; });
    await page.waitForTimeout(300); check(leaks([n], await said()).length === 1, 'once she has answered, the word is said'); await shut();
    // Fishing: the word is said (the picture shows it), the fish swim the way they look, and a miss puts no written answer on the screen.
    await open('lianvannet', 'fiske');
    const look = () => page.$$eval('#mgBody .fish', fs => fs.map(f => [f.getBoundingClientRect().x, f.classList.contains('flip')]));
    const f0 = await look(); await page.waitForTimeout(600); const f1 = await look();
    check(f0.every(([x, flip], i) => f1[i][1] !== flip || Math.abs(f1[i][0] - x) < .5 || (f1[i][0] > x) === flip), 'the fish swim nose first');
    const W = await S(() => { const pic = document.querySelector('#mgBody .bigpic').textContent.trim(), fs = [...document.querySelectorAll('#mgBody .fish')], is = f => window.sofiaby.emojiOf(f.textContent.trim()) === pic, right = fs.find(is).textContent.trim(); fs.find(f => !is(f)).click(); return right; });
    await page.waitForTimeout(200); await rested(); await page.waitForTimeout(200);
    check(await S(W => { const c = document.getElementById('mgBody').cloneNode(true); c.querySelectorAll('.fish').forEach(f => f.remove()); return !c.textContent.includes(W); }, W), 'after a wrong fish the word is not written anywhere but on its fish'); await shot('03b-fishing'); await shut();
    // Writing: after a miss the wrong letters are gone, and nothing shows what they should have been.
    await open('barnehage', 'skriv');
    const want = await S(() => { const B = document.getElementById('mgBody'), w = window.sofiaby.wordsFor(B.querySelector('.bigpic').textContent.trim()).find(x => x.length === 3), keys = [...B.querySelectorAll('.key:not(.wide)')], bad = keys.find(k => !w.includes(k.textContent)); keys.find(k => k.textContent === w[0]).click(); bad.click(); bad.click(); B.querySelector('.key.done').click(); return w; });
    await page.waitForTimeout(200); await rested(); await page.waitForTimeout(200);
    check(await page.$$eval('#mgBody .slot', ss => ss.map(s => s.textContent).join('|')) === `${want[0]}||`, 'writing: after a miss the right letter stays, and the empty places stay empty');
    await S(w => { const B = document.getElementById('mgBody'); for (const c of w.slice(1)) [...B.querySelectorAll('.key:not(.wide)')].find(k => k.textContent === c).click(); B.querySelector('.key.done').click(); }, want);
    await page.waitForFunction(() => document.querySelector('#mgDots i')?.className === 'ok1', null, { timeout: 8000 }).catch(() => { });
    check(await page.$eval('#mgDots i', d => d.className) === 'ok1', 'and the second try is worth one star'); await shut();
    // The farm: with the food picked, the animals light up.
    await open('gard', 'gard'); await S(() => document.querySelector('#mgBody .choice').click());
    check(await S(() => document.querySelectorAll('#mgBody .row')[1].classList.contains('next')), 'with the food picked, the animals light up'); await shut();
  } },
  // Skating: a wrong letter trips her, a whole word is not tripped over, and a word finished on the way out brings no new letters.
  ice: { async run({ page, S, shot, check }) {
    await S(() => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === 'ishall')); const e = s.engine; e.use(e.things.find(t => t.id === 'skates')); window.__k = e.info.skate; }); await page.waitForTimeout(600);
    const at = pickB => S(p => { const k = window.__k, b = k.blocks.find(b => (b.ch === k.next) === p); window.sofiaby.engine.sofia.pos.set(b.x, 0, b.z); return [b.x, b.z]; }, pickB);
    const [bx, bz] = await at(false); await page.waitForFunction(() => window.__k.falls === 1, null, { timeout: 8000 }).catch(() => { });
    await page.waitForFunction(([x, z]) => window.__k.blocks.every(b => Math.hypot(b.x - x, b.z - z) > .9), [bx, bz], { timeout: 8000 }).catch(() => { });
    check(await S(([x, z]) => { const k = window.__k; return k.falls === 1 && [...document.querySelectorAll('body > .panel .slot')].every(s => !s.textContent) && k.blocks.every(b => Math.hypot(b.x - x, b.z - z) > .9); }, [bx, bz]), 'a wrong letter on the ice: she falls once, and the letter slides away from her');
    // A letter she tripped over while it was wrong, and has not moved away from: when its turn comes, it counts at once.
    await page.waitForTimeout(1700); const before = await S(() => { const k = window.__k, n = k.blocks.length, b = k.blocks.find(q => q.ch === k.next); b.met = true; window.sofiaby.engine.sofia.pos.set(b.x, 0, b.z); return n; });
    await page.waitForFunction(n => window.__k.blocks.length < n, before, { timeout: 8000 }).catch(() => { });
    check(await S(n => window.__k.blocks.length === n - 1, before), 'a letter she has just tripped over counts at once when it is the right one');
    const left = await S(() => window.__k.blocks.length); await at(true); await page.waitForFunction(n => window.__k.blocks.length < n, left, { timeout: 15000 }).catch(() => { });
    // The last letter, and then straight on to one that is left over, before the next word comes. (What she tripped over on the way does not count.)
    const calm = await S(async () => {
      const k = window.__k, s = window.sofiaby, frame = () => new Promise(requestAnimationFrame), t0 = performance.now(), b = k.blocks.find(q => q.ch === k.next), word = k.word; if (!b) return false; s.engine.sofia.pos.set(b.x, 0, b.z);
      while (k.next !== undefined && performance.now() - t0 < 15000) await frame(); const falls = k.falls, left = k.blocks[0]; if (k.next !== undefined || !left) return false;
      s.engine.sofia.pos.set(left.x, 0, left.z); for (let i = 0; i < 6 && k.word === word && k.next === undefined; i++) await frame(); const now = k.word === word && k.next === undefined ? k.falls : falls; return now === falls;
    });
    await S(() => { const s = window.sofiaby; s.enterPlace(s.HOME); }); await page.waitForTimeout(1500);
    check(calm && await S(() => !window.__k.active && window.__k.blocks.length === 0 && !document.querySelector('body > .panel .slots')), 'the letters left over trip nobody, and leaving brings no new word');
  } },
  // The sound: every recording can be played, the effects and the horns use them, every tune adds up, the carols come at Christmas, and the rides hum
  sound: { query: '?jul=1&vinter=1', begin: false, async run({ page, S, check, begin }) {
    // (Decoded recordings are marked, to tell them from the noise the game makes itself.)
    await S(() => { window.__rec = 0; window.__osc = 0; const P = BaseAudioContext.prototype, d = P.decodeAudioData; P.decodeAudioData = function (x, ok, no) { return d.call(this, x, b => { b.__rec = true; ok?.(b); }, no); };
      const st = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer?.__rec) window.__rec++; return st.apply(this, a); }; });
    await begin(); await page.waitForFunction(() => { const s = window.sofiaby.sampleState(); return s.ready + s.failed >= s.files; }, null, { timeout: 40000 }).catch(() => { });
    const st = await S(() => window.sofiaby.sampleState()); check(st.files > 100 && st.ready === st.files, `every recording can be played (${st.ready} of ${st.files})`);
    // The music: her home's carol first, on the piano, and something comes out of the speakers.
    await page.waitForFunction(() => window.sofiaby.soundtrack.piece?.step > 8, null, { timeout: 15000 }).catch(() => { });
    const loud = await S(async () => { const { ctx, out } = window.sofiaby.audioOut(), an = ctx.createAnalyser(), b = new Float32Array(2048); out.connect(an); let top = 0; for (let i = 0; i < 40; i++) { an.getFloatTimeDomainData(b); for (const x of b) top = Math.max(top, Math.abs(x)); await new Promise(r => setTimeout(r, 50)); } return top; });
    check(await S(() => { const p = window.sofiaby.soundtrack.piece; return p?.carol && p.lead === 'piano'; }) && loud > .01 && loud < 1, `at Christmas a carol plays at home, on the piano (${loud.toFixed(3)})`);
    const T = await S(() => { const s = window.sofiaby, { ctx } = s.audioOut(), B = s.createBand(ctx, ctx.createGain()), r = { places: [], carols: 0, summer: 0, notes: 1e9 }; for (const [id, t] of Object.entries(s.THEMES)) { const a = B.pieces(t, true), b = B.pieces(t, false); r.places.push(id); if (a.some(p => p.carol)) r.carols++; if (b.some(p => p.carol)) r.summer++; r.notes = Math.min(r.notes, b[0].bars.reduce((n, x) => n + x.notes.length, 0)); } return r; });
    check(T.places.length === 12 && T.notes > 20 && T.carols === 9 && !T.summer, `every place has a tune of its own, and ${T.carols} of them a carol at Christmas, none in the summer`);
    // Every effect: a recording, or a sound made in the game; none may fail.
    const fx = await S(async () => { const s = window.sofiaby.sfx, made = ['tap', 'slip', 'lost', 'germ', 'pump'], quiet = []; for (const k of Object.keys(s)) { window.__rec = 0; s[k](k === 'piano' ? 440 : k === 'animal' ? 'ku' : k === 'horn' ? 'car' : k === 'step' ? 'snow' : 1); if (!window.__rec && !made.includes(k)) quiet.push(k); await new Promise(r => setTimeout(r, 15)); } for (const a of ['katt', 'hund', 'gris', 'and', 'kylling', 'hone', 'sau', 'ku', 'hest']) { window.__rec = 0; s.animal(a); if (!window.__rec) quiet.push(a); } return { quiet, n: Object.keys(s).length }; });
    check(!fx.quiet.length, `the effects are recordings (${fx.n} of them)` + (fx.quiet.length ? ': not ' + fx.quiet.join(', ') : ''));
    // Every ride has a horn, and a sound of its own on the road that stops when it does.
    const R = await S(async () => { const s = window.sofiaby, v = s.vehicle, mute = [], still = [], loops = {}; s.engine.setDrawing(false); const real = s.ambience.step; s.ambience.step = () => { };
      for (const id of ['car', 'taxi', 'cat', 'dog', 'duck', 'pig', 'rocket', 'unicorn', 'firetruck', 'balloon', 'trex', 'spider', 'tractor', 'pram', 'sleigh', 'andebil', 'badeand']) { v.setModel(id); window.__rec = 0; s.honk(); if (!window.__rec) mute.push(id);
        window.__rec = 0; for (let i = 0; i < 60; i++) real(.05, { here: 'veien', ride: id, driving: true, v: 15, air: 0, winter: true }); loops[id] = s.ambience.motor; if (!window.__rec) still.push(id); real(.05, { here: 'veien', ride: id, driving: false, v: 0 }); if (s.ambience.motor) still.push(id + ' (goes on)'); await new Promise(r => setTimeout(r, 20)); }
      s.SAVE.settings.sfx = false; window.__rec = 0; s.honk(); s.sfx.door(); real(.05, { here: 'veien', ride: 'car', driving: true, v: 15 }); const off = !window.__rec && !s.ambience.motor; s.SAVE.settings.sfx = true; s.ambience.step = real; return { mute, still, loops, off }; });
    check(!R.mute.length, 'every ride has a horn' + (R.mute.length ? ': not ' + R.mute.join(', ') : '')); check(!R.still.length && R.loops.tractor === 'tractor' && R.loops.unicorn === 'gallop' && R.loops.car === 'ev', 'and a sound of its own on the road' + (R.still.length ? ': not ' + R.still.join(', ') : ''));
    check(R.off, 'with the sound effects switched off it is quiet');
    // Another app, or the home button: silence at once, and the sound is back when she is.
    const seen = await S(async () => { const { ctx } = window.sofiaby.audioOut(), wait = () => new Promise(r => setTimeout(r, 700)), show = h => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }; show(true); await wait(); const a = ctx.state; show(false); await wait(); delete document.hidden; return [a, ctx.state]; });
    check(seen[0] === 'suspended' && seen[1] === 'running', `the sound stops when the game is out of sight, and comes back (${seen.join(', ')})`);
  } },
  // Brushing teeth: with a real finger, and children who brush in other ways. However she does it, she gets there, and sooner if she finds the teeth.
  teeth: { async run({ page, S, shot, check }) {
    await S(() => { const s = window.sofiaby; s.SAVE.t = .1; s.enterPlace(s.HOUSE); s.engine.setDrawing(false); s.engine.sofia.pos.set(s.engine.info.sinkPos.x, 0, s.engine.info.sinkPos.z + .7); s.GAME.brush(); });
    await page.waitForSelector('#teethWrap:not(.hidden)', { timeout: 20000 });
    const at = (u, v) => S(([u, v]) => { const l = window.sofiaby.toothGame.layout(); return [l.cx + u * l.a, l.cy + v * l.b]; }, [u, v]), step = (s, ms) => page.waitForFunction(s => window.sofiaby.toothGame.step === s, s, { timeout: ms }).then(() => true, () => false);
    const tube = await S(() => { const t = window.sofiaby.toothGame.layout().tube; return [t.x, t.y]; }); await page.mouse.click(...tube); check(await step('brush', 15000), 'a tap on the tube puts toothpaste on the brush');
    // She only ever scrubs one tooth on the left: the foam cleans the others for her, and the handle does not cover the mouth.
    const [x, y] = await at(-.52, -.42); await page.mouse.move(x, y); await page.mouse.down(); let i = 0, side = 1; const t0 = Date.now();
    while (Date.now() - t0 < 70000 && await S(() => window.sofiaby.toothGame.step === 'brush')) { await page.mouse.move(x + 22 * Math.sin(i++), y + 4 * Math.cos(i * .7)); await page.waitForTimeout(25); if (i === 60) side = await S(() => window.sofiaby.toothGame.brush.side); if (i === 200) await shot('09-teeth'); }
    await page.mouse.up(); check(await S(() => window.sofiaby.toothGame.step === 'rinse'), `scrubbing only one tooth, she still gets them all clean (${((Date.now() - t0) / 1000).toFixed(0)} s)`); check(side < -.8, 'on the left side the handle points to the left, out of the way');
    await page.waitForTimeout(900); await page.mouse.click(...await S(() => { const c = window.sofiaby.toothGame.layout().cup; return [c.x, c.y - c.h * .5]; }));
    check(await page.waitForFunction(() => window.sofiaby.SAVE.brushedMorning && document.getElementById('teethWrap').classList.contains('hidden'), null, { timeout: 20000 }).then(() => true, () => false) && await S(() => window.sofiaby.SAVE.streak === 1), 'then she rinses, smiles, and it counts');
    // Other ways to brush, stepped by hand (60 steps a second): seconds until all are clean.
    const r = await S(() => {
      const g = window.sofiaby.toothGame, out = {}; document.getElementById('teethWrap').classList.remove('hidden');
      const ways = { well: t => [-.85 + 1.7 * (t % 5 / 5) + .06 * Math.sin(t * 14), Math.floor(t / 5) % 2 ? .62 : -.5], top: t => [Math.sin(t * 3) * .85, -.45], tongue: t => [Math.sin(t * 3) * .3, .1], still: t => [((Math.floor(t / 3) * .37) % 1) * 1.7 - .85, Math.floor(t / 3) % 2 ? .55 : -.45] };
      for (const [k, way] of Object.entries(ways)) { g.start({ loop: false, seed: 7 }); const l = g.layout(); g.press(l.tube.x, l.tube.y); while (g.step === 'paste') g.update(1 / 60); g.release(); let t = 0, most = 0, last = 0; const p0 = way(0); g.press(l.cx + p0[0] * l.a, l.cy + p0[1] * l.b);
        while (g.step === 'brush' && t < 120) { t += 1 / 60; const p = way(t); g.move(l.cx + p[0] * l.a, l.cy + p[1] * l.b); g.update(1 / 60); const rest = g.total() - g.cleanCount(); if (rest <= 3 && rest > 0) { most = Math.max(most, rest); if (g.hints.length !== rest) last++; } } out[k] = { t: Math.round(t), most, last }; }
      g.stop(); document.getElementById('teethWrap').classList.add('hidden'); return out; });
    check(r.well.t < 14 && r.top.t < 35 && r.tongue.t < 35 && r.still.t < 35, `brushing well is quickest, and nobody is stuck (well ${r.well.t} s, only the top ${r.top.t} s, on the tongue ${r.tongue.t} s, holding still ${r.still.t} s)`);
    check(Object.values(r).every(q => !q.last), 'the last three teeth are pointed out');
  } },
  // The boombox, teeth and the night
  bed: { async run({ page, S, shot, check, errors, begin }) {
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
    await page.click('#actions button'); await page.waitForFunction(() => window.sofiaby.SAVE.day === 2 && window.sofiaby.engine.input, null, { timeout: 20000 }).catch(() => { }); await page.waitForTimeout(400);
    check(await S(() => window.sofiaby.SAVE.day === 2 && window.sofiaby.SAVE.streak === 0 && window.sofiaby.SAVE.germ), 'sleeping without brushing: new day, streak 0, germ');
    check(await S(() => !window.sofiaby.GROOVE.on && !window.sofiaby.SAVE.boombox), 'the boombox stopped when she went to bed');
    await shot('06-streak-lost');
    if (await page.isVisible('#bannerOk')) await page.click('#bannerOk');
  } },
  // The drive to KIWI
  // Every ride: all its parts hold together (nothing floats beside it), and what can be behind the car.
  vehicles: { async run({ page, S, shot, check, errors, begin }) {
    await S(() => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === 'kiwi'), 'arrive'); s.vehicle.setHover(false); s.engine.setDrawing(false); });
    const ids = await S(() => ['car', 'taxi', 'cat', 'dog', 'duck', 'pig', 'rocket', 'unicorn', 'firetruck', 'balloon', 'trex', 'spider', 'tractor', 'pram', 'sleigh', 'andebil', 'badeand']), loose = [], bad = [];
    for (const id of ids) {
      // The triangles are split into the pieces that share corners. Two pieces hang together when they come within 3 to 6 cm of each other; then there may
      // be only one lump. (The sleigh's second reindeer counts as its own: it walks by itself between the shafts.)
      const r = await S(id => {
        const { vehicle: v, engine } = window.sofiaby, T = engine.T, GAP = .03; v.setModel(id); v.setSkin(null); v.setRider(false); v.place(0, 0, 0); for (let i = 0; i < 3; i++) v.update(.016, 1 + i * .016);
        const root = v.car.children[0].children[0], inv = (root.updateMatrixWorld(true), root.matrixWorld.clone().invert()), pieces = [], m = new T.Matrix4(), p = new T.Vector3(); let nan = false;
        const top = n => { const u = Array.from({ length: n }, (_, i) => i), f = i => { while (u[i] !== i) i = u[i] = u[u[i]]; return i; }; return { f, join: (a, b) => { a = f(a); b = f(b); if (a !== b) u[a] = b; } }; };
        (function walk(o) {
          if (!o.visible) return;
          if (o.isMesh && o.geometry.attributes.position && o.material.blending !== T.AdditiveBlending) {
            // (One drawn many times, like the ducklings of the duckling car, counts once for each that is there.)
            for (let k = 0, one = new T.Matrix4(); k < (o.isInstancedMesh ? o.count : 1); k++) {
            const P = o.geometry.attributes.position, I = o.geometry.index, ids = new Map(), pts = [], at = []; m.multiplyMatrices(inv, o.matrixWorld);
            if (o.isInstancedMesh) { o.getMatrixAt(k, one); if (!one.determinant()) continue; m.multiply(one); }
            for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m); if (!(p.x + p.y + p.z < 1e9)) nan = true; const k = [p.x, p.y, p.z].map(q => Math.round(q * 2000)).join(); if (!ids.has(k)) { ids.set(k, pts.length); pts.push(p.toArray()); } at.push(ids.get(k)); }
            const u = top(pts.length), n = I ? I.count : P.count, tri = []; for (let t = 0; t < n; t += 3) { const q = [0, 1, 2].map(j => at[I ? I.getX(t + j) : t + j]); tri.push(q); u.join(q[0], q[1]); u.join(q[1], q[2]); }
            const by = new Map(); for (const q of tri) { if (q[0] === q[1] && q[1] === q[2]) continue; const k = u.f(q[0]); if (!by.has(k)) by.set(k, []); by.get(k).push(q.map(i => pts[i])); } pieces.push(...by.values());
            }
          }
          o.children.forEach(walk);
        })(root);
        const key = (x, y, z) => (x + 400) * 640000 + (y + 400) * 800 + z + 400, grid = new Map(), u = top(pieces.length), cells = pieces.map((tris, i) => {
          const seen = new Set(); for (const [A, B, C] of tris) { const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), n = Math.min(120, Math.max(1, Math.ceil(Math.max(d(A, B), d(B, C), d(A, C)) / GAP / .8))); for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) seen.add(key(...[0, 1, 2].map(j => Math.floor((A[j] * (n - a - b) + B[j] * a + C[j] * b) / n / GAP)))); }
          for (const k of seen) { if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); } return seen;
        });
        cells.forEach((seen, i) => { for (const k of seen) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const j of grid.get(k + a * 640000 + b * 800 + c) || []) u.join(i, j); });
        return { lumps: new Set(pieces.map((_, i) => u.f(i))).size, n: pieces.length, nan };
      }, id);
      if (r.lumps > 1) loose.push(`${id} (${r.lumps})`); if (r.nan || r.n < 5) bad.push(id);
    }
    check(loose.length === 0, 'no ride has a part floating loose' + (loose.length ? ': ' + loose.join(', ') : '')); check(bad.length === 0, 'every ride is whole, with no broken shapes' + (bad.length ? ': ' + bad.join(', ') : ''));
    // The KIWI paint: every ride has the shop's logo on both sides, with nothing in front of it, and none of it is left with another paint. (Rays from
    // eight metres to the side towards points all over each logo, with Sofia riding: how many of them get there.)
    const kiwi = await S(ids => {
      const { vehicle: v, engine } = window.sofiaby, T = engine.T, ray = new T.Raycaster(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), eye = new T.Vector3(), out = []; v.setRider(true); v.setBehind('none');
      const seen = () => { const list = []; v.car.traverseVisible(o => { if (o.isMesh) list.push(o); }); return list; }, logo = o => o.material.name === 'KIWI';
      for (const id of ids) {
        v.setModel(id); v.setSkin(null); v.place(0, 0, 0); for (let i = 0; i < 3; i++) v.update(.016, 1 + i * .016); const plain = seen().filter(logo).length; v.setSkin('kiwi'); v.update(.016, 2); v.car.updateMatrixWorld(true);
        const all = seen(), solid = all.filter(o => !o.material.transparent || logo(o)), free = [-1, 1].map(s => {
          let best = 0; eye.set(s * 8, 1.8, 0);
          for (const o of all.filter(logo)) {
            const P = o.geometry.attributes.position, I = o.geometry.index, tris = I.count / 3, step = Math.max(1, Math.floor(tris / 60)), k = tris < 9 ? 6 : 1; let n = 0, ok = 0;
            for (let t = 0; t < tris; t += step) {
              for (const [q, j] of [[a, 0], [b, 1], [c, 2]]) q.fromBufferAttribute(P, I.getX(t * 3 + j)).applyMatrix4(o.matrixWorld);
              const side = b.clone().sub(a), up = c.clone().sub(a); if (side.clone().cross(up).dot(a.clone().sub(eye)) > 0) continue; // it faces the other way
              for (let x = 0; x < k; x++) for (let y = 0; y < k - x; y++) { n++; ray.set(eye, a.clone().addScaledVector(side, (x + 1 / 3) / k).addScaledVector(up, (y + 1 / 3) / k).sub(eye).normalize()); if (ray.intersectObjects(solid, false)[0]?.object === o) ok++; }
            }
            if (n > 5) best = Math.max(best, ok / n);
          }
          return best;
        });
        out.push({ id, plain, free: Math.min(...free) });
      }
      v.setSkin(null); v.setRider(false); v.setModel('car'); return out;
    }, ids);
    const hidden = kiwi.filter(r => r.free < .9); check(!hidden.length, 'the KIWI paint shows its logo on both sides of every ride, with nothing in front of it' + (hidden.length ? ': ' + hidden.map(r => `${r.id} ${Math.round(r.free * 100)} %`).join(', ') : ` (${Math.round(Math.min(...kiwi.map(r => r.free)) * 100)} % or more is seen)`)); check(kiwi.every(r => !r.plain), 'and no other paint has it');
    await S(() => window.sofiaby.engine.setDrawing(true));
    // The hard ones are a little jelly: they lean out and slant in a turn, grow in a jump, go flat as they land, and come to rest; the wheels stay on the road.
    const soft = await S(() => {
      const s = window.sofiaby, V = s.vehicle, T = s.engine.T, out = [], pos = new T.Vector3(), face = new T.Vector3(), w = new T.Vector3(), dt = 1 / 60; let t = 0;
      for (const id of ['car', 'taxi', 'firetruck', 'tractor', 'pram', 'rocket', 'sleigh', 'andebil', 'badeand']) {
        V.setModel(id); V.place(0, 0, 0); let h = 0, x = 0, z = 0, side = 0, long = 0, flat = 0, off = 0; const r = V.rides[id], wheels = id === 'car' || id === 'taxi' ? V.wheelsOf() : r?.hinges || r?.wheels?.map(q => q.g) || [];
        const go = (v, turn) => { h += turn * dt; x -= Math.sin(h) * v * dt; z -= Math.cos(h) * v * dt; V.update(dt, t += dt, pos.set(x, 0, z), face.set(-Math.sin(h), 0, -Math.cos(h)), v); };
        for (let i = 0; i < 20; i++) go(9, 0); V.car.updateMatrixWorld(true); const rest = wheels.map(q => q.getWorldPosition(w).y);
        for (let i = 0; i < 90; i++) { go(9, 1.4); side = Math.max(side, Math.abs(V.jelly.side)); if (i > 40) { V.car.updateMatrixWorld(true); wheels.forEach((q, k) => { off = Math.max(off, Math.abs(q.getWorldPosition(w).y - rest[k])); }); } }
        V.leap(8); for (let i = 0; i < 110; i++) { go(9, 0); long = Math.max(long, V.jelly.tall); flat = Math.min(flat, V.jelly.tall); }
        for (let i = 0; i < 240; i++) go(0, 0); out.push({ id, side, long, flat, off, still: Math.max(Math.abs(V.jelly.side), Math.abs(V.jelly.along), Math.abs(V.jelly.tall)) });
      }
      V.setModel('car'); s.enterPlace(s.HOME); return out;
    });
    check(soft.every(r => r.side > .05 && r.side < .2 && r.long > .05 && r.flat < -.05), 'the hard rides slant in a turn, stretch in a jump and go flat as they land (' + soft.map(r => `${r.id} ${r.side.toFixed(2)}`).join(', ') + ')');
    check(soft.every(r => r.still < .003), 'and they wobble to rest'); check(soft.every(r => r.off < .03), `their wheels stay on the road in the turn (at most ${(Math.max(...soft.map(r => r.off)) * 100).toFixed(1)} cm off)`);
    await S(() => { const s = window.sofiaby; s.vehicle.setModel('car'); s.vehicle.place(0, 9, 1.57); s.vehicle.setBehind('bubbles'); });
    const has = name => S(name => { const m = window.sofiaby.engine.scene.getObjectByName(name); return m.visible ? m.geometry.instanceCount : 0; }, name);
    for (let i = 0; i < 40 && await has('Såpebobler') <= 3; i++) await page.waitForTimeout(250); await shot('12-bubbles');
    check(await has('Såpebobler') > 3, 'soap bubbles come out behind the car');
    await S(() => window.sofiaby.vehicle.setBehind('universe')); await page.waitForTimeout(2500); await shot('12-universe');
    check(await has('Planeter') >= 3 && await has('Såpebobler') === 0, 'the universe: planets round the car, and the bubbles are gone');
    await S(() => window.sofiaby.vehicle.setVisible(false)); check(await has('Planeter') === 0, 'nothing is left in the air when the car is put away');
    check(await S(() => !document.getElementById('party')), 'the round friend icons are gone from the screen');
  } },
  // KVAKK at the lake: as the duck, with a little duck along, the flock comes, follows her home and is a car; that car brings up the rubber duck.
  flock: { async run({ page, S, shot, check }) {
    const go = o => S(o => { const s = window.sofiaby; Object.assign(s.SAVE, o); for (const id of ['duck', 'horn']) s.SAVE.unlocked[id] = true; s.SAVE.friends.kylling.met = true; s.enterPlace(s.places.find(p => p.id === 'lianvannet')); }, o), button = () => page.locator('#actions .quack').count();
    const ok = async text => { await page.waitForSelector('#bannerOk', { state: 'visible', timeout: 45000 }); const t = await S(() => document.getElementById('banner').textContent); await page.click('#bannerOk'); await page.waitForTimeout(300); return t.includes(text); }, ride = () => S(() => { const s = window.sofiaby; return [s.vehicle.model, s.SAVE.ride].join(); });
    await go({ t: .3, ride: 'car', party: ['kylling'] }); await page.waitForTimeout(500); const asCar = await button();
    await go({ ride: 'duck', party: [] }); await page.waitForTimeout(500); const alone = await button();
    await go({ ride: 'duck', party: ['kylling'] }); await page.waitForTimeout(500); check(!asCar && !alone && await button() === 1, 'KVAKK is there only when she comes as the duck with a little duck along');
    await S(() => { window.sofiaby.engine.sofia.pos.set(3, 0, 8); }); await page.waitForTimeout(400); check(await button() === 1, 'and wherever she stands at the lake');
    await page.click('#actions .quack'); await page.waitForFunction(() => window.sofiaby.flock.mode === 'swarm', null, { timeout: 20000 }); let most = 0;
    for (let i = 0; i < 24 && await S(() => window.sofiaby.flock.mode === 'swarm'); i++) { most = Math.max(most, await S(() => window.sofiaby.flock.birds.filter(b => b.y > -1).length)); if (i === 8) await shot('16-flock'); await page.waitForTimeout(300); }
    await page.waitForFunction(() => window.sofiaby.flock.mode === 'follow' && window.sofiaby.engine.input, null, { timeout: 30000 }).catch(() => { });
    check(most >= 40 && await S(() => window.sofiaby.SAVE.flock && window.sofiaby.engine.input), `a whole flock comes flying in from every side (${most}), and she can walk again`);
    await S(() => window.sofiaby.engine.walkTo(-2, 5)); await page.waitForFunction(() => !window.sofiaby.engine.walking, null, { timeout: 15000 }).catch(() => { }); await page.waitForTimeout(3500);
    const far = await S(() => { const s = window.sofiaby, p = s.engine.sofia.pos; return Math.max(...s.flock.birds.slice(0, s.flock.count).map(b => Math.hypot(b.x - p.x, b.z - p.z))); }); check(far < 9, `the ducklings follow her (the last one ${far.toFixed(1)} m behind)`);
    // The drive home, with the flock flying along; at home they turn into the car.
    await S(() => { const s = window.sofiaby; s.engine.things.find(t => t.id === 'car').action(); }); await page.waitForSelector('#panelBody .card', { timeout: 8000 });
    check(await S(() => { const c = [...document.querySelectorAll('#panelBody .calls')]; return c.length === 1 && c[0].textContent.includes('HJEM'); }), 'the map shows that the ducklings want to go home'); await S(() => document.querySelector('#panelBody .calls').click()); await page.waitForTimeout(6000);
    const along = await S(() => { const s = window.sofiaby, c = s.vehicle.position, m = s.flock.birds.slice(0, s.flock.count); return s.engine.info.curve ? [Math.max(...m.map(b => Math.hypot(b.x - c.x, b.z - c.z))), Math.min(...m.map(b => b.y))] : null; }); await shot('16-flock-drive');
    check(!!along && along[0] < 16 && along[1] > .2, 'on the road they fly along with the car'); check(await ok('ANDEBIL') && await ride() === 'andebil,andebil', 'at home the flock turns into the duckling car, and it is hers'); await shot('16-andebil');
    check(await S(() => { const s = window.sofiaby; return !s.SAVE.flock && s.flock.mode === 'off' && s.engine.input && s.engine.things.find(t => t.id === 'car').sign === 'ANDEBIL'; }), 'the flock is the car now, and she can walk again');
  } },
  // The duckling car at the lake brings up the rubber duck; and the flock once more, when she has both.
  badeand: { async run({ page, S, shot, check }) {
    const ok = async text => { await page.waitForSelector('#bannerOk', { state: 'visible', timeout: 45000 }); const t = await S(() => document.getElementById('banner').textContent); await page.click('#bannerOk'); await page.waitForTimeout(300); return t.includes(text); }, ride = () => S(() => { const s = window.sofiaby; return [s.vehicle.model, s.SAVE.ride].join(); });
    await S(() => { const s = window.sofiaby; Object.assign(s.SAVE, { t: .3, ride: 'andebil', colour: '#ffd63f', party: [] }); for (const id of ['duck', 'horn', 'andebil']) s.SAVE.unlocked[id] = true; });
    await S(() => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === 'lianvannet'), 'arrive'); }); check(await ok('BADEAND') && await ride() === 'badeand,badeand', 'the duckling car at the lake brings up the rubber duck, and it is hers'); await shot('16-badeand');
    check(await S(() => { const s = window.sofiaby, n = s.engine.scene.children.filter(o => o.name === 'badeand').length; return n === 0 && s.vehicle.car.visible && s.engine.input && s.flock.mode === 'swim'; }), 'the ducklings stay and swim, and everything is tidied up');
    // Once more, now that she has both: they come, and at home they fly back to the lake.
    await S(() => { const s = window.sofiaby; Object.assign(s.SAVE, { ride: 'duck', party: ['anda'], flock: true, stars: 0 }); s.enterPlace(s.HOME); }); await page.waitForFunction(() => !window.sofiaby.SAVE.flock && window.sofiaby.flock.mode === 'off' && window.sofiaby.engine.input, null, { timeout: 30000 }).catch(() => { });
    check(await S(() => { const s = window.sofiaby; return s.flock.mode === 'off' && s.SAVE.stars === 3 && s.vehicle.model === 'duck'; }), 'with the car already hers, the flock goes home to the lake and leaves three stars');
  } },
  // The big duck of Lianvannet: it answers a tap at once, also one just beside it, and takes off on the fifth.
  duck: { async run({ page, S, shot, check }) {
    await S(() => {
      const s = window.sofiaby; s.SAVE.party = []; s.engine.party.set([]); s.enterPlace(s.places.find(p => p.id === 'lianvannet')); s.engine.sofia.pos.set(1, 0, 1);
      window.__heard = []; for (const k of ['animal', 'kvakk', 'splash']) { const f = s.sfx[k]; s.sfx[k] = (...a) => { window.__heard.push(k === 'animal' ? a[0] : k); return f(...a); }; }
    });
    await page.waitForTimeout(1200);
    const spot = () => S(() => { const e = window.sofiaby.engine, V = e.T.Vector3, v = e.scene.getObjectByName('Kjempeand').getWorldPosition(new V()); v.y += 1.15; v.project(e.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }); // the gap between its back and its head
    const heard = () => S(() => window.__heard.splice(0)), first = [];
    for (let i = 0; i < 4; i++) { await page.mouse.click(...await spot()); await page.waitForTimeout(120); first.push(await heard()); await page.waitForTimeout(350); }
    check(first.every(h => h.includes('and')), 'the big duck quacks at once, four taps in a row'); check(await S(() => { const p = window.sofiaby.engine.sofia.pos; return Math.hypot(p.x - 1, p.z - 1) < .3; }), 'and Sofia need not walk round the lake for it');
    await page.mouse.click(...await spot()); let top = 0; for (let i = 0; i < 24; i++) { await page.waitForTimeout(150); top = Math.max(top, await S(() => window.sofiaby.engine.scene.getObjectByName('Kjempeand').children[0].position.y)); if (i === 5) await shot('15-duck'); }
    check(top > 3, `the fifth tap sends it up in the air (${top.toFixed(1)})`); await page.waitForFunction(() => window.__heard.includes('kylling') && window.__heard.includes('and'), null, { timeout: 15000 }).catch(() => { });
    const last = await heard(); check(last.includes('kvakk') && last.includes('kylling') && last.includes('and'), 'with a great KVAKK, and anda and the chick quack back');
  } },
  // The light in the rooms: contact shadows under the furniture and not on the open floor, no shadows from walls and lamps, the lamp in the evening.
  indoors: { async run({ S, shot, check }) {
    const rooms = await S(async () => {
      const s = window.sofiaby, I = s.engine.indoors, out = []; s.SAVE.t = .35;
      for (const r of new Set(s.rooms)) {
        s.enterPlace(r); await new Promise(f => setTimeout(f, 120)); let dark = 0, open = 1, tall = 0;
        for (let x = -6; x <= 6; x += 1) for (let z = -3.6; z <= 3.6; z += .9) { const k = I.shadowAt(x, z); dark = Math.max(dark, k); open = Math.min(open, k); }
        s.engine.scene.getObjectByName(r.id).traverse(o => { if (o.isMesh && o.castShadow && !o.userData.weld) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld), picture = b.max.z - b.min.z < .1 && b.max.y - b.min.y < 1; if (b.max.y > 3.4 && !picture) tall++; } });
        out.push({ id: r.id, dark, open, tall, on: I.group.visible, spots: I.spotted });
      }
      return out;
    });
    check(rooms.length > 9 && rooms.every(r => r.on && r.dark > .3 && r.open < .06), `every room has shadows under its furniture and an open floor between (${rooms.map(r => r.dark.toFixed(2)).join(' ')})`);
    check(rooms.every(r => r.tall === 0), 'walls and ceiling lamps throw no shadow into the room'); check(rooms.every(r => r.spots > 0), 'whoever is in the room stands on the floor too');
    const light = t => S(async t => { const s = window.sofiaby; s.SAVE.t = t; s.enterPlace(s.HOUSE); await new Promise(f => setTimeout(f, 400)); return { on: s.engine.indoors.lampOn(s.engine.look.last), sun: s.engine.look.sun.position.toArray().map(v => +v.toFixed(2)).join() }; }, t);
    const noon = await light(.4); await shot('14-room-day'); const late = await light(.95); await shot('14-room-evening');
    check(noon.on === 0 && late.on === 1 && noon.sun === late.sun, 'the lamp is lit in the evening, and the light in the room keeps its side');
    check(await S(async () => { const s = window.sofiaby; s.enterPlace(s.HOME); await new Promise(f => setTimeout(f, 200)); return !s.engine.indoors.group.visible; }), 'outside the light of the rooms is off');
  } },
  // The drive: she steers, jumps and flies
  drive: { async run({ page, S, shot, check, errors, begin }) {
    // Drive to KIWI: the first visit unlocks the KIWI paint. It is also her third flight with SUPER, which gives the universe.
    await S(() => { const s = window.sofiaby; s.goTo(s.HOME); }); await page.waitForTimeout(800);
    if (await page.isVisible('#bannerOk')) await page.click('#bannerOk');
    await S(() => { window.sofiaby.SAVE.flights = 2; window.sofiaby.engine.things.find(t => t.id === 'car').action(); }); await page.waitForTimeout(600);
    await page.click('#panelBody .card:nth-child(2)');
    await page.waitForFunction(() => { const h = document.getElementById('drivehud'); return h && !h.classList.contains('hidden'); }, null, { timeout: 20000 });
    const across = () => S(() => { const s = window.sofiaby, c = s.vehicle.position; return s.engine.screen(c.x, 1, c.z).x / innerWidth; }), press = sel => S(q => document.querySelector(q).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })), sel);
    check(await page.waitForFunction(() => window.sofiaby.ambience.motor === 'ev' && window.sofiaby.soundtrack.theme === 'veien', null, { timeout: 15000 }).then(() => true, () => false), 'the car hums as it drives, to the road\'s own tune');
    await page.mouse.move(1080, 300); await page.mouse.down(); await page.waitForTimeout(1100); const right = await across(); await shot('06-drive'); await S(() => window.sofiaby.engine.setDrawing(false)); await page.mouse.move(100, 300); await page.waitForTimeout(1400); const left = await across(); await page.mouse.up();
    check(right - left > .04, `the car goes where her finger is (right ${right.toFixed(2)}, left ${left.toFixed(2)})`);
    // The treats she runs into fill the ring round SUPER. Then SUPER lifts the car off the road.
    // (The page itself watches the ring and taps SUPER as soon as it is full, as her finger would: from out here a tap may come seconds late.)
    await S(() => { const s = window.sofiaby, q = document.querySelector('#drivehud .super'), W = window.__drive = { flew: 0, hopped: 0, full: false }; const id = setInterval(() => { const v = s.vehicle; if (s.SAVE.visits.kiwi) return clearInterval(id); if (v.powered) W.flew = Math.max(W.flew, v.air); else W.hopped = Math.max(W.hopped, v.air); if (q.classList.contains('full')) { W.full = true; if (!v.powered && W.hopped > .3) q.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 9 })); } }, 50); });
    const t0 = Date.now();
    while (Date.now() - t0 < 45000 && !await S(() => window.sofiaby.SAVE.visits.kiwi === 1)) {
      const now = await S(() => ({ hud: !document.getElementById('drivehud').classList.contains('hidden'), air: window.sofiaby.vehicle.air, power: window.sofiaby.vehicle.powered }));
      if (now.hud && !now.power) await press('#drivehud .jump'); const x = Math.floor((Date.now() - t0) / 900) % 2 ? 380 : 800; await page.mouse.move(x, 300); await page.mouse.down(); await page.mouse.move(x + 2, 300); await page.waitForTimeout(90);
      if (now.power && now.air > 2) { await S(() => window.sofiaby.engine.setDrawing(true)); await shot('06-super'); await S(() => window.sofiaby.engine.setDrawing(false)); } await page.mouse.up();
    }
    const { flew, hopped, full } = await S(() => { window.sofiaby.engine.setDrawing(true); return window.__drive; });
    check(hopped > .3, 'HOPP lifts the car a little'); check(full, 'the treats fill the ring round SUPER'); check(flew > 2, `SUPER makes the car fly (${flew.toFixed(1)} m up)`);
    await page.waitForTimeout(1500);
    await page.waitForFunction(() => !!window.sofiaby.SAVE.unlocked.kiwi, null, { timeout: 8000 }).catch(() => { });
    check(await S(() => window.sofiaby.SAVE.visits.kiwi === 1 && !!window.sofiaby.SAVE.unlocked.kiwi), 'drove to KIWI and got the KIWI paint');
    check(await S(() => { const p = window.sofiaby.engine.sofia.pos; return Math.hypot(p.x + 9.5, p.z - 5.6) < 1.2; }), 'after the drive she stands by the car, where she got out');
    check(await S(() => getComputedStyle(document.getElementById('xfade')).display === 'none'), 'the cross-fade from the drive to the place is over');
    check(await S(() => Object.values(window.sofiaby.SAVE.bag).some(n => n > 0)), 'some of the treats are in the bag');
    // The first-visit card must be on top and tappable, not hidden behind the black fade.
    await page.waitForSelector('#bannerOk', { state: 'visible', timeout: 5000 }).catch(() => { });
    check(await S(() => !document.getElementById('fade').classList.contains('on')), 'the screen is not left black after arriving');
    let tapped = true; await page.click('#bannerOk', { timeout: 12000 }).catch(() => { tapped = false; });
    check(tapped, 'the KIWI card can be tapped away');
    await page.waitForFunction(() => window.sofiaby.SAVE.unlocked.universe, null, { timeout: 5000 }).catch(() => { }); await page.waitForTimeout(700); if (await page.isVisible('#bannerOk')) await page.click('#bannerOk'); await page.waitForTimeout(600);
    check(await S(() => { const s = window.sofiaby; return s.SAVE.unlocked.universe && s.SAVE.behind === 'universe' && s.engine.input && s.engine.scene.getObjectByName('Planeter').visible; }), 'the third flight gives the universe behind the car');
    await shot('07-kiwi');
  } },
};

async function runPart(name, base) {
  const lines = [], fails = [], errors = [], t0 = Date.now();
  const check = (ok, what) => { lines.push((ok ? '  ok  ' : '  FAIL') + ' ' + what); if (!ok) fails.push(what); };
  const browser = await chromium.launch({ args: PARTS[name].args || [] }), page = await browser.newPage({ viewport: { width: 1180, height: 820 }, ...PARTS[name].page });
  page.setDefaultTimeout(15000); page.on('pageerror', e => errors.push(e.message));
  // What the voice is asked to say (the reading help), kept for the checks.
  await page.addInitScript(() => { window.__said = []; const sp = window.speechSynthesis; if (sp) { const o = sp.speak.bind(sp); sp.speak = u => { window.__said.push(u.text); try { o(u); } catch (e) { } }; } });
  const S = (fn, arg) => page.evaluate(fn, arg), shot = n => page.screenshot({ path: path.join(SHOTS, n + '.png') });
  const begin = async () => { await page.click('#startBtn'); await page.waitForTimeout(1200); };
  if (PARTS[name].html) await page.route(base, async r => { const a = await r.fetch(); await r.fulfill({ response: a, body: PARTS[name].html(await a.text()) }); });
  try {
    await page.goto(base + (PARTS[name].query || '')); await page.waitForFunction(() => window.sofiaby, null, { timeout: 30000 }).catch(() => { }); await page.waitForTimeout(300);
    if (PARTS[name].begin !== false) await begin();
    await PARTS[name].run({ page, S, shot, check, errors, begin });
  } catch (e) { check(false, 'test error: ' + e.message); await shot('fail-' + name).catch(() => { }); }
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(`${name} (${((Date.now() - t0) / 1000).toFixed(0)} s)\n${lines.join('\n')}`);
  return fails.map(f => `${name}: ${f}`);
}
server.listen(0, async () => {
  const want = process.argv.slice(2), unknown = want.filter(n => !PARTS[n]);
  if (unknown.length) { console.log(`no such part: ${unknown.join(', ')} (there are ${Object.keys(PARTS).join(', ')})`); process.exit(1); }
  const queue = want.length ? want : Object.keys(PARTS), fails = [], base = `http://localhost:${server.address().port}/`;
  // Without a graphics card every browser draws on the processor: no more at a time than there are cores to share.
  const lanes = Math.max(1, Math.min(queue.length, 4, os.cpus().length - 1));
  await Promise.all(Array.from({ length: lanes }, async () => { while (queue.length) fails.push(...await runPart(queue.shift(), base)); }));
  server.close();
  console.log(fails.length ? `\n${fails.length} failed:\n  ${fails.join('\n  ')}` : '\nall passed');
  process.exit(fails.length ? 1 : 0);
});
