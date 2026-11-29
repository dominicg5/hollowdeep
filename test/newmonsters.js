// (26 Nov) the 10 new playground monsters (Stalk Lurker, Mossmaw Toad, Skytalon Hawk + Glassback Dragonfly, Pebblepuff, Skyfin, Reed Crab, Cinder Wisp, Stubwing Drake,
// Stonehide Hog): Tin Golem stats, one each in the Attack Playground, none on the world map; each loads in the browser (WebP maps) with its 5 clips, sRGB maps,
// no tone mapping. Also Art's female v9 player body loads (WebP + mesh quantization). DOM / scene checks only, no renders.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const IDS = ['stalk_lurker', 'mossmaw_toad', 'skytalon_hawk', 'glassback_dragonfly', 'pebblepuff', 'skyfin', 'reed_crab', 'cinder_wisp', 'stubwing_drake', 'stonehide_hog'];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'commit' }); await p.waitForFunction(() => typeof setTab === 'function' && typeof CharView !== 'undefined'); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} S.charSex = 'f'; /* (t784u) she is the player on the map and in the Character view */ setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok, null, { timeout: 240000 }).catch(() => {});
  const D = await p.evaluate((IDS) => { const T = CREATURE_DATA.tin_golem, K = ['level', 'hp', 'str', 'def', 'acc', 'xp', 'respawnS', 'atkS', 'leashR', 'walkSpd', 'atkReach', 'aggro'], pg = PLAYGROUND_COMBAT.CREATURES, W = WORLD_GOLEMS;
    const onMap = IDS.filter((id) => JSON.stringify(W).includes(id)); return { rows: IDS.map((id) => { const C = CREATURE_DATA[id]; return [id, !!C, C ? K.filter((k) => C[k] !== T[k]) : null, pg.filter((r) => r.id === id).length]; }), onMap, kinds: [...new Set(WorldGolems.list.map((g) => g.kind))].sort().join(), want: [...new Set(['coal_golem', 'copper_golem', 'tin_golem'].concat(...Object.values((W.EXTRA || {}).KINDS || {})))].sort().join() }; }, IDS);
  ok(D.rows.every((r) => r[1] && r[2].length === 0 && r[3] === 1), 'all 10 in CREATURE_DATA with the Tin Golem\'s stats, once each in PLAYGROUND_COMBAT ' + JSON.stringify(D.rows.filter((r) => !(r[1] && r[2].length === 0 && r[3] === 1))));
  ok(D.kinds === D.want, 't772u: on the world map only as WORLD_GOLEMS.EXTRA places them per field ore (overworld kinds ' + D.kinds + ')');
  // (t776) Art's far stand-ins for the 10 on the map: the golems' InstancedMesh path, ~3,200 tris, sRGB WebP maps, no tone mapping; ground ones with their lowest
  // point on the ground (0 +- 1 mm), flyers at Art's hover, the toad at 2x like his full model, the dragonfly's WingGlass a second translucent instance set
  const LF = await p.evaluate(async (IDS) => { const T = WORLD_GOLEMS, out = {}, t0 = Date.now(); const fin = (k) => { const L = WorldGolems.W.lod[k]; return L && (L.st < 0 || (L.st === 2 && L.ims.every((P) => P.im.material.map && P.im.material.map.image && P.im.material.map.image.width > 0))); };
    while (Date.now() - t0 < 90000 && !IDS.every(fin)) { for (const k of IDS) WorldGolems.lodFor(k); await new Promise((r) => setTimeout(r, 150)); }
    for (const k of IDS) { const L = WorldGolems.W.lod[k], cfg = T.LOD[k]; if (!L || L.st !== 2) { out[k] = { st: L && L.st, err: WorldGolems.W.err[k + '_lod'] || null }; continue; } let minY = 1e9; const sc = new THREE.Vector3();
      for (const P of L.ims) { P.im.geometry.computeBoundingBox(); minY = Math.min(minY, P.im.geometry.boundingBox.clone().applyMatrix4(P.base).min.y); } L.ims[0].base.decompose(new THREE.Vector3(), new THREE.Quaternion(), sc);
      const M = L.ims.map((P) => P.im.material); out[k] = { st: 2, cfg: !!cfg, parts: L.ims.length, glass: M.filter((m) => m.transparent).length, inst: L.ims.every((P) => P.im.isInstancedMesh && P.im.instanceMatrix.count === T.FAR_MAX), tris: L.tris, minY: +minY.toFixed(4), k: +sc.y.toFixed(3), sRGB: M.every((m) => m.map && m.map.encoding === THREE.sRGBEncoding && m.map.image.width > 0), tm: M.some((m) => m.toneMapped !== false), so: M.some((m) => !!m.userData.srgbOut) }; }
    return out; }, IDS);
  const HOV = { glassback_dragonfly: 0.9, skyfin: 0.7, cinder_wisp: 0.6 }, KX = { mossmaw_toad: 2 };
  for (const k of IDS) { const r = LF[k] || {}; ok(r.st === 2 && r.cfg && r.inst && r.tris > 2000 && r.tris < 7000 && r.sRGB && !r.tm && !r.so && Math.abs(r.k - (KX[k] || 1)) < 0.01 && (HOV[k] ? Math.abs(r.minY - HOV[k]) < 0.02 : Math.abs(r.minY) <= 0.001) && r.parts === (k === 'glassback_dragonfly' ? 2 : 1) && r.glass === (k === 'glassback_dragonfly' ? 1 : 0),
    `t776: ${k}'s far stand-in is Art's LOD in the golem InstancedMesh path (${HOV[k] ? 'hovering at Art\'s height' : 'lowest point on the ground'}${KX[k] ? ', 2x like the full toad' : ''}) ${JSON.stringify(r)}`); }
  // the female v9 body through the game's loader in the browser
  const FB = await p.evaluate(async () => { const id = PLAYER_MODELS.f.id; if (!Creatures.get(id)) Creatures.def(id, PLAYER_MODELS.f); try { await Creatures.load(id); } catch (e) { return { err: String(e) }; } const I = Creatures.make(id); let tris = 0, map = null; I.root.traverse((o) => { if (o.isSkinnedMesh && !o.userData.isInk) { tris += o.geometry.index.count / 3; map = map || o.material.map; } }); for (let w = 0; w < 100 && map && !(map.image && map.image.width); w++) await new Promise((r) => setTimeout(r, 50)); /* (t766u) the albedo decodes after make (Image onload) */ return { bones: I.bones.length, clips: Object.keys(I.clips).sort().join(), tris, map: !!(map && map.image && map.image.width) }; });
  ok(!FB.err && FB.bones === 26 && FB.clips === 'Attack,Idle,Mine,Run,Walk' && FB.map, 't784u: Art\'s female v9 (rekey2) loads in the browser: 26 bones, Idle / Walk / Run / Mine / Attack, her albedo map on (the old map:false fixed): ' + JSON.stringify(FB));
  // (t784u) her body exactly as Art's file is: both glTF material slots, sRGB colour maps + a Linear normal map, metallic 0, every bone at the file's rest
  // translation, no reweighted skin, no bone clamps, no MobFx
  const AF = await p.evaluate(() => { const PM = PLAYER_MODELS.f, I = Creatures.make(PM.id), gl = Creatures.gl(PM.id), sk = []; I.root.traverse((o) => { if (o.isSkinnedMesh && !o.userData.isInk) sk.push(o); });
    let dp = 0; for (const b of I.bones) { const n = gl.nodes.find((q) => q.name === b.name); dp = Math.max(dp, b.position.distanceTo(new THREE.Vector3(...(n.translation || [0, 0, 0])))); }
    return { asIs: !!PM.asIs, h: PM.height, slots: sk.map((o) => { const g = o.material.userData.gltf || {}; return [g.name, !!o.material.map, o.material.map && o.material.map.encoding === THREE.sRGBEncoding, g.normalMap ? g.normalMap.encoding === THREE.LinearEncoding : null, g.metal]; }),
      rw: sk.some((o) => o.geometry.userData.reweighted !== undefined), fx: !!I.fx, clamp: !!I.clamped, dp: +dp.toFixed(6), top: +I.box.max.y.toFixed(3), foot: +I.box.min.y.toFixed(3) }; });
  ok(AF.asIs && AF.slots.length === 2 && AF.slots[0][0] === 'body_material' && AF.slots[0][1] && AF.slots[0][2] && AF.slots[0][3] === true && AF.slots[1][0] === 'player_female' && AF.slots[1][1] && AF.slots[1][2] && AF.slots.every((q) => q[4] === 0) && !AF.rw && !AF.fx && !AF.clamp && AF.dp === 0 && Math.abs(AF.top - 1.47) < 0.005 && Math.abs(AF.foot) < 0.005,
    't784u: her body as the file is - body + lantern material slots (sRGB maps, Linear normal map, metallic 0), bones at the file\'s rest, no reweight / bone clamp / MobFx, 1.47 m, feet on 0 ' + JSON.stringify(AF));
  // (t784u) on the map and in the Character view her bones are exactly Art's clip pose (a fresh copy of the model, the same clips at the same times and weights),
  // and the Character view draws her with the same textures and material settings as the map (the map's: tone mapping off)
  const herPose = (c) => { const X = c.artX, J = Creatures.make(c.pm.id); J.mixer.stopAllAction(); const jb = {}; for (const b of J.bones) jb[b.name] = b; const on = [];
    for (const k in X) { const a = X[k]; if (!a.enabled || a.getEffectiveWeight() <= 0) continue; const a2 = J.mixer.clipAction(J.clips[a.getClip().name]); a2.enabled = true; a2.play(); a2.setEffectiveWeight(a.getEffectiveWeight()); a2.time = a.time; on.push(k + ':' + a.getEffectiveWeight().toFixed(2)); }
    J.mixer.update(0); let ang = 0, dp = 0; for (const b of c.art.bones) { const o = jb[b.name]; ang = Math.max(ang, 2 * Math.acos(Math.min(1, Math.abs(b.quaternion.dot(o.quaternion)))) * 180 / Math.PI); dp = Math.max(dp, b.position.distanceTo(o.position)); }
    return { on: on.join(), ang: +ang.toFixed(3), dp: +dp.toFixed(5), fb: c.artFb, n: c.art.bones.length }; };
  // (t790u) colour: her jacket / face / boots sampled at fixed skinned vertices of her body mesh, each picked offline in a flat patch of her albedo (rekey2.glb
  // body_material, 25 px texture std <= 0.06: jacket 19061 front panel on her right, face 15799 cheek/nose bridge, boots 11007 toe cap; hd-notes/t788) and
  // projected with the live camera; the patch is the same 2 cm of her body in both views (the map draws her ~0.65x the Character view's size, so a fixed
  // 7 px patch took in 1.5x more of her - on the map it caught the jacket's dark seam / strap edge: run788's -18% jacket)
  const herPts = (map) => { const c = map ? CharView.worldRig : CharView.rig, cam = map ? M3.camera : CharView.cam, cv = map ? M3.renderer.domElement : document.getElementById('charCanvas'), rc = cv.getBoundingClientRect(); c.root.updateMatrixWorld(true); cam.updateMatrixWorld();
    let m = null; c.art.root.traverse((o) => { if (!m && o.isSkinnedMesh && !o.userData.isInk && o.geometry.attributes.position.count === 30080) m = o; }); if (!m) return { none: true };
    const k = c.root.getWorldScale(new THREE.Vector3()).x, right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0).normalize(), scr = (w) => { const v = w.clone().project(cam); return [rc.left + (v.x + 1) / 2 * rc.width, rc.top + (1 - v.y) / 2 * rc.height]; };
    const P = (i) => { const v = new THREE.Vector3().fromBufferAttribute(m.geometry.attributes.position, i); m.boneTransform(i, v); const w = m.localToWorld(v), a = scr(w), b = scr(w.clone().addScaledVector(right, 0.02 * k)); return [a[0], a[1], Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)]; };
    return { jacket: P(19061), face: P(15799), boots: P(11007) }; };
  const samp = async (pts) => { const b64 = (await p.screenshot()).toString('base64'); return p.evaluate(async ({ b64, pts }) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); const K = im.width / innerWidth, o = {};
    for (const n in pts) { const r = Math.max(1, Math.round((pts[n][2] || 3) * K)), d = g.getImageData(Math.round(pts[n][0] * K) - r, Math.round(pts[n][1] * K) - r, 2 * r + 1, 2 * r + 1).data, ch = [[], [], []]; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) ch[j].push(d[i + j]); o[n] = ch.map((a) => a.sort((u, v) => u - v)[a.length >> 1]); } return o; }, { b64, pts }); };
  const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0; let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return { luma: +(0.2126 * r + 0.7152 * g + 0.0722 * b).toFixed(4), hue: +((h * 60 + 360) % 360).toFixed(1), sat: +s.toFixed(4) }; };
  const cdiff = (a, b) => { const o = {}; for (const n in a) { const A = hsl(a[n]), B = hsl(b[n]), dh = Math.abs(A.hue - B.hue); o[n] = { map: A, char: B, dLuma: +((A.luma - B.luma) / Math.max(1e-3, B.luma)).toFixed(3), dHue: +Math.min(dh, 360 - dh).toFixed(1), dSat: +(A.sat - B.sat).toFixed(3) }; } return o; };
  // (t788u) an item in her fist: parented to the hand, its grip point on her fist's channel centre, its handle along the channel (thumb side), its +x along her fingers
  const gripChk = (kind, k, map) => { const c = map ? CharView.worldRig : CharView.rig, b = c.built || {}, o = kind === 'pick' ? b.pick : kind === 'climb' ? b.climb && b.climb[k] : kind === 'sword' ? b.swords && b.swords[k] : kind === 'hammer' ? c.B.hdR.children.find((x) => x.name === 'smithHammer') : null;
    if (!o) return { kind, k, none: true }; const H = c.pm.handGrip, h = H[k], it = H.items[kind], hd = c.art.bones.find((x) => x.name === 'hand' + k), V = (a) => new THREE.Vector3(...a); c.root.updateMatrixWorld(true);
    const s = c.root.getWorldScale(new THREE.Vector3()).x, gp = o.localToWorld(new THREE.Vector3(0, it.y, 0)), at = hd.localToWorld(V(h.at)), hq = hd.getWorldQuaternion(new THREE.Quaternion()), oq = o.getWorldQuaternion(new THREE.Quaternion());
    const th = V(h.thumb).normalize(), fx = V(h.fingers); fx.addScaledVector(th, -fx.dot(th)).normalize(); const ang = (a, b) => +(Math.acos(Math.max(-1, Math.min(1, a.dot(b)))) * 180 / Math.PI).toFixed(2);
    return { kind, k, inHand: o.parent === c.B['hd' + k], vis: o.visible, d: +(gp.distanceTo(at) / s).toFixed(4), yDeg: ang(new THREE.Vector3(0, 1, 0).applyQuaternion(oq), th.applyQuaternion(hq)), xDeg: ang(new THREE.Vector3(1, 0, 0).applyQuaternion(oq), fx.applyQuaternion(hq)), act: CharView.an && CharView.an.act, fb: +(c.artFb || 0).toFixed(2) }; };
  const gripOK = (g, tol) => g && !g.none && g.inHand && g.d < tol.at && g.yDeg < tol.deg && g.xDeg < tol.deg;
  await p.waitForFunction(() => Explore.on && CharView.st.gnd && CharView.worldRig && CharView.worldRig.art, null, { timeout: 120000 }).catch(() => {}); await p.waitForTimeout(800);
  const MP = await p.evaluate((src) => { const herPose = eval(src), c = CharView.worldRig; if (!c || !c.art) return { none: true }; const mats = []; c.art.root.traverse((o) => { if (o.isSkinnedMesh && !o.userData.isInk) mats.push(o.material); });
    return { sex: c.sex, pose: herPose(c), mats: mats.map((m) => [m.userData.gltfName, m.map && m.map.uuid, m.normalMap && m.normalMap.uuid, m.side, m.toneMapped, m.color.getHexString(), m.type]) }; }, herPose.toString());
  ok(MP.sex === 'f' && MP.pose && MP.pose.n === 26 && MP.pose.fb === 0 && MP.pose.ang < 0.1 && MP.pose.dp < 1e-5 && /idle/.test(MP.pose.on), 't784u: on the map she stands in Art\'s Idle exactly (no procedural bone writes): ' + JSON.stringify(MP.pose));
  // (t788u) the map colour: she stands in Idle facing the map camera (3 m, the stills' framing); the same frame with her map look off (the old overlay look:
  // warm stage rig, linear output, exGain) and on (MAP_CHAR_LOOK.NEUTRAL: the Character tab's solo rig + sRGB output, her materials only)
  await p.evaluate(() => { Explore.EX.d = 3.0; Explore.EX.tilt = 0.22; }); await p.waitForTimeout(1200);
  await p.evaluate(() => { const G = CharView.st.gnd, c = CharView.worldRig, w = c.root.getWorldPosition(new THREE.Vector3()), cp = M3.camera.position; G.face = Math.atan2(cp.x - w.x, cp.z - w.z); }); await p.waitForTimeout(2500);
  const MCOL = {}; for (const on of [false, true]) { await p.evaluate((on) => CharView.mapNeutral(on), on); await p.waitForTimeout(700); const pts = await p.evaluate((src) => eval(src)(true), herPts.toString()); MCOL[on ? 'after' : 'before'] = { pts, px: await samp(pts) }; }
  await p.evaluate(() => CharView.mapNeutral(true));
  await p.evaluate(() => setTab('char')); await p.waitForFunction(() => CharView.solo && CharView.rig && CharView.rig.art && CharView.rig.sex === 'f', null, { timeout: 60000 }).catch(() => {});
  await p.evaluate(() => { CharView.setTool('none'); CharView.setAnim('idle'); }); await p.waitForTimeout(2500);
  { const pts = await p.evaluate((src) => eval(src)(false), herPts.toString()), cpx = await samp(pts), B = cdiff(MCOL.before.px, cpx), A = cdiff(MCOL.after.px, cpx), T = await p.evaluate(() => MAP_CHAR_LOOK.COLOR_TOL);
    console.log('t788u colour (map vs Character view, relative luma / hue deg / HSL sat): ' + JSON.stringify({ before: B, after: A, pts: { map: MCOL.after.pts, char: pts } }));
    ok(Object.values(A).every((r) => Math.abs(r.dLuma) <= T.luma && r.dHue <= T.hue && Math.abs(r.dSat) <= T.sat), `t788u: on the map her jacket / face / boots match the Character view (luma within ${T.luma * 100}%, hue within ${T.hue} deg, saturation within ${T.sat}) - before ${JSON.stringify(Object.fromEntries(Object.entries(B).map(([n, r]) => [n, [r.dLuma, r.dHue, r.dSat]])))} after ${JSON.stringify(Object.fromEntries(Object.entries(A).map(([n, r]) => [n, [r.dLuma, r.dHue, r.dSat]])))}`); }
  await p.evaluate(() => { CharView.setTool('pick'); CharView.setAnim('idle'); }); await p.waitForTimeout(2500);
  const CVI = await p.evaluate((src) => { const herPose = eval(src), c = CharView.rig, mats = []; c.art.root.traverse((o) => { if (o.isSkinnedMesh && !o.userData.isInk) mats.push(o.material); });
    return { pose: herPose(c), mats: mats.map((m) => [m.userData.gltfName, m.map && m.map.uuid, m.normalMap && m.normalMap.uuid, m.side, m.toneMapped, m.color.getHexString(), m.type]) }; }, herPose.toString());
  ok(CVI.pose.fb === 0 && CVI.pose.ang < 0.1 && CVI.pose.dp < 1e-5 && /idle/.test(CVI.pose.on), 't784u: in the Character view she stands in Art\'s Idle exactly: ' + JSON.stringify(CVI.pose));
  ok(MP.mats && MP.mats.length === 2 && JSON.stringify(MP.mats.map((m) => m.filter((_, i) => i !== 4))) === JSON.stringify(CVI.mats.map((m) => m.filter((_, i) => i !== 4))) && MP.mats.every((m) => m[4] === false && m[1]),
    't784u: the map draws her with the Character view\'s textures and material settings (same albedo / normal map objects, sides, colours, toon shading; no tone mapping on the map) ' + JSON.stringify({ map: MP.mats, char: CVI.mats }));
  const GT = await p.evaluate(() => PLAYER_MODELS.f.handGrip.tol), GR = [];
  const gr = async (kind, k, label) => { const g = await p.evaluate(({ src, kind, k }) => eval(src)(kind, k, false), { src: gripChk.toString(), kind, k }); g.label = label; GR.push(g); return g; };
  await gr('pick', 'R', 'Idle');
  // (t790u) mining for real before sampling: Mine started and its clip fully in (weight 1), mid-swing - not a fixed wait (run788 sampled while the draw still held Idle)
  await p.evaluate(() => CharView.setAnim('mine')); await p.waitForFunction(() => { const c = CharView.rig, a = c && c.artX && c.artX.mine; return CharView.an && CharView.an.act === 'mine' && a && a.enabled && a.getEffectiveWeight() > 0.9 && CharView.st.minePh > 0.3 && CharView.st.minePh < 0.6; }, null, { timeout: 20000, polling: 16 }).catch(() => {});
  const CVM = await p.evaluate((src) => { const herPose = eval(src); return { pose: herPose(CharView.rig), u: CharView.st.minePh }; }, herPose.toString());
  await gr('pick', 'R', 'Mine');
  ok(CVM.pose.fb === 0 && CVM.pose.ang < 0.1 && /mine/.test(CVM.pose.on), 't784u: mining she swings Art\'s Mine clip exactly ' + JSON.stringify(CVM));
  await p.evaluate(() => CharView.setAnim('run')); await p.waitForTimeout(1500); await gr('pick', 'R', 'Run');
  await p.evaluate(() => CharView.setAnim('idle')); await p.waitForTimeout(600);
  // (t788u) the climbing picks (both fists), idle and on the trial wall (a fallback motion)
  await p.evaluate(() => CharView.setTool('climb')); await p.waitForTimeout(2500); await gr('climb', 'R', 'Idle'); await gr('climb', 'L', 'Idle');
  await p.evaluate(() => CharView.setAnim('climb')); await p.waitForTimeout(2500); await gr('climb', 'R', 'Climb'); await gr('climb', 'L', 'Climb');
  await p.evaluate(() => { CharView.setAnim('idle'); CharView.setTool('pick'); }); await p.waitForTimeout(1500);
  // (t788u) the smithing hammer (an anvil job held on without a timer: the hammer comes into her right hand)
  await p.evaluate(() => Object.assign(Craft.JOB, { on: true, kind: 'anvil', i: -1, n: 1, done: 0, t0: performance.now(), tm: 0 })); await p.waitForTimeout(2500); await gr('hammer', 'R', 'Smith');
  await p.evaluate(() => { Craft.JOB.on = false; }); await p.waitForTimeout(1500);
  // (t788u) swords: steel T10 right + gold T5 left (Try gear), idle and mid-Attack, then put away again
  await p.evaluate(() => { CharView.swEquip('R', 'steel', 10); CharView.swEquip('L', 'gold', 5); }); await p.waitForFunction(() => CharView.sw.w > 0.99, null, { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(1500);
  await gr('sword', 'R', 'Idle'); await gr('sword', 'L', 'Idle');
  // (t790u, Dominic: never the T-pose) holding swords she stands in her own Idle (no fallback turns), hands down by her hips, each blade in her fist
  const SWI = await p.evaluate((src) => { const herPose = eval(src), c = CharView.rig, P = (n) => c.art.bones.find((b) => b.name === n).getWorldPosition(new THREE.Vector3()), k = c.root.getWorldScale(new THREE.Vector3()).x, hip = P('hips').y;
    return { pose: herPose(c), dropR: +((P('upperArmR').y - P('handR').y) / k).toFixed(3), dropL: +((P('upperArmL').y - P('handL').y) / k).toFixed(3), sideR: +(Math.abs(P('handR').x - P('hips').x) / k).toFixed(3), hipR: +((P('handR').y - hip) / k).toFixed(3) }; }, herPose.toString());
  ok(SWI.pose.fb === 0 && SWI.pose.ang < 0.1 && /idle/.test(SWI.pose.on) && SWI.dropR > 0.3 && SWI.dropL > 0.3, 't790u: holding both swords she stands in Art\'s Idle (arms down, no T-pose fallback): ' + JSON.stringify(SWI));
  // (t790u) her sheaths on her pack: every sheath vertex behind her body / pack / braid surface (her skinned verts, chest frame), the mouths close to the pack
  const SHC = await p.evaluate(() => { const c = CharView.rig, ch = c.art.bones.find((b) => b.name === 'chest'); let m = null; c.art.root.traverse((o) => { if (!m && o.isSkinnedMesh && !o.userData.isInk && o.geometry.attributes.position.count === 30080) m = o; }); c.root.updateMatrixWorld(true);
    const inv = ch.matrixWorld.clone().invert(), pa = m.geometry.attributes.position, body = []; for (let i = 0; i < pa.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(pa, i); m.boneTransform(i, v); m.localToWorld(v).applyMatrix4(inv); if (v.z < -0.03) body.push(v); }
    const surf = (x, y) => { let z = Infinity; for (const v of body) if (Math.abs(v.x - x) < 0.015 && Math.abs(v.y - y) < 0.015 && v.z < z) z = v.z; return z; }, out = {};
    for (const k of ['R', 'L']) { const sh = c.built.sheaths && c.built.sheaths[k]; if (!sh) { out[k] = null; continue; } const pts = []; sh.traverse((o) => { if (o.isMesh && o.visible && o.geometry && o.geometry.attributes.position) { const q = o.geometry.attributes.position; for (let i = 0; i < q.count; i += 3) pts.push(new THREE.Vector3().fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv)); } });
      if (!pts.length) { out[k] = null; continue; } const yTop = Math.max(...pts.map((v) => v.y)); let clr = Infinity, mouth = Infinity; for (const v of pts) { const z = surf(v.x, v.y); if (!isFinite(z)) continue; clr = Math.min(clr, z - v.z); if (v.y > yTop - 0.04) mouth = Math.min(mouth, z - v.z); }
      out[k] = { clr: +clr.toFixed(4), mouth: +mouth.toFixed(4), n: pts.length }; } return out; });
  ok(SHC.R && SHC.L && SHC.R.clr >= -0.002 && SHC.L.clr >= -0.002 && SHC.R.mouth <= 0.06 && SHC.L.mouth <= 0.09, 't790u: her sheaths lie on the back of her pack, behind it and her braid (no vertex inside her), mouths at the pack: ' + JSON.stringify(SHC));
  await p.evaluate(() => CharView.swAttack()); await p.waitForTimeout(450); await gr('sword', 'R', 'Attack'); await gr('sword', 'L', 'Attack');
  { const SWA = await p.evaluate((src) => { const herPose = eval(src), c = CharView.rig, P = (n) => c.art.bones.find((b) => b.name === n).getWorldPosition(new THREE.Vector3()), k = c.root.getWorldScale(new THREE.Vector3()).x; return { pose: herPose(c), dropL: +((P('upperArmL').y - P('handL').y) / k).toFixed(3) }; }, herPose.toString());
    ok(SWA.pose.fb === 0 && SWA.pose.ang < 0.1 && /attack/.test(SWA.pose.on), 't790u: a sword swing plays Art\'s Attack clip on her (no T-pose fallback): ' + JSON.stringify(SWA)); }
  await p.waitForTimeout(2500); await p.evaluate(() => { CharView.swEquip('R', 'steel', 10); CharView.swEquip('L', 'gold', 5); }); await p.waitForTimeout(1500);
  for (const kind of ['pick', 'climb', 'hammer', 'sword']) { const L = GR.filter((g) => g.kind === kind); ok(L.length && L.every((g) => gripOK(g, GT)), `t788u: her ${kind === 'climb' ? 'climbing picks' : kind === 'sword' ? 'swords' : kind === 'pick' ? 'pickaxe' : 'smithing hammer'} sit in her fist's grip (in hand, grip point within ${GT.at * 100} cm of the fist channel, handle along the channel out of the thumb side and its head / edge along her fingers within ${GT.deg} deg) - ` + L.map((g) => `${g.k} ${g.label}: ${g.none ? 'none' : [g.inHand, g.d, g.yDeg, g.xDeg, 'fb' + g.fb].join(',')}`).join('; ')); }
  await p.evaluate(() => CharView.setAnim('idle')); await p.waitForTimeout(600);
  // the playground: all 10 built next to the mushroom
  await p.waitForFunction(() => Explore.on && CharView.st.gnd, null, { timeout: 120000 }).catch(() => {});
  await p.evaluate(() => setTab('char')); await p.waitForFunction(() => CharView.solo && CharView.rig, null, { timeout: 60000 });
  const tap = (sel) => p.evaluate((sel) => { const e = document.querySelector(sel); if (!e || e.disabled) return false; e.click(); return true; }, sel);
  await tap('#pvBtn'); await p.waitForSelector('#pvPanel [data-pvk="sword"]'); await tap('#pvPanel [data-pvk="sword"]'); await p.waitForSelector('#pvPanel [data-swg]');
  await tap('#pvPanel [data-swg="iron"]'); await tap('#pvPanel [data-swt="3"]'); await tap('#pvPanel [data-swh="R"]'); await p.waitForFunction(() => CharView.sw.w > 0.99, null, { timeout: 30000 }).catch(() => {});
  await tap('#swAtk'); await p.waitForFunction((IDS) => { const g = CharView.pga; return g.on && IDS.every((id) => g.mobs.some((m) => m.id === id && m.ready)); }, IDS, { timeout: 180000 }).catch(() => {});
  const P = await p.evaluate((IDS) => { const g = CharView.pga; return { n: g.mobs.length, rows: IDS.map((id) => { const L = g.mobs.filter((m) => m.id === id), m = L[0]; if (!m || !m.ready) return [id, L.length, false]; const mats = []; m.root.traverse((o) => { if (o.isMesh && !o.userData.isInk) mats.push(o.material); });
      const r = Math.hypot(m.x, m.z), clips = ['Idle', 'Walk', 'Attack', 'Hit', 'Death'].filter((c) => m.clips.includes(c)).length; return [id, L.length, true, clips, +r.toFixed(2), +m.y.toFixed(3), m.root.parent === g.arena, mats.every((q) => q.map && q.map.encoding === THREE.sRGBEncoding && q.toneMapped === false && q.map.image && q.map.image.width > 0)]; }) }; }, IDS);
  for (const r of P.rows) ok(r[1] === 1 && r[2] && r[3] === 5 && r[4] < 7 && Math.abs(r[5]) < 0.01 && r[6] && r[7], `playground: ${r[0]} once, built in the arena with Idle / Walk / Attack / Hit / Death, sRGB WebP maps, no tone mapping ${JSON.stringify(r)}`);
  ok(P.n === 12, 'playground has the mushroom + the Tin Golem + the 10 new monsters: ' + P.n);
  // (t779) Art's elbow hawk: landed (no fight), MobFx holds his wings + forewings on the Landed clip's pose; in a fight they ease back to the flight pose.
  // Its far stand-in (Landed pose) draws with the same Texture objects as the full hawk (Creatures' shared texture cache)
  const HK = await p.evaluate(async () => { await Creatures.load('skytalon_hawk'); const I = Creatures.make('skytalon_hawk', { screenEnc: true }), c = I.clips.Landed, B = {}; for (const b of I.bones) B[b.name] = b;
    const ang = (n) => { const t = c.tracks.find((q) => q.name === n + '.quaternion'), q = new THREE.Quaternion().fromArray(t.values, 0); return +(2 * Math.acos(Math.min(1, Math.abs(q.dot(B[n].quaternion)))) * 180 / Math.PI).toFixed(2); };
    for (let i = 0; i < 20; i++) I.mixer.update(1 / 30); const bones = ['wing.L', 'wing.R', 'forewing.L', 'forewing.R'], landed = bones.map(ang);
    // (t781u) moving = flying: a steady 1 m/s walk lifts him to his flight height; a single 3 cm step lifts him too (no ground walking); still again, he lands
    const F = MOB_FX.rows.skytalon_hawk.fly, S = I.fx, run = (n, v) => { for (let i = 0; i < n; i++) { I.root.position.x += v / 30; I.mixer.update(1 / 30); } };
    run(45, 1); const mv = { air: +S.air.toFixed(2), y: +I.model.position.y.toFixed(2), wingOff: ang('wing.L') }; run(150, 0); const down = +S.air.toFixed(3);
    I.root.position.x += 0.03; run(1, 0); run(20, 0); const tiny = { from: down, air: +S.air.toFixed(2), y: +I.model.position.y.toFixed(2) };
    run(150, 0); const still = { air: +S.air.toFixed(3), y: +I.model.position.y.toFixed(3), landed: bones.map(ang) }; I.root.position.x += 50; run(10, 0); const jump = +S.air.toFixed(3);
    MobFx.combat(I, true); for (let i = 0; i < 90; i++) I.mixer.update(1 / 30); const air = bones.map(ang);
    const L = WorldGolems.W.lod.skytalon_hawk, maps = []; I.root.traverse((o) => { if (o.isMesh && !o.userData.isInk && o.material.map) maps.push(o.material.map); });
    return { clips: I.names.join(), nb: I.bones.length, landed, air, fh: F.h, mv, tiny, still, jump, shared: !!(L && L.im && maps.length && L.im.material.map === maps[0]), lodTris: L && L.tris }; });
  ok(HK.nb === 10 && /Landed/.test(HK.clips) && HK.landed.every((a) => a < 1) && Math.max(...HK.air) > 10, 't779: elbow hawk (10 bones, + Landed): landed, his wings and forewings hold the Landed pose (deg off it), in a fight they leave it ' + JSON.stringify(HK));
  ok(HK.mv.air > 0.8 && HK.mv.y > 0.7 * HK.fh && HK.mv.wingOff > 10 && HK.tiny.from < 0.02 && HK.tiny.air > 0.4 && HK.still.air < 0.02 && HK.still.y < 0.03 && HK.still.landed.every((a) => a < 1) && HK.jump < 0.02,
    't781u: a moving hawk is airborne (flight height + wings out of the Landed pose), a 3 cm step lifts him too, still he lands back on the Landed hold; a respawn jump is not a move ' + JSON.stringify({ fh: HK.fh, mv: HK.mv, tiny: HK.tiny, still: HK.still, jump: HK.jump }));
  ok(HK.shared && HK.lodTris === 3200, 't779: the hawk far v2 (3,200 tris) shares the full hawk\'s texture ' + JSON.stringify(HK));
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
