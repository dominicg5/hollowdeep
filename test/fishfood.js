// Fish weight, food and the Fishing Stringer v3 (fish_size_food_v3.md): the weight roll (Fishing level shifts it, ceiling at 40), grade -> portions (same for every species),
// rarity -> potency, the unlimited stringer + records, raw vs cooked (only cooked can be eaten or fed; cook() is the Cooking-skill hook), feeding a beast (10-portion gulp, 500 Bond XP daily cap on the Chicago day, Sweet Tooth before the cap),
// combat meals (cooked portions only, the 15% fight cap, cooldown), and save round trip. The placeholder Stringer UI is out of the build. Waits on game state, never fixed delays.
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
    return { total: C.FISH.length, n, grades: C.GRADES.map((g) => [g.id, g.below, g.portions]), rar: C.RARITY_ORDER.map((r) => [C.RARITY[r].bond, C.RARITY[r].heal]), sites: Object.values(C.SITES).map((s) => s.spot), gulp: C.GULP, cap: C.FEED_CAP_XP,
      badRange: C.FISH.filter((r) => !(r[4] < r[6] && r[5] >= r[4] && r[5] <= r[6])).length, siteMiss: C.FISH.filter((r) => !C.SITES[r[2]]).length }; });
  ok(D.total === 24 && D.n.common === 16 && D.n.rare === 5 && D.n.super === 3, 'data: 24 fish, 16 Common / 5 Rare / 3 Super Rare ' + JSON.stringify(D.n));
  ok(JSON.stringify(D.grades.map((g) => g[2])) === '[1,2,4,7,10]' && JSON.stringify(D.grades.map((g) => g[1]).slice(0, 4)) === '[0.4,0.75,0.95,0.99]', 'data: Small/Medium/Large/Trophy/Colossal = 1/2/4/7/10 portions at t 0.40 / 0.75 / 0.95 / 0.99');
  ok(JSON.stringify(D.rar) === '[[2,0.04],[6,0.08],[15,0.15]]' && D.gulp === 10 && D.cap === 500, 'data: potency 2/6/15 Bond XP and 4/8/15% heal per portion, gulp 10, daily feed cap 500');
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
  const A = await p.evaluate(() => { const F = FishFood, o = {}; for (const r of ['common', 'rare', 'super']) { const e = F.expected(1, r), e40 = F.expected(40, r); o[r] = [e.bond, e.heal, e.healUncapped, e40.bond]; }
    // per-species portions at t = same grade: a Colossal 2 lb Pipwing and a Colossal 240 lb Caldersun are both 10
    return { o, col: [F.portionsOf(F.gradeOf(0.995).id), F.weightAt('pipwing', 0.995), F.weightAt('caldersun', 0.995)], perHour: Math.round(F.expected(1, 'common').bond * 120) }; });
  ok(Math.abs(A.o.common[0] - 2.776) < 0.02 && Math.abs(A.o.rare[0] - 8.328) < 0.05 && Math.abs(A.o.super[0] - 20.82) < 0.1 && Math.abs(A.o.common[3] - 4.04) < 0.03 && Math.abs(A.o.rare[3] - 12.12) < 0.1 && Math.abs(A.o.super[3] - 30.30) < 0.2, 'Bond XP per catch matches the v2 check table (2.78 / 8.33 / 20.82 at Fishing 1; 4.04 / 12.12 / 30.30 at 40) ' + JSON.stringify(A.o));
  ok(Math.abs(A.o.common[2] * 100 - 5.55) < 0.05 && Math.abs(A.o.rare[2] * 100 - 11.1) < 0.1 && A.o.super[1] === 0.15 && Math.abs(A.o.super[2] * 100 - 20.82) < 0.1, 'heal per catch: 5.55% / 11.1% / Super capped to 15% (20.8% uncapped)');
  ok(A.col[0] === 10 && A.col[1] <= 2 && A.col[2] >= 200 && A.perHour === 333, 'a Colossal Pipwing and a Colossal Caldersun are both 10 portions (' + A.col[1] + ' lb vs ' + A.col[2] + ' lb); Twig Common Bond XP/h = 333');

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
  ok(P1.r1.super === 10 && P1.rawA.super === 10 && P1.cookedA.super === 0 && P1.gone, 'processing a 200 lb Colossal Super: 10 RAW Super portions, nothing cooked ' + JSON.stringify(P1.rawA));
  ok(P1.rawB.common === 3 && P1.rec === 200, 'a Medium (2) + a Small (1) Common = 3 raw Common portions; the 200 lb record stays after processing');
  const P2 = await p.evaluate(() => { const F = FishFood, before = F.count(), r = F.process('all'), c = F.count(); return { before, got: r.got, c, raw: F.rawPortions(), cooked: F.cooked(), fish: r.fish }; });
  ok(P2.c === 0 && P2.fish === P2.before && P2.raw.rare === 4 && P2.raw.super === 16 && P2.raw.common > 600 && P2.cooked.common === 0 && P2.cooked.super === 0, 'Process all empties the stringer into raw stacks; the cooked pouch stays empty ' + JSON.stringify({ raw: P2.raw, cooked: P2.cooked }));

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
      eatRaw: [eatRaw.ok, eatRaw.why], eatSrc: [eatSrc.ok, eatSrc.why], eatEmpty: [eatEmpty.ok, eatEmpty.why], rawN: F.rawPortions().super, cookedN: F.cooked().super, hp: f.hp };
  }, { T0 });
  ok(Raw.rawFish[0] === false && Raw.rawFish[1] === 'raw' && Raw.stillOn, 'feed() refuses a raw stringer fish with why: raw, and the fish stays on the string');
  ok(Raw.rawFlag[1] === 'raw' && Raw.rawSrc[1] === 'raw', 'feed() refuses a raw flag or source: raw');
  ok(Raw.emptyCooked[0] === false && Raw.emptyCooked[1] === 'empty', 'feed() will not spend raw portions from the processed stack (cooked pouch is empty)');
  ok(Raw.eatRaw[1] === 'raw' && Raw.eatSrc[1] === 'raw' && Raw.eatEmpty[1] === 'empty' && Raw.hp === 500, 'eat() refuses raw (why: raw) and will not eat uncooked portions; HP unchanged');

  // ---- cook(): the Cooking-skill hook. Raw fish / raw portions become cooked; yield is 1 at every cooking level (placeholder).
  const Ck = await p.evaluate(({ T0 }) => {
    const F = FishFood, K = FISH_FOOD.COOK;
    // cook the Colossal Super still on the stringer
    const q = F.st().stringer.find((x) => x.sp === 'gleamscale' && x.g === 'colossal');
    const a = F.cook(q.id, { level: 1 }), cookedA = F.cooked(), rawA = F.rawPortions(), gone = !F.st().stringer.some((x) => x.id === q.id);
    // cook already-processed raw Super portions (16 leftover from Process all)
    const beforeRaw = rawA.super, b = F.cook({ rarity: 'super', n: 6 }, { level: 40 }), cookedB = F.cooked(), rawB = F.rawPortions();
    // yield does not change with cooking level (placeholder)
    const y1 = F.cookYield(1), y40 = F.cookYield(40), same = (y1 === y40 && y1 === K.YIELD);
    return { table: K.PORTIONS, y1, y40, same, a: [a.ok, a.fish, a.cooked, a.got.super, a.level, a.yield], cookedA, gone, b: [b.ok, b.raw, b.cooked, b.level], cookedB, rawB, beforeRaw };
  }, { T0 });
  ok(Ck.table.small === 1 && Ck.table.medium === 2 && Ck.table.large === 4 && Ck.table.trophy === 7 && Ck.table.colossal === 10, 'COOK table maps raw grade to cooked portions 1/2/4/7/10');
  ok(Ck.same && Ck.y1 === 1, 'cooking level is a placeholder: yield stays 1 at level 1 and 40');
  ok(Ck.a[0] && Ck.a[1] === 1 && Ck.a[2] === 10 && Ck.a[3] === 10 && Ck.gone && Ck.cookedA.super === 10, 'cooking a Colossal Super fish yields 10 cooked Super portions and takes it off the stringer ' + JSON.stringify(Ck.a));
  ok(Ck.b[0] && Ck.b[1] === 6 && Ck.b[2] === 6 && Ck.cookedB.super === 16 && Ck.rawB.super === Ck.beforeRaw - 6, 'cook({ rarity, n }) turns 6 raw Super portions into 6 cooked, leaving the rest raw ' + JSON.stringify(Ck.b));

  // ---- feeding cooked food: gulp cap, daily cap on the Chicago day, Sweet Tooth before the cap
  const Fd = await p.evaluate(({ T0, LATE, NEXT, u1, u2 }) => {
    const F = FishFood;
    if (typeof BeastBond !== 'undefined') { for (const q of Beasts.owned()) { q.bond = 0; delete q.feed; } } S.fishFood.fed = {}; S.fishFood.bondXp = {};
    const st = F.st(); st.cooked = { common: 400, rare: 100, super: 40 }; st.raw = { common: 0, rare: 0, super: 0 };
    const o = { wired: typeof BeastBond !== 'undefined' && !!BeastBond.feed };
    o.day = [F.dayKey(T0), F.dayKey(LATE), F.dayKey(NEXT), F.dayKey(Date.parse('2026-12-05T05:59:00Z')), F.dayKey(Date.parse('2026-12-05T06:01:00Z'))];
    const g1 = F.feed(u1, { rarity: 'common', n: 25, now: T0 }); o.gulp = [g1.spent, g1.xp, F.cooked().common];
    const g2 = F.feed(u1, { rarity: 'super', now: T0 }); o.super = [g2.spent, g2.xp];
    o.today = F.fedToday(u1, T0);
    const up = F.feedUpToCap(u1, { rarity: 'common', now: T0 }); o.upto = [up.xp, up.spent, up.gulps, up.why, F.room(u1, T0), F.cooked().common];
    const over = F.feed(u1, { rarity: 'common', now: T0 }); o.over = [over.ok, over.why, F.cooked().common];
    o.otherBeast = F.feed(u2, { rarity: 'rare', n: 3, now: T0 }).xp;
    o.same = F.room(u1, LATE); o.next = F.room(u1, NEXT);
    o.bond = [F.bondXp(u1), F.bondXp(u2)];
    o.noBeast = F.feed(99999, { rarity: 'common' }).why;
    // a raw fish is still refused even when the beast has room
    const q3 = { sp: 'pipwing', r: 'common', w: 1, g: 'small', t: 0.1, L: 1, m: 'active', at: 1 }; F.catchFish(q3);
    const rf3 = F.feed(u2, { fish: q3.id, now: T0 }); o.stillRaw = [rf3.ok, rf3.why, F.st().stringer.some((x) => x.id === q3.id)];
    return o;
  }, { T0, LATE, NEXT, u1: Raw.u1, u2: Raw.u2 });
  ok(JSON.stringify(Fd.day) === JSON.stringify(['2026-12-04', '2026-12-04', '2026-12-05', '2026-12-04', '2026-12-05']), 'the feed day is the America/Chicago calendar day, rolling at local midnight ' + Fd.day.join(' '));
  ok(Fd.gulp[0] === 10 && Fd.gulp[1] === 20 && Fd.gulp[2] === 390, 'asking for 25 cooked Common portions spends one gulp of 10 (20 Bond XP); the rest stays in the cooked pouch ' + JSON.stringify(Fd.gulp));
  ok(Fd.super[0] === 10 && Fd.super[1] === 150 && Fd.today === 170, 'a gulp of 10 cooked Super portions = 150 Bond XP (30% of the cap)');
  ok(Fd.upto[0] === 330 && Fd.upto[1] === 165 && Fd.upto[3] === 'cap' && Fd.upto[4] === 0 && Fd.upto[5] === 390 - 165, 'Feed up to cap burns exactly 165 more cooked Common portions to hit 500 XP and stops ' + JSON.stringify(Fd.upto));
  ok(Fd.over[0] === false && Fd.over[1] === 'cap' && Fd.over[2] === 225, 'past the daily cap nothing is eaten and no cooked portion is spent');
  ok(Fd.otherBeast === 18 && Fd.same === 0 && Fd.next === 500, 'each beast has its own cap; 23:59 CST is the same day, 00:01 CST is fresh ' + JSON.stringify([Fd.otherBeast, Fd.same, Fd.next]));
  ok(Fd.bond[0] === 500 && Fd.bond[1] === 18, 'Bond XP lands on the beast (BeastBond if present, otherwise the local ledger) ' + Fd.bond + ' wired=' + Fd.wired);
  ok(Fd.stillRaw[0] === false && Fd.stillRaw[1] === 'raw' && Fd.stillRaw[2] === true && Fd.noBeast === 'no-beast', 'a raw fish is still refused after cooking exists; an unknown beast is refused');

  // Sweet Tooth multiplies food XP first and the cap clips after it
  const Sw = await p.evaluate(({ T0, u1 }) => { const F = FishFood, real = typeof BeastTree !== 'undefined' ? BeastTree.rank : null; BeastTree.rank = (id) => (id === 'sweet_tooth' ? 3 : 0);
    try {
      if (typeof BeastBond !== 'undefined') { const q = Beasts.get(u1); q.bond = 0; delete q.feed; } S.fishFood.fed = {}; S.fishFood.bondXp = {};
      S.fishFood.cooked = { common: 0, rare: 0, super: 40 }; const per = F.xpPer('super');
      const a = F.feed(u1, { rarity: 'super', now: T0 }), b = F.feed(u1, { rarity: 'super', now: T0 }), c = F.feed(u1, { rarity: 'super', now: T0 }), d = F.feed(u1, { rarity: 'super', now: T0 });
      return { per, a: a.xp, spent: [a.spent, b.spent, c.spent], tot: a.xp + b.xp + c.xp + (d.xp || 0), room: F.room(u1, T0), dOk: d.ok };
    } finally { BeastTree.rank = real; } }, { T0, u1: Raw.u1 });
  ok(Math.abs(Sw.per - 19.5) < 0.01 && Sw.a === 195 && Sw.tot === 500 && Sw.room === 0 && Sw.spent[2] === 6, 'Sweet Tooth rank 3 = +30% (19.5 XP per Super portion, 195 a gulp), then the 500 cap clips the third gulp (110 XP, 6 portions) ' + JSON.stringify(Sw));

  // ---- combat meals: cooked portions only, 4 / 8 / 15% of max HP, the 15% fight cap, a cooldown
  const E = await p.evaluate(() => { const F = FishFood; S.fishFood.cooked = { common: 10, rare: 10, super: 10 }; S.fishFood.raw = { common: 10, rare: 10, super: 10 }; F.resetEat();
    const mk = () => Combat.newFight({ hp: 1000 }); const o = {};
    let f = mk(); f.hp = 500; const c = F.eat(f, 'common', { now: 100 }); o.c = [c.ok, c.healed, f.hp];
    f = mk(); f.hp = 500; F.resetEat(); const r = F.eat(f, 'rare', { now: 200 }); o.r = [r.ok, r.healed];
    f = mk(); f.hp = 500; F.resetEat(); const s = F.eat(f, 'super', { now: 300 }); o.s = [s.ok, s.healed, f.healed, f.cap];
    const s2 = F.eat(f, 'super', { now: 310 }); o.s2 = [s2.ok, s2.why];
    f = mk(); f.hp = 500; F.resetEat(); F.eat(f, 'common', { now: 400 }); const cd = F.eat(f, 'common', { now: 401 }); const cd2 = F.eat(f, 'common', { now: 404 }); o.cd = [cd.ok, cd.why, cd2.ok, f.healed];
    f = mk(); f.hp = 500; F.resetEat(); F.eat(f, 'common', { now: 500 }); F.eat(f, 'rare', { now: 504 }); F.eat(f, 'rare', { now: 508 }); F.eat(f, 'rare', { now: 512 }); o.chain = [f.healed, f.cap];
    f = mk(); F.resetEat(); o.full = F.eat(f, 'rare', { now: 600 }).why;
    S.fishFood.cooked = { common: 0, rare: 0, super: 0 }; f = mk(); f.hp = 500; F.resetEat();
    o.empty = F.eat(f, 'common', { now: 700 }).why; o.rawStill = F.eat(f, 'common', { raw: true, now: 710 }).why; o.leftRaw = F.rawPortions().common; o.cooked = F.cooked().common;
    return o; });
  ok(E.c[0] && E.c[1] === 40 && E.c[2] === 540 && E.r[1] === 80 && E.s[1] === 150 && E.s[2] === 150 && E.s[3] === 150, 'a cooked Common / Rare / Super portion heals 4% / 8% / 15% of max HP (40 / 80 / 150 of 1000) ' + JSON.stringify([E.c, E.r, E.s]));
  ok(E.s2[0] === false && E.s2[1] === 'fight-cap' && E.chain[0] === 150, 'the 15% per-fight cap holds: one Super fills it, a second meal is refused, chained meals stop at 150 ' + JSON.stringify([E.s2, E.chain]));
  ok(E.cd[0] === false && E.cd[1] === 'cooldown' && E.cd[2] === true && E.cd[3] === 80, 'the eat cooldown blocks chain-eating (3 s) ' + JSON.stringify(E.cd));
  ok(E.full === 'full' && E.empty === 'empty' && E.rawStill === 'raw' && E.leftRaw === 10 && E.cooked === 0, 'no meal at full HP; an empty cooked pouch cannot fall back to raw portions; eat({ raw: true }) is refused');

  // ---- save round trip (raw + cooked stacks, stringer, records)
  const Rt = await p.evaluate(() => { const F = FishFood; S.fishFood.stringer = []; S.fishFood.raw = { common: 4, rare: 0, super: 0 }; S.fishFood.cooked = { common: 0, rare: 2, super: 1 };
    F.catchFish({ sp: 'veilfin', r: 'common', w: 1.4, g: 'medium', t: 0.5, L: 3, m: 'active', at: 5 }); save();
    const raw = JSON.parse(localStorage.getItem(CONFIG.saveKey)), j = JSON.parse(JSON.stringify(raw.fishFood));
    S.fishFood = JSON.parse(JSON.stringify(j)); const m = F.migrate();
    return { has: !!raw.fishFood, n: raw.fishFood.stringer.length, rec: !!raw.fishFood.rec.veilfin, kept: m.stringer.length, nextId: m.nextId > 0, same: JSON.stringify(m.rec) === JSON.stringify(j.rec),
      raw: m.raw.common, cooked: m.cooked.super, noPouch: m.pouch == null }; });
  ok(Rt.has && Rt.n === 1 && Rt.rec && Rt.kept === 1 && Rt.nextId && Rt.same && Rt.raw === 4 && Rt.cooked === 1 && Rt.noPouch, 'S.fishFood is saved (raw + cooked + stringer) and survives a reload migrate ' + JSON.stringify(Rt));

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
