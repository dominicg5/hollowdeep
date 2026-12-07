/* ---------- ALCHEMY v8: Lumenescence as UPKEEP, balanced for ONE circle at a time. Design: /workspace/mia/design/alchemy/alchemy_layout_v8.md. Items: alchemy_catalog_v3.md.
   ALL PLACEHOLDERS until Dominic or Dev changes them. Supersedes alchemy_lumen_config_v7.js (kept, as are v1-v6). Never named 'lumen' in code: S.res.lumen (src/game.js), the Lumen tier / lumenite ore
   and the Lumen Circle room use that word. Save: S.alchemy = { v, lum, at, circles: [{ role, tier, lvl, rank }], anchors: [{ x, y, slot }] }.
   ONE UNIT u = the drain of a Chalk craft circle for a level-5 recipe = 1 LUM/min (Dominic). Written in u/min, scaled by POTENCY(level) = capRaw(level) / capRaw(5):
     drain/min (one circle) = TIER_U[role][tier] x POTENCY(recipe level)           Super: SUPER_U x POTENCY(her own Alchemy level)
     refill/min             = max(BASE_U, sum of PORT_U of the ports RUNNING) x POTENCY(her level), clamped at MAX_U x POTENCY
     ONE circle:   net = refill - drain
     TWO or more:  the ports feed ONLY the dearest circle (any surplus is lost); every other circle burns the lantern at STRAIN x its drain:
                   net = min(0, refill - d1) - STRAIN x (d2 + d3 + ...)   -> always below 0, even with all nine ports. Lumen food pays the gap.
   TIER REWARD (Dominic, 7 Dec 2026: "longer durations on potions and slightly less burn of Lumenescence that wouldn't be game breaking"):
     Duration: a potion brewed in a higher brew-tier circle than the recipe needs is Fine (1.5x) or Masterwork (2.0x). Super is not a brew circle. Cap 60 min.
     Burn (Dominic, 7 Dec 2026: "at super II say you run a super II circle and a level 5 spell. You wouldn't get the 12% off. You need to run a chalk circle to get the 12% off for that level of a spell."):
           TIER_U / SUPER_U stay as in v5. The PER_STEP discount applies ONLY when the spell is brewed or cast in the circle that MATCHES the spell's own level band, and that band is below her top unlocked band.
           A spell in a higher circle pays full burn and gets Fine / Masterwork duration instead. Trade-off: a cheap matched circle, or a longer potion.
           Bands: Chalk 1-24, Bound 25-54, Prime 55-69, Super I 70-89, Super II 90+. A MARGIN floor keeps the matched spell's base u at least 4% above the port total under its milestone.
   At 0: every circle drops at once; teleport anchors stay (they never drain). Away: circles keep draining, ports keep refilling, both up to AWAY.CAP_H. ---------- */
