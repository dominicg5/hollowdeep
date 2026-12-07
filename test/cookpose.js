// Cooking pose (t1192u): while cooking at a fire she slightly bends her knees and reaches in, the same furnace reach clip (char3d), looping until she leaves or stops.
// Waits on game events (hd:cookstate / CharView.work) — no fixed delays except a short settle after a teleport.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof Cooking !== 'undefined' && typeof CharView !== 'undefined' && typeof FireProps !== 'undefined' && typeof IdleCook !== 'undefined', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} try { FirstGoal.dismiss(); } catch (e) {}
      const H = window.H = {};
      H.until = (fn, ms) => new Promise((res, rej) => { const t0 = performance.now(), f = () => { let v; try { v = fn(); } catch (e) { v = false; } if (v) return res(v); if (performance.now() - t0 > (ms || 20000)) return rej(new Error('timeout ' + fn)); setTimeout(f, 40); }; f(); });
      H.stack = (sp, r, n) => { const w = FishFood.SP[sp].min; FishFood.catchStack({ id: 0, sp, r, g: 'small', n, w, wSum: w * n, t: 0, L: 1, m: 'active', at: Date.now() }, { quiet: true }); };
      H.lv = (L) => { S.skills.cooking = Skills.xpToReach(L); };
    });

    const boot = await p.evaluate(() => ({ has: typeof Cooking.herJob === 'function', loop: COOKING_CFG.POSE && COOKING_CFG.POSE.LOOP_MS, sink: COOKING_CFG.POSE && COOKING_CFG.POSE.SINK, idle: Cooking.herJob() }));
    ok(boot.has && boot.loop > 0 && boot.sink < 1, 'Cooking.herJob and a milder-than-furnace POSE exist ' + JSON.stringify(boot));
    ok(boot.idle === null, 'herJob is null when she is not cooking');

    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} Cooking.close(); setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof FishDocks !== 'undefined' && FishDocks.ensure(), null, { timeout: 400000 });
    await p.evaluate(() => { try { FirstGoal.dismiss(); } catch (e) {} const d = FishDocks.list()[0], q = FishDocks.world(d, -12, 0, 0); Explore.enter(q[0], q[2], { d: 11, tilt: 0.42, az: 0, face: Math.atan2(d.Ux, d.Uy) }); });
    await p.waitForFunction(() => FireProps.info().camps >= 1 && FireProps.spots()[0] && FireProps.spots()[0].g && FireProps.spots()[0].g.visible, null, { timeout: 180000 });

    const R = await p.evaluate(async () => {
      const q = FireProps.spots()[0], WS = FishDocks.CFG.M, distM = q.r / WS + 0.08, ang = 0.15;
      const gx = q.x + Math.sin(ang) * distM * WS, gz = q.z + Math.cos(ang) * distM * WS;
      const face = Math.atan2(q.x - gx, q.z - gz);
      Explore.vantage(null);
      Explore.enter(gx, gz, { d: 5.6, tilt: 0.16, az: face + Math.PI / 2, face });
      await H.until(() => Cooking.worldFire(0) && Cooking.worldFire(0).near(), 120000);
      const lo = FISHING_CFG.FISH.find((r) => r[3] === 1)[0], r = FishFood.SP[lo].rarity;
      FishFood.st().stringer = []; H.stack(lo, r, 40); H.lv(20);
      if (IdleCombat.main()) IdleCombat.stop('quiet');
      const opened = Cooking.openWorld(0); Cooking.setQueue([lo]);
      const s = Cooking.start();
      await H.until(() => CharView.work && CharView.work.kind === 'cook' && CharView.work.w > 0.9, 20000);
      const mid = await H.until(() => { const w = CharView.work; return w && w.kind === 'cook' && w.w > 0.95 && w.u > 0.45 && w.u < 0.7 && { u: w.u, hip: w.hip, clip: w.clip, kind: w.kind, job: !!(Cooking.herJob && Cooking.herJob()) }; }, 8000);
      const rest = await H.until(() => { const w = CharView.work; return w && w.kind === 'cook' && w.w > 0.95 && w.u < 0.12 && { u: w.u, hip: w.hip }; }, 8000);
      Cooking.stop('stop'); Cooking.close();
      await H.until(() => !Cooking.herJob() && CharView.work && CharView.work.w < 0.05, 8000);
      const after = { job: Cooking.herJob(), w: CharView.work && CharView.work.w, kind: CharView.work && CharView.work.kind };
      return { opened, start: s, mid, rest, after, pickInHand: CharView.work && CharView.work.pickInHand };
    });
    console.log(JSON.stringify(R));
    ok(R.opened && R.start && R.start.ok && R.mid && R.mid.kind === 'cook' && R.mid.clip === 'reach' && R.mid.job, 'active cooking plays the cook reach pose (u=' + (R.mid && R.mid.u) + ')');
    ok(R.mid && R.mid.kind === 'cook' && R.mid.clip === 'reach' && R.mid.u > 0.45, 'mid-reach is on the cook reach clip (u=' + (R.mid && R.mid.u) + ')');
    ok(R.rest && R.mid && R.rest.u < 0.2, 'the loop returns toward rest between reaches (rest u=' + (R.rest && R.rest.u) + ', hip=' + (R.rest && R.rest.hip) + ')');
    ok(R.after && !R.after.job && (R.after.w || 0) < 0.05, 'stopping cooking blends the pose out');

    const I = await p.evaluate(async () => {
      const lo = FISHING_CFG.FISH.find((r) => r[3] === 1)[0], r = FishFood.SP[lo].rarity;
      FishFood.st().stringer = []; H.stack(lo, r, 40); H.lv(20);
      if (IdleCombat.main()) IdleCombat.stop('quiet');
      Cooking.close();
      const s = IdleCook.start([lo]);
      await H.until(() => CharView.work && CharView.work.kind === 'cook' && CharView.work.w > 0.9, 20000);
      const mid = await H.until(() => { const w = CharView.work; return w && w.kind === 'cook' && w.w > 0.95 && w.u > 0.45 && { u: w.u, hip: w.hip, kind: w.kind }; }, 8000);
      // walking off the fire should drop the pose (idle cooking itself may keep paying)
      const d = FishDocks.list()[0], far = FishDocks.world(d, -12, 0, 0);
      Explore.goTo(far[0], far[2]);
      await H.until(() => { const w = CharView.work, j = Cooking.herJob(); return (!j && (!w || w.w < 0.2)) && { gone: true, on: IdleCook.on(), w: w && w.w }; }, 240000);
      const after = { on: IdleCook.on(), job: Cooking.herJob(), w: CharView.work && CharView.work.w };
      if (IdleCook.on()) IdleCook.stop('stop');
      return { s, mid, after };
    });
    console.log(JSON.stringify(I));
    ok(I.s && I.s.ok && I.mid && I.mid.kind === 'cook', 'Idle cooking at the fire uses the same pose (u=' + (I.mid && I.mid.u) + ')');
    ok(I.after && !I.after.job, 'walking away from the fire drops the pose (idle may keep running) ' + JSON.stringify(I.after));

    ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
    console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
  } catch (e) { console.error(e); await b.close(); process.exit(1); }
})();
