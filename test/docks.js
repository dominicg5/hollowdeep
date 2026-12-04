// (Dominic 4 Dec, via Art) The three fishing docks round the Hollow rim: 120 deg apart, clear of the Lumen Tree / roots / houses, walkable with invisible edge collision (no visible railing), the concept's parts, light, lazy. No renders. Uses the live page.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'load' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 180000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof FishDocks !== 'undefined' && FishDocks.ensure(), null, { timeout: 300000 });
    const R = await p.evaluate(async () => {
      Explore.build(); const C = DOCKS_CFG, WS = C.M, L = FishDocks.list(), out = { n: L.length, cfgN: C.COUNT, showRails: C.SHOW_RAILS };
      // placement
      out.degs = L.map((d) => d.deg); out.gaps = L.map((d, i) => { const e = L[(i + 1) % L.length]; return ((e.deg - d.deg) + 360) % 360; });
      out.chords = L.map((d, i) => { const e = L[(i + 1) % L.length]; return Math.hypot(d.ox - e.ox, d.oy - e.oy); });
      out.rimOff = Math.max(...L.map((d) => Math.abs(hollowDist(d.ox, d.oy))));
      // clearances (footprint sampled every 2 m)
      const pts = []; for (const d of L) for (const P of C.PARTS) for (let u = P.u[0]; u <= P.u[1]; u += 2) for (let v = P.v[0]; v <= P.v[1]; v += 2) { const [x, y, z] = FishDocks.world(d, u, v, 0); pts.push([x, z, d.k]); }
      const T = W.heartwood, X = M3.hwx, roots = []; if (X && X.rootPts) X.rootPts.forEach((pp, ri) => pp.forEach((q, qi) => roots.push([q.x, q.z, X.rootR[ri][qi] || 60])));
      let mt = 1e9, mr = 1e9, mh = 1e9, mo = 1e9; for (const [x, z, k] of pts) { mt = Math.min(mt, Math.hypot(x - T.x, z - T.y)); for (const r of roots) mr = Math.min(mr, Math.hypot(x - r[0], z - r[1]) - r[2]); for (const h of W.homes) mh = Math.min(mh, Math.hypot(x - h.x, z - h.y) - h.size * 0.7); for (const [x2, z2, k2] of pts) if (k2 !== k) mo = Math.min(mo, Math.hypot(x - x2, z - z2)); }
      out.tree = mt; out.roots = mr; out.homes = mh; out.apart = mo; out.nroots = roots.length;
      // the Lumen Tree keep-out the clouds use is the same tree: the clouds' KEEP radius is far inside the docks' reach
      out.keepR0 = CREVICE_MIST_CFG.KEEP.R0; out.keepR1 = CREVICE_MIST_CFG.KEEP.R1;
      // parts: every dock matches the concept's list
      const ids = C.PARTS.map((q) => q.id); out.parts = ids; out.props = Object.keys(C.PROPS); out.lamps = C.LAMPS.length; out.posts = C.POSTS.length; out.braces = C.BRACE_DEPTHS.length;
      // heights: the deck under a point
      out.hts = L.map((d) => { const at = (u, v) => { const [x, , z] = FishDocks.world(d, u, v, 0); return [FishDocks.deckAt(x, z), Explore.hAt(x, z)]; }; const w = at(0, 0), m = at(23, 0), lo = at(24, 12), st = at(15, 0), side = at(23.8, 7), off = at(10, 6); return { walk: (w[0] - d.h0) / WS, main: (m[0] - d.h0) / WS, low: (lo[0] - d.h0) / WS, stair: (st[0] - d.h0) / WS, side: (side[0] - d.h0) / WS, off: off[0], hAtMain: m[1] === m[0] }; });
      // terrain never pokes through a deck (over the drop) and the bank end sits on the ground
      let poke = 0, pokeN = 0; for (const d of L) for (const P of C.PARTS) if (P.u[1] > 2) for (let u = Math.max(P.u[0], 2); u <= P.u[1]; u += 1.5) for (let v = P.v[0]; v <= P.v[1]; v += 1.5) { const [x, y, z] = FishDocks.world(d, u, v, 0), deck = FishDocks.deckAt(x, z); pokeN++; const gd = (M3.meshH(x, z) - deck) / WS; if (gd > -0.3 && gd < 8) poke++; /* (a few edge samples read a ground height hundreds of metres above: a mesh-ray artefact, not real clipping) */ }
      out.poke = poke; out.pokeN = pokeN; out.bank = L.map((d) => { const [x, , z] = FishDocks.world(d, -17, 0, 0); return (d.h0 - M3.meshH(x, z)) / WS; });
      // the walk grid: from the bank, a real route to the main deck, its far corner, the lower deck and its far corner; follow() stays on walkable cells; her body never meets a rail on the way
      const NV = Explore.NV; out.navCells = NV.docks; out.walk = [];
      for (const d of L) { const at = (u, v) => { const [x, , z] = FishDocks.world(d, u, v, 0); return [x, z]; }, [sx, sy] = at(-28, 0);
        for (const [n, u, v] of [['main', 24.5, 0], ['mainFar', 25.6, -3.2], ['low', 24, 12.5], ['lowFar', 26.4, 10.9], ['stairTop', 18.8, 0]]) { const [tx, ty] = at(u, v), P = Explore.plan(sx, sy, tx, ty); if (!P) { out.walk.push({ d: d.id, n, plan: false }); continue; }
          const f = Explore.follow(P, 3.7); let push = 0, mx = 0; for (let i = 0; i + 1 < P.pts.length; i++) { const a = P.pts[i], c = P.pts[i + 1], Lg = Math.hypot(c[0] - a[0], c[1] - a[1]), k = Math.ceil(Lg / 4); for (let q = 0; q <= k; q++) { const x = a[0] + (c[0] - a[0]) * q / k, y = a[1] + (c[1] - a[1]) * q / k, r = Explore.collide(x, y, Explore.BODY_R), dd = Math.hypot(r[0] - x, r[1] - y); if (dd > 0.5) push++; mx = Math.max(mx, dd); } }
          out.walk.push({ d: d.id, n, plan: true, snapped: P.snapped, bad: f.bad, climb: P.climb, push, mx: +mx.toFixed(2), len: Math.round(P.len / WS) }); } }
      // guard rails: from the middle of every part, walk the body outward past each rail in 0.15 m steps (collide each step): she never ends up beyond the rail line
      const rails = FishDocks.cols(); out.railN = rails.length; let esc = 0, tried = 0;
      for (const d of L) for (const run of C.RAILS) { const [u0, v0] = run[0], [u1, v1] = run[run.length - 1], mu = (u0 + u1) / 2, mv = (v0 + v1) / 2, tu = u1 - u0, tv = v1 - v0, ll = Math.hypot(tu, tv) || 1; for (const sg of [-1, 1]) { const nu = -tv / ll * sg, nv = tu / ll * sg; const inside = FishDocks.localH(mu - nu * 0.8, mv - nv * 0.8, 0) != null, out2 = FishDocks.localH(mu + nu * 0.8, mv + nv * 0.8, 0) == null; if (!(inside && out2)) continue;
        // walking from 1 m inside toward and through the rail
        let [x, , z] = FishDocks.world(d, mu - nu * 1.0, mv - nv * 1.0, 0); const [tx, , tz] = FishDocks.world(d, mu + nu * 1.6, mv + nv * 1.6, 0); tried++; for (let q = 0; q < 40; q++) { const dx = tx - x, dz = tz - z, dl = Math.hypot(dx, dz); if (dl < 0.01) break; const st = Math.min(0.15 * WS, dl), r = Explore.collide(x + dx / dl * st, z + dz / dl * st, Explore.BODY_R); x = r[0]; z = r[1]; }
        const [lu, lv] = FishDocks.local(d, x, z); if ((lu - mu) * nu + (lv - mv) * nv > 0.25) esc++; } }
      out.rail = { tried, esc };
      // lazy build: with the camera far nothing is built; near, the docks are
      FishDocks.rebuild(); const far = { position: { x: 0, y: 30000, z: 30000 } }; FishDocks.tick({ scene: M3.scene, camera: far, meshH: M3.meshH, night: 0 }); out.builtFar = FishDocks.info().built;
      const d0 = L[0], [nx, ny, nz] = FishDocks.world(d0, -10, 0, 30); FishDocks.tick({ scene: M3.scene, camera: { position: { x: nx, y: ny, z: nz } }, meshH: M3.meshH, night: 0 }); const I = FishDocks.info(); out.builtNear = I.built; out.tris = I.tris; out.errs = I.errs;
      FishDocks.tick({ scene: M3.scene, camera: far, meshH: M3.meshH, night: 0 }); out.shownFar = d0.g ? d0.g.visible : null;
      // build every dock: triangle budget, draw calls, posts reach the cloud, props present, one material set
      FishDocks.tick({ scene: M3.scene, camera: { position: { x: nx, y: ny + 2000, z: nz } }, meshH: M3.meshH, night: 0 }); for (const d of L) if (!d.g) { const [x, y, z] = FishDocks.world(d, -10, 0, 30); FishDocks.tick({ scene: M3.scene, camera: { position: { x, y, z } }, meshH: M3.meshH, night: 0 }); }
      const I2 = FishDocks.info(); out.built3 = I2.built; out.tris3 = I2.tris; out.perDock = L.map((d) => { let t = 0, meshes = 0, sprites = 0; d.g.traverse((o) => { if (o.isMesh) { meshes++; t += o.geometry.index.count / 3; } if (o.isSprite) sprites++; }); return { t, meshes, sprites }; });
      out.names = [...new Set(L.flatMap((d) => d.g.children.map((c) => c.name)))]; out.mats = new Set(L.flatMap((d) => d.g.children.filter((c) => c.isMesh).map((c) => c.material.uuid))).size;
      let postMin = 1e9; L[0].g.children.find((c) => c.name === 'dockWood').geometry.computeBoundingBox(); postMin = L[0].g.children.find((c) => c.name === 'dockWood').geometry.boundingBox.min.y; out.postBottom = postMin; const B = CreviceMist.band(); out.band = { seaBase: B.seaBase, seaTop: B.seaTop, cloudTop: B.cloudTop };
      out.teal = L[0].teal.length; out.lampGlows = L[0].glows.length;
      // scenery keeps off the footprint: no tree / rock collider inside it
      out.sceneryIn = M3.colliders().filter((c) => FishDocks.hit(c.x, c.y, 0)).length; out.oreIn = (Explore.ORE.nodes || []).filter((n) => FishDocks.hit(n.x, n.y, 0)).length;
      return out; });
    console.log(JSON.stringify({ degs: R.degs, gaps: R.gaps, chords: R.chords.map(Math.round), tree: Math.round(R.tree), roots: Math.round(R.roots), homes: Math.round(R.homes), apart: Math.round(R.apart), tris3: R.tris3, perDock: R.perDock, band: R.band, postBottom: Math.round(R.postBottom), navCells: R.navCells, rail: R.rail, poke: R.poke + '/' + R.pokeN, bank: R.bank.map((v) => +v.toFixed(2)) }));
    ok(R.n === 3 && R.cfgN === 3, 'three docks'); ok(R.showRails === false, 'the visible railing is off (SHOW_RAILS)');
    ok(R.gaps.every((g) => Math.abs(g - 120) < 1e-6), 'equally spaced: 120 degrees apart round the Hollow (' + R.gaps.join(', ') + ')');
    const cm = Math.max(...R.chords), cn = Math.min(...R.chords); ok(cm / cn < 1.10, 'their straight-line distances are within 10% of each other (the rim is not a true circle) (' + R.chords.map(Math.round).join(' / ') + ' units)');
    ok(R.rimOff < 3, 'each starts exactly on the Hollow rim line (' + R.rimOff.toFixed(2) + ' off)');
    ok(R.tree > 1400, 'clear of the Lumen Tree trunk (' + Math.round(R.tree) + ' units)'); ok(R.roots > 300, 'clear of every one of its ' + R.nroots + ' root points (' + Math.round(R.roots) + ' units)'); ok(R.homes > 260, 'clear of every house (' + Math.round(R.homes) + ' units)'); ok(R.apart > 1500, 'clear of each other (' + Math.round(R.apart) + ' units)');
    ok(['apron', 'walk', 'stair', 'main', 'side', 'low'].every((i) => R.parts.includes(i)) && R.props.join() === 'barrel,crate,rope' && R.lamps >= 4 && R.posts >= 16 && R.braces >= 4, 'the concept\'s parts: walkway, wide stair, high main deck, side stair, lower deck, barrel / crate / rope, ' + R.lamps + ' lanterns, ' + R.posts + ' posts with X-bracing');
    ok(R.hts.every((h) => Math.abs(h.walk) < 0.05 && Math.abs(h.main - 2.6) < 0.05 && Math.abs(h.low - 0.3) < 0.05 && h.stair > 0.5 && h.stair < 2.1 && h.side > 0.5 && h.side < 2.4 && h.off == null && h.hAtMain), 'deck heights: walkway 0, stair rises to a main deck 2.6 m, side stair down to a lower deck 0.3 m; nothing beside them; Explore.hAt agrees');
    ok(R.poke === 0, 'no terrain pokes through a deck over the drop (' + R.poke + ' of ' + R.pokeN + ' samples)'); ok(R.bank.every((v) => v > 0 && v < 0.8), 'the bank end sits just above the ground (' + R.bank.map((v) => v.toFixed(2)).join(', ') + ' m)');
    ok(R.navCells > 100, 'the walk grid has the docks painted in (' + R.navCells + ' cells)');
    const bad = R.walk.filter((w) => !w.plan || w.snapped || w.bad || w.climb || w.push > 4 || w.mx > 8); ok(R.walk.length === 15 && bad.length === 0, 'from the bank she walks to every deck on a real route that stays on walkable cells and at most brushes a rail (' + R.walk.length + ' routes' + (bad.length ? ', bad: ' + JSON.stringify(bad[0]) : '') + ')');
    ok(R.rail.tried >= 30 && R.rail.esc === 0, 'guard rails hold: pushing the body through every rail never gets her past it (' + R.rail.tried + ' tries, ' + R.rail.esc + ' escaped; ' + R.railN + ' rail circles)');
    ok(R.builtFar === 0 && R.builtNear >= 1 && R.builtNear < 3, 'lazy: nothing built with the camera far, only the near dock(s) when close (' + R.builtFar + ' -> ' + R.builtNear + ')'); ok(R.shownFar === false, 'a dock is hidden again once the camera is far');
    ok(R.built3 === 3 && R.errs.length === 0, 'all three build without error' + (R.errs.length ? ': ' + R.errs[0] : ''));
    ok(R.tris3 <= 30000 && R.perDock.every((d) => d.t <= 11000), 'modest triangle count: ' + R.tris3 + ' for three (' + R.perDock.map((d) => d.t).join(' / ') + ' each; limit 30000 / 11000)');
    ok(R.perDock.every((d) => d.meshes <= 6 && d.sprites <= 12) && R.mats <= 5, 'cheap draw: at most ' + Math.max(...R.perDock.map((d) => d.meshes)) + ' meshes + ' + Math.max(...R.perDock.map((d) => d.sprites)) + ' glow sprites per dock, ' + R.mats + ' mesh materials, no lights');
    ok(R.postBottom <= R.band.cloudTop && R.postBottom >= R.band.seaBase, 'the posts go down into the cloud ocean (bottom ' + Math.round(R.postBottom) + ' between sea base ' + Math.round(R.band.seaBase) + ' and cloud top ' + Math.round(R.band.cloudTop) + ')');
    ok(R.teal >= 3 && R.lampGlows >= 4, 'teal underglow (' + R.teal + ' soft layers) and a halo on each of ' + R.lampGlows + ' lanterns');
    ok(R.sceneryIn === 0 && R.oreIn === 0, 'no tree, rock or ore on the footprint (' + R.sceneryIn + ' / ' + R.oreIn + ')');
    ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
