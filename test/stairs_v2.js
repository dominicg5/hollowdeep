// (Dominic 8 Dec: "Yes, build the stairs like that") Theus's switchback stairs v2 (src/theus_stairs.js, Art's concept): 4 flights x 30 steps, riser 0.283 m, 16.4 deg, 5.2 m wide, three hairpin landings.
// Checks: the layout numbers; the stone and rock meshes are built; the nav cells of the stair are connected from the valley floor to the forge top (BFS over the game's own nav grid with its slope and
// step limits, no climb-class cell in the way); every flight's treads are on the walking height (meshH within 0.15 m of the stone); the Character walks base -> Theus on the stair (no climb state, uses every flight).
// URL=http://127.0.0.1:PORT/index.html node test/stairs_v2.js
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'load' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} try { FirstGoal.dismiss(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof Explore !== 'undefined' && Explore.on && CharView.st.gnd && typeof FORGE !== 'undefined' && FORGE.M && FORGE.M.built && FORGE.M.stairs, null, { timeout: 400000 });
    // ---- 1. layout
    const L = await p.evaluate(() => { const T = THEUS_STAIRS; return { legs: T.LEGS.length, steps: T.NS, riser: T.R, width: T.W, tread: T.PB, plats: T.PLAT.map((q) => q.k), rise: T.LEGS.map((g) => +(g.he - g.hs).toFixed(2)), top: T.LEGS[3].he, stairN: FORGE.M.stairN, tris: FORGE.M.stairInfo.tris, rock: !!FORGE.M.stairRock, stoneTris: FORGE.M.stairs.geometry.attributes.position.count / 3 }; });
    ok(L.legs === 4 && L.steps === 30 && L.stairN === 120, `4 flights of 30 steps (${L.stairN} treads)`);
    ok(Math.abs(L.riser - 0.2833) < 0.001 && L.width === 5.2, `riser ${L.riser.toFixed(3)} m, width ${L.width} m`);
    const grade = Math.atan(L.riser / L.tread) * 180 / Math.PI; ok(grade > 16.2 && grade < 16.8, `grade ${grade.toFixed(1)} deg (design 16.4)`);
    ok(L.plats.join() === 'landing1,landing2,landing3,arrival,foot' && L.rise.every((r) => Math.abs(r - 8.5) < 0.01) && Math.abs(L.top - 34.25) < 0.01, `three hairpin landings + arrival + foot, 8.5 m rise a flight, top at ${L.top} m`);
    ok(L.rock && L.stoneTris > 2000 && L.tris < 60000, `stone + rock meshes built (${Math.round(L.tris)} triangles)`);
    // ---- 2. the nav cells: connected from the valley floor to the forge top by the game's own walk rules; nothing climb-class on the stair
    const N = await p.evaluate(() => { const NV = Explore.build(), C = Explore.C, REG = Explore.REG, WS = Explore.WS, T = THEUS_STAIRS, nx = NV.nx;
      const cell = (x, y) => [Math.round((x - REG.X0) / C), Math.round((y - REG.Y0) / C)], at = (i, j) => j * nx + i;
      const f = FORGE.wld(144.7, -14), top = FORGE.wld(104, 0); const [si, sj] = cell(f[0] - 40, f[1]), [ti, tj] = cell(top[0], top[1]);
      // BFS (8 neighbours, corners not cut) over walk cells: the stair is the only way from the valley floor cell below it up to the top cell
      const seen = new Uint8Array(NV.nx * NV.ny), q = [[si, sj]]; seen[at(si, sj)] = 1; let reached = 0, hi = 0, stairCells = 0, climbCells = 0; const lim = WS * 1.85;
      for (let qi = 0; qi < q.length; qi++) { const [i, j] = q[qi]; reached++; const k = at(i, j); hi = Math.max(hi, NV.h0 !== undefined ? 0 : 0);
        for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= NV.nx || nj >= NV.ny) continue; const nk = at(ni, nj); if (seen[nk] || NV.cls[nk] !== 1) continue;
          if (di && dj && (NV.cls[at(i + di, j)] !== 1 || NV.cls[at(i, j + dj)] !== 1)) continue; if (Math.abs(NV.h[nk] - NV.h[k]) * NV.hs > lim) continue; seen[nk] = 1; q.push([ni, nj]); } }
      for (let j = 0; j < NV.ny; j++) for (let i = 0; i < NV.nx; i++) { const x = REG.X0 + i * C, y = REG.Y0 + j * C; if (T.walkable(x, y)) { stairCells++; if (NV.cls[at(i, j)] === 2) climbCells++; } }
      let stairReached = 0, flightsReached = [0, 0, 0, 0], landReached = 0; for (let j = 0; j < NV.ny; j++) for (let i = 0; i < NV.nx; i++) { if (!seen[at(i, j)]) continue; const x = REG.X0 + i * C, y = REG.Y0 + j * C; if (T.walkable(x, y)) { stairReached++; const [a, b] = T.toAB(x, y); T.LEGS.forEach((g, n) => { if (b >= g.b0 && b <= g.b1 && Math.abs(a - T.aOut(g, b) + 2.8) < 1.6) flightsReached[n]++; }); } }
      return { reachedTop: !!seen[at(ti, tj)], reached, stairCells, stairReached, climbCells, flightsReached, startCls: NV.cls[at(si, sj)], topCls: NV.cls[at(ti, tj)] }; });
    ok(N.startCls === 1 && N.topCls === 1, `the valley cell below the foot and Theus's cell are walk cells`);
    ok(N.stairCells > 40 && N.stairReached === N.stairCells, `every stair nav cell is reached from the valley floor (${N.stairReached} of ${N.stairCells})`);
    ok(N.reachedTop, `the stair path is connected: valley floor -> foot -> 4 flights -> forge top (${N.reached} cells walked)`);
    ok(N.flightsReached.every((n) => n >= 6), `every flight has walk cells on the connected route (${N.flightsReached.join('/')})`);
    ok(N.climbCells === 0, `no climb-class cell on the stair (${N.climbCells})`);
    // ---- 3. the walking height follows the stone
    const H = await p.evaluate(() => { const T = THEUS_STAIRS, WS = 6.35, HB = 90; let n = 0, maxD = 0, bad = 0, holes = 0; for (const g of T.LEGS) for (let i = 0; i < T.NS; i++) for (const lat of [-1.0, -2.6, -4.2]) { const b = g.bs + g.dy * (i + 0.5) * T.PB, a = T.aOut(g, b) + lat, [x, z] = [T.C0[0] - a * WS, T.C0[1] + b * WS], top = g.hs + (i + 1) * T.R, h = (M3.meshH(x, z) - HB) / WS; n++; const d = Math.abs(h - top); maxD = Math.max(maxD, d); if (d > 0.15) bad++; if (!(M3.meshH(x, z) > HB)) holes++; }
      const rg = (T.stairH(...T.C0) === null); return { n, maxD, bad, holes }; });
    ok(H.bad === 0 && H.maxD < 0.15, `meshH is within ${H.maxD.toFixed(2)} m of the tread tops on ${H.n} samples (${H.bad} off by more than 15 cm)`);
    // ---- 4. the Character walks base -> Theus on the stair, never a climb state; every flight is used
    const W = await p.evaluate(() => { const WS = Explore.WS, T = THEUS_STAIRS, f = FORGE.wld(144.7, -14), top = FORGE.wld(104, 0); Explore.enter(f[0] - 300, f[1]); for (let i = 0; i < 3; i++) Explore.tick(1 / 30);
      const P = Explore.goTo(top[0], top[1]); if (!P) return { ok: false }; const gx = P.pts[P.pts.length - 1][0], gy = P.pts[P.pts.length - 1][1]; let n = 0, climb = 0, minH = 1e9, maxH = -1e9, maxStep = 0, py = null; const used = [0, 0, 0, 0], seenLand = new Set(); let slid = 0, at = null;
      while (n++ < 20000) { Explore.tick(1 / 30); const G = CharView.st.gnd; if (G.exC || (CharView.an && CharView.an.act === 'climb')) climb++; const h = Explore.here(), [a, bb] = T.toAB(h[0], h[1]); const gh = M3.meshH(h[0], h[1]); if (py !== null && Math.abs(gh - py) > maxStep) { maxStep = Math.abs(gh - py); at = [+a.toFixed(1), +bb.toFixed(1), n]; } py = gh;
        T.LEGS.forEach((g, i) => { if (bb >= g.b0 && bb <= g.b1 && Math.abs(a - T.aOut(g, bb)) < T.W + 0.2) used[i]++; }); T.PLAT.forEach((q, i) => { if (T.onPlat(q, a, bb, 0)) seenLand.add(q.k); }); if (Math.hypot(h[0] - gx, h[1] - gy) < WS * 1.2) break; }
      const h = Explore.here(); return { ok: true, climb, ticks: n, d: Math.hypot(h[0] - gx, h[1] - gy) / WS, used, lands: [...seenLand], onAnvil: Theus.onAnvil(h[0], h[1]), maxStepU: maxStep, at, routeM: P.len / WS }; });
    ok(W.ok && W.climb === 0 && W.d < 1.5 && W.onAnvil, `base -> Theus on foot: ${W.ticks} ticks, ${W.routeM && W.routeM.toFixed(0)} m, ended ${W.d && W.d.toFixed(1)} m from his spot, on the anvil ${W.onAnvil}, climb ticks ${W.climb}`);
    ok(W.used && W.used.every((n) => n > 60), `the walk uses all four flights (${W.used && W.used.join('/')} ticks) and the landings ${W.lands && W.lands.join(',')}`);
    ok(W.maxStepU < 4.5, `no jump in the walking height between ticks (max ${W.maxStepU && (W.maxStepU / 6.35).toFixed(2)} m at ${JSON.stringify(W.at)})`);
    ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
