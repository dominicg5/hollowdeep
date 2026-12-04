/* ---------- (Dominic 3 Dec: 'the idle combat search should also have a button for mining ore search for idle mining') IDLE MINING: her second idle activity, through the same centre tether slot
   of the Lumen Circle and the same Idle Menu (src/idle_menu.js) as idle combat. She picks an ore kind from 'Nearby ore' (the veins on the map within IDLE_MINE.LIST_M), walks to the nearest
   vein of it and swings her pickaxe there with the map's own mining (Explore.mineTap: stand spot, pose, strikes). REWARDS COME FROM THE ONE IDLE TIMER (IdleCombat.accrue, src/idle_combat.js), NOT FROM
   THE SWINGS: every IDLE_CFG.TIMER.TICK_S seconds (and on return from any time away, from the saved S.idle.main.at) the elapsed real time is turned into ore at her real pickaxe rate
   (Skills.equippedOrePerHour: the ore's yield from the Skills ORES table, her Mining level bonus, the pickaxe tier and Theus' multiplier) and paid in ONE batch: the ore (backpack first, then the Ledge Vault)
   and its Mining XP (Skills.awardMine = the ore's xp from the same table). The visible swings pay nothing (IdleMine.visualOnly(), checked by Explore.mineGive). Same away cap (72 h) and the same
   'While you were away' card. S.idle.main = { mode: 'mining', kind: <ore id>, ... } (the lock-in halo already reads mode 'mining'). Every number is in IDLE_MINE (the rates are the Skills tables'). ---------- */
