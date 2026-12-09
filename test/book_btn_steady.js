// GD-188: the Alchemy Book button on the map screen jumped up and down. AlchemyBook.hud() calls its local place(), which wrote a `top`
// measured from the static #cityWrap (53 px below the viewport top), alternating with HudColumn's bottom-based slot.
// This checks the Book button's on-screen box stays fixed across several game ticks (each drives AlchemySummon's place and the HUD refresh) at 390x844.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'load' }); await p.waitForFunction(() => !!window.HD_READY, null, { timeout: 240000 }); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} });
  await p.evaluate(() => { delete S.basement; save(); setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 150000 }).catch(() => {});
  await p.evaluate(() => { const F = Explore.ledgeFront(); Explore.enter(F.x + 30, F.y + 30); for (let i = 0; i < 5; i++) Explore.tick(1 / 30); });
  await p.waitForFunction(() => { const e = document.getElementById('abBtn'); return !!(e && e.classList.contains('on') && e.getBoundingClientRect().width > 0); }, null, { timeout: 60000 });
  // sample every animation frame; each sample also runs a game tick (0.3 s, past AlchemySummon's 0.25 s place interval) and the HUD refresh that calls AlchemyBook.hud
  const samples = await p.evaluate(() => new Promise((done) => {
    const bk = document.getElementById('abBtn'), out = []; let n = 0;
    const f = () => { try { Explore.tick(0.3); } catch (e) {} try { Explore.drillHud(); } catch (e) {}
      const r = bk.getBoundingClientRect(); out.push({ top: +r.top.toFixed(1), left: +r.left.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), style: bk.getAttribute('style') });
      if (++n < 24) requestAnimationFrame(f); else done(out); };
    requestAnimationFrame(f); }));
  const key = (s) => [s.top, s.left, s.w, s.h].join(','); const distinct = [...new Set(samples.map(key))], styles = [...new Set(samples.map((s) => s.style))];
  console.log('boxes', JSON.stringify(distinct), 'styles', JSON.stringify(styles));
  ok(samples.length >= 24, `sampled ${samples.length} frames`);
  ok(distinct.length === 1, `the Book button stays fixed across game ticks (${distinct.length} distinct box${distinct.length === 1 ? '' : 'es'})`);
  // it sits one 64 px step above the topmost shown column button
  const gap = await p.evaluate(() => { const bk = document.getElementById('abBtn').getBoundingClientRect(); let top = null;
    for (const id of ['exMapBtn', 'bsMapBtn', 'exBagBtn', 'exSkillsBtn', 'idleHud']) { const e = document.getElementById(id); if (!e) continue; const cs = getComputedStyle(e), r = e.getBoundingClientRect(); if (cs.display === 'none' || cs.visibility === 'hidden' || !e.offsetParent || !r.width) continue; if (top == null || r.top < top) top = r.top; }
    return top == null ? null : +(top - bk.bottom).toFixed(1); });
  ok(gap != null && Math.abs(gap) <= 1, `the Book button sits directly above the topmost column button (gap ${gap} px)`);
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
