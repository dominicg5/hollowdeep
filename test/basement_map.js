// The Basement map (Dominic 3 Dec 2026): a Map button only while she is in the meadow opens a top-down map of the
// round meadow with her, the exit ladder, and every beast in the Basement (icon or name), updating live. Beasts are
// not placed in the Basement yet; the test seeds positions through BasementMap.seedBeasts, the one reader.
// Waits on HD_READY / hd:basement / requestAnimationFrame, not fixed delays. SHOT=<dir> writes the two screenshots.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: process.env.SHOT ? 2 : 1 });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const frame = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'load' });
  await p.waitForFunction(() => !!window.HD_READY, null, { timeout: 240000 });
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} delete S.basement; save(); });
  await p.evaluate(() => { document.querySelector('nav#tabs [data-tab=home]').click(); const V = CharView; V.st.paused = true; V.sim(1 / 30, 30); if (V.HM.mode !== 'in') V.setHomeMode('in'); V.sim(1 / 30, 10); });
  await p.waitForFunction(() => CharView.st && CharView.st.home && CharView.HM && CharView.HM.mode === 'in', null, { timeout: 120000 });

  const vis = await p.evaluate(() => { BasementMap.sync(); const b = document.getElementById('bsMapBtn'); return { area: Basement.area(), on: !!(b && b.classList.contains('on')), shown: !!(b && b.classList.contains('on') && b.offsetParent !== null) }; });
  ok(vis.area === 'ledge' && !vis.shown, 'the Map button is hidden on the Ledge (she is not in the Basement) ' + JSON.stringify(vis));

  await p.evaluate(() => { window.__bsEv = []; window.addEventListener('hd:basement', (e) => window.__bsEv.push(e.detail)); Basement.enter({ instant: true }); CharView.sim(1 / 30, 20); BasementMap.sync(); });
  await p.waitForFunction(() => Basement.area() === 'basement' && CharView.bsArea === 'basement', null, { timeout: 30000 });
  const inBs = await p.evaluate(() => { BasementMap.sync(); const b = document.getElementById('bsMapBtn'); return { area: Basement.area(), v: CharView.bsArea, on: !!(b && b.classList.contains('on')), shown: !!(b && b.classList.contains('on') && b.offsetParent !== null && getComputedStyle(b).display !== 'none'), r: b && b.getBoundingClientRect(), empty: BasementMap.beasts().length, api: typeof BasementMap.beasts === 'function' }; });
  ok(inBs.area === 'basement' && inBs.v === 'basement' && inBs.shown && inBs.r && inBs.r.width >= 44, 'the Map button shows only once she is in the meadow ' + JSON.stringify({ area: inBs.area, shown: inBs.shown, w: inBs.r && Math.round(inBs.r.width) }));
  ok(inBs.api && inBs.empty === 0, 'BasementMap.beasts() is empty until a placement system or a seed fills it');

  if (process.env.SHOT) { await p.evaluate(() => { const V = CharView, G = V.st.gnd; G.x = 8; G.z = 14; G.face = 2.6; G.path = null; V.st.homeCam = (cam) => { cam.position.set(-4, 8, 28); cam.lookAt(0, 1.2, -8); }; V.st.camSnap = true; V.st.paused = false; }); await frame(); await p.waitForTimeout(400); await p.evaluate(() => { CharView.st.paused = true; }); await p.screenshot({ path: process.env.SHOT + '/01_map_button.png', timeout: 170000 }); }

  // open the empty map: her + the ladder, no beasts
  const opened = await p.evaluate(() => { const ok0 = BasementMap.open(); const el = document.getElementById('bsMap'); const M = BasementMap.marks(); const L = BasementMap.ladder(), me = BasementMap.here(), R = BasementMap.radius();
    return { ok0, on: !!(el && el.classList.contains('on')), title: el && (el.querySelector('h2') || {}).textContent, span: el && (el.querySelector('.bsSpan') || {}).textContent, empty: el && (el.querySelector('.bsEmpty') || {}).textContent, emptyOn: el && el.querySelector('.bsEmpty') && !el.querySelector('.bsEmpty').hidden,
      me, L, R, youS: M.youS, ladS: M.ladderS, n: M.beasts.length, cfg: !!(typeof BASEMENT_MAP !== 'undefined' && BASEMENT_MAP.COL) }; });
  console.log(JSON.stringify({ opened: opened.ok0, title: opened.title, span: opened.span, R: opened.R, me: opened.me, L: opened.L, youS: opened.youS, ladS: opened.ladS }));
  ok(opened.ok0 && opened.on && opened.title === 'The Basement' && opened.cfg, 'the map overlay opens with the Basement title and the colour table');
  ok(opened.R === 170 && /340 m across/.test(opened.span || ''), `the map names the 10x meadow (${opened.R} m radius, "${opened.span}")`);
  ok(opened.L && opened.L.z === -26 && opened.ladS && opened.youS && opened.ladS[1] < 160, 'the exit ladder is on the map at z = -26, toward the top of the disc');
  ok(opened.me && opened.youS && opened.ladS && Math.hypot(opened.youS[0] - opened.ladS[0], opened.youS[1] - opened.ladS[1]) >= 0, 'her marker and the ladder are both plotted');
  ok(opened.n === 0 && opened.emptyOn && /No beasts/.test(opened.empty || ''), 'with no beasts placed, the map says the Basement is empty');

  // seed three beasts at known meadow spots (not a placement system — just the reader)
  const seeded = await p.evaluate(() => { const L = BasementMap.seedBeasts([
      { uid: 101, id: 'tin_golem', x: 110, z: 25 },
      { uid: 102, id: 'copper_golem', x: -95, z: -90 },
      { uid: 103, id: 'coal_golem', x: 30, z: 120 },
    ]);
    const G = CharView.st.gnd; G.x = 0; G.z = 20; G.path = null; /* a little south of the ladder so both marks read in the shot */
    BasementMap.refresh ? BasementMap.refresh() : BasementMap.draw(); const M = BasementMap.marks(); const el = document.getElementById('bsMap');
    return { n: L.length, names: L.map((q) => q.name), ids: L.map((q) => q.id), emptyOn: el && el.querySelector('.bsEmpty') && !el.querySelector('.bsEmpty').hidden, marks: M.beasts.map((q) => ({ id: q.id, name: q.name, s: q.s && [+q.s[0].toFixed(1), +q.s[1].toFixed(1)] })) }; });
  console.log(JSON.stringify(seeded));
  ok(seeded.n === 3 && seeded.names.includes('Tin Golem') && seeded.names.includes('Copper Golem') && seeded.names.includes('Coal Golem'), 'seeded beasts carry their names from BEAST_STATS');
  ok(!seeded.emptyOn && seeded.marks.length === 3 && seeded.marks.every((q) => q.s && q.s[0] > 0 && q.s[1] > 0), 'three beast markers are plotted on the meadow with names');

  if (process.env.SHOT) { await frame(); await p.screenshot({ path: process.env.SHOT + '/02_map_open.png', timeout: 170000 }); }

  // live update: move her and the marker follows
  const live = await p.evaluate(async () => { const before = BasementMap.marks().youS.slice(); const G = CharView.st.gnd; G.x = 90; G.z = 50; G.path = null;
    await new Promise((r) => setTimeout(r, 450)); const after = BasementMap.marks().youS.slice(); return { before, after, moved: Math.hypot(after[0] - before[0], after[1] - before[1]) }; });
  console.log(JSON.stringify(live));
  ok(live.moved > 8, `her marker updates live while the map is open (moved ${live.moved.toFixed(1)} px)`);

  // leave the Basement: the map and the button go away
  const left = await p.evaluate(() => { BasementMap.close(); Basement.exit({ instant: true }); CharView.sim(1 / 30, 20); BasementMap.sync(); const b = document.getElementById('bsMapBtn'), el = document.getElementById('bsMap');
    return { area: Basement.area(), btn: !!(b && b.classList.contains('on') && b.offsetParent !== null), map: !!(el && el.classList.contains('on')) }; });
  ok(left.area === 'ledge' && !left.btn && !left.map, 'leaving the Basement hides the button and closes the map ' + JSON.stringify(left));

  // a seed is only a test hook: clearSeed empties the reader again
  const cleared = await p.evaluate(() => { BasementMap.clearSeed(); return BasementMap.beasts().length; });
  ok(cleared === 0, 'clearSeed returns the reader to empty (no invented placement state)');

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('FATAL', e.stack || e); process.exit(1); });
