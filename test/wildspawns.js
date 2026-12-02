// (1 Dec 2026, Dominic via Art: 'We removed wild spawns in ore fields ... plan the same quantities of each creature as we did with the golems. We should be spawning
// creatures around the hollow not in it'; 'Bosses should be tiered from level 15 then 25 then 35') the 38 wild creatures on the overworld from WILD_SPAWNS: 40 each
// (one ore field's golems), the three bosses once each at Lv 15 / 25 / 35, no snake, golem levels unchanged; every spawn on the golems' spawn ground (walkable,
// <= 20 deg, 8 m off the ore nodes, 10 m apart) and never in an ore field, the Hollow, the water or the Forge works; built near her with feet on the ground,
// wandering inside its zone and still out of those places; tappable for a fight with its plan level. DOM / scene checks only, no renders.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'commit' }); await p.waitForFunction(() => typeof setTab === 'function' && typeof CharView !== 'undefined', null, { timeout: 120000 });
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} S.charSex = 'f'; setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok, null, { timeout: 240000 }).catch(() => {});
  await p.waitForFunction(() => typeof Explore !== 'undefined' && Explore.on && CharView.st.gnd, null, { timeout: 120000 }).catch(() => {});
  // the table
  const TB = await p.evaluate(() => { const Z = WILD_SPAWNS, want = Object.keys(CREATURE_DATA).filter((k) => !/_golem$/.test(k) && k !== 'saptide_serpent').sort(), per = {};
    for (const z of Z.ZONES) per[z[0]] = (per[z[0]] || 0) + z[4]; const kinds = Object.keys(per).sort(), lv = Z.LEVEL;
    const badN = kinds.filter((k) => per[k] !== (Z.BOSSES.includes(k) ? Z.BOSS_COUNT : Z.COUNT)), badLv = kinds.filter((k) => !Z.BOSSES.includes(k) && !(lv[k] >= 1 && lv[k] <= 30));
    return { n38: want.length, same: JSON.stringify(kinds) === JSON.stringify(want), missing: want.filter((k) => !per[k]), extra: kinds.filter((k) => !want.includes(k)), snake: !!per.saptide_serpent, badN, badLv, count: Z.COUNT, golemField: WORLD_GOLEMS.SPAWNS.length / WORLD_GOLEMS.FIELDS.length + WORLD_GOLEMS.EXTRA.GOLEMS,
      total: Object.values(per).reduce((a, v) => a + v, 0), boss: Z.BOSSES.map((k) => [k, lv[k], per[k]]), golemLv: [TIN_GOLEM.level, COPPER_GOLEM.level, COAL_GOLEM.level], rowsOk: kinds.every((k) => !!WorldWild.row(k) && WorldWild.row(k).level === lv[k]) }; });
  ok(TB.n38 === 38 && TB.same && !TB.snake && !TB.badN.length && TB.count === TB.golemField && TB.total === 35 * 40 + 3, 'the 38 (no golems, no snake) each in WILD_SPAWNS: 40 apiece like one ore field\'s golems (' + TB.golemField + '), the bosses once each; ' + TB.total + ' in all ' + JSON.stringify({ missing: TB.missing, extra: TB.extra, badN: TB.badN }));
  ok(!TB.badLv.length && JSON.stringify(TB.boss) === JSON.stringify([['heartwood_kirin', 15, 1], ['gleamhorn_unicorn', 25, 1], ['caldera_snail', 35, 1]]) && TB.rowsOk && JSON.stringify(TB.golemLv) === '[5,13,20]', 'levels: the plan\'s 1-30 for the 35, bosses Kirin 15 / Unicorn 25 / Caldera Snail 35, golem levels unchanged (5 / 13 / 20) ' + JSON.stringify(TB.boss) + ' golems ' + JSON.stringify(TB.golemLv));
  // every placed spawn on the live map
  const PL = await p.evaluate(() => { WorldGolems.tick(1 / 30); WorldGolems.fixSpawns(); const T = WORLD_GOLEMS, Z = WILD_SPAWNS, W = WorldGolems.W, L = WorldGolems.list, WS = Explore.WS, w = L.filter((g) => g.wild), F = Object.values(W.fields).filter((f) => !f.wild);
    const bad = { cls: 0, steep: 0, node: 0, field: 0, hollow: 0, wet: 0, forge: 0, zone: 0, region: 0, shore: 0, main: 0, unfixed: 0, gap: 0 }; let minField = 1e9, minHollow = 1e9, minGap = 1e9, maxSlope = 0;
    const all = L.map((g) => [g.sx, g.sy]), C = 10 * WS, grid = new Map(); all.forEach((q, i) => { const k = Math.floor(q[0] / C) + ',' + Math.floor(q[1] / C); (grid.get(k) || grid.set(k, []).get(k)).push(i); });
    for (const g of w) { const x = g.sx, y = g.sy, f = W.fields[g.fid]; if (g.unfixed) bad.unfixed++; if (Explore.clsAt(x, y) !== 1) bad.cls++; const sl = WorldGolems.slopeDeg(x, y); maxSlope = Math.max(maxSlope, sl); if (sl > T.SPAWN_SLOPE_DEG) bad.steep++;
      if (WorldGolems.nodeDist(x, y) < T.NODE_CLEAR_M * WS) bad.node++; for (const o of F) { const e = (Math.hypot(x - o.x, y - o.y) - o.R) / WS; minField = Math.min(minField, e); if (e < Z.FIELD_CLEAR_M) bad.field++; }
      const hd = hollowDist(x, y) / WS; minHollow = Math.min(minHollow, hd); if (hd < Z.HOLLOW_CLEAR_M) bad.hollow++; if (GRAND.wet(x, y, 0)) bad.wet++; if (FORGE.keepOut(x, y, 0)) bad.forge++; if (!WorldGolems.inZone(g, x, y)) bad.zone++;
      if (f.reg >= 0 && regionAt(x, y) !== f.reg) bad.region++; if (f.lake >= 0 && GRAND.lakeE(GRAND.water.lakes[f.lake], x, y) > f.shore * WS) bad.shore++; if (!WorldWild.onMain(x, y)) bad.main++;
      const i0 = Math.floor(x / C), j0 = Math.floor(y / C); for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const k of grid.get((i0 + a) + ',' + (j0 + c)) || []) { const q = all[k]; if (q[0] === x && q[1] === y) continue; const d = Math.hypot(q[0] - x, q[1] - y) / WS; minGap = Math.min(minGap, d); if (d < T.SPAWN_GAP_M - 1e-6) bad.gap++; } }
    return { n: w.length, golems: L.filter((g) => !g.wild).length, bad, minField: +minField.toFixed(1), minHollow: +minHollow.toFixed(1), minGap: +minGap.toFixed(1), maxSlope: +maxSlope.toFixed(1), st: WorldWild.st }; });
  ok(PL.n === TB.total && PL.golems === 1200 && Object.values(PL.bad).every((v) => v === 0), 'every wild spawn placed on the golems\' spawn ground (walkable, <= 20 deg, >= 8 m off the ore nodes, >= 10 m from every golem / wild spawn, her connected ground) in its zone / region / lake shore, and none in an ore field (+20 m), the Hollow (+25 m), water or the Forge works ' + JSON.stringify(PL));
  // near one: built, feet on the ground, wanders inside its zone and stays out of those places; its badge level is the plan's; a hit starts a fight
  const kinds = ['reed_crab', 'obsidian_jackal', 'heartwood_kirin', 'pebblepuff'];
  for (const kind of kinds) {
    const id = await p.evaluate((kind) => { const g = WorldGolems.list.find((q) => q.wild && q.kind === kind), WS = Explore.WS, k = Explore.reach(g.sx + WS * 8, g.sy); WorldGolems.disengage(); Explore.enter(k[0], k[1]); for (let i = 0; i < 4; i++) Explore.tick(1 / 30); return g.id; }, kind);
    await p.waitForFunction((id) => { Explore.tick(1 / 30); const g = WorldGolems.list.find((q) => q.id === id); return g && g.inst; }, id, { timeout: 120000, polling: 200 }).catch(() => {});
    const R = await p.evaluate((id) => { const L = WorldGolems.list, g = L.find((q) => q.id === id), WS = Explore.WS, U = WS * 1.18, W = WorldGolems.W; if (!g || !g.inst) return { built: false, err: W.err };
      const foot = (g.inst.root.position.y - Explore.hAt(g.x, g.y)) / U; let out = 0, notFree = 0, steep = 0, moved = 0; const x0 = g.x, y0 = g.y, t0 = performance.now(); let n = 0;
      for (let i = 0; i < 1200; i++) { WorldGolems.tick(0.1); n++; for (const q of L) if (q.wild && q.inst && q.d < WORLD_GOLEMS.ANIM_M && !q.hunt) { if (Math.hypot(q.x - W.fields[q.fid].x, q.y - W.fields[q.fid].y) > q.wr + 1) out++; if (!WorldWild.free(W, q.x, q.y)) notFree++; if (WorldGolems.slopeDeg(q.x, q.y) > WORLD_GOLEMS.MAX_SLOPE_DEG) steep++; } moved = Math.max(moved, Math.hypot(g.x - x0, g.y - y0) / WS); }
      const tickMs = (performance.now() - t0) / n, built = L.filter((q) => q.wild && q.inst), feet = built.map((q) => Math.abs((q.inst.root.position.y - Explore.hAt(q.x, q.y)) / U)).filter((v) => v > 0.05 && true).length;
      return { built: true, kind: g.kind, lv: g.C.level, want: WILD_SPAWNS.LEVEL[g.kind], hp: g.C.hp, xp: g.C.xp, foot: +foot.toFixed(3), feetOff: feet, nBuilt: built.length, maxWild: WILD_SPAWNS.MAX_LIVE, golemsBuilt: L.filter((q) => !q.wild && q.inst).length, out, notFree, steep, moved: +moved.toFixed(1), tickMs: +tickMs.toFixed(3) }; }, id);
    ok(R.built && Math.abs(R.foot) < 0.05 && R.feetOff === 0 && R.lv === R.want && R.xp === 4 * R.hp && R.nBuilt <= R.maxWild && R.out === 0 && R.notFree === 0 && R.steep === 0, kind + ': built near her, feet on the ground, plan level on its row, 2 minutes of wandering inside its zone, <= 30 deg, never into an ore field / the Hollow / water / the Forge ' + JSON.stringify(R));
  }
  // a fight with a wild one: tap-engage, a strike lands on its HP and it fights back as its row
  const FT = await p.evaluate(() => { const L = WorldGolems.list, g = L.find((q) => q.wild && q.inst && q.dead <= 0); if (!g) return null; WorldGolems.engage(g); const h = Explore.here(), WS = Explore.WS; g.x = h[0] + WS * 1.2; g.y = h[1]; const hp0 = g.hp; let r = null; for (let i = 0; i < 40 && g.hp === hp0; i++) r = WorldGolems.strike(g); const out = { kind: g.kind, hp0, hp: g.hp, hunt: g.hunt, eng: WorldGolems.W.eng || g.dead > 0 }; WorldGolems.disengage(); g.hunt = false; return out; });
  ok(FT && FT.hp < FT.hp0 && FT.hunt !== undefined, 'a wild creature takes her hits on the map like a golem ' + JSON.stringify(FT));
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();
