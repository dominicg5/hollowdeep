// Unplug the main Ledge door tether (plugPort / unplugPort on door ports): the rope leaves the world and the tether list / map (no field tether routes, they are off);
// the port is free; the change is saved. Plug does not take length, so Unplug does not refund metres (Take up of a drop still returns its length to the vault).
// (t954u) the Tether Orb UI is retired; this test drives the same APIs the window used to call.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOT = process.env.SHOT || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(1000); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 200000 }).catch(() => {}); await p.waitForFunction(() => Explore.on, null, { timeout: 30000 }).catch(() => {});
  const shot = async (f) => { if (SHOT) { await p.waitForTimeout(400); await p.screenshot({ path: SHOT + '/' + f }); } };
  const snap = () => p.evaluate(() => {
    const hs = CharView.homeState(), L = Explore.tetherList();
    let cords = [], plugs = 0;
    if (M3.scene) M3.scene.traverse((o) => {
      const dr = (o.userData && o.userData.ports) ? o : (o.children || []).find((c) => c.userData && c.userData.ports);
      if (dr && dr.userData && dr.userData.cords) { cords = cords.concat(dr.userData.cords.map((c) => c.userData.port)); plugs += dr.userData.plugs ? dr.userData.plugs.children.length : 0; }
    });
    return { ports: Object.keys(hs.ports || {}), list: L.map((t) => t.key + ':' + t.kind),
      door: L.some((t) => t.key === 'door' || t.key === 'camp'), cords, plugs,
      saved: JSON.parse(localStorage.getItem(CONFIG.saveKey) || '{}').home };
  });

  const a0 = await snap();
  console.log('fresh', JSON.stringify(a0));
  ok(!a0.ports.includes('c') && !a0.door && a0.cords.length === 0, 'a fresh Ledge has no main line listed or drawn until the main port is plugged');

  const plugged = await p.evaluate(() => { const okk = CharView.plugPort('c', 'mithril', 'to'); CharView.refreshPorts(); return { okk, len: Explore.tetherLen('c') }; });
  const a1 = await snap();
  console.log('plugged', JSON.stringify({ plugged, a1 }));
  ok(plugged.okk && a1.ports.includes('c') && a1.door && a1.cords.length === 0, `plugging the main port lays the house-to-Hanging-Camp line (${plugged.len} m); no braided cord hangs off the map door (ROOM_BRAIDS off)`);

  const un = await p.evaluate(() => { const okk = CharView.unplugPort('c'); CharView.refreshPorts();
    const L = Explore.tetherList();
    return { okk, list: L.map((t) => t.key + ':' + t.kind), door: L.some((t) => t.key === 'door' || t.key === 'camp') }; });
  console.log('unplug', JSON.stringify(un));
  const a2 = await snap();
  console.log('unplugged', JSON.stringify(a2));
  ok(un.okk, 'unplugPort frees the main port');
  ok(!a2.ports.includes('c') && !a2.door && a2.cords.length === 0 && a2.plugs === 0, 'the rope is gone from the world, the lists and the map');
  ok(!un.door && !un.list.some((t) => /(?:^|:)(door|camp)$/.test(t) || /Hanging Camp/.test(t)), 'the tether list no longer includes the main line ' + JSON.stringify(un.list));
  ok(a2.saved && !a2.saved.ports.c, 'the free port is written to the save');
  await shot('unplug-main.png');

  await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(800);
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok, null, { timeout: 200000 }).catch(() => {});
  await p.waitForFunction(() => typeof Explore !== 'undefined' && Explore.on, null, { timeout: 30000 }).catch(() => {});
  const a3 = await snap();
  console.log('reload', JSON.stringify(a3));
  ok(!a3.ports.includes('c') && !a3.door && a3.cords.length === 0, 'after reload the main line stays unplugged and gone');

  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  console.log(fails ? 'SOME FAILED' : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();
