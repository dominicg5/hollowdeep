// The Lumen Circle room (30 Nov 2026, Dominic via Art, tether_room_sheet_v1): a room further in the back of the Skill Tree room, through the same arch +
// barrel-vault walkway, lined up with the house -> Skill Tree walkway; a floor circle with 1 centre + 8 outer slots, the se one locked (brass cap);
// the slot data model / API (LumenCircle) for the coming hover feature. Geometry, walking and API checks only, no renders. Waits on hd:ready, not delays.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'load' });
  await p.waitForFunction(() => !!window.HD_READY, null, { timeout: 240000 }).catch(() => {});
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok, null, { timeout: 200000 }).catch(() => {});
  const r = await p.evaluate(async () => { const V = CharView, st = V.st, HM = V.HM, o = {}, sim = (n) => V.sim(1 / 30, n);
    try { closeModalQuiet(); } catch (e) {} document.querySelector('nav#tabs [data-tab=home]').click(); st.paused = true; sim(30); if (HM.mode !== 'in') V.setHomeMode('in'); sim(20);
    const G = () => st.gnd, K = HM.lr, SK = HM.sk, L = K && K.L, saved = JSON.stringify(S.lumenCircle || null);
    o.room = { ok: !!K, vis: K && K.g.visible, walls: K && ['front', 'back', 'left', 'right', 'ceil'].every((k) => K.walls[k] && K.walls[k].isObject3D), corr: K && K.walls.corr.length };
    { const bb = new THREE.Box3(); K.g.updateMatrixWorld(true); const bx = (m) => bb.setFromObject(m).clone(), l = bx(K.walls.left), rt = bx(K.walls.right), bk = bx(K.walls.back), sb = bx(SK.walls.back);
      o.size = { w: +(rt.min.x - l.max.x).toFixed(2), d: +(K.walls.front.children[0].position.z - bk.max.z).toFixed(2), behind: +(sb.min.z - K.walls.front.children[0].position.z).toFixed(2) }; }
    // one straight line: a ray at waist height down the house walkway's centre line passes through all three arches (house back wall, Skill Tree back wall,
    // Lumen room entry wall) and both corridors; 1 m to the side it hits each wall; the tree stands on that line ("past the tree")
    { const ray = new THREE.Raycaster(), cut = [HM.walls.back, SK.walls.back, K.walls.front], corr = [...SK.walls.corr.slice(0, 2), ...K.walls.corr.slice(0, 2)];
      const hits = (x, list) => { ray.set(new THREE.Vector3(x, 1.0, HM.BZ + 0.6), new THREE.Vector3(0, 0, -1)); ray.far = HM.BZ + 0.6 - (L.Z1 - 0.5); return list.map((w) => ray.intersectObject(w, true).length); };
      o.line = { AX: L.AX, through: hits(L.AX, cut), side: hits(L.AX + 1.0, cut), corr: hits(L.AX, corr), treeOff: +Math.abs(SK.T.position.x - L.AX).toFixed(2), circleX: +(K.circle.position.x - L.AX).toFixed(3),
        corrX: [SK.walls.corr[0].position.x + SK.walls.corr[1].position.x, K.walls.corr[0].position.x + K.walls.corr[1].position.x].map((v) => +(v / 2 - L.AX).toFixed(3)),
        corrLen: [+SK.walls.corr[0].geometry.parameters.depth.toFixed(3), +K.walls.corr[0].geometry.parameters.depth.toFixed(3)], arch: [SK.walls.corr[2].geometry.parameters.radiusTop, K.walls.corr[2].geometry.parameters.radiusTop] }; }
    // the circle: 9 slots (1 centre, 8 outer), only se locked, se front right as she walks in (+x right, +z toward the entry); meshes and the one cap
    { const S9 = LumenCircle.slots(), caps = []; K.circle.traverse((m) => { if (m.name === 'lumenCap') caps.push(m); });
      o.slots = { n: S9.length, centre: S9.filter((s) => s.ring === 'centre').map((s) => s.id), outer: S9.filter((s) => s.ring === 'outer').length, locked: S9.filter((s) => s.locked).map((s) => s.id), se: LumenCircle.slot('se').local,
        meshes: K.circle.children.filter((c) => /^lumenSlot:/.test(c.name)).length, caps: caps.length, capOn: caps.filter((c) => c.visible).length, capAt: caps[0] && caps[0].parent.name,
        ringR: [...new Set(S9.filter((s) => s.ring === 'outer').map((s) => +Math.hypot(s.local.x, s.local.z).toFixed(2)))] }; }
    // the slot API (prep for the hover feature; no visible effect)
    { const ev = []; const on = (e) => ev.push(e.detail.id); window.addEventListener('hd:lumencircle', on); delete S.lumenCircle; const kids0 = K.g.children.length;
      const a1 = LumenCircle.setActive('n', true), a2 = LumenCircle.setActive('se', true), t1 = LumenCircle.setTask('n', 'drill'); LumenCircle.setTaskAnchor('drill', () => ({ x: 1, y: 2, z: 3 }));
      const H = LumenCircle.hoverAnchors(), w = K.slots.n.g.getWorldPosition(new THREE.Vector3()), h0 = H[0] || {};
      const u = LumenCircle.unlock('se'), capOff = !K.slots.se.cap.visible, a3 = LumenCircle.setActive('se', true), n2 = LumenCircle.hoverAnchors().length; LumenCircle.lock('se'); const capBack = K.slots.se.cap.visible, n3 = LumenCircle.hoverAnchors().length;
      LumenCircle.setActive('n', false); const n4 = LumenCircle.hoverAnchors().length; window.removeEventListener('hd:lumencircle', on); LumenCircle.setTaskAnchor('drill', null);
      o.api = { a1, a2, t1, nH: H.length, id: h0.id, task: h0.task, slotD: h0.slot ? +Math.hypot(h0.slot.x - w.x, h0.slot.z - w.z).toFixed(3) : null, slotY: h0.slot && +h0.slot.y.toFixed(3), hy: LUMEN_CIRCLE_CFG.HOVER_Y, world: h0.world, u, capOff, a3, n2, capBack, n3, n4, ev: ev.length, saved: !!S.lumenCircle, sameKids: K.g.children.length === kids0, badId: LumenCircle.slot('x') === null && LumenCircle.setActive('x', true) === false };
      if (saved === 'null') delete S.lumenCircle; else S.lumenCircle = JSON.parse(saved); window.dispatchEvent(new CustomEvent('hd:lumencircle', { detail: { id: 'se' } })); }
    // walking: from inside the front door to the circle's centre - the planner goes house -> walkway -> past the tree -> walkway -> room, always on floor;
    // once she is through, the Skill Tree room's back wall is cut away (the camera is still back there) and the Lumen room's corridor too while the camera is on that side
    { G().x = HM.dx; G().z = HM.FZ - 0.75; G().path = null; G().goal = null; sim(2); V.navTo(G(), L.cx, L.cz + 0.6, null); let f = 0, off = 0, through = 0, minZ = 9, backCut = null; while (G().path && f < 1500) { sim(1); f++; const g = G(); if (!g.inb(g.x, g.z)) off++; if (g.z < L.CZ0 && g.z > L.CZ1) through++; if (backCut === null && g.z < L.Z1 - 1) backCut = !SK.walls.back.visible && (SK.walls.backX || []).every((m) => !m.visible); }
      o.walk = { f, off, through, at: [+G().x.toFixed(2), +G().z.toFixed(2)], d: +Math.hypot(G().x - L.cx, G().z - L.cz - 0.6).toFixed(2), backCut, lrVis: K.g.visible, inbCircle: G().inb(L.cx + 1.78, L.cz) && G().inb(L.cx, L.cz - 1.78) && !G().inb(L.cx, L.Z0 - 0.3) && !G().inb(L.X1 + 0.2, L.cz) };
      G().x = HM.dx; G().z = HM.FZ - 0.75; G().path = null; G().goal = null; sim(10); o.walk.backHome = SK.walls.back.visible; }
    return o; }).catch((e) => ({ err: e.message + ' ' + e.stack }));
  console.log(JSON.stringify(r).slice(0, 3000));
  ok(!r.err, 'ran ' + (r.err || ''));
  if (!r.err) {
    ok(r.room.ok && r.room.vis && r.room.walls && r.room.corr === 3, `the Lumen Circle room: built, shown inside, 4 walls + ceiling, a walkway (2 sides + vault) ${JSON.stringify(r.room)}`);
    ok(Math.abs(r.size.w - r.size.d) < 0.6 && r.size.w > 6 && Math.abs(r.size.behind - 1.1) < 0.02, `roughly square, behind the Skill Tree room's back wall by one walkway ${JSON.stringify(r.size)}`);
    { const q = r.line; ok(q.through.every((n) => n === 0) && q.side.every((n) => n > 0) && q.corr.every((n) => n === 0), `one straight path: the house -> Skill Tree arch, the Skill Tree -> Lumen arch and the Lumen room's entry arch are open on one line (x ${q.AX}); 1 m aside each wall is solid; neither corridor's side walls cross the line ${JSON.stringify([q.through, q.side, q.corr])}`);
      ok(q.corrX.every((v) => Math.abs(v) < 0.001) && q.corrLen[0] === q.corrLen[1] && q.arch[0] === q.arch[1] && q.circleX === 0, `the same walkway (length ${q.corrLen}, vault r ${q.arch}) centred on the same line; the circle centred on it too ${JSON.stringify([q.corrX, q.circleX])}`);
      ok(q.treeOff < 0.9, `the tree stands on that line (${q.treeOff} m off): house -> past the tree -> the Lumen room`); }
    { const q = r.slots; ok(q.n === 9 && q.centre.join() === 'c' && q.outer === 8 && q.meshes === 9 && q.ringR.length === 1, `9 slots: 1 centre + 8 outer on one ring, a socket mesh each ${JSON.stringify(q)}`);
      ok(q.locked.join() === 'se' && q.se.x > 0 && q.se.z > 0 && q.caps === 1 && q.capOn === 1 && q.capAt === 'lumenSlot:se', `one locked brass cap, on se (front right as she walks in) ${JSON.stringify([q.locked, q.se, q.caps, q.capAt])}`); }
    { const q = r.api; ok(q.a1 && !q.a2 && q.t1 && q.nH === 1 && q.id === 'n' && q.task === 'drill' && q.slotD < 0.01 && q.slotY === q.hy && q.world && q.world.x === 1 && q.world.z === 3, `slot API: set active / task; a locked slot can't be active; hover anchors over the slot (at ${q.slotY} m) and over its task in the world ${JSON.stringify(q)}`);
      ok(q.u && q.capOff && q.a3 && q.n2 === 2 && q.capBack && q.n3 === 1 && q.n4 === 0 && q.ev >= 6 && q.saved && q.sameKids && q.badId, `unlock takes the cap off, lock puts it back and drops it from the active set; 'hd:lumencircle' events; saved in S.lumenCircle; no hover meshes added yet ${JSON.stringify(q)}`); }
    { const q = r.walk; ok(q.d < 0.3 && !q.off && q.through > 3 && q.inbCircle, `she walks from the front door through both walkways into the room, on floor all the way ${JSON.stringify(q)}`);
      ok(q.backCut === true && q.backHome === true, `through the back walkway the Skill Tree room's back wall is cut away for the camera, and back in the house it returns ${JSON.stringify([q.backCut, q.backHome])}`); }
  }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();
