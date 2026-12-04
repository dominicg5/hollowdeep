// (4 Dec 2026, Dominic: "How many do we show in the attack playground? I'd mimic the same theme" / "have them freely roaming the entire basement and when the map is pulled up allow for zooming
// in and out ... tap on the map to walk there") a 40-beast roster in the Basement meadow:
//  - no cap of 12: every owned beast (one per copy) + the Mole stand there, under BASEMENT_PETS.BEASTS.ceiling only
//  - Playground-style loading: the nearest few are built at once, the rest only within PLAYGROUND_COMBAT.LAZY.LOAD_M of her (and they follow her as she walks); one species fetch pair at a time
//  - Playground-style culling: out-of-view residents are hidden and their clips step every HIDDEN_EVERY frames
//  - they roam the whole meadow (never on the ladder, a rock or each other); the map's pins follow live
//  - the Basement map zooms (buttons, pinch), pans, and a tap walks her to that point
//  - perf: draw calls / tris / ms per frame with the 40-beast roster vs the Attack Playground (default lazy state and everything loaded)
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { if (!sessionStorage.getItem('bspets')) { sessionStorage.setItem('bspets', '1'); localStorage.clear(); } });
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'commit' });
  await p.waitForFunction(() => !!window.HD_READY && !(document.getElementById('hdBoot') || { classList: { contains: () => false } }).classList.contains('on'), null, { timeout: 240000 }).catch(() => {});
  await p.waitForFunction(() => typeof Explore !== 'undefined' && Explore.on && typeof Equip !== 'undefined' && typeof BasementPets !== 'undefined', null, { timeout: 180000 }).catch(() => {});
  const E = (fn, arg) => p.evaluate(fn, arg);
  await E(() => { try { closeModalQuiet(); } catch (e) {} S.charSex = 'f'; });
  // a 40-beast roster: one of each of 40 species
  const gr = await E(() => { const ids = Beasts.ids.slice(0, 40); for (const id of ids) Beasts.dev.grant(id); Equip.unequipCompanion(); save(); return { species: ids.length, owned: Beasts.owned().length }; });
  ok(gr.owned >= 40, 'roster: ' + JSON.stringify(gr));
  await E(() => { const V = CharView, st = V.st, HM = V.HM; document.querySelector('nav#tabs [data-tab=home]').click(); st.paused = true; V.sim(1 / 30, 30); if (HM.mode !== 'in') V.setHomeMode('in'); V.sim(1 / 30, 10); Basement.enter({ instant: true }); V.sim(1 / 30, 20); });
  const sim = (n) => E((n) => { CharView.sim(1 / 30, n); }, n);
  const waitLoaded = async (ms) => { const t0 = Date.now(); let S0 = null; while (Date.now() - t0 < ms) { S0 = await E(() => { CharView.sim(1 / 30, 6); const s = BasementPets.stats(); return s; }); if (!S0.fetching && !S0.loading) { const s2 = await E(() => { CharView.sim(1 / 30, 12); return BasementPets.stats(); }); if (s2.built === S0.built) return s2; } await p.waitForTimeout(400); } return S0; };
  const S1 = await waitLoaded(240000);
  const L1 = await E(() => ({ n: BasementPets.list().length, beasts: BasementPets.list().filter((e) => e.kind === 'beast').length, mole: BasementPets.list().some((e) => e.key === 'pet:mole'), ceil: BASEMENT_PETS.BEASTS.ceiling, cap: BASEMENT_PETS.BEASTS.cap, owned: Beasts.owned().length }));
  ok(L1.beasts === L1.owned && L1.owned >= 40 && L1.mole && L1.cap === undefined && L1.ceil >= 40 && L1.n === L1.beasts + 1, 'every owned beast + the Mole stand in the meadow, no 12 cap (ceiling ' + L1.ceil + ') ' + JSON.stringify(L1));
  // lazy: the nearest are built, the far ones are not (Playground's LAZY / CULL values are in use)
  const Z = await E(() => ({ lazy: BASEMENT_PETS.LAZY, cull: BASEMENT_PETS.CULL, pg: { lazy: PLAYGROUND_COMBAT.LAZY, cull: PLAYGROUND_COMBAT.CULL } }));
  ok(Z.lazy.LOAD_M === Z.pg.lazy.LOAD_M && Z.lazy.FETCHES === Z.pg.lazy.FETCHES && Z.cull.HIDDEN_EVERY === Z.pg.cull.HIDDEN_EVERY && Z.cull.FAR_M === Z.pg.cull.FAR_M && Z.cull.FAR_EVERY === Z.pg.cull.FAR_EVERY && Z.cull.PAD_M === Z.pg.cull.PAD_M, 'the Basement uses the Playground\'s lazy / cull numbers ' + JSON.stringify(Z));
  ok(S1.built >= 12 && S1.built < S1.n && S1.n >= 41, 'lazy: nearest built (' + S1.built + ') but not all ' + S1.n + ' ' + JSON.stringify(S1));
  const nearAll = await E(() => { const G = CharView.st.gnd, R0 = BASEMENT_PETS.LAZY.LOAD_M + Math.max(0, 0); return BasementPets.list().filter((e) => { const r = BasementPets.rec(e.key); return r && Math.hypot(r.x - G.x, r.z - G.z) < BASEMENT_PETS.LAZY.LOAD_M; }).every((e) => BasementPets.state(e.key).built); });
  ok(nearAll, 'everyone within LOAD_M (' + Z.lazy.LOAD_M + ' m) of her is built');
  // spots: nobody on the ladder, a rock, each other; inside the wall
  const geo = () => E(() => { const Mo = CharView.HM.bsM, L = BASEMENT_CFG.EXIT, rs = BasementPets.list().map((e) => BasementPets.rec(e.key)); let minD = 99; for (let a = 0; a < rs.length; a++) for (let c = a + 1; c < rs.length; c++) minD = Math.min(minD, Math.hypot(rs[a].x - rs[c].x, rs[a].z - rs[c].z));
    return { n: rs.length, minD: +minD.toFixed(2), ladD: +Math.min(...rs.map((r) => Math.hypot(r.x - L.x, r.z - L.z))).toFixed(2), rockD: +Math.min(...rs.map((r) => Math.min(...Mo.obs.map((o) => Math.hypot(r.x - o.x, r.z - o.z) - o.r)))).toFixed(2), maxR: +Math.max(...rs.map((r) => Math.hypot(r.x, r.z))).toFixed(1), walkR: Mo.walkR, atHer: +Math.min(...rs.map((r) => Math.hypot(r.x - CharView.st.gnd.x, r.z - CharView.st.gnd.z))).toFixed(2) }; });
  const G0 = await geo();
  ok(G0.minD >= 1.3 && G0.ladD >= 2.4 && G0.rockD >= 0.2 && G0.maxR <= G0.walkR && G0.atHer >= 1.0, 'start places: apart, off the ladder and rocks, inside the wall, none on her ' + JSON.stringify(G0));
  // roaming over the whole meadow
  const start = await E(() => Object.fromEntries(BasementPets.list().map((e) => { const r = BasementPets.rec(e.key); return [e.key, [r.x, r.z]]; })));
  let worst = { minD: 99, ladD: 99, rockD: 99 }, maxR = 0, sampleSeen = new Set();
  for (let i = 0; i < 12; i++) { await sim(300); const g = await geo(); worst.minD = Math.min(worst.minD, g.minD); worst.ladD = Math.min(worst.ladD, g.ladD); worst.rockD = Math.min(worst.rockD, g.rockD); maxR = Math.max(maxR, g.maxR); }
  const R1 = await E((start) => { const out = BasementPets.list().map((e) => { const r = BasementPets.rec(e.key), s = start[e.key]; return { k: e.key, mode: r.mode, d: Math.hypot(r.x - s[0], r.z - s[1]), r: Math.hypot(r.x, r.z), roam: r.roam }; }); const R = out.filter((q) => q.roam); return { moved: R.filter((q) => q.d > 5).length, of: R.length, far: R.filter((q) => q.r > 80).length, moleStill: out.find((q) => q.k === 'pet:mole').d < 0.5, maxR: Math.max(...R.map((q) => q.r)) }; }, start);
  ok(R1.moved >= R1.of * 0.8 && R1.far >= 3 && R1.moleStill && maxR <= G0.walkR, 'roaming: ' + R1.moved + '/' + R1.of + ' moved > 5 m in two minutes, ' + R1.far + ' are out past 80 m, the Mole stays put ' + JSON.stringify(R1));
  ok(worst.minD >= 1.2 && worst.ladD >= 2.3 && worst.rockD >= 0.15, 'roaming: never on the ladder, a rock or each other (worst ' + JSON.stringify(worst) + ')');
  const wc = await waitLoaded(120000);
  const anim = await E(() => { const ks = BasementPets.list().filter((e) => e.kind === 'beast').map((e) => Object.assign({ e }, BasementPets.state(e.key))).filter((q) => q.built); const cl = (q) => Creatures.get(q.e.id).clips; const okc = ks.filter((q) => q.clip === (q.mode === 'walk' && BasementPets.rec(q.e.key).walk ? cl(q).walk : cl(q).idle)); return { walk: ks.filter((q) => q.mode === 'walk').length, idle: ks.filter((q) => q.mode !== 'walk').length, right: okc.length, n: ks.length, bad: ks.filter((q) => !okc.includes(q)).map((q) => q.e.id + ':' + q.clip + ':' + q.mode) }; });
  ok(anim.right === anim.n && anim.idle > 0 && anim.walk > 0, 'built beasts play Walk / Idle ' + JSON.stringify(anim));
  // lazy follows her: walk her across the meadow, the ones near her new spot get built, the ones she left are kept
  // walk out after a far, not-yet-built beast (it roams, so she re-aims every 2 s until she is beside it) and check it and its neighbours get built
  const tg = await E(() => { const G = CharView.st.gnd, rs = BasementPets.list().filter((e) => e.kind === 'beast').map((e) => BasementPets.rec(e.key)).filter((r) => !r.g).sort((a, b) => Math.hypot(b.x - G.x, b.z - G.z) - Math.hypot(a.x - G.x, a.z - G.z)); const r = rs[Math.min(2, rs.length - 1)]; return { x: r.x, z: r.z, k: r.key }; });
  let d2 = 999, W1 = null; for (let i = 0; i < 200 && d2 > 6; i++) { W1 = await E((k) => { const r = BasementPets.rec(k); return CharView.bsWalkTo(r.x, r.z); }, tg.k); await sim(60); d2 = await E((k) => { const r = BasementPets.rec(k), G = CharView.st.gnd; return Math.hypot(r.x - G.x, r.z - G.z); }, tg.k); }
  const S2 = await waitLoaded(180000);
  const near2 = await E((k) => { const G = CharView.st.gnd, rs = BasementPets.list().map((e) => ({ e, r: BasementPets.rec(e.key) })).filter((q) => Math.hypot(q.r.x - G.x, q.r.z - G.z) < BASEMENT_PETS.LAZY.LOAD_M); return { n: rs.length, built: rs.filter((q) => BasementPets.state(q.e.key).built).length, target: BasementPets.state(k).built }; }, tg.k);
  ok(W1 && d2 <= 6 + 13 && near2.n >= 1 && near2.n === near2.built && near2.target && S2.built >= 14, 'lazy follows her: she followed ' + tg.k + ' (first seen at ' + tg.x.toFixed(0) + ', ' + tg.z.toFixed(0) + ') across the meadow and the ' + near2.n + ' beasts within LOAD_M of her there are built ' + JSON.stringify({ d2: +d2.toFixed(1), near2, built: S2.built }));
  // cull: out-of-view hidden, clips throttled
  const C1 = await E(() => { CharView.sim(1 / 30, 30); const s = BasementPets.stats(); const ks = BasementPets.list().map((e) => BasementPets.state(e.key)).filter((q) => q.built); const hid = ks.filter((q) => !q.shown).length; const f0 = []; for (let i = 0; i < 8; i++) { CharView.sim(1 / 30, 1); f0.push(BasementPets.stats().stepped); } return { built: s.built, shown: s.shown, hidden: s.hidden, hid, stepped: f0, avgStep: f0.reduce((a, c) => a + c, 0) / f0.length }; });
  ok(C1.built > 0 && C1.shown + C1.hidden === C1.built && C1.hid === C1.hidden && C1.avgStep < C1.built, 'cull: ' + C1.shown + ' in view, ' + C1.hidden + ' hidden of ' + C1.built + ' built; clips step ' + C1.avgStep.toFixed(1) + ' per frame ' + JSON.stringify(C1.stepped));
  // ceiling is a safety stop
  const CE = await E(() => { const c0 = BASEMENT_PETS.BEASTS.ceiling; BASEMENT_PETS.BEASTS.ceiling = 20; CharView.sim(1 / 30, 3); const n = BasementPets.list().filter((e) => e.kind === 'beast').length, mp = BasementMap.beasts().length; BASEMENT_PETS.BEASTS.ceiling = c0; CharView.sim(1 / 30, 3); return { n, mp, back: BasementPets.list().filter((e) => e.kind === 'beast').length, owned: Beasts.owned().length }; });
  ok(CE.n === 20 && CE.back === CE.owned, 'ceiling stops the meadow at the table value, and lifts back ' + JSON.stringify(CE));

  // ---- the map: pins live, zoom buttons, pinch, pan, tap to walk
  await E(() => { CharView.bsWalkTo(0, -14); }); for (let i = 0; i < 80; i++) { await sim(60); if (!(await E(() => CharView.st.pg))) break; }
  const atMap = await E(() => ({ x: CharView.st.gnd.x, z: CharView.st.gnd.z, pg: !!CharView.st.pg }));
  ok(Math.hypot(atMap.x, atMap.z + 14) < 3 && !atMap.pg, 'she is at the ladder foot before the map tests ' + JSON.stringify(atMap));
  await E(() => { BasementMap.open(); });
  const M0 = await E(() => { const cv = document.querySelector('#bsMap canvas'), r = cv.getBoundingClientRect(); const pins = BasementMap.beasts(); return { open: BasementMap.openOn, pins: pins.length, list: BasementPets.list().length, zoom: BasementMap.view().zoom, w: r.width, buttons: [...document.querySelectorAll('#bsMap .bsZoom button')].map((x) => x.dataset.act).join() }; });
  ok(M0.open && M0.pins === M0.list && M0.zoom === 1 && M0.buttons === 'out,fit,me,in', 'Basement map: a pin for all ' + M0.pins + ' residents, whole meadow at zoom 1, buttons ' + JSON.stringify(M0));
  const P0 = await E(() => BasementMap.beasts().map((q) => [q.x, q.z])); await sim(150); await p.waitForTimeout(450);
  const P1 = await E(() => BasementMap.beasts().map((q) => [q.x, q.z])); const mv = P0.filter((q, i) => Math.hypot(q[0] - P1[i][0], q[1] - P1[i][1]) > 0.5).length;
  ok(mv >= 10, 'map pins follow the roaming beasts live (' + mv + ' moved in 5 s)');
  await p.click('#bsMap [data-act=in]'); const Zi = await E(() => BasementMap.view().zoom); await p.click('#bsMap [data-act=in]'); const Zi2 = await E(() => BasementMap.view().zoom); await p.click('#bsMap [data-act=out]'); const Zo = await E(() => BasementMap.view().zoom);
  ok(Math.abs(Zi - 1.6) < 0.01 && Math.abs(Zi2 - 2.56) < 0.01 && Math.abs(Zo - 1.6) < 0.01, 'zoom +/- buttons: ' + [Zi, Zi2, Zo].map((q) => q.toFixed(2)).join(' -> '));
  await p.click('#bsMap [data-act=fit]'); const Zf = await E(() => BasementMap.view().zoom); ok(Zf === 1, 'fit button returns to the whole meadow');
  // synthetic pointers on the canvas: pinch, pan, tap
  const PT = (type, id, x, y) => E(({ type, id, x, y }) => { const cv = document.querySelector('#bsMap canvas'), r = cv.getBoundingClientRect(); cv.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 1, clientX: r.left + x, clientY: r.top + y, bubbles: true, cancelable: true })); }, { type, id, x, y });
  const c = M0.w / 2;
  await PT('pointerdown', 1, c - 30, c); await PT('pointerdown', 2, c + 30, c); await PT('pointermove', 1, c - 60, c); await PT('pointermove', 2, c + 60, c); await PT('pointerup', 1, c - 60, c); await PT('pointerup', 2, c + 60, c);
  const Zp = await E(() => BasementMap.view().zoom); ok(Zp > 1.8 && Zp < 2.2, 'pinch out doubles the zoom (' + Zp.toFixed(2) + ')');
  const still = await E(() => ({ open: BasementMap.openOn, pg: !!CharView.st.pg })); ok(still.open && !still.pg, 'a pinch is not a tap: the map stays open, no walk ' + JSON.stringify(still));
  await E(() => BasementMap.setView({ zoom: 5, x: 0, z: 0 })); const v0 = await E(() => BasementMap.view());
  await PT('pointerdown', 1, c, c); await PT('pointermove', 1, c + 20, c + 5); await PT('pointermove', 1, c + 60, c + 20); await PT('pointerup', 1, c + 60, c + 20);
  const v1 = await E(() => BasementMap.view()); ok(v1.x < v0.x - 3 && v1.z < v0.z - 1 && Math.abs((v0.x - v1.x) - 60 / v0.s) < 1, 'drag pans when zoomed in (view moved ' + (v1.x - v0.x).toFixed(1) + ', ' + (v1.z - v0.z).toFixed(1) + ' m)');
  const still2 = await E(() => ({ open: BasementMap.openOn, pg: !!CharView.st.pg })); ok(still2.open && !still2.pg, 'a drag is not a tap ' + JSON.stringify(still2));
  const zs = await E(() => BasementMap.setView({ zoom: 16, x: 999, z: 999 })); ok(Math.hypot(zs.x, zs.z) <= 170 * (1 - 1 / 16) + 0.01, 'the view cannot be panned off the meadow');
  // tap a point: she walks there and the map closes
  await E(() => BasementMap.setView({ zoom: 1, x: 0, z: 0 })); const tgt = { x: -45, z: 30 };
  const tp = await E((t) => { const v = BasementMap.view(), cv = document.querySelector('#bsMap canvas'), W = cv.getBoundingClientRect().width, [sx, sy] = BasementMap.W2S(t.x, t.z); return { sx, sy }; }, tgt);
  await PT('pointerdown', 1, tp.sx, tp.sy); await PT('pointerup', 1, tp.sx, tp.sy);
  const T1 = await E(() => ({ open: BasementMap.openOn, pg: !!CharView.st.pg, goal: CharView.st.gnd.goal && { x: CharView.st.gnd.goal.x, z: CharView.st.gnd.goal.z } }));
  ok(!T1.open && T1.pg && T1.goal && Math.hypot(T1.goal.x - tgt.x, T1.goal.z - tgt.z) < 1.5, 'tapping the map walks her to that point and closes it ' + JSON.stringify(T1));
  for (let i = 0; i < 40; i++) { await sim(60); if (!(await E(() => CharView.st.pg))) break; }
  const T2 = await E(() => ({ x: CharView.st.gnd.x, z: CharView.st.gnd.z })); ok(Math.hypot(T2.x - tgt.x, T2.z - tgt.z) < 3, 'she arrived at the tapped point ' + JSON.stringify(T2));
  // tapping outside the meadow does nothing
  await E(() => BasementMap.open()); const out = await E(() => { const r = BasementMap.tapAt(400, 0); return { r, open: BasementMap.openOn }; }); ok(out.r === null && out.open, 'a tap outside the wall is ignored'); await E(() => BasementMap.close());

  // ---- perf: Basement with the 40-beast roster vs the Playground (calls / tris / ms per frame; headless swiftshader ms are relative)
  await E(() => { CharView.bsWalkTo(0, -8); }); for (let i = 0; i < 20; i++) { await sim(60); if (!(await E(() => CharView.st.pg))) break; } await waitLoaded(120000);
  const perf = (label) => E((label) => { const r = CharView.renderer; r.info.autoReset = false; const out = { label }; const ts = []; let calls = 0, tris = 0; for (let i = 0; i < 24; i++) { r.info.reset(); const t0 = performance.now(); CharView.advance(0.016); r.getContext().finish(); ts.push(performance.now() - t0); calls = r.info.render.calls; tris = r.info.render.triangles; } r.info.autoReset = true; ts.sort((a, b) => a - b); return Object.assign(out, { calls, tris, ms: +(ts.slice(2, -2).reduce((a, c) => a + c, 0) / (ts.length - 4)).toFixed(1), msMed: +ts[12].toFixed(1), geo: r.info.memory.geometries, tex: r.info.memory.textures }); }, label);
  const PB = await perf('basement'); const bst = await E(() => BasementPets.stats());
  await E(() => { const o = CharView.st.orb; Object.assign(o, { d: 13, el: 0.4 }); }); await sim(10); const PB2 = await perf('basement, camera pulled back');
  const bmode = await E(() => ({ n: BasementPets.stats().n, built: BasementPets.stats().built, shown: BasementPets.stats().shown }));
  console.log('PERF Basement (' + bst.n + ' residents, ' + bst.built + ' built, ' + bst.shown + ' in view):', JSON.stringify(PB), '| pulled back:', JSON.stringify(PB2), JSON.stringify(bmode));
  await E(() => setTab('atk')); await p.waitForFunction(() => !!(CharView.solo && CharView.rig), null, { timeout: 120000 }).catch(() => {}); await E(() => { if (!CharView.pga.on) CharView.pgaTab(); });
  await p.waitForFunction(() => CharView.pga.on && CharView.pga.mobs.filter((m) => m.ready).length >= 12, null, { timeout: 180000 }).catch(() => {}); await p.waitForTimeout(3000);
  const PGd = await E(() => ({ ready: CharView.pga.mobs.filter((m) => m.ready).length, all: CharView.pga.mobs.length })); const PA = await perf('playground default lazy ' + PGd.ready + '/' + PGd.all);
  await E(() => CharView.pgaLoadAll()); await p.waitForFunction(() => CharView.pga.mobs.every((m) => m.ready), null, { timeout: 240000 }).catch(() => {}); await p.waitForTimeout(1500); const PGa = await E(() => CharView.pga.mobs.filter((m) => m.ready).length); const PA2 = await perf('playground all loaded ' + PGa);
  console.log('PERF Playground:', JSON.stringify(PA), '|', JSON.stringify(PA2));
  ok(PB.calls > 0 && PA.calls > 0 && PB.calls <= PA2.calls * 1.5 + 60 && PB.tris <= PA2.tris * 2 + 100000, 'perf: the 40-beast Basement is in the Playground\'s range (calls ' + PB.calls + ' vs ' + PA.calls + ' / ' + PA2.calls + ', tris ' + PB.tris + ' vs ' + PA.tris + ' / ' + PA2.tris + ')');
  ok(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 4)));
  console.log(fails ? fails + ' FAILED' : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL crashed: ' + (e && e.stack || e)); process.exit(1); });
