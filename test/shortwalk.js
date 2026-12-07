// (Dominic t1133u) short tap-to-walk. ROOT CAUSE it guards: the walk grid is 2.5 m per cell, and Explore.plan() snapped a walk's start and goal to cell CENTRES, so a tap one to three
// steps away (inside her own cell or the next one) walked her to the cell centre or nowhere; and on the dock a pulled-taut leg cut the stair-mouth corner into the rail and she stalled 3 m
// short of the fishing spot. Touch input throughout (iPhone portrait): bulk taps are touch-type pointer events on the map's input canvas (what map_ui reads), plus real touch taps through the browser for one flat tap, one stair tap and one spot light. No fixed-delay waits: the game is stepped in the page (Explore.tick) and waits are on game events / elements.
//  1. flat ground: touch taps 1, 2 and 3 steps away in 8 directions from three spots inside a cell; she ends on the tapped point and does not detour to the cell centre first
//  2. the dock and its stairs: touch taps 1 to 3 steps away on the walkway, the wide stair, the side stair and the lower deck
//  3. finger slop: a tap whose finger rolls 9 px is still a tap; a 14 px drag is a camera orbit and does not walk her (SHORT_WALK_CFG.TAP_SLOP_PX)
//  4. every dock fishing spot from every start including the bottom of both stairs: she walks to the stand point and fishing starts there (DockSpots.tap, what a tap on a light calls)
//  5. one real touch on a spot light from the bottom of the side stair starts fishing
// SHOT=path writes one still (the side stair after the stairs-to-spot walk).
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const STEP_M = 0.75; // one stride of hers, m
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    const cdp = await p.context().newCDPSession(p);
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'load' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function' && typeof Fishing !== 'undefined' && typeof DockSpots !== 'undefined' && typeof IdleCombat !== 'undefined', null, { timeout: 240000 });
    await p.evaluate(() => { Equip.unequipPick(); Craft.add('bag', 'tool:rod_bronze', 1); Craft.add('bag', 'tool:reel', 1); Equip.equipRod('bronze'); Equip.equipReel(); FishReveal.show = () => ({ ok: false, why: 'test' }); IdleCombat.hold(true); try { PetMole.stop(); if (PetMole.M.g) PetMole.M.g.visible = false; } catch (e) {} try { for (const g of WorldGolems.list) { g.hunt = false; g.dead = 1e9; } } catch (e) {} try { FirstGoal.dismiss(); } catch (e) {} try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof FishDocks !== 'undefined' && FishDocks.ensure() && typeof Explore !== 'undefined' && Explore.on && CharView.st.gnd, null, { timeout: 400000 });
    await p.evaluate(() => {
      Explore.build(); window.__tp = { n: 0 };
      { const t0 = Explore.tap; Explore.tap = function (sx, sy) { const q = M3.unproject(sx, sy), tp = { n: window.__tp.n + 1, sx, sy, q, h: Explore.here() }; window.__tp = tp; tp.ret = t0.apply(this, arguments); return tp.ret; }; } // what the game picked for the touch, with the camera as it was at that instant
      window.__off = () => { const r = M3.renderer.domElement.getBoundingClientRect(); return [r.left, r.top]; };
      window.__topEl = (x, y) => { const o = __off(), el = document.elementFromPoint(x + o[0], y + o[1]); return el ? (el.tagName + '#' + el.id + '.' + String(el.className).slice(0, 30)) : null; }; window.__top = (x, y) => { const el = __topEl(x, y); return el === 'CANVAS#cityCanvas.' || /^CANVAS#(cityCanvas)?\./.test(el || ''); };
      // put her at (x, y), settle the follow camera, and return the finger point (page px) for a world point (abs = height in world units, else ground)
      window.__put = (x, y) => { if (typeof PetView !== 'undefined' && PetView.isOpen && PetView.isOpen()) PetView.close(); /* a tap that lands on the Mole opens its Pet view; close it so it never covers the next tap */ Explore.enter(x, y); for (let i = 0; i < 10; i++) Explore.tick(1 / 30); M3.place(CityMap.cam, 'keep'); M3.camera.updateMatrixWorld(true); };
      window.__fing = (x, y, hAbs) => { M3.camera.updateMatrixWorld(true); const q = hAbs == null ? M3.project(x, y, 0) : M3.project(x, y, hAbs, true), o = __off(); return { sx: q[0], sy: q[1], px: q[0] + o[0], py: q[1] + o[1], ok: q[0] > 30 && q[0] < innerWidth - 30 && q[1] > 60 && q[1] < innerHeight * 0.8 && __top(q[0], q[1]), el: __topEl(q[0], q[1]), at: [Math.round(q[0]), Math.round(q[1])] }; };
      // step until she stops, tracing the distance walked; returns { end, len }
      window.__run = () => { let len = 0, last = Explore.here(), n = 0; for (; n < 1500 && CharView.st.gnd.goal; n++) { Explore.tick(1 / 30); const h = Explore.here(); len += Math.hypot(h[0] - last[0], h[1] - last[1]); last = h; } return { end: Explore.here(), len: len / Explore.WS, ticks: n, left: !!CharView.st.gnd.goal }; };
    });
    await p.evaluate(() => { // a touch tap / drag as the map's input canvas receives it: touch-type pointer events, finger point in page px
      const ev = (type, x, y) => new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, buttons: type === 'pointerup' ? 0 : 1 });
      window.__tapAt = (x, y) => { const cv = document.getElementById('cityCanvas'); cv.dispatchEvent(ev('pointerdown', x, y)); cv.dispatchEvent(ev('pointerup', x, y)); return __tp; };
      window.__dragAt = (x, y, dx) => { const cv = document.getElementById('cityCanvas'); cv.dispatchEvent(ev('pointerdown', x, y)); for (let i = 1; i <= 3; i++) cv.dispatchEvent(ev('pointermove', x + dx * i / 3, y)); cv.dispatchEvent(ev('pointerup', x + dx, y)); return __tp; }; });
    const touch = async (px, py) => { const n0 = await p.evaluate(() => __tp.n); await p.touchscreen.tap(px, py); await p.waitForFunction((n0) => __tp.n > n0, n0, { timeout: 6000 }).catch(() => {}); return p.evaluate(() => __tp); };

    // 1. flat ground
    const FL = [];
    const base = await p.evaluate(() => { const h = Explore.here(); return [h[0] + 200, h[1] + 200]; });
    for (const off of [[0, 0], [5, 5], [-6, 3]]) for (let a = 0; a < 8; a++) for (const k of [1, 2, 3]) {
      const pre = await p.evaluate(([bx, by, off, a, k, STEP]) => { const x = bx + off[0], y = by + off[1]; __put(x, y); const WS = Explore.WS, tx = x + Math.cos(a * Math.PI / 4) * k * STEP * WS, ty = y + Math.sin(a * Math.PI / 4) * k * STEP * WS; const f = __fing(tx, ty); return Object.assign({ x, y }, f); }, [base[0], base[1], off, a, k, STEP_M]);
      if (!pre.ok) { FL.push({ off, a, k, aim: false, el: pre.el, at: pre.at }); continue; }
      const tp = await p.evaluate(([px, py]) => __tapAt(px, py), [pre.px, pre.py]); const r = await p.evaluate(() => __run()); const WS = 6.35;
      const want = Math.hypot(tp.q[0] - tp.h[0], tp.q[1] - tp.h[1]) / WS, err = Math.hypot(r.end[0] - tp.q[0], r.end[1] - tp.q[1]) / WS; FL.push({ off, a, k, aim: true, ret: tp.ret, want: +want.toFixed(2), err: +err.toFixed(2), len: +r.len.toFixed(2), left: r.left });
    }
    const MOLE = FL.filter((r) => r.aim && r.ret === 'mole').length, FA = FL.filter((r) => r.aim && r.ret !== 'mole'), flBad /* a tap that lands on the pet mole opens its bubble by design (src/pet_mole.js moleHit), so it is not a walk */ = FA.filter((r) => r.err > 0.3 || r.left || r.len > r.want + 0.5);
    ok(FA.length >= 48, 'flat ground: ' + FA.length + ' of 72 taps (3 spots in a cell x 8 directions x 1-3 steps) landed on screen over the map (the rest are off the phone screen at this zoom); at least 48');
    ok(flBad.length === 0, 'flat ground: she ends on the tapped point (within 0.3 m) after 1-3 steps, never via the cell centre' + (flBad.length ? ' - bad: ' + flBad.slice(0, 6).map((r) => JSON.stringify(r)).join(' ') : ' (max err ' + Math.max(...FA.map((r) => r.err)) + ' m, nearest tap ' + Math.min(...FA.map((r) => r.want)) + ' m' + (MOLE ? '; ' + MOLE + ' tap(s) landed on the pet mole instead' : '') + ')'));

    // real touches through the browser: one flat tap two steps away, one tap on the wide stair
    const realT = [];
    for (const [nm, put] of [['flat', ([bx, by]) => { __put(bx + 3, by + 3); const WS = Explore.WS, h = Explore.here(); return __fing(h[0] + 0.75 * WS, h[1] + 0.75 * WS * 0.5); }], ['stair', () => { const d = FishDocks.list()[0], [x0, , z0] = FishDocks.world(d, 15, 0, 0); __put(x0, z0); const [x, y, z] = FishDocks.world(d, 15 + 1.5, 0, FishDocks.localH(16.5, 0, 0)); return __fing(x, z, y); }]]) {
      const pre = await p.evaluate(put, [base[0], base[1]]); if (!pre.ok) { realT.push({ nm, aim: false, el: pre.el }); continue; } const tp = await touch(pre.px, pre.py); const r = await p.evaluate(() => __run());
      realT.push({ nm, aim: true, ret: tp.ret, err: +(Math.hypot(r.end[0] - tp.q[0], r.end[1] - tp.q[1]) / 6.35).toFixed(2), left: r.left }); }
    ok(realT.length === 2 && realT.every((r) => r.aim && r.err <= 0.35 && !r.left), 'real browser touches: a flat tap and a wide-stair tap a step or two away walk her onto the tapped point ' + JSON.stringify(realT));

    // 2. the dock and its stairs: touch taps 1-3 steps away along both axes
    const DK = [];
    const starts = { walkway: [2, 0], wideStair: [15, 0], mainDeck: [23, -1], sideStair: [23.8, 7], lowerDeck: [24, 12] };
    for (const [sn, [u, v]] of Object.entries(starts)) for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const k of [1, 2, 3]) {
      const pre = await p.evaluate(([u, v, du, dv, k, STEP]) => { const d = FishDocks.list()[0], WSd = DOCKS_CFG.M, u2 = u + du * k * STEP, v2 = v + dv * k * STEP; if (FishDocks.innerH(u2, v2, 0.5) == null) return { skip: true }; const [x0, , z0] = FishDocks.world(d, u, v, 0); __put(x0, z0); const [x, y, z] = FishDocks.world(d, u2, v2, FishDocks.localH(u2, v2, 0)); return Object.assign({ skip: false }, __fing(x, z, y)); }, [u, v, du, dv, k, STEP_M]);
      if (pre.skip) continue; if (!pre.ok) { DK.push({ sn, du, dv, k, aim: false, el: pre.el, at: pre.at }); continue; }
      const tp = await p.evaluate(([px, py]) => __tapAt(px, py), [pre.px, pre.py]); const r = await p.evaluate(() => __run()); const WS = 6.35;
      const want = Math.hypot(tp.q[0] - tp.h[0], tp.q[1] - tp.h[1]) / WS, err = Math.hypot(r.end[0] - tp.q[0], r.end[1] - tp.q[1]) / WS; DK.push({ sn, du, dv, k, aim: true, ret: tp.ret, want: +want.toFixed(2), err: +err.toFixed(2), len: +r.len.toFixed(2), left: r.left });
    }
    const DA = DK.filter((r) => r.aim), dkBad = DA.filter((r) => r.err > 0.35 || r.left || r.len > r.want * 1.4 + 0.6);
    ok(DA.length >= 30, 'dock + stairs: ' + DA.length + ' short touch taps on screen (walkway, wide stair, main deck, side stair, lower deck); at least 30');
    ok(dkBad.length === 0, 'dock + stairs: she ends on the tapped plank point (within 0.35 m)' + (dkBad.length ? ' - bad: ' + dkBad.slice(0, 6).map((r) => JSON.stringify(r)).join(' ') : ' (max err ' + Math.max(...DA.map((r) => r.err)) + ' m)'));

    // 3. finger slop: raw touch events through CDP
    const slop = async (dx) => { const pre = await p.evaluate(([bx, by]) => { __put(bx, by); const WS = Explore.WS; return Object.assign({ az0: Explore.EX.az, n0: __tp.n }, __fing(bx + 2 * 0.75 * WS, by)); }, [base[0], base[1]]); if (!pre.ok) return { aim: false };
      return p.evaluate(([x, y, dx, n0, az0]) => { __dragAt(x, y, dx); return { aim: true, tapped: __tp.n > n0, goal: !!CharView.st.gnd.goal, orbit: Math.abs(Explore.EX.az - az0) > 1e-4 }; }, [pre.px, pre.py, dx, pre.n0, pre.az0]); };
    const s9 = await slop(9), s14 = await slop(14);
    ok(s9.aim && s9.tapped && s9.goal && !s9.orbit, 'a finger that rolls 9 px is still a tap: she walks, the camera does not orbit ' + JSON.stringify(s9));
    ok(s14.aim && !s14.tapped && !s14.goal && s14.orbit, 'a 14 px drag is a camera orbit and does not walk her ' + JSON.stringify(s14));

    // 4. every dock spot from every start (the bottom of both stairs included): she reaches the stand point and fishing starts there
    const SP = await p.evaluate(() => { const ids = DOCK_SPOTS_CFG.SITES.hollow_docks.SPOTS.map((s) => s.id), starts = { walkFoot: [11, 0], stairMid: [15, 0], stairTop: [17.6, 0], main: [20, 0], sideTop: [22.5, 6], sideMid: [23.8, 7], sideBottom: [23.8, 9], low: [24, 12] }, out = [];
      for (const [sn, [u, v]] of Object.entries(starts)) for (const id of ids) { try { Fishing.stopActive('quiet'); } catch (e) {} const d = FishDocks.list()[0], [x, , z] = FishDocks.world(d, u, v, 0); __put(x, z);
        const R = DockSpots.tap('0:' + id), sp = DockSpots.here() && DockSpots.here().spots.find((q) => q.id === '0:' + id); let n = 0; for (; n < 1800 && !Fishing.active() && CharView.st.gnd.goal; n++) Explore.tick(1 / 30); for (let i = 0; i < 3; i++) Explore.tick(1 / 30);
        const e = Explore.here(); out.push({ sn, id, tap: !!(R && R.ok), fishing: !!Fishing.active(), err: sp ? +(Math.hypot(e[0] - sp.sx, e[1] - sp.sy) / Explore.WS).toFixed(2) : 99 }); }
      try { Fishing.stopActive('quiet'); } catch (e) {} return out; });
    const STD = await p.evaluate(() => { const d = FishDocks.list()[0]; return DOCK_SPOTS_CFG.SITES.hollow_docks.SPOTS.filter((s) => { const [x, , z] = FishDocks.world(d, s.stand[0], s.stand[1], 0); return !!Explore.solidAt(x, z, Explore.BODY_R); }).map((s) => s.id); });
    ok(STD.length === 0, 'no fishing-spot stand point sits inside a collider (lamp posts, barrel, crate, rails)' + (STD.length ? ': ' + STD.join(',') : ''));
    const spBad = SP.filter((r) => !r.tap || !r.fishing || r.err > 0.5);
    ok(SP.length === 64, 'dock spots: ' + SP.length + ' walks (8 starts incl. the bottom of the wide and side stairs x 8 spots)');
    ok(spBad.length === 0, 'dock spots: from every start she reaches the stand point (within 0.5 m) and fishing starts there' + (spBad.length ? ' - bad: ' + spBad.map((r) => JSON.stringify(r)).join(' ') : ' (max err ' + Math.max(...SP.map((r) => r.err)) + ' m)'));

    // 5. one real touch on a spot light, from the bottom of the side stair
    const L5 = await p.evaluate(() => { const d = FishDocks.list()[0], [x, , z] = FishDocks.world(d, 23.8, 9, 0); __put(x, z); const H = DockSpots.here(), s = H && H.spots.find((q) => /:right$/.test(q.id)); if (!s) return { ok: false, why: 'nospot' }; const a = Explore.aim(s.wx, s.wy, s.wh - M3.meshH(s.wx, s.wy)); return { ok: !!a, why: a ? null : 'noaim' }; });
    let t5 = { ok: false, why: L5.why };
    if (L5.ok) { const el = await p.waitForFunction(() => { const e = document.querySelector('#dockSpots .ds[data-id="0:right"]'); if (!e) return false; const r = e.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2; return cx > 20 && cy > 60 && cx < innerWidth - 20 && cy < innerHeight - 20 && document.elementFromPoint(cx, cy) === e ? [cx, cy] : false; }, null, { timeout: 90000 }).then((h) => h.jsonValue(), () => null);
      if (el) { await p.touchscreen.tap(el[0], el[1]); await p.waitForFunction(() => !!DockSpots.pending(), null, { timeout: 15000 }).catch(() => {}); t5 = await p.evaluate(() => { let n = 0; for (; n < 1800 && !Fishing.active() && CharView.st.gnd.goal; n++) Explore.tick(1 / 30); const sp = DockSpots.here(), e = Explore.here(), st = DOCK_SPOTS_CFG.SITES.hollow_docks.SPOTS.find((s) => s.id === 'right'), d = FishDocks.list()[0], [sx, , sz] = FishDocks.world(d, st.stand[0], st.stand[1], 0); return { ok: !!Fishing.active(), err: +(Math.hypot(e[0] - sx, e[1] - sz) / Explore.WS).toFixed(2) }; });
        if (process.env.SHOT) { await p.evaluate(() => { Fishing.stopActive('quiet'); const E = Explore.EX; E.d = 9; E.tilt = 0.35; for (let i = 0; i < 6; i++) Explore.tick(1 / 30); M3.render(0, CityMap.cam); }); await p.screenshot({ path: process.env.SHOT, type: 'jpeg', quality: 85 }); } } else t5 = { ok: false, why: 'light not tappable' }; }
    ok(t5.ok && t5.err <= 0.5, 'a real touch on the "right" light from the bottom of the side stair walks her to its stand point and fishing starts ' + JSON.stringify(t5));
    ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
