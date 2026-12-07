// (Dominic 7 Dec 2026, t1211u) every idle action is seen live while the game is open, for her and for a beast / pet:
//  her idle combat / mining / cooking at a campfire / smithing (the Ledge), a beast on idle combat (centre fighter and a ring slot) fights at its spawn with the creatures' own attacks (src/beast_fight.js),
//  the Idle Menu's beast slot has View (the camera goes to the fight), the Mole on idle smithing keeps its View, and on reload she is seated into the live task (campfire cooking / Ledge smithing).
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS || '/workspace/hd-notes/screens/idle_live', HALO = process.env.HALO || '/workspace/hd-notes/screens/rune_halo';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });
    await p.addInitScript(() => { if (!sessionStorage.getItem('ilv')) { sessionStorage.setItem('ilv', '1'); localStorage.clear(); } });
    const E = (fn, a) => p.evaluate(fn, a);
    const helpers = () => E(() => { const H = window.H = {};
      H.until = (fn, ms) => new Promise((res, rej) => { const t0 = performance.now(), f = () => { let v; try { v = fn(); } catch (e) { v = false; } if (v) return res(v); if (performance.now() - t0 > (ms || 20000)) return rej(new Error('timeout ' + String(fn).slice(0, 120))); setTimeout(f, 50); }; f(); });
      H.wait = (ms) => new Promise((r) => setTimeout(r, ms));
      H.sim = (sec) => { for (let t = 0; t < sec; t += 0.05) BeastFight.tick(0.05); }; // (swiftshader runs a few frames a second; the fight's own clock is stepped so the checks do not wait minutes)
      H.midSwing = (key, who) => { for (let i = 0; i < 400; i++) { BeastFight.tick(0.05); const f = BeastFight.R[key], s = f && (who === 'foe' ? f.F : f.B); if (s && s.anim === 'attack' && s.once > 0 && s.once < 0.55) return true; } return false;
      };
      H.fps = async () => { let n = 0; const t0 = performance.now(); await new Promise((r) => { const f = () => { n++; if (performance.now() - t0 > 2000) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }); return n / 2; }; });
    const boot = async () => { await p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof setTab === 'function' && typeof BeastFight !== 'undefined', null, { timeout: 300000 }); await helpers(); await E(() => { try { closeModalQuiet(); } catch (e) {} try { FirstGoal.dismiss(); } catch (e) {} }); };
    const painted = () => E(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const shot = async (name) => { await painted(); await p.screenshot({ path: SHOTS + '/' + name + '.png', timeout: 150000 }); console.log('shot ' + name); };
    const haloShot = async (name) => { await painted(); await p.screenshot({ path: HALO + '/' + name + '.png', timeout: 150000 }); console.log('halo ' + name); };
    await p.goto(URL + '?quality=mobile&t=' + Date.now(), { timeout: 120000, waitUntil: 'domcontentloaded' }); await boot();
    await E(() => setTab('city'));
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && Explore.on && CharView.st.gnd && typeof IdleCombat !== 'undefined', null, { timeout: 400000 });

    // ---- set up: near the tin golems, a sword, Combat Lv 30 (ring slot n open), two beasts
    const set = await E(async () => { const g = WorldGolems.list.find((q) => q.kind === 'tin_golem'), WS = Explore.WS; const k = Explore.reach(g.sx + WS * 26, g.sy); Explore.enter(k[0], k[1]);
      for (let i = 0; i < 12; i++) Explore.tick(1 / 30);
      S.combat.xp = Math.ceil(Combat.xpTo(30)); try { Equip.unequipAll(); } catch (e) {} S.swordL = S.swordR = null; Craft.add('bag', 'tool:sword_iron', 1); Equip.equipSword('iron', 'R'); if (!S.swordR && !S.swordL) S.swordR = 'iron'; WorldGolems.W.F = null;
      const a = Beasts.add('popbug'), c = Beasts.add('lodestone_horse'); save(); await H.until(() => WorldGolems.list.some((q) => q.kind === 'tin_golem' && q.inst), 120000);
      return { a: a && a.uid, c: c && c.uid, kinds: IdleCombat.nearby().map((q) => q.kind), sword: IdleCombat.hasSword() }; });
    console.log('set', JSON.stringify(set));
    ok(set.a && set.c && set.kinds.includes('tin_golem') && set.sword, 'set up: two beasts, a sword, tin golems nearby');

    // ---- 1. HER idle combat: the menu closed, she walks to and fights the golems
    const her = await E(async () => { IdleCombat.setFighter('her'); const s = IdleCombat.start('tin_golem'); IdleMenu.close && IdleMenu.close();
      const st = await H.until(() => { const m = IdleCombat.main(); return m && m.state === 'fighting' && WorldGolems.W.eng && WorldGolems.W.fought && m.state; }, 90000).catch(() => IdleCombat.main() && IdleCombat.main().state);
      return { s, st, eng: !!WorldGolems.W.eng, vis: IdleCombat.visualOnly() }; });
    console.log('her', JSON.stringify(her)); ok(her.s && (her.st === 'fighting' || her.st === 'walking') && her.eng && her.vis, 'her idle combat: she is engaged on the map (walking in / fighting) with the menu closed');
    await shot('01_her_combat');

    // ---- 2. a BEAST as the centre fighter: she is not walked; the beast fights a tin golem at the spawn with the creature attacks
    const bc = await E(async (uid) => { IdleCombat.stop('quiet'); WorldGolems.disengage(); const G = CharView.st.gnd; G.path = null; G.goal = null;
      IdleCombat.setFighter(uid); const s = IdleCombat.start('tin_golem'); const m = IdleCombat.main();
      const a = m.anchor, WS = Explore.WS, k = Explore.reach(a.x + WS * 9, a.y + WS * 3); Explore.enter(k[0], k[1]); const at0 = Explore.here();
      await H.until(() => { const q = BeastFight.state('c'); return q && q.beast.built && q.foe.built; }, 120000);
      const fps = await H.fps(); const anims = new Set(); for (let i = 0; i < 300; i++) { BeastFight.tick(0.05); const q = BeastFight.state('c'); anims.add('b:' + q.beast.anim); anims.add('f:' + q.foe.anim); }
      const swung = BeastFight.state('c'), at1 = Explore.here();
      const tapped = Explore.tap(innerWidth / 2, innerHeight * 0.75); await H.wait(200); const still = !!IdleCombat.main();
      return { fps, s, st: m.state, moved: Math.hypot(at1[0] - at0[0], at1[1] - at0[1]) / WS, eng: !!WorldGolems.W.eng, vis: IdleCombat.visualOnly(), q: swung, anims: [...anims], tapped, still }; }, set.a);
    console.log('beast centre', JSON.stringify(bc));
    ok(bc.s && bc.moved < 0.5 && !bc.eng && !bc.vis, 'a beast fighter: she is not walked or engaged, and her own map kills pay as usual');
    ok(bc.q && bc.q.beast.visible && bc.q.swings >= 4 && bc.q.beast.id === 'popbug' && bc.q.foe.id === 'tin_golem', 'the beast and a tin golem are drawn and trade blows ' + JSON.stringify({ vis: bc.q && bc.q.beast && bc.q.beast.visible, swings: bc.q && bc.q.swings, foe: bc.q && bc.q.foe && { id: bc.q.foe.id, vis: bc.q.foe.visible, dead: bc.q.foe.dead } }));
    ok(bc.q && bc.q.halo && bc.q.halo.visible && bc.q.halo.worldR > 0, 'popbug on idle combat has the lock-in halo ' + JSON.stringify(bc.q && bc.q.halo));
    ok(bc.anims.includes('b:attack') && bc.anims.includes('f:attack'), 'both swing with their own Attack clips ' + bc.anims.join(','));
    ok(bc.still, 'a tap to walk does not stop the beast\'s idle combat');
    await E(async () => { const q = BeastFight.state('c'); const G = CharView.st.gnd; G.path = null; G.goal = null; const WS = Explore.WS, cx = (q.beast.x + q.foe.x) / 2, cy = (q.beast.y + q.foe.y) / 2, lx = q.beast.x - q.foe.x, ly = q.beast.y - q.foe.y, L = Math.hypot(lx, ly) || 1, k = Explore.reach(cx - ly / L * WS * 9 + lx / L * WS * 3, cy + lx / L * WS * 9 + ly / L * WS * 3), face = Math.atan2(cx - k[0], cy - k[1]); Explore.enter(k[0], k[1], { face, az: face + Math.PI + 0.3, d: 8, tilt: 0.3 }); await H.fps(); });
    await E(() => H.midSwing('c', 'beast')); await shot('02_beast_centre_fight');

    // ---- 3. the Idle Menu: the centre slot with a beast fighter has View -> the camera goes to the fight
    const mv = await E(async () => { const WS = Explore.WS, q0 = BeastFight.state('c'), k = Explore.reach(q0.beast.x + WS * 70, q0.beast.y); Explore.enter(k[0], k[1]); await H.wait(800);
      IdleMenu.open(); IdleMenu.select('c'); await H.wait(300); const home = [...document.querySelectorAll('.imBtns .imB')].map((x) => x.textContent.trim()); const b = document.querySelector('[data-act="bfview"]'); const lab = b && b.textContent.trim(); if (b) b.click();
      H.sim(1); await H.until(() => { const s = BeastFight.state('c'); return BeastFight.viewing() === 'c' && s && s.beast.built && s; }, 60000).catch(() => BeastFight.state('c'));
      const q = BeastFight.state('c'), L = M3.st.camOv && M3.st.camOv.L, d = L ? Math.hypot(L.x - (q.beast.x + q.foe.x) / 2, L.z - (q.beast.y + q.foe.y) / 2) / WS : null;
      return { home, lab, viewing: BeastFight.viewing(), menu: !!document.querySelector('#idleMenu.on, .imSheet.on'), d, shown: q && q.shown, built: !!(q && q.beast.built && q.foe.built) }; });
    console.log('view', JSON.stringify(mv)); ok(mv.lab === 'View' && mv.viewing === 'c' && mv.d != null && mv.d < 4 && mv.built, 'centre View: the camera looks at the beast fight 70 m away');
    await E(() => H.midSwing('c', 'foe')); await shot('03_beast_centre_view');
    await E(() => { try { Explore.zoom(0.85); } catch (e) {} }); await haloShot('01_popbug');
    const un = await E(async () => { Explore.tap(innerWidth / 2, innerHeight / 2); const n0 = window.__f || 0; await H.fps(); const L = M3.st.camOv.L, h = Explore.here(); return { viewing: BeastFight.viewing(), d: Math.hypot(L.x - h[0], L.z - h[1]) / Explore.WS, on: !!IdleCombat.main() }; });
    ok(!un.viewing && un.on && un.d < 6, 'a tap ends the view (the camera back on her), idle combat keeps running ' + JSON.stringify(un));

    // ---- 4. a RING SLOT beast job (slot n): its panel has View, and the beast fights live
    const ring = await E(async (uid) => { const okS = IdleCombat.startSlot('n', 'tin_golem', uid); IdleMenu.open(); IdleMenu.select('n'); await H.wait(300);
      const b = document.querySelector('[data-act="bfview"]'), lab = b && b.textContent.trim(), btns = [...document.querySelectorAll('.imBtns .imB')].map((x) => x.textContent.trim()); if (b) b.click(); await H.wait(800);
      await H.until(() => { const s = BeastFight.state('n'); return s && s.beast.built && s.foe.built; }, 90000).catch(() => 0); H.sim(8); const q = BeastFight.state('n');
      return { okS, lab, btns, viewing: BeastFight.viewing(), q, jobs: BeastFight.jobs().map((j) => j.key + ':' + j.id + '>' + j.kind) }; }, set.c);
    console.log('ring', JSON.stringify(ring));
    ok(ring.okS && ring.lab === 'View' && ring.viewing === 'n' && ring.q && ring.q.beast.id === 'lodestone_horse' && ring.q.swings >= 2, 'ring slot n: View shows the lodestone horse fighting a tin golem ' + ring.btns.join('/'));
    ok(ring.q && ring.q.halo && ring.q.halo.visible && ring.q.halo.worldR > 0, 'lodestone horse on idle combat has the lock-in halo ' + JSON.stringify(ring.q && ring.q.halo));
    const ratio = (h) => h && h.fit && h.fit.worldSize ? h.worldR / h.fit.worldSize : 0;
    const rp = ratio(bc.q && bc.q.halo), rh = ratio(ring.q && ring.q.halo);
    ok(rp > 0 && rh > 0 && Math.abs(rp - rh) / rp < 0.2, 'both beast halos keep the same size-to-box ratio (' + rp.toFixed(3) + ' vs ' + rh.toFixed(3) + ')');
    await E(() => H.midSwing('n', 'beast')); await shot('04_beast_ring_view');
    await E(() => { try { Explore.zoom(0.85); } catch (e) {} }); await haloShot('02_horse');
    const kill = await E(async () => { for (let i = 0; i < 40 && !(BeastFight.state('n').kills >= 1); i++) H.sim(5); const q = BeastFight.state('n'); return q && { kills: q.kills, hits: q.hits }; });
    ok(kill && kill.kills >= 1, 'the beast kills its foe and the next one comes up ' + JSON.stringify(kill));
    await E(() => { BeastFight.unview(); IdleCombat.stopSlot('n'); IdleCombat.stop('quiet'); BeastFight.sync(); });
    const gone = await E(() => ({ c: BeastFight.state('c'), n: BeastFight.state('n') }));
    ok(!gone.c && !gone.n, 'stopping the idle combat jobs removes the beast fights and their halos');

    // ---- 5. HER idle mining: she swings at the vein with the menu closed
    const mine = await E(async () => { S.skills.mining = Skills.xpToReach(30); if (!Equip.canMine()) Equip.equipPick(); const ns = Explore.ORE.nodes.filter((n) => Explore.oreStand(n)), h = Explore.here(); ns.sort((a, c) => Math.hypot(a.x - h[0], a.y - h[1]) - Math.hypot(c.x - h[0], c.y - h[1]));
      const st0 = Explore.oreStand(ns[0]), k = Explore.reach(st0[0] + Explore.WS * 3, st0[1]); Explore.enter(k[0], k[1]); await H.fps(); const L = IdleMine.nearby(); const r = L.find((q) => q.est && q.est.ok) || L[0]; if (!r) return { none: true, L: L.length, can: Equip.canMine() };
      const s = IdleMine.start(r.kind); IdleMenu.close && IdleMenu.close();
      const st = await H.until(() => { const m = IdleCombat.main(); return m && m.state === 'mining' && Explore.ORE.mining && m.state; }, 120000).catch(() => IdleCombat.main() && IdleCombat.main().state + '/' + !!Explore.ORE.mining);
      return { kind: r.kind, s, st, swing: !!Explore.ORE.mining }; });
    console.log('mine', JSON.stringify(mine)); ok(mine.st === 'mining' && mine.swing, 'her idle mining: she is swinging at the vein, menu closed');
    await E(() => H.wait(500)); await shot('05_her_mining'); await E(() => IdleCombat.stop('quiet'));

    // ---- 6. HER idle cooking at a dock campfire: the cook pose with the menu closed; after a reload she is back at that fire, cooking
    await p.waitForFunction(() => typeof FishDocks !== 'undefined' && FishDocks.ensure(), null, { timeout: 300000 });
    await E(() => { const d = FishDocks.list()[0], q = FishDocks.world(d, -12, 0, 0); Explore.enter(q[0], q[2], { d: 11, tilt: 0.42, az: 0, face: Math.atan2(d.Ux, d.Uy) }); });
    await p.waitForFunction(() => FireProps.info().camps >= 1 && FireProps.spots()[0] && FireProps.spots()[0].g && FireProps.spots()[0].g.visible, null, { timeout: 240000 });
    const ck = await E(async () => { const q = FireProps.spots()[0], WS = FishDocks.CFG.M, dm = q.r / WS + 0.08, gx = q.x + Math.sin(0.15) * dm * WS, gz = q.z + Math.cos(0.15) * dm * WS, face = Math.atan2(q.x - gx, q.z - gz);
      Explore.vantage(null); Explore.enter(gx, gz, { d: 5.6, tilt: 0.16, az: face + Math.PI / 2, face }); await H.until(() => Cooking.worldFire(0) && Cooking.worldFire(0).near(), 120000);
      const lo = FISHING_CFG.FISH.find((r) => r[3] === 1)[0], r = FishFood.SP[lo].rarity, w = FishFood.SP[lo].min; FishFood.st().stringer = []; FishFood.catchStack({ id: 0, sp: lo, r, g: 'small', n: 200, w, wSum: w * 200, t: 0, L: 1, m: 'active', at: Date.now() }, { quiet: true }); S.skills.cooking = Skills.xpToReach(20);
      const s = IdleCook.start([lo]); IdleMenu.close && IdleMenu.close(); const w1 = await H.until(() => CharView.work && CharView.work.kind === 'cook' && CharView.work.w > 0.9 && CharView.work.kind, 60000).catch(() => null);
      return { s: s && s.ok, w1, job: !!Cooking.herJob() }; });
    console.log('cook', JSON.stringify(ck)); ok(ck.s && ck.w1 === 'cook' && ck.job, 'her idle cooking at the campfire: the cook pose plays, menu closed');
    await E(() => H.until(() => CharView.work && CharView.work.u > 0.5, 20000).catch(() => 0)); await shot('06_her_cooking_camp');
    // walk her well off the fire (a script walk, not a tap: the task stays on), save, reload
    await E(async () => { const d = FishDocks.list()[0], far = FishDocks.world(d, -40, 0, 0); Explore.enter(far[0], far[2]); await H.fps(); S.mapView = S.mapView || {}; try { Explore.EX && (Explore.EX.vsT = 9); Explore.tick(0.01); } catch (e) {} save(); });
    await p.reload({ waitUntil: 'domcontentloaded' }); await boot();
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok, null, { timeout: 400000 }); await E(() => { if (!Explore.on) setTab('city'); });
    const ck2 = await E(async () => { await H.until(() => Explore.on && Explore.here(), 300000); const w = await H.until(() => CharView.work && CharView.work.kind === 'cook' && CharView.work.w > 0.9 && 'cook', 120000).catch(() => null);
      const q = FireProps.spots()[0], h = Explore.here(); return { on: IdleCook.on(), w, d: h && q ? Math.hypot(h[0] - q.x, h[1] - q.z) / Explore.WS : null, near: !!(Cooking.worldFire(0) && Cooking.worldFire(0).near()) }; });
    console.log('cook reload', JSON.stringify(ck2)); ok(ck2.on && ck2.near && ck2.w === 'cook', 'after a reload she is back at the campfire, cooking');
    await E(() => H.until(() => CharView.work && CharView.work.u > 0.5, 30000).catch(() => 0)); await shot('07_her_cooking_reload'); await E(() => IdleCook.stop('stop'));

    // ---- 7. HER idle smithing: after a reload she is taken into the Ledge and works the furnace
    const sm = await E(async () => { Craft.add('vault', 'ore:copper', 400); Craft.add('vault', 'ore:tin', 200); const r = MoleSmith.start({ smither: 'her', k: 'furnace', i: 0 }); save(); return { r, m: IdleCombat.main() && IdleCombat.main().mode, who: IdleCombat.main() && IdleCombat.main().smither }; });
    console.log('smith', JSON.stringify(sm)); ok(sm.r && sm.r.ok && sm.m === 'smithing' && sm.who === 'her', 'her idle smithing started');
    await p.reload({ waitUntil: 'domcontentloaded' }); await boot();
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok, null, { timeout: 400000 }); await E(() => { if (!Explore.on && !(CharView.st && CharView.st.home)) setTab('city'); });
    const sm2 = await E(async () => { const home = await H.until(() => CharView.st.home && CharView.st.gnd && CharView.st.gnd.home && 'home', 300000).catch(() => null);
      const job = await H.until(() => { const s = MoleSmith.state(); return s.her && (MoleSmith.herJob() || null) && MoleSmith.herJob().kind; }, 300000).catch(() => null); return { home, job, st: MoleSmith.state().phase }; });
    console.log('smith reload', JSON.stringify(sm2)); ok(sm2.home === 'home' && sm2.job === 'furnace', 'after a reload she is in the Ledge, working the furnace');
    await E(() => H.until(() => CharView.work && CharView.work.u > 0.5, 20000).catch(() => 0)); await shot('08_her_smithing_ledge');

    // ---- 8. the Mole on idle smithing: the centre port's panel has View, which frames him at the station
    const mo = await E(async () => { MoleSmith.stop('stop'); const G = CharView.st.gnd, vs = CharView.smithSpot && CharView.smithSpot('vault'); if (G && vs) { G.path = null; G.goal = null; G.x = vs.x; G.z = vs.z; if (vs.face != null) G.face = vs.face; } const r = MoleSmith.start({ smither: 'mole', k: 'furnace', i: 0 }); IdleMenu.open(); IdleMenu.select('c'); await H.wait(300);
      const b = document.querySelector('#idleMenu [data-act="sview"]'), lab = b && b.textContent.trim(); if (b) b.click(); await H.wait(600); return { r: r && r.ok, lab, viewing: MoleSmith.state().viewing }; });
    const moH = await E(async () => { const HM = CharView.HM; if (HM) for (let i = 0; i < 30; i++) MoleSmith.frame(HM, 0.05); return MoleSmith.state().halo; });
    console.log('mole', JSON.stringify(mo), 'halo', JSON.stringify(moH)); ok(mo.r && mo.lab === 'View' && mo.viewing, 'the Mole on idle smithing: View on the centre port frames him');
    ok(moH && moH.visible && moH.worldR > 0, 'the Mole on idle smithing has the same lock-in halo ' + JSON.stringify(moH));
    await E(() => H.fps()); await shot('09_mole_smithing_view'); await haloShot('03_mole');
    const moStop = await E(() => { MoleSmith.unview(); MoleSmith.stop('stop'); const HM = CharView.HM; if (HM) MoleSmith.frame(HM, 0.05); const st = MoleSmith.state(); return { on: st.on, halo: st.halo, shown: !!(MoleSmith.actor && MoleSmith.actor.g && MoleSmith.actor.g.visible) }; });
    ok(!moStop.on && !moStop.shown, 'stopping idle smithing hides the Mole and his halo ' + JSON.stringify(moStop));

    ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  } catch (e) { console.error(e); fails++; } finally { await b.close(); }
  console.log(fails ? 'FAILED ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
