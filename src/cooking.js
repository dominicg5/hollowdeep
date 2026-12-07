/* ---------- COOKING: the skill's logic (numbers: COOKING_CFG in src/cooking_data.js; raw fish: FishFood stringer; food items: Craft; XP: Skills 'cooking'; spec: /workspace/mia/design/cooking/cooking_skill_v1.md; UI v2 by Art).
   Tap a dock campfire (in reach, or she walks up to it) or the Ledge fireplace while standing in reach of it (out of reach: a short toast, nothing opens) -> open(fire) -> tap SPECIES of raw fish from the Stringer to queue them (any number, cooked in the order picked; tap again to remove) -> start().
   Each cook takes COOKING_CFG.TIME seconds, then takes 1 raw fish off the Stringer and puts 1 cooked food of the same tier and rarity straight into the backpack (Craft.add 'bag'; a tethered food slot sends it to the vault),
   and pays the fish's Fishing XP. The head species cooks until its raw fish run out (its rarities lowest first), then the next one. Nothing is stored on the fire.
   It stops by itself when the queue runs out, the backpack is full, or the gate fails; it PAUSES (stops, the queue stays) when she walks off from the fire, the panel closes, or another fire is opened.
   The same food/XP step (cookN) is what Idle cooking (src/cooking_idle.js) pays in its away batches. The panel is src/cooking_ui.js (CookingPanel): this file builds a plain view model (view()) and calls CookingPanel.update(view).
   Events on window: COOKING_CFG.EVENTS.COOK ('hd:cook', one per cooked item) and .STATE ('hd:cookstate', every start / stop / queue change) - tests and the real UI wait on these, never on delays. ---------- */
