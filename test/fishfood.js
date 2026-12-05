// Fish weight, food and the Fishing Stringer v3 (fish_size_food_v3.md): the weight roll (Fishing level shifts it, ceiling at 40), grade -> portions (same for every species),
// rarity + food level -> Bond XP (pet_food_v2), FOOD TIERS (Art v2: a flat HP number by tier and rarity, the tier from the fish's Fishing level floored to 5), the unlimited stringer + records, raw vs cooked (only cooked can be eaten or fed; cook() is the Cooking-skill hook), feeding a beast (one item, 10,000 Bond XP daily cap on the Chicago day, Sweet Tooth before the cap),
// combat meals (cooked portions only, flat HP, no fight cap, cooldown), v1 -> v2 save migration, and save round trip. The placeholder Stringer UI is out of the build. Waits on game state, never fixed delays.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
const STILL = process.env.STILL || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: STILL ? 2 : 1 })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof FishFood !== 'undefined' && typeof Beasts !== 'undefined', null, { timeout: 180000 });

  // ---- data: 24 fish, 16 / 5 / 3, grade table, ids mirror the fishing sites
  const D = await p.evaluate(() => { const C = FISH_FOOD, n = {}; for (const r of C.FISH) n[r[3]] = (n[r[3]] || 0) + 1;
    return { total: C.FISH.length, n, grades: C.GRADES.map((g) => [g.id, g.below, g.portions]), rar: C.RARITY_ORDER.map((r) => [C.RARITY[r].bond, C.RARITY[r].heal === undefined]), sites: Object.values(C.SITES).map((s) => s.spot), gulp: C.GULP, cap: C.FEED_CAP_XP,
      bond: C.TIERS.filter((x) => x.lv <= 60 || x.lv === 65 || x.lv === 300).map((x) => x.lv + ':' + (x.bond || []).join('/')),
      badRange: C.FISH.filter((r) => !(r[4] < r[6] && r[5] >= r[4] && r[5] <= r[6])).length, siteMiss: C.FISH.filter((r) => !C.SITES[r[2]]).length }; });
  ok(D.total === 24 && D.n.common === 16 && D.n.rare === 5 && D.n.super === 3, 'data: 24 fish, 16 Common / 5 Rare / 3 Super Rare ' + JSON.stringify(D.n));
  ok(JSON.stringify(D.grades.map((g) => g[2])) === '[1,2,4,7,10]' && JSON.stringify(D.grades.map((g) => g[1]).slice(0, 4)) === '[0.4,0.75,0.95,0.99]', 'data: Small/Medium/Large/Trophy/Colossal = 1/2/4/7/10 portions at t 0.40 / 0.75 / 0.95 / 0.99');
  ok(D.rar.every((r) => r[0] === undefined && r[1] === true) && D.gulp == null && D.cap === 10000, 'data: rarity no longer holds a flat Bond XP or percentage heal; no gulp; daily feed cap 10,000 ' + JSON.stringify({ rar: D.rar, gulp: D.gulp, cap: D.cap }));
  ok(D.bond.join(' ') === '1:1/2/4 5:2/3/6 10:2/4/8 15:3/6/12 20:4/8/16 25:5/10/20 30:6/12/24 35:8/16/32 40:10/20/40 45:12/24/48 50:15/30/60 55:18/36/72 60:20/40/80 65:20/40/80 300:20/40/80', 'Bond XP by food level is the pet_food_v2 table, held at 20/40/80 from Lv 60 up ' + D.bond.join(' '));
  ok(D.badRange === 0 && D.siteMiss === 0 && D.sites.includes('fish_emberwound') && D.sites.includes('fish_hollow_docks') && !D.sites.includes('fish_hollow_rim'), 'data: every fish has min < typical <= max and a known site (spot ids mirror the fishing-sites branch)');

  // ---- the roll: e(L), the ceiling, exact grade odds vs the doc, seeded Monte Carlo
  const M = await p.evaluate(() => {
    const F = FishFood, Cc = FISH_FOOD.CHECK, out = { e: {}, odds: {}, pe: {} };
    for (const L of [1, 10, 20, 30, 40, 41, 100]) { out.e[L] = F.exponent(L); }
    for (const L of [1, 10, 20, 30, 40]) { out.odds[L] = F.odds(L).map((g) => g.p); out.pe[L] = F.expectedPortions(L); }
    let s = 12345; const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    const mc = {}; for (const L of [1, 40]) { const c = [0, 0, 0, 0, 0], N = 40000, ix = { small: 0, medium: 1, large: 2, trophy: 3, colossal: 4 }; let wOk = true;
      for (let i = 0; i < N; i++) { const q = F.roll('caldersun', { level: L, rnd }); c[ix[q.g]]++; if (q.w < 30 || q.w > 240) wOk = false; } mc[L] = { f: c.map((x) => x / N), wOk }; }
    // weights: the rounding rule and range for every species; the rod / lure / rarity / mode never enter
    let rngOk = true, roundOk = true; for (const id of F.ids) { const d = F.SP[id]; for (const t of [0, 0.5, 0.999, 1]) { const w = F.weightAt(id, t); if (w < d.min - 1e-9 || w > d.max + 1e-9) rngOk = false; if (Math.abs(w * 1e6 - Math.round(w * 1e6)) > 1e-6) roundOk = false; } }
    const fmt = [F.fmtW(1.98123), F.fmtW(9.996), F.fmtW(89.2345), F.fmtW(240)];
    const same = []; for (const o of [{}, { mode: 'idle' }, { rarity: 'super' }, { rod: 'onyx', lure: 'x' }]) { let k = 7; const r2 = () => { k = (Math.imul(k, 1664525) + 1013904223) >>> 0; return k / 4294967296; }; same.push(F.roll('shardmaw', Object.assign({ level: 15, rnd: r2 }, o)).w); }
    return Object.assign(out, { mc, rngOk, roundOk, fmt, same, ceil: { w1: F.weightAt('pipwing', 1), w0: F.weightAt('pipwing', 0), g99: F.gradeOf(0.99).id, g989: F.gradeOf(0.989).id, g95: F.gradeOf(0.95).id, g40: F.gradeOf(0.4).id, g75: F.gradeOf(0.75).id }, Cc });
  });
  ok(Math.abs(M.e[1] - 4.015) < 1e-9 && Math.abs(M.e[10] - 3.3965) < 1e-3 && Math.abs(M.e[20] - 2.7094) < 1e-3 && Math.abs(M.e[30] - 2.0222) < 1e-3 && Math.abs(M.e[40] - 1.335) < 1e-9 && M.e[41] === M.e[40] && M.e[100] === M.e[40], 'e(L) (Art v2): 4.015 at 1 falling to 1.335 at 40 and never below ' + JSON.stringify(M.e));
  ok(Object.keys(M.Cc.levels).every((L) => Math.abs(M.pe[L] - M.Cc.levels[L].p) < 0.006), 'expected portions per catch match the doc at 1/10/20/30/40: ' + JSON.stringify(M.pe));
  ok(M.odds[1].every((v, i) => Math.abs(v - M.Cc.grades1[i]) < 0.0015) && M.odds[40].every((v, i) => Math.abs(v - M.Cc.grades40[i]) < 0.0015), 'grade odds at Fishing 1 and 40 match the doc table ' + M.odds[1].map((v) => (v * 100).toFixed(1)).join('/') + ' | ' + M.odds[40].map((v) => (v * 100).toFixed(1)).join('/'));
  ok(M.mc[1].f.every((v, i) => Math.abs(v - M.odds[1][i]) < 0.012) && M.mc[40].f.every((v, i) => Math.abs(v - M.odds[40][i]) < 0.012) && M.mc[1].wOk && M.mc[40].wOk, 'seeded rolls land on those odds and inside the species range');
  ok(M.rngOk && M.roundOk && JSON.stringify(M.fmt) === '["1.98","10.0","89.2","240.0"]', 'weight stays in min-max for all 24 species; stored to 1e-6 lb, shown with two decimals under 10 lb, one from 10 ' + JSON.stringify(M.fmt));
  ok(M.same.every((w) => w === M.same[0]), 'the weight roll ignores rod, lure, rarity and idle/active (same seed, same pounds) ' + M.same.join(','));
  ok(M.ceil.g99 === 'colossal' && M.ceil.g989 === 'trophy' && M.ceil.g95 === 'trophy' && M.ceil.g40 === 'medium' && M.ceil.g75 === 'large' && M.ceil.w1 === 2 && M.ceil.w0 === 0.2, 'grade edges: 0.40 Medium, 0.75 Large, 0.95 Trophy, 0.99 Colossal; t=1 is the species max');

  // ---- anti-farm: every species of a rarity pays the same food / Bond XP / heal; the check table
  const A = await p.evaluate(() => { const F = FishFood, o = {}; for (const r of ['common', 'rare', 'super']) { const e = F.expected(1, r), e40 = F.expected(40, r); o[r] = [e.bond, e.heal, F.expected(1, r, 1).heal, e40.bond]; }
    // per-species portions at t = same grade: a Colossal 2 lb Pipwing and a Colossal 240 lb Caldersun are both 10
    return { o, col: [F.portionsOf(F.gradeOf(0.995).id), F.weightAt('pipwing', 0.995), F.weightAt('caldersun', 0.995)], perHour: Math.round(F.expected(1, 'common').bond * 120) }; });
  ok(A.o.common[0] === 1 && A.o.rare[0] === 2 && A.o.super[0] === 4 && A.o.common[3] === 1 && A.o.rare[3] === 2 && A.o.super[3] === 4, 'Bond XP per catch is one food item (size does not matter): Dock Fry 1/2/4 at the default Lv 1 row, same at Fishing 40 if no tier is named ' + JSON.stringify(A.o));
  ok(A.o.common[1] === 0 && Math.abs(A.o.common[2] - 1.388 * 2) < 0.02 && Math.abs(A.o.rare[2] - 1.388 * 3) < 0.02 && Math.abs(A.o.super[2] - 1.388 * 4) < 0.02, 'heal per catch is flat HP (portions x the tier-1 number 2 / 3 / 4), not a percentage, and there is no cap in it ' + JSON.stringify(A.o));
  ok(A.col[0] === 10 && A.col[1] <= 2 && A.col[2] >= 200 && A.perHour === 120, 'a Colossal Pipwing and a Colossal Caldersun are both 10 portions (' + A.col[1] + ' lb vs ' + A.col[2] + ' lb); Twig Common Bond XP/h = 120 (one Dock Fry item per catch)');

  // ---- FOOD TIERS (Art v2, food_tiers_v2.md): the table, the tier of every fish, the flooring rule, icons
  const TT = await p.evaluate(async () => { const F = FishFood, C = FISH_FOOD, o = {};
    o.tiers = C.TIERS.map((t) => [t.lv, t.hp.join('/')]); o.names = C.TIERS.filter((t) => t.name).map((t) => t.lv + ':' + t.name);
    o.fish = {}; for (const id of F.ids) o.fish[id] = F.tierOf(id);
    o.at = [1, 2, 4, 5, 9, 10, 14, 15, 19, 20, 24, 25, 29, 30, 34, 35, 36, 39, 40, 44, 55, 99, 100, 299, 300, 500].map((L) => [L, F.tierAt(L)]);
    o.hp = { brass: F.hpOf(F.tierOf('brasswing'), 'rare'), heart: F.hpOf(F.tierOf('heartfin'), 'super'), glass: F.hpOf(F.tierOf('glasslance'), 'rare'), kite: F.hpOf(F.tierOf('lumenkite'), 'rare'), whisk: F.hpOf(F.tierOf('whiskerflare'), 'rare'), shard: F.hpOf(F.tierOf('shardmaw'), 'rare'), gleam: F.hpOf(F.tierOf('gleamscale'), 'super'), calder: F.hpOf(F.tierOf('caldersun'), 'super'), pip: F.hpOf(F.tierOf('pipwing'), 'common'), x: F.hpOf(300, 'super'), none: F.hpOf(7, 'common') };
    o.icons = []; for (const t of [1, 5, 10, 15, 20, 25, 30, 35]) for (const u of [F.iconOf(t), F.iconOf(t, 1), F.iconOf(t, 2), F.iconOf(t, 3)]) { const r = await fetch(u); o.icons.push([u, r.status, (await r.blob()).size > 200]); }
    o.iconFor = [F.iconOf(1), F.iconOf(35), F.iconOf(300), F.iconOf(20, 2)]; o.lv = FISHING_CFG.FISH.every((r) => F.tierOf(r[0]) === F.tierAt(r[3]));
    o.noPct = { cap: C.FIGHT_HEAL_CAP, heal: Object.values(C.RARITY).some((r) => 'heal' in r), cmb: Combat.HEAL_CAP };
    return o; });
  const WANT = { pipwing: 1, veilfin: 1, glowlure: 1, rimsprite: 1, cobblewing: 1, reedglint: 5, ambersail: 5, grainwisp: 5, hushwing: 5, chalkwhisk: 10, amberpuff: 10, tinlance: 10, brasswing: 10, coppercoil: 10,
    heartfin: 15, dunemoth: 15, glasslance: 15, slagwing: 15, seamwisp: 20, lumenkite: 20, whiskerflare: 25, gleamscale: 25, shardmaw: 25, caldersun: 35 };
  ok(TT.tiers.slice(0, 8).map((t) => t.join(':')).join(' ') === '1:2/3/4 5:3/5/6 10:3/5/6 15:4/6/8 20:5/8/10 25:6/9/12 30:7/11/14 35:8/12/16', 'the Lv 1-35 table is Art\'s flat HP (Common/Rare/Super) ' + JSON.stringify(TT.tiers.slice(0, 8)));
  ok(JSON.stringify(TT.tiers.slice(8)) === JSON.stringify([[40, '8/12/16'], [45, '9/14/18'], [50, '10/15/20'], [55, '11/16/22'], [60, '12/18/24'], [65, '12/18/24'], [70, '14/21/28'], [95, '17/26/34'], [100, '19/29/38'], [120, '22/33/44'], [160, '28/42/56'], [220, '38/57/76'], [300, '50/75/100']]), 'the later tiers 40-300 carry Art\'s numbers, plus new Lv 55 / 60 HP shells');
  ok(TT.names.join(' ') === '1:Dock Fry 5:Skewer Grill 10:Tin Cut 15:Copper Cut 20:Lumen Cut 25:Gleam Steak 30:Brass Roast 35:Calder Feast', 'tier names are the table\'s ' + TT.names.join(', '));
  ok(Object.keys(WANT).length === 24 && Object.keys(WANT).every((k) => TT.fish[k] === WANT[k]), 'every fish lands in the table\'s tier (its Fishing level floored to 5: Lv 1-4 -> 1, 12 -> 10, 28 -> 25) ' + JSON.stringify(TT.fish));
  ok(TT.lv, 'tierOf reads the fish\'s level from FISHING_CFG (one source for the level)');
  ok(JSON.stringify(TT.at) === JSON.stringify([[1, 1], [2, 1], [4, 1], [5, 5], [9, 5], [10, 10], [14, 10], [15, 15], [19, 15], [20, 20], [24, 20], [25, 25], [29, 25], [30, 30], [34, 30], [35, 35], [36, 35], [39, 35], [40, 40], [44, 40], [55, 55], [99, 95], [100, 100], [299, 220], [300, 300], [500, 300]]), 'tierAt floors to the 5-level step then to the highest tier with numbers (Lv 55 and 60 are now real tiers) ' + JSON.stringify(TT.at));
  ok(TT.hp.brass === 5 && TT.hp.heart === 8 && TT.hp.glass === 6 && TT.hp.kite === 8 && TT.hp.whisk === 9 && TT.hp.shard === 9 && TT.hp.gleam === 12 && TT.hp.calder === 16 && TT.hp.pip === 2 && TT.hp.x === 100 && TT.hp.none === 0, 'the table\'s per-fish HP: Brasswing 5, Heartfin 8, Glasslance 6, Lumenkite 8, Whiskerflare 9, Shardmaw 9, Gleamscale 12, Caldersun 16 ' + JSON.stringify(TT.hp));
  ok(TT.icons.length === 32 && TT.icons.every((x) => x[1] === 200 && x[2]) && TT.iconFor[0] === 'assets/ui/items/food__lv1.png' && TT.iconFor[1] === 'assets/ui/items/food__lv35.png' && TT.iconFor[2] === 'assets/ui/items/food__lv35.png' && TT.iconFor[3] === 'assets/ui/food/food__lv20_48pt@2x.png', 'Art\'s 8 tier icons load (128 px and 48 pt @1x/@2x/@3x); tiers past Lv 35 show the Lv 35 art ' + TT.iconFor.join(' '));
  ok(TT.noPct.cap === undefined && TT.noPct.heal === false && TT.noPct.cmb === 0.15, 'no FIGHT_HEAL_CAP and no percentage heal on the rarities; Combat\'s own 15% cap for lifesteal is untouched');

  // ---- stringer: unlimited, records, grouping, detail order (raw fish; no toasts)
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} S.fishFood = null; FishFood.migrate(); FishFood.resetEat(); });
  const T1 = await p.evaluate(() => {
    const F = FishFood, mk = (sp, w, g, r, L, m) => ({ sp, r: r || F.SP[sp].rarity, w, g, t: 0.5, L: L || 1, m: m || 'active', at: 1 });
    const toasts0 = document.querySelectorAll('.toast').length;
    const a = F.catchFish(mk('gleamscale', 120, 'large')), b2 = F.catchFish(mk('gleamscale', 200, 'colossal', 'super', 12, 'idle')), c = F.catchFish(mk('gleamscale', 90, 'medium'));
    const toasts1 = document.querySelectorAll('.toast').length, toastTxt = Array.from(document.querySelectorAll('.toast')).map((e) => e.textContent).join('|');
    const rec = F.record('gleamscale');
    for (let i = 0; i < 600; i++) F.catchFish(mk('pipwing', 0.3 + (i % 10) / 10, i % 7 ? 'small' : 'medium'));
    F.catchFish(mk('glasslance', 8, 'large')); F.catchFish(mk('glasslance', 3, 'small', 'common'));
    const G = F.groups(), gs = G.find((g) => g.sp === 'gleamscale'), pw = G.find((g) => g.sp === 'pipwing'), gl = G.find((g) => g.sp === 'glasslance');
    const lst = F.list('gleamscale').map((q) => q.w);
    return { first: a.first && !a.record, rec2: b2.record, rec3: c.record, toastDelta: toasts1 - toasts0, toastTxt, rec, count: F.count(), gs: [gs.n, gs.biggest.w, gs.biggest.g, gs.totalLb, gs.record.w, gs.mix.map((m) => m.n + m.name).join(',')], pwN: pw.n, glMixed: gl.mixed, glR: gl.rarity.map((x) => x.id + x.n).join(','), lst, order: G.map((g) => g.sp).join(','), ids: new Set(F.st().stringer.map((q) => q.id)).size };
  });
  ok(T1.first && T1.rec2 && !T1.rec3, 'stringer records: the first catch is the entry, a heavier one beats it, a lighter one does not');
  ok(T1.toastDelta === 0 && !T1.toastTxt, 'catching a record does not toast (Art will own the UI) ' + T1.toastTxt);
  ok(T1.rec.w === 200 && T1.rec.g === 'colossal' && T1.rec.L === 12 && T1.rec.m === 'idle', 'record keeps weight, grade, Fishing level and active/idle ' + JSON.stringify(T1.rec));
  ok(T1.count === 605 && T1.pwN === 600 && T1.ids === 605, 'the stringer holds 605 fish with no capacity gate and unique ids');
  ok(T1.gs[0] === 3 && T1.gs[1] === 200 && T1.gs[2] === 'colossal' && T1.gs[3] === 410 && T1.gs[4] === 200 && /1Medium/.test(T1.gs[5]) && /1Large/.test(T1.gs[5]) && /1Colossal/.test(T1.gs[5]), 'species group: count, biggest still hanging, total lb, record, grade mix ' + JSON.stringify(T1.gs));
  ok(T1.glMixed && T1.glR === 'common1,rare1', 'a species with two rarities shows the breakdown ' + T1.glR);
  ok(JSON.stringify(T1.lst) === '[200,120,90]', 'individual fish heaviest first ' + T1.lst);

  // ---- processing writes RAW portions (not cooked); the record stays
  const P1 = await p.evaluate(() => {
    const F = FishFood, st = F.st(), big = st.stringer.find((q) => q.sp === 'gleamscale' && q.w === 200), cm = st.stringer.find((q) => q.sp === 'pipwing' && q.g === 'medium'), cs = st.stringer.find((q) => q.sp === 'pipwing' && q.g === 'small');
    const r1 = F.process(big.id), rawA = F.rawPortions(), cookedA = F.cooked(), r2 = F.process(cm.id), r3 = F.process(cs.id), rawB = F.rawPortions();
    return { r1: r1.got, rawA, cookedA, rawB, rec: F.record('gleamscale').w, gone: !F.st().stringer.some((q) => q.id === big.id) };
  });
  ok(P1.r1[25].super === 10 && P1.rawA[25].super === 10 && JSON.stringify(P1.cookedA) === '{}' && P1.gone, 'processing a 200 lb Colossal Gleamscale (Super, Lv 25): 10 RAW Super portions in tier 25, nothing cooked ' + JSON.stringify(P1.rawA));
  ok(P1.rawB[1].common === 3 && P1.rec === 200, 'a Medium (2) + a Small (1) Common = 3 raw Common portions; the 200 lb record stays after processing');
  const P2 = await p.evaluate(() => { const F = FishFood, before = F.count(), r = F.process('all'), c = F.count(); return { before, got: r.got, c, raw: F.rawPortions(), cooked: F.cooked(), fish: r.fish }; });
  ok(P2.c === 0 && P2.fish === P2.before && P2.raw[15].rare === 4 && P2.raw[25].super === 16 && P2.raw[1].common > 600 && JSON.stringify(P2.cooked) === '{}', 'Process all empties the stringer into raw stacks; the cooked food stays empty ' + JSON.stringify({ raw: P2.raw, cooked: P2.cooked }));

  // ---- raw is refused: you cannot feed or eat raw fish or raw portions
  const T0 = Date.parse('2026-12-04T12:00:00-06:00'), LATE = Date.parse('2026-12-04T23:59:00-06:00'), NEXT = Date.parse('2026-12-05T00:01:00-06:00');
  const Raw = await p.evaluate(({ T0 }) => {
    const F = FishFood; if (!S.beasts) Beasts.migrate();
    const u1 = (Beasts.owned()[0] || Beasts.add('pebblepuff')).uid, u2 = (Beasts.owned()[1] || Beasts.add('galehare')).uid;
    // clear bond/feed ledgers so these checks start clean (BeastBond or the local ledger)
    if (typeof BeastBond !== 'undefined') { for (const q of Beasts.owned()) { q.bond = 0; delete q.feed; } } S.fishFood.fed = {}; S.fishFood.bondXp = {};
    const q = { sp: 'gleamscale', r: 'super', w: 200, g: 'colossal', t: 1, L: 40, m: 'active', at: 1 }; F.catchFish(q);
    const rawFish = F.feed(u1, { fish: q.id, now: T0 }), stillOn = F.st().stringer.some((x) => x.id === q.id);
    const rawFlag = F.feed(u1, { rarity: 'super', raw: true, now: T0 }), rawSrc = F.feed(u1, { rarity: 'common', source: 'raw', now: T0 });
    // raw portions in the processed stack cannot be fed either (feed looks only at cooked, so this is empty, not a spend)
    const emptyCooked = F.feed(u1, { rarity: 'super', now: T0 });
    const f = Combat.newFight({ hp: 1000 }); f.hp = 500; F.resetEat();
    const eatRaw = F.eat(f, 'super', { raw: true, now: 10 }), eatSrc = F.eat(f, 'common', { source: 'raw', now: 20 }), eatEmpty = F.eat(f, 'super', { now: 30 });
    return { u1, u2, rawFish: [rawFish.ok, rawFish.why], stillOn, rawFlag: [rawFlag.ok, rawFlag.why], rawSrc: [rawSrc.ok, rawSrc.why], emptyCooked: [emptyCooked.ok, emptyCooked.why],
      eatRaw: [eatRaw.ok, eatRaw.why], eatSrc: [eatSrc.ok, eatSrc.why], eatEmpty: [eatEmpty.ok, eatEmpty.why], rawN: F.rawPortions()[25].super, cookedN: F.cookedTotals().super, hp: f.hp };
  }, { T0 });
  ok(Raw.rawFish[0] === false && Raw.rawFish[1] === 'raw' && Raw.stillOn, 'feed() refuses a raw stringer fish with why: raw, and the fish stays on the string');
  ok(Raw.rawFlag[1] === 'raw' && Raw.rawSrc[1] === 'raw', 'feed() refuses a raw flag or source: raw');
  ok(Raw.emptyCooked[0] === false && Raw.emptyCooked[1] === 'empty', 'feed() will not spend raw portions from the processed stack (cooked food is empty)');
  ok(Raw.eatRaw[1] === 'raw' && Raw.eatSrc[1] === 'raw' && Raw.eatEmpty[1] === 'empty' && Raw.hp === 500, 'eat() refuses raw (why: raw) and will not eat uncooked portions; HP unchanged');

  // ---- cook(): the Cooking-skill hook. Raw fish / raw portions become cooked; yield is 1 at every cooking level (placeholder).
  const Ck = await p.evaluate(({ T0 }) => {
    const F = FishFood, K = FISH_FOOD.COOK;
    // cook the Colossal Super still on the stringer
    const q = F.st().stringer.find((x) => x.sp === 'gleamscale' && x.g === 'colossal');
    const a = F.cook(q.id, { level: 1 }), cookedA = F.cooked(), rawA = F.rawPortions(), gone = !F.st().stringer.some((x) => x.id === q.id);
    // cook already-processed raw Super portions (16 leftover from Process all)
    const beforeRaw = rawA[25].super, b = F.cook({ rarity: 'super', n: 6 }, { level: 40 }), cookedB = F.cooked(), rawB = F.rawPortions();
    // yield does not change with cooking level (placeholder)
    const y1 = F.cookYield(1), y40 = F.cookYield(40), same = (y1 === y40 && y1 === K.YIELD);
    return { table: K.PORTIONS, y1, y40, same, a: [a.ok, a.fish, a.cooked, a.got[25].super, a.level, a.yield], cookedA, gone, b: [b.ok, b.raw, b.cooked, b.level], cookedB, rawB, beforeRaw };
  }, { T0 });
  ok(Ck.table.small === 1 && Ck.table.medium === 2 && Ck.table.large === 4 && Ck.table.trophy === 7 && Ck.table.colossal === 10, 'COOK table maps raw grade to cooked portions 1/2/4/7/10');
  ok(Ck.same && Ck.y1 === 1, 'cooking level is a placeholder: yield stays 1 at level 1 and 40');
  ok(Ck.a[0] && Ck.a[1] === 1 && Ck.a[2] === 10 && Ck.a[3] === 10 && Ck.gone && Ck.cookedA[25].super === 10, 'cooking a Colossal Super fish yields 10 cooked Super portions and takes it off the stringer ' + JSON.stringify(Ck.a));
  ok(Ck.b[0] && Ck.b[1] === 6 && Ck.b[2] === 6 && Ck.cookedB[25].super === 16 && Ck.rawB[25].super === Ck.beforeRaw - 6, 'cook({ rarity, n }) turns 6 raw Super portions into 6 cooked, leaving the rest raw ' + JSON.stringify(Ck.b));

  // ---- feeding cooked food: one item, daily cap on the Chicago day, Sweet Tooth before the cap, backpack then vault then the cooked book
  const Fd = await p.evaluate(({ T0, LATE, NEXT, u1, u2 }) => {
    const F = FishFood;
    if (typeof BeastBond !== 'undefined') { for (const q of Beasts.owned()) { q.bond = 0; delete q.feed; } } S.fishFood.fed = {}; S.fishFood.bondXp = {};
    const st = F.st(); st.cooked = { 1: { common: 20000, rare: 0, super: 0 }, 15: { common: 0, rare: 10, super: 0 }, 25: { common: 0, rare: 0, super: 5 } }; st.raw = {};
    if (typeof Craft !== 'undefined') { Craft.add('bag', 'food:lv1_common', -Craft.get('bag', 'food:lv1_common')); Craft.add('vault', 'food:lv1_common', -Craft.get('vault', 'food:lv1_common')); Craft.add('bag', 'food:lv1_common', 4); }
    const o = { wired: typeof BeastBond !== 'undefined' && !!BeastBond.feed };
    o.day = [F.dayKey(T0), F.dayKey(LATE), F.dayKey(NEXT), F.dayKey(Date.parse('2026-12-05T05:59:00Z')), F.dayKey(Date.parse('2026-12-05T06:01:00Z'))];
    const g1 = F.feed(u1, { rarity: 'common', n: 25, now: T0 }); o.first = [g1.spent, g1.xp, g1.tier, F.cooked()[1].common, typeof Craft !== 'undefined' ? Craft.get('bag', 'food:lv1_common') : -1];
    const g2 = F.feed(u1, { rarity: 'super', n: 1, now: T0 }); o.super = [g2.spent, g2.xp, g2.tier];
    o.today = F.fedToday(u1, T0);
    const up = F.feedUpToCap(u1, { rarity: 'common', now: T0 }); o.upto = [up.xp, up.spent, up.why, F.room(u1, T0), F.cooked()[1].common];
    const over = F.feed(u1, { rarity: 'common', now: T0 }); o.over = [over.ok, over.why, F.cooked()[1].common];
    o.otherBeast = F.feed(u2, { rarity: 'rare', n: 3, now: T0 }).xp;
    o.same = F.room(u1, LATE); o.next = F.room(u1, NEXT);
    o.bond = [F.bondXp(u1), F.bondXp(u2)];
    o.noBeast = F.feed(99999, { rarity: 'common' }).why;
    const q3 = { sp: 'pipwing', r: 'common', w: 1, g: 'small', t: 0.1, L: 1, m: 'active', at: 1 }; F.catchFish(q3);
    const rf3 = F.feed(u2, { fish: q3.id, now: T0 }); o.stillRaw = [rf3.ok, rf3.why, F.st().stringer.some((x) => x.id === q3.id)];
    return o;
  }, { T0, LATE, NEXT, u1: Raw.u1, u2: Raw.u2 });
  ok(JSON.stringify(Fd.day) === JSON.stringify(['2026-12-04', '2026-12-04', '2026-12-05', '2026-12-04', '2026-12-05']), 'the feed day is the America/Chicago calendar day, rolling at local midnight ' + Fd.day.join(' '));
  ok(Fd.first[0] === 25 && Fd.first[1] === 25 && Fd.first[2] === 1 && Fd.first[3] === 20000 - 21 && Fd.first[4] === 0, 'asking for 25 Dock Fry Common spends 25 items (25 Bond XP), no gulp; backpack items go first (4 from the bag, 21 from the book) ' + JSON.stringify(Fd.first));
  ok(Fd.super[0] === 1 && Fd.super[1] === 20 && Fd.super[2] === 25 && Fd.today === 45, 'one Gleam Steak Super = 20 Bond XP; today is 25 + 20');
  ok(Fd.upto[0] === 9955 && Fd.upto[1] === 9955 && Fd.upto[2] === 'cap' && Fd.upto[3] === 0 && Fd.upto[4] === 20000 - 21 - 9955, 'Feed up to cap spends 9,955 more Dock Fry Common to hit 10,000 XP and stops; leftovers stay ' + JSON.stringify(Fd.upto));
  ok(Fd.over[0] === false && Fd.over[1] === 'cap' && Fd.over[2] === 20000 - 21 - 9955, 'past the daily cap nothing is eaten and no cooked food is spent');
  ok(Fd.otherBeast === 18 && Fd.same === 0 && Fd.next === 10000, 'each beast has its own cap; 23:59 CST is the same day, 00:01 CST is fresh ' + JSON.stringify([Fd.otherBeast, Fd.same, Fd.next]));
  ok(Fd.bond[0] === 10000 && Fd.bond[1] === 18, 'Bond XP lands on the beast (BeastBond if present, otherwise the local ledger) ' + Fd.bond + ' wired=' + Fd.wired);
  ok(Fd.stillRaw[0] === false && Fd.stillRaw[1] === 'raw' && Fd.stillRaw[2] === true && Fd.noBeast === 'no-beast', 'a raw fish is still refused after cooking exists; an unknown beast is refused');

  // Sweet Tooth multiplies food XP first and the cap clips after it
  const Sw = await p.evaluate(({ T0, u1 }) => { const F = FishFood, real = typeof BeastTree !== 'undefined' ? BeastTree.rank : null; BeastTree.rank = (id) => (id === 'sweet_tooth' ? 3 : 0);
    try {
      if (typeof BeastBond !== 'undefined') { const q = Beasts.get(u1); q.bond = 0; delete q.feed; } S.fishFood.fed = {}; S.fishFood.bondXp = {};
      if (typeof Craft !== 'undefined') { Craft.add('bag', 'food:lv1_common', -Craft.get('bag', 'food:lv1_common')); Craft.add('vault', 'food:lv1_common', -Craft.get('vault', 'food:lv1_common')); }
      S.fishFood.cooked = { 1: { common: 20000, rare: 0, super: 0 } }; const per = F.xpPer(1, 'common');
      const a = F.feed(u1, { rarity: 'common', n: 1, now: T0 }), b = F.feedUpToCap(u1, { rarity: 'common', now: T0 });
      return { per, a: a.xp, spentA: a.spent, spentB: b.spent, tot: a.xp + b.xp, room: F.room(u1, T0), left: F.cooked()[1].common }; 
    } finally { BeastTree.rank = real; } }, { T0, u1: Raw.u1 });
  ok(Math.abs(Sw.per - 1.3) < 1e-9 && Math.abs(Sw.a - 1.3) < 1e-9 && Sw.spentA === 1 && Sw.spentB === 7691 && Math.abs(Sw.tot - 9999.6) < 1e-9 && Math.abs(Sw.room - 0.4) < 1e-9, 'Sweet Tooth rank 3 = +30% (a Dock Fry Common is 1.3 XP, not floored); 7,692 items fill the cap and 0.4 XP of room is left unfilled ' + JSON.stringify(Sw));

  // ---- combat meals: cooked portions only, a tier's FLAT HP by rarity (no % of max HP, no fight cap), best tier first unless a tier is named, a cooldown
  const E = await p.evaluate(() => { const F = FishFood; S.fishFood.cooked = { 1: { common: 10, rare: 0, super: 0 }, 5: { common: 10, rare: 0, super: 0 }, 15: { common: 0, rare: 10, super: 0 }, 25: { common: 0, rare: 0, super: 10 }, 300: { common: 0, rare: 0, super: 10 } }; S.fishFood.raw = { 1: { common: 10, rare: 10, super: 10 } }; F.resetEat();
    const mk = (hp) => Combat.newFight({ hp: hp || 1000 }); const o = {};
    let f = mk(); f.hp = 500; const c = F.eat(f, 'common', { now: 100 }); o.c = [c.ok, c.healed, f.hp, c.tier];
    f = mk(); f.hp = 500; F.resetEat(); const c1 = F.eat(f, 'common', { tier: 1, now: 150 }); o.c1 = [c1.ok, c1.healed, c1.tier];
    f = mk(); f.hp = 500; F.resetEat(); const r = F.eat(f, 'rare', { now: 200 }); o.r = [r.ok, r.healed, r.tier];
    f = mk(); f.hp = 500; F.resetEat(); const s = F.eat(f, 'super', { tier: 25, now: 300 }); o.s = [s.ok, s.healed, f.healed, f.cap];
    // flat HP does not scale with max HP, and nothing about it is capped per fight: three Lv 300 Super meals (100 HP each) heal 300 against a 150 cap
    const small = mk(200); small.hp = 20; F.resetEat(); const sm = F.eat(small, 'common', { tier: 5, now: 320 }); const big = mk(5000); big.hp = 20; F.resetEat(); const bg = F.eat(big, 'common', { tier: 5, now: 330 }); o.flat = [sm.healed, bg.healed];
    f = mk(); f.hp = 100; F.resetEat(); const m1 = F.eat(f, 'super', { tier: 300, now: 340 }), m2 = F.eat(f, 'super', { tier: 300, now: 344 }), m3 = F.eat(f, 'super', { tier: 300, now: 348 }); o.nocap = [m1.healed, m2.healed, m3.healed, f.hp, f.healed, f.cap, m3.ok];
    f = mk(); f.hp = 995; F.resetEat(); o.top = F.eat(f, 'super', { tier: 300, now: 360 }).healed; // never past max HP
    f = mk(); f.hp = 100; F.resetEat(); F.eat(f, 'common', { tier: 5, now: 365 }); const lifeA = Combat.fightHeal(f, 500, 'lifesteal'); o.lifeCap = [lifeA, f.healed, f.cap]; // food did not use up the lifesteal cap
    f = mk(); f.hp = 500; F.resetEat(); F.eat(f, 'common', { tier: 5, now: 400 }); const cd = F.eat(f, 'common', { tier: 5, now: 401 }); const cd2 = F.eat(f, 'common', { tier: 5, now: 404 }); o.cd = [cd.ok, cd.why, cd2.ok, f.hp - 500];
    f = mk(); f.hp = 500; F.resetEat(); F.eat(f, 'common', { now: 500 }); F.eat(f, 'rare', { now: 504 }); F.eat(f, 'rare', { now: 508 }); F.eat(f, 'rare', { now: 512 }); o.chain = [f.hp - 500, Object.values(F.cooked()).reduce((a, e) => a + e.rare, 0)];
    { let n = 3; const pool = { have: () => n, take: () => (n > 0 ? (n--, true) : false) }; f = mk(); f.hp = 500; F.resetEat(); const q1 = F.eat(f, 'rare', { tier: 20, pool, now: 620 }), q2 = F.eat(f, 'rare', { pool, now: 630 }); o.pool = [q1.ok, q1.healed, q1.from, n, q2.ok, q2.why]; }
    { const real = typeof BeastTree !== 'undefined' ? BeastTree.rank : null; BeastTree.rank = (id) => (id === 'full_belly' ? 3 : 0); try { f = mk(); f.hp = 500; F.resetEat(); o.belly = F.eat(f, 'rare', { tier: 15, now: 640 }).healed; } finally { BeastTree.rank = real; } }
    f = mk(); F.resetEat(); o.full = F.eat(f, 'rare', { now: 600 }).why; o.noTier = (() => { f = mk(); f.hp = 500; F.resetEat(); const x = F.eat(f, 'rare', { tier: 20, now: 610 }); return [x.ok, x.why]; })();
    S.fishFood.cooked = {}; f = mk(); f.hp = 500; F.resetEat();
    o.empty = F.eat(f, 'common', { now: 700 }).why; o.rawStill = F.eat(f, 'common', { raw: true, now: 710 }).why; o.leftRaw = F.rawPortions()[1].common; o.cooked = F.cookedTotals().common;
    return o; });
  ok(E.c[0] && E.c[1] === 3 && E.c[2] === 503 && E.c[3] === 5 && E.c1[1] === 2 && E.c1[2] === 1 && E.r[1] === 6 && E.r[2] === 15 && E.s[1] === 12, 'a cooked meal heals its tier\'s flat HP: Common best tier 5 = 3 (tier 1 named = 2), Rare Lv 15 = 6, Super Lv 25 = 12 ' + JSON.stringify([E.c, E.c1, E.r, E.s]));
  ok(E.flat[0] === 3 && E.flat[1] === 3, 'the same meal heals the same HP at 200 max HP and at 5000 max HP (no percentage) ' + JSON.stringify(E.flat));
  ok(E.nocap[0] === 100 && E.nocap[1] === 100 && E.nocap[2] === 100 && E.nocap[3] === 400 && E.nocap[4] === 0 && E.nocap[5] === 150 && E.nocap[6] && E.top === 5, 'no per-fight cap on food: three 100 HP meals heal 300 against a 150 cap, food leaves the fight\'s healed counter alone, and a meal never heals past max HP ' + JSON.stringify([E.nocap, E.top]));
  ok(E.pool[0] && E.pool[1] === 8 && E.pool[2] === 'pool' && E.pool[3] === 2 && E.pool[4] === false && E.pool[5] === 'bad', 'an outside pool (the tethered vault meals) is eaten by tier: a Lv 20 Rare heals 8 and takes one from the pool, not from the pouch; a pool meal with no tier is refused ' + JSON.stringify(E.pool));
  ok(E.belly === 6 + 3, 'Full Belly adds flat HP per meal per rank (rank 3: a 6 HP Rare meal heals 9), no percentage ' + E.belly);
  ok(E.lifeCap[0] === 150 && E.lifeCap[1] === 150, 'Combat\'s 15% cap on lifesteal is unchanged, and eating does not use it up ' + JSON.stringify(E.lifeCap));
  ok(E.cd[0] === false && E.cd[1] === 'cooldown' && E.cd[2] === true && E.cd[3] === 6, 'the eat cooldown blocks chain-eating (3 s) ' + JSON.stringify(E.cd));
  ok(E.chain[0] === 3 + 6 + 6 + 6 && E.chain[1] === 6 && E.noTier[0] === false && E.noTier[1] === 'empty', 'chained meals add up (3 + 6 + 6 + 6 = 21 HP), spend one portion each (10 Rare - 1 - 3 left 6), and a tier she holds none of is empty ' + JSON.stringify([E.chain, E.noTier]));
  ok(E.full === 'full' && E.empty === 'empty' && E.rawStill === 'raw' && E.leftRaw === 10 && E.cooked === 0, 'no meal at full HP; an empty cooked food cannot fall back to raw portions; eat({ raw: true }) is refused');

  // ---- save round trip (raw + cooked stacks, stringer, records)
  const Rt = await p.evaluate(() => { const F = FishFood; S.fishFood.stringer = []; S.fishFood.raw = { 1: { common: 4, rare: 0, super: 0 } }; S.fishFood.cooked = { 10: { common: 0, rare: 2, super: 0 }, 15: { common: 0, rare: 0, super: 1 } };
    F.catchFish({ sp: 'veilfin', r: 'common', w: 1.4, g: 'medium', t: 0.5, L: 3, m: 'active', at: 5 }); save();
    const raw = JSON.parse(localStorage.getItem(CONFIG.saveKey)), j = JSON.parse(JSON.stringify(raw.fishFood));
    S.fishFood = JSON.parse(JSON.stringify(j)); const m = F.migrate();
    return { has: !!raw.fishFood, n: raw.fishFood.stringer.length, rec: !!raw.fishFood.rec.veilfin, kept: m.stringer.length, nextId: m.nextId > 0, same: JSON.stringify(m.rec) === JSON.stringify(j.rec),
      raw: m.raw[1].common, cooked: m.cooked[15].super, tiers: Object.keys(m.cooked).join(','), noPouch: m.pouch == null }; });
  ok(Rt.has && Rt.n === 1 && Rt.rec && Rt.kept === 1 && Rt.nextId && Rt.same && Rt.raw === 4 && Rt.cooked === 1 && Rt.tiers === '10,15' && Rt.noPouch, 'S.fishFood is saved (raw + cooked + stringer) and survives a reload migrate ' + JSON.stringify(Rt));

  // ---- saves from before food tiers (v1: portions by rarity alone) move to a tier; nothing is lost or made better
  const Mg = await p.evaluate(() => { const F = FishFood, keep = JSON.stringify(S.fishFood), o = {};
    S.fishFood = { v: 1, stringer: [], raw: { common: 7, rare: 3, super: 2 }, cooked: { common: 12, rare: 5, super: 1 }, rec: {}, seen: {}, fed: {}, bondXp: {}, nextId: 1 };
    const m = F.migrate(); o.v = m.v; o.cooked = JSON.parse(JSON.stringify(m.cooked)); o.raw = JSON.parse(JSON.stringify(m.raw)); o.tot = F.cookedTotals();
    const hp = (b) => { let x = 0; for (const k of Object.keys(b)) for (const r of ['common', 'rare', 'super']) x += b[k][r] * F.hpOf(+k, r); return x; }; o.hp = hp(m.cooked);
    S.fishFood = { v: 1, stringer: [], pouch: { common: 3, rare: 1, super: 0 }, rec: {}, seen: {}, fed: {}, bondXp: {}, nextId: 1 }; const m2 = F.migrate(); o.pouch = [JSON.stringify(m2.raw), JSON.stringify(m2.cooked), m2.pouch == null];
    S.fishFood = JSON.parse(keep); F.migrate(); o.again = JSON.stringify(F.st().cooked) === JSON.stringify(JSON.parse(keep).cooked);
    // junk in a v2 book is dropped (unknown tier, negative or fractional counts)
    S.fishFood = { v: 2, stringer: [], raw: { 7: { common: 5 }, 5: { common: -3, rare: 2.9 } }, cooked: { x: { common: 1 }, 1: { common: 'a' } }, rec: {}, seen: {}, fed: {}, bondXp: {}, nextId: 1 }; const m3 = F.migrate(); o.junk = [JSON.stringify(m3.raw), JSON.stringify(m3.cooked)];
    S.fishFood = JSON.parse(keep); F.migrate(); return o; });
  ok(Mg.v === 2 && Mg.cooked[1].common === 12 && Mg.cooked[10].rare === 5 && Mg.cooked[15].super === 1 && Mg.raw[1].common === 7 && Mg.raw[10].rare === 3 && Mg.raw[15].super === 2 && Mg.tot.common === 12 && Mg.tot.rare === 5 && Mg.tot.super === 1,
    'a v1 save\'s portions map to the LOWEST tier with a fish of that rarity (Common -> Lv 1, Rare -> Lv 10, Super -> Lv 15), counts kept ' + JSON.stringify([Mg.cooked, Mg.raw]));
  ok(Mg.hp === 12 * 2 + 5 * 5 + 8 && Mg.pouch[0] === '{"1":{"common":3,"rare":0,"super":0},"10":{"common":0,"rare":1,"super":0}}' && Mg.pouch[1] === '{}' && Mg.pouch[2] && Mg.again && Mg.junk[0] === '{"5":{"common":0,"rare":2,"super":0}}' && Mg.junk[1] === '{}',
    'the migrated food heals no more than before (57 HP at the lowest tiers), a pre-cook pouch is still RAW, migrating twice changes nothing, junk is dropped ' + JSON.stringify(Mg.junk));

  // ---- no player-visible UI in a normal session (placeholder Stringer is out of the build)
  const Ui = await p.evaluate(() => {
    const btn = !!document.querySelector('[data-ffx], .ffSheet, .ffPouch, .ffRow, [data-k=fish-stringer]');
    const label = /Fishing Stringer|Food Pouch/.test(document.body.innerText || '');
    const modal = typeof ui !== 'undefined' && ui.modal === 'fish-stringer';
    return { defined: typeof FishStringer !== 'undefined', btn, label, modal, src: !!(document.documentElement.innerHTML || '').includes('fish_stringer_ui') };
  });
  ok(!Ui.defined && !Ui.btn && !Ui.label && !Ui.modal, 'FishStringer is not in the build: no button, no sheet, no menu in a normal session ' + JSON.stringify(Ui));

  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close();
  process.exit(fails ? 1 : 0);
})();
