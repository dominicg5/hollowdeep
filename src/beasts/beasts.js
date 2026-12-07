/* ---------- TETHER BEASTS (phases 1 + 2 + the Beast book): the roster, capture + pity, beast XP / level, active + idle assignment, binding spares into Beast Knots,
   the book's per-species seen / kills. Numbers: BEAST_CFG / BEAST_STATS (src/beasts/data.js); the book UI: src/beasts/book.js. Plan: hd-notes/beasts/PLAN.md.
   State: S.beasts = { v, bondAt, owned:[{uid,id,xp,at,bond,feed,nm}], active:[uid|null x3], idle:{slotId:uid}, meter:{id:units}, seen:{id:firstSeenMs}, kills:{id:n}, caught:{id:n},
   knots, nextUid, lost }. A beast's level comes from its XP on her own curve (Combat.levelFromXp), capped at her Combat level; a catch starts at Lv 1 (xp 0).
   Tether Bond (pet_bond_v3.md): src/beasts/bond_data.js + bond.js (BeastBond) own the stars; stats() applies the pack + personal bonus, release() reports the stars lost.
   Hooks: WorldGolems.die -> onKill (every map kill), IdleCombat.settle -> settle (offline), load() -> migrate, Equip.state reads activeUid.
   Events: window 'hd:beast' { why: 'caught' | 'level' | 'assign' | 'release' | 'knots' | 'seen', ... }. Public API (the only place beast state is read or changed):
     owned() get(uid) count(id) name(id) info(id) level(b) xpToNext(b) stats(b|id, L)             the roster + a beast's maths
     chance(id, source) meter(id) onKill({id, xp}) settle({id, kills, xp}) rollBulk(id, n, source) capture
     add(id, info) release(uid) spare(id) bind(id) knots() addKnots(n) spendKnots(n)             inventory + Beast Knots
     see(id) seen(id) kills(id) caught(id) status(id)                                              the Beast book (unseen / seen / killed / captured)
     equipActive(uid, i) unequipActive(i) assignIdle(uid, slotId) unassignIdle(slotId) unassign(uid) where(uid)   assignment (one at a time)
     party(mode) activeBeasts() idleBeasts() activeUid(i) openIdleSlots() mode()                     who fights now
     awake(uid) passOut(uid) wake(uid) addXp(uid, n)                                                  awake = not passed out (phase 4 sets it); XP respects the level cap ---------- */
