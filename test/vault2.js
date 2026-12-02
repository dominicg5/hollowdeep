// Item vault tetherglow v2 (Dominic via Art, 1 Dec 2026): no braided tethers in the Ledge or on the map door; the vault hatch is a lumen port with a strong teal glow in the hole (t878u), the original 16-glyph ring, and one drill-style halo under those symbols (t881u). t885u: no handles; the symbols and halo glow slightly.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://127.0.0.1:18620/index.html';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForTimeout(800);
  if (await p.isVisible('#modal:not(.hidden)')) await p.click('#modal [data-act=close]', { timeout: 120000, force: true });
  await p.waitForFunction(() => typeof ART !== 'undefined' && ART.ready, null, { timeout: 120000 });
  await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('nav#tabs [data-tab=home]').click());
  await p.waitForFunction(() => typeof CharView !== 'undefined' && CharView.HM && CharView.HM.vault, null, { timeout: 120000 });
  await p.waitForTimeout(400);

  const r = await p.evaluate(() => {
    const C = CharView, H = C.HM;
    C.st.paused = true;
    C.setHomeMode('in');
    // start from a clean door, then plug the main port (gameplay still works)
    const hs = C.homeState();
    hs.ports = {}; hs.open = 8; hs.tv = 2;
    const plugged = C.plugPort('c', { grade: 'lumen', dir: 'to' }, { grade: 'lumen', dir: 'from' });
    C.refreshPorts();
    C.sim(1 / 30, 8);
    const vp = H.vaultPort || {};
    let runeN = 0, runeR = 0, runeSz = 0, runeZ = 0, runeKids = vp.runes ? vp.runes.children.length : 0, handleN = 0, hingeN = 0, runeOp = 0;
    H.vault.traverse((o) => {
      if (!o.isMesh) return;
      if (o.userData && o.userData.rune != null) { runeN++; runeR = Math.hypot(o.position.x, o.position.y); runeZ = o.position.z; runeOp = o.material.opacity; if (o.geometry.parameters && o.geometry.parameters.width) runeSz = o.geometry.parameters.width; }
      const p = o.position; // the old lever, boss, bracket and pull-ring sat at x 0.6..0.7
      if (p.x > 0.55 && p.x < 0.75 && Math.abs(p.y) < 0.35 && p.z > 0.15) handleN++;
      if (p.x < -0.78 && Math.abs(Math.abs(p.y) - 0.36) < 0.02) hingeN++;
    });
    const add = (m) => !!m && m.material.blending === THREE.AdditiveBlending;
    const rh = vp.runeHalo, rpg = rh && rh.geometry && rh.geometry.parameters, rhm = rh && rh.material;
    const runeHalo = { ok: !!rh, kind: rh && rh.geometry && rh.geometry.type, blend: rhm && rhm.blending, col: rhm && rhm.color && rhm.color.getHex(), inner: rpg ? rpg.innerRadius : 0, outer: rpg ? rpg.outerRadius : 0, z: rh ? rh.position.z : 0, name: rh && rh.name };
    const extras = !!(vp.haloRing || vp.haloGlow || vp.haloWash || vp.haloLine);
    const halo = { hole: !!(vp.hole && vp.hole.core && vp.hole.bloom && vp.hole.tint), holeAdd: !!(vp.hole && add(vp.hole.core) && add(vp.hole.bloom)) };
    const op0 = vp.hole ? vp.hole.bloom.material.opacity : 0; C.sim(1 / 30, 20); const op1 = vp.hole ? vp.hole.bloom.material.opacity : 0; C.sim(1 / 30, 25); const op2 = vp.hole ? vp.hole.bloom.material.opacity : 0;
    const glowOpMin = vp.hole ? Math.min(op0, op1, op2) : 0, glowPulses = Math.max(op0, op1, op2) - Math.min(op0, op1, op2) > 0.01;
    const skillBraid = H.g && H.g.getObjectByName('skillBraid');
    let skillTubes = 0; if (skillBraid) skillBraid.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.type === 'TubeGeometry') skillTubes++; });
    const mapCords = (C.HM.door && 0) || 0;
    let mapDoorCords = 0;
    if (typeof C.makeLedgeDoorSet === 'function') {
      const set = C.makeLedgeDoorSet();
      const dr = set.userData.ports ? set : set.children.find((c) => c.userData && c.userData.ports);
      mapDoorCords = dr && dr.userData.cords ? dr.userData.cords.length : 0;
    }
    const glowOn = !!(H.door && H.door.userData.ports.c && H.door.userData.ports.c.userData.glow && H.door.userData.ports.c.userData.glow.visible);
    return {
      ROOM_BRAIDS: C.ROOM_BRAIDS,
      plugged, portC: !!C.homeState().ports.c,
      cords: (H.cordList || []).length,
      ext: (H.cordList || []).filter((c) => c.userData.ext).length,
      inside: (H.cordList || []).filter((c) => c.userData.inside).length,
      fibres: (H.fibres || []).length,
      weave: !!(H.weave && H.weave.children && H.weave.children.length),
      mainCord: !!H.mainCord, mainOut: !!H.mainOut, bigBraid: !!H.bigBraid,
      vault: !!H.vault, globe: !!H.globe, table: !!H.table,
      vaultPort: !!vp.bore && !!vp.rim,
      runeN, runeR, runeSz, runeZ, runeKids, runeOp, handleN, hingeN, runeHalo, extras, halo, glowOpMin, glowPulses,
      rackRope: !!H.rackRope,
      skillTubes, mapDoorCords, glowOn,
      cordsGroup: H.cords ? H.cords.children.length : -1
    };
  });
  console.log(JSON.stringify(r));
  ok(r.ROOM_BRAIDS === false, 'ROOM_BRAIDS is off');
  ok(r.plugged && r.portC, 'the main door port still plugs in (gameplay / Tether Orb state)');
  ok(r.cords === 0 && r.ext === 0 && r.inside === 0 && r.cordsGroup === 0, 'no interior or exterior braided cords are drawn (' + r.cords + ' in cordList)');
  ok(!r.mainCord && !r.mainOut && !r.bigBraid && r.fibres === 0 && !r.weave, 'no door-to-orb, orb-to-vault, or globe-weave braids');
  ok(r.vault && r.globe && r.table, 'the vault hatch, globe and table are still in the room');
  ok(r.vaultPort && r.runeN === 16 && r.runeKids === 16, 'the original 16-glyph rune ring is on the door, no underlays (runes=' + r.runeN + ', children=' + r.runeKids + ')');
  ok(Math.abs(r.runeR - 0.405) < 0.001 && Math.abs(r.runeSz - 0.09) < 0.001 && Math.abs(r.runeZ - 0.198) < 0.001, 'the symbols keep the same glyphs, size and place: r=0.405, size 0.09, z=0.198 (r=' + r.runeR + ', sz=' + r.runeSz + ', z=' + r.runeZ + ')');
  ok(r.runeOp >= 0.95, 'the symbols glow slightly (opacity ' + r.runeOp + ')');
  ok(r.handleN === 0, 'the vault door has no latch / pull handles or brackets (handle parts=' + r.handleN + ')');
  ok(r.hingeN >= 2, 'the hinges on the left are still there (hinge parts=' + r.hingeN + ')');
  ok(r.runeHalo.ok && r.runeHalo.kind === 'RingGeometry' && r.runeHalo.blend === 1 && r.runeHalo.col === 0x5ff4ee, 'one drill-style halo (RingGeometry, normal blend, slightly brighter teal 0x5ff4ee) sits under the symbols (' + JSON.stringify(r.runeHalo) + ')');
  ok(r.runeHalo.inner < 0.405 && r.runeHalo.outer > 0.405 && r.runeHalo.z < r.runeZ, 'the halo band is under the symbol ring (inner=' + r.runeHalo.inner.toFixed(3) + ', outer=' + r.runeHalo.outer.toFixed(3) + ', z=' + r.runeHalo.z + ' < rune z ' + r.runeZ + ')');
  ok(!r.extras, 'no extra soft door halo, wall wash, or frame line');
  ok(r.halo.hole && r.halo.holeAdd && r.glowOpMin >= 0.4, 'the hole glows with the Lumen Circle recipe: teal tint + additive bloom + additive core (bloom min opacity ' + r.glowOpMin.toFixed(2) + ')');
  ok(r.glowPulses, 'the hole glow pulses like the Lumen Circle glow')
  ok(!r.rackRope, 'the smithing rack no longer hangs a coiled Ledge Tether');
  ok(r.skillTubes === 0, 'the Skill Tree-to-orb crystal braid is not drawn (tubes=' + r.skillTubes + ')');
  ok(r.mapDoorCords === 0, 'the map-door set draws no braided stubs (cords=' + r.mapDoorCords + ')');
  ok(r.glowOn, 'the door centre port keeps its glow when a tether is plugged (no rope, the socket stays lit)');
  const serious = errs.filter((e) => !/ResizeObserver|ffmpeg|AbortError/i.test(e));
  ok(serious.length === 0, 'no page errors (' + serious.slice(0, 2).join(' | ') + ')');
  await b.close();
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
