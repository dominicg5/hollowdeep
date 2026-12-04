/* ---------- FISHING skill: the numbers (design: hd-notes/fishing_skill/fishing_skill_design_v1.md + Art's fishing_skill_numbers_v2.md / fish_weight_grades_v2.md, Dominic 4 Dec 2026).
   Key 'fishing', name 'Fishing'. Same XP curve as every skill (Skills.xpToReach). Fish gate by Fishing level and site only; rods never gate fish, they only set speed.
   Size odds and the weight roll live in FISH_FOOD (src/fish_food_data.js, Art v2: level-only e(L), Colossal tail); XP by size is here (XP_SIZE).
   Logic: src/fishing.js (Fishing) and Skills.awardFish / Skills.fishXp (src/skills.js). Loaded before skills.js so the Skills tables can read it. ---------- */
const FISHING_CFG = {
  V: 1,
  SKILL: 'fishing', NAME: 'Fishing',
  // the skill-book icon is Art's: SKILL_ICONS.fishing = ICON (assets/ui/items/skill__fishing.png). The Skills screen row stays off until that art lands (BOOK_ROW: true then)
  ICON: 'skill:fishing', BOOK_ROW: false,
  // one cycle on a Twig is CYCLE_S; a rod's speed divides it; only the wait shrinks (the beats keep their length); level adds no speed (no level speed bonus)
  CYCLE_S: 30, WAIT_MIN_S: 0.3,
  BEATS: [['cast', 1.5], ['wait', 0], ['bite', 0.8], ['reel', 3.0], ['reveal', 2.5]], // wait = cycle - the rest (22.2 s on a Twig, 0.3 s on Ember Onyx)
  // rod speed (Art lures_v2 / numbers v2). ROD_CFG (src/rods.js, branch fishing-rods) is not on main: the hook in Fishing.rod() reads S.rod there and falls back to a Twig x1.00 without it
  ROD_SPEED: { twig: 1.00, bronze: 1.15, iron: 1.35, steel: 1.60, gold: 1.90, mithril: 2.20, rune: 2.60, lumen: 3.10, onyx: 3.70 },
  ROD_NEED: { twig: 1, bronze: 1, iron: 10, steel: 20, gold: 35, mithril: 50, rune: 65, lumen: 95, onyx: 120 }, // = ROD_CFG.GRADES[].need (equip level); used only when ROD_CFG has none
  // sites: need = the lowest fish level there (below it nothing can be cast). The three Hollow docks fish the rim's table at Lv 1
  SITES: {
    hollow_rim: { need: 1, name: 'Hollow rim' },
    mirrorlake_docks: { need: 1, name: 'Mirrorlake Docks' },
    hushwood: { need: 8, name: 'Hushwood' },
    emberwound: { need: 18, name: 'Emberwound' },
  },
  DOCKS: { need: 1, site: 'hollow_rim' },
  LIP_PAD_M: 4,              // metres past a site's lip that still count as standing at it
  STAND_K: 8,                // standing spots asked of FishSites.stand for idle walks
  // fish: [id, site, rarity, level, bandTo]. level = Fishing level to catch it (hard: below it the fish cannot bite). bandTo = end of Art's prime band:
  // past it a Common or Rare weighs ABOVE_BAND_W in its tier's draw (never gone); Super Rares never fade. Names, weights and portions are FISH_FOOD's.
  FISH: [
    ['pipwing', 'hollow_rim', 'common', 1, 3], ['glowlure', 'hollow_rim', 'common', 2, 6], ['rimsprite', 'hollow_rim', 'common', 3, 7], ['cobblewing', 'hollow_rim', 'common', 4, 8],
    ['ambersail', 'hollow_rim', 'common', 6, 10], ['grainwisp', 'hollow_rim', 'common', 7, 12], ['chalkwhisk', 'hollow_rim', 'common', 10, 16], ['tinlance', 'hollow_rim', 'common', 12, 18],
    ['coppercoil', 'hollow_rim', 'common', 14, 20], ['dunemoth', 'hollow_rim', 'common', 16, 22], ['glasslance', 'hollow_rim', 'rare', 18, 24], ['lumenkite', 'hollow_rim', 'rare', 22, 28],
    ['shardmaw', 'hollow_rim', 'rare', 28, 40], ['heartfin', 'hollow_rim', 'super', 15, 15], ['gleamscale', 'hollow_rim', 'super', 25, 25],
    ['slagwing', 'emberwound', 'common', 18, 24], ['whiskerflare', 'emberwound', 'rare', 25, 32], ['caldersun', 'emberwound', 'super', 35, 35],
    ['hushwing', 'hushwood', 'common', 8, 14], ['amberpuff', 'hushwood', 'common', 11, 16], ['seamwisp', 'hushwood', 'common', 20, 28],
    ['veilfin', 'mirrorlake_docks', 'common', 1, 4], ['reedglint', 'mirrorlake_docks', 'common', 5, 9], ['brasswing', 'mirrorlake_docks', 'rare', 12, 18],
  ],
  ABOVE_BAND_W: 0.25,
  // XP per catch = base x (1 + XP_SIZE.k x t^XP_SIZE.pow), t = the catch's position in its species range (Art v2: base at t = 0, 4x base at the exact max)
  // base = the XP band at the fish's level x RARITY_XP. Bands from 50 up are for later-layer fish (same rule: Mining's XP/h / matched-rod catches/h)
  XP_BANDS: [[1, 45], [10, 65], [20, 80], [35, 115], [50, 160], [65, 195], [95, 230], [120, 385]],
  RARITY_XP: { common: 1, rare: 4, super: 10 },
  XP_SIZE: { k: 3, pow: 10 },
  // rarity per cast (Art lures_v3): [id, name, level, kind, charges, [Common, Rare, Super] % active]. Idle and offline Rare / Super = active x IDLE_RS (the rest is Common).
  // A Rare roll before RARE_LEVEL, or a tier with no unlocked fish at the site, counts as Common. avail: false = needs a skill that does not exist yet (Cooking, Runecraft)
  LURES: [
    ['thread_fly', 'Thread Fly', 1, 'steady', 0, [98.95, 0.80, 0.25]],
    ['mossbead', 'Mossbead', 6, 'steady', 0, [98.90, 0.85, 0.25]],
    ['chum_bait', 'Chum Bait', 10, 'bait', 10, [98.73, 1.00, 0.27], 'cooking'],
    ['brass_spinner', 'Brass Spinner', 14, 'steady', 0, [98.78, 0.95, 0.27]],
    ['needle_jig', 'Needle Jig', 18, 'steady', 0, [98.55, 1.25, 0.20]],
    ['glowgrub', 'Glowgrub', 20, 'steady', 0, [98.60, 1.10, 0.30]],
    ['longshot', 'Longshot', 24, 'steady', 0, [98.80, 0.80, 0.40]],
    ['rune_knot', 'Rune Knot', 28, 'charged', 20, [98.29, 1.35, 0.36], 'runecraft'],
    ['tether_tie', 'Tether Tie', 33, 'charged', 30, [98.08, 1.50, 0.42], 'runecraft'],
    ['opal_sun', 'Opal Sun', 40, 'charged', 10, [97.90, 1.60, 0.50], 'runecraft'],
  ],
  LURE_DEFAULT: 'thread_fly',
  IDLE_RS: 0.25, RARE_LEVEL: 12,
  // idle: the one idle timer (IdleCombat.accrue: 5 s ticks online, one batch on return, the 72 h away cap). Same XP per hour as active (no idle throttle).
  // ROLL_MAX casts of a batch are rolled one by one; the rest are scaled from them. An away batch lands on the stringer as grouped stacks (species + rarity + grade).
  IDLE: { SLOT: 'c', TASK: 'idle:fish:', EFF: 1, AWAY_EFF: 1, ROLL_MAX: 2000, REPATH_S: 3 },
  ACTIVE: { TICK_MS: 250, DT_MAX_S: 2 }, // the active loop's clock; a hidden / throttled page never banks more than DT_MAX_S a tick (time away is idle's job)
  TEXT: { lvl: 'Fishing level {n}', lock: 'Fishing Lv {n} to cast here', noRod: 'Needs a rod', far: 'Stand at a fishing spot', lure: 'Fishing Lv {n} for this lure', soon: 'Not yet' },
};
