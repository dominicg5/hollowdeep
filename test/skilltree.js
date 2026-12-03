// The Skill Tree (t626u, Dominic via Art; tree-v10): the unopened back door in the Ledge house is gone - an open arched walkway leads through a corridor into a much
// larger room, "The Skill Tree", where Fal's talent_tree_v10 GLB (59,350 tris, rune ring base, cyan crystals) stands planted on the flagstones, front facing the walkway.
// Tapping the tree walks her there (pathing through the walkway) and opens Art's Skill Tree menu v1 (the v10 tree picture is the menu; Combat Lv + Idle slots strips;
// Production and Tether Beasts are dimmed Soon). Points are spent / refunded through the combat module (src/combat.js).
// Geometry and DOM checks only, no renders.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(1000); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 200000 }).catch(() => {});
  const r = await p.evaluate(async () => { const V = CharView, st = V.st, HM = V.HM, o = {}, sim = (n) => V.sim(1 / 30, n);
    try { closeModalQuiet(); } catch (e) {} document.querySelector('nav#tabs [data-tab=home]').click(); st.paused = true; sim(30); if (HM.mode !== 'in') V.setHomeMode('in'); sim(20);
    await new Promise((res, rej) => { const t0 = performance.now(); const tick = () => { if (HM.sk && HM.sk.art && HM.sk.art.userData.ready) return res(); if (HM.sk && HM.sk.art && HM.sk.art.userData.err) return rej(new Error(HM.sk.art.userData.err)); if (performance.now() - t0 > 45000) return rej(new Error('skill tree glb did not load')); setTimeout(tick, 40); }; tick(); });
    sim(4);
    const G = () => st.gnd, K = HM.sk; let iaRing = null; const devP = Combat.DEV_POINTS; Combat.DEV_POINTS = 0; /* (t638u's dev grant off: these checks count 1 point per level) */
    // the room: built, visible inside, solid walls, the door gone
    o.room = { ok: !!K, vis: K && K.g.visible, walls: K && ['front', 'back', 'left', 'right', 'ceil'].every((k) => K.walls[k] && K.walls[k].isObject3D), branches: K && Object.keys(HM.skBranch || {}).join(), braid: K && K.braid.children.filter((m) => m.isMesh).length, br: !!CharView.ROOM_BRAIDS };
    { const R = new THREE.Box3(); K.g.updateMatrixWorld(true); const box = (m) => R.setFromObject(m).clone(); const f = box(K.walls.back), l = box(K.walls.left), rt = box(K.walls.right), hb = new THREE.Box3().setFromObject(HM.room);
      o.size = { w: +(rt.min.x - l.max.x).toFixed(2), d: +(K.walls.front.children[0].position.z - f.max.z).toFixed(2), house: [HM.W, HM.FZ - HM.BZ] }; }
    o.door = { obs: HM.obs.some((q) => Math.abs(q.x + 2.45) < 0.01 && Math.abs(q.z - (HM.BZ + 0.2)) < 0.01), plankGroups: 0 };
    // open walkway: a ray through the arch at waist height hits nothing of the house's back wall, a ray beside it does
    { const ray = new THREE.Raycaster(), hit = (x) => { ray.set(new THREE.Vector3(x, 1.0, HM.BZ + 0.6), new THREE.Vector3(0, 0, -1)); ray.far = 0.75; return ray.intersectObject(HM.walls.back, true).length > 0; };
      o.arch = { through: hit(-2.72), beside: hit(-1.0) }; }
    // the tree is planted on the floor (no hover / bob); the (undrawn) braid path still starts under it and ends at the Tether Orb's globe table
    { const y0 = K.F.position.y; sim(20); const y1 = K.F.position.y; const P = HM.skBraidPts, a = P[0], z = P[P.length - 1], t = V.HMP.table;
      o.tree = { hover: +y0.toFixed(3), bob: +Math.abs(y1 - y0).toFixed(3), braid0: Math.hypot(a.x - K.T.position.x, a.z - K.T.position.z), braidEnd: +Math.hypot(z.x - t.x, z.z - t.z).toFixed(2), endY: z.y }; }
    // tree-v10: Fal's static GLB, planted, front = +Z, rune ring is on the model, no game-drawn dais / halo ring, cold fog stays, no spin / drift
    { const F = K.F, T = K.T, t0 = HM.t, a0 = F.rotation.y;
      let maxD = 0; const fogOp = []; for (let i = 0; i < 40; i++) { sim(15); maxD = Math.max(maxD, Math.hypot(F.position.x, F.position.z)); fogOp.push(K.fog.filter((f) => f.sp.material.opacity > 0.05).length); }
      const dt = Math.max(1e-6, HM.t - t0); let da = F.rotation.y - a0; while (da < 0) da += Math.PI * 2;
      const big = []; T.traverse((m) => { if (m.isMesh && /Cylinder|Torus/.test(m.geometry.type) && m.geometry.parameters && ((m.geometry.parameters.radiusTop || 0) > 0.9 || (m.geometry.parameters.radius || 0) > 0.9)) big.push(m.geometry.type); });
      const mesh = K.art && K.art.userData.mesh, decal = K.art && K.art.userData.decal, bb = new THREE.Box3(); K.art.updateMatrixWorld(true); bb.setFromObject(K.art);
      const front = new THREE.Vector3(0, 0, 1).applyQuaternion(mesh.getWorldQuaternion(new THREE.Quaternion()));
      const I2 = V.IA.list.find((x) => x.key === 'stree'); iaRing = I2 && I2.ringM && I2.ringM.visible;
      let decalW = 0, decalY = 0; if (decal) { const db = new THREE.Box3().setFromObject(decal); decalW = +(db.max.x - db.min.x).toFixed(3); decalY = +db.min.y.toFixed(3); }
      o.tree2 = { name: K.art && K.art.name, mesh: !!mesh, tris: K.art && K.art.userData.nTris, mat: mesh && mesh.material && mesh.material.type, map: !!(mesh && mesh.material && mesh.material.map),
        ymin: +bb.min.y.toFixed(3), ymax: +bb.max.y.toFixed(3),
        xzR: +Math.max(Math.abs(bb.min.x - T.position.x), Math.abs(bb.max.x - T.position.x), Math.abs(bb.min.z - T.position.z), Math.abs(bb.max.z - T.position.z)).toFixed(3),
        frontZ: +front.z.toFixed(3), big, ring: iaRing, fog: K.fog.length, fogOn: Math.min(...fogOp),
        spin: +(da / dt * 60 / (Math.PI * 2)).toFixed(3), drift: +maxD.toFixed(3),
        decal: !!(decal && decal.material && decal.material.type === 'MeshBasicMaterial' && decal.material.map && decal.material.transparent && !decal.material.depthWrite),
        hide: !!(mesh && mesh.material && mesh.material.customProgramCacheKey && mesh.material.customProgramCacheKey() === 'talentTreeV10HideRing'),
        decalW, decalY,
        obs: HM.obs.find((q) => Math.abs(q.x - T.position.x) < 1e-6 && Math.abs(q.z - T.position.z) < 1e-6) }; }
    // setPoints still records branch fractions for the hook, but the static mesh does not change size
    { const sk0 = JSON.parse(JSON.stringify(S.skill || {})), box = () => { const b = new THREE.Box3(); K.art.updateMatrixWorld(true); b.setFromObject(K.art); return [+b.min.y.toFixed(3), +b.max.y.toFixed(3), +(b.max.x - b.min.x).toFixed(3)]; };
      S.skill = {}; sim(90); const g0 = box(), pts0 = Object.assign({}, K.art.userData.points);
      S.skill = {}; for (const n of Combat.NODES) if (n.branch === 'combat') S.skill[n.id] = n.max; sim(2); const gMid = box(), ptsMid = Object.assign({}, K.art.userData.points);
      sim(120); const g1 = box(), pts1 = Object.assign({}, K.art.userData.points);
      S.skill = sk0; sim(90); o.grow = { g0, gMid, g1, pts0, ptsMid, pts1, spent: Combat.branchSpent('combat', { skill: Object.fromEntries(Combat.NODES.filter((n) => n.branch === 'combat').map((n) => [n.id, n.max])) }) }; }
    // the braid climbs the Tether Orb's table round its rim (never through it); no plaque; the corridor's vault arches up; no floating labels over the stations
    { const P = HM.skBraidPts, t = V.HMP.table, mid = P.filter((q) => q.y > 0.5 && q.y < 0.645 && Math.hypot(q.x - t.x, q.z - t.z) < 1.2), vb = new THREE.Box3().setFromObject(K.walls.corr[2]);
      o.misc = { rim: mid.map((q) => +Math.hypot(q.x - t.x, q.z - t.z).toFixed(2)), plaque: !!HM.skPlaque, vault: [+vb.min.y.toFixed(2), +(2.05 - 0.5).toFixed(2)] }; }
    // walking: tap the tree from the front door -> she paths through the walkway (always on floor), arrives, the Skill Tree opens
    const I = V.IA.list.find((x) => x.key === 'stree'); V.IA.opened = null; let f = 0, off = 0, corr = 0, minR = 9, labs = 0; G().x = HM.dx; G().z = HM.FZ - 0.75; I.tap();
    while (V.IA.opened !== 'stree' && f < 900) { sim(1); f++; const g = G(); if (!g.inb(g.x, g.z)) off++; if (g.z < HM.BZ && g.z > -3.9) corr++; minR = Math.min(minR, Math.hypot(g.x - K.T.position.x, g.z - K.T.position.z)); labs += V.IA.list.filter((x) => x.scene === 'home' && x.label.visible).length; }
    o.walk = { f, off, corr, labs, minR: +minR.toFixed(2), at: [+G().x.toFixed(2), +G().z.toFixed(2)], opened: V.IA.opened, ui: !!document.querySelector('#skillTree.on') };
    try { SkillTree.close(); } catch (e) {}
    // floor taps: into the room's far corner from the house, back out to the bed side; every frame on the floor, never through a wall
    const tapAt = (x, z) => { const q = V.homeScreen(new THREE.Vector3(x, 0, z)); return V.homeTap(q.x, q.y); };
    const walkTo = (x, z) => { G().x = x; G().z = z; };
    o.taps = []; for (const [sx, sz, tx, tz] of [[2.6, 1.8, -7.3, -12.2], [-7.3, -12.2, 2.7, -12.3], [2.7, -12.3, 2.6, 1.8], [-3.0, 0.9, 2.5, -4.6]]) { walkTo(sx, sz); sim(2); const P = V.navPlan(G(), sx, sz, tx, tz); G().path = null; G().goal = null;
      let bad = 0, n = 0; if (P) { let px = sx, pz = sz; for (const q of P.pts) { const L = Math.hypot(q.x - px, q.z - pz), m = Math.ceil(L / 0.05); for (let k = 1; k <= m; k++) { n++; if (!G().inb(px + (q.x - px) * k / m, pz + (q.z - pz) * k / m)) bad++; } px = q.x; pz = q.z; } }
      o.taps.push({ plan: !!P, goal: P && [+P.goal.x.toFixed(2), +P.goal.z.toFixed(2)], bad, n }); }
    { walkTo(-1.5, -5.5); sim(40); const q = V.homeScreen(new THREE.Vector3(-6.0, 0, -10.5)); const hit = V.homeTap(q.x, q.y); o.ft0 = [V.IA.pending, Math.round(q.x), Math.round(q.y)]; let f2 = 0, off2 = 0; while (G().path && f2 < 900) { sim(1); f2++; if (!G().inb(G().x, G().z)) off2++; } o.floorTap = { hit, pend: o.ft0[0], f2, off2, at: [+G().x.toFixed(2), +G().z.toFixed(2)], q: [Math.round(q.x), Math.round(q.y)] }; }
    // solid: the walk pad can't push her through the corridor walls, the room walls or into the dais
    o.pad = {}; for (const [k, x, z, d] of [['corridor', -2.72, -3.4, 'l'], ['corridor2', -2.72, -3.4, 'r'], ['roomFront', -2.0, -12.0, 'u'], ['roomSide', -7.2, -8.0, 'l'], ['dais', -2.5, -6.6, 'd']]) { walkTo(x, z); G().path = null; sim(2); V.setClimbDir(d); let off3 = 0, dmin = 9; for (let i = 0; i < 90; i++) { sim(1); if (!G().inb(G().x, G().z)) off3++; dmin = Math.min(dmin, Math.hypot(G().x - K.T.position.x, G().z - K.T.position.z)); } V.setClimbDir('stop'); sim(2); o.pad[k] = { off3, at: [+G().x.toFixed(2), +G().z.toFixed(2)], dmin: +dmin.toFixed(2) }; }
    // the camera stays in the house while she is through the walkway: the house's back half (furnace, anvil ...), ceiling and corridor are cut away, and come back
    { /* (a lit fixture such as the furnace is cut mesh by mesh, so its lights stay: count its meshes actually drawn - the mesh and every parent visible) */
      const shown = (obj) => { let n = 0; obj.traverse((m) => { if (!m.isMesh) return; for (let q = m; q; q = q.parent) if (!q.visible) return; n++; }); return n > 0; };
      walkTo(-2.5, -6.6); G().path = null; sim(6); const cut = [shown(HM.furnace), shown(HM.anvil), HM.ceil ? HM.ceil.visible : false, K.walls.corr.every((m) => m.visible)];
      walkTo(-1.5, 1.0); sim(6); o.cut = { inRoom: cut, back: [shown(HM.furnace), shown(HM.anvil), HM.walls.back.visible, K.walls.corr.every((m) => m.visible)] }; }
    // the screen
    const q = (s) => document.querySelector('#skillTree ' + s), qa = (s) => [...document.querySelectorAll('#skillTree ' + s)], click = (s) => { const e = q(s); if (e && !e.disabled) { e.click(); return true; } return false; };
    const box = (e) => { const R = e.getBoundingClientRect(); return { w: R.width, h: R.height, l: R.left, r: R.right, t: R.top, b: R.bottom }; };
    const lv0 = Combat.level(), xp0 = S.combat.xp, sk0 = JSON.stringify(S.skill || {}); Combat.resetTree(); Combat.setLevel(26);
    SkillTree.open(); o.ov = { view: SkillTree.view, title: (q('.stT') || {}).textContent, pl: qa('.stPl').map((e) => [e.dataset.b, e.textContent.trim().replace(/\s+/g, ' '), e.classList.contains('soon')]), pts: q('[data-st=pts]') && +q('[data-st=pts]').dataset.n, left: Combat.pointsLeft(),
      mining: /Mining/i.test(q('.stS').textContent), img: await new Promise((res) => { const im = q('.stTw img'); const f = () => res([/skill_menu\/tree\.webp/.test(im.getAttribute('src')), im.naturalWidth, im.naturalHeight]); im.complete ? f() : (im.onload = f, setTimeout(f, 5000)); }), lvl: (q('.stLvl') || {}).textContent, idle: (q('.stIdle') || {}).textContent, glyph: qa('.stGl circle').length,
      hd: [...q('.stS').children].map((e) => e.className.split(' ')[0]).join(), stage: (() => { const R = q('.stS').getBoundingClientRect(); return [Math.round(R.width), Math.round(R.height)]; })(), dots: qa('.stPl .stPlus').length, back: !!q('[data-st=back]'), reset: q('[data-st=reset]').disabled };
    for (const k of ['production']) { click(`[data-st=branch][data-b=${k}]`); o.ov[k] = [SkillTree.view, SkillTree.soon, (q('.stPop') || {}).textContent, qa('.stPop .ti').length]; click('[data-st=soon-ok].stOv'); o.ov[k + 'Shut'] = [!q('.stPop'), SkillTree.soon]; }
    click('[data-st=branch][data-b=beasts]'); o.ov.beasts = [SkillTree.view, SkillTree.soon, (q('.stT') || {}).textContent, qa('.stRow').length, qa('.tab').length, !q('.stPop')]; click('[data-st=back]'); o.ov.beastsBack = SkillTree.view; // (the Tether Beasts bunch opens its branch now: test/beastbranch.js)
    { const d = Combat.DEV_POINTS; click('.stIdle'); const T = (s) => qa(s + ' .ti'), cards = qa('.stLv'); o.lv = { view: SkillTree.view, title: (q('.stT') || {}).textContent, cards: cards.map((c) => c.querySelector('h3').textContent.replace(/\s+/g, ' ')), idle: [qa('.stLv')[0].querySelectorAll('.ti').length, qa('.stLv')[0].querySelectorAll('.ti.op').length, [...qa('.stLv')[0].querySelectorAll('.ti')].map((e) => e.dataset.lv).join()], swords: [qa('.stLv')[1].querySelectorAll('.ti').length, qa('.stLv')[1].querySelectorAll('.ti.op').length], beast: [qa('.stLv')[2].querySelectorAll('.ti').length, qa('.stLv')[2].querySelectorAll('.ti.op').length], pts: [...qa('.stLv')[3].querySelectorAll('b')].map((e) => e.textContent).join(), nx: [...qa('.stLv')[0].querySelectorAll('.ti.nx')].map((e) => e.textContent.replace(/\s+/g, ' ')), dev: d };
      click('[data-st=back]'); o.lv.back = SkillTree.view; }
    { /* the owner device (IdleSlots.owner via localStorage OWNER_KEY): every slot is open, the strip reads 'All open', the sheet shows 9 of 9 */
      const K = IdleSlots.CFG.OWNER_KEY, H = IdleSlots.CFG.OWNER_HASH; localStorage.setItem(K, H); SkillTree.open(); const st = q('.stIdle').textContent; click('.stIdle'); o.own = [st, qa('.stLv')[0].querySelectorAll('.ti.op').length, qa('.stLv')[0].querySelector('h3').textContent]; localStorage.removeItem(K); SkillTree.open(); }
    click('[data-st=branch][data-b=might]'); o.cb = { view: SkillTree.view, cur: SkillTree.sub, nodes: qa('[data-st=node]').map((e) => e.dataset.id), tabs: qa('[data-st=tab]').map((e) => e.textContent.trim() + (e.classList.contains('teal') ? '*' : '')), title: (q('.stT') || {}).textContent, card: (q('.stSubC') || {}).textContent.replace(/\s+/g, ' '), gate: (q('.stGate') || {}).textContent, hb: q('[data-st=node][data-id=heavy_blow]').dataset.state, art: qa('[data-st=node] img').every((e) => /skill_menu\/node_(shard|bud|core)_(locked|available|partial|maxed)\.webp$/.test(e.getAttribute('src'))), lines: qa('.stRow small').map((e) => e.textContent), long: /needs 20 points|per point|\(5 points/i.test(q('.stWin').textContent) };
    { const sub = {}; for (const k of ['vitality', 'spoils', 'might']) { click(`[data-st=tab][data-sub=${k}]`); sub[k] = [qa('[data-st=node]').length, !!q('.stGate'), SkillTree.sub, qa('[data-st=tab].teal').length]; } o.cb.sub = sub; }
    // spend: Strength x3 through the stepper, Confirm -> 3 ranks in the module, 3 fewer points; heavy blow locked until 20 in Might
    click('[data-st=node][data-id=strength]'); click('[data-st=plus]'); click('[data-st=plus]'); o.k = q('[data-st=k]').textContent; click('[data-st=confirm]'); o.str = [Combat.nodeState('strength').ranks, Combat.pointsLeft(), +q('[data-st=pts]').dataset.n, q('[data-st=now]').textContent, q('[data-st=rank]').textContent];
    click('[data-st=node][data-id=heavy_blow]'); o.hbLocked = [q('[data-st=confirm]').disabled, Combat.nodeState('heavy_blow').why, /Needs 20 in Might/.test(q('[data-st=sheet]').textContent)];
    click('[data-st=node][data-id=strength]'); for (let i = 0; i < 16; i++) click('[data-st=plus]'); o.k2 = q('[data-st=k]').textContent; click('[data-st=confirm]'); o.str2 = [Combat.nodeState('strength').ranks, Combat.reqSpent('might'), Combat.pointsLeft()];
    o.hbState = q('[data-st=node][data-id=heavy_blow]').dataset.state; click('[data-st=node][data-id=heavy_blow]'); const pl = Combat.pointsLeft(); click('[data-st=confirm]'); o.hb = [Combat.nodeState('heavy_blow').ranks, pl - Combat.pointsLeft(), q('[data-st=node][data-id=heavy_blow]').dataset.state];
    // refund: strength can't drop below the 20 heavy blow needs; heavy blow refunds its 5
    click('[data-st=node][data-id=strength]'); o.strRf = [q('[data-st=refund]').disabled, Combat.nodeState('strength').canRemove];
    click('[data-st=node][data-id=heavy_blow]'); const pl2 = Combat.pointsLeft(); click('[data-st=refund]'); o.hbRf = [Combat.nodeState('heavy_blow').ranks, Combat.pointsLeft() - pl2];
    click('[data-st=node][data-id=strength]'); click('[data-st=refund]'); o.strRf2 = [Combat.nodeState('strength').ranks, Combat.nodeState('heavy_blow').reqMet, q('[data-st=node][data-id=heavy_blow]').dataset.state];
    // out of points: the rest of the points into Vigor; then Confirm is off and the sheet says why
    click('[data-st=node][data-id=vigor]'); for (let i = 0; i < 60; i++) click('[data-st=plus]'); o.vk = +q('[data-st=k]').textContent; click('[data-st=confirm]'); o.vig = [Combat.pointsLeft(), q('[data-st=confirm]').disabled, /Need 1 point/.test(q('[data-st=confirm]').textContent)];
    o.saved = (S.skill || {}).vigor;
    // t643u: Reset refunds every point for free (Combat.RESET_COST = 0), after a confirm step; Cancel keeps them
    { const g0 = Gold.getGold(), xp1 = S.combat.xp, sp = Combat.pointsSpent(); click('[data-st=reset]'); const dlg = !!q('[data-st=reset-confirm]') && /Free/.test(q('.stPop.rs').textContent) && /Get back 26 points/.test(q('.stPop.rs').textContent); click('[data-st=reset-cancel]'); const kept = Combat.pointsSpent();
      click('[data-st=reset]'); click('[data-st=reset-confirm]'); o.reset = { cost: Combat.RESET_COST, sp, dlg, kept, after: Combat.pointsSpent(), left: Combat.pointsLeft(), gold: Gold.getGold() === g0, xp: S.combat.xp === xp1, shut: !q('.stPop.rs'), dis: q('[data-st=reset]').disabled, saved: JSON.stringify(JSON.parse(localStorage.getItem(CONFIG.saveKey) || '{}').skill || {}) }; }
    // iPhone: 44 px targets, inside the screen
    o.touch = qa('button').filter((e) => e.offsetParent && !e.classList.contains('stHit')).map(box).map((x) => [Math.round(x.w), Math.round(x.h), Math.round(x.l), Math.round(x.r), Math.round(x.b)]);
    o.touchOk = o.touch.every(([w, h, l, rr]) => w >= 24 && h >= 24 && l >= 0 && rr <= innerWidth + 0.5); /* (Art's sizes: the smallest button, Refund, is 62 x 26; every button also has a 44 px hit area, see .stS .stB::after) */
    o.hit44 = qa('[data-st]').filter((e) => e.tagName === 'BUTTON' && e.offsetParent && !e.classList.contains('stHit')).every((e) => { const R = e.getBoundingClientRect(), a = getComputedStyle(e, '::after'); return R.height >= 44 || (a.content !== 'none' && R.height - parseFloat(a.top) - parseFloat(a.bottom) >= 44); });
    click('[data-st=back]'); o.backV = SkillTree.view; click('[data-st=close]'); o.closed = !document.querySelector('#skillTree.on');
    Combat.resetTree(); S.combat.xp = xp0; S.skill = JSON.parse(sk0); if (typeof save === 'function') save(); return o; }).catch((e) => ({ err: e.message + ' ' + e.stack }));
  console.log(JSON.stringify(r).slice(0, 3000));
  ok(!r.err, 'ran ' + (r.err || ''));
  if (!r.err) {
    ok(r.room.ok && r.room.vis && r.room.walls && r.room.branches === 'combat,production,beasts' && r.room.braid === (r.room.br ? 3 : 0), `the Skill Tree room: built, shown inside, 4 walls + ceiling, red / blue / yellow branches, ${r.room.br ? 'a 3-strand braid' : 'no braided tether (vault v2, ROOM_BRAIDS off)'} ${JSON.stringify(r.room)}`);
    ok(r.size.w > r.size.house[0] && r.size.d > r.size.house[1], `much larger than the house ${JSON.stringify(r.size)}`);
    ok(!r.door.obs && !r.arch.through && r.arch.beside, `the old door is gone: an open walkway through the back wall ${JSON.stringify([r.door, r.arch])}`);
    ok(r.tree.hover === 0 && r.tree.bob === 0 && r.tree.braid0 < 0.25 && r.tree.braidEnd < 0.2 && r.tree.endY > 0.7, `the tree is planted (no hover or bob); the braid path still runs from under it to the Tether Orb ${JSON.stringify(r.tree)}`);
    { const q = r.tree2; ok(q.name === 'talentTreeV10' && q.mesh && q.tris === 59350 && q.mat === 'MeshBasicMaterial' && q.map, `tree-v10: Fal's 59,350-tri mesh, MeshBasic (albedo as made), ${JSON.stringify([q.name, q.mesh, q.tris, q.mat, q.map])}`);
      ok(q.ymin >= 0 && q.ymin <= 0.02 && q.ymax >= 3.95 && q.ymax <= 4.05 && q.xzR >= 1.8 && q.xzR <= 2.05 && q.frontZ > 0.98, `planted 4 m tall, rune ring on the floor, front facing the walkway (+Z) ${JSON.stringify([q.ymin, q.ymax, q.xzR, q.frontZ])}`);
      ok(q.decal && q.hide && q.decalW >= 3.90 && q.decalW <= 3.95 && q.decalY >= 0.03 && q.decalY <= 0.05, `Art's rune-ring decal (3.924 m quad, MeshBasic, unlit) sits just above the disc; the baked ring is hidden in the shader ${JSON.stringify([q.decal, q.hide, q.decalW, q.decalY])}`);
      ok(!q.big.length && !q.ring, `no game-drawn dais or tap halo (the decal is the ring) ${JSON.stringify([q.big, q.ring])}`);
      ok(q.fog >= 12 && q.fogOn >= 6, `cold fog: ${q.fog} sprites, at least ${q.fogOn} showing at any time`);
      ok(q.spin === 0 && q.drift === 0, `no spin or drift (front stays facing the walkway) ${JSON.stringify([q.spin, q.drift])}`);
      ok(q.obs && q.obs.r >= 2.0, 'she walks around the rune ring (obstacle r ' + (q.obs && q.obs.r) + ')'); }
    ok(r.misc.rim.length >= 1 && r.misc.rim.every((d) => d >= 0.5) && !r.misc.plaque && r.misc.vault[0] >= r.misc.vault[1] - 0.01, `the braid goes round the table's rim, not through it; no plaque; the corridor vault arches up ${JSON.stringify(r.misc)}`);
    { const q = r.grow; ok(JSON.stringify(q.g0) === JSON.stringify(q.g1) && JSON.stringify(q.g0) === JSON.stringify(q.gMid), `tree-v10 is a static mesh: spent Combat points do not change its size ${JSON.stringify([q.g0, q.gMid, q.g1])}`);
      ok(q.pts0 && q.pts0.combat === 0 && q.pts1 && q.pts1.combat > 0.999 && q.pts1.production === 0 && q.pts1.beasts === 0, `setPoints still records branch fractions (maxed Combat ${q.spent} points -> ${q.pts1 && q.pts1.combat}; Production / Tether Beasts stay 0) ${JSON.stringify([q.pts0, q.ptsMid, q.pts1])}`);
      ok(q.ptsMid && q.ptsMid.combat > 0.01 && q.ptsMid.combat < 0.99, `the hook eases in (Combat points fraction ${q.ptsMid && q.ptsMid.combat} two frames after spending)`); }
    ok(r.walk.opened === 'stree' && r.walk.ui && r.walk.off === 0 && r.walk.corr > 0 && r.walk.minR > 1.0 && r.walk.labs === 0, `tap the tree from the front door: she walks through the walkway (always on the floor, not into the dais) and the Skill Tree opens; no floating labels on the way (the front door's 'Go outside' too, t644u) ${JSON.stringify(r.walk)}`);
    ok(r.taps.every((t) => t.plan && t.bad === 0), `paths between the house and the room's corners stay on the floor ${JSON.stringify(r.taps)}`);
    ok(r.floorTap.hit && !r.floorTap.pend && r.floorTap.off2 === 0 && Math.hypot(r.floorTap.at[0] + 6, r.floorTap.at[1] + 10.5) < 0.3, `a floor tap inside the room walks her there ${JSON.stringify(r.floorTap)}`);
    ok(Object.values(r.pad).every((x) => x.off3 === 0 && x.dmin > 1.0), `the walk pad can't take her through walls or into the tree's roots ${JSON.stringify(r.pad)}`);
    ok(!r.cut.inRoom.some(Boolean) && r.cut.back.every(Boolean), `cutaway of the house while she is in the room, restored after ${JSON.stringify(r.cut)}`);
    ok(r.ov.view === 'tree' && r.ov.title === 'Skill Tree' && r.ov.pts === r.ov.left && r.ov.left === 26 && !r.ov.back && r.ov.reset && JSON.stringify(r.ov.stage) === '[390,844]', `tree screen (Art's menu v1): Skill Tree title, points from the combat module (${r.ov.left}), Reset off at 0 spent, 390 x 844 stage ${JSON.stringify([r.ov.title, r.ov.pts, r.ov.stage])}`);
    ok(r.ov.img[0] && r.ov.img[1] >= 1000 && r.ov.img[2] >= 1300 && /Combat\s*Lv 26/.test(r.ov.lvl) && /Idle slots\s*3 of 9 open.*Lv 30/.test(r.ov.idle) && r.ov.glyph === 11, `the v10 tree picture (new rune ring) is the menu; Combat Lv strip + Idle slots strip (3 of 9 open at Lv 26, next Lv 30) ${JSON.stringify([r.ov.img, r.ov.lvl, r.ov.idle])}`);
    ok(JSON.stringify(r.ov.pl.map((x) => [x[0], x[2]])) === JSON.stringify([['vitality', false], ['might', false], ['spoils', false], ['production', true], ['beasts', false]]) && /Might\s*0 pts/.test(r.ov.pl[1][1]) && /Production\s*Soon/.test(r.ov.pl[3][1]) && /Tether Beasts\s*0 Knots/.test(r.ov.pl[4][1]) && !r.ov.mining && r.ov.dots === 3, `five bunch plates: Might / Vitality / Spoils open (gold + on each: points to spend), Production dimmed 'Soon', Tether Beasts lit (0 Knots; updated for the skill branch) ${JSON.stringify(r.ov.pl)}`);
    ok(r.ov.production[0] === 'tree' && r.ov.production[1] === 'production' && /Production.*Coming soon/.test(r.ov.production[2]) && r.ov.production[3] === 0 && r.ov.productionShut[0], `tapping the dimmed Production bunch shows the Soon card, OK closes it ${JSON.stringify(r.ov.production)}`);
    ok(r.ov.beasts[0] === 'beasts' && r.ov.beasts[1] === null && r.ov.beasts[2] === 'Tether Beasts' && r.ov.beasts[3] === 5 && r.ov.beasts[4] === 4 && r.ov.beasts[5] && r.ov.beastsBack === 'tree', `tapping the Tether Beasts bunch opens its branch (no Soon card; 4 limb tabs, 5 Hunt rows), Back returns to the tree ${JSON.stringify(r.ov.beasts)}`);
    ok(r.lv.view === 'levels' && r.lv.title === 'Combat Lv 26' && r.lv.cards.join('|') === 'Idle slots3 of 9|SwordsEquip at|Tether Beast slotsSoon|Skill points1 per level' && r.lv.idle[0] === 9 && r.lv.idle[1] === 3 && r.lv.idle[2] === '0,10,20,30,40,50,60,70,80' && r.lv.swords[0] === 9 && r.lv.swords[1] === 3 && r.lv.beast[0] === 3 && r.lv.beast[1] === 1 && r.lv.pts === '26,0,26' && r.lv.nx.length === 1 && /Lv 30/.test(r.lv.nx[0]) && r.lv.back === 'tree', `Level unlocks (Combat Lv 26): idle slots = 1 + min(8, floor(26 / 10)) = 3 open, next Lv 30; swords (3 open); beast slots (1); skill points 26 / 0 / 26 ${JSON.stringify(r.lv)}`);
    ok(/All open/.test(r.own[0]) && r.own[1] === 9 && /9 of 9/.test(r.own[2]), `owner device (IdleSlots says all open): strip 'All open', Level unlocks 9 of 9 ${JSON.stringify(r.own)}`);
    ok(r.cb.view === 'combat' && r.cb.cur === 'might' && r.cb.title === 'Combat' && r.cb.tabs.join() === 'Might*,Vitality,Spoils' && /Might.*0 pts.*5 nodes/.test(r.cb.card) && r.cb.nodes.join() === 'strength,vigor,haste,heavy_blow,boss_slayer' && /Might 0 \/ 20/.test(r.cb.gate) && r.cb.hb === 'locked' && r.cb.art && !r.cb.long, `branch screen: tabs, Might 5 nodes with the 'Might 0 / 20' gate, heavy blow locked, teal medallions, short labels only ${JSON.stringify(r.cb)}`);
    ok(JSON.stringify(r.cb.sub) === JSON.stringify({ vitality: [7, true, 'vitality', 1], spoils: [3, false, 'spoils', 1], might: [5, true, 'might', 1] }), `tabs switch branches (Vitality 7 nodes + gate, Spoils 3 nodes, no gate) ${JSON.stringify(r.cb.sub)}`);
    ok(r.k === '3' && JSON.stringify(r.str) === JSON.stringify([3, 23, 23, '+3 Str', '3/40']), `spend 3 in Strength ${JSON.stringify(r.str)}`);
    ok(r.hbLocked[0] && r.hbLocked[1] === 'req' && r.hbLocked[2], `heavy blow needs 20 in Might ${JSON.stringify(r.hbLocked)}`);
    ok(r.k2 === '17' && JSON.stringify(r.str2) === JSON.stringify([20, 20, 6]) && r.hbState === 'available' && JSON.stringify(r.hb) === JSON.stringify([1, 5, 'maxed']), `20 in Might unlocks heavy blow, 5 points ${JSON.stringify([r.k2, r.str2, r.hbState, r.hb])}`);
    ok(r.strRf[0] && !r.strRf[1] && JSON.stringify(r.hbRf) === JSON.stringify([0, 5]) && r.strRf2[0] === 19 && r.strRf2[1] === false && r.strRf2[2] === 'locked', `refunds follow the module's rules ${JSON.stringify([r.strRf, r.hbRf, r.strRf2])}`);
    ok(r.vk === 7 && r.vig[0] === 0 && r.vig[1] && r.vig[2] && r.saved === 7, `out of points: Confirm off, says why; saved on S ${JSON.stringify([r.vk, r.vig, r.saved])}`);
    { const z = r.reset; ok(z.cost === 0 && z.sp === 26 && z.dlg && z.kept === 26 && z.after === 0 && z.left === 26 && z.gold && z.xp && z.shut && z.dis && z.saved === '{}', `Reset (t643u): confirm step (Cancel keeps all ${z.sp}), then every point back for free - no gold or Combat XP taken, saved ${JSON.stringify(z)}`); }
    ok(r.touchOk && r.touch.length >= 6 && r.hit44, `buttons at Art's sizes, inside the iPhone screen, each with a 44 px hit area ${JSON.stringify(r.touch)}`);
    ok(r.backV === 'tree' && r.closed, 'back to the tree, close');
  }
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
