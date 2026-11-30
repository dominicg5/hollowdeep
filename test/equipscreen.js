// (t791u / t793u, Dominic) the player Character tab + equip-only gear. Waits on the game's own events (hd:ready, hd:equip) and her animation frames, no
// screenshots. Checks: five tabs (no Portaledges), the Character tab = the Character view without its options + Art's slots (Tool 1 / Tool 2 / Tether left,
// 3 pets (2 locked) + Backpack right), the two-handed pickaxe (Tool 2 taken + the 2H bracket, swords blocked), swords in Tool 1 / Tool 2 from the backpack,
// nothing on her back (no sheaths, no stowed pickaxe), running with the pickaxe (one hand, on her shoulder) and with swords (both in her hands), mining with the
// two-hand grip, no pickaxe = no mining, old-save migration (lossless) and a reload, her GLB unchanged (t796u).
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  { const md5 = require('crypto').createHash('md5').update(require('fs').readFileSync(require('path').join(__dirname, '..', 'assets/models/player/player_female_v9_rekey2.glb'))).digest('hex');
    ok(md5 === 'c1c8a0ccda650381454d070e68c2fe60', 't796u: her model file is unchanged (md5 c1c8a0ccda650381454d070e68c2fe60): ' + md5); }
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { if (!sessionStorage.getItem('eqs')) { sessionStorage.setItem('eqs', '1'); localStorage.clear(); } window.__eqN = 0; window.addEventListener('hd:equip', () => { window.__eqN++; }); });
  const ready = async () => { await p.waitForFunction(() => !!window.HD_READY && !(document.getElementById('hdBoot') || { classList: { contains: () => false } }).classList.contains('on'), null, { timeout: 240000 }).catch(() => {}); };
  const frames = async (n) => p.waitForFunction(([f0, n]) => CharView.st.frames >= f0 + n, [await p.evaluate(() => CharView.st.frames), n], { timeout: 60000, polling: 16 }).catch(() => {});
  const eqEvt = async (fn, arg) => { const n0 = await p.evaluate(() => window.__eqN); const r = await p.evaluate(fn, arg); await p.waitForFunction((n0) => window.__eqN > n0, n0, { timeout: 10000 }).catch(() => {}); return r; };
  const held = (h, extra = 'true') => p.waitForFunction(new Function('h', `const e = CharView.an && CharView.an.eq; return !!e && !e.seq && e.held === h && (${extra});`), h, { timeout: 30000, polling: 16 }).catch(() => {});
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'commit' }); await ready();
  ok(await p.evaluate(() => !!window.HD_READY && !window.HD_READY.timedOut), 'the game is ready (hd:ready, no timeout) before the checks');
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} S.charSex = 'f'; save(); });
  // ---- the tab bar
  const TB = await p.evaluate(() => ({ ids: [...document.querySelectorAll('nav#tabs [data-tab]')].map((b) => b.dataset.tab).join(','), names: [...document.querySelectorAll('nav#tabs [data-tab]')].map((b) => b.textContent.replace(/[^\p{L}\p{N} ]/gu, '').trim()).join(','), ledge: !!document.querySelector('nav#tabs [data-tab=ledge]') }));
  ok(TB.ids === 'city,me,home,tree,bag' && TB.names === 'Colossus,Character,Ledge,Lumen Tree,Backpack' && !TB.ledge, 't793u: five tabs - Colossus, Character, Ledge, Lumen Tree, Backpack; no Portaledges tab ' + JSON.stringify(TB));
  // ---- the player Character tab
  await p.click('nav#tabs [data-tab=me]'); await p.waitForFunction(() => CharView.solo && CharView.rig && CharView.rig.art && CharView.rig.sex === 'f' && document.querySelector('#meEq [data-meslot=t1]'), null, { timeout: 120000 }).catch(() => {}); await frames(10);
  await p.waitForFunction(() => [...document.querySelectorAll('#meEq img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 30000 }).catch(() => {});
  const UI = await p.evaluate(() => { const w = document.getElementById('charWrap'), vis = (sel) => { const e = document.querySelector(sel); return !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; }, src = (sel) => { const e = document.querySelector(sel + ' img'); return e ? e.getAttribute('src') : null; };
    const r = (sel) => { const e = document.querySelector(sel); if (!e) return null; const q = e.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.width)]; };
    return { me: w.classList.contains('me'), solo: CharView.solo, tab: ui.tab, hidden: ['#pvBtn', '#swAtk', '#charAnim', '#charEquip', '#charSex', '#charPick', '#charClimb'].filter((s) => vis(s)), title: (document.querySelector('#charTop b') || {}).textContent, hint: vis('#charHint'),
      t1: src('[data-meslot=t1]'), t2: src('[data-meslot=t2]'), teth: src('[data-meslot=tether]'), pets: [...document.querySelectorAll('#meEq [data-mepet] img')].map((i) => i.getAttribute('src').split('/').pop()), bag: src('[data-mebag]'), bracket: vis('#meEq .me2h'),
      imgs: [...document.querySelectorAll('#meEq img')].map((i) => i.naturalWidth), pos: { t1: r('[data-meslot=t1]'), t2: r('[data-meslot=t2]'), teth: r('[data-meslot=tether]'), pet0: r('[data-mepet="0"]'), bag: r('[data-mebag]') }, W: innerWidth }; });
  ok(UI.me && UI.solo && UI.tab === 'me' && !UI.hidden.length && UI.title === 'Your Character' && UI.hint, 't793u: the Character tab is the Character view without its options (no Try gear, animations, equip / sex / pickaxe choosers), titled Your Character ' + JSON.stringify({ me: UI.me, hidden: UI.hidden, title: UI.title }));
  ok(/slot_empty_256\.png$/.test(UI.t1 || '') && /slot_weapon_2h_taken_256\.png$/.test(UI.t2 || '') && /slot_tether_empty_256\.png$/.test(UI.teth || '') && UI.pets.join() === 'slot_pet_empty_256.png,slot_pet_locked_256.png,slot_pet_locked_256.png' && /btn_backpack_256\.png$/.test(UI.bag || '') && UI.bracket && UI.imgs.every((w) => w > 0),
    't791u/t793u: Art\'s slots as-is - Tool 1 holds her starting Stickaxe, Tool 2 shows the 2H-taken slot with the bracket, Tether empty (placeholder), one open + two locked pet slots, the Backpack button ' + JSON.stringify(UI));
  ok(UI.pos.t1 && UI.pos.t1[0] < UI.W / 3 && UI.pos.t2[1] > UI.pos.t1[1] && UI.pos.teth[1] > UI.pos.t2[1] && UI.pos.pet0[0] > UI.W * 2 / 3 && UI.pos.bag[0] > UI.W * 2 / 3 && UI.pos.bag[1] > UI.pos.pet0[1], 'layout: Tool 1 / Tool 2 / Tether down the left, pets down the right, the Backpack button bottom right ' + JSON.stringify(UI.pos));
  // ---- a Bronze pickaxe from the backpack: Tool 1 (Art's filled slot), Tool 2 taken; she holds it two-handed (her staggered grip)
  const P1 = await eqEvt(() => { Craft.add('bag', 'tool:pick_bronze', 1); Craft.add('bag', 'tool:sword_bronze', 1); Craft.add('bag', 'tool:sword_iron', 1); return Equip.equipItem('tool:pick_bronze'); });
  await held('pick', 'CharView.rig.artTH > 0.9'); await frames(4);
  const S1 = await p.evaluate(() => { const st = Equip.state(), c = CharView.rig; return { ok: true, t1: st.t1 && st.t1.id, t2: st.t2 && st.t2.kind, img: document.querySelector('#meEq [data-meslot=t1] img').getAttribute('src').split('/').pop(), pickVis: c.built.pick.visible, inHand: c.built.pick.parent === c.B.hdR, th: +(c.artTH || 0).toFixed(2), worn: Craft.worn().pick, bag: Craft.get('bag', 'tool:pick_bronze') }; });
  ok(P1 && S1.t1 === 'tool:pick_bronze' && S1.t2 === 'taken' && S1.img === 'slot_weapon_filled_256.png' && S1.pickVis && S1.inHand && S1.th > 0.9 && S1.worn === 'tool:pick_bronze' && S1.bag === 0, 't791u: a pickaxe equipped from the backpack fills Tool 1 (Art\'s filled slot), Tool 2 is taken; she holds it in both fists, staggered ' + JSON.stringify(S1));
  const B1 = await p.evaluate(() => { const r = Equip.equipSword('bronze'); const t = document.querySelector('#toasts .toast:last-child'); return { r, toast: t ? t.textContent : '', sw: [S.swordR || null, S.swordL || null] }; });
  ok(B1.r === false && /both hands/.test(B1.toast) && !B1.sw[0] && !B1.sw[1], 't791u: no sword while the two-handed pickaxe is equipped ' + JSON.stringify(B1));
  // ---- unequip through the slot (tap Tool 1 > Unequip): back into the backpack, out of her hands, nothing on her back
  await p.click('#meEq [data-meslot=t1]'); await p.waitForSelector('#modalBody [data-mex=un]', { timeout: 10000 }).catch(() => {}); const n0 = await p.evaluate(() => window.__eqN); await p.click('#modalBody [data-mex=un]').catch(() => {}); await p.waitForFunction((n0) => window.__eqN > n0, n0, { timeout: 10000 }).catch(() => {});
  await held('none'); await frames(4);
  const U1 = await p.evaluate(() => { const st = Equip.state(), c = CharView.rig; return { t1: st.t1, t2: st.t2, img1: document.querySelector('#meEq [data-meslot=t1] img').getAttribute('src').split('/').pop(), img2: document.querySelector('#meEq [data-meslot=t2] img').getAttribute('src').split('/').pop(), bracket: !!document.querySelector('#meEq .me2h'), pickVis: c.built.pick.visible, bag: Craft.get('bag', 'tool:pick_bronze'), worn: Craft.worn().pick, canMine: Equip.canMine() }; });
  ok(!U1.t1 && !U1.t2 && U1.img1 === 'slot_weapon_empty_256.png' && U1.img2 === 'slot_weapon_empty_256.png' && !U1.bracket && !U1.pickVis && U1.bag === 1 && U1.worn === null && !U1.canMine, 't791u: unequipped from its slot, the pickaxe is back in the backpack and not on her at all (not her back either); both tool slots empty; no pickaxe = no mining ' + JSON.stringify(U1));
  // ---- swords from the backpack (its Equip button): bronze -> Tool 1 (right hand), iron -> Tool 2 (left hand)
  await p.click('#meEq [data-mebag]'); await p.waitForFunction(() => ui.modal === 'cx-bag', null, { timeout: 10000 }).catch(() => {});
  const BG = await p.evaluate(() => ({ modal: ui.modal, has: !!document.querySelector('#modalBody .cxs.full[data-id="tool:sword_bronze"]') })); let viaMenu = false;
  if (BG.has) { await p.click('#modalBody .cxs.full[data-id="tool:sword_bronze"]').catch(() => {}); const eb = await p.waitForSelector('#modalBody [data-cx=equip][data-id="tool:sword_bronze"]', { timeout: 5000 }).catch(() => null); if (eb) { const n1 = await p.evaluate(() => window.__eqN); await eb.click().catch(() => {}); await p.waitForFunction((n1) => window.__eqN > n1, n1, { timeout: 10000 }).catch(() => {}); viaMenu = true; } }
  await p.evaluate(() => { try { closeModal(); } catch (e) {} if (typeof Combat !== 'undefined' && Combat.setLevel) Combat.setLevel(25); });
  await eqEvt(() => Equip.equipItem('tool:sword_iron')); await p.waitForFunction(() => CharView.sw.w > 0.99, null, { timeout: 30000, polling: 16 }).catch(() => {}); await frames(4);
  const SW = await p.evaluate(() => { const st = Equip.state(), c = CharView.rig, b = c.built; let named = 0; c.root.traverse((o) => { if (o.name === 'sheath' || o.name === 'stickRest') named++; });
    return { viaMenuSave: S.swordR, t1: st.t1 && st.t1.g, t2: st.t2 && st.t2.g, ico: [!!document.querySelector('#meEq [data-meslot=t1] .meIco *'), !!document.querySelector('#meEq [data-meslot=t2] .meIco *')], R: !!(b.swords && b.swords.R && b.swords.R.parent === c.B.hdR && b.swords.R.visible), L: !!(b.swords && b.swords.L && b.swords.L.parent === c.B.hdL && b.swords.L.visible), sheaths: named, pickVis: b.pick.visible, keeper: !!(c.root.getObjectByName('pickKeeper') || {}).visible }; });
  ok(BG.modal === 'cx-bag' && viaMenu && SW.t1 === 'bronze' && SW.t2 === 'iron' && SW.ico.every(Boolean) && SW.R && SW.L && SW.sheaths === 0 && !SW.pickVis && !SW.keeper, 't791u/t793u: the Backpack button opens the backpack and its Equip puts a sword in Tool 1; a second sword goes to Tool 2; both in her hands, no sheaths, nothing on her back ' + JSON.stringify({ BG, viaMenu, SW }));
  // ---- tapping a locked pet slot / the Tether slot: placeholders only
  const PL = await p.evaluate(() => { const last = () => { const t = document.querySelector('#toasts .toast:last-child'); return t ? t.textContent : ''; }; document.querySelector('#meEq [data-mepet="1"]').click(); const a = last(); document.querySelector('#meEq [data-meslot=tether]').click(); const t = last(); return { a, t, modal: ui.modal }; });
  ok(/Locked/.test(PL.a) && /coming soon/.test(PL.t) && PL.modal !== 'equip', 't793u: the locked pet slots and the Tether slot are placeholders (a note, nothing opens) ' + JSON.stringify(PL));
  // ---- on the map: running with both swords, then with the pickaxe (one hand on her shoulder), then mining (two-hand staggered grip)
  await p.click('nav#tabs [data-tab=city]'); await p.waitForFunction(() => Explore.on && CharView.st.gnd && CharView.rig && CharView.rig.art && !CharView.solo, null, { timeout: 120000 }).catch(() => {}); await frames(10);
  const go = (dx) => p.evaluate((dx) => { const G = CharView.st.gnd, x = G.x + dx, z = G.z; G.path = [{ x, z }]; G.pi = 0; G.goal = { x, z, fit: true, done: () => {} }; G.gBest = 1e9; G.stall = 0; }, dx);
  await go(8); await p.waitForFunction(() => CharView.sw.run && CharView.rig.built.swords && CharView.rig.built.swords.R, null, { timeout: 60000, polling: 16 }).catch(() => {}); await frames(6);
  const RW = await p.evaluate(() => { const c = CharView.rig, b = c.built; return { run: CharView.sw.run, eff: CharView.sw.eff, R: !!(b.swords.R && b.swords.R.parent === c.B.hdR && b.swords.R.visible), L: !!(b.swords.L && b.swords.L.parent === c.B.hdL && b.swords.L.visible), held: CharView.an.eq.held, pickVis: b.pick.visible }; });
  ok(RW.run && !RW.eff && RW.R && RW.L && RW.held === 'none' && !RW.pickVis, 't791u: running with swords equipped she keeps a sword in each hand (no sheathing) ' + JSON.stringify(RW));
  await p.waitForFunction(() => !CharView.sw.run, null, { timeout: 120000, polling: 50 }).catch(() => {});
  const T0 = await eqEvt(() => { const r = Equip.equipItem('tool:pick_bronze'); return [...document.querySelectorAll('#toasts .toast')].map((t) => t.textContent).join(' | '); }); await held('pick'); /* (the toast is read right at the equip: it is gone after 3.2 s and software GL is slow) */
  const SO = await p.evaluate((T0) => ({ sw: [S.swordR || null, S.swordL || null], t: T0, bag: [Craft.get('bag', 'tool:sword_bronze'), Craft.get('bag', 'tool:sword_iron')] }), T0);
  ok(!SO.sw[0] && !SO.sw[1] && /pickaxe takes both hands/.test(SO.t) && SO.bag.join() === '1,1', 't791u: equipping the two-handed pickaxe takes both swords off (they stay in the backpack) ' + JSON.stringify(SO));
  await go(-8); await p.waitForFunction(() => CharView.sw.run && CharView.carry > 0.9, null, { timeout: 60000, polling: 16 }).catch(() => {}); await frames(4);
  const RP = await p.evaluate(() => { const c = CharView.rig, V3 = () => new THREE.Vector3(); c.root.updateMatrixWorld(true); const k = c.root.getWorldScale(V3()).x, pk = c.built.pick, o = pk.getWorldPosition(V3()), Y = new THREE.Vector3(0, 1, 0).applyQuaternion(pk.getWorldQuaternion(new THREE.Quaternion())), F = new THREE.Vector3(0, 0, 1).applyQuaternion(c.root.getWorldQuaternion(new THREE.Quaternion()));
    const bn = (n) => c.art.bones.find((b) => b.name === n).getWorldPosition(V3()), sh = bn('upperArmR'), v = sh.clone().sub(o);
    return { run: CharView.sw.run, held: CharView.an.eq.held, vis: pk.visible, carry: +CharView.carry.toFixed(2), th: +(c.artTH || 0).toFixed(2), dHand: +(o.distanceTo(bn('handR')) / k).toFixed(3), back: +(-Y.dot(F)).toFixed(2), up: +Y.y.toFixed(2), shaft: +(v.clone().addScaledVector(Y, -v.dot(Y)).length() / k).toFixed(3) }; });
  ok(RP.run && RP.held === 'pick' && RP.vis && RP.carry > 0.9 && RP.th < 0.1 && RP.dHand < 0.15 && RP.back > 0.3 && RP.up > 0.3 && RP.shaft < 0.12, 't791u: running with the pickaxe she carries it in one hand, resting on her right shoulder (head behind her) ' + JSON.stringify(RP));
  await p.waitForFunction(() => !CharView.sw.run, null, { timeout: 120000, polling: 50 }).catch(() => {}); await p.waitForFunction(() => CharView.rig.artTH > 0.9, null, { timeout: 30000, polling: 16 }).catch(() => {});
  const ST = await p.evaluate(() => ({ held: CharView.an.eq.held, th: +(CharView.rig.artTH || 0).toFixed(2), vis: CharView.rig.built.pick.visible, carry: CharView.carry }));
  ok(ST.held === 'pick' && ST.th > 0.9 && ST.vis && ST.carry < 0.1, 't791u: she stops - the pickaxe comes off her shoulder into the two-hand hold (nothing stowed) ' + JSON.stringify(ST));
  // mining: the Character view's Mine (the same pose code as the map): both fists on the pick, staggered
  await p.click('nav#tabs [data-tab=me]'); await p.waitForFunction(() => CharView.solo && CharView.rig && CharView.rig.art, null, { timeout: 60000 }).catch(() => {});
  await p.evaluate(() => CharView.setAnim('mine')); await p.waitForFunction(() => CharView.an.act === 'mine' && CharView.rig.artRig > 0.9 && CharView.rig.artTH > 0.9, null, { timeout: 30000, polling: 16 }).catch(() => {});
  const MN = await p.evaluate(() => ({ act: CharView.an.act, th: +(CharView.rig.artTH || 0).toFixed(2), rig: +(CharView.rig.artRig || 0).toFixed(2), carry: CharView.carry, vis: CharView.rig.built.pick.visible }));
  ok(MN.act === 'mine' && MN.th > 0.9 && MN.rig > 0.9 && MN.carry < 0.1 && MN.vis, 't791u: mining she uses the two-hand staggered grip on the rig\'s pickaxe swing ' + JSON.stringify(MN));
  await p.evaluate(() => CharView.setAnim('idle'));
  // ---- old saves migrate safely (lossless), then a reload keeps the equipment
  const MG = await p.evaluate(() => { const o = {}, snap = () => JSON.stringify(S), back = snap(), have = (id) => Craft.have(id);
    const run = (prep) => { Object.assign(S, JSON.parse(back)); prep(); delete S.eq; const h0 = [have('tool:pick_iron'), have('tool:sword_bronze')]; Equip.migrate(); return { pick: S.eq.pick, sw: [S.swordR || null, S.swordL || null], swSh: S.swSh, tw: S.toolsStowed, worn: Craft.worn().pick, lost: h0.join() !== [have('tool:pick_iron'), have('tool:sword_bronze')].join(), mig: S.eqMigrated }; };
    o.realPickSwords = run(() => { Craft.worn().pick = 'tool:pick_iron'; S.pickGrade = 'iron'; S.swordR = 'bronze'; S.swSh = true; S.toolsStowed = true; });
    o.stickSwords = run(() => { Craft.worn().pick = null; S.pickGrade = 'stick'; S.swordR = 'bronze'; S.swordL = null; S.swSh = true; });
    o.stickOnly = run(() => { Craft.worn().pick = null; S.pickGrade = 'stick'; S.swordR = null; S.swordL = null; S.toolsStowed = true; });
    Object.assign(S, JSON.parse(back)); delete S.eq; Equip.migrate(); return o; });
  ok(MG.realPickSwords.pick && !MG.realPickSwords.sw[0] && MG.realPickSwords.worn === 'tool:pick_iron' && MG.realPickSwords.swSh === false && MG.realPickSwords.tw === false && !MG.realPickSwords.lost
    && !MG.stickSwords.pick && MG.stickSwords.sw[0] === 'bronze' && !MG.stickSwords.lost && MG.stickOnly.pick && !MG.stickOnly.sw[0] && MG.stickOnly.tw === false,
    't791u: old saves migrate safely - a real pickaxe in hand stays equipped (its swords come off; they never left the backpack), a Stickaxe-only save with swords keeps the swords, a plain save keeps her Stickaxe; sheath / stow flags cleared; nothing lost ' + JSON.stringify(MG));
  await p.evaluate(() => { Equip.equipItem('tool:pick_bronze'); save(); }); await p.reload({ waitUntil: 'commit' }); await ready();
  const RL = await p.evaluate(() => ({ eq: S.eq && S.eq.v, pick: Equip.pickOn(), worn: Craft.worn().pick, st: Equip.state().t2 && Equip.state().t2.kind }));
  ok(RL.eq === 1 && RL.pick && RL.worn === 'tool:pick_bronze' && RL.st === 'taken', 'the equipment survives a reload ' + JSON.stringify(RL));
  ok(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 4)));
  console.log(fails ? fails + ' FAILED' : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL crashed: ' + (e && e.stack || e)); process.exit(1); });
