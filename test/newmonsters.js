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
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'commit' }); await p.waitForFunction(() => typeof setTab === 'function' && typeof CharView !== 'undefined'); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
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
  ok(!FB.err && FB.bones === 24 && FB.clips === 'Attack,Idle,Mine,Run,Walk' && FB.map, 'female v9 loads in the browser (WebP + quantized mesh): ' + JSON.stringify(FB));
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
