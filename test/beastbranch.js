// (Tether Beasts skill branch v1.1, Dominic approved) THE BRANCH: src/beasts/branch_data.js (every number) + src/beasts/branch.js (BeastTree) + the "Tether Beasts" bunch of the Skill Tree menu
// (src/skilltree.js, view 'beasts'). 20 nodes in Hunt / Fang / Camp / Bond, paid in Beast Knots only, the cost check (4,325 / 5,365), unlock rules, refunds, the live effects
// (capture pool + its caps, Stakeout run, Night Lure, Pack Hunt, Fang stats, Pack, Alpha) and the menu itself. Waits on the page's own state, never on fixed timers.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
const near = (a, b) => Math.abs(a - b) < 1e-9;
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 120000 }); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 200000 });
  await p.waitForFunction(() => { const bt = document.getElementById('hdBoot'); return !(bt && bt.classList.contains('on')); }, null, { timeout: 200000 }).catch(() => console.log('boot screen still up'));

  // A. the data table: 20 nodes, 4 limbs, costs sum to exactly 4,325 (no Bond) and 5,365 (with Bond), per limb 1,235 / 2,270 / 820 / 1,040
  const A = await p.evaluate(() => { const c = BeastTree.check(), N = BEAST_TREE.NODES; return { c, n: N.length, ids: new Set(N.map((n) => n.id)).size, limbs: BEAST_TREE.LIMBS.map((l) => l.id).join(), perLimb: BEAST_TREE.LIMBS.map((l) => N.filter((n) => n.limb === l.id).length).join(),
    table: N.map((n) => `${n.id}:${n.cost}x${n.max}`).join(' '), inactive: N.filter((n) => n.live === 'none').map((n) => n.id).join(), stats: N.filter((n) => n.live === 'stats').map((n) => n.id).join(), live: N.filter((n) => n.live === 'live').map((n) => n.id).join(), dormant: N.filter((n) => n.live === 'dormant').map((n) => n.id).join(),
    pack: BEAST_TREE.NODES.find((n) => n.id === 'pack_hunt'), caps: BEAST_TREE.CAPS, pool: BEAST_CFG.POOL_CAP, sums: [N.filter((n) => n.limb !== 'bond').reduce((a, n) => a + n.cost * n.max, 0), N.reduce((a, n) => a + n.cost * n.max, 0)] }; });
  ok(A.n === 20 && A.ids === 20 && A.limbs === 'hunt,fang,camp,bond' && A.perLimb === '5,8,3,4', '20 nodes, 4 limbs: Hunt 5, Fang 8, Camp 3, Bond 4 ' + A.perLimb);
  ok(A.sums[0] === 4325 && A.sums[1] === 5365 && A.c.ok && A.c.noBond === 4325 && A.c.all === 5365 && JSON.stringify(A.c.limbs) === '{"hunt":1235,"fang":2270,"camp":820,"bond":1040}', 'COST CHECK: Hunt 1,235 + Fang 2,270 + Camp 820 = 4,325 without Bond; + Bond 1,040 = 5,365 ' + JSON.stringify(A.c));
  ok(A.table === 'tracker:10x1 fresh_trail:15x5 stakeout:30x5 crown_scent:100x4 grand_lure:600x1 hearty:15x8 claws:20x8 hide:15x8 aim:15x8 boss_bite:50x5 pounce:100x3 pack:200x2 alpha:800x1 night_lure:40x5 pack_hunt:60x5 cover:80x4 sweet_tooth:60x3 warm_heart:100x3 busy_paws:120x3 full_belly:50x4', 'every node\'s Knots per rank and max ranks are the spec\'s ' + A.table);
  ok(A.pack.per === 1 && A.pack.max === 5 && A.caps.packHunt === 0.05 && A.caps.stat === 0.4 && A.pool.regular === 0.5 && A.pool.boss === 0.3 && A.dormant === 'sweet_tooth,warm_heart,busy_paws,full_belly', 'Pack Hunt is 5 ranks at +1% with a +5% cap; the pool caps are +50% regulars / +30% bosses, stat cap +40%; Bond is dormant ' + JSON.stringify([A.caps, A.pool]));
  ok(A.inactive === 'tracker,boss_bite,pounce,cover' && A.live === 'fresh_trail,stakeout,crown_scent,grand_lure,night_lure,pack_hunt' && A.stats === 'hearty,claws,hide,aim,pack,alpha', 'effect status: live ' + A.live + ' | stats-only ' + A.stats + ' | not active yet ' + A.inactive);

  // B. a mid-game save: Combat Lv 120, one beast, 400 Knots. Ranks live in S.beasts.tree (not S.skill), a bad tree is cleaned, Combat points are never touched
  const B = await p.evaluate(() => { S.combat.xp = Math.ceil(Combat.xpTo(120)); S.beasts = { v: 2, tree: { fresh_trail: 99, nope: 3, sweet_tooth: 2, stakeout: -4, hearty: 2.9 }, knots: 400 }; Beasts.migrate(S); const t = JSON.parse(JSON.stringify(S.beasts.tree)); Combat.migrate && Combat.migrate(S);
    return { t, skillKeys: Object.keys(S.skill || {}).join(), lv: Combat.level() }; });
  ok(JSON.stringify(B.t) === '{"fresh_trail":5,"hearty":2}' && !/fresh_trail|hearty/.test(B.skillKeys), 'a loaded tree is cleaned (max ranks, unknown ids, Bond, negatives) and lives in S.beasts.tree, not S.skill ' + JSON.stringify(B.t) + ' skill:' + B.skillKeys);
  const C = await p.evaluate(() => { S.beasts.tree = {}; S.beasts.knots = 0; const o = {}; const pts0 = Combat.pointsLeft(); o.noBeast = BeastTree.state('tracker').why; Beasts.dev.grant('ledge_lynx'); o.noKnots = BeastTree.state('tracker').why;
    Beasts.addKnots(10); o.add = BeastTree.add('tracker'); o.knots = Beasts.knots(); o.rank = BeastTree.rank('tracker'); o.pts = Combat.pointsLeft() === pts0; o.ft = BeastTree.state('fresh_trail').why; Beasts.addKnots(15); o.ft2 = BeastTree.add('fresh_trail');
    o.lock = BeastTree.state('tracker').canRemove; o.rmFT = BeastTree.remove('fresh_trail'); o.back = Beasts.knots(); o.rmTr = BeastTree.remove('tracker'); o.after = [Beasts.knots(), BeastTree.rank('tracker'), BeastTree.spent()]; return o; });
  ok(C.noBeast === 'req' && C.noKnots === 'knots' && C.add && C.knots === 0 && C.rank === 1 && C.pts, 'Tracker needs a beast, then Knots; buying it spends Knots only, never skill points ' + JSON.stringify(C));
  ok(C.ft === 'knots' && C.ft2 === true && C.lock === false && C.rmFT === true && C.back === 15 && C.rmTr === true && C.after.join() === '25,0,0', 'Fresh Trail unlocks from Tracker; Tracker cannot be refunded under it; refunds are full and one rank at a time ' + JSON.stringify(C));

  // D. unlock rules: limb Knots (other nodes of the limb), Combat level, the Kirin kill, 19 regulars, rank-4 prerequisites, dormant Bond
  const D = await p.evaluate(() => { const o = {}, T = BeastTree, K = (n) => { S.beasts.knots = n; }, buy = (id, n) => { for (let i = 0; i < n; i++) if (!T.add(id)) return false; return true; };
    S.beasts.tree = {}; K(100000); buy('tracker', 1); o.stkA = T.state('stakeout').why; buy('fresh_trail', 1); o.stk0 = T.state('stakeout').why; buy('fresh_trail', 1); S.combat.xp = Math.ceil(Combat.xpTo(20)); o.stkLv = T.state('stakeout').reqs.find((q) => q.k === 'combat').ok; S.combat.xp = Math.ceil(Combat.xpTo(120)); o.stk = T.state('stakeout').canAdd; buy('stakeout', 5);
    o.crown0 = T.state('crown_scent').reqs.filter((q) => !q.ok).map((q) => q.k).join(); S.beasts.kills.heartwood_kirin = 1; o.crown1 = T.state('crown_scent').reqMet; buy('crown_scent', 4); o.crown = T.rank('crown_scent');
    o.gl0 = T.state('grand_lure').reqs.filter((q) => !q.ok).map((q) => q.k + ':' + q.have + '/' + q.need).join(); const regs = Beasts.ids.filter((id) => !Beasts.STATS[id].boss); for (const id of regs.slice(0, 19)) S.beasts.caught[id] = 1; buy('fresh_trail', 5); o.gl1 = T.state('grand_lure').reqs.filter((q) => !q.ok).map((q) => q.k + ':' + q.have + '/' + q.need).join() + '|' + T.state('grand_lure').canAdd; o.gl = buy('grand_lure', 1);
    buy('hearty', 8); buy('claws', 8); buy('hide', 8); buy('aim', 8); o.alpha0 = T.state('alpha').why; buy('boss_bite', 5); buy('pounce', 3); buy('pack', 2); o.alpha1 = T.state('alpha').why + ':' + T.state('alpha').canAdd; o.alpha = buy('alpha', 1);
    o.hrt = 0; while (T.remove('hearty')) o.hrt++; o.clawsN = 0; while (T.remove('claws')) o.clawsN++; o.heartyLeft = T.rank('hearty') + ':' + T.rank('claws'); o.packRef = T.state('pack').canRemove;
    o.camp = [T.state('pack_hunt').why, T.state('cover').why]; buy('night_lure', 1); o.camp2 = [T.state('pack_hunt').why, T.state('cover').why]; buy('pack_hunt', 5); buy('cover', 4); o.campRanks = [T.rank('pack_hunt'), T.rank('cover')];
    o.bond = ['sweet_tooth', 'warm_heart', 'busy_paws', 'full_belly'].map((id) => T.state(id).why + ':' + T.add(id)).join(); o.bondNeed = T.needText('sweet_tooth') + ' / ' + T.needText('full_belly'); o.total = T.spent(); return o; });
  ok(D.stkA === 'req' && D.stk0 === '' && D.stkLv === false && D.stk === true && D.crown0 === 'killed' && D.crown1 === true && D.crown === 4, 'Stakeout: Hunt 25 (Tracker alone is 10: locked; + 1 Fresh Trail = 25: open) + Combat 30; Crown Scent: needs the Heartwood Kirin killed ' + JSON.stringify([D.stkA, D.stk0, D.stkLv, D.stk, D.crown0, D.crown1, D.crown]));
  ok(/^regulars:\d+\/19$/.test(D.gl0) && D.gl1 === '|true' && D.gl === true, 'Grand Lure: 19 regulars captured + Hunt 300 ' + D.gl0 + ' -> ' + D.gl1);
  ok(D.alpha0 === 'req' && D.alpha1 === ':true' && D.alpha === true, 'Alpha: needs Hearty, Claws, Hide, Aim at rank 4+, Fang 600 and Combat 100 ' + JSON.stringify([D.alpha0, D.alpha1, D.alpha]));
  ok(D.heartyLeft === '4:4' && D.hrt === 4 && D.clawsN === 4 && D.packRef === true, 'with Alpha owned, Hearty / Claws refund down to rank 4 and no further (they hold Alpha up); an unrelated node still refunds ' + JSON.stringify([D.hrt, D.clawsN, D.heartyLeft, D.packRef]));
  ok(D.camp.join() === 'req,req' && D.camp2.join() === ',' && D.campRanks.join() === '5,4', 'Camp: Pack Hunt and Cover need Camp 40 (Night Lure first) ' + JSON.stringify([D.camp, D.camp2, D.campRanks]));
  ok(D.bond === 'dormant:false,dormant:false,dormant:false,dormant:false' && /Coming soon/.test(D.bondNeed), 'Bond is dormant: even with 100,000 Knots none of its four nodes can be bought ' + D.bondNeed);

  // E. capture odds: one additive pool, relative to the base, capped (+50% regulars, +30% bosses); Fresh Trail only on never-captured species; Night Lure idle only
  const E = await p.evaluate(() => { const T = BeastTree, o = {}, id = 'lumen_mushroom', boss = 'heartwood_kirin', set = (t) => { S.beasts.tree = t; }, near = (a, b) => Math.abs(a - b) < 1e-9;
    S.skill = S.skill || {}; S.skill.beast_lure = 0; S.skill.boss_lure = 0; delete S.beasts.caught[id]; S.beasts.owned = S.beasts.owned.filter((q) => q.id !== id); set({}); o.base = [Beasts.chance(id, 'active'), Beasts.chance(id, 'idle'), Beasts.chance(boss, 'active'), Beasts.chance(boss, 'idle')];
    set({ fresh_trail: 5 }); o.fresh = Beasts.chance(id, 'active'); S.beasts.caught[id] = 1; o.freshCaught = Beasts.chance(id, 'active'); delete S.beasts.caught[id];
    set({ night_lure: 5 }); o.night = [Beasts.chance(id, 'active'), Beasts.chance(id, 'idle')];
    set({ grand_lure: 1 }); o.grand = Beasts.chance(id, 'active'); set({ stakeout: 5 }); o.stk = [Beasts.chance(id, 'active', null, 99), Beasts.chance(id, 'active', null, 100)];
    set({ crown_scent: 4 }); o.crown = [Beasts.chance(boss, 'active'), Beasts.chance(boss, 'idle'), Beasts.chance(id, 'active')];
    set({ fresh_trail: 5, stakeout: 5, grand_lure: 1, night_lure: 5 }); S.skill.beast_lure = 10; o.cap = Beasts.chance(id, 'idle', null, 100); o.lureOnly = (set({}), Beasts.chance(id, 'active'));
    set({ crown_scent: 4 }); S.skill.boss_lure = 10; o.bossCap = Beasts.chance(boss, 'active'); S.skill.beast_lure = 0; S.skill.boss_lure = 0; set({}); return o; });
  ok(near(E.base[0], 0.008) && near(E.base[1], 0.002) && near(E.base[2], 0.0025) && near(E.base[3], 0.0006), 'no nodes: the base odds are unchanged (0.8 / 0.2 regular, 0.25 / 0.06 boss) ' + JSON.stringify(E.base));
  ok(near(E.fresh, 0.008 * 1.2) && near(E.freshCaught, 0.008), 'Fresh Trail x5 = +20% of the base, only on a species never captured ' + JSON.stringify([E.fresh, E.freshCaught]));
  ok(near(E.night[0], 0.008) && near(E.night[1], 0.002 * 1.15), 'Night Lure x5 = +15% in idle / offline only ' + JSON.stringify(E.night));
  ok(near(E.grand, 0.008 * 1.05) && near(E.stk[0], 0.008) && near(E.stk[1], 0.008 * 1.1), 'Grand Lure +5% on every regular; Stakeout x5 = +10% only from the 100th kill in a row ' + JSON.stringify([E.grand, E.stk]));
  ok(near(E.crown[0], 0.0025 * 1.2) && near(E.crown[1], 0.0006 * 1.2) && near(E.crown[2], 0.008), 'Crown Scent x4 = +20% on bosses, active and idle; regulars untouched ' + JSON.stringify(E.crown));
  ok(near(E.cap, 0.002 * 1.5) && near(E.lureOnly, 0.008 * 1.1) && near(E.bossCap, 0.0025 * 1.25), 'the pool is capped: idle, Fresh Trail 20 + Stakeout 10 + Grand Lure 5 + Night Lure 15 + max Beast lure 10 = +60% asked, +50% given; bosses: Crown Scent +20% and max Boss Lure +5% add to +25%, under the +30% cap ' + JSON.stringify([E.cap, E.lureOnly, E.bossCap]));

  // F. Stakeout's run: a kill of another species resets it; offline kills carry the run
  const F = await p.evaluate(() => { const T = BeastTree, id = 'lumen_mushroom', other = 'popbug', o = {}; S.beasts.tree = { stakeout: 5 }; Beasts.setRng(() => 0.999);
    for (let i = 0; i < 100; i++) Beasts.onKill({ id, xp: 0, source: 'active' }); o.run = Beasts.run(id); o.boosted = Beasts.chance(id, 'active'); Beasts.onKill({ id: other, xp: 0, source: 'active' }); o.reset = [Beasts.run(id), Beasts.run(other), Beasts.chance(id, 'active')];
    Beasts.setRng(() => 0.0085); const before = Beasts.owned().length; const lo = Beasts.rollBulk(id, 100, 'active', 0).length, hi = Beasts.rollBulk(id, 1, 'active', 100).length; o.bulk = [lo, hi]; Beasts.setRng(null); S.beasts.tree = {}; return o; });
  ok(F.run === 100 && Math.abs(F.boosted - 0.008 * 1.1) < 1e-9 && F.reset[0] === 0 && F.reset[1] === 1 && Math.abs(F.reset[2] - 0.008) < 1e-9, 'Stakeout: 100 kills in a row on one species switch it on; another species resets the run ' + JSON.stringify(F));
  ok(F.bulk[0] === 0 && F.bulk[1] === 1, 'offline bulk rolls use the run too: 100 kills from a cold start (p 0.8%) miss, the kill after a 100 run (p 0.88%) hits at the same roll ' + JSON.stringify(F.bulk));

  // G. Pack Hunt: +1% idle kills per hour per rank, +5% cap, only with an idle beast awake (offline: any assigned)
  const G = await p.evaluate(() => { const row = { hp: 30, def: 2, acc: 10, str: 3, level: 5, xp: 10, atkS: 3, respawnS: 30 }, o = {}, T = BeastTree; S.beasts.tree = {}; const rt = () => IdleCombat.rate(row, { stats: Combat.playerStats(), anySword: true });
    const k0 = rt().killsH; S.beasts.tree = { pack_hunt: 5 }; o.noBeast = rt().killsH / k0;
    const lynx = Beasts.owned()[0]; Beasts.assignIdle(lynx.uid, 'c'); o.on = rt().killsH / k0; o.pk = rt().packHunt; S.beasts.tree = { pack_hunt: 3 }; o.three = rt().killsH / k0;
    S.beasts.tree = { pack_hunt: 5 }; Beasts.passOut(lynx.uid); o.down = rt().killsH / k0; o.offline = IdleCombat.rate(row, { stats: Combat.playerStats(), anySword: true, offline: true }).killsH / k0; Beasts.wake(lynx.uid);
    o.ok = k0 > 0; S.beasts.tree = {}; o.cap = [T.packHunt(), T.CAPS.packHunt]; return o; });
  ok(G.ok && Math.abs(G.noBeast - 1) < 1e-9 && Math.abs(G.on - 1.05) < 1e-9 && Math.abs(G.three - 1.03) < 1e-9 && G.pk === 0.05, 'Pack Hunt x5 = +5% idle kills per hour with a beast in an idle slot; x3 = +3%; none without a beast ' + JSON.stringify(G));
  ok(Math.abs(G.down - 1) < 1e-9 && Math.abs(G.offline - 1.05) < 1e-9, 'a passed-out beast gives no Pack Hunt while you play, but the time away wakes it (offline settle) ' + JSON.stringify([G.down, G.offline]));

  // H. Fang stats (applied to the beast's own stats; beasts do not fight yet): Hearty / Claws / Hide / Aim, Pack (+2% Str per other awake equipped beast), Alpha (slot 1), +40% cap
  const H = await p.evaluate(() => { const T = BeastTree, o = {}; S.combat.xp = Math.ceil(Combat.xpTo(230)); for (const q of Beasts.owned().slice()) Beasts.unassign(q.uid); Beasts.dev.grant('tin_golem'); Beasts.dev.grant('popbug'); const [a, b2, c] = Beasts.owned().slice(-3), d = Beasts.STATS[a.id];
    const ex = (q, i, m) => { const e = Beasts.STATS[q.id]; return Math.round((e.base[i] + e.growth[i] * 49) * (1 + m)); };
    Beasts.equipActive(a.uid, 0); S.beasts.tree = {}; const raw = Beasts.stats(a, 50, { raw: true }), plain = Beasts.stats(a, 50); o.plain = JSON.stringify(plain) === JSON.stringify(raw) && raw.hp === ex(a, 0, 0);
    S.beasts.tree = { hearty: 8, claws: 8, hide: 8, aim: 8 }; const f = Beasts.stats(a, 50); o.fang = [f.hp === ex(a, 0, 0.16), f.str === ex(a, 1, 0.16), f.def === ex(a, 2, 0.16), f.acc === ex(a, 3, 0.16)].join(); o.rawStill = JSON.stringify(Beasts.stats(a, 50, { raw: true })) === JSON.stringify(raw);
    o.slots = [Beasts.equipActive(b2.uid, 1), Beasts.equipActive(c.uid, 2)].join(); S.beasts.tree = { pack: 2 }; o.pack = [Beasts.stats(a, 50).str === ex(a, 1, 0.08), Beasts.stats(a, 50).hp === raw.hp]; Beasts.passOut(b2.uid); o.packDown = Beasts.stats(a, 50).str === ex(a, 1, 0.04); Beasts.wake(b2.uid);
    S.beasts.tree = { alpha: 1 }; const al = Beasts.stats(a, 50), r2 = Beasts.stats(b2, 50, { raw: true }), al2 = Beasts.stats(b2, 50); o.alpha = [al.hp === ex(a, 0, 0.08), al.str === ex(a, 1, 0.08), al.def === ex(a, 2, 0.08), al.acc === ex(a, 3, 0.08)].join(); o.alphaOther = JSON.stringify(al2) === JSON.stringify(r2);
    S.beasts.tree = { claws: 8, pack: 2, alpha: 1 }; o.capNow = T.statBonus('str', { slot: 0, others: 2 }); S.beasts.tree = { hearty: 8, alpha: 1 }; o.hpNow = T.statBonus('hp', { slot: 0 }); S.beasts.tree = {}; return o; });
  ok(H.plain && H.rawStill && H.fang === 'true,true,true,true', 'Hearty / Claws / Hide / Aim x8 = +16% to each beast stat; no nodes = the formula stat unchanged ' + JSON.stringify([H.plain, H.fang]));
  ok(H.slots === 'true,true' && H.pack[0] && H.pack[1] && H.packDown && H.alpha === 'true,true,true,true' && H.alphaOther, 'Pack x2 with 2 other awake beasts = +8% Str (one passed out = +4%); Alpha = +8% on the slot-1 beast only ' + JSON.stringify([H.pack, H.packDown, H.alpha, H.alphaOther]));
  ok(Math.abs(H.capNow - 0.32) < 1e-9 && Math.abs(H.hpNow - 0.24) < 1e-9, 'the strongest builds (Claws 8 + Pack 2 + Alpha = +32% Strength; Hearty 8 + Alpha = +24% HP) are under the +40% cap ' + [H.capNow, H.hpNow]);

  // I. the menu: the Tether Beasts bunch is lit and opens the branch (tabs Hunt / Fang / Camp / Bond), rows, tray with the Knots cost, Confirm / Refund, the dormant Bond, Reset
  await p.evaluate(() => { S.beasts.tree = {}; S.beasts.knots = 400; S.beasts.owned = []; S.beasts.active = [null, null, null]; S.beasts.idle = {}; S.combat.xp = Math.ceil(Combat.xpTo(120)); SkillTree.open(); });
  await p.waitForSelector('#skillTree.on .stPl[data-b=beasts]');
  const I = {}; Object.assign(I, await p.evaluate(() => { const pl = document.querySelector('.stPl[data-b=beasts]'), pr = document.querySelector('.stPl[data-b=production]'); return { lit: pl.classList.contains('lit'), txt: pl.textContent.replace(/\s+/g, ' ').trim(), prod: pr.classList.contains('soon'), skillPts: document.querySelector('.stPts').textContent.trim() }; }));
  ok(I.lit && /Tether Beasts\s*400 Knots/.test(I.txt) && I.prod, 'the Tether Beasts bunch is lit (400 Knots) and Production is still "Soon" ' + I.txt);
  await p.click('.stPl[data-b=beasts]'); await p.waitForSelector('#skillTree [data-view=beasts] .stRow'); await p.waitForFunction(() => [...document.querySelectorAll('#skillTree .stMed')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 20000 }).catch(() => {}); // (the medallion images: wait for their load)
  const J = await p.evaluate(() => { const q = (s) => [...document.querySelectorAll('#skillTree ' + s)]; return { view: SkillTree.view, title: q('.stT')[0].textContent, tabs: q('.tab').map((t) => t.textContent.trim()).join(), knots: q('.stPts')[0].textContent.trim(), rows: q('.stRow').map((r) => r.querySelector('b').textContent.replace(/\s+/g, ' ').trim() + '|' + r.dataset.state).join(), na: q('.stRow .na').length, imgs: q('.stMed').every((i) => i.complete && i.naturalWidth > 0), text: q('.stS')[0].textContent }; });
  ok(J.view === 'beasts' && J.title === 'Tether Beasts' && J.tabs === 'Hunt,Fang,Camp,Bond' && /400 Knots/.test(J.knots) && !/Hollowdeep/i.test(J.text), 'the branch screen: "Tether Beasts", tabs Hunt / Fang / Camp / Bond, a Knots counter ' + JSON.stringify([J.title, J.tabs, J.knots]));
  ok(/^Tracker/.test(J.rows) && J.rows.split(',').length === 5 && /Tracker\s*Not active yet\|locked/.test(J.rows) && J.na === 1 && J.imgs, 'Hunt: 5 rows in the table order; Tracker is locked (no beast yet) and says "Not active yet" ' + J.rows);
  await p.evaluate(() => { Beasts.dev.grant('ledge_lynx'); }); await p.click('#skillTree [data-st=tab][data-sub=hunt]');
  await p.click('#skillTree .stRow[data-id=tracker]'); await p.waitForSelector('#skillTree .stTray');
  const K = await p.evaluate(() => { const t = document.querySelector('#skillTree .stTray'); return { id: t.dataset.id, st: t.dataset.state, txt: t.textContent.replace(/\s+/g, ' ').trim(), go: document.querySelector('[data-st=confirm]').textContent.trim(), dis: document.querySelector('[data-st=confirm]').disabled }; });
  ok(K.id === 'tracker' && /Cost 10 Knots/.test(K.txt) && /Confirm . 10 Knots/.test(K.go) && !K.dis && /Not active yet/.test(K.txt), 'node detail: Tracker shows "Cost 10 Knots", Confirm 10 Knots, and "Not active yet" ' + K.txt);
  await p.click('#skillTree [data-st=confirm]'); await p.waitForFunction(() => BeastTree.rank('tracker') === 1);
  const L = await p.evaluate(() => ({ knots: Beasts.knots(), pill: document.querySelector('#skillTree .stPts').textContent.trim(), rank: document.querySelector('#skillTree .stTray [data-st=rank]').textContent, skill: Combat.pointsLeft() }));
  ok(L.knots === 390 && /390 Knots/.test(L.pill) && L.rank === '1/1', 'Confirm spends 10 Beast Knots (400 -> 390) and the counter follows ' + JSON.stringify(L));
  await p.click('#skillTree .stRow[data-id=fresh_trail]'); await p.waitForSelector('#skillTree .stTray[data-id=fresh_trail]'); await p.click('#skillTree [data-st=plus]'); await p.click('#skillTree [data-st=plus]');
  const M2 = await p.evaluate(() => { const t = document.querySelector('#skillTree .stTray'); return { txt: t.textContent.replace(/\s+/g, ' ').trim(), go: document.querySelector('[data-st=confirm]').textContent.trim() }; });
  ok(/Cost 45 Knots/.test(M2.txt) && /Confirm . 45 Knots/.test(M2.go) && /\+4% capture/.test(M2.txt) && /\+12% capture/.test(M2.txt), 'a 3-rank stepper on Fresh Trail: Now / Next / Max and "Cost 45 Knots" ' + M2.txt);
  await p.click('#skillTree [data-st=confirm]'); await p.waitForFunction(() => BeastTree.rank('fresh_trail') === 3); await p.click('#skillTree [data-st=refund]'); await p.waitForFunction(() => BeastTree.rank('fresh_trail') === 2);
  ok(await p.evaluate(() => Beasts.knots() === 390 - 45 + 15 && BeastTree.rank('fresh_trail') === 2), 'Refund gives one rank back, in full (15 Knots)');
  await p.click('#skillTree [data-st=tab][data-sub=fang]'); await p.waitForSelector('#skillTree .stRow[data-id=hearty]');
  const FA = await p.evaluate(() => { const q = (s) => [...document.querySelectorAll('#skillTree ' + s)]; return { rows: q('.stRow').length, na: q('.stRow .na').length, nm: q('.stRow:has(.na) b').map((b) => b.textContent.replace(/Not active yet/, '').trim()).join(), locked: q('.stRow.locked').length }; });
  ok(FA.rows === 8 && FA.na === 2 && FA.nm === 'Boss Bite,Pounce', 'Fang: 8 rows; Boss Bite and Pounce say "Not active yet" (no beast fights yet) ' + JSON.stringify(FA));
  await p.click('#skillTree [data-st=tab][data-sub=camp]'); const CA = await p.evaluate(() => [...document.querySelectorAll('#skillTree .stRow')].map((r) => r.dataset.id + (r.querySelector('.na') ? '*' : '')).join()); ok(CA === 'night_lure,pack_hunt,cover*', 'Camp: Night Lure, Pack Hunt, Cover (Cover not active yet) ' + CA);
  await p.click('#skillTree [data-st=tab][data-sub=bond]'); await p.waitForSelector('#skillTree .stRow[data-id=sweet_tooth]'); await p.click('#skillTree .stRow[data-id=sweet_tooth]'); await p.waitForSelector('#skillTree .stTray');
  const BO = await p.evaluate(() => { const q = (s) => [...document.querySelectorAll('#skillTree ' + s)]; const c = document.querySelector('[data-st=confirm]'); return { rows: q('.stRow').length, locked: q('.stRow.locked').length, card: document.querySelector('.stSubC').textContent.replace(/\s+/g, ' ').trim(), tray: document.querySelector('.stTray').textContent.replace(/\s+/g, ' ').trim(), go: c.textContent.trim(), dis: c.disabled, plus: document.querySelector('[data-st=plus]').disabled }; });
  ok(BO.rows === 4 && BO.locked === 4 && /Soon/.test(BO.card) && /Coming soon/.test(BO.tray) && BO.go === 'Soon' && BO.dis && BO.plus, 'Bond is dormant: 4 locked rows, "Soon", "Coming soon: needs Bond", Confirm disabled ' + JSON.stringify(BO));
  await p.click('[data-st=reset]'); await p.waitForSelector('#skillTree .stPop.rs'); const RS = await p.evaluate(() => document.querySelector('#skillTree .stPop.rs').textContent.replace(/\s+/g, ' ').trim());
  await p.click('[data-st=reset-confirm]'); await p.waitForFunction(() => BeastTree.spent() === 0);
  ok(/Get back 40 Knots/.test(RS) && await p.evaluate(() => Beasts.knots() === 400), 'Reset gives every Knot back (free) ' + RS);
  await p.click('[data-st=back]'); const TB = await p.evaluate(() => ({ view: SkillTree.view, pts: document.querySelector('#skillTree .stPts').textContent.trim() }));
  ok(TB.view === 'tree' && /point/.test(TB.pts) && !/Knot/.test(TB.pts), 'back on the main tree the counter is Combat skill points again, never Knots ' + TB.pts);
  await p.evaluate(() => SkillTree.close());

  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  } catch (e) { console.log('FAIL exception ' + (e && e.stack || e)); fails++; }
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
