// (t891u, Dominic: "The attack arena is crashing my iOS safari browser pretty quick") the arena's memory on a phone: iPhone UA, 390x844 @ DPR 3 (QUALITY mobile).
// - arena / wild creature images are capped at PLAYGROUND_COMBAT.MOBILE_TEX_MAX (1024) on a phone; her own images are not (still 2048); desktop is never capped
// - opening the arena leaves no creature / her texture copy in the paused map's WebGL context (each image lives in one context at a time)
// - enter / exit twice: the stage's textures and geometries go back to 0 on exit and come back to the same counts (no growth)
// - both canvases carry the lost-context guard; a lost map context saves and reloads the page. No renders, no fixed sleeps for game state (waits on load events).
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
let lostAt = 0; const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  // desktop: never capped
  { const p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage(); await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'commit' }); await p.waitForFunction(() => typeof Creatures !== 'undefined' && typeof QUALITY !== 'undefined', null, { timeout: 120000 });
    const d = await p.evaluate(() => ({ q: QUALITY.name, cap: Creatures.texCap('pebblepuff') })); ok(d.q === 'high' && d.cap === 0, 'desktop (' + d.q + '): no image cap (' + d.cap + ')'); await p.close(); }
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3, userAgent: IPHONE })).newPage(); const errs = []; p.on('pageerror', (e) => { if (lostAt && /reading 'trim'/.test(e.message)) return; errs.push(e.message); }); /* (after our forced loseContext three.js may hit a null shader log before the reload - expected) */
  await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'commit' }); await p.waitForFunction(() => typeof setTab === 'function' && typeof CharView !== 'undefined', null, { timeout: 120000 }); await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} S.charSex = 'f'; setTab('city'); });
  await p.waitForFunction(() => !!(typeof M3 !== 'undefined' && M3.st && M3.st.ok), null, { timeout: 240000 }).catch(() => {}); await p.waitForFunction(() => !!(Explore.on && CharView.st.gnd), null, { timeout: 120000 }).catch(() => {});
  const q = await p.evaluate(() => ({ q: QUALITY.name, capP: Creatures.texCap('pebblepuff'), capLod: Creatures.texCap('pebblepuff_lod'), capHer: Creatures.texCap('player_f'), capTheus: Creatures.texCap('theus'), guard: !!(M3.renderer && M3.renderer.domElement.__hdGuard) }));
  ok(q.q === 'mobile' && q.capP === 1024 && q.capLod === 1024, 'phone: arena creature + its far model capped at 1024 (' + q.capP + ', ' + q.capLod + ')'); ok(!q.capHer && !q.capTheus, 'phone: her and Theus never capped (' + q.capHer + ', ' + q.capTheus + ')'); ok(q.guard, 'map canvas has the lost-context guard');
  const enter = async () => { await p.evaluate(() => setTab('atk')); await p.waitForFunction(() => !!(CharView.solo && CharView.rig), null, { timeout: 120000 }); await p.evaluate(() => { if (!CharView.pga.on) CharView.pgaTab(); CharView.pgaLoadAll(); });
    await p.waitForFunction(() => CharView.pga.on && CharView.pga.mobs.every((m) => m.ready), null, { timeout: 180000 }).catch(() => {}); await p.evaluate(() => { CharView.st.dist = 22; for (let a = 0; a < 12; a++) { CharView.st.yaw += Math.PI / 6; CharView.advance(0.016); } CharView.st.dist = 7; CharView.advance(0.016); });
    return p.evaluate(() => { const MR = M3.renderer, CR = CharView.renderer, up = (R, t) => { try { return !!R.properties.get(t).__webglTexture; } catch (e) { return false; } }; let inMap = 0, big = 0, her = 0, n = 0;
      for (const t of Creatures.texCache().values()) if (up(MR, t)) inMap++;
      CharView.pga.arena.traverse((o) => { for (const m of [].concat(o.material || [])) for (const k of ['map', 'emissiveMap', 'normalMap']) { const t = m[k]; if (t && t.image && t.image.width) { n++; if (t.image.width > 1024) big++; } } });
      CharView.rig.root.traverse((o) => { for (const m of [].concat(o.material || [])) { const t = m.map; if (t && t.image && t.image.width > 1024) her++; } });
      return { inMap, big, n, her, tex: CR.info.memory.textures, geo: CR.info.memory.geometries, mobs: CharView.pga.mobs.filter((m) => m.ready).length, guard: !!CR.domElement.__hdGuard }; }); };
  const leave = async () => { await p.evaluate(() => setTab('city')); await p.waitForFunction(() => !CharView.pga.on, null, { timeout: 30000 }).catch(() => {}); return p.evaluate(() => ({ tex: CharView.renderer.info.memory.textures, geo: CharView.renderer.info.memory.geometries })); };
  const A = await enter(); console.log('enter 1', JSON.stringify(A));
  ok(A.mobs >= 39, 'every arena creature loaded (' + A.mobs + ')'); ok(A.n > 30 && A.big === 0, 'arena creature images all <= 1024 on a phone (' + A.n + ' maps, ' + A.big + ' larger)'); ok(A.her > 0, 'her own 2048 images untouched (' + A.her + ')');
  ok(A.inMap === 0, 'no creature / her texture copy left in the paused map context (' + A.inMap + ')'); ok(A.guard, 'stage canvas has the lost-context guard');
  const X1 = await leave(); ok(X1.tex === 0 && X1.geo === 0, 'exit 1: stage textures / geometries freed (' + X1.tex + ' / ' + X1.geo + ')');
  const B = await enter(); console.log('enter 2', JSON.stringify(B)); ok(B.tex <= A.tex * 1.15 + 2 && B.geo <= A.geo * 1.15 + 2, 'enter 2: same scale as enter 1 (textures ' + A.tex + ' -> ' + B.tex + ', geometries ' + A.geo + ' -> ' + B.geo + '; live fx / coin / bar counts vary within a visit - the leak check is the exits going back to 0)'); ok(B.inMap === 0, 'enter 2: map context holds no copies (' + B.inMap + ')');
  const X2 = await leave(); ok(X2.tex === 0 && X2.geo === 0, 'exit 2: freed again (' + X2.tex + ' / ' + X2.geo + ')');
  // a lost map context (as iOS does under GPU memory pressure): saved + reloaded, the game comes back
  const nav = p.waitForEvent('framenavigated', { timeout: 20000 }).then(() => true).catch(() => false);
  lostAt = Date.now(); await p.evaluate(() => { const gl = M3.renderer.getContext(); window.__lostAt = Date.now(); gl.getExtension('WEBGL_lose_context').loseContext(); });
  const went = await nav; ok(went, 'lost map context -> the page reloads'); if (went) { const back = await p.waitForFunction(() => typeof setTab === 'function' && typeof CharView !== 'undefined', null, { timeout: 120000 }).then(() => true).catch(() => false); ok(back, 'game boots again after the reload'); }
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails ? 'FAILS: ' + fails : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0); })().catch((e) => { console.error('FAIL (crash)', e); process.exit(1); });
