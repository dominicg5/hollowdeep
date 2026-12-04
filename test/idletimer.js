// (Dominic 3 Dec 2026: "When I'm doing idle combat it should be based on a timer for my xp and what not and I should progress while I'm away as long as my idle combat is on")
// The timer model in src/idle_combat.js: IdleCombat.accrue pays the time since the saved S.idle.main.at at the Idle Menu's own kills/h (IdleCombat.mainRate, Pack Hunt included) in one batch
// (her Combat XP, coins, beast XP + capture rolls / pity, then the IdleCombat.onBatch hook); the visible fight pays nothing. Waits on game events (hd:idlebatch, hd:idleaway, W.kills), never on fixed delays:
// the test drives the clock by hand (IdleCombat.hold(true) + pulse(fakeNow)) for the exact-number checks and lets the real poll run once for the live check.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const boot = async () => { await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 120000 }); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 200000 });
    await p.waitForFunction(() => { const bt = document.getElementById('hdBoot'); return !(bt && bt.classList.contains('on')); }, null, { timeout: 200000 }).catch(() => console.log('boot screen still up')); };
  await p.goto(URL); await boot();
  // setup: Lv 30, iron sword, beside the Tin Golems, idle combat on them
  await p.evaluate(() => { const F = Explore.ledgeFront(); Explore.enter(F.x, F.y); for (let i = 0; i < 8; i++) Explore.tick(1 / 30);
    const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f01_00'), WS = Explore.WS, k = Explore.reach(g.sx + WS * 30, g.sy); Explore.enter(k[0], k[1]); for (let i = 0; i < 10; i++) Explore.tick(1 / 30);
    S.combat.xp = Math.ceil(Combat.xpTo(30)); Equip.unequipAll(); S.swordL = S.swordR = null; Craft.add('bag', 'tool:sword_iron', 1); Equip.equipSword('iron', 'R'); WorldGolems.W.F = null; save(); });
  await p.waitForFunction(() => { Explore.tick(1 / 30); return Creatures.ready('tin_golem'); }, null, { timeout: 90000, polling: 100 });
  await p.evaluate(() => { window.EV = { batch: [], away: [] }; window.addEventListener('hd:idlebatch', (e) => EV.batch.push(e.detail)); window.addEventListener('hd:idleaway', (e) => EV.away.push(e.detail)); IdleCombat.hold(true); Beasts.setRng(() => 0.9999); });

  // A. the data table + one rate: the menu's kills/h, XP/h are exactly what the timer pays
  const A = await p.evaluate(async () => { const T = IDLE_CFG.TIMER, ok = IdleCombat.start('tin_golem'), m = IdleCombat.main(), r = IdleCombat.mainRate(m), r2 = IdleCombat.rate(m.row, { walkM: m.walkM, nKind: m.nKind });
    IdleMenu.open(); IdleMenu.select('c'); await new Promise((q) => requestAnimationFrame(q)); const txt = document.querySelector('#idleMenu .imPanel').textContent; IdleMenu.close();
    return { T, ok, hasAt: m.at > 0 && m.frac === 0, r: { killsH: r.killsH, xpH: r.xpH, ok: r.ok }, same: r.killsH === r2.killsH && r.xpH === r2.xpH, txt, cap: CONFIG.offlineCapHours }; });
  console.log(JSON.stringify({ T: A.T, killsH: A.r.killsH, xpH: A.r.xpH }));
  ok(A.ok && A.hasAt && A.r.ok && A.same, 'start() stamps S.idle.main.at; mainRate = the rate the menu estimates with'); ok(A.T.TICK_S > 0 && A.T.AWAY_AFTER_S === 45 && A.T.CAP_H === 72 && A.cap === 72, `tuning is in IDLE_CFG.TIMER (tick ${A.T.TICK_S} s, away from ${A.T.AWAY_AFTER_S} s, cap ${A.T.CAP_H} h)`);
  ok(A.txt.replace(/,/g, '').includes('≈ ' + Math.round(A.r.killsH) + ' kills/h') && /≈ [\d.]+k? XP\/h/.test(A.txt), 'the running Idle Menu shows that same kills/h (and XP/h): ' + (A.txt.replace(/,/g, '').match(/≈ [\d]+ kills\/h/) || [''])[0]);

  // B. timer accrual over 1 h of 5 s ticks matches the menu's per-hour estimate (no 'away' summary, XP = kills x 80)
  const B = await p.evaluate(() => { const m = IdleCombat.main(), r = IdleCombat.mainRate(m), T0 = m.at, step = IDLE_CFG.TIMER.TICK_S * 1000, n0 = EV.batch.length, a0 = EV.away.length, x0 = S.combat.xp, last0 = IdleCombat.st().last; let kills = 0, xp = 0, ticks = 0, sources = new Set();
    for (let i = 1; i <= 3600000 / step; i++) { const b = IdleCombat.pulse(T0 + i * step); if (b) { ticks++; kills += b.kills; xp += b.xp; sources.add(b.source); } }
    return { want: r.killsH, kills, xp, dXp: S.combat.xp - x0, ticks, events: EV.batch.length - n0, aways: EV.away.length - a0, src: [...sources].join(), atMoved: m.at - T0, mK: m.kills, lastSame: IdleCombat.st().last === last0, e: (IdleCombat.pulse(T0 + 3600000 + 1000) === null) }; });
  console.log(JSON.stringify(B));
  ok(Math.abs(B.kills - B.want) <= 1, `1 h of 5 s ticks = ${B.kills} kills vs the menu's ${B.want.toFixed(1)} kills/h`); ok(B.dXp === B.kills * 80 && B.xp === B.dXp, `XP = kills x 80 (+${B.dXp})`);
  ok(B.src === 'timer' && B.aways === 0 && B.lastSame && B.ticks === 720 && B.events > 10 && B.events <= B.ticks, `${B.ticks} ticks of 5 s, ${B.events} of them paid a kill (and fired hd:idlebatch), source timer, no away summary`); ok(B.atMoved === 3600000 && B.e, 'the saved timestamp moves with every tick; a pulse inside the tick pays nothing');

  // C. Pack Hunt applies to the timer (same mainRate): x1.05 with Pack Hunt 5 and an awake idle beast; beast XP + capture meter + book kills move with the timer's kills
  const C = await p.evaluate(() => { Beasts.migrate(S); S.beasts.tree = {}; const m = IdleCombat.main(), k0 = IdleCombat.mainRate(m).killsH; Beasts.dev.grant(Beasts.ids[0]); const q = Beasts.owned()[0]; Beasts.assignIdle(q.uid, 'c'); S.beasts.tree = { pack_hunt: 5 }; const r = IdleCombat.mainRate(m);
    const T0 = m.at, step = 5000, xb = q.xp, kb = Beasts.kills('tin_golem'), mb = S.beasts.meter.tin_golem || 0; let kills = 0, exp = 0; for (let i = 1; i <= 720; i++) { const b = IdleCombat.pulse(T0 + i * step); if (b) { kills += b.kills; exp += b.rate.killsH * b.ms / 3600e3; } }
    const lvl = Beasts.level(q), per = Math.floor(80 * BEAST_CFG.XP_SHARE); return { ratio: r.killsH / k0, pk: r.packHunt, want: exp, kills, lvUp: Combat.level(), dXp: Beasts.get(q.uid).xp - xb, per, dKills: Beasts.kills('tin_golem') - kb, dMeter: (S.beasts.meter.tin_golem || 0) - mb, caught: Beasts.owned().length, uid: q.uid, lvl, herLv: Combat.level() }; });
  console.log(JSON.stringify(C));
  ok(Math.abs(C.ratio - 1.05) < 1e-9 && C.pk === 0.05, 'Pack Hunt x5 + an awake idle beast: the timer rate is x1.05 (the menu shows the same number)'); ok(Math.abs(C.kills - C.want) <= 1.0001, `...and an hour of ticks pays ${C.kills} kills = the sum of each tick's own rate x time (${C.want.toFixed(1)}; the rate climbs as she levels, Lv ${C.lvUp})`);
  ok(C.dKills === C.kills && C.dMeter === C.kills && C.caught === 1, `capture rolls: ${C.dKills} kills tallied in the Beast book and the pity meter (+${C.dMeter} idle units), none lost`); ok(C.dXp === C.kills * C.per || C.lvl >= C.herLv, `the assigned beast gets ${C.per} XP per kill (+${C.dXp}) on her curve, capped at her level`);

  // D. away: a long absence pays from the saved timestamp (rate x time, fractional kills carried), one 'While you were away' summary, and no double count on the next pulse
  const D = await p.evaluate(() => { S.beasts.tree = {}; const q = Beasts.owned()[0]; Beasts.unassign(q.uid); const m = IdleCombat.main(), r = IdleCombat.mainRate(m, true), now = Date.now(), x0 = S.combat.xp, g0 = Gold.getGold(), fr = m.frac; m.at = now - 2 * 3600e3; const a0 = EV.away.length, n0 = EV.batch.length;
    const L = IdleCombat.pulse(now), again = IdleCombat.pulse(now + 1000), again2 = IdleCombat.pulse(now + 4000); const want = Math.floor(r.killsH * 2 + fr + 1e-9);
    return { L, want, aways: EV.away.length - a0, batches: EV.batch.length - n0, dXp: S.combat.xp - x0, dGold: Gold.getGold() - g0, again, again2, at: m.at - now, last: IdleCombat.st().last === L }; });
  console.log(JSON.stringify(D).slice(0, 700));
  ok(D.L && D.L.source === 'away' && D.L.kills === D.want && D.L.ms === 2 * 3600e3 && D.last, `2 h away paid ${D.L && D.L.kills} kills (rate x time = ${D.want}), summary saved in S.idle.last`); ok(D.dXp === D.L.kills * 80 && D.dGold > 0 && D.L.coins > 0, `+${D.dXp} Combat XP, +${D.dGold} gold`);
  ok(D.aways === 1 && D.batches === 1 && D.again === null && D.again2 === null && D.at === 0, 'one away event + one batch; the pulses right after pay nothing (no double count)');

  // E. a gap shorter than the away threshold (the old code lost these): 30 s hidden / a reload inside 45 s still pays, without a card; and a save() in between does not reset anything
  const E = await p.evaluate(() => { const m = IdleCombat.main(), now = Date.now(), r = IdleCombat.mainRate(m), x0 = S.combat.xp, a0 = EV.away.length; m.at = now - 30000; const k0 = m.kills, fr = m.frac; save(); const atAfterSave = m.at === now - 30000; const b = IdleCombat.pulse(now);
    const want = Math.floor(r.killsH * 30 / 3600 + fr + 1e-9); return { atAfterSave, b: b && { kills: b.kills, source: b.source }, want, dXp: S.combat.xp - x0, aways: EV.away.length - a0 }; });
  console.log(JSON.stringify(E)); ok(E.atAfterSave && E.b && E.b.source === 'timer' && E.b.kills === E.want && E.dXp === E.want * 80 && E.aways === 0, `30 s hidden pays ${E.want} kill(s) as a timer batch (no card), and save() leaves the timestamp alone`);
  // 10 min away with a save() in between: the old path (S.lastReal reset by save) lost all of it
  const E2 = await p.evaluate(() => { const m = IdleCombat.main(), now = Date.now(), x0 = S.combat.xp; m.at = now - 600e3; save(); const L = IdleCombat.pulse(now); return { kills: L && L.kills, dXp: S.combat.xp - x0, rate: IdleCombat.mainRate(m, true).killsH }; });
  ok(E2.kills > 30 && E2.dXp === E2.kills * 80, `10 min with a save() in between still pays ${E2.kills} kills (rate ${E2.rate.toFixed(1)}/h)`);

  // F. the cap: 100 h away pays 72 h (CONFIG.offlineCapHours, kept), the summary says it was capped
  const F = await p.evaluate(() => { const m = IdleCombat.main(), r = IdleCombat.mainRate(m, true), now = Date.now(), fr = m.frac; m.at = now - 100 * 3600e3; const L = IdleCombat.pulse(now); return { ms: L.ms, from: L.cappedFrom, kills: L.kills, want: Math.floor(r.killsH * 72 + fr + 1e-9), cap: CONFIG.offlineCapHours }; });
  console.log(JSON.stringify(F)); ok(F.ms === 72 * 3600e3 && F.from >= 100 * 3600e3 && F.kills === F.want && F.cap === 72, `100 h away pays exactly 72 h (${F.kills} kills)`);

  // G. no double count: visible kills pay nothing; only the timer does
  const G = await p.evaluate(async () => { const m = IdleCombat.main(), W = WorldGolems.W, t0 = Explore.tick, dt = 1 / 30; const x0 = S.combat.xp, cl0 = JSON.stringify(CoinDrops.state('map').log), k0 = W.kills, bk = Beasts.kills('tin_golem'), n0 = EV.batch.length; Explore.tick = () => {}; let f = 0;
    try { for (; f < 30 * 240 && W.kills - k0 < 2; f++) { if (f % 150 === 0) await new Promise((r) => requestAnimationFrame(r)); t0(dt); } } finally { Explore.tick = t0; }
    const o = { vis: W.kills - k0, dXp: S.combat.xp - x0, coinLog: JSON.stringify(CoinDrops.state('map').log) === cl0, dBook: Beasts.kills('tin_golem') - bk, batches: EV.batch.length - n0, visualOnly: IdleCombat.visualOnly(), mk: m.kills };
    // ... and the timer still pays for that time, once
    const now = Date.now(); m.at = now - 60000; m.frac = 0.9; const b = IdleCombat.pulse(now); o.paid = b && { kills: b.kills, xp: b.xp }; o.dXp2 = S.combat.xp - x0; return o; });
  console.log(JSON.stringify(G)); ok(G.vis >= 2 && G.dXp === 0 && G.coinLog && G.dBook === 0 && G.batches === 0, `${G.vis} visible kills drawn: +0 XP, no coin drop rolled, +0 beast-book kills`); ok(G.visualOnly && G.paid && G.paid.kills >= 1 && G.dXp2 === G.paid.xp, `the timer pays that minute once (+${G.dXp2} XP = ${G.paid && G.paid.kills} kill(s) x 80)`);

  // H. the batch hook: onBatch listeners get every paid batch (timer + away) and can add chips to the away card; the event carries the same batch
  const H = await p.evaluate(() => { const seen = []; IdleCombat.onBatch('test', (bt) => { seen.push({ kind: bt.kind, id: bt.id, level: bt.level, kills: bt.kills, xp: bt.xp, source: bt.source, keys: Object.keys(bt).sort().join() }); return { chips: ['T ' + bt.kills] }; });
    const m = IdleCombat.main(), now = Date.now(); m.at = now - 40000; m.frac = 0; const t = IdleCombat.pulse(now); m.at = now - 3600e3; const L = IdleCombat.pulse(now + 1); const ev = EV.batch[EV.batch.length - 1];
    return { seen, t: t && t.kills, L: L && { kills: L.kills, ext: L.ext }, ev: ev && ev.kills, evSrc: ev && ev.source }; });
  console.log(JSON.stringify(H).slice(0, 600)); ok(H.seen.length >= 2 && H.seen[0].source === 'timer' && H.seen[1].source === 'away' && H.seen.every((q) => q.kind === 'tin_golem' && q.level === 5 && q.kills > 0), 'onBatch(name, fn) is called for each paid batch with { kind, level, kills, xp, source }'); ok(H.L && H.L.ext.test && H.L.ext.test.chips[0] === 'T ' + H.L.kills && H.ev === H.L.kills && H.evSrc === 'away', 'its chips land in the away summary; hd:idlebatch carries the same batch');
  const cardTxt = await p.evaluate(async () => { const F = Explore.ledgeFront(); if (!Explore.on) Explore.enter(F.x, F.y); for (let i = 0; i < 5; i++) Explore.tick(1 / 30); Explore.drillHud(); window.dispatchEvent(new CustomEvent('hd:idleaway', { detail: IdleCombat.st().last })); }); await p.waitForSelector('#idleAway', { timeout: 30000 }); const card = await p.evaluate(() => document.getElementById('idleAway').textContent);
  ok(/While you were away/.test(card) && /kills/.test(card) && /T \d+/.test(card) && /Max/.test(card) === false, 'the While you were away card shows kills, XP, coins and the hook chips: ' + card.replace(/\s+/g, ' ').slice(0, 120)); await p.evaluate(() => document.getElementById('idleAway').remove());

  // I. toggle off stops accrual (the time up to the stop still pays, once)
  const I = await p.evaluate(() => { const m = IdleCombat.main(), now = Date.now(), x0 = S.combat.xp, n0 = EV.batch.length; m.at = now - 20000; m.frac = 0; const r = IdleCombat.mainRate(m); const s = IdleCombat.stop('quiet'); const dPay = S.combat.xp - x0, nPay = EV.batch.length - n0;
    const n1 = EV.batch.length, p1 = IdleCombat.pulse(now + 3600e3), p2 = IdleCombat.accrue(now + 7200e3, 'force'); return { s, dPay, nPay, want: Math.floor(r.killsH * 20 / 3600) * 80, main: IdleCombat.main(), p1, p2, x: S.combat.xp - x0, extra: EV.batch.length - n1, slot: LumenCircle.slot('c').active }; });
  console.log(JSON.stringify(I)); ok(I.s && I.main === null && I.p1 === null && I.p2 === null && I.extra === 0 && I.x === I.dPay, 'Stop ends accrual: nothing pays after it, however much time passes'); ok(I.dPay === I.want && !I.slot, `the 20 s before the stop paid once (+${I.dPay} XP) and the centre slot is free`);
  // starting again does not pay the stopped hours
  const I2 = await p.evaluate(() => { const x0 = S.combat.xp; const okS = IdleCombat.start('tin_golem'), m = IdleCombat.main(); const b = IdleCombat.pulse(m.at + 1000); return { okS, b, dXp: S.combat.xp - x0, frac: m.frac }; }); ok(I2.okS && I2.b === null && I2.dXp === 0 && I2.frac === 0, 'a new Go starts the clock fresh (the time it was off pays nothing)');

  // J. iOS lifecycle: tab hidden / page hidden pays and saves the new timestamp; coming back pays the gap and shows the summary; reload inside 45 s still pays
  const J = await p.evaluate(() => { IdleCombat.hold(false); const m = IdleCombat.main(), now = Date.now(); m.at = now - 3000; m.frac = 0.99; const x0 = S.combat.xp;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); const raw = JSON.parse(localStorage.getItem(CONFIG.saveKey)), hid = { at: raw.idle.main.at, near: Math.abs(raw.idle.main.at - Date.now()) < 2000, xp: raw.combat.xp === S.combat.xp, dXp: S.combat.xp - x0 };
    const a0 = EV.away.length; m.at = Date.now() - 900e3; Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); const back = { aways: EV.away.length - a0, kills: (IdleCombat.st().last || {}).kills, ms: (IdleCombat.st().last || {}).ms };
    const ph = Date.now() - 2000; m.at = ph; m.frac = 0.99; window.dispatchEvent(new Event('pagehide')); const raw2 = JSON.parse(localStorage.getItem(CONFIG.saveKey)); return { hid, back, page: { saved: raw2.idle.main.at > ph, xp: raw2.combat.xp === S.combat.xp } }; });
  console.log(JSON.stringify(J)); ok(J.hid.near && J.hid.xp && J.hid.dXp >= 80, 'tab hidden: pays the time so far and writes the save with the new timestamp'); ok(J.back.aways === 1 && J.back.kills > 30 && J.back.ms >= 899e3 && J.back.ms <= 902e3, `back after 15 min: the tab coming back pays ${J.back.kills} kills and raises the summary`); ok(J.page.saved && J.page.xp, 'pagehide: pays and saves too');
  // reload 40 s after the last save (the old code dropped anything under 45 s; the boot itself adds to the gap)
  const R0 = await p.evaluate(() => { IdleCombat.hold(true); const m = IdleCombat.main(); m.at = Date.now() - 40000; m.frac = 0; save(); const raw = JSON.parse(localStorage.getItem(CONFIG.saveKey)); window.__pre = raw.combat.xp; save = () => {}; return { xp: raw.combat.xp, killsH: IdleCombat.mainRate(m).killsH, at: raw.idle.main.at }; });
  await p.reload(); await boot();
  const R1 = await p.waitForFunction((x) => S.combat.xp > x, R0.xp, { timeout: 60000 }).then(() => p.evaluate((x) => ({ dXp: S.combat.xp - x, main: !!IdleCombat.main(), card: !!document.getElementById('idleAway') }), R0.xp)).catch(() => null);
  console.log(JSON.stringify({ R0, R1 })); ok(R1 && R1.main && R1.dXp >= 80 && R1.dXp % 80 === 0, `a reload ~40 s+ after the last save pays on its own (+${R1 && R1.dXp} XP, idle combat still on)`);
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
