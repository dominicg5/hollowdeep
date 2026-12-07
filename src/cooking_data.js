/* ---------- COOKING skill: the numbers (spec: /workspace/mia/design/cooking/cooking_skill_v1.md, approved by Dominic via Art, 6 Dec 2026). Data only; logic is src/cooking.js, the placeholder panel src/cooking_ui.js.
   Key 'cooking', name 'Cooking'. Same XP curve as Mining / Smithing / Fishing (Skills.xpToReach), no max level. Cook at the dock campfires or the Ledge fireplace (both identical).
   One cook = 1 raw fish off the Fishing Stringer -> 1 cooked food item (food:lv<tier>_<rarity>, FishFood.foodId) straight into the backpack. Nothing is stored on the fire.
   Art designs ALL Cooking icons and screens: the Skills-row icon below borrows an existing food icon until his own arrives. Held for later: alchemy circles / special fires. ---------- */
const COOKING_CFG = {
  V: 1,
  SKILL: 'cooking', NAME: 'Cooking', SAVE: 'cooking',
  ICON: 'skill:cooking', BOOK_ROW: true,   // the Skills-screen row: Art's skill book (assets/ui/items/skill__cooking.png)
  // time per cook: BASE_S, minus PER_LEVEL (a fraction of BASE_S) for each Cooking level above 1, never under FLOOR_S (linear: Lv 1 = 6.0 s, the floor from Lv 68)
  TIME: { BASE_S: 6.0, PER_LEVEL: 0.01, FLOOR_S: 2.0 },
  // the gate: Cooking level must be at least the fish's Fishing level (FISHING_CFG.FISH[i][3]); no other requirement
  GATE: 'fish-level',
  // XP per cook = the Fishing XP for catching that fish at its rarity (Skills.fishBand(level) x FISHING_CFG.RARITY_XP[rarity]); the size bonus is not applied (a stack has no single size)
  XP: { FROM: 'fishing', SIZE: false, MULT: 1 },
  // how close she must be to a fire to start cooking there (and stay, for it to keep cooking)
  FIRE: { REACH_M: 4.0, TAP_PAD_PX: 26, NEAR_PAD_PX: 48, TAP_H_M: 1.3, HOME_NEAR: 2.0 }, // REACH_M: how far (m past a dock campfire's ring) she may be to start or keep cooking there; HOME_NEAR: the same at the Ledge fireplace (m from where she stands to cook). A tap on a dock campfire walks her up, then the panel opens. NEAR_PAD_PX: extra screen px around the fire so a ground tap beside it walks there instead of snapping onto the dock.
  // (6 Dec, t1192u) while she cooks at a fire: the furnace reach clip (char3d workBody), with a slighter knee bend, a lean, and a reach toward the fire, looping while cooking. SINK / LEAN are fractions of the furnace motion; REACH keeps the arms at full stretch so the hand goes to the fire.
  POSE: { LOOP_MS: 1700, SINK: 0.52, LEAN: 0.80, REACH: 1.0 },
  TICK_MS: 200,           // how often a running cook checks its clock (a step is capped so a background tab never catches up in a burst)
  MAX_STEP_S: 0.5,
  EVENTS: { COOK: 'hd:cook', STATE: 'hd:cookstate' }, // window events: one per cooked item, and one on every start / stop (why: stop | empty | full | gate | away | closed | swap)
  // ---- Art's Cooking UI v2 (/workspace/mia/concepts/cooking_ui_v1, approved by Dominic via Art, 6 Dec 2026): the words on his mockups, nothing else. Look and layout are in src/cooking_ui.js (and src/cooking_idle_ui.js for the Idle Menu).
  // Fish are picked by SPECIES from the Stringer; any number can be queued and they cook in the order picked. WARN is the one approved warning line (Dominic, 6 Dec 2026).
  TEXT: { TITLE: 'Cooking', FIRE: { camp: 'Dock campfire', hearth: 'Hearth' }, LV: 'Lv {n}', FISH_LV: 'Fish Lv {n}', COOK_LV: 'Cooking Lv {n}', FAR: 'Stand by a fire', MORE: '\u25BC more on your Stringer',
    SUB: '{fire} \u00B7 from your Stringer \u00B7 tap to queue, tap again to remove', SUB_EMPTY: '{fire} \u00B7 nothing on your Stringer',
    EMPTY: 'Nothing on your Stringer', EMPTY_SUB: 'Catch fish at a dock. They hang on your Stringer until you cook them.',
    READY: 'Ready \u00B7 {n} in queue', COOKING: 'Cooking \u00B7 {s} s', EACH: '{s} s each', PER: '{s} s per cook', XP: '+{n} XP', XP_EACH: '+{n} XP each', CYCLE: '1 raw \u2192 1 food, in order', FROM: '{rarity} \u00B7 from {fish}', LEFT: 'left',
    WARN: 'Idle cooking stops if your backpack runs out of space.', COOK: 'Cook', STOP: 'Stop', CLOSE: 'Close', FULL: '\uD83C\uDF92 Backpack full' }, // FULL is the game's own backpack-full toast (Craft), not panel text
  // Idle cooking (Art's idle_menu_*_v2 mockups): a row in the Idle Task list, a setup card, and the running card. The words are his.
  IDLE: { MODE: 'cooking', SLOT: 'c', TASK: 'idle:cook', GLYPH: 'assets/ui/idle/g_cook.png', AWAY_EFF: 1,
    TEXT: { NAME: 'Idle cooking', STATE: 'Cooking', SUB: 'From your Stringer \u00B7 tap to queue, tap again to remove', START: 'Start', BACK: 'Back', RUN: '{name} \u00B7 {fire} \u00B7 {state}', QUEUE: '{n} in queue', XPH: '\u2248 {n} XP/h', WARN: 'Idle cooking stops if your backpack runs out of space.' } },
  // the panel's art: framed food icons exist for these tier levels (the highest one at or below a tier is shown), the fish icons are the Journal's (assets/ui/fish_ui)
  UI: { FOOD: 'assets/ui/cooking/food__lv{n}_{r}_80pt@{k}x.png', FOOD_LEVELS: [1, 5, 10, 15, 20, 25, 30, 35], FISH: 'assets/ui/fish_ui/fish_{id}@{k}x.png', CLOSE: 'assets/ui/icons/btn_close_idle.webp', SKILL: 'assets/ui/items/skill__cooking.png', ROWS: 4, Z: 55 },
};
