// (t883u, Dominic: 'her arms and legs move too fast for the distance she's moving on runs') on the map she is drawn EXK x bigger than her gait numbers (gait.run.S is metres of
// her own body per cycle), so one run cycle covers S x EXK ground units: the cycle rate is the ground speed over that, and a planted foot stays put on the ground.
// She runs straight on the map one game frame at a time (the test owns the frames); per stance (her proc run's stance flag, per foot) the foot's world travel along her heading
// is compared with how far she went in the same frames (0 = planted, -0.18 = the old slide, her cycle EXK x too fast).
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now()); await p.waitForTimeout(1000); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} S.charSex = 'f'; setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 150000 }).catch(() => {}); await p.waitForTimeout(800);
  await p.evaluate(() => { const g = WorldGolems.list[0]; const k0 = Explore.reach(g.sx - 60 * Explore.WS, g.sy); Explore.enter(k0[0], k0[1]); for (let i = 0; i < 10; i++) Explore.tick(1 / 30); });
  await p.waitForFunction(() => CharView.rig && CharView.rig.art && CharView.rig.runClip, null, { timeout: 120000 }).catch(() => {});
  const R = await p.evaluate(() => { const t0 = Explore.tick; Explore.tick = () => {}; const c = CharView.rig, G = CharView.st.gnd, by = {}; for (const bn of c.art.bones) by[bn.name] = bn; const V3 = THREE.Vector3;
    G.noStall = true; const rows = []; const N = 300;
    for (let i = 0; i < N; i++) { G.goal = { x: G.x + 5000, z: G.z, fit: true }; t0(1 / 60); c.root.parent.updateMatrixWorld(true); c.root.updateMatrixWorld(true); const M = c._runM;
      rows.push({ vel: G.vel, rp: CharView.an.rp, r: c.root.getWorldPosition(new V3()).toArray(), fR: by.footR.getWorldPosition(new V3()).toArray(), fL: by.footL.getWorldPosition(new V3()).toArray(), sR: M ? M.legs.R.stance : null, sL: M ? M.legs.L.stance : null, sc: c.root.getWorldScale(new V3()).x }); }
    Explore.tick = t0; return { rows: rows.slice(60), S: c.pm.gait.run.S, EXK: CharView.EXK, WS: Explore.WS }; });
  const rows = R.rows, ws = R.WS, avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const vel = avg(rows.map((r) => r.vel)); let cyc = 0; for (let i = 1; i < rows.length; i++) cyc += ((rows[i].rp - rows[i - 1].rp) % 1 + 1) % 1; cyc /= (rows.length - 1) / 60;
  const per = vel / cyc; // ground units (m) per cycle
  console.log(`ground ${vel.toFixed(3)} m/s, ${cyc.toFixed(3)} cycles/s, ${per.toFixed(3)} m per cycle (her body: S ${R.S} x EXK ${R.EXK} = ${(R.S * R.EXK).toFixed(3)})`);
  ok(Math.abs(per / (R.S * R.EXK) - 1) < 0.02, `t883u: on the map one run cycle covers her stride x her map scale (${per.toFixed(3)} m vs ${(R.S * R.EXK).toFixed(3)} m)`);
  const sl = []; for (const [fk, sk] of [['fR', 'sR'], ['fL', 'sL']]) { let cur = []; const fin = () => { if (cur.length >= 3) { const a = rows[cur[1]], z = rows[cur[cur.length - 1]], fd = [z[fk][0] - a[fk][0], z[fk][2] - a[fk][2]], rd = [z.r[0] - a.r[0], z.r[2] - a.r[2]], rn = Math.hypot(rd[0], rd[1]); if (rn > 1e-6) sl.push((fd[0] * rd[0] + fd[1] * rd[1]) / rn / rn); } cur = []; }; rows.forEach((r, i) => { if (r[sk]) cur.push(i); else fin(); }); fin(); }
  console.log('stance slide (foot travel / her travel):', sl.map((v) => v.toFixed(3)).join(' '));
  ok(sl.length >= 8 && sl.every((v) => Math.abs(v) < 0.03), `t883u: a planted foot stays put on the ground in every stance (${sl.length} stances, worst ${Math.max(...sl.map(Math.abs)).toFixed(3)} of her travel)`);
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? 'FAILED ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
