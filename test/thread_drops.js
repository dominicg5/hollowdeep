// (Dominic via Art, 3 Dec 2026, drop_table_v1 approved) THREAD + BRAID DROPS: src/threads/drops_data.js (generated from drop_table_model.py) + src/threads/drops.js.
// The data table vs the spec and vs the model's own answers (test/fixtures/thread_drops_expected.json), the tier split by level band (A 1-7 / B 8-14 / C 15-21 / D 22-35; Rare from Lv 8,
// Epic from Lv 15; a tier with no open Thread falls one tier down), the 4 % active / 1 % idle Thread rate over large samples (bosses 5 % / 1.25 %), boss-only Braids
// (0.5 % / 0.12 %, never guaranteed), the favoured Threads (x8 / x5 / x3; Rare and Epic only from favourites), the offline batch settled statistically (no per-kill loop), and the real
// hooks: a map kill (active), idle combat (idle), IdleCombat.settle (offline) into the ThreadKit bag. Seeded / forced RNG, waits on game events (W.kills, hd:threaddrop, hd:threads,
// hd:idleaway), never on fixed delays. The measured rates are printed next to the spec ('MEASURED ...').
const { chromium } = require('playwright-core');
const fs = require('fs');
const URL = process.env.URL || 'http://localhost:8765/index.html';
const FIX = JSON.parse(fs.readFileSync(__dirname + '/fixtures/thread_drops_expected.json', 'utf8'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const z = (p, N, obs) => Math.abs(obs / N - p) / Math.sqrt(p * (1 - p) / N);     // how many standard errors an observed count is from a rate p
const pc = (x, d = 2) => (100 * x).toFixed(d) + '%';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const boot = async () => { await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 120000 }); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 200000 });
    await p.waitForFunction(() => { const bt = document.getElementById('hdBoot'); return !(bt && bt.classList.contains('on')); }, null, { timeout: 200000 }).catch(() => console.log('boot screen still up')); };
  await p.goto(URL); await boot();
  await p.evaluate(() => { window.setLv = (L) => { S.combat.xp = Math.ceil(Combat.xpTo(L)); }; window.fresh = () => { ThreadKit.dev.clear(); ThreadDrops.setRng(null); ThreadDrops.setOptional(false); }; });

  // A. the data table is the spec, and is the model's answer
  const A = await p.evaluate((fix) => { const D = THREAD_DROPS, TK = ThreadKit, o = {}; const items = TK.items().map((q) => q.id);
    o.rate = [D.RATE.regular.active, D.RATE.regular.idle, D.RATE.boss.active, D.RATE.boss.idle, D.BRAID.active, D.BRAID.idle];
    o.bands = D.BANDS.map((q) => [q.id, q.from, q.to, q.split.c, q.split.u, q.split.r, q.split.e].join(',')); o.boss = JSON.stringify(D.BOSS_SPLIT); o.open = JSON.stringify(D.OPEN); o.qty = JSON.stringify(D.QTY); o.mult = D.MULT.join();
    const cnt = { c: 0, u: 0, r: 0, e: 0 }; for (const t in D.TIER) cnt[D.TIER[t]]++; o.cnt = JSON.stringify(cnt); o.allKnown = Object.keys(D.TIER).every((t) => items.indexOf(t) >= 0) && Object.keys(D.TIER).length === 30;
    o.nCre = Object.keys(D.CREATURES).length; o.nBoss = Object.keys(D.BOSSES).length; o.favs = Object.values(D.CREATURES).every((c) => c.favs.length >= 2 && c.favs.length <= 3 && c.favs.every((f) => D.TIER[f]));
    o.bossBraids = Object.keys(D.BOSSES).map((id) => D.BOSSES[id].braids.map((br) => TK.item(br) && TK.item(br).kind).join()).join('|'); o.opt = D.OPTIONAL.slice().sort().join(); o.optOn = D.OPTIONAL_ON;
    const bands = Object.keys(D.CREATURES).map((id) => ThreadDrops.band(D.CREATURES[id].lv)).join(''); o.bandsUsed = [...new Set(bands)].sort().join('');
    // each Thread has at least one favouring source; every Rare and Epic has 2-5 (the doc, section 8 summary), core only
    const src = {}; for (const id in D.CREATURES) for (const f of D.CREATURES[id].favs) if (D.OPTIONAL.indexOf(f) < 0) (src[f] = src[f] || []).push(id); for (const id in D.BOSSES) for (const [f] of D.BOSSES[id].pool) if (D.OPTIONAL.indexOf(f) < 0) (src[f] = src[f] || []).push(id);
    o.noSrc = Object.keys(D.TIER).filter((t) => D.OPTIONAL.indexOf(t) < 0 && !src[t]); o.reSrc = Object.keys(D.TIER).filter((t) => 're'.indexOf(D.TIER[t]) >= 0 && D.OPTIONAL.indexOf(t) < 0 && (src[t].length < 2 || src[t].length > 5));
    // live levels = the table's (the map rows: WILD_SPAWNS.LEVEL, the golems' own rows)
    o.lvBad = Object.keys(D.CREATURES).concat(Object.keys(D.BOSSES)).filter((id) => { const t = (D.CREATURES[id] || D.BOSSES[id]).lv, live = WILD_SPAWNS.LEVEL[id] || (Creatures.get(id) && Creatures.get(id).level); return live !== t; }).map((id) => id + ':' + ((D.CREATURES[id] || D.BOSSES[id]).lv) + '/' + (WILD_SPAWNS.LEVEL[id] || (Creatures.get(id) || {}).level));
    // the model's own dist() per creature / boss
    let worst = 0, n = 0; for (const k of ['creatures', 'bosses']) for (const id in fix[k]) { const d = ThreadDrops.dist(id, fix[k][id].lv), e = fix[k][id].dist; for (const t of new Set(Object.keys(d).concat(Object.keys(e)))) worst = Math.max(worst, Math.abs((d[t] || 0) - (e[t] || 0))); n++; }
    o.worst = worst; o.n = n; o.optInPool = Object.keys(D.CREATURES).concat(Object.keys(D.BOSSES)).some((id) => D.OPTIONAL.some((t) => ThreadDrops.dist(id)[t] > 0));
    ThreadDrops.setOptional(true); o.optOnPool = D.OPTIONAL.every((t) => Object.keys(D.CREATURES).concat(Object.keys(D.BOSSES)).some((id) => ThreadDrops.dist(id)[t] > 0)); const dm = ThreadDrops.dist('obsidian_jackal'); o.optSum = Object.values(dm).reduce((a, c) => a + c, 0); ThreadDrops.setOptional(false); return o; }, FIX);
  console.log(JSON.stringify(A).slice(0, 700));
  ok(A.rate.join() === '0.04,0.01,0.05,0.0125,0.005,0.0012', 'rates: Thread 4 % active / 1 % idle, boss Thread 5 % / 1.25 %, boss Braid 0.5 % / 0.12 %');
  ok(A.bands.join('|') === 'A,1,7,0.86,0.14,0,0|B,8,14,0.768,0.22,0.012,0|C,15,21,0.657,0.31,0.025,0.008|D,22,35,0.615,0.338,0.035,0.012', 'the four level bands and their tier splits are the spec (A 1-7, B 8-14, C 15-21, D 22-35)');
  ok(A.boss === '{"c":0,"u":0.62,"r":0.3,"e":0.08}' && A.open === '{"c":1,"u":1,"r":8,"e":15}' && A.mult === '8,5,3', 'boss split U 62 / R 30 / E 8 (no Common), Rare opens at Lv 8, Epic at Lv 15, favourites x8 / x5 / x3');
  ok(A.qty === '{"c":[[1,0.8],[2,0.15],[3,0.05]],"u":[[1,0.9],[2,0.1]],"r":[[1,1]],"e":[[1,1]]}', 'copies per drop: Common x1/x2/x3 80/15/5, Uncommon x1/x2 90/10, Rare + Epic x1');
  ok(A.cnt === '{"c":9,"u":9,"r":8,"e":4}' && A.allKnown, '30 Threads: Common 9, Uncommon 9, Rare 8, Epic 4, every id is a real ThreadKit item');
  ok(A.nCre === 38 && A.nBoss === 3 && A.favs && A.bandsUsed === 'ABCD', '38 regular creatures (each with 2-3 favoured Threads, spread over all four bands) + 3 bosses');
  ok(A.bossBraids === 'braid,braid|braid,braid|braid,braid' && !A.noSrc.length && !A.reSrc.length, 'six boss Braids that exist as ThreadKit Braids; every Thread has a favouring source, every Rare / Epic has 2-5 ' + A.noSrc + A.reSrc);
  ok(A.opt === 'gold,iron,kindling,stride' && A.optOn === false && !A.optInPool && A.optOnPool, 'the four optional Threads (Stride, Kindling, Iron, Gold) are out of every pool by default, and drop once switched on');
  ok(!A.lvBad.length, 'every table level is the creature\'s live level on the map (WILD_SPAWNS.LEVEL / the golem rows) ' + A.lvBad.join(' '));
  ok(A.worst < 1e-9 && A.n === 41, `ThreadDrops.dist() equals the model's dist() / boss_dist() for all ${A.n} creatures + bosses (worst difference ${A.worst.toExponential(1)})`);

  // B. the tier split by band, sampled: a synthetic creature that favours a Common, a Rare and an Epic Thread, at a level in each band; the real creatures' fall-through
  const B = await p.evaluate(() => { fresh(); ThreadDrops.setRng(ThreadDrops.seeded(11)); const N = 200000, def = { lv: 1, favs: ['strength', 'parry', 'torque'] }, o = {};
    for (const [bn, lv] of [['A', 1], ['A7', 7], ['B8', 8], ['B', 11], ['B14', 14], ['C15', 15], ['C', 18], ['C21', 21], ['D22', 22], ['D', 30]]) { const t = { c: 0, u: 0, r: 0, e: 0 }; for (let i = 0; i < N; i++) t[ThreadDrops.pick('x', lv, def).tier]++; o[bn] = t; }
    // real creatures: Lodestone Horse (Lv 15, favours no Rare): its Rare mass falls to Uncommon; Ledge Lynx (Lv 19, no Epic favourite): Epic falls to Rare
    const real = (id, lv) => { const t = { c: 0, u: 0, r: 0, e: 0 }; for (let i = 0; i < N; i++) t[ThreadDrops.pick(id, lv).tier]++; return t; }; o.horse = real('lodestone_horse'); o.lynx = real('ledge_lynx'); o.N = N;
    o.exp = { horse: ThreadDrops.plan('lodestone_horse').steps.map((s) => [s.tier, s.p]), lynx: ThreadDrops.plan('ledge_lynx').steps.map((s) => [s.tier, s.p]) };
    // a Lv 7 creature with a Rare favourite never gives a Rare; a Lv 14 one never an Epic (levels, not just the band table)
    const lo = { c: 0, u: 0, r: 0, e: 0 }; for (let i = 0; i < 50000; i++) lo[ThreadDrops.pick('x', 7, def).tier]++; o.lv7 = lo; return o; });
  const SPLIT = { A: [86, 14, 0, 0], A7: [86, 14, 0, 0], B8: [76.8, 22, 1.2, 0], B: [76.8, 22, 1.2, 0], B14: [76.8, 22, 1.2, 0], C15: [65.7, 31, 2.5, 0.8], C: [65.7, 31, 2.5, 0.8], C21: [65.7, 31, 2.5, 0.8], D22: [61.5, 33.8, 3.5, 1.2], D: [61.5, 33.8, 3.5, 1.2] };
  for (const k of Object.keys(SPLIT)) { const t = B[k], e = SPLIT[k], n = B.N; let worst = 0, zero = true;
    ['c', 'u', 'r', 'e'].forEach((tr, i) => { const pp = e[i] / 100; if (pp === 0) { if (t[tr] !== 0) zero = false; } else worst = Math.max(worst, z(pp, n, t[tr])); });
    console.log(`MEASURED tier split ${k.padEnd(4)} C ${pc(t.c / n, 1)} U ${pc(t.u / n, 1)} R ${pc(t.r / n, 2)} E ${pc(t.e / n, 2)}   spec ${e.map((x) => x.toFixed(1)).join(' / ')}`);
    ok(zero && worst < 4.5, `band split at ${k}: sampled ${n} drops match the spec (worst ${worst.toFixed(1)} standard errors, closed tiers never drop)`); }
  { const h = B.exp.horse, l = B.exp.lynx, n = B.N; ok(!B.horse.r && Math.abs(B.horse.u / n - h.find((s) => s[0] === 'u')[1]) < 0.01 && B.horse.u / n > 0.33 && B.horse.u / n < 0.34 && B.horse.e / n > 0.0055 && B.horse.e / n < 0.0105, `no open Rare for Lodestone Horse (Lv 15): its Rare share falls one tier down to Uncommon (${pc(B.horse.u / n, 1)} U, ${pc(B.horse.r / n)} R, ${pc(B.horse.e / n)} E)`);
    ok(!B.lynx.e && B.lynx.r / n > 0.031 && B.lynx.r / n < 0.037, `no Epic favourite for Ledge Lynx (Lv 19): its 0.8 % Epic share falls to Rare (${pc(B.lynx.r / n)} R, 0 E)`); ok(!B.lv7.r && !B.lv7.e && B.lv7.u > 0, 'a Lv 7 creature that favours a Rare and an Epic Thread never drops either'); }

  // C. the rates over big samples, kill by kill (the drop roll only; nothing granted)
  const Cc = await p.evaluate(() => { fresh(); ThreadDrops.setRng(ThreadDrops.seeded(2026)); const N = 400000, o = { N, rows: [] };
    for (const [id, lv] of [['tin_golem', 5], ['ledge_lynx', 19], ['cinder_glyptodon', 28], ['lumen_mushroom', 1]]) for (const src of ['active', 'idle']) { let d = 0, br = 0; for (let i = 0; i < N; i++) { const r = ThreadDrops.rollKill(id, src, lv); if (r.thread) d++; if (r.braid) br++; } o.rows.push({ id, src, d, br }); }
    for (const id of ['heartwood_kirin', 'gleamhorn_unicorn', 'caldera_snail']) for (const src of ['active', 'idle']) { const th = {}, brs = {}; let d = 0, both = 0, any = 0; const tier = { c: 0, u: 0, r: 0, e: 0 };
      for (let i = 0; i < N; i++) { const r = ThreadDrops.rollKill(id, src); if (r.thread) { d++; tier[r.thread.tier]++; } if (r.braid) { brs[r.braid] = (brs[r.braid] || 0) + 1; any++; } if (r.thread && r.braid) both++; }
      o.rows.push({ id, src, d, brs, any, both, tier, boss: true }); }
    return o; });
  const rateOf = (boss, src) => (boss ? (src === 'active' ? 0.05 : 0.0125) : (src === 'active' ? 0.04 : 0.01));
  for (const r of Cc.rows) { const p0 = rateOf(r.boss, r.src), N = Cc.N, zz = z(p0, N, r.d); console.log(`MEASURED Thread ${r.boss ? 'boss   ' : 'regular'} ${r.id.padEnd(18)} ${r.src.padEnd(6)} ${pc(r.d / N, 3)} (${r.d} of ${N})   spec ${pc(p0, 2)}`);
    ok(zz < 4.5, `${r.id} ${r.src}: Thread rate ${pc(r.d / N, 3)} vs spec ${pc(p0, 2)} (${zz.toFixed(1)} standard errors over ${N} kills)`); }
  { const reg = Cc.rows.filter((r) => !r.boss); ok(reg.every((r) => r.br === 0), 'a regular creature never drops a Braid (' + reg.length + ' samples of ' + Cc.N + ' kills, 0 Braids)'); }
  for (const r of Cc.rows.filter((q) => q.boss)) { const pb = r.src === 'active' ? 0.005 : 0.0012, N = Cc.N, zz = z(pb, N, r.any), ks = Object.keys(r.brs); console.log(`MEASURED Braid boss    ${r.id.padEnd(18)} ${r.src.padEnd(6)} ${pc(r.any / N, 3)} (${r.any} of ${N})   spec ${pc(pb, 2)}; each ${ks.map((k) => k + ' ' + r.brs[k]).join(', ')}; both on one kill ${r.both}; boss tiers U ${pc(r.tier.u / r.d, 1)} R ${pc(r.tier.r / r.d, 1)} E ${pc(r.tier.e / r.d, 1)} C ${r.tier.c}`);
    ok(zz < 4.5 && ks.length === 2 && ks.every((k) => z(0.5, r.any, r.brs[k]) < 4.5), `${r.id} ${r.src}: Braid rate ${pc(r.any / N, 3)} vs spec ${pc(pb, 2)} (${zz.toFixed(1)} SE), split 50 / 50 between its two Braids`);
    ok(r.tier.c === 0 && z(0.62, r.d, r.tier.u) < 4.5 && z(0.3, r.d, r.tier.r) < 4.5 && z(0.08, r.d, r.tier.e) < 4.5, `${r.id} ${r.src}: boss Thread tiers U 62 / R 30 / E 8, never Common`); }
  { const kirin = Cc.rows.find((r) => r.id === 'heartwood_kirin' && r.src === 'active'), uni = Cc.rows.find((r) => r.id === 'gleamhorn_unicorn' && r.src === 'idle'), sn = Cc.rows.find((r) => r.id === 'caldera_snail' && r.src === 'active');
    ok(Object.keys(kirin.brs).sort().join() === 'beastcaller,lifebloom' && Object.keys(uni.brs).sort().join() === 'prospector,warlord' && Object.keys(sn.brs).sort().join() === 'deepdriller,ironbark', 'each boss drops only its own two Braids: Kirin Lifebloom / Beastcaller\'s, Unicorn Warlord\'s / Prospector\'s, Snail Ironbark / Deep Driller\'s');
    ok(kirin.both > 0, `the Braid roll and the Thread roll are separate (${kirin.both} Kirin kills gave both)`); }

  // D. never guaranteed, no pity; every regular creature, both sources, no Braid
  const Dd = await p.evaluate(() => { fresh(); const o = {}; ThreadDrops.setRng(() => 0.999999); let any = 0; for (const id of ThreadDrops.ids()) for (const src of ['active', 'idle']) for (let i = 0; i < 3000; i++) { const r = ThreadDrops.rollKill(id, src); if (r.thread || r.braid) any++; } o.noPity = any;
    ThreadDrops.setRng(ThreadDrops.seeded(77)); let reg = 0; for (const id of Object.keys(THREAD_DROPS.CREATURES)) for (const src of ['active', 'idle']) for (let i = 0; i < 20000; i++) if (ThreadDrops.rollKill(id, src).braid) reg++; o.regBraid = reg; o.regN = Object.keys(THREAD_DROPS.CREATURES).length * 2 * 20000;
    ThreadDrops.setRng(() => 0); o.forced = ThreadDrops.rollKill('caldera_snail', 'idle'); o.forcedReg = ThreadDrops.rollKill('tin_golem', 'idle'); return o; });
  ok(Dd.noPity === 0, 'no pity, never guaranteed: 3,000 kills of every creature on a RNG that never hits gave nothing (not a Thread, not a Braid)');
  ok(Dd.regBraid === 0, `no regular creature drops a Braid: ${Dd.regN} more kills across all 38, 0 Braids`); ok(Dd.forced.braid && Dd.forced.thread && !Dd.forcedReg.braid, 'a forced hit on a boss gives a Braid and a Thread; on a regular creature only a Thread');

  // E. favoured Threads
  const E = await p.evaluate(() => { fresh(); ThreadDrops.setRng(ThreadDrops.seeded(9)); const N = 300000, o = { N }, cnt = (id, lv) => { const c = {}; for (let i = 0; i < N; i++) { const q = ThreadDrops.pick(id, lv); c[q.id] = (c[q.id] || 0) + 1; } return c; };
    o.lumen = cnt('lumen_mushroom'); o.lumenExp = ThreadDrops.dist('lumen_mushroom'); o.jackal = cnt('obsidian_jackal'); o.jackalExp = ThreadDrops.dist('obsidian_jackal');
    // Rare / Epic come only from a creature's own favourites: sample every creature + boss and check each Rare / Epic Thread against its list
    const bad = []; for (const id of ThreadDrops.ids()) { const def = THREAD_DROPS.CREATURES[id] || THREAD_DROPS.BOSSES[id], fav = def.favs || def.pool.map((q) => q[0]); for (let i = 0; i < 6000; i++) { const q = ThreadDrops.pick(id); if ('re'.indexOf(q.tier) >= 0 && fav.indexOf(q.id) < 0) bad.push(id + ':' + q.id); if (THREAD_DROPS.OPTIONAL.indexOf(q.id) >= 0) bad.push('opt:' + q.id); } }
    o.bad = bad.slice(0, 5); o.nbad = bad.length; // Common / Uncommon from anywhere (a non-favourite shows up) and favourites boosted
    o.lumenOther = Object.keys(o.lumen).filter((t) => ['study', 'pick', 'vigor'].indexOf(t) < 0 && THREAD_DROPS.TIER[t] === 'c').length; o.copies = (() => { const c = { c: {}, u: {} }; for (let i = 0; i < 200000; i++) { const q = ThreadDrops.pick('popbug', 2); if (q.tier === 'c') c.c[q.n] = (c.c[q.n] || 0) + 1; } for (let i = 0; i < 200000; i++) { const q = ThreadDrops.pick('kelpie_yearling', 7); if (q.tier === 'u') c.u[q.n] = (c.u[q.n] || 0) + 1; } return c; })(); return o; });
  { const L = E.lumen, N = E.N, tot = Object.values(L).reduce((a, q) => a + q, 0), cc = E.lumenExp; const order = ['study', 'pick', 'vigor'].map((t) => L[t] || 0); const pS = 0.86 * 8 / 22, pP = 0.86 * 5 / 22, pV = 0.86 * 3 / 22, pO = 0.86 / 22;
    console.log(`MEASURED favourites, Lumen Mushroom (Lv 1): Study ${pc(L.study / N, 2)} (spec ${pc(pS, 2)}), the Pick ${pc(L.pick / N, 2)} (${pc(pP, 2)}), Vigor ${pc(L.vigor / N, 2)} (${pc(pV, 2)}), any other Common ${pc((L.warding || 0) / N, 2)} (${pc(pO, 2)}); Rare / Epic 0`);
    ok(z(pS, N, L.study) < 4.5 && z(pP, N, L.pick) < 4.5 && z(pV, N, L.vigor) < 4.5 && z(pO, N, L.warding || 0) < 4.5 && order[0] > order[1] && order[1] > order[2], 'favourites are boosted x8 / x5 / x3 over the Commons that weigh 1 (Lumen Mushroom: Study, the Pick, Vigor)');
    ok(Math.abs(cc.study - pS) < 1e-12 && E.lumenOther === 6, 'Common and Uncommon drop from anywhere (all 6 other Commons show up), not only from favourites');
    const J = E.jackal, jr = (J.parry || 0), je = (J.endurance || 0); console.log(`MEASURED Obsidian Jackal (Lv 26, band D): Parry (Rare, only fav) ${pc(jr / N, 2)} (spec ${pc(0.035, 2)}), Endurance (Epic, only fav) ${pc(je / N, 2)} (spec ${pc(0.012, 2)}); Iron (optional) ${J.iron || 0}`);
    ok(z(0.035, N, jr) < 4.5 && z(0.012, N, je) < 4.5 && !J.iron, 'a single Rare / Epic favourite takes its whole tier (Parry 3.5 %, Endurance 1.2 % of drops), the optional Iron never drops');
    ok(E.nbad === 0, 'every Rare / Epic drop, over every creature and boss, is one of that creature\'s favourites; no optional Thread ever drops ' + E.bad.join(' '));
    const c1 = E.copies.c, cN = (c1[1] || 0) + (c1[2] || 0) + (c1[3] || 0), u1 = E.copies.u, uN = (u1[1] || 0) + (u1[2] || 0); console.log(`MEASURED copies: Common x1/x2/x3 ${pc(c1[1] / cN, 1)} / ${pc(c1[2] / cN, 1)} / ${pc(c1[3] / cN, 1)} (spec 80 / 15 / 5), Uncommon x1/x2 ${pc(u1[1] / uN, 1)} / ${pc(u1[2] / uN, 1)} (spec 90 / 10)`);
    ok(z(0.8, cN, c1[1]) < 4.5 && z(0.15, cN, c1[2]) < 4.5 && z(0.05, cN, c1[3]) < 4.5 && z(0.9, uN, u1[1]) < 4.5 && !u1[3], 'copies per drop: Common x1/x2/x3 80/15/5, Uncommon x1/x2 90/10'); }

  // F. a big offline batch is settled statistically: the same numbers, a handful of rolls, never a loop over the kills
  const F = await p.evaluate(() => { fresh(); const base = ThreadDrops.seeded(404); let calls = 0; ThreadDrops.setRng(() => { calls++; return base(); }); const o = {};
    const t0 = performance.now(); const r = ThreadDrops.bulk('ledge_lynx', 5000000, 'idle', 19); o.ms = performance.now() - t0; o.calls = calls; o.drops = r.drops; o.kills = r.kills; o.tiers = r.tiers; o.copies = Object.values(r.threads).reduce((a, q) => a + q, 0);
    o.strength = r.threads.strength; o.commonCopies = Object.keys(r.threads).filter((t) => THREAD_DROPS.TIER[t] === 'c').reduce((a, t) => a + r.threads[t], 0); o.parry = r.threads.parry || 0; o.call = r.threads.call || 0; o.exp = ThreadDrops.dist('ledge_lynx', 19);
    ThreadDrops.setRng(ThreadDrops.seeded(405)); const rb = ThreadDrops.bulk('caldera_snail', 3000000, 'idle'), ra = ThreadDrops.bulk('caldera_snail', 3000000, 'active'); o.bossIdle = { d: rb.drops, br: Object.values(rb.braids).reduce((a, q) => a + q, 0) }; o.bossAct = { d: ra.drops, br: Object.values(ra.braids).reduce((a, q) => a + q, 0), both: Object.keys(ra.braids).sort().join() };
    o.reg = ThreadDrops.bulk('tin_golem', 3000000, 'active', 5); o.zero = ThreadDrops.bulk('tin_golem', 0, 'idle'); o.unknown = ThreadDrops.bulk('saptide_serpent', 1000, 'idle'); return o; });
  { const n = F.kills; console.log(`MEASURED offline batch, ${n} idle kills of Ledge Lynx (Lv 19): ${F.drops} drops (${pc(F.drops / n, 3)}, spec 1.000%), tiers C ${pc(F.tiers.c / F.drops, 1)} U ${pc(F.tiers.u / F.drops, 1)} R ${pc(F.tiers.r / F.drops, 2)} E ${F.tiers.e}, ${F.calls} random numbers, ${F.ms.toFixed(0)} ms`);
    ok(F.calls < n / 20 && F.calls < F.drops * 4 + 100 && F.ms < 5000, `an offline batch is NOT a per-kill loop: ${n} kills used ${F.calls} random numbers (~${(F.calls / F.drops).toFixed(1)} per DROP, cost follows the drops, not the kills)`); ok(z(0.01, n, F.drops) < 4.5 && z(0.657, F.drops, F.tiers.c) < 4.5 && z(0.31, F.drops, F.tiers.u) < 4.5 && F.tiers.e === 0 && z(0.0325, F.drops, F.tiers.r) < 4.5, 'the batch gives the same Thread rate and tier split (Epic falls to Rare for a creature with no Epic favourite)');
    ok(F.copies > F.drops && Math.abs(F.strength / F.commonCopies - 0.5) < 0.01 && F.call > 0 && F.parry > 0 && F.call / F.parry > 1.5 && F.call / F.parry < 1.9, `the batch picks by weight (Strength x8 of 16 Common weight: ${(F.strength / F.commonCopies).toFixed(3)} of the Common copies; the Call ${F.call} : Parry ${F.parry} ~ 5 : 3) and rolls copies`);
    ok(z(0.0012, 3000000, F.bossIdle.br) < 4.5 && z(0.0125, 3000000, F.bossIdle.d) < 4.5 && z(0.005, 3000000, F.bossAct.br) < 4.5 && z(0.05, 3000000, F.bossAct.d) < 4.5 && F.bossAct.both === 'deepdriller,ironbark', 'a boss batch: Thread 5 % / 1.25 % and Braid 0.5 % / 0.12 % of its kills');
    ok(F.zero.drops === 0 && F.unknown.drops === 0 && z(0.04, 3000000, F.reg.drops) < 4.5, 'no kills / an unknown creature: nothing; a regular active batch drops 4 %'); }

  // G. the real hooks. Her fight on the map: Combat Lv 30, an iron sword, the nearest Tin Golem at 1 HP
  await p.evaluate(() => { fresh(); Beasts.setRng(() => 0.999999); setLv(30); Equip.unequipAll(); S.swordL = S.swordR = null; Craft.add('bag', 'tool:sword_iron', 1); Equip.equipSword('iron', 'R'); const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f01_00'), WS = Explore.WS, k = Explore.reach(g.sx + WS * 30, g.sy); Explore.enter(k[0], k[1]); for (let i = 0; i < 10; i++) Explore.tick(1 / 30); WorldGolems.W.F = null; });
  await p.waitForFunction(() => { Explore.tick(1 / 30); return Creatures.ready('tin_golem'); }, null, { timeout: 90000, polling: 100 });
  const G0 = await p.evaluate(() => ({ bag: JSON.stringify(ThreadKit.inv()), start: ThreadKit.text() }));
  ok(G0.bag === '{}', 'the Threads bag starts EMPTY: there is no starter inventory to replace (the 30 + 6 was only ThreadKit.dev.grant, used by tests)');
  const G = await p.evaluate(async () => { const ev = [], bag = [], toasts = []; window.addEventListener('hd:threaddrop', (e) => ev.push(e.detail)); window.addEventListener('hd:threads', (e) => bag.push(e.detail)); const mo = new MutationObserver(() => { for (const t of document.querySelectorAll('#toasts .toast')) if (toasts.indexOf(t.textContent) < 0) toasts.push(t.textContent); }); mo.observe(document.getElementById('toasts'), { childList: true, subtree: true });
    ThreadDrops.setRng(() => 0); const W = WorldGolems.W, t0 = Explore.tick, dt = 1 / 30, k0 = W.kills, h = Explore.here(); let f = 0; Explore.tick = () => {};
    const tin = WorldGolems.list.filter((g) => g.kind === 'tin_golem' && !(g.dead > 0)).sort((a, b) => Math.hypot(a.x - h[0], a.y - h[1]) - Math.hypot(b.x - h[0], b.y - h[1])), g = tin[0]; g.hp = 1; WorldGolems.engage(g);
    try { for (f = 0; f < 30 * 150 && W.kills === k0; f++) { if (f % 150 === 0) await new Promise((r) => requestAnimationFrame(r)); t0(dt); } } finally { Explore.tick = t0; }
    await new Promise((r) => requestAnimationFrame(r)); mo.disconnect(); return { killed: W.kills - k0, secs: f / 30, mode: IdleCombat.main() ? 'idle' : 'active', ev, bag, toasts, inv: ThreadKit.inv(), saved: JSON.parse(localStorage.getItem(CONFIG.saveKey)).threadKit }; });
  console.log(JSON.stringify(G).slice(0, 500));
  ok(G.killed === 1 && G.mode === 'active' && G.ev.length === 1 && G.ev[0].source === 'active' && G.ev[0].creature === 'tin_golem' && G.ev[0].threads.length === 1 && G.ev[0].threads[0].id === 'strength' && G.ev[0].threads[0].n === 1 && !G.ev[0].offline, `a real map kill (${G.secs.toFixed(1)} s of game time) rolled the drop as ACTIVE (forced hit): 1 Thread of Strength, hd:threaddrop fired`);
  ok(G.inv.strength === 1 && Object.keys(G.inv).length === 1 && G.bag.some((q) => q.bag === 'strength'), 'it landed in the ThreadKit bag (hd:threads fired for the picker) and nothing else did');
  ok(G.toasts.some((t) => /Thread of Strength/.test(t) && /Dropped/.test(t)) && !/hollowdeep/i.test(G.toasts.join('|')), 'the drop toast is shown in the toast bar: ' + JSON.stringify(G.toasts));
  ok(G.saved && G.saved.inv && G.saved.inv.strength === 1, 'saved with the game (S.threadKit.inv)');
  const G2 = await p.evaluate(() => { const eq = ThreadKit.equip('c', 0, 'strength'), cc = ThreadKit.equipped('c')[0]; ThreadKit.unequip('c', 0); return { eq, cc, back: ThreadKit.owned('strength') }; });
  ok(G2.eq && G2.cc === 'strength' && G2.back === 1, 'a dropped Thread equips into a Lumen Circle socket and comes back (the existing equip flow reads the same bag)');
  // idle combat (3 Dec, idle timer): the visible fight pays nothing; the timer's batches roll as IDLE (IdleCombat.onBatch hook -> ThreadDrops.settle, online batch = not offline)
  const H = await p.evaluate(async () => { const ev = []; window.addEventListener('hd:threaddrop', (e) => ev.push(e.detail)); ThreadKit.dev.clear(); ThreadDrops.setRng(() => 0); IdleCombat.hold(true); const started = IdleCombat.start('tin_golem'); const W = WorldGolems.W, t0 = Explore.tick, dt = 1 / 30, k0 = W.kills; for (const g of WorldGolems.list) if (g.kind === 'tin_golem' && !(g.dead > 0)) g.hp = 1; let f = 0; Explore.tick = () => {};
    try { for (f = 0; f < 30 * 240 && W.kills - k0 < 1; f++) { if (f % 150 === 0) await new Promise((r) => requestAnimationFrame(r)); t0(dt); if (!IdleCombat.main()) break; } } finally { Explore.tick = t0; }
    const vis = W.kills - k0, visEv = ev.length, visN = Object.values(ThreadKit.inv()).reduce((a, q) => a + q, 0); const m = IdleCombat.main(); m.at = Date.now() - 30000; m.frac = 0; const b = IdleCombat.pulse(Date.now()); IdleCombat.hold(false);
    return { started, vis, visEv, visN, src: b && b.source, kills: b && b.kills, secs: f / 30, ev: ev.map((e) => [e.source, e.offline]), n: Object.values(ThreadKit.inv()).reduce((a, q) => a + q, 0) }; });
  console.log(JSON.stringify(H));
  ok(H.started && H.vis >= 1 && H.visEv === 0 && H.visN === 0, `a visible idle kill (${H.vis} drawn in ${H.secs.toFixed(1)} s) rolls no drop: the timer owns them`);
  ok(H.src === 'timer' && H.kills >= 1 && H.ev.length >= 1 && H.ev.every((e) => e[0] === 'idle' && !e[1]) && H.n >= H.kills, `the timer's batch (${H.kills} kills) rolled every drop as IDLE, online (${H.ev.length} drops)`);
  // offline: IdleCombat.settle (the away path) -> one binomial batch, one summary toast, the summary on hd:idleaway, a 72 h cap batch is quick
  const I = await p.evaluate(() => { ThreadKit.dev.clear(); const base = ThreadDrops.seeded(31337); let calls = 0; ThreadDrops.setRng(() => { calls++; return base(); }); let away = null, drop = null; window.addEventListener('hd:idleaway', (e) => { away = e.detail; }); window.addEventListener('hd:threaddrop', (e) => { drop = e.detail; });
    const t0 = performance.now(), L = IdleCombat.settle(100 * 3600e3), ms = performance.now() - t0; const inv = ThreadKit.inv(), got = Object.values(inv).reduce((a, q) => a + q, 0);
    return { kills: L && L.kills, hrs: L && L.ms / 3600e3, th: L && L.ext && L.ext.threads, away: !!away && away.kills === L.kills && !!(away.ext && away.ext.threads), drop: drop && { off: drop.offline, src: drop.source, n: drop.threads.reduce((a, q) => a + q.n, 0) }, got, kinds: Object.keys(inv).length, sum: L && L.ext && L.ext.threads ? L.ext.threads.threads.reduce((a, q) => a + q.n, 0) : -1, calls, ms, toast: [...document.querySelectorAll('#toasts .toast')].map((t) => t.textContent) }; });
  console.log(JSON.stringify(I).slice(0, 600));
  ok(I.kills > 1000 && I.hrs === 72 && I.away, `offline settle (100 h away, capped to ${I.hrs} h): ${I.kills} kills, hd:idleaway carries the Thread result`);
  ok(I.th && I.th.drops > 0 && z(0.01, I.kills, I.th.drops) < 4.5 && I.got === I.sum && I.drop && I.drop.off && I.drop.src === 'idle' && I.drop.n === I.sum, `the batch (${I.th && I.th.drops} drops = ${pc(I.th ? I.th.drops / I.kills : 0, 2)} of ${I.kills} kills, spec 1 %) went into the bag as ${I.got} copies of ${I.kinds} kinds, one hd:threaddrop (offline)`);
  ok(I.calls < I.kills / 10 && I.ms < 3000 && I.toast.some((t) => /While away/.test(t)), `no per-kill loop (${I.calls} random numbers for ${I.kills} kills, ${I.ms.toFixed(0)} ms) and one summary toast ${JSON.stringify(I.toast)}`);
  await p.evaluate(() => { IdleCombat.stop('quiet'); ThreadDrops.setRng(null); });

  // H. it all survives a reload
  const R0 = await p.evaluate(() => { ThreadKit.dev.clear(); ThreadKit.add('parry', 2); ThreadDrops.setRng(() => 0); const r = ThreadDrops.onKill({ id: 'heartwood_kirin', source: 'active', level: 15 }); ThreadDrops.setRng(null); save(); return { r, inv: ThreadKit.inv() }; });
  ok(R0.r && R0.r.braid === 'lifebloom' && R0.inv.lifebloom === 1 && R0.inv.parry === 2, 'a forced boss kill grants its Braid (Kirin: Lifebloom) next to the Thread: ' + JSON.stringify(R0.inv));
  await p.reload(); await boot();
  const R1 = await p.evaluate(() => ({ inv: ThreadKit.inv(), has: typeof ThreadDrops !== 'undefined' }));
  ok(R1.has && R1.inv.lifebloom === 1 && R1.inv.parry === 2, 'the dropped Threads and Braids survive a reload');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await p.evaluate(() => { ThreadKit.dev.clear(); save(); });
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
