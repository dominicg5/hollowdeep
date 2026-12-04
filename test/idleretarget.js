// (Dominic t960u) After an idle-combat kill she must go for the next nearest live creature of the kind,
// not wait at the dead spawn for it to respawn. Waits on game events (a kill, then a new target / walk toward it), not fixed delays.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOT = process.env.SHOT || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'load' });
  await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 120000 });
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok, null, { timeout: 200000 });
  await p.waitForFunction(() => { const bt = document.getElementById('hdBoot'); return !(bt && bt.classList.contains('on')); }, null, { timeout: 200000 }).catch(() => console.log('boot screen still up'));

  // a sword, then two Lumen Mushrooms: one she fights, one live past CHAIN_M (and well inside SEARCH_M)
  const placed = await p.evaluate(() => {
    S.combat.xp = Math.ceil(Combat.xpTo(30)); Equip.unequipAll(); Craft.bag(); if (Craft.have('tool:sword_iron') < 1) Craft.add('bag', 'tool:sword_iron', 1); Equip.freeHandsForSwords();
    if (!Equip.equipSword('iron', 'R') || !IdleCombat.hasSword()) return { ok: false, why: 'nosword', sword: S.swordR };
    WorldGolems.W.F = null; save(); WorldGolems.init();
    const L = WorldGolems.list.filter((g) => g.kind === 'lumen_mushroom');
    if (L.length < 2) return { ok: false, n: L.length };
    const A = L[0], B = L[1], WS = Explore.WS, rest = L.slice(2);
    const home = Explore.reach(A.sx, A.sy);
    Explore.enter(home[0], home[1]);
    for (let i = 0; i < 8; i++) Explore.tick(1 / 30);
    const h = Explore.here();
    let pA = null;
    for (let k = 0; k < 16 && !pA; k++) {
      const ang = k * Math.PI / 8, x = h[0] + Math.cos(ang) * WS * 2.4, y = h[1] + Math.sin(ang) * WS * 2.4;
      const r = Explore.reach(x, y), d = Math.hypot(r[0] - h[0], r[1] - h[1]) / WS;
      if (d > 6 || !Explore.plan(h[0], h[1], r[0], r[1])) continue;
      pA = r;
    }
    if (!pA) return { ok: false, why: 'no-A-spot' };
    A.x = pA[0]; A.y = pA[1]; A.sx = pA[0]; A.sy = pA[1]; A.wp = null; A.dead = 0; A.hp = 1; A.hunt = false;
    let at = null, ad = 0;
    for (let k = 0; k < 16 && !at; k++) {
      const ang = k * Math.PI / 8, x = h[0] + Math.cos(ang) * WS * 85, y = h[1] + Math.sin(ang) * WS * 85;
      const r = Explore.reach(x, y), d = Math.hypot(r[0] - h[0], r[1] - h[1]) / WS;
      if (d <= IDLE_CFG.CHAIN_M + 8 || d > IDLE_CFG.SEARCH_M - 20 || !Explore.plan(h[0], h[1], r[0], r[1])) continue;
      at = r; ad = d;
    }
    if (!at) return { ok: false, why: 'no-spot' };
    B.x = at[0]; B.y = at[1]; B.sx = at[0]; B.sy = at[1]; B.wp = null; B.dead = 0; B.hp = B.C.hp; B.hunt = false;
    for (const g of rest) { g.x = h[0] + 8000; g.y = h[1] + 8000; g.sx = g.x; g.sy = g.y; g.wp = null; g.dead = 0; }
    window.__idleRT = { a: A.id, b: B.id, dB: +ad.toFixed(1), hx: h[0], hy: h[1], Ax: A.x, Ay: A.y, Bx: B.x, By: B.y };
    return { ok: true, a: A.id, b: B.id, dB: +ad.toFixed(1), chain: IDLE_CFG.CHAIN_M, search: IDLE_CFG.SEARCH_M };
  });
  console.log('placed ' + JSON.stringify(placed));
  ok(placed.ok && placed.dB > placed.chain, `two mushrooms placed, the live one ${placed.dB} m away (past CHAIN_M ${placed.chain})`);
  if (!placed.ok) { console.log(fails + ' FAILED'); process.exit(1); }

  await p.waitForFunction(() => { Explore.tick(1 / 30); return Creatures.ready('lumen_mushroom'); }, null, { timeout: 120000, polling: 100 }).catch(() => {});

  const R = await p.evaluate(async () => {
    const ids = window.__idleRT || {}, WS = Explore.WS;
    const pin = () => {
      const A = WorldGolems.list.find((g) => g.id === ids.a), B = WorldGolems.list.find((g) => g.id === ids.b);
      if (!A || !B || ids.hx == null) return { A, B };
      if (!Explore.on) Explore.enter(ids.hx, ids.hy);
      const G = CharView.st && CharView.st.gnd; if (G) { G.path = null; G.goal = null; }
      A.x = ids.Ax; A.y = ids.Ay; A.sx = ids.Ax; A.sy = ids.Ay; A.wp = null; A.dead = 0; A.hp = 1; A.hunt = false;
      B.x = ids.Bx; B.y = ids.By; B.sx = ids.Bx; B.sy = ids.By; B.wp = null; B.dead = 0; B.hp = B.C.hp; B.hunt = false;
      for (const g of WorldGolems.list) if (g.kind === 'lumen_mushroom' && g !== A && g !== B) { g.x = ids.hx + 8000; g.y = ids.hy + 8000; g.sx = g.x; g.sy = g.y; g.wp = null; }
      return { A, B };
    };
    pin();
    for (let i = 0; i < 5; i++) Explore.tick(1 / 30);
    pin();
    const A0 = WorldGolems.list.find((g) => g.id === ids.a);
    for (let i = 0; i < 30 * 20 && !(A0 && A0.inst); i++) Explore.tick(1 / 30);
    pin();
    if (A0) { A0.hp = 1; A0.dead = 0; }
    const t0 = Explore.tick, dt = 1 / 30; Explore.tick = () => {};
    const o = { started: IdleCombat.start('lumen_mushroom'), chain: IDLE_CFG.CHAIN_M, search: IDLE_CFG.SEARCH_M };
    const m0 = IdleCombat.main(); o.kind = m0 && m0.kind; o.state0 = m0 && m0.state;
    const h0 = Explore.here();
    const tgtA = WorldGolems.list.find((g) => g.id === ids.a), tgtB = WorldGolems.list.find((g) => g.id === ids.b);
    o.ids = { a: tgtA && tgtA.id, b: tgtB && tgtB.id, dB: tgtB && h0 ? +(Math.hypot(tgtB.x - h0[0], tgtB.y - h0[1]) / WS).toFixed(1) : null };
    if (tgtA) { tgtA.hp = 1; tgtA.dead = 0; }
    const k0 = WorldGolems.W.kills;
    let f = 0, killed = false, killAt = -1, seen = {}, after = [];
    try {
      for (f = 0; f < 30 * 90; f++) {
        if (f % 150 === 0) await new Promise((r) => requestAnimationFrame(r));
        t0(dt);
        const m = IdleCombat.main(); if (!m) { o.stopped = true; break; }
        seen[m.state] = (seen[m.state] || 0) + 1;
        if (!killed && (WorldGolems.W.kills > k0 || (tgtA && tgtA.dead > 0))) {
          killed = true; killAt = f;
          const h = Explore.here();
          o.atKill = { f, state: m.state, target: m.target, aDead: !!(tgtA && tgtA.dead > 0),
            dA: tgtA ? +(Math.hypot(tgtA.x - h[0], tgtA.y - h[1]) / WS).toFixed(2) : null,
            dB: tgtB ? +(Math.hypot(tgtB.x - h[0], tgtB.y - h[1]) / WS).toFixed(2) : null };
        }
        if (killed) {
          const h = Explore.here();
          const row = { f, state: m.state, target: m.target, dB: tgtB ? +(Math.hypot(tgtB.x - h[0], tgtB.y - h[1]) / WS).toFixed(2) : null, waiting: m.state === 'waiting' };
          after.push(row);
          if (tgtB && (m.target === tgtB.id || (IdleCombat.R && IdleCombat.R.tgt === tgtB))) { o.got = row; break; }
          if (tgtB && o.atKill && row.dB < o.atKill.dB - 1 && m.state !== 'waiting') { o.got = row; o.byWalk = true; break; }
        }
      }
    } finally { Explore.tick = t0; }
    const m = IdleCombat.main(), h = Explore.here();
    o.f = f; o.secs = +(f / 30).toFixed(2); o.killed = killed; o.killAt = killAt;
    o.seen = seen; o.waited = after.length > 0 && after.every((q) => q.waiting);
    o.final = { state: m && m.state, target: m && m.target, kind: m && m.kind, stillOn: !!m,
      dB: tgtB && h ? +(Math.hypot(tgtB.x - h[0], tgtB.y - h[1]) / WS).toFixed(2) : null,
      bLive: !!(tgtB && !(tgtB.dead > 0)), aDead: !!(tgtA && tgtA.dead > 0) };
    o.vis = WorldGolems.W.kills - k0;
    window.__idleT0 = t0;
    return o;
  });
  console.log(JSON.stringify({ started: R.started, ids: R.ids, atKill: R.atKill, got: R.got, final: R.final, vis: R.vis, secs: R.secs, waited: R.waited, seen: R.seen }));
  ok(R.started && R.kind === 'lumen_mushroom', 'idle combat starts on the Lumen Mushroom');
  ok(R.killed && R.vis >= 1 && R.final.aDead, `she kills the near mushroom (vis ${R.vis}, at frame ${R.killAt})`);
  ok(R.got && R.ids && R.got.target === R.ids.b, `after the kill she targets the next nearest live mushroom (${R.got && R.got.target}) instead of waiting at the dead spawn`);
  ok(R.got && R.got.state !== 'waiting' && !R.waited, `she is walking or fighting, not sitting in waiting (state ${R.got && R.got.state})`);
  ok(R.got && (R.killAt >= 0) && (R.got.f - R.killAt) <= 30 * 4, `she starts toward it within 4 s of game time after the kill (${R.got && R.killAt >= 0 ? ((R.got.f - R.killAt) / 30).toFixed(2) : '?'} s)`);

  const W = await p.evaluate(() => {
    const ids = window.__idleRT || {}, t0 = window.__idleT0 || Explore.tick, B = WorldGolems.list.find((g) => g.id === ids.b);
    if (B) { B.dead = 200; B.hp = 0; }
    if (IdleCombat.R) { IdleCombat.R.tgt = null; IdleCombat.R.walkT = 0; if (IdleCombat.R.skip) IdleCombat.R.skip.clear(); }
    for (let i = 0; i < 12; i++) t0(1 / 30);
    const m2 = IdleCombat.main();
    const afterNone = { state: m2 && m2.state, target: m2 && m2.target, stillOn: !!m2 };
    if (m2) IdleCombat.stop('quiet');
    return afterNone;
  });
  ok(W && W.stillOn && W.state === 'waiting', 'with no live creature left in the area she waits at the spawn (idle combat stays on)');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
