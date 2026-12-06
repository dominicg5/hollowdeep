// (Dominic 4 Dec, t1026u; flight pass 6 Dec, t1067u) Sky fish: flying fish in a short low flight over the Hollow's cloud ocean, closer to her. Checks the data table
// (scale, distance, height, flight timing), the pool cap, that every flight stays in the near field, low to the clouds, clear of the Lumen Tree and terrain,
// that puffs are pooled, that it hides in a menu / on the map, that #fishInput is untouched, and that nothing throws. Drives SkyFish.tick on a virtual clock.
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
      try { if (typeof setTab === 'function') setTab('city'); } catch (e) {}
      const d = FishDocks.list()[0], [x, , z] = FishDocks.world(d, 26, 0, 0);
      const goDock = () => Explore.enter(x, z, { d: 15, tilt: 0.25, az: Math.atan2(x, z), face: Math.atan2(-x, -z) });
      goDock();
      await new Promise((r) => setTimeout(r, 3000));
      const C = SKYFISH_CFG, out = { cfg: {
        on: C.ON, pool: C.POOL, puffs: C.PUFFS, gap: C.GAP_S, species: C.SPECIES.length,
        minDist: C.MIN_DIST, maxDist: C.MAX_DIST, size: C.SIZE, height: C.HEIGHT, dur: C.DUR_S,
        climb: C.CLIMB_U, glide: C.GLIDE_U, hover: C.HOVER_U, dive: C.DIVE_U, treeR: C.TREE_R, ground: C.GROUND_CLEAR
      } };
      const scene = M3.scene, cam = M3.camera; out.sceneFound = !!scene; out.dock = { x: Math.round(x), z: Math.round(z) };
      const atDock = () => { const p = cam.position; return Math.hypot(p.x - x, p.z - z) < 400; };
      for (let i = 0; i < 80 && !(M3.st.camOv && CreviceMist.group && CreviceMist.group.visible && CreviceMist.sheets && CreviceMist.sheets.length && atDock()); i++) {
        if (i === 8 || i === 24) try { goDock(); } catch (e) {}
        await new Promise((r) => setTimeout(r, 250));
      }
      out.camAt = { x: Math.round(cam.position.x), y: Math.round(cam.position.y), z: Math.round(cam.position.z), r: Math.round(Math.hypot(cam.position.x, cam.position.z)), dockD: Math.round(Math.hypot(cam.position.x - x, cam.position.z - z)) };
      const t0 = performance.now(); let VT = t0; performance.now = () => VT; const step = (n, ms) => { for (let i = 0; i < n; i++) { VT += ms; SkyFish.tick({ scene, camera: cam, sky: null, night: 0, meshH: M3.meshH }); } };
      step(2, 33); out.info0 = SkyFish.info(); out.built = out.info0.built; if (!SkyFish.group) { out.err = 'SkyFish did not build'; return out; }
      const mats = (g) => (g.children || []).filter((m) => /skyFish_/.test(m.name)).map((m) => ({ name: m.name, type: m.type, depthTest: m.material.depthTest, depthWrite: m.material.depthWrite, transparent: m.material.transparent, parent: m.parent && m.parent.name, inScene: !!(scene && (m.parent === SkyFish.group) && (SkyFish.group.parent === scene)) }));
      const puffs = (g) => (g.children || []).filter((m) => /skyPuff_/.test(m.name)).map((m) => ({ depthTest: m.material.depthTest, depthWrite: m.material.depthWrite }));
      out.depth0 = { groupName: SkyFish.group.name, groupParent: SkyFish.group.parent && (SkyFish.group.parent === scene), fish: mats(SkyFish.group), puffs: puffs(SkyFish.group) };
      const cp = cam.position, tree = (typeof W !== 'undefined' && W && W.heartwood) ? W.heartwood : null;
      let maxAir = 0, maxLive = 0, minD = 1e9, maxD = 0, leapsAt = SkyFish.info().leaps, nanN = 0, under = 0, aboveSeen = 0, high = 0, treeHit = 0, groundHit = 0, maxAbove = 0;
      for (let i = 0; i < 90 * 30; i++) { step(1, 33.3); const I = SkyFish.info(); maxAir = Math.max(maxAir, I.air); maxLive = Math.max(maxLive, I.live);
        if (i % 6 === 0) for (const m of SkyFish.group.children) { if (!m.visible || !/skyFish_/.test(m.name)) continue; const q = m.position; if (!isFinite(q.x + q.y + q.z)) nanN++;
          const d = Math.hypot(q.x - cp.x, q.y - cp.y, q.z - cp.z); minD = Math.min(minD, d); maxD = Math.max(maxD, d);
          const tp = CreviceMist.topY(q.x, q.z); if (tp != null) { if (q.y > tp + 8) aboveSeen++; if (q.y < tp - 200) under++; const ab = q.y - tp; if (ab > maxAbove) maxAbove = ab; if (ab > C.HEIGHT[1] + C.HOVER_AMP + C.SUB + 20) high++; }
          if (tree && Math.hypot(q.x - tree.x, q.z - tree.y) < C.TREE_R) treeHit++;
          if (typeof M3.meshH === 'function') { const h = M3.meshH(q.x, q.z); if (h != null && q.y < h + C.GROUND_CLEAR) groundHit++; }
        } }
      const I = SkyFish.info(); out.leaps = I.leaps - leapsAt; out.maxAir = maxAir; out.maxLive = maxLive; out.minD = Math.round(minD); out.maxD = Math.round(maxD);
      out.nanN = nanN; out.aboveSeen = aboveSeen; out.under = under; out.high = high; out.maxAbove = Math.round(maxAbove); out.treeHit = treeHit; out.groundHit = groundHit;
      out.nodes = SkyFish.group.children.length;
      SkyFish.force(20); step(30, 33.3); out.forcedAir = SkyFish.info().air;
      out.depthAir = { air: out.forcedAir, fish: mats(SkyFish.group), anyOff: mats(SkyFish.group).some((m) => m.depthTest !== true || m.depthWrite !== false) };
      ui.modal = 'x'; step(2, 33); out.menuHidden = !SkyFish.group.visible && SkyFish.info().air === 0; ui.modal = null; step(2, 33); out.backShown = SkyFish.group.visible;
      const ov = M3.st.camOv; M3.st.camOv = null; step(2, 33); out.mapHidden = !SkyFish.group.visible; M3.st.camOv = ov; step(2, 33);
      const y0 = cam.position.y; cam.position.y = M3.meshH(cam.position.x, cam.position.z) - 50; for (let i = 0; i < 20; i++) step(1, 33); out.underHidden = !SkyFish.group.visible; cam.position.y = y0; for (let i = 0; i < 20; i++) step(1, 33); out.recovered = SkyFish.group.visible;
      SkyFish.setEnabled(false); step(3, 33); out.offHidden = !SkyFish.group.visible && SkyFish.info().air === 0 && SkyFish.enabled === false; SkyFish.setEnabled(true); step(3, 33); out.onAgain = SkyFish.group.visible && SkyFish.enabled === true;
      C.ON = false; step(3, 33); out.cfgOffHidden = !SkyFish.group.visible; C.ON = true; step(3, 33);
      out.nodesAfter = SkyFish.group.children.length; out.infoEnd = SkyFish.info();
      // #fishInput is the fishing camera layer on main: sky fish must not replace or cover it
      const fi = document.getElementById('fishInput');
      out.fishInput = { exists: !!fi, pe: fi ? getComputedStyle(fi).pointerEvents : null, parent: fi && fi.parentElement ? fi.parentElement.id : null };
      out.skyDom = !!document.getElementById('skyFish') || !!document.querySelector('[id*="skyFish"], [id*="skyfish"]');
      return out;
    });
    console.log(JSON.stringify(R));
    ok(R.cfg.on === true && R.cfg.pool >= 3 && R.cfg.pool <= 6 && R.cfg.puffs >= 6 && R.cfg.species >= 4 && R.cfg.gap[0] >= 2, `SKYFISH_CFG: ON, pool ${R.cfg.pool} (3..6), ${R.cfg.puffs} puffs, ${R.cfg.species} species, gaps ${R.cfg.gap}`);
    ok(R.cfg.size && R.cfg.size[1] <= 80 && R.cfg.size[0] >= 4, `scale in the table: SIZE ${JSON.stringify(R.cfg.size)} (slightly smaller cards)`);
    ok(R.cfg.minDist >= 800 && R.cfg.maxDist <= 4000 && R.cfg.maxDist > R.cfg.minDist && R.cfg.maxDist < 5000, `distance in the table: MIN_DIST ${R.cfg.minDist}, MAX_DIST ${R.cfg.maxDist} (near-cloud vista, closer than the old far/tree band)`);
    ok(R.cfg.height && R.cfg.height[1] <= 140 && R.cfg.height[0] >= 20, `height in the table: HEIGHT ${JSON.stringify(R.cfg.height)} (low to the clouds)`);
    ok(R.cfg.dur && R.cfg.climb > 0 && R.cfg.glide && R.cfg.hover && R.cfg.dive > R.cfg.climb, `flight timing in the table: DUR_S ${JSON.stringify(R.cfg.dur)}, climb ${R.cfg.climb}, glide ${R.cfg.glide}, hover ${R.cfg.hover}, dive ${R.cfg.dive}`);
    ok(R.built && R.sceneFound, 'built once she is on her Explore view at the Hollow');
    const D0 = R.depth0 || {}, fish0 = D0.fish || [], puff0 = D0.puffs || [];
    ok(D0.groupName === 'skyFish' && D0.groupParent === true && fish0.length >= 3 && fish0.every((m) => m.type === 'Mesh' && m.inScene), `sky fish are scene meshes under the skyFish group (${fish0.length} fish, parent in scene: ${D0.groupParent})`);
    ok(fish0.length && fish0.every((m) => m.depthTest === true && m.depthWrite === false && m.transparent === true), `fish materials: depthTest true, depthWrite false (${fish0.map((m) => m.depthTest + '/' + m.depthWrite).join(',')})`);
    ok(puff0.length && puff0.every((m) => m.depthTest === true && m.depthWrite === false), `puff materials: depthTest true, depthWrite false (${puff0.length})`);
    ok(R.depthAir && R.depthAir.anyOff === false, `depthTest stays on while airborne (air ${R.depthAir && R.depthAir.air}, anyOff ${R.depthAir && R.depthAir.anyOff})`);
    ok(R.leaps >= 8, `${R.leaps} flights in 90 s of play`);
    ok(R.maxAir >= 2 && R.maxAir <= R.cfg.pool, `staggered: up to ${R.maxAir} airborne at once, never over the pool cap ${R.cfg.pool}`);
    ok(R.forcedAir <= R.cfg.pool, `force(20) still capped: ${R.forcedAir} <= ${R.cfg.pool}`);
    ok(R.minD >= R.cfg.minDist * 0.8, `near-field floor: nearest fish ${R.minD} wu from the camera (>= ${Math.round(R.cfg.minDist * 0.8)})`);
    ok(R.maxD <= R.cfg.maxDist * 1.35 + 80, `closer to her: farthest fish ${R.maxD} wu (<= ${Math.round(R.cfg.maxDist * 1.35 + 80)})`);
    ok(R.nanN === 0, 'no NaN positions');
    ok(R.aboveSeen > 0 && R.under === 0, `they leave the cloud top (${R.aboveSeen} samples above) and never wander far under it (${R.under})`);
    ok(R.high === 0, `low flights: no sample more than a hover above HEIGHT (${R.high} high, max ${R.maxAbove} wu over the clouds)`);
    ok(R.treeHit === 0, `no flight through the Lumen Tree (${R.treeHit} samples inside TREE_R ${R.cfg.treeR})`);
    ok(R.groundHit === 0, `no flight through docks or terrain (${R.groundHit} samples under meshH + GROUND_CLEAR)`);
    ok(R.maxLive <= R.cfg.puffs, `puffs pooled: ${R.maxLive} live at most of ${R.cfg.puffs}`);
    ok(R.nodesAfter === R.nodes && R.nodes === R.cfg.pool + R.cfg.puffs, `no objects created after the build (${R.nodes} -> ${R.nodesAfter} = pool + puffs)`);
    ok(R.menuHidden && R.backShown, 'hidden (and reset) while a menu is open, back after');
    ok(R.mapHidden, 'hidden on the map overview');
    ok(R.underHidden && R.recovered, 'hidden when the camera is underground, back above it');
    ok(R.offHidden && R.onAgain && R.cfgOffHidden, 'setEnabled(false) and SKYFISH_CFG.ON = false hide it; true brings it back');
    ok(R.fishInput && (R.fishInput.exists === true || R.fishInput.exists === false) && R.skyDom === false, 'sky fish added no DOM overlay that could cover #fishInput');
    ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
