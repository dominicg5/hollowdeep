// Lumen Circle activated slots (Dominic, 30 Nov 2026): tap a slot in the Lumen Circle room -> she walks up -> a picker of the field drills that are on a Ledge
// Tether -> Link activates the slot and ties it to that drill; a levitating symbol circle shows over the slot and over the drill out in the world; the capped
// slot refuses; Unlink, unplugging the drill's tether or the drill being gone clears the link and hides both; the link survives save + reload.
// Waits on hd:ready (window.HD_READY) and game state, not fixed delays. No renders.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const boot = async () => { await p.waitForFunction(() => !!window.HD_READY, null, { timeout: 240000 }).catch(() => {}); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok, null, { timeout: 200000 }).catch(() => {}); };
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'load' }); await boot();
  const r = await p.evaluate(async () => { const o = {}, V = CharView, st = V.st, HM = V.HM, LC = LumenCircle, sim = (n) => V.sim(1 / 30, n), WS = Explore.WS;
    // a field drill on a Ledge Tether (as test/drillsplit.js sets one up)
    if (!S.combat) Combat.migrate(); S.combat.xp = Math.max(S.combat.xp || 0, Math.ceil(Combat.xpTo(20))); /* (Dominic 2 Dec: ring slots open with Combat level - n at 10, ne at 20; se stays shut below 40) */
    Skills.migrate(); S.skills.mining = Math.max(S.skills.mining || 0, Skills.xpToReach(10)); /* (a fresh save has no drill slot until Mining 5: give slots, as test/drillsplit.js does) */
    Explore.build(); if (S.backpack) delete S.backpack['stand:drill']; if (Craft.get('bag', 'bit:bronze') < 4) Craft.add('bag', 'bit:bronze', 4);
    for (const id of Object.keys(Craft.ITEMS)) if (Craft.ITEMS[id].kind === 'teth') { const have = Craft.have(id); if (have < 8000) Craft.add('bag', id, 8000 - (Craft.get('bag', id) || 0)); }
    const door = Explore.doorSpots().find((q) => q.type === 'ledge'), N = Explore.ORE.nodes, near = N.filter((n) => !n.cliff && Explore.oreStand(n)).sort((a, c) => Math.hypot(a.x - door.x, a.y - door.y) - Math.hypot(c.x - door.x, c.y - door.y))[0], ni = N.indexOf(near);
    const d = Explore.drillState().list.find((q) => !q.camp && q.node === ni) || Explore.drillDeploy(near, { bit: 'bronze' }); if (!d) return { err: 'no drill (slots ' + Skills.slotsUnlocked() + ')' };
    const sp = Explore.oreStand(near); Explore.enter(sp[0], sp[1]); for (let i = 0; i < 8; i++) Explore.tick(1 / 30); o.drill = { id: d.id, port: d.port || null, linkable: LC.linkable().map((q) => q.id) };
    // the room: tap the North slot -> she walks up, the picker opens with the drill; the capped slot refuses
    try { closeModalQuiet(); } catch (e) {} document.querySelector('nav#tabs [data-tab=home]').click(); st.paused = true; sim(30); if (HM.mode !== 'in') V.setHomeMode('in'); sim(10);
    const L = HM.lr.L; st.gnd.x = L.cx; st.gnd.z = L.cz + 2.6; st.gnd.path = null; st.gnd.goal = null; sim(2);
    o.locked = { picker: LC.openPicker('se'), link: LC.link('se', d.id), isLocked: LC.isLocked('se'), modal: !document.getElementById('modal').classList.contains('hidden') && /Lumen Circle/.test(document.getElementById('modalBody').textContent) };
    const I = V.IA.list.find((x) => x.key === 'lc:n'); V.IA.opened = null; I.tap(); let f = 0; while (V.IA.opened !== 'lc:n' && f < 900) { sim(1); f++; }
    const body = () => document.getElementById('modalBody'), btn = body().querySelector(`[data-lc=link][data-id="${d.id}"]`);
    o.pick = { f, opened: V.IA.opened, shown: !document.getElementById('modal').classList.contains('hidden'), btn: !!btn, at: [+st.gnd.x.toFixed(2), +st.gnd.z.toFixed(2)] }; if (btn) btn.click();
    o.link = { linkOf: LC.linkOf('n'), slot: LC.slot('n'), unlinkBtn: !!body().querySelector('[data-lc=unlink]') }; try { closeModalQuiet(); } catch (e) {}
    sim(6); { const sg = LC.sigils().room.n, a = LC.slotAnchor('n'); o.roomSigil = sg && { vis: sg.visible, inScene: sg.inScene, dx: +Math.abs(sg.pos[0] - a.x).toFixed(4), dy: +Math.abs(sg.pos[1] - a.y).toFixed(4), dz: +Math.abs(sg.pos[2] - a.z).toFixed(4), others: Object.keys(LC.sigils().room).filter((k) => k !== 'n' && LC.sigils().room[k].visible) }; }
    // (t824u) the active slot's port hole is lit and motes of light rise from it to its circle; an inactive slot and the capped one stay dark
    sim(20); { const P1 = LC.ports(), n1 = P1.slots.n, a = LC.slotAnchor('n'); sim(3); const n2 = LC.ports().slots.n, up = [];
      n1.motes.forEach((m, k) => { const m2 = n2.motes[k]; if (m.a > 0.05 && m2.a > 0.05 && m2.y > m.y) up.push(+((m2.y - m.y) / 0.1).toFixed(3)); });
      const lit = n1.motes.filter((m) => m.a > 0.05); o.ports = { n: { lv: n1.lv, lit: n1.lit, bore: n1.bore, rim: n1.rim, motes: lit.length, yMin: Math.min(...lit.map((m) => m.y)), yMax: Math.max(...lit.map((m) => m.y)), top: +(a.y + LUMEN_CIRCLE_CFG.SIGIL.bob).toFixed(3), up },
        e: { lit: P1.slots.e.lit, bore: P1.slots.e.bore, a: Math.max(...P1.slots.e.motes.map((m) => m.a)) }, se: { lit: P1.slots.se.lit, a: Math.max(...P1.slots.se.motes.map((m) => m.a)) }, points: P1.pointsVisible, inScene: P1.inScene, cfg: { n: LUMEN_CIRCLE_CFG.STREAM.n, speed: LUMEN_CIRCLE_CFG.STREAM.speed } }; }
    // out in the world: the circle over the drill
    try { setTab('city'); } catch (e) {} Explore.enter(sp[0], sp[1]); for (let i = 0; i < 8; i++) Explore.tick(1 / 30);
    { const sg = LC.sigils().map.n, m = Explore.DRILL.meshes.get(d.id), mp = m ? m.getWorldPosition(new THREE.Vector3()) : null, H = LC.hoverAnchors();
      const names = []; M3.scene.traverse((o) => { if (o.visible && o.name && /^lumenSigilMap:/.test(o.name)) names.push(o.name); });
      const pr = Explore.DRILL.prompts && Explore.DRILL.prompts.get(d.id);
      o.mapSigil = { vis: !!(sg && sg.visible), inScene: !!(sg && sg.inScene), names, lab: !!(pr && pr.lab && pr.lab.visible) };
      o.anchors = H.map((h) => ({ id: h.id, task: h.task, world: !!h.world, slot: !!h.slot })); }
    o.rate = { mul: LC.drillMul(d), cfg: LUMEN_CIRCLE_CFG.EFFECT.drillOreMul };
    if (typeof save === 'function') save(); o.saved = JSON.parse(JSON.stringify(S.lumenCircle)); return o; }).catch((e) => ({ err: e.message + ' ' + e.stack }));
  console.log(JSON.stringify(r).slice(0, 2500));
  // save + reload keeps the link
  let r2 = null; if (!r.err) { await p.reload({ waitUntil: 'load', timeout: 90000 }); await boot();
    r2 = await p.evaluate(async (did) => { const o = {}, LC = LumenCircle, V = CharView, st = V.st, HM = V.HM, sim = (n) => V.sim(1 / 30, n); LC.sync(true); const d = Explore.drillState().list.find((q) => q.id === did);
      o.kept = { linkOf: LC.linkOf('n'), active: LC.slot('n').active, port: d && d.port, world: !!(LC.hoverAnchors()[0] || {}).world };
      // Unlink through the picker clears both circles
      try { closeModalQuiet(); } catch (e) {} document.querySelector('nav#tabs [data-tab=home]').click(); st.paused = true; sim(30); if (HM.mode !== 'in') V.setHomeMode('in'); sim(6); o.roomOn = (LC.sigils().room.n || {}).visible;
      LC.openPicker('n'); const ub = document.querySelector('#modalBody [data-lc=unlink]'); if (ub) ub.click(); try { closeModalQuiet(); } catch (e) {} sim(3); LC.tickMap(1 / 30);
      sim(20); const pu = LC.ports(); o.unlinkPort = { lv: pu.slots.n.lv, lit: pu.slots.n.lit, bore: pu.slots.n.bore, a: Math.max(...pu.slots.n.motes.map((m) => m.a)), points: pu.pointsVisible };
      o.unlink = { btn: !!ub, linkOf: LC.linkOf('n'), active: LC.slot('n').active, room: (LC.sigils().room.n || {}).visible, map: (LC.sigils().map.n || { visible: false }).visible, anchors: LC.hoverAnchors().length };
      // the tether unplugged -> the link clears; then the drill gone -> the link clears
      // (v7 / t860u) field tethers are gone, so unplugging is retired; picking the drill up still clears the link
      LC.link('n', did); sim(3); LC.tickMap(1 / 30); const on1 = [(LC.sigils().room.n || {}).visible, !!(LC.sigils().map.n && LC.sigils().map.n.visible)];
      const l2 = LC.link('ne', did); sim(3); const on2 = (LC.sigils().room.ne || {}).visible; const D = Explore.drillState();
      const picked = Explore.drillPickUp(d) !== false; LC.sync(true); sim(3); LC.tickMap(1 / 30);
      o.unplug = { on1, retired: true };
      o.gone = { l2, on2, picked, linkOf: LC.linkOf('ne'), room: !!(LC.sigils().room.ne && LC.sigils().room.ne.visible), map: !!(LC.sigils().map.ne && LC.sigils().map.ne.visible), task: S.lumenCircle.task.ne || null }; return o; }, r.drill.id).catch((e) => ({ err: e.message + ' ' + e.stack }));
    console.log(JSON.stringify(r2).slice(0, 2000)); }
  ok(!r.err && r2 && !r2.err, 'ran ' + (r.err || (r2 && r2.err) || ''));
  if (!r.err && r2 && !r2.err) {
    ok(r.drill.linkable.includes(r.drill.id), `a field drill is linkable without a tether (v7) ${JSON.stringify(r.drill)}`);
    ok(!r.locked.picker && !r.locked.link && r.locked.isLocked && !r.locked.modal, `the capped se slot refuses: no picker, no link ${JSON.stringify(r.locked)}`);
    ok(r.pick.opened === 'lc:n' && r.pick.shown && r.pick.btn, `tapping the North slot walks her up and opens the picker with that drill ${JSON.stringify(r.pick)}`);
    ok(r.link.linkOf === r.drill.id && r.link.slot.active && r.link.slot.task === 'drill:' + r.drill.id && r.link.unlinkBtn, `Link activates the slot and ties it to the drill ${JSON.stringify(r.link)}`);
    { const q = r.roomSigil; ok(q && q.vis && q.inScene && q.dx < 1e-3 && q.dz < 1e-3 && q.dy <= 0.051 && !q.others.length, `a symbol circle hovers over the slot at its anchor (bobbing), none over other slots ${JSON.stringify(q)}`); }
    { const q = r.ports, n = q.n; ok(n.lv === 1 && n.lit && n.bore >= 0.5 && n.rim >= 0.45 && q.points && q.inScene, `the active slot's port hole is lit (bore ${n.bore}, rim ${n.rim}, pulsing) ${JSON.stringify(n)}`);
      ok(n.motes >= 2 && n.motes <= q.cfg.n && n.yMin >= 0.04 && n.yMax <= n.top && n.up.length >= 2 && n.up.every((v) => v > 0.2 && v < 0.6), `discrete motes of light (${n.motes} lit of ${q.cfg.n}) rise from the port (${n.yMin} m) toward its circle (<= ${n.top} m) at ${n.up} m/s`);
      ok(!q.e.lit && q.e.bore === 0 && q.e.a === 0 && !q.se.lit && q.se.a === 0, `an inactive slot and the capped slot stay dark, no motes ${JSON.stringify([q.e, q.se])}`); }
    { const q = r.mapSigil; ok(q && !q.vis && !q.inScene && !q.names.length && !q.lab, `no symbol circle or Drill chip floats above the drill in the world ${JSON.stringify(q)}`); }
    ok(r.anchors.length === 1 && r.anchors[0].id === 'n' && r.anchors[0].world && r.anchors[0].slot, `hoverAnchors: the slot and the drill ${JSON.stringify(r.anchors)}`);
    ok(r.rate.cfg === 1 && r.rate.mul === 1, `no economy change: the link's ore/h multiplier placeholder is off (${r.rate.cfg})`);
    ok(r2.kept.linkOf === r.drill.id && r2.kept.active && r2.kept.world && r2.roomOn, `save + reload keeps the link and its room circle ${JSON.stringify([r2.kept, r2.roomOn])}`);
    { const q = r2.unlinkPort; ok(q.lv === 0 && !q.lit && q.bore === 0 && q.a === 0 && !q.points, `Unlink fades the port and its motes out ${JSON.stringify(q)}`); }
    { const q = r2.unlink; ok(q.btn && !q.linkOf && !q.active && !q.room && !q.map && !q.anchors, `Unlink clears it and hides both circles ${JSON.stringify(q)}`); }
    ok(r2.unplug && r2.unplug.retired && r2.unplug.on1[0] && !r2.unplug.on1[1], `field tethers are retired: the room circle stays, none over the drill ${JSON.stringify(r2.unplug)}`);
    { const q = r2.gone; ok(q.l2 && q.on2 && q.picked && !q.linkOf && !q.room && !q.map && !q.task, `the drill picked up clears its link and hides the room circle ${JSON.stringify(q)}`); }
  }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();
