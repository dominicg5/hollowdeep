// Fishing rods + the shared reel (Dominic: "the fishing rods and reel ... make and implement"). Nine rods (Twig, Bronze, Iron, Steel, Gold, Mithril, Rune, Lumen, Ember Onyx) as
// real backpack tools: the item tables (ITEMS / SMITH / SHOP / anvil category, the pickaxe's tiers and use levels), the nine icons, equipping into Tool 1 (the pickaxe is two-handed;
// v5: the rod is two-handed, both swords come off and no off-hand while it is held), a rod in both hands (right on the grip, left toward the butt) with the reel on its seat (mirrored: the handle on her left, for her left hand), and the reel: Fal's GLB used as-is, loaded lazily (not at page load), once, shared by
// every rod. Her model files are byte for byte. Fly Fishing itself is not built (the level is shown as "coming soon", nothing is gated).
const { chromium } = require('playwright-core'); const fs = require('fs'), path = require('path'), crypto = require('crypto');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ROOT = path.join(__dirname, '..'), ORDER = ['twig', 'bronze', 'iron', 'steel', 'gold', 'mithril', 'rune', 'lumen', 'onyx'];
(async () => {
  const md5 = (f) => crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, f))).digest('hex'), sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex');
  ok(md5('assets/models/player/player_female_v9_rekey2.glb') === 'c1c8a0ccda650381454d070e68c2fe60' && md5('assets/models/player/player_female_v9_rekey4_fingers.glb') === '272d07a9d428a4d76598a3a1d4b23f4f', 'her model files are unchanged (byte for byte)');
  ok(sha('assets/models/fishing_reel.glb') === '0e821d93c69178df22373e547587af514621485acc912edec66037826e0e12ea', 'the reel is Fal\'s GLB as it came, byte for byte (no remesh, no texture or colour change)');
  ok(ORDER.every((g) => fs.existsSync(path.join(ROOT, 'assets/ui/icons/rod_' + g + '.webp'))), 'the nine rod icons are in assets/ui/icons');
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); const p = await ctx.newPage(); const errs = [], reqs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('C:' + m.text().slice(0, 200)); }); p.on('request', (r) => { if (/fishing_reel/.test(r.url())) reqs.push(Date.now()); });
  await p.addInitScript(() => { if (!sessionStorage.getItem('rd')) { sessionStorage.setItem('rd', '1'); localStorage.clear(); } window.__toasts = []; });
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'commit' });
  await p.waitForFunction(() => !!window.HD_READY && typeof Rods !== 'undefined' && typeof Equip !== 'undefined', null, { timeout: 240000 });
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} S.charSex = 'f'; const t0 = window.toast; window.toast = function (m) { window.__toasts.push(String(m)); return t0 && t0.apply(this, arguments); }; });
  // ---- lazy: the 2.6 MB reel is not fetched with the page
  ok(reqs.length === 0 && (await p.evaluate(() => Rods.stats().state === 'idle' && Rods.stats().loads === 0)), 'lazy: the reel GLB is not requested at page load (state idle, 0 loads)');
  // ---- the item tables
  const T = await p.evaluate((ORDER) => { const out = { items: [], smith: [], shopTwig: Craft.SHOP['tool:rod_twig'], anvil: Craft.ANVIL_CATS.map((c) => c.id).join(), anvilNames: Craft.ANVIL_CATS.map((c) => c.name).join('|'), lv: Skills.PICK_USE_LEVELS, cfg: Rods.CFG.GRADES };
    for (const g of ORDER) { const it = Craft.ITEMS['tool:rod_' + g]; out.items.push([g, !!it, it && it.kind, it && it.tool, it && it.name, Craft.nm('tool:rod_' + g)]); const r = Craft.SMITH.filter((x) => x.out === 'tool:rod_' + g); out.smith.push([g, r.length, r[0] && JSON.stringify(r[0].in), r[0] && r[0].tool]); } return out; }, ORDER);
  ok(T.items.every((i) => i[1] && i[2] === 'tool' && i[3] === 'rod' && /Fishing Rod$/.test(i[4])) && T.items.length === 9, '9 rod items (kind tool, "<Name> Fishing Rod"): ' + T.items.map((i) => i[4]).join(', '));
  ok(T.smith.filter((s) => s[0] !== 'twig').every((s) => s[1] === 1 && s[3] === 'rod' && new RegExp('"ingot:' + s[0] + '":\\d+').test(s[2])) && T.smith[0][1] === 0, 'smithing: 8 anvil recipes from the ingots of the same metal (Twig is shop-only): ' + T.smith.map((s) => s[0] + ':' + (s[2] || '-')).join(' '));
  ok(T.shopTwig > 0 && T.shopTwig === T.cfg.twig.price, 'the Twig rod is in the shop at the data-table price: ' + T.shopTwig);
  ok(/(^|,)rod(,|$)/.test(T.anvil) && T.anvilNames === 'Pickaxe|Sword|Bit|Rod', 'the anvil has a Rod category in place of the last Coming-soon tile: ' + T.anvilNames);
  const need = ORDER.map((g) => T.cfg[g].need), tiers = ORDER.map((g) => T.cfg[g].tier);
  ok(JSON.stringify(tiers) === '[-1,0,1,2,3,4,5,6,7]' && JSON.stringify(need) === JSON.stringify([1, ...[0, 1, 2, 3, 4, 5, 6, 7].map((t) => T.lv[t] || 1)]), 'tiers and level requirements mirror the pickaxes (data only, Fly Fishing not built): tiers ' + tiers + ' needs ' + need);
  // ---- icons + the backpack
  const IC = await p.evaluate(async (ORDER) => { const r = []; for (const g of ORDER) { const u = Rods.ico(g); r.push(await new Promise((res) => { const i = new Image(); i.onload = () => res([g, i.naturalWidth, i.naturalHeight]); i.onerror = () => res([g, 0, 0]); i.src = u; })); }
    const fr = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); Equip.unequipAll(); for (const g of ORDER) Craft.add('bag', 'tool:rod_' + g, 1); Craft.sheet(true); await fr(); await fr();
    const el = document.getElementById('bagSheet'), h = el ? el.innerHTML : ''; const have = ORDER.map((g) => h.includes('rod_' + g + '.webp')); Craft.sheet(false); return { r, have, ico: ORDER.map((g) => Craft.ICON ? 1 : 1) }; }, ORDER);
  ok(IC.r.every((x) => x[1] >= 64 && x[2] >= 64), 'the nine icons load (' + IC.r.map((x) => x[0] + ' ' + x[1] + 'px').join(', ') + ')');
  ok(IC.have.every(Boolean), 'the backpack shows all nine rod icons: ' + IC.have.map(Number).join(''));
  // ---- the reel is still not loaded: only bag icons so far
  ok(await p.evaluate(() => Rods.stats().state === 'idle'), 'lazy: still not loaded while the rods are only in the backpack');
  // ---- equip
  await p.evaluate(() => { window.__toasts.length = 0; });
  const E0 = await p.evaluate(() => { Equip.equipPick(); const a = Equip.state().t1.kind; const r = Equip.equipRod('twig'); return { a, r, rod: S.rod || null, t: window.__toasts.slice(), still: Equip.state().t1.kind }; });
  ok(E0.a === 'pick' && E0.r === false && !E0.rod && E0.still === 'pick' && E0.t.some((m) => /both hands/.test(m)), 'the pickaxe is two-handed: a rod will not equip while it is on (toast: ' + JSON.stringify(E0.t[0]) + ')');
  const E1 = await p.evaluate(() => { Equip.unequipPick(); const r = Equip.equipRod('twig'), s = Equip.state(); return { r, rod: S.rod, rodH: S.rodH, t1: s.t1 && [s.t1.kind, s.t1.g], t2: s.t2 && s.t2.kind, canMine: Equip.canMine(), now: Equip.rodNow(), eqd: Equip.isEquipped('tool:rod_twig') }; });
  ok(E1.r === true && E1.rod === 'twig' && E1.rodH === 'R' && E1.t1[0] === 'rod' && E1.t1[1] === 'twig' && E1.now === 'twig' && E1.eqd === true && E1.canMine === false, 'a rod equips into Tool 1 (her right hand), the pickaxe is off: ' + JSON.stringify(E1));
  ok(!E1.t2, '(t1051u) Tool 2 is the Reel\'s slot: empty until the Reel is equipped (no sword goes there while a rod is held): ' + E1.t2);
  { const o = await p.evaluate(() => { Equip.unequipAll(); Craft.add('bag', 'tool:sword_bronze', 2); window.__toasts.length = 0; const a = [Equip.equipSword('bronze', 'R'), Equip.equipSword('bronze', 'L'), S.swordR, S.swordL]; const r = Equip.equipRod('twig'); return { a, r, R: S.swordR || null, L: S.swordL || null, rod: S.rod, two: ROD_CFG.TWO_HAND, t: window.__toasts.slice() }; });
    ok(o.two === true && o.a[2] === 'bronze' && o.a[3] === 'bronze' && o.r === true && !o.R && !o.L && o.rod === 'twig', 'equipping a rod takes both hands: both swords come off (main hand and off hand): ' + JSON.stringify([o.a, o.R, o.L, o.rod, o.t])); }
  // ---- the rod in her hand + the reel
  await p.evaluate(() => { if (!Craft.have('tool:reel')) Craft.add('bag', 'tool:reel', 1); Equip.equipReel(); }); // (t1051u) the reel is its own item, equipped into Tool 2: the rod shows it only then
  const held = (g) => p.waitForFunction((g) => { const c = CharView.rig, w = c && c.built && c.built.swords && c.built.swords.R; return !!w && w.userData.rod === g && !!w.userData.reel && Rods.stats().state === 'ready'; }, g, { timeout: 60000, polling: 50 }).then(() => true, () => false);
  await p.evaluate(() => setTab('me')); await p.waitForFunction(() => CharView.solo && CharView.rig && CharView.rig.art && CharView.rig.sex === 'f', null, { timeout: 120000 });
  ok(await held('twig'), 'the Twig rod is built in her hand with the reel on it');
  ok(reqs.length === 1, 'lazy: the reel GLB was fetched exactly once, when the first rod was built (' + reqs.length + ')');
  const pose = () => p.evaluate(() => { const c = CharView.rig; CharView.st.paused = false; CharView.setAnim('idle'); CharView.st.paused = true; CharView.sim(1 / 60, 90); const w = c.built.swords.R, V = THREE.Vector3, by = {}; for (const bn of c.art.bones) by[bn.name] = bn; c.root.updateMatrixWorld(true);
    const dir = (o, a) => a.clone().transformDirection(o.matrixWorld), rq = c.root.getWorldQuaternion(new THREE.Quaternion()).invert(), loc = (v) => v.applyQuaternion(rq);
    const X = loc(dir(w, new V(1, 0, 0))), Y = loc(dir(w, new V(0, 1, 0))), Z = loc(dir(w, new V(0, 0, 1))), hR = by.handR.getWorldPosition(new V()), hL = by.handL.getWorldPosition(new V()), right = loc(hR.clone().sub(hL)).normalize();
    const reel = w.userData.reel, U = w.userData.rod, gm = reel.geometry, fp = new V(-0.194, -0.306, -0.195).applyMatrix4(reel.matrix), hd = new V(0, 0, 1).transformDirection(reel.matrix), fw = new V(1, 0, 0).transformDirection(reel.matrix), up = new V(0, 1, 0).transformDirection(reel.matrix);
    const hp = new V().setFromMatrixPosition(w.matrixWorld), tip = new V(0, w.userData.L * 0.6, 0).applyMatrix4(w.matrixWorld);
    return { rod: U, right: [X.dot(right), Y.y, Z.y], handle: hd.toArray(), fwd: fw.toArray(), upv: up.toArray(), foot: fp.toArray(), seatY: Rods.yAt(Rods.CFG.REEL.seat), seatR: Rods.rAt(Rods.CFG.REEL.seat), tris: gm.index.count / 3, verts: gm.attributes.position.count, shared: reel.userData.shared, ctris: (() => { let n = 0; if (w.userData.crank) w.userData.crank.traverse((o) => { if (o.geometry && o.geometry.index) n += o.geometry.index.count / 3; }); return n; })(), vis: w.visible && reel.visible, det: reel.matrix.determinant(), reelH: new THREE.Box3().setFromBufferAttribute(gm.attributes.position).getSize(new V()).y * reel.scale.y, gripD: 2 * Rods.CFG.R_GRIP, tipUp: tip.y - hp.y, tipFwd: loc(tip.clone().sub(hp)).z, tipBack: -loc(tip.clone().sub(hp)).z, leftY: c.root.worldToLocal(hL.clone()).y, carry: !!(c._rodT && c._rodT.carry), one: !!(c._rodT && c._rodT.one), reelS: reel.scale.y, two: c._rodT && c._rodT.ok, tdev: c._rodT && c._rodT.dev, ...(() => { const a = new V(0, 0, 0).applyMatrix4(w.matrixWorld), d = new V(0, 1, 0).transformDirection(w.matrixWorld), ax = (h) => { const v = h.clone().sub(a), t = v.dot(d); return [v.sub(d.clone().multiplyScalar(t)).length(), t]; }, k = c.root.getWorldScale(new V()).x, [dR, tR] = ax(hR), [dL, tL] = ax(hL); return { dR: dR / k, dL: dL / k, hu: (tR - tL) / k }; })() }; });
  const P1 = await pose();
  ok(P1.rod === 'twig' && P1.right[2] > 0.5, 'the eyes and the reel sit on top of the blank during the shoulder carry (the rod\'s +z faces up): ' + P1.right[2].toFixed(2));
  ok(P1.carry && P1.one && P1.tipUp > 0.15 && P1.tipBack > 0.15, 'standing, she carries the rod over her right shoulder like the pickaxe (tip up ' + P1.tipUp.toFixed(2) + ', back ' + P1.tipBack.toFixed(2) + ', carry ' + !!P1.carry + ')');
  ok(P1.handle[0] < -0.9 && Math.abs(P1.fwd[1] - 1) < 1e-6 && P1.upv[2] > 0.9 && P1.det < 0, 'the reel on the rod, mirrored for her left hand: its handle on the rod\'s left (-x), its front toward the tip (+y), its top up (+z), a mirror transform (det < 0) ' + JSON.stringify([P1.handle, P1.fwd, P1.upv].map((v) => v.map((n) => +n.toFixed(2)))));
  ok(Math.abs(P1.foot[0]) < 0.006 && Math.abs(P1.foot[1] - P1.seatY) < 0.006 && Math.abs(P1.foot[2] - P1.seatR) < 0.006, 'the reel rests on its foot on the reel seat (foot ' + P1.foot.map((n) => n.toFixed(3)) + ' vs seat y ' + P1.seatY.toFixed(3) + ' r ' + P1.seatR.toFixed(3) + ')');
  ok(Math.abs(P1.reelS - 0.072 * 1.43 / 0.6) < 1e-9 && P1.reelH > 0.12 && P1.reelH < 0.18, 'the reel, a little smaller for the slim v6 rod (plates 0.072 L, scale ' + P1.reelS.toFixed(4) + ', ' + P1.reelH.toFixed(3) + ' m tall, ' + (P1.reelH / P1.gripD).toFixed(2) + 'x the grip)');
  ok(P1.tdev && P1.tdev[0] < 12 && P1.dR < 0.17, 'her right fist is on the grip (wrist bone to rod axis, palm + grip radius ' + P1.dR.toFixed(3) + ' m, tdev ' + (P1.tdev && P1.tdev[0] != null ? P1.tdev[0].toFixed(1) : '?') + ')');
  ok(P1.dL > 0.20 && P1.leftY < 0.85, 'her left arm is off the rod, relaxed at her side (wrist to rod ' + P1.dL.toFixed(3) + ' m, left hand y ' + P1.leftY.toFixed(2) + ')');
  ok(P1.tris + P1.ctris === 56300 && P1.ctris > 500 && P1.shared === true && P1.vis, 'the reel is the GLB as it came, split into the body + the turning crank (rod hold): ' + P1.tris + ' + ' + P1.ctris + ' tris');
  // ---- every grade builds + shares one reel geometry and material
  const SH = await p.evaluate((ORDER) => { const geo = new Set(), mat = new Set(), tex = new Set(), bad = []; for (const g of ORDER) { const r = Rods.make(g); if (!r.userData.reel) bad.push(g); else { geo.add(r.userData.reel.geometry.uuid); mat.add(r.userData.reel.material.uuid); } let tri = 0; r.traverse((o) => { if (o.isMesh && o !== r.userData.reel && o.geometry) tri += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); if (tri < 500 || tri > 40000) bad.push(g + ':' + tri); } return { geo: geo.size, mat: mat.size, bad, st: Rods.stats() }; }, ORDER);
  ok(SH.bad.length === 0 && SH.geo === 1 && SH.mat === 1 && SH.st.loads === 1, 'nine rods built, every one with the reel: one shared geometry + one shared material, loaded once (' + JSON.stringify(SH.st) + ')' + (SH.bad.length ? ' bad ' + SH.bad : ''));
  // ---- each grade in her hand, equip chain
  const GR = []; for (const g of ORDER) { await p.evaluate((g) => { Equip.equipRod(g); }, g); GR.push([g, await held(g)]); }
  ok(GR.every((x) => x[1]), 'all nine rods build in her hand with the reel when equipped: ' + GR.map((x) => x[0] + (x[1] ? '+' : '-')).join(' '));
  const P2 = await pose(); ok(P2.rod === 'onyx' && P2.carry && P2.right[2] > 0.5 && P2.tipBack > 0.15, 'Ember Onyx: still the shoulder carry, reel on top, tip up and back (' + P2.right.map((n) => n.toFixed(2)) + ', back ' + (P2.tipBack && P2.tipBack.toFixed(2)) + ')');
  // swords and the rod share the hands
  const E2 = await p.evaluate(() => { Craft.add('bag', 'tool:sword_bronze', 1); window.__toasts.length = 0; const a = Equip.equipSword('bronze', 'L'); const s = Equip.state(); const o = { a, t1: s.t1 && s.t1.kind, t2: s.t2 && s.t2.kind, rod: S.rod || null, L: S.swordL || null, t: window.__toasts.slice(), opt: (Equip.options ? Equip.options('t2') : []).filter((x) => x.kind === 'sword').map((x) => x.block) };
    const b = Equip.equipSword('bronze', 'R'); const s2 = Equip.state(); o.b = b; o.t1b = s2.t1 && s2.t1.kind; o.rodb = S.rod || null; return o; });
  ok(!E2.a && E2.t1 === 'rod' && E2.t2 === 'reel' && !E2.L && E2.rod === 'onyx' && E2.t.some((m) => /both hands/.test(m)), 'no off-hand while the rod is held: a sword will not go into Tool 2 (toast: ' + JSON.stringify(E2.t[0]) + ', options ' + JSON.stringify(E2.opt) + ')');
  ok(E2.b && E2.t1b !== 'rod' && !E2.rodb, 'a sword put in Tool 1 takes the rod\'s place (the rod goes back to the backpack): ' + JSON.stringify([E2.t1b, E2.rodb]));
  const E3 = await p.evaluate(() => { Equip.unequipAll(); Equip.equipRod('gold'); const a = Equip.state().t1.kind; const r = Equip.equipPick(); return { a, r, t1: Equip.state().t1.kind, rod: S.rod || null, has: Craft.rodOwned('gold') }; });
  ok(E3.a === 'rod' && E3.t1 === 'pick' && !E3.rod && E3.has, 'equipping the pickaxe puts the rod away (it stays in the backpack): ' + JSON.stringify(E3));
  const E4 = await p.evaluate(() => { Equip.unequipPick(); Equip.equipRod('gold'); const u = Equip.unequipSlot('t1'); const a = [(Equip.state().t1 || {}).kind, S.rod || null, Craft.rodOwned('gold')]; Equip.equipRod('steel'); Craft.take('tool:rod_steel', 1); const b = [(Equip.state().t1 || {}).kind, S.rod || null]; return { u, a, b }; });
  ok(E4.u && E4.a[0] !== 'rod' && !E4.a[1] && E4.a[2] && E4.b[0] !== 'rod' && !E4.b[1], 'unequip from the slot works; a rod you no longer own is cleared from the hand: ' + JSON.stringify(E4));
  { const o = await p.evaluate(() => { Craft.take('tool:rod_mithril', 1); return [Equip.equipRod('mithril'), Craft.rodOwned('mithril')]; }); ok(o[1] === false && o[0] === false, 'a rod you do not own is not equipped'); }
  await p.evaluate(() => { Equip.unequipAll(); if (!Craft.have('tool:rod_twig')) Craft.add('bag', 'tool:rod_twig', 1); if (!Craft.have('tool:reel')) Craft.add('bag', 'tool:reel', 1); Equip.equipRod('twig'); Equip.equipReel(); setTab('me'); });
  ok(await held('twig'), 'the Twig rod is back in her hand for the clearance check');
  // ---- clearance: fight arms vs torso; cast rod vs torso / head / pack; one-handed carry and cast, both arms
  const Cl = await p.evaluate(() => {
    const V3 = THREE.Vector3;
    const loc = (c, o) => { const v = o.isVector3 ? o.clone() : o.getWorldPosition(new V3()); return c.root.worldToLocal(v); };
    const bones = (c) => { const by = {}; for (const b of (c.art && c.art.bones) || []) by[b.name] = b; const B = c.B || {}, pick = (n, alt) => by[n] || B[alt];
      return { hips: pick('hips', 'hips'), chest: pick('chest', 'chest'), neck: pick('neck', 'neck'), head: pick('head', 'head'),
        uaR: pick('upperArmR', 'uaR'), faR: pick('forearmR', 'faR'), hdR: pick('handR', 'hdR'), uaL: pick('upperArmL', 'uaL'), faL: pick('forearmL', 'faL'), hdL: pick('handL', 'hdL') }; };
    const capDist = (p, a, b, r) => { const ab = b.clone().sub(a), l2 = ab.lengthSq() || 1e-8, t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / l2)); return p.clone().sub(a).sub(ab.multiplyScalar(t)).length() - r; };
    const measure = (c) => {
      c.root.updateMatrixWorld(true); const B = bones(c);
      const hips = loc(c, B.hips), chest = loc(c, B.chest), neck = loc(c, B.neck), head = loc(c, B.head);
      const tR = 0.12, headR = 0.13, packZ1 = chest.z - 0.08, packZ0 = chest.z - 0.32, packX = 0.16, packY0 = hips.y + 0.08, packY1 = chest.y + 0.12;
      const packDist = (p) => { const qx = Math.max(-packX, Math.min(packX, p.x)), qy = Math.max(packY0, Math.min(packY1, p.y)), qz = Math.max(packZ0, Math.min(packZ1, p.z));
        const d = Math.hypot(p.x - qx, p.y - qy, p.z - qz); const inside = p.x >= -packX && p.x <= packX && p.y >= packY0 && p.y <= packY1 && p.z >= packZ0 && p.z <= packZ1;
        return inside ? -Math.min(packX - Math.abs(p.x), Math.min(p.y - packY0, packY1 - p.y), Math.min(p.z - packZ0, packZ1 - p.z)) : d; };
      const bodyDist = (p) => Math.min(capDist(p, hips, neck, tR), p.distanceTo(head) - headR, packDist(p));
      const arm = (ua, fa, hd) => { const A = loc(c, ua), E = loc(c, fa), W = loc(c, hd); let min = 1e9;
        for (let i = 1; i <= 4; i++) min = Math.min(min, bodyDist(new V3().lerpVectors(A, E, i / 4))); /* i from 1: the shoulder joint sits on the torso capsule by design */
        for (let i = 0; i <= 4; i++) min = Math.min(min, bodyDist(new V3().lerpVectors(E, W, i / 4))); return min; };
      const aR = arm(B.uaR, B.faR, B.hdR), aL = arm(B.uaL, B.faL, B.hdL);
      const o = c.built && c.built.swords && c.built.swords.R; let rod = 1e9, where = 'none';
      if (o) { o.updateMatrixWorld(true); const tmp = new V3();
        for (let i = 0; i <= 16; i++) { Rods.pointAt(o, i / 16, tmp); o.localToWorld(tmp); const p = loc(c, tmp), dT = capDist(p, hips, neck, tR), dH = p.distanceTo(head) - headR, dP = packDist(p), d = Math.min(dT, dH, dP);
          if (d < rod) { rod = d; where = d === dH ? 'head' : d === dP ? 'pack' : 'torso'; } } }
      const N = typeof FishRig !== 'undefined' ? FishRig.now() : null;
      return { part: N && N.part, sub: N && N.sub, arm: Math.min(aR, aL), aR, aL, rod, where, carry: !!(c._rodT && c._rodT.carry), one: !!(c._rodT && c._rodT.one) };
    };
    const poseAt = (t) => { if (t == null) { FishRig.hold(null); FishRig.end(); } else FishRig.hold(t);
      const c = CharView.rig; CharView.st.paused = false; CharView.setAnim('idle'); CharView.st.paused = true; CharView.sim(1 / 60, 90); return measure(c); };
    FishRig.begin({ biteS: 10, hookS: 0.8, fightS: 3, revealS: 2.5 });
    const rows = [];
    const idle = poseAt(null);
    FishRig.begin({ biteS: 10, hookS: 0.8, fightS: 3, revealS: 2.5 });
    for (let t = 0; t <= 1.05; t += 0.05) rows.push(Object.assign({ tag: 'cast', t: +t.toFixed(2) }, poseAt(t)));
    rows.push(Object.assign({ tag: 'ret', t: 5 }, poseAt(5)));
    for (const t of [10.1, 10.25, 10.5]) rows.push(Object.assign({ tag: 'hook', t }, poseAt(t)));
    for (let t = 10.85; t <= 13.7; t += 0.2) rows.push(Object.assign({ tag: 'fight', t: +t.toFixed(2) }, poseAt(t)));
    FishRig.hold(null); FishRig.end();
    const minOf = (tag, key) => rows.filter((r) => r.tag === tag).reduce((a, r) => Math.min(a, r[key]), 1e9);
    const worst = (tag, key) => rows.filter((r) => r.tag === tag).reduce((a, r) => (!a || r[key] < a[key] ? r : a), null);
    return { idle, minCastArm: minOf('cast', 'arm'), minCastRod: minOf('cast', 'rod'), minRetArm: minOf('ret', 'arm'), minHookArm: minOf('hook', 'arm'), minFightArm: minOf('fight', 'arm'),
      worstCastRod: worst('cast', 'rod'), worstFight: worst('fight', 'arm'), worstCastArm: worst('cast', 'arm') };
  });
  const LIM = 0;
  ok(Cl.idle.carry && Cl.idle.arm > LIM && Cl.idle.rod > LIM, 'carry clearance: both arms and the rod stay off her torso, head, hair and pack (arm ' + Cl.idle.arm.toFixed(3) + ', rod ' + Cl.idle.rod.toFixed(3) + ' at ' + Cl.idle.where + ')');
  ok(Cl.minCastArm > LIM && Cl.minCastRod > LIM, 'cast clearance: arms and the rod stay off her body on a one-handed overhead backswing (arm ' + Cl.minCastArm.toFixed(3) + (Cl.worstCastArm ? ' t=' + Cl.worstCastArm.t + ' sub=' + Cl.worstCastArm.sub : '') + ', rod ' + Cl.minCastRod.toFixed(3) + (Cl.worstCastRod ? ' at ' + Cl.worstCastRod.where + ' t=' + Cl.worstCastRod.t : '') + ')');
  ok(Cl.minHookArm > LIM && Cl.minFightArm > LIM, 'fight / hook clearance: neither arm enters her torso, chest or hip (hook ' + Cl.minHookArm.toFixed(3) + ', fight ' + Cl.minFightArm.toFixed(3) + (Cl.worstFight ? ' at t=' + Cl.worstFight.t + ' R ' + Cl.worstFight.aR.toFixed(3) + ' L ' + Cl.worstFight.aL.toFixed(3) : '') + ')');

  // ---- (Dominic 6 Dec) a fishing session keeps the ready hold; the idle shoulder carry stays locked
  const Hands = await p.evaluate(() => {
    const c = CharView.rig, V = THREE.Vector3, k = c.root.getWorldScale(new V()).x;
    const meas = () => { const o = c.built.swords.R, T = c._rodT, by = {}; for (const bn of c.art.bones) by[bn.name] = bn; c.root.updateMatrixWorld(true); o.updateMatrixWorld(true);
      const hR = by.handR.getWorldPosition(new V()), hL = by.handL.getWorldPosition(new V()), origin = new V().setFromMatrixPosition(o.matrixWorld);
      const axis = new V(0, 1, 0).transformDirection(o.matrixWorld), toAx = (h) => { const v = h.clone().sub(origin), t = v.dot(axis); return v.sub(axis.clone().multiplyScalar(t)).length(); };
      const knob = o.userData.crank && typeof Rods.knob === 'function' ? o.localToWorld(Rods.knob(o, c._crankA || 0)) : null;
      return { mode: T && T.mode, carry: !!(T && T.carry), one: !!(T && T.one), part: T && T.part, dGrip: toAx(hR) / k, dKnob: knob ? knob.distanceTo(hL) / k : null }; };
    FishRig.begin({ biteS: 10, hookS: 0.8, fightS: 3, revealS: 2.5 });
    const fight = []; for (let t = 10.85; t <= 13.7; t += 0.2) { FishRig.hold(t); CharView.sim(1 / 60, 4); fight.push(Object.assign({ t: +t.toFixed(2) }, meas())); }
    const ret = (FishRig.hold(5), CharView.sim(1 / 60, 4), meas());
    FishRig.hold(null); FishRig.end();
    return { fight, ret, maxGrip: Math.max(...fight.map((r) => r.dGrip)), maxKnob: Math.max(...fight.map((r) => r.dKnob || 0)), modes: fight.map((r) => r.mode + (r.carry ? '*c' : '')).join(',') }; });
  ok(Hands.maxGrip < 0.08 && Hands.maxKnob < 0.10 && Hands.fight.every((r) => r.mode === 'fight' && !r.carry), 'during the fight both hands stay on the rod and the crank (right grip ' + Hands.maxGrip.toFixed(3) + ' m, left to the spindle ' + Hands.maxKnob.toFixed(3) + ' m) ' + Hands.modes);
  ok(Hands.ret.mode === 'retrieve' && !Hands.ret.carry && Hands.ret.dKnob < 0.10, 'while retrieving, her left hand stays on the reel crank (' + (Hands.ret.dKnob != null ? Hands.ret.dKnob.toFixed(3) : '?') + ' m)');

  const Ready = await p.evaluate(() => {
    const c = CharView.rig, step = () => { CharView.st.paused = false; CharView.setAnim('idle'); CharView.st.paused = true; CharView.sim(1 / 60, 20); const T = c._rodT; return { mode: T && T.mode, carry: !!(T && T.carry), one: !!(T && T.one), sess: !!(typeof Fishing !== 'undefined' && Fishing.active && Fishing.active()), rigOn: !!(typeof FishRig !== 'undefined' && FishRig.active && FishRig.active()), now: !!(FishRig.now && FishRig.now()) }; };
    const r = Fishing.startActive('hollow_docks', { anywhere: true }); FishRig.end(); const mid = step();
    FishRig.begin({ biteS: 1, hookS: 0.2, fightS: 0.4, revealS: 0.3 }); FishRig.hold(3); const afterRev = step();
    Fishing.stopActive('quiet'); FishRig.hold(null); FishRig.end(); const afterStop = step();
    return { ok: !!(r && r.ok), mid, afterRev, afterStop }; });
  ok(Ready.ok && Ready.mid.sess && Ready.mid.mode === 'ready' && !Ready.mid.carry && !Ready.mid.now, 'while a fishing session is on with no live catch, she keeps a ready two-hand hold (the rod does not go to her shoulder) ' + JSON.stringify(Ready.mid));
  ok(Ready.afterRev.sess && Ready.afterRev.mode === 'ready' && !Ready.afterRev.carry && !Ready.afterRev.now, 'after a reveal, with the session still on, the rod stays in her hands (ready), not on her shoulder ' + JSON.stringify(Ready.afterRev));
  ok(Ready.afterStop.carry && Ready.afterStop.mode === 'carry' && !Ready.afterStop.sess, 'once fishing stops, the rod returns to the shoulder carry ' + JSON.stringify(Ready.afterStop));

  const Steady = await p.evaluate(() => {
    if (typeof Fishing !== 'undefined' && Fishing.active && Fishing.active()) Fishing.stopActive('quiet');
    FishRig.hold(null); FishRig.end();
    const c = CharView.rig, V = THREE.Vector3, rows = [];
    CharView.st.paused = false; CharView.setAnim('idle'); CharView.st.paused = true;
    for (let i = 0; i < 90; i++) { CharView.sim(1 / 60, 1); const T = c._rodT, o = c.built && c.built.swords && c.built.swords.R; if (!o) { rows.push({ i, bad: true, why: 'no-rod' }); continue; }
      c.root.updateMatrixWorld(true); const hp = new V().setFromMatrixPosition(o.matrixWorld), tip = new V(0, (o.userData.L || 1.4) * 0.6, 0).applyMatrix4(o.matrixWorld);
      const rq = c.root.getWorldQuaternion(new THREE.Quaternion()).invert(), loc = (v) => v.applyQuaternion(rq), rel = loc(tip.clone().sub(hp)), tipUp = tip.y - hp.y, tipBack = -rel.z;
      rows.push({ i, mode: T && T.mode, carry: !!(T && T.carry), tipUp, tipBack, bad: !T || T.mode !== 'carry' || !T.carry || tipUp < 0.15 || tipBack < 0.15 }); }
    const bad = rows.filter((r) => r.bad);
    return { n: rows.length, bad: bad.length, first: rows[0], last: rows[rows.length - 1], sample: bad.slice(0, 3) }; });
  ok(Steady.bad === 0, 'idle, not fishing: the shoulder carry stays locked over 90 frames (no random flip off the shoulder) ' + JSON.stringify(Steady));


  // ---- no page errors
  await p.waitForTimeout(500);

  ok(errs.length === 0, 'no page errors / console errors' + (errs.length ? ': ' + errs.slice(0, 4).join(' | ') : ''));
  await b.close(); console.log(fails ? 'FAILED ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
