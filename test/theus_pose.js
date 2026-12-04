// Theus's smithing pose (the first Theus's motion, 65d9810, retargeted onto Art's v3 body; values in THEUS_POSE, src/creatures/data.js).
// Checks: the data table is there, no clip drives him (bones follow the motion), the hammer sits in his fist at every phase, the hammer head lands on the bar at all 7 blows,
// the spine does not tilt or lean through the swing (the swing is the arm), his arms hang in (relaxed) at rest and in the loop, the tongs fist stays steady while he swings, no page errors.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:9417/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'commit' }); await p.waitForTimeout(4000); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 240000 }).catch(() => {}); await p.waitForFunction(() => Explore.on && FORGE.M.built, null, { timeout: 120000 }).catch(() => {});
  await p.evaluate(async () => { const M = FORGE.M, t0 = Date.now(); while (!M.sk && Date.now() - t0 < 90000) { FORGE.anim(0, 0); await new Promise((r) => setTimeout(r, 500)); } });
  const R = await p.evaluate(() => { const F = FORGE, M = F.M, L = F.L, U = F.U, V = THREE.Vector3, P = THEUS_POSE, o = {};
    o.table = !!(P && P.source && P.swing && P.layout && P.hammer && P.tongs && P.freeHand && P.shoulder && P.layLean != null);
    o.noClip = !!M.sk && !(M.glb && M.glb.mixer && (M.glb.mixer._actions || []).some((a) => a.isRunning()));
    const bn = (n) => M.sk.skeleton.bones.find((x) => x.name === n), inv = new THREE.Quaternion(), rel = (a, c) => bn(c).getWorldPosition(new V()).sub(bn(a).getWorldPosition(new V())).applyQuaternion(M.ape.getWorldQuaternion(inv).invert());
    const at = (T) => { M.tOv = T; F.anim(0, 0); M.ape.updateMatrixWorld(true); };
    o.blow = F.hitTimes().map((th) => { at(th); const bc = M.barRest.local, tgt = M.gh.localToWorld(new V(bc.x - 1.5, bc.y + L.bar[1] / 2 + L.head[1] / 2 - 0.8, bc.z + P.layout.strikeAlong)); return +(F.headWorld().distanceTo(tgt) / U).toFixed(2); });
    o.hold = []; for (const T of [2.2, 5.8, 9, 12, 12.8, 15, 20, 26.5]) { at(T); const g = M.hammer.localToWorld(new V(0, 0, M.gripG * U / M.hammer.scale.z)); o.hold.push(+(F.fist(THEUS_RIG.hammer.bone).distanceTo(g) / U).toFixed(2)); }
    o.pitch = []; o.roll = []; for (let T = 11; T <= 14.5; T += 0.1) { at(T); const d = rel('body', 'neck'); o.pitch.push(Math.atan2(d.z, d.y) * 57.3); o.roll.push(Math.atan2(d.x, d.y) * 57.3); }
    o.arm = []; for (const T of [2.2, 5.8, 26.5]) { at(T); for (const s of ['L', 'R']) { const u = rel('armU.' + s, 'armU.' + s + '.fore'); o.arm.push(Math.acos(Math.max(-1, Math.min(1, -u.y / u.length()))) * 57.3); } }
    o.tongs = []; const tf = []; for (let T = 12.0; T <= 12.8; T += 0.1) { at(T); tf.push(F.fist('armL.L.hand').clone().sub(M.ape.getWorldPosition(new V())).divideScalar(U)); } o.tongsMove = Math.max(...tf.map((v) => v.distanceTo(tf[0])));
    return o; });
  ok(R.table, 'the pose table (THEUS_POSE) carries the source, swing, layout, hammer, tongs, free hand and shoulders');
  ok(R.noClip, 'no animation clip drives him: the retargeted motion moves the bones');
  ok(R.blow.length === 7 && Math.max(...R.blow) < 1.0, 'the hammer head lands on the bar at all 7 blows (worst ' + Math.max(...R.blow) + ' design m)');
  ok(Math.max(...R.hold) < 0.05, 'the hammer handle sits in his fist at every phase ' + JSON.stringify(R.hold));
  const rng = (a) => Math.max(...a) - Math.min(...a);
  ok(rng(R.pitch) < 3 && rng(R.roll) < 1.5, `the spine does not tilt through the swing (pitch range ${rng(R.pitch).toFixed(1)} deg, sideways ${rng(R.roll).toFixed(1)} deg)`);
  ok(Math.max(...R.arm) < 50, 'his arms hang in at rest and in the loop (upper arms ' + R.arm.map((x) => x.toFixed(0)).join('/') + ' deg from straight down)');
  ok(R.tongsMove < 12, 'the tongs hand stays near its place while the hammer arm swings (' + R.tongsMove.toFixed(1) + ' design m)');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();
