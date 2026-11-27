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
  const S = (fn, arg) => page.evaluate(fn, arg);
  const shot = n => page.screenshot({ path: path.join(SHOTS, n + '.png') });
  try {
    await page.goto(url); await page.waitForTimeout(600);
    await page.click('#startBtn'); await page.waitForTimeout(1200); await shot('01-home-inside');
    check(await S(() => window.sofiaby.SAVE.day === 1), 'starts on day 1');
    for (const id of ['hjem', 'kiwi', 'barnehage', 'ludvig', 'lianvannet', 'gard', 'ishall', 'rakettbasen']) {
      await S(id => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === id)); }, id); await page.waitForTimeout(700); await shot('02-' + id);
    }
    check(errors.length === 0, 'every place loads without errors');
    // Fishing: catching two wrong fish gives no star for that task.
    await S(() => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === 'lianvannet')); s.GAME.play('fiske'); }); await page.waitForTimeout(900);
    // Catch two wrong fish on purpose (the ones whose word does not go with the picture): that task must give no star.
    const pic = (await page.textContent('#mgBody .bigpic')).trim();
    const wrongIdx = await page.$$eval('#mgBody .fish', (fs, pic) => fs.map((f, i) => [i, f.textContent.replace('🐟', '').trim()]).filter(([, w]) => window.sofiaby.emojiOf(w) !== pic).map(([i]) => i), pic);
    let misses = 0;
    for (const i of wrongIdx.slice(0, 2)) { await page.$$eval('#mgBody .fish', (fs, i) => fs[i].click(), i); misses++; await page.waitForTimeout(misses < 2 ? 3600 : 4500); }
    const dot = await page.$eval('#mgDots i', d => d.className);
    check(misses === 2 && dot === 'miss', `two wrong fish give no star (dot: ${dot})`);
    await shot('03-fishing'); await page.click('#mgClose'); await page.waitForTimeout(500);
    // Writing: FERDIG does nothing until every slot is filled; a wrong word is marked, not accepted.
    await S(() => { const s = window.sofiaby; s.enterPlace(s.places.find(p => p.id === 'barnehage')); s.GAME.play('skriv'); }); await page.waitForTimeout(900);
    const slots = await page.$$eval('#mgBody .slot', x => x.length);
    check(await page.$eval('#mgBody .key.done', b => b.disabled), 'FERDIG is off until the word is written');
    const keys = await page.$$('#mgBody .key:not(.wide)');
    for (let i = 0; i < slots; i++) await keys[0].click();
    await page.click('#mgBody .key.done'); await page.waitForTimeout(400);
    const marked = await page.$$eval('#mgBody .slot.good, #mgBody .slot.bad', x => x.length);
    check(marked === slots, 'after FERDIG every letter is marked right or wrong');
    await shot('04-writing'); await page.click('#mgClose'); await page.waitForTimeout(500);
    // A real keyboard: type the word for the picture, Enter for FERDIG; every letter must come out right.
    await S(() => window.sofiaby.GAME.play('skriv') && null); await page.waitForTimeout(900);
    const wpic = (await page.textContent('#mgBody .bigpic')).trim(), word = (await S(e => window.sofiaby.wordsFor(e), wpic))[0];
    await page.keyboard.type(word.toLowerCase()); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
    check(await page.$$eval('#mgBody .slot.good', x => x.length) === word.length, `typing ${word} on the keyboard writes it`);
    await page.click('#mgClose'); await page.waitForTimeout(500);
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
