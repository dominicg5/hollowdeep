// Dock-end fire taps (Dominic t1190u): tapping a cooking fire at the end of the dock walks her there and opens the cook menu;
// tapping the ground near the fire walks her there (it must not snap her back onto the dock end). Tapping the dock-end fishing
// spot still starts fishing. Waits on Explore.EX.arrived and the cook panel / Fishing.active, never a fixed walk delay.
const { chromium } = require('playwright-core');
const fs = require('fs');
const URL = process.env.URL || 'http://localhost:8765/index.html';
const SHOT = process.env.SHOT || '/workspace/hd-notes/screens/fire_tap/cook_menu.png';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof Explore !== 'undefined' && typeof Cooking !== 'undefined' && typeof DockSpots !== 'undefined' && typeof Fishing !== 'undefined', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} try { FirstGoal.dismiss(); } catch (e) {} try { IdleCombat.hold(true); } catch (e) {}
      try { Equip.unequipPick(); } catch (e) {} Craft.add('bag', 'tool:rod_bronze', 1); Craft.add('bag', 'tool:reel', 1); Equip.equipRod('bronze'); Equip.equipReel();
      if (typeof FishReveal !== 'undefined') FishReveal.show = () => ({ ok: false, why: 'test' });
      setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof FishDocks !== 'undefined' && FishDocks.ensure() && Explore.on && CharView.st.gnd, null, { timeout: 400000 });
    await p.evaluate(() => { try { FirstGoal.dismiss(); } catch (e) {} const d = FishDocks.list()[0], q = FishDocks.world(d, -12, 0, 0); Explore.enter(q[0], q[2], { d: 18, tilt: 0.35, az: 0, face: Math.atan2(d.Ux, d.Uy) }); for (let i = 0; i < 12; i++) Explore.tick(1 / 30); M3.render(0, CityMap.cam); });
    await p.waitForFunction(() => FireProps.info().camps >= 1 && FireProps.spots()[0] && FireProps.spots()[0].g && FireProps.spots()[0].g.visible, null, { timeout: 180000 });

    await p.evaluate(() => {
      window.__WS = FishDocks.CFG.M;
      window.__end = () => { const d = FishDocks.list()[0], q = FishDocks.world(d, 26.4, 0, 0); return { x: q[0], z: q[2], d }; };
      window.__putEnd = () => { try { Cooking.close(); } catch (e) {} try { Fishing.stopActive('stop'); } catch (e) {}
        const e = __end(), d = e.d; Explore.enter(e.x, e.z, { d: 22, tilt: 0.35, az: 0, face: Math.atan2(d.Ux, d.Uy) });
        const G = CharView.st.gnd; if (G) { G.path = null; G.goal = null; } for (let i = 0; i < 8; i++) Explore.tick(1 / 30); };
      // look at the fire from the bank (she stays at the dock end). The follow camera at the far deck faces the water, so the fire is behind it.
      window.__lookFire = () => { const d = FishDocks.list()[0], WS = __WS, q = FireProps.spots()[0];
        const C = FishDocks.world(d, -27.5, 2.0, 0), T = FishDocks.world(d, -21.0, 6.3, 0), dx = T[0] - C[0], dz = T[2] - C[2], yaw = Math.atan2(dx, dz);
        const back = 3.4, side = 1.5, up = 2.8, gx = C[0] + (Math.sin(yaw) * back + Math.cos(yaw) * side) * WS, gz = C[2] + (Math.cos(yaw) * back - Math.sin(yaw) * side) * WS;
        const P = new THREE.Vector3(gx, M3.meshH(gx, gz) + up * WS, gz), L = new THREE.Vector3(T[0], (q.gy != null ? q.gy : M3.meshH(q.x, q.z)) + 0.5 * WS, T[2]);
        M3.st.camOv = { P, L, D: 400, near: 1.2, far: 30000, fov: 50 }; try { M3.place(CityMap.cam, 'keep'); } catch (e) {}
        M3.render(0, CityMap.cam); return __fireScr(); };
      window.__fireScr = () => { const q = FireProps.spots()[0], WS = __WS, p = M3.project(q.x, q.z, 0.6 * WS); return p && p[0] > -999 && p[1] > 0 && p[0] < innerWidth && p[1] < innerHeight ? p : null; };
      window.__nearScr = () => { const mid = __fireScr(); if (!mid) return null;
        const q = FireProps.spots()[0], WS = __WS, a = M3.project(q.x, q.z, 0), b = M3.project(q.x, q.z, COOKING_CFG.FIRE.TAP_H_M * WS);
        const rad = Math.max(COOKING_CFG.FIRE.TAP_PAD_PX, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.8), near = rad + (COOKING_CFG.FIRE.NEAR_PAD_PX || 48);
        for (const dist of [rad + 6, rad + 16, rad + 28, (rad + near) / 2, near - 6]) for (let k = 0; k < 12; k++) {
          const sx = mid[0] + dist * Math.cos(k * Math.PI / 6), sy = mid[1] + dist * Math.sin(k * Math.PI / 6);
          if (sx < 8 || sy < 8 || sx > innerWidth - 8 || sy > innerHeight - 8) continue;
          if (Cooking.hitCamp(sx, sy) >= 0) continue; if (!Cooking.nearCamp(sx, sy)) continue; return [sx, sy]; }
        return null; };
    });

    const walk = async (n0) => { for (let c = 0; c < 24; c++) { const done = await p.evaluate((n0) => { for (let i = 0; i < 300; i++) { if ((Explore.EX.arrived || 0) > n0 || !CharView.st.gnd.goal) return true; Explore.tick(1 / 30); } return false; }, n0); if (done) return true; } return false; };

    // ---- 1. from the dock end, tap the fire: she walks there and the cook menu opens
    await p.evaluate(() => __putEnd());
    const T1 = await p.evaluate(() => { const e = __end(), h = Explore.here(), q = FireProps.spots()[0], scr = (__lookFire(), __fireScr()), n0 = Explore.EX.arrived || 0;
      const o = { onEnd: Math.hypot(h[0] - e.x, h[1] - e.z) / __WS, dFire: Math.hypot(h[0] - q.x, h[1] - q.z) / __WS, scr, hit: scr ? Cooking.hitCamp(scr[0], scr[1]) : -1, n0, r: null, goal: false, open: false };
      if (o.scr) { const g = CharView.st.gnd; o.r = Explore.tap(o.scr[0], o.scr[1]); o.goal = !!(g && g.goal); o.open = CookingPanel.isOpen(); }
      return o; });
    ok(T1.scr && T1.hit === 0 && T1.onEnd < 3 && T1.dFire > 20, 'at the dock end, the fire is on screen and is a cook tap ' + JSON.stringify({ onEnd: T1.onEnd, dFire: T1.dFire, scr: T1.scr, hit: T1.hit, n0: T1.n0 }));
    ok(T1.r === 'cook' && T1.goal && !T1.open, 'tapping the fire from the dock end starts a walk, panel still closed ' + JSON.stringify({ r: T1.r, goal: T1.goal, open: T1.open }));
    const arrived1 = T1.goal ? await walk(T1.n0) : false;
    await p.evaluate(() => { for (let i = 0; i < 8; i++) Explore.tick(1 / 30); });
    const A1 = await p.evaluate(() => { const h = Explore.here(), q = FireProps.spots()[0], e = __end(), WS = __WS;
      return { arrived: (Explore.EX.arrived || 0), open: CookingPanel.isOpen(), fire: Cooking.info().fire, near: Cooking.worldFire(0).near(),
        dFire: Math.hypot(h[0] - q.x, h[1] - q.z) / WS, onEnd: Math.hypot(h[0] - e.x, h[1] - e.z) / WS, ring: q.r / WS, goal: !!(CharView.st.gnd && CharView.st.gnd.goal) }; });
    console.log('after fire tap', JSON.stringify(A1));
    ok(arrived1 && !A1.goal && A1.onEnd > 10, 'she left the dock end and the walk finished ' + JSON.stringify({ arrived1, onEnd: A1.onEnd, goal: A1.goal }));
    ok(A1.open && A1.fire === 'camp:0' && A1.near && A1.dFire <= A1.ring + 4.0, 'she arrived at the fire and the cook menu opened (' + A1.dFire.toFixed(2) + ' m, fire ' + A1.fire + ')');
    try {
      await p.evaluate(() => document.querySelectorAll('nav#tabs, #homeCtl, #hdBuild, #homeFade, #charHud, #toast, #mapDoorCtl, #top, header, #hdr, #bar, #devBar, #gear, #pause, .topbar, #idleHud, #drillHud, #millHud, #idleMenu, #bagSheet, #skillsSheet, #dockSpots').forEach((el) => { el.style.visibility = 'hidden'; }));
      const cdp = await p.context().newCDPSession(p);
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(SHOT, Buffer.from(shot.data, 'base64'));
      await cdp.detach().catch(() => {});
      ok(true, 'still: ' + SHOT);
    } catch (e) { ok(false, 'still failed: ' + (e && e.message || e)); }
    await p.evaluate(() => document.querySelectorAll('nav#tabs, #homeCtl, #hdBuild, #homeFade, #charHud, #toast, #mapDoorCtl, #top, header, #hdr, #bar, #devBar, #gear, #pause, .topbar, #idleHud, #drillHud, #millHud, #idleMenu, #bagSheet, #skillsSheet, #dockSpots').forEach((el) => { if (el.style.visibility === 'hidden') el.style.visibility = ''; }));

    // ---- 2. from the dock end, tap the ground near the fire: she walks there (not back / stuck on the dock end)
    await p.evaluate(() => { try { Cooking.close(); } catch (e) {} __putEnd(); });
    const T2 = await p.evaluate(() => { const e = __end(), h = Explore.here(), q = FireProps.spots()[0]; const fireScr = __lookFire();
      const scr = __nearScr(), pg = scr ? Explore.pickGround(scr[0], scr[1]) : null, n0 = Explore.EX.arrived || 0;
      const o = { onEnd: Math.hypot(h[0] - e.x, h[1] - e.z) / __WS, fireScr, scr, hit: scr ? Cooking.hitCamp(scr[0], scr[1]) : -1, near: scr ? !!Cooking.nearCamp(scr[0], scr[1]) : false,
        pg: pg && [+(pg[0].toFixed(1)), +(pg[1].toFixed(1))], pgD: pg ? +(Math.hypot(pg[0] - q.x, pg[1] - q.z) / __WS).toFixed(2) : null,
        pgEnd: pg ? +(Math.hypot(pg[0] - e.x, pg[1] - e.z) / __WS).toFixed(2) : null, n0, r: null, goal: false, open: false };
      if (o.scr) { const g = CharView.st.gnd; o.r = Explore.tap(o.scr[0], o.scr[1]); o.goal = !!(g && g.goal); o.open = CookingPanel.isOpen(); }
      return o; });
    ok(T2.scr && T2.hit < 0 && T2.near && T2.pg && T2.pgD < 12 && T2.pgEnd > 10, 'a ground tap near the fire aims at the fire, not the dock end ' + JSON.stringify({ onEnd: T2.onEnd, fireScr: T2.fireScr, scr: T2.scr, hit: T2.hit, near: T2.near, pg: T2.pg, pgD: T2.pgD, pgEnd: T2.pgEnd }));
    ok(T2.r === 'go' && T2.goal && !T2.open, 'tapping the ground near the fire starts a walk and does not open cooking ' + JSON.stringify({ r: T2.r, goal: T2.goal, open: T2.open }));
    const arrived2 = T2.goal ? await walk(T2.n0) : false;
    const A2 = await p.evaluate(() => { const h = Explore.here(), q = FireProps.spots()[0], e = __end(), WS = __WS;
      return { open: CookingPanel.isOpen(), dFire: +(Math.hypot(h[0] - q.x, h[1] - q.z) / WS).toFixed(2),
        onEnd: +(Math.hypot(h[0] - e.x, h[1] - e.z) / WS).toFixed(2), onDock: FishDocks.deckAt(h[0], h[1]) != null, goal: !!(CharView.st.gnd && CharView.st.gnd.goal) }; });
    console.log('after near tap', JSON.stringify(A2));
    ok(arrived2 && A2.onEnd > 10 && A2.dFire < 12 && !A2.open, 'she walked from the dock end to the ground near the fire, cook menu stayed closed ' + JSON.stringify(A2));

    // ---- 3. tapping the dock-end fishing spot still starts fishing
    await p.evaluate(() => { try { Cooking.close(); } catch (e) {} try { Fishing.stopActive('stop'); } catch (e) {}
      try { Equip.unequipPick(); } catch (e) {} Craft.add('bag', 'tool:rod_bronze', 1); Craft.add('bag', 'tool:reel', 1); Equip.equipRod('bronze'); Equip.equipReel();
      const d = FishDocks.list()[0], q = FishDocks.world(d, 22, 0, 0); Explore.enter(q[0], q[2], { d: 15, tilt: 0.3, az: 1.57, face: Math.atan2(d.Ux, d.Uy) });
      const G = CharView.st.gnd; if (G) { G.path = null; G.goal = null; } for (let i = 0; i < 8; i++) Explore.tick(1 / 30); });
    const F0 = await p.evaluate(() => { const spots = (DockSpots.here() || { spots: [] }).spots, end = spots.find((s) => /:end$/.test(s.id));
      const n0 = Explore.EX.arrived || 0, r = end ? DockSpots.tap(end.id) : { ok: false, why: 'no-end' }; return { r, n0, id: end && end.id, where: Fishing.where(), nSpots: spots.length }; });
    ok(F0.r && F0.r.ok, 'tapping the dock-end fishing spot is accepted ' + JSON.stringify(F0));
    if (F0.r && F0.r.ok && !F0.r.already) await walk(F0.n0);
    const F1 = await p.evaluate(() => { for (let i = 0; i < 45; i++) Explore.tick(1 / 30); const a = Fishing.active && Fishing.active(), last = DockSpots.last && DockSpots.last(), h = Explore.here(), e = __end();
      return { active: !!a, site: a && a.site, dock: a && a.dock, last, where: Fishing.where(), onEnd: h && +(Math.hypot(h[0] - e.x, h[1] - e.z) / __WS).toFixed(2) }; });
    ok(F1.active, 'tapping the dock end still starts fishing ' + JSON.stringify(F1));

    ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
