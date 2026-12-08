// (Dominic t1245u) "the patch of dirt in front of the dock is hit and miss on letting me select an area to walk to".
// A grid of taps on the dirt track on the bank in front of each of the three fishing docks (dock-local u -36..-20, v -2..2), from a camera on the bank
// behind it, iPhone portrait 390x844. A tap counts when the ground under the finger is that dirt (visible) and the canvas is on top. It passes when the walk
// target Explore.pickGround picks is within 1.5 m of the tapped dirt. Cause fixed: FishDocks.snapWalk (14 m reach) pulled these taps onto the apron.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'load' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} try { FirstGoal.dismiss(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof FishDocks !== 'undefined' && FishDocks.ensure() && typeof Explore !== 'undefined' && Explore.on && CharView.st.gnd, null, { timeout: 400000 });
    const out = await p.evaluate(() => {
      Explore.build(); const WS = DOCKS_CFG.M, res = [];
      const loc = (d, x, z) => FishDocks.local(d, x, z);
      const off = () => { const r = M3.renderer.domElement.getBoundingClientRect(); return [r.left, r.top]; };
      for (let k = 0; k < 3; k++) {
        const d = FishDocks.list()[k];
        const h = FishDocks.world(d, -42, 0, 0); Explore.enter(h[0], h[2]);
        const c = FishDocks.world(d, -46, 0, 0), t = FishDocks.world(d, -24, 0, 0);
        const setCam = () => { M3.st.camOv = { P: new THREE.Vector3(c[0], M3.meshH(c[0], c[2]) + 7 * WS, c[2]), L: new THREE.Vector3(t[0], M3.meshH(t[0], t[2]) + 0.3 * WS, t[2]), D: 400, near: 1.2, far: 30000, fov: 50 }; try { M3.place(CityMap.cam, 'keep'); } catch (e) {} };
        for (let i = 0; i < 4; i++) Explore.tick(1 / 30); setCam();
        for (let u = -36; u <= -20; u += 2) for (let v = -2; v <= 2; v += 2) {
          const w = FishDocks.world(d, u, v, 0), q = M3.project(w[0], w[2], 0);
          if (q[0] < 6 || q[0] > innerWidth - 6 || q[1] < 6 || q[1] > innerHeight - 6) continue;
          const o = off(), top = document.elementFromPoint(q[0] + o[0], q[1] + o[1]); if (!top || !(top === M3.renderer.domElement || top.id === 'cityCanvas')) continue;
          const terr = M3.unproject(q[0], q[1], true); if (Math.hypot(terr[0] - w[0], terr[1] - w[2]) > WS * 0.6) continue;
          const pg = Explore.pickGround(q[0], q[1]);
          res.push({ k, u, v, ok: !!pg && Math.hypot(pg[0] - w[0], pg[1] - w[2]) <= WS * 1.5, goal: pg ? loc(d, pg[0], pg[1]).map((n) => +n.toFixed(1)) : null });
        }
      }
      return res;
    });
    for (let k = 0; k < 3; k++) { const L = out.filter((r) => r.k === k), good = L.filter((r) => r.ok).length;
      ok(L.length >= 10 && good === L.length, 'dock ' + k + ': taps on the dirt track in front of the dock walk there: ' + good + '/' + L.length + (good === L.length ? '' : ' - off: ' + L.filter((r) => !r.ok).map((r) => '(' + r.u + ',' + r.v + ')->' + JSON.stringify(r.goal)).join(' '))); }
    ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
