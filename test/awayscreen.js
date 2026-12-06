// (Dominic 6 Dec 2026, Art's away_screen_v1) THE 'WHILE YOU WERE AWAY' SCREEN (src/away_screen.js, numbers in AWAY_SCREEN_CFG). Covers: the long 72 h cap with every task (combat, mining, Fly Fishing,
// drill, beasts sent out, Cooking: one card per task, the game's real icons, the XP tile grid, the scrolling list + fade), a real return through simulateAway() -> awayReturn() (centre task + drill ore + beast Bond XP),
// the short 45 min card (same layout, fewer rows, no cap chip), and the cap chip ('72 h max') only when the 72 h cap was hit. Waits on game events / DOM, never on fixed delays.
// URL=<served index.html>, SHOT=<dir> writes two stills (away_screen_long.png, away_screen_short.png).
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: process.env.SHOT ? 2 : 1 }), p = await ctx.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.route('**/version.json*', (r) => r.fulfill({ contentType: 'application/json', body: '{"b":"away-test"}' }));
    await p.goto(URL + '?t=' + Date.now());
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function' && typeof AwayScreen !== 'undefined', null, { timeout: 120000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 240000 });
    await p.waitForFunction(() => { const bt = document.getElementById('hdBoot'); return !(bt && bt.classList.contains('on') && !bt.classList.contains('out')); }, null, { timeout: 200000 }).catch(() => console.log('boot screen still up'));
    // setup: Combat 30 beside the Tin Golems, an iron sword, idle combat on, the play HUD up
    await p.evaluate(() => { const F = Explore.ledgeFront(); Explore.enter(F.x, F.y); for (let i = 0; i < 8; i++) Explore.tick(1 / 30);
      const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f01_00'), WS = Explore.WS, k = Explore.reach(g.sx + WS * 30, g.sy); Explore.enter(k[0], k[1]); for (let i = 0; i < 10; i++) Explore.tick(1 / 30);
      S.combat.xp = Math.ceil(Combat.xpTo(30)); Equip.unequipAll(); S.swordL = S.swordR = null; Craft.add('bag', 'tool:sword_iron', 1); Equip.equipSword('iron', 'R'); WorldGolems.W.F = null; save(); });
    await p.waitForFunction(() => { Explore.tick(1 / 30); return Creatures.ready('tin_golem') && Explore.playHudOk && Explore.playHudOk(); }, null, { timeout: 90000, polling: 100 });
    await p.evaluate(() => { const st = document.createElement('style'); st.textContent = '#hdUpd,#hdBuild,#toast{display:none !important}'; document.head.appendChild(st); IdleCombat.hold(true); BeastBond.hold(true); Beasts.setRng(() => 0.9999); window.GEO = (id) => { const c = document.getElementById(id || 'idleAway'), r = (e) => { const q = e.getBoundingClientRect(); return { x: q.x, y: q.y, r: q.right, b: q.bottom }; }, ov = (a, z) => a.x < z.r && z.x < a.r && a.y < z.b && z.y < a.b;
      const rows = [...c.querySelectorAll('.awRow')], list = c.querySelector('.awList'), lb = r(list), rr = rows.map(r); let over = false; for (let i = 0; i < rr.length; i++) for (let j = i + 1; j < rr.length; j++) if (ov(rr[i], rr[j])) over = true;
      const cb = r(c), chipsOut = [...c.querySelectorAll('.chip')].filter((e) => e.getBoundingClientRect().right > cb.r + 0.5).length; return { card: cb, rowOverlap: over, chipsOut, scroll: { over: list.scrollHeight > list.clientHeight + 1, top: list.scrollTop, sh: list.scrollHeight, ch: list.clientHeight }, cls: c.className, lb }; };
      window.IMGS = async (id) => { const im = [...document.querySelectorAll('#' + (id || 'idleAway') + ' img')]; await Promise.all(im.map((i) => (i.complete ? 0 : new Promise((q) => { i.onload = i.onerror = q; })))); return { n: im.length, bad: im.filter((i) => !(i.naturalWidth > 0)).map((i) => i.getAttribute('src')) }; }; });

    // A. the old card is gone: no #idleAway rules left in the Idle Menu's CSS, the Skills-screen icons are the standalone files
    const A = await p.evaluate(() => { IdleMenu.open(); IdleMenu.close(); const css = document.getElementById('idleMenuCss'); return { oldCss: css ? css.textContent.includes('#idleAway') : null, old: typeof IdleMenu.away, cfg: Object.keys(AWAY_SCREEN_CFG).join(), order: AWAY_SCREEN_CFG.ORDER.join(), icons: Skills.SKILL_ICONS }; });
    ok(A.oldCss === false && A.old === 'undefined', 'the old away card is replaced, not layered: no #idleAway rule in the Idle Menu CSS, no IdleMenu.away'); ok(/CARD/.test(A.cfg) && /XP/.test(A.cfg) && A.order === 'combat,mining,fishing,drill,beasts,cooking', 'the layout numbers are a data table (AWAY_SCREEN_CFG) and the sections run combat, mining, fishing, drill, beasts, cooking');

    // B. the long card: every task at the 72 h cap, built from each task's real summary shape. One card, six sections, the game's icons, a scrolling list with the parchment fade
    const B = await p.evaluate(async () => { const H = 3600e3, sp = Object.keys(FishFood.SP).slice(0, 2), cap = 100 * H, ms = 72 * H, F = FISHING_UI, ex = { chips: ['\uD83E\uDDF5 296 Threads'] };
      const parts = [
        { L: { mode: 'combat', ms, cappedFrom: cap, kills: 19000, xp: 1.5e6, coins: 185000, lost: 0, name: 'Tin Golem', ext: { threads: ex }, beasts: { xp: [{ gained: 1.5e6 }], captured: new Array(12).fill('popbug') } }, sent: ['popbug', 'reed_crab'], bond: 12000 },
        { L: { mode: 'mining', ms, cappedFrom: cap, kind: 'tin', name: 'Tin', ore: 14000, xp: 238000, lost: 0, kills: 0, coins: 0, ext: {} } },
        { L: { mode: 'fishing', ms, cappedFrom: cap, kind: 'hollow_docks', name: 'Mirrorlake Docks', xp: 518000, kills: 0, coins: 0, ext: { casts: 8640, fish: { common: 8615, rare: 25, super: 3 }, fresh: sp, L0: 22, L1: 41 } } },
        { L: { mode: 'cooking', ms, cappedFrom: cap, kind: 'cooking', name: 'Hearth', xp: 2140, kills: 0, coins: 0, reason: 'full', ext: { cooked: 80, food: { 'food:lv1_common': 50, 'food:lv5_rare': 18, 'food:lv10_common': 12 } } } },
        { drill: { copper: 5760, coal: 3600 }, drillXp: 93600 }];
      const ms6 = parts.map((q) => AwayScreen.model(q)), M = { ms, capped: true, xp: {}, rows: [] };
      for (const q of ms6) { for (const k in q.xp) M.xp[k] = (M.xp[k] || 0) + q.xp[k]; M.rows.push(...q.rows); } M.rows.sort((a, z) => AWAY_SCREEN_CFG.ORDER.indexOf(a.id) - AWAY_SCREEN_CFG.ORDER.indexOf(z.id));
      AwayScreen.draw(M); const im = await IMGS(); const c = document.getElementById('idleAway'), t = c.textContent, tiles = [...c.querySelectorAll('.awXpItem')].map((e) => ({ k: e.dataset.xp, src: e.querySelector('img').getAttribute('src'), txt: e.textContent })), tasks = [...c.querySelectorAll('.awRow')].map((e) => e.dataset.task);
      const chips = [...c.querySelectorAll('.awTime .chip')].map((e) => e.textContent), g0 = GEO(), list = c.querySelector('.awList'); list.scrollTop = list.scrollHeight; list.dispatchEvent(new Event('scroll')); const g1 = GEO(); list.scrollTop = 0; list.dispatchEvent(new Event('scroll'));
      return { tasks, tiles, chips, t, im, g0, g1, ok: !!c.querySelector('.imOk button'), fishRar: [...c.querySelectorAll('[data-task=fishing] .chip')].map((e) => e.textContent), cook: [...c.querySelectorAll('[data-task=cooking] .chip')].map((e) => e.textContent + '|' + ((e.querySelector('img') || {}).className || '')), beast: [...c.querySelectorAll('[data-task=beasts] .awMed')].map((e) => e.getAttribute('src')), drill: [...c.querySelectorAll('[data-task=drill] .chip')].map((e) => e.textContent) }; });
    console.log(JSON.stringify({ tasks: B.tasks, chips: B.chips, tiles: B.tiles.map((x) => x.k + ':' + x.txt), im: B.im, g0: B.g0.scroll, cls: B.g0.cls, g1: B.g1.scroll, cls1: B.g1.cls }));
    ok(B.tasks.join() === 'combat,mining,fishing,drill,beasts,cooking', 'one section per task that ran, in order: ' + B.tasks.join()); ok(B.ok && !/SAMPLE/i.test(B.t), 'the OK button is there and there is no SAMPLE DATA tag');
    ok(B.chips[0] === '72 h' && B.chips[1] === '72 h max' && B.chips.every((x) => /^72 h/.test(x)), '72 h and the cap chip use the same spacing: ' + B.chips.join(' | '));
    ok(B.tiles.map((x) => x.k).join() === 'combat,mining,fishing,cooking' && B.tiles.every((x) => /^\+/.test(x.txt)) && /Fly Fishing/.test(B.tiles[2].txt) && /Cooking/.test(B.tiles[3].txt), 'the XP tile grid: ' + B.tiles.map((x) => x.txt).join(' | '));
    ok(B.tiles.find((x) => x.k === 'combat').src.endsWith('skill__combat.png') && B.tiles.find((x) => x.k === 'fishing').src.endsWith('skill__fishing.png') && B.tiles.find((x) => x.k === 'cooking').src.endsWith('skill__cooking.png') && B.tiles.find((x) => x.k === 'mining').src.endsWith('tool__pick_mithril.png'), 'tiles use the standalone skill icons (Mining keeps the pickaxe): ' + B.tiles.map((x) => x.src.split('/').pop()).join());
    ok(B.im.n > 20 && B.im.bad.length === 0, `every icon on the card loads (${B.im.n} images)` + (B.im.bad.length ? ': missing ' + B.im.bad.join() : ''));
    ok(/Common/.test(B.fishRar.join()) && /Rare/.test(B.fishRar.join()) && /Super Rare/.test(B.fishRar.join()) && B.fishRar.some((x) => /^New: /.test(x)) && B.fishRar.some((x) => /Lv 22 \u2192 41/.test(x)), 'Fly Fishing: casts, Common / Rare / Super Rare, New species, level range: ' + B.fishRar.join(' | '));
    ok(B.cook.some((x) => /\u00d750\|fi/.test(x)) && B.cook.some((x) => /Backpack full/.test(x)) && B.drill.length === 2 && /Copper/.test(B.drill[0]) && B.beast.length === 2, 'Cooking food chips (icon x count) + the backpack-full chip; the drill ore chips; a medallion per beast sent out: ' + JSON.stringify({ cook: B.cook, drill: B.drill, beast: B.beast }));
    ok(!B.g0.rowOverlap && B.g0.chipsOut === 0 && B.g0.card.x >= 0 && B.g0.card.r <= 390 && B.g0.card.b <= 844 - 70, 'nothing overlaps or runs off the card; the card clears the tab bar');
    ok(B.g0.scroll.over && /hasOverflow/.test(B.g0.cls) && !/atEnd/.test(B.g0.cls) && /atEnd/.test(B.g1.cls) && B.g1.scroll.top > 0, 'six sections scroll: the parchment fade shows at the top and goes at the end');
    if (process.env.SHOT) { const d = process.env.SHOT; await p.evaluate(() => { const c = document.getElementById('idleAway'); c.querySelector('.awList').scrollTop = 0; }); await p.screenshot({ path: d + '/away_screen_long.png', timeout: 170000 }); }
    await p.evaluate(() => AwayScreen.close());

    // C. a real return: idle combat on the Tin Golems, a beast sent out, a field drill that mined while she was gone, 80 h away -> simulateAway() + awayReturn(), capped at 72 h
    const C = await p.evaluate(async () => { S.idle = { v: 1, main: null, last: null }; window.FD = [{ id: 'fd1', type: 'copper', mined: 0 }]; Explore.fieldDrills = () => FD; IdleCombat.start('tin_golem'); const m = IdleCombat.main(), now = Date.now(), H = 3600e3;
      const u = Beasts.dev.grant('popbug').uid; Beasts.assignIdle(u, 'c'); S.beasts.bondAt = now - 80 * H; m.at = now - 80 * H; m.frac = 0; const x0 = S.combat.xp, m0 = Skills.xp('mining'), b0 = BeastBond.xpOf(Beasts.get(u));
      const sum = simulateAway(80 * H); FD[0].mined += 5760; Skills.awardMine('copper', 5760); awayReturn(sum);
      await new Promise((q) => { const t = () => (document.getElementById('idleAway') ? q() : setTimeout(t, 100)); t(); }); const im = await IMGS(), c = document.getElementById('idleAway'), L = IdleCombat.st().last;
      return { tasks: [...c.querySelectorAll('.awRow')].map((e) => e.dataset.task), chips: [...c.querySelectorAll('.awTime .chip')].map((e) => e.textContent), tiles: [...c.querySelectorAll('.awXpItem')].map((e) => e.dataset.xp + ':' + e.querySelector('.awXpAmt').textContent), L: L && { ms: L.ms, cappedFrom: L.cappedFrom, kills: L.kills, xp: L.xp }, dx: S.combat.xp - x0, dm: Skills.xp('mining') - m0, db: BeastBond.xpOf(Beasts.get(u)) - b0, im, drill: [...c.querySelectorAll('[data-task=drill] .chip')].map((e) => e.textContent), bond: [...c.querySelectorAll('[data-task=beasts] .chip')].map((e) => e.textContent), g: GEO() }; });
    console.log(JSON.stringify({ tasks: C.tasks, chips: C.chips, tiles: C.tiles, L: C.L, drill: C.drill, bond: C.bond }));
    ok(C.L && C.L.ms === 72 * 3600e3 && C.L.cappedFrom > C.L.ms && C.L.kills > 0, 'the return paid 72 h of idle combat from 80 h away (the game\'s own summary)'); ok(C.tasks.join() === 'combat,drill,beasts', 'a real return shows only what ran: the centre task, the drill and the beast sent out (' + C.tasks.join() + ')');
    ok(C.chips.join() === '72 h,72 h max', 'time away and the cap chip: ' + C.chips.join(' | ')); ok(C.drill.length === 1 && /5,?760.*Copper/.test(C.drill[0]), 'the drill row is the ore the drill mined while she was away: ' + C.drill.join());
    ok(C.db > 0 && C.bond.some((x) => /Bond XP/.test(x)) && C.bond.some((x) => /beast XP/.test(x)), 'beasts sent out: Bond XP from the idle slot + beast XP, paid once (' + C.bond.join(' | ') + ')'); ok(C.tiles.some((x) => /^combat:\+/.test(x)) && C.tiles.some((x) => /^mining:\+/.test(x)) && C.dm > 0, 'XP tiles: Combat from the timer, Mining from the drill ore: ' + C.tiles.join()); ok(C.im.bad.length === 0 && !C.g.rowOverlap, 'icons load and rows do not overlap on the real card');
    await p.evaluate(() => { AwayScreen.close(); IdleCombat.stop('quiet'); });

    // D. the short card: 45 min, combat + one drill, same layout, no cap chip
    const D = await p.evaluate(async () => { const m = 45 * 60e3, mo = AwayScreen.model({ L: { mode: 'combat', ms: m, cappedFrom: m, kills: 197, xp: 16000, coins: 1929, lost: 0, name: 'Tin Golem', ext: { t: { chips: ['\uD83E\uDDF5 3 Threads'] } } }, drill: { copper: 60 }, drillXp: 600 }); AwayScreen.draw(mo); const im = await IMGS(), c = document.getElementById('idleAway');
      return { tasks: [...c.querySelectorAll('.awRow')].map((e) => e.dataset.task), chips: [...c.querySelectorAll('.awTime .chip')].map((e) => e.textContent), tiles: [...c.querySelectorAll('.awXpItem')].map((e) => e.dataset.xp), im, g: GEO(), cap: !!c.querySelector('.chip.cap') }; });
    ok(D.tasks.join() === 'combat,drill' && D.chips.join() === '45 min' && !D.cap && D.tiles.join() === 'combat,mining', 'the short card: ' + D.tasks.join() + ' / ' + D.chips.join() + ' / no cap chip'); ok(D.im.bad.length === 0 && !D.g.scroll.over && !D.g.rowOverlap, 'it fits without scrolling');
    if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/away_screen_short.png', timeout: 170000 });
    await p.evaluate(() => AwayScreen.close());

    // E. the cap chip only when the 72 h cap was hit; and a return where nothing ran draws no card
    const E = await p.evaluate(() => { const H = 3600e3, L = (ms, from) => ({ L: { mode: 'combat', ms, cappedFrom: from, kills: 10, xp: 100, coins: 5, name: 'Tin Golem', ext: {} } }), t = (inp) => AwayScreen.html(AwayScreen.model(inp)).includes('chip cap');
      return { h71: t(L(71 * H, 71 * H)), h72: t(L(72 * H, 72 * H)), cap: t(L(72 * H, 100 * H)), drillOnly: t({ ms: 72 * H, capped: true, drill: { tin: 5 }, drillXp: 5 }), none: AwayScreen.show({ L: { mode: 'combat', ms: 3e5, cappedFrom: 3e5, kills: 0, xp: 0, coins: 0, ext: {} } }), noCard: !document.getElementById('idleAway') }; });
    ok(!E.h71 && !E.h72 && E.cap && E.drillOnly, 'the cap chip shows only when the cap was hit (71 h no, exactly 72 h no, 72 h out of 100 h yes, a drill-only return at the cap yes)'); ok(E.none === null && E.noCard, 'nothing ran: no card');
    ok(errs.filter((e) => !/favicon|WebGL|GPU/i.test(e)).length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  } finally { await b.close(); }
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
