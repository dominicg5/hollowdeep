/* ---------- FISHING: the skill's logic (numbers: FISHING_CFG in src/fishing_data.js; weight / grade / stringer: FishFood; XP: Skills.awardFish).
   A cast rolls a rarity tier (the lure's odds; idle and offline Rare / Super at FISHING_CFG.IDLE_RS of active), then a species from the site's fish the player's Fishing level has
   unlocked (below a fish's level it can never bite; past its prime band a Common or Rare weighs ABOVE_BAND_W), then FishFood.roll (Fishing level alone sets size) and
   FishFood.catchFish (stringer, record, seen), and pays Skills.awardFish (base x (1 + 3 t^10)). A cast needs the rod in Tool 1 and the Reel in Tool 2 (Fishing.rod() / canCast; the same no-tool toast). Fishing.rod() also gives the set's speed. Sites gate by FISHING_CFG.SITES[].need; the three Hollow docks fish the rim's table.
   ACTIVE: Fishing.startActive(site) runs the beat clock (cast, wait, bite, reel, reveal) while she stands at the site and lands one catch per cycle; it never banks time away.
   IDLE / OFFLINE: Fishing.startIdle(site) is an IdleCombat timer mode ('fishing', the centre slot like idle mining): 5 s batches online, one batch on return (72 h cap). Same XP per hour
   as active. An away batch lands on the stringer as grouped stacks (FishFood.catchStack), not one object per fish.
   No UI here: Art's fishing UI v1.2 (cast HUD, lure picker, Idle Menu fishing) is src/fishing_ui.js + src/idle_menu.js; the reveal is src/fish_reveal.js.
   Events for them: window 'hd:fishing' { phase, site, dock } (active beats), 'hd:fishcatch' { fish, xp, record, first, max, mode }, plus the idle timer's own 'hd:idle' / 'hd:idlebatch'. ---------- */
