// (Dominic 4 Dec, t1026u) Sky fish: far-off flying fish leaping out of and back into the Hollow's cloud ocean. Checks the data table and ON flag, the pool cap, that every leap
// starts and ends far from the camera on the cloud tops, that puffs are pooled, that it hides in a menu / on the map, and that nothing throws. Drives SkyFish.tick directly on a virtual clock.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' || /SkyFish/.test(m.text())) errs.push('console: ' + m.text()); });
    await p.addInitScript(() => { window.addEventListener('hd:ready', () => { window.__ready = 1; }); });
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'load' });
    await p.waitForFunction(() => window.__ready, null, { timeout: 600000, polling: 500 }).catch(() => {});
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof FishDocks !== 'undefined' && FishDocks.ensure() && typeof SkyFish !== 'undefined', null, { timeout: 300000 });
    const R = await p.evaluate(async () => {
      try { FirstGoal.dismiss(); } catch (e) {} try { closeModalQuiet(); } catch (e) {}
      const d = FishDocks.list()[0], [x, , z] = FishDocks.world(d, 26, 0, 0); Explore.enter(x, z, { d: 15, tilt: 0.25, az: Math.atan2(x, z), face: Math.atan2(-x, -z) });
      await new Promise((r) => setTimeout(r, 3000));
      const C = SKYFISH_CFG, out = { cfg: { on: C.ON, pool: C.POOL, puffs: C.PUFFS, gap: C.GAP_S, species: C.SPECIES.length, minDist: C.MIN_DIST } };
      const sc = SkyFish.group ? SkyFish.group.parent : M3.camera.parent; const cam = M3.camera, T = (night) => SkyFish.tick({ scene: sc || window.scene, camera: cam, sky: null, night: night || 0, meshH: M3.meshH });
      // the scene: SkyFish builds on its first visible tick
      const scene = (SkyFish.group && SkyFish.group.parent) || null; out.sceneFound = !!scene;
      // virtual clock for the module (it reads performance.now)
      const t0 = performance.now(); let VT = t0; performance.now = () => VT; const step = (n, ms) => { for (let i = 0; i < n; i++) { VT += ms; SkyFish.tick({ scene, camera: cam, sky: null, night: 0, meshH: M3.meshH }); } };
      step(2, 33); out.info0 = SkyFish.info(); out.built = out.info0.built;
      // run 90 s of play at 30 fps, sampling
      const cp = cam.position; let maxAir = 0, maxLive = 0, minD = 1e9, leapsAt = SkyFish.info().leaps, bad = 0, nanN = 0, spec = {}, under = 0, aboveSeen = 0;
      for (let i = 0; i < 90 * 30; i++) { step(1, 33.3); const I = SkyFish.info(); maxAir = Math.max(maxAir, I.air); maxLive = Math.max(maxLive, I.live);
        if (i % 6 === 0) for (const m of SkyFish.group.children) { if (!m.visible || !/skyFish_/.test(m.name)) continue; const q = m.position; if (!isFinite(q.x + q.y + q.z)) nanN++; minD = Math.min(minD, Math.hypot(q.x - cp.x, q.y - cp.y, q.z - cp.z)); const tp = CreviceMist.topY(q.x, q.z); if (tp != null && q.y > tp + 20) aboveSeen++; if (tp != null && q.y < tp - 300) under++; } }
      const I = SkyFish.info(); out.leaps = I.leaps - leapsAt; out.maxAir = maxAir; out.maxLive = maxLive; out.minD = Math.round(minD); out.nanN = nanN; out.aboveSeen = aboveSeen; out.under = under;
      out.nodes = SkyFish.group.children.length; out.meshes0 = out.nodes;
      // the cap: force more than the pool
      SkyFish.force(20); step(30, 33.3); out.forcedAir = SkyFish.info().air;
      // hidden in a menu, on another tab, and on the map overview
      ui.modal = 'x'; step(2, 33); out.menuHidden = !SkyFish.group.visible && SkyFish.info().air === 0; ui.modal = null; step(2, 33); out.backShown = SkyFish.group.visible;
      const ov = M3.st.camOv; M3.st.camOv = null; step(2, 33); out.mapHidden = !SkyFish.group.visible; M3.st.camOv = ov; step(2, 33);
      // underground: the camera below the ground hides it
      const y0 = cam.position.y; cam.position.y = M3.meshH(cam.position.x, cam.position.z) - 50; for (let i = 0; i < 20; i++) step(1, 33); out.underHidden = !SkyFish.group.visible; cam.position.y = y0; for (let i = 0; i < 20; i++) step(1, 33); out.recovered = SkyFish.group.visible;
      // the ON flag
      SkyFish.setEnabled(false); step(3, 33); out.offHidden = !SkyFish.group.visible && SkyFish.info().air === 0 && SkyFish.enabled === false; SkyFish.setEnabled(true); step(3, 33); out.onAgain = SkyFish.group.visible && SkyFish.enabled === true;
      C.ON = false; step(3, 33); out.cfgOffHidden = !SkyFish.group.visible; C.ON = true; step(3, 33);
      // no per-frame allocation: the pooled objects are never replaced
      out.nodesAfter = SkyFish.group.children.length; out.infoEnd = SkyFish.info();
      return out;
    });
    console.log(JSON.stringify(R));
    ok(R.cfg.on === true && R.cfg.pool >= 3 && R.cfg.pool <= 6 && R.cfg.puffs >= 6 && R.cfg.species >= 4 && R.cfg.gap[0] >= 2, `SKYFISH_CFG: ON, pool ${R.cfg.pool} (3..6), ${R.cfg.puffs} puffs, ${R.cfg.species} species, gaps ${R.cfg.gap}`);
    ok(R.built && R.sceneFound, 'built once she is on her Explore view at the Hollow');
    ok(R.leaps >= 8, `${R.leaps} leaps in 90 s of play`);
    ok(R.maxAir >= 2 && R.maxAir <= R.cfg.pool, `staggered: up to ${R.maxAir} airborne at once, never over the pool cap ${R.cfg.pool}`);
    ok(R.forcedAir <= R.cfg.pool, `force(20) still capped: ${R.forcedAir} <= ${R.cfg.pool}`);
    ok(R.minD >= R.cfg.minDist * 0.8, `distant: nearest fish ${R.minD} wu from the camera (>= ${Math.round(R.cfg.minDist * 0.8)})`);
    ok(R.nanN === 0, 'no NaN positions');
    ok(R.aboveSeen > 0 && R.under === 0, `they leave the cloud top (${R.aboveSeen} samples above) and never wander far under it (${R.under})`);
    ok(R.maxLive <= R.cfg.puffs, `puffs pooled: ${R.maxLive} live at most of ${R.cfg.puffs}`);
    ok(R.nodesAfter === R.nodes && R.nodes === R.cfg.pool + R.cfg.puffs, `no objects created after the build (${R.nodes} -> ${R.nodesAfter} = pool + puffs)`);
    ok(R.menuHidden && R.backShown, 'hidden (and reset) while a menu is open, back after');
    ok(R.mapHidden, 'hidden on the map overview');
    ok(R.underHidden && R.recovered, 'hidden when the camera is underground, back above it');
    ok(R.offHidden && R.onAgain && R.cfgOffHidden, 'setEnabled(false) and SKYFISH_CFG.ON = false hide it; true brings it back');
    ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
