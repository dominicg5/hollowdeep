// t855u/t856u (Dominic: 'The mole is sinking into the ground in some areas' / 'No in the map'):
// on the overworld (Explore), the pet mole's feet sit on the visible ground at many roam points (ore fields,
// the ledge door, a walkable grid, along a follow path) — not the bare terrain under the ore_ground overlay.
// World golems use the same Explore.hAt, so they are checked at their live placements too.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(String(e.message)));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'commit' });
  await p.waitForFunction(() => typeof setTab === 'function', null, { timeout: 120000 });
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok, null, { timeout: 180000 });
  await p.waitForTimeout(600);
  await p.evaluate(() => {
    const F = Explore.ledgeFront(); const k = Explore.reach(F.x + Explore.WS * 30, F.y + Explore.WS * 30);
    Explore.enter(k[0], k[1]);
  });
  await p.waitForFunction(() => Explore.on && Mole && Mole.on && Mole.M && Mole.M.pos, null, { timeout: 60000 });
  await p.waitForFunction(() => Mole.M.g && Mole.M.g.userData && Mole.M.g.userData.inst, null, { timeout: 60000 }).catch(() => {});
  await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const WS = Explore.WS, out = { WS, mole: [], golem: [], path: [], nOre: 0 };
    const onRoot = (x, y) => {
      const NV = Explore.NV, C = Explore.C, REG = Explore.REG;
      if (!NV || !NV.root) return false;
      const i = Math.max(0, Math.min(NV.nx - 1, Math.floor((x - REG.X0) / C)));
      const j = Math.max(0, Math.min(NV.ny - 1, Math.floor((y - REG.Y0) / C)));
      return !!NV.root[j * NV.nx + i];
    };
    const rest = (x, y, tag) => {
      // Mole.tick recalls the pet if it is > 60 m from her, so stand her at the sample too (save/restore Explore origin).
      const G = CharView.st.gnd, O = Explore.EX.O, saved = { ox: O.x, oy: O.y, gx: G && G.x, gz: G && G.z };
      O.x = x; O.y = y; if (G) { G.x = 0; G.z = 0; }
      Mole.M.pos = [x, y]; Mole.M.path = null; Mole.M.st = 'follow'; Mole.M.hk = 0; Mole.M.hop = 0; Mole.M.cool = 1; Mole.M.fetch = null;
      Mole.tick(1 / 30); Mole.tick(0);
      const gy = Mole.M.g.position.y, surf = Explore.surfH(x, y), hAt = Explore.hAt(x, y), mesh = M3.meshH(x, y);
      const bridge = !!Explore.onBridge(x, y, 0), root = !bridge && onRoot(x, y);
      const row = { tag, x, y, gy, surf, hAt, mesh, bridge, root, dSnapM: +((gy - hAt) / WS).toFixed(3), dSurfM: +((gy - surf) / WS).toFixed(3), dHatM: +((hAt - surf) / WS).toFixed(3), dMeshM: +((mesh - surf) / WS).toFixed(3) };
      O.x = saved.ox; O.y = saved.oy; if (G && saved.gx != null) { G.x = saved.gx; G.z = saved.gz; }
      return row;
    };
    const spots = (Explore.oreSpots() || []).filter((s) => !s.cliff); out.nOre = spots.length;
    for (const s of spots) {
      out.mole.push(rest(s.x, s.y, 'ore'));
      out.mole.push(rest(s.x + s.R * 0.4, s.y, 'oreR'));
      out.mole.push(rest(s.x, s.y + s.R * 0.4, 'oreF'));
    }
    const h = Explore.here(), F = Explore.ledgeFront();
    out.mole.push(rest(h[0], h[1], 'here'));
    out.mole.push(rest(F.x + WS * 2, F.y + WS * 2, 'door'));
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
      if (!i && !j) continue;
      out.mole.push(rest(h[0] + i * 80, h[1] + j * 80, 'grid'));
    }
    // a short follow path: leave it behind, let it walk back, sample along the way
    const hx = h[0], hy = h[1];
    Mole.M.pos = [hx + WS * 14, hy]; Mole.M.path = null; Mole.M.st = 'follow'; Mole.M.hk = 0;
    for (let i = 0; i < 80; i++) {
      Mole.tick(1 / 30);
      if (i % 8 === 0) {
        const x = Mole.M.pos[0], y = Mole.M.pos[1], surf = Explore.surfH(x, y), gy = Mole.M.g.position.y;
        out.path.push({ i, x, y, gy, surf, hop: Mole.M.hk, dSurfM: +((gy - surf) / WS).toFixed(3) });
      }
    }
    try {
      const GL = (typeof WorldGolems !== 'undefined') && WorldGolems.list;
      const arr = GL;
      if (Array.isArray(arr)) for (const g of arr.slice(0, 80)) {
        if (!g || g.x == null || (g.dead && g.dead > 0)) continue;
        const surf = Explore.surfH(g.x, g.y), hAt = Explore.hAt(g.x, g.y);
        const gy = (g.inst && g.inst.root && g.inst.root.position) ? g.inst.root.position.y : hAt;
        out.golem.push({ kind: g.kind, x: g.x, y: g.y, gy, surf, hAt, dSurfM: +((gy - surf) / WS).toFixed(3) });
      }
    } catch (e) { out.golemErr = e.message; }
    return out;
  });
  const TOL = 0.05; // 5 cm: feet on the visible surface (resting, no hop)
  // bridges / root backs use deckH / rootH (hAt), not surfH — only require gy == hAt there
  const bad = r.mole.filter((s) => Math.abs(s.dSnapM) > TOL || (!(s.bridge || s.root) && (Math.abs(s.dSurfM) > TOL || Math.abs(s.dHatM) > 0.01)));
  const oreBad = r.mole.filter((s) => String(s.tag).startsWith('ore') && (Math.abs(s.dSurfM) > TOL || Math.abs(s.dHatM) > 0.01));
  ok(r.nOre >= 5 && r.mole.length > 40, 't855u: sampled ore fields, the door, and a roam grid (' + r.mole.length + ' points, ' + r.nOre + ' ore fields)');
  ok(bad.length === 0 && oreBad.length === 0, 't855u/t856u: at every roam point the mole\'s feet snap to Explore.hAt, and off bridges/roots hAt is the visible ground (surfH, including ore_ground) within 5 cm — not the bare terrain under the dirt overlay: ' + JSON.stringify({ n: r.mole.length, nOreBad: oreBad.length, bad: bad.slice(0, 8), worst: r.mole.slice().sort((a, b) => Math.abs(b.dSurfM) - Math.abs(a.dSurfM))[0] }));
  const pbad = r.path.filter((s) => s.dSurfM < -TOL && (s.hop || 0) < 0.2);
  ok(r.path.length >= 5 && pbad.length === 0, 't855u: along a follow path its paws do not drop under the visible ground (hop may lift them): ' + JSON.stringify({ n: r.path.length, pbad: pbad.slice(0, 6) }));
  const gbad = (r.golem || []).filter((s) => Math.abs(s.dSurfM) > TOL);
  ok(!r.golemErr && (r.golem.length === 0 || gbad.length === 0), 't855u: world golems (same Explore.hAt placement) also sit on the visible ground: ' + JSON.stringify({ n: r.golem.length, gbad: gbad.slice(0, 6), err: r.golemErr || null }));
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(fails ? fails + ' FAIL' : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
