// Theus's smithing motion (the first Theus's forge loop, 65d9810, on Art's v3 body; Art's keys v2 (THEUS_KEYS, src/creatures/data.js) drive the four arms, BOTH lower hands on the tongs).
// Checks: the data tables are there, no clip drives him, the hammer sits in his fist at every phase and its face lands on the bar at all 7 blows, both lower fists close on the tongs' reins all loop,
// the bar runs straight out of the jaws at every blow, nothing stretches (no bone scale, every leg / arm bone keeps its length), the rebuilt arm skin is rigid (each segment's core vertices keep their
// distance to their own bone over the loop, no non-neighbour / cross-side weight pairs), the four arms' skins stay >= 3 cm apart, the repaired upper right arm mirrors the left, the hammer forearm
// and hand never flip, the jaw / chin skin follows the head, no page errors.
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
  o.table = !!(P && P.source && P.hammer && P.tongs && K && K.K1 && K.K6 && K.arms && K.arms.LL && K.twoHand);
  o.noClip = !!M.sk && !(M.glb && M.glb.mixer && (M.glb.mixer._actions || []).some((a) => a.isRunning()));
  o.blow = F.hitTimes().map((th) => { at(th); return +(F.headWorld().distanceTo(M.barRest.strike) / U).toFixed(2); });
  o.hold = []; for (const T of [2.2, 5.8, 9, 12, 12.8, 15, 20, 26.5]) { at(T); const g = M.hammer.localToWorld(new V(0, 0, M.gripG * U / M.hammer.scale.z)); o.hold.push(+(F.fist(THEUS_RIG.hammer.bone).distanceTo(g) / U).toFixed(2)); }
  const pairs = [['thigh.L', 'shin.L'], ['shin.L', 'foot.L'], ['thigh.R', 'shin.R'], ['shin.R', 'foot.R'], ['armU.L', 'armU.L.fore'], ['armU.L.fore', 'armU.L.hand'], ['armU.R', 'armU.R.fore'], ['armU.R.fore', 'armU.R.hand'], ['armL.L', 'armL.L.fore'], ['armL.L.fore', 'armL.L.hand'], ['armL.R', 'armL.R.fore'], ['armL.R.fore', 'armL.R.hand']];
  at(0); const L0 = pairs.map(([a, b]) => bn(a).getWorldPosition(new V()).distanceTo(bn(b).getWorldPosition(new V()))); o.restArm = [L0[5] / L0[4], L0[7] / L0[6]]; o.mirror = [L0[6] / L0[4], L0[7] / L0[5]];
  o.scale = 0; o.len = [1, 1]; o.flip = 0; o.tongsHand = 0; o.tongsHand2 = 0; o.rots = {}; let prev = null;
  for (let T = 0; T < 27; T += 1 / 30) { at(T);
    for (const b of bones) { const s = b.getWorldScale(new V()); o.scale = Math.max(o.scale, Math.abs(s.x / S0 - 1), Math.abs(s.y / S0 - 1), Math.abs(s.z / S0 - 1)); }
    pairs.forEach(([a, b], i) => { const r = bn(a).getWorldPosition(new V()).distanceTo(bn(b).getWorldPosition(new V())) / L0[i]; o.len[0] = Math.min(o.len[0], r); o.len[1] = Math.max(o.len[1], r); });
    const rein = (r) => M.tongs.position.clone().addScaledVector(new V(0, 0, 1).applyQuaternion(M.tongs.quaternion), r * U); o.tongsHand = Math.max(o.tongsHand, F.fist('armL.L.hand').distanceTo(rein(P.tongs.reinL)) / U); o.tongsHand2 = Math.max(o.tongsHand2, F.fist('armL.R.hand').distanceTo(rein(P.tongs.reinR)) / U);
    const cur = {}; for (const n of ['armU.R.fore', 'armU.R.hand']) cur[n] = bn(n).quaternion.clone(); if (prev) for (const n in cur) { const a = 2 * Math.acos(Math.min(1, Math.abs(prev[n].dot(cur[n])))) * 57.3; o.rots[n] = Math.max(o.rots[n] || 0, a); } prev = cur; }
  o.rots = Object.fromEntries(Object.entries(o.rots).map(([k, v]) => [k, +v.toFixed(1)]));
  // the jaw / chin skin: weighted to the head bone (the old rig had them on neck / chest)
  { const g = M.sk.geometry, Pp = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, hi = bones.indexOf(bn('head')); let n = 0, w = 0; for (let i = 0; i < Pp.count; i++) { const x = Math.abs(Pp.getX(i)), y = Pp.getY(i), z = Pp.getZ(i); if (x < 0.3 && y > 7.7 && y < 8.2 && z > 1.0) { n++; for (let q = 0; q < 4; q++) if (SI.array[i * 4 + q] === hi) w += SW.array[i * 4 + q]; } } o.chin = [n, n ? +(w / n).toFixed(2) : 0]; }
  // the bar at every blow: straight out of the jaws (its axis along the tongs' line, level), the jaws on its held end
  o.bar = F.hitTimes().map((th) => { at(th); const j = F.jawWorld(), ax = new V(0, 0, 1).applyQuaternion(M.bar.getWorldQuaternion(new THREE.Quaternion())), tz = new V(0, 0, 1).applyQuaternion(j.q), h = (v) => v.clone().setY(0).normalize(), d = j.p.clone().sub(M.bar.getWorldPosition(new V())), off = d.clone().addScaledVector(ax, -d.dot(ax)).length() / U;
    return [+(Math.acos(Math.min(1, h(ax).dot(h(tz)))) * 57.3).toFixed(1), +off.toFixed(2)]; });
  // the rebuilt arm skin (Art's SKIN_WEIGHT_PLAN): per segment the core vertices (100% on one bone) and their distance to that bone over the loop; weight pairs; the four arms' skins >= 3 cm apart
  { const g = M.sk.geometry, Pp = g.attributes.position, J = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, nm = bones.map((b) => b.name), IB = M.sk.skeleton.boneInverses, N = Pp.count, par = (k) => bones.indexOf(bones[k].parent);
    const grpOf = (n) => { const m = /^arm([UL])\.([LR])/.exec(n); return m ? m[1] + m[2] : null; }, G = ['UR', 'UL', 'LL', 'LR'], idx = { UR: [], UL: [], LL: [], LR: [] }, core = []; o.seg = {}; o.pairs = [0, 0];
    for (let i = 0; i < N; i++) { const ga = {}; let bw = 0, b = -1; const Ls = []; for (let q = 0; q < 4; q++) { const w = W[i * 4 + q], j = J[i * 4 + q]; if (w <= 1e-3) continue; Ls.push(j); if (w > bw) { bw = w; b = j; } const gg = grpOf(nm[j]); if (gg) ga[gg] = (ga[gg] || 0) + w; }
      let g0 = null, w0 = 0.5; for (const k in ga) if (ga[k] > w0) { w0 = ga[k]; g0 = k; } /* (the pair rules hold on the arm vertices, as in Art's plan) */
      if (g0) for (let a = 0; a < Ls.length; a++) for (let c = a + 1; c < Ls.length; c++) { const x = Ls[a], y = Ls[c], sd = (k) => (/\.([LR])(?:\.[a-z]+)*$/.exec(nm[k]) || [])[1]; const armB = (k) => /^(arm|clav)/.test(nm[k]), tw = (k) => /\.twist$/.test(nm[k]); if ((armB(x) || armB(y)) && par(x) !== y && par(y) !== x && !((tw(x) || tw(y)) && par(x) === par(y))) o.pairs[0]++; /* (the twist bone and the hand share the forearm as parent: the wrist band blends those two) */ if (sd(x) && sd(y) && sd(x) !== sd(y)) o.pairs[1]++; }
      let gg = null, gw = 0.5; for (const k in ga) if (ga[k] > gw) { gw = ga[k]; gg = k; } if (!gg) continue; if (i % 3 === 0) idx[gg].push(i); const sg = o.seg[gg] = o.seg[gg] || [0, 0]; sg[0]++; if (bw > 0.999) { sg[1]++; if (i % 2 === 0) core.push([i, b, new V().fromBufferAttribute(Pp, i).distanceTo(new V().setFromMatrixPosition(IB[b].clone().invert()))]); } }
    o.drift = 0; o.clear = 99; o.clearAt = ''; const v = new V();
    for (let T = 0; T < 27; T += 0.5) { at(T); M.sk.skeleton.update(); for (const [i, b, r0] of core) { v.fromBufferAttribute(Pp, i); M.sk.boneTransform(i, v); v.applyMatrix4(M.sk.matrixWorld); o.drift = Math.max(o.drift, Math.abs(v.distanceTo(bones[b].getWorldPosition(new V())) / S0 - r0) * 10); }
      const pos = G.map((k) => idx[k].map((i) => { const w = new V().fromBufferAttribute(Pp, i); M.sk.boneTransform(i, w); return w.applyMatrix4(M.sk.matrixWorld); }));
      for (let a = 0; a < 4; a++) for (let c = a + 1; c < 4; c++) { let m = 1e9; for (const p1 of pos[a]) for (const p2 of pos[c]) { const d = p1.distanceToSquared(p2); if (d < m) m = d; } const d = Math.sqrt(m) / S0 * 10; if (d < o.clear) { o.clear = d; o.clearAt = G[a] + 'x' + G[c] + ' @' + T + ' s'; } } }
    o.seg = Object.fromEntries(Object.entries(o.seg).map(([k, [n, c]]) => [k, +(100 * c / n).toFixed(0)])); o.twist = bones.filter((b) => /\.twist$/.test(b.name)).length; }
  o.rigFix = M.sk.geometry.userData.theusFix | 0; M.tOv = null; return o; })()`);
  ok(R.table, 'the pose tables (THEUS_POSE, THEUS_KEYS K1-K6, both lower hands on the tongs) are there');
  ok(R.noClip, 'no animation clip drives him: the retargeted motion moves the bones');
  ok(R.blow.length === 7 && Math.max(...R.blow) < 0.5, 'the hammer face lands on the bar at all 7 blows (worst ' + Math.max(...R.blow) + ' design m)');
  ok(Math.max(...R.hold) < 0.05, 'the hammer handle sits in his fist at every phase ' + JSON.stringify(R.hold));
  ok(R.tongsHand < 0.05 && R.tongsHand2 < 0.05, `both lower fists close on the tongs' reins all loop (left off its rein point by ${R.tongsHand.toFixed(3)}, right by ${R.tongsHand2.toFixed(3)} design m)`);
  ok(R.bar.length === 7 && R.bar.every(([a, d]) => a < 12 && d < 1.5), 'the bar runs straight out of the jaws at every blow ([deg off the tongs line, jaws off the bar line design m] ' + JSON.stringify(R.bar) + ')');
  ok(R.drift < 0.05 && R.pairs[0] === 0 && R.pairs[1] === 0 && R.twist === 4 && Object.values(R.seg).every((x) => x >= 45), `the arm skin is rigid: core vertices keep their distance to their own bone within ${R.drift.toFixed(3)} cm over the loop, rigid share per arm ${JSON.stringify(R.seg)} %, ${R.pairs[0]} non-neighbour / ${R.pairs[1]} cross-side weight pairs, ${R.twist} forearm twist bones`);
  ok(R.clear >= 3, `the four arms' skins stay at least 3 cm apart (closest ${R.clear.toFixed(2)} cm, ${R.clearAt})`);
  ok(R.scale < 1e-3 && R.len[0] > 0.999 && R.len[1] < 1.001, `nothing stretches: bone scale off by ${R.scale.toExponential(1)}, leg / arm bone lengths ${R.len[0].toFixed(4)}..${R.len[1].toFixed(4)} of rest over the loop`);
  ok(Math.abs(R.mirror[0] - 1) < 0.02 && Math.abs(R.mirror[1] - 1) < 0.02 && R.restArm[1] > 0.7, `the upper right arm is the mirror of the left (forearm ${R.mirror[0].toFixed(3)}, hand ${R.mirror[1].toFixed(3)} of the left; hand / forearm ${R.restArm[1].toFixed(2)})`);
  ok(Math.max(...Object.values(R.rots)) < 60, 'the hammer forearm and hand never flip (largest turn in 1/30 s ' + JSON.stringify(R.rots) + ' deg)');
  ok(R.rigFix > 1000 && R.chin[0] > 20 && R.chin[1] > 0.9, `the repaired skin: ${R.rigFix} vertices re-weighted, the chin (${R.chin[0]} vertices) is ${(R.chin[1] * 100).toFixed(0)}% on the head bone`);
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();
