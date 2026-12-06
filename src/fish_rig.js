/* ---------- FishRig: the cast -> retrieve -> hook -> fight sequence of one catch (numbers: FISHING_CFG.RIG / .CAST in src/fishing_data.js). Logic only, on its own real clock:
   the rod pose (src/char3d.js rodTwo), the rod's bend (src/fishing_ui.js, Rods.bend) and the line + lure paint (src/fishing_ui.js) all read FishRig.now(). Active fishing drives it from the beat clock
   (src/fishing.js); the idle-fishing path (walk, cast, retrieve, bite, fight, catch) calls the same API:
     FishRig.begin({ biteS, hookS, fightS, revealS })   start a catch's sequence now: the bite lands biteS s after the cast begins (= the cycle's cast + wait beats), the hook set takes hookS, the fight fightS, then revealS
     FishRig.sync(part)   'bite' | 'reel' | 'reveal': snap the clock to that part's start (active fishing keeps the beat clock and the rig in step)
     FishRig.now()        null, or { t, part: 'cast' | 'retrieve' | 'hook' | 'fight' | 'reveal', ct (cast clock s), rp (retrieve 0..1), ht / ft / rt (s into the hook / fight / reveal), hp, fp (hook / fight 0..1), land: { a (deg), k }, tension 0..1, dart -1..1, crank (turns / s) }
     FishRig.end()        stop
   One cast per catch: the landing is rolled in begin() and never repeats the last one (a different angle by MIN_DA_DEG or a different distance by MIN_DK). ---------- */
const FishRig = (() => {
  const R = () => FISHING_CFG.RIG, K = () => FISHING_CFG.CAST, G = { on: false, t0: 0, o: null, land: null, last: null, n: 0 };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = () => Math.random();
  function roll() { const S = R().SPREAD; let best = null; for (let i = 0; i < 24; i++) { const a = (rnd() * 2 - 1) * S.ANG_DEG, k = S.K_MIN + rnd() * (S.K_MAX - S.K_MIN), q = { a, k };
      if (!G.last || Math.abs(a - G.last.a) >= S.MIN_DA_DEG || Math.abs(k - G.last.k) >= S.MIN_DK) { best = q; break; } best = best || q; }
    if (best && G.last && Math.abs(best.a - G.last.a) < S.MIN_DA_DEG && Math.abs(best.k - G.last.k) < S.MIN_DK) best = { a: G.last.a > 0 ? -S.ANG_DEG * 0.6 : S.ANG_DEG * 0.6, k: G.last.k }; // (the safe fallback: the other side)
    return best; }
  const clock = () => (G.hold != null ? G.hold : (performance.now() - G.t0) / 1000); // (hold(t): freeze the clock at t seconds for tests and stills; hold(null) lets it run on)
  function begin(o) { o = o || {}; const Rg = R(); G.o = { biteS: Math.max(Rg.LAND_S + 0.2, +o.biteS || 22), hookS: +o.hookS || 0.8, fightS: +o.fightS || 3, revealS: +o.revealS || 2.5 }; G.land = roll(); G.last = G.land; G.n++; G.t0 = performance.now(); G.on = true; try { window.dispatchEvent(new CustomEvent('hd:fishrig', { detail: { phase: 'begin' } })); } catch (e) {} return G.land; }
  function end() { G.on = false; }
  function sync(part) { if (!G.on) return; const O = G.o, at = { bite: O.biteS, reel: O.biteS + O.hookS, reveal: O.biteS + O.hookS + O.fightS }[part]; if (at != null) G.t0 = performance.now() - at * 1000; }
  function now() { if (!G.on) return null; const O = G.o, Rg = R(), t = clock(), L = Rg.LAND_S, T1 = O.biteS, T2 = T1 + O.hookS, T3 = T2 + O.fightS, F = Rg.FIGHT, H = Rg.HOOK;
    const out = { t, land: G.land, n: G.n, ct: t, ht: 0, ft: 0, rt: 0, rp: 0, hp: 0, fp: 0, tension: 0, dart: 0, crank: 0, part: 'cast', bite: O.biteS, retrieveS: Math.max(0.1, T1 - L) };
    if (t < L) { out.part = 'cast'; return out; }
    if (t < T1) { out.part = 'retrieve'; out.rp = clamp((t - L) / (T1 - L), 0, 1); out.tension = 0.12; out.crank = Rg.RETRIEVE.CRANK_HZ * clamp(5 / out.retrieveS, 0.25, 3); return out; }
    if (t < T2) { out.part = 'hook'; out.ht = t - T1; out.rp = 1; out.hp = clamp((t - T1) / O.hookS, 0, 1); out.tension = 1; out.dart = 0; out.crank = 0; return out; }
    if (t < T3) { const fs = t - T2; out.part = 'fight'; out.ht = O.hookS; out.ft = fs; out.rp = 1; out.fp = clamp(fs / O.fightS, 0, 1); const pulse = 0.5 + 0.5 * Math.sin(2 * Math.PI * F.PULSE_HZ * fs); out.tension = 0.7 + 0.3 * pulse;
      out.dart = (Math.sin(2 * Math.PI * F.DART_HZ * fs) * 0.75 + Math.sin(2 * Math.PI * F.DART_HZ * 2.3 * fs + 1.3) * 0.25) * Math.min(1, fs / 0.3) * (1 - 0.6 * out.fp); out.crank = F.CRANK_HZ; return out; }
    if (t < T3 + O.revealS) { out.part = 'reveal'; out.ht = O.hookS; out.ft = O.fightS; out.rt = t - T3; out.rp = 1; out.fp = 1; return out; }
    return null; }
  return { begin, end, sync, now, hold: (t) => { G.hold = t == null ? null : +t; if (t == null && G.on) { /* resume from the frozen time */ } },  active: () => G.on, CFG: R, last: () => G.last };
})();
