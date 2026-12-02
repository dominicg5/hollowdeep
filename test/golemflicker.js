// (t820u, Dominic: 'some of these golems are still glitching in and out of existence') - the golems on the map must not blink in and out while she moves among them.
// She walks out and back through the densest golem ground on the map (where the doubled fields overlap most), one game frame at a time, and every frame each golem's
// draw state is read straight off the scene: drawn full (its clone in the scene, visible) or drawn far (an instance of its ore's stand-in InstancedMesh, index < count,
// mesh visible; both have frustumCulled = false, so this is exactly what the renderer draws), or not drawn.
//   missing  = frames a live golem within FAR_M of her (its stand-in loaded) is not drawn at all
//   popsIn   = frame-to-frame flips drawn <-> not drawn of a live golem that stays inside FAR_M (on screen counted separately)
//   chatter  = a golem near the FAR_M edge that goes out and back in (or in and back out) within 20 frames while she walks one way
//   dup      = a golem drawn full and far in the same frame
// (1 Dec) golems only: the wild creatures (WILD_SPAWNS, test/wildspawns.js) share WorldGolems.list with their own FAR_M
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(URL); await p.waitForTimeout(1000); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 150000 }).catch(() => {}); await p.waitForTimeout(800);
  // the densest spot: the golem spawn with the most golems of one kind within FAR_M (the doubled coal fields)
  const S = await p.evaluate(() => { const T = WORLD_GOLEMS, L = WorldGolems.list.filter((q) => !q.wild), WS = Explore.WS; let best = null;
    for (const g of L) { const c = {}; for (const q of L) if (Math.hypot(q.sx - g.sx, q.sy - g.sy) / WS < T.FAR_M) c[q.kind] = (c[q.kind] || 0) + 1; const mx = Math.max(...Object.values(c)); if (!best || mx > best.mx) best = { id: g.id, mx, kind: Object.keys(c).find((k) => c[k] === mx), x: g.sx, y: g.sy }; }
    // her walk: 220 m either side of it along x, on walkable ground
    const k0 = Explore.reach(best.x - 220 * WS, best.y); Explore.enter(k0[0], k0[1]); for (let i = 0; i < 5; i++) Explore.tick(1 / 30); const h = Explore.here();
    return { best, FAR_M: T.FAR_M, FAR_MAX: T.FAR_MAX, start: h.map((v) => Math.round(v)) }; });
  // stand-ins and full models of every kind within LOD_LOAD_M loaded before the walk
  await p.waitForFunction(() => { Explore.tick(1 / 30); const h = Explore.here(), W = WorldGolems.W, T = WORLD_GOLEMS; const ks = new Set(WorldGolems.list.filter((q) => !q.wild).filter((g) => Math.hypot(g.x - h[0], g.y - h[1]) / Explore.WS < T.FAR_M + 480).map((g) => g.kind));
    for (const k of ks) { const L = WorldGolems.lodFor(k); if (L.st === 1 || L.st === 0) return false; WorldGolems.tplFor(k); } return [...ks].every((k) => W.tpl[k] || W.err[k]); }, null, { timeout: 180000, polling: 250 }).catch(() => {});
  // the walk: out 440 m along +x and back, 0.4 m a game frame (1/30 s: golem AI, build / release, stand-ins, her, the follow camera all run in Explore.tick), read after
  // each frame. The test owns the frames (the page's own loop skips Explore.tick meanwhile, so no frame goes unread); her default follow view with the camera
  // turning a full circle every 300 frames, so 'on screen' covers every direction
  await p.evaluate(() => { const WS = Explore.WS, G0 = CharView.st.gnd, A = window.__gf = { f: 0, N: 2200, done: false, rows: {}, missing: 0, missingView: 0, popsIn: 0, popsView: 0, chatter: 0, dup: 0, maxCand: {}, maxDrawn: {}, ex: [], sw: 0, onScreen: 0 };
    const x0 = G0.x, t0 = Explore.tick, step = 0.4; A.t0 = t0; Explore.tick = (dt) => {}; /* (the page's loop: paused for the walk) */
    const drawnFar = () => { const s = new Set(); for (const k in WorldGolems.W.lod) { const Lk = WorldGolems.W.lod[k]; if (Lk.st !== 2) continue; const im = Lk.ims[0].im; if (!im.visible || im.parent !== M3.scene) continue; for (let i = 0; i < Math.min(im.count, Lk.list.length); i++) s.add(Lk.list[i]); } return s; };
    A.frame = () => { const G = CharView.st.gnd; const leg = A.f < A.N / 2 ? A.f : A.N - A.f; G.x = x0 + leg * step; G.goal = null; G.path = null; t0(1 / 30);
      const OV = M3.st.camOv, cam = M3.camera; if (OV) { cam.position.copy(OV.P); cam.lookAt(OV.L); cam.near = OV.near || 1.5; cam.far = OV.far || 32000; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
      const h = Explore.here(), T = WORLD_GOLEMS, far = drawnFar(), cw = innerWidth, ch = innerHeight;
      for (const g of WorldGolems.list.filter((q) => !q.wild)) { const d = Math.hypot(g.x - h[0], g.y - h[1]) / WS; if (d > T.FAR_M + 60) { delete A.rows[g.id]; continue; }
        const Lk = WorldGolems.W.lod[g.kind], ready = !!(Lk && Lk.st === 2), full = !!(g.inst && g.inst.root.parent === M3.scene && g.inst.root.visible), fr = far.has(g), dr = full || fr, alive = g.dead <= 0;
        if (full && fr) A.dup++;
        const pr = M3.project(g.x, g.y, g.C.height * WS * 1.18 * 0.5), view = pr[0] > -20 && pr[0] < cw + 20 && pr[1] > -20 && pr[1] < ch + 20; if (view && dr) { A.onScreen++; A.vmax = Math.max(A.vmax || 0, d); }
        if (alive && ready && d < T.FAR_M && !dr) { A.missing++; if (view) A.missingView++; }
        const R = A.rows[g.id] || (A.rows[g.id] = { h: [] }); if (R.dr !== undefined && R.dr !== dr && alive && R.alive && ready) { if (d < T.FAR_M - 2 && R.d < T.FAR_M - 2) { A.popsIn++; if (view) A.popsView++; if (A.ex.length < 6) A.ex.push({ id: g.id, f: A.f, d: +d.toFixed(1), to: dr, full, view }); }
          R.h.push(A.f); if (R.h.length >= 2 && R.h[R.h.length - 1] - R.h[R.h.length - 2] < 20 && Math.floor(R.h[R.h.length - 1] / (A.N / 2)) === Math.floor(R.h[R.h.length - 2] / (A.N / 2))) A.chatter++; }
        if (R.full !== undefined && R.full !== full && dr && R.dr) A.sw++; R.dr = dr; R.full = full; R.alive = alive; R.d = d; }
      const c = {}; for (const g of WorldGolems.list.filter((q) => !q.wild)) { const d = Math.hypot(g.x - h[0], g.y - h[1]) / WS; if (d < T.FAR_M && g.dead <= 0 && !g.inst) c[g.kind] = (c[g.kind] || 0) + 1; } for (const k in c) A.maxCand[k] = Math.max(A.maxCand[k] || 0, c[k]);
      for (const k in WorldGolems.W.lod) { const Lk = WorldGolems.W.lod[k]; if (Lk.st === 2) A.maxDrawn[k] = Math.max(A.maxDrawn[k] || 0, Lk.ims[0].im.count); }
      if (++A.f >= A.N) { A.done = true; A.end = h.map((v) => Math.round(v)); Explore.tick = t0; } }; });
  await p.evaluate(([process_env_D, process_env_T]) => { Explore.EX.d = +(process_env_D); Explore.EX.tilt = +(process_env_T); }, [process.env.GD || 7.6, process.env.GT || 0.2]); /* (her default follow view, as Dominic plays: golems out to 300 m are on screen; GD / GT try another zoom / tilt) */
  for (let i = 0; i < 2200 / 50 + 2; i++) { const d = await p.evaluate(() => { const A = window.__gf; for (let k = 0; k < 50 && !A.done; k++) { if (typeof Explore.orbit === 'function') Explore.orbit(-6.2832 / 300 / 0.008, 0); A.frame(); } return A.done; }); if (d) break; }
  const R = await p.evaluate(() => { const A = window.__gf; return { onScreen: A.onScreen, farthestOnScreenM: Math.round(A.vmax || 0), frames: A.f, done: A.done, missing: A.missing, missingView: A.missingView, popsIn: A.popsIn, popsView: A.popsView, chatter: A.chatter, dup: A.dup, swaps: A.sw, maxCand: A.maxCand, maxDrawn: A.maxDrawn, ex: A.ex, end: A.end, statsPops: WorldGolems.stats.pops, farTris: WorldGolems.stats.farTris, instMax: WorldGolems.stats.instMax }; });
  console.log('walk ' + JSON.stringify(S) + ' ' + JSON.stringify(R));
  ok(R.done && R.frames >= 1000, `t820u: she walked out and back through the densest golem ground (${S.best.mx} ${S.best.kind} within ${S.FAR_M} m of ${S.best.id}) for ${R.frames} frames`);
  ok(R.done && Object.keys(R.maxCand).length > 0 && Object.keys(R.maxCand).every((k) => (R.maxDrawn[k] || 0) >= R.maxCand[k]), 't820u: every live golem within FAR_M has a stand-in slot (FAR_MAX covers the most on the map: no nearest-N cut) ' + JSON.stringify({ FAR_MAX: S.FAR_MAX, cand: R.maxCand, drawn: R.maxDrawn }));
  ok(R.done && R.missing === 0 && R.missingView === 0 && R.onScreen > 1000, `t820u: no live golem within ${S.FAR_M} m is ever left undrawn (missing ${R.missing} golem-frames, ${R.missingView} of them on screen; ${R.onScreen} golem-frames drawn on screen, out to ${R.farthestOnScreenM} m)`);
  ok(R.done && R.popsIn === 0, `t820u: no golem inside the draw range blinks out / in from one frame to the next (${R.popsIn} flips, ${R.popsView} on screen) ` + JSON.stringify(R.ex));
  ok(R.done && R.chatter === 0, `t820u: at the draw-range edge a golem goes out (or in) once, no back-and-forth within 20 frames (${R.chatter})`);
  ok(R.done && R.dup === 0, `t820u: never drawn full and far in the same frame (dup ${R.dup}; ${R.swaps} clean full <-> far swaps)`);
  // (t877u) what the renderer does to the stand-ins: the 3D map's per-instance culler (map3d icuScan / icuCull) must never take them for a static prop set - it
  // wrote a stale copy of their instances back (fewer, old spots, none) on the frame it drew whenever the camera moved to a new cell: the walk above reads the
  // state before any render, so it never saw that. Here: the culler's scan runs, then the camera steps across cells and turns; after each render every
  // stand-in mesh still has the count and instance matrices farTick gave it
  const RC = await p.evaluate(() => { const W = WorldGolems.W, ims = []; for (const k in W.lod) if (W.lod[k].st === 2) for (const P of W.lod[k].ims) ims.push([k, P.im]);
    const snap = () => ims.map(([k, im]) => k + ':' + im.count + ':' + (im.visible ? 1 : 0) + ':' + Array.from(im.instanceMatrix.array.subarray(0, Math.max(1, im.count) * 16)).reduce((a, v) => a + v, 0).toFixed(1));
    const cam = () => (typeof CityMap !== 'undefined' && CityMap.cam) || {}; Explore.tick(1 / 30); const OV0 = M3.st.camOv; let bad = 0, renders = 0; const ex = [];
    for (let i = 0; i < 100; i++) { WorldGolems.tick(0); const s0 = snap(); if (OV0) M3.st.camOv = Object.assign({}, OV0, { P: OV0.P.clone().add(new THREE.Vector3((i % 10) * 45, 0, Math.floor(i / 10) * 45)) }); M3.render(i / 30, cam()); renders++; const s1 = snap(); if (s0.join() !== s1.join()) { bad++; if (ex.length < 3) ex.push({ i, s0: s0.slice(0, 3), s1: s1.slice(0, 3) }); } }
    M3.st.camOv = OV0; return { meshes: ims.length, noCull: ims.every(([, im]) => im.userData.noCull === true), renders, bad, ex }; });
  ok(RC.meshes > 0 && RC.noCull && RC.bad === 0, 't877u: rendering never rewrites a stand-in (the map\'s instance culler leaves them alone: ' + RC.bad + ' of ' + RC.renders + ' renders across camera cells changed one) ' + JSON.stringify(RC));
  ok(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 4)));
  await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0);
})();
