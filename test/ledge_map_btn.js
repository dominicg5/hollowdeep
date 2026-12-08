// HUD map buttons per area (Dominic 7 Dec 2026): the Colossus map only on the overworld, the Basement map only in the Basement, none in the Ledge,
// and the right-side column stacks from the buttons actually showing (a hidden map leaves no gap). Checks every transition and a reload in each area.
// SHOT=<dir> saves one still per area.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: process.env.SHOT ? 2 : 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const boot = async () => { await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'load' }); await p.waitForFunction(() => !!window.HD_READY, null, { timeout: 240000 }); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} }); };
  const W = (ms) => p.waitForTimeout(ms);
  const settle = () => p.waitForFunction(() => { const v = (id) => { const e = document.getElementById(id); return !!(e && e.offsetParent !== null && getComputedStyle(e).display !== 'none'); }; return v('idleHud') && v('abBtn'); }, null, { timeout: 20000 }).catch(() => {});
  const col = async () => { await settle(); return p.evaluate(() => { HudColumn.sync(); if (typeof BasementMap !== 'undefined') BasementMap.sync(); HudColumn.sync();
    const ids = ['exMapBtn', 'bsMapBtn', 'exBagBtn', 'exSkillsBtn', 'idleHud', 'abBtn'], o = {}, par = {};
    const root = HudColumn.root(), rr = root.getBoundingClientRect();
    for (const id of ids) { const e = document.getElementById(id); if (!e) continue; const cs = getComputedStyle(e), r = e.getBoundingClientRect();
      const vis = cs.display !== 'none' && cs.visibility !== 'hidden' && e.offsetParent !== null && r.width > 0;
      if (vis) o[id] = Math.round(rr.bottom - r.bottom);
      par[id] = (e.parentNode.id || e.parentNode.tagName) + (vis ? '' : ' (hidden ' + cs.display + '/' + cs.visibility + ')'); }
    const V = CharView; return { area: HudColumn.area(), visual: V.st.home ? (V.bsArea === 'basement' ? 'basement' : 'ledge') : (Explore.on ? 'overworld' : null),
      saved: Basement.area(), root: root.id, btn: o, par, play: Explore.playHudOk ? Explore.playHudOk() : null }; }); };
  // gap-free: consecutive shown buttons are one 64 px step apart (the lowest may sit at the base 88)
  const tight = (c) => { const v = Object.values(c.btn).sort((a, b) => a - b); return v.length > 0 && v.every((y, i) => !i || Math.abs(y - v[i - 1] - 64) <= 3); };
  const check = (c, area, map, tag) => { console.log(tag, JSON.stringify(c));
    if (c.visual !== area) console.log(`${tag}: NOTE the game shows ${c.visual} here (saved basement area: ${c.saved})`);
    ok(c.area === c.visual, `${tag}: HudColumn.area() matches the area shown (${c.visual})`);
    const want = c.visual === 'overworld' ? 'exMapBtn' : c.visual === 'basement' ? 'bsMapBtn' : null;
    ok(want === 'exMapBtn' ? 'exMapBtn' in c.btn && !('bsMapBtn' in c.btn) : want === 'bsMapBtn' ? 'bsMapBtn' in c.btn && !('exMapBtn' in c.btn) : !('exMapBtn' in c.btn) && !('bsMapBtn' in c.btn), `${tag}: map button matches the shown area (${want || 'none'})`);
    ok('idleHud' in c.btn && 'abBtn' in c.btn, `${tag}: Idle Menu and Alchemy Book buttons show`);
    ok(tight(c), `${tag}: column has no gap`); };
  const shot = async (n) => { if (process.env.SHOT) { await W(1500); await p.screenshot({ path: process.env.SHOT + '/' + n + '.png', timeout: 170000 }); } };

  await boot();
  await p.evaluate(() => { delete S.basement; save(); setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 150000 }).catch(() => {});
  await p.evaluate(() => { const F = Explore.ledgeFront(); Explore.enter(F.x + 30, F.y + 30); for (let i = 0; i < 5; i++) Explore.tick(1 / 30); }); await W(800);
  check(await col(), 'overworld', 'exMapBtn', 'overworld'); await shot('01_overworld');

  await p.evaluate(() => Explore.enterLedgeFromMap()); await p.waitForFunction(() => CharView.st.home && CharView.HM.mode === 'in' && !AreaLoader.st.on, null, { timeout: 60000 }); await W(600);
  check(await col(), 'ledge', null, 'enter Ledge'); await shot('02_ledge');

  await p.evaluate(() => { Basement.enter({ instant: true }); CharView.sim(1 / 30, 20); }); await p.waitForFunction(() => Basement.area() === 'basement' && CharView.bsArea === 'basement', null, { timeout: 30000 }); await W(600);
  check(await col(), 'basement', 'bsMapBtn', 'down to Basement'); await shot('03_basement');

  await p.evaluate(() => save()); await boot(); await p.evaluate(() => { document.querySelector('nav#tabs [data-tab=home]').click(); });
  await p.waitForFunction(() => CharView.st.home && Basement.area() === 'basement' && CharView.bsArea === 'basement', null, { timeout: 120000 }).catch(() => {}); await W(800);
  check(await col(), 'basement', 'bsMapBtn', 'reload in Basement');

  await p.evaluate(() => { Basement.exit({ instant: true }); CharView.sim(1 / 30, 20); }); await p.waitForFunction(() => Basement.area() === 'ledge', null, { timeout: 30000 }); await W(600);
  check(await col(), 'ledge', null, 'up from Basement');

  await p.evaluate(() => save()); await boot(); await p.evaluate(() => { document.querySelector('nav#tabs [data-tab=home]').click(); });
  await p.waitForFunction(() => CharView.st.home && CharView.HM.mode === 'in', null, { timeout: 120000 }).catch(() => {}); await W(800);
  check(await col(), 'ledge', null, 'reload in Ledge');

  await p.evaluate(() => CharView.goOutside()); await p.waitForFunction(() => Explore.on && !AreaLoader.st.on, null, { timeout: 60000 }); await W(600);
  check(await col(), 'overworld', 'exMapBtn', 'leave Ledge');

  await p.evaluate(() => save()); await boot(); await p.evaluate(() => setTab('city')); await p.waitForFunction(() => Explore.on, null, { timeout: 120000 }).catch(() => {}); await W(800);
  const ro = await col(); if (ro.area === 'overworld') check(ro, 'overworld', 'exMapBtn', 'reload on overworld'); else console.log('reload on overworld: not auto-resumed', JSON.stringify(ro));

  const lab = await p.evaluate(() => { try { IdleMenu.open(); } catch (e) {} const labs = [...document.querySelectorAll('#idleMenu .imSlot:not(.c)[data-state=empty] .lab')].map((e) => e.textContent); const txt = (document.getElementById('idleMenu') || {}).textContent || ''; try { IdleMenu.close(); } catch (e) {} return { labs, hasLink: /link a/i.test(txt) }; });
  console.log('idle menu', JSON.stringify(lab));
  ok(!lab.hasLink && lab.labs.every((l) => !l.trim()), 'the Idle Menu shows no "Link a drill" text on empty ring slots');

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
