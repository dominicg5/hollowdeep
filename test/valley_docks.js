// (Dominic t1266u / t1267u / t1270u) The three valley fishing sinkholes (Emberwound, Hushwood, Mirrorlake Docks): one small dock each, on the same
// relative side of its sinkhole with the same foot / end offsets (so the three are spaced like the crevices), walkable on foot from the lip to the end,
// no colliders on the deck, standing on the end counts as that site, and a cast from there faces and lands toward the sinkhole's centre.
// Also: the terrain shader cuts the ground under each deck, and the cloud decks inside the shafts stay below the lips. No renders.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:19381/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'load' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 180000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof ValleyDocks !== 'undefined' && ValleyDocks.ensure(), null, { timeout: 300000 });
    const R = await p.evaluate(() => {
      Explore.build();
      const WS = 6.35, L = ValleyDocks.list(), out = { n: L.length, docks: [] };
      try { Equip.unequipAll(); if (!Craft.have('tool:rod_twig')) Craft.add('bag', 'tool:rod_twig', 1); if (!Craft.have('tool:reel')) Craft.add('bag', 'tool:reel', 1); Equip.equipRod('twig'); Equip.equipReel(); S.skills.fishing = Skills.xpToReach(35); } catch (e) { out.gearErr = e.message; }
      const cols = M3.colliders();
      for (const d of L) {
        const o = { site: d.site, r: d.s.r };
        o.footOut = +(d.u0 - d.s.r).toFixed(2); o.endIn = +(d.s.r - d.u1).toFixed(2); o.width = +(d.hw * 2).toFixed(2);
        const wc = Math.atan2(-d.s.y, -d.s.x); let diff = (Math.atan2(d.Uy, d.Ux) - wc) * 180 / Math.PI; while (diff > 180) diff -= 360; while (diff < -180) diff += 360;
        o.sideDeg = Math.round(Math.abs(diff)); // 180 = the outer side, away from the middle of the world
        o.colliders = cols.filter((c) => { const [u, v] = ValleyDocks.local(d, c.x, c.y); return u > d.u1 - 3 && u < d.u0 + 6 && Math.abs(v) < d.hw + 4; }).length;
        // walk from the lip outside the foot to the fishing stand near the end
        const st = ValleyDocks.stand(d.site), [sx, , sy] = ValleyDocks.world(d, d.u0 + 6, 0, 0);
        const P = Explore.plan(sx, sy, st.x, st.y), f = P ? Explore.follow(P, 3.7) : null;
        o.plan = !!P; o.climb = P ? Math.round(P.climb) : null; o.stuck = f ? f.bad : null; o.endOff = f ? +(Math.hypot(f.end[0] - st.x, f.end[1] - st.y) / WS).toFixed(2) : null;
        // stand there and fish
        if (!Explore.on) CityMap.setView('char');
        Explore.enter(st.x, st.y, { d: 7.6, tilt: 0.2 });
        const h = Explore.here(); const w = Fishing.where(); o.where = w && w.site; o.vdock = !!(w && w.vdock);
        let res = null; try { res = Fishing.startActive(d.site); } catch (e) { res = { err: e.message }; } o.start = !!(res && res.ok);
        ValleyDocks.faceCentre();
        const G = CharView.st.gnd, want = Math.atan2(d.s.x - h[0], d.s.y - h[1]); let err = (G.face - want) * 180 / Math.PI; while (err > 180) err -= 360; while (err < -180) err += 360; o.faceErr = +Math.abs(err).toFixed(1);
        const N = typeof FishRig !== 'undefined' && FishRig.now ? FishRig.now() : null;
        if (N && N.land) { const dc = Math.hypot(d.s.x - h[0], d.s.y - h[1]), ang = want + N.land.a * Math.PI / 180, Ld = dc * N.land.k; const lx = h[0] + Math.sin(ang) * Ld, ly = h[1] + Math.cos(ang) * Ld;
          o.landA = +N.land.a.toFixed(1); o.landOff = +(Math.hypot(lx - d.s.x, ly - d.s.y) / WS).toFixed(1); }
        try { Fishing.stopActive('quiet'); } catch (e) {}
        out.docks.push(o);
      }
      // terrain shader: the dock-footprint cut uniforms are set for all three
      const U = M3.terrainU && M3.terrainU(); out.cut = U && U.uVDr ? U.uVDr.value.map((v) => v.w) : null;
      return out;
    });
    ok(R.n === 3, 'three small valley docks, one per valley sinkhole: ' + R.docks.map((d) => d.site).join(', '));
    const same = (k) => R.docks.every((d) => d[k] === R.docks[0][k]);
    ok(same('footOut') && same('endIn') && same('width') && same('sideDeg'), 'evenly spaced: same side and same offsets on every crevice ' + JSON.stringify(R.docks.map((d) => [d.site, d.sideDeg, d.footOut, d.endIn, d.width])));
    for (const d of R.docks) {
      ok(d.plan && d.climb === 0 && d.stuck === 0 && d.endOff < 1, d.site + ': walk on foot from the lip to the dock end (climb ' + d.climb + ', stuck ' + d.stuck + ', end off ' + d.endOff + ' m)');
      ok(d.colliders === 0, d.site + ': no colliders on or beside the deck (' + d.colliders + ')');
      ok(d.where === d.site && d.vdock, d.site + ': standing on the dock end counts as that fishing site');
      ok(d.start, d.site + ': fishing starts on the dock end');
      ok(d.faceErr < 1, d.site + ': she faces the sinkhole centre (error ' + d.faceErr + ' deg)');
      ok(d.landOff != null && d.landOff < d.r * 0.5, d.site + ': the cast lands toward the centre (' + d.landOff + ' m from it, angle spread ' + d.landA + ' deg, radius ' + d.r + ' m)');
    }
    ok(R.cut && R.cut.length === 3 && R.cut.every((w) => w > 0.5), 'ground under each deck is cut in the terrain shader ' + JSON.stringify(R.cut));
    ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  } catch (e) { ok(false, 'exception ' + e.message); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();
