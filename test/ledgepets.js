// (Dominic 6 Dec 2026) On the Ledge, equipped beasts and the Mole still follow; the same round
// side buttons (Map, Bag, Skills, Idle Menu) are available; entering the Ledge always starts at
// the front door, even if the Basement was the last saved area. Waits on game state (CharView.sim),
// not delays. Optional stills: SHOT_DIR, or SHOT=path for the follow still.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
const SHOT_DIR = process.env.SHOT_DIR || '';
const SHOT = process.env.SHOT || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    await p.addInitScript(() => { if (!sessionStorage.getItem('ldpets')) { sessionStorage.setItem('ldpets', '1'); localStorage.clear(); } });
    await p.goto(URL + '?quality=mobile&t=' + Date.now(), { timeout: 120000, waitUntil: 'load' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function' && !!window.HD_READY, null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof Explore !== 'undefined' && Explore.on && CharView.st && CharView.st.gnd && typeof Companion !== 'undefined' && typeof Beasts !== 'undefined' && typeof Mole !== 'undefined', null, { timeout: 400000 });
    const E = (fn, a) => p.evaluate(fn, a);
    // advance the Ledge (or the map) until cond() holds; cond runs in the page
    const until = async (cond, max, arg) => {
      for (let c = 0; c < 80; c++) {
        const r = await p.evaluate(([cond, arg]) => {
          const f = eval('(' + cond + ')');
          for (let i = 0; i < 30; i++) {
            if (f(arg)) return true;
            if (CharView.st && CharView.st.home) CharView.sim(1 / 30, 1);
            else if (typeof Explore !== 'undefined' && Explore.on) Explore.tick(1 / 30);
          }
          return f(arg);
        }, [cond, arg]);
        if (r) return true;
        await new Promise((r) => setTimeout(r, 80));
        if (c * 1 > max) break;
      }
      return false;
    };

    await E(() => { window.__sp = ['lumen_mushroom', 'tin_golem']; window.__u = __sp.map((id) => { const q = Beasts.dev.grant(id); return q && q.uid != null ? q.uid : (Beasts.owned().find((o) => o.id === id) || {}).uid; }); Equip.setCompanion('beast:' + __u[0], true); Companion.sync(); });
    const U = await E(() => __u);
    ok(U.every((u) => u >= 1), 'two beasts granted ' + JSON.stringify(U));
    const k0 = 'beast:' + U[0];
    ok(await until(`(k) => { const s = Companion.state(k); return s.built && s.visible; }`, 300, k0), 'on the map the Pet-slot beast is built and following');

    // 1. a saved Basement area must not win: entering the Ledge always starts at the front door
    const door = await E((k) => {
      Basement.saveArea('basement');
      const was = Basement.area();
      try { closeModalQuiet(); } catch (e) {}
      document.querySelector('nav#tabs [data-tab=home]').click();
      CharView.st.paused = true;
      CharView.sim(1 / 30, 45);
      const V = CharView, HM = V.HM, G = V.st.gnd, doorX = HM.dx, doorZ = HM.FZ - 0.75;
      return { was, home: !!V.st.home, mode: HM.mode, area: V.bsArea, bsmt: !!(G && G.bsmt), saved: Basement.area(),
        x: G && G.x, z: G && G.z, doorX, doorZ, d: G ? Math.hypot(G.x - doorX, G.z - doorZ) : null };
    }, k0);
    console.log('enter', JSON.stringify(door));
    ok(door.was === 'basement' && door.home && door.mode === 'in' && door.area === 'ledge' && !door.bsmt && door.saved === 'ledge', 'entering the Ledge ignores a saved Basement and opens the Ledge rooms ' + JSON.stringify({ was: door.was, area: door.area, saved: door.saved, bsmt: door.bsmt }));
    ok(door.d != null && door.d < 0.6, 'she stands at the front door (' + (door.d != null ? door.d.toFixed(2) : '?') + ' m from the door spawn)');

    // 2. equipped followers (the Pet-slot beast; the Mole is off) stand beside her and walk with her
    ok(await until(`(k) => { const s = Companion.state(k); return s.built && s.visible && s.x != null && s.d != null && s.d < 8; }`, 300, k0), 'the Pet-slot beast is on the Ledge beside her');
    const B0 = await E((k) => { CharView.sim(1 / 30, 10); const s = Companion.state(k), G = CharView.st.gnd; return { s, ids: Companion.ids(), mole: Mole.on, parent: s.parent, her: G ? [G.x, G.z] : null, area: CharView.bsArea }; }, k0);
    ok(B0.ids.includes(U[0]) && B0.s.d != null && B0.s.d < 8 && !B0.mole && B0.area === 'ledge', 'beast follower is in the Ledge scene (' + (B0.s.d || 0).toFixed(1) + ' m), Mole off ' + JSON.stringify({ d: B0.s.d, parent: B0.parent, ids: B0.ids, visible: B0.s.visible }));

    if (SHOT_DIR) {
      await E(() => { const o = CharView.st.orb; if (o) { o.az = 0.3; o.el = 0.55; o.d = 10; } CharView.st.camSnap = true; CharView.advance(1 / 30, 2); });
      await p.screenshot({ path: SHOT_DIR + '/enter_front_door.png', timeout: 60000 });
    }

    const walk = await E((k) => {
      const G = CharView.st.gnd, HM = CharView.HM, z = HM.FZ - 5.5, x = HM.dx;
      window.__her0 = [G.x, G.z];
      window.__pet0 = { x: Companion.state(k).x, y: Companion.state(k).y };
      CharView.navTo(G, x, z);
      return { from: window.__her0, to: [x, z], planned: !!(G.path && G.path.length) };
    }, k0);
    ok(walk.planned && Math.hypot(walk.to[0] - walk.from[0], walk.to[1] - walk.from[1]) > 3, 'a walk deeper into the Ledge is planned ' + JSON.stringify(walk));
    ok(await until(`() => { const G = CharView.st.gnd; return !G.goal && Math.hypot(G.x - __her0[0], G.z - __her0[1]) > 2.5; }`, 400), 'she walked further into the Ledge');
    // give the follower a moment to catch up / leave its start
    await until(`(k) => { const s = Companion.state(k); return s.d != null && s.d < 8 && Math.hypot(s.x - __pet0.x, s.y - __pet0.y) > 1.2; }`, 300, k0);
    const B1 = await E((k) => {
      const s = Companion.state(k), G = CharView.st.gnd, herMoved = Math.hypot(G.x - __her0[0], G.z - __her0[1]), petMoved = Math.hypot(s.x - __pet0.x, s.y - __pet0.y);
      return { d: s.d, herMoved, petMoved, mode: s.mode, visible: s.visible, x: s.x, y: s.y, her: [G.x, G.z] };
    }, k0);
    console.log('follow', JSON.stringify(B1));
    ok(B1.herMoved > 2.5 && B1.petMoved > 1.2 && B1.d < 8 && B1.visible, 'the beast moved with her (she ' + B1.herMoved.toFixed(1) + ' m, it ' + B1.petMoved.toFixed(1) + ' m, now ' + (B1.d || 0).toFixed(1) + ' m away)');

    // the Mole, put back in the Pet slot, also follows on the Ledge
    await E(() => { Beasts.unequipActive(0); Equip.setCompanion('mole', true); Companion.sync(); });
    ok(await until(`() => Mole.on && Mole.M.pos && Mole.M.g && Mole.M.g.visible && Mole.dist() != null && Mole.dist() < 8`, 200), 'the Mole follows on the Ledge from the Pet slot');
    const M1 = await E(() => ({ d: Mole.dist(), vis: !!(Mole.M.g && Mole.M.g.visible), ids: Companion.ids() }));
    ok(M1.d != null && M1.d < 6 && M1.vis && M1.ids.length === 0, 'Mole is beside her (' + (M1.d || 0).toFixed(1) + ' m), no beast follower left');

    if (SHOT_DIR || SHOT) {
      await E(() => { const o = CharView.st.orb; if (o) { o.az = 0.45; o.el = 0.5; o.d = 9; } CharView.st.camSnap = true; CharView.advance(1 / 30, 3); });
      await p.screenshot({ path: (SHOT_DIR ? SHOT_DIR + '/following.png' : SHOT), timeout: 60000 });
    }

    // 3. the same play HUD stack is on the Ledge and the backpack opens
    const HUD = await E(() => {
      if (typeof Explore !== 'undefined' && Explore.drillHud) Explore.drillHud();
      const vis = (id) => { const e = document.getElementById(id); if (!e) return { id, on: false, missing: true }; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { id, on: e.classList.contains('on'), display: cs.display, w: r.width, h: r.height, x: r.x, y: r.y, parent: e.parentNode && e.parentNode.id }; };
      const ids = ['exMapBtn', 'exBagBtn', 'exSkillsBtn', 'idleHud'];
      const before = ids.map(vis);
      document.getElementById('exBagBtn') && document.getElementById('exBagBtn').click();
      const bag = !!(document.getElementById('bagSheet') && document.getElementById('bagSheet').classList.contains('on'));
      if (typeof Craft !== 'undefined' && Craft.sheetOn && Craft.sheetOn()) Craft.sheet(false);
      return { before, bag, home: !!CharView.st.home };
    });
    console.log('hud', JSON.stringify(HUD));
    const shown = (id) => HUD.before.find((q) => q.id === id);
    ok(shown('exMapBtn').on && shown('exMapBtn').display !== 'none' && shown('exMapBtn').w > 20, 'Map button is on the Ledge');
    ok(shown('exBagBtn').on && shown('exBagBtn').display !== 'none' && shown('exBagBtn').w > 20, 'Bag button is on the Ledge');
    ok(shown('exSkillsBtn').on && shown('exSkillsBtn').display !== 'none' && shown('exSkillsBtn').w > 20, 'Skills button is on the Ledge');
    ok(shown('idleHud').on && shown('idleHud').display !== 'none' && shown('idleHud').w > 20, 'Idle Menu button is on the Ledge');
    ok(HUD.bag, 'tapping Bag on the Ledge opens the backpack');
    const parents = HUD.before.map((q) => q.parent);
    ok(parents.every((x) => x === 'charWrap'), 'the stack is parented to the Ledge view, not the hidden map wrap ' + JSON.stringify(parents));

    if (SHOT_DIR) {
      await E(() => { const o = CharView.st.orb; if (o) { o.az = 0.2; o.el = 0.55; o.d = 11; } CharView.st.camSnap = true; CharView.advance(1 / 30, 2); });
      await p.screenshot({ path: SHOT_DIR + '/buttons.png', timeout: 60000 });
    }

    ok(errs.length === 0, 'no page errors ' + JSON.stringify(errs.slice(0, 4)));
  } finally { await b.close(); }
  console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
