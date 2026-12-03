/* ---------- TETHER BEASTS (phases 1 + 2, no UI): the roster, capture + pity, beast XP / level, active + idle assignment, release for Threads. Numbers: BEAST_CFG / BEAST_STATS
   (src/beasts/data.js). Plan: hd-notes/beasts/PLAN.md. State: S.beasts = { v, owned:[{uid,id,xp,at}], active:[uid|null x3], idle:{slotId:uid}, meter:{id:units}, seen:{id:n},
   threads, nextUid, lost }. A beast's level comes from its XP on her own curve (Combat.levelFromXp), capped at her Combat level; a catch starts at Lv 1 (xp 0).
   Hooks: WorldGolems.die -> onKill (every map kill), IdleCombat.settle -> settle (offline), load() -> migrate, Equip.state reads activeUid.
   Events: window 'hd:beast' { why: 'caught' | 'level' | 'assign' | 'release' | 'threads', ... }. Public API (the only place beast state is read or changed):
     owned() get(uid) count(id) name(id) info(id) level(b) xpToNext(b) stats(b|id, L)             the roster + a beast's maths
     chance(id, source) meter(id) onKill({id, xp}) settle({id, kills, xp}) rollBulk(id, n, source) capture
     add(id, info) release(uid) threads() addThreads(n) spendThreads(n)                          inventory + the Threads counter
     equipActive(uid, i) unequipActive(i) assignIdle(uid, slotId) unassignIdle(slotId) unassign(uid) where(uid)   assignment (one at a time)
     party(mode) activeBeasts() idleBeasts() activeUid(i) openIdleSlots() mode()                     who fights now
     awake(uid) passOut(uid) wake(uid) addXp(uid, n)                                                  awake = not passed out (phase 4 sets it); XP respects the level cap ---------- */
