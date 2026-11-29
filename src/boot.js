/* ===== Boot (t790u, Dominic: "make a loading bar but also make sure that everything is loaded properly before showing the game ... the playing field doesn't
   load all the way and it seems borderline frozen when the game first starts up").
   The loading screen (src/boot.html, up from the first paint) stays over the game until every startup step is done AND the first full frames have drawn:
     gate (version check) -> save -> art (map images) -> world (worldgen) -> terrain (M3.init steps) -> nav (she is out on the map) -> player (her GLB)
     -> town -> assets (every GLB / texture / image in flight: Creatures, NpcKit, THREE.DefaultLoadingManager, tracked <img>) -> detail (close-up ground paint)
     -> shaders (M3.warm: renderer.compile of the map + her overlay, in chunks) -> frame (frames drawn behind the screen settle).
   The bar is the weighted sum of those steps (BOOT_CFG.STEPS). The heavy builds run one per slice with a paint in between (Boot.yieldPaint) so it keeps moving.
   Never hangs: once the bar has been stuck for BOOT_CFG.STALL_S (or after TIMEOUT_S in all) the game is shown anyway (HD_READY.timedOut, pending steps listed).
   Taps: the screen blocks them while it is up; under automation (navigator.webdriver: the test browsers) it lets pointer events through, so tests that
   drive the map before the reveal keep working.
   When it is up: window.HD_READY = { ms, timedOut, steps: { id: ms } } and a 'hd:ready' event on window.
   Look: BootUI below is the whole view (placeholder; Art restyles src/boot.html and/or replaces BootUI.set / BootUI.hide). ===== */
