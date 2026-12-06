/* ---------- MOLE SMITHING, data (src/mole_smith.js). The Mole can be sent to an idle slot to work the Ledge's smithing station: vault -> furnace / anvil -> vault, the same recipes and the same Smithing level locks as her own furnace and anvil
   (Craft.SMELT / Craft.SMITH). No star unlock: a 5-star Pet simply can. Every number here; the words are none (the Idle Menu's own Send / Recall row is the control). ---------- */
const MOLE_SMITH_CFG = {
  SAVE: 'smith',                 // S.mole[SAVE] = { on, slot, k, i, acc, last, made }
  ID: 'mole_pet',                // the creature model (NPC_MODELS) and the idle-slot portrait
  TICK_MS: 1000,                 // the idle timer: real seconds are read from the clock each tick
  AWAY_S: 90,                    // a gap longer than this counts as time away
  AWAY_EFF: 0.5, AWAY_H: 8,      // time away pays this share of the cycles, for at most this many hours
  AUTO: ['furnace', 'anvil'],    // with no recipe chosen he takes the best unlocked recipe of the first station he can feed from the vault
  // the Working chip's station names (Art's mole_view_control_v1): the real cycle spots, title-cased. 'top' on the anvil face counts as the anvil.
  STATION: { vault: 'Vault', furnace: 'Furnace', anvil: 'Anvil' },
  // one item per cycle. Each phase: s seconds. walk: [from, to] between named spots; arms: [fwd deg, down deg] for the left and right arm (rest = [0, 15]); item: what is in his paws ('in' = the recipe's input, 'out' = its product)
  CYCLE: {
    furnace: [
      { n: 'take',  s: 1.0, at: 'vault',   face: 'vault',   arms: [[125, 25], [125, 25]], item: 'in', itemFrom: 0.45 },
      { n: 'carry', s: 2.4, walk: ['vault', 'furnace'], arms: [[130, 25], [130, 25]], item: 'in' },
      { n: 'feed',  s: 1.6, at: 'furnace', face: 'furnace', arms: [[130, 20], [130, 20]], item: 'in', itemTo: 0.6, push: 0.7 },
      { n: 'tend',  s: 2.0, at: 'furnace', face: 'furnace', arms: [[115, 20], [115, 20]], stir: 0.5 },
      { n: 'bring', s: 2.4, walk: ['furnace', 'vault'], arms: [[130, 25], [130, 25]], item: 'out' },
      { n: 'drop',  s: 1.0, at: 'vault',   face: 'vault',   arms: [[125, 25], [125, 25]], item: 'out', itemTo: 0.5 },
    ],
    anvil: [
      { n: 'take',  s: 1.0, at: 'vault',   face: 'vault',   arms: [[125, 25], [125, 25]], item: 'in', itemFrom: 0.45 },
      { n: 'carry', s: 1.8, walk: ['vault', 'anvil'], arms: [[130, 25], [130, 25]], item: 'in' },
      { n: 'place', s: 0.7, at: 'anvil',   face: 'anvil',   arms: [[125, 25], [125, 25]], item: 'in', itemTo: 0.7, toAnvil: true },
      { n: 'hopUp', s: 0.7, hop: ['anvil', 'top'], hammer: true, arms: [[130, 25], [130, 20]], wrist: 75 },
      { n: 'swing', s: 3.0, at: 'top',     face: 'top',     swings: 5, hammer: true },
      { n: 'hopDn', s: 0.7, hop: ['top', 'anvil'], hammer: true, arms: [[130, 25], [130, 20]], wrist: 75 },
      { n: 'bring', s: 1.8, walk: ['anvil', 'vault'], arms: [[130, 25], [130, 25]], item: 'out', itemFrom: 0.0 },
      { n: 'drop',  s: 1.0, at: 'vault',   face: 'vault',   arms: [[125, 25], [125, 25]], item: 'out', itemTo: 0.5 },
    ],
  },
  // where he stands, in the Ledge room's metres: x, z and the way he faces (radians, 0 = +z). 'furnace' / 'anvil' z are in front of the stations (the stand is offset from the station group's position)
  SPOTS: {
    vault:   { x: -3.0, z: -0.85, face: -Math.PI / 2 },
    furnace: { dx: 0.0, dz: 1.3, face: Math.PI },          // from HM.furnace (x, z)
    anvil:   { dx: 0.1, dz: 0.66, face: Math.PI },           // from HM.anvil
    top:     { ly: 0.528, face: Math.PI / 2 - 0.25, hit: { lx: -0.04, lz: 0 } },  // on the anvil face (anvil-body local), facing the horn, his right paw toward the camera: he stands where the hammer's strike (HAMMER.strike) lands on `hit`, and the work piece lies there
  },
  WALK: { mps: 0.95, bounce: 0.05, len: 0.34, rate: 3 },      // metres a second; the little bound's height / length; Walk clip speed
  HOP: { h: 0.32 },                                           // the leap onto / off the anvil: apex above the straight line (m)
  // Theus' forge hammer scaled by k. Right paw poses are [fwd, down, wrist] degrees (wrist = the haft's lift off the arm): held, cocked, struck; the strike falls between hit[0] and hit[1] of each swing and eases back over back[0..1]
  HAMMER: { k: 0.8, hold: [130, 20, 75], cock: [75, -50, 80], strike: [118, 28, 20], steady: [130, 25], hit: [0.55, 0.65], back: [0.78, 1.0] },
  ITEM: { ore: 0.075, ingot: [0.2, 0.09, 0.12], col: 0x9aa3ab },
  VIEW: { furnace: { d: 3.5, h: 1.55, az: 0.95 }, anvil: { d: 3.0, h: 1.2, az: 0.2 }, vault: { d: 3.4, h: 1.3, az: 0.05 } }, // the camera: metres off him, eye height, azimuth
};
