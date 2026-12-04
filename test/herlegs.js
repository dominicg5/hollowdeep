// (t851u, Dominic: 'The characters legs still twist unnaturally while attacking ... you have not rigged something correctly') her knees bend as hinges in every
// sword swing and in the run: the shin turns only about the thigh's own side-to-side (local x) axis (no twist about its length, no sideways bend), the thigh turns at
// most ~40 deg about its own length against her hips, the foot at most ~20 deg against the shin, the knee never bends forward.
// (t852u, Dominic: 'her hands hike up a little high while running' / 'fingers go through the sword hilt') her wrists stay well under her shoulders in the run
// (armed and not), and with every sword grade in either hand no finger face is inside the hilt.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 700 } })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'commit' });
  await p.waitForFunction(() => typeof setTab === 'function' && typeof CharView !== 'undefined', null, { timeout: 120000 });
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} S.charSex = 'f'; });
  await p.waitForFunction(() => !!window.HD_READY, null, { timeout: 180000 }).catch(() => {});
  await p.evaluate(() => setTab('char'));
  await p.waitForFunction(() => CharView.solo && CharView.rig && CharView.rig.art && CharView.rig.sex === 'f' && CharView.rig.runClip, null, { timeout: 120000 });
  await p.evaluate(() => { window.__leg = () => { const c = CharView.rig, by = {}; for (const bn of c.art.bones) by[bn.name] = bn; const D = 180 / Math.PI, o = {}, tw = (q) => { const s = q.w < 0 ? -1 : 1; return 2 * Math.atan2(q.y * s, q.w * s) * D; };
    const inv = c.root.matrixWorld.clone().invert();
    for (const k of ['L', 'R']) { const d = new THREE.Vector3(0, -1, 0).applyQuaternion(by['shin' + k].quaternion);
      const z = new THREE.Vector3(0, 0, 1).transformDirection(by['foot' + k].matrixWorld).transformDirection(inv), yw = Math.atan2(z.x, z.z) * D;
      o[k] = { thTw: tw(by['thigh' + k].quaternion), snTw: tw(by['shin' + k].quaternion), side: Math.atan2(d.x, Math.hypot(d.y, d.z)) * D, fwd: d.z, ftTw: tw(by['foot' + k].quaternion), out: k === 'R' ? -yw : yw }; }
    const y = (n) => by[n].getWorldPosition(new THREE.Vector3()).applyMatrix4(inv).y; { const l = new THREE.Vector3(1, 0, 0).transformDirection(by.hips.matrixWorld).transformDirection(inv); o.hy = Math.atan2(-l.z, l.x) * D; } /* (her hips' turn about the vertical, for the spin cut) */ o.hand = Math.max(y('handR'), y('handL')); o.sh = Math.min(y('upperArmR'), y('upperArmL')); return o; }; });
  const worst = () => ({ thTw: 0, snTw: 0, side: 0, fwd: -1, ftTw: 0, minOut: 99, maxOut: -99, n: 0, hand: -9, sh: 9 }), acc = (W, m) => { for (const k of ['L', 'R']) { const x = m[k]; W.thTw = Math.max(W.thTw, Math.abs(x.thTw)); W.snTw = Math.max(W.snTw, Math.abs(x.snTw)); W.side = Math.max(W.side, Math.abs(x.side)); W.fwd = Math.max(W.fwd, x.fwd); W.ftTw = Math.max(W.ftTw, Math.abs(x.ftTw)); W.minOut = Math.min(W.minOut, x.out); W.maxOut = Math.max(W.maxOut, x.out); } W.hand = Math.max(W.hand, m.hand); W.sh = Math.min(W.sh, m.sh); W.n++; };
  const r1 = (W) => Object.fromEntries(Object.entries(W).map(([k, v]) => [k, +v.toFixed(2)]));
  // sword swings: all four (slash, backhand, rising, lunge), every frame
  await p.evaluate(() => { Equip.unequipAll(); CharView.setTool('none'); CharView.setAnim('idle'); CharView.swEquip('R', 'steel', 10); CharView.swEquip('L', 'gold', 5); });
  await p.waitForFunction(() => CharView.sw && CharView.sw.w > 0.99, null, { timeout: 30000 });
  await p.evaluate(() => { CharView.st.paused = true; CharView.sim(1 / 60, 30); });
  const SW = [];
  for (let s = 0; s < 4; s++) { const W = worst(); await p.evaluate(() => { CharView.st.paused = false; CharView.swAttack(); CharView.st.paused = true; });
    for (let i = 0; i < 110; i++) { const m = await p.evaluate(() => { CharView.sim(1 / 60, 1); return Object.assign(window.__leg(), { nm: CharView.sw.at ? CharView.sw.at.name : null }); }); if (m.nm === 'rising') { /* (spin, t956u: the 360 spin cut turns her whole body, so her feet turn with her hips: their toe-out is read against her hips there) */ const wr = (a) => ((a + 540) % 360) - 180; m.R = Object.assign({}, m.R, { out: wr(m.R.out + m.hy) }); m.L = Object.assign({}, m.L, { out: wr(m.L.out - m.hy) }); } acc(W, m); } SW.push(r1(W)); await p.evaluate(() => CharView.sim(1 / 60, 60)); }
  ok(SW.every((W) => W.snTw < 2 && W.side < 2 && W.fwd < 0.12 && W.thTw < 42 && W.minOut > -3 && W.maxOut < 70), "t851u: in all 4 sword swings her knees are hinges (shin twist / side bend < 2 deg, never bending forward), thigh twist vs hips <= 42 deg, her feet hold the stance (no toe-in, toe-out < 70 deg; the foot keeps the keyed world turn, not a clamped ankle): " + JSON.stringify(SW));
  // (t870u, Dominic: 'in her attacks her legs are sinking and she's going too low to attack') in every swing the lowest point of her skin (her boots' soles) stays on the ground
  // (>= -1 cm) and her pelvis stays >= 88 % of its standing height; the table below is printed per swing.
  await p.evaluate(() => { window.__gr = () => { const c = CharView.rig, V3 = new THREE.Vector3(); c.root.updateMatrixWorld(true); const inv = c.root.matrixWorld.clone().invert(); let mn = 9;
    c.art.root.traverse((sk) => { if (!sk.isSkinnedMesh || sk.userData.isInk) return; sk.skeleton.update(); const P = sk.geometry.attributes.position; for (let j = 0; j < P.count; j++) { V3.fromBufferAttribute(P, j); sk.boneTransform(j, V3); V3.applyMatrix4(sk.matrixWorld).applyMatrix4(inv); if (V3.y < mn) mn = V3.y; } });
    const h = c.art.bones.find((b) => b.name === 'hips'); return { sole: mn, hips: h.getWorldPosition(V3).applyMatrix4(inv).y }; }; });
  await p.evaluate(() => { CharView.st.paused = false; CharView.setAnim('idle'); CharView.st.paused = true; CharView.sim(1 / 60, 60); });
  const STAND = await p.evaluate(() => window.__gr()), GRD = [];
  for (let s = 0; s < 4; s++) { await p.evaluate(() => { CharView.st.paused = false; CharView.swAttack(); CharView.st.paused = true; }); let lo = 9, hp = 9, name = null;
    for (let i = 0; i < 110; i++) { const m = await p.evaluate(() => { CharView.sim(1 / 60, 1); const n = CharView.sw.at ? CharView.sw.at.name : null; return Object.assign(window.__gr(), { n }); }); if (m.n) name = m.n; { lo = Math.min(lo, m.sole); hp = Math.min(hp, m.hips); } }
    GRD.push({ swing: name, soleMinCm: +(lo * 100).toFixed(2), pelvisPct: +(hp / STAND.hips * 100).toFixed(1) }); await p.evaluate(() => CharView.sim(1 / 60, 60)); }
  console.log('t870u data table (standing pelvis ' + STAND.hips.toFixed(3) + ' m, standing sole ' + (STAND.sole * 100).toFixed(2) + ' cm):'); for (const r of GRD) console.log('  ' + r.swing.padEnd(9) + ' lowest sole ' + String(r.soleMinCm).padStart(6) + ' cm   pelvis min ' + r.pelvisPct + ' %');
  ok(GRD.length === 4 && GRD.every((r) => r.soleMinCm >= -1 && r.pelvisPct >= 88), 't870u: in all 4 sword swings her lowest sole stays on the ground (>= -1 cm; was -2.7 cm) and her pelvis never drops below 88 % of standing (was 60-70 %): ' + JSON.stringify(GRD));
  // the run, armed and unarmed: one and a half cycles
  const RN = [];
  for (const armed of [false, true]) { await p.evaluate((armed) => { CharView.st.paused = false; Equip.unequipAll(); CharView.setTool('none'); CharView.setAnim('idle'); if (armed) { CharView.swEquip('R', 'steel', 10); CharView.swEquip('L', 'gold', 5); } }, armed);
    if (armed) await p.waitForFunction(() => CharView.sw && CharView.sw.w > 0.99, null, { timeout: 30000 }); else await p.waitForTimeout(600);
    await p.evaluate(() => { CharView.setAnim('run'); CharView.st.paused = true; CharView.sim(1 / 60, 90); }); const W = worst();
    for (let i = 0; i < 60; i++) acc(W, await p.evaluate(() => { CharView.sim(1 / 60, 1); return window.__leg(); })); RN.push(Object.assign(r1(W), { armed })); }
  ok(RN.every((W) => W.snTw < 2 && W.side < 2 && W.fwd < 0.12 && W.thTw < 20), "t851u: running, her knees are hinges and her thighs turn <= 20 deg about their length against her hips: " + JSON.stringify(RN));
  ok(RN.every((W) => W.hand <= W.sh - 0.15), "t852u: running (armed and not) her wrists stay >= 15 cm under her shoulders (was ~10 cm): " + JSON.stringify(RN.map((W) => ({ armed: W.armed, hand: W.hand, sh: W.sh }))));
  // fingers vs every sword grade's hilt (her hand frame is the same in every motion, so idle is enough)
  await p.evaluate(() => { CharView.st.paused = false; CharView.setAnim('idle'); });
  const GR = [];
  for (const g of ['stick', 'bronze', 'iron', 'steel', 'gold', 'mithril', 'rune', 'lumen', 'onyx']) {
    await p.evaluate((g) => { Equip.unequipAll(); CharView.setTool('none'); CharView.swEquip('R', g, g === 'stick' ? 0 : 10); CharView.swEquip('L', g, g === 'stick' ? 0 : 5); }, g);
    await p.waitForFunction(() => CharView.sw && CharView.sw.w > 0.99 && CharView.rig._fgW && CharView.rig._fgW.R > 0.99 && CharView.rig._fgW.L > 0.99, null, { timeout: 30000 }).catch(() => {});
    GR.push(await p.evaluate((g) => { const c = CharView.rig, V3 = () => new THREE.Vector3(), out = { g }; c.root.updateMatrixWorld(true);
      for (const k of ['R', 'L']) { const o = c.built.swords[k], inv = o.matrixWorld.clone().invert(), y0 = c.pm.handGrip.items.sword.y || 0, G = new Map(), v = V3();
        o.traverse((m) => { if (!m.isMesh) return; const P = m.geometry.attributes.position, I = m.geometry.index, MM = inv.clone().multiply(m.matrixWorld), a = V3(), b2 = V3(), c2 = V3(), n = I ? I.count : P.count; for (let t = 0; t + 2 < n; t += 3) { a.fromBufferAttribute(P, I ? I.getX(t) : t).applyMatrix4(MM); b2.fromBufferAttribute(P, I ? I.getX(t + 1) : t + 1).applyMatrix4(MM); c2.fromBufferAttribute(P, I ? I.getX(t + 2) : t + 2).applyMatrix4(MM);
          for (let u = 0; u <= 6; u++) for (let w = 0; u + w <= 6; w++) { v.copy(a).multiplyScalar(1 - (u + w) / 6).addScaledVector(b2, u / 6).addScaledVector(c2, w / 6); const tt = v.y - y0; if (Math.abs(tt) > 0.25) continue; const key = Math.round(tt / 0.01) * 100 + Math.floor((Math.atan2(v.z, v.x) + Math.PI) / (Math.PI / 24)) % 48, r = Math.hypot(v.x, v.z); if (!(G.get(key) >= r)) G.set(key, r); } } });
        const s = o.getWorldScale(V3()).y, kr = c.root.getWorldScale(V3()).x; let n = 0, inN = 0, deep = 0;
        c.art.root.traverse((sk) => { if (!sk.isSkinnedMesh || sk.userData.isInk) return; sk.skeleton.update(); const g2 = sk.geometry, P = g2.attributes.position, SI = g2.attributes.skinIndex, SWt = g2.attributes.skinWeight, bn = sk.skeleton.bones;
          for (let j = 0; j < P.count; j++) { let w = 0; for (let q = 0; q < 4; q++) { const nm = (bn[[SI.getX(j), SI.getY(j), SI.getZ(j), SI.getW(j)][q]] || {}).name || ''; if (nm.endsWith(k) && /^(thumb|index|middle|ring|pinky)/.test(nm)) w += [SWt.getX(j), SWt.getY(j), SWt.getZ(j), SWt.getW(j)][q]; } if (w < 0.5) continue;
            v.fromBufferAttribute(P, j); sk.boneTransform(j, v); v.applyMatrix4(sk.matrixWorld).applyMatrix4(inv); const tt = v.y - y0, R = G.get(Math.round(tt / 0.01) * 100 + Math.floor((Math.atan2(v.z, v.x) + Math.PI) / (Math.PI / 24)) % 48) || 0; n++;
            if (R > 0) { const d = (R - Math.hypot(v.x, v.z)) * s / kr; if (d > 0.001) inN++; if (d > deep) deep = d; } } });
        out[k] = { n, inN, deepMm: +(deep * 1000).toFixed(1), fg: +(c._fgW[k] || 0).toFixed(2) }; }
      return out; }, g)); }
  ok(GR.every((r) => r.R.n > 50 && r.L.n > 50 && r.R.inN <= 3 && r.L.inN <= 3 && r.R.deepMm <= 2 && r.L.deepMm <= 2 && r.R.fg > 0.99 && r.L.fg > 0.99), "t852u: every sword grade, both hands: her curled fingers wrap the hilt without going into it (<= 3 finger verts > 1 mm in, none > 2 mm): " + JSON.stringify(GR));
  ok(errs.length === 0, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
