// (Dominic t1271u) "Make sure the whole ores on Mosby's back is selectable for mining instead of just small areas of the ore."
// Aboard Mosby on an iPhone 13 portrait screen (390x844). Two views: the default riding camera, and one straight above his shell top (a camera set in the riding frame, framing all of it).
// A grid of screen points (every 4 px) is cast onto his shell. A point counts as "on an ore" when it lands on that ore's visible patch: Art's ore baked into
// the albedo, colour-classified on a top-down read of the rendered shell (0.5 m cells, riding frame) - the same patches as the game's ORE_MASK.
// Per ore: share of those points that select that ore BEFORE (the old circle, r + 0.3 m round the vein centre) and AFTER (the game's MosbyVeins.hitAt).
// Also shell points off every ore that select a vein. SHOT=file.png -> one still of the top-down view with the old circles (cyan) and new patches (magenta).
const { chromium } = require('playwright-core');
const fs = require('fs');
const URL = process.env.URL || 'http://localhost:20117/index.html', SHOT = process.env.SHOT || '';
const GT = fs.readFileSync('/workspace/hd-mosby-ore-tap-notes/gt_mask.js', 'utf8');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'commit' });
  await p.waitForFunction(() => typeof setTab === 'function', null, { timeout: 240000 }).catch(() => {});
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 240000 }).catch(() => {}); await p.waitForFunction(() => Explore.on && Mosby.GM.g, null, { timeout: 120000 }).catch(() => {});
  await p.evaluate(async () => { for (let i = 0; i < 120 && M3.models !== 'ready'; i++) await new Promise((r) => setTimeout(r, 1000)); });
  const res = await p.evaluate(async ({ GT, SHOT }) => {
    eval(GT);
    const G0 = Mosby.GM, o = { views: [] };
    S.mosbyTrip = null; S.mosbyRide = null;
    for (let i = 0; i < 200 && !G0.rig; i++) { Mosby.gTick(1 / 30); await new Promise((r) => setTimeout(r, 250)); }
    MosbyRide.mount(); G0.hold = true; for (let i = 0; i < 10; i++) { Mosby.gTick(1 / 30); Explore.tick(1 / 30); }
    o.on = MosbyRide.on; o.hitAt = typeof MosbyVeins.hitAt === 'function';
    const s = atob(GT_MASK.b64), grid = new Uint8Array(GT_MASK.nx * GT_MASK.nz); for (let k = 0; k < grid.length; k++) { const by = s.charCodeAt(k >> 1); grid[k] = (k & 1) ? (by & 15) : (by >> 4); }
    const labelAt = (x, z) => { const M = GT_MASK, i = Math.floor((x - M.x0) / M.cell), j = Math.floor((M.zTop - z) / M.cell); if (i < 0 || j < 0 || i >= M.nx || j >= M.nz) return 0; return grid[j * M.nx + i]; };
    const V = MosbyVeins.veins;
    const oldAt = (x, z) => { let best = null, bd = 1e9; for (const v of V) { const d = Math.hypot(v.x - x, v.z - z); if (d < v.r + 0.3 && d < bd) { bd = d; best = v; } } return best; };
    const P = Explore.EX.par;
    const proxy = []; G0.shell.traverse((x) => { if (x.isMesh) proxy.push(x); }); G0.neck && G0.neck.traverse((x) => { if (x.isMesh) proxy.push(x); });
    const el = M3.renderer.domElement, W = el.clientWidth, Hh = el.clientHeight; o.screen = [W, Hh];
    const rc = new THREE.Raycaster();
    const E = Explore.EX, cam0 = { d: E.d, tilt: E.tilt, az: E.az };
    // (his LOD fade reads the camera: tick, render so the explore camera is applied, tick again so he is shown, render again)
    const frame = () => { for (let r = 0; r < 2; r++) { for (let i = 0; i < 3; i++) { Mosby.gTick(1 / 30); Explore.tick(1 / 30); } M3.render(0, CityMap.cam); } P.updateMatrixWorld(true); M3.camera.updateMatrixWorld(true); };
    // straight above his shell top, in the riding frame (covers x -44..44, z 30..-58), portrait
    const topDown = () => { P.updateMatrixWorld(true); const c = M3.camera, hw = 44, hh = hw * (Hh / W); c.fov = 40; c.aspect = W / Hh;
      const dist = hh / Math.tan(c.fov * Math.PI / 360);
      c.position.copy(P.localToWorld(new THREE.Vector3(0, 400, -14))); const up = new THREE.Vector3(0, 0, 1).transformDirection(P.matrixWorld); c.up.copy(up);
      c.lookAt(P.localToWorld(new THREE.Vector3(0, 0, -14))); c.near = 1; c.far = 5000; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
      /* the distance that frames +-hh vertically, in world units (the riding frame is WS world units per metre) */
      const at = P.localToWorld(new THREE.Vector3(0, 0, -14)), sc = P.getWorldScale(new THREE.Vector3()).y;
      c.position.copy(at.clone().add(c.position.clone().sub(at).setLength(dist * sc))); c.updateMatrixWorld(true); };
    const inv = () => new THREE.Matrix4().copy(P.matrixWorld).invert();
    const views = [{ name: 'default riding camera', set: () => {} }, { name: 'straight above his shell top', set: () => { TD = true; } }];
    let TD = false;
    for (const vw of views) {
      TD = false; vw.set(); frame(); if (TD) topDown();
      const IV = inv();
      const per = V.map((v) => ({ i: v.i, type: v.type, n: 0, before: 0, after: 0, wrong: 0 })); let shellN = 0, falseBefore = 0, falseAfter = 0, hitsN = 0;
      const step = 4;
      for (let sy = step / 2; sy < Hh; sy += step) for (let sx = step / 2; sx < W; sx += step) {
        rc.setFromCamera(new THREE.Vector2((sx / W) * 2 - 1, -(sy / Hh) * 2 + 1), M3.camera);
        const hs = rc.intersectObjects(proxy, false).filter((h) => { for (let q = h.object; q; q = q.parent) if (!q.visible) return false; return true; }); if (!hs.length) continue;
        hitsN++;
        const q = hs[0].point.clone().applyMatrix4(IV);
        const L1 = labelAt(q.x, q.z), ob = oldAt(q.x, q.z), h = MosbyVeins.hitAt(sx, sy), na = h && h.k === 'vein' ? h.v : null;
        if (L1) { const t = per[L1 - 1]; t.n++; if (ob && ob.i === L1 - 1) t.before++; if (na && na.i === L1 - 1) t.after++; if (na && na.i !== L1 - 1) t.wrong++; }
        else { shellN++; if (ob) falseBefore++; if (na) falseAfter++; }
      }
      o.views.push({ name: vw.name, per, shellN, falseBefore, falseAfter, hitsN });
      if (SHOT && vw !== views[0]) {
        // still: overlay old circles and new patch outlines on the rendered view (screen-space, projected from the shell surface)
        const R = M3.renderer; R.render(M3.scene, M3.camera);
        const c2 = document.createElement('canvas'); c2.width = W; c2.height = Hh; const g = c2.getContext('2d'); g.drawImage(el, 0, 0, W, Hh);
        const proj = (x, z) => { const y = MosbyRide.hy(x, z); const w = P.localToWorld(new THREE.Vector3(x, isFinite(y) ? y : 0, z)).project(M3.camera); return [(w.x + 1) / 2 * W, (1 - w.y) / 2 * Hh]; };
        // new patch outlines: edges between labelled and unlabelled cells
        g.strokeStyle = '#ff2bd6'; g.lineWidth = 2; g.beginPath();
        const M = GT_MASK;
        for (let j = 0; j < M.nz; j++) for (let i = 0; i < M.nx; i++) { const k = grid[j * M.nx + i]; if (!k) continue;
          const xa = M.x0 + i * M.cell, za = M.zTop - j * M.cell;
          const nb = [[i - 1, j, xa, za, xa, za - M.cell], [i + 1, j, xa + M.cell, za, xa + M.cell, za - M.cell], [i, j - 1, xa, za, xa + M.cell, za], [i, j + 1, xa, za - M.cell, xa + M.cell, za - M.cell]];
          for (const [ii, jj, x1, z1, x2, z2] of nb) { const kk = (ii < 0 || jj < 0 || ii >= M.nx || jj >= M.nz) ? 0 : grid[jj * M.nx + ii]; if (kk === k) continue; const A = proj(x1, z1), B = proj(x2, z2); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); } }
        g.stroke();
        g.strokeStyle = '#00e5ff'; g.lineWidth = 2;
        for (const v of V) { g.beginPath(); for (let a = 0; a <= 48; a++) { const t = a / 48 * Math.PI * 2, A = proj(v.x + Math.cos(t) * (v.r + 0.3), v.z + Math.sin(t) * (v.r + 0.3)); if (a) g.lineTo(A[0], A[1]); else g.moveTo(A[0], A[1]); } g.stroke(); }
        o.png = c2.toDataURL('image/png');
      }
      E.d = cam0.d; E.tilt = cam0.tilt; E.az = cam0.az;
    }
    return o; }, { GT, SHOT: !!SHOT });
  if (res.png && SHOT) { fs.mkdirSync(require('path').dirname(SHOT), { recursive: true }); fs.writeFileSync(SHOT, Buffer.from(res.png.split(',')[1], 'base64')); }
  console.log(JSON.stringify({ on: res.on, hitAt: res.hitAt, screen: res.screen }));
  ok(res.on && res.hitAt, 'aboard Mosby, the tap classifier is readable');
  for (const vw of res.views) {
    console.log(`\n== ${vw.name} (screen ${res.screen.join('x')}, ${vw.hitsN} points on him)`);
    console.log('ore        points  before  after');
    let N = 0, B = 0, A = 0;
    for (const t of vw.per) { N += t.n; B += t.before; A += t.after; const pc = (a) => t.n ? (100 * a / t.n).toFixed(0) + '%' : '-'; console.log(`${String(t.i).padStart(2)} ${t.type.padEnd(7)} ${String(t.n).padStart(6)}  ${pc(t.before).padStart(6)}  ${pc(t.after).padStart(5)}${t.wrong ? '  (picked another vein: ' + t.wrong + ')' : ''}`); }
    console.log(`all              ${String(N).padStart(6)}  ${(100 * B / Math.max(1, N)).toFixed(0).padStart(5)}%  ${(100 * A / Math.max(1, N)).toFixed(0).padStart(4)}%`);
    console.log(`shell points off every ore: ${vw.shellN}, selecting a vein before ${vw.falseBefore}, after ${vw.falseAfter}`);
    ok(N > 200, `${vw.name}: enough screen points on the ores (${N})`);
    ok(N > 0 && A >= 0.95 * N, `${vw.name}: a tap anywhere on a visible ore selects it (${(100 * A / Math.max(1, N)).toFixed(0)}% of points, before ${(100 * B / Math.max(1, N)).toFixed(0)}%)`);
    for (const t of vw.per) if (t.n) ok(t.after >= 0.9 * t.n, `${vw.name}: ore ${t.i} (${t.type}) ${(100 * t.after / t.n).toFixed(0)}% after, ${(100 * t.before / t.n).toFixed(0)}% before`);
  }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();
