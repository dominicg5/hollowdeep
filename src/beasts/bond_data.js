/* ---------- TETHER BOND LEVEL, data (Dominic via Art, 4 Dec 2026: pet_food_v2.md). Every Bond number is here; the rules live in src/beasts/bond.js.
   Five Bond stars per owned copy (S.beasts.owned[].bond = Bond XP, 0 .. MAX). Five filled stars = a Tethered Pet. Sources: idle tasks and combat training
   (XP/h from the activity's level, both uncapped) and feeding cooked food items (capped per beast per day, America/Chicago). A beast's own stars boost
   only that beast; a species' first pet adds pack tokens that boost every owned beast (never her). ---------- */
const BOND_CFG = {
  V: 2,                     // v2: pet_food_v2 (100,000 XP path, activity-level rates, feed XP by food tier). v1 was the 10,000 XP v3 meter.
  // cumulative Bond XP at which star 1..5 is reached (8,000 / +12,000 / +18,000 / +26,000 / +36,000); the last is the pet
  STAR_AT: [8000, 20000, 38000, 64000, 100000],
  // v1 -> v2: the curve is the same shape at 10x, so Bond XP is multiplied by xpMul (a beast never loses stars). Today's fed XP is scaled the same way (the new cap is 10,000).
  MIGRATE: { fromV: 1, xpMul: 10, oldMax: 10000 },
  // idle / combat Bond XP per hour by the activity's level (not the beast's Combat level or Bond stars). Combat is always 2x idle. No daily cap.
  // idle combat uses the zone/creature level, idle mining the ore's unlock level, idle fishing the site's need, a drill the ore it is on.
  // a chore (or any task with no level of its own) uses her Combat level. Combat training uses the fight's level.
  RATE_BANDS: [
    { lo: 1, hi: 9, idle: 80, combat: 160 },
    { lo: 10, hi: 19, idle: 90, combat: 180 },
    { lo: 20, hi: 29, idle: 100, combat: 200 },
    { lo: 30, hi: 39, idle: 110, combat: 220 },
    { lo: 40, hi: 49, idle: 120, combat: 240 },
    { lo: 50, hi: 59, idle: 140, combat: 280 },
    { lo: 60, hi: 69, idle: 160, combat: 320 },
    { lo: 70, hi: 79, idle: 180, combat: 360 },
    { lo: 80, hi: 99, idle: 200, combat: 400 },
    { lo: 100, hi: 119, idle: 220, combat: 440 },
    { lo: 120, hi: 159, idle: 240, combat: 480 },
    { lo: 160, hi: 219, idle: 260, combat: 520 },
    { lo: 220, hi: 299, idle: 280, combat: 560 },
    { lo: 300, hi: 300, idle: 300, combat: 600 },
  ],
  OFFLINE_CAP_H: 0,         // 0 = none (spec assumption: time away pays in full)
  COMBAT_DT_MAX_S: 2,       // one combat tick counts at most this many seconds (a throttled / hidden page does not bank a long fight)
  CLOCK_MS: 1000,           // how often the Bond clock runs while the page is up
  // feeding. XP = one cooked food item (food:lvN_rarity) by its food level and rarity (1:2:4, held at the Lv 60 values from 65 up).
  // No gulp / item-count cap. dailyCap = Bond XP from food per beast per calendar day (applied after Sweet Tooth). An item is spent only when its full XP fits in the remaining cap.
  FEED: {
    dailyCap: 10000,
    tz: 'America/Chicago',
    sweetNode: 'sweet_tooth',
    sweetPer: 0.10,
    holdLv: 60,             // Bond XP for food above this level stays at this level's row
    // Bond XP per item [Common, Rare, Super] by food level. Matches FISH_FOOD.TIERS[].bond.
    XP: {
      1: [1, 2, 4], 5: [2, 3, 6], 10: [2, 4, 8], 15: [3, 6, 12], 20: [4, 8, 16],
      25: [5, 10, 20], 30: [6, 12, 24], 35: [8, 16, 32], 40: [10, 20, 40], 45: [12, 24, 48],
      50: [15, 30, 60], 55: [18, 36, 72], 60: [20, 40, 80],
    },
    order: ['common', 'rare', 'super'],
  },
  // a beast's own bonus to its HP / Strength / Defense / Accuracy by filled stars (0..5); star 5 = +10%
  PERSONAL: [0, 0.02, 0.04, 0.06, 0.08, 0.10],
  // pack boost from Tethered Pets (never to her): T = tokens, 1 per regular species with a pet, 3 per boss species.
  // flat on every owned beast = HP 16 x T/(T+K), Strength / Defense / Accuracy 4 x T/(T+K); percent = 20% x T/(T+K); applied: level stats, flats, percent, personal stars, then Fang
  PACK: { K: 40, flatHp: 16, flatOther: 4, might: 0.20, tokens: { regular: 1, boss: 3 } },
  NAME_MAX: 16,             // a pet can be named (5 stars); default = the species name
  // THE ART HOOK (Art's bond_stars_v1, in assets/ui/bond/): every star row reads these files. {kind} is filled | partial | pet | badge; @3x is the iPhone source (srcset 1x/2x/3x).
  // Empty stars are never drawn. A fresh catch (0 XP) shows nothing; a partial is progress toward the next star; at 5 the row is teal star_pet and the last is badge_pet.
  STAR_ART: { dir: 'assets/ui/bond/', files: { filled: 'star_filled', partial: 'star_partial', pet: 'star_pet', badge: 'badge_pet' }, ext: '.png', scales: [1, 2, 3], prefer: 3, sizePx: 16 },
  TEXT: { bond: 'Tether Bond', xp: '{a} / {b} Bond XP', max: 'Tethered Pet', fed: 'Fed today {a} / {b}', lose: 'Loses its Bond: {n} of 5 stars', stars: '{n} of 5 Bond stars', pet: 'Tethered Pet' },
};
