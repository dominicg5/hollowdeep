/* ---------- ALCHEMY skill: the numbers that are not upkeep maths (Art's design, approved by Dominic 7 Dec 2026: /workspace/mia/design/alchemy/alchemy_layout_v8.md, alchemy_catalog_v3.md, alchemy_levels_placement_v2.md).
   Upkeep (lantern, drains, ports, stacking, away, XP, quality, burn discount): ALCHEMY_UPKEEP_CFG / AlchemyUpkeep in src/alchemy_upkeep.js, a straight port of alchemy_lumen_config_v8.js.
   Recipes and creature drops: ALCHEMY_RECIPES / ALCHEMY_DROPS in src/alchemy_recipes_data.js (generated from catalog v3). Logic: src/alchemy.js (Alchemy). World circles: src/alchemy_world.js. The Alchemy Book (sheet + HUD): src/alchemy_book.js with its words in src/alchemy_book_data.js; placing a circle: src/alchemy_summon.js.
   Art designs every icon and screen (approved icons: /workspace/mia/concepts/alchemy_icons_v1/export, circles: alchemy_style_v1/export). Anything Art has not drawn yet is marked TEMP and listed in hd-notes/alchemy/ART_NEEDS.md.
   Words: only the ones the design uses (no explanatory text). Never 'she' / 'he' in game text. ---------- */
