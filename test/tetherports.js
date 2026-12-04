// (Dominic 4 Dec 2026) tether ports + meters of tether on the shelf + drill stands gone + the level 20 / two beasts grant.
// Waits on game events / readiness, not delays. URL=http://localhost:PORT/index.html node test/tetherports.js
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html', base = URL.replace(/[#?].*$/, '');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    const ready = () => p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof TetherPorts !== 'undefined' && typeof LumenCircle !== 'undefined' && typeof OwnerGrant !== 'undefined' && typeof Craft !== 'undefined', null, { timeout: 240000 });
    await p.goto(base); await ready(); await p.evaluate(() => OwnerGrant.pending);
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} try { localStorage.removeItem(IDLE_SLOTS.OWNER_KEY); } catch (e) {} });
    ok(await p.evaluate(() => TETHER_PORTS && typeof TETHER_PORTS.CAP.h === 'number' && TetherShelf.enabled() === false), 'numbers are in data tables (TETHER_PORTS, TETHER_SHELF); meters of tether are shelved');

    // ---- 1. one state function decides each port's look ----
    const enterRoom = () => p.evaluate(() => { const V = CharView, st = V.st, HM = V.HM; try { closeModalQuiet(); } catch (e) {} document.querySelector('nav#tabs [data-tab=home]').click(); st.paused = true; V.sim(1 / 30, 30); if (HM.mode !== 'in') V.setHomeMode('in'); V.sim(1 / 30, 20); const L = HM.lr.L; st.gnd.x = L.cx; st.gnd.z = L.cz + 2.4; st.gnd.path = null; st.gnd.goal = null; V.sim(1 / 30, 8); return !!(HM.lr && LumenCircle.looks && Object.keys(LumenCircle.looks().slots).length); });
    ok(await enterRoom(), 'the Lumen Circle room is mounted');
    const ring = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
    const looks = (L) => p.evaluate(async (L) => { if (L) { const ev = new Promise((res) => { const on = () => { window.removeEventListener('hd:combat', on); res(); }; window.addEventListener('hd:combat', on); }); const was = Combat.level(); Combat.setLevel(L); if (Combat.level() !== was) await ev; } IdleSlots.sync(); LumenCircle.refreshLook();
      const o = {}, lk = LumenCircle.looks().slots; for (const id of ['c'].concat(['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'])) o[id] = { cap: lk[id].cap, state: TetherPorts.state(id).capped, rune: lk[id].rune, dim: lk[id].dim }; return o; }, L);
    const a1 = await looks(1);
    ok(!a1.c.cap && !a1.c.state && ring.every((id) => a1[id].cap && a1[id].state && !a1[id].rune && !a1[id].dim), 'Lv 1: every locked ring port wears the same cap (no dim, no lock rune); the open centre is bare');
    const a20 = await looks(20);
    ok(['n', 'ne'].every((id) => !a20[id].cap && !a20[id].state) && ['e', 'se', 's', 'sw', 'w', 'nw'].every((id) => a20[id].cap && a20[id].state), 'Lv 20: n and ne are unlocked and bare, the rest stay capped (one state function)');
    const same = await p.evaluate(() => { const g = HM_caps(); function HM_caps() { const o = {}; CharView.HM.lr.g.traverse((m) => { if (m.name === 'lumenCap') o[m.parent.name] = m.children.length + ':' + m.children.map((c) => c.geometry.type).join(); }); return o; } const v = Object.values(g); return { n: v.length, uniq: new Set(v).size }; });
    ok(same.n === 8 && same.uniq === 1, `all 8 ring caps are built from the same pieces (${same.n} caps, ${same.uniq} look)`);
    const plank = await p.evaluate(() => { const L = CharView.HM.lr.L; let n = 0; CharView.HM.lr.g.traverse((m) => { if (!m.isMesh || !m.geometry) return; m.geometry.computeBoundingBox(); const s = m.geometry.boundingBox.getSize(new THREE.Vector3()), sc = m.getWorldScale(new THREE.Vector3()); if (Math.abs(s.z * sc.z - 2.8) < 0.05 && Math.abs(s.y * sc.y - 0.035) < 0.01 && Math.abs(s.x * sc.x - 0.34) < 0.02) n++; }); return n; });
    ok(plank === 0, 'the flat wooded plank on the chamber floor is gone');

    // ---- 2. drills: none start or run on a locked port; one on a locked port stops cleanly, also on load ----
    const r2 = await p.evaluate(() => { IdleSlots.sync(); const o = {}; S.drills = S.drills || { left: 0, list: [], nid: 1 }; S.drills.list = [{ id: 'tpd1', node: 0, type: 'copper', tier: 'bronze', on: true, coal: 7, hop: 3, acc: 0, port: null, len: 0, ore: 42 }, { id: 'tpd2', node: 1, type: 'tin', tier: 'bronze', on: true, coal: 0, hop: 0, acc: 0, port: null, len: 0 }];
      o.linkLocked = LumenCircle.link('e', 'tpd1'); o.linkOpen = LumenCircle.link('n', 'tpd2'); o.canRunE = TetherPorts.canRun('e'); o.canRunN = TetherPorts.canRun('n');
      // an old save: a drill linked + active on a locked port
      S.lumenCircle.task.e = 'drill:tpd1'; S.lumenCircle.active.e = true; save(); return o; });
    ok(!r2.linkLocked && r2.linkOpen && !r2.canRunE && r2.canRunN, `a drill cannot be linked to a locked port, and can to an open one (${JSON.stringify(r2)})`);
    await p.reload({ timeout: 240000, waitUntil: 'domcontentloaded' }); await ready(); await p.evaluate(() => OwnerGrant.pending);
    await p.waitForFunction(() => { const d = S.drills.list.find((q) => q.id === 'tpd1'); return d && d.off === true; }, null, { timeout: 120000 });
    const r3 = await p.evaluate(() => { const d1 = S.drills.list.find((q) => q.id === 'tpd1'), d2 = S.drills.list.find((q) => q.id === 'tpd2'); return { d1: { off: d1.off, on: d1.on, coal: d1.coal, hop: d1.hop, ore: d1.ore }, d2off: !!d2.off, linkE: LumenCircle.linkOf('e'), actE: !!S.lumenCircle.active.e, taskE: S.lumenCircle.task.e || null, linkN: LumenCircle.linkOf('n'), n: S.drills.list.filter((q) => !q.camp).length }; });
    ok(r3.d1.off && !r3.d1.on && r3.d1.coal === 7 && r3.d1.hop === 3 && r3.d1.ore === 42 && r3.linkE === null && !r3.actE && !r3.taskE && r3.n === 2, `load stops the drill on the locked port (unlinked, paused) and keeps its coal / hopper / ore (${JSON.stringify(r3.d1)})`);
    ok(!r3.d2off && r3.linkN === 'tpd2', 'the drill on the open port keeps running and linked');
    ok(await p.evaluate(() => { IdleCombat.stop('quiet'); return TetherPorts.canRun('e') === false && TetherPorts.canRun(IDLE_CFG.SLOT) === true; }), 'idle tasks use the same check (centre port open; locked ports refuse)');

    // ---- 3. meters of tether on the shelf ----
    const itemsOn = await p.evaluate(() => { TETHER_SHELF.ENABLED = true; const n = ['bronze', 'iron', 'steel', 'gold', 'mithril', 'rune', 'lumen', 'onyx'].map((k) => TetherShelf.item(k, k, '#fff')).filter((d) => d && d.kind === 'teth' && d.unit === 'm').length; TETHER_SHELF.ENABLED = false; return n; });
    // the item table is built at load: with the flag off nothing is defined
    const r4 = await p.evaluate(() => { const o = {}; o.items = Object.keys(Craft.ITEMS).filter((k) => k.startsWith('tether:')).length;
      S.backpack['tether:bronze'] = 300; S.backpack['tether:gold'] = 50; S.ledgeVault.coils = { iron: 500, mithril: 1250 }; S.bagOrder = (S.bagOrder || []).concat('tether:bronze'); S.mill = { intro: 1, rack: { 'tether:steel': 200 }, jobs: [{ id: 9, tab: 'braid', grade: 'bronze', n: 3, done: 1, cur: 0, len: 0 }], nid: 10, seen: Date.now() }; S.skills.tethercraft = 123456;
      const ing0 = Craft.get('vault', 'ingot:bronze') + Craft.get('bag', 'ingot:bronze'); o.ing0 = ing0; o.ips = Craft.MILL.bronze.ips; S.shelved = {}; save(); return o; });
    ok(r4.items === 0 && itemsOn === 8, `Craft defines no tether:<grade> items while shelved (${r4.items}); the shelved definitions still exist behind the flag (${itemsOn})`);
    await p.reload({ timeout: 240000, waitUntil: 'domcontentloaded' }); await ready(); await p.evaluate(() => OwnerGrant.pending);
    const r5 = await p.evaluate(() => { Craft.bag(); const f = S.shelved && S.shelved.tetherMeters; return { bag: Object.keys(S.backpack).filter((k) => k.startsWith('tether:')), coils: JSON.stringify(S.ledgeVault.coils), rack: JSON.stringify((S.shelved.tetherMill.mill || {}).rack), jobs: (S.shelved.tetherMill.mill || {}).jobs.length, mill: S.mill === undefined, xp: S.skills.tethercraft === undefined, sh: S.shelved.tetherMill.skillXp, intro: S.shelved.tetherMill.mill.intro, total: f && f.total, by: f && f.byGrade, order: (S.bagOrder || []).filter((x) => x && String(x).startsWith('tether:')).length, add: Craft.add('bag', 'tether:bronze', 5), have: Craft.have('tether:bronze'), owned: Explore.tetherOwned ? 0 : 0, ing: Craft.get('vault', 'ingot:bronze') + Craft.get('bag', 'ingot:bronze') }; });
    ok(!r5.bag.length && r5.coils === '{}' && r5.rack === '{}' && r5.jobs === 0 && r5.order === 0, `load takes the tether out of the backpack, the vault coils, the mill rack and the slot order (${r5.coils} ${r5.rack})`);
    ok(r5.total === 300 + 50 + 500 + 1250 + 200 && r5.by.bronze === 300 && r5.by.iron === 500 && r5.by.mithril === 1250 && r5.by.steel === 200 && r5.by.gold === 50, `every metre is kept in S.shelved.tetherMeters (${r5.total} m: ${JSON.stringify(r5.by)})`);
    ok(r5.add === 0 && r5.have === 0, 'Craft.add refuses a tether item while shelved (nothing can drop or be bought back in)');
    const r6 = await p.evaluate(() => { const ing = Craft.get('vault', 'ingot:bronze') + Craft.get('bag', 'ingot:bronze'); return { ing, noMill: typeof MILL === 'undefined' && typeof MillUI === 'undefined', book: Skills.BOOK_KEYS.join(), keys: Skills.SKILL_KEYS.join(), award: Skills.awardMill('braid', 'bronze', 1), tab: !!document.querySelector('[data-sk-tab=tethercraft]'), sheet: (() => { try { Skills.open && Skills.open(); } catch (e) {} return /Tethercraft/.test(document.body.innerText); })() }; });
    ok(r6.ing >= 8, `the 2 unfinished spools' ingots came back when the queue stopped (${r6.ing} bronze ingots now)`);
    ok(r5.mill && r5.xp && r5.sh === 123456 && r5.intro === 1, `S.mill and the Tethercraft XP moved to S.shelved.tetherMill (XP ${r5.sh}, dialogue state kept)`);
    ok(r6.noMill && r6.book === 'mining,smithing,combat' && r6.keys === 'mining,smithing' && r6.award === 0 && !r6.tab, `no mill code, no NPC, no Tethercraft in the skill book / XP awards (${r6.book})`);
    await p.evaluate(() => { save(); }); await p.reload({ timeout: 240000, waitUntil: 'domcontentloaded' }); await ready(); await p.evaluate(() => OwnerGrant.pending);
    const r7 = await p.evaluate(() => { Craft.bag(); return S.shelved.tetherMeters.total; });
    const r7b = await p.evaluate(() => S.shelved.tetherMill.skillXp);
    ok(r7b === 123456, 'a second load does not lose or double the shelved skill XP');
    ok(r7 === r5.total, `a second load does not double the shelf (${r7} m)`);
    const back = await p.evaluate(() => { TETHER_SHELF.ENABLED = true; Craft.ITEMS['tether:bronze'] = TetherShelf.item('bronze', 'Bronze', '#B07F45'); const n = TetherShelf.restore(); const v = Craft.get('vault', 'tether:bronze'); TETHER_SHELF.ENABLED = false; delete Craft.ITEMS['tether:bronze']; return { n, v }; });
    const backM = await p.evaluate(() => { TETHER_MILL_SHELF.ENABLED = true; const ok = TetherShelf.restoreMill(); const r = { ok, xp: S.skills.tethercraft, intro: S.mill && S.mill.intro }; TETHER_MILL_SHELF.ENABLED = false; delete S.skills.tethercraft; delete S.mill; return r; });
    ok(backM.ok && backM.xp === 123456 && backM.intro === 1, 'flag on + restoreMill() puts the mill state and the Tethercraft XP back');
    ok(back.n === r5.total && back.v === 300, `flag on + restore() puts the shelved metres back in the vault (${back.n} m)`);

    // ---- 4. drill stands are gone from saves ----
    await p.evaluate(() => { S.backpack['stand:drill'] = 3; S.backpack['stand:iron'] = 2; S.ledgeVault.gear.drill = 4; S.bagOrder = (S.bagOrder || []).concat('stand:drill'); S.vaultOrder = (S.vaultOrder || []).concat('stand:timber'); S.drills.list.forEach((d) => { d.stand = 'drill'; }); delete S.standsPurged; save(); });
    await p.reload({ timeout: 240000, waitUntil: 'domcontentloaded' }); await ready(); await p.evaluate(() => OwnerGrant.pending);
    const r8 = await p.evaluate(() => { Craft.bag(); return { bag: Object.keys(S.backpack).filter((k) => k.startsWith('stand:')).length, gear: S.ledgeVault.gear.drill, order: [].concat(S.bagOrder || [], S.vaultOrder || []).filter((x) => x && String(x).startsWith('stand:')).length, stand: S.drills.list.filter((d) => 'stand' in d).length, items: Object.keys(Craft.ITEMS).filter((k) => /^stand:/.test(k) || (Craft.ITEMS[k].kind === 'stand')).length, API: ['STAND_ID', 'migrateStandUnify', 'migrateNoStand'].filter((k) => k in Craft).length, add: Craft.add('bag', 'stand:drill', 1), flag: S.standsPurged, n: S.drills.list.filter((q) => !q.camp).length }; });
    ok(r8.bag === 0 && r8.gear === undefined && r8.order === 0 && r8.stand === 0 && r8.items === 0 && r8.API === 0 && r8.add === 0 && r8.flag === 1 && r8.n === 2, `drill stands are removed from a save: bag, vault gear, slot orders and each drill's stand field (${JSON.stringify(r8)})`);

    // ---- 5. the grant: Combat level 20 + two beasts, owner-gated, once ----
    const g0 = await p.evaluate(() => ({ lv: Combat.level(), n: Beasts.owned().length, flag: !!(S.ownerGrants && S.ownerGrants['combat20,tetherbeasts']) }));
    ok(g0.flag === false, 'without the owner flag the new grant does nothing');
    await p.evaluate(() => { Combat.setLevel(5); localStorage.setItem(IDLE_SLOTS.OWNER_KEY, IDLE_SLOTS.OWNER_HASH); save(); });
    await p.reload({ timeout: 240000, waitUntil: 'domcontentloaded' }); await ready(); await p.evaluate(() => OwnerGrant.pending);
    const g1 = await p.evaluate(() => ({ lv: Combat.level(), xp: S.combat.xp, need: Math.ceil(Combat.xpTo(20)), ids: Beasts.owned().map((q) => q.id), flag: !!S.ownerGrants['combat20,tetherbeasts'], url: location.search }));
    ok(g1.lv === 20 && g1.xp === g1.need && g1.ids.filter((x) => x === 'pebblepuff' || x === 'galehare').length === 2 && g1.flag, `an owner device gets Combat level 20 (the combat level, Combat XP ${g1.xp}) and two beasts on load, no link needed (${g1.ids.join()})`);
    await p.reload({ timeout: 240000, waitUntil: 'domcontentloaded' }); await ready(); await p.evaluate(() => OwnerGrant.pending);
    const g2 = await p.evaluate(() => ({ lv: Combat.level(), n: Beasts.owned().length }));
    ok(g2.lv === 20 && g2.n === g1.ids.length, `a reload does not stack beasts (${g2.n})`);
    const g3 = await p.evaluate(() => { Combat.setLevel(35); delete S.ownerGrants['combat20,tetherbeasts']; const r = OwnerGrant.apply('tetherbeasts,combat20'); return { r: r.ok, lv: Combat.level(), n: Beasts.owned().length }; });
    ok(g3.r && g3.lv === 35, `the grant never lowers a higher Combat level (Lv ${g3.lv})`);

    ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  } finally { await b.close(); }
  console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
