// (Dominic t888u) Idle combat + the Idle Menu: the Idle button replaces the Drills button; the menu is the Lumen Circle (centre tether slot + 8 ring slots, se capped);
// the centre slot lists nearby enemy kinds with distance in m; Go tethers her to slot c (S.idle.main = the lock-in halo hook), she walks there, fights, re-targets the same kind;
// a tap takes over; ring slots link / pause / resume drills; offline time away is settled with IdleCombat.rate (XP + coins, 72 h cap; since 3 Dec from the saved timer timestamp S.idle.main.at, see test/idletimer.js) and shown on the 'While you were away' card.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOT = process.env.SHOT || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const boot = async () => { await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 120000 }); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 200000 });
    await p.waitForFunction(() => { const bt = document.getElementById('hdBoot'); return !(bt && bt.classList.contains('on')); }, null, { timeout: 200000 }).catch(() => console.log('boot screen still up')); };
  const shot = async (f) => { if (SHOT) await p.screenshot({ path: SHOT + '/' + f }); };
  await p.goto(URL); await boot();
  // A. the Idle button replaces the Drills button (no drill needed), same visibility gate
  const A = await p.evaluate(() => { const F = Explore.ledgeFront(); Explore.enter(F.x, F.y); for (let i = 0; i < 8; i++) Explore.tick(1 / 30); Explore.drillHud();
    const vis = () => { const h = document.getElementById('idleHud'); return !!(h && h.classList.contains('on') && h.offsetParent !== null && h.querySelector('button.ih')); };
    const o = { n: Explore.fieldDrills().length, vis: vis(), old: !!document.querySelector('#drillHud .dh'), ok: Explore.playHudOk() }; CityMap.setView('dev'); Explore.drillHud(); o.dev = vis(); CityMap.setView('char'); Explore.drillHud(); o.back = vis(); return o; });
  console.log(JSON.stringify(A)); ok(A.ok && A.vis && A.n === 0, 'the Idle button shows on the play screen with no drill placed'); ok(!A.old, 'the old Drills button is gone'); ok(!A.dev && A.back, 'hidden in Dev view, back in Character view');
  // B. the menu: Lumen Circle layout
  const B = await p.evaluate(async () => { document.querySelector('#idleHud .ih').click(); await new Promise((r) => requestAnimationFrame(r)); const m = document.getElementById('idleMenu'); Explore.drillHud();
    const s = [...m.querySelectorAll('.imSlot')].map((e) => e.dataset.slot), c = m.querySelector('.imSlot.c'), cr = c.getBoundingClientRect(), ring = m.querySelector('.imCircle').getBoundingClientRect();
    return { on: m.classList.contains('on'), s, centred: Math.abs(cr.left + cr.width / 2 - (ring.left + ring.width / 2)) < 2 && Math.abs(cr.top + cr.height / 2 - (ring.top + ring.height / 2)) < 2, lock: !!m.querySelector('.imSlot.lock[data-slot=se]'), hudHidden: !document.getElementById('idleHud').classList.contains('on'), tethers: !!m.querySelector('[data-act=tethers]'), task: !!m.querySelector('[data-act=task]'), drills: !!m.querySelector('[data-act=drills]') }; });
  console.log(JSON.stringify(B)); ok(B.on && B.s.length === 9 && B.s.includes('c') && B.centred, 'the Idle Menu opens as the Lumen Circle: centre slot + 8 ring slots'); ok(B.lock, 'the se slot shows locked (Combat Lv 40)'); ok(B.hudHidden, 'the HUD button hides while the menu is open'); ok(B.tethers && B.task && !B.drills, 'the centre slot offers Tethers and Idle Task; All drills is gone');
  await shot('idle-menu.png');
  const B2 = await p.evaluate(async () => { const foot = [...document.querySelectorAll('#idleMenu .imFoot button')].map((x) => x.dataset.act);
    return { foot, all: !!document.querySelector('#idleMenu [data-act=drills]'), menu: document.getElementById('idleMenu').classList.contains('on') }; });
  ok(B2.menu && !B2.all && B2.foot.join() === 'close', 'the Idle Menu footer is Close only; All drills is gone');
  // C. no sword: refused
  await p.evaluate(() => { Equip.unequipAll(); S.swordL = S.swordR = null; const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f01_00'), WS = Explore.WS, k = Explore.reach(g.sx + WS * 30, g.sy); Explore.enter(k[0], k[1]); for (let i = 0; i < 10; i++) Explore.tick(1 / 30); });
  const C0 = await p.evaluate(() => ({ start: IdleCombat.start('tin_golem'), main: IdleCombat.main(), why: (IdleCombat.nearby()[0] || {}).est }));
  ok(!C0.start && !C0.main && C0.why && C0.why.why === 'nosword', 'without a sword in hand idle combat will not start (list says why)');
  // D. Lv 30 with an iron sword: the enemy list with distances in metres
  await p.evaluate(() => { S.combat.xp = Math.ceil(Combat.xpTo(30)); Craft.add('bag', 'tool:sword_iron', 1); Equip.equipSword('iron', 'R'); WorldGolems.W.F = null; save(); });
  await p.waitForFunction(() => { Explore.tick(1 / 30); return Creatures.ready('tin_golem'); }, null, { timeout: 90000, polling: 100 });
  const D = await p.evaluate(async () => { IdleMenu.open(); IdleMenu.select('c'); document.querySelector('#idleMenu [data-act=task]').click(); await new Promise((r) => requestAnimationFrame(r)); document.querySelector('#idleMenu [data-act=list]').click(); await new Promise((r) => requestAnimationFrame(r));
    const rows = [...document.querySelectorAll('#idleMenu .imRow[data-kind]')].map((r) => ({ kind: r.dataset.kind, m: r.querySelector('.dm').textContent, txt: r.textContent }));
    const h = Explore.here(), WS = Explore.WS, tin = WorldGolems.list.filter((g) => g.kind === 'tin_golem' && !(g.dead > 0)).map((g) => Math.hypot(g.x - h[0], g.y - h[1]) / WS).sort((a, b) => a - b)[0];
    return { rows, tin: Math.round(tin), est: IdleCombat.nearby().find((q) => q.kind === 'tin_golem').est }; });
  console.log(JSON.stringify(D).slice(0, 900));
  const nums = D.rows.map((r) => parseInt(r.m, 10)), tinRow = D.rows.find((r) => r.kind === 'tin_golem');
  ok(D.rows.length >= 2 && D.rows.every((r) => / m$/.test(r.m)), `the list shows nearby enemy kinds with a distance in metres (${D.rows.length} kinds)`); ok(nums.every((v, i) => !i || v >= nums[i - 1]), 'nearest first');
  ok(tinRow && parseInt(tinRow.m, 10) === D.tin && /Lv 5/.test(tinRow.txt), `Tin Golem row: Lv 5, ${tinRow && tinRow.m} = the nearest alive one (${D.tin} m)`); ok(D.est.ok && D.est.xpH > 0 && /XP\/h/.test(tinRow.txt), `the row shows the estimate (${Math.round(D.est.xpH)} XP/h)`);
  await shot('idle-list.png');
  // E. Go: tethered to the centre slot, the hook is set, the menu closes
  const E = await p.evaluate(async () => { const ev = []; window.addEventListener('hd:idle', (e) => ev.push(e.detail.main ? e.detail.main.state : null)); document.querySelector('#idleMenu .imRow[data-kind=tin_golem] [data-act=go]').click(); await new Promise((r) => requestAnimationFrame(r)); window.__ev = ev;
    return { main: IdleCombat.main(), locked: IdleCombat.lockedIn(), slot: LumenCircle.slot('c'), menu: document.getElementById('idleMenu').classList.contains('on'), ev: ev.slice(), hud: document.querySelector('#idleHud .ih.act') ? 1 : 0 }; });
  ok(E.main && E.main.mode === 'combat' && E.main.kind === 'tin_golem' && E.locked === 'combat', 'Go sets S.idle.main = { mode: combat, kind: tin_golem } (the lock-in hook)'); ok(E.slot.active && E.slot.task === 'idle:combat:tin_golem', 'she is tethered to the Lumen Circle centre slot'); ok(!E.menu && E.ev.length > 0, 'the menu closes; hd:idle fired');
  // F. she walks there, fights, kills, re-targets the same kind (frames driven by the test, a real frame drawn every 150)
  const F = await p.evaluate(async () => { const t0 = Explore.tick, dt = 1 / 30, seen = {}, tg = [], x0 = S.combat.xp, k0 = WorldGolems.W.kills, paid = { xp: 0, kills: 0 }, on = (e) => { paid.xp += e.detail.xp; paid.kills += e.detail.kills; }; window.addEventListener('hd:idlebatch', on); let f = 0, pos = []; Explore.tick = () => {};
    try { for (f = 0; f < 30 * 180 && WorldGolems.W.kills - k0 < 3; f++) { if (f % 150 === 0) await new Promise((r) => requestAnimationFrame(r)); t0(dt); const m = IdleCombat.main(); if (!m) break; seen[m.state] = (seen[m.state] || 0) + 1;
        if (m.target && tg[tg.length - 1] !== m.target) { const g = WorldGolems.list.find((q) => q.id === m.target), h = Explore.here(); tg.push(m.target); pos.push({ kind: g.kind, d: Math.hypot(g.x - h[0], g.y - h[1]) / Explore.WS }); } } } finally { Explore.tick = t0; window.removeEventListener('hd:idlebatch', on); }
    const m = IdleCombat.main(); return { secs: f / 30, seen, tg, pos, vis: WorldGolems.W.kills - k0, xp: S.combat.xp - x0, paid, mxp: m && m.xp }; });
  console.log(JSON.stringify(F));
  ok(F.seen.walking > 0 && F.seen.fighting > 0, 'states: walking, then fighting'); ok(F.vis >= 3, `she kills on her own: ${F.vis} Tin Golems in ${F.secs.toFixed(1)} s of game time`);
  ok(F.xp === F.paid.xp && F.paid.xp === F.paid.kills * 80, `(3 Dec) visible kills pay nothing: the +${F.xp} XP is exactly the timer batches (${F.paid.kills} kills x 80) while ${F.vis} kills were drawn`);
  ok(F.pos.every((q) => q.kind === 'tin_golem') && F.pos.slice(1).every((q) => q.d <= 60 + 2), 'every re-target is the same kind, within CHAIN_M of her');
  // G. a tap on the map takes over
  const G = await p.evaluate(() => { const c = M3.renderer.domElement, r = c.getBoundingClientRect(); Explore.tap(r.width * 0.5, r.height * 0.8); return { main: IdleCombat.main(), slot: LumenCircle.slot('c') }; });
  ok(!G.main && !G.slot.active && !G.slot.task, 'a tap on the map stops idle combat and frees the centre slot');
  // H. ring slot: link a drill, pause / resume it
  const H = await p.evaluate(async () => { const h = Explore.here(), N = Explore.ORE.nodes.filter((n) => !n.cliff).sort((a, b) => Math.hypot(a.x - h[0], a.y - h[1]) - Math.hypot(b.x - h[0], b.y - h[1]));
    Skills.migrate(); S.skills.mining = Math.max(S.skills.mining || 0, Skills.xpToReach(90)); Craft.bag(); if (Craft.have('bit:mithril') < 1) Craft.add('bag', 'bit:mithril', 2); let d = null; for (const n of N.slice(0, 12)) { d = Explore.drillDeploy(n); if (d) break; } if (!d) return { d: null };
    IdleMenu.open(); IdleMenu.select('n'); const btn = document.querySelector(`#idleMenu [data-act=link][data-id="${d.id}"]`); if (btn) btn.click(); const linked = LumenCircle.linkOf('n') === d.id;
    const sn = document.querySelector('#idleMenu .imSlot[data-slot=n]'), slotOn = !!sn && !!sn.querySelector('img.ore') && /running|stalled/.test(sn.dataset.state) && (sn.classList.contains('on') || sn.classList.contains('stall')); document.querySelector('#idleMenu [data-act=toggle]').click(); const off = d.off === true; Explore.drillStep(60000); const runOff = d.on, txt = Explore.drillStatusText(d);
    document.querySelector('#idleMenu [data-act=toggle]').click(); const back = d.off === false; Explore.drillStep(60000); IdleMenu.close();
    return { d: d.id, linked, slotOn, off, runOff, txt, back, runBack: d.on }; });
  console.log(JSON.stringify(H)); ok(H.d && H.linked && H.slotOn, 'a ring slot links a field drill from the Idle Menu'); ok(H.off && !H.runOff && H.txt === 'Paused', 'Pause stops the drill (status Paused)'); ok(H.back, 'Resume clears the pause');
  // I. offline: 2 h away (real time) -> XP + coins from the formula; the card
  const I0 = await p.evaluate(() => { IdleCombat.hold(true); /* the page's own pagehide flush would re-save a fresh timestamp over the edit below */ const okS = IdleCombat.start('tin_golem'), m = IdleCombat.main(), r = IdleCombat.rate(m.row, { walkM: m.walkM, nKind: m.nKind }); save(); window.removeEventListener('pagehide', save); save = () => {}; const raw = JSON.parse(localStorage.getItem(CONFIG.saveKey)); raw.lastReal = Date.now() - 2 * 3600e3; raw.idle.main.at = Date.now() - 2 * 3600e3; localStorage.setItem(CONFIG.saveKey, JSON.stringify(raw));
    return { okS, killsH: r.killsH, xp0: raw.combat.xp, gold0: Gold.getGold() }; });
  await p.reload(); await boot();
  await p.waitForFunction(() => IdleCombat.st().last, null, { timeout: 60000 }).catch(() => {});
  const I = await p.evaluate(() => ({ last: IdleCombat.st().last, xp: S.combat.xp, gold: Gold.getGold(), main: IdleCombat.main() }));
  console.log(JSON.stringify({ I0, I }).slice(0, 900));
  const want = Math.floor(I0.killsH * 2);
  ok(I0.okS && I.last && Math.abs(I.last.kills - want) <= 1 && I.last.ms > 1.99 * 3600e3 && I.last.ms < 2.01 * 3600e3, `2 h away = ${I.last && I.last.kills} kills (rate ${I0.killsH.toFixed(1)}/h -> ${want})`);
  ok(I.last && Math.round(I.xp - I0.xp0) >= I.last.xp && Math.round(I.xp - I0.xp0) % 80 === 0 && I.last.xp === I.last.kills * 80, /* (>=: the timer keeps paying on the loaded page) */ `+${I.last && I.last.xp} Combat XP granted`); ok(I.last && I.last.coins > 0 && I.gold >= I0.gold0, `+${I.last && I.last.coins} coins granted`); ok(I.main && I.main.kind === 'tin_golem', 'idle combat is still on after the reload');
  await p.evaluate(() => { const F = Explore.ledgeFront(); if (!Explore.on) Explore.enter(F.x, F.y); for (let i = 0; i < 5; i++) Explore.tick(1 / 30); Explore.drillHud(); });
  await p.waitForSelector('#idleAway', { timeout: 60000 }).catch(() => {});
  const card = await p.evaluate(() => { const c = document.getElementById('idleAway'), bt = document.getElementById('hdBoot'), L = document.getElementById('cityLoader'); return { t: c ? c.textContent : '', boot: !!(bt && bt.classList.contains('on') && !bt.classList.contains('out')), loader: !!(L && !L.classList.contains('hidden')) }; }); ok(/While you were away/.test(card.t) && /kills/.test(card.t) && /XP/.test(card.t), 'the While you were away card shows kills / XP / coins'); ok(!card.boot && !card.loader, 'it only appears once the loading screens are gone');
  await shot('idle-away.png');
  // J. the cap: 100 h away settles 72 h
  const J = await p.evaluate(() => ({ r: IdleCombat.settle(100 * 3600e3), cap: CONFIG.offlineCapHours })); ok(J.r && Math.abs(J.r.ms - J.cap * 3600e3) < 1, `offline is capped at ${J.cap} h (CONFIG.offlineCapHours, the away screen's cap)`);
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
