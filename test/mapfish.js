// (Dominic 4 Dec, via Art) The fishing map markers: one at each of the three Hollow docks (middle of the main deck) and at each fishing crevice, drawn through the map's own icon path; locked
// while the Fishing level is below the gate (Lv 1 until the skill exists), with the Lv chip and the quieter label; every image loads (72 px for the map, 3x for the hi-dpi set).
// Uses the live page. SHOT=/path.jpg writes the one still (780 x 1688, the map open showing the markers).
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'load' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 180000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof Explore !== 'undefined' && Explore.on && CharView.st.gnd && typeof FishDocks !== 'undefined' && FishDocks.ensure(), null, { timeout: 300000 });
    const R = await p.evaluate(async () => {
      Explore.build(); const out = {}, C = MapFish.CFG, WS = DOCKS_CFG.M, near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01;
      // ---- positions: three docks at the middle of their main deck, four sites at their opening's centre, and ExMap.labels() carries exactly those
      const sp = MapFish.spots(), docks = sp.filter((s) => s.kind === 'dock'), sites = sp.filter((s) => s.kind === 'site'), main = DOCKS_CFG.PARTS.find((q) => q.id === C.DOCK_DECK);
      out.n = [sp.length, docks.length, sites.length];
      out.dockPos = FishDocks.list().map((d, i) => { const [x, , z] = FishDocks.world(d, (main.u[0] + main.u[1]) / 2, (main.v[0] + main.v[1]) / 2, 0); return near([x, z], [docks[i].x, docks[i].y]) && FishDocks.deckAt(x, z) != null; });
      out.dockDeg = FishDocks.list().map((d) => d.deg);
      out.sitePos = FishSites.list().map((s, i) => sites[i] && sites[i].id === s.id && near([s.x, s.y], [sites[i].x, sites[i].y]));
      const lab = ExMap.labels().filter((q) => q.k === 'fish'); out.labelsMatch = lab.length === sp.length && sp.every((s, i) => lab[i].x === s.x && lab[i].y === s.y && lab[i].t === s.name);
      out.names = sp.map((s) => s.name);
      // ---- locked by level: no FISHING_CFG -> Fishing Lv 1 and the fallback gates
      const st = () => MapFish.spots().map((s) => s.id + ':' + (s.locked ? 'L' + s.need : 'open')).join(' ');
      out.lv1 = st(); out.level0 = MapFish.level();
      // with the fishing-skill branch's tables: gates from FISHING_CFG, level from Skills.level
      const oldLevel = Skills.level; window.FISHING_CFG = { SKILL: 'fishing', DOCKS: { need: 1 }, SITES: { hollow_rim: { need: 1 }, mirrorlake_docks: { need: 1 }, hushwood: { need: 8 }, emberwound: { need: 18 } } };
      Skills.level = () => 8; out.lv8 = st(); Skills.level = () => 18; out.lv18 = st(); window.FISHING_CFG.SITES.hushwood.need = 12; Skills.level = () => 10; out.cfgRead = st();
      Skills.level = oldLevel; delete window.FISHING_CFG; out.back = st();
      // ---- images: the map's 72 px set loads through ExMap's own loader; the 3x set loads at 108 / 90 / 120
      const names = Object.values(C.ICON), load = (u) => new Promise((r) => { const im = new Image(); im.onload = () => r([im.naturalWidth, im.naturalHeight]); im.onerror = () => r(null); im.src = u; });
      out.img1 = {}; for (const n of names) out.img1[n] = await load('assets/ui/icons/' + n + '.webp'); out.img3 = {}; for (const n of names) out.img3[n] = await load('assets/ui/icons/' + n + '@3x.webp');
      // ---- drawing: whole land, every badge lands centred on its marker (36 px) and the chips only on locked ones
      ExMap.open(); const v = ExMap.st.view; v.s = v.s0; v.cx = 0; v.cy = 0; ExMap.draw(); await new Promise((r) => setTimeout(r, 700));
      const imgs = {}; const g = ExMap.st.cv.getContext('2d'), od = g.drawImage; const calls = []; g.drawImage = function (im, ...a) { calls.push([(im && im.src || '').split('/').pop().replace('.webp', ''), a]); return od.call(this, im, ...a); };
      ExMap.draw(); g.drawImage = od;
      out.badges = sp.map((s) => { const [x, y] = ExMap.W2S(s.x, s.y), c = calls.find((q) => q[0] === (s.locked ? C.ICON.locked : C.ICON.open) && Math.abs(q[1][0] - (x - 18)) < 0.01 && Math.abs(q[1][1] - (y - 18)) < 0.01 && q[1][2] === 36 && q[1][3] === 36); return !!c; });
      out.chips = calls.filter((q) => q[0] === C.ICON.chip).length; out.lockedN = sp.filter((s) => s.locked).length; out.labelDraws = calls.filter((q) => q[0] === C.ICON.label || q[0] === C.ICON.labelLocked).length;
      out.opening = ExMap.st.open; return out; });
    console.log(JSON.stringify(R));
    ok(R.n[0] === 7 && R.n[1] === 3 && R.n[2] === 4, 'seven markers: 3 docks + 4 fishing crevices ' + R.n);
    ok(R.dockPos.length === 3 && R.dockPos.every(Boolean) && R.dockDeg.join() === '32,152,272', 'each dock marker sits on its main deck (32 / 152 / 272 deg) ' + R.dockDeg);
    ok(R.sitePos.length === 4 && R.sitePos.every(Boolean), 'each crevice marker is at its opening centre');
    ok(R.labelsMatch, 'ExMap.labels() carries the same seven (tap travels to them)');
    ok(R.lv1 === 'dock1:open dock2:open dock3:open emberwound:L18 hushwood:L8 mirrorlake_docks:open hollow_rim:open', 'no Fishing skill yet = Lv 1: Hushwood Lv 8 and Emberwound Lv 18 locked, docks and the other two open: ' + R.lv1);
    ok(/hushwood:open/.test(R.lv8) && /emberwound:L18/.test(R.lv8) && !/L8/.test(R.lv18) && !/L18/.test(R.lv18), 'with FISHING_CFG the level opens them: Lv 8 opens Hushwood, Lv 18 opens Emberwound');
    ok(/hushwood:L12/.test(R.cfgRead), 'gates are read from FISHING_CFG.SITES[id].need');
    ok(R.back === R.lv1, 'back to the fallback without FISHING_CFG');
    ok(Object.values(R.img1).every((s) => s && s[0] > 0) && R.img1.map_fish_spot[0] === 72 && R.img1.map_fish_spot_locked[0] === 72 && R.img1.map_fish_lvchip_backing[0] === 60 && R.img1.map_fish_label_backing[0] === 80, 'all five images load at the map size (72 px badges): ' + JSON.stringify(R.img1));
    ok(R.img3.map_fish_spot && R.img3.map_fish_spot[0] === 108 && R.img3.map_fish_spot_locked[0] === 108 && R.img3.map_fish_lvchip_backing[0] === 90 && R.img3.map_fish_label_backing[0] === 120 && R.img3.map_fish_label_backing_locked[0] === 120, 'all five images load at 3x (108 px badges): ' + JSON.stringify(R.img3));
    ok(R.badges.length === 7 && R.badges.every(Boolean), 'every badge is drawn 36 x 36, centred on its marker: ' + R.badges);
    ok(R.chips === R.lockedN && R.lockedN === 2 && R.labelDraws === 7 * 3, 'Lv chip only on the ' + R.lockedN + ' locked spots (' + R.chips + '), 3 backing pieces for each of 7 labels (' + R.labelDraws + ')');
    if (process.env.SHOT) { await p.waitForFunction(() => { const q = document.getElementById('hdBoot'); return !q || !q.classList.contains('on') || q.classList.contains('out'); }, null, { timeout: 300000 }).catch(() => {}); await p.evaluate(() => ExMap.draw()); await p.waitForTimeout(500); try { await p.screenshot({ path: process.env.SHOT, type: 'jpeg', quality: 92, timeout: 240000 }); console.log('still: page screenshot'); } catch (e) { const d = await p.evaluate(() => ExMap.st.cv.toDataURL('image/jpeg', 0.92)); require('fs').writeFileSync(process.env.SHOT, Buffer.from(d.split(',')[1], 'base64')); console.log('still: map canvas (the page screenshot timed out: ' + e.message.split('\n')[0] + ')'); } }
    ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  } finally { await b.close(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
