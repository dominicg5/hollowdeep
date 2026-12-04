/* ---------- TETHER BOND LEVEL, data (Dominic via Art, 4 Dec 2026: pet_bond_v3.md, fish_size_food_v3.md). Every Bond number is here; the rules live in src/beasts/bond.js.
   Five Bond stars per owned copy (S.beasts.owned[].bond = Bond XP, 0 .. MAX). Five filled stars = a Tethered Pet. Sources: idle tasks (25 XP/h), combat training (50 XP/h) - both uncapped - and feeding fish
   (capped per beast per day, America/Chicago). A beast's own stars boost only that beast; a species' first pet adds pack tokens that boost every owned beast (never her). ---------- */
const BOND_CFG = {
  V: 1,
  // cumulative Bond XP at which star 1..5 is reached (800 / +1,200 / +1,800 / +2,600 / +3,600); the last is the pet
  STAR_AT: [800, 2000, 3800, 6400, 10000],
  // sources (XP per hour). idle = an open idle slot whose task is running (idle combat, idle mining, a drill link, a chore); offline uses the same rate. combat = in her ACTIVE party, awake, while she is fighting
  IDLE_XP_H: 25,
  COMBAT_XP_H: 50,
  OFFLINE_CAP_H: 0,         // 0 = none (spec assumption: time away pays in full). Set e.g. 72 to follow the idle-combat away cap (open question 4)
  COMBAT_DT_MAX_S: 2,       // one combat tick counts at most this many seconds (a throttled / hidden page does not bank a long fight)
  CLOCK_MS: 1000,           // how often the Bond clock runs while the page is up
  // feeding. portionXp = Bond XP per portion by fish rarity; gulp = most portions in one feed action; dailyCap = Bond XP from food per beast per calendar day (after Sweet Tooth)
  FEED: { portionXp: { common: 2, rare: 6, super: 15 }, order: ['common', 'rare', 'super'], gulp: 10, dailyCap: 500, tz: 'America/Chicago', sweetNode: 'sweet_tooth', sweetPer: 0.10 },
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
