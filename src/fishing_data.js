/* ---------- FISHING skill: the numbers (design: hd-notes/fishing_skill/fishing_skill_design_v1.md + Art's fishing_skill_numbers_v2.md / fish_weight_grades_v2.md, Dominic 4 Dec 2026).
   Key 'fishing', display name FISHING_CFG.NAME ('Fly Fishing'). Same XP curve as every skill (Skills.xpToReach). Fish gate by Fly Fishing level and site only; rods never gate fish, they only set speed.
   Size odds and the weight roll live in FISH_FOOD (src/fish_food_data.js, Art v2: level-only e(L), Colossal tail); XP by size is here (XP_SIZE).
   Logic: src/fishing.js (Fishing) and Skills.awardFish / Skills.fishXp (src/skills.js). Loaded before skills.js so the Skills tables can read it. ---------- */
const FISHING_CFG = {
  V: 1,
  SKILL: 'fishing', NAME: 'Fly Fishing',
  // the skill-book icon is Art's (fishing_ui_v1 export): SKILL_ICONS.fishing = ICON (assets/ui/items/skill__fishing.png); the Skills screen row is on
  ICON: 'skill:fishing', BOOK_ROW: true,
  // one cycle on a Twig is CYCLE_S; a rod's speed divides it; only the wait shrinks (the beats keep their length); level adds no speed (no level speed bonus)
  CYCLE_S: 30, WAIT_MIN_S: 0.3,
  BEATS: [['cast', 1.5], ['wait', 0], ['bite', 0.8], ['reel', 3.0], ['reveal', 2.5]], // wait = cycle - the rest (22.2 s on a Twig, 0.3 s on Ember Onyx)
  // rod speed (Art lures_v2 / numbers v2). ROD_CFG (src/rods.js, branch fishing-rods) is not on main: the hook in Fishing.rod() reads S.rod there and falls back to a Twig x1.00 without it
  ROD_SPEED: { twig: 1.00, bronze: 1.15, iron: 1.35, steel: 1.60, gold: 1.90, mithril: 2.20, rune: 2.60, lumen: 3.10, onyx: 3.70 },
  ROD_NEED: { twig: 1, bronze: 1, iron: 10, steel: 20, gold: 35, mithril: 50, rune: 65, lumen: 95, onyx: 120 }, // = ROD_CFG.GRADES[].need (equip level); used only when ROD_CFG has none
  // sites: need = the lowest fish level there (below it nothing can be cast). (Dominic 4 Dec) the Hollow rim crevice is gone: three crevice sites + the three Hollow docks,
  // which share one table ('hollow_docks', the rim's old fish) at Lv 1
  SITES: {
    hollow_docks: { need: 1, name: 'Hollow docks' },
    mirrorlake_docks: { need: 1, name: 'Mirrorlake Docks' },
    hushwood: { need: 8, name: 'Hushwood' },
    emberwound: { need: 18, name: 'Emberwound' },
  },
  DOCKS: { need: 1, site: 'hollow_docks', STAND_U: 24 }, // STAND_U: metres out along a dock where idle fishing walks her (the main deck's end)
  LIP_PAD_M: 4,              // metres past a site's lip that still count as standing at it
  STAND_K: 8,                // standing spots asked of FishSites.stand for idle walks
  // fish: [id, site, rarity, level, bandTo]. level = Fishing level to catch it (hard: below it the fish cannot bite). bandTo = end of Art's prime band:
  // past it a Common or Rare weighs ABOVE_BAND_W in its tier's draw (never gone); Super Rares never fade. Names, weights and portions are FISH_FOOD's.
  FISH: [
    ['pipwing', 'hollow_docks', 'common', 1, 3], ['glowlure', 'hollow_docks', 'common', 2, 6], ['rimsprite', 'hollow_docks', 'common', 3, 7], ['cobblewing', 'hollow_docks', 'common', 4, 8],
    ['ambersail', 'hollow_docks', 'common', 6, 10], ['grainwisp', 'hollow_docks', 'common', 7, 12], ['chalkwhisk', 'hollow_docks', 'common', 10, 16], ['tinlance', 'hollow_docks', 'common', 12, 18],
    ['coppercoil', 'hollow_docks', 'common', 14, 20], ['dunemoth', 'hollow_docks', 'common', 16, 22], ['glasslance', 'hollow_docks', 'rare', 18, 24], ['lumenkite', 'hollow_docks', 'rare', 22, 28],
    ['shardmaw', 'hollow_docks', 'rare', 28, 40], ['heartfin', 'hollow_docks', 'super', 15, 15], ['gleamscale', 'hollow_docks', 'super', 25, 25],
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
  // rarity per cast (Art lures_v3): [id, name, level, [Common, Rare, Super] % active]. Idle and offline Rare / Super = active x IDLE_RS (the rest is Common).
  // A Rare roll before RARE_LEVEL, or a tier with no unlocked fish at the site, counts as Common. (Dominic 4 Dec) lures unlock by Fishing level only and are unlimited:
  // no Cooking / Runecraft locks, no bait stacks, no charges.
  LURES: [
    ['thread_fly', 'Thread Fly', 1, [98.95, 0.80, 0.25]],
    ['mossbead', 'Mossbead', 6, [98.90, 0.85, 0.25]],
    ['chum_bait', 'Chum Bait', 10, [98.73, 1.00, 0.27]],
    ['brass_spinner', 'Brass Spinner', 14, [98.78, 0.95, 0.27]],
    ['needle_jig', 'Needle Jig', 18, [98.55, 1.25, 0.20]],
    ['glowgrub', 'Glowgrub', 20, [98.60, 1.10, 0.30]],
    ['longshot', 'Longshot', 24, [98.80, 0.80, 0.40]],
    ['rune_knot', 'Rune Knot', 28, [98.29, 1.35, 0.36]],
    ['tether_tie', 'Tether Tie', 33, [98.08, 1.50, 0.42]],
    ['opal_sun', 'Opal Sun', 40, [97.90, 1.60, 0.50]],
  ],
  // lure affinity (Dominic 4 Dec, Art's lure_affinity_v1.md): once the tier is rolled, the lure's favoured fish weigh AFF_MULT[rarity] times more in that tier's species pick
  // at the site (renormalised inside the tier, never across tiers). Lures never touch size, weight, grade or speed. Idle and away use the same multipliers.
  AFFINITY: {
    thread_fly: ['pipwing', 'veilfin', 'grainwisp'], mossbead: ['cobblewing', 'hushwing', 'amberpuff'], chum_bait: ['rimsprite', 'reedglint'],
    brass_spinner: ['brasswing', 'ambersail', 'tinlance'], needle_jig: ['glasslance', 'chalkwhisk'], glowgrub: ['glowlure', 'lumenkite'], longshot: ['seamwisp', 'dunemoth'],
    rune_knot: ['shardmaw', 'gleamscale'], tether_tie: ['heartfin', 'coppercoil'], opal_sun: ['caldersun', 'whiskerflare', 'slagwing'],
  },
  AFF_MULT: { common: 3, rare: 2, super: 2 },
  // rewards (Dominic 4 Dec). MAX: a catch at the species' exact max weight (FishFood's MAX flag) marks S.fishing.skins[species] = true and fires 'hd:fishskin'
  // (a special rod skin; the skin art is not drawn yet, so nothing shows). WORLD_RECORD: the #1 record-size catch of a species across ALL players pays XP once per species,
  // only when a server confirms it (Fishing.awardWorldRecord with a verifier set by Fishing.setRecordServer). There is no leaderboard backend yet: nothing local ever grants it.
  WORLD_RECORD: { XP: 100000 },
  LURE_DEFAULT: 'thread_fly',
  IDLE_RS: 0.25, RARE_LEVEL: 12,
  // idle: the one idle timer (IdleCombat.accrue: 5 s ticks online, one batch on return, the 72 h away cap). Same XP per hour as active (no idle throttle).
  // ROLL_MAX casts of a batch are rolled one by one; the rest are scaled from them. An away batch lands on the stringer as grouped stacks (species + rarity + grade).
  IDLE: { SLOT: 'c', TASK: 'idle:fish:', EFF: 1, AWAY_EFF: 1, ROLL_MAX: 2000, REPATH_S: 3 },
  // (Dominic 4 Dec) the cast, from the cast beat's start on the real clock (seconds; ~1 s in all): wind-up (rod tilted back over her shoulder), pause, forward whip, follow-through (overshoot), settle into the resting hold
  // (ROD_CFG.HOLD.two). POSE = the rod's target in her own frame (m; her right is -x, forward +z): at = where the grip's middle is held, aim = the butt-to-tip line. The line leaves the TIP at RELEASE_S (into the whip)
  // and the bobber flies FLY_S to the water, landing as the follow-through ends; DANGLE_PX = how far it hangs below the tip before the release, LAG = how late it swings behind the tip (0..1 per frame)
  CAST: { WIND_S: 0.30, PAUSE_S: 0.10, WHIP_S: 0.16, FOLLOW_S: 0.14, SETTLE_S: 0.35, OVERSHOOT: 1.6, SETTLE_OVERSHOOT: 0.9, RELEASE_S: 0.54, FLY_S: 0.45, HANG_ROD: 0.16, LAG: 0.22, ARC_FRAC: 0.3,
    // (Dominic 6 Dec) one-handed overhead cast: the right hand lifts the rod up and back over her right shoulder (windMid splits WIND_S, total 0.30 unchanged); the tip arcs
    // above and behind her head, never through her torso, head or pack. The left arm stays off the rod at her side until the settle into the two-handed retrieve.
    POSE: { windMid: { at: [-0.24, 1.20, 0.02], aim: [0.08, 0.96, -0.18], elbowR: [-1.15, -0.35, -0.40] }, wind: { at: [-0.26, 1.30, -0.08], aim: [0.10, 0.42, -0.90], elbowR: [-1.20, -0.30, -0.45] }, whipMid: { at: [-0.26, 1.14, 0.18], aim: [0.08, 0.55, 0.82], elbowR: [-1.15, -0.45, 0.15] }, whip: { at: [-0.20, 1.00, 0.34], aim: [0.05, 0.28, 0.96], elbowR: [-1.10, -0.55, 0.45] }, follow: { at: [-0.18, 0.88, 0.44], aim: [0.05, 0.08, 0.99], elbowR: [-1.00, -0.55, 0.40] },
      hook: { at: [-0.14, 0.80, 0.20], aim: [0.36, 0.66, 0.76], elbowL: [-1.04, -1.0, 0.30], elbowR: [-1.3, -1, 0.1] },
      fightLo: { at: [-0.14, 0.82, 0.20], aim: [0.36, 0.74, 0.76], elbowL: [-1.04, -1.0, 0.30], elbowR: [-1.3, -1, 0.1] },
      fightHi: { at: [-0.14, 0.85, 0.20], aim: [0.36, 0.84, 0.74], elbowL: [-1.04, -1.0, 0.30], elbowR: [-1.3, -1, 0.1] } } },
  // (Dominic 4-6 Dec, bass fishing) the rig: ONE cast per catch, no bobber and no waiting pose. She casts from her spot (her position and facing there), the lure lands about DIST_FRAC of the old landing distance out (0.5: half of the old far point, 50% farther than the first third-distance pass)
  // in the clouds (a random angle +-ANG_DEG and distance factor K_MIN..K_MAX, never the same place twice running: at least MIN_DA_DEG or MIN_DK from the last), then retrieves slowly and steadily, the retrieve filling the
  // time from the landing to the bite (the cycle less the fixed beats: slower rods reel slower), the lure ending IN_FRAC of the way back with the line still out when the fish takes it. The bite beat is the
  // hook set (a sharp pull back), the reel beat the fight (fast reel, the rod bent hard, the line darting). TIP_U: the line leaves the rod's tip (a fraction of its length: 1 = the very end)
  RIG: { TIP_U: 1, LURE_R: 2.6, RIPPLE_K: 0.6, SAG_PX: 22, SAG_M: 0.45, LINE_W: 0.006, LINE_REF: 6, LINE_W_MIN: 0.0025, LINE_W_MAX: 0.016, LINE_COL: 0x8ea49c, LINE_GLOW: 0x7ff3e8, LINE_GLOW_W: 2.4, LINE_GLOW_K: 0.3, LINE_SEG: 20, IN_FRAC: 0.88, NEAR_M: 1.2, BEND_IN: 14, BEND_OUT: 7,   // LINE_W: half-width (m) at LINE_REF m from the camera, clamped to LINE_W_MIN..MAX so it stays a thin fishing line; LINE_COL: muted grey-green (not a bright glow); SAG_M: slack sag (m); BEND_IN / OUT: how fast the rod flexes under load / relaxes (per s)
   
    SPREAD: { DIST_FRAC: 0.5, ANG_DEG: 22, K_MIN: 0.8, K_MAX: 1.25, MIN_DA_DEG: 9, MIN_DK: 0.14 },
    LAND_S: 0.99,                       // the lure lands this long after the cast begins (CAST.RELEASE_S + CAST.FLY_S)
    RETRIEVE: { CRANK_HZ: 0.9, WOBBLE_M: 0.25, WOBBLE_HZ: 0.7, BEND: 0.04, AT_OFF: [0, 0, 0] },   // crank turns / s at a 5 s retrieve scale (x 5 / retrieve s, clamped), the lure's sideways wander (m), the rod's load (tip bend, m); AT_OFF: none — HOLD.two already places the rod out in front (Dominic t1142u-t1144u); an extra nudge was flipping the retrieve elbow in
    HOOK: { SET_S: 0.25, BEND: 0.24, SNAP: 1 },     // the pull back takes SET_S; the rod flexes to BEND m at the tip
    FIGHT: { CRANK_HZ: 3.4, DART_M: 1.5, DART_HZ: 1.6, PULSE_HZ: 2.3, BEND: 0.36, BEND_PULSE: 0.1, PUMP_HZ: 0.85, LEAN: 1, NEAR_FRAC: 0.97 } },
  // (Dominic 4-6 Dec) the catch reveal: the clip's card screen fills SIZE of the screen's height (0.75: 50% bigger than the first half-screen pass; centred, aspect kept, never wider than the viewport; the rays and card scale with it; the game shows around it, dimmed by DIM),
  // and it closes itself AUTO_S seconds after the clip is on screen if she does not tap (a tap still closes it early)
  REVEAL: { SIZE: 0.75, AUTO_S: 5, DIM: 0.45, RADIUS: 14, START_FALLBACK_S: 2 },
  ACTIVE: { TICK_MS: 250, DT_MAX_S: 2 }, // the active loop's clock; a hidden / throttled page never banks more than DT_MAX_S a tick (time away is idle's job)
};
FISHING_CFG.TEXT = { lvl: FISHING_CFG.NAME + ' level {n}', lock: FISHING_CFG.NAME + ' Lv {n} to cast here', noRod: 'Needs a rod', far: 'Stand at a fishing spot', lure: FISHING_CFG.NAME + ' Lv {n} for this lure' };
