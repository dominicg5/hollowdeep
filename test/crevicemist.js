// (Dominic 4 Dec, Fly Fishing development) The Hollow's mist sheets: built from the data table, hung inside the pit and below the rim, never over walkable
// ground, drifting, switchable, no errors. Uses the live page; waits on game state, no fixed delays except one short drift sample.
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
      const C = CREVICE_MIST_CFG, I = CreviceMist.info(), G = CreviceMist.group, out = { I, n: C.LAYERS.length, rim: C.PIT_TOP, ys: [], badTop: 0, outside: 0, overGround: 0, verts: 0, opMax: 0, vis0: G.visible };
      for (const m of G.children) { const P = m.geometry.attributes.position; let lo = 1e9, hi = -1e9; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); lo = Math.min(lo, y); hi = Math.max(hi, y); out.verts++;
          if (y > C.PIT_TOP - C.MIN_BELOW_RIM_M * C.M + 1) out.badTop++;
          if (hollowDist(x, z) > 0) out.outside++; // inside the Hollow's own outline, i.e. over the pit
          if (Explore.clsAt(x, z) && Math.abs(Explore.hAt(x, z) - y) < 220) out.overGround++; } out.ys.push([Math.round(lo), Math.round(hi)]); out.opMax = Math.max(out.opMax, m.material.uniforms.uOp.value); }
      const sh = G.children.find((m) => m.visible) || G.children[0], t1 = sh.material.uniforms.uT.value; await new Promise((r) => requestAnimationFrame(r)); M3.render((typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000, CityMap.cam); out.drift = sh.material.uniforms.uT.value - t1;
      CreviceMist.setEnabled(false); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); out.offVis = G.visible; CreviceMist.setEnabled(true); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); out.onAgain = CreviceMist.enabled;
      return out; });
    console.log(JSON.stringify({ ys: r.ys, verts: r.verts, drift: r.drift, opMax: r.opMax }));
    ok(r.I.built && r.I.sheets === r.n, `one sheet per data-table row (${r.I.sheets}/${r.n})`);
    ok(r.badTop === 0, 'no sheet vertex within the rim safety margin');
    ok(r.outside === 0, 'every vertex is inside the Hollow outline (over the pit, none out over the plateau or valley)');
    ok(r.overGround === 0, 'no sheet vertex hangs in the height band of walkable ground');
    ok(r.opMax <= 0.85, `stronger, still not a wall: peak sheet opacity ${r.opMax.toFixed(2)} <= 0.85`);
    ok(r.drift > 0, 'the drift clock runs');
    ok(r.offVis === false && r.onAgain === true, 'setEnabled(false) hides it, true brings it back');
    ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
