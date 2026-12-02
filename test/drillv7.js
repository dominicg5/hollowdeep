// (Dominic, 1 Dec 2026) drill v7, tetherless: Art's drill_tetherless_v7 sheet. Checks: old field drills (wired, with hopper ore and coal), a drop tether and a
// Lumen Circle link in a save are migrated once on load (drills back to the bag, nothing lost, ports unplugged, drop taken up, stale link cleared);
// no field tethers remain (no map door cords, nothing to tap, no wiring, no new drop tethers); the inventory tethers are still there; a new deploy
// builds the v7 drill (grooved bit + cap + halo, no stand) at the sheet's pitch, the halo coplanar with the back cap and the tip in the ground;
// a Lumen link to a drill that is picked up clears itself. No renders.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try { const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    const boot = async () => { await p.goto(URL + '?t=' + Date.now()); await p.waitForTimeout(1000); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
      await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 240000 }).catch(() => {}); await p.waitForFunction(() => Explore.on, null, { timeout: 90000 }).catch(() => {}); await p.waitForTimeout(1500); };
    await boot();
    // 1) write an old-style save: 2 field drills (one wired to door port p0, hopper 40 ore, 77 coal), a drop tether on p1, a Lumen slot linked to the wired drill
    const pre = await p.evaluate(() => { const D = Explore.drillState(), N = Explore.ORE.nodes, used = new Set(D.list.map((d) => d.node)), F = Explore.ledgeFront();
      const free = N.map((n, i) => [n, i]).filter(([n, i]) => !n.cliff && !used.has(i) && Explore.oreStand(n)).sort((a, c) => Math.hypot(a[0].x - F.x, a[0].y - F.y) - Math.hypot(c[0].x - F.x, c[0].y - F.y));
      for (let i = 0; i < 3; i++) { try { CharView.unlockPort(); } catch (e) {} }
      const mk = (id, k, tier, port) => { const [n, i] = free[k]; return { id, node: i, spot: n.spot.id, type: n.type, name: 'old ' + id, tier, stand: 'drill', coal: 77, hop: 40, acc: 0.5, port, len: 120, t: S.gameTime, yaw: 0, pitch: -30 * Math.PI / 180, sx: n.x + 20, sy: n.y }; };
      const a = mk('d90', 0, 'onyx', 'p0'), c = mk('d91', 1, 'bronze', null); CharView.plugPort('p0', 'lumen', 'to'); D.list.push(a, c);
      const DS = Explore.dropState(); CharView.plugPort('p1', 'bronze', 'to'); DS.list.push({ id: 'k90', port: 'p1', len: 120, name: 'old drop', x: F.x + 300, y: F.y + 300 });
      const sl = LumenCircle.slots().find((s) => !s.locked) || LumenCircle.slots()[0]; LumenCircle.CFG.LINK && (S.lumenCircle = S.lumenCircle || { v: LumenCircle.CFG.V, open: {}, active: {}, task: {} }); S.lumenCircle.task[sl.id] = 'drill:d90'; S.lumenCircle.active[sl.id] = true;
      delete S.drillV7; const bag = (id) => Craft.get('bag', id) + Craft.get('vault', id), teth = Object.keys(Craft.ITEMS).filter((id) => Craft.ITEMS[id].kind === 'teth'), tb = {}; for (const id of teth) tb[id] = Craft.get('bag', id);
      const vore = (ty) => Craft.get('vault', 'ore:' + ty) + bag('ore:' + ty);
      const snap = { onyx: bag('bit:onyx'), bronze: bag('bit:bronze'), stand: bag('stand:drill'), ore: { [a.type]: 0, [c.type]: 0 }, coal: S.res.coal || 0, tb, vb: Craft.get('vault', 'tether:bronze'), slot: sl.id, types: [a.type, c.type] };
      snap.ore[a.type] = vore(a.type); if (c.type !== a.type) snap.ore[c.type] = vore(c.type);
      save(); return snap; });
    // 2) reload: the migration runs once on load
    await boot();
    const r = await p.evaluate((pre) => { const D = Explore.drillState(), M = S.drillV7, bag = (id) => Craft.get('bag', id) + Craft.get('vault', id), hs = CharView.homeState();
      const field = Explore.fieldDrills(D), oreGot = {}; for (const t of new Set(pre.types)) oreGot[t] = (Craft.get('vault', 'ore:' + t) + bag('ore:' + t)) - pre.ore[t];
      let cords = 0; M3.scene.traverse((o) => { if (o.userData && Array.isArray(o.userData.cords)) cords += o.userData.cords.length; });
      const teth = {}; for (const id in pre.tb) teth[id] = Craft.get('bag', id); const ropeOnHer = !!(CharView.rig && CharView.rig.built && CharView.rig.built.rope);
      return { M, field: field.length, camp: D.list.some((d) => d.camp), onyx: bag('bit:onyx') - pre.onyx, bronze: bag('bit:bronze') - pre.bronze, stand: (S.backpack && S.backpack['stand:drill']) || 0, standItem: !!(Craft.ITEMS && Craft.ITEMS['stand:drill']), oreGot, coal: (S.res.coal || 0) - pre.coal,
        ports: Object.keys(hs.ports), drops: Explore.dropState().list.length, vb: Craft.get('vault', 'tether:bronze') - pre.vb, link: S.lumenCircle && S.lumenCircle.task[pre.slot] || null, routes: Explore.tetherRoutes().length,
        tl: Explore.tetherList().filter((t) => t.kind === 'drill' || t.kind === 'drop').length, cords, teth, tethItems: Object.keys(Craft.ITEMS).filter((id) => Craft.ITEMS[id].kind === 'teth').length, ropeOnHer, cfg: FieldDrill.CFG.FIELD_TETHERS }; }, pre);
    console.log(JSON.stringify(r));
    ok(r.M && r.M.pulled === 2 && r.field === 0 && r.camp, `the migration ran once and pulled both old field drills (pulled ${r.M && r.M.pulled}, field drills left ${r.field}; the Hanging Camp drill stays: ${r.camp})`);
    ok(r.onyx === 1 && r.bronze === 1 && r.stand === 0 && !r.standItem, `their bits came back and no Drill Stand remains (onyx +${r.onyx}, bronze +${r.bronze}, stands ${r.stand}, item ${r.standItem})`);
    ok(Object.values(r.oreGot).reduce((a, c) => a + c, 0) >= 80, `the hopper ore went to the vault (40 + 40, plus any settled offline ore): ${JSON.stringify(r.oreGot)}`);
    ok(r.M.coal >= 150, `the coal left in their tanks went to the vault coal (${r.M.coal} of 154; a wired drill may burn a little while its offline time is settled)`);
    ok(!r.ports.includes('p0') && !r.ports.includes('p1'), `the old drill and drop tether ports are unplugged (ports now ${JSON.stringify(r.ports)})`);
    ok(r.drops === 0 && r.vb >= 120 && r.M.drops === 1, `the drop tether was taken up and its 120 m went back to the vault (bronze coil +${r.vb})`);
    ok(r.link === null, `the Lumen Circle slot linked to a pulled drill was cleared (${r.link})`);
    ok(r.cfg === false && r.routes === 0 && r.tl === 0 && r.cords === 0, `no field tethers: no map door cords (${r.cords}), nothing to tap (${r.routes}), no drill / drop tethers listed (${r.tl})`);
    ok(r.tethItems > 0 && Object.keys(r.teth).every((id) => r.teth[id] === pre.tb[id]), `the inventory tethers are still there and unchanged (${r.tethItems} tether items; bag ${JSON.stringify(r.teth)})`);
    // 3) a new deploy builds the v7 drill; no wiring, no new drop tethers; a Lumen link to it clears when it is picked up
    const n = await p.evaluate(() => { const T = []; window.toast = (m) => T.push(m); const D = Explore.drillState(), N = Explore.ORE.nodes, F = Explore.ledgeFront();
      // (t860u) deploy must work with zero stands; clear any leftover count and do not add stand:drill
      if (S.backpack) delete S.backpack['stand:drill']; Craft.add('bag', 'bit:onyx', 1); if (typeof Skills !== 'undefined') Skills.slotsUnlocked = () => 99;
      const used = new Set(D.list.map((d) => d.node)), cand = N.filter((q, i) => !q.cliff && !used.has(i) && Explore.oreStand(q)).sort((a, c) => Math.hypot(a.x - F.x, a.y - F.y) - Math.hypot(c.x - F.x, c.y - F.y));
      let d = null; for (const q of cand) { d = Explore.drillDeploy(q, { bit: 'onyx' }); if (d) break; } if (!d) return { err: 'no deploy ' + T.join('|') };
      Explore.enter(d.sx + Explore.WS * 2, d.sy + Explore.WS * 2); for (let i = 0; i < 6; i++) Explore.tick(1 / 30);
      const m = Explore.DRILL.meshes.get(d.id), u = m && m.userData, V = (x, y, z) => new THREE.Vector3(x, y, z); if (!u) return { err: 'no mesh' }; m.updateMatrixWorld(true);
      const tip = u.bit.localToWorld(V(0, 0, 0)), back = u.bit.localToWorld(V(0, 0, FieldDrill.CFG.LEN)), ax = back.clone().sub(tip).normalize(), hn = V(0, 0, 1).transformDirection(u.halo.matrixWorld), hz = u.halo.position.z + FieldDrill.CFG.BURY;
      let stand = false, names = []; m.traverse((o) => { if (/stand|port|tether/i.test(o.name || '')) stand = true; if (o.name) names.push(o.name); });
      const wire = Explore.drillWire(d, true), drop = Explore.dropCreate(); const sl = LumenCircle.slots().find((s) => !s.locked) || LumenCircle.slots()[0]; const linked = LumenCircle.link(sl.id, d.id), linkOf = LumenCircle.linkOf(sl.id);
      LumenCircle.tickMap(1 / 30); Explore.tick(1 / 30);
      const floats = []; M3.scene.traverse((o) => { const n2 = o.name || ''; if (/^lumenSigilMap:/.test(n2) && o.visible) floats.push(n2); });
      const pr = Explore.DRILL.prompts && Explore.DRILL.prompts.get(d.id);
      const noLab = !(pr && pr.lab && pr.lab.visible), noStandItem = !Craft.ITEMS['stand:drill'] && !Object.keys(Craft.ITEMS).some((id) => (Craft.ITEMS[id].name || '') === 'Drill Stand');
      const st = FieldDrill.stats(m); const picked = Explore.drillPickUp(d) !== false; LumenCircle.sync(true);
      return { noLab, noStandItem, floats, standsLeft: (S.backpack && S.backpack['stand:drill']) || 0, v7: !!u.v7 && d.v7 === 1, bit: !!m.getObjectByName('drillV7Bit'), halo: !!u.halo && u.halo.material.transparent && u.halo.material.depthWrite === false, stand, names, pitch: +(Math.asin(ax.y) * 180 / Math.PI).toFixed(2), coplanar: +Math.abs(hn.dot(ax)).toFixed(4), haloAtBack: +(hz / FieldDrill.CFG.LEN).toFixed(3),
        buried: +((Explore.surfH(tip.x, tip.z) - tip.y) / Explore.WS).toFixed(3), crater: (() => { const c = m.getObjectByName('crater'), w = c && c.getWorldPosition(V(0, 0, 0)); return c ? { vis: c.visible, dy: +((w.y - Explore.surfH(w.x, w.z)) / Explore.WS).toFixed(3) } : null; })(),
        haloLow: (() => { const H = FieldDrill.CFG.HALO, c = u.halo.getWorldPosition(V(0, 0, 0)), dn = V(0, 1, 0).projectOnPlane(hn).normalize(); return +((c.y - dn.y * H.rOut * Explore.WS - Explore.surfH(c.x, c.z)) / Explore.WS).toFixed(3); })(), chips: !!m.getObjectByName('chips'), buryWant: +(FieldDrill.CFG.BURY * Math.sin(FieldDrill.CFG.PITCH_DEG * Math.PI / 180)).toFixed(3), runePlain: (() => { const R = FieldDrill.build('rune', 0x8899aa), mats = []; R.userData.bit.traverse((o) => { if (o.isMesh) mats.push(o.material); }); const band = R.userData.bit.getObjectByName('drillV7Bands'), m = band && band.material; return { noGlyph: mats.every((q) => !q.map), band: !!band, unlit: !!(m && m.isMeshBasicMaterial && m.toneMapped === false), col: FieldDrill.CFG.TIERS.rune.bands.col }; })(), wire, drop: drop && drop.err, linked, linkOf, after: LumenCircle.linkOf(sl.id), picked, st, gone: !Explore.DRILL.meshes.get(d.id) }; });
    console.log(JSON.stringify(n));
    ok(n.v7 && n.bit && n.halo && !n.stand, `a new deploy builds the v7 drill: the grooved bit with its cap and the see-through halo, no stand / port / tether (${JSON.stringify(n.names)})`);
    ok(Math.abs(n.pitch - DRILL_CFG_PITCH()) < 0.5 && n.pitch >= 35 && n.pitch <= 38, `pitched ${n.pitch}° into the ground (sheet 35-38°)`);
    ok(n.coplanar > 0.999 && n.haloAtBack > 0.95, `the halo is coplanar with the back cap (normal·axis ${n.coplanar}, at ${n.haloAtBack} of the length)`);
    ok(n.buried > n.buryWant * 0.6 && n.buried < n.buryWant * 1.6, `its tip is in the ground by the configured depth (${n.buried} m below the visible surface, FieldDrill.CFG.BURY gives ${n.buryWant} m)`);
    ok(n.runePlain && n.runePlain.noGlyph && n.runePlain.band && n.runePlain.unlit && n.runePlain.col === 0xa070ff, `the rune bit has no glyph texture; its bands are solid glowing lavender (${JSON.stringify(n.runePlain)})`);
    ok(n.crater && n.crater.vis && Math.abs(n.crater.dy) < 0.02 && n.chips, `a crater ring sits on the visible ground at the entry (${JSON.stringify(n.crater)}) and chips fly from it while drilling`);
    ok(n.haloLow > 0.1, `the halo floats clear of the ground (lowest point ${n.haloLow} m up)`);
    ok(n.wire === false && n.drop === 'retired', `it cannot be wired to the Ledge door (${n.wire}) and no drop tether can be laid (${n.drop})`);
    ok(n.linked && n.linkOf && n.picked && n.gone && n.after === null, `a Lumen slot links to the field drill (${n.linkOf}) and clears when the drill is picked up (${n.after})`);
    ok(n.st && n.st.meshes <= 6, `cheap: ${n.st && n.st.meshes} draw objects, ${n.st && n.st.tris} triangles per drill`);
    ok(n.noStandItem && n.standsLeft === 0, `no item named Drill Stand, and none in the bag (${JSON.stringify({ item: n.noStandItem, bag: n.standsLeft })})`);
    ok(n.noLab && !(n.floats && n.floats.length), `no floating Drill chip or Lumen circle above the placed drill (lab hidden, sigils ${JSON.stringify(n.floats)})`);
    ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  } catch (e) { ok(false, 'threw: ' + e.message); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0); })();
function DRILL_CFG_PITCH() { return 38; }
