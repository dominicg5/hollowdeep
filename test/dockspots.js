// GD-118 (Dominic 4 Dec t1047u): pulsing spots on the water off the Hollow docks' edges, shown only while she stands on a dock; a tap walks her to the plank beside it and
// starts fishing with the existing flow. Numbers in DOCK_SPOTS_CFG. SHOT=<path.jpg> saves the still (spots on screen, iPhone portrait).
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: process.env.SHOT ? 2 : 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof Fishing !== 'undefined' && typeof DockSpots !== 'undefined' && typeof IdleCombat !== 'undefined', null, { timeout: 180000 });
    await p.evaluate(() => { IdleCombat.hold(true); try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof FishDocks !== 'undefined' && FishDocks.ensure(), null, { timeout: 400000 });
    const wait = (f, ms) => p.waitForFunction(f, null, { timeout: ms || 30000 }).then(() => true, () => false);
    // off the dock (the bank behind dock 0): no spots
    const A = await p.evaluate(() => { try { FirstGoal.dismiss(); } catch (e) {} const d = FishDocks.list()[0], q = FishDocks.world(d, -30, 0, 0); Explore.enter(q[0], q[2], { d: 15, tilt: 0.3, az: 1.57, face: Math.atan2(d.Ux, d.Uy) }); return { where: Fishing.where() }; });
    await p.waitForTimeout(800);
    const A2 = await p.evaluate(() => ({ n: DockSpots.list().length, dom: document.querySelectorAll('#dockSpots .ds').length, where: Fishing.where() }));
    ok(!A2.where && A2.n === 0 && A2.dom === 0, 'on the bank (not on a dock): no spots ' + JSON.stringify(A2));
    // on dock 0's main deck: the spots appear, round tap targets >= 44 px, pulsing, no text, inside the screen
    await p.evaluate(() => { const d = FishDocks.list()[0], q = FishDocks.world(d, 22, 0, 0); Explore.enter(q[0], q[2], { d: 15, tilt: 0.3, az: 1.57, face: Math.atan2(d.Ux, d.Uy) }); });
    await p.waitForTimeout(400); await p.evaluate(() => { const d = FishDocks.list()[0], R = DOCK_SPOTS_CFG.SITES.hollow_docks; let x = 0, y = 0, h = 0; for (const s of R.SPOTS) { const q = FishDocks.world(d, s.at[0], s.at[1], 0); x += q[0]; y += q[2]; } const H = DockSpots.here(), e = H && H.spots.find((q) => /:end$/.test(q.id)); if (e) { x = e.wx * R.SPOTS.length; y = e.wy * R.SPOTS.length; h = e.wh; }
      const n = R.SPOTS.length; x /= n; y /= n; Explore.aim(x, y, h - M3.meshH(x, y)); }); // (swing the follow camera so the dock's water is in view)
    const on = await wait(() => DockSpots.list().length > 0);
    const B = await p.evaluate(() => { const L = DockSpots.list(), els = [...document.querySelectorAll('#dockSpots .ds')], r = els.map((e) => e.getBoundingClientRect()), vw = innerWidth, vh = innerHeight;
      const an = els.map((e) => getComputedStyle(e.querySelector('i')).animationName + ':' + getComputedStyle(e.querySelector('i')).animationDuration);
      return { where: Fishing.where(), n: L.length, cfg: DOCK_SPOTS_CFG.SITES.hollow_docks.SPOTS.length, ids: L.map((s) => s.id), dock0: L.every((s) => s.id.startsWith('0:')), size: r.map((q) => Math.round(Math.min(q.width, q.height))), inside: r.every((q) => q.left + q.width / 2 > 0 && q.top + q.height / 2 > 0 && q.left + q.width / 2 < vw && q.top + q.height / 2 < vh),
        text: els.map((e) => e.textContent.trim()).join(''), an, z: getComputedStyle(document.getElementById('dockSpots')).zIndex, pe: getComputedStyle(document.getElementById('dockSpots')).pointerEvents };
    });
    ok(on && B.where && B.where.site === 'hollow_docks' && B.n >= 1 && B.n <= B.cfg && B.dock0, 'standing on a Hollow dock: that dock\'s spots show (' + B.n + ' of ' + B.cfg + ' on screen) ' + JSON.stringify(B.ids));
    ok(B.size.every((s) => s >= 44) && B.inside && B.text === '' && B.an.every((a) => /^dsRing:2\.6s$/.test(a)) && B.pe === 'none', 'spots: round tap targets >= 44 px (' + B.size + '), on screen, no text, a slow ring pulse (' + B.an[0] + '); the layer passes other taps through');
    if (process.env.SHOT) { await p.waitForTimeout(700); await p.screenshot({ path: process.env.SHOT, type: 'jpeg', quality: 88, timeout: 180000 }); }
    // a tap on one spot: she walks to the plank beside it, then fishing starts there (the existing flow); the spots hide while she fishes
    const T = await p.evaluate(() => { const s = DockSpots.list()[0], el = document.querySelector(`#dockSpots .ds[data-id="${s.id}"]`), r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const S0 = { mapTap: 0 }; const ev = []; window.addEventListener('hd:dockspot', (e) => ev.push(e.detail.id), { once: true }); hit.closest('.ds').click(); return { id: s.id, hitOk: !!(hit && hit.closest('.ds')), ev, pend: DockSpots.pending(), stand: [s.sx, s.sy] }; });
    const fished = await wait(() => !!Fishing.active(), 150000);
    const F = await p.evaluate((T) => { const h = Explore.here(), a = Fishing.active(); return { a, pend: DockSpots.pending(), last: DockSpots.last(), where: Fishing.where(), goal: !!(CharView.st.gnd && CharView.st.gnd.goal), d: Math.hypot(h[0] - T.stand[0], h[1] - T.stand[1]) / Explore.WS, n: DockSpots.list().length, dom: document.querySelectorAll('#dockSpots .ds').length, bar: !!document.querySelector('#fishBar.on') }; }, T);
    ok(T.hitOk && T.ev[0] === T.id && T.pend && T.pend.id === T.id, 'a tap on a spot targets it (hd:dockspot ' + T.id + ')');
    ok(fished && F.a && F.a.site === 'hollow_docks' && F.a.dock === 0 && F.d < 2.5, 'she walks to the plank beside it (' + F.d.toFixed(2) + ' m from the stand point) and fishing starts there with the existing flow ' + JSON.stringify([F.a, F.pend, F.last, F.where, F.goal]));
    ok(F.n === 0 && F.dom === 0, 'spots hide while she fishes');
    await p.evaluate(() => Fishing.stopActive('stop')); const back = await wait(() => DockSpots.list().length > 0);
    ok(back, 'they come back when she stops');
    ok(errs.length === 0, 'no page errors ' + errs.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  process.exit(fails ? 1 : 0);
})();
