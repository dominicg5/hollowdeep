// (Dominic 7 Dec 2026) tap directly on a follower beast (Explore map) and on a Basement beast: the right beast's pet view (feed) opens, at several points on each; no combat on her own beast.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { if (!sessionStorage.getItem('btap')) { sessionStorage.setItem('btap', '1'); localStorage.clear(); } });
    await p.goto(URL + '?quality=mobile&t=' + Date.now(), { timeout: 120000, waitUntil: 'load' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof Explore !== 'undefined' && Explore.on && CharView.st.gnd && typeof Companion !== 'undefined', null, { timeout: 900000 });
    const E = (fn, a) => p.evaluate(fn, a);
    const until = async (cond, tries) => { for (let c = 0; c < (tries || 80); c++) { const r = await E((cond) => { const f = eval('(' + cond + ')'); for (let i = 0; i < 30; i++) { if (f()) return true; Explore.tick(1 / 30); } return f(); }, cond); if (r) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };
    // spy on the pet view and on golem engage / combat
    await E(() => { window.__opened = []; const o = PetView.open; PetView.open = function (ref) { __opened.push(ref && ref.uid); return o.apply(this, arguments); };
      Explore.build(); window.__u = ['pebblepuff', 'tin_golem', 'lumen_mushroom'].map((id) => { const q = Beasts.dev.grant(id); return q.uid; }); Equip.setCompanion('beast:' + __u[0], true); Companion.sync(); });
    ok(await until(`() => { const s = Companion.state('beast:' + __u[0]); return s.built && s.visible && s.mode === 'idle'; }`), 'follower built and idle beside her');
    // points on the follower: along her feet-to-head line and to either side of it (fractions of her projected height)
    const PTS = [[0, 0.1], [0, 0.35], [0, 0.6], [0, 0.9], [-0.3, 0.5], [0.3, 0.5], [-0.25, 0.2], [0.25, 0.8]];
    const onScreen = (x, y) => x >= 1 && y >= 1 && x <= 389 && y <= 843;
    const fol = [], U0 = await E(() => __u[0]);
    for (const [fx, fy] of PTS) { const G = await E(() => { const r = Companion.rec('beast:' + __u[0]), a = M3.project(r.x, r.y, 0), t = M3.project(r.x, r.y, r.h * r.I.root.scale.x / r.sc);
        const cv = document.getElementById('cityCanvas'), cr = cv.getBoundingClientRect(); __opened.length = 0; if (PetView.isOpen()) PetView.close(); return { a, t, o: [cr.left, cr.top] }; });
      const H = Math.hypot(G.t[0] - G.a[0], G.t[1] - G.a[1]); let sx0 = fx, cx = G.o[0] + G.a[0] + (G.t[0] - G.a[0]) * fy + fx * H, cy = G.o[1] + G.a[1] + (G.t[1] - G.a[1]) * fy;
      if (!onScreen(cx, cy)) { sx0 = -fx; cx = G.o[0] + G.a[0] + (G.t[0] - G.a[0]) * fy + sx0 * H; } /* (the follower can stand at the screen edge: mirror a side point that falls off screen) */
      await p.touchscreen.tap(cx, cy); await p.waitForTimeout(150);
      const R = await E(([cx, cy]) => { const el = document.elementFromPoint(cx, cy); return { open: PetView.isOpen(), n: __opened.length, uid: __opened[0], top: !!Explore.tap._beastTap, hit: Companion.hit(cx - document.getElementById('cityCanvas').getBoundingClientRect().left, cy - document.getElementById('cityCanvas').getBoundingClientRect().top), el: el && (el.id || el.className || el.tagName) }; }, [cx, cy]); if (await E(() => PetView.isOpen())) await E(() => PetView.close());
      fol.push({ pt: [sx0, fy], ok: R.open && R.n === 1 && R.uid === U0 && R.top, px: H | 0, top: R.top, hit: R.hit, c: [Math.round(cx), Math.round(cy)], el: String(R.el).slice(0, 40) }); }
    const nofight = await E(() => ({ eng: !!(typeof WorldGolems !== 'undefined' && WorldGolems.engaged && WorldGolems.engaged()), feedBtn: true }));
    const fh = fol.filter((q) => q.ok).length; ok(fh === PTS.length, `follower beast: ${fh}/${PTS.length} real touch taps open its beast menu (body ~${fol[0].px}px tall) ` + JSON.stringify(fol));
    ok(!nofight.eng, 'no combat started on her own beast');
    // Basement
    await E(() => { Equip.unequipCompanion(); save(); const V = CharView, st = V.st, HM = V.HM; document.querySelector('nav#tabs [data-tab=home]').click(); st.paused = true; V.sim(1 / 30, 30); if (HM.mode !== 'in') V.setHomeMode('in'); V.sim(1 / 30, 10); Basement.enter({ instant: true }); V.sim(1 / 30, 20); });
    let built = false; for (let i = 0; i < 120 && !built; i++) { built = await E(() => { CharView.sim(1 / 30, 10); const ks = __u.map((u) => 'beast:' + u); return ks.some((k) => BasementPets.state(k).built && BasementPets.state(k).shown); }); if (!built) await p.waitForTimeout(500); }
    ok(built, 'a basement beast is built and on screen');
    const bs = await E(() => { const V = CharView, cv = document.getElementById('charCanvas'), cr = cv.getBoundingClientRect(); const out = [];
      for (const k of BasementPets.keys) { const st = BasementPets.state(k), r = BasementPets.rec(k); if (!st.built || !st.shown || r.kind !== 'beast') continue; const proj = (y) => { const v = new THREE.Vector3(); r.g.updateMatrixWorld(true); r.g.localToWorld(v); v.y += y; v.project(V.cam); return [cr.left + (v.x + 1) / 2 * cr.width, cr.top + (1 - v.y) / 2 * cr.height]; };
        out.push({ k, a: proj(0), t: proj(r.h || 1) }); }
      return out; });
    ok(bs.length >= 1, bs.length + ' basement beast(s) on screen to tap');
    const bas = [];
    for (const B0 of bs.slice(0, 3)) for (const [fx, fy] of PTS) {
      const B = await E((k) => { const V = CharView, r = BasementPets.rec(k), cv = document.getElementById('charCanvas'), cr = cv.getBoundingClientRect(); const proj = (y) => { const v = new THREE.Vector3(); r.g.updateMatrixWorld(true); r.g.localToWorld(v); v.y += y; v.project(V.cam); return [cr.left + (v.x + 1) / 2 * cr.width, cr.top + (1 - v.y) / 2 * cr.height]; };
        if (PetView.isOpen()) PetView.close(); __opened.length = 0; return { a: proj(0), t: proj(r.h || 1) }; }, B0.k);
      const H = Math.hypot(B.t[0] - B.a[0], B.t[1] - B.a[1]);
      await p.touchscreen.tap(B.a[0] + (B.t[0] - B.a[0]) * fy + fx * H, B.a[1] + (B.t[1] - B.a[1]) * fy);
      await E(() => CharView.sim(1 / 30, 2)); await p.waitForTimeout(150);
      const R = await E(([cx, cy, k]) => { const el = document.elementFromPoint(cx, cy); return { open: PetView.isOpen(), n: __opened.length, uid: __opened[0], pick: BasementPets.pick(cx, cy, CharView.cam, document.getElementById('charCanvas')), el: el && (el.id || el.className || el.tagName), home: CharView.st.home }; }, [B.a[0] + (B.t[0] - B.a[0]) * fy + fx * H, B.a[1] + (B.t[1] - B.a[1]) * fy, B0.k]); bas.push({ k: B0.k, pt: [fx, fy], ok: R.open && R.n === 1 && R.uid === +B0.k.split(':')[1], px: H | 0, pick: R.pick, el: String(R.el).slice(0, 40), home: R.home });
      if (await E(() => PetView.isOpen())) await E(() => PetView.close()); }
    const bh = bas.filter((q) => q.ok).length; ok(bas.length > 0 && bh === bas.length, `basement beasts: ${bh}/${bas.length} real touch taps open the right beast menu over ${new Set(bas.map((q) => q.k)).size} beasts (heights ${[...new Set(bas.map((q) => q.px))].join('/')}px)`);
    ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  } catch (e) { ok(false, 'threw: ' + e.message); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();
