/* ---------- (Dominic t888u) IDLE COMBAT: her main idle activity, tethered through the Lumen Circle's centre slot.
   Pick a creature kind from the Idle Menu (src/idle_menu.js): she walks to the nearest one, fights it with the map's own combat (WorldGolems.engage:
   pathing, swings, rolls, coins, XP, death), then re-targets the next nearest of that kind. Offline, the same fight is worked out with maths (rate()).
   THE HOOK (lock-in halo, hd-lockin): S.idle.main is non-null while she is locked in. IdleCombat.main() -> that object; IdleCombat.lockedIn() -> 'combat' | null;
   window event 'hd:idle' { detail: { main } } on start / stop / every state change. Spec: hd-notes/idle/SPEC.md. Every number is in IDLE_CFG. ---------- */
const IDLE_CFG = {
  V: 1,
  SLOT: 'c',              // the Lumen Circle slot she tethers to for her own idling (its centre)
  TASK: 'idle:combat:',   // LumenCircle task id prefix + creature kind
  LIST_M: 300,            // the enemy list shows kinds with one alive within this many metres of her
  LIST_MAX: 10,           // at most this many kinds in the list
  CHAIN_M: 60,            // after a kill she re-targets the nearest of the kind within this of her
  ENGAGE_M: 180,          // a target closer than this is engaged at once (existing chase); farther she walks first (under WORLD_GOLEMS.DESPAWN_M 200)
  REPATH_S: 2.5,          // a long walk to a far target is re-planned at most this often
  LOW_HP: 0.35,           // after a kill, under this share of her HP she rests ...
  REST_TO: 0.9,           // ... until back to this share (2 %/s out-of-combat regen)
  DEATH_STOP: 2,          // (2 Dec: she dies at 0 HP and respawns at her Ledge, no KO) died this many times in a row on the same kind -> idle combat stops ("too strong")
  BACK_ARRIVE_M: 10,      // after a death she runs back (on her own, idle only) to where she fell; within this of it (or within CHAIN_M of one of her kind) the normal chain takes over
  WALK_M: 20,             // offline: default metres walked between kills (replaced by the measured spawn spacing at selection)
  WALK_MIN_M: 6,          // ... measured spacing clamped to [WALK_MIN_M, CHAIN_M]
  SETTLE_S: 1,            // offline: seconds per kill spent turning / squaring up besides the walk
  SAFE_K: 0.8,            // offline: a fight that costs her this share of her max HP or more counts as a loss (0 / h)
  OFFLINE_EFF: 1,         // offline kills/h multiplier (1 = the same as playing)
  HEAVY_K: 1.1,           // Heavy blow node: x1.5 every 5th swing = x1.1 on average
  TEXT: { start: '⚔️ Idle: {name}', stop: 'Stopped', strong: '☠️ Too strong', none: 'None nearby', // (Art's Idle Menu v2: short toasts)
    tapStop: 'You took over', noSword: '🗡️ Needs a sword', away: 'While you were away' },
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
  // the room's brass cap (se) comes off once its level gate is met
  function sync() { if (typeof LumenCircle === 'undefined') return; for (const s of LumenCircle.slots()) if (LUMEN_CIRCLE_CFG.SLOTS.find((q) => q.id === s.id && q.locked) && s.locked && open(s.id)) LumenCircle.unlock(s.id); }
  async function hex(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
  async function claim(code) { if (code === 'off') { try { localStorage.removeItem(T.OWNER_KEY); } catch (e) {} return false; } if (!code || !(typeof crypto !== 'undefined' && crypto.subtle)) return false;
    const h = await hex(String(code)); if (h !== T.OWNER_HASH) return false; try { localStorage.setItem(T.OWNER_KEY, h); } catch (e) { return false; } sync(); return true; }
  try { const q = new URLSearchParams(location.search), c = q.get(T.OWNER_PARAM); if (c != null) { claim(c).then((ok) => { if (ok && typeof toast === 'function') setTimeout(() => toast('Owner device: every Idle slot is open'), 3000); }); q.delete(T.OWNER_PARAM); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); } } catch (e) {}
  return { CFG: T, open, label, need, next, owner, claim, sync };
})();
const IdleCombat = (() => {
  const C = IDLE_CFG, R = { lastKills: 0, dWas: false, deaths: 0, walkT: 0, tgt: null, credited: null, restOn: false };
  const has = () => typeof S !== 'undefined' && !!S;
  function st() { if (!has()) return { v: C.V, main: null, last: null }; if (!S.idle || typeof S.idle !== 'object') S.idle = { v: C.V, main: null, last: null }; return S.idle; }
  const main = () => (has() && S.idle && S.idle.main) || null;
  const lockedIn = () => { const m = main(); return m ? m.mode : null; };
  function fire() { try { window.dispatchEvent(new CustomEvent('hd:idle', { detail: { main: main() } })); } catch (e) {} }
  const say = (t, m) => { if (typeof toast === 'function') toast(t.replace('{name}', (m && m.name) || 'creature')); };
  const WS = () => (typeof Explore !== 'undefined' && Explore.WS) || 6.35;
  const list = () => (typeof WorldGolems !== 'undefined' ? WorldGolems.list : []) || [];
  const W = () => WorldGolems.W;
  function here() { return typeof Explore !== 'undefined' && Explore.on ? Explore.here() : null; }
  const distM = (g, h) => Math.hypot(g.x - h[0], g.y - h[1]) / WS();
  const rowOf = (Cr) => ({ level: Cr.level || 1, hp: Cr.hp || 1, def: Cr.def || 0, str: Cr.str || 0, acc: Cr.acc || 0, atkS: Cr.atkS || 3, xp: Cr.xp || 0, respawnS: Cr.respawnS || 30 });
  const runSpeed = () => { try { return (typeof Explore !== 'undefined' && Explore.runSpeed && Explore.runSpeed()) || 4.4; } catch (e) { return 4.4; } };
  const atkInt = () => (typeof WORLD_GOLEMS !== 'undefined' && WORLD_GOLEMS.ATTACK_INTERVAL_S) || 3, strikeAt = () => (typeof WORLD_GOLEMS !== 'undefined' && WORLD_GOLEMS.STRIKE_AT_S) || 0.45;
  const hasSword = () => has() && !!(S.swordR || S.swordL);

  // ---- the maths (offline, and the XP/h shown in the menu) ----
  function rate(row, opt) { opt = opt || {}; if (!opt.stats && !opt.anySword && !hasSword()) return { ok: false, why: 'nosword', killsH: 0, xpH: 0, coinsH: 0 }; const P = opt.stats || Combat.playerStats(), str = Math.max(0, Math.round(P.str || 0));
    const p = Combat.hitChance(P.acc, row.def), E = (p * str + (1 - p) * str / 2) * (P.heavyBlow ? C.HEAVY_K : 1);
    if (!(E > 0)) return { ok: false, why: 'nodmg', killsH: 0, xpH: 0, coinsH: 0 };
    const n = Math.ceil(row.hp / E), tF = (n - 1) * atkInt() + strikeAt(), /* the first swing goes in as she arrives */ q = Combat.hitChance(row.acc, P.def || 0), Ec = (1 - Math.min(1, P.parry || 0)) * (q * row.str + (1 - q) * row.str / 2), Dk = Ec * tF / (row.atkS || 3);
    const maxHP = P.hp || 10, regen = (P.regen || Combat.REGEN) * maxHP;
    if (Dk >= C.SAFE_K * maxHP) return { ok: false, why: 'strong', swings: n, tF, Dk, killsH: 0, xpH: 0, coinsH: 0 };
    const walkM = Math.max(C.WALK_MIN_M, Math.min(C.CHAIN_M, opt.walkM || C.WALK_M)), tW = walkM / (opt.run || runSpeed()) + C.SETTLE_S, tR = Math.max(0, Dk - regen * tW) / regen, t = tF + tW + tR;
    let K = 3600 / t; const cap = opt.nKind ? opt.nKind * 3600 / (row.respawnS || 30) : Infinity; K = Math.min(K, cap) * (opt.eff != null ? opt.eff : 1);
    const pk = !opt.noPack && typeof BeastTree !== 'undefined' && typeof Beasts !== 'undefined' ? BeastTree.packHunt(!!opt.offline) : 0; K *= 1 + pk; // (Tether Beasts, Camp > Pack Hunt: +1% idle kills per hour per rank, +5% cap, while a beast is awake)
    const coinAvg = typeof COIN_DROPS !== 'undefined' ? (COIN_DROPS.MIN_K + COIN_DROPS.MAX_K) / 2 * row.level : 2 * row.level;
    return { ok: true, p, E, swings: n, tF, q, Ec, Dk, walkM, tW, tR, cycleS: t, respawnCap: cap, packHunt: pk, killsH: K, xpH: K * row.xp, coinsH: K * coinAvg }; }

  // ---- the enemy list: kinds near her, nearest first ----
  function nearby() { const h = here(); if (!h) return []; const by = {}; for (const g of list()) { if (!g.C || !g.kind) continue; const d = distM(g, h); if (d > C.LIST_M) continue;
      const b = by[g.kind] || (by[g.kind] = { kind: g.kind, name: g.C.name || g.kind, level: g.C.level || 1, near: Infinity, alive: 0, n: 0, g: null, row: rowOf(g.C) }); b.n++; if (g.dead > 0) continue; b.alive++; if (d < b.near) { b.near = d; b.g = g; } }
    return Object.values(by).filter((b) => b.alive > 0).sort((a, b) => a.near - b.near).slice(0, C.LIST_MAX).map((b) => Object.assign(b, { nearM: Math.round(b.near), est: rate(b.row, { walkM: spacing(b.kind, b.g), nKind: count(b.kind, b.g) }) })); }
  function kin(kind, at, r) { return list().filter((g) => g.kind === kind && Math.hypot(g.x - at.x, g.y - at.y) / WS() <= r); }
  function count(kind, g) { return g ? kin(kind, g, C.CHAIN_M).length : 0; }
  function spacing(kind, g) { if (!g) return C.WALK_M; const L = kin(kind, { x: g.sx != null ? g.sx : g.x, y: g.sy != null ? g.sy : g.y }, C.CHAIN_M); if (L.length < 2) return C.CHAIN_M;
    const d = L.map((a) => Math.min(...L.filter((b) => b !== a).map((b) => Math.hypot((a.sx ?? a.x) - (b.sx ?? b.x), (a.sy ?? a.y) - (b.sy ?? b.y)) / WS()))).sort((a, b) => a - b); return d[d.length >> 1]; }

  // ---- start / stop ----
  function start(kind) { if (!hasSword()) { say(C.TEXT.noSword); return false; } const L = nearby(), b = L.find((q) => q.kind === kind); if (!b) return false; const T = st(), g = b.g;
    T.main = { mode: 'combat', kind, name: b.name, level: b.level, row: b.row, anchor: { x: g.x, y: g.y }, walkM: +spacing(kind, g).toFixed(1), nKind: count(kind, g), target: null, state: 'walking', since: Date.now(), kills: 0, xp: 0, coins: 0 };
    R.lastKills = W().kills; R.deaths = 0; R.dWas = false; R.tgt = null; R.walkT = 0; R.restOn = false;
    if (typeof LumenCircle !== 'undefined') { LumenCircle.setTask(C.SLOT, C.TASK + kind); LumenCircle.setActive(C.SLOT, true); }
    if (W().eng) WorldGolems.disengage(); go(g); say(C.TEXT.start, T.main); if (typeof save === 'function') save(); fire(); return true; }
  function stop(why) { const m = main(); if (!m) return false; st().main = null; R.tgt = null; R.restOn = false;
    if (typeof LumenCircle !== 'undefined') { const s = LumenCircle.slot(C.SLOT); if (s && s.task && String(s.task).indexOf(C.TASK) === 0) { LumenCircle.setActive(C.SLOT, false); LumenCircle.setTask(C.SLOT, null); } }
    if (typeof WorldGolems !== 'undefined' && W().eng) WorldGolems.disengage(); const G = typeof CharView !== 'undefined' && CharView.st && CharView.st.gnd; if (G && why !== 'tap') { G.path = null; G.goal = null; }
    if (why === 'strong') say(C.TEXT.strong, m); else if (why === 'none') say(C.TEXT.none, m); else if (why === 'tap') say(C.TEXT.tapStop, m); else if (why !== 'quiet') say(C.TEXT.stop, m);
    if (typeof save === 'function') save(); fire(); return true; }
  function setState(m, s, tgt) { const t = tgt === undefined ? m.target : tgt; if (m.state === s && m.target === t) return; m.state = s; m.target = t; fire(); }

  // send her at g: engage (existing chase) when close enough, otherwise walk toward it first
  function go(g) { const m = main(), h = here(); if (!m || !g || !h) return; R.tgt = g; const d = distM(g, h);
    if (d <= C.ENGAGE_M && WorldGolems.engage(g)) { setState(m, 'walking', g.id); return; }
    if (R.walkT <= 0) { R.walkT = C.REPATH_S; R.ours = true; try { Explore.goTo(g.x, g.y, null, { noMark: true }); } finally { R.ours = false; } } setState(m, 'walking', g.id); }
  function pick(m, h, r) { let best = null, bd = Infinity; for (const g of list()) { if (g.kind !== m.kind || g.dead > 0) continue; const d = distM(g, h); if (d <= r && d < bd) { bd = d; best = g; } } return best; }
  function anyLeft(m, h, r) { return list().some((g) => g.kind === m.kind && distM(g, h) <= r); }

  // ---- each map frame (after WorldGolems.tick) ----
  function tick(dt) { const m = main(); if (!m || m.mode !== 'combat' || typeof WorldGolems === 'undefined') return; const h = here(); R.walkT -= dt;
    if (!h || (typeof S !== 'undefined' && S.mosbyRide && S.mosbyRide.on)) return setState(m, 'paused', m.target);
    const w = W();
    if (w.kills !== R.lastKills) { const n = w.kills - R.lastKills; R.lastKills = w.kills; const g = R.tgt; if (g && g.dead > 0 && g.kind === m.kind) { m.kills += n; m.xp += g.C.xp || 0; const lg = typeof CoinDrops !== 'undefined' ? CoinDrops.state('map').log : []; const c = lg.length ? lg[lg.length - 1].n : 0; m.coins += c; R.deaths = 0; R.tgt = null; } }
    if (w.dying > 0) { if (!R.dWas) { R.dWas = true; R.deaths++; if (R.deaths >= C.DEATH_STOP) return stop('strong'); } return setState(m, 'dead', null); } R.dWas = false;
    if (w.eng && w.tgt) { if (w.tgt.kind !== m.kind) return; R.tgt = w.tgt; return setState(m, w.inR ? 'fighting' : 'walking', w.tgt.id); }
    // (Dominic 2 Dec: 'start back at their ledge requiring them to run back to where they were in combat') she died and is back at her Ledge: on idle she runs back on her own to where she fell (WorldGolems.W.back, set at death), then the normal chain takes over
    { const bk = w.back; if (bk && bk.idle) { if (pick(m, h, C.CHAIN_M) || distM(bk, h) <= C.BACK_ARRIVE_M) w.back = null; else { if (R.walkT <= 0) { R.walkT = C.REPATH_S; R.ours = true; try { Explore.goTo(bk.x, bk.y, null, { noMark: true }); } finally { R.ours = false; } } return setState(m, 'walking', null); } } }
    const F = w.F; if (F && (R.restOn || F.hp < C.LOW_HP * F.max)) { R.restOn = F.hp < C.REST_TO * F.max; if (R.restOn) return setState(m, 'resting', null); }
    // a far target she is walking to: engage once in range, keep walking otherwise
    if (R.tgt && R.tgt.dead <= 0 && R.tgt.kind === m.kind) { if (distM(R.tgt, h) <= C.ENGAGE_M) { if (WorldGolems.engage(R.tgt)) return setState(m, 'walking', R.tgt.id); } else return go(R.tgt); }
    const g = pick(m, h, C.CHAIN_M); if (g) return go(g);
    if (anyLeft(m, h, C.CHAIN_M)) return setState(m, 'waiting', null);
    // none near her: if she is away from the anchor (reload / walked off), head back there; else stop
    const back = pick(m, [m.anchor.x, m.anchor.y], C.LIST_M); if (back && distM(back, h) <= C.LIST_M) return go(back);
    if (!anyLeft(m, [m.anchor.x, m.anchor.y], C.LIST_M)) return stop('none'); return setState(m, 'waiting', null); }

  // ---- offline: settle real time away for the active idle combat ----
  function settle(realMs) { const m = main(); if (!m || m.mode !== 'combat' || !(realMs > 0)) return null; const capH = (typeof CONFIG !== 'undefined' && CONFIG.offlineCapHours) || 72, ms = Math.min(realMs, capH * 3600e3), h = ms / 3600e3;
    const r = rate(m.row, { walkM: m.walkM, nKind: m.nKind, eff: C.OFFLINE_EFF, offline: true }), kills = Math.floor(r.killsH * h), xp = kills * (m.row.xp || 0); let coins = 0;
    for (let i = 0; i < Math.min(kills, 2000); i++) coins += typeof CoinDrops !== 'undefined' ? CoinDrops.roll(m.row.level) : 2 * m.row.level; if (kills > 2000) coins = Math.round(coins * kills / 2000);
    let got = 0; if (xp > 0 && typeof Combat !== 'undefined') Combat.addXp(xp); if (coins > 0 && typeof Gold !== 'undefined') got = Gold.addGold(coins) || 0;
    let bs = null; if (kills > 0 && typeof Beasts !== 'undefined') try { bs = Beasts.settle({ id: m.kind, kills, xp: m.row.xp || 0 }); } catch (e) { console.error(e); } // (Tether Beasts) beast XP + captures for the kills while away
    let th = null; if (kills > 0 && typeof ThreadDrops !== 'undefined') try { th = ThreadDrops.settle({ id: m.kind, kills, level: m.row.level }); } catch (e) { console.error(e); } // (Thread + Braid drops) the idle rolls for the kills while away, settled statistically
    m.kills += kills; m.xp += xp; m.coins += got;
    const L = st().last = { at: Date.now(), ms, cappedFrom: realMs, kills, xp, coins: got, lost: coins - got, kind: m.kind, name: m.name, beasts: bs ? { captured: bs.captured, xp: bs.xp } : null, threads: th ? { drops: th.drops, threads: th.threads, braids: th.braids } : null, reason: r.ok ? '' : r.why, rate: { killsH: +r.killsH.toFixed(1), xpH: Math.round(r.xpH), coinsH: Math.round(r.coinsH) } };
    if (typeof save === 'function') save(); try { window.dispatchEvent(new CustomEvent('hd:idleaway', { detail: L })); } catch (e) {} return L; }
  // the away hook: the game's own away path (init() on load, tick() after a long hidden tab) -> awayReturn(sum); sum.cappedFrom is GAME ms (x speed())
  if (typeof awayReturn === 'function' && !awayReturn._idle) { const a0 = awayReturn; awayReturn = function (sum) { const r = a0.apply(this, arguments); try { const sp = typeof speed === 'function' ? speed() : 1; settle(((sum && (sum.cappedFrom || sum.gameMs)) || 0) / sp); } catch (e) { console.error(e); } return r; }; awayReturn._idle = true; }
  // the map frame + a player tap overrides idle combat
  if (typeof Explore !== 'undefined' && !Explore.tick._idle) { const t0 = Explore.tick, tp0 = Explore.tap;
    Explore.tick = function (dt) { const r = t0.apply(this, arguments); try { tick(Math.min(0.1, dt || 0)); } catch (e) { console.error(e); } return r; }; Explore.tick._idle = true;
    Explore.tap = function () { if (main() && Explore.on) stop('tap'); return tp0.apply(this, arguments); }; }
  return { CFG: C, hasSword, main, lockedIn, start, stop, nearby, rate, settle, tick, st, get R() { return R; } };
})();
