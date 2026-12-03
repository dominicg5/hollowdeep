// (Dominic, 2 Dec 2026: 'The KO'd for the character is stupid. The character should die and start back at their ledge requiring them to run back to where they were in
// combat.' / 'I agree with creatures just passing out though.') On the map, at 0 HP she DIES (no KO wording, no KO state): she crumbles to ash where she fell, every golem
// calms down, she re-forms at her Ledge door at full HP with nothing lost, and has to run back on foot. A creature killed still just pops (its own pass-out, unchanged).
// Driven by the game's own frames (Explore.tick); every wait is on a game event (dying, dissolved, reformed, arrived), never a fixed delay. SHOT_DIR=<dir> saves in-game stills.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOT = process.env.SHOT_DIR || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(URL); await p.waitForTimeout(1000); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 150000 }).catch(() => {}); await p.waitForTimeout(800);
  await p.waitForFunction(() => !!window.HD_READY && !(document.getElementById('hdBoot') || { classList: { contains: () => false } }).classList.contains('on'), null, { timeout: 240000 }).catch(() => {}); /* (the loading screen is gone before any still) */
  const shot = async (name) => { if (!SHOT) return; await p.evaluate(() => { try { M3.render(0, CityMap.cam); } catch (e) {} }); await p.screenshot({ path: SHOT + '/' + name + '.png' }); };
  // the source: no player-facing KO wording or KO state left on the map side (the creatures' own pass-out is untouched: they have no KO text)
  const SRC = await p.evaluate(() => { const t = [WorldGolems.herDeath, WorldGolems.herRespawn].map(String).join(' '); return { ko: Object.prototype.hasOwnProperty.call(WorldGolems.W, 'ko'), dying: typeof WorldGolems.W.dying, txt: /knock|KO'?d/i.test(t), deathS: WORLD_GOLEMS.DEATH_S, old: WORLD_GOLEMS.KO_CALM_S }; });
  ok(!SRC.ko && SRC.dying === 'number' && !SRC.txt && SRC.deathS > 0 && SRC.old === undefined, 'death: the map has no KO state or wording any more (W.ko / KO_CALM_S gone; W.dying + DEATH_S ' + SRC.deathS + ') ' + JSON.stringify(SRC));
  // she arrives ~6 m from the nearest field's first golem (Tin field 5, ~440 m from her Ledge), a sword in hand
  const S0 = await p.evaluate(() => { S.swordR = 'bronze'; S.tswords = Object.assign({}, S.tswords, { bronze: 0 }); const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f05_00'), WS = Explore.WS, k = Explore.reach(g.sx + WS * 6, g.sy); Explore.enter(k[0], k[1]); for (let i = 0; i < 5; i++) Explore.tick(1 / 30); return !!g; });
  await p.waitForFunction(() => { Explore.tick(1 / 30); const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f05_00'); return g && g.inst; }, null, { timeout: 90000, polling: 100 }).catch(() => {});
  await p.evaluate(() => { window.__xt = Explore.tick; Explore.tick = () => {}; /* the page's own loop is held: the test drives the game's frames itself, so every wait is on an event */ });
  const A = await p.evaluate(() => { const W = WorldGolems.W, g = WorldGolems.list.find((q) => q.id === 'golem_tin_f05_00'), h = Explore.here(), WS = Explore.WS, U = WS * 1.18, F = Explore.ledgeFront(); if (!g || !g.inst) return { built: false };
    g.x = h[0] + 1.2 * U; g.y = h[1]; g.wp = null; g.hunt = true; g.hp = g.C.hp; g.atkT = 0.2; WorldGolems.engage(g); WorldGolems.W.F = Combat.newFight(Combat.playerStats()); W.F.hp = 1; /* one more hit kills her */
    const gold0 = (S.backpack || {})['coin:gold'] || 0, xp0 = (S.combat && S.combat.xp) || 0, bag0 = JSON.stringify(Object.assign({}, S.backpack, { 'coin:gold': 0 })), toasts = []; const t0 = window.toast; window.toast = (m) => { toasts.push(String(m)); try { t0 && t0(m); } catch (e) {} }; window.__toasts = toasts; window.__back = null;
    let f = 0; for (; f < 1500 && W.dying <= 0; f++) __xt(1 / 30); if (W.back) window.__back = { x: W.back.x, y: W.back.y };
    return { built: true, frames: f, dying: +W.dying.toFixed(2), deaths: W.deaths, death: CharView.death, back: W.back ? [Math.round(W.back.x), Math.round(W.back.y)] : null, eng: W.eng, hunting: WorldGolems.list.filter((q) => q.hunt).length, hp: W.F.hp, gold0, xp0, bag0, ledge: [Math.round(F.x), Math.round(F.y)], from: [Math.round(h[0]), Math.round(h[1])], toasts: toasts.slice() }; });
  ok(A.built && A.dying > 0 && A.deaths === 1 && A.death.on && A.death.mode === 0 && !A.eng && A.hunting === 0 && A.back, 'death: at 0 HP on the map she dies (W.dying > 0, the ash crumble plays where she fell, the fight ends, every golem calms) ' + JSON.stringify(A));
  ok(A.toasts.every((t) => !/knock|KO'?d|passed out/i.test(t)) && !(await p.evaluate(() => /knocked out|KO'd/i.test(document.body.innerText))), 'death: no "Knocked out" / KO\'d text anywhere ' + JSON.stringify(A.toasts));
  await p.evaluate(() => { const W = WorldGolems.W; for (let i = 0; i < 90 && CharView.death.u < 0.45; i++) __xt(1 / 30); }); await shot('death_1_crumbling');
  const B = await p.evaluate(() => { const W = WorldGolems.W, g = WorldGolems.list.find((q) => q.id === 'golem_tin_f05_00'), G = CharView.st.gnd, h0 = Explore.here(), q = [];
    const tap = Explore.goTo(h0[0] + 200, h0[1], null, {}), eng = WorldGolems.engage(g); /* a tap on the ground or on a golem while dead does nothing: her walker is held */ for (let i = 0; i < 20; i++) __xt(1 / 30); const h1 = Explore.here();
    const mid = { u: CharView.death.u, dying: W.dying, eng, moved: Math.hypot(h1[0] - h0[0], h1[1] - h0[1]) / Explore.WS, mv: G.mv, goal: !!G.goal };
    let f = 0; for (; f < 600 && W.dying > 0; f++) __xt(1 / 30); return { mid, f, dying: W.dying }; });
  ok(B.mid.u > 0.4 && B.mid.dying > 0 && B.mid.eng === false && B.mid.moved < 0.05 && !B.mid.goal && B.dying <= 0, 'death: while she is dead she cannot be steered or fight (no walk, no engage) until the dissolve is over ' + JSON.stringify(B));
  // she is back at her Ledge door: near ledgeFront, full HP, nothing lost, still has to run back (not moved on by itself)
  const C = await p.evaluate(() => { const W = WorldGolems.W, F = Explore.ledgeFront(), WS = Explore.WS; for (let i = 0; i < 3; i++) __xt(1 / 30); const h = Explore.here(), G = CharView.st.gnd;
    return { atLedge: +(Math.hypot(h[0] - F.x, h[1] - F.y) / WS).toFixed(1), hp: W.F.hp, max: W.F.max, from: W.back ? +(Math.hypot(W.back.x - h[0], W.back.y - h[1]) / WS).toFixed(0) : null, backOn: !!W.back, face: +G.face.toFixed(2), fface: +F.face.toFixed(2), death: CharView.death, xp: (S.combat && S.combat.xp) || 0, bag: JSON.stringify(Object.assign({}, S.backpack, { 'coin:gold': 0 })), gold: (S.backpack || {})['coin:gold'] || 0, toasts: window.__toasts.slice(), respawned: W.respawned, on: Explore.on }; });
  ok(C.on && C.atLedge <= 8 && C.hp === C.max && C.from > 100 && C.respawned === 1 && C.xp === A.xp0 && C.bag === A.bag0 && C.gold >= A.gold0 && Math.abs(C.face - C.fface) < 0.2, 'respawn: she is at her Ledge door at full HP, facing out, with her XP and backpack unchanged, ' + C.from + ' m from where she fell ' + JSON.stringify(C));
  ok(C.toasts.some((t) => /Ledge/.test(t) && /run back/i.test(t)), 'respawn: one short line tells her to run back ' + JSON.stringify(C.toasts));
  await p.evaluate(() => { for (let i = 0; i < 12; i++) __xt(1 / 30); }); await shot('death_2_reforming');
  const D = await p.evaluate(() => { let f = 0; for (; f < 300 && CharView.death.on; f++) __xt(1 / 30); const h = Explore.here(), F = Explore.ledgeFront(); return { f, death: CharView.death, still: +(Math.hypot(h[0] - F.x, h[1] - F.y) / Explore.WS).toFixed(1) }; });
  ok(!D.death.on && D.death.reform === 0 && !D.death.pts && D.still <= 8, 'respawn: the re-form finishes (her colours and materials restored) and she is still standing at the Ledge: she does not run back by herself ' + JSON.stringify(D));
  await shot('death_3_at_ledge');
  // the run back: on foot, to where she fell (tap there = goTo); the test waits on arrival
  const R = await p.evaluate(() => { const W = WorldGolems.W, b = window.__back, WS = Explore.WS; const P = Explore.goTo(b.x, b.y, null, {}); const h0 = Explore.here(), d0 = Math.hypot(b.x - h0[0], b.y - h0[1]) / WS; let f = 0, maxStep = 0, hp = Explore.here(), mid = null;
    for (; f < 6000; f++) { __xt(0.05); const h = Explore.here(), st = Math.hypot(h[0] - hp[0], h[1] - hp[1]) / WS; if (st > maxStep) maxStep = st; hp = h; const d = Math.hypot(b.x - h[0], b.y - h[1]) / WS; if (!mid && d < d0 * 0.5) { mid = f; window.__midShot = true; break; } if (d < 4) break; }
    return { planned: !!P, d0: Math.round(d0), f, mid, maxStep: +maxStep.toFixed(2), d: Math.round(Math.hypot(b.x - hp[0], b.y - hp[1]) / WS) }; });
  await shot('death_4_running_back');
  const R2 = await p.evaluate(() => { const W = WorldGolems.W, b = window.__back, WS = Explore.WS; let f = 0, h = Explore.here(), d = 1e9; for (; f < 6000; f++) { __xt(0.05); h = Explore.here(); d = Math.hypot(b.x - h[0], b.y - h[1]) / WS; if (d < 4) break; } return { f, d: Math.round(d), dying: W.dying }; });
  ok(R.planned && R.d0 > 100 && R2.d <= 4 && R.maxStep < 1, 'run back: she runs the ' + R.d0 + ' m back on foot to where she fell (arrived within 4 m after ' + (R.f + R2.f) + ' frames, no jumps; max step ' + R.maxStep + ' m) ' + JSON.stringify([R, R2]));
  await shot('death_5_back_at_spot');
  // a creature that dies still just pops (its own pass-out: coins + XP, respawn timer) - untouched
  const K = await p.evaluate(() => { const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f05_00'), W = WorldGolems.W; if (!g || !g.inst) return { built: false }; const h = Explore.here(), U = Explore.WS * 1.18; g.x = h[0] + 1.5 * U; g.y = h[1]; const rd = Combat.rollDamage; Combat.rollDamage = (...x) => Object.assign({}, rd(...x), { dmg: 9999, hit: true }); const k0 = W.kills, d0 = W.deaths; WorldGolems.strike(g); Combat.rollDamage = rd; return { built: true, dead: g.dead > 0, kills: W.kills - k0, deaths: W.deaths - d0, dying: W.dying }; });
  ok(K.built && K.dead && K.kills === 1 && K.deaths === 0 && K.dying === 0, 'creatures: a golem killed by her still just dies / pops as before (no change to the creatures) ' + JSON.stringify(K));
  // idle combat: she died while idling -> the menu state is 'dead' (not KO), she respawns at the Ledge and runs back on her own to where she fell, then the normal chain (engage the next of the kind) takes over; a second death in a row on the same kind stops it ('Too strong')
  const I = await p.evaluate(() => { const W = WorldGolems.W, o = {}; o.txt = typeof IDLE_MENU !== 'undefined' ? IDLE_MENU.TEXT.states : null; WorldGolems.disengage(); const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f05_00'); if (g && g.dead > 0) g.dead = 0;
    o.started = IdleCombat.start('tin_golem'); let f = 0; for (; f < 600 && !(W.eng && W.tgt); f++) __xt(1 / 30); o.engaged = !!(W.eng && W.tgt); const m = IdleCombat.main(); o.mode = m && m.mode;
    WorldGolems.herDeath(); o.backIdle = !!(W.back && W.back.idle); window.__back = { x: W.back.x, y: W.back.y }; __xt(1 / 30); o.deadState = IdleCombat.main() && IdleCombat.main().state; o.stillOn = !!IdleCombat.main();
    for (f = 0; f < 400 && W.dying > 0; f++) __xt(1 / 30); const F = Explore.ledgeFront(), h = Explore.here(); o.atLedge = +(Math.hypot(h[0] - F.x, h[1] - F.y) / Explore.WS).toFixed(1);
    const b = window.__back, WS = Explore.WS, d0 = Math.hypot(b.x - h[0], b.y - h[1]) / WS; o.d0 = Math.round(d0); const seen = {}; let dm = d0; f = 0;
    for (; f < 6000 && W.back && !W.eng; f++) { __xt(0.05); const q = IdleCombat.main(); if (q) seen[q.state] = (seen[q.state] || 0) + 1; const e = Explore.here(), d = Math.hypot(b.x - e[0], b.y - e[1]) / WS; if (d < dm) dm = d; }
    o.frames = f; o.seen = seen; o.dmin = Math.round(dm); o.backCleared = !W.back; const e2 = Explore.here(); o.dEnd = Math.round(Math.hypot(b.x - e2[0], b.y - e2[1]) / WS);
    for (f = 0; f < 400 && !(W.eng && W.tgt); f++) __xt(0.05); o.reEngaged = !!(W.eng && W.tgt); o.stillOn2 = !!IdleCombat.main(); o.deaths1 = IdleCombat.R ? IdleCombat.R.deaths : null;
    WorldGolems.herDeath(); __xt(1 / 30); o.stopped = !IdleCombat.main(); return o; });
  ok(I.txt && I.txt.dead === 'Dead' && !('ko' in I.txt), 'idle: the Idle Menu state reads Dead (no KO) ' + JSON.stringify(I.txt));
  ok(I.started && I.engaged && I.mode === 'combat' && I.backIdle && I.deadState === 'dead' && I.stillOn, 'idle: dying while idle-fighting shows the Dead state and keeps idle combat on ' + JSON.stringify(I));
  ok(I.atLedge <= 8 && I.d0 > 100 && I.dmin < I.d0 * 0.6 && I.backCleared && I.reEngaged && I.stillOn2 && I.seen.walking > 0, 'idle: she respawns at her Ledge and runs back on her own to where she fell (' + I.d0 + ' m; closed to ' + I.dmin + ' m, then one of her kind came within the chain range and the normal chain took over), engages the next one ' + JSON.stringify(I.seen));
  ok(I.stopped, 'idle: a second death in a row on the same kind stops idle combat (Too strong) ' + JSON.stringify({ stopped: I.stopped, deaths: I.deaths1 }));
  ok(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 4)));
  await b.close(); console.log(fails ? 'FAILED ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
