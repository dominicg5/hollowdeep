// (Dominic 6 Dec 2026) Idle combat You / Beast fighter pick (Art's idle_smithing_row_v1 typography). No helper Send Beast row.
//  Centre: Start opens the fighter picker (You first and the default, then each owned combat beast, with the one Combat-XP warning on beast rows).
//  She as fighter: Combat XP to her; equipped active-slot beasts also earn beast combat XP.
//  A beast as fighter (centre or a ring slot): that beast gets the kills and beast XP; she gets no Combat XP.
//  Bond: equipped active-slot beasts earn combat Bond while SHE is in idle combat; a slot-working beast (and the Mole on idle smithing) earn idle Bond.
//  Old helpers: centre may become the saved fighter; a clean side-slot helper becomes that slot's idle combat job.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS || '/workspace/hd-notes/screens/idle_combat';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
    await p.addInitScript(() => { if (!sessionStorage.getItem('ift')) { sessionStorage.setItem('ift', '1'); localStorage.clear(); } });
    await p.goto(URL + '?quality=mobile&t=' + Date.now(), { timeout: 120000, waitUntil: 'load' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && Explore.on && CharView.st.gnd && typeof IdleCombat !== 'undefined' && typeof IdleMenu !== 'undefined' && typeof Beasts !== 'undefined', null, { timeout: 400000 });
    const E = (fn, a) => p.evaluate(fn, a);
    const painted = () => E(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const shot = async (name) => { await painted(); await p.screenshot({ path: SHOTS + '/' + name + '.png', timeout: 150000 }); };
    const show = (sel) => E((s) => { const last = document.querySelector(s); if (last) last.scrollIntoView({ block: 'end' }); }, sel).then(painted);
    const atGolem = () => E(() => {
      try { if (typeof IdleMenu !== 'undefined' && IdleMenu.close) IdleMenu.close(); } catch (e) {}
      if (!Explore.on) { const F = Explore.ledgeFront(); Explore.enter(F.x, F.y); }
      const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f01_00') || WorldGolems.list.find((q) => q.kind === 'tin_golem' && !(q.dead > 0)) || WorldGolems.list.find((q) => q.kind === 'tin_golem');
      const WS = Explore.WS;
      if (g) { const k = Explore.reach((g.sx != null ? g.sx : g.x) + WS * 30, (g.sy != null ? g.sy : g.y)); Explore.enter(k[0], k[1]); }
      for (let i = 0; i < 16; i++) Explore.tick(1 / 30);
      try { if (typeof Equip !== 'undefined' && Equip.pickOn && Equip.pickOn()) Equip.unequipAll(); } catch (e) {}
      if (!IdleCombat.hasSword()) { try { Craft.add('bag', 'tool:sword_iron', 1); Equip.equipSword('iron', 'R'); } catch (e) {} if (!S.swordR && !S.swordL) S.swordR = 'iron'; }
      return { on: !!Explore.on, kinds: (IdleCombat.nearby() || []).map((q) => q.kind), sword: IdleCombat.hasSword() };
    });

    await E(() => {
      const g = WorldGolems.list.find((q) => q.kind === 'tin_golem') || WorldGolems.list[0], WS = Explore.WS;
      if (g) { const k = Explore.reach(g.sx + WS * 30, g.sy); Explore.enter(k[0], k[1]); } else { const F = Explore.ledgeFront(); Explore.enter(F.x, F.y); }
      for (let i = 0; i < 12; i++) Explore.tick(1 / 30);
      S.combat.xp = Math.ceil(Combat.xpTo(30)); try { Equip.unequipAll(); } catch (e) {} S.swordL = S.swordR = null; Craft.add('bag', 'tool:sword_iron', 1); Equip.equipSword('iron', 'R'); if (!S.swordR && !S.swordL) S.swordR = 'iron'; WorldGolems.W.F = null; save();
      try { FirstGoal.dismiss(); } catch (e) {}
      Explore.drillHud();
    });

    const WARN = await E(() => IdleCombat.CFG.FIGHTER.TEXT.warn);
    const YOU = await E(() => IdleCombat.CFG.FIGHTER.TEXT.you);

    // ---- 1. migrate old helper assignments; API defaults to You
    const M1 = await E(() => {
      const a = Beasts.add('popbug'), b2 = Beasts.add('skyfin'), side = Beasts.add('reed_crab');
      Beasts.assignIdle(a.uid, 'c');
      const nOk = Beasts.assignIdle(b2.uid, 'n');
      delete S.beasts.idleDrop; if (S.idle) delete S.idle.fighter;
      Beasts.st();
      const job = IdleCombat.slotJob && IdleCombat.slotJob('n');
      return { a: a.uid, b2: b2.uid, side: side.uid, nOk, fighter: S.idle && S.idle.fighter, idle: Object.assign({}, S.beasts.idle), drop: S.beasts.idleDrop,
        job: job && { fighter: job.fighter, slot: job.slot, mode: job.mode }, pref: IdleCombat.fighter(), name: IdleCombat.fighterName(), her: IdleCombat.fighterIsHer(), text: IdleCombat.CFG.FIGHTER.TEXT };
    });
    ok(M1.drop && M1.fighter === M1.a && !M1.her && M1.pref === M1.a && Object.keys(M1.idle).length === 0 && (M1.nOk ? (M1.job && M1.job.fighter === M1.b2) : true), 'a centre-slot helper becomes the saved fighter; a clean side-slot helper becomes that slot\'s idle combat job ' + JSON.stringify({ fighter: M1.fighter, a: M1.a, idle: M1.idle, job: M1.job, drop: M1.drop, nOk: M1.nOk, b2: M1.b2 }));
    ok(M1.text && M1.text.you === 'You' && M1.text.warn === "You won't receive Combat XP. The beast will." && M1.text.working === 'Working' && M1.text.change === 'Change', 'fighter labels live in IDLE_CFG.FIGHTER.TEXT');
    ok(WARN === "You won't receive Combat XP. The beast will.", 'the beast idle combat warning uses the You / beast wording');

    // unstarted rows stay blank until a You / Beast (or You / Mole) pick is saved
    const MENU_STILL = process.env.MENU_STILL || '/workspace/hd-notes/screens/idle_combat/combat_blank.png';
    const B0 = await E(() => {
      if (S.idle) delete S.idle.fighter;
      if (S.mole) delete S.mole.smithBy;
      IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('task');
      const a = document.getElementById('idleAway'); if (a) a.remove();
      const combat = document.querySelector('#idleMenu [data-task=combat]'), smith = document.querySelector('#idleMenu [data-task=smithing]');
      const whoC = combat && combat.querySelector('.who'), whoS = smith && smith.querySelector('.who');
      return { cWho: whoC && whoC.textContent.replace(/\s+/g, ' ').trim(), sWho: whoS && whoS.textContent.replace(/\s+/g, ' ').trim(),
        cNm: combat && (combat.querySelector('.nm') || {}).textContent, sNm: smith && (smith.querySelector('.nm') || {}).textContent,
        cStart: !!(combat && combat.querySelector('[data-act=fpick]')), sStart: !!(smith && smith.querySelector('[data-act=slist]')) };
    });
    await painted(); await p.screenshot({ path: MENU_STILL, timeout: 150000 });
    ok(!B0.cWho && !B0.sWho && B0.cNm === 'Idle combat' && B0.sNm === 'Idle smithing' && B0.cStart && B0.sStart, 'unstarted Idle combat and Idle smithing sit blank under the icon until a pick ' + JSON.stringify(B0));

    // reset to a known roster: You default, one equipped beast, one extra
    const R = await E(() => {
      IdleCombat.setFighter('her');
      const owned = Beasts.owned().map((q) => q.uid);
      const eq = owned[0], extra = owned[1];
      Beasts.equipActive(eq, 0);
      return { eq, extra, eqName: Beasts.name(Beasts.get(eq).id), extraName: Beasts.name(Beasts.get(extra).id), slot: Beasts.activeUid(0), fighter: IdleCombat.fighter(), her: IdleCombat.fighterIsHer() };
    });
    ok(R.her && R.slot === R.eq, 'You is the fighter; one beast is equipped in active slot 1 ' + JSON.stringify(R));

    // ---- 2. the picker (Art's smithing typography); warning on beast rows; no Beast helper row on the list
    const P1 = await E(async (R) => {
      IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('task');
      await new Promise((r) => requestAnimationFrame(r));
      const list = document.querySelector('#idleMenu [data-idle-tasks]');
      const combat = document.querySelector('#idleMenu [data-task=combat]');
      const start = combat && combat.querySelector('[data-act=fpick]');
      if (start) start.click();
      await new Promise((r) => requestAnimationFrame(r));
      const rows = [...document.querySelectorAll('#idleMenu [data-fighter-pick] .imRow')].map((row) => ({ who: row.dataset.who, nm: (row.querySelector('.nm') || {}).textContent, dl: (row.querySelector('.dl') || {}).textContent || '', start: !!(row.querySelector('[data-act=cgo]')) }));
      return { view: document.querySelector('#idleMenu .imPanel') && document.querySelector('#idleMenu .imPanel').dataset.view, title: (document.querySelector('#idleMenu .imT') || {}).textContent, rows,
        beastRow: !!document.querySelector('#idleMenu [data-beast-row]'), send: !![...document.querySelectorAll('#idleMenu button')].find((b) => /Send/.test(b.textContent) && !/Beast/.test((b.closest('.imRow') || {}).textContent || '') && b.dataset.act === 'bsend'),
        who0: rows[0] && rows[0].who, youFirst: rows[0] && rows[0].nm, warnOnYou: rows[0] && rows[0].dl, beastWarn: rows.slice(1).map((r) => r.dl), hasEq: rows.some((r) => r.who === String(R.eq)), hasExtra: rows.some((r) => r.who === String(R.extra)) };
    }, R);
    ok(P1.view === 'fpick' && P1.title === 'Idle combat' && P1.who0 === 'her' && P1.youFirst === YOU && !P1.warnOnYou, 'Start on Idle combat opens the fighter picker; You is first, with no warning ' + JSON.stringify({ view: P1.view, title: P1.title, rows: P1.rows }));
    ok(P1.hasEq && P1.hasExtra && P1.beastWarn.length >= 2 && P1.beastWarn.every((d) => d === WARN), 'owned beasts follow You; each beast row shows the Combat-XP warning in list typography');
    ok(!P1.beastRow && !P1.send, 'the picker has no leftover Beast / Send row');
    const Fit = await E(() => {
      const away = document.getElementById('idleAway'); if (away) away.remove();
      return [...document.querySelectorAll('#idleMenu [data-fighter-pick] .imRow .dl')].map((el) => {
        const cs = getComputedStyle(el), lh = parseFloat(cs.lineHeight) || 16;
        return { t: el.textContent, whiteSpace: cs.whiteSpace, textOverflow: cs.textOverflow, overflowX: cs.overflowX, scrollW: el.scrollWidth, clientW: el.clientWidth, lines: Math.round(el.scrollHeight / lh) };
      });
    });
    ok(Fit.length && Fit.every((q) => q.t === WARN && q.whiteSpace === 'normal' && q.textOverflow !== 'ellipsis' && q.lines >= 1 && q.lines <= 2), 'the warning is fully visible on picker beast rows (wraps to at most two lines, no ellipsis) ' + JSON.stringify(Fit));
    await show('#idleMenu [data-fighter-pick]');
    await shot('picker_v2');
    await shot('picker');

    // idle list with no Beast row (after backing out of the picker)
    const L1 = await E(async () => {
      const back = document.querySelector('#idleMenu [data-act=back]'); if (back) back.click();
      await new Promise((r) => requestAnimationFrame(r));
      const tasks = [...document.querySelectorAll('#idleMenu [data-idle-tasks] .imRow')].map((r) => r.dataset.task);
      const last = [...document.querySelectorAll('#idleMenu .imScroll .imRow')].pop();
      return { view: document.querySelector('#idleMenu .imPanel').dataset.view, tasks, beastRow: !!document.querySelector('#idleMenu [data-beast-row]'),
        send: !!document.querySelector('#idleMenu [data-act=bsend]'), recall: !!document.querySelector('#idleMenu [data-act=brecall]'),
        lastTask: last && last.dataset.task, lastNm: last && ((last.querySelector('.nm') || {}).textContent || ''), lastActs: last && [...last.querySelectorAll('[data-act]')].map((b) => b.dataset.act) };
    });
    ok(L1.view === 'task' && !L1.beastRow && !L1.send && !L1.recall && L1.tasks[0] === 'combat', 'the centre Idle Task list has no Beast helper row (no Send / Recall) ' + JSON.stringify(L1));
    await E(async () => { IdleMenu.select('c'); IdleMenu.view('task'); await new Promise((r) => requestAnimationFrame(r)); });
    await show('#idleMenu .imList[data-idle-tasks], #idleMenu .imScroll .imRow:last-child');
    await E(() => { const sc = document.querySelector('#idleMenu .imScroll'); if (sc) sc.scrollTop = sc.scrollHeight; });
    await painted();
    await shot('idle_list_no_beast_row');

    // ---- 3. she is the fighter: Combat XP to her, equipped beasts get beast XP + combat Bond, an unequipped beast does not
    const nearH = await atGolem();
    const H = await E((R) => {
      IdleCombat.setFighter('her');
      if (!Beasts.activeUid(0)) Beasts.equipActive(R.eq, 0);
      const eq = Beasts.get(R.eq), extra = Beasts.get(R.extra);
      const c0 = S.combat.xp, xEq = eq.xp, xEx = extra.xp, g0 = Gold.getGold();
      const bondEq0 = BeastBond.xpOf(eq), bondEx0 = BeastBond.xpOf(extra), dayEq0 = BeastBond.today(eq);
      if (BeastBond.hold) BeastBond.hold(true);
      S.beasts.bondAt = Date.now();
      IdleCombat.hold(true);
      const near = (IdleCombat.nearby() || []).map((q) => q.kind);
      const okS = IdleCombat.start('tin_golem'), m = IdleCombat.main();
      const batch = IdleCombat.settle(3600e3);
      const bondGainEq = (BeastBond.accrue(Date.now() + 3600e3), BeastBond.xpOf(eq) - bondEq0);
      const bondGainEx = BeastBond.xpOf(extra) - bondEx0, dayEq = BeastBond.today(eq);
      return { okS, fighter: m && m.fighter, name: m && m.fighterName, kind: m && m.kind, near, sword: IdleCombat.hasSword(),
        herXp: S.combat.xp - c0, batchXp: batch && batch.xp, kills: batch && batch.kills,
        eqGain: eq.xp - xEq, extraGain: extra.xp - xEx, coins: Gold.getGold() - g0,
        settled: batch && batch.beasts && batch.beasts.xp, party: (batch && batch.beasts && batch.beasts.xp || []).map((q) => q.uid),
        bondGainEq, bondGainEx, combatBond: dayEq.combat - dayEq0.combat, idleBond: dayEq.idle - dayEq0.idle, stillEq: Beasts.activeUid(0) === R.eq };
    }, R);
    ok(H.okS && H.fighter === 'her' && H.name === YOU && H.kills > 0 && H.herXp > 0 && H.herXp === H.batchXp, 'she as fighter starts idle combat and receives Combat XP ' + JSON.stringify({ H, nearH }));
    ok(H.eqGain > 0 && H.extraGain === 0 && H.party.includes(R.eq) && !H.party.includes(R.extra), 'equipped active-slot beasts earn beast combat XP; an unequipped owned beast does not ' + JSON.stringify({ eqGain: H.eqGain, extraGain: H.extraGain, party: H.party }));
    ok(H.stillEq && H.bondGainEq > 0 && H.combatBond > 0 && H.idleBond === 0 && H.bondGainEx === 0, 'equipped beasts earn combat Bond XP while she is in idle combat; an unequipped beast does not ' + JSON.stringify({ bondGainEq: H.bondGainEq, combatBond: H.combatBond, idleBond: H.idleBond, bondGainEx: H.bondGainEx, stillEq: H.stillEq }));

    // working row still: You, Working, Change, Stop; running card
    const HW = await E(async () => {
      IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('task');
      await new Promise((r) => requestAnimationFrame(r));
      const row = document.querySelector('#idleMenu [data-task=combat]');
      const who = row && (row.querySelector('.who') || {}).textContent;
      const warn = row && [...row.querySelectorAll('.dl')].map((d) => d.textContent).filter((t) => /Combat XP/.test(t));
      const change = document.querySelector('#idleMenu [data-act=fpick]');
      const stop = document.querySelector('#idleMenu [data-act=stop]');
      const rowBits = { who, warn, nm: row && (row.querySelector('.nm') || {}).textContent, wk: row && (row.querySelector('.wk') || {}).textContent,
        change: change && change.textContent.trim(), stop: stop && stop.textContent.trim(), send: !!document.querySelector('#idleMenu [data-act=bsend]'), beastRow: !!document.querySelector('#idleMenu [data-beast-row]') };
      IdleMenu.view('');
      await new Promise((r) => requestAnimationFrame(r));
      const card = document.querySelector('#idleMenu [data-idle-run=combat]');
      return Object.assign(rowBits, { card: card && card.textContent });
    });
    ok(HW.nm === 'Idle combat' && /You/.test(HW.who) && HW.wk === 'Working' && HW.change === 'Change' && HW.stop === 'Stop' && !HW.warn.length, 'her working row reads You, Working, Change and Stop, with no XP warning ' + JSON.stringify(HW));
    ok(HW.card && HW.card.indexOf('Idle combat') >= 0 && HW.card.indexOf(YOU) >= 0 && /Working/.test(HW.card) && !/Send Beast/.test(HW.card) && !HW.send && !HW.beastRow, 'the running card says Idle combat · You · Working ' + JSON.stringify({ card: HW.card }));
    await E(async () => { IdleMenu.select('c'); IdleMenu.view('task'); await new Promise((r) => requestAnimationFrame(r)); });
    await show('#idleMenu .imBtns');
    await shot('her_working');

    // ---- 4. a beast as fighter: no Combat XP for her, that beast gets beast XP + idle Bond; warning on the working row
    await atGolem();
    const Bf = await E((R) => {
      IdleCombat.stop('quiet');
      if (!Beasts.activeUid(0)) Beasts.equipActive(R.eq, 0);
      const eq = Beasts.get(R.eq), extra = Beasts.get(R.extra);
      const c0 = S.combat.xp, xEq = eq.xp, xEx = extra.xp;
      const bond0 = BeastBond.xpOf(eq), bondEx0 = BeastBond.xpOf(extra), day0 = BeastBond.today(eq);
      if (BeastBond.hold) BeastBond.hold(true);
      S.beasts.bondAt = Date.now();
      IdleCombat.hold(true);
      IdleCombat.setFighter(R.eq);
      const okS = IdleCombat.start('tin_golem'), m = IdleCombat.main();
      const batch = IdleCombat.settle(3600e3);
      const bond1 = (BeastBond.accrue(Date.now() + 3600e3), BeastBond.xpOf(eq)), day1 = BeastBond.today(eq);
      return { okS, fighter: IdleCombat.fighter(), name: IdleCombat.fighterName(), her: IdleCombat.fighterIsHer(), mainF: m && m.fighter,
        herXp: S.combat.xp - c0, batchXp: batch && batch.xp, kills: batch && batch.kills,
        eqGain: eq.xp - xEq, extraGain: extra.xp - xEx, party: (batch && batch.beasts && batch.beasts.xp || []).map((q) => q.uid),
        bond0, bond1, bondGain: bond1 - bond0, idleBond: day1.idle - day0.idle, combatBond: day1.combat - day0.combat,
        bondEx: BeastBond.xpOf(extra) - bondEx0, stillEq: Beasts.activeUid(0) === R.eq };
    }, R);
    ok(Bf.okS && !Bf.her && Bf.fighter === R.eq && Bf.mainF === R.eq && Bf.kills > 0 && Bf.herXp === 0 && Bf.batchXp === 0, 'a beast as fighter: she receives no Combat XP ' + JSON.stringify(Bf));
    ok(Bf.eqGain > 0 && Bf.extraGain === 0 && Bf.party.includes(R.eq) && !Bf.party.includes(R.extra), 'only the chosen fighter beast earns the beast combat XP');
    ok(!Bf.stillEq && Bf.bondGain > 0 && Bf.idleBond > 0 && Bf.combatBond === 0 && Bf.bondEx === 0, 'a slot-working beast fighter earns idle Bond XP (not combat Bond); it leaves her active slots ' + JSON.stringify({ bondGain: Bf.bondGain, idleBond: Bf.idleBond, combatBond: Bf.combatBond, stillEq: Bf.stillEq, bondEx: Bf.bondEx }));

    const BW = await E(async (WARN) => {
      IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('task');
      await new Promise((r) => requestAnimationFrame(r));
      const row = document.querySelector('#idleMenu [data-task=combat]');
      const who = row && (row.querySelector('.who') || {}).textContent;
      const dls = row ? [...row.querySelectorAll('.dl')].map((d) => d.textContent) : [];
      const rowBits = { who, dls, change: (document.querySelector('#idleMenu [data-act=fpick]') || {}).textContent, stop: (document.querySelector('#idleMenu [data-act=stop]') || {}).textContent,
        warn: dls.some((t) => t === WARN), beastRow: !!document.querySelector('#idleMenu [data-beast-row]') };
      IdleMenu.view('');
      await new Promise((r) => requestAnimationFrame(r));
      const card = document.querySelector('#idleMenu [data-idle-run=combat]');
      return Object.assign(rowBits, { card: card && card.textContent });
    }, WARN);
    ok(BW.who && BW.who.indexOf(R.eqName) >= 0 && /Working/.test(BW.who) && BW.change.trim() === 'Change' && BW.stop.trim() === 'Stop' && BW.warn, 'beast working row shows the beast name, Working, Change, Stop, and the Combat-XP warning ' + JSON.stringify(BW));
    ok(BW.card && BW.card.indexOf('Idle combat') >= 0 && BW.card.indexOf(R.eqName) >= 0 && /Working/.test(BW.card) && !/Send Beast/.test(BW.card), 'the running card says Idle combat · ' + R.eqName + ' · Working');
    await E(async () => { IdleMenu.select('c'); IdleMenu.view('task'); await new Promise((r) => requestAnimationFrame(r)); });
    await show('#idleMenu .imBtns');
    await shot('beast_working');

    // ---- 5. a beast fighter can start without a sword; Change reopens the picker
    await atGolem();
    const S0 = await E((R) => { Equip.unequipAll(); S.swordL = S.swordR = null; IdleCombat.stop('quiet'); IdleCombat.setFighter(R.eq); return { start: IdleCombat.start('tin_golem'), fighter: IdleCombat.fighter(), sword: IdleCombat.hasSword() }; }, R);
    ok(!S0.sword && S0.start && S0.fighter === R.eq, 'a beast fighter can start idle combat with no sword in her hand ' + JSON.stringify(S0));
    await atGolem();
    await E(() => { IdleCombat.stop('quiet'); Craft.add('bag', 'tool:sword_iron', 1); Equip.equipSword('iron', 'R'); IdleCombat.setFighter('her'); IdleCombat.start('tin_golem'); });
    const Ch = await E(async () => {
      IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('task');
      await new Promise((r) => requestAnimationFrame(r));
      const btn = document.querySelector('#idleMenu [data-act=fpick]'); if (btn) btn.click();
      await new Promise((r) => requestAnimationFrame(r));
      return { view: document.querySelector('#idleMenu .imPanel').dataset.view, pick: !!document.querySelector('#idleMenu [data-fighter-pick]'), first: (document.querySelector('#idleMenu [data-fighter-pick] .imRow') || {}).dataset.who };
    });
    ok(Ch.view === 'fpick' && Ch.pick && Ch.first === 'her', 'Change on the working row reopens the fighter picker ' + JSON.stringify(Ch));

    // ---- 6. a ring slot: empty panel offers beast idle combat (and Mole smithing if owned); a beast there earns only beast XP + idle Bond; socket says Working
    await E(() => { IdleCombat.stop('quiet'); if (IdleCombat.stopSlot) IdleCombat.stopSlot('n'); Craft.add('bag', 'tool:sword_iron', 1); Equip.equipSword('iron', 'R'); IdleCombat.setFighter('her'); });
    const Sp = await E(async (WARN) => {
      IdleMenu.open(); IdleMenu.select('n'); IdleMenu.view('');
      await new Promise((r) => requestAnimationFrame(r));
      const offer = document.querySelector('#idleMenu [data-side-offer]');
      const rows = [...document.querySelectorAll('#idleMenu [data-side-offer] .imRow, #idleMenu .imScroll .imRow')].map((r) => { const b = r.querySelector('[data-act]'); return { task: r.dataset.task, nm: (r.querySelector('.nm') || {}).textContent, act: b && b.dataset.act }; });
      const start = document.querySelector('#idleMenu [data-task=combat] [data-act=fpick]');
      if (start) start.click();
      await new Promise((r) => requestAnimationFrame(r));
      const pick = [...document.querySelectorAll('#idleMenu [data-fighter-pick] .imRow')].map((row) => ({ who: row.dataset.who, nm: (row.querySelector('.nm') || {}).textContent, dl: (row.querySelector('.dl') || {}).textContent || '' }));
      return { sel: (document.querySelector('#idleMenu .imSlot.sel') || {}).dataset.slot, offer: !!offer, rows, pick, youOnPick: pick.some((r) => r.who === 'her'), warn: pick.every((r) => r.dl === WARN), beastRow: !!document.querySelector('#idleMenu [data-act=bsend]') };
    }, WARN);
    ok(Sp.sel === 'n' && Sp.rows.some((r) => r.task === 'combat' && r.act === 'fpick') && !Sp.beastRow, 'an empty ring slot offers Idle combat (existing list typography), not a Send Beast helper ' + JSON.stringify(Sp));
    ok(Sp.pick.length >= 1 && !Sp.youOnPick && Sp.warn, 'the side-slot combat picker lists only beasts, each with the Combat-XP warning, and no You row ' + JSON.stringify(Sp.pick));
    await show('#idleMenu [data-fighter-pick]');
    await shot('side_picker');

    await atGolem();
    const Sf = await E((R) => {
      if (!Beasts.activeUid(0)) Beasts.equipActive(R.eq, 0);
      const extra = Beasts.get(R.extra), c0 = S.combat.xp, xEx = extra.xp, xEq = Beasts.get(R.eq).xp;
      const bondEx0 = BeastBond.xpOf(extra), bondEq0 = BeastBond.xpOf(Beasts.get(R.eq)), day0 = BeastBond.today(extra);
      if (BeastBond.hold) BeastBond.hold(true);
      S.beasts.bondAt = Date.now();
      IdleCombat.hold(true);
      const okS = IdleCombat.startSlot('n', 'tin_golem', R.extra), job = IdleCombat.slotJob('n');
      const batch = IdleCombat.settle(3600e3);
      const bondEx = (BeastBond.accrue(Date.now() + 3600e3), BeastBond.xpOf(extra) - bondEx0), day1 = BeastBond.today(extra);
      return { okS, fighter: job && job.fighter, kind: job && job.kind, herXp: S.combat.xp - c0, batchXp: batch && batch.xp, kills: (job && job.kills) || (batch && batch.kills),
        extraGain: extra.xp - xEx, eqGain: Beasts.get(R.eq).xp - xEq, party: (batch && batch.beasts && batch.beasts.xp || []).map((q) => q.uid),
        bondEx, idleBond: day1.idle - day0.idle, combatBond: day1.combat - day0.combat, bondEq: BeastBond.xpOf(Beasts.get(R.eq)) - bondEq0 };
    }, R);
    ok(Sf.okS && Sf.fighter === R.extra && Sf.kills > 0 && Sf.herXp === 0 && Sf.batchXp === 0 && Sf.extraGain > 0 && !Sf.party.includes(R.eq), 'a ring-slot beast on idle combat gets the beast XP; she gets no Combat XP ' + JSON.stringify(Sf));
    ok(Sf.bondEx > 0 && Sf.idleBond > 0 && Sf.combatBond === 0 && Sf.bondEq === 0, 'a ring-slot beast on idle combat earns idle Bond XP; her equipped beasts do not (she is not fighting) ' + JSON.stringify({ bondEx: Sf.bondEx, idleBond: Sf.idleBond, combatBond: Sf.combatBond, bondEq: Sf.bondEq }));

    const SW = await E(async (WARN) => {
      IdleMenu.open(); IdleMenu.select('n'); IdleMenu.view('');
      await new Promise((r) => requestAnimationFrame(r));
      const sock = document.querySelector('#idleMenu .imSlot[data-slot=n]'), lab = sock && (sock.querySelector('.lab') || {}).textContent;
      const row = document.querySelector('#idleMenu [data-slot-job], #idleMenu [data-task=combat]');
      const who = row && (row.querySelector('.who') || {}).textContent;
      const dls = row ? [...row.querySelectorAll('.dl')].map((d) => d.textContent) : [];
      const change = document.querySelector('#idleMenu [data-act=fpick]'), stop = document.querySelector('#idleMenu [data-act=sstop], #idleMenu [data-act=stop]');
      return { lab, who, warn: dls.some((t) => t === WARN), change: change && change.textContent.trim(), stop: stop && stop.textContent.trim(), st: sock && sock.dataset.state, cls: sock && sock.className };
    }, WARN);
    ok(SW.lab && SW.lab.indexOf(R.extraName) >= 0 && /Working/.test(SW.lab) && SW.st === 'running' && SW.warn && SW.change === 'Change' && SW.stop === 'Stop', 'the ring socket shows the beast and Working, and the panel has the warning plus Change / Stop ' + JSON.stringify(SW));
    await show('#idleMenu .imBtns');
    await shot('side_beast_working');

    // ---- 7. the Mole on idle smithing earns idle Bond XP (his Bond row is PetView.moleRow / S.mole.pv, not Beasts.owned)
    const Mo = await E(() => {
      if (IdleCombat.stopSlot) IdleCombat.stopSlot('n');
      IdleCombat.stop('quiet');
      if (BeastBond.hold) BeastBond.hold(true);
      ['ore:copper', 'ore:tin', 'ore:iron', 'ore:coal'].forEach((id) => { try { if (Craft.ITEMS && Craft.ITEMS[id]) Craft.add('vault', id, 40); } catch (e) {} });
      try { if (typeof Skills !== 'undefined' && Skills.addXp) Skills.addXp('smithing', 1); } catch (e) {}
      const row = typeof PetView !== 'undefined' && PetView.moleRow ? PetView.moleRow() : null;
      if (row) row.bond = 0; /* the starter Mole is saved at 5 stars (max), which would hide a pay-out */
      const bond0 = row ? BeastBond.xpOf(row) : 0, day0 = row ? BeastBond.today(row) : { idle: 0, combat: 0 };
      S.beasts.bondAt = Date.now();
      const st = typeof MoleSmith !== 'undefined' ? MoleSmith.start({ slot: 'n', smither: 'mole' }) : { ok: false, why: 'nomod' };
      const gain = (st && st.ok && row) ? (BeastBond.accrue(Date.now() + 3600e3), BeastBond.xpOf(row) - bond0) : 0;
      const day1 = row ? BeastBond.today(row) : { idle: 0, combat: 0 };
      const on = typeof MoleSmith !== 'undefined' && MoleSmith.on && MoleSmith.on();
      if (on && MoleSmith.stop) MoleSmith.stop('quiet');
      return { st, hasRow: !!row, uid: row && row.uid, id: row && row.id, gain, idle: day1.idle - day0.idle, combat: day1.combat - day0.combat, on };
    });
    ok(Mo.hasRow && Mo.uid === 'mole', 'the starter Mole has a Bond row at PetView.moleRow (uid mole) ' + JSON.stringify(Mo));
    ok(Mo.st && Mo.st.ok && Mo.gain > 0 && Mo.idle > 0 && Mo.combat === 0, 'the Mole on idle smithing earns idle Bond XP at the existing rateIdle table ' + JSON.stringify(Mo));

    await E(() => { if (IdleCombat.stopSlot) IdleCombat.stopSlot('n'); IdleCombat.stop('quiet'); if (typeof BeastBond !== 'undefined' && BeastBond.hold) BeastBond.hold(false); IdleCombat.hold(false); IdleMenu.close(); });
    ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
    console.log(fails ? `${fails} FAILED` : 'ALL PASS');
  } finally { await b.close(); }
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
