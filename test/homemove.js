// Mosby moves the home on a real-time timer (t1213u): Confirm does not lift the house onto a tortoise
// or walk it across the map. The house stays on its plot, cannot be entered until the wait ends (remaining
// time is shown), then stands on the picked spot (saved across reload). Bad spots are still refused.
// Waits on game events / waitForFunction, not fixed delays.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOT = process.env.SHOT || '/workspace/hd-notes/screens/mosby_timer';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL);
  await p.waitForFunction(() => typeof closeModalQuiet === 'function' && typeof setTab === 'function', null, { timeout: 60000 });
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof Explore !== 'undefined' && Explore.on, null, { timeout: 240000 });
  await p.waitForFunction(() => M3.models === 'ready' && typeof HomeMove !== 'undefined' && typeof MosbyTalk !== 'undefined', null, { timeout: 200000 });
  await p.evaluate(() => { window.__hm = []; window.addEventListener('hd:homemove', (e) => window.__hm.push(e.detail)); });

  const r0 = await p.evaluate(async () => { const WS = Explore.WS, F = Explore.ledgeFront();
    if (!CharView.homeState().ports.c) CharView.plugPort('c', 'mithril', 'to'); if (Craft.get('bag', 'tether:mithril') < 3000) Craft.add('bag', 'tether:mithril', 4000); Explore.dropCreate(); S.gold = 5000;
    const P = W.player; let spot = null; for (let k2 = 0; k2 < 400 && !spot; k2++) { const a = k2 * 2.399, d = WS * (70 + k2 * 1.2), x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d; if (HomeMove.check(x, y).ok && MosbyTalk.route(x, y)) spot = [x, y]; }
    const bad = { water: null, house: null }; for (const lk of (GRAND.water && GRAND.water.lakes) || []) { const w = HomeMove.check(lk.x, lk.y).why; if (w !== 'giant' && w !== 'edge') { bad.water = w; break; } }
    const nb = M3.solids().find((q) => !q.player); bad.house = HomeMove.check(nb.x + 5, nb.y).why; const gl = Mosby.GLOOP.reduce((q, w) => (Math.hypot(w[0], w[1]) < Math.hypot(q[0], q[1]) ? w : q)); bad.giant = HomeMove.check(gl[0], gl[1]).why;
    MosbyTalk.open(); MosbyTalk.go('pick'); const badCard = MosbyTalk.card(nb.x + 5, nb.y); const badStep = MosbyTalk.step, badSay = document.querySelector('#mosDlg .mdWell p').textContent; MosbyTalk.close();
    return { P0: [P.x, P.y], F0: [F.x, F.y], spot, bad, badCard: !!badCard, badStep, badSay, drop: Explore.dropState().list.length, etaSec: spot ? MosbyTalk.route(spot[0], spot[1]).eta : null }; });
  console.log(JSON.stringify(r0));
  ok(!!r0.spot, 'a valid spot for the house');
  ok(r0.bad.water === 'water' && r0.bad.house === 'house' && r0.bad.giant === 'giant', 'water, a neighbour\'s plot and the giant\'s walk are refused');
  ok(!r0.badCard && r0.badStep === 'badspot' && /not there/.test(r0.badSay), `picking a bad spot: Mosby says so and lets you pick again ("${r0.badSay}")`);
  ok(r0.etaSec >= 1, `Trip time comes from HOME_MOVE_CFG (${r0.etaSec && r0.etaSec.toFixed(0)} s)`);

  const r1 = await p.evaluate(async (sp) => { const R = MosbyTalk.card(sp[0], sp[1]); document.querySelector('#mosCard [data-a=confirm]').click();
    return { fee: R.fee, eta: R.eta, sent: MosbyTalk.step, say: document.querySelector('#mosDlg .mdWell p') && document.querySelector('#mosDlg .mdWell p').textContent }; }, r0.spot);
  await p.waitForFunction(() => typeof HomeMove !== 'undefined' && HomeMove.pending && HomeMove.pending() && window.__hm.some((e) => e.why === 'depart'), null, { timeout: 15000 });
  const mid = await p.evaluate(() => { const P = W.player, sol = M3.solids().find((q) => q.player), T = S.mosbyTrip;
    const blocked = HomeMove.blockEnter();
    return { away: !!P.away, sol: !!sol, atOld: !!(sol && Math.hypot(sol.x - P.x, sol.y - P.y) < 1), tortVis: !!(Mosby.MS.g && Mosby.MS.g.visible), houseOnBack: !!Mosby.MS.houseKey && !!(Mosby.MS.g && Mosby.MS.g.visible),
      pending: HomeMove.pending(), left: HomeMove.leftMs(), leftText: HomeMove.leftText(), blocked, blockText: HomeMove.lastBlock && HomeMove.lastBlock.text, toast: Array.from(document.querySelectorAll('#toasts .toast, .toast')).map((e) => e.textContent).join(' | '),
      eta: T && T.eta, done: !!(T && T.done), ev: window.__hm.slice() }; });
  console.log(JSON.stringify({ r1, mid }));
  ok(r1.sent === 'sent' && /I.ll move it for you/.test(r1.say || '') && /won.t be able to go in/.test(r1.say || ''), `Mosby says he will move the home ("${r1.say}")`);
  ok(mid.pending && !mid.away && mid.sol && mid.atOld, 'Confirm: the house stays on its plot (still there, not away)');
  ok(!mid.tortVis && !mid.houseOnBack, 'no transport tortoise walking the house across the map');
  ok(mid.blocked && mid.left > 0 && /can.t be entered/.test(mid.blockText || '') && /left/.test(mid.blockText || ''), `cannot enter; remaining time is shown ("${mid.blockText}")`);
  ok(/can.t be entered/.test(mid.toast || mid.blockText || ''), 'the can\'t-enter message reached the toast or block text');

  if (SHOT) {
    const fs = require('fs'); fs.mkdirSync(SHOT, { recursive: true });
    await p.evaluate(() => {
      for (const id of ['hdBoot', 'cityLoader']) { const e = document.getElementById(id); if (e) { e.classList.remove('on'); e.classList.add('hidden', 'out'); e.style.display = 'none'; } }
      document.querySelectorAll('#toasts .toast, .toast').forEach((e) => e.remove());
      if (typeof setTab === 'function') setTab('city');
      const F = Explore.ledgeFront(), WS = Explore.WS, k = Explore.reach(F.x + WS * 14, F.y + WS * 10);
      Explore.enter(k[0], k[1]); const E = Explore.EX; E.az = Math.atan2(k[0] - W.player.x, k[1] - W.player.y); E.d = 14; E.tilt = 0.22;
      for (let i = 0; i < 12; i++) Explore.tick(1 / 30);
      HomeMove.blockEnter();
    });
    await p.waitForFunction(() => { const t = document.querySelector('#toasts .toast, .toast'); return t && /can.t be entered/.test(t.textContent || ''); }, null, { timeout: 10000 });
    await p.screenshot({ path: SHOT + '/cant-enter.png', timeout: 120000 });
  }

  // mid-timer reload: still pending, house still at the old plot, still blocked
  await p.evaluate(() => { try { save(); } catch (e) {} });
  await p.reload();
  await p.waitForFunction(() => typeof closeModalQuiet === 'function' && typeof setTab === 'function', null, { timeout: 60000 });
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof Explore !== 'undefined' && Explore.on && M3.models === 'ready' && typeof HomeMove !== 'undefined', null, { timeout: 240000 });
  const rRel = await p.evaluate((P0) => { const P = W.player, sol = M3.solids().find((q) => q.player), WS = Explore.WS;
    return { pending: HomeMove.pending(), away: !!P.away, dOld: Math.hypot(P.x - P0[0], P.y - P0[1]) / WS, sol: !!sol, left: HomeMove.leftMs(), blocked: HomeMove.pending() && HomeMove.leftMs() > 0 }; }, r0.P0);
  console.log(JSON.stringify(rRel));
  ok(rRel.pending && rRel.blocked && !rRel.away && rRel.dOld < 0.5 && rRel.sol, `after a reload mid-timer the house is still on the old plot and cannot be entered (${(rRel.left / 1000).toFixed(0)} s left)`);

  // finish the wait on the wall clock (no walking animation), then the house is at the new spot
  const r2 = await p.evaluate(async ([sp, P0, F0]) => {
    const T = S.mosbyTrip, arrived = new Promise((res) => { const fn = (e) => { if (e.detail && e.detail.why === 'arrive') { window.removeEventListener('hd:homemove', fn); res(true); } }; window.addEventListener('hd:homemove', fn); if (T && T.done) res(true); });
    const tEnd = T.t0 + T.eta * 1000 + 250; HomeMove.tNow = tEnd; if (Mosby.MS) Mosby.MS.tNow = tEnd; HomeMove.tick(tEnd); if (typeof Mosby !== 'undefined' && Mosby.tick) Mosby.tick(0.05);
    await Promise.race([arrived, new Promise((res) => setTimeout(() => res(!!(S.mosbyTrip && S.mosbyTrip.done)), 4000))]);
    const WS = Explore.WS, P = W.player, F = Explore.ledgeFront(), sol = M3.solids().find((q) => q.player), D = W.playerDoor, R = TetherTap.routes(), dr = R.find((t) => t.kind === 'drop'), L = Explore.tetherList(), door = L.find((q) => q.key === 'door');
    const oldSolid = M3.solids().some((q) => Math.hypot(q.x - P0[0], q.y - P0[1]) < WS * 3), oldWalk = Explore.clsAt(P0[0], P0[1]);
    const DS = Explore.dropState(), drop0 = DS && DS.list && DS.list[0], dropStart = (dr && dr.pts && dr.pts[0]) ? Math.hypot(dr.pts[0][0] - F.x, dr.pts[0][1] - F.y) / WS : null, drLen = drop0 ? drop0.len : null;
    Explore.teleportTo('door'); for (let i = 0; i < 5; i++) Explore.tick(1 / 30); const h = Explore.here();
    const canEnter = !HomeMove.blockEnter();
    return { done: T.done, pending: HomeMove.pending(), away: !!P.away, dSpot: Math.hypot(P.x - sp[0], P.y - sp[1]) / WS, sol: sol && Math.hypot(sol.x - sp[0], sol.y - sp[1]) / WS, doorD: D && Math.hypot(D.x - sp[0], D.y - sp[1]) / WS, frontD: Math.hypot(F.x - sp[0], F.y - sp[1]) / WS,
      frontMoved: Math.hypot(F.x - F0[0], F.y - F0[1]) / WS, orbDoor: door && Math.hypot(door.x - F.x, door.y - F.y) / WS, dropStart, drLen, oldSolid, oldWalk, tpD: Math.hypot(h[0] - F.x, h[1] - F.y) / WS, saved: S.homeAt && [S.homeAt.x, S.homeAt.y], tortVis: !!(Mosby.MS.g && Mosby.MS.g.visible), canEnter }; }, [r0.spot, r0.P0, r0.F0]);
  console.log(JSON.stringify(r2));
  ok(r2.done && !r2.pending && !r2.away && r2.dSpot < 0.5 && r2.sol < 0.5, `when the timer ends the house itself stands on the picked spot (${r2.dSpot != null ? r2.dSpot.toFixed(1) : '?'} m)`);
  ok(r2.canEnter, 'the home can be entered once the timer ends');
  ok(r2.doorD < 10 && r2.frontD < 14 && r2.frontMoved > 30, `its door and front-door spot moved with it (door ${r2.doorD && r2.doorD.toFixed(1)} m from the centre, front ${r2.frontMoved && r2.frontMoved.toFixed(0)} m from before)`);
  ok(r2.orbDoor < 1, 'the door teleport target is the new door'); ok(r2.tpD < 8, `Teleport to the Ledge door lands at the new door (${r2.tpD && r2.tpD.toFixed(1)} m)`);
  if (r2.dropStart != null) ok(r2.dropStart < 6 && r2.drLen > 0, `the drop tether re-routes from the new door (starts ${r2.dropStart && r2.dropStart.toFixed(1)} m from it, ${r2.drLen} m laid)`);
  else ok(true, 'no drop tether to re-route (field drops are retired on this build)');
  ok(!r2.oldSolid && r2.oldWalk, 'the old plot is empty and walkable'); ok(!r2.tortVis, 'no transport tortoise is on the map'); ok(!!r2.saved, 'the new home spot is saved');

  await p.evaluate(() => { HomeMove.tNow = null; if (Mosby.MS) Mosby.MS.tNow = null; try { save(); } catch (e) {} });
  await p.reload();
  await p.waitForFunction(() => typeof closeModalQuiet === 'function' && typeof setTab === 'function', null, { timeout: 60000 });
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && Explore.on && M3.models === 'ready' && typeof HomeMove !== 'undefined', null, { timeout: 240000 });
  const r3 = await p.evaluate((sp) => { const WS = Explore.WS, P = W.player, F = Explore.ledgeFront(), sol = M3.solids().find((q) => q.player);
    return { dSpot: Math.hypot(P.x - sp[0], P.y - sp[1]) / WS, sol: sol && Math.hypot(sol.x - sp[0], sol.y - sp[1]) / WS, frontD: Math.hypot(F.x - sp[0], F.y - sp[1]) / WS, away: !!P.away, pending: HomeMove.pending() }; }, r0.spot);
  console.log(JSON.stringify(r3));
  ok(r3.dSpot < 0.5 && r3.sol < 0.5 && r3.frontD < 14 && !r3.away && !r3.pending, 'after a reload the house (and its door) are still on the new spot');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 2).join(' | '));
  console.log(fails ? fails + ' FAIL' : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0); })();
