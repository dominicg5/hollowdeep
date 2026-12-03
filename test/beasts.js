// (Dominic 3 Dec 2026) TETHER BEASTS, phases 1 + 2 (no UI): src/beasts/data.js + src/beasts/beasts.js. Data table (41 species, v2 stats), save state + migration, capture + pity
// (regular 0.8 % active / 0.2 % idle, boss 0.25 % / 0.06 % no pity, 300 / 1,200 meter), Beast lure / Boss Lure, beast XP + level on her curve capped at her level, active slots
// (Combat Lv 1 / 100 / 220) and idle slots (IdleSlots, one per 10 levels, up to 9), binding spares into Beast Knots (5 / 25), the real kill hooks (map kill + idle combat + offline settle). Waits on game events
// (W.kills, hd:beast, hd:idleaway), never on timers.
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
  // helpers in the page: her Combat level, a clean beast state, a seeded RNG
  await p.evaluate(() => { window.setLv = (L) => { S.combat.xp = Math.ceil(Combat.xpTo(L)); }; window.fresh = () => { S.beasts = null; Beasts.migrate(S); S.skill = {}; Beasts.setRng(null); };
    window.mb = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });

  // A. the data table: 41 species, none excluded, all real creatures, the bosses, the v2 numbers, the approved config
  const A = await p.evaluate(() => { const ids = Beasts.ids, C = BEAST_CFG, cr = new Set(Creatures.ids), st = (id, L) => Beasts.stats(id, L); const row = (id, L) => { const s = st(id, L); return [s.hp, s.str, s.def, s.acc].join('/'); };
    setLv(300); return { n: ids.length, excl: ['saptide_serpent', 'theus', 'mosby'].filter((x) => ids.includes(x)), missing: ids.filter((i) => !cr.has(i)), bosses: ids.filter((i) => BEAST_STATS[i].boss).sort(), wild: WILD_SPAWNS.BOSSES.slice().sort(),
      roles: ids.reduce((o, i) => ((o[BEAST_STATS[i].role] = (o[BEAST_STATS[i].role] || 0) + 1), o), {}), tin: [row('tin_golem', 1), row('tin_golem', 100), row('tin_golem', 300)], snail: row('caldera_snail', 300), lurker: row('stalk_lurker', 100), kelpie: row('kelpie_yearling', 300), atk: st('tin_golem', 5).atkS,
      cfg: { cap: C.CAPTURE, pity: C.PITY, kn: C.KNOTS, v: C.V, k200: C.KNOTS_FROM_THREADS, mult: C.PITY.idle % C.PITY.active === 0 } }; });
  console.log(JSON.stringify(A));
  ok(A.n === 41 && !A.excl.length && !A.missing.length, `41 species, none of Saptide Serpent / Theus / Mosby, every one a real creature row (${A.missing.join(',')})`);
  ok(JSON.stringify(A.bosses) === JSON.stringify(A.wild) && A.bosses.length === 3, 'the 3 bosses are WILD_SPAWNS.BOSSES'); ok(A.roles.tank === 12 && A.roles.striker === 9 && A.roles.sharpshooter === 9 && A.roles.bruiser === 7 && A.roles.allrounder === 4, 'roles 12 / 9 / 9 / 7 / 4 ' + JSON.stringify(A.roles));
  ok(A.tin.join(' ') === '48/6/10/25 231/30/55/55 601/78/145/115' && A.snail === '728/68/220/70' && A.lurker === '138/50/11/86' && A.kelpie === '544/110/95/155' && A.atk === 3, 'stat(L) = base + growth x (L - 1) matches the v2 table (Tin Lv 1 / 100 / 300, Snail 300, Lurker 100, Kelpie 300; swing 3 s)');
  ok(A.cfg.cap.regular.active === 0.008 && A.cfg.cap.regular.idle === 0.002 && A.cfg.cap.boss.active === 0.0025 && A.cfg.cap.boss.idle === 0.0006 && A.cfg.pity.active === 300 && A.cfg.pity.idle === 1200 && A.cfg.kn.regular === 5 && A.cfg.kn.boss === 25 && A.cfg.k200 === 200 && A.cfg.v === 2 && A.cfg.mult, 'BEAST_CFG holds the approved numbers (0.8 / 0.2 %, boss 0.25 / 0.06 %, pity 300 / 1,200, Beast Knots 5 / 25, Threads convert at 1 per 200)');

  // A2. (Dominic t911u) kill XP = 4 x HP x m(L): m = 1 up to Lv 100, 1.10 per level to Lv 120, then 1.03 per level (the XP curve itself is unchanged); every row + the wild rows use it
  const X = await p.evaluate(() => { const K = XP_PER_HP_CFG, m = xpPerHpMult, rows = Object.values(CREATURE_DATA), w = WorldWild.stats(130), xr = { a: Skills.xpToReach(100), b: Skills.xpToReach(220) };
    return { cfg: [K.base, K.startLv, K.steepUntil, K.steepGrowth, K.lateGrowth], m: [1, 50, 100, 101, 120, 150, 220].map((L) => m(L)), xp: [creatureXp(100, 99), creatureXp(100, 120), creatureXp(100, 220), creatureXp(0, 120)], rows: rows.length, bad: rows.filter((c) => c.xp !== Math.round(4 * c.hp)).map((c) => c.id), wild: [w.xp, creatureXp(w.hp, 130)], curve: [xr.a, xr.b] }; });
  console.log(JSON.stringify(X));
  const mm = (L) => (L <= 100 ? 1 : Math.pow(1.1, Math.min(L, 120) - 100) * Math.pow(1.03, Math.max(0, L - 120)));
  ok(X.cfg.join() === '4,100,120,1.1,1.03', 'XP_PER_HP_CFG holds base 4, start Lv 100, steep until 120, 1.10 / 1.03'); ok(X.m.every((v, i) => Math.abs(v - mm([1, 50, 100, 101, 120, 150, 220][i])) < 1e-9 * Math.max(1, v)) && X.m[0] === 1 && X.m[2] === 1 && Math.abs(X.m[3] - 1.1) < 1e-12, `m(L): 1 at Lv 1 / 50 / 100, 1.10 at 101, ${X.m[4].toFixed(3)} at 120, ${X.m[5].toFixed(3)} at 150, ${X.m[6].toFixed(3)} at 220`);
  ok(X.xp[0] === 400 && X.xp[1] === Math.round(400 * mm(120)) && X.xp[2] === Math.round(400 * mm(220)) && X.xp[3] === 0, 'creatureXp(hp, L) = round(4 x hp x m(L)) ' + X.xp.join()); ok(!X.bad.length && X.rows >= 41, `every creature row today is still 4 x HP (all levels <= 35, m = 1): ${X.bad.join(',')}`);
  ok(X.wild[0] === X.wild[1] && X.wild[0] > 4 * 200, `the map's wild rows use it (Lv 130 wild: ${X.wild[0]} XP)`); ok(X.curve[0] > 8e7 && X.curve[1] > 3e10, 'the level curve (Skills.xpToReach) is unchanged: Lv 100 ' + Math.round(X.curve[0]));

  // B. pity: exactly 300 active / 1,200 idle kills, one meter when mixed, reset on capture, bosses never
  const B = await p.evaluate(() => { fresh(); Beasts.setRng(() => 0.999999); const o = {}; const run = (id, src, max) => { let n = 0; for (; n < max; n++) if (Beasts.onKill({ id, xp: 0, source: src }).captured) return n + 1; return 0; };
    o.act = run('tin_golem', 'active', 400); o.m0 = Beasts.meter('tin_golem'); o.idle = run('pebblepuff', 'idle', 1300);
    for (let i = 0; i < 150; i++) Beasts.onKill({ id: 'popbug', xp: 0, source: 'active' }); for (let i = 0; i < 599; i++) Beasts.onKill({ id: 'popbug', xp: 0, source: 'idle' }); o.mixEarly = Beasts.count('popbug'); o.mixM = Beasts.meter('popbug'); o.mix = !!Beasts.onKill({ id: 'popbug', xp: 0, source: 'idle' }).captured;
    for (let i = 0; i < 100; i++) Beasts.onKill({ id: 'skyfin', xp: 0, source: 'active' }); o.m1 = Beasts.meter('skyfin'); o.sep = Beasts.meter('reed_crab');
    let bossGot = 0; for (const id of ['heartwood_kirin', 'gleamhorn_unicorn', 'caldera_snail']) { for (const s of ['active', 'idle']) bossGot += Beasts.rollBulk(id, 30000, s).length; } o.boss = bossGot; o.bm = Beasts.meter('caldera_snail');
    Beasts.setRng(() => 0); o.always = !!Beasts.onKill({ id: 'galehare', xp: 0, source: 'active' }).captured; o.alwaysMeter = Beasts.meter('galehare'); return o; });
  console.log(JSON.stringify(B));
  ok(B.act === 300 && B.m0 === 0, 'regular pity: guaranteed on the 300th ACTIVE kill, the meter resets on capture'); ok(B.idle === 1200, 'regular pity: guaranteed on the 1,200th IDLE kill');
  ok(B.mixEarly === 0 && Math.abs(B.mixM - 0.9992) < 0.001 && B.mix, 'mixed play shares one meter (150 active + 599 idle = 1,199 of 1,200 units, one more idle kill fires it)');
  ok(Math.abs(B.m1 - 100 / 300) < 1e-9 && B.sep === 0, 'the meter is per species (100 active kills = 1/3 for that species only)'); ok(B.boss === 0 && B.bm === 0, 'bosses NEVER pity: 180,000 boss kills with a roll that never hits captured nothing, no meter'); ok(B.always && B.alwaysMeter === 0, 'a roll that hits captures and resets the meter');

  // C. the odds: measured over many seeded kills (pity included for regulars: rate = 1 / ((1 - (1 - p)^N) / p)); lure nodes multiply the base
  const Cc = await p.evaluate(() => { const o = {}; const meas = (id, src, n, seed) => { fresh(); Beasts.setRng(mb(seed)); const got = Beasts.rollBulk(id, n, src).length; return got / n; };
    const eff = (p, N) => p / (1 - Math.pow(1 - p, N)); o.ra = [meas('skyfin', 'active', 500000, 1), eff(0.008, 300)]; o.ri = [meas('skyfin', 'idle', 1500000, 2), eff(0.002, 1200)]; o.ba = [meas('caldera_snail', 'active', 1000000, 3), 0.0025]; o.bi = [meas('caldera_snail', 'idle', 2000000, 4), 0.0006];
    fresh(); o.base = [Beasts.chance('skyfin', 'active'), Beasts.chance('skyfin', 'idle'), Beasts.chance('heartwood_kirin', 'active'), Beasts.chance('heartwood_kirin', 'idle')];
    S.skill = { beast_lure: 10, boss_lure: 10 }; o.lure = [Beasts.chance('skyfin', 'active'), Beasts.chance('skyfin', 'idle'), Beasts.chance('heartwood_kirin', 'active'), Beasts.chance('heartwood_kirin', 'idle')]; fresh(); return o; });
  console.log(JSON.stringify(Cc)); const near = (a, b, t) => Math.abs(a - b) <= b * t;
  ok(near(Cc.ra[0], Cc.ra[1], 0.06) && near(Cc.ri[0], Cc.ri[1], 0.07), `regular rate (with pity): active ${(Cc.ra[0] * 100).toFixed(3)} % vs ${(Cc.ra[1] * 100).toFixed(3)} %, idle ${(Cc.ri[0] * 100).toFixed(3)} % vs ${(Cc.ri[1] * 100).toFixed(3)} %`);
  ok(near(Cc.ba[0], Cc.ba[1], 0.1) && near(Cc.bi[0], Cc.bi[1], 0.15), `boss rate (chance only): active ${(Cc.ba[0] * 100).toFixed(3)} % vs 0.25 %, idle ${(Cc.bi[0] * 100).toFixed(3)} % vs 0.06 %`);
  ok(Cc.base.join() === '0.008,0.002,0.0025,0.0006', 'chance() = the table before any node ' + Cc.base.join()); ok(near(Cc.lure[0], 0.0088, 1e-9) && near(Cc.lure[1], 0.0022, 1e-9) && near(Cc.lure[2], 0.002625, 1e-9) && near(Cc.lure[3], 0.00063, 1e-9), 'Beast lure x1.10 and Boss Lure x1.05 at 10 points multiply the base ' + Cc.lure.join());

  // D. a catch starts at Lv 1; beast XP is her curve, capped at her Combat level
  const D = await p.evaluate(() => { fresh(); setLv(50); const b = Beasts.add('popbug', { source: 'test' }), o = {}; o.lv0 = [Beasts.level(b), b.xp, Beasts.get(b.uid) === b, Beasts.stats(b).hp, Beasts.xpToNext(b)];
    setLv(30); const g1 = Beasts.addXp(b.uid, 100); o.small = [g1, Beasts.level(b)]; const big = Beasts.addXp(b.uid, 1e12); o.cap = [Beasts.level(b), b.xp <= Math.ceil(Combat.xpTo(31)) - 1, big > 0, Beasts.xpToNext(b), Beasts.stats(b).hp === Beasts.stats('popbug', 30).hp];
    const again = Beasts.addXp(b.uid, 5000); o.noMore = again; setLv(31); o.next = [Beasts.addXp(b.uid, 1e12) > 0, Beasts.level(b)]; setLv(10); o.drop = Beasts.level(b); setLv(30); return o; });
  console.log(JSON.stringify(D));
  ok(D.lv0[0] === 1 && D.lv0[1] === 0 && D.lv0[2] && D.lv0[3] === Math.round(32 + 1.472 * 0) && D.lv0[4] > 0, 'a catch goes in at Lv 1 (xp 0) whatever her level is'); ok(D.small[0] === 100 && D.small[1] === 1, 'XP is added on her curve (100 XP is still Lv 1)');
  ok(D.cap[0] === 30 && D.cap[1] && D.cap[2] && D.cap[3] === 0 && D.cap[4], 'a beast never out-levels her: Lv 30 at her Lv 30, XP stops at the end of that level, stats follow its level'); ok(D.noMore === 0, 'no more XP past the cap'); ok(D.next[0] && D.next[1] === 31, 'when she levels up it can level on'); ok(D.drop === 10, 'its level reads min(its XP level, her level)');

  // E. assignment: active slots (Combat Lv 1 / 100 / 220), idle slots (IdleSlots), one assignment per beast, up to 9 idle
  const E = await p.evaluate(() => { fresh(); setLv(30); const ids = ['popbug', 'skyfin', 'reed_crab', 'galehare', 'stalk_lurker', 'pebblepuff', 'tin_golem', 'copper_golem', 'coal_golem', 'lumen_mushroom'], bs = ids.map((i) => Beasts.add(i)), u = bs.map((q) => q.uid), o = {};
    o.open30 = { a: Combat.beastSlots(), idle: Beasts.openIdleSlots().join() }; o.a0 = Beasts.equipActive(u[0], 0); o.a1 = Beasts.equipActive(u[1], 1); o.pets30 = Equip.state().pets.map((q) => [q.locked, q.id, q.lv]);
    o.idleOk = Beasts.assignIdle(u[2], 'c'); o.idleLocked = Beasts.assignIdle(u[3], 'se'); o.badSlot = Beasts.assignIdle(u[3], 'zz'); o.unknown = Beasts.equipActive(999, 0);
    o.move = [Beasts.assignIdle(u[0], 'n'), JSON.stringify(Beasts.where(u[0])), Beasts.activeUid(0), Beasts.activeBeasts().length]; o.back = [Beasts.equipActive(u[0], 0), JSON.stringify(Beasts.where(u[0])), Beasts.idleBeasts().map((q) => q.id).join()];
    o.party = [Beasts.party('active').map((q) => q.id).join(), Beasts.party('idle').map((q) => q.id).join(), Beasts.mode()];
    setLv(100); o.a1b = Beasts.equipActive(u[1], 1); o.a2 = Beasts.equipActive(u[3], 2); o.pets100 = Equip.state().pets.map((q) => q.locked); setLv(220); o.a2b = Beasts.equipActive(u[3], 2); o.act3 = Beasts.activeBeasts().length;
    setLv(80); for (let i = 0; i < 10; i++) Beasts.unassign(u[i]); o.nine = Beasts.openIdleSlots().length; const placed = ['c', 'n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'].map((s, i) => Beasts.assignIdle(u[i], s)); o.placed = placed.every(Boolean); o.idleN = Beasts.idleBeasts().length; o.tenth = Beasts.assignIdle(u[9], 'c'); o.after = [Beasts.idleBeasts().length, Beasts.where(u[0]), JSON.stringify(Beasts.where(u[9]))];
    setLv(30); o.shrunk = [Beasts.idleBeasts().length, Beasts.openIdleSlots().length, Beasts.st().idle.nw != null]; return o; });
  console.log(JSON.stringify(E));
  ok(E.open30.a === 1 && E.open30.idle === 'c,n,ne,e', 'at Combat Lv 30: 1 active slot, 4 idle slots (c, n, ne, e)'); ok(E.a0 && !E.a1 && E.unknown === false, 'active: slot 1 is open, slot 2 is not (Lv 100), an unknown beast is refused');
  ok(JSON.stringify(E.pets30) === '[[false,' + E.pets30[0][1] + ',1],[true,null,100],[true,null,220]]' && E.pets30[0][1] != null, 'the Equip screen state reads the same slots (open at 1 / 100 / 220, the beast in slot 1)'); ok(E.idleOk && !E.idleLocked && !E.badSlot, 'idle: an owned beast goes on an open idle slot; a locked slot (se, Lv 40) and an unknown slot are refused');
  ok(E.move[0] && E.move[1] === '{"mode":"idle","slot":"n"}' && E.move[2] === null && E.move[3] === 0 && E.back[0] && E.back[1] === '{"mode":"active","slot":0}' && E.back[2] === 'reed_crab', 'one assignment at a time: assigning to idle takes it off its active slot, and back');
  ok(E.party[0] === 'popbug' && E.party[1] === 'reed_crab' && E.party[2] === 'active', 'party(): active -> the active slot beasts, idle -> the idle slot beasts'); ok(E.a1b && !E.a2 && E.pets100.join() === 'false,false,true' && E.a2b && E.act3 === 3, 'active slots open at Lv 100 and Lv 220: three beasts');
  ok(E.nine === 9 && E.placed && E.idleN === 9, 'idle: up to 9 beasts fight at once (9 open slots at Combat Lv 80)'); ok(E.tenth && E.after[0] === 9 && E.after[1] === null && E.after[2] === '{"mode":"idle","slot":"c"}', 'a 10th beast cannot add a 10th slot: it replaces the one in the slot it takes (still 9 fighting, the old one is unassigned)');
  ok(E.shrunk[0] === 4 && E.shrunk[1] === 4 && E.shrunk[2], 'slots she no longer has open stop counting (the beast stays assigned, inert)');

  // F. bind into Beast Knots (Dominic 3 Dec: 5 per regular copy, 25 per boss): an extra copy only, never an assigned one
  const F = await p.evaluate(() => { fresh(); setLv(30); const o = {}, a = Beasts.add('popbug'), b2 = Beasts.add('popbug'), k1 = Beasts.add('heartwood_kirin'), k2 = Beasts.add('heartwood_kirin');
    o.lastRefused = Beasts.release(Beasts.add('galehare').uid); Beasts.equipActive(a.uid, 0); o.assigned = Beasts.release(a.uid); o.extra = Beasts.release(b2.uid); o.th1 = Beasts.knots(); o.gone = !Beasts.get(b2.uid) && Beasts.count('popbug') === 1;
    o.boss = Beasts.release(k2.uid); o.th2 = Beasts.knots(); o.lastBoss = Beasts.release(k1.uid); o.none = Beasts.release(12345); o.spend = [Beasts.spendKnots(70), Beasts.knots(), Beasts.spendKnots(20), Beasts.knots()]; o.add = Beasts.addKnots(50); o.th3 = Beasts.knots();
    const ev = []; window.addEventListener('hd:beast', (e) => ev.push(e.detail.why)); const c2 = Beasts.add('skyfin'), c3 = Beasts.add('skyfin'); Beasts.release(c3.uid); o.ev = ev; return o; });
  console.log(JSON.stringify(F));
  ok(!F.lastRefused.ok && F.lastRefused.why === 'last', 'the last copy of a species cannot be released'); ok(!F.assigned.ok && F.assigned.why === 'assigned', 'an assigned beast cannot be released');
  ok(F.extra.ok && F.extra.knots === 5 && F.th1 === 5 && F.gone, 'an extra regular copy binds for 5 Beast Knots'); ok(F.boss.ok && F.boss.knots === 25 && F.th2 === 30 && !F.lastBoss.ok && !F.none.ok, 'an extra boss copy binds for 25 Beast Knots; last copy / unknown refused');
  ok(F.spend[0] === false && F.spend[1] === 30 && F.spend[2] === true && F.spend[3] === 10 && F.add === 50 && F.th3 === 60, 'the Beast Knots counter: spend only what you have'); ok(F.ev.join() === 'caught,caught,release', 'hd:beast fires caught / caught / release ' + F.ev.join());

  // G. save state + migration: bad data is cleaned, nothing valid is lost
  const G = await p.evaluate(() => { fresh(); setLv(220); const keep = Beasts.add('tin_golem'); Beasts.equipActive(keep.uid, 0);
    S.beasts = { v: 0, owned: [{ uid: 1, id: 'tin_golem', xp: 500, at: 1 }, { uid: 1, id: 'popbug', xp: 1 }, { uid: 2, id: 'saptide_serpent', xp: 9 }, { uid: 3, id: 'skyfin', xp: -5 }, null, { uid: 4, id: 'skyfin', xp: 7.9 }], active: [4, 4, 99], idle: { c: 1, n: 3, zz: 1 }, meter: { tin_golem: 5000, caldera_snail: 3, nope: 1 }, seen: { tin_golem: 2, nope: 3 }, threads: 2400.7, nextUid: 2 };
    Beasts.migrate(S); const b = S.beasts; return { v: b.v, owned: b.owned.map((q) => q.uid + ':' + q.id + ':' + q.xp).join(), lost: b.lost, active: b.active.join(), idle: JSON.stringify(b.idle), meter: JSON.stringify(b.meter), seen: JSON.stringify(b.seen), caught: JSON.stringify(b.caught), kills: JSON.stringify(b.kills), th: b.knots, oldKey: 'threads' in b, next: b.nextUid }; });
  console.log(JSON.stringify(G));
  ok(G.v === 2 && G.owned === '1:tin_golem:500,3:skyfin:0,4:skyfin:7' && G.lost === 3, 'migration keeps valid beasts (xp floored / clamped), drops duplicates / unknown species / junk and counts them ' + G.owned);
  ok(G.active === '4,,' && G.idle === '{"c":1,"n":3}' && G.next === 5 && G.meter === '{"tin_golem":1199}', 'assignments only point at real beasts once; meters clamp (boss / unknown dropped); next uid ' + G.active + ' ' + G.meter);
  ok(G.th === 12 && !G.oldKey && G.caught === '{"tin_golem":2,"skyfin":1}' && G.seen === '{"tin_golem":1,"skyfin":1}' && G.kills === '{}', 'v1 -> v2: Threads 2,400 become 12 Beast Knots (1 per 200, the old key is gone); the old catch counts become caught; every owned species is seen ' + JSON.stringify(G));
  const G2 = await p.evaluate(() => { delete S.beasts; Beasts.migrate(S); const a = S.beasts; delete S.beasts; const x = Beasts.st(); return { fresh: JSON.stringify(a), lazy: !!S.beasts && S.beasts === x, v: x.v, act: x.active.length }; });
  ok(G2.fresh.includes('"owned":[]') && G2.lazy && G2.v === 2 && G2.act === 3, 'an old save with no S.beasts gets an empty roster (also created lazily)');

  // H. the real kill: the map kill gives the beasts that fight XP and rolls the capture (active), then idle combat does the same as idle; offline settle too
  await p.evaluate(() => { fresh(); setLv(30); Equip.unequipAll(); S.swordL = S.swordR = null; Craft.add('bag', 'tool:sword_iron', 1); Equip.equipSword('iron', 'R'); const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f01_00'), WS = Explore.WS, k = Explore.reach(g.sx + WS * 30, g.sy); Explore.enter(k[0], k[1]); for (let i = 0; i < 10; i++) Explore.tick(1 / 30); WorldGolems.W.F = null; });
  await p.waitForFunction(() => { Explore.tick(1 / 30); return Creatures.ready('tin_golem'); }, null, { timeout: 90000, polling: 100 });
  // (Beast book) first sighting: the creatures that came inside the name-plate range while she stood there are 'seen' (no kill, no capture), and only those
  const SG = await p.evaluate(() => { const h = Explore.here(), u = Explore.WS, R = Beasts.seeR(), near = new Set(WorldGolems.list.filter((g) => !(g.dead > 0) && g.d <= R).map((g) => g.kind)); /* (g.d: her distance at the last world tick, where the sighting is taken) */
    const seen = Beasts.ids.filter((id) => Beasts.seen(id) > 0); return { R, near: [...near], seen, kills: seen.map((id) => Beasts.kills(id)), st: seen.map((id) => Beasts.status(id)), far: seen.filter((id) => !near.has(id)) }; });
  ok(SG.seen.length >= 1 && SG.near.every((id) => SG.seen.includes(id)) && SG.kills.every((k) => k === 0) && SG.st.every((x) => x === 'seen'), `first sighting: every creature within ${SG.R} m of her is seen (status 'seen', 0 kills) ` + JSON.stringify(SG));
  const H = await p.evaluate(async () => { const ev = []; window.addEventListener('hd:beast', (e) => ev.push(e.detail)); const act = Beasts.add('popbug'), idl = Beasts.add('skyfin'), sleepy = Beasts.add('reed_crab'); Beasts.equipActive(act.uid, 0); Beasts.assignIdle(idl.uid, 'c'); Beasts.assignIdle(sleepy.uid, 'n'); Beasts.passOut(sleepy.uid);
    ev.length = 0; Beasts.setRng(() => 0); const W = WorldGolems.W, t0 = Explore.tick, dt = 1 / 30, k0 = W.kills, h = Explore.here(), WS = Explore.WS; let f = 0; Explore.tick = () => {};
    const tin = WorldGolems.list.filter((g) => g.kind === 'tin_golem' && !(g.dead > 0)).sort((a, b) => Math.hypot(a.x - h[0], a.y - h[1]) - Math.hypot(b.x - h[0], b.y - h[1])), g = tin[0]; g.hp = 1; WorldGolems.engage(g);
    try { for (f = 0; f < 30 * 150 && W.kills === k0; f++) { if (f % 150 === 0) await new Promise((r) => requestAnimationFrame(r)); t0(dt); } } finally { Explore.tick = t0; }
    return { killed: W.kills - k0, secs: f / 30, mode: Beasts.mode(), act: act.xp, idl: idl.xp, sleepy: sleepy.xp, caught: ev.filter((e) => e.why === 'caught').map((e) => [e.id, e.source]), owned: Beasts.count('tin_golem'), lv: Beasts.stats(act).level, bk: Beasts.kills('tin_golem'), bst: Beasts.status('tin_golem') }; });
  console.log(JSON.stringify(H));
  ok(H.killed === 1 && H.mode === 'active', `a real map kill (${H.secs.toFixed(1)} s of game time)`); ok(H.act === 80 && H.idl === 0 && H.sleepy === 0, `active kill: the active-slot beast got the full kill XP (80), the idle-slot beasts none (${H.act} / ${H.idl} / ${H.sleepy})`);
  ok(H.caught.length === 1 && H.caught[0][0] === 'tin_golem' && H.caught[0][1] === 'active' && H.owned === 1, 'the kill rolled a capture as ACTIVE (forced hit): Tin Golem in the inventory ' + JSON.stringify(H.caught));
  ok(H.bk === 1 && H.bst === 'captured', `the book counts the real map kill (Tin Golem kills ${H.bk}, status ${H.bst})`);
  const H2 = await p.evaluate(async () => { const ev = []; window.addEventListener('hd:beast', (e) => ev.push(e.detail)); const bs = Beasts.owned(), act = bs.find((q) => q.id === 'popbug'), idl = bs.find((q) => q.id === 'skyfin'), sleepy = bs.find((q) => q.id === 'reed_crab'), a0 = act.xp, i0 = idl.xp; Beasts.passOut(sleepy.uid);
    const started = IdleCombat.start('tin_golem'); Beasts.setRng(() => 0); const W = WorldGolems.W, t0 = Explore.tick, dt = 1 / 30; for (const g of WorldGolems.list) if (g.kind === 'tin_golem' && !(g.dead > 0)) g.hp = 1; let f = 0; Explore.tick = () => {};
    try { for (f = 0; f < 30 * 240 && ((IdleCombat.main() || {}).kills || 0) < 1; f++) { if (f % 150 === 0) await new Promise((r) => requestAnimationFrame(r)); t0(dt); if (!IdleCombat.main()) break; } } finally { Explore.tick = t0; }
    const m = IdleCombat.main(); return { bk: Beasts.kills('tin_golem'), started, kills: m && m.kills, secs: f / 30, mode: Beasts.mode(), act: act.xp - a0, idl: idl.xp - i0, sleepy: sleepy.xp, caught: ev.filter((e) => e.why === 'caught').map((e) => [e.id, e.source]) }; });
  console.log(JSON.stringify(H2));
  ok(H2.started && H2.kills >= 1 && H2.mode === 'idle', `idle combat killed on her own (${H2.secs.toFixed(1)} s) and the beasts see it as IDLE`); ok(H2.idl === H2.kills * 80 && H2.act === 0 && H2.sleepy === 0, `idle kill: the idle-slot beast got the kill XP (+${H2.idl}), the active-slot beast none, the passed-out idle beast none`);
  ok(H2.caught.length >= 1 && H2.caught.every((c) => c[0] === 'tin_golem' && c[1] === 'idle'), 'idle kills roll the capture as IDLE ' + JSON.stringify(H2.caught));
  ok(H2.bk === 1 + H2.kills, `the book counts idle-combat kills too (Tin Golem kills ${H2.bk} = 1 + ${H2.kills})`);
  const I = await p.evaluate(() => { const bk0 = Beasts.kills('tin_golem'), bs = Beasts.owned(), idl = bs.find((q) => q.id === 'skyfin'), sleepy = bs.find((q) => q.id === 'reed_crab'), n0 = Beasts.count('tin_golem'), x0 = idl.xp, s0 = sleepy.xp, ev = []; Beasts.passOut(sleepy.uid); let away = null; window.addEventListener('hd:idleaway', (e) => { away = e.detail; });
    Beasts.setRng(() => 0); const L = IdleCombat.settle(3600e3), r = IdleCombat.main(); return { kills: L && L.kills, xp: L && L.xp, away: !!away && away.kills === L.kills, beasts: L && L.beasts, got: Beasts.count('tin_golem') - n0, idl: idl.xp - x0, sleepy: sleepy.xp - s0, upAgain: Beasts.awake(sleepy.uid), bk: Beasts.kills('tin_golem') - bk0, cap: idl.xp <= Math.ceil(Combat.xpTo(Combat.level() + 1)) - 1 }; });
  console.log(JSON.stringify(I).slice(0, 600));
  ok(I.kills > 0 && I.away, `offline settle (1 h away): ${I.kills} kills, hd:idleaway fired with the beast result`); ok(I.beasts && I.beasts.captured.length === I.kills && I.got === I.kills, `offline captures roll per kill as idle (forced hit: ${I.got} of ${I.kills})`);
  ok(I.idl === I.kills * 80 && I.cap, `offline: the idle-slot beast got kills x 80 XP (+${I.idl}) within her level cap`); ok(I.sleepy === I.kills * 80 && I.upAgain, 'offline: a passed-out idle beast has recovered while she was away (full XP, awake again)');
  ok(I.bk === I.kills, `the offline settle adds its kills to the book (+${I.bk})`);
  await p.evaluate(() => { IdleCombat.stop('quiet'); Beasts.setRng(null); });

  // I. it all survives a reload (S.beasts is in the save; migrate runs in load())
  const J0 = await p.evaluate(() => { fresh(); setLv(220); const a = Beasts.add('lodestone_horse'), b2 = Beasts.add('kelpie_yearling'), c = Beasts.add('glass_scorpion'); Beasts.addXp(a.uid, 777); Beasts.equipActive(a.uid, 0); Beasts.assignIdle(b2.uid, 'c'); Beasts.addKnots(321); S.beasts.meter.popbug = 400; save(); return { a: a.uid, b: b2.uid, n: Beasts.owned().length }; });
  await p.reload(); await boot();
  const J = await p.evaluate(() => ({ owned: Beasts.owned().map((q) => q.uid + ':' + q.id + ':' + q.xp).join(), active: Beasts.st().active.join(), idle: JSON.stringify(Beasts.st().idle), th: Beasts.knots(), meter: Beasts.meter('popbug'), lv: Combat.level() }));
  console.log(JSON.stringify(J));
  ok(J.owned.split(',').length === J0.n && J.owned.includes(':lodestone_horse:777') && J.active === J0.a + ',,' && J.idle === `{"c":${J0.b}}` && J.th === 321 && Math.abs(J.meter - 400 / 1200) < 1e-9, 'beasts, XP, both assignments, Beast Knots and the pity meter survive a reload');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