const ALCHEMY_UPKEEP_CFG = {
  V: 8, SAVE: 'alchemy', NAME: 'Lumenescence',
  LEVEL_SOFT: 99,            // formulas run to here; past it capacity grows by CAP.LIN per level only (Alchemy has no max level, like every skill)
  // lantern: capRaw(L) = BASE + LIN x (L-1) + QUAD x (L-1)^2. 20 at Lv 1 (she starts full), 30 at Lv 5, 505 at Lv 99. Sized so ONE Chalk circle on ONE port lasts ~1 h (Dominic).
  CAP: { BASE: 20, LIN: 2.5, QUAD: 0.025, REF_LEVEL: 5, START_FULL: true },
  UNLOCK: { chalk: 1, bound: 25, prime: 55, super: 70 },     // circle tiers by Alchemy level; Coat and Fire from Bound
  TIER_AT: { bound: 25, prime: 55 },                        // a RECIPE's tier comes from its level: 1-24 Chalk, 25-54 Bound, 55+ Prime
  // DRAIN in u/min. Each value is set so that ONE such circle (recipe at her own level) is self-sustaining at exactly SUSTAIN_AT ports and not one fewer.
  DRAIN: {
    TIER_U: { craft: { chalk: 1.00, bound: 1.45, prime: 1.85 }, coat: { bound: 0.70, prime: 1.20 }, fire: { bound: 0.60, prime: 0.90 } },
    SUPER_U: [ { level: 70, u: 2.1 }, { level: 90, u: 3.0 } ], // Super I, Super II. ONE Super at a time. Super II is what the ninth port is for
    SUSTAIN_AT: { craft: { chalk: 3, bound: 5, prime: 6 }, coat: { bound: 2, prime: 4 }, fire: { bound: 2, prime: 3 }, super: [7, 9] }, // the design targets the sim checks
  },
  MAX_PER_ROLE: 1,           // one Craft, one Coat, one Fire, one Super; re-summon replaces (no refund)
  STACK: { FED: 'dearest', STRAIN: 1.5 }, // 2+ circles: ports feed the dearest only; the rest burn the lantern at 1.5x their drain
  IGNITE_MIN: 5,             // a circle lights only if the lantern holds 5 min of ITS OWN drain. Nothing is spent up front
  COLLAPSE: 'all',           // Dominic: at 0 all circles drop, except permanent ones (teleport anchors)
  // TELEPORT anchors: permanent until moved, NO drain, a one-time cost in u-minutes x potency(her level). She must hold the full cost.
  TELEPORT: { DRAINS: false, PLACE_U: 12, RECALL_U: 3, RECALL_IN_FIGHT: false, SLOTS: [[25, 1], [55, 2], [85, 3]] },
  // REFILL per RUNNING port, u/min. Ports = the nine Lumen Circle slots, opened by COMBAT level (IDLE_SLOTS.UNLOCK_LV; PORT_UNLOCK_LV is a copy for the sim only).
  REFILL: {
    BASE_U: 0.10,            // NOTHING running: the floor (replaced, not added, once a port runs). Never hard-locked
    PORT_U: { c: 0.50, n: 0.27, ne: 0.28, e: 0.28, se: 0.30, s: 0.32, sw: 0.36, w: 0.44, nw: 0.54 }, // cumulative 0.50 0.77 1.05 1.33 1.63 1.95 2.31 2.75 3.29
    PORT_UNLOCK_LV: { c: 0, n: 10, ne: 20, e: 30, se: 40, s: 50, sw: 60, w: 70, nw: 80 },
    ACT_W: { idleCombat: 1, idleMining: 1, idleFishing: 1, idleCooking: 1, idleSmithing: 1, drill: 1, beastCombat: 1, moleSmithing: 1 }, // RUNNING only; stalled / paused / capped = 0
    ACTIVE_CENTRE: 1,        // she plays by hand: the centre counts once, never twice. A circle is never a port
    MAX_U: 3.4,              // hard clamp, before any later bonus
    TICK_S: 5,
  },
  // AWAY (Dominic: circles do not pause). Ports refill as they were, circles drain, burn XP pays, all for min(time away, CAP_H). If the lantern hits 0 while away every circle drops at that
  // moment (anchors stay), burn XP stops there, and the ports refill the rest of the time. Past CAP_H nothing more happens (the game's 72 h away rule): a circle still up at 72 h is still up.
  AWAY: { CIRCLES_DRAIN: true, PORTS_EFF: 1, CAP_H: 72 },
  // LUMEN FOOD: made at a Fire circle (catalog section 5) from cooked food + a reagent; eaten from the pack (no circle needed) for an instant +LUM. Never eaten into a full lantern.
  // LUM per item = K x the Bond XP of the cooked food it was made from (FISH_FOOD.TIERS[].bond). Costly on purpose: it is how a second circle is paid for.
  FOOD: { K: 3, NO_OVERFLOW: true, AUTO_EAT: false,
    BOND: { 1: [1, 2, 4], 5: [2, 3, 6], 10: [2, 4, 8], 15: [3, 6, 12], 20: [4, 8, 16], 25: [5, 10, 20], 30: [6, 12, 24], 35: [8, 16, 32], 40: [10, 20, 40], 45: [12, 24, 48], 50: [15, 30, 60], 55: [18, 36, 72], 60: [20, 40, 80] } }, // = FISH_FOOD.TIERS[].bond
  // TIER REWARD. Duration uses brew tiers (Chalk / Bound / Prime) of the circle she actually casts. Burn discount applies only in a MATCHED circle (cast band == spell band) below her top unlocked band.
  // BANDS: Chalk 1-24, Bound 25-54, Prime 55-69, Super I 70-89, Super II 90+. She can downcast to any unlocked circle at or above the spell's brew tier. A higher circle: full burn, Fine / Masterwork duration.
  BURN: { APPLY: 'match', PER_STEP: 0.03, MARGIN: 0.04,
    BANDS: [[1, 0, 'Chalk'], [25, 1, 'Bound'], [55, 2, 'Prime'], [70, 3, 'Super I'], [90, 4, 'Super II']] },
  QUALITY: { NAMES: ['Standard', 'Fine', 'Masterwork'], MUL: [1, 1.5, 2], MAX_MIN: 60 },
  // XP, on the shared skill curve (Skills.xpToReach: 5.55 x (1200 x (1.1^(L-1) - 1) + 180 x (L-1)), no max level).
  XP: {
    // burn XP: while a circle drains, XP/min = its drain (LUM/min) x XP_PER_LUM(level), XP_PER_LUM(l) = BURN_SHARE x REF_XPH(l) / (60 x potency(l)), l = the recipe's level (Super: hers).
    // So a circle of u units pays BURN_SHARE x u of the reference rate per hour: a Chalk craft circle 10%, a Super II 30%. A drill pays 33% (Skills.DRILL_RATE_DIV 3).
    BURN_SHARE: 0.10, BURN_STRAIN: false, // the extra STRAIN on stacked circles pays no XP
    // REF_XPH = Mining's best active XP/h at that level (Skills.bestAct(L).xpH; Fishing's XP bands are built the same way). A copy: read it live.
    REF_XPH: [[1, 6300], [5, 6426], [10, 9928], [20, 13140], [25, 13468], [35, 19828], [40, 20323], [50, 31269], [55, 32050], [65, 44839], [70, 45960], [85, 49323], [95, 63990], [99, 65270], [100, 65590], [120, 126800], [150, 145800], [200, 177500], [250, 209200], [300, 240900]], // + rows past 99 (Dominic approved 7 Dec 2026; Skills.bestAct(L).xpH)
    // item XP: per crafted item = BAND(recipe level) x ITEM_K[kind]. BAND = FISHING_CFG.XP_BANDS (Fishing's per-catch XP; Cooking pays the same per cook). A copy: read it live.
    BANDS: [[1, 45], [10, 65], [20, 80], [35, 115], [50, 160], [65, 195], [95, 230], [120, 385]],
    ITEM_K: { vial: 0.3, potion: 1.0, beast: 1.0, coat: 1.5, food: 0.8, flame: 0.8, essence: 2.0, anchor: 3.0 },
    CRAFT_S: { BASE: 6.0, PER_LEVEL: 0.01, FLOOR: 2.0 }, // seconds per item at a circle (Cooking's own timing); materials are the real limit
  },
};
// the maths, pure functions (the sim runs exactly these)
const AlchemyUpkeep = (() => {
  const C = ALCHEMY_UPKEEP_CFG, R = C.REFILL, D = C.DRAIN, X = C.XP, F = C.FOOD;
  const capRaw = (L) => { L = Math.max(1, Math.floor(L)); const s = Math.min(L, C.LEVEL_SOFT) - 1; return C.CAP.BASE + C.CAP.LIN * s + C.CAP.QUAD * s * s + (L > C.LEVEL_SOFT ? C.CAP.LIN * (L - C.LEVEL_SOFT) : 0); };
  const cap = (L) => Math.round(capRaw(L));
  const potency = (L) => capRaw(L) / capRaw(C.CAP.REF_LEVEL);
  const tierOf = (lvl) => (lvl >= C.TIER_AT.prime ? 'prime' : lvl >= C.TIER_AT.bound ? 'bound' : 'chalk');
  const superRank = (L) => { let j = null; D.SUPER_U.forEach((s, i) => { if (L >= s.level) j = i; }); return j; };
  // u of one circle. role craft|coat|fire: tier from the recipe level (Coat / Fire have no Chalk: a recipe under 25 still counts Bound). super: rank (default: her best)
  const PORT_ORDER = ['c', 'n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
  const portCum = (n) => PORT_ORDER.slice(0, Math.max(0, n)).reduce((a, p) => a + (R.PORT_U[p] || 0), 0);
  function units(role, lvl, L, rank) {
    if (role === 'super') { const r = rank != null ? rank : superRank(L); return r == null ? null : D.SUPER_U[r].u; }
    const t = D.TIER_U[role]; if (!t) return null; let tier = tierOf(lvl); if (t[tier] == null) tier = 'bound'; return t[tier];
  }
  function sustainAt(role, lvl, L, rank) {
    if (role === 'super') { const r = rank != null ? rank : superRank(L); return r == null ? null : D.SUSTAIN_AT.super[r]; }
    const t = D.SUSTAIN_AT[role]; if (!t) return null; let tier = tierOf(lvl); if (t[tier] == null) tier = 'bound'; return t[tier];
  }
  // brew tiers stay Chalk / Bound / Prime (duration quality). Spell bands are the five level ranges the burn discount uses.
  function brewRank(lvl) { const t = tierOf(lvl); return t === 'prime' ? 2 : t === 'bound' ? 1 : 0; }
  function spellRank(lvl) { let r = 0; for (const [at, k] of C.BURN.BANDS) if (lvl >= at) r = k; return r; }
  function spellBandName(lvl) { let n = C.BURN.BANDS[0][2]; for (const [at, k, name] of C.BURN.BANDS) if (lvl >= at) n = name; return n; }
  function reachedRank(L) { return spellRank(L); }
  function bandName(k) { const row = C.BURN.BANDS.find((b) => b[1] === k); return row ? row[2] : null; }
  // the SPELL's own band: recipe level for Craft / Coat / Fire; the Super rank being cast for a Super
  function spellCircleRank(role, lvl, L, rank) {
    if (role === 'super') { const r = rank != null ? rank : superRank(L); return r == null ? null : 3 + r; }
    return spellRank(lvl);
  }
  function circleRank(role, lvl, L, rank) { return spellCircleRank(role, lvl, L, rank); } // alias: the spell's band
  // Craft / Coat / Fire may be downcast to Chalk (0), Bound (1) or Prime (2). Super is Super I (3) or Super II (4). Prime is the match for all 55+ craft spells (there is no Super craft circle).
  function matchRank(role, lvl, L, rank) {
    if (role === 'super') return spellCircleRank(role, lvl, L, rank);
    return Math.min(spellRank(lvl), 2);
  }
  const CAST_NAME = { chalk: 0, bound: 1, prime: 2, superI: 3, superII: 4, match: 'match', high: 'high' };
  function resolveCast(role, lvl, L, rank, cast) {
    if (cast == null || cast === 'match') return matchRank(role, lvl, L, rank);
    if (cast === 'high') return role === 'super' ? (superRank(L) == null ? null : 3 + superRank(L)) : Math.min(reachedRank(L), 2);
    if (typeof cast === 'string' && CAST_NAME[cast] != null && CAST_NAME[cast] !== 'match' && CAST_NAME[cast] !== 'high') return CAST_NAME[cast];
    return cast;
  }
  function isMatched(role, lvl, L, rank, cast) { const used = resolveCast(role, lvl, L, rank, cast), want = matchRank(role, lvl, L, rank); return used != null && want != null && used === want; }
  // burn multiplier. Discount only in a MATCHED circle, and only when that band is below her top unlocked band. A higher circle always returns 1 (full burn).
  function burnMul(role, lvl, L, rank, cast) {
    const B = C.BURN, u = units(role, lvl, L, rank), sr = spellCircleRank(role, lvl, L, rank); if (u == null || sr == null) return 1;
    const used = resolveCast(role, lvl, L, rank, cast); if (used == null) return 1;
    if (used !== matchRank(role, lvl, L, rank)) return 1;
    const tr = reachedRank(L);
    if (B.APPLY === 'all') { /* unused in v8 */ }
    const steps = Math.max(0, tr - sr);
    const raw = 1 - B.PER_STEP * steps;
    const want = sustainAt(role, lvl, L, rank);
    const floor = want == null ? 0 : portCum(want - 1) + B.MARGIN * u;
    return Math.max(raw, floor / u, 0);
  }
  // duration quality follows the brew tier of the circle she casts (Chalk / Bound / Prime; Super caps at Prime). Default `high` = her highest brew circle (the longer-potion path).
  function qualitySteps(recipeLvl, L, cast) {
    const need = brewRank(recipeLvl);
    let used;
    if (cast == null || cast === 'high') used = Math.min(Math.max(brewRank(L), need), 2);
    else if (cast === 'match') used = need;
    else { const r = resolveCast('craft', recipeLvl, L, null, cast); used = Math.min(Math.max(r, need), 2); }
    return Math.max(0, used - need);
  }
  function qualityName(recipeLvl, L, cast) { const s = qualitySteps(recipeLvl, L, cast), N = C.QUALITY.NAMES; return N[Math.min(s, N.length - 1)]; }
  function durationMul(recipeLvl, L, cast) { const s = qualitySteps(recipeLvl, L, cast), M = C.QUALITY.MUL; return M[Math.min(s, M.length - 1)]; }
  function durationMin(baseMin, recipeLvl, L, cast) { return Math.min(baseMin * durationMul(recipeLvl, L, cast), C.QUALITY.MAX_MIN); }
  function drain(role, lvl, L, rank, cast) { const u = units(role, lvl, L, rank); if (u == null) return null; return u * burnMul(role, lvl, L, rank, cast) * potency(role === 'super' ? L : lvl); }
  const circle = (role, lvl, L, rank, cast) => ({ role, lvl: role === 'super' ? L : lvl, drain: drain(role, lvl, L, rank, cast), cast: resolveCast(role, lvl, L, rank, cast) });
  function sumU(running) { const best = {}; for (const p of running) { const a = R.ACT_W[p.kind] == null ? 1 : R.ACT_W[p.kind]; best[p.port] = Math.max(best[p.port] || 0, a); } let u = 0; for (const id of Object.keys(best)) u += R.PORT_U[id] * best[id]; return u; }
  const refillU = (running) => Math.min(R.MAX_U, Math.max(R.BASE_U, sumU(running)));
  const refill = (L, running) => refillU(running) * potency(L);
  const sumDrain = (cs) => cs.reduce((a, c) => a + c.drain, 0);
  // net LUM/min with the stacking rule
  function net(L, running, cs) {
    const rf = refill(L, running); if (!cs.length) return rf;
    const d = cs.map((c) => c.drain).sort((a, b) => b - a); if (d.length === 1) return rf - d[0];
    return Math.min(0, rf - d[0]) - C.STACK.STRAIN * d.slice(1).reduce((a, b) => a + b, 0);
  }
  const tte = (L, running, cs, lum) => { const n = net(L, running, cs); return n >= -1e-9 ? Infinity : (lum == null ? cap(L) : lum) / -n; };
  const canLight = (lum, dr) => dr != null && lum >= C.IGNITE_MIN * dr;
  const summon = (cs, c) => cs.filter((q) => q.role !== c.role).concat([c]);
  const teleportCost = (kind, L) => (kind === 'place' ? C.TELEPORT.PLACE_U : C.TELEPORT.RECALL_U) * potency(L);
  // XP
  const interp = (T, L) => { if (L <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (L <= T[i][0]) { const [a, x] = T[i - 1], [b, y] = T[i]; return x * Math.pow(y / x, (L - a) / (b - a)); } const [a, x] = T[T.length - 2], [b, y] = T[T.length - 1]; return y * Math.pow(y / x, (L - b) / (b - a)); };
  const refXph = (L) => interp(X.REF_XPH, L);
  const xpPerLum = (l) => X.BURN_SHARE * refXph(l) / (60 * potency(l));
  const burnXpMin = (cs) => cs.reduce((a, c) => a + c.drain * xpPerLum(c.lvl), 0);   // STRAIN pays nothing
  const band = (l) => { let x = X.BANDS[0][1]; for (const [lv, b] of X.BANDS) if (lv <= l) x = b; return x; };
  const itemXp = (kind, l) => Math.round(band(l) * (X.ITEM_K[kind] || 1));
  const craftS = (l) => Math.max(X.CRAFT_S.FLOOR, X.CRAFT_S.BASE * (1 - X.CRAFT_S.PER_LEVEL * (Math.max(1, l) - 1)));
  // advance by `minutes`, exact: returns { lum, circles, dropAt (minutes, or null), xp }. At 0 with net < 0 every circle drops (COLLAPSE 'all'; anchors are not circles)
  function advance(st, minutes, L, running) {
    const capL = cap(L); let lum = Math.min(st.lum, capL), cs = st.circles.slice(), xp = 0, dropAt = null;
    const n = net(L, running, cs);
    if (!cs.length || n >= -1e-9) { lum = Math.min(capL, lum + n * minutes); xp = burnXpMin(cs) * minutes; return { lum: Math.max(0, lum), circles: cs, dropAt, xp }; }
    const tE = lum / -n;
    if (tE >= minutes) { lum += n * minutes; xp = burnXpMin(cs) * minutes; return { lum: Math.max(0, lum), circles: cs, dropAt, xp }; }
    xp = burnXpMin(cs) * tE; dropAt = tE; cs = []; lum = Math.min(capL, refill(L, running) * (minutes - tE));
    return { lum, circles: cs, dropAt, xp };
  }
  // away: circles DRAIN (Dominic). min(hours, CAP_H). opt.circlesDrain=false = the v4 pause rule, for comparison only
  function away(st, L, running, hours, opt) {
    const m = Math.min(Math.max(0, hours), C.AWAY.CAP_H) * 60 * C.AWAY.PORTS_EFF, drainOn = opt && opt.circlesDrain != null ? opt.circlesDrain : C.AWAY.CIRCLES_DRAIN;
    if (drainOn) return advance(st, m, L, running);
    const r = advance({ lum: st.lum, circles: [] }, m, L, running); return { lum: r.lum, circles: st.circles.slice(), dropAt: null, xp: 0 };
  }
  // Lumen food
  const foodRow = (tier) => { let r = 1; for (const k of Object.keys(F.BOND).map(Number).sort((a, b) => a - b)) if (k <= tier) r = k; return r; };
  const foodLum = (tier, rarity, n) => F.K * F.BOND[foodRow(tier)][['common', 'rare', 'super'].indexOf(rarity)] * (n || 1); // LUM in one Lumen food made from n cooked food
  const eat = (L, lum, v) => (!F.NO_OVERFLOW || lum + v <= cap(L) ? lum + v : null); // null = refused (would overflow)
  return { capRaw, cap, potency, tierOf, superRank, units, sustainAt, portCum, brewRank, spellRank, spellBandName, bandName, reachedRank, spellCircleRank, circleRank, matchRank, resolveCast, isMatched, burnMul, qualitySteps, qualityName, durationMul, durationMin, drain, circle, sumU, refillU, refill, sumDrain, net, tte, canLight, summon, teleportCost, refXph, xpPerLum, burnXpMin, band, itemXp, craftS, advance, away, foodRow, foodLum, eat };
})();
if (typeof module !== 'undefined') module.exports = { ALCHEMY_UPKEEP_CFG, AlchemyUpkeep };
