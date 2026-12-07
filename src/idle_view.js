/* ---------- IdleView (Dominic t1086u / t1086): THE LIVE VIEW OF HER IDLE TASK. One state function, IdleView.scene(), decides where she is, which way she faces and how the camera sits for the current idle task
   (S.idle.main: fishing, mining, combat; or a field drill linked to the centre slot). On load (the first map entry from the saved view) she is seated there at once, after the idle timer has paid the time away by maths;
   nothing missed is replayed. Mining / combat then run their own tick (walk-free: she is already at the vein / the mobs). Idle FISHING runs the live fish view: Fishing.startActive(site, { visual: true }) = the same beat clock,
   FishRig cast / slow retrieve / hook set / fight / catch reveal, vantage, Stop and tap-away as active fishing, but it pays nothing (the timer pays). Walking onto the dock with idle fishing selected engages it the same way.
   Stop (why 'stop') ends the idle fishing task itself (same as the Idle Task menu: accrual stops, the slot frees) as well as the view and the camera. Tap-away (why 'away') ends the VIEW only (the idle task stays on and the camera is free: Fishing.stopActive -> releaseView); it does not re-engage until she leaves the site or the task is restarted.
   While the page is hidden / closed the live fish view pauses (no motion loop), and resumes when visible. Data: IDLE_VIEW_CFG (src/idle_view_data.js). API: scene(), seat(), engage(), latched(). ---------- */
