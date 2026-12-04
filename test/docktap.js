// (Dominic 4 Dec, t1027: "I can't seem to tap on the dock to walk on it") Real touch taps on every walkable part of all three fishing docks (apron, walkway, wide stair,
// main deck, side stair, lower deck), from the bank and from on the dock: each tap must send her there along the docks, and she must arrive (waits on the arrival event,
// Explore.EX.arrived, never a fixed delay). A tap past a deck's edge over the drop must not take her off the planks. Also logs where the old terrain-only ray sent the tap.
// Optional still: SHOT=path writes one picture of her on the lower deck after a tap.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const PARTS = [['apron', -16, 0], ['walk', 0, 0], ['stair', 15, 0.8], ['main', 23, 1.2], ['side', 23.8, 7], ['low', 24, 12.5]];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('crash', () => console.log('PAGE CRASHED at ' + new Date().toTimeString().slice(0, 8))); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'load' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof FishDocks !== 'undefined' && FishDocks.ensure() && typeof Explore !== 'undefined' && Explore.on && CharView.st.gnd, null, { timeout: 400000 });
    await p.evaluate(() => {
      Explore.build();
      { const t0 = Explore.tap; Explore.tap = function (sx, sy) { window.__tapAt = [Math.round(sx), Math.round(sy)]; return t0.apply(this, arguments); }; }
      const WS = DOCKS_CFG.M;
      // a real tap there reaches the game's touch layer (the map's input canvas over the 3D canvas)
      window.__canvas = (el) => !!el && (el === M3.renderer.domElement || el.id === 'cityCanvas');
      // M3.project gives canvas pixels; the 3D canvas sits below the top bar, so a finger goes at canvas + its offset
      window.__off = () => { const r = M3.renderer.domElement.getBoundingClientRect(); return [r.left, r.top]; }; window.__at = (x, y) => { const o = __off(); return document.elementFromPoint(x + o[0], y + o[1]); };
      // which part (with slack, m) a world point lies on
      window.__partAt = (d, x, z, sl) => { const [u, v] = FishDocks.local(d, x, z); for (const P of DOCKS_CFG.PARTS) if (u >= P.u[0] - sl && u <= P.u[1] + sl && v >= P.v[0] - sl && v <= P.v[1] + sl) return P.id; return null; };
      window.__put = (k, u, v) => { const d = FishDocks.list()[k], [x, , z] = FishDocks.world(d, u, v, 0); Explore.enter(x, z); for (let i = 0; i < 4; i++) Explore.tick(1 / 30); };
      // swing the camera until the target point is on screen, over the canvas, and not hidden behind terrain; return its screen point
      window.__aim = (k, u, v) => { const d = FishDocks.list()[k], [x, y, z] = FishDocks.world(d, u, v, FishDocks.localH(u, v, 0)), E = Explore.EX, el = M3.renderer.domElement; let best = null;
        for (const [dz, tl] of [[7.6, 0.2], [12, 0.2], [18, 0.25], [25, 0.3], [18, 0.6], [28, 0.8], [36, 1.0]]) for (let a = 0; a < 32; a++) { E.d = dz; E.tilt = tl; E.az = a * Math.PI / 16; for (let i = 0; i < 2; i++) Explore.tick(1 / 30); M3.place(CityMap.cam, 'keep');
          const q = M3.project(x, z, y, true); if (q[0] < 40 || q[0] > innerWidth - 40 || q[1] < 40 || q[1] > innerHeight * 0.75) continue; const top = __at(q[0], q[1]); if (!__canvas(top)) continue;
          const g = M3.unproject(q[0], q[1], true), cp = M3.camera.position, dT = Math.hypot(cp.x - x, cp.y - y, cp.z - z), dG = Math.hypot(cp.x - g[0], cp.y - M3.meshH(g[0], g[1]), cp.z - g[1]); if (dG < dT - WS * 0.5) continue; /* terrain in front of it */ const nw0 = M3.unproject(q[0], q[1]); if (Math.hypot(nw0[0] - x, nw0[1] - z) > WS * 0.6) continue; /* another plank in front of it (the main deck hides most of the side stair from some angles) */
          const sc = Math.abs(q[0] - innerWidth / 2) + Math.abs(q[1] - innerHeight * 0.45) + dz * 4; if (!best || sc < best.sc) best = { sc, dz, tl, az: E.az, q }; }
        if (!best) return null; E.d = best.dz; E.tilt = best.tl; E.az = best.az; for (let i = 0; i < 10; i++) Explore.tick(1 / 30); M3.render(0, CityMap.cam); const q = M3.project(x, z, y, true);
        const g = M3.unproject(q[0], q[1], true), h = Explore.here(), P = Explore.plan(h[0], h[1], g[0], g[1]);
        const nw = M3.unproject(q[0], q[1]); window.__cam0 = M3.camera.position.toArray(); window.__tapAt = null;
        return { sx: q[0] + __off()[0], sy: q[1] + __off()[1], x, z, n0: Explore.EX.arrived || 0, newOff: +(Math.hypot(nw[0] - x, nw[1] - z) / WS).toFixed(2), oldOff: +(Math.hypot(g[0] - x, g[1] - z) / WS).toFixed(1), oldGoal: P ? +(Math.hypot(P.goal[0] - x, P.goal[1] - z) / WS).toFixed(1) : null }; };
      // after the tap: her goal, route and arrival
      window.__after = (k, T) => { const d = FishDocks.list()[k], G = CharView.st.gnd, R = Explore.EX.route, h = Explore.here(); let over = 0; if (R) for (let i = 0; i + 1 < R.pts.length; i++) { const a = R.pts[i], c = R.pts[i + 1]; for (let s = 0; s <= 4; s++) { const px = a[0] + (c[0] - a[0]) * s / 4, py = a[1] + (c[1] - a[1]) * s / 4; if (FishDocks.deckAt(px, py) == null && M3.meshH(px, py) < d.h0 - WS * 4) over++; } }
        return { arrived: (Explore.EX.arrived || 0) > T.n0, goal: !!(G && G.goal), off: +(Math.hypot(h[0] - T.x, h[1] - T.z) / WS).toFixed(2), on: FishDocks.deckAt(h[0], h[1]) != null, ground: M3.meshH(h[0], h[1]) > d.h0 - WS * 4, part: __partAt(d, h[0], h[1], 0.4), over, snapped: R ? !!R.snapped : null }; };
    });
    // step the game in the page until her arrival event fires (or the walk ends): the loaded test box draws a frame only every few seconds, so the
    // simulation is advanced here at 30 steps per game second, up to 160 game seconds, instead of waiting on wall-clock frames
    const walk = async (n0) => { for (let c = 0; c < 16; c++) { const done = await p.evaluate((n0) => { for (let i = 0; i < 300; i++) { if ((Explore.EX.arrived || 0) > n0 || !CharView.st.gnd.goal) return true; Explore.tick(1 / 30); } return false; }, n0); if (done) return true; } return false; };
    const tap = async (k, u, v) => { const T = await p.evaluate(([k, u, v]) => __aim(k, u, v), [k, u, v]); if (!T) return { aim: false }; await p.touchscreen.tap(T.sx, T.sy);
      const dbg = await p.evaluate((T) => { const R = Explore.EX.route, c = M3.camera.position.toArray(); return { tapAt: window.__tapAt, camMove: +Math.hypot(c[0] - __cam0[0], c[1] - __cam0[1], c[2] - __cam0[2]).toFixed(1), goalOff: R ? +(Math.hypot(R.goal[0] - T.x, R.goal[1] - T.z) / DOCKS_CFG.M).toFixed(2) : null }; }, T);
      const went = await p.evaluate(() => !!(CharView.st.gnd && CharView.st.gnd.goal));
      if (went) await walk(T.n0);
      return Object.assign({ aim: true, went, newOff: T.newOff, oldOff: T.oldOff, oldGoal: T.oldGoal, dbg }, await p.evaluate(([k, T]) => __after(k, T), [k, T])); };
    const res = [];
    for (let k = 0; k < 3; k++) {
      // from the bank: a tap on each part (she is put back on the bank before each)
      for (const [id, u, v] of PARTS) { await p.evaluate(([k]) => __put(k, -28, 0), [k]); const r = await tap(k, u, v); res.push(Object.assign({ k, from: 'bank', id }, r)); console.log(JSON.stringify(res[res.length - 1])); }
      // on the dock: hop part to part, outward and back to the apron
      await p.evaluate(([k]) => __put(k, -10, 0), [k]);
      for (const [id, u, v] of [PARTS[2], PARTS[3], PARTS[4], PARTS[5], PARTS[3], PARTS[1], PARTS[0]]) { const r = await tap(k, u, v); res.push(Object.assign({ k, from: 'dock', id }, r)); console.log(JSON.stringify(res[res.length - 1])); }
      // past the lower deck's far edge, over the drop: she must stay on the planks
      await p.evaluate(([k]) => __put(k, 24, 12.5), [k]); { const T = await p.evaluate(([k]) => { const d = FishDocks.list()[k], [x, , z] = FishDocks.world(d, 24, 18, 0.3), E = Explore.EX; let best = null;
          for (const [dz, tl] of [[7.6, 0.2], [12, 0.25], [18, 0.3]]) for (let a = 0; a < 32; a++) { E.d = dz; E.tilt = tl; E.az = a * Math.PI / 16; Explore.tick(1 / 30); Explore.tick(1 / 30); M3.place(CityMap.cam, 'keep'); const q = M3.project(x, z, d.h0 + 0.3 * DOCKS_CFG.M, true); if (q[0] < 40 || q[0] > innerWidth - 40 || q[1] < 60 || q[1] > innerHeight * 0.8 || !__canvas(__at(q[0], q[1]))) continue; const sc = Math.abs(q[0] - innerWidth / 2) + Math.abs(q[1] - innerHeight * 0.45) + dz * 4; if (!best || sc < best.sc) best = { sc, az: E.az, dz, tl }; }
          if (!best) return null; E.az = best.az; E.d = best.dz; E.tilt = best.tl; for (let i = 0; i < 10; i++) Explore.tick(1 / 30); M3.render(0, CityMap.cam); const q = M3.project(x, z, d.h0 + 0.3 * DOCKS_CFG.M, true); return { sx: q[0] + __off()[0], sy: q[1] + __off()[1], x, z, n0: Explore.EX.arrived || 0 }; }, [k]);
        if (T) { await p.touchscreen.tap(T.sx, T.sy); await walk(T.n0); }
        const r = T ? await p.evaluate(([k, T]) => __after(k, T), [k, T]) : null; res.push({ k, from: 'dock', id: 'pastEdge', aim: !!T, edge: true, on: r && r.on, ground: r && r.ground, part: r && r.part }); console.log(JSON.stringify(res[res.length - 1])); }
    }
    let shot = null; if (process.env.SHOT) { await p.evaluate(() => __put(0, -28, 0)); const r = await tap(0, 24, 12.5); shot = r; await p.evaluate(() => { const E = Explore.EX; E.d = 7.6; E.tilt = 0.35; for (let i = 0; i < 4; i++) Explore.tick(1 / 30); M3.render(0, CityMap.cam); }); await p.screenshot({ path: process.env.SHOT, type: 'jpeg', quality: 85 }); }
    const taps = res.filter((r) => !r.edge), bad = taps.filter((r) => !r.aim || !r.went || !r.arrived || !r.on || r.part !== r.id || r.off > 2.6 || r.over || r.snapped);
    ok(taps.length === 39, 'tapped every part on all three docks: ' + taps.length + ' taps (18 from the bank, 21 on the dock)');
    ok(bad.length === 0, 'every tap on a deck, stair or apron walks her there along the docks and she arrives on that part' + (bad.length ? ' - bad: ' + bad.map((r) => JSON.stringify(r)).join(' ') : ''));
    const oldMiss = res.filter((r) => r.from === 'bank' && r.oldOff != null && r.id !== 'apron' && r.oldOff > 3).length; console.log('old terrain-only ray: ' + oldMiss + ' of 15 over-the-drop bank taps landed > 3 m off the tapped plank (max ' + Math.max(...res.filter((r) => r.oldOff != null).map((r) => r.oldOff)) + ' m)');
    const edges = res.filter((r) => r.edge); ok(edges.length === 3 && edges.every((r) => r.aim && (r.on || r.ground)), 'a tap past the lower deck\'s edge over the drop never puts her off the planks into the drop (' + edges.map((r) => r.part || (r.ground ? 'rim ground' : 'AIR')).join(', ') + ')');
    if (shot) ok(shot.arrived && shot.part === 'low', 'still: she stands on the lower deck after a tap (' + process.env.SHOT + ')');
    ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
