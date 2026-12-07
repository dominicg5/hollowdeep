/* ---------- Fish weight, food and the Fishing Stringer: the numbers (design: fish_size_food_v3.md; size odds, Colossal tail and weight display from Art's fish_weight_grades_v2.md, 4 Dec 2026, approved by Dominic).
   Size grade (a catch's position t in its OWN species range) sets PORTIONS, the same table for every species (Cooking still uses this); HEAL is a flat HP number from FOOD_TIERS (Art's fish_food_tiers v2), by food tier and rarity.
   Bond XP when fed to a beast is TIERS[].bond (pet_food_v2.md): one cooked food item (food:lvN_rarity) pays that row, size does not matter. The 1:2:4 rarity ratio holds at the Lv 60 values from 65 up.
   Fishing level alone sets the size odds (ceiling at level 40); rods stay speed-only and lures rarity-only, so neither is read here. A Colossal re-rolls its spot in the band on a steep tail.
   Logic is src/fish_food.js. The placeholder Stringer screen is not in the build (Art will design the menus, buttons, food icons and rarity trim).
   Raw fish on the stringer stays raw. Only cooked food can be eaten or fed; FishFood.cook() is the hook a future Cooking skill will call. The skill itself is not built.
   The Fishing skill (src/fishing.js) calls FishFood.roll() + FishFood.catchFish() per catch, and FishFood.catchStack() for an away batch (grouped stacks).
   SITES mirrors the fishing-site ids (spot ids fish_*); the Hollow docks carry the 15 old Hollow rim fish (design lists A and B, one table). ---------- */