const ALCHEMY_CFG = {
  V: 1, SKILL: 'alchemy', NAME: 'Alchemy', SAVE: 'alchemy', BOOK_ROW: true, ICON: 'skill:alchemy',
  TICK_MS: 1000,              // the lantern clock while the game is open (the maths is exact per segment: AlchemyUpkeep.advance)
  ITEM_PREFIX: 'alc:', DROP_PREFIX: 'drop:',
  // ---- placement (levels v2 §4.1-4.3): metres. Craft-type circles are cast CAST_M in front of her, draped on the ground; she walks in to craft (centre within radius - IN_PAD_M)
  PLACE: { CAST_M: 3.0, CAST_PAD_M: 1.2, IN_PAD_M: 0.3, PROBE_OUT_M: 1.0, PROBES: 16, MAX_DROP_M: 0.8, MAX_RANGE_M: 0.6, MAX_SLOPE_DEG: 12, WATER_M: 3, HOLLOW_M: 25, LIFT_M: 0.04, CELL_M: 0.25 },
  // craft circle look steps (levels v2 §3.1): her Alchemy level when cast -> radius (1.2 m at V1 .. 1.8 m at V13) and which of Art's circle tiers is drawn
  LOOK: { LEVELS: [1, 5, 10, 15, 20, 25, 35, 45, 55, 65, 75, 85, 99], R0: 1.2, R1: 1.8, R300: 3.0, SPIN_S: { chalk: 0, bound: 120, prime: 120 } },
  ANCHOR: { R_M: 1.2, BEACON_M: 3 },
  // Super circles (levels v2 §4.3, layout v8 §17): radius by rank, Super II grows past Lv 99 to 340 m at Lv 290, capped at the largest spawn zone
  SUPER: { R_M: [160, 240], GROW: { FROM: 99, TO: 290, R_TO: 340, CAP: 339 }, CURTAIN_M: [8, 16], LIFT_M: 1.5, SIGIL_M: 40, SIGIL_UP_M: 40, SEG: 192, GRACE_S: 2 },
  // circle glow + brewing pulse (Art, alchemy_book_v2 / alchemy_world.js): opacity = base + amp x wave. Idle: a slow BREATH_S breath; brewing (standing in it while Alchemy.making()): a BEAT_S heartbeat, the glyph band lagging LAG rad
  GLOW: { TEAL: '#3FF0E4', RED: '#FF5A44', BREATH_S: 4, BEAT_S: 1.1, BEAT_POW: 1.7, LAG: 2.1, BREW_SCALE: 0.03, BLOOM_R: 1.3, BLOOM_UP_M: 0.12, POOL_R: 1.9, POOL_UP_M: 0.22, BAND_SPIN: -1.6, GHOST_ART_OP: 0.8,
    IDLE: { emis: [0.30, 0.10], band: [0.40, 0.12], bloom: [0.20, 0.08], pool: [0.36, 0.10], rim: [0.55, 0.1], rimband: [0.6, 0.15], sigil: [0.8, 0.1], halo: [0.4, 0.1] },
    BREW: { emis: [0.30, 0.45], band: [0.40, 0.50], bloom: [0.18, 0.24], pool: [0.34, 0.50], rim: [0.5, 0.35], rimband: [0.6, 0.3], sigil: [0.7, 0.3], halo: [0.3, 0.55] },
    RIM_LOD: 0.10, BAND_LOD: 0.006, BAND_MIN_M: 0.6 },
  // the Super preview's marks (Art's 04c screens): creatures inside gold, outside red, the zone's wander ring dashed amber, you white; sizes are a share of the camera distance
  // Dominic (t1239u, via Art's pick): creature markers are small teal dots with a dark outline, bright inside the ring, dimmed outside
  MARKS: { DOT: 0x3ff0e4, OUTLINE: 0x0b2422, OUT_OP: 0.4, OUTLINE_K: 1.4, ZONE: 0xffb347, ME: 0xffffff, DOT_K: 0.006, ME_K: 0.012, RING_K: 0.0035, LIFT_U: [3, 6, 8] }, // lifts in scene units: dots, zone ring, you
  // creature drops follow catalog v3 §9 (rates in ALCHEMY_DROP_RATE)
  // ---- type colours (levels v2 §3.2)
  COL: { Lumen: '#3FF0E4', Ward: '#B8873A', Heart: '#B5532F', Venom: '#7FA33F', Ember: '#F08A2A' },
  ROLES: ['craft', 'coat', 'fire', 'super', 'teleport'],
  TIER_NAMES: ['Chalk', 'Bound', 'Prime', 'Super I', 'Super II'],
  // ---- art (Art's approved exports, copied under assets/ui/alchemy). TEMP = a stand-in until Art draws it (ART_NEEDS.md)
  ART: {
    ITEM: 'assets/ui/alchemy/items/{id}.webp',
    UI: 'assets/ui/alchemy/ui/{id}.webp',
    BTN: 'assets/ui/alchemy/buttons/btn_alchemy_{k}_{s}.webp',
    CIRCLE: 'assets/ui/alchemy/circles/circle_{k}_512.webp', CIRCLE_ICON: 'assets/ui/alchemy/circles/circle_{k}_64pt@2x.webp',
    TIER_TEX: ['chalk_v3', 'bound', 'prime', 'super1', 'super2'],
    TYPE_TEX: { craft: 'type_craft', coat: 'type_coat', fire: 'type_fire', teleport: 'type_teleport', super: 'type_super' },
    SIGIL: { craft: 'ui_sigil_craft', coat: 'ui_sigil_coat', fire: 'ui_sigil_fire', super: 'ui_sigil_super', teleport: 'ui_sigil_teleport' },
    LANTERN: ['ui_lantern_empty', 'ui_lantern_partial', 'ui_lantern_full'],
    GLYPH: { cast: 'ui_glyph_cast', dismiss: 'ui_glyph_dismiss', drain: 'ui_glyph_drain', refill: 'ui_glyph_refill', menu: 'ui_glyph_menu' },
    GHOST: { ok: 'assets/ui/alchemy/book/ghost_valid_512.webp', no: 'assets/ui/alchemy/book/ghost_invalid_512.webp' }, // Art's placement ghosts (alchemy_book_v2)
    BADGE: 'assets/ui/alchemy/ui/badge_{k}_18pt@{d}.webp', // Art's Fine / Masterwork badges (alchemy_icons_v6), 18 pt
  },
  // ---- words (the design's own: lantern now / max, net per minute, a clock when negative; quality names; the one away line)
  TEXT: {
    TITLE: 'Alchemy', LV: 'Lv {n}', NET: '{s}/min', MAX: '{a} / {b}',
    ROLE: { craft: 'Craft', coat: 'Coat', fire: 'Fire', super: 'Super', teleport: 'Anchor' },
    CAST: 'Cast', DISMISS: 'Dismiss', MAKE: 'Make', STOP: 'Stop', DRINK: 'Drink', EAT: 'Eat', APPLY: 'Apply', PLACE: 'Place', MOVE: 'Move', RECALL: 'Recall', CLOSE: 'Close', BACK: 'Back',
    TOOL: ['Tool 1', 'Tool 2'], QUALITY: ['Standard', 'Fine', 'Masterwork'], OFF: '-{p}%', X3: '\u00d7{n}', CHARGES: '{n} hits',
    AWAY_DROP: 'Circles went out after {t}', OUT: 'Circles went out',
    LOW: 'Not enough Lumenescence', FULL: 'Lantern is full', BAG_FULL: '\ud83c\udf92 Backpack is full', NO_FIGHT: 'You are already at full health', IN_FIGHT: 'Not in a fight', NO_BEAST: 'No beast for this tonic',
    NEED_COAT: 'Stand in your Coat circle', DROP: '{name}',
  },
};
