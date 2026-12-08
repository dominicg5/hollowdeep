/* ---------- IDLE SMITHING, data (src/mole_smith.js, src/smithing_idle_ui.js). The Ledge's smithing station as her idle task (centre slot), the Mole an optional pick. Vault -> furnace / anvil -> vault, Craft.SMELT / Craft.SMITH, the same Smithing level locks, Smithing XP to her.
   Words and art paths for Art's idle_smithing_row_v1 are UI / TEXT below (short labels only). ---------- */
const MOLE_SMITH_CFG = {
  SAVE: 'smith',                 // S.mole[SAVE] = the Mole's own job on a side slot: { on, smither: 'mole', slot, k, i, acc, at, made }
  // (6 Dec, Dominic: "idle smithing for the main character and the mole being a selection") the CENTRE slot's smithing is her idle task, the same as idle mining / fishing / cooking: S.idle.main = { mode: MODE, smither: 'her' | 'mole', slot: 'c', k, i, acc, at, made, ... }
  MODE: 'smithing', SLOT: 'c', TASK: 'idle:smith', NAME: 'Smithing',
  // Art's idle_smithing_row_v1 (approved 6 Dec 2026): the Idle Task row under Idle cooking, the You / Mole picker, and the two working rows. Short labels only.
  UI: { GLYPH: 'assets/ui/idle/g_smith.png', GLYPH2X: 'assets/ui/idle/g_smith_2x.png', YOU: 'assets/ui/idle/you.png', MOLE: 'assets/ui/creatures/mole_pet.webp' },
  TEXT: { NAME: 'Idle smithing', YOU: 'You', MOLE: 'Mole', START: 'Start', BACK: 'Back', CHANGE: 'Change', STOP: 'Stop', VIEW: 'View', WORKING: 'Working', WORKING_AT: 'Working \u00B7 {n}',
    // the item picker's first tab (the other four are the anvil's own category names), and why a job ended on its own (shown on the idle row until the next Start)
    INGOT: 'Ingot', HALT: { ore: 'Out of ore', bars: 'Out of ingots', full: 'Vault full', equipped: 'Mole equipped', port: 'Port locked', none: 'Nothing to smith' } },
  WHO: ['her', 'mole'], WHO_DEFAULT: 'her', PREF: 'smithBy',   // who smiths: S.mole[PREF] is the saved choice (setSmither), the default is her
  // when SHE smiths: she runs the same cycle clock (CYCLE below) but on her own legs and her own work animations (char3d wkJob: the furnace reach, the anvil's forge strike with her hammer). Stations are the Ledge's tap spots (the vault, furnace and anvil interactables).
  // JOB: the phases in which she works once she has arrived at the station (a walk phase counts from her arrival); LOOP_S: one work loop (the same 1 s as a manual batch); REPATH_S: how soon she is sent on again if she was moved; ARRIVE_M: how close counts as at the spot; FACE_K: turn rate there
  HER: { JOB: { furnace: ['carry', 'feed', 'tend'], anvil: ['carry', 'place', 'hopUp', 'swing', 'hopDn'] }, LOOP_S: 1.0, REPATH_S: 1.2, ARRIVE_M: 0.3, FACE_K: 10 },
  ID: 'mole_pet',                // the creature model (NPC_MODELS) and the idle-slot portrait
  TICK_MS: 1000,                 // the Mole's side-slot timer: real seconds are read from the clock each tick (the centre task is paid by the one idle timer, IdleCombat.accrue)
  AWAY_S: 90,                    // a gap longer than this counts as time away (a side slot; the centre task uses the idle timer's AWAY_AFTER_S)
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
  CARRY: { arms: [0, 0], aim: [0.2, -0.2, 0.95] },          // while he walks with an item in his paws his arms come round to point this way (his own frame: x left, y up, z forward; right arm mirrored); no item: the walk clip's own arms
  ITEM: { ore: 0.075, ingot: [0.2, 0.09, 0.12], col: 0x9aa3ab },
  VIEW: { furnace: { d: 3.5, h: 1.55, az: 0.95 }, anvil: { d: 3.0, h: 1.2, az: 0.2 }, vault: { d: 3.4, h: 1.3, az: 0.05 } }, // the camera: metres off him, eye height, azimuth
};