const BOOT_CFG = {
  STALL_S: 20,         // never hangs: show the game anyway once the bar hasn't moved for this long (a step that will never finish) ...
  TIMEOUT_S: 120,      // ... or after this long in all (run793: a fixed 45 s cut in during a slow but moving load under software GL)
  SETTLE_FRAMES: 3,    // after the shader warm-up: this many frames in a row ...
  SETTLE_MS: 120,      // ... each under this long (no hitch left) ...
  SETTLE_CAP_S: 5,     // ... or this long after the warm-up, whichever comes first (slow GPUs never get under SETTLE_MS)
  MIN_FRAMES: 2,       // full map frames drawn after the warm-up before the reveal
  ASSET_QUIET: 4,      // checks in a row with nothing in flight before 'assets' counts as done (a golem load starts on her first ticks)
  NAV_GRACE_S: 8,      // a step that only waits on lazy game state (town, detail) is let go this long after she is out, so it can't hold the screen
  FADE_MS: 250,
  STEPS: { gate: 2, save: 2, art: 6, world: 8, terrain: 30, nav: 8, player: 8, town: 4, assets: 12, detail: 3, shaders: 12, frame: 5 }, // bar weights
};
const BootUI = (() => { // the view: placeholder look, tiny API (set / hide) for Art
  const el = () => document.getElementById('hdBoot');
  function set(p, step) { const d = el(); if (!d) return; const v = Math.round(p * 1000) / 10, i = d.querySelector('.hbBar i'), b = d.querySelector('.hbBar'); if (i) i.style.width = v + '%'; d.dataset.p = v; d.dataset.step = step || ''; if (b) b.setAttribute('aria-valuenow', Math.round(v)); }
  function hide(ms) { const d = el(); if (!d) return; d.classList.add('out'); setTimeout(() => d.classList.remove('on'), ms); }
  return { set, hide, el };
})();
const Boot = (() => {
  const C = BOOT_CFG, B = { on: true, ready: false, timedOut: false, steps: {}, err: [], pend: 0, lm: 0, maxPend: 1, quiet: 0, warm: null, settle: 0, rN0: 0, exAt: 0, t: 0 };
  for (const k in C.STEPS) B.steps[k] = { w: C.STEPS[k], p: 0, done: false, ms: null };
  B.moved = 0; B.lastF = -1; try { if (navigator.webdriver) { const d = BootUI.el(); if (d) d.style.pointerEvents = 'none'; } } catch (e) {}
  const now = () => performance.now();
  function frac() { let a = 0, w = 0; for (const k in B.steps) { const s = B.steps[k]; w += s.w; a += s.w * (s.done ? 1 : s.p); } return w ? a / w : 1; }
  function cur() { for (const k in B.steps) if (!B.steps[k].done) return k; return 'ready'; }
  const paint = () => { const f = frac(); if (f > B.lastF + 1e-4) { B.lastF = f; B.moved = now(); } BootUI.set(f, cur()); };
  function prog(k, p) { const s = B.steps[k]; if (!s || s.done || !(p >= 0)) return; s.p = Math.max(s.p, Math.min(1, p)); paint(); }
  function done(k, note) { const s = B.steps[k]; if (!s || s.done) return; s.done = true; s.p = 1; s.ms = Math.round(now()); if (note) s.note = note; paint(); }
  function fail(k, e) { const s = B.steps[k]; if (s && !s.done) { s.err = String(e); B.err.push(k + ': ' + e); } done(k, 'error'); }
  // run fn after the bar has painted (one frame, then a task): long sync builds go one per slice instead of one long freeze
  function yieldPaint(fn) { if (!B.on || typeof requestAnimationFrame !== 'function') return fn(); let ran = false; const go = () => { if (!ran) { ran = true; fn(); } }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 250); /* (no rAF in a background tab) */ }
  // things in flight: tracked <img>, THREE's DefaultLoadingManager (TextureLoader etc), Creatures GLBs + their embedded images, the NPC kit
  function img(I) { if (!I || !B.on) return I; B.pend++; let f = false; const end = () => { if (!f) { f = true; B.pend--; } }; I.addEventListener('load', end); I.addEventListener('error', end); if (I.complete && I.naturalWidth) end(); return I; }
  if (typeof THREE !== 'undefined' && THREE.DefaultLoadingManager) { const M = THREE.DefaultLoadingManager, s0 = M.itemStart, e0 = M.itemEnd, x0 = M.itemError;
    M.itemStart = function (u) { B.lm++; return s0.call(this, u); }; M.itemEnd = function (u) { B.lm = Math.max(0, B.lm - 1); return e0.call(this, u); }; M.itemError = function (u) { return x0.call(this, u); }; }
  function pending() { let n = B.pend + B.lm; if (typeof Creatures !== 'undefined' && Creatures.pending) n += Creatures.pending(); if (typeof NpcKit !== 'undefined' && NpcKit.ST && NpcKit.ST.state === 'loading') n++; return n; }
  const has3d = () => typeof M3 !== 'undefined' && M3.st && M3.st.ok;
  const no3d = () => typeof M3 === 'undefined' || (M3.st && M3.st.no3d);
  function skipMap(why) { for (const k of ['terrain', 'nav', 'player', 'town', 'detail', 'shaders']) done(k, why); }
  function check() { const S = B.steps, t = now();
    if (S.world.done && !S.terrain.done && no3d()) skipMap('no 3D');
    if (!S.nav.done && typeof Explore !== 'undefined' && Explore.on) done('nav');
    if (S.nav.done && !B.exAt) B.exAt = t;
    const late = B.exAt && t - B.exAt > C.NAV_GRACE_S * 1000;
    if (S.nav.done && !S.player.done) { const c = typeof CharView !== 'undefined' && (CharView.worldRig || CharView.rig); if (c && (c.art || c.artErr)) done('player', c.artErr ? 'error' : null); } /* (no grace: she is the one thing the game can't start without; TIMEOUT_S still caps it) */
    if (S.terrain.done && !S.town.done && has3d()) { const T = typeof Town !== 'undefined' && Town.ST; if (!T || (T.built && !(typeof NpcKit !== 'undefined' && NpcKit.ST && NpcKit.ST.state === 'loading'))) done('town'); else if (late) done('town', 'late'); }
    if (!S.assets.done && S.nav.done && S.player.done) { const n = pending(); B.maxPend = Math.max(B.maxPend, n); prog('assets', 1 - n / B.maxPend); B.quiet = n ? 0 : B.quiet + 1; if (B.quiet >= C.ASSET_QUIET) done('assets'); }
    if (S.nav.done && !S.detail.done) { const d = M3.st.detail; if (d === 'ok' || d === 'off') done('detail'); else if (late) done('detail', 'late'); }
    if (!S.shaders.done && !B.warm && ['art', 'world', 'terrain', 'nav', 'player', 'town', 'assets', 'detail'].every((k) => S[k].done)) {
      if (has3d() && M3.warm) { B.warm = 'run'; M3.warm((p) => prog('shaders', p), (e) => { B.warm = 'done'; B.rN0 = M3.st.rN || 0; B.t = now(); if (e) fail('shaders', e); else done('shaders'); }); } else { B.warm = 'done'; B.t = now(); done('shaders', 'no 3D'); } }
    if (S.shaders.done && !S.frame.done) { const rn = has3d() ? (M3.st.rN || 0) - B.rN0 : C.MIN_FRAMES; prog('frame', Math.min(1, Math.max(rn / C.MIN_FRAMES, B.settle / C.SETTLE_FRAMES) * 0.9));
      if (rn >= C.MIN_FRAMES && (B.settle >= C.SETTLE_FRAMES || t - B.t > C.SETTLE_CAP_S * 1000)) done('frame'); }
    if (S.save.done && typeof ui !== 'undefined' && ui.tab !== 'city') { reveal(false, 'left the map'); return; } /* (another tab opened programmatically: nothing left to hold the screen for) */
    if (Object.values(S).every((s) => s.done)) reveal(false); }
  let last = 0; function loop(ts) { if (!B.on) return; const dt = last ? ts - last : 1e9; last = ts; B.settle = dt < C.SETTLE_MS ? B.settle + 1 : 0; try { check(); } catch (e) { console.error('boot check', e); } if (B.on) requestAnimationFrame(loop); }
  const iv = setInterval(() => { if (!B.on) return clearInterval(iv); if (document.hidden) try { check(); } catch (e) {} }, 500); // (rAF sleeps in a background tab)
  function reveal(timedOut, why) { if (!B.on) return; if (why) B.why = why; B.on = false; B.ready = true; B.timedOut = timedOut; clearInterval(iv); paint(); BootUI.set(1, 'ready'); BootUI.hide(C.FADE_MS);
    const steps = {}, left = []; for (const k in B.steps) { const s = B.steps[k]; steps[k] = s.ms; if (!s.done) left.push(k); else if (s.note) steps[k + '_note'] = s.note; }
    const D = { ms: Math.round(now()), timedOut, why: B.why || null, pending: left, errors: B.err.slice(), steps }; window.HD_READY = D;
    if (timedOut) console.warn('[boot] shown by the watchdog (stuck ' + C.STALL_S + ' s or ' + C.TIMEOUT_S + ' s in all); still pending: ' + left.join(', ')); else console.info('[boot] ready in ' + D.ms + ' ms');
    try { window.dispatchEvent(new CustomEvent('hd:ready', { detail: D })); } catch (e) {} }
  const wd = setInterval(() => { if (!B.on) return clearInterval(wd); if (now() - B.moved > C.STALL_S * 1000 || now() > C.TIMEOUT_S * 1000) { clearInterval(wd); reveal(true); } }, 1000);
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(loop);
  paint();
  return { prog, done, fail, yieldPaint, img, pending, skipMap, reveal, B, get on() { return B.on; }, get ready() { return B.ready; }, frac };
})();
