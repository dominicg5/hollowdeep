// Beast Book back button: the cover uses the same brass ‹ control as a chapter or species page and returns to the Journal home.
// A species page still goes back to its chapter, a chapter to the cover, and the cover to the Journal. Waits on the page's own DOM.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now()); await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function' && typeof Journal !== 'undefined' && typeof BeastBook !== 'undefined', null, { timeout: 240000 });
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.click('nav#tabs [data-tab=beasts]', { timeout: 180000 }); await p.waitForSelector('#jnBook [data-page=home]');
  await p.click('#jnBook [data-jn=beast]', { timeout: 180000 }); await p.waitForSelector('#bkBook [data-page=cover]');

  // A. the cover has the same brass ‹ back button as a chapter page, large enough to tap on a phone
  const A = await p.evaluate(() => { const b = document.querySelector('#bkBook [data-page=cover] .kX[data-bk=home]');
    const r = b && b.getBoundingClientRect();
    return { has: !!b, lab: b && b.getAttribute('aria-label'), txt: b && b.textContent, w: r && Math.round(r.width), h: r && Math.round(r.height), x: r && Math.round(r.x), y: r && Math.round(r.y) }; });
  ok(A.has && A.lab === 'Back' && A.txt === '‹' && A.w >= 40 && A.h >= 40, 'Beast Book cover: brass back button, aria-label Back, at least 40×40 ' + JSON.stringify(A));

  // B. the button returns to the Journal home
  await p.click('#bkBook [data-page=cover] .kX[data-bk=home]', { timeout: 180000 }); await p.waitForSelector('#jnBook [data-page=home]');
  const B = await p.evaluate(() => ({ home: !!document.querySelector('#jnBook [data-page=home]'), book: Journal.book, h2: document.querySelector('#jnBook .hd h2') && document.querySelector('#jnBook .hd h2').textContent }));
  ok(B.home && B.book === 'home' && B.h2 === 'Journal', 'cover back returns to the Journal home ' + JSON.stringify(B));

  // C. one level up: species -> chapter -> cover -> Journal
  await p.click('#jnBook [data-jn=beast]', { timeout: 180000 }); await p.waitForSelector('#bkBook [data-page=cover]');
  await p.evaluate(() => { Beasts.see('ledge_lynx'); BeastBook.open(6); });
  await p.waitForSelector('#bkBook [data-page=ch6]');
  await p.click('#bkBook .cell[data-id=ledge_lynx]'); await p.waitForSelector('#bkBook [data-page="sp:ledge_lynx"]');
  await p.click('#bkBook [data-page="sp:ledge_lynx"] .kX'); await p.waitForSelector('#bkBook [data-page=ch6]');
  const C1 = await p.evaluate(() => ({ page: BeastBook.page, h2: document.querySelector('#bkBook h2').textContent }));
  ok(C1.page === 6 && /Greystone/.test(C1.h2), 'species back returns to its chapter ' + JSON.stringify(C1));
  await p.click('#bkBook [data-page=ch6] .kX'); await p.waitForSelector('#bkBook [data-page=cover]');
  const C2 = await p.evaluate(() => ({ page: BeastBook.page, h2: document.querySelector('#bkBook h2').textContent, back: !!document.querySelector('#bkBook [data-bk=home]') }));
  ok(C2.page === 'cover' && C2.h2 === 'Tether Beasts' && C2.back, 'chapter back returns to the cover, which still has the back button ' + JSON.stringify(C2));
  await p.click('#bkBook [data-bk=home]'); await p.waitForSelector('#jnBook [data-page=home]');
  ok(await p.evaluate(() => Journal.book === 'home'), 'cover back after a chapter walk still returns to the Journal');

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  } catch (e) { ok(false, 'threw: ' + (e && e.stack || e)); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();
