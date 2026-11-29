// (t790u) boot loading screen: the game is shown only once everything is in. Waits on the game's own 'hd:ready' event (no fixed delays), checks the bar
// moved with the real load steps, everything was loaded at the reveal and the overlay goes away; then measures the stalls after the reveal.
// BASE=<url> (optional) first loads the previous build the same way (its reveal = '#cityLoader' hidden) for a before/after. No renders/screenshots.
const { chromium } = require('playwright-core');
const URL = process.env.URL || 'http://localhost:8765/index.html', BASE = process.env.BASE || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const FRAMES_AFTER = 60; // frames measured after the reveal
const init = () => { const T = window.__bt = { gaps: [], ps: [], ready: null, snap: null, rev: null, full: null, on0: null };
  let last = 0; const f = (ts) => { if (last) T.gaps.push([ts, ts - last]); last = ts; requestAnimationFrame(f); }; requestAnimationFrame(f);
  const field = () => { try { const c = CharView.worldRig || CharView.rig, WG = typeof WorldGolems !== 'undefined' && WorldGolems.W; const gl = !WG || Object.keys(WG.loading || {}).every((k) => Creatures.ready(k) || Creatures.error(k));
    return !!(M3.st.ok && Explore.on && c && c.art && Town.ST.built && !(NpcKit.ST.state === 'loading') && gl && (!Creatures.pending || Creatures.pending() === 0)); } catch (e) { return false; } };
  const iv = setInterval(() => { if (!T.full && field()) T.full = performance.now(); }, 50);
  document.addEventListener('DOMContentLoaded', () => { const d = document.getElementById('hdBoot');
    if (d) { T.on0 = d.classList.contains('on'); new MutationObserver(() => { T.ps.push([performance.now(), +d.dataset.p, d.dataset.step]); if (!T.rev && d.classList.contains('out')) T.rev = performance.now(); }).observe(d, { attributes: true }); }
    const L = document.getElementById('cityLoader'); if (L && !d) new MutationObserver(() => { if (L.classList.contains('hidden') && typeof M3 !== 'undefined' && M3.st.ok) T.rev = performance.now(); }).observe(L, { attributes: true, attributeFilter: ['class'] }); });
  window.addEventListener('hd:ready', (e) => { T.ready = e.detail; const c = CharView.worldRig || CharView.rig;
    T.snap = { m3: !!M3.st.ok, ex: !!Explore.on, art: !!(c && c.art), town: !!Town.ST.built, kit: NpcKit.ST.state, pend: Creatures.pending(), bootPend: Boot.pending(), detail: M3.st.detail, warmMs: M3.st.warmMs, progs: M3.st.warmProgs, warmN: M3.st.warmN, rN: M3.st.rN, field: field(), frac: Boot.frac() }; }); };
