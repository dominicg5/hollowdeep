// (t1205u) Once the player starts to adjust the camera (drag or zoom) while fishing, the vantage releases and the character-centric follow camera takes over, with its normal FOV. Stop (or leaving fishing) also releases. Waits on game events, not fixed delays.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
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
      window.addEventListener('hd:fishing', (e) => { window.__fcEvs = window.__fcEvs || []; window.__fcEvs.push(e.detail && e.detail.phase); });
      const r = Fishing.startActive();
      return { ok: !!(r && r.ok), why: r && r.why, site: w && w.site };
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
      const o = M3.st.camOv, G = CharView.st.gnd, h = Explore.here();
      const her = { x: h[0], y: (G.y * Explore.WS) + (Explore.EX.O ? Explore.EX.O.h : 0), z: h[1] };
      return { P: { x: o.P.x, y: o.P.y, z: o.P.z }, L: { x: o.L.x, y: o.L.y, z: o.L.z }, her, k: Explore.vantageOn(), released: !!Explore.vantageReleased(), fov: o.fov || 0 };
    });
    const dragZoom = await p.evaluate(() => {
      const el = document.getElementById('fishInput') || document.getElementById('cityCanvas');
      const box = el.getBoundingClientRect(), cx = box.left + box.width / 2, cy = box.top + box.height * 0.38;
      el.dispatchEvent(new WheelEvent('wheel', { deltaY: -280, bubbles: true, cancelable: true, clientX: cx, clientY: cy }));
      const PT = (type, id, x, y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: id, pointerType: 'touch', clientX: x, clientY: y }));
      PT('pointerdown', 21, cx, cy); PT('pointermove', 21, cx + 90, cy + 16); PT('pointerup', 21, cx + 90, cy + 16);
      for (let i = 0; i < 8; i++) Explore.tick(1 / 30);
      try { M3.render(0, CityMap.cam); } catch (e) {}
      const o = M3.st.camOv, G = CharView.st.gnd, h = Explore.here();
      const her = { x: h[0], y: (G.y * Explore.WS) + (Explore.EX.O ? Explore.EX.O.h : 0), z: h[1] };
      return { P: { x: o.P.x, y: o.P.y, z: o.P.z }, L: { x: o.L.x, y: o.L.y, z: o.L.z }, her, k: Explore.vantageOn(), released: !!Explore.vantageReleased(), active: !!Fishing.active(), fov: o.fov || 0, exFov: Explore.EX.fov || 0 };
    });
    const dP = dist(before.P, dragZoom.P);
    const herAfter = dist(dragZoom.L, dragZoom.her), herBefore = dist(before.L, before.her);
    ok(dragZoom.active && dragZoom.released && dragZoom.k === 0, 'after a drag and a zoom, the vantage is released and fishing is still on ' + JSON.stringify({ k: dragZoom.k, released: dragZoom.released, active: dragZoom.active }));
    ok(dP > 2, 'the camera moved after a drag and a zoom (P moved ' + dP.toFixed(2) + ' map units)');
    ok(herAfter < 25 && herAfter < herBefore * 0.7, 'the look-at returned to the character (was ' + herBefore.toFixed(1) + ' map units away, now ' + herAfter.toFixed(1) + ')');
    ok(dragZoom.fov === 0 && dragZoom.exFov === 0, 'the follow camera uses its normal FOV after the release ' + JSON.stringify({ fov: dragZoom.fov, exFov: dragZoom.exFov, before: before.fov }));
    const caught = await p.evaluate(async () => {
      try { if (FishReveal.open()) FishReveal.close('test'); } catch (e) {}
      const evs = []; const on = (e) => evs.push(e.detail && e.detail.phase); window.addEventListener('hd:fishreveal', on);
      const B = Fishing.beats(Fishing.rod().speed), at = (B.find((b) => b.id === 'reveal') || { at: 20 }).at + 0.1;
      let n = 0; while (Fishing.active() && !FishReveal.open() && n++ < 80) { const t = Fishing.active().t; Fishing.step(Math.min(2, Math.max(0.05, at - t))); }
      const fromClock = { open: !!FishReveal.open(), el: !!document.getElementById('fishReveal'), evs: evs.slice(), n, phase: Fishing.active() && Fishing.active().phase, active: !!Fishing.active(), released: !!Explore.vantageReleased() };
      if (!fromClock.open) {
        window.dispatchEvent(new CustomEvent('hd:fishcatch', { detail: { fish: { sp: 'pipwing', r: 'common', g: 'small', w: 1.25 }, mode: 'active' } }));
      }
      const open = !!FishReveal.open(), el = document.getElementById('fishReveal');
      const box = el ? el.getBoundingClientRect() : null;
      window.removeEventListener('hd:fishreveal', on);
      return { fromClock, open, evs: evs.slice(), visible: !!(box && box.width > 40 && box.height > 40), z: el ? getComputedStyle(el).zIndex : null, active: !!Fishing.active(), released: !!Explore.vantageReleased() };
    });
    ok(caught.active && caught.released && caught.open && caught.visible, 'after a drag or zoom, a catch still plays the reveal card ' + JSON.stringify(caught));
    await p.evaluate(() => { try { if (FishReveal.open()) FishReveal.close('test'); } catch (e) {} const btn = document.querySelector('#fishBar [data-fa="stop"]'); if (btn) btn.click(); else Fishing.stopActive('stop'); });
    const stopped = await p.waitForFunction(() => !Fishing.active() && !(Explore.vantageOn && Explore.vantageOn() > 0.05) && !Explore.vantageReleased(), null, { timeout: 60000 }).then(() => true, () => false);
    const after = await p.evaluate(() => {
      for (let i = 0; i < 12; i++) Explore.tick(1 / 30);
      try { M3.render(0, CityMap.cam); } catch (e) {}
      const o = M3.st.camOv, G = CharView.st.gnd, h = Explore.here();
      const her = { x: h[0], y: (G.y * Explore.WS) + (Explore.EX.O ? Explore.EX.O.h : 0), z: h[1] };
      return { L: { x: o.L.x, y: o.L.y, z: o.L.z }, her, k: Explore.vantageOn(), released: !!Explore.vantageReleased(), active: !!Fishing.active(), fov: o.fov || 0, inputOn: !!(document.getElementById('fishInput') && document.getElementById('fishInput').classList.contains('on')) };
    });
    const herStop = dist(after.L, after.her);
    ok(stopped && !after.active && after.k < 0.05 && !after.released && !after.inputOn, 'Stop ends the fish view and leaves the follow camera free ' + JSON.stringify({ stopped, k: after.k, released: after.released, active: after.active, inputOn: after.inputOn }));
    ok(herStop < 25 && after.fov === 0, 'after Stop, the camera still looks at the character with the normal FOV (look-at ' + herStop.toFixed(1) + ', fov ' + after.fov + ')');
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
