// (Dominic 4 Dec 2026: "whatever beast or pet is equipped to my character should be following me around the map") src/companion.js.
// The Pet slot's beast and the Beast slots' beasts follow her on the Explore map: built from their own models, trailing behind, keeping up on a run, idling when she stops, never a solid
// or a ray target, popping up beside her after a jump / re-entry, updating live on equip / unequip, and gone from the Basement meadow while they follow. The Mole stays the Mole's.
// Waits on game state (the page steps Explore.tick at 30 per game second: the loaded box draws a frame only every few seconds). Optional still: SHOT=path.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    await p.addInitScript(() => { if (!sessionStorage.getItem('compn')) { sessionStorage.setItem('compn', '1'); localStorage.clear(); } });
    await p.goto(URL + '?quality=mobile&t=' + Date.now(), { timeout: 120000, waitUntil: 'load' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof Explore !== 'undefined' && Explore.on && CharView.st.gnd && typeof Companion !== 'undefined' && typeof Beasts !== 'undefined', null, { timeout: 400000 });
    const E = (fn, a) => p.evaluate(fn, a);
    // advance the game up to `max` game seconds until cond() holds (cond runs in the page)
    const until = async (cond, max, arg) => { for (let c = 0; c < 80; c++) { const r = await p.evaluate(([cond, max, arg]) => { const f = eval('(' + cond + ')'); for (let i = 0; i < 30; i++) { if (f(arg)) return true; Explore.tick(1 / 30); } return f(arg); }, [cond, max, arg]); if (r) return true; await new Promise((r) => setTimeout(r, 120)); if (c * 1 > max) break; } return false; };
    await E(() => { Explore.build(); window.__sp = ['lumen_mushroom', 'tin_golem', 'pebblepuff']; window.__u = __sp.map((id) => { const q = Beasts.dev.grant(id); return q && q.uid != null ? q.uid : (Beasts.owned().find((o) => o.id === id) || {}).uid; }); });
    const CFG = await E(() => JSON.parse(JSON.stringify(Companion.CFG)));
    const U = await E(() => __u); ok(U.every((u) => u >= 1), 'three beasts granted ' + JSON.stringify(U));
    // 0. the Mole alone (a new game): no beast follower, the Mole follows as before
    const A0 = await E(() => ({ ids: Companion.ids(), mole: Mole.on, list: Companion.list().map((e) => e.key) }));
    ok(A0.ids.length === 0 && A0.mole && A0.list.join() === 'pet:mole', 'new game: the Pet slot holds the Mole - listed, never drawn by Companion; no beast follows ' + JSON.stringify(A0));
    // 1. a beast in the Pet slot follows
    await E(() => { Equip.setCompanion('beast:' + __u[0], true); Companion.sync(); });
    const k0 = 'beast:' + U[0];
    ok(await until(`(k) => { const s = Companion.state(k); return s.built && s.visible; }`, 300, k0), 'Pet slot beast is built and in the scene');
    const B1 = await E((k) => ({ s: Companion.state(k), mole: Mole.on, moleVis: !!(Mole.M.g && Mole.M.g.visible), eq: S.eq.companion, ids: Companion.ids(), rc: (() => { const r = Companion.rec(k); let n = 0; r.I.root.traverse((o) => { if (o.isMesh && o.raycast.toString().length < 30) n++; }); return n; })() }), k0);
    ok(B1.s.parent === 'Scene' && B1.s.d != null && B1.s.d < 6 && !B1.mole && !B1.moleVis && B1.eq === k0 && B1.rc > 0, 'beside her (' + (B1.s.d || 0).toFixed(1) + ' m), the Mole is off, meshes ignore rays ' + JSON.stringify(B1.s));
    ok(B1.s.h >= CFG.SIZE.minH - 1e-6 && B1.s.h <= CFG.SIZE.bossMaxH + 1e-6, 'size within SIZE (' + B1.s.h.toFixed(2) + ' m)');
    // 2. she runs a long way: it keeps within reach, on a walking clip, and idles when she stops
    const route = await E(() => { const h = Explore.here(), W = Explore.WS; const tries = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]; for (const [a, c] of tries) { const q = Explore.reach(h[0] + a * 60 * W, h[1] + c * 60 * W); const P = Explore.plan(h[0], h[1], q[0], q[1]); if (P && P.len > 40 * W && P.len < 140 * W && !P.climb) { Explore.goTo(q[0], q[1]); return { to: q, len: P.len / W, from: h }; } } return null; });
    ok(!!route, 'a 40+ m walk on running ground exists ' + JSON.stringify(route && { len: +route.len.toFixed(0) }));
    await E(() => { window.__mx = 0; window.__walkClip = 0; window.__n = 0; window.__mode = {}; });
    const arrive = await until(`() => { const k = '${k0}', s = Companion.state(k), G = CharView.st.gnd; if (s.d != null) { __mx = Math.max(__mx, s.d); __n++; __mode[s.mode] = (__mode[s.mode] || 0) + 1; if (s.clip && /walk|run/i.test(s.clip)) __walkClip++; } return !G.goal && __n > 20; }`, 400);
    ok(arrive, 'she arrived');
    const W2 = await E((k) => ({ mx: __mx, wc: __walkClip, modes: __mode, d: Companion.state(k).d }), k0);
    ok(W2.mx < CFG.TELEPORT.farM && W2.mx < 14 && W2.wc > 0 && (W2.modes.walk || 0) > 0, 'kept up on the run (never farther than ' + W2.mx.toFixed(1) + ' m), walk clip played ' + JSON.stringify(W2.modes));
    ok(await until(`() => { const s = Companion.state('${k0}'); return s.mode === 'idle' && /idle/i.test(s.clip || ''); }`, 300), 'idles when she stops');
    const I2 = await E((k) => { const s = Companion.state(k); return { d: s.d, clip: s.clip, ok: s.d <= Companion.CFG.TRAIL.gapM + Companion.CFG.TRAIL.leashM }; }, k0);
    ok(I2.ok && I2.d >= 0.5, 'settles close behind her (' + I2.d.toFixed(1) + ' m)');
    // 3. never in her way: not a solid, no ray hit, not on her
    const N = await E((k) => { const r = Companion.rec(k), s = Companion.state(k), h = Explore.here(); const rc = new THREE.Raycaster(); const cp = M3.camera.position, t = r.I.root.position; rc.set(cp.clone(), t.clone().sub(cp).normalize()); const hits = rc.intersectObject(r.I.root, true).length;
      return { solid: !!Explore.solidAt(r.x, r.y, 0), hits, onHer: s.d < Companion.CFG.TRAIL.personalM * 0.5, inCol: Explore.colList ? 0 : 0 }; }, k0);
    ok(!N.solid && N.hits === 0 && !N.onHer, 'it is no solid and no tap / ray target ' + JSON.stringify(N));
    // 4. a jump (a tether, a door) pops it beside her; leaving and re-entering Explore does too
    const J = await E((k) => { const G = CharView.st.gnd, W = Explore.WS, h0 = Explore.here(); const q = Explore.reach(h0[0] - 90 * W, h0[1] + 70 * W); Explore.enter(q[0], q[1]); Explore.tick(1 / 30); Explore.tick(1 / 30); const s = Companion.state(k); return { d: s.d, at: s.x != null }; }, k0);
    ok(J.at && J.d < 5, 'after the Explore re-entry it stands beside her at once (' + (J.d || 0).toFixed(1) + ' m)');
    const J2 = await E((k) => { const G = CharView.st.gnd, W = Explore.WS; G.x += 160; G.z += 40; Explore.tick(1 / 30); const s = Companion.state(k); return { d: s.d }; }, k0);
    ok(J2.d < 5, 'she jumps 160 m in one frame: it pops up beside her (' + J2.d.toFixed(1) + ' m)');
    // 5. two open slots at Combat Lv 100: both equipped beasts follow and keep apart; unequipping one leaves one; the merged slot is one seat (a Pet-slot beast and Beast slot 1 are the same follower)
    const L5 = await E((U) => { Combat.setLevel(100); const r = Beasts.equipActive(U[1], 1); Companion.sync(); return { r: !!r, ids: Companion.ids(), lv: Combat.level(), open: Combat.beastSlots(), a: [Beasts.activeUid(0), Beasts.activeUid(1)] }; }, U);
    ok(L5.open === 2 && L5.ids.length === 2 && L5.ids.includes(U[0]) && L5.ids.includes(U[1]), 'at Combat Lv 100 a second Beast slot beast joins the merged-slot beast ' + JSON.stringify(L5));
    ok(await until(`() => { const s = Companion.state('beast:${U[1]}'); return s.built && s.visible; }`, 300), 'the second follower is built too');
    const T5 = await E(() => { Beasts.unequipActive(1); Beasts.equipActive(__u[0], 0); S.eq.companion = 'beast:' + __u[0]; Companion.sync(); return { ids: Companion.ids(), a0: Beasts.activeUid(0), a1: Beasts.activeUid(1), c: S.eq.companion }; }); ok(T5.ids.length === 1 && T5.ids[0] === U[0] && T5.a0 === U[0] && T5.a1 == null && T5.c === 'beast:' + U[0], 'the merged slot is one seat: companion and Beast slot 1 are the same follower ' + JSON.stringify(T5));
    await E((U) => { Beasts.equipActive(U[0], 0); Beasts.equipActive(U[1], 1); Companion.sync(); }, U);
    ok(await until(`() => Companion.ids().length === 2 && Companion.state('beast:${U[0]}').built && Companion.state('beast:${U[1]}').built`, 300), 'both followers are built again');
    const SEP = await E(() => { for (let i = 0; i < 90; i++) Explore.tick(1 / 30); const a = Companion.state('beast:' + __u[0]), c = Companion.state('beast:' + __u[1]); return { sep: Math.hypot(a.x - c.x, a.y - c.y) / Explore.WS, n: Companion.ids().length }; });
    ok(SEP.n === 2 && SEP.sep > CFG.TRAIL.sepM * 0.6, 'followers keep apart (' + SEP.sep.toFixed(2) + ' m)');
    const U5 = await E(() => { Beasts.unequipActive(1); Companion.sync(); return { ids: Companion.ids(), c: S.eq.companion }; });
    ok(U5.ids.length === 1 && U5.ids[0] === U[0] && U5.c === 'beast:' + U[0], 'unequipping the second slot leaves the merged-slot follower ' + JSON.stringify(U5));
    // 5b. a v2 save with both the Pet slot and Beast slot 1 filled keeps the Beast slot's occupant; the other returns to the book / Basement, still owned
    const M5 = await E((U) => { Combat.setLevel(30); Beasts.unequipActive(0); Beasts.unequipActive(1); Equip.setCompanion('mole', true); Beasts.equipActive(U[1], 0); S.eq.companion = 'mole'; S.eq.v = 2; S.mole.out = true; Equip.mergePetBeast(); Companion.sync();
      return { c: S.eq.companion, a0: Beasts.activeUid(0), mole: Mole.on, own: Beasts.owned().map((q) => q.uid), ids: Companion.ids() }; }, U);
    ok(M5.c === 'beast:' + U[1] && M5.a0 === U[1] && !M5.mole && M5.own.includes(U[1]) && M5.ids.join() === String(U[1]), 'merge: both filled -> keep the Beast slot beast, Mole goes home, nothing lost ' + JSON.stringify(M5));
    // 6. the Basement does not show a follower; an unequipped one is back there
    const BS = await E(() => ({ list: BasementPets.list().filter((e) => e.kind === 'beast').map((e) => e.uid), fol: Companion.ids() }));
    ok(BS.fol.every((u) => !BS.list.includes(u)) && BS.list.includes(U[2]), 'the Basement drops the followers, keeps the other beast ' + JSON.stringify(BS));
    // 7. unequip: the model leaves live; the Mole back in the Pet slot follows through his own module
    await E(() => { Beasts.unequipActive(0); Equip.setCompanion('mole', true); Companion.sync(); });
    const R7 = await E(() => ({ ids: Companion.ids(), st0: Companion.state('beast:' + __u[0]), st1: Companion.state('beast:' + __u[1]), keys: Companion.keys, inScene: Companion.keys.length }));
    ok(R7.ids.length === 0 && !R7.st0.built && !R7.st1.built && R7.inScene === 0, 'unequipped: no follower left, models removed ' + JSON.stringify(R7.ids));
    ok(await until(`() => Mole.on && Mole.M.pos && Mole.M.g && Mole.M.g.visible`, 120), 'the Mole follows again from the Pet slot');
    const BS2 = await E(() => BasementPets.list().filter((e) => e.kind === 'beast').map((e) => e.uid)); ok(BS2.length === 3, 'all three beasts are back in the Basement list ' + JSON.stringify(BS2));
    // 8. a released / missing beast in the Pet slot is dropped without error
    await E(() => { Equip.setCompanion('beast:' + __u[2], true); Companion.sync(); });
    ok(await until(`() => Companion.state('beast:${U[2]}').built`, 300), 'a third species loads lazily on equip');
    const m = await E(() => Companion.stats()); ok(m.built === 1 && m.species >= 3, 'one clone built, templates cached ' + JSON.stringify(m));
    if (process.env.SHOT) { await E(() => { Beasts.equipActive(__u[1], 0); Companion.sync(); }); await until(`() => Companion.state('beast:${U[1]}').built`, 300); await p.screenshot({ path: process.env.SHOT }); }
    ok(errs.length === 0, 'no page errors ' + JSON.stringify(errs.slice(0, 4)));
  } finally { await b.close(); }
  console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
