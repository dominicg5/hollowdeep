// (Dominic via Art, 2 Dec 2026, lockin_halo_v1) the lock-in halo: a flat glowing rune ring floats over her head while she is LOCKED IN - mining (standing at an ore
// node, striking) or in combat (engaged with a creature) - fades in and out smoothly, and is absent otherwise. Two cheap meshes, no lights, nothing of her body changed.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  await p.goto(URL); await p.waitForTimeout(1000); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 150000 }).catch(() => {}); await p.waitForTimeout(800);
  await p.evaluate(() => { const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f01_00'), WS = Explore.WS, k = Explore.reach(g.sx + WS * 9, g.sy); Explore.enter(k[0], k[1]); for (let i = 0; i < 6; i++) Explore.tick(1 / 30); });
  await p.waitForFunction(() => { Explore.tick(1 / 30); const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f01_00'); return g && g.inst; }, null, { timeout: 120000, polling: 100 }).catch(() => {});
  // the module + the hooks exist
  const K = await p.evaluate(() => ({ mod: typeof LockInHalo !== 'undefined', cfg: typeof LockInHalo !== 'undefined' ? { col: LockInHalo.CFG.COL, R: LockInHalo.CFG.R, Y: LockInHalo.CFG.Y } : null, isLockedIn: typeof CharView.isLockedIn, gear: CharView.isLockedIn && CharView.isLockedIn(), drill: typeof DRILL_CFG !== 'undefined' ? DRILL_CFG.HALO.col : null }));
  ok(K.mod && K.cfg.col === K.drill && K.isLockedIn === 'function', 'lock-in halo: the module is loaded, its colour is the drill halo\'s (0x3ff0e4) ' + JSON.stringify(K));
  // not locked in: no halo at all
  const I0 = await p.evaluate(() => { WorldGolems.disengage(); for (let i = 0; i < 40; i++) Explore.tick(1 / 30); return { lock: CharView.isLockedIn(), s: CharView.haloStats() }; });
  ok(I0.lock === null && (!I0.s || !I0.s.built || (!I0.s.visible && I0.s.alpha === 0)), 'not locked in (walking / standing): isLockedIn is null and no halo is drawn ' + JSON.stringify(I0));
  // combat: engaged with a golem -> 'fight', the halo fades IN smoothly (no pop), is 2 planes, no lights, above her head; then fades OUT when she disengages
  const C0 = await p.evaluate(() => { const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f01_00'); const e = WorldGolems.engage(g); const A = []; let lock = null; for (let i = 0; i < 90; i++) { Explore.tick(1 / 30); const s = CharView.haloStats(); A.push(s ? s.alpha : 0); lock = CharView.isLockedIn(); }
    const s = CharView.haloStats(); let maxStep = 0, mono = true; for (let i = 1; i < A.length; i++) { maxStep = Math.max(maxStep, Math.abs(A[i] - A[i - 1])); if (A[i] < A[i - 1] - 1e-6) mono = false; } return { e, lock, s, maxStep: +maxStep.toFixed(3), mono, first: A[0], last: A[A.length - 1] }; });
  ok(C0.e && C0.lock === 'fight' && C0.s && C0.s.visible && C0.last > 0.97 && C0.mono && C0.maxStep < 0.12 && C0.first < 0.12, 'combat (engaged with a golem): isLockedIn = fight; the halo fades in smoothly over ~1 s (max step ' + C0.maxStep + '/frame, monotone) to full ' + JSON.stringify(C0));
  ok(C0.s && C0.s.meshes === 2 && C0.s.lights === 0 && C0.s.tris <= 300 && C0.s.y > C0.s.top + 0.3 && C0.s.y < C0.s.top + 0.8, 'halo is cheap: 2 flat meshes (' + (C0.s && C0.s.tris) + ' tris), no lights, floating above her head (plane y ' + (C0.s && C0.s.y.toFixed(2)) + ' > her top ' + (C0.s && C0.s.top) + ')');
  const body = await p.evaluate(() => { const s = CharView.haloStats(); return s && s.top; });
  const O0 = await p.evaluate(() => { WorldGolems.disengage(); const A = []; for (let i = 0; i < 90; i++) { Explore.tick(1 / 30); A.push(CharView.haloStats().alpha); } let maxStep = 0, mono = true; for (let i = 1; i < A.length; i++) { maxStep = Math.max(maxStep, Math.abs(A[i] - A[i - 1])); if (A[i] > A[i - 1] + 1e-6) mono = false; } const s = CharView.haloStats(); return { lock: CharView.isLockedIn(), s, maxStep: +maxStep.toFixed(3), mono }; });
  ok(O0.lock === null && O0.s.alpha === 0 && !O0.s.visible && O0.mono && O0.maxStep < 0.12, 'disengaging: the halo fades OUT smoothly and is hidden at 0 ' + JSON.stringify(O0));
  const T1 = await p.evaluate(() => { const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f01_00'); WorldGolems.engage(g); for (let i = 0; i < 10; i++) Explore.tick(1 / 30); const a = CharView.isLockedIn(); const W = WorldGolems.W; W.ko = 5; Explore.tick(1 / 30); const b = CharView.isLockedIn(); W.ko = 0; WorldGolems.disengage(); Explore.tick(1 / 30); return { a, b, c: CharView.isLockedIn() }; });
  ok(T1.a === 'fight' && T1.b === null && T1.c === null, 'knocked out / walking off ends the lock: ' + JSON.stringify(T1));
  // mining: tap an ore node, wait until she stands at it with the pickaxe going -> 'mine'
  const M1 = await p.evaluate(() => { WorldGolems.disengage(); if (typeof Equip !== 'undefined' && !Equip.canMine()) Equip.equipPick(); Explore.EX.d = 7.6; for (let i = 0; i < 5; i++) Explore.tick(1 / 30); const h = Explore.here(); let best = null, bd = 1e9; for (const n of Explore.ORE.nodes) { const d = Math.hypot(n.x - h[0], n.y - h[1]); if (d < bd && Explore.oreStand(n)) { bd = d; best = n; } }
    if (!best) return { err: 'no node' }; const r = Explore.mineTap(best); const G = CharView.st.gnd; let f = 0, walkLock = null; for (; f < 1500 && !G.mine; f++) { Explore.tick(1 / 30); if (f === 3) walkLock = CharView.isLockedIn(); } return { r, f, mine: !!G.mine, walkLock }; });
  const M2 = await p.evaluate(() => { for (let i = 0; i < 60; i++) Explore.tick(1 / 30); return { lock: CharView.isLockedIn(), s: CharView.haloStats(), mining: !!Explore.ORE.mining }; });
  ok(M1.mine && M1.walkLock === null && M2.lock === 'mine' && M2.mining && M2.s.visible && M2.s.alpha > 0.97, 'mining (standing at the node, striking): isLockedIn = mine (not while she is still walking up to it), halo at full ' + JSON.stringify([M1, M2]));
  const M3 = await p.evaluate(() => { Explore.goTo(Explore.here()[0] + Explore.WS * 4, Explore.here()[1]); const A = []; for (let i = 0; i < 90; i++) { Explore.tick(1 / 30); A.push(CharView.haloStats().alpha); } return { lock: CharView.isLockedIn(), end: A[A.length - 1], s: CharView.haloStats() }; });
  ok(M3.lock === null && M3.end === 0 && !M3.s.visible, 'walking away from the node ends the lock and the halo fades out ' + JSON.stringify(M3));
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  console.log(fails ? 'FAILED ' + fails : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0); })();
