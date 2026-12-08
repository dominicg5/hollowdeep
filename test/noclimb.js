// (Dominic t1261u / t1262u / t1264u / t1273u) "climbing should no longer be a thing and no area should require climbing anymore"; "The slopes should be walkable"; "there needs to be stone
// stairs leading up to the anvil mountain for Theus because climbing won't be possible"; "As Mosby approaches the Theus volcano he has to levitate to get through the area. I would just flatten
// that area more for him to walk on the ground". Cause: the nav grid had a "climb" class (slope 0.62..3.0) along the Lumen Tree front ramps and plateau lip; walking onto one started the wall-climb
// state (G.exC / the climb animation). Now: (1) no climb-class cell exists, nothing starts a climb; (2) the Lumen front is walked down; (3) the stone stair is the way up the anvil mountain: base ->
// Theus -> base on foot (walk + tap-to-walk), never a climb state; (4) along Mosby's route past the volcano his body-lift is ~0 (feet and belly on the ground).
// SHOT=dir writes the three stills (Lumen slope, Theus stairs, Mosby on the volcano approach), 390x844 DPR2.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOT = process.env.SHOT || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    const shot = async (n) => { if (!SHOT) return; require('fs').mkdirSync(SHOT, { recursive: true }); await p.waitForFunction(() => { const l = document.getElementById('cityLoader'), bt = document.getElementById('hdBoot'); return (!l || l.classList.contains('hidden')) && (!bt || !bt.classList.contains('on') || bt.classList.contains('out')); }, null, { timeout: 120000 }).catch(() => {}); await p.waitForTimeout(800); await p.screenshot({ path: SHOT + '/' + n + '.png', timeout: 180000 }); console.log('shot ' + n); };
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'load' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} try { FirstGoal.dismiss(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof Explore !== 'undefined' && Explore.on && CharView.st.gnd && typeof FORGE !== 'undefined' && FORGE.M && FORGE.M.built, null, { timeout: 400000 });
    await p.evaluate(() => {
      window.__st = () => { const G = CharView.st.gnd; return !!(G && G.exC) || !!(CharView.an && CharView.an.act === 'climb'); };
      // walk to (x, y) with Explore.goTo and tick; returns { ok, climb (ticks in a climb state), ticks, end, d (m from the goal), maxUp, minUp }
      window.__walk = (x, y, max, stopAt) => { const WS = Explore.WS, P = Explore.goTo(x, y); if (!P) return { ok: false, why: 'no route' }; const gx = P.pts[P.pts.length - 1][0], gy = P.pts[P.pts.length - 1][1]; let n = 0, climb = 0, near = 0; const STn = window.__stairNear;
        while (n++ < max) { Explore.tick(1 / 30); if (window.__st()) climb++; const h = Explore.here(); if (STn) { const q = STn(h[0], h[1]); if (q && q.d < FORGE.ST.core) near++; } if (stopAt && Math.hypot(h[0] - stopAt[0], h[1] - stopAt[1]) < WS * 3) break; if (Math.hypot(h[0] - gx, h[1] - gy) < WS * 1.2) break; }
        const h = Explore.here(); return { ok: true, climb, ticks: n, end: h.map(Math.round), d: Math.hypot(h[0] - gx, h[1] - gy) / WS, near, len: P.len }; };
      // a wide, high Explore view: d metres out, tilt, swung round (aim) to put the world point (tx, ty), up units over it, on screen
      window.__view = (d, tilt, tx, ty, up) => { Explore.zoom(0.05); Explore.zoom(60 / d); Explore.orbit(0, -2000); Explore.orbit(0, (tilt + 0.5) / 0.004); Explore.tick(0); const r = Explore.aim(tx, ty, up); for (let i = 0; i < 3; i++) Explore.tick(1 / 30); return r; };
      // direct camera: look at world point (tx, ty, up) from dist units away, elevation el (rad), azimuth az; kept by wrapping Explore.tick (the follow camera rewrites camOv every frame)
      window.__direct = (tx, ty, up, dist, el, az) => { const ty3 = M3.meshH(tx, ty) + up; const P = new THREE.Vector3(tx + Math.sin(az) * Math.cos(el) * dist, ty3 + Math.sin(el) * dist, ty + Math.cos(az) * Math.cos(el) * dist);
        window.__forceCam = { P, L: new THREE.Vector3(tx, ty3, ty), D: 400, near: 1.2, far: 60000, fov: 50 };
        if (!Explore.tick.__wrapped) { const o = Explore.tick; const w = function (dt) { o.call(this, dt); if (window.__forceCam) M3.st.camOv = window.__forceCam; }; w.__wrapped = true; Explore.tick = w; }
        for (let i = 0; i < 2; i++) Explore.tick(1 / 30); try { M3.place(CityMap.cam, 'keep'); } catch (e) {} };
      window.__stairMid = (i) => { const P = FORGE.stairPath().P[i]; return FORGE.wld(P[0], P[1]); };
      window.__stairNear = (x, y) => { const [X, Y] = FORGE.loc(x, y); return FORGE.stairNear(X, Y); };
    });
    // ---- 1. no climb-class ground anywhere (sampled over the whole nav region), no trigger
    const c1 = await p.evaluate(() => { Explore.build(); let n2 = 0, n = 0; for (let x = -9000; x <= 16000; x += 40) for (let y = -9000; y <= 16000; y += 40) { n++; if (Explore.clsAt(x, y) === 2) n2++; } return { n, n2 }; });
    ok(c1.n2 === 0, 'no climb-class (2) ground in ' + c1.n + ' samples: ' + c1.n2);
    // ---- 2. walk down the front of the Lumen Tree area (door -> the ground below the Grand ramps), several lines
    const T = await p.evaluate(() => { const T = W.heartwood; return { x: T.x, y: T.y, o: T.in + Math.PI }; });
    const P = (d, s) => { const ux = Math.cos(T.o), uy = Math.sin(T.o); return [T.x + ux * d - uy * s, T.y + uy * d + ux * s]; };
    for (const [d, s, nm] of [[3500, 0, 'straight out'], [3500, -600, 'left'], [3500, 600, 'right'], [4200, 0, 'far'], [3000, -1000, 'edge']]) {
      const door = P(1400, 0), tg = P(d, s);
      const r = await p.evaluate(([dx, dy, tx, ty]) => { Explore.enter(dx, dy); for (let i = 0; i < 3; i++) Explore.tick(1 / 30); return window.__walk(tx, ty, 16000); }, [door[0], door[1], tg[0], tg[1]]);
      ok(r.ok && r.climb === 0 && r.d < 1.5, `Lumen front, ${nm}: walked ${r.ticks} ticks to ${r.d && r.d.toFixed(1)} m from the goal, climb ticks ${r.climb}`);
    }
    {
      const door = P(1400, 0), mid = P(2500, 300), tg = P(3500, 300);
      const r = await p.evaluate(([dx, dy, mx, my, tx, ty]) => { Explore.enter(dx, dy); for (let i = 0; i < 3; i++) Explore.tick(1 / 30); return window.__walk(tx, ty, 16000, [mx, my]); }, [door[0], door[1], mid[0], mid[1], tg[0], tg[1]]);
      ok(r.climb === 0, 'Lumen front still: walker half way down the front, no climb ticks (' + r.climb + ')'); await p.evaluate(([ax, ay]) => window.__view(30, 0.4, ax, ay, 60), [tg[0] * 0.15 + mid[0] * 0.85, tg[1] * 0.15 + mid[1] * 0.85]); await shot('lumen_slope');
    }
    // ---- 3. the anvil mountain stair: base -> Theus -> base on foot; then tap-to-walk onto a tread
    const A = await p.evaluate(() => { const top = FORGE.wld(104, 0), s0 = FORGE.stairPath().P[0], s1 = FORGE.wld(s0[0], s0[1]); return { top, base: [s1[0] - 500, s1[1]], n: FORGE.M.stairN, L: FORGE.stairPath().L, meshes: FORGE.M.stairs && FORGE.M.stairs.count }; });
    const bur = await p.evaluate(() => { const P = FORGE.stairPath().P; let hi = 0, lo = 0, mx = 0, n = 0; for (let i = 6; i < P.length - 2; i++) { const w = FORGE.wld(P[i][0], P[i][1]), top = FORGE.HB + FORGE.U * P[i][2] + 0.15, g = M3.meshH(w[0], w[1]), d = g - top; n++; if (d > 1.5) hi++; if (d < -3) lo++; mx = Math.max(mx, Math.abs(d)); } return { n, buried: hi, floating: lo, maxOff: mx }; });
    ok(bur.buried <= bur.n * 0.1 && bur.floating <= bur.n * 0.1, 'treads sit on the ramp: ' + bur.buried + ' buried, ' + bur.floating + ' floating of ' + bur.n + ' (max off ' + bur.maxOff.toFixed(1) + ' u)');
    ok(A.n > 100, 'stone stair built: ' + A.n + ' treads, ' + A.L.toFixed(0) + ' m of flight (design)');
    const up = await p.evaluate(([bx, by, tx, ty]) => { Explore.enter(bx, by); for (let i = 0; i < 3; i++) Explore.tick(1 / 30); const r = window.__walk(tx, ty, 20000), h = Explore.here(); r.onAnvil = Theus.onAnvil(h[0], h[1]); r.z = M3.meshH(h[0], h[1]); return r; }, [A.base[0], A.base[1], A.top[0], A.top[1]]);
    ok(up.ok && up.climb === 0 && up.d < 1.5 && up.onAnvil, `base -> Theus on foot: ${up.ticks} ticks, ended ${up.d && up.d.toFixed(1)} m from Theus's spot, on the anvil ${up.onAnvil}, climb ticks ${up.climb}, ${up.near} ticks on the stair`);
    ok(up.near > 150, 'the walk to the top uses the stair (' + up.near + ' ticks on it)');
    await p.evaluate(() => { let th = null; M3.scene.traverse((n) => { if (n.name === 'theusGlb' && !th) th = n; }); if (!th) return; const v = new THREE.Vector3(); th.getWorldPosition(v); window.__thp = [v.x, v.z, v.y]; const h = Explore.here(); window.__th = { d: Math.hypot(v.x - h[0], v.z - h[1]) / Explore.WS, y: v.y }; window.__view(14, 0.15, v.x, v.z, 250); });
    console.log('Theus from the top spot (m):', JSON.stringify(await p.evaluate(() => window.__th))); await shot('theus_top');
    const dn = await p.evaluate(([bx, by]) => { const r = window.__walk(bx, by, 20000); const h = Explore.here(); r.onAnvil = Theus.onAnvil(h[0], h[1]); return r; }, [A.base[0], A.base[1]]);
    ok(dn.ok && dn.climb === 0 && dn.d < 1.5 && !dn.onAnvil && dn.near > 150, `Theus -> base on foot: ${dn.ticks} ticks, ${dn.d && dn.d.toFixed(1)} m from the goal, climb ticks ${dn.climb}, ${dn.near} ticks on the stair`);
    // tap-to-walk: a finger on a tread half way up the flight (camera behind the base of the flight, looking up it)
    const tp = await p.evaluate(([bx, by]) => { Explore.enter(bx, by); for (let i = 0; i < 3; i++) Explore.tick(1 / 30); const P = FORGE.stairPath().P, WS = Explore.WS, q = P[60], w = FORGE.wld(q[0], q[1]), a = P[10], wa = FORGE.wld(a[0], a[1]), z = M3.meshH(w[0], w[1]);
      const cam = [wa[0] + (wa[0] - w[0]) * 0.8, wa[1] + (wa[1] - w[1]) * 0.8]; 
      const s = M3.project(w[0], w[1], 0), pg = Explore.pickGround(s[0], s[1]), o = { screen: s.map(Math.round), pick: pg && pg.map(Math.round), want: w.map(Math.round), dM: pg ? Math.hypot(pg[0] - w[0], pg[1] - w[1]) / WS : null };
      if (pg) { const r = window.__walk(pg[0], pg[1], 12000); o.walk = r; } const t0 = FORGE.stairPath().P[100], w0 = FORGE.wld(t0[0], t0[1]); window.__view(30, 0.55, w0[0], w0[1], 60); return o; }, [A.base[0], A.base[1]]);
    ok(tp.pick && tp.dM < 2.5, 'a tap on a stair tread picks that tread (' + (tp.dM && tp.dM.toFixed(1)) + ' m off)');
    ok(tp.walk && tp.walk.climb === 0 && tp.walk.d < 1.5 && tp.walk.near > 100, 'tap-to-walk up the stair: reached, climb ticks ' + (tp.walk && tp.walk.climb) + ', ' + (tp.walk && tp.walk.near) + ' ticks on the flight');
    await p.evaluate(() => { const w = window.__stairMid(60); const P = FORGE.stairPath().P, a0 = P[20], b0 = P[100], wa = FORGE.wld(a0[0], a0[1]), wb = FORGE.wld(b0[0], b0[1]); const az = Math.atan2(wa[0] - wb[0], wa[1] - wb[1]); window.__direct(w[0], w[1], 30, 900, 0.62, az + 0.5); });
    await shot('theus_stairs');
    if (SHOT && process.env.DIAG) {
      const info = await p.evaluate(() => { const m = FORGE.M.stairs, o = { color: m.material.color.getHexString(), type: m.material.type, n: m.count, vis: m.visible, recv: m.receiveShadow, cast: m.castShadow, ic: !!m.instanceColor }; const b = new THREE.Box3().setFromObject(m); o.bb = [b.min.toArray(), b.max.toArray()].map((v) => v.map(Math.round));
        const names = []; M3.scene.traverse((n) => { if (n.isMesh && n.visible) { const bb = new THREE.Box3().setFromObject(n); const c = bb.getCenter(new THREE.Vector3()); const P = FORGE.stairPath().P[60], w = FORGE.wld(P[0], P[1]); if (Math.hypot(c.x - w[0], c.z - w[1]) < 900 || (bb.min.x < w[0] && bb.max.x > w[0] && bb.min.z < w[1] && bb.max.z > w[1])) names.push(n.name + '|' + (n.material && n.material.type) + '|' + (n.material && n.material.color ? n.material.color.getHexString() : '')); } }); o.near = names; const M4 = new THREE.Matrix4(), Pv = new THREE.Vector3(), Q = new THREE.Quaternion(), Sv = new THREE.Vector3(); o.inst = []; for (const i of [5, 25, 45]) { if (i >= m.count) continue; m.getMatrixAt(i, M4); M4.decompose(Pv, Q, Sv); o.inst.push({ i, p: Pv.toArray().map(Math.round), s: Sv.toArray().map((v) => +v.toFixed(1)), q: Q.toArray().map((v) => +v.toFixed(2)) }); }
        const w = window.__stairMid(30); o.terrainH = Math.round(M3.meshH(w[0], w[1])); o.mid = w.map(Math.round); return o; });
      console.log('DIAG', JSON.stringify(info));
      await p.evaluate(() => { FORGE.M.stairs.visible = false; }); await shot('diag_nostairs');
      await p.evaluate(() => { FORGE.M.stairs.visible = true; M3.scene.traverse((n) => { if (n.name === 'terrainTile') n.visible = false; }); }); await shot('diag_noterrain');
      await p.evaluate(() => { M3.scene.traverse((n) => { if (n.name === 'terrainTile') n.visible = true; }); });
    }
    await p.evaluate(() => { M3.st.camOv = null; });
    // ---- 4. Mosby past the volcano: body-lift ~0 along his route points 20..92, and the ground under his feet follows
    const mo = await p.evaluate(() => { const GL = Mosby.gLoop(), WS = Explore.WS, cum = [0]; for (let i = 0; i < GL.P.length; i++) { const a = GL.P[i], b = GL.P[(i + 1) % GL.P.length]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
      let mx = 0, at = -1, mp = 0; for (let i = 20; i <= 92; i++) for (let k = 0; k < 4; k++) { const s = cum[i] + (cum[i + 1] - cum[i]) * k / 4, [l, pt] = Mosby.gLift(s); if (l > mx) { mx = l; at = i; } mp = Math.max(mp, Math.abs(pt)); }
      return { liftM: mx / WS, at, pitchDeg: mp * 57.3, cum60: cum[60], p60: GL.P[60] }; });
    ok(mo.liftM <= 0.6, `Mosby's body lift along the volcano approach (route points 20..92): max ${mo.liftM.toFixed(2)} m at point ${mo.at} (was ~13 m); max pitch ${mo.pitchDeg.toFixed(1)} deg`);
    if (SHOT) { await p.evaluate(async (s) => { const G = Mosby.GM, WS = Explore.WS; S.mosbyTrip = null; G.hold = true; G.s = s; Mosby.gTick(0);
        for (let i = 0; i < 80 && !(G.rig && G.rig.I); i++) await new Promise((r) => setTimeout(r, 500)); Mosby.gTick(0);
        const bb = new THREE.Box3(); G.g.traverse((n) => { if (n.isMesh && n.visible && !n.isSprite && !(n.parent && n.parent === G.dustG)) bb.expandByObject(n); }); if (bb.isEmpty()) bb.setFromObject(G.g); const c = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3());
        const yaw = Mosby.gYaw ? Mosby.gYaw(s) : 0; const az = yaw + Math.PI / 2 + 0.35; // side-on, slightly toward his front
        const dist = Math.max(size.x, size.y, size.z) * 2.6;
        window.__direct(c.x, c.z, c.y - M3.meshH(c.x, c.z), dist, 0.28, az);
        for (let i = 0; i < 3; i++) Explore.tick(1 / 30);
        const pr = M3.project(c.x, c.z, c.y - M3.meshH(c.x, c.z)); window.__mo = { vis: G.g.visible, size: size.toArray().map((v) => Math.round(v / WS)), screen: pr.map(Math.round), dist: Math.round(dist / WS) }; }, mo.cum60 + 20); console.log('Mosby view:', JSON.stringify(await p.evaluate(() => window.__mo))); await shot('mosby_volcano_approach'); }
    ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
