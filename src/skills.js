/* Mining and Smithing: one shared XP curve, no max level (Lv 300 is the practical ceiling).
   Numbers follow /workspace/mining_design/v7.py. Post-120 growth is LOCKED at 3% (Dominic, 2026-11-23: x1.5 tiers + 3% is "the perfect balance", about 3.5 years 120->300). */
const Skills = (() => {
  const SKILL_XP_SCALE = 5.55;
  // LOCKED (Dominic, 2026-11-23): each level past 120 costs 3% more than the previous.
  const SKILL_POST_120_GROWTH = 1.03;
  const SKILL_SHOW_CEILING = 300;
  const LEVEL_SPEED_K = 0.005; // ore/h × (1 + K × levels above that ore's unlock), uncapped
  const DRILL_RATE_DIV = 3; // each drill mines (and earns XP) at 1/3 of the character on the same ore
  const SWING_S = 1.7, ON_TASK = 0.85, SWING_BONUS = 0.15, YIELD_PER_TIER = 0.02;
  const SKILL_XP_MAX = Number.MAX_SAFE_INTEGER;
  // Slot 1 (Mining 5) is also tied to Tess's drill quest if a quest system exists; there is none, so it is just the level.
  const DRILL_SLOT_LEVELS = [5, 10, 20, 35, 50, 65, 75, 85, 90];
  const NAMES = { mining: 'Mining', smithing: 'Smithing', tethercraft: 'Tethercraft', combat: 'Combat', fishing: typeof FISHING_CFG !== 'undefined' ? FISHING_CFG.NAME : 'Fly Fishing', cooking: typeof COOKING_CFG !== 'undefined' ? COOKING_CFG.NAME : 'Cooking', alchemy: typeof ALCHEMY_CFG !== 'undefined' ? ALCHEMY_CFG.NAME : 'Alchemy' };
  const ALC_ON = typeof ALCHEMY_CFG !== 'undefined' && typeof ALCHEMY_RECIPES !== 'undefined'; // (7 Dec) the Alchemy skill: numbers in ALCHEMY_CFG / ALCHEMY_UPKEEP_CFG / ALCHEMY_RECIPES, logic in src/alchemy.js
  const COOK_ON = typeof COOKING_CFG !== 'undefined' && typeof FISHING_CFG !== 'undefined'; // (6 Dec) the Cooking skill: numbers in COOKING_CFG (src/cooking_data.js), logic in src/cooking.js
  const FISH_ON = typeof FISHING_CFG !== 'undefined'; // (Dominic 4 Dec) the Fishing skill: numbers in FISHING_CFG (src/fishing_data.js), logic in src/fishing.js
  // (t695s, Dominic) the skill book's fourth row: Combat. Its XP lives in S.combat.xp (src/combat.js) on this same curve, Lv 1-300; it is not one of SKILL_KEYS (mining XP awards never touch it).
  const MILL_ON = TETHER_MILL_SHELF.ENABLED; // (Dominic 4 Dec) the Tethercraft skill is on the shelf with the Tether Mill (src/tether_shelf.js)
  const BOOK_KEYS = (MILL_ON ? ['mining', 'smithing', 'tethercraft', 'combat'] : ['mining', 'smithing', 'combat']).concat(FISH_ON && FISHING_CFG.BOOK_ROW ? ['fishing'] : []).concat(COOK_ON && COOKING_CFG.BOOK_ROW ? ['cooking'] : []).concat(ALC_ON && ALCHEMY_CFG.BOOK_ROW ? ['alchemy'] : []), /* (the Fishing row waits for Art's icon: FISHING_CFG.BOOK_ROW) */ COMBAT_MAX = 300, COMBAT_TICK = 3; // +1 Strength & +1 Defense every COMBAT_TICK levels (combat.js)

  const ORES = {
    copper: { name: 'Copper', unlock: 1, xp: 10, yield: 0.35 },
    tin: { name: 'Tin', unlock: 1, xp: 10, yield: 0.35 },
    coal: { name: 'Coal', unlock: 10, xp: 18, yield: 0.28 },
    iron: { name: 'Iron', unlock: 20, xp: 25, yield: 0.24 },
    gold: { name: 'Gold', unlock: 35, xp: 45, yield: 0.17 },
    mithril: { name: 'Mithril', unlock: 50, xp: 80, yield: 0.12 },
    runite: { name: 'Runite', unlock: 65, xp: 125, yield: 0.08 },
    lumenite: { name: 'Lumenite', unlock: 95, xp: 180, yield: 0.055 },
    onyx: { name: 'Ember Onyx', unlock: 120, xp: 350, yield: 0.035 }
  };
  // Best-ore search matches v7.py (Tin shares Copper's numbers and is omitted there).
  const ORE_ORDER = ['copper', 'coal', 'iron', 'gold', 'mithril', 'runite', 'lumenite', 'onyx'];
  // (Dominic t624u) ONE Smithing unlock table per grade: that grade's bar (furnace) and its pickaxe (anvil) unlock at the same level, all the way up.
  const SMITH_LEVELS = { bronze: 1, iron: 20, steel: 25, gold: 40, mithril: 55, rune: 70, lumen: 100, onyx: 125 }, BAR_LEVELS = SMITH_LEVELS;
  const smithLevel = (g) => SMITH_LEVELS[g] || 1;
  const SMELT_XP = { bronze: 12, iron: 30, steel: 55, gold: 135, mithril: 370, rune: 870, lumen: 1995, onyx: 6075 };
  const ANVIL_XP = { bronze: 18, iron: 45, steel: 80, gold: 205, mithril: 555, rune: 1310, lumen: 2990, onyx: 9110 };
  // Tethercraft (Dominic): the Tether Mill rolls ingots into braid spools / Wren's Tethers; hard unlock levels per grade (same curve as Mining & Smithing)
  const TETHER_LEVELS = [1, 20, 25, 40, 55, 70, 100, 125];
  const SKILL_KEYS = (MILL_ON ? ['mining', 'smithing', 'tethercraft'] : ['mining', 'smithing']).concat(FISH_ON ? ['fishing'] : []).concat(COOK_ON ? ['cooking'] : []).concat(ALC_ON ? ['alchemy'] : []);
  const TOOL_OFFSETS = { tlink: 0, climb: 2, pick: 0, bit: 5, rod: 0 }; // make level = bar + offset (t624u: a pickaxe at its bar's level, SMITH_LEVELS)
  const PICK_USE_LEVELS = [1, 10, 20, 35, 50, 65, 95, 120]; // Mining level to use a pick/bit of that tier (table only; current gating is unchanged)
  const BIT_KEYS = ['bronze', 'iron', 'steel', 'gold', 'mithril', 'rune', 'lumen', 'onyx'];

  function clampXp(x) { if (typeof x !== 'number' || !isFinite(x) || x < 0) return 0; return x > SKILL_XP_MAX ? SKILL_XP_MAX : x; }

  // Total XP needed to reach level L (level 1 is 0). L ≤ 120 uses the 5.55× curve; past 120 uses SKILL_POST_120_GROWTH.
  function xpToReach(L) {
    L = +L;
    if (!(L > 1) || !isFinite(L)) return 0;
    const T = (lv) => SKILL_XP_SCALE * (1200 * (Math.pow(1.1, lv - 1) - 1) + 180 * (lv - 1));
    if (L <= 120) return T(L);
    const D = T(120) - T(119), G = SKILL_POST_120_GROWTH, n = L - 120;
    if (G === 1) return T(120) + D * n;
    // log-safe: if G^n would overflow, clamp (the 3% placeholder stays inside MAX_SAFE_INTEGER past 300)
    const ln = n * Math.log(G);
    if (!isFinite(ln) || ln > 700) return SKILL_XP_MAX;
    const add = D * G * (Math.exp(ln) - 1) / (G - 1);
    return clampXp(T(120) + add);
  }
  function xpForLevel(L) { // cost to go from L to L+1
    if (L < 1) return xpToReach(2);
    return clampXp(xpToReach(L + 1) - xpToReach(L));
  }
  function levelFromXp(xp) {
    xp = clampXp(xp);
    if (xp < xpToReach(2)) return 1;
    // no max level: binary search up to a range that still fits in a safe number
    let lo = 1, hi = 2;
    while (hi < 1e6 && xpToReach(hi) <= xp) { lo = hi; hi = Math.min(hi * 2, lo + 1e5); if (xpToReach(hi) >= SKILL_XP_MAX && xp >= SKILL_XP_MAX) return hi; }
    while (lo + 1 < hi) { const mid = (lo + hi) >> 1; if (xpToReach(mid) <= xp) lo = mid; else hi = mid; }
    return lo;
  }

  function migrate(s) {
    s = s || (typeof S !== 'undefined' ? S : null);
    if (!s) return s;
    // the earlier build kept a tier per kind (S.pickTiers): each becomes one tiered pickaxe of that kind at that tier (backpack, or the vault if the backpack is full)
    if (s.pickTiers && typeof s.pickTiers === 'object') { s.tpicks = s.tpicks || {}; const b = s.backpack || (s.backpack = {}); for (const k of BIT_KEYS) { const n = Math.min(PICK_TIER_MAX, Math.floor(s.pickTiers[k] || 0)); if (n <= 0) continue;
        s.tpicks[k] = n; if (Object.keys(b).filter((q) => b[q] > 0).length < 20 || b['tool:tpick_' + k]) b['tool:tpick_' + k] = 1; else { const v = s.ledgeVault || (s.ledgeVault = {}); (v.gear || (v.gear = {}))['tpick_' + k] = 1; }
        if (s.pickGrade === k) s.pickEqT = k; } delete s.pickTiers; }
    if (!s.skills || typeof s.skills !== 'object') s.skills = MILL_ON ? { mining: 0, smithing: 0, tethercraft: 0 } : { mining: 0, smithing: 0 };
    s.skills.mining = clampXp(s.skills.mining);
    s.skills.smithing = clampXp(s.skills.smithing);
    if (FISH_ON) s.skills.fishing = clampXp(s.skills.fishing); /* (a save from before Fishing starts at 0 XP) */
    if (COOK_ON) s.skills.cooking = clampXp(s.skills.cooking); /* (a save from before Cooking starts at 0 XP) */
    if (ALC_ON) s.skills.alchemy = clampXp(s.skills.alchemy); /* (a save from before Alchemy starts at 0 XP) */
    if (MILL_ON) s.skills.tethercraft = clampXp(s.skills.tethercraft); else if (s.skills.tethercraft !== undefined && typeof TetherShelf !== 'undefined') TetherShelf.stashMill(); /* (shelved: its XP moves to S.shelved.tetherMill) */
    return s;
  }
  function xpOf(skill) { if (skill === 'combat') return (typeof S !== 'undefined' && S && S.combat && clampXp(+S.combat.xp || 0)) || 0; migrate(); return (typeof S !== 'undefined' && S && S.skills && S.skills[skill]) || 0; }
  function level(skill) { const L = levelFromXp(xpOf(skill)); return skill === 'combat' ? Math.min(COMBAT_MAX, L) : L; }
  function addXp(skill, amount) {
    migrate();
    if (!S.skills || SKILL_KEYS.indexOf(skill) < 0) return 0;
    const n = clampXp(Number(amount) || 0); if (n <= 0) return level(skill);
    const before = level(skill);
    S.skills[skill] = clampXp(S.skills[skill] + n);
    const after = level(skill);
    if (after > before && typeof toast === 'function') {
      let tail = '';
      if (skill === 'tethercraft') TETHER_LEVELS.forEach((lv, i) => { if (lv > before && lv <= after) tail = ' · ' + (BAR_NAMES[BIT_KEYS[i]] || BIT_KEYS[i]) + ' unlocked'; });
      if (skill === 'fishing') { const u = fishUnlocks(before, after); if (u.length) tail = ' · ' + u.slice(0, 3).map((e) => e.name).join(', ') + (u.length > 3 ? ' +' + (u.length - 3) : '') + ' unlocked'; }
      toast((skill === 'mining' ? '⛏ ' : skill === 'smithing' ? '⚒️ ' : skill === 'fishing' ? '🎣 ' : skill === 'cooking' ? '🍲 ' : skill === 'alchemy' ? '⚗️ ' : '🪢 ') + NAMES[skill] + ' level ' + after + tail);
    }
    return after;
  }

  function oreOf(id) { return ORES[id] || null; }
  function oreUnlock(id) { return (ORES[id] && ORES[id].unlock) || 1; }
  function oreXp(id) { return (ORES[id] && ORES[id].xp) || 0; }
  function yieldChance(id, pickTier) { const o = ORES[id]; if (!o) return 0; const t = Math.max(0, pickTier || 0); return o.yield + YIELD_PER_TIER * t; }
  // levels above unlock; no penalty below (hard vs soft gates are unchanged — this is only the speed bonus).
  function levelSpeedBonus(miningLevel, unlock) { return 1 + LEVEL_SPEED_K * Math.max(0, (miningLevel || 1) - (unlock || 1)); }
  function swingBonus(pickTier) { const t = Math.max(0, pickTier || 0); return 1 + SWING_BONUS * t / 7; }
  // Official character ore/h (v7 act() on one ore): swing × on-task × yield × level bonus. Used by drills and pacing.
  function characterOrePerHour(oreId, pickTier, miningLevel, opt) {
    const o = ORES[oreId]; if (!o) return 0;
    const onTask = opt && opt.onTask != null ? opt.onTask : ON_TASK;
    const L = miningLevel == null ? 1 : miningLevel;
    return (3600 / SWING_S) * swingBonus(pickTier) * onTask * yieldChance(oreId, pickTier) * levelSpeedBonus(L, o.unlock) * ((opt && opt.upg) || 1); // opt.upg: Theus' pickaxe tier multiplier (character pickaxe only; drills never pass it)
  }
  // ---- Theus' pickaxe tiers (Dominic: on the item): one tiered pickaxe per kind (Craft 'tool:tpick_<kind>', its tier S.tpicks[kind] while it exists; none = T0); tier N multiplies its mining rate by 1.5^N;
  //      the step to tier N costs 20 x 2^(N-1) pickaxes of the same kind (20, 40 ... 10240), consumed
  const PICK_TIER_MAX = 10;
  const pickUpgCost = (n) => (n >= 1 && n <= PICK_TIER_MAX ? 20 * Math.pow(2, n - 1) : 0);
  function pickUpgTier(kind) { return typeof Craft !== 'undefined' && Craft.pickTier ? Craft.pickTier(kind) : 0; }
  // (Dominic: +50% per tier) tier N = x1.5^N (T10 ~x57.7); labels show one decimal where not whole (x1.5, x2.3, x3.4 ...)
  const PICK_TIER_STEP = 1.5, tierMult = (t) => Math.pow(PICK_TIER_STEP, Math.max(0, t || 0));
  const multLabel = (m) => 'x' + (Math.abs(m - Math.round(m)) < 1e-9 ? String(Math.round(m)) : m.toFixed(1));
  const pickUpgMult = (kind) => tierMult(pickUpgTier(kind));
  function equippedPickMult() { return typeof Craft !== 'undefined' && Craft.equippedPickTierN ? tierMult(Craft.equippedPickTierN()) : 1; } // the pickaxe in her hand: its own tier (plain = T0)
  // the character's real ore/h with the equipped pickaxe (its tier multiplier included)
  function equippedOrePerHour(oreId, miningLevel) { return characterOrePerHour(oreId, equippedPickTier(), miningLevel == null ? level('mining') : miningLevel, { upg: equippedPickMult() }); }
  // ore from one landed swing: the yield chance x the multiplier, the fraction rolled (so x1 is the old one-or-none)
  function oreFromStrike(chance, mult, rnd) { const e = Math.max(0, chance) * Math.max(1, mult || 1), n = Math.floor(e); return n + ((rnd == null ? Math.random() : rnd) < e - n ? 1 : 0); }
  function drillOrePerHour(oreId, bitTier, miningLevel, opt) { return characterOrePerHour(oreId, bitTier, miningLevel, opt) / DRILL_RATE_DIV; }
  // Full character XP/h, active or AFK — there is no idle throttle and no input timeout.
  function characterXpPerHour(oreId, pickTier, miningLevel, opt) {
    return characterOrePerHour(oreId, pickTier, miningLevel, opt) * oreXp(oreId);
  }
  function drillXpPerHour(oreId, bitTier, miningLevel, opt) { return characterXpPerHour(oreId, bitTier, miningLevel, opt) / DRILL_RATE_DIV; }

  function bestPickTier(miningLevel) {
    let t = 0; for (let i = 0; i < ORE_ORDER.length; i++) if ((ORES[ORE_ORDER[i]].unlock) <= miningLevel) t = i; return t;
  }
  function bestAct(miningLevel) {
    const t = bestPickTier(miningLevel);
    let best = null;
    for (const id of ORE_ORDER) {
      if (ORES[id].unlock > miningLevel) continue;
      const oreH = characterOrePerHour(id, t, miningLevel), xpH = oreH * ORES[id].xp;
      if (!best || xpH > best.xpH) best = { id, oreH, xpH };
    }
    return best || { id: 'copper', oreH: 0, xpH: 0 };
  }
  function tessDrillQuestDone() {
    if (typeof Quests !== 'undefined' && Quests && typeof Quests.tessDrillDone === 'function') return !!Quests.tessDrillDone();
    return true;
  }
  function slotsUnlocked(miningLevel) {
    if (miningLevel == null) miningLevel = level('mining');
    let n = 0;
    for (let i = 0; i < DRILL_SLOT_LEVELS.length; i++) {
      if (miningLevel < DRILL_SLOT_LEVELS[i]) break;
      if (i === 0 && !tessDrillQuestDone()) continue;
      n++;
    }
    return n;
  }
  function nextSlotLevel(miningLevel) {
    if (miningLevel == null) miningLevel = level('mining');
    const have = slotsUnlocked(miningLevel);
    return have >= DRILL_SLOT_LEVELS.length ? null : DRILL_SLOT_LEVELS[have];
  }
  // bit coal/h by tier (Bronze→Ember Onyx). Prefer live Explore.BITS so the table cannot drift.
  const BIT_BURN = [2, 4, 7, 12, 20, 32, 50, 80];
  function bitBurn(t) {
    t = Math.max(0, t | 0);
    if (typeof Explore !== 'undefined' && Explore.BITS && Explore.BITS[t] && Explore.BITS[t].burn != null) return Explore.BITS[t].burn;
    return BIT_BURN[t] || 0;
  }
  // v7 hours() on the decided slot table: time from a new character at max rate (character + all unlocked drills).
  // opt.coal: drills self-fuel (v8) — some drill time is spent on coal. Ember Onyx is then about 96 days at K=5.55.
  function hoursToLevel(target, opt) {
    const useCoal = !!(opt && opt.coal);
    const f = (L) => {
      const a = bestAct(L), n = slotsUnlocked(L);
      if (!useCoal || L < 10 || n === 0) return a.xpH * (1 + n / DRILL_RATE_DIV);
      const t = bestPickTier(L);
      let bc = 0, bestNet = -Infinity;
      for (let c = 0; c <= t; c++) { const net = drillOrePerHour('coal', c, L) - bitBurn(c); if (net > bestNet) { bestNet = net; bc = c; } }
      const net = drillOrePerHour('coal', bc, L) - bitBurn(bc), nc = n * bitBurn(t) / (net + bitBurn(t)), no = n - nc;
      return a.xpH + no * (a.xpH / DRILL_RATE_DIV) + nc * drillOrePerHour('coal', bc, L) * ORES.coal.xp;
    };
    let h = 0; const to = Math.max(1, target || 1);
    for (let L = 1; L < to; L++) { const r = f(L); if (r > 0) h += xpForLevel(L) / r; }
    return h;
  }

  function bitTier(k) { const i = BIT_KEYS.indexOf(k); return i < 0 ? 0 : i; }
  function pickTierFromGrade(grade) {
    if (grade === 'stick' || grade == null) return 0; // stickaxe: same swing as bronze in char3d (tier < 1 → 0)
    const i = BIT_KEYS.indexOf(grade); return i < 0 ? 0 : i;
  }
  // ore reach (Dominic): a pickaxe mines every ore at or below its grade plus exactly one ore above it (plain and tiered alike; drills / tethers keep their own rules).
  // Ore order: Copper/Tin, Coal, Iron, Gold, Mithril, Runite, Lumenite, Ember Onyx. The Stickaxe (not a graded pickaxe) mines Copper/Tin plus Coal.
  const ORE_RANK = { copper: 0, tin: 0, coal: 1, iron: 2, gold: 3, mithril: 4, runite: 5, lumenite: 6, onyx: 7 };
  const PICK_RANK = { bronze: 0, iron: 2, steel: 2, gold: 3, mithril: 4, rune: 5, lumen: 6, onyx: 7 };
  function pickReachRank(grade) { const r = PICK_RANK[grade]; return r == null ? 1 : Math.min(7, r + 1); } // (Dominic: the Stickaxe mines Copper/Tin plus Coal)
  function pickReaches(grade, oreId) { const o = ORE_RANK[oreId]; return o != null && o <= pickReachRank(grade); }
  function oreReachBest(grade) { const r = pickReachRank(grade); return ORE_ORDER.filter((id) => ORE_RANK[id] <= r).pop() || 'copper'; } // the best (highest) ore that pickaxe reaches
  const oreName = (id) => (ORES[id] ? ORES[id].name : id);
  function equippedPickTier() { return pickTierFromGrade(typeof S !== 'undefined' && S && S.pickGrade); }

  // ---- Fishing (FISHING_CFG): XP per catch and the unlock list. XP = base x (1 + k x t^pow), base = the XP band at the fish's level x its rarity (Art v2)
  const FISH_ROW = {}; if (FISH_ON) for (const r of FISHING_CFG.FISH) FISH_ROW[r[0]] = { id: r[0], site: r[1], rarity: r[2], level: r[3], to: r[4] };
  const fishName = (id) => (typeof FISH_FOOD !== 'undefined' && FISH_FOOD.FISH ? ((FISH_FOOD.FISH.find((r) => r[0] === id) || [])[1] || id) : id);
  function fishBand(L) { let x = 0; if (FISH_ON) for (const [lv, b] of FISHING_CFG.XP_BANDS) if (lv <= L) x = b; return x; }
  function fishBase(id) { const f = FISH_ROW[id]; return f ? fishBand(f.level) * (FISHING_CFG.RARITY_XP[f.rarity] || 1) : 0; }
  function fishXp(id, t) { const b = fishBase(id), Z = FISH_ON ? FISHING_CFG.XP_SIZE : { k: 0, pow: 1 }; t = Math.max(0, Math.min(1, +t || 0)); return b * (1 + Z.k * Math.pow(t, Z.pow)); }
  // a catch { sp, t } or a stack { sp, t, n, xp } (xp = the summed exact XP of a grouped stack); a list of them pays in ONE addXp. Returns the XP paid (whole)
  // Cooking (COOKING_CFG): the level gate is the fish's own Fishing level; XP per cook = that fish's Fishing XP at its rarity (base band x rarity, no size bonus)
  const cookGate = (id) => (FISH_ROW[id] ? FISH_ROW[id].level : 1);
  const cookXp = (id, rarity) => { const f = FISH_ROW[id]; if (!COOK_ON || !f) return 0; return Math.round(fishBand(f.level) * (FISHING_CFG.RARITY_XP[rarity || f.rarity] || 1) * COOKING_CFG.XP.MULT); };
  // the Cooking unlock list: each fish, at its Fishing level, shown with its dish's icon (food:lv<tier>, the highest tier art at or below it)
  const dishIcon = (id) => { let n = 1; if (typeof FishFood !== 'undefined' && typeof FISH_FOOD !== 'undefined') { const t = FishFood.tierOf(id); for (const r of FISH_FOOD.TIERS) if (r.icon != null && r.lv <= t) n = r.icon; } return 'food:lv' + n; };
  const cookEntries = () => fishEntries().filter((e) => e.kind === 'fish').map((e) => Object.assign({}, e, { id: dishIcon(e.id.slice(5)) }));
  function awardFish(f) { if (!FISH_ON || !f) return 0; const L = Array.isArray(f) ? f : [f]; let x = 0;
    for (const q of L) { if (!q || !FISH_ROW[q.sp]) continue; x += q.xp != null ? Math.max(0, +q.xp || 0) : fishXp(q.sp, q.t) * Math.max(1, q.n || 1); }
    x = Math.round(x); if (x > 0) addXp('fishing', x); return x; }
  function fishEntries() { const E = []; if (!FISH_ON) return E; const C = FISHING_CFG;
    for (const r of C.FISH) E.push({ level: r[3], kind: 'fish', name: fishName(r[0]), id: 'fish:' + r[0] });
    for (const k in C.SITES) E.push({ level: C.SITES[k].need, kind: 'site', name: C.SITES[k].name, id: 'site:' + k });
    for (const r of C.LURES) E.push({ level: r[2], kind: 'lure', name: r[1], id: 'lure:' + r[0] });
    for (const g in C.ROD_NEED) { const n = typeof ROD_CFG !== 'undefined' && ROD_CFG.GRADES && ROD_CFG.GRADES[g] ? ROD_CFG.GRADES[g].need : C.ROD_NEED[g]; E.push({ level: n || 1, kind: 'use', name: (g === 'twig' ? 'Twig' : (BAR_NAMES[g] || g)) + ' rod', id: 'tool:rod_' + g }); }
    return E; }
  const fishUnlocks = (a, b) => fishEntries().filter((e) => e.level > a && e.level <= b && e.kind !== 'use').sort((x, y) => x.level - y.level || TYPE_ORDER[x.kind] - TYPE_ORDER[y.kind]);

  function awardMine(oreId, n) { n = n || 0; if (n <= 0) return; addXp('mining', oreXp(oreId) * n); }
  function awardCraft(r, count) {
    if (!r || !count) return;
    const out = r.out || '', bar = out.indexOf('ingot:') === 0 ? out.slice(6) : null;
    if (bar && SMELT_XP[bar] != null) { addXp('smithing', SMELT_XP[bar] * count); return; }
    // anvil: XP = ingots used × anvil XP per ingot of that bar
    let xp = 0;
    if (r.in) for (const k in r.in) if (k.indexOf('ingot:') === 0) { const b = k.slice(6); if (ANVIL_XP[b] != null) xp += ANVIL_XP[b] * r.in[k]; }
    if (xp) addXp('smithing', xp * count);
  }

  // Tether Mill: Tethercraft XP per finished Ledge Tether braid spool (Craft.MILL xp = anvil XP x 10.844); never Smithing
  function awardMill(tab, grade, count) {
    if (!MILL_ON) return 0; /* (the mill is on the shelf) */
    const T = typeof Craft !== 'undefined' && Craft.MILL && Craft.MILL[grade]; if (!T || !(count > 0)) return 0;
    if (tab === 'climb') return 0; /* (Dominic) no climbing tethers at the mill: only Ledge Tether braid spools pay Tethercraft */ const xp = T.xp * count; addXp('tethercraft', xp); return xp;
  }

  function fmtXp(n) {
    n = Math.floor(clampXp(n) + 1e-9);
    if (n >= 1e12) return (n / 1e12).toFixed(1) + 'T';
    if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
    if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e4) return (n / 1e3).toFixed(1) + 'k';
    return String(n);
  }
  function skillLine(skill) {
    const L = level(skill), xp = xpOf(skill), a = xpToReach(L), b = xpToReach(L + 1);
    if (L >= SKILL_SHOW_CEILING) return NAMES[skill] + ' ' + SKILL_SHOW_CEILING + ' · MAX · ' + fmtXp(xp) + ' XP'; // at the cap: no 'to Lv 301'
    return NAMES[skill] + ' ' + L + ' · ' + fmtXp(xp - a) + ' / ' + fmtXp(b - a) + ' XP';
  }
  function uiLine() { return skillLine('mining') + ' · ' + skillLine('smithing'); }

  function hopperHours(oreId, bitTier, miningLevel) {
    const r = drillOrePerHour(oreId, bitTier, miningLevel); return r > 0 ? 300 / r : Infinity;
  }

  const BAR_NAMES = { bronze: 'Bronze', iron: 'Iron', steel: 'Steel', gold: 'Gold', mithril: 'Mithril', rune: 'Rune', lumen: 'Lumen', onyx: 'Ember Onyx' };
  const UNLOCK_ORES = ['copper', 'tin', 'coal', 'iron', 'gold', 'mithril', 'runite', 'lumenite', 'onyx'];
  const SKILL_ICONS = { cooking: COOK_ON ? COOKING_CFG.ICON : 'food:lv1', mining: 'tool:pick_mithril', smithing: 'ingot:steel', tethercraft: 'tether:mithril', combat: 'skill:combat', fishing: FISH_ON ? FISHING_CFG.ICON : 'skill:fishing', alchemy: ALC_ON ? ALCHEMY_CFG.ICON : 'skill:alchemy' }; // (combat / fly fishing / cooking: Art's standalone skill icons, skills_screen_v2)
  const COMBAT_SWORD = 'skill:combat_sword'; // (a steel sword thumbnail for the Strength & Defense rows)
  const itemSrc = (id) => (typeof SKILL_SCREEN_CFG !== 'undefined' ? SKILL_SCREEN_CFG.itemSrc(id) : (id ? 'assets/ui/items/' + String(id).replace(/:/g, '__') + '.png' : 'assets/ui/items/map_drill.png'));
  const iconImg = (skill, cls) => { const src = itemSrc(SKILL_ICONS[skill]); return src ? `<img class="${cls || ''}" src="${src}" alt="" draggable="false">` : ''; };
  const unlockSrc = (u) => (typeof SKILL_SCREEN_CFG !== 'undefined' ? SKILL_SCREEN_CFG.unlockSrc(u) : itemSrc(u && u.id));

  // Alchemy unlocks: every recipe at its level (catalog v3), named as the catalog names it, with Art's icon (id 'alc:<recipe>'); the Super circle and anchor slots are recipes too
  const alcEntries = () => (ALC_ON ? ALCHEMY_RECIPES.filter((r) => r.s !== 'int').map((r) => ({ level: r.l, kind: 'make', name: r.n, id: 'alc:' + r.id })) : []);
  // Soonest unlock above L. Mining: ores + drill slots (ore wins a tie). If the soonest is not an ore, also return the next ore as "then".
  function nextUnlock(skill, L) {
    if (L == null) L = level(skill);
    const cand = [];
    if (skill === 'mining') {
      for (const id of UNLOCK_ORES) { const o = ORES[id]; if (o && o.unlock > L) cand.push({ level: o.unlock, kind: 'ore', name: o.name + ' ore', id: 'ore:' + id }); }
      DRILL_SLOT_LEVELS.forEach((lv, i) => { if (lv > L) cand.push({ level: lv, kind: 'slot', name: 'Drill slot ' + (i + 1), id: null }); });
    } else if (skill === 'combat') {
      const n = (Math.floor(L / COMBAT_TICK) + 1) * COMBAT_TICK; if (n <= COMBAT_MAX) cand.push({ level: n, kind: 'stat', name: '+1 Strength & Defense', id: COMBAT_SWORD });
    } else if (skill === 'fishing') {
      for (const e of fishEntries()) if (e.level > L) cand.push(e);
    } else if (skill === 'cooking') {
      for (const e of cookEntries()) if (e.level > L) cand.push(e);
    } else if (skill === 'alchemy') {
      for (const e of alcEntries()) if (e.level > L) cand.push(e);
    } else if (skill === 'tethercraft') {
      BIT_KEYS.forEach((k, i) => { if (TETHER_LEVELS[i] > L) cand.push({ level: TETHER_LEVELS[i], kind: 'roll', name: (BAR_NAMES[k] || k) + ' braid', id: 'tether:' + k }); });
    } else {
      for (const k in BAR_LEVELS) if (BAR_LEVELS[k] > L) cand.push({ level: BAR_LEVELS[k], kind: 'bar', name: (BAR_NAMES[k] || k) + ' bar', id: 'ingot:' + k });
    }
    cand.sort((a, b) => a.level - b.level || (a.kind === 'ore' ? 0 : 1) - (b.kind === 'ore' ? 0 : 1));
    const next = cand[0] || null, then = (skill === 'mining' && next && next.kind !== 'ore') ? (cand.find((x) => x.kind === 'ore') || null) : null;
    return { next, then };
  }
  function skillState(skill) {
    const L = level(skill), xp = xpOf(skill), a = xpToReach(L), b = xpToReach(L + 1), need = Math.max(0, b - a), into = Math.max(0, xp - a);
    const pct = need > 0 ? Math.round((100 * into) / need) : 100, u = nextUnlock(skill, L);
    if (L >= (skill === 'combat' ? COMBAT_MAX : SKILL_SHOW_CEILING)) return { skill, name: NAMES[skill], icon: SKILL_ICONS[skill], level: SKILL_SHOW_CEILING, max: true, xp, into: 0, need: 0, pct: 100, total: xp, next: u.next, then: u.then }; // the level cap (Lv 300): a full bar, 'Lv 300 · MAX', total XP kept
    return { skill, name: NAMES[skill], icon: SKILL_ICONS[skill], level: L, xp, into, need, pct, total: xp, next: u.next, then: u.then };
  }

  // Detail screen: stand gates and milestone perks are Page proposals, so this list only uses tables already in Skills.
  const TYPE_ORDER = { role: -1, ore: 0, bar: 0, roll: 0, slot: 1, use: 2, make: 2, tree: 0, rule: 1, stat: 2, fish: 0, site: 1, lure: 2 };
  const TYPE_TAG = { role: 'ROLE', ore: 'ORE', bar: 'BAR', roll: 'MILL', slot: 'DRILL SLOT', use: 'TOOL USE', make: 'TOOL MAKE', tree: 'TREE', rule: 'RULE', stat: 'STAT', fish: 'FISH', site: 'SITE', lure: 'LURE' };
  const TOOL_MAKE = [
    { key: 'pick', name: 'pickaxe', icon: (k) => 'tool:pick_' + k },
    { key: 'bit', name: 'drill bit', icon: (k) => 'bit:' + k } // Art's skill_unlock/drill_bit_{grade} (skills_screen_v2); the winch is fixed Iron: no Ledge Tether tool is made
  ];
  const PRIZE = {
    mining: { 95: 'THE LUMENITE WALL', 120: 'EMBER ONYX · MASTER OF THE SEAM' },
    smithing: { 100: 'LUMEN BARS', 125: 'EMBER ONYX BARS · MASTER SMITH' }
  };

  function unlockEntries(skill) {
    const E = [];
    if (skill === 'mining') {
      for (const id of UNLOCK_ORES) { const o = ORES[id]; if (o) E.push({ level: o.unlock, kind: 'ore', name: o.name + ' ore', id: 'ore:' + id }); }
      DRILL_SLOT_LEVELS.forEach((lv, i) => {
        E.push({ level: lv, kind: 'slot', name: 'Drill slot ' + (i + 1) + (i === DRILL_SLOT_LEVELS.length - 1 ? ' · all ' + DRILL_SLOT_LEVELS.length : ''), id: null });
      });
      PICK_USE_LEVELS.forEach((lv, i) => {
        const k = BIT_KEYS[i]; if (!k) return;
        E.push({ level: lv, kind: 'use', name: (BAR_NAMES[k] || k) + ' pick & bit', id: 'tool:pick_' + k });
      });
    } else if (skill === 'combat') { // (SPEC: continuous rules, stated once at Lv 1 - no card per level or per stat tick, no prize titles)
      E.push({ level: 1, kind: 'tree', name: 'Combat (red) skill-tree branch opens', id: SKILL_ICONS.combat });
      E.push({ level: 1, kind: 'rule', name: '+1 HP and 1 skill point each level', id: SKILL_ICONS.combat });
      E.push({ level: 1, kind: 'rule', name: '+1 Strength & Defense every ' + COMBAT_TICK + ' levels', id: COMBAT_SWORD });
      const L = level('combat'), n = (Math.floor(L / COMBAT_TICK) + 1) * COMBAT_TICK; // only the NEXT tick, once
      if (n <= COMBAT_MAX) E.push({ level: n, kind: 'stat', name: '+1 Strength & +1 Defense', id: COMBAT_SWORD });
    } else if (skill === 'fishing') {
      for (const e of fishEntries()) E.push(e);
    } else if (skill === 'cooking') {
      for (const e of cookEntries()) E.push(e);
    } else if (skill === 'alchemy') {
      for (const e of alcEntries()) E.push(e);
    } else if (skill === 'tethercraft') {
      BIT_KEYS.forEach((k, i) => { const tn = BAR_NAMES[k] || k, lv = TETHER_LEVELS[i];
        E.push({ level: lv, kind: 'roll', name: tn + ' braid', id: 'tether:' + k });
      }); // (climbing tethers are no longer rolled: one base tether, looks are skins)
    } else {
      for (const k of BIT_KEYS) {
        const lv = BAR_LEVELS[k]; if (lv == null) continue;
        const tn = BAR_NAMES[k] || k;
        E.push({ level: lv, kind: 'bar', name: tn + ' bar', id: 'ingot:' + k });
        TOOL_MAKE.forEach((t) => {
          const off = TOOL_OFFSETS[t.key]; if (off == null) return;
          const nm = tn + ' ' + t.name;
          E.push({ level: lv + off, kind: 'make', name: nm, id: t.icon(k) });
        });
      }
    }
    if (typeof SKILL_SCREEN_CFG !== 'undefined' && SKILL_SCREEN_CFG.ROLES) {
      for (const r of SKILL_SCREEN_CFG.ROLES) {
        if (r.skill !== skill) continue;
        const id = r.id || null;
        const icon = r.icon || (id && SKILL_SCREEN_CFG.roleIcon ? SKILL_SCREEN_CFG.roleIcon(id) : null);
        E.push({ level: r.level, kind: r.kind || 'role', name: r.name, id, icon });
      }
    }
    E.sort((a, b) => a.level - b.level || (TYPE_ORDER[a.kind] - TYPE_ORDER[b.kind]) || a.name.localeCompare(b.name));
    return E;
  }
  function groupedUnlocks(skill) {
    const g = [];
    let cur = null;
    for (const e of unlockEntries(skill)) {
      if (!cur || cur.level !== e.level) { cur = { level: e.level, entries: [] }; g.push(cur); }
      cur.entries.push(e);
    }
    return g;
  }

  let onDetail = null, detailSkill = null;
  const ui = { on: false, pin: null, view: 'list', detail: 'mining', listPos: { mining: 0, smithing: 0, tethercraft: 0, combat: 0, fishing: 0, cooking: 0, alchemy: 0 }, hist: false };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function pinSkillsScroll(on) {
    document.documentElement.classList.toggle('skills-open', !!on);
    const pin = () => { if (window.scrollX || window.scrollY) window.scrollTo(0, 0); };
    if (ui.pin) { window.removeEventListener('scroll', ui.pin); ui.pin = null; }
    pin(); if (on) window.addEventListener('scroll', ui.pin = pin, { passive: true });
  }
  function chipHTML(st) {
    if (!st.next) return `<div class="skChip skChipDone"><span class="skChipLab">NEXT UNLOCK</span><span class="skChipName">All unlocks reached</span></div>`;
    const ico = (u, cls) => { const src = unlockSrc(u); return `<i class="skChipIco ${cls || ''}"${src ? ` style="background-image:url(${src})"` : ''}></i>`; };
    return `<div class="skChip${st.then ? ' skHasThen' : ''}">${ico(st.next)}<div class="skChipBody"><span class="skChipLab">NEXT UNLOCK</span><span class="skChipName">${esc(st.next.name)} · Lv ${st.next.level}</span>`
      + (st.then ? `<span class="skChipThen">${ico(st.then, 'skThenIco')} then ${esc(st.then.name)} · Lv ${st.then.level}</span>` : '')
      + `</div></div>`;
  }
  function rowHTML(st) {
    return `<article class="skRow" data-sk="${st.skill}"><button type="button" class="skIco" data-sk-detail="${st.skill}" aria-label="${esc(st.name)} details"><img src="${itemSrc(st.icon)}" alt=""></button>`
      + `<div class="skId"><button type="button" class="skName" data-sk-detail="${st.skill}">${esc(st.name)}</button><div class="skTotalMob">Total ${fmtXp(st.total)} XP</div>`
      + medalHTML(st.level) + `</div>`
      + `<div class="skProg"><div class="skBar skBar-${st.skill}"><i style="width:${Math.max(0, Math.min(100, st.pct))}%"></i></div>`
      + `<div class="skProgMeta">${st.max ? `<span class="skMax">Lv ${st.level} · MAX</span><span class="skPctDesk">${fmtXp(st.total)} XP</span><span class="skPctMob">${fmtXp(st.total)} XP</span>` : `<span>${fmtXp(st.into)} / ${fmtXp(st.need)} XP</span><span class="skPctDesk">${st.pct}%</span><span class="skPctMob">${st.pct}% to Lv ${st.level + 1}</span>`}</div></div>`
      + `<div class="skTotal"><b>${fmtXp(st.total)}</b><small>XP</small></div>`
      + chipHTML(st) + `</article>`;
  }
  function lockHTML() { // (unused since Combat took the reserved row; kept for a future fifth skill)
    return `<article class="skRow skLock" aria-disabled="true"><div class="skIco skLockIco" aria-hidden="true"><img src="assets/ui/icons/btn_locked_idle.webp" alt=""></div>`
      + `<div class="skId"><div class="skName">Future skill</div><div class="skSub"><span class="skLockDesk">Locked · reserved</span><span class="skLockMob">Locked · empty row reserved</span></div></div>`
      + `<div class="skProg"><div class="skBar skBar-empty"></div></div><div class="skTotal"><b>—</b></div></article>`;
  }
  function sheetHTML() {
    return `<div class="skHead"><h2>Skills</h2><button type="button" class="navBtn navClose kX skClose" data-sk="close" aria-label="Close"></button></div>`
      + `<div class="skCols"><span>LEVEL</span><span>PROGRESS TO NEXT LEVEL</span><span>TOTAL XP</span><span>NEXT UNLOCK</span></div>`
      + `<div class="skList">${BOOK_KEYS.map((k) => rowHTML(skillState(k))).join('')}</div>`; // (no corner caps, no skill-list pill, no footer pill: Dominic)
  }
  // (t695s, Dominic approved) the brass heater-shield level badge: Art's shield (Lv baked in its crown) with the live number on its face; 1-3 digits
  function medalHTML(L) {
    return `<div class="skMedal skBadge" data-d="${String(L).length}" role="img" aria-label="Level ${L}"><b>${L}</b></div>`;
  }
  function cardHTML(e, st, prize) {
    const src = unlockSrc(e);
    return `<article class="skCard skCard-${st}${prize ? ' skCardPrize' : ''}"><i class="skCardIco"${src ? ` style="background-image:url(${src})"` : ''}></i>`
      + `<span class="skCardTag skCardTag-${e.kind}">${TYPE_TAG[e.kind] || e.kind}</span>`
      + `<span class="skCardName">${esc(e.name)}</span><i class="skCardMark" aria-hidden="true"></i></article>`;
  }
  const skKey = (s) => (BOOK_KEYS.includes(s) ? s : 'mining');
  function detailHTML(skill) {
    skill = skKey(skill);
    const st = skillState(skill), groups = groupedUnlocks(skill), L = st.level;
    const nextLv = (groups.find((g) => g.level > L) || {}).level;
    const prizeOf = (lv) => PRIZE[skill] && PRIZE[skill][lv];
    const stateOf = (lv) => lv <= L ? 'done' : (lv === nextLv ? 'next' : 'locked');
    let body = '', here = false;
    for (const g of groups) {
      if (!here && g.level > L) {
        body += `<div class="skHere" id="skHere"><span>You are here · Lv ${L}</span></div>`;
        here = true;
      }
      const pr = prizeOf(g.level), gst = stateOf(g.level);
      if (pr) body += `<div class="skPrize skPrize-${(g.level === 95 || g.level === 100) ? 'lumen' : 'ember'}"><span>—  ${esc(pr)}  —</span></div>`;
      const go = gst === 'next' ? (g.level - L === 1 ? '1 level to go' : (g.level - L) + ' levels to go') : '';
      body += `<section class="skGroup skGroup-${gst}${pr ? ' skGroupPrize' : ''}" data-lv="${g.level}">`
        + `<div class="skTl">${medalHTML(g.level)}${go ? `<small class="skToGo">${go}</small>` : ''}</div>`
        + `<div class="skEntries">${g.entries.map((e) => cardHTML(e, gst, pr)).join('')}</div></section>`;
    }
    if (!here) body += `<div class="skHere" id="skHere"><span>You are here · Lv ${L}</span></div>`;
    const end = skill === 'combat'
      ? ['Combat levels run 1–' + COMBAT_MAX + '.', 'Each level: +1 HP and 1 skill point. Every ' + COMBAT_TICK + ' levels: +1 Strength and +1 Defense (0 Defense at Lv 1, 100 at Lv ' + COMBAT_MAX + ').', 'XP comes from fighting creatures. A Lumen Mushroom gives ' + ((typeof LUMEN_MUSHROOM !== 'undefined' && LUMEN_MUSHROOM.xp) || 32) + ' Combat XP.', 'The Combat (red) branch of the crystal skill tree opens at Lv 1.']
      : skill === 'mining'
      ? ['Levels keep going past 120 — there is no cap.', 'The speed bonus keeps growing: +0.5% speed per level above each ore\'s unlock (×1.40 on Ember Onyx at Lv 200, ×1.90 at 300).']
      : skill === 'tethercraft' ? ['Levels keep going past 125 — there is no cap.', 'Mill speed keeps growing: +0.5% per level above each grade\'s unlock.']
      : skill === 'fishing' || skill === 'cooking' || skill === 'alchemy' ? [] // (Dominic: no explanatory text unless he asks)
      : ['Levels keep going past 125 — there is no cap.', 'Further prestige rewards are proposals; there are no extra drill slots.'];
    if (end.length) body += `<div class="skEndNote"><b>${esc(end[0])}</b>${end.slice(1).map((x) => `<span>${esc(x)}</span>`).join('')}</div>`;
    return `<div class="skDetHead"><button type="button" class="navBtn navBack kX skBack back" data-sk="back" aria-label="Back"></button>`
      + `<h2>${esc(st.name)} unlocks</h2>`
      + `<div class="skTabs">${BOOK_KEYS.map((k) => `<button type="button" data-sk-tab="${k}"${skill === k ? ' class="on"' : ''}>${esc(NAMES[k])}</button>`).join('')}</div>`
      + `<button type="button" class="navBtn navClose kX skClose" data-sk="close" aria-label="Close"></button></div>`
      + `<div class="skSum"><div class="skIco" aria-hidden="true"><img src="${itemSrc(st.icon)}" alt=""></div>`
      + `<div class="skSumId"><div class="skName">${esc(st.name)}</div><div class="skSumMeta"><span>Total ${fmtXp(st.total)} XP</span><span>${st.max ? `Lv ${st.level} · MAX` : `${fmtXp(st.into)} / ${fmtXp(st.need)} XP · ${st.pct}%`}</span></div>`
      + `<div class="skBar skBar-${st.skill}"><i style="width:${Math.max(0, Math.min(100, st.pct))}%"></i></div></div>`
      + medalHTML(st.level) + `</div>`
      + `<div class="skUnlocks" data-sk-list="${skill}">${body}</div>`; // (no footer pill: the rules live in the end note)
  }
  function sheetEl() { return document.getElementById('skillsSheet'); }
  function saveListPos() {
    const list = sheetEl() && sheetEl().querySelector('.skUnlocks');
    if (list && ui.detail) ui.listPos[ui.detail] = list.scrollTop;
  }
  function applyFades() {
    const list = sheetEl() && sheetEl().querySelector('.skUnlocks'); if (!list) return;
    const top = list.scrollTop, max = Math.max(0, list.scrollHeight - list.clientHeight);
    list.classList.toggle('atTop', top <= 1);
    list.classList.toggle('atBot', top >= max - 1);
  }
  function scrollToHere() {
    const list = sheetEl() && sheetEl().querySelector('.skUnlocks'); if (!list) return;
    const saved = ui.listPos[ui.detail];
    if (typeof saved === 'number' && saved > 0) { list.scrollTop = saved; applyFades(); return; }
    const here = list.querySelector('#skHere');
    if (here) list.scrollTop = Math.max(0, here.offsetTop - Math.min(140, list.clientHeight * 0.32));
    applyFades();
  }
  function render() {
    const el = sheetEl(); if (!el) return;
    el.classList.toggle('on', !!ui.on);
    el.classList.toggle('skView-detail', !!(ui.on && ui.view === 'detail'));
    el.classList.toggle('skView-list', !!(ui.on && ui.view !== 'detail'));
    el.innerHTML = ui.on ? (ui.view === 'detail' ? detailHTML(ui.detail) : sheetHTML()) : '';
    if (ui.on && ui.view === 'detail') requestAnimationFrame(scrollToHere);
  }
  function showList() {
    if (ui.view === 'detail') saveListPos();
    ui.view = 'list';
    dropHist();
    render();
  }
  function showDetail(skill) {
    skill = skKey(skill);
    if (ui.view === 'detail') saveListPos();
    ui.view = 'detail'; ui.detail = skill; detailSkill = skill;
    render();
    pushHist();
  }
  function pushHist() {
    if (ui.hist) return;
    try { history.pushState({ hdSkills: 'detail' }, ''); ui.hist = true; } catch (e) {}
  }
  function dropHist() {
    if (!ui.hist) return;
    ui.hist = false;
    try { history.back(); } catch (e) {}
  }
  function onPopState() {
    if (!ui.hist) return;
    ui.hist = false;
    if (ui.on && ui.view === 'detail') { saveListPos(); ui.view = 'list'; render(); }
  }
  function onKey(e) {
    if (!ui.on || e.key !== 'Escape') return;
    e.preventDefault();
    if (ui.view === 'detail') showList(); else screen(false);
  }
  function openDetail(skill) {
    skill = skKey(skill);
    detailSkill = skill;
    if (typeof onDetail === 'function') onDetail(skill);
    if (!ui.on) screen(true);
    showDetail(skill);
    return skill;
  }
  function bindSheet(el) {
    el.addEventListener('wheel', (e) => {
      const list = e.target.closest('.skUnlocks, .skList');
      if (list) {
        const atTop = list.scrollTop <= 0 && e.deltaY < 0, atBot = list.scrollTop + list.clientHeight >= list.scrollHeight - 1 && e.deltaY > 0;
        if (atTop || atBot) e.preventDefault();
      } else e.preventDefault();
    }, { passive: false });
    el.addEventListener('touchmove', (e) => {
      if (!e.target.closest('.skUnlocks, .skList')) e.preventDefault();
    }, { passive: false });
    el.addEventListener('scroll', (e) => { if (e.target && e.target.classList && e.target.classList.contains('skUnlocks')) applyFades(); }, true);
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-sk=close]')) { screen(false); return; }
      if (e.target.closest('[data-sk=back]')) { showList(); return; }
      const tab = e.target.closest('[data-sk-tab]');
      if (tab) { showDetail(tab.getAttribute('data-sk-tab')); return; }
      const ico = e.target.closest('[data-sk-detail]');
      if (ico) { e.preventDefault(); openDetail(ico.getAttribute('data-sk-detail')); }
    });
  }

  function screenOn() { return !!ui.on; }
  function screen(on) {
    if (on !== true && on !== false) on = !ui.on;
    let el = sheetEl();
    if (!el && on) {
      el = document.createElement('div'); el.id = 'skillsSheet'; el.className = 'kLeather kKit';
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Skills');
      if (typeof SKILL_SCREEN_CSS === 'string' && !document.getElementById('skillScreenCss')) {
        const s = document.createElement('style'); s.id = 'skillScreenCss'; s.textContent = SKILL_SCREEN_CSS; document.head.appendChild(s);
      }
      (document.getElementById('cityWrap') || document.body).appendChild(el); bindSheet(el);
    }
    if (!el) return false;
    if (on && typeof Craft !== 'undefined' && Craft.sheetOn && Craft.sheetOn()) Craft.sheet(false);
    const was = ui.on;
    ui.on = !!on;
    if (!on) { saveListPos(); ui.view = 'list'; dropHist(); }
    pinSkillsScroll(!!on);
    if (on && !was) { document.addEventListener('keydown', onKey); window.addEventListener('popstate', onPopState); }
    if (!on && was) { document.removeEventListener('keydown', onKey); window.removeEventListener('popstate', onPopState); }
    render();
    const b = document.getElementById('exSkillsBtn'); if (b) b.classList.toggle('sel', !!on);
    return !!on;
  }

  return {
    SKILL_XP_SCALE, SKILL_POST_120_GROWTH, SKILL_SHOW_CEILING, LEVEL_SPEED_K, DRILL_RATE_DIV, SWING_S, ON_TASK,
    YIELD_PER_TIER, SKILL_XP_MAX, DRILL_SLOT_LEVELS, ORES, ORE_ORDER, BAR_LEVELS, SMITH_LEVELS, smithLevel, BAR_NAMES, UNLOCK_ORES, SKILL_ICONS, SMELT_XP, ANVIL_XP, TOOL_OFFSETS, TETHER_LEVELS, SKILL_KEYS,
    PICK_USE_LEVELS, BOOK_KEYS, COMBAT_MAX, COMBAT_TICK, INPUT_TIMEOUT_MS: 0, // no 60 s input timeout; character XP is the same active or AFK
    clampXp, xpToReach, xpForLevel, levelFromXp, migrate, xp: xpOf, level, addXp, oreOf, oreUnlock, oreXp,
    yieldChance, levelSpeedBonus, swingBonus, characterOrePerHour, drillOrePerHour, characterXpPerHour, drillXpPerHour,
    bestPickTier, bestAct, tessDrillQuestDone, slotsUnlocked, nextSlotLevel, hoursToLevel, bitBurn, BIT_BURN, bitTier, pickTierFromGrade,
    equippedPickTier, PICK_TIER_MAX, PICK_TIER_STEP, tierMult, multLabel, pickUpgCost, pickUpgTier, pickUpgMult, equippedPickMult, equippedOrePerHour, oreFromStrike, PICK_KINDS: BIT_KEYS, pickReaches, pickReachRank, oreReachBest, oreName, ORE_RANK, awardMine, awardCraft, awardFish, cookGate, cookXp, cookEntries, fishXp, fishBase, fishBand, fishEntries, FISH_ON, awardMill, fmtXp, skillLine, uiLine, hopperHours, NAMES,
    nextUnlock, skillState, itemSrc, iconImg, unlockSrc, unlockEntries, openDetail,
    get onDetail() { return onDetail; }, set onDetail(fn) { onDetail = fn; },
    get detailSkill() { return detailSkill; },
    get view() { return ui.view; },
    screen, screenOn
  };
})();
