// (Dominic 6 Dec 2026) Mole idle smithing (src/mole_smith.js, src/mole_smith_data.js): the Mole, a 5-star Pet, is sent to an idle slot from the Idle Menu's own Beast row and works the Ledge's vault / furnace / anvil loop.
//  1. Send from the Idle Menu (the Beast row's Send / Recall): he comes off her side, one item per cycle comes out of the vault's ore and goes back into it, time away pays half, Recall stops it
//  2. the vault carry, the furnace feed (stills), 3. the hop onto the anvil and the swing with Theus' forge hammer scaled down (stills; the head lands on the work piece, on the anvil face),
//  4. View: the Ledge camera follows him and a tap on the scene releases it, 5. the Idle Menu slot (still). Waits on game state (no fixed delays). Stills: SHOTS=dir (default /workspace/hd-notes/screens/mole_smith); EXTRA=1 adds more phases.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS || '/workspace/hd-notes/screens/mole_smith', EXTRA = !!process.env.EXTRA;
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    await p.addInitScript(() => { if (!sessionStorage.getItem('mst')) { sessionStorage.setItem('mst', '1'); localStorage.clear(); } });
    await p.goto(URL + '?quality=mobile&t=' + Date.now(), { timeout: 120000, waitUntil: 'load' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && Explore.on && CharView.st.gnd && typeof MoleSmith !== 'undefined' && typeof IdleMenu !== 'undefined', null, { timeout: 400000 });
    const E = (fn, a) => p.evaluate(fn, a);
    const painted = () => E(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const shot = async (name) => { await painted(); await p.screenshot({ path: SHOTS + '/' + name + '.png', timeout: 150000 }); };
    await E(() => { Explore.build(); try { FirstGoal.dismiss(); } catch (e) {} });
    // ---- the vault: bronze ore for the furnace and bronze bars for the anvil, as stacks in the vault
    const D = await E(() => { Craft.add('vault', 'ore:copper', 400); Craft.add('vault', 'ore:tin', 200); Craft.add('vault', 'ingot:bronze', 60); const sm0 = Skills.xp('smithing'); return { cfg: !!MOLE_SMITH_CFG, eq: Equip.state().companion && Equip.state().companion.id, sm0, locked: !!Craft.recLocked(Craft.SMELT[0]) }; });
    ok(D.eq === 'mole' && !D.locked, 'the Mole starts as her companion and the first bar is open to him with no unlock gate ' + JSON.stringify(D));
    // ---- 1. Send from the Idle Menu: the Beast row, the picker row, Send; then the loop and Recall
    const M1 = await E(() => { IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('task'); const q = (s) => document.querySelector('#idleMenu ' + s), r0 = { none: !!q('[data-beast-row].none'), sendOn: !!q('[data-act=bsend]') && !q('[data-act=bsend]').disabled };
      q('[data-act=bsend]').click(); const row = q('[data-beast-pick] .imRow[data-uid=mole]'), r1 = { pick: !!row, name: row ? row.querySelector('.nm').textContent : null, lv: row ? row.querySelector('.dl').textContent : null };
      row.querySelector('[data-act=bgo]').click(); const wr = q('[data-beast-row][data-uid=mole]'); return { r0, r1, row: !!wr, wk: wr ? !!wr.querySelector('.wk') : false, recall: wr ? !!wr.querySelector('[data-act=brecall]') : false, st: MoleSmith.state(), eq: Equip.state().companion };
    });
    ok(M1.r0.none && M1.r0.sendOn && M1.r1.pick && M1.r1.name === 'Mole' && /^Lv \d+ · /.test(M1.r1.lv) && M1.row && M1.wk && M1.recall && M1.st.on && M1.st.slot === 'c' && !M1.eq, 'the Idle Menu Beast row offers the Mole (Send), then shows him Working with Recall; he comes off her side ' + JSON.stringify({ r1: M1.r1, st: M1.st, eq: !!M1.eq }));
    const L1 = await E(() => { const cy = MoleSmith.cycle('furnace'), v0 = [Craft.get('vault', 'ore:copper'), Craft.get('vault', 'ore:tin'), Craft.get('vault', 'ingot:bronze')], x0 = Skills.xp('smithing'); MoleSmith.advance(cy * 3 + 0.2, false); const v1 = [Craft.get('vault', 'ore:copper'), Craft.get('vault', 'ore:tin'), Craft.get('vault', 'ingot:bronze')], x1 = Skills.xp('smithing');
      const s = JSON.parse(JSON.stringify(S.mole.smith)); s.last = Date.now() - 3 * 3600 * 1000; S.mole.smith.last = s.last; MoleSmith.step(); const v2 = [Craft.get('vault', 'ore:copper'), Craft.get('vault', 'ore:tin'), Craft.get('vault', 'ingot:bronze')], still = MoleSmith.on();
      MoleSmith.recall(); return { cy, v0, v1, v2, still, off: MoleSmith.on(), xp: x1 > x0, row: !!document.querySelector('#idleMenu [data-beast-row][data-uid=mole]'), after: MoleSmith.start({ slot: 'c' }), back: !!document.querySelector('#idleMenu [data-beast-row][data-uid=mole]') }; });
    const per = 2, paid = (L1.v1[2] - L1.v0[2]);
    ok(paid === 3 && L1.v0[0] - L1.v1[0] === 2 * 3 && L1.v0[1] - L1.v1[1] === 3 && L1.xp, 'three cycles make three bronze bars straight from the vault (2 copper + 1 tin each) and pay Smithing XP ' + JSON.stringify({ cy: L1.cy, v0: L1.v0, v1: L1.v1 }));
    ok(L1.v2[2] - L1.v1[2] > 3 && L1.v2[2] - L1.v1[2] <= Math.floor(8 * 3600 * 0.5 / L1.cy) && !L1.still, 'three hours away pay half the cycles, up to the ingredients, then he stops when the vault runs dry ' + JSON.stringify({ v1: L1.v1, v2: L1.v2 }));
    ok(!L1.off && !L1.row && L1.after.ok && L1.back, 'Recall / running dry take him off the slot and his row; sending him again works ' + JSON.stringify(L1.after));
    await E(() => { MoleSmith.recall(); Craft.add('vault', 'ore:copper', 400); Craft.add('vault', 'ore:tin', 200); });
    // ---- the Ledge room: the actor, the vault carry and the furnace
    const J = await E(() => { MoleSmith.manual = true; MoleSmith.hold = true; IdleMenu.close(); const V = CharView, st = V.st, HM = V.HM; document.querySelector('nav#tabs [data-tab=home]').click(); st.paused = true; V.sim(1 / 30, 30); if (HM.mode !== 'in') V.setHomeMode('in'); V.sim(1 / 30, 10); if (HM.area === 'basement') V.bsTo('ledge');
      const r = MoleSmith.start({ slot: 'c', k: 'furnace', i: 0 }); return { r, mode: HM.mode, area: HM.area }; });
    const sim = (n) => E((n) => { CharView.st.noRender = false; CharView.advance(0, n); }, n || 3);
    const ready = await p.waitForFunction(() => { CharView.advance(0, 2); const a = MoleSmith.actor; return !!(a.g && a.g.visible); }, null, { timeout: 240000, polling: 'raf' }).then(() => true, () => false);
    ok(J.r.ok && J.mode === 'in' && J.area !== 'basement' && ready, 'the Mole is in the Ledge room working the furnace ' + JSON.stringify(J));
    const at = async (ph, f, name) => { await E(([ph, f]) => { MoleSmith.hold = true; MoleSmith.at(ph, f); }, [ph, f]); await sim(4); const st = await E(() => MoleSmith.state()); if (name) await shot(name); return st; };
    const viewOk = await E(() => { const o = MoleSmith.view(); return { o, hook: CharView.st.homeCam != null, v: MoleSmith.state().viewing }; });
    const T1 = await at('take', 0.8, 'mole_smith_a_vault_carry_take'); const T2 = await at('carry', 0.5, 'mole_smith_a_vault_carry'); const T3 = await at('feed', 0.35, 'mole_smith_b_furnace_feed'); if (EXTRA) { await at('carry', 0.15, 'x_carry15'); await at('carry', 0.85, 'x_carry85'); await at('feed', 0.65, 'x_feed65'); await at('tend', 0.5, 'x_tend'); await at('bring', 0.5, 'x_bring'); await at('drop', 0.4, 'x_drop'); }
    ok(viewOk.o && viewOk.hook && viewOk.v && T2.phase === 'carry' && T2.item === 'ore' && T2.pos[0] > -3.0 && T2.pos[0] < -0.7 && T3.phase === 'feed' && T3.item === 'ore' && Math.abs(T3.pos[0] + 0.7) < 0.2 && T1.item === 'ore', 'View frames him; he carries the ore from the vault toward the furnace and feeds it into the mouth ' + JSON.stringify({ T1: T1.item, T2: [T2.phase, T2.item, T2.pos.map((v) => +v.toFixed(2))], T3: [T3.phase, T3.item, T3.pos.map((v) => +v.toFixed(2))] }));
    // ---- the anvil: the hop onto the face and the swing with the forge hammer scaled down
    await E(() => { MoleSmith.recall(); MoleSmith.start({ slot: 'c', k: 'anvil', i: 0 }); });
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
    // ---- the Idle Menu slot with him on it (the existing Beast row)
    await E(() => { MoleSmith.hold = true; document.querySelector('nav#tabs [data-tab=home]').click(); IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('task'); const r = document.querySelector('#idleMenu [data-beast-row][data-uid=mole]'); if (r) r.scrollIntoView({ block: 'center' }); });
    const rowOk = await E(() => !!document.querySelector('#idleMenu [data-beast-row][data-uid=mole] .wk')); await shot('mole_smith_e_idle_slot'); await E(() => { IdleMenu.close(); MoleSmith.recall(); });
    ok(rowOk, 'the Idle Menu slot shows the Mole Working in the Beast row');
    ok(errs.length === 0, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  } catch (e) { console.error(e); fails++; } finally { await b.close(); }
  console.log(fails ? 'FAILED ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
