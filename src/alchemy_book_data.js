/* ---------- ALCHEMY BOOK data (Art's Alchemy Book v1 + v2 mockups, approved by Dominic 7 Dec 2026). Every word the book, the placement bar and the HUD chips show, the book's sections and
   filter chips, the art paths, and the Super preview camera. The logic is in alchemy_book.js (the sheet + HUD) and alchemy_summon.js (pick -> ghost -> Cast). In-game text says "you", never she / he. */
const ALCHEMY_BOOK_CFG = {
  ART: {
    BOOK: 'assets/ui/alchemy/book/btn_alchemy_book_{s}.webp',  // idle / pressed (the HUD button and the sheet's header)
    CANCEL: 'assets/ui/icons/btn_cancel_idle.webp',
  },
  HUD: { COLUMN: ['idleHud', 'exSkillsBtn', 'exBagBtn', 'exMapBtn'], STEP_PX: 64 }, // lumen_labels_v1: the book button goes to the top of the right-hand HUD column, same right edge, one step (64 px) above the topmost button shown (Dev's placement, Dominic t1239u)
  TOTAL: 116,               // the "83/116" on the Recipes tab: every recipe in the catalog
  PORT_NAMES: { c: 'C', n: 'N', ne: 'NE', e: 'E', se: 'SE', s: 'S', sw: 'SW', w: 'W', nw: 'NW' },
  RING: ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'],
  KIND_SHORT: { idleCombat: 'Idle', drill: 'Drill', beastCombat: 'Beast', moleSmithing: 'Mole', idleMining: 'Mining', idleFishing: 'Fishing', idleCooking: 'Cooking' },
  KIND: { idleCombat: 'Idle combat', drill: 'Drill', beastCombat: 'Beast combat', moleSmithing: 'Mole smith', idleMining: 'Idle mining', idleFishing: 'Idle fishing', idleCooking: 'Idle cooking' },
  // Recipes tab sections: [role, title, subtitle, sigil, recipe groups (ALCHEMY_RECIPES .s)], filter chip. Each lists every known recipe plus the next locked one.
  FAM: [
    { role: 'craft', h: 'Craft circle', sub: 'Potions', s: ['pot'], f: 'craft' },
    { role: 'craft', h: 'Craft circle', sub: 'Ingredients', s: ['int'], f: 'craft' },
    { role: 'craft', h: 'Craft circle', sub: 'Beast tonics', s: ['beast'], f: 'craft' },
    { role: 'coat', h: 'Coat circle', sub: 'Sword coatings', s: ['coat'], f: 'coat' },
    { role: 'fire', h: 'Fire circle', sub: 'Flame meals and Lumen food', s: ['fire', 'food'], f: 'fire' },
    { role: 'teleport', h: 'Anchor', sub: 'Teleport', s: ['tele'], f: 'teleport' },
    { role: 'super', h: 'Super circle', sub: 'Area buffs', s: ['super'], f: 'super' },
  ],
  FILTERS: [['All', null], ['Potions', 'craft'], ['Coatings', 'coat'], ['Meals', 'fire'], ['Anchors', 'teleport'], ['Super', 'super']],
  // Circles tab sections
  CIRCLES: {
    craft: { h: 'Craft circle', sub: 'walk in to brew' }, coat: { h: 'Coat circle', sub: 'coat a sword' }, fire: { h: 'Fire circle', sub: 'meals and Lumen food' },
    teleport: { h: 'Anchor', sub: 'permanent teleport' }, super: { h: 'Super circle', sub: 'area buff for you and your beasts' },
  },
  FX_MAX: 60,               // a recipe row's effect line is cut to this many characters
  TEXT: {
    TITLE: 'Alchemy Book', LV: 'Alchemy Lv {n}', CLOSE: 'Close',
    REFILL: 'Idle refill', RUNNING: '{a} of {b} ports running', DRAIN: 'Drain', NO_CIRCLE: 'no circle', ONE: '1 circle', MANY: '{n} circles (strained)', NET: 'Net',
    // lumen_labels_v1 (proposed, not approved): the Lumenescence name on the lantern card, and plain "from idle / by circles" labels
    LUMEN_NAME: ALCHEMY_UPKEEP_CFG.NAME, GAIN: 'Gained from idle', USED: 'Used by Alchemist Circles', RUNNING_A: '{a}/{b} ports',
    USED_ONE: '1 Alchemist Circle', USED_MANY: '{n} Alchemist Circles (strained)', USED_NONE: 'no Alchemist Circle',
    EMPTIES: 'empties in {t}', FULL: 'lantern full', FILLS: 'full in {t}',
    PAUSED: '+0 (paused)', RESTING: 'Beast resting', NO_TASK: 'No task', ZERO: '+0/min', MORE: '{n} more ports at Combat {lv}', PER_MIN: '+{v}/min',
    TAB_REC: 'Recipes', TAB_CIR: 'Alchemist Circles', ACTIVE_N: '{n} active', NONE_ACTIVE: 'none active',
    LEGEND: ['\u25C6 creature drop in this level\'s band', '\u2020 stand-in for now'], KNOWN: '{n} known',
    UNLOCKS: 'Unlocks at Alchemy {n}', OPEN_GROUND: 'Place on open ground', ANY_FISH: 'Any fish', NO_DRAIN: 'no drain', SUPER: ['Super I', 'Super II'],
    WHICH: 'Which circle do you brew in?', WHICH_SUB: 'Matching circle: burns less. A higher circle: full burn, but a longer drink.', CIRCLE: '{t} circle', MATCHES: ' \u00b7 matches',
    BURN: '\u2212{p}% burn', LONGER: ['', '\u00d71.5 longer', '\u00d72.0 longer'], CHOOSE: 'Choose circle \u203A',
    TAPPED: 'Tapped in Recipes: {n}', NEEDS: 'Lv {l} \u00b7 needs a {t} circle or better', CHANGE: 'Change', FOR: 'casting for <b>{n}</b> \u00b7 Lv {l}',
    ONE_AT: '1 at a time', OPENS: 'opens Lv {n}', SLOTS: '{n} slots',
    ACTIVE: 'ACTIVE', PLACED: 'PLACED', MATCHED: '\u2212{p}% matched', PICK: 'Pick', TOO_LOW: 'Too low', DISMISS: 'Dismiss', AREA: '{m} m area', ALC_LV: 'Alchemy {n}',
    ANCHOR: 'Anchor {n}', RECALL_C: 'Recall \u2212{n}', PLACE_C: 'Place \u2212{n}', MOVE: 'Move', PLACE: 'Place',
    ANCHOR_NOTE: 'One-time cost, never drains. Recall works <b>only to an anchor</b>, never in a fight (recall costs {n}).',
    SUPER_NOTE: 'Cast it where you stand: the ring is centred on you and covers a whole creature-spawn area. Strategic: place it over the fight.',
    // the placement bar
    BAR_LINE: { REFILL: 'refill', DRAIN: 'drain', NET: 'net' },
    CRAFT_T: '{role} \u00b7 {tier} circle', CRAFT_S: '{n} \u00b7 drains <b>\u2212{d}/min</b>{off}. Walk into the ring to brew.', OFF: ' (\u2212{p}% matched)', GOOD: 'Good spot',
    REFUSED_S: '{n} \u00b7 {role} circles need open, flat ground.', REFUSED: 'Not on a dock, a ledge edge or water',
    SUPER_T: '{rank} \u00b7 {n}', SUPER_FX_AND: ', ', SUPER_S: '{fx} for you and your beasts <b>inside the ring</b>. <b>{m} m</b>, centred on you. One at a time.', CENTRED: 'Centred on you',
    ANCHOR_T: 'Anchor {n} \u00b7 place here', ANCHOR_S: 'One-time cost <b>\u2212{c}</b> Lumenescence, then no drain. Recall works <b>only to an anchor</b>, never mid-fight (recall \u2212{r}).', LANDS: 'Good spot \u00b7 lands you here',
    CAST: 'Cast', CANT: 'Can\u2019t cast', CANCEL: 'Cancel',
    COVER: '<b>{a} of {b}</b> creatures inside', COVER_S: '{zone} \u00b7 ring {r} m, zone reaches {reach} m from centre',
    CHIP: '{role} \u00b7 {tier}',
  },
  // the Super preview (Art's 04c): the camera pulls out so the whole ring fits the phone, straight down-ish; the scene's far plane / fog are pushed out while it is up and the mist sprites hidden
  // the live ghost: re-draped when you have moved this far (m) or the verdict changed, at most every EVERY_S; the Super ring and its marks a little lazier
  SUMMON: { MOVE_M: 0.75, SUPER_MOVE_M: 3, EVERY_S: 0.25, MARKS_S: 0.5 },
  PREVIEW: { D_PER_M: 6.875, TILT: 1.5, FAR: 90000, FOG_FAR: 120000, MIST_Y: [400, 4000] },
};
