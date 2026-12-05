// GD-118 (Dominic 4 Dec t1047u): pulsing spots on the water off the Hollow docks' edges, shown only while she stands on a dock; a tap walks her to the plank beside it and
// starts fishing with the existing flow. Numbers in DOCK_SPOTS_CFG. SHOT=<path.jpg> saves the still (spots on screen, iPhone portrait).
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: process.env.SHOT || process.env.VSHOT ? 2 : 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof Fishing !== 'undefined' && typeof DockSpots !== 'undefined' && typeof IdleCombat !== 'undefined', null, { timeout: 180000 });
    await p.evaluate(() => { Equip.unequipPick(); Craft.add('bag', 'tool:rod_bronze', 1); Equip.equipRod('bronze'); FishReveal.show = () => ({ ok: false, why: 'test' }); /* (a catch card would cover the still) */ IdleCombat.hold(true); try { closeModalQuiet(); } catch (e) {} setTab('city'); });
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
    const T = await p.evaluate(() => { const s = DockSpots.list().find((q) => /:end$/.test(q.id)) || DockSpots.list()[0], el = document.querySelector(`#dockSpots .ds[data-id="${s.id}"]`), r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const S0 = { mapTap: 0 }; const ev = []; window.addEventListener('hd:dockspot', (e) => ev.push(e.detail.id), { once: true }); hit.closest('.ds').click(); return { id: s.id, hitOk: !!(hit && hit.closest('.ds')), ev, pend: DockSpots.pending(), stand: [s.sx, s.sy] }; });
    const fished = await wait(() => !!Fishing.active(), 150000);
    const F = await p.evaluate((T) => { const h = Explore.here(), a = Fishing.active(); return { a, pend: DockSpots.pending(), last: DockSpots.last(), where: Fishing.where(), goal: !!(CharView.st.gnd && CharView.st.gnd.goal), d: Math.hypot(h[0] - T.stand[0], h[1] - T.stand[1]) / Explore.WS, n: DockSpots.list().length, dom: document.querySelectorAll('#dockSpots .ds').length, bar: !!document.querySelector('#fishBar.on') }; }, T);
    ok(T.hitOk && T.ev[0] === T.id && T.pend && T.pend.id === T.id, 'a tap on a spot targets it (hd:dockspot ' + T.id + ')');
    ok(fished && F.a && F.a.site === 'hollow_docks' && F.a.dock === 0 && F.d < 2.5, 'she walks to the plank beside it (' + F.d.toFixed(2) + ' m from the stand point) and fishing starts there with the existing flow ' + JSON.stringify([F.a, F.pend, F.last, F.where, F.goal]));
    ok(F.n === 0 && F.dom === 0, 'spots hide while she fishes');
    // the fishing vantage: the camera eases into Art's high over-the-shoulder view (behind and above her, looking out and down), the rod tip and the bobber on screen, and eases back out when she stops
    await p.evaluate(() => { window.__tk = setInterval(() => { try { Explore.tick(0.08); } catch (e) {} }, 40); });
    const vt = await wait(() => Explore.vantageOn() > 0.97, 90000), phw = await wait(() => Fishing.active() && Fishing.active().phase === 'wait', 120000);
    await p.evaluate(() => { Explore.tick(0.08); try { M3.render(0, CityMap.cam); } catch (e) {} });
    const V = await p.evaluate(() => { const o = M3.st.camOv, h = Explore.here(), cfg = DOCK_SPOTS_CFG.VANTAGE.sites.hollow_docks, W = Explore.WS, t = Explore.rodTip(), a = Explore.vantageAim(), pr = (v) => v && M3.project(v.x, v.z, v.y, true), vw = innerWidth, vh = innerHeight, on = (q) => !!q && q[0] > 0 && q[1] > 0 && q[0] < vw && q[1] < vh;
      const dy = o.L.y - o.P.y, dh = Math.hypot(o.L.x - o.P.x, o.L.z - o.P.z), pitch = Math.atan2(dy, dh) * 180 / Math.PI, deck = FishDocks.deckAt(h[0], h[1]);
      return { k: Explore.vantageOn(), fov: o.fov, pitch, upM: (o.P.y - deck) / W, cfg: [cfg.up, cfg.pitch, cfg.fov], tip: pr(t), aim: pr(a), tipOn: on(pr(t)), aimOn: on(pr(a)), behind: Math.hypot(o.P.x - h[0], o.P.z - h[1]) / W, cfgBack: Math.hypot(cfg.back, cfg.side || 0), vw, vh }; });
    ok(vt && phw && V.fov === V.cfg[2] && Math.abs(V.pitch - V.cfg[1]) < 1.5 && Math.abs(V.upM - V.cfg[0]) < 0.35 && Math.abs(V.behind - V.cfgBack) < 0.9, 'fishing: the camera eased into the vantage from the table (high over her shoulder: ' + V.upM.toFixed(2) + ' m up, ' + V.behind.toFixed(2) + ' m back, pitch ' + V.pitch.toFixed(1) + ', fov ' + V.fov + ')');
    ok(V.tipOn && V.aimOn && V.aim[1] < V.tip[1], 'the rod tip and the bobber (far out in the cloud sea, above the tip on screen) are both on screen ' + JSON.stringify([V.tip, V.aim]));
    if (process.env.VSHOT) { await p.screenshot({ path: process.env.VSHOT, type: 'jpeg', quality: 90, timeout: 180000 }); }
    // the vantage is only the starting view: pinch-zoom and orbit stay free in every fishing phase (Dominic 4 Dec)
    const FR = await p.evaluate(() => { const o0 = M3.st.camOv, P0 = { x: o0.P.x, y: o0.P.y, z: o0.P.z }, az0 = Explore.EX.az, d0 = Explore.EX.d;
      Explore.orbit(80, 0); Explore.zoom(1.2); Explore.tick(0); try { M3.render(0, CityMap.cam); } catch (e) {}
      const o = M3.st.camOv; return { released: !!Explore.vantageReleased(), k: Explore.vantageOn(), moved: Math.hypot(o.P.x - P0.x, o.P.y - P0.y, o.P.z - P0.z) / Explore.WS, az: Explore.EX.az !== az0, d: Explore.EX.d !== d0, phase: Fishing.active() && Fishing.active().phase }; });
    ok(FR.released && FR.k === 0 && FR.moved > 0.2 && FR.az && FR.d, 'after casting, orbit and pinch-zoom still move the camera (the vantage is not a lock) ' + JSON.stringify(FR));
    await p.evaluate(() => Fishing.stopActive('stop')); const out = await wait(() => !Explore.vantageOn() && !Explore.vantageReleased(), 60000); const O = await p.evaluate(() => { Explore.tick(0); return { fov: M3.st.camOv ? M3.st.camOv.fov : 0, k: Explore.vantageOn() }; });
    ok(out && O.fov === 0, 'when fishing stops the follow camera is free again (blend ' + O.k.toFixed(3) + ')');
    await p.evaluate(() => clearInterval(window.__tk));
    // the dock depth test, with a synthetic camera 6 m straight above the deck: a point under the planks is covered, the plank-level ring beside it is not
    const CV = await p.evaluate(() => { const d = FishDocks.list()[0], W = Explore.WS, pt = (u, v, y) => { const q = FishDocks.world(d, u, v, y); return { wx: q[0], wh: q[1], wy: q[2] }; }, c = FishDocks.world(d, 24, 0, 7), keep = M3.st.camOv; M3.st.camOv = { P: { x: c[0], y: c[1], z: c[2] } };
      const r = { under: DockSpots.covered(pt(24, 0, 1.5)), plank: DockSpots.covered(pt(24, 0, 2.68)), beside: DockSpots.covered(pt(24.5, 1, 2.68)) }; M3.st.camOv = keep; return r; });
    ok(CV.under === true && CV.plank === false && CV.beside === false, 'rings are depth-tested against the dock: a point under the planks is covered, a ring lying on a plank is not ' + JSON.stringify(CV));
    await p.evaluate(() => Fishing.stopActive('stop')); const back = await wait(() => DockSpots.list().length > 0);
    ok(back, 'they come back when she stops');
    ok(errs.length === 0, 'no page errors ' + errs.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  process.exit(fails ? 1 : 0);
})();
