// fishing sites: three openings (the valley sinkholes; the Hollow rim slot was removed) with walkable lips,
// a collide() guard so she cannot slide in, a fishing-spot id and a placeholder fish table each.
// CITY.crevices stays false; overlay crack 0 is not restored. The Fly Fishing skill is not built here.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'commit' });
  await p.waitForFunction(() => typeof setTab === 'function' && typeof S !== 'undefined' && S, null, { timeout: 180000 });
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok, null, { timeout: 300000 });
  await p.waitForFunction(() => typeof Explore !== 'undefined' && Explore.on && CharView.st && CharView.st.gnd, null, { timeout: 120000 });
  await p.waitForFunction(() => typeof FishSites !== 'undefined' && FishSites.list && FishSites.list().length === 3, null, { timeout: 60000 });

  const R = await p.evaluate(() => {
    Explore.build();
    let clouds = 0; M3.scene.traverse((o) => { if (o.name === 'fishCloud') clouds++; });
    const WS = FishSites.WS, out = { crev: CITY.crevices, n: FishSites.list().length, sites: {}, fishCells: Explore.NV.fishCells, clouds, cracks0: !!(W.cracks && W.cracks[0] && W.cracks[0].overlay) };
    const from = [0, 3200];
    for (const s of FishSites.list()) {
      const rec = { id: s.id, spot: s.spot, kind: s.kind, x: s.x, z: s.z, r: s.r || null, len: s.len || null, wid: s.wid || null, bearing: s.bearing || null, lip: s.lip, fishN: (FishSites.fish(s.id) || []).length, placeholder: (FishSites.fish(s.id) || []).length === 3 && (FishSites.fish(s.id) || []).every((f) => f && f.placeholder), frozen: !!(s.fish && Object.isFrozen && Object.isFrozen(s.fish)) };
      // opening samples must be non-walkable
      let inN = 0, inWalk = 0;
      for (let gx = -1; gx <= 1; gx += 0.15) for (let gy = -1; gy <= 1; gy += 0.15) {
        const x = s.x + gx * s.reach, y = s.y + gy * s.reach;
        if (FishSites.sd(s, x, y) < 0) { inN++; if (Explore.clsAt(x, y) === 1) inWalk++; }
      }
      rec.inN = inN; rec.inWalk = inWalk;
      // lip band from 3.2 m out to the lip's outer edge (closer samples can land in the blocked edge cell)
      const o = FishSites.outline(s, 120); let lipN = 0, lipWalk = 0, lipMain = 0;
      for (const q of o) for (let m = 3.2; m <= s.lip - 0.4; m += 1.2) {
        const x = q.x + q.ox * m * WS, y = q.y + q.oy * m * WS; lipN++;
        if (Explore.clsAt(x, y) === 1) { lipWalk++; const [i, j] = [Math.round((x - Explore.REG.X0) / Explore.C), Math.round((y - Explore.REG.Y0) / Explore.C)]; if (Explore.NV.comp[j * Explore.NV.nx + i] === Explore.NV.main) lipMain++; }
      }
      rec.lipN = lipN; rec.lipWalk = lipWalk; rec.lipMain = lipMain; rec.lipFrac = lipN ? lipWalk / lipN : 0;
      // stand spots: planned from a far ground point
      rec.stands = FishSites.stand(s.id, 12).map((q) => {
        const cls = Explore.clsAt(q.x, q.y); let plan = null;
        if (cls === 1) { const P = Explore.plan(from[0], from[1], q.x, q.y); plan = P && P.pts && P.pts.length ? +Math.hypot(P.pts[P.pts.length - 1][0] - q.x, P.pts[P.pts.length - 1][1] - q.y).toFixed(1) : 'null'; }
        return { cls, plan };
      });
      rec.standWalk = rec.stands.filter((t) => t.cls === 1).length;
      rec.standReach = rec.stands.filter((t) => t.plan === 0).length;
      // the guard: a body stepped into the opening is pushed back onto the lip
      const mid = [s.x, s.y], pushed = FishSites.push(mid[0], mid[1], Explore.BODY_R);
      rec.guard = !!(pushed && FishSites.sd(s, pushed[0], pushed[1]) >= 0);
      rec.guardOut = pushed ? +(FishSites.sd(s, pushed[0], pushed[1]) / WS).toFixed(2) : null;
      // collide() itself
      const [cx, cy, hit] = Explore.collide(s.x, s.y, Explore.BODY_R);
      rec.collideOut = FishSites.sd(s, cx, cy) >= 0; rec.collideHit = hit > 0;
      // no wild / golem spawn in the opening
      let spawnIn = 0;
      if (typeof WorldGolems !== 'undefined' && WorldGolems.list) {
        try { WorldGolems.tick(1 / 30); WorldGolems.fixSpawns(); } catch (e) {}
        for (const g of WorldGolems.list) if (FishSites.inOpening(g.sx, g.sy, 0)) spawnIn++;
      }
      rec.spawnIn = spawnIn;
      out.sites[s.id] = rec;
    }
    // a body stepped from a lip stand toward the opening centre is pushed back onto the lip
    const ev = FishSites.stand('emberwound', 12)[0], ew = FishSites.get('emberwound');
    let minSd = 1e9, fell = 0;
    for (let i = 0; i < 16; i++) {
      const t = i / 15, x = ev.x + (ew.x - ev.x) * t, y = ev.y + (ew.y - ev.y) * t;
      const q = Explore.collide(x, y, Explore.BODY_R), d = FishSites.sd(ew, q[0], q[1]);
      minSd = Math.min(minSd, d); if (d < 0) fell++;
    }
    out.slide = { minSd: +(minSd / WS).toFixed(2), fell };
    // (Dominic 4 Dec) the removed Hollow rim slot (757.1, -2678.9; 43 x 12 m at 14.6 deg): no site, no guard, the plateau there walks as plain ground
    { const b = 14.6 * Math.PI / 180, ux = Math.sin(b), uy = -Math.cos(b); let n = 0, walk = 0, guarded = 0;
      for (let t = -18; t <= 18; t += 3) for (let w = -4; w <= 4; w += 4) { const x = 757.1 + ux * t * WS - uy * w * WS, y = -2678.9 + uy * t * WS + ux * w * WS; n++; if (Explore.clsAt(x, y) === 1) walk++; if (FishSites.hit(x, y, 0) || FishSites.push(x, y, Explore.BODY_R)) guarded++; }
      out.rim = { gone: !FishSites.get('hollow_rim') && !FishSites.get('fish_hollow_rim'), n, walk, guarded }; }
    return out;
  });

  ok(R.crev === false, 'CITY.crevices stays false');
  ok(R.clouds >= 12, 'each opening holds a stacked cloud ocean (' + R.clouds + ' decks)');
  ok(R.n === 3 && R.fishCells > 0 && R.rim.gone, 'three sites in the table, openings painted into the walk grid (' + R.fishCells + ' cells)');
  const want = {
    emberwound: { x: 9038.9, z: -2647.4, r: 28, lip: 8, spot: 'fish_emberwound' },
    hushwood: { x: -2653.0, z: 7858.0, r: 20, lip: 7, spot: 'fish_hushwood' },
    mirrorlake_docks: { x: -10416.8, z: -2585.1, r: 28, lip: 8, spot: 'fish_mirrorlake_docks' }
  };
  for (const id of Object.keys(want)) {
    const s = R.sites[id], w = want[id];
    ok(!!s && s.spot === w.spot && Math.abs(s.x - w.x) < 1e-6 && Math.abs(s.z - w.z) < 1e-6 && s.lip === w.lip && (w.r ? s.r === w.r : s.len === w.len && s.wid === w.wid && s.bearing === w.bearing),
      id + ' matches the approved table ' + JSON.stringify({ x: s && s.x, z: s && s.z, r: s && s.r, len: s && s.len, lip: s && s.lip, spot: s && s.spot }));
    ok(s && s.fishN === 3 && s.placeholder, id + ' has a 3-entry placeholder fish list');
    ok(s && s.inN > 10 && s.inWalk === 0, id + ' opening is non-walkable (' + (s && s.inN) + ' samples)');
    ok(s && s.guard && s.collideOut && s.collideHit, id + ' guard pushes a body out of the opening (out ' + (s && s.guardOut) + ' m)');
    ok(s && s.spawnIn === 0, id + ' has no creature spawn in the opening');
  }
  for (const id of ['emberwound', 'hushwood', 'mirrorlake_docks']) {
    const s = R.sites[id];
    ok(s && s.lipFrac >= 0.98 && s.standWalk === 12 && s.standReach === 12, id + ' lip is walkable and reachable from the ground (lip ' + (s && s.lipWalk) + '/' + (s && s.lipN) + ', stands ' + (s && s.standReach) + '/12)');
  }
  ok(R.rim.guarded === 0, 'the old Hollow rim slot has no opening, lip or guard left; the ground there is back to the plateau\'s own state, the Lumen Tree roots\' footprint (' + R.rim.walk + '/' + R.rim.n + ' walkable, ' + R.rim.guarded + ' guarded)');
  ok(R.slide && R.slide.fell === 0 && R.slide.minSd >= 0, 'a slide toward Emberwound\'s opening never enters it (min ' + (R.slide && R.slide.minSd) + ' m outside the edge)');
  const map = await p.evaluate(() => {
    const L = ExMap.labels();
    const B = ExMap.baseImage(), C = Explore.C, R = Explore.REG, K = B.K;
    const g = B.cv.getContext('2d');
    const sample = (x, y) => { const i = Math.floor((x - R.X0) / (C * K)), j = Math.floor((y - R.Y0) / (C * K)); const d = g.getImageData(i, j, 1, 1).data; return [d[0], d[1], d[2]]; };
    const dark = (c) => c[0] < 40 && c[1] < 36 && c[2] < 48;
    const sites = {};
    for (const s of FishSites.list()) {
      const mid = sample(s.x, s.y);
      const inside = s.kind === 'sinkhole'
        ? sample(s.x + s.r * FishSites.WS * 0.4, s.y)
        : sample(s.x + s.ux * s.len * FishSites.WS * 0.1, s.y + s.uy * s.len * FishSites.WS * 0.1);
      const lip = s.kind === 'sinkhole'
        ? sample(s.x + (s.r + s.lip * 0.6) * FishSites.WS, s.y)
        : sample(s.x + s.uy * (s.wid / 2 + s.lip * 0.6) * FishSites.WS, s.y - s.ux * (s.wid / 2 + s.lip * 0.6) * FishSites.WS);
      sites[s.id] = { mid, inside, lip, midDark: dark(mid), inDark: dark(inside), lipDark: dark(lip) };
    }
    return {
      labels: L.map((q) => ({ t: q.t, k: q.k })),
      sites,
      fishLabel: L.some((q) => q.k === 'fish' || /sinkhole|Hollow rim crevice|Emberwound|Hushwood|Mirrorlake/i.test(q.t))
    };
  });
  ok(!map.fishLabel, 'fishing sites are not pinned or labelled on the 2D map (' + map.labels.filter((q) => q.k === 'fish').map((q) => q.t).join(', ') + ')');
  ok(!map.labels.some((q) => q.k === 'city' || /Colossus/.test(q.t)), 'Colossus pin is off the 2D map');
  ok(!map.labels.some((q) => q.k === 'ss' || /portaledge/i.test(q.t)), 'old Silverseam portaledge pin is off the 2D map');
  for (const id of ['emberwound', 'hushwood', 'mirrorlake_docks']) {
    const s = map.sites[id];
    ok(s && s.midDark && s.inDark && !s.lipDark, id + ' opening is drawn as a crevice hole on the 2D map, lip stays ground (' + JSON.stringify(s) + ')');
  }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS');
  await b.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
