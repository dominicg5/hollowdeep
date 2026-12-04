// (spin, Dominic t956u: 'one of the attacks she's supposed to spin in a circle but she never does') the 'rising' sword swing is authored as a 360 spin cut: her whole body (hips, chest,
// head) turns a full circle about the vertical and she ends facing where she started, with the swords following her hands. She pivots on one foot (planted, no slide, turning with
// her hips), the other lifts, orbits round it and lands back in her stance; every frame's yaw step is smooth (the old +-90 deg cap snapped her from +90 to -90 in one frame).
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 700 } })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'commit' });
  await p.waitForFunction(() => typeof setTab === 'function' && typeof CharView !== 'undefined', null, { timeout: 120000 });
  await p.waitForFunction(() => typeof S !== 'undefined' && S, null, { timeout: 120000 });
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} S.charSex = 'f'; });
  await p.waitForFunction(() => !!window.HD_READY, null, { timeout: 180000 }).catch(() => {});
  await p.evaluate(() => setTab('char'));
  await p.waitForFunction(() => CharView.solo && CharView.rig && CharView.rig.art && CharView.rig.sex === 'f' && CharView.rig.runClip, null, { timeout: 120000 });
  await p.evaluate(() => { window.__sp = () => { const c = CharView.rig, by = {}; for (const bn of c.art.bones) by[bn.name] = bn; c.root.updateMatrixWorld(true); const inv = c.root.matrixWorld.clone().invert(), D = 180 / Math.PI;
    const yaw = (n) => { const l = new THREE.Vector3(1, 0, 0).transformDirection(by[n].matrixWorld).transformDirection(inv); return Math.atan2(-l.z, l.x) * D; }; /* (her facing about the vertical, from her left axis: bending forward does not move it, where her forward axis points at the floor once she is bent over) */
    const pos = (n) => by[n].getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
    const o = { name: CharView.sw.at ? CharView.sw.at.name : null, t: CharView.sw.at ? CharView.sw.at.t : null, hips: yaw('hips'), chest: yaw('chest'), head: yaw('head') };
    for (const k of ['L', 'R']) { const a = pos('foot' + k); o['f' + k] = [a.x, a.y, a.z]; }
    const ys = []; for (const k of ['L', 'R']) { const z = new THREE.Vector3(0, 0, 1).transformDirection(by['foot' + k].matrixWorld).transformDirection(inv); ys.push(Math.atan2(z.x, z.z) * D); } o.fy = ys; return o; }; });
  const unw = (rows, key) => { let un = rows[0][key], pv = rows[0][key]; const out = [un]; for (let i = 1; i < rows.length; i++) { let d = rows[i][key] - pv; if (d > 180) d -= 360; if (d < -180) d += 360; un += d; pv = rows[i][key]; out.push(un); } return out; };
  for (const lead of ['R', 'L']) {
    await p.evaluate((lead) => { CharView.st.paused = false; Equip.unequipAll(); CharView.setTool('none'); CharView.setAnim('idle'); if (lead === 'R') CharView.swEquip('R', 'steel', 10); else CharView.swEquip('L', 'gold', 5); }, lead);
    await p.waitForFunction(() => CharView.sw && CharView.sw.w > 0.99, null, { timeout: 30000 });
    await p.evaluate(() => { CharView.st.paused = true; CharView.sim(1 / 60, 30); });
    let home = await p.evaluate(() => window.__sp());
    let rows = [];
    for (let s = 0; s < 4 && rows.length === 0; s++) { // press attack until the spin ('rising') starts; the other swings cycle through
      await p.evaluate(() => { CharView.st.paused = false; CharView.swAttack(); CharView.st.paused = true; });
      const nm = await p.evaluate(() => CharView.sw.at && CharView.sw.at.name);
      if (nm !== 'rising') { await p.evaluate(() => CharView.sim(1 / 60, 200)); continue; }
      for (let i = 0; i < 125; i++) { const r = await p.evaluate(() => { CharView.sim(1 / 60, 1); return window.__sp(); }); if (!r.name) break; rows.push(r); } }
    ok(rows.length > 100, lead + '-lead: the rising swing played (' + rows.length + ' frames)');
    const hy = home; home = Object.assign({}, home, { fL: rows[0].fL, fR: rows[0].fR }); /* (the swing's first frame: her feet in the table's idle stance, a couple of cm off the rig's own idle) */
    const H = unw(rows, 'hips'), C = unw(rows, 'chest'), Hd = unw(rows, 'head'), sgn = lead === 'R' ? 1 : -1;
    const span = (a) => sgn * (a[a.length - 1] === undefined ? 0 : Math.max(...a.map((x) => sgn * x)) - Math.min(...a.map((x) => sgn * x)));
    const hspan = Math.max(...H.map((x) => sgn * x)) - Math.min(...H.map((x) => sgn * x)), cspan = Math.max(...C.map((x) => sgn * x)) - Math.min(...C.map((x) => sgn * x)), dspan = Math.max(...Hd.map((x) => sgn * x)) - Math.min(...Hd.map((x) => sgn * x));
    console.log(lead + ' frames with a yaw step > 30 deg (t: hips/chest/head step): ' + H.slice(1).map((x, i) => [(i + 1) / 60, Math.abs(x - H[i]), Math.abs(C[i + 1] - C[i]), Math.abs(Hd[i + 1] - Hd[i])]).filter((r) => r[1] > 30 || r[2] > 30 || r[3] > 30).map((r) => r[0].toFixed(3) + ': ' + r.slice(1).map((v) => v.toFixed(0)).join('/')).join('  '));
    const step = (a) => Math.max(...a.slice(1).map((x, i) => Math.abs(x - a[i])));
    console.log(lead + ' yaw over the clip (hips / chest / head, unwrapped deg, every 6th frame): ' + [0, 6, 12, 18, 24, 30, 36, 42, 48, 60, 72, 90, 110].filter((i) => i < H.length).map((i) => (i / 60).toFixed(2) + 's ' + Math.round(H[i]) + '/' + Math.round(C[i]) + '/' + Math.round(Hd[i])).join('  '));
    ok(hspan >= 340 && cspan >= 340 && dspan >= 300, lead + '-lead: hips, chest and head all turn a full circle in the swing\'s own direction (spans ' + [hspan, cspan, dspan].map(Math.round).join(' / ') + ' deg)');
    ok(step(H) < 60 && step(C) < 60 && step(Hd) < 60, lead + '-lead: no snap - the largest one-frame yaw step is hips ' + step(H).toFixed(1) + ', chest ' + step(C).toFixed(1) + ', head ' + step(Hd).toFixed(1) + ' deg (the +-90 cap snapped 180 deg in a frame; the clip own fastest whip is about 35)');
    const last = rows[rows.length - 1]; const wrap = (a) => ((a + 540) % 360) - 180;
    ok(Math.abs(wrap(last.hips - home.hips)) < 6 && Math.abs(wrap(last.chest - home.chest)) < 6, lead + '-lead: she ends facing where she started (hips ' + wrap(last.hips - home.hips).toFixed(1) + ', chest ' + wrap(last.chest - home.chest).toFixed(1) + ' deg off)');
    const piv = lead === 'R' ? 'fL' : 'fR', fre = lead === 'R' ? 'fR' : 'fL', xz = (r, k) => [r[k][0], r[k][2]], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const pd = Math.max(...rows.map((r) => dist(xz(r, piv), xz(home, piv)))), lift = Math.max(...rows.map((r) => r[fre][1] - home[fre][1]));
    ok(pd < 0.012, lead + '-lead: the pivot foot stays planted (ankle moves at most ' + (pd * 100).toFixed(2) + ' cm)');
    ok(lift > 0.06, lead + '-lead: the other foot lifts off the floor to orbit (' + (lift * 100).toFixed(1) + ' cm)');
    // after it lands (back down within 3 mm of the idle ankle height) it does not slide, and it is home at the end
    let li = -1; for (let i = rows.length - 1; i >= 0; i--) if (rows[i][fre][1] - home[fre][1] > 0.004) { li = i; break; } const after = rows.slice(li + 2);
    const fd = after.length ? Math.max(...after.map((r) => dist(xz(r, fre), xz(after[0], fre)))) : 9;
    ok(fd < 0.012 && dist(xz(last, fre), xz(home, fre)) < 0.02 && dist(xz(last, piv), xz(home, piv)) < 0.02, lead + '-lead: once it lands the foot does not slide (' + (fd * 100).toFixed(2) + ' cm) and both feet end home (' + (dist(xz(last, fre), xz(home, fre)) * 100).toFixed(1) + ' / ' + (dist(xz(last, piv), xz(home, piv)) * 100).toFixed(1) + ' cm)');
    await p.evaluate(() => CharView.sim(1 / 60, 120)); }
  ok(errs.length === 0, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
