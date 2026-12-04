// The Basement (Dominic via Art, 3 Dec 2026, basement_v3 concepts): a cream-gold glowing hole with a brass ladder in the Skill Tree room (well away from the tree,
// a flat teal rune ring on the floor, no stonework, no white ring around the hole glow) -> walk to the ladder's foot, then a cream-gold flash (no climb) ->
// a meadow 10x the original width, bounded by a painted horizon wall, no instanced grass blades ->
// a ladder up to a glowing sky opening (soft light shaft, no floating rune halo, no white ring on the grass) -> walk to its foot, flash back to the Ledge hole.
// Saved area survives a reload. Her model is untouched.
// Walks / climbs run on CharView.sim steps and are judged by the 'hd:basement' events (leave / switch / arrive), the reload by HD_READY + the arrive event; no fixed delays.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'load' });
  await p.waitForFunction(() => !!window.HD_READY, null, { timeout: 240000 });
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} delete S.basement; save(); });
  const r = await p.evaluate(() => { const V = CharView, st = V.st, HM = V.HM, o = {}, sim = (n) => V.sim(1 / 30, n), ev = [];
    window.addEventListener('hd:basement', (e) => ev.push(e.detail)); const evN = (ph, area) => ev.filter((d) => d.phase === ph && (!area || d.area === area)).length;
    // run the sim until an hd:basement event shows up (or a frame cap - a failure, not a wait)
    const untilEv = (ph, area, cap) => { const n0 = evN(ph, area); let f = 0; while (evN(ph, area) === n0 && f < (cap || 900)) { sim(1); f++; } return f; };
    try { closeModalQuiet(); } catch (e) {} document.querySelector('nav#tabs [data-tab=home]').click(); st.paused = true; sim(30); if (HM.mode !== 'in') V.setHomeMode('in'); sim(10);
    const G = () => st.gnd, E = HM.bsE, SK = HM.sk, C = BASEMENT_CFG, rig = V.worldRig;
    const sig = () => { let n = 0, v = 0; const names = []; rig.root.traverse((m) => { if (m.isMesh || m.isSkinnedMesh) { n++; v += m.geometry && m.geometry.attributes.position ? m.geometry.attributes.position.count : 0; names.push(m.name); } }); return n + ':' + v + ':' + names.join(',').length; };
    const sig0 = sig();
    // ---- the entrance
    { const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), fl = SK.g.children.find((m) => m.name === 'skillRoomFloorHoled'); SK.g.updateMatrixWorld(true);
      const floorAt = (x, z) => { ray.set(new THREE.Vector3(x, 0.5, z), down); ray.far = 0.6; return fl ? ray.intersectObject(fl, false).length : -1; };
      const tree = { x: SK.T.position.x, z: SK.T.position.z }, to = HM.obs.find((q) => Math.hypot(q.x - tree.x, q.z - tree.z) < 0.01), treeR = to ? to.r : 9, fb = fl ? new THREE.Box3().setFromObject(fl) : null, d = Math.hypot(E.cx - tree.x, E.cz - tree.z), names = []; E.g.traverse((m) => names.push(m.name));
      const lt = E.g.getObjectByName('basementLadderTop'), bb = new THREE.Box3().setFromObject(lt), sh = E.g.getObjectByName('basementShaft');
      o.ent = { inRoom: E.g.parent === SK.g, holed: !!fl, holeOpen: floorAt(E.cx, E.cz) === 0 && floorAt(E.cx + C.HOLE.r * 0.7, E.cz) === 0, floorAround: floorAt(E.cx + C.HOLE.r + 0.3, E.cz) > 0 && floorAt(E.cx, E.cz - C.HOLE.r - 0.3) > 0,
        treeD: +d.toFixed(2), gap: +(d - treeR - C.HOLE.ringOut).toFixed(2), inside: !!fb && E.cx + C.HOLE.ringOut < fb.max.x && E.cx - C.HOLE.ringOut > fb.min.x && E.cz + C.HOLE.ringOut < fb.max.z && E.cz - C.HOLE.ringOut > fb.min.z,
        ladTop: +bb.max.y.toFixed(2), ladW: +(bb.max.x - bb.min.x).toFixed(2), depth: sh ? +sh.geometry.parameters.height.toFixed(2) : 0, runes: names.includes('basementRunes'), rim: names.includes('basementRim'), stone: names.some((n) => /stone|dais|plinth/i.test(n)),
        runeFlat: Math.abs(E.runes.rotation.x + Math.PI / 2) < 1e-6 && E.runes.position.y < 0.02, noAureole: !names.includes('basementAureole'), glowSprite: !!(E.col && E.col.isSprite), airRing: (() => { let n = 0; E.g.traverse((m) => { if (!m.isMesh || !m.visible || !m.geometry) return; const ty = m.geometry.type, y = m.position.y; if (y > 0.05 && (ty === 'RingGeometry' || ty === 'TorusGeometry' || (ty === 'CylinderGeometry' && m.geometry.parameters && m.geometry.parameters.openEnded))) n++; }); return n; })(), sameHalo: !!HM.bsM === false, obs: HM.obs.some((q) => q.bsHole) };
      // she can't just walk into the hole: a walk aimed at its centre stops at its rim
      G().x = E.cx + 1.15; G().z = E.cz + 0.85; G().path = null; G().goal = null; sim(2); V.navTo(G(), E.cx, E.cz, null); let f = 0; while ((G().goal || G().path) && f < 400) { sim(1); f++; } o.ent.rimStop = +Math.hypot(G().x - E.cx, G().z - E.cz).toFixed(2); o.ent.noMeadowYet = !HM.bsM; }
    // ---- down: tap the ladder from a way off -> she walks to its foot, then the cream-gold flash (no climb or sink)
    { G().x = E.spot.x - 1.85; G().z = E.spot.z - 0.12; G().path = null; G().goal = null; sim(3); const startD = +Math.hypot(G().x - E.spot.x, G().z - E.spot.z).toFixed(2); const lad = E.g.getObjectByName('basementLadderTop'); const tapped = !!lad.userData.tap; lad.userData.tap(); let minY = 9, maxY = -9, fadeMax = 0, f = 0, walked = !!(G().goal || G().path), leaveNear = null;
      const n0 = evN('arrive', 'basement'); while (evN('arrive', 'basement') === n0 && f < 1500) { sim(1); f++; minY = Math.min(minY, G().y || 0); maxY = Math.max(maxY, G().y || 0); fadeMax = Math.max(fadeMax, HM.fade || 0); if (G().goal || G().path) walked = true; if (leaveNear == null && evN('leave', 'ledge')) leaveNear = +Math.hypot(G().x - E.spot.x, G().z - E.spot.z).toFixed(2); }
      const M = HM.bsM, d = M && Math.hypot(G().x - M.spot.x, G().z - M.spot.z), seq = ev.map((e) => e.phase + ':' + e.area).join(' ');
      o.down = { tapped, startD, walked, leaveNear, arrive: C.SPOT.arrive, frames: f, seq, minY: +minY.toFixed(2), maxY: +maxY.toFixed(2), fadeMax: +fadeMax.toFixed(2), area: Basement.area(), vArea: V.bsArea, saved: S.basement && S.basement.area, meadowVis: M && M.g.visible, ledgeHidden: !SK.g.visible && !HM.room.visible && !(HM.lr && HM.lr.g.visible), atLadder: d != null && +d.toFixed(2), y: G().y || 0, hyGone: !G().hy, anim: !!HM.anim, fade: HM.fade || 0 }; }
    // ---- the meadow: 10x width; the painted horizon wall is a ring she can't walk through; the camera stays inside it; no floating halo, no ground ring at the ladder
    { const M = HM.bsM; if (!M) { o.wall = { missing: true }; } else { const R = M.walkR, wall = M.g.getObjectByName('basementPaintedWall'); G().x = 0; G().z = 0; G().path = null; G().goal = null; sim(2); V.navTo(G(), 0, 400, null); let f = 0; while ((G().goal || G().path) && f < 4000) { sim(1); f++; }
      const rOut = Math.hypot(G().x, G().z); // then push straight on at the wall for a second
      G().goal = { x: G().x * 2, z: G().z * 2 }; for (let i = 0; i < 30; i++) sim(1); const rPush = Math.hypot(G().x, G().z); G().goal = null; G().path = null;
      const ray = new THREE.Raycaster(new THREE.Vector3(0, 1.5, 0), new THREE.Vector3(1, 0, 0)); M.g.updateMatrixWorld(true); const hw = ray.intersectObject(wall, false)[0];
      const o0 = Object.assign({}, st.orb); st.orb.az = Math.atan2(G().x, G().z); st.orb.d = 200; st.orb.azV = 0; sim(6); const camR = Math.hypot(V.renderer ? 0 : 0, 0); const cp = st.camLook ? Math.hypot(st.camLook.x, st.camLook.z) : 0; Object.assign(st.orb, o0);
      const camAt = (() => { let c = null; const keep = st.homeCam; st.homeCam = (cm) => { c = Math.hypot(cm.position.x, cm.position.z); }; sim(1); st.homeCam = keep; return c; })();
      const halo = M.g.getObjectByName('basementSkyHalo');
      let groundRing = false, lowDisk = 0; M.ex.traverse((m) => { if (!m.isMesh || !m.visible || !m.geometry) return; const t = m.geometry.type, y = m.getWorldPosition(new THREE.Vector3()).y; if ((t === 'RingGeometry' || (t === 'CircleGeometry' && m.name !== 'basementSkyOpening')) && y < 0.4) { groundRing = true; lowDisk++; } });
      const iaUp = (typeof IA !== 'undefined' && IA.list) ? IA.list.find((q) => q.key === 'bsUp') : null;
      const grass = M.g.getObjectByName('basementGrass'), posts = M.g.getObjectByName('basementPosts');
      let draws = 0, inst = 0; M.g.traverse((m) => { if (!m.visible) return; if (m.isInstancedMesh) { draws++; inst += m.count; } else if (m.isMesh || m.isSprite || m.isPoints) draws++; });
      o.wall = { R: M.R, R0: C.MEADOW.R0, scale: C.SCALE, walkR: R, beastR: M.beastR || C.MEADOW.beastR, rOut: +rOut.toFixed(2), rPush: +rPush.toFixed(2), wallHit: hw ? +hw.distance.toFixed(2) : null, wallH: C.MEADOW.wallH, camR: camAt != null ? +camAt.toFixed(2) : null, look: +cp.toFixed(2),
        noHalo: !halo, groundRing, lowDisk, iaRing: !!(iaUp && iaUp.ringM && iaUp.ringM.visible), sameLight: M.disc.material.color.getHex() === E.g.getObjectByName('basementPortalLight').material.color.getHex(),
        grassN: grass ? grass.count : 0, grassIM: !!(grass && grass.isInstancedMesh), postsIM: !!(posts && posts.isInstancedMesh), postsN: posts ? posts.count : 0, draws, inst, opening: C.EXIT.top, exitZ: C.EXIT.z, meadowHidden: false }; } }
    // ---- up: tap the sky ladder from a way off -> she walks to its foot (z = -26), then the flash, back next to the hole in the Ledge (no climb)
    { const M = HM.bsM; G().x = 3; G().z = 2; G().path = null; G().goal = null; sim(3); const startD = +Math.hypot(G().x - M.spot.x, G().z - M.spot.z).toFixed(2); const hit = M.ex.getObjectByName('basementExitHit'); hit.userData.tap(); let maxY = -9, minY = 9, fadeMax = 0, f = 0, walked = !!(G().goal || G().path), leaveNear = null; const n0 = evN('arrive', 'ledge');
      while (evN('arrive', 'ledge') === n0 && f < 2500) { sim(1); f++; minY = Math.min(minY, G().y || 0); maxY = Math.max(maxY, G().y || 0); fadeMax = Math.max(fadeMax, HM.fade || 0); if (G().goal || G().path) walked = true; if (leaveNear == null && evN('leave', 'basement')) leaveNear = +Math.hypot(G().x - M.spot.x, G().z - M.spot.z).toFixed(2); }
      const d = Math.hypot(G().x - E.spot.x, G().z - E.spot.z), dh = Math.hypot(G().x - E.cx, G().z - E.cz);
      o.up = { startD, walked, leaveNear, arrive: C.SPOT.arrive, frames: f, minY: +minY.toFixed(2), maxY: +maxY.toFixed(2), fadeMax: +fadeMax.toFixed(2), area: Basement.area(), saved: S.basement === undefined, ledgeVis: SK.g.visible && HM.room.visible, meadowHidden: !M.g.visible, nearHole: +d.toFixed(2), holeD: +dh.toFixed(2), atFoot: +dh.toFixed(2) > C.HOLE.r, y: G().y || 0, inb: G().inb ? G().inb(G().x, G().z) : null }; }
    // ---- already at the Ledge ladder's foot: the flash starts right away
    { ev.length = 0; G().x = E.spot.x; G().z = E.spot.z; G().path = null; G().goal = null; sim(2); const lad = E.g.getObjectByName('basementLadderTop'); lad.userData.tap(); let f = 0, fadeMax = 0; const n0 = evN('arrive', 'basement'); while (evN('arrive', 'basement') === n0 && f < 400) { sim(1); f++; fadeMax = Math.max(fadeMax, HM.fade || 0); }
      o.near = { frames: f, fadeMax: +fadeMax.toFixed(2), area: Basement.area(), seq: ev.map((e) => e.phase + ':' + e.area).join(' ') }; Basement.exit({ instant: true }); }
    // ---- cancel: tap the ladder, then walk somewhere else before she arrives — she stays on the Ledge
    { ev.length = 0; G().x = E.spot.x - 1.85; G().z = E.spot.z - 0.12; G().path = null; G().goal = null; sim(2); const lad = E.g.getObjectByName('basementLadderTop'); lad.userData.tap(); let f = 0; while (!(G().goal || G().path) && f < 30) { sim(1); f++; }
      const pending = !!(G().goal || G().path) && evN('leave', 'ledge') === 0; V.navTo(G(), E.spot.x - 1.6, E.spot.z - 2.4, null); let g = 0; while ((G().goal || G().path) && g < 400) { sim(1); g++; }
      o.cancel = { pending, area: Basement.area(), left: evN('leave', 'ledge'), arrived: evN('arrive', 'basement'), stillLedge: !HM.bsM || !HM.bsM.g.visible || HM.area !== 'basement' }; }
    // ---- the API: instant jumps both ways, the busy flag, a refused double call
    { const a = Basement.enter({ instant: true }), area1 = Basement.area(), twice = Basement.enter({ instant: true }), b2 = Basement.exit({ instant: true }), area2 = Basement.area(); o.api = { a, area1, twice, b2, area2, busy: Basement.busy() }; }
    o.sig = [sig0, sig()]; o.ev = ev.length; return o; }).catch((e) => ({ err: e.message + ' ' + e.stack }));
  console.log(JSON.stringify(r).slice(0, 3000));
  ok(!r.err, 'ran ' + (r.err || ''));
  if (!r.err) {
    { const q = r.ent; ok(q.inRoom && q.holed && q.holeOpen && q.floorAround && q.inside && q.obs, `the entrance: a real round hole cut in the Skill Tree room's floor (open at the hole, floor around it), inside the room, solid to her ${JSON.stringify(q)}`);
      ok(q.treeD >= 4.5 && q.gap >= 1.5, `well away from the tree: ${q.treeD} m from its centre, ${q.gap} m between the tree's ring and the rune ring`);
      ok(q.ladTop >= 1.0 && q.ladW >= 0.5 && q.depth >= 2 && q.runes && q.runeFlat && q.rim && !q.stone, `a big brass ladder (${q.ladTop} m out of the floor, ${q.ladW} m wide) into a ${q.depth} m shaft; a flat rune ring on the floor; a quiet hole lip; no stonework`);
      ok(q.noAureole && q.glowSprite && !q.airRing, `no white ring around the hole glow from the Ledge (no aureole / air ring / open light column; the glow is a soft sprite) ${JSON.stringify({ noAureole: q.noAureole, glowSprite: q.glowSprite, airRing: q.airRing })}`);
      ok(q.rimStop >= 0.55 && q.noMeadowYet, `walking at the hole stops at its rim (${q.rimStop} m from the centre); the meadow isn't built until she goes down`); }
    { const q = r.down; ok(q.tapped && q.walked && q.startD > q.arrive && q.leaveNear != null && q.leaveNear <= q.arrive + 0.1 && /leave:ledge switch:basement arrive:basement/.test(q.seq), `tapping the ladder: she walks to its foot first (${q.startD} m out, ${q.leaveNear} m when the flash starts, arrive ${q.arrive} m) then flashes (events ${q.seq})`);
      ok(q.fadeMax >= 0.999 && q.minY >= -0.2 && q.maxY <= 0.2, `the cream-gold flash covers the switch (${q.fadeMax}); she does not climb or sink (y ${q.minY}..${q.maxY})`);
      ok(q.area === 'basement' && q.vArea === 'basement' && q.saved === 'basement' && q.meadowVis && q.ledgeHidden, `she arrives in the meadow (saved), the Ledge rooms hidden ${JSON.stringify(q)}`);
      ok(q.atLadder < 0.3 && q.y === 0 && q.hyGone && !q.anim && q.fade === 0, `standing at the foot of the sky ladder (${q.atLadder} m), not on top of it, transition over`); }
    { const q = r.wall; ok(q.scale === 10 && q.R0 === 17 && q.R === 170 && Math.abs(q.walkR - (q.R - 0.95)) < 0.01, `the meadow is 10x the original width: R ${q.R0} m -> ${q.R} m (walkable ${q.walkR} m, SCALE ${q.scale})`);
      ok(q.rOut <= q.walkR + 0.01 && q.rOut > q.walkR - 0.6 && q.rPush <= q.walkR + 0.01, `the painted wall blocks her: a walk way out ends at ${q.rOut} m, pushing on stays at ${q.rPush} m (walkable radius ${q.walkR}, wall ${q.R})`);
      ok(q.wallHit && Math.abs(q.wallHit - q.R) < 0.15, `a ring wall at ${q.wallHit} m all round (painted horizon, ${q.wallH} m tall)`);
      ok(q.camR != null && q.camR < q.R - 0.3, `the camera stays inside the ring even zoomed out at the wall (${q.camR} m < ${q.R})`);
      ok(q.noHalo && !q.groundRing && !q.iaRing && q.sameLight, `no floating sky halo, no white ring or disc on the grass at the ladder, no IA ring; the opening keeps the same light colour ${JSON.stringify({ noHalo: q.noHalo, groundRing: q.groundRing, iaRing: q.iaRing, exitZ: q.exitZ })}`);
      ok(!q.grassIM && q.grassN === 0 && q.postsIM && q.postsN === 200 && q.draws < 400, `no instanced grass blades; instanced posts ${q.postsN}, ${q.draws} draws / ${q.inst} instances`); }
    { const q = r.up; ok(q.walked && q.startD > q.arrive && q.leaveNear != null && q.leaveNear <= q.arrive + 0.1, `tapping the sky ladder: she walks to its foot first (${q.startD} m out, ${q.leaveNear} m when the flash starts)`);
      ok(q.area === 'ledge' && q.saved && q.ledgeVis && q.meadowHidden, `then she flashes back to the Ledge (save cleared, rooms back, meadow hidden) ${JSON.stringify(q)}`);
      ok(q.fadeMax >= 0.999 && q.minY >= -0.2 && q.maxY <= 0.2 && q.nearHole < 0.3 && q.holeD > 0.9 && q.atFoot && q.y === 0 && q.inb, `no climb or sink (y ${q.minY}..${q.maxY}, flash ${q.fadeMax}); she is at the hole ladder's foot (${q.nearHole} m from the spot, ${q.holeD} m from the hole centre, not on the ladder)`); }
    { const q = r.near; ok(q.area === 'basement' && q.fadeMax >= 0.999 && q.frames <= 80 && /leave:ledge switch:basement arrive:basement/.test(q.seq), `already at the Ledge ladder's foot: the flash starts right away (${q.frames} frames) ${JSON.stringify(q)}`); }
    { const q = r.cancel; ok(q.pending && q.area === 'ledge' && !q.left && !q.arrived && q.stillLedge, `tapping elsewhere on the way cancels the transition; she stays on the Ledge ${JSON.stringify(q)}`); }
    { const q = r.api; ok(q.a && q.area1 === 'basement' && !q.twice && q.b2 && q.area2 === 'ledge' && !q.busy, `API: Basement.enter / exit ({ instant }) switch the area; a second enter while down is refused ${JSON.stringify(q)}`); }
    ok(r.sig[0] === r.sig[1], `her model is unchanged by the trip (${r.sig[0]})`);
  }
  // ---- save / reload: down there, reload, open the Ledge -> back in the meadow (the arrive event)
  if (!r.err) {
    await p.evaluate(() => { Basement.enter({ instant: true }); save(); });
    await p.reload({ waitUntil: 'load' }); await p.waitForFunction(() => !!window.HD_READY, null, { timeout: 240000 });
    const saved = await p.evaluate(() => S.basement && S.basement.area);
    await p.evaluate(() => { window.__bsEv = []; window.addEventListener('hd:basement', (e) => window.__bsEv.push(e.detail)); try { closeModalQuiet(); } catch (e) {} document.querySelector('nav#tabs [data-tab=home]').click(); });
    await p.waitForFunction(() => window.__bsEv.some((d) => d.phase === 'arrive' && d.area === 'basement'), null, { timeout: 120000 }).catch(() => {});
    const q = await p.evaluate(() => { const V = CharView, HM = V.HM; V.st.paused = true; V.sim(1 / 30, 5); const G = V.st.gnd; return { ev: window.__bsEv.map((d) => d.phase + ':' + d.area + (d.instant ? '!' : '')).join(' '), area: Basement.area(), v: V.bsArea, vis: HM.bsM && HM.bsM.g.visible, sk: HM.sk.g.visible, inRing: G && Math.hypot(G.x, G.z) <= HM.bsM.walkR, near: G && +Math.hypot(G.x - HM.bsM.spot.x, G.z - HM.bsM.spot.z).toFixed(2) }; });
    ok(saved === 'basement' && q.area === 'basement' && q.v === 'basement' && q.vis && !q.sk && q.inRing && q.near < 1, `save / reload: she was down there, the reloaded Ledge opens in the meadow by the sky ladder (saved ${saved}) ${JSON.stringify(q)}`);
    // leave her in the Ledge for the next suite
    await p.evaluate(() => { Basement.exit({ instant: true }); save(); });
  }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();
