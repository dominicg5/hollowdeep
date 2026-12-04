// main-map UI overhaul: opens in Character view (third-person on her); no minimap / Ledge count / rank bubble; just two square view buttons (Character, Dev) and the
// zoom / rotate / tilt camera options only in Dev view; the last view + spot resume after a tab switch (memory + localStorage); the Backpack is a one-third-screen
// sheet from the map HUD with only what she carries; the Mole: tap him -> bubble -> Menu -> his screen (turntable preview, Haul / Fetch picker, tether flow check + fix)
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html', SHOT = process.env.SHOT || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx0 = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }); await ctx0.addInitScript(() => { try { localStorage.setItem('hollowdeep.owner', '8128a02c03b72acbd31833a7358d2b370267b4e6547ad4d4edd106a48bf00155'); } catch (e) {} }); const p = await ctx0.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(1000); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
  await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st.ok, null, { timeout: 200000 }).catch(() => {}); await p.waitForFunction(() => Explore.on, null, { timeout: 30000 }).catch(() => {});
  await p.evaluate(() => { Skills.migrate(); S.skills.mining = Math.max(S.skills.mining || 0, Skills.xpToReach(90)); }); // existing tests predate drill-slot unlocks; give all 9 slots so deploy checks stay about bits
  const shot = async (f) => { if (SHOT) { await p.waitForTimeout(1500); await p.screenshot({ path: SHOT + '/' + f }); } };
  const vis = (q) => `(() => { const e = document.querySelector('${q}'); return !!e && e.offsetParent !== null && getComputedStyle(e).display !== 'none'; })()`;
  const a = await p.evaluate(`(() => { const B = [...document.querySelectorAll('.cityBtns button')].filter((e) => e.offsetParent !== null), vb = [...document.querySelectorAll('.cityBtns .vb')].map((e) => { const r = e.getBoundingClientRect(); return [e.dataset.city, Math.round(r.width), Math.round(r.height)]; });
    return { on: Explore.on, mode: CityMap.mapView().mode, mini: ${vis('#miniMap')}, info: ${vis('#cityInfo')}, count: ${vis('#cityCount')} && document.getElementById('cityCount').textContent.trim() !== '', board: !!document.querySelector('[data-city=board]'), shown: B.map((e) => e.dataset.city), vb, dev: ${vis('.devCam')}, bag: ${vis('#exBagBtn')} }; })()`);
  console.log(JSON.stringify(a)); ok(a.on && a.mode === 'char', 'the map opens in Character view (third-person on her)'); ok(!a.mini && !a.info && !a.count && !a.board, 'no minimap, no Ledge count, no rank / leaderboard bubble');
  ok(a.shown.join() === 'vchar,vdev' && a.vb.every((v) => v[1] >= 44 && v[1] === v[2]), `only two square view buttons: Character + Dev (${a.shown.join()})`); ok(!a.dev, 'no zoom / rotate buttons in Character view'); ok(a.bag, 'Backpack icon on the map HUD in Character view');
  await shot('char-view.png');
  // walk somewhere, switch tabs, come back: resumes there
  const r1 = await p.evaluate(async () => { const WS = Explore.WS, F = Explore.ledgeFront(), k = Explore.reach(F.x + WS * 40, F.y - WS * 25); Explore.enter(k[0], k[1]); for (let i = 0; i < 40; i++) Explore.tick(1 / 30); const h = Explore.here(); Explore.EX.az = 1.9; Explore.tick(1 / 30);
    setTab('char'); await new Promise((r) => setTimeout(r, 600)); const off = !Explore.on, ls = JSON.parse(localStorage.getItem('hdMapView') || '{}'); setTab('city'); await new Promise((r) => setTimeout(r, 900)); const h2 = Explore.on ? Explore.here() : null;
    return { off, ls: ls.char && Math.hypot(ls.char.x - h[0], ls.char.y - h[1]) / WS, back: Explore.on, d: h2 && Math.hypot(h2[0] - h[0], h2[1] - h[1]) / WS, az: +Explore.EX.az.toFixed(2), led: Math.hypot(h[0] - F.x, h[1] - F.y) / WS }; });
  console.log(JSON.stringify(r1)); ok(r1.ls != null && r1.ls < 2, 'her spot is kept in localStorage when the tab changes (the Character tab only pauses the walk: map hide(keepPlay))'); ok(r1.back && r1.d < 1.5 && Math.abs(r1.az - 1.9) < 0.05 && r1.led > 20, `coming back resumes there (${r1.d && r1.d.toFixed(2)} m off, camera kept), not at the Ledge`);
  // Dev view: overview camera with zoom / rotate; also resumes
  const r2 = await p.evaluate(async () => { document.querySelector('[data-city=vdev]').click(); await new Promise((r) => setTimeout(r, 200)); const dv = document.querySelector('.devCam'), o = { on: Explore.on, mode: CityMap.mapView().mode, dev: !!dv && dv.offsetParent !== null, btns: [...dv.querySelectorAll('button')].map((e) => e.dataset.city) };
    const z0 = CityMap.cam.z; document.querySelector('[data-city=zin]').click(); await new Promise((r) => setTimeout(r, 300)); o.zoom = CityMap.cam.z > z0; CityMap.cam.x += 300; await new Promise((r) => setTimeout(r, 1200)); const c = { x: CityMap.cam.x, z: CityMap.cam.z };
    setTab('bag'); await new Promise((r) => setTimeout(r, 400)); setTab('city'); await new Promise((r) => setTimeout(r, 900)); o.resume = !Explore.on && CityMap.mapView().mode === 'dev' && Math.abs(CityMap.cam.x - c.x) < 2 && Math.abs(CityMap.cam.z - c.z) < 0.01; o.ls = JSON.parse(localStorage.getItem('hdMapView')).mode; return o; });
  console.log(JSON.stringify(r2)); ok(!r2.on && r2.mode === 'dev' && r2.dev && r2.btns.join() === 'zin,zout,rotl,rotr,tilt' && r2.zoom, 'Dev view: the overview camera with zoom in / out, rotate and tilt'); ok(r2.resume && r2.ls === 'dev', 'Dev view and its camera resume after a tab switch');
  await shot('dev-view.png');
  const r3 = await p.evaluate(async () => { document.querySelector('[data-city=vchar]').click(); for (let i = 0; i < 5; i++) Explore.tick(1 / 30); const h = Explore.here(), ls = JSON.parse(localStorage.getItem('hdMapView')).char; return { on: Explore.on, d: Math.hypot(h[0] - ls.x, h[1] - ls.y) / Explore.WS, dev: document.querySelector('.devCam').offsetParent !== null }; });
  ok(r3.on && r3.d < 1.5 && !r3.dev, 'Character view again: back on her where she was; camera buttons gone');
  // the Backpack sheet: one third of the screen, only what she carries
  const r4 = await p.evaluate(async () => { Craft.add('vault', 'ore:gold', 3); Craft.add('bag', 'ore:copper', 5); document.getElementById('exBagBtn').click(); await new Promise((r) => setTimeout(r, 150)); const s = document.getElementById('bagSheet'), R = s.getBoundingClientRect();
    const bsb = s.querySelector('.bsb'), slots = [...s.querySelectorAll('.cxg-bag .cxs')], vis = slots.filter((e) => { const r = e.getBoundingClientRect(); return r.bottom <= R.bottom + 2 && r.top >= R.top - 2 && r.height > 4; });
    const o = { on: s.classList.contains('on'), frac: +(R.height / innerHeight).toFixed(2), bottom: Math.round(innerHeight - R.bottom), bag: !!s.querySelector('.cxg-bag'), vault: !!s.querySelector('.cxg-vault') || !!s.querySelector('[data-id="ore:gold"]'), cu: !!s.querySelector('.cxs[data-id="ore:copper"]'), drill: !!s.querySelector('.cxs[data-id="bit:mithril"]'),
      n: slots.length, vis: vis.length, scroll: !!(bsb && bsb.scrollHeight - bsb.clientHeight > 2), title: !!(s.querySelector('.bsh h2') || /Backpack/.test((s.querySelector('h2') || {}).textContent || '')), gauge: !!s.querySelector('.kGauge'), foot: !!s.querySelector('.kFoot') };
    const x = s.querySelector('.bsx'), xr = x && x.getBoundingClientRect();
    o.xInside = !!(xr && xr.width > 8 && xr.top >= R.top - 0.5 && xr.right <= R.right + 0.5 && xr.left >= R.left - 0.5 && xr.bottom <= R.bottom + 0.5);
    o.xClear = !slots.some((e) => { const r = e.getBoundingClientRect(); return xr && r.left < xr.right && r.right > xr.left && r.top < xr.bottom && r.bottom > xr.top; });
    const icos = [...s.querySelectorAll('.cxs .cxsv')].map((e) => e.getBoundingClientRect());
    o.ico = icos.map((r) => [+r.width.toFixed(2), +r.height.toFixed(2)]);
    o.icoSq = icos.length > 0 && icos.every((r) => Math.abs(r.width - r.height) <= 1);
    s.querySelector('.cxs[data-id="bit:mithril"]').click(); await new Promise((r) => setTimeout(r, 100)); const menu = document.querySelector('#bagSheet .cxmenu'); o.menu = !!document.querySelector('#bagSheet .cxdrill'); o.mapStill = Explore.on; o.menuSH = menu && menu.scrollHeight; o.menuCH = menu && menu.clientHeight; o.menuFit = !!(menu && menu.clientHeight > 0 && menu.scrollHeight <= menu.clientHeight + 1); return o; });
  console.log(JSON.stringify(r4)); ok(r4.on && r4.frac >= 0.5 && r4.frac <= 0.7, `tapping the Backpack icon opens Art's leather sheet at about 60% of the screen (${r4.frac})`); ok(r4.bag && r4.cu && r4.drill && !r4.vault, 'it shows only what she carries (no vault items); a drill bit (set-up item, no stand) lives here'); ok(r4.n === 20 && r4.vis === 20 && !r4.scroll, `all 20 slots are visible at once with no scrolling (${r4.vis}/${r4.n}, scroll=${r4.scroll})`); ok(!r4.title && !r4.gauge && !r4.foot, 'no Backpack title, capacity gauge or footer text'); ok(r4.xInside && r4.xClear, 'the close button sits fully inside the panel corner, clear of the slots'); ok(r4.menu && r4.mapStill, 'tapping a drill bit there opens its set-up menu, the map stays live'); ok(r4.icoSq, `backpack icons are square within 1 px (${(r4.ico || []).slice(0, 3).map((q) => q[0] + 'x' + q[1]).join(', ')})`); ok(r4.menuFit, `the item info panel fits without scrolling (${r4.menuSH} <= ${r4.menuCH})`);
  await shot('bag-sheet.png');
  const r4b = await p.evaluate(async () => {
    const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return [+r.left.toFixed(1), +r.top.toFixed(1), +r.width.toFixed(1), +r.height.toFixed(1)]; };
    const same = (a, b) => !!a && !!b && a.every((v, i) => Math.abs(v - b[i]) <= 1);
    const s = document.getElementById('bagSheet'), b = document.getElementById('exBagBtn'), x = s && s.querySelector('.bsx'), ch = document.querySelector('[data-city=vchar]');
    const before = { s: rect(s), b: rect(b), x: rect(x), ch: rect(ch), y: window.scrollY || 0 };
    // a vertical drag / wheel / programmatic scroll must not move the sheet, the page, or the HUD buttons
    window.scrollBy(0, 180); document.documentElement.scrollTop = 180; document.body.scrollTop = 180;
    if (s) s.scrollTop = 80; const bsb = s && s.querySelector('.bsb'); if (bsb) bsb.scrollTop = 80;
    if (s) s.dispatchEvent(new WheelEvent('wheel', { deltaY: 240, bubbles: true, cancelable: true, view: window }));
    const midR = s.getBoundingClientRect();
    s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: midR.left + midR.width / 2, clientY: midR.top + 12, pointerId: 9, pointerType: 'touch' }));
    s.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, cancelable: true, clientX: midR.left + midR.width / 2, clientY: midR.top - 140, pointerId: 9, pointerType: 'touch' }));
    s.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, clientX: midR.left + midR.width / 2, clientY: midR.top - 140, pointerId: 9, pointerType: 'touch' }));
    const mid = { s: rect(s), b: rect(b), x: rect(x), ch: rect(ch), y: window.scrollY || 0 };
    document.querySelector('#bagSheet [data-cx=mclose]').click(); document.querySelector('#bagSheet [data-cx=sclose]').click();
    const after = { sOn: s.classList.contains('on'), b: rect(b), ch: rect(ch), y: window.scrollY || 0, bagOpen: document.documentElement.classList.contains('bag-open') };
    // reopen the bit (drill set-up) menu so the existing close / Backpack-tab check can run as before
    document.getElementById('exBagBtn').click(); await new Promise((r) => setTimeout(r, 150));
    const stand = document.querySelector('#bagSheet .cxs[data-id="bit:mithril"]'); if (stand) stand.click(); await new Promise((r) => setTimeout(r, 80));
    return { midOk: same(before.s, mid.s) && same(before.b, mid.b) && same(before.x, mid.x) && same(before.ch, mid.ch) && mid.y === 0, afterOk: !after.sOn && same(before.b, after.b) && same(before.ch, after.ch) && after.y === 0 && !after.bagOpen, before, mid, after, reopened: document.getElementById('bagSheet').classList.contains('on') };
  });
  console.log(JSON.stringify(r4b)); ok(r4b.midOk, 'a vertical drag or scroll does not move the open backpack or the HUD buttons'); ok(r4b.afterOk && r4b.reopened, 'closing the backpack leaves the HUD buttons in the same place, with no leftover page shift');
  const r5 = await p.evaluate(async () => { document.querySelector('#bagSheet [data-cx=mclose]').click(); document.querySelector('#bagSheet [data-cx=sclose]').click(); const c = !document.getElementById('bagSheet').classList.contains('on'); setTab('bag'); await new Promise((r) => setTimeout(r, 300)); const only = (sel) => [...document.querySelectorAll(sel + ' .cxs.full')].every((e) => e.dataset.w === 'bag' && Craft.get('bag', e.dataset.id) > 0) && !document.querySelector(sel + ' [data-id="ore:gold"]'); let v = !!document.querySelector('#view .cxg-vault') || !only('#view'); Craft.open('bag'); await new Promise((r) => setTimeout(r, 200)); v = v || !!document.querySelector('.modal .cxg-vault, #modal .cxg-vault') || !only('body'); try { closeModalQuiet(); } catch (e) {} const g = !!document.querySelector('#view .cxg-bag'); setTab('city'); await new Promise((r) => setTimeout(r, 900)); return { c, v, g, on: Explore.on }; });
  ok(r5.c && r5.g && !r5.v && r5.on, 'the sheet closes with ✕; the Backpack tab also shows only the backpack');
  // the Mole: tap -> bubble with Menu -> his screen
  const r6 = await p.evaluate(async () => { const M = Mole.M, WS = Explore.WS, h = Explore.here(); M.pos = [h[0] + WS * 1.8, h[1] + WS * 0.6]; M.path = null; for (let i = 0; i < 3; i++) Explore.tick(1 / 30); M3.render(0, CityMap.cam); const q = M3.project(M.pos[0], M.pos[1], WS * 0.4); const t = Explore.tap(q[0], q[1]); Explore.tick(1 / 30);
    const bb = document.getElementById('moleBubble'); return { t, on: !!bb && bb.classList.contains('on'), menu: !!document.querySelector('#moleBubble [data-mb=menu]'), oldBtn: !!document.querySelector('#exploreBar [data-mole]'), y: bb && Math.round(bb.getBoundingClientRect().bottom), my: Math.round(q[1]) }; });
  console.log(JSON.stringify(r6)); ok(r6.t === 'mole' && r6.on && r6.menu && r6.y < r6.my, 'tapping the Mole shows a bubble above his head with Menu'); ok(!r6.oldBtn, 'the old Mole button / menu is gone');
  await shot('mole-bubble.png');
  const r7 = await p.evaluate(async () => { document.querySelector('#moleBubble [data-mb=menu]').click(); await new Promise((r) => setTimeout(r, 600)); const cv = document.querySelector('#modalBody #molePrev canvas'), y0 = Mole.SC.pv && Mole.SC.pv.yaw, R = cv.getBoundingClientRect(), ev = (k, x) => cv.dispatchEvent(new PointerEvent(k, { clientX: x, clientY: R.top + 50, pointerId: 7, bubbles: true }));
    ev('pointerdown', R.left + 40); ev('pointermove', R.left + 120); ev('pointerup', R.left + 120); return { modal: ui.modal, cv: !!cv, turned: Mole.SC.pv && Math.abs(Mole.SC.pv.yaw - y0) > 0.5, tabs: [...document.querySelectorAll('#modalBody [data-mo=kind]')].map((e) => e.textContent) }; });
  console.log(JSON.stringify(r7)); ok(r7.modal === 'mole' && r7.cv && r7.turned, 'Menu opens the Mole screen with a 3D preview you can drag to turn'); ok(r7.tabs.length === 2 && /Haul inventory/.test(r7.tabs[0]) && /Fetch from vault/.test(r7.tabs[1]), 'task picker: Haul inventory / Fetch from vault');
  // the tether he runs to must be picked (any tether you can teleport to carries anything: no flow pop-up)
  const r8 = await p.evaluate(async () => { if (!CharView.homeState().ports.c) CharView.plugPort('c', 'mithril', 'to'); closeModalQuiet(); Mole.openScreen(); await new Promise((r) => setTimeout(r, 300));
    const q = (s) => document.querySelector('#modalBody ' + s), w = () => new Promise((r) => setTimeout(r, 60)); q('[data-mo=kind][data-v=fetch]').click(); await w(); q('[data-mo=item][data-id="ore:gold"]').click(); await w(); const go0 = q('[data-mo=go]').disabled, hint = q('.mst:last-of-type') && document.querySelector('#modalBody').textContent.includes('Pick the tether he runs to');
    const T = [...document.querySelectorAll('#modalBody [data-mo=teth]')].map((b) => b.textContent); q('[data-mo=teth][data-v=door]').click(); await w(); return { go0, hint, T, go1: q('[data-mo=go]').disabled, warn: !!q('.mwarn') || !!q('[data-mo=fix]') }; });
  console.log(JSON.stringify(r8)); ok(r8.go0 && r8.hint, 'the Mole screen requires picking which tether he runs to'); ok(r8.T.length >= 1 && r8.T.some((t) => /Ledge door/.test(t)), 'tether picker lists the Ledge door end (no field tethers)'); ok(!r8.go1 && !r8.warn, 'any tether carries any item: no flow warning, Start enabled');
  await shot('mole-screen.png');
  // Fetch for real: gold comes from the vault to her backpack via the chosen tether
  const r11 = await p.evaluate(async (P) => { const q = (s) => document.querySelector('#modalBody ' + s), w = () => new Promise((r) => setTimeout(r, 60)); q('[data-mo=kind][data-v=fetch]').click(); await w(); q('[data-mo=item][data-id="ore:gold"]').click(); await w(); q('[data-mo=teth][data-v=door]').click(); await w();
    const g0 = Craft.get('bag', 'ore:gold'), v0 = Craft.get('vault', 'ore:gold'); q('[data-mo=go]').click(); const closed = ui.modal !== 'mole'; let t = 0; while (Craft.get('bag', 'ore:gold') === g0 && t < 30 * 90) { Explore.tick(1 / 30); t++; } return { closed, got: Craft.get('bag', 'ore:gold') - g0, vault: v0 - Craft.get('vault', 'ore:gold'), secs: +(t / 30).toFixed(1), st: Mole.M.st }; }, r8);
  console.log(JSON.stringify(r11)); ok(r11.closed && r11.got === 3 && r11.vault === 3, `Fetch from vault: he brings the chosen items to her backpack via the tether (${r11.secs} s)`);
  // (t884u) creature name + level labels must not show through the pull-out map or loading screens, and must come back when those close
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} });
  const LB = await p.evaluate(() => {
    const g = WorldGolems.list.find((q) => q.id === 'golem_tin_f01_00') || WorldGolems.list.find((q) => !q.wild && q.kind === 'tin_golem');
    if (!g) return { err: 'no golem' };
    const k = Explore.reach(g.sx, g.sy); Explore.enter(k[0], k[1]);
    for (let i = 0; i < 16; i++) Explore.tick(1 / 30);
    return { id: g.id };
  });
  await p.waitForFunction((id) => { for (let i = 0; i < 8; i++) Explore.tick(1 / 30); const g = WorldGolems.list.find((q) => q.id === id); const b = HealthBars.state('map').bars.find((q) => q.key === id); return !!(g && g.inst && b && b.row); }, LB.id, { timeout: 90000 }).catch(() => {});
  const lbState = () => p.evaluate(() => {
    for (let i = 0; i < 4; i++) Explore.tick(1 / 30);
    const L = document.querySelector('.hbLayer[data-scope="map"]'), st = HealthBars.state('map');
    const layerOn = !!(L && getComputedStyle(L).display !== 'none');
    const n = layerOn ? [...L.querySelectorAll('.hbPlate')].filter((e) => getComputedStyle(e).display !== 'none' && e.offsetParent !== null).length : 0;
    return { cover: !!st.cover, layerOn, n, named: (st.named || []).length, play: typeof Explore.playHudOk === 'function' && Explore.playHudOk() };
  });
  const f0 = await lbState();
  console.log('t884u field', JSON.stringify(f0));
  ok(!f0.cover && f0.layerOn && (f0.n > 0 || f0.named > 0), 't884u: in the field, creature nameplates are shown ' + JSON.stringify(f0));
  await p.evaluate(() => { ExMap.open(); for (let i = 0; i < 6; i++) Explore.tick(1 / 30); });
  const m0 = await lbState();
  ok(m0.cover && !m0.layerOn && m0.n === 0, 't884u: opening the map hides nameplates ' + JSON.stringify(m0));
  await p.evaluate(() => { ExMap.close(); for (let i = 0; i < 6; i++) Explore.tick(1 / 30); });
  const f1 = await lbState();
  ok(!f1.cover && f1.layerOn && (f1.n > 0 || f1.named > 0), 't884u: closing the map shows nameplates again ' + JSON.stringify(f1));
  await p.evaluate(() => { const d = document.getElementById('hdBoot'); if (d) { d.classList.add('on'); d.classList.remove('out'); } for (let i = 0; i < 4; i++) Explore.tick(1 / 30); });
  const b0 = await lbState();
  ok(b0.cover && !b0.layerOn && b0.n === 0, 't884u: the boot loading screen hides nameplates ' + JSON.stringify(b0));
  await p.evaluate(() => { const d = document.getElementById('hdBoot'); if (d) d.classList.remove('on', 'out'); for (let i = 0; i < 4; i++) Explore.tick(1 / 30); });
  const f2 = await lbState();
  ok(!f2.cover && f2.layerOn, 't884u: nameplates return after the boot screen ' + JSON.stringify(f2));
  await p.evaluate(() => { const L = document.getElementById('cityLoader'); if (L) L.classList.remove('hidden'); for (let i = 0; i < 4; i++) Explore.tick(1 / 30); });
  const c0 = await lbState();
  ok(c0.cover && !c0.layerOn && c0.n === 0, 't884u: the city loading screen hides nameplates ' + JSON.stringify(c0));
  await p.evaluate(() => { const L = document.getElementById('cityLoader'); if (L) L.classList.add('hidden'); for (let i = 0; i < 4; i++) Explore.tick(1 / 30); });
  const f3 = await lbState();
  ok(!f3.cover && f3.layerOn && (f3.n > 0 || f3.named > 0), 't884u: nameplates return after the city loading screen ' + JSON.stringify(f3));
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | ')); console.log(fails ? 'SOME FAILED' : 'ALL PASS'); await b.close(); })();