const IDLE_MINE = {
  V: 1,
  SLOT: 'c',                // the same centre slot as idle combat
  TASK: 'idle:mine:',       // LumenCircle task id prefix + ore id
  LIST_M: 500,              // the ore list shows kinds with a vein within this many metres of her
  LIST_MAX: 10,
  STAND_TRIES: 6,           // per kind: the nearest veins tried for a spot she can stand at (the rest are skipped)
  REPATH_S: 2.5,            // she re-checks / re-sends herself to the vein at most this often
  EFF: 1,                   // idle ore/h as a share of her real mining rate (1 = the same as mining by hand); time away uses AWAY_EFF
  AWAY_EFF: 1,
  VAULT_OVERFLOW: true,     // ore that no longer fits in the backpack goes to the Ledge Vault (as the drills' ore does); then she stops
  TEXT: { start: '⛏ Idle mining: {name}', full: '🎒 Bag and vault full', noPick: 'Needs a pickaxe', weak: 'Needs a stronger pickaxe', none: 'No ore nearby' },
};
const IdleMine = (() => {
  const C = IDLE_MINE, R = { walkT: 0 };
  const has = () => typeof S !== 'undefined' && !!S && typeof IdleCombat !== 'undefined';
  const main = () => { const m = has() ? IdleCombat.main() : null; return m && m.mode === 'mining' ? m : null; };
  const WS = () => (typeof Explore !== 'undefined' && Explore.WS) || 6.35;
  const here = () => (typeof Explore !== 'undefined' && Explore.on ? Explore.here() : null);
  const say = (t, name) => { if (typeof toast === 'function') toast(t.replace('{name}', name || 'ore')); };
  const oreName = (t) => { const o = typeof Skills !== 'undefined' && Skills.oreOf && Skills.oreOf(t); return (o && o.name) || t; };
  const fire = () => { try { window.dispatchEvent(new CustomEvent('hd:idle', { detail: { main: IdleCombat.main() } })); } catch (e) {} };
  const nodes = () => { const O = typeof Explore !== 'undefined' && Explore.ORE; if (!O) return []; if (!(O.nodes && O.nodes.length) && Explore.oreSpots) { try { Explore.oreSpots(); } catch (e) {} } return O.nodes || []; };

  // ---- the maths: ore/h and Mining XP/h the timer pays (and the menu shows) ----
  function rate(m, away) { const kind = typeof m === 'string' ? m : m && m.kind, O = typeof Skills !== 'undefined' && Skills.oreOf && Skills.oreOf(kind), bad = (why) => ({ ok: false, why, oreH: 0, xpH: 0, killsH: 0, coinsH: 0 });
    if (!O) return bad('none'); if (typeof Equip !== 'undefined' && !Equip.canMine()) return bad('nopick'); if (!Skills.pickReaches(S.pickGrade, kind)) return bad('weak');
    const lv = Skills.level('mining'), oreH = Skills.equippedOrePerHour(kind, lv) * (away ? C.AWAY_EFF : C.EFF);
    return { ok: true, oreH, xpH: oreH * (O.xp || 0), killsH: 0, coinsH: 0, mining: lv, xpOre: O.xp || 0 }; }
  const mainRate = (m, away) => rate(m || main(), away);

  // ---- the ore list: kinds with a vein near her, nearest first ----
  function nearby() { const h = here(); if (!h) return []; const by = {}, ws = WS();
    for (const n of nodes()) { const d = Math.hypot(n.x - h[0], n.y - h[1]) / ws; if (d > C.LIST_M) continue; const b = by[n.type] || (by[n.type] = { kind: n.type, c: [] }); b.c.push({ n, d }); }
    return Object.values(by).map((b) => { b.c.sort((p, q) => p.d - q.d); let pick = null; for (const q of b.c.slice(0, C.STAND_TRIES)) if (Explore.oreStand(q.n)) { pick = q; break; }
      const O = Skills.oreOf(b.kind) || {}; return { kind: b.kind, name: oreName(b.kind), level: O.unlock || 1, alive: b.c.length, n: b.c.length, node: pick && pick.n, near: pick ? pick.d : b.c[0].d, nearM: Math.round(pick ? pick.d : b.c[0].d), est: pick ? rate(b.kind) : { ok: false, why: 'far', oreH: 0, xpH: 0 } }; })
      .filter((b) => b.node).sort((a, b) => a.near - b.near).slice(0, C.LIST_MAX); }
  // the vein she works: the nearest of the kind to where she began (so a reload goes back to the same field)
  function pickNode(m) { const a = m.anchor || { x: 0, y: 0 }; let best = null, bd = Infinity; for (const n of nodes()) { if (n.type !== m.kind) continue; const d = Math.hypot(n.x - a.x, n.y - a.y); if (d < bd && Explore.oreStand(n)) { bd = d; best = n; } } return best; }

  function start(kind) { if (typeof TetherPorts !== 'undefined' && !TetherPorts.canRun(C.SLOT)) return false; /* (Dominic 4 Dec) no idle task on a locked port */ const b = nearby().find((q) => q.kind === kind); if (!b) { say(C.TEXT.none); return false; }
    if (!b.est.ok) { say(b.est.why === 'weak' ? C.TEXT.weak : C.TEXT.noPick); return false; }
    if (IdleCombat.main()) IdleCombat.stop('quiet'); /* the other activity pays up to now, then she switches */
    const now = Date.now(); IdleCombat.st().main = { mode: 'mining', kind, name: b.name, level: b.level, anchor: { x: b.node.x, y: b.node.y }, target: null, state: 'walking', since: now, at: now, frac: 0, kills: 0, ore: 0, xp: 0, coins: 0 };
    if (typeof LumenCircle !== 'undefined') { const sl = LumenCircle.slot(C.SLOT); if (!(sl && sl.task && String(sl.task).indexOf(LUMEN_CIRCLE_CFG.LINK.PREFIX) === 0)) LumenCircle.setTask(C.SLOT, C.TASK + kind); /* (Dominic 4 Dec) a drill linked to the main port keeps its link */ LumenCircle.setActive(C.SLOT, true); }
    R.walkT = 0; say(C.TEXT.start, b.name); if (typeof save === 'function') save(); fire(); return true; }
  const setState = (m, s) => { if (m.state === s) return; m.state = s; fire(); };
  // each map frame (IdleCombat.tick routes here): the swings are only the picture; she walks to the vein and mines it, and keeps at it
  function tick(m, dt) { const h = here(); R.walkT -= dt; if (!h || (S.mosbyRide && S.mosbyRide.on)) return setState(m, 'paused');
    const G = CharView.st.gnd, O = Explore.ORE; if (!G) return;
    if (G.mine && O.mining && O.mining.type === m.kind && !G.goal) return setState(m, 'mining');
    if (G.goal) return setState(m, 'walking');
    if (!rate(m).ok) return setState(m, 'waiting'); /* no pickaxe in hand / too weak: nothing to swing, the timer pays 0 */
    if (R.walkT > 0) return; R.walkT = C.REPATH_S; const n = pickNode(m); if (!n) return setState(m, 'waiting');
    Explore.mineTap(n); setState(m, 'walking'); }
  function stop(m, why) { try { const G = CharView.st.gnd; if (G) G.mine = false; if (Explore.ORE) Explore.ORE.mining = null; } catch (e) {} /* she puts the pickaxe down (a walk / a tap of the player's own is left alone: IdleCombat.stop clears the path unless it was a tap) */
    if (why === 'full') { say(C.TEXT.full); return true; } if (why === 'tap') { say(IDLE_CFG.TEXT.tapStop); return true; } return why === 'quiet'; }

  // ---- THE TIMER'S PAYOUT (called by IdleCombat.accrue for a mining main): the ore the time earned goes to the backpack, then the Ledge Vault; its Mining XP follows what was stored ----
  function store(kind, n) { const id = 'ore:' + kind; let bag = 0, vault = 0; if (n <= 0 || typeof Craft === 'undefined') return { bag, vault };
    bag = Craft.addUpTo ? (Craft.addUpTo('bag', id, n) || 0) : 0; if (bag < n && C.VAULT_OVERFLOW) vault = Craft.addUpTo ? (Craft.addUpTo('vault', id, n - bag) || 0) : 0; return { bag, vault }; }
  function credit(m, ms, away, extra) { const r = rate(m, away), h = ms / 3600e3; let n = 0;
    if (r.ok) { const f = (m.frac || 0) + r.oreH * h; n = Math.floor(f + 1e-9); m.frac = Math.max(0, f - n); }
    const put = store(m.kind, n), got = put.bag + put.vault, xp = got * (r.xpOre || 0); if (got > 0 && typeof Skills !== 'undefined') Skills.awardMine(m.kind, got);
    m.ore = (m.ore || 0) + got; m.xp = (m.xp || 0) + xp;
    const full = n > got, b = { mode: 'mining', kind: m.kind, id: m.kind, name: m.name, level: m.level || 1, kills: 0, ore: got, mined: n, xp, coins: 0, lost: n - got, bag: put.bag, vault: put.vault, ms, source: away ? 'away' : 'timer', away: !!away, rate: r, ext: {}, at: Date.now(), reason: full ? 'full' : (r.ok ? '' : r.why), stop: full ? 'full' : null };
    if (extra) Object.assign(b, extra);
    if (got > 0 && typeof save === 'function' && !away) save(); try { window.dispatchEvent(new CustomEvent('hd:idlebatch', { detail: b })); } catch (e) {} return b; }
  const visualOnly = () => !!main(); // true while the timer pays: Explore.mineGive (the swings) pays nothing

  if (typeof IdleCombat !== 'undefined' && IdleCombat.registerMode) IdleCombat.registerMode('mining', { rate: mainRate, credit, tick, stop });
  return { CFG: C, main, rate, mainRate, nearby, start, stop: (why) => IdleCombat.stop(why || 'stop'), visualOnly, credit, pickNode };
})();
