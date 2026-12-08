/* ---------- (Dominic t888u) IDLE COMBAT: her main idle activity, tethered through the Lumen Circle's centre slot.
   Pick a creature kind from the Idle Menu (src/idle_menu.js): she walks to the nearest one, fights it with the map's own combat (WorldGolems.engage:
   pathing, swings, rolls, coins, XP, death), then re-targets the next nearest live one of that kind in her area (SEARCH_M; she only waits at a spawn when none are live there). Offline, the same fight is worked out with maths (rate()).
   (Dominic 3 Dec: 'based on a timer ... progress while I'm away') REWARDS COME FROM ONE TIMER MODEL, NOT FROM THE FIGHT: while idle combat is on, every IDLE_CFG.TIMER.TICK_S seconds (and on return from any time away, from
   the saved S.idle.main.at timestamp) accrue() turns the elapsed real time into kills at the Idle Menu's own kills/h (IdleCombat.mainRate: Pack Hunt included) and pays them out in ONE batch: her Combat XP (when she is the fighter), coins, beast XP +
   captures (Beasts.settle: equipped active beasts if she is fighting, or the chosen beast), then the batch hook (IdleCombat.onBatch / window 'hd:idlebatch': Thread + Braid drops plug in there). The visible fight is only a visual (WorldGolems.die pays nothing while IdleCombat.visualOnly()).
   THE HOOK (lock-in halo, hd-lockin): S.idle.main is non-null while she is locked in. IdleCombat.main() -> that object; IdleCombat.lockedIn() -> 'combat' | null;
   window event 'hd:idle' { detail: { main } } on start / stop / every state change. Spec: hd-notes/idle/SPEC.md. Every number is in IDLE_CFG. ---------- */
