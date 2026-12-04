/* ---------- Fish weight, food and the Fishing Stringer: the numbers (design: fish_size_food_v3.md, 4 Dec 2026, approved by Dominic).
   Size grade (a catch's position t in its OWN species range) sets PORTIONS, the same table for every species; rarity sets POTENCY (Bond XP / heal per portion);
   Fishing level only nudges the weight roll toward the heavy end (ceiling at level 40); rods stay speed-only and lures rarity-only, so neither is read here.
   Logic is src/fish_food.js. The placeholder Stringer screen is not in the build (Art will design the menus, buttons, food icons and rarity trim).
   Raw fish on the stringer stays raw. Only cooked portions can be eaten or fed; FishFood.cook() is the hook a future Cooking skill will call. The skill itself is not built.
   Nothing here depends on Fly Fishing: the cast loop will call FishFood.roll() + FishFood.catchFish() later.
   SITES mirrors the fishing-site ids (spot ids fish_*); the Hollow rim has two fish lists in the design (A and B), both on the one rim slot. ---------- */
const FISH_FOOD = {
  SAVE: 'fishFood', V: 1,
  RARITY: { // potency per PORTION: Bond XP when fed to a beast, heal as a fraction of her max HP when eaten in combat
    common: { id: 'common', name: 'Common', short: 'Common', bond: 2, heal: 0.04, col: '#cfd8dc' },
    rare: { id: 'rare', name: 'Rare', short: 'Rare', bond: 6, heal: 0.08, col: '#79c7ff' },
    super: { id: 'super', name: 'Super Rare', short: 'Super', bond: 15, heal: 0.15, col: '#ffd166' },
  },
  RARITY_ORDER: ['common', 'rare', 'super'],
  // weight roll: u uniform 0..1, t = u^e(L), e(L) = max(E_MIN, E_START - E_DROP * (L - 1) / (E_LEVEL - 1)); level E_LEVEL (40) and above sit on the ceiling
  E_START: 2.0, E_DROP: 1.2, E_MIN: 0.8, E_LEVEL: 40,
  ROUND_BELOW: 10, // lb: one decimal below this, whole pounds at or above
  // grade by t (upper bound exclusive) and portions (every species): Small < .40, Medium < .75, Large < .95, Trophy < .99, Colossal >= .99
  GRADES: [
    { id: 'small', name: 'Small', below: 0.40, portions: 1 },
    { id: 'medium', name: 'Medium', below: 0.75, portions: 2 },
    { id: 'large', name: 'Large', below: 0.95, portions: 4 },
    { id: 'trophy', name: 'Trophy', below: 0.99, portions: 7 },
    { id: 'colossal', name: 'Colossal', below: 1.01, portions: 10 },
  ],
  GULP: 10,                // portions per feed action (a Colossal is exactly one gulp); leftovers are never lost
  FEED_CAP_XP: 500,        // Bond XP per beast per calendar day from feeding (applied after Sweet Tooth)
  DAY_TZ: 'America/Chicago', // the daily cap's calendar day (open question 5 in the doc; same clock as the Bond v3 doc)
  FIGHT_HEAL_CAP: 0.15,    // % of max HP per fight: Combat.HEAL_CAP is the live number, this is the fallback
  EAT_CD_S: 3,             // (assumption, doc 2) a short cooldown between combat meals so food cannot be chain-eaten through the cap
  SWEET_TOOTH: { id: 'sweet_tooth', per: 0.10 }, // Beast tree Bond node: +10% food Bond XP per rank (dormant today: rank 0)
  FULL_BELLY: { id: 'full_belly', per: 0.05 },   // Beast tree: fish heal +5% more per rank (dormant; still inside the 15% fight cap)
  // Cooking (skill not built): cook() maps raw grade -> cooked portions. YIELD is 1 at every cooking level for now (placeholder).
  COOK: {
    SKILL: 'cooking',
    LEVEL_MIN: 1,
    YIELD: 1,
    PORTIONS: { small: 1, medium: 2, large: 4, trophy: 7, colossal: 10 },
  },
  RECORD_TOAST: 'New record', // not shown: Art will own record toasts and the Stringer UI
  // sites (ids mirror the fishing-sites branch); `sub` splits the Hollow rim's two lists
  SITES: {
    hollow_rim_a: { id: 'hollow_rim_a', site: 'hollow_rim', spot: 'fish_hollow_rim', name: 'Hollow rim A' },
    hollow_rim_b: { id: 'hollow_rim_b', site: 'hollow_rim', spot: 'fish_hollow_rim', name: 'Hollow rim B' },
    emberwound: { id: 'emberwound', site: 'emberwound', spot: 'fish_emberwound', name: 'Emberwound' },
    hushwood: { id: 'hushwood', site: 'hushwood', spot: 'fish_hushwood', name: 'Hushwood' },
    mirrorlake_docks: { id: 'mirrorlake_docks', site: 'mirrorlake_docks', spot: 'fish_mirrorlake_docks', name: 'Mirrorlake Docks' },
  },
  // 24 fish: [id, name, site list, rarity, min lb, typical lb (flavour only), max lb]. 16 Common, 5 Rare, 3 Super Rare.
  FISH: [
    ['pipwing', 'Pipwing', 'hollow_rim_a', 'common', 0.2, 0.5, 2], ['glowlure', 'Glowlure', 'hollow_rim_a', 'common', 0.5, 1.5, 6],
    ['rimsprite', 'Rimsprite', 'hollow_rim_a', 'common', 0.4, 1.2, 5], ['cobblewing', 'Cobblewing', 'hollow_rim_a', 'common', 1, 3, 10],
    ['ambersail', 'Ambersail', 'hollow_rim_a', 'common', 2, 5, 18], ['grainwisp', 'Grainwisp', 'hollow_rim_a', 'common', 0.5, 2, 8],
    ['chalkwhisk', 'Chalkwhisk', 'hollow_rim_a', 'common', 2, 5, 16], ['tinlance', 'Tinlance', 'hollow_rim_a', 'common', 4, 8, 28],
    ['coppercoil', 'Coppercoil', 'hollow_rim_b', 'common', 3, 7, 24], ['dunemoth', 'Dunemoth', 'hollow_rim_b', 'common', 4, 9, 30],
    ['glasslance', 'Glasslance', 'hollow_rim_b', 'rare', 2, 6, 20], ['lumenkite', 'Lumenkite', 'hollow_rim_b', 'rare', 6, 14, 45],
    ['shardmaw', 'Shardmaw', 'hollow_rim_b', 'rare', 20, 45, 180], ['heartfin', 'Heartfin', 'hollow_rim_b', 'super', 8, 22, 90],
    ['gleamscale', 'Gleamscale', 'hollow_rim_b', 'super', 25, 55, 220],
    ['slagwing', 'Slagwing', 'emberwound', 'common', 5, 12, 40], ['whiskerflare', 'Whiskerflare', 'emberwound', 'rare', 8, 20, 70],
    ['caldersun', 'Caldersun', 'emberwound', 'super', 30, 70, 240],
    ['hushwing', 'Hushwing', 'hushwood', 'common', 1, 3, 12], ['amberpuff', 'Amberpuff', 'hushwood', 'common', 0.8, 2, 8],
    ['seamwisp', 'Seamwisp', 'hushwood', 'common', 1, 3.5, 14],
    ['veilfin', 'Veilfin', 'mirrorlake_docks', 'common', 0.3, 0.8, 3], ['reedglint', 'Reedglint', 'mirrorlake_docks', 'common', 0.4, 1, 4],
    ['brasswing', 'Brasswing', 'mirrorlake_docks', 'rare', 6, 15, 50],
  ],
  // the doc's check numbers, asserted by test/fishfood.js: expected portions per catch by Fishing level
  CHECK: { levels: { 1: { e: 2.0, p: 1.73 }, 10: { e: 1.72, p: 1.83 }, 20: { e: 1.42, p: 1.97 }, 30: { e: 1.11, p: 2.18 }, 40: { e: 0.8, p: 2.51 } },
    grades1: [0.632, 0.234, 0.109, 0.020, 0.005], grades40: [0.318, 0.380, 0.240, 0.050, 0.013] },
  TEXT: { title: 'Fishing Stringer', empty: 'Nothing on the stringer yet. Every fish you catch hangs here, with no limit.', pouch: 'Food Pouch', process: 'Process', processAll: 'Process all', feed: 'Feed', record: 'Record', biggest: 'Biggest' },
};
