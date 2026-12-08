// Theus's smithing motion (the first Theus's forge loop, 65d9810, retargeted onto Art's v3 body; Art's pose keys K1-K6 (THEUS_KEYS, src/creatures/data.js) drive the four arms, one-handed tongs).
// Checks: the data tables are there, no clip drives him, the hammer sits in his fist at every phase and its face lands on the bar at all 7 blows, the tongs are in his lower LEFT hand alone (the right one
// is free, well away), nothing stretches (no bone scale, every leg / arm bone keeps its length through the 27 s loop), the repaired upper right arm is the mirror of the left (forearm / hand lengths),
// the hammer forearm and hand never flip (per-frame turn), the lanes (hammer hand x <= -7.5 cm, tongs hand x >= 6.1 cm, hands >= 13.8 cm apart), the jaw / chin skin follows the head, no page errors.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:9417/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'commit' }); await p.waitForTimeout(4000); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 240000 }).catch(() => {}); await p.waitForFunction(() => Explore.on && FORGE.M.built, null, { timeout: 120000 }).catch(() => {});
  await p.evaluate(async () => { const M = FORGE.M, t0 = Date.now(); while (!M.sk && Date.now() - t0 < 90000) { FORGE.anim(0, 0); await new Promise((r) => setTimeout(r, 500)); } });
  const R = await p.evaluate(`(async () => { const F = FORGE, M = F.M, L = F.L, U = F.U, V = THREE.Vector3, P = THEUS_POSE, K = THEUS_KEYS, o = {};
  const bones = M.sk.skeleton.bones, bn = (n) => bones.find((x) => x.name === n), root = bn('root'), S0 = root.getWorldScale(new V()).x, at = (T) => { M.tOv = T; F.anim(0, 0); M.ape.updateMatrixWorld(true); };
  const cm = (v) => { const l = root.worldToLocal(v.clone()).multiplyScalar(10); return new V(l.x, l.z, -l.y); };
  o.table = !!(P && P.source && P.hammer && P.tongs && K && K.K1 && K.K6 && K.arms && K.arms.LL);
  o.noClip = !!M.sk && !(M.glb && M.glb.mixer && (M.glb.mixer._actions || []).some((a) => a.isRunning()));
  o.blow = F.hitTimes().map((th) => { at(th); return +(F.headWorld().distanceTo(M.barRest.strike) / U).toFixed(2); });
  o.hold = []; for (const T of [2.2, 5.8, 9, 12, 12.8, 15, 20, 26.5]) { at(T); const g = M.hammer.localToWorld(new V(0, 0, M.gripG * U / M.hammer.scale.z)); o.hold.push(+(F.fist(THEUS_RIG.hammer.bone).distanceTo(g) / U).toFixed(2)); }
  const pairs = [['thigh.L', 'shin.L'], ['shin.L', 'foot.L'], ['thigh.R', 'shin.R'], ['shin.R', 'foot.R'], ['armU.L', 'armU.L.fore'], ['armU.L.fore', 'armU.L.hand'], ['armU.R', 'armU.R.fore'], ['armU.R.fore', 'armU.R.hand'], ['armL.L', 'armL.L.fore'], ['armL.L.fore', 'armL.L.hand'], ['armL.R', 'armL.R.fore'], ['armL.R.fore', 'armL.R.hand']];
  at(0); const L0 = pairs.map(([a, b]) => bn(a).getWorldPosition(new V()).distanceTo(bn(b).getWorldPosition(new V()))); o.restArm = [L0[5] / L0[4], L0[7] / L0[6]]; o.mirror = [L0[6] / L0[4], L0[7] / L0[5]];
  o.scale = 0; o.len = [1, 1]; o.flip = 0; o.tongsHand = 0; o.lrFar = 99; o.laneUR = -99; o.laneLL = 99; o.handGap = 99; o.rots = {}; let prev = null;
  for (let T = 0; T < 27; T += 1 / 30) { at(T);
    for (const b of bones) { const s = b.getWorldScale(new V()); o.scale = Math.max(o.scale, Math.abs(s.x / S0 - 1), Math.abs(s.y / S0 - 1), Math.abs(s.z / S0 - 1)); }
    pairs.forEach(([a, b], i) => { const r = bn(a).getWorldPosition(new V()).distanceTo(bn(b).getWorldPosition(new V())) / L0[i]; o.len[0] = Math.min(o.len[0], r); o.len[1] = Math.max(o.len[1], r); });
    const fl = F.fist('armL.L.hand'), tg = M.tongs.localToWorld(new V(0, 0, 0)).addScaledVector(new V(0, 0, 1).applyQuaternion(M.tongs.quaternion), P.tongs.reinL * U); o.tongsHand = Math.max(o.tongsHand, fl.distanceTo(tg) / U);
    o.lrFar = Math.min(o.lrFar, F.fist('armL.R.hand').distanceTo(M.tongs.position) / U);
    const ur = cm(F.fist('armU.R.hand')), ll = cm(fl); o.laneUR = Math.max(o.laneUR, ur.x); o.laneLL = Math.min(o.laneLL, ll.x); o.handGap = Math.min(o.handGap, ur.distanceTo(ll));
    const cur = {}; for (const n of ['armU.R.fore', 'armU.R.hand']) cur[n] = bn(n).quaternion.clone(); if (prev) for (const n in cur) { const a = 2 * Math.acos(Math.min(1, Math.abs(prev[n].dot(cur[n])))) * 57.3; o.rots[n] = Math.max(o.rots[n] || 0, a); } prev = cur; }
  o.rots = Object.fromEntries(Object.entries(o.rots).map(([k, v]) => [k, +v.toFixed(1)]));
  // the jaw / chin skin: weighted to the head bone (the old rig had them on neck / chest)
  { const g = M.sk.geometry, Pp = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, hi = bones.indexOf(bn('head')); let n = 0, w = 0; for (let i = 0; i < Pp.count; i++) { const x = Math.abs(Pp.getX(i)), y = Pp.getY(i), z = Pp.getZ(i); if (x < 0.3 && y > 7.7 && y < 8.2 && z > 1.0) { n++; for (let q = 0; q < 4; q++) if (SI.array[i * 4 + q] === hi) w += SW.array[i * 4 + q]; } } o.chin = [n, n ? +(w / n).toFixed(2) : 0]; }
  o.rigFix = M.sk.geometry.userData.theusFix | 0; M.tOv = null; return o; })()`);
  ok(R.table, 'the pose tables (THEUS_POSE, THEUS_KEYS K1-K6) are there');
  ok(R.noClip, 'no animation clip drives him: the retargeted motion moves the bones');
  ok(R.blow.length === 7 && Math.max(...R.blow) < 0.5, 'the hammer face lands on the bar at all 7 blows (worst ' + Math.max(...R.blow) + ' design m)');
  ok(Math.max(...R.hold) < 0.05, 'the hammer handle sits in his fist at every phase ' + JSON.stringify(R.hold));
  ok(R.tongsHand < 0.05 && R.lrFar > 20, 'the tongs are in his lower left hand alone (hand off the reins by ' + R.tongsHand.toFixed(2) + ', the lower right hand at least ' + R.lrFar.toFixed(0) + ' design m away)');
  ok(R.scale < 1e-3 && R.len[0] > 0.999 && R.len[1] < 1.001, `nothing stretches: bone scale off by ${R.scale.toExponential(1)}, leg / arm bone lengths ${R.len[0].toFixed(4)}..${R.len[1].toFixed(4)} of rest over the loop`);
  ok(Math.abs(R.mirror[0] - 1) < 0.02 && Math.abs(R.mirror[1] - 1) < 0.02 && R.restArm[1] > 0.7, `the upper right arm is the mirror of the left (forearm ${R.mirror[0].toFixed(3)}, hand ${R.mirror[1].toFixed(3)} of the left; hand / forearm ${R.restArm[1].toFixed(2)})`);
  ok(Math.max(...Object.values(R.rots)) < 60, 'the hammer forearm and hand never flip (largest turn in 1/30 s ' + JSON.stringify(R.rots) + ' deg)');
  ok(R.laneUR <= -7.5 && R.laneLL >= 6.1 && R.handGap >= 13.8, `the lanes hold: hammer hand x <= ${R.laneUR.toFixed(1)}, tongs hand x >= ${R.laneLL.toFixed(1)} cm, hands at least ${R.handGap.toFixed(1)} cm apart`);
  ok(R.rigFix > 1000 && R.chin[0] > 20 && R.chin[1] > 0.9, `the repaired skin: ${R.rigFix} vertices re-weighted, the chin (${R.chin[0]} vertices) is ${(R.chin[1] * 100).toFixed(0)}% on the head bone`);
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();
