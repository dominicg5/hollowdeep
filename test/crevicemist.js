// (Dominic 4 Dec, Fly Fishing development) The Hollow cloud ocean: built from the data table, bottom hidden, tops under the rim, wavy, drifting, switchable, no errors. Uses the live page; waits on game state.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'load' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 120000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok, null, { timeout: 200000 });
    await p.waitForFunction(() => typeof CreviceMist !== 'undefined' && CreviceMist.info().built, null, { timeout: 60000 });
    const r = await p.evaluate(async () => {
      const C = CREVICE_MIST_CFG, I = CreviceMist.info(), B = CreviceMist.band(), G = CreviceMist.group, out = { I, B, n: C.LAYERS.length, outside: 0, verts: 0, vis0: G.visible, seaOpaque: true, bankSoft: true };
      for (const m of G.children) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i += 3) { out.verts++; if (hollowDist(P.getX(i), P.getZ(i)) > 0) out.outside++; } }
      for (const s of CreviceMist.sheets) { if (s.L.kind === 'sea') { if (s.m.transparent) out.seaOpaque = false; } else if (!s.m.transparent) out.bankSoft = false; }
      out.tris = G.children.reduce((a, m) => a + m.geometry.index.count / 3, 0); const u0 = CreviceMist.sheets[0].m.uniforms, T = W.heartwood; out.keepY = u0.uKeepY.value; out.treeBase = T.base; out.keepOk = !!T && Math.abs(u0.uKeep.value.x - T.x) < 1 && Math.abs(u0.uKeep.value.y - T.y) < 1 && u0.uKeepY.value < T.base;
      // the bottom must be hidden: march a ray from many rim-height viewpoints to points on the pit floor / lower wall; it has to meet cloud before it reaches them.
      const t = performance.now() / 1000, rimY = C.PIT_TOP + 10, seen = [], hid = [];
      const t0 = (typeof CreviceMist.clock === 'function') ? CreviceMist.clock() : undefined;
      let total = 0, visible = 0, under = 0, underN = 0;
      for (let ai = 0; ai < 24; ai++) { const a = ai / 24 * Math.PI * 2, R = hollowR(a) * 0.98, ex = Math.cos(a) * R, ez = Math.sin(a) * R;
        for (let k = 0; k < 6; k++) { const ph = (k / 6) * Math.PI * 2, rr = 80 + 380 * (k % 3), tx = Math.cos(ph) * rr, tz = Math.sin(ph) * rr, ty = M3.meshH(tx, tz);
          if (ty > B.seaBase) continue; total++; const N = 160; let blocked = false;
          for (let i = 1; i < N; i++) { const f = i / N, x = ex + (tx - ex) * f, z = ez + (tz - ez) * f, y = rimY + (ty - rimY) * f, sy = CreviceMist.surfaceY(x, z, t); if (sy != null && sy > y) { blocked = true; break; } }
          if (!blocked) visible++; } }
      out.total = total; out.visible = visible;
      // the sea surface is always above the terrain it covers (so no floor shows through), across the pit interior
      let worst = 1e9, cnt = 0; for (let ai = 0; ai < 48; ai++) { const a = ai / 48 * Math.PI * 2, R = hollowR(a); for (let rf = 0.05; rf <= 0.9; rf += 0.05) { const x = Math.cos(a) * R * rf, z = Math.sin(a) * R * rf, g = M3.meshH(x, z), sy = CreviceMist.surfaceY(x, z, t); if (sy == null || g > B.seaBase - 700) continue; cnt++; worst = Math.min(worst, sy - g); } }
      out.worstCover = worst; out.coverN = cnt;
      // it really is wavy: the sea surface varies by tens of metres across the pit, and moves with time
      let lo = 1e9, hi = -1e9; for (let i = 0; i < 200; i++) { const a = i * 2.399, rr = 200 + (i * 53 % 1500), sy = CreviceMist.surfaceY(Math.cos(a) * rr, Math.sin(a) * rr, t); if (sy != null) { lo = Math.min(lo, sy); hi = Math.max(hi, sy); } }
      out.relief = (hi - lo) / C.M; const y1 = CreviceMist.surfaceY(300, -200, t), y2 = CreviceMist.surfaceY(300, -200, t + 40); out.moves = Math.abs(y1 - y2);
      const sh = G.children.find((m) => m.visible) || G.children[0], u1 = sh.material.uniforms.uT.value; await new Promise((r) => requestAnimationFrame(r)); M3.render(performance.now() / 1000, CityMap.cam); out.drift = sh.material.uniforms.uT.value - u1;
      CreviceMist.setEnabled(false); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); out.offVis = G.visible; CreviceMist.setEnabled(true); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); out.onAgain = CreviceMist.enabled;
      return out; });
    const B = r.B; console.log(JSON.stringify({ band: B, verts: r.verts, drift: r.drift, rays: [r.visible, r.total], worstCover: r.worstCover, relief: r.relief, moves: r.moves }));
    ok(r.I.built && r.I.sheets === r.n && r.n >= 5, `one cloud layer per data-table row, a fuller stack of at least five (${r.I.sheets}/${r.n})`);
    ok(B.seaBase >= 300 && B.cloudTop >= 1300, `the deck is raised up out of the Hollow: sea base ${B.seaBase.toFixed(0)} (>= 300), highest top ${B.cloudTop.toFixed(0)} (>= 1300) on a rim at 1800`);
    ok(r.tris <= 45000 && r.n <= 6, `mobile budget: ${r.n} meshes, ${r.tris} triangles (<= 45000)`);
    ok(r.keepOk, `the Lumen Tree keep-out is set: clouds capped at ${r.keepY} under its trunk base ${r.treeBase}`);
    ok(B.cloudTop <= B.safeTop, `every cloud top stays under the rim safety line (${B.cloudTop.toFixed(0)} <= ${B.safeTop.toFixed(0)})`);
    ok(B.layers.length >= 5 && new Set(B.layers.map((l) => Math.round(l.base / 100))).size >= 5, 'layers sit at clearly different heights');
    ok(r.outside === 0, 'every vertex is inside the Hollow outline (over the pit, none out over the plateau or valley)');
    ok(r.seaOpaque && r.bankSoft, 'the sea is an opaque surface and the banks are soft-edged');
    ok(r.total > 50 && r.visible === 0, `the bottom is hidden: no sight line from a rim viewpoint reaches the floor (${r.visible} of ${r.total} reach it)`);
    ok(r.coverN > 30 && r.worstCover > 0, `the sea surface is above all the deep pit floor (700+ wu under the sea line) (worst margin ${Math.round(r.worstCover)} wu)`);
    ok(r.relief > 15, `wavy: the cloud surface varies ${r.relief.toFixed(0)} m across the pit`);
    ok(r.moves > 5, `and it rolls with time (${r.moves.toFixed(0)} wu in 40 s)`);
    ok(r.drift > 0, 'the drift clock runs');
    ok(r.offVis === false && r.onAgain === true, 'setEnabled(false) hides it, true brings it back');
    ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