const Beasts = (() => {
  const C = BEAST_CFG, T = BEAST_STATS;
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
  function migrate(s) { s = s || (has() ? S : null); if (!s) return s; let b = s.beasts; if (!b || typeof b !== 'object' || Array.isArray(b)) b = s.beasts = {};
    b.v = C.V; const seen = new Set(); let top = 0, lost = Math.max(0, Math.floor(+b.lost || 0));
    const own = []; for (const q of Array.isArray(b.owned) ? b.owned : []) { if (!q || !T[q.id] || !(q.uid >= 1) || seen.has(q.uid)) { lost++; continue; } seen.add(q.uid); top = Math.max(top, q.uid); own.push({ uid: q.uid | 0, id: q.id, xp: Math.max(0, Math.floor(+q.xp || 0)), at: +q.at || 0 }); }
    b.owned = own; b.lost = lost; b.nextUid = Math.max(top + 1, Math.floor(+b.nextUid || 1));
    const m = {}; if (b.meter && typeof b.meter === 'object') for (const id of Object.keys(b.meter)) if (T[id] && !T[id].boss) m[id] = Math.max(0, Math.min(TOTAL - 1, +b.meter[id] || 0)); b.meter = m;
    const sn = {}; if (b.seen && typeof b.seen === 'object') for (const id of Object.keys(b.seen)) if (T[id]) sn[id] = Math.max(0, Math.floor(+b.seen[id] || 0)); b.seen = sn;
    b.threads = Math.max(0, Math.floor(+b.threads || 0));
    const used = new Set(), ok = (u) => u != null && seen.has(u) && !used.has(u) && (used.add(u), true);
    b.active = Array.from({ length: C.ACTIVE_SLOTS }, (_, i) => { const u = Array.isArray(b.active) ? b.active[i] : null; return ok(u) ? u : null; });
    const ix = {}; if (b.idle && typeof b.idle === 'object') for (const k of Object.keys(b.idle)) if (idleIds().includes(k) && ok(b.idle[k])) ix[k] = b.idle[k]; b.idle = ix;
    return s; }
  const st = () => { if (!has()) return { v: C.V, owned: [], active: [null, null, null], idle: {}, meter: {}, seen: {}, threads: 0, nextUid: 1, lost: 0 }; if (!S.beasts || S.beasts.v !== C.V) migrate(S); return S.beasts; };

  // ---- the roster ----
  const owned = () => st().owned.slice();
  const get = (uid) => st().owned.find((q) => q.uid === uid) || null;
  const count = (id) => st().owned.filter((q) => q.id === id).length;
  const info = (id) => T[id] || null, name = (id) => (T[id] ? T[id].name : String(id));
  const B = (x) => (typeof x === 'number' ? get(x) : x);
  // stat(L) = base + growth x (L - 1), rounded; atkS is the fixed 3 s swing
  function stats(x, L) { const b = typeof x === 'string' ? null : B(x), id = typeof x === 'string' ? x : b && b.id, d = T[id]; if (!d) return null; if (L == null) L = b ? level(b) : 1; L = Math.max(1, Math.min(lvMax(), Math.floor(L)));
    const f = (i) => Math.round(d.base[i] + d.growth[i] * (L - 1)); return { level: L, hp: f(0), str: f(1), def: f(2), acc: f(3), atkS: 3 }; }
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
  function equipActive(uid, i) { const b = st(); if (!get(uid) || !(i >= 0 && i < activeOpen())) return false; unassign(uid); b.active[i] = uid; save_(); fire('assign', { uid, mode: 'active', slot: i }); return true; }
  function unequipActive(i) { const b = st(), u = b.active[i]; if (u == null) return false; b.active[i] = null; save_(); fire('assign', { uid: u, mode: null }); return true; }
  function assignIdle(uid, slot) { const b = st(); if (!get(uid) || !idleIds().includes(slot) || !idleOpen(slot)) return false; unassign(uid); b.idle[slot] = uid; save_(); fire('assign', { uid, mode: 'idle', slot }); return true; }
  function unassignIdle(slot) { const b = st(), u = b.idle[slot]; if (u == null) return false; delete b.idle[slot]; save_(); fire('assign', { uid: u, mode: null }); return true; }
  const activeUid = (i) => (i >= 0 && i < activeOpen() ? st().active[i] || null : null);
  const activeBeasts = () => st().active.slice(0, activeOpen()).map((u) => (u == null ? null : get(u))).filter(Boolean);
  const idleBeasts = () => { const b = st(); return openIdleSlots().map((k) => (b.idle[k] == null ? null : get(b.idle[k]))).filter(Boolean); };
  const mode = () => (typeof IdleCombat !== 'undefined' && IdleCombat.main && IdleCombat.main() ? 'idle' : 'active');
  const party = (m) => ((m || mode()) === 'idle' ? idleBeasts() : activeBeasts());
  const awake = (uid) => !down.has(uid), passOut = (uid) => { if (get(uid)) down.add(uid); }, wake = (uid) => { down.delete(uid); };

  // ---- capture + pity ----
  const meter = (id) => (T[id] && !T[id].boss ? (st().meter[id] || 0) / TOTAL : 0); // 0..1 (bosses have none)
  function chance(id, source, P) { const d = T[id]; if (!d) return 0; const base = C.CAPTURE[d.boss ? 'boss' : 'regular'][source === 'idle' ? 'idle' : 'active'], c = CB(); P = P || (c && c.playerStats ? c.playerStats() : null);
    return Math.min(1, c ? (d.boss ? c.bossBeastChance(base, P) : c.beastChance(base, P)) : base); }
  // one kill's roll: the species' pity meter first (regular only), then the chance. { hit, pity }
  function roll(id, source, p) { const d = T[id], b = st(); let hit = rng() < p, pity = false;
    if (!d.boss) { const m = (b.meter[id] || 0) + UNIT[source === 'idle' ? 'idle' : 'active']; if (!hit && m >= TOTAL - 1e-9) { hit = true; pity = true; } b.meter[id] = hit ? 0 : m; }
    return { hit, pity }; }
  function add(id, inf) { if (!T[id] || !has()) return null; const b = st(), q = { uid: b.nextUid++, id, xp: 0, at: Date.now() }; b.owned.push(q); b.seen[id] = (b.seen[id] || 0) + 1; fire('caught', Object.assign({ uid: q.uid, id, name: T[id].name, boss: T[id].boss }, inf || {})); return q; }
  // a kill (map die(), after her XP): XP to the beasts that fight now, then the capture roll. source 'idle' when idle combat is running, else 'active'
  function onKill(k) { if (!has() || !k) return null; const src = k.source || mode(), xp = Math.floor((+k.xp || 0) * C.XP_SHARE), gave = [];
    if (xp > 0) for (const q of party(src)) if (awake(q.uid)) gave.push({ uid: q.uid, gained: addXp(q, xp) });
    let got = null; if (T[k.id]) { const r = roll(k.id, src, chance(k.id, src)); if (r.hit) got = add(k.id, { source: src, pity: r.pity }); }
    return { source: src, xp: gave, captured: got }; }
  // n kills in bulk (offline): the same per-kill roll and meter. Returns the beasts caught.
  function rollBulk(id, n, source) { const out = []; if (!T[id] || !(n > 0) || !has()) return out; source = source === 'active' ? 'active' : 'idle'; const p = chance(id, source);
    for (let i = 0; i < n; i++) { const r = roll(id, source, p); if (r.hit) out.push(add(id, { source, pity: r.pity, offline: true })); } return out; }
  // IdleCombat.settle: kills x xp for each idle beast (awake: none is passed out while away), and the captures
  function settle(k) { if (!has() || !k) return null; const n = Math.max(0, Math.floor(+k.kills || 0)), xp = n * Math.floor((+k.xp || 0) * C.XP_SHARE), gave = [];
    if (xp > 0) for (const q of idleBeasts()) gave.push({ uid: q.uid, gained: addXp(q, xp) });
    for (const q of idleBeasts()) wake(q.uid); // (the time away heals a passed-out beast)
    const got = rollBulk(k.id, n, 'idle'); return { kills: n, xp: gave, captured: got.map((q) => q.id), uids: got.map((q) => q.uid) }; }

  // ---- release for Threads (an extra copy only; never an assigned beast) ----
  const worth = (id) => C.THREADS[T[id] && T[id].boss ? 'boss' : 'regular'];
  function release(uid) { const b = st(), q = get(uid); if (!q) return { ok: false, why: 'none' }; if (where(uid)) return { ok: false, why: 'assigned' }; if (C.KEEP_LAST_COPY && count(q.id) < 2) return { ok: false, why: 'last' };
    b.owned.splice(b.owned.indexOf(q), 1); down.delete(uid); const n = worth(q.id); b.threads += n; save_(); fire('release', { uid, id: q.id, name: T[q.id].name, threads: n, level: level(q) }); return { ok: true, threads: n, id: q.id }; }
  const threads = () => st().threads;
  function addThreads(n) { n = Math.floor(+n || 0); if (n <= 0 || !has()) return 0; st().threads += n; fire('threads', { n }); return n; }
  function spendThreads(n) { n = Math.ceil(+n || 0); const b = st(); if (!(n >= 0) || b.threads < n) return false; b.threads -= n; if (n) { save_(); fire('threads', { n: -n }); } return true; }

  // ---- dev: a text list of the roster, a grant, a seeded RNG (the dev flag: Beasts.text() in the console; there is no UI yet) ----
  function text() { const b = st(), L = [`Tether Beasts: ${b.owned.length} owned, ${b.threads} Threads, active slots ${activeOpen()}/${C.ACTIVE_SLOTS}, idle slots open ${openIdleSlots().length}/${idleIds().length}`];
    for (const q of b.owned) { const w = where(q.uid), s = stats(q); L.push(`#${q.uid} ${name(q.id)} Lv ${s.level} (${q.xp} xp) ${s.hp}/${s.str}/${s.def}/${s.acc}${w ? ' [' + w.mode + ' ' + w.slot + ']' : ''}${down.has(q.uid) ? ' (passed out)' : ''}`); }
    L.push('pity: ' + (Object.keys(b.meter).filter((k) => b.meter[k] > 0).map((k) => `${k} ${Math.round(100 * b.meter[k] / TOTAL)}%`).join(', ') || 'none')); return L.join('\n'); }
  const setRng = (f) => { rng = typeof f === 'function' ? f : Math.random; };
  return { CFG: C, STATS: T, ids: Object.keys(T), migrate, st, owned, get, count, name, info, stats, level, xpToNext, addXp, where, unassign, equipActive, unequipActive, assignIdle, unassignIdle, activeUid, activeBeasts, idleBeasts, openIdleSlots,
    mode, party, awake, passOut, wake, meter, chance, onKill, rollBulk, settle, add, release, threads, addThreads, spendThreads, text, setRng, dev: { grant: (id) => add(id, { source: 'dev' }) } };
})();