const Beasts = (() => {
  const C = BEAST_CFG, T = BEAST_STATS, P = BEAST_PETS;
  let rng = Math.random;
  const has = () => typeof S !== 'undefined' && !!S;
  const CB = () => (typeof Combat !== 'undefined' ? Combat : null);
  const herLevel = () => { const c = CB(); return c && c.level ? c.level() : 1; };
  const lvMax = () => (CB() && CB().LV_MAX) || 300;
  const fire = (why, extra) => { try { window.dispatchEvent(new CustomEvent('hd:beast', { detail: Object.assign({ why }, extra || {}) })); } catch (e) {} };
  const save_ = () => { if (typeof save === 'function') try { save(); } catch (e) {} };
  const TOTAL = C.PITY.idle, UNIT = { active: C.PITY.idle / C.PITY.active, idle: 1 }; // the pity meter is kept in whole units of 1 / PITY.idle
  const idleIds = () => (typeof IDLE_SLOTS !== 'undefined' ? Object.keys(IDLE_SLOTS.UNLOCK_LV) : ['c', 'n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']);
  const idleOpen = (id) => (typeof IdleSlots !== 'undefined' ? IdleSlots.open(id) : id === 'c');
  const down = new Set(); // uids passed out right now (not saved: a passed-out beast stands back up on reload)

  // ---- state + migration ----
  const bondRow = (q) => (typeof BeastBond !== 'undefined' ? BeastBond.clean(q) : { bond: 0 }); // Tether Bond fields of a row (src/beasts/bond.js): bond XP, today's feed ledger, a pet's name
  const bondFlush = () => { try { if (typeof BeastBond !== 'undefined' && has()) BeastBond.accrue(Date.now()); } catch (e) {} }; // pay the idle Bond earned so far before an assignment changes
  function migrate(s) { s = s || (has() ? S : null); if (!s) return s; let b = s.beasts; if (!b || typeof b !== 'object' || Array.isArray(b)) b = s.beasts = {};
    if (typeof BeastBond !== 'undefined' && BeastBond.migrate) BeastBond.migrate(s); // scale v1 Bond XP (10x) before bondRow clamps to the new max
    const seen = new Set(); let top = 0, lost = Math.max(0, Math.floor(+b.lost || 0));
    const own = []; for (const q of Array.isArray(b.owned) ? b.owned : []) { if (!q || !T[q.id] || !(q.uid >= 1) || seen.has(q.uid)) { lost++; continue; } seen.add(q.uid); top = Math.max(top, q.uid); own.push(Object.assign({ uid: q.uid | 0, id: q.id, xp: Math.max(0, Math.floor(+q.xp || 0)), at: +q.at || 0 }, bondRow(q))); }
    b.owned = own; b.lost = lost; b.nextUid = Math.max(top + 1, Math.floor(+b.nextUid || 1));
    const m = {}; if (b.meter && typeof b.meter === 'object') for (const id of Object.keys(b.meter)) if (T[id] && !T[id].boss) m[id] = Math.max(0, Math.min(TOTAL - 1, +b.meter[id] || 0)); b.meter = m;
    const v1 = !(b.v >= 2), num = (o) => { const r = {}; if (o && typeof o === 'object' && !Array.isArray(o)) for (const id of Object.keys(o)) if (T[id] && +o[id] > 0) r[id] = Math.floor(+o[id]); return r; };
    // v1: 'seen' counted catches (it becomes 'caught'); Threads become Beast Knots (1 per KNOTS_FROM_THREADS, rounded). v2: seen = first-seen time, kills, caught
    if (v1) { b.caught = num(b.seen); b.seen = {}; if (b.knots == null) b.knots = Math.round(Math.max(0, +b.threads || 0) / C.KNOTS_FROM_THREADS); }
    b.caught = num(b.caught); b.kills = num(b.kills); b.seen = num(b.seen); delete b.threads;
    for (const q of own) { if (!b.caught[q.id]) b.caught[q.id] = 1; if (!b.seen[q.id]) b.seen[q.id] = q.at || 1; } for (const id of Object.keys(b.kills)) if (!b.seen[id]) b.seen[id] = 1;
    b.knots = Math.max(0, Math.floor(+b.knots || 0)); b.v = C.V; b.bondAt = Math.max(0, Math.floor(+b.bondAt || 0));
    b.tree = typeof BeastTree !== 'undefined' ? BeastTree.clean(b.tree) : (b.tree && typeof b.tree === 'object' && !Array.isArray(b.tree) ? b.tree : {}); // (skill branch ranks: src/beasts/branch.js)
    const used = new Set(), ok = (u) => u != null && seen.has(u) && !used.has(u) && (used.add(u), true);
    b.active = Array.from({ length: C.ACTIVE_SLOTS }, (_, i) => { const u = Array.isArray(b.active) ? b.active[i] : null; return ok(u) ? u : null; });
    const ix = {}; if (b.idle && typeof b.idle === 'object') for (const k of Object.keys(b.idle)) if (idleIds().includes(k) && ok(b.idle[k])) ix[k] = b.idle[k]; b.idle = ix;
    dropIdleHelpers(s); return s; }
  // (6 Dec: no helper beasts. A centre helper becomes the saved fighter if none is set. A side-slot helper becomes that slot's idle-combat job if the slot is free of a drill / the Mole; otherwise the assignment is dropped.)
  function dropIdleHelpers(s) { s = s || (has() ? S : null); if (!s || !s.beasts) return s; const b = s.beasts; if (b.idleDrop) return s;
    const idl = b.idle && typeof b.idle === 'object' ? b.idle : {}, idle = s.idle || (s.idle = {});
    const owned = new Set((Array.isArray(b.owned) ? b.owned : []).map((q) => q && q.uid));
    if (idle.fighter == null && idl.c != null && owned.has(idl.c)) idle.fighter = idl.c;
    if (!idle.slots || typeof idle.slots !== 'object') idle.slots = {};
    const drillOn = (k) => { try { return typeof LumenCircle !== 'undefined' && LumenCircle.linkOf && !!LumenCircle.linkOf(k); } catch (e) { return false; } };
    const moleOn = (k) => { try { return typeof MoleSmith !== 'undefined' && MoleSmith.slotOf && MoleSmith.slotOf() === k; } catch (e) { return false; } };
    const open = (k) => (typeof IdleSlots !== 'undefined' ? IdleSlots.open(k) : k === 'c');
    const src = idle.main && (idle.main.mode === 'combat' || !idle.main.mode) && idle.main.kind && idle.main.row ? idle.main : null;
    const now = Date.now();
    for (const k of Object.keys(idl)) { if (k === 'c') continue; const uid = idl[k], clean = owned.has(uid) && open(k) && !drillOn(k) && !moleOn(k) && !idle.slots[k];
      if (clean) { const q = (Array.isArray(b.owned) ? b.owned : []).find((r) => r && r.uid === uid), name = (q && (T[q.id] || P[q.id]) && (T[q.id] || P[q.id]).name) || '';
        idle.slots[k] = src ? { mode: 'combat', slot: k, fighter: uid, fighterName: name, kind: src.kind, name: src.name, level: src.level, row: src.row, walkM: src.walkM, nKind: src.nKind, state: 'working', since: now, at: now, frac: 0, kills: 0, xp: 0, coins: 0 }
          : { mode: 'combat', slot: k, fighter: uid, fighterName: name, kind: null, state: 'waiting', since: now, at: now, frac: 0, kills: 0, xp: 0, coins: 0 }; } }
    b.idle = {}; b.idleDrop = 1; return s; }
  const st = () => { if (!has()) return { v: C.V, owned: [], active: [null, null, null], idle: {}, meter: {}, seen: {}, kills: {}, caught: {}, knots: 0, nextUid: 1, lost: 0 }; if (!S.beasts || S.beasts.v !== C.V) migrate(S); else if (typeof BeastBond !== 'undefined' && BeastBond.migrate) BeastBond.migrate(S); if (has()) dropIdleHelpers(S); return S.beasts; };

  // ---- the roster ----
  const owned = () => st().owned.slice();
  const get = (uid) => st().owned.find((q) => q.uid === uid) || null;
  const count = (id) => st().owned.filter((q) => q.id === id).length;
  const info = (id) => T[id] || P[id] || null, name = (id) => (T[id] ? T[id].name : P[id] ? P[id].name : String(id));
  const B = (x) => (typeof x === 'number' ? get(x) : x);
  // stat(L) = base + growth x (L - 1), rounded; atkS is the fixed 3 s swing
  // + the Fang nodes (BeastTree.statBonus: Hearty / Claws / Hide / Aim / Pack / Alpha, +40% cap per stat), applied once to the formula stat; { raw: true } = the formula alone.
  // Pack / Alpha need the beast itself (its active slot and the awake equipped others); a species id gets the plain node bonuses. Beasts do not fight yet (phase 4), so only the book reads these.
  function stats(x, L, opt) { const b = typeof x === 'string' ? null : B(x), id = typeof x === 'string' ? x : b && b.id, d = T[id] || P[id]; if (!d) return null; if (L == null) L = b ? level(b) : 1; L = Math.max(1, Math.min(lvMax(), Math.floor(L)));
    const w = b && !(opt && opt.raw) ? where(b.uid) : null, ctx = w && w.mode === 'active' ? { slot: w.slot, others: activeBeasts().filter((q) => q.uid !== b.uid && awake(q.uid)).length } : {}, bt = typeof BeastTree !== 'undefined' && !(opt && opt.raw) ? BeastTree : null;
    // Tether Bond (pet_bond_v3.md): level stat -> Pack Start (flat) -> Pack Might (%) -> this beast's own stars (%) -> Fang. The pack reaches every owned beast and a new catch (a species id too), never her; { raw: true } = the formula alone.
    const BB = typeof BeastBond !== 'undefined' && !(opt && opt.raw) ? BeastBond : null, pk = BB ? BB.pack() : null, ps = BB && b ? BB.personal(b) : 0;
    // the same path, with the addends named for the pet view (Art's pet_view_v3). The % step's code name is might; the player-facing name is Pack Bonus. { parts: true } returns each addend before rounding.
    const part = (i, k) => { const base = d.base[i] + d.growth[i] * (L - 1); let afterPack = base; if (pk && pk.T > 0) afterPack = (base + (i === 0 ? pk.flatHp : pk.flat)) * (1 + pk.might); const afterStars = ps ? afterPack * (1 + ps) : afterPack; const fangPct = bt ? bt.statBonus(k, ctx) : 0, unrounded = afterStars * (1 + fangPct);
      return { base, pack: afterPack - base, stars: afterStars - afterPack, fang: unrounded - afterStars, total: Math.round(unrounded) }; };
    const hp = part(0, 'hp'), str = part(1, 'str'), def = part(2, 'def'), acc = part(3, 'acc'), out = { level: L, hp: hp.total, str: str.total, def: def.total, acc: acc.total, atkS: 3 };
    if (b && !(opt && opt.raw) && typeof Alchemy !== 'undefined' && Alchemy.beastBoost) Alchemy.beastBoost(b, out); // (Alchemy) a tonic on this beast, Hunt Circle
    if (opt && opt.parts) out.parts = { hp, str, def, acc }; return out; }
  // her curve (Combat.levelFromXp), capped at her Combat level
  function level(x) { const b = B(x); if (!b) return 0; const c = CB(); return Math.max(1, Math.min(c ? c.levelFromXp(b.xp) : 1 + Math.floor(b.xp / 100), herLevel())); }
  function xpToNext(x) { const b = B(x); if (!b) return 0; const L = level(b); if (L >= herLevel() || L >= lvMax()) return 0; const c = CB(); return Math.max(0, Math.ceil(c.xpTo(L + 1) - b.xp)); }
  const maxXp = () => { const c = CB(); return c ? Math.max(0, Math.ceil(c.xpTo(Math.min(lvMax(), herLevel()) + 1)) - 1) : Infinity; }; // the last XP inside her level
  function addXp(uid, n) { const b = B(uid); if (!b) return 0; n = Math.max(0, Math.floor(+n || 0)); if (!n) return 0; const before = level(b), g = Math.max(0, Math.min(n, maxXp() - b.xp)); if (g > 0) { b.xp += g; const a = level(b); if (a > before) fire('level', { uid: b.uid, id: b.id, level: a }); } return g; }

  // ---- assignment: ACTIVE (Combat.beastSlots(), Lv 1 / 100 / 220) and IDLE (open IdleSlots), one assignment per beast ----
  function where(uid) { const b = st(); const i = b.active.indexOf(uid); if (i >= 0) return { mode: 'active', slot: i }; for (const k of Object.keys(b.idle)) if (b.idle[k] === uid) return { mode: 'idle', slot: k }; return null; }
  function unassign(uid) { const b = st(), w = where(uid); if (!w) return false; if (w.mode === 'active') b.active[w.slot] = null; else delete b.idle[w.slot]; return true; }
  const activeOpen = () => Math.min(C.ACTIVE_SLOTS, CB() && CB().beastSlots ? CB().beastSlots() : 1);
  const openIdleSlots = () => idleIds().filter(idleOpen);
  function equipActive(uid, i) { const b = st(); if (!get(uid) || !(i >= 0 && i < activeOpen())) return false; bondFlush(); unassign(uid); b.active[i] = uid; save_(); fire('assign', { uid, mode: 'active', slot: i }); return true; }
  function unequipActive(i) { const b = st(), u = b.active[i]; if (u == null) return false; bondFlush(); b.active[i] = null; save_(); fire('assign', { uid: u, mode: null }); return true; }
  function assignIdle(uid, slot) { const b = st(); if (!get(uid) || !idleIds().includes(slot) || !idleOpen(slot)) return false; bondFlush(); unassign(uid); b.idle[slot] = uid; save_(); fire('assign', { uid, mode: 'idle', slot }); return true; }
  function unassignIdle(slot) { const b = st(), u = b.idle[slot]; if (u == null) return false; bondFlush(); delete b.idle[slot]; save_(); fire('assign', { uid: u, mode: null }); return true; }
  const activeUid = (i) => (i >= 0 && i < activeOpen() ? st().active[i] || null : null);
  // a pet in the open slot (the Mole, S.eq.companion) fights and earns XP like a beast: his row comes from PetView, first in the list
  const petRows = () => { const o = []; if (!has() || typeof PetView === 'undefined' || typeof S === 'undefined' || !S || !S.eq) return o; for (const id of Object.keys(P)) if (S.eq.companion === P[id].companion) { const r = PetView.petRow(id); if (r) o.push(r); } return o; };
  const activeBeasts = () => petRows().concat(st().active.slice(0, activeOpen()).map((u) => (u == null ? null : get(u))).filter(Boolean));
  const idleBeasts = () => { const b = st(); return openIdleSlots().map((k) => (b.idle[k] == null ? null : get(b.idle[k]))).filter(Boolean); };
  const mode = () => (typeof IdleCombat !== 'undefined' && IdleCombat.main && IdleCombat.main() ? 'idle' : 'active');
  const party = (m) => ((m || mode()) === 'idle' ? idleBeasts() : activeBeasts());
  const awake = (uid) => !down.has(uid), passOut = (uid) => { if (get(uid)) down.add(uid); }, wake = (uid) => { down.delete(uid); };

  // ---- capture + pity ----
  const meter = (id) => (T[id] && !T[id].boss ? (st().meter[id] || 0) / TOTAL : 0); // 0..1 (bosses have none)
  // the capture chance of one kill. Pool (spec v1.1): Beast / Boss lure (Combat) + the Hunt / Camp nodes (BeastTree) are ADDED, then capped (+50% regulars, +30% bosses), relative to the base.
  // `run` = kills in a row on this species before this kill (Stakeout); default = the live streak
  function chance(id, source, P, run) { const d = T[id]; if (!d) return 0; const base = C.CAPTURE[d.boss ? 'boss' : 'regular'][source === 'idle' ? 'idle' : 'active'], c = CB(); P = P || (c && c.playerStats ? c.playerStats() : null);
    const lure = c ? (d.boss ? c.bossBeastChance(1, P) : c.beastChance(1, P)) - 1 : 0, node = typeof BeastTree !== 'undefined' ? BeastTree.captureBonus(id, source === 'idle' ? 'idle' : 'active', run == null ? runOf(id) : run) : 0;
    return Math.min(1, base * (1 + Math.min(d.boss ? C.POOL_CAP.boss : C.POOL_CAP.regular, lure + node))); }
  let streak = { id: null, n: 0 }; // kills in a row on one species (Stakeout); not saved: a reload starts a new run
  const runOf = (id) => (streak.id === id ? streak.n : 0);
  // one kill's roll: the species' pity meter first (regular only), then the chance. { hit, pity }
  function roll(id, source, p) { const d = T[id], b = st(); let hit = rng() < p, pity = false;
    if (!d.boss) { const m = (b.meter[id] || 0) + UNIT[source === 'idle' ? 'idle' : 'active']; if (!hit && m >= TOTAL - 1e-9) { hit = true; pity = true; } b.meter[id] = hit ? 0 : m; }
    return { hit, pity }; }
  function add(id, inf) { if (!T[id] || !has()) return null; const b = st(), q = { uid: b.nextUid++, id, xp: 0, at: Date.now(), bond: 0 }; /* a catch starts at 0 Bond stars */ b.owned.push(q); b.caught[id] = (b.caught[id] || 0) + 1; if (!b.seen[id]) b.seen[id] = q.at; fire('caught', Object.assign({ uid: q.uid, id, name: T[id].name, boss: T[id].boss }, inf || {})); return q; }
  // a kill (map die(), after her XP): XP to the beasts that fight now, then the capture roll. source 'idle' when idle combat is running, else 'active'
  function onKill(k) { if (!has() || !k) return null; const src = k.source || mode(), xp = Math.floor((+k.xp || 0) * C.XP_SHARE), gave = []; const p0 = T[k.id] ? chance(k.id, src) : 0; tally(k.id, 1); // (the chance is read before this kill joins the run)
    if (xp > 0) for (const q of party(src)) if (awake(q.uid)) gave.push({ uid: q.uid, gained: addXp(q, xp) });
    let got = null; if (T[k.id]) { const r = roll(k.id, src, p0); if (r.hit) got = add(k.id, { source: src, pity: r.pity }); }
    return { source: src, xp: gave, captured: got }; }
  // n kills in bulk (offline): the same per-kill roll and meter. Returns the beasts caught.
  function rollBulk(id, n, source, run0) { const out = []; if (!T[id] || !(n > 0) || !has()) return out; source = source === 'active' ? 'active' : 'idle'; const r0 = run0 == null ? runOf(id) : run0, P = CB() && CB().playerStats ? CB().playerStats() : null, pLo = chance(id, source, P, 0), pHi = chance(id, source, P, 1e9), cut = typeof BeastTree !== 'undefined' ? BeastTree.STAKEOUT_RUN : Infinity;
    for (let i = 0; i < n; i++) { const r = roll(id, source, r0 + i >= cut ? pHi : pLo); if (r.hit) out.push(add(id, { source, pity: r.pity, offline: true })); } return out; }
  // IdleCombat.accrue (timer batches and time away): kills x xp for the settle party (equipped active beasts if she is the fighter, or the chosen beast; k.party if passed), and the captures
  function settle(k) { if (!has() || !k) return null; const n = Math.max(0, Math.floor(+k.kills || 0)), xp = n * Math.floor((+k.xp || 0) * C.XP_SHARE), gave = [], party = Array.isArray(k.party) ? k.party : idleBeasts();
    if (xp > 0) for (const q of party) if (q && (!k.timer || awake(q.uid))) gave.push({ uid: q.uid, gained: addXp(q, xp) }); // k.timer = an online timer batch (IdleCombat.accrue): only awake beasts earn, nobody wakes
    if (!k.timer) for (const q of party) if (q) wake(q.uid); // (the time away heals a passed-out beast)
    const run0 = runOf(k.id); tally(k.id, n);
    const got = rollBulk(k.id, n, 'idle', run0); return { kills: n, xp: gave, captured: got.map((q) => q.id), uids: got.map((q) => q.uid) }; }

  // ---- bind into Beast Knots (an extra copy only; never an assigned beast) ----
  const bondXp = (q) => (typeof BeastBond !== 'undefined' ? BeastBond.xpOf(q) : 0), worth = (id) => C.KNOTS[T[id] && T[id].boss ? 'boss' : 'regular'];
  function release(uid) { const b = st(), q = get(uid); if (!q) return { ok: false, why: 'none' }; if (where(uid)) return { ok: false, why: 'assigned' }; if (C.KEEP_LAST_COPY && count(q.id) < 2) return { ok: false, why: 'last' };
    const lv = level(q), sr = bondXp(q) ? BeastBond.starsOf(q) : 0; b.owned.splice(b.owned.indexOf(q), 1); down.delete(uid); const n = worth(q.id); b.knots += n; save_(); fire('release', { uid, id: q.id, name: T[q.id].name, knots: n, level: lv, stars: sr, total: b.knots }); return { ok: true, knots: n, id: q.id, level: lv, stars: sr }; }
  // the copy a Bind takes (Art's rule, an assumption in her notes): the lowest-Bond, then lowest-level copy that is not out in a slot (a raised copy is kept); none when it is the last copy or every spare is out
  function spare(id) { const L = st().owned.filter((q) => q.id === id); if (C.KEEP_LAST_COPY && L.length < 2) return null; const free = L.filter((q) => !where(q.uid)).sort((a, b) => bondXp(a) - bondXp(b) || a.xp - b.xp || b.uid - a.uid); return free[0] || null; }
  function bind(id) { const q = spare(id); return q ? release(q.uid) : { ok: false, why: count(id) < 2 ? 'last' : 'assigned' }; }
  const knots = () => st().knots;
  function addKnots(n) { n = Math.floor(+n || 0); if (n <= 0 || !has()) return 0; st().knots += n; fire('knots', { n }); return n; }
  function spendKnots(n) { n = Math.ceil(+n || 0); const b = st(); if (!(n >= 0) || b.knots < n) return false; b.knots -= n; if (n) { save_(); fire('knots', { n: -n }); } return true; }

  // ---- the Beast book: seen (first sighting: within the map's name-plate range, or a kill), kills (every real kill: map, idle, offline), captured ----
  function see(id) { if (!T[id] || !has()) return false; const b = st(); if (b.seen[id]) return false; b.seen[id] = Date.now(); fire('seen', { id, name: T[id].name }); return true; }
  function tally(id, n) { if (!T[id] || !has() || !(n > 0)) return; const b = st(); if (streak.id !== id) streak = { id, n: 0 }; streak.n += n; b.kills[id] = (b.kills[id] || 0) + n; see(id); }
  const seenAt = (id) => st().seen[id] || 0, kills = (id) => st().kills[id] || 0, caught = (id) => st().caught[id] || 0;
  const status = (id) => (count(id) > 0 || caught(id) > 0 ? 'captured' : kills(id) > 0 ? 'killed' : seenAt(id) ? 'seen' : 'unseen');
  const seeR = () => C.SEEN_M || (typeof HEALTH_BARS !== 'undefined' && HEALTH_BARS.NAME_R_M) || 30;

  // ---- dev: a text list of the roster, a grant, a seeded RNG (the dev flag: Beasts.text() in the console; there is no UI yet) ----
  function text() { const b = st(), L = [`Tether Beasts: ${b.owned.length} owned, ${b.knots} Beast Knots, active slots ${activeOpen()}/${C.ACTIVE_SLOTS}, idle slots open ${openIdleSlots().length}/${idleIds().length}`];
    for (const q of b.owned) { const w = where(q.uid), s = stats(q); L.push(`#${q.uid} ${name(q.id)} Lv ${s.level} (${q.xp} xp) ${s.hp}/${s.str}/${s.def}/${s.acc}${w ? ' [' + w.mode + ' ' + w.slot + ']' : ''}${down.has(q.uid) ? ' (passed out)' : ''}`); }
    L.push('pity: ' + (Object.keys(b.meter).filter((k) => b.meter[k] > 0).map((k) => `${k} ${Math.round(100 * b.meter[k] / TOTAL)}%`).join(', ') || 'none')); return L.join('\n'); }
  const setRng = (f) => { rng = typeof f === 'function' ? f : Math.random; };
  return { CFG: C, STATS: T, PETS: P, ids: Object.keys(T), migrate, st, owned, get, count, name, info, stats, level, xpToNext, addXp, where, unassign, equipActive, unequipActive, assignIdle, unassignIdle, activeUid, activeBeasts, idleBeasts, openIdleSlots,
    mode, party, awake, passOut, wake, meter, chance, run: runOf, onKill, rollBulk, settle, add, release, spare, bind, knots, addKnots, spendKnots, see, seen: seenAt, kills, caught, status, seeR, text, setRng, dev: { grant: (id) => add(id, { source: 'dev' }) } };
})();
