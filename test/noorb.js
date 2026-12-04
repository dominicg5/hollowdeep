// t954u: the Tether Orb and its table are out of the world and UI (FEATURES.tetherOrb = false).
// Explore.teleportTo and plug / unplug stay. Old globe-arrival save fields are ignored, not deleted, and must not crash.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(1000); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok, null, { timeout: 200000 }).catch(() => {});
  await p.waitForFunction(() => typeof Explore !== 'undefined' && Explore.on, null, { timeout: 30000 }).catch(() => {});

  const api = await p.evaluate(() => ({ tp: typeof Explore.teleportTo, plug: typeof CharView.plugPort, unplug: typeof CharView.unplugPort, flag: !!(CharView.FEATURES && CharView.FEATURES.tetherOrb) }));
  ok(api.tp === 'function' && api.plug === 'function' && api.unplug === 'function', 'dormant teleport / plug APIs stay ' + JSON.stringify(api));
  ok(api.flag === false, 'FEATURES.tetherOrb is false');

  await p.evaluate(() => { setTab('home'); CharView.st.paused = true; CharView.sim(1 / 30, 20); });
  await p.waitForFunction(() => CharView.st && CharView.st.home, null, { timeout: 30000 }).catch(() => {});

  const gone = await p.evaluate(() => {
    CharView.tetherOrb && CharView.tetherOrb();
    const pick = CharView.orbPicker && CharView.orbPicker();
    return {
      table: !!CharView.HM.table, globe: !!CharView.HM.globe,
      ia: !!CharView.IA.list.find((q) => q.key === 'orb'),
      n: CharView.IA.list.filter((q) => q.scene === 'home').length,
      keys: CharView.IA.list.filter((q) => q.scene === 'home').map((q) => q.key).sort().join(','),
      el: !!document.getElementById('tetherOrb'), on: !!document.querySelector('#tetherOrb.on'),
      pick: !!pick, modal: typeof ui !== 'undefined' ? ui.modal : null
    };
  });
  ok(!gone.table && !gone.globe && !gone.ia && !gone.el && !gone.on && !gone.pick && gone.modal !== 'orb', 'orb, table, prompt and window are gone ' + JSON.stringify(gone));
  ok(/anvil/.test(gone.keys) && /door/.test(gone.keys) && /furnace/.test(gone.keys) && /vault/.test(gone.keys) && !/\borb\b/.test(gone.keys), 'vault, furnace, anvil and door stay; no orb interactable ' + gone.keys);

  const door = await p.evaluate(() => { CharView.setHomeMode('door'); CharView.doorMenu(true); CharView.sim(1 / 30, 4); const box = document.getElementById('homeCtl') || document.getElementById('mapDoorCtl'); return { txt: (box && box.textContent || '').replace(/\s+/g, ' ').trim() }; });
  ok(!/Tether Orb|🔮/.test(door.txt) && /Tap the door to go in/.test(door.txt), 'door menu no longer points at the Tether Orb ("' + door.txt + '")');

  const arrive = await p.evaluate(() => {
    S.homeArrive = 'globe';
    CharView.setHomeMode('in');
    CharView.homeMode(false); CharView.homeMode(true);
    CharView.sim(1 / 30, 10);
    const t = CharView.HMP.table, g = CharView.st.gnd;
    return { arrive: S.homeArrive, arrived: CharView.HM.arrived, mode: CharView.HM.mode, nearTable: !!(g && t && Math.hypot(g.x - (t.x + 0.75), g.z - (t.z + 0.55)) < 0.2) };
  });
  ok(arrive.mode === 'in' && arrive.arrived !== 'globe' && !arrive.nearTable, 'old homeArrive=globe is ignored and does not crash ' + JSON.stringify(arrive));

  const tp = await p.evaluate(() => { CharView.setHomeMode('in'); Explore.teleportTo('door'); for (let i = 0; i < 5; i++) Explore.tick(1 / 30); return { fn: typeof Explore.teleportTo, here: !!Explore.here }; });
  ok(tp.fn === 'function', 'Explore.teleportTo still callable ' + JSON.stringify(tp));

  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  console.log(fails ? 'SOME FAILED' : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();