const Cooking = (() => {
  const C = COOKING_CFG, T = C.TIME, EV = C.EVENTS, RARS = ['common', 'rare', 'super'];
  const has = () => typeof S !== 'undefined' && !!S;
  const fire_ = (n, d) => { try { window.dispatchEvent(new CustomEvent(n, { detail: d })); } catch (e) { /* a listener must not break cooking */ } };
  const run = { fire: null, going: false, acc: 0, last: 0, timer: 0, why: null, q: [], poseT0: 0 };

  // ---- save: S.cooking = { v, total, made: { <species>: n }, queue: [<species>], iq: [<species>] } (the XP itself is S.skills.cooking, Skills.migrate). queue = the fire panel's picks, iq = Idle cooking's picks, both in the order picked
  const cleanQ = (a) => { const o = []; if (Array.isArray(a)) for (const k of a) if (typeof k === 'string' && FishFood.SP[k] && !o.includes(k)) o.push(k); return o; };
  function migrate(s) { s = s || (has() ? S : null); if (!s) return null; let c = s[C.SAVE]; if (!c || typeof c !== 'object' || Array.isArray(c)) c = s[C.SAVE] = {};
    c.v = C.V; c.total = Math.max(0, Math.floor(+c.total || 0)); c.made = c.made && typeof c.made === 'object' && !Array.isArray(c.made) ? c.made : {};
    for (const k of Object.keys(c.made)) { if (!FishFood.SP[k] || !(c.made[k] > 0)) delete c.made[k]; else c.made[k] = Math.floor(c.made[k]); }
    c.queue = cleanQ(c.queue); c.iq = cleanQ(c.iq); delete c.last; return c; }
  const st = () => { const c = has() ? S[C.SAVE] : null; return c && c.v === C.V ? c : migrate(); };

  // ---- numbers
  const level = () => Math.max(1, Skills.level(C.SKILL));
  const secsAt = (L) => Math.max(T.FLOOR_S, T.BASE_S * (1 - T.PER_LEVEL * (Math.max(1, Math.floor(+L || 1)) - 1)));
  const secs = () => secsAt(level());
  const gate = (sp) => Skills.cookGate(sp);
  const gateOk = (sp, L) => (L == null ? level() : L) >= gate(sp);
  const xpFor = (sp, rarity) => Skills.cookXp(sp, rarity);
  const itemId = (sp, rarity) => FishFood.foodId(FishFood.tierOf(sp), rarity);
  const foodName = (tier) => FishFood.tierName(tier) || ('Lv ' + tier);

  // ---- the raw fish she carries, grouped by SPECIES (lowest Fishing level first); each lists its rarities (lowest first = the order they cook in)
  function species() { const L = level(), by = {}, f = FishFood.st(); if (!f) return [];
    for (const q of f.stringer) { const g = by[q.sp] || (by[q.sp] = { sp: q.sp, c: {} }); g.c[q.r] = (g.c[q.r] || 0) + Math.max(1, Math.floor(+q.n || 1)); }
    return Object.values(by).filter((g) => FishFood.SP[g.sp]).map((g) => { const need = gate(g.sp), tier = FishFood.tierOf(g.sp), rars = RARS.filter((r) => g.c[r] > 0).map((r) => ({ r, n: g.c[r], xp: xpFor(g.sp, r), item: itemId(g.sp, r) })), n = rars.reduce((a, q) => a + q.n, 0);
      return { sp: g.sp, name: FishFood.SP[g.sp].name, tier, need, ok: L >= need, n, rars, rarity: rars[0].r, xp: rars[0].xp, item: rars[0].item, secs: secsAt(L), food: foodName(tier) }; })
      .sort((a, b) => a.need - b.need || a.sp.localeCompare(b.sp)); }
  const speciesOf = (sp) => species().find((g) => g.sp === sp) || null;
  const rawLeft = (sp) => { const g = speciesOf(sp); return g ? g.n : 0; };

  // why a cook of this species cannot happen right now (null = it can)
  function blocked(sp) { const g = speciesOf(sp); if (!g) return 'empty'; if (!g.ok) return 'gate'; if (typeof Craft === 'undefined' || !Craft.fits('bag', g.item, 1)) return 'full'; return null; }

  // ---- the food + XP step, shared with Idle cooking: cook n of species sp at rarity r NOW (n is capped by the raw fish she has and the backpack room). Returns { n, xp, level, levelUp }. The food goes in first, so a failed take never costs her a fish.
  function cookN(sp, r, n) { n = Math.floor(+n || 0); const id = itemId(sp, r); if (n < 1 || typeof Craft === 'undefined') return { n: 0, xp: 0 };
    n = Math.min(n, FishFood.rawCount(sp, r), Craft.room('bag', id)); if (n < 1) return { n: 0, xp: 0 }; if (!Craft.add('bag', id, n)) return { n: 0, xp: 0 };
    const took = n === 1 ? (FishFood.takeRaw(sp, r) ? 1 : 0) : FishFood.takeRawN(sp, r, n); if (took < n) Craft.add('bag', id, took - n);
    if (took < 1) return { n: 0, xp: 0 };
    const xp = xpFor(sp, r) * took, before = level(); if (xp > 0) Skills.addXp(C.SKILL, xp);
    const c = st(); c.total += took; c.made[sp] = (c.made[sp] || 0) + took; return { n: took, xp, level: level(), levelUp: level() > before, item: id }; }

  // ---- the queue (the fire panel's picks, in the order picked)
  const queue = () => run.q.slice();
  const saveQ = () => { const c = st(); if (c) c.queue = run.q.slice(); if (typeof save === 'function') save(); };
  function prune() { const have = species(), keep = run.q.filter((sp) => have.some((g) => g.sp === sp)); const ch = keep.length !== run.q.length; run.q = keep; return ch; }
  function toggle(sp) { const g = speciesOf(sp); const i = run.q.indexOf(sp); if (i >= 0) run.q.splice(i, 1); else if (g && g.ok) run.q.push(sp); else return null; saveQ(); fire_(EV.STATE, { running: run.going, why: null, queue: run.q.slice(), fire: run.fire ? run.fire.id : null }); refresh(); return run.q.slice(); }
  function setQueue(list) { run.q = cleanQ(list).filter((sp) => { const g = speciesOf(sp); return g && g.ok; }); saveQ(); refresh(); return run.q.slice(); }
  function clear() { run.q = []; saveQ(); refresh(); }
  const head = () => { prune(); for (const sp of run.q) { const g = speciesOf(sp); if (g && g.ok) return g; } return null; };

  // ---- one cook, now (the timer calls this when its seconds are up; tests may too): the head species, its lowest rarity first
  function cookOnce(sp) { sp = sp || (head() || {}).sp; if (!sp) return { ok: false, why: 'empty' }; const w = blocked(sp); if (w) return { ok: false, why: w };
    const g = speciesOf(sp), r = g.rarity, res0 = cookN(sp, r, 1); if (!res0.n) return { ok: false, why: 'full' };
    if (typeof save === 'function') save();
    const left = rawLeft(sp), res = { ok: true, sp, rarity: r, tier: g.tier, item: res0.item, xp: res0.xp, level: level(), levelUp: res0.levelUp, left, queue: run.q.slice() };
    fire_(EV.COOK, res); return res; }

  // ---- the run: a small timer that only exists while cooking
  const near = () => { try { return !!(run.fire && run.fire.near()); } catch (e) { return false; } };
  const panelOpen = () => typeof CookingPanel !== 'undefined' && CookingPanel.isOpen();
  function stop(why) { const was = run.going; run.going = false; run.acc = 0; run.poseT0 = 0; if (run.timer) { clearInterval(run.timer); run.timer = 0; } why = why || 'stop';
    if (was) fire_(EV.STATE, { running: false, why, queue: run.q.slice(), fire: run.fire ? run.fire.id : null }); run.why = why; refresh(); return was; }
  const stopWhy = (w) => { if (w === 'full' && typeof toast === 'function') toast(C.TEXT.FULL); return stop(w); };
  function step(now) { if (!run.going) return; const dt = Math.min(C.MAX_STEP_S, Math.max(0, (now - run.last) / 1000)); run.last = now;
    if (!near()) { stop('away'); if (typeof CookingPanel !== 'undefined') CookingPanel.close(); return; } if (!panelOpen()) return stop('closed'); // (she walked off: it pauses and the panel steps aside; the queue stays)
    const h = head(); if (!h) return stop('empty'); const w = blocked(h.sp); if (w) return stopWhy(w);
    run.acc += dt; if (run.acc + 1e-9 < secs()) return refresh(true);
    run.acc = 0; const r = cookOnce(h.sp); if (!r.ok) return stopWhy(r.why);
    if (!r.left) { run.q = run.q.filter((x) => x !== h.sp); saveQ(); } // (a finished species leaves the queue; the others move up)
    const h2 = head(); if (!h2) return stop('empty'); const w2 = blocked(h2.sp); if (w2) return stopWhy(w2); refresh(); }
  function start() { if (!run.fire) return { ok: false, why: 'nofire' }; const h = head(); if (!h) return { ok: false, why: 'noqueue' }; if (!near()) return { ok: false, why: 'away' };
    const w = blocked(h.sp); if (w) { run.why = w; if (w === 'full' && typeof toast === 'function') toast(C.TEXT.FULL); refresh(); return { ok: false, why: w }; }
    if (run.going) return { ok: true, running: true, again: true };
    if (typeof IdleCook !== 'undefined' && IdleCook.on()) IdleCombat.stop('quiet'); // (her own cooking replaces the idle task: one cook at a time)
    run.going = true; run.acc = 0; run.last = performance.now(); run.why = null; run.poseT0 = run.last;
    run.timer = setInterval(() => step(performance.now()), C.TICK_MS); fire_(EV.STATE, { running: true, why: null, queue: run.q.slice(), fire: run.fire.id, secs: secs() }); refresh(); return { ok: true, running: true, secs: secs() }; }

  // ---- the panel: open at a fire, close; the plain view model the panel draws
  // fire = { id, type: 'camp' | 'hearth', near: () => bool }  (near() is true while she stands close enough to the fire)
  const tooFar = () => { if (typeof toast === 'function') toast(C.TEXT.FAR); return false; }; // (the game's own short toast; the same wording Fishing uses for 'Stand at a fishing spot')
  function open(f) { if (!f || typeof f.near !== 'function') return false; if (!f.near()) return tooFar(); if (run.going && (!run.fire || run.fire.id !== f.id)) stop('swap'); run.fire = f; const c = st(); run.q = cleanQ(c ? c.queue : []).filter((sp) => { const g = speciesOf(sp); return g && g.ok; }); run.why = null;
    if (typeof CookingPanel !== 'undefined') CookingPanel.open(view()); return true; }
  function close() { stop('closed'); run.fire = null; if (typeof CookingPanel !== 'undefined') CookingPanel.close(); }
  function view() { const L = level(), g = species(), sc = secsAt(L), q = run.q.filter((sp) => g.some((x) => x.sp === sp)), h = head(), qs = q.map((sp, i) => { const x = g.find((y) => y.sp === sp); return { sp, name: x.name, ord: i + 1 }; });
    const rows = g.map((x) => Object.assign({}, x, { ord: q.indexOf(x.sp) + 1 })), det = h ? Object.assign({}, h, { ord: q.indexOf(h.sp) + 1 }) : null;
    return { fire: run.fire ? { id: run.fire.id, type: run.fire.type, name: C.TEXT.FIRE[run.fire.type] || '' } : null, level: L, xp: Skills.xp(C.SKILL), secs: sc, species: rows, queue: qs, head: det,
      running: run.going, progress: run.going ? Math.min(1, run.acc / sc) : 0, remain: run.going ? Math.max(0, sc - run.acc) : sc, why: run.why, canStart: !!(h && !run.going && !blocked(h.sp) && near()), total: (st() || {}).total || 0, text: C.TEXT, ui: C.UI }; }
  function refresh(light) { if (typeof CookingPanel !== 'undefined' && CookingPanel.isOpen()) CookingPanel[light ? 'tick' : 'update'](view()); }

  // ---- world fires: a screen tap on a dock campfire walks her to a stand just outside the ring, then opens the panel. Already in reach: the panel opens at once. Returns 'cook' when the tap was on a fire, else false.
  // openAt / openWorld stay no-walk (tests and Idle cooking): out of reach they only show the short toast.
  const FS = () => (typeof FireProps !== 'undefined' && FireProps.spots ? FireProps.spots() : []);
  const wsM = () => (typeof FishDocks !== 'undefined' ? FishDocks.CFG.M : 6.35);
  const campRad = (sx, sy, pad) => { const L = FS(), WS = wsM(); let best = -1, bd = 1e9; if (typeof M3 === 'undefined' || !M3.project) return -1;
    for (let i = 0; i < L.length; i++) { const q = L[i]; if (!q.g || !q.g.visible) continue; const a = M3.project(q.x, q.z, 0), b = M3.project(q.x, q.z, C.FIRE.TAP_H_M * WS); if (a[0] < -999 || b[0] < -999) continue;
      const vx = b[0] - a[0], vy = b[1] - a[1], l2 = vx * vx + vy * vy || 1, u = Math.max(0, Math.min(1, ((sx - a[0]) * vx + (sy - a[1]) * vy) / l2)), d = Math.hypot(a[0] + vx * u - sx, a[1] + vy * u - sy), rad = Math.max(C.FIRE.TAP_PAD_PX, Math.sqrt(l2) * 0.8) + (pad || 0);
      if (d < rad && d - rad < bd) { bd = d - rad; best = i; } } return best; };
  function worldFire(i) { const q = FS()[i]; if (!q) return null; return { id: 'camp:' + i, type: 'camp', x: q.x, y: q.z, r: q.r, near: () => { if (typeof Explore === 'undefined' || !Explore.on || !Explore.here) return false; const h = Explore.here(); return !!h && Math.hypot(h[0] - q.x, h[1] - q.z) <= q.r + C.FIRE.REACH_M * wsM(); } }; }
  function hitCamp(sx, sy) { return campRad(sx, sy, 0); }
  // a stand just outside the ring, in reach, on walkable ground (prefer the side toward her). Fallback: the fire's centre, and Explore.plan stops outside the collider.
  function campStand(i) { const q = FS()[i]; if (!q || typeof Explore === 'undefined') return null; const WS = wsM(), reach = q.r + C.FIRE.REACH_M * WS, body = (Explore.BODY_R || WS * 0.3), h = Explore.here && Explore.here();
    const a0 = (h ? Math.atan2(h[1] - q.z, h[0] - q.x) : 0);
    for (const ex of [0.15, 0.45, 0.9, 1.4, 2.2]) { const d = q.r + body + ex * WS; if (d > reach - 0.05 * WS) continue;
      for (let k = 0; k < 16; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.35, x = q.x + Math.cos(a) * d, y = q.z + Math.sin(a) * d;
        if (Explore.clsAt && Explore.clsAt(x, y) !== 1) continue; if (Explore.solidAt && Explore.solidAt(x, y, body)) continue; return [x, y]; } }
    return [q.x, q.z]; }
  // a screen tap beside the fire (not on it): the world point she should walk to, so pickGround does not snap that tap onto a nearby dock plank
  function nearCamp(sx, sy) { const i = campRad(sx, sy, C.FIRE.NEAR_PAD_PX || 48); if (i < 0 || hitCamp(sx, sy) >= 0) return null; return campStand(i); }
  function walkOpen(f, i) { if (f.near()) { open(f); return 'cook'; } if (typeof Explore === 'undefined' || !Explore.goTo) { tooFar(); return 'cook'; }
    const st = campStand(i); if (!st) { tooFar(); return 'cook'; }
    const P = Explore.goTo(st[0], st[1], () => { if (f.near()) open(f); else tooFar(); }); if (!P) tooFar(); return 'cook'; }
  function tapWorld(sx, sy) { const i = hitCamp(sx, sy); if (i < 0) return false; const f = worldFire(i); if (!f) return false; return walkOpen(f, i); }
  // open the panel at a world fire, but only when she is already within reach of it (no auto-walk); out of reach: the toast and nothing else
  function openAt(f) { if (!f) return false; return f.near() ? open(f) : tooFar(); }
  // test / UI hook: open at world fire i without any walking (she must be near, else nothing opens)
  function openWorld(i) { const f = worldFire(i); return f && f.near() ? open(f) : false; }
  // the Ledge fireplace registers how to tell she is in reach of it (src/char3d.js); Idle cooking asks. setHearth(fn) returns the previous one.
  let hearthFn = null, hearthAt = null; const setHearth = (fn, at) => { const was = hearthFn; hearthFn = typeof fn === 'function' ? fn : null; if (at && isFinite(at.x) && isFinite(at.z)) hearthAt = { x: at.x, z: at.z }; else if (!fn) hearthAt = null; return was; }; const hearthNear = () => { try { return !!(hearthFn && hearthFn()); } catch (e) { return false; } };
  const info = () => ({ running: run.going, queue: run.q.slice(), fire: run.fire ? run.fire.id : null, why: run.why, secs: secs(), level: level() });


  // (6 Dec, t1192u) her cooking pose: the same furnace reach (sink at the knees, lean, put a hand in, draw it back) aimed at the fire, looping while she is actually cooking there.
  // Active cooking (the fire panel) and Idle cooking both use this, but only while she is still within reach of that fire and standing. char3d wkJob asks herJob().
  function atFire(f) { if (!f) return false; if (f.type === 'hearth' || f.id === 'hearth') return hearthNear(); const i = f.i != null ? f.i : (f.id && String(f.id).indexOf('camp:') === 0 ? +String(f.id).slice(5) : -1); const wf = i >= 0 ? worldFire(i) : null; return !!(wf && wf.near()); }
  function fireAim(f) { if (!f) return null; const toLocal = (x, z) => { if (typeof Explore !== 'undefined' && Explore.on && Explore.EX && Explore.EX.O) { const O = Explore.EX.O, WS = Explore.WS || wsM(); return { x: (x - O.x) / WS, z: (z - O.y) / WS }; } return { x, z }; };
    if (f.type === 'hearth' || f.id === 'hearth') return hearthAt; const i = f.i != null ? f.i : (f.id && String(f.id).indexOf('camp:') === 0 ? +String(f.id).slice(5) : -1); const q = i >= 0 ? FS()[i] : null;
    if (q) return toLocal(q.x, q.z); if (f.x != null && f.z != null) return toLocal(f.x, f.z); if (f.x != null && f.y != null) return toLocal(f.x, f.y); return null; }
  function herJob() { const now = typeof performance !== 'undefined' ? performance.now() : Date.now(), loop = (C.POSE && C.POSE.LOOP_MS) || 1700, batch = (typeof Craft !== 'undefined' && Craft.BATCH_MS) || 1000;
    const pack = (t0, done, fire) => { const lp = (((now - t0) % loop) + loop) % loop / loop; return { on: true, virtual: true, kind: 'cook', t0: now - lp * batch, done: done || 0, aim: fireAim(fire) }; };
    if (run.going && near() && run.fire) { if (!run.poseT0) run.poseT0 = now; return pack(run.poseT0, (st() || {}).total || 0, run.fire); }
    if (typeof IdleCook !== 'undefined' && IdleCook.on && IdleCook.on()) { const m = IdleCook.main && IdleCook.main(); if (m && atFire(m.fire)) { const t0 = m.poseT0 || (m.poseT0 = now); return pack(t0, m.cooked || 0, m.fire); } }
    return null; }

  return { CFG: C, RARS, migrate, st, level, secsAt, secs, gate, gateOk, xpFor, itemId, foodName, species, speciesOf, rawLeft, blocked, cookN, cookOnce, queue, toggle, setQueue, clear, head, open, openAt, openWorld, setHearth, hearthNear, tooFar, close, start, stop, view, refresh, tapWorld, hitCamp, nearCamp, campStand, worldFire, FS, wsM, info, herJob, atFire, fireAim };
})();