const IdleView = (() => {
  const C = IDLE_VIEW_CFG, R = { state: null, first: true, t: 0, latch: null, pend: null, last: null, fail: 0 };
  const has = () => C.ON && typeof S !== 'undefined' && !!S && typeof IdleCombat !== 'undefined' && typeof Explore !== 'undefined';
  const WS = () => Explore.WS || 6.35;
  const key = (m) => m.mode + ':' + m.kind + ':' + (m.since || 0);
  const saved = () => { const c = S.mapView && S.mapView.char; return c && isFinite(c.x) ? { x: c.x, y: c.y } : null; };
  const cam = (mode, face) => { const K = C.CAM[mode] || C.CAM.mining; return { face, az: face + Math.PI + K.SIDE, d: K.D, tilt: K.TILT }; };
  const faceTo = (x, y, tx, ty) => Math.atan2(tx - x, ty - y);
  // the Hollow dock spot nearest her (DOCK_SPOTS_CFG): where she stands and which way she casts
  function dockSpot(site, dock, x, y) { const R0 = typeof DOCK_SPOTS_CFG !== 'undefined' && DOCK_SPOTS_CFG.SITES[site]; if (!R0 || !R0.dock || typeof FishDocks === 'undefined') return null; const d = (FishDocks.list() || [])[dock]; if (!d) return null;
    let best = null, bd = Infinity; for (const s of R0.SPOTS) { const q = FishDocks.world(d, s.stand[0], s.stand[1], 0), a = FishDocks.world(d, (s.at || s.edge)[0], (s.at || s.edge)[1], 0), dd = Math.hypot(q[0] - x, q[2] - y); if (dd < bd) { bd = dd; best = { x: q[0], y: q[2], face: faceTo(q[0], q[2], a[0], a[2]) }; } } return best; }

  // a named spot (DOCK_SPOTS_CFG id) of a dock: where she stands and which way she casts
  function spotById(site, dock, id) { const R0 = typeof DOCK_SPOTS_CFG !== 'undefined' && DOCK_SPOTS_CFG.SITES[site]; if (!R0 || !R0.dock || typeof FishDocks === 'undefined') return null; const d = (FishDocks.list() || [])[dock], s = R0.SPOTS.find((q) => q.id === id) || R0.SPOTS[0]; if (!d || !s) return null;
    const q = FishDocks.world(d, s.stand[0], s.stand[1], 0), a = FishDocks.world(d, (s.at || s.edge)[0], (s.at || s.edge)[1], 0); return { dock, id: s.id, x: q[0], y: q[2], face: faceTo(q[0], q[2], a[0], a[2]) }; }
  const isDock = (m) => !!m && m.mode === 'fishing' && typeof FISHING_CFG !== 'undefined' && m.kind === FISHING_CFG.DOCKS.site;
  // the rod + reel gate: Fishing.canCast (the existing check: rod / reel / level). HOOK (fight-arms branch): when it adds a both-equipped gate, put it in Fishing.canCast, or expose Equip.fishReady() and it is honoured here too
  const gearOk = (site) => { try { if (!Fishing.canCast(site).ok) return false; return !(typeof Equip !== 'undefined' && typeof Equip.fishReady === 'function' && !Equip.fishReady()); } catch (e) { return false; } };
  // the spot she fishes: the one chosen (m.spot = 'dock:id', as DockSpots ids), else the default edge spot (IDLE_VIEW_CFG.DEFAULT_SPOT) of the dock she is on, or the nearest dock
  function targetSpot(m) { const site = m.kind, h = Explore.here(); if (!h) return null; let dock = null, id = C.DEFAULT_SPOT;
    if (m.spot && /^\d+:/.test(m.spot)) { dock = +m.spot.split(':')[0]; id = m.spot.split(':')[1]; }
    if (dock == null) { const w = Fishing.where(); if (w && w.dock != null) dock = w.dock; else { const P = Fishing.stand(site, FISHING_CFG.STAND_K) || []; let bd = Infinity; P.forEach((p, i) => { const q = Math.hypot(p.x - h[0], p.y - h[1]); if (q < bd) { bd = q; dock = i; } }); } }
    return dock == null ? null : spotById(site, dock, id); }

  // ---- THE ONE STATE FUNCTION: the scene of the current idle task, or null (no task / no location: the default view stays)
  const SC = {
    fishing(m) { const site = m.kind, here = (x, y) => { const w = Fishing.where(x, y); return w && w.site === site ? w : null; };
      if (m.view && here(m.view.x, m.view.y)) return { mode: 'fishing', site, x: m.view.x, y: m.view.y, face: m.view.face || 0 };
      const P = Fishing.stand(site, FISHING_CFG.STAND_K) || []; if (!P.length) return null; const ref = saved() || m.anchor || { x: P[0].x, y: P[0].y };
      P.sort((a, b) => Math.hypot(a.x - ref.x, a.y - ref.y) - Math.hypot(b.x - ref.x, b.y - ref.y)); const p = P[0], w = here(p.x, p.y);
      const sp = w && w.dock != null ? spotById(site, w.dock, (m.spot && m.spot.split(':')[1]) || C.DEFAULT_SPOT) : null; if (sp) return { mode: 'fishing', site, x: sp.x, y: sp.y, face: sp.face }; return { mode: 'fishing', site, x: p.x, y: p.y, face: p.face || 0 }; },
    mining(m) { const n = typeof IdleMine !== 'undefined' ? IdleMine.pickNode(m) : null; if (!n) return null; const st = Explore.oreStand(n); if (!st) return null; return { mode: 'mining', x: st[0], y: st[1], face: faceTo(st[0], st[1], n.x, n.y) }; },
    combat(m) { const a = m.anchor; if (!a) return null; const ref = saved() || { x: a.x + 1, y: a.y }; let dx = ref.x - a.x, dy = ref.y - a.y; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L; const k = Explore.reach(a.x + dx * C.COMBAT_STAND_M * WS(), a.y + dy * C.COMBAT_STAND_M * WS());
      return k ? { mode: 'combat', x: k[0], y: k[1], face: faceTo(k[0], k[1], a.x, a.y) } : null; },
    // (7 Dec, t1211u) idle cooking at a dock campfire: back at that fire (where she stood if still in its reach, else its stand spot), facing it. The Ledge fireplace is ledgeTask() below
    cooking(m) { const f = m.fire; if (!f || f.type !== 'camp' || typeof Cooking === 'undefined') return null; const q = Cooking.FS()[f.i]; if (!q) return null; const sv = saved(), reach = q.r + COOKING_CFG.FIRE.REACH_M * Cooking.wsM();
      let p = sv && Math.hypot(sv.x - q.x, sv.y - q.z) <= reach ? [sv.x, sv.y] : null; if (!p) { try { p = Cooking.campStand(f.i); } catch (e) { p = null; } } if (!p) return null; return { mode: 'cooking', x: p[0], y: p[1], face: faceTo(p[0], p[1], q.x, q.z) }; },
  };
  // the idle tasks seen only in the Ledge room: her idle smithing, idle cooking at the Ledge fireplace -> 'smithing' | 'hearth' | null
  function ledgeTask() { if (!has()) return null; const m = IdleCombat.main(); if (!m) return null; if (m.mode === 'smithing' && (m.smither || 'her') === 'her') return 'smithing'; if (m.mode === 'cooking' && m.fire && m.fire.type === 'hearth') return 'hearth'; return null; }
  // on load: into the Ledge (the Home tab, as the Mole's View does), then for the fireplace she walks to it (CharView.smithGo, the same walk as a tap on it); her smithing walks its own route (MoleSmith)
  function ledgeSeat() { const k = ledgeTask(); if (!k || typeof CharView === 'undefined' || !CharView.st) return false; const L = C.LEDGE_SEAT; R.ledge = { k, t: L.TRY_S, sent: false };
    setTimeout(() => { const tab = document.querySelector('nav#tabs [data-tab=home]'); if (tab && !CharView.st.home) tab.click(); }, L.AFTER_MS); return true; }
  function ledgeStep(dt) { const q = R.ledge; if (!q) return; if ((q.t -= dt) <= 0 || ledgeTask() !== q.k) { R.ledge = null; return; } const G = CharView.st.gnd; if (!CharView.st.home || !G || !G.home) return;
    if (CharView.HM && CharView.HM.area === 'basement' && CharView.bsTo) { CharView.bsTo('ledge'); return; }
    if (q.k === 'hearth') { if (Cooking.hearthNear()) { R.ledge = null; return; } if (!q.sent && CharView.smithSpot && CharView.smithGo) { const sp = CharView.smithSpot('fireplace'); if (sp && CharView.smithGo(sp.x, sp.z)) q.sent = true; } return; }
    R.ledge = null; }
  if (typeof window !== 'undefined' && !window.__hdIdleLedge) { window.__hdIdleLedge = true; let last = 0; const f = (t) => { const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t; try { if (R.ledge) ledgeStep(dt); } catch (e) { console.error(e); } requestAnimationFrame(f); }; if (typeof requestAnimationFrame === 'function') requestAnimationFrame(f); }
  function drillScene() { const T = S.lumenCircle && S.lumenCircle.task, D = S.drills && S.drills.list, t = T && T.c; if (!t || !D || t.indexOf((typeof LUMEN_CIRCLE_CFG !== 'undefined' && LUMEN_CIRCLE_CFG.LINK.PREFIX) || 'drill:') !== 0) return null;
    const d = D.find((q) => q.id === t.slice(t.indexOf(':') + 1)); if (!d || d.camp || !isFinite(d.sx)) return null; const ref = saved() || { x: d.sx + 1, y: d.sy }; let dx = ref.x - d.sx, dy = ref.y - d.sy; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    const k = Explore.reach(d.sx + dx * C.DRILL_STAND_M * WS(), d.sy + dy * C.DRILL_STAND_M * WS()); return k ? { mode: 'drill', x: k[0], y: k[1], face: faceTo(k[0], k[1], d.sx, d.sy) } : null; }
  function scene() { if (!has()) return null; try { const m = IdleCombat.main(); let sc = null; if (m) sc = SC[m.mode] ? SC[m.mode](m) : null; else sc = drillScene(); if (!sc) return null; sc.cam = cam(sc.mode, sc.face); return sc; } catch (e) { console.error(e); return null; } }

  // ---- the load seat: the first map entry from the saved view is moved to the scene (the timer has paid the time away by maths first)
  function wrapEnter() { if (typeof Explore === 'undefined' || Explore.enter._idleView) return; const e0 = Explore.enter;
    Explore.enter = function (x, y, vw) { let a = arguments;
      if (R.first && has() && (x == null ? !vw : !!(vw && S.mapView && vw === S.mapView.char)) && performance.now() < C.SEAT_WITHIN_S * 1000) { R.first = false;
        try { IdleCombat.pulse(); } catch (e) {} const sc = scene(); if (sc) { R.pend = sc; a = [sc.x, sc.y, Object.assign({}, vw || {}, sc.cam)]; } else ledgeSeat(); }
      else if (R.first && performance.now() >= C.SEAT_WITHIN_S * 1000) R.first = false;
      return e0.apply(this, a); }; Explore.enter._idleView = true; }
  wrapEnter();

  // ---- idle fishing: the live view (same as active fishing, paying nothing)
  function engage() { const m = typeof Fishing !== 'undefined' && Fishing.idleMain && Fishing.idleMain(); if (!m || Fishing.active()) return { ok: false, why: 'busy' };
    const G = CharView.st.gnd, h = Explore.here(), w = Fishing.where(); if (!G || !h || !w || w.site !== m.kind) return { ok: false, why: 'far' };
    const sp = w.dock != null ? dockSpot(m.kind, w.dock, h[0], h[1]) : null; if (sp) G.face = sp.face;
    const r = Fishing.startActive(m.kind, { visual: true }); if (r && r.ok) { m.view = { x: Math.round(h[0] * 100) / 100, y: Math.round(h[1] * 100) / 100, face: +G.face.toFixed(3) }; R.pend = null; R.latch = null; } return r || { ok: false }; }
  window.addEventListener('hd:fishing', (e) => { const d = e.detail; if (d && d.phase === 'stop' && d.visual && d.why === 'away') { const m = Fishing.idleMain(); if (m) R.latch = key(m); } }); /* (tap-away leaves the task on and latches against re-engage; Stop ends the task, so there is nothing to latch) */
  function step(dt) { R.t -= dt; if (R.t > 0) return; R.t = C.CHECK_S; if (!has() || !Explore.on || document.hidden || typeof Fishing === 'undefined' || !Fishing.idleMain) return;
    const m = Fishing.idleMain(); if (!m) { R.latch = null; return; } if (Fishing.active()) return;
    const w = Fishing.where(); if (R.latch) { if (R.latch !== key(m) || !w || w.site !== m.kind) R.latch = null; else return; }
    const G0 = CharView.st.gnd; if (isDock(m)) return dockStep(m, w, G0);
    if (!w || w.site !== m.kind) return; const G = CharView.st.gnd; if (!G || G.goal || G.path || (typeof S !== 'undefined' && S.mosbyRide && S.mosbyRide.on)) return;
    if (R.fail > 0) { R.fail -= C.CHECK_S; return; } const r = engage(); if (!r.ok) R.fail = C.RETRY_S; }
  // idle fishing at a Hollow dock: she walks to the dock spot at the edge (from anywhere), then faces the water and the live view starts. Fishing.tick hands the dock case to owns / walkState; dockStep does the walking
  function dockStep(m, w, G) { if (!G || (S.mosbyRide && S.mosbyRide.on)) return; if (!gearOk(m.kind)) { R.state = 'waiting'; return; } if (G.goal || G.path) { R.state = 'walking'; return; }
    const t = targetSpot(m), h = Explore.here(); if (!t || !h) { R.state = 'waiting'; return; }
    if (Math.hypot(h[0] - t.x, h[1] - t.y) <= C.ARRIVE_M * WS()) { if (R.fail > 0) { R.fail -= C.CHECK_S; return; } const r = engageAt(m, t); R.state = r.ok ? 'fishing' : 'waiting'; if (!r.ok) R.fail = C.RETRY_S; return; }
    const P = Explore.goTo(t.x, t.y, null, { noMark: true }); R.state = P ? 'walking' : 'waiting'; }
  function engageAt(m, t) { const G = CharView.st.gnd; if (t && G) G.face = t.face; return engage(); }
  const owns = (m) => C.ON && isDock(m), walkState = () => R.state || 'walking';

  if (typeof Explore !== 'undefined' && !Explore.tick._idleView) { const t0 = Explore.tick; Explore.tick = function (dt) { const r = t0.apply(this, arguments); try { step(dt || 0); } catch (e) { console.error(e); } return r; }; Explore.tick._idleView = true; }

  // ---- no motion loop while the page is hidden or closed; the live view resumes when it is visible again
  const pause = () => { try { if (C.PAUSE_HIDDEN && typeof Fishing !== 'undefined') Fishing.pauseView(); } catch (e) {} }, resume = () => { try { if (typeof Fishing !== 'undefined') Fishing.resumeView(); } catch (e) {} };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else resume(); });
  for (const e of ['pagehide', 'freeze']) window.addEventListener(e, pause); window.addEventListener('pageshow', () => { if (!document.hidden) resume(); });

  return { CFG: C, scene, engage, ledgeTask, ledgeSeat, step, owns, walkState, targetSpot, gearOk, latched: () => R.latch, get R() { return R; } };
})();
