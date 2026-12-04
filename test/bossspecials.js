// (Dominic 4 Dec 2026) Boss specials: Heartwood Kirin's Heartwood Pulse, Gleamhorn Unicorn's Prism Lance (both every 3rd attack, 1.5x Str), and the Caldera Snail's fireball on the map and in idle.
// A: the data table + small API. B: Kirin on the map (cadence, overlay, hit / "Dodged"). C: Unicorn (bolt launched at the hold, hit / "Dodged"). D: the snail (no instant bite; the damage lands with the shot). E: the idle rate counts the specials.
// The game is stepped by hand (Explore.tick stubbed, the real one called with a fixed dt) and every wait is on a game event.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(URL);
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function' && typeof BossSpecials !== 'undefined', null, { timeout: 180000 });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 240000 });
    // A. the table and the API
    const A = await p.evaluate(() => { const T = BossSpecials.table, K = { id: 'heartwood_kirin' }, Un = { id: 'gleamhorn_unicorn', str: 5 }, Sn = { id: 'caldera_snail' };
      return { every: T.EVERY, mult: T.MULT, rows: Object.keys(T.rows || T.BOSSES || T).filter((k) => /kirin|unicorn/.test(k)), of: [!!BossSpecials.of(K), !!BossSpecials.of(Un), !!BossSpecials.of(Sn)], due: [1, 2, 3, 4, 5, 6].map((n) => BossSpecials.due(K, n)), str5: BossSpecials.str(Un), str8: BossSpecials.str({ id: 'gleamhorn_unicorn', str: 8 }), rr: BossSpecials.rateRow(Un), rn: BossSpecials.rateRow(Sn) }; });
    console.log(JSON.stringify(A));
    ok(A.every === 3 && A.mult === 1.5, 'the table holds EVERY 3 and MULT 1.5');
    ok(A.of.join() === 'true,true,false', 'a special for the Kirin and the Unicorn only (not the snail)');
    ok(A.due.join() === 'false,false,true,false,false,true', 'due on every 3rd attack');
    ok(A.str5 === 8 && A.str8 === 12, 'the special rolls at 1.5x Strength (5 -> 8, 8 -> 12)');
    ok(A.rr && A.rr.every === 3 && A.rr.str === 8 && A.rn === null, 'rateRow feeds the idle rate (every 3, 1.5x Str); none for others');
    // E. the idle rate: the specials are extra incoming damage on their cooldown, no dodges
    const E = await p.evaluate(() => { const st = { str: 10, acc: 60, def: 5, hp: 100, parry: 0 }, base = { level: 20, hp: 60, def: 10, str: 6, acc: 60, atkS: 3, xp: 100, respawnS: 30 }, a = IdleCombat.rate(base, { stats: st, anySword: true, noPack: true }), b2 = IdleCombat.rate(Object.assign({}, base, { sp: { every: 3, str: 9 } }), { stats: st, anySword: true, noPack: true });
      const q = a.q, Es = q * 9 + (1 - q) * 9 / 2; return { a: a.Ec, ea0: a.Ea, ea: b2.Ea, want: (2 * a.Ec + Es) / 3, dk0: a.Dk, dk: b2.Dk }; });
    console.log(JSON.stringify(E));
    ok(Math.abs(E.ea0 - E.a) < 1e-9, 'no special: the average incoming damage is the plain attack');
    ok(Math.abs(E.ea - E.want) < 1e-6 && E.dk > E.dk0, 'with a special: (2 x plain + special) / 3 per attack, so the fight costs more HP');
    // the arena: one beast near her on open ground, the game stepped by hand
    await p.evaluate(() => { window.__t0 = window.__t0 || Explore.tick; Explore.tick = () => {}; window.__step = (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) window.__t0(dt); };
      window.__log = []; const fh = Combat.fightHurt; Combat.fightHurt = function (F, d) { window.__log.push(['hurt', Math.round(d)]); return fh.apply(this, arguments); }; });
    const arena = (kind, dM) => p.evaluate(async ([kind, dM]) => {
      S.combat.xp = Math.ceil(Combat.xpTo(30)); Equip.unequipAll(); Craft.bag(); if (Craft.have('tool:sword_iron') < 1) Craft.add('bag', 'tool:sword_iron', 1); Equip.freeHandsForSwords(); Equip.equipSword('iron', 'R'); WorldGolems.W.F = null; save(); WorldGolems.init();
      const g = WorldGolems.list.find((q) => q.kind === kind); if (!g) return { ok: false, why: 'no ' + kind };
      const F0 = Explore.ledgeFront(), home = Explore.reach(F0.x + Explore.WS * 8, F0.y + Explore.WS * 8); Explore.enter(home[0], home[1]); for (let i = 0; i < 8; i++) window.__t0(1 / 30);
      const h = Explore.here(), WS = Explore.WS; let spot = null; for (let k = 0; k < 16 && !spot; k++) { const a = k * Math.PI / 8, x = h[0] + Math.cos(a) * WS * dM, y = h[1] + Math.sin(a) * WS * dM, rr = Explore.reach(x, y); if (Math.hypot(rr[0] - x, rr[1] - y) / WS < 0.5) spot = rr; }
      if (!spot) return { ok: false, why: 'nospot' }; g.x = spot[0]; g.y = spot[1]; g.sx = g.x; g.sy = g.y; g.wp = null; g.dead = 0; g.hunt = false; g.hp = g.C.hp;
      for (const q of WorldGolems.list) if (q !== g) { q.x = h[0] + 9000; q.y = h[1] + 9000; q.sx = q.x; q.sy = q.y; q.wp = null; }
      window.__g = g; for (let i = 0; i < 900 && !g.inst; i++) { window.__t0(1 / 30); if (i % 20 === 19) await new Promise((r) => setTimeout(r, 150)); }
      document.querySelectorAll('.golemNum').forEach((e) => e.remove()); window.__log.length = 0; return { ok: !!g.inst, atk: g.C.atkS }; }, [kind, dM]);
    // steps until f() or n steps, each a game step; real time passes between batches so the projectile loop and the model loads run
    const until = (f, n = 1500) => p.evaluate(async ([f, n]) => { const fn = new Function('g', 'return (' + f + ')'); for (let i = 0; i < n; i++) { window.__t0(1 / 30); if (fn(window.__g)) return { i, ok: true }; if (i % 10 === 9) await new Promise((r) => setTimeout(r, 20)); } return { i: n, ok: false }; }, [f, n]);
    const nums = () => p.evaluate(() => [...document.querySelectorAll('.golemNum')].map((e) => e.textContent));
    const shots = () => p.evaluate(() => { const pr = window.__g.inst && window.__g.inst.root.parent; return pr ? pr.children.filter((c) => c.isGroup && c.children.length === 2 && c.children[1].isSprite && c.visible).length : -1; });
    // B. the Kirin: attack 1 and 2 are ordinary, 3 is the pulse
    const k = await arena('heartwood_kirin', 5); ok(k.ok, 'the Kirin is on the map (' + JSON.stringify(k) + ')');
    await p.evaluate(() => { const g = window.__g; g.hunt = true; g.atkT = 0; g.atkN = 0; window.__starts = []; const was = g.spec; window.__watch = setInterval(() => {}, 1000); });
    const seen = await p.evaluate(async () => { const g = window.__g, out = []; let last = null; for (let i = 0; i < 1500 && out.length < 3; i++) { window.__t0(1 / 30); if (g.spec && g.spec !== last) { last = g.spec; out.push({ atkN: g.atkN, overlay: !!(g.inst.bs && g.inst.bs.parts && g.inst.bs.parts.length) }); } if (i % 10 === 9) await new Promise((r) => setTimeout(r, 15)); if (out.length && g.atkN >= 7) break; } return { out, atkN: g.atkN }; });
    console.log(JSON.stringify(seen));
    ok(seen.out.length >= 1 && seen.out[0].atkN === 3, 'the first special is the 3rd attack (not the 1st or 2nd)');
    ok(seen.out.every((s) => s.atkN % 3 === 0) && seen.out.every((s) => s.overlay), 'every special is on a 3rd attack and has its horn / mane overlay built');
    // a fresh pulse with her inside the ring: one roll at 1.5x Str, or a Miss; never Dodged
    await p.evaluate(() => { const g = window.__g; g.spec = null; g.once = 0; g.hunt = true; g.atkN = 2; g.atkT = 0; document.querySelectorAll('.golemNum').forEach((e) => e.remove()); window.__log.length = 0; });
    let r = await until('g.spec && g.spec.fired', 600); ok(r.ok, 'the pulse fires after its hold (t >= 0.7 s)'); const tFire = await p.evaluate(() => window.__g.spec.t); ok(tFire >= 0.69 && tFire < 0.9, 'the hold is ~0.7 s (' + tFire.toFixed(2) + ')');
    r = await until('!g.spec', 200); const nIn = await nums(), logIn = await p.evaluate(() => window.__log.slice());
    ok(!nIn.includes('Dodged') && (logIn.length === 1 || nIn.includes('Miss') || nIn.includes('Parry')), 'inside the ring: one damage roll (' + JSON.stringify(logIn) + ' ' + JSON.stringify(nIn) + ')');
    // and with her outside: Dodged, no damage
    await p.evaluate(() => { const g = window.__g; g.spec = null; g.once = 0; g.hunt = true; g.atkN = 2; g.atkT = 0; document.querySelectorAll('.golemNum').forEach((e) => e.remove()); window.__log.length = 0; });
    r = await until('g.spec && g.spec.t > 0.3', 400); await p.evaluate(() => { const g = window.__g, h = Explore.here(), WS = Explore.WS, a = Math.atan2(g.y - h[1], g.x - h[0]); g.x = h[0] + Math.cos(a) * WS * 14; g.y = h[1] + Math.sin(a) * WS * 14; g.sx = g.x; g.sy = g.y; });
    r = await until('!g.spec', 200); const nOut = await nums(), logOut = await p.evaluate(() => window.__log.slice());
    ok(nOut.includes('Dodged') && logOut.length === 0, 'outside the ring: "Dodged" and no damage (' + JSON.stringify(nOut) + ')');
    // C. the Unicorn: the bolt leaves at the hold; it is a shot in flight, then 1.5x Str on landing, or Dodged
    const u = await arena('gleamhorn_unicorn', 5); ok(u.ok, 'the Unicorn is on the map');
    await p.evaluate(() => { const g = window.__g; g.hunt = true; g.atkN = 2; g.atkT = 0; });
    r = await until('g.spec && g.spec.t > 0.3', 600); let n0 = await shots(); ok(r.ok && n0 === 0, 'during the charge there is no bolt yet');
    r = await until('g.spec && g.spec.fired', 100); await p.evaluate(() => new Promise((r2) => setTimeout(r2, 60))); const n1 = await shots(); ok(r.ok && n1 === 1, 'the bolt is in flight after the hold');
    await p.evaluate(() => { document.querySelectorAll('.golemNum').forEach((e) => e.remove()); window.__log.length = 0; });
    r = await until('true', 0);
    const land = await p.evaluate(async () => { const pr = window.__g.inst.root.parent, cnt = () => pr.children.filter((c) => c.isGroup && c.children.length === 2 && c.children[1].isSprite && c.visible).length; for (let i = 0; i < 400 && cnt(); i++) { window.__t0(1 / 30); await new Promise((r2) => setTimeout(r2, 25)); } await new Promise((r2) => setTimeout(r2, 60)); return { left: cnt(), log: window.__log.slice(), nums: [...document.querySelectorAll('.golemNum')].map((e) => e.textContent) }; });
    console.log(JSON.stringify(land)); ok(land.left === 0 && (land.log.length === 1 || land.nums.includes('Miss')) && !land.nums.includes('Dodged'), 'the bolt landed on her: one roll');
    await p.evaluate(() => { const g = window.__g; g.spec = null; g.once = 0; g.hunt = true; g.atkN = 2; g.atkT = 0; document.querySelectorAll('.golemNum').forEach((e) => e.remove()); window.__log.length = 0; });
    r = await until('g.spec && g.spec.fired', 600); await p.evaluate(() => { const h = Explore.here(), WS = Explore.WS, g = window.__g, a = Math.atan2(h[1] - g.y, h[0] - g.x) + Math.PI / 2, x = h[0] + Math.cos(a) * WS * 9, y = h[1] + Math.sin(a) * WS * 9, rr = Explore.reach(x, y); Explore.enter(rr[0], rr[1]); });
    const dodge = await p.evaluate(async () => { const pr = window.__g.inst.root.parent, cnt = () => pr.children.filter((c) => c.isGroup && c.children.length === 2 && c.children[1].isSprite && c.visible).length; for (let i = 0; i < 400 && cnt(); i++) { window.__t0(1 / 30); await new Promise((r2) => setTimeout(r2, 25)); } await new Promise((r2) => setTimeout(r2, 60)); return { log: window.__log.slice(), nums: [...document.querySelectorAll('.golemNum')].map((e) => e.textContent) }; });
    console.log(JSON.stringify(dodge)); ok(dodge.nums.includes('Dodged') && dodge.log.length === 0, 'she stepped out of the way: "Dodged"');
    // D. the snail: the shot leaves at the hit time (no instant bite), the damage lands with it
    const s = await arena('caldera_snail', 4); ok(s.ok, 'the snail is on the map');
    await p.evaluate(() => { const g = window.__g; g.hunt = true; g.atkT = 0; });
    r = await until('g.once > 0', 200); const pre = await p.evaluate(() => window.__log.length); r = await until('true', 0);
    const fired = await p.evaluate(async () => { const g = window.__g, pr = g.inst.root.parent, cnt = () => pr.children.filter((c) => c.isGroup && c.children.length === 2 && c.children[1].isSprite && c.visible).length; let i = 0; for (; i < 200 && !cnt(); i++) { window.__t0(1 / 30); await new Promise((r2) => setTimeout(r2, 10)); } return { i, shot: cnt(), log: window.__log.length }; });
    console.log(JSON.stringify(fired)); ok(pre === 0 && fired.shot === 1 && fired.log === 0, 'the fireball leaves at the hit time and nothing is rolled yet');
    const sl = await p.evaluate(async () => { const pr = window.__g.inst.root.parent, cnt = () => pr.children.filter((c) => c.isGroup && c.children.length === 2 && c.children[1].isSprite && c.visible).length; for (let i = 0; i < 400 && cnt(); i++) { window.__t0(1 / 30); await new Promise((r2) => setTimeout(r2, 25)); } await new Promise((r2) => setTimeout(r2, 60)); return { log: window.__log.slice(), nums: [...document.querySelectorAll('.golemNum')].map((e) => e.textContent) }; });
    console.log(JSON.stringify(sl)); ok(sl.log.length === 1 || sl.nums.includes('Miss') || sl.nums.includes('Dodged'), 'the damage is rolled when the fireball lands (or "Dodged")');
    ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  } catch (e) { console.log('FAIL exception ' + (e && e.stack || e)); fails++; }
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
