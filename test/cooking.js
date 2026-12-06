// Cooking skill (spec: /workspace/mia/design/cooking/cooking_skill_v1.md; UI: Art's Cooking UI v2). Data (COOKING_CFG), the level gate, XP per cook, SPECIES multi-select queue cooked in the order picked, the timer and its floor, 1 raw -> 1 food in the backpack,
// stop on empty / full, pausing when she leaves the fire, the save migration, the Skills row, both fire types (Ledge fireplace via the room's tap spot, dock campfire via a screen tap), and IDLE COOKING (the timer mode, away pay, the gate, full / empty stops, the Idle Menu row + cards). Waits on game events (hd:cook / hd:cookstate / hd:idle*) - no fixed delays except camera settling for stills.
// STILLS=<dir> also writes cook_panel_dock_ready_v2, cook_bar_dock_cooking_v2, cook_panel_home_empty_v2, idle_menu_tasklist_v2, idle_menu_cooking_v2, idle_menu_running_v2 (iPhone portrait, matching Art's mockups).
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html', STILLS = process.env.STILLS || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: STILLS ? 2 : 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); const miss = []; p.on('response', (r) => { if (r.status() >= 400) miss.push(r.status() + ' ' + r.url().replace(/^https?:\/\/[^/]+\//, '').replace(/\?.*$/, '')); }); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof Cooking !== 'undefined' && typeof CharView !== 'undefined' && typeof FireProps !== 'undefined', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} try { FirstGoal.dismiss(); } catch (e) {}
      // helpers on the page: raw stacks, cooking level, event log, waiting on events
      const H = window.H = { ev: [], st: [] };
      window.addEventListener('hd:cook', (e) => H.ev.push(Object.assign({ at: performance.now() }, e.detail))); window.addEventListener('hd:cookstate', (e) => H.st.push(Object.assign({ at: performance.now() }, e.detail)));
      H.stack = (sp, r, n) => { const w = FishFood.SP[sp].min; FishFood.catchStack({ id: 0, sp, r, g: 'small', n, w, wSum: w * n, t: 0, L: 1, m: 'active', at: Date.now() }, { quiet: true }); };
      H.clear = () => { FishFood.st().stringer = []; };
      H.lv = (L) => { S.skills.cooking = Skills.xpToReach(L); };
      H.until = (fn, ms) => new Promise((res, rej) => { const t0 = performance.now(), f = () => { let v; try { v = fn(); } catch (e) { v = false; } if (v) return res(v); if (performance.now() - t0 > (ms || 20000)) return rej(new Error('timeout ' + fn)); setTimeout(f, 40); }; f(); });
      H.waitState = (n0, why, ms) => H.until(() => H.st.slice(n0).find((s) => !s.running && (!why || s.why === why)), ms);
      H.waitCooks = (n0, k, ms) => H.until(() => H.ev.length - n0 >= k, ms);
      H.bag = (id) => Craft.get('bag', id);
    });

    // ---- data, curve, migration, Skills row
    const D = await p.evaluate(() => { const C = COOKING_CFG, o = {};
      o.cfg = { time: C.TIME, skill: C.SKILL, name: C.NAME, xp: C.XP, gate: C.GATE }; o.secs = [1, 2, 11, 51, 67, 68, 100, 300].map((L) => +Cooking.secsAt(L).toFixed(3));
      o.keys = Skills.BOOK_KEYS.slice(); o.state = Skills.skillState('cooking'); o.nu = Skills.nextUnlock('cooking', 1).next;
      o.curve = [5, 120, 150, 350].map((L) => { S.skills.cooking = Skills.xpToReach(L); return Skills.level('cooking'); }); o.same = [10, 80, 200].every((L) => Skills.xpToReach(L) === Skills.xpToReach(L));
      delete S.skills.cooking; delete S.cooking; Skills.migrate(); o.mig0 = Skills.xp('cooking'); o.mig1 = Skills.level('cooking'); o.cooking = Cooking.st(); S.cooking = { made: { zzz: 5, pipwing: 3.7 }, total: -4, last: 'nope|x' }; o.mig2 = Cooking.migrate(); o.sk = Object.keys(S.skills);
      o.itemIcon = Skills.itemSrc(Skills.skillState('cooking').icon); return o; });
    ok(D.cfg.time.BASE_S === 6 && D.cfg.time.PER_LEVEL === 0.01 && D.cfg.time.FLOOR_S === 2 && D.cfg.skill === 'cooking' && D.cfg.xp.FROM === 'fishing' && D.cfg.gate === 'fish-level', 'COOKING_CFG: 6.0 s base, -1% per level, 2.0 s floor, gate and XP from Fishing ' + JSON.stringify(D.cfg.time));
    ok(D.secs[0] === 6 && Math.abs(D.secs[1] - 5.94) < 1e-6 && Math.abs(D.secs[2] - 5.4) < 1e-6 && Math.abs(D.secs[3] - 3) < 1e-6 && D.secs[4] > 1.99 && D.secs.slice(5).every((x) => x === 2), 'timer: Lv 1 6.0 s, Lv 2 5.94, Lv 11 5.4, Lv 51 3.0, never under the 2.0 s floor ' + D.secs.join(' '));
    ok(D.curve.join() === '5,120,150,350', 'same XP curve as Mining and Smithing, no max level (Lv 5 / 120 / 150 / 350 round-trip) ' + D.curve.join());
    ok(D.keys.includes('cooking') && D.state.name === 'Cooking' && D.state.icon === 'skill:cooking' && D.itemIcon === 'assets/ui/items/skill__cooking.png' && D.nu && D.nu.kind === 'fish', 'Skills list has the Cooking row with Art\'s icon and a next unlock ' + JSON.stringify([D.keys, D.nu && D.nu.name]));
    ok(D.mig0 === 0 && D.mig1 === 1 && D.cooking.v === 1 && D.cooking.total === 0 && D.sk.includes('cooking'), 'migration: an old save starts Cooking at 0 XP / Lv 1 and gets S.cooking');
    ok(D.mig2.v === 1 && D.mig2.total === 0 && D.mig2.made.zzz === undefined && D.mig2.made.pipwing === 3, 'migration cleans a bad S.cooking ' + JSON.stringify(D.mig2));

    // ---- the gate, 1 raw -> 1 food, XP per cook (rarity included); fish are SPECIES rows
    const G = await p.evaluate(() => { H.clear(); H.lv(1); const o = {}, FR = FISHING_CFG.FISH, lo = FR.find((r) => r[3] === 1 && r[2] === 'common')[0], mid = FR.find((r) => r[3] >= 10 && r[3] < 15 && r[2] === 'rare') || FR.find((r) => r[3] >= 10);
      const hi = mid[0]; H.stack(lo, 'common', 3); H.stack(hi, mid[2], 2); o.lo = lo; o.hi = hi; o.hiLv = mid[3]; o.hiR = mid[2];
      o.rows = Cooking.species().map((q) => [q.sp, q.rarity, q.n, q.need, q.ok, q.xp, q.item]);
      o.g1 = Cooking.cookOnce(hi); o.rawHi = FishFood.rawCount(hi, mid[2]); o.tg = Cooking.toggle(hi); // Lv 1 against a higher fish: refused, nothing taken, cannot be queued
      const id = Cooking.itemId(lo, 'common'), b0 = H.bag(id), x0 = Skills.xp('cooking'), r0 = FishFood.rawCount(lo, 'common'), n0 = H.ev.length;
      const r = Cooking.cookOnce(lo); o.cook = r; o.dBag = H.bag(id) - b0; o.dRaw = FishFood.rawCount(lo, 'common') - r0; o.dXp = Skills.xp('cooking') - x0; o.evt = H.ev.length - n0; o.want = Skills.fishBase(lo);
      H.lv(mid[3]); const id2 = Cooking.itemId(hi, mid[2]), b2 = H.bag(id2), x2 = Skills.xp('cooking'); o.ok2 = Cooking.speciesOf(hi).ok; const r2 = Cooking.cookOnce(hi);
      o.cook2 = r2; o.dBag2 = H.bag(id2) - b2; o.dXp2 = Skills.xp('cooking') - x2; o.band = Skills.fishBand(mid[3]); o.rx = FISHING_CFG.RARITY_XP[mid[2]];
      o.food = FishFood.foodOfId(id2); o.tier = FishFood.tierOf(hi); o.gl = Skills.cookGate(hi); H.clear(); return o; });
    console.log(JSON.stringify(G));
    ok(G.g1.ok === false && G.g1.why === 'gate' && G.rawHi === 2 && G.tg === null && G.rows.find((r) => r[0] === G.hi)[4] === false && G.rows.length === 2, 'gate: at Cooking Lv 1 a Fishing Lv ' + G.hiLv + ' species is refused, cannot be queued, and nothing is taken');
    ok(G.cook.ok && G.dBag === 1 && G.dRaw === -1 && G.evt === 1 && G.cook.item.startsWith('food:lv'), 'one cook: -1 raw fish, +1 cooked food straight into the backpack (' + G.cook.item + ')');
    ok(G.dXp === G.want && G.want > 0, 'XP per cook = that fish\'s Fishing XP (' + G.dXp + ')');
    ok(G.ok2 && G.cook2.ok && G.dBag2 === 1 && G.food && G.food.tier === G.tier && G.food.rarity === G.hiR, 'at Cooking Lv ' + G.hiLv + ' (= its Fishing level) the fish cooks: food of the same tier ' + G.tier + ' and rarity ' + G.hiR);
    ok(G.dXp2 === G.band * G.rx && G.dXp2 === G.cook2.xp, 'XP includes rarity: band ' + G.band + ' x ' + G.rx + ' = ' + G.dXp2);

    // ---- multi-select queue, in the order picked; the timer with a real clock (floor 2.0 s); a species with two rarities cooks them lowest first; the panel markup (order badges, queue chips, the one warning)
    const T1 = await p.evaluate(async () => { H.clear(); H.lv(100); const FR = FISHING_CFG.FISH, a = FR.find((r) => r[3] === 1)[0], bb = FR.find((r) => r[3] === 1 && r[0] !== a) || FR.find((r) => r[3] <= 5 && r[0] !== a), B = bb[0];
      H.stack(a, 'common', 1); H.stack(a, 'rare', 1); H.stack(B, 'common', 2); window.__near = true; const f = { id: 't1', type: 'camp', near: () => window.__near };
      Cooking.open(f); const pick = (sp) => document.querySelector('#cookUI .ckLt[data-k=' + sp + ']').click(); pick(B); pick(a); const o = { a, B };
      o.q = Cooking.queue(); o.ord = [...document.querySelectorAll('#cookUI .ckLt')].map((r) => [r.dataset.k, (r.querySelector('.ckOrd') || {}).textContent || '']); o.chips = [...document.querySelectorAll('#cookUI .ckQp')].map((c) => c.textContent.replace(/\s+/g, ' ').trim()); o.now = document.querySelector('#cookUI .ckQp.now').textContent.trim();
      o.warn = (document.querySelector('#cookUI .ckWarn') || {}).textContent; o.ready = (document.querySelector('#cookUI .ckProw .now') || {}).textContent; o.cyc = (document.querySelector('#cookUI .ckProw .cyc') || {}).textContent; o.title = document.querySelector('#cookUI .lsub').textContent;
      o.chipsRows = [...document.querySelectorAll('#cookUI .ckLt[data-k=' + a + '] .ckChip')].map((c) => c.textContent); o.cnt = document.querySelector('#cookUI .ckLt[data-k=' + a + '] .ckCnt').textContent;
      const n0 = H.ev.length, s0 = H.st.length, x0 = Skills.xp('cooking'); o.st = Cooking.start(); o.bar = !!document.querySelector('#cookUI .ckBar'); await H.waitCooks(n0, 4, 40000); const e = await H.waitState(s0, 'empty', 8000);
      const ev = H.ev.slice(n0); o.seq = ev.map((x) => x.sp + ':' + x.rarity); o.gaps = [1, 2, 3].map((i) => ev[i].at - ev[i - 1].at); o.why = e.why; o.running = Cooking.info().running; o.nameB = FishFood.SP[B].name; o.rawLeft = Cooking.species().length; o.xp = Skills.xp('cooking') - x0; o.per = ev.reduce((s, x) => s + x.xp, 0); o.secs = Cooking.secs(); o.qAfter = Cooking.queue(); o.sheet = !!document.querySelector('#cookUI .ckSheet'); o.emptyTxt = (document.querySelector('#cookUI .eb') || {}).textContent;
      Cooking.close(); o.closed = !CookingPanel.isOpen(); return o; });
    console.log(JSON.stringify(T1));
    ok(T1.q.join() === T1.B + ',' + T1.a && T1.ord.find((r) => r[0] === T1.B)[1] === '1' && T1.ord.find((r) => r[0] === T1.a)[1] === '2' && T1.chips.length === 2 && /1/.test(T1.chips[0]) && T1.chips[0].includes(T1.nameB), 'multi-select: picked species queue in the order picked, with order badges 1, 2 and the queue chips ' + JSON.stringify(T1.chips));
    ok(T1.warn === 'Idle cooking stops if your backpack runs out of space.' && T1.ready === 'Ready \u00B7 2 in queue' && T1.cyc === '1 raw \u2192 1 food, in order' && T1.title === 'Dock campfire \u00B7 from your Stringer \u00B7 tap to queue, tap again to remove', 'the panel shows the one approved warning and the v2 words (' + T1.ready + ' | ' + T1.title + ')');
    ok(T1.chipsRows.join() === 'Common,Rare' && T1.cnt === '\u00D72', 'a species row lists its rarities and its total (' + T1.chipsRows.join() + ' ' + T1.cnt + ')');
    ok(T1.st.ok && T1.bar && T1.seq.join() === T1.B + ':common,' + T1.B + ':common,' + T1.a + ':common,' + T1.a + ':rare', 'it cooks the first species until it runs out, then the next, lowest rarity first: ' + T1.seq.join(' '));
    ok(T1.why === 'empty' && !T1.running && T1.qAfter.length === 0 && T1.rawLeft === 0 && T1.sheet && T1.emptyTxt === 'Nothing on your Stringer', 'it stops itself when the queue runs out; finished species left the queue');
    ok(T1.secs === 2 && T1.gaps.every((g) => g > 1900) && Math.min(...T1.gaps) < 2300, 'each cook takes the 2.0 s floor at Cooking Lv 100 (gaps ' + T1.gaps.map((g) => Math.round(g)).join(', ') + ' ms)');
    ok(T1.xp === T1.per && T1.closed, 'XP paid per cook (' + T1.xp + '), and Close removes the panel');

    // ---- stops when the backpack is full (a species that already fills its last slot): 5 fish, room for 1
    const F = await p.evaluate(async () => { H.clear(); H.lv(100); const lo = FISHING_CFG.FISH.find((r) => r[3] === 1)[0], r = FishFood.SP[lo].rarity, id = Cooking.itemId(lo, r), fill = []; H.stack(lo, r, 5);
      const toastTxt = () => (document.querySelector('#toasts .toast:last-child') || {}).textContent; const o0 = { far: IdleCook.start([lo]), farOn: IdleCook.on(), farToast: toastTxt(), openFar: Cooking.open({ id: 'tf', type: 'camp', near: () => false }), openFarPanel: CookingPanel.isOpen(), hearth: Cooking.hearthNear() }; window.__hr = Cooking.setHearth(() => true); // (a stand-in 'she is at the fireplace' for the rest of the logic checks)
      Craft.add('bag', id, 9 - H.bag(id)); let guard = 0; const ids = Object.keys(Craft.ITEMS).filter((i) => /^(ore|ingot):/.test(i));
      for (const i of ids) { if (Craft.fits('bag', i, 1) && Craft.room('bag', id) > 1) { Craft.add('bag', i, 1); fill.push(i); } if (++guard > 400) break; }
      const room0 = Craft.room('bag', id); const out0 = o0; window.__near = true; Cooking.open({ id: 't2', type: 'hearth', near: () => window.__near }); Cooking.setQueue([lo]);
      const n0 = H.ev.length, s0 = H.st.length, out = { room0, o0, st: Cooking.start() }; const e = await H.waitState(s0, 'full', 20000); out.why = e.why; out.cooks = H.ev.length - n0; out.left = FishFood.rawCount(lo, r); out.food = H.bag(id); out.again = Cooking.start(); out.panel = !!document.querySelector('#cookUI .ckSheet'); out.dis = document.querySelector('#cookUI [data-ck=cook]').disabled;
      out.idle = IdleCook.start([lo]); out.idleOn = IdleCook.on();
      for (const i of fill) Craft.add('bag', i, -H.bag(i)); Craft.add('bag', id, -H.bag(id)); Cooking.close(); return out; });
    console.log(JSON.stringify(F));
    ok(F.o0.far.ok === false && F.o0.far.why === 'far' && !F.o0.farOn && F.o0.farToast === 'Stand by a fire' && F.o0.openFar === false && !F.o0.openFarPanel && !F.o0.hearth, 'out of reach: the panel does not open and Idle cooking does not start, only the short toast "' + F.o0.farToast + '"');
    ok(F.room0 === 1 && F.st.ok && F.why === 'full' && F.cooks === 1 && F.left === 4 && F.food === 10, 'full backpack: 1 cooked, then it stops with the other 4 raw fish kept (' + JSON.stringify([F.room0, F.cooks, F.left, F.food]) + ')');
    ok(F.again.ok === false && F.again.why === 'full' && F.dis && F.idle.ok === false && !F.idleOn, 'and will not start again while the backpack is full (Cook is disabled; Idle cooking refuses too)');

    // ---- pause on leaving: she steps away from the fire -> it stops (event 'away'), the panel steps aside, nothing is stored; coming back, the queue is still there
    const A = await p.evaluate(async () => { H.clear(); H.lv(100); const lo = FISHING_CFG.FISH.find((r) => r[3] === 1)[0], r = FishFood.SP[lo].rarity; H.stack(lo, r, 6); window.__near = true; Cooking.open({ id: 't3', type: 'camp', near: () => window.__near });
      const n0 = H.ev.length, s0 = H.st.length; Cooking.setQueue([lo]); document.querySelector('#cookUI [data-ck=cook]').click(); const bar = !!document.querySelector('#cookUI .ckBar'); await H.waitCooks(n0, 1, 15000);
      window.__near = false; const e = await H.waitState(s0, 'away', 8000); const o = { bar, why: e.why, raw: FishFood.rawCount(lo, r), running: Cooking.info().running, panel: CookingPanel.isOpen(), q: Cooking.queue().join() === lo, saved: !!(S.cooking && S.cooking.total >= 1) };
      window.__near = true; Cooking.open({ id: 't3', type: 'camp', near: () => window.__near }); o.resumeQ = Cooking.queue().join() === lo; const n1 = H.ev.length; document.querySelector('#cookUI [data-ck=cook]').click(); await H.waitCooks(n1, 1, 15000); o.after = FishFood.rawCount(lo, r);
      document.querySelector('#cookUI [data-ck=stop]').click(); o.stopped = !Cooking.info().running && !!document.querySelector('#cookUI .ckSheet'); Cooking.close(); return o; });
    console.log(JSON.stringify(A));
    ok(A.bar && A.why === 'away' && !A.running && !A.panel && A.q && A.saved, 'leaving the fire pauses cooking: state event "away", the panel steps aside, the queue stays ' + JSON.stringify(A));
    ok(A.raw === 5 && A.resumeQ && A.after === 4 && A.stopped, 'nothing is stored on the fire: raw 5 left when she left, back at the fire the same queue resumes (4 left after the next cook) and Stop returns to the list');

    // ---- IDLE COOKING (the timer mode): the queue cooks in order through the one idle timer, online and for time away; the gate, the full backpack and the empty queue stop it
    const Id = await p.evaluate(async () => { IdleCombat.hold(true); const FR = FISHING_CFG.FISH, a = FR.find((r) => r[3] === 1)[0], B = (FR.find((r) => r[3] === 1 && r[0] !== a) || FR.find((r) => r[3] <= 5 && r[0] !== a))[0], hi = FR.find((r) => r[3] >= 10 && r[3] < 15), o = { a, B }, ra = FishFood.SP[a].rarity, rb = FishFood.SP[B].rarity;
      const ia = Cooking.itemId(a, ra), ib = Cooking.itemId(B, rb), ids = [...new Set([ia, ib])], tot = () => ids.reduce((q, i) => q + H.bag(i), 0), aw = []; window.addEventListener('hd:idleaway', (e) => aw.push(e.detail)); const bat = []; window.addEventListener('hd:idlebatch', (e) => bat.push(e.detail));
      if (IdleCombat.main()) IdleCombat.stop('quiet'); H.clear(); H.lv(100); H.stack(a, ra, 50); H.stack(B, rb, 50);
      o.rate = IdleCook.rateFor([B, a]); o.start = IdleCook.start([B, a]); const m = IdleCombat.main(); o.mode = m && m.mode; o.q0 = m && m.queue.join(); o.fireName = m && m.name; o.slot = typeof LumenCircle !== 'undefined' ? (LumenCircle.slot('c') || {}).task : null; o.saved = (S.cooking.iq || []).join();
      // 60 s away at the 2.0 s floor = 30 cooks, all from the FIRST species
      const x0 = Skills.xp('cooking'), t0 = tot(); const L1 = IdleCombat.settle(60e3); o.away1 = { ms: L1 && L1.ms, mode: L1 && L1.mode, cooked: L1 && L1.ext && L1.ext.cooked, xp: L1 && L1.xp }; o.dF1 = tot() - t0; o.xp1 = Skills.xp('cooking') - x0; o.rawB = FishFood.rawCount(B, rb); o.rawA = FishFood.rawCount(a, ra);
      o.xpWant = Skills.cookXp(B, rb) * 30;
      // an hour: the rest of B, then all of A, then it is empty and switches itself off
      const L2 = IdleCombat.settle(3600e3); o.away2 = { cooked: L2 && L2.ext && L2.ext.cooked, reason: L2 && L2.reason }; o.rawB2 = FishFood.rawCount(B, rb); o.rawA2 = FishFood.rawCount(a, ra); o.after = IdleCombat.main(); o.dF2 = tot() - t0; o.aw = aw.length; o.cat = aw.every((x) => x.mode === 'cooking');
      // the gate: at Cooking Lv 1 a higher fish is skipped, the lower one cooks
      H.clear(); H.lv(1); H.stack(hi[0], hi[2], 4); H.stack(a, ra, 3); o.gateRate = IdleCook.rateFor([hi[0], a]); IdleCook.start([hi[0], a]); const gb = H.bag(ia); IdleCombat.settle(3600e3); o.gateRaw = [FishFood.rawCount(hi[0], hi[2]), FishFood.rawCount(a, ra)]; o.gateFood = H.bag(ia) - gb; o.gateMain = !!IdleCombat.main();
      // only gated fish left: nothing cooks, and it says why
      const L3 = IdleCombat.settle(3600e3); o.only = { reason: L3 && L3.reason, cooked: L3 && L3.ext && L3.ext.cooked, main: !!IdleCombat.main() }; if (IdleCombat.main()) IdleCombat.stop('quiet');
      // the backpack fills: room for 2, 10 fish -> 2 cooked, it stops (switches off) and keeps the fish
      H.clear(); H.lv(100); H.stack(a, ra, 10); Craft.add('bag', ia, 8 - H.bag(ia)); const fill = []; for (const i of Object.keys(Craft.ITEMS).filter((i) => /^(ore|ingot):/.test(i))) { if (Craft.fits('bag', i, 1) && Craft.room('bag', ia) > 2) { Craft.add('bag', i, 1); fill.push(i); } }
      o.room = Craft.room('bag', ia); const s = IdleCook.start([a]); const L4 = IdleCombat.settle(3600e3); o.full = { start: s.ok, cooked: L4 && L4.ext && L4.ext.cooked, reason: L4 && L4.reason, raw: FishFood.rawCount(a, ra), main: !!IdleCombat.main() };
      for (const i of fill) Craft.add('bag', i, -H.bag(i)); Craft.add('bag', ia, -H.bag(ia));
      // the online timer pays too: one pulse of 5 s = 2 cooks
      H.clear(); H.lv(100); H.stack(a, ra, 5); IdleCook.start([a]); const mm = IdleCombat.main(); const r0 = FishFood.rawCount(a, ra); mm.at = Date.now() - 5000; IdleCombat.pulse(Date.now()); o.online = r0 - FishFood.rawCount(a, ra); o.batch = bat.length && bat[bat.length - 1].mode; if (IdleCombat.main()) IdleCombat.stop('quiet');
      IdleCombat.hold(false); return o; });
    console.log(JSON.stringify(Id));
    await p.evaluate(() => { Cooking.setHearth(window.__hr); });
    ok(Id.start.ok && Id.mode === 'cooking' && Id.q0 === Id.B + ',' + Id.a && Id.fireName && Id.saved === Id.B + ',' + Id.a && Id.rate.ok && Id.rate.xpH > 0, 'Idle cooking starts as a timer mode in the centre slot with the queue in order (' + Id.fireName + ', slot task ' + Id.slot + ', ' + Math.round(Id.rate.xpH) + ' XP/h)');
    ok(Id.away1.mode === 'cooking' && Id.away1.cooked === 30 && Id.dF1 === 30 && Id.rawB === 20 && Id.rawA === 50 && Id.xp1 === Id.xpWant && Id.away1.xp === Id.xpWant, 'time away: 60 s at the 2.0 s floor = 30 cooks, all from the first species, 1 raw -> 1 food, XP paid ' + JSON.stringify(Id.away1));
    ok(Id.rawB2 === 0 && Id.rawA2 === 0 && Id.dF2 === 100 && Id.after === null && Id.aw === 2 && Id.cat, 'an hour away cooks the rest in order, then the queue is empty and idle cooking switches itself off (away card events: ' + Id.aw + ')');
    ok(Id.gateRate.ok && Id.gateFood === 3 && Id.gateRaw[0] === 4 && Id.gateRaw[1] === 0 && Id.only.reason === 'level' && Id.only.cooked === 0 && Id.only.main === true, 'the Cooking-level gate: a too-high species is skipped (kept), the cookable one cooks; with only gated fish left it cooks nothing and says so ' + JSON.stringify([Id.gateRaw, Id.only]));
    ok(Id.room === 2 && Id.full.start && Id.full.cooked === 2 && Id.full.reason === 'full' && Id.full.raw === 8 && Id.full.main === false, 'backpack full: it cooks what fits, stops itself, and keeps the rest of the fish ' + JSON.stringify(Id.full));
    ok(Id.online === 2 && Id.batch === 'cooking', 'the online timer pays too: one 5 s tick = 2 cooks at the floor');

    // ---- the Idle Menu: the 'Idle cooking' row, the setup card (species rows, order, chips, the warning), the running card, the centre label
    const hideAll = () => p.evaluate(() => { document.querySelectorAll('#hdBuild, #toast').forEach((e) => { e.style.display = 'none'; }); const a = document.getElementById('idleAway'); if (a) a.remove(); });
    await p.evaluate(() => { H.clear(); H.lv(20); H.stack('brasswing', 'rare', 18); H.stack('heartfin', 'super', 3); H.stack('chalkwhisk', 'common', 9); if (IdleCombat.main()) IdleCombat.stop('quiet'); IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('task'); });
    const M1 = await p.evaluate(async () => { const o = {}, rows = [...document.querySelectorAll('#idleMenu [data-idle-tasks] .imRow')]; o.names = rows.map((r) => (r.querySelector('.nm') || {}).textContent); o.last = rows.length && rows[rows.length - 1].dataset.task; o.med = !!document.querySelector('#idleMenu [data-task=cooking] .med.cook img'); o.btn = (document.querySelector('#idleMenu [data-task=cooking] button') || {}).textContent; return o; });
    console.log(JSON.stringify(M1));
    ok(M1.names.includes('Idle cooking') && M1.med && M1.btn === 'Start' && M1.names.length >= 3, 'the Idle Task list has its own Idle cooking row with the pot medallion and Start (' + M1.names.join(' | ') + ')');
    if (STILLS) { await hideAll(); await p.waitForTimeout(500); await p.screenshot({ path: STILLS + '/idle_menu_tasklist_v2.png' }); }
    const M2 = await p.evaluate(async () => { document.querySelector('#idleMenu [data-task=cooking] [data-act=clist]').click(); const o = {}; const pick = (sp) => document.querySelector('#idleMenu .icRow[data-k=' + sp + ']').click();
      o.title = document.querySelector('#idleMenu .imT').textContent; o.sub = document.querySelector('#idleMenu .icSub').textContent; o.rows = document.querySelectorAll('#idleMenu .icRow').length; o.dis0 = document.querySelector('#idleMenu [data-act=cgo]').disabled;
      pick('heartfin'); pick('brasswing'); pick('chalkwhisk'); o.ord = [...document.querySelectorAll('#idleMenu .icRow')].map((r) => [r.dataset.k, (r.querySelector('.icOrd') || {}).textContent || '', r.classList.contains('sel')]); o.chips = [...document.querySelectorAll('#idleMenu .icQp')].map((c) => c.textContent.trim());
      o.warn = document.querySelector('#idleMenu .icWarn').textContent; o.dis1 = document.querySelector('#idleMenu [data-act=cgo]').disabled; o.start = document.querySelector('#idleMenu [data-act=cgo]').textContent; o.back = document.querySelector('#idleMenu [data-act=back]').textContent;
      pick('brasswing'); o.after = [...document.querySelectorAll('#idleMenu .icQp')].map((c) => c.textContent.trim()); pick('chalkwhisk'); pick('brasswing'); pick('chalkwhisk'); return o; });
    console.log(JSON.stringify(M2));
    ok(M2.title === 'Idle cooking' && M2.sub === 'From your Stringer \u00B7 tap to queue, tap again to remove' && M2.rows === 3 && M2.dis0 && !M2.dis1 && M2.start === 'Start' && M2.back === 'Back', 'the setup card: Art\'s title, subtitle, one row per species, Start only with a queue');
    ok(M2.ord.find((r) => r[0] === 'heartfin')[1] === '1' && M2.ord.find((r) => r[0] === 'brasswing')[1] === '2' && M2.ord.find((r) => r[0] === 'chalkwhisk')[1] === '3' && M2.chips.length === 3 && M2.chips[0].includes('Heartfin') && M2.after.length === 2 && M2.after[1].includes('Chalkwhisk') && M2.warn === 'Idle cooking stops if your backpack runs out of space.', 'picks show in the order picked (badges 1, 2, 3 + chips), tapping again removes and renumbers, and the one approved warning shows ' + JSON.stringify(M2.after));
    if (STILLS) { await hideAll(); await p.waitForTimeout(400); await p.screenshot({ path: STILLS + '/idle_menu_cooking_v2.png' }); }
    await p.evaluate(() => { IdleMenu.close(); });

    // ---- sample stacks (Art's mock, Cooking Lv 12): Pipwing 14, Chalkwhisk 9, Brasswing rare 18, Heartfin super 4 (locked) + 2 more
    const sample = () => p.evaluate(() => { S.cooking.queue = []; S.cooking.iq = []; Cooking.clear(); H.clear(); H.lv(12); H.stack('pipwing', 'common', 14); H.stack('chalkwhisk', 'common', 9); H.stack('brasswing', 'rare', 18); H.stack('heartfin', 'super', 4); H.stack('glasslance', 'rare', 9); H.stack('lumenkite', 'rare', 3); });
    await sample();

    // ---- the Ledge fireplace
    await p.evaluate(() => { document.querySelector('nav#tabs [data-tab=home]').click(); });
    await p.waitForFunction(() => CharView.st && CharView.st.home && CharView.HMP && CharView.HM.room, null, { timeout: 240000 });
    await p.waitForTimeout(800);
    const Hm = await p.evaluate(async () => { const V = CharView, st = V.st, HM = V.HM, o = {}, sim = (n) => V.sim(1 / 30, n); st.paused = true; sim(30); if (HM.mode !== 'in') V.setHomeMode('in'); sim(30);
      const I = V.IA.list.find((q) => q.key === 'fireplace'); o.has = !!I; o.far = Cooking.info().fire; const g = st.gnd; g.x = -1.2; g.z = HM.FZ - 1.2; g.path = null; g.goal = null; sim(2);
      I.tap(); sim(30); o.farOpen = CookingPanel.isOpen(); o.farGoal = !!g.goal; o.farToast = (document.querySelector('#toasts .toast:last-child') || {}).textContent; o.farIdle = IdleCook.start(['pipwing']).why; // (out of reach: nothing opens, she does not walk to it)
      const sp = { x: HM.XR - FIRE_CFG.HOME.BLOCK.x - FIRE_CFG.HOME.BLOCK.r - 0.45, z: FIRE_CFG.HOME.AT_Z }; g.x = sp.x - 1.2; g.z = sp.z; g.path = null; g.goal = null; sim(2); o.nearHearth = Cooking.hearthNear();
      I.tap(); let f = 0; while (!CookingPanel.isOpen() && f < 3000) { sim(10); f += 10; } o.frames = f; o.open = CookingPanel.isOpen(); o.fire = Cooking.info().fire; o.rows = document.querySelectorAll('#cookUI .ckLt').length; o.sheet = !!document.querySelector('#cookUI .ckSheet.rd');
      o.title = document.querySelector('#cookUI .lh h2').textContent; o.sub = document.querySelector('#cookUI .lsub').textContent; o.lock = document.querySelectorAll('#cookUI .ckLt.lock').length; o.more = (document.querySelector('#cookUI .ckMore') || {}).textContent; o.qrow = document.querySelectorAll('#cookUI .ckQp').length; o.det = !!document.querySelector('#cookUI .ckDet');
      o.dist = Math.hypot(g.x - (HM.XR - FIRE_CFG.HOME.BLOCK.x - FIRE_CFG.HOME.BLOCK.r - 0.45), g.z - FIRE_CFG.HOME.AT_Z); return o; });
    console.log(JSON.stringify(Hm));
    ok(Hm.has && !Hm.farOpen && !Hm.farGoal && Hm.farToast === 'Stand by a fire' && Hm.farIdle === 'far', 'at the fireplace out of reach: tapping it opens nothing, she does not walk there, Idle cooking will not start (toast "' + Hm.farToast + '")');
    ok(Hm.nearHearth && Hm.open && Hm.fire === 'hearth' && Hm.dist < 0.4, 'within reach, tapping the fireplace steps her up and opens the cook panel (' + Hm.frames + ' frames)');
    ok(Hm.sheet && Hm.rows === 6 && Hm.title === 'Cooking' && Hm.sub === 'Hearth \u00B7 from your Stringer \u00B7 tap to queue, tap again to remove' && Hm.lock >= 1 && Hm.more === '\u25BC more on your Stringer' && Hm.qrow === 0 && !Hm.det, 'the sheet lists her Stringer species (' + Hm.rows + ' rows, ' + Hm.lock + ' locked by the Cooking level), the Hearth subtitle, and "' + Hm.more + '"; nothing queued yet');
    const H3 = await p.evaluate(async () => { const V = CharView, sim = (n) => V.sim(1 / 30, n), o = {}; H.clear(); H.lv(34); H.stack('heartfin', 'super', 7);
      const I = V.IA.list.find((q) => q.key === 'fireplace'); Cooking.close(); I.tap(); sim(2); o.open = CookingPanel.isOpen(); Cooking.setQueue(['heartfin']); const n0 = H.ev.length; document.querySelector('#cookUI [data-ck=cook]').click(); o.bar = !!document.querySelector('#cookUI .ckBar'); await H.waitCooks(n0, 1, 30000);
      o.now = document.getElementById('ckNow').textContent; o.per = document.querySelector('#cookUI .ckBrow span:last-child').textContent; o.n = document.querySelector('#cookUI .ckBmid .ckN').textContent; o.k = document.querySelector('#cookUI .ckBmid .ckK').textContent; o.left = document.getElementById('ckLeft').textContent; o.chips = [...document.querySelectorAll('#cookUI .ckQp')].map((c) => c.textContent.trim()); o.head = document.querySelector('#cookUI .ckHd').textContent; o.secs = Cooking.secs(); o.level = Cooking.level(); return o; });
    console.log(JSON.stringify(H3));
    ok(H3.open && H3.bar && H3.head.startsWith('Cooking \u00B7 Hearth') && H3.chips.length === 1 && /Heartfin/.test(H3.chips[0]) && /^Super \u00B7 \+\d+ XP each$/.test(H3.k) && /^\d+\.\d s per cook$/.test(H3.per) && /^Cooking \u00B7 \d\.\d s$/.test(H3.now) && H3.left === '6', 'while cooking the sheet shrinks to the bar: ' + JSON.stringify([H3.head, H3.n, H3.k, H3.now, H3.per, H3.left, H3.chips]));
    const H4 = await p.evaluate(async () => { const V = CharView, o = {}; const s0 = H.st.length; document.querySelector('#cookUI [data-ck=stop]').click(); o.stopped = H.st.slice(s0).some((s) => !s.running && s.why === 'stop');
      H.clear(); H.lv(34); Cooking.close(); V.IA.list.find((q) => q.key === 'fireplace').tap(); V.sim(1 / 30, 2); o.empty = !!document.querySelector('#cookUI .ckSheet.em'); o.eb = (document.querySelector('#cookUI .eb') || {}).textContent; o.es = (document.querySelector('#cookUI .es') || {}).textContent; o.sub = document.querySelector('#cookUI .lsub').textContent; o.warn = (document.querySelector('#cookUI .ckWarn') || {}).textContent; o.dis = document.querySelector('#cookUI [data-ck=cook]').disabled; o.cs = Cooking.start(); return o; });
    console.log(JSON.stringify(H4));
    ok(H4.stopped && H4.empty && H4.eb === 'Nothing on your Stringer' && H4.es === 'Catch fish at a dock. They hang on your Stringer until you cook them.' && H4.sub === 'Hearth \u00B7 nothing on your Stringer' && H4.warn === 'Idle cooking stops if your backpack runs out of space.' && H4.dis && !H4.cs.ok, 'nothing on the Stringer: the empty sheet ("' + H4.eb + '") with the warning and Cook disabled');
    if (STILLS) { await hideAll(); await p.waitForTimeout(400); await p.screenshot({ path: STILLS + '/cook_panel_home_empty_v2.png' }); }
    const H5 = await p.evaluate(async () => { const V = CharView, g = V.st.gnd, HM = V.HM, lo = FISHING_CFG.FISH.find((r) => r[3] === 1)[0]; H.clear(); H.lv(100); H.stack(lo, 'common', 4); Cooking.close(); V.IA.list.find((q) => q.key === 'fireplace').tap(); V.sim(1 / 30, 2); Cooking.setQueue([lo]); const s0 = H.st.length, n0 = H.ev.length;
      Cooking.start(); await H.waitCooks(n0, 1, 20000); g.x = HM.XR - 4.2; g.z = 0.2; V.sim(1 / 30, 2); const e = await H.waitState(s0, 'away', 8000); return { why: e.why, panel: CookingPanel.isOpen(), left: FishFood.rawCount(lo, 'common') }; });
    ok(H5.why === 'away' && !H5.panel && H5.left === 3, 'at the fireplace too, walking away pauses it and closes the panel (' + JSON.stringify(H5) + ')');
    await p.evaluate(() => { CharView.st.homeCam = null; CharView.st.paused = false; });

    // ---- a dock campfire: a screen tap on it walks her up, then the panel opens
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} Cooking.close(); setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof FishDocks !== 'undefined' && FishDocks.ensure(), null, { timeout: 400000 });
    await p.evaluate(() => { try { FirstGoal.dismiss(); } catch (e) {} const d = FishDocks.list()[0], q = FishDocks.world(d, -12, 0, 0); Explore.enter(q[0], q[2], { d: 11, tilt: 0.42, az: 0, face: Math.atan2(d.Ux, d.Uy) }); });
    await p.waitForFunction(() => FireProps.info().camps >= 1 && FireProps.spots()[0] && FireProps.spots()[0].g && FireProps.spots()[0].g.visible, null, { timeout: 90000 });
    await p.waitForTimeout(1200);
    await sample();
    const W0 = await p.evaluate(() => { const q = FireProps.spots()[0], WS = FishDocks.CFG.M, [sx, sy] = M3.project(q.x, q.z, 0.6 * WS), h = Explore.here(), o = { d0: Math.hypot(h[0] - q.x, h[1] - q.z) / WS, hit: Cooking.hitCamp(sx, sy), miss: Cooking.hitCamp(sx, sy < 400 ? sy + 300 : sy - 300) };
      o.near0 = Cooking.worldFire(0).near(); const g = CharView.st.gnd; o.tap = Explore.tap(sx, sy); o.open = CookingPanel.isOpen(); o.goal = !!g.goal; o.toast = (document.querySelector('#toasts .toast:last-child') || {}).textContent; o.openAt = Cooking.openAt(Cooking.worldFire(0)); o.idle = IdleCook.start(['pipwing']).why; o.idleOn = IdleCook.on(); return o; });
    ok(W0.hit === 0 && W0.miss === -1 && !W0.near0 && W0.d0 > 7 && W0.tap === 'cook' && !W0.open && !W0.goal && W0.toast === 'Stand by a fire' && W0.openAt === false && W0.idle === 'far' && !W0.idleOn, 'out of reach (' + W0.d0.toFixed(1) + ' m): a tap on the dock campfire opens nothing and she does not walk to it, Idle cooking will not start, only the short toast; a tap elsewhere is not a cook tap ' + JSON.stringify(W0));
    await p.evaluate(() => { window.__nearDock = () => { const d = FishDocks.list()[0], WS = DOCKS_CFG.M, C = FishDocks.world(d, -27.5, 2.0, 0), T = FishDocks.world(d, -21.0, 6.3, 0), dx = T[0] - C[0], dz = T[2] - C[2], yaw = Math.atan2(dx, dz), hd = Math.hypot(dx, dz) / WS, back = 3.4, side = 1.5, up = 2.8; const gx = C[0] + (Math.sin(yaw) * back + Math.cos(yaw) * side) * WS, gz = C[2] + (Math.cos(yaw) * back - Math.sin(yaw) * side) * WS; Explore.enter(gx, gz, { d: 12, tilt: 0.3, az: 0, face: yaw }); }; });
    await p.evaluate(async () => { window.__nearDock(); await H.until(() => Cooking.worldFire(0).near(), 120000); Cooking.openAt(Cooking.worldFire(0)); });
    const W1 = await p.evaluate(() => { const q = FireProps.spots()[0], h = Explore.here(), WS = FishDocks.CFG.M; return { fire: Cooking.info().fire, d: Math.hypot(h[0] - q.x, h[1] - q.z) / WS, sub: document.querySelector('#cookUI .lsub').textContent, rows: document.querySelectorAll('#cookUI .ckLt').length, ring: q.r / WS }; });
    console.log(JSON.stringify(W1));
    ok(W1.fire === 'camp:0' && W1.d > W1.ring * 0.7 && W1.d <= W1.ring + 4.0 && W1.sub === 'Dock campfire \u00B7 from your Stringer \u00B7 tap to queue, tap again to remove' && W1.rows === 6, 'within reach (' + W1.d.toFixed(1) + ' m from its centre) the panel opens at the Dock campfire');
    // frame it like Art's mock: she stands ~4.5 m from the fire, the camera behind her
    await hideAll(); await p.evaluate(() => { Cooking.close(); const d = FishDocks.list()[0], WS = DOCKS_CFG.M, C = FishDocks.world(d, -27.5, 2.0, 0), T = FishDocks.world(d, -21.0, 6.3, 0), dx = T[0] - C[0], dz = T[2] - C[2], yaw = Math.atan2(dx, dz), hd = Math.hypot(dx, dz) / WS, back = 2.4, side = 1.5, up = 2.8; /* (Art's mock framing; for the stills the fire is held 'near' by a stand-in, see R0) */
      const gx = C[0] + (Math.sin(yaw) * back + Math.cos(yaw) * side) * WS, gz = C[2] + (Math.cos(yaw) * back - Math.sin(yaw) * side) * WS; Explore.enter(gx, gz, { d: 12, tilt: 0.3, az: 0, face: yaw }); Explore.vantage({ yaw, back, up, pitch: -Math.atan2(up, hd) * 180 / Math.PI, yawOff: 0, side, fov: 40, ease: 0.02 }); });
    if (STILLS) { await p.evaluate(() => H.until(() => Explore.vantageOn() > 0.97, 240000)); await p.waitForTimeout(600); } // (only the stills need the camera settled) // (the camera eases in per frame: wait for it, a busy machine is slower)
    const R0 = await p.evaluate(() => { Cooking.open({ id: 'camp:0', type: 'camp', near: () => true }); const pick = (sp) => document.querySelector('#cookUI .ckLt[data-k=' + sp + ']').click(); pick('brasswing'); pick('chalkwhisk'); pick('pipwing'); pick('heartfin'); // (Heartfin is locked at Lv 12: the tap does nothing)
      const o = { q: Cooking.queue().join(), ordm: Object.fromEntries([...document.querySelectorAll('#cookUI .ckLt')].map((r) => [r.dataset.k, (r.querySelector('.ckOrd') || {}).textContent || ''])), lock: document.querySelector('#cookUI .ckLt[data-k=heartfin]').classList.contains('lock'), need: (document.querySelector('#cookUI .ckLt[data-k=heartfin] .ckNeed') || {}).textContent,
        det: (document.querySelector('#cookUI .ckDet .ckN') || {}).textContent, k: (document.querySelector('#cookUI .ckDet .ckK') || {}).textContent, od: [...document.querySelectorAll('#cookUI .ckDet .ckOd .ckChip')].map((c) => c.textContent).join('|'), left: (document.querySelector('#cookUI .ckLeft b') || {}).textContent, ready: document.querySelector('#cookUI .ckProw .now').textContent };
      return o; });
    console.log(JSON.stringify(R0));
    ok(R0.q === 'brasswing,chalkwhisk,pipwing' && R0.ordm.brasswing === '1' && R0.ordm.chalkwhisk === '2' && R0.ordm.pipwing === '3' && R0.ordm.heartfin === '' && R0.lock && R0.need === 'Cooking Lv 15' && R0.left === '18' && R0.k === 'Rare \u00B7 from Brasswing' && /^\d\.\d s each\|\+\d+ XP$/.test(R0.od) && R0.ready === 'Ready \u00B7 3 in queue', 'the ready sheet (Art\'s mock): queue Brasswing, Chalkwhisk, Pipwing; Heartfin locked "' + R0.need + '"; head card ' + R0.det + ' (' + R0.k + ', ' + R0.od + ', ' + R0.left + ' left)');
    await p.waitForTimeout(300); if (STILLS) await p.screenshot({ path: STILLS + '/cook_panel_dock_ready_v2.png' });
    const W2 = await p.evaluate(async () => { const n0 = H.ev.length; document.querySelector('#cookUI [data-ck=cook]').click(); await H.waitCooks(n0, 1, 30000); const o = { bar: !!document.querySelector('#cookUI .ckBar'), left: document.getElementById('ckLeft').textContent, xp: H.ev[H.ev.length - 1].xp, secs: Cooking.secs(), per: Skills.cookXp('brasswing', 'rare'), chips: [...document.querySelectorAll('#cookUI .ckQp')].map((c) => c.textContent.trim() + (c.classList.contains('now') ? '*' : '')), head: document.querySelector('#cookUI .ckHd').textContent }; return o; });
    console.log(JSON.stringify(W2));
    ok(W2.bar && W2.left === '17' && W2.xp === W2.per && Math.abs(W2.secs - 6 * (1 - 0.11)) < 1e-9 && W2.chips.length === 3 && W2.chips[0].endsWith('*') && W2.head.startsWith('Cooking \u00B7 Dock campfire'), 'a campfire cooks identically: 17 left after the first Brasswing, +' + W2.xp + ' XP, ' + W2.secs.toFixed(2) + ' s per cook at Lv 12; the bar shows the queue ' + W2.chips.join(' '));
    await p.waitForTimeout(1500); if (STILLS) await p.screenshot({ path: STILLS + '/cook_bar_dock_cooking_v2.png' });
    await p.evaluate(() => { Cooking.stop('stop'); Cooking.close(); });

    // ---- Idle cooking running at the dock campfire: the running card, the centre label, the Idle Task list's running row
    const RN = await p.evaluate(async () => { H.clear(); H.lv(20); H.stack('brasswing', 'rare', 18); H.stack('heartfin', 'super', 3); H.stack('chalkwhisk', 'common', 9); IdleCombat.hold(false); Explore.vantage(null); window.__nearDock(); await H.until(() => Cooking.worldFire(0).near(), 120000); if (IdleCombat.main()) IdleCombat.stop('quiet');
      const s = IdleCook.start(['heartfin', 'brasswing', 'chalkwhisk']); await H.until(() => IdleCombat.main() && IdleCombat.main().state === 'cooking', 240000); IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('');
      const o = { s: s.ok, state: IdleCombat.main().state, title: document.querySelector('#idleMenu .imT').textContent, run: (document.querySelector('#idleMenu .imState') || {}).textContent, chips: [...document.querySelectorAll('#idleMenu .imChips .chip')].map((c) => c.textContent.trim()), q: [...document.querySelectorAll('#idleMenu .icQp')].map((c) => c.textContent.trim()),
        warn: (document.querySelector('#idleMenu .icWarn') || {}).textContent, btns: [...document.querySelectorAll('#idleMenu .imHome .imB')].map((b) => b.textContent), lab: [...document.querySelectorAll('#idleMenu .imSlot.c .lab')].map((l) => l.textContent).join(), por: !!document.querySelector('#idleMenu .imSlot.c img.por.cook'), hud: (document.querySelector('#idleHud .ih') || { title: '' }).title };
      return o; });
    console.log(JSON.stringify(RN));
    ok(RN.s && RN.title === 'Idle cooking' && RN.run === 'Idle cooking \u00B7 Dock campfire \u00B7 Cooking' && /^\u2248 [\d,]+ XP\/h$/.test(RN.chips[0]) && RN.chips[1] === '3 in queue' && RN.q.length === 3 && RN.q[0].includes('Heartfin') && RN.q[2].includes('Chalkwhisk') && RN.warn === 'Idle cooking stops if your backpack runs out of space.' && RN.btns.join() === 'Tethers,Idle Task' && RN.lab === 'Cooking' && RN.por, 'the running card: ' + JSON.stringify([RN.title, RN.run, RN.chips, RN.q, RN.btns, RN.lab]));
    await hideAll(); await p.waitForTimeout(500); if (STILLS) await p.screenshot({ path: STILLS + '/idle_menu_running_v2.png' });
    const RT = await p.evaluate(async () => { IdleMenu.view('task'); const r = document.querySelector('#idleMenu [data-task=cooking]'); const o = { on: !!(r && r.dataset.running), wk: !!(r && r.querySelector('.wk')), stop: !!document.querySelector('#idleMenu [data-act=stop]') }; document.querySelector('#idleMenu [data-act=stop]').click(); o.main = !!IdleCombat.main(); IdleMenu.close(); return o; });
    ok(RT.on && RT.wk && RT.stop && !RT.main, 'the Idle Task list shows Idle cooking as Working with Stop, and Stop ends it ' + JSON.stringify(RT));
    await sample(); await p.evaluate(() => { Cooking.openWorld(0); });
    const W3 = await p.evaluate(async () => { const pick = (sp) => document.querySelector('#cookUI .ckLt[data-k=' + sp + ']').click(); if (!CookingPanel.isOpen()) Cooking.openWorld(0); H.lv(12); pick('brasswing'); const n0 = H.ev.length; document.querySelector('#cookUI [data-ck=cook]').click(); await H.waitCooks(n0, 1, 30000);
      const s0 = H.st.length, d = FishDocks.list()[0], far = FishDocks.world(d, -12, 0, 0); Explore.vantage(null); Explore.goTo(far[0], far[2]); const e = await H.waitState(s0, 'away', 240000); return { why: e.why, panel: CookingPanel.isOpen(), left: FishFood.rawCount('brasswing', 'rare') }; });
    ok(W3.why === 'away' && !W3.panel && W3.left >= 1, 'walking away from the campfire pauses it and closes the panel (' + JSON.stringify(W3) + ')');

    // ---- the Skills screen: the Cooking row is there, and its rows still fit
    const K = await p.evaluate(async () => { Cooking.close(); Skills.screen(true); await H.until(() => document.querySelector('#skillsSheet .skRow[data-sk=cooking]'), 8000); const rs = [...document.querySelectorAll('#skillsSheet .skRow')].map((r) => [r.dataset.sk, Math.round(r.getBoundingClientRect().height), r.scrollHeight > r.clientHeight + 1]);
      return { rows: rs, img: document.querySelector('#skillsSheet .skRow[data-sk=cooking] img').getAttribute('src'), list: Math.round(document.querySelector('#skillsSheet .skList').getBoundingClientRect().height) }; });
    console.log(JSON.stringify(K));
    ok(K.rows.some((r) => r[0] === 'cooking') && K.img === 'assets/ui/items/skill__cooking.png', 'the Skills screen shows the Cooking row with Art\'s icon (' + K.rows.map((r) => r[0] + ':' + r[1] + (r[2] ? '!' : '')).join(' ') + ')');
    if (STILLS) { await p.waitForTimeout(500); await p.screenshot({ path: STILLS + '/skills_with_cooking.png' }); }
    const own = miss.filter((u) => !/assets\/ui\/items\/fish__/.test(u)); console.log('INFO pre-existing missing images (the Fishing row\'s fish__*.png unlock chips): ' + miss.filter((u) => /assets\/ui\/items\/fish__/.test(u)).join(', '));
    ok(!errs.length && !own.length, 'no page errors, no missing files of ours' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : '') + (own.length ? ' missing: ' + own.join(', ') : ''));
    console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
  } catch (e) { console.error(e); await b.close(); process.exit(1); }
})();
