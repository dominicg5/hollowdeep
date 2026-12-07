// (t1184u) While fishing is on, drag / pinch / wheel stay on the fish-view look-at and never fall back to the character-centric follow camera. Stop (or leaving fishing) eases back. Waits on game events, not fixed delays. SHOT_DIR=<dir> writes dragged_zoomed.png and stopped.png (iPhone portrait).
const { chromium } = require('playwright-core');
const fs = require('fs');
const URL = process.env.URL || 'http://localhost:8765/index.html';
const SHOT = process.env.SHOT_DIR || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const dist = (a, b) => Math.hypot((a.x - b.x) || 0, (a.y - b.y) || 0, (a.z - b.z) || 0);
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(URL + (URL.includes('?') ? '&' : '?') + 't=' + Date.now(), { timeout: 120000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof Fishing !== 'undefined' && typeof Explore !== 'undefined', null, { timeout: 180000 });
    await p.evaluate(() => {
      Equip.unequipPick(); Craft.add('bag', 'tool:rod_bronze', 1); Craft.add('bag', 'tool:reel', 1); Equip.equipRod('bronze'); Equip.equipReel();
      FishReveal.show = () => ({ ok: false, why: 'test' });
      if (typeof IdleCombat !== 'undefined' && IdleCombat.hold) IdleCombat.hold(true);
      try { closeModalQuiet(); } catch (e) {}
      try { FirstGoal.dismiss(); } catch (e) {}
      setTab('city');
    });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof FishDocks !== 'undefined' && FishDocks.ensure && FishDocks.ensure() && Explore.on && CharView.st && CharView.st.gnd, null, { timeout: 400000 });
    const started = await p.evaluate(() => {
      const d = FishDocks.list()[0], q = FishDocks.world(d, 25.0, 0.4, 0);
      Explore.enter(q[0], q[2], { d: 15, tilt: 0.3, az: 1.57, face: Math.atan2(d.Ux, d.Uy) });
      const w = Fishing.where && Fishing.where();
      const evs = []; window.__fcEvs = evs; window.addEventListener('hd:fishing', (e) => evs.push(e.detail && e.detail.phase));
      const r = Fishing.startActive();
      return { ok: !!(r && r.ok), why: r && r.why, site: w && w.site, where: w };
    });
    ok(started.ok && started.site === 'hollow_docks', 'startActive begins fishing on a Hollow dock ' + JSON.stringify(started));
    const inView = await p.waitForFunction(() => {
      try { if (typeof FishingUI !== 'undefined' && FishingUI.hud) FishingUI.hud(); } catch (e) {}
      const a = typeof Fishing !== 'undefined' && Fishing.active && Fishing.active();
      const k = typeof Explore !== 'undefined' && Explore.vantageOn ? Explore.vantageOn() : 0;
      const fi = document.getElementById('fishInput');
      return !!(a && k > 0.97 && fi && fi.classList.contains('on') && M3.st && M3.st.camOv);
    }, null, { timeout: 120000 }).then(() => true, () => false);
    ok(inView, 'fish view is on: vantage settled, input layer live');
    const before = await p.evaluate(() => {
      Explore.tick(0); try { M3.render(0, CityMap.cam); } catch (e) {}
      const o = M3.st.camOv, G = CharView.st.gnd, h = Explore.here(), foc = Explore.vantageFocus && Explore.vantageFocus();
      const her = { x: h[0], y: (G.y * Explore.WS) + (Explore.EX.O ? Explore.EX.O.h : 0), z: h[1] };
      return { P: { x: o.P.x, y: o.P.y, z: o.P.z }, L: { x: o.L.x, y: o.L.y, z: o.L.z }, foc: foc && { x: foc.x, y: foc.y, z: foc.z }, her, k: Explore.vantageOn(), released: !!Explore.vantageReleased(), phase: Fishing.active() && Fishing.active().phase, fov: o.fov || 0 };
    });
    const dragZoom = await p.evaluate(() => {
      const el = document.getElementById('fishInput') || document.getElementById('cityCanvas');
      const box = el.getBoundingClientRect(), cx = box.left + box.width / 2, cy = box.top + box.height * 0.38;
      el.dispatchEvent(new WheelEvent('wheel', { deltaY: -280, bubbles: true, cancelable: true, clientX: cx, clientY: cy }));
      const PT = (type, id, x, y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: id, pointerType: 'touch', clientX: x, clientY: y }));
      PT('pointerdown', 21, cx, cy); PT('pointermove', 21, cx + 90, cy + 16); PT('pointerup', 21, cx + 90, cy + 16);
      for (let i = 0; i < 8; i++) Explore.tick(1 / 30);
      try { M3.render(0, CityMap.cam); } catch (e) {}
      const o = M3.st.camOv, G = CharView.st.gnd, h = Explore.here(), foc = Explore.vantageFocus && Explore.vantageFocus();
      const her = { x: h[0], y: (G.y * Explore.WS) + (Explore.EX.O ? Explore.EX.O.h : 0), z: h[1] };
      return { P: { x: o.P.x, y: o.P.y, z: o.P.z }, L: { x: o.L.x, y: o.L.y, z: o.L.z }, foc: foc && { x: foc.x, y: foc.y, z: foc.z }, her, k: Explore.vantageOn(), released: !!Explore.vantageReleased(), active: !!Fishing.active(), fov: o.fov || 0 };
    });
    const dP = dist(before.P, dragZoom.P), dL = dist(before.L, dragZoom.L);
    const herBefore = dist(before.L, before.her), herAfter = dist(dragZoom.L, dragZoom.her);
    ok(dragZoom.active && dragZoom.k > 0.97 && !dragZoom.released, 'after a drag and a zoom, fishing is still on the fish view (not released) ' + JSON.stringify({ k: dragZoom.k, released: dragZoom.released, active: dragZoom.active }));
    ok(dP > 2, 'the camera moved after a drag and a zoom (P moved ' + dP.toFixed(2) + ' map units)');
    ok(dL < 8, 'the look-at stayed on the fish-view focus (L moved ' + dL.toFixed(2) + ', was ' + herBefore.toFixed(1) + ' from the character, now ' + herAfter.toFixed(1) + ')');
    ok(herAfter > herBefore * 0.5 && herAfter > 20, 'the look-at did not jump back to the character ' + JSON.stringify({ herBefore: +herBefore.toFixed(1), herAfter: +herAfter.toFixed(1) }));
    if (SHOT) {
      fs.mkdirSync(SHOT, { recursive: true });
      await p.screenshot({ path: SHOT + '/dragged_zoomed.png', type: 'png' });
    }
    await p.evaluate(() => { const btn = document.querySelector('#fishBar [data-fa="stop"]'); if (btn) btn.click(); else Fishing.stopActive('stop'); });
    const stopped = await p.waitForFunction(() => !Fishing.active() && !(Explore.vantageOn && Explore.vantageOn() > 0.05), null, { timeout: 60000 }).then(() => true, () => false);
    const after = await p.evaluate(() => {
      for (let i = 0; i < 12; i++) Explore.tick(1 / 30);
      try { M3.render(0, CityMap.cam); } catch (e) {}
      const o = M3.st.camOv, G = CharView.st.gnd, h = Explore.here();
      const her = { x: h[0], y: (G.y * Explore.WS) + (Explore.EX.O ? Explore.EX.O.h : 0), z: h[1] };
      return { P: { x: o.P.x, y: o.P.y, z: o.P.z }, L: { x: o.L.x, y: o.L.y, z: o.L.z }, her, k: Explore.vantageOn(), released: !!Explore.vantageReleased(), active: !!Fishing.active(), fov: o.fov || 0, inputOn: !!(document.getElementById('fishInput') && document.getElementById('fishInput').classList.contains('on')) };
    });
    const herStop = dist(after.L, after.her);
    ok(stopped && !after.active && after.k < 0.05 && !after.inputOn, 'Stop ends the fish view and frees the camera ' + JSON.stringify({ stopped, k: after.k, active: after.active, inputOn: after.inputOn }));
    ok(herStop < 25, 'after Stop, the camera looks at the character again (look-at is ' + herStop.toFixed(1) + ' map units from them; during fishing it was ' + herAfter.toFixed(1) + ')');
    if (SHOT) await p.screenshot({ path: SHOT + '/stopped.png', type: 'png' });
    ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''));
    console.log(fails ? fails + ' FAILED' : 'ALL PASS');
    await b.close();
    process.exit(fails ? 1 : 0);
  } catch (e) {
    console.log('FAIL ' + (e && e.stack || e));
    try { await b.close(); } catch (e2) {}
    process.exit(1);
  }
})();
