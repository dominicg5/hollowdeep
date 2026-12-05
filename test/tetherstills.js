// Tether slots review stills (780 x 1688 = 390 x 844 @2x). SAMPLE DATA is seeded here only (Combat Lv 60, Art's sheet numbers); the game never ships it.
// Out: $SHOT (default /workspace/hd-notes/screens/tether/): tether_picker.jpg, backpack_tether.jpg, tether_locked.jpg, map_sheet_tether.jpg (the small backpack sheet over the map)
// ONLY=a.jpg,b.jpg writes just those stills (the flow still runs end to end)
const { chromium } = require('playwright-core'); const fs = require('fs'), path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOT = process.env.SHOT || '/workspace/hd-notes/screens/tether', ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })).newPage(); p.setDefaultTimeout(240000);
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 120000 });
  await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof TetherSlots !== 'undefined' && typeof setTab === 'function', null, { timeout: 240000 });
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok, null, { timeout: 300000 }).catch(() => console.log('map not ready'));
  await p.waitForFunction(() => { const bt = document.getElementById('hdBoot'); return !(bt && bt.classList.contains('on')); }, null, { timeout: 200000 }).catch(() => {});
  // SAMPLE DATA (Art's sheets): Combat Lv 60; backpack coins 2,613, a bit, 10 Common meals, 500 coal; the vault's ores, bars and meals
  await p.evaluate(() => { S.combat.xp = Math.ceil(Combat.xpTo(60)); for (const k of Object.keys(S.backpack || {})) delete S.backpack[k]; S.bagOrder = [];
    const v = S.ledgeVault || (S.ledgeVault = {}); for (const k of ['ores', 'ingots', 'gear', 'food']) v[k] = {}; S.res.coal = 0; S.res.iron = 0; S.res.steel = 0; S.vaultOrder = [];
    Craft.add('bag', 'coin:gold', 2613); Craft.add('bag', 'bit:bronze', 1); Craft.add('bag', 'food:lv1_common', 10); Craft.add('bag', 'ore:coal', 500);
    for (const [id, n] of [['ore:coal', 5220], ['ore:copper', 140], ['ore:tin', 96], ['ingot:bronze', 60], ['food:lv1_common', 1240], ['food:lv10_rare', 310], ['food:lv15_super', 64], ['ore:iron', 412], ['ingot:iron', 38]]) Craft.add('vault', id, n);
    S.tetherSlots = null; TetherSlots.migrate(); document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()); });
  const shot = async (name) => { if (ONLY.length && !ONLY.includes(name)) { console.log('skip', name); return; } fs.mkdirSync(SHOT, { recursive: true }); await p.waitForTimeout(400); const d = path.join(SHOT, name); await p.screenshot({ path: d, type: 'jpeg', quality: 86, timeout: 240000 }); console.log('shot', d, fs.statSync(d).size); };
  // 1. the vault screen, tap open slot 1 -> the picker (Food)
  await p.evaluate(() => { Craft.open('xfer', () => true); }); await p.click('#modalBody .cxs.tt[data-i="0"]'); await shot('tether_picker.jpg');
  // tether Common meal through the real flow, then the Backpack
  await p.click('#ttLayer .trow[data-id="food:lv1_common"]'); await p.click('#ttLayer [data-tt=ok]');
  await p.evaluate(() => { document.querySelectorAll('.ttoast').forEach((t) => t.remove()); closeModalQuiet(); Craft.open('bag'); }); await shot('backpack_tether.jpg');
  // 2. the locked card (slot 3) over the vault screen
  await p.evaluate(() => { closeModalQuiet(); Craft.open('xfer', () => true); }); await p.click('#modalBody .cxs.tt[data-i="2"]'); await shot('tether_locked.jpg');
  // 3. the small backpack sheet over the map (same Tether row)
  await p.evaluate(() => { TetherSlots.close(); closeModalQuiet(); document.querySelectorAll('.ttoast,#toasts .toast').forEach((t) => t.remove()); Craft.sheet(true); }); await shot('map_sheet_tether.jpg');
  console.log(errs.length ? 'page errors: ' + errs.slice(0, 3).join(' | ') : 'no page errors'); await b.close();
})();
