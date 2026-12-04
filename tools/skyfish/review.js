// Sky fish review capture: her normal Explore camera at the Hollow rim looking out over the cloud ocean, on a virtual clock (rAF + performance.now driven
// frame by frame) so the clip plays at true speed however slow the box is. Usage: node tools/skyfish/review.js <outdir> <seconds> [fps] [warmS]
// env: URL, DOCK, U, V (dock-local metres where she stands), D (camera distance), TILT, AZ (extra camera azimuth), FORCE (leaps started at once)
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://127.0.0.1:19581/index.html';
const OUT = process.argv[2] || '/tmp/skyfish_frames', SECS = +(process.argv[3] || 1), FPS = +(process.argv[4] || 30), WARM = +(process.argv[5] || 0);
const fs = require('fs'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' || /SkyFish/.test(m.text())) errs.push('console: ' + m.text()); });
    await p.addInitScript(() => { window.addEventListener('hd:ready', () => { window.__ready = 1; }); });
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'load' });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && typeof setTab === 'function', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} setTab('city'); });
    await p.waitForFunction(() => typeof M3 !== 'undefined' && M3.st && M3.st.ok && typeof FishDocks !== 'undefined' && FishDocks.ensure(), null, { timeout: 300000 });
    await p.waitForFunction(() => window.__ready, null, { timeout: 420000, polling: 500 }).catch(() => console.error('no hd:ready'));
    const E = { DOCK: process.env.DOCK, U: process.env.U, V: process.env.V, D: process.env.D, TILT: process.env.TILT, AZ: process.env.AZ };
    const pos = await p.evaluate(async (env) => { try { FirstGoal.dismiss(); } catch (e) {} try { closeModalQuiet(); } catch (e) {}
      const d = FishDocks.list()[+env.DOCK || 0], [x, , z] = FishDocks.world(d, env.U != null ? +env.U : -15, +env.V || 0, 0);
      Explore.enter(x, z, { d: +env.D || 15, tilt: env.TILT != null ? +env.TILT : 0.3, az: Math.atan2(x, z) + (+env.AZ || 0), face: Math.atan2(-x, -z) });
      await new Promise((r) => setTimeout(r, 2500)); return { x: Math.round(x), z: Math.round(z), ex: Explore.on };
    }, E);
    await p.waitForTimeout(3000);
    // virtual clock: hold every rAF callback and run them on our own steps
    await p.evaluate(() => { const t0 = performance.now(); let VT = t0; const q = []; window.__vt = { step(ms) { VT += ms; const cbs = q.splice(0); for (const f of cbs) try { f(VT); } catch (e) { console.error(e); } return cbs.length; } };
      performance.now = () => VT; const d0 = Date.now(); Date.now = () => d0 + (VT - t0); window.requestAnimationFrame = (f) => { q.push(f); return q.length; };
      const st0 = window.__vt.step; window.__vt.step = (ms) => { window.dispatchEvent(new Event('pointermove')); return st0(ms); }; /* keep the game off its idle frame rate */ });
    await p.waitForTimeout(800); await p.evaluate(() => { __vt.step(5000); });
    if (process.env.FORCE) await p.evaluate((n) => SkyFish.force(n), +process.env.FORCE);
    const dt = 1000 / FPS; for (let i = 0; i < WARM * FPS; i++) await p.evaluate((ms) => __vt.step(ms), dt);
    const N = Math.round(SECS * FPS), log = [];
    for (let i = 0; i < N; i++) { const inf = await p.evaluate((ms) => { __vt.step(ms); const I = SkyFish.info(); I.scr = []; SkyFish.group.children.forEach((m) => { if (m.visible && /Fish/.test(m.name)) { const q = m.position.clone().project(M3.camera); I.scr.push(Math.round((q.x + 1) * 195) + ',' + Math.round((1 - q.y) * 422)); } }); return I; }, dt);
      const t0 = Date.now(); await p.screenshot({ path: `${OUT}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92, timeout: 180000 }); if (i < 3) console.error('shot', i, Date.now() - t0, 'ms'); log.push(inf.air + ':' + inf.species.join('/') + '@' + inf.scr.join(' ')); }
    console.log(JSON.stringify({ pos, info: await p.evaluate(() => SkyFish.info()), errs: errs.slice(0, 5), air: log.filter((_, i) => i % Math.max(1, Math.round(FPS / 2)) === 0).join(' ') }));
  } finally { await b.close(); }
})();
