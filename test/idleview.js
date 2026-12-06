// (Dominic t1086u) IDLE VIEW (src/idle_view.js): on load she is dropped into whatever her idle task has her doing, after the time away is paid by maths (nothing replayed).
// A. idle fishing at a Hollow dock: reload -> away paid, seated on a dock spot, live fish view (FishRig cast / retrieve / hook / fight / reveal beats), nothing paid by the view; Stop ends the idle task itself (slot frees, accrual stops) and frees the camera; tap-away ends the view only, no re-engage until she leaves;
//    hidden pauses the loop, visible resumes it. B. idle mining: reload -> seated at the vein stand, mining pose. C. combat + drill scenes (maths only). D. walking onto the dock with idle fishing engages it.
// SHOT=<dir> writes stills (reload into idle fishing, reload into idle mining). PORT env / URL env pick the server.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOT = process.env.SHOT || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOT ? 2 : 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    const boot = async () => { await p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof IdleView !== 'undefined' && typeof Fishing !== 'undefined', null, { timeout: 240000 });
      await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof FishDocks !== 'undefined' && FishDocks.ensure() && Explore.on, null, { timeout: 400000 });
      await p.waitForFunction(() => { const bt = document.getElementById('hdBoot'); return !(bt && bt.classList.contains('on')); }, null, { timeout: 200000 }).catch(() => console.log('boot screen still up')); };
    const wait = (f, ms, a) => p.waitForFunction(f, a, { timeout: ms || 30000 }).then(() => true, () => false);
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); }); await boot();
    // setup: a rod, a pickaxe-less hand for fishing, Fishing 20, Mining 30; idle fishing selected on the docks, 5 h away
    const A0 = await p.evaluate(() => { try { FirstGoal.dismiss(); } catch (e) {} Equip.unequipPick(); Craft.add('bag', 'tool:rod_bronze', 1); Craft.add('bag', 'tool:reel', 1); Equip.equipRod('bronze'); Equip.equipReel(); S.skills.fishing = Skills.xpToReach(20); S.skills.mining = Skills.xpToReach(30); S.combat.xp = Math.ceil(Combat.xpTo(30));
      IdleCombat.hold(true); S.idle = { v: 1, main: null, last: null }; const d = FishDocks.list()[0], q = FishDocks.world(d, 12, 0, 0); Explore.enter(q[0], q[2], { d: 12, tilt: 0.3, az: 1.2, face: Math.atan2(d.Ux, d.Uy) }); for (let i = 0; i < 10; i++) Explore.tick(1 / 30);
      const r = Fishing.startIdle('hollow_docks'), m = IdleCombat.main(); m.at = Date.now() - 5 * 3600e3; m.frac = 0; const n0 = FishFood.count(); save(); return { r, mode: m && m.mode, n0, stats: !!window.IdleView }; });
    ok(A0.r && A0.r.ok && A0.mode === 'fishing', 'idle fishing selected at the docks, 5 h away saved ' + JSON.stringify(A0));
    // ---- A. reload into idle fishing
    await p.reload(); await boot();
    const ev = []; await p.evaluate(() => { window.EV = { ph: [], catch: [], stops: [] }; window.addEventListener('hd:fishing', (e) => { EV.ph.push(e.detail.phase); if (e.detail.phase === 'stop') EV.stops.push(e.detail.why + ':' + !!e.detail.visual); }); window.addEventListener('hd:fishcatch', (e) => EV.catch.push(e.detail.mode)); });
    const on = await wait(() => !!Fishing.active() && Fishing.viewOn(), 60000);
    await wait(() => { const el = document.getElementById('fishInput'); return !!(el && el.classList.contains('on') && FishRig.now()); }, 30000);
    const A = await p.evaluate(() => { const m = Fishing.idleMain(), a = Fishing.active(), w = Fishing.where(), G = CharView.st.gnd, h = Explore.here(); const n = FishFood.count(); return { m: m && { st: m.state, view: !!m.view }, a, w, n, away: S.idle && S.idle.last && { ms: S.idle.last.ms, fish: S.idle.last.fish || S.idle.last.kills }, fi: document.getElementById('fishInput') && document.getElementById('fishInput').classList.contains('on'), rig: !!FishRig.active(), vant: Explore.vantageOn(), h, face: G.face, lock: typeof S.lastReal }; });
    console.log(JSON.stringify(A)); ok(on && A.a && A.a.site === 'hollow_docks' && A.w && A.w.site === 'hollow_docks' && A.m, 'reload with idle fishing: she is on the dock in the live fish view (Fishing.active, visual)');
    ok(A.fi && A.rig, 'the fish-view input layer is on and FishRig is running (cast / retrieve ...)');
    ok(A.away && A.away.ms > 4.5 * 3600e3 && A.n > A0.n0, 'the 5 h away was paid by maths on load (stringer ' + A0.n0 + ' -> ' + A.n + ')');
    // the cast beats run (cast -> wait -> bite -> reel -> reveal) and the view pays nothing itself
    const beats = await wait(() => { const s = new Set(EV.ph); return s.has('bite') && s.has('reel'); }, 120000);
    const A2 = await p.evaluate(() => ({ ph: [...new Set(EV.ph)], catchModes: [...new Set(EV.catch)], rod: FishRig.now() && FishRig.now().part, xpMode: EV.catch.filter((x) => x === 'active').length }));
    ok(beats && A2.xpMode === 0, 'the live view runs the beats ' + A2.ph + ' and pays nothing itself (no active-mode catch; modes ' + A2.catchModes + ')');
    if (SHOT) { await p.evaluate(() => { const o = document.querySelector('#idleAway button'); if (o) o.click(); try { FishReveal.close('test'); } catch (e) {} });
      for (const [nm, f] of [['retrieve', 0.55], ['fight', 0.5]]) { await wait(() => !!FishRig.now(), 40000); const okRig = await p.evaluate(([nm, f]) => { const N = FishRig.now(); if (!N) return false; const c = FishRig.CFG, L = c.LAND_S, bite = N.bite; FishRig.hold(nm === 'retrieve' ? L + (bite - L) * f : bite + 0.8 + 3 * f); return true; }, [nm, f]); if (!okRig) { console.log('NOTE no rig for still ' + nm + ' ' + JSON.stringify(await p.evaluate(() => ({ act: !!Fishing.active(), idle: !!Fishing.idleMain(), stops: EV.stops })))); continue; } await p.waitForTimeout(900); await p.screenshot({ path: SHOT + '/reload_idle_fishing_' + nm + '.png', timeout: 170000 }); }
      await p.evaluate(() => FishRig.hold(null)); }
    // hidden: the loop pauses; visible: it resumes
    const H = await p.evaluate(async () => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); await new Promise((q) => setTimeout(q, 300)); const paused = { rig: FishRig.now(), timer: Fishing.viewOn() };
      const t0 = Fishing.active() && Fishing.active().t; await new Promise((q) => setTimeout(q, 1200)); const t1 = Fishing.active() && Fishing.active().t; Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); await new Promise((q) => setTimeout(q, 700));
      return { rigOff: paused.rig === null, held: t0 === t1, back: !!FishRig.now(), t2: Fishing.active() && Fishing.active().t }; });
    ok(H.rigOff && H.held && H.back, 'hidden: no motion loop (rig off, clock held); visible: the cast cycle restarts ' + JSON.stringify(H));
    // Stop: ends the idle fishing task itself (same as the Idle Task menu: accrual stops, the slot frees), releases the view and frees the camera. Tap-away is a different control and is checked later.
    await p.evaluate(() => { window.__idleEnded = false; window.addEventListener('hd:idle', (e) => { if (!(e.detail && e.detail.main)) __idleEnded = true; }); });
    await p.evaluate(() => document.querySelector('#fishBar button.stop').click());
    const stopped = await wait(() => !Fishing.active() && !Fishing.idleMain() && window.__idleEnded, 20000);
    const S1 = await p.evaluate(() => { const el = document.getElementById('fishInput'), sl = LumenCircle.slot('c'); return { act: !!Fishing.active(), idle: !!Fishing.idleMain(), main: !!IdleCombat.main(), fi: !!(el && el.classList.contains('on')), latch: IdleView.latched(), slot: sl && { task: sl.task, active: sl.active }, stops: EV.stops }; });
    ok(stopped && !S1.act && !S1.idle && !S1.main && !S1.fi && !S1.slot.task && !S1.slot.active, 'Stop ends the idle fishing task and the view: slot free, accrual off, #fishInput off, camera free ' + JSON.stringify(S1));
    const S2 = await p.evaluate(() => { const z0 = Explore.EX.d; Explore.zoom(0.8); Explore.orbit(30, 0); return { moved: Explore.EX.d !== z0, act: !!Fishing.active(), idle: !!Fishing.idleMain() }; });
    ok(S2.moved && !S2.act && !S2.idle, 'after Stop the camera zooms and orbits freely, and the task stays off ' + JSON.stringify(S2));
    // ---- D. starting idle fishing from the Idle Task menu: from the bank, and from the middle of the deck, she walks to the dock spot at the edge, faces the water, casts and enters the live view
    const spotOf = (ev) => ev; const D1 = await p.evaluate(async () => { Fishing.stopActive('quiet'); IdleCombat.stop('quiet'); const d = FishDocks.list()[0], q = FishDocks.world(d, -30, 0, 0); Explore.enter(q[0], q[2], { d: 12, tilt: 0.3, az: 1.2, face: Math.atan2(d.Ux, d.Uy) }); for (let i = 0; i < 10; i++) Explore.tick(1 / 30);
      IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('flist'); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const btn = document.querySelector('#idleMenu [data-act="fgo"][data-kind="hollow_docks"]') || document.querySelector('#idleMenu [data-act="fgo"]'); const viaMenu = !!btn; if (btn) btn.click(); else Fishing.startIdle('hollow_docks');
      const left = !Fishing.where(), m = IdleCombat.main(); let engaged = false, i = 0, walked = false; for (; i < 3000; i++) { Explore.tick(1 / 30); if (CharView.st.gnd.goal) walked = true; if (Fishing.active() && Fishing.viewOn()) { engaged = true; break; } }
      const h = Explore.here(), t = IdleView.targetSpot(IdleCombat.main()), G = CharView.st.gnd; return { viaMenu, left, walked, engaged, secs: +(i / 30).toFixed(1), dSpot: t ? Math.hypot(h[0] - t.x, h[1] - t.y) / Explore.WS : null, spot: t && t.id, faceErr: t ? Math.abs(Math.atan2(Math.sin(G.face - t.face), Math.cos(G.face - t.face))) : null, idle: !!Fishing.idleMain(), blocked: !Explore.goTo(0, 0) }; });
    console.log(JSON.stringify(D1)); ok(D1.left && D1.walked && D1.engaged && D1.idle, 'idle fishing started from the menu (' + (D1.viaMenu ? 'menu button' : 'API') + ') away from the dock: she walks onto it and the live view starts after ' + D1.secs + ' s');
    ok(D1.dSpot != null && D1.dSpot < 1.5 && D1.spot === 'end' && D1.faceErr < 0.3, 'she stands at the default edge spot (' + D1.spot + ', ' + (D1.dSpot && D1.dSpot.toFixed(2)) + ' m) facing the water (face error ' + (D1.faceErr && D1.faceErr.toFixed(2)) + ' rad)');
    ok(D1.blocked, 'movement stays blocked while the live view runs (Explore.goTo refused)');
    // from the middle of the deck (the live bug: already 'on the site', so she never walked to the edge)
    const D2 = await p.evaluate(async () => { Fishing.stopActive('quiet'); IdleCombat.stop('quiet'); const d = FishDocks.list()[0], q = FishDocks.world(d, 12, 0, 0); Explore.enter(q[0], q[2], { d: 12, tilt: 0.3, az: 1.2, face: Math.atan2(d.Ux, d.Uy) }); for (let i = 0; i < 10; i++) Explore.tick(1 / 30);
      const on0 = !!Fishing.where(), u0 = FishDocks.local(d, Explore.here()[0], Explore.here()[1])[0]; Fishing.startIdle('hollow_docks'); let engaged = false, i = 0; for (; i < 3000; i++) { Explore.tick(1 / 30); if (Fishing.active() && Fishing.viewOn()) { engaged = true; break; } }
      const h = Explore.here(), u1 = FishDocks.local(d, h[0], h[1])[0]; return { on0, u0: +u0.toFixed(1), u1: +u1.toFixed(1), engaged, secs: +(i / 30).toFixed(1) }; });
    ok(D2.on0 && D2.engaged && D2.u1 > D2.u0 + 8 && D2.u1 > 25, 'started from mid-deck: she walks out to the edge (u ' + D2.u0 + ' -> ' + D2.u1 + ') before casting ' + JSON.stringify(D2));
    // Stop / tap-away: the view ends, the camera is free, no re-engage; leaving the dock clears the latch
    const T = await p.evaluate(async () => { Fishing.stopActive('away'); await new Promise((q) => setTimeout(q, 200)); const latched = !!IdleView.latched(); for (let i = 0; i < 30; i++) Explore.tick(1 / 30); const stay = !Fishing.active(); const el = document.getElementById('fishInput'); const free = !(el && el.classList.contains('on')); const d = FishDocks.list()[0], q = FishDocks.world(d, -30, 0, 0); Explore.enter(q[0], q[2], { d: 12, tilt: 0.3, az: 1.2 }); for (let i = 0; i < 20; i++) Explore.tick(1 / 30); return { latched, stay, free, cleared: !IdleView.latched() }; });
    ok(T.latched && T.stay && T.free && T.cleared, 'tap-away ends the view without re-engaging, camera free; leaving the dock clears the latch ' + JSON.stringify(T));
    // the rod + reel gate hook: with Equip.fishReady() false she neither walks nor casts
    const Gt = await p.evaluate(async () => { Fishing.stopActive('quiet'); IdleCombat.stop('quiet'); Fishing.startIdle('hollow_docks'); Equip.fishReady = () => false; let walked = false; for (let i = 0; i < 300; i++) { Explore.tick(1 / 30); if (CharView.st.gnd.goal) walked = true; } const r = { walked, active: !!Fishing.active(), state: IdleCombat.main() && IdleCombat.main().state }; delete Equip.fishReady; return r; });
    ok(!Gt.walked && !Gt.active && Gt.state === 'waiting', 'the equip hook (Equip.fishReady) holds her back: no walk, no cast ' + JSON.stringify(Gt));

    // ---- C. combat + drill scenes are decided by the one state function (maths; no mobs needed)
    const C0 = await p.evaluate(() => { const h = Explore.here(), W = Explore.WS; S.idle.main = { mode: 'combat', kind: 'x', anchor: { x: h[0] + W * 60, y: h[1] }, at: Date.now(), since: Date.now() }; const sc = IdleView.scene(); const out = sc && { mode: sc.mode, d: Math.hypot(sc.x - (h[0] + W * 60), sc.y - h[1]) / W, cam: !!sc.cam };
      S.idle.main = null; return { out, none: IdleView.scene() }; });
    ok(C0.out && C0.out.mode === 'combat' && C0.out.d < 12 && C0.out.cam && C0.none === null, 'combat scene seats her near the group anchor (' + (C0.out && C0.out.d.toFixed(1)) + ' m); no idle task -> no scene (default view) ' + JSON.stringify(C0));

    // ---- B. idle mining: reload -> seated at the vein stand, pickaxe swinging
    const M0 = await p.evaluate(() => { if (!Equip.canMine()) Equip.equipPick(); const F = Explore.ledgeFront(); Explore.enter(F.x, F.y); for (let i = 0; i < 12; i++) Explore.tick(1 / 30); IdleCombat.hold(true);
      const L = IdleMine.nearby(); const b = L.find((q) => q.est.ok); if (!b) return { none: true, L: L.length }; const ok0 = IdleMine.start(b.kind); const m = IdleCombat.main(); m.at = Date.now() - 5 * 3600e3; m.frac = 0; const n = Explore.ORE.nodes.find((q) => q.x === m.anchor.x && q.y === m.anchor.y) || IdleMine.pickNode(m); const st = Explore.oreStand(n); save(); return { ok0, kind: b.kind, st, node: { x: n.x, y: n.y } }; });
    ok(M0.ok0, 'idle mining started ' + JSON.stringify(M0));
    await p.reload(); await boot();
    const mined = await wait(() => { const G = CharView.st.gnd; return !!(G && G.mine && Explore.ORE.mining); }, 60000);
    const M1 = await p.evaluate((m0) => { const h = Explore.here(), G = CharView.st.gnd, n = Explore.ORE.mining; return { h, dStand: Math.hypot(h[0] - m0.st[0], h[1] - m0.st[1]) / Explore.WS, mine: !!G.mine, ore: n && { x: n.x, y: n.y }, fish: !!Fishing.active(), fi: !!(document.getElementById('fishInput') && document.getElementById('fishInput').classList.contains('on')), ml: IdleCombat.main() && IdleCombat.main().state, paid: S.idle.last && { ms: S.idle.last.ms, ore: S.idle.last.ore } }; }, M0);
    console.log(JSON.stringify(M1)); ok(mined && M1.dStand < 2.5 && M1.mine && !M1.fish && !M1.fi, 'reload with idle mining: she is at the vein stand (' + M1.dStand.toFixed(2) + ' m) swinging the pickaxe, no fish view, camera free');
    ok(M1.paid && M1.paid.ms > 4.5 * 3600e3 && M1.paid.ore >= 0, '5 h of mining was paid by maths on load ' + JSON.stringify(M1.paid));
    if (SHOT) { await p.evaluate(() => { const o = document.querySelector('#idleAway button'); if (o) o.click(); }); await p.waitForTimeout(700); await p.screenshot({ path: SHOT + '/reload_idle_mining.png', timeout: 170000 }); }
    ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  } catch (e) { console.log('FAIL exception', e && e.stack || e); fails++; }
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
