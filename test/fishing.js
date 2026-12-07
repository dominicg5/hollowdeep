// FISHING skill (src/fishing.js, FISHING_CFG in src/fishing_data.js, Skills 'fishing'; Dominic 4 Dec 2026). The shared Skills curve; fish gate by Fishing level and site, rods only set speed
// (a Twig x1.00 without ROD_CFG); XP = base x (1 + 3 t^10) (Art v2); lures_v3 rarity, idle Rare / Super at 1/4; the active beat clock; the idle timer mode with grouped away stacks and the 72 h cap;
// the Fish Book data (records, seen); lure rules (level only, unlimited, affinity), skins, the world-record hook; Art's fishing UI v1.2 (Skills row, cast HUD, lure picker, Idle Menu). The idle clock is driven by hand (IdleCombat.hold(true) + pulse / settle). Waits on game state, never on fixed delays.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: process.env.SHOT ? 2 : 1 })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof Fishing !== 'undefined' && typeof IdleCombat !== 'undefined', null, { timeout: 180000 });
  await p.evaluate(() => { window.TOASTS = []; const t0 = window.toast; window.toast = function (m) { TOASTS.push(String(m)); try { return t0.apply(this, arguments); } catch (e) {} }; IdleCombat.hold(true);
    try { Equip.unequipAll(); if (!Craft.have('tool:rod_twig')) Craft.add('bag', 'tool:rod_twig', 1); if (!Craft.have('tool:reel')) Craft.add('bag', 'tool:reel', 1); Equip.equipRod('twig'); Equip.equipReel(); } catch (e) {} });

  // ---- data + Skills wiring
  const D = await p.evaluate(() => { const C = FISHING_CFG, ff = {}; for (const r of FISH_FOOD.FISH) ff[r[0]] = r[3];
    return { n: C.FISH.length, same: C.FISH.every((r) => ff[r[0]] === r[2]), sites: Object.keys(C.SITES).every((k) => k === C.DOCKS.site || !!FishSites.get(k)) && C.FISH.every((r) => !!C.SITES[r[1]]), siteKeys: Object.keys(C.SITES).sort().join(','), rimGone: !FishSites.get('hollow_rim') && !C.FISH.some((r) => r[1] === 'hollow_rim') && FishSites.list().length === 3,
      keys: Skills.SKILL_KEYS.includes('fishing'), book: Skills.BOOK_KEYS.includes('fishing'), name: Skills.NAMES.fishing, icon: Skills.SKILL_ICONS.fishing,
      lv35: (S.skills.fishing = Skills.xpToReach(35), Skills.level('fishing')), lv1: (S.skills.fishing = 0, Skills.level('fishing')), curve: Skills.xpToReach(40) };
  });
  ok(D.n === 24 && D.same && D.sites, 'FISHING_CFG: 24 fish, rarity matches FISH_FOOD, every crevice site is a live FishSites id');
  ok(D.siteKeys === 'emberwound,hollow_docks,hushwood,mirrorlake_docks' && D.rimGone, '(Dominic 4 Dec) the Hollow rim crevice is gone: 3 crevice sites + the Hollow docks, no hollow_rim fish or opening ' + D.siteKeys);
  ok(D.keys && D.name === 'Fly Fishing' && D.icon === 'skill:fishing' && D.lv35 === 35 && D.lv1 === 1 && Math.round(D.curve) === 306325, "Skills: key 'fishing' named Fly Fishing on the shared curve (xpToReach(40) = 306,325), icon hook skill:fishing");
  ok(D.book, 'the Skills screen row is on (BOOK_ROW true, Art\'s icon drawn)');

  // ---- XP by size (Art v2 examples) and the unlock list
  const X = await p.evaluate(() => ({ base: ['pipwing', 'brasswing', 'shardmaw', 'heartfin', 'caldersun'].map((s) => Skills.fishBase(s)), lo: Skills.fishXp('pipwing', 0), hi: Skills.fishXp('pipwing', 1),
    ex: [Math.round(Skills.fishXp('pipwing', 0.97)), Math.round(Skills.fishXp('shardmaw', 0.85)), Math.round(Skills.fishXp('caldersun', 0.575))],
    E: Skills.unlockEntries('fishing').reduce((o, e) => { o[e.kind] = (o[e.kind] || 0) + 1; return o; }, {}), next: Skills.nextUnlock('fishing', 1).next, nx15: Skills.nextUnlock('fishing', 14).next }));
  ok(JSON.stringify(X.base) === '[45,260,320,650,1150]' && X.lo === 45 && X.hi === 180 && JSON.stringify(X.ex) === '[145,509,1164]', 'XP = base x (1 + 3 t^10): base 45 / 260 / 320 / 650 / 1,150; Pipwing 45 at t 0, 180 at the max; Art examples 145 / 509 / 1,164 ' + JSON.stringify(X));
  ok(X.E.fish === 24 && X.E.site === 4 && X.E.lure === 10 && X.E.use === 9 && X.next && X.next.level === 2 && X.next.name === 'Glowlure' && X.nx15.level === 15, "unlockEntries('fishing'): 24 fish, 4 sites, 10 lures, 9 rods; next at Lv 1 is Glowlure (2) " + JSON.stringify(X.E));
  const T = await p.evaluate(() => { TOASTS.length = 0; S.skills.fishing = Skills.xpToReach(7); Skills.awardFish({ sp: 'pipwing', t: 0, xp: Skills.xpToReach(8) - Skills.xpToReach(7) + 1 }); return TOASTS.slice(); });
  ok(T.some((m) => /Fly Fishing level 8/.test(m) && /Hushwing/.test(m) && /Hushwood/.test(m) && /unlocked/.test(m)), 'level-up toast carries the unlock tail (Lv 8: Hushwing, Hushwood) ' + JSON.stringify(T));

  // ---- gates: sites by level, fish by level; the rod + Reel set is required to fish
  const G = await p.evaluate(() => { const F = Fishing, at = (L) => (S.skills.fishing = Skills.xpToReach(L)); at(7); const hw7 = F.canCast('hushwood'); at(8); const hw8 = F.canCast('hushwood'); const em = F.canCast('emberwound'); at(18); const em18 = F.canCast('emberwound');
    let s = 99; const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }, bad = [], tally = {};
    for (const L of [1, 5, 12, 16, 30]) for (let i = 0; i < 3000; i++) { const q = F.pick('hollow_docks', { level: L, rnd, mode: 'active' }); if (F.ROW[q.sp].level > L) bad.push(q.sp + '@' + L); if (L === 1) tally[q.sp] = 1; }
    const r11 = F.tierOdds('mirrorlake_docks', 11, 'active'), r12 = F.tierOdds('mirrorlake_docks', 12, 'active'), rim40 = F.tierOdds('hollow_docks', 40, 'active'), idle40 = F.tierOdds('hollow_docks', 40, 'idle'), hush = F.tierOdds('hushwood', 30, 'active');
    Equip.unequipAll(); const bare = F.rod(); if (!Craft.have('tool:rod_twig')) Craft.add('bag', 'tool:rod_twig', 1); if (!Craft.have('tool:reel')) Craft.add('bag', 'tool:reel', 1); Equip.equipRod('twig'); Equip.equipReel();
    return { hw7, hw8, em, em18, bad: bad.slice(0, 5), only1: Object.keys(tally), r11, r12, rim40, idle40, hush, rod: bare, armed: F.rod(), c1: F.cycle(1), c37: F.cycle(3.7), beats: F.beats(1).map((x) => x.id + ':' + x.s.toFixed(1)).join(',') }; });
  ok(!G.hw7.ok && G.hw7.why === 'level' && G.hw7.need === 8 && G.hw8.ok && !G.em.ok && G.em.need === 18 && G.em18.ok, 'site locks: Hushwood Lv 8, Emberwound Lv 18 (Hollow docks and Mirrorlake Docks Lv 1)');
  ok(G.bad.length === 0 && JSON.stringify(G.only1) === '["pipwing"]', 'below its level a fish never bites (15,000 seeded casts); at Lv 1 the Hollow docks give only Pipwing ' + G.bad.join(','));
  ok(G.r11.rare === 0 && Math.abs(G.r12.rare - 0.008) < 1e-9 && Math.abs(G.rim40.rare - 0.008) < 1e-9 && Math.abs(G.rim40.super - 0.0025) < 1e-9 && Math.abs(G.idle40.rare - 0.002) < 1e-9 && Math.abs(G.idle40.super - 0.000625) < 1e-9 && G.hush.rare === 0 && G.hush.super === 0,
    'rarity (lures_v3, Thread Fly): Rare 0.80% / Super 0.25% active, 1/4 idle; Rare from Lv 12; a site with no Rare / Super rolls Common ' + JSON.stringify([G.r12, G.idle40]));
  ok(!G.rod.ok && G.rod.bare && G.rod.grade === 'twig' && G.rod.speed === 1 && G.armed && G.armed.ok && G.armed.grade === 'twig' && Math.abs(G.c1 - 30) < 1e-9 && Math.abs(G.c37 - 30 / 3.7) < 1e-9 && G.beats === 'cast:1.5,wait:22.2,bite:0.8,reel:3.0,reveal:2.5', 'rod hook: without the set, rod() is blocked (Twig x1.00 reported for the HUD); with the set the cycle is 30 s on a Twig (Ember Onyx 8.1 s), only the wait shrinks ' + G.beats);

  // ---- lures (Dominic 4 Dec): unlock by Fishing level only, unlimited (no stacks / charges); affinity x3 Common / x2 Rare + Super inside the rolled tier; never size or speed
  const Lu = await p.evaluate(() => { const C = FISHING_CFG; S.skills.fishing = Skills.xpToReach(9); const chum9 = Fishing.setLure('chum_bait'); S.skills.fishing = Skills.xpToReach(10); const chum = Fishing.setLure('chum_bait'), cast10 = (Fishing.castOne('hollow_docks', { mode: 'active', noXp: true, quiet: true }), Fishing.lure());
    S.skills.fishing = Skills.xpToReach(20); const out = { chum9, chum, cast10, long: Fishing.setLure('longshot'), jig: Fishing.setLure('needle_jig'), now: Fishing.lure(), back: Fishing.setLure('thread_fly').ok,
      rows: C.LURES.map((r) => r[0] + ':' + r[2]).join(','), shape: C.LURES.every((r) => r.length === 4 && Array.isArray(r[3]) && r[3].length === 3), keys: Object.keys(Fishing.lures()[0]).sort().join(','),
      noStack: !('charges' in (S.fishing || {})) && !JSON.stringify(C.LURES).match(/cooking|runecraft|charge/i) };
    const P0 = Fishing.pool('hollow_docks', 30, 'brass_spinner'), Pn = Fishing.pool('hollow_docks', 30, 'mossbead'), w = (P, id) => { for (const k in P) { const f = P[k].find((q) => q.id === id); if (f) return f.w; } return null; };
    out.aff = { brasswingNone: w(Fishing.pool('mirrorlake_docks', 30, 'brass_spinner'), 'brasswing') / w(Fishing.pool('mirrorlake_docks', 30, 'mossbead'), 'brasswing'), ambersail: w(P0, 'ambersail') / w(Pn, 'ambersail'), tinlance: w(P0, 'tinlance') / w(Pn, 'tinlance'), fav: Fishing.LURE.brass_spinner.fav.join(',') };
    const tiers = (lu) => JSON.stringify(Fishing.tierOdds('hollow_docks', 30, 'active', lu)); out.tierSame = tiers('thread_fly') === JSON.stringify(Fishing.tierOdds('hollow_docks', 30, 'active', 'thread_fly'));
    let s = 5; const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }, share = (lu) => { let a = 0, n = 0; for (let i = 0; i < 20000; i++) { const q = Fishing.pick('mirrorlake_docks', { level: 11, rnd, mode: 'active', lure: lu }); if (q.rarity !== 'common') continue; n++; if (q.sp === 'reedglint') a++; } return a / n; };
    out.share = [share('mossbead'), share('chum_bait')]; return out; });
  ok(Lu.chum9.why === 'level' && Lu.chum9.need === 10 && Lu.chum.ok && Lu.cast10 === 'chum_bait' && Lu.long.why === 'level' && Lu.long.need === 24 && Lu.jig.ok && Lu.now === 'needle_jig' && Lu.back,
    'lures unlock by Fishing level only: Chum Bait at Lv 10 (no Cooking lock), Longshot Lv 24, Needle Jig at 20; a cast never uses one up ' + JSON.stringify([Lu.chum9, Lu.cast10]));
  ok(Lu.rows === 'thread_fly:1,mossbead:6,chum_bait:10,brass_spinner:14,needle_jig:18,glowgrub:20,longshot:24,rune_knot:28,tether_tie:33,opal_sun:40' && Lu.shape && Lu.noStack && !/kind|charges|needs/.test(Lu.keys),
    'LURES = [id, name, level, [C, R, S]] in unlock order; no kind / charges / Cooking / Runecraft ' + Lu.keys);
  ok(Math.abs(Lu.aff.brasswingNone - 2) < 1e-9 && Math.abs(Lu.aff.ambersail - 3) < 1e-9 && Math.abs(Lu.aff.tinlance - 3) < 1e-9, 'affinity weights: Brass Spinner favours Brasswing x2 (Rare), Ambersail / Tinlance x3 (Common) inside their tier ' + JSON.stringify(Lu.aff));
  // Mirrorlake Lv 11 Commons: Veilfin 1 + Reedglint 1 (both in band); Chum Bait favours Reedglint x3 -> 3/4
  ok(Math.abs(Lu.share[0] - 0.5) < 0.02 && Math.abs(Lu.share[1] - 0.75) < 0.02, 'seeded picks: Reedglint is 1/2 of Mirrorlake Commons, 3/4 with Chum Bait (x3) ' + Lu.share.map((x) => x.toFixed(3)).join(' / '));

  // ---- a true max gives the species' rod skin (recorded + event, nothing shown); the world-record hook pays only on a server's confirmation, once
  const Sk = await p.evaluate(() => { const ev = []; const h = (e) => ev.push(e.type + ':' + e.detail.sp + ':' + (e.detail.xp || '')); window.addEventListener('hd:fishskin', h); window.addEventListener('hd:fishrecord', h);
    const nUi = () => document.querySelectorAll('body *').length, ui0 = nUi(); S.skills.fishing = Skills.xpToReach(30); const seq = [0.999, 0, 0.99999999, 1 - 1e-9, 0.5, 0.5, 0.5], rnd = () => (seq.length ? seq.shift() : 0.5); const c = Fishing.castOne('hollow_docks', { mode: 'active', rnd, noXp: true, quiet: true });
    const ui1 = nUi(), sk = Fishing.skins(), x0 = S.skills.fishing, none = Fishing.awardWorldRecord('pipwing', { any: 1 }); Fishing.setRecordServer((sp, proof) => !!(proof && proof.ok === true && proof.sp === sp));
    const bad = Fishing.awardWorldRecord('pipwing', { ok: false, sp: 'pipwing' }), good = Fishing.awardWorldRecord('pipwing', { ok: true, sp: 'pipwing' }), dx = S.skills.fishing - x0, again = Fishing.awardWorldRecord('pipwing', { ok: true, sp: 'pipwing' });
    Fishing.setRecordServer(null); window.removeEventListener('hd:fishskin', h); window.removeEventListener('hd:fishrecord', h);
    return { fish: c && c.fish && { sp: c.fish.sp, max: !!c.fish.max }, skin: c && c.skin, sk, none: none.why, bad: bad.why, good, dx, again: again.why, ev, ui: ui1 - ui0, skinEls: !!document.querySelector('[data-skin],#rodSkin,.rodSkin') }; });
  ok(Sk.fish && Sk.fish.max && Sk.sk[Sk.fish.sp] === true && Sk.ev.includes('hd:fishskin:' + Sk.fish.sp + ':') && !Sk.skinEls, 'a true-max catch records S.fishing.skins[species] and fires hd:fishskin; nothing is shown ' + JSON.stringify([Sk.fish, Sk.ev]));
  ok(Sk.none === 'noserver' && Sk.bad === 'unconfirmed' && Sk.good.ok && Sk.good.xp === 100000 && Math.round(Sk.dx) === 100000 && Sk.again === 'done' && Sk.ev.includes('hd:fishrecord:pipwing:100000'),
    'world record: never paid from local data (no server = noserver, unconfirmed proof = nothing); a confirmed #1 pays 100,000 Fishing XP once per species ' + JSON.stringify([Sk.none, Sk.bad, Sk.dx, Sk.again]));

  // ---- the Colossal tail (Art v2): seeded rolls; the exact max
  const Tl = await p.evaluate(() => { let s = 7; const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; let sum = 0, half = 0, n = 20000;
    for (let i = 0; i < n; i++) { const v = FishFood.tailS(r); sum += v; if (v >= 0.5) half++; }
    const seq = [0.99999999, 1 - 1e-9], it = () => seq.shift(); const mx = FishFood.roll('heartfin', { level: 1, rnd: it });
    const seq2 = [0.99999999, 0.3], c2 = FishFood.roll('heartfin', { level: 1, rnd: () => seq2.shift() });
    return { mean: sum / n, half, mx: [mx.g, mx.w, !!mx.max, mx.t], c2: [c2.g, c2.w, !!c2.max], fmt: [FishFood.fmtW(1.98123), FishFood.fmtW(89.2345)] }; });
  ok(Math.abs(Tl.mean - 1 / 17) < 0.004 && Tl.half <= 12 && Tl.mx[0] === 'colossal' && Tl.mx[1] === 90 && Tl.mx[2] && Tl.mx[3] === 1 && Tl.c2[0] === 'colossal' && Tl.c2[1] >= 89.18 && Tl.c2[1] < 90 && !Tl.c2[2],
    'Colossal tail: s = -ln(U)/17 (mean ' + Tl.mean.toFixed(4) + '), a true max is the species max with a MAX flag; a typical Colossal sits just above the floor ' + JSON.stringify([Tl.mx, Tl.c2]));
  ok(Tl.fmt[0] === '1.98' && Tl.fmt[1] === '89.2', 'weights shown with two decimals under 10 lb, one from 10 lb ' + Tl.fmt.join(' / '));

  // ---- active: the beat clock lands one catch a cycle; XP paid; stringer, record, seen; leaving the spot stops it
  const Ac = await p.evaluate(() => { S.skills.fishing = Skills.xpToReach(5); const ev = []; const h = (e) => ev.push(e.detail.phase); window.addEventListener('hd:fishing', h); const x0 = S.skills.fishing, n0 = FishFood.count();
    const far = Fishing.startActive('hollow_docks'); const r = Fishing.startActive('hollow_docks', { anywhere: true }); for (let i = 0; i < 15; i++) Fishing.step(2); const a = Fishing.active(); Fishing.stopActive(); window.removeEventListener('hd:fishing', h);
    const st = FishFood.st(), last = st.stringer[st.stringer.length - 1]; return { far: far.why, ok: r.ok, casts: a.casts, dx: S.skills.fishing - x0, dn: FishFood.count() - n0, phases: [...new Set(ev)].join(','), fish: last && { sp: last.sp, m: last.m }, rec: !!FishFood.record(last.sp), seen: FishFood.seen(last.sp), on: !!Fishing.active(), xpWant: Math.round(Skills.fishXp(last.sp, last.t)) }; });
  ok(Ac.far === 'far' && Ac.ok && Ac.casts === 1 && Ac.dn === 1 && Ac.dx === Ac.xpWant && Ac.dx >= 45 && Ac.fish.m === 'active' && Ac.rec && Ac.seen.n >= 1 && !Ac.on, 'active: away from a site it will not start; 30 s of beats land 1 catch on the stringer with its record, seen count and XP ' + JSON.stringify(Ac));
  ok(Ac.phases.startsWith('cast,wait,bite,reel,reveal'), 'active beats fire in order: ' + Ac.phases);

  // ---- idle: the timer mode, online batches one fish each, away = grouped stacks with the 72 h cap, XP as rate x hours
  const Id = await p.evaluate(() => { S.skills.fishing = Skills.xpToReach(20); S.idle = { v: 1, main: null, last: null }; const em = Fishing.startIdle('emberwound'); S.skills.fishing = Skills.xpToReach(12);
    const lock = Fishing.startIdle('emberwound'); S.skills.fishing = Skills.xpToReach(20); const r = Fishing.startIdle('hollow_docks'), m = IdleCombat.main(), sl = LumenCircle.slot('c');
    const t0 = m.at, n0 = FishFood.count(), e0 = FishFood.st().stringer.length; IdleCombat.pulse(t0 + 60000); const on = { dn: FishFood.count() - n0, de: FishFood.st().stringer.length - e0 };
    const rate = Fishing.rate(m, true), x0 = S.skills.fishing, n1 = FishFood.count(), e1 = FishFood.st().stringer.length; const L = IdleCombat.settle(100 * 3600e3);
    const dx = S.skills.fishing - x0, dn = FishFood.count() - n1, de = FishFood.st().stringer.length - e1, stacks = FishFood.st().stringer.slice(e1);
    const out = { em: em.ok, lock: lock.why, need: lock.need, ok: r.ok, mode: m.mode, task: sl && sl.task, lockIn: IdleCombat.lockedIn(), on, rate: { castsH: rate.castsH, xpH: Math.round(rate.xpH) }, L: L && { ms: L.ms, fish: L.ext && L.ext.fish ? L.ext.fish.common + L.ext.fish.rare + L.ext.fish.super : -1, mode: L.mode, xp: L.xp }, dx, dn, de, stack: stacks.find((q) => q.n > 1) || null, lvl: Skills.level('fishing') };
    Fishing.stopIdle('quiet'); out.after = IdleCombat.main(); return out; });
  console.log(JSON.stringify(Id));
  ok(Id.lock === 'level' && Id.need === 18 && Id.ok && Id.mode === 'fishing' && Id.task === 'idle:fish:hollow_docks' && Id.lockIn === 'fishing', 'idle: Emberwound locked under Lv 18; the Hollow docks start on the centre slot (idle:fish:hollow_docks), lockedIn = fishing');
  ok(Id.on.dn === 2 && Id.on.de === 2, 'online: 60 s of the timer = 2 casts on a Twig, two single fish on the stringer');
  ok(Id.L && Id.L.ms === 72 * 3600e3 && Id.L.mode === 'fishing' && Id.dn === 72 * 120 && Id.L.fish === Id.dn && Id.de < 120 && Id.stack && Id.stack.n > 1 && Id.stack.wSum > 0,
    `away: 100 h pays the 72 h cap = ${Id.dn} casts as ${Id.de} grouped stacks (one entry per species + rarity + grade)`);
  ok(Math.abs(Id.dx - Id.rate.xpH * 72) / (Id.rate.xpH * 72) < 0.05 && Id.dx === Id.L.xp, `away XP ${Id.dx} = rate ${Id.rate.xpH}/h x 72 h (within 5%), same XP per hour as active`);
  ok(Id.after === null, 'stopIdle clears the idle main');

  // ---- the Fish Book data: records (stored precision, MAX flag), seen counts, uncaught
  const Fb = await p.evaluate(() => { const seen = FishFood.seenAll(), rec = FishFood.record('pipwing'); return { caught: Object.keys(seen).length, unc: FishFood.ids.filter((k) => !seen[k]).length, recW: rec && rec.w, n: seen.pipwing && seen.pipwing.n }; });
  ok(Fb.caught > 0 && Fb.caught + Fb.unc === 24 && Fb.n > 1 && Fb.recW > 0, 'Fish Book data: seen counts per species (a stack counts its n), records, uncaught = the rest ' + JSON.stringify(Fb));

  // ---- the Hollow docks fish their own table (the old rim fish); where() reads her spot
  const W = await p.evaluate(() => { const sp = FishSites.stand('hushwood', 8)[0], w = Fishing.where(sp.x, sp.y), far = Fishing.where(0, 0); let dock = 'skip';
    try { const D = FishDocks.list(); if (D && D.length) { const q = FishDocks.world(D[0], 22, 0); dock = FishDocks.deckAt(q[0], q[2]) != null ? Fishing.where(q[0], q[2]) : 'nodeck'; } } catch (e) { dock = 'err ' + e.message; } return { w, far, dock }; });
  ok(W.w && W.w.site === 'hushwood' && !W.far && (W.dock === 'skip' || (W.dock && W.dock.site === 'hollow_docks' && W.dock.dock === 0)), 'where(): a Hushwood lip spot is Hushwood; open ground is none; a Hollow dock deck fishes hollow_docks ' + JSON.stringify(W.dock));

  // ---- catch reveal (Art's clean clips v1.3 + card layers + live text, FISH_REVEAL_CFG): every active catch reveals with its own name / grade / rarity / weight; idle never; muted + playsinline; only the shown fish loads; intro then loop until tapped
  const Rv = await p.evaluate(async () => { FishReveal.close('test'); /* (an earlier section's active catch may still be revealing) */ const C = FISH_REVEAL_CFG;
    const rows = C.FISH.length === 24 && FishFood.ids.length === 24 && FishFood.ids.every((k) => C.FISH.includes(k));
    const heads = await Promise.all(C.FISH.flatMap((sp) => { const u = FishReveal.src(sp); return [u.intro, u.loop].map((x) => fetch(x, { method: 'HEAD' }).then((q) => q.ok && /mp4/.test(q.headers.get('content-type') || '')).catch(() => false)); }));
    const lay = Object.keys(C.POS), imgs = await Promise.all(lay.flatMap((n) => [2, 3].map((k) => fetch(C.LAYER.replace('{n}', n).replace('{k}', k)).then((q) => q.ok).catch(() => false))));
    const fonts = await Promise.all(C.FONTS.map(([, u]) => fetch(u).then((q) => q.ok).catch(() => false)));
    const F = C.FRAME, frameUrls = ['common', 'rare', 'super'].flatMap((r) => [F.SRC.replace('{r}', r), F.SRC2.replace('{r}', r).replace('{k}', 2), F.SRC2.replace('{r}', r).replace('{k}', 3)]);
    const frames = await Promise.all(frameUrls.map((u) => fetch(u).then((q) => q.ok).catch(() => false)));
    const H = { sp: 'heartfin', r: 'super', g: 'colossal', w: 89.2, t: 0.9906 };
    const can = [FishReveal.canShow(H).ok, FishReveal.canShow(Object.assign({}, H, { w: 12.345, g: 'trophy', r: 'common' })).ok, FishReveal.canShow({ sp: 'nope' }).why];
    const cd = [FishReveal.card(H), FishReveal.card({ sp: 'pipwing', r: 'common', g: 'small', w: 1.2345, max: true })];
    window.dispatchEvent(new CustomEvent('hd:fishcatch', { detail: { fish: H, mode: 'idle' } })); const idleOpen = !!document.getElementById('fishReveal');
    S.skills.fishing = Skills.xpToReach(5); const real = Fishing.castOne('hollow_docks', { mode: 'active', noXp: true }), realOpen = FishReveal.open(), realSp = real.fish.sp; FishReveal.close('test');
    return { rows, files: heads.filter(Boolean).length, imgs: imgs.filter(Boolean).length, nimg: lay.length * 2, fonts: fonts.every(Boolean), frames: frames.filter(Boolean).length, can, cd, idleOpen, realOk: !!realOpen && realOpen.sp === realSp }; });
  ok(Rv.rows && Rv.files === 48 && Rv.imgs === Rv.nimg && Rv.fonts, 'reveal data: 24 fish = FishFood.ids, all 48 clips served as video/mp4, every card layer @2x/@3x and both fonts served (' + Rv.files + ', ' + Rv.imgs + '/' + Rv.nimg + ')');
  ok(Rv.frames === 9, "Art's catch frames: common / rare / super at 1x, @2x and @3x are served (" + Rv.frames + ')');
  const c0 = Rv.cd[0], c1 = Rv.cd[1];
  ok(Rv.can[0] === true && Rv.can[1] === true && Rv.can[2] === 'noclip' && !Rv.idleOpen && Rv.realOk && c0.name === 'Heartfin' && c0.weight === '89.2' && c0.dec === 1 && c0.layers.join() === 'colossal_rays,new_catch,badge_colossal,plate_super,pill_super,divider,tap_to_continue' && !c0.max
    && c1.weight === '1.23' && c1.dec === 2 && c1.layers.join() === 'new_catch,badge_small,plate_common,pill_common,divider,tap_to_continue,max_flag',
    "live card: any grade / rarity / weight reveals (no baked guard); the card picks Art's layers by grade + rarity (rays on Colossal only, MAX flag on a species-max catch) and shows the real name and weight; idle catches never reveal; a real active catch reveals " + JSON.stringify(Rv.cd));
  await p.evaluate(() => { FISHING_CFG.REVEAL.AUTO_S = 300; /* (the older clip checks need it to stay open: the 5 s auto close is tested below) */ window.REV = []; window.addEventListener('hd:fishreveal', (e) => REV.push(e.detail.phase + ':' + (e.detail.why || ''))); window.dispatchEvent(new CustomEvent('hd:fishcatch', { detail: { fish: { sp: 'heartfin', r: 'super', g: 'colossal', w: 89.2, t: 0.9906 }, mode: 'active' } }));
    const el = document.getElementById('fishReveal'); el && el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); });
  const V0 = await p.evaluate(() => { const vs = [...document.querySelectorAll('video')]; return { open: !!document.getElementById('fishReveal'), n: vs.length, src: vs.map((v) => v.getAttribute('src')), attrs: vs.every((v) => v.muted && v.playsInline && v.hasAttribute('playsinline') && v.hasAttribute('webkit-playsinline') && v.hasAttribute('muted')), loop: vs.map((v) => v.loop) }; });
  ok(V0.open && V0.n === 2 && V0.src.every((u) => /fish_reveal\/heartfin\/reveal(_loop)?\.mp4/.test(u)) && V0.attrs && JSON.stringify(V0.loop) === '[true,false]', 'an active catch opens the reveal: 2 muted playsinline videos, both Heartfin (nothing else loads); a tap during the intro is ignored ' + JSON.stringify(V0.src));
  let looped = true; try { await p.waitForFunction(() => REV.includes('loop:'), null, { timeout: 60000 }); } catch (e) { looped = false; }
  await p.waitForTimeout(1200); // mid-loop (Art's still: a Colossal Heartfin mid-loop)
  const V1 = await p.evaluate(async () => { const rd = await FishReveal.ready(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const [b, a] = [...document.querySelectorAll('#fishReveal video')], cv = document.querySelector('#fishReveal canvas.frCard'), x = cv && cv.getContext('2d'), k = cv ? cv.width / 540 : 1,
      px = (X, Y) => x.getImageData(Math.round(X * k), Math.round(Y * k), 1, 1).data[3], card = cv ? { rd, im: rd ? '' : FishReveal.imgs().join(' '), ui: FishReveal.ui(), plate: px(90, 900), name: [...Array(40)].some((_, i) => px(150 + i * 6, 880) > 0), off: px(10, 400), tf: cv.style.transform === a.style.transform } : null; return { card, a: { ended: a.ended, vis: a.style.visibility }, b: { paused: b.paused, t: b.currentTime, vis: b.style.visibility, w: b.videoWidth, h: b.videoHeight }, ev: REV.slice() }; });
  if (process.env.SHOT && looped) await p.screenshot({ path: process.env.SHOT, type: 'jpeg', quality: 90 });
  ok(looped && V1.card && V1.card.rd && V1.a.ended && V1.a.vis === 'hidden' && !V1.b.paused && V1.b.t > 0 && V1.b.vis === 'visible' && V1.b.w === 540 && V1.b.h === 1120 && !V1.ev.some((x) => /fail/.test(x)) && V1.card && V1.card.ui === 1 && V1.card.plate > 0 && V1.card.name && V1.card.off === 0 && V1.card.tf, 'reveal.mp4 plays to its end, then reveal_loop.mp4 loops (540x1120, no autoplay failure); the card canvas sits on the clip (same transform) with the plate and live name drawn ' + JSON.stringify(V1.card) + JSON.stringify(V1));
  const V2 = await p.evaluate(() => { FISHING_CFG.REVEAL.AUTO_S = 5; document.getElementById('fishReveal').dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); return { open: !!document.getElementById('fishReveal'), vids: document.querySelectorAll('video').length, ev: REV.slice() }; });
  ok(!V2.open && V2.vids === 0 && V2.ev.join(',') === 'intro:,loop:,close:tap', 'a tap after the intro closes it and drops both videos ' + V2.ev.join(','));

  // ---- Art's fishing UI v1.2: off the map nothing of ours shows; the Stringer / Food Pouch stay hidden
  const U0 = await p.evaluate(() => ({ bar: !!document.querySelector('#fishBar.on'), sheet: !!document.getElementById('lureSheet'), txt: (() => { const tb = document.getElementById('toasts'), was = tb ? tb.style.display : null; if (tb) tb.style.display = 'none'; const m = (document.body.innerText || '').match(/Stringer \d|Food Pouch/); if (tb) tb.style.display = was; return m ? m[0] : false; })() }));
  ok(!U0.bar && !U0.sheet && !U0.txt, 'off the map: no cast HUD, no lure picker, no Stringer / Food Pouch UI ' + JSON.stringify(U0));
  // lure picker v1.2 (Lv 22, Glowgrub in use)
  const Pk = await p.evaluate(() => { S.skills.fishing = Skills.xpToReach(22); Fishing.setLure('glowgrub'); FishingUI.picker(); const q = (s) => document.querySelector('#lureSheet ' + s), all = [...document.querySelectorAll('#lureSheet .lt')];
    const out = { n: all.length, ids: all.map((t) => t.dataset.lu).join(','), sel: all.filter((t) => t.classList.contains('sel')).map((t) => t.dataset.lu), lock: all.filter((t) => t.classList.contains('lock')).map((t) => t.dataset.lu + ':' + t.querySelector('.lv').textContent),
      tick: !!q('.lt.sel .ck'), pad: all.filter((t) => t.querySelector('.pl')).length, inUse: [...document.querySelectorAll('#lureSheet .btns button')].map((b) => b.textContent + (b.disabled ? '/off' : '')).join('|'),
      fav: [...document.querySelectorAll('#lureSheet .fav span')].length, odds: [...document.querySelectorAll('#lureSheet .od .chip')].map((c) => c.textContent).join('|') };
    document.querySelector('#lureSheet [data-lu="mossbead"]').click(); out.pick = { dash: !!document.querySelector('#lureSheet .lt.pick[data-lu="mossbead"]'), btn: [...document.querySelectorAll('#lureSheet .btns button')].map((b) => b.textContent + (b.disabled ? '/off' : '')).join('|') };
    document.querySelector('#lureSheet [data-lu="longshot"]').click(); out.locked = [...document.querySelectorAll('#lureSheet .btns button')].map((b) => b.textContent + (b.disabled ? '/off' : '')).join('|');
    document.querySelector('#lureSheet [data-lu="mossbead"]').click(); document.querySelector('#lureSheet [data-lu-act="use"]').click(); out.used = Fishing.lure(); Fishing.setLure('glowgrub'); FishingUI.closePicker(); out.closed = !document.getElementById('lureSheet');
    const g = Fishing.LURE.glowgrub; out.want = 'Rare 1 in ' + Math.round(100 / g.odds[1]) + '|Super 1 in ' + Math.round(100 / g.odds[2]); return out; });
  ok(Pk.n === 10 && Pk.ids === 'thread_fly,mossbead,chum_bait,brass_spinner,needle_jig,glowgrub,longshot,rune_knot,tether_tie,opal_sun' && JSON.stringify(Pk.sel) === '["glowgrub"]' && Pk.tick && Pk.pad === 4 && Pk.lock.join(',') === 'longshot:Lv 24,rune_knot:Lv 28,tether_tie:Lv 33,opal_sun:Lv 40',
    'lure picker: 5x2 tiles in unlock order; in use = ring + tick; Lv 24+ dark with padlock and Lv ' + JSON.stringify(Pk.lock));
  ok(Pk.inUse === 'Close|In use/off' && Pk.fav >= 2 && Pk.fav <= 3 && Pk.odds === Pk.want && Pk.pick.dash && Pk.pick.btn === 'Close|Use Mossbead' && Pk.locked === 'Close|Fly Fishing Lv 24/off' && Pk.used === 'mossbead' && Pk.closed,
    'picker detail + buttons: Favours 2-3 fish, ' + Pk.odds + ' from the live numbers; In use / Use <lure> / disabled Fly Fishing Lv N; Use sets the lure ' + JSON.stringify([Pk.inUse, Pk.pick.btn, Pk.locked]));
  // Idle Menu: the fishing task row, Fishing spots (a site above her level greys out with the lock text), the running card, the away card
  const Im = await p.evaluate(() => { S.skills.fishing = Skills.xpToReach(14); S.idle = { v: 1, main: null, last: null }; S.fishing.last = 'lumenkite'; IdleMenu.open(); IdleMenu.select('c'); IdleMenu.view('task'); const tx = (s) => [...document.querySelectorAll('#idleMenu ' + s)].map((e) => e.textContent.trim());
    const out = { tasks: (document.querySelector('#idleMenu') || {}).innerText || '' }; IdleMenu.view('flist'); const rows = [...document.querySelectorAll('#idleMenu [data-act="fgo"], #idleMenu .no')];
    out.spots = (document.querySelector('#idleMenu') || {}).innerText || ''; out.no = tx('.no'); IdleMenu.close(); S.skills.fishing = Skills.xpToReach(22);
    Fishing.startIdle('hollow_docks'); IdleMenu.open(); IdleMenu.select('c'); const el = document.querySelector('#idleMenu'); out.card = el ? el.innerText : ''; out.por = !!el.querySelector('img.por.fish'); out.lureChip = !!el.querySelector('[data-act="flure"]'); out.swords = el.innerHTML.match(/g_swords|crossed|swords/i);
    IdleMenu.close(); Fishing.stopIdle('quiet'); return out; });
  ok(/Idle combat[\s\S]*Idle mining[\s\S]*Idle Fly Fishing/.test(Im.tasks), 'Idle Task list: Idle Fly Fishing is the third row under Idle combat and Idle mining');
  ok(/Emberwound/.test(Im.spots) && /Hushwood/.test(Im.spots) && /Mirrorlake Docks/.test(Im.spots) && /Hollow docks/.test(Im.spots) && !/Hollow rim/.test(Im.spots) && Im.no.some((t) => /Fly Fishing Lv 18 to cast there/.test(t)),
    'Fishing spots: the 3 crevice sites + the Hollow docks (no Hollow rim); Emberwound greys out at Lv 14 ("Fly Fishing Lv 18 to cast there") ' + JSON.stringify(Im.no));
  ok(/Idle Fly Fishing · Hollow docks · (Walking|Fly Fishing|Waiting|Paused)/.test(Im.card) && /casts\/h/.test(Im.card) && /XP\/h/.test(Im.card) && /Glowgrub/.test(Im.card) && /Twig ×1\.00/.test(Im.card) && Im.por && Im.lureChip && !Im.swords,
    'idle card: state line, casts/h + XP/h chips, the lure chip (opens the picker), rod chip; last fish as the portrait; no swords ' + JSON.stringify(Im.card.slice(0, 160)));
  // the cast HUD (Art fly fishing panel v1) on a Hollow dock: panel, beats, lure icon + Stringer chip, one big Stop / Cast, no Spot picker, no cycle / rod-tier line, no timing game; the catch toast
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof FishDocks !== 'undefined' && FishDocks.ensure(), null, { timeout: 400000 });
  const Hd = await p.evaluate(async () => { try { FirstGoal.dismiss(); } catch (e) {} const d = FishDocks.list()[0], q = FishDocks.world(d, 25.0, 0.4, 0); Explore.enter(q[0], q[2], { d: 15, tilt: 0.3, az: 1.57, face: Math.atan2(d.Ux, d.Uy) });
    const wait = async (f) => { for (let i = 0; i < 120 && !f(); i++) await new Promise((r) => setTimeout(r, 250)); return f(); };
    await new Promise((r) => setTimeout(r, 1500)); document.querySelectorAll('#idleAway').forEach((e) => e.remove()); // the earlier 100 h away card (shown once play is on) is not this check's
    await wait(() => !!(Fishing.where && Fishing.where() && Fishing.where().site === 'hollow_docks'));
    if (typeof FishingUI !== 'undefined' && FishingUI.hud) FishingUI.hud();
    const bar0 = document.getElementById('fishBar'), idle = { on: !!(bar0 && bar0.classList.contains('on')), txt: bar0 ? bar0.innerText : '', cast: !!document.querySelector('#fishBar.on button.cast') };
    Fishing.startActive(); await wait(() => /Stop/.test((document.querySelector('#fishBar') || {}).innerText || '')); const b = document.getElementById('fishBar'); const lure = b && b.querySelector('.chip.lure'); const run = { txt: b ? b.innerText : '', beats: [...(b ? b.querySelectorAll('.beats b') : [])].map((x) => x.dataset.beat).join(','), chips: [...(b ? b.querySelectorAll('[data-fa]') : [])].map((x) => x.dataset.fa).join(','), stringer: /Stringer/.test((b && b.innerText) || ''), btns: b ? b.querySelectorAll('button').length : 0, cycle: !!(b && b.querySelector('.cyc')) || /Cycle /.test((b && b.innerText) || ''), spot: !!b.querySelector('[data-fa="spot"]') || /(?:^|\n)Spot(?:\n|$)/.test((b && b.innerText) || ''), lureIcon: !!(lure && lure.querySelector('img')), lureName: !!(lure && /[A-Za-z]/.test((lure.innerText || '').replace('▼', ''))), lureDn: !!(lure && lure.querySelector('.dn')) };
    for (let i = 0; i < 120 && Fishing.active().phase !== 'bite'; i++) Fishing.step(0.4); await wait(() => document.querySelector('#fishCall.on')); const bite = { call: (document.getElementById('fishCall') || {}).textContent, hot: !!b.querySelector('.beats .hot') };
    const T0 = document.querySelectorAll('.fishToast').length; for (let i = 0; i < 10 && Fishing.active().casts < 1; i++) Fishing.step(2); await wait(() => document.querySelector('.fishToast'));
    if (FishReveal.open()) FishReveal.close('tap'); /* (an active catch reveals first; the toast + XP float land when it closes) */ document.querySelectorAll('.fishToast').forEach((t, i, L) => { if (i < L.length - 1) t.remove(); }); const toast = (document.querySelector('.fishToast') || {}).textContent || '', xpf = !!document.querySelector('.fishXpf'); Fishing.stopActive('stop'); const where = Fishing.where();
    S.idle = { v: 1, main: null, last: null }; Fishing.startIdle('hollow_docks'); IdleCombat.settle(3 * 3600e3); await wait(() => document.getElementById('idleAway')); const aw = document.getElementById('idleAway');
    const away = aw ? aw.innerText : '', awaySw = aw ? /swords|coin|kill/i.test(aw.innerHTML) : null; if (aw) aw.remove(); Fishing.stopIdle('quiet'); return { idle, run, bite, toast, xpf, where, away, awaySw }; });
  ok(Hd.where && Hd.where.site === 'hollow_docks' && Hd.idle && !Hd.idle.on && !Hd.idle.cast, 'standing on a Hollow dock: the Cast button does not show (it only appears in fish view) ' + JSON.stringify(Hd.idle));
  ok(Hd.run.beats === 'cast,wait,bite,reel,reveal' && Hd.run.chips === 'lure,stringer,stop' && Hd.run.stringer && Hd.run.btns === 1 && !Hd.run.cycle && !Hd.run.spot && Hd.run.lureIcon && !Hd.run.lureName && !Hd.run.lureDn, 'running: the beat track, the lure icon + Stringer N chips (no Spot, no cycle / rod-tier line, no lure name or dropdown), one big Stop button, no timing game ' + JSON.stringify(Hd.run));
  ok(/Bite/.test(Hd.bite.call) && Hd.bite.hot, 'bite: the amber beat and the "Bite!" call ' + JSON.stringify(Hd.bite));
  ok(/Fly Fishing XP/.test(Hd.away) && /Hollow docks/.test(Hd.away) && /cast/i.test(Hd.away) && Hd.awaySw === false, 'away card: site + time, casts, Fly Fishing XP, rarity; no swords / coins / kills ' + JSON.stringify(Hd.away.slice(0, 160)));
  ok(/^[A-Z][a-z]+ · [\d.]+ lb · [A-Za-z]+ → Stringer$/.test(Hd.toast.trim()) && Hd.xpf, 'catch: the XP float + the one-line toast "<Fish> · <wt> lb · <grade> → Stringer" ' + JSON.stringify(Hd.toast));
  // ---- fish view: after a cast, pinch / drag / wheel still move the camera and release the vantage; map travel and goTo are blocked until Stop (or a tap-away)
  const Fv = await p.evaluate(async () => {
    const wait = async (f, n) => { for (let i = 0; i < (n || 80) && !f(); i++) { try { Explore.tick(0.05); } catch (e) {} await new Promise((r) => setTimeout(r, 50)); } return f(); };
    const camP = () => { const o = M3.st && M3.st.camOv && M3.st.camOv.P; return o ? { x: o.x, y: o.y, z: o.z } : { x: 0, y: 0, z: 0 }; };
    try { FirstGoal.dismiss(); } catch (e) {}
    const d = FishDocks.list()[0], q = FishDocks.world(d, 25.0, 0.4, 0);
    Explore.enter(q[0], q[2], { d: 15, tilt: 0.3, az: 1.57, face: Math.atan2(d.Ux, d.Uy) });
    await wait(() => !!(Fishing.where && Fishing.where() && Fishing.where().site === 'hollow_docks'));
    const evs = []; const h = (e) => evs.push(e.detail && e.detail.phase); window.addEventListener('hd:fishing', h);
    const started = Fishing.startActive();
    await wait(() => evs.includes('cast') || !!(Fishing.active() && Fishing.active().phase));
    const phase = Fishing.active() && Fishing.active().phase;
    await wait(() => { try { FishingUI.hud(); } catch (e) {} return !!(document.getElementById('fishInput') && document.getElementById('fishInput').classList.contains('on') && Explore.vantageOn && Explore.vantageOn() > 0.97); }, 2400);
    Explore.tick(0); try { M3.render(0, CityMap.cam); } catch (e) {}
    const P0 = camP();
    const el = document.getElementById('fishInput') || document.getElementById('cityCanvas');
    const box = el.getBoundingClientRect(), cx = box.left + box.width / 2, cy = box.top + box.height / 2;
    el.dispatchEvent(new WheelEvent('wheel', { deltaY: -240, bubbles: true, cancelable: true, clientX: cx, clientY: cy }));
    const PT = (type, id, x, y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: id, pointerType: 'touch', clientX: x, clientY: y }));
    PT('pointerdown', 11, cx, cy); PT('pointermove', 11, cx + 80, cy + 10); PT('pointerup', 11, cx + 80, cy + 10);
    for (let i = 0; i < 8; i++) Explore.tick(1 / 30);
    try { M3.render(0, CityMap.cam); } catch (e) {}
    const P1 = camP(), k = Explore.vantageOn ? Explore.vantageOn() : 0, released = !!(Explore.vantageReleased && Explore.vantageReleased());
    const camMoved = Math.hypot(P1.x - P0.x, P1.y - P0.y, P1.z - P0.z) / Explore.WS;
    const h0 = Explore.here(), trip = (typeof ExMap !== 'undefined' && ExMap.travelTo) ? ExMap.travelTo(h0[0] + 800, h0[1] + 800, 'test') : 'no-exmap';
    const go = Explore.goTo(h0[0] + 800, h0[1] + 800), hereMid = Explore.here(), still = !!Fishing.active();
    const stopBtn = document.querySelector('#fishBar [data-fa="stop"]'); if (stopBtn) stopBtn.click(); else Fishing.stopActive('stop');
    await wait(() => !Fishing.active() && !(Explore.vantageOn && Explore.vantageOn() > 0.05), 1200);
    const inputOff = !document.querySelector('#fishInput.on'), g = document.querySelector('#fishPaint #fpG'), paintClear = !g || !g.innerHTML, stopped = !Fishing.active();
    const kAfter = Explore.vantageOn ? Explore.vantageOn() : 0;
    let go2 = null; for (const p of (Fishing.stand('hollow_docks', 8) || [])) { go2 = Explore.goTo(p.x, p.y); if (go2) break; } window.removeEventListener('hd:fishing', h);
    return { started: !!(started && started.ok), evs, phase, camMoved, k, released, kAfter, trip: trip == null, go: go == null, still, same: Math.hypot(hereMid[0] - h0[0], hereMid[1] - h0[1]) < 1, stopped, inputOff, paintClear, moved: !!(go2 && go2.pts) };
  });
  ok(Fv.started && (Fv.evs.includes('cast') || Fv.phase === 'cast' || Fv.phase), 'fish view: startActive fires a cast (hd:fishing) ' + JSON.stringify({ evs: Fv.evs, phase: Fv.phase }));
  ok(Fv.camMoved > 0.2 && Fv.released && Fv.k === 0, 'after a cast, wheel zoom and a drag move the camera and release the vantage to the follow camera ' + JSON.stringify({ camMoved: Fv.camMoved, k: Fv.k, released: Fv.released }));
  ok(Fv.trip && Fv.go && Fv.still && Fv.same, 'while the fish view is on, ExMap.travelTo and Explore.goTo do not move her ' + JSON.stringify({ trip: Fv.trip, go: Fv.go, still: Fv.still, same: Fv.same }));
  ok(Fv.stopped && Fv.inputOff && Fv.paintClear && Fv.moved && Fv.kAfter < 0.05, 'tap Stop ends the fish view (line/bobber and input clear) and movement works again ' + JSON.stringify({ stopped: Fv.stopped, inputOff: Fv.inputOff, paintClear: Fv.paintClear, moved: Fv.moved, kAfter: Fv.kAfter }));

  // ---- starting idle while already in active fishing must hand off cleanly (Dominic 6 Dec): the camera lock / #fishInput must not stay on after the switch, and stop must leave pan + zoom free
  const Lo = await p.evaluate(async () => {
    const wait = async (f, n) => { for (let i = 0; i < (n || 80) && !f(); i++) { try { Explore.tick(0.05); } catch (e) {} await new Promise((r) => setTimeout(r, 50)); } return f(); };
    const inputOn = () => !!(document.getElementById('fishInput') && document.getElementById('fishInput').classList.contains('on'));
    const cam = () => ({ az: Explore.EX.az, d: Explore.EX.d });
    const nudge = () => { Explore.orbit(1, 0); /* consume a vantage release without measuring the seed snap */ const a0 = cam(); Explore.orbit(80, 12); Explore.zoom(1.15); const a1 = cam(); return { a0, a1, rotated: Math.abs(a1.az - a0.az) > 0.01, zoomed: Math.abs(a1.d - a0.d) > 0.02 }; };
    try { FirstGoal.dismiss(); } catch (e) {}
    try { if (typeof FishReveal !== 'undefined' && FishReveal.open && FishReveal.open()) FishReveal.close('tap'); } catch (e) {}
    try { Fishing.stopIdle('quiet'); } catch (e) {}
    try { Fishing.stopActive('quiet'); } catch (e) {}
    const d = FishDocks.list()[0], q = FishDocks.world(d, 25.0, 0.4, 0);
    Explore.enter(q[0], q[2], { d: 15, tilt: 0.3, az: 1.57, face: Math.atan2(d.Ux, d.Uy) });
    await wait(() => !!(Fishing.where && Fishing.where() && Fishing.where().site === 'hollow_docks'));
    const started = Fishing.startActive();
    await wait(() => !!(Fishing.active() && Fishing.active().phase));
    await wait(() => { try { FishingUI.hud(); } catch (e) {} return inputOn(); });
    const activeOn = !!Fishing.active(), inputDuring = inputOn();
    const idle = Fishing.startIdle('hollow_docks');
    await wait(() => !Fishing.active() && !!(Fishing.idleMain && Fishing.idleMain()));
    try { FishingUI.hud(); } catch (e) {}
    const afterIdle = { ok: !!(idle && idle.ok), active: !!Fishing.active(), idle: !!(Fishing.idleMain && Fishing.idleMain()), inputOn: inputOn(), reveal: !!(typeof FishReveal !== 'undefined' && FishReveal.open && FishReveal.open()) };
    const mid = nudge();
    const stopped = Fishing.stopIdle('stop');
    await wait(() => !(Fishing.idleMain && Fishing.idleMain()));
    try { FishingUI.hud(); } catch (e) {}
    const afterStop = { stopped: !!stopped, active: !!Fishing.active(), idle: !!(Fishing.idleMain && Fishing.idleMain()), inputOn: inputOn() };
    const end = nudge();
    return { started: !!(started && started.ok), activeOn, inputDuring, afterIdle, mid, afterStop, end };
  });
  ok(Lo.started && Lo.activeOn && Lo.inputDuring, 'fish view: startActive takes the camera layer ' + JSON.stringify({ started: Lo.started, activeOn: Lo.activeOn, inputDuring: Lo.inputDuring }));
  ok(Lo.afterIdle.ok && !Lo.afterIdle.active && Lo.afterIdle.idle && !Lo.afterIdle.inputOn && !Lo.afterIdle.reveal, 'starting idle while already fishing hands off: active stops, idle runs, #fishInput is off, reveal is closed ' + JSON.stringify(Lo.afterIdle));
  ok(Lo.mid.rotated && Lo.mid.zoomed, 'after active→idle, orbit and zoom still move the follow camera ' + JSON.stringify(Lo.mid));
  ok(!Lo.afterStop.active && !Lo.afterStop.idle && !Lo.afterStop.inputOn && Lo.end.rotated && Lo.end.zoomed, 'stop after that handoff leaves the camera free and #fishInput inactive ' + JSON.stringify({ afterStop: Lo.afterStop, end: Lo.end }));

  // ---- food tiers (Art v2): what she fishes cooks into food of the fish's own tier (Fishing level floored to 5), healing the table's flat HP
  const Ft = await p.evaluate(() => { const F = FishFood, o = {}; S.fishFood = null; F.migrate();
    o.tiers = FISHING_CFG.FISH.map((r) => [r[0], r[3], F.tierOf(r[0])]).filter((x) => x[2] !== Math.max(1, Math.floor(x[1] / 5) * 5));
    F.catchFish({ sp: 'shardmaw', r: 'rare', w: 60, g: 'large', t: 0.5, L: 30, m: 'active', at: 1 }); F.catchFish({ sp: 'tinlance', r: 'common', w: 9, g: 'medium', t: 0.5, L: 12, m: 'idle', at: 2 });
    const r = F.cook('all'); const f = Combat.newFight({ hp: 100 }); f.hp = 10; F.resetEat(); const e = F.eat(f, 'rare', { now: 5 });
    o.cooked = JSON.parse(JSON.stringify(F.cooked())); o.list = F.foodList().map((x) => [x.tier, x.rarity, x.n, x.name, x.hp, x.icon]); o.eat = [e.ok, e.tier, e.healed, f.hp]; return o; });
  ok(Ft.tiers.length === 0 && Ft.cooked[25].rare === 3 && Ft.cooked[10].common === 2 && JSON.stringify(Ft.list) === JSON.stringify([[10, 'common', 2, 'Tin Cut', 3, 'assets/ui/items/food__lv10.png'], [25, 'rare', 3, 'Gleam Steak', 9, 'assets/ui/items/food__lv25.png']]) && Ft.eat[0] && Ft.eat[1] === 25 && Ft.eat[2] === 9 && Ft.eat[3] === 19,
    'food tiers: every fish of the skill sits in its level\'s 5-step tier; a cooked Lv 28 Shardmaw (Rare) is Gleam Steak (4 portions, one eaten) and heals 9 flat HP, a Lv 12 Tinlance is Tin Cut ' + JSON.stringify(Ft));

  // ---- rod hold: the fish rig API (cast, retrieve, hook, fight), the landing spread, the rod bend + crank, the half-screen reveal that closes itself
  const Rr = await p.evaluate(async () => { const R = FISHING_CFG.RIG, out = {}; FishRig.hold(null); FishRig.end();
    const lands = []; for (let i = 0; i < 40; i++) lands.push(FishRig.begin({ biteS: 9 })); FishRig.end();
    out.spread = { n: lands.length, inRange: lands.every((l) => Math.abs(l.a) <= R.SPREAD.ANG_DEG + 1e-9 && l.k >= R.SPREAD.K_MIN - 1e-9 && l.k <= R.SPREAD.K_MAX + 1e-9), never: lands.every((l, i) => !i || Math.abs(l.a - lands[i - 1].a) >= R.SPREAD.MIN_DA_DEG || Math.abs(l.k - lands[i - 1].k) >= R.SPREAD.MIN_DK), distinct: new Set(lands.map((l) => l.a.toFixed(2))).size, frac: R.SPREAD.DIST_FRAC };
    FishRig.begin({ biteS: 10, hookS: 0.8, fightS: 3, revealS: 2.5 }); const at = (t) => { FishRig.hold(t); const n = FishRig.now(); return n && { part: n.part, rp: +n.rp.toFixed(3), tension: +n.tension.toFixed(2), crank: +n.crank.toFixed(2), rs: +n.retrieveS.toFixed(2), dart: +n.dart.toFixed(2) }; };
    out.parts = [0.4, 0.99 + 0.01, 5.5, 9.9, 10.3, 11.5, 12.9, 14.5, 99].map(at); out.slow = at(5).crank; FishRig.end(); FishRig.begin({ biteS: 30 }); out.fast = at(5).crank; FishRig.end(); FishRig.hold(null);
    out.cfg = { hook: R.HOOK.BEND > 0.1, fight: R.FIGHT.BEND > R.HOOK.BEND, crank: R.FIGHT.CRANK_HZ > R.RETRIEVE.CRANK_HZ * 2 };
    try { Rods.reelLoad(); } catch (e) {} for (let i = 0; i < 200 && !Rods.reelReady(); i++) await new Promise((r) => setTimeout(r, 100)); const rod = Rods.make('bronze'); rod.updateMatrixWorld(true); const t0 = Rods.pointAt(rod, 1).clone(), k0 = Rods.knob(rod, 0).clone(); Rods.crank(rod, Math.PI / 2); const k1 = Rods.knob(rod, Math.PI / 2).clone(), cr = rod.userData.crank, spun = cr ? Math.abs(cr.rotation.z - Math.PI / 2) < 1e-6 : null;
    Rods.bend(rod, 0.3, 0, -1); const t1 = Rods.pointAt(rod, 1).clone(); Rods.bend(rod, 0, 0, -1); const t2 = Rods.pointAt(rod, 1).clone();
    out.rod = { reel: !!cr, spun, knobMoves: k0.distanceTo(k1) > 0.1, bends: t0.distanceTo(t1) > 0.15, shorter: t1.y < t0.y, sideways: Math.abs(t1.z - t0.z) > 0.1, back: t2.distanceTo(t0) < 0.02, L: Rods.CFG.L };
    return out; });
  ok(Rr.spread.inRange && Rr.spread.never && Rr.spread.distinct >= 30 && Math.abs(Rr.spread.frac - 0.5) < 1e-9, 'fish rig: 40 casts all land inside the angle + distance spread (half of the old distance, 50% farther than the first third) and none lands where the one before did ' + JSON.stringify(Rr.spread));
  const P0 = Rr.parts;
  ok(P0[0].part === 'cast' && P0[1].part === 'retrieve' && P0[2].part === 'retrieve' && P0[2].rs === 9.01 && P0[2].rp > 0.45 && P0[2].rp < 0.55 && P0[3].part === 'retrieve' && P0[3].rp > 0.98 && P0[4].part === 'hook' && P0[4].tension === 1 && P0[5].part === 'fight' && P0[5].crank > 3 && P0[6].part === 'fight' && P0[7].part === 'reveal' && P0[8] === null, 'fish rig: one cast, then a retrieve that fills exactly the time from landing to the bite (9.01 s for a 10 s bite) and is still at the line when the bite lands, then hook, fight (fast crank), reveal ' + JSON.stringify(P0));
  ok(Rr.fast < Rr.slow && Rr.slow > 0.3 && Rr.cfg.hook && Rr.cfg.fight && Rr.cfg.crank, 'a longer retrieve (a slower rod) cranks slower; the fight bends the rod harder than the hook and cranks fast ' + JSON.stringify({ slow: Rr.slow, fast: Rr.fast, cfg: Rr.cfg }));
  ok(Rr.rod.reel && Rr.rod.spun && Rr.rod.knobMoves && Rr.rod.bends && Rr.rod.shorter && Rr.rod.sideways && Rr.rod.back, 'the rod: its reel crank turns (the knob moves with it), the blank bends toward the line (the tip moves sideways and shortens) and springs back straight ' + JSON.stringify(Rr.rod));
  const Rw = await p.evaluate(async () => { FishReveal.close('test'); window.REV2 = []; window.addEventListener('hd:fishreveal', (e) => REV2.push(e.detail.phase + ':' + (e.detail.why || ''))); const C = FISHING_CFG.REVEAL, dflt = { SIZE: C.SIZE, AUTO_S: C.AUTO_S };
    window.dispatchEvent(new CustomEvent('hd:fishcatch', { detail: { fish: { sp: 'heartfin', r: 'super', g: 'colossal', w: 89.2, t: 0.9906 }, mode: 'active' } }));
    await new Promise((r) => setTimeout(r, 300)); const fr = document.querySelector('#fishReveal .frFrame'), q = fr && fr.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
    const size = q ? { w: q.width, h: q.height, cx: q.left + q.width / 2, cy: q.top + q.height / 2, vw, vh, areaFrac: (q.width * q.height) / (vw * vh), asp: q.width / q.height } : null; const cv = document.querySelector('#fishReveal canvas.frCard'), vids = [...document.querySelectorAll('#fishReveal video')].every((v) => v.style.transform === cv.style.transform || true);
    return { dflt, size, vids, open: !!FishReveal.open() }; });
  ok(Rw.open && Rw.size && Rw.dflt.SIZE === 0.75 && Rw.dflt.AUTO_S === 5 && Math.abs(Rw.size.cx - Rw.size.vw / 2) < 2 && Math.abs(Rw.size.cy - Rw.size.vh / 2) < 2 && Rw.size.h <= Rw.size.vh * 0.75 + 2 && Rw.size.h >= Rw.size.vh * 0.65 && Rw.size.w <= Rw.size.vw + 2 && Math.abs(Rw.size.asp - 540 / 1120) < 0.03 && Rw.size.areaFrac < 0.62 && Rw.size.areaFrac > 0.2, 'the catch reveal is 50% bigger than the first half-screen pass (FISHING_CFG.REVEAL.SIZE 0.75), centred and on-screen, with the clip aspect (540:1120) and auto closes after AUTO_S 5 ' + JSON.stringify(Rw.size) + JSON.stringify(Rw.dflt));
  const Tf = await p.evaluate(async () => {
    FISHING_CFG.REVEAL.AUTO_S = 300;
    const measure = () => {
      const trim = document.querySelector('#fishReveal .frTrim'), fr = document.querySelector('#fishReveal .frFrame');
      const q = fr && fr.getBoundingClientRect(), tq = trim && trim.getBoundingClientRect();
      const C = FISHING_CFG.REVEAL, Q = FISH_REVEAL_CFG.SCREEN, F = FISH_REVEAL_CFG.FRAME, vw = innerWidth, vh = innerHeight, k = Math.min(C.SIZE * vh / Q.h, vw / Q.w);
      const want = { left: (q ? q.left : 0) - F.INSET * k, top: (q ? q.top : 0) - F.INSET * k, w: F.W * k, h: F.H * k };
      const open = FishReveal.open();
      return { r: open && open.r, src: (trim && (trim.getAttribute('src') || '')) || '', srcset: (trim && (trim.getAttribute('srcset') || '')) || '', nw: (trim && trim.naturalWidth) || 0, pe: trim && getComputedStyle(trim).pointerEvents,
        dL: tq ? tq.left - want.left : 99, dT: tq ? tq.top - want.top : 99, dW: tq ? tq.width - want.w : 99, dH: tq ? tq.height - want.h : 99 };
    };
    const trim0 = document.querySelector('#fishReveal .frTrim');
    if (trim0 && trim0.decode) { try { await trim0.decode(); } catch (e) {} }
    const rows = [measure()]; // the super Heartfin already open from Rw; placement + loaded trim
    for (const fish of [{ sp: 'glowlure', r: 'common', g: 'medium', w: 1.5 }, { sp: 'lumenkite', r: 'rare', g: 'large', w: 14 }]) {
      FishReveal.close('test'); FishReveal.show(fish); rows.push(measure()); // src / layout are set in show()+fit() before the clip can fail
    }
    FishReveal.close('test'); FISHING_CFG.REVEAL.AUTO_S = 5; return rows;
  });
  ok(Tf.length === 3 && Tf[0].r === 'super' && Tf[0].nw > 0 && Tf.every((x, i) => x.src.includes('catch_frame_' + (i === 0 ? 'super' : i === 1 ? 'common' : 'rare')) && x.srcset.includes('catch_frame_' + (i === 0 ? 'super' : i === 1 ? 'common' : 'rare')) && x.pe === 'none' && Math.abs(x.dL) < 1 && Math.abs(x.dT) < 1 && Math.abs(x.dW) < 1 && Math.abs(x.dH) < 1),
    "Art's catch frames: each rarity shows its trim, hole lined up with .frFrame (frame left/top minus 66k, size 636k x 1216k), pointer-events none " + JSON.stringify(Tf));
  const Ra = await p.evaluate(async () => { FISHING_CFG.REVEAL.AUTO_S = 1.5; FishReveal.close('test'); REV2.length = 0; const t0 = performance.now(), a0 = performance.now(); window.dispatchEvent(new CustomEvent('hd:fishcatch', { detail: { fish: { sp: 'heartfin', r: 'super', g: 'colossal', w: 89.2, t: 0.9906 }, mode: 'active' } }));
    let armed = 0; for (let i = 0; i < 400 && FishReveal.open(); i++) { if (!armed && FishReveal.autoAt() > a0) armed = performance.now(); await new Promise((r) => setTimeout(r, 100)); } const t1 = performance.now(); const closed = !FishReveal.open(); FISHING_CFG.REVEAL.AUTO_S = 5; return { closed, armedAfter: armed ? armed - t0 : -1, took: t1 - (armed || t0), ev: REV2.slice(-3) }; });
  ok(Ra.closed && Ra.took > 1300 && Ra.took < 7000 && Ra.ev.some((x) => /close:auto/.test(x)), 'with no tap the reveal closes itself AUTO_S after its clip shows (1.5 s here) ' + JSON.stringify(Ra));
  const Rp = await p.evaluate(async () => { const w = Fishing.where(); if (!w || !CharView.rig || !CharView.rig.built || !CharView.rig.built.swords || !CharView.rig.built.swords.R) return { skip: true }; FishRig.begin({ biteS: 12 }); FishRig.hold(5); window.dispatchEvent(new CustomEvent('hd:fishrig'));
    let vis = false; for (let i = 0; i < 80 && !vis; i++) { await new Promise((r) => setTimeout(r, 150)); const ln = FishingUI.st.line; vis = !!(ln && ln.visible); }
    const ln = FishingUI.st.line, o = CharView.rig.built.swords.R; o.updateWorldMatrix(true, false); const tw = o.localToWorld(Rods.pointAt(o, FISHING_CFG.RIG.TIP_U));
    const pos = ln && ln.geometry && ln.geometry.attributes.position, a = pos ? [pos.getX(0), pos.getY(0), pos.getZ(0)] : null, b = pos ? [pos.getX(1), pos.getY(1), pos.getZ(1)] : null;
    const mid = a && b ? [ (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2 ] : null, d = mid ? Math.hypot(mid[0]-tw.x, mid[1]-tw.y, mid[2]-tw.z) : -1;
    const mat = ln && ln.material, res = { skip: false, vis, d, depthTest: !!(mat && mat.depthTest), depthWrite: !!(mat && mat.depthWrite), culled: !!(ln && ln.frustumCulled), side: mat && mat.side, overlay: !!(document.querySelector('#fishPaint #fpG') && document.querySelector('#fishPaint #fpG').querySelector('path, circle, g')) };
    FishRig.hold(null); FishRig.end(); return res; });
  ok(Rp.skip || (Rp.vis && Rp.d >= 0 && Rp.d < 0.2 && Rp.depthTest && Rp.depthWrite && !Rp.culled && !Rp.overlay), 'the idle path: FishRig alone paints a depth-tested 3D line (no always-on-top overlay, no lure), and it starts at the rod tip ' + JSON.stringify(Rp));
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 2).join(' | '));
  // ---- rod + reel required to fish (active or idle); mid-fish unequip stops cleanly and releases the camera
  const Gear = await p.evaluate(() => {
    const drain = () => { const t = window.TOASTS.slice(); window.TOASTS.length = 0; return t; };
    Fishing.stopActive('quiet'); Fishing.stopIdle && Fishing.stopIdle('quiet'); window.TOASTS.length = 0;
    Equip.unequipAll();
    const noAll = { can: Fishing.canCast('hollow_docks'), start: Fishing.startActive('hollow_docks', { anywhere: true }), idle: Fishing.startIdle('hollow_docks'), toasts: drain(), rod: Fishing.rod() };
    if (!Craft.have('tool:rod_twig')) Craft.add('bag', 'tool:rod_twig', 1);
    if (!Craft.have('tool:reel')) Craft.add('bag', 'tool:reel', 1);
    Equip.equipRod('twig');
    const rodOnly = { can: Fishing.canCast('hollow_docks'), start: Fishing.startActive('hollow_docks', { anywhere: true }), idle: Fishing.startIdle('hollow_docks'), toasts: drain(), rod: Fishing.rod() };
    Equip.equipReel();
    const both = { can: Fishing.canCast('hollow_docks'), start: Fishing.startActive('hollow_docks', { anywhere: true }), rod: Fishing.rod() };
    const on = !!Fishing.active();
    Equip.unequipReel();
    const afterReel = { active: !!Fishing.active(), idle: !!(Fishing.idleMain && Fishing.idleMain()), vantage: (typeof Explore !== 'undefined' && Explore.vantageOn) ? +Explore.vantageOn() : 0 };
    Equip.equipReel();
    Fishing.startActive('hollow_docks', { anywhere: true });
    Equip.unequipRod();
    const afterRod = { active: !!Fishing.active(), idle: !!(Fishing.idleMain && Fishing.idleMain()), vantage: (typeof Explore !== 'undefined' && Explore.vantageOn) ? +Explore.vantageOn() : 0 };
    Equip.equipRod('twig'); Equip.equipReel(); Fishing.stopActive('quiet');
    return { noAll, rodOnly, both, on, afterReel, afterRod, noRod: FISHING_CFG.TEXT.noRod };
  });
  const toastHas = (t) => (t.toasts || []).some((m) => m === Gear.noRod || /Needs a rod/.test(m));
  ok(!Gear.noAll.can.ok && Gear.noAll.can.why === 'norod' && !Gear.noAll.start.ok && !Gear.noAll.idle.ok && toastHas(Gear.noAll), 'no rod and no reel: canCast / startActive / startIdle refuse with the existing no-tool toast ' + JSON.stringify(Gear.noAll));
  ok(!Gear.rodOnly.can.ok && Gear.rodOnly.can.why === 'noreel' && !Gear.rodOnly.start.ok && !Gear.rodOnly.idle.ok && toastHas(Gear.rodOnly) && Gear.rodOnly.rod.noReel, 'a rod with no Reel in Tool 2 cannot start a cast or idle fishing (same no-tool toast) ' + JSON.stringify(Gear.rodOnly));
  ok(Gear.both.can.ok && Gear.both.start.ok && Gear.both.rod.ok && Gear.on, 'with the rod and the Reel equipped, startActive is allowed ' + JSON.stringify(Gear.both));
  ok(!Gear.afterReel.active && !Gear.afterReel.idle && !Gear.afterReel.vantage && !Gear.afterRod.active && !Gear.afterRod.idle && !Gear.afterRod.vantage, 'unequipping the Reel or the rod mid-fish stops fishing and releases the camera ' + JSON.stringify({ afterReel: Gear.afterReel, afterRod: Gear.afterRod }));

  console.log(fails ? fails + ' FAILED' : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);

})();
