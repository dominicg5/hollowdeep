// The Lumen Circle doorway (t953u, Dominic): "When trying to walk into the lumen tether circle room the doorway gets the character hung up a lot."
// Taps from several angles through the opening (and back out) must arrive on the far side within a time limit. Waits on the walker's arrival
// callback (navTo done), not fixed delays. Geometry / walking checks only, no renders.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'load' });
  await p.waitForFunction(() => !!window.HD_READY, null, { timeout: 240000 }).catch(() => {});
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok, null, { timeout: 200000 }).catch(() => {});
  const r = await p.evaluate(() => { const V = CharView, st = V.st, HM = V.HM, sim = (n) => V.sim(1 / 30, n);
    try { closeModalQuiet(); } catch (e) {} document.querySelector('nav#tabs [data-tab=home]').click(); st.paused = true; sim(30); if (HM.mode !== 'in') V.setHomeMode('in'); sim(20);
    const G = () => st.gnd, L = HM.lr && HM.lr.L, D = LUMEN_CIRCLE_CFG.DOOR, o = { door: D, L: L && { AX: L.AX, AW: L.AW, Z0: L.Z0, Z1: L.Z1, cx: L.cx, cz: L.cz } };
    const SKR_Z0 = L.CZ0 + LUMEN_CIRCLE_CFG.ROOM.WALL, doorZ = (SKR_Z0 + L.Z1) / 2; // lumenLayout: CZ0 = SKR.Z0 - WALL
    const go = (sx, sz, tx, tz) => {
      const g = G(); g.x = sx; g.z = sz; g.path = null; g.goal = null; g.stalled = 0; g.face = Math.atan2(tx - sx, tz - sz); sim(2);
      const P = V.navPlan(g, g.x, g.z, tx, tz), stall0 = g.stalled || 0; let done = false, off = 0, through = 0, f = 0;
      V.navTo(g, tx, tz, () => { done = true; });
      const lim = P ? Math.min(900, 120 + Math.ceil(V.pathLen(sx, sz, P.pts) / (2.8 * (1 / 30)))) : 240;
      while (!done && f < lim) { sim(1); f++; const q = G(); if (!q.inb(q.x, q.z)) off++; if (q.z <= L.CZ0 && q.z >= L.CZ1 && Math.abs(q.x - L.AX) <= L.AW / 2) through++; }
      let gate = 9; for (const q of [{ x: sx, z: sz }].concat((P && P.pts) || [])) gate = Math.min(gate, Math.hypot(q.x - L.AX, q.z - doorZ));
      const q = G();
      return { sx, sz, tx, tz, done, stalled: (q.stalled || 0) > stall0, timedOut: !done && f >= lim, f, lim, off, through,
        at: [+q.x.toFixed(2), +q.z.toFixed(2)], d: +Math.hypot(q.x - tx, q.z - tz).toFixed(2),
        side: q.z < L.Z1 - 0.2 ? 'lumen' : q.z > SKR_Z0 + 0.2 ? 'skill' : 'corr', gate: +gate.toFixed(2), nPts: ((P && P.pts) || []).length };
    };
    o.skrZ0 = SKR_Z0; o.doorZ = +doorZ.toFixed(3);
    // from the Skill Tree room into the Lumen Circle room, then back out, including off-axis starts (around the tree) and off-axis taps
    o.runs = [
      go(L.AX, -5.6, L.cx, L.cz),
      go(-6.5, -7.0, L.cx, L.cz),
      go(1.0, -6.0, L.cx, L.cz),
      go(-6.0, -12.0, L.cx + 1.5, L.cz),
      go(0.6, -12.0, L.cx - 1.4, L.cz - 1.2),
      go(L.cx, L.cz, L.AX, -5.6),
      go(L.cx + 1.5, L.cz - 1.0, 1.0, -6.0),
      go(L.cx - 2.0, L.cz + 1.0, -6.5, -7.0)
    ];
    o.inbDoor = !!(G().inb(L.AX, doorZ) && G().inb(L.AX, SKR_Z0 + 0.2) && G().inb(L.AX, L.Z1 - 0.2)
      && G().inb(L.AX + (L.AW / 2 - D.CLEAR) - 0.02, doorZ) && !G().inb(L.AX + L.AW, doorZ));
    return o;
  }).catch((e) => ({ err: e.message + ' ' + e.stack }));
  console.log(JSON.stringify(r).slice(0, 4000));
  ok(!r.err, 'ran ' + (r.err || ''));
  if (!r.err) {
    ok(r.door && r.door.CLEAR > 0 && r.door.MOUTH >= 0.8 && r.door.FUNNEL > 0 && r.door.PORCH > 0, `doorway numbers live in LUMEN_CIRCLE_CFG.DOOR ${JSON.stringify(r.door)}`);
    ok(r.inbDoor, 'the walkway and a short porch either side are standable on the centre line; the wall beside the opening is not');
    r.runs.forEach((q, i) => {
      const inward = q.sz > r.L.Z1 && q.tz < r.L.Z1, want = inward ? 'lumen' : 'skill';
      ok(q.done && !q.stalled && !q.timedOut && q.off === 0 && q.d < 0.35 && q.side === want && q.through > 0 && q.gate < 0.35,
        `run ${i + 1} (${q.sx.toFixed(1)}, ${q.sz.toFixed(1)}) -> (${q.tx.toFixed(1)}, ${q.tz.toFixed(1)}): arrives ${want} through the doorway, no hang ${JSON.stringify(q)}`);
    });
  }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();
