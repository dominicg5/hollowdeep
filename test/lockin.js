// (Dominic via Art, 2 Dec 2026, lockin_halo_v1; t894u) the lock-in halo floats over her head ONLY while she is doing an activity in idle mode:
// S.idle.main.mode === 'combat' with a target and she is engaged, or mode 'mining' while she is actually mining. A manual fight or a manual mine must not show it.
// Fades in and out smoothly. Two cheap meshes, no lights, nothing of her body changed. IdleCombat itself lives in hd-idle (not this branch); the test stubs S.idle.main.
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

  const K = await p.evaluate(() => ({ mod: typeof LockInHalo !== 'undefined', cfg: typeof LockInHalo !== 'undefined' ? { col: LockInHalo.CFG.COL, R: LockInHalo.CFG.R, Y: LockInHalo.CFG.Y } : null, isLockedIn: typeof CharView.isLockedIn, drill: typeof DRILL_CFG !== 'undefined' ? DRILL_CFG.HALO.col : null }));
  ok(K.mod && K.cfg.col === K.drill && K.isLockedIn === 'function', 'lock-in halo: the module is loaded, its colour is the drill halo\'s (0x3ff0e4) ' + JSON.stringify(K));

  const I0 = await p.evaluate(() => { WorldGolems.disengage(); if (typeof S !== 'undefined') S.idle = { v: 1, main: null, last: null }; for (let i = 0; i < 40; i++) Explore.tick(1 / 30); return { lock: CharView.isLockedIn(), s: CharView.haloStats() }; });
  ok(I0.lock === null && (!I0.s || !I0.s.built || (!I0.s.visible && I0.s.alpha === 0)), 'standing / walking (no idle activity): isLockedIn is null and no halo is drawn ' + JSON.stringify(I0));

  // t894u: a MANUAL fight must not show the halo
  const MF = await p.evaluate(() => { const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f01_00'); S.idle = { v: 1, main: null, last: null }; const e = WorldGolems.engage(g); for (let i = 0; i < 60; i++) Explore.tick(1 / 30); return { e, eng: WorldGolems.W.eng, lock: CharView.isLockedIn(), s: CharView.haloStats() }; });
  ok(MF.e && MF.eng && MF.lock === null && (!MF.s || !MF.s.visible || MF.s.alpha === 0), 'manual fight (WorldGolems.engage, no S.idle.main): no halo ' + JSON.stringify(MF));

  // t894u: a MANUAL mine must not show the halo
  const MM = await p.evaluate(() => { WorldGolems.disengage(); S.idle = { v: 1, main: null, last: null }; if (typeof Equip !== 'undefined' && !Equip.canMine()) Equip.equipPick(); for (let i = 0; i < 5; i++) Explore.tick(1 / 30); const h = Explore.here(); let best = null, bd = 1e9; for (const n of Explore.ORE.nodes) { const d = Math.hypot(n.x - h[0], n.y - h[1]); if (d < bd && Explore.oreStand(n)) { bd = d; best = n; } }
    if (!best) return { err: 'no node' }; const r = Explore.mineTap(best); const G = CharView.st.gnd; let f = 0; for (; f < 1500 && !G.mine; f++) Explore.tick(1 / 30); for (let i = 0; i < 60; i++) Explore.tick(1 / 30); return { r, f, mine: !!G.mine, mining: !!Explore.ORE.mining, lock: CharView.isLockedIn(), s: CharView.haloStats() }; });
  ok(MM.mine && MM.mining && MM.lock === null && (!MM.s || !MM.s.visible || MM.s.alpha === 0), 'manual mining (standing at the node, no S.idle.main): no halo ' + JSON.stringify(MM));

  // leave the node so idle-combat tests start from a clean walker
  await p.evaluate(() => { const G = CharView.st.gnd; if (G) { G.mine = false; G.path = null; G.goal = null; } if (Explore.ORE) Explore.ORE.mining = null; WorldGolems.disengage(); S.idle = { v: 1, main: null, last: null }; for (let i = 0; i < 50; i++) Explore.tick(1 / 30); });

  // idle combat: stub S.idle.main the way hd-idle writes it (mode/target/state), then engage the same golem
  const C0 = await p.evaluate(() => { const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f01_00'); S.idle = { v: 1, main: { mode: 'combat', kind: g.kind, name: g.C.name, level: g.C.level, target: g.id, state: 'fighting', since: Date.now(), kills: 0, xp: 0, coins: 0 }, last: null };
    const e = WorldGolems.engage(g); const A = []; let lock = null; for (let i = 0; i < 90; i++) { Explore.tick(1 / 30); const s = CharView.haloStats(); A.push(s ? s.alpha : 0); lock = CharView.isLockedIn(); }
    const s = CharView.haloStats(); let maxStep = 0, mono = true; for (let i = 1; i < A.length; i++) { maxStep = Math.max(maxStep, Math.abs(A[i] - A[i - 1])); if (A[i] < A[i - 1] - 1e-6) mono = false; }
    return { e, lock, s, maxStep: +maxStep.toFixed(3), mono, first: A[0], last: A[A.length - 1], idle: !!(S.idle && S.idle.main) }; });
  ok(C0.e && C0.lock === 'fight' && C0.s && C0.s.visible && C0.last > 0.97 && C0.mono && C0.maxStep < 0.12 && C0.first < 0.12, 'idle combat (S.idle.main.mode = combat, target set, engaged): isLockedIn = fight; the halo fades in smoothly ' + JSON.stringify(C0));
  ok(C0.s && C0.s.meshes === 2 && C0.s.lights === 0 && C0.s.tris <= 300 && C0.s.y > C0.s.top + 0.3 && C0.s.y < C0.s.top + 0.8, 'halo is cheap: 2 flat meshes (' + (C0.s && C0.s.tris) + ' tris), no lights, floating above her head (plane y ' + (C0.s && C0.s.y && C0.s.y.toFixed(2)) + ' > her top ' + (C0.s && C0.s.top) + ')');

  // leaving idle hides it (main cleared), even if she were still engaged — here we also disengage, like IdleCombat.stop
  const O0 = await p.evaluate(() => { S.idle.main = null; WorldGolems.disengage(); const A = []; for (let i = 0; i < 90; i++) { Explore.tick(1 / 30); A.push((CharView.haloStats() || {}).alpha || 0); } let maxStep = 0, mono = true; for (let i = 1; i < A.length; i++) { maxStep = Math.max(maxStep, Math.abs(A[i] - A[i - 1])); if (A[i] > A[i - 1] + 1e-6) mono = false; } const s = CharView.haloStats(); return { lock: CharView.isLockedIn(), s, maxStep: +maxStep.toFixed(3), mono }; });
  ok(O0.lock === null && O0.s.alpha === 0 && !O0.s.visible && O0.mono && O0.maxStep < 0.12, 'leaving idle combat (S.idle.main cleared): the halo fades OUT smoothly and is hidden at 0 ' + JSON.stringify(O0));

  // idle combat with a target but not yet engaged (walking) does not show the halo
  const W0 = await p.evaluate(() => { const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f01_00'); WorldGolems.disengage(); S.idle = { v: 1, main: { mode: 'combat', kind: g.kind, target: g.id, state: 'walking' }, last: null }; /* (no ticks: with the real IdleCombat in the build, a tick would engage the nearby target at once; this checks the walking state alone) */ return { lock: CharView.isLockedIn(), eng: WorldGolems.W.eng, s: CharView.haloStats() }; });
  ok(W0.lock === null && !W0.eng && (!W0.s || !W0.s.visible || W0.s.alpha === 0), 'idle combat walking (main + target, not engaged): no halo yet ' + JSON.stringify(W0));

  // idle mining: stub mode 'mining' (reserved in hd-idle) and put her on a node
  const M1 = await p.evaluate(() => { WorldGolems.disengage(); S.idle = { v: 1, main: null, last: null }; if (typeof Equip !== 'undefined' && !Equip.canMine()) Equip.equipPick(); for (let i = 0; i < 5; i++) Explore.tick(1 / 30); const h = Explore.here(); let best = null, bd = 1e9; for (const n of Explore.ORE.nodes) { const d = Math.hypot(n.x - h[0], n.y - h[1]); if (d < bd && Explore.oreStand(n)) { bd = d; best = n; } }
    if (!best) return { err: 'no node' }; const r = Explore.mineTap(best); const G = CharView.st.gnd; let f = 0, walkLock = null; for (; f < 1500 && !G.mine; f++) { Explore.tick(1 / 30); if (f === 3) walkLock = CharView.isLockedIn(); }
    S.idle.main = { mode: 'mining', target: best && best.id || 'node', state: 'mining' }; for (let i = 0; i < 60; i++) Explore.tick(1 / 30); return { r, f, mine: !!G.mine, walkLock, lock: CharView.isLockedIn(), s: CharView.haloStats(), mining: !!Explore.ORE.mining }; });
  ok(M1.mine && M1.walkLock === null && M1.lock === 'mine' && M1.mining && M1.s.visible && M1.s.alpha > 0.97, 'idle mining (S.idle.main.mode = mining, actually striking): isLockedIn = mine; halo at full (no halo while walking up, before main is set) ' + JSON.stringify(M1));

  // leaving idle hides the halo even if she is still swinging
  const M3 = await p.evaluate(() => { S.idle.main = null; const A = []; for (let i = 0; i < 90; i++) { Explore.tick(1 / 30); A.push((CharView.haloStats() || {}).alpha || 0); } return { lock: CharView.isLockedIn(), end: A[A.length - 1], s: CharView.haloStats(), stillMine: !!(CharView.st.gnd && CharView.st.gnd.mine) }; });
  ok(M3.lock === null && M3.end === 0 && !M3.s.visible, 'leaving idle mining (S.idle.main cleared) hides the halo, even if she is still at the node ' + JSON.stringify(M3));

  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  console.log(fails ? 'FAILED ' + fails : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0); })();
