// (Dominic 6 Dec 2026) IDLE SMITHING (src/mole_smith.js, src/smithing_idle_ui.js): her idle task in the centre slot; the Mole is a selection (Art's idle_smithing_row_v1).
//  1. the Idle smithing row (under Idle cooking): Start opens the You / Mole picker (You is the default); picking the Mole starts him, he comes off her side; the loop, time away and Stop.
//  2-4. his Ledge motion and View (unchanged).  5. Art's row: idle You, the picker, You working (Change / Stop), Mole working (Working · station, View / Stop); the Mole is off the Beast row.
//  6. side-slot API + locks still hold; the Beast row stays No beast / Send for other beasts.  7. pet-view View beside Feed.  8. HER walk and anvil / furnace motion, a wide still of her at the anvil.
//  Waits on game state (no fixed delays). Stills: SHOTS=dir (default /workspace/hd-notes/screens/mole_smith); EXTRA=1 adds more phases.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS || '/workspace/hd-notes/screens/mole_smith', EXTRA = !!process.env.EXTRA;
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); }); p.on('response', (r) => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url().replace(/^.*\//, '')); });
    await p.addInitScript(() => { if (!sessionStorage.getItem('mst')) { sessionStorage.setItem('mst', '1'); localStorage.clear(); } });
    await p.goto(URL + '?quality=mobile&t=' + Date.now(), { timeout: 120000, waitUntil: 'load' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && Explore.on && CharView.st.gnd && typeof MoleSmith !== 'undefined' && typeof IdleMenu !== 'undefined' && typeof IdleSmithUI !== 'undefined', null, { timeout: 400000 });
    const E = (fn, a) => p.evaluate(fn, a);
    const painted = () => E(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const shot = async (name) => { await painted(); await p.screenshot({ path: SHOTS + '/' + name + '.png', timeout: 150000 }); };
    await E(() => { Explore.build(); try { FirstGoal.dismiss(); } catch (e) {} });
    // ---- the vault: bronze ore for the furnace and bronze bars for the anvil, as stacks in the vault
    const D = await E(() => { Craft.add('vault', 'ore:copper', 400); Craft.add('vault', 'ore:tin', 200); Craft.add('vault', 'ingot:bronze', 60); const sm0 = Skills.xp('smithing'); return { cfg: !!MOLE_SMITH_CFG, eq: Equip.state().companion && Equip.state().companion.id, sm0, locked: !!Craft.recLocked(Craft.SMELT[0]) }; });
    ok(D.eq === 'mole' && !D.locked, 'the Mole starts as her companion and the first bar is open to him with no unlock gate ' + JSON.stringify(D));
    // ---- 1. Art's Idle smithing row: Start opens the You / Mole picker; picking the Mole starts the loop; Stop ends it
    const showRow = () => E(() => { const last = document.querySelector('#idleMenu [data-beast-row]') || document.querySelector('#idleMenu .imPanel .imBtns') || document.querySelector('#idleMenu [data-smith-pick]') || document.querySelector('#idleMenu [data-task=smithing]'); if (last) last.scrollIntoView({ block: 'end' }); });
    const MENU_STILL = process.env.MENU_STILL || '/workspace/hd-notes/screens/idle_combat/idle_menu_skills.png';
    await E(() => { IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('task'); const a = document.getElementById('idleAway'); if (a) a.remove(); });
    await showRow(); await painted(); await p.screenshot({ path: MENU_STILL, timeout: 150000 });
    const M1 = await E(() => { IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('task'); const q = (s) => document.querySelector('#idleMenu ' + s), row = q('[data-task=smithing]'), cook = q('[data-task=cooking]'), who = row && row.querySelector('.who');
      const r0 = { row: !!(row && row.querySelector('.nm') && row.querySelector('.nm').textContent.trim() === 'Idle smithing'), start: !!(row && row.querySelector('[data-act=slist]')), startLab: row && row.querySelector('[data-act=slist]') && row.querySelector('[data-act=slist]').textContent.trim(), who: who && who.textContent.replace(/\s+/g, ' ').trim(), ico: !!(row && row.querySelector('.med.smith img') && row.querySelector('.med.smith img').getAttribute('src')), under: !!(cook && row && cook.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING) };
      const beast = q('[data-beast-row]'), rB = { none: !!(beast && beast.classList.contains('none')), mole: !!q('[data-beast-row][data-uid=mole]'), send: !!(beast && beast.querySelector('[data-act=bsend]')), sendLab: beast && beast.querySelector('[data-act=bsend]') && beast.querySelector('[data-act=bsend]').textContent.trim() };
      row.querySelector('[data-act=slist]').click(); const you = q('[data-smith-pick] [data-who=her]'), mole = q('[data-smith-pick] [data-who=mole]'), title = q('.imT');
      const r1 = { title: title && title.textContent.trim(), you: you && you.querySelector('.nm') && you.querySelector('.nm').textContent.trim(), mole: mole && mole.querySelector('.nm') && mole.querySelector('.nm').textContent.trim(), youStart: !!(you && you.querySelector('[data-act=sgo]')), moleStart: !!(mole && mole.querySelector('[data-act=sgo]')), order: !!(you && mole && you.compareDocumentPosition(mole) & Node.DOCUMENT_POSITION_FOLLOWING), back: !!q('[data-act=sback]') };
      mole.querySelector('[data-act=sgo]').click(); // (7 Dec) Start on the Mole now opens the item picker; a row's Start begins that exact recipe
      const I1 = { cats: [...document.querySelectorAll('#idleMenu [data-smith-cats] [data-act=scat]')].map((x) => x.textContent.trim()), ingots: q('[data-smith-items]') ? q('[data-smith-items]').children.length : 0, notYet: !MoleSmith.running(), swordRows: 0, lockedOff: 0 };
      q('[data-act=scat][data-cat=sword]').click(); I1.swordRows = q('[data-smith-items]').querySelectorAll('[data-act=srec][data-k=anvil]').length; I1.lockedOff = [...q('[data-smith-items]').querySelectorAll('.imRow')].filter((r) => r.querySelector('.lv') && r.querySelector('[data-act=srec]').disabled).length; I1.lockedAll = [...q('[data-smith-items]').querySelectorAll('.imRow')].filter((r) => r.querySelector('.lv')).length;
      q('[data-act=scat][data-cat=ingot]').click(); q('[data-act=srec][data-k=furnace][data-i="0"]').click(); const wr = q('[data-task=smithing].on'), wk = wr && wr.querySelector('.wk'), view = wr && wr.querySelector('[data-act=sview]'), stop = wr && wr.querySelector('[data-act=sstop]'), who2 = wr && wr.querySelector('.who');
      return { r0, rB, r1, I1, row: !!wr, who: who2 && who2.textContent.replace(/\s+/g, ' ').trim(), wk: wk && wk.textContent.trim(), view: view && view.textContent.trim(), stop: stop && stop.textContent.trim(), beside: !!(wr && view && stop && wr.querySelector('.imActs') && view.nextElementSibling === stop), beastNone: !!q('[data-beast-row].none'), beastMole: !!q('[data-beast-row][data-uid=mole]'), st: MoleSmith.state(), eq: Equip.state().companion, run: (q('.imState[data-idle-run]') || {}).textContent };
    });
    ok(M1.r0.row && M1.r0.start && M1.r0.startLab === 'Start' && !M1.r0.who && M1.r0.under, 'Idle smithing sits under Idle cooking with the skill icon, a blank who line until a pick, and Start ' + JSON.stringify(M1.r0));
    ok(M1.rB.none && !M1.rB.mole && M1.rB.send && M1.rB.sendLab === 'Send', 'the Beast row stays No beast / Send and does not show the Mole ' + JSON.stringify(M1.rB));
    ok(M1.r1.title === 'Idle smithing' && M1.r1.you === 'You' && M1.r1.mole === 'Mole' && M1.r1.youStart && M1.r1.moleStart && M1.r1.order && M1.r1.back, 'Start opens the You / Mole picker, You first ' + JSON.stringify(M1.r1));
    ok(M1.I1.cats.join() === 'Ingot,Pickaxe,Sword,Bit,Rod' && M1.I1.ingots === 8 && M1.I1.notYet && M1.I1.swordRows === 8 && M1.I1.lockedOff === M1.I1.lockedAll && M1.st.k === 'furnace' && M1.st.i === 0, 'Start on the Mole opens the item picker (Ingot / Pickaxe / Sword / Bit / Rod, locked rows off); nothing starts until a row\'s Start ' + JSON.stringify(M1.I1));
    ok(M1.row && M1.who === 'Mole' && /^Working/.test(M1.wk || '') && M1.view === 'View' && M1.stop === 'Stop' && M1.beside && M1.beastNone && !M1.beastMole && M1.st.on && M1.st.smither === 'mole' && M1.st.slot === 'c' && !M1.eq, 'picking the Mole starts him (off her side); the row shows Mole, the station chip, View and Stop; the Beast row stays No beast ' + JSON.stringify({ who: M1.who, wk: M1.wk, st: M1.st, eq: !!M1.eq }));
    const L1 = await E(() => { const cy = MoleSmith.cycle('furnace'), v0 = [Craft.get('vault', 'ore:copper'), Craft.get('vault', 'ore:tin'), Craft.get('vault', 'ingot:bronze')], x0 = Skills.xp('smithing'); MoleSmith.advance(cy * 3 + 0.2, false); const v1 = [Craft.get('vault', 'ore:copper'), Craft.get('vault', 'ore:tin'), Craft.get('vault', 'ingot:bronze')], x1 = Skills.xp('smithing');
      IdleCombat.main().at = Date.now() - 3 * 3600 * 1000; IdleCombat.accrue(Date.now(), 'away'); const v2 = [Craft.get('vault', 'ore:copper'), Craft.get('vault', 'ore:tin'), Craft.get('vault', 'ingot:bronze')], still = MoleSmith.on();
      MoleSmith.stop('stop'); IdleMenu.view('task'); return { cy, v0, v1, v2, still, off: MoleSmith.on(), xp: x1 > x0, rowOn: !!document.querySelector('#idleMenu [data-task=smithing].on'), after: MoleSmith.send({ slot: 'c' }), back: !!document.querySelector('#idleMenu [data-task=smithing].on'), beastMole: !!document.querySelector('#idleMenu [data-beast-row][data-uid=mole]') }; });
    const paid = (L1.v1[2] - L1.v0[2]);
    ok(paid === 3 && L1.v0[0] - L1.v1[0] === 2 * 3 && L1.v0[1] - L1.v1[1] === 3 && L1.xp, 'three cycles make three bronze bars straight from the vault (2 copper + 1 tin each) and pay Smithing XP ' + JSON.stringify({ cy: L1.cy, v0: L1.v0, v1: L1.v1 }));
    ok(L1.v2[2] - L1.v1[2] > 3 && L1.v2[2] - L1.v1[2] <= Math.floor(8 * 3600 * 0.5 / L1.cy) && !L1.still, 'three hours away pay half the cycles, up to the ingredients, then he stops when the vault runs dry ' + JSON.stringify({ v1: L1.v1, v2: L1.v2 }));
    ok(!L1.off && !L1.rowOn && L1.after.ok && L1.back && !L1.beastMole, 'Stop / running dry end the task; starting the Mole again lights the smithing row, not the Beast row ' + JSON.stringify(L1.after));
    await E(() => { MoleSmith.stop('stop'); Craft.add('vault', 'ore:copper', 400); Craft.add('vault', 'ore:tin', 200); });
    // ---- 1b. side slots keep their Combat locks (API); the Beast row no longer offers the Mole
    const SD = await E(() => { const q = (s) => document.querySelector('#idleMenu ' + s), U = IDLE_SLOTS.UNLOCK_LV, out = { U: JSON.stringify(U) };
      Equip.state(); if (!(Equip.state().companion && Equip.state().companion.id === 'mole') && Equip.equipCompanion) Equip.equipCompanion('mole'); out.eq0 = Equip.state().companion && Equip.state().companion.id;
      Combat.setLevel(35, S); out.open = Object.keys(U).filter((id) => id !== 'c').map((id) => id + ':' + IdleSlots.open(id)).join(',');
      IdleMenu.open(); IdleMenu.select('e'); IdleMenu.view('task'); out.beast = { none: !!q('[data-beast-row].none'), send: !!q('[data-act=bsend]'), moleRow: !!q('[data-beast-row][data-uid=mole]'), smith: !!q('[data-task=smithing]') };
      IdleMenu.view('beast'); out.pickMole = !!q('[data-beast-pick] .imRow[data-uid=mole]'); out.pickRows = [...document.querySelectorAll('#idleMenu [data-beast-pick] .imRow')].map((r) => r.getAttribute('data-uid'));
      out.lockStart = MoleSmith.send({ slot: 'e' }); /* API: he can still take an open side slot */ out.e = MoleSmith.state(); out.eq1 = Equip.state().companion && Equip.state().companion.id;
      IdleMenu.view('task'); out.rowE = { smithOn: !!q('[data-task=smithing].on'), who: (q('[data-task=smithing] .who') || {}).textContent, beastMole: !!q('[data-beast-row][data-uid=mole]'), beastNone: !!q('[data-beast-row].none') };
      out.n = MoleSmith.send({ slot: 'n' }); out.slotN = MoleSmith.slotOf();
      IdleMenu.select('nw'); out.lockTxt = (q('.imPanel .imLock') || {}).textContent; out.lockBtn = !!q('.imPanel [data-act=bsend]'); out.lockNw = MoleSmith.send({ slot: 'nw' }); IdleMenu.select('se'); out.lockSe = MoleSmith.send({ slot: 'se' }); out.still = MoleSmith.slotOf();
      Combat.setLevel(80, S); out.nw = MoleSmith.send({ slot: 'nw' }); out.slotNw = MoleSmith.slotOf(); MoleSmith.stop('stop'); out.off = !MoleSmith.on(); IdleMenu.close(); return out; });
    ok(SD.open === 'n:true,ne:true,e:true,se:false,s:false,sw:false,w:false,nw:false' && /"n":10,"ne":20,"e":30,"se":40,"s":50,"sw":60,"w":70,"nw":80/.test(SD.U), 'the side slots open at Combat Lv 10 / 20 / 30 / 40 / 50 / 60 / 70 / 80 (Lv 35: n, ne, e open) ' + SD.open);
    ok(SD.beast.none && !SD.beast.moleRow && SD.beast.smith && !SD.pickMole, 'on a side slot the Idle smithing row is there and the Beast picker does not offer the Mole ' + JSON.stringify({ beast: SD.beast, pick: SD.pickRows }));
    ok(SD.lockStart.ok && SD.e.slot === 'e' && SD.eq0 === 'mole' && SD.eq1 == null && SD.rowE.smithOn && /Mole/.test(SD.rowE.who || '') && SD.rowE.beastNone && !SD.rowE.beastMole, 'API send to slot E still unequips him and the smithing row (not the Beast row) shows him Working ' + JSON.stringify(SD.rowE));
    ok(SD.n.ok && SD.slotN === 'n', 'he works one slot at a time: Send to N moves him there ' + JSON.stringify([SD.n, SD.slotN]));
    ok(/Combat Lv 80/.test(SD.lockTxt || '') && SD.lockNw.why === 'locked' && SD.lockSe.why === 'locked' && SD.still === 'n', 'locked side slots keep their lock: MoleSmith.start refuses with why "locked", he stays where he was ' + JSON.stringify([SD.lockTxt, SD.lockNw, SD.lockSe, SD.still]));
    ok(SD.nw.ok && SD.slotNw === 'nw' && SD.off, 'once the slot opens (Lv 80) he can take NW; Stop takes him off the job ' + JSON.stringify([SD.nw, SD.slotNw]));
    await E(() => { MoleSmith.stop('stop'); Craft.add('vault', 'ore:copper', 400); Craft.add('vault', 'ore:tin', 200); });
    // ---- the Ledge room: the actor, the vault carry and the furnace
    const J = await E(() => { MoleSmith.manual = true; MoleSmith.hold = true; IdleCombat.hold(true); IdleMenu.close(); const V = CharView, st = V.st, HM = V.HM; document.querySelector('nav#tabs [data-tab=home]').click(); st.paused = true; V.sim(1 / 30, 30); if (HM.mode !== 'in') V.setHomeMode('in'); V.sim(1 / 30, 10); if (HM.area === 'basement') V.bsTo('ledge');
      const r = MoleSmith.send({ slot: 'c', k: 'furnace', i: 0 }); return { r, mode: HM.mode, area: HM.area }; });
    const sim = (n) => E((n) => { CharView.st.noRender = false; CharView.advance(0, n); }, n || 3);
    const ready = await p.waitForFunction(() => { CharView.advance(0, 2); const a = MoleSmith.actor; return !!(a.g && a.g.visible); }, null, { timeout: 240000, polling: 'raf' }).then(() => true, () => false);
    ok(J.r.ok && J.mode === 'in' && J.area !== 'basement' && ready, 'the Mole is in the Ledge room working the furnace ' + JSON.stringify(J));
    const at = async (ph, f, name) => { await E(([ph, f]) => { MoleSmith.hold = true; MoleSmith.at(ph, f); }, [ph, f]); await sim(4); const st = await E(() => MoleSmith.state()); if (name) await shot(name); return st; };
    const viewOk = await E(() => { const o = MoleSmith.view(); return { o, hook: CharView.st.homeCam != null, v: MoleSmith.state().viewing }; });
    const T1 = await at('take', 0.8, 'mole_smith_a_vault_carry_take'); const T2 = await at('carry', 0.5, 'mole_smith_a_vault_carry'); const T3 = await at('feed', 0.35, 'mole_smith_b_furnace_feed'); if (EXTRA) { await at('carry', 0.15, 'x_carry15'); await at('carry', 0.85, 'x_carry85'); await at('feed', 0.65, 'x_feed65'); await at('tend', 0.5, 'x_tend'); await at('bring', 0.5, 'x_bring'); await at('drop', 0.4, 'x_drop'); }
    ok(viewOk.o && viewOk.hook && viewOk.v && T2.phase === 'carry' && T2.item === 'ore' && T2.pos[0] > -3.0 && T2.pos[0] < -0.7 && T3.phase === 'feed' && T3.item === 'ore' && Math.abs(T3.pos[0] + 0.7) < 0.2 && T1.item === 'ore', 'View frames him; he carries the ore from the vault toward the furnace and feeds it into the mouth ' + JSON.stringify({ T1: T1.item, T2: [T2.phase, T2.item, T2.pos.map((v) => +v.toFixed(2))], T3: [T3.phase, T3.item, T3.pos.map((v) => +v.toFixed(2))] }));
    // ---- the anvil: the hop onto the face and the swing with the forge hammer scaled down
    await E(() => { MoleSmith.recall(); MoleSmith.send({ slot: 'c', k: 'anvil', i: 0 }); });
    const U1 = await at('place', 0.5, EXTRA ? 'x_place' : null), U2 = await at('hopUp', 0.7, 'mole_smith_c_anvil_hop'); if (EXTRA) { await at('hopUp', 0.2, 'x_hop20'); await at('hopUp', 0.85, 'x_hop85'); await at('swing', 0.02, 'x_swing02'); await at('swing', 0.09, 'x_swing09'); await at('hopDn', 0.5, 'x_hopdn'); await at('bring', 0.5, 'x_bring_a'); }
    const U3 = await at('swing', 0.07, null), U4 = await at('swing', 0.14, 'mole_smith_d_anvil_swing');
    const G = await E(() => { const A = MoleSmith.actor, HM = CharView.HM, ham = A.ham, hd = ham.userData.head.clone(), w = ham.localToWorld(hd), l = HM.anvilBody.worldToLocal(w.clone()), top = HM.anvilBody.localToWorld(new THREE.Vector3(0, 0.528, 0)), ing = A.item.ingot, fl = A.g.position.y;
      return { head: [l.x, l.y, l.z], top: top.y, ingot: ing.visible ? ing.position.distanceTo(w) : null, scale: ham.scale.x, name: ham.name, face: [fl, HM.anvilBody.localToWorld(new THREE.Vector3(0, 0.528, 0)).y] }; });
    ok(U2.y > 0 || U2.pos[1] > 0.2, 'the hop onto the anvil leaves the floor (an arc) ' + JSON.stringify(U2.pos));
    ok(U3.hammer && U4.hammer && G.name === 'smithHammer' && G.scale < 1 && Math.abs(G.face[0] - G.face[1]) < 0.02, 'he stands on the anvil face and holds Theus\' forge hammer scaled to ' + G.scale);
    ok(G.head[0] > -0.37 && G.head[0] < 0.25 && Math.abs(G.head[2]) < 0.12 && G.head[1] > 0.44 && G.head[1] < 0.62 && G.ingot != null && G.ingot < 0.07, 'at the strike the hammer head is on the anvil face, on the work piece ' + JSON.stringify({ head: G.head.map((v) => +v.toFixed(3)), ingot: G.ingot }));
    // ---- View: the camera follows him; a tap on the scene releases it
    const W1 = await E(() => { const V = CharView, cam = V.cam || null, A = MoleSmith.actor, st = MoleSmith.state(); return { hook: V.st.homeCam != null, d: cam ? cam.position.distanceTo(A.g.position) : null }; });
    const cr = await E(() => { const r = document.querySelector('#charWrap canvas').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }); await p.touchscreen.tap(cr[0] + 14, cr[1] + cr[3] * 0.4);
    const W2 = await E(() => ({ hook: CharView.st.homeCam != null, v: MoleSmith.state().viewing }));
    ok(W1.hook && (W1.d == null || W1.d < 4) && !W2.hook && !W2.v, 'View keeps the camera on him, and a tap on the scene gives it back ' + JSON.stringify({ W1, W2 }));
    // ---- the Idle Menu smithing row with him on it (View beside Stop, station chip); the Beast row stays No beast
    await E(() => { MoleSmith.hold = true; MoleSmith.unview(); MoleSmith.stop('stop'); MoleSmith.send({ slot: 'c', k: 'furnace', i: 0 }); MoleSmith.at('feed', 0.4); document.querySelector('nav#tabs [data-tab=home]').click(); CharView.st.noRender = false; CharView.advance(0, 4); Combat.setLevel(80, S); IdleMenu.open(); IdleMenu.select('e'); IdleMenu.view('task'); });
    await showRow();
    const rowOk = await E(() => { const r = document.querySelector('#idleMenu [data-task=smithing].on'), wk = r && r.querySelector('.wk'), view = r && r.querySelector('[data-act=sview]'), stop = r && r.querySelector('[data-act=sstop]'), who = r && r.querySelector('.who'), beast = document.querySelector('#idleMenu [data-beast-row]');
      return { nm: r && r.querySelector('.nm') && r.querySelector('.nm').textContent.trim(), who: who && who.textContent.replace(/\s+/g, ' ').trim(), wk: wk && wk.textContent.trim(), view: view && view.textContent.trim(), stop: stop && stop.textContent.trim(), beside: !!(r && view && stop && r.querySelector('.imActs') && view.nextElementSibling === stop), station: MoleSmith.station(), name: MoleSmith.stationName(), beast: beast && beast.classList.contains('none') && !!(beast.querySelector('[data-act=bsend]')), combat: /Idle combat/.test((document.querySelector('#idleMenu [data-task=smithing]') || {}).innerText || '') }; });
    await shot('idle_smithing_mole_working'); await shot('mole_view_a_idle_row');
    ok(rowOk.nm === 'Idle smithing' && rowOk.who === 'Mole' && rowOk.wk === 'Working · Furnace' && rowOk.station === 'furnace' && rowOk.name === 'Furnace' && rowOk.view === 'View' && rowOk.stop === 'Stop' && rowOk.beside && rowOk.beast && !rowOk.combat, 'the Idle smithing row shows Mole, Working · Furnace, View beside Stop; the Beast row is No beast; the card does not read Idle combat ' + JSON.stringify(rowOk));
    // View on the row calls MoleSmith.view() and closes the menu
    await E(() => (document.querySelector('#idleMenu [data-act=sview]') || { click() {} }).click());
    const opened = await E(() => { CharView.st.noRender = false; CharView.advance(0, 6); return { menu: !!(document.querySelector('#idleMenu') && document.querySelector('#idleMenu').classList.contains('on')), viewing: MoleSmith.state().viewing, hook: CharView.st.homeCam != null, tab: (document.querySelector('nav#tabs button.on') || {}).getAttribute('data-tab') }; });
    await shot('mole_view_b_opened');
    ok(!opened.menu && opened.viewing && opened.hook, 'View on the Working row closes the Idle Menu and frames him at the station ' + JSON.stringify(opened));
    // his pet view, while smithing, gets the same View button beside Feed; Nearby follows the real distance (smithing does not force Not nearby)
    await E(() => { MoleSmith.unview(); PetView.setDist(() => 2); PetView.open({ kind: 'mole' }); });
    const PV1 = await E(() => { const r = document.querySelector('#modalBody .petv'), frow = r && r.querySelector('.frow'), view = frow && frow.querySelector('[data-pv=mview]'), feed = frow && frow.querySelector('[data-pv=feed]'), st = frow && frow.querySelector('.st');
      return { view: view && view.textContent.trim(), ghost: !!(view && view.classList.contains('ghost')), feed: !!(feed && feed.nextElementSibling === view), chip: st && st.textContent.trim(), near: PetView.near({ kind: 'mole' }), might: /might/i.test(r.innerText) }; });
    await shot('mole_view_c_pet_view');
    ok(PV1.view === 'View' && PV1.ghost && PV1.feed && PV1.chip === 'Nearby' && PV1.near && !PV1.might, 'pet view while smithing: View (ghost) sits beside Feed; at 2 m he is Nearby ' + JSON.stringify(PV1));
    await E(() => { PetView.setDist(() => 12); PetView.refresh(); });
    const PV2 = await E(() => { const st = document.querySelector('#modalBody .petv .frow .st'); return { chip: st && st.textContent.trim(), near: PetView.near({ kind: 'mole' }), view: !!document.querySelector('#modalBody [data-pv=mview]') }; });
    ok(PV2.chip === 'Not nearby' && !PV2.near && PV2.view, 'at 12 m Feed reads Not nearby for the real distance, and View stays ' + JSON.stringify(PV2));
    await E(() => { document.querySelector('#modalBody [data-pv=mview]').click(); });
    const PV3 = await E(() => ({ open: PetView.isOpen(), viewing: MoleSmith.state().viewing, hook: CharView.st.homeCam != null }));
    ok(!PV3.open && PV3.viewing && PV3.hook, 'View on the pet view closes it and frames him ' + JSON.stringify(PV3));
    await E(() => { MoleSmith.unview(); PetView.setDist(null); PetView.close(); });
    // ---- a side slot: the loop is the same, only the slot differs; the smithing row (not the Beast row) shows View and the station chip
    await E(() => { MoleSmith.stop('stop'); MoleSmith.send({ slot: 'e', k: 'anvil', i: 0 }); MoleSmith.view(); });
    const Sw = await at('swing', 0.14, 'mole_smith_g_side_slot_working');
    await E(() => { MoleSmith.unview(); MoleSmith.hold = true; IdleMenu.open(); IdleMenu.select('e'); IdleMenu.view('task'); });
    await showRow();
    const sideRow = await E(() => { const r = document.querySelector('#idleMenu [data-task=smithing].on'), sel = document.querySelector('#idleMenu .imSlot.sel'), beast = document.querySelector('#idleMenu [data-beast-row]');
      return { wk: r && r.querySelector('.wk') && r.querySelector('.wk').textContent.trim(), view: !!(r && r.querySelector('[data-act=sview]')), stop: !!(r && r.querySelector('[data-act=sstop]')), who: r && r.querySelector('.who') && r.querySelector('.who').textContent.replace(/\s+/g, ' ').trim(), slot: MoleSmith.slotOf(), sel: sel && sel.getAttribute('data-slot'), beastNone: !!(beast && beast.classList.contains('none')), beastMole: !!(beast && beast.getAttribute('data-uid') === 'mole') }; });
    await shot('mole_smith_f_side_slot');
    await E(() => { IdleMenu.close(); MoleSmith.stop('stop'); Combat.setLevel(1, S); });
    ok(Sw.phase === 'swing' && Sw.hammer && Sw.slot === 'e' && sideRow.slot === 'e' && sideRow.who === 'Mole' && sideRow.wk === 'Working · Anvil' && sideRow.view && sideRow.stop && sideRow.beastNone && !sideRow.beastMole, 'side slot E: the same loop (anvil swing with the hammer); the smithing row shows Working · Anvil and View beside Stop; the Beast row stays No beast ' + JSON.stringify(sideRow));
    // ---- 8. (Dominic 6 Dec 2026: "idle smithing for the main character and the mole being a selection") HER smithing: the same loop as an idle task in the centre slot, on her own legs, with her own furnace reach and anvil strike
    await E(() => { MoleSmith.unview(); MoleSmith.recall(); Craft.add('vault', 'ore:copper', 400); Craft.add('vault', 'ore:tin', 200); Craft.add('vault', 'ingot:bronze', 60); Combat.setLevel(1, S); });
    const H1 = await E(() => { MoleSmith.setSmither('her'); const out = {}, x0 = Skills.xp('smithing'), v0 = Craft.get('vault', 'ingot:bronze'), canRun = TetherPorts.canRun; out.pref = MoleSmith.smither(); out.none = !IdleCombat.main();
      TetherPorts.canRun = () => false; out.port = MoleSmith.start({ k: 'furnace', i: 0 }); TetherPorts.canRun = canRun; out.portMain = !!IdleCombat.main(); out.side = MoleSmith.start({ smither: 'her', slot: 'n' });
      out.r = MoleSmith.start({ k: 'furnace', i: 0 }); const m = IdleCombat.main(); out.main = m && { mode: m.mode, smither: m.smither, slot: m.slot, state: m.state }; out.lock = IdleCombat.lockedIn(); const ls = LumenCircle.slot('c'); out.task = ls && ls.task; out.moleOn = MoleSmith.on(); out.who = MoleSmith.state().smither;
      const cy = MoleSmith.cycle('furnace'); out.cy = cy; MoleSmith.advance(cy * 3 + 0.2, false); out.made = MoleSmith.state().made; out.bars = Craft.get('vault', 'ingot:bronze') - v0; out.xp = Skills.xp('smithing') > x0;
      const v1 = Craft.get('vault', 'ingot:bronze'); IdleCombat.main().at = Date.now() - 3600 * 1000; IdleCombat.accrue(Date.now(), 'away'); out.away = Craft.get('vault', 'ingot:bronze') - v1; out.awayWant = Math.floor((1800 + 0.2) / cy); out.stillOn = MoleSmith.running();
      const sw = MoleSmith.setSmither('mole'); out.sw = { ok: sw.ok, who: IdleCombat.main().smither, on: MoleSmith.on(), slot: MoleSmith.slotOf(), same: IdleCombat.main() === m }; out.bad = MoleSmith.setSmither('x').ok; const bk = MoleSmith.setSmither('her'); out.back = { ok: bk.ok, who: IdleCombat.main().smither, on: MoleSmith.on() };
      IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('task'); out.menu = !!document.querySelector('#idleMenu .imPanel'); IdleMenu.close();
      MoleSmith.stop('stop'); out.stopped = !IdleCombat.main() && !MoleSmith.running(); const l2 = LumenCircle.slot('c'); out.slotFree = !(l2 && l2.task); return out; });
    ok(H1.pref === 'her' && H1.none && H1.port.why === 'port' && !H1.portMain && H1.side.why === 'slot', 'smithing defaults to her; a locked tether port refuses it and a side slot is the Mole\'s only ' + JSON.stringify([H1.pref, H1.port, H1.side]));
    ok(H1.r.ok && H1.main.mode === 'smithing' && H1.main.smither === 'her' && H1.main.slot === 'c' && H1.lock === 'smithing' && H1.task === 'idle:smith' && !H1.moleOn && H1.who === 'her', 'her task is S.idle.main like mining / cooking (centre slot, the lock-in reads it, the slot is linked) ' + JSON.stringify([H1.main, H1.lock, H1.task]));
    ok(H1.made === 3 && H1.bars === 3 && H1.xp && H1.cy > 10.3 && H1.cy < 10.5, 'the loop is unchanged: 10.4 s a cycle, three cycles make three bars from the vault and pay her Smithing XP ' + JSON.stringify([H1.cy, H1.made, H1.bars]));
    ok(H1.away === H1.awayWant && H1.away > 100 && H1.stillOn, 'an hour away pays half the cycles through the idle timer (' + H1.away + ')');
    ok(H1.sw.ok && H1.sw.who === 'mole' && H1.sw.on && H1.sw.slot === 'c' && H1.sw.same && !H1.bad && H1.back.ok && H1.back.who === 'her' && !H1.back.on, 'setSmither hands the same task to the Mole and back ' + JSON.stringify([H1.sw, H1.back]));
    ok(H1.menu && H1.stopped && H1.slotFree, 'the Idle Menu still opens with her task on; stop ends it and frees the slot ' + JSON.stringify([H1.menu, H1.stopped, H1.slotFree]));
    // her route: the anvil (walk + hammer), the furnace (reach), the vault; the Mole's body is hidden
    const spot = (k) => E((k) => CharView.smithSpot(k), k), near = (a, b) => Math.hypot(a.x - b[0], a.z - b[2]) < 0.35;
    await E(() => { Craft.add('vault', 'ore:copper', 400); Craft.add('vault', 'ore:tin', 200); MoleSmith.start({ smither: 'her', k: 'anvil', i: 0 }); MoleSmith.at('hopUp', 0.3); CharView.sim(1 / 30, 200); });
    const HA = await E(() => { const w = CharView.work, G = CharView.st.gnd, st = MoleSmith.state(), a = MoleSmith.actor; return { w: { on: w.on, kind: w.kind, clip: w.clip, ham: !!(w.hammer && w.hammer.inHand), hw: w.w }, st: { phase: st.phase, near: st.near, pos: st.pos, her: st.her, hammer: st.hammer }, g: { x: G.x, z: G.z }, mole: !!(a.g && a.g.visible), pick: w.pickInHand }; });
    const sa = await spot('anvil');
    ok(HA.w.on && HA.w.kind === 'anvil' && HA.w.clip === 'hammer' && HA.w.ham && HA.w.hw > 0.9 && !HA.w.pick && Math.hypot(HA.g.x - sa.x, HA.g.z - sa.z) < 0.35 && !HA.mole && HA.st.her.arrived, 'she walked to the anvil spot and works it with her own hammer in her right hand (pickaxe stowed), the Mole is not there ' + JSON.stringify(HA));
    await E(() => { const V = CharView, HM = V.HM, G = V.st.gnd; /* a wider 3/4 view: her full figure, the anvil and the hammer in frame */
      const frames = {
        wide: (cam) => { cam.position.set(HM.anvil.position.x + 2.55, 2.05, G.z + 2.85); cam.lookAt(G.x - 0.05, 0.82, G.z - 0.55); },
        wide_b: (cam) => { cam.position.set(HM.anvil.position.x + 3.15, 2.35, G.z + 2.2); cam.lookAt(G.x, 0.7, HM.anvil.position.z + 0.15); },
        wide_c: (cam) => { cam.position.set(G.x + 1.15, 1.85, G.z + 3.15); cam.lookAt(HM.anvil.position.x, 0.75, HM.anvil.position.z + 0.1); }
      };
      window.__herCam = frames; V.st.homeCam = frames.wide; });
    const HS = [];
    for (const [f, name] of [[0.14, 'wide'], [0.5, 'wide_b'], [0.08, 'wide_c']]) { await E((a) => { MoleSmith.at('swing', a.f); CharView.st.homeCam = window.__herCam[a.name]; CharView.sim(1 / 30, 3); CharView.st.noRender = false; CharView.advance(0, 4); }, { f, name }); HS.push(await E(() => { const w = CharView.work; return { u: +w.u.toFixed(2), kind: w.kind, ham: !!(w.hammer && w.hammer.inHand) }; })); await shot('her_smith_anvil_' + name); }
    await E(() => { CharView.st.homeCam = null; window.__herCam = null; });
    ok(HS.every((h) => h.kind === 'anvil' && h.ham) && new Set(HS.map((h) => h.u)).size === 3, 'her forge strike plays through the swing phase (wide stills of her at the anvil) ' + JSON.stringify(HS));
    const HF = await E(() => { MoleSmith.stop('x'); MoleSmith.start({ smither: 'her', k: 'furnace', i: 0 }); MoleSmith.at('feed', 0.5); CharView.sim(1 / 30, 200); const w = CharView.work, G = CharView.st.gnd; return { w: { on: w.on, kind: w.kind, clip: w.clip, ham: !!w.hammer }, g: { x: G.x, z: G.z }, ph: MoleSmith.state().phase, ch: MoleSmith.stationName() }; });
    const sf = await spot('furnace');
    ok(HF.w.on && HF.w.kind === 'furnace' && HF.w.clip === 'reach' && !HF.w.ham && Math.hypot(HF.g.x - sf.x, HF.g.z - sf.z) < 0.35 && HF.ph === 'feed' && HF.ch === 'Furnace', 'at the furnace she plays her own reach, bare-handed ' + JSON.stringify(HF));
    const HV = await E(() => { MoleSmith.at('drop', 0.2); CharView.sim(1 / 30, 200); const w = CharView.work, G = CharView.st.gnd; return { on: w.on, g: { x: G.x, z: G.z }, ch: MoleSmith.stationName() }; });
    const sv = await spot('vault');
    ok(!HV.on && Math.hypot(HV.g.x - sv.x, HV.g.z - sv.z) < 0.35 && HV.ch === 'Vault', 'back at the vault she stands, hands free ' + JSON.stringify(HV));
    await E(() => { MoleSmith.stop('x'); MoleSmith.manual = false; MoleSmith.hold = false; IdleCombat.hold(false); });
    // ---- Art's Idle smithing row stills: idle You, the picker, You working; the centre running card says Idle smithing, not Idle combat
    await E(() => { Combat.setLevel(80, S); MoleSmith.setSmither('her'); MoleSmith.stop('stop'); IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('task'); });
    await showRow(); await shot('idle_smithing_idle_you');
    await E(() => (document.querySelector('#idleMenu [data-task=smithing] [data-act=slist]') || document.querySelector('#idleMenu [data-act=sside]') || { click() {} }).click());
    await showRow(); await shot('idle_smithing_picker');
    const Y0 = await E(() => { document.querySelector('#idleMenu [data-act=sgo][data-who=her]').click(); document.querySelector('#idleMenu [data-act=srec][data-k=furnace][data-i="0"]').click(); return { on: MoleSmith.running(), who: MoleSmith.smither(), main: IdleCombat.main() && IdleCombat.main().mode }; });
    await showRow(); await shot('idle_smithing_you_working');
    const Y1 = await E(() => { const r = document.querySelector('#idleMenu [data-task=smithing].on'), who = r && r.querySelector('.who'), wk = r && r.querySelector('.wk'), ch = r && r.parentElement && r.parentElement.querySelector('[data-act=slist]'), stop = document.querySelector('#idleMenu [data-act=sstop]'), beast = document.querySelector('#idleMenu [data-beast-row]');
      IdleMenu.select('c'); IdleMenu.view(''); /* the centre home running card */
      const card = (document.querySelector('#idleMenu .imState') || document.querySelector('#idleMenu .imT') || {}).textContent || '';
      const scroll = (document.querySelector('#idleMenu .imScroll') || {}).innerText || '';
      return { who: who && who.textContent.replace(/\s+/g, ' ').trim(), wk: wk && wk.textContent.trim(), change: ch && ch.textContent.trim(), stop: stop && stop.textContent.trim(), beastNone: !!(beast && beast.classList.contains('none')), card, scroll, combat: /Idle combat/.test(scroll + ' ' + card) }; });
    ok(Y0.on && Y0.who === 'her' && Y0.main === 'smithing' && Y1.who.replace(Y1.wk || '', '').trim() === 'You' && Y1.wk === 'Working' && Y1.change === 'Change' && Y1.stop === 'Stop' && Y1.beastNone && !Y1.combat && /Idle smithing/.test(Y1.card + ' ' + Y1.scroll), 'when she is working the row shows You, Working, Change and Stop; the running card says Idle smithing, not Idle combat ' + JSON.stringify(Y1));
    await E(() => { IdleMenu.close(); MoleSmith.stop('stop'); });
    // ---- 7 Dec: the combat row has no You line; a ring slot picks the item too; map taps never end his job; a halt shows why; a View puts her back
    const N1 = await E(() => { Craft.add('vault', 'ore:copper', 400); Craft.add('vault', 'ore:tin', 200); Craft.add('vault', 'ingot:bronze', 60); Combat.setLevel(80, S); IdleCombat.setFighter('her'); IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('task'); const q = (x) => document.querySelector('#idleMenu ' + x), c = q('[data-task=combat]');
      const out = { combatWho: !!(c && c.querySelector('.who')), combatNm: c && c.querySelector('.nm').textContent.trim() };
      IdleMenu.select('e'); IdleMenu.view('task'); q('[data-act=sside]').click(); out.ringView = q('.imPanel') && q('.imPanel').dataset.view; out.ringItems = !!q('[data-smith-items]'); out.ringStarted = MoleSmith.running();
      q('[data-act=scat][data-cat=sword]').click(); const sw = q('[data-act=srec][data-k=anvil]:not([disabled])'); out.swordRow = !!sw; if (sw) sw.click(); const s1 = MoleSmith.state(); out.ring = { slot: s1.slot, k: s1.k, out: s1.out, mole: s1.mole }; out.after = q('.imPanel') && q('.imPanel').dataset.view; IdleMenu.close(); return out; });
    ok(!N1.combatWho && N1.combatNm === 'Idle combat', 'the idle combat row shows no You / Beast line before the pick screen ' + JSON.stringify({ who: N1.combatWho, nm: N1.combatNm }));
    ok(N1.ringView === 'sitem' && N1.ringItems && !N1.ringStarted && N1.swordRow && N1.ring.slot === 'e' && N1.ring.k === 'anvil' && N1.ring.out === 'tool:sword_bronze' && N1.ring.mole && N1.after !== 'sitem', 'on a ring slot the Mole\'s Start opens the item picker too; a sword row starts that sword on that slot ' + JSON.stringify(N1));
    const N2 = await E(() => { MoleSmith.stop('stop'); setTab('city'); MoleSmith.send({ slot: 'c', k: 'furnace', i: 0 }); const m0 = IdleCombat.main(), w = !!(m0 && m0.mode === 'smithing' && m0.smither === 'mole'); let err = null; try { Explore.tap({ clientX: 10, clientY: 10, preventDefault() {} }); } catch (e) { err = String(e).slice(0, 80); } IdleCombat.flush && IdleCombat.flush(); return { w, still: !!IdleCombat.main() && MoleSmith.on(), err, tab: ui.tab }; });
    ok(N2.w && N2.still, 'a tap on the map (leaving the house, walking off) does not end the Mole\'s idle smithing ' + JSON.stringify(N2));
    const N4 = await E(() => { Craft.add('vault', 'ore:copper', 400); MoleSmith.stop('stop'); MoleSmith.send({ slot: 'c', k: 'furnace', i: 0 }); Craft.moleDraw(() => Craft.add('vault', 'ore:copper', -Craft.get('vault', 'ore:copper'))); MoleSmith.advance(MoleSmith.cycle('furnace') * 2 + 0.1, false); const h = MoleSmith.halted(); IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('task'); const r = document.querySelector('#idleMenu [data-task=smithing] .halt'); const out = { running: MoleSmith.running(), h, txt: r && r.textContent.trim() }; IdleMenu.close(); Craft.add('vault', 'ore:copper', 400); MoleSmith.send({ slot: 'c', k: 'furnace', i: 0 }); out.cleared = MoleSmith.halted(); MoleSmith.stop('stop'); return out; });
    ok(!N4.running && N4.h === 'ore' && N4.txt === 'Out of ore' && N4.cleared == null, 'running out of ore stops him and the row says why; the next Start clears it ' + JSON.stringify(N4));
    const N5 = await E(() => { MoleSmith.stop('stop'); setTab('city'); MoleSmith.send({ slot: 'c', k: 'furnace', i: 0 }); const t0 = ui.tab; MoleSmith.view(); const t1 = ui.tab; MoleSmith.unview(); return { t0, t1 }; });
    await p.waitForTimeout(600); const N6 = await E(() => { const t = ui.tab; MoleSmith.stop('stop'); return t; });
    ok(N5.t0 === 'city' && N5.t1 === 'home' && N6 === 'city', 'a View shows the Ledge, and when it ends she is put back where she came from ' + JSON.stringify({ N5, back: N6 }));
    ok(errs.length === 0, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));

  } catch (e) { console.error(e); fails++; } finally { await b.close(); }
  console.log(fails ? 'FAILED ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