const Fishing = (() => {
  const C = FISHING_CFG;
  const has = () => typeof S !== 'undefined' && !!S;
  const ROW = {}; for (const r of C.FISH) ROW[r[0]] = { id: r[0], site: r[1], rarity: r[2], level: r[3], to: r[4] };
  const LURE = {}; for (const r of C.LURES) LURE[r[0]] = { id: r[0], name: r[1], level: r[2], odds: r[3], fav: (C.AFFINITY && C.AFFINITY[r[0]]) || [] };
  const TIERS = ['common', 'rare', 'super'];
  const fire = (n, d) => { try { window.dispatchEvent(new CustomEvent(n, { detail: d })); } catch (e) {} };
  const say = (t, n) => { if (typeof toast === 'function') toast(String(t).replace('{n}', n)); };
  const level = () => { try { return typeof Skills !== 'undefined' && Skills.level ? Math.max(1, Skills.level(C.SKILL)) : 1; } catch (e) { return 1; } };

  // ---- state: S.fishing = { v, lure, last (the last species caught: the Idle Menu's centre portrait), skins { species: true } (MAX catches), wr { species: { at, xp } } (server-confirmed #1 records) }
  const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
  function st() { if (!has()) return { v: C.V, lure: C.LURE_DEFAULT, last: null, skins: {}, wr: {} }; let f = S.fishing; if (!f || typeof f !== 'object' || Array.isArray(f)) f = S.fishing = { v: C.V, lure: C.LURE_DEFAULT };
    f.v = C.V; if (!LURE[f.lure]) f.lure = C.LURE_DEFAULT; f.skins = obj(f.skins); f.wr = obj(f.wr); if (f.last && !ROW[f.last]) f.last = null; if (f.last === undefined) f.last = null; return f; }

  // ---- the rod hook: speed, and the set that lets her fish. Without ROD_CFG every cast is a Twig x1.00. With it (src/rods.js on main): she needs the rod in Tool 1
  // and the Reel in Tool 2 (FISH_GEAR.REEL, Equip.reelNow) to start a cast or idle fishing; canCast reuses TEXT.noRod when either is missing. rod() still reports a
  // fallback speed / grade for the HUD when the set is off (ok: false).
  function rod() {
    if (typeof ROD_CFG === 'undefined' || !ROD_CFG || !ROD_CFG.GRADES) return { ok: true, grade: 'twig', speed: C.ROD_SPEED.twig, stub: true };
    const g = has() && S.rod && ROD_CFG.GRADES[S.rod] ? S.rod : null;
    const reelOn = typeof Equip !== 'undefined' && Equip.reelNow ? !!Equip.reelNow() : false;
    if (!g) return { ok: false, why: 'norod', grade: 'twig', speed: C.ROD_SPEED.twig, bare: true };
    // (Dominic 6 Dec) both the rod and the Reel must be equipped to fish, active or idle; a rod with no Reel in Tool 2 is not a set (why: 'noreel')
    if (typeof FISH_GEAR !== 'undefined' && !reelOn) return { ok: false, why: 'noreel', grade: FISH_GEAR.NO_REEL_SPEED, speed: C.ROD_SPEED[FISH_GEAR.NO_REEL_SPEED], bare: true, noReel: true, held: g };
    const G = ROD_CFG.GRADES[g]; return { ok: true, grade: g, speed: +(G.speed || C.ROD_SPEED[g] || 1) };
  }
  const FIXED = C.BEATS.reduce((a, b) => a + b[1], 0);
  const cycle = (speed) => FIXED + Math.max(C.WAIT_MIN_S, C.CYCLE_S / Math.max(0.01, speed || 1) - FIXED);
  const beats = (speed) => { const w = cycle(speed) - FIXED; let t = 0; return C.BEATS.map(([id, s]) => { const d = id === 'wait' ? w : s, o = { id, at: t, s: d }; t += d; return o; }); };

  // ---- sites, locks and the fish pool
  const siteOf = (id) => C.SITES[id] || null;
  const siteNeed = (id) => (C.SITES[id] ? C.SITES[id].need : Infinity);
  function canCast(site, L) { L = L == null ? level() : L; const s = siteOf(site); if (!s) return { ok: false, why: 'nosite' };
    if (L < s.need) return { ok: false, why: 'level', need: s.need }; const r = rod(); if (!r.ok) return { ok: false, why: r.why }; return { ok: true, rod: r }; }
  // the pool: each tier's unlocked fish at the site with its pick weight (past-band fade x the lure's affinity for that fish: AFF_MULT by rarity)
  function pool(site, L, lureId) { L = L == null ? level() : L; const P = { common: [], rare: [], super: [] }, fav = (LURE[lureId || st().lure] || LURE[C.LURE_DEFAULT]).fav;
    for (const id in ROW) { const f = ROW[id]; if (f.site !== site || f.level > L) continue; const w = (f.rarity === 'super' || L <= f.to ? 1 : C.ABOVE_BAND_W) * (fav.includes(id) ? (C.AFF_MULT[f.rarity] || 1) : 1); P[f.rarity].push({ id, w }); } return P; }
  // tier odds per cast (fractions): the lure's %, idle Rare / Super x IDLE_RS; a tier with nothing unlocked here (or Rare before RARE_LEVEL) counts as Common
  function tierOdds(site, L, mode, lureId) { L = L == null ? level() : L; const P = pool(site, L), lu = LURE[lureId || st().lure] || LURE[C.LURE_DEFAULT], q = mode === 'idle' ? C.IDLE_RS : 1;
    const r = P.rare.length && L >= C.RARE_LEVEL ? lu.odds[1] * q : 0, s = P.super.length ? lu.odds[2] * q : 0; return { common: (100 - r - s) / 100, rare: r / 100, super: s / 100 }; }
  function pick(site, o) { o = o || {}; const L = o.level == null ? level() : o.level, rnd = o.rnd || Math.random, P = pool(site, L, o.lure); if (!P.common.length && !P.rare.length && !P.super.length) return null;
    const T = tierOdds(site, L, o.mode, o.lure); let x = rnd(), tier = 'common'; for (const k of TIERS) { if (x < T[k]) { tier = k; break; } x -= T[k]; }
    const list = P[tier].length ? P[tier] : P.common.length ? P.common : P.rare.length ? P.rare : P.super; const W = list.reduce((a, f) => a + f.w, 0); let y = rnd() * W;
    for (const f of list) { if (y < f.w) return { sp: f.id, rarity: ROW[f.id].rarity }; y -= f.w; } return { sp: list[list.length - 1].id, rarity: ROW[list[list.length - 1].id].rarity }; }
  // expected XP per cast: E[1 + k t^pow] with t = u^e(L) is 1 + k / (pow e + 1) (the Colossal tail moves t only inside its 1% band)
  const sizeMult = (L) => { const e = typeof FishFood !== 'undefined' ? FishFood.exponent(L) : 1; return 1 + C.XP_SIZE.k / (C.XP_SIZE.pow * e + 1); };
  function expectedXp(site, L, mode, lureId) { L = L == null ? level() : L; const P = pool(site, L, lureId), T = tierOdds(site, L, mode, lureId); let x = 0;
    for (const k of TIERS) { const list = P[k].length ? P[k] : null; if (!list || !T[k]) continue; const W = list.reduce((a, f) => a + f.w, 0); for (const f of list) x += T[k] * (f.w / W) * Skills.fishBase(f.id); }
    if (!P.common.length && T.common) { /* (no Common here: the Common share falls back like pick()) */ } return x * sizeMult(L); }

  // ---- lures: rarity odds + species affinity. Unlocked by Fishing level only, unlimited (Dominic 4 Dec)
  const lure = () => st().lure;
  function setLure(id) { const u = LURE[id]; if (!u) return { ok: false, why: 'bad' }; if (level() < u.level) return { ok: false, why: 'level', need: u.level };
    st().lure = id; if (typeof save === 'function') save(); fire('hd:fishlure', { lure: id }); return { ok: true, lure: id }; }
  const lures = () => C.LURES.map((r) => { const u = LURE[r[0]]; return { id: u.id, name: u.name, level: u.level, odds: u.odds.slice(), fav: u.fav.slice(), unlocked: level() >= u.level, on: st().lure === u.id }; });

  // ---- where she stands: a Hollow dock deck, or a site's lip (or just past it)
  function where(x, y) { if (x == null) { const h = typeof Explore !== 'undefined' && Explore.on ? Explore.here() : null; if (!h) return null; x = h[0]; y = h[1]; }
    if (typeof FishDocks !== 'undefined' && FishDocks.deckAt && FishDocks.deckAt(x, y) != null) { const D = FishDocks.list() || []; let bi = -1, bd = Infinity; D.forEach((d, i) => { const q = Math.hypot(x - d.cx, y - d.cy); if (q < bd) { bd = q; bi = i; } }); return { site: C.DOCKS.site, dock: bi }; }
    if (typeof ValleyDocks !== 'undefined' && ValleyDocks.dockOf) { const vd = ValleyDocks.dockOf(x, y); if (vd) return { site: vd.site, dock: null, zone: 'dock', vdock: true }; } /* on a small valley fishing dock (src/valley_docks.js) */
    if (typeof FishSites === 'undefined') return null; const a = FishSites.at(x, y, C.LIP_PAD_M * FishSites.WS); return a ? { site: a.site.id, dock: null, zone: a.zone } : null; }

  // ---- standing spots for idle walks: a crevice site's lip spots, or the end of each Hollow dock's main deck; and her distance (m) to a site
  function stand(site, k) { if (site === C.DOCKS.site) { if (typeof FishDocks === 'undefined') return []; return (FishDocks.list() || []).map((d) => { const p = FishDocks.world(d, C.DOCKS.STAND_U, 0, 0); return { x: p[0], y: p[2] }; }); }
    if (typeof ValleyDocks !== 'undefined' && ValleyDocks.stand) { const vs = ValleyDocks.stand(site); if (vs) return [vs]; } /* the stand is on the end of the site's small dock */
    return typeof FishSites !== 'undefined' ? (FishSites.stand(site, k) || []) : []; }
  function dist(site, x, y) { const WS = typeof FishSites !== 'undefined' ? FishSites.WS : 6.35; if (site === C.DOCKS.site) { const P = stand(site); return P.length ? Math.min(...P.map((p) => Math.hypot(p.x - x, p.y - y))) / WS : null; }
    const s = typeof FishSites !== 'undefined' ? FishSites.get(site) : null; return s ? Math.max(0, FishSites.sd(s, x, y) / WS) : null; }

  // ---- one cast landed: pick, roll, stringer, XP (active and online idle). o: { mode, rnd, now, level, lure, quiet, noXp }
  function castOne(site, o) { o = o || {}; const L = o.level == null ? level() : o.level, p = pick(site, Object.assign({}, o, { level: L })); if (!p || typeof FishFood === 'undefined') return null;
    const fish = FishFood.roll(p.sp, { level: L, mode: o.mode, rarity: p.rarity, rnd: o.rnd, now: o.now }); const c = FishFood.catchFish(fish, { quiet: o.quiet });
    const xp = o.noXp ? Skills.fishXp(fish.sp, fish.t) : Skills.awardFish(fish); st().last = fish.sp; const skin = c.max || fish.max ? giveSkin(fish.sp, fish) : false;
    const res = { fish, xp, record: c.record, first: c.first, max: c.max, skin, mode: fish.m, site }; fire('hd:fishcatch', res); return res; }

  // ---- rewards. MAX: a catch at the species' exact max weight gives that species' special rod skin (art to come: recorded + an event, nothing shown)
  function giveSkin(sp, fish) { const f = st(); if (f.skins[sp]) return false; f.skins[sp] = true; if (typeof save === 'function') save(); fire('hd:fishskin', { sp, w: fish && fish.w, at: Date.now() }); return true; }
  const skins = () => Object.assign({}, st().skins);
  // WORLD RECORD: the #1 record-size catch of a species across all players pays WORLD_RECORD.XP once per species. There is NO leaderboard backend: the game never grants it
  // from local data. A server hook registers a verifier (Fishing.setRecordServer(fn)); awardWorldRecord(sp, proof) pays only when that verifier confirms the proof
  // (fn(sp, proof) -> true). With no server set it refuses ('noserver'). (The Fish Book branch can call it from its JOURNAL.LEADERBOARD hook.)
  const WR = { verify: null };
  const setRecordServer = (fn) => { WR.verify = typeof fn === 'function' ? fn : null; return !!WR.verify; };
  function awardWorldRecord(sp, proof) { if (!ROW[sp]) return { ok: false, why: 'bad' }; if (!WR.verify) return { ok: false, why: 'noserver' }; const f = st(); if (f.wr[sp]) return { ok: false, why: 'done' };
    let okd = false; try { okd = WR.verify(sp, proof) === true; } catch (e) { okd = false; } if (!okd) return { ok: false, why: 'unconfirmed' };
    const xp = C.WORLD_RECORD.XP; f.wr[sp] = { at: Date.now(), xp }; Skills.awardFish({ sp, t: 0, xp }); if (typeof save === 'function') save(); fire('hd:fishrecord', { sp, xp }); return { ok: true, xp }; }

  // ---- ACTIVE: the beat clock while she stands at a site
  const A = { on: false, site: null, dock: null, t: 0, phase: null, timer: null, last: 0, casts: 0, xp: 0, landed: false, spot: true, visual: false, paused: false };
  function startActive(site, o) { o = o || {}; const w = o.anywhere ? null : where(); site = site || (w && w.site); if (!site) { say(C.TEXT.far); return { ok: false, why: 'far' }; }
    if (!o.anywhere && (!w || w.site !== site)) { say(C.TEXT.far); return { ok: false, why: 'far' }; } const c = canCast(site); if (!c.ok) { say(c.why === 'level' ? C.TEXT.lock : C.TEXT.noRod, c.need); return c; }
    if (!o.visual && typeof IdleCombat !== 'undefined' && IdleCombat.main()) IdleCombat.stop('quiet'); /* (the idle task pays up to now, then she fishes by hand: never both; an idle view (o.visual, src/idle_view.js) is the idle task's own picture: the timer pays, the view pays nothing) */
    stopActive('quiet'); Object.assign(A, { on: true, site, dock: w ? w.dock : null, t: 0, phase: null, last: Date.now(), casts: 0, xp: 0, landed: false, spot: !o.anywhere, visual: !!o.visual, paused: false }); QV.fish = null;
    haltWalk(); A.timer = setInterval(() => step(), C.ACTIVE.TICK_MS); step(0); return { ok: true, site }; }
  // the fish view pins her: drop any current path / map trip when a cast starts (Explore.goTo and ExMap.travelTo also refuse while A.on)
  function haltWalk() { try { const G = typeof CharView !== 'undefined' && CharView.st && CharView.st.gnd; if (G) { G.path = null; G.goal = null; }
      if (typeof Explore !== 'undefined' && Explore.markOff) Explore.markOff(); if (typeof ExMap !== 'undefined' && ExMap.cancel) ExMap.cancel(); } catch (e) {} }
  // always drop the fish-view lock (input layer, pointer captures, reveal card, dock vantage, a pending dock-spot start), even when already off: startIdle / a second startActive / tap-away must never leave the camera stuck
  function releaseView() {
    try { if (typeof FishingUI !== 'undefined' && FishingUI.releaseView) FishingUI.releaseView(); } catch (e) {}
    try { if (typeof FishReveal !== 'undefined' && FishReveal.open && FishReveal.open()) FishReveal.close('stop'); } catch (e) {}
    try { if (typeof Explore !== 'undefined' && Explore.vantage) Explore.vantage(null); } catch (e) {} }
  function stopActive(why) { if (A.timer) clearInterval(A.timer); A.timer = null; if (typeof FishRig !== 'undefined') FishRig.end(); const was = A.on, vis = A.visual; A.on = false; A.visual = false; A.paused = false; releaseView(); if (was) fire('hd:fishing', { phase: 'stop', site: A.site, dock: A.dock, why: why || 'stop', visual: vis });
    if (was && vis && why === 'stop') { try { if (idleMain() && IC()) IC().stop('stop'); } catch (e) {} } /* (Dominic: Stop in the idle fishing live view ends the idle task too, same as the Idle Task menu: accrual stops and the slot frees. Tap-away (why 'away') leaves the task on) */ return was; }
  function step(dtIn) { if (!A.on || A.paused) return; if (A.visual && !idleMain()) return stopActive('quiet'); /* (the idle task ended: its view ends with it) */ const now = Date.now(), dt = Math.min(C.ACTIVE.DT_MAX_S, dtIn != null ? dtIn : (now - A.last) / 1000); A.last = now;
    if (A.spot) { const w = where(); if (!w || w.site !== A.site) return stopActive('far'); }
    const c = canCast(A.site); if (!c.ok) return stopActive(c.why);
    const B = beats(c.rod.speed), T = B[B.length - 1].at + B[B.length - 1].s; A.t += Math.max(0, dt);
    while (A.on) { const reveal = B.find((b) => b.id === 'reveal').at; if (!A.landed && A.t >= reveal) { A.landed = true; if (A.visual) viewReveal(); else { const r = castOne(A.site, { mode: 'active' }); if (r) { A.casts++; A.xp += r.xp; } } }
      if (A.t < T) break; A.t -= T; A.landed = false; }
    const ph = (B.filter((b) => A.t >= b.at).pop() || B[0]).id; if (ph !== A.phase) { A.phase = ph; rig(ph, B); fire('hd:fishing', { phase: ph, site: A.site, dock: A.dock, t: A.t, cycle: T }); } }
  // the rod rig (src/fish_rig.js) follows the beat clock: a cycle's cast beat starts the one cast + retrieve (the bite lands at the end of the wait beat), the later beats snap it to the hook set, the fight and the reveal
  function rig(ph, B) { if (typeof FishRig === 'undefined') return; const g = (id) => (B.find((q) => q.id === id) || { at: 0, s: 0 }); if (ph === 'cast') FishRig.begin({ biteS: g('bite').at, hookS: g('bite').s, fightS: g('reel').s, revealS: g('reveal').s }); else if (ph === 'bite' || ph === 'reel' || ph === 'reveal') FishRig.sync(ph); }
  // ---- the idle view (src/idle_view.js): the live picture of idle fishing. Same beat clock, rig, camera and Stop as active fishing, but it pays nothing: the idle timer pays the fish (castOne mode 'idle'),
  // and the reveal beat shows the latest fish the timer landed (QV.fish) when there is one. pauseView / resumeView: no motion loop while the page is hidden; coming back restarts the cycle (time away is the timer's maths)
  const QV = { fish: null };
  if (typeof window !== 'undefined') window.addEventListener('hd:fishcatch', (e) => { const d = e.detail; if (d && d.fish && d.mode === 'idle') QV.fish = d.fish; });
  function viewReveal() { const f = QV.fish; QV.fish = null; if (f && typeof FishReveal !== 'undefined' && FishReveal.show) { try { FishReveal.show(f); } catch (e) {} } }
  function pauseView() { if (!A.on || !A.visual || A.paused) return false; if (A.timer) clearInterval(A.timer); A.timer = null; A.paused = true; if (typeof FishRig !== 'undefined') FishRig.end(); return true; }
  function resumeView() { if (!A.on || !A.visual || !A.paused) return false; A.paused = false; A.last = Date.now(); A.t = 0; A.phase = null; A.landed = false; QV.fish = null; A.timer = setInterval(() => step(), C.ACTIVE.TICK_MS); step(0); return true; }
  const viewOn = () => !!(A.on && A.visual);
  const active = () => (A.on ? { site: A.site, dock: A.dock, phase: A.phase, t: A.t, casts: A.casts, xp: A.xp } : null);

  // ---- IDLE / OFFLINE: an IdleCombat timer mode
  const IC = () => (typeof IdleCombat !== 'undefined' && IdleCombat.registerMode ? IdleCombat : null);
  const idleMain = () => { const m = IC() ? IC().main() : null; return m && m.mode === 'fishing' ? m : null; };
  function rate(m, away) { const site = typeof m === 'string' ? m : m && m.kind, L = level(), c = canCast(site, L), bad = (why) => ({ ok: false, why, castsH: 0, xpH: 0, killsH: 0, coinsH: 0 });
    if (!c.ok) return bad(c.why); const castsH = 3600 / cycle(c.rod.speed) * (away ? C.IDLE.AWAY_EFF : C.IDLE.EFF), per = expectedXp(site, L, 'idle');
    return { ok: true, castsH, xpH: castsH * per, xpCast: per, killsH: 0, coinsH: 0, fishing: L, rod: c.rod.grade }; }
  function startIdle(site) { const I = IC(); if (!I) return { ok: false, why: 'noidle' }; if (typeof TetherPorts !== 'undefined' && !TetherPorts.canRun(C.IDLE.SLOT)) return { ok: false, why: 'port' };
    const c = canCast(site); if (!c.ok) { say(c.why === 'level' ? C.TEXT.lock : C.TEXT.noRod, c.need); return c; }
    stopActive('quiet'); if (I.main()) I.stop('quiet'); const now = Date.now(), s = siteOf(site), sp = stand(site, C.STAND_K)[0] || null;
    I.st().main = { mode: 'fishing', kind: site, name: s.name, level: s.need, anchor: sp ? { x: sp.x, y: sp.y } : null, target: null, state: 'walking', since: now, at: now, frac: 0, kills: 0, casts: 0, fish: 0, ore: 0, xp: 0, coins: 0 };
    if (typeof LumenCircle !== 'undefined') { try { const sl = LumenCircle.slot(C.IDLE.SLOT); if (!(sl && sl.task && typeof LUMEN_CIRCLE_CFG !== 'undefined' && String(sl.task).indexOf(LUMEN_CIRCLE_CFG.LINK.PREFIX) === 0)) LumenCircle.setTask(C.IDLE.SLOT, C.IDLE.TASK + site); LumenCircle.setActive(C.IDLE.SLOT, true); } catch (e) {} }
    releaseView(); /* again after idle main is set, so a late HUD tick cannot leave #fishInput on */
    if (typeof save === 'function') save(); fire('hd:idle', { main: I.main() }); return { ok: true, site }; }
  const stopIdle = (why) => { const was = idleMain() ? IC().stop(why || 'stop') : false; if (A.on) stopActive(why || 'stop'); else releaseView(); return was; };
  // the timer's payout. Online: each cast is its own fish. Away: ROLL_MAX casts rolled one by one, the rest scaled, landed as grouped stacks (species + rarity + grade)
  function credit(m, ms, away, extra) { const r = rate(m, away), h = ms / 3600e3; let n = 0;
    if (r.ok) { const f = (m.frac || 0) + r.castsH * h; n = Math.floor(f + 1e-9); m.frac = Math.max(0, f - n); }
    const L = level(), now = Date.now(), byR = { common: 0, rare: 0, super: 0 }, fresh = [], spN = {}; let xp = 0; /* spN: 'species|rarity' -> fish caught (the While you were away card draws one tile each) */
    const L0 = level();
    if (n > 0 && !away) { const got = []; for (let i = 0; i < n; i++) { const c = castOne(m.kind, { mode: 'idle', level: L, now, quiet: true, noXp: true }); if (!c) break; got.push(c.fish); byR[c.fish.r]++; spN[c.fish.sp + '|' + c.fish.r] = (spN[c.fish.sp + '|' + c.fish.r] || 0) + 1; if (c.first) fresh.push(c.fish.sp); } xp = Skills.awardFish(got); }
    else if (n > 0) { const k = Math.min(n, C.IDLE.ROLL_MAX), G = new Map(), seen0 = FishFood.seenAll();
      for (let i = 0; i < k; i++) { const p = pick(m.kind, { level: L, mode: 'idle' }); if (!p) break; const q = FishFood.roll(p.sp, { level: L, mode: 'idle', rarity: p.rarity, now }), key = q.sp + '|' + q.r + '|' + q.g;
        let g = G.get(key); if (!g) G.set(key, (g = { sp: q.sp, r: q.r, g: q.g, n: 0, w: 0, t: 0, wSum: 0, xp: 0, L, m: 'idle', at: now }));
        g.n++; g.wSum += q.w; g.xp += Skills.fishXp(q.sp, q.t); if (q.w > g.w) { g.w = q.w; g.t = q.t; if (q.max) g.max = true; } }
      const S0 = [...G.values()], rolled = S0.reduce((a, g) => a + g.n, 0);
      if (rolled > 0 && n > rolled) { const sc = n / rolled; let left = n; const fr = S0.map((g) => { const x = g.n * sc, b = Math.floor(x); return { g, b, f: x - b }; }); fr.forEach((o) => { left -= o.b; }); fr.sort((a, b) => b.f - a.f); fr.forEach((o, i) => { o.b += i < left ? 1 : 0; });
        for (const o of fr) { const k2 = o.b / o.g.n; o.g.xp *= k2; o.g.wSum *= k2; o.g.n = o.b; } }
      const out = S0.filter((g) => g.n > 0); for (const g of out) { byR[g.r] += g.n; spN[g.sp + '|' + g.r] = (spN[g.sp + '|' + g.r] || 0) + g.n; if (!seen0[g.sp] && !fresh.includes(g.sp)) fresh.push(g.sp); FishFood.catchStack(Object.assign({}, g, { xp: undefined }), { quiet: true }); if (g.max) giveSkin(g.sp, g); }
      if (out.length) st().last = out[out.length - 1].sp;
      xp = Skills.awardFish(out); n = out.reduce((a, g) => a + g.n, 0); }
    m.casts = (m.casts || 0) + n; m.fish = (m.fish || 0) + n; m.xp = (m.xp || 0) + xp;
    const b = { mode: 'fishing', kind: m.kind, id: m.kind, name: m.name, level: m.level || 1, kills: 0, casts: n, fish: n, xp, coins: 0, lost: 0, ms, source: away ? 'away' : 'timer', away: !!away, rate: r, ext: { fish: byR, species: Object.keys(spN).map((k) => ({ sp: k.split('|')[0], r: k.split('|')[1], n: spN[k] })), fresh, casts: n, L0, L1: level(), site: m.kind }, at: now, reason: r.ok ? '' : r.why, stop: null };
    if (extra) Object.assign(b, extra); if (n > 0 && typeof save === 'function' && !away) save(); fire('hd:idlebatch', b); return b; }
  // each map frame while idle fishing: walk her to a standing spot at the site (the visible part only; the timer pays either way, like idle mining)
  const R = { walkT: 0 };
  const setState = (m, s) => { if (m.state === s) return; m.state = s; fire('hd:idle', { main: m }); };
  function tick(m, dt) { R.walkT -= dt; if (typeof Explore === 'undefined' || !Explore.on) return setState(m, 'paused'); const rr = rate(m); if (!rr.ok && (rr.why === 'norod' || rr.why === 'noreel')) { stopIdle(rr.why); return; } if (!rr.ok) return setState(m, 'waiting');
    if (typeof IdleView !== 'undefined' && IdleView.owns(m)) return setState(m, IdleView.walkState(m)); /* (src/idle_view.js walks her to the dock fishing spot at the edge and engages the live view) */
    const w = where(); if (w && w.site === m.kind) return setState(m, 'fishing'); const G = typeof CharView !== 'undefined' && CharView.st.gnd; if (G && G.goal) return setState(m, 'walking');
    if (R.walkT > 0) return; R.walkT = C.IDLE.REPATH_S; const h = Explore.here(), P = stand(m.kind, C.STAND_K); if (!h || !P.length) return setState(m, 'waiting');
    P.sort((a, b) => Math.hypot(a.x - h[0], a.y - h[1]) - Math.hypot(b.x - h[0], b.y - h[1])); for (const p of P) if (Explore.goTo(p.x, p.y, null, { noMark: true })) return setState(m, 'walking'); setState(m, 'waiting'); }
  function stop(m, why) { return why === 'quiet'; }
  if (IC()) IC().registerMode('fishing', { rate, credit, tick, stop });

  // if the rod or the Reel comes off mid-fish, stop the active / idle session cleanly and release the camera (same path as Stop)
  const onEquip = () => { const r = rod(); if (r.ok) return; if (A.on) stopActive(r.why); if (idleMain()) stopIdle(r.why); };
  try { window.addEventListener('hd:equip', onEquip); } catch (e) {}
  return { CFG: C, ROW, LURE, level, st, rod, cycle, beats, siteOf, siteNeed, canCast, pool, tierOdds, pick, sizeMult, expectedXp, lure, setLure, lures, where, stand, dist, castOne,
    startActive, stopActive, active, step, pauseView, resumeView, viewOn, startIdle, stopIdle, idleMain, rate, credit, tick, skins, setRecordServer, awardWorldRecord, last: () => st().last };
})();
