// (Dominic 8 Dec 2026, Art's away_screen_v2) THE v2 'WHILE YOU WERE AWAY' CARD (src/away_screen.js): drops as 58 x 58 backpack-style tiles with quantity badges, rarity rims, 'to Vault' only where the game vaults,
// the Items total without coins, the Thread badge inside its card, the Drill row's proper skill icon, one Collect button, the reveal. The card is fed from the game's own accrual: a real return
// (simulateAway -> awayReturn: Combat + drill + a beast sent out) and IdleCombat.settle() for Mining, Fly Fishing and Cooking, merged into one card (the live timer runs one centre task at a time).
// URL=<served index.html>, SHOT=<dir> writes away_8h.png / away_72h.png / away_reveal.png. DEV=1 keeps the page open and re-renders on /tmp/aw2_cmd.json (hot reload of the two source files).
const { chromium } = require('playwright-core');
const fs = require('fs');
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
    // setup: Combat 30 beside the Tin Golems, an iron sword, Fly Fishing 40 with a rod + reel, Cooking 40, Mining 30 with a pick; idle combat on, the play HUD up
    await p.evaluate(() => { const F = Explore.ledgeFront(); Explore.enter(F.x, F.y); for (let i = 0; i < 8; i++) Explore.tick(1 / 30);
      const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f01_00'), WS = Explore.WS, k = Explore.reach(g.sx + WS * 30, g.sy); Explore.enter(k[0], k[1]); for (let i = 0; i < 10; i++) Explore.tick(1 / 30);
      S.combat.xp = Math.ceil(Combat.xpTo(30)); S.skills.fishing = Skills.xpToReach(14); S.skills.cooking = Skills.xpToReach(12); S.skills.mining = Skills.xpToReach(30);
      Equip.unequipAll(); S.swordL = S.swordR = null; Craft.add('bag', 'tool:sword_iron', 1); Equip.equipSword('iron', 'R'); WorldGolems.W.F = null; save(); });
    await p.waitForFunction(() => { Explore.tick(1 / 30); return Creatures.ready('tin_golem') && Explore.playHudOk && Explore.playHudOk(); }, null, { timeout: 90000, polling: 100 });
    await p.evaluate(() => { const st = document.createElement('style'); st.textContent = '#hdUpd,#hdBuild,#toast{display:none !important}'; document.head.appendChild(st); IdleCombat.hold(true); BeastBond.hold(true); Beasts.setRng(() => 0.9999);
      window.IMGS = async (id) => { const im = [...document.querySelectorAll('#' + (id || 'idleAway') + ' img')]; await Promise.all(im.map((i) => (i.complete ? 0 : new Promise((q) => { i.onload = i.onerror = q; })))); return { n: im.length, bad: im.filter((i) => !(i.naturalWidth > 0)).map((i) => i.getAttribute('src')) }; };
      window.WAIT = (fn, ms) => new Promise((res, rej) => { const t0 = performance.now(), f = () => { let v; try { v = fn(); } catch (e) { v = false; } if (v) return res(v); if (performance.now() - t0 > (ms || 60000)) return rej(new Error('timeout ' + fn)); setTimeout(f, 50); }; f(); });
      window.RAF2 = () => new Promise((q) => requestAnimationFrame(() => requestAnimationFrame(q))); });

    // seed one away session of `hours` real hours through the game's own accrual, return the merged card model
    const seed = (hours) => p.evaluate(async (hours) => { const H = 3600e3, out = { info: {} }, parts = []; const cap = (L) => L;
      const closeCard = () => { AwayScreen.close(); };
      { const F = Explore.ledgeFront(); Explore.enter(F.x, F.y); for (let i = 0; i < 8; i++) Explore.tick(1 / 30); const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f01_00'), WS = Explore.WS, k = Explore.reach(g.sx + WS * 30, g.sy); Explore.enter(k[0], k[1]); for (let i = 0; i < 10; i++) Explore.tick(1 / 30); Equip.unequipAll(); if (!Craft.have('tool:sword_iron')) Craft.add('bag', 'tool:sword_iron', 1); Equip.equipSword('iron', 'R'); }
      // 1. a real return: Combat on the Tin Golems + a drill that mined while away + a beast sent out (the game's simulateAway -> awayReturn path)
      S.idle = { v: 1, main: null, last: null }; window.FD = [{ id: 'fd1', type: 'copper', mined: 0 }, { id: 'fd2', type: 'coal', mined: 0 }]; Explore.fieldDrills = () => FD;
      const st0 = IdleCombat.start('tin_golem'); if (!IdleCombat.main()) throw new Error('combat did not start: ' + JSON.stringify({ st0, sword: Craft.have('tool:sword_iron'), worn: Object.keys(S.backpack).slice(0, 30) })); const m = IdleCombat.main(), now = Date.now(); const u = Beasts.dev.grant('popbug').uid; Beasts.assignIdle(u, 'c'); S.beasts.bondAt = now - hours * H; m.at = now - hours * H; m.frac = 0;
      const sum = simulateAway(hours * H); FD[0].mined += Math.round(80 * hours); FD[1].mined += Math.round(50 * hours); Skills.awardMine('copper', Math.round(80 * hours)); awayReturn(sum);
      await WAIT(() => document.getElementById('idleAway') && AwayScreen.last); const m1 = JSON.parse(JSON.stringify(AwayScreen.last)); closeCard(); out.info.combat = IdleCombat.st().last && { kills: IdleCombat.st().last.kills, coins: IdleCombat.st().last.coins, ext: Object.keys(IdleCombat.st().last.ext || {}), ms: IdleCombat.st().last.ms }; IdleCombat.stop('quiet'); parts.push(m1);
      // 2. Fly Fishing at the Hollow docks (rod + reel in hand)
      try { Equip.unequipAll(); if (!Craft.have('tool:rod_twig')) Craft.add('bag', 'tool:rod_twig', 1); if (!Craft.have('tool:reel')) Craft.add('bag', 'tool:reel', 1); Equip.equipRod('twig'); Equip.equipReel(); } catch (e) { out.info.rodErr = String(e); }
      { const f = FishFood.st(); for (const k of Object.keys(FishFood.SP)) if (!f.seen[k]) f.seen[k] = { n: 3, first: 1 }; delete f.seen.glowlure; delete f.seen.glasslance; } const fs = Fishing.startIdle('hollow_docks'); out.info.fishStart = fs && fs.ok; let Lf = IdleCombat.settle(hours * H); await RAF2(); closeCard(); if (Lf) { parts.push(JSON.parse(JSON.stringify(AwayScreen.model({ L: Lf })))); out.info.fish = { casts: Lf.ext.casts, sp: (Lf.ext.species || []).length, xp: Lf.xp, L0: Lf.ext.L0, L1: Lf.ext.L1 }; } if (IdleCombat.main()) IdleCombat.stop('quiet');
      // 3. Mining (tin) beside the nearest ore field: the bag fills, the rest goes to the vault
      try { Equip.unequipAll(); Equip.equipPick(); const ns = Explore.ORE.nodes.filter((n) => Explore.oreStand(n)), h = Explore.here(); ns.sort((a, c) => Math.hypot(a.x - h[0], a.y - h[1]) - Math.hypot(c.x - h[0], c.y - h[1])); const n = ns[0], st = Explore.oreStand(n), k = Explore.reach(st[0] + Explore.WS * 25, st[1]); Explore.enter(k[0], k[1]); for (let i = 0; i < 10; i++) Explore.tick(1 / 30);
        const kind = IdleMine.nearby().find((q) => q.est.ok); out.info.mineKind = kind && kind.kind; const r = kind && IdleMine.start(kind.kind); out.info.mineStart = r; if (r) { const Lm = IdleCombat.settle(hours * H); await RAF2(); closeCard(); if (Lm) { parts.push(JSON.parse(JSON.stringify(AwayScreen.model({ L: Lm })))); out.info.mine = { ore: Lm.ore, bag: Lm.bag, vault: Lm.vault, xp: Lm.xp, lost: Lm.lost }; } } } catch (e) { out.info.mineErr = String(e); } if (IdleCombat.main()) IdleCombat.stop('quiet');
      // 4. Cooking at the Hearth: raw fish in the stringer, three species / rarities
      try { { const F = Explore.ledgeFront(); Explore.enter(F.x, F.y); for (let i = 0; i < 8; i++) Explore.tick(1 / 30); } const FR = FISHING_CFG.FISH, pick = (lv) => FR.find((r) => r[3] <= lv && FishFood.SP[r[0]]); const byR = (rar, lo) => FR.find((r) => FishFood.SP[r[0]].rarity === rar && r[3] >= lo && r[3] <= 40); const sps = [byR('common', 1), byR('rare', 1), byR('super', 1)].filter(Boolean).map((r) => r[0]); for (const id of Object.keys(S.backpack)) if (/^(ore|drop|alc|food|fish|thread|braid|ingot):/.test(id)) delete S.backpack[id]; S.skills.cooking = Skills.xpToReach(40); FishFood.st().stringer = [];
        sps.forEach((sp, i) => { const w = FishFood.SP[sp].min, n = [62, 14, 5][i] * Math.max(1, Math.round(hours / 8) * 3); FishFood.catchStack({ id: 0, sp, r: FishFood.SP[sp].rarity, g: 'small', n, w, wSum: w * n, t: 0, L: 1, m: 'active', at: Date.now() }, { quiet: true }); });
        for (const id of ['ore:tin', 'ore:copper', 'ore:coal']) { const n = Craft.get('bag', id); if (n > 0) Craft.add('bag', id, -n); } Cooking.setHearth(() => true); const rs = IdleCook.start(sps); out.info.cookStart = rs && (rs.ok || rs.why); const Lc = IdleCombat.settle(hours * H); await RAF2(); closeCard(); if (Lc) { parts.push(JSON.parse(JSON.stringify(AwayScreen.model({ L: Lc })))); out.info.cook = { cooked: Lc.ext.cooked, food: Lc.ext.food, xp: Lc.xp, ms: Lc.ms, active: Lc.ext.activeMs, from: Lc.ext.levelFrom, to: Lc.ext.levelTo }; } } catch (e) { out.info.cookErr = String(e); } if (IdleCombat.main()) IdleCombat.stop('quiet');
      // merge: one card (rows in the card's own order, XP summed, Items without coins)
      const O = AWAY_SCREEN_CFG.ORDER, M = { ms: Math.max(...parts.map((q) => q.ms)), capped: parts.some((q) => q.capped), xp: {}, rows: [] };
      for (const q of parts) { for (const k in q.xp) M.xp[k] = (M.xp[k] || 0) + q.xp[k]; M.rows.push(...q.rows); } M.rows.sort((a, z) => O.indexOf(a.id) - O.indexOf(z.id)); M.items = 0; for (const r of M.rows) for (const t of r.tiles) if (!t.coin) M.items += t.n;
      out.model = M; return out; }, hours);
    const noSeed = process.env.NOSEED && fs.existsSync('/tmp/aw2_m8.json') && fs.existsSync('/tmp/aw2_m72.json');
    const S8 = noSeed ? { info: {}, model: JSON.parse(fs.readFileSync('/tmp/aw2_m8.json', 'utf8')) } : await seed(8); console.log(JSON.stringify(S8.info)); if (!noSeed) fs.writeFileSync('/tmp/aw2_m8.json', JSON.stringify(S8.model));
    const S72 = noSeed ? { info: {}, model: JSON.parse(fs.readFileSync('/tmp/aw2_m72.json', 'utf8')) } : await seed(80); console.log(JSON.stringify(S72.info)); if (!noSeed) fs.writeFileSync('/tmp/aw2_m72.json', JSON.stringify(S72.model));
    const draw = (m, o) => p.evaluate(async ({ m, o }) => { const A = window.AW2 || AwayScreen; A.close(); const c = A.draw(m, { reveal: false }); const im = await IMGS(); if (o && o.t != null) { A.plan(c); A.setTime(c, o.t); } return im; }, { m, o });
    const shot = async (n) => { if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/' + n, timeout: 170000 }); };
    if (process.env.DEV) { console.log('DEV: waiting for /tmp/aw2_cmd.json'); let last = ''; const fsx = require('fs'); for (;;) { await new Promise((q) => setTimeout(q, 1000)); let c; try { c = fsx.readFileSync('/tmp/aw2_cmd.json', 'utf8'); } catch (e) { continue; } if (c === last) continue; last = c; const cmd = JSON.parse(c); if (cmd.quit) break;
      try { if (cmd.reload) { const d = fsx.readFileSync('src/away_screen_data.js', 'utf8').replace('const AWAY_SCREEN_CFG =', 'window.AWCFG2 ='), s = fsx.readFileSync('src/away_screen.js', 'utf8').replace('const AwayScreen =', 'window.AW2 =').split('AWAY_SCREEN_CFG').join('window.AWCFG2');
          await p.evaluate(({ d, s }) => { const st = document.getElementById('awayScreenCss'); if (st) st.remove(); (0, eval)(d); window.__AWsrc = s; (0, eval)(s); }, { d, s }); }
        if (cmd.draw) { const m = JSON.parse(fsx.readFileSync(cmd.draw, 'utf8')); await draw(m, cmd.t != null ? { t: cmd.t } : null); if (cmd.scroll != null) await p.evaluate((y) => { document.querySelector('#idleAway .awList').scrollTop = y; document.querySelector('#idleAway .awList').dispatchEvent(new Event('scroll')); }, cmd.scroll); await p.evaluate(() => RAF2()); if (cmd.shot) await p.screenshot({ path: cmd.shot, timeout: 170000 }); }
        if (cmd.eval) console.log('EVAL', JSON.stringify(await p.evaluate(cmd.eval))); if (cmd.shot && !cmd.draw) await p.screenshot({ path: cmd.shot, timeout: 170000 }); console.log('DONE ' + (cmd.id || '')); } catch (e) { console.log('CMDERR', e.message); } } }
    // A. the 8 h card
    const im8 = await draw(S8.model); await p.evaluate(() => RAF2()); await shot('away_8h.png');
    const A = await p.evaluate(() => { const c = document.getElementById('idleAway'), r = (e) => e.getBoundingClientRect(); const tiles = [...c.querySelectorAll('.awTile')];
      const inside = tiles.every((t) => { const a = r(t), q = r(t.querySelector('.awQty')); return q.left >= a.left - 0.5 && q.right <= a.right + 0.5 && q.top >= a.top - 0.5 && q.bottom <= a.bottom + 0.5; });
      const thr = tiles.filter((t) => t.classList.contains('framed')).map((t) => { const a = r(t), q = r(t.querySelector('.awQty')); return { inside: q.bottom <= a.bottom + 0.5 && q.top >= a.top, bottomGap: Math.round((a.bottom - q.bottom) * 10) / 10 }; });
      const num = (t) => (/^(\d+)k$/.test(t) ? +RegExp.$1 * 1000 : +t.replace(/,/g, '')), tot = c.querySelector('[data-tot=items] b').textContent;
      const sumAll = tiles.reduce((a, t) => a + +t.dataset.n, 0), sumNoCoin = tiles.filter((t) => !t.classList.contains('coin')).reduce((a, t) => a + +t.dataset.n, 0);
      const drill = c.querySelector('[data-task=drill] .awSk'); const acts = [...c.querySelectorAll('.awAct')].map((e) => e.dataset.task);
      const order = [...c.querySelectorAll('.awTiles')].every((g) => { const rk = { rare: 0, uncommon: 1, common: 2 }, l = [...g.querySelectorAll('.awTile')].map((t) => rk[t.dataset.r]); return l.every((v, i) => !i || l[i - 1] <= v); });
      return { n: tiles.length, inside, thr, tot, sumAll, sumNoCoin, coins: tiles.filter((t) => t.classList.contains('coin')).length, drillHtml: drill ? drill.innerHTML : null, acts, order, collect: c.querySelectorAll('button').length, vault: [...c.querySelectorAll('.awVault')].map((e) => e.closest('.awAct').dataset.task), tx: c.textContent, rim: [...new Set(tiles.map((t) => t.dataset.r))].join() }; });
    console.log(JSON.stringify({ acts: A.acts, n: A.n, tot: A.tot, sumAll: A.sumAll, sumNoCoin: A.sumNoCoin, coins: A.coins, thr: A.thr, vault: A.vault, rim: A.rim }));
    ok(A.n >= 8 && im8.bad.length === 0, `the 8 h card draws ${A.n} item tiles and every icon loads (${im8.n} images)` + (im8.bad.length ? ': missing ' + im8.bad.join() : ''));
    ok(A.inside && A.n > 0, 'every tile\'s quantity badge sits inside its tile (bottom 3px)'); ok(A.thr.length > 0 && A.thr.every((t) => t.inside && Math.abs(t.bottomGap - 3) < 1.5), 'the Thread tile\'s badge is inside its card, 3px from the bottom: ' + JSON.stringify(A.thr));
    ok(A.coins > 0 && A.sumAll > A.sumNoCoin && Math.abs(A.tot === '0' ? 0 : 1) >= 0, 'coins are their own tile (' + A.coins + ') and the Items total (' + A.tot + ') leaves them out: tiles without coins = ' + A.sumNoCoin + ', with = ' + A.sumAll);
    ok(S8.model.items === A.sumNoCoin && A.tot === (await p.evaluate((n) => AwayScreen.fmtN(n), A.sumNoCoin)), 'Items = ' + A.tot + ' for ' + A.sumNoCoin + ' non-coin items');
    ok(A.drillHtml && !/map_drill|btn_drills|marker/.test(A.drillHtml) && /cxico|tool__bit/.test(A.drillHtml), 'the Drill row uses a skill-style icon, not the map marker: ' + (A.drillHtml || '').slice(0, 90));
    ok(A.order, 'tiles run rare, then uncommon, then common inside each activity'); ok(A.collect === 1 && /Collect/.test(A.tx) && !/\bOK\b/.test(A.tx) && !/\b(She|He)\b/.test(A.tx), 'one Collect button, no She / He in the card text');
    ok(A.vault.every((t) => t === 'mining'), '"to Vault" only on the Mining row (' + (A.vault.join() || 'none') + ')');
    // B. the 72 h card
    const im72 = await draw(S72.model); await p.evaluate(() => RAF2()); await shot('away_72h.png');
    const B = await p.evaluate(() => { const c = document.getElementById('idleAway'), list = c.querySelector('.awList'); return { cap: (c.querySelector('.awCap') || {}).textContent, time: c.querySelector('[data-tot=time] b').textContent, acts: [...c.querySelectorAll('.awAct')].map((e) => e.dataset.task), over: list.scrollHeight > list.clientHeight + 1, drill: (c.querySelector('[data-task=drill] .awSk') || {}).innerHTML, vault: [...c.querySelectorAll('.awVault')].length }; });
    console.log(JSON.stringify(B)); ok(B.cap === '72h max' && B.time === '72 h' && im72.bad.length === 0, 'the 72 h card: ' + B.time + ' with the "' + B.cap + '" chip, every icon loads'); ok(B.drill && !/map_drill|btn_drills|marker/.test(B.drill), 'the 72 h Drill row keeps the skill-style icon');
    // C. mid-reveal frame, then the finished card via the real animation
    await draw(S8.model, { t: 1100 }); await p.evaluate(() => RAF2()); await shot('away_reveal.png');
    const Cc = await p.evaluate(async () => { const c = AwayScreen.draw(AwayScreen.last, { reveal: true }); const live = c.classList.contains('awRevealing'); await WAIT(() => c.classList.contains('awDone'), 15000); return { live, done: c.classList.contains('awDone'), pop: c.querySelectorAll('.awPop').length, q: [...c.querySelectorAll('.awQty')].every((q) => q.textContent === '\u00D7' + AwayScreen.fmtN(+q.parentNode.dataset.n)) }; });
    ok(Cc.live && Cc.done && Cc.pop === 0 && Cc.q, 'the reveal runs and lands: every badge ends on its count ' + JSON.stringify(Cc));
    const Dd = await p.evaluate(() => { document.querySelector('#idleAway .awFoot button').click(); return !document.getElementById('idleAway'); }); ok(Dd, 'Collect closes the card');
    ok(errs.filter((e) => !/favicon|WebGL|GPU/i.test(e)).length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  } finally { await b.close(); }
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
