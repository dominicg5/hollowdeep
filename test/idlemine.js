// (Dominic 3 Dec 2026: "the idle combat search should also have a button for mining ore search for idle mining") IDLE MINING (src/idle_mine.js) rides the one idle timer (IdleCombat.accrue):
// the Idle Menu's centre panel has Tethers and Idle Task; Idle Task lists Idle combat and Idle mining (IDLE_TASKS registry); Idle mining lists the ore veins near her, she walks to one and mines it, the visible swings pay nothing, and the timer pays
// ore (backpack, then the Ledge Vault) + Mining XP at her real pickaxe rate, online in 5 s batches and for time away from the saved timestamp. Waits on game events / frames, never on fixed delays:
// the clock is driven by hand (IdleCombat.hold(true) + pulse(fakeNow)) for the exact numbers. SHOT=<dir> also writes the menu screenshots.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: process.env.SHOT ? 2 : 1 }), p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 120000 }); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 200000 });
  await p.waitForFunction(() => { const bt = document.getElementById('hdBoot'); return !(bt && bt.classList.contains('on')); }, null, { timeout: 200000 }).catch(() => console.log('boot screen still up'));
  // setup: Mining 30, a pickaxe in hand, beside the nearest ore field
  const S0 = await p.evaluate(() => { const F = Explore.ledgeFront(); Explore.enter(F.x, F.y); for (let i = 0; i < 12; i++) Explore.tick(1 / 30); S.skills.mining = Skills.xpToReach(30); S.combat.xp = Math.ceil(Combat.xpTo(30)); if (!Equip.canMine()) Equip.equipPick();
    const ns = Explore.ORE.nodes.filter((n) => Explore.oreStand(n)), h = Explore.here(); ns.sort((a, c) => Math.hypot(a.x - h[0], a.y - h[1]) - Math.hypot(c.x - h[0], c.y - h[1])); const n = ns[0], st = Explore.oreStand(n), k = Explore.reach(st[0] + Explore.WS * 25, st[1]); Explore.enter(k[0], k[1]); for (let i = 0; i < 10; i++) Explore.tick(1 / 30);
    S.idle = { v: 1, main: null, last: null }; window.EV = { batch: [], away: [] }; window.addEventListener('hd:idlebatch', (e) => EV.batch.push(e.detail)); window.addEventListener('hd:idleaway', (e) => EV.away.push(e.detail)); IdleCombat.hold(true); save();
    return { grade: S.pickGrade, canMine: Equip.canMine(), nodes: ns.length, kinds: [...new Set(ns.map((q) => q.type))], mod: typeof IdleMine, mode: typeof IdleCombat.registerMode }; });
  console.log(JSON.stringify(S0)); ok(S0.mod === 'object' && S0.mode === 'function' && S0.canMine && S0.nodes > 0, 'IdleMine is loaded and registered on the idle timer; she holds a pickaxe; ore veins exist (' + S0.kinds + ')');

  // A. the Idle Menu: Tethers + Idle Task on the preview; Idle Task lists Idle combat and Idle mining; mining opens 'Nearby ore' with ore/h + XP/h from the Skills tables; a row starts it
  const A = await p.evaluate(async () => { IdleMenu.open(); IdleMenu.select('c'); await new Promise((q) => requestAnimationFrame(q)); const P = () => document.querySelector('#idleMenu .imPanel');
    const home = [...P().querySelectorAll('.imBtns button')].map((x) => ({ act: x.dataset.act, txt: x.textContent.trim() }));
    IdleMenu.view('task'); await new Promise((q) => requestAnimationFrame(q));
    const btns = [...P().querySelectorAll('[data-task]')].map((r) => ({ id: r.dataset.task, act: (r.querySelector('[data-act]') || {}).dataset.act, txt: r.textContent.trim() })); window.__menu = btns;
    IdleMenu.view('mlist'); await new Promise((q) => requestAnimationFrame(q)); const rows = [...P().querySelectorAll('.imRow[data-kind]')].map((r) => ({ kind: r.dataset.kind, txt: r.textContent, dis: r.querySelector('.go').disabled }));
    const L = IdleMine.nearby(), want = L.map((q) => ({ kind: q.kind, oreH: Skills.equippedOrePerHour(q.kind, Skills.level('mining')), ok: q.est.ok, oreEst: q.est.oreH, xpH: q.est.xpH, xp: Skills.oreOf(q.kind).xp }));
    return { home, btns, rows, want, hasCombat: typeof IdleCombat.nearby }; });
  console.log(JSON.stringify({ home: A.home, btns: A.btns, rows: A.rows.map((r) => r.kind + ':' + r.txt.slice(0, 60)), want: A.want }));
  ok(A.home.length === 2 && A.home[0].act === 'tethers' && A.home[1].act === 'task' && /Tethers/.test(A.home[0].txt) && /Idle Task/.test(A.home[1].txt), 'the centre preview is Tethers and Idle Task: ' + A.home.map((x) => x.txt).join(' | '));
  ok(A.btns.some((x) => x.id === 'combat' && x.act === 'list' && /Idle combat/.test(x.txt)) && A.btns.some((x) => x.id === 'mining' && x.act === 'mlist' && /Idle mining/.test(x.txt)), 'Idle Task lists Idle combat and Idle mining: ' + A.btns.map((x) => x.txt).join(' | '));
  ok(A.want.length > 0 && A.want.every((w) => w.ok ? w.oreEst === w.oreH && w.xpH === w.oreH * w.xp : true) && A.rows.length === A.want.length, `'Nearby ore' lists ${A.rows.length} kind(s) with the pickaxe's own ore/h and XP/h (Skills tables)`);
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/menu_list.png', timeout: 170000 });
  const kind = A.want.find((w) => w.ok).kind;
  if (process.env.SHOT) { await p.evaluate(() => IdleMenu.view('')); await p.evaluate(() => new Promise((q) => requestAnimationFrame(() => requestAnimationFrame(q)))); await p.screenshot({ path: process.env.SHOT + '/menu.png', timeout: 170000 }); await p.evaluate(() => IdleMenu.view('mlist')); }
  const A2 = await p.evaluate(async (k) => { const B = Craft.get('bag', 'ore:' + k) + Craft.get('vault', 'ore:' + k), x0 = Skills.xp('mining'); const btn = document.querySelector('#idleMenu .imRow[data-kind="' + k + '"] .go'); btn.click(); const m = IdleCombat.main(), s = LumenCircle.slot('c');
    return { m: m && { mode: m.mode, kind: m.kind, at: m.at > 0, frac: m.frac, state: m.state }, task: s && s.task, active: s && s.active, open: IdleMenu.st.on, lock: IdleCombat.lockedIn(), B, x0 }; }, kind);
  ok(A2.m && A2.m.mode === 'mining' && A2.m.kind === kind && A2.m.at && A2.task === 'idle:mine:' + kind && A2.active && A2.lock === 'mining' && !A2.open, `tapping ${kind} starts idle mining on the centre slot (task ${A2.task}), menu closes, S.idle.main.mode = mining`);

  // B. the visible mining is only the picture: she walks to the vein and swings (frames), and the swings pay nothing
  const Bm = await p.evaluate(() => { const k = IdleCombat.main().kind, B0 = Craft.get('bag', 'ore:' + k), X0 = Skills.xp('mining'), G = CharView.st.gnd; let f = 0, strikes0 = Explore.ORE.strikes;
    for (; f < 6000 && !(G.mine && Explore.ORE.mining && !G.goal); f++) Explore.tick(1 / 30); const st = IdleCombat.main().state; for (let i = 0; i < 900; i++) Explore.tick(1 / 30);
    return { f, mine: !!G.mine, mining: !!(Explore.ORE.mining && Explore.ORE.mining.type === k), st, strikes: (Explore.ORE.strikes || 0), dBag: Craft.get('bag', 'ore:' + k) - B0, dXp: Skills.xp('mining') - X0, halo: CharView.isLockedIn(), still: !!IdleCombat.main() }; });
  console.log(JSON.stringify(Bm)); ok(Bm.mine && Bm.mining && Bm.st === 'mining' && Bm.still, `she walked to the vein and is mining it (${Bm.f} frames), state ${Bm.st}, lock-in halo ${Bm.halo}`);
  ok(Bm.strikes > 3 && Bm.dBag === 0 && Bm.dXp === 0, `${Bm.strikes} visible strikes paid nothing (bag +${Bm.dBag}, Mining XP +${Bm.dXp}); only the timer pays`);

  // C. the timer: 1 h of 5 s ticks = the menu's ore/h; ore into the backpack, Mining XP = ore x the Skills table's xp, no combat XP / coins / thread rolls
  const C = await p.evaluate(() => { const m = IdleCombat.main(), k = m.kind, r = IdleMine.mainRate(m), O = Skills.oreOf(k), T0 = m.at, step = IDLE_CFG.TIMER.TICK_S * 1000, n0 = EV.batch.length, a0 = EV.away.length, B0 = Craft.get('bag', 'ore:' + k), X0 = Skills.xp('mining'), CX = S.combat.xp, G0 = Gold.getGold(), lvl0 = Skills.level('mining');
    let ore = 0, ticks = 0, bad = 0; const src = new Set(); for (let i = 1; i <= 3600000 / step; i++) { const b = IdleCombat.pulse(T0 + i * step); if (b) { ticks++; ore += b.ore; src.add(b.source); if (b.mode !== 'mining' || b.kills !== 0 || b.coins !== 0) bad++; } }
    return { want: r.oreH, xpH: r.xpH, ore, dBag: Craft.get('bag', 'ore:' + k) - B0, dXp: Skills.xp('mining') - X0, xpOre: O.xp, dCombat: S.combat.xp - CX, dGold: Gold.getGold() - G0, ticks, events: EV.batch.length - n0, aways: EV.away.length - a0, src: [...src].join(), bad, same: Skills.level('mining') === lvl0, kills: m.kills, mOre: m.ore, mXp: m.xp }; });
  console.log(JSON.stringify(C));
  ok(Math.abs(C.ore - C.want) <= 1, `1 h of 5 s ticks = ${C.ore} ore vs the menu's ${C.want.toFixed(1)} ore/h`); ok(C.dBag === C.ore && Math.round(C.dXp) === C.ore * C.xpOre && C.mXp === C.ore * C.xpOre && C.mOre === C.ore, `ore went to the backpack (+${C.dBag}) and Mining XP = ore x ${C.xpOre} (+${C.dXp})`);
  ok(C.dCombat === 0 && C.dGold === 0 && C.kills === 0 && C.bad === 0 && C.src === 'timer' && C.aways === 0 && C.events === C.ticks && C.ticks > 5, `batches are mining only (no combat XP / coins / kills), source timer, ${C.events} hd:idlebatch events, no away card`);

  // D. time away: 2 h pays from the saved timestamp (rate x time, the fraction carried), one summary + card, no double count
  const D = await p.evaluate(() => { const m = IdleCombat.main(), k = m.kind, r = IdleMine.mainRate(m, true), now = Date.now(), fr = m.frac, B0 = Craft.get('bag', 'ore:' + k), X0 = Skills.xp('mining'), a0 = EV.away.length, n0 = EV.batch.length; m.at = now - 2 * 3600e3;
    const L = IdleCombat.pulse(now), again = IdleCombat.pulse(now + 1000), want = Math.floor(r.oreH * 2 + fr + 1e-9); return { L, want, dBag: Craft.get('bag', 'ore:' + k) - B0, dXp: Skills.xp('mining') - X0, xpOre: Skills.oreOf(k).xp, aways: EV.away.length - a0, batches: EV.batch.length - n0, again, last: IdleCombat.st().last === L, still: !!IdleCombat.main() }; });
  console.log(JSON.stringify(D).slice(0, 600));
  ok(D.L && D.L.mode === 'mining' && D.L.source === 'away' && D.L.ore === D.want && D.L.ms === 2 * 3600e3 && D.last && D.still, `2 h away paid ${D.L && D.L.ore} ore (rate x time = ${D.want}), summary in S.idle.last`); ok(D.dBag === D.L.ore && Math.round(D.dXp) === D.L.ore * D.xpOre && D.L.kills === 0, `ore +${D.dBag}, Mining XP +${D.dXp} (= ore x ${D.xpOre})`);
  ok(D.aways === 1 && D.batches === 1 && D.again === null, 'one away event + one batch, the next pulse pays nothing');
  const card = await p.waitForFunction(() => { const c = document.getElementById('idleAway'); return c && /ore/.test(c.textContent) ? c.textContent : null; }, null, { timeout: 60000 }).then((h) => h.jsonValue()).catch(() => null);
  ok(card && /While you were away/.test(card) && /Mining XP/.test(card), 'the While you were away card shows the ore and Mining XP: ' + (card || '').replace(/\s+/g, ' ').slice(0, 90)); await p.evaluate(() => { const c = document.getElementById('idleAway'); if (c) c.remove(); });

  // E. the saved game keeps it (mode, kind, the timestamp) and the running panel shows ore/h
  const E = await p.evaluate(async () => { save(); const raw = JSON.parse(localStorage.getItem(CONFIG.saveKey)), mm = raw.idle && raw.idle.main; IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('task'); await new Promise((q) => requestAnimationFrame(() => requestAnimationFrame(q))); const t = document.querySelector('#idleMenu .imPanel').textContent.replace(/,/g, ''), r = IdleMine.mainRate(); const acts = [...document.querySelectorAll('#idleMenu .imBtns button')].map((x) => x.dataset.act); const sl = document.querySelector('#idleMenu .imSlot.c');
    return { mm: mm && { mode: mm.mode, kind: mm.kind, at: mm.at > 0 }, t, oreH: r.oreH, acts, st: sl && sl.dataset.state }; });
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/menu_running.png', timeout: 170000 }); await p.evaluate(() => IdleMenu.close());
  ok(E.mm && E.mm.mode === 'mining' && E.mm.at, 'S.idle.main (mode mining, kind, at) is in the save'); ok(E.t.includes('Idle mining') && E.t.includes('≈ ' + Math.round(E.oreH) + ' ore/h') && E.acts.join() === 'mlist,stop', 'the Idle Task running panel: ' + E.t.slice(0, 120));

  // F. no pickaxe in hand: the timer pays 0 and says why; her pickaxe back = it pays again
  const F = await p.evaluate(() => { const m = IdleCombat.main(), pk = Craft.worn().pick; Equip.unequipPick(); const r = IdleMine.mainRate(m), now = Date.now(); m.at = now - 3600e3; const L = IdleCombat.pulse(now); const res = { why: r.why, ok: r.ok, ore: L && L.ore, reason: L && L.reason }; Equip.equipPick(pk); res.back = IdleMine.mainRate(m).ok; return res; });
  ok(F.ok === false && F.why === 'nopick' && F.ore === 0 && F.reason === 'nopick' && F.back, 'no pickaxe: 0 ore + reason nopick; equipped again: pays');

  // G. stop() / switching: a stop pays the time so far and clears the slot; a tap on the map stops it (the existing player override)
  const H = await p.evaluate(async (k) => { const id = 'ore:' + k; const ok1 = IdleMine.start(k), m = IdleCombat.main(); if (!m) return { ok1 }; m.at = Date.now() - 600e3; const B0 = Craft.get('bag', id); IdleCombat.stop(); const paid = Craft.get('bag', id) - B0;
    const after = { ok1, paid, main: !!IdleCombat.main(), task: (LumenCircle.slot('c') || {}).task || null, mine: !!CharView.st.gnd.mine }; const ok2 = IdleMine.start(k); Explore.tap(0, 0); after.tap = { ok2, main: !!IdleCombat.main() }; return after; }, kind);
  console.log(JSON.stringify(H)); ok(H.ok1 && H.paid > 0 && !H.main && !H.task && !H.mine, `stop pays the time so far (+${H.paid} ore), clears the slot and the pose`); ok(H.tap && H.tap.ok2 && !H.tap.main, 'a tap on the map stops idle mining');
  // H2. a full backpack and Ledge Vault: the batch stores what fits, loses the rest (reason full) and idle mining switches itself off
  const Gm = await p.evaluate((k) => { const ok1 = IdleMine.start(k), m = IdleCombat.main(), id = 'ore:' + k; const au = Craft.addUpTo; Craft.addUpTo = () => 0; /* the vault has no per-stack cap, so 'full' = no free slot: stubbed */ const X0 = Skills.xp('mining'), now = Date.now(); m.at = now - 3600e3; m.frac = 0;
    const L = IdleCombat.pulse(now); Craft.addUpTo = au; return { L: L && { ore: L.ore, lost: L.lost, reason: L.reason }, main: !!IdleCombat.main(), dXp: Skills.xp('mining') - X0, task: (LumenCircle.slot('c') || {}).task, mine: !!CharView.st.gnd.mine, ok1 }; }, kind);
  console.log(JSON.stringify(Gm)); ok(Gm.ok1 && Gm.L && Gm.L.reason === 'full' && Gm.L.lost > 0 && Gm.L.ore === 0 && Math.round(Gm.dXp) === 0 && !Gm.main && !Gm.task && !Gm.mine, 'bag + vault full: nothing stored (no XP for ore that was not kept), reason full, idle mining stops and the pickaxe goes down');

  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
