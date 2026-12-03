// (t922u, Dominic: "any of cats needs to be swiping a paw as an attack. And the lynx is just way too big. Let's cut his size down to half") the cats' paw swipe (src/creatures/cat_swipe.js)
// and the lynx at half its old size (SOP28_SIZE x10 -> x5). By game events and bone positions, no fixed sleeps, no renders:
//  - the table: lynx x5 (height, body radius, reach, footprint all x5 of the base row), leopard x7 unchanged, both in CAT_SWIPE; the lynx's old hand-keyed atk is gone from SOP28_FX;
//  - per cat, on a fresh instance with the Attack clip stepped to t: the front end is the swipe's alone (the clip's chest / neck / head / front-leg tracks are stripped), the swiping paw
//    lifts well above its standing height, crosses the body midline within 0.06 s of the row's atkHitAt (the hit), sweeps across (its side changes), is back at its standing spot by
//    the end of the clip; the other front paw stays planted (a hover of at most 0.08 m at size 1); the head stays up (never below its standing height by more than 0.12 m at size 1).
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'commit' }); await p.waitForFunction(() => typeof setTab === 'function' && typeof CharView !== 'undefined', null, { timeout: 120000 }); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} S.charSex = 'f'; setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok, null, { timeout: 240000 }).catch(() => {}); await p.waitForFunction(() => Explore.on && CharView.st.gnd, null, { timeout: 120000 }).catch(() => {});
  await p.evaluate(() => setTab('char')); await p.waitForFunction(() => CharView.solo && CharView.rig, null, { timeout: 120000 });
  const tap = (sel) => p.evaluate((sel) => { const e = document.querySelector(sel); if (!e || e.disabled) return false; e.click(); return true; }, sel);
  await tap('#pvBtn'); await p.waitForSelector('#pvPanel [data-pvk="sword"]'); await tap('#pvPanel [data-pvk="sword"]'); await p.waitForSelector('#pvPanel [data-swg]');
  await tap('#pvPanel [data-swg="iron"]'); await tap('#pvPanel [data-swt="3"]'); await tap('#pvPanel [data-swh="R"]'); await p.waitForFunction(() => CharView.sw.w > 0.99, null, { timeout: 30000 }).catch(() => {});
  await tap('#swAtk'); await p.waitForFunction(() => CharView.pga.on, null, { timeout: 60000 });
  // the table
  const T = await p.evaluate(() => { const L = CREATURE_DATA.ledge_lynx, P = CREATURE_DATA.sunspot_leopard, k = SOP28_SIZE.ledge_lynx, base = { h: 1.03, r: 0.39, reach: 0.78 }, near = (a, b) => Math.abs(a - b) < 0.002;
    return { k, size: L.size, h: near(L.height, base.h * 5), r: near(L.bodyR, base.r * 5), reach: near(L.atkReach, base.reach * 5), foot: near(L.foot[0], 0.60 * 5) && near(L.foot[1], 0.18 * 5), leo: P.size === 7 && SOP28_SIZE.sunspot_leopard === 7, cats: Object.keys(CAT_SWIPE).sort().join(),
      oldGone: !SOP28_FX.ledge_lynx, rows: ['ledge_lynx', 'sunspot_leopard'].every((id) => MOB_FX.rows[id].atk && Object.keys(MOB_FX.rows[id].atk.bones).some((n) => /^legF\.[LR]\.01$/.test(n)) && MOB_FX.rows[id].atk.root.length > 10),
      table: SOP28_IDS.includes('ledge_lynx') && !('size' in CAT_SWIPE.ledge_lynx) }; });
  ok(T.k === 5 && T.size === 5 && T.h && T.r && T.reach && T.foot, `lynx is x5 in the size table (was x10): height ${T.h}, body radius ${T.r}, reach ${T.reach}, footprint ${T.foot} (all x5 of the base row)`);
  ok(T.leo && T.cats === 'ledge_lynx,sunspot_leopard' && T.oldGone && T.rows, `the cats are ${T.cats} (leopard still x7); each row's attack is the swipe (front-leg bone keys + a root move), the lynx's old hand keys are gone`);
  await p.evaluate(() => { CharView.st.gnd.x = 0; CharView.st.gnd.z = 0; CharView.pgaLoadAll(); });
  await p.waitForFunction(() => ['ledge_lynx', 'sunspot_leopard'].every((id) => { const m = CharView.pga.mobs.find((q) => q.id === id); return m && m.ready; }), null, { timeout: 300000 }).catch(() => {});
  await p.waitForFunction(() => Creatures.pending() === 0, null, { timeout: 120000 }).catch(() => {});
  for (const id of ['ledge_lynx', 'sunspot_leopard']) {
    const R = await p.evaluate((id) => { const C = Creatures.get(id), I = Creatures.make(id), P = CAT_SWIPE[id], side = P.paw, other = side === 'R' ? 'L' : 'R', k = C.size || 1, nm = C.clips.attack, c = I.clips[nm], hit = C.atkHitAt, B = (n) => I.bones.find((x) => x.name === n);
      const front = ['chest', 'neck.01', 'neck.02', 'head', 'legF.L.01', 'legF.L.02', 'legF.L.03', 'legF.R.01', 'legF.R.02', 'legF.R.03'], stripped = front.every((n) => !c.tracks.some((t) => t.name.slice(0, t.name.lastIndexOf('.')) === n)) && c.tracks.some((t) => t.name.startsWith('hips.')) && c.tracks.some((t) => t.name.startsWith('tail.01.'));
      const m0 = new THREE.Matrix4(), pos = (n) => { const w = new THREE.Vector3(); B(n).getWorldPosition(w); I.root.worldToLocal(w); return [w.x / k * (side === 'L' ? -1 : 1), w.y / k, w.z / k]; };  // x > 0 = toward the model's other side (across the body) for the swiping paw
      const pose = (t) => { I.mixer.stopAllAction(); const a = I.mixer.clipAction(c); a.reset(); a.setLoop(THREE.LoopRepeat, Infinity); a.play(); a.setEffectiveWeight(1); a.timeScale = 0; a.time = Math.min(t, c.duration - 1e-3); I.fx.cur = nm; I.fx.curT = t; I.root.updateMatrixWorld(true); I.mixer.update(0); I.root.updateMatrixWorld(true); };
      pose(0); const rest = { paw: pos('legF.' + side + '.03'), oth: pos('legF.' + other + '.03'), head: pos('head') }, tr = [];
      for (let t = 0; t <= 1.25 + 1e-9; t += 0.025) { pose(t); const q = pos('legF.' + side + '.03'), o = pos('legF.' + other + '.03'), h = pos('head'); tr.push({ t: +t.toFixed(3), x: q[0], y: q[1], z: q[2], oy: o[1], hy: h[1] }); }
      const cross = tr.find((s, i) => i && tr[i - 1].x < 0 && s.x >= 0 && s.t > hit - 0.3), peak = Math.max(...tr.map((s) => s.y)), last = tr[tr.length - 1], maxOth = Math.max(...tr.map((s) => s.oy - rest.oth[1])), minHead = Math.min(...tr.map((s) => s.hy - rest.head[1])), minX = Math.min(...tr.map((s) => s.x)), maxX = Math.max(...tr.map((s) => s.x));
      return { id, hit, stripped, rest: rest.paw.map((v) => +v.toFixed(2)), cross: cross && cross.t, peakUp: +(peak - rest.paw[1]).toFixed(2), minX: +minX.toFixed(2), maxX: +maxX.toFixed(2), back: +Math.hypot(last.x - rest.paw[0], last.y - rest.paw[1], last.z - rest.paw[2]).toFixed(3), maxOth: +maxOth.toFixed(3), minHead: +minHead.toFixed(3), err: I.fx && I.fx.err || null }; }, id);
    console.log(JSON.stringify(R));
    ok(R.stripped, `${id}: the Attack clip's chest / neck / head / front-leg tracks are stripped (hips, hind legs and tail kept)`);
    ok(R.peakUp >= 0.3 && R.minX < -0.15 && R.maxX > 0.1, `${id}: the swiping paw lifts ${R.peakUp} m (size 1) above standing, cocks out ${R.minX} m to its own side and sweeps ${R.maxX} m across`);
    ok(R.cross != null && Math.abs(R.cross - R.hit) <= 0.06, `${id}: the paw crosses the body's midline at ${R.cross} s, the row's hit is at ${R.hit} s`);
    ok(R.back < 0.06, `${id}: the paw is back at its standing spot by the end of the clip (${R.back} m off at size 1)`);
    ok(R.maxOth <= 0.08 && R.minHead >= -0.12, `${id}: the other front paw stays planted (hover ${R.maxOth} m) and the head stays up (lowest ${R.minHead} m)`);
    ok(!R.err, `${id}: no MobFx error ${R.err || ''}`);
  }
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
