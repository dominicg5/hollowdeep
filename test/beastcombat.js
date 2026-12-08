// (Dominic 7 Dec 2026, t1290u: "My beast isn't joining in combat while I'm engaged") src/beast_party.js.
// A beast following her (and the Mole) joins HER map fight: runs to her target, swings on the beast's own timer with its own Attack clip, its damage lands on the
// target; when she taps away or the target dies it goes back to following her. She holds no sword here, so every point of damage is the beast's.
// Waits on game state (the page steps Explore.tick at 30 per game second). No stills.
const { chromium } = require('playwright-core');
const RATES_FN = require('fs').readFileSync('/workspace/hd-beast-combat-notes-rates.js', 'utf8');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    await p.addInitScript(() => { if (!sessionStorage.getItem('bcn')) { sessionStorage.setItem('bcn', '1'); localStorage.clear(); } });
    await p.goto(URL + '?quality=mobile&t=' + Date.now(), { timeout: 180000, waitUntil: 'load' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 400000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof Explore !== 'undefined' && Explore.on && CharView.st.gnd && typeof Companion !== 'undefined' && typeof BeastParty !== 'undefined' && typeof WorldGolems !== 'undefined', null, { timeout: 600000 });
    const E = (fn, a) => p.evaluate(fn, a);
    // advance the game until cond() holds (cond runs in the page), at most ~max game seconds
    const until = async (cond, max, arg) => { for (let c = 0; c < Math.ceil(max); c++) { const r = await p.evaluate(([cond, arg]) => { const f = eval('(' + cond + ')'); for (let i = 0; i < 30; i++) { if (f(arg)) return true; Explore.tick(1 / 30); } return f(arg); }, [cond, arg]); if (r) return true; } return false; };
    // setup: no sword for her, a Tin Golem beast in the Pet slot, a live golem near her as the target
    const S0 = await E(() => { Explore.build(); try { Equip.unequipAll(); } catch (e) {} S.swordL = S.swordR = null;
      const q = Beasts.dev.grant('tin_golem'); window.__u = q && q.uid != null ? q.uid : (Beasts.owned().find((o) => o.id === 'tin_golem') || {}).uid; Equip.setCompanion('beast:' + __u, true); Companion.sync();
      return { uid: __u, sword: IdleCombat.hasSword ? IdleCombat.hasSword() : null, ids: Companion.ids() }; });
    ok(S0.uid >= 1 && S0.ids.includes(S0.uid) && !S0.sword, 'a Tin Golem beast follows her, she holds no sword ' + JSON.stringify(S0));
    const k = 'beast:' + S0.uid;
    ok(await until(`(k) => { const s = Companion.state(k); return s.built && s.visible; }`, 600, k), 'the follower is built');
    const T0 = await E(() => { const h = Explore.here(), U = Explore.WS; let L = WorldGolems.list.filter((g) => g.dead <= 0 && !g.beast && !g.ally && Math.hypot(g.x - h[0], g.y - h[1]) < 30 * U).sort((a, c) => Math.hypot(a.x - h[0], a.y - h[1]) - Math.hypot(c.x - h[0], c.y - h[1]));
      if (!L.length) { const q = WorldGolems.list.find((g) => g.dead <= 0 && !g.beast); for (let n = 0; n < 16 && q; n++) { const a = n * Math.PI / 8, x = h[0] + Math.cos(a) * 6 * U, y = h[1] + Math.sin(a) * 6 * U; if (Explore.clsAt(x, y) === 1) { q.x = x; q.y = y; L = [q]; break; } } } /* none near: bring one to a spot 6 m off */
      const g = L[0]; if (!g) return null; window.__g = g; g.hp = g.C.hp = Math.max(g.C.hp, 400); /* tough: it outlives the test until we kill it */ const e = WorldGolems.engage(g); return { e, eng: WorldGolems.W.eng, kind: g.kind, d: Math.hypot(g.x - h[0], g.y - h[1]) / U, hp: g.hp }; });
    ok(T0 && T0.e && T0.eng, 'she engages a creature ' + JSON.stringify(T0));
    // 1. the beast runs to her target and squares up
    ok(await until(`() => { const s = BeastParty.state(); return s.on && s.fighters['${k}'] && s.fighters['${k}'].fighting && s.fighters['${k}'].swings > 0; }`, 900), 'the beast joins her fight and starts swinging');
    const A1 = await E((k) => { const r = Companion.rec(k), g = __g, U = Explore.WS * 1.18; return { dT: (Math.hypot(g.x - r.x, g.y - r.y) - (g.C.bodyR || 0) * Explore.WS) / U, clip: r.clip, st: BeastParty.state() }; }, k);
    ok(A1.dT < 3, 'it stands beside her target (' + A1.dT.toFixed(2) + ' m body to body)');
    // 2. its swings land: the target loses HP, and the Attack clip plays
    const hp0 = await E(() => __g.hp); let sawAtk = false;
    for (let c = 0; c < 20; c++) { const r = await E(([k, h0]) => { for (let i = 0; i < 30; i++) { Explore.tick(1 / 30); const r = Companion.rec(k); if (r.clip && /attack/i.test(r.clip)) window.__atk = true; } return { atk: !!window.__atk, hit: __g.hp < h0 }; }, [k, hp0]); sawAtk = sawAtk || r.atk; if (sawAtk && r.hit) break; }
    const A2 = await E((k) => ({ hp: __g.hp, st: BeastParty.state().fighters[k], ally: WorldGolems.W.allyHit, hunt: __g.hunt }), k);
    ok(A2.hp < hp0 && A2.st.hits > 0 && A2.st.dmg > 0, 'its hits damage the target: HP ' + hp0 + ' -> ' + A2.hp + ' ' + JSON.stringify(A2.st));
    ok(sawAtk, 'it plays its own Attack clip while swinging');
    // 3. she taps away (disengage): the beast drops the fight and comes back to her
    await E(() => { WorldGolems.disengage(); });
    ok(await until(`() => !BeastParty.target() && !(BeastParty.state().fighters['${k}'] || {}).fighting`, 60), 'fight over (she tapped away): the beast drops it');
    ok(await until(`(k) => { const s = Companion.state(k); return s.d != null && s.d < Companion.CFG.TRAIL.leashM + 1.5; }`, 900, k), 'and follows her again');
    // 4. again, and the target dies: same
    await E(() => { WorldGolems.engage(__g); });
    ok(await until(`() => { const f = BeastParty.state().fighters['${k}']; return BeastParty.target() === __g && f && f.fighting; }`, 600), 'a new fight: it joins again');
    const sw1 = await E((k) => BeastParty.state().fighters[k].swings, k);
    ok(await until(`(k) => BeastParty.state().fighters[k].swings > ${sw1}`, 300, k), 'it swings in the new fight');
    await E(() => { __g.hp = 0; WorldGolems.hurt(__g, { dmg: 1, hit: true }, 'her'); });
    const D = await E(() => ({ dead: __g.dead > 0, eng: WorldGolems.W.eng }));
    ok(D.dead && !D.eng, 'the target dies: her fight ends ' + JSON.stringify(D));
    ok(await until(`(k) => !(BeastParty.state().fighters[k] || {}).fighting && Companion.state(k).d < Companion.CFG.TRAIL.leashM + 1.5`, 900, k), 'the beast drops the dead target and follows her again');
    // 5. the Mole, when he is the one equipped, joins too
    const M0 = await E(() => { Equip.setCompanion('mole', true); Companion.sync(); const h = Explore.here(); const L = WorldGolems.list.filter((g) => g.dead <= 0 && !g.beast).sort((a, c) => Math.hypot(a.x - h[0], a.y - h[1]) - Math.hypot(c.x - h[0], c.y - h[1]));
      window.__m = L[0]; if (!__m) return null; __m.hp = __m.C.hp = 400; return { mole: Mole.on, e: WorldGolems.engage(__m), ids: Companion.ids() }; });
    ok(M0 && M0.mole && M0.e, 'the Mole is equipped and she engages a creature ' + JSON.stringify(M0));
    const mh0 = await E(() => __m.hp);
    ok(await until(`() => { const f = BeastParty.state().fighters['pet:mole']; return f && f.fighting && f.hits > 0 && __m.hp < ${mh0}; }`, 900), 'the Mole joins her fight and its hits damage the target');
    await E(() => { WorldGolems.disengage(); });
    ok(await until(`() => !(BeastParty.state().fighters['pet:mole'] || {}).fighting`, 60), 'fight over: the Mole drops it and follows again');
    // 6. (t1295u) idle combat side slot: after a kill the beast walks to the next live creature of its kind at its own walk speed; its kill rate uses that walk
    const I0 = await E(() => { Combat.setLevel(35, S); const q = Beasts.dev.grant('lumen_mushroom'); const uid = q && q.uid != null ? q.uid : (Beasts.owned().find((o) => o.id === 'lumen_mushroom') || {}).uid; window.__iu = uid;
      const okS = IdleCombat.startSlot('n', 'tin_golem', uid); const j = IdleCombat.slotJob('n'); let moved = false;
      if (j && j.anchor) { const a = j.anchor, k = Explore.reach(a.x + Explore.WS * 9, a.y + Explore.WS * 3) || [a.x + Explore.WS * 9, a.y]; Explore.enter(k[0], k[1]); moved = true; } // she stands near the job so its fight is drawn (SHOW_M)
      BeastFight.sync(); const f = BeastFight.R['n'];
      return { okS, job: !!j, moved, fight: !!f, kin: WorldGolems.list.filter((g) => g.kind === 'tin_golem' && g.dead <= 0).length }; });
    ok(I0.okS && I0.job, 'a Lumen Mushroom beast is sent to idle combat in side slot n against Tin Golems ' + JSON.stringify(I0));
    ok(await until(`() => { BeastFight.sync(); const f = BeastFight.R['n']; return f && f.B.I && f.F.I; }`, 600), 'its idle fight is drawn on the map');
    // kill the picture foe the way its own strike does (hp 0 -> kill), then let its death timer run out
    await E(() => { const f = BeastFight.R['n']; window.__bx = f.B.x; window.__by = f.B.y; f.F.hp = 0.0001; });
    ok(await until(`() => { const f = BeastFight.R['n']; if (f && f.phase === 'fight' && f.F.dead <= 0 && f.kills === 0) f.F.hp = 0.0001;
      if (f && f.F.dead > 0 && f.F.dead < 1e9) f.F.dead = Math.min(f.F.dead, 0.05); const s = BeastFight.state('n'); return s && (s.phase === 'walk' || s.phase === 'wait'); }`, 900), 'after a kill the beast sets off (walk) instead of a new foe appearing in front of it');
    const W0 = await E(() => { const f = BeastFight.R['n'], s = BeastFight.state('n'); return { phase: s.phase, kills: s.kills, walkSpd: s.walkSpd, foeVisible: !!(f.F.I && f.F.I.root.visible), next: s.nextFoe, nx: f.nextG ? f.nextG.x : null, ny: f.nextG ? f.nextG.y : null }; });
    ok(W0.phase === 'walk' && !W0.foeVisible, 'the killed foe is gone while the beast walks ' + JSON.stringify(W0));
    const W1 = await E(() => { const f = BeastFight.R['n']; const x0 = f.B.x, y0 = f.B.y, m0 = f.walkM || 0; let t = 0; for (let i = 0; i < 90 && f.phase === 'walk'; i++) { Explore.tick(1 / 30); t += 1 / 30; } const d = (f.walkM || 0) - m0, straight = Math.hypot(f.B.x - x0, f.B.y - y0) / Explore.WS; return { d, straight, t, v: d / t, spd: BeastFight.state('n').walkSpd, phase: f.phase, clip: f.B.anim, path: f.path ? f.path.length : 0 }; });
    ok(W1.d > 0 && Math.abs(W1.v - W1.spd) < W1.spd * 0.35 + 0.05, 'it walks at its own species walk speed: ' + W1.v.toFixed(2) + ' m/s vs ' + W1.spd + ' m/s ' + JSON.stringify({ phase: W1.phase, clip: W1.clip }));
    ok(await until(`() => { const f = BeastFight.R['n']; return f && f.phase === 'fight' && f.F.dead <= 0 && !f.F.gone; }`, 3000), 'it reaches the next creature and fights it there');
    const W2 = await E((W0) => { const f = BeastFight.R['n'], g = f.foeG, U = Explore.WS, nx = W0.nx, ny = W0.ny; return { phase: f.phase, kills: f.kills, foeMoved: g && nx != null ? +(Math.hypot(g.x - nx, g.y - ny) / U).toFixed(1) : null, moved: Math.hypot(f.B.x - __bx, f.B.y - __by) / U, walkedM: f.walkM, toNext: nx != null ? Math.hypot(f.cx - nx, f.cy - ny) / U : null, foeVisible: !!(f.F.I && f.F.I.root.visible) }; }, W0);
    ok(W2.moved > 1 && W2.toNext != null && W2.toNext < 6 && W2.foeVisible, 'the new fight is at the next creature (' + (W2.toNext == null ? '-' : W2.toNext.toFixed(1)) + ' m from where it stood), the beast walked ' + W2.moved.toFixed(1) + ' m ' + JSON.stringify(W2));
    const RT = await E(() => { const j = IdleCombat.slotJob('n'), r = IdleCombat.mainRate(j); return { run: r.run, tW: r.tW, walkM: r.walkM, killsH: r.killsH, ok: r.ok, why: r.why }; });
    const SPD = await E(() => BeastFight.state('n').walkSpd);
    console.log('RATE side slot n: ' + JSON.stringify(RT) + ' beast walk ' + SPD);
    ok(RT.ok && RT.tW > 0, 'the side-slot beast earns kills from its own walk (' + RT.killsH + '/h, walk ' + RT.walkM + ' m in ' + RT.tW + ' s)');
    // table
    const TB = await E((fn) => eval('(' + fn + ')')(25), RATES_FN);
    console.log('TABLE ' + JSON.stringify(TB));

    // 7. (GD-179) species speeds: raw, no drawn-size scaling; flyers well above the ground species; one table for beasts and wild map creatures; the Mole has one
    const SS = await E(() => { const ids = Object.keys(SPECIES_SPEED.MPS), T = ids.map((id) => { const row = Creatures.get(id); return { id, flyer: speciesIsFlyer(id), spd: speciesMoveSpeed(id), rowSpd: row ? row.walkSpd : null, row0: row ? row.walkSpd0 : null }; });
      const ground = T.filter((r) => !r.flyer && r.id !== 'mole_pet').map((r) => r.spd).sort((a, b) => a - b), fly = T.filter((r) => r.flyer).map((r) => r.spd);
      const missing = Object.keys(CREATURE_DATA).filter((id) => SPECIES_SPEED.MPS[id] == null);
      const wild = WorldGolems.list.filter((g) => g.C).map((g) => ({ kind: g.kind, c: g.C.walkSpd, t: SPECIES_SPEED.MPS[g.kind] }));
      const wildBad = wild.filter((w) => w.t != null && Math.abs(w.c - w.t) > 1e-6).length;
      return { T, groundMax: ground[ground.length - 1], groundMedian: ground[Math.floor(ground.length / 2)], flyMin: Math.min(...fly), missing, wildN: wild.length, wildBad, wildKinds: [...new Set(wild.map((w) => w.kind))].length }; });
    const leo = SS.T.find((r) => r.id === 'sunspot_leopard'), gri = SS.T.find((r) => r.id === 'goldgrain_griffin'), mole = SS.T.find((r) => r.id === 'mole_pet');
    ok(leo && Math.abs(leo.spd - 2.359) < 1e-6 && gri && Math.abs(gri.spd - 3.36) < 1e-6, 'big beasts use their raw species speed: Leopard ' + (leo && leo.spd) + ', Griffin ' + (gri && gri.spd) + ' m/s');
    ok(SS.flyMin > SS.groundMax, 'every flyer is faster than every ground species: slowest flyer ' + SS.flyMin + ' vs fastest ground ' + SS.groundMax + ' m/s (ground median ' + SS.groundMedian + ')');
    ok(mole && mole.spd > 0, 'the Mole has a species speed: ' + (mole && mole.spd) + ' m/s');
    ok(!SS.missing.length, 'every creature row is in the table' + (SS.missing.length ? ': missing ' + SS.missing.join() : ''));
    ok(SS.wildN > 0 && SS.wildBad === 0, 'the wild creatures on the map move at the table speed (' + SS.wildN + ' spawned, ' + SS.wildKinds + ' kinds, ' + SS.wildBad + ' off)');
    ok(!errs.length, 'no page / console errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  } catch (e) { ok(false, 'exception ' + (e && e.stack || e)); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();
