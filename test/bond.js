// (Dominic via Art, 4 Dec 2026: pet_food_v2.md) TETHER BOND LEVEL: src/beasts/bond_data.js + bond.js, the stats / spare / release hooks in src/beasts/beasts.js and the star rows.
// The Bond clock is held (BeastBond.hold) and driven by hand with explicit timestamps, so nothing waits on a timer; the page's own DOM / state is awaited. Stills: SHOTS=dir.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOTS = process.env.SHOTS || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOTS ? 2 : 1 }), p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function' && typeof BeastBond !== 'undefined', null, { timeout: 120000 }); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 200000 });
  await p.waitForFunction(() => { const bt = document.getElementById('hdBoot'); return !(bt && bt.classList.contains('on')); }, null, { timeout: 200000 }).catch(() => console.log('boot screen still up'));
  const shot = async (name) => { if (!SHOTS) return; await p.evaluate(() => Promise.all([...document.querySelectorAll('img')].map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; }))))); await p.screenshot({ path: `${SHOTS}/${name}.jpg`, type: 'jpeg', quality: 70 }); };

  // A. the numbers: the five thresholds, stars, progress (4,000 / 8,000 toward star 1), activity-level rates, feed XP table
  const A = await p.evaluate(() => { const B = BeastBond, C = BOND_CFG, F = typeof FISH_FOOD !== 'undefined' ? FISH_FOOD : null;
    const match = F && F.TIERS.every((t) => { const row = C.FEED.XP[Math.min(t.lv, C.FEED.holdLv)]; return row && t.bond && row.join() === t.bond.join(); });
    return { at: C.STAR_AT.join(), s: [0, 7999, 8000, 19999, 20000, 38000, 63999, 64000, 99999, 100000].map((x) => B.stars(x)).join(),
      p: JSON.stringify(B.progress(4000)), p3: JSON.stringify(B.progress(25000)), p5: JSON.stringify(B.progress(100000)),
      r1: [B.rateIdle(1), B.rateCombat(1), B.rateIdle(35), B.rateCombat(35), B.rateIdle(60), B.rateIdle(120), B.rateIdle(300), B.rateCombat(300)].join(),
      cap: C.FEED.dailyCap, gulp: C.FEED.gulp, tz: C.FEED.tz, art: C.STAR_ART,
      cum: [8000, 12000, 18000, 26000, 36000].every((d, i) => C.STAR_AT[i] - (C.STAR_AT[i - 1] || 0) === d),
      xp: [B.itemXp(1, 'common'), B.itemXp(1, 'rare'), B.itemXp(1, 'super'), B.itemXp(5, 'rare'), B.itemXp(60, 'common'), B.itemXp(65, 'super'), B.itemXp(300, 'common')].join(),
      match, al: [B.activityLevel('idle:combat:lumen_mushroom'), B.activityLevel('idle:mine:iron'), B.activityLevel('idle:fish:emberwound')].join() }; });
  ok(A.at === '8000,20000,38000,64000,100000' && A.cum && A.s === '0,0,1,1,2,3,3,4,4,5', 'XP per star 8,000 / 12,000 / 18,000 / 26,000 / 36,000 = 100,000 to a pet; stars from XP ' + A.s);
  ok(A.p === '{"stars":0,"into":4000,"need":8000,"next":1}' && A.p3 === '{"stars":2,"into":5000,"need":18000,"next":3}' && A.p5 === '{"stars":5,"into":0,"need":0,"next":0}', 'progress reads 4,000 / 8,000 toward star 1, 5,000 / 18,000 toward star 3, none at 5');
  ok(A.r1 === '80,160,110,220,160,240,300,600' && A.cap === 10000 && A.gulp == null && A.tz === 'America/Chicago' && A.art && A.art.dir === 'assets/ui/bond/' && A.art.files.filled === 'star_filled' && A.art.files.badge === 'badge_pet' && A.art.prefer === 3, 'idle/combat XP/h scale with activity level (1->80/160, 35->110/220, 60->160, 120->240, 300->300/600); feed cap 10,000 per day (America/Chicago), no gulp; STAR_ART points at Art\'s 3x Bond stars ' + A.r1);
  ok(A.xp === '1,2,4,3,20,80,20' && A.match && A.al === '1,20,18', 'feed XP is 1:2:4 by rarity, held at 20/40/80 from Lv 60 up, and matches FISH_FOOD.TIERS[].bond; activityLevel reads combat/ore/site levels ' + JSON.stringify({ xp: A.xp, al: A.al, match: A.match }));

  // a clean save: Combat 100 (2 party slots, idle slots open to the first ring), a few beasts
  const S0 = await p.evaluate(() => { BeastBond.hold(true); S.combat.xp = Math.ceil(Combat.xpTo(100)); S.beasts = null; Beasts.migrate(S); const bb = S.beasts, g = (id) => Beasts.dev.grant(id).uid;
    const u = { mush: g('lumen_mushroom'), mush2: g('lumen_mushroom'), popbug: g('popbug'), snail: g('caldera_snail'), hog: g('stonehide_hog'), crab: g('reed_crab') }; window.U = u; save();
    return { u, bonds: Beasts.owned().map((q) => q.bond).join(), stars: Beasts.owned().map((q) => BeastBond.starsOf(q)).join(), slots: Beasts.openIdleSlots().length, act: Combat.beastSlots() }; });
  ok(S0.bonds === '0,0,0,0,0,0' && S0.stars === '0,0,0,0,0,0', 'a fresh catch starts at 0 Bond stars (all five outlines)');

  // B. idle Bond: rateIdle(activity level) on an open idle slot whose task is running, none otherwise, no daily cap, time away pays at the same rate
  const B1 = await p.evaluate(() => { const u = U, t0 = Date.now(); Beasts.assignIdle(u.popbug, 'c'); S.beasts.bondAt = t0; const idle = !!BeastBond.idleWorkers().length;
    const a = BeastBond.accrue(t0 + 3600e3); // slot has no task yet: nothing runs
    LumenCircle.setTask('c', 'idle:combat:lumen_mushroom'); const act = LumenCircle.setActive('c', true), w = BeastBond.idleWorkers().length;
    const h1 = BeastBond.accrue(t0 + 2 * 3600e3), x1 = BeastBond.xpOf(u.popbug); BeastBond.accrue(t0 + 26 * 3600e3); const x24 = BeastBond.xpOf(u.popbug); BeastBond.accrue(t0 + 74 * 3600e3);
    const x72 = BeastBond.xpOf(u.popbug), other = BeastBond.xpOf(u.mush), s2 = BeastBond.starsOf(u.popbug);
    S.beasts.bondAt = t0; const before = BeastBond.xpOf(u.popbug); BeastBond.accrue(t0 + 10 * 3600e3); const away = BeastBond.xpOf(u.popbug) - before;
    S.beasts.bondAt = Date.now() + 5000; return { idle, a, act, w, h1, x1, x24, x72, other, s2, away }; }); // (later flushes at the real time find the clock ahead and pay nothing)
  ok(!B1.idle && B1.a === 0, 'a beast on an idle slot with no task running earns nothing');
  ok(B1.act && B1.w === 1 && Math.abs(B1.x1 - 80) < 1e-6 && Math.abs(B1.x24 - 2000) < 1e-6 && Math.abs(B1.x72 - 5840) < 1e-6 && B1.other === 0, 'running idle combat on a Lv 1 creature: 80 XP/h (1 h 80, 25 h 2,000, 73 h 5,840): no daily cap; a beast not on the slot earns none ' + JSON.stringify(B1));
  ok(Math.abs(B1.away - 800) < 1e-6, 'time away (10 h gap since the saved clock) pays the same 80 XP/h = 800');
  const B2 = await p.evaluate(() => { const u = U.mush, t0 = Date.now(); Beasts.assignIdle(u, 'c'); LumenCircle.setTask('c', 'idle:mine:iron'); LumenCircle.setActive('c', true); S.beasts.bondAt = t0; const before = BeastBond.xpOf(u); BeastBond.accrue(t0 + 3600e3); const iron = BeastBond.xpOf(u) - before;
    LumenCircle.setTask('c', 'idle:fish:emberwound'); S.beasts.bondAt = t0 + 3600e3; const b2 = BeastBond.xpOf(u); BeastBond.accrue(t0 + 2 * 3600e3); const fish = BeastBond.xpOf(u) - b2; return { iron, fish, lv: [BeastBond.activityLevel('idle:mine:iron'), BeastBond.activityLevel('idle:fish:emberwound')] }; });
  ok(Math.abs(B2.iron - 100) < 1e-6 && Math.abs(B2.fish - 90) < 1e-6 && B2.lv[0] === 20 && B2.lv[1] === 18, 'idle mining Iron (unlock 20) is 100 XP/h; idle fishing Emberwound (site 18) is 90 XP/h ' + JSON.stringify(B2));

  // C. combat Bond: rateCombat(fight level) for the awake beasts in her ACTIVE party while she is fighting; none otherwise; one assignment, so the idle beast gets none
  const C1 = await p.evaluate(() => { const u = U; Beasts.equipActive(u.mush, 0); Beasts.equipActive(u.hog, 1); Beasts.passOut(u.hog); const x0 = BeastBond.xpOf(u.popbug), m0 = BeastBond.xpOf(u.mush), notFighting = BeastBond.combat(2), fightNow = BeastBond.fighting();
    let g = 0; for (let i = 0; i < 1350; i++) g += BeastBond.combat(2, true, 1); // 1350 x 2 s = 45 min at fight level 1 (160 XP/h)
    const big = BeastBond.combat(3600, true, 1); const hi = BeastBond.combat(2, true, 300); Beasts.wake(u.hog);
    return { notFighting, fightNow, mush: BeastBond.xpOf(u.mush) - m0, hog: BeastBond.xpOf(u.hog), popbug: BeastBond.xpOf(u.popbug) - x0, big, hi, perCall: 160 * 2 / 3600, hiCall: 600 * 2 / 3600 }; });
  ok(C1.notFighting === 0 && !C1.fightNow && Math.abs(C1.mush - (120 + C1.big + C1.hi)) < 1e-6 && C1.hog === 0 && C1.popbug === 0 && Math.abs(C1.big - C1.perCall) < 1e-9 && Math.abs(C1.hi - C1.hiCall) < 1e-9, 'combat Bond: nothing out of a fight; 45 min at fight level 1 = 120 XP (160/h); a level 300 fight is 600/h; a passed-out beast and an idle-slot beast earn none; one tick is capped at 2 s ' + JSON.stringify(C1));

  // D. feeding: one item, XP by food level and rarity (Dock Fry 1/2/4), no gulp, 10,000 XP/day cap after Sweet Tooth, leftover food kept
  const D1 = await p.evaluate(() => { const B = BeastBond, u = U.crab, t = Date.UTC(2026, 11, 4, 18, 0), g = B.feed(u, { tier: 1, rarity: 'common' }, 50, t); const g2 = B.feed(u, 'food:lv1_rare', 3, t), g3 = B.feed(u, { tier: 1, rarity: 'super' }, 1, t);
    const all = B.feedToCap(u, { 'food:lv1_common': 12000 }, t), after = B.feed(u, { tier: 1, rarity: 'common' }, 5, t);
    const nextDay = B.feed(u, { tier: 1, rarity: 'common' }, 10, t + 24 * 3600e3), midnightCT = B.dayKey(Date.UTC(2026, 11, 5, 5, 59)), afterCT = B.dayKey(Date.UTC(2026, 11, 5, 6, 1));
    return { g, g2, g3, all, after, nextDay, midnightCT, afterCT, xp: B.xpOf(u), combatXp: Beasts.get(u).xp }; });
  ok(D1.g.ok && D1.g.used === 50 && D1.g.left === 0 && D1.g.gained === 50, 'one feed action has no item cap (50 Dock Fry Common offered: 50 used, +50 XP)');
  ok(D1.g2.gained === 6 && D1.g3.gained === 4, 'Dock Fry Rare = 2 XP, Super = 4 XP (1:2:4)');
  ok(D1.all.used['food:lv1_common'] === 9940 && Math.abs(D1.all.gained + 60 - 10000) < 1e-9 && D1.all.capLeft === 0 && D1.all.left['food:lv1_common'] === 2060, 'Feed up to cap: spends until 10,000 XP for the day (9,940 more Dock Fry Common after the 60 already fed), leftovers stay ' + JSON.stringify(D1.all));
  ok(!D1.after.ok && D1.after.why === 'cap' && D1.after.used === 0 && D1.after.left === 5, 'at the cap nothing more goes in that day and no food is used');
  ok(D1.nextDay.ok && D1.nextDay.gained === 10 && D1.midnightCT === '2026-12-04' && D1.afterCT === '2026-12-05', 'the cap resets on the America/Chicago calendar day (5:59 UTC 5 Dec = 4 Dec, 6:01 = 5 Dec)');
  ok(D1.combatXp === 0, 'feeding gives no Combat XP');
  const D2 = await p.evaluate(() => { const B = BeastBond, u = U.snail, t = Date.UTC(2026, 11, 4, 18, 0); S.beasts.tree = Object.assign({}, S.beasts.tree, { sweet_tooth: 3 }); const x = B.feed(u, { tier: 1, rarity: 'common' }, 1, t), pr = B.itemXp(1, 'common'); // Sweet Tooth x3 = +30%, Dock Fry Common = 1.3
    const all = B.feedToCap(u, { 'food:lv1_common': 20000 }, t); delete S.beasts.tree.sweet_tooth; return { x, pr, fed: B.fedToday(u, t), left: all.left['food:lv1_common'], used: all.used['food:lv1_common'], cap: all.capLeft }; });
  ok(Math.abs(D2.pr - 1.3) < 1e-9 && Math.abs(D2.x.gained - 1.3) < 1e-9 && Math.abs(D2.fed - 9999.6) < 1e-9 && D2.used === 7691 && D2.left === 20000 - 7691 && Math.abs(D2.cap - 0.4) < 1e-9, 'Sweet Tooth adds its % first and the 10,000 cap is applied after it (it cannot be bypassed): a Dock Fry Common is 1.3 XP, 7,692 items fill the cap (the last that fully fits), 0.4 XP of room is left unfilled ' + JSON.stringify(D2));

  // E. stars, events, the pet
  const E = await p.evaluate(() => { const B = BeastBond, u = U.hog, ev = []; const f = (e) => ev.push(e.detail.why + ':' + e.detail.stars); window.addEventListener('hd:beast', f);
    B.addXp(u, 7999); const s0 = B.starsOf(u); B.addXp(u, 1); const s1 = B.starsOf(u); B.addXp(u, 50000); const s3 = B.starsOf(u); B.addXp(u, 99999); const sm = B.starsOf(u), xp = B.xpOf(u), more = B.addXp(u, 5);
    window.removeEventListener('hd:beast', f); return { s0, s1, s3, sm, xp, more, ev: ev.join(), pet: B.isPet(u), bk: Beasts.get(u).bond }; });
  ok(E.s0 === 0 && E.s1 === 1 && E.s3 === 3 && E.sm === 5 && E.xp === 100000 && E.more === 0 && E.pet, 'stars fill at 8,000 / 20,000 / 38,000 / 64,000 / 100,000 and stop at 100,000 (a pet) ' + JSON.stringify(E));
  ok(E.ev === 'star:1,star:2,star:3,star:4,star:5,pet:5', 'a star change fires hd:beast star (and pet at 5): ' + E.ev);

  // F. personal stars + the pack: a pet's species adds tokens (regular 1, boss 3) to every owned beast and a new catch, never her; order = level, flats, %, personal, Fang
  const F = await p.evaluate(() => { const B = BeastBond, K = 40, hp = (T, base) => Math.round((base + 16 * T / (T + K)) * (1 + 0.2 * T / (T + K)));
    const raw = Beasts.stats(U.mush, 1, { raw: true }), base = raw.hp, hogRaw = Beasts.stats(U.hog, 1, { raw: true });
    const t0 = B.pack(); const hogPet = Beasts.stats(U.hog, 1), m0 = Beasts.stats(U.mush2, 1);
    // hog is a 5-star pet already (E): T = 1; 2 stars on mush2 = +4% of its own stats only
    B.addXp(U.mush2, 20000); const m2 = Beasts.stats(U.mush2, 1), m1 = Beasts.stats(U.mush, 1), crab = Beasts.stats('lumen_mushroom', 1);
    const T1 = B.pack(); B.addXp(U.snail, 100000); const T4 = B.pack(); B.addXp(U.mush, 100000); B.addXp(U.mush2, 100000); const T5 = B.pack(); // second copy of a species adds no token; mush -> +1 token, snail is a boss: +3
    const hero = typeof Combat !== 'undefined' && Combat.playerStats ? Combat.playerStats() : null;
    return { baseHp: base, T1: T1.T, T4: T4.T, T5: T5.T, k1: T1.flatHp, hogRawHp: hogRaw.hp, hogHp: hogPet.hp, mush2: m2, m1hp: m1.hp, crabHp: crab.hp, expectPack: hp(T1.T, base), expect5: Math.round((hogRaw.hp + 16 * T1.T / (T1.T + K)) * (1 + 0.2 * T1.T / (T1.T + K)) * 1.1), expect2: Math.round((base + 16 * T1.T / (T1.T + K)) * (1 + 0.2 * T1.T / (T1.T + K)) * 1.04), noStarsHp: m0.hp, mightAt1: T1.might, hero: !!hero }; });
  ok(F.T1 === 1 && F.T4 === 4 && F.T5 === 5, 'pack tokens: Stonehide Hog pet = 1, a Caldera Snail boss pet = +3, a second Lumen Mushroom copy adds nothing (1 -> 4 -> 5) ' + [F.T1, F.T4, F.T5]);
  ok(F.m1hp === F.expectPack && F.crabHp === F.expectPack, 'a new Lv 1 beast gets Pack Start + Pack Might: HP ' + F.baseHp + ' -> ' + F.m1hp + ' (T = 1); a species with no copy at 5 stars gets the same');
  ok(F.hogHp === F.expect5, 'a 5-star pet: pack, then its own +10% only on itself: ' + F.hogRawHp + ' -> ' + F.hogHp);
  ok(F.mush2.hp === F.expect2, 'a 2-star copy gets +4% on itself only (HP ' + F.mush2.hp + ')');
  const Fr = await p.evaluate(() => ({ raw: JSON.stringify(Beasts.stats('popbug', 5, { raw: true })), hp: Beasts.stats('popbug', 5, { raw: true }).hp, pop: Beasts.stats(U.popbug, 5).hp }));
  ok(Fr.pop > Fr.hp, 'the raw formula (raw: true) is untouched by the pack; the normal stats include it');

  // G. rows: a save written before Bond opens at 0, bad values are cleaned, a bound copy keeps the raised one, the bind confirm and release report the stars lost
  const G = await p.evaluate(() => { const B = BeastBond, old = JSON.parse(JSON.stringify(S.beasts)); for (const q of old.owned) { delete q.bond; delete q.feed; delete q.nm; } old.owned[0].bond = -5; old.owned[1].bond = 999999; old.owned[2].bond = 'x'; old.owned[3].feed = { d: 'nope', x: 5 }; old.owned[4].nm = 'Hacker'; old.v = 0; delete old.bondAt;
    const keep = S.beasts; S.beasts = old; Beasts.migrate(S); const rows = Beasts.owned().map((q) => [q.bond, !!q.feed, q.nm || '']); const bondAt = S.beasts.bondAt; S.beasts = keep; return { rows, bondAt }; });
  ok(G.rows[0][0] === 0 && G.rows[1][0] === 100000 && G.rows[2][0] === 0 && !G.rows[3][1] && G.rows[4][2] === '' && G.bondAt === 0, 'migrate: missing / negative / junk Bond -> 0, over the max -> 100,000, a bad feed ledger and a name on a non-pet are dropped ' + JSON.stringify(G));
  const Gv = await p.evaluate(() => {
    const keep = S.beasts, raw = { v: keep.v, bondAt: 0, owned: [
      { uid: 9001, id: 'popbug', xp: 0, at: 1, bond: 800, feed: { d: '2026-12-04', x: 500 } },
      { uid: 9002, id: 'reed_crab', xp: 0, at: 1, bond: 10000 },
      { uid: 9003, id: 'galehare', xp: 0, at: 1, bond: 400 }
    ], active: [null, null, null], idle: {}, meter: {}, seen: {}, kills: {}, caught: {}, knots: 0, nextUid: 9004, lost: 0 };
    S.beasts = raw; Beasts.migrate(S); const rows = Beasts.owned().map((q) => [q.uid, q.bond, BeastBond.starsOf(q), q.feed && q.feed.x, S.beasts.bondV]); S.beasts = keep; return { rows, v: raw.bondV }; });
  ok(Gv.rows[0][1] === 8000 && Gv.rows[0][2] === 1 && Gv.rows[0][3] === 5000 && Gv.rows[1][1] === 100000 && Gv.rows[1][2] === 5 && Gv.rows[2][1] === 4000 && Gv.rows[2][2] === 0 && Gv.v === 2, 'v1 save: Bond XP x10 (same curve), a 1-star and a 5-star pet keep their stars, today\'s 500 feed XP becomes 5,000 of the 10,000 cap ' + JSON.stringify(Gv));
  const H = await p.evaluate(() => { const B = BeastBond, a = Beasts.get(U.mush), b = Beasts.get(U.mush2); Beasts.unassign(U.mush); Beasts.unassign(U.mush2); const sp = Beasts.spare('lumen_mushroom'); // both are 5 stars; make mush2 the lower
    b.bond = 10000; const sp2 = Beasts.spare('lumen_mushroom'), r = Beasts.release(U.mush2); return { same: sp && [U.mush, U.mush2].includes(sp.uid), sp2: sp2 && sp2.uid === U.mush2, r: r.ok, stars: r.stars, left: Beasts.count('lumen_mushroom') }; });
  ok(H.sp2 && H.r && H.stars === 1 && H.left === 1, 'Bind takes the lowest-Bond copy (the raised one stays) and reports the stars lost (1) ' + JSON.stringify(H));
  const N = await p.evaluate(() => { const B = BeastBond, a = B.rename(U.crab, 'Nope'), n0 = B.nameOf(U.crab), b = B.rename(U.snail, '<b>Big "Cal"</b> the very long named snail'), n1 = B.nameOf(U.snail), c = B.rename(U.snail, ''); return { a, n0, b, n1, n2: B.nameOf(U.snail) }; });
  ok(!N.a && N.n0 === 'Reed Crab' && N.b && N.n1 === 'bBig Cal/b the v' && N.n2 === 'Caldera Snail', 'only a pet can be named (markup stripped, 16 chars); empty = the species name ' + JSON.stringify(N));

  // H. the placeholder UI + the single art hook
  await p.evaluate(() => { const B = BeastBond; B.addXp(U.popbug, 1000); B.addXp(U.mush, 0); S.beasts.owned.find((q) => q.uid === U.crab).bond = 25000; Beasts.equipActive(U.crab, 0); Beasts.assignIdle(U.popbug, 'c'); Beasts.unassign(U.hog); Beasts.equipActive(U.hog, 1); save(); });
  await p.click('nav#tabs [data-tab=beasts]'); await p.waitForSelector('#jnBook [data-jn=beast]'); await p.click('#jnBook [data-jn=beast]'); await p.waitForSelector('#bkBook [data-page=cover]'); // (Journal) the Beast Book opens from the Journal
  const U1 = await p.evaluate(async (id) => { BeastBook.detail(id); for (let i = 0; i < 60 && !document.querySelector('#bkBook .bdP'); i++) await new Promise((r) => requestAnimationFrame(r)); const e = document.querySelector('#bkBook .bdP'), st = e && e.querySelector('.bdSt'), big = document.querySelector('#bkBook .big .bdSt');
    return e ? { txt: e.textContent.replace(/\s+/g, ' ').trim(), n: st ? st.querySelectorAll('i').length : 0, kinds: st ? [...st.querySelectorAll('i')].map((i) => i.dataset.k).join() : '', stars: st && st.dataset.stars, partial: st && st.dataset.partial, uid: e.dataset.bond, big: !!(big && big.querySelectorAll('i').length === 3), src3: !!(st && [...st.querySelectorAll('img')].every((i) => /@3x\.png/.test(i.getAttribute('src')))) } : null; }, 'reed_crab');
  ok(U1 && U1.n === 3 && U1.kinds === 'filled,filled,partial' && U1.stars === '2' && U1.partial === '1' && U1.big && U1.src3 && /5000 \/ 18000 Bond XP/.test(U1.txt) && /Fed today \d+ \/ 10000/.test(U1.txt), 'the species page shows 2 filled stars + a partial (3x Art assets), and 5,000 / 18,000 Bond XP toward star 3 ' + JSON.stringify(U1));
  await shot('species_page');
  const U2 = await p.evaluate(async () => { const fresh = Beasts.dev.grant('galehare').uid; BeastBook.picker(0); for (let i = 0; i < 60 && !document.querySelector('#bkSheet .pr'); i++) await new Promise((r) => requestAnimationFrame(r)); const rows = [...document.querySelectorAll('#bkSheet .pr')];
    return { n: rows.length, rows: rows.map((r) => { const st = r.querySelector('.bdSt'); return st ? { stars: +st.dataset.stars, n: st.querySelectorAll('i').length, hidden: getComputedStyle(st).display === 'none' } : null; }) }; });
  ok(U2.n >= 5 && U2.rows.every((r) => r) && U2.rows.some((r) => r.stars === 0 && r.n === 0) && U2.rows.some((r) => r.stars >= 1 && r.n >= 1), 'the picker shows only earned stars (Bond 0 is hidden) ' + JSON.stringify(U2));
  await shot('picker'); await p.evaluate(() => BeastBook.close());
  const U3 = await p.evaluate(async () => { BeastBook.detail('stonehide_hog'); for (let i = 0; i < 60 && !document.querySelector('#bkBook .bdP'); i++) await new Promise((r) => requestAnimationFrame(r)); const pet = document.querySelector('#bkBook .bdP .bdSt'), t = document.querySelector('#bkBook .bdP b').textContent;
    const kinds = pet ? [...pet.querySelectorAll('i')].map((i) => i.dataset.k).join() : '';
    BeastBook.detail('reed_crab'); return { pet: pet && pet.classList.contains('pet'), n: pet && pet.querySelectorAll('i').length, kinds, t }; });
  ok(U3.pet && U3.n === 5 && U3.kinds === 'pet,pet,pet,pet,badge' && U3.t === 'Tethered Pet', 'a Tethered Pet uses four teal star_pet icons and badge_pet for the fifth ' + JSON.stringify(U3));
  await p.evaluate(() => { BeastBook.close(); Beasts.unequipActive(1); Beasts.equipActive(U.popbug, 1); }); // (popbug leaves its idle slot for the party)
  await p.click('nav#tabs [data-tab=me]'); await p.waitForSelector('#meEq .mePet.full');
  const U4 = await p.evaluate(() => { const s = [...document.querySelectorAll('#meEq .mePet.full[data-mepet]')]; return { n: s.length, kinds: s.map((e) => [...e.querySelectorAll('.bdSt i')].map((i) => i.dataset.k).join()).join('|') }; });
  ok(U4.n === 2 && U4.kinds.split('|').every((k) => k.length), 'the Character screen\'s filled beast slots carry their earned-star rows ' + JSON.stringify(U4));
  await shot('character_slots');
  const Hk = await p.evaluate(() => { const zero = BeastBond.starsHtml(0), mid = BeastBond.starsHtml(4000), pet = BeastBond.starsHtml(100000);
    const src = (h) => [...h.matchAll(/src="([^"]+)"/g)].map((x) => x[1]);
    return { zero: /data-stars="0"/.test(zero) && !zero.includes('<img'), mid: [...mid.matchAll(/data-k="([^"]+)"/g)].map((x) => x[1]).join(), pet: [...pet.matchAll(/data-k="([^"]+)"/g)].map((x) => x[1]).join(), midSrc: src(mid)[0], petSrc: src(pet).slice(-1)[0] }; });
  ok(Hk.zero && Hk.mid === 'partial' && Hk.pet === 'pet,pet,pet,pet,badge' && /star_partial@3x\.png$/.test(Hk.midSrc) && /badge_pet@3x\.png$/.test(Hk.petSrc), 'Bond 0 shows nothing; a first-star start is one partial; a pet is four star_pet + badge_pet, from the 3x Art files ' + JSON.stringify(Hk));
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  } finally { console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0); }
})();