async function one(b, url, label) {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(init); const t0 = Date.now(); await p.goto(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), { timeout: 90000, waitUntil: 'commit' });
  await p.waitForFunction(() => window.__bt && window.__bt.rev, null, { timeout: 240000, polling: 100 }).catch(() => {});
  await p.waitForFunction((n) => { const T = window.__bt; return T.rev && T.gaps.filter((g) => g[0] > T.rev).length >= n; }, FRAMES_AFTER, { timeout: 240000, polling: 100 }).catch(() => {});
  await p.waitForFunction(() => window.__bt.full, null, { timeout: 120000, polling: 100 }).catch(() => {});
  const R = await p.evaluate((n) => { const T = window.__bt, post = T.gaps.filter((g) => g[0] > T.rev).slice(0, n).map((g) => g[1]), pre = T.rev ? T.gaps.filter((g) => g[0] <= T.rev).map((g) => g[1]) : [];
    const ps = T.ps.map((q) => q[1]); let mono = true; for (let i = 1; i < ps.length; i++) if (ps[i] < ps[i - 1] - 1e-6) mono = false;
    const d = document.getElementById('hdBoot');
    return { rev: T.rev && Math.round(T.rev), full: T.full && Math.round(T.full), on0: T.on0, ready: T.ready, snap: T.snap, nP: new Set(ps).size, mono, pLast: ps[ps.length - 1], steps: [...new Set(T.ps.map((q) => q[2]))],
      postMax: Math.round(Math.max(0, ...post)), postN: post.length, post200: post.filter((x) => x > 200).length, postMed: Math.round(post.slice().sort((a, b) => a - b)[post.length >> 1] || 0), preMax: Math.round(Math.max(0, ...pre)),
      shown: d ? d.classList.contains('on') && !d.classList.contains('out') : null, tab: typeof ui !== 'undefined' && ui.tab }; }, FRAMES_AFTER);
  if (R.ready || !BASE || label === 'new') await p.waitForFunction(() => { const d = document.getElementById('hdBoot'); return !d || !d.classList.contains('on'); }, null, { timeout: 5000 }).catch(() => {});
  R.goneAfter = await p.evaluate(() => { const d = document.getElementById('hdBoot'); return !d || !d.classList.contains('on'); }); R.errs = errs.slice(0, 4); R.wall = Date.now() - t0;
  await p.context().close(); return R; }
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let O = null; if (BASE) { O = await one(b, BASE, 'base'); console.log('BASE (previous build: its loader hides as soon as the terrain is built):', JSON.stringify({ reveal: O.rev, fieldComplete: O.full, postMaxGap: O.postMax, postGaps200: O.post200, postMed: O.postMed, frames: O.postN, errs: O.errs })); }
  const N = await one(b, URL, 'new'); const D = N.ready || {}, Sn = N.snap || {};
  console.log('NEW:', JSON.stringify({ reveal: N.rev, ready: D, fieldComplete: N.full, postMaxGap: N.postMax, postGaps200: N.post200, postMed: N.postMed, preMaxGap: N.preMax, frames: N.postN, barValues: N.nP, steps: N.steps, snap: Sn, wall: N.wall }));
  ok(N.on0 === true, 'the loading screen is up from the first paint (in the page before the game script)');
  ok(!!N.ready && !D.timedOut && !D.why && !(D.pending || []).length && !(D.errors || []).length, 'the game says it is ready (hd:ready) without the timeout, nothing pending, no step errors ' + JSON.stringify(D));
  ok(N.nP >= 8 && N.mono && N.pLast === 100, `the bar moves with the load steps: ${N.nP} distinct values, never goes back, ends at 100% (steps seen: ${N.steps.join(' > ')})`);
  ok(Sn.m3 && Sn.ex && Sn.art && Sn.town && Sn.kit !== 'loading' && Sn.pend === 0 && Sn.bootPend === 0 && Sn.detail === 'ok' && Sn.warmMs >= 0 && Sn.warmN > 0 && Sn.field, 'at the reveal everything is in: 3D map, she is out on it with her model, the town, no GLB / texture / image in flight, the close-up ground paint, shaders warmed ' + JSON.stringify(Sn));
  ok(N.goneAfter && N.tab === 'city', 'the loading screen goes away after the reveal and the game is on the map');
  ok(N.full && N.rev && N.full <= N.rev + 50, `the playing field is complete when it is shown (complete ${N.full} ms, shown ${N.rev} ms)`);
  /* software GL here: every frame is seconds long, so a freeze is judged relative to the run's own median frame (run793: an absolute 2 s bar could never pass) */
  ok(N.postN >= FRAMES_AFTER && N.postMax <= 2.5 * N.postMed, `no freeze after the reveal: longest frame ${N.postMax} ms <= 2.5 x the median ${N.postMed} ms over ${N.postN} frames` + (O ? ` - previous build: longest ${O.postMax} ms = ${(O.postMax / Math.max(1, O.postMed)).toFixed(1)} x its median ${O.postMed} ms` : ''));
  if (O) console.log(`INFO before/after (ms from navigation, software GL): shown ${O.rev} -> ${N.rev}; field complete ${O.full} -> ${N.full}; field complete after shown ${O.full && O.rev ? O.full - O.rev : '?'} -> ${N.full && N.rev ? N.full - N.rev : '?'}; longest frame after shown ${O.postMax} -> ${N.postMax}`);
  ok(!N.errs.length, 'no page / console errors ' + N.errs.join(' | '));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0); })();
