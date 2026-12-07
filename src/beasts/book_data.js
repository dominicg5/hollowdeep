/* ---------- TETHER BEAST BOOK, data (Art's Beast book v2, Dominic approved 3 Dec 2026: "This is all approved and looks great"). Spec: /workspace/mia/ui/beast_book_v2/
   (notes.md + screens). The 10 region chapters (41 species, each in exactly one), the cover marks, the art paths, every label. The book's code is src/beasts/book.js. ---------- */
const BEAST_BOOK = {
  ART: 'assets/ui/beasts/',                     // Art's own PIL art exported at 3x (tab book, knot badge, chapter marks, cover marks)
  ICON: 'assets/ui/creatures/{id}.webp',        // the creature icons baked from the in-game models (placeholder portraits for the book)
  ORE_CHIP: { tin_golem: 'tin', copper_golem: 'copper', coal_golem: 'coal' }, // the three Golems get a small ore chip (hidden while unseen)
  ORE_ICON: 'assets/ui/items/ore__{id}.png',
  COLS: 4,
  // chapters: n, name, the strip's short name, the motif (Art's placeholder emoji; final art is 10 motifs), the species, and the milestone wording (display only: rewards are not applied yet)
  CHAPTERS: [
    { n: 1, name: 'Lanternmoss Gardens', short: 'Lanternmoss', motif: '🌿', ids: ['lumen_mushroom', 'popbug'], kb: '+1.5% Mining XP', cb: '+3% Mining XP · Thread of Study' },
    { n: 2, name: 'The Lakes', short: 'The Lakes', motif: '🌊', ids: ['reed_crab', 'skyfin', 'kelpie_yearling', 'lantern_angler', 'glassback_dragonfly', 'mossmaw_toad', 'mossglider_ray', 'mooring_leech', 'lumenjaw_croc'], kb: '+1.5% coins per kill', cb: '+3% coins per kill · Thread of Recovery' },
    { n: 3, name: 'Tin Fields', short: 'Tin Fields', motif: '🥫', ids: ['tin_golem', 'pebblepuff', 'stonehide_hog', 'coaldigger_badger', 'stalk_lurker', 'skytalon_hawk'], kb: '+2% ore/h, tin drills', cb: '+4% ore/h, tin drills · Thread of Tin' },
    { n: 4, name: 'Terraces and Orchards', short: 'Terraces', motif: '🌾', ids: ['galehare', 'sunspot_leopard', 'goldgrain_griffin', 'sunarm_gibbon'], kb: '+1 Accuracy', cb: '+2 Accuracy · Thread of Bounty' },
    { n: 5, name: 'Hushwood and the Lumen Tree', short: 'Hushwood', motif: '🌲', ids: ['umbra_tarantula', 'ringmaw_centipede', 'heartwood_kirin'], kb: '+2 HP', cb: '+4 HP · Thread of Warding' },
    { n: 6, name: 'Greystone Bluffs', short: 'Greystone', motif: '⛏️', ids: ['stonegaze_basilisk', 'slatescale_pangolin', 'ledge_lynx'], kb: '+1 Defense', cb: '+2 Defense · Thread of Strength' },
    { n: 7, name: 'Copper Fields', short: 'Copper', motif: '🪙', ids: ['copper_golem', 'lodestone_horse'], kb: '+2% ore/h, copper drills', cb: '+4% ore/h, copper drills · Thread of Copper' },
    { n: 8, name: 'Cinderreach Badlands', short: 'Cinderreach', motif: '🌵', ids: ['cinderslug', 'rustjaw_hyena'], kb: 'Drills use 2% less coal', cb: 'Drills use 4% less coal · Thread of Kindling' },
    { n: 9, name: 'Glassdune and Shardglow', short: 'Glassdune', motif: '💎', ids: ['glass_scorpion', 'firedamp_tick', 'coal_golem', 'gleamhorn_unicorn'], kb: '+2% ore/h, coal drills', cb: '+4% ore/h, coal drills · Thread of Coal' },
    { n: 10, name: 'The Emberwound', short: 'Emberwound', motif: '🔥', ids: ['cinder_wisp', 'stubwing_drake', 'obsidian_jackal', 'cinder_glyptodon', 'ember_bulette', 'caldera_snail'], kb: '+1 Strength', cb: '+2 Strength · Thread of Torque' },
  ],
  // the cover's four marks: what each counts (seen / killed / captured of all 41, bosses captured of 3 as a sub-count)
  COVER: [
    { k: 'rim', name: 'Rim Stamp', of: 'seen' }, { k: 'seal', name: 'Written Seal', of: 'killed' },
    { k: 'knot', name: "Beastcaller's Knot", of: 'captured' }, { k: 'crown', name: 'Three Crowns', of: 'bosses' },
  ],
  // the Pets row above the 10 chapters (Art's beastbook_pets_v1, Dominic approved 6 Dec 2026): starter pets (BEAST_PETS) are not species, so they are not in a chapter, not in the 41 and have no seen / killed / captured line. The row shows their icons; a tap opens the pet's entry page (portrait, role, Bond stars, Combat Lv pill, live stats).
  PETS: { ids: ['mole_pet'], emblem: 'assets/ui/bond/badge_pet@3x.png', page: 'pets:', starSize: 18 },
  DARK: ['obsidian_jackal', 'firedamp_tick'], // dark icons: a warm rim light in seen / killed / captured cells
  TEXT: {
    tab: 'Beasts', title: 'Tether Beasts', cover: 'Cover', pets: 'Pets', petCombat: 'Combat Lv {n}', chapters: 'Chapters', chapterOf: 'Chapter {n} of 10', back: 'Back',
    sub: '{k} killed · {s} seen of {n}', captured: '{n}/{t} captured', seen: 'seen', killed: 'killed', unseen: '???', boss: 'BOSS',
    rewards: 'Chapter rewards', soon: 'not active yet', seenAll: 'Seen all', killedAll: 'Killed all', capAll: 'Captured all', stamp: 'Page stamp',
    kills: 'Kills', owned: 'Owned', pity: 'Pity {p}%', pityCaps: 'Full at Active {a} · Idle {i}', noPity: 'Bosses have no pity', lv: 'Lv {n}',
    bind: 'Bind into Beast Knots', lastCopy: 'Last copy: it stays in your book', allAssigned: 'Every spare copy is out: recall one first',
    bindQ: 'Bind a spare {name}?', lowest: 'Lv {n} · lowest spare copy', keep: 'You keep the other: Lv {n}', keepN: 'You keep {n} others', knots: 'Beast Knots',
    yourKnots: 'Your Beast Knots', cancel: 'Cancel', bindBtn: 'Bind', notCaught: 'Not captured yet', roles: { tank: 'Tank', striker: 'Striker', sharpshooter: 'Sharpshooter', bruiser: 'Bruiser', allrounder: 'All-rounder' },
    slot: 'Beast slot {n}', equip: 'Equip', swap: 'Swap', unequip: 'Unequip', none: 'No beasts yet: capture one in combat', where: { active: 'Slot {n}', idle: 'Idle {s}', free: 'Book' },
    beast: 'Beast', send: 'Send', recall: 'Recall', working: 'Working', sendTitle: '{s} · Send a beast', noBeast: 'No beast', sendHint: 'Fights beside you in idle combat',
  },
};
