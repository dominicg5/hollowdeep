/* ---------- Backpack, Vault transfer, Furnace, Anvil, Lumen exchange (data-driven placeholders) ---------- */
const Craft = (() => {
  // ---- item catalogue: id -> {name, emoji, col}; ids are kind:key
  const ORE_T = [['copper', 'Copper', '#e0874a'], ['tin', 'Tin', '#dfe2da'], ['iron', 'Iron', '#b4583a'], ['coal', 'Coal', '#3a383e'], ['gold', 'Gold', '#ffd25a'], ['mithril', 'Mithril', '#bfe0ff'], ['runite', 'Runite', '#d2b8ff'], ['lumenite', 'Lumenite', '#8ff6ff'], ['onyx', 'Ember Onyx', '#ff4a1c']];
  const TIERS = [['bronze', 'Bronze', '#c07a3c'], ['iron', 'Iron', '#7d8288'], ['steel', 'Steel', '#9aa4ae'], ['gold', 'Gold', '#e6b640'], ['mithril', 'Mithril', '#9cc0e6'], ['rune', 'Rune', '#7a56c8'], ['lumen', 'Lumen', '#2f6fe0'], ['onyx', 'Ember Onyx', '#ff5a28']];
  const TOOLS = [['pick', 'Pickaxe', '⛏️'], ['climb', 'Climbing picks', '🧗'], ['tlink', 'Tether links', '🔗']];
  const ITEMS = {};
  for (const [k, n, c] of ORE_T) ITEMS['ore:' + k] = { name: n + ' ore', short: n, emoji: '🪨', col: c, kind: 'ore', base: 2 };
  TIERS.forEach(([k, n, c], i) => { ITEMS['ingot:' + k] = { name: n + ' ingot', short: n, emoji: '🧱', col: c, kind: 'ingot', tier: i };
    for (const [t, tn, e] of TOOLS) ITEMS['tool:' + t + '_' + k] = { name: n + ' ' + tn.toLowerCase(), short: n, emoji: e, col: c, kind: 'tool', tool: t, tier: i, climbGear: t === 'climb' || t === 'tlink' || undefined }; });
  // (Dominic) climbing gear has no grades now: everyone carries the Iron climbing picks and the Bronze climbing tether; every other look is a cosmetic skin (Lumen Crystals).
  // The other grades' ids stay defined only so old saves migrate (migrateClimbGear); they are never made, bought, sold or shown.
  const CLIMB_BASE = 'tool:climb_iron', TLINK_BASE = 'tool:tlink_bronze';
  ITEMS[CLIMB_BASE].name = 'Iron Climbing Picks'; ITEMS[TLINK_BASE].name = 'Bronze Climbing Tether'; ITEMS[TLINK_BASE].emoji = '🪢';
  // (Dominic: "There should have never been a winch for the Ledge tether system") the hip ascender is its own fixed gear, always worn: not a tool, never made, bought,
  // sold, listed, carried or stored. The old anvil-made Ledge Tether winch (tool:lifeline_*) is gone; old saves drop it with a refund (migrateWinch v2)
  ITEMS['coin:gold'] = { name: 'Gold coins', short: 'Gold', emoji: '🪙', col: '#e6b640', kind: 'coin' }; // (t566s2525) dropped by every monster kill (COIN_DROPS): straight into the backpack, one slot, no stacking limit
  const WINCH_BASE = 'gear:winch_iron'; ITEMS[WINCH_BASE] = { name: 'Iron Winch', short: 'Winch', emoji: '🪝', col: (TIERS.find((q) => q[0] === 'iron') || [])[2], kind: 'gear', winch: true, grade: 'iron' };
  // (Dominic) equipped gear lives in equipment slots, never in the backpack grid or its slot count: the base gear (always worn) and the pickaxe in her hand (S.worn.pick)
  const BASE_GEAR = [TLINK_BASE, WINCH_BASE], isBase = (id) => BASE_GEAR.includes(id);
  const isClimbPick = (id) => !!id && (id === CLIMB_BASE || String(id).startsWith('tool:climb_')); /* retired: never carried, worn, bought or shown */
  const FULL = '🎒 Backpack full'; const fullMsg = (m) => { if (typeof toast === 'function') toast(m || FULL); return false; };
  // Theus' tiered pickaxe (Dominic: the tier lives on the item): one per kind at most, its own id (never a plain pickaxe, never payment); its tier is S.tpicks[kind] while it exists
  TIERS.forEach(([k, n, c], i) => { ITEMS['tool:tpick_' + k] = { name: n + ' Pickaxe (tiered)', short: n, emoji: '⛏️', col: c, kind: 'tool', tool: 'pick', tier: i, grade: k, tiered: true }; });
  // swords (Dominic via Art): one per grade, its tier lives on the item (S.tswords[grade], T0..T10). Held in either hand from the Character screen.
  TIERS.forEach(([k, n, c], i) => { ITEMS['tool:sword_' + k] = { name: n + ' Sword', short: n, emoji: '🗡️', col: c, kind: 'tool', tool: 'sword', tier: i, grade: k, sword: true }; });
  // fishing rods (Dominic via Art): nine, Twig + the eight metals, from ROD_CFG (src/rods.js). Items only (no Fly Fishing yet): one per grade, held in Tool 1 like a sword (it stays in the backpack).
  ROD_CFG.ORDER.forEach((k) => { const G = ROD_CFG.GRADES[k]; ITEMS['tool:rod_' + k] = { name: G.name + ' Fishing Rod', short: G.name, emoji: '\ud83c\udfa3', col: G.col, kind: 'tool', tool: 'rod', tier: G.tier, grade: k, rod: true }; });
  // (Dominic 4 Dec, t1051u) the Fishing Stringer and the Reel are items (FISH_GEAR, src/fish_gear_data.js; FishGear.ensure gives them): the Stringer opens its menu from the backpack,
  // the one shared Reel equips into Tool 2 once a rod is in Tool 1 (it leaves the backpack, and comes back when unequipped). Neither can be dropped (keep): there is exactly one of each and a rod needs its reel.
  { const S_ = FISH_GEAR.STRINGER, R_ = FISH_GEAR.REEL;
    ITEMS[S_.id] = { name: S_.name, short: S_.short, emoji: S_.emoji, col: S_.col, kind: 'tool', tool: 'stringer', fishGear: true, open: true, keep: true };
    ITEMS[R_.id] = { name: R_.name, short: R_.short, emoji: R_.emoji, col: R_.col, kind: 'tool', tool: 'reel', fishGear: true, reel: true, keep: true }; }
  // (the stat plan stub is replaced by the combat engine: src/combat.js holds the grade / tier tables, Combat.SWORD_PAIR / TIER_STEP / SWORD_UNLOCK)
  const SWORD_STAT_PLAN = { get pair() { return typeof Combat !== 'undefined' ? Combat.SWORD_PAIR : null; }, get tierStep() { return typeof Combat !== 'undefined' ? Combat.TIER_STEP : null; }, get unlock() { return typeof Combat !== 'undefined' ? Combat.SWORD_UNLOCK : null; } };
  for (const [k, n, c] of TIERS) { const d = TetherShelf.item(k, n, c); if (d) ITEMS['tether:' + k] = d; } // (Dominic 4 Dec: meters of tether are on the shelf: src/tether_shelf.js defines them only while TETHER_SHELF.ENABLED)
  // (Dominic 4 Dec: "Drill stands can be deleted completely") no drill stand item, id or save field exists any more; purgeStands() cleans old saves once.
  const BIT_T = [['bronze', 'Bronze', '#B07F45'], ['iron', 'Iron', '#80858D'], ['steel', 'Steel', '#6B7580'], ['gold', 'Gold', '#E6B640'], ['mithril', 'Mithril', '#6F97C6'], ['rune', 'Rune', '#3B424C'], ['lumen', 'Lumen', '#7FF4FF'], ['onyx', 'Ember Onyx', '#16131A']];
  for (const [k, n, c] of BIT_T) ITEMS['bit:' + k] = { name: n + ' Bit', short: n, emoji: '🔩', col: c, kind: 'bit', grade: k };
  // (Dominic 4 Dec, Tether slots + food tiers) cooked meals are items, one per food tier x rarity: food:lv<tier>_<rarity> (e.g. food:lv20_rare). FishFood registers them
  // (src/fish_food.js, FishFood.foodItems) since FISH_FOOD loads after this file. Only cooked food is an item. Food stacks to STACK_FOOD (10) per backpack slot; in the vault every
  // kind is one slot as usual (S.ledgeVault.food). Older food:common|rare|super ids become the lowest tier with a fish of that rarity (migrateFood; FishFood.legacyFoodId).
  ITEMS['drill:mithril'] = { name: 'Mithril Drill', short: 'Mithril Drill', emoji: '🛠️', col: '#9cc0e6', kind: 'drill', legacy: true };
  // ---- recipes (placeholders; cost climbs steeply per tier)
  const coal = (i) => Math.round(1.6 ** i);
  const SMELT = [
    { out: 'ingot:bronze', in: { 'ore:copper': 2, 'ore:tin': 1 } },
    { out: 'ingot:iron', in: { 'ore:iron': 3 } },
    { out: 'ingot:steel', in: { 'ore:iron': 4, 'ore:coal': 2 } },
    { out: 'ingot:gold', in: { 'ore:gold': 6, 'ore:coal': coal(3) } },
    { out: 'ingot:mithril', in: { 'ore:mithril': 10, 'ore:coal': coal(4) } },
    { out: 'ingot:rune', in: { 'ore:runite': 16, 'ore:coal': coal(5) } },
    { out: 'ingot:lumen', in: { 'ore:lumenite': 26, 'ore:coal': coal(6) } },
    { out: 'ingot:onyx', in: { 'ore:onyx': 42, 'ore:coal': coal(7) } },
  ];
  const TOOL_COST = { pick: 3, climb: 2, tlink: 1 }, TOOL_EXTRA = {};
  const SMITH = [];
  // Tether Mill recipes are on the shelf (src/tether_shelf.js: TETHER_MILL_SHELF.RECIPES); Craft.MILL stays as the same table for the shelved mill code.
  const MILL = TETHER_MILL_SHELF.RECIPES;
  for (const [t] of TOOLS) if (t !== 'tlink' && t !== 'climb') TIERS.forEach(([k], i) => { const n = Math.round(TOOL_COST[t] * 1.55 ** i), inp = { ['ingot:' + k]: n }; if (TOOL_EXTRA[t]) inp[TOOL_EXTRA[t] + k] = 2; SMITH.push({ out: 'tool:' + t + '_' + k, in: inp, tool: t }); });
  // (GD-14, Dominic) swords at the anvil: bars = round(0.75 x the pickaxe's), one sword per job item, one backpack slot each (kind 'tool': no stacking)
  const SWORD_BARS = { bronze: 2, iron: 4, steel: 5, gold: 8, mithril: 13, rune: 20, lumen: 32, onyx: 48 };
  TIERS.forEach(([k]) => SMITH.push({ out: 'tool:sword_' + k, in: { ['ingot:' + k]: SWORD_BARS[k] }, tool: 'sword' }));
  // fishing rods at the anvil: each rod costs its own tier's bars (ROD_CFG.GRADES[g].bars, 0.75 x the pickaxe like the swords), made at the grade's bar level (Skills.SMITH_LEVELS, no offset like the pickaxe); Twig is not smithed (the shop sells it)
  TIERS.forEach(([k]) => { const G = ROD_CFG.GRADES[k]; if (G && G.bars) SMITH.push({ out: 'tool:rod_' + k, in: { ['ingot:' + k]: G.bars }, tool: 'rod' }); });
  // Drill bits at the anvil (v4, Dominic via Art): each bit costs only its own tier's bars (12h idle mining + drills).
  // Unlock = Skills.SMITH_LEVELS[grade] + Skills.TOOL_OFFSETS.bit (bar + 5). Forge time 1 s. Smithing XP = bars × Skills.ANVIL_XP[grade].
  const BIT_FORGE = {
    bronze: { bars: 2620, timeMs: 1000 },
    iron: { bars: 2260, timeMs: 1000 },
    steel: { bars: 2690, timeMs: 1000 },
    gold: { bars: 1700, timeMs: 1000 },
    mithril: { bars: 1050, timeMs: 1000 },
    rune: { bars: 700, timeMs: 1000 },
    lumen: { bars: 510, timeMs: 1000 },
    onyx: { bars: 340, timeMs: 1000 }
  };
  BIT_T.forEach(([k]) => SMITH.push({ out: 'bit:' + k, in: { ['ingot:' + k]: BIT_FORGE[k].bars }, tool: 'bit' }));
  // the anvil's first screen: category tiles (Pickaxe, Sword, Bit, 1 'Coming soon'); a tile opens that category's tier list
  const ANVIL_CATS = [{ id: 'pick', name: 'Pickaxe', title: 'Pickaxes', icon: 'tool:pick_bronze' }, { id: 'sword', name: 'Sword', title: 'Swords', icon: 'tool:sword_bronze' }, { id: 'bit', name: 'Bit', title: 'Bits', icon: 'bit:bronze' }, { id: 'rod', name: 'Rod', title: 'Fishing rods', icon: 'tool:rod_bronze' }];
  // (Dominic: "Prices are all determined by what the players list them at. There will be no set prices except the most basic tools like stickaxe")
  // no shop prices: ores, bars and pickaxes are never sold to or bought from the shop (the Stickaxe is her bare-hand tool, always free, not an item)
  // the one fixed-price item (Dominic: "Sell the Bronze pickaxe at a fixed price"): bought only, the shop never buys it back
  const SHOP = { 'tool:pick_bronze': 345, 'tool:rod_twig': ROD_CFG.GRADES.twig.price }; // (the Twig rod is the one fixed-price rod: the first one, like the Bronze pickaxe)
  // ---- storage: backpack = S.backpack {id:n}; vault = S.ledgeVault (ores/ingots/gear) with iron, coal, steel living in S.res
  const RES = { 'ore:iron': 'iron', 'ore:coal': 'coal', 'ingot:steel': 'steel' };
  function migrateDrillSplit() { if (typeof S === 'undefined' || !S || S.drillSplit) return;
    S.drillSplit = 1;
    const conv = (obj, key) => { if (!obj) return 0; const n = Math.floor(obj[key] || 0); if (n > 0) { delete obj[key]; obj['bit:mithril'] = (obj['bit:mithril'] || 0) + n; } return n; };
    conv(S.backpack, 'drill:mithril');
    const g = S.ledgeVault && S.ledgeVault.gear; if (g) { const n = Math.floor(g.mithril || 0); if (n > 0) { delete g.mithril; g.iron = (g.iron || 0) + n; g.mithril = (g.mithril || 0) + n; } }
    for (const key of ['bagOrder', 'vaultOrder']) { const O = S[key]; if (!Array.isArray(O)) continue; let bit = false; for (let i = 0; i < O.length; i++) if (O[i] === 'drill:mithril' || String(O[i]).startsWith('stand:')) { if (!bit) { O[i] = 'bit:mithril'; bit = true; } else O[i] = null; } }
    if (S.drills && S.drills.list) for (const d of S.drills.list) { if (!d.tier) d.tier = 'mithril'; } }
  // (Dominic 4 Dec) drill stands are gone completely: this takes every stand:* id (bag, vault gear, slot orders) and every drill's stand field out of a save. Once per save (S.standsPurged); no refund (stands were a free seed).
  const isStand = (id) => !!id && String(id).indexOf('stand:') === 0;
  function purgeStands() { if (typeof S === 'undefined' || !S || S.standsPurged) return 0; S.standsPurged = 1; let n = 0;
    const clean = (o) => { if (o) for (const id of Object.keys(o)) if (isStand(id)) { n += Math.floor(o[id] || 0) || 1; delete o[id]; } };
    clean(S.backpack); const v = S.ledgeVault; if (v) { clean(v.gear); clean(v.lines); if (v.gear) delete v.gear.drill; }
    for (const key of ['bagOrder', 'vaultOrder']) { const O = S[key]; if (Array.isArray(O)) for (let i = 0; i < O.length; i++) if (isStand(O[i])) O[i] = null; }
    if (S.drills && S.drills.list) for (const d of S.drills.list) delete d.stand;
    return n; }
  // (food tiers) one-time: food:common|rare|super -> food:lv<T>_<rarity> in the vault, the backpack (and its order) and the tether slots; counts kept
  function migrateFood(v) { if (typeof S === 'undefined' || !S || typeof FishFood === 'undefined' || !FishFood.legacyFoodId) return; const f = v && v.food;
    if (f && ('common' in f || 'rare' in f || 'super' in f)) for (const k of ['common', 'rare', 'super']) if (k in f) { const key = FishFood.legacyFoodId('food:' + k).split(':')[1]; f[key] = (f[key] || 0) + (+f[k] || 0); delete f[k]; }
    if (S.foodTiersV) return; S.foodTiersV = 1; const b = S.backpack; if (b) for (const id of Object.keys(b)) { const n = FishFood.legacyFoodId(id); if (n) { b[n] = (b[n] || 0) + (+b[id] || 0); delete b[id]; } }
    if (Array.isArray(S.bagOrder)) S.bagOrder = S.bagOrder.map((id) => FishFood.legacyFoodId(id) || id).filter((id, i, a) => a.indexOf(id) === i);
    if (typeof TETHER_CFG !== 'undefined') { const t = S[TETHER_CFG.SAVE]; if (t && Array.isArray(t.slots)) t.slots = t.slots.map((id) => (id && FishFood.legacyFoodId(id)) || id); } }
  function bag() { if (!S.backpack) S.backpack = {}; migrateFood(S.ledgeVault && S.ledgeVault.food ? S.ledgeVault : null); if (!S.mdSeed) { S.mdSeed = 1; S.backpack['bit:bronze'] = (S.backpack['bit:bronze'] || 0) + 1; } migrateDrillSplit(); purgeStands(); migrateClimbGear(); migrateNoClimbPicks(); migrateWinch(); if (!S.tetherSeed) { S.tetherSeed = 1; if (TetherShelf.enabled()) S.backpack['tether:bronze'] = (S.backpack['tether:bronze'] || 0) + 1500; else TetherShelf.seed(); } TetherShelf.stash(); migrateWorn(); syncWorn(); notesFix(S.backpack); return S.backpack; } // first run: 1 Bronze bit (v4; was 20 Mithril). mdSeed already set: old saves keep their bits, no take/give. No drill stands (t860u). New saves also get a 1.5 km Bronze starter coil (the mill rolls the rest); older saves carry tetherSeed and keep what they have. migrateNoClimbPicks drops leftover climbing picks (Dominic 3 Dec).
  // ---- skins (cosmetic only, bought with Lumen Crystals at the Lumen Crystal): S.skins = { climb: {grade: 1}, tlink: {grade: 1} }; the look worn is S.climbGrade / S.tetherGrade
  const SKIN_LOOKS = { tlink: ['regular', 'bronze', 'iron', 'steel', 'gold', 'mithril', 'rune', 'lumen', 'onyx'] }; /* climb-pick looks retired */
  const SKIN_BASE = { tlink: 'bronze' }, SKIN_KEY = { tlink: 'tetherGrade' }, SKIN_SET = { tlink: 'setTether' };
  const LEGACY_CLIMB_LOOKS = ['stone', 'bronze', 'iron', 'steel', 'gold', 'mithril', 'rune', 'lumen', 'onyx'];
  const SKIN_NAME = (kind, g) => (g === 'regular' ? 'Vine' : (TIERS.find((q) => q[0] === g) || [0, g])[1]) + ' Climbing Tether';
  const SKIN_PRICE = { stone: 30, regular: 30, bronze: 40, iron: 60, steel: 80, gold: 120, mithril: 160, rune: 220, lumen: 300, onyx: 400 }; // Lumen Crystals
  function skins() { const K = S.skins || (S.skins = {}); K.tlink = K.tlink || {}; if (SKIN_BASE.tlink) K.tlink[SKIN_BASE.tlink] = 1; if (K.climb) delete K.climb; return K; }
  const skinOwned = (kind, g) => !!(skins()[kind] && skins()[kind][g]);
  const crystals = () => Math.floor(S.crystals || 0);
  function skinBuy(kind, g) { if (!SKIN_LOOKS[kind] || !SKIN_LOOKS[kind].includes(g) || skinOwned(kind, g)) return false; const p = SKIN_PRICE[g] || 100; if (crystals() < p) return false; S.crystals = crystals() - p; skins()[kind][g] = 1; return true; }
  function skinWear(kind, g) { if (!skinOwned(kind, g)) return false; S[SKIN_KEY[kind]] = g; if (typeof CharView !== 'undefined' && CharView[SKIN_SET[kind]]) try { CharView[SKIN_SET[kind]](g); } catch (e) {} return true; } // the look only: no stat anywhere reads it
  // old saves: every other climbing grade (backpack, vault, the mill's rack, a queued Wren's Tether job) becomes the base gear and unlocks its look as an owned skin;
  // the look she wore stays on (Stone / Vine, the old defaults, become the Iron / Bronze base look); queued climbing-tether jobs refund their unspent ingots
  function migrateClimbGear() { if (typeof S === 'undefined' || !S || S.climbGearV >= 1) return; S.climbGearV = 1; const K = skins(), b = S.backpack || (S.backpack = {}), v = S.ledgeVault || (S.ledgeVault = {}); v.gear = v.gear || {};
    const looks = { climb: LEGACY_CLIMB_LOOKS, tlink: SKIN_LOOKS.tlink }, base = { climb: 'iron', tlink: 'bronze' }, key = { climb: 'climbGrade', tlink: 'tetherGrade' };
    const own = (kind, g) => { if (kind === 'climb') return; if (looks[kind] && looks[kind].includes(g)) { K[kind] = K[kind] || {}; K[kind][g] = 1; } }, got = S.climbMigrated = { climb: [], tlink: [], refund: {} };
    for (const kind of ['climb', 'tlink']) for (const [g] of TIERS) { const id = 'tool:' + kind + '_' + g; if (g === base[kind]) continue; const n = Math.floor(b[id] || 0) + Math.floor(v.gear[kind + '_' + g] || 0) + Math.floor((S.mill && S.mill.rack && S.mill.rack[id]) || 0);
      delete b[id]; delete v.gear[kind + '_' + g]; if (S.mill && S.mill.rack) delete S.mill.rack[id]; if (n > 0) { own(kind, g); got[kind].push(g); } }
    if (S.mill && Array.isArray(S.mill.jobs)) S.mill.jobs = S.mill.jobs.filter((j) => { if (j.tab !== 'climb') return true; const T = MILL[j.grade], back = T ? (j.n - j.done) * T.ci : 0; if (back > 0) { const ing = 'ingot:' + j.grade; b[ing] = (b[ing] || 0) + back; got.refund[ing] = (got.refund[ing] || 0) + back; } if (j.done > 0) own('tlink', j.grade); return false; });
    if (S.mill && S.mill.jobs && !S.mill.jobs.length && S.mill.tab === 'climb') S.mill.tab = 'braid';
    for (const kind of ['climb', 'tlink']) { const k = key[kind], g = S[k]; if (kind === 'climb') { delete S[k]; continue; } if (!g || g === 'stone' || g === 'regular' || !looks[kind].includes(g)) S[k] = base[kind]; else own(kind, g); }
    for (const id of [CLIMB_BASE, TLINK_BASE]) { const k = id.slice(5), n = Math.floor(b[id] || 0) + Math.floor(v.gear[k] || 0); if (n > 1) got.extra = (got.extra || 0) + n - 1; delete b[id]; delete v.gear[k]; }
    migrateNoClimbPicks(); } // (the base pair is worn, in its equipment slot; then climbing picks are dropped)
  // (Dominic) climbing picks are gone: drop leftover tool:climb_* from the backpack, vault, mill rack and item order,
  // drop S.skins.climb and S.climbGrade, and rewrite a saved toolMode of 'climb' to 'pick'. Harmless on already-migrated saves.
  function migrateNoClimbPicks() { if (typeof S === 'undefined' || !S || S.climbPicksV >= 1) return; S.climbPicksV = 1;
    const dropId = (id) => isClimbPick(id), b = S.backpack || (S.backpack = {}), v = S.ledgeVault || (S.ledgeVault = {}); v.gear = v.gear || {};
    const got = S.climbPicksMigrated = { bag: {}, vault: {}, mill: {}, flags: {} };
    for (const id of Object.keys(b)) if (dropId(id)) { got.bag[id] = b[id]; delete b[id]; }
    for (const k of Object.keys(v.gear)) if (k.startsWith('climb_') || dropId('tool:' + k) || dropId(k)) { got.vault[k] = v.gear[k]; delete v.gear[k]; }
    if (S.mill && S.mill.rack) for (const id of Object.keys(S.mill.rack)) if (dropId(id)) { got.mill[id] = S.mill.rack[id]; delete S.mill.rack[id]; }
    for (const key of ['bagOrder', 'vaultOrder']) { const O = S[key]; if (!Array.isArray(O)) continue; for (let i = 0; i < O.length; i++) if (dropId(O[i])) O[i] = null; }
    if (S.skins && S.skins.climb) { got.flags.skins = S.skins.climb; delete S.skins.climb; }
    if (S.toolMode === 'climb') { got.flags.toolMode = S.toolMode; S.toolMode = 'pick'; }
    if (S.climbGrade) { got.flags.climbGrade = S.climbGrade; delete S.climbGrade; } }
  // old saves: the anvil-made Ledge Tether winch (tool:lifeline_<grade>, every grade, Iron too) is dropped from the backpack, the vault and the player's Exchange
  // listings; its ingots come back (its old anvil recipe, round(4 x 1.55^tier)), as the climbing-gear migration refunds. v1 (other grades -> Iron) already refunded those.
  const LEGACY_WINCH = 'tool:lifeline_', LEGACY_WINCH_COST = 4;
  function migrateWinch() { if (typeof S === 'undefined' || !S || S.winchV >= 2) return; S.winchV = 2; const b = S.backpack || (S.backpack = {}), v = S.ledgeVault || (S.ledgeVault = {}); v.gear = v.gear || {};
    const got = S.winchMigrated = Object.assign({ winch: [], refund: {} }, S.winchMigrated || {}, { v2: { dropped: {}, refund: {} } }), d = got.v2;
    const pay = (g, n) => { const i = TIERS.findIndex((q) => q[0] === g); if (i < 0 || !(n > 0)) return; const ing = 'ingot:' + g, back = n * Math.round(LEGACY_WINCH_COST * 1.55 ** i); b[ing] = (b[ing] || 0) + back; d.refund[ing] = (d.refund[ing] || 0) + back; got.refund[ing] = (got.refund[ing] || 0) + back; d.dropped[g] = (d.dropped[g] || 0) + n; if (!got.winch.includes(g)) got.winch.push(g); };
    for (const id of Object.keys(b)) if (id.startsWith(LEGACY_WINCH)) { pay(id.slice(LEGACY_WINCH.length), Math.floor(b[id] || 0)); delete b[id]; }
    for (const k of Object.keys(v.gear)) if (k.startsWith('lifeline_')) { pay(k.slice(9), Math.floor(v.gear[k] || 0)); delete v.gear[k]; }
    for (const ord of [S.bagOrder, S.vaultOrder]) if (Array.isArray(ord)) for (let i = 0; i < ord.length; i++) if (typeof ord[i] === 'string' && ord[i].startsWith(LEGACY_WINCH)) ord[i] = null;
    const ex = S.exchange; if (ex && Array.isArray(ex.mine)) ex.mine = ex.mine.filter((m) => { const k = m && (m.k || m.id); if (typeof k !== 'string' || !(k.startsWith(LEGACY_WINCH) || k.startsWith('lifeline_'))) return true; pay(k.replace(LEGACY_WINCH, '').replace('lifeline_', ''), Math.floor(m.qty || 1)); return false; });
    if (S.mill && Array.isArray(S.mill.jobs)) S.mill.jobs = S.mill.jobs.filter((j) => { const o = j && (j.out || j.id); if (typeof o !== 'string' || !o.startsWith(LEGACY_WINCH)) return true; pay(o.slice(LEGACY_WINCH.length), Math.floor(j.n || j.qty || 1)); return false; }); }
  // old saves (once): the equipped gear leaves the backpack / vault for its equipment slot (a save fix, not a player action)
  const wornPickOf = () => { const g = S.pickGrade; return g && g !== 'stick' && TIERS.some((q) => q[0] === g) ? (S.pickEqT === g ? 'tool:tpick_' + g : 'tool:pick_' + g) : null; };
  function migrateWorn() { if (typeof S === 'undefined' || !S || S.wornV >= 1) return; S.wornV = 1; const b = S.backpack || (S.backpack = {}), v = S.ledgeVault || (S.ledgeVault = {}); v.gear = v.gear || {}; const W = S.worn = { pick: null }, out = { base: 0, pick: null };
    for (const id of BASE_GEAR) { out.base += Math.floor(b[id] || 0) + Math.floor(v.gear[id.slice(5)] || 0); delete b[id]; delete v.gear[id.slice(5)]; }
    const id = wornPickOf(), k = id && id.slice(5); if (id && b[id] > 0) { if (!--b[id]) delete b[id]; W.pick = id; out.pick = 'bag'; } else if (id && v.gear[k] > 0) { if (!--v.gear[k]) delete v.gear[k]; W.pick = id; out.pick = 'vault'; }
    S.wornMigrated = out; }
  const worn = () => (typeof S !== 'undefined' && S ? (S.worn || (S.worn = { pick: null })) : { pick: null });
  function vault() { const v = S.ledgeVault || (S.ledgeVault = {}); for (const k of ['ores', 'ingots', 'gear', 'lines', 'coils', 'food']) v[k] = v[k] || {}; migrateFood(v); migrateDrillSplit(); purgeStands(); if (!S.coilSeed) S.coilSeed = 1; return v; } // the free 5000 m of every grade is gone now the mill rolls braid; saves seeded before keep their coils
  // ---- bank notes (t591u, Dominic): 'Withdraw as note' on the vault screen takes a stack out as one note (note:<item id>, its count = the items it stands for)
  // that sits in one backpack slot. A note can't be used or equipped; it trades at the Lumen Crystal and Theus takes pickaxe notes as payment; depositing it at
  // the vault turns it back into the items. Notes live in S.backpack like any item (hollowdeep.save.v1: an extra key, nothing renamed).
  const NOTE = 'note:', isNote = (id) => typeof id === 'string' && id.startsWith(NOTE), noteOf = (id) => id.slice(NOTE.length);
  const noteable = (id) => { const it = ITEMS[id]; return !!it && !isNote(id) && !it.tiered && it.kind !== 'teth' && it.unit !== 'm' && !isBase(id); };
  function noteDef(id) { const nid = NOTE + id; if (ITEMS[nid]) return nid; const it = ITEMS[id]; if (!it || !noteable(id)) return null; ITEMS[nid] = { name: it.name + ' (note)', short: (it.short || it.name) + ' note', emoji: '📜', col: '#e9dcb4', kind: 'note', of: id, note: true }; return nid; }
  function notesFix(b) { const Q = S.noteQ; if (Q) { for (const k of Object.keys(Q)) if (noteDef(noteOf(k))) { b[k] = (b[k] || 0) + Q[k]; delete Q[k]; } if (!Object.keys(Q).length) delete S.noteQ; }
    for (const k of Object.keys(b)) if (isNote(k) && !noteDef(noteOf(k))) { const q = S.noteQ || (S.noteQ = {}); q[k] = (q[k] || 0) + b[k]; delete b[k]; } } // (a note this build can't resolve is never dropped: it is quarantined whole in S.noteQ, saved, and comes back to the backpack once its item resolves again)
  const noteCount = (id) => Math.floor((bag()[NOTE + id]) || 0);
  const carried = (id) => get('bag', id) + noteCount(id); // (items + bank-note items carried, never the vault)
  function takeCarried(id, n) { n = Math.floor(n); if (!(n > 0) || carried(id) < n) return false; const a = Math.min(noteCount(id), n), b = n - a; if (a) add('bag', noteDef(id), -a); if (b) add('bag', id, -b); return true; } // notes first, then loose ones; Theus accepts the note itself (the unused part stays on the note)
  // ---- the vault rule (t591u, Dominic): nothing leaves the vault unless she is physically at a vault (within its interaction range) AND the Backpack ⇄ Vault
  // screen is open. Each opener passes its own live range check (open('xfer', near): the house Vault, a drop tether's Open vault, Ambrose at the bank); it is
  // re-checked on every take, so walking away with the screen open stops withdrawals. The one exception is the Ledge Tether draw (Craft.tetherDraw: Ledge
  // Tether coils only, e.g. a home strand swap or the Mole fetching tether; outside this file, a wired drill's coal push down its Ledge Tether strand, marked
  // VAULT-OK in explore.js). Every other take is backpack only.
  const atVault = () => { if (typeof ui === 'undefined' || ui.modal !== 'cx-xfer' || st.kind !== 'xfer' || typeof st.near !== 'function') return false; try { return !!st.near(); } catch (e) { return false; } };
  let TDRAW = 0, MDRAW = 0, UNDO = 0; const VBLOCK = []; function tetherDraw(fn) { TDRAW++; try { return fn(); } finally { TDRAW--; } }
  function moleDraw(fn) { MDRAW++; try { return fn(); } finally { MDRAW--; } } // (t598u: the Mole may fetch any vault item)
  const isTeth = (id) => !!(ITEMS[id] && ITEMS[id].kind === 'teth'); // (Ledge Tether coils: the only thing a tether draw may take from the vault)
  // (Dominic 4 Dec) Tether slots: an item tethered to a backpack Tether slot is drawn straight from the vault from anywhere (one shared pool, nothing moves into the backpack).
  // Only spending (take) and the slot's own draws (slotDraw) reach it; a withdraw to the backpack still needs the vault.
  let SDRAW = 0, NOROUTE = 0; function slotDraw(fn) { SDRAW++; try { return fn(); } finally { SDRAW--; } }
  const isSlotted = (id) => typeof TetherSlots !== 'undefined' && TetherSlots.isTethered(id);
  // (Dominic 4 Dec, 'send') every gain of a tethered item goes straight to its slot, which is the vault: a backpack add of it lands in the vault, from anywhere, full backpack or not.
  // NOROUTE: the few backpack writes that are not gains (a failed take putting back what it just took)
  const routed = (id) => NOROUTE === 0 && UNDO === 0 && isSlotted(id);
  function noRoute(fn) { NOROUTE++; try { return fn(); } finally { NOROUTE--; } }
  const vaultOK = (id) => atVault() || MDRAW > 0 || (TDRAW > 0 && isTeth(id)) || (SDRAW > 0 && isSlotted(id)) || UNDO > 0; // (UNDO: addAll putting back what it just stored, never a net take)
  function vSlot(id) { const [kind, key] = id.split(':'), v = vault(); return kind === 'ore' ? [v.ores, key] : kind === 'ingot' ? [v.ingots, key] : kind === 'tether' ? [v.coils, key] : kind === 'food' ? [v.food, key] : [v.gear, key]; }
  function get(where, id) { if (where === 'bag') return Math.floor(bag()[id] || 0); if (isNote(id)) return 0; /* (notes never sit in the vault) */ if (RES[id]) return Math.floor((S.res && S.res[RES[id]]) || 0); const [o, k] = vSlot(id); return Math.floor(o[k] || 0); }
  // ---- slot grids: the backpack has BAG_N slots, the vault VAULT_N. S.bagOrder / S.vaultOrder keep which kind sits in which slot (counts stay in S.backpack / the vault store).
  // (Dominic) Backpack: ores, coal, bars and every other non-tool item stack to STACK (500) per slot, the 501st starts a new slot; pickaxes and other tools take one slot each;
  // bits stack to 12 per slot; Ledge Tether length (metres) stacks in one slot. Vault: every kind sits in one slot, tools included, up to STACK_MAX (the largest exact whole number a save holds).
  const BAG_N = 20, VAULT_N = 2000, /* (t591u, Dominic) 2000 vault slots; the grid draws only the rows in view */ STACK = 500, STACK_DRILL = 12, STACK_FOOD = 10, STACK_MAX = Number.MAX_SAFE_INTEGER;
  const perSlot = (id) => { const it = ITEMS[id]; if (!it) return STACK; if (it.unit === 'm' || it.kind === 'note' || it.kind === 'coin') return STACK_MAX; /* (coins: no stacking limit) */ /* (a note: one slot, however many it stands for) */ if (it.kind === 'bit' || it.kind === 'drill') return STACK_DRILL; if (it.kind === 'food') return STACK_FOOD; /* (Dominic: food stacks to 10) */ return it.kind === 'tool' ? 1 : STACK; }; // (Dominic: bits stack to 12)
  const slotsFor = (where, id, c) => (c <= 0 ? 0 : where === 'bag' ? Math.ceil(c / perSlot(id)) : 1);
  // old saves (unlimited stacks): split the backpack into 500-slots and single tool slots once; whatever no longer fits goes to the vault, nothing is lost
  function migrateBagStacks() { if (typeof S === 'undefined' || !S || S.bagStackV >= 2) return; S.bagStackV = 2; S.bagStack500 = 1; /* v1: 500-slots + single tools; v2: stands / bits 12 per slot */ const b = bag(); let O = Array.isArray(S.bagOrder) ? S.bagOrder : [];
    const ids = Object.keys(b).filter((k) => b[k] > 0), eq = ids.filter((k) => equipped(k)), pri = [...new Set([...eq, ...O.filter((k) => k && ids.includes(k)), ...ids])];
    let free = BAG_N; const moved = {};
    for (const id of pri) { const c = Math.floor(b[id]), need = slotsFor('bag', id, c), got = Math.min(need, free), keep = Math.min(c, got * perSlot(id)); free -= got;
      if (keep < c) { const v = c - keep; if (vaultAdd(id, v)) { b[id] = keep; moved[id] = v; if (!keep) delete b[id]; } } }
    S.bagOrder = O.slice(0, BAG_N).map((k) => (k && b[k] > 0 ? k : null)); for (let i = 0; i < S.bagOrder.length; i++) if (S.bagOrder.indexOf(S.bagOrder[i]) !== i) S.bagOrder[i] = null;
    S.bagMoved = moved; }
  function vaultAdd(id, n) { if (n <= 0) return true; const O = order('vault'); if (!O.includes(id) && O.slice(0, VAULT_N).filter(Boolean).length >= VAULT_N) return false; if (RES[id]) { S.res[RES[id]] = Math.min(STACK_MAX, (S.res[RES[id]] || 0) + n); } else { const [o, k] = vSlot(id); o[k] = Math.min(STACK_MAX, (o[k] || 0) + n); } order('vault'); return true; }
  const vaultIds = () => Object.keys(ITEMS).filter((id) => get('vault', id) > 0);
  function order(where) { if (where === 'bag') migrateBagStacks(); const key = where === 'bag' ? 'bagOrder' : 'vaultOrder', N = where === 'bag' ? BAG_N : VAULT_N; let O = S[key]; if (!Array.isArray(O)) O = S[key] = [];
    if (where === 'bag') while (O.length < N) O.push(null); /* (the vault's 2000 slots are not padded in the save: a slot past the end is empty) */ const need = {}, cnt = {}; const ids = where === 'bag' ? Object.keys(bag()).filter((k) => bag()[k] > 0) : vaultIds(); for (const id of ids) need[id] = slotsFor(where, id, get(where, id));
    for (let i = O.length - 1; i >= 0; i--) { const id = O[i]; if (!id) continue; if (!need[id]) { O[i] = null; continue; } cnt[id] = (cnt[id] || 0) + 1; } // (a kind drops its last slots first when its count shrinks)
    for (let i = O.length - 1; i >= 0; i--) { const id = O[i]; if (id && cnt[id] > need[id]) { O[i] = null; cnt[id]--; } }
    for (const id of ids) while ((cnt[id] || 0) < need[id]) { const i = O.indexOf(null); if (i < 0 || i >= N) O.push(id); else O[i] = id; cnt[id] = (cnt[id] || 0) + 1; } // (an old save over the limit keeps its extra stacks until they empty)
    while ((where !== 'bag' || O.length > N) && O.length && O[O.length - 1] == null) O.pop(); return O; }
  // how many more of id the container takes: the backpack counts the spare room in its own slots of that kind plus every free slot; the vault, up to STACK_MAX
  function room(where, id) { if (where === 'bag' && routed(id)) return room('vault', id); /* (a tethered item's gains go to the vault) */ const O = order(where), N = where === 'bag' ? BAG_N : VAULT_N, c = get(where, id), free = N - O.slice(0, N).filter(Boolean).length;
    if (where !== 'bag') return O.includes(id) || free ? Math.max(0, STACK_MAX - c) : 0; const p = perSlot(id); if (p >= STACK_MAX) return O.includes(id) || free ? Math.max(0, STACK_MAX - c) : 0;
    return Math.max(0, slotsFor('bag', id, c) * p - c) + free * p; }
  function fits(where, id, n) { return room(where, id) >= Math.max(1, n || 1); }
  // (Dominic 4 Dec) gaining a rod (shop, anvil, grant) makes sure she has the shared Reel too: FishGear.ensure runs right after, once
  function add(where, id, n) { const r = add0(where, id, n); if (r && n > 0 && typeof FishGear !== 'undefined' && /^tool:rod_/.test(id)) queueMicrotask(FishGear.ensure); return r; }
  function add0(where, id, n) { if (where === 'bag' && n > 0 && routed(id) && fits('vault', id, n)) return add('vault', id, n); /* (Tether slots: a gain of a tethered item goes to the vault) */ if (isStand(id) || (TetherShelf.isId(id) && !TetherShelf.enabled())) return 0; /* (stands are gone; meters of tether shelved) */ if (where !== 'bag' && n < 0 && !vaultOK(id)) { VBLOCK.push([id, n, new Error().stack.split('\n')[2] || '']); if (VBLOCK.length > 20) VBLOCK.shift(); return 0; } /* (the vault rule) */ if (where !== 'bag' && isNote(id)) { if (n <= 0) return 0; return add('vault', noteOf(id), n); } /* (a note deposited = its items) */ if (n > 0 && (isBase(id) || isClimbPick(id) || !fits(where, id, n))) return 0; /* (base gear is always worn: never carried or stored; climbing picks retired) */ if (where === 'bag') { const b = bag(); b[id] = (b[id] || 0) + n; if (b[id] <= 0) delete b[id]; order('bag'); return n; } if (RES[id]) { S.res[RES[id]] = Math.max(0, (S.res[RES[id]] || 0) + n); order('vault'); return n; } const [o, k] = vSlot(id); o[k] = Math.max(0, (o[k] || 0) + n); if (!o[k]) delete o[k]; order('vault'); return n; }
  // all or nothing (several kinds into one container): any that does not fit undoes the rest
  function addAll(where, list) { const done = []; for (const [id, n] of list) { if (!(n > 0)) continue; if (!add(where, id, n)) { UNDO++; try { for (const [i2, n2] of done) add(where, i2, -n2); } finally { UNDO--; } return false; } done.push([id, n]); } return true; }
  function addUpTo(where, id, n) { const r = Math.min(Math.floor(n), room(where, id)); return r > 0 ? add(where, id, r) : 0; } // as many as fit (mining: the rest of that strike is left in the rock)
  const spare = (id) => get('bag', id) + ((TDRAW && isTeth(id)) || isSlotted(id) ? get('vault', id) : 0); // what can be spent, sold or moved: the backpack only (the vault rule; the Ledge Tether draw also reaches the vault); never the equipped gear
  const reelWorn = (id) => typeof FISH_GEAR !== 'undefined' && id === FISH_GEAR.REEL.id && typeof S !== 'undefined' && S && S.reel && !get('bag', id) && !get('vault', id); // equipped reel lives in Tool 2, not the backpack or vault
  const have = (id) => isClimbPick(id) ? 0 : get('bag', id) + get('vault', id) + (isNote(id) ? 0 : noteCount(id)) + (isBase(id) || (id && worn().pick === id) || reelWorn(id) ? 1 : 0); // owned, the equipped one included; climbing picks retired
  const TPICK = (k) => 'tool:tpick_' + k;
  function pickTier(k) { if (typeof S === 'undefined' || !S || have(TPICK(k)) <= 0) return 0; return Math.max(1, Math.min(10, Math.floor((S.tpicks && S.tpicks[k]) || 1))); } // the tiered pickaxe's own tier; no tiered pickaxe = T0
  // the equipped pickaxe's own tier: the tiered one only while it is the one in her hand (plain pickaxes are T0)
  function equippedPickTierN() { const g = typeof S !== 'undefined' && S && S.pickGrade; return g && S.pickEqT === g ? pickTier(g) : 0; }
  function take(id, n) { if (spare(id) < n) return false; const a = Math.min(get('bag', id), n); add('bag', id, -a); if (n - a && !slotDraw(() => add('vault', id, -(n - a)))) { noRoute(() => add('bag', id, a)); return false; } return true; } // (backpack first; the vault only inside tetherDraw or for a Tether-slot item)
  function move(from, to, id, n, asNote) { if (from === 'vault' && to === 'bag' && isSlotted(id) && !asNote && !st.note) return 0; /* (a tethered item stays in its slot's vault pool: nothing moves into the backpack) */ if (from !== 'bag' && !vaultOK(id)) { if (typeof ui !== 'undefined' && ui.modal === 'cx-xfer' && typeof toast === 'function') toast('🔒 Stand at the vault to take things out'); return 0; } if (asNote === undefined) asNote = from === 'vault' && to === 'bag' && st.note; const nid = asNote && from === 'vault' && noteable(id) ? noteDef(id) : null, tid = nid || id, rid = to === 'vault' && isNote(id) ? noteOf(id) : tid;
    n = Math.min(Math.floor(n), get(from, id), room(to, rid)); if (n <= 0) return 0; add(from, id, -n); add(to, rid, n); return n; } // (withdraw as note: the stack leaves as one note; a note deposited is its items again)
  function smLocked(r) { return !!r && (SMELT.includes(r) || SMITH.includes(r)) && recLocked(r); } // (furnace / anvil recipes under their Smithing level)
  function canMake(r, x) { return Object.keys(r.in).every((k) => spare(k) >= r.in[k] * x); }
  // (t591u + t592u, Dominic) how many the furnace / anvil can actually make: the backpack's ingredients AND backpack room for the output, made one at a time
  // (each one needs room before its ingredients are taken, as make() does). No fixed cap, never the vault. When the output has room for the lot it is just the
  // ingredient count; otherwise it is played out on a copy of the backpack (used-up ingredients can free a slot) and the real backpack is put back untouched.
  function maxMake(r) { if (smLocked(r)) return 0; let c = Infinity; for (const k in r.in) c = Math.min(c, Math.floor(get('bag', k) / r.in[k])); if (!(c > 0) || !ITEMS[r.out]) return 0; if (room('bag', r.out) >= c) return c;
    const b0 = bag(), o0 = S.bagOrder; S.backpack = Object.assign({}, b0); S.bagOrder = Array.isArray(o0) ? o0.slice() : o0; let n = 0;
    try { for (let g = 0; n < c && g < 1e5; g++) { if (room('bag', r.out) >= c - n) { n = c; break; } if (!fits('bag', r.out, 1)) break; for (const k in r.in) add('bag', k, -r.in[k]); add('bag', r.out, 1); n++; } } finally { S.backpack = b0; S.bagOrder = o0; }
    return n; }
  function make(r, x, dest) { if (x <= 0 || !canMake(r, x)) return 0; if (smLocked(r)) { if (typeof toast === 'function') toast('Unlock Lv ' + recLv(r)); return 0; } /* (t624u: the Smithing lock holds on every crafting path, not just the screens) */ if (!fits(dest === 'vault' ? 'vault' : 'bag', r.out, x)) return fullMsg(dest === 'vault' ? '🔒 Vault full' : FULL), 0; /* (room checked before any ingredient is taken) */ for (const k in r.in) take(k, r.in[k] * x); add(dest === 'vault' ? 'vault' : 'bag', r.out, x); if (typeof Skills !== 'undefined') Skills.awardCraft(r, x); return x; }
  // (Dominic) gold is the only free-to-play currency: everything is bought and sold for gold coins - (t575s2576) the 'Gold coins' backpack item only (src/gold.js Gold:
  // no purse). Lumen Crystals are premium only
  // (in-game purchase, 'Coming soon'); nothing in play gives them, and they buy looks only.
  const gold = () => (typeof Gold !== 'undefined' ? Gold.getGold() : 0), lum = gold; // (t575s2576) the coins in the backpack
  const COIN = '<img class="kCoin" src="assets/ui/icons/coin.webp" alt="gold">';
  if (typeof document !== 'undefined' && !document.getElementById('cxSkinCss')) { const e = document.createElement('style'); e.id = 'cxSkinCss'; e.textContent = '.cxsw{flex:none;width:30px;height:30px;border-radius:50%;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.55),transparent 45%),var(--c);box-shadow:inset 0 0 0 2px rgba(60,35,15,.55);margin-right:6px}.cxskH{margin:10px 0 4px;font-size:15px}.cxsoon{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;margin:6px 0;border-radius:10px;background:rgba(120,170,255,.14);box-shadow:inset 0 0 0 1px rgba(90,130,220,.35)}.cxsoon b{flex:1 1 100%}.cxsoon small{flex:1;opacity:.8}.cxgd{display:inline-flex;align-items:center}'; document.head.appendChild(e); }
  // ---- UI
  const st = { qty: 1, dest: 'bag', tab: 'skins', kind: null, acat: null, atool: null, menu: null, near: null }; // (acat: the anvil's open category, null = its category tiles)
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (n) => (n >= 1e4 ? Math.round(n / 1000) + 'k' : String(n));
  const ico = (id) => { const it = ITEMS[id] || { emoji: '📦', col: '#888' }; return `<span class="cxi" style="--c:${it.col}">${it.emoji}</span>`; };
  const nm = (id) => { const it = ITEMS[id]; return it ? (it.tiered ? `${TIERS[it.tier][1]} Pickaxe (T${pickTier(it.grade)})` : it.name) : id; };
  const qtyBar = () => /* (vault deposit / withdraw amounts; the furnace and anvil have their own batch picker) */ `<div class="cxq">${[1, 10, 100, 'all'].map((q) => `<button class="btn sm ${st.qty === q ? 'alt' : 'ghost'}" data-cx="qty" data-v="${q}">${q === 'all' ? 'All' : '×' + q}</button>`).join('')}</div>`;
  const destBar = () => `<div class="cxq"><span class="dim">Output to</span>${[['bag', '🎒 Backpack'], ['vault', '🔒 Vault']].map(([k, l]) => `<button class="btn sm ${st.dest === k ? 'alt' : 'ghost'}" data-cx="dest" data-v="${k}">${l}</button>`).join('')}</div>`;
  // ---- hand-drawn item icons (inline SVG): a wobbly inked outline over the item's colour, a highlight, per-kind drawings; jitter seeded by the id so each looks inked once
  const ICO = {};
  function svgIco(id) { if (ICO[id]) return ICO[id]; const it = ITEMS[id] || { kind: '?', col: '#888' }; let sd = 7; for (const ch of id) sd = (sd * 31 + ch.charCodeAt(0)) % 2147483647; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, j = (v) => (v + (R() - 0.5) * 1.6).toFixed(1);
    const c = it.col, ink = '#2a1d14', P = (pts) => 'M' + pts.map(([x, y]) => j(x) + ' ' + j(y)).join(' L') + ' Z', st = `stroke="${ink}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;
    let b = '';
    if (it.kind === 'ore') { const n = 9, pts = []; for (let k = 0; k < n; k++) { const a = k / n * 6.283 + 0.3, r = 11 + R() * 4; pts.push([24 + Math.cos(a) * r * 1.1, 26 + Math.sin(a) * r * 0.85]); } b = `<path d="${P(pts)}" fill="#8a8178" ${st}/><path d="M15 22 Q20 16 27 17" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="2"/>`; for (let k = 0; k < 5; k++) b += `<path d="${P([[14 + R() * 18, 20 + R() * 12], [17 + R() * 18, 22 + R() * 12], [15 + R() * 18, 25 + R() * 10]])}" fill="${c}" stroke="${ink}" stroke-width="1"/>`; }
    else if (it.kind === 'ingot') b = `<path d="${P([[9, 33], [39, 33], [34, 21], [14, 21]])}" fill="${c}" ${st}/><path d="${P([[14, 21], [34, 21], [31, 17], [17, 17]])}" fill="${c}" ${st} style="filter:brightness(1.25)"/><path d="M13 30 L35 30" stroke="rgba(255,255,255,.45)" stroke-width="2"/>`;
    else if (it.tool === 'pick') b = `<path d="M${j(15)} ${j(39)} L${j(31)} ${j(13)}" stroke="#7a5230" stroke-width="5" stroke-linecap="round"/><path d="M${j(15)} ${j(39)} L${j(31)} ${j(13)}" stroke="${ink}" stroke-width="1" fill="none"/><path d="M${j(13)} ${j(14)} Q${j(28)} ${j(4)} ${j(42)} ${j(17)} Q${j(30)} ${j(11)} ${j(13)} ${j(14)} Z" fill="${c}" ${st}/>`;
    else if (it.tool === 'climb') b = `<path d="M${j(18)} ${j(41)} L${j(26)} ${j(12)}" stroke="#7a5230" stroke-width="4.5" stroke-linecap="round"/><path d="M${j(25)} ${j(10)} Q${j(36)} ${j(9)} ${j(40)} ${j(19)} L${j(36)} ${j(17)} Q${j(32)} ${j(13)} ${j(26)} ${j(15)} Z" fill="${c}" ${st}/><path d="M${j(24)} ${j(12)} L${j(17)} ${j(8)}" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/><path d="M${j(13)} ${j(33)} Q${j(18)} ${j(37)} ${j(23)} ${j(33)}" stroke="#b89a62" stroke-width="3" fill="none"/>`;
    else if (it.tool === 'tlink') b = [0, 1, 2].map((k) => `<ellipse cx="${j(14 + k * 10)}" cy="${j(30 - k * 6)}" rx="7" ry="4.6" transform="rotate(-32 ${14 + k * 10} ${30 - k * 6})" fill="none" stroke="${ink}" stroke-width="5"/><ellipse cx="${14 + k * 10}" cy="${30 - k * 6}" rx="7" ry="4.6" transform="rotate(-32 ${14 + k * 10} ${30 - k * 6})" fill="none" stroke="${c}" stroke-width="2.6"/>`).join('');
    else if (it.tool === 'lifeline') { b = ''; for (let k = 0; k < 4; k++) b += `<ellipse cx="${j(24)}" cy="${j(25 + k * 1.2)}" rx="${15 - k * 3}" ry="${10 - k * 2}" fill="none" stroke="${ink}" stroke-width="5"/><ellipse cx="24" cy="${25 + k * 1.2}" rx="${15 - k * 3}" ry="${10 - k * 2}" fill="none" stroke="${c}" stroke-width="2.8"/>`; b += `<path d="M${j(36)} ${j(31)} Q${j(42)} ${j(38)} ${j(38)} ${j(43)}" stroke="${c}" stroke-width="3" fill="none"/>`; }
    else if (it.kind === 'drill') b = `<path d="M${j(16)} ${j(18)} L${j(10)} ${j(40)} M${j(16)} ${j(18)} L${j(22)} ${j(40)} M${j(16)} ${j(18)} L${j(28)} ${j(40)}" stroke="#5a5048" stroke-width="2.8" stroke-linecap="round" fill="none"/><path d="M${j(16)} ${j(18)} L${j(10)} ${j(40)} M${j(16)} ${j(18)} L${j(22)} ${j(40)} M${j(16)} ${j(18)} L${j(28)} ${j(40)}" stroke="${c}" stroke-width="1.6" fill="none"/><circle cx="${j(16)}" cy="${j(16)}" r="5.2" fill="#d8a440" ${st}/><circle cx="${j(16)}" cy="${j(11)}" r="2.1" fill="#5fe8f0"/>`;
    else if (it.kind === 'bit') b = `<path d="${P([[18, 36], [30, 36], [24, 8]])}" fill="${c}" ${st}/><rect x="${j(20)}" y="${j(34)}" width="8" height="5" rx="1" fill="#8a8d92" ${st}/><rect x="${j(22)}" y="${j(38)}" width="4" height="5" fill="#6a6d72" ${st}/>`;
    else b = `<rect x="12" y="14" width="24" height="22" rx="3" fill="${c}" ${st}/>`;
    return (ICO[id] = `<svg class="cxsv" viewBox="0 0 48 48" aria-hidden="true">${b}</svg>`); }
  const pic = (id, n) => { if (isNote(id)) return '<span class="cxi cxNote" aria-label="Bank note">📜</span>'; const it = ITEMS[id], a = it && it.tiered ? 'tool:pick_' + it.grade + '@t' + pickTier(it.grade) : id; return ((typeof itemIco === 'function' && itemIco(a, n)) || svgIco(it && it.tiered ? 'tool:pick_' + it.grade : a)) + tb(id); }; // (a tiered pickaxe: Art's painted icon for its tier, no tint)
  const tb = (id) => { const it = ITEMS[id]; return it && it.tiered ? `<b class="cxtb">T${pickTier(it.grade)}</b>` : ''; }; // the brass tier badge on a tiered pickaxe's icon
  const badge = (id, c) => { const it = ITEMS[id], m = it && it.unit === 'm'; return `<b class="cxct${m ? ' m' : ''}">${m ? fmtN(c) + ' m' : '×' + fmtN(c)}</b>`; };
  const fmtN = (n) => (n >= 1e9 ? (n / 1e9).toFixed(n >= 1e10 ? 0 : 1) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n >= 1e4 ? Math.floor(n / 1000) + 'k' : String(n));
  const EQUIP = { pick: ['pickGrade', 'setPick', 'Pickaxe'], tlink: ['tetherGrade', 'setTether', 'Tether'], sword: ['swordR', null, 'Tool 1 / Tool 2'], rod: ['rod', null, 'Tool 1'], reel: ['reel', null, 'Tool 2'] }; // (t791u: swords equip from the backpack too - Equip puts them in the first free hand)
  const equipped = (id) => !!id && (isBase(id) || worn().pick === id);
  const setPickLook = (g) => { if (typeof CharView !== 'undefined' && CharView.setPick) try { CharView.setPick(g); } catch (e) {} };
  // equip a pickaxe: it leaves the backpack (or the vault) for her hand; the one she held goes back to the backpack, or the swap is blocked when there is no room
  // (Dominic) Mining level to equip a pickaxe: Skills.PICK_USE_LEVELS by tier (Bronze 1 ... Ember Onyx 120); the Stickaxe (bare hands) has none. Only a new equip is
  // checked: a pickaxe already in her hand stays there and keeps mining (grandfathered)
  const pickNeed = (id) => { const it = ITEMS[id]; return it && it.tool === 'pick' && typeof Skills !== 'undefined' && Skills.PICK_USE_LEVELS ? Skills.PICK_USE_LEVELS[it.tier] || 1 : 1; };
  const pickLocked = (id) => typeof Skills !== 'undefined' && Skills.level && Skills.level('mining') < pickNeed(id);
  function equip(id) { const it = ITEMS[id]; if (isBase(id)) return true; if (!it || it.kind !== 'tool' || it.tool !== 'pick') return false; if (equipped(id)) { const g = TIERS[it.tier][0]; S.pickGrade = g; S.pickEqT = it.tiered ? g : null; setPickLook(g); return true; }
    if (pickLocked(id)) { if (typeof toast === 'function') toast('Unlock Lv ' + pickNeed(id)); return false; }
    const from = get('bag', id) > 0 ? 'bag' : get('vault', id) > 0 && vaultOK(id) ? 'vault' : null; if (!from) { if (get('vault', id) > 0) fullMsg('🔒 It is in the vault: take it out at the vault first'); return false; } const W = worn(), old = W.pick; if (!add(from, id, -1)) return false;
    if (old && !add('bag', old, 1)) { add(from, id, 1); return fullMsg(); }
    const g = TIERS[it.tier][0]; W.pick = id; S.pickGrade = g; S.pickEqT = it.tiered ? g : null; setPickLook(g); return true; }
  // (Dominic's bug: 'equipping the T10 didn't put my original pickaxe back') the character tab's grade chooser only changed the look (S.pickGrade), leaving the
  // old pickaxe in her hand slot unseen. Now picking a grade there equips the real item (the old one to the backpack); a save already out of step is put right
  // once: the pickaxe she shows is equipped for real if she owns it (the old one to the backpack, or the vault when the backpack is full), else the look goes back.
  const gradeOf = (id) => { const it = id && ITEMS[id]; return it && it.tool === 'pick' ? TIERS[it.tier][0] : 'stick'; };
  function ownedPick(g, tiered) { const ids = tiered ? [TPICK(g), 'tool:pick_' + g] : ['tool:pick_' + g, TPICK(g)]; for (const id of ids) if (ITEMS[id] && (get('bag', id) > 0 || (vaultOK(id) && get('vault', id) > 0))) return id; return null; } // (the vault rule: away from the vault only the backpack's)
  function equipGrade(g) { const W = worn(); if (g === 'stick') return W.pick ? unequip(W.pick) : true; if (gradeOf(W.pick) === g) return true;
    const id = ownedPick(g, true); if (!id) { if (typeof toast === 'function') toast('No ' + TIERS.find((t) => t[0] === g)[1] + ' pickaxe in the backpack'); return false; } return equip(id); }
  let syncing = false;
  function syncWorn() { if (syncing || typeof S === 'undefined' || !S || !S.worn || !S.pickGrade || !(S.wornV >= 1)) return; const W = S.worn, g = S.pickGrade, wg = gradeOf(W.pick); if (g === wg) return; syncing = true;
    try { const id = g !== 'stick' ? ownedPick(g, S.pickEqT === g) : null, old = W.pick;
      if (id) { const from = get('bag', id) > 0 ? 'bag' : 'vault'; if (!add(from, id, -1)) return; if (old) { if (fits('bag', old, 1)) add('bag', old, 1); else add('vault', old, 1); } W.pick = id; S.pickEqT = ITEMS[id].tiered ? g : null;
        S.wornFix = { at: new Date().toISOString(), now: id, back: old || null }; if (old && typeof toast === 'function') setTimeout(() => toast('🎒 ' + nm(old) + ' is back in your ' + (get('bag', old) > 0 ? 'backpack' : 'vault')), 0); }
      else { S.pickGrade = wg; S.pickEqT = W.pick && ITEMS[W.pick].tiered ? wg : null; setPickLook(wg); } } finally { syncing = false; } }
  // unequip: back into the backpack if it has room; full -> blocked with a short message (everywhere, the vault too: it never goes to the vault by itself)
  function unequip(id) { if (isBase(id)) return fullMsg('Everyone wears this one'); const W = worn(); if (!id || W.pick !== id) return false; if (!fits('bag', id, 1)) return fullMsg();
    add('bag', id, 1); W.pick = null; S.pickGrade = 'stick'; S.pickEqT = null; setPickLook('stick'); return true; }
  // (Dominic) no equipment row above the backpack grid: equipped gear just stays out of the grid and its slot count; unequip is on the character tab's pickaxe chooser
  // (t591u) the vault's 2000 slots scroll; only the rows in view (and a few either side) are in the page, the rest is padding (VG: row height, first row)
  const VG = { COLS: 5, ROWS: 14, rh: 64, r0: 0, top: 0 };
  function vaultGridHTML() { const O = order('vault'), n = Math.max(VAULT_N, O.length), R = Math.ceil(n / VG.COLS), r0 = Math.max(0, Math.min(VG.r0, R - VG.ROWS)), r1 = Math.min(R, r0 + VG.ROWS);
    return `<div class="cxvv" data-w="vault"><div class="cxg cxg-vault" data-w="vault" data-r0="${r0}" style="padding-top:${(r0 * VG.rh).toFixed(0)}px;padding-bottom:${((R - r1) * VG.rh).toFixed(0)}px">${slotsHTML('vault', O, r0 * VG.COLS, Math.min(n, r1 * VG.COLS), VAULT_N)}</div></div>`; }
  function vaultScroll(sc) { const g = sc.firstElementChild, c = g && g.querySelector('.cxs'); if (c) { const gap = parseFloat(getComputedStyle(g).rowGap) || 0, rh = c.offsetHeight + gap; if (rh > 8 && Math.abs(rh - VG.rh) > 0.5) { VG.rh = rh; VG.r0 = -1; } }
    VG.top = sc.scrollTop; const r0 = Math.max(0, Math.floor(VG.top / VG.rh) - 3); if (r0 === VG.r0) return; VG.r0 = r0; const box = document.createElement('div'); box.innerHTML = vaultGridHTML(); sc.replaceChild(box.firstElementChild.firstElementChild, g); }
  function vaultHook() { const sc = typeof document !== 'undefined' && document.querySelector('#modalBody .cxvv'); if (!sc || sc.__v) return; sc.__v = 1; sc.scrollTop = VG.top; sc.addEventListener('scroll', () => vaultScroll(sc), { passive: true }); vaultScroll(sc); }
  function slotsHTML(where, O, i0, i1, N) { let h = ''; const seen = {}; if (where === 'bag') for (let i = 0; i < i0; i++) if (O[i]) seen[O[i]] = (seen[O[i]] || 0) + 1;
    for (let i = i0; i < i1; i++) { const id = O[i]; let c = id ? get(where, id) : 0, first = true; if (id && where === 'bag') { const j = seen[id] || 0, p = perSlot(id); seen[id] = j + 1; first = !j; c = p >= STACK_MAX ? c : Math.max(0, Math.min(p, c - j * p)); }
      const one = id && where === 'bag' && perSlot(id) === 1; h += `<div class="cxs${id ? ' full' : ''}${i >= N ? ' over' : ''}${one ? ' one' : ''}${id && isNote(id) ? ' note' : ''}" data-w="${where}" data-s="${i}"${id ? ` data-id="${id}" data-n="${c}" title="${esc(nm(id))}"` : ''}>${id ? pic(id, c) + (one ? '' : badge(id, c)) : ''}</div>`; }
    return h; }
  function gridHTML(where) { if (where !== 'bag') return vaultGridHTML(); const O = order(where), N = BAG_N; return `<div class="cxg cxg-${where}" data-w="${where}">` + slotsHTML(where, O, 0, Math.max(N, O.length), N) + '</div>'; }
  const used = (w) => order(w).filter(Boolean).length;
  // the Backpack shows only what she carries; the Ledge Vault sits beside it only on the vault's own Backpack ⇄ Vault screen (xfer)
  // (Dominic: field-kit skin, Art's B_* concepts) a brass gauge for slot counts: needle sweeps with how full it is; the numbers are live
  const gauge = (n, N) => `<span class="kGauge" style="--g:${Math.min(1, n / N).toFixed(3)}" role="img" aria-label="${n} of ${N} slots used"><i></i><b>${n} / ${N}</b></span>`;
  function gridsHTML(inModal, xfer) {
    let h = `<div class="cxp cxgrid kKit" data-cxv="${xfer ? 'xfer' : 'bag'}"><div class="kPanel kLeather"><div class="row between kHead"><h2>Backpack</h2>${xfer ? '' : gauge(used('bag'), BAG_N)}${inModal ? '<button type="button" class="navBtn navClose kX" data-cx="close" aria-label="Close"></button>' : ''}</div>`;
    h += (xfer ? '' : `<div class="dim kSub">What Wren carries. Tap an item for its options.${typeof Skills !== 'undefined' ? ' · ' + Skills.uiLine() : ''}</div>`) + gridHTML('bag') + (typeof TetherSlots !== 'undefined' ? TetherSlots.rowHTML(xfer) : '') + (xfer ? '' : `<div class="kFoot">${typeof TetherSlots !== 'undefined' ? TetherSlots.CFG.TEXT.foot : 'Ores, coal and bars stack to 500 per slot. Bits stack to 12. Food stacks to 10.'}</div>`) + '</div>';
    if (xfer) h += `<div class="kSwap"><span class="kPlate">⇄</span></div><div class="kPanel kLeather vaultpanel"><div class="row between kHead"><h2>Ledge Vault</h2><button class="btn sm ${st.note ? 'alt' : 'ghost'} cxnoteT" data-cx="note" aria-pressed="${st.note ? 'true' : 'false'}">📜 Withdraw as note${st.note ? ': on' : ''}</button></div>` + gridHTML('vault') + '</div>';
    h += st.menu && (xfer || st.menu.w === 'bag') ? menuHTML() : ''; return h + '</div>'; }
  const TIER_N = (it) => { if (!it) return ''; if (it.tier != null && TIERS[it.tier]) return TIERS[it.tier][1]; const g = it.grade; const T = g && TIERS.find((q) => q[0] === g); return T ? T[1] : (it.short || g || ''); };
  const KIND_N = { ore: 'Ore', ingot: 'Ingot', tool: 'Tool', teth: 'Ledge Tether', bit: 'Drill bit', drill: 'Drill' };
  function itemStats(id, c) {
    const it = ITEMS[id] || {}, o = [];
    const where = (st.menu && st.menu.w) === 'vault' ? 'Vault' : 'Backpack';
    o.push(['Held', (it.unit === 'm' ? fmtN(c) + ' m' : '×' + fmtN(c)) + ' in ' + where]);
    const tn = it.climbGear || it.kind === 'food' ? '' : TIER_N(it); if (tn) o.push(['Tier', tn]); // food.tier is the meal's level, not a metal grade if (it.climbGear) o.push(['Look', SKIN_NAME(it.tool === 'climb' ? 'climb' : 'tlink', S[it.tool === 'climb' ? 'climbGrade' : 'tetherGrade'] || SKIN_BASE[it.tool === 'climb' ? 'climb' : 'tlink'])]);
    if (it.tiered && typeof Skills !== 'undefined' && Skills.multLabel) { const t = pickTier(it.grade); o.push(['Upgrade', 'T' + t + ' \u00b7 ' + Skills.multLabel(Skills.tierMult(t)) + ' mining']); }
    if (it.sword && typeof Combat !== 'undefined') { const t = it.grade === 'stick' ? 0 : swordTier(it.grade), a = Combat.fmt(Combat.swordStats(it.grade, t)), p = Combat.fmt(Combat.pairStats(it.grade, t)); // (combat design) per sword + the L + R pair
      o.push(['Sword T' + t, 'Str ' + a.str + ' \u00b7 Acc ' + a.acc + ' \u00b7 HP ' + a.hp]); o.push(['Pair (L+R)', 'Str ' + p.str + ' \u00b7 Acc ' + p.acc + ' \u00b7 HP ' + p.hp]); o.push(['Equip', 'Combat Lv ' + Combat.swordUnlock(it.grade) + (Combat.canEquip(it.grade) ? '' : ' (\ud83d\udd12 locked)')]); }
    if (it.rod) o.push(['Needs', FISHING_CFG.NAME + ' Lv ' + (ROD_CFG.GRADES[it.grade].need || 1) + (ROD_CFG.ENFORCE ? '' : ' (coming soon)')]);
    if (it.kind && KIND_N[it.kind]) o.push(['Kind', KIND_N[it.kind]]);
    if (it.kind === 'tool' && EQUIP[it.tool]) o.push(['Slot', EQUIP[it.tool][2]]);
    if (it.kind === 'bit' && typeof Explore !== 'undefined' && Explore.BITS) { const b = Explore.BITS.find((q) => q.k === it.grade); if (b) { o.push(['Rate', '1/3 of your ore/h on that ore']); o.push(['Burn', b.burn + ' coal/h']); const need = Explore.bitPushNeed && Explore.bitPushNeed(it.grade); if (need) o.push(['Push strand', 'Needs ' + need.name + ' Ledge Tether (' + need.burn + ' coal/h)']); } }
    return o;
  }
  function itemBlurb(id, w) {
    const it = ITEMS[id] || {}; const req = it.kind === 'tool' && it.tool === 'pick' ? ` Mining Lv ${pickNeed(id)} to equip${pickLocked(id) && !equipped(id) ? ` (🔒 Unlock Lv ${pickNeed(id)})` : ''}.` : '';
    if (req) return (it.tiered ? 'Its tier lives on this pickaxe. Equip it to mine; trade it with players at the Colossus Exchange (the shop will not buy it).' : 'Equip it to mine ore out on the map.') + req;
    if (it.rod || it.fishGear || it.kind === 'food') return ''; // (Dominic: no descriptions in the backpack; cooked food shows Eat, not a blurb)
    if (it.sword) return 'Equip it in Tool 1 / Tool 2 (Character tab, or Equip here; not with the two-handed pickaxe): each sword carries half its grade\u2019s Strength / Accuracy / HP, the pair sums them. Combat Lv ' + (typeof Combat !== 'undefined' ? Combat.swordUnlock(it.grade) : 1) + ' to equip.';
    if (it.kind === 'bit') return 'Set the bit up on a nearby ore. The drill draws coal from the vault and teleports ore back to the vault.';
    if (it.kind === 'teth') return 'The same braid as the door tethers. Lay a drop tether from the backpack on the map, or use the coil to upgrade a strand.';
    if (it.kind === 'bit') return 'Fits any placed stand. Swap or pick it up at the drill itself.';
    if (it.tiered) return 'Its tier lives on this pickaxe. Equip it to mine; trade it with players at the Colossus Exchange (the shop will not buy it).';
    if (it.kind === 'tool' && it.tool === 'pick') return 'Equip it to mine ore out on the map.';
    if (it.climbGear) return 'Everyone carries these; they climb the same in any look. New looks are cosmetic skins at the Lumen Crystal.';
    if (it.winch) return 'The ascender winch on your hip. Everyone carries an Iron Winch; it reels you up the rope at the same speed for everyone.';
    if (it.kind === 'ore') return w === 'bag' ? 'Carried in the backpack. Smelt it at the Ledge, or move it to the vault (Backpack ⇄ Vault).' : 'Stored in the Ledge vault.';
    if (it.kind === 'ingot') return w === 'bag' ? 'Smelted metal, ready to smith. Move it to the vault at the Ledge (Backpack ⇄ Vault).' : 'Stored in the Ledge vault.';
    return w === 'bag' ? 'Carried in the backpack. Move it to the vault at the Ledge (Backpack ⇄ Vault).' : 'Stored in the Ledge vault.';
  }
  // (t662u, Dominic: no descriptive text on the vault screen) Art's item tab v2 still shows the flavour line on the transfer card; how-to blurbs stay off
  function infoHead(id, c) { // (Art, item tab v2) medallion + count, name, kind chip, one flavour line, the stats that matter
    const it = ITEMS[id] || {}, T = ITEM_TAB, col = it.col || '#b08a4a', fd = it.kind === 'food' && typeof FishFood !== 'undefined' && FishFood.foodOfId ? FishFood.foodOfId(id) : null;
    const name = it.tiered ? `${TIERS[it.tier][1]} Pickaxe` : it.name;
    const kind = it.kind === 'tool' ? (it.tool === 'pick' ? 'Pickaxe' : it.sword ? 'Sword' : it.rod ? 'Fishing rod' : it.reel ? 'Reel' : it.fishGear ? 'Tool' : 'Gear') : (T.KIND[it.kind] || 'Item');
    const lvTile = (need, lbl, locked) => `<div class="itS${locked ? ' lk' : ''}">${locked ? `<img src="${T.IC.lock}" alt="">` : ''}<b>Lv ${need}</b><small>${lbl} to equip</small></div>`, tile = (ico, v, l, cls) => `<div class="itS ${cls || ''}">${ico ? `<img src="${ico}" alt="">` : ''}<b>${v}</b><small>${l}</small></div>`;
    const X = !!(st.menu && st.menu.x), chips = [fd ? `<img class="itp" src="${T.PILL[fd.rarity]}" alt="${esc(fd.rarity)}">` : '', `<span class="itk"><i style="background:${col}"></i>${kind}</span>`]; let tiles = [];
    if (it.sword && typeof Combat !== 'undefined') { const t = it.grade === 'stick' ? 0 : swordTier(it.grade), a = Combat.fmt(Combat.swordStats(it.grade, t)), lk = !Combat.canEquip(it.grade); chips.push(`<span class="itk">T${t}</span>`, `<span class="itk${lk ? ' lk' : ''}">${lk ? `<img class="itl" src="${T.IC.lock}" alt="">` : ''}Combat Lv ${Combat.swordUnlock(it.grade)}</span>`);
      tiles = [tile('', a.str, 'Str', 'col'), tile('', a.acc, 'Acc', 'col'), tile('', a.hp, 'HP', 'col')]; }
    else if (it.kind === 'bit' && typeof Explore !== 'undefined' && Explore.BITS) { const b = Explore.BITS.find((q) => q.k === it.grade); if (b) tiles = [tile(T.IC.speed, '\u2153', 'Ore / hour'), tile(T.IC.burn, b.burn, 'Coal / hour')]; }
    else if (it.tiered && typeof Skills !== 'undefined') { const t = pickTier(it.grade), lk = pickLocked(id) && !equipped(id); tiles = [tile('', Skills.multLabel ? Skills.multLabel(Skills.tierMult(t)).replace('x', '\u00d7') : '', 'Mining'), lvTile(pickNeed(id), 'Mining', lk)]; }
    else if (it.rod) tiles = [lvTile(ROD_CFG.GRADES[it.grade].need || 1, FISHING_CFG.NAME, false)];
    else if (fd) tiles = [tile(T.IC.heal, '+' + FishFood.hpOf(fd.tier, fd.rarity), 'HP'), tile(T.IC.bond, FishFood.bondOf(fd.tier, fd.rarity), 'Bond XP')];
    const fl = T.FLAVOUR[id] || (fd && T.FLAVOUR['food:' + fd.tier]) || T.FLAVOUR_KIND[it.kind] || T.FLAVOUR_KIND.tool;
    return `<div class="itH"><div class="itM${fd ? ' r-' + fd.rarity : ''}" style="--tc:${col}">${pic(id, c)}${badge(id, c)}</div><div class="itN"><b>${esc(name)}</b><div class="itC">${chips.join('')}</div></div></div><i class="itD"></i><p class="itF">${esc(fl)}</p>${tiles.length && !X ? `<div class="itT">${tiles.join('')}</div>` : ''}`;
  }
  const itb = (cls, ico, label, attrs) => `<button class="btn itb ${cls}" ${attrs || ''}>${ico ? `<img src="${ico}" alt="">` : ''}<span>${label}</span></button>`;
  // (Dominic) Drop: any backpack item can be thrown away for good from its tap menu, after a confirm (how many, for a stack); what she has equipped is not in the
  // backpack, so it can't be dropped until it is unequipped
  function menuHTML() { const m = st.menu; if (m.del && m.w === 'bag' && !m.x) return delHTML(m.id); const h = menuHTML0(); if (m.w !== 'bag' || m.x || get('bag', m.id) <= 0 || (ITEMS[m.id] && ITEMS[m.id].keep)) return h;
    const i = h.lastIndexOf(itb('sec can', '', 'Cancel', 'data-cx="mclose"')); return i < 0 ? h : h.slice(0, i) + itb('sec drop kDrop', ITEM_TAB.IC.drop, 'Drop', `data-cx="del" data-id="${m.id}"`) + h.slice(i); }
  function delHTML(id) { const c = get('bag', id), u = ITEMS[id] && ITEMS[id].unit === 'm' ? ' m' : '', Q = c > 1 ? [...new Set([1, 10, c].filter((q) => q <= c))] : [1];
    return `<div class="cxmenu cxdel itc" data-w="bag" data-id="${id}">${infoHead(id, c)}<p class="itAsk">Drop for good?</p><div class="cxacts">`
      + Q.map((q) => itb('sec drop', ITEM_TAB.IC.drop, `${q === c && c > 1 ? 'All ' + q : 'Drop ' + q}${u}`, `data-cx="delok" data-id="${id}" data-n="${q}"`)).join('')
      + `<i class="itBr"></i>${itb('sec can', '', 'Cancel', 'data-cx="mclose"')}</div></div>`; }
  function drop(id, n) { const c = get('bag', id); n = Math.min(Math.floor(n) || 0, c); if (n <= 0) return 0; add('bag', id, -n); if (typeof save === 'function') save(); return n; }
  const eqd = (id) => (typeof Equip !== 'undefined' && ITEMS[id] && (ITEMS[id].sword || ITEMS[id].rod || ITEMS[id].reel) ? Equip.isEquipped(id) : equipped(id)); // (t791u) a sword is equipped while it is in a hand (it stays in the backpack)
  function menuHTML0() { const { w, id } = st.menu, c = get(w, id), to = w === 'bag' ? 'Vault' : 'Backpack', it = ITEMS[id], E = it && it.kind === 'tool' && EQUIP[it.tool], IC = ITEM_TAB.IC;
    if (it && it.kind === 'bit' && !(st.menu && st.menu.x)) return drillMenuHTML(id, c);
    if (it && it.kind === 'teth' && !st.menu.x) return dropMenuHTML(id, c); // drop-tether confirm only in the backpack; the vault transfer screen needs Move (length / all)
    const u = it && it.unit === 'm' ? ' m' : '', X = st.menu.x, dIco = w === 'bag' ? IC.toVault : IC.toBag;
    const qty = X ? `<div class="itQ"><span class="itQl"><img src="${dIco}" alt="">To ${to}</span>${[1, 10].map((q) => `<button class="btn" data-cx="mv" data-n="${q}" ${c >= q ? '' : 'disabled'}>${q}${u}</button>`).join('')}<input class="cxin" type="number" min="1" max="${c}" value="${Math.min(c, 5)}" inputmode="numeric"><button class="btn" data-cx="mvc">Move</button></div>` : '';
    const eqLbl = E ? (it.tool === 'pick' && !equipped(id) && pickLocked(id) ? itb('sec', IC.lock, `Lv ${pickNeed(id)}`, `data-cx="equip" data-id="${id}" disabled`) : eqd(id) ? itb('sec', IC.equip, 'Equipped', `data-cx="equip" data-id="${id}" disabled`) : itb('pri', IC.equip, 'Equip', `data-cx="equip" data-id="${id}"`)) : '';
    const eat = (it && it.kind === 'food' && it.cooked && w === 'bag' && !X ? itb('pri eat sm alt', IC.heal, 'Eat', `data-cx="eat" data-id="${id}"`) : '');
    const alcP = it && it.kind === 'alchemy' && w === 'bag' && !X && typeof Alchemy !== 'undefined' ? Alchemy.parse(id) : null, alcR = alcP && alcP.r, AT = alcR ? Alchemy.CFG.TEXT : null; // (Alchemy) drink / eat / coat a sword from the backpack (src/alchemy.js)
    const alc = !alcR || alcR.s === 'int' ? '' : alcR.s === 'coat' ? AT.TOOL.map((t, i) => itb('pri sm', '', t, `data-cx="alc" data-h="${i ? 'R' : 'L'}" data-id="${id}"`)).join('') : itb('pri eat sm alt', IC.heal, alcR.s === 'food' || alcR.s === 'fire' ? AT.EAT : AT.DRINK, `data-cx="alc" data-id="${id}"`);
    return `<div class="cxmenu itc" data-w="${w}" data-id="${id}">${infoHead(id, c)}${qty}` +
      `<div class="cxacts">` +
      (it && it.open ? itb('pri', IC.fish, FISH_GEAR.TEXT.open, `data-cx="open" data-id="${id}"`) : '') + eqLbl + eat + alc +
      (X ? itb('pri', dIco, `All \u2192 ${to}`, `data-cx="mv" data-n="all"`) : '') +
      `${itb('sec can', '', 'Cancel', 'data-cx="mclose"')}</div></div>`; }
  // a drill bit's menu: the nearest drill-free ore within a 5 s walk at her run speed (type + walked distance), or why not; confirm walks her there and sets the bit up (no stand; t860u)
  function drillMenuHTML(id, c) { const X = typeof Explore !== 'undefined' && Explore.drillNear ? Explore.drillNear() : { err: 'explore' }, ok = !X.err && c > 0, it = ITEMS[id];
    const near = X.err === 'explore' ? '' : X.err ? `<div class="cxnear none">No ore within a 5 s walk</div>` : `<div class="cxnear">${pic('ore:' + X.type)}<span><b>${esc(X.name)} ore</b><small>${X.m} m away \u00b7 ${X.s} s walk</small></span></div>`;
    return `<div class="cxmenu cxdrill itc" data-w="${st.menu && st.menu.w || 'bag'}" data-id="${id}">${infoHead(id, c)}${st.menu && st.menu.x ? '' : near}` +
      `<div class="cxacts">${itb('pri cxdset', ITEM_TAB.IC.drill, 'Set up drill', `data-cx="dset" ${ok ? '' : 'disabled'}`)}${itb('sec can', '', 'Cancel', 'data-cx="mclose"')}</div></div>`; }
  // the Mithril Ledge Tether coil: 'Create a drop Ledge tether here?' - the length the rope needs from the Ledge door to her spot vs what is left on the coil
  function dropMenuHTML(id, c) { const X = typeof Explore !== 'undefined' && Explore.dropNeed ? Explore.dropNeed(id) : { err: 'explore' }, ok = !X.err && X.ok;
    const info = X.err ? `<div class="cxnear dim">Lay a drop tether out on the map: open the map in Character view, then pick the coil from 🎒 Bag.</div>` : `<div class="cxnear${X.ok ? '' : ' none'}">🪢<span><b>Create a drop Ledge tether here?</b><small>${esc(X.name)} · needs ${X.need} m from the Ledge door · ${X.have} m on the coil</small></span></div>${X.ok ? '' : '<div class="cxnear none">⛔ Not enough tether</div>'}`;
    return `<div class="cxmenu cxdrop itc" data-w="bag" data-id="${id}">${infoHead(id, c)}${info}` +
      `<div class="cxacts">${itb('pri cxdset', ITEM_TAB.IC.drill, 'Create drop tether', `data-cx="dropok" data-id="${id}" ${ok ? '' : 'disabled'}`)}${itb('sec can', '', 'Cancel', 'data-cx="mclose"')}</div></div>`; }

  function bagHTML(inModal) { if (st.menu && st.menu.w !== 'bag') st.menu = null; return gridsHTML(inModal, false); } // the Backpack (tab, modal, map sheet): carried items only, never the vault
  function xferHTML() { return gridsHTML(true, true); }
  // the Backpack as a bottom sheet over the map's Character view (about a third of the screen) until closed
  function sheetHTML() { return `<div class="bsh"><button type="button" class="navBtn navClose bsx kX" data-cx="sclose" aria-label="Close the backpack"></button></div><div class="bsb cxgrid" data-cxv="sheet">${gridHTML('bag')}${typeof TetherSlots !== 'undefined' ? TetherSlots.rowHTML(false) : ''}${st.menu && st.menu.w === 'bag' ? menuHTML() : ''}</div>`; } // map sheet: all 20 slots, no title / gauge / footer, no scroll
  function pinBagScroll(on) { document.documentElement.classList.toggle('bag-open', !!on); const pin = () => { if (window.scrollX || window.scrollY) window.scrollTo(0, 0); }; if (st._pin) { window.removeEventListener('scroll', st._pin); st._pin = null; } pin(); if (on) window.addEventListener('scroll', st._pin = pin, { passive: true }); }
  function sheet(on) { let el = document.getElementById('bagSheet'); if (!el && on) { el = document.createElement('div'); el.id = 'bagSheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Backpack'); }
    if (el && on) { const cw = document.getElementById('charWrap'), par = cw && !cw.classList.contains('hidden') && cw.classList.contains('solo') ? cw : (document.getElementById('cityWrap') || document.body); if (el.parentNode !== par) par.appendChild(el); } // (t800u: the Character tab opens the map's sheet over itself)
    if (on && typeof Skills !== 'undefined' && Skills.screenOn && Skills.screenOn()) Skills.screen(false);
    st.sheet = !!on; st.menu = null; pinBagScroll(!!on); if (!el) return false; el.classList.toggle('on', !!on); el.innerHTML = on ? sheetHTML() : ''; const b = document.getElementById('exBagBtn'); if (b) b.classList.toggle('sel', !!on); return !!on; }
  const sheetOn = () => !!st.sheet;
  // long-press opens the stack menu; a plain tap moves the whole stack
  let lp = null; const LP_MS = 450;
  document.addEventListener('pointerdown', (e) => { const t = e.target.closest('.cxs.full'); if (!t) return; lp = { t, x: e.clientX, y: e.clientY, fired: false, tm: setTimeout(() => { if (!lp) return; lp.fired = true; const cv = t.closest('[data-cxv]'); st.menu = { w: t.dataset.w, id: t.dataset.id, x: !!cv && cv.dataset.cxv === 'xfer' }; refresh(); }, LP_MS) }; });
  document.addEventListener('pointermove', (e) => { if (lp && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10) { clearTimeout(lp.tm); lp = null; } });
  document.addEventListener('pointerup', () => { if (lp && !lp.fired) clearTimeout(lp.tm); });
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('.cxs')) e.preventDefault(); });
  document.addEventListener('click', (e) => { const t = e.target.closest('.cxs.full'); if (!t) return; if (lp && lp.fired) { lp = null; return; } lp = null; const w = t.dataset.w, id = t.dataset.id, to = w === 'bag' ? 'vault' : 'bag', cv = t.closest('[data-cxv]'); if ((ITEMS[id] && ITEMS[id].kind === 'teth') || !cv || cv.dataset.cxv !== 'xfer') { st.menu = { w, id, x: !!cv && cv.dataset.cxv === 'xfer' }; return refresh(); }
    const n = move(w, to, id, w === 'bag' && t.dataset.n ? +t.dataset.n : get(w, id)); if (!n && typeof toast === 'function') toast(to === 'bag' ? '🎒 Backpack is full - free a slot first' : '🔒 Vault is full'); refresh(); });
  const cost = (r, x) => Object.keys(r.in).map((k) => `<span class="cxc${spare(k) >= r.in[k] * x ? '' : ' short'}">${ico(k)}${r.in[k] * x} ${esc(ITEMS[k].short)}<small>/${fmt(spare(k))}</small></span>`).join(''); // (backpack counts: the furnace and anvil take from the backpack only)
  // ---- batch crafting (t591u + t592u, Dominic): pick how many (1 / 5 / 10 / All, − / +, or type it; never more than maxMake), then they are made one at a
  // time, BATCH_MS (exactly 1 s, t599u) each, with a progress bar and Cancel; stopping (Cancel, running short) keeps everything already made; t600u: starting closes the window (HUD pill until done). Backpack only.
  // (t599u) While a batch runs she works the whole time: hammering at the anvil, hands in and out of the furnace (CharView work loop, one loop per item;
  // CC0 Quaternius clips, see CREDITS.md). The walk-in / walk-out movement is still left out (Dominic will revisit it).
  const BATCH_MS = 1000, BQ = { k: null, i: -1, n: 1, q: false }, JOB = { on: false, kind: null, i: -1, n: 0, done: 0, t0: 0, tm: 0, last: null };
  const recOf = (k, i) => (k === 'furnace' ? SMELT : k === 'anvil' ? SMITH : [])[i] || null;
  const clampN = (n, cap) => Math.max(1, Math.min(Math.max(1, cap), Math.floor(+n) || 1));
  const tNow = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  // ---- the furnace / anvil screens (Art's approved mocks, /workspace/mia/ui/smithing: default, selected, quantity; Dominic t434: no job screen - Start closes the
  // window and the progress lives only in the HUD pill). The window is the station: the painted furnace / anvil fills the top, a leather tray below holds the 4x2
  // recipe grid, the backpack ingredients, the quantity and Start. Backpack only (from and into the backpack, as before); locked recipes say "Unlock Lv N".
  const SMA = 'assets/ui/smithing/';
  const recG = (r) => String(r.out).replace(/^ingot:|^bit:|^tool:(pick|sword|rod)_/, '');
  const recOff = (r) => (r && r.tool && typeof Skills !== 'undefined' && Skills.TOOL_OFFSETS && Skills.TOOL_OFFSETS[r.tool]) || 0; // (pick 0, bit +5; swords have no offset)
  const recLv = (r) => ((typeof Skills !== 'undefined' && Skills.smithLevel ? Skills.smithLevel(recG(r)) : 1) + recOff(r)); // (t624u: Skills.SMITH_LEVELS for a grade's bar and its pickaxe; a bit is bar + TOOL_OFFSETS.bit)
  const recXp = (r) => { let xp = 0; if (r && r.in && typeof Skills !== 'undefined' && Skills.ANVIL_XP) for (const k in r.in) if (k.indexOf('ingot:') === 0) { const b = k.slice(6); if (Skills.ANVIL_XP[b] != null) xp += Skills.ANVIL_XP[b] * r.in[k]; } return xp; };
  const recLocked = (r) => typeof Skills !== 'undefined' && typeof Skills.level === 'function' && Skills.level('smithing') < recLv(r);
  const fmtExact = (n) => String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const smIco = (id) => (typeof itemIco === 'function' && itemIco(id)) || ico(id);
  const smShort = (r) => { const t = TIERS.find((q) => q[0] === recG(r)); return t ? (t[0] === 'onyx' ? 'Onyx' : t[1]) : nm(r.out); };
  const smList = (kind, cat) => (kind === 'furnace' ? SMELT : SMITH).map((r, i) => [r, i]).filter(([r]) => kind === 'furnace' || r.tool === (cat || 'pick'));
  function smWhy(r) { let c = Infinity, k0 = null; for (const k in r.in) { const m = Math.floor(get('bag', k) / r.in[k]); if (m < c) { c = m; k0 = k; } }
    const m = maxMake(r), fr = Math.max(0, BAG_N - used('bag')); if (c > 0 && m < c) return m > 0 ? `limited by ${fmtN(fr)} free backpack slot${fr === 1 ? '' : 's'}` : 'backpack full';
    return k0 && ITEMS[k0] ? (ITEMS[r.out].tool ? `${fmtN(fr)} backpack slot${fr === 1 ? '' : 's'} free` : 'limited by ' + ITEMS[k0].name.toLowerCase()) : ''; }
  function smCell(kind, r, i) { const lk = recLocked(r), cap = lk ? 0 : maxMake(r), on = BQ.k === kind && BQ.i === i;
    return `<button class="smC${on ? ' on' : ''}${lk ? ' lk' : ''}" type="button" data-cx="make" data-k="${kind}" data-i="${i}" data-out="${r.out}" ${lk ? 'disabled aria-disabled="true"' : ''} aria-pressed="${on}"><span class="smI">${smIco(r.out)}${lk ? '<b class="smLk" aria-hidden="true"></b>' : ''}</span><b class="smN">${esc(smShort(r))}</b><small class="${lk ? 'lv' : cap > 0 ? 'ok' : 'no'}">${lk ? 'Unlock Lv ' + recLv(r) : cap > 0 ? 'Max ' + fmtN(cap) : 'Need more'}</small></button>`; }
  function smIng(r, x) { return `<div class="smP smIng"><h4>In backpack</h4>${Object.keys(r.in).map((k) => { const need = r.in[k] * Math.max(1, x), own = get('bag', k); return `<div class="smRow"><span class="smRi">${smIco(k)}</span><span class="smRn">${esc(ITEMS[k].name)}</span><small class="${own >= need ? '' : 'no'}">${fmtN(need)} needed · ${fmtN(own)} owned</small></div>`; }).join('')}</div>`; }
  function smGo(kind, r, x, cap) { const F = kind === 'furnace', busy = JOB.on, ok = !!r && cap > 0 && !busy && !recLocked(r), it = r && ITEMS[r.out];
    const sub = busy ? `${JOB.kind === 'furnace' ? 'Smelting' : 'Smithing'} ${JOB.done}/${JOB.n} - wait or cancel` : !r ? 'Pick a recipe first' : cap > 0 ? `${fmtN(x)} ${esc(F ? smShort(r) : smShort(r) + ' pickaxe' + (x === 1 ? '' : 's'))} · ${fmtN(x * BATCH_MS / 1000)}s · to backpack` : Object.keys(r.in).every((k) => get('bag', k) >= r.in[k]) ? 'Backpack full' : F ? 'Need more ore' : 'Need more ingots';
    return `<button class="smGo" type="button" data-cx="bgo" ${ok ? '' : 'disabled'}><b>${F ? 'Start smelting' : 'Start smithing'}</b><small class="smGs">${sub}</small></button>`; }
  function smHero(kind, r) { const F = kind === 'furnace'; let on = '';
    if (r && F) on = `<span class="smOn f">${Object.keys(r.in).filter((k) => k !== 'ore:coal').map((k) => `<i>${smIco(k)}</i>`).join('')}</span>`; // (the chosen ore on the hearth, at the mouth)
    else if (r) on = `<span class="smOn a"><i>${smIco(Object.keys(r.in)[0])}</i></span>`; // (the bar on the anvil face)
    return `<div class="smHero"><div class="smArt ${F ? 'f' : 'a'}"><img src="${SMA}${F ? 'furnace_face' : 'anvil_top'}.webp" alt="" draggable="false">${on}</div></div>`; }
  function smQty(r, x, cap) { const Q = [1, 5, 10];
    return `<div class="smMeta">Max ${fmtN(cap)} · ${esc(smWhy(r))}</div><div class="smQ"><button class="smPM m" type="button" data-cx="bq" data-v="-" aria-label="One less" ${x <= 1 ? 'disabled' : ''}></button><input class="cxbn smF" type="number" min="1" max="${cap}" value="${x}" inputmode="numeric" enterkeyhint="done" aria-label="How many"><button class="smPM p" type="button" data-cx="bq" data-v="+" aria-label="One more" ${x >= cap ? 'disabled' : ''}></button></div>`
      + `<div class="smQk">${Q.map((q) => `<button class="smK${x === q ? ' on' : ''}" type="button" data-cx="bq" data-v="${q}" ${q > cap ? 'disabled' : ''}>${q}</button>`).join('')}<button class="smK${x === cap ? ' on' : ''}" type="button" data-cx="bq" data-v="all">All ${fmtN(cap)}</button></div>`; }
  function stationHTML(kind) { if (kind === 'anvil') return anvilHTML(); const F = kind === 'furnace', r0 = BQ.k === kind ? recOf(kind, BQ.i) : null, r = r0 && !recLocked(r0) ? r0 : null, cap = r ? maxMake(r) : 0, x = r ? Math.max(1, Math.min(BQ.n, cap || 1)) : 1, qv = !!(r && BQ.q && cap > 0);
    let h = `<div class="smS" data-cxv="${kind}" data-st="${qv ? 'quantity' : r ? 'selected' : 'default'}"><div class="smTop"><h2 class="smT">${F ? 'Furnace' : 'Anvil'}</h2><button class="navBtn navClose smX" type="button" data-cx="close" aria-label="Close the ${F ? 'furnace' : 'anvil'}"></button></div>${smHero(kind, r)}<div class="smTray"><h3 class="smH">${F ? 'Smelt into' : 'Smith · Pickaxes'}</h3>`;
    if (qv) h += `<div class="smP smSel"><span class="smI">${smIco(r.out)}</span><b class="smN">${esc(F ? nm(r.out) : smShort(r) + ' pickaxe')}</b><button class="smChg" type="button" data-cx="bch">Change</button></div>`;
    else h += `<div class="smP smGrid">${smList(kind).map(([q, i]) => smCell(kind, q, i)).join('')}</div>`;
    if (r) h += smIng(r, x) + (qv ? smQty(r, x, cap) : `<div class="smMeta">${cap > 0 ? `Max ${fmtN(cap)} · ${esc(smWhy(r))}` : esc(smWhy(r) || '')}</div><div class="smQr"><button class="smQc" type="button" data-cx="bqo" ${cap > 0 ? '' : 'disabled'}>Qty ${fmtN(x)}</button><span>Max ${fmtN(cap)}</span></div>`);
    else h += `<p class="smHint">${F ? 'Choose a bar to smelt' : 'Choose a pickaxe to smith'}</p>`;
    return h + smGo(kind, r, x, cap) + '</div></div>'; }
  // (GD-14: Art's anvil v2 mocks, mia/ui/smithing/anvil_v2) the anvil: category tiles first, then one tier list per category - icon, name, bar cost,
  // Smith or "Unlock Lv N"; the chosen row opens a - / qty / + stepper with its Max. Minimal text. (The furnace keeps its own screen above.)
  function anvilHTML() { const cat = ANVIL_CATS.find((c) => c.id && c.id === st.acat) || null, r0 = cat && BQ.k === 'anvil' ? recOf('anvil', BQ.i) : null, r = r0 && r0.tool === cat.id && !recLocked(r0) ? r0 : null;
    let h = `<div class="smS an" data-cxv="anvil" data-st="${!cat ? 'cats' : r ? 'selected' : 'list'}" data-cat="${cat ? cat.id : ''}"><div class="smTop">${cat ? '<button class="navBtn navBack smBk" type="button" data-cx="aback" aria-label="Back"></button>' : ''}<h2 class="smT">${cat ? cat.title : 'Anvil'}</h2><button class="navBtn navClose smX" type="button" data-cx="close" aria-label="Close the anvil"></button></div>`;
    h += `<div class="smHero${cat ? ' sm' : ''}"><div class="smArt a"><img src="${SMA}anvil_top.webp" alt="" draggable="false">${r ? `<span class="smOn a"><i>${smIco(Object.keys(r.in)[0])}</i></span>` : ''}</div></div><div class="smTray">`;
    if (!cat) return h + `<div class="smCats">${ANVIL_CATS.map((c) => c.id ? `<button class="smCat" type="button" data-cx="acat" data-v="${c.id}"><span class="smCi">${smIco(c.icon)}</span><b class="smN">${c.name}</b></button>` : '<div class="smCat lk" aria-disabled="true"><span class="smCl"></span><small>Coming soon</small></div>').join('')}</div></div></div>`;
    h += `<div class="smP smList">${smList('anvil', cat.id).map(([q, i]) => { const lk = recLocked(q), cap = lk ? 0 : maxMake(q), on = r === q, k = Object.keys(q.in)[0], x = on ? Math.max(1, Math.min(BQ.n, cap || 1)) : 1;
      return `<div class="smRw${on ? ' on' : ''}${lk ? ' lk' : ''}" data-out="${q.out}"><button class="smRm" type="button" data-cx="make" data-k="anvil" data-i="${i}" data-out="${q.out}" ${lk ? 'disabled aria-disabled="true"' : ''} aria-pressed="${on}"><span class="smI">${smIco(q.out)}${lk ? '<b class="smLk" aria-hidden="true"></b>' : ''}</span><span class="smRt"><b class="smN">${esc(smShort(q))}</b><small class="smCo"><i>${smIco(k)}</i>× ${fmtN(q.in[k])}${on && cap > 0 ? `<em>Max ${fmtN(cap)}</em>` : ''}</small></span></button>`
        + (lk ? `<small class="lv">Unlock Lv ${recLv(q)}</small>` : `<button class="smSm" type="button" data-cx="bgo" data-k="anvil" data-i="${i}" ${cap > 0 && !JOB.on ? '' : 'disabled'}>Smith</button>`)
        + (on && q.tool === 'bit' ? `<small class="smSt">Lv ${recLv(q)} · ${fmtExact(((BIT_FORGE[recG(q)] && BIT_FORGE[recG(q)].timeMs) || BATCH_MS) / 1000)}s · ${fmtExact(recXp(q))} XP</small>` : '')
        + (on && cap > 0 ? `<div class="smQ"><button class="smPM m" type="button" data-cx="bq" data-v="-" aria-label="One less" ${x <= 1 ? 'disabled' : ''}></button><input class="cxbn smF" type="number" min="1" max="${cap}" value="${x}" inputmode="numeric" enterkeyhint="done" aria-label="How many"><button class="smPM p" type="button" data-cx="bq" data-v="+" aria-label="One more" ${x >= cap ? 'disabled' : ''}></button></div>` : '') + '</div>'; }).join('')}</div>`;
    return h + '</div></div>'; }
  const stationUp = () => typeof ui !== 'undefined' && (ui.modal === 'cx-furnace' || ui.modal === 'cx-anvil');
  // (t600u, Dominic: "once you select what you're making at the furnace or anvil it closes out the window and shows the animation") Starting a batch closes the
  // furnace / anvil window so she is seen working; a small HUD pill (item icon, n / N, the item's progress, 44 px Cancel) sits above the tab bar until it ends.
  // Tapping the furnace / anvil again reopens the window (its own progress panel; the pill hides meanwhile). Both bars are driven from game time by a 50 ms
  // timer (not a CSS transition or frame loop, which stall when frames are throttled).
  const itemU = () => (JOB.on ? Math.max(0, Math.min(1, (tNow() - JOB.t0) / BATCH_MS)) : 0);
  let HUDT = 0;
  function hudEl() { if (typeof document === 'undefined') return null; let d = document.getElementById('cxHud'); if (d) return d; d = document.createElement('div'); d.id = 'cxHud'; d.className = 'hidden'; d.setAttribute('role', 'status');
    d.innerHTML = '<span class="cxhI"></span><div class="cxhM"><div class="cxhR"><b class="cxhT"></b><span class="cxhN"></span></div><div class="cxhB"><i></i></div></div><button class="cxhX" type="button" aria-label="Cancel the batch">Cancel</button>';
    d.querySelector('.cxhX').addEventListener('click', (e) => { e.stopPropagation(); batchStop('cancel'); }); for (const k of ['pointerdown', 'touchstart', 'mousedown']) d.addEventListener(k, (e) => e.stopPropagation());
    document.body.appendChild(d); return d; }
  function hudTick() { const d = hudEl(); if (!d) return; const show = JOB.on; d.classList.toggle('hidden', !show); const u = itemU();
    if (!show) return; const r = recOf(JOB.kind, JOB.i), it = (r && ITEMS[r.out]) || { emoji: '📦', col: '#888' };
    const hi = d.querySelector('.cxhI'); if (hi.dataset.out !== (r ? r.out : '')) { hi.dataset.out = r ? r.out : ''; hi.innerHTML = r ? smIco(r.out) : ''; } hi.style.setProperty('--c', it.col); d.querySelector('.cxhT').textContent = `${JOB.kind === 'furnace' ? '🔥' : '⚒️'} ${r ? nm(r.out) : ''}`;
    d.querySelector('.cxhN').textContent = `${Math.min(JOB.n, JOB.done + 1)} / ${JOB.n}`; d.querySelector('.cxhB i').style.width = (100 * u).toFixed(1) + '%'; }
  function hudOn() { if (!HUDT) HUDT = setInterval(() => { hudTick(); if (!JOB.on) { clearInterval(HUDT); HUDT = 0; } }, 50); hudTick(); }
  function batchStart(kind, i, n) { if (JOB.on) return false; const r = recOf(kind, i); if (!r || recLocked(r)) return false; const cap = maxMake(r); n = Math.min(Math.floor(+n) || 0, cap); if (!(n > 0)) return false;
    Object.assign(JOB, { on: true, kind, i, n, done: 0, t0: tNow(), last: null }); BQ.k = null; BQ.q = false; JOB.tm = setTimeout(batchStep, BATCH_MS);
    if (stationUp() && typeof closeModalQuiet === 'function') closeModalQuiet(); /* (t600u / t434: close the window, back to the game view with her working; progress only in the pill) */ refresh(); hudOn(); return true; }
  function batchStep() { if (!JOB.on) return; JOB.tm = 0; /* (t600u: the window is closed while she works; the job runs on until done, Cancel or short) */ const r = recOf(JOB.kind, JOB.i);
    if (r && recLocked(r)) return batchStop('locked'); if (!r || !(maxMake(r) > 0) || !make(r, 1, 'bag')) return batchStop('short'); JOB.done++; if (typeof save === 'function') save();
    if (JOB.done >= JOB.n) return batchStop('done'); JOB.t0 = tNow(); JOB.tm = setTimeout(batchStep, BATCH_MS); refresh(); hudTick(); }
  function batchStop(why) { if (!JOB.on) return false; if (JOB.tm) clearTimeout(JOB.tm); JOB.tm = 0; JOB.on = false; const r = recOf(JOB.kind, JOB.i); JOB.last = { why, done: JOB.done, n: JOB.n, out: r && r.out };
    if (typeof toast === 'function' && r) toast(`${JOB.kind === 'furnace' ? '🔥' : '⚒️'} ${JOB.done}× ${nm(r.out)} → Backpack${why === 'done' ? '' : why === 'short' ? ' (out of ingredients or backpack room)' : why === 'locked' ? ' (Unlock Lv ' + recLv(r) + ')' : ' (stopped)'}`);
    refresh(); hudTick(); return true; }
  if (typeof document !== 'undefined') document.addEventListener('input', (e) => { const t = e.target; if (!t.classList || !t.classList.contains('cxbn')) return; const r = recOf(BQ.k, BQ.i); if (!r) return; const cap = maxMake(r); BQ.n = clampN(t.value, cap);
    const sv = t.closest('.smS'); if (!sv) return; const F = BQ.k === 'furnace', g = sv.querySelector('.smGs'); if (g && cap > 0) g.textContent = `${fmtN(BQ.n)} ${F ? smShort(r) : smShort(r) + ' pickaxe' + (BQ.n === 1 ? '' : 's')} · ${fmtN(BQ.n * BATCH_MS / 1000)}s · to backpack`;
    sv.querySelectorAll('.smK').forEach((k) => k.classList.toggle('on', (k.dataset.v === 'all' ? cap : +k.dataset.v) === BQ.n)); const m = sv.querySelector('.smPM.m'), pl = sv.querySelector('.smPM.p'); if (m) m.disabled = BQ.n <= 1; if (pl) pl.disabled = BQ.n >= cap;
    sv.querySelectorAll('.smIng .smRow small').forEach((el, ix) => { const k = Object.keys(r.in)[ix], need = r.in[k] * BQ.n, own = get('bag', k); el.textContent = `${fmtN(need)} needed · ${fmtN(own)} owned`; el.classList.toggle('no', own < need); }); });
  if (typeof document !== 'undefined') document.addEventListener('change', (e) => { const t = e.target; if (t.classList && t.classList.contains('cxbn') && BQ.k) refresh(); }); // (the typed value settles: clamp it on screen)
  if (typeof document !== 'undefined' && !document.getElementById('cxBatchCss')) { const e = document.createElement('style'); e.id = 'cxBatchCss'; e.textContent = "#modal[data-k=cx-furnace],#modal[data-k=cx-anvil]{align-items:stretch;background:#0d0a07;backdrop-filter:none}#modal[data-k=cx-furnace] .sheet,#modal[data-k=cx-anvil] .sheet{max-width:540px;max-height:none;height:100%;border-radius:0;padding:0;overflow:hidden;background:#17120d url(assets/ui/smithing/bg_stone.webp) center/cover;box-shadow:none;animation:none}@media(min-width:600px){#modal[data-k=cx-furnace],#modal[data-k=cx-anvil]{align-items:center}#modal[data-k=cx-furnace] .sheet,#modal[data-k=cx-anvil] .sheet{height:min(100%,900px);border-radius:20px}}.smS{--hw:min(100vw,540px);display:flex;flex-direction:column;height:100%;box-sizing:border-box;padding:calc(env(safe-area-inset-top) + 4px) env(safe-area-inset-right) calc(env(safe-area-inset-bottom) + 6px) env(safe-area-inset-left);color:#2b1a10;font-family:Alegreya,Georgia,serif;-webkit-user-select:none;user-select:none}.smTop{display:flex;align-items:center;justify-content:space-between;flex:none;min-height:44px;padding:0 16px 0 17px}.smT{margin:0;padding:8px 16px;border-radius:8px;font:400 20px/1 'Bree Serif',Georgia,serif;color:#2b1a10;background:linear-gradient(#ecca7e,#c9974a 55%,#a8742f);box-shadow:inset 0 1px 0 rgba(255,240,200,.7),inset 0 0 0 1px rgba(90,60,25,.6),0 2px 4px rgba(0,0,0,.5)}.smX{flex:none;margin:0}.smHero{flex:1 1 auto;min-height:96px;display:flex;justify-content:center;align-items:flex-end;margin-bottom:-10px;overflow:hidden;position:relative;z-index:0}.smArt{position:relative;flex:none;height:min(100%,calc((var(--hw) - 40px) * 1.25));aspect-ratio:560/700}.smArt.a{height:min(100%,calc((var(--hw) - 20px) * .928));aspect-ratio:700/650}.smArt img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none;-webkit-user-drag:none}.smOn{position:absolute;display:flex;justify-content:center;gap:2%;pointer-events:none}.smOn i{display:block;flex:0 1 50%;filter:drop-shadow(0 3px 4px rgba(0,0,0,.65))}.smOn.f{left:33%;top:63%;width:38%}.smOn.a{left:44%;top:10%;width:28%}.smOn.a i{flex-basis:100%}.smS .cxico,.smS .cxi{position:static;inset:auto;width:100%;height:auto;margin:0;transform:none}.smTray{position:relative;z-index:1;flex:none;margin:0 8px;padding:20px 22px 18px;display:flex;flex-direction:column;gap:8px;border-image:url(assets/ui/smithing/frame_leather.webp) 26 fill / 22px stretch}.smH{margin:0;font:700 11px/1.2 Alegreya,Georgia,serif;letter-spacing:.06em;text-transform:uppercase;color:#f3dfb5}.smP{padding:10px;border-image:url(assets/ui/smithing/parchment_panel.webp) 16 fill / 14px stretch}.smGrid{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}.smC{min-height:84px;min-width:0;border:0;border-radius:10px;padding:4px 0;background:none;display:flex;flex-direction:column;align-items:center;gap:2px;color:#2b1a10;font:inherit;cursor:pointer}.smC:active:not(:disabled){background:rgba(120,80,30,.12)}.smI{position:relative;display:block;width:40px;height:40px;padding:3px;box-sizing:content-box;border-radius:6px;background:linear-gradient(#3b2a1c,#1f150d);box-shadow:inset 0 0 0 2px #b8893f,0 1px 2px rgba(0,0,0,.4)}.smC.on .smI{box-shadow:inset 0 0 0 2px #b8893f,0 0 0 2px #59c9cf,0 0 9px rgba(89,201,207,.75)}.smN{font:400 14px/1.15 'Bree Serif',Georgia,serif;white-space:nowrap}.smC small{font:12px/1.15 Alegreya,Georgia,serif;white-space:nowrap}.smS .ok{color:#2f7a2a;font-weight:700}.smS .no{color:#b3261e;font-weight:700}.smS .lv{color:#6b5a48}.smC.lk{cursor:default}.smC.lk .smI{filter:grayscale(.85) brightness(.7)}.smC.lk .smN{color:#5d4c3c}.smLk{position:absolute;right:-5px;top:-5px;width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#f0d08c,#9a6c2a);box-shadow:0 1px 2px rgba(0,0,0,.55)}.smLk::after{content:'';position:absolute;left:5px;top:7px;width:6px;height:5px;border-radius:1px;background:#3b2812;box-shadow:0 -3px 0 -1px transparent}.smLk::before{content:'';position:absolute;left:5.5px;top:3px;width:3px;height:4px;border:1.5px solid #3b2812;border-bottom:0;border-radius:3px 3px 0 0}.smIng h4{margin:0 0 4px;font:700 11px/1.2 Alegreya,Georgia,serif;letter-spacing:.06em;text-transform:uppercase;color:#5b4430}.smRow{display:flex;align-items:center;gap:8px;min-height:30px}.smRi{display:block;width:26px;flex:none}.smRn{flex:1;min-width:0;font:15px/1.2 Alegreya,Georgia,serif}.smRow small{font:12.5px/1.2 Alegreya,Georgia,serif;color:#4b3a2a;white-space:nowrap}.smMeta{font:12px/1.3 Alegreya,Georgia,serif;color:#f0dcb4}.smQr{display:flex;align-items:center;gap:14px;font:15px Alegreya,Georgia,serif;color:#f6e7c8}.smQc,.smK.on{background:linear-gradient(#e9c77d,#c08c42 60%,#9c6a2c);box-shadow:inset 0 0 0 1.5px #5a3d1a,inset 0 2px 0 rgba(255,240,200,.6),0 2px 3px rgba(0,0,0,.4)}.smQc{width:110px;height:44px;border:0;border-radius:10px;font:400 17px 'Bree Serif',Georgia,serif;color:#2b1a10;cursor:pointer}.smQc:disabled{filter:grayscale(.8);opacity:.6}.smSel{display:flex;align-items:center;gap:10px}.smSel .smN{flex:1;min-width:0;font-size:17px;white-space:normal}.smChg{width:88px;height:44px;flex:none;border-radius:10px;border:1.5px solid #9c6a2c;background:linear-gradient(#fcf3de,#ead6ab);font:400 16px 'Bree Serif',Georgia,serif;color:#2b1a10;cursor:pointer}.smQ{display:flex;gap:8px}.smPM{width:44px;height:44px;flex:none;border:0;padding:0;background:center/100% 100% no-repeat;cursor:pointer}.smPM.m{background-image:url(assets/ui/smithing/btn_minus.webp)}.smPM.p{background-image:url(assets/ui/smithing/btn_plus.webp)}.smPM:disabled{opacity:.45;cursor:default}.smF{flex:1;min-width:0;height:44px;box-sizing:border-box;border:0;border-radius:10px;padding:0 8px;background:url(assets/ui/smithing/qty_field.webp) center/100% 100% no-repeat;text-align:center;font:400 20px 'Bree Serif',Georgia,serif;color:#2b1a10;-moz-appearance:textfield;appearance:textfield;-webkit-user-select:text;user-select:text}.smF::-webkit-inner-spin-button,.smF::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}.smQk{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.smK{height:44px;border-radius:10px;border:1px solid #b99a66;background:linear-gradient(#fcf4e0,#ead6ad);font:700 15px Alegreya,Georgia,serif;color:#2b1a10;cursor:pointer}.smK.on{border:0}.smK:disabled{opacity:.38;cursor:default}.smGo{width:100%;min-height:52px;border-radius:14px;border:2px solid #e8c370;padding:3px 8px;background:linear-gradient(#62b3e2,#2a78b4 55%,#1c578a);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;box-shadow:0 2px 4px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.35);cursor:pointer}.smGo b{font:400 19px/1.1 'Bree Serif',Georgia,serif;text-shadow:0 1px 1px rgba(0,0,0,.35)}.smGo small{font:11.5px/1.2 Alegreya,Georgia,serif;opacity:.92}.smGo:disabled{background:linear-gradient(#dccbad,#c0aa86);border-color:#cfb88f;color:rgba(80,60,40,.6);box-shadow:none;cursor:default}.smGo:disabled b{text-shadow:none}.smHint{margin:4px 0;text-align:center;font:15px Alegreya,Georgia,serif;color:#f3e2c0}.smBk{flex:none;margin-right:8px}.smS.an .smTop{justify-content:flex-start}.smS.an .smX{margin-left:auto}.smHero.sm{flex:0 1 150px;min-height:80px}.smCats{display:grid;grid-template-columns:1fr 1fr;gap:10px}.smCat{min-height:148px;border:0;border-radius:12px;padding:10px 6px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:#2b1a10;font:inherit;cursor:pointer;border-image:url(assets/ui/smithing/parchment_panel.webp) 16 fill / 14px stretch}.smCat:active:not(.lk){filter:brightness(.94)}.smCi{display:block;width:84px}.smCat .smN{font-size:17px}.smCat.lk{cursor:default;color:#7d6a55}.smCl{display:block;width:44px;height:44px;background:url(assets/ui/icons/btn_locked_idle.webp) center/100% 100% no-repeat}.smCat small{font:13px Alegreya,Georgia,serif}.smList{display:flex;flex-direction:column;padding:6px 10px;max-height:calc(100vh - 260px);overflow:auto}.smRw{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-height:54px;padding:5px 2px;border-bottom:1px solid rgba(140,90,40,.35)}.smRw:last-child{border-bottom:0}.smRw.on{margin:2px -4px;padding:6px;border:1.5px solid #c9974a;border-radius:10px;background:rgba(255,248,228,.55)}.smRm{flex:1;min-width:0;min-height:44px;display:flex;align-items:center;gap:10px;border:0;padding:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}.smRw.on .smI{box-shadow:inset 0 0 0 2px #b8893f,0 0 0 2px #59c9cf,0 0 9px rgba(89,201,207,.75)}.smRt{display:flex;flex-direction:column;gap:1px;min-width:0}.smCo{display:flex;align-items:center;gap:4px;font:13px Alegreya,Georgia,serif;color:#4b3a2a}.smCo i{display:block;width:20px}.smCo em{margin-left:10px;font-style:normal;font-size:12px;color:#6b5a48}.smRw.lk .smI{filter:grayscale(.85) brightness(.7)}.smRw.lk .smN{color:#5d4c3c}.smRw.lk .smRm{cursor:default}.smRw .lv{font:12.5px Alegreya,Georgia,serif;color:#6b5a48;white-space:nowrap}.smSm{width:88px;height:44px;flex:none;border-radius:10px;border:1.5px solid #e8c370;background:linear-gradient(#62b3e2,#2a78b4 55%,#1c578a);color:#fff;font:400 17px 'Bree Serif',Georgia,serif;cursor:pointer}.smSm:disabled{background:linear-gradient(#dccbad,#c0aa86);border-color:#cfb88f;color:rgba(80,60,40,.6);cursor:default}.smRw .smQ{flex-basis:100%}.smRw .smSt{flex-basis:100%;margin:0;padding:0 4px 2px 54px;font:12.5px Alegreya,Georgia,serif;color:#4b3a2a}#cxHud{position:fixed;z-index:30;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 70px);width:min(300px,calc(100vw - 24px - env(safe-area-inset-left) - env(safe-area-inset-right)));min-height:56px;box-sizing:border-box;display:flex;align-items:center;gap:8px;padding:6px 6px 6px 8px;border-radius:99px;background:linear-gradient(#5a3a22,#3a2414);border:1.5px solid #c9974a;color:#fbeccb;box-shadow:0 4px 14px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,220,160,.25);font:13px Alegreya,Georgia,serif}#cxHud.hidden{display:none}#cxHud .cxhI{display:block;flex:none;width:34px;height:34px;padding:2px;border-radius:50%;background:#1f150d;box-shadow:inset 0 0 0 1.5px #b8893f}#cxHud .cxhI .cxico,#cxHud .cxhI .cxi{position:static;width:100%;height:auto;margin:0;transform:none}#cxHud .cxhM{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}#cxHud .cxhR{display:flex;justify-content:space-between;gap:6px}#cxHud .cxhT{font:400 13px 'Bree Serif',Georgia,serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#cxHud .cxhN{font-variant-numeric:tabular-nums;font-weight:700}#cxHud .cxhB{height:6px;border-radius:4px;background:rgba(0,0,0,.4);box-shadow:inset 0 0 0 1px rgba(201,151,74,.5);overflow:hidden}#cxHud .cxhB i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffb347,#ff6a1c)}#cxHud .cxhX{flex:none;width:auto;min-width:44px;height:32px;padding:0 12px;border:1px solid #c9974a;border-radius:12px;background:linear-gradient(#f3e8c8,#e3d3a8);color:#2b1a10;font:700 13px Georgia,serif;cursor:pointer}"; document.head.appendChild(e); } // (the furnace / anvil screens + the HUD pill; Art's assets in assets/ui/smithing)
  function skinsHTML() { const K = skins(); let h = '';
    for (const kind of ['tlink']) { h += `<h3 class="cxskH">🪢 Climbing tether</h3><div class="card cxl">`;
      for (const g of SKIN_LOOKS[kind]) { const on = (S[SKIN_KEY[kind]] || SKIN_BASE[kind]) === g, own = !!K[kind][g], p = SKIN_PRICE[g] || 100, base = g === SKIN_BASE[kind];
        h += `<div class="cxr cxsk" data-kind="${kind}" data-g="${g}"><span class="cxsw" style="--c:${(TIERS.find((q) => q[0] === g) || [0, 0, g === 'stone' ? '#8d8a82' : '#6a7d36'])[2]}"></span><span class="cxn">${esc(SKIN_NAME(kind, g))}<small>${base ? 'Base look' : own ? 'Owned' : `💠 ${p} Lumen Crystals`} · cosmetic only</small></span>`
          + (on ? '<button class="btn sm ghost" disabled>Wearing</button>' : own ? `<button class="btn sm alt" data-cx="skwear" data-kind="${kind}" data-g="${g}">Wear</button>` : `<button class="btn sm ${crystals() >= p ? 'alt' : 'ghost'}" data-cx="skbuy" data-kind="${kind}" data-g="${g}" ${crystals() >= p ? '' : 'disabled'}>Buy 💠 ${p}</button>`) + '</div>'; }
      h += '</div>'; }
    return h; }
  function buy(id, n = 1) { const p = SHOP[id]; if (!p || !(n > 0)) return 0; if (room('bag', id) <= 0) return fullMsg(), 0; /* (full backpack: blocked before any gold is taken) */ n = Math.min(n, Math.floor(gold() / p), room('bag', id)); if (n <= 0 || !Gold.spendGold(p * n)) return 0; if (add('bag', id, n) !== n) { Gold.addGold(p * n); return 0; } /* (paid from the backpack's coins; refunded if the item then does not fit) */ return n; }
  // bank notes trade at the Lumen Crystal (t591u): list a note at your own price (it is handed over and held, like the other player listings, until a buyer
  // comes or you cancel; cancelling gives the note back)
  const NX = () => S.noteEx || (S.noteEx = { mine: [], next: 1 });
  function notesTradeHTML() { const ids = Object.keys(bag()).filter((k) => isNote(k) && get('bag', k) > 0), L = NX().mine; let h = `<h3 class="cxskH">📜 Bank notes</h3><div class="card cxl cxnotes">`;
    h += ids.length ? ids.map((id) => `<div class="cxr" data-id="${id}">${pic(id)}<span class="cxn">${esc(nm(noteOf(id)))}<small>note for ×${fmtN(get('bag', id))}</small></span><input class="cxin cxnp" data-id="${id}" type="number" min="1" step="1" placeholder="Price" inputmode="numeric" aria-label="Price in gold"><button class="btn sm alt" data-cx="nlist" data-id="${id}">List</button></div>`).join('') : '<div class="dim small">No notes in your backpack. At the vault, turn on Withdraw as note to take a stack out as one note.</div>';
    if (L.length) h += L.map((m) => `<div class="cxr">${pic(m.note)}<span class="cxn">${esc(nm(noteOf(m.note)))} ×${fmtN(m.n)}<small>${fmtN(m.price)}${COIN} · waiting for a buyer</small></span><button class="btn sm ghost" data-cx="ncancel" data-i="${m.id}">Cancel</button></div>`).join('');
    return h + '</div>'; }
  function noteList(id, price) { const n = get('bag', id); if (!isNote(id) || !(n > 0) || !(price >= 1)) return false; add('bag', id, -n); const E = NX(); E.mine.push({ id: E.next++, note: id, n, price: Math.floor(price) }); return true; }
  function noteCancel(i) { const E = NX(), k = E.mine.findIndex((m) => m.id === i); if (k < 0) return false; const m = E.mine[k]; if (!noteDef(noteOf(m.note)) || !fits('bag', m.note, m.n)) return fullMsg(), false; add('bag', m.note, m.n); E.mine.splice(k, 1); return true; }
  function exHTML() { // the Lumen Crystal: looks (Lumen Crystals, premium) + the one fixed-price shop item (gold); the shop buys nothing back
    let h = `<div class="cxp" data-cxv="exchange"><div class="row between"><h2>💠 Skins</h2><span class="tag cxcr">💠 ${fmt(crystals())} Lumen Crystals</span></div><div class="dim">Looks for your climbing gear. Cosmetic only: every look climbs the same. No set prices for ores, bars or pickaxes: players set them. The Bronze Pickaxe is the one shop item.</div>`;
    h += `<h3 class="cxskH">Shop</h3><div class="card cxl">${Object.keys(SHOP).map((id) => `<div class="cxr" data-id="${id}">${ico(id)}<span class="cxn">${esc(nm(id))}<small>${fmt(SHOP[id])}${COIN}</small></span><button class="btn sm ${gold() >= SHOP[id] ? 'alt' : 'ghost'}" data-cx="buy" data-id="${id}" ${gold() >= SHOP[id] ? '' : 'disabled'}>Buy</button></div>`).join('')}</div>`;
    return h + notesTradeHTML() + `<div class="cxsoon"><b>Get Lumen Crystals</b><small>Coming soon. Lumen Crystals will only ever buy looks.</small><button class="btn sm ghost" disabled>Coming soon</button></div>` + skinsHTML() + navBtn('close', 'data-cx="close"') + '</div>'; }
  const VIEW = { bag: () => bagHTML(true), xfer: xferHTML, furnace: () => stationHTML('furnace'), anvil: () => stationHTML('anvil'), exchange: exHTML };
  function open(kind, near) { if (JOB.on && JOB.kind === kind) { hudTick(); return false; } /* (t434: while she works here the HUD pill is the only progress; no job window) */ const r = open0(kind, near); if (JOB.on) hudTick(); return r; }
  function open0(kind, near) { if (typeof openModal !== 'function' || !VIEW[kind]) return false; st.kind = kind; st.menu = null; if (kind === 'furnace' || kind === 'anvil') { BQ.k = null; BQ.q = false; } if (kind === 'anvil') st.acat = null; /* (each visit starts on the default screen: nothing chosen; the anvil on its category tiles) */ if (kind === 'xfer') { VG.r0 = 0; VG.top = 0; st.near = typeof near === 'function' ? near : null; } openModal(VIEW[kind](), 'cx-' + kind); vaultHook(); return true; }
  function refresh() { const sh = document.getElementById('bagSheet'); if (st.sheet && sh) sh.innerHTML = sheetHTML(); const b = document.getElementById('modalBody'); if (st.kind && b && typeof ui !== 'undefined' && ui.modal === 'cx-' + st.kind) { b.innerHTML = VIEW[st.kind](); vaultHook(); } else if (typeof ui !== 'undefined' && ui.tab === 'bag' && typeof rerender === 'function') rerender(true); if (typeof save === 'function') try { save(); } catch (e) {} }
  const nOf = (avail) => (st.qty === 'all' ? avail : Math.min(st.qty, avail));
  document.addEventListener('click', (e) => { const t = e.target.closest('[data-cx]'); if (!t || t.disabled) return; const a = t.dataset.cx, id = t.dataset.id;
    if (a === 'close') return typeof closeModal === 'function' && closeModal();
    if (a === 'sclose') return sheet(false);
    if (a === 'qty') st.qty = t.dataset.v === 'all' ? 'all' : +t.dataset.v; else if (a === 'dest') st.dest = t.dataset.v; else if (a === 'tab') st.tab = t.dataset.v;
    else if (a === 'xfer') return open('xfer');
    else if (a === 'note') st.note = !st.note;
    else if (a === 'nlist') { const pe = document.querySelector(`#modalBody .cxnp[data-id="${id}"]`), pr = Math.floor(+(pe && pe.value)); if (!(pr >= 1)) { if (typeof toast === 'function') toast('Set a price in gold'); return; } if (noteList(id, pr) && typeof toast === 'function') toast(`📜 Listed the ${nm(noteOf(id))} note at ${fmtN(pr)} gold`); }
    else if (a === 'ncancel') { if (noteCancel(+t.dataset.i) && typeof toast === 'function') toast('📜 The note is back in your backpack'); }
    else if (a === 'mclose') st.menu = null;
    else if (a === 'dropok') { st.menu = null; const r = typeof Explore !== 'undefined' && Explore.dropCreate ? Explore.dropCreate(id) : null; if (r && !r.err) { if (st.sheet) sheet(false); else if (typeof closeModal === 'function') closeModal(); return; } }
    else if (a === 'dset') { const sid = id; st.menu = null; const r = typeof Explore !== 'undefined' && Explore.drillSetup ? Explore.drillSetup(sid) : null; if (r && !r.err) { if (st.sheet) sheet(false); else if (typeof closeModal === 'function') closeModal(); return; } }
    else if (a === 'del') { if (st.menu) st.menu.del = true; }
    else if (a === 'delok') { const n = drop(id, +t.dataset.n); st.menu = null; if (n && typeof toast === 'function') toast(`🗑 Dropped ${n}× ${nm(id)}`); }
    else if (a === 'equip') { if ((typeof Equip !== 'undefined' ? Equip.equipItem(id) : equip(id)) && typeof toast === 'function') toast(`✅ Equipped ${nm(id)}`); st.menu = null; }
    else if (a === 'alc' && typeof Alchemy !== 'undefined') { const r = t.dataset.h ? Alchemy.applyCoat(id, t.dataset.h) : Alchemy.use(id); if (r && r.ok && get('bag', id) <= 0) st.menu = null; }
    else if (a === 'eat') { const r = typeof FishFood !== 'undefined' && FishFood.eatBag ? FishFood.eatBag(id) : { ok: false }; if (r && r.ok) { if (get('bag', id) <= 0) st.menu = null; if (typeof toast === 'function') toast('+' + Math.round(r.healed) + ' HP'); } else if (r && r.why === 'cooldown') { /* the meal cooldown is short; no toast on a double tap */ } else if (typeof toast === 'function') toast('You are already at full health'); }
    else if (a === 'open') { st.menu = null; if (ITEMS[id] && ITEMS[id].open && typeof StringerMenu !== 'undefined') { if (st.sheet) sheet(false); else if (typeof ui !== 'undefined' && ui.modal && typeof closeModalQuiet === 'function') closeModalQuiet(); StringerMenu.open(); } }
    else if (a === 'unequip') { if (unequip(id) && typeof toast === 'function') toast(`🎒 ${nm(id)} back in the backpack`); st.menu = null; }
    else if (a === 'mv' || a === 'mvc') { const M = st.menu; if (M) { const c = get(M.w, M.id), q = a === 'mvc' ? Math.max(0, Math.floor(+(t.closest('.cxmenu').querySelector('.cxin') || {}).value || 0)) : t.dataset.n === 'all' ? c : +t.dataset.n, to = M.w === 'bag' ? 'vault' : 'bag'; const n = move(M.w, to, M.id, Math.min(q, c)); if (!n && q > 0 && typeof toast === 'function') toast(to === 'bag' ? FULL : '🔒 Vault is full'); } st.menu = null; }
    else if (a === 'dep') move('bag', 'vault', id, nOf(get('bag', id))); else if (a === 'wd') { if (get('vault', id) > 0 && !move('vault', 'bag', id, nOf(get('vault', id)))) fullMsg(); }
    else if (a === 'make') { const k = t.dataset.k, i = +t.dataset.i, r = recOf(k, i); if (r && !recLocked(r)) { if (!(BQ.k === k && BQ.i === i)) Object.assign(BQ, { k, i, n: 1 }); BQ.q = false; } } // (a grid cell: select that recipe - ingredients, Qty and Start)
    else if (a === 'bqo') { if (BQ.k) BQ.q = true; } else if (a === 'bch') BQ.q = false; // (the Qty chip opens the full picker; Change goes back to the grid)
    else if (a === 'bq') { const r = recOf(BQ.k, BQ.i), cap = r ? maxMake(r) : 0, v = t.dataset.v; BQ.n = clampN(v === 'all' ? cap : v === '+' ? BQ.n + 1 : v === '-' ? BQ.n - 1 : +v, cap); }
    else if (a === 'bgo') { if (t.dataset.i != null && t.dataset.k) { const k = t.dataset.k, i = +t.dataset.i; batchStart(k, i, BQ.k === k && BQ.i === i ? BQ.n : 1); } else batchStart(BQ.k, BQ.i, BQ.n); } // (an anvil row's Smith: its stepper's count when it is the open row, else 1)
    else if (a === 'acat') { st.acat = ANVIL_CATS.some((c) => c.id && c.id === t.dataset.v) ? t.dataset.v : null; BQ.k = null; BQ.q = false; } else if (a === 'aback') { st.acat = null; BQ.k = null; BQ.q = false; }
    else if (a === 'bstop') { batchStop('cancel'); }
    else if (a === 'skbuy') { if (skinBuy(t.dataset.kind, t.dataset.g) && typeof toast === 'function') toast(`💠 ${SKIN_NAME(t.dataset.kind, t.dataset.g)} unlocked`); }
    else if (a === 'buy') { if (buy(id, 1) && typeof toast === 'function') toast(`💠 Bought ${nm(id)}`); }
    else if (a === 'skwear') { if (skinWear(t.dataset.kind, t.dataset.g) && typeof toast === 'function') toast(`✨ Wearing ${SKIN_NAME(t.dataset.kind, t.dataset.g)}`); }
    refresh(); });
  function swordTier(g) { return typeof S !== 'undefined' && S && S.tswords ? Math.max(0, Math.min(10, Math.floor(S.tswords[g] || 0))) : 0; }
  const swordOwned = (g) => have('tool:sword_' + g) > 0;
  const rodOwned = (g) => have('tool:rod_' + g) > 0; // (a rod is equipped while it is in her hand; it stays in the backpack, like a sword)
  const rodNeed = (g) => (ROD_CFG.GRADES[g] || {}).need || 1, rodLocked = (g) => !!ROD_CFG.ENFORCE && typeof Skills !== 'undefined' && Skills.level && Skills.level(ROD_CFG.SKILL) < rodNeed(g); // (the Fly Fishing level; not enforced until the skill exists: ROD_CFG.ENFORCE)
  return { itemStats, itemBlurb, recG, recLv, recXp, recLocked, BIT_FORGE, ANVIL_CATS, noteList, noteCancel, atVault, VBLOCK, tetherDraw, moleDraw, isNote, noteOf, noteDef, noteCount, carried, takeCarried, SWORD_STAT_PLAN, swordTier, swordOwned, rodOwned, rodNeed, rodLocked, SHOP, buy, TPICK, drop, equipGrade, syncWorn, pickNeed, pickLocked, pickTier, equippedPickTierN, BAG_N, VAULT_N, order, fits, equip, unequip, equipped, worn, spare, addAll, WINCH_BASE, BASE_GEAR, FULL, migrateWinch, migrateWorn, svgIco, pic, ITEMS, SMELT, SMITH, MILL, TIERS, BIT_T, CLIMB_BASE, TLINK_BASE, isClimbPick, migrateNoClimbPicks, SKIN_LOOKS, SKIN_BASE, SKIN_PRICE, SKIN_NAME, skins, skinOwned, skinBuy, skinWear, crystals, gold, COIN, migrateClimbGear, bag, get, add, addUpTo, room, perSlot, STACK, STACK_DRILL, STACK_MAX, migrateBagStacks, have, take, move, make, maxMake, canMake, open, BATCH_MS, BQ, JOB, batchStart, batchStop, bagHTML, st, sheet, sheetOn, ICON: svgIco, nm, migrateDrillSplit, purgeStands, refresh, slotDraw, noRoute, STACK_FOOD };
})();