const FISH_FOOD = {
  SAVE: 'fishFood', V: 2, // v2: raw and cooked portions are kept per food tier, then rarity (v1 kept them by rarity alone)
  RARITY: { // colours and labels; Bond XP is TIERS[].bond (by food level and rarity), not a flat per-rarity number
    common: { id: 'common', name: 'Common', short: 'Common', col: '#cfd8dc' },
    rare: { id: 'rare', name: 'Rare', short: 'Rare', col: '#79c7ff' },
    super: { id: 'super', name: 'Super Rare', short: 'Super', col: '#ffd166' },
  },
  // FOOD TIERS (Art fish_food_tiers v2, /workspace/mia/concepts/fish_food_tiers_v1/food_tiers_v2.md; Dominic 4 Dec: "level specific food based on the level requirements of the fish that's caught ... increments of 5 levels").
  // A food item's tier is its fish's Fishing level (FISHING_CFG.FISH) floored to the 5-level step (Lv 1-4 are tier 1); FishFood.tierOf(species). It heals a FLAT HP number by tier and rarity: no percentage, no cap, size grade never changes it.
  // Every number is a PLACEHOLDER until Dominic or Dev changes it. hp = [Common, Rare, Super]. name = the short backpack label (tiers past Lv 35 have no name and no icon yet; they show the Lv 35 art).
  // bond = Bond XP per item [Common, Rare, Super] (pet_food_v2). From Lv 65 up Bond XP stays 20/40/80; HP can keep rising.
  TIERS: [
    { lv: 1, name: 'Dock Fry', hp: [2, 3, 4], bond: [1, 2, 4], icon: 1 }, { lv: 5, name: 'Skewer Grill', hp: [3, 5, 6], bond: [2, 3, 6], icon: 5 }, { lv: 10, name: 'Tin Cut', hp: [3, 5, 6], bond: [2, 4, 8], icon: 10 },
    { lv: 15, name: 'Copper Cut', hp: [4, 6, 8], bond: [3, 6, 12], icon: 15 }, { lv: 20, name: 'Lumen Cut', hp: [5, 8, 10], bond: [4, 8, 16], icon: 20 }, { lv: 25, name: 'Gleam Steak', hp: [6, 9, 12], bond: [5, 10, 20], icon: 25 },
    { lv: 30, name: 'Brass Roast', hp: [7, 11, 14], bond: [6, 12, 24], icon: 30 }, { lv: 35, name: 'Calder Feast', hp: [8, 12, 16], bond: [8, 16, 32], icon: 35 },
    { lv: 40, name: null, hp: [8, 12, 16], bond: [10, 20, 40], icon: null }, { lv: 45, name: null, hp: [9, 14, 18], bond: [12, 24, 48], icon: null }, { lv: 50, name: null, hp: [10, 15, 20], bond: [15, 30, 60], icon: null },
    { lv: 55, name: null, hp: [11, 16, 22], bond: [18, 36, 72], icon: null }, { lv: 60, name: null, hp: [12, 18, 24], bond: [20, 40, 80], icon: null },
    { lv: 65, name: null, hp: [12, 18, 24], bond: [20, 40, 80], icon: null }, { lv: 70, name: null, hp: [14, 21, 28], bond: [20, 40, 80], icon: null }, { lv: 95, name: null, hp: [17, 26, 34], bond: [20, 40, 80], icon: null },
    { lv: 100, name: null, hp: [19, 29, 38], bond: [20, 40, 80], icon: null }, { lv: 120, name: null, hp: [22, 33, 44], bond: [20, 40, 80], icon: null }, { lv: 160, name: null, hp: [28, 42, 56], bond: [20, 40, 80], icon: null },
    { lv: 220, name: null, hp: [38, 57, 76], bond: [20, 40, 80], icon: null }, { lv: 300, name: null, hp: [50, 75, 100], bond: [20, 40, 80], icon: null },
  ],
  STEP: 5,                                          // a fish's level is floored to this step (Lv 1-4 floor to tier 1) before the tier lookup
  ICON: 'assets/ui/items/food__lv{n}.png',          // 128 px item icon (itemSrc('food:lv<n>')), Art's export as-is
  ICON_PT: 'assets/ui/food/food__lv{n}_48pt@{k}x.png', // 48 pt tile, @1x / @2x / @3x
  RARITY_ORDER: ['common', 'rare', 'super'],
  // weight roll (Art fish_weight_grades_v2 / fishing_skill_numbers_v2, approved by Dominic 4 Dec): Fishing level ONLY (no rod, no lure).
  // u uniform 0..1, t = u^e(L), e(L) = max(E_MIN, E_START - E_DROP * (L - 1) / (E_LEVEL - 1)): about 0.25% Colossal at Lv 1, 0.75% at Lv 40 and above
  E_START: 4.015, E_DROP: 2.680, E_MIN: 1.335, E_LEVEL: 40,
  // the Colossal tail: once t >= TAIL.FLOOR, t is re-rolled as FLOOR + (1 - FLOOR) x s, s = min(1, -ln(U) / LAMBDA), U = (n + 1) / 2^64 from a 64-bit integer (double maths).
  // s = 1 is the species' exact max (about 1 in 10 billion catches), flagged max: true. Level never changes the tail
  TAIL: { FLOOR: 0.99, LAMBDA: 17 },
  W_PREC: 1e6,     // stored weight: full precision to a millionth of a pound (records rank by it)
  ROUND_BELOW: 10, DEC_BELOW: 2, DEC_ABOVE: 1, // shown: two decimals under 10 lb, one decimal from 10 lb (FishFood.fmtW)
  // grade by t (upper bound exclusive) and portions (every species): Small < .40, Medium < .75, Large < .95, Trophy < .99, Colossal >= .99
  GRADES: [
    { id: 'small', name: 'Small', below: 0.40, portions: 1 },
    { id: 'medium', name: 'Medium', below: 0.75, portions: 2 },
    { id: 'large', name: 'Large', below: 0.95, portions: 4 },
    { id: 'trophy', name: 'Trophy', below: 0.99, portions: 7 },
    { id: 'colossal', name: 'Colossal', below: 1.01, portions: 10 },
  ],
  FEED_CAP_XP: 10000,      // Bond XP per beast per calendar day from feeding (applied after Sweet Tooth); no item-count cap (pet_food_v2)
  DAY_TZ: 'America/Chicago', // the daily cap's calendar day (same clock as BOND_CFG.FEED.tz)
  EAT_CD_S: 3,             // (assumption, doc 2) a short cooldown between combat meals so food cannot be chain-eaten
  EVENTS: { EAT: 'hd:eat' }, // window event: one per Eat attempt from the backpack (and any FishFood.eat), tests wait on this
  SWEET_TOOTH: { id: 'sweet_tooth', per: 0.10 }, // Beast tree Bond node: +10% food Bond XP per rank (dormant today: rank 0)
  FULL_BELLY: { id: 'full_belly', hp: 1 },      // Beast tree: +hp flat HP per meal per rank (dormant: rank 0); src/beasts/branch_data.js full_belly.per shows the same number
  // Cooking (skill not built): cook() maps raw grade -> cooked portions. YIELD is 1 at every cooking level for now (placeholder).
  COOK: {
    SKILL: 'cooking',
    LEVEL_MIN: 1,
    YIELD: 1,
    PORTIONS: { small: 1, medium: 2, large: 4, trophy: 7, colossal: 10 },
  },
  RECORD_TOAST: 'New record', // not shown: Art will own record toasts and the Stringer UI
  // sites (ids mirror the fishing-sites branch)
  SITES: {
    hollow_docks: { id: 'hollow_docks', site: 'hollow_docks', spot: 'fish_hollow_docks', name: 'Hollow docks' }, // (Dominic 4 Dec: "Move the rim fish to the Hollow docks") the 15 old rim fish, stats unchanged
    emberwound: { id: 'emberwound', site: 'emberwound', spot: 'fish_emberwound', name: 'Emberwound' },
    hushwood: { id: 'hushwood', site: 'hushwood', spot: 'fish_hushwood', name: 'Hushwood' },
    mirrorlake_docks: { id: 'mirrorlake_docks', site: 'mirrorlake_docks', spot: 'fish_mirrorlake_docks', name: 'Mirrorlake Docks' },
  },
  // 24 fish: [id, name, site list, rarity, min lb, typical lb (flavour only), max lb]. 16 Common, 5 Rare, 3 Super Rare.
  FISH: [
    ['pipwing', 'Pipwing', 'hollow_docks', 'common', 0.2, 0.5, 2], ['glowlure', 'Glowlure', 'hollow_docks', 'common', 0.5, 1.5, 6],
    ['rimsprite', 'Rimsprite', 'hollow_docks', 'common', 0.4, 1.2, 5], ['cobblewing', 'Cobblewing', 'hollow_docks', 'common', 1, 3, 10],
    ['ambersail', 'Ambersail', 'hollow_docks', 'common', 2, 5, 18], ['grainwisp', 'Grainwisp', 'hollow_docks', 'common', 0.5, 2, 8],
    ['chalkwhisk', 'Chalkwhisk', 'hollow_docks', 'common', 2, 5, 16], ['tinlance', 'Tinlance', 'hollow_docks', 'common', 4, 8, 28],
    ['coppercoil', 'Coppercoil', 'hollow_docks', 'common', 3, 7, 24], ['dunemoth', 'Dunemoth', 'hollow_docks', 'common', 4, 9, 30],
    ['glasslance', 'Glasslance', 'hollow_docks', 'rare', 2, 6, 20], ['lumenkite', 'Lumenkite', 'hollow_docks', 'rare', 6, 14, 45],
    ['shardmaw', 'Shardmaw', 'hollow_docks', 'rare', 20, 45, 180], ['heartfin', 'Heartfin', 'hollow_docks', 'super', 8, 22, 90],
    ['gleamscale', 'Gleamscale', 'hollow_docks', 'super', 25, 55, 220],
    ['slagwing', 'Slagwing', 'emberwound', 'common', 5, 12, 40], ['whiskerflare', 'Whiskerflare', 'emberwound', 'rare', 8, 20, 70],
    ['caldersun', 'Caldersun', 'emberwound', 'super', 30, 70, 240],
    ['hushwing', 'Hushwing', 'hushwood', 'common', 1, 3, 12], ['amberpuff', 'Amberpuff', 'hushwood', 'common', 0.8, 2, 8],
    ['seamwisp', 'Seamwisp', 'hushwood', 'common', 1, 3.5, 14],
    ['veilfin', 'Veilfin', 'mirrorlake_docks', 'common', 0.3, 0.8, 3], ['reedglint', 'Reedglint', 'mirrorlake_docks', 'common', 0.4, 1, 4],
    ['brasswing', 'Brasswing', 'mirrorlake_docks', 'rare', 6, 15, 50],
  ],
  // the doc's check numbers, asserted by test/fishfood.js: expected portions per catch by Fishing level
  CHECK: { levels: { 1: { e: 4.015, p: 1.388 }, 10: { e: 3.397, p: 1.453 }, 20: { e: 2.709, p: 1.556 }, 30: { e: 2.022, p: 1.720 }, 40: { e: 1.335, p: 2.020 } },
    grades1: [0.7960, 0.1349, 0.0565, 0.0102, 0.0025], grades40: [0.5034, 0.3027, 0.1562, 0.0302, 0.0075] },
  TEXT: { title: 'Fishing Stringer', empty: 'Nothing on the stringer yet. Every fish you catch hangs here, with no limit.', process: 'Process', processAll: 'Process all', feed: 'Feed', record: 'Record', biggest: 'Biggest' },
};