const IDLE_CFG = {
  V: 1,
  SLOT: 'c',              // the Lumen Circle slot she tethers to for her own idling (its centre)
  TASK: 'idle:combat:',   // LumenCircle task id prefix + creature kind
  LIST_M: 300,            // the enemy list shows kinds with one alive within this many metres of her
  LIST_MAX: 10,           // at most this many kinds in the list
  CHAIN_M: 60,            // close chain and the offline walk maths (count / spacing): the nearest of the kind within this of her
  SEARCH_M: 300,          // after a kill (or if her target is dead / despawned / unreachable) she looks this far for the next live one of the kind before waiting on a respawn; same reach as LIST_M, the enemy-list area. Accrue / rate still use CHAIN_M
  ENGAGE_M: 180,          // a target closer than this is engaged at once (existing chase); farther she walks first (under WORLD_GOLEMS.DESPAWN_M 200)
  REPATH_S: 2.5,          // a long walk to a far target is re-planned at most this often
  LOW_HP: 0.35,           // fallback after a kill if IdleCombatSettings is missing (the live values are IDLE_COMBAT_SET.REST_BELOW / REST_TO)
  REST_TO: 0.9,           // fallback resume share; settings default is 80%, and 2 %/s out-of-combat regen is still Combat.REGEN
  BACK_ARRIVE_M: 10,      // after a death she runs back (on her own, idle only) to where she fell; within this of it (or within CHAIN_M of one of her kind) the normal chain takes over
  WALK_M: 20,             // offline: default metres walked between kills (replaced by the measured spawn spacing at selection)
  WALK_MIN_M: 6,          // ... measured spacing clamped to [WALK_MIN_M, CHAIN_M]
  SETTLE_S: 1,            // offline: seconds per kill spent turning / squaring up besides the walk
  // (Dominic 7 Dec 2026, t1295u) a beast on idle combat (centre or a side slot) walks to its next creature at ITS OWN species walk speed (its CREATURE_DATA row walkSpd, scaled to the
  // GD-179 8 Dec 2026: raw species move speed, SPECIES_SPEED table, no drawn-size scaling), not her run speed; its kill rate = 3600 / (fight + walk + rest) from its own stats and its own walk.
  BEAST_WALK: { ON: true, SPEED_K: 1, FALLBACK_MPS: 0.45 },
  SAFE_K: 0.8,            // offline: a fight that costs her this share of her max HP or more counts as a loss (0 / h)
  OFFLINE_EFF: 1,         // time-away kills/h multiplier (1 = the same as playing)
  DEATH_STOP: 0,          // (3 Dec: was 2) 0 = a death in the visible fight never switches idle combat off (the timer, not the animation, decides rewards)
  HEAVY_K: 1.1,           // Heavy blow node: x1.5 every 5th swing = x1.1 on average
  TIMER: { TICK_S: 5,          // online: one reward batch per this many real seconds
    POLL_MS: 1000,             // how often the page checks the clock (a frozen / throttled tab just catches up from the saved timestamp)
    AWAY_AFTER_S: 45,          // a gap this long counts as 'away': it gets the While you were away summary (same as CONFIG.awayThresholdRealSec)
    CAP_H: 72,                 // longest time away that pays (real hours); CONFIG.offlineCapHours wins when the game defines it
    COIN_LOOP_MAX: 2000 },     // coins: roll this many kills one by one, scale the rest
  TEXT: { start: '⚔️ Idle: {name}', stop: 'Stopped', strong: '☠️ Too strong', none: 'None nearby', // (Art's Idle Menu v2: short toasts)
    tapStop: 'You took over', noSword: '🗡️ Needs a sword', away: 'While you were away' },
  // (6 Dec: Idle combat is a You / Beast fighter pick, like Idle smithing. Labels live here, not as scattered strings.)
  FIGHTER: { DEFAULT: 'her', YOU: 'assets/ui/idle/you.png',
    TEXT: { you: 'You', working: 'Working', change: 'Change', stop: 'Stop', start: 'Start',
      warn: 'You won\'t receive Combat XP. The beast will.' } },
  // a ring slot holds one thing: a drill, a beast on idle combat, or the Mole on idle smithing. Labels for those rows and socket text.
  SLOT: { TEXT: { working: 'Working', combat: 'Idle combat', smithing: 'Idle smithing' } },
};
// (Dominic, 2 Dec 2026) Idle Menu tether slots unlock with COMBAT level: the centre slot from the start, then one ring slot every 10 Combat levels.
// OWNER: Dominic's own device skips the gate. There are no accounts (the save lives in the browser), so his device is marked once by opening the game with
// ?owner=<code>: the code's SHA-256 must equal OWNER_HASH (the code itself is never in the source or a chat: hd-notes/idle/OWNER_CODE.txt); the hash is then
// kept in localStorage OWNER_KEY. ?owner=off clears it. Anyone editing their own localStorage in dev tools could copy it, as they could edit their save.
const IDLE_SLOTS = {
  UNLOCK_LV: { c: 0, n: 10, ne: 20, e: 30, se: 40, s: 50, sw: 60, w: 70, nw: 80 }, // Combat level that opens each Lumen Circle slot (clockwise from the far wall)
  LABEL: 'Combat Lv {n}',  // the short label a locked slot shows (Art's menu reads IdleSlots.label(id))
  OWNER_KEY: 'hollowdeep.owner', OWNER_PARAM: 'owner',
  OWNER_HASH: '8128a02c03b72acbd31833a7358d2b370267b4e6547ad4d4edd106a48bf00155',
};
const IdleSlots = (() => {
  const T = IDLE_SLOTS;
  const owner = () => { try { return localStorage.getItem(T.OWNER_KEY) === T.OWNER_HASH; } catch (e) { return false; } };
  const lv = () => (typeof Combat !== 'undefined' && Combat.level ? Combat.level() : 1);
  const need = (id) => (T.UNLOCK_LV[id] != null ? T.UNLOCK_LV[id] : Infinity);
  const open = (id) => id === 'c' || owner() || lv() >= need(id);
  const label = (id) => (open(id) ? '' : T.LABEL.replace('{n}', need(id)));
  const next = () => { const L = Object.keys(T.UNLOCK_LV).filter((k) => !open(k)).sort((a, b) => need(a) - need(b)); return L.length ? { id: L[0], lv: need(L[0]) } : null; };
  // one lock state for the Idle Menu and the Ledge circle (idle slots, centre Thread sockets, active beast party slots)
  function parseKey(a, b, c) { if (a && typeof a === 'object') return a; if (typeof a === 'string' && a.indexOf(':') >= 0) { const p = a.split(':'); if (p[0] === 'thread') return { kind: 'thread', id: p[1], i: +p[2] }; if (p[0] === 'beast') return { kind: 'beast', i: +p[1] }; }
    if (a === 'thread') return { kind: 'thread', id: b, i: c }; if (a === 'beast') return { kind: 'beast', i: b }; if (a === 'idle') return { kind: 'idle', id: b }; if (T.UNLOCK_LV[a] != null) return { kind: 'idle', id: a }; return null; }
  function slotState(a, b, c) { const k = parseKey(a, b, c); if (!k) return null;
    if (k.kind === 'idle') { const id = k.id, nd = need(id), op = open(id), nx = next(); return { key: id, kind: 'idle', id, open: op, locked: !op, need: nd, label: op ? '' : T.LABEL.replace('{n}', nd), next: !!(nx && nx.id === id) }; }
    if (k.kind === 'thread') { const id = k.id, i = k.i | 0, needs = (id === 'c' && typeof THREADS_CFG !== 'undefined') ? THREADS_CFG.CENTRE_SOCKETS : [0], nd = needs[i] != null ? needs[i] : Infinity, slotOk = id === 'c' || open(id), op = slotOk && lv() >= nd;
      return { key: 'thread:' + id + ':' + i, kind: 'thread', id, i, open: op, locked: !op, need: nd, label: op ? '' : T.LABEL.replace('{n}', nd) }; }
    if (k.kind === 'beast') { const i = k.i | 0, needs = (typeof Combat !== 'undefined' && Combat.BEAST_SLOT_LEVELS) || [1, 100, 220], nd = needs[i] != null ? needs[i] : Infinity, op = lv() >= nd;
      return { key: 'beast:' + i, kind: 'beast', i, open: op, locked: !op, need: nd, label: op ? '' : T.LABEL.replace('{n}', nd) }; }
    return null; }
  function allStates() { const o = []; for (const id of Object.keys(T.UNLOCK_LV)) o.push(slotState(id)); const nTh = (typeof THREADS_CFG !== 'undefined' && THREADS_CFG.CENTRE_SOCKETS) ? THREADS_CFG.CENTRE_SOCKETS.length : 3; for (let i = 0; i < nTh; i++) o.push(slotState('thread', 'c', i)); const B = (typeof Combat !== 'undefined' && Combat.BEAST_SLOT_LEVELS) || [1, 100, 220]; for (let i = 0; i < B.length; i++) o.push(slotState('beast', i)); return o; }
  // the room's brass cap (se) comes off once its level gate is met; the circle's lock runes refresh from the same state
  function sync() { if (typeof LumenCircle === 'undefined') return; for (const s of LumenCircle.slots()) if (LUMEN_CIRCLE_CFG.SLOTS.find((q) => q.id === s.id && q.locked) && s.locked && open(s.id)) LumenCircle.unlock(s.id); if (typeof LumenCircle.refreshLook === 'function') LumenCircle.refreshLook(); }
  async function hex(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
  async function claim(code) { if (code === 'off') { try { localStorage.removeItem(T.OWNER_KEY); } catch (e) {} return false; } if (!code || !(typeof crypto !== 'undefined' && crypto.subtle)) return false;
    const h = await hex(String(code)); if (h !== T.OWNER_HASH) return false; try { localStorage.setItem(T.OWNER_KEY, h); } catch (e) { return false; } sync(); return true; }
  // ready settles after the URL ?owner= claim (or at once when that param is absent). Owner-only grants wait on this so
  // ?owner=<code>&grant=... on a first visit still applies after the async SHA-256 check.
  let readyOk; const ready = new Promise((r) => { readyOk = r; });
  try { const q = new URLSearchParams(location.search), c = q.get(T.OWNER_PARAM); if (c != null) { claim(c).then((ok) => { if (ok && typeof toast === 'function') setTimeout(() => toast('Owner device: every Idle slot is open'), 3000); readyOk(!!ok); }, () => readyOk(owner())); q.delete(T.OWNER_PARAM); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); } else readyOk(owner()); } catch (e) { readyOk(owner()); }
  window.addEventListener('hd:combat', sync);
  return { CFG: T, open, label, need, next, owner, claim, sync, slotState, allStates, ready };
})();
const IdleCombat = (() => {
  const C = IDLE_CFG, R = { lastKills: 0, dWas: false, deaths: 0, walkT: 0, tgt: null, credited: null, restOn: false };
  const has = () => typeof S !== 'undefined' && !!S;
  function st() { if (!has()) return { v: C.V, main: null, last: null }; if (!S.idle || typeof S.idle !== 'object') S.idle = { v: C.V, main: null, last: null }; return S.idle; } // fighter pref is set by setFighter / Beasts.dropIdleHelpers; unset means You
  const main = () => (has() && S.idle && S.idle.main) || null;
  const lockedIn = () => { const m = main(); return m ? m.mode : null; };
  function fire() { try { window.dispatchEvent(new CustomEvent('hd:idle', { detail: { main: main() } })); } catch (e) {} }
  const say = (t, m) => { if (typeof toast === 'function') toast(t.replace('{name}', (m && m.name) || 'creature')); };
  const WS = () => (typeof Explore !== 'undefined' && Explore.WS) || 6.35;
  const list = () => (typeof WorldGolems !== 'undefined' ? WorldGolems.list : []) || [];
  const W = () => WorldGolems.W;
  function here() { return typeof Explore !== 'undefined' && Explore.on ? Explore.here() : null; }
  const distM = (g, h) => Math.hypot(g.x - h[0], g.y - h[1]) / WS();
  const rowOf = (Cr) => ({ level: Cr.level || 1, hp: Cr.hp || 1, def: Cr.def || 0, str: Cr.str || 0, acc: Cr.acc || 0, atkS: Cr.atkS || 3, xp: Cr.xp || 0, respawnS: Cr.respawnS || 30, sp: typeof BossSpecials !== 'undefined' ? BossSpecials.rateRow(Cr) : null });
  const runSpeed = () => { try { return (typeof Explore !== 'undefined' && Explore.runSpeed && Explore.runSpeed()) || 4.4; } catch (e) { return 4.4; } };
  const atkInt = () => (typeof WORLD_GOLEMS !== 'undefined' && WORLD_GOLEMS.ATTACK_INTERVAL_S) || 3, strikeAt = () => (typeof WORLD_GOLEMS !== 'undefined' && WORLD_GOLEMS.STRIKE_AT_S) || 0.45;
  const hasSword = () => has() && !!(S.swordR || S.swordL);

  // ---- the maths (offline, and the XP/h shown in the menu) ----
  function rate(row, opt) { opt = opt || {}; if (!opt.stats && !opt.anySword && !hasSword()) return { ok: false, why: 'nosword', killsH: 0, xpH: 0, coinsH: 0 }; const P = opt.stats || Combat.playerStats(), str = Math.max(0, Math.round(P.str || 0));
    const p = Combat.hitChance(P.acc, row.def), E = (p * str + (1 - p) * str / 2) * (P.heavyBlow ? C.HEAVY_K : 1);
    if (!(E > 0)) return { ok: false, why: 'nodmg', killsH: 0, xpH: 0, coinsH: 0 };
    const n = Math.ceil(row.hp / E), tF = (n - 1) * atkInt() + strikeAt(), /* the first swing goes in as she arrives */ q = Combat.hitChance(row.acc, P.def || 0), Ec = (1 - Math.min(1, P.parry || 0)) * (q * row.str + (1 - q) * row.str / 2), Es = row.sp ? (1 - Math.min(1, P.parry || 0)) * (q * row.sp.str + (1 - q) * row.sp.str / 2) : 0, Ea = row.sp ? ((row.sp.every - 1) * Ec + Es) / row.sp.every : Ec, /* (boss specials: every sp.every-th attack is the special at 1.5x Str - counted as extra incoming damage on its cooldown, no dodges modelled) */ Dk = Ea * tF / (row.atkS || 3);
    const maxHP = P.hp || 10, regen = (P.regen || Combat.REGEN) * maxHP;
    if (Dk >= C.SAFE_K * maxHP) return { ok: false, why: 'strong', swings: n, tF, Dk, killsH: 0, xpH: 0, coinsH: 0 };
    const walkM = Math.max(C.WALK_MIN_M, Math.min(C.CHAIN_M, opt.walkM || C.WALK_M)), tW = walkM / (opt.run || runSpeed()) + C.SETTLE_S, tR0 = Math.max(0, Dk - regen * tW) / regen, tR = (typeof IdleCombatSettings !== 'undefined' && IdleCombatSettings.restSec) ? IdleCombatSettings.restSec(Dk, regen, tW, maxHP) : tR0, t = tF + tW + tR;
    let K = 3600 / t; const cap = opt.nKind ? opt.nKind * 3600 / (row.respawnS || 30) : Infinity; K = Math.min(K, cap) * (opt.eff != null ? opt.eff : 1);
    const pk = !opt.noPack && typeof BeastTree !== 'undefined' && typeof Beasts !== 'undefined' ? BeastTree.packHunt(!!opt.offline) : 0; K *= 1 + pk; // (Tether Beasts, Camp > Pack Hunt: +1% idle kills per hour per rank, +5% cap, while a beast is awake)
    const coinAvg = typeof COIN_DROPS !== 'undefined' ? (COIN_DROPS.MIN_K + COIN_DROPS.MAX_K) / 2 * row.level : 2 * row.level;
    return { ok: true, p, E, swings: n, tF, q, Ec, Ea, Dk, walkM, tW, tR, cycleS: t, respawnCap: cap, packHunt: pk, killsH: K, xpH: K * row.xp, coinsH: K * coinAvg }; }

  // ---- the enemy list: kinds near her, nearest first ----
  function nearby(who) { const h = here(); if (!h) return []; const by = {}; for (const g of list()) { if (!g.C || !g.kind) continue; const d = distM(g, h); if (d > C.LIST_M) continue;
      const b = by[g.kind] || (by[g.kind] = { kind: g.kind, name: g.C.name || g.kind, level: g.C.level || 1, near: Infinity, alive: 0, n: 0, g: null, row: rowOf(g.C) }); b.n++; if (g.dead > 0) continue; b.alive++; if (d < b.near) { b.near = d; b.g = g; } }
    return Object.values(by).filter((b) => b.alive > 0).sort((a, b) => a.near - b.near).slice(0, C.LIST_MAX).map((b) => Object.assign(b, { nearM: Math.round(b.near), est: rate(b.row, rateOpt({ walkM: spacing(b.kind, b.g), nKind: count(b.kind, b.g) }, who)) })); }
  function kin(kind, at, r) { return list().filter((g) => g.kind === kind && Math.hypot(g.x - at.x, g.y - at.y) / WS() <= r); }
  function count(kind, g) { return g ? kin(kind, g, C.CHAIN_M).length : 0; }
  function spacing(kind, g) { if (!g) return C.WALK_M; const L = kin(kind, { x: g.sx != null ? g.sx : g.x, y: g.sy != null ? g.sy : g.y }, C.CHAIN_M); if (L.length < 2) return C.CHAIN_M;
    const d = L.map((a) => Math.min(...L.filter((b) => b !== a).map((b) => Math.hypot((a.sx ?? a.x) - (b.sx ?? b.x), (a.sy ?? a.y) - (b.sy ?? b.y)) / WS()))).sort((a, b) => a - b); return d[d.length >> 1]; }

  // ---- start / stop ----
  // ---- the fighter: 'her' (default) or an owned beast uid. Saved on S.idle.fighter; a running main carries it too.
  const beastOf = (uid) => (typeof Beasts !== 'undefined' && Beasts.get ? Beasts.get(+uid) : null);
  function validFighter(w) { if (w === 'her' || w == null) return 'her'; const q = beastOf(w); return q ? q.uid : 'her'; }
  function fighter() { const m = main(); if (m && (m.mode === 'combat' || !m.mode) && m.fighter != null) return validFighter(m.fighter); return validFighter(st().fighter); }
  const fighterIsHer = (w) => validFighter(w == null ? fighter() : w) === 'her';
  function fighterName(w) { w = validFighter(w == null ? fighter() : w); if (w === 'her') return C.FIGHTER.TEXT.you; const q = beastOf(w); return (q && typeof Beasts !== 'undefined' && Beasts.name) ? Beasts.name(q.id) : C.FIGHTER.TEXT.you; }
  function statsOf(w) { w = validFighter(w); if (w === 'her') return null; const s = typeof Beasts !== 'undefined' && Beasts.stats ? Beasts.stats(w) : null; if (!s) return null;
    return { hp: s.hp, str: s.str, def: s.def, acc: s.acc, regen: (typeof Combat !== 'undefined' && Combat.REGEN) || 0, parry: 0, heavyBlow: 0 }; }
  function fighterStats() { return statsOf(fighter()); }
  function rateOpt(base, w) { const opt = Object.assign({}, base || {}), who = w === undefined ? fighter() : w, P = statsOf(who); if (P) { opt.stats = P; const bw = beastWalkSpeed(who); if (bw) opt.run = bw; } return opt; }
  // (t1295u) the beast fighter's own walk speed in m/s (null for her)
  function beastWalkSpeed(w) { const BW = C.BEAST_WALK || {}; if (BW.ON === false || fighterIsHer(w)) return null; const q = beastOf(w); if (!q) return null; const row = typeof Creatures !== 'undefined' && Creatures.get ? Creatures.get(q.id) : null;
    return Math.max(0.05, speciesMoveSpeed(q.id, (row && row.walkSpd) || BW.FALLBACK_MPS || 0.45) * (BW.SPEED_K || 1)); } // (GD-179) the raw species speed, no drawn-size scaling
  function setFighter(w) { w = validFighter(w); st().fighter = w; const m = main(); if (m && (m.mode === 'combat' || !m.mode)) { m.fighter = w; m.fighterName = fighterName(w); } if (typeof save === 'function') save(); fire(); return { ok: true, fighter: w }; }
  function packBeasts(m) { const w = m && m.fighter != null ? validFighter(m.fighter) : fighter(); if (w === 'her') return (typeof Beasts !== 'undefined' && Beasts.activeBeasts) ? Beasts.activeBeasts() : []; const q = beastOf(w); return q ? [q] : []; }
  function settleParty(m) { return packBeasts(m); }
  // ---- side-slot (and pending) beast idle combat: S.idle.slots[id] = a combat job whose fighter is a beast. She never occupies a ring slot.
  const slotMap = () => { const T = st(); if (!T.slots || typeof T.slots !== 'object') T.slots = {}; return T.slots; };
  const slotJob = (id) => { const j = slotMap()[id]; return j && j.mode === 'combat' ? j : null; };
  const slotJobs = () => Object.keys(slotMap()).map((id) => slotJob(id)).filter(Boolean);
  function slotFighter(id) { const j = slotJob(id); if (j && j.fighter != null) return validFighter(j.fighter); const p = st().slotWho && st().slotWho[id]; return p != null ? validFighter(p) : null; }
  function setSlotFighter(id, w) { w = validFighter(w); if (w === 'her') return { ok: false, why: 'slot' }; const T = st(); if (!T.slotWho || typeof T.slotWho !== 'object') T.slotWho = {}; T.slotWho[id] = w;
    const j = slotJob(id); if (j) { j.fighter = w; j.fighterName = fighterName(w); } if (typeof save === 'function') save(); fire(); return { ok: true, fighter: w }; }
  function findBeastSlot(uid) { uid = +uid; if (!(uid > 0)) return null; if (main() && (main().mode === 'combat' || !main().mode) && +main().fighter === uid) return 'c';
    for (const j of slotJobs()) if (+j.fighter === uid) return j.slot || null; return null; }
  function vacate(id, keep) { if (!id) return;
    if (keep !== 'drill' && typeof LumenCircle !== 'undefined' && LumenCircle.linkOf && LumenCircle.linkOf(id) && LumenCircle.unlink) LumenCircle.unlink(id);
    if (keep !== 'mole' && typeof MoleSmith !== 'undefined' && MoleSmith.slotOf && MoleSmith.slotOf() === id && MoleSmith.stop) MoleSmith.stop('swap');
    if (keep !== 'combat' && slotJob(id)) stopSlot(id, 'quiet');
    if (id === 'c' && keep !== 'her' && keep !== 'combat') { const m = main(); if (m) stop('quiet'); }
  }
  function moveBeast(uid, dest) { const from = findBeastSlot(uid); if (from && from !== dest) { if (from === 'c') stop('quiet'); else stopSlot(from, 'quiet'); } }
  function dropEquip(uid) { uid = +uid; if (!(uid > 0) || typeof Beasts === 'undefined' || !Beasts.where || !Beasts.unassign) return; try { const w = Beasts.where(uid); if (w && w.mode === 'active') Beasts.unassign(uid); } catch (e) {} }
  function startSlot(id, kind, uid) { if (id === 'c') { setFighter(uid); return start(kind); } if (typeof IdleSlots !== 'undefined' && !IdleSlots.open(id)) return false;
    const who = validFighter(uid == null ? slotFighter(id) : uid); if (who === 'her' || !beastOf(who)) return false;
    const L = nearby(who), b = L.find((q) => q.kind === kind); if (!b) return false; moveBeast(who, id); vacate(id, 'combat'); dropEquip(who); const g = b.g, now = Date.now();
    slotMap()[id] = { mode: 'combat', slot: id, kind, name: b.name, level: b.level, row: b.row, anchor: g ? { x: g.x, y: g.y } : null, walkM: +spacing(kind, g).toFixed(1), nKind: count(kind, g), state: 'working', since: now, at: now, frac: 0, kills: 0, xp: 0, coins: 0, fighter: who, fighterName: fighterName(who) };
    setSlotFighter(id, who);
    if (typeof LumenCircle !== 'undefined') { LumenCircle.setTask(id, C.TASK + kind); LumenCircle.setActive(id, true); }
    if (typeof save === 'function') save(); fire(); return true; }
  function stopSlot(id, why) { const j = slotJob(id); if (!j) return false; try { if (j.kind && j.row) { const now = Date.now(), d = jobDue(j, now, 'force'); if (d) { j.at = now; credit(j, d.ms, d.away, d.away ? { cappedFrom: d.el } : null); } } } catch (e) { console.error(e); }
    delete slotMap()[id]; if (typeof LumenCircle !== 'undefined') { const s = LumenCircle.slot && LumenCircle.slot(id); if (s && s.task && String(s.task).indexOf('idle:') === 0) { LumenCircle.setActive(id, false); LumenCircle.setTask(id, null); } }
    if (typeof save === 'function') save(); fire(); return true; }

  function start(kind) { if (typeof TetherPorts !== 'undefined' && !TetherPorts.canRun(C.SLOT)) return false; /* (Dominic 4 Dec) no idle task on a locked port */ const who = fighter(); if (fighterIsHer(who) && !hasSword()) { say(C.TEXT.noSword); return false; } const L = nearby(who), b = L.find((q) => q.kind === kind); if (!b) return false; moveBeast(who, 'c'); vacate('c', 'combat'); if (!fighterIsHer(who)) dropEquip(who); if (main() && main().mode !== 'combat') stop('quiet'); /* (another idle activity pays up to now, then she switches) */ const T = st(), g = b.g;
    T.main = { mode: 'combat', kind, name: b.name, level: b.level, row: b.row, anchor: { x: g.x, y: g.y }, walkM: +spacing(kind, g).toFixed(1), nKind: count(kind, g), target: null, state: 'walking', since: Date.now(), at: Date.now(), frac: 0, kills: 0, xp: 0, coins: 0, fighter: who, fighterName: fighterName(who) }; // at = the last moment the timer paid out (saved), frac = the fraction of a kill carried over
    R.lastKills = W().kills; R.deaths = 0; R.dWas = false; R.tgt = null; R.walkT = 0; R.restOn = false; R.skip = new Set();
    if (typeof LumenCircle !== 'undefined') { const sl = LumenCircle.slot(C.SLOT); if (!(sl && sl.task && String(sl.task).indexOf(LUMEN_CIRCLE_CFG.LINK.PREFIX) === 0)) LumenCircle.setTask(C.SLOT, C.TASK + kind); /* (Dominic 4 Dec) a drill linked to the main port keeps its link */ LumenCircle.setActive(C.SLOT, true); }
    if (fighterIsHer(who)) { if (W().eng) WorldGolems.disengage(); go(g); } /* (a beast fighter goes to the spawn itself: she is not walked there) */ say(C.TEXT.start, T.main); if (typeof save === 'function') save(); fire(); return true; }
  function stop(why) { const m = main(); if (!m) return false; try { accrue(Date.now(), 'force'); } catch (e) { console.error(e); } /* the time up to now still pays; nothing after */ st().main = null; R.tgt = null; R.restOn = false;
    if (typeof LumenCircle !== 'undefined') { const s = LumenCircle.slot(C.SLOT); if (s && s.task && String(s.task).indexOf('idle:') === 0) { LumenCircle.setActive(C.SLOT, false); LumenCircle.setTask(C.SLOT, null); } }
    if (typeof WorldGolems !== 'undefined' && W().eng) WorldGolems.disengage(); const G = typeof CharView !== 'undefined' && CharView.st && CharView.st.gnd; if (G && why !== 'tap') { G.path = null; G.goal = null; }
    const own = MODES[m.mode] && MODES[m.mode].stop ? MODES[m.mode].stop(m, why) : false; if (own) {} else if (why === 'strong') say(C.TEXT.strong, m); else if (why === 'none') say(C.TEXT.none, m); else if (why === 'tap') say(C.TEXT.tapStop, m); else if (why !== 'quiet') say(C.TEXT.stop, m);
    if (typeof save === 'function') save(); fire(); return true; }
  function setState(m, s, tgt) { const t = tgt === undefined ? m.target : tgt; if (m.state === s && m.target === t) return; m.state = s; m.target = t; fire(); }

  // send her at g: engage (existing chase) when close enough, otherwise walk toward it first
  function okTgt(m, g) { if (!g || g.dead > 0 || g.kind !== m.kind) return false; if (g.beast || g.ally || g.friendly) return false; return list().indexOf(g) >= 0; } // live, of her kind, not a beast / ally, still on the map
  function pick(m, h, r, skip) { let best = null, bd = Infinity; for (const g of list()) { if (!okTgt(m, g) || (skip && skip.has(g))) continue; const d = distM(g, h); if (d <= r && d < bd) { bd = d; best = g; } } return best; }
  // the next live one of the kind: nearest to her in the area, then nearest to her anchor if she is still in that area (the LIST_M / SEARCH_M leash)
  function nextLive(m, h, skip) { const g = pick(m, h, C.SEARCH_M, skip); if (g) return g; const back = pick(m, [m.anchor.x, m.anchor.y], C.SEARCH_M, skip); return (back && distM(back, h) <= C.SEARCH_M) ? back : null; }
  function go(g, skip) { const m = main(), h = here(); if (!m || !g || !h) return; skip = skip || R.skip || (R.skip = new Set());
    if (skip.size > 16) { R.tgt = null; return setState(m, 'waiting', null); } // a stack of unreachable targets: wait rather than loop
    R.tgt = g; const d = distM(g, h);
    if (d <= C.ENGAGE_M && WorldGolems.engage(g)) { skip.clear(); setState(m, 'walking', g.id); return; }
    if (d <= C.ENGAGE_M) { skip.add(g); R.tgt = null; const n = nextLive(m, h, skip); if (n) return go(n, skip); return setState(m, 'waiting', null); }
    if (R.walkT <= 0) { R.walkT = C.REPATH_S; R.ours = true; let P = null; try { P = Explore.goTo(g.x, g.y, null, { noMark: true }); } finally { R.ours = false; }
      if (!P) { skip.add(g); R.tgt = null; const n = nextLive(m, h, skip); if (n) return go(n, skip); return setState(m, 'waiting', null); } }
    setState(m, 'walking', g.id); }

  // ---- each map frame (after WorldGolems.tick) ----
  function tick(dt) { if (typeof document !== 'undefined' && document.hidden) return; /* (no motion loop while the page is hidden: the timer pays by maths) */ const m = main(); if (m && MODES[m.mode]) { try { MODES[m.mode].tick(m, dt); } catch (e) { console.error(e); } return; } if (!m || m.mode !== 'combat' || typeof WorldGolems === 'undefined') return; if (!fighterIsHer(m.fighter)) return setState(m, Explore.on ? 'fighting' : 'paused', null); /* (7 Dec, t1211u) a beast fighter fights at the spawn itself (src/beast_fight.js): she is free and is not walked or engaged */ const h = here(); R.walkT -= dt;
    if (!h || (typeof S !== 'undefined' && S.mosbyRide && S.mosbyRide.on)) return setState(m, 'paused', m.target);
    const w = W();
    if (w.kills !== R.lastKills) { R.lastKills = w.kills; R.deaths = 0; R.tgt = null; R.walkT = 0; if (R.skip) R.skip.clear(); } // (visual only: a visible kill pays nothing, the timer does: accrue())
    if (w.dying > 0) { if (!R.dWas) { R.dWas = true; R.deaths++; if (C.DEATH_STOP > 0 && R.deaths >= C.DEATH_STOP) return stop('strong'); } return setState(m, 'dead', null); } R.dWas = false;
    if (w.eng && w.tgt) { if (!okTgt(m, w.tgt)) { WorldGolems.disengage(); } else { R.tgt = w.tgt; return setState(m, w.inR ? 'fighting' : 'walking', w.tgt.id); } }
    // (Dominic 2 Dec: 'start back at their ledge requiring them to run back to where they were in combat') she died and is back at her Ledge: on idle she runs back on her own to where she fell (WorldGolems.W.back, set at death), then the normal chain takes over
    { const bk = w.back; if (bk && bk.idle) { if (pick(m, h, C.CHAIN_M) || distM(bk, h) <= C.BACK_ARRIVE_M) w.back = null; else { if (R.walkT <= 0) { R.walkT = C.REPATH_S; R.ours = true; try { Explore.goTo(bk.x, bk.y, null, { noMark: true }); } finally { R.ours = false; } } return setState(m, 'walking', null); } } }
    const F = w.F; if (F && typeof TetherSlots !== 'undefined') TetherSlots.combatEat(F); /* (Dominic 4 Dec) idle combat eats cooked meals tethered to the Tether slots, straight from the vault */
    if (F) { if (typeof IdleCombatSettings !== 'undefined' && IdleCombatSettings.shouldRest) { R.restOn = IdleCombatSettings.shouldRest(F.hp, F.max, R.restOn); if (R.restOn) return setState(m, 'resting', null); } else if (R.restOn || F.hp < C.LOW_HP * F.max) { R.restOn = F.hp < C.REST_TO * F.max; if (R.restOn) return setState(m, 'resting', null); } }
    // drop a target that died, despawned, or was marked unreachable; keep walking / engage a still-good one
    if (R.tgt && (!okTgt(m, R.tgt) || (R.skip && R.skip.has(R.tgt)))) R.tgt = null;
    if (R.tgt) { if (distM(R.tgt, h) <= C.ENGAGE_M) { if (WorldGolems.engage(R.tgt)) return setState(m, 'walking', R.tgt.id); R.tgt = null; } else return go(R.tgt); }
    const g = nextLive(m, h, R.skip); if (g) return go(g);
    return setState(m, 'waiting', null); } // (nothing of the kind live in her area: the visual waits at the spawn, the timer keeps paying)

  // ---- THE TIMER MODEL: one per-hour rate (the Idle Menu's own), paid out in batches ----
  const MODES = {}; // other idle activities that ride this same timer (src/idle_mine.js registers 'mining'): { rate(m, away), credit(m, ms, away, extra) -> batch, tick(m, dt), stop(m, why) -> true if it said its own toast }
  const registerMode = (name, h) => { MODES[name] = h; return true; };
  const TM = () => C.TIMER, capMs = () => ((typeof CONFIG !== 'undefined' && CONFIG.offlineCapHours) || TM().CAP_H) * 3600e3, hooks = [];
  // the rate the menu shows and the timer pays: kills/h from her stats, the creature row, the measured walk + spawn count, Pack Hunt. away: time away (a beast passed out in a fight has healed by then)
  const mainRate = (m, away) => { m = m || main(); if (!m) return null; if (MODES[m.mode]) return MODES[m.mode].rate(m, away); if (!m.row) return null; return rate(m.row, rateOpt({ walkM: m.walkM, nKind: m.nKind, offline: !!away, eff: away ? C.OFFLINE_EFF : 1 }, m.fighter)); };
  // THE BATCH HOOK for anything that should pay per kill (Thread + Braid drops): onBatch(name, fn) -> fn(batch) runs once per paid batch (timer ticks AND time away), after her XP / coins / beasts;
  // batch = { kind, id, name, level, row, kills, xp, coins, ms, source: 'timer' | 'away', away, rate, at }. Return { chips: ['text', ...] } to add chips to the While you were away card (kept in last.ext[name]).
  // The same batch is announced on window 'hd:idlebatch' { detail: batch }. A visible kill never pays (visualOnly()), so a drop table must roll HERE, not in WorldGolems.die, while idle combat is on.
  function onBatch(name, fn) { if (typeof fn !== 'function') return false; const k = hooks.findIndex((q) => q.name === name); if (k >= 0) hooks.splice(k, 1); hooks.push({ name, fn }); return true; }
  const visualOnly = () => { const m = main(); return !!(m && m.mode === 'combat' && fighterIsHer(m.fighter)); }; // (a beast fighter: her own map kills pay as usual; the beast's are the timer's) // true while the timer pays: a visible fight (die()) pays nothing
  function credit(m, ms, away, extra) { const r = mainRate(m, away), h = ms / 3600e3; let kills = 0;
    if (r && r.ok) { const f = (m.frac || 0) + r.killsH * h; kills = Math.floor(f + 1e-9); m.frac = Math.max(0, f - kills); }
    const row = m.row || {}, xp = kills * (row.xp || 0); let coins = 0;
    for (let i = 0; i < Math.min(kills, TM().COIN_LOOP_MAX); i++) coins += typeof CoinDrops !== 'undefined' ? CoinDrops.roll(row.level) : 2 * (row.level || 0); if (kills > TM().COIN_LOOP_MAX) coins = Math.round(coins * kills / TM().COIN_LOOP_MAX);
    const her = fighterIsHer(m.fighter); let got = 0; if (xp > 0 && her && typeof Combat !== 'undefined') Combat.addXp(xp); if (coins > 0 && typeof Gold !== 'undefined') got = Gold.addGold(coins) || 0;
    let bs = null; if (kills > 0 && typeof Beasts !== 'undefined') try { bs = Beasts.settle({ id: m.kind, kills, xp: row.xp || 0, timer: !away, party: settleParty(m) }); } catch (e) { console.error(e); } // beast XP (equipped active beasts if she is the fighter, else the chosen beast) + capture rolls / pity
    const herXp = her ? xp : 0; m.kills += kills; m.xp += herXp; m.coins += got;
    const b = { kind: m.kind, id: m.kind, name: m.name, level: row.level || m.level || 1, row: m.row, kills, xp: herXp, coins: got, lost: coins - got, ms, source: away ? 'away' : 'timer', away: !!away, rate: r, beasts: bs ? { captured: bs.captured, xp: bs.xp } : null, ext: {}, at: Date.now() };
    if (extra) Object.assign(b, extra);
    if (kills > 0) for (const q of hooks.slice()) try { const x = q.fn(b); if (x != null) b.ext[q.name] = x; } catch (e) { console.error(e); }
    if (kills > 0 || away) try { window.dispatchEvent(new CustomEvent('hd:idlebatch', { detail: b })); } catch (e) {} return b; }
  // pay out the time since m.at. why: undefined = only when a tick (TICK_S) or an away gap is due; 'force' = whatever is due now (stop, tab hidden, page hidden). Away (>= AWAY_AFTER_S) is capped and summarised.
  function jobDue(m, now, why) { if (!m) return null; if (!(m.at > 0)) m.at = Math.min(now, (typeof S !== 'undefined' && S.lastReal > 0) ? S.lastReal : now);
    const el = now - m.at; if (el < 0) { m.at = now; return null; } const away = why === 'away' || el >= TM().AWAY_AFTER_S * 1000; if (!away && !(why === 'force' ? el > 0 : el >= TM().TICK_S * 1000)) return null;
    return { away, ms: away ? Math.min(el, capMs()) : el, el }; }
  function mergeBeasts(a, b) { const A = a || {}, B = b || {}, xp = (A.xp || []).concat(B.xp || []), cap = (A.captured || []).concat(B.captured || []); return { xp, captured: cap }; }
  // (t1293u) one entry per idle job paid for an away gap, for the While you were away card's per-beast rows: who fought (the beast's uid, or 'her'), its kills / coins / beast XP / captures / drops (ext)
  const jobNote = (j, b, slot) => ({ slot: slot || j.slot || 'c', mode: j.mode || 'combat', fighter: b.mode && b.mode !== 'combat' ? ((b.ext && b.ext.smither) || 'her') : (fighterIsHer(j.fighter) ? 'her' : +j.fighter),
    kind: j.kind, name: j.name, kills: b.kills || 0, coins: b.coins || 0, lost: b.lost || 0, xp: b.xp || 0, beasts: b.beasts || null, ext: b.ext || {}, reason: b.reason || '' });
  function accrue(now, why) { if (R.busy) return null; now = now || Date.now(); const m = main(), hasMain = !!(m && (m.mode === 'combat' || MODES[m.mode])), sides = slotJobs().filter((j) => j.kind); if (!hasMain && !sides.length) return null;
    R.busy = true; let after = null, L = null, out = null, paid = false;
    try {
      if (hasMain) { const d = jobDue(m, now, why); if (d) { m.at = now; const H = MODES[m.mode], b = (H ? H.credit : credit)(m, d.ms, d.away, d.away ? { cappedFrom: d.el } : null); out = b; paid = !!(b && (b.kills > 0 || b.ore > 0 || d.away)); if (b && b.stop) after = b.stop;
          if (d.away) { const r = b.rate || { killsH: 0, xpH: 0, coinsH: 0 }; L = st().last = { at: now, ms: d.ms, cappedFrom: d.el, kills: b.kills, xp: b.xp, coins: b.coins, lost: b.lost, kind: m.kind, name: m.name, beasts: b.beasts, ext: b.ext, source: 'away', reason: b.reason || (b.rate && b.rate.ok ? '' : (b.rate && b.rate.why) || ''), rate: { killsH: +(r.killsH || 0).toFixed(1), xpH: Math.round(r.xpH || 0), coinsH: Math.round(r.coinsH || 0) } }; if (m.mode !== 'combat') Object.assign(L, { mode: m.mode, ore: b.ore || 0, bag: b.bag, vault: b.vault, lost: b.lost || 0, rate: Object.assign(L.rate, { oreH: +(r.oreH || 0).toFixed(1) }) }); L.jobs = [jobNote(m, b, 'c')]; } } }
      for (const j of sides) { const d = jobDue(j, now, why); if (!d) continue; j.at = now; const b = credit(j, d.ms, d.away, d.away ? { cappedFrom: d.el } : null); out = out || b; paid = paid || !!(b && (b.kills > 0 || d.away));
        if (d.away) { if (!L) { const r = b.rate || { killsH: 0, xpH: 0, coinsH: 0 }; L = st().last = { at: now, ms: d.ms, cappedFrom: d.el, kills: b.kills, xp: 0, coins: b.coins, lost: b.lost, kind: j.kind, name: j.fighterName || j.name, beasts: b.beasts, ext: b.ext, source: 'away', reason: b.reason || '', rate: { killsH: +(r.killsH || 0).toFixed(1), xpH: 0, coinsH: Math.round(r.coinsH || 0) }, slot: j.slot, jobs: [] }; }
          else { L.kills = (L.kills || 0) + (b.kills || 0); L.coins = (L.coins || 0) + (b.coins || 0); L.lost = (L.lost || 0) + (b.lost || 0); L.beasts = mergeBeasts(L.beasts, b.beasts); } (L.jobs = L.jobs || []).push(jobNote(j, b, j.slot)); } }
      if ((paid || L) && typeof save === 'function') save();
      if (L) try { window.dispatchEvent(new CustomEvent('hd:idleaway', { detail: L })); } catch (e) {}
      return L || out; } finally { R.busy = false; if (after && why !== 'force') { const w = after; after = null; stop(w); } } }
  // (kept for callers / tests) pay realMs of time away at once, capped
  function settle(realMs) { if (!(realMs > 0)) return null; const now = Date.now(), m = main(); if (m && (m.mode === 'combat' || MODES[m.mode])) m.at = now - realMs; for (const j of slotJobs()) j.at = now - realMs; if (!(m && (m.mode === 'combat' || MODES[m.mode])) && !slotJobs().some((j) => j.kind)) return null; return accrue(now, 'away'); }
  const clock = () => { if (!R.hold) pulse(); }, hold = (on) => { R.hold = !!on; return R.hold; }; // hold(true): tests drive the clock by hand (pulse(fakeNow)), the page's own poll + events stand by
  const pulse = (now) => { try { return accrue(now); } catch (e) { console.error(e); return null; } };
  const flush = () => { try { accrue(Date.now(), 'force'); if (main() && typeof save === 'function') save(); } catch (e) { console.error(e); } }; // tab hidden / page hidden: pay out and write the save with the new timestamp
  // the clock: a steady poll while the page runs, plus every moment iOS gives the page back or takes it away (a frozen page just catches up from m.at)
  if (typeof window !== 'undefined' && !window.__hdIdleClock) { window.__hdIdleClock = true;
    setInterval(clock, TM().POLL_MS);
    document.addEventListener('visibilitychange', () => { if (R.hold) return; if (document.hidden) flush(); else pulse(); });
    for (const e of ['pagehide', 'freeze']) window.addEventListener(e, () => { if (!R.hold) flush(); });
    for (const e of ['pageshow', 'focus', 'online']) window.addEventListener(e, clock); document.addEventListener('resume', clock); }

  // the game's own away path (init() on load, tick() after a long hidden tab) -> awayReturn(sum): pay now so the card lands with the journal; it pays from the saved timestamp, so the clock above never pays it twice
  if (typeof awayReturn === 'function' && !awayReturn._idle) { const a0 = awayReturn; awayReturn = function (sum) { const r = a0.apply(this, arguments); pulse(); return r; }; awayReturn._idle = true; }
  // the map frame + a player tap overrides idle combat
  if (typeof Explore !== 'undefined' && !Explore.tick._idle) { const t0 = Explore.tick, tp0 = Explore.tap;
    Explore.tick = function (dt) { const r = t0.apply(this, arguments); try { tick(Math.min(0.1, dt || 0)); } catch (e) { console.error(e); } return r; }; Explore.tick._idle = true;
    // (Dominic 7 Dec) a tap on the map - her walking off, leaving the house - never ends an idle job (combat, mining, fishing, cooking, the Mole's smithing): only an explicit Stop, or a real reason, does
    Explore.tap = function () { return tp0.apply(this, arguments); }; }
  return { CFG: C, registerMode, hasSword, main, lockedIn, start, stop, nearby, rate, mainRate, onBatch, visualOnly, accrue, pulse, flush, hold, settle, tick, st, fighter, fighterIsHer, fighterName, setFighter, fighterStats, packBeasts, settleParty, slotJob, slotJobs, slotFighter, setSlotFighter, startSlot, stopSlot, vacate, findBeastSlot, get R() { return R; } };
})();
